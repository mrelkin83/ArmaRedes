import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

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
  SwaggerModule.setup(`${apiPrefix}/docs`, app, document);

  await app.listen(port);

  console.log(`
    ╔═══════════════════════════════════════════════════════════╗
    ║                                                           ║
    ║              🚀 ArmaRedes Backend API                    ║
    ║                                                           ║
    ║  Server:       http://localhost:${port}                      ║
    ║  API:          http://localhost:${port}/${apiPrefix}               ║
    ║  Swagger:      http://localhost:${port}/${apiPrefix}/docs          ║
    ║  Environment:  ${configService.get('NODE_ENV')}                      ║
    ║                                                           ║
    ╚═══════════════════════════════════════════════════════════╝
  `);
}

bootstrap();
