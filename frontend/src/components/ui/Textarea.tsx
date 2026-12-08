import { clsx } from "clsx";
import type { ComponentProps } from "react";

/** A multi-line text control. States: hover, focus-visible, invalid, disabled. */
export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={clsx("textarea", className)} {...rest} />;
}
