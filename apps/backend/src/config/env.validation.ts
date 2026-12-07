/**
 * Validación de la configuración al arrancar.
 *
 * Se usa en `ConfigModule.forRoot({ validate: validateEnv })`. Reúne TODOS los
 * errores en un único mensaje (en español) para que quien despliega los corrija
 * de una vez, y nunca incluye el valor de un secreto en el mensaje.
 *
 * Las reglas de los secretos JWT coinciden con `jwt.config.ts` (mínimo 32
 * caracteres y sin valores por defecto conocidos); aquí además se exige que
 * sean distintos entre sí.
 */

type RawConfig = Record<string, unknown>;

const MIN_SECRET_LENGTH = 32;

const INSECURE_SECRETS = new Set([
  'change-this-secret-in-production',
  'change-this-refresh-secret',
  'secret',
  'changeme',
]);

const NUMERIC_VARS = ['PORT', 'DB_MAX_CONNECTIONS', 'REDIS_PORT', 'REDIS_DB'] as const;

function str(config: RawConfig, name: string): string {
  const value = config[name];
  return typeof value === 'string' ? value.trim() : '';
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateEnv(config: RawConfig): RawConfig {
  const errors: string[] = [];
  const isProduction = str(config, 'NODE_ENV') === 'production';

  // --- Siempre requeridas ---
  for (const name of ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (!str(config, name)) {
      errors.push(`Falta ${name}`);
    }
  }

  // --- Numéricas (si están definidas deben ser enteros válidos) ---
  for (const name of NUMERIC_VARS) {
    const value = str(config, name);
    if (!value) continue;
    const parsed = Number(value);
    if (!/^\d+$/.test(value) || !Number.isInteger(parsed)) {
      errors.push(`${name} debe ser un número entero positivo`);
    } else if ((name === 'PORT' || name === 'REDIS_PORT') && (parsed < 1 || parsed > 65535)) {
      errors.push(`${name} debe estar entre 1 y 65535`);
    }
  }

  const result: RawConfig = { ...config };

  if (isProduction) {
    // --- Secretos JWT ---
    const jwtSecret = str(config, 'JWT_SECRET');
    const refreshSecret = str(config, 'JWT_REFRESH_SECRET');

    for (const [name, value] of [
      ['JWT_SECRET', jwtSecret],
      ['JWT_REFRESH_SECRET', refreshSecret],
    ] as const) {
      if (!value) continue; // ya reportado como faltante
      if (value.length < MIN_SECRET_LENGTH) {
        errors.push(`${name} debe tener al menos ${MIN_SECRET_LENGTH} caracteres`);
      } else if (INSECURE_SECRETS.has(value)) {
        errors.push(`${name} usa un valor inseguro conocido; genere uno aleatorio`);
      }
    }
    if (jwtSecret && refreshSecret && jwtSecret === refreshSecret) {
      errors.push('JWT_SECRET y JWT_REFRESH_SECRET deben ser distintos entre sí');
    }

    // --- CORS ---
    const cors = str(config, 'CORS_ORIGIN');
    if (!cors) {
      errors.push('Falta CORS_ORIGIN');
    } else {
      const origins = cors
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);
      if (origins.length === 0) {
        errors.push('CORS_ORIGIN no contiene ningún origen');
      } else if (origins.some((o) => o.includes('*'))) {
        errors.push('CORS_ORIGIN no puede contener "*" en producción');
      } else if (origins.some((o) => !isHttpsUrl(o))) {
        errors.push('CORS_ORIGIN debe ser una lista, separada por comas, de URLs https válidas');
      }
    }

    // --- Frontend ---
    const frontend = str(config, 'FRONTEND_URL');
    if (!frontend) {
      errors.push('Falta FRONTEND_URL');
    } else if (!isHttpsUrl(frontend)) {
      errors.push('FRONTEND_URL debe ser una URL https válida');
    }

    // --- Redis ---
    for (const name of ['REDIS_HOST', 'REDIS_PORT', 'REDIS_PASSWORD']) {
      if (!str(config, name)) {
        errors.push(`Falta ${name}`);
      }
    }

    // --- Archivos subidos ---
    if (!str(config, 'UPLOADS_DIR')) {
      result.UPLOADS_DIR = '/app/uploads';
    }
  }

  // --- Sentry (opcional) ---
  const sentryDsn = str(config, 'SENTRY_DSN');
  if (sentryDsn && !isHttpUrl(sentryDsn)) {
    errors.push('SENTRY_DSN debe ser una URL válida');
  }
  const sampleRate = str(config, 'SENTRY_TRACES_SAMPLE_RATE');
  if (sampleRate) {
    const rate = Number(sampleRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
      errors.push('SENTRY_TRACES_SAMPLE_RATE debe ser un número entre 0 y 1');
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Configuración de entorno inválida (${errors.length} ${errors.length === 1 ? 'problema' : 'problemas'}):\n` +
        errors.map((e) => `  - ${e}`).join('\n') +
        '\nRevise las variables de entorno (.env / .env.production) antes de arrancar.'
    );
  }

  return result;
}
