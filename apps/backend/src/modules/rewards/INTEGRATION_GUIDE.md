# Guía de Integración - Módulo Rewards

## Paso 1: Verificar Estructura

Todos los archivos del módulo ya están creados en:
```
C:\ArmaRedes\apps\backend\src\modules\rewards\
```

## Paso 2: Actualizar App Module

Agregar el módulo de Rewards al módulo principal de la aplicación.

**Archivo: C:\ArmaRedes\apps\backend\src\app.module.ts**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ActivitiesModule } from './modules/activities/activities.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { TerritoriesModule } from './modules/territories/territories.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { RewardsModule } from './modules/rewards/rewards.module'; // <-- AGREGAR ESTA LÍNEA
import { PrismaModule } from './database/prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ActivitiesModule,
    GamificationModule,
    TerritoriesModule,
    CampaignsModule,
    RewardsModule, // <-- AGREGAR ESTA LÍNEA
  ],
})
export class AppModule {}
```

## Paso 3: Ejecutar Migración de Base de Datos

Los cambios en el schema de Prisma necesitan aplicarse a la base de datos.

```bash
cd C:\ArmaRedes\apps\backend

# Crear y aplicar la migración
npx prisma migrate dev --name add_reward_claim_fields

# Generar el cliente de Prisma actualizado
npx prisma generate
```

La migración creará:
- Nuevos campos en la tabla `reward_claims`: `deliveryAddress`, `notes`, `metadata`, `adminNotes`, `rejectionReason`
- Nuevos valores en el enum `PointsTransactionType`: `REWARD_CLAIMED`, `REWARD_REFUND`
- Relación entre `User` y `RewardClaim`

## Paso 4: Verificar Compilación

```bash
# Verificar que no haya errores de compilación
npm run build

# O solo verificar tipos
npx tsc --noEmit
```

## Paso 5: Ejecutar Tests

```bash
# Ejecutar tests del módulo
npm test rewards.service.spec.ts

# O todos los tests
npm test
```

## Paso 6: Poblar Datos de Prueba (Opcional)

Crear algunos premios de ejemplo para testing:

**Crear archivo: C:\ArmaRedes\apps\backend\prisma\seed-rewards.ts**

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedRewards() {
  console.log('Creando premios de ejemplo...');

  const rewards = await Promise.all([
    prisma.reward.create({
      data: {
        name: 'Camiseta Oficial de Campaña',
        description: 'Camiseta 100% algodón con logo bordado, disponible en varias tallas',
        type: 'PRIZE',
        pointsCost: 500,
        inventory: 200,
        image: 'https://via.placeholder.com/300x300?text=Camiseta',
        isActive: true,
      },
    }),
    prisma.reward.create({
      data: {
        name: 'Gorra de Campaña',
        description: 'Gorra ajustable con logo bordado',
        type: 'PRIZE',
        pointsCost: 300,
        inventory: 150,
        image: 'https://via.placeholder.com/300x300?text=Gorra',
        isActive: true,
      },
    }),
    prisma.reward.create({
      data: {
        name: 'Activista del Mes',
        description: 'Reconocimiento especial como Activista Destacado del Mes',
        type: 'RECOGNITION',
        pointsCost: 1000,
        inventory: null, // Ilimitado
        isActive: true,
      },
    }),
    prisma.reward.create({
      data: {
        name: 'Insignia Líder Comunitario',
        description: 'Insignia digital para líderes destacados en su comunidad',
        type: 'BADGE',
        pointsCost: 750,
        inventory: null,
        isActive: true,
      },
    }),
    prisma.reward.create({
      data: {
        name: 'Kit de Activista',
        description: 'Kit completo: camiseta, gorra, morral y material de campaña',
        type: 'PRIZE',
        pointsCost: 1500,
        inventory: 50,
        image: 'https://via.placeholder.com/300x300?text=Kit',
        isActive: true,
      },
    }),
  ]);

  console.log(`✓ Creados ${rewards.length} premios`);
  return rewards;
}

seedRewards()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

Ejecutar el seed:
```bash
npx ts-node prisma/seed-rewards.ts
```

## Paso 7: Iniciar Servidor y Probar

```bash
# Iniciar en modo desarrollo
npm run start:dev
```

### Probar Endpoints

#### 1. Listar Premios
```bash
curl http://localhost:3000/campaigns/CAMPAIGN_ID/rewards
```

#### 2. Crear Premio (requiere autenticación como ADMIN)
```bash
curl -X POST http://localhost:3000/campaigns/CAMPAIGN_ID/rewards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Premio de Prueba",
    "description": "Descripción del premio",
    "type": "PRIZE",
    "pointsCost": 100,
    "inventory": 10,
    "isActive": true
  }'
