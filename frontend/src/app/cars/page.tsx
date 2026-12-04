import type { Metadata } from "next";
import { Suspense } from "react";
import { api } from "@/lib/session";
import type { Car, Facets, Paginated } from "@/lib/types";
import { CarCard } from "@/components/CarCard";
import { Filters } from "@/components/Filters";
import { Pagination } from "@/components/Pagination";

export const metadata: Metadata = { title: "Browse cars" };

const KEYS = ["q", "brand", "body_type", "fuel_type", "transmission", "condition", "min_price", "max_price", "max_mileage", "sort", "page"];

export default async function CarsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  // whitelist: only known keys, only the first value
  const params: Record<string, string> = {};
  for (const k of KEYS) { const v = raw[k]; const s = Array.isArray(v) ? v[0] : v; if (s) params[k] = s; }

  const facets = await api<Facets>("/cars/facets");
  let result: Paginated<Car> | null = null;
  let error: string | null = null;
  try { result = await api<Paginated<Car>>(`/cars?${new URLSearchParams({ ...params, per_page: "12" })}`); }
  catch { error = "Some filters are invalid. Clear them and try again."; }

  const { page: _p, ...rest } = params; void _p;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Browse cars</h1>
      <p className="mt-1 text-muted">{result ? `${result.meta.total} cars match your search` : ""}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <Suspense><div className="lg:sticky lg:top-24 lg:self-start"><Filters facets={facets} /></div></Suspense>
        <div>
          {error && <p className="card p-6 text-red-600">{error}</p>}
          {result && result.data.length === 0 && <div className="card p-12 text-center"><p className="font-display text-lg font-semibold">No cars found</p><p className="mt-1 text-sm text-muted">Try widening your filters.</p></div>}
          {result && (
            <>
              <div key={JSON.stringify(params)} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.data.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}
              </div>
              <Pagination page={result.meta.current_page} last={result.meta.last_page} params={rest} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
