"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { EVENTS } from "@/data/events";
import {
  fetchLiveEvents,
  type LiveEventWithSummary,
} from "@/lib/backendClient";
import type { EventCategory } from "@/types/event";
import { EventCard } from "./EventCard";

const CATEGORIES: Array<"All events" | EventCategory> = [
  "All events",
  "Music",
  "Sports",
  "Comedy",
  "Festivals",
  "Live shows",
  "Special events",
];

const CITIES = [
  "All Cities",
  "Bengaluru",
  "Mumbai",
  "Goa",
  "New Delhi",
  "Hyderabad",
  "Pune",
];

interface EventsDirectoryProps {
  initialEvents?: LiveEventWithSummary[];
}

export function EventsDirectory({ initialEvents }: EventsDirectoryProps) {
  const searchParams = useSearchParams();
  const initialCat =
    (searchParams.get("category") as "All events" | EventCategory | null) ??
    "All events";
  const initialCity = searchParams.get("city") ?? "All Cities";
  const initialQuery = searchParams.get("q") ?? "";

  const [baseEvents] = useState<LiveEventWithSummary[]>(
    initialEvents && initialEvents.length > 0 ? initialEvents : EVENTS
  );
  const [liveEvents, setLiveEvents] = useState<LiveEventWithSummary[] | null>(
    null
  );
  const [category, setCategory] = useState<"All events" | EventCategory>(
    CATEGORIES.includes(initialCat) ? initialCat : "All events"
  );
  const [city, setCity] = useState(
    CITIES.includes(initialCity) ? initialCity : "All Cities"
  );
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    const paramCat = searchParams.get("category") as EventCategory | null;
    if (paramCat && CATEGORIES.includes(paramCat)) setCategory(paramCat);
    const paramCity = searchParams.get("city");
    if (paramCity && CITIES.includes(paramCity)) setCity(paramCity);
    const paramQ = searchParams.get("q");
    if (paramQ !== null) setQuery(paramQ);
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(
      () => {
        fetchLiveEvents({ category, city, query }).then((res) => {
          if (!cancelled && res) {
            setLiveEvents(res);
          }
        });
      },
      query.trim() ? 180 : 0
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [category, city, query]);

  const filtered = useMemo(() => {
    const source = liveEvents ?? baseEvents;
    const q = query.trim().toLowerCase();
    return source.filter((evt) => {
      if (category !== "All events" && evt.category !== category) return false;
      if (city !== "All Cities" && evt.city !== city) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.venueName.toLowerCase().includes(q) ||
        evt.city.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q)
      );
    });
  }, [liveEvents, baseEvents, category, city, query]);

  return (
    <div className="site-container py-12 md:py-16 lg:py-20">
      <div className="border-b border-[#DEDDD7] pb-8">
        <p className="text-[14px] font-medium text-[#767671]">
          Eventra directory
        </p>
        <h1 className="mt-1 font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-tight font-bold tracking-tight text-[#191919]">
          All live events
        </h1>

        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter events by category"
            className="flex gap-6 overflow-x-auto pb-1 text-[14px]"
          >
            {CATEGORIES.map((tab) => {
              const active = category === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab)}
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

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-label="Filter by city"
              className="h-11 border-b border-[#DEDDD7] bg-transparent pr-4 text-[14px] font-medium text-[#191919] focus:border-[#E85336] focus:outline-none"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#767671]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, venue, city..."
                className="h-11 w-full border-b border-[#DEDDD7] bg-transparent pr-8 pl-6 text-[14px] text-[#191919] placeholder:text-[#767671] focus:border-[#E85336] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-0 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#767671] hover:text-[#191919]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12 border-b border-[#DEDDD7] py-16 text-center">
          <p className="text-[16px] text-[#767671]">
            No events match your current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("All events");
              setCity("All Cities");
              setQuery("");
            }}
            className="mt-5 inline-flex h-11 items-center rounded-[4px] bg-[#E85336] px-6 text-[14px] font-semibold text-white hover:bg-[#d3462b]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      )}
    </div>
  );
}
