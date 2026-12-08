import { clsx } from "clsx";
import type { ReactNode } from "react";

/**
 * A field label. Field renders one for you; use this directly when you are
 * labelling a group of controls (a row of chips, a slider) that has no single
 * input to bind to.
 */
export function Label({
  htmlFor,
  children,
  className,
}: {
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("label", className)} htmlFor={htmlFor}>
      {children}
    </label>
  );
}
