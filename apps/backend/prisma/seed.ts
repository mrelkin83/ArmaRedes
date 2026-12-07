import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ============================================================================
  // SEED: Organizations & Campaigns
  // ============================================================================

  const organization = await prisma.organization.upsert({
    where: { slug: 'demo-org' },
    update: {},
    create: {
      name: 'Organización Demo',
      slug: 'demo-org',
      plan: 'PROFESSIONAL',
      maxUsers: 500,
      logo: 'https://via.placeholder.com/150',
      primaryColor: '#3b82f6',
    },
  });

  console.log('✅ Organization created:', organization.name);

  // Los datos de tenant viven en el schema de la conexión de Prisma. Antes se
  // usaba 'camp_2024_default', un schema que nunca se creaba, y el seed fallaba
  // con «no existe la relación camp_2024_default.users».
  const currentSchema = await prisma.$queryRaw<Array<{ schema: string }>>`
    SELECT current_schema() AS schema
  `;

  const campaignSchema =
    process.env.SEED_CAMPAIGN_SCHEMA || currentSchema[0]?.schema || 'public';

  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(campaignSchema)) {
    throw new Error(`Nombre de schema inválido: ${campaignSchema}`);
  }

  const campaign = await prisma.campaign.upsert({
    where: { schemaName: campaignSchema },
    update: {},
    create: {
      organizationId: organization.id,
      name: 'Campaña Demo 2025',
      schemaName: campaignSchema,
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      status: 'ACTIVE',
      branding: {
        logo: 'https://via.placeholder.com/150',
        primaryColor: '#3b82f6',
        secondaryColor: '#10b981',
      },
      settings: {
        gamificationEnabled: true,
        electoralEnabled: true,
        messagingEnabled: true,
      },
    },
  });

  console.log('✅ Campaign created:', campaign.name);

  // ============================================================================
  // SEED: Super Admin
  // ============================================================================

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'superadmin@armaredes.com';
  if (process.env.NODE_ENV === 'production') {
    // El seed crea datos de demostración y un superadmin: nunca con una
    // contraseña conocida en producción.
    if (!process.env.SEED_ADMIN_PASSWORD || process.env.SEED_ADMIN_PASSWORD.length < 12) {
      throw new Error(
        'En producción el seed exige SEED_ADMIN_PASSWORD (mínimo 12 caracteres). ' +
          'Para crear el superadmin use scripts/create-superadmin.js.',
      );
    }
  }
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'SuperAdmin123!';
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const superAdmin = await prisma.superAdminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      password: hashedPassword,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
    },
  });

  console.log('✅ Super Admin created:', superAdmin.email);

  // ============================================================================
  // SEED: Campaign Users with Genealogy (Multi-tenant SQL)
  // ============================================================================

  console.log('\n🔴 Creating genealogical structure in campaign schema...');

  const schemaName = campaign.schemaName;

  // Crear usuarios en el schema de la campaña usando SQL raw
  const users = [
    {
      email: 'carlos.rodriguez@example.com',
      phone: '+573001111111',
      fullName: 'Carlos Rodríguez',
      documentType: 'CC',
      documentNumber: '1000000001',
      role: 'CAMPAIGN_ADMIN',
      recruitedBy: null,
      hierarchyLevel: 0,
    },
    {
      email: 'maria.garcia@example.com',
      phone: '+573002222222',
      fullName: 'María García',
      documentType: 'CC',
      documentNumber: '1000000002',
      role: 'LIDER_NODO',
      recruitedBy: null, // Will be set to Carlos
      hierarchyLevel: 1,
    },
    {
      email: 'juan.martinez@example.com',
      phone: '+573003333333',
      fullName: 'Juan Martínez',
      documentType: 'CC',
      documentNumber: '1000000003',
      role: 'COORDINADOR',
      recruitedBy: null, // Will be set to Carlos
      hierarchyLevel: 1,
    },
    {
      email: 'ana.lopez@example.com',
      phone: '+573004444444',
      fullName: 'Ana López',
      documentType: 'CC',
      documentNumber: '1000000004',
      role: 'COORDINADOR',
      recruitedBy: null, // Will be set to María
      hierarchyLevel: 2,
    },
    {
      email: 'pedro.sanchez@example.com',
      phone: '+573005555555',
      fullName: 'Pedro Sánchez',
      documentType: 'CC',
      documentNumber: '1000000005',
      role: 'ACTIVISTA',
      recruitedBy: null, // Will be set to María
      hierarchyLevel: 2,
    },
    {
      email: 'laura.fernandez@example.com',
      phone: '+573006666666',
      fullName: 'Laura Fernández',
      documentType: 'CC',
      documentNumber: '1000000006',
      role: 'ACTIVISTA',
      recruitedBy: null, // Will be set to Juan
      hierarchyLevel: 2,
    },
    {
      email: 'diego.torres@example.com',
      phone: '+573007777777',
      fullName: 'Diego Torres',
      documentType: 'CC',
      documentNumber: '1000000007',
      role: 'ACTIVISTA',
      recruitedBy: null, // Will be set to Ana
      hierarchyLevel: 3,
    },
    {
      email: 'sofia.ramirez@example.com',
      phone: '+573008888888',
      fullName: 'Sofía Ramírez',
      documentType: 'CC',
      documentNumber: '1000000008',
      role: 'ACTIVISTA',
      recruitedBy: null, // Will be set to Ana
      hierarchyLevel: 3,
    },
  ];

  // Insertar usuarios y establecer genealogía
  const userIds: string[] = [];

  for (let i = 0; i < users.length; i++) {
    const user = users[i];

    // "id" es TEXT NOT NULL sin default en la base de datos, hay que darlo.
    // Se usa upsert por email para que el seed sea idempotente.
    const result = await prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO "${schemaName}"."users" (
        "id", "email", "phone", "password", "fullName", "documentType", "documentNumber",
        "role", "recruitedBy", "hierarchyLevel", "points", "status", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8::"Role", NULL, $9, $10, 'ACTIVE', NOW(), NOW()
      )
      ON CONFLICT ("email") DO UPDATE SET "updatedAt" = NOW()
      RETURNING "id"
    `,
      crypto.randomUUID(),
      user.email,
      user.phone,
      hashedPassword,
      user.fullName,
      user.documentType,
      user.documentNumber,
      user.role,
      user.hierarchyLevel,
      Math.floor(Math.random() * 1000),
    );

    userIds.push(result[0].id);
    console.log(`   ✅ Created user: ${user.fullName} (${user.role})`);
  }

  // Establecer relaciones genealógicas
  console.log('\n🔗 Establishing genealogical relationships...');

  // Carlos (0) es la raíz
  // María (1) y Juan (2) son hijos de Carlos
  await prisma.$queryRawUnsafe(`
    UPDATE "${schemaName}"."users"
    SET "recruitedBy" = '${userIds[0]}'
    WHERE "id" IN ('${userIds[1]}', '${userIds[2]}')
  `);

  // Ana (3) y Pedro (4) son hijos de María
  await prisma.$queryRawUnsafe(`
    UPDATE "${schemaName}"."users"
    SET "recruitedBy" = '${userIds[1]}'
    WHERE "id" IN ('${userIds[3]}', '${userIds[4]}')
  `);

  // Laura (5) es hija de Juan
  await prisma.$queryRawUnsafe(`
    UPDATE "${schemaName}"."users"
    SET "recruitedBy" = '${userIds[2]}'
    WHERE "id" = '${userIds[5]}'
  `);

  // Diego (6) y Sofía (7) son hijos de Ana
  await prisma.$queryRawUnsafe(`
    UPDATE "${schemaName}"."users"
    SET "recruitedBy" = '${userIds[3]}'
    WHERE "id" IN ('${userIds[6]}', '${userIds[7]}')
  `);

  console.log('   ✅ Genealogical relationships established');

  // Crear closure table entries
  console.log('\n📊 Building hierarchy closure table...');

  // Self-references (depth 0)
  for (const userId of userIds) {
    await prisma.$queryRawUnsafe(`
      INSERT INTO "${schemaName}"."user_hierarchy_closure" ("ancestorId", "descendantId", "depth")
      VALUES ('${userId}', '${userId}', 0)
      ON CONFLICT DO NOTHING
    `);
  }

  // Manual closure entries for our tree structure
  const closureEntries = [
    // Carlos -> María (direct)
    { ancestor: userIds[0], descendant: userIds[1], depth: 1 },
    // Carlos -> Juan (direct)
    { ancestor: userIds[0], descendant: userIds[2], depth: 1 },
    // Carlos -> Ana (via María)
    { ancestor: userIds[0], descendant: userIds[3], depth: 2 },
    // Carlos -> Pedro (via María)
    { ancestor: userIds[0], descendant: userIds[4], depth: 2 },
    // Carlos -> Laura (via Juan)
    { ancestor: userIds[0], descendant: userIds[5], depth: 2 },
    // Carlos -> Diego (via María -> Ana)
    { ancestor: userIds[0], descendant: userIds[6], depth: 3 },
    // Carlos -> Sofía (via María -> Ana)
    { ancestor: userIds[0], descendant: userIds[7], depth: 3 },
    // María -> Ana (direct)
    { ancestor: userIds[1], descendant: userIds[3], depth: 1 },
    // María -> Pedro (direct)
    { ancestor: userIds[1], descendant: userIds[4], depth: 1 },
    // María -> Diego (via Ana)
    { ancestor: userIds[1], descendant: userIds[6], depth: 2 },
    // María -> Sofía (via Ana)
    { ancestor: userIds[1], descendant: userIds[7], depth: 2 },
    // Juan -> Laura (direct)
    { ancestor: userIds[2], descendant: userIds[5], depth: 1 },
    // Ana -> Diego (direct)
    { ancestor: userIds[3], descendant: userIds[6], depth: 1 },
    // Ana -> Sofía (direct)
    { ancestor: userIds[3], descendant: userIds[7], depth: 1 },
  ];

  for (const entry of closureEntries) {
    await prisma.$queryRawUnsafe(`
      INSERT INTO "${schemaName}"."user_hierarchy_closure" ("ancestorId", "descendantId", "depth")
      VALUES ('${entry.ancestor}', '${entry.descendant}', ${entry.depth})
      ON CONFLICT DO NOTHING
    `);
  }

  console.log('   ✅ Hierarchy closure table built');

  // ============================================================================
  // SEED: WhatsApp Invitations
  // ============================================================================

  console.log('\n📱 Creating WhatsApp invitations...');

  const invitations = [];

  // Carlos creates invitations for María and Juan
  for (let i = 1; i <= 2; i++) {
    const token = crypto.randomBytes(32).toString('base64url');
    const invitation = await prisma.invitation.create({
      data: {
        inviterId: userIds[0],
        channel: 'WHATSAPP',
        uniqueLink: token,
        status: 'ACCEPTED',
        acceptedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random time in last week
        message: `¡Únete a nuestra red! Enlace: https://armaredes.com/join/${token}`,
      },
    });
    invitations.push(invitation);
  }

  // María creates invitations for Ana and Pedro
  for (let i = 3; i <= 4; i++) {
    const token = crypto.randomBytes(32).toString('base64url');
    const invitation = await prisma.invitation.create({
      data: {
        inviterId: userIds[1],
        channel: 'WHATSAPP',
        uniqueLink: token,
        status: 'ACCEPTED',
        acceptedAt: new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000),
        message: `¡Únete a nuestra red! Enlace: https://armaredes.com/join/${token}`,
      },
    });
    invitations.push(invitation);
  }

  // Juan creates invitation for Laura
  const token5 = crypto.randomBytes(32).toString('base64url');
  const invitation5 = await prisma.invitation.create({
    data: {
      inviterId: userIds[2],
      channel: 'WHATSAPP',
      uniqueLink: token5,
      status: 'ACCEPTED',
      acceptedAt: new Date(Date.now() - Math.random() * 4 * 24 * 60 * 60 * 1000),
      message: `¡Únete a nuestra red! Enlace: https://armaredes.com/join/${token5}`,
    },
  });
  invitations.push(invitation5);

  // Ana creates invitations for Diego and Sofía
  for (let i = 6; i <= 7; i++) {
    const token = crypto.randomBytes(32).toString('base64url');
    const invitation = await prisma.invitation.create({
      data: {
        inviterId: userIds[3],
        channel: 'WHATSAPP',
        uniqueLink: token,
        status: 'ACCEPTED',
        acceptedAt: new Date(Date.now() - Math.random() * 2 * 24 * 60 * 60 * 1000),
        message: `¡Únete a nuestra red! Enlace: https://armaredes.com/join/${token}`,
      },
    });
    invitations.push(invitation);
  }

  // Create some pending invitations
  for (let i = 0; i < 5; i++) {
    const token = crypto.randomBytes(32).toString('base64url');
    await prisma.invitation.create({
      data: {
        inviterId: userIds[Math.floor(Math.random() * userIds.length)],
        channel: 'WHATSAPP',
        uniqueLink: token,
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        message: `¡Únete a nuestra red! Enlace: https://armaredes.com/join/${token}`,
      },
    });
  }

  console.log(`   ✅ Created ${invitations.length} accepted invitations`);
  console.log(`   ✅ Created 5 pending invitations`);

  // ============================================================================
  // SUMMARY
  // ============================================================================

  console.log('\n' + '='.repeat(80));
  console.log('🎉 Seeding completed successfully!');
  console.log('='.repeat(80));
  console.log('\n📝 Credentials:');
  console.log('   Super Admin:');
  console.log('     Email: admin@armaredes.com');
  console.log('     Password: admin123');
  console.log('\n   Campaign Users (all use password: admin123):');
  console.log('     - carlos.rodriguez@example.com (ADMIN)');
  console.log('     - maria.garcia@example.com (LIDER)');
  console.log('     - juan.martinez@example.com (COORDINADOR)');
  console.log('     - ana.lopez@example.com (COORDINADOR)');
  console.log('     - pedro.sanchez@example.com (ACTIVISTA)');
  console.log('     - laura.fernandez@example.com (ACTIVISTA)');
  console.log('     - diego.torres@example.com (ACTIVISTA)');
  console.log('     - sofia.ramirez@example.com (ACTIVISTA)');
  console.log('\n🌳 Genealogical Tree:');
  console.log('   Carlos (Admin)');
  console.log('   ├── María (Líder)');
  console.log('   │   ├── Ana (Coordinador)');
  console.log('   │   │   ├── Diego (Activista)');
  console.log('   │   │   └── Sofía (Activista)');
  console.log('   │   └── Pedro (Activista)');
  console.log('   └── Juan (Coordinador)');
  console.log('       └── Laura (Activista)');
  console.log('\n📊 Statistics:');
  console.log(`   - Total Users: ${userIds.length}`);
  console.log(`   - Total Invitations: ${invitations.length + 5}`);
  console.log(`   - Accepted Invitations: ${invitations.length}`);
  console.log(`   - Pending Invitations: 5`);
  console.log(`   - Campaign: ${campaign.name}`);
  console.log(`   - Schema: ${schemaName}`);
  console.log('\n');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
