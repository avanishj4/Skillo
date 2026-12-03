"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Intentionally silent in production UI; Next.js handles server error logging
    void error;
  }, [error]);

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-3xl bg-bg-surface p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold text-text-primary">
          Something went wrong
        </h1>
        <p className="text-base text-text-secondary">
          Your local plan and progress are still saved on this device. Try reloading this view.
        </p>
        <button
          type="button"
          onClick={reset}
          className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
