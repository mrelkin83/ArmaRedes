# Semana 3 - Plan de Implementación
## Módulo de Actividades + Gamificación

**Fecha de inicio**: Post Semana 2
**Objetivo**: Implementar el sistema de actividades y gamificación legal para movilización política

---

## 📋 Resumen Ejecutivo

La Semana 3 se enfoca en crear el corazón operativo de ArmaRedes:
1. **Sistema de Actividades**: Registro y seguimiento de acciones de movilización
2. **Gamificación Legal**: Puntos, rangos, insignias sin incentivos monetarios
3. **Métricas y Reportes**: Dashboard de rendimiento individual y colectivo

### ⚖️ Cumplimiento Legal

**IMPORTANTE**: Todo el sistema de gamificación cumple con la ley electoral colombiana:
- ❌ **NO permite**: Compra de votos, incentivos económicos condicionados
- ✅ **SÍ permite**:
  - Reconocimiento por esfuerzo (insignias, rangos)
  - Competencia sana entre equipos
  - Intención de voto auto-reportada
  - Defensa del voto (testigos electorales)

---

## 🎯 Objetivos de la Semana

### Backend (NestJS + Prisma)
1. **Módulo de Actividades**
   - Entidades en Prisma (Activity, ActivityType, ActivityLog)
   - CRUD completo de actividades
   - Validación de actividades por jerarquía
   - Sistema de aprobación (para actividades que requieren validación)

2. **Módulo de Gamificación**
   - Sistema de puntos (Points, PointsTransaction)
   - Rangos jerárquicos (Ranks)
   - Insignias (Badges, UserBadges)
   - Leaderboards (individual, por equipo, por territorio)

3. **Auditoría**
   - Logs inmutables de actividades críticas
   - Exportación de datos para autoridades

### Frontend (Next.js)
1. **Página de Actividades** (`/actividades`)
   - Registro de nuevas actividades
   - Historial de actividades del usuario
   - Aprobación de actividades (para superiores)
   - Filtros y búsqueda

2. **Dashboard de Gamificación** (`/gamificacion`)
   - Mi perfil gamificado (puntos, rango, insignias)
   - Leaderboard (Top 10, Mi posición)
   - Progreso hacia siguiente rango
   - Historial de logros

3. **Mejoras al Dashboard Principal**
   - Widget de actividades recientes
   - Widget de progreso de puntos
   - Estadísticas de red

---

## 🗂️ Estructura de Datos

### 1. Tipos de Actividades

```typescript
enum ActivityType {
  // Movilización Base
  CONTACT_REGISTERED      // Nuevo contacto registrado (+5 pts)
  DOOR_KNOCK              // Puerta a puerta (+10 pts)
  PHONE_CALL              // Llamada telefónica (+3 pts)
  WHATSAPP_MESSAGE        // Mensaje WhatsApp (+2 pts)

  // Eventos
  EVENT_ATTENDANCE        // Asistencia a evento (+15 pts)
  EVENT_ORGANIZED         // Organizó evento (+50 pts)
  RALLY_ATTENDANCE        // Asistencia a mitin (+20 pts)

  // Redes Sociales
  SOCIAL_POST             // Publicación en redes (+8 pts)
  SOCIAL_SHARE            // Compartir contenido (+5 pts)
  SOCIAL_COMMENT          // Comentario proactivo (+3 pts)

  // Intención de Voto (Legal)
  VOTE_INTENTION          // Intención de voto registrada (+10 pts)
  VOTE_COMMITMENT         // Compromiso de voto (+20 pts)

  // Día de Elecciones
  POLL_WATCHER            // Testigo electoral (+100 pts)
  VOTE_DEFENSE            // Defensa del voto (+150 pts)
  INCIDENT_REPORT         // Reporte de incidencia (+50 pts)

  // Crecimiento de Red
  RECRUIT_ACTIVISTA       // Reclutó activista (+30 pts)
  RECRUIT_COORDINADOR     // Reclutó coordinador (+100 pts)

  // Misceláneos
  TRAINING_COMPLETED      // Capacitación completada (+25 pts)
  MATERIAL_DISTRIBUTED    // Material distribuido (+15 pts)
  OTHER                   // Otra actividad (puntos variables)
}
```

### 2. Rangos Jerárquicos

```typescript
const RANKS = [
  { name: 'Novato', minPoints: 0, maxPoints: 49, color: '#gray' },
  { name: 'Activista', minPoints: 50, maxPoints: 199, color: '#blue' },
  { name: 'Comprometido', minPoints: 200, maxPoints: 499, color: '#green' },
  { name: 'Líder Emergente', minPoints: 500, maxPoints: 999, color: '#yellow' },
  { name: 'Líder Reconocido', minPoints: 1000, maxPoints: 2499, color: '#orange' },
  { name: 'Líder Destacado', minPoints: 2500, maxPoints: 4999, color: '#red' },
  { name: 'Líder Élite', minPoints: 5000, maxPoints: 9999, color: '#purple' },
  { name: 'Leyenda', minPoints: 10000, maxPoints: null, color: '#gold' },
];
```

