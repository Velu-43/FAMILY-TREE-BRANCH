# One-click Windows local development launcher for FAMILY TREE BRANCH
# Starts Django API (port 8000) and Next.js Web (port 3000) in separate PowerShell windows.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Py = Join-Path $Root "backend\.venv\Scripts\python.exe"

if (-not (Test-Path $Py)) {
    Write-Host "ERROR: Virtual environment not found at $Py" -ForegroundColor Red
    Write-Host "Run: python -m venv backend\.venv; backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt"
    exit 1
}

Write-Host "Running database migrations..." -ForegroundColor Cyan
& $Py (Join-Path $Root "backend\manage.py") migrate

Write-Host "Seeding Indian demo family (safe & idempotent in DEBUG mode)..." -ForegroundColor Cyan
& $Py (Join-Path $Root "backend\manage.py") seed_demo_family

Write-Host "Starting Django API on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root'; & '$Py' backend\manage.py runserver 8000"

Write-Host "Starting Next.js Web on http://localhost:3000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root'; npm --prefix web run dev"

Write-Host "`nBoth servers started!" -ForegroundColor Green
Write-Host "  Web App:      http://localhost:3000"
Write-Host "  API Swagger:  http://localhost:8000/api/v1/docs/"
Write-Host "  Demo Login:   demo.admin@ftb.local / DemoFamily!2026"
