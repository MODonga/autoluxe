import { clsx } from "clsx";
import { money, money2 } from "@/lib/format";

/**
 * Money, set as a display number: tabular figures so columns line up.
 * Whole dollars on cards and detail, cents in the order summary.
 * `xs` is a ledger line (vehicle price, tax, fee, amount financed) that is part
 * of a column rather than a headline. Same formatter and figures as the rest.
 */
export function Price({
  cents,
  precision = "whole",
  size = "md",
  className,
}: {
  cents: number;
  precision?: "whole" | "cents";
  size?: "lg" | "md" | "sm" | "xs";
  className?: string;
}) {
  return (
    <p
      className={clsx(
        "price",
        size === "lg" && "text-price-1",
        size === "md" && "text-price-2",
        size === "sm" && "text-price-3",
        size === "xs" && "text-price-4",
        className,
      )}
    >
      {precision === "cents" ? money2(cents) : money(cents)}
    </p>
  );
}
