import { BookingSummary } from "@/components/checkout/BookingSummary";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNavbar } from "@/components/layout/SiteNavbar";

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4EF]">
      <SiteNavbar />
      <main className="flex-1">
        <BookingSummary />
      </main>
      <SiteFooter />
    </div>
  );
}