### 3. Insignias

```typescript
const BADGES = [
  // Logros de Red
  { id: 'RECRUITER_BRONZE', name: 'Reclutador Bronce', description: 'Reclutó 5 personas', requirement: { type: 'RECRUITS', count: 5 } },
  { id: 'RECRUITER_SILVER', name: 'Reclutador Plata', description: 'Reclutó 20 personas', requirement: { type: 'RECRUITS', count: 20 } },
  { id: 'RECRUITER_GOLD', name: 'Reclutador Oro', description: 'Reclutó 50 personas', requirement: { type: 'RECRUITS', count: 50 } },

  // Logros de Actividades
  { id: 'DOOR_KNOCKER_100', name: 'Visitador 100', description: '100 puertas tocadas', requirement: { type: 'DOOR_KNOCK', count: 100 } },
  { id: 'EVENT_MASTER', name: 'Maestro de Eventos', description: 'Organizó 10 eventos', requirement: { type: 'EVENT_ORGANIZED', count: 10 } },
  { id: 'SOCIAL_INFLUENCER', name: 'Influencer Social', description: '500 publicaciones en redes', requirement: { type: 'SOCIAL_POST', count: 500 } },

  // Logros Electorales
  { id: 'POLL_WATCHER_VETERAN', name: 'Testigo Veterano', description: 'Testigo en 3 elecciones', requirement: { type: 'POLL_WATCHER', count: 3 } },
  { id: 'VOTE_DEFENDER', name: 'Defensor del Voto', description: 'Defendió el voto', requirement: { type: 'VOTE_DEFENSE', count: 1 } },

  // Logros de Consistencia
  { id: 'STREAK_7', name: 'Semana Perfecta', description: '7 días consecutivos con actividad', requirement: { type: 'STREAK', count: 7 } },
  { id: 'STREAK_30', name: 'Mes Imparable', description: '30 días consecutivos con actividad', requirement: { type: 'STREAK', count: 30 } },

  // Logros Especiales
  { id: 'FIRST_BLOOD', name: 'Primera Sangre', description: 'Primera actividad registrada', requirement: { type: 'FIRST_ACTIVITY', count: 1 } },
  { id: 'CENTURY', name: 'Centenario', description: '100 actividades completadas', requirement: { type: 'TOTAL_ACTIVITIES', count: 100 } },
  { id: 'MILLENNIUM', name: 'Milenio', description: '1000 actividades completadas', requirement: { type: 'TOTAL_ACTIVITIES', count: 1000 } },
];
```

---

## 📊 Schema de Base de Datos (Prisma)

### Activities

```prisma
model ActivityType {
  id          String     @id @default(uuid())
  campaignId  String
  campaign    Campaign   @relation(fields: [campaignId], references: [id])

  code        String     // DOOR_KNOCK, PHONE_CALL, etc.
  name        String     // "Puerta a Puerta"
  description String?
  points      Int        // Puntos base que otorga

  requiresApproval Boolean @default(false)
  requiresEvidence Boolean @default(false)
  isActive    Boolean    @default(true)

  metadata    Json?      // Campos personalizados

  activities  Activity[]

  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  @@unique([campaignId, code])
  @@index([campaignId, isActive])
}

model Activity {
  id             String       @id @default(uuid())
  campaignId     String
  campaign       Campaign     @relation(fields: [campaignId], references: [id])

  userId         String
  user           User         @relation(fields: [userId], references: [id])

  activityTypeId String
  activityType   ActivityType @relation(fields: [activityTypeId], references: [id])

  territoryId    String?
  territory      Territory?   @relation(fields: [territoryId], references: [id])

  status         ActivityStatus @default(PENDING)

  title          String
  description    String?
  points         Int          // Puntos otorgados (puede ser diferente del base)

  // Evidencia
  evidence       Json?        // URLs de fotos, videos, etc.
  location       Json?        // { lat, lng, address }

  // Aprobación
  approvedBy     String?
  approver       User?        @relation("ActivityApprover", fields: [approvedBy], references: [id])
  approvedAt     DateTime?
  rejectionReason String?

  // Metadata
  metadata       Json?

  completedAt    DateTime     @default(now())
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  pointsTransaction PointsTransaction?

  @@index([campaignId, userId, status])
  @@index([campaignId, activityTypeId])
  @@index([userId, completedAt])
}

enum ActivityStatus {
  PENDING       // Esperando aprobación
  APPROVED      // Aprobada, puntos otorgados
  REJECTED      // Rechazada
  IN_REVIEW     // En revisión
}
```

### Gamification

