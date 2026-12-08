import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/session";
import type { Car, Paginated } from "@/lib/types";
import { bodyLabel, cap, fuelLabel, miles, money } from "@/lib/format";
import { Badge, Button, ButtonLink, Container, EmptyState, Price, SectionHeading, Select } from "@/components/ui";
import { CarPhoto } from "@/components/CarPhoto";

export const metadata: Metadata = {
  title: "Compare cars",
  description: "Put up to three AutoLuxe cars side by side: price, mileage, power, drivetrain and the rest of the specification.",
};

/** Three is the most a phone can hold side by side without a horizontal scroll
 *  that loses the row labels, and it is what the identity's CompareTable is for. */
const MAX = 3;

/** The spec rows, in the order a buyer reads them. A missing value prints an em
 *  dash rather than dropping the row, so the columns always line up. */
const ROWS: { label: string; value: (car: Car) => string }[] = [
  { label: "Year", value: (c) => String(c.year) },
  { label: "Condition", value: (c) => cap(c.condition) },
  { label: "Body", value: (c) => bodyLabel(c.body_type) },
  { label: "Mileage", value: (c) => miles(c.mileage) },
  { label: "Fuel", value: (c) => fuelLabel(c.fuel_type) },
  { label: "Transmission", value: (c) => cap(c.transmission) },
  { label: "Drivetrain", value: (c) => (c.drivetrain ? c.drivetrain.toUpperCase() : "—") },
  { label: "Power", value: (c) => (c.horsepower ? `${c.horsepower} hp` : "—") },
  { label: "Engine", value: (c) => (c.engine_liters ? `${c.engine_liters} L` : "—") },
  { label: "Range", value: (c) => (c.range_miles ? miles(c.range_miles) : "—") },
  { label: "Colour", value: (c) => c.color },
  { label: "Status", value: (c) => cap(c.status) },
];

/** The picker lists the whole lot, so it reads four pages of the listing API. */
async function catalogue(): Promise<Car[]> {
  const first = await api<Paginated<Car>>("/cars?per_page=48&page=1");
  const pages = Array.from({ length: Math.max(0, Math.min(first.meta.last_page, 4) - 1) }, (_, i) => i + 2);
  const rest = await Promise.all(pages.map((p) => api<Paginated<Car>>(`/cars?per_page=48&page=${p}`)));
  return [first, ...rest].flatMap((page) => page.data);
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ cars?: string; add?: string }>;
}) {
  const sp = await searchParams;
  const asked = [...(sp.cars?.split(",") ?? []), ...(sp.add ? [sp.add] : [])].map((s) => s.trim()).filter(Boolean);
  const slugs = [...new Set(asked)].slice(0, MAX);

  const cars = (
    await Promise.all(slugs.map((slug) => api<{ data: Car }>(`/cars/${slug}`).then((r) => r.data).catch(() => null)))
  ).filter((car): car is Car => car !== null);
  const all = await catalogue();
  const cheapest = cars.length > 1 ? Math.min(...cars.map((c) => c.price_cents)) : null;
  const picked = new Set(cars.map((c) => c.slug));
  const options = all.filter((car) => !picked.has(car.slug));

  return (
    <Container className="py-section">
      <SectionHeading
        as="h1"
        title="Compare cars"
        eyebrow="Side by side"
        aside={cars.length > 0 ? `${cars.length} of ${MAX} cars` : undefined}
      />

      {cars.length === 0 ? (
        <EmptyState
          className="mt-block"
          title="Nothing to compare yet"
          copy="Pick a car below, or open any car and choose Compare. Up to three go side by side."
          action={
            <ButtonLink href="/cars" variant="primary">
              Browse the cars
            </ButtonLink>
          }
        />
      ) : (
        <div className="mt-block overflow-x-auto">
          <table className="compare-table">
            <caption className="sr-only">The chosen cars, compared on price and specification</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="label">Specification</span>
                </th>
                {cars.map((car) => (
                  <th key={car.slug} scope="col">
                    <div className="compare-head">
                      <Link href={`/cars/${car.slug}`} className="block overflow-hidden">
                        <CarPhoto
                          brand={car.brand}
                          model={car.model}
                          label={car.title}
                          className="aspect-16/10 w-full object-cover"
                        />
                      </Link>
                      <p className="mt-snug text-eyebrow uppercase text-ink-2">
                        {car.brand} · {bodyLabel(car.body_type)}
                      </p>
                      <p className="mt-tight text-display-5">
                        <Link href={`/cars/${car.slug}`} className="transition-colors hover:text-ink-2">
                          {car.title}
                        </Link>
                      </p>
                      <div className="mt-snug flex flex-wrap items-baseline gap-snug">
                        <Price cents={car.price_cents} size="sm" />
                        {cheapest !== null && car.price_cents === cheapest && <Badge>Lowest price</Badge>}
                      </div>
                      <Link
                        href={`/compare?cars=${cars
                          .filter((c) => c.slug !== car.slug)
                          .map((c) => c.slug)
                          .join(",")}`}
                        className="mt-snug inline-block text-small text-ink-2 underline-offset-4 hover:text-ink hover:underline"
                      >
                        Remove
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {cars.map((car) => (
                    <td key={car.slug} className="num">
                      {row.value(car)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cars.length < MAX && options.length > 0 && (
        <form
          action="/compare"
          method="get"
          className="mt-section flex flex-wrap items-end gap-gutter border-t border-line pt-block"
        >
          {slugs.length > 0 && <input type="hidden" name="cars" value={slugs.join(",")} />}
          <div className="min-w-0 flex-1">
            <label htmlFor="compare-add" className="label">
              Add a car
            </label>
            <Select id="compare-add" name="add" defaultValue="" className="mt-snug w-full">
              <option value="">Choose a car</option>
              {options.map((car) => (
                <option key={car.slug} value={car.slug}>
                  {car.title} — {money(car.price_cents)}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" variant="secondary">
            Add to comparison
          </Button>
        </form>
      )}
    </Container>
  );
}
