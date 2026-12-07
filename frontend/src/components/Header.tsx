import Link from "next/link";
import { currentUser } from "@/lib/session";
import { UserMenu } from "./UserMenu";

export async function Header() {
  const user = await currentUser();
  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-surface2 text-fg ring-1 ring-line">A</span>
          <span>AutoLuxe</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
          <Link href="/cars" className="transition-colors hover:text-fg">Browse cars</Link>
          <Link href="/cars?condition=new" className="transition-colors hover:text-fg">New arrivals</Link>
          <Link href="/cars?fuel_type=electric" className="transition-colors hover:text-fg">Electric</Link>
          <Link href="/contact" className="transition-colors hover:text-fg">Contact</Link>
        </nav>
        <UserMenu user={user} />
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-line px-4 py-2 text-sm text-muted md:hidden">
        <Link href="/cars" className="whitespace-nowrap transition-colors hover:text-fg">Browse cars</Link>
        <Link href="/cars?condition=new" className="whitespace-nowrap transition-colors hover:text-fg">New arrivals</Link>
        <Link href="/cars?fuel_type=electric" className="whitespace-nowrap transition-colors hover:text-fg">Electric</Link>
        <Link href="/contact" className="whitespace-nowrap transition-colors hover:text-fg">Contact</Link>
      </nav>
    </header>
  );
}
