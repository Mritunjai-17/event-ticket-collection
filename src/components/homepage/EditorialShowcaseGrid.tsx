"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import { formatINR } from "@/data/ticketCategories";
import type { EventItem } from "@/types/event";
import { HOMEPAGE_MEDIA_BY_EVENT_ID } from "./homepageMedia";

interface EditorialShowcaseGridProps {
  leadEvent: EventItem;
  secondaryEvents: EventItem[];
}

export function EditorialShowcaseGrid({
  leadEvent,
  secondaryEvents,
}: EditorialShowcaseGridProps) {
  const leadMedia = HOMEPAGE_MEDIA_BY_EVENT_ID[leadEvent.id];
  const leadPrice = getLowestPriceForEvent(leadEvent.id);
  const leadShow =
    getShowsForEvent(leadEvent.id).find((s) => s.status !== "SOLD_OUT") ??
    getShowsForEvent(leadEvent.id)[0];

  return (
    <section
      aria-labelledby="editorial-spotlight-heading"
      className="site-container py-12 md:py-16 lg:py-24"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#DEDDD7] pb-6 md:mb-10 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium tracking-wider text-[#767671] uppercase">
            Season spotlights
          </p>
          <h2
            id="editorial-spotlight-heading"
            className="font-display text-[30px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[40px]"
          >
            Standout live productions
          </h2>
        </div>
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#191919] transition-colors hover:text-[#E85336]"
        >
          Full season schedule
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Lead Asymmetric Diptych (7 + 5 columns) */}
      <Link
        href={`/events/${leadEvent.slug}`}
        className="group grid grid-cols-1 gap-6 border-b border-[#DEDDD7] pb-10 lg:grid-cols-12 lg:items-center lg:gap-12 lg:pb-12"
      >
        <div className="relative aspect-[16/9] overflow-hidden bg-[#15171D] lg:col-span-7">
          <Image
            src={leadMedia?.src ?? leadEvent.artwork}
            alt={leadMedia?.alt ?? leadEvent.title}
            fill
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div className="flex items-center gap-3 text-[13px] text-[#767671]">
            <span className="font-semibold text-[#E85336]">
              {leadEvent.category}
            </span>
            <span>&middot;</span>
            <span>
              {leadShow?.dayLabel ?? "Upcoming"} &middot; {leadEvent.city}
            </span>
          </div>

          <h3 className="font-display text-[28px] leading-tight font-bold tracking-tight text-[#191919] transition-colors duration-200 group-hover:text-[#E85336] sm:text-[34px]">
            {leadEvent.title}
          </h3>

          <p className="text-[15px] leading-relaxed text-[#767671]">
            {leadEvent.subtitle}. {leadEvent.description}
          </p>

          <div className="flex items-center justify-between border-t border-[#DEDDD7] pt-4 text-[14px]">
            <span className="text-[#767671]">
              {leadEvent.venueName} &middot; From{" "}
              <strong className="font-semibold text-[#191919]">
                {formatINR(leadPrice)}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#191919] transition-colors group-hover:text-[#E85336]">
              Select show
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </Link>

      {/* Secondary 2-Up Editorial Pair (6 + 6 columns, 4:3 photography) */}
      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
        {secondaryEvents.map((event) => {
          const media = HOMEPAGE_MEDIA_BY_EVENT_ID[event.id];
          const price = getLowestPriceForEvent(event.id);
          const show =
            getShowsForEvent(event.id).find((s) => s.status !== "SOLD_OUT") ??
            getShowsForEvent(event.id)[0];

          return (
            <Link
              key={event.id}
              href={`/events/${event.slug}`}
              className="group flex flex-col justify-between border-b border-[#DEDDD7] pb-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336]"
            >
              <div>
                <div className="relative aspect-[4/3] overflow-hidden bg-[#15171D]">
                  <Image
                    src={media?.src ?? event.artwork}
                    alt={media?.alt ?? event.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 46vw"
                    className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-5 flex items-center justify-between text-[13px] text-[#767671]">
                  <span className="font-semibold text-[#E85336]">
                    {event.category}
                  </span>
                  <span>
                    {show?.dayLabel ?? "Upcoming"} &middot; {event.city}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-[24px] leading-snug font-bold tracking-tight text-[#191919] transition-colors group-hover:text-[#E85336]">
                  {event.title}
                </h3>

                <p className="mt-1.5 text-[15px] leading-relaxed text-[#767671]">
                  {event.subtitle}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between pt-3 text-[14px]">
                <span className="text-[#767671]">
                  {event.venueName} &middot; From{" "}
                  <strong className="font-semibold text-[#191919]">
                    {formatINR(price)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#191919] transition-colors group-hover:text-[#E85336]">
                  Explore
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
