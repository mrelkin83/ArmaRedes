#!/usr/bin/env bash
# ArmaRedes - emisión inicial del certificado Let's Encrypt (certbot webroot).
#
# Requisitos: el DNS de DOMAIN ya apunta a este servidor y los puertos 80/443
# están abiertos. Idempotente: si ya hay un certificado real, no hace nada
# (use --force para reemitir).
#
# Uso:  scripts/first-time-ssl.sh [--staging] [--force]
#   --staging  usa el entorno de pruebas de Let's Encrypt (sin límites de tasa)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ENV_FILE=".env.production"
COMPOSE_FILE="infrastructure/docker/docker-compose.prod.yml"
CERTBOT_DIR="infrastructure/docker/certbot"
STAGING_ARG=()
FORCE=0
for arg in "$@"; do
  case "$arg" in
    --staging) STAGING_ARG=(--staging) ;;
    --force) FORCE=1 ;;
    *) echo "Argumento desconocido: $arg" >&2; exit 2 ;;
  esac
done

die() { printf '\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }
log() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }

env_get() {
  local line
  line="$(grep -E "^$1=" "$ENV_FILE" | tail -n1 || true)"
  line="${line#*=}"; line="${line%\"}"; line="${line#\"}"
  printf '%s' "$line"
}

[ -f "$ENV_FILE" ] || die "Falta $ENV_FILE"
DOMAIN="$(env_get DOMAIN)"
EMAIL="$(env_get LETSENCRYPT_EMAIL)"
[ -n "$DOMAIN" ] && [ -n "$EMAIL" ] || die "Defina DOMAIN y LETSENCRYPT_EMAIL en $ENV_FILE"
case "$DOMAIN$EMAIL" in *example.com*) die "DOMAIN/LETSENCRYPT_EMAIL aún son los valores de ejemplo." ;; esac

COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
CONF_DIR="$ROOT_DIR/$CERTBOT_DIR/conf"
LIVE="$CERTBOT_DIR/conf/live/$DOMAIN"
MARKER="$LIVE/.self-signed"

if [ -f "$LIVE/fullchain.pem" ] && [ ! -f "$MARKER" ] && [ "$FORCE" -eq 0 ]; then
  log "Ya existe un certificado real para $DOMAIN. Nada que hacer (use --force para reemitir)."
  exit 0
fi

# Certificado autofirmado temporal: nginx no arranca sin uno.
make_dummy_cert() {
  mkdir -p "$LIVE"
  docker run --rm -v "$CONF_DIR:/etc/letsencrypt" --entrypoint openssl certbot/certbot:latest \
    req -x509 -nodes -newkey rsa:2048 -days 1 -subj "/CN=$DOMAIN" \
    -keyout "/etc/letsencrypt/live/$DOMAIN/privkey.pem" -out "/etc/letsencrypt/live/$DOMAIN/fullchain.pem"
  touch "$MARKER"
}

mkdir -p "$CERTBOT_DIR/www"
if [ ! -f "$LIVE/fullchain.pem" ]; then
  log "Creando certificado temporal autofirmado"
  make_dummy_cert
fi

log "Levantando nginx (y sus dependencias)"
"${COMPOSE[@]}" up -d nginx
sleep 5

log "Solicitando certificado a Let's Encrypt para $DOMAIN"
# certbot necesita crear live/ él mismo: se retira el directorio temporal.
rm -rf "${LIVE:?}" "$CERTBOT_DIR/conf/archive/$DOMAIN" "$CERTBOT_DIR/conf/renewal/$DOMAIN.conf"
if ! "${COMPOSE[@]}" run --rm --no-deps --entrypoint certbot certbot certonly --webroot -w /var/www/certbot \
    "${STAGING_ARG[@]}" -d "$DOMAIN" --email "$EMAIL" --agree-tos --no-eff-email --non-interactive; then
  log "Falló la emisión; se restaura el certificado temporal para no dejar nginx caído"
  make_dummy_cert
  die "certbot falló (revise DNS, puertos 80/443 y los logs de arriba)."
fi

log "Recargando nginx"
"${COMPOSE[@]}" exec -T nginx nginx -s reload
log "Certificado emitido para $DOMAIN. Ahora ejecute scripts/deploy.sh"
