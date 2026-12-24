"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { EventCard } from "@/components/events/EventCard";
import { EVENTS } from "@/data/events";
import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import type { EventCategory } from "@/types/event";
import { EditorialHero } from "./EditorialHero";

const FILTER_TABS: Array<"All events" | EventCategory> = [
  "All events",
  "Music",
  "Sports",
  "Comedy",
  "Festivals",
  "Live shows",
];

export function HomeDiscoveryClient() {
  const [selectedCategory, setSelectedCategory] = useState<
    "All events" | EventCategory
  >("All events");

  const featuredEvent = EVENTS.find((e) => e.featured) ?? EVENTS[0];
  const featuredPrice = getLowestPriceForEvent(featuredEvent.id);
  const featuredShow = getShowsForEvent(featuredEvent.id)[0];

  const filteredEvents = useMemo(() => {
    if (selectedCategory === "All events") return EVENTS;
    return EVENTS.filter((e) => e.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="bg-[#F5F4EF] text-[#191919]">
      <EditorialHero
        event={featuredEvent}
        startingPrice={featuredPrice}
        nextDateLabel={`${featuredShow?.dayLabel ?? "Sat, 24 Apr 2027"} · ${featuredShow?.startTime ?? "20:00 IST"}`}
      />

      {/* Curated Events Section */}
      <section className="site-container py-12 md:py-16 lg:py-24">
        <div className="flex flex-col justify-between gap-6 border-b border-[#DEDDD7] pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="text-[14px] font-medium text-[#767671]">
              Curated calendar
            </p>
            <h2 className="font-display text-[32px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[40px]">
              Upcoming events
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Event categories"
            className="flex gap-6 overflow-x-auto pb-1 text-[14px]"
          >
            {FILTER_TABS.map((tab) => {
              const active = selectedCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(tab)}
                  className={`min-h-[40px] shrink-0 border-b-2 pb-1.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336] ${
                    active
                      ? "border-[#E85336] text-[#191919]"
                      : "border-transparent text-[#767671] hover:text-[#191919]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event, idx) => (
            <EventCard
              key={event.id}
              event={event}
              leadFeature={idx === 0 && filteredEvents.length >= 4}
            />
          ))}
        </div>

        <div className="mt-12 flex justify-end border-t border-[#DEDDD7] pt-6">
          <Link
            href="/events"
            className="inline-flex h-11 items-center gap-2 text-[14px] font-semibold text-[#191919] transition-colors hover:text-[#E85336]"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Featured Spatial Seat Selection Section */}
      <section className="border-t border-[#DEDDD7] bg-[#FFFFFF] py-12 md:py-16 lg:py-24">
        <div className="site-container grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-[14px] font-medium text-[#E85336]">
              Spatial ticketing
            </p>
            <h2 className="font-display text-[32px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[40px]">
              Explore the venue before you pick your seat.
            </h2>
            <p className="max-w-[46ch] text-[16px] leading-relaxed text-[#767671]">
              Select any show to enter its 3D arena—scroll continuously from the
              architectural exterior into a color-coded seating matrix, focus
              individual sections, and reserve multiple seats together.
            </p>
            <div className="pt-2">
              <Link
                href={`/events/${featuredEvent.slug}`}
                className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-[#191919] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#E85336]"
              >
                Experience 3D Booking
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 border-t border-[#DEDDD7] pt-8 sm:grid-cols-3 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
            {[
              {
                num: "01",
                title: "Stadium reveal",
                body: "Inspect the venue architecture and floor or stage configuration in 3D.",
              },
              {
                num: "02",
                title: "Cutaway matrix",
                body: "Scroll to lift away outer walls and reveal every seating tier cleanly.",
              },
              {
                num: "03",
                title: "Section & seat selection",
                body: "Zoom into sections, select 1 to 6 seats, or find consecutive seats together.",
              },
            ].map((item) => (
              <div key={item.num} className="space-y-2">
                <span className="font-mono text-[13px] font-semibold text-[#E85336]">
                  {item.num}
                </span>
                <h3 className="font-display text-[18px] font-bold text-[#191919]">
                  {item.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-[#767671]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
