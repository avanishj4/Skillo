export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6">
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--color-primary)]">
          CompassOS
        </p>
        <h1 className="text-2xl font-bold mt-1 text-[var(--color-text-primary)]">
          Weekly Mission Control
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-2">
          Core backend and AI engine initialized. UI components coming in Milestone 2.
        </p>
      </div>
    </main>
  );
}
