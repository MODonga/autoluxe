"use client";
import Link from "next/link";
import { motion } from "motion/react";
import type { Car } from "@/lib/types";
import { bodyLabel, fuelLabel, miles, money } from "@/lib/format";
import { CarPhoto } from "./CarPhoto";
import { FavoriteButton } from "./FavoriteButton";

export function CarCard({ car, index = 0 }: { car: Car; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
      className="group"
    >
      <Link href={`/cars/${car.slug}`} className="card relative block overflow-hidden transition-colors group-hover:border-accent/50">
        <div className="relative aspect-[16/10] overflow-hidden bg-surface2">
          <CarPhoto brand={car.brand} model={car.model} label={car.title} className="h-full transition-transform duration-500 group-hover:scale-105" />
          <div className="absolute left-3 top-3 flex gap-2">
            <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">{car.condition}</span>
            {car.status === "reserved" && <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-black">Reserved</span>}
          </div>
          <div className="absolute right-3 top-3"><FavoriteButton carId={car.id} slug={car.slug} initial={car.is_favorite} /></div>
        </div>
        <div className="space-y-3 p-4">
          <div>
            <p className="text-xs text-muted">{car.brand} · {bodyLabel(car.body_type)}</p>
            <h3 className="font-display text-base font-semibold leading-tight">{car.year} {car.model} {car.trim}</h3>
          </div>
          <p className="flex flex-wrap gap-x-3 text-xs text-muted">
            <span>{miles(car.mileage)}</span><span>{fuelLabel(car.fuel_type)}</span><span className="capitalize">{car.transmission}</span>
            {car.horsepower && <span>{car.horsepower} hp</span>}
          </p>
          <p className="font-display text-xl font-bold gold-text">{money(car.price_cents)}</p>
        </div>
      </Link>
    </motion.div>
  );
}
