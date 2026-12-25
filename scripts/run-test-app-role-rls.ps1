# [Oultra29] Uji login sipantau_app, isolasi RLS antar OPD Karimun, & append-only audit_logs
param(
  [string]$HostName = $(if ($env:PGHOST) { $env:PGHOST } else { "127.0.0.1" }),
  [int]$Port = $(if ($env:PGPORT) { [int]$env:PGPORT } else { 5432 }),
  [string]$Database = $(if ($env:PGDATABASE) { $env:PGDATABASE } else { "sipantau_karimun" }),
  [string]$AppUser = "sipantau_app",
  [string]$AppPassword = $(if ($env:SIPANTAU_APP_PASSWORD) { $env:SIPANTAU_APP_PASSWORD } else { "ChangeMe_SipantauApp_2026!" }),
  [string]$SqlFile = "scripts\test-app-role-rls.sql"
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
$prevPwd = $env:PGPASSWORD
$prev = $ErrorActionPreference
try {
  $ErrorActionPreference = "Continue"
  $env:PGPASSWORD = $AppPassword
  $out = & $psqlPath -h $HostName -p $Port -U $AppUser -d $Database -v ON_ERROR_STOP=1 -f $resolvedSql 2>&1
  $code = $LASTEXITCODE
} finally {
  if ($null -eq $prevPwd) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue } else { $env:PGPASSWORD = $prevPwd }
  $ErrorActionPreference = $prev
}
$out | ForEach-Object { "$_" }
if ($code -ne 0) { throw "[Oultra29] Uji sipantau_app gagal (exit $code)." }
Write-Host "[OK] Login sipantau_app, isolasi RLS, & append-only audit_logs terverifikasi." -ForegroundColor Green
