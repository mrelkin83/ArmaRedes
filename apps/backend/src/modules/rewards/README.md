# Rewards Module

Módulo completo de gestión de premios y recompensas para campañas políticas.

## Características

- CRUD completo de premios (rewards)
- Sistema de reclamos con validación de puntos e inventario
- Estados de reclamos: PENDING, APPROVED, DELIVERED, REJECTED
- Integración con el sistema de puntos (deducción y devolución automática)
- Control de inventario
- Estadísticas de premios y reclamos

## Estructura

```
rewards/
├── dto/
│   ├── create-reward.dto.ts      # Validación para crear premio
│   ├── update-reward.dto.ts      # Validación para actualizar premio
│   ├── claim-reward.dto.ts       # Validación para reclamar premio
│   ├── update-claim.dto.ts       # Validación para actualizar estado de reclamo
│   └── index.ts
├── rewards.service.ts            # Lógica de negocio
├── rewards.controller.ts         # Endpoints REST
├── rewards.module.ts             # Módulo NestJS
└── index.ts
```

## Endpoints API

### Premios (Rewards)

#### `POST /campaigns/:campaignId/rewards`
Crear un nuevo premio (solo CAMPAIGN_ADMIN).

**Request Body:**
```json
{
  "name": "Camiseta de campaña",
  "description": "Camiseta oficial con logo bordado",
  "type": "PRIZE",
  "pointsCost": 500,
  "inventory": 100,
  "image": "https://example.com/reward.jpg",
  "isActive": true
}
```

**Response (201):**
```json
{
  "id": "clxxx-reward-id",
  "name": "Camiseta de campaña",
  "description": "Camiseta oficial con logo bordado",
  "type": "PRIZE",
  "pointsCost": 500,
  "inventory": 100,
  "image": "https://example.com/reward.jpg",
  "isActive": true,
  "createdAt": "2024-01-15T10:00:00Z"
}
```

#### `GET /campaigns/:campaignId/rewards`
Listar todos los premios.

**Query Parameters:**
- `isActive` (optional): `true` | `false`

**Response (200):**
```json
[
  {
    "id": "clxxx-reward-id",
    "name": "Camiseta de campaña",
    "type": "PRIZE",
    "pointsCost": 500,
    "inventory": 100,
    "image": "https://example.com/reward.jpg",
    "isActive": true,
    "claimsCount": 15,
    "availableInventory": 85,
    "createdAt": "2024-01-15T10:00:00Z"
  }
]
```

#### `GET /campaigns/:campaignId/rewards/available`
Obtener premios disponibles para el usuario actual (con suficientes puntos e inventario).

**Response (200):**
```json
[
  {
    "id": "clxxx-reward-id",
    "name": "Camiseta de campaña",
    "type": "PRIZE",
    "pointsCost": 500,
    "availableInventory": 85
  }
]
```

#### `GET /campaigns/:campaignId/rewards/stats`
Obtener estadísticas de premios y reclamos (solo ADMIN).

**Response (200):**
```json
{
  "totalRewards": 10,
  "activeRewards": 8,
  "totalClaims": 156,
  "pendingClaims": 12,
  "claimsByStatus": {
    "PENDING": 12,
    "APPROVED": 100,
    "DELIVERED": 40,
    "REJECTED": 4
  },
  "topRewards": [
    {
      "id": "clxxx-reward-1",
      "name": "Camiseta de campaña",
      "pointsCost": 500,
      "claimsCount": 45
    }
  ]
}
```

#### `GET /campaigns/:campaignId/rewards/:id`
Obtener un premio por ID.

**Response (200):**
```json
{
  "id": "clxxx-reward-id",
  "name": "Camiseta de campaña",
  "description": "Camiseta oficial con logo bordado",
  "type": "PRIZE",
  "pointsCost": 500,
  "inventory": 100,
  "image": "https://example.com/reward.jpg",
  "isActive": true,
  "claimsCount": 15,
  "availableInventory": 85,
  "createdAt": "2024-01-15T10:00:00Z"
}
```

#### `PATCH /campaigns/:campaignId/rewards/:id`
Actualizar un premio (solo CAMPAIGN_ADMIN).

**Request Body:**
```json
{
  "pointsCost": 450,
  "inventory": 150
}
```

#### `DELETE /campaigns/:campaignId/rewards/:id`
Eliminar un premio - lo marca como inactivo (solo CAMPAIGN_ADMIN).

**Response (200):**
```json
{
  "message": "Premio marcado como inactivo exitosamente",
  "reward": { ... }
}
```

### Reclamos (Claims)

#### `POST /campaigns/:campaignId/rewards/:id/claim`
Reclamar un premio.

**Request Body:**
```json
{
  "deliveryAddress": "Calle 50 #45-23, Medellín",
  "notes": "Prefiero talla M",
  "metadata": {
    "size": "M",
    "color": "blue"
  }
}
```

