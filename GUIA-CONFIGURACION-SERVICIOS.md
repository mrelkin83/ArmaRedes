# 🔧 Guía de Configuración de Servicios Externos

Esta guía explica paso a paso cómo obtener las credenciales (API keys) necesarias para cada servicio externo de ArmaRedes.

---

## 📑 Índice

1. [WhatsApp Business API](#1-whatsapp-business-api)
2. [Twilio SMS](#2-twilio-sms)
3. [SendGrid Email](#3-sendgrid-email)
4. [Firebase Cloud Messaging](#4-firebase-cloud-messaging)
5. [Mapbox](#5-mapbox)
6. [Contabo Object Storage](#6-contabo-object-storage)
7. [Colombia Datos Abiertos API](#7-colombia-datos-abiertos-api)
8. [Resumen de Costos](#8-resumen-de-costos)

---

## 1. WhatsApp Business API

### ¿Para qué se usa?
- Enviar invitaciones por WhatsApp
- Recordatorios de eventos
- Notificaciones importantes

### Requisitos
- Cuenta de Facebook Business
- WhatsApp Business Account aprobada
- Número de teléfono verificado

### Pasos para Obtener Credenciales

#### Paso 1: Crear una Cuenta de Meta for Developers

1. Ve a [developers.facebook.com](https://developers.facebook.com/)
2. Inicia sesión con tu cuenta de Facebook
3. Crea una nueva aplicación:
   - Tipo: "Business"
   - Nombre: "ArmaRedes - [Nombre de tu campaña]"

#### Paso 2: Configurar WhatsApp Business API

1. En el dashboard de tu app, añade el producto **"WhatsApp"**
2. Completa el Business Verification:
   - Nombre legal de la empresa
   - Dirección
   - Documentos oficiales (RUT, Cámara de Comercio)
   - Esto puede tardar 1-3 días en aprobarse

#### Paso 3: Configurar Número de Teléfono

1. En WhatsApp > Getting Started
2. Opciones:
   - **Opción A**: Usar número de prueba (solo 5 destinatarios)
   - **Opción B**: Registrar tu propio número
     - Debe ser un número que NO esté en WhatsApp personal
     - Puede ser un número fijo o móvil
     - Costo: ~$0.005 por mensaje

3. Verificar el número:
   - Ingresa el número
   - Recibirás un código por SMS
   - Ingresa el código

#### Paso 4: Obtener Credenciales

1. **Access Token**:
   - Ve a WhatsApp > API Setup
   - Copia el "Temporary Access Token" (válido 24h)
   - Para token permanente:
     - Ve a Settings > Basic
     - Crea un "System User"
     - Genera un Access Token permanente
     - Permisos necesarios: `whatsapp_business_messaging`, `whatsapp_business_management`

2. **Phone Number ID**:
   - Ve a WhatsApp > API Setup
   - Copia el "Phone number ID"

3. **Business Account ID** (opcional):
   - En la misma pantalla, copia el "WhatsApp Business Account ID"

#### Paso 5: Configurar Webhook (Opcional para recibir mensajes)

1. En WhatsApp > Configuration
2. URL del webhook: `https://tu-dominio.com/api/v1/webhooks/whatsapp`
3. Verify Token: Genera uno aleatorio (guárdalo en .env)

### Variables de Entorno

```env
WHATSAPP_ENABLED="true"
WHATSAPP_API_URL="https://graph.facebook.com/v18.0"
WHATSAPP_ACCESS_TOKEN="EAAP..."  # Token permanente
WHATSAPP_PHONE_NUMBER_ID="123456789012345"
WHATSAPP_BUSINESS_ACCOUNT_ID="987654321098765"
```

### Costos Estimados

| Destino | Costo por Mensaje |
|---------|-------------------|
| Colombia | $0.0049 USD |
| Latinoamérica | $0.005 - $0.015 USD |

**Ejemplo**: 10,000 mensajes/mes = $49 USD

### Limitaciones del Número de Prueba

- Solo 5 números destinatarios
- Válido 90 días
- Templates limitados
- **Recomendación**: Usar solo para desarrollo, no para producción

---

## 2. Twilio SMS

### ¿Para qué se usa?
- SMS de emergencia (cuando WhatsApp falla)
- Códigos de verificación
- Alertas críticas

### Pasos para Obtener Credenciales

#### Paso 1: Crear Cuenta en Twilio

1. Ve a [twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. Regístrate con email
3. Verifica tu número de teléfono personal

#### Paso 2: Obtener Credenciales

1. En el Dashboard, encontrarás:
   - **Account SID**: `AC...` (32 caracteres)
   - **Auth Token**: Click en "Show" para ver

2. Copia ambos valores

#### Paso 3: Comprar un Número de Teléfono

1. Ve a Phone Numbers > Buy a Number
2. Filtrar:
   - **Country**: Colombia (+57)
   - **Capabilities**: SMS
3. Buscar y comprar
   - Costo: ~$1.15 USD/mes por número
4. Copiar el número en formato internacional: `+57XXXXXXXXXX`

#### Paso 4: Configurar Messaging Service (Opcional pero Recomendado)

1. Ve a Messaging > Services
2. Create Messaging Service:
   - Friendly Name: "ArmaRedes"
   - Use case: "Notify my users"
3. Añade tu número comprado al servicio
4. Copia el "Messaging Service SID"

### Variables de Entorno

```env
SMS_ENABLED="true"
TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="your_auth_token_here"
TWILIO_PHONE_NUMBER="+57XXXXXXXXXX"
TWILIO_MESSAGING_SERVICE_SID="MGxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"  # Opcional
```

### Costos Estimados

| Concepto | Costo |
|----------|-------|
| Número de teléfono | $1.15 USD/mes |
| SMS enviado (Colombia) | $0.0120 USD |
| SMS recibido | $0.0075 USD |

**Ejemplo**: 1,000 SMS/mes = $1.15 + $12 = $13.15 USD/mes

### Créditos de Prueba

- Twilio te da **$15 USD** de crédito gratis
- Suficiente para ~1,250 SMS de prueba
- Limitación: Solo puedes enviar a números verificados manualmente

---

## 3. SendGrid Email

### ¿Para qué se usa?
- Emails de bienvenida
- Notificaciones por email
- Reportes semanales
- Reset de contraseña

### Pasos para Obtener Credenciales

#### Paso 1: Crear Cuenta en SendGrid

1. Ve a [sendgrid.com/free](https://sendgrid.com/free/)
2. Regístrate (Free tier: 100 emails/día gratis)
3. Completa verificación de email

#### Paso 2: Verificar Dominio (Recomendado) o Email

**Opción A: Verificar Dominio Completo** (Profesional)

1. Ve a Settings > Sender Authentication
2. Click "Verify a Domain"
3. Ingresa tu dominio: `armaredes.com`
4. Agrega los registros DNS proporcionados:
   - CNAME records para DKIM
   - TXT record para SPF
5. Espera verificación (5-30 min)

**Opción B: Verificar un Email Único** (Rápido para desarrollo)

1. Ve a Settings > Sender Authentication
2. Click "Verify a Single Sender"
3. Completa el formulario:
   - From Name: "ArmaRedes"
   - From Email: tu email verificado
4. Revisa tu email y verifica

#### Paso 3: Crear API Key

1. Ve a Settings > API Keys
2. Create API Key:
   - Name: "ArmaRedes Backend"
   - Permissions: "Full Access" (o "Mail Send" únicamente)
3. **Copia la API Key INMEDIATAMENTE** (solo se muestra una vez)
   - Formato: `SG.xxx...`

### Variables de Entorno

```env
EMAIL_ENABLED="true"
SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
SENDGRID_FROM_EMAIL="noreply@armaredes.com"  # Debe estar verificado
SENDGRID_FROM_NAME="ArmaRedes"
```

### Costos y Planes

| Plan | Emails/Mes | Costo |
|------|------------|-------|
| **Free** | 100/día (3,000/mes) | $0 |
| **Essentials** | 50,000 | $19.95/mes |
| **Pro** | 100,000 | $89.95/mes |

**Recomendación**: Empezar con Free, escalar según necesidad

### Dynamic Templates (Opcional)

Para emails con diseño profesional:

1. Ve a Email API > Dynamic Templates
2. Create Template
3. Diseña con el editor visual
4. Copia el Template ID: `d-xxxxxxxxxxxxxxxxxxxxx`
5. Agregar a .env:

```env
SENDGRID_TEMPLATE_WELCOME="d-xxxxxxxxxxxxxxxxxxxxxxx"
SENDGRID_TEMPLATE_ACTIVITY_APPROVED="d-yyyyyyyyyyyyyyyyyyyyyyy"
```

---

## 4. Firebase Cloud Messaging (Push Notifications)

### ¿Para qué se usa?
- Notificaciones push en navegador
- Notificaciones en app móvil (futuro)
- Alertas en tiempo real

### Pasos para Obtener Credenciales

#### Paso 1: Crear Proyecto en Firebase

1. Ve a [console.firebase.google.com](https://console.firebase.google.com/)
2. Click "Add project"
3. Nombre: "ArmaRedes"
4. Deshabilita Google Analytics (opcional)
5. Create project

#### Paso 2: Crear App Web

1. En Project Overview, click el ícono Web `</>`
2. Nickname: "ArmaRedes Web"
3. Setup Firebase Hosting: No (por ahora)
4. Copia la configuración:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "armaredes-xxx.firebaseapp.com",
  projectId: "armaredes-xxx",
  storageBucket: "armaredes-xxx.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123..."
};
```

#### Paso 3: Habilitar Cloud Messaging

1. En el menú, ve a **Build > Cloud Messaging**
2. Si te pide, habilita Cloud Messaging API
3. Ve a Cloud Messaging > Web Push certificates
4. Generate key pair
5. Copia el "Key pair" (token público)

#### Paso 4: Crear Service Account (para Backend)

1. Ve a Project Settings (⚙️) > Service Accounts
2. Click "Generate new private key"
3. Descarga el archivo JSON: `firebase-service-account.json`
4. **IMPORTANTE**: Este archivo contiene secretos, NO lo subas a Git

#### Paso 5: Extraer Credenciales del JSON

Del archivo descargado, extrae:

```json
{
  "project_id": "armaredes-xxx",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@armaredes-xxx.iam.gserviceaccount.com"
}
```

### Variables de Entorno

**Backend (.env)**:

```env
PUSH_ENABLED="true"
FIREBASE_PROJECT_ID="armaredes-xxx"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@armaredes-xxx.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIE...\\n-----END PRIVATE KEY-----\\n"
FIREBASE_SERVICE_ACCOUNT_PATH="./config/firebase-service-account.json"
```

**Frontend (Next.js config)**:

```env
NEXT_PUBLIC_FIREBASE_API_KEY="AIza..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="armaredes-xxx.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="armaredes-xxx"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="armaredes-xxx.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789012"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789012:web:abc123..."
NEXT_PUBLIC_FIREBASE_VAPID_KEY="BCd..."  # Key pair del paso 3
```

### Costos

**Firebase Cloud Messaging es GRATIS** ✅
- Notificaciones ilimitadas
- Sin cargo

### Nota sobre FIREBASE_PRIVATE_KEY

En archivo .env, debes escapar los saltos de línea:

```bash
# Incorrecto (saltos de línea reales):
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
MIIE...
-----END PRIVATE KEY-----"

# Correcto (con \\n):
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIE...\\n-----END PRIVATE KEY-----\\n"
```

---

## 5. Mapbox

### ¿Para qué se usa?
- Mapas interactivos de territorios
- Geolocalización de centros de votación
- Heatmaps de actividad
- Rutas de movilización

### Pasos para Obtener Credenciales

#### Paso 1: Crear Cuenta en Mapbox

1. Ve a [mapbox.com/signup](https://www.mapbox.com/signup/)
2. Regístrate con email
3. Completa el perfil

#### Paso 2: Obtener Access Token

1. Ve a [account.mapbox.com](https://account.mapbox.com/)
2. En "Access tokens", encontrarás un **Default public token**
3. Copia el token: `pk.eyJ1...`

#### Paso 3: (Opcional) Crear Token Específico

Para mejor seguridad:

1. Click "Create a token"
2. Name: "ArmaRedes Production"
3. Scopes:
   - ✅ `styles:read`
   - ✅ `fonts:read`
   - ✅ `datasets:read`
   - ✅ `vision:read` (para búsquedas)
4. URL restrictions (recomendado):
   - `https://armaredes.com/*`
   - `https://*.armaredes.com/*`
   - `http://localhost:*` (para desarrollo)

### Variables de Entorno

```env
# Backend
MAPBOX_ACCESS_TOKEN="pk.eyJ1IjoiYXJtYXJlZGVzIiwiYSI6ImNscTg..."

# Frontend
NEXT_PUBLIC_MAPBOX_TOKEN="pk.eyJ1IjoiYXJtYXJlZGVzIiwiYSI6ImNscTg..."
```

**Nota**: Puedes usar el mismo token en backend y frontend si es público (`pk.`). Los tokens secretos (`sk.`) solo en backend.

### Costos y Límites

| Plan | Cargas de Mapa/Mes | Costo |
|------|-------------------|-------|
| **Free** | 50,000 | $0 |
| **Pay-as-you-go** | 50,001+ | $0.50 por 1,000 adicionales |

**Ejemplo**: 100,000 cargas = $0 (primeras 50K) + $25 (siguientes 50K) = $25/mes

**Recomendación**: Free tier es suficiente para campañas pequeñas-medianas

---

## 6. Contabo Object Storage

### ¿Para qué se usa?
- Almacenar fotos de actividades
- Almacenar fotos de E-14
- Evidencias de incidencias
- Documentos adjuntos

### Pasos para Obtener Credenciales

#### Paso 1: Crear Cuenta en Contabo

1. Ve a [contabo.com](https://contabo.com/)
2. Sign up > Completa registro
3. Verifica email

#### Paso 2: Contratar Object Storage

1. En el panel, ve a "Object Storage"
2. Order new Object Storage:
   - Storage: 250 GB (mínimo)
   - Location: EU (Europa) - más cercano a Colombia
   - Precio: €2.99/mes (~$3.15 USD)
3. Completa el pago

#### Paso 3: Crear Bucket

1. Una vez provisionado, accede al panel de Object Storage
2. Create Bucket:
   - Name: `armaredes-prod` (único globalmente)
   - Region: `EU2` (Frankfurt)
   - Access: Private (no público)
3. Create

#### Paso 4: Obtener Access Keys

1. Ve a "Access Keys"
2. Generate New Key:
   - Name: "ArmaRedes Backend"
3. Copia:
   - **Access Key ID**: `ABC123...` (20 caracteres)
   - **Secret Access Key**: `xyz789...` (40 caracteres)
   - **IMPORTANTE**: Guárdalos inmediatamente, no se vuelven a mostrar

### Variables de Entorno

```env
S3_ENDPOINT="https://eu2.contabostorage.com"
S3_REGION="eu-central-1"  # Compatible con S3
S3_ACCESS_KEY_ID="ABC123..."
S3_SECRET_ACCESS_KEY="xyz789..."
S3_BUCKET_NAME="armaredes-prod"
```

### Costos

| Plan | Storage | Costo/Mes |
|------|---------|-----------|
| **250 GB** | 250 GB | €2.99 (~$3.15) |
| **500 GB** | 500 GB | €4.99 (~$5.25) |
| **1 TB** | 1 TB | €8.99 (~$9.50) |

**Sin cargos adicionales por transferencia** (gran ventaja vs AWS S3)

### Alternativa: AWS S3

Si prefieres AWS:

```env
S3_ENDPOINT=""  # Dejar vacío para AWS
S3_REGION="us-east-1"
S3_ACCESS_KEY_ID="AWS_ACCESS_KEY"
S3_SECRET_ACCESS_KEY="AWS_SECRET_KEY"
S3_BUCKET_NAME="armaredes-prod"
```

Costos AWS: ~$0.023/GB/mes + transferencia

---

## 7. Colombia Datos Abiertos API

### ¿Para qué se usa?
- Importar departamentos y municipios automáticamente
- Datos oficiales de DIVIPOLA
- Actualización de territorios

### Pasos para Obtener Credenciales

#### Paso 1: Crear Cuenta (Opcional)

1. Ve a [datos.gov.co](https://www.datos.gov.co/)
2. Sign up (opcional, pero recomendado)
3. Verifica email

#### Paso 2: Obtener App Token (Opcional)

1. Ve a tu perfil > API Keys
2. Create New Key:
   - Name: "ArmaRedes"
   - Description: "Acceso a datos territoriales"
3. Copia el token

### Variables de Entorno

```env
COLOMBIA_DATA_API_URL="https://www.datos.gov.co/resource/"
COLOMBIA_DATA_APP_TOKEN=""  # Opcional pero mejora rate limits
```

**Sin token**: 1,000 requests/día
**Con token**: 10,000 requests/día

### Costos

**GRATIS** ✅

---

## 8. Resumen de Costos

### Costos Mensuales Estimados

| Servicio | Plan Recomendado | Costo/Mes |
|----------|------------------|-----------|
| **WhatsApp** | Pay-as-you-go | $20 - $100 (según uso) |
| **Twilio SMS** | Pay-as-you-go | $10 - $50 (según uso) |
| **SendGrid** | Free o Essentials | $0 - $20 |
| **Firebase** | Free | $0 |
| **Mapbox** | Free | $0 |
| **Contabo Storage** | 250 GB | $3.15 |
| **Colombia API** | Free | $0 |
| **TOTAL** | | **$33 - $173/mes** |

### Costos de Infraestructura

| Servicio | Especificaciones | Costo/Mes |
|----------|------------------|-----------|
| **Contabo VPS** | 6 vCPU, 16GB RAM | $8.99 |
| **Dominio** | .com | $12/año ($1/mes) |
| **SSL** | Let's Encrypt | $0 |
| **TOTAL Infra** | | **~$10/mes** |

### Total General

**Mínimo**: $43/mes (servicios básicos + infra)
**Promedio**: $100/mes (uso moderado)
**Alto uso**: $183/mes (campaña grande)

### Estrategia de Ahorro

1. **Empezar con Free Tiers**:
   - SendGrid Free (100 emails/día)
   - Firebase gratis
   - Mapbox Free (50K cargas)
   - Total: $0 en estos servicios

2. **Usar WhatsApp como canal principal**:
   - Más barato que SMS
   - Mayor engagement en Colombia

3. **Escalar según necesidad**:
   - Empezar con plan básico
   - Upgradear cuando alcances límites

---

## 📋 Checklist de Configuración

Usa esta lista para verificar que tienes todo configurado:

### Servicios Críticos (Necesarios)

- [ ] **Base de Datos**: PostgreSQL (Neon o local)
- [ ] **JWT Secrets**: Generados aleatoriamente
- [ ] **Encryption Key**: 32 caracteres aleatorios

### Servicios de Mensajería (Al menos 1)

- [ ] **WhatsApp**: Configurado y verificado
- [ ] **SMS (Twilio)**: Número comprado y configurado
- [ ] **Email (SendGrid)**: API key y dominio verificado

### Servicios Opcionales

- [ ] **Push (Firebase)**: Service account configurado
- [ ] **Mapas (Mapbox)**: Token obtenido
- [ ] **Storage (Contabo)**: Bucket creado

### Verificación

- [ ] Todos los valores `CHANGE_THIS` reemplazados
- [ ] Archivos `.env` no subidos a Git
- [ ] Servicios probados con llamadas de prueba
- [ ] Documentación de credenciales en lugar seguro

---

## 🔒 Seguridad de Credenciales

### ✅ HACER

1. **Usar archivos .env**:
   ```bash
   # Agregar a .gitignore
   .env
   .env.local
   .env.production
   ```

2. **Usar variables de entorno en producción**:
   - No hardcodear credenciales
   - Usar secrets manager (Docker Secrets, Kubernetes Secrets, etc.)

3. **Rotar credenciales regularmente**:
   - Cada 90 días para API keys
   - Inmediatamente si hay sospecha de compromiso

4. **Usar diferentes credenciales por ambiente**:
   - Desarrollo: Credenciales de prueba
   - Production: Credenciales reales

### ❌ NO HACER

1. ❌ Subir archivos `.env` a Git
2. ❌ Compartir credenciales por email/WhatsApp sin encriptar
3. ❌ Usar las mismas credenciales en múltiples proyectos
4. ❌ Dar permisos "Full Access" cuando no es necesario

---

## 🆘 Solución de Problemas Comunes

### WhatsApp: "Invalid access token"

**Causa**: Token expirado o inválido
**Solución**: Generar un token permanente de System User

### Twilio: "From number not verified"

**Causa**: Usando cuenta trial con número no verificado
**Solución**: Verificar el número destino o upgradear a cuenta de pago

### SendGrid: "Sender not verified"

**Causa**: Email o dominio no verificado
**Solución**: Verificar dominio o usar Single Sender Verification

### Firebase: "Invalid private key"

**Causa**: Saltos de línea mal escapados en .env
**Solución**: Reemplazar `\n` con `\\n` en la clave privada

### Mapbox: "401 Unauthorized"

**Causa**: Token inválido o URL restrictions
**Solución**: Verificar que el token sea público (`pk.`) y URL permitida

---

## 📞 Soporte

Si tienes problemas con algún servicio:

1. Revisa la documentación oficial del proveedor
2. Verifica que las credenciales estén correctas
3. Prueba con herramientas como Postman/cURL
4. Contacta el soporte del proveedor

**Soporte ArmaRedes**:
- Email: mr.elkin@hotmail.com
- WhatsApp: +57 312 413 2002

---

**Fecha**: Enero 2026
**Versión**: 1.0
