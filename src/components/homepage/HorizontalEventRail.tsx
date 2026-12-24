"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import { formatINR } from "@/data/ticketCategories";
import type { EventItem } from "@/types/event";
import { HOMEPAGE_MEDIA_BY_EVENT_ID } from "./homepageMedia";

interface HorizontalEventRailProps {
  events: EventItem[];
}

export function HorizontalEventRail({ events }: HorizontalEventRailProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const syncScrollMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const ratio = el.scrollLeft / maxScroll;
    setProgress(Math.min(1, Math.max(0, ratio)));
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < maxScroll - 8);
  }, []);

  useEffect(() => {
    syncScrollMetrics();
    window.addEventListener("resize", syncScrollMetrics);
    return () => window.removeEventListener("resize", syncScrollMetrics);
  }, [syncScrollMetrics]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || e.pointerType === "touch") return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || !dragStateRef.current.isDown) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    el.scrollLeft = dragStateRef.current.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 80);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByStep(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByStep(-1);
    }
  };

  return (
    <section
      aria-labelledby="horizontal-gallery-heading"
      className="border-y border-[#DEDDD7] bg-[#FFFFFF] py-12 md:py-16 lg:py-24"
    >
      <div className="site-container">
        <div className="flex flex-col justify-between gap-4 pb-6 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium tracking-wider text-[#767671] uppercase">
              On sale across India
            </p>
            <h2
              id="horizontal-gallery-heading"
              className="font-display text-[30px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[38px]"
            >
              Touring highlights &amp; residencies
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden text-[13px] text-[#767671] sm:inline">
              Drag or swipe to explore
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByStep(-1)}
                disabled={!canPrev}
                aria-label="Previous events"
                className="inline-flex h-10 w-10 items-center justify-center border border-[#DEDDD7] text-[#191919] transition-colors hover:border-[#191919] disabled:opacity-35"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByStep(1)}
                disabled={!canNext}
                aria-label="Next events"
                className="inline-flex h-10 w-10 items-center justify-center border border-[#DEDDD7] text-[#191919] transition-colors hover:border-[#191919] disabled:opacity-35"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        tabIndex={0}
        role="region"
        aria-label="Scrollable event highlights gallery"
        onScroll={syncScrollMetrics}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`site-container flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 select-none [scrollbar-width:none] focus:outline-none [&::-webkit-scrollbar]:hidden ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {events.map((event) => {
          const media = HOMEPAGE_MEDIA_BY_EVENT_ID[event.id];
          const price = getLowestPriceForEvent(event.id);
          const show =
            getShowsForEvent(event.id).find((s) => s.status !== "SOLD_OUT") ??
            getShowsForEvent(event.id)[0];

          return (
            <Link
              key={event.id}
              href={`/events/${event.slug}`}
              draggable={false}
              onClick={(e) => {
                if (dragStateRef.current.moved) {
                  e.preventDefault();
                }
              }}
              className="group flex w-[80vw] shrink-0 snap-start flex-col sm:w-[46vw] lg:w-[34vw] xl:w-[30vw]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#15171D]">
                <Image
                  src={media?.src ?? event.artwork}
                  alt={media?.alt ?? event.title}
                  fill
                  loading="eager"
                  draggable={false}
                  sizes="(max-width: 640px) 80vw, (max-width: 1024px) 46vw, 32vw"
                  className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>

              <div className="mt-4 flex items-center justify-between text-[13px] text-[#767671]">
                <span className="font-semibold text-[#E85336]">
                  {event.category}
                </span>
                <span>
                  {show?.dayLabel ?? "Upcoming"} &middot; {event.city}
                </span>
              </div>

              <h3 className="mt-1.5 font-display text-[21px] leading-snug font-bold tracking-tight text-[#191919] transition-colors group-hover:text-[#E85336]">
                {event.title}
              </h3>

              <div className="mt-3 flex items-center justify-between border-t border-[#DEDDD7] pt-3 text-[13px]">
                <span className="text-[#767671]">
                  {event.venueName} &middot;{" "}
                  <strong className="font-semibold text-[#191919]">
                    {formatINR(price)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#191919] transition-colors group-hover:text-[#E85336]">
                  Book
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Editorial Scroll Progress Bar */}
      <div className="site-container mt-6">
        <div className="h-[2px] w-full bg-[#DEDDD7]">
          <div
            className="h-full bg-[#191919] transition-all duration-150"
            style={{
              width: `${Math.max(18, Math.round(progress * 100))}%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}
