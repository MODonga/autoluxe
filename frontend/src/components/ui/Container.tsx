import { clsx } from "clsx";
import type { ReactNode } from "react";

/** The page gutter and measure: every block of a page sits in one of these. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx("wrap", className)}>{children}</div>;
}
