# Arquitectura del Módulo Rewards

## Diagrama de Flujo del Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                        REWARDS MODULE                            │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│                 │         │                  │         │                 │
│  Frontend/API   │────────▶│  Controller      │────────▶│  Service        │
│                 │         │  (REST)          │         │  (Business)     │
└─────────────────┘         └──────────────────┘         └─────────────────┘
                                    │                            │
                                    │                            │
                                    ▼                            ▼
                            ┌──────────────┐           ┌─────────────────┐
                            │              │           │                 │
                            │  Guards      │           │  DTOs           │
                            │  (Auth)      │           │  (Validation)   │
                            └──────────────┘           └─────────────────┘
                                                               │
                                                               │
                                                               ▼
                                                   ┌─────────────────────┐
                                                   │                     │
                                                   │  Prisma Service     │
                                                   │  (Database)         │
                                                   └─────────────────────┘
                                                               │
                                    ┌──────────────────────────┼──────────────────────────┐
                                    │                          │                          │
                                    ▼                          ▼                          ▼
                            ┌──────────────┐         ┌──────────────┐         ┌──────────────┐
                            │              │         │              │         │              │
                            │  Rewards     │         │ RewardClaims │         │  Users       │
                            │  Table       │         │  Table       │         │  Table       │
                            └──────────────┘         └──────────────┘         └──────────────┘
```

## Diagrama de Componentes

```
┌───────────────────────────────────────────────────────────────────────────┐
│                           RewardsModule                                   │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                       RewardsController                          │    │
│  ├─────────────────────────────────────────────────────────────────┤    │
│  │                                                                  │    │
│  │  POST   /rewards                    - Crear premio              │    │
│  │  GET    /rewards                    - Listar premios            │    │
│  │  GET    /rewards/available          - Premios disponibles       │    │
│  │  GET    /rewards/stats              - Estadísticas              │    │
│  │  GET    /rewards/:id                - Obtener premio            │    │
│  │  PATCH  /rewards/:id                - Actualizar premio         │    │
│  │  DELETE /rewards/:id                - Eliminar premio           │    │
│  │  POST   /rewards/:id/claim          - Reclamar premio           │    │
│  │  GET    /rewards/claims/my-claims   - Mis reclamos              │    │
│  │  GET    /rewards/claims             - Todos los reclamos        │    │
│  │  GET    /rewards/claims/:id         - Obtener reclamo           │    │
│  │  PATCH  /rewards/claims/:id         - Actualizar reclamo        │    │
│  │                                                                  │    │
│  └──────────────────────────┬───────────────────────────────────────┘    │
│                             │                                            │
│                             ▼                                            │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                       RewardsService                             │    │
│  ├─────────────────────────────────────────────────────────────────┤    │
│  │                                                                  │    │
│  │  • create()                - Crear premio                       │    │
│  │  • findAll()               - Listar premios                     │    │
│  │  • findOne()               - Obtener premio                     │    │
│  │  • update()                - Actualizar premio                  │    │
│  │  • remove()                - Soft delete premio                 │    │
│  │  • getAvailableRewards()   - Premios disponibles para usuario   │    │
│  │  • claimReward()           - Reclamar premio                    │    │
│  │  • getMyClaims()           - Reclamos del usuario               │    │
│  │  • getAllClaims()          - Todos los reclamos                 │    │
│  │  • findOneClaim()          - Obtener reclamo                    │    │
│  │  • updateClaimStatus()     - Actualizar estado reclamo          │    │
│  │  • getRewardsStats()       - Estadísticas                       │    │
│  │  • deductPoints()          - Deducir puntos al usuario          │    │
│  │                                                                  │    │
│  └──────────────────────────┬───────────────────────────────────────┘    │
│                             │                                            │
│                             ▼                                            │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                          DTOs                                    │    │
│  ├─────────────────────────────────────────────────────────────────┤    │
│  │                                                                  │    │
│  │  • CreateRewardDto         - Validación crear premio            │    │
│  │  • UpdateRewardDto         - Validación actualizar premio       │    │
│  │  • ClaimRewardDto          - Validación reclamar premio         │    │
│  │  • UpdateClaimDto          - Validación actualizar reclamo      │    │
│  │  • RewardType (enum)       - BADGE, PRIZE, RECOGNITION          │    │
│  │  • ClaimStatus (enum)      - PENDING, APPROVED, DELIVERED, ...  │    │
│  │                                                                  │    │
│  └──────────────────────────────────────────────────────────────────┘    │
│                                                                           │
│  Dependencies:                                                            │
│  • PrismaModule         - Database access                                │
│  • GamificationModule   - Points management (PointsService)              │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

