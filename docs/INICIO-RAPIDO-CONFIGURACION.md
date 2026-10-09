# 🚀 Inicio Rápido - Configuración de ArmaRedes

Esta guía te ayudará a configurar y ejecutar ArmaRedes en tu máquina local en **menos de 15 minutos**.

---

## 📋 Pre-requisitos

Antes de empezar, asegúrate de tener instalado:

- ✅ **Node.js** >= 20.0.0 - [Descargar](https://nodejs.org/)
- ✅ **npm** o **pnpm** - Incluido con Node.js
- ✅ **Docker Desktop** - [Descargar](https://www.docker.com/products/docker-desktop/)
- ✅ **Git** - [Descargar](https://git-scm.com/)

### Verificar instalación:

```bash
node --version   # Debe mostrar v20.x.x o superior
npm --version    # Debe mostrar 9.x.x o superior
docker --version # Debe mostrar 20.x.x o superior
git --version    # Cualquier versión
```

---

## 🎯 Opción 1: Inicio Rápido (Sin Configuración)

La forma más rápida de probar ArmaRedes **sin configurar servicios externos**.

### Paso 1: Clonar el Repositorio

```bash
git clone <url-del-repositorio>
cd armaredes
```

### Paso 2: Instalar Dependencias

```bash
# Instalar dependencias
npm install

# O si usas pnpm
pnpm install
```

### Paso 3: Configurar Variables de Entorno

```bash
# Copiar archivos de ejemplo
cp .env.development .env
cp apps/backend/.env.development apps/backend/.env
cp apps/web/.env.development apps/web/.env.local
```

### Paso 4: Iniciar Servicios (PostgreSQL + Redis)

```bash
# Iniciar Docker containers
docker-compose up -d

# Verificar que estén corriendo
docker ps
```

Deberías ver:
- `armaredes-postgres` (puerto 5432)
- `armaredes-redis` (puerto 6379)

### Paso 5: Ejecutar Migraciones de Base de Datos

```bash
cd apps/backend

# Generar Prisma Client
npx prisma generate

# Ejecutar migraciones
npx prisma migrate dev

# (Opcional) Cargar datos de prueba
npx prisma db seed
```

### Paso 6: Iniciar la Aplicación

En la raíz del proyecto:

```bash
# Iniciar backend y frontend simultáneamente
npm run dev
```

O en terminales separadas:

```bash
# Terminal 1 - Backend
cd apps/backend
npm run dev

# Terminal 2 - Frontend
cd apps/web
npm run dev
```

### Paso 7: Abrir en el Navegador

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api/v1
- **Swagger Docs**: http://localhost:3001/api/docs

### 🎉 ¡Listo!

Tu aplicación está corriendo. Puedes iniciar sesión con:

```
Email: admin@armaredes.com
Password: Admin123!
```

**Nota**: En este modo, las notificaciones (WhatsApp, SMS, Email) no funcionarán porque no están configuradas. Pero toda la funcionalidad core de la aplicación está disponible.

---

## ⚙️ Opción 2: Configuración Completa (Con Servicios Externos)

Si quieres habilitar todas las funcionalidades (WhatsApp, SMS, Email, Push, Mapas):

### Paso 1-6: Igual que Opción 1

Sigue los pasos 1-6 de la Opción 1.

### Paso 7: Obtener API Keys

Consulta la [Guía de Configuración de Servicios](./GUIA-CONFIGURACION-SERVICIOS.md) para obtener las credenciales de:

- WhatsApp Business API
- Twilio SMS
- SendGrid Email
- Firebase Cloud Messaging
- Mapbox

### Paso 8: Configurar Variables de Entorno

Edita `apps/backend/.env`:

```env
# Habilitar servicios
WHATSAPP_ENABLED="true"
WHATSAPP_ACCESS_TOKEN="tu_token_aqui"
WHATSAPP_PHONE_NUMBER_ID="tu_phone_id"

SMS_ENABLED="true"
TWILIO_ACCOUNT_SID="tu_account_sid"
TWILIO_AUTH_TOKEN="tu_auth_token"
TWILIO_PHONE_NUMBER="+57XXXXXXXXXX"

EMAIL_ENABLED="true"
SENDGRID_API_KEY="tu_api_key"

PUSH_ENABLED="true"
FIREBASE_PROJECT_ID="tu_project_id"
# ... más variables de Firebase

MAPBOX_ACCESS_TOKEN="tu_token"
```

Edita `apps/web/.env.local`:

```env
NEXT_PUBLIC_MAPBOX_TOKEN="tu_token_publico"
```

### Paso 9: Verificar Configuración

```bash
# Ejecutar script de verificación
node scripts/verify-config.js

# Para verificar configuración de producción
node scripts/verify-config.js --env=production
```

### Paso 10: Reiniciar Aplicación

```bash
# Ctrl+C para detener
# Luego reiniciar
npm run dev
```

---

## 🔧 Comandos Útiles

### Docker

```bash
# Iniciar servicios
docker-compose up -d

# Detener servicios
docker-compose down

# Ver logs
docker-compose logs -f postgres
docker-compose logs -f redis

# Reiniciar servicios
docker-compose restart

# Eliminar todo (incluyendo datos)
docker-compose down -v
```

### Base de Datos

```bash
cd apps/backend

# Ver base de datos en interfaz visual
npx prisma studio

# Crear nueva migración
npx prisma migrate dev --name nombre_migracion

# Aplicar migraciones en producción
npx prisma migrate deploy

# Reset completo (CUIDADO: Elimina todos los datos)
npx prisma migrate reset

# Seed data
npx prisma db seed
```

### Desarrollo

```bash
# Backend
cd apps/backend
npm run dev           # Modo desarrollo
npm run build         # Build para producción
npm run start:prod    # Iniciar en producción
npm run test          # Tests unitarios
npm run test:e2e      # Tests E2E
npm run test:cov      # Cobertura de tests

# Frontend
cd apps/web
npm run dev           # Modo desarrollo
npm run build         # Build para producción
npm run start         # Iniciar en producción
npm run lint          # Linter
```

---

## 🐛 Solución de Problemas Comunes

### Error: "Cannot connect to database"

**Causa**: PostgreSQL no está corriendo o variables de entorno incorrectas.

**Solución**:
```bash
# Verificar que Docker esté corriendo
docker ps

# Si no hay containers, iniciar
docker-compose up -d

# Verificar DATABASE_URL en .env
cat apps/backend/.env | grep DATABASE_URL
```

### Error: "Port 3000 or 3001 already in use"

**Causa**: Otro proceso está usando esos puertos.

**Solución**:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### Error: "Module not found"

**Causa**: Dependencias no instaladas correctamente.

**Solución**:
```bash
# Eliminar node_modules y reinstalar
rm -rf node_modules apps/*/node_modules
npm install
```

### Error: "Prisma Client not generated"

**Causa**: Prisma Client no fue generado después de cambios en schema.

**Solución**:
```bash
cd apps/backend
npx prisma generate
```

### Docker no inicia en Windows

**Causa**: WSL2 no está habilitado o Docker Desktop no está corriendo.

**Solución**:
1. Instalar WSL2: `wsl --install`
2. Reiniciar PC
3. Abrir Docker Desktop
4. Intentar nuevamente

---

## 🎨 Interfaces Adicionales (Opcional)

Si instalaste con `docker-compose --profile dev-tools`:

### pgAdmin (Base de Datos)

- URL: http://localhost:5050
- Email: admin@armaredes.com
- Password: admin123

**Conectar a PostgreSQL**:
1. Right-click Servers > Create > Server
2. Name: ArmaRedes Local
3. Connection:
   - Host: postgres
   - Port: 5432
   - Database: armaredes
   - Username: armaredes
   - Password: armaredes123

### Redis Commander (Cache)

- URL: http://localhost:8081
- No requiere login

---

## 📊 Verificar que Todo Funciona

### 1. Backend Health Check

```bash
curl http://localhost:3001/api/v1/health
```

Respuesta esperada:
```json
{
  "status": "ok",
  "timestamp": "2025-01-15T12:00:00.000Z",
  "database": "connected",
  "redis": "connected"
}
```

### 2. Frontend

Abre http://localhost:3000 y deberías ver la página de login.

### 3. Swagger API Docs

Abre http://localhost:3001/api/docs y explora la documentación interactiva de la API.

---

## 🎯 Próximos Pasos

Ahora que tienes ArmaRedes corriendo:

1. **Explora la aplicación**: Navega por las diferentes secciones
2. **Lee la documentación**: [DOCUMENTACION-COMPLETA-ARMAREDES.md](./DOCUMENTACION-COMPLETA-ARMAREDES.md)
3. **Configura servicios externos**: [GUIA-CONFIGURACION-SERVICIOS.md](./GUIA-CONFIGURACION-SERVICIOS.md)
4. **Personaliza tu campaña**: Logo, colores, configuración
5. **Importa territorios**: Carga los datos de Colombia

---

## 📞 Soporte

Si tienes problemas:

1. Revisa los logs:
   ```bash
   # Backend logs
   cd apps/backend && npm run dev

   # Docker logs
   docker-compose logs -f
   ```

2. Consulta la documentación en `/docs`

3. Contacta soporte:
   - Email: mr.elkin@hotmail.com
   - WhatsApp: +57 312 413 2002

---

**¡Disfruta construyendo tu red política con ArmaRedes! 🎉**
