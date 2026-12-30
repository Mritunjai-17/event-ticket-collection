"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import {
  formatINR,
  resolveShowTicketCategories,
} from "@/data/ticketCategories";
import { VENUE_CONFIGS } from "@/data/venues";
import { useBookingStore } from "@/store/bookingStore";
import type { EventItem } from "@/types/event";
import type { ShowItem } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";

interface EventDetailsExperienceProps {
  event: EventItem;
  shows: ShowItem[];
  venue?: VenueConfiguration | null;
}

export function EventDetailsExperience({
  event,
  shows,
  venue = null,
}: EventDetailsExperienceProps) {
  const router = useRouter();
  const selectEventAndShow = useBookingStore((s) => s.selectEventAndShow);

  const uniqueDates = useMemo(() => {
    const map = new Map<
      string,
      {
        date: string;
        dayShort: string;
        dayNum: string;
        month: string;
        hasOpen: boolean;
      }
    >();
    for (const show of shows) {
      const d = new Date(`${show.date}T00:00:00`);
      const dayShort = d.toLocaleDateString("en-US", { weekday: "short" });
      const dayNum = d.toLocaleDateString("en-US", { day: "2-digit" });
      const month = d.toLocaleDateString("en-US", { month: "short" });
      const existing = map.get(show.date);
      const isOpen = show.status !== "SOLD_OUT";
      if (!existing) {
        map.set(show.date, {
          date: show.date,
          dayShort,
          dayNum,
          month,
          hasOpen: isOpen,
        });
      } else if (isOpen) {
        existing.hasOpen = true;
      }
    }
    return Array.from(map.values());
  }, [shows]);

  const initialAvailableShow =
    shows.find((s) => s.status !== "SOLD_OUT") ?? shows[0];

  const [selectedDate, setSelectedDate] = useState<string>(
    initialAvailableShow?.date ?? ""
  );
  const [selectedShowId, setSelectedShowId] = useState<string | null>(
    initialAvailableShow && initialAvailableShow.status !== "SOLD_OUT"
      ? initialAvailableShow.id
      : null
  );

  const showsOnSelectedDate = useMemo(
    () => shows.filter((s) => s.date === selectedDate),
    [shows, selectedDate]
  );

  const activeShow = shows.find((s) => s.id === selectedShowId) ?? null;
  const targetVenueId = activeShow?.venueConfigId ?? event.venueId;
  const venueConfig =
    venue && venue.id === targetVenueId ? venue : VENUE_CONFIGS[targetVenueId];

  const startingPrice = useMemo(() => {
    const refShow = activeShow ?? initialAvailableShow;
    if (!refShow) return 1500;
    return Math.min(...refShow.ticketCategories.map((c) => c.price));
  }, [activeShow, initialAvailableShow]);

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    const openOnDate = shows.find(
      (s) => s.date === date && s.status !== "SOLD_OUT"
    );
    setSelectedShowId(openOnDate?.id ?? null);
  };

  const handleExploreVenue = () => {
    if (!activeShow || activeShow.status === "SOLD_OUT") return;
    selectEventAndShow(event.id, activeShow.id, event);
    router.push(`/events/${event.slug}/book?show=${activeShow.id}`);
  };

  return (
    <div className="bg-[#F5F4EF] pb-24 text-[#191919] sm:pb-16">
      <div className="border-b border-[#DEDDD7] bg-[#FFFFFF]">
        <div className="site-container py-8 md:py-12 lg:py-16">
          <Link
            href="/events"
            className="inline-flex h-10 items-center gap-2 text-[14px] font-medium text-[#767671] transition-colors hover:text-[#191919]"
          >
            <ArrowLeft className="h-4 w-4" />
            All events
          </Link>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="overflow-hidden bg-[#15171D] lg:col-span-6">
              <img
                src={event.artwork}
                alt={`${event.title} at ${event.venueName}`}
                className="aspect-[16/10] w-full object-cover object-center"
              />
            </div>

            <div className="space-y-5 lg:col-span-6">
              <div className="flex items-center gap-3 text-[14px] font-medium">
                <span className="text-[#E85336]">{event.category}</span>
                <span className="text-[#DEDDD7]">/</span>
                <span className="text-[#767671]">{event.organizer}</span>
              </div>

              <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.25rem)] leading-[1.06] font-bold tracking-tight text-[#191919]">
                {event.title}
              </h1>

              <p className="max-w-[54ch] text-[16px] leading-relaxed text-[#767671]">
                {event.description}
              </p>

              <div className="grid grid-cols-2 gap-6 border-t border-[#DEDDD7] pt-5 text-[14px] sm:grid-cols-3">
                <div>
                  <span className="block text-[13px] text-[#767671]">Venue</span>
                  <span className="font-semibold text-[#191919]">
                    {event.venueName}, {event.city}
                  </span>
                </div>
                <div>
                  <span className="block text-[13px] text-[#767671]">
                    Duration
                  </span>
                  <span className="font-semibold text-[#191919]">
                    {event.duration}
                  </span>
                </div>
                <div>
                  <span className="block text-[13px] text-[#767671]">
                    Starting from
                  </span>
                  <span className="font-semibold text-[#E85336]">
                    {formatINR(startingPrice)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="site-container py-12 md:py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-7">
            <section className="space-y-4">
              <h2 className="font-display text-[24px] font-bold text-[#191919]">
                Select date
              </h2>

              <div className="flex flex-wrap gap-3">
                {uniqueDates.map((d) => {
                  const active = d.date === selectedDate;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => handleDateChange(d.date)}
                      className={`flex min-h-[76px] w-[104px] flex-col justify-between rounded-[4px] border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85336] ${
                        active
                          ? "border-[#191919] bg-[#191919] text-white"
                          : "border-[#DEDDD7] bg-[#FFFFFF] text-[#191919] hover:border-[#191919]"
                      }`}
                    >
                      <span
                        className={`text-[12px] font-medium ${
                          active ? "text-[#E85336]" : "text-[#767671]"
                        }`}
                      >
                        {d.dayShort}
                      </span>
                      <span className="font-display text-[22px] leading-none font-bold">
                        {d.dayNum}
                      </span>
                      <span
                        className={`text-[12px] ${
                          active ? "text-white/80" : "text-[#767671]"
                        }`}
                      >
                        {d.month} &middot; {d.hasOpen ? "Open" : "Sold out"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-[24px] font-bold text-[#191919]">
                Select show timing
              </h2>

              <div className="divide-y divide-[#DEDDD7] border-y border-[#DEDDD7]">
                {showsOnSelectedDate.map((show) => {
                  const isSoldOut = show.status === "SOLD_OUT";
                  const isSelected = show.id === selectedShowId;
                  const minShowPrice = Math.min(
                    ...show.ticketCategories.map((c) => c.price)
                  );

                  return (
                    <button
                      key={show.id}
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => setSelectedShowId(show.id)}
                      className={`flex min-h-[72px] w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors ${
                        isSoldOut
                          ? "cursor-not-allowed opacity-45"
                          : isSelected
                            ? "bg-[#FFFFFF]"
                            : "hover:bg-[#FFFFFF]/65"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-[#E85336] bg-[#E85336] text-white"
                              : "border-[#DEDDD7]"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                        <div>
                          <p className="font-display text-[18px] font-bold text-[#191919]">
                            {show.name
                              ? `${show.name} · ${show.startTime}`
                              : show.startTime}
                          </p>
                          <p className="text-[13px] text-[#767671]">
                            Ends {show.endTime} &middot; {event.duration}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-[14px] font-semibold text-[#191919] tabular-nums">
                          {isSoldOut
                            ? "Sold out"
                            : `From ${formatINR(minShowPrice)}`}
                        </p>
                        <p
                          className={`text-[12px] font-medium ${
                            isSoldOut
                              ? "text-[#767671]"
                              : show.status === "LIMITED"
                                ? "text-[#E85336]"
                                : "text-[#767671]"
                          }`}
                        >
                          {isSoldOut
                            ? "Unavailable"
                            : show.status === "LIMITED"
                              ? "Limited availability"
                              : "Available"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3 border-t border-[#DEDDD7] pt-6 text-[14px] text-[#767671]">
              <p className="font-semibold text-[#191919]">
                Venue &amp; entry guidelines ({event.ageRestriction})
              </p>
              <ul className="space-y-1.5">
                {event.guidelines.map((g) => (
                  <li key={g}>&bull; {g}</li>
                ))}
              </ul>
            </section>
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-6 border-t border-[#DEDDD7] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
              <div>
                <p className="text-[13px] font-medium text-[#767671]">
                  3D venue configuration
                </p>
                <h3 className="mt-1 font-display text-[24px] font-bold text-[#191919]">
                  {venueConfig?.name ?? event.venueName}
                </h3>
                <p className="mt-1 text-[14px] text-[#767671]">
                  {event.city} &middot;{" "}
                  {venueConfig?.venueType.replace("_", " ")} layout (
                  {venueConfig?.seatingSections.length ?? 0} sections)
                </p>
              </div>

              <div className="divide-y divide-[#DEDDD7] border-y border-[#DEDDD7]">
                {resolveShowTicketCategories(
                  (activeShow ?? initialAvailableShow)?.ticketCategories
                ).map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between py-3.5 text-[14px]"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-[#191919]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.label}
                    </span>
                    <span className="font-semibold text-[#191919] tabular-nums">
                      {formatINR(cat.price)}
                    </span>
                  </div>
                ))}
              </div>

              {!activeShow && (
                <p className="text-[13px] text-[#E85336]">
                  Please select an available show timing to explore the 3D
                  venue.
                </p>
              )}

              <button
                type="button"
                disabled={!activeShow || activeShow.status === "SOLD_OUT"}
                onClick={handleExploreVenue}
                className="hidden h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-[#E85336] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b] disabled:cursor-not-allowed disabled:opacity-40 lg:flex"
              >
                Explore Venue &amp; Select Seats
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DEDDD7] bg-[#FFFFFF] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12px] text-[#767671]">
              {activeShow ? activeShow.startTime : "Select show"}
            </p>
            <p className="text-[15px] font-bold text-[#191919]">
              From {formatINR(startingPrice)}
            </p>
          </div>
          <button
            type="button"
            disabled={!activeShow || activeShow.status === "SOLD_OUT"}
            onClick={handleExploreVenue}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#E85336] px-5 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            Explore Venue &amp; Select Seats
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
