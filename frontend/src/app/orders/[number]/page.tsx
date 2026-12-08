import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Order } from "@/lib/types";
import { money2 } from "@/lib/format";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PayPanel } from "@/components/PayPanel";
import { CarPhoto } from "@/components/CarPhoto";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  if (!(await currentUser())) redirect(`/login?next=/orders/${encodeURIComponent(number)}`);
  let o: Order;
  try { o = (await api<{ data: Order }>(`/orders/${encodeURIComponent(number)}`)).data; }
  catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound(); throw e; }
  const car = o.car!;
  const row = (l: string, v: string, strong = false) => <div className={`flex justify-between py-2 text-sm ${strong ? "border-t border-line font-semibold" : "text-muted"}`}><span>{l}</span><span className={strong ? "" : "text-fg"}>{v}</span></div>;

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2">
      <div className="space-y-6">
        <div className="card p-6">
          <div className="flex items-center justify-between"><div><p className="text-xs text-muted">Order</p><h1 className="font-display text-2xl font-bold">{o.number}</h1></div><OrderStatusBadge status={o.status} /></div>
          <CarPhoto brand={car.brand} model={car.model} label={car.title} className="mt-4 rounded-md" />
          <p className="font-display font-semibold">{car.title}</p>
          <div className="mt-4">
            {row("Vehicle price", money2(o.price_cents))}{row("Sales tax", money2(o.tax_cents))}{row("Documentation fee", money2(o.fees_cents))}
            {row("Total", money2(o.total_cents), true)}{row("Deposit", money2(o.deposit_cents))}{row("Balance due at delivery", money2(o.balance_cents))}
          </div>
        </div>
        {o.timeline && (
          <div className="card p-6"><h2 className="font-display font-semibold">Timeline</h2>
            <ol className="mt-4 space-y-3 border-l border-line pl-4">{o.timeline.map((t, i) => <li key={i} className="relative text-sm"><span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent" /><span className="font-medium capitalize">{t.status.replace("_", " ")}</span> <span className="text-muted">{t.note ? `· ${t.note}` : ""}</span><p className="text-xs text-muted">{new Date(t.at).toLocaleString("en-US")}</p></li>)}</ol></div>
        )}
      </div>
      <div className="space-y-6">
        {o.status === "pending_payment" && <PayPanel number={o.number} deposit={o.deposit_cents} expiresAt={o.expires_at} />}
        {o.status === "paid" && <div className="card p-6"><h2 className="font-display text-lg font-semibold text-emerald-700">Deposit received</h2><p className="mt-2 text-sm text-muted">Your car is reserved. Our team will contact you to arrange delivery and the remaining balance of {money2(o.balance_cents)}.</p></div>}
        {(o.status === "expired" || o.status === "cancelled") && <div className="card p-6 text-sm text-muted">This reservation is closed and the car was released.</div>}
        {!!o.payments?.length && (
          <div className="card p-6"><h2 className="font-display font-semibold">Payments</h2>
            <ul className="mt-3 divide-y divide-line text-sm">{o.payments.map((p) => <li key={p.reference} className="flex justify-between py-2"><span className="text-muted">{p.card ?? "card"} · {p.status}</span><span>{money2(p.amount_cents)}</span></li>)}</ul></div>
        )}
        <div className="card p-6 text-sm"><h2 className="font-display font-semibold">Billing</h2><p className="mt-2 text-muted">{o.billing.name}<br />{o.billing.address}<br />{o.billing.city} {o.billing.postal}, {o.billing.country}</p></div>
      </div>
    </div>
  );
}
