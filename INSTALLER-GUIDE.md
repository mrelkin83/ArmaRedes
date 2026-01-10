# Guía del Auto-Instalador ArmaRedes

## 📋 Descripción

El script `install.sh` es un instalador automatizado profesional que despliega ArmaRedes en un VPS Ubuntu con un solo comando. Gestiona todo el proceso de instalación, desde la verificación del sistema hasta la configuración de SSL y el despliegue de contenedores.

---

## 🚀 Instalación Rápida

### Opción 1: Descarga directa
```bash
curl -fsSL https://raw.githubusercontent.com/your-org/armaredes/main/install.sh -o install.sh
chmod +x install.sh
sudo ./install.sh
```

### Opción 2: Ejecución directa (sin descarga)
```bash
curl -fsSL https://raw.githubusercontent.com/your-org/armaredes/main/install.sh | sudo bash
```

### Opción 3: Con Git
```bash
git clone https://github.com/your-org/armaredes.git
cd armaredes
chmod +x install.sh
sudo ./install.sh
```

---

## 📦 Requisitos del Sistema

### Sistema Operativo
- ✅ Ubuntu 20.04 LTS
- ✅ Ubuntu 22.04 LTS
- ❌ Otras distribuciones no soportadas

### Hardware Mínimo
- **RAM**: 4 GB (recomendado 8 GB)
- **CPU**: 2 cores (recomendado 4 cores)
- **Disco**: 50 GB disponibles
- **Conexión**: Internet estable

### Permisos
- Debe ejecutarse como **root** o con **sudo**

### DNS Configurado
- Dominio principal apuntando al servidor
- Subdominios (app, api) configurados

---

## 🔧 Funciones del Instalador

### 1. `check_system`
**Propósito**: Verifica que el sistema cumple con los requisitos

**Verificaciones**:
- ✓ Permisos de root/sudo
- ✓ Versión de Ubuntu (20.04 o 22.04)
- ✓ RAM disponible (mínimo 4GB)
- ✓ Espacio en disco (mínimo 20GB)

**Comportamiento**:
- Aborta si no cumple requisitos críticos
- Advierte sobre requisitos recomendados

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1: Checking System Requirements
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[✓] Running as root
[✓] Ubuntu 22.04 detected
[✓] RAM: 8GB
[✓] Disk space: 75GB available
[✓] System requirements check passed
```

---

### 2. `install_dependencies`
**Propósito**: Instala todas las dependencias necesarias

**Paquetes instalados**:
- Docker Engine
- Docker Compose v2
- curl
- git
- ufw (firewall)
- gnupg
- ca-certificates
- apt-transport-https

**Características**:
- Instalación silenciosa (sin spam en consola)
- Detección de dependencias ya instaladas
- Habilita Docker automáticamente
- Instala última versión estable de Docker Compose v2

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2: Installing Dependencies
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Updating package lists...
[INFO] Installing base utilities...
[✓] Base utilities installed
[INFO] Installing Docker...
[✓] Docker installed
[INFO] Installing Docker Compose v2...
[✓] Docker Compose v2 installed
[✓] All dependencies installed
```

---

### 3. `configure_firewall`
**Propósito**: Configura UFW para seguridad óptima

**Reglas aplicadas**:
```
Default: DENY incoming, ALLOW outgoing
Port 22   (SSH)   - ALLOW
Port 80   (HTTP)  - ALLOW
Port 443  (HTTPS) - ALLOW
```

