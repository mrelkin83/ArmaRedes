#!/bin/bash

################################################################################
# ArmaRedes - Script de Deployment Optimizado para VPS de Alta Capacidad
# Versión: 2.1.0
# Optimizado para: 12GB RAM, 6 vCPU, 100GB+ Storage
# Capacidad: 20,000-50,000 usuarios genealógicos, 50-100 campañas
################################################################################

set -e

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m' # No Color

# Funciones
print_header() {
    echo ""
    echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
    echo ""
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

print_performance() {
    echo -e "${MAGENTA}⚡ $1${NC}"
}

ask_question() {
    echo -e "${YELLOW}? $1${NC}"
    read -r response
    echo "$response"
}

# Banner
clear
cat << "EOF"
╔════════════════════════════════════════════════════════╗
║                                                        ║
║    🚀 ArmaRedes - High Performance Deployment 🚀      ║
║              Optimizado para 12GB RAM                  ║
║                   Versión 2.1.0                        ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
EOF

echo ""
print_performance "Optimizado para 20,000-50,000 usuarios genealógicos"
print_performance "6 vCPU cores, 12GB RAM, 100GB+ Storage"
echo ""

# Verificar recursos del sistema
print_header "0. Verificando Recursos del Sistema"

TOTAL_RAM=$(free -g | awk '/^Mem:/{print $2}')
CPU_CORES=$(nproc)

print_info "RAM detectada: ${TOTAL_RAM}GB"
print_info "CPU cores detectados: ${CPU_CORES}"

if [ "$TOTAL_RAM" -lt 10 ]; then
    print_warning "Este script está optimizado para 12GB+ RAM"
    print_warning "RAM detectada: ${TOTAL_RAM}GB"
    read -p "¿Continuar de todas formas? (s/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Ss]$ ]]; then
        exit 1
    fi
fi

if [ "$CPU_CORES" -lt 4 ]; then
    print_warning "Este script está optimizado para 6+ CPU cores"
    print_warning "Cores detectados: ${CPU_CORES}"
fi

################################################################################
# PASO 1: Verificar Sistema
################################################################################
print_header "1. Verificando Sistema"

print_info "Verificando Ubuntu..."
if ! grep -q "Ubuntu" /etc/os-release; then
    print_error "Este script requiere Ubuntu 20.04 o superior"
    exit 1
fi
print_success "Ubuntu detectado"

print_info "Actualizando sistema..."
sudo apt update && sudo apt upgrade -y
print_success "Sistema actualizado"

################################################################################
# PASO 2: Instalar Dependencias
################################################################################
print_header "2. Instalando Dependencias"

# Node.js
print_info "Instalando Node.js 20..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi
NODE_VERSION=$(node -v)
print_success "Node.js instalado: $NODE_VERSION"

# Git
print_info "Instalando Git..."
sudo apt install -y git
print_success "Git instalado"

# Nginx
print_info "Instalando Nginx..."
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
print_success "Nginx instalado"

# Certbot (SSL)
print_info "Instalando Certbot..."
sudo apt install -y certbot python3-certbot-nginx
print_success "Certbot instalado"

# PM2 (Process Manager)
print_info "Instalando PM2..."
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
    pm2 startup systemd -u $USER --hp $HOME
fi
print_success "PM2 instalado"

# Build tools
print_info "Instalando build tools..."
sudo apt install -y build-essential
print_success "Build tools instalados"

################################################################################
# PASO 3: Configurar Proyecto
################################################################################
print_header "3. Configuración del Proyecto"

# Preguntar datos
DOMAIN=$(ask_question "Ingresa tu dominio principal (ej: armaredes.com): ")
API_DOMAIN="api.$DOMAIN"
print_info "Frontend: https://$DOMAIN"
print_info "Backend: https://$API_DOMAIN"

# Clonar o actualizar repositorio
if [ -d "$HOME/ArmaRedes" ]; then
    print_info "Repositorio existe. Actualizando..."
    cd $HOME/ArmaRedes
    git pull
else
    print_info "Clonando repositorio..."
    REPO_URL=$(ask_question "URL del repositorio Git: ")
    git clone $REPO_URL $HOME/ArmaRedes
    cd $HOME/ArmaRedes
fi
print_success "Código fuente listo"

################################################################################
# PASO 4: Variables de Entorno
################################################################################
print_header "4. Configurando Variables de Entorno"

if [ ! -f ".env" ]; then
    print_info "Creando archivo .env optimizado..."

    # Generar secretos
    JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
    JWT_REFRESH_SECRET=$(openssl rand -base64 64 | tr -d '\n')
    ENCRYPTION_KEY=$(openssl rand -hex 16)
    DB_PASSWORD=$(openssl rand -base64 32 | tr -d '\n')
    REDIS_PASSWORD=$(openssl rand -base64 32 | tr -d '\n')

    cat > .env << EOL
# Base de datos (Optimizada para 12GB RAM)
DATABASE_URL="postgresql://armaredes:${DB_PASSWORD}@localhost:5432/armaredes?schema=public&connection_limit=100"

# JWT
JWT_SECRET="${JWT_SECRET}"
JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET}"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Encryption
ENCRYPTION_KEY="${ENCRYPTION_KEY}"

