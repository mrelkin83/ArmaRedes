import { PrismaClient, PermissionCategory, Role } from '@prisma/client';

const prisma = new PrismaClient();

// Define all permissions in the system
const PERMISSIONS = [
  // USERS category
  { code: 'users.view', category: PermissionCategory.USERS, name: 'Ver Usuarios', description: 'Ver lista de usuarios' },
  { code: 'users.create', category: PermissionCategory.USERS, name: 'Crear Usuarios', description: 'Crear nuevos usuarios' },
  { code: 'users.edit', category: PermissionCategory.USERS, name: 'Editar Usuarios', description: 'Editar información de usuarios' },
  { code: 'users.delete', category: PermissionCategory.USERS, name: 'Eliminar Usuarios', description: 'Eliminar/suspender usuarios' },
  { code: 'users.assign_territories', category: PermissionCategory.USERS, name: 'Asignar Territorios', description: 'Asignar territorios a usuarios' },
  { code: 'users.manage_permissions', category: PermissionCategory.USERS, name: 'Gestionar Permisos', description: 'Gestionar permisos de otros usuarios' },
  { code: 'users.view_hierarchy', category: PermissionCategory.USERS, name: 'Ver Jerarquía', description: 'Ver jerarquía completa' },
  { code: 'users.export', category: PermissionCategory.USERS, name: 'Exportar Usuarios', description: 'Exportar datos de usuarios' },
  { code: 'users.import', category: PermissionCategory.USERS, name: 'Importar Usuarios', description: 'Importar usuarios masivamente' },

  // TERRITORIES category
  { code: 'territories.view', category: PermissionCategory.TERRITORIES, name: 'Ver Territorios', description: 'Ver territorios' },
  { code: 'territories.create', category: PermissionCategory.TERRITORIES, name: 'Crear Territorios', description: 'Crear territorios' },
  { code: 'territories.edit', category: PermissionCategory.TERRITORIES, name: 'Editar Territorios', description: 'Editar territorios' },
  { code: 'territories.delete', category: PermissionCategory.TERRITORIES, name: 'Eliminar Territorios', description: 'Eliminar territorios' },
  { code: 'territories.assign', category: PermissionCategory.TERRITORIES, name: 'Asignar Territorios', description: 'Asignar territorios a usuarios' },
  { code: 'territories.import', category: PermissionCategory.TERRITORIES, name: 'Importar Territorios', description: 'Importar territorios' },
  { code: 'territories.export', category: PermissionCategory.TERRITORIES, name: 'Exportar Territorios', description: 'Exportar territorios' },
  { code: 'territories.view_map', category: PermissionCategory.TERRITORIES, name: 'Ver Mapa', description: 'Acceder a visualización de mapas' },

  // ACTIVITIES category
  { code: 'activities.view', category: PermissionCategory.ACTIVITIES, name: 'Ver Actividades', description: 'Ver actividades' },
  { code: 'activities.create', category: PermissionCategory.ACTIVITIES, name: 'Crear Actividades', description: 'Crear actividades' },
  { code: 'activities.edit', category: PermissionCategory.ACTIVITIES, name: 'Editar Actividades', description: 'Editar propias actividades' },
  { code: 'activities.edit_all', category: PermissionCategory.ACTIVITIES, name: 'Editar Todas', description: 'Editar cualquier actividad' },
  { code: 'activities.delete', category: PermissionCategory.ACTIVITIES, name: 'Eliminar Actividades', description: 'Eliminar actividades' },
  { code: 'activities.approve', category: PermissionCategory.ACTIVITIES, name: 'Aprobar Actividades', description: 'Aprobar actividades' },
  { code: 'activities.reject', category: PermissionCategory.ACTIVITIES, name: 'Rechazar Actividades', description: 'Rechazar actividades' },
  { code: 'activities.assign', category: PermissionCategory.ACTIVITIES, name: 'Asignar Actividades', description: 'Asignar actividades a usuarios' },
  { code: 'activities.export', category: PermissionCategory.ACTIVITIES, name: 'Exportar Actividades', description: 'Exportar reporte de actividades' },

  // GAMIFICATION category
  { code: 'gamification.view', category: PermissionCategory.GAMIFICATION, name: 'Ver Gamificación', description: 'Ver puntos y rankings' },
  { code: 'gamification.manage_points', category: PermissionCategory.GAMIFICATION, name: 'Gestionar Puntos', description: 'Gestionar puntos manualmente' },
  { code: 'gamification.manage_ranks', category: PermissionCategory.GAMIFICATION, name: 'Gestionar Rangos', description: 'Gestionar rangos' },
  { code: 'gamification.manage_badges', category: PermissionCategory.GAMIFICATION, name: 'Gestionar Insignias', description: 'Gestionar insignias' },
  { code: 'gamification.manage_rewards', category: PermissionCategory.GAMIFICATION, name: 'Gestionar Recompensas', description: 'Gestionar recompensas' },
  { code: 'gamification.approve_claims', category: PermissionCategory.GAMIFICATION, name: 'Aprobar Reclamaciones', description: 'Aprobar reclamaciones de premios' },

  // ELECTORAL category
  { code: 'electoral.view', category: PermissionCategory.ELECTORAL, name: 'Ver Electoral', description: 'Ver información electoral' },
  { code: 'electoral.manage_polling_stations', category: PermissionCategory.ELECTORAL, name: 'Gestionar Mesas', description: 'Gestionar mesas de votación' },
  { code: 'electoral.assign_witnesses', category: PermissionCategory.ELECTORAL, name: 'Asignar Testigos', description: 'Asignar testigos electorales' },
  { code: 'electoral.record_results', category: PermissionCategory.ELECTORAL, name: 'Registrar Resultados', description: 'Registrar resultados' },
  { code: 'electoral.consolidate', category: PermissionCategory.ELECTORAL, name: 'Consolidar Resultados', description: 'Consolidar resultados' },
  { code: 'electoral.export', category: PermissionCategory.ELECTORAL, name: 'Exportar Electoral', description: 'Exportar reportes electorales' },
  { code: 'electoral.manage_incidents', category: PermissionCategory.ELECTORAL, name: 'Gestionar Incidentes', description: 'Gestionar incidentes' },

  // REPORTS category
  { code: 'reports.view_dashboard', category: PermissionCategory.REPORTS, name: 'Ver Dashboard', description: 'Ver dashboard general' },
  { code: 'reports.view_analytics', category: PermissionCategory.REPORTS, name: 'Ver Analíticas', description: 'Ver análisis avanzados' },
  { code: 'reports.export_all', category: PermissionCategory.REPORTS, name: 'Exportar Reportes', description: 'Exportar todos los reportes' },
  { code: 'reports.custom', category: PermissionCategory.REPORTS, name: 'Reportes Personalizados', description: 'Crear reportes personalizados' },

  // CAMPAIGN category
  { code: 'campaign.view_settings', category: PermissionCategory.CAMPAIGN, name: 'Ver Configuración', description: 'Ver configuración' },
  { code: 'campaign.edit_settings', category: PermissionCategory.CAMPAIGN, name: 'Editar Configuración', description: 'Editar configuración' },
  { code: 'campaign.manage_branding', category: PermissionCategory.CAMPAIGN, name: 'Gestionar Marca', description: 'Gestionar marca/branding' },
  { code: 'campaign.view_billing', category: PermissionCategory.CAMPAIGN, name: 'Ver Facturación', description: 'Ver facturación' },
  { code: 'campaign.manage_integrations', category: PermissionCategory.CAMPAIGN, name: 'Gestionar Integraciones', description: 'Gestionar integraciones' },

  // COMMUNICATIONS category
  { code: 'communications.send_notifications', category: PermissionCategory.COMMUNICATIONS, name: 'Enviar Notificaciones', description: 'Enviar notificaciones' },
  { code: 'communications.send_whatsapp', category: PermissionCategory.COMMUNICATIONS, name: 'Enviar WhatsApp', description: 'Enviar mensajes WhatsApp' },
  { code: 'communications.view_templates', category: PermissionCategory.COMMUNICATIONS, name: 'Ver Plantillas', description: 'Ver plantillas' },
  { code: 'communications.manage_templates', category: PermissionCategory.COMMUNICATIONS, name: 'Gestionar Plantillas', description: 'Gestionar plantillas' },
];

