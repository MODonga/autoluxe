"use client";
import { useEffect, useState } from "react";
import { call } from "@/lib/client-api";
import { money, money2 } from "@/lib/format";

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
    <div className="card p-6">
      <h3 className="font-display text-lg font-semibold">Estimate your payment</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="fin-down">Down payment ($)</label><input id="fin-down" className="input" type="number" min={0} step={500} value={down} onChange={(e) => setDown(Number(e.target.value))} /></div>
        <div><label className="label" htmlFor="fin-term">Term</label><select id="fin-term" className="input" value={months} onChange={(e) => setMonths(Number(e.target.value))}>{[24, 36, 48, 60, 72].map((m) => <option key={m} value={m}>{m} months</option>)}</select></div>
        <div><label className="label" htmlFor="fin-apr">APR: {apr.toFixed(1)}%</label><input id="fin-apr" type="range" min={0} max={15} step={0.1} value={apr} onChange={(e) => setApr(Number(e.target.value))} className="w-full accent-[color:var(--color-star)]" /></div>
      </div>
      <div className="mt-5 flex items-end justify-between rounded-xl bg-surface2 p-4">
        <div><p className="text-xs text-muted">Estimated monthly</p><p className="font-display text-3xl font-bold price">{res ? money2(res.monthly_cents) : "…"}</p></div>
        {res && <div className="text-right text-xs text-muted"><p>Financed: {money(res.principal_cents)}</p><p>Interest: {money(res.total_interest_cents)}</p></div>}
      </div>
      <p className="mt-3 text-xs text-muted">Estimate includes sales tax and documentation fee. Final terms depend on lender approval.</p>
    </div>
  );
}
