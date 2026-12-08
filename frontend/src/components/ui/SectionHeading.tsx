import { clsx } from "clsx";
import type { ReactNode } from "react";

/** `page` is the display-3 page head. `section` steps down for a heading under a
 *  page head, `column` for a panel or column head inside a section. */
export type SectionHeadingSize = "page" | "section" | "column";

const SIZE: Record<SectionHeadingSize, string> = {
  page: "",
  section: "text-display-4",
  column: "text-display-5",
};

/**
 * The heading furniture every section uses: optional eyebrow, a serif title,
 * and an optional aside that sits on the same baseline as the title.
 * `size` picks the title step, so a panel head does not have to be a plain h2
 * with a size utility bolted on.
 */
export function SectionHeading({
  title,
  eyebrow,
  aside,
  as: Tag = "h2",
  size = "page",
  id,
  className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  aside?: ReactNode;
  as?: "h1" | "h2" | "h3";
  size?: SectionHeadingSize;
  id?: string;
  className?: string;
}) {
  return (
    <div className={clsx("section-head", className)}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <Tag className={clsx("section-head-title", SIZE[size])} id={id}>
          {title}
        </Tag>
      </div>
      {aside && <div className="section-aside">{aside}</div>}
    </div>
  );
}
