# ❓ ArmaRedes - Preguntas Frecuentes (FAQ)

Esta guía responde las preguntas más comunes sobre ArmaRedes y soluciona los problemas típicos que puedes encontrar.

---

## 📋 Tabla de Contenidos

### Instalación
1. [¿Qué necesito para instalar ArmaRedes?](#1-qué-necesito-para-instalar-armaredes)
2. [¿Puedo instalar sin Docker?](#2-puedo-instalar-sin-docker)
3. [¿Cuánto espacio en disco necesito?](#3-cuánto-espacio-en-disco-necesito)
4. [¿Funciona en mi computadora vieja?](#4-funciona-en-mi-computadora-vieja)

### Uso General
5. [¿Cómo inicio ArmaRedes después de instalarlo?](#5-cómo-inicio-armaredes-después-de-instalarlo)
6. [¿Cuáles son las credenciales por defecto?](#6-cuáles-son-las-credenciales-por-defecto)
7. [¿Cómo detengo el servidor?](#7-cómo-detengo-el-servidor)
8. [¿Puedo acceder desde otro dispositivo?](#8-puedo-acceder-desde-otro-dispositivo)

### Configuración
9. [¿Cómo cambio el puerto?](#9-cómo-cambio-el-puerto)
10. [¿Cómo configuro WhatsApp?](#10-cómo-configuro-whatsapp)
11. [¿Cómo agrego un mapa real?](#11-cómo-agrego-un-mapa-real)
12. [¿Cómo cambio las contraseñas de la base de datos?](#12-cómo-cambio-las-contraseñas-de-la-base-de-datos)

### Problemas Comunes
13. [Error: "Puerto ya está en uso"](#13-error-puerto-ya-está-en-uso)
14. [Error: "No se puede conectar a la base de datos"](#14-error-no-se-puede-conectar-a-la-base-de-datos)
15. [Error: "npm no se reconoce como comando"](#15-error-npm-no-se-reconoce-como-comando)
16. [La página no carga o se queda en blanco](#16-la-página-no-carga-o-se-queda-en-blanco)
17. [Los cambios en el código no se reflejan](#17-los-cambios-en-el-código-no-se-reflejan)
18. [Error: "Module not found"](#18-error-module-not-found)

### Base de Datos
19. [¿Cómo reseteo la base de datos?](#19-cómo-reseteo-la-base-de-datos)
20. [¿Cómo veo los datos en la base de datos?](#20-cómo-veo-los-datos-en-la-base-de-datos)
21. [¿Cómo hago backup de la base de datos?](#21-cómo-hago-backup-de-la-base-de-datos)
22. [¿Puedo usar MySQL en lugar de PostgreSQL?](#22-puedo-usar-mysql-en-lugar-de-postgresql)

### Desarrollo
23. [¿Cómo agrego una nueva funcionalidad?](#23-cómo-agrego-una-nueva-funcionalidad)
24. [¿Dónde están los archivos del frontend?](#24-dónde-están-los-archivos-del-frontend)
25. [¿Dónde están los archivos del backend?](#25-dónde-están-los-archivos-del-backend)
26. [¿Cómo ejecuto los tests?](#26-cómo-ejecuto-los-tests)

### Producción
27. [¿Cómo despliego en producción?](#27-cómo-despliego-en-producción)
28. [¿Necesito un dominio?](#28-necesito-un-dominio)
29. [¿Cuánto cuesta mantener ArmaRedes en producción?](#29-cuánto-cuesta-mantener-armaredes-en-producción)
30. [¿Cómo actualizo ArmaRedes a una nueva versión?](#30-cómo-actualizo-armaredes-a-una-nueva-versión)

---

## Instalación

### 1. ¿Qué necesito para instalar ArmaRedes?

**Requisitos mínimos:**
- Windows 10/11, macOS 10.15+, o Linux
- 8 GB de RAM (16 GB recomendado)
- 10 GB de espacio en disco
- Conexión a Internet

**Software necesario:**
- Node.js v20 (el instalador lo instala automáticamente)
- npm (incluido con Node.js)
- Docker (opcional pero recomendado)

---

### 2. ¿Puedo instalar sin Docker?

**Sí**, pero necesitarás instalar y configurar manualmente:
- PostgreSQL 16
- Redis 7

**Opción 1 - Con Docker (RECOMENDADO):**
```bash
bash install.sh
# Responde 'S' cuando te pregunte por Docker
```

**Opción 2 - Sin Docker:**
1. Instala PostgreSQL manualmente
2. Instala Redis manualmente
3. Edita `.env` con tus conexiones
4. Ejecuta las migraciones

---

### 3. ¿Cuánto espacio en disco necesito?

**Durante la instalación:**
- Código fuente: ~500 MB
- Node modules: ~2 GB
- Docker images: ~1 GB
- Base de datos: ~100 MB (inicial)

**Total recomendado:** 10 GB libres

**En producción:**
- Depende del número de usuarios y datos
- Recomendado: 50 GB+ para producción

---

### 4. ¿Funciona en mi computadora vieja?

**Probablemente sí**, si cumple:
- Procesador: Intel Core i3 o equivalente (2010+)
- RAM: 8 GB mínimo
- SO: Windows 10+, macOS 10.15+, o Linux moderno

**Nota:** Compilar el proyecto puede ser lento en computadoras viejas, pero una vez compilado funciona bien.

---

## Uso General

### 5. ¿Cómo inicio ArmaRedes después de instalarlo?

**Opción 1 - Script de inicio rápido (MÁS FÁCIL):**

**Windows:**
```cmd
quick-start.bat
```

**Mac/Linux:**
```bash
bash quick-start.sh
```

**Opción 2 - Comando manual:**
```bash
npm run dev
```

**Opción 3 - Comandos separados:**
```bash
# Backend
cd apps/backend
npm run dev

# Frontend (en otra terminal)
cd apps/web
npm run dev
```

---

### 6. ¿Cuáles son las credenciales por defecto?

**Usuario Administrador:**
- Email: `admin@campaign-demo.com`
- Contraseña: `Admin123!`

**Usuario Líder:**
- Email: `maria.garcia@campaign-demo.com`
- Contraseña: `Maria123!`

**Usuario Normal:**
- Email: `juan.perez@campaign-demo.com`
- Contraseña: `Juan123!`

**⚠️ IMPORTANTE:** Cambia estas contraseñas en producción.

---

### 7. ¿Cómo detengo el servidor?

**Si lo iniciaste con `npm run dev` o `quick-start`:**
1. Ve a la terminal donde está corriendo
2. Presiona `Ctrl + C`
3. Espera a que se detenga (5-10 segundos)

**Si está corriendo en background:**

**Windows:**
```cmd
netstat -ano | findstr :3000
taskkill /PID <numero> /F

netstat -ano | findstr :3001
taskkill /PID <numero> /F
```

**Mac/Linux:**
```bash
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
```

---

### 8. ¿Puedo acceder desde otro dispositivo?

**Sí**, en la misma red local:

1. Encuentra tu IP local:

**Windows:**
```cmd
ipconfig
```
Busca "Dirección IPv4" (ej: 192.168.1.100)

**Mac/Linux:**
```bash
ifconfig | grep inet
```

2. Edita `.env`:
```
FRONTEND_URL=http://TU-IP:3000
CORS_ORIGIN=http://TU-IP:3000
```

3. Reinicia el servidor

4. Desde otro dispositivo, ve a:
   `http://TU-IP:3000`

**⚠️ Importante:** Ambos dispositivos deben estar en la misma red WiFi.

---

## Configuración

### 9. ¿Cómo cambio el puerto?

**Frontend (cambiar de 3000 a otro puerto):**

Edita `apps/web/package.json`:
```json
"scripts": {
  "dev": "next dev -p 4000"
}
```

**Backend (cambiar de 3001 a otro puerto):**

Edita `.env`:
```
PORT=4001
```

**Reinicia el servidor.**

---

### 10. ¿Cómo configuro WhatsApp?

**Paso 1:** Crea una cuenta en [Meta for Developers](https://developers.facebook.com/)

**Paso 2:** Configura WhatsApp Business API

**Paso 3:** Obtén:
- `ACCESS_TOKEN`
- `PHONE_NUMBER_ID`

**Paso 4:** Edita `.env`:
```
WHATSAPP_ENABLED="true"
WHATSAPP_ACCESS_TOKEN="tu_token_aquí"
WHATSAPP_PHONE_NUMBER_ID="tu_phone_id_aquí"
```

**Paso 5:** Reinicia el servidor

**Tutorial completo:** [Meta WhatsApp Docs](https://developers.facebook.com/docs/whatsapp)

---

### 11. ¿Cómo agrego un mapa real?

**Paso 1:** Crea cuenta en [Mapbox](https://mapbox.com)

**Paso 2:** Obtén tu Access Token

**Paso 3:** Edita `.env`:
```
NEXT_PUBLIC_MAPBOX_TOKEN="tu_token_de_mapbox"
```

**Paso 4:** Reinicia el frontend

**¡Listo!** Los mapas ahora mostrarán datos reales.

---

### 12. ¿Cómo cambio las contraseñas de la base de datos?

**Paso 1:** Edita `.env`:
```
DB_PASSWORD="tu_nueva_contraseña_segura"
REDIS_PASSWORD="tu_nueva_contraseña_redis"
```

**Paso 2:** Si usas Docker, actualiza `infrastructure/docker/docker-compose.yml`:
```yaml
postgres:
  environment:
    POSTGRES_PASSWORD: tu_nueva_contraseña_segura

redis:
  command: redis-server --requirepass tu_nueva_contraseña_redis
```

**Paso 3:** Reinicia los servicios:
```bash
cd infrastructure/docker
docker-compose down
docker-compose up -d
```

---

## Problemas Comunes

### 13. Error: "Puerto ya está en uso"

**Síntomas:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solución 1 - Cerrar el proceso que usa el puerto:**

**Windows:**
```cmd
netstat -ano | findstr :3000
taskkill /PID <numero_del_pid> /F
```

**Mac/Linux:**
```bash
lsof -ti:3000 | xargs kill -9
```

**Solución 2 - Cambiar el puerto** (ver pregunta #9)

---

### 14. Error: "No se puede conectar a la base de datos"

**Síntomas:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
Can't reach database server at `localhost:5432`
```

**Solución 1 - Verificar que Docker esté corriendo:**
```bash
docker ps
```

Deberías ver contenedores de `postgres` y `redis`.

**Si no los ves:**
```bash
cd infrastructure/docker
docker-compose up -d postgres redis
```

**Solución 2 - Verificar credenciales en `.env`:**
```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DBNAME"
```

**Solución 3 - Logs de PostgreSQL:**
```bash
cd infrastructure/docker
docker-compose logs postgres
```

---

### 15. Error: "npm no se reconoce como comando"

**Síntomas:**
```
'npm' is not recognized as an internal or external command
```

**Solución:**

**Paso 1:** Instalar Node.js 20 o superior desde https://nodejs.org (incluye npm).

**Paso 2:** Cerrar y reabrir la terminal

**Paso 3:** Verificar:
```bash
node -v
npm -v
```

**Si aún no funciona:** Reinicia tu computadora.

---

### 16. La página no carga o se queda en blanco

**Checklist de diagnóstico:**

1. **¿Está corriendo el servidor?**
   ```bash
   # Deberías ver estos procesos
   ps aux | grep node  # Mac/Linux
   tasklist | findstr node  # Windows
   ```

2. **¿Hay errores en la terminal?**
   - Lee los mensajes de error en la terminal donde ejecutaste `npm run dev`

3. **¿Está corriendo en el puerto correcto?**
   - Busca en la terminal: `ready on http://localhost:3000`

4. **Limpia el cache del navegador:**
   - Chrome: `Ctrl + Shift + Delete` (Windows) o `Cmd + Shift + Delete` (Mac)
   - Selecciona "Caché" y borra

5. **Prueba en modo incógnito:**
   - `Ctrl + Shift + N` (Windows) o `Cmd + Shift + N` (Mac)

6. **Revisa la consola del navegador:**
   - Presiona `F12`
   - Ve a la pestaña "Console"
   - Lee los errores en rojo

---

### 17. Los cambios en el código no se reflejan

**Solución 1 - Reiniciar el servidor:**
```bash
# Detener (Ctrl + C)
# Iniciar de nuevo
npm run dev
```

**Solución 2 - Limpiar el cache:**

**Frontend:**
```bash
cd apps/web
rm -rf .next
npm run dev
```

**Backend:**
```bash
cd apps/backend
rm -rf dist
npm run build
```

**Solución 3 - Reinstalar dependencias:**
```bash
rm -rf node_modules
npm install
```

---

### 18. Error: "Module not found"

**Síntomas:**
```
Error: Cannot find module '@/components/...'
Module not found: Can't resolve '...'
```

**Solución 1 - Instalar dependencias:**
```bash
npm install
```

**Solución 2 - Verificar el archivo existe:**
- Revisa la ruta del archivo
- Verifica mayúsculas/minúsculas (importante en Linux/Mac)

**Solución 3 - Limpiar y reinstalar:**
```bash
rm -rf node_modules
npm install
```

---

## Base de Datos

### 19. ¿Cómo reseteo la base de datos?

**⚠️ ADVERTENCIA:** Esto borrará TODOS los datos.

**Método 1 - Con Prisma:**
```bash
cd apps/backend
npx prisma migrate reset
```

Esto:
1. Borra la base de datos
2. Crea una nueva
3. Ejecuta todas las migraciones
4. Carga datos de prueba (seed)

**Método 2 - Con Docker:**
```bash
cd infrastructure/docker
docker-compose down -v
docker-compose up -d
cd ../../apps/backend
npx prisma migrate deploy
npx prisma db seed
```

---

### 20. ¿Cómo veo los datos en la base de datos?

**Método 1 - Prisma Studio (MÁS FÁCIL):**
```bash
cd apps/backend
npx prisma studio
```

Abre tu navegador en `http://localhost:5555`

**Método 2 - psql (línea de comandos):**
```bash
# Conectarse al contenedor
docker exec -it armaredes-postgres psql -U armaredes_dev -d armaredes_dev

# Comandos útiles:
\dt                    # Listar tablas
SELECT * FROM "User";  # Ver usuarios
\q                     # Salir
```

**Método 3 - Cliente GUI:**
- [pgAdmin](https://www.pgadmin.org/)
- [DBeaver](https://dbeaver.io/)
- [TablePlus](https://tableplus.com/)

Conexión:
- Host: `localhost`
- Puerto: `5432`
- Usuario: `armaredes_dev`
- Contraseña: (ver `.env` → `DB_PASSWORD`)
- Base de datos: `armaredes_dev`

---

### 21. ¿Cómo hago backup de la base de datos?

**Método 1 - Con Docker:**
```bash
docker exec armaredes-postgres pg_dump -U armaredes_dev armaredes_dev > backup.sql
```

**Restaurar:**
```bash
docker exec -i armaredes-postgres psql -U armaredes_dev armaredes_dev < backup.sql
```

**Método 2 - Script automático:**

Crea un archivo `backup.sh`:
```bash
#!/bin/bash
FECHA=$(date +%Y%m%d_%H%M%S)
docker exec armaredes-postgres pg_dump -U armaredes_dev armaredes_dev > "backup_$FECHA.sql"
echo "Backup creado: backup_$FECHA.sql"
```

Ejecuta:
```bash
bash backup.sh
```

**Programar backups automáticos:**

**Linux/Mac (cron):**
```bash
# Editar crontab
crontab -e

# Agregar (backup diario a las 2 AM)
0 2 * * * cd /ruta/a/armaredes && bash backup.sh
```

**Windows (Task Scheduler):**
- Abre "Programador de tareas"
- Crea tarea básica
- Programa: Diario a las 2:00 AM
- Acción: Ejecutar `backup.bat`

---

### 22. ¿Puedo usar MySQL en lugar de PostgreSQL?

**No directamente.** ArmaRedes usa características específicas de PostgreSQL como:
- JSON fields
- Array types
- Schemas múltiples (multi-tenancy)

**Alternativas:**
1. **Usar PostgreSQL** (RECOMENDADO)
2. **Migrar manualmente** (requiere cambios en el código)
3. **Usar un fork** que soporte MySQL (no oficial)

---

## Desarrollo

### 23. ¿Cómo agrego una nueva funcionalidad?

**Ejemplo: Agregar un módulo de "Encuestas"**

**Paso 1 - Backend:**
```bash
cd apps/backend
nest g module surveys
nest g controller surveys
nest g service surveys
```

**Paso 2 - Agregar modelo en Prisma:**

Edita `apps/backend/prisma/schema.prisma`:
```prisma
model Survey {
  id        String   @id @default(uuid())
  title     String
  questions Json
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Paso 3 - Migrar:**
```bash
npx prisma migrate dev --name add-surveys
```

**Paso 4 - Frontend:**

Crea `apps/web/src/app/(dashboard)/encuestas/page.tsx`

**Paso 5 - Prueba:**
```bash
npm run dev
```

---

### 24. ¿Dónde están los archivos del frontend?

```
apps/web/
├── src/
│   ├── app/              # Páginas (Next.js App Router)
│   ├── components/       # Componentes React
│   ├── lib/              # Utilidades
│   ├── stores/           # Zustand stores
│   └── styles/           # CSS global
├── public/               # Archivos estáticos
└── package.json
```

**Archivos importantes:**
- Páginas: `src/app/(dashboard)/*/page.tsx`
- Componentes: `src/components/`
- API client: `src/lib/api.ts`
- Autenticación: `src/stores/auth.ts`

---

### 25. ¿Dónde están los archivos del backend?

```
apps/backend/
├── src/
│   ├── modules/          # Módulos NestJS
│   │   ├── auth/         # Autenticación
│   │   ├── users/        # Usuarios
│   │   ├── genealogy/    # Genealogía
│   │   └── ...
│   ├── common/           # Código compartido
│   ├── database/         # Configuración DB
│   └── main.ts           # Entry point
├── prisma/
│   ├── schema.prisma     # Modelo de datos
│   └── migrations/       # Migraciones
└── test/                 # Tests
```

**Archivos importantes:**
- Schema: `prisma/schema.prisma`
- Controladores: `src/modules/*/\*.controller.ts`
- Servicios: `src/modules/*/\*.service.ts`
- DTOs: `src/modules/*/dto/`

---

### 26. ¿Cómo ejecuto los tests?

**Tests unitarios:**
```bash
cd apps/backend
npm test
```

**Tests con cobertura:**
```bash
cd apps/backend
npm run test:cov
```

**Tests E2E:**
```bash
cd apps/backend
npm run test:e2e
```

**Tests en modo watch:**
```bash
cd apps/backend
npm run test:watch
```

**Ver reporte de cobertura:**
```bash
cd apps/backend
npm run test:cov
# Abre coverage/lcov-report/index.html en el navegador
```

---

## Producción

### 27. ¿Cómo despliego en producción?

**Opción 1 - Servidor VPS (Contabo, DigitalOcean, etc.):**

Sigue la guía completa en: **DEPLOYMENT.md**

**Resumen rápido:**
```bash
# En el servidor
git clone <url-repo> armaredes
cd armaredes
cp .env.production .env
# Editar .env con valores reales
bash check-production-ready.sh
bash deploy.sh
```

**Opción 2 - Vercel + Neon (Serverless):**

1. Frontend en Vercel:
   - Conecta tu repositorio
   - Deploy automático

2. Backend en Railway/Render/Fly.io

3. Base de datos en Neon/Supabase

**Opción 3 - Docker Compose:**

Ver: **docker-compose.prod.yml**

---

### 28. ¿Necesito un dominio?

**Para producción: SÍ**

**Para desarrollo/pruebas: NO**

**Opciones de dominios:**
- Gratis: Freenom (.tk, .ml, .ga)
- Baratos: Namecheap, GoDaddy (~$10/año)
- Premium: .com, .org, .net

**Configuración:**
1. Compra el dominio
2. Apunta los DNS a tu servidor:
   ```
   A record: @ → IP_DE_TU_SERVIDOR
   A record: www → IP_DE_TU_SERVIDOR
   ```
3. Configura SSL con Let's Encrypt
4. Actualiza `.env`:
   ```
   FRONTEND_URL=https://tudominio.com
   ```

---

### 29. ¿Cuánto cuesta mantener ArmaRedes en producción?

**Opción 1 - VPS (Contabo):**
- Servidor: $6-15/mes
- Dominio: $10/año
- SSL: Gratis (Let's Encrypt)
- **Total: ~$10-20/mes**

**Opción 2 - Serverless:**
- Vercel: $0 (hobby) o $20/mes (pro)
- Neon DB: $0 (hobby) o $19/mes
- Railway: $5-10/mes
- **Total: $0-50/mes**

**Servicios opcionales:**
- WhatsApp: $0 (1000 msg gratis/mes)
- Twilio SMS: $0.0075/mensaje
- SendGrid: $0 (100 emails/día)
- Mapbox: $0 (50k loads/mes)

**Estimado total:** $10-70/mes dependiendo de uso

---

### 30. ¿Cómo actualizo ArmaRedes a una nueva versión?

**Paso 1 - Backup:**
```bash
bash backup.sh  # O crea backup manual
```

**Paso 2 - Obtener nueva versión:**
```bash
git pull origin main
# O descarga la nueva versión
```

**Paso 3 - Actualizar dependencias:**
```bash
npm install
```

**Paso 4 - Ejecutar migraciones:**
```bash
cd apps/backend
npx prisma migrate deploy
cd ../..
```

**Paso 5 - Rebuild:**
```bash
cd apps/backend && npm run build
cd ../../apps/web && npm run build
```

**Paso 6 - Reiniciar:**
```bash
npm run dev  # Desarrollo
# O reinicia servicios en producción
```

**Paso 7 - Verificar:**
- Revisa logs
- Prueba funcionalidades clave
- Verifica base de datos

---

## 🆘 ¿Aún Necesitas Ayuda?

Si tu pregunta no está aquí:

1. **Busca en la documentación:**
   - README.md
   - GUIA-INSTALACION-NOVATOS.md
   - DEPLOYMENT.md

2. **Revisa los logs:**
   ```bash
   # Backend logs
   cd apps/backend && npm run dev

   # Frontend logs
   cd apps/web && npm run dev

   # Docker logs
   docker-compose logs -f
   ```

3. **Googlea el error:**
   - Copia el mensaje de error
   - Busca en Google
   - Agrega "nestjs" o "nextjs" a la búsqueda

4. **Contacta soporte:**
   - Email: contacto@armaredes.com
   - GitHub Issues: (si está público)

---

**Desarrollado con ❤️ por el equipo ArmaRedes**

**¿Esta guía te ayudó?** ¡Compártela con otros!

