import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-lg font-bold">Auto<span className="gold-text">Luxe</span></p>
          <p className="mt-3 max-w-sm text-sm text-muted">Hand-picked new and certified pre-owned cars, transparent pricing in USD, and a reservation flow that takes minutes.</p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold">Shop</p>
          <ul className="space-y-2 text-muted">
            <li><Link href="/cars" className="hover:text-fg">All cars</Link></li>
            <li><Link href="/cars?body_type=suv" className="hover:text-fg">SUVs</Link></li>
            <li><Link href="/cars?fuel_type=electric" className="hover:text-fg">Electric</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold">Company</p>
          <ul className="space-y-2 text-muted">
            <li><Link href="/contact" className="hover:text-fg">Contact</Link></li>
            <li><Link href="/photo-credits" className="hover:text-fg">Photo credits</Link></li>
            <li><Link href="/orders" className="hover:text-fg">My orders</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-line py-5 text-center text-xs text-muted">© {new Date().getFullYear()} AutoLuxe. Demo store: payments run in sandbox mode, no real charges.</p>
    </footer>
  );
}
