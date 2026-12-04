"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { CarPhoto } from "./CarPhoto";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ total }: { total: number }) {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(85%_55%_at_50%_-15%,rgba(255,255,255,.055),transparent_72%)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-start lg:gap-16 lg:py-28">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.02em] sm:text-6xl lg:text-[4.1rem]">
            Find the car you’ll love driving.
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35, duration: 0.6 }} className="mt-7 max-w-lg text-lg leading-relaxed text-muted">
            {total} cars in stock, from sedans and SUVs to coupes, trucks and EVs. Compare, book a test drive and reserve online with transparent pricing in USD.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }} className="mt-9 flex flex-wrap gap-3">
            <Link href="/cars" className="btn btn-primary">Browse inventory</Link>
            <Link href="/cars?fuel_type=electric" className="btn btn-ghost">Explore electric</Link>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, ease }} className="relative">
          <CarPhoto brand="Porsche" model="911 Carrera" label="Porsche 911 Carrera" priority className="rounded-lg ring-1 ring-line shadow-[0_50px_90px_-30px_rgba(0,0,0,.95)]" />
        </motion.div>
      </div>
      <div className="border-y border-line py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-10 gap-y-2 px-4 text-xs text-muted">
          {["Toyota", "BMW", "Mercedes-Benz", "Porsche", "Tesla", "Audi", "Ford", "Volvo", "Lexus", "Honda", "Land Rover", "Rivian"].map((b) => <span key={b}>{b}</span>)}
        </div>
      </div>
    </section>
  );
}
