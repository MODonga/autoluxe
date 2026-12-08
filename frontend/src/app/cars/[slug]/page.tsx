import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Car } from "@/lib/types";
import { bodyLabel, cap, fuelLabel, miles, money } from "@/lib/format";
import { CarPhoto, photoCredit, photoKey } from "@/components/CarPhoto";
import { FavoriteButton } from "@/components/FavoriteButton";
import { FinanceCalculator } from "@/components/FinanceCalculator";
import { TestDriveForm } from "@/components/TestDriveForm";
import { InquiryForm } from "@/components/InquiryForm";
import { ListingCard } from "@/components/cars/ListingCard";
import { Band, ButtonLink, Card, Container, Price, SectionHeading } from "@/components/ui";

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
  const credit = photoCredit(photoKey(car.brand, car.model));

  const specs: [string, string][] = [
    ["Year", String(car.year)], ["Mileage", miles(car.mileage)], ["Body", bodyLabel(car.body_type)], ["Fuel", fuelLabel(car.fuel_type)],
    ["Transmission", cap(car.transmission)], ["Drivetrain", car.drivetrain ?? "-"], ["Power", car.horsepower ? `${car.horsepower} hp` : "-"],
    [car.fuel_type === "electric" ? "Range" : "Engine", car.fuel_type === "electric" ? `${car.range_miles} mi` : car.engine_liters ? `${car.engine_liters} L` : "-"],
    ["Colour", car.color], ["Condition", cap(car.condition)], ["VIN", car.vin ?? "-"],
  ];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Car", name: car.title, brand: car.brand, model: car.model, vehicleModelDate: String(car.year),
    mileageFromOdometer: { "@type": "QuantitativeValue", value: car.mileage, unitCode: "SMI" }, vehicleIdentificationNumber: car.vin,
    offers: { "@type": "Offer", price: car.price_cents / 100, priceCurrency: "USD", availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <Container>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-baseline gap-x-snug gap-y-tight pt-panel text-caption text-ink-3">
          <Link href="/cars" className="text-ink-2 border-b border-transparent pb-px transition-colors hover:border-line-strong">Cars</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/cars?body_type=${car.body_type}`} className="text-ink-2 border-b border-transparent pb-px transition-colors hover:border-line-strong">{bodyLabel(car.body_type)}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink">{car.model}</span>
        </nav>
      </Container>

      <Container className="pt-inner pb-roomy lg:pb-roomy">
        <div className="grid gap-x-gutter lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          {/* The buy box leads the DOM so the page's h1 and its one action come first. On mobile
              both wrappers drop to `display: contents` and `order` lays the blocks out in one
              column with the buy box directly under the photograph. */}
          <aside className="max-lg:contents lg:col-start-2 lg:row-start-1 lg:sticky lg:top-4 lg:flex lg:flex-col lg:gap-inner lg:self-start">
            <Card className="max-lg:order-3 max-lg:mt-inner p-card md:p-panel">
              <p className="text-eyebrow font-medium uppercase text-ink-2">{car.brand} · {car.condition === "new" ? "New" : "Pre-owned"}</p>
              <h1 className="mt-snug font-serif text-display-4">{car.title}</h1>
              <Price cents={car.price_cents} size="lg" className="mt-inner" />
              <p className="mt-snug text-small text-ink-3">Plus tax and documentation fee at checkout.</p>
              {available ? (
                <ButtonLink
                  href={user ? `/checkout/${car.slug}` : `/login?next=/checkout/${car.slug}`}
                  variant="primary"
                  block
                  className="mt-inner"
                >
                  Reserve this car
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5 shrink-0">
                    <path d="M1 8h13M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
                  </svg>
                </ButtonLink>
              ) : (
                <p className="mt-inner border border-line-strong px-inner py-inner text-center text-body-sm text-ink-2">This car is currently {car.status}.</p>
              )}
              <Link
                href={`/compare?cars=${car.slug}`}
                className="mt-snug block text-center text-small text-ink-2 underline-offset-4 hover:text-ink hover:underline"
              >
                Compare with another car
              </Link>
            </Card>

            <div className="max-lg:order-5 max-lg:mt-inner"><TestDriveForm carId={car.id} slug={car.slug} loggedIn={!!user} /></div>
            <div className="max-lg:order-6 max-lg:mt-inner"><InquiryForm carId={car.id} /></div>
          </aside>

          <div className="max-lg:contents lg:min-w-0">
            <figure className="relative max-lg:order-1 aspect-[3/2] overflow-hidden bg-paper max-md:aspect-[4/3]">
              <CarPhoto brand={car.brand} model={car.model} label={car.title} priority className="h-full" />
              <div className="absolute right-snug top-snug"><FavoriteButton carId={car.id} slug={car.slug} initial={car.is_favorite} /></div>
            </figure>

            <p className="max-lg:order-2 max-lg:mt-inner mt-0 text-micro leading-relaxed text-ink-3 max-w-[82ch]">
              Representative photo of the {car.brand} {car.model}; colour, trim and year of the actual car may differ (listed colour: {car.color}).{" "}
              {credit ? <>Photo: {credit.author}, {credit.license}, via Wikimedia Commons. </> : null}
              <Link href="/photo-credits" className="text-ink-2 border-b border-line transition-colors hover:border-ink">All credits</Link>
            </p>

            <div className="max-lg:order-4 pt-block">
              <h2 className="font-serif text-display-4">Overview</h2>
              <p className="mt-inner max-w-[68ch] text-body text-ink-2">{car.description}</p>
            </div>

            <div className="max-lg:order-4 pt-block">
              <h2 className="font-serif text-display-4">Specification</h2>
              <dl className="mt-inner grid grid-cols-2 gap-x-gutter border-t border-line-strong lg:grid-cols-3">
                {specs.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-snug border-b border-line py-snug">
                    <dt className="text-eyebrow font-medium uppercase text-ink-3">{k}</dt>
                    <dd className="num break-words text-right text-body-sm">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {!!car.features?.length && (
              <div className="max-lg:order-4 pt-block">
                <h2 className="font-serif text-display-4">Features</h2>
                <ul className="mt-inner grid gap-x-gutter border-t border-line-strong md:grid-cols-2">
                  {car.features.map((f) => (
                    <li key={f} className="flex items-start gap-snug border-b border-line py-snug text-body-sm">
                      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="mt-tight size-3 shrink-0 text-ink-3">
                        <path d="M1 6.4l3.2 3.2L11 2.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="square" />
                      </svg>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </Container>

      <Band tone="warm">
        <div className="grid gap-gutter lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
          <div>
            <p className="text-eyebrow font-medium uppercase text-ink-2">Finance calculator</p>
            <h2 className="mt-inner max-w-[20ch] font-serif text-display-4">What it costs a month, worked out in the open.</h2>
            <p className="mt-inner max-w-[42ch] text-body-sm text-ink-2">A calculator, not a quote. Nothing here reserves the car or changes the price.</p>
          </div>
          <FinanceCalculator slug={car.slug} price={car.price_cents} />
        </div>
      </Band>

      {related.data.length > 0 && (
        <Container className="py-section">
          <SectionHeading title="You might also like" />
          <div className="mt-roomy grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3">
            {related.data.slice(0, 3).map((c) => <ListingCard key={c.id} car={c} />)}
          </div>
        </Container>
      )}
    </>
  );
}
