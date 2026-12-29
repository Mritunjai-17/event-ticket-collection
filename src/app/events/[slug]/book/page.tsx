import { notFound } from "next/navigation";
import { ScrollExperience } from "@/components/experience/ScrollExperience";
import { getEventBySlug } from "@/data/events";
import { getShowById, getShowsForEvent } from "@/data/shows";
import { VENUE_CONFIGS } from "@/data/venues";
import { fetchLiveEventWithShows } from "@/lib/backendClient";

export const dynamic = "force-dynamic";

interface BookEventPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ show?: string }>;
}

export default async function BookEventPage({
  params,
  searchParams,
}: BookEventPageProps) {
  const { slug } = await params;
  const { show: showId } = await searchParams;

  const live = await fetchLiveEventWithShows(slug);
  const event = live?.event ?? getEventBySlug(slug);
  if (!event) {
    notFound();
  }

  const eventShows =
    live?.shows && live.shows.length > 0
      ? live.shows
      : getShowsForEvent(event.id);

  const requestedShow = showId
    ? eventShows.find((s) => s.id === showId) ?? getShowById(showId)
    : undefined;
  const activeShow =
    requestedShow &&
    requestedShow.eventId === event.id &&
    requestedShow.status !== "SOLD_OUT"
      ? requestedShow
      : eventShows.find((s) => s.status !== "SOLD_OUT") ?? eventShows[0];

  if (!activeShow) {
    notFound();
  }

  const venue = live?.venue ?? VENUE_CONFIGS[activeShow.venueConfigId];
  if (!venue) {
    notFound();
  }

  return <ScrollExperience event={event} show={activeShow} venue={venue} />;
}
