import { clsx } from "clsx";
import type { ReactNode } from "react";

/**
 * `solid` sits on a photograph. `outlined` is a status chip on paper or band,
 * `filled` once the state is settled, `muted` once it is dead.
 *
 * `line` is gone rather than aliased to `outlined`. It meant the outlined chip,
 * and an alias would have kept a chip that sits on a photograph compiling while
 * it rendered ink on an image. A caller that wants a chip over a photo wants
 * `solid`, and the build now makes it say so.
 */
export type BadgeVariant = "solid" | "outlined" | "filled" | "muted";

const VARIANT: Record<BadgeVariant, string> = {
  solid: "",
  outlined: "badge-outlined",
  filled: "badge-filled",
  muted: "badge-muted",
};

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
