"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { call } from "@/lib/client-api";
import type { User } from "@/lib/types";

export function UserMenu({ user }: { user: User | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className="rounded px-2 py-2 text-sm font-medium text-muted transition-colors hover:text-fg">Sign in</Link>
        <span className="hidden sm:block"><Link href="/register" className="btn btn-primary !py-2">Create account</Link></span>
      </div>
    );
  }

  async function logout() {
    await call("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn btn-ghost !py-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-xs font-bold text-[color:var(--on-accent)]">{user.name[0]?.toUpperCase()}</span>
        <span className="hidden sm:inline">{user.name.split(" ")[0]}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }} className="card absolute right-0 mt-2 w-52 p-1.5 text-sm shadow-2xl" onClick={() => setOpen(false)}>
            <Link className="block rounded-lg px-3 py-2 hover:bg-surface2" href="/orders">My orders</Link>
            <Link className="block rounded-lg px-3 py-2 hover:bg-surface2" href="/favorites">Saved cars</Link>
            <Link className="block rounded-lg px-3 py-2 hover:bg-surface2" href="/test-drives">Test drives</Link>
            {user.role === "admin" && <Link className="block rounded-lg px-3 py-2 text-accent hover:bg-surface2" href="/admin">Admin panel</Link>}
            <button onClick={logout} className="block w-full rounded-lg px-3 py-2 text-left text-[#ff7a5c] hover:bg-surface2">Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
