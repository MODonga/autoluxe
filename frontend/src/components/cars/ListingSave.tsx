"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

/**
 * The save heart on a listing card. Same request, same optimistic update and the
 * same rollback as the shared FavoriteButton, but built for the card's photo
 * corner: square, paper ground, ink fill. Kept as a page component so the shared
 * button (also used by the car page) is not restyled from here.
 */
export function ListingSave({ carId, slug, initial }: { carId: number; slug: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setOn((v) => !v); // optimistic
    try {
      const r = await call<{ is_favorite: boolean }>(`favorites/${slug}`, { method: "POST" });
      setOn(r.is_favorite);
    } catch (err) {
      setOn((v) => !v); // roll back
      if (err instanceof ClientApiError && err.status === 401) router.push(`/login?next=/cars/${slug}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={on ? "Remove from favorites" : "Save to favorites"}
      aria-pressed={on}
      data-car={carId}
      className="grid h-7 w-7 place-items-center rounded-hairline border border-line-control bg-paper text-ink transition-colors hover:border-ink"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 13.6S1.6 9.9 1.6 5.7A3.3 3.3 0 0 1 8 4.1a3.3 3.3 0 0 1 6.4 1.6c0 4.2-6.4 7.9-6.4 7.9z" fill={on ? "currentColor" : "none"} />
      </svg>
    </button>
  );
}