## Diagrama de Secuencia - Reclamar Premio

```
Usuario          Controller       Service          Prisma          PointsService
  │                  │               │                │                  │
  │   POST /claim    │               │                │                  │
  ├─────────────────▶│               │                │                  │
  │                  │  claimReward()│                │                  │
  │                  ├──────────────▶│                │                  │
  │                  │               │  findOne()     │                  │
  │                  │               ├───────────────▶│                  │
  │                  │               │◀───────────────┤                  │
  │                  │               │                │                  │
  │                  │               │  Validar puntos                   │
  │                  │               │  e inventario  │                  │
  │                  │               │                │                  │
  │                  │               │  $transaction  │                  │
  │                  │               ├───────────────▶│                  │
  │                  │               │                │                  │
  │                  │               │  create claim  │                  │
  │                  │               │                │                  │
  │                  │               │               deductPoints()      │
  │                  │               ├──────────────────────────────────▶│
  │                  │               │                │                  │
  │                  │               │                │  create transaction
  │                  │               │                │  update user     │
  │                  │               │◀──────────────────────────────────┤
  │                  │               │◀───────────────┤                  │
  │                  │◀──────────────┤                │                  │
  │◀─────────────────┤               │                │                  │
  │   200 OK         │               │                │                  │
  │   {claim}        │               │                │                  │
  │                  │               │                │                  │
```

## Diagrama de Secuencia - Actualizar Estado de Reclamo

```
Admin            Controller       Service          Prisma          PointsService
  │                  │               │                │                  │
  │  PATCH /claims   │               │                │                  │
  ├─────────────────▶│               │                │                  │
  │                  │ updateStatus()│                │                  │
  │                  ├──────────────▶│                │                  │
  │                  │               │ findOneClaim() │                  │
  │                  │               ├───────────────▶│                  │
  │                  │               │◀───────────────┤                  │
  │                  │               │                │                  │
  │                  │               │  Si REJECTED:  │                  │
  │                  │               │  awardPoints() │                  │
  │                  │               ├──────────────────────────────────▶│
  │                  │               │                │   Devolver puntos│
  │                  │               │◀──────────────────────────────────┤
  │                  │               │                │                  │
  │                  │               │  update claim  │                  │
  │                  │               ├───────────────▶│                  │
  │                  │               │◀───────────────┤                  │
  │                  │◀──────────────┤                │                  │
  │◀─────────────────┤               │                │                  │
  │   200 OK         │               │                │                  │
  │   {updatedClaim} │               │                │                  │
  │                  │               │                │                  │
```

## Diagrama de Base de Datos

```
┌─────────────────────┐         ┌──────────────────────┐         ┌─────────────────────┐
│      Reward         │         │    RewardClaim       │         │       User          │
├─────────────────────┤         ├──────────────────────┤         ├─────────────────────┤
│ id (PK)             │◀───────┐│ id (PK)              │┌───────▶│ id (PK)             │
│ name                │        ││ userId (FK) ─────────┤│        │ email               │
│ description         │        ││ rewardId (FK)        ││        │ fullName            │
│ type                │        │└──────────────────────┘│        │ points              │
│ pointsCost          │        │ status                 │        │ ...                 │
│ inventory           │        │ claimedAt              │        └─────────────────────┘
│ image               │        │ deliveredAt            │
│ isActive            │        │ deliveryAddress        │
│ createdAt           │        │ notes                  │
└─────────────────────┘        │ metadata               │
                               │ adminNotes             │
                               │ rejectionReason        │
                               └────────────────────────┘

Relaciones:
• Reward 1:N RewardClaim  (Un premio puede tener muchos reclamos)
• User 1:N RewardClaim    (Un usuario puede tener muchos reclamos)
```

