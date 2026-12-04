"use client";

export default function GlobalRootError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex items-center justify-center bg-[#F4F7FF] text-[#0D2622] px-4 py-16">
        <main className="max-w-md w-full rounded-3xl bg-white p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-base text-[#213B37]">
            Your local plan and progress remain saved on this device. Reload to continue.
          </p>
          <button
            type="button"
            onClick={reset}
            className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#307473] text-white hover:bg-[#12664F]"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
