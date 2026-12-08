"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorState, Field, Input } from "@/components/ui";
import { call, ClientApiError } from "@/lib/client-api";
import { useMounted } from "@/lib/use-mounted";

type LoginResult = { two_factor_required?: boolean; challenge?: string };

// No credential lives in the code: a local developer can set this to show the seeded demo login.
const DEMO_LOGIN = process.env.NEXT_PUBLIC_DEMO_LOGIN ?? "";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", password_confirmation: "" });
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const mounted = useMounted();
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

  // One labelled control. Field carries the id, aria-invalid and the error line.
  const field = (k: keyof typeof f, label: string, type = "text", auto?: string, hint?: string) => (
    <Field id={k} label={label} hint={hint} error={errs[k]?.[0]} required={k !== "phone"}>
      <Input type={type} name={k} autoComplete={auto} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </Field>
  );

  return (
    <div className="grid gap-gutter md:grid-cols-5">
      <div className="md:col-span-2">
        <h1 className="font-serif text-display-2">
          {challenge ? "Two-step verification" : mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        {challenge ? (
          <p className="mt-6 max-w-md text-body-sm text-ink-2">
            {useRecovery
              ? "Enter one of the recovery codes you saved when you turned on two-factor authentication. Each code works once."
              : "Open your authenticator app and enter the 6-digit code for AutoLuxe."}
          </p>
        ) : (
          <p className="mt-6 text-body-sm text-ink-2">
            {mode === "login" ? (
              <>New here? <Link className="link-quiet" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></>
            ) : (
              <>Have an account? <Link className="link-quiet" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></>
            )}
          </p>
        )}
        {DEMO_LOGIN !== "" && mode === "login" && !challenge && (
          <p className="mt-4 text-small text-ink-3">Demo: {DEMO_LOGIN}</p>
        )}
      </div>

      <div className="md:col-span-3">
        <Card className="p-pad">
          {challenge ? (
            <form onSubmit={submit} className="grid gap-5">
              <Field id="code" label={useRecovery ? "Recovery code" : "Authentication code"} error={errs.code?.[0]} required>
                <Input
                  className="num"
                  inputMode={useRecovery ? "text" : "numeric"}
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={useRecovery ? 11 : 6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </Field>
              {error && <ErrorState title={error} />}
              <Button type="submit" variant="primary" block loading={busy} disabled={!mounted || busy}>
                {busy ? "Checking…" : "Verify and sign in"}
              </Button>
              <div className="grid justify-items-start gap-4">
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => { setUseRecovery(!useRecovery); setCode(""); setErrs({}); setError(""); }}
                >
                  {useRecovery ? "Use an authenticator code instead" : "Lost your phone? Use a recovery code"}
                </Button>
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => { setChallenge(null); setCode(""); setUseRecovery(false); setErrs({}); setError(""); }}
                >
                  Start over
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={submit} className="grid gap-5">
              {mode === "register" && field("name", "Full name", "text", "name")}
              {field("email", "Email", "email", "email")}
              {mode === "register" && field("phone", "Phone (optional)", "tel", "tel")}
              {field(
                "password",
                "Password",
                "password",
                mode === "login" ? "current-password" : "new-password",
                mode === "register" ? "At least 10 characters with upper and lower case letters and a number." : undefined,
              )}
              {mode === "register" && field("password_confirmation", "Confirm password", "password", "new-password")}
              {error && <ErrorState title={error} />}
              <Button type="submit" variant="primary" block loading={busy} disabled={!mounted || busy}>
                {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
