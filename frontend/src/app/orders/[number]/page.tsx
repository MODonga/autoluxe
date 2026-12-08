import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Order } from "@/lib/types";
import { money2 } from "@/lib/format";
import type { Quote } from "@/lib/quote";
import { Container } from "@/components/ui";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { OrderSummary } from "@/components/OrderSummary";
import { PayPanel } from "@/components/PayPanel";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  if (!(await currentUser())) redirect(`/login?next=/orders/${encodeURIComponent(number)}`);
  let o: Order;
  try { o = (await api<{ data: Order }>(`/orders/${encodeURIComponent(number)}`)).data; }
  catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound(); throw e; }
  const car = o.car!;
  // The order's own amounts, straight from the server: no arithmetic here.
  const quote: Quote = {
    price_cents: o.price_cents,
    tax_cents: o.tax_cents,
    fees_cents: o.fees_cents,
    total_cents: o.total_cents,
    deposit_cents: o.deposit_cents,
    balance_cents: o.balance_cents,
  };
  const closed = o.status === "expired" || o.status === "cancelled";

  return (
    <Container className="py-block">
      <div className="border-b border-line-strong pb-4">
        <p className="eyebrow">Order</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="num font-serif text-display-2">{o.number}</h1>
          <OrderStatusBadge status={o.status} />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-gutter pt-block lg:grid lg:grid-cols-3">
        <div className="flex flex-col gap-block lg:col-span-2">
          {o.status === "pending_payment" && <PayPanel number={o.number} deposit={o.deposit_cents} expiresAt={o.expires_at} />}

          {o.status === "paid" && (
            <section className="border border-line-strong bg-paper p-block">
              <h2 className="font-serif text-display-4">Deposit received</h2>
              <p className="mt-3 max-w-prose text-body-sm text-ink-2">
                Your car is reserved. Our team will contact you to arrange delivery and the remaining balance of {money2(o.balance_cents)}.
              </p>
            </section>
          )}

          {closed && (
            <section className="border border-line-strong bg-paper p-block">
              <p className="max-w-prose text-body-sm text-ink-2">This reservation is closed and the car was released.</p>
            </section>
          )}

          {!!o.timeline?.length && (
            <section className="border-t border-line-strong pt-4">
              <h2 className="font-serif text-display-5">Timeline</h2>
              <ol className="mt-3">
                {o.timeline.map((t, i) => (
                  <li key={i} className="border-t border-line py-3 first:border-t-0">
                    <p className="text-caption font-medium capitalize text-ink">{t.status.replace("_", " ")}</p>
                    {t.note && <p className="mt-1 text-caption text-ink-2">{t.note}</p>}
                    <time className="mt-1 block text-small text-ink-3" dateTime={t.at}>{new Date(t.at).toLocaleString("en-US")}</time>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="border-t border-line-strong pt-4">
            <h2 className="font-serif text-display-5">Billing</h2>
            <p className="mt-3 text-body-sm text-ink-2">
              {o.billing.name}
              <br />
              {o.billing.address}
              <br />
              {o.billing.city} {o.billing.postal}, {o.billing.country}
            </p>
          </section>

          {!!o.payments?.length && (
            <section className="border-t border-line-strong pt-4">
              <h2 className="font-serif text-display-5">Payments</h2>
              <ul className="mt-3">
                {o.payments.map((p) => (
                  <li key={p.reference} className="flex items-baseline justify-between gap-4 border-t border-line py-3 first:border-t-0">
                    <span className="text-caption text-ink-2">{p.card ?? "card"} · {p.status}</span>
                    <span className="num text-caption text-ink">{money2(p.amount_cents)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="lg:col-span-1">
          <OrderSummary car={car} quote={quote} />
        </div>
      </div>
    </Container>
  );
}
