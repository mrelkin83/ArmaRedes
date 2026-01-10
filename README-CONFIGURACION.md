# ⚙️ README - Configuración de ArmaRedes

## 📚 Documentación Creada

Hemos creado documentación completa para configurar y ejecutar ArmaRedes:

### 1. 📘 Documentación Principal

- **[DOCUMENTACION-COMPLETA-ARMAREDES.md](./DOCUMENTACION-COMPLETA-ARMAREDES.md)**
  - 900+ líneas de documentación exhaustiva
  - Explicación completa del proyecto
  - Descripción de cada módulo y funcionalidad
  - Casos de uso reales
  - Modelo de negocio
  - Cumplimiento legal

### 2. 🚀 Guía de Inicio Rápido

- **[INICIO-RAPIDO-CONFIGURACION.md](./INICIO-RAPIDO-CONFIGURACION.md)**
  - Configuración en < 15 minutos
  - 2 opciones: Sin servicios externos (rápido) o completo
  - Comandos útiles
  - Solución de problemas comunes

### 3. 🔧 Guía de Configuración de Servicios

- **[GUIA-CONFIGURACION-SERVICIOS.md](./GUIA-CONFIGURACION-SERVICIOS.md)**
  - Paso a paso para obtener cada API key
  - WhatsApp Business API
  - Twilio SMS
  - SendGrid Email
  - Firebase Cloud Messaging
  - Mapbox
  - Contabo Object Storage
  - Colombia Datos Abiertos API
  - Resumen de costos

---

## 📁 Archivos de Configuración Creados

### Variables de Entorno

Hemos creado archivos `.env` completos para desarrollo:

1. **`.env.development`** (raíz)
   - Configuración maestra con todas las variables
   - Comentarios explicativos
   - Valores por defecto seguros

2. **`apps/backend/.env.development`**
   - Configuración específica del backend
   - Listo para copiar a `.env`

3. **`apps/web/.env.development`**
   - Configuración específica del frontend
   - Listo para copiar a `.env.local`

### Docker

- **`docker-compose.yml`**
  - PostgreSQL 16
  - Redis 7
  - pgAdmin (opcional)
  - Redis Commander (opcional)
  - Configuración lista para producción

### Scripts

- **`scripts/verify-config.js`**
  - Verifica que todas las variables estén configuradas
  - Detecta configuraciones inseguras
  - Ejecutar: `node scripts/verify-config.js`

---

## 🎯 Inicio Rápido

### Opción A: Sin Servicios Externos (Recomendado para Desarrollo)

```bash
# 1. Copiar variables de entorno
cp .env.development .env
cp apps/backend/.env.development apps/backend/.env
cp apps/web/.env.development apps/web/.env.local

# 2. Instalar dependencias
npm install

# 3. Iniciar servicios Docker
docker-compose up -d

# 4. Configurar base de datos
cd apps/backend
npx prisma generate
npx prisma migrate dev
npx prisma db seed

# 5. Iniciar aplicación
cd ../..
npm run dev
```

**¡Listo!** Abre http://localhost:3000

**Credenciales de prueba**:
- Email: `admin@armaredes.com`
- Password: `Admin123!`

### Opción B: Con Todos los Servicios

Sigue la [Guía de Inicio Rápido](./INICIO-RAPIDO-CONFIGURACION.md) completa.

---

## 📊 Estado de Configuración

### ✅ Configurado y Listo

- [x] Base de datos PostgreSQL (Neon)
- [x] Variables de entorno para desarrollo
- [x] Docker Compose para servicios locales
- [x] Scripts de verificación
- [x] Documentación completa

### ⚠️ Requiere Configuración Manual

Estos servicios están **deshabilitados por defecto**. Habilitarlos es opcional:

- [ ] WhatsApp Business API
- [ ] Twilio SMS
- [ ] SendGrid Email
- [ ] Firebase Cloud Messaging
- [ ] Mapbox (mapas)
- [ ] Contabo Object Storage

**Nota**: La aplicación funciona perfectamente sin estos servicios. Solo son necesarios si quieres:
- Enviar notificaciones reales por WhatsApp/SMS/Email
- Visualizar mapas interactivos
- Almacenar archivos en la nube

Para habilitarlos, consulta: [GUIA-CONFIGURACION-SERVICIOS.md](./GUIA-CONFIGURACION-SERVICIOS.md)

---

