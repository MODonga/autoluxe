import { clsx } from "clsx";

/** The bordered arrow that closes a card or a row. Decorative: the link around
 *  it carries the accessible name. */
export function Chevron({
  direction = "right",
  className,
}: {
  direction?: "right" | "down";
  className?: string;
}) {
  return (
    <span className={clsx("chev", className)} aria-hidden="true">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3">
        {direction === "right" ? <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" /> : <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" />}
      </svg>
    </span>
  );
}
