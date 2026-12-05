"use client";
import { useState } from "react";
import { call, ClientApiError } from "@/lib/client-api";

export type TwoFactorStatus = {
  enabled: boolean;
  confirmed_at: string | null;
  recovery_codes_left: number;
  required: boolean;
};

type Setup = { secret: string; otpauth_uri: string };

export function TwoFactorSettings({ initial }: { initial: TwoFactorStatus }) {
  const [status, setStatus] = useState<TwoFactorStatus>(initial);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [password, setPassword] = useState("");
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => { setErrs({}); setError(""); };

  async function startSetup() {
    reset(); setBusy(true);
    try {
      const data = await call<Setup>("/admin/2fa/setup", { method: "POST" });
      setSetup(data);
      // The QR is drawn in the browser; the setup key stays on this page only.
      const QR = (await import("qrcode")).default;
      setQr(await QR.toDataURL(data.otpauth_uri, { margin: 1, width: 220, color: { dark: "#14171b", light: "#ffffff" } }));
    } catch (err) {
      if (err instanceof ClientApiError) { setErrs(err.errors ?? {}); setError(err.errors ? "" : err.message); }
    } finally { setBusy(false); }
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault(); reset(); setBusy(true);
    try {
      const data = await call<{ recovery_codes: string[] }>("/admin/2fa/confirm", { method: "POST", body: { code } });
      setRecoveryCodes(data.recovery_codes);
      setSetup(null); setQr(null); setCode("");
      setStatus({ ...status, enabled: true, confirmed_at: new Date().toISOString(), recovery_codes_left: data.recovery_codes.length });
    } catch (err) {
      if (err instanceof ClientApiError) { setErrs(err.errors ?? {}); setError(err.errors ? "" : err.message); }
    } finally { setBusy(false); }
  }

  async function disable(e: React.FormEvent) {
    e.preventDefault(); reset(); setNote(""); setBusy(true);
    try {
      await call("/admin/2fa", { method: "DELETE", body: { password, code } });
      setStatus({ ...status, enabled: false, confirmed_at: null, recovery_codes_left: 0 });
      setPassword(""); setCode(""); setRecoveryCodes(null);
      setNote("Two-factor authentication is off. Signing in now only needs your password.");
    } catch (err) {
      if (err instanceof ClientApiError) { setErrs(err.errors ?? {}); setError(err.errors ? "" : err.message); }
    } finally { setBusy(false); }
  }

  if (recoveryCodes) {
    return (
      <div className="card space-y-4 p-6">
        <h2 className="font-display text-lg font-semibold">Save your recovery codes</h2>
        <p className="text-sm text-muted">Each code signs you in once if you lose your phone. They are shown only now.</p>
        <ul data-testid="recovery-codes" className="grid grid-cols-2 gap-2 rounded-xl bg-surface2 p-4 font-mono text-sm tabular-nums">
          {recoveryCodes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <button className="btn btn-primary" onClick={() => setRecoveryCodes(null)}>I have saved them</button>
      </div>
    );
  }

  if (setup) {
    return (
      <form onSubmit={confirm} className="card space-y-4 p-6">
        <h2 className="font-display text-lg font-semibold">Scan this with your authenticator app</h2>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="QR code for the AutoLuxe admin account" width={220} height={220} className="rounded-xl border border-line bg-white p-2" />
          ) : (
            <div className="h-[220px] w-[220px] animate-pulse rounded-xl bg-surface2" aria-hidden />
          )}
          <div className="space-y-2 text-sm">
            <p className="text-muted">Can&apos;t scan? Enter this setup key in the app:</p>
            <p data-testid="setup-secret" className="rounded-lg bg-surface2 px-3 py-2 font-mono text-xs break-all">{setup.secret}</p>
            <p className="text-xs text-muted">Google Authenticator, Authy, 1Password and Microsoft Authenticator all work.</p>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="code">Enter the 6-digit code the app shows</label>
          <input id="code" className="input tabular-nums" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!errs.code} />
          {errs.code && <p className="mt-1 text-xs text-red-600">{errs.code[0]}</p>}
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-3">
          <button className="btn btn-primary" disabled={busy}>{busy ? "Checking…" : "Turn on two-factor"}</button>
          <button type="button" className="btn" onClick={() => { setSetup(null); setQr(null); setCode(""); reset(); }}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <div className="card space-y-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Two-factor authentication</h2>
          <p className="text-sm text-muted">
            {status.enabled
              ? `On since ${status.confirmed_at ? new Date(status.confirmed_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "today"}. ${status.recovery_codes_left} recovery code${status.recovery_codes_left === 1 ? "" : "s"} left.`
              : "Add a 6-digit code from your phone to every sign-in."}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.enabled ? "bg-surface2 text-accent" : "bg-surface2 text-muted"}`}>
          {status.enabled ? "On" : "Off"}
        </span>
      </div>

      {status.required && !status.enabled && (
        <p className="rounded-lg bg-surface2 px-3 py-2 text-sm text-muted">This deployment requires two-factor authentication for admins: you cannot sign in again until it is on.</p>
      )}

      {!status.enabled && (
        <button className="btn btn-primary" onClick={startSetup} disabled={busy}>{busy ? "Preparing…" : "Turn on two-factor"}</button>
      )}

      {status.enabled && (
        <form onSubmit={disable} className="space-y-3 border-t border-line pt-4">
          <p className="text-sm font-medium">Turn it off</p>
          <p className="text-xs text-muted">Your password and a current code (or a recovery code) are both required.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errs.password} />
              {errs.password && <p className="mt-1 text-xs text-red-600">{errs.password[0]}</p>}
            </div>
            <div>
              <label className="label" htmlFor="code">Code</label>
              <input id="code" className="input tabular-nums" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!errs.code} />
              {errs.code && <p className="mt-1 text-xs text-red-600">{errs.code[0]}</p>}
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? "Checking…" : "Turn off two-factor"}</button>
        </form>
      )}

      {note && <p role="status" className="text-sm text-accent">{note}</p>}
    </div>
  );
}
