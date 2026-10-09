/**
 * System Roles
 */
export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  CAMPAIGN_ADMIN: 'CAMPAIGN_ADMIN',
  COMANDO_CENTRAL: 'COMANDO_CENTRAL',
  LIDER_NODO: 'LIDER_NODO',
  COORDINADOR: 'COORDINADOR',
  ACTIVISTA: 'ACTIVISTA',
  TESTIGO_ELECTORAL: 'TESTIGO_ELECTORAL',
  AUDITOR: 'AUDITOR',
} as const;

export type RoleType = (typeof ROLES)[keyof typeof ROLES];

/**
 * Permission Matrix - RBAC
 */
export const PERMISSIONS = {
  // Campaigns
  'campaigns:create': [ROLES.SUPER_ADMIN],
  'campaigns:read': [ROLES.SUPER_ADMIN, ROLES.CAMPAIGN_ADMIN],
  'campaigns:update': [ROLES.SUPER_ADMIN, ROLES.CAMPAIGN_ADMIN],
  'campaigns:delete': [ROLES.SUPER_ADMIN],

  // Users
  'users:create': [
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
  ],
  'users:read': '*', // All authenticated users
  'users:update': [
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
  ],
  'users:delete': [ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL],

  // Activities
  'activities:create': [
    ROLES.ACTIVISTA,
    ROLES.COORDINADOR,
    ROLES.LIDER_NODO,
    ROLES.COMANDO_CENTRAL,
  ],
  'activities:read': '*',
  'activities:approve': [
    ROLES.COORDINADOR,
    ROLES.LIDER_NODO,
    ROLES.COMANDO_CENTRAL,
    ROLES.CAMPAIGN_ADMIN,
  ],
  'activities:reject': [
    ROLES.COORDINADOR,
    ROLES.LIDER_NODO,
    ROLES.COMANDO_CENTRAL,
    ROLES.CAMPAIGN_ADMIN,
  ],

  // Gamification
  'rewards:claim': [ROLES.ACTIVISTA, ROLES.COORDINADOR, ROLES.LIDER_NODO],
  'rewards:manage': [ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL],

  // Electoral
  'electoral:witness': [ROLES.TESTIGO_ELECTORAL],
  'electoral:incidents': [
    ROLES.TESTIGO_ELECTORAL,
    ROLES.COORDINADOR,
    ROLES.LIDER_NODO,
    ROLES.COMANDO_CENTRAL,
  ],

  // Analytics
  'analytics:view-own': [ROLES.COORDINADOR, ROLES.LIDER_NODO],
  'analytics:view-all': [ROLES.COMANDO_CENTRAL, ROLES.CAMPAIGN_ADMIN],
  'analytics:export': [ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.AUDITOR],

  // Audit
  'audit:read': [ROLES.CAMPAIGN_ADMIN, ROLES.AUDITOR],
  'audit:export': [ROLES.CAMPAIGN_ADMIN, ROLES.AUDITOR],
} as const;

/**
 * Hierarchical permissions - roles that can manage subordinates
 */
export const HIERARCHICAL_ROLES: string[] = [
  ROLES.COORDINADOR,
  ROLES.LIDER_NODO,
  ROLES.COMANDO_CENTRAL,
  ROLES.CAMPAIGN_ADMIN,
];

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: string, permission: string): boolean {
  const allowedRoles = PERMISSIONS[permission];
  if (!allowedRoles) return false;
  if (allowedRoles === '*') return true;
  return allowedRoles.includes(role);
}

/**
 * Check if a role can manage subordinates
 */
export function canManageSubordinates(role: string): boolean {
  return HIERARCHICAL_ROLES.includes(role);
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: string): string[] {
  return Object.keys(PERMISSIONS).filter((permission) => hasPermission(role, permission));
}
