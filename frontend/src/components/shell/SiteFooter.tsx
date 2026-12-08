import Link from "next/link";

// The shell. Page work never edits this file.
const COLUMNS = [
  {
    title: "Buy",
    links: [
      { href: "/cars", label: "All cars" },
      { href: "/cars?condition=new", label: "New" },
      { href: "/cars?condition=used", label: "Pre-owned" },
      { href: "/cars?fuel_type=electric", label: "Electric" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/orders", label: "My orders" },
      { href: "/test-drives", label: "Test drives" },
      { href: "/favorites", label: "Saved cars" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/photo-credits", label: "Photo credits" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot-cols">
          <div className="foot-brand">
            <Link href="/" className="wordmark">
              AutoLuxe<span>.</span>
            </Link>
            <p className="foot-tag">New and pre-owned cars, priced in the open. Reserve online in minutes.</p>
          </div>
          {COLUMNS.map((column) => (
            <div className="foot-col" key={column.title}>
              <p className="foot-col-title">{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="foot-big" aria-hidden="true">AutoLuxe</p>
        <div className="foot-fine">
          <p className="credits">
            Photographs via Wikimedia Commons, CC BY-SA 4.0 and CC0. Images show the model; colour and year may differ
            from the car listed. <Link href="/photo-credits">All credits</Link>.
          </p>
          <p>© {new Date().getFullYear()} AutoLuxe. Prices in US dollars. Demo store: payments run in sandbox mode, no real charges.</p>
        </div>
      </div>
    </footer>
  );
}
