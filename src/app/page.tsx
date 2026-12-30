import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { HomeDiscoveryClient } from "@/components/homepage/HomeDiscoveryClient";
import { EVENTS } from "@/data/events";
import { fetchLiveEvents } from "@/lib/backendClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const liveEvents = await fetchLiveEvents();

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4EF]">
      <SiteNavbar />
      <main className="flex-1">
        <HomeDiscoveryClient initialEvents={liveEvents ?? EVENTS} />
      </main>
      <SiteFooter />
    </div>
  );
}
