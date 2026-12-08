import { clsx } from "clsx";
import type { ComponentProps } from "react";

/** A single-line text control. States: hover, focus-visible, invalid, disabled. */
export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={clsx("input", className)} {...rest} />;
}