# URLs
FRONTEND_URL="https://${DOMAIN}"
NEXT_PUBLIC_API_URL="https://${API_DOMAIN}/api/v1"
BACKEND_URL="https://${API_DOMAIN}"
CORS_ORIGIN="https://${DOMAIN}"

# Redis
REDIS_HOST="localhost"
REDIS_PORT=6379
REDIS_PASSWORD="${REDIS_PASSWORD}"

# App
PORT=3001
NODE_ENV="production"

# Performance (High capacity server)
MAX_WORKERS=4
DATABASE_POOL_MIN=10
DATABASE_POOL_MAX=100
REDIS_MAX_CLIENTS=100

# Servicios externos (configurar manualmente)
EMAIL_ENABLED="false"
SENDGRID_API_KEY=""
MAPBOX_ACCESS_TOKEN=""
NEXT_PUBLIC_MAPBOX_TOKEN=""
PUSH_ENABLED="false"
FIREBASE_PROJECT_ID=""

# Seed
SEED_ADMIN_EMAIL="superadmin@armaredes.com"
SEED_ADMIN_PASSWORD="SuperAdmin123!"
SEED_CAMPAIGN_SCHEMA="camp_2024_default"
EOL

    print_success "Archivo .env creado con optimizaciones de rendimiento"
    print_warning "Edita .env para configurar servicios externos (SendGrid, Mapbox, etc.)"

    read -p "¿Deseas editar .env ahora? (s/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Ss]$ ]]; then
        nano .env
    fi
else
    print_info ".env ya existe. Usando configuración existente."
fi

################################################################################
# PASO 5: Instalar PostgreSQL (Optimizado)
################################################################################
print_header "5. Configurando PostgreSQL (Optimizado para 12GB RAM)"

if ! command -v psql &> /dev/null; then
    print_info "Instalando PostgreSQL 15..."
    sudo apt install -y postgresql-15 postgresql-contrib-15
    sudo systemctl enable postgresql
    sudo systemctl start postgresql
fi

# Crear base de datos
DB_PASSWORD=$(grep "DATABASE_URL" .env | cut -d':' -f3 | cut -d'@' -f1)
sudo -u postgres psql << EOF
CREATE USER armaredes WITH PASSWORD '${DB_PASSWORD}';
CREATE DATABASE armaredes OWNER armaredes;
GRANT ALL PRIVILEGES ON DATABASE armaredes TO armaredes;
\q
EOF

# Optimizar PostgreSQL para 12GB RAM
print_info "Optimizando PostgreSQL para alta capacidad..."
sudo tee -a /etc/postgresql/15/main/postgresql.conf > /dev/null << 'PGCONF'

# ============================================
# ArmaRedes High Performance Configuration
# Optimized for: 12GB RAM, 6 CPU cores
# ============================================

