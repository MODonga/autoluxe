import Link from "next/link";
import { currentUser } from "@/lib/session";
import { UserMenu } from "../UserMenu";

// The shell. Page work never edits this file: every page inherits this header.
const NAV = [
  { href: "/cars", label: "Cars" },
  { href: "/cars?condition=new", label: "New arrivals" },
  { href: "/cars?fuel_type=electric", label: "Electric" },
  { href: "/compare", label: "Compare" },
  { href: "/contact", label: "Contact" },
];

export async function SiteHeader() {
  const user = await currentUser();
  return (
    <header className="site-head">
      <div className="wrap head-inner">
        <Link href="/" className="wordmark">
          AutoLuxe<span>.</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
        </nav>
        <div className="head-right">
          <UserMenu user={user} />
        </div>
      </div>
      <nav className="nav-mobile" aria-label="Main, compact">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href}>{item.label}</Link>
        ))}
      </nav>
    </header>
  );
}
