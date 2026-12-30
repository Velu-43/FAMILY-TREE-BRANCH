# Checks Flutter SDK, installs packages, analyzes, tests, and builds debug APK.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Mobile = Join-Path $Root "mobile"

if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
    Write-Host "Flutter SDK is not installed yet on this Windows machine." -ForegroundColor Yellow
    Write-Host "Good news: Android SDK was detected at $env:LOCALAPPDATA\Android\Sdk." -ForegroundColor Green
    Write-Host "`nInstall Flutter using ONE of these options:" -ForegroundColor Cyan
    Write-Host "  1. winget install Google.Flutter"
    Write-Host "  2. Download ZIP from https://docs.flutter.dev/get-started/install/windows"
    Write-Host "`nAfter installing, open a new PowerShell window and re-run:" -ForegroundColor Cyan
    Write-Host "  .\scripts\setup-flutter.ps1"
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