## 🔐 Seguridad

### Variables Críticas que DEBES Cambiar en Producción

En los archivos `.env` actuales, estas variables tienen valores de desarrollo:

```env
# ⚠️ CAMBIAR ANTES DE PRODUCCIÓN
JWT_SECRET="ArmaRedes-2024-Dev-Secret-Key-89f7d6e5c4b3a2901234567890abcdef"
JWT_REFRESH_SECRET="ArmaRedes-2024-Dev-Refresh-Secret-a1b2c3d4e5f6g7h8i9j0"
ENCRYPTION_KEY="dev-encryption-key-32-chars!!"
DATABASE_URL="postgresql://..."  # Cambiar contraseña
REDIS_PASSWORD=""  # Agregar contraseña
```

### Generar Valores Seguros

```bash
# Linux/Mac
openssl rand -base64 32

# Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))

# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Verificar Configuración

```bash
# Desarrollo
node scripts/verify-config.js

# Producción
node scripts/verify-config.js --env=production
```

---

## 🎨 Personalización

### Logo y Branding

Reemplaza los siguientes archivos:

```
apps/web/public/
├── logo.svg          # Logo principal
├── logo-white.svg    # Logo para fondo oscuro
├── favicon.ico       # Favicon
└── og-image.png      # Imagen para redes sociales
```

### Colores

Edita `apps/web/tailwind.config.js`:

```javascript
theme: {
  extend: {
    colors: {
      primary: {
        50: '#...',
        500: '#...',  // Color principal
        900: '#...',
      }
    }
  }
}
```

---

## 📦 Estructura de Archivos de Configuración

```
armaredes/
├── .env.development              ← Variables de desarrollo (raíz)
├── .env.production               ← Variables de producción (ejemplo)
├── .env.example                  ← Template original
│
├── apps/
│   ├── backend/
│   │   ├── .env                  ← Copiar de .env.development
│   │   ├── .env.development      ← Desarrollo (backend)
│   │   └── .env.example          ← Template
│   │
│   └── web/
│       ├── .env.local            ← Copiar de .env.development
│       ├── .env.development      ← Desarrollo (frontend)
│       └── .env.example          ← Template
│
├── docker-compose.yml            ← Docker servicios locales
├── docker-compose.prod.yml       ← Docker producción
│
├── scripts/
│   └── verify-config.js          ← Script de verificación
│
└── docs/
    ├── DOCUMENTACION-COMPLETA-ARMAREDES.md
    ├── GUIA-CONFIGURACION-SERVICIOS.md
    ├── INICIO-RAPIDO-CONFIGURACION.md
    └── README-CONFIGURACION.md (este archivo)
```

---

## 🔄 Flujo de Configuración Recomendado

### Para Desarrollo Local

1. ✅ Copiar `.env.development` → `.env` (raíz)
2. ✅ Copiar `apps/backend/.env.development` → `apps/backend/.env`
3. ✅ Copiar `apps/web/.env.development` → `apps/web/.env.local`
4. ✅ Iniciar Docker: `docker-compose up -d`
5. ✅ Migrar BD: `cd apps/backend && npx prisma migrate dev`
6. ✅ Ejecutar: `npm run dev`

### Para Staging/Testing

1. Duplicar `.env.development` → `.env.staging`
2. Cambiar:
   - `NODE_ENV="staging"`
   - URLs a dominio de staging
   - Base de datos de staging
3. Ejecutar: `node scripts/verify-config.js --env=staging`

### Para Producción

1. Usar `.env.production` como base
2. **Reemplazar TODOS los valores `CHANGE_THIS`**
3. Habilitar servicios externos necesarios
4. Configurar SSL/HTTPS
5. Ejecutar: `node scripts/verify-config.js --env=production`
6. Si pasa todas las verificaciones → Deploy

---

## 🧪 Testing de Configuración

### Verificar Base de Datos

```bash
cd apps/backend

# Ver datos en interfaz visual
npx prisma studio

# Probar conexión
npx prisma db execute --stdin <<< "SELECT 1"
```

### Verificar Redis

```bash
# Dentro del container
docker exec -it armaredes-redis redis-cli ping
# Debe retornar: PONG

# Ver todas las keys
docker exec -it armaredes-redis redis-cli keys '*'
```

### Verificar Backend

```bash
# Health check
curl http://localhost:3001/api/v1/health

