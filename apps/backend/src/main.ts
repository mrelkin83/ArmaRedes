import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { NextFunction, Request, Response } from 'express';
import { createHash, timingSafeEqual } from 'crypto';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { initSentry } from './common/observability/sentry';

const MIN_SWAGGER_PASSWORD_LENGTH = 12;

/** Compara en tiempo constante (se hashea para igualar longitudes). */
function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Middleware HTTP Basic Auth para proteger la documentación Swagger. */
function swaggerBasicAuth(user: string, password: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    if (header.startsWith('Basic ')) {
      const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
      const idx = decoded.indexOf(':');
      if (idx >= 0) {
        const okUser = safeEqual(decoded.slice(0, idx), user);
        const okPass = safeEqual(decoded.slice(idx + 1), password);
        if (okUser && okPass) return next();
      }
    }
    res.setHeader('WWW-Authenticate', 'Basic realm="ArmaRedes API docs", charset="UTF-8"');
    res.status(401).send('Autenticación requerida');
  };
}

/**
 * Decide si Swagger se monta. Fuera de producción: siempre. En producción solo
 * con SWAGGER_ENABLED=true y credenciales válidas (se protege con Basic Auth).
 */
function resolveSwagger(): { enabled: boolean; basicAuth?: { user: string; password: string } } {
  const logger = new Logger('Swagger');
  if (process.env.NODE_ENV !== 'production') return { enabled: true };

  if (process.env.SWAGGER_ENABLED !== 'true') {
    logger.log('Swagger desactivado en producción');
    return { enabled: false };
  }

  const user = process.env.SWAGGER_USER?.trim();
  const password = process.env.SWAGGER_PASSWORD ?? '';
  if (!user || password.length < MIN_SWAGGER_PASSWORD_LENGTH) {
    logger.warn(
      `SWAGGER_ENABLED=true pero faltan SWAGGER_USER o SWAGGER_PASSWORD (mínimo ${MIN_SWAGGER_PASSWORD_LENGTH} caracteres): Swagger NO se monta`
    );
    return { enabled: false };
  }

  logger.log('Swagger activo en producción, protegido con Basic Auth');
  return { enabled: true, basicAuth: { user, password } };
}

// Sentry (opcional): debe iniciarse antes de crear la aplicación.
const sentryActive = initSentry();

/**
 * PostgreSQL devuelve COUNT/SUM como BigInt y `JSON.stringify` no sabe
 * serializarlo: cualquier endpoint con agregaciones respondía
 * «Do not know how to serialize a BigInt» (500). Se define la conversión una
 * sola vez para toda la aplicación.
 */
(BigInt.prototype as any).toJSON = function () {
  const asNumber = Number(this);
  return Number.isSafeInteger(asNumber) ? asNumber : this.toString();
};

async function bootstrap() {
  const bootLogger = new Logger('Bootstrap');
  bootLogger.log(sentryActive ? 'Sentry activo' : 'Sentry desactivado (SENTRY_DSN no definido)');

  const app = await NestFactory.create(AppModule);

  // Get config service
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api');
  const corsOrigin = configService.get<string>('CORS_ORIGIN', 'http://localhost:3001');

  // Detrás de nginx: confiar en X-Forwarded-For (1 salto) para que el throttler
  // y los logs vean la IP real del cliente y no la del proxy.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Security
  app.use(helmet());

  // CORS
  app.enableCors({
    origin: corsOrigin.split(','),
    credentials: true,
  });

  // Global prefix
  app.setGlobalPrefix(apiPrefix);

  // API Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Filtro global de excepciones: traduce errores de Prisma y registra la
  // causa real en lugar de devolver un 500 opaco.
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    })
  );

  // Swagger documentation
  const swagger = resolveSwagger();
  if (swagger.enabled) {
    const config = new DocumentBuilder()
      .setTitle('ArmaRedes API')
      .setDescription(
        `
      🔴 SaaS Multi-Campaña para Movilización Política

      ## Arquitectura Genealógica

      ArmaRedes implementa un sistema genealógico inmutable donde:
      - **WhatsApp** es el canal principal de crecimiento
      - Cada usuario tiene UN padre (recruitedBy) que NO puede cambiar
      - El **Árbol de Poder** visualiza la red completa
      - Closure table para queries O(1) de descendientes

      ## Flujo de Invitaciones

      1. Usuario crea invitación WhatsApp con token criptográfico
      2. Nuevo usuario se registra usando el token
      3. Sistema establece genealogía automáticamente (recruitedBy)
      4. Relación es inmutable y rastreable

      ## Autenticación

      Usa Bearer token JWT en el header: \`Authorization: Bearer <token>\`
    `
      )
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', 'Authentication endpoints')
      .addTag('campaigns', 'Campaign management')
      .addTag('users', 'User management')
      .addTag('genealogy', '🔴 ÁRBOL DE PODER: Visualización y estadísticas genealógicas')
      .addTag('invitations', '📱 WhatsApp Invitations: Sistema principal de crecimiento')
      .addTag('network', 'Hierarchical network')
      .addTag('activities', 'Activities management')
      .addTag('gamification', 'Gamification system')
      .addTag('electoral', 'Electoral day operations')
      .addTag('analytics', 'Analytics and reports')
      .addTag('audit', 'Audit logs')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    if (swagger.basicAuth) {
      const guard = swaggerBasicAuth(swagger.basicAuth.user, swagger.basicAuth.password);
      for (const route of ['docs', 'docs-json', 'docs-yaml']) {
        app.use(`/${apiPrefix}/${route}`, guard);
      }
    }
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document);
  }

  await app.listen(port);

  console.log(`
    ╔═══════════════════════════════════════════════════════════╗
    ║                                                           ║
    ║              🚀 ArmaRedes Backend API                    ║
    ║                                                           ║
    ║  Server:       http://localhost:${port}                      ║
    ║  API:          http://localhost:${port}/${apiPrefix}               ║
    ║  Swagger:      ${swagger.enabled ? `http://localhost:${port}/${apiPrefix}/docs` : 'desactivado'}
    ║  Environment:  ${configService.get('NODE_ENV')}                      ║
    ║                                                           ║
    ╚═══════════════════════════════════════════════════════════╝
  `);
}

bootstrap();
