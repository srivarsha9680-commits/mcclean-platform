#!/bin/bash
# ──────────────────────────────────────────────────────────────────
# McClean Deployment Script for OVH VPS (Ubuntu 22.04+)
# Usage: bash scripts/deploy.sh
# ──────────────────────────────────────────────────────────────────
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
log()  { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1"; exit 1; }

# ── 1. Install Docker & Docker Compose ────────────────────────────
if ! command -v docker &>/dev/null; then
  log "Installing Docker..."
  apt-get update -qq
  apt-get install -y -qq apt-transport-https ca-certificates curl gnupg lsb-release
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -qq
  apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
  systemctl enable --now docker
  log "Docker installed"
else
  log "Docker already installed"
fi

# ── 2. Environment setup ──────────────────────────────────────────
if [ ! -f .env ]; then
  if [ ! -f .env.example ]; then err ".env.example not found"; fi
  cp .env.example .env
  warn "Created .env from .env.example — EDIT IT BEFORE CONTINUING"
  warn "Run: nano .env"
  exit 0
fi

# ── 3. Generate secrets if not set ────────────────────────────────
if grep -q "CHANGE_THIS_STRONG_PASSWORD" .env; then
  warn "You must change the default passwords in .env first!"
  warn "Run: nano .env"
  exit 1
fi

# ── 4. Build & start ──────────────────────────────────────────────
log "Building Docker images..."
docker compose build --no-cache

log "Starting services..."
docker compose up -d

log "Running database migrations..."
sleep 5
docker compose run --rm migrate

log "Checking service health..."
sleep 10
docker compose ps

log "
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 ✅ McClean deployed successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 Open: http://$(curl -s ifconfig.me)
 
 Useful commands:
   docker compose logs -f backend   # Backend logs
   docker compose logs -f           # All logs
   docker compose restart backend   # Restart backend
   docker compose down              # Stop all
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
