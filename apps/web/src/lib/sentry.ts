import * as Sentry from '@sentry/react';

let initialized = false;

/**
 * Inicializa Sentry en el navegador solo si `NEXT_PUBLIC_SENTRY_DSN` existe
 * (se incrusta al compilar). Es idempotente y no hace nada en el servidor.
 *
 * Privacidad: no se envían cuerpos de petición, cookies, datos de formularios
 * ni breadcrumbs de interacción con la interfaz (clics/inputs).
 */
export function initSentry(): boolean {
  if (initialized) return true;
  if (typeof window === 'undefined') return false;

  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return false;

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    release: process.env.NEXT_PUBLIC_APP_VERSION || undefined,
    beforeBreadcrumb(breadcrumb) {
      // Los breadcrumbs "ui.*" pueden contener texto de campos y botones.
      if (breadcrumb.category?.startsWith('ui.')) return null;
      return breadcrumb;
    },
    beforeSend(event) {
      if (event.request) {
        delete event.request.data;
        delete event.request.cookies;
        if (event.request.headers) {
          for (const key of Object.keys(event.request.headers)) {
            const lower = key.toLowerCase();
            if (lower === 'authorization' || lower === 'cookie') {
              delete event.request.headers[key];
            }
          }
        }
      }
      return event;
    },
  });

  initialized = true;
  return true;
}

export function isSentryReady(): boolean {
  return initialized;
}

/** Reporta un error a Sentry solo si está inicializado. */
export function reportError(error: unknown): void {
  if (!initialized) return;
  Sentry.captureException(error);
}
