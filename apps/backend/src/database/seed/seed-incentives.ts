/**
 * Seed de Incentivos (pago por trabajo verificado). Idempotente.
 *
 * Uso:
 * CAMPAIGN_ID=<campaign-id> npm run seed:incentives
 *
 * - Deja el módulo DESHABILITADO.
 * - Crea la plantilla de acuerdo v1 (debe ser revisada por el abogado de la campaña).
 * - Marca como pagables solo tipos de trabajo de campo que existan (nunca RECRUIT_/VOTE).
 * - Crea un catálogo de ejemplo INACTIVO.
 */

import { IncentiveCategory, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const AGREEMENT_TITLE = 'Acuerdo de prestación de servicios por tareas de campo';

export const AGREEMENT_BODY = `PLANTILLA – debe ser revisada por el abogado de la campaña antes de habilitar.

ACUERDO DE PRESTACIÓN DE SERVICIOS POR TAREAS DE CAMPO

1. Objeto. El prestador realizará, de forma voluntaria y por su propia cuenta, actividades de apoyo logístico y de campo para la campaña, tales como visitas puerta a puerta, distribución de material, asistencia a eventos y capacitaciones, registradas en la aplicación con foto y ubicación.

2. Contraprestación. La campaña reconocerá al prestador una contraprestación en especie o en servicios (recargas de datos, auxilio de transporte u otros bienes de apoyo operativo o bonificación) ÚNICAMENTE por tareas de campo verificadas: registradas con evidencia y ubicación, y aprobadas por una persona distinta del prestador.

3. Lo que NO se paga. La contraprestación no depende de resultados electorales, ni del voto, ni del apoyo político del prestador o de terceras personas, ni de compromisos de voto, ni de reclutar personas. Ningún incentivo se entrega a cambio de votos. Está prohibido ofrecer o pedir dinero, dádivas o beneficios a cambio de apoyo o de votos (art. 390 del Código Penal).

4. Límites. Los incentivos tienen un tope mensual de valor por persona y pueden suspenderse en periodos de bloqueo definidos por la campaña (por ejemplo, la jornada electoral).

5. Terminación. El prestador puede terminar este acuerdo en cualquier momento revocando su aceptación en la aplicación. La campaña también puede terminarlo.

6. Gastos de campaña. Los valores entregados se registran y se reportan como gastos de campaña ante las autoridades competentes (Cuentas Claras – Consejo Nacional Electoral).

7. Datos personales. El prestador autoriza el tratamiento de su nombre, documento de identidad, ubicación de las tareas y evidencias para la ejecución, auditoría y reporte de este acuerdo, conforme a la Ley 1581 de 2012. Puede ejercer sus derechos de conocer, actualizar y suprimir sus datos escribiendo a la campaña.

8. Aceptación. Al firmar, el prestador declara que leyó este acuerdo, que entendió que los incentivos son pago por trabajo verificado y que su participación es libre.`;

const PAID_TYPES: Array<{ code: string; workPoints: number }> = [
  { code: 'DOOR_KNOCK', workPoints: 10 },
  { code: 'MATERIAL_DISTRIBUTED', workPoints: 15 },
  { code: 'EVENT_ATTENDANCE', workPoints: 10 },
  { code: 'TRAINING_COMPLETED', workPoints: 5 },
];

const SAMPLE_ITEMS = [
  {
    name: 'Recarga de datos',
    description: 'Recarga de datos móviles para el trabajo de campo',
    category: IncentiveCategory.OPERATIONAL_SUPPORT,
    unitValueCOP: 20000,
    workPointsCost: 200,
  },
  {
    name: 'Auxilio de transporte',
    description: 'Apoyo para el transporte a las jornadas de campo',
    category: IncentiveCategory.OPERATIONAL_SUPPORT,
    unitValueCOP: 15000,
    workPointsCost: 150,
  },
  {
    name: 'Licuadora',
    description: 'Bonificación por desempeño verificado',
    category: IncentiveCategory.PERFORMANCE_BONUS,
    unitValueCOP: 180000,
    workPointsCost: 1800,
  },
];

async function seedIncentives(): Promise<void> {
  const campaignId = process.env.CAMPAIGN_ID;
  if (!campaignId) {
    console.error('Error: se requiere la variable CAMPAIGN_ID');
    process.exit(1);
  }

  try {
    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) {
      console.error(`Campaña ${campaignId} no encontrada`);
      process.exit(1);
    }

    await prisma.incentiveSettings.upsert({
      where: { campaignId },
      update: {},
      create: { campaignId, enabled: false },
    });

    const hasTemplate = await prisma.serviceAgreementTemplate.findFirst({ where: { campaignId } });
    if (!hasTemplate) {
      const admin = await prisma.user.findFirst({
        where: { role: 'CAMPAIGN_ADMIN' },
        select: { id: true },
      });
      await prisma.serviceAgreementTemplate.create({
        data: {
          campaignId,
          version: 1,
          title: AGREEMENT_TITLE,
          body: AGREEMENT_BODY,
          active: true,
          createdById: admin?.id ?? 'system',
        },
      });
      console.log('Plantilla de acuerdo v1 creada');
    }

    let marked = 0;
    for (const t of PAID_TYPES) {
      // Defensa en profundidad: jamás marcar RECRUIT_ ni VOTE
      if (t.code.startsWith('RECRUIT_') || t.code.includes('VOTE')) continue;
      const res = await prisma.activityType.updateMany({
        where: { code: t.code, isPaidWork: false, workPoints: 0 },
        data: { isPaidWork: true, workPoints: t.workPoints },
      });
      marked += res.count;
    }
    console.log(`Tipos marcados como trabajo pagable: ${marked}`);

    let items = 0;
    for (const item of SAMPLE_ITEMS) {
      const exists = await prisma.incentiveItem.findFirst({
        where: { campaignId, name: item.name },
      });
      if (exists) continue;
      await prisma.incentiveItem.create({
        data: { campaignId, ...item, stock: null, active: false },
      });
      items++;
    }
    console.log(`Ítems de ejemplo creados (inactivos): ${items}`);
    console.log('Seed de incentivos completado. El módulo permanece DESHABILITADO.');
  } finally {
    await prisma.$disconnect();
  }
}

seedIncentives().catch((error) => {
  console.error('Error fatal:', error);
  process.exit(1);
});
