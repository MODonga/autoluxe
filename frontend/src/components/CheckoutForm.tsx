"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";
import type { Order } from "@/lib/types";

export function CheckoutForm({ carId, defaultName }: { carId: number; defaultName: string }) {
  const router = useRouter();
  const [f, setF] = useState({ billing_name: defaultName, billing_address: "", billing_city: "", billing_postal: "", billing_country: "US", notes: "" });
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // One key per form instance: a double click or retry can never create two orders.
  const idem = useRef(crypto.randomUUID());

  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy) return;
    setBusy(true); setErrs({}); setError("");
    try {
      const r = await call<{ data: Order }>("orders", { method: "POST", body: { car_id: carId, ...f }, headers: { "Idempotency-Key": idem.current } });
      router.push(`/orders/${r.data.number}?pay=1`);
    } catch (err) {
      if (err instanceof ClientApiError) { setErrs(err.errors ?? {}); setError(err.errors ? "" : err.message); }
      setBusy(false);
    }
  }
  const inp = (k: keyof typeof f, label: string, extra = "") => (
    <div className={extra}><label className="label" htmlFor={k}>{label}</label><input id={k} className="input" required={k !== "notes"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} maxLength={k === "billing_country" ? 2 : 255} />{errs[k] && <p className="mt-1 text-xs text-red-600">{errs[k][0]}</p>}</div>
  );
  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h1 className="font-display text-2xl font-bold">Checkout</h1>
      <h2 className="font-display text-lg font-semibold">Billing details</h2>
      {inp("billing_name", "Full name")}{inp("billing_address", "Street address")}
      <div className="grid grid-cols-2 gap-4">{inp("billing_city", "City")}{inp("billing_postal", "ZIP / postal code")}</div>
      {inp("billing_country", "Country (2-letter code)")}{inp("notes", "Notes (optional)")}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Reserving…" : "Reserve and continue to payment"}</button>
      <p className="text-xs text-muted">The car is held for 30 minutes while you pay the deposit.</p>
    </form>
  );
}
