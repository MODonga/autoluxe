"use client";
import Link from "next/link";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { CarPhoto } from "./CarPhoto";

const ease = [0.22, 1, 0.36, 1] as const;
const BRANDS = ["Toyota", "BMW", "Mercedes-Benz", "Porsche", "Tesla", "Audi", "Ford", "Volvo", "Lexus", "Honda", "Land Rover", "Rivian"];

export function Hero({ total }: { total: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const fade = useTransform(scrollYProgress, [0, 1], [1, 0.55]);

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_50%_at_50%_-10%,rgba(255,75,31,.18),transparent_70%)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-start lg:gap-16 lg:py-24">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="font-display text-4xl font-extrabold leading-[1.08] sm:text-6xl lg:text-[4rem]">
            Find the car you&rsquo;ll love driving.
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35, duration: 0.6 }} className="mt-7 max-w-lg text-lg leading-relaxed text-muted">
            {total} cars in stock, from sedans and SUVs to coupes, trucks and EVs. Compare, book a test drive and reserve online with transparent pricing in USD.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }} className="mt-9 flex flex-wrap gap-3">
            <Link href="/cars" className="btn btn-primary"><span>Browse inventory</span></Link>
            <Link href="/cars?fuel_type=electric" className="btn btn-ghost">Explore electric</Link>
          </motion.div>
        </div>
        <motion.div
          ref={stage}
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease }}
          style={reduce ? undefined : { scale, y: lift, opacity: fade }}
          className="relative origin-center will-change-transform"
        >
          <CarPhoto brand="Porsche" model="911 Carrera" label="Porsche 911 Carrera" priority className="rounded-xl ring-1 ring-line shadow-[0_40px_90px_-40px_rgba(255,75,31,.45)]" />
        </motion.div>
      </div>
      <div className="border-y border-line py-3">
        <div className="marquee-mask overflow-hidden">
          <div className="marquee-track items-center gap-x-10 text-xs text-muted">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-x-10 pr-10" aria-hidden={copy === 1}>
                {BRANDS.map((b) => <span key={b} className="whitespace-nowrap">{b}</span>)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
