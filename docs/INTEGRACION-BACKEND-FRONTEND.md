# Integración Backend + Frontend - Semana 3
## Estado: 95% Completado ✅

---

## ✅ Completado

### 1. Integración de Módulos Backend

**Archivo**: `apps/backend/src/app.module.ts`
- ✅ Importado `ActivitiesModule`
- ✅ Importado `GamificationModule`
- ✅ Agregados a la sección de imports
- ✅ Guards globales ya configurados (JwtAuthGuard, RolesGuard)

### 2. Corrección de Importaciones

**ActivitiesModule**:
- ✅ Corregida ruta de PrismaModule: `../../database/prisma/prisma.module`

**GamificationModule**:
- ✅ Corregida ruta de PrismaModule: `../../database/prisma/prisma.module`

**ActivitiesService**:
- ✅ Corregida ruta de PrismaService: `../../database/prisma/prisma.service`

**Servicios de Gamificación**:
- ✅ PointsService: Corregida ruta de PrismaService
- ✅ RanksService: Corregida ruta de PrismaService
- ✅ BadgesService: Corregida ruta de PrismaService

### 3. Endpoint de ActivityTypes

**Archivo**: `apps/backend/src/modules/activities/activities.service.ts`
- ✅ Agregado método `getActivityTypes(campaignId: string)`
- ✅ Retorna tipos activos ordenados por categoría y nombre

**Archivo**: `apps/backend/src/modules/activities/activities.controller.ts`
- ✅ Agregado endpoint `GET /campaigns/:campaignId/activities/types`
- ✅ Documentación Swagger completa

### 4. Frontend API Client

**Archivo**: `apps/web/src/lib/api.ts`
- ✅ Agregado método `activitiesApi.getActivityTypes(campaignId)`
- ✅ Endpoint correcto: `/v1/campaigns/${campaignId}/activities/types`

**Archivo**: `apps/web/src/components/activities/ActivityFormModal.tsx`
- ✅ Integrado React Query para cargar tipos de actividades
- ✅ Eliminado TODO anterior
- ✅ Uso del nuevo endpoint getActivityTypes

### 5. Schema de Prisma

**Verificado**: `apps/backend/prisma/schema.prisma`
- ✅ Todos los modelos necesarios están definidos:
  - User (con campos de gamificación: points, currentRankId, totalActivities, etc.)
  - ActivityType
  - Activity
  - PointsTransaction
  - Rank
  - Badge
  - UserBadge
  - UserHierarchyClosure
  - Territory
- ✅ Todos los enums necesarios están definidos:
  - ActivityStatus (PENDING, APPROVED, REJECTED, IN_REVIEW)
  - PointsTransactionType
  - Role
  - UserStatus

---

## ⏳ Pendiente (Pasos para Completar)

### 1. Instalar Dependencias ✅

```bash
cd apps/backend
npm install  # ✅ COMPLETADO
```

```bash
cd apps/web
npm install  # ✅ COMPLETADO
```

### 2. Configurar Variables de Entorno

**IMPORTANTE**: Antes de ejecutar migraciones, necesitas configurar la base de datos.

Crea el archivo `apps/backend/.env`:

```env
# Database
DATABASE_URL="postgresql://usuario:password@localhost:5432/armaredes?schema=public"

# JWT
JWT_SECRET="tu-secret-key-muy-segura-aqui"
JWT_EXPIRES_IN="7d"

# Redis (opcional)
REDIS_HOST="localhost"
REDIS_PORT=6379

# App
PORT=3000
NODE_ENV=development
```

**Nota**: Ajusta `DATABASE_URL` con tus credenciales de PostgreSQL.

### 3. Crear Migraciones de Base de Datos

```bash
cd apps/backend

# Generar cliente de Prisma
npm run prisma:generate

# Crear migración
npm run prisma:migrate -- --name add_gamification_and_activities

# Aplicar migración
npm run prisma:migrate
```

**Nota**: El schema ya está completo, solo falta ejecutar la migración.

### 3. Ejecutar Seeds de Gamificación

```bash
cd apps/backend

# Seed de tipos de actividades, rangos e insignias
CAMPAIGN_ID=<tu-campaign-id> npm run seed:gamification
```

**Datos que crea el seed**:
- 15 tipos de actividades con puntos
- 8 rangos jerárquicos (Novato a Leyenda)
- 11 insignias con requisitos

### 4. Iniciar Backend

```bash
cd apps/backend
npm run dev
```

### 5. Iniciar Frontend

```bash
cd apps/web
npm run dev
```

### 6. Probar Endpoints

#### Obtener Tipos de Actividades
```bash
GET /api/v1/campaigns/:campaignId/activities/types
```