**Seguridad**:
- Bloquea todo tráfico entrante por defecto
- Solo permite puertos esenciales
- Documenta cada regla con comentarios

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3: Configuring Firewall
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Setting up UFW firewall...
[✓] Firewall configured (SSH, HTTP, HTTPS allowed)
```

---

### 4. `collect_user_input`
**Propósito**: Recopila información de configuración del usuario

**Datos solicitados**:

1. **Dominio principal**
   - Formato: `armaredes.com`
   - Validación: Regex de dominio válido
   - Requerido: Sí

2. **Subdominio frontend**
   - Formato: `app`
   - Default: `app`
   - Resultado: `app.armaredes.com`

3. **Subdominio backend**
   - Formato: `api`
   - Default: `api`
   - Resultado: `api.armaredes.com`

4. **Email administrador**
   - Formato: `admin@armaredes.com`
   - Validación: Email válido
   - Uso: Let's Encrypt, cuenta admin

**Validación**:
- Formatos verificados con regex
- Re-solicita si formato inválido
- Muestra confirmación de cada valor

**Ejemplo de interacción**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4: Collecting Configuration
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Please provide the following information:

Enter your domain (e.g., armaredes.com): midominio.com
[✓] Domain: midominio.com
Enter frontend subdomain (default: app):
[✓] Frontend: app.midominio.com
Enter backend subdomain (default: api):
[✓] Backend: api.midominio.com
Enter admin email: admin@midominio.com
[✓] Admin email: admin@midominio.com
```

---

### 5. `generate_secrets`
**Propósito**: Genera secretos criptográficos seguros

**Secretos generados**:

1. **JWT_SECRET**
   - Método: `openssl rand -base64 64`
   - Longitud: 64 caracteres base64
   - Uso: Firma de tokens JWT

2. **JWT_REFRESH_SECRET**
   - Método: `openssl rand -base64 64`
   - Longitud: 64 caracteres base64
   - Uso: Firma de refresh tokens

3. **ENCRYPTION_KEY**
   - Método: `openssl rand -hex 16`
   - Longitud: 32 caracteres hexadecimales
   - Uso: Encriptación AES-256-GCM

4. **DB_PASSWORD**
   - Método: `openssl rand -base64 32`
   - Longitud: 32 caracteres
   - Caracteres seguros (sin /+=)
   - Uso: PostgreSQL

5. **REDIS_PASSWORD**
   - Método: `openssl rand -base64 32`
   - Longitud: 32 caracteres
   - Uso: Redis cache

6. **ADMIN_PASSWORD**
   - Método: `openssl rand -base64 16`
   - Longitud: 16 caracteres
   - Uso: Cuenta administrador inicial

**Seguridad**:
- Generación criptográficamente segura
- Sin caracteres especiales problemáticos
- Únicos por instalación

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 5: Generating Security Secrets
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Generating cryptographic secrets...
[✓] JWT_SECRET generated
[✓] JWT_REFRESH_SECRET generated
[✓] ENCRYPTION_KEY generated
[✓] DB_PASSWORD generated
[✓] REDIS_PASSWORD generated
[✓] ADMIN_PASSWORD generated
[✓] All secrets generated securely
```

---

### 6. `generate_env_file`
**Propósito**: Crea archivo `.env.production` con configuración completa

**Estructura del archivo**:

```bash
# Database
DATABASE_URL="postgresql://armaredes_prod:${DB_PASSWORD}@postgres:5432/armaredes_prod"
DB_USER="armaredes_prod"
DB_PASSWORD="${DB_PASSWORD}"
DB_NAME="armaredes_prod"

# Redis
REDIS_HOST="redis"
REDIS_PORT=6379
REDIS_PASSWORD="${REDIS_PASSWORD}"

# JWT
JWT_SECRET="${JWT_SECRET}"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET}"
JWT_REFRESH_EXPIRES_IN="7d"

# App Config
NODE_ENV="production"
PORT=3000
API_PREFIX="api/v1"

# CORS
CORS_ORIGIN="https://${FRONTEND_SUBDOMAIN}.${DOMAIN}"

# URLs
FRONTEND_URL="https://${FRONTEND_SUBDOMAIN}.${DOMAIN}"
NEXT_PUBLIC_API_URL="https://${BACKEND_SUBDOMAIN}.${DOMAIN}/api/v1"
NEXT_PUBLIC_APP_URL="https://${FRONTEND_SUBDOMAIN}.${DOMAIN}"

