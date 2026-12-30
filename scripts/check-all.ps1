# One-click quality verification script (Backend + Frontend)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Venv = Join-Path $Root "backend\.venv\Scripts"

function Assert-ExitCode([string]$StepName) {
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED: $StepName (exit code $LASTEXITCODE)" -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

Write-Host "=== 1/5 Django system check & migrations ===" -ForegroundColor Cyan
& (Join-Path $Venv "python.exe") (Join-Path $Root "backend\manage.py") check
Assert-ExitCode "Django system check"
& (Join-Path $Venv "python.exe") (Join-Path $Root "backend\manage.py") makemigrations --check --dry-run
Assert-ExitCode "Migrations drift check"

Write-Host "=== 2/5 Backend pytest suite ===" -ForegroundColor Cyan
& (Join-Path $Venv "pytest.exe") (Join-Path $Root "backend\tests") -c (Join-Path $Root "backend\pytest.ini")
Assert-ExitCode "pytest"

Write-Host "=== 3/5 Backend ruff lint ===" -ForegroundColor Cyan
& (Join-Path $Venv "ruff.exe") check (Join-Path $Root "backend\apps") (Join-Path $Root "backend\config") (Join-Path $Root "backend\tests")
Assert-ExitCode "ruff"

Write-Host "=== 4/5 Frontend TypeScript check ===" -ForegroundColor Cyan
npm --prefix (Join-Path $Root "web") run typecheck
Assert-ExitCode "tsc --noEmit"

Write-Host "=== 5/5 Frontend Next.js production build ===" -ForegroundColor Cyan
npm --prefix (Join-Path $Root "web") run build
Assert-ExitCode "next build"

Write-Host "`nAll checks passed!" -ForegroundColor Green
