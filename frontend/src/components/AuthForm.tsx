"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { call, ClientApiError } from "@/lib/client-api";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", password_confirmation: "" });
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // open-redirect protection: only allow same-site relative paths
  const rawNext = sp.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\") ? rawNext : "/";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErrs({}); setError("");
    try {
      await call(`/api/auth/${mode}`, { method: "POST", body: mode === "login" ? { email: f.email, password: f.password } : f });
      router.push(next); router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) { setErrs(err.errors ?? {}); setError(err.errors ? "" : err.message); }
    } finally { setBusy(false); }
  }

  const input = (k: keyof typeof f, label: string, type = "text", auto?: string) => (
    <div><label className="label" htmlFor={k}>{label}</label>
      <input id={k} className="input" type={type} autoComplete={auto} required={k !== "phone"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errs[k]} />
      {errs[k] && <p className="mt-1 text-xs text-red-400">{errs[k][0]}</p>}</div>
  );

  return (
    <motion.form initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="card mx-auto w-full max-w-md space-y-4 p-8">
      <h1 className="font-display text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      {mode === "register" && input("name", "Full name", "text", "name")}
      {input("email", "Email", "email", "email")}
      {mode === "register" && input("phone", "Phone (optional)", "tel", "tel")}
      {input("password", "Password", "password", mode === "login" ? "current-password" : "new-password")}
      {mode === "register" && <>{input("password_confirmation", "Confirm password", "password", "new-password")}<p className="text-xs text-muted">At least 10 characters with upper and lower case letters and a number.</p></>}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}</button>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? <>New here? <Link className="text-accent" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></> : <>Have an account? <Link className="text-accent" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></>}
      </p>
      {mode === "login" && <p className="text-center text-xs text-muted">Demo: customer@autoluxe.test / Customer#Pass2026</p>}
    </motion.form>
  );
}