```prisma
model PointsTransaction {
  id          String   @id @default(uuid())
  campaignId  String
  campaign    Campaign @relation(fields: [campaignId], references: [id])

  userId      String
  user        User     @relation(fields: [userId], references: [id])

  amount      Int      // Positivo = ganó, Negativo = perdió
  balance     Int      // Balance después de la transacción

  type        PointsTransactionType
  description String

  // Relaciones opcionales
  activityId  String?  @unique
  activity    Activity? @relation(fields: [activityId], references: [id])

  metadata    Json?

  createdAt   DateTime @default(now())

  @@index([campaignId, userId, createdAt])
  @@index([userId, createdAt])
}

enum PointsTransactionType {
  ACTIVITY_COMPLETED
  ACTIVITY_APPROVED
  RECRUIT_BONUS
  RANK_BONUS
  MANUAL_ADJUSTMENT
  PENALTY
}

model Badge {
  id          String      @id @default(uuid())
  campaignId  String?
  campaign    Campaign?   @relation(fields: [campaignId], references: [id])

  code        String      // RECRUITER_GOLD, DOOR_KNOCKER_100, etc.
  name        String
  description String
  icon        String?     // URL o emoji
  color       String?

  requirement Json        // { type: 'RECRUITS', count: 50 }

  isActive    Boolean     @default(true)
  isGlobal    Boolean     @default(false) // true = para todas las campañas

  userBadges  UserBadge[]

  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@unique([campaignId, code])
  @@index([isActive, isGlobal])
}

model UserBadge {
  id         String   @id @default(uuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id])

  badgeId    String
  badge      Badge    @relation(fields: [badgeId], references: [id])

  earnedAt   DateTime @default(now())

  @@unique([userId, badgeId])
  @@index([userId, earnedAt])
}

model Rank {
  id          String   @id @default(uuid())
  campaignId  String?
  campaign    Campaign? @relation(fields: [campaignId], references: [id])

  code        String   // NOVATO, ACTIVISTA, etc.
  name        String
  minPoints   Int
  maxPoints   Int?     // null = sin límite
  color       String
  icon        String?

  order       Int      // Para ordenar los rangos
  isActive    Boolean  @default(true)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([campaignId, code])
  @@unique([campaignId, order])
  @@index([campaignId, isActive])
}
```

### Actualización del modelo User

```prisma
model User {
  // ... campos existentes

  // Gamificación
  points            Int               @default(0)
  currentRankId     String?
  currentRank       Rank?             @relation(fields: [currentRankId], references: [id])

  activities        Activity[]
  approvedActivities Activity[]       @relation("ActivityApprover")
  pointsTransactions PointsTransaction[]
  badges            UserBadge[]

  // Estadísticas
  totalActivities   Int               @default(0)
  currentStreak     Int               @default(0) // Días consecutivos con actividad
  longestStreak     Int               @default(0)
  lastActivityAt    DateTime?

  // ... resto del modelo
}
```

---

## 🔧 Implementación Backend

### Módulos a Crear

```
apps/backend/src/modules/
├── activities/
│   ├── dto/
│   │   ├── create-activity.dto.ts
│   │   ├── update-activity.dto.ts
│   │   ├── approve-activity.dto.ts
│   │   └── activity-filters.dto.ts
│   ├── activities.controller.ts
│   ├── activities.service.ts
│   ├── activity-types.service.ts
│   └── activities.module.ts
│
├── gamification/
│   ├── dto/
│   │   ├── leaderboard-filters.dto.ts
│   │   └── user-stats.dto.ts
│   ├── services/
│   │   ├── points.service.ts
│   │   ├── ranks.service.ts
│   │   ├── badges.service.ts
│   │   └── leaderboard.service.ts
│   ├── gamification.controller.ts
│   └── gamification.module.ts
│
└── statistics/
    ├── dto/
    │   └── stats-filters.dto.ts
    ├── statistics.controller.ts
    ├── statistics.service.ts
    └── statistics.module.ts
```

### Endpoints Clave

#### Activities Module

```
POST   /v1/campaigns/:campaignId/activities
GET    /v1/campaigns/:campaignId/activities
GET    /v1/campaigns/:campaignId/activities/:id
PATCH  /v1/campaigns/:campaignId/activities/:id
DELETE /v1/campaigns/:campaignId/activities/:id
POST   /v1/campaigns/:campaignId/activities/:id/approve
POST   /v1/campaigns/:campaignId/activities/:id/reject

GET    /v1/campaigns/:campaignId/activity-types
POST   /v1/campaigns/:campaignId/activity-types
```

#### Gamification Module

```
GET    /v1/campaigns/:campaignId/gamification/profile
GET    /v1/campaigns/:campaignId/gamification/leaderboard
GET    /v1/campaigns/:campaignId/gamification/ranks
GET    /v1/campaigns/:campaignId/gamification/badges
POST   /v1/campaigns/:campaignId/gamification/badges/:badgeId/check
```

