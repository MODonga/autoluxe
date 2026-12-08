"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { call, ClientApiError } from "@/lib/client-api";

type LoginResult = { two_factor_required?: boolean; challenge?: string };

// No credential lives in the code: a local developer can set this to show the seeded demo login.
const DEMO_LOGIN = process.env.NEXT_PUBLIC_DEMO_LOGIN ?? "";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", password_confirmation: "" });
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Second step for admins: the password was accepted, now the authenticator code.
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);

  // open-redirect protection: only allow same-site relative paths
  const rawNext = sp.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\") ? rawNext : "/";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErrs({}); setError("");
    try {
      if (challenge) {
        await call("/api/auth/two-factor", {
          method: "POST",
          body: useRecovery ? { challenge, recovery_code: code } : { challenge, code },
        });
      } else {
        const res = await call<LoginResult>(`/api/auth/${mode}`, { method: "POST", body: mode === "login" ? { email: f.email, password: f.password } : f });
        if (res?.two_factor_required && res.challenge) {
          setChallenge(res.challenge);
          setBusy(false);
          return;
        }
      }
      router.push(next); router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) { setErrs(err.errors ?? {}); setError(err.errors ? "" : err.message); }
    } finally { setBusy(false); }
  }

  const input = (k: keyof typeof f, label: string, type = "text", auto?: string) => (
    <div><label className="label" htmlFor={k}>{label}</label>
      <input id={k} className="input" type={type} autoComplete={auto} required={k !== "phone"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errs[k]} />
      {errs[k] && <p className="mt-1 text-xs text-danger">{errs[k][0]}</p>}</div>
  );

  if (challenge) {
    return (
      <motion.form initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="card mx-auto w-full max-w-md space-y-4 p-8">
        <h1 className="font-display text-2xl font-bold">Two-step verification</h1>
        <p className="text-sm text-muted">
          {useRecovery
            ? "Enter one of the recovery codes you saved when you turned on two-factor authentication. Each code works once."
            : "Open your authenticator app and enter the 6-digit code for AutoLuxe."}
        </p>
        <div>
          <label className="label" htmlFor="code">{useRecovery ? "Recovery code" : "Authentication code"}</label>
          <input
            id="code"
            className="input tabular-nums"
            inputMode={useRecovery ? "text" : "numeric"}
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={useRecovery ? 11 : 6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-invalid={!!errs.code}
          />
          {errs.code && <p className="mt-1 text-xs text-danger">{errs.code[0]}</p>}
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Checking…" : "Verify and sign in"}</button>
        <button
          type="button"
          className="w-full text-center text-sm text-accent"
          onClick={() => { setUseRecovery(!useRecovery); setCode(""); setErrs({}); setError(""); }}
        >
          {useRecovery ? "Use an authenticator code instead" : "Lost your phone? Use a recovery code"}
        </button>
        <button
          type="button"
          className="w-full text-center text-xs text-muted"
          onClick={() => { setChallenge(null); setCode(""); setUseRecovery(false); setErrs({}); setError(""); }}
        >
          Start over
        </button>
      </motion.form>
    );
  }

  return (
    <motion.form initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="card mx-auto w-full max-w-md space-y-4 p-8">
      <h1 className="font-display text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      {mode === "register" && input("name", "Full name", "text", "name")}
      {input("email", "Email", "email", "email")}
      {mode === "register" && input("phone", "Phone (optional)", "tel", "tel")}
      {input("password", "Password", "password", mode === "login" ? "current-password" : "new-password")}
      {mode === "register" && <>{input("password_confirmation", "Confirm password", "password", "new-password")}<p className="text-xs text-muted">At least 10 characters with upper and lower case letters and a number.</p></>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? <>New here? <Link className="text-accent underline underline-offset-2" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></> : <>Have an account? <Link className="text-accent underline underline-offset-2" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></>}
      </p>
      {DEMO_LOGIN !== "" && mode === "login" && <p className="text-center text-xs text-muted">Demo: {DEMO_LOGIN}</p>}
    </motion.form>
  );
}
