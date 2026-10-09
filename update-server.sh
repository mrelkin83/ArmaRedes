#!/bin/bash

################################################################################
# ArmaRedes - Script de Actualización
# Versión: 2.0.0
# Descripción: Actualiza ArmaRedes en el servidor
################################################################################

set -e

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Banner
cat << "EOF"
╔════════════════════════════════════════════════════════╗
║         🔄 ArmaRedes - Update Script 🔄                ║
╚════════════════════════════════════════════════════════╝
EOF

echo ""
cd $HOME/ArmaRedes

# Backup
print_info "Creando backup..."
mkdir -p ~/backups
DATE=$(date +%Y%m%d_%H%M%S)
tar -czf ~/backups/armaredes_$DATE.tar.gz .
print_success "Backup creado: ~/backups/armaredes_$DATE.tar.gz"

# Git pull
print_info "Descargando última versión..."
git pull
print_success "Código actualizado"

# Backend
print_info "Actualizando backend..."
cd apps/backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
print_success "Backend actualizado"

# Frontend
print_info "Actualizando frontend..."
cd ../web
npm install
npm run build
print_success "Frontend actualizado"

# Reiniciar servicios
print_info "Reiniciando servicios..."
pm2 restart armaredes-backend
pm2 restart armaredes-frontend
print_success "Servicios reiniciados"

echo ""
print_success "Actualización completada!"
print_info "Ver logs: pm2 logs"
echo ""
