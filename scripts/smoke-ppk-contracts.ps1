Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# [Oultra29] Verifikasi filter opdId & tahunAnggaran untuk GET /api/v1/ppk/contracts
$baseUrl = if ($env:API_BASE_URL) { $env:API_BASE_URL.TrimEnd('/') } else { 'http://127.0.0.1:4010' }

function Get-ContractRows([object]$payload) {
  if ($null -eq $payload) { return [object[]]@() }
  $propNames = @($payload.PSObject.Properties | ForEach-Object { $_.Name })
  if ($propNames -contains 'data' -and $null -ne $payload.data) {
    return [object[]]@($payload.data)
  }
  if ($propNames -contains 'items' -and $null -ne $payload.items) {
    return [object[]]@($payload.items)
  }
  return [object[]]@()
}

function Get-RowCount([object[]]$rows) {
  if ($null -eq $rows) { return 0 }
  try {
    return [int]$rows.Length
  } catch {
    return 0
  }
}

$raw2026  = (Invoke-WebRequest -Uri "$baseUrl/api/v1/ppk/contracts?opdId=dpupr-karimun&tahunAnggaran=2026" -UseBasicParsing).Content
$res2026  = $raw2026 | ConvertFrom-Json
$rows2026 = Get-ContractRows $res2026
$count2026 = Get-RowCount $rows2026
if ($count2026 -ne 2) {
  throw "Expected 2 contracts for dpupr-karimun TA 2026, got $count2026. Raw: $raw2026"
}

$raw2025  = (Invoke-WebRequest -Uri "$baseUrl/api/v1/ppk/contracts?opdId=dpupr-karimun&tahunAnggaran=2025" -UseBasicParsing).Content
$res2025  = $raw2025 | ConvertFrom-Json
$rows2025 = Get-ContractRows $res2025
$count2025 = Get-RowCount $rows2025
if ($count2025 -ne 0) {
  throw "Expected 0 contracts for dpupr-karimun TA 2025, got $count2025. Raw: $raw2025"
}

Write-Host "OK: ppk/contracts smoke test passed (TA 2026: $count2026, TA 2025: $count2025)."