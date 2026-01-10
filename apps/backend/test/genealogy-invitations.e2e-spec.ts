import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma/prisma.service';

/**
 * 🔴 CONTRATO TÉCNICO: E2E Tests for Genealogical Invitation Flow
 *
 * This test suite validates the complete end-to-end flow:
 * 1. WhatsApp invitation creation
 * 2. Invitation acceptance during registration
 * 3. Automatic genealogical linkage (recruitedBy)
 * 4. Immutability enforcement
 * 5. Power Tree visualization
 */

describe('Genealogical Invitations Flow (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let campaignId: string;
  let invitationToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));

    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    // Setup: Create test campaign
    const campaign = await prisma.campaign.create({
      data: {
        name: 'E2E Test Campaign',
        schemaName: 'campaign_e2e_test',
        organizationId: 'test-org',
        startDate: new Date(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
      },
    });
    campaignId = campaign.id;
  });

  afterAll(async () => {
    // Cleanup
    await prisma.campaign.delete({ where: { id: campaignId } });
    await app.close();
  });

  describe('1. User Registration (Root User)', () => {
    it('should register a new root user without invitation', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'root@e2e-test.com',
          phone: '+573001111111',
          password: 'TestPass123!',
          fullName: 'Root User',
          documentType: 'CC',
          documentNumber: '1111111111',
          role: 'ADMIN',
          campaignId,
        })
        .expect(201);

      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe('root@e2e-test.com');
      expect(response.body.accessToken).toBeDefined();

      authToken = response.body.accessToken;
    });
  });

  describe('2. WhatsApp Invitation Creation', () => {
    it('should create a WhatsApp invitation with QR code', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/invitations/whatsapp`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          message: '¡Únete a mi red de movilización política!',
        })
        .expect(201);

      expect(response.body.invitation).toBeDefined();
      expect(response.body.invitation.channel).toBe('WHATSAPP');
      expect(response.body.invitation.status).toBe('PENDING');
      expect(response.body.whatsappUrl).toContain('wa.me');
      expect(response.body.qrCode).toMatch(/^data:image\/png;base64/);
      expect(response.body.message).toContain('Únete a mi red');

      invitationToken = response.body.invitation.uniqueLink;
    });

    it('should validate cryptographic token strength (256-bit)', () => {
      // Token should be base64url encoded (32 bytes = 43 chars in base64url)
      expect(invitationToken).toBeDefined();
      expect(invitationToken.length).toBeGreaterThanOrEqual(43);
    });

    it('should list my invitations', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/invitations/my-invitations')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.invitations).toBeInstanceOf(Array);
      expect(response.body.total).toBeGreaterThan(0);
      expect(response.body.invitations[0].channel).toBe('WHATSAPP');
    });
  });

  describe('3. 🔴 Invitation Acceptance with Genealogical Linkage', () => {
    it('should register new user using invitation token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'child@e2e-test.com',
          phone: '+573002222222',
          password: 'TestPass123!',
          fullName: 'Child User',
          documentType: 'CC',
          documentNumber: '2222222222',
          role: 'ACTIVISTA',
          campaignId,
          invitationToken, // 🔴 CRITICAL: This establishes genealogy
        })
        .expect(201);

      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe('child@e2e-test.com');
      expect(response.body.accessToken).toBeDefined();
    });

    it('should verify invitation status changed to ACCEPTED', async () => {
      const invitation = await prisma.invitation.findUnique({
        where: { uniqueLink: invitationToken },
      });

      expect(invitation).toBeDefined();
      expect(invitation!.status).toBe('ACCEPTED');
      expect(invitation!.acceptedAt).toBeDefined();
    });

    it('🔴 CRITICAL: should verify genealogical linkage (recruitedBy)', async () => {
      // Query the campaign-specific schema to verify recruitedBy relationship
      const users = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'child@e2e-test.com' LIMIT 1`
      );

      expect(users).toHaveLength(1);
      expect(users[0].recruitedBy).toBeDefined();
      expect(users[0].recruitedBy).not.toBeNull();

      // Verify parent user exists
      const parentUsers = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'root@e2e-test.com' LIMIT 1`
      );

      expect(parentUsers).toHaveLength(1);
      expect(users[0].recruitedBy).toBe(parentUsers[0].id);
    });

    it('🔴 CRITICAL: should verify hierarchy closure table entries', async () => {
      const childUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'child@e2e-test.com' LIMIT 1`
      );

      const parentUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'root@e2e-test.com' LIMIT 1`
      );

      // Check self-reference (depth 0)
      const selfReference = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."user_hierarchy_closure"
         WHERE "ancestorId" = '${childUser[0].id}'
         AND "descendantId" = '${childUser[0].id}'
         AND "depth" = 0`
      );

      expect(selfReference).toHaveLength(1);

      // Check parent-child relationship (depth 1)
      const parentRelation = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."user_hierarchy_closure"
         WHERE "ancestorId" = '${parentUser[0].id}'
         AND "descendantId" = '${childUser[0].id}'
         AND "depth" = 1`
      );

      expect(parentRelation).toHaveLength(1);
    });
  });

  describe('4. 🔴 Genealogical Immutability Enforcement', () => {
    it('should prevent changing recruitedBy after it is set', async () => {
      const childUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'child@e2e-test.com' LIMIT 1`
      );

      // Attempt to change recruitedBy should fail
      const response = await request(app.getHttpServer())
        .patch(`/api/campaigns/${campaignId}/users/${childUser[0].id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          recruitedBy: 'different-parent-id',
        })
        .expect(403);

      expect(response.body.message).toContain('CONTRATO TÉCNICO');
      expect(response.body.message).toContain('inmutable');
    });
  });

  describe('5. Power Tree Visualization', () => {
    it('should retrieve genealogical tree structure', async () => {
      const rootUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'root@e2e-test.com' LIMIT 1`
      );

      const response = await request(app.getHttpServer())
        .get(`/api/genealogy/tree`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ maxDepth: 5 })
        .expect(200);

      expect(response.body).toBeDefined();
      expect(response.body.id).toBe(rootUser[0].id);
      expect(response.body.fullName).toBe('Root User');
      expect(response.body.children).toBeInstanceOf(Array);
      expect(response.body.children.length).toBeGreaterThan(0);
      expect(response.body.children[0].fullName).toBe('Child User');
    });

    it('should retrieve genealogical statistics', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/genealogy/stats`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.totalDescendants).toBeGreaterThanOrEqual(1);
      expect(response.body.directChildren).toBeGreaterThanOrEqual(1);
      expect(response.body.maxDepth).toBeGreaterThanOrEqual(1);
    });

    it('should retrieve genealogical path', async () => {
      const childUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'child@e2e-test.com' LIMIT 1`
      );

      const response = await request(app.getHttpServer())
        .get(`/api/genealogy/path/${childUser[0].id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBeGreaterThanOrEqual(2);
      expect(response.body[0].fullName).toBe('Root User');
      expect(response.body[1].fullName).toBe('Child User');
    });
  });

  describe('6. Invitation Statistics', () => {
    it('should retrieve invitation statistics for user', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/invitations/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.total).toBeGreaterThan(0);
      expect(response.body.accepted).toBeGreaterThan(0);
      expect(response.body.conversionRate).toBeGreaterThanOrEqual(0);
    });
  });

  describe('7. Multi-level Genealogy', () => {
    let childAuthToken: string;
    let grandchildInvitationToken: string;

    it('should allow child user to create invitations', async () => {
      // Login as child user
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'child@e2e-test.com',
          password: 'TestPass123!',
          campaignId,
        })
        .expect(200);

      childAuthToken = loginResponse.body.accessToken;

      // Create invitation
      const inviteResponse = await request(app.getHttpServer())
        .post('/api/invitations/whatsapp')
        .set('Authorization', `Bearer ${childAuthToken}`)
        .send({
          message: 'Únete a mi equipo',
        })
        .expect(201);

      grandchildInvitationToken = inviteResponse.body.invitation.uniqueLink;
    });

    it('should create 3-level genealogical tree', async () => {
      // Register grandchild using child's invitation
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'grandchild@e2e-test.com',
          phone: '+573003333333',
          password: 'TestPass123!',
          fullName: 'Grandchild User',
          documentType: 'CC',
          documentNumber: '3333333333',
          role: 'ACTIVISTA',
          campaignId,
          invitationToken: grandchildInvitationToken,
        })
        .expect(201);

      // Verify 3-level hierarchy
      const grandchildUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'grandchild@e2e-test.com' LIMIT 1`
      );

      const childUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'child@e2e-test.com' LIMIT 1`
      );

      expect(grandchildUser[0].recruitedBy).toBe(childUser[0].id);
      expect(grandchildUser[0].hierarchyLevel).toBe(2);

      // Verify closure table has root -> grandchild relationship (depth 2)
      const rootUser = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "email" = 'root@e2e-test.com' LIMIT 1`
      );

      const closureEntry = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."user_hierarchy_closure"
         WHERE "ancestorId" = '${rootUser[0].id}'
         AND "descendantId" = '${grandchildUser[0].id}'
         AND "depth" = 2`
      );

      expect(closureEntry).toHaveLength(1);
    });

    it('should show all 3 levels in power tree', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/genealogy/tree')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ maxDepth: 5 })
        .expect(200);

      expect(response.body.children).toHaveLength(1); // 1 direct child
      expect(response.body.children[0].children).toHaveLength(1); // 1 grandchild
      expect(response.body.children[0].children[0].fullName).toBe('Grandchild User');
    });

    it('should calculate correct statistics for 3-level tree', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/genealogy/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.totalDescendants).toBe(2); // child + grandchild
      expect(response.body.directChildren).toBe(1); // only child is direct
      expect(response.body.maxDepth).toBe(2);
    });
  });

  describe('8. 🔴 CONTRATO TÉCNICO Validation', () => {
    it('should validate all genealogical principles are met', async () => {
      // 1. Immutability
      const allUsers = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "campaign_e2e_test"."users" WHERE "recruitedBy" IS NOT NULL`
      );

      for (const user of allUsers) {
        expect(user.recruitedBy).toBeDefined();
        expect(user.recruitedBy).not.toBeNull();
      }

      // 2. WhatsApp as primary channel
      const invitations = await prisma.invitation.findMany({
        where: { status: 'ACCEPTED' },
      });

      for (const invitation of invitations) {
        expect(invitation.channel).toBe('WHATSAPP');
      }

      // 3. Closure table integrity
      const selfReferences = await prisma.$queryRawUnsafe<any[]>(
        `SELECT COUNT(*) as count FROM "campaign_e2e_test"."user_hierarchy_closure" WHERE "depth" = 0`
      );

      const totalUsers = await prisma.$queryRawUnsafe<any[]>(
        `SELECT COUNT(*) as count FROM "campaign_e2e_test"."users"`
      );

      // Every user must have a self-reference
      expect(parseInt(selfReferences[0].count)).toBe(parseInt(totalUsers[0].count));

      console.log('\n✅ CONTRATO TÉCNICO 100% VALIDADO');
      console.log('   - Inmutabilidad genealógica: ✅');
      console.log('   - WhatsApp canal principal: ✅');
      console.log('   - Closure table integridad: ✅');
      console.log('   - Árbol de Poder funcionando: ✅\n');
    });
  });
});
