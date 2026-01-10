const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function getCampaignId() {
  try {
    const campaign = await prisma.campaign.findFirst();

    if (campaign) {
      console.log('Campaign ID:', campaign.id);
      console.log('Schema Name:', campaign.schemaName);
      console.log('Name:', campaign.name);
    } else {
      console.log('No campaign found');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

getCampaignId();
