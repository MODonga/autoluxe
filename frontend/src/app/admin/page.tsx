import { api } from "@/lib/session";
import { money } from "@/lib/format";

type Dash = { cars: Record<string, number>; orders: Record<string, number>; deposits_cents: number; completed_sales_cents: number; open_inquiries: number; inventory_value_cents: number };

export default async function Dashboard() {
  const d = await api<Dash>("/admin/dashboard");
  const stats: [string, string][] = [
    ["Available cars", String(d.cars.available)], ["Reserved", String(d.cars.reserved)], ["Sold", String(d.cars.sold)],
    ["Inventory value", money(d.inventory_value_cents)], ["Deposits collected", money(d.deposits_cents)], ["Completed sales", money(d.completed_sales_cents)],
    ["Open inquiries", String(d.open_inquiries)],
  ];
  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([l, v]) => <div key={l} className="card p-5"><p className="text-xs text-muted">{l}</p><p className="mt-1 font-display text-2xl font-bold gold-text">{v}</p></div>)}</div>
      <h2 className="mt-10 font-display text-lg font-semibold">Orders by status</h2>
      <div className="mt-3 flex flex-wrap gap-3">{Object.entries(d.orders).map(([s, n]) => <span key={s} className="card px-4 py-2 text-sm capitalize">{s.replace("_", " ")}: <b>{n}</b></span>)}{Object.keys(d.orders).length === 0 && <p className="text-muted">No orders yet.</p>}</div>
    </div>
  );
}
