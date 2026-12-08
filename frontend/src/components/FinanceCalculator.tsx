"use client";
import { useEffect, useState } from "react";
import { call } from "@/lib/client-api";
import { money } from "@/lib/format";
import { Field, Input, Label, Price, Select } from "@/components/ui";

export function FinanceCalculator({ slug, price }: { slug: string; price: number }) {
  const [down, setDown] = useState(Math.round(price / 100 / 5 / 500) * 500);
  const [months, setMonths] = useState(60);
  const [apr, setApr] = useState(5.9);
  const [res, setRes] = useState<{ monthly_cents: number; principal_cents: number; total_interest_cents: number } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const d = Math.max(0, Math.floor(down || 0));
        setRes(await call(`cars/${slug}/finance?down_payment=${d}&months=${months}&apr=${apr}`));
      } catch { setRes(null); }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [slug, down, months, apr]);

  return (
    <div className="grid gap-gutter md:grid-cols-2 md:items-start">
      <div className="flex flex-col gap-inner">
        <Field id="fin-down" label="Down payment ($)">
          <Input type="number" min={0} step={500} value={down} onChange={(e) => setDown(Number(e.target.value))} />
        </Field>
        <Field id="fin-term" label="Term">
          <Select value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[24, 36, 48, 60, 72].map((m) => <option key={m} value={m}>{m} months</option>)}
          </Select>
        </Field>
        <div>
          <Label htmlFor="fin-apr">APR: {apr.toFixed(1)}%</Label>
          <input id="fin-apr" type="range" min={0} max={15} step={0.1} value={apr} onChange={(e) => setApr(Number(e.target.value))} className="w-full" />
        </div>
      </div>

      <div className="border-t border-line-strong">
        <div className="flex items-baseline justify-between gap-inner border-b border-line py-snug">
          <span className="text-caption text-ink-2">Monthly payment</span>
          {res ? <Price cents={res.monthly_cents} size="md" /> : <span className="price text-price-2">…</span>}
        </div>
        <div className="flex items-baseline justify-between gap-inner border-b border-line py-snug">
          <span className="text-caption text-ink-2">Amount financed</span>
          <span className="num text-caption text-ink">{res ? money(res.principal_cents) : "…"}</span>
        </div>
        <div className="flex items-baseline justify-between gap-inner border-b border-line py-snug">
          <span className="text-caption text-ink-2">Total interest</span>
          <span className="num text-caption text-ink">{res ? money(res.total_interest_cents) : "…"}</span>
        </div>
        <p className="mt-inner text-small text-ink-2">Estimate includes sales tax and documentation fee. Final terms depend on lender approval.</p>
      </div>
    </div>
  );
}
