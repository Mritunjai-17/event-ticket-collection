import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { HomeDiscoveryClient } from "@/components/homepage/HomeDiscoveryClient";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4EF]">
      <SiteNavbar />
      <main className="flex-1">
        <HomeDiscoveryClient />
      </main>
      <SiteFooter />
    </div>
  );
}
