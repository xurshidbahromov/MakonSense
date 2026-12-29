#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> MakonSense Production Deploy"

if [[ ! -f ".env" ]]; then
  echo "ERROR: .env fayli topilmadi. Avval: cp .env.example .env va kalitlarni to'ldiring." >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: Docker o'rnatilmagan. https://docs.docker.com/engine/install/" >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "ERROR: Docker Compose v2 topilmadi." >&2
  exit 1
fi

# Validate critical production secrets without printing values
set -a
# shellcheck disable=SC1091
source ".env"
set +a

if [[ -z "${SECRET_KEY:-}" || "${SECRET_KEY}" == *"change-this"* || "${#SECRET_KEY}" -lt 32 ]]; then
  echo "ERROR: .env ichida kuchli SECRET_KEY o'rnating: openssl rand -hex 32" >&2
  exit 1
fi

if [[ -z "${POSTGRES_PASSWORD:-}" || "${POSTGRES_PASSWORD}" == *"change-this"* || "${POSTGRES_PASSWORD}" == "makon_secure_password" ]]; then
  echo "ERROR: .env ichida standart POSTGRES_PASSWORD ni kuchli parolga almashtiring." >&2
  exit 1
fi

echo "==> 1/3 Docker image'larni yig'ish va konteynerlarni ishga tushirish..."
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

echo "==> 2/3 Backend tayyorligini tekshirish (/api/v1/health)..."
READY=0
for i in $(seq 1 20); do
  if HEALTH_JSON=$(docker compose -f docker-compose.prod.yml exec -T backend curl -fsS http://localhost:8000/api/v1/health 2>/dev/null); then
    READY=1
    break
  fi
  sleep 2
done

if [[ "$READY" -ne 1 ]]; then
  echo "ERROR: Backend 40 soniya ichida javob bermadi. Loglarni ko'ring:" >&2
  docker compose -f docker-compose.prod.yml logs --tail=60 backend
  exit 1
fi

echo "==> 3/3 Production Health & Readiness:"
echo "$HEALTH_JSON" | python3 -m json.tool 2>/dev/null || echo "$HEALTH_JSON"

echo ""
echo "OK: MakonSense ishga tushdi -> https://${SITE_DOMAIN:-makonsense.uz}"
