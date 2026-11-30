import Link from "next/link";

export default function NotFound() {
  return <div className="mx-auto max-w-md px-4 py-28 text-center"><p className="font-display text-6xl font-bold gold-text">404</p><p className="mt-3 text-muted">We couldn&apos;t find that page.</p><Link href="/cars" className="btn btn-primary mt-8">Browse cars</Link></div>;
}
