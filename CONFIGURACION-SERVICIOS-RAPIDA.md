# 🚀 Configuración Rápida de Servicios - ArmaRedes

**Tiempo total: 30-45 minutos**
**Costo: $0 (todo gratis)**

---

## 📋 Lo que vamos a configurar

1. ✅ **SendGrid** - Emails (100 gratis/día)
2. ✅ **Mapbox** - Mapas interactivos (50K cargas/mes gratis)
3. ✅ **Firebase** - Push notifications (ilimitado gratis)

---

## 1️⃣ SendGrid (Emails) - 5 minutos

### Paso 1: Crear cuenta

1. Ve a: https://signup.sendgrid.com/
2. Registrarse con email
3. Verificar email

### Paso 2: Obtener API Key

1. Login en https://app.sendgrid.com/
2. Click en **Settings** → **API Keys**
3. Click **Create API Key**
4. Nombre: `ArmaRedes Development`
5. Permisos: **Full Access**
6. Click **Create & View**
7. **COPIAR LA KEY** (solo se muestra una vez)

### Paso 3: Verificar remitente

1. Ve a **Settings** → **Sender Authentication**
2. Click **Verify a Single Sender**
3. Llenar formulario con tu email
4. Verificar email que te llega

### Paso 4: Configurar en ArmaRedes

Abre el archivo `.env` (o `.env.development`) y edita:

```env
# SendGrid Email
EMAIL_ENABLED="true"
SENDGRID_API_KEY="SG.xxxxxxxxxxxxxx"  # La key que copiaste
SENDGRID_FROM_EMAIL="tu-email@example.com"  # El email verificado
SENDGRID_FROM_NAME="ArmaRedes"
```

### Probar SendGrid

```bash
cd scripts
npm install
node test-sendgrid.js
```

✅ **Listo!** Deberías recibir un email de prueba.

---

## 2️⃣ Mapbox (Mapas) - 5 minutos

### Paso 1: Crear cuenta

1. Ve a: https://account.mapbox.com/auth/signup/
2. Registrarse con email o GitHub
3. Verificar email

### Paso 2: Obtener token

1. Login en https://account.mapbox.com/
2. En el dashboard verás tu **Default public token**
3. O crear uno nuevo: **Tokens** → **Create a token**
4. Nombre: `ArmaRedes Development`
5. **COPIAR EL TOKEN** (empieza con `pk.`)

### Paso 3: Configurar en ArmaRedes

Edita `.env`:

```env
# Mapbox (para mapas interactivos)
MAPBOX_ACCESS_TOKEN="pk.eyJ1Ijoixxxxxx"  # Tu token público

# Frontend - IMPORTANTE: también configurar aquí
NEXT_PUBLIC_MAPBOX_TOKEN="pk.eyJ1Ijoixxxxxx"  # El mismo token
```

✅ **Listo!** Los mapas se verán cuando inicies la app.

---

## 3️⃣ Firebase (Push Notifications) - 15 minutos

### Paso 1: Crear proyecto

1. Ve a: https://console.firebase.google.com/
2. Click **Add project** / **Agregar proyecto**
3. Nombre: `ArmaRedes`
4. Deshabilitar Google Analytics (opcional)
5. Click **Create project**

### Paso 2: Habilitar Cloud Messaging

1. En tu proyecto, ve a **Build** → **Cloud Messaging**
2. Si pide, habilitar Cloud Messaging API

### Paso 3: Generar Service Account

1. Click en ⚙️ (Settings) → **Project settings**
2. Ve a la pestaña **Service accounts**
3. Click **Generate new private key**
4. Click **Generate key**
5. Se descargará un archivo JSON

### Paso 4: Extraer credenciales del JSON

Abre el archivo JSON descargado. Busca estos valores:

```json
{
  "project_id": "armaredes-xxxxx",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@armaredes-xxxxx.iam.gserviceaccount.com"
}
```

### Paso 5: Configurar en ArmaRedes

**IMPORTANTE**: La `private_key` necesita formato especial para .env

```env
# Firebase Cloud Messaging (Push Notifications)
PUSH_ENABLED="true"
FIREBASE_PROJECT_ID="armaredes-xxxxx"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@armaredes-xxxxx.iam.gserviceaccount.com"

# Para FIREBASE_PRIVATE_KEY:
# 1. Copia TODO el private_key del JSON (incluyendo BEGIN y END)
# 2. Reemplaza CADA \n con \\n (doble backslash)
# Ejemplo:
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBg...\\n-----END PRIVATE KEY-----\\n"
```

