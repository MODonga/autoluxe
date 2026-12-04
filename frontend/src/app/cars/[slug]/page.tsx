import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Car } from "@/lib/types";
import { bodyLabel, fuelLabel, miles, money } from "@/lib/format";
import { CarPhoto, photoCredit, photoKey } from "@/components/CarPhoto";
import { CarCard } from "@/components/CarCard";
import { FavoriteButton } from "@/components/FavoriteButton";
import { FinanceCalculator } from "@/components/FinanceCalculator";
import { TestDriveForm } from "@/components/TestDriveForm";
import { InquiryForm } from "@/components/InquiryForm";
import { Reveal } from "@/components/Reveal";

async function getCar(slug: string) {
  try { return (await api<{ data: Car }>(`/cars/${encodeURIComponent(slug)}`)).data; }
  catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const car = await getCar(slug);
  return car ? { title: car.title, description: `${car.title} for ${money(car.price_cents)}. ${miles(car.mileage)}, ${fuelLabel(car.fuel_type)}.` } : { title: "Car not found" };
}

export default async function CarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const car = await getCar(slug);
  if (!car) notFound();
  const [user, related] = await Promise.all([currentUser(), api<{ data: Car[] }>(`/cars/${encodeURIComponent(slug)}/related`)]);
  const available = car.status === "available";

  const specs: [string, string][] = [
    ["Year", String(car.year)], ["Mileage", miles(car.mileage)], ["Body", bodyLabel(car.body_type)], ["Fuel", fuelLabel(car.fuel_type)],
    ["Transmission", car.transmission], ["Drivetrain", car.drivetrain ?? "-"], ["Power", car.horsepower ? `${car.horsepower} hp` : "-"],
    [car.fuel_type === "electric" ? "Range" : "Engine", car.fuel_type === "electric" ? `${car.range_miles} mi` : car.engine_liters ? `${car.engine_liters} L` : "-"],
    ["Colour", car.color], ["Condition", car.condition], ["VIN", car.vin ?? "-"],
  ];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Car", name: car.title, brand: car.brand, model: car.model, vehicleModelDate: String(car.year),
    mileageFromOdometer: { "@type": "QuantitativeValue", value: car.mileage, unitCode: "SMI" }, vehicleIdentificationNumber: car.vin,
    offers: { "@type": "Offer", price: car.price_cents / 100, priceCurrency: "USD", availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut" },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-6 text-sm text-muted"><Link href="/cars" className="hover:text-fg">Cars</Link> / <Link href={`/cars?body_type=${car.body_type}`} className="hover:text-fg">{bodyLabel(car.body_type)}</Link> / <span className="text-fg">{car.model}</span></nav>
      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-8">
          <Reveal>
            <div className="card relative overflow-hidden">
              <CarPhoto brand={car.brand} model={car.model} label={car.title} priority />
              <div className="absolute right-4 top-4"><FavoriteButton carId={car.id} slug={car.slug} initial={car.is_favorite} /></div>
              <p className="max-w-[70ch] px-4 py-2 text-xs text-muted">Representative photo of the {car.brand} {car.model}; colour, trim and year of the actual car may differ (listed colour: {car.color}). {(() => { const c = photoCredit(photoKey(car.brand, car.model)); return c ? <>Photo: {c.author}, {c.license}, via Wikimedia Commons. </> : null; })()}<a href="/photo-credits" className="underline">All credits</a></p>
            </div>
          </Reveal>
          <Reveal>
            <h2 className="font-display text-xl font-semibold">Overview</h2>
            <p className="mt-3 max-w-[70ch] leading-relaxed text-muted">{car.description}</p>
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
              {specs.map(([k, v]) => <div key={k} className="bg-surface p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 break-all text-sm font-medium capitalize">{v}</dd></div>)}
            </dl>
          </Reveal>
          {!!car.features?.length && (
            <Reveal><h2 className="font-display text-xl font-semibold">Features</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">{car.features.map((f) => <li key={f} className="flex items-center gap-2 text-sm"><span className="text-accent">✓</span>{f}</li>)}</ul></Reveal>
          )}
          <Reveal><FinanceCalculator slug={car.slug} price={car.price_cents} /></Reveal>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Reveal>
            <div className="card p-6">
              <p className="text-sm text-muted">{car.brand} · {car.condition === "new" ? "New" : "Pre-owned"}</p>
              <h1 className="mt-1 font-display text-2xl font-bold leading-tight">{car.title}</h1>
              <p className="mt-4 font-display text-4xl font-bold price">{money(car.price_cents)}</p>
              <p className="mt-1 text-xs text-muted">Plus tax and documentation fee at checkout.</p>
              {available ? (
                <Link href={user ? `/checkout/${car.slug}` : `/login?next=/checkout/${car.slug}`} className="btn btn-primary mt-6 w-full">Reserve this car</Link>
              ) : (
                <p className="mt-6 rounded-xl bg-surface2 p-3 text-center text-sm text-muted">This car is currently {car.status}.</p>
              )}
            </div>
          </Reveal>
          <Reveal><TestDriveForm carId={car.id} slug={car.slug} loggedIn={!!user} /></Reveal>
          <Reveal><InquiryForm carId={car.id} /></Reveal>
        </div>
      </div>
      {related.data.length > 0 && (
        <section className="mt-16"><h2 className="font-display text-2xl font-bold">You might also like</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.data.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}</div></section>
      )}
    </div>
  );
}
