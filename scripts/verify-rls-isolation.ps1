Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = 'D:\Aplikasi\SI-PANTAU KONSTRUKSI'
$sqlFile = Join-Path $repoRoot 'scripts\verify-rls-isolation.sql'

$pgHost = if ($env:PGHOST) { $env:PGHOST } else { '127.0.0.1' }
$pgPort = if ($env:PGPORT) { $env:PGPORT } else { '5432' }
$pgDb   = if ($env:PGDATABASE) { $env:PGDATABASE } else { 'sipantau_karimun' }
$pgUser = if ($env:PGADMIN_USER) { $env:PGADMIN_USER } else { 'postgres' }

psql -h $pgHost -p $pgPort -U $pgUser -d $pgDb -f $sqlFile
if ($LASTEXITCODE -ne 0) {
  throw "[Oultra29] Verifikasi isolasi RLS gagal (exit code $LASTEXITCODE)."
}

Write-Host '[OK] Smoke test isolasi RLS contracts & audit_logs lulus (rollback bersih).' -ForegroundColor Green