```

#### 3. Ver Premios Disponibles para Usuario
```bash
curl http://localhost:3000/campaigns/CAMPAIGN_ID/rewards/available \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### 4. Reclamar Premio
```bash
curl -X POST http://localhost:3000/campaigns/CAMPAIGN_ID/rewards/REWARD_ID/claim \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "deliveryAddress": "Calle 50 #45-23, Medellín",
    "notes": "Talla: M",
    "metadata": {
      "size": "M",
      "color": "blue"
    }
  }'
```

#### 5. Ver Mis Reclamos
```bash
curl http://localhost:3000/campaigns/CAMPAIGN_ID/rewards/claims/my-claims \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### 6. Ver Estadísticas (Admin)
```bash
curl http://localhost:3000/campaigns/CAMPAIGN_ID/rewards/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Paso 8: Documentación Swagger

El módulo se integra automáticamente con Swagger. Acceder a:
```
http://localhost:3000/api
```

Allí encontrarás:
- Todos los endpoints documentados
- Esquemas de DTOs
- Ejemplos de request/response
- Posibilidad de probar endpoints directamente

## Paso 9: Habilitar Guards de Seguridad

Una vez que el sistema de autenticación esté funcionando, descomentar los guards en el controller:

**Archivo: C:\ArmaRedes\apps\backend\src\modules\rewards\rewards.controller.ts**

```typescript
// Descomentar estas líneas:
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

// Y los decoradores en la clase:
@UseGuards(JwtAuthGuard, RolesGuard)

// Y los decoradores en los métodos según corresponda:
@Roles(Role.CAMPAIGN_ADMIN)
```

## Paso 10: Monitoreo y Logs

Agregar logging para monitorear el uso del módulo:

```typescript
import { Logger } from '@nestjs/common';

export class RewardsService {
  private readonly logger = new Logger(RewardsService.name);

  async claimReward(userId: string, claimRewardDto: ClaimRewardDto) {
    this.logger.log(`User ${userId} claiming reward ${claimRewardDto.rewardId}`);
    // ... resto del código
  }
}
```

## Verificación Final

Checklist de integración:

- [ ] Módulo importado en app.module.ts
- [ ] Migración de base de datos ejecutada
- [ ] Cliente de Prisma regenerado
- [ ] Compilación exitosa (npm run build)
- [ ] Tests pasando (npm test)
- [ ] Servidor iniciado sin errores
- [ ] Endpoints respondiendo correctamente
- [ ] Swagger documentando correctamente
- [ ] Guards de seguridad configurados (cuando aplique)

## Troubleshooting

### Error: "Cannot find module './modules/rewards'"
**Solución:** Verificar que todos los archivos estén en la ubicación correcta.

### Error: "Type 'RewardType' is not assignable..."
**Solución:** Ejecutar `npx prisma generate` para regenerar el cliente.

### Error: "Column 'deliveryAddress' does not exist"
**Solución:** Ejecutar la migración de base de datos: `npx prisma migrate dev`

### Error: "PointsService is not defined"
**Solución:** Verificar que GamificationModule esté importado y exporte PointsService.

### Los endpoints no aparecen en Swagger
**Solución:** Verificar que el módulo esté importado en app.module.ts

## Próximas Mejoras

1. **Notificaciones**
   - Email cuando se aprueba/rechaza un reclamo
   - Notificaciones push en la app móvil

2. **Analytics**
   - Dashboard de premios más reclamados
   - Tendencias de reclamos por período
   - Valor total de puntos canjeados

3. **Workflows Avanzados**
   - Múltiples niveles de aprobación
   - Tracking de envíos (integración con courier)
   - QR codes para validación de entrega

4. **Mejoras de UX**
   - Imágenes de premios en CDN
   - Preview de premios antes de reclamar
   - Wish list de premios

## Soporte

Para más información, consultar:
- **README.md** - Documentación completa del módulo
- **EXAMPLES.md** - 10 ejemplos prácticos de uso
- **IMPLEMENTATION_SUMMARY.md** - Resumen técnico de la implementación
