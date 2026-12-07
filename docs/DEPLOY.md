# Despliegue en producción (VPS + Docker Compose + HTTPS)

Único camino soportado: `scripts/deploy.sh`. Los documentos y scripts anteriores
están en `docs/legacy/` y `scripts/legacy/` solo como referencia (no usarlos:
algunos usan `prisma db push` o siembran contraseñas por defecto).

Arquitectura: `nginx (80/443)` → `web` (Next.js, :3000) y `backend` (NestJS, :3001,
REST en `/api/`, WebSocket en `/socket.io/`). `postgres` y `redis` solo en red
interna. Uploads privados en el volumen `uploads` (`/app/uploads`).

## 1. Requisitos del VPS

- Linux (Ubuntu 22.04+), 2 vCPU / 4 GB RAM mínimo, 20 GB de disco.
- Docker Engine 24+ con el plugin `docker compose` v2, `git`, `openssl`.
- Firewall: solo 22, 80 y 443 abiertos (`ufw allow 22,80,443/tcp`).
- Swap de 2 GB recomendado (el build de Next.js consume memoria).

## 2. DNS

Registro `A` de `DOMAIN` (p. ej. `app.tudominio.com`) apuntando a la IP del VPS,
propagado **antes** de pedir el certificado.

## 3. Configuración (`.env.production`)

```bash
git clone <repo> /opt/armaredes && cd /opt/armaredes
cp .env.production.example .env.production
chmod 600 .env.production
```

Edite y reemplace todos los `CHANGE_ME`, `DOMAIN`, `LETSENCRYPT_EMAIL`,
`CORS_ORIGIN`, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL` (`https://DOMAIN/api/v1`) y
`NEXT_PUBLIC_WS_URL` (`https://DOMAIN`).

```bash
openssl rand -base64 48   # JWT_SECRET y JWT_REFRESH_SECRET (distintos entre sí)
openssl rand -hex 24      # POSTGRES_PASSWORD y REDIS_PASSWORD (sin caracteres especiales)
```

`deploy.sh` valida que no queden placeholders y que los JWT tengan >= 32 caracteres.
Las variables `NEXT_PUBLIC_*` se incrustan al **compilar** la imagen web: si las
cambia, vuelva a ejecutar `deploy.sh`.

### Observabilidad y endurecimiento (opcional)

- **Validación al arrancar**: el backend aborta con un mensaje que lista todas las
  variables faltantes o inválidas (secretos < 32 caracteres, `CORS_ORIGIN` con `*`
  o sin https, Redis sin password, etc.). Nunca imprime los valores de los secretos.
- **Salud**: `GET /api/v1/health` (Postgres + Redis; 200 `ok` o 503 `degraded`) y
  `GET /api/v1/health/live` (liveness). `deploy.sh` espera un 200 y muestra el JSON.
- **Sentry**: `SENTRY_DSN` (backend) y `NEXT_PUBLIC_SENTRY_DSN` (web, se incrusta al
  compilar). Vacíos = desactivado. `SENTRY_TRACES_SAMPLE_RATE` (0-1, por defecto 0)
  y `APP_VERSION` (por defecto el commit desplegado) son opcionales. No se envían
  cabeceras de autenticación, cookies ni cuerpos de petición.
- **Swagger**: apagado en producción. Solo se monta con `SWAGGER_ENABLED=true`,
  `SWAGGER_USER` y `SWAGGER_PASSWORD` (>= 12 caracteres), protegido con Basic Auth.
  nginx además responde 404 a `/api/docs`: quite ese bloque solo si lo necesita
  (mejor acceda por túnel SSH al puerto interno).

## 4. Primer despliegue

```bash
scripts/first-time-ssl.sh --staging   # prueba con el entorno de pruebas de Let's Encrypt
scripts/first-time-ssl.sh --force     # emisión real (reemplaza el de prueba)
scripts/deploy.sh
```