---

## 🎨 Implementación Frontend

### Páginas a Crear

```
apps/web/src/app/(dashboard)/
├── actividades/
│   ├── page.tsx                 # Lista de actividades
│   ├── nueva/page.tsx           # Registrar nueva actividad
│   └── [id]/page.tsx            # Detalle de actividad
│
├── gamificacion/
│   ├── page.tsx                 # Dashboard de gamificación
│   ├── leaderboard/page.tsx     # Tabla de posiciones
│   └── insignias/page.tsx       # Galería de insignias
│
└── reportes/
    └── actividades/page.tsx     # Reportes de actividades
```

### Componentes a Crear

```
apps/web/src/components/
├── activities/
│   ├── ActivityCard.tsx
│   ├── ActivityList.tsx
│   ├── ActivityFormModal.tsx
│   ├── ActivityApprovalModal.tsx
│   └── ActivityTypeSelector.tsx
│
├── gamification/
│   ├── PointsWidget.tsx
│   ├── RankBadge.tsx
│   ├── ProgressBar.tsx
│   ├── LeaderboardTable.tsx
│   ├── BadgeCard.tsx
│   └── AchievementNotification.tsx
│
└── statistics/
    ├── StatsCard.tsx
    ├── ActivityChart.tsx
    └── TerritoryHeatmap.tsx (opcional)
```

---

## 📝 Flujos de Usuario

### Flujo 1: Registrar Actividad

1. Usuario navega a `/actividades/nueva`
2. Selecciona tipo de actividad del dropdown
3. Completa formulario:
   - Título
   - Descripción
   - Territorio (opcional)
   - Evidencia (fotos/videos - opcional)
   - Ubicación (GPS - opcional)
4. Sistema muestra puntos que ganará
5. Usuario confirma
6. Si requiere aprobación:
   - Estado = PENDING
   - Notificación a superior
7. Si no requiere aprobación:
   - Estado = APPROVED
   - Puntos otorgados inmediatamente
   - Actualización de rango si aplica
   - Verificación de insignias

### Flujo 2: Aprobar Actividad (Superior)

1. Superior recibe notificación
2. Navega a `/actividades`
3. Ve actividades pendientes
4. Click en actividad para ver detalle
5. Revisa evidencia y descripción
6. Aprueba o rechaza:
   - Si aprueba: Puntos otorgados, notificación al usuario
   - Si rechaza: Ingresa razón, notificación al usuario

### Flujo 3: Ver Leaderboard

1. Usuario navega a `/gamificacion/leaderboard`
2. Ve top 10 usuarios
3. Ve su posición actual
4. Filtra por:
   - Mi territorio
   - Mi equipo (subordinados)
   - Periodo (semana, mes, año, total)

---

## 🎯 Criterios de Aceptación

### Backend

- [ ] Todas las entidades de Prisma migradas
- [ ] CRUD completo de actividades
- [ ] Sistema de puntos funcional
- [ ] Cálculo automático de rangos
- [ ] Detección automática de insignias
- [ ] Leaderboard con paginación
- [ ] Tests unitarios (coverage > 70%)
- [ ] Documentación Swagger completa

### Frontend

- [ ] Página de actividades funcional
- [ ] Formulario de registro de actividades
- [ ] Dashboard de gamificación completo
- [ ] Leaderboard responsive
- [ ] Galería de insignias
- [ ] Notificaciones de logros
- [ ] Loading states y error handling
- [ ] Design responsive (mobile-first)

### Seguridad

- [ ] Validación de permisos por rol
- [ ] Auditoría de actividades críticas
- [ ] Prevención de fraude de puntos
- [ ] Rate limiting en endpoints sensibles

---

## 📊 Métricas de Éxito

1. **Backend**:
   - API response time < 200ms (p95)
   - Test coverage > 70%
   - Cero vulnerabilidades críticas

2. **Frontend**:
   - Lighthouse score > 90
   - First Contentful Paint < 1.5s
   - Time to Interactive < 3.5s

3. **Funcional**:
   - Usuario puede registrar actividad en < 30 segundos
   - Actividades aprobadas en < 5 minutos
   - Leaderboard actualizado en tiempo real

---

## 🔄 Próximos Pasos (Post Semana 3)

- **Semana 4**: Módulo de Eventos y Calendario
- **Semana 5**: Mensajería y Notificaciones (WhatsApp)
- **Semana 6**: Módulo Electoral (Testigos, Incidencias, PWA)
- **Semana 7**: Reportes y Analytics Avanzados
- **Semana 8**: Testing, Optimización, Deployment

---

**Última actualización**: Preparación Semana 3
**Autor**: ArmaRedes Team
**Status**: 📝 En Planificación
