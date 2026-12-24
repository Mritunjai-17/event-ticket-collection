import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import { formatINR } from "@/data/ticketCategories";
import type { EventItem } from "@/types/event";

interface EventCardProps {
  event: EventItem;
  leadFeature?: boolean;
}

export function EventCard({ event, leadFeature = false }: EventCardProps) {
  const lowestPrice = getLowestPriceForEvent(event.id);
  const shows = getShowsForEvent(event.id);
  const firstOpenShow =
    shows.find((s) => s.status !== "SOLD_OUT") ?? shows[0];

  if (leadFeature) {
    return (
      <Link
        href={`/events/${event.slug}`}
        className="group grid grid-cols-1 gap-6 border-b border-[#DEDDD7] pb-10 md:col-span-2 lg:col-span-3 lg:grid-cols-12 lg:items-center lg:gap-10"
      >
        <div className="overflow-hidden bg-[#15171D] lg:col-span-7">
          <img
            src={event.artwork}
            alt={`${event.title} at ${event.venueName}`}
            className="aspect-[16/10] w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.025]"
          />
        </div>

        <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div className="flex items-center gap-3 text-[14px] text-[#767671]">
            <span className="font-medium text-[#E85336]">{event.category}</span>
            <span>&middot;</span>
            <span>
              {firstOpenShow?.dayLabel ?? "Upcoming"} &middot; {event.city}
            </span>
          </div>

          <h3 className="font-display text-[26px] leading-snug font-bold tracking-tight text-[#191919] transition-colors group-hover:text-[#E85336] sm:text-[30px]">
            {event.title}
          </h3>

          <p className="text-[15px] leading-relaxed text-[#767671]">
            {event.subtitle}. {event.description}
          </p>

          <div className="flex items-center justify-between border-t border-[#DEDDD7] pt-4 text-[14px]">
            <span className="text-[#767671]">
              {event.venueName} &middot; From{" "}
              <strong className="font-semibold text-[#191919]">
                {formatINR(lowestPrice)}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#191919] transition-colors group-hover:text-[#E85336]">
              Select show
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex h-full flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336]"
    >
      <div>
        <div className="overflow-hidden bg-[#15171D]">
          <img
            src={event.artwork}
            alt={`${event.title} at ${event.venueName}`}
            className="aspect-[16/10] w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>

        <div className="pt-4">
          <div className="flex items-center justify-between gap-2 text-[13px] text-[#767671]">
            <span className="font-medium text-[#E85336]">{event.category}</span>
            <span>
              {firstOpenShow?.dayLabel ?? "Upcoming"} &middot; {event.city}
            </span>
          </div>

          <h3 className="mt-1.5 font-display text-[22px] leading-snug font-bold tracking-tight text-[#191919] transition-colors group-hover:text-[#E85336]">
            {event.title}
          </h3>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#DEDDD7] pt-3 text-[14px]">
        <span className="text-[#767671]">
          {event.venueName} &middot;{" "}
          <strong className="font-semibold text-[#191919]">
            {formatINR(lowestPrice)}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-[#191919] transition-colors group-hover:text-[#E85336]">
          Select show
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