### Alternativa más fácil: Usar archivo JSON directamente

Guarda el JSON descargado como:
```
C:\ArmaRedes\apps\backend\config\firebase-service-account.json
```

Y en `.env`:
```env
PUSH_ENABLED="true"
FIREBASE_SERVICE_ACCOUNT_PATH="./config/firebase-service-account.json"
```

✅ **Listo!** Push notifications configuradas.

---

## 🧪 Verificar que Todo Funciona

### Ejecutar script de verificación

```bash
cd scripts
npm install
node test-all-services.js
```

Deberías ver:

```
✅ SendGrid: Configurado
✅ Mapbox: Configurado
✅ Firebase: Configurado
❌ WhatsApp: Deshabilitado (opcional)
❌ Twilio SMS: Deshabilitado (opcional)
❌ S3 Storage: Deshabilitado (opcional)
```

---

## 🚀 Iniciar ArmaRedes

### Copiar variables de entorno

```bash
# Si usaste .env.development
cp .env.development .env

# O crear .env directamente con las configuraciones
```

### Iniciar servicios

```bash
# Backend
cd apps/backend
npm install
npm run dev

# Frontend (en otra terminal)
cd apps/web
npm install
npm run dev
```

### Acceder a la aplicación

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Docs**: http://localhost:3001/api/docs

**Usuario de prueba**:
- Email: `admin@armaredes.com`
- Password: `Admin123!`

---

## ❓ Troubleshooting

### SendGrid: "No recibo emails"

1. ✅ Verifica que verificaste el remitente
2. ✅ Revisa la carpeta de spam
3. ✅ Verifica que `EMAIL_ENABLED="true"`
4. ✅ Ejecuta `node test-sendgrid.js` para ver errores

### Mapbox: "Mapas no cargan"

1. ✅ Verifica que el token empiece con `pk.`
2. ✅ Verifica que configuraste `NEXT_PUBLIC_MAPBOX_TOKEN` (frontend)
3. ✅ Limpia caché del navegador
4. ✅ Revisa consola del navegador (F12)

### Firebase: "Push notifications no funcionan"

1. ✅ Verifica formato de `FIREBASE_PRIVATE_KEY` (usa `\\n`)
2. ✅ O usa archivo JSON directamente
3. ✅ Verifica que el service account tenga permisos
4. ✅ Revisa logs del backend

### Error: "Module not found"

```bash
cd scripts
npm install
```

---

## 📝 Resumen de Configuración

### Tu archivo .env debería tener:

```env
# Base de datos (ya configurada)
DATABASE_URL="postgresql://neondb_owner:npg_gH2q..."

# JWT (ya configurado)
JWT_SECRET="ArmaRedes-2024-Dev-Secret-Key..."

# ✅ NUEVO: SendGrid
EMAIL_ENABLED="true"
SENDGRID_API_KEY="SG.xxxxxxxxxx"
SENDGRID_FROM_EMAIL="tu-email@example.com"

# ✅ NUEVO: Mapbox
MAPBOX_ACCESS_TOKEN="pk.eyJ1..."
NEXT_PUBLIC_MAPBOX_TOKEN="pk.eyJ1..."

# ✅ NUEVO: Firebase
PUSH_ENABLED="true"
FIREBASE_SERVICE_ACCOUNT_PATH="./config/firebase-service-account.json"
```

---

## 🎉 ¡Listo!

Ya tienes configurados los 3 servicios principales **GRATIS**:

- ✅ **100 emails/día** con SendGrid
- ✅ **50,000 cargas de mapas/mes** con Mapbox
- ✅ **Push notifications ilimitadas** con Firebase

**Próximos pasos opcionales**:
- WhatsApp Business API (para invitaciones por WhatsApp)
- Twilio SMS (para mensajes de emergencia)
- Contabo Storage (para almacenar archivos/fotos)

Ver: `GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md` para servicios avanzados.

---

**¿Problemas?**

Contacto:
- Email: mr.elkin@hotmail.com
- WhatsApp: +57 312 413 2002
- Web: www.kgbsystem.com

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
