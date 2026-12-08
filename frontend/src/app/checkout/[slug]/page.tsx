import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { api, ApiError, currentUser } from "@/lib/session";
import type { Car } from "@/lib/types";
import { quoteFor } from "@/lib/quote";
import { ButtonLink, Container } from "@/components/ui";
import { CheckoutForm } from "@/components/CheckoutForm";
import { OrderSummary } from "@/components/OrderSummary";

export const metadata: Metadata = { title: "Checkout" };

export default async function Checkout({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/checkout/${encodeURIComponent(slug)}`);
  let car: Car;
  try { car = (await api<{ data: Car }>(`/cars/${encodeURIComponent(slug)}`)).data; }
  catch (e) { if (e instanceof ApiError && e.status === 404) notFound(); throw e; }

  if (car.status !== "available") {
    return (
      <Container className="py-block">
        <h1 className="font-serif text-display-2">Sorry, this car is {car.status}</h1>
        <div className="mt-block">
          <ButtonLink href="/cars" variant="secondary">Browse other cars</ButtonLink>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-block">
      <div className="border-b border-line-strong pb-inner">
        <h1 className="font-serif text-display-2">Checkout</h1>
      </div>

      <div className="flex flex-col-reverse gap-gutter pt-block lg:grid lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="flex items-baseline gap-inner">
            <span className="num text-micro font-medium tracking-widest text-ink-3">01</span>
            <h2 className="font-serif text-display-4">Billing details</h2>
          </div>
          <div className="mt-block">
            <CheckoutForm carId={car.id} defaultName={user.name} />
          </div>
        </section>

        <div className="lg:col-span-1">
          <OrderSummary car={car} quote={quoteFor(car.price_cents)} />
        </div>
      </div>
    </Container>
  );
}
