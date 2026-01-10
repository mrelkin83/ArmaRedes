import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('🚀 Creando organización, campaña y usuario SUPER_ADMIN...\n');

    // Crear organización usando raw SQL
    await prisma.$executeRawUnsafe(`
      INSERT INTO "public"."organizations" (
        "id", "name", "slug", "plan", "maxUsers", "isActive", "createdAt", "updatedAt"
      ) VALUES (
        'org_default', 'Organización Default', 'default', 'FREE', 1000, true, NOW(), NOW()
      ) ON CONFLICT ("id") DO NOTHING;
    `);

    console.log('✅ Organización creada');

    // Crear campaña
    await prisma.$executeRawUnsafe(`
      INSERT INTO "public"."campaigns" (
        "id", "organizationId", "name", "schemaName", "startDate", "endDate", "status", "createdAt", "updatedAt"
      ) VALUES (
        'camp_2024_default', 'org_default', 'Campaña 2024 Default', 'camp_2024_default',
        '2024-01-01', '2024-12-31', 'ACTIVE', NOW(), NOW()
      ) ON CONFLICT ("id") DO NOTHING;
    `);

    console.log('✅ Campaña creada');

    // Crear schema de campaña
    await prisma.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "camp_2024_default"`);
    console.log('✅ Schema de campaña creado');

    // Crear tabla users
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "camp_2024_default"."users" (
        "id" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "phone" TEXT NOT NULL,
        "password" TEXT NOT NULL,
        "fullName" TEXT NOT NULL,
        "documentType" TEXT NOT NULL,
        "documentNumber" TEXT NOT NULL,
        "role" "Role" NOT NULL,
        "recruitedBy" TEXT,
        "hierarchyLevel" INTEGER NOT NULL DEFAULT 0,
        "points" INTEGER NOT NULL DEFAULT 0,
        "currentRankId" TEXT,
        "totalActivities" INTEGER NOT NULL DEFAULT 0,
        "currentStreak" INTEGER NOT NULL DEFAULT 0,
        "longestStreak" INTEGER NOT NULL DEFAULT 0,
        "lastActivityAt" TIMESTAMP(3),
        "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
        "metadata" JSONB,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "lastActiveAt" TIMESTAMP(3),
        CONSTRAINT "users_pkey" PRIMARY KEY ("id")
      )
    `);

    // Crear índice único para email
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "camp_2024_default"."users"("email")
    `);

    // Crear tabla user_hierarchy_closure
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "camp_2024_default"."user_hierarchy_closure" (
        "ancestorId" TEXT NOT NULL,
        "descendantId" TEXT NOT NULL,
        "depth" INTEGER NOT NULL,
        CONSTRAINT "user_hierarchy_closure_pkey" PRIMARY KEY ("ancestorId","descendantId")
      )
    `);

    console.log('✅ Tablas de campaña creadas');

    const passwordHash = '$2b$10$ycWRhWN77hy8NGWXbEvr4utAKRg7TDMifgUKnXbTbrISgLd600WHS';

    // Crear usuario SUPER_ADMIN
    await prisma.$executeRawUnsafe(`
      INSERT INTO "camp_2024_default"."users" (
        "id", "email", "phone", "password", "fullName", "documentType", "documentNumber",
        "role", "status", "points", "hierarchyLevel", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(), 'superadmin@armaredes.com', '+573001111111',
        '${passwordHash}', 'Super Administrador', 'CC', '1000000000',
        'CAMPAIGN_ADMIN', 'ACTIVE', 0, 0, NOW(), NOW()
      ) ON CONFLICT ("email") DO UPDATE SET "password" = EXCLUDED."password";
    `);

    // Crear auto-referencia en jerarquía
    await prisma.$executeRawUnsafe(`
      INSERT INTO "camp_2024_default"."user_hierarchy_closure" ("ancestorId", "descendantId", "depth")
      SELECT u."id", u."id", 0 FROM "camp_2024_default"."users" u
      WHERE u."email" = 'superadmin@armaredes.com'
      ON CONFLICT DO NOTHING;
    `);

    console.log('✅ Usuario Admin creado!\n');
    console.log('═══════════════════════════════════════');
    console.log('📧 Email:    superadmin@armaredes.com');
    console.log('🔑 Password: SuperAdmin123!');
    console.log('🎯 Role:     CAMPAIGN_ADMIN');
    console.log('🏢 Campaign: camp_2024_default');
    console.log('═══════════════════════════════════════\n');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