# External Services (Placeholders)
S3_ACCESS_KEY_ID=""
WHATSAPP_ACCESS_TOKEN=""
TWILIO_ACCOUNT_SID=""
SENDGRID_API_KEY=""
MAPBOX_ACCESS_TOKEN=""
```

**Características**:
- Variables completamente configuradas
- Placeholders para APIs externas
- Comentarios descriptivos
- Ubicación: `/opt/armaredes/.env.production`

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 6: Creating Environment Configuration
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Creating .env.production file...
[✓] Environment file created at /opt/armaredes/.env.production
```

---

### 7. `setup_ssl`
**Propósito**: Configura certificados SSL de Let's Encrypt

**Proceso**:

1. **Instalación de Certbot**
   ```bash
   apt-get install certbot python3-certbot-nginx
   ```

2. **Generación de certificados**
   ```bash
   certbot certonly --standalone --non-interactive \
     -d app.midominio.com \
     -d api.midominio.com \
     -d midominio.com
   ```

3. **Copia a directorio Nginx**
   ```bash
   /opt/armaredes/infrastructure/docker/nginx/ssl/
   ```

4. **Configuración de auto-renovación**
   ```bash
   crontab: 0 3 * * * certbot renew --quiet
   ```

**Requisitos previos**:
- DNS apuntando al servidor
- Puertos 80 y 443 abiertos
- Certbot puede verificar dominio

**Manejo de errores**:
- Si falla, continúa sin SSL
- Permite configuración manual posterior
- Logs detallados del error

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 7: Setting Up SSL Certificates
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Installing Certbot...
[✓] Certbot installed
[INFO] Requesting SSL certificates from Let's Encrypt...
[WARNING] Make sure DNS records are pointing to this server!
[✓] SSL certificates configured
```

---

### 8. `deploy_containers`
**Propósito**: Despliega todos los servicios Docker

**Pasos**:

1. **Clonar repositorio**
   ```bash
   git clone ${REPO_URL} /opt/armaredes
   ```

2. **Actualizar configuración Nginx**
   - Reemplaza dominios en nginx.conf
   - Configura subdominios

3. **Construir imágenes Docker**
   ```bash
   docker build -t armaredes-backend:latest
   docker build -t armaredes-frontend:latest
   ```

4. **Iniciar servicios de infraestructura**
   ```bash
   docker compose up -d postgres redis
   ```

5. **Iniciar todos los servicios**
   ```bash
   docker compose up -d
   ```

6. **Verificar salud de servicios**
   - Espera hasta 30 segundos por servicio
   - Verifica que contenedores están "Up"

**Optimizaciones**:
- Builds en paralelo (backend y frontend)
- Inicio escalonado (infra primero)
- Verificación de salud post-deploy

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 8: Deploying ArmaRedes
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Cloning ArmaRedes repository...
[✓] Repository ready
[INFO] Updating nginx configuration...
[✓] Nginx configured
[INFO] Building Docker images (this may take 10-15 minutes)...
[✓] Backend image built
[✓] Frontend image built
[INFO] Starting PostgreSQL and Redis...
[✓] Database services started
[INFO] Starting all services...
[✓] All services started
[INFO] Checking service health...
[✓] Backend is running
[✓] Frontend is running
```

---

### 9. `run_migrations`
**Propósito**: Ejecuta migraciones de base de datos

**Comandos ejecutados**:

1. **Migraciones de Prisma**
   ```bash
   docker exec armaredes-backend npx prisma migrate deploy
   ```

2. **Generación de cliente Prisma**
   ```bash
   docker exec armaredes-backend npx prisma generate
   ```

