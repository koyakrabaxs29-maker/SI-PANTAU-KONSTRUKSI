Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# [Oultra29] Verifikasi filter opdId & tahunAnggaran untuk GET /api/v1/ppk/contracts
$baseUrl = if ($env:API_BASE_URL) { $env:API_BASE_URL.TrimEnd('/') } else { 'http://127.0.0.1:4010' }

function Get-ContractRows([object]$payload) {
  if ($null -eq $payload) { return @() }
  $props = $payload.PSObject.Properties
  if ($props.Match('data').Count -gt 0 -and $null -ne $payload.data) {
    return @($payload.data)
  }
  if ($props.Match('items').Count -gt 0 -and $null -ne $payload.items) {
    return @($payload.items)
  }
  return @()
}

$res2026  = Invoke-RestMethod -Uri "$baseUrl/api/v1/ppk/contracts?opdId=dpupr-karimun&tahunAnggaran=2026" -Method Get
$rows2026 = Get-ContractRows $res2026
if ($rows2026.Count -ne 2) {
  throw "Expected 2 contracts for dpupr-karimun TA 2026, got $($rows2026.Count)."
}

$res2025  = Invoke-RestMethod -Uri "$baseUrl/api/v1/ppk/contracts?opdId=dpupr-karimun&tahunAnggaran=2025" -Method Get
$rows2025 = Get-ContractRows $res2025
if ($rows2025.Count -ne 0) {
  throw "Expected 0 contracts for dpupr-karimun TA 2025, got $($rows2025.Count)."
}

Write-Host "OK: ppk/contracts smoke test passed (TA 2026: $($rows2026.Count), TA 2025: $($rows2025.Count))."