#!/usr/bin/env bash
# ArmaRedes - backup de PostgreSQL (pg_dump comprimido con fecha + retención).
#
# Uso:  scripts/backup-db.sh [directorio_destino]
# Variables opcionales (en .env.production o en el entorno):
#   BACKUP_RETENTION_DAYS  días a conservar (por defecto 14)
# Cron sugerido (diario 03:00):
#   0 3 * * * cd /opt/armaredes && scripts/backup-db.sh >> backups/backup.log 2>&1
#
# Restaurar:
#   gunzip -c backups/armaredes-XXXX.sql.gz | docker compose --env-file .env.production \
#     -f infrastructure/docker/docker-compose.prod.yml exec -T postgres \
#     sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ENV_FILE=".env.production"
COMPOSE_FILE="infrastructure/docker/docker-compose.prod.yml"
[ -f "$ENV_FILE" ] || { echo "Falta $ENV_FILE" >&2; exit 1; }

env_get() {
  local line
  line="$(grep -E "^$1=" "$ENV_FILE" | tail -n1 || true)"
  line="${line#*=}"; line="${line%\"}"; line="${line#\"}"
  printf '%s' "$line"
}

BACKUP_DIR="${1:-$ROOT_DIR/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-$(env_get BACKUP_RETENTION_DAYS)}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
case "$RETENTION_DAYS" in ''|*[!0-9]*) echo "BACKUP_RETENTION_DAYS inválido" >&2; exit 1 ;; esac

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
TARGET="$BACKUP_DIR/armaredes-$STAMP.sql.gz"
TMP="$TARGET.partial"

COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")

# pg_dump dentro del contenedor; las credenciales salen de su propio entorno.
"${COMPOSE[@]}" exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --clean --if-exists' \
  | gzip -9 > "$TMP"

# Verifica que el gzip sea íntegro y no vacío antes de dar el backup por bueno.
gzip -t "$TMP"
[ -s "$TMP" ] || { rm -f "$TMP"; echo "Backup vacío" >&2; exit 1; }
mv "$TMP" "$TARGET"
chmod 600 "$TARGET"
echo "Backup creado: $TARGET ($(du -h "$TARGET" | cut -f1))"

# Retención
find "$BACKUP_DIR" -maxdepth 1 -name 'armaredes-*.sql.gz' -type f -mtime +"$RETENTION_DAYS" -print -delete \
  | sed 's/^/Eliminado por retención: /'
