# ECHO OMEGA PRIME — Stage OpenClaw files for BRAVO deployment
# Run on ALPHA to copy everything to BRAVO via network share or SCP

$ErrorActionPreference = "Stop"

$SOURCE = "O:\ECHO_OMEGA_PRIME\SYSTEMS\openclaw-echo"
$BRAVO_IP = "192.168.1.11"
$BRAVO_USER = "bobmc"
$STAGING_DIR = "openclaw-echo-staging"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Staging OpenClaw-ECHO for BRAVO" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Try SCP first
Write-Host "`n[1/3] Copying config files to BRAVO..." -ForegroundColor Yellow

$files = @(
    "config/openclaw.json",
    "config/.env.populated",
    "config/cron-jobs.json",
    "hooks/echo-brain-bridge/HOOK.md",
    "hooks/echo-brain-bridge/handler.ts",
    "hooks/echo-engine-router/HOOK.md",
    "hooks/echo-engine-router/handler.ts",
    "hooks/echo-voice-bridge/HOOK.md",
    "hooks/echo-voice-bridge/handler.ts",
    "hooks/echo-memory-sync/HOOK.md",
    "hooks/echo-memory-sync/handler.ts",
    "scripts/deploy-bravo.sh"
)

# Create staging tarball
$tarPath = "$env:TEMP\openclaw-echo-staging.tar.gz"
Push-Location $SOURCE
tar -czf $tarPath -C $SOURCE config hooks scripts
Pop-Location
Write-Host "  Created: $tarPath" -ForegroundColor Green

# Try SCP
Write-Host "`n[2/3] Transferring to BRAVO ($BRAVO_IP)..." -ForegroundColor Yellow
try {
    scp -o ConnectTimeout=10 $tarPath "${BRAVO_USER}@${BRAVO_IP}:~/openclaw-echo-staging.tar.gz"
    Write-Host "  SCP transfer successful" -ForegroundColor Green

    # Extract on BRAVO
    Write-Host "`n[3/3] Extracting on BRAVO..." -ForegroundColor Yellow
    ssh -o ConnectTimeout=10 "${BRAVO_USER}@${BRAVO_IP}" "mkdir -p ~/openclaw-echo-staging && cd ~/openclaw-echo-staging && tar -xzf ~/openclaw-echo-staging.tar.gz"
    Write-Host "  Extraction successful" -ForegroundColor Green

    Write-Host "`n============================================" -ForegroundColor Green
    Write-Host "  Files staged on BRAVO at: ~/$STAGING_DIR" -ForegroundColor Green
    Write-Host "  Next: SSH to BRAVO and run:" -ForegroundColor Green
    Write-Host "    cd ~/$STAGING_DIR" -ForegroundColor White
    Write-Host "    bash scripts/deploy-bravo.sh" -ForegroundColor White
    Write-Host "============================================" -ForegroundColor Green
}
catch {
    Write-Host "  SCP failed: $_" -ForegroundColor Red
    Write-Host "`n  MANUAL FALLBACK:" -ForegroundColor Yellow
    Write-Host "  1. Copy $tarPath to BRAVO" -ForegroundColor White
    Write-Host "  2. On BRAVO: mkdir -p ~/openclaw-echo-staging" -ForegroundColor White
    Write-Host "  3. On BRAVO: tar -xzf openclaw-echo-staging.tar.gz -C ~/openclaw-echo-staging" -ForegroundColor White
    Write-Host "  4. On BRAVO: cd ~/openclaw-echo-staging && bash scripts/deploy-bravo.sh" -ForegroundColor White

    # Also try network share
    Write-Host "`n  Trying network share \\$BRAVO_IP\..." -ForegroundColor Yellow
    $shares = net view "\\$BRAVO_IP" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  Available shares:" -ForegroundColor Green
        Write-Host $shares
    } else {
        Write-Host "  No shares available. Use manual copy." -ForegroundColor Red
    }
}
