/**
 * Seed de Gamificación: ActivityTypes, Ranks y Badges
 *
 * Uso:
 * CAMPAIGN_ID=<campaign-id> ts-node -r tsconfig-paths/register src/database/seed/seed-gamification.ts
 */

import { PrismaClient, ActivityCategory, MissionPeriod } from '@prisma/client';

const prisma = new PrismaClient();

// Activity Types con sus puntos base
const ACTIVITY_TYPES = [
  // Movilización Base
  {
    code: 'CONTACT_REGISTERED',
    name: 'Contacto Registrado',
    description: 'Nuevo contacto registrado en la base de datos',
    category: ActivityCategory.MOVILIZACION,
    points: 5,
    requiresEvidence: false,
    requiresApproval: false,
    icon: '📝',
    color: '#3b82f6',
  },
  {
    code: 'DOOR_KNOCK',
    name: 'Puerta a Puerta',
    description: 'Visita casa por casa',
    category: ActivityCategory.MOVILIZACION,
    points: 10,
    requiresEvidence: true,
    requiresApproval: true,
    icon: '🚪',
    color: '#10b981',
  },
  {
    code: 'PHONE_CALL',
    name: 'Llamada Telefónica',
    description: 'Llamada de contacto o seguimiento',
    category: ActivityCategory.COMUNICACION,
    points: 3,
    requiresEvidence: false,
    requiresApproval: false,
    icon: '📞',
    color: '#6366f1',
  },
  {
    code: 'WHATSAPP_MESSAGE',
    name: 'Mensaje WhatsApp',
    description: 'Contacto vía WhatsApp',
    category: ActivityCategory.COMUNICACION,
    points: 2,
    requiresEvidence: false,
    requiresApproval: false,
    icon: '💬',
    color: '#22c55e',
  },
  // Eventos
  {
    code: 'EVENT_ATTENDANCE',
    name: 'Asistencia a Evento',
    description: 'Participación en evento de campaña',
    category: ActivityCategory.EVENTO,
    points: 15,
    requiresEvidence: true,
    requiresApproval: true,
    icon: '🎉',
    color: '#f59e0b',
  },
  {
    code: 'EVENT_ORGANIZED',
    name: 'Evento Organizado',
    description: 'Organizó un evento de campaña',
    category: ActivityCategory.EVENTO,
    points: 50,
    requiresEvidence: true,
    requiresApproval: true,
    icon: '🎪',
    color: '#ef4444',
  },
  {
    code: 'RALLY_ATTENDANCE',
    name: 'Asistencia a Mitin',
    description: 'Participación en mitin político',
    category: ActivityCategory.EVENTO,
    points: 20,
    requiresEvidence: true,
    requiresApproval: true,
    icon: '📢',
    color: '#8b5cf6',
  },
  // Redes Sociales
  {
    code: 'SOCIAL_POST',
    name: 'Publicación en Redes',
    description: 'Publicó contenido de campaña en redes sociales',
    category: ActivityCategory.COMUNICACION,
    points: 8,
    requiresEvidence: true,
    requiresApproval: false,
    icon: '📱',
    color: '#06b6d4',
  },
  {
    code: 'SOCIAL_SHARE',
    name: 'Compartir Contenido',
    description: 'Compartió contenido de campaña',
    category: ActivityCategory.COMUNICACION,
    points: 5,
    requiresEvidence: false,
    requiresApproval: false,
    icon: '🔄',
    color: '#0ea5e9',
  },
  // Intención de Voto
  {
    code: 'VOTE_INTENTION',
    name: 'Intención de Voto',
    description: 'Registró intención de voto de un ciudadano',
    category: ActivityCategory.MOVILIZACION,
    points: 10,
    requiresEvidence: false,
    requiresApproval: true,
    icon: '✅',
    color: '#14b8a6',
  },
  {
    code: 'VOTE_COMMITMENT',
    name: 'Compromiso de Voto',
    description: 'Compromiso confirmado de voto',
    category: ActivityCategory.MOVILIZACION,
    points: 20,
    requiresEvidence: true,
    requiresApproval: true,
    icon: '🤝',
    color: '#10b981',
  },
  // Reclutamiento
  {
    code: 'RECRUIT_ACTIVISTA',
    name: 'Reclutó Activista',
    description: 'Nuevo activista unido a la red',
    category: ActivityCategory.RECLUTAMIENTO,
    points: 30,
    requiresEvidence: false,
    requiresApproval: false,
    icon: '👥',
    color: '#8b5cf6',
  },
  {
    code: 'RECRUIT_COORDINADOR',
    name: 'Reclutó Coordinador',
    description: 'Nuevo coordinador unido a la red',
    category: ActivityCategory.RECLUTAMIENTO,
    points: 100,
    requiresEvidence: false,
    requiresApproval: true,
    icon: '⭐',
    color: '#f59e0b',
  },
  // Capacitación
  {
    code: 'TRAINING_COMPLETED',
    name: 'Capacitación Completada',
    description: 'Completó módulo de capacitación',
    category: ActivityCategory.CAPACITACION,
    points: 25,
    requiresEvidence: false,
    requiresApproval: false,
    icon: '📚',
    color: '#6366f1',
  },
  // Misceláneos
  {
    code: 'MATERIAL_DISTRIBUTED',
    name: 'Material Distribuido',
    description: 'Distribuyó material de campaña',
    category: ActivityCategory.MOVILIZACION,
    points: 15,
    requiresEvidence: true,
    requiresApproval: true,
    icon: '📦',
    color: '#ec4899',
  },
];

