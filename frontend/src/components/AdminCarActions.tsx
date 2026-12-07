"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

// The same bounds the API enforces on `price`, in dollars (CarRequest: numeric, min 500, max 5000000).
const MIN_PRICE = 500;
const MAX_PRICE = 5_000_000;

export function AdminCarActions({ id, price, deletable }: { id: number; price: number; deletable: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const dollars = String(Math.round(price / 100));

  function startEdit() {
    setDraft(dollars);
    setError(null);
    setEditing(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  }

  function cancel() {
    setEditing(false);
    setError(null);
  }

  /** Returns the number to send, or the message to show under the field. */
  function validate(raw: string): number | string {
    const cleaned = raw.trim().replace(/^\$/, "").replace(/,/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return "Enter a price in USD, like 21500 or 21500.50.";
    const value = Number(cleaned);
    if (value < MIN_PRICE) return "The lowest price is $500.";
    if (value > MAX_PRICE) return "The highest price is $5,000,000.";
    return value;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const result = validate(draft);
    if (typeof result === "string") {
      setError(result);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await call(`admin/cars/${id}`, { method: "PUT", body: { price: result } });
      setEditing(false);
      router.refresh();
    } catch (err) {
      const field = err instanceof ClientApiError ? err.errors?.price?.[0] : undefined;
      setError(field ?? (err instanceof ClientApiError ? err.message : "Could not save the price."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Remove this car from the store? Existing orders keep their record.")) return;
    setBusy(true);
    setError(null);
    try {
      await call(`admin/cars/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not remove the car.");
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={save} className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          aria-label="Price in US dollars"
          className="input !w-28 tabular-nums !py-1 text-sm"
          inputMode="decimal"
          autoComplete="off"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") cancel();
          }}
          disabled={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `price-error-${id}` : undefined}
        />
        <button type="submit" className="btn btn-primary !px-3 !py-1.5 text-xs" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={cancel} disabled={busy}>
          Cancel
        </button>
        {error && (
          <p id={`price-error-${id}`} role="alert" className="w-full text-xs text-red-600">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={busy} onClick={startEdit} className="btn btn-ghost !px-3 !py-1.5 text-xs">
        Edit price
      </button>
      {deletable && (
        <button type="button" disabled={busy} onClick={remove} className="btn btn-ghost !px-3 !py-1.5 text-xs text-red-600">
          Remove
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
