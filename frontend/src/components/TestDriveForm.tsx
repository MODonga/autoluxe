"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call, ClientApiError } from "@/lib/client-api";

export function TestDriveForm({ carId, slug, loggedIn }: { carId: number; slug: string; loggedIn: boolean }) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function pickDate(d: string) {
    setDate(d); setSlot(""); setMsg(null);
    if (!d) return setSlots([]);
    call<{ slots: string[] }>(`cars/${slug}/slots?date=${d}`).then((r) => setSlots(r.slots)).catch(() => setSlots([]));
  }

  async function submit() {
    if (!loggedIn) return router.push(`/login?next=/cars/${slug}`);
    setBusy(true); setMsg(null);
    try {
      await call("test-drives", { method: "POST", body: { car_id: carId, scheduled_at: slot } });
      setMsg({ ok: true, text: "Test drive requested. You can track it under Test drives in your account menu." });
      setSlots((s) => s.filter((x) => x !== slot)); setSlot("");
    } catch (e) { setMsg({ ok: false, text: e instanceof ClientApiError ? e.message : "Failed" }); }
    finally { setBusy(false); }
  }

  const fmt = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <div className="card p-6">
      <h2 className="font-display text-lg font-semibold">Book a test drive</h2>
      <div className="mt-4"><label className="label" htmlFor="td-date">Date</label><input id="td-date" type="date" min={today} className="input" value={date} onChange={(e) => pickDate(e.target.value)} /></div>
      {date && (
        <div className="mt-4">
          <p className="label" id="td-times">Available times (Mon-Sat, 9:00-18:00)</p>
          {slots.length === 0 ? <p className="text-sm text-muted">No slots left on this day.</p> : (
            <div className="grid grid-cols-4 gap-2">{slots.map((s) => (
              <button key={s} onClick={() => setSlot(s)} className={`rounded-lg border py-2 text-xs transition-colors ${slot === s ? "border-fg bg-fg text-bg" : "border-line hover:border-muted"}`}>{fmt(s)}</button>
            ))}</div>
          )}
        </div>
      )}
      {loggedIn ? (
        <button className="btn btn-ghost mt-5 w-full" disabled={busy || !slot} onClick={submit}>{busy ? "Booking…" : "Request test drive"}</button>
      ) : (
        <Link href={`/login?next=/cars/${slug}`} className="btn btn-ghost mt-5 w-full">Sign in to book a test drive</Link>
      )}
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
