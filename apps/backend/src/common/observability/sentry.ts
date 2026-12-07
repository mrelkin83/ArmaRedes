import * as Sentry from '@sentry/node';

let enabled = false;

/**
 * Inicializa Sentry solo si `SENTRY_DSN` está definido. Debe llamarse al inicio
 * de `main.ts`, antes de crear la aplicación Nest.
 *
 * Privacidad: no se envían cabeceras Authorization/Cookie ni cuerpos de
 * petición (contienen datos personales de la campaña).
 */
export function initSentry(): boolean {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return false;

  const rate = Number(process.env.SENTRY_TRACES_SAMPLE_RATE);

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    release: process.env.APP_VERSION || undefined,
    tracesSampleRate: Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : 0,
    beforeSend(event) {
      if (event.request) {
        if (event.request.headers) {
          for (const key of Object.keys(event.request.headers)) {
            const lower = key.toLowerCase();
            if (lower === 'authorization' || lower === 'cookie' || lower === 'set-cookie') {
              delete event.request.headers[key];
            }
          }
        }
        delete event.request.data;
        delete event.request.cookies;
      }
      return event;
    },
  });

  enabled = true;
  return true;
}

export function isSentryEnabled(): boolean {
  return enabled;
}

/**
 * Reporta un error a Sentry (si está activo) con etiquetas de contexto que no
 * son datos personales: solo identificadores (sin email ni nombre).
 */
export function captureServerError(
  exception: unknown,
  user?: { id?: string; sub?: string; userId?: string; campaignId?: string } | null
): void {
  if (!enabled) return;

  const tags: Record<string, string> = {};
  const userId = user?.id ?? user?.userId ?? user?.sub;
  if (userId) tags.userId = String(userId);
  if (user?.campaignId) tags.campaignId = String(user.campaignId);

  Sentry.captureException(exception, { tags });
}
