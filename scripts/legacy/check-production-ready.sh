#!/bin/bash

# Script de Verificación de Preparación para Producción
# Verifica que todos los requisitos estén cumplidos antes del despliegue

set -e

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PASSED=0
FAILED=0
WARNINGS=0

print_header() {
    echo ""
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

check_pass() {
    echo -e "${GREEN}✓ $1${NC}"
    ((PASSED++))
}

check_fail() {
    echo -e "${RED}✗ $1${NC}"
    ((FAILED++))
}

check_warn() {
    echo -e "${YELLOW}⚠ $1${NC}"
    ((WARNINGS++))
}

print_header "ArmaRedes - Verificación de Preparación para Producción"

# 1. Verificar Docker
print_header "1. Verificando Docker"
if command -v docker &> /dev/null; then
    check_pass "Docker instalado: $(docker --version)"
else
    check_fail "Docker NO instalado"
fi

if command -v docker-compose &> /dev/null; then
    check_pass "Docker Compose instalado: $(docker-compose --version)"
else
    check_fail "Docker Compose NO instalado"
fi

# 2. Verificar archivo .env.production
print_header "2. Verificando Configuración"
if [ -f ".env.production" ]; then
    check_pass "Archivo .env.production existe"

    # Verificar variables críticas
    if grep -q "CHANGE_THIS" .env.production; then
        check_fail "Variables con valores de ejemplo detectadas en .env.production"
        echo "   Por favor actualice: JWT_SECRET, REDIS_PASSWORD, DB_PASSWORD"
    else
        check_pass "Variables de entorno configuradas"
    fi
else
    check_fail "Archivo .env.production NO encontrado"
fi

# 3. Verificar Dockerfiles
print_header "3. Verificando Dockerfiles"
if [ -f "apps/backend/Dockerfile" ]; then
    check_pass "Backend Dockerfile existe"
else
    check_fail "Backend Dockerfile NO encontrado"
fi

if [ -f "apps/web/Dockerfile" ]; then
    check_pass "Frontend Dockerfile existe"
else
    check_fail "Frontend Dockerfile NO encontrado"
fi

# 4. Verificar docker-compose
print_header "4. Verificando Docker Compose"
if [ -f "infrastructure/docker/docker-compose.prod.yml" ]; then
    check_pass "docker-compose.prod.yml existe"

    # Verificar sintaxis
    if docker-compose -f infrastructure/docker/docker-compose.prod.yml config > /dev/null 2>&1; then
        check_pass "Sintaxis de docker-compose válida"
    else
        check_fail "Error en sintaxis de docker-compose"
    fi
else
    check_fail "docker-compose.prod.yml NO encontrado"
fi

# 5. Verificar Nginx
print_header "5. Verificando Nginx"
if [ -f "infrastructure/docker/nginx/nginx.conf" ]; then
    check_pass "nginx.conf existe"
else
    check_fail "nginx.conf NO encontrado"
fi

if [ -d "infrastructure/docker/nginx/ssl" ]; then
    if [ -f "infrastructure/docker/nginx/ssl/fullchain.pem" ] && [ -f "infrastructure/docker/nginx/ssl/privkey.pem" ]; then
        check_pass "Certificados SSL configurados"
    else
        check_warn "Certificados SSL NO encontrados (se requieren para HTTPS)"
    fi
else
    check_warn "Directorio SSL NO existe (se requiere para HTTPS)"
fi

# 6. Verificar build del frontend
print_header "6. Verificando Frontend"
if [ -f "apps/web/package.json" ]; then
    check_pass "package.json del frontend existe"
else
    check_fail "package.json del frontend NO encontrado"
fi

# 7. Verificar build del backend
print_header "7. Verificando Backend"
if [ -f "apps/backend/package.json" ]; then
    check_pass "package.json del backend existe"
else
    check_fail "package.json del backend NO encontrado"
fi

if [ -f "apps/backend/prisma/schema.prisma" ]; then
    check_pass "Prisma schema existe"
else
    check_fail "Prisma schema NO encontrado"
fi

# 8. Verificar migraciones de base de datos
print_header "8. Verificando Migraciones"
if [ -d "apps/backend/prisma/migrations" ]; then
    MIGRATION_COUNT=$(ls -1 apps/backend/prisma/migrations | wc -l)
    if [ $MIGRATION_COUNT -gt 0 ]; then
        check_pass "Migraciones de Prisma encontradas ($MIGRATION_COUNT)"
    else
        check_warn "No se encontraron migraciones"
    fi
else
    check_warn "Directorio de migraciones NO existe"
fi

# 9. Verificar dependencias de Node
print_header "9. Verificando Dependencias"
if [ -f "apps/backend/node_modules/.package-lock.json" ]; then
    check_pass "Dependencias del backend instaladas"
else
    check_warn "Dependencias del backend NO instaladas (ejecute: pnpm install)"
fi

if [ -f "apps/web/node_modules/.package-lock.json" ]; then
    check_pass "Dependencias del frontend instaladas"
else
    check_warn "Dependencias del frontend NO instaladas (ejecute: pnpm install)"
fi

# 10. Verificar servicios externos
print_header "10. Verificando Configuración de Servicios Externos"

if [ -f ".env.production" ]; then
    # WhatsApp
    if grep -q "WHATSAPP_ACCESS_TOKEN=\"\"" .env.production; then
        check_warn "WhatsApp NO configurado"
    else
        check_pass "WhatsApp configurado"
    fi

    # Twilio
    if grep -q "TWILIO_ACCOUNT_SID=\"\"" .env.production; then
        check_warn "Twilio (SMS) NO configurado"
    else
        check_pass "Twilio (SMS) configurado"
    fi

    # SendGrid
    if grep -q "SENDGRID_API_KEY=\"\"" .env.production; then
        check_warn "SendGrid (Email) NO configurado"
    else
        check_pass "SendGrid (Email) configurado"
    fi

    # Mapbox
    if grep -q "MAPBOX_ACCESS_TOKEN=\"\"" .env.production; then
        check_warn "Mapbox NO configurado"
    else
        check_pass "Mapbox configurado"
    fi

    # S3/Object Storage
    if grep -q "S3_ACCESS_KEY_ID=\"\"" .env.production; then
        check_warn "Object Storage (S3) NO configurado"
    else
        check_pass "Object Storage (S3) configurado"
    fi
fi

# Resumen
print_header "RESUMEN"
echo ""
echo -e "${GREEN}✓ Verificaciones Pasadas: $PASSED${NC}"
echo -e "${YELLOW}⚠ Advertencias: $WARNINGS${NC}"
echo -e "${RED}✗ Verificaciones Fallidas: $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    if [ $WARNINGS -eq 0 ]; then
        echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${GREEN}  ✓ LISTO PARA PRODUCCIÓN${NC}"
        echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo ""
        echo "Puede proceder con el despliegue ejecutando:"
        echo "  ./deploy.sh"
        exit 0
    else
        echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${YELLOW}  ⚠ LISTO CON ADVERTENCIAS${NC}"
        echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo ""
        echo "Puede proceder con el despliegue, pero revise las advertencias."
        echo "Para desplegar: ./deploy.sh"
        exit 0
    fi
else
    echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${RED}  ✗ NO LISTO PARA PRODUCCIÓN${NC}"
    echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "Por favor corrija los errores antes de desplegar."
    exit 1
fi
