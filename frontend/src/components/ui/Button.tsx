import { clsx } from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet";
export type ButtonSize = "md" | "sm";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  quiet: "btn-quiet",
};

type BaseProps = {
  /** primary = the one forest element on the page. secondary = outline. quiet = inline text action. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
};

/**
 * The action primitive. `primary` may appear once per page: it is the forest
 * element. Anything that is not the page's single most important action is
 * `secondary`, and inline text actions are `quiet`.
 */
export function Button({
  variant = "secondary",
  size = "md",
  block = false,
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ComponentProps<"button"> & BaseProps & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={clsx("btn", VARIANT[variant], size === "sm" && "btn-sm", block && "btn-block", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className="btn-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** The same three looks on a link, for navigation that must not be a button. */
export function ButtonLink({
  variant = "secondary",
  size = "md",
  block = false,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & BaseProps) {
  return (
    <Link
      className={clsx("btn", VARIANT[variant], size === "sm" && "btn-sm", block && "btn-block", className)}
      {...rest}
    >
      {children}
    </Link>
  );
}
