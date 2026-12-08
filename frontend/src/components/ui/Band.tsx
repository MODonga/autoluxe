import { clsx } from "clsx";
import type { ReactNode } from "react";

/**
 * A full-width horizontal band. `warm` is the one #E7DDCB band a page may use,
 * `dark` is the near-black band, `bone` is plain page ground with section
 * rhythm. Content sits inside the page gutter for you.
 */
export function Band({
  tone = "warm",
  className,
  innerClassName,
  children,
  ...rest
}: {
  tone?: "warm" | "dark" | "bone";
  className?: string;
  innerClassName?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section
      className={clsx(tone === "warm" && "band", tone === "dark" && "band-dark", tone === "bone" && "py-section", className)}
      {...rest}
    >
      <div className={clsx("wrap", innerClassName)}>{children}</div>
    </section>
  );
}
