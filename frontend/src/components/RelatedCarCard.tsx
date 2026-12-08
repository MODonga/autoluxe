import Link from "next/link";
import type { Car } from "@/lib/types";
import { bodyLabel, fuelLabel, miles } from "@/lib/format";
import { CarPhoto } from "./CarPhoto";
import { FavoriteButton } from "./FavoriteButton";
import { Badge, Chevron, Price } from "./ui";

/**
 * The car tile the detail page uses for "You might also like". Page-local on
 * purpose: `CarCard` is shared with the listing, home and favorites pages, so
 * restyling it here would change four pages that are not this one.
 */
export function RelatedCarCard({ car }: { car: Car }) {
  return (
    <article className="group">
      <div className="relative aspect-[16/10] overflow-hidden bg-paper">
        <Link href={`/cars/${car.slug}`} aria-label={car.title} className="block h-full">
          <CarPhoto brand={car.brand} model={car.model} label={car.title} className="card-zoom h-full" />
        </Link>
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          <Badge>{car.condition}</Badge>
          {car.status === "reserved" && <Badge variant="line">Reserved</Badge>}
        </div>
        <div className="absolute right-2 top-2">
          <FavoriteButton carId={car.id} slug={car.slug} initial={car.is_favorite} />
        </div>
      </div>
      <div className="pt-3">
        <p className="text-badge font-medium uppercase text-ink-2">{car.brand} · {bodyLabel(car.body_type)}</p>
        <h3 className="mt-1.5 font-serif text-display-5">
          <Link href={`/cars/${car.slug}`} className="border-b border-transparent transition-colors group-hover:border-line-strong">
            {car.year} {car.model} {car.trim}
          </Link>
        </h3>
        <p className="num mt-1.5 text-caption text-ink-2">
          {miles(car.mileage)} · {fuelLabel(car.fuel_type)} · {car.transmission}
          {car.horsepower ? ` · ${car.horsepower} hp` : ""}
        </p>
        <div className="mt-2.5 flex items-center justify-between gap-2.5 border-t border-line pt-2.5">
          <Price cents={car.price_cents} size="sm" />
          <Link href={`/cars/${car.slug}`} aria-label={`View ${car.title}`}>
            <Chevron />
          </Link>
        </div>
      </div>
    </article>
  );
}
