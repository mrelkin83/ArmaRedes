-- Crear Organización
INSERT INTO organizations (id, name, slug, "primaryColor", plan, "maxUsers", "isActive", "createdAt", "updatedAt")
VALUES (
  'org_armaredes_2024',
  'ArmaRedes',
  'armaredes',
  '#1e40af',
  'FREE',
  1000,
  true,
  NOW(),
  NOW()
);

-- Crear Campaña
INSERT INTO campaigns (id, "organizationId", name, "schemaName", "startDate", "endDate", status, "createdAt", "updatedAt")
VALUES (
  'camp_2024_default',
  'org_armaredes_2024',
  'Campaña Principal 2024',
  'campaign_2024',
  '2024-01-01',
  '2025-12-31',
  'ACTIVE',
  NOW(),
  NOW()
);
