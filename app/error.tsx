'use client';

import { useEffect } from 'react';

/**
 * Top-level error boundary. The message is deliberately generic: internal
 * error details never reach the customer's browser.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled application error', error.digest ?? error.message);
  }, [error]);

  return (
    <div className="grid min-h-dvh place-items-center bg-ink-50 px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">
          Something went wrong
        </h1>
        <p className="mt-2 text-ink-600">
          Sorry — that did not work. Please try again. If it keeps happening,
          call the restaurant and we will take your order over the phone.
        </p>
        {error.digest ? (
          <p className="mt-2 text-xs text-ink-400">Reference: {error.digest}</p>
        ) : null}
        <button type="button" className="btn-primary mt-6" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
