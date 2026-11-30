import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api, currentUser } from "@/lib/session";

export const metadata: Metadata = { title: "My test drives" };
type TD = { id: number; status: string; scheduled_at: string; car: { slug: string; title: string } };

export default async function TestDrives() {
  if (!(await currentUser())) redirect("/login?next=/test-drives");
  const { data } = await api<{ data: TD[] }>("/test-drives");
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Test drives</h1>
      {data.length === 0 ? <p className="card mt-8 p-10 text-center text-muted">No test drives booked.</p> :
        <ul className="mt-8 space-y-3">{data.map((t) => <li key={t.id} className="card flex items-center justify-between p-5"><Link href={`/cars/${t.car.slug}`} className="font-semibold hover:text-accent">{t.car.title}</Link><span className="text-sm text-muted">{new Date(t.scheduled_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })} · {t.status}</span></li>)}</ul>}
    </div>
  );
}
