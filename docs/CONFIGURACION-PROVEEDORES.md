# Configuración de Proveedores Externos - ArmaRedes

**Fecha**: 20 de Diciembre, 2025
**Versión**: 1.0.0

Este documento guía la configuración de todos los proveedores externos necesarios para el módulo de mensajería de ArmaRedes.

---

## 📋 Resumen de Proveedores

| Proveedor | Servicio | Costo Estimado | Documentación |
|-----------|----------|----------------|---------------|
| **Meta** | WhatsApp Business API | $25/mes (5K msgs) | [Meta for Developers](https://developers.facebook.com/docs/whatsapp) |
| **Twilio** | SMS | $10/mes (1K msgs) | [Twilio Docs](https://www.twilio.com/docs) |
| **SendGrid** | Email | $19.95/mes (50K emails) | [SendGrid Docs](https://docs.sendgrid.com/) |
| **Firebase** | Push Notifications | Gratis | [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging) |
| **Mapbox** | Mapas y Geolocalización | Gratis (50K vistas) | [Mapbox Docs](https://docs.mapbox.com/) |

---

## 1️⃣ WhatsApp Business API (Meta)

### Requisitos
- Cuenta de Meta for Developers
- Número de teléfono verificado
- Aplicación de Meta creada
- WhatsApp Business Account

### Pasos de Configuración

#### 1. Crear cuenta en Meta for Developers
1. Ve a https://developers.facebook.com/
2. Crea una cuenta o inicia sesión
3. Ve a "My Apps" → "Create App"
4. Selecciona "Business" como tipo de app

#### 2. Configurar WhatsApp Business
1. En tu app, busca "WhatsApp" en los productos
2. Haz clic en "Set Up"
3. Crea o selecciona un WhatsApp Business Account
4. Agrega un número de teléfono

#### 3. Obtener credenciales
```bash
# En "WhatsApp" → "Getting Started":
# 1. Phone Number ID (número de 15 dígitos)
# 2. WhatsApp Business Account ID
# 3. Access Token temporal

# Para Access Token permanente:
# 1. Ve a "WhatsApp" → "Configuration"
# 2. Genera un System User Access Token
# 3. Asigna permisos: whatsapp_business_messaging
```

#### 4. Configurar webhooks
```bash
# URL del webhook:
https://tu-dominio.com/api/webhooks/whatsapp

# Verify Token: (genera uno aleatorio)
tu_token_secreto_aleatorio_123

# Eventos a suscribir:
- messages
- message_status
```

#### 5. Variables de entorno
```env
# .env
WHATSAPP_ENABLED=true
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
WHATSAPP_ACCESS_TOKEN=tu_access_token_permanente
WHATSAPP_PHONE_NUMBER_ID=tu_phone_number_id
WHATSAPP_VERIFY_TOKEN=tu_token_secreto_aleatorio_123
```

### Crear Templates de WhatsApp

Los mensajes de WhatsApp deben usar templates aprobados por Meta:

```bash
# 1. Ve a WhatsApp Manager
# 2. Templates → Create Template
# 3. Categorías sugeridas:
```

**Template 1: Bienvenida**
```
Name: welcome_message
Category: TRANSACTIONAL
Language: es

Hola {{1}}, bienvenido a {{2}}!

Tu cuenta ha sido activada exitosamente. Ahora puedes comenzar a registrar actividades y ganar puntos.
```

**Template 2: Recordatorio de Evento**
```
Name: event_reminder
Category: UTILITY
Language: es

🎯 Recordatorio de Evento

{{1}}, te recordamos el evento "{{2}}" que comienza en {{3}}.

📍 Ubicación: {{4}}
🕐 Hora: {{5}}

¡Te esperamos!
```

**Template 3: Actividad Aprobada**
```
Name: activity_approved
Category: UTILITY
Language: es

✅ Actividad Aprobada

{{1}}, tu actividad "{{2}}" ha sido aprobada.

Has ganado {{3}} puntos.
Puntos totales: {{4}}
```

### Testing
```bash
# Probar envío:
curl -X POST https://graph.facebook.com/v18.0/PHONE_NUMBER_ID/messages \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "messaging_product": "whatsapp",
    "to": "573001234567",
    "type": "template",
    "template": {
      "name": "welcome_message",
      "language": { "code": "es" },
      "components": [
        {
          "type": "body",
          "parameters": [
            { "type": "text", "text": "Juan" },
            { "type": "text", "text": "ArmaRedes" }
          ]
        }
      ]
    }
  }'
```

---

## 2️⃣ Twilio SMS

### Requisitos
- Cuenta de Twilio
- Número de teléfono Twilio verificado
- Créditos en la cuenta

### Pasos de Configuración

#### 1. Crear cuenta en Twilio
1. Ve a https://www.twilio.com/
2. Regístrate (recibes $15 USD gratis para testing)
3. Verifica tu email y número de teléfono

#### 2. Obtener credenciales
```bash
# 1. Ve a Console → Account Info
# 2. Copia:
#    - Account SID
#    - Auth Token
```

#### 3. Obtener número de teléfono
```bash
# Opción A: Usar número de prueba (solo para testing)
# - Ve a Console → Phone Numbers
# - Copia el número de prueba

# Opción B: Comprar número (producción)
# - Ve a Phone Numbers → Buy a Number
# - Selecciona país (Colombia) y tipo (SMS)
# - Compra número (~$1/mes)
```

#### 4. Variables de entorno
```env
# .env
SMS_ENABLED=true
TWILIO_ACCOUNT_SID=tu_account_sid
TWILIO_AUTH_TOKEN=tu_auth_token
TWILIO_PHONE_NUMBER=+1234567890  # Tu número Twilio
```

### Testing
```bash
# Probar envío:
curl -X POST https://api.twilio.com/2010-04-01/Accounts/ACCOUNT_SID/Messages.json \
  -u "ACCOUNT_SID:AUTH_TOKEN" \
  -d "From=+1234567890" \
  -d "To=+573001234567" \
  -d "Body=Hola desde ArmaRedes!"
```

### Consideraciones para Colombia
```typescript
// El servicio formatea automáticamente números colombianos:
// 3001234567 → +573001234567
```

---

## 3️⃣ SendGrid Email

### Requisitos
- Cuenta de SendGrid
- Dominio verificado (opcional pero recomendado)
- API Key

### Pasos de Configuración

#### 1. Crear cuenta en SendGrid
1. Ve a https://sendgrid.com/
2. Regístrate (plan gratuito: 100 emails/día)
3. Verifica tu email

#### 2. Crear API Key
```bash
# 1. Ve a Settings → API Keys
# 2. Create API Key
# 3. Name: "ArmaRedes Production"
# 4. Permissions: Full Access (o Mail Send específicamente)
# 5. Copia la API Key (solo se muestra una vez)
```

#### 3. Verificar remitente
```bash
# Opción A: Single Sender Verification (desarrollo)
# 1. Settings → Sender Authentication
# 2. Single Sender Verification
# 3. Agrega email: noreply@armaredes.com
# 4. Verifica el email que recibes

# Opción B: Domain Authentication (producción)
# 1. Settings → Sender Authentication
# 2. Domain Authentication
# 3. Sigue los pasos para agregar registros DNS
```

#### 4. Variables de entorno
```env
# .env
EMAIL_ENABLED=true
SENDGRID_API_KEY=tu_sendgrid_api_key
SENDGRID_FROM_EMAIL=noreply@armaredes.com
SENDGRID_FROM_NAME=ArmaRedes
```

### Crear Dynamic Templates

SendGrid permite templates HTML con variables dinámicas:

#### Template 1: Bienvenida
```bash
# 1. Ve a Email API → Dynamic Templates
# 2. Create a Dynamic Template
# 3. Name: "Welcome Email"
# 4. Add Version → Design Editor
```

**HTML del template:**
```html
<!DOCTYPE html>
<html>
<head>
  <style>
    .container { max-width: 600px; margin: 0 auto; font-family: Arial; }
    .header { background: #3b82f6; color: white; padding: 20px; }
    .content { padding: 20px; }
    .button { background: #10b981; color: white; padding: 10px 20px;
              text-decoration: none; border-radius: 5px; display: inline-block; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>¡Bienvenido a {{campaignName}}!</h1>
    </div>
    <div class="content">
      <p>Hola {{userName}},</p>
      <p>Tu cuenta ha sido activada exitosamente. Ahora puedes comenzar a:</p>
      <ul>
        <li>Registrar actividades</li>
        <li>Ganar puntos</li>
        <li>Subir de rango</li>
        <li>Ganar insignias</li>
      </ul>
      <a href="{{loginUrl}}" class="button">Iniciar Sesión</a>
    </div>
  </div>
</body>
</html>
```

**Test Data (JSON):**
```json
{
  "campaignName": "Campaña 2025",
  "userName": "Juan Pérez",
  "loginUrl": "https://app.armaredes.com/login"
}
```

#### Template 2: Recordatorio de Evento
```html
<!-- Similar estructura, variables: -->
{{eventTitle}}
{{eventDate}}
{{eventLocation}}
{{eventUrl}}
```

#### Template 3: Actividad Aprobada
```html
<!-- Variables: -->
{{activityTitle}}
{{pointsEarned}}
{{totalPoints}}
{{currentRank}}
```

### Obtener Template IDs
```bash
# Después de crear templates:
# 1. Ve a Email API → Dynamic Templates
# 2. Copia el "Template ID" de cada template
# 3. Úsalos en el código:

SENDGRID_TEMPLATE_WELCOME=d-xxxxxxxxxxxxx
SENDGRID_TEMPLATE_EVENT_REMINDER=d-yyyyyyyyyyy
SENDGRID_TEMPLATE_ACTIVITY_APPROVED=d-zzzzzzzzzzz
```

### Testing
```bash
# Probar envío:
curl -X POST https://api.sendgrid.com/v3/mail/send \
  -H "Authorization: Bearer $SENDGRID_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "personalizations": [{
      "to": [{"email": "test@example.com"}],
      "dynamic_template_data": {
        "campaignName": "Campaña Demo",
        "userName": "Juan",
        "loginUrl": "https://app.armaredes.com"
      }
    }],
    "from": {"email": "noreply@armaredes.com"},
    "template_id": "d-xxxxxxxxxxxxx"
  }'
```

---

## 4️⃣ Firebase Cloud Messaging (Push Notifications)

### Requisitos
- Cuenta de Google/Firebase
- Proyecto de Firebase creado

### Pasos de Configuración

#### 1. Crear proyecto en Firebase
1. Ve a https://console.firebase.google.com/
2. "Add project"
3. Nombre: "ArmaRedes"
4. Desactiva Google Analytics (opcional)

#### 2. Configurar Cloud Messaging
```bash
# 1. En tu proyecto → Project Settings
# 2. Service accounts → Generate new private key
# 3. Descarga el archivo JSON (firebase-adminsdk-xxx.json)
```

#### 3. Configurar aplicaciones

**Para Web (PWA):**
```bash
# 1. Project Settings → General → Your apps
# 2. Add app → Web
# 3. Nickname: "ArmaRedes Web"
# 4. Register app
# 5. Copia la configuración
```

**Para Android:**
```bash
# 1. Add app → Android
# 2. Android package name: com.armaredes.app
# 3. Download google-services.json
```

**Para iOS:**
```bash
# 1. Add app → iOS
# 2. iOS bundle ID: com.armaredes.app
# 3. Download GoogleService-Info.plist
# 4. Upload APNs certificate
```

#### 4. Variables de entorno
```env
# .env
PUSH_ENABLED=true

# Opción A: Usar archivo de credenciales
FIREBASE_CREDENTIALS_PATH=./config/firebase-adminsdk.json

# Opción B: Usar variables individuales
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@tu-project.iam.gserviceaccount.com
```

**Formato del archivo firebase-adminsdk.json:**
```json
{
  "type": "service_account",
  "project_id": "armaredes-xxxxx",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxx@armaredes-xxxxx.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "..."
}
```

### Configurar Frontend (Web)

**1. Crear firebase-messaging-sw.js en public/:**
```javascript
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "tu-api-key",
  authDomain: "tu-project.firebaseapp.com",
  projectId: "tu-project-id",
  storageBucket: "tu-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:xxxxx"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icon-192x192.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
```

**2. Solicitar permiso en el cliente:**
```typescript
// En el frontend
import { getMessaging, getToken } from 'firebase/messaging';

async function requestNotificationPermission() {
  const messaging = getMessaging();
  const permission = await Notification.requestPermission();

  if (permission === 'granted') {
    const token = await getToken(messaging, {
      vapidKey: 'tu-vapid-key'
    });

    // Enviar token al backend
    await fetch('/api/devices/register', {
      method: 'POST',
      body: JSON.stringify({
        deviceToken: token,
        platform: 'WEB'
      })
    });
  }
}
```

### Testing
```bash
# Probar envío desde backend:
npm run dev

# En otro terminal:
curl -X POST http://localhost:3000/api/messaging/test-push \
  -H "Content-Type: application/json" \
  -d '{
    "deviceToken": "tu-device-token",
    "title": "Prueba",
    "body": "Mensaje de prueba"
  }'
```

---

## 5️⃣ Mapbox (Mapas y Geolocalización)

### Requisitos
- Cuenta de Mapbox
- Access Token

### Pasos de Configuración

#### 1. Crear cuenta en Mapbox
1. Ve a https://www.mapbox.com/
2. Regístrate (gratis hasta 50K vistas/mes)
3. Verifica tu email

#### 2. Obtener Access Token
```bash
# 1. Ve a Account → Access Tokens
# 2. Copia el "Default public token"
# 3. (Opcional) Crea un nuevo token con permisos específicos
```

#### 3. Variables de entorno
```env
# .env
MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoiYXJtYXJlZGVzIiwiYSI6ImNscXh4eHh4eHh4In0.xxxxxxxxxxxxxx

# Frontend (.env.local)
NEXT_PUBLIC_MAPBOX_TOKEN=pk.eyJ1IjoiYXJtYXJlZGVzIiwiYSI6ImNscXh4eHh4eHh4In0.xxxxxxxxxxxxxx
```

### Uso en el Frontend
```typescript
// Mapa en React
import Map from 'react-map-gl';

function MapComponent() {
  return (
    <Map
      mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
      initialViewState={{
        longitude: -74.0721,
        latitude: 4.7110,
        zoom: 12
      }}
      style={{width: '100%', height: 400}}
      mapStyle="mapbox://styles/mapbox/streets-v11"
    />
  );
}
```

---

## ✅ Checklist de Configuración

### Antes de Producción
- [ ] WhatsApp Business API configurado
- [ ] Templates de WhatsApp aprobados por Meta
- [ ] Twilio SMS configurado y probado
- [ ] SendGrid configurado con dominio verificado
- [ ] Templates de email creados en SendGrid
- [ ] Firebase Cloud Messaging configurado
- [ ] Service Worker de PWA configurado
- [ ] Mapbox Access Token configurado
- [ ] Todas las variables de entorno en producción
- [ ] Webhooks configurados y verificados
- [ ] Límites de rate configurados
- [ ] Monitoreo de costos activado

### Testing en Desarrollo
- [ ] Probar envío de WhatsApp
- [ ] Probar envío de SMS
- [ ] Probar envío de Email
- [ ] Probar Push Notifications
- [ ] Probar mapas y geolocalización
- [ ] Verificar preferencias de usuario
- [ ] Probar quiet hours
- [ ] Verificar logs de envío

---

## 💰 Costos Mensuales Estimados

### Plan Inicial (Campaña Pequeña)
- WhatsApp: $0 (1,000 conversaciones gratis/mes)
- Twilio SMS: $10 (1,000 mensajes)
- SendGrid: $0 (100 emails/día = 3,000/mes)
- Firebase: $0 (gratis)
- Mapbox: $0 (50K vistas/mes gratis)
- **Total: $10/mes**

### Plan Mediano
- WhatsApp: $25 (5,000 mensajes)
- Twilio SMS: $10 (1,000 mensajes)
- SendGrid: $19.95 (50K emails/mes)
- Firebase: $0
- Mapbox: $0
- **Total: $54.95/mes**

### Plan Grande
- WhatsApp: $100 (20K mensajes)
- Twilio SMS: $50 (5K mensajes)
- SendGrid: $89.95 (1.5M emails/mes)
- Firebase: $0
- Mapbox: $5 (100K vistas/mes)
- **Total: $244.95/mes**

---

## 🔒 Seguridad

### Mejores Prácticas
1. **No commits de credenciales**: Usar .env y .gitignore
2. **Rotación de tokens**: Cambiar access tokens periódicamente
3. **Límites de rate**: Configurar rate limiting en backend
4. **Validación de webhooks**: Verificar signatures de webhooks
5. **HTTPS obligatorio**: Todos los webhooks deben usar HTTPS
6. **Monitoreo**: Alertas por uso anormal

### Almacenamiento de Credenciales
```bash
# Producción (recomendado):
# - AWS Secrets Manager
# - Google Cloud Secret Manager
# - HashiCorp Vault

# Desarrollo:
# - .env local (nunca commit)
# - Variables de entorno del sistema
```

---

## 📞 Soporte

### Enlaces Útiles
- [Meta for Developers](https://developers.facebook.com/)
- [Twilio Console](https://www.twilio.com/console)
- [SendGrid Dashboard](https://app.sendgrid.com/)
- [Firebase Console](https://console.firebase.google.com/)
- [Mapbox Account](https://account.mapbox.com/)

### Contacto
Para problemas de configuración:
- **Desarrollador**: equipo@armaredes.com
- **Documentación**: /docs

---

**Estado**: ⏳ **Pendiente de Configuración**
**Última actualización**: 20 de Diciembre, 2025
