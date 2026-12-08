import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Container } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <Container className="py-section">
      <Suspense><AuthForm mode="login" /></Suspense>
    </Container>
  );
}
