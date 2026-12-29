# One-click quality verification script (Backend + Frontend)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Venv = Join-Path $Root "backend\.venv\Scripts"

Write-Host "=== 1/5 Django system check & migrations ===" -ForegroundColor Cyan
& (Join-Path $Venv "python.exe") (Join-Path $Root "backend\manage.py") check
& (Join-Path $Venv "python.exe") (Join-Path $Root "backend\manage.py") makemigrations --check --dry-run

Write-Host "=== 2/5 Backend pytest suite ===" -ForegroundColor Cyan
& (Join-Path $Venv "pytest.exe") (Join-Path $Root "backend\tests") -c (Join-Path $Root "backend\pytest.ini")

Write-Host "=== 3/5 Backend ruff lint ===" -ForegroundColor Cyan
& (Join-Path $Venv "ruff.exe") check (Join-Path $Root "backend\apps") (Join-Path $Root "backend\config") (Join-Path $Root "backend\tests")

Write-Host "=== 4/5 Frontend TypeScript check ===" -ForegroundColor Cyan
npm --prefix (Join-Path $Root "web") run typecheck

Write-Host "=== 5/5 Frontend Next.js production build ===" -ForegroundColor Cyan
npm --prefix (Join-Path $Root "web") run build

Write-Host "`nAll checks passed!" -ForegroundColor Green
