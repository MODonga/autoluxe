"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

export function AdminCarActions({ id, price, deletable }: { id: number; price: number; deletable: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try { await fn(); router.refresh(); }
    catch (e) { alert(e instanceof ClientApiError ? (e.errors ? Object.values(e.errors)[0][0] : e.message) : "Failed"); }
    finally { setBusy(false); }
  }
  function editPrice() {
    const v = prompt("New price in USD", String(Math.round(price / 100)));
    if (v === null) return;
    const n = Number(v.replace(/[^\d.]/g, ""));
    if (!n) return alert("Enter a valid price");
    run(() => call(`admin/cars/${id}`, { method: "PUT", body: { price: n } }));
  }
  function remove() {
    if (!confirm("Remove this car from the store? Existing orders keep their record.")) return;
    run(() => call(`admin/cars/${id}`, { method: "DELETE" }));
  }
  return (
    <div className="flex gap-2">
      <button disabled={busy} onClick={editPrice} className="btn btn-ghost !px-3 !py-1.5 text-xs">Edit price</button>
      {deletable && <button disabled={busy} onClick={remove} className="btn btn-ghost !px-3 !py-1.5 text-xs text-red-600">Remove</button>}
    </div>
  );
}
