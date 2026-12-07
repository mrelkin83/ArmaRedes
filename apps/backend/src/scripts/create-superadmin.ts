/**
 * Crea (o actualiza) el SUPER_ADMIN de la plataforma de forma segura.
 *
 * Requiere por entorno (falla si faltan; NUNCA hay contraseña por defecto):
 *   SUPERADMIN_EMAIL     correo del superadmin
 *   SUPERADMIN_PASSWORD  contraseña, mínimo 12 caracteres
 * Opcional:
 *   SUPERADMIN_NAME      nombre visible (por defecto "Super Admin")
 *
 * La contraseña se hashea con bcrypt en tiempo de ejecución. Si el superadmin
 * ya existe NO se toca su contraseña, salvo que se pase `--reset-password`.
 *
 * Este script ya no crea tablas ni schemas `camp_*`: el esquema lo gestionan
 * exclusivamente las migraciones de Prisma (`prisma migrate deploy`).
 *
 * Uso (desarrollo, con ts-node):
 *   SUPERADMIN_EMAIL=... SUPERADMIN_PASSWORD=...
 *     npx ts-node -r tsconfig-paths/register src/scripts/create-superadmin.ts [--reset-password]
 * En producción use la versión JS: `node scripts/create-superadmin.js`
 * (ver docs/DEPLOY.md).
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const MIN_PASSWORD_LENGTH = 12;
const BCRYPT_ROUNDS = 12;

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

async function main(): Promise<void> {
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;
  const name = process.env.SUPERADMIN_NAME?.trim() || 'Super Admin';
  const resetPassword = process.argv.includes('--reset-password');

  if (!email || !password) {
    fail('SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD son obligatorias.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail('SUPERADMIN_EMAIL no es un correo válido.');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    fail(`SUPERADMIN_PASSWORD debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  }

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.superAdminUser.findUnique({ where: { email } });

    if (!existing) {
      const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await prisma.superAdminUser.create({
        data: { email, password: hash, name, role: 'SUPER_ADMIN' },
      });
      console.log(`SuperAdmin creado: ${email}`);
      return;
    }

    if (resetPassword) {
      const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await prisma.superAdminUser.update({
        where: { email },
        data: { password: hash, isActive: true },
      });
      console.log(`Contraseña restablecida para: ${email}`);
      return;
    }

    console.log(
      `El superadmin ${email} ya existe; no se modificó nada (use --reset-password para cambiar la contraseña).`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Error inesperado:', error instanceof Error ? error.message : error);
  process.exit(1);
});
