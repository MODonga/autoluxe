"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

const empty = { brand_id: "", model: "", trim: "", year: String(new Date().getFullYear()), body_type: "sedan", fuel_type: "petrol", transmission: "automatic", condition: "used", mileage: "0", price: "", color: "", color_hex: "#888888", vin: "", description: "", published: true };

export function AdminCarForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<typeof empty>(empty);
  const [brands, setBrands] = useState<{ id: number; name: string }[]>([]);
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open && !brands.length) call<{ data: { id: number; name: string }[] }>("admin/brands").then((r) => setBrands(r.data)).catch(() => {}); }, [open, brands.length]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErrs({});
    try {
      await call("admin/cars", { method: "POST", body: { ...f, brand_id: Number(f.brand_id), year: Number(f.year), mileage: Number(f.mileage), price: Number(f.price), vin: f.vin.toUpperCase() } });
      setOpen(false); setF(empty); router.refresh();
    } catch (err) { if (err instanceof ClientApiError && err.errors) setErrs(err.errors); } finally { setBusy(false); }
  }
  const t = (k: keyof typeof empty, label: string, type = "text") => (
    <div><label className="label" htmlFor={`f-${String(k)}`}>{label}</label><input id={`f-${String(k)}`} name={String(k)} autoComplete="off" spellCheck={false} className="input" type={type} required={k !== "trim"} value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{errs[k] && <p className="mt-1 text-xs text-red-400">{errs[k][0]}</p>}</div>
  );
  const s = (k: keyof typeof empty, label: string, opts: string[]) => (
    <div><label className="label" htmlFor={`f-${String(k)}`}>{label}</label><select id={`f-${String(k)}`} className="input" value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })}>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
  );
  if (!open) return <button className="btn btn-primary" onClick={() => setOpen(true)}>+ Add car</button>;
  return (
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-3">
      <div><label className="label" htmlFor="f-brand">Brand</label><select id="f-brand" className="input" required value={f.brand_id} onChange={(e) => setF({ ...f, brand_id: e.target.value })}><option value="">Select</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
      {t("model", "Model")}{t("trim", "Trim")}{t("year", "Year", "number")}
      {s("body_type", "Body type", ["sedan", "suv", "coupe", "hatchback", "convertible", "truck", "wagon", "van"])}{s("fuel_type", "Fuel", ["petrol", "diesel", "hybrid", "electric"])}
      {s("transmission", "Transmission", ["automatic", "manual"])}{s("condition", "Condition", ["new", "used"])}{t("mileage", "Mileage", "number")}
      {t("price", "Price (USD)", "number")}{t("color", "Colour")}{t("color_hex", "Colour hex")}{t("vin", "VIN (17 chars)")}
      <div className="sm:col-span-3"><label className="label" htmlFor="f-desc">Description</label><textarea id="f-desc" className="input" required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />{errs.description && <p className="mt-1 text-xs text-red-400">{errs.description[0]}</p>}</div>
      <div className="flex gap-3 sm:col-span-3"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save car"}</button><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}
