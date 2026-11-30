"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { call, ClientApiError } from "@/lib/client-api";
import { money2 } from "@/lib/format";

export function PayPanel({ number, deposit, expiresAt }: { number: string; deposit: number; expiresAt: string | null }) {
  const router = useRouter();
  const [card, setCard] = useState({ card_number: "", exp: "", cvc: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, [expiresAt]);

  async function pay(e: React.FormEvent) {
    e.preventDefault(); if (busy) return;
    setBusy(true); setError("");
    const [m, y] = card.exp.split("/").map((s) => parseInt(s, 10));
    try {
      await call(`orders/${number}/pay`, { method: "POST", body: { card_number: card.card_number, exp_month: m, exp_year: y < 100 ? 2000 + y : y, cvc: card.cvc } });
      router.replace(`/orders/${number}`); router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) setError(err.errors ? Object.values(err.errors)[0][0] : err.message);
      setBusy(false);
    }
  }
  async function cancel() {
    if (!confirm("Cancel this reservation and release the car?")) return;
    await call(`orders/${number}/cancel`, { method: "POST" }); router.refresh();
  }
  const mm = left !== null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "";

  return (
    <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onSubmit={pay} className="card space-y-4 p-6">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Pay deposit</h2>{left !== null && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${left < 300 ? "bg-red-500/20 text-red-400" : "bg-surface2 text-muted"}`}>Held for {mm}</span>}</div>
      <div><label className="label" htmlFor="cn">Card number</label><input id="cn" className="input" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card.card_number} onChange={(e) => setCard({ ...card, card_number: e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim() })} required /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className="label" htmlFor="ex">Expiry (MM/YY)</label><input id="ex" className="input" autoComplete="cc-exp" placeholder="12/29" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/[^\d/]/g, "").slice(0, 5) })} required /></div>
        <div><label className="label" htmlFor="cv">CVC</label><input id="cv" className="input" inputMode="numeric" autoComplete="cc-csc" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} required /></div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy || left === 0}>{busy ? "Processing..." : `Pay ${money2(deposit)} deposit`}</button>
      <button type="button" onClick={cancel} className="w-full text-center text-sm text-muted hover:text-red-400">Cancel reservation</button>
      <p className="text-xs text-muted">Sandbox mode. Use 4242 4242 4242 4242 with any future date. 4000 0000 0000 0002 simulates a decline. No real charge.</p>
    </motion.form>
  );
}
