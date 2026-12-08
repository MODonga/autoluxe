import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api, currentUser } from "@/lib/session";
import type { Order, Paginated } from "@/lib/types";
import { ButtonLink, Chevron, Container, EmptyState, Price } from "@/components/ui";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

export const metadata: Metadata = { title: "My orders" };

export default async function Orders() {
  if (!(await currentUser())) redirect("/login?next=/orders");
  const { data } = await api<Paginated<Order>>("/orders");
  return (
    <Container className="py-section">
      <div className="border-b border-line-strong pb-block">
        <h1 className="font-serif text-display-2">My orders</h1>
      </div>
      {data.length === 0 ? (
        <div className="mt-block">
          <EmptyState
            className="mx-auto"
            title="No orders yet."
            action={<ButtonLink href="/cars" variant="primary">Browse cars</ButtonLink>}
          />
        </div>
      ) : (
        <ul className="mt-block">
          {data.map((o) => (
            <li key={o.number} className="border-b border-line">
              <Link
                href={`/orders/${o.number}`}
                className="group flex flex-wrap items-center justify-between gap-x-gutter gap-y-3 py-5"
              >
                <div className="min-w-0">
                  <p className="text-body-sm font-medium text-ink">{o.car?.title}</p>
                  <p className="mt-1 text-caption text-ink-3">
                    <span className="num">{o.number}</span> · {new Date(o.created_at).toLocaleDateString("en-US")}
                  </p>
                </div>
                <div className="flex items-center gap-gutter">
                  <OrderStatusBadge status={o.status} />
                  <Price cents={o.total_cents} size="sm" />
                  <Chevron />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
