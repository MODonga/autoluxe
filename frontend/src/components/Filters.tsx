"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Facets } from "@/lib/types";

const SORTS = [["newest", "Newest"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["year_desc", "Year: newest"], ["mileage_asc", "Lowest mileage"]];

export function Filters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const minParam = sp.get("min_price") ?? "";
  const maxParam = sp.get("max_price") ?? "";
  const [open, setOpen] = useState(false); // mobile only

  function set(patch: Record<string, string | null>) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k); }
    next.delete("page"); // any filter change resets pagination
    start(() => router.push(`${path}?${next.toString()}`, { scroll: false }));
  }

  // debounce search typing so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q) set({ q: q.trim() || null }); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const sel = "input !py-2";
  const active = [...sp.keys()].filter((k) => k !== "page" && k !== "sort").length;

  return (
    <>
    <button type="button" className="btn btn-ghost mb-3 w-full lg:hidden" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
      {open ? "Hide filters" : `Filters${active ? ` (${active})` : ""}`}
    </button>
    <aside className={`card space-y-5 p-5 transition-opacity ${open ? "" : "hidden"} lg:block ${pending ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold">Filters</h2>
        {active > 0 && <button className="text-xs text-accent hover:underline" onClick={() => { setQ(""); start(() => router.push(path)); }}>Clear all ({active})</button>}
      </div>
      <div><label className="label" htmlFor="f-q">Search</label><input id="f-q" className="input" placeholder="Make, model, trim" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} /></div>
      <div><label className="label" htmlFor="f-sort">Sort by</label>
        <select id="f-sort" className={sel} value={sp.get("sort") ?? "newest"} onChange={(e) => set({ sort: e.target.value })}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div><label className="label" htmlFor="f-brand">Brand</label>
        <select id="f-brand" className={sel} value={sp.get("brand") ?? ""} onChange={(e) => set({ brand: e.target.value || null })}><option value="">All brands</option>{facets.brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select></div>
      <div><label className="label">Body type</label>
        <div className="flex flex-wrap gap-2">{facets.body_types.map((b) => {
          const on = sp.get("body_type") === b.value;
          return <button key={b.value} onClick={() => set({ body_type: on ? null : b.value })} className={`rounded-full border px-3 py-1 text-xs transition-colors ${on ? "border-fg bg-fg text-bg" : "border-line hover:border-muted"}`}>{b.label}</button>;
        })}</div></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="f-fuel">Fuel</label>
          <select id="f-fuel" className={sel} value={sp.get("fuel_type") ?? ""} onChange={(e) => set({ fuel_type: e.target.value || null })}><option value="">Any</option>{["petrol", "diesel", "hybrid", "electric"].map((f) => <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>)}</select></div>
        <div><label className="label" htmlFor="f-condition">Condition</label>
          <select id="f-condition" className={sel} value={sp.get("condition") ?? ""} onChange={(e) => set({ condition: e.target.value || null })}><option value="">Any</option><option value="new">New</option><option value="used">Used</option></select></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="f-min">Min price ($)</label><input id="f-min" key={`min-${minParam}`} className="input" inputMode="numeric" defaultValue={minParam} placeholder={String(facets.price_range.min)} onBlur={(e) => set({ min_price: e.target.value.replace(/\D/g, "") || null })} /></div>
        <div><label className="label" htmlFor="f-max">Max price ($)</label><input id="f-max" key={`max-${maxParam}`} className="input" inputMode="numeric" defaultValue={maxParam} placeholder={String(facets.price_range.max)} onBlur={(e) => set({ max_price: e.target.value.replace(/\D/g, "") || null })} /></div>
      </div>
      <div><label className="label" htmlFor="f-mileage">Max mileage</label>
        <select id="f-mileage" className={sel} value={sp.get("max_mileage") ?? ""} onChange={(e) => set({ max_mileage: e.target.value || null })}><option value="">Any</option>{[10000, 30000, 50000, 80000].map((m) => <option key={m} value={m}>{m.toLocaleString()} mi</option>)}</select></div>
      <div><label className="label" htmlFor="f-trans">Transmission</label>
        <select id="f-trans" className={sel} value={sp.get("transmission") ?? ""} onChange={(e) => set({ transmission: e.target.value || null })}><option value="">Any</option><option value="automatic">Automatic</option><option value="manual">Manual</option></select></div>
    </aside>
    </>
  );
}
