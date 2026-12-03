import Link from "next/link";
import { api } from "@/lib/session";
import type { Car, Facets, Paginated } from "@/lib/types";
import { CarCard } from "@/components/CarCard";
import { Hero } from "@/components/Hero";
import { Reveal } from "@/components/Reveal";
import { CarPhoto } from "@/components/CarPhoto";

const TYPE_PHOTO: Record<string, [string, string]> = { sedan: ["BMW", "3 Series"], suv: ["BMW", "X5"], coupe: ["Porsche", "911 Carrera"], hatchback: ["Volkswagen", "Golf GTI"], convertible: ["Mazda", "MX-5 Miata"], truck: ["Ford", "Ranger"], wagon: ["Subaru", "Outback"], van: ["Mercedes-Benz", "V-Class"] };
import { CountUp } from "@/components/CountUp";

export default async function Home() {
  const [featured, facets] = await Promise.all([
    api<Paginated<Car>>("/cars?featured=1&per_page=8"),
    api<Facets>("/cars/facets"),
  ]);
  const total = facets.body_types.reduce((n, b) => n + b.count, 0);

  return (
    <>
      <Hero total={total} />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal><h2 className="font-display text-3xl font-bold">Shop by body type</h2><p className="mt-2 text-muted">Find the shape that fits your life.</p></Reveal>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {facets.body_types.map((b, i) => (
            <Reveal key={b.value} delay={i * 0.04}>
              <Link href={`/cars?body_type=${b.value}`} className="card group block p-4 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-accent/50">
                <div className="overflow-hidden rounded-md"><CarPhoto brand={(TYPE_PHOTO[b.value] ?? TYPE_PHOTO.sedan)[0]} model={(TYPE_PHOTO[b.value] ?? TYPE_PHOTO.sedan)[1]} label={`${b.label} example`} className="h-24 transition-transform duration-500 group-hover:scale-110" /></div>
                <p className="mt-3 font-semibold">{b.label}</p>
                <p className="text-xs text-muted">{b.count} available</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="flex items-end justify-between">
            <div><h2 className="font-display text-3xl font-bold">Featured cars</h2><p className="mt-2 text-muted">Editor picks, inspected and ready to drive.</p></div>
            <Link href="/cars" className="btn btn-ghost hidden sm:inline-flex">View all</Link>
          </div>
        </Reveal>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.data.map((c, i) => <CarCard key={c.id} car={c} index={i} />)}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["Transparent pricing", "Price, tax and documentation fee are shown before you commit. No surprise add-ons."],
            ["Reserve in minutes", "Pay a refundable-by-policy deposit online and the car is held for you. No two buyers can reserve the same car."],
            ["Inspected and verified", "Every pre-owned car passes a technician inspection and VIN check before it is listed."],
          ].map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <div className="card h-full p-6"><div className="mb-4 h-1 w-10 rounded bg-gradient-to-r from-accent2 to-accent" /><h3 className="font-display text-lg font-semibold">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></div>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <div className="mt-10 grid grid-cols-3 gap-4 rounded-2xl border border-line bg-surface p-8 text-center">
            <div><p className="font-display text-3xl font-bold gold-text"><CountUp to={total} /></p><p className="text-sm text-muted">Cars in stock</p></div>
            <div><p className="font-display text-3xl font-bold gold-text"><CountUp to={facets.brands.length} /></p><p className="text-sm text-muted">Brands</p></div>
            <div><p className="font-display text-3xl font-bold gold-text"><CountUp to={8} /></p><p className="text-sm text-muted">Body types</p></div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
