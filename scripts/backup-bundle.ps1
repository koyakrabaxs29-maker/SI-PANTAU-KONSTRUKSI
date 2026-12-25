# [Oultra29] Cek status repo Git dan buat bundle cadangan SI-PANTAU KONSTRUKSI
param(
  [string]$BundleDir = "backups\git-bundles",
  [switch]$VerifyOnly
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repoRoot = "D:\Aplikasi\SI-PANTAU KONSTRUKSI"
Set-Location -LiteralPath $repoRoot
$gitCmd = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCmd) { throw "[Oultra29] git tidak ditemukan di PATH." }
$git = $gitCmd.Source
function Invoke-Git { param([string[]]$Args) $prev = $ErrorActionPreference; try { $ErrorActionPreference = "Continue"; $out = & $git @Args 2>&1; $code = $LASTEXITCODE } finally { $ErrorActionPreference = $prev }; [pscustomobject]@{ ExitCode=$code; Text=(($out | ForEach-Object { "$_" }) -join "`n").Trim() } }
$inside = Invoke-Git -Args @("rev-parse","--is-inside-work-tree")
if ($inside.ExitCode -ne 0 -or $inside.Text -ne "true") { throw "[Oultra29] Direktori bukan Git repository: $repoRoot" }
Write-Host "[Oultra29] Status Repository SI-PANTAU KONSTRUKSI" -ForegroundColor Cyan
$branch = (Invoke-Git -Args @("rev-parse","--abbrev-ref","HEAD")).Text
$headSha = (Invoke-Git -Args @("rev-parse","--short","HEAD")).Text
$remotes = (Invoke-Git -Args @("remote","-v")).Text
$statusShort = (Invoke-Git -Args @("status","--short")).Text
Write-Host "Branch  : $branch ($headSha)"
if ($remotes) { Write-Host "Remotes :`n$remotes" } else { Write-Host "Remotes : (belum ada)" }
if ($statusShort) {
  Write-Host "Changes : (ada perubahan belum di-commit - tidak masuk ke bundle!)" -ForegroundColor Yellow
  Write-Host $statusShort
} else {
  Write-Host "Changes : bersih (working tree clean)" -ForegroundColor Green
}
$bundleRoot = Join-Path $repoRoot $BundleDir
New-Item -ItemType Directory -Force -Path $bundleRoot | Out-Null
if ($VerifyOnly) {
  $latest = Get-ChildItem -LiteralPath $bundleRoot -Filter "*.bundle" -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $latest) { throw "[Oultra29] Tidak ada file .bundle di $bundleRoot" }
  $ver = Invoke-Git -Args @("bundle","verify",$latest.FullName)
  if ($ver.ExitCode -ne 0) { throw "[Oultra29] Gagal verifikasi bundle: $($ver.Text)" }
  Write-Host "[OK] Bundle terverifikasi: $($latest.FullName)" -ForegroundColor Green
  return
}
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$safeBranch = ($branch -replace "[^a-zA-Z0-9._-]", "_")
$bundleFile = Join-Path $bundleRoot "sipantau-karimun_${safeBranch}_${headSha}_${stamp}.bundle"
Write-Host "[Oultra29] Membuat Git bundle: $bundleFile" -ForegroundColor Cyan
$create = Invoke-Git -Args @("bundle","create",$bundleFile,"--all")
if ($create.ExitCode -ne 0) { throw "[Oultra29] Gagal membuat bundle: $($create.Text)" }
$verify = Invoke-Git -Args @("bundle","verify",$bundleFile)
if ($verify.ExitCode -ne 0) { throw "[Oultra29] Bundle gagal diverifikasi: $($verify.Text)" }
$hash = (Get-FileHash -LiteralPath $bundleFile -Algorithm SHA256).Hash.ToLowerInvariant()
$sizeMb = [math]::Round(((Get-Item -LiteralPath $bundleFile).Length / 1MB), 2)
$meta = [ordered]@{ created_at=(Get-Date -Format "o"); created_by="Oultra29"; repo="SI-PANTAU KONSTRUKSI"; branch=$branch; head=$headSha; bundle_file=$bundleFile; size_mb=$sizeMb; sha256=$hash; dirty_worktree=([bool]$statusShort) }
$metaPath = "$bundleFile.json"
($meta | ConvertTo-Json -Depth 3) | Set-Content -LiteralPath $metaPath -Encoding utf8
Write-Host "[OK] Bundle valid ($sizeMb MB) | SHA-256: $($hash.Substring(0,16))..." -ForegroundColor Green
Write-Host "[OK] Metadata: $metaPath" -ForegroundColor DarkGray
Get-ChildItem -LiteralPath $bundleRoot -Filter "*.bundle" -File | Sort-Object LastWriteTime -Descending | Select-Object Name, @{N="SizeMB";E={[math]::Round($_.Length/1MB,2)}}, LastWriteTime | Format-Table -AutoSize
