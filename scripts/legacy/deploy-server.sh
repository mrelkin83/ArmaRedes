#!/bin/bash

################################################################################
# ArmaRedes - Script de Deployment Automatizado
# Versión: 2.0.0
# Descripción: Despliega ArmaRedes en un servidor VPS con Ubuntu
################################################################################

set -e

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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
║         🚀 ArmaRedes - Deployment Script 🚀           ║
║                    Versión 2.0.0                       ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
EOF

echo ""
print_info "Este script instalará ArmaRedes en tu servidor VPS"
print_warning "Asegúrate de estar en un servidor Ubuntu 20.04+ con acceso root/sudo"
echo ""

# Verificar si es root
if [ "$EUID" -eq 0 ]; then
    print_warning "Ejecutando como root. Se recomienda usar un usuario normal con sudo."
    read -p "¿Continuar de todas formas? (s/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Ss]$ ]]; then
        exit 1
    fi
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
    print_info "Creando archivo .env..."

    # Generar secretos
    JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
    JWT_REFRESH_SECRET=$(openssl rand -base64 64 | tr -d '\n')
    ENCRYPTION_KEY=$(openssl rand -hex 16)
    DB_PASSWORD=$(openssl rand -base64 32 | tr -d '\n')
    REDIS_PASSWORD=$(openssl rand -base64 32 | tr -d '\n')

    cat > .env << EOL
# Base de datos
DATABASE_URL="postgresql://armaredes:${DB_PASSWORD}@localhost:5432/armaredes?schema=public"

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

    print_success "Archivo .env creado con secretos seguros"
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
# PASO 5: Instalar PostgreSQL
################################################################################
print_header "5. Configurando PostgreSQL"

if ! command -v psql &> /dev/null; then
    print_info "Instalando PostgreSQL..."
    sudo apt install -y postgresql postgresql-contrib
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

print_success "PostgreSQL configurado"

################################################################################
# PASO 6: Instalar Redis
################################################################################
print_header "6. Configurando Redis"

if ! command -v redis-cli &> /dev/null; then
    print_info "Instalando Redis..."
    sudo apt install -y redis-server
    sudo systemctl enable redis-server
    sudo systemctl start redis-server
fi

# Configurar password de Redis
REDIS_PASSWORD=$(grep "REDIS_PASSWORD" .env | cut -d'=' -f2 | tr -d '"')
sudo sed -i "s/# requirepass foobared/requirepass ${REDIS_PASSWORD}/" /etc/redis/redis.conf
sudo systemctl restart redis-server

print_success "Redis configurado"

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
# PASO 9: Configurar Nginx
################################################################################
print_header "9. Configurando Nginx"

sudo tee /etc/nginx/sites-available/armaredes > /dev/null << 'EOL'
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

sudo ln -sf /etc/nginx/sites-available/armaredes /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

print_success "Nginx configurado"

################################################################################
# PASO 10: Iniciar Servicios con PM2
################################################################################
print_header "10. Iniciando Servicios"

cd $HOME/ArmaRedes

# Backend
print_info "Iniciando backend..."
cd apps/backend
pm2 start npm --name "armaredes-backend" -- start
cd ../..

# Frontend
print_info "Iniciando frontend..."
cd apps/web
pm2 start npm --name "armaredes-frontend" -- start
cd ../..

# Guardar configuración de PM2
pm2 save
pm2 startup

print_success "Servicios iniciados"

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
# FINALIZACIÓN
################################################################################
print_header "✅ DEPLOYMENT COMPLETADO"

echo ""
print_success "ArmaRedes ha sido desplegado exitosamente!"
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
echo "  Reiniciar: pm2 restart all"
echo "  Estado: pm2 status"
echo ""
print_warning "Próximos pasos:"
echo "  1. Configura servicios externos en .env (SendGrid, Mapbox, Firebase)"
echo "  2. Reinicia servicios: pm2 restart all"
echo "  3. Configura backups automáticos"
echo ""
print_info "Soporte: mr.elkin@hotmail.com"
echo ""
