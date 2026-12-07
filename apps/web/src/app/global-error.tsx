'use client';

import { useEffect } from 'react';
import { initSentry, reportError } from '@/lib/sentry';

// Reemplaza el layout raíz: no hay Tailwind ni providers disponibles, por eso
// se usan estilos en línea.
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    initSentry();
    reportError(error);
  }, [error]);

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
          textAlign: 'center',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <h1 style={{ fontSize: 20, margin: 0 }}>Algo salió mal. Recarga la página.</h1>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            background: '#2563eb',
            color: '#fff',
            border: 0,
            borderRadius: 6,
            padding: '8px 16px',
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Recargar
        </button>
      </body>
    </html>
  );
}
