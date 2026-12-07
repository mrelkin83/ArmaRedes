'use client';

import * as Sentry from '@sentry/react';
import { useState } from 'react';
import { ErrorFallback } from '@/components/ErrorFallback';
import { initSentry } from '@/lib/sentry';

/**
 * Inicializa Sentry (si hay DSN) y envuelve la app en un ErrorBoundary con un
 * fallback en español. Sin DSN, el boundary sigue mostrando el fallback pero
 * no reporta nada.
 */
export function SentryProvider({ children }: { children: React.ReactNode }) {
  // Inicialización perezosa y única, antes del primer render de los hijos.
  useState(() => initSentry());

  return (
    <Sentry.ErrorBoundary fallback={<ErrorFallback />}>{children}</Sentry.ErrorBoundary>
  );
}
