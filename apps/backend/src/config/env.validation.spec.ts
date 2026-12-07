import { validateEnv } from './env.validation';

const SECRET_A = 'a'.repeat(40);
const SECRET_B = 'b'.repeat(40);

const devBase = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_SECRET: 'dev-secret',
  JWT_REFRESH_SECRET: 'dev-refresh',
};

const prodBase = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://u:p@postgres:5432/db',
  JWT_SECRET: SECRET_A,
  JWT_REFRESH_SECRET: SECRET_B,
  CORS_ORIGIN: 'https://app.example.com',
  FRONTEND_URL: 'https://app.example.com',
  REDIS_HOST: 'redis',
  REDIS_PORT: '6379',
  REDIS_PASSWORD: 'redis-pass-123',
};

function errorMessage(config: Record<string, unknown>): string {
  try {
    validateEnv(config);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error('validateEnv no lanzó error');
}

describe('validateEnv', () => {
  it('acepta una configuración mínima válida en desarrollo', () => {
    expect(() => validateEnv(devBase)).not.toThrow();
  });

  it('acepta una configuración de producción completa y aplica UPLOADS_DIR por defecto', () => {
    const result = validateEnv(prodBase);
    expect(result.UPLOADS_DIR).toBe('/app/uploads');
  });

  it('respeta UPLOADS_DIR si viene definido', () => {
    expect(validateEnv({ ...prodBase, UPLOADS_DIR: '/data/up' }).UPLOADS_DIR).toBe('/data/up');
  });

  it('exige las variables siempre requeridas', () => {
    const msg = errorMessage({ NODE_ENV: 'development' });
    expect(msg).toContain('Falta DATABASE_URL');
    expect(msg).toContain('Falta JWT_SECRET');
    expect(msg).toContain('Falta JWT_REFRESH_SECRET');
  });

  it('en producción con faltantes lista todos los errores juntos', () => {
    const msg = errorMessage({ NODE_ENV: 'production' });
    for (const name of [
      'DATABASE_URL',
      'JWT_SECRET',
      'JWT_REFRESH_SECRET',
      'CORS_ORIGIN',
      'FRONTEND_URL',
      'REDIS_HOST',
      'REDIS_PORT',
      'REDIS_PASSWORD',
    ]) {
      expect(msg).toContain(`Falta ${name}`);
    }
  });

  it('rechaza secretos cortos sin imprimir su valor', () => {
    const msg = errorMessage({ ...prodBase, JWT_SECRET: 'corto-secreto-x' });
    expect(msg).toContain('JWT_SECRET debe tener al menos 32 caracteres');
    expect(msg).not.toContain('corto-secreto-x');
  });

  it('rechaza secretos iguales entre sí', () => {
    const msg = errorMessage({ ...prodBase, JWT_REFRESH_SECRET: SECRET_A });
    expect(msg).toContain('deben ser distintos');
    expect(msg).not.toContain(SECRET_A);
  });

  it('rechaza CORS con "*"', () => {
    expect(errorMessage({ ...prodBase, CORS_ORIGIN: '*' })).toContain(
      'CORS_ORIGIN no puede contener "*"'
    );
  });

  it('rechaza CORS con http en producción', () => {
    expect(errorMessage({ ...prodBase, CORS_ORIGIN: 'http://app.example.com' })).toContain(
      'URLs https'
    );
  });

  it('acepta varios orígenes https separados por comas', () => {
    expect(() =>
      validateEnv({ ...prodBase, CORS_ORIGIN: 'https://a.example.com, https://b.example.com' })
    ).not.toThrow();
  });

  it('valida los tipos numéricos', () => {
    const msg = errorMessage({ ...devBase, PORT: 'abc', REDIS_PORT: '99999' });
    expect(msg).toContain('PORT debe ser un número entero positivo');
    expect(msg).toContain('REDIS_PORT debe estar entre 1 y 65535');
  });

  it('valida SENTRY_TRACES_SAMPLE_RATE', () => {
    expect(errorMessage({ ...devBase, SENTRY_TRACES_SAMPLE_RATE: '2' })).toContain(
      'SENTRY_TRACES_SAMPLE_RATE'
    );
  });
});
