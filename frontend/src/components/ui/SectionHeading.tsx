import { clsx } from "clsx";
import type { ReactNode } from "react";

/**
 * The heading furniture every section uses: optional eyebrow, a serif title,
 * and an optional aside that sits on the same baseline as the title.
 */
export function SectionHeading({
  title,
  eyebrow,
  aside,
  as: Tag = "h2",
  id,
  className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  aside?: ReactNode;
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
}) {
  return (
    <div className={clsx("section-head", className)}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <Tag className="section-head-title" id={id}>
          {title}
        </Tag>
      </div>
      {aside && <div className="section-aside">{aside}</div>}
    </div>
  );
}
