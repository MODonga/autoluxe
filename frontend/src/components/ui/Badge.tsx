import { clsx } from "clsx";
import type { ReactNode } from "react";

/** A small state label over a photograph or beside a heading. `solid` sits on a
 *  photo, `line` is an outlined status chip. */
export function Badge({
  children,
  variant = "solid",
  className,
}: {
  children: ReactNode;
  variant?: "solid" | "line";
  className?: string;
}) {
  return <span className={clsx("badge", variant === "line" && "badge-line", className)}>{children}</span>;
}
