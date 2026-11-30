import Link from "next/link";
import { api } from "@/lib/session";
import type { Order, Paginated } from "@/lib/types";
import { money } from "@/lib/format";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { AdminOrderActions } from "@/components/AdminOrderActions";

export default async function AdminOrders() {
  const { data } = await api<Paginated<Order>>("/admin/orders");
  return (
    <div><h1 className="font-display text-2xl font-bold">Orders</h1>
      <div className="card mt-6 overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">Order</th><th>Customer</th><th>Car</th><th>Total</th><th>Status</th><th></th></tr></thead>
        <tbody className="divide-y divide-line">{data.map((o) => <tr key={o.number}>
          <td className="p-3"><Link className="hover:text-accent" href={`/orders/${o.number}`}>{o.number}</Link></td><td>{o.customer?.name}<p className="text-xs text-muted">{o.customer?.email}</p></td>
          <td>{o.car?.title}</td><td>{money(o.total_cents)}</td><td><OrderStatusBadge status={o.status} /></td><td className="pr-3"><AdminOrderActions number={o.number} status={o.status} /></td></tr>)}</tbody>
      </table></div></div>
  );
}
