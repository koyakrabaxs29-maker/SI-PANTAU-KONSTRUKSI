# [Oultra29] Terapkan migrasi 005_rls_helper_current_opd_id.sql ke sipantau_karimun
param(
  [string]$DatabaseUrl = $(if ($env:DATABASE_URL) { $env:DATABASE_URL } else { $p = if ($env:PGPASSWORD) { $env:PGPASSWORD } else { "postgres" }; "postgres://postgres:$p@127.0.0.1:5432/sipantau_karimun" }),
  [string]$MigrationFile = "migrations\005_rls_helper_current_opd_id.sql"
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repoRoot = "D:\Aplikasi\SI-PANTAU KONSTRUKSI"
Set-Location -LiteralPath $repoRoot
$psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
$psqlPath = if ($psqlCmd) { $psqlCmd.Source } else { @("C:\Program Files\PostgreSQL\17\bin\psql.exe","C:\Program Files\PostgreSQL\16\bin\psql.exe","C:\Program Files\PostgreSQL\15\bin\psql.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1 }
if (-not $psqlPath) { throw "[Oultra29] psql tidak ditemukan." }
$resolvedMig = Join-Path $repoRoot $MigrationFile
if (-not (Test-Path -LiteralPath $resolvedMig)) { throw "[Oultra29] File migrasi tidak ditemukan: $resolvedMig" }
$prev = $ErrorActionPreference
try {
  $ErrorActionPreference = "Continue"
  $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -f $resolvedMig 2>&1
  $code = $LASTEXITCODE
} finally {
  $ErrorActionPreference = $prev
}
$out | ForEach-Object { "$_" }
if ($code -ne 0) { throw "[Oultra29] Migrasi 005 gagal (exit $code)." }
Write-Host "[OK] Migrasi 005 (current_opd_id_or_null) berhasil diterapkan." -ForegroundColor Green
