"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { CarPhoto } from "./CarPhoto";

const words = ["Find", "the", "car", "you’ll", "love", "driving."];

export function Hero({ total }: { total: number }) {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_30%,rgba(224,166,58,.16),transparent),radial-gradient(40%_40%_at_10%_80%,rgba(70,90,200,.14),transparent)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-28">
        <div>
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> {total} cars in stock · prices in USD
          </motion.span>
          <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            {words.map((w, i) => (
              <motion.span key={i} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.09, duration: 0.6 }} className={`mr-3 inline-block ${i >= 3 ? "gold-text" : ""}`}>{w}</motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-6 max-w-lg text-lg text-muted">
            Sedans, SUVs, coupes, trucks and EVs. Compare, book a test drive and reserve online with transparent pricing.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="mt-8 flex flex-wrap gap-3">
            <Link href="/cars" className="btn btn-primary">Browse inventory</Link>
            <Link href="/cars?fuel_type=electric" className="btn btn-ghost">Explore electric</Link>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, x: 120 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} className="relative">
          <div className="animate-float">
            <CarPhoto brand="Porsche" model="911 Carrera" label="Porsche 911 Carrera" priority className="rounded-lg shadow-[0_30px_60px_rgba(0,0,0,.6)]" />
          </div>
          <div className="absolute -bottom-4 left-1/2 h-6 w-3/4 -translate-x-1/2 rounded-full bg-accent/20 blur-2xl" />
        </motion.div>
      </div>
      <div className="overflow-hidden border-y border-line bg-surface/60 py-3 text-sm text-muted">
        <div className="animate-marquee flex w-max gap-12 whitespace-nowrap">
          {Array.from({ length: 2 }).flatMap((_, k) => ["Toyota", "BMW", "Mercedes-Benz", "Porsche", "Tesla", "Audi", "Ford", "Volvo", "Lexus", "Honda", "Land Rover", "Rivian"].map((b) => <span key={`${k}${b}`}>{b}</span>))}
        </div>
      </div>
    </section>
  );
}
