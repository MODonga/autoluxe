"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client-api";
import type { User } from "@/lib/types";

// Part of the shell: the header's account control. Styling comes from the
// design tokens; the sign-in, menu and sign-out behaviour is unchanged.
export function UserMenu({ user }: { user: User | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  if (!user) {
    return (
      <div className="head-account">
        <Link href="/login" className="signin">Sign in</Link>
        <span className="hidden sm:inline">
          <Link href="/register" className="signin">Create account</Link>
        </span>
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
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="account-btn">
        <span className="account-initial" aria-hidden="true">{user.name[0]?.toUpperCase()}</span>
        {/* Below 640px the initial is all that renders and it is aria-hidden, so
            without the sr-only name the control has no accessible name at 390 and
            axe button-name fails on every signed-in page. The visible first name
            is aria-hidden so a screen reader hears the full name once, not twice. */}
        <span className="hidden sm:inline" aria-hidden="true">{user.name.split(" ")[0]}</span>
        <span className="sr-only">{user.name}</span>
      </button>
      {open && (
        <div className="menu" role="menu" onClick={() => setOpen(false)}>
          <Link role="menuitem" href="/orders">My orders</Link>
          <Link role="menuitem" href="/favorites">Saved cars</Link>
          <Link role="menuitem" href="/test-drives">Test drives</Link>
          {user.role === "admin" && (
            <Link role="menuitem" href="/admin">Admin panel</Link>
          )}
          <div className="menu-sep" />
          <button type="button" role="menuitem" onClick={logout}>Sign out</button>
        </div>
      )}
    </div>
  );
}
