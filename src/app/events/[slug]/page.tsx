import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { EventDetailsExperience } from "@/components/show-selection/EventDetailsExperience";
import { getEventBySlug } from "@/data/events";
import { getShowsForEvent } from "@/data/shows";
import { fetchLiveEventWithShows } from "@/lib/backendClient";

export const dynamic = "force-dynamic";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const live = await fetchLiveEventWithShows(slug);
  const event = live?.event ?? getEventBySlug(slug);
  if (!event) {
    notFound();
  }

  const shows =
    live?.shows && live.shows.length > 0
      ? live.shows
      : getShowsForEvent(event.id);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4EF]">
      <SiteNavbar />
      <main className="flex-1">
        <EventDetailsExperience
          event={event}
          shows={shows}
          venue={live?.venue ?? null}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
