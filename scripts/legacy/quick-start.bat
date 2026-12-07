@echo off
REM #############################################
REM ArmaRedes - Inicio Rápido (Windows)
REM #############################################

setlocal enabledelayedexpansion
chcp 65001 >nul
color 0B

cls
echo.
echo ╔════════════════════════════════════════════════════════╗
echo ║                                                        ║
echo ║           🚀 ArmaRedes - Inicio Rápido 🚀              ║
echo ║                                                        ║
echo ╚════════════════════════════════════════════════════════╝
echo.
echo.
echo [96mEste script iniciará ArmaRedes en modo desarrollo[0m
echo.

REM Verificar que estamos en el directorio correcto
if not exist "package.json" (
    echo [91m✗ Error: No estás en el directorio raíz de ArmaRedes[0m
    echo.
    echo [93mPor favor navega a la carpeta de ArmaRedes y ejecuta:[0m
    echo [96mcd C:\ArmaRedes[0m
    echo [96mquick-start.bat[0m
    pause
    exit /b 1
)

echo [96mℹ Verificando servicios...[0m
echo.

REM Verificar Docker
where docker >nul 2>&1
if %errorlevel% equ 0 (
    docker ps >nul 2>&1
    if !errorlevel! equ 0 (
        docker ps | findstr postgres >nul
        if !errorlevel! neq 0 (
            echo [93m⚠ PostgreSQL no está corriendo[0m
            echo [96mℹ Iniciando base de datos...[0m
            cd infrastructure\docker
            docker-compose up -d postgres redis
            cd ..\..
            echo [92m✓ Base de datos iniciada[0m
            echo [96mℹ Esperando 5 segundos para que PostgreSQL esté listo...[0m
            timeout /t 5 /nobreak >nul
        ) else (
            echo [92m✓ Base de datos corriendo[0m
        )
    ) else (
        echo [93m⚠ Docker no está corriendo[0m
        echo [96mPor favor inicia Docker Desktop[0m
        pause
    )
)

REM Verificar .env
if not exist ".env" (
    echo.
    echo [93m⚠ Archivo .env no encontrado[0m
    echo [96mℹ Creando desde .env.example...[0m
    copy .env.example .env >nul
    echo [92m✓ Archivo .env creado[0m
    echo [93m⚠ Recuerda configurar tus variables de entorno[0m
    echo.
)

REM Verificar node_modules
if not exist "node_modules" (
    echo.
    echo [93m⚠ Dependencias no instaladas[0m
    echo [96mℹ Instalando dependencias...[0m
    call pnpm install
    echo [92m✓ Dependencias instaladas[0m
    echo.
)

echo.
echo [92m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━[0m
echo [92m  Iniciando ArmaRedes...[0m
echo [92m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━[0m
echo.
echo [96mℹ El backend estará en:  [0mhttp://localhost:3001/api
echo [96mℹ El frontend estará en: [0mhttp://localhost:3000
echo [96mℹ Swagger API docs en:   [0mhttp://localhost:3001/api/docs
echo.
echo [93m⚠ Para detener el servidor, presiona [0mCtrl + C[93m en esta terminal[0m
echo.
echo [92m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━[0m
echo.

REM Esperar un momento
timeout /t 2 /nobreak >nul

REM Iniciar en modo desarrollo
call pnpm dev
