export type Car = {
  id: number; slug: string; title: string; brand: string; brand_slug: string; model: string; trim: string | null;
  year: number; body_type: string; fuel_type: string; transmission: string; drivetrain: string | null;
  condition: "new" | "used"; mileage: number; price_cents: number; currency: string; color: string; color_hex: string;
  horsepower: number | null; engine_liters: number | null; range_miles: number | null;
  status: "available" | "reserved" | "sold"; featured: boolean; is_favorite: boolean;
  description?: string; features?: string[]; vin?: string; views?: number;
};
export type Paginated<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number; per_page: number } };
export type Order = {
  number: string; status: string; car?: Car; customer?: { name: string; email: string };
  price_cents: number; tax_cents: number; fees_cents: number; total_cents: number; deposit_cents: number; balance_cents: number;
  billing: { name: string; address: string; city: string; postal: string; country: string };
  expires_at: string | null; paid_at: string | null; created_at: string;
  payments?: { reference: string; amount_cents: number; status: string; card: string | null; created_at: string }[];
  timeline?: { status: string; note: string | null; at: string }[];
};
export type User = { id: number; name: string; email: string; phone: string | null; role: "customer" | "admin" };
export type Facets = {
  brands: { name: string; slug: string }[];
  body_types: { value: string; label: string; count: number }[];
  fuel_types: { fuel_type: string; count: number }[];
  price_range: { min: number; max: number };
};
