"use client";

import { Select } from "@/components/ui";
import { useFilterParams } from "./filter-params";

const SORTS: [string, string][] = [
  ["newest", "Newest"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["year_desc", "Year: newest"],
  ["mileage_asc", "Lowest mileage"],
];

/** Sort sits above the results, not inside the rail: it orders the list, it does
 *  not narrow it, so it never counts towards the active-filter total. */
export function ListingSort() {
  const { sp, set } = useFilterParams();
  return (
    <label className="ml-auto flex items-baseline gap-snug text-eyebrow font-medium uppercase text-ink-2">
      Sort by
      <Select
        id="sort"
        className="w-auto text-body-sm normal-case tracking-normal"
        value={sp.get("sort") ?? "newest"}
        onChange={(e) => set({ sort: e.target.value })}
      >
        {SORTS.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
    </label>
  );
}
