# Starts local PostgreSQL 16, Redis 7, and MinIO via Docker Compose and migrates the DB.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $Root "backend\.env"
$Template = Join-Path $Root "infra\.env.example"

Write-Host "=== 1/4 Checking Docker Desktop ===" -ForegroundColor Cyan
docker info --format "{{.ServerVersion}}" | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker Desktop is not running. Start Docker Desktop on Windows and re-run." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $EnvFile)) {
    Write-Host "=== 2/4 Creating backend\.env from infra\.env.example ===" -ForegroundColor Cyan
    Copy-Item $Template $EnvFile
    $Secret = & (Join-Path $Root "backend\.venv\Scripts\python.exe") -c "import secrets; print(secrets.token_urlsafe(48))"
    (Get-Content $EnvFile) -replace "replace-with-long-random-secret-key-at-least-50-chars", $Secret | Set-Content $EnvFile
    Write-Host "Generated unique local DJANGO_SECRET_KEY inside backend\.env (not printed)." -ForegroundColor Green
} else {
    Write-Host "=== 2/4 backend\.env already exists (keeping current file) ===" -ForegroundColor Cyan
}

Write-Host "=== 3/4 Starting PostgreSQL 16, Redis 7, and RustFS (S3) ===" -ForegroundColor Cyan
docker compose -f (Join-Path $Root "infra\docker-compose.yml") up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker Compose failed to start." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "Waiting for PostgreSQL to become healthy..." -ForegroundColor Cyan
$PgReady = $false
for ($i = 0; $i -lt 20; $i++) {
    docker exec ftb-postgres pg_isready -U ftb_user -d ftb_db > $null 2>&1
    if ($LASTEXITCODE -eq 0) {
        $PgReady = $true
        break
    }
    Start-Sleep -Seconds 2
}
if (-not $PgReady) {
    Write-Host "ERROR: PostgreSQL did not become ready in time." -ForegroundColor Red
    exit 1
}

Write-Host "=== 4/4 Running Django migrations & demo seed on PostgreSQL ===" -ForegroundColor Cyan
$Py = Join-Path $Root "backend\.venv\Scripts\python.exe"
& $Py (Join-Path $Root "backend\manage.py") migrate
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $Py (Join-Path $Root "backend\manage.py") seed_demo_family
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`nDocker stack is ready!" -ForegroundColor Green
Write-Host "  PostgreSQL: localhost:5432 (db: ftb_db)"
Write-Host "  Redis:      localhost:6379"
Write-Host "  S3 Console: http://localhost:9001 (RustFS — S3 API at http://localhost:9000)"
