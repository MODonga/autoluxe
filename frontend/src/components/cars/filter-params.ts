"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/**
 * The one place the listing writes the query string. A filter change patches the
 * current params and always drops `page`, so a narrower result set never opens on
 * a page that no longer exists. Extracted so the rail and the sort control above
 * the results share it instead of each keeping its own copy.
 */
export function useFilterParams() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  function set(patch: Record<string, string | null>) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    start(() => router.push(`${path}?${next.toString()}`, { scroll: false }));
  }

  function clearAll() {
    start(() => router.push(path));
  }

  // `sort` and `page` are not filters: they never count towards "Clear all (n)".
  const activeCount = [...sp.keys()].filter((k) => k !== "page" && k !== "sort").length;

  return { sp, set, clearAll, pending, activeCount };
}