**Manejo de errores**:
- Si falla, marca como warning
- Permite configuración manual posterior
- No aborta instalación

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 9: Running Database Migrations
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[INFO] Executing Prisma migrations...
[✓] Database migrations completed
[INFO] Generating Prisma client...
[✓] Prisma client generated
```

---

### 10. `post_install_summary`
**Propósito**: Muestra resumen completo de la instalación

**Información mostrada**:

1. **URLs de Acceso**
   ```
   Frontend:  https://app.midominio.com
   Backend:   https://api.midominio.com
   API Docs:  https://api.midominio.com/api/docs
   ```

2. **Credenciales de Administrador**
   ```
   Email:     admin@midominio.com
   Password:  [generado automáticamente]
   ```

3. **Credenciales de Base de Datos**
   ```
   PostgreSQL: armaredes_prod / [password]
   Redis:      [password]
   ```

4. **Comandos Útiles**
   ```bash
   # Ver logs
   docker compose logs -f

   # Reiniciar
   docker compose restart

   # Estado
   docker compose ps
   ```

5. **Próximos Pasos**
   - Configurar servicios externos
   - Editar .env.production
   - Configurar backups
   - Setup monitoreo

**Archivo de Credenciales**:
- Crea: `/opt/armaredes/CREDENTIALS.txt`
- Permisos: 600 (solo root)
- Contiene: Todas las credenciales
- **IMPORTANTE**: Debe eliminarse tras guardar

**Ejemplo de salida**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INSTALLATION COMPLETE!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║           ✓ ArmaRedes Successfully Installed              ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝

📍 Access URLs:
   Frontend:  https://app.midominio.com
   Backend:   https://api.midominio.com
   API Docs:  https://api.midominio.com/api/docs

🔐 Admin Credentials:
   Email:     admin@midominio.com
   Password:  xK9mP2nR4vL8qW
   (Change password immediately after first login)

💾 Database Credentials:
   PostgreSQL: armaredes_prod / aB3dE5fG7hI9jK
   Redis:      lM1nO3pQ5rS7tU

📁 Installation Directory:
   /opt/armaredes

🔧 Useful Commands:
   View logs:      cd /opt/armaredes && docker compose logs -f
   Restart:        cd /opt/armaredes && docker compose restart
   Stop:           cd /opt/armaredes && docker compose down
   Status:         cd /opt/armaredes && docker compose ps

📝 Next Steps:
   1. Configure external services (WhatsApp, Twilio, SendGrid, etc.)
   2. Edit /opt/armaredes/.env.production with your API keys
   3. Restart services after configuration changes
   4. Set up automated backups
   5. Configure monitoring and alerts

⚠️  Important Security Notes:
   • Store credentials in a secure password manager
   • Enable 2FA for admin account
   • Review firewall rules
   • Set up automated backups immediately

✓ Credentials saved to: /opt/armaredes/CREDENTIALS.txt
  DELETE THIS FILE after storing credentials securely!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Installation completed successfully! 🎉
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 🎨 Características del Script

### Colores en Consola
```bash
RED='\033[0;31m'      # Errores
GREEN='\033[0;32m'    # Éxitos
YELLOW='\033[1;33m'   # Advertencias
BLUE='\033[0;34m'     # Información
MAGENTA='\033[0;35m'  # Títulos de paso
CYAN='\033[0;36m'     # Datos importantes
NC='\033[0m'          # Sin color
```

### Funciones de Logging
```bash
log_info()     # [INFO] mensaje
log_success()  # [✓] mensaje
log_warning()  # [WARNING] mensaje
log_error()    # [ERROR] mensaje
log_step()     # Separador de pasos
```

### Manejo de Errores
```bash
set -e                # Aborta en error
set -o pipefail       # Detecta errores en pipes
```

### Validaciones
- Formato de dominio (regex)
- Formato de email (regex)
- Versión de Ubuntu
- Permisos de usuario
- Recursos del sistema

---

## 🔍 Troubleshooting

### Error: "This script must be run as root"
**Causa**: No tiene permisos de administrador
**Solución**:
```bash
sudo ./install.sh
```

### Error: "Ubuntu 20.04 or higher required"
**Causa**: Sistema operativo no soportado
**Solución**: Usar Ubuntu 20.04 o 22.04 LTS

### Error: "SSL certificate generation failed"
**Causa**: DNS no configurado o puertos bloqueados
**Solución**:
1. Verificar que DNS apunta al servidor:
   ```bash
   dig app.midominio.com
   dig api.midominio.com
   ```
2. Verificar puertos 80 y 443 abiertos:
   ```bash
   sudo ufw status
   ```
3. Configurar SSL manualmente después

### Warning: "RAM is 3GB. Minimum 4GB recommended"
**Causa**: Recursos insuficientes
**Opciones**:
- Actualizar servidor a 4GB+ RAM
- Continuar (puede tener problemas de rendimiento)

### Error: "Failed to clone repository"
**Causa**: Repositorio no accesible
**Solución**:
1. Verificar URL en variable `REPO_URL`
2. Verificar conexión a internet
3. El script creará estructura manual si falla

### Error: "Migration failed"
**Causa**: Base de datos no lista
**Solución**:
1. Esperar 30 segundos
2. Ejecutar manualmente:
   ```bash
   docker exec armaredes-backend npx prisma migrate deploy
   ```

---

## 📂 Estructura de Archivos Generados

```
/opt/armaredes/
├── .env.production              # Variables de entorno
├── CREDENTIALS.txt              # Credenciales (ELIMINAR)
├── apps/
│   ├── backend/                 # Aplicación NestJS
│   └── web/                     # Aplicación Next.js
├── infrastructure/
│   └── docker/
│       ├── nginx/
│       │   ├── nginx.conf       # Configuración Nginx
│       │   └── ssl/             # Certificados SSL
│       │       ├── fullchain.pem
│       │       └── privkey.pem
│       └── docker-compose.prod.yml
└── prisma/
    └── migrations/              # Migraciones DB
