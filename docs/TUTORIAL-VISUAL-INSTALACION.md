# 🎥 Tutorial Visual - Instalación de ArmaRedes

Este tutorial te guía **paso a paso con instrucciones visuales** para instalar ArmaRedes. Perfecto si eres completamente nuevo en programación.

---

## 📑 Índice

1. [Preparación Inicial](#-1-preparación-inicial)
2. [Descarga de ArmaRedes](#-2-descarga-de-armaredes)
3. [Instalación Automática](#-3-instalación-automática)
4. [Primera Ejecución](#-4-primera-ejecución)
5. [Exploración del Sistema](#-5-exploración-del-sistema)

---

## 🎬 1. Preparación Inicial

### Windows

**Paso 1.1: Verificar tu Sistema Operativo**

```
1. Presiona la tecla Windows + R
2. Escribe: winver
3. Presiona Enter
4. Verifica que diga "Windows 10" o "Windows 11"
```

**Visual:**
```
┌─────────────────────────────────┐
│  Acerca de Windows              │
├─────────────────────────────────┤
│  Versión: Windows 11            │
│  Compilación: 22000.xxx         │
│                                 │
│  [OK]                           │
└─────────────────────────────────┘
```

✅ **Si ves Windows 10 o 11:** Continúa
❌ **Si ves Windows 7 o 8:** Necesitas actualizar

---

**Paso 1.2: Crear una Carpeta para ArmaRedes**

```
1. Abre el "Explorador de Archivos" (Win + E)
2. Ve a C:\
3. Clic derecho → Nuevo → Carpeta
4. Nómbrala: ArmaRedes
```

**Visual:**
```
C:\
├── Archivos de programa/
├── Usuarios/
├── Windows/
└── ArmaRedes/  ← Nueva carpeta aquí
```

---

### macOS

**Paso 1.1: Verificar tu Sistema Operativo**

```
1. Clic en el logo de Apple (esquina superior izquierda)
2. "Acerca de este Mac"
3. Verifica la versión
```

**Visual:**
```
┌─────────────────────────────────┐
│  macOS Monterey                 │
│  Versión 12.x                   │
│  MacBook Pro (2020)             │
│  8 GB RAM                       │
└─────────────────────────────────┘
```

✅ **Si es macOS 10.15 o superior:** Continúa
❌ **Si es anterior:** Considera actualizar

---

**Paso 1.2: Abrir Terminal**

```
1. Presiona Cmd + Espacio
2. Escribe: Terminal
3. Presiona Enter
```

**Visual:**
```
┌─────────────────────────────────┐
│  🔍 Spotlight                   │
├─────────────────────────────────┤
│  Terminal          ✓            │
│  Terminal.app                   │
└─────────────────────────────────┘
```

---

## 📥 2. Descarga de ArmaRedes

### Opción A: Descarga desde GitHub (SIN Git)

**Paso 2.1: Ir a la Página del Proyecto**

```
1. Abre tu navegador (Chrome, Firefox, etc.)
2. Ve a: github.com/tu-usuario/armaredes
   (Reemplaza con la URL real del proyecto)
```

**Paso 2.2: Descargar el Código**

```
1. Busca el botón verde "Code"
2. Clic en "Code"
3. Clic en "Download ZIP"
```

**Visual:**
```
┌─────────────────────────────────┐
│  📦 ArmaRedes                   │
├─────────────────────────────────┤
│  [< > Code ▼]                   │
│    ├─ Clone HTTPS               │
│    ├─ Clone SSH                 │
│    └─ Download ZIP ←            │
└─────────────────────────────────┘
```

**Paso 2.3: Extraer el ZIP**

**Windows:**
```
1. Ve a tu carpeta "Descargas"
2. Encuentra: armaredes-main.zip
3. Clic derecho → "Extraer todo..."
4. Destino: C:\ArmaRedes
5. Clic en "Extraer"
```

**Visual:**
```
Antes:
C:\Descargas\armaredes-main.zip

Después:
C:\ArmaRedes\
├── apps/
├── infrastructure/
├── docs/
├── install.bat ←
├── install.sh
└── ...
```

---

### Opción B: Clonar con Git (SI TIENES Git)

**Paso 2.1: Abrir Terminal/CMD**

**Windows:**
- Presiona Win + R
- Escribe: cmd
- Enter

**Mac:**
- Cmd + Espacio
- Escribe: Terminal
- Enter

**Paso 2.2: Navegar a tu Carpeta**

**Windows:**
```cmd
cd C:\ArmaRedes
```

**Mac/Linux:**
```bash
cd ~/ArmaRedes
```

**Paso 2.3: Clonar el Repositorio**

```bash
git clone https://github.com/tu-usuario/armaredes.git .
```

**Visual del proceso:**
```
> git clone https://github.com/...
Cloning into '.'...
remote: Enumerating objects: 1234, done.
remote: Counting objects: 100% (1234/1234), done.
remote: Compressing objects: 100% (567/567), done.
Receiving objects: 100% (1234/1234), 5.67 MiB | 2.34 MiB/s, done.
Resolving deltas: 100% (890/890), done.

✓ Descarga completa!
```

---

## 🚀 3. Instalación Automática

### Windows

**Paso 3.1: Localizar el Instalador**

```
1. Abre C:\ArmaRedes en el Explorador
2. Busca: install.bat
```

**Visual:**
```
C:\ArmaRedes\
├── apps/
├── docs/
├── install.bat    ← Este archivo
├── install.sh
└── ...
```

**Paso 3.2: Ejecutar el Instalador**

```
1. Doble clic en install.bat
2. Si aparece ventana de seguridad:
   "¿Deseas permitir que esta app realice cambios?"
   → Clic en "Sí"
```

**Visual de la ventana de seguridad:**
```
┌─────────────────────────────────────┐
│  Control de cuentas de usuario      │
├─────────────────────────────────────┤
│  ¿Desea permitir que esta app       │
│  realice cambios en el dispositivo? │
│                                     │
│  [Sí]  [No]                         │
└─────────────────────────────────────┘
```

**Paso 3.3: Seguir las Instrucciones**

Verás una pantalla así:

```
╔════════════════════════════════════════╗
║   🚀 ArmaRedes - Auto Instalador 🚀    ║
╚════════════════════════════════════════╝

¿Deseas continuar? (S/N): _
```

**Responde:** `S` y presiona Enter

---

**Paso 3.4: Instalación de Node.js (si no lo tienes)**

Si Node.js no está instalado, verás:

```
✗ Node.js es REQUERIDO

Por favor instala Node.js v20 desde:
https://nodejs.org/

1. Ve al sitio web
2. Descarga "20.x.x LTS"
3. Ejecuta el instalador
4. Reinicia esta ventana de comandos
```

**Visual del instalador de Node.js:**
```
┌─────────────────────────────────────┐
│  Node.js Setup                      │
├─────────────────────────────────────┤
│  Welcome to Node.js Installer       │
│                                     │
│  This will install Node.js v20.10.0 │
│                                     │
│  [Next >]                           │
└─────────────────────────────────────┘
```

**IMPORTANTE:**
1. Acepta TODOS los valores predeterminados
2. Marca la casilla "Automatically install necessary tools"
3. Espera a que termine (2-5 minutos)
4. Reinicia tu computadora
5. Vuelve a ejecutar `install.bat`

---

**Paso 3.5: Configuración de Variables**

El instalador te preguntará:

```
¿Deseas configurar las variables de entorno ahora? (S/N): _
```

**Responde:** `S`

Luego:

```
Password de base de datos [default: armaredes_dev]: _
```

**Opción 1:** Presiona Enter (usar default)
**Opción 2:** Escribe tu propia contraseña

```
Password de Redis [default: redis_dev_password]: _
```

**Opción 1:** Presiona Enter (usar default)
**Opción 2:** Escribe tu propia contraseña

---

**Paso 3.6: Instalación de Dependencias**

Verás algo como:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📦 Instalando Dependencias del Proyecto
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ℹ Esto puede tomar varios minutos...

Packages: +2145
+++++++++++++++++++++++++++++++++++
Progress: 100% | 2145/2145

✓ Dependencias instaladas correctamente
```

**Tiempo estimado:** 5-15 minutos
**Tamaño descargado:** ~2 GB

**⏰ Mientras esperas:**
- No cierres la ventana
- Puedes hacer otras cosas en tu computadora
- Si parece "congelado", es normal, está descargando

---

**Paso 3.7: Base de Datos (si tienes Docker)**

```
¿Deseas levantar PostgreSQL y Redis con Docker? (S/N): _
```

**Responde:** `S` (si instalaste Docker)
**Responde:** `N` (si prefieres configurar manualmente)

Si respondiste `S`:

```
ℹ Levantando servicios con Docker Compose...
Creating network "docker_default"
Creating docker_postgres_1 ... done
Creating docker_redis_1    ... done

✓ PostgreSQL y Redis iniciados
```

---

**Paso 3.8: Migraciones**

```
¿Deseas ejecutar las migraciones de la base de datos? (S/N): _
```

**Responde:** `S`

Verás:

```
ℹ Ejecutando migraciones de Prisma...

Applying migration `20240101_init`
Applying migration `20240102_add_users`
Applying migration `20240103_add_genealogy`
...

✓ Migraciones ejecutadas
```

---

**Paso 3.9: Datos de Prueba**

```
¿Deseas cargar datos de prueba? (S/N): _
```

**Responde:** `S` (RECOMENDADO para primera vez)

Esto carga:
- 10 usuarios de ejemplo
- 3 niveles de genealogía
- Territorios de Colombia
- Datos de prueba

```
ℹ Cargando datos de prueba...

Running seed command...
🌱 Seeding database...
  ✓ Created admin user
  ✓ Created 10 test users
  ✓ Created genealogy tree (3 levels)
  ✓ Loaded Colombia territories

✓ Datos de prueba cargados
```

---

**Paso 3.10: Compilación**

```
¿Deseas compilar el proyecto ahora? (S/N): _
```

**Responde:** `S`

Verás:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔨 Compilando el Proyecto
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ℹ Compilando backend...
webpack 5.97.1 compiled successfully in 15193 ms
✓ Backend compilado

ℹ Compilando frontend...
✓ Compiled successfully
Route (app)                  Size     First Load JS
┌ ○ /                        143 B    84.6 kB
...
✓ Frontend compilado

✓ Proyecto compilado exitosamente
```

**Tiempo estimado:** 3-10 minutos

---

**Paso 3.11: ¡Completado!**

Finalmente verás:

```
╔════════════════════════════════════════╗
║   ✅ INSTALACIÓN COMPLETADA ✅         ║
╚════════════════════════════════════════╝

✓ ArmaRedes ha sido instalado correctamente!

ℹ Próximos pasos:

  1. Iniciar el proyecto:
     pnpm dev

  2. Acceder a las aplicaciones:
     Frontend: http://localhost:3000
     Backend:  http://localhost:3001/api
     Swagger:  http://localhost:3001/api/docs

  3. Credenciales de prueba:
     Email:    admin@campaign-demo.com
     Password: Admin123!

¡Listo para usar ArmaRedes! 🚀

Presiona cualquier tecla para continuar . . .
```

---

### macOS / Linux

El proceso es similar, pero ejecutas:

```bash
bash install.sh
```

Y sigues las mismas instrucciones interactivas.

---

## ▶️ 4. Primera Ejecución

**Paso 4.1: Abrir Terminal en la Carpeta de ArmaRedes**

**Windows:**
```
1. Abre C:\ArmaRedes en el Explorador
2. Clic en la barra de dirección (arriba)
3. Escribe: cmd
4. Presiona Enter
```

**Visual:**
```
┌────────────────────────────────────────┐
│ > C:\ArmaRedes                    [x]  │ ← Clic aquí y escribe "cmd"
├────────────────────────────────────────┤
│  📁 apps                               │
│  📁 docs                               │
│  📄 install.bat                        │
│  ...                                   │
└────────────────────────────────────────┘
```

**Mac:**
```bash
cd ~/ArmaRedes
```

---

**Paso 4.2: Iniciar ArmaRedes**

**Opción 1 - Script de inicio rápido (FÁCIL):**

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
pnpm dev
```

---

**Paso 4.3: Esperar a que Inicie**

Verás esto en la terminal:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Iniciando ArmaRedes...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

> backend@1.0.0 dev
> nest start --watch

[Nest] 12345  - 01/01/2024, 10:00:00 AM     LOG [NestFactory] Starting Nest application...
[Nest] 12345  - 01/01/2024, 10:00:00 AM     LOG [InstanceLoader] AppModule dependencies initialized
...
[Nest] 12345  - 01/01/2024, 10:00:05 AM     LOG [NestApplication] Nest application successfully started
[Nest] 12345  - 01/01/2024, 10:00:05 AM     LOG Application listening on http://localhost:3001

> web@1.0.0 dev
> next dev

  ▲ Next.js 14.0.4
  - Local:        http://localhost:3000
  - Network:      http://192.168.1.100:3000

 ✓ Ready in 2.3s
```

**¿Cuándo está listo?**
- Ves: `✓ Ready in X.Xs`
- No hay más mensajes apareciendo

---

**Paso 4.4: Abrir en el Navegador**

```
1. Abre tu navegador (Chrome, Firefox, Edge, etc.)
2. En la barra de dirección escribe: localhost:3000
3. Presiona Enter
```

**Visual:**
```
┌────────────────────────────────────────┐
│ ○ localhost:3000                  [x]  │
├────────────────────────────────────────┤
│                                        │
│         ArmaRedes                      │
│                                        │
│   Email:    ________________           │
│   Password: ________________           │
│                                        │
│          [Iniciar Sesión]              │
│                                        │
└────────────────────────────────────────┘
```

---

## 🎮 5. Exploración del Sistema

**Paso 5.1: Iniciar Sesión**

**Credenciales de administrador:**
- **Email:** `admin@campaign-demo.com`
- **Contraseña:** `Admin123!`

```
1. Escribe el email
2. Escribe la contraseña
3. Clic en "Iniciar Sesión"
```

**Visual después de login:**
```
┌────────────────────────────────────────┐
│  ArmaRedes    [👤 Admin] [🔔]    [x]   │
├────────────────────────────────────────┤
│  📊 Dashboard                          │
│                                        │
│  ╔═══════════╗ ╔═══════════╗          │
│  ║  Usuarios ║ ║  Red      ║          │
│  ║    145    ║ ║    12     ║          │
│  ╚═══════════╝ ╚═══════════╝          │
│                                        │
│  ╔═══════════╗ ╔═══════════╗          │
│  ║ Actividad ║ ║ Electoral ║          │
│  ║    87     ║ ║    23     ║          │
│  ╚═══════════╝ ╚═══════════╝          │
└────────────────────────────────────────┘
```

---

**Paso 5.2: Explorar el Menú**

**Barra lateral:**
```
┌─────────────────┐
│  📊 Dashboard   │ ← Página principal
│  👥 Usuarios    │ ← Gestión de usuarios
│  🌳 Mi Red      │ ← Árbol genealógico
│  📍 Territorios │ ← Mapa de territorios
│  ⚡ Actividades │ ← Registro de actividades
│  🗳️  Electoral  │ ← Sistema electoral
│  🎮 Gamificación│ ← Puntos y niveles
│  🎁 Premios     │ ← Catálogo de premios
│  📅 Eventos     │ ← Calendario
│  🔔 Notificaciones
│  📊 Analytics   │
│  📄 Reportes    │
└─────────────────┘
```

---

**Paso 5.3: Ver Usuarios**

```
1. Clic en "👥 Usuarios" en el menú
2. Verás la lista de usuarios de prueba
```

**Visual:**
```
┌────────────────────────────────────────────────┐
│  Usuarios                    [+ Nuevo Usuario] │
├────────────────────────────────────────────────┤
│  🔍 Buscar: _______________  [Filtros ▼]      │
├────────────────────────────────────────────────┤
│  Nombre          Email            Rol          │
├────────────────────────────────────────────────┤
│  Admin User      admin@...        Admin        │
│  María García    maria.g@...      Líder        │
│  Juan Pérez      juan.p@...       Activista    │
│  ...                                           │
└────────────────────────────────────────────────┘
```

---

**Paso 5.4: Ver el Árbol Genealógico**

```
1. Clic en "🌳 Mi Red"
2. Verás un árbol interactivo
```

**Visual conceptual:**
```
                [Admin]
                   │
        ┌──────────┴──────────┐
        │                     │
    [María]               [Juan]
       │                     │
   ┌───┴───┐             ┌───┴───┐
   │       │             │       │
[Carlos] [Ana]      [Pedro]  [Lucía]
```

**Interacciones:**
- **Clic en un nodo:** Ver detalles
- **Scroll:** Hacer zoom
- **Arrastrar:** Mover el árbol

---

**Paso 5.5: Ver el Mapa de Territorios**

```
1. Clic en "📍 Territorios"
2. Verás el mapa de Colombia
```

**Visual:**
```
┌────────────────────────────────────────┐
│  Territorios              [+ Nuevo]    │
├────────────────────────────────────────┤
│  🗺️ [Mapa de Colombia]                │
│                                        │
│    ┌────────────────┐                 │
│    │   Antioquia    │                 │
│    │   • Medellín   │                 │
│    │   • Envigado   │                 │
│    └────────────────┘                 │
│                                        │
└────────────────────────────────────────┘
```

---

**Paso 5.6: Sistema Electoral**

```
1. Clic en "🗳️ Electoral"
2. Explora:
   - Centros de votación
   - Mesas electorales
   - Testigos
   - Resultados
```

---

## ✅ Checklist Final

Verifica que todo funcione:

- [ ] ✅ Puedo iniciar sesión
- [ ] ✅ Veo el dashboard
- [ ] ✅ Puedo ver usuarios
- [ ] ✅ El árbol genealógico se muestra
- [ ] ✅ El mapa carga (puede estar vacío si no configuraste Mapbox)
- [ ] ✅ Puedo navegar entre páginas
- [ ] ✅ No hay errores en consola (F12 → Console)

---

## 🎯 Próximos Pasos

Ahora que tienes ArmaRedes funcionando:

1. **Lee la documentación:**
   - README.md
   - GUIA-INSTALACION-NOVATOS.md
   - FAQ.md

2. **Experimenta:**
   - Crea usuarios
   - Crea eventos
   - Registra actividades

3. **Configura servicios:**
   - Mapbox (para mapas reales)
   - WhatsApp API
   - SendGrid (emails)

4. **Personaliza:**
   - Edita .env
   - Cambia colores
   - Agrega tu logo

---

## 🆘 ¿Problemas?

Si algo no funcionó:

1. **Lee los errores** en la terminal
2. **Consulta FAQ.md**
3. **Reinicia:**
   ```bash
   # Ctrl + C para detener
   # Luego:
   pnpm dev
   ```
4. **Pide ayuda:** contacto@armaredes.com

---

## 🎉 ¡Felicidades!

¡Has instalado exitosamente ArmaRedes!

Ahora tienes un sistema completo de movilización política funcionando en tu computadora.

**¿Qué sigue?**
- Explora el sistema
- Invita a usuarios reales
- Configura tu primera campaña
- ¡Úsalo en tu campaña política!

---

**Desarrollado con ❤️ por el equipo ArmaRedes**

**¿Te ayudó este tutorial?** ¡Compártelo!

