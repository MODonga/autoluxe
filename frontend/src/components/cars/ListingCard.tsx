import Link from "next/link";
import { Badge, Card, Chevron, Price } from "@/components/ui";
import { bodyLabel, cap, fuelLabel, miles } from "@/lib/format";
import type { Car } from "@/lib/types";
import { CarPhoto } from "../CarPhoto";
import { ListingSave } from "./ListingSave";

/**
 * One car in the listing grid. The photograph is flush to the card's edges at a
 * 16:10 crop; everything under it sits on the page ground, so the text keeps a
 * readable measure instead of being pushed into a box.
 *
 * Props stay deliberately small — `{ car }` and nothing else — so a related strip
 * or a favourites grid can drop this in without a wrapper. It renders an
 * `article`, so a list of cars is a list of articles; the grid owns the columns.
 */
export function ListingCard({ car, headingLevel = 3 }: { car: Car; headingLevel?: 2 | 3 }) {
  // The card's title is the heading for the car, so its level follows the page it sits on: a grid
  // directly under the page h1 needs h2, a grid under a section heading keeps h3.
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const href = `/cars/${car.slug}`;
  const facts = [miles(car.mileage), fuelLabel(car.fuel_type), cap(car.transmission), car.horsepower ? `${car.horsepower} hp` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="group">
      <Card flat className="flex flex-col">
        <div className="relative aspect-16/10 overflow-hidden bg-paper">
          <Link href={href} aria-label={car.title} className="block h-full w-full">
            <CarPhoto brand={car.brand} model={car.model} label={car.title} className="card-zoom h-full w-full object-cover" />
          </Link>
          <div className="absolute left-snug top-snug flex flex-wrap gap-tight">
            <Badge>{car.condition}</Badge>
            {car.status === "reserved" && <Badge className="border border-line-control">Reserved</Badge>}
          </div>
          <div className="absolute right-snug top-snug">
            <ListingSave carId={car.id} slug={car.slug} initial={car.is_favorite} />
          </div>
        </div>

        <div className="pt-inner">
          <p className="text-eyebrow font-medium uppercase text-ink-2">
            {car.brand} · {bodyLabel(car.body_type)}
          </p>
          <Heading className="mt-tight min-h-[2.25em] font-serif text-display-5">
            <Link href={href} className="border-b border-transparent transition-colors group-hover:border-line-strong">
              {car.title}
            </Link>
          </Heading>
          <p className="mt-tight text-small text-ink-2">{facts}</p>
          <div className="mt-snug flex items-center justify-between gap-snug border-t border-line pt-snug">
            <Price cents={car.price_cents} size="sm" />
            <Link href={href} aria-label={`View ${car.title}`} className="shrink-0">
              <Chevron />
            </Link>
          </div>
        </div>
      </Card>
    </article>
  );
}
