import Link from "next/link";
import { api } from "@/lib/session";
import type { Car, Paginated } from "@/lib/types";
import { money } from "@/lib/format";
import { AdminCarForm } from "@/components/AdminCarForm";

export default async function AdminCars({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.page ? { page: sp.page } : {}) });
  const [cars, brands] = await Promise.all([api<Paginated<Car>>(`/admin/cars?${qs}`), api<{ brands: { name: string; slug: string }[] }>("/cars/facets")]);
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold">Inventory ({cars.meta.total})</h1></div>
      <AdminCarForm />
      <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">Car</th><th>Type</th><th>Price</th><th>Status</th></tr></thead>
        <tbody className="divide-y divide-line">{cars.data.map((c) => <tr key={c.id}><td className="p-3"><Link className="hover:text-accent" href={`/cars/${c.slug}`}>{c.title}</Link></td><td className="capitalize">{c.body_type}</td><td>{money(c.price_cents)}</td><td className="capitalize">{c.status}</td></tr>)}</tbody>
      </table></div>
      <div className="flex gap-3 text-sm">{cars.meta.current_page > 1 && <Link className="btn btn-ghost" href={`?page=${cars.meta.current_page - 1}`}>Prev</Link>}{cars.meta.current_page < cars.meta.last_page && <Link className="btn btn-ghost" href={`?page=${cars.meta.current_page + 1}`}>Next</Link>}</div>
      <input type="hidden" value={brands.brands.length} readOnly />
    </div>
  );
}