// Ranks del sistema
const RANKS = [
  {
    code: 'NOVATO',
    name: 'Novato',
    minPoints: 0,
    maxPoints: 49,
    color: '#9ca3af',
    icon: '🌱',
    order: 1,
    benefits: {
      description: 'Primer paso en tu carrera política',
      features: ['Acceso básico a la plataforma', 'Registro de actividades'],
    },
  },
  {
    code: 'ACTIVISTA',
    name: 'Activista',
    minPoints: 50,
    maxPoints: 199,
    color: '#3b82f6',
    icon: '⚡',
    order: 2,
    benefits: {
      description: 'Comprometido con la causa',
      features: ['Todos los beneficios anteriores', 'Acceso a eventos especiales'],
    },
  },
  {
    code: 'COMPROMETIDO',
    name: 'Comprometido',
    minPoints: 200,
    maxPoints: 499,
    color: '#10b981',
    icon: '🔥',
    order: 3,
    benefits: {
      description: 'Esfuerzo constante reconocido',
      features: ['Todos los beneficios anteriores', 'Prioridad en capacitaciones'],
    },
  },
  {
    code: 'LIDER_EMERGENTE',
    name: 'Líder Emergente',
    minPoints: 500,
    maxPoints: 999,
    color: '#eab308',
    icon: '🌟',
    order: 4,
    benefits: {
      description: 'Demostrando capacidad de liderazgo',
      features: ['Todos los beneficios anteriores', 'Posibilidad de liderar equipos'],
    },
  },
  {
    code: 'LIDER_RECONOCIDO',
    name: 'Líder Reconocido',
    minPoints: 1000,
    maxPoints: 2499,
    color: '#f97316',
    icon: '👑',
    order: 5,
    benefits: {
      description: 'Liderazgo establecido',
      features: ['Todos los beneficios anteriores', 'Acceso a reuniones estratégicas'],
    },
  },
  {
    code: 'LIDER_DESTACADO',
    name: 'Líder Destacado',
    minPoints: 2500,
    maxPoints: 4999,
    color: '#ef4444',
    icon: '🏆',
    order: 6,
    benefits: {
      description: 'Impacto significativo en la campaña',
      features: [
        'Todos los beneficios anteriores',
        'Reconocimiento público',
        'Acceso prioritario a recursos',
      ],
    },
  },
  {
    code: 'LIDER_ELITE',
    name: 'Líder Élite',
    minPoints: 5000,
    maxPoints: 9999,
    color: '#8b5cf6',
    icon: '💎',
    order: 7,
    benefits: {
      description: 'Entre los mejores de la campaña',
      features: [
        'Todos los beneficios anteriores',
        'Participación en decisiones estratégicas',
        'Insignia especial',
      ],
    },
  },
  {
    code: 'LEYENDA',
    name: 'Leyenda',
    minPoints: 10000,
    maxPoints: null,
    color: '#fbbf24',
    icon: '⚡👑',
    order: 8,
    benefits: {
      description: 'Compromiso excepcional con la causa',
      features: [
        'Todos los beneficios anteriores',
        'Reconocimiento permanente',
        'Mentor de otros líderes',
        'Insignias exclusivas',
      ],
    },
  },
];