# Memory settings
shared_buffers = 3GB                    # 25% of RAM
effective_cache_size = 9GB              # 75% of RAM
maintenance_work_mem = 768MB
work_mem = 64MB

# Connection settings
max_connections = 200                   # Support many campaigns

# Parallelism (use all 6 cores)
max_worker_processes = 6
max_parallel_workers_per_gather = 3
max_parallel_workers = 6
max_parallel_maintenance_workers = 3

# Write performance
wal_buffers = 16MB
checkpoint_completion_target = 0.9
random_page_cost = 1.1                  # NVMe/SSD optimized

# Query planner
effective_io_concurrency = 200          # SSD optimized
PGCONF

sudo systemctl restart postgresql
print_success "PostgreSQL optimizado para 20,000-50,000 usuarios"

################################################################################
# PASO 6: Instalar Redis (Optimizado)
################################################################################
print_header "6. Configurando Redis (Optimizado)"

if ! command -v redis-cli &> /dev/null; then
    print_info "Instalando Redis..."
    sudo apt install -y redis-server
    sudo systemctl enable redis-server
fi

# Configurar Redis con optimizaciones
REDIS_PASSWORD=$(grep "REDIS_PASSWORD" .env | cut -d'=' -f2 | tr -d '"')
sudo tee /etc/redis/redis.conf > /dev/null << REDISCONF
# ArmaRedes Redis Configuration
bind 127.0.0.1
port 6379
requirepass ${REDIS_PASSWORD}

# Memory
maxmemory 512mb
maxmemory-policy allkeys-lru

# Performance
tcp-backlog 511
timeout 0
tcp-keepalive 300

# Persistence (optimized for performance)
save 900 1
save 300 10
save 60 10000
stop-writes-on-bgsave-error yes
rdbcompression yes
rdbchecksum yes

# Clients
maxclients 10000
REDISCONF

sudo systemctl restart redis-server
print_success "Redis configurado con 512MB cache"

################################################################################
# PASO 7: Construir Aplicaciones
################################################################################
print_header "7. Construyendo Aplicaciones"

# Backend
print_info "Construyendo backend..."
cd $HOME/ArmaRedes/apps/backend
npm install
npx prisma generate
npx prisma db push
npm run build
print_success "Backend compilado"

# Frontend
print_info "Construyendo frontend..."
cd $HOME/ArmaRedes/apps/web
npm install
npm run build
print_success "Frontend compilado"

################################################################################
# PASO 8: Configurar SSL
################################################################################
print_header "8. Configurando SSL (HTTPS)"

print_info "Obteniendo certificados SSL..."
sudo certbot certonly --nginx -d $DOMAIN -d www.$DOMAIN -d $API_DOMAIN --non-interactive --agree-tos -m admin@$DOMAIN

print_success "Certificados SSL obtenidos"

################################################################################
# PASO 9: Configurar Nginx (Optimizado)
################################################################################
print_header "9. Configurando Nginx con Cache Agresivo"

sudo tee /etc/nginx/sites-available/armaredes > /dev/null << 'EOL'
# ArmaRedes Nginx Configuration - High Performance
# Optimized for high traffic

# Cache configuration
proxy_cache_path /var/cache/nginx/armaredes levels=1:2 keys_zone=STATIC:100m inactive=7d max_size=1g;

# Backend API
server {
    listen 80;
    server_name API_DOMAIN;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name API_DOMAIN;

    ssl_certificate /etc/letsencrypt/live/API_DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/API_DOMAIN/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts for high traffic
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}

