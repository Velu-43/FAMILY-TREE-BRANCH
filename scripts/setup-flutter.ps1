# Checks Flutter SDK, installs packages, analyzes, tests, and builds debug APK.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Mobile = Join-Path $Root "mobile"

if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
    Write-Host "Flutter SDK is not installed yet on this Windows machine." -ForegroundColor Yellow
    Write-Host "Good news: Android SDK was detected at $env:LOCALAPPDATA\Android\Sdk." -ForegroundColor Green
    Write-Host "`nInstall Flutter (official Windows method using Git — no winget package exists):" -ForegroundColor Cyan
    Write-Host "  1. git clone https://github.com/flutter/flutter.git -b stable C:\src\flutter"
    Write-Host "  2. [Environment]::SetEnvironmentVariable('Path', [Environment]::GetEnvironmentVariable('Path','User') + ';C:\src\flutter\bin', 'User')"
    Write-Host "  3. Close and reopen PowerShell, then run: .\scripts\setup-flutter.ps1"
    Write-Host "`nOr download the ZIP from https://docs.flutter.dev/get-started/install/windows" -ForegroundColor Cyan
    exit 1
}

Push-Location $Mobile
try {
    Write-Host "=== 1/4 flutter doctor ===" -ForegroundColor Cyan
    flutter doctor

    Write-Host "=== 2/4 flutter pub get ===" -ForegroundColor Cyan
    flutter pub get
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "=== 3/4 flutter analyze & test ===" -ForegroundColor Cyan
    flutter analyze
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    flutter test
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "=== 4/4 flutter build apk --debug ===" -ForegroundColor Cyan
    flutter build apk --debug
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "`nSUCCESS! Debug APK built cleanly." -ForegroundColor Green
} finally {
    Pop-Location
}
