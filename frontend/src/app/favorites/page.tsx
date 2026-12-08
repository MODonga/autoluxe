import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api, currentUser } from "@/lib/session";
import type { Car, Paginated } from "@/lib/types";
import { ListingCard } from "@/components/cars/ListingCard";
import { ButtonLink, Container, EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Saved cars" };

export default async function Favorites() {
  if (!(await currentUser())) redirect("/login?next=/favorites");
  const { data } = await api<Paginated<Car>>("/favorites");
  return (
    <Container className="py-section">
      <div className="border-b border-line-strong pb-block">
        <h1 className="font-serif text-display-2">Saved cars</h1>
      </div>
      {data.length === 0 ? (
        <div className="mt-block">
          <EmptyState
            className="mx-auto"
            title="Nothing saved yet."
            copy="Tap the heart on any car."
            action={<ButtonLink href="/cars" variant="primary">Browse</ButtonLink>}
          />
        </div>
      ) : (
        <div className="mt-block grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {data.map((c) => <ListingCard key={c.id} car={c} headingLevel={2} />)}
        </div>
      )}
    </Container>
  );
}
