# [Oultra29] Provisi & verifikasi role aplikasi sipantau_app SI-PANTAU KONSTRUKSI
param(
  [string]$DatabaseUrl = $(if ($env:DATABASE_URL) { $env:DATABASE_URL } else { $p = if ($env:PGPASSWORD) { $env:PGPASSWORD } else { "postgres" }; "postgres://postgres:$p@127.0.0.1:5432/sipantau_karimun" }),
  [string]$AppRolePassword = $(if ($env:SIPANTAU_APP_PASSWORD) { $env:SIPANTAU_APP_PASSWORD } else { "ChangeMe_SipantauApp_2026!" }),
  [string]$SqlFile = "scripts\setup-app-role.sql"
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
$escapedPwd = $AppRolePassword -replace "'", "''"
$optionsArg = "-c sipantau.app_role_password='$escapedPwd'"
$prev = $ErrorActionPreference
try {
  $ErrorActionPreference = "Continue"
  $env:PGOPTIONS = $optionsArg
  $out = & $psqlPath $DatabaseUrl -v ON_ERROR_STOP=1 -f $resolvedSql 2>&1
  $code = $LASTEXITCODE
} finally {
  Remove-Item Env:PGOPTIONS -ErrorAction SilentlyContinue
  $ErrorActionPreference = $prev
}
$out | ForEach-Object { "$_" }
if ($code -ne 0) { throw "[Oultra29] Provisi sipantau_app gagal (exit $code)." }
Write-Host "[OK] Role sipantau_app siap & terverifikasi." -ForegroundColor Green