**Response (201):**
```json
{
  "id": "clxxx-claim-id",
  "userId": "clxxx-user-id",
  "rewardId": "clxxx-reward-id",
  "status": "PENDING",
  "claimedAt": "2024-01-15T10:30:00Z",
  "deliveryAddress": "Calle 50 #45-23, Medellín",
  "notes": "Prefiero talla M",
  "reward": {
    "name": "Camiseta de campaña",
    "pointsCost": 500
  },
  "user": {
    "fullName": "Juan Pérez",
    "points": 1500
  }
}
```

**Errores comunes:**
- `400 Bad Request`: Puntos insuficientes o premio sin inventario
- `404 Not Found`: Premio no encontrado

#### `GET /campaigns/:campaignId/rewards/claims/my-claims`
Obtener mis reclamos de premios.

**Response (200):**
```json
[
  {
    "id": "clxxx-claim-id",
    "status": "PENDING",
    "claimedAt": "2024-01-15T10:30:00Z",
    "deliveryAddress": "Calle 50 #45-23, Medellín",
    "reward": {
      "id": "clxxx-reward-id",
      "name": "Camiseta de campaña",
      "type": "PRIZE",
      "pointsCost": 500,
      "image": "https://example.com/reward.jpg"
    }
  }
]
```

#### `GET /campaigns/:campaignId/rewards/claims`
Obtener todos los reclamos (solo ADMIN/COORDINADOR).

**Query Parameters:**
- `status` (optional): `PENDING` | `APPROVED` | `DELIVERED` | `REJECTED`

**Response (200):**
```json
[
  {
    "id": "clxxx-claim-id",
    "status": "PENDING",
    "claimedAt": "2024-01-15T10:30:00Z",
    "deliveryAddress": "Calle 50 #45-23, Medellín",
    "reward": {
      "name": "Camiseta de campaña",
      "pointsCost": 500
    },
    "user": {
      "id": "clxxx-user-id",
      "fullName": "Juan Pérez",
      "email": "juan@example.com",
      "phone": "+57 300 123 4567"
    }
  }
]
```

#### `GET /campaigns/:campaignId/rewards/claims/:claimId`
Obtener un reclamo específico.

#### `PATCH /campaigns/:campaignId/rewards/claims/:claimId`
Actualizar el estado de un reclamo (solo ADMIN/COORDINADOR).

**Request Body:**
```json
{
  "status": "APPROVED",
  "adminNotes": "Premio aprobado, será enviado en 3-5 días hábiles"
}
```

**Para rechazar:**
```json
{
  "status": "REJECTED",
  "rejectionReason": "Inventario agotado"
}
```

**Nota:** Al rechazar, los puntos se devuelven automáticamente al usuario.

## Tipos de Premios (RewardType)

- `BADGE`: Insignias o reconocimientos digitales
- `PRIZE`: Premios físicos (camisetas, gorras, etc.)
- `RECOGNITION`: Reconocimientos especiales

## Estados de Reclamo (ClaimStatus)

- `PENDING`: Reclamo pendiente de revisión
- `APPROVED`: Reclamo aprobado, en proceso de entrega
- `DELIVERED`: Premio entregado al usuario
- `REJECTED`: Reclamo rechazado (puntos devueltos automáticamente)

## Flujo de Reclamo

1. Usuario consulta premios disponibles (`GET /rewards/available`)
2. Usuario reclama un premio (`POST /rewards/:id/claim`)
   - Se validan puntos suficientes
   - Se valida inventario disponible
   - Se deducen los puntos automáticamente
   - Se crea el reclamo en estado PENDING
3. Admin revisa reclamos pendientes (`GET /rewards/claims?status=PENDING`)
4. Admin actualiza el estado:
   - **APPROVED**: Premio en proceso de entrega
   - **DELIVERED**: Premio entregado (se marca deliveredAt)
   - **REJECTED**: Puntos se devuelven automáticamente

## Integración con Puntos

El módulo se integra automáticamente con `PointsService`:

- **Al reclamar**: Deduce puntos usando `PointsTransactionType.REWARD_CLAIMED`
- **Al rechazar**: Devuelve puntos usando `PointsTransactionType.REWARD_REFUND`

## Validaciones

- No se pueden eliminar premios con reclamos pendientes
- No se puede reclamar un premio con puntos insuficientes
- No se puede reclamar un premio sin inventario disponible
- Al rechazar un reclamo, se debe proporcionar una razón

## Uso en el Código

```typescript
import { RewardsService } from './modules/rewards';

// En un controlador o servicio
constructor(private rewardsService: RewardsService) {}

// Obtener premios disponibles para un usuario
const availableRewards = await this.rewardsService.getAvailableRewards(userId);

// Reclamar un premio
const claim = await this.rewardsService.claimReward(userId, {
  rewardId: 'reward-id',
  deliveryAddress: 'Dirección de entrega',
  notes: 'Notas opcionales',
});

// Actualizar estado de reclamo
const updated = await this.rewardsService.updateClaimStatus(claimId, {
  status: ClaimStatus.APPROVED,
  adminNotes: 'Premio aprobado',
});
```

## Permisos Requeridos

- **CAMPAIGN_ADMIN**: CRUD de premios
- **COORDINADOR**: Ver y gestionar reclamos
- **Todos los usuarios autenticados**: Ver premios, reclamar premios, ver sus propios reclamos
