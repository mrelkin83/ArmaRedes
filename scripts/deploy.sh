#!/usr/bin/env bash
# ArmaRedes - despliegue único a producción (Docker Compose + nginx + HTTPS).
#
# Uso:  scripts/deploy.sh [--pull] [--no-build]
#   --pull      hace `git pull --ff-only` antes de construir
#   --no-build  omite `docker compose build` (reutiliza imágenes existentes)
#
# Idempotente: se puede ejecutar cuantas veces haga falta. Aplica migraciones
# con `prisma migrate deploy`; NUNCA usa `db push` ni ejecuta seeds.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ENV_FILE=".env.production"
COMPOSE_FILE="infrastructure/docker/docker-compose.prod.yml"
DO_PULL=0
DO_BUILD=1

for arg in "$@"; do
  case "$arg" in
    --pull) DO_PULL=1 ;;
    --no-build) DO_BUILD=0 ;;
    -h|--help) sed -n '2,10p' "$0"; exit 0 ;;
    *) echo "Argumento desconocido: $arg" >&2; exit 2 ;;
  esac
done

log() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }

# Lee VAR de .env.production sin ejecutar el archivo (admite espacios y comillas).
env_get() {
  local line
  line="$(grep -E "^$1=" "$ENV_FILE" | tail -n1 || true)"
  line="${line#*=}"
  line="${line%\"}"; line="${line#\"}"
  printf '%s' "$line"
}

# ---------- 1. Validaciones ----------
command -v docker >/dev/null || die "docker no está instalado."
docker compose version >/dev/null 2>&1 || die "Se requiere el plugin 'docker compose' v2."
[ -f "$ENV_FILE" ] || die "Falta $ENV_FILE. Cree uno con: cp .env.production.example $ENV_FILE"

REQUIRED_VARS=(DOMAIN POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB REDIS_PASSWORD
  JWT_SECRET JWT_REFRESH_SECRET CORS_ORIGIN FRONTEND_URL NEXT_PUBLIC_API_URL NEXT_PUBLIC_WS_URL NEXT_PUBLIC_APP_URL)
for v in "${REQUIRED_VARS[@]}"; do
  val="$(env_get "$v")"
  [ -n "$val" ] || die "Variable requerida vacía o ausente en $ENV_FILE: $v"
  case "$val" in *CHANGE_ME*) die "La variable $v aún tiene el placeholder CHANGE_ME." ;; esac
done
for v in JWT_SECRET JWT_REFRESH_SECRET; do
  val="$(env_get "$v")"
  [ "${#val}" -ge 32 ] || die "$v debe tener al menos 32 caracteres."
done
[ "$(env_get JWT_SECRET)" != "$(env_get JWT_REFRESH_SECRET)" ] || die "JWT_SECRET y JWT_REFRESH_SECRET deben ser distintos."

DOMAIN="$(env_get DOMAIN)"
if [ ! -f "infrastructure/docker/certbot/conf/live/$DOMAIN/fullchain.pem" ]; then
  die "No hay certificado para $DOMAIN. Ejecute primero: scripts/first-time-ssl.sh"
fi

COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
"${COMPOSE[@]}" config -q || die "docker-compose.prod.yml no es válido con $ENV_FILE."

# ---------- 2. Código ----------
if [ "$DO_PULL" -eq 1 ]; then
  log "git pull --ff-only"
  git pull --ff-only
fi
log "Versión desplegada: $(git rev-parse --short HEAD 2>/dev/null || echo desconocida)"

# ---------- 3. Build ----------
if [ "$DO_BUILD" -eq 1 ]; then
  log "Construyendo imágenes (backend, web)"
  "${COMPOSE[@]}" build backend web
fi

# ---------- 4. Datos ----------
log "Levantando postgres y redis"
"${COMPOSE[@]}" up -d --wait postgres redis

log "Aplicando migraciones (prisma migrate deploy)"
"${COMPOSE[@]}" run --rm migrate

# ---------- 5. Aplicación ----------
log "Levantando backend, web, nginx y certbot"
"${COMPOSE[@]}" up -d backend web nginx certbot

# ---------- 6. Esperar healthchecks ----------
wait_healthy() {
  local service="$1" cid status="" tries=0
  cid="$("${COMPOSE[@]}" ps -q "$service")"
  [ -n "$cid" ] || die "El servicio $service no está en ejecución."
  while [ "$tries" -lt 40 ]; do
    status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$cid")"
    case "$status" in
      healthy|running) echo "  $service: $status"; return 0 ;;
      unhealthy) "${COMPOSE[@]}" logs --tail=50 "$service" || true; die "$service no está saludable." ;;
    esac
    tries=$((tries + 1)); sleep 3
  done
  "${COMPOSE[@]}" logs --tail=50 "$service" || true
  die "Tiempo agotado esperando a $service (último estado: $status)."
}

log "Esperando healthchecks"
for s in backend web nginx; do wait_healthy "$s"; done

# ---------- 7. Estado ----------
log "Estado final"
"${COMPOSE[@]}" ps
echo
echo "Despliegue completado: https://$DOMAIN"
