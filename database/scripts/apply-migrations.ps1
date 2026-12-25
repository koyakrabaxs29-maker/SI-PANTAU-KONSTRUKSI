# [Oultra29] Penerapan migrasi SQL 001..004 SI-PANTAU KONSTRUKSI (PostgreSQL RLS + BSrE Queue)
param(
    [string]$DatabaseUrl = $(if ($env:DATABASE_URL) { $env:DATABASE_URL } else { 'postgres://postgres:postgres@127.0.0.1:5432/sipantau_karimun' }),
    [string]$MigrationsDir = '',
    [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = 'D:\Aplikasi\SI-PANTAU KONSTRUKSI'

function Resolve-MigrationsDir {
    param([string]$Root, [string]$ExplicitDir)
    if ($ExplicitDir -and (Test-Path -LiteralPath $ExplicitDir)) {
        return (Resolve-Path -LiteralPath $ExplicitDir).Path
    }
    $candidates = @(
        (Join-Path $Root 'database\migrations'),
        (Join-Path $Root 'apps\backend\migrations'),
        (Join-Path $Root 'migrations')
    )
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    throw "[Oultra29] Direktori migrasi SQL 001..004 tidak ditemukan."
}

function Get-FileSha256Hex {
    param([string]$FilePath)
    $bytes = [System.IO.File]::ReadAllBytes($FilePath)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $hashBytes = $sha.ComputeHash($bytes)
        return ([System.BitConverter]::ToString($hashBytes) -replace '-', '').ToLowerInvariant()
    } finally {
        $sha.Dispose()
    }
}

function Invoke-PsqlFile {
    param([string]$ConnString, [string]$SqlFile)
    $psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
    if (-not $psqlCmd) {
        throw "[Oultra29] Perintah 'psql' tidak ditemukan di PATH. Tambahkan bin PostgreSQL ke PATH terlebih dahulu."
    }
    & $psqlCmd.Source $ConnString -v ON_ERROR_STOP=1 -q -f $SqlFile
    if ($LASTEXITCODE -ne 0) {
        throw "[Oultra29] Gagal mengeksekusi migrasi: $SqlFile (exit code $LASTEXITCODE)"
    }
}

function Invoke-PsqlScalar {
    param([string]$ConnString, [string]$SqlQuery)
    $psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
    if (-not $psqlCmd) {
        throw "[Oultra29] Perintah 'psql' tidak ditemukan di PATH."
    }
    $out = & $psqlCmd.Source $ConnString -v ON_ERROR_STOP=1 -t -A -c $SqlQuery
    if ($LASTEXITCODE -ne 0) {
        throw "[Oultra29] Query psql gagal (exit code $LASTEXITCODE)"
    }
    return ($out | Out-String).Trim()
}

$resolvedDir = Resolve-MigrationsDir -Root $repoRoot -ExplicitDir $MigrationsDir
Write-Host "[Oultra29] Direktori migrasi: $resolvedDir" -ForegroundColor Cyan

$prefixes = @('001', '002', '003', '004')
$migrationFiles = @()

foreach ($prefix in $prefixes) {
    $matches = @(Get-ChildItem -LiteralPath $resolvedDir -Filter "$prefix*.sql" | Sort-Object Name)
    if ($matches.Count -eq 0) {
        throw "[Oultra29] File migrasi dengan awalan '$prefix' tidak ditemukan di $resolvedDir"
    }
    $migrationFiles += $matches[0]
}

if ($DryRun) {
    Write-Host "[Oultra29] DryRun aktif - urutan migrasi yang akan diterapkan:" -ForegroundColor Yellow
    foreach ($file in $migrationFiles) {
        $hash = Get-FileSha256Hex -FilePath $file.FullName
        Write-Host ("  - {0}  (sha256: {1})" -f $file.Name, $hash)
    }
    exit 0
}

# Pastikan tabel pelacakan migrasi ada
$ledgerSql = @"
CREATE TABLE IF NOT EXISTS schema_migrations_sipantau (
    version      TEXT PRIMARY KEY,
    filename     TEXT NOT NULL,
    sha256_hex   TEXT NOT NULL,
    applied_by   TEXT NOT NULL DEFAULT 'Oultra29',
    applied_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
"@
$tmpLedger = [System.IO.Path]::GetTempFileName() + '.sql'
try {
    [System.IO.File]::WriteAllText($tmpLedger, $ledgerSql, (New-Object System.Text.UTF8Encoding($false)))
    Invoke-PsqlFile -ConnString $DatabaseUrl -SqlFile $tmpLedger
} finally {
    if (Test-Path -LiteralPath $tmpLedger) { Remove-Item -LiteralPath $tmpLedger -Force }
}

foreach ($file in $migrationFiles) {
    $version = ($file.Name -split '_', 2)[0]
    $checksum = Get-FileSha256Hex -FilePath $file.FullName
    $escapedVersion = $version.Replace("'", "''")

    $existingHash = Invoke-PsqlScalar -ConnString $DatabaseUrl -SqlQuery `
        "SELECT sha256_hex FROM schema_migrations_sipantau WHERE version = '$escapedVersion';"

    if (-not [string]::IsNullOrWhiteSpace($existingHash)) {
        if ($existingHash -ne $checksum) {
            throw "[Oultra29] Konflik checksum pada migrasi $version ($($file.Name)): DB=$existingHash vs File=$checksum"
        }
        Write-Host "[SKIP] $($file.Name) sudah diterapkan (checksum cocok)." -ForegroundColor DarkGray
        continue
    }

    Write-Host "[APPLY] Menjalankan $($file.Name)..." -ForegroundColor Cyan
    Invoke-PsqlFile -ConnString $DatabaseUrl -SqlFile $file.FullName

    $escapedFile = $file.Name.Replace("'", "''")
    $recordSql = @"
INSERT INTO schema_migrations_sipantau (version, filename, sha256_hex, applied_by)
VALUES ('$escapedVersion', '$escapedFile', '$checksum', 'Oultra29')
ON CONFLICT (version) DO NOTHING;
"@
    $tmpRec = [System.IO.Path]::GetTempFileName() + '.sql'
    try {
        [System.IO.File]::WriteAllText($tmpRec, $recordSql, (New-Object System.Text.UTF8Encoding($false)))
        Invoke-PsqlFile -ConnString $DatabaseUrl -SqlFile $tmpRec
    } finally {
        if (Test-Path -LiteralPath $tmpRec) { Remove-Item -LiteralPath $tmpRec -Force }
    }

    Write-Host "[OK] $($file.Name) selesai diterapkan." -ForegroundColor Green
}

Write-Host "[Oultra29] Verifikasi tabel kunci & RLS (001..004)..." -ForegroundColor Cyan
$verifySql = @"
SELECT
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('contracts', 'berita_acara', 'disbursements', 'audit_logs', 'bsre_signing_queue')
ORDER BY tablename;
"@
& psql $DatabaseUrl -v ON_ERROR_STOP=1 -c $verifySql