"use client";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

export function FavoriteButton({ carId, slug, initial }: { carId: number; slug: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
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
    <motion.button
      whileTap={{ scale: 0.8 }}
      onClick={toggle}
      aria-label={on ? "Remove from favorites" : "Save to favorites"}
      aria-pressed={on}
      className="glass grid h-9 w-9 place-items-center rounded-full"
      data-car={carId}
    >
      <motion.svg key={String(on)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} width="18" height="18" viewBox="0 0 24 24" fill={on ? "var(--color-star)" : "none"} stroke={on ? "var(--color-star)" : "currentColor"} strokeWidth="2">
        <path d="M12 21s-7-4.6-9.3-9.1C1 8.6 3 5 6.5 5c2 0 3.5 1.1 5.5 3 2-1.9 3.5-3 5.5-3C21 5 23 8.6 21.3 11.9 19 16.4 12 21 12 21z" />
      </motion.svg>
    </motion.button>
  );
}
