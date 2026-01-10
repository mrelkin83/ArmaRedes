# 🚀 Setup Rápido - 5 Minutos

## Paso 1: Crear Base de Datos Gratis en Neon ⚡

### 1.1 Registrarse
- Ve a: **https://neon.tech**
- Clic en "Sign Up"
- Usa GitHub o Google (más rápido)

### 1.2 Crear Proyecto
Una vez dentro de Neon:
- Clic en "Create a project"
- **Project name**: `ArmaRedes`
- **Region**: Elige el más cercano (ej: US East, EU West, etc.)
- Clic en "Create Project"

### 1.3 Copiar URL de Conexión
Neon te mostrará una pantalla con la connection string:

```
postgresql://[usuario]:[password]@[endpoint].neon.tech/neondb?sslmode=require
```

**¡COPIA TODA ESA LÍNEA!** La necesitarás en el siguiente paso.

---

## Paso 2: Configurar .env ✏️

Abre el archivo que acabo de crear: `apps/backend/.env`

**Reemplaza la línea:**
```env
DATABASE_URL="postgresql://usuario:password@tu-endpoint.neon.tech/neondb?sslmode=require"
```

**Por tu URL real de Neon** (la que copiaste arriba).

**Ejemplo de cómo debería quedar:**
```env
DATABASE_URL="postgresql://armaredes_owner:AbC123XyZ@ep-cool-field-123456.us-east-2.aws.neon.tech/armaredes?sslmode=require"
```

**¡GUARDA EL ARCHIVO!**

---

## Paso 3: Ejecutar Migraciones 🗄️

Abre tu terminal y ejecuta:

```bash
cd apps/backend
npm run prisma:migrate
```

**¿Qué hace esto?**
- Crea todas las tablas necesarias en tu base de datos Neon
- User, Activity, Rank, Badge, etc.

**Deberías ver:** ✅ "Your database is now in sync with your schema"

---

## Paso 4: Crear Campaign ID 🎯

Necesitas crear una campaña primero para poder ejecutar el seed.

**Opción A - Desde Neon Dashboard (MÁS FÁCIL)**:

1. En Neon, ve a "SQL Editor" o "Tables"
2. Ejecuta este SQL:

```sql
-- Crear organización
INSERT INTO organizations (id, name, slug, "primaryColor", plan, "maxUsers", "isActive", "createdAt", "updatedAt")
VALUES (
  'org_' || substr(md5(random()::text), 1, 20),
  'Mi Organización',
  'mi-organizacion',
  '#1e40af',
  'FREE',
  100,
  true,
  NOW(),
  NOW()
)
RETURNING id;

-- Copia el ID que retorna y úsalo en el siguiente INSERT
-- Reemplaza 'org_xxxxx' con el ID que obtuviste arriba

INSERT INTO campaigns (id, "organizationId", name, "schemaName", "startDate", "endDate", status, "createdAt", "updatedAt")
VALUES (
  'camp_' || substr(md5(random()::text), 1, 20),
  'org_xxxxx',  -- ⬅️ REEMPLAZA CON EL ID DE LA ORGANIZACIÓN
  'Campaña 2024',
  'campaign_2024',
  '2024-01-01',
  '2024-12-31',
  'ACTIVE',
  NOW(),
  NOW()
)
RETURNING id;
```

**Copia el ID de la campaña** que se retorna (algo como: `camp_abc123xyz...`)

---

## Paso 5: Ejecutar Seed de Gamificación 🎮

Con el CAMPAIGN_ID que copiaste:

```bash
cd apps/backend

# Reemplaza 'camp_xxxxx' con tu ID real
CAMPAIGN_ID=camp_xxxxx npm run seed:gamification
```

**En Windows Git Bash/PowerShell:**
```bash
set CAMPAIGN_ID=camp_xxxxx && npm run seed:gamification
```

**Deberías ver:**
- ✅ 15 tipos de actividades creados
- ✅ 8 rangos creados
- ✅ 11 insignias creadas

---

## Paso 6: Iniciar la Aplicación 🚀

**Terminal 1 - Backend:**
```bash
cd apps/backend
npm run dev
```

Deberías ver: `Application is running on: http://localhost:3000`

**Terminal 2 - Frontend:**
```bash
cd apps/web
npm run dev
```

Deberías ver: `Ready on http://localhost:3001`

---

## ✅ ¡Listo!

Ahora puedes abrir:
- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **Swagger Docs**: http://localhost:3000/api/docs

---

## 🆘 ¿Problemas?

### Error: "Environment variable not found: DATABASE_URL"
- Verifica que guardaste el archivo `.env`
- Verifica que la ruta sea `apps/backend/.env`
- Verifica que reemplazaste la URL con la de Neon

### Error al conectar a la base de datos
- Verifica que copiaste TODA la URL de Neon (incluyendo ?sslmode=require)
- Verifica que no haya espacios extra en la URL

### Error: "relation does not exist"
- Ejecuta las migraciones: `npm run prisma:migrate`

### Seed falla con "Campaign not found"
- Verifica que creaste la campaña en el Paso 4
- Verifica que usaste el CAMPAIGN_ID correcto

---

## 📞 Siguiente Paso

Una vez que todo esté funcionando:
1. Abre http://localhost:3001
2. Regístrate como usuario
3. Ve a /actividades
4. ¡Crea tu primera actividad!

¿Todo funcionó? ¡Avísame para continuar con las siguientes funcionalidades!