```

---

## 🔐 Seguridad

### Secrets Generados Automáticamente
- ✅ JWT_SECRET (64 chars)
- ✅ JWT_REFRESH_SECRET (64 chars)
- ✅ ENCRYPTION_KEY (32 chars)
- ✅ DB_PASSWORD (32 chars)
- ✅ REDIS_PASSWORD (32 chars)
- ✅ ADMIN_PASSWORD (16 chars)

### Firewall Configurado
- ✅ SSH (22)
- ✅ HTTP (80)
- ✅ HTTPS (443)
- ❌ Todo lo demás bloqueado

### SSL/TLS
- ✅ Certificados Let's Encrypt
- ✅ Auto-renovación configurada
- ✅ HTTPS forzado en Nginx

### Permisos de Archivos
- `.env.production`: 600
- `CREDENTIALS.txt`: 600

---

## ⏱️ Tiempo de Instalación

| Paso | Tiempo Estimado |
|------|-----------------|
| Verificación del sistema | 10 segundos |
| Instalación de dependencias | 2-3 minutos |
| Configuración de firewall | 5 segundos |
| Entrada de usuario | 1-2 minutos |
| Generación de secrets | 5 segundos |
| Creación de .env | 2 segundos |
| Setup SSL | 30-60 segundos |
| Deploy de contenedores | 10-15 minutos |
| Migraciones | 30 segundos |
| Resumen | 10 segundos |
| **TOTAL** | **15-20 minutos** |

---

## 📝 Comandos Post-Instalación

### Ver Logs
```bash
cd /opt/armaredes
docker compose -f infrastructure/docker/docker-compose.prod.yml logs -f
```

### Reiniciar Servicios
```bash
cd /opt/armaredes
docker compose -f infrastructure/docker/docker-compose.prod.yml restart
```

### Detener Servicios
```bash
cd /opt/armaredes
docker compose -f infrastructure/docker/docker-compose.prod.yml down
```

### Ver Estado
```bash
cd /opt/armaredes
docker compose -f infrastructure/docker/docker-compose.prod.yml ps
```

### Actualizar Variables de Entorno
```bash
nano /opt/armaredes/.env.production
docker compose -f infrastructure/docker/docker-compose.prod.yml restart
```

### Acceder a Base de Datos
```bash
docker exec -it armaredes-postgres psql -U armaredes_prod -d armaredes_prod
```

### Ejecutar Migraciones Manualmente
```bash
docker exec armaredes-backend npx prisma migrate deploy
```

---

## 🚨 Importante: Después de la Instalación

### 1. Guardar Credenciales
```bash
# Ver credenciales
cat /opt/armaredes/CREDENTIALS.txt

