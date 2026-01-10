# Ejemplos de Uso del Módulo Rewards

## Ejemplo 1: Crear Premios para la Campaña

```typescript
// Como CAMPAIGN_ADMIN
import { RewardsService } from './modules/rewards';
import { RewardType } from './modules/rewards/dto';

// Crear una camiseta como premio
const camiseta = await rewardsService.create({
  name: 'Camiseta Oficial de Campaña',
  description: 'Camiseta 100% algodón con logo bordado, disponible en varias tallas',
  type: RewardType.PRIZE,
  pointsCost: 500,
  inventory: 200,
  image: 'https://cdn.example.com/rewards/camiseta.jpg',
  isActive: true,
});

// Crear un reconocimiento especial
const reconocimiento = await rewardsService.create({
  name: 'Activista del Mes',
  description: 'Reconocimiento especial para el activista más destacado',
  type: RewardType.RECOGNITION,
  pointsCost: 1000,
  inventory: null, // Ilimitado
  isActive: true,
});

// Crear una insignia digital
const insignia = await rewardsService.create({
  name: 'Líder Comunitario',
  description: 'Insignia digital para líderes destacados',
  type: RewardType.BADGE,
  pointsCost: 750,
  inventory: null,
  isActive: true,
});
```

## Ejemplo 2: Usuario Consulta y Reclama un Premio

```typescript
// Usuario consulta sus puntos actuales
const userId = 'clxxx-user-id';

// Ver premios disponibles (solo los que puede reclamar)
const premiosDisponibles = await rewardsService.getAvailableRewards(userId);
console.log('Premios que puedes reclamar:', premiosDisponibles);

// Ver todos los premios (incluye los que no puede reclamar aún)
const todosPremios = await rewardsService.findAll(true);

// Reclamar una camiseta
try {
  const reclamo = await rewardsService.claimReward(userId, {
    rewardId: 'clxxx-reward-camiseta',
    deliveryAddress: 'Calle 50 #45-23, Apto 301, Medellín, Antioquia',
    notes: 'Talla: M, Color: Azul',
    metadata: {
      size: 'M',
      color: 'blue',
      contactPhone: '+57 300 123 4567',
    },
  });

  console.log('Premio reclamado exitosamente!', reclamo);
  // Puntos fueron deducidos automáticamente
} catch (error) {
  if (error.status === 400) {
    console.error('Error al reclamar:', error.message);
    // Posibles errores:
    // - No tienes suficientes puntos
    // - Este premio no tiene inventario disponible
    // - Este premio no está disponible actualmente
  }
}

// Ver mis reclamos
const misReclamos = await rewardsService.getMyClaims(userId);
console.log('Mis reclamos:', misReclamos);
```

## Ejemplo 3: Administrador Gestiona Reclamos

```typescript
// Ver reclamos pendientes
const reclamosPendientes = await rewardsService.getAllClaims('PENDING');
console.log('Reclamos por aprobar:', reclamosPendientes.length);

// Aprobar un reclamo
const claimId = 'clxxx-claim-id';
const reclamoAprobado = await rewardsService.updateClaimStatus(claimId, {
  status: ClaimStatus.APPROVED,
  adminNotes: 'Premio aprobado. Será enviado por Servientrega en 3-5 días hábiles.',
});

// Marcar como entregado
const reclamoEntregado = await rewardsService.updateClaimStatus(claimId, {
  status: ClaimStatus.DELIVERED,
  adminNotes: 'Entregado exitosamente. Guía #123456789',
});

// Rechazar un reclamo (devuelve puntos automáticamente)
const reclamoRechazado = await rewardsService.updateClaimStatus(claimId, {
  status: ClaimStatus.REJECTED,
  rejectionReason: 'Inventario agotado. Recibirás tus puntos de vuelta.',
  adminNotes: 'Contactar al usuario para ofrecerle premio alternativo.',
});
// Los puntos se devuelven automáticamente al usuario
```

