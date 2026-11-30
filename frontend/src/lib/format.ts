const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
export const money = (cents: number) => usd.format(cents / 100);
export const money2 = (cents: number) => usd2.format(cents / 100);
export const miles = (n: number) => `${new Intl.NumberFormat("en-US").format(n)} mi`;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const fuelLabel = (f: string) => ({ petrol: "Petrol", diesel: "Diesel", hybrid: "Hybrid", electric: "Electric" }[f] ?? cap(f));
export const bodyLabel = (b: string) => (b === "suv" ? "SUV" : cap(b));
