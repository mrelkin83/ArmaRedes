import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

interface DaneDepartamento {
  codigo: string;
  nombre: string;
  region: string;
}

interface DaneMunicipio {
  codigo: string;
  nombre: string;
  departamento: string;
}

/**
 * Seed script to populate Colombian territories
 *
 * Usage:
 * 1. Set CAMPAIGN_ID environment variable
 * 2. Run: pnpm ts-node src/database/seed/seed-territories.ts
 *
 * Or use the API endpoint: POST /v1/campaigns/:campaignId/territories/import/colombia
 */
async function seedTerritories() {
  const campaignId = process.env.CAMPAIGN_ID;

  if (!campaignId) {
    console.error('Error: CAMPAIGN_ID environment variable is required');
    console.log(
      'Usage: CAMPAIGN_ID=<campaign-id> pnpm ts-node src/database/seed/seed-territories.ts'
    );
    process.exit(1);
  }

  console.log(`Starting territory seed for campaign: ${campaignId}`);

  try {
    // Get campaign
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error(`Campaign with ID ${campaignId} not found`);
    }

    console.log(`Campaign found: ${campaign.name}`);
    console.log(`Schema: ${campaign.schemaName}`);

    // Switch to campaign schema
    await prisma.$executeRawUnsafe(`SET search_path TO "${campaign.schemaName}"`);

    // Fetch departments from API Colombia
    console.log('\nFetching departments from API Colombia...');
    const deptResponse = await axios.get<DaneDepartamento[]>(
      'https://api-colombia.com/api/v1/Department'
    );
    const departments = deptResponse.data;
    console.log(`Found ${departments.length} departments`);

    let totalMunicipalities = 0;

    // Import each department
    for (const dept of departments) {
      console.log(`\nProcessing department: ${dept.nombre} (${dept.codigo})`);

      // Create department
      await prisma.$executeRawUnsafe(`
        INSERT INTO "${campaign.schemaName}"."Territory" ("id", "type", "name", "code", "parentId", "polygon")
        VALUES (gen_random_uuid(), 'DEPARTAMENTO', '${dept.nombre.replace(/'/g, "''")}', '${dept.codigo}', NULL, NULL)
        ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name"
        RETURNING "id", "code";
      `);

      // Fetch municipalities for this department
      try {
        const munResponse = await axios.get<DaneMunicipio[]>(
          `https://api-colombia.com/api/v1/Department/${dept.codigo}/cities`
        );
        const municipalities = munResponse.data;

        console.log(`  Found ${municipalities.length} municipalities`);

        // Import municipalities
        for (const mun of municipalities) {
          await prisma.$executeRawUnsafe(`
            INSERT INTO "${campaign.schemaName}"."Territory" ("id", "type", "name", "code", "parentId", "polygon")
            SELECT gen_random_uuid(), 'MUNICIPIO', '${mun.nombre.replace(/'/g, "''")}', '${mun.codigo}', "id", NULL
            FROM "${campaign.schemaName}"."Territory"
            WHERE "code" = '${dept.codigo}'
            ON CONFLICT ("code") DO NOTHING;
          `);
        }

        totalMunicipalities += municipalities.length;
      } catch (error) {
        console.error(
          `  Error fetching municipalities for ${dept.nombre}:`,
          error instanceof Error ? error.message : String(error)
        );
      }

      // Small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    console.log('\n=== Seed Summary ===');
    console.log(`Departments imported: ${departments.length}`);
    console.log(`Municipalities imported: ${totalMunicipalities}`);
    console.log('Seed completed successfully!');
  } catch (error) {
    console.error('Seed failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed
seedTerritories().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
