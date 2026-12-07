'use client';

import { useEffect } from 'react';
import { ErrorFallback } from '@/components/ErrorFallback';
import { initSentry, reportError } from '@/lib/sentry';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    initSentry();
    reportError(error);
  }, [error]);

  return <ErrorFallback onRetry={reset} />;
}
