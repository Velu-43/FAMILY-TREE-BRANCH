# Pre-launch production readiness checker (never prints secret values).
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$ProdEnv = Join-Path $Root "infra\.env"

Write-Host "=== FAMILY TREE BRANCH Pre-Launch Audit ===" -ForegroundColor Cyan
$Issues = 0

if (-not (Test-Path $ProdEnv)) {
    Write-Host "[MISSING] infra\.env not found. Copy infra\.env.example -> infra\.env and fill real values." -ForegroundColor Yellow
    $Issues++
} else {
    $Lines = Get-Content $ProdEnv | Where-Object { $_ -and -not $_.StartsWith("#") }
    $Required = @(
        "DJANGO_SECRET_KEY",
        "DATABASE_URL",
        "REDIS_URL",
        "S3_BUCKET_NAME",
        "S3_ACCESS_KEY",
        "S3_SECRET_KEY",
        "EMAIL_HOST",
        "DEFAULT_FROM_EMAIL",
        "NEXT_PUBLIC_API_BASE_URL",
        "NEXT_PUBLIC_GRIEVANCE_NAME",
        "NEXT_PUBLIC_GRIEVANCE_EMAIL"
    )
    foreach ($Key in $Required) {
        $Match = $Lines | Where-Object { $_ -match "^$Key=(.+)$" }
        if (-not $Match -or $Match -match "replace-with|change_me|yourdomain\.com") {
            Write-Host "[MISSING/DEFAULT] $Key" -ForegroundColor Yellow
            $Issues++
        } else {
            Write-Host "[OK] $Key is set" -ForegroundColor Green
        }
    }
}

Write-Host "`nValidating infra\docker-compose.prod.yml syntax..." -ForegroundColor Cyan
$PrevErr = $ErrorActionPreference
$ErrorActionPreference = "Continue"
docker compose -f (Join-Path $Root "infra\docker-compose.prod.yml") config -q 2>$null
$ComposeExit = $LASTEXITCODE
$ErrorActionPreference = $PrevErr
if ($ComposeExit -eq 0) {
    Write-Host "[OK] docker-compose.prod.yml parsed cleanly" -ForegroundColor Green
} else {
    Write-Host "[NOTE] Could not validate compose file (Docker Desktop may be stopped or infra\.env missing)." -ForegroundColor Yellow
}

if ($Issues -eq 0) {
    Write-Host "`nREADY: All required production configuration keys are present!" -ForegroundColor Green
} else {
    Write-Host "`nACTION NEEDED: $Issues configuration item(s) still need real production values before launch." -ForegroundColor Yellow
}