# Frontend
server {
    listen 80;
    server_name DOMAIN www.DOMAIN;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name DOMAIN www.DOMAIN;

    ssl_certificate /etc/letsencrypt/live/DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/DOMAIN/privkey.pem;

    # Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;

    location /_next/static {
        proxy_pass http://localhost:3000;
        proxy_cache STATIC;
        proxy_cache_valid 200 7d;
        proxy_cache_use_stale error timeout http_500 http_502 http_503 http_504;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
EOL

# Reemplazar dominios
sudo sed -i "s/DOMAIN/$DOMAIN/g" /etc/nginx/sites-available/armaredes
sudo sed -i "s/API_DOMAIN/$API_DOMAIN/g" /etc/nginx/sites-available/armaredes

# Crear directorio de cache
sudo mkdir -p /var/cache/nginx/armaredes
sudo chown www-data:www-data /var/cache/nginx/armaredes

sudo ln -sf /etc/nginx/sites-available/armaredes /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

print_success "Nginx configurado con cache agresivo"

################################################################################
# PASO 10: Iniciar Servicios con PM2 Cluster Mode
################################################################################
print_header "10. Iniciando Servicios en Cluster Mode"

cd $HOME/ArmaRedes

# Calcular workers óptimos (70% de cores disponibles)
BACKEND_WORKERS=$((CPU_CORES * 70 / 100))
FRONTEND_WORKERS=$((CPU_CORES * 30 / 100))

if [ $BACKEND_WORKERS -lt 2 ]; then BACKEND_WORKERS=2; fi
if [ $FRONTEND_WORKERS -lt 1 ]; then FRONTEND_WORKERS=1; fi

print_performance "Configurando ${BACKEND_WORKERS} workers para backend"
print_performance "Configurando ${FRONTEND_WORKERS} workers para frontend"

# Backend en cluster mode
print_info "Iniciando backend en cluster mode..."
cd apps/backend
pm2 start npm --name "armaredes-backend" -i $BACKEND_WORKERS -- start
cd ../..

# Frontend en cluster mode
print_info "Iniciando frontend en cluster mode..."
cd apps/web
pm2 start npm --name "armaredes-frontend" -i $FRONTEND_WORKERS -- start
cd ../..

# Guardar configuración de PM2
pm2 save
pm2 startup

print_success "Servicios iniciados en modo cluster (${BACKEND_WORKERS}+${FRONTEND_WORKERS} workers)"

################################################################################
# PASO 11: Configurar Firewall
################################################################################
print_header "11. Configurando Firewall"

sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

print_success "Firewall configurado"

################################################################################
# PASO 12: Seed de Base de Datos
################################################################################
print_header "12. Cargando Datos Iniciales"

cd $HOME/ArmaRedes/apps/backend
npm run prisma:seed

print_success "Datos iniciales cargados"

################################################################################
# PASO 13: Configurar Monitoreo
################################################################################
print_header "13. Configurando Monitoreo PM2"

pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 100M
pm2 set pm2-logrotate:retain 7

print_success "Monitoreo y rotación de logs configurado"

################################################################################
# FINALIZACIÓN
################################################################################
print_header "✅ HIGH PERFORMANCE DEPLOYMENT COMPLETADO"

echo ""
print_success "ArmaRedes ha sido desplegado exitosamente en modo alta capacidad!"
echo ""
print_performance "Capacidad del servidor:"
echo "  • Usuarios genealógicos: 20,000-50,000"
echo "  • Campañas simultáneas: 50-100"
echo "  • Usuarios concurrentes: 1,000-2,000"
echo "  • Backend workers: ${BACKEND_WORKERS}"
echo "  • Frontend workers: ${FRONTEND_WORKERS}"
echo ""
print_info "URLs de acceso:"
echo "  Frontend: https://$DOMAIN"
echo "  Backend API: https://$API_DOMAIN"
echo "  API Docs: https://$API_DOMAIN/api/docs"
echo ""
print_info "Credenciales de acceso:"
echo "  Email: superadmin@armaredes.com"
echo "  Password: SuperAdmin123!"
echo ""
print_info "Comandos útiles:"
echo "  Ver logs: pm2 logs"
echo "  Monitoreo: pm2 monit"
echo "  Reiniciar: pm2 restart all"
echo "  Estado: pm2 status"
echo ""
print_warning "Próximos pasos:"
echo "  1. Configura servicios externos en .env (SendGrid, Mapbox, Firebase)"
echo "  2. Reinicia servicios: pm2 restart all"
echo "  3. Configura backups automáticos"
echo "  4. Configura monitoreo externo (opcional)"
echo ""
print_info "Soporte: mr.elkin@hotmail.com"
echo ""
