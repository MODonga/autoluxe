import { clsx } from "clsx";
import type { ComponentProps } from "react";

/** A native select with the palette's own chevron. Keep the native element: it
 *  is keyboard and mobile friendly for free. */
export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <select className={clsx("select", className)} {...rest}>
      {children}
    </select>
  );
}
