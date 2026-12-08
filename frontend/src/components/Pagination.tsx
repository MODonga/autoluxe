import Link from "next/link";
import { Chevron } from "@/components/ui";

const item = "inline-flex h-8 min-w-8 items-center justify-center rounded-hairline border text-caption num";

export function Pagination({ page, last, params }: { page: number; last: number; params: Record<string, string> }) {
  if (last <= 1) return null;
  const href = (p: number) => `/cars?${new URLSearchParams({ ...params, page: String(p) })}`;
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter((p) => p === 1 || p === last || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-roomy flex items-center gap-tight border-t border-line-strong pt-inner" aria-label="Pagination">
      {page > 1 ? (
        <Link className={`${item} border-transparent hover:border-line-strong`} href={href(page - 1)}>
          Prev
        </Link>
      ) : (
        <span className={`${item} border-transparent text-ink-3`}>Prev</span>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-tight">
          {i > 0 && pages[i - 1] !== p - 1 && <span className={`${item} border-transparent text-ink-3`}>…</span>}
          <Link
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${item} ${p === page ? "border-ink" : "border-transparent hover:border-line-strong"}`}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < last && (
        <Link className="ml-auto inline-flex h-8 items-center gap-snug rounded-hairline border border-line-strong px-inner text-caption hover:bg-ink hover:text-bone" href={href(page + 1)}>
          Next <Chevron bare />
        </Link>
      )}
    </nav>
  );
}
