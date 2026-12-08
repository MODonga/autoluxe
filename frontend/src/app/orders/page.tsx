import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api, currentUser } from "@/lib/session";
import type { Order, Paginated } from "@/lib/types";
import { money } from "@/lib/format";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

export const metadata: Metadata = { title: "My orders" };

export default async function Orders() {
  if (!(await currentUser())) redirect("/login?next=/orders");
  const { data } = await api<Paginated<Order>>("/orders");
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold">My orders</h1>
      {data.length === 0 ? <p className="card mt-8 p-10 text-center text-muted">No orders yet. <Link className="text-accent underline underline-offset-2" href="/cars">Browse cars</Link></p> : (
        <ul className="mt-8 space-y-3">{data.map((o) => (
          <li key={o.number}><Link href={`/orders/${o.number}`} className="card flex items-center justify-between gap-4 p-5 transition-colors hover:border-accent/50">
            <div><p className="font-semibold">{o.car?.title}</p><p className="text-xs text-muted">{o.number} · {new Date(o.created_at).toLocaleDateString("en-US")}</p></div>
            <div className="flex items-center gap-4"><span className="font-display font-bold">{money(o.total_cents)}</span><OrderStatusBadge status={o.status} /></div>
          </Link></li>))}</ul>
      )}
    </div>
  );
}
