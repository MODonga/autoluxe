import { clsx } from "clsx";
import type { ReactNode } from "react";

/**
 * Something failed. Announced as it appears. The palette has no red, so the
 * error reads through structure: an ink rule, a label and the message itself.
 */
export function ErrorState({
  title,
  copy,
  action,
  className,
}: {
  title: ReactNode;
  copy?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("error-block", className)} role="alert">
      <p className="error-title">{title}</p>
      {copy && <p className="error-copy">{copy}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
