#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${ROOT_DIR}/deploy/backups"
RETENTION_DAYS=14

mkdir -p "$BACKUP_DIR"

if [[ ! -f "${ROOT_DIR}/.env" ]]; then
  echo "ERROR: ${ROOT_DIR}/.env topilmadi." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source "${ROOT_DIR}/.env"
set +a

STAMP="$(date -u +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/makonsense_${STAMP}.sql.gz"

echo "==> PostGIS zaxira nusxasi olinmoqda: ${OUT_FILE}"
docker compose -f "${ROOT_DIR}/docker-compose.prod.yml" exec -T db \
  pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB:-makonsense_db}" --no-owner --no-acl \
  | gzip -9 > "${OUT_FILE}"

# Prune backups older than RETENTION_DAYS
find "$BACKUP_DIR" -type f -name "makonsense_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "OK: Zaxira saqlandi ($(du -h "${OUT_FILE}" | awk '{print $1}'))"
