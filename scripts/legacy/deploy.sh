#!/bin/bash

# Script de Despliegue para Producción - ArmaRedes
# Este script automatiza el proceso de construcción y despliegue

set -e  # Exit on error

echo "======================================"
echo "  ArmaRedes - Despliegue a Producción"
echo "======================================"
echo ""

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para imprimir mensajes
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
    echo -e "ℹ $1"
}

# Verificar que existe .env.production
if [ ! -f ".env.production" ]; then
    print_error ".env.production no encontrado"
    print_info "Copie .env.production de ejemplo y configure las variables"
    exit 1
fi

print_success ".env.production encontrado"

# Paso 1: Detener servicios en desarrollo
print_info "Paso 1: Deteniendo servicios de desarrollo..."
docker-compose -f infrastructure/docker/docker-compose.yml down 2>/dev/null || true
print_success "Servicios de desarrollo detenidos"

# Paso 2: Limpiar builds anteriores
print_info "Paso 2: Limpiando builds anteriores..."
rm -rf apps/backend/dist 2>/dev/null || true
rm -rf apps/web/.next 2>/dev/null || true
print_success "Builds anteriores limpiados"

# Paso 3: Build del Backend
print_info "Paso 3: Construyendo imagen Docker del Backend..."
docker build -t armaredes-backend:latest -f apps/backend/Dockerfile apps/backend
print_success "Backend construido exitosamente"

# Paso 4: Build del Frontend
print_info "Paso 4: Construyendo imagen Docker del Frontend..."
docker build -t armaredes-frontend:latest -f apps/web/Dockerfile apps/web
print_success "Frontend construido exitosamente"

# Paso 5: Iniciar base de datos y Redis
print_info "Paso 5: Iniciando PostgreSQL y Redis..."
docker-compose -f infrastructure/docker/docker-compose.prod.yml up -d postgres redis
sleep 5  # Esperar a que los servicios estén listos
print_success "PostgreSQL y Redis iniciados"

# Paso 6: Ejecutar migraciones de base de datos
print_info "Paso 6: Ejecutando migraciones de Prisma..."
docker run --rm \
    --network armaredes-network \
    --env-file .env.production \
    armaredes-backend:latest \
    sh -c "npx prisma migrate deploy"
print_success "Migraciones ejecutadas"

# Paso 7: Iniciar todos los servicios
print_info "Paso 7: Iniciando todos los servicios..."
docker-compose -f infrastructure/docker/docker-compose.prod.yml up -d
print_success "Servicios iniciados"

# Paso 8: Verificar estado de los servicios
print_info "Paso 8: Verificando estado de servicios..."
sleep 5
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

echo ""
print_success "======================================"
print_success "  Despliegue completado exitosamente"
print_success "======================================"
echo ""
print_info "Servicios disponibles en:"
print_info "  - Frontend: http://localhost (puerto 80)"
print_info "  - Backend API: http://localhost/api"
echo ""
print_warning "IMPORTANTE: Configurar certificados SSL para HTTPS"
print_warning "IMPORTANTE: Actualizar variables de entorno con valores reales"
echo ""
print_info "Para ver logs: docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f"
print_info "Para detener: docker-compose -f infrastructure/docker/docker-compose.prod.yml down"
