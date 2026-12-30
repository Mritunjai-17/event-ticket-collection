import { Suspense } from "react";
import { EventsDirectory } from "@/components/events/EventsDirectory";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { EVENTS } from "@/data/events";
import { fetchLiveEvents } from "@/lib/backendClient";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const liveEvents = await fetchLiveEvents();

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4EF]">
      <SiteNavbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-[14px] text-[#767671]">
              Loading events...
            </div>
          }
        >
          <EventsDirectory initialEvents={liveEvents ?? EVENTS} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
