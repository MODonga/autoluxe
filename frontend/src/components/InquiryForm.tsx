"use client";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

export function InquiryForm({ carId }: { carId?: number }) {
  const [f, setF] = useState({ name: "", email: "", message: "" });
  const [hp, setHp] = useState(""); // honeypot, hidden from humans
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const [errs, setErrs] = useState<Record<string, string[]>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("busy"); setErrs({});
    try {
      await call("inquiries", { method: "POST", body: { ...f, car_id: carId, ...(hp ? { website: hp } : {}) } });
      setState("ok"); setF({ name: "", email: "", message: "" });
    } catch (err) { setState("idle"); if (err instanceof ClientApiError && err.errors) setErrs(err.errors); }
  }
  const field = (k: "name" | "email") => (
    <div><label className="label capitalize" htmlFor={`iq-${k}`}>{k}</label><input id={`iq-${k}`} name={k} autoComplete={k === "email" ? "email" : k === "name" ? "name" : "off"} className="input" type={k === "email" ? "email" : "text"} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{errs[k] && <p className="mt-1 text-xs text-red-600">{errs[k][0]}</p>}</div>
  );
  if (state === "ok") return <div className="card p-6 text-emerald-700">Thanks! We will reply within one business day.</div>;
  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h3 className="font-display text-lg font-semibold">Ask a question</h3>
      <div className="grid gap-4 sm:grid-cols-2">{field("name")}{field("email")}</div>
      <div><label className="label" htmlFor="iq-msg">Message</label><textarea id="iq-msg" name="message" className="input min-h-28" required minLength={10} maxLength={2000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />{errs.message && <p className="mt-1 text-xs text-red-600">{errs.message[0]}</p>}</div>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
      <button className="btn btn-primary" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