// Badges del sistema
const BADGES = [
  // Logros de Red
  {
    code: 'RECRUITER_BRONZE',
    name: 'Reclutador Bronce',
    description: 'Reclutó 5 personas',
    icon: '🥉',
    color: '#cd7f32',
    requirement: { type: 'RECRUITS', count: 5 },
    category: 'NETWORK' as any,
  },
  {
    code: 'RECRUITER_SILVER',
    name: 'Reclutador Plata',
    description: 'Reclutó 20 personas',
    icon: '🥈',
    color: '#c0c0c0',
    requirement: { type: 'RECRUITS', count: 20 },
    category: 'NETWORK' as any,
  },
  {
    code: 'RECRUITER_GOLD',
    name: 'Reclutador Oro',
    description: 'Reclutó 50 personas',
    icon: '🥇',
    color: '#ffd700',
    requirement: { type: 'RECRUITS', count: 50 },
    category: 'NETWORK' as any,
  },
  // Logros de Actividades
  {
    code: 'DOOR_KNOCKER_100',
    name: 'Visitador 100',
    description: '100 puertas tocadas',
    icon: '🚪',
    color: '#10b981',
    requirement: { type: 'DOOR_KNOCK', count: 100 },
    category: 'ACTIVITY' as any,
  },
  {
    code: 'EVENT_MASTER',
    name: 'Maestro de Eventos',
    description: 'Organizó 10 eventos',
    icon: '🎪',
    color: '#ef4444',
    requirement: { type: 'EVENT_ORGANIZED', count: 10 },
    category: 'ACTIVITY' as any,
  },
  {
    code: 'SOCIAL_INFLUENCER',
    name: 'Influencer Social',
    description: '500 publicaciones en redes',
    icon: '📱',
    color: '#06b6d4',
    requirement: { type: 'SOCIAL_POST', count: 500 },
    category: 'ACTIVITY' as any,
  },
  // Logros de Consistencia
  {
    code: 'STREAK_7',
    name: 'Semana Perfecta',
    description: '7 días consecutivos con actividad',
    icon: '🔥',
    color: '#f97316',
    requirement: { type: 'STREAK', count: 7 },
    category: 'CONSISTENCY' as any,
  },
  {
    code: 'STREAK_30',
    name: 'Mes Imparable',
    description: '30 días consecutivos con actividad',
    icon: '⚡',
    color: '#8b5cf6',
    requirement: { type: 'STREAK', count: 30 },
    category: 'CONSISTENCY' as any,
  },
  // Logros Especiales
  {
    code: 'FIRST_BLOOD',
    name: 'Primera Sangre',
    description: 'Primera actividad registrada',
    icon: '🎯',
    color: '#14b8a6',
    requirement: { type: 'FIRST_ACTIVITY', count: 1 },
    category: 'SPECIAL' as any,
  },
  {
    code: 'CENTURY',
    name: 'Centenario',
    description: '100 actividades completadas',
    icon: '💯',
    color: '#eab308',
    requirement: { type: 'TOTAL_ACTIVITIES', count: 100 },
    category: 'SPECIAL' as any,
  },
  {
    code: 'MILLENNIUM',
    name: 'Milenio',
    description: '1000 actividades completadas',
    icon: '🏆',
    color: '#fbbf24',
    requirement: { type: 'TOTAL_ACTIVITIES', count: 1000 },
    category: 'SPECIAL' as any,
  },
];

// Misiones (globales: campaignId null). Priorizan actividades de campo.
const MISSIONS = [
  // Diarias
  {
    code: 'DAILY_CONTACTS_3',
    title: 'Registra 3 contactos',
    description: 'Registra 3 contactos nuevos hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'CONTACT_REGISTERED',
    targetCount: 3,
    rewardPoints: 10,
  },
  {
    code: 'DAILY_DOOR_KNOCK_5',
    title: 'Puerta a puerta',
    description: 'Visita 5 hogares hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'DOOR_KNOCK',
    targetCount: 5,
    rewardPoints: 20,
  },
  {
    code: 'DAILY_CALLS_5',
    title: 'Llamadas del día',
    description: 'Realiza 5 llamadas a simpatizantes hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'PHONE_CALL',
    targetCount: 5,
    rewardPoints: 15,
  },
  {
    code: 'DAILY_WHATSAPP_5',
    title: 'Mensajes de WhatsApp',
    description: 'Envía 5 mensajes de WhatsApp hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'WHATSAPP_MESSAGE',
    targetCount: 5,
    rewardPoints: 10,
  },
  {
    code: 'DAILY_SOCIAL_SHARE_2',
    title: 'Comparte en redes',
    description: 'Comparte 2 publicaciones de la campaña hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'SOCIAL_SHARE',
    targetCount: 2,
    rewardPoints: 10,
  },
  {
    code: 'DAILY_MATERIAL_1',
    title: 'Reparte material',
    description: 'Registra una distribución de material informativo hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'MATERIAL_DISTRIBUTED',
    targetCount: 1,
    rewardPoints: 15,
  },
  {
    code: 'DAILY_VOTE_INTENTION_2',
    title: 'Intención de voto',
    description: 'Registra 2 intenciones de voto hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: 'VOTE_INTENTION',
    targetCount: 2,
    rewardPoints: 15,
  },
  {
    code: 'DAILY_ANY_ACTIVITY_2',
    title: 'Mantén el ritmo',
    description: 'Registra 2 actividades de cualquier tipo hoy',
    period: MissionPeriod.DAILY,
    activityTypeCode: null,
    targetCount: 2,
    rewardPoints: 10,
  },
  // Semanales
  {
    code: 'WEEKLY_DOOR_KNOCK_25',
    title: 'Semana de territorio',
    description: 'Visita 25 hogares esta semana',
    period: MissionPeriod.WEEKLY,
    activityTypeCode: 'DOOR_KNOCK',
    targetCount: 25,
    rewardPoints: 75,
  },
  {
    code: 'WEEKLY_EVENT_ATTENDANCE_2',
    title: 'Presencia en eventos',
    description: 'Asiste a 2 eventos esta semana',
    period: MissionPeriod.WEEKLY,
    activityTypeCode: 'EVENT_ATTENDANCE',
    targetCount: 2,
    rewardPoints: 50,
  },
  {
    code: 'WEEKLY_ANY_ACTIVITY_10',
    title: 'Constancia semanal',
    description: 'Registra 10 actividades esta semana',
    period: MissionPeriod.WEEKLY,
    activityTypeCode: null,
    targetCount: 10,
    rewardPoints: 60,
  },
];

