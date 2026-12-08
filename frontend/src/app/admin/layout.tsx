import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") notFound(); // do not reveal that /admin exists
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-8 flex gap-2 overflow-x-auto border-b border-line pb-4 text-sm">
        {[["/admin", "Dashboard"], ["/admin/cars", "Inventory"], ["/admin/orders", "Orders"], ["/admin/inquiries", "Inquiries"], ["/admin/security", "Security"]].map(([h, l]) => <Link key={h} href={h} className="shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-muted hover:bg-surface2 hover:text-fg">{l}</Link>)}
      </nav>
      {children}
    </div>
  );
}
