Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# [Oultra29] Verifikasi filter opdId & tahunAnggaran untuk GET /api/v1/ppk/contracts
$baseUrl = if ($env:API_BASE_URL) { $env:API_BASE_URL.TrimEnd('/') } else { 'http://127.0.0.1:4010' }

$res2026 = Invoke-RestMethod -Uri "$baseUrl/api/v1/ppk/contracts?opdId=dpupr-karimun&tahunAnggaran=2026" -Method Get
$rows2026 = if ($res2026.PSObject.Properties.Name -contains 'data') { @($res2026.data) } else { @($res2026.items) }
if ($rows2026.Count -ne 2) {
  throw "Expected 2 contracts for dpupr-karimun TA 2026, got $($rows2026.Count)."
}

$res2025 = Invoke-RestMethod -Uri "$baseUrl/api/v1/ppk/contracts?opdId=dpupr-karimun&tahunAnggaran=2025" -Method Get
$rows2025 = if ($res2025.PSObject.Properties.Name -contains 'data') { @($res2025.data) } else { @($res2025.items) }
if ($rows2025.Count -ne 0) {
  throw "Expected 0 contracts for dpupr-karimun TA 2025, got $($rows2025.Count)."
}

Write-Host "OK: ppk/contracts smoke test passed (TA 2026: $($rows2026.Count), TA 2025: $($rows2025.Count))."