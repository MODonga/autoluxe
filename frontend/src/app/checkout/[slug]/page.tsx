import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Car } from "@/lib/types";
import { money } from "@/lib/format";
import { CarPhoto } from "@/components/CarPhoto";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "Checkout" };

export default async function Checkout({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/checkout/${encodeURIComponent(slug)}`);
  let car: Car;
  try { car = (await api<{ data: Car }>(`/cars/${encodeURIComponent(slug)}`)).data; }
  catch (e) { if (e instanceof ApiError && e.status === 404) notFound(); throw e; }

  if (car.status !== "available") {
    return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="font-display text-2xl font-bold">Sorry, this car is {car.status}</h1><Link href="/cars" className="btn btn-primary mt-6">Browse other cars</Link></div>;
  }
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr]">
      <CheckoutForm carId={car.id} defaultName={user.name} />
      <aside className="card h-fit space-y-3 p-6">
        <CarPhoto brand={car.brand} model={car.model} label={car.title} className="rounded-md" />
        <h2 className="font-display font-semibold">{car.title}</h2>
        <p className="font-display text-2xl font-bold gold-text">{money(car.price_cents)}</p>
        <p className="text-xs text-muted">Tax and documentation fee are calculated on the next step.</p>
      </aside>
    </div>
  );
}
