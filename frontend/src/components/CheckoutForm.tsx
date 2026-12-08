"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";
import { useMounted } from "@/lib/use-mounted";
import type { Order } from "@/lib/types";
import { Button, ErrorState, Field, Input } from "@/components/ui";

export function CheckoutForm({ carId, defaultName }: { carId: number; defaultName: string }) {
  const router = useRouter();
  const [f, setF] = useState({ billing_name: defaultName, billing_address: "", billing_city: "", billing_postal: "", billing_country: "US", notes: "" });
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const mounted = useMounted();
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

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-roomy">
      <Field id="billing_name" label="Full name" error={errs.billing_name?.[0]} required>
        <Input name="billing_name" autoComplete="name" maxLength={255} value={f.billing_name} onChange={set("billing_name")} />
      </Field>
      <Field id="billing_address" label="Street address" error={errs.billing_address?.[0]} required>
        <Input name="billing_address" autoComplete="street-address" maxLength={255} value={f.billing_address} onChange={set("billing_address")} />
      </Field>
      <div className="grid gap-gutter sm:grid-cols-2">
        <Field id="billing_city" label="City" error={errs.billing_city?.[0]} required>
          <Input name="billing_city" autoComplete="address-level2" maxLength={255} value={f.billing_city} onChange={set("billing_city")} />
        </Field>
        <Field id="billing_postal" label="ZIP / postal code" error={errs.billing_postal?.[0]} required>
          <Input name="billing_postal" autoComplete="postal-code" maxLength={255} value={f.billing_postal} onChange={set("billing_postal")} />
        </Field>
      </div>
      <div className="max-w-64">
        <Field id="billing_country" label="Country (2-letter code)" error={errs.billing_country?.[0]} required>
          <Input name="billing_country" autoComplete="country" maxLength={2} value={f.billing_country} onChange={set("billing_country")} />
        </Field>
      </div>
      <Field id="notes" label="Notes (optional)" error={errs.notes?.[0]}>
        <Input name="notes" maxLength={255} value={f.notes} onChange={set("notes")} />
      </Field>

      {error && <ErrorState title={error} />}

      <div className="flex flex-col gap-snug">
        <Button type="submit" variant="secondary" block loading={busy} disabled={!mounted || busy}>
          {busy ? "Reserving…" : "Reserve and continue to payment"}
        </Button>
        <p className="text-small text-ink-3">The car is held for 30 minutes while you pay the deposit.</p>
      </div>
    </form>
  );
}
