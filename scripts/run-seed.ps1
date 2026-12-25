# [Oultra29] Jalankan seed OPD Kabupaten Karimun & tahun anggaran SI-PANTAU KONSTRUKSI
param(
  [string]$DatabaseUrl = $(if ($env:DATABASE_URL) { $env:DATABASE_URL } else { $p = if ($env:PGPASSWORD) { $env:PGPASSWORD } else { "postgres" }; "postgres://postgres:$p@127.0.0.1:5432/sipantau_karimun" }),
  [string]$SeedFile = "scripts\seed-karimun.sql"
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repoRoot = "D:\Aplikasi\SI-PANTAU KONSTRUKSI"
Set-Location -LiteralPath $repoRoot
$psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
$psqlPath = if ($psqlCmd) { $psqlCmd.Source } else { @("C:\Program Files\PostgreSQL\17\bin\psql.exe","C:\Program Files\PostgreSQL\16\bin\psql.exe","C:\Program Files\PostgreSQL\15\bin\psql.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1 }
if (-not $psqlPath) { throw "[Oultra29] psql tidak ditemukan." }
$resolvedSeed = Join-Path $repoRoot $SeedFile
if (-not (Test-Path -LiteralPath $resolvedSeed)) { throw "[Oultra29] File seed tidak ditemukan: $resolvedSeed" }
function Invoke-SeedPsql { param([string]$Sql, [string]$FilePath) $prev = $ErrorActionPreference; try { $ErrorActionPreference = "Continue"; if ($FilePath) { $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -f $FilePath 2>&1 } else { $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -c $Sql 2>&1 }; $code = $LASTEXITCODE } finally { $ErrorActionPreference = $prev }; [pscustomobject]@{ ExitCode=$code; Text=(($out | ForEach-Object { "$_" }) -join "`n").Trim() } }
Write-Host "[Oultra29] Menerapkan seed OPD Karimun & tahun anggaran..." -ForegroundColor Cyan
$res = Invoke-SeedPsql -FilePath $resolvedSeed
if ($res.ExitCode -ne 0) { throw "[Oultra29] Gagal seed: $($res.Text)" }
Write-Host "[OK] Seed selesai." -ForegroundColor Green
$checkFy = Invoke-SeedPsql -Sql "SELECT tahun_anggaran, label, is_active FROM public.fiscal_years ORDER BY tahun_anggaran;"
Write-Host $checkFy.Text
$checkOpd = Invoke-SeedPsql -Sql "SELECT kode_opd, singkatan, opd_id, is_active FROM public.opd_units ORDER BY kode_opd;"
Write-Host $checkOpd.Text
