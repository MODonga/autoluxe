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
 */
export function ListingCard({ car }: { car: Car }) {
  const href = `/cars/${car.slug}`;
  const facts = [miles(car.mileage), fuelLabel(car.fuel_type), cap(car.transmission), car.horsepower ? `${car.horsepower} hp` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card flat className="group flex flex-col">
      <div className="relative aspect-16/10 overflow-hidden bg-paper">
        <Link href={href} aria-label={car.title} className="block h-full w-full">
          <CarPhoto brand={car.brand} model={car.model} label={car.title} className="card-zoom h-full w-full object-cover" />
        </Link>
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          <Badge>{car.condition}</Badge>
          {car.status === "reserved" && <Badge variant="line">Reserved</Badge>}
        </div>
        <div className="absolute right-2 top-2">
          <ListingSave carId={car.id} slug={car.slug} initial={car.is_favorite} />
        </div>
      </div>

      <div className="pt-3">
        <p className="text-eyebrow font-medium uppercase text-ink-2">
          {car.brand} · {bodyLabel(car.body_type)}
        </p>
        <h3 className="mt-1.5 font-serif text-display-5">
          <Link href={href} className="border-b border-transparent transition-colors group-hover:border-line-strong">
            {car.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-small text-ink-2">{facts}</p>
        <div className="mt-2.5 flex items-center justify-between gap-2.5 border-t border-line pt-2.5">
          <Price cents={car.price_cents} size="sm" />
          <Link href={href} aria-label={`View ${car.title}`} className="shrink-0">
            <Chevron />
          </Link>
        </div>
      </div>
    </Card>
  );
}
