"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-6xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-muted-foreground text-sm">Error</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="text-muted-foreground max-w-md">
        We could not load this page. Please try again.
      </p>
      {error.digest ? (
        <p className="text-muted-foreground text-xs">Ref: {error.digest}</p>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className="bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm font-medium"
      >
        Try again
      </button>
    </main>
  );
}
