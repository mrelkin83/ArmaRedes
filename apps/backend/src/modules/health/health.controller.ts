import { Controller, Get, Logger, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../database/prisma/prisma.service';
import { RedisService } from '../../database/redis/redis.service';

const CHECK_TIMEOUT_MS = 2000;

type CheckResult = 'up' | 'down';

function resolveVersion(): string {
  if (process.env.APP_VERSION) return process.env.APP_VERSION;
  // El build empaqueta todo en dist/main.js (webpack), así que la ruta relativa
  // varía según se ejecute desde src/ (ts-node/jest) o desde dist/.
  const candidates = [
    join(process.cwd(), 'package.json'),
    join(__dirname, '../package.json'),
    join(__dirname, '../../../package.json'),
  ];
  for (const file of candidates) {
    try {
      const pkg = JSON.parse(readFileSync(file, 'utf8'));
      if (typeof pkg.version === 'string') return pkg.version;
    } catch {
      // probar el siguiente candidato
    }
  }
  return 'unknown';
}

/**
 * Salud del servicio. Público y sin rate limit: lo consultan Docker, nginx y
 * el script de despliegue con alta frecuencia.
 */
@ApiExcludeController()
@Public()
@SkipThrottle({ short: true, medium: true, long: true, default: true })
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);
  private readonly version = resolveVersion();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService
  ) {}

  /** Readiness: comprueba Postgres y Redis (2 s de timeout cada uno). */
  @Get()
  async check(@Res({ passthrough: true }) res: Response) {
    const [database, redis] = await Promise.all([
      this.run('database', async () => {
        await this.prisma.$queryRaw`SELECT 1`;
      }),
      this.run('redis', async () => {
        const client = this.redis.getClient();
        if (!client) throw new Error('sin conexión');
        await client.ping();
      }),
    ]);

    const healthy = database === 'up' && redis === 'up';
    res.status(healthy ? 200 : 503);

    return {
      status: healthy ? 'ok' : 'degraded',
      checks: { database, redis },
      uptimeSeconds: Math.round(process.uptime()),
      version: this.version,
    };
  }

  /** Liveness: el proceso responde; no toca dependencias. */
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  private async run(name: string, fn: () => Promise<void>): Promise<CheckResult> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        fn(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), CHECK_TIMEOUT_MS);
        }),
      ]);
      return 'up';
    } catch (error) {
      // Solo el motivo en el log; nada de esto llega al cliente.
      this.logger.warn(`Health check "${name}" falló: ${(error as Error).message}`);
      return 'down';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
