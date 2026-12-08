"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge, Button, Card, ErrorState, Field, Input } from "@/components/ui";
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
    <Card className="p-pad">
      <form onSubmit={pay} className="grid gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-serif text-display-5">Pay deposit</h2>
          {left !== null && <Badge variant={left < 300 ? "solid" : "line"}>Held for {mm}</Badge>}
        </div>

        <Field id="cn" label="Card number">
          <Input
            className="num"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            value={card.card_number}
            onChange={(e) => setCard({ ...card, card_number: e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim() })}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field id="ex" label="Expiry (MM/YY)">
            <Input
              className="num"
              autoComplete="cc-exp"
              placeholder="12/29"
              value={card.exp}
              onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/[^\d/]/g, "").slice(0, 5) })}
              required
            />
          </Field>
          <Field id="cv" label="CVC">
            <Input
              className="num"
              inputMode="numeric"
              autoComplete="cc-csc"
              value={card.cvc}
              onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              required
            />
          </Field>
        </div>

        {error && <ErrorState title={error} />}

        <Button type="submit" variant="primary" block loading={busy} disabled={left === 0}>
          {busy ? "Processing…" : `Pay ${money2(deposit)} deposit`}
        </Button>

        <div className="grid justify-items-start">
          <Button type="button" variant="quiet" onClick={cancel}>Cancel reservation</Button>
        </div>

        <p className="text-small text-ink-3">
          Sandbox mode. Use 4242 4242 4242 4242 with any future date. 4000 0000 0000 0002 simulates a decline. No real charge.
        </p>
      </form>
    </Card>
  );
}