## Ejemplo 4: Estadísticas y Reportes

```typescript
// Obtener estadísticas generales
const stats = await rewardsService.getRewardsStats();
console.log('Estadísticas:', {
  totalRewards: stats.totalRewards,
  activeRewards: stats.activeRewards,
  totalClaims: stats.totalClaims,
  pendingClaims: stats.pendingClaims,
  claimsByStatus: stats.claimsByStatus,
  topRewards: stats.topRewards,
});

// Premios más populares
console.log('Top 5 premios más reclamados:', stats.topRewards);

// Filtrar reclamos por estado
const reclamosAprobados = await rewardsService.getAllClaims('APPROVED');
const reclamosEntregados = await rewardsService.getAllClaims('DELIVERED');
const reclamosRechazados = await rewardsService.getAllClaims('REJECTED');
```

## Ejemplo 5: Actualizar Inventario de un Premio

```typescript
// Reducir precio de un premio para promoción
const premioActualizado = await rewardsService.update('clxxx-reward-id', {
  pointsCost: 400, // Antes era 500
  description: 'Camiseta oficial - PROMOCIÓN ESPECIAL 20% OFF',
});

// Aumentar inventario cuando llega nuevo stock
const premioConMasInventario = await rewardsService.update('clxxx-reward-id', {
  inventory: 300, // Antes era 200
});

// Desactivar un premio temporalmente
const premioDesactivado = await rewardsService.update('clxxx-reward-id', {
  isActive: false,
});

// Reactivar un premio
const premioReactivado = await rewardsService.update('clxxx-reward-id', {
  isActive: true,
});
```

## Ejemplo 6: Eliminar un Premio

```typescript
// Intentar eliminar (marca como inactivo)
try {
  const resultado = await rewardsService.remove('clxxx-reward-id');
  console.log(resultado.message);
  // "Premio marcado como inactivo exitosamente"
} catch (error) {
  if (error.status === 400) {
    console.error('No se puede eliminar: tiene reclamos pendientes');
    // Solución: Primero gestionar todos los reclamos pendientes
  }
}
```

## Ejemplo 7: Flujo Completo de Reclamo

```typescript
async function flujoCompletoReclamo(userId: string, rewardId: string) {
  // 1. Verificar si el usuario puede reclamar el premio
  const premiosDisponibles = await rewardsService.getAvailableRewards(userId);
  const puedeReclamar = premiosDisponibles.some(p => p.id === rewardId);

  if (!puedeReclamar) {
    throw new Error('No puedes reclamar este premio');
  }

  // 2. Obtener detalles del premio
  const premio = await rewardsService.findOne(rewardId);
  console.log(`Premio: ${premio.name}, Costo: ${premio.pointsCost} puntos`);

  // 3. Reclamar el premio
  const reclamo = await rewardsService.claimReward(userId, {
    rewardId,
    deliveryAddress: 'Dirección de entrega',
    notes: 'Notas adicionales',
  });

  console.log('Reclamo creado:', reclamo.id);
  console.log('Estado:', reclamo.status); // PENDING

  // 4. Simular aprobación por admin (en otro flujo)
  // ...esperar aprobación...

  // 5. Usuario verifica estado de su reclamo
  const misReclamos = await rewardsService.getMyClaims(userId);
  const miReclamo = misReclamos.find(c => c.id === reclamo.id);

  console.log('Estado actual:', miReclamo.status);
  if (miReclamo.status === ClaimStatus.DELIVERED) {
    console.log('¡Premio entregado!', miReclamo.deliveredAt);
  }
}
```

## Ejemplo 8: Sistema de Notificaciones (Integración)