## Flujo de Estados de Reclamo

```
                    ┌─────────────┐
                    │   PENDING   │
                    └──────┬──────┘
                           │
                           │
            ┌──────────────┼──────────────┐
            │              │              │
            ▼              ▼              ▼
    ┌──────────┐   ┌──────────┐   ┌──────────┐
    │ APPROVED │   │ REJECTED │   │          │
    └─────┬────┘   └────┬─────┘   │  (Admin  │
          │             │          │  puede   │
          │             │          │  cambiar)│
          ▼             ▼          │          │
    ┌──────────┐   ┌──────────┐   │          │
    │DELIVERED │   │ (Puntos  │   │          │
    │          │   │devueltos)│   │          │
    └──────────┘   └──────────┘   └──────────┘

Estados:
• PENDING    - Recién creado, pendiente de aprobación
• APPROVED   - Aprobado, en proceso de entrega
• DELIVERED  - Premio entregado al usuario
• REJECTED   - Rechazado, puntos devueltos automáticamente
```

## Integración con Otros Módulos

```
┌─────────────────────────────────────────────────────────────────────┐
│                          RewardsModule                              │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                ┌───────────────┼───────────────┐
                │               │               │
                ▼               ▼               ▼
    ┌──────────────────┐  ┌──────────────┐  ┌──────────────┐
    │ GamificationModule│  │ PrismaModule │  │  AuthModule  │
    └──────────────────┘  └──────────────┘  └──────────────┘
              │                    │                 │
              │                    │                 │
    ┌─────────▼─────────┐         │       ┌─────────▼──────────┐
    │  PointsService    │         │       │  JwtAuthGuard      │
    ├───────────────────┤         │       │  RolesGuard        │
    │ • awardPoints()   │         │       └────────────────────┘
    │ • deductPoints()  │         │
    └───────────────────┘         │
                                  │
                        ┌─────────▼──────────┐
                        │  Database          │
                        ├────────────────────┤
                        │ • Reward           │
                        │ • RewardClaim      │
                        │ • User             │
                        │ • PointsTransaction│
                        └────────────────────┘
```

## Resumen de Métricas

```
┌────────────────────────────────────────────────────────────┐
│                     Module Metrics                         │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Total Files:                14                           │
│  Total Lines of Code:        ~1,151                       │
│                                                            │
│  TypeScript Files:           8                            │
│  Test Files:                 1                            │
│  Documentation Files:        5                            │
│                                                            │
│  DTOs:                       4                            │
│  Services:                   1                            │
│  Controllers:                1                            │
│  Modules:                    1                            │
│                                                            │
│  API Endpoints:              12                           │
│  Service Methods:            12                           │
│  Database Models Used:       3 (Reward, RewardClaim, User)│
│                                                            │
│  Enums:                      2 (RewardType, ClaimStatus)  │
│  Guards:                     2 (JwtAuthGuard, RolesGuard) │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## Stack Tecnológico

```
┌─────────────────────────────────────────────────────────────┐
│                    Technology Stack                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Framework:           NestJS 10.x                           │
│  Language:            TypeScript 5.x                        │
│  ORM:                 Prisma 5.x                            │
│  Database:            PostgreSQL 15.x                       │
│  Validation:          class-validator, class-transformer    │
│  Documentation:       Swagger / OpenAPI 3.0                 │
│  Testing:             Jest                                  │
│                                                             │
│  Patterns:                                                  │
│  • Dependency Injection                                     │
│  • Repository Pattern (via Prisma)                          │
│  • DTO Pattern                                              │
│  • Guard Pattern (Authentication/Authorization)             │
│  • Service Layer Pattern                                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```
