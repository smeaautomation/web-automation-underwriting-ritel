param(
  [string]$OutputPath = "output/vehicle-angle-ocr-ai-qa-production-batch.json",
  [string]$ApiUrl = "http://127.0.0.1:18890/screen-vehicle-photo-fast",
  [int]$Limit = 0,
  [string[]]$OnlyIds = @(),
  [string]$ProductionRoot = "",
  [int]$SampleN = 0,
  [string]$LedgerPath = "",
  [switch]$NoResume,
  [switch]$IncludePlateSlotsWithoutPlate
)

$ErrorActionPreference = "Stop"
$tmp = "output/vehicle-ai-qa-tmp"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

$samples = @(
  @{ id="ahmad-front"; slot="frontView"; plate="B1931RKA"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Ahmad Muhajir/2025-02-17 - 703.601.110.25.00060-666-000/1_Input/Foto Tampak Depan.jpeg" },
  @{ id="ahmad-rear"; slot="backView"; plate="B1931RKA"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Ahmad Muhajir/2025-02-17 - 703.601.110.25.00060-666-000/1_Input/Foto Tampak Belakang.jpeg" },
  @{ id="ahmad-left"; slot="leftView"; plate="B1931RKA"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Ahmad Muhajir/2025-02-17 - 703.601.110.25.00060-666-000/1_Input/Foto Tampak Kiri.jpeg" },
  @{ id="ahmad-right"; slot="rightView"; plate="B1931RKA"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Ahmad Muhajir/2025-02-17 - 703.601.110.25.00060-666-000/1_Input/Foto Tampak Kanan.jpeg" },

  @{ id="dwi-right"; slot="rightView"; plate="L1027BAR"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Dra Dwi Infisitawati/2024-11-13 - NO-POLIS/1_Input/Foto Bagian Kanan.jpg" },
  @{ id="dwi-rear"; slot="backView"; plate="L1027BAR"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Dra Dwi Infisitawati/2024-11-13 - NO-POLIS/1_Input/Foto Bagian Belakang.jpg" },

  @{ id="norman-front-angle-right"; slot="frontAngle"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Muhammad Norman/2024-12-20 - 701.601.100.24.00079000000/1_Input/Foto Tampak Depan Kanan.jpeg" },
  @{ id="norman-front-angle-left"; slot="frontAngle"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Muhammad Norman/2024-12-20 - 701.601.100.24.00079000000/1_Input/Foto Tampak Depan Kiri.jpeg" },

  @{ id="alya-front"; slot="frontView"; plate="B2403SRK"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Alya Faiza QQ Eka Bhayu Setta/2025-12-22 - 701.601.100.25.00093000000/1_Input/Tampak Depan.jpeg" },
  @{ id="alya-left-rear-angle"; slot="leftView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Alya Faiza QQ Eka Bhayu Setta/2025-12-22 - 701.601.100.25.00093000000/1_Input/Tampak Belakang Sebelah Kiri.jpeg" },
  @{ id="alya-right-rear-angle"; slot="rightView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Alya Faiza QQ Eka Bhayu Setta/2025-12-22 - 701.601.100.25.00093000000/1_Input/Tampak Belakang Sebelah Kanan.jpeg" },

  @{ id="cahyo-front"; slot="frontView"; plate="B1756NJI"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Cahyo Adi/2024-10-18 - 703.601.100.24.00630-000-000/1_Input/Dok Akseptasi/Foto tampak Depan.jpg" },
  @{ id="cahyo-left"; slot="leftView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Cahyo Adi/2024-10-18 - 703.601.100.24.00630-000-000/1_Input/Dok Akseptasi/Foto Tampak Kiri.jpg" },
  @{ id="cahyo-right"; slot="rightView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Cahyo Adi/2024-10-18 - 703.601.100.24.00630-000-000/1_Input/Dok Akseptasi/Foto Tampak Kanan.jpg" },

  @{ id="fari-front"; slot="frontView"; plate="B1284DZQ"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Fari Andreamsyah/2025/9_Arsip/Foto Tampak depan.jpg" },
  @{ id="fari-rear"; slot="backView"; plate="B1284DZQ"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Fari Andreamsyah/2025/9_Arsip/Foto Tampak Belakang.jpg" },
  @{ id="fari-left"; slot="leftView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Fari Andreamsyah/2025/9_Arsip/FOTO TAMPAK KIRI.jpg" },
  @{ id="fari-right"; slot="rightView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Fari Andreamsyah/2025/9_Arsip/Foto Tampak Kanan.jpg" },

  @{ id="sinergi-front"; slot="frontView"; plate="B9527TCE"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/PT Sinergi San Perkasa/New folder/2025-02-12 - NO-POLIS/1_Input/Tampak Depan.jpg" },
  @{ id="sinergi-left"; slot="leftView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/PT Sinergi San Perkasa/New folder/2025-02-12 - NO-POLIS/1_Input/Tampak Kiri.jpg" },

  @{ id="surya-rear"; slot="backView"; plate="B2759KZP"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/PT Surya Bintang Cemerlang/2025-01-10 - NO-POLIS/1_Input/Foto Tampak Belakang.jpg" },
  @{ id="surya-right"; slot="rightView"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/PT Surya Bintang Cemerlang/2025-01-10 - NO-POLIS/1_Input/Foto Tampak Kanan.jpg" },

  @{ id="grace-front-angle-right"; slot="frontAngle"; plate="F1741FBG"; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/Grace Widya Tjahjadi/2024-12-05 - NO-POLIS/1_Input/Foto Depan Tampak Kanan.jpg" },
  @{ id="ibrahim-front-angle-right"; slot="frontAngle"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/Ibrahim Faruk/204.601.700.24.00715000000/2024-12-09 - NO-POLIS/1_Input/Foto Depan Tampak Kanan.jpg" },
  @{ id="ibrahim-front-angle-left"; slot="frontAngle"; plate=""; path="D:/OD SMEA/OneDrive - Asuransi Jasa Indonesia/Tertanggung/Online Chanel RO Jakarta/Ibrahim Faruk/204.601.700.24.00716800000/2024-12-09 - NO-POLIS/1_Input/Foto Depan Tampak Kiri.jpg" }
)

function Normalize-Plate($value) {
  if ($null -eq $value) { return "" }
  return ($value.ToString().ToUpper() -replace "[^A-Z0-9]", "")
}

function Parse-JsonLoose($raw) {
  if ($null -eq $raw) { $raw = "" }
  try { return $raw | ConvertFrom-Json -ErrorAction Stop } catch {}
  $m = [regex]::Match($raw.ToString(), "\{[\s\S]*\}")
  if ($m.Success) {
    try { return $m.Value | ConvertFrom-Json -ErrorAction Stop } catch {}
  }
  return [pscustomobject]@{ error = "parse_failed"; raw = $raw.ToString().Substring(0, [Math]::Min(1000, $raw.ToString().Length)) }
}

function Plate-Core($value) {
  $normalized = Normalize-Plate $value
  $m = [regex]::Match($normalized, "[0-9]{1,4}[A-Z0-9]{1,4}$")
  if ($m.Success) { return $m.Value }
  return $normalized
}

function Plate-Compatible($a, $b) {
  $pa = Normalize-Plate $a
  $pb = Normalize-Plate $b
  if (-not $pa -or -not $pb) { return $false }
  if ($pa -eq $pb) { return $true }
  $ca = Plate-Core $pa
  $cb = Plate-Core $pb
  return ($ca -and $cb -and ($ca -eq $cb -or $pa.EndsWith($cb) -or $pb.EndsWith($ca)))
}

function Required-View($slot) {
  switch ($slot) {
    "frontView" { return "front" }
    "backView" { return "rear" }
    "leftView" { return "left_side" }
    "rightView" { return "right_side" }
    "frontAngle" { return "front_angle" }
    default { return "unknown" }
  }
}

function View-Compatible($required, $actual) {
  if ($required -eq $actual) { return $true }
  if ($required -eq "front" -and $actual -eq "front_angle") { return $true }
  return $false
}

function View-AmbiguousForRequired($required, $actual) {
  return ($required -in @("left_side", "right_side") -and $actual -eq "side")
}

function Get-Percentile($values, [double]$quantile) {
  $numbers = @($values | Where-Object { $null -ne $_ } | ForEach-Object { [double]$_ } | Sort-Object)
  if (-not $numbers.Count) { return $null }
  $index = [int][Math]::Floor(($numbers.Count - 1) * $quantile)
  return [int][Math]::Round($numbers[$index])
}

function Hash-Text($value) {
  $sha1 = [System.Security.Cryptography.SHA1]::Create()
  try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes([string]$value)
    return -join ($sha1.ComputeHash($bytes) | ForEach-Object { $_.ToString("x2") })
  } finally {
    $sha1.Dispose()
  }
}

function Infer-SlotFromName($path) {
  $name = [IO.Path]::GetFileNameWithoutExtension($path).ToLowerInvariant()
  if ($name -match "(depan|front).*(kanan|kiri|right|left)|front.?angle|serong.?depan") { return "frontAngle" }
  if ($name -match "(belakang|rear|back).*(kanan|right)|(kanan|right).*(belakang|rear|back)") { return "rightView" }
  if ($name -match "(belakang|rear|back).*(kiri|left)|(kiri|left).*(belakang|rear|back)") { return "leftView" }
  if ($name -match "depan|front|tampak depan") { return "frontView" }
  if ($name -match "belakang|rear|back|tampak belakang") { return "backView" }
  if ($name -match "kiri|left|bagian kiri|tampak kiri") { return "leftView" }
  if ($name -match "kanan|right|bagian kanan|tampak kanan") { return "rightView" }
  return ""
}

function New-ProductionSamples($root, [int]$maxCount) {
  $extensions = @(".jpg", ".jpeg", ".png", ".webp")
  $files = Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $extensions -contains $_.Extension.ToLowerInvariant() } |
    Sort-Object FullName
  $rows = New-Object System.Collections.Generic.List[object]
  foreach ($file in $files) {
    $slot = Infer-SlotFromName $file.FullName
    if (-not $slot) { continue }
    if ($slot -in @("frontView", "backView", "frontAngle") -and -not $IncludePlateSlotsWithoutPlate) { continue }
    $relative = $file.FullName.Substring($root.Length).TrimStart("\", "/")
    $id = "$slot-$((Hash-Text $relative).Substring(0, 12))"
    $rows.Add(@{
      id = $id
      slot = $slot
      plate = ""
      path = $file.FullName
      source = "production_sample"
    })
    if ($maxCount -gt 0 -and $rows.Count -ge $maxCount) { break }
  }
  return @($rows.ToArray())
}

function Add-LedgerRow($path, $row) {
  $line = $row | ConvertTo-Json -Depth 12 -Compress
  $resolvedPath = $path
  if (-not [IO.Path]::IsPathRooted($resolvedPath)) {
    $resolvedPath = Join-Path (Get-Location).Path $resolvedPath
  }
  [System.IO.File]::AppendAllText($resolvedPath, "$line`r`n", [System.Text.Encoding]::UTF8)
}

function Read-LedgerRows($path) {
  if (-not (Test-Path -LiteralPath $path)) { return @() }
  return @(Get-Content -LiteralPath $path | Where-Object { $_.Trim() } | ForEach-Object {
    try { $_ | ConvertFrom-Json -ErrorAction Stop } catch { $null }
  } | Where-Object { $null -ne $_ })
}

if ($ProductionRoot) {
  $take = if ($SampleN -gt 0) { $SampleN } elseif ($Limit -gt 0) { $Limit } else { 100 }
  $samples = New-ProductionSamples $ProductionRoot $take
}

if ($Limit -gt 0) {
  $samples = $samples | Select-Object -First $Limit
}
if ($OnlyIds.Count -gt 0) {
  $wantedIds = @{}
  foreach ($id in $OnlyIds) {
    foreach ($part in $id.Split(",")) {
      $trimmed = $part.Trim()
      if ($trimmed) { $wantedIds[$trimmed] = $true }
    }
  }
  $samples = $samples | Where-Object { $wantedIds.ContainsKey($_.id) }
}

$summaryPath = $OutputPath
if (-not $LedgerPath -and $OutputPath.ToLowerInvariant().EndsWith(".jsonl")) {
  $LedgerPath = $OutputPath
  $summaryPath = [IO.Path]::ChangeExtension($OutputPath, ".summary.json")
}
if ($LedgerPath) {
  New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName((Resolve-Path -LiteralPath ".")) + "\output") | Out-Null
  $ledgerDir = [IO.Path]::GetDirectoryName($LedgerPath)
  if ($ledgerDir) { New-Item -ItemType Directory -Force -Path $ledgerDir | Out-Null }
}

$completedIds = @{}
if ($LedgerPath -and -not $NoResume) {
  foreach ($row in (Read-LedgerRows $LedgerPath)) {
    if ($row.sample.id) { $completedIds[$row.sample.id] = $true }
  }
}

$rows = @()
foreach ($sample in $samples) {
  if ($completedIds.ContainsKey($sample.id)) {
    Write-Host "SKIP $($sample.id) already in ledger"
    continue
  }
  Write-Host "QA $($sample.id)"
  if (-not (Test-Path -LiteralPath $sample.path)) {
    $row = [pscustomobject]@{
      sample = [pscustomobject]@{ id = $sample.id; slot = $sample.slot; path = $sample.path }
      skipped = $true
      reason = "file_not_found"
    }
    $rows += $row
    if ($LedgerPath) { Add-LedgerRow $LedgerPath $row }
    continue
  }

  $imageDataUrl = "data:image/jpeg;base64," + [Convert]::ToBase64String([IO.File]::ReadAllBytes($sample.path))
  $started = Get-Date
  $body = @{
    declaredData = @{ slot = $sample.slot; vehicleType = "Mobil Penumpang"; plateNumber = $sample.plate }
    imageDataUrl = $imageDataUrl
  } | ConvertTo-Json -Depth 6
  try {
    $engineJson = Invoke-RestMethod -Uri $ApiUrl -Method Post -ContentType "application/json" -Body $body -TimeoutSec 90
  } catch {
    $wallMs = [int]((Get-Date) - $started).TotalMilliseconds
    $row = [pscustomobject]@{
      sample = [pscustomobject]@{ id = $sample.id; slot = $sample.slot; path = $sample.path; declared_plate = $sample.plate }
      engine = [pscustomobject]@{ wallMs = $wallMs; error = $_.Exception.Message }
      ai = $null
      required_view = Required-View $sample.slot
      view_disagree = $true
      ocr_disagree = $false
      disagree = $true
    }
    $rows += $row
    $row | ConvertTo-Json -Depth 8
    continue
  }
  $wallMs = [int]((Get-Date) - $started).TotalMilliseconds
  $engine = [pscustomobject]@{
    wallMs = $wallMs
    result = $engineJson.decision.result
    reason = $engineJson.decision.reason
    detected_view = $engineJson.evidence.detected_view
    confidence = $engineJson.evidence.evidence_confidence
    plate = $engineJson.evidence.plate_ocr.normalized
    plate_status = $engineJson.evidence.plate_ocr.status
    modelMs = $engineJson.modelElapsedMs
  }

  $aiOut = Join-Path $tmp ($sample.id + ".txt")
  $prompt = "Inspect the attached vehicle photo as QA for upload screening. Return only JSON with these exact keys: detected_view, plate_visible, plate_text, plate_normalized, confidence, reason. Use detected_view one of front, rear, left_side, right_side, front_angle, side, document, non_vehicle, unknown. For this insurance upload convention, a side-profile photo with vehicle front toward the photo-left is usually left_side, and vehicle front toward the photo-right is usually right_side. If the image is a side view but you are not certain which side it is, return side instead of guessing. plate_normalized must be uppercase alphanumeric only and must not include tax/date/month text. Slot being tested: $($sample.slot)."
  $aiStarted = Get-Date
  cmd /c "codex exec -m gpt-5.4-mini --cd `"$PWD`" --image `"$($sample.path)`" -o `"$aiOut`" `"$prompt`"" | Out-Null
  $aiWallMs = [int]((Get-Date) - $aiStarted).TotalMilliseconds
  if (Test-Path -LiteralPath $aiOut) {
    $ai = Parse-JsonLoose (Get-Content -LiteralPath $aiOut -Raw)
  } else {
    $ai = [pscustomobject]@{ error = "ai_output_missing" }
  }
  if ($ai.plate_normalized) { $ai.plate_normalized = Normalize-Plate $ai.plate_normalized }

  $requiredView = Required-View $sample.slot
  $aiConfidence = 0.0
  if ($ai.confidence) { $aiConfidence = [double]$ai.confidence }
  $aiSlotOk = View-Compatible $requiredView $ai.detected_view
  $engineSlotOk = View-Compatible $requiredView $engine.detected_view
  $aiViewAmbiguous = View-AmbiguousForRequired $requiredView $ai.detected_view
  $viewDisagree = -not $aiViewAmbiguous -and (($engine.result -eq "accept" -and -not $aiSlotOk) -or (($engineSlotOk -ne $aiSlotOk) -and $aiConfidence -ge 0.8))
  $ocrDisagree = $false
  if ($sample.plate -and $requiredView -in @("front", "rear", "front_angle") -and $ai.plate_visible -eq $true -and $ai.plate_normalized) {
    $ocrDisagree = -not (Plate-Compatible $engine.plate $ai.plate_normalized)
  }

  $row = [pscustomobject]@{
    sample = [pscustomobject]@{ id = $sample.id; slot = $sample.slot; path = $sample.path; declared_plate = $sample.plate }
    engine = $engine
    ai = $ai
    required_view = $requiredView
    view_disagree = $viewDisagree
    ai_view_ambiguous = $aiViewAmbiguous
    ocr_disagree = $ocrDisagree
    disagree = [bool]($viewDisagree -or $ocrDisagree)
    timings = [pscustomobject]@{
      engine_wall_ms = $engine.wallMs
      engine_model_ms = $engine.modelMs
      ai_wall_ms = $aiWallMs
    }
  }
  $rows += $row
  if ($LedgerPath) { Add-LedgerRow $LedgerPath $row }
  $row | ConvertTo-Json -Depth 8
}

$allRows = if ($LedgerPath) { @(Read-LedgerRows $LedgerPath) } else { @($rows) }
$allRows = @($allRows)
$engineWallValues = @($allRows | ForEach-Object { if ($_.timings.engine_wall_ms) { $_.timings.engine_wall_ms } elseif ($_.engine.wallMs) { $_.engine.wallMs } })
$engineModelValues = @($allRows | ForEach-Object { if ($_.timings.engine_model_ms) { $_.timings.engine_model_ms } elseif ($_.engine.modelMs) { $_.engine.modelMs } })
$aiWallValues = @($allRows | ForEach-Object { if ($_.timings.ai_wall_ms) { $_.timings.ai_wall_ms } })
$summary = [pscustomobject]@{
  total = $allRows.Count
  skipped = @($allRows | Where-Object { $_.skipped }).Count
  disagreements = @($allRows | Where-Object { $_.disagree }).Count
  view_disagreements = @($allRows | Where-Object { $_.view_disagree }).Count
  ai_view_ambiguous = @($allRows | Where-Object { $_.ai_view_ambiguous }).Count
  ocr_disagreements = @($allRows | Where-Object { $_.ocr_disagree }).Count
  latency = [pscustomobject]@{
    engine_wall_ms = [pscustomobject]@{ p50 = Get-Percentile $engineWallValues 0.50; p95 = Get-Percentile $engineWallValues 0.95; p99 = Get-Percentile $engineWallValues 0.99 }
    engine_model_ms = [pscustomobject]@{ p50 = Get-Percentile $engineModelValues 0.50; p95 = Get-Percentile $engineModelValues 0.95; p99 = Get-Percentile $engineModelValues 0.99 }
    ai_wall_ms = [pscustomobject]@{ p50 = Get-Percentile $aiWallValues 0.50; p95 = Get-Percentile $aiWallValues 0.95; p99 = Get-Percentile $aiWallValues 0.99 }
  }
}

[pscustomobject]@{
  createdAt = (Get-Date).ToUniversalTime().ToString("o")
  apiUrl = $ApiUrl
  productionRoot = $ProductionRoot
  ledgerPath = $LedgerPath
  summary = $summary
  results = if ($LedgerPath) { $null } else { $rows }
} | ConvertTo-Json -Depth 10 | Set-Content -Path $summaryPath -Encoding UTF8

Write-Host "WROTE $summaryPath"
if ($LedgerPath) { Write-Host "LEDGER $LedgerPath" }
Write-Host ($summary | ConvertTo-Json -Depth 4)