# Swagger docs
open http://localhost:3001/api/docs
```

### Verificar Frontend

```bash
# Abrir en navegador
open http://localhost:3000
```

---

## 🚨 Troubleshooting

### "Cannot connect to database"

```bash
# Verificar que PostgreSQL esté corriendo
docker ps | grep postgres

# Ver logs de PostgreSQL
docker logs armaredes-postgres

# Reiniciar container
docker-compose restart postgres
```

### "Port already in use"

```bash
# Ver qué está usando el puerto
# Windows
netstat -ano | findstr :3000

# Linux/Mac
lsof -ti:3000

# Matar el proceso
# Windows
taskkill /PID <PID> /F

# Linux/Mac
kill -9 <PID>
```

### "Module not found"

```bash
# Limpiar e reinstalar
rm -rf node_modules
rm -rf apps/*/node_modules
npm install
```

### "Prisma Client out of date"

```bash
cd apps/backend
npx prisma generate
```

---

## 📋 Checklist Pre-Deployment

Antes de desplegar a producción:

### Seguridad
- [ ] Todos los secretos cambiados (JWT, encryption keys)
- [ ] Contraseñas de BD fuertes
- [ ] Redis con contraseña
- [ ] CORS configurado (no usar `*`)
- [ ] Rate limiting configurado
- [ ] HTTPS habilitado

### Configuración
- [ ] NODE_ENV=production
- [ ] URLs correctas (backend, frontend)
- [ ] Servicios externos configurados
- [ ] Variables de entorno verificadas
- [ ] Script de verificación pasa

### Base de Datos
- [ ] Migraciones aplicadas
- [ ] Backups configurados
- [ ] Índices optimizados
- [ ] Connection pooling configurado

### Monitoreo
- [ ] Logs configurados
- [ ] Sentry u otro error tracking (opcional)
- [ ] Health checks configurados
- [ ] Alertas configuradas

### Testing
- [ ] Tests unitarios pasan
- [ ] Tests E2E pasan
- [ ] Load testing realizado
- [ ] Pruebas de seguridad realizadas

---

## 📞 Soporte y Contacto

### Documentación
- [Documentación Completa](./DOCUMENTACION-COMPLETA-ARMAREDES.md)
- [Guía de Inicio Rápido](./INICIO-RAPIDO-CONFIGURACION.md)
- [Configuración de Servicios](./GUIA-CONFIGURACION-SERVICIOS.md)

### Soporte Técnico

**Ing. Elkin Liñan**
- 📧 Email: mr.elkin@hotmail.com
- 📱 WhatsApp: +57 312 413 2002
- 🌐 Web: www.kgbsystem.com

### Comunidad
- GitHub Issues: [Reportar problemas](https://github.com/...)
- Discussions: [Hacer preguntas](https://github.com/.../discussions)

---

## 📈 Próximos Pasos

Ahora que tienes la configuración lista:

1. **Explora la aplicación** en http://localhost:3000
2. **Lee la documentación completa** para entender todas las funcionalidades
3. **Configura servicios externos** según tus necesidades
4. **Personaliza** logo, colores y branding
5. **Importa datos** de territorios de Colombia
6. **Crea tu primera campaña**

---

## ✨ Resumen

### ¿Qué se ha configurado?

✅ **Archivos de entorno** (.env) para desarrollo
✅ **Docker Compose** para PostgreSQL y Redis
✅ **Script de verificación** de configuración
✅ **Documentación completa** (3 guías principales)
✅ **Base de datos** lista con Neon
✅ **Sistema funcional** listo para desarrollo

### ¿Qué falta? (Opcional)

⚠️ Configurar servicios externos (WhatsApp, SMS, Email, etc.)
⚠️ Personalizar branding
⚠️ Configuración SSL para producción
⚠️ Deploy a servidor

### ¿Listo para producción?

❌ No todavía. Necesitas:
1. Cambiar todos los secretos y contraseñas
2. Configurar servicios externos necesarios
3. Configurar SSL/HTTPS
4. Ejecutar `node scripts/verify-config.js --env=production`
5. Seguir el [Checklist Pre-Deployment](#-checklist-pre-deployment)

---

**¡Felicidades! Has completado la configuración inicial de ArmaRedes. 🎉**

Para cualquier duda, consulta la documentación o contacta soporte.

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
**Versión**: 1.0.0
**Fecha**: Enero 2026
