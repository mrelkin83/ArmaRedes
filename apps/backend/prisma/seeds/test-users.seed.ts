import { PrismaClient, Role, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

interface TestUser {
  fullName: string;
  email: string;
  phone: string;
  documentType: string;
  documentNumber: string;
  role: Role;
  password: string;
}

const TEST_USERS: TestUser[] = [
  {
    fullName: 'Carlos Administrador',
    email: 'admin@armaredes.com',
    phone: '3001111111',
    documentType: 'CC',
    documentNumber: '1000000001',
    role: Role.CAMPAIGN_ADMIN,
    password: 'Admin123!',
  },
  {
    fullName: 'María Comando',
    email: 'comando@armaredes.com',
    phone: '3002222222',
    documentType: 'CC',
    documentNumber: '1000000002',
    role: Role.COMANDO_CENTRAL,
    password: 'Comando123!',
  },
  {
    fullName: 'Juan Líder',
    email: 'lider@armaredes.com',
    phone: '3003333333',
    documentType: 'CC',
    documentNumber: '1000000003',
    role: Role.LIDER_NODO,
    password: 'Lider123!',
  },
  {
    fullName: 'Ana Coordinadora',
    email: 'coordinadora@armaredes.com',
    phone: '3004444444',
    documentType: 'CC',
    documentNumber: '1000000004',
    role: Role.COORDINADOR,
    password: 'Coord123!',
  },
  {
    fullName: 'Pedro Activista',
    email: 'activista@armaredes.com',
    phone: '3005555555',
    documentType: 'CC',
    documentNumber: '1000000005',
    role: Role.ACTIVISTA,
    password: 'Activ123!',
  },
  {
    fullName: 'Laura Testigo',
    email: 'testigo@armaredes.com',
    phone: '3006666666',
    documentType: 'CC',
    documentNumber: '1000000006',
    role: Role.TESTIGO_ELECTORAL,
    password: 'Testigo123!',
  },
  {
    fullName: 'Roberto Auditor',
    email: 'auditor@armaredes.com',
    phone: '3007777777',
    documentType: 'CC',
    documentNumber: '1000000007',
    role: Role.AUDITOR,
    password: 'Audit123!',
  },
  // Usuarios adicionales para jerarquía
  {
    fullName: 'Sofía Líder Zona Norte',
    email: 'lider.norte@armaredes.com',
    phone: '3008888888',
    documentType: 'CC',
    documentNumber: '1000000008',
    role: Role.LIDER_NODO,
    password: 'Lider123!',
  },
  {
    fullName: 'Diego Coordinador Centro',
    email: 'coord.centro@armaredes.com',
    phone: '3009999999',
    documentType: 'CC',
    documentNumber: '1000000009',
    role: Role.COORDINADOR,
    password: 'Coord123!',
  },
  {
    fullName: 'Camila Activista Barrio',
    email: 'activista.barrio@armaredes.com',
    phone: '3000000000',
    documentType: 'CC',
    documentNumber: '1000000010',
    role: Role.ACTIVISTA,
    password: 'Activ123!',
  },
];

export async function seedTestUsers(campaignSchemaName: string, campaignId: string) {
  console.log(`[Test Users Seed] Seeding test users for schema: ${campaignSchemaName}`);

  try {
    // Set schema for multi-tenant
    await prisma.$executeRawUnsafe(`SET search_path TO "${campaignSchemaName}"`);

    let createdCount = 0;
    let skippedCount = 0;
    const userIds: Record<string, string> = {};

    for (const userData of TEST_USERS) {
      // Check if user already exists
      const existing = await prisma.user.findFirst({
        where: {
          OR: [
            { email: userData.email },
            { documentNumber: userData.documentNumber },
            { phone: userData.phone },
          ],
        },
      });

      if (existing) {
        console.log(`  ⚠ Skipped ${userData.email} (already exists)`);
        userIds[userData.email] = existing.id;
        skippedCount++;
        continue;
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      // Create user
      const user = await prisma.user.create({
        data: {
          fullName: userData.fullName,
          email: userData.email,
          phone: userData.phone,
          documentType: userData.documentType,
          documentNumber: userData.documentNumber,
          password: hashedPassword,
          role: userData.role,
          status: UserStatus.ACTIVE,
          points: Math.floor(Math.random() * 1000), // Random points for testing
        },
      });

      userIds[userData.email] = user.id;
      createdCount++;
      console.log(`  ✓ Created ${userData.email} (${userData.role})`);
    }

    // Create hierarchy relationships
    console.log('[Test Users Seed] Creating hierarchy relationships...');

    // Comando reports to Admin
    if (userIds['comando@armaredes.com'] && userIds['admin@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['comando@armaredes.com'] },
        data: { recruitedBy: userIds['admin@armaredes.com'] },
      });
      console.log('  ✓ Comando → Admin');
    }

    // Lider reports to Comando
    if (userIds['lider@armaredes.com'] && userIds['comando@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['lider@armaredes.com'] },
        data: { recruitedBy: userIds['comando@armaredes.com'] },
      });
      console.log('  ✓ Lider → Comando');
    }

    // Lider Norte reports to Comando
    if (userIds['lider.norte@armaredes.com'] && userIds['comando@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['lider.norte@armaredes.com'] },
        data: { recruitedBy: userIds['comando@armaredes.com'] },
      });
      console.log('  ✓ Lider Norte → Comando');
    }

    // Coordinadora reports to Lider
    if (userIds['coordinadora@armaredes.com'] && userIds['lider@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['coordinadora@armaredes.com'] },
        data: { recruitedBy: userIds['lider@armaredes.com'] },
      });
      console.log('  ✓ Coordinadora → Lider');
    }

    // Coord Centro reports to Lider Norte
    if (userIds['coord.centro@armaredes.com'] && userIds['lider.norte@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['coord.centro@armaredes.com'] },
        data: { recruitedBy: userIds['lider.norte@armaredes.com'] },
      });
      console.log('  ✓ Coord Centro → Lider Norte');
    }

    // Activista reports to Coordinadora
    if (userIds['activista@armaredes.com'] && userIds['coordinadora@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['activista@armaredes.com'] },
        data: { recruitedBy: userIds['coordinadora@armaredes.com'] },
      });
      console.log('  ✓ Activista → Coordinadora');
    }

    // Activista Barrio reports to Coord Centro
    if (userIds['activista.barrio@armaredes.com'] && userIds['coord.centro@armaredes.com']) {
      await prisma.user.update({
        where: { id: userIds['activista.barrio@armaredes.com'] },
        data: { recruitedBy: userIds['coord.centro@armaredes.com'] },
      });
      console.log('  ✓ Activista Barrio → Coord Centro');
    }

    console.log(`\n[Test Users Seed] ✅ Completed!`);
    console.log(`  Created: ${createdCount} users`);
    console.log(`  Skipped: ${skippedCount} users (already existed)`);
    console.log(`  Total: ${TEST_USERS.length} users`);

    console.log('\n📋 Test Users Credentials:\n');
    console.log('┌─────────────────────────┬──────────────────────────────┬──────────────────┐');
    console.log('│ Email                   │ Password                     │ Role             │');
    console.log('├─────────────────────────┼──────────────────────────────┼──────────────────┤');
    TEST_USERS.forEach(u => {
      console.log(`│ ${u.email.padEnd(23)} │ ${u.password.padEnd(28)} │ ${u.role.padEnd(16)} │`);
    });
    console.log('└─────────────────────────┴──────────────────────────────┴──────────────────┘');

    // Reset search path
    await prisma.$executeRawUnsafe(`SET search_path TO public`);

  } catch (error) {
    console.error('[Test Users Seed] ❌ Error seeding test users:', error);
    throw error;
  }
}

// Run seed if called directly
if (require.main === module) {
  const schemaName = process.argv[2] || 'camp_2024_default';
  const campaignId = process.argv[3];

  if (!campaignId) {
    console.error('Error: campaignId is required');
    console.log('Usage: npx ts-node test-users.seed.ts <schemaName> <campaignId>');
    process.exit(1);
  }

  seedTestUsers(schemaName, campaignId)
    .then(() => {
      console.log('\n✅ Seed completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}
