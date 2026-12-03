import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-3xl bg-bg-surface p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold text-text-primary">Page not found</h1>
        <p className="text-base text-text-secondary">
          That page does not exist. Head back to your weekly plan.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
        >
          Back to This week
        </Link>
      </div>
    </main>
  );
}
