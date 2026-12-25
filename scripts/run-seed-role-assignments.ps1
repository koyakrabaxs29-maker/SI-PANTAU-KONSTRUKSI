# [Oultra29] Jalankan inspeksi & seed idempoten role_assignments SI-PANTAU KONSTRUKSI
param(
  [string]$DatabaseUrl = $(if ($env:DATABASE_URL) { $env:DATABASE_URL } else { $p = if ($env:PGPASSWORD) { $env:PGPASSWORD } else { "postgres" }; "postgres://postgres:$p@127.0.0.1:5432/sipantau_karimun" }),
  [string]$SqlFile = "scripts\seed-role-assignments.sql"
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repoRoot = "D:\Aplikasi\SI-PANTAU KONSTRUKSI"
Set-Location -LiteralPath $repoRoot
$psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
$psqlPath = if ($psqlCmd) { $psqlCmd.Source } else { @("C:\Program Files\PostgreSQL\17\bin\psql.exe","C:\Program Files\PostgreSQL\16\bin\psql.exe","C:\Program Files\PostgreSQL\15\bin\psql.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1 }
if (-not $psqlPath) { throw "[Oultra29] psql tidak ditemukan." }
$resolvedSql = Join-Path $repoRoot $SqlFile
if (-not (Test-Path -LiteralPath $resolvedSql)) { throw "[Oultra29] File SQL tidak ditemukan: $resolvedSql" }
$prev = $ErrorActionPreference
try {
  $ErrorActionPreference = "Continue"
  $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -f $resolvedSql 2>&1
  $code = $LASTEXITCODE
} finally {
  $ErrorActionPreference = $prev
}
$out | ForEach-Object { "$_" }
if ($code -ne 0) { throw "[Oultra29] Seed role_assignments gagal (exit $code)." }
Write-Host "[OK] Inspeksi & seed role_assignments selesai." -ForegroundColor Green
