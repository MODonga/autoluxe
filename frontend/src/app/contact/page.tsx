import type { Metadata } from "next";
import { InquiryForm } from "@/components/InquiryForm";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Contact us</h1>
      <p className="mb-8 mt-2 text-muted">Questions about a car, financing or delivery? We reply within one business day.</p>
      <InquiryForm />
    </div>
  );
}
