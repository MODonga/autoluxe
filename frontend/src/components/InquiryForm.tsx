"use client";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";
import { useMounted } from "@/lib/use-mounted";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";

export function InquiryForm({ carId }: { carId?: number }) {
  const [f, setF] = useState({ name: "", email: "", message: "" });
  const [hp, setHp] = useState(""); // honeypot, hidden from humans
  const mounted = useMounted();
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const [errs, setErrs] = useState<Record<string, string[]>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("busy"); setErrs({});
    try {
      await call("inquiries", { method: "POST", body: { ...f, car_id: carId, ...(hp ? { website: hp } : {}) } });
      setState("ok"); setF({ name: "", email: "", message: "" });
    } catch (err) { setState("idle"); if (err instanceof ClientApiError && err.errors) setErrs(err.errors); }
  }
  if (state === "ok") return (
    <Card className="p-card md:p-panel">
      <p role="status" className="text-body-sm text-ink">Thanks! We will reply within one business day.</p>
    </Card>
  );
  return (
    <Card className="p-card md:p-panel">
      <form onSubmit={submit} className="space-y-inner">
        <h2 className="font-serif text-display-5">Ask a question</h2>
        <Field id="iq-name" label="Name" error={errs.name?.[0]} required>
          <Input name="name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field id="iq-email" label="Email" error={errs.email?.[0]} required>
          <Input name="email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Field>
        <Field id="iq-msg" label="Message" error={errs.message?.[0]} required>
          <Textarea name="message" minLength={10} maxLength={2000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        </Field>
        <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
        <Button type="submit" variant="secondary" loading={state === "busy"} disabled={!mounted || state === "busy"}>
          {state === "busy" ? "Sending…" : "Send message"}
        </Button>
      </form>
    </Card>
  );
}
