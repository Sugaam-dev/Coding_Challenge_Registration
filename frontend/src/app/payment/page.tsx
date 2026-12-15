import type { Metadata } from "next";
import { PaymentPageClient } from "./PaymentPageClient";
import { getServerCurrentEvent } from "@/services/eventService";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Registration Fees & Online Payment | PMRG Solutions",
  description:
    "Official INR registration fee schedule, 18% GST breakdown, Cashfree checkout flow, and billing/refund policy for the All-India Innovation Code Challenge.",
};

export default async function PaymentPage() {
  const initialData = await getServerCurrentEvent();
  return <PaymentPageClient initialData={initialData} />;
}
