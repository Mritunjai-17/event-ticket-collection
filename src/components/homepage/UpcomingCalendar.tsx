"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import { formatINR } from "@/data/ticketCategories";
import type { EventCategory, EventItem } from "@/types/event";
import { HOMEPAGE_MEDIA_BY_EVENT_ID } from "./homepageMedia";

const FILTER_TABS: Array<"All events" | EventCategory> = [
  "All events",
  "Music",
  "Sports",
  "Festivals",
  "Comedy",
  "Live shows",
  "Special events",
];

interface UpcomingCalendarProps {
  events: EventItem[];
  selectedCategory: "All events" | EventCategory;
  onSelectCategory: (tab: "All events" | EventCategory) => void;
}

export function UpcomingCalendar({
  events,
  selectedCategory,
  onSelectCategory,
}: UpcomingCalendarProps) {
  return (
    <section
      id="upcoming-calendar"
      aria-labelledby="upcoming-calendar-heading"
      className="site-container scroll-mt-24 py-12 md:py-16 lg:py-24"
    >
      <div className="flex flex-col justify-between gap-6 border-b border-[#DEDDD7] pb-6 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium tracking-wider text-[#767671] uppercase">
            Live calendar
          </p>
          <h2
            id="upcoming-calendar-heading"
            className="font-display text-[30px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[40px]"
          >
            Upcoming events
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter upcoming events by category"
          className="flex gap-5 overflow-x-auto pb-1 text-[14px]"
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedCategory === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(tab)}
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

      <motion.div
        layout
        className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3"
      >
        <AnimatePresence mode="popLayout">
          {events.map((event) => {
            const media = HOMEPAGE_MEDIA_BY_EVENT_ID[event.id];
            const lowestPrice = getLowestPriceForEvent(event.id);
            const shows = getShowsForEvent(event.id);
            const firstOpenShow =
              shows.find((s) => s.status !== "SOLD_OUT") ?? shows[0];

            return (
              <motion.div
                key={event.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
              >
                <Link
                  href={`/events/${event.slug}`}
                  className="group flex h-full flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336]"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#15171D]">
                      <Image
                        src={media?.src ?? event.artwork}
                        alt={media?.alt ?? event.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 46vw, 30vw"
                        className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                      />
                    </div>

                    <div className="pt-4">
                      <div className="flex items-center justify-between gap-2 text-[13px] text-[#767671]">
                        <span className="font-semibold text-[#E85336]">
                          {event.category}
                        </span>
                        <span>
                          {firstOpenShow?.dayLabel ?? "Upcoming"} &middot;{" "}
                          {event.city}
                        </span>
                      </div>

                      <h3 className="mt-1.5 font-display text-[22px] leading-snug font-bold tracking-tight text-[#191919] transition-colors group-hover:text-[#E85336]">
                        {event.title}
                      </h3>

                      <p className="mt-1 text-[14px] text-[#767671]">
                        {event.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#DEDDD7] pt-3.5 text-[14px]">
                    <span className="text-[#767671]">
                      {event.venueName} &middot; From{" "}
                      <strong className="font-semibold text-[#191919]">
                        {formatINR(lowestPrice)}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#191919] transition-colors group-hover:text-[#E85336]">
                      Select show
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      <div className="mt-12 flex justify-end border-t border-[#DEDDD7] pt-6">
        <Link
          href="/events"
          className="group inline-flex h-11 items-center gap-2 text-[14px] font-semibold text-[#191919] transition-colors hover:text-[#E85336]"
        >
          View all events
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
