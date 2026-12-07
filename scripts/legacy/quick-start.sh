#!/bin/bash

#############################################
# ArmaRedes - Inicio Rápido
#############################################
# Script para iniciar ArmaRedes rápidamente
# después de la instalación
#############################################

set -e

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

clear

echo -e "${CYAN}"
echo "╔════════════════════════════════════════════════════════╗"
echo "║                                                        ║"
echo "║           🚀 ArmaRedes - Inicio Rápido 🚀              ║"
echo "║                                                        ║"
echo "╚════════════════════════════════════════════════════════╝"
echo -e "${NC}"
echo ""

echo -e "${BLUE}Este script iniciará ArmaRedes en modo desarrollo${NC}"
echo ""

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    echo -e "${RED}✗ Error: No estás en el directorio raíz de ArmaRedes${NC}"
    echo -e "${YELLOW}Por favor navega a la carpeta de ArmaRedes y ejecuta:${NC}"
    echo -e "${CYAN}cd /ruta/a/ArmaRedes${NC}"
    echo -e "${CYAN}bash quick-start.sh${NC}"
    exit 1
fi

# Verificar si Docker está corriendo
echo -e "${CYAN}ℹ Verificando servicios...${NC}"

if command -v docker &> /dev/null; then
    if docker ps &> /dev/null; then
        # Verificar si PostgreSQL está corriendo
        if ! docker ps | grep -q postgres; then
            echo -e "${YELLOW}⚠ PostgreSQL no está corriendo${NC}"
            echo -e "${CYAN}ℹ Iniciando base de datos...${NC}"
            cd infrastructure/docker
            docker-compose up -d postgres redis
            cd ../..
            echo -e "${GREEN}✓ Base de datos iniciada${NC}"
            echo -e "${CYAN}ℹ Esperando 5 segundos para que PostgreSQL esté listo...${NC}"
            sleep 5
        else
            echo -e "${GREEN}✓ Base de datos corriendo${NC}"
        fi
    else
        echo -e "${YELLOW}⚠ Docker no está corriendo${NC}"
        echo -e "${CYAN}Por favor inicia Docker Desktop${NC}"
        read -p "Presiona Enter cuando Docker esté corriendo..."
    fi
fi

# Verificar archivo .env
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠ Archivo .env no encontrado${NC}"
    echo -e "${CYAN}ℹ Creando desde .env.example...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓ Archivo .env creado${NC}"
    echo -e "${YELLOW}⚠ Recuerda configurar tus variables de entorno${NC}"
fi

# Verificar node_modules
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}⚠ Dependencias no instaladas${NC}"
    echo -e "${CYAN}ℹ Instalando dependencias...${NC}"
    pnpm install
    echo -e "${GREEN}✓ Dependencias instaladas${NC}"
fi

# Verificar si las migraciones están ejecutadas
echo -e "${CYAN}ℹ Verificando migraciones de base de datos...${NC}"
cd apps/backend
if ! npx prisma migrate status 2>/dev/null | grep -q "Database schema is up to date"; then
    echo -e "${YELLOW}⚠ Migraciones pendientes detectadas${NC}"
    read -p "$(echo -e ${YELLOW}¿Deseas ejecutar las migraciones ahora? [S/n]: ${NC})" MIGRATE
    MIGRATE=${MIGRATE:-S}
    if [[ "$MIGRATE" =~ ^[Ss]$ ]]; then
        npx prisma migrate deploy
        echo -e "${GREEN}✓ Migraciones ejecutadas${NC}"
    fi
fi
cd ../..

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  Iniciando ArmaRedes...${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${CYAN}ℹ El backend estará en:  ${NC}http://localhost:3001/api"
echo -e "${CYAN}ℹ El frontend estará en: ${NC}http://localhost:3000"
echo -e "${CYAN}ℹ Swagger API docs en:   ${NC}http://localhost:3001/api/docs"
echo ""
echo -e "${YELLOW}⚠ Para detener el servidor, presiona ${NC}Ctrl + C${YELLOW} en esta terminal${NC}"
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Esperar un momento
sleep 2

# Iniciar en modo desarrollo
pnpm dev
