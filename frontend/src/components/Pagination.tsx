import Link from "next/link";

export function Pagination({ page, last, params }: { page: number; last: number; params: Record<string, string> }) {
  if (last <= 1) return null;
  const href = (p: number) => `/cars?${new URLSearchParams({ ...params, page: String(p) })}`;
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter((p) => p === 1 || p === last || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
      {page > 1 && <Link className="btn btn-ghost !py-2" href={href(page - 1)}>Prev</Link>}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="text-muted">…</span>}
          <Link href={href(p)} aria-current={p === page ? "page" : undefined} className={`grid h-10 w-10 place-items-center rounded-lg text-sm ${p === page ? "bg-accent font-bold text-black" : "border border-line hover:bg-surface2"}`}>{p}</Link>
        </span>
      ))}
      {page < last && <Link className="btn btn-ghost !py-2" href={href(page + 1)}>Next</Link>}
    </nav>
  );
}
