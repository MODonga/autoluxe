import Link from "next/link";
import { api } from "@/lib/session";
import type { Car, Facets, Paginated } from "@/lib/types";
import { bodyLabel, cap, miles, money } from "@/lib/format";
import { CarPhoto } from "@/components/CarPhoto";
import { Band, ButtonLink, Container, Price, SectionHeading } from "@/components/ui";

/** Eight featured cars carry the page: one car of the week, three cards, four rows. */
const FEATURED = 8;

/** The twelve checks, in the order the workshop runs them. */
const CHECKS = [
  "Paint and panel gaps",
  "Chassis and underbody",
  "Engine compression",
  "Gearbox and clutch",
  "Cooling and fluids",
  "Suspension and steering",
  "Brakes and discs",
  "Tyres and alignment",
  "Electrical and battery",
  "Interior trim and seats",
  "History and mileage",
  "Road test, 30 km",
];

/** The same terms the detail page's calculator opens on, so the two never disagree. */
const FINANCE = { months: 60, apr: 5.9, down: 0.2 };

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
    </svg>
  );
}

/** Mileage, power and gearbox: the three facts a card carries under the name. */
function cardSpecs(car: Car) {
  return [miles(car.mileage), car.horsepower ? `${car.horsepower} hp` : null].filter(Boolean).join(" · ");
}

/** The same, plus the colour, for the car of the week. */
function weekSpecs(car: Car) {
  return [miles(car.mileage), car.horsepower ? `${car.horsepower} hp` : null, cap(car.transmission), car.color]
    .filter(Boolean)
    .join(" · ");
}

/** The monthly payment comes from the API's own money rules (price + tax + doc fee, less the deposit). */
async function monthlyPayment(car: Car): Promise<number | null> {
  const down = Math.round((car.price_cents / 100) * FINANCE.down);
  try {
    const quote = await api<{ monthly_cents: number }>(
      `/cars/${car.slug}/finance?down_payment=${down}&months=${FINANCE.months}&apr=${FINANCE.apr}`,
    );
    return quote.monthly_cents;
  } catch {
    return null;
  }
}

