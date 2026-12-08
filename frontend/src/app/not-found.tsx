import Link from "next/link";

export default function NotFound() {
  return <div className="mx-auto max-w-md px-4 py-28 text-center"><h1 className="font-display text-6xl font-bold price">404</h1><p className="mt-3 text-muted">We couldn&apos;t find that page.</p><Link href="/cars" className="btn btn-primary mt-8">Browse cars</Link></div>;
}
