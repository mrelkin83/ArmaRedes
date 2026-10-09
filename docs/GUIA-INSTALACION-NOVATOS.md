# 📖 ArmaRedes - Guía de Instalación para Novatos

**¡Bienvenido a ArmaRedes!** Esta guía te ayudará a instalar y configurar ArmaRedes **incluso si nunca has programado antes**. Sigue los pasos cuidadosamente y tendrás ArmaRedes funcionando en minutos.

---

## 📋 Tabla de Contenidos

1. [¿Qué necesito antes de empezar?](#-qué-necesito-antes-de-empezar)
2. [Instalación Paso a Paso - Windows](#-instalación-paso-a-paso---windows)
3. [Instalación Paso a Paso - Mac](#-instalación-paso-a-paso---mac)
4. [Instalación Paso a Paso - Linux](#-instalación-paso-a-paso---linux)
5. [Verificar que Todo Funcione](#-verificar-que-todo-funcione)
6. [Problemas Comunes y Soluciones](#-problemas-comunes-y-soluciones)
7. [Próximos Pasos](#-próximos-pasos)

---

## 🎯 ¿Qué necesito antes de empezar?

### Requisitos de tu Computadora

✅ **Windows 10/11**, **macOS 10.15+**, o **Linux** (Ubuntu, Debian, etc.)
✅ **8 GB de RAM mínimo** (16 GB recomendado)
✅ **10 GB de espacio en disco**
✅ **Conexión a Internet**

### ¿Qué vamos a instalar?

No te preocupes, el instalador automático hace casi todo por ti. Pero es bueno saber qué se instalará:

1. **Node.js v20** - El "motor" que ejecuta ArmaRedes
2. **pnpm** - Herramienta para gestionar las dependencias
3. **Docker** (opcional) - Para ejecutar la base de datos fácilmente
4. **ArmaRedes** - ¡Tu sistema de movilización política!

---

## 🪟 Instalación Paso a Paso - Windows

### Opción 1: Instalación Automática (RECOMENDADO)

Esta es la forma más fácil. El instalador hace todo por ti.

#### Paso 1: Descargar ArmaRedes

1. Abre tu navegador (Chrome, Firefox, Edge, etc.)
2. Ve a la página de ArmaRedes en GitHub o donde te compartieron el código
3. Haz clic en el botón verde **"Code"** → **"Download ZIP"**
4. Guarda el archivo en tu carpeta de Descargas
5. Haz clic derecho en el archivo ZIP → **"Extraer todo..."**
6. Elige dónde extraer (por ejemplo: `C:\ArmaRedes`)

#### Paso 2: Ejecutar el Instalador Automático

1. Abre la carpeta donde extrajiste ArmaRedes (ej: `C:\ArmaRedes`)
2. Busca el archivo **`install.bat`**
3. **Haz doble clic** en `install.bat`
4. Si Windows te pregunta "¿Deseas permitir que esta aplicación realice cambios?", haz clic en **"Sí"**

#### Paso 3: Seguir las Instrucciones en Pantalla

El instalador te hará preguntas. Aquí te explico qué responder:

**Pregunta:** `¿Deseas continuar con la instalación? (S/N):`
**Responde:** `S` y presiona Enter

**Si Node.js no está instalado:**
- El instalador te llevará a la página de descarga
- Descarga la versión **"20.x.x LTS"** para Windows
- Ejecuta el instalador de Node.js
- Acepta todos los valores predeterminados
- Reinicia tu computadora
- Vuelve a ejecutar `install.bat`

**Si Docker no está instalado:**
**Pregunta:** `Docker no está instalado. ¿Deseas instalarlo? (S/N):`
**Responde:** `S` si quieres la instalación completa (RECOMENDADO)
**O responde:** `N` si prefieres configurar la base de datos manualmente después

**Pregunta:** `pnpm no está instalado. ¿Deseas instalarlo ahora? (S/N):`
**Responde:** `S` y presiona Enter

**Pregunta:** `¿Deseas configurar las variables de entorno ahora? (S/N):`
**Responde:** `S` y presiona Enter

Luego te preguntará:
- **Password de base de datos:** Solo presiona Enter para usar el predeterminado
- **Password de Redis:** Solo presiona Enter para usar el predeterminado

**Pregunta:** `¿Deseas levantar PostgreSQL y Redis con Docker? (S/N):`
**Responde:** `S` si instalaste Docker

**Pregunta:** `¿Deseas ejecutar las migraciones de la base de datos? (S/N):`
**Responde:** `S` y presiona Enter

**Pregunta:** `¿Deseas cargar datos de prueba? (S/N):`
**Responde:** `S` (Esto carga usuarios y datos de ejemplo para que pruebes el sistema)

**Pregunta:** `¿Deseas compilar el proyecto ahora? (S/N):`
**Responde:** `S` (Esto puede tomar 5-10 minutos)

#### Paso 4: ¡Listo!

Si todo salió bien, verás un mensaje:

```
╔════════════════════════════════════════════════════════╗
║          ✅ INSTALACIÓN COMPLETADA ✅                  ║
╚════════════════════════════════════════════════════════╝
```

---

### Opción 2: Instalación Manual

Si prefieres instalar cada cosa manualmente:

#### Paso 1: Instalar Node.js

1. Ve a [https://nodejs.org](https://nodejs.org)
2. Descarga **"20.x.x LTS"**
3. Ejecuta el instalador
4. Acepta los valores predeterminados
5. Reinicia tu computadora

#### Paso 2: Verificar Node.js

1. Abre **"Símbolo del sistema"** o **"PowerShell"**
   - Presiona `Win + R`
   - Escribe `cmd` y presiona Enter
2. Escribe: `node -v` y presiona Enter
3. Deberías ver algo como `v20.10.0`

#### Paso 3: Instalar pnpm

En la ventana de comandos, escribe:

```cmd
npm install -g pnpm
```

Presiona Enter y espera a que termine.

#### Paso 4: Instalar Docker (Opcional pero Recomendado)

1. Ve a [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. Descarga **Docker Desktop para Windows**
3. Ejecuta el instalador
4. Reinicia tu computadora cuando termine

#### Paso 5: Descargar y Configurar ArmaRedes

1. Descarga ArmaRedes (como en la Opción 1, Paso 1)
2. Abre **Símbolo del sistema**
3. Navega a la carpeta de ArmaRedes:
   ```cmd
   cd C:\ArmaRedes
   ```
4. Copia el archivo de configuración:
   ```cmd
   copy .env.example .env
   ```
5. Instala las dependencias:
   ```cmd
   pnpm install
   ```
   (Esto puede tomar 10-15 minutos)

#### Paso 6: Iniciar la Base de Datos (si tienes Docker)

```cmd
cd infrastructure\docker
docker-compose up -d postgres redis
cd ..\..
```

#### Paso 7: Configurar la Base de Datos

```cmd
cd apps\backend
npx prisma migrate deploy
npx prisma db seed
cd ..\..
```

#### Paso 8: Compilar el Proyecto

```cmd
cd apps\backend
npm run build
cd ..\..

cd apps\web
npm run build
cd ..\..
```

---

## 🍎 Instalación Paso a Paso - Mac

### Opción 1: Instalación Automática (RECOMENDADO)

#### Paso 1: Descargar ArmaRedes

1. Descarga ArmaRedes desde GitHub
2. Descomprime el archivo ZIP
3. Mueve la carpeta a donde quieras (ej: `/Users/tunombre/ArmaRedes`)

#### Paso 2: Abrir Terminal

1. Presiona `Cmd + Espacio`
2. Escribe `Terminal` y presiona Enter

#### Paso 3: Navegar a la Carpeta

```bash
cd ~/ArmaRedes
```
(Ajusta la ruta según donde pusiste ArmaRedes)

#### Paso 4: Dar Permisos al Instalador

```bash
chmod +x install.sh
```

#### Paso 5: Ejecutar el Instalador

```bash
bash install.sh
```

#### Paso 6: Seguir las Instrucciones

El instalador te guiará paso a paso. Responde:
- `S` para instalar Node.js (si no lo tienes)
- `S` para instalar Docker (si no lo tienes)
- `S` para instalar pnpm
- `S` para configurar variables de entorno
- `S` para levantar la base de datos
- `S` para ejecutar migraciones
- `S` para cargar datos de prueba
- `S` para compilar el proyecto

---

### Opción 2: Instalación Manual en Mac

#### Paso 1: Instalar Homebrew (si no lo tienes)

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

#### Paso 2: Instalar Node.js

```bash
brew install node@20
```

#### Paso 3: Instalar pnpm

```bash
npm install -g pnpm
```

#### Paso 4: Instalar Docker Desktop

1. Ve a [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. Descarga Docker Desktop para Mac
3. Abre el archivo `.dmg` y arrastra Docker a Aplicaciones
4. Abre Docker desde Aplicaciones

#### Paso 5: Configurar ArmaRedes

```bash
cd ~/ArmaRedes
cp .env.example .env
pnpm install
```

#### Paso 6: Iniciar Base de Datos

```bash
cd infrastructure/docker
docker-compose up -d postgres redis
cd ../..
```

#### Paso 7: Migraciones

```bash
cd apps/backend
npx prisma migrate deploy
npx prisma db seed
cd ../..
```

#### Paso 8: Compilar

```bash
cd apps/backend
npm run build
cd ../..

cd apps/web
npm run build
cd ../..
```

---

## 🐧 Instalación Paso a Paso - Linux

### Instalación Automática

#### Paso 1: Descargar ArmaRedes

```bash
cd ~
# Si tienes git:
git clone <url-del-repositorio> ArmaRedes

# O descarga el ZIP y extráelo
```

#### Paso 2: Dar Permisos

```bash
cd ~/ArmaRedes
chmod +x install.sh
```

#### Paso 3: Ejecutar Instalador

```bash
bash install.sh
```

Sigue las instrucciones en pantalla.

---

### Instalación Manual en Linux (Ubuntu/Debian)

#### Paso 1: Actualizar Sistema

```bash
sudo apt update
sudo apt upgrade -y
```

#### Paso 2: Instalar Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

#### Paso 3: Instalar pnpm

```bash
npm install -g pnpm
```

#### Paso 4: Instalar Docker

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

**Importante:** Cierra sesión y vuelve a iniciarla para que los cambios de Docker tengan efecto.

#### Paso 5: Configurar ArmaRedes

```bash
cd ~/ArmaRedes
cp .env.example .env
pnpm install
```

#### Paso 6: Base de Datos

```bash
cd infrastructure/docker
docker-compose up -d postgres redis
cd ../..
```

#### Paso 7: Migraciones

```bash
cd apps/backend
npx prisma migrate deploy
npx prisma db seed
cd ../..
```

#### Paso 8: Compilar

```bash
cd apps/backend
npm run build
cd ../..

cd apps/web
npm run build
cd ../..
```

---

## ✅ Verificar que Todo Funcione

### Paso 1: Iniciar ArmaRedes

Abre tu terminal o símbolo del sistema en la carpeta de ArmaRedes y escribe:

```bash
pnpm dev
```

Verás algo como:

```
✓ Backend listening on http://localhost:3001
✓ Frontend ready on http://localhost:3000
```

### Paso 2: Abrir en el Navegador

1. Abre tu navegador favorito
2. Ve a: **http://localhost:3000**

Deberías ver la pantalla de login de ArmaRedes.

### Paso 3: Iniciar Sesión con Usuario de Prueba

Usa estas credenciales para probar:

- **Email:** `admin@campaign-demo.com`
- **Contraseña:** `Admin123!`

### Paso 4: Explorar el Sistema

¡Felicidades! Ya puedes navegar por ArmaRedes:

- 📊 **Dashboard:** Página principal con estadísticas
- 👥 **Usuarios:** Gestión de usuarios
- 🌳 **Mi Red:** Árbol genealógico de tu red
- 📍 **Territorios:** Mapa de territorios
- ⚡ **Actividades:** Registro de actividades
- 🗳️ **Electoral:** Sistema electoral completo
- 🎮 **Gamificación:** Puntos, niveles y logros

---

## 🔧 Problemas Comunes y Soluciones

### Problema 1: "No se reconoce node como comando"

**Solución:**
1. Reinicia tu computadora
2. Si el problema persiste, reinstala Node.js desde [nodejs.org](https://nodejs.org)

---

### Problema 2: "Puerto 3000 ya está en uso"

**Solución:**

**En Windows:**
```cmd
netstat -ano | findstr :3000
taskkill /PID <numero-del-pid> /F
```

**En Mac/Linux:**
```bash
lsof -ti:3000 | xargs kill -9
```

---

### Problema 3: "Error al conectar con la base de datos"

**Solución:**
1. Verifica que Docker esté corriendo:
   ```bash
   docker ps
   ```
2. Si no ves PostgreSQL, reinícialo:
   ```bash
   cd infrastructure/docker
   docker-compose down
   docker-compose up -d postgres redis
   ```

---

### Problema 4: "pnpm install falla"

**Solución:**
1. Borra la carpeta `node_modules`:
   ```bash
   rm -rf node_modules
   # En Windows usa: rmdir /s node_modules
   ```
2. Borra el archivo de lock:
   ```bash
   rm pnpm-lock.yaml
   ```
3. Vuelve a intentar:
   ```bash
   pnpm install
   ```

---

### Problema 5: "No puedo acceder a http://localhost:3000"

**Verifica:**
1. ¿Está corriendo el proyecto?
   - Debe haber una ventana de terminal abierta con `pnpm dev`
2. ¿Qué dice la terminal?
   - Lee los mensajes de error
3. ¿Firewall bloqueando?
   - Temporalmente desactiva el firewall para probar

---

## 🚀 Próximos Pasos

### 1. Personalizar tu Instalación

Edita el archivo `.env` para cambiar:
- Contraseñas de base de datos
- Puertos
- URLs de servicios externos

### 2. Crear tu Primera Campaña

1. Inicia sesión como admin
2. Ve a **Configuración → Campañas**
3. Haz clic en **"Nueva Campaña"**
4. Llena los datos
5. ¡Listo!

### 3. Invitar Usuarios

1. Ve a **Usuarios**
2. Haz clic en **"Invitar por WhatsApp"** o **"Importar CSV"**
3. Los usuarios recibirán un link de invitación

### 4. Configurar el Mapa

1. Obtén un token de Mapbox: [mapbox.com](https://mapbox.com)
2. Agrégalo en `.env`:
   ```
   NEXT_PUBLIC_MAPBOX_TOKEN=tu_token_aquí
   ```

### 5. Configurar Mensajería

Para enviar WhatsApp, SMS y Emails reales:

1. **WhatsApp Business API:**
   - Crea una cuenta en [Meta for Developers](https://developers.facebook.com)
   - Obtén tu `ACCESS_TOKEN` y `PHONE_NUMBER_ID`
   - Agréga en `.env`

2. **Twilio (SMS):**
   - Crea cuenta en [twilio.com](https://twilio.com)
   - Obtén `ACCOUNT_SID` y `AUTH_TOKEN`
   - Agrega en `.env`

3. **SendGrid (Email):**
   - Crea cuenta en [sendgrid.com](https://sendgrid.com)
   - Obtén `API_KEY`
   - Agrega en `.env`

---

## 📚 Recursos Adicionales

### Documentación Adicional

- **README.md:** Documentación técnica completa
- **ESTADO-FINAL-PROYECTO.md:** Estado del proyecto y métricas
- **DEPLOYMENT.md:** Cómo desplegar en producción
- **FAQ.md:** Preguntas frecuentes

### Videos y Tutoriales

*(Aquí puedes agregar links a videos tutoriales si los creas)*

### Soporte

Si tienes problemas:

1. **Revisa esta guía** de nuevo
2. **Busca en FAQ.md**
3. **Revisa los logs** en la terminal
4. **Contacta al equipo** en [contacto@armaredes.com](mailto:contacto@armaredes.com)

---

## ✨ Consejos Finales

### Para Novatos

- ✅ **No tengas miedo de experimentar.** Todo se puede resetear.
- ✅ **Lee los mensajes de error.** A menudo te dicen exactamente qué hacer.
- ✅ **Googlea los errores.** Alguien más probablemente tuvo el mismo problema.
- ✅ **Pide ayuda.** La comunidad de desarrolladores es muy amigable.

### Comandos Útiles

```bash
# Iniciar el proyecto
pnpm dev

# Detener el proyecto
Ctrl + C (en la terminal)

# Ver la base de datos visualmente
cd apps/backend
npx prisma studio

# Resetear la base de datos (CUIDADO: borra todo)
cd apps/backend
npx prisma migrate reset

# Actualizar dependencias
pnpm update

# Ver logs de Docker
cd infrastructure/docker
docker-compose logs -f
```

---

## 🎉 ¡Felicidades!

Has instalado exitosamente **ArmaRedes**. Ahora tienes un sistema completo de movilización política funcionando en tu computadora.

**¿Qué sigue?**

1. Explora todas las funcionalidades
2. Crea tu primera campaña
3. Invita a algunos usuarios de prueba
4. Configura los servicios externos
5. ¡Úsalo para tu campaña política!

---

**Desarrollado con ❤️ por el equipo ArmaRedes**

**¿Necesitas ayuda?** Consulta nuestra [documentación completa](./README.md) o contáctanos.

**¡Buena suerte con tu campaña política! 🚀**
