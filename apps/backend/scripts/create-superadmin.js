/**
 * Equivalente en JavaScript de src/scripts/create-superadmin.ts para ejecutarlo
 * dentro de la imagen de producción (que no incluye ts-node):
 *
 *   docker compose --env-file .env.production -f infrastructure/docker/docker-compose.prod.yml \
 *     run --rm -e SUPERADMIN_EMAIL=... -e SUPERADMIN_PASSWORD=... \
 *     backend node scripts/create-superadmin.js [--reset-password]
 *
 * Exige SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD (>= 12 caracteres). No tiene
 * contraseña por defecto y no cambia la de un superadmin existente salvo con
 * --reset-password. Mantener sincronizado con la versión .ts.
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

async function main() {
  const email = (process.env.SUPERADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD || '';
  const name = (process.env.SUPERADMIN_NAME || '').trim() || 'Super Admin';
  const reset = process.argv.includes('--reset-password');

  if (!email || !password) fail('SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD son obligatorias.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('SUPERADMIN_EMAIL no es un correo válido.');
  if (password.length < 12) fail('SUPERADMIN_PASSWORD debe tener al menos 12 caracteres.');

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.superAdminUser.findUnique({ where: { email } });
    if (!existing) {
      await prisma.superAdminUser.create({
        data: { email, password: await bcrypt.hash(password, 12), name, role: 'SUPER_ADMIN' },
      });
      console.log(`SuperAdmin creado: ${email}`);
    } else if (reset) {
      await prisma.superAdminUser.update({
        where: { email },
        data: { password: await bcrypt.hash(password, 12), isActive: true },
      });
      console.log(`Contraseña restablecida para: ${email}`);
    } else {
      console.log(`El superadmin ${email} ya existe; no se modificó nada (use --reset-password).`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('Error inesperado:', e instanceof Error ? e.message : e);
  process.exit(1);
});
