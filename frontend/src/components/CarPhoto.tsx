import credits from "@/lib/photo-credits.json";

type Credit = { title: string; page: string; license: string; author: string };
const C = credits as Record<string, Credit>;

export const photoKey = (brand: string, model: string) => `${brand} ${model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const photoCredit = (key: string): Credit | undefined => C[key];

/** Real photograph of the car model (Wikimedia Commons, see /photo-credits). */
export function CarPhoto({ brand, model, label, className = "", priority = false }: { brand: string; model: string; label: string; className?: string; priority?: boolean }) {
  const key = photoKey(brand, model);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/cars/${key}.jpg`} alt={`${label}, photo`} width={1000} height={562} loading={priority ? "eager" : "lazy"} decoding="async" className={`aspect-video w-full object-cover ${className}`} />
  );
}