# Copiar a gestor de contraseñas
# Luego eliminar archivo
rm /opt/armaredes/CREDENTIALS.txt
```

### 2. Configurar Servicios Externos
Editar `/opt/armaredes/.env.production`:
```bash
# WhatsApp
WHATSAPP_ACCESS_TOKEN="tu_token_aqui"
WHATSAPP_PHONE_NUMBER_ID="tu_phone_id"

# Twilio
TWILIO_ACCOUNT_SID="tu_sid"
TWILIO_AUTH_TOKEN="tu_token"

# SendGrid
SENDGRID_API_KEY="tu_api_key"

# Mapbox
MAPBOX_ACCESS_TOKEN="tu_token"
```

Luego reiniciar:
```bash
docker compose restart
```

### 3. Cambiar Password Admin
1. Acceder a https://app.midominio.com
2. Login con credenciales generadas
3. Ir a perfil → Cambiar contraseña

### 4. Configurar Backups
```bash
# Crear script de backup
cat > /usr/local/bin/backup-armaredes.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/armaredes"
mkdir -p $BACKUP_DIR
docker exec armaredes-postgres pg_dump -U armaredes_prod armaredes_prod | \
  gzip > $BACKUP_DIR/db_$DATE.sql.gz
find $BACKUP_DIR -type f -mtime +30 -delete
EOF

chmod +x /usr/local/bin/backup-armaredes.sh

# Agregar a crontab (backup diario 2 AM)
(crontab -l; echo "0 2 * * * /usr/local/bin/backup-armaredes.sh") | crontab -
```

---

## 🎯 Verificación de Instalación Exitosa

### Checklist
- [ ] Frontend accesible en https://app.midominio.com
- [ ] Backend API responde en https://api.midominio.com/api/v1/health
- [ ] Documentación API en https://api.midominio.com/api/docs
- [ ] Certificados SSL válidos (candado verde)
- [ ] Login funciona con credenciales generadas
- [ ] Todos los contenedores corriendo (`docker compose ps`)
- [ ] Logs sin errores críticos (`docker compose logs`)
- [ ] Credenciales guardadas en gestor seguro
- [ ] Archivo CREDENTIALS.txt eliminado
- [ ] Backups configurados

---

## 📞 Soporte

### Documentación
- `DEPLOYMENT.md` - Guía de despliegue manual
- `PRODUCTION-README.md` - Guía rápida
- `PRODUCTION-CHECKLIST.md` - Lista de verificación

### Logs
```bash
# Todos los servicios
docker compose logs -f

# Solo backend
docker compose logs backend -f

# Solo frontend
docker compose logs frontend -f

# Solo nginx
docker compose logs nginx -f
```

### Health Checks
```bash
# Backend health
curl https://api.midominio.com/api/v1/health

# Frontend
curl https://app.midominio.com

# Verificar SSL
openssl s_client -connect app.midominio.com:443
```

---

**Versión del Instalador**: 1.0.0
**Última actualización**: 26 de Diciembre, 2024
**Compatible con**: Ubuntu 20.04 LTS, 22.04 LTS