```typescript
// Después de reclamar un premio
const reclamo = await rewardsService.claimReward(userId, claimDto);

// Enviar notificación al usuario
await notificationsService.send({
  userId,
  type: 'REWARD_CLAIMED',
  title: '¡Premio reclamado!',
  message: `Has reclamado: ${reclamo.reward.name}`,
  data: { claimId: reclamo.id },
});

// Enviar notificación a administradores
await notificationsService.sendToAdmins({
  type: 'NEW_CLAIM',
  title: 'Nuevo reclamo de premio',
  message: `${reclamo.user.fullName} reclamó: ${reclamo.reward.name}`,
  data: { claimId: reclamo.id },
});

// Cuando se aprueba/rechaza
const updated = await rewardsService.updateClaimStatus(claimId, updateDto);

if (updated.status === ClaimStatus.APPROVED) {
  await notificationsService.send({
    userId: updated.userId,
    type: 'REWARD_APPROVED',
    title: '¡Premio aprobado!',
    message: `Tu premio "${updated.reward.name}" ha sido aprobado y será enviado pronto.`,
  });
}

if (updated.status === ClaimStatus.REJECTED) {
  await notificationsService.send({
    userId: updated.userId,
    type: 'REWARD_REJECTED',
    title: 'Premio rechazado',
    message: `Tu reclamo fue rechazado: ${updated.rejectionReason}. Tus puntos han sido devueltos.`,
  });
}
```

## Ejemplo 9: Dashboard de Admin

```typescript
async function getDashboardData() {
  const [stats, pendingClaims, recentClaims] = await Promise.all([
    rewardsService.getRewardsStats(),
    rewardsService.getAllClaims('PENDING'),
    rewardsService.getAllClaims(), // Todos los reclamos
  ]);

  return {
    // KPIs
    kpis: {
      totalRewards: stats.totalRewards,
      activeRewards: stats.activeRewards,
      totalClaims: stats.totalClaims,
      pendingClaims: stats.pendingClaims,
    },

    // Gráficas
    claimsByStatus: stats.claimsByStatus,
    topRewards: stats.topRewards,

    // Tablas
    pendingApprovals: pendingClaims.map(claim => ({
      id: claim.id,
      user: claim.user.fullName,
      reward: claim.reward.name,
      pointsCost: claim.reward.pointsCost,
      claimedAt: claim.claimedAt,
      deliveryAddress: claim.deliveryAddress,
    })),

    recentActivity: recentClaims.slice(0, 10).map(claim => ({
      id: claim.id,
      user: claim.user.fullName,
      reward: claim.reward.name,
      status: claim.status,
      date: claim.claimedAt,
    })),
  };
}
```

## Ejemplo 10: Integración con Sistema de Puntos

```typescript
// Ver historial de transacciones de puntos del usuario
import { PointsService } from '../gamification/services/points.service';

const userId = 'clxxx-user-id';

// Después de reclamar un premio
const reclamo = await rewardsService.claimReward(userId, {
  rewardId: 'clxxx-reward-id',
  deliveryAddress: 'Dirección',
});

// Ver el historial de puntos
const historial = await pointsService.getTransactionHistory(userId);

// Encontrar la transacción de deducción
const deduccion = historial.data.find(
  t => t.type === 'REWARD_CLAIMED' && t.metadata?.claimId === reclamo.id
);

console.log('Deducción:', {
  amount: deduccion.amount, // Negativo
  balance: deduccion.balance, // Nuevo balance
  description: deduccion.description,
});

// Si el reclamo se rechaza
const rechazado = await rewardsService.updateClaimStatus(reclamo.id, {
  status: ClaimStatus.REJECTED,
  rejectionReason: 'Sin inventario',
});

// Ver la devolución de puntos
const historialActualizado = await pointsService.getTransactionHistory(userId);
const devolucion = historialActualizado.data.find(
  t => t.type === 'REWARD_REFUND' && t.metadata?.claimId === reclamo.id
);

console.log('Devolución:', {
  amount: devolucion.amount, // Positivo
  balance: devolucion.balance, // Balance restaurado
  description: devolucion.description,
});
```
