$ErrorActionPreference = "Stop"

$Workspace = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Python = $env:VEHICLE_YOLO_PYTHON
if (-not $Python) {
  $Python = "C:\Users\2789\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
}

$ModelDir = Join-Path $Workspace "models\vehicle-damage"
$ModelPath = Join-Path $ModelDir "best.pt"
$ModelUrl = "https://huggingface.co/harpreetsahota/car-dd-segmentation-yolov11/resolve/main/best.pt"

New-Item -ItemType Directory -Force -Path $ModelDir | Out-Null

Write-Host "Installing YOLO and OCR dependencies with $Python"
& $Python -m pip install --upgrade ultralytics huggingface-hub rapidocr-onnxruntime

if (-not (Test-Path -LiteralPath $ModelPath)) {
  Write-Host "Downloading vehicle damage YOLO model to $ModelPath"
  Invoke-WebRequest -Uri $ModelUrl -OutFile $ModelPath
} else {
  Write-Host "Model already exists at $ModelPath"
}

Write-Host "Vehicle YOLO setup ready."
Write-Host "Set VEHICLE_YOLO_MODEL_PATH=$ModelPath if you run the service from another workspace."
