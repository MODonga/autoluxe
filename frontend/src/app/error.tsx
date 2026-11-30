"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="mx-auto max-w-md px-4 py-28 text-center"><p className="font-display text-2xl font-bold">Something went wrong</p><p className="mt-2 text-muted">Please try again in a moment.</p><button onClick={reset} className="btn btn-primary mt-8">Retry</button></div>;
}
