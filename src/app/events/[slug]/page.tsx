import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { EventDetailsExperience } from "@/components/show-selection/EventDetailsExperience";
import { getEventBySlug } from "@/data/events";
import { getShowsForEvent } from "@/data/shows";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const event = getEventBySlug(slug);
  if (!event) {
    notFound();
  }

  const shows = getShowsForEvent(event.id);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4EF]">
      <SiteNavbar />
      <main className="flex-1">
        <EventDetailsExperience event={event} shows={shows} />
      </main>
      <SiteFooter />
    </div>
  );
}
