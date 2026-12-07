import { HealthController } from './health.controller';

describe('HealthController', () => {
  const makeRes = () => ({ status: jest.fn() }) as any;

  const build = (opts: { db?: 'ok' | 'fail' | 'hang'; redis?: 'ok' | 'fail' | 'none' }) => {
    const prisma = {
      $queryRaw: jest.fn().mockImplementation(() => {
        if (opts.db === 'fail') return Promise.reject(new Error('conexión rechazada'));
        if (opts.db === 'hang') return new Promise(() => undefined);
        return Promise.resolve([{ '?column?': 1 }]);
      }),
    };
    const redis = {
      getClient: jest.fn().mockImplementation(() => {
        if (opts.redis === 'none') return null;
        return {
          ping: jest
            .fn()
            .mockImplementation(() =>
              opts.redis === 'fail' ? Promise.reject(new Error('boom')) : Promise.resolve('PONG')
            ),
        };
      }),
    };
    return new HealthController(prisma as any, redis as any);
  };

  it('responde 200 ok cuando database y redis están arriba', async () => {
    const res = makeRes();
    const body = await build({ db: 'ok', redis: 'ok' }).check(res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(body.status).toBe('ok');
    expect(body.checks).toEqual({ database: 'up', redis: 'up' });
    expect(typeof body.uptimeSeconds).toBe('number');
    expect(typeof body.version).toBe('string');
  });

  it('responde 503 degraded si Redis no está disponible', async () => {
    const res = makeRes();
    const body = await build({ db: 'ok', redis: 'none' }).check(res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(body.status).toBe('degraded');
    expect(body.checks).toEqual({ database: 'up', redis: 'down' });
  });

  it('responde 503 degraded si la base de datos falla, sin filtrar el error', async () => {
    const res = makeRes();
    const body = await build({ db: 'fail', redis: 'ok' }).check(res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(body.checks).toEqual({ database: 'down', redis: 'up' });
    expect(JSON.stringify(body)).not.toContain('conexión rechazada');
  });

  it('marca down cuando la comprobación excede el timeout de 2 s', async () => {
    jest.useFakeTimers();
    try {
      const res = makeRes();
      const promise = build({ db: 'hang', redis: 'ok' }).check(res);
      await jest.advanceTimersByTimeAsync(2100);
      const body = await promise;

      expect(res.status).toHaveBeenCalledWith(503);
      expect(body.checks.database).toBe('down');
    } finally {
      jest.useRealTimers();
    }
  });

  it('live responde ok sin tocar dependencias', () => {
    const controller = build({});
    expect(controller.live()).toEqual({ status: 'ok' });
  });
});
