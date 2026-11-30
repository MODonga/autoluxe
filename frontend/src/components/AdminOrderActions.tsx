"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

export function AdminOrderActions({ number, status }: { number: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (status !== "paid") return null;
  async function go(to: "completed" | "refunded") {
    if (!confirm(`Mark order ${number} as ${to}?`)) return;
    setBusy(true);
    try { await call(`admin/orders/${number}/transition`, { method: "POST", body: { status: to } }); router.refresh(); }
    catch (e) { alert(e instanceof ClientApiError ? e.message : "Failed"); }
    finally { setBusy(false); }
  }
  return <div className="flex gap-2"><button disabled={busy} className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => go("completed")}>Deliver</button><button disabled={busy} className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => go("refunded")}>Refund</button></div>;
}
