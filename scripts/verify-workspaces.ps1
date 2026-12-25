# [Oultra29] Build @sipantau/shared + Typecheck & Unit Test seluruh workspace SI-PANTAU KONSTRUKSI
param(
    [switch]$SkipTypecheck,
    [switch]$StopOnFailure
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = 'D:\Aplikasi\SI-PANTAU KONSTRUKSI'
Set-Location -LiteralPath $repoRoot

$workspaces = @(
    @{ Name = '@sipantau/shared';  Dir = 'packages\shared'  },
    @{ Name = '@sipantau/backend'; Dir = 'apps\backend'     },
    @{ Name = '@sipantau/web';     Dir = 'apps\web'         },
    @{ Name = '@sipantau/android'; Dir = 'apps\android'     }
)

$results = [System.Collections.Generic.List[PSCustomObject]]::new()

Write-Host "[Oultra29] 1/3 Build @sipantau/shared..." -ForegroundColor Cyan
$sharedPkgPath = Join-Path $repoRoot 'packages\shared\package.json'
$sharedPkg = Get-Content -LiteralPath $sharedPkgPath -Raw | ConvertFrom-Json
$hasSharedBuild = $sharedPkg.PSObject.Properties.Match('scripts').Count -gt 0 -and
                  $sharedPkg.scripts.PSObject.Properties.Match('build').Count -gt 0

if ($hasSharedBuild) {
    pnpm --filter @sipantau/shared build
    if ($LASTEXITCODE -ne 0) {
        throw "[Oultra29] Gagal build @sipantau/shared (exit code $LASTEXITCODE)"
    }
    Write-Host "[OK] @sipantau/shared build selesai." -ForegroundColor Green
} else {
    Write-Host "[SKIP] @sipantau/shared tidak memiliki skrip build; lanjutkan." -ForegroundColor DarkGray
}

foreach ($ws in $workspaces) {
    $pkgName = $ws.Name
    $pkgDir  = Join-Path $repoRoot $ws.Dir
    $pkgJson = Join-Path $pkgDir 'package.json'

    $typecheckStatus = 'SKIP'
    $testStatus      = 'SKIP'
    $detail          = ''

    if (-not (Test-Path -LiteralPath $pkgJson)) {
        $results.Add([PSCustomObject]@{
            Workspace = $pkgName
            Typecheck = 'MISSING'
            Test      = 'MISSING'
            Detail    = 'package.json tidak ditemukan'
        })
        continue
    }

    if (-not $SkipTypecheck) {
        Write-Host "[Oultra29] Typecheck: $pkgName" -ForegroundColor Cyan
        pnpm --filter $pkgName --if-present typecheck
        if ($LASTEXITCODE -eq 0) {
            $typecheckStatus = 'PASS'
        } else {
            $typecheckStatus = 'FAIL'
            $detail = "typecheck exit=$LASTEXITCODE"
            if ($StopOnFailure) {
                $results.Add([PSCustomObject]@{
                    Workspace = $pkgName
                    Typecheck = $typecheckStatus
                    Test      = $testStatus
                    Detail    = $detail
                })
                break
            }
        }
    }

    Write-Host "[Oultra29] Unit Test: $pkgName" -ForegroundColor Cyan
    $pkgObj = Get-Content -LiteralPath $pkgJson -Raw | ConvertFrom-Json
    $hasTestScript = $pkgObj.PSObject.Properties.Match('scripts').Count -gt 0 -and
                     $pkgObj.scripts.PSObject.Properties.Match('test').Count -gt 0

    if (-not $hasTestScript) {
        $testStatus = 'NO_SCRIPT'
    } else {
        $testCmd = [string]$pkgObj.scripts.test
        $testCount = 0

        if ($pkgName -eq '@sipantau/shared') {
            $distDir = Join-Path $pkgDir 'dist'
            if (Test-Path -LiteralPath $distDir) {
                $found = @(Get-ChildItem -LiteralPath $distDir -Recurse -Filter '*.test.js' -ErrorAction SilentlyContinue)
                $testCount = $found.Length
            }
        } elseif ($pkgName -eq '@sipantau/backend') {
            $srcDir = Join-Path $pkgDir 'src'
            if (Test-Path -LiteralPath $srcDir) {
                $found = @(Get-ChildItem -LiteralPath $srcDir -Recurse -Filter '*.test.ts' -ErrorAction SilentlyContinue)
                $testCount = $found.Length
            }
        } elseif ($testCmd.Trim() -eq 'node --test') {
            $found = @(Get-ChildItem -LiteralPath $pkgDir -Recurse -Include '*.test.js','*.test.ts','*.test.mjs' -ErrorAction SilentlyContinue |
                       Where-Object { $_.FullName -notmatch '\\node_modules\\' })
            $testCount = $found.Length
        } else {
            $testCount = 1
        }

        if ($testCount -eq 0) {
            $testStatus = 'NO_TESTS'
            $detail = if ($detail) { "$detail; belum ada file *.test.*" } else { 'belum ada file *.test.*' }
        } else {
            pnpm --filter $pkgName test
            if ($LASTEXITCODE -eq 0) {
                $testStatus = 'PASS'
            } else {
                $testStatus = 'FAIL'
                $detail = if ($detail) { "$detail; test exit=$LASTEXITCODE" } else { "test exit=$LASTEXITCODE" }
                if ($StopOnFailure) {
                    $results.Add([PSCustomObject]@{
                        Workspace = $pkgName
                        Typecheck = $typecheckStatus
                        Test      = $testStatus
                        Detail    = $detail
                    })
                    break
                }
            }
        }
    }

    $results.Add([PSCustomObject]@{
        Workspace = $pkgName
        Typecheck = $typecheckStatus
        Test      = $testStatus
        Detail    = $detail
    })
}

Write-Host ""
Write-Host "[Oultra29] Ringkasan Verifikasi SI-PANTAU KONSTRUKSI:" -ForegroundColor Yellow
$results | Format-Table -AutoSize

$failed = @($results | Where-Object { $_.Typecheck -eq 'FAIL' -or $_.Test -eq 'FAIL' })
if ($failed.Count -gt 0) {
    exit 1
}