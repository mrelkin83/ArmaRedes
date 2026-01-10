# ✅ Checklist - Activación de Servicios

**Sigue este checklist paso a paso para activar los servicios de ArmaRedes**

---

## 🎯 Servicios Gratuitos (Recomendado empezar aquí)

### 📧 SendGrid (Emails) - 5 minutos

- [ ] **1. Crear cuenta**
  - Ir a: https://signup.sendgrid.com/
  - Registrarse y verificar email

- [ ] **2. Obtener API Key**
  - Login → Settings → API Keys
  - Create API Key → Full Access
  - ✏️ Copiar key: `SG.________________________`

- [ ] **3. Verificar remitente**
  - Settings → Sender Authentication
  - Verify a Single Sender
  - Verificar email recibido

- [ ] **4. Configurar en .env**
  ```env
  EMAIL_ENABLED="true"
  SENDGRID_API_KEY="SG.________________________"
  SENDGRID_FROM_EMAIL="tu-email@example.com"
  ```

- [ ] **5. Probar**
  ```bash
  cd scripts && node test-sendgrid.js
  ```

---

### 🗺️ Mapbox (Mapas) - 5 minutos

- [ ] **1. Crear cuenta**
  - Ir a: https://account.mapbox.com/auth/signup/
  - Registrarse con email o GitHub

- [ ] **2. Obtener token**
  - Copiar "Default public token"
  - ✏️ Token: `pk.________________________`

- [ ] **3. Configurar en .env**
  ```env
  MAPBOX_ACCESS_TOKEN="pk.________________________"
  NEXT_PUBLIC_MAPBOX_TOKEN="pk.________________________"
  ```

- [ ] **4. Verificar**
  - Iniciar app y ver que los mapas cargan

---

### 🔔 Firebase (Push Notifications) - 15 minutos

- [ ] **1. Crear proyecto**
  - Ir a: https://console.firebase.google.com/
  - Add project → Nombre: "ArmaRedes"

- [ ] **2. Descargar Service Account**
  - Settings (⚙️) → Project settings
  - Service accounts → Generate new private key
  - Descargar JSON

- [ ] **3. Guardar archivo**
  - Guardar como: `apps/backend/config/firebase-service-account.json`

- [ ] **4. Configurar en .env**
  ```env
  PUSH_ENABLED="true"
  FIREBASE_SERVICE_ACCOUNT_PATH="./config/firebase-service-account.json"
  ```

- [ ] **5. Verificar**
  ```bash
  cd scripts && node test-all-services.js
  ```

---

## ⚡ Verificación Final

- [ ] **Copiar variables a .env**
  ```bash
  # Si usaste .env.development
  cp .env.development .env
  ```

- [ ] **Reiniciar servicios**
  ```bash
  # Terminal 1 - Backend
  cd apps/backend && npm run dev

  # Terminal 2 - Frontend
  cd apps/web && npm run dev
  ```

- [ ] **Probar en la aplicación**
  - Abrir: http://localhost:3000
  - Login: admin@armaredes.com / Admin123!
  - Crear una actividad → Deberías recibir email
  - Ver mapa de territorios → Debería cargar

---

## 🎉 ¡Listo!

Si completaste los 3 servicios gratuitos:

✅ **100 emails/día** con SendGrid
✅ **50,000 cargas de mapas/mes** con Mapbox
✅ **Push notifications ilimitadas** con Firebase

**Costo total: $0**

---

## 📞 ¿Necesitas ayuda?

- 📖 Guía detallada: `CONFIGURACION-SERVICIOS-RAPIDA.md`
- 🔧 Script interactivo: `node scripts/setup-services.js`
- 📧 Soporte: mr.elkin@hotmail.com
- 📱 WhatsApp: +57 312 413 2002

---

## 🚀 Servicios Opcionales (Más adelante)

Estos NO son necesarios para empezar:

### WhatsApp Business API
- **Uso**: Invitaciones por WhatsApp
- **Costo**: Gratis en modo prueba (5 números)
- **Producción**: ~$20-100/mes
- **Guía**: Ver sección WhatsApp en `GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md`

### Twilio SMS
- **Uso**: Mensajes de emergencia
- **Costo**: $1.15/mes + $0.0075/SMS
- **Guía**: Ver sección Twilio en `GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md`

### Contabo Storage
- **Uso**: Almacenar fotos/archivos
- **Costo**: €2.99/mes (250GB)
- **Alternativa**: Usar almacenamiento local (gratis)
- **Guía**: Ver sección Contabo en `GUIA-ACTIVACION-SERVICIOS-PASO-A-PASO.md`

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
