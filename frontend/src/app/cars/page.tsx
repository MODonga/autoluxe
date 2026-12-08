import type { Metadata } from "next";
import { Suspense } from "react";
import { api } from "@/lib/session";
import type { Car, Facets, Paginated } from "@/lib/types";
import { Container, EmptyState, ErrorState, ButtonLink } from "@/components/ui";
import { Filters } from "@/components/Filters";
import { Pagination } from "@/components/Pagination";
import { ListingCard } from "@/components/cars/ListingCard";
import { ListingSort } from "@/components/cars/ListingSort";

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

  const from = result ? (result.meta.current_page - 1) * result.meta.per_page + 1 : 0;
  const to = result ? Math.min(result.meta.total, result.meta.current_page * result.meta.per_page) : 0;

  return (
    <>
      <Container>
        <div className="flex flex-col items-start gap-tight border-b border-line-strong pt-block pb-inner sm:flex-row sm:items-end sm:justify-between sm:gap-roomy">
          <div>
            <p className="eyebrow mb-tight">New Cairo · Prices in USD</p>
            <h1 className="font-serif text-display-2">Browse cars</h1>
          </div>
          {result && (
            <p className="text-body-sm text-ink-2 sm:pb-1">
              <span className="num text-body font-medium text-ink">{result.meta.total}</span> cars match your search
            </p>
          )}
        </div>
      </Container>

      <Container>
        <div className="grid gap-gutter pt-block pb-block lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:items-start">
          <Suspense fallback={null}><Filters facets={facets} /></Suspense>

          <div>
            {result && (
              <div className="mb-inner flex items-baseline justify-between gap-inner border-b border-line-strong pb-snug">
                {result.meta.total > 0 ? (
                  <p className="num hidden text-small text-ink-3 md:block">
                    Showing {from}–{to} of {result.meta.total}
                  </p>
                ) : (
                  <span className="hidden md:block" />
                )}
                <Suspense fallback={null}><ListingSort /></Suspense>
              </div>
            )}

            {error && <ErrorState title="Some filters are invalid." copy="Clear them and try again." />}

            {result && result.data.length === 0 && (
              <EmptyState
                title="No cars found"
                copy="Try widening your filters."
                action={<ButtonLink variant="quiet" href="/cars">Clear all filters</ButtonLink>}
              />
            )}

            {result && result.data.length > 0 && (
              <div key={JSON.stringify(params)} className="grid grid-cols-1 gap-x-panel gap-y-roomy sm:grid-cols-2 xl:grid-cols-3">
                {result.data.map((c) => <ListingCard key={c.id} car={c} />)}
              </div>
            )}

            {result && <Pagination page={result.meta.current_page} last={result.meta.last_page} params={rest} />}
          </div>
        </div>
      </Container>
    </>
  );
}
