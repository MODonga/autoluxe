import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api, currentUser } from "@/lib/session";
import type { Car, Paginated } from "@/lib/types";
import { CarCard } from "@/components/CarCard";

export const metadata: Metadata = { title: "Saved cars" };

export default async function Favorites() {
  if (!(await currentUser())) redirect("/login?next=/favorites");
  const { data } = await api<Paginated<Car>>("/favorites");
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Saved cars</h1>
      {data.length === 0 ? <p className="card mt-8 p-10 text-center text-muted">Nothing saved yet. Tap the heart on any car. <Link className="text-accent underline underline-offset-2" href="/cars">Browse</Link></p> :
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{data.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}</div>}
    </div>
  );
}