export default async function Home() {
  const [featured, facets] = await Promise.all([
    api<Paginated<Car>>(`/cars?featured=1&per_page=${FEATURED}`),
    api<Facets>("/cars/facets"),
  ]);

  const total = facets.body_types.reduce((n, b) => n + b.count, 0);
  const [week, ...rest] = featured.data;
  const cards = rest.slice(0, 3);
  const rows = rest.slice(3, 7);
  const cheapest = featured.data.reduce<Car | undefined>(
    (low, car) => (!low || car.price_cents < low.price_cents ? car : low),
    undefined,
  );
  const monthly = cheapest ? await monthlyPayment(cheapest) : null;
  const shapes = [...facets.body_types].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return (
    <>
      <Container className="grid items-end gap-gutter pt-section pb-pad lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div>
          <p className="eyebrow mb-block">New Cairo · {total} cars · Prices in USD</p>
          <h1 className="font-serif text-display-1">
            Buy the car.
            <br />
            Not the <em>listing.</em>
          </h1>
        </div>
        <div className="flex flex-col gap-block pb-1">
          <p className="max-w-[38ch] text-lede text-ink-2">
            Every car here is bought by us, driven, put through twelve checks and photographed where it stands. One
            price, in dollars, before you pick up the phone.
          </p>
          <div className="flex flex-wrap items-center gap-gutter">
            <ButtonLink variant="primary" href="/cars">
              Browse {total} cars <Arrow />
            </ButtonLink>
            <ButtonLink href="/contact" variant="quiet">
              Book a test drive
            </ButtonLink>
          </div>
        </div>
      </Container>

      {week && (
        <div className="relative">
          <figure className="m-0 h-[64vw] overflow-hidden bg-ink sm:h-[min(60vh,600px)]">
            <CarPhoto
              brand={week.brand}
              model={week.model}
              label={week.title}
              priority
              className="h-full object-[58%_52%]"
            />
          </figure>
          <Container className="relative -mt-10 pb-pad sm:-mt-14">
            <div className="grid max-w-[880px] grid-cols-1 items-start gap-gutter border-t border-line-strong bg-bone px-pad py-block sm:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <p className="label">Car of the week</p>
                <h2 className="font-serif text-display-4">
                  <Link href={`/cars/${week.slug}`} className="transition-colors hover:text-ink-2">
                    {week.title}
                  </Link>
                </h2>
                <p className="num mt-2 text-caption text-ink-2">{weekSpecs(week)}</p>
              </div>
              <div className="sm:text-right">
                <Price cents={week.price_cents} size="lg" />
                <p className="label mt-2">Duty paid</p>
              </div>
            </div>
          </Container>
        </div>
      )}

      <Container className="pb-section">
        {cards.length > 0 && (
          <>
            <SectionHeading title="Three worth the walk around them" aside={`Of the ${total} in stock`} />
            <div className="mt-block grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((car) => (
                <article key={car.id} className="group flex h-full flex-col">
                  <Link href={`/cars/${car.slug}`} className="block overflow-hidden bg-paper">
                    <CarPhoto brand={car.brand} model={car.model} label={car.title} className="card-zoom aspect-[3/2]" />
                  </Link>
                  <div className="flex flex-1 flex-col pt-4">
                    <p className="eyebrow eyebrow-bare">
                      {cap(car.condition)} · {bodyLabel(car.body_type)}
                    </p>
                    <h3 className="mt-2 font-serif text-display-4">
                      <Link href={`/cars/${car.slug}`} className="transition-colors hover:text-ink-2">
                        {car.title}
                      </Link>
                    </h3>
                    <div className="mt-auto flex items-baseline justify-between gap-gutter border-t border-line pt-3">
                      <Price cents={car.price_cents} size="md" />
                      <p className="num text-right text-caption text-ink-2">{cardSpecs(car)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {rows.length > 0 && (
          <div className="mt-section">
            <div className="flex items-baseline justify-between gap-gutter border-b border-line-strong pb-3">
              <h3 className="font-serif text-display-5">Also on the lot</h3>
              <p className="label mb-0">Updated this morning</p>
            </div>
            {rows.map((car) => (
              <Link
                key={car.id}
                href={`/cars/${car.slug}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-gutter gap-y-1 border-b border-line py-4 transition-colors hover:bg-paper sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
              >
                <span className="text-body font-medium">{car.title}</span>
                <span className="text-caption text-ink-2 sm:w-32">{bodyLabel(car.body_type)}</span>
                <span className="num text-caption text-ink-2 sm:w-28">{miles(car.mileage)}</span>
                <span className="num text-right text-price-3 font-medium">{money(car.price_cents)}</span>
              </Link>
            ))}
          </div>
        )}
      </Container>

      {shapes.length > 0 && (
        <Band tone="warm">
          <SectionHeading title="Eight shapes on the lot" aside={`${total} cars today`} />
          <ul className="mt-block grid grid-cols-2 gap-x-gutter gap-y-block sm:grid-cols-4 lg:grid-cols-8">
            {shapes.map((shape) => (
              <li key={shape.value}>
                <Link href={`/cars?body_type=${shape.value}`} className="group block">
                  <span className="num block font-serif text-display-3 transition-colors group-hover:text-ink-2">{shape.count}</span>
                  <span className="label mt-3">{shape.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Band>
      )}

      <Container className="py-section">
        <div className="grid grid-cols-1 gap-section lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
          <div>
            <h2 className="max-w-[24ch] font-serif text-display-3">Twelve checks before the photograph.</h2>
            <p className="mt-block max-w-[44ch] text-body text-ink-2">
              We do not list a car we have not driven. Each one gets the same twelve checks, a written report you can
              read before you visit, and a price we hold for seven days.
            </p>
            <ButtonLink href="/contact" variant="quiet" className="mt-6 self-start">
              Read a sample report
            </ButtonLink>
          </div>
          <ol className="grid grid-cols-1 border-t border-line-strong sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-6">
            {CHECKS.map((check, i) => (
              <li key={check} className="flex gap-3 border-b border-line py-3">
                <span className="num pt-1 text-micro text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-body-sm">{check}</span>
              </li>
            ))}
          </ol>
        </div>
      </Container>

      {cheapest && monthly !== null && (
        <Band tone="dark">
          <div className="grid grid-cols-1 items-center gap-section lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div>
              <p className="label">Finance</p>
              <p className="mt-3 font-serif text-display-2">
                From <em>{money(monthly)}</em> a month.
              </p>
            </div>
            <div>
              <p className="max-w-[46ch] text-body text-on-dark-muted">
                Sixty months at {FINANCE.apr}% APR with 20% down on the {cheapest.title} at{" "}
                {money(cheapest.price_cents)}. No arrangement fee, and you can settle early without a penalty.
              </p>
              <ButtonLink
                href={`/cars/${cheapest.slug}`}
                variant="secondary"
                className="mt-6 border-on-dark text-on-dark"
              >
                Estimate your payment
              </ButtonLink>
            </div>
          </div>
        </Band>
      )}
    </>
  );
}
