import type { ReactNode } from "react";
import { Card, Price } from "@/components/ui";
import { CarPhoto } from "@/components/CarPhoto";
import { bodyLabel, fuelLabel, miles, money2 } from "@/lib/format";
import { TAX_BPS, type Quote } from "@/lib/quote";
import type { Car } from "@/lib/types";

/** One line of the ledger: the label on the left, the figure on the right. */
function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-caption text-ink-2">{label}</dt>
      <dd className="num text-caption text-ink">{value}</dd>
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
      <div className="border-b border-line px-4 py-3">
        <p className="label mb-0">Order summary</p>
      </div>

      <div className="flex items-center gap-3 px-4 py-4">
        <div className="w-24 flex-none">
          <CarPhoto brand={car.brand} model={car.model} label={car.title} />
        </div>
        <div className="min-w-0">
          <p className="font-serif text-display-5">{car.title}</p>
          <p className="mt-1 text-micro text-ink-3">
            {bodyLabel(car.body_type)} · {miles(car.mileage)} · {fuelLabel(car.fuel_type)}
          </p>
        </div>
      </div>

      <dl className="px-4 pb-4">
        <Line label="Vehicle price" value={money2(quote.price_cents)} />
        <Line label={`Sales tax (${TAX_BPS / 100}%)`} value={money2(quote.tax_cents)} />
        <Line label="Documentation fee" value={money2(quote.fees_cents)} />

        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line-strong pt-3">
          <dt className="text-body-sm text-ink">Total</dt>
          <dd>
            <Price cents={quote.total_cents} precision="cents" size="sm" />
          </dd>
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-line pt-3">
          <dt className="text-body-sm text-ink">Deposit</dt>
          <dd className="num text-body-sm font-medium text-ink">{money2(quote.deposit_cents)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 pt-2">
          <dt className="text-body-sm text-ink">Balance due at delivery</dt>
          <dd className="num text-body-sm font-medium text-ink">{money2(quote.balance_cents)}</dd>
        </div>
      </dl>

      {foot && <div className="border-t border-line px-4 py-3 text-small text-ink-3">{foot}</div>}
    </Card>
  );
}