async function seedGamification() {
  const campaignId = process.env.CAMPAIGN_ID;

  if (!campaignId) {
    console.error('❌ Error: CAMPAIGN_ID environment variable is required');
    console.log(
      'Usage: CAMPAIGN_ID=<campaign-id> ts-node -r tsconfig-paths/register src/database/seed/seed-gamification.ts'
    );
    process.exit(1);
  }

  console.log(`🎮 Iniciando seed de gamificación para campaña: ${campaignId}\n`);

  try {
    // Verificar que la campaña existe
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error(`Campaña ${campaignId} no encontrada`);
    }

    console.log(`✅ Campaña encontrada: ${campaign.name}\n`);

    // Seed Activity Types
    console.log('📝 Creando tipos de actividades...');
    let activityTypesCreated = 0;

    for (const activityType of ACTIVITY_TYPES) {
      try {
        await prisma.activityType.upsert({
          where: { code: activityType.code },
          update: activityType,
          create: activityType,
        });
        activityTypesCreated++;
        console.log(`  ✓ ${activityType.name} (${activityType.points} pts)`);
      } catch (error: any) {
        console.log(`  ✗ Error creando ${activityType.name}:`, error.message);
      }
    }

    console.log(
      `\n✅ ${activityTypesCreated}/${ACTIVITY_TYPES.length} tipos de actividades creados\n`
    );

    // Seed Ranks
    console.log('🏅 Creando rangos...');
    let ranksCreated = 0;

    for (const rank of RANKS) {
      try {
        await prisma.rank.upsert({
          where: { code: rank.code },
          update: rank,
          create: rank,
        });
        ranksCreated++;
        console.log(
          `  ✓ ${rank.name} (${rank.minPoints}${rank.maxPoints ? `-${rank.maxPoints}` : '+'} pts)`
        );
      } catch (error: any) {
        console.log(`  ✗ Error creando ${rank.name}:`, error.message);
      }
    }

    console.log(`\n✅ ${ranksCreated}/${RANKS.length} rangos creados\n`);

    // Seed Badges
    console.log('🏆 Creando insignias...');
    let badgesCreated = 0;

    for (const badge of BADGES) {
      try {
        await prisma.badge.upsert({
          where: { code: badge.code },
          update: badge,
          create: badge,
        });
        badgesCreated++;
        console.log(`  ✓ ${badge.name} - ${badge.description}`);
      } catch (error: any) {
        console.log(`  ✗ Error creando ${badge.name}:`, error.message);
      }
    }

    console.log(`\n✅ ${badgesCreated}/${BADGES.length} insignias creadas\n`);

    // Seed Missions
    console.log('🎯 Creando misiones...');
    let missionsCreated = 0;

    for (const mission of MISSIONS) {
      try {
        await prisma.mission.upsert({
          where: { code: mission.code },
          update: mission,
          create: mission,
        });
        missionsCreated++;
        console.log(`  ✓ [${mission.period}] ${mission.title}`);
      } catch (error: any) {
        console.log(`  ✗ Error creando ${mission.title}:`, error.message);
      }
    }

    console.log(`
✅ ${missionsCreated}/${MISSIONS.length} misiones creadas
`);

    // Resumen
    console.log('═══════════════════════════════════════');
    console.log('🎉 SEED DE GAMIFICACIÓN COMPLETADO');
    console.log('═══════════════════════════════════════');
    console.log(`📝 Tipos de actividades: ${activityTypesCreated}`);
    console.log(`🏅 Rangos: ${ranksCreated}`);
    console.log(`🏆 Insignias: ${badgesCreated}`);
    console.log(`🎯 Misiones: ${missionsCreated}`);
    console.log('═══════════════════════════════════════\n');
  } catch (error: any) {
    console.error('\n❌ Error durante el seed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar seed
seedGamification().catch((error) => {
  console.error('Error fatal:', error);
  process.exit(1);
});
