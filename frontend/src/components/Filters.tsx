"use client";

import { useEffect, useState } from "react";
import type { Facets } from "@/lib/types";
import { Button, Chevron, Field, Input, Label, Select } from "@/components/ui";
import { useFilterParams } from "./cars/filter-params";

const FUELS = ["petrol", "diesel", "hybrid", "electric"];
const MILEAGE = [10000, 30000, 50000, 80000];

/** One labelled row of the rail. The last one carries no rule of its own. */
function Group({ children }: { children: React.ReactNode }) {
  return <div className="border-b border-line py-inner last:border-b-0">{children}</div>;
}

export function Filters({ facets }: { facets: Facets }) {
  const { sp, set, clearAll, pending, activeCount } = useFilterParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [open, setOpen] = useState(false); // mobile only
  const minParam = sp.get("min_price") ?? "";
  const maxParam = sp.get("max_price") ?? "";

  // debounce search typing so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      if ((sp.get("q") ?? "") !== q) set({ q: q.trim() || null });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <>
      <Button
        variant="secondary"
        block
        className="mb-inner justify-between lg:hidden"
        aria-expanded={open}
        aria-controls="filters"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Hide filters" : activeCount ? `Filters (${activeCount})` : "Filters"}
        <Chevron direction={open ? "right" : "down"} bare />
      </Button>

      <aside
        id="filters"
        aria-label="Filters"
        aria-busy={pending || undefined}
        className={`${open ? "block" : "hidden"} lg:sticky lg:top-4 lg:block lg:self-start`}
      >
        <div className="flex items-baseline justify-between gap-snug border-b border-line-strong pb-snug">
          <h2 className="label mb-0">Filters</h2>
          {activeCount > 0 && (
            <Button
              variant="quiet"
              className="text-small"
              onClick={() => {
                setQ("");
                clearAll();
              }}
            >
              Clear all ({activeCount})
            </Button>
          )}
        </div>

        {/* The next result set is on its way: a hairline of skeleton, never a dimmed
            panel, because dimmed text is text the contrast gate cannot read. */}
        <div className="h-0.5" aria-hidden="true">
          {pending && <span className="skeleton block h-0.5 w-full" />}
        </div>

        <Group>
          <Field id="f-q" label="Search">
            <Input placeholder="Make, model, trim" maxLength={80} value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
        </Group>

        <Group>
          <Field id="f-brand" label="Brand">
            <Select value={sp.get("brand") ?? ""} onChange={(e) => set({ brand: e.target.value || null })}>
              <option value="">All brands</option>
              {facets.brands.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
        </Group>

        <Group>
          <Label>Body type</Label>
          <div role="group" aria-label="Body type" className="flex flex-wrap gap-tight">
            {facets.body_types.map((b) => {
              const on = sp.get("body_type") === b.value;
              return (
                <button key={b.value} type="button" className="chip" aria-pressed={on} onClick={() => set({ body_type: on ? null : b.value })}>
                  {b.label}
                  <span className="chip-count">{b.count}</span>
                </button>
              );
            })}
          </div>
        </Group>

        <Group>
          <Field id="f-fuel" label="Fuel">
            <Select value={sp.get("fuel_type") ?? ""} onChange={(e) => set({ fuel_type: e.target.value || null })}>
              <option value="">Any</option>
              {FUELS.map((f) => (
                <option key={f} value={f}>
                  {f[0].toUpperCase() + f.slice(1)}
                </option>
              ))}
            </Select>
          </Field>
        </Group>

        <Group>
          <Field id="f-condition" label="Condition">
            <Select value={sp.get("condition") ?? ""} onChange={(e) => set({ condition: e.target.value || null })}>
              <option value="">Any</option>
              <option value="new">New</option>
              <option value="used">Used</option>
            </Select>
          </Field>
        </Group>

        <Group>
          <Label>Price ($)</Label>
          <div role="group" aria-label="Price ($)" className="grid grid-cols-2 gap-inner">
            <Input
              id="f-min"
              key={`min-${minParam}`}
              aria-label="Min price ($)"
              inputMode="numeric"
              defaultValue={minParam}
              placeholder={String(facets.price_range.min)}
              onBlur={(e) => set({ min_price: e.target.value.replace(/\D/g, "") || null })}
            />
            <Input
              id="f-max"
              key={`max-${maxParam}`}
              aria-label="Max price ($)"
              inputMode="numeric"
              defaultValue={maxParam}
              placeholder={String(facets.price_range.max)}
              onBlur={(e) => set({ max_price: e.target.value.replace(/\D/g, "") || null })}
            />
          </div>
        </Group>

        <Group>
          <Field id="f-mileage" label="Max mileage">
            <Select value={sp.get("max_mileage") ?? ""} onChange={(e) => set({ max_mileage: e.target.value || null })}>
              <option value="">Any</option>
              {MILEAGE.map((m) => (
                <option key={m} value={m}>
                  {m.toLocaleString()} mi
                </option>
              ))}
            </Select>
          </Field>
        </Group>

        <Group>
          <Field id="f-trans" label="Transmission">
            <Select value={sp.get("transmission") ?? ""} onChange={(e) => set({ transmission: e.target.value || null })}>
              <option value="">Any</option>
              <option value="automatic">Automatic</option>
              <option value="manual">Manual</option>
            </Select>
          </Field>
        </Group>
      </aside>
    </>
  );
}
