'use client';

interface ErrorFallbackProps {
  onRetry?: () => void;
}

/** Pantalla amable para errores inesperados de la interfaz. */
export function ErrorFallback({ onRetry }: ErrorFallbackProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
        Algo salió mal. Recarga la página.
      </h1>
      <p className="max-w-md text-sm text-gray-600 dark:text-gray-400">
        Ocurrió un error inesperado. Si el problema continúa, inténtalo de nuevo en unos minutos.
      </p>
      <button
        type="button"
        onClick={() => (onRetry ? onRetry() : window.location.reload())}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Recargar
      </button>
    </div>
  );
}
