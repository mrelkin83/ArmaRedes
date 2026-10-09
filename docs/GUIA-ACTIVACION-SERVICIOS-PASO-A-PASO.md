# 🔧 Guía de Activación de Servicios - Paso a Paso

Esta guía te llevará de la mano para configurar y activar cada servicio externo de ArmaRedes.

---

## 📋 Índice

1. [Orden Recomendado](#orden-recomendado)
2. [WhatsApp Business API](#1-whatsapp-business-api)
3. [SendGrid Email](#2-sendgrid-email-más-fácil)
4. [Mapbox](#3-mapbox-gratis)
5. [Firebase Cloud Messaging](#4-firebase-push-gratis)
6. [Twilio SMS](#5-twilio-sms)
7. [Contabo Object Storage](#6-contabo-object-storage)
8. [Verificación Final](#verificación-final)

---

## 🎯 Orden Recomendado

Según la importancia y facilidad de configuración:

### Fase 1: Servicios Esenciales y Gratuitos (30 minutos)
1. ✅ **SendGrid Email** (5 min) - Gratis, fácil
2. ✅ **Mapbox** (5 min) - Gratis, fácil
3. ✅ **Firebase Push** (10 min) - Gratis, medio
4. ✅ **WhatsApp Business** (10 min) - Modo prueba gratis

### Fase 2: Servicios de Pago (opcional)
5. ⚠️ **Twilio SMS** - Requiere comprar número
6. ⚠️ **Contabo Storage** - Requiere plan de pago

---

## 1. WhatsApp Business API

**Tiempo**: 10-15 minutos
**Costo**: Gratis (modo prueba con 5 destinatarios)
**Dificultad**: ⭐⭐⭐ Media

### Paso 1: Crear Cuenta Meta for Developers

1. Ve a [developers.facebook.com](https://developers.facebook.com/)
2. Click en **"Get Started"** o **"My Apps"**
3. Inicia sesión con tu cuenta de Facebook personal
4. Si es la primera vez, acepta los términos

### Paso 2: Crear Nueva Aplicación

1. Click en **"Create App"**
2. Selecciona tipo: **"Business"**
3. Completa el formulario:
   ```
   App display name: ArmaRedes [Tu Nombre]
   App contact email: tu@email.com
   Purpose: Business
   ```
4. Click **"Create App"**

### Paso 3: Agregar WhatsApp Product

1. En el dashboard de tu app, busca **"WhatsApp"**
2. Click **"Set Up"**
3. Verás la pantalla de configuración de WhatsApp

### Paso 4: Configurar Número de Prueba

Por ahora usaremos el número de prueba:

1. En **"From"** verás un número de prueba
2. Copia el **Phone number ID** (debajo del número)
   ```
   Ejemplo: 123456789012345
   ```

3. En **"To"**, agrega tu número personal:
   - Click **"Add phone number"**
   - Ingresa tu número: `+57 3XX XXX XXXX`
   - Recibirás un código por WhatsApp
   - Ingrésalo para verificar

4. Ahora puedes enviar mensajes de prueba a este número

### Paso 5: Obtener Access Token

1. En la misma pantalla, busca **"Temporary access token"**
2. Click **"Copy"**
3. **MUY IMPORTANTE**: Este token expira en 24 horas
   - Para token permanente, ver sección abajo

### Paso 6: Configurar en .env

Edita `apps/backend/.env`:

```env
# WhatsApp Business API
WHATSAPP_ENABLED="true"
WHATSAPP_API_URL="https://graph.facebook.com/v18.0"
WHATSAPP_ACCESS_TOKEN="EAAxxxx..."  # Token que copiaste
WHATSAPP_PHONE_NUMBER_ID="123456789012345"  # Phone number ID
```

### Paso 7: Probar

Reinicia el backend y ejecuta:

```bash
node scripts/test-whatsapp.js
```

Deberías recibir un mensaje de prueba en tu WhatsApp.

### 🔄 Para Obtener Token Permanente (Producción)

#### Crear System User

1. Ve a **Business Settings** de tu Facebook Business
2. **Users > System Users**
3. Click **"Add"**
4. Name: "ArmaRedes Backend"
5. Role: **Admin**

#### Generar Token Permanente

1. Click en el System User creado
2. Click **"Generate New Token"**
3. Selecciona tu App: "ArmaRedes"
4. Permisos:
   - ✅ `whatsapp_business_messaging`
   - ✅ `whatsapp_business_management`
5. Generate Token
6. **COPIA Y GUARDA** el token (no se vuelve a mostrar)

Este token no expira y es para producción.

### 📱 Para Usar tu Propio Número (Producción)

1. Ve a **WhatsApp > API Setup**
2. Click **"Add phone number"**
3. Requisitos:
   - Número que NO esté en WhatsApp personal
   - Puede ser fijo o móvil
   - Necesitarás verificarlo por SMS
4. Costo: ~$0.005 por mensaje enviado

### Limitaciones del Número de Prueba

- ⚠️ Solo 5 números destinatarios
- ⚠️ Token expira en 24h (necesitas renovar)
- ⚠️ Válido 90 días
- ⚠️ Solo templates básicos

**Para producción DEBES usar número propio.**

---

## 2. SendGrid Email (Más Fácil)

**Tiempo**: 5 minutos
**Costo**: Gratis (100 emails/día)
**Dificultad**: ⭐ Fácil

### Paso 1: Crear Cuenta

1. Ve a [sendgrid.com/free](https://sendgrid.com/free/)
2. Click **"Start for Free"**
3. Completa registro:
   ```
   Email: tu@email.com
   Password: (elige uno fuerte)
   ```
4. Verifica tu email

### Paso 2: Completar Perfil

1. Te preguntará sobre tu negocio:
   ```
   I'm a: Developer
   Use case: Transactional emails
   Sending emails for: Political campaign
   ```

### Paso 3: Verificar Email de Envío (Opción Rápida)

1. Ve a **Settings > Sender Authentication**
2. Click **"Verify a Single Sender"**
3. Completa:
   ```
   From Name: ArmaRedes
   From Email: tu@email.com (el mismo de tu cuenta)
   Reply To: tu@email.com
   Address: Tu dirección
   City/State/Zip: Tu ciudad
   Country: Colombia
   ```
4. Click **"Create"**
5. Revisa tu email y verifica

### Paso 4: Crear API Key

1. Ve a **Settings > API Keys**
2. Click **"Create API Key"**
3. Configuración:
   ```
   API Key Name: ArmaRedes Backend
   API Key Permissions: Full Access
   ```
4. Click **"Create & View"**
5. **COPIA EL API KEY** (empieza con `SG.`)
   - Solo se muestra una vez
   - Guárdalo en lugar seguro

### Paso 5: Configurar en .env

Edita `apps/backend/.env`:

```env
# SendGrid Email
EMAIL_ENABLED="true"
SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
SENDGRID_FROM_EMAIL="tu@email.com"  # El que verificaste
SENDGRID_FROM_NAME="ArmaRedes"
```

### Paso 6: Probar

```bash
node scripts/test-sendgrid.js
```

Deberías recibir un email de prueba.

### 🌐 Para Dominio Propio (Opcional)

Si tienes un dominio (`armaredes.com`):

1. **Settings > Sender Authentication > Verify a Domain**
2. Ingresa: `armaredes.com`
3. Agrega estos DNS records (en tu proveedor de dominio):
   ```
   Type: CNAME
   Name: em1234.armaredes.com
   Value: u1234567.wl123.sendgrid.net

   Type: CNAME
   Name: s1._domainkey.armaredes.com
   Value: s1.domainkey.u1234567.wl123.sendgrid.net

   Type: CNAME
   Name: s2._domainkey.armaredes.com
   Value: s2.domainkey.u1234567.wl123.sendgrid.net
   ```
4. Espera 24-48h para verificación
5. Usa emails como: `noreply@armaredes.com`

---

## 3. Mapbox (Gratis)

**Tiempo**: 5 minutos
**Costo**: Gratis (50,000 cargas/mes)
**Dificultad**: ⭐ Muy Fácil

### Paso 1: Crear Cuenta

1. Ve a [mapbox.com/signup](https://www.mapbox.com/signup/)
2. Regístrate con email o GitHub
3. Verifica tu email

### Paso 2: Obtener Token

1. Al iniciar sesión, estarás en el dashboard
2. Busca **"Access tokens"**
3. Verás un **"Default public token"** que empieza con `pk.`
4. Click **"Copy"**

### Paso 3: Configurar en .env

Edita ambos archivos:

**Backend** (`apps/backend/.env`):
```env
# Mapbox
MAPBOX_ACCESS_TOKEN="pk.eyJ1IjoiYXJtYXJlZGVzIiwiYSI6ImNscTg..."
```

**Frontend** (`apps/web/.env.local`):
```env
# Mapbox (mismo token)
NEXT_PUBLIC_MAPBOX_TOKEN="pk.eyJ1IjoiYXJtYXJlZGVzIiwiYSI6ImNscTg..."
```

### Paso 4: Probar

Reinicia la aplicación y ve a:
- **Territorios** > Ver mapa
- **Electoral** > Mapa de centros de votación

Deberías ver mapas de Mapbox.

### 🔒 Token con Restricciones (Recomendado)

Para producción, crea un token con URL restrictions:

1. **Account > Access tokens**
2. Click **"Create a token"**
3. Configuración:
   ```
   Token name: ArmaRedes Production
   Scopes:
     ✅ styles:read
     ✅ fonts:read
     ✅ datasets:read
     ✅ vision:read

   URL restrictions:
     https://armaredes.com/*
     https://*.armaredes.com/*
     http://localhost:*
   ```
4. Create token
5. Úsalo en producción

---

## 4. Firebase Push (Gratis)

**Tiempo**: 10-15 minutos
**Costo**: Gratis (ilimitado)
**Dificultad**: ⭐⭐ Media

### Paso 1: Crear Proyecto Firebase

1. Ve a [console.firebase.google.com](https://console.firebase.google.com/)
2. Click **"Add project"**
3. Configuración:
   ```
   Project name: ArmaRedes
   Enable Google Analytics: No (o sí, opcional)
   ```
4. Click **"Create project"**
5. Espera ~30 segundos

### Paso 2: Crear App Web

1. En Project Overview, click el ícono **Web** `</>`
2. Configuración:
   ```
   App nickname: ArmaRedes Web
   Firebase Hosting: No (por ahora)
   ```
3. Click **"Register app"**
4. **COPIA la configuración** que aparece:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
     authDomain: "armaredes-xxx.firebaseapp.com",
     projectId: "armaredes-xxx",
     storageBucket: "armaredes-xxx.appspot.com",
     messagingSenderId: "123456789012",
     appId: "1:123456789012:web:abcdef123456"
   };
   ```

### Paso 3: Habilitar Cloud Messaging

1. En el menú lateral, **Build > Cloud Messaging**
2. Si te pide, click **"Enable"** o **"Get Started"**
3. Espera que se active

### Paso 4: Generar Web Push Certificate

1. En Cloud Messaging, ve a **Web configuration**
2. En **Web Push certificates**, click **"Generate key pair"**
3. Copia el **Key pair** (empieza con `B...`)
   ```
   Ejemplo: BCd1234567890abcdef...
   ```

### Paso 5: Crear Service Account (Backend)

1. Ve a **Project Settings** (⚙️ al lado de Project Overview)
2. Tab **"Service accounts"**
3. Click **"Generate new private key"**
4. Confirma: **"Generate key"**
5. Se descargará un archivo JSON: `armaredes-xxx-firebase-adminsdk-xxxxx.json`

### Paso 6: Extraer Datos del JSON

Abre el archivo descargado y extrae:

```json
{
  "type": "service_account",
  "project_id": "armaredes-xxx",
  "private_key_id": "abc123...",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@armaredes-xxx.iam.gserviceaccount.com",
  "client_id": "123456789012345678901",
  ...
}
```

### Paso 7: Configurar en .env

**Backend** (`apps/backend/.env`):

```env
# Firebase Cloud Messaging
PUSH_ENABLED="true"
FIREBASE_PROJECT_ID="armaredes-xxx"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@armaredes-xxx.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIE...\\n-----END PRIVATE KEY-----\\n"
```

**IMPORTANTE**: En el `.env`, la private key debe tener `\\n` en lugar de saltos de línea reales.

**Frontend** (`apps/web/.env.local`):

```env
# Firebase Config
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="armaredes-xxx.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="armaredes-xxx"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="armaredes-xxx.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789012"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789012:web:abcdef123456"
NEXT_PUBLIC_FIREBASE_VAPID_KEY="BCd1234567890abcdef..."
```

### Paso 8: Guardar JSON (Opcional)

Guarda el archivo JSON en:
```
apps/backend/config/firebase-service-account.json
```

Y en `.env`:
```env
FIREBASE_SERVICE_ACCOUNT_PATH="./config/firebase-service-account.json"
```

### Paso 9: Probar

```bash
node scripts/test-firebase.js
```

---

## 5. Twilio SMS

**Tiempo**: 10 minutos
**Costo**: $1.15/mes + $0.012/SMS
**Dificultad**: ⭐⭐ Media

### Paso 1: Crear Cuenta

1. Ve a [twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. Completa registro
3. Verifica tu email
4. Verifica tu número personal (para recibir códigos)

### Paso 2: Obtener Credenciales

1. En el Dashboard principal verás:
   ```
   Account SID: ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   Auth Token: [Click "Show"]
   ```
2. Copia ambos valores

### Paso 3: Comprar Número de Teléfono

1. **Phone Numbers > Buy a Number**
2. Filtros:
   ```
   Country: Colombia (+57)
   Capabilities: ✅ SMS
   ```
3. Click **"Search"**
4. Selecciona un número y click **"Buy"**
   - Costo: ~$1.15 USD/mes
5. Confirma compra
6. Copia el número: `+57XXXXXXXXXX`

### Paso 4: Configurar en .env

Edita `apps/backend/.env`:

```env
# Twilio SMS
SMS_ENABLED="true"
TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="your_auth_token_here"
TWILIO_PHONE_NUMBER="+57XXXXXXXXXX"
```

### Paso 5: Probar

```bash
node scripts/test-twilio.js
```

Deberías recibir un SMS de prueba.

### 💰 Créditos de Prueba

Twilio te da **$15 USD** gratis:
- Suficiente para ~1,250 SMS
- Limitación: Solo puedes enviar a números verificados manualmente

Para verificar números:
1. **Phone Numbers > Verified Caller IDs**
2. Click **"Add"**
3. Ingresa número
4. Recibirás código por SMS
5. Ingrésalo

---

## 6. Contabo Object Storage

**Tiempo**: 15 minutos
**Costo**: €2.99/mes (~$3.15 USD)
**Dificultad**: ⭐⭐ Media

### Paso 1: Crear Cuenta

1. Ve a [contabo.com](https://contabo.com/)
2. Click **"Sign Up"**
3. Completa registro
4. Verifica email

### Paso 2: Contratar Object Storage

1. En el panel: **"Object Storage"**
2. Click **"Order Object Storage"**
3. Configuración:
   ```
   Storage: 250 GB
   Location: EU (Frankfurt) - más cercano a Colombia
   Contract period: 1 mes (renovación automática)
   ```
4. Precio: €2.99/mes
5. Completa pago

### Paso 3: Esperar Provisión

- Toma ~5-10 minutos
- Recibirás email cuando esté listo

### Paso 4: Acceder al Panel

1. Una vez provisionado, ve a **"Object Storage"**
2. Click en tu storage

### Paso 5: Crear Bucket

1. Click **"Create Bucket"**
2. Configuración:
   ```
   Bucket name: armaredes-prod (único globalmente)
   Region: EU2
   Access: Private
   ```
3. Click **"Create"**

### Paso 6: Generar Access Keys

1. Ve a **"S3 Access Keys"** o **"Access Credentials"**
2. Click **"Generate New Key"**
3. Configuración:
   ```
   Key name: ArmaRedes Backend
   ```
4. **COPIA INMEDIATAMENTE**:
   ```
   Access Key ID: ABC123DEFG... (20 caracteres)
   Secret Access Key: xyz789... (40 caracteres)
   ```
5. No se vuelven a mostrar

### Paso 7: Configurar en .env

Edita `apps/backend/.env`:

```env
# Contabo Object Storage
S3_ENDPOINT="https://eu2.contabostorage.com"
S3_REGION="eu-central-1"
S3_ACCESS_KEY_ID="ABC123DEFG..."
S3_SECRET_ACCESS_KEY="xyz789..."
S3_BUCKET_NAME="armaredes-prod"
```

### Paso 8: Probar

```bash
node scripts/test-s3.js
```

Debería subir un archivo de prueba al bucket.

---

## Verificación Final

Una vez configurados todos (o los que necesites):

### 1. Verificar Configuración

```bash
node scripts/verify-config.js
```

### 2. Probar Todos los Servicios

```bash
# Probar uno por uno
node scripts/test-whatsapp.js
node scripts/test-sendgrid.js
node scripts/test-firebase.js
node scripts/test-twilio.js
node scripts/test-s3.js

# O todos a la vez
node scripts/test-all-services.js
```

### 3. Reiniciar Aplicación

```bash
# Detener (Ctrl+C)
# Luego
npm run dev
```

### 4. Verificar en la App

1. Crea una actividad → Debe enviar notificación
2. Crea un evento → Debe enviar recordatorio
3. Invita por WhatsApp → Debe generar enlace
4. Sube una foto → Debe guardarse en S3
5. Ve un mapa → Debe cargar de Mapbox

---

## 📊 Resumen de Costos

| Servicio | Plan | Costo/Mes |
|----------|------|-----------|
| SendGrid | Free | $0 |
| Mapbox | Free | $0 |
| Firebase | Free | $0 |
| WhatsApp | Prueba | $0 (5 números) |
| WhatsApp | Producción | ~$20-100 (según uso) |
| Twilio SMS | Base + Uso | $1.15 + ~$12 |
| Contabo | 250 GB | $3.15 |
| **TOTAL (dev)** | | **$0** |
| **TOTAL (prod)** | | **$36-116** |

---

## 🎯 Prioridades

### Mínimo Viable

Para probar todas las funcionalidades:

1. ✅ SendGrid (emails)
2. ✅ Mapbox (mapas)
3. ✅ Firebase (push notifications)
4. ✅ WhatsApp (modo prueba)

**Costo**: $0

### Producción Básica

Para campaña pequeña-mediana:

1. ✅ SendGrid Free o Essentials
2. ✅ Mapbox Free
3. ✅ Firebase
4. ✅ WhatsApp con número propio
5. ⚠️ Twilio (opcional, como backup)
6. ⚠️ Contabo (si necesitas almacenar muchas fotos)

**Costo**: $23-53/mes

### Producción Completa

Para campaña grande:

1. ✅ Todos los servicios configurados
2. ✅ Planes de pago según uso

**Costo**: $100-200/mes

---

## 🆘 Ayuda

Si tienes problemas con algún servicio:

1. Revisa la sección de troubleshooting en [GUIA-CONFIGURACION-SERVICIOS.md](./GUIA-CONFIGURACION-SERVICIOS.md)
2. Ejecuta `node scripts/test-[servicio].js` para diagnóstico
3. Revisa los logs del backend
4. Contacta soporte:
   - Email: mr.elkin@hotmail.com
   - WhatsApp: +57 312 413 2002

---

**¡Ahora sí estás listo para usar ArmaRedes al 100%! 🚀**