`first-time-ssl.sh` crea un certificado temporal, levanta nginx, pide el
certificado real por webroot y recarga nginx. El servicio `certbot` renueva cada
12 h y nginx recarga su configuración cada 6 h.

Crear el primer superadmin (no hay contraseña por defecto; mínimo 12 caracteres):

```bash
docker compose --env-file .env.production -f infrastructure/docker/docker-compose.prod.yml \
  run --rm -e SUPERADMIN_EMAIL=admin@tudominio.com -e SUPERADMIN_PASSWORD='<clave-larga>' \
  backend node scripts/create-superadmin.js
```

(`--reset-password` al final cambia la clave de un superadmin existente.) No
ejecute `prisma/seed.ts` en producción: es un seed de demostración.

## 5. Actualizaciones

```bash
scripts/deploy.sh --pull
```

Hace `git pull --ff-only`, construye, levanta postgres/redis, ejecuta
`prisma migrate deploy` (one-shot) y recrea backend/web/nginx esperando los
healthchecks. Es idempotente. Logs: `docker compose --env-file .env.production -f
infrastructure/docker/docker-compose.prod.yml logs -f backend`.

## 6. Backups

```bash
scripts/backup-db.sh                       # backups/armaredes-AAAAMMDD-HHMMSS.sql.gz
crontab -e   # 0 3 * * * cd /opt/armaredes && scripts/backup-db.sh >> backups/backup.log 2>&1
```

Retención: `BACKUP_RETENTION_DAYS` (14 por defecto). Copie los backups **fuera del
VPS**. Los uploads viven en el volumen Docker `armaredes_uploads`; respáldelo
también (`docker run --rm -v armaredes_uploads:/d -v $PWD/backups:/b alpine tar czf /b/uploads-$(date +%F).tgz -C /d .`).
Restauración: comando al final de `scripts/backup-db.sh`.

## 7. Rollback

1. `git checkout <commit-estable>` y `scripts/deploy.sh` (reconstruye esa versión).
2. Las migraciones de Prisma no se revierten solas. Si una migración nueva causó
   el problema, restaure el backup tomado antes del despliegue y luego despliegue
   el commit anterior. **Haga un backup antes de cada despliegue con migraciones.**

## 8. Rotación de secretos

- `JWT_SECRET` / `JWT_REFRESH_SECRET`: cambie en `.env.production` y ejecute
  `deploy.sh --no-build`; invalida todas las sesiones (los usuarios deben volver a entrar).
- `POSTGRES_PASSWORD`: primero `ALTER USER ... PASSWORD ...` dentro de postgres,
  luego actualice `.env.production` y `deploy.sh --no-build`.
- `REDIS_PASSWORD`: cambie y `deploy.sh --no-build` (redis se recrea).
- Credenciales de WhatsApp/Twilio/SendGrid/Firebase: cambie en el proveedor y en el archivo.
- Si algún secreto estuvo alguna vez en git (los antiguos `.env.production` /
  `.env.development` estaban versionados), considérelo comprometido y rótelo.

## 9. Checklist

- [ ] DNS apunta al VPS; puertos 80/443 abiertos, el resto cerrados.
- [ ] `.env.production` con permisos 600, sin `CHANGE_ME`, fuera de git.
- [ ] Certificado real emitido (no `--staging`); `https://DOMAIN` sin advertencias.
- [ ] `docker compose ... ps`: backend, web, nginx, postgres y redis `healthy`.
- [ ] Login funciona y el WebSocket conecta (pestaña Network: `/socket.io/` 101).
- [ ] Subida de foto de evidencia (hasta 10 MB) funciona.
- [ ] Superadmin creado con clave propia; seed de demo NO ejecutado.
- [ ] Cron de backups activo y una restauración probada.
- [ ] `https://DOMAIN/api/v1/health` devuelve 200 con `database` y `redis` en `up`.
- [ ] `https://DOMAIN/api/docs` devuelve 404 (Swagger oculto en producción).
