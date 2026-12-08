import { clsx } from "clsx";
import type { ComponentProps } from "react";

/** A paper panel with a hairline edge. No radius, no shadow. `flat` removes the
 *  edge for a group of rows that already sit on the page ground. */
export function Card({ flat = false, className, children, ...rest }: ComponentProps<"div"> & { flat?: boolean }) {
  return (
    <div className={clsx("card", flat && "card-flat", className)} {...rest}>
      {children}
    </div>
  );
}
