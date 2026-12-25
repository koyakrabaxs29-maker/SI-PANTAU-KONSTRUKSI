# [Oultra29] Periksa koneksi psql dan terapkan migrasi SQL 001..004 SI-PANTAU KONSTRUKSI
param(
  [string]$DatabaseUrl = $(if ($env:DATABASE_URL) { $env:DATABASE_URL } else { "postgres://postgres:postgres@127.0.0.1:5432/sipantau_karimun" }),
  [string]$MigrationsDir = "apps\backend\migrations",
  [switch]$DryRun
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repoRoot = "D:\Aplikasi\SI-PANTAU KONSTRUKSI"
Set-Location -LiteralPath $repoRoot
$psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
$psqlPath = if ($psqlCmd) { $psqlCmd.Source } else { @("C:\Program Files\PostgreSQL\17\bin\psql.exe","C:\Program Files\PostgreSQL\16\bin\psql.exe","C:\Program Files\PostgreSQL\15\bin\psql.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1 }
if (-not $psqlPath) { throw "[Oultra29] psql tidak ditemukan." }
function Invoke-Psql { param([string]$Sql, [string]$FilePath) $prev = $ErrorActionPreference; try { $ErrorActionPreference = "Continue"; if ($FilePath) { $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -f $FilePath 2>&1 } else { $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -At -c $Sql 2>&1 }; $code = $LASTEXITCODE } finally { $ErrorActionPreference = $prev }; [pscustomobject]@{ ExitCode=$code; Text=(($out | ForEach-Object { "$_" }) -join "`n").Trim() } }
Write-Host "[Oultra29] Menguji koneksi PostgreSQL..." -ForegroundColor Cyan
$ping = Invoke-Psql -Sql "SELECT current_database(), current_user;"
if ($ping.ExitCode -ne 0) { throw "[Oultra29] Gagal koneksi PostgreSQL: $($ping.Text)" }
Write-Host "[OK] $($ping.Text)" -ForegroundColor Green
$migDir = Join-Path $repoRoot $MigrationsDir
if (-not (Test-Path -LiteralPath $migDir)) { throw "[Oultra29] Direktori migrasi tidak ada: $migDir" }
if (-not $DryRun) {
  $ens = Invoke-Psql -Sql "CREATE TABLE IF NOT EXISTS public.schema_migrations_sipantau (version text PRIMARY KEY, filename text NOT NULL, sha256 char(64) NOT NULL, applied_by text NOT NULL DEFAULT 'Oultra29', applied_at timestamptz NOT NULL DEFAULT now());"
  if ($ens.ExitCode -ne 0) { throw "[Oultra29] Gagal membuat schema_migrations_sipantau: $($ens.Text)" }
}
$summary = [System.Collections.Generic.List[PSCustomObject]]::new()
foreach ($prefix in @("001","002","003","004")) {
  $files = @(Get-ChildItem -LiteralPath $migDir -Filter "$prefix*.sql" -File | Sort-Object Name)
  if ($files.Length -eq 0) { throw "[Oultra29] Migrasi $prefix*.sql tidak ditemukan di $migDir" }
  foreach ($f in $files) {
    $ver = ($f.BaseName -split "_")[0]
    $hash = (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $existing = ""
    if (-not $DryRun) {
      $q = Invoke-Psql -Sql "SELECT COALESCE(sha256, '') FROM public.schema_migrations_sipantau WHERE version = '$ver';"
      if ($q.ExitCode -ne 0) { throw "[Oultra29] Gagal cek status ${ver}: $($q.Text)" }
      $existing = ([string]$q.Text).Trim().ToLowerInvariant()
    }
    if ($existing -ne "" -and $existing -eq $hash) { $summary.Add([PSCustomObject]@{ Migration=$f.Name; Status="SKIPPED"; Sha256=$hash.Substring(0,12)+"..." }); continue }
    if ($existing -ne "" -and $existing -ne $hash) { throw "[Oultra29] Konflik SHA-256 pada $ver ($($f.Name))" }
    if ($DryRun) { $summary.Add([PSCustomObject]@{ Migration=$f.Name; Status="DRY-RUN"; Sha256=$hash.Substring(0,12)+"..." }); continue }
    Write-Host "[Oultra29] Menerapkan $($f.Name)..." -ForegroundColor Cyan
    $app = Invoke-Psql -FilePath $f.FullName
    if ($app.ExitCode -ne 0) { throw "[Oultra29] Gagal menerapkan $($f.Name): $($app.Text)" }
    $rec = Invoke-Psql -Sql "INSERT INTO public.schema_migrations_sipantau (version, filename, sha256, applied_by) VALUES ('$ver','$($f.Name)','$hash','Oultra29') ON CONFLICT (version) DO NOTHING;"
    if ($rec.ExitCode -ne 0) { throw "[Oultra29] Gagal mencatat $($f.Name): $($rec.Text)" }
    $summary.Add([PSCustomObject]@{ Migration=$f.Name; Status="APPLIED"; Sha256=$hash.Substring(0,12)+"..." })
  }
}
$summary | Format-Table -AutoSize
