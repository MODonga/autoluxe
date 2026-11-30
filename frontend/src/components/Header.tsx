import Link from "next/link";
import { currentUser } from "@/lib/session";
import { UserMenu } from "./UserMenu";

export async function Header() {
  const user = await currentUser();
  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent2 to-accent text-black">A</span>
          <span>Auto<span className="gold-text">Luxe</span></span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
          <Link href="/cars" className="transition-colors hover:text-fg">Browse cars</Link>
          <Link href="/cars?condition=new" className="transition-colors hover:text-fg">New arrivals</Link>
          <Link href="/cars?fuel_type=electric" className="transition-colors hover:text-fg">Electric</Link>
          <Link href="/contact" className="transition-colors hover:text-fg">Contact</Link>
        </nav>
        <UserMenu user={user} />
      </div>
    </header>
  );
}