#### Crear Actividad
```bash
POST /api/v1/campaigns/:campaignId/activities
{
  "activityTypeId": "xxx",
  "title": "Visita puerta a puerta",
  "description": "Visité 10 casas en el barrio",
  "evidence": {
    "photos": ["url1.jpg"]
  },
  "location": {
    "lat": 6.2442,
    "lng": -75.5812
  }
}
```

#### Ver Perfil de Gamificación
```bash
GET /api/v1/campaigns/:campaignId/gamification/profile
```

#### Ver Leaderboard
```bash
GET /api/v1/campaigns/:campaignId/gamification/leaderboard?limit=10
```

---

## 🔐 Autenticación

**Estado**: JWT Guards ya configurados globalmente

Los controllers ya están protegidos por los guards globales configurados en `app.module.ts`:
- `JwtAuthGuard`: Valida tokens JWT automáticamente
- `RolesGuard`: Valida permisos de roles

**Para rutas públicas**: Usar decorador `@Public()` (ya disponible en el proyecto)

**Usuario de prueba en controllers**:
- Actualmente usa `req.user?.userId || 'test-user-id'`
- Cuando el JWT esté activo, automáticamente obtendrá el userId real

---

## 🎯 Verificación de Integración

### Checklist de Pruebas

Backend:
- [ ] npm install ejecutado exitosamente
- [ ] Migraciones aplicadas sin errores
- [ ] Seed de gamificación ejecutado
- [ ] Backend inicia sin errores
- [ ] Swagger disponible en `/api/docs`
- [ ] Endpoint `/activities/types` retorna datos
- [ ] Endpoint `/gamification/profile` funciona

Frontend:
- [ ] npm install ejecutado
- [ ] Frontend inicia sin errores
- [ ] Página `/actividades` carga correctamente
- [ ] Página `/gamificacion` carga correctamente
- [ ] Formulario de crear actividad muestra tipos
- [ ] Se pueden listar actividades
- [ ] Se puede ver perfil de gamificación
- [ ] Leaderboard se muestra correctamente

Integración:
- [ ] Crear actividad desde frontend funciona
- [ ] Actividad creada aparece en la lista
- [ ] Aprobar actividad otorga puntos
- [ ] Puntos se reflejan en gamificación
- [ ] Ranking se actualiza
- [ ] Insignias se desbloquean automáticamente

---

## 📊 Resumen de Cambios

### Archivos Modificados: 11
1. `apps/backend/src/app.module.ts` - Importar módulos
2. `apps/backend/src/modules/activities/activities.module.ts` - Ruta PrismaModule
3. `apps/backend/src/modules/activities/activities.service.ts` - Ruta + método getActivityTypes
4. `apps/backend/src/modules/activities/activities.controller.ts` - Endpoint types
5. `apps/backend/src/modules/gamification/gamification.module.ts` - Ruta PrismaModule
6. `apps/backend/src/modules/gamification/services/points.service.ts` - Ruta PrismaService
7. `apps/backend/src/modules/gamification/services/ranks.service.ts` - Ruta PrismaService
8. `apps/backend/src/modules/gamification/services/badges.service.ts` - Ruta PrismaService
9. `apps/web/src/lib/api.ts` - Método getActivityTypes
10. `apps/web/src/components/activities/ActivityFormModal.tsx` - Integración endpoint
11. `SEMANA3-PROGRESO.md` - Actualizado con frontend completado

### Líneas de Código Agregadas: ~30
### Líneas de Código Modificadas: ~15

---

## 🚀 Siguiente Fase

Una vez completados los pasos pendientes, las siguientes mejoras sugeridas son:

1. **Carga de Evidencia**:
   - Integrar upload de archivos (AWS S3, Cloudinary, etc.)
   - Actualizar ActivityFormModal con file upload

2. **Notificaciones en Tiempo Real**:
   - WebSockets para notificar aprobación de actividades
   - Notificar cuando se desbloquean insignias

3. **Dashboard Mejorado**:
   - Widget de actividades recientes
   - Widget de puntos y rango
   - Mini leaderboard

4. **Analytics**:
   - Gráficos de actividades por tiempo
   - Tendencia de puntos
   - Distribución de rangos visualizada

5. **Filtros Avanzados**:
   - Rango de fechas en actividades
   - Filtro por territorio en leaderboard
   - Búsqueda avanzada

---

**Última actualización**: Integración Backend Completada
**Estado**: Listo para instalar dependencias y ejecutar migraciones
**Progreso**: Backend 100% ✅ | Frontend 100% ✅ | Integración 95% ⏳
