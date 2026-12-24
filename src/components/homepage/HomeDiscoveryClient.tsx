"use client";

import { useMemo, useState } from "react";
import { EVENTS, getEventById } from "@/data/events";
import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import type { EventCategory } from "@/types/event";
import { CategoryShowcase } from "./CategoryShowcase";
import { CinematicHero, type HeroSlideData } from "./CinematicHero";
import { EditorialShowcaseGrid } from "./EditorialShowcaseGrid";
import { HERO_FEATURED_IDS } from "./homepageMedia";
import { HorizontalEventRail } from "./HorizontalEventRail";
import { SignatureEditorialBand } from "./SignatureEditorialBand";
import { SpatialBookingPromo } from "./SpatialBookingPromo";
import { UpcomingCalendar } from "./UpcomingCalendar";

export function HomeDiscoveryClient() {
  const [selectedCategory, setSelectedCategory] = useState<
    "All events" | EventCategory
  >("All events");

  const heroSlides = useMemo<HeroSlideData[]>(() => {
    return HERO_FEATURED_IDS.map((id) => getEventById(id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .map((event) => {
        const shows = getShowsForEvent(event.id);
        const openShow =
          shows.find((s) => s.status !== "SOLD_OUT") ?? shows[0];
        return {
          event,
          startingPrice: getLowestPriceForEvent(event.id),
          dateLabel: `${openShow?.dayLabel ?? "Upcoming"} · ${openShow?.startTime ?? "19:30 IST"}`,
        };
      });
  }, []);

  const featuredEvent = EVENTS.find((e) => e.featured) ?? EVENTS[0];
  const solarisEvent = getEventById("evt-solaris") ?? EVENTS[2] ?? EVENTS[0];
  const secondaryPair = useMemo(
    () =>
      [getEventById("evt-kiran"), getEventById("evt-pulse")].filter(
        (e): e is NonNullable<typeof e> => Boolean(e)
      ),
    []
  );
  const stadiumBandEvent = getEventById("evt-apex") ?? EVENTS[1] ?? EVENTS[0];
  const stadiumBandShow =
    getShowsForEvent(stadiumBandEvent.id).find(
      (s) => s.status !== "SOLD_OUT"
    ) ?? getShowsForEvent(stadiumBandEvent.id)[0];

  const filteredEvents = useMemo(() => {
    if (selectedCategory === "All events") return EVENTS;
    return EVENTS.filter((e) => e.category === selectedCategory);
  }, [selectedCategory]);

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
        activeCategory={selectedCategory}
        onSelectCategory={handleCategorySelect}
      />

      <EditorialShowcaseGrid
        leadEvent={solarisEvent}
        secondaryEvents={secondaryPair}
      />

      <HorizontalEventRail events={EVENTS} />

      <UpcomingCalendar
        events={filteredEvents}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <SignatureEditorialBand
        event={stadiumBandEvent}
        startingPrice={getLowestPriceForEvent(stadiumBandEvent.id)}
        dateLabel={`${stadiumBandShow?.dayLabel ?? "Sat, 08 May 2027"} · ${stadiumBandShow?.startTime ?? "19:45 IST"}`}
      />

      <SpatialBookingPromo featuredEvent={featuredEvent} />
    </div>
  );
}
