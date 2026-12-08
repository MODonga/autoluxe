import type { ReactNode } from "react";
import { Card, Price } from "@/components/ui";
import { CarPhoto } from "@/components/CarPhoto";
import { bodyLabel, fuelLabel, miles } from "@/lib/format";
import { TAX_BPS, type Quote } from "@/lib/quote";
import type { Car } from "@/lib/types";

/** One ledger line: the label on the left, the figure on the right. */
function Line({ label, cents }: { label: string; cents: number }) {
  return (
    <div className="flex items-baseline justify-between gap-inner py-snug">
      <dt className="text-caption text-ink-2">{label}</dt>
      <dd>
        <Price cents={cents} precision="cents" size="xs" />
      </dd>
    </div>
  );
}

/**
 * The order as a ledger: the car, then every amount the buyer is agreeing to, in
 * the order the server adds them up. It holds its place beside the steps, so the
 * arithmetic stays in view while the buyer fills the form in.
 */
export function OrderSummary({ car, quote, foot }: { car: Car; quote: Quote; foot?: ReactNode }) {
  return (
    <Card className="lg:sticky lg:top-4">
      <div className="border-b border-line px-card py-snug md:px-panel">
        <p className="label mb-0">Order summary</p>
      </div>

      <div className="flex items-center gap-inner px-card py-inner md:px-panel">
        <div className="w-24 flex-none">
          <CarPhoto brand={car.brand} model={car.model} label={car.title} />
        </div>
        <div className="min-w-0">
          <p className="font-serif text-display-5">{car.title}</p>
          <p className="mt-tight text-micro text-ink-3">
            {bodyLabel(car.body_type)} · {miles(car.mileage)} · {fuelLabel(car.fuel_type)}
          </p>
        </div>
      </div>

      <dl className="px-card pb-inner md:px-panel">
        <Line label="Vehicle price" cents={quote.price_cents} />
        <Line label={`Sales tax (${TAX_BPS / 100}%)`} cents={quote.tax_cents} />
        <Line label="Documentation fee" cents={quote.fees_cents} />

        <div className="mt-tight flex items-baseline justify-between gap-inner border-t border-line-strong pt-snug">
          <dt className="text-body-sm text-ink">Total</dt>
          <dd>
            <Price cents={quote.total_cents} precision="cents" size="sm" />
          </dd>
        </div>

        <div className="mt-snug flex items-baseline justify-between gap-inner border-t border-line pt-snug">
          <dt className="text-body-sm text-ink">Deposit</dt>
          <dd>
            <Price cents={quote.deposit_cents} precision="cents" size="xs" />
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-inner pt-tight">
          <dt className="text-body-sm text-ink">Balance due at delivery</dt>
          <dd>
            <Price cents={quote.balance_cents} precision="cents" size="xs" />
          </dd>
        </div>
      </dl>

      {foot && <div className="border-t border-line px-card py-snug text-small text-ink-3 md:px-panel">{foot}</div>}
    </Card>
  );
}
