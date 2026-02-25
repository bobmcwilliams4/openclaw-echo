#!/usr/bin/env bash
set -euo pipefail

# ============================================================================
# ECHO OMEGA PRIME — OpenClaw Gateway Deployment Script for BRAVO
# Run this ON BRAVO (192.168.1.11) as the deployment user
# ============================================================================

echo "=============================================="
echo "  ECHO x OpenClaw — BRAVO Deployment v1.0"
echo "=============================================="

OPENCLAW_DIR="$HOME/.openclaw"
WORKSPACE_DIR="$OPENCLAW_DIR/workspace"
HOOKS_DIR="$WORKSPACE_DIR/hooks"
CONFIG_FILE="$OPENCLAW_DIR/openclaw.json"
ENV_FILE="$OPENCLAW_DIR/.env"

# ---- Phase 0: Prerequisites ----
echo ""
echo "[Phase 0] Checking prerequisites..."

# Check Docker
if ! command -v docker &>/dev/null; then
  echo "ERROR: Docker not installed. Install with:"
  echo "  curl -fsSL https://get.docker.com | sh"
  echo "  sudo usermod -aG docker \$USER"
  exit 1
fi

if ! docker compose version &>/dev/null; then
  echo "ERROR: Docker Compose not available"
  exit 1
fi

echo "  Docker: $(docker --version)"
echo "  Compose: $(docker compose version)"

# ---- Phase 1: Create directory structure ----
echo ""
echo "[Phase 1] Creating OpenClaw directory structure..."

mkdir -p "$OPENCLAW_DIR"
mkdir -p "$WORKSPACE_DIR"
mkdir -p "$HOOKS_DIR"
mkdir -p "$WORKSPACE_DIR/memory"
mkdir -p "$WORKSPACE_DIR/sessions"
mkdir -p "$WORKSPACE_DIR/skills"

echo "  Created: $OPENCLAW_DIR"
echo "  Created: $HOOKS_DIR"

# ---- Phase 2: Clone OpenClaw ----
echo ""
echo "[Phase 2] Setting up OpenClaw..."

OPENCLAW_REPO="$HOME/openclaw"
if [ -d "$OPENCLAW_REPO" ]; then
  echo "  OpenClaw repo exists, pulling latest..."
  cd "$OPENCLAW_REPO" && git pull --ff-only
else
  echo "  Cloning OpenClaw..."
  git clone https://github.com/openclaw/openclaw.git "$OPENCLAW_REPO"
fi

# ---- Phase 3: Copy ECHO config and hooks ----
echo ""
echo "[Phase 3] Installing ECHO configuration and hooks..."

# Copy config (from the shared network path or local staging)
ECHO_STAGING="$HOME/openclaw-echo-staging"

if [ -d "$ECHO_STAGING" ]; then
  # Copy openclaw.json
  if [ -f "$ECHO_STAGING/config/openclaw.json" ]; then
    cp "$ECHO_STAGING/config/openclaw.json" "$CONFIG_FILE"
    echo "  Installed: openclaw.json"
  fi

  # Copy .env
  if [ -f "$ECHO_STAGING/config/.env" ]; then
    cp "$ECHO_STAGING/config/.env" "$ENV_FILE"
    echo "  Installed: .env (EDIT SECRETS BEFORE STARTING)"
  fi

  # Copy hooks
  for hook_dir in "$ECHO_STAGING/hooks"/*/; do
    hook_name=$(basename "$hook_dir")
    target_dir="$HOOKS_DIR/$hook_name"
    mkdir -p "$target_dir"
    cp -r "$hook_dir"* "$target_dir/"
    echo "  Installed hook: $hook_name"
  done

  # Copy cron config
  if [ -f "$ECHO_STAGING/config/cron-jobs.json" ]; then
    cp "$ECHO_STAGING/config/cron-jobs.json" "$WORKSPACE_DIR/cron-jobs.json"
    echo "  Installed: cron-jobs.json"
  fi
else
  echo "  WARNING: $ECHO_STAGING not found."
  echo "  Copy ECHO config files to $ECHO_STAGING first, or manually install."
  echo "  Needed:"
  echo "    $ECHO_STAGING/config/openclaw.json"
  echo "    $ECHO_STAGING/config/.env"
  echo "    $ECHO_STAGING/hooks/echo-brain-bridge/"
  echo "    $ECHO_STAGING/hooks/echo-engine-router/"
  echo "    $ECHO_STAGING/hooks/echo-voice-bridge/"
  echo "    $ECHO_STAGING/hooks/echo-memory-sync/"
fi

# ---- Phase 4: Generate gateway token if not set ----
echo ""
echo "[Phase 4] Checking gateway token..."

if [ -f "$ENV_FILE" ] && grep -q "REPLACE_WITH_GENERATED_TOKEN" "$ENV_FILE"; then
  TOKEN=$(openssl rand -hex 32)
  sed -i "s/REPLACE_WITH_GENERATED_TOKEN/$TOKEN/" "$ENV_FILE"
  echo "  Generated gateway token: ${TOKEN:0:8}..."
  echo "  SAVE THIS TOKEN — you'll need it for remote access"
else
  echo "  Gateway token already configured"
fi

# ---- Phase 5: Build Docker image ----
echo ""
echo "[Phase 5] Building OpenClaw Docker image..."

cd "$OPENCLAW_REPO"

# Use the docker-setup.sh if available, or build directly
if [ -f "docker-setup.sh" ]; then
  echo "  Running docker-setup.sh..."
  export OPENCLAW_CONFIG_DIR="$OPENCLAW_DIR"
  export OPENCLAW_WORKSPACE_DIR="$WORKSPACE_DIR"
  bash docker-setup.sh build
else
  echo "  Building image directly..."
  docker build -t openclaw:local .
fi

echo "  Docker image built successfully"

# ---- Phase 6: Start the gateway ----
echo ""
echo "[Phase 6] Starting OpenClaw Gateway..."

export OPENCLAW_CONFIG_DIR="$OPENCLAW_DIR"
export OPENCLAW_WORKSPACE_DIR="$WORKSPACE_DIR"

# Source the .env for docker-compose
if [ -f "$ENV_FILE" ]; then
  set -a
  source "$ENV_FILE"
  set +a
fi

cd "$OPENCLAW_REPO"
docker compose up -d openclaw-gateway

echo ""
echo "=============================================="
echo "  OpenClaw Gateway DEPLOYED on BRAVO"
echo "=============================================="
echo ""
echo "  Gateway:  http://192.168.1.11:18789"
echo "  WebUI:    http://192.168.1.11:18789"
echo "  Status:   docker compose logs -f openclaw-gateway"
echo ""
echo "  NEXT STEPS:"
echo "  1. Edit ~/.openclaw/.env with real API keys"
echo "  2. Set up Discord bot token"
echo "  3. Set up Telegram bot token"
echo "  4. Restart: docker compose restart openclaw-gateway"
echo "  5. Verify: openclaw gateway status"
echo ""
echo "  ECHO PRIME hooks installed:"
echo "    - echo-brain-bridge  (Shared Brain integration)"
echo "    - echo-engine-router (674 Intelligence Engines)"
echo "    - echo-voice-bridge  (6 cloned voices + TTS)"
echo "    - echo-memory-sync   (5-tier memory sync)"
echo ""
