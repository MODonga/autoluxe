import Link from "next/link";
import { api } from "@/lib/session";
import type { Order, Paginated } from "@/lib/types";
import { money } from "@/lib/format";
import { Badge } from "@/components/ui";
import { orderStatusLabel, orderStatusVariant } from "@/lib/order-status";
import { AdminOrderActions } from "@/components/AdminOrderActions";
import { DataTable, EmptyRow } from "@/components/DataTable";

export default async function AdminOrders() {
  const { data } = await api<Paginated<Order>>("/admin/orders");
  return (
    <div><h1 className="font-display text-2xl font-bold">Orders</h1>
      <div className="mt-6">
      <DataTable head={["Order", "Customer", "Car", "Total", "Status", ""]}>
        {data.length === 0 && <EmptyRow colSpan={6}>No orders yet.</EmptyRow>}
        {data.map((o) => <tr key={o.number}>
          <td className="p-3"><Link className="hover:text-accent" href={`/orders/${o.number}`}>{o.number}</Link></td><td>{o.customer?.name}<p className="text-xs text-muted">{o.customer?.email}</p></td>
          <td>{o.car?.title}</td><td>{money(o.total_cents)}</td><td><Badge variant={orderStatusVariant(o.status)}>{orderStatusLabel(o.status)}</Badge></td><td className="pr-3"><AdminOrderActions number={o.number} status={o.status} /></td></tr>)}
      </DataTable>
      </div></div>
  );
}
