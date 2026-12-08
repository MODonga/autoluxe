import { clsx } from "clsx";
import type { ReactNode } from "react";

export type BadgeVariant = "solid" | "outlined" | "filled" | "muted" | "line";

const VARIANT: Record<BadgeVariant, string> = {
  solid: "",
  outlined: "badge-outlined",
  /** Legacy name for `outlined`, kept so a page mid-restyle still compiles. */
  line: "badge-outlined",
  filled: "badge-filled",
  muted: "badge-muted",
};

/**
 * A small state label over a photograph or beside a heading. `solid` sits on a
 * photo. A status chip is `outlined` while the state is in flight, `filled` once
 * it is settled, and `muted` once it is dead (expired, cancelled), so the
 * structure carries the state and not only the word inside it.
 */
export function Badge({
  children,
  variant = "solid",
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return <span className={clsx("badge", VARIANT[variant], className)}>{children}</span>;
}
