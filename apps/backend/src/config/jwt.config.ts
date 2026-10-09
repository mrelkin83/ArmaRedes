import { registerAs } from '@nestjs/config';

const INSECURE_DEFAULTS = new Set([
  'change-this-secret-in-production',
  'change-this-refresh-secret',
  'secret',
  'changeme',
]);

/**
 * Resuelve un secreto de firma.
 *
 * En producción no se admiten valores por defecto: firmar tokens con un
 * secreto conocido permite a cualquiera emitir tokens válidos. El refresh
 * token en particular no tenía `JWT_REFRESH_SECRET` definido y caía siempre en
 * la constante pública de este archivo.
 */
function resolveSecret(
  value: string | undefined,
  variableName: string,
  fallback: string,
): string {
  const isProduction = process.env.NODE_ENV === 'production';
  const secret = value?.trim();

  if (!secret || INSECURE_DEFAULTS.has(secret) || secret.length < 32) {
    if (isProduction) {
      throw new Error(
        `${variableName} no está configurada o es insegura. ` +
          'Define un secreto aleatorio de al menos 32 caracteres antes de arrancar en producción.',
      );
    }

    // eslint-disable-next-line no-console
    console.warn(
      `⚠️  ${variableName} no está configurada; se usa un valor de desarrollo. ` +
        'No lo uses fuera de tu máquina local.',
    );

    return secret || fallback;
  }

  return secret;
}

export const jwtConfig = registerAs('jwt', () => ({
  secret: resolveSecret(
    process.env.JWT_SECRET,
    'JWT_SECRET',
    'dev-only-access-secret-change-me',
  ),
  expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshSecret: resolveSecret(
    // Si no hay secreto de refresh propio, se deriva del de acceso para no
    // reutilizar literalmente el mismo valor en ambos tipos de token.
    process.env.JWT_REFRESH_SECRET ??
      (process.env.JWT_SECRET ? `${process.env.JWT_SECRET}:refresh` : undefined),
    'JWT_REFRESH_SECRET',
    'dev-only-refresh-secret-change-me',
  ),
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
}));
