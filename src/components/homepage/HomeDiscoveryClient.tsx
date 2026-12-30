"use client";

import { useEffect, useMemo, useState } from "react";
import { EVENTS } from "@/data/events";
import {
  fetchLiveEvents,
  type LiveEventWithSummary,
} from "@/lib/backendClient";
import {
  getEventFirstOpenShow,
  getEventStartingPrice,
} from "@/lib/eventHelpers";
import type { EventCategory } from "@/types/event";
import { CategoryShowcase } from "./CategoryShowcase";
import { CinematicHero, type HeroSlideData } from "./CinematicHero";
import { EditorialShowcaseGrid } from "./EditorialShowcaseGrid";
import { HERO_FEATURED_IDS } from "./homepageMedia";
import { HorizontalEventRail } from "./HorizontalEventRail";
import { SignatureEditorialBand } from "./SignatureEditorialBand";
import { SpatialBookingPromo } from "./SpatialBookingPromo";
import { UpcomingCalendar } from "./UpcomingCalendar";

interface HomeDiscoveryClientProps {
  initialEvents?: LiveEventWithSummary[];
}

export function HomeDiscoveryClient({
  initialEvents,
}: HomeDiscoveryClientProps) {
  const [events, setEvents] = useState<LiveEventWithSummary[]>(
    initialEvents && initialEvents.length > 0 ? initialEvents : EVENTS
  );
  const [selectedCategory, setSelectedCategory] = useState<
    "All events" | EventCategory
  >("All events");

  useEffect(() => {
    let cancelled = false;
    fetchLiveEvents().then((live) => {
      if (!cancelled && live && live.length > 0) {
        setEvents(live);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const heroSlides = useMemo<HeroSlideData[]>(() => {
    const byId = new Map(events.map((e) => [e.id, e]));
    const prioritized = HERO_FEATURED_IDS.map((id) => byId.get(id)).filter(
      (e): e is LiveEventWithSummary => Boolean(e)
    );
    const list = prioritized.length > 0 ? prioritized : events.slice(0, 4);
    return list.map((event) => {
      const openShow = getEventFirstOpenShow(event);
      return {
        event,
        startingPrice: getEventStartingPrice(event),
        dateLabel: `${openShow?.dayLabel ?? "Upcoming"} · ${openShow?.startTime ?? "19:30 IST"}`,
      };
    });
  }, [events]);

  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const featuredEvent = events.find((e) => e.featured) ?? events[0];
  const solarisEvent = byId.get("evt-solaris") ?? events[2] ?? events[0];
  const secondaryPair = useMemo(
    () =>
      [byId.get("evt-kiran"), byId.get("evt-pulse")].filter(
        (e): e is LiveEventWithSummary => Boolean(e)
      ),
    [byId]
  );
  const stadiumBandEvent = byId.get("evt-apex") ?? events[1] ?? events[0];
  const stadiumBandShow = getEventFirstOpenShow(stadiumBandEvent);

  const filteredEvents = useMemo(() => {
    if (selectedCategory === "All events") return events;
    return events.filter((e) => e.category === selectedCategory);
  }, [events, selectedCategory]);

  const handleCategorySelect = (category: EventCategory) => {
    setSelectedCategory(category);
    const target = document.getElementById("upcoming-calendar");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="bg-[#F5F4EF] text-[#191919]">
      <CinematicHero slides={heroSlides} />

      <CategoryShowcase
        events={events}
        activeCategory={selectedCategory}
        onSelectCategory={handleCategorySelect}
      />

      <EditorialShowcaseGrid
        leadEvent={solarisEvent}
        secondaryEvents={secondaryPair}
      />

      <HorizontalEventRail events={events} />

      <UpcomingCalendar
        events={filteredEvents}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <SignatureEditorialBand
        event={stadiumBandEvent}
        startingPrice={getEventStartingPrice(stadiumBandEvent)}
        dateLabel={`${stadiumBandShow?.dayLabel ?? "Sat, 08 May 2027"} · ${stadiumBandShow?.startTime ?? "19:45 IST"}`}
      />

      <SpatialBookingPromo featuredEvent={featuredEvent} />
    </div>
  );
}
