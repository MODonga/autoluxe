import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Order } from "@/lib/types";
import { Badge, Card, Container, Price } from "@/components/ui";
import { PayPanel } from "@/components/PayPanel";
import { CarPhoto } from "@/components/CarPhoto";
import { money2 } from "@/lib/format";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  if (!(await currentUser())) redirect(`/login?next=/orders/${encodeURIComponent(number)}`);
  let o: Order;
  try { o = (await api<{ data: Order }>(`/orders/${encodeURIComponent(number)}`)).data; }
  catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound(); throw e; }
  const car = o.car!;

  // One summary line. Amounts carry cents here, whole dollars on cards.
  const line = (label: string, cents: number, strong = false) => (
    <div className={strong
      ? "mt-2 flex items-baseline justify-between gap-4 border-t border-line-strong pt-4"
      : "flex items-baseline justify-between gap-4 border-t border-line py-3"}>
      <span className={strong ? "text-body-sm font-medium text-ink" : "text-body-sm text-ink-2"}>{label}</span>
      <Price cents={cents} precision="cents" size={strong ? "md" : "sm"} />
    </div>
  );

  return (
    <>
      <Container className="pt-section">
        <div className="flex flex-wrap items-start justify-between gap-x-gutter gap-y-4 border-b border-line-strong pb-block">
          <div>
            <p className="eyebrow eyebrow-bare">Order</p>
            <h1 className="num mt-3 font-serif text-display-2">{o.number}</h1>
          </div>
          <Badge variant="line">{o.status.replace("_", " ")}</Badge>
        </div>
      </Container>

      <div className="mt-block">
        <CarPhoto brand={car.brand} model={car.model} label={car.title} priority />
      </div>

      <Container className="py-block">
        <div className="grid gap-gutter md:grid-cols-5">
          <div className="md:col-span-3">
            <h2 className="font-serif text-display-4">{car.title}</h2>
            <div className="mt-block">
              {line("Vehicle price", o.price_cents)}
              {line("Sales tax", o.tax_cents)}
              {line("Documentation fee", o.fees_cents)}
              {line("Total", o.total_cents, true)}
              {line("Deposit", o.deposit_cents)}
              {line("Balance due at delivery", o.balance_cents)}
            </div>

            {o.timeline && o.timeline.length > 0 && (
              <div className="mt-section">
                <h2 className="font-serif text-display-5">Timeline</h2>
                <ol className="mt-block border-l border-line-strong">
                  {o.timeline.map((t, i) => (
                    <li key={i} className="relative pb-6 pl-6 last:pb-0">
                      <span className="absolute left-0 top-2 h-2 w-2 -translate-x-1/2 bg-ink" aria-hidden="true" />
                      <p className="text-body-sm font-medium capitalize text-ink">{t.status.replace("_", " ")}</p>
                      {t.note && <p className="mt-1 text-caption text-ink-2">{t.note}</p>}
                      <p className="mt-1 text-caption text-ink-3">{new Date(t.at).toLocaleString("en-US")}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <div className="grid gap-6 md:col-span-2 md:content-start">
            {o.status === "pending_payment" && <PayPanel number={o.number} deposit={o.deposit_cents} expiresAt={o.expires_at} />}

            {o.status === "paid" && (
              <Card className="p-pad">
                <h2 className="font-serif text-display-5">Deposit received</h2>
                <p className="mt-3 text-body-sm text-ink-2">
                  Your car is reserved. Our team will contact you to arrange delivery and the remaining balance of <span className="num">{money2(o.balance_cents)}</span>.
                </p>
              </Card>
            )}

            {(o.status === "expired" || o.status === "cancelled") && (
              <Card className="p-pad">
                <p className="text-body-sm text-ink-2">This reservation is closed and the car was released.</p>
              </Card>
            )}

            {!!o.payments?.length && (
              <Card className="p-pad">
                <h2 className="font-serif text-display-5">Payments</h2>
                <ul className="mt-4">
                  {o.payments.map((p) => (
                    <li key={p.reference} className="flex items-baseline justify-between gap-4 border-t border-line py-3 text-body-sm">
                      <span className="text-ink-2">{p.card ?? "card"} · {p.status}</span>
                      <Price cents={p.amount_cents} precision="cents" size="sm" />
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Card className="p-pad">
              <h2 className="font-serif text-display-5">Billing</h2>
              <p className="mt-3 text-body-sm text-ink-2">
                {o.billing.name}<br />{o.billing.address}<br />{o.billing.city} {o.billing.postal}, {o.billing.country}
              </p>
            </Card>
          </div>
        </div>
      </Container>
    </>
  );
}
