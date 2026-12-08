"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call, ClientApiError } from "@/lib/client-api";
import { Button, ButtonLink, Card, Field, Input } from "@/components/ui";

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
    <Card className="p-card md:p-panel">
      <h2 className="font-serif text-display-5">Book a test drive</h2>
      <div className="mt-inner">
        <Field id="td-date" label="Date">
          <Input type="date" min={today} value={date} onChange={(e) => pickDate(e.target.value)} />
        </Field>
      </div>
      {date && (
        <div className="mt-inner">
          <p className="text-eyebrow font-medium uppercase text-ink-2" id="td-times">Available times (Mon-Sat, 9:00-18:00)</p>
          {slots.length === 0 ? (
            <p className="mt-snug text-caption text-ink-3">No slots left on this day.</p>
          ) : (
            <div className="mt-snug grid grid-cols-4 gap-tight" role="group" aria-labelledby="td-times">
              {slots.map((s) => (
                <Button
                  key={s}
                  type="button"
                  size="sm"
                  aria-pressed={slot === s}
                  onClick={() => setSlot(s)}
                  className="aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bone"
                >
                  {fmt(s)}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      {loggedIn ? (
        <Button variant="secondary" block className="mt-inner" disabled={!slot} loading={busy} onClick={submit}>
          {busy ? "Booking…" : "Request test drive"}
        </Button>
      ) : (
        <ButtonLink href={`/login?next=/cars/${slug}`} variant="secondary" block className="mt-inner">
          Sign in to book a test drive
        </ButtonLink>
      )}
      {msg && (
        <p
          role="status"
          className={msg.ok ? "mt-inner text-caption text-ink-2" : "mt-inner border-l-2 border-ink pl-2.5 text-caption text-ink"}
        >
          {msg.text}
        </p>
      )}
    </Card>
  );
}
