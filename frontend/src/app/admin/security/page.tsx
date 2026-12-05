import type { Metadata } from "next";
import { api } from "@/lib/session";
import { TwoFactorSettings, type TwoFactorStatus } from "@/components/TwoFactorSettings";

export const metadata: Metadata = { title: "Security" };

export default async function Page() {
  const status = await api<TwoFactorStatus>("/admin/2fa");
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Security</h1>
        <p className="mt-1 text-sm text-muted">Protect this admin account with a second step at sign-in.</p>
      </div>
      <TwoFactorSettings initial={status} />
    </div>
  );
}