// Define role permissions (default permissions for each role)
const ROLE_PERMISSIONS: Record<Role, string[]> = {
  // CAMPAIGN_ADMIN - All permissions
  [Role.CAMPAIGN_ADMIN]: PERMISSIONS.map(p => p.code),

  // COMANDO_CENTRAL - All except campaign settings
  [Role.COMANDO_CENTRAL]: [
    'users.view', 'users.create', 'users.edit', 'users.assign_territories', 'users.view_hierarchy', 'users.export', 'users.import',
    'territories.view', 'territories.create', 'territories.edit', 'territories.assign', 'territories.import', 'territories.export', 'territories.view_map',
    'activities.view', 'activities.create', 'activities.edit', 'activities.edit_all', 'activities.approve', 'activities.reject', 'activities.assign', 'activities.export',
    'gamification.view', 'gamification.manage_points', 'gamification.manage_ranks', 'gamification.manage_badges', 'gamification.manage_rewards', 'gamification.approve_claims',
    'electoral.view', 'electoral.manage_polling_stations', 'electoral.assign_witnesses', 'electoral.record_results', 'electoral.consolidate', 'electoral.export', 'electoral.manage_incidents',
    'reports.view_dashboard', 'reports.view_analytics', 'reports.export_all', 'reports.custom',
    'campaign.view_settings',
    'communications.send_notifications', 'communications.send_whatsapp', 'communications.view_templates', 'communications.manage_templates',
  ],

  // LIDER_NODO - Node leader
  [Role.LIDER_NODO]: [
    'users.view', 'users.create', 'users.edit', 'users.assign_territories',
    'territories.view', 'territories.assign', 'territories.view_map',
    'activities.view', 'activities.create', 'activities.edit', 'activities.edit_all', 'activities.approve', 'activities.reject', 'activities.assign', 'activities.export',
    'gamification.view', 'gamification.manage_points',
    'electoral.view', 'electoral.assign_witnesses', 'electoral.manage_incidents',
    'reports.view_dashboard', 'reports.view_analytics',
    'communications.send_notifications',
  ],

  // COORDINADOR - Coordinator
  [Role.COORDINADOR]: [
    'users.view', 'users.create',
    'territories.view', 'territories.view_map',
    'activities.view', 'activities.create', 'activities.edit', 'activities.approve', 'activities.reject',
    'gamification.view',
    'electoral.view', 'electoral.assign_witnesses',
    'reports.view_dashboard',
    'communications.send_notifications',
  ],

  // ACTIVISTA - Activist
  [Role.ACTIVISTA]: [
    'users.view',
    'territories.view', 'territories.view_map',
    'activities.view', 'activities.create', 'activities.edit',
    'gamification.view',
    'electoral.view',
    'reports.view_dashboard',
  ],

  // TESTIGO_ELECTORAL - Electoral witness
  [Role.TESTIGO_ELECTORAL]: [
    'electoral.view',
    'electoral.record_results',
    'electoral.manage_incidents',
    'reports.view_dashboard',
  ],

  // AUDITOR - Auditor (read-only)
  [Role.AUDITOR]: [
    'users.view',
    'territories.view', 'territories.view_map',
    'activities.view',
    'gamification.view',
    'electoral.view',
    'reports.view_dashboard', 'reports.view_analytics', 'reports.export_all', 'reports.custom',
  ],
};

