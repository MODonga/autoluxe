import { clsx } from "clsx";
import type { ReactNode } from "react";

/** Nothing to show. Says what happened and what to do next; never a blank panel. */
export function EmptyState({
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
    <div className={clsx("empty", className)}>
      <p className="empty-title">{title}</p>
      {copy && <p className="empty-copy">{copy}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