export async function seedPermissions(campaignSchemaName: string) {
  console.log(`[Permissions Seed] Seeding permissions for schema: ${campaignSchemaName}`);

  try {
    // Set schema for multi-tenant
    await prisma.$executeRawUnsafe(`SET search_path TO "${campaignSchemaName}"`);

    // Step 1: Create all permissions
    console.log('[Permissions Seed] Creating permissions...');
    const createdPermissions: Record<string, string> = {};

    for (const perm of PERMISSIONS) {
      const permission = await prisma.permission.upsert({
        where: { code: perm.code },
        update: {},
        create: perm,
      });
      createdPermissions[perm.code] = permission.id;
      console.log(`  ✓ ${perm.code}`);
    }

    console.log(`[Permissions Seed] Created ${Object.keys(createdPermissions).length} permissions`);

    // Step 2: Create role permissions
    console.log('[Permissions Seed] Creating role permissions...');
    let rolePermCount = 0;

    for (const [role, permCodes] of Object.entries(ROLE_PERMISSIONS)) {
      for (const permCode of permCodes) {
        const permissionId = createdPermissions[permCode];
        if (!permissionId) {
          console.warn(`  ⚠ Permission not found: ${permCode}`);
          continue;
        }

        await prisma.rolePermission.upsert({
          where: {
            role_permissionId: {
              role: role as Role,
              permissionId,
            },
          },
          update: {},
          create: {
            role: role as Role,
            permissionId,
            granted: true,
          },
        });
        rolePermCount++;
      }
      console.log(`  ✓ ${role}: ${permCodes.length} permissions`);
    }

    console.log(`[Permissions Seed] Created ${rolePermCount} role permissions`);
    console.log('[Permissions Seed] ✅ Permissions seeded successfully!');

    // Reset search path
    await prisma.$executeRawUnsafe(`SET search_path TO public`);

  } catch (error) {
    console.error('[Permissions Seed] ❌ Error seeding permissions:', error);
    throw error;
  }
}

// Run seed if called directly
if (require.main === module) {
  const schemaName = process.argv[2] || 'campaign_default';

  seedPermissions(schemaName)
    .then(() => {
      console.log('Seed completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}
