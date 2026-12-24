"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { EventItem } from "@/types/event";
import { FEATURED_VENUE_PREVIEWS } from "./homepageMedia";

interface SpatialBookingPromoProps {
  featuredEvent: EventItem;
}

const PREVIEW_STEPS = [
  {
    id: "overview" as const,
    num: "01",
    label: "Exterior Overview",
    summary:
      "Approach the architectural venue shell, live stage, and tier structure before selecting your zone.",
    image: FEATURED_VENUE_PREVIEWS.overview,
  },
  {
    id: "matrix" as const,
    num: "02",
    label: "Interactive Seat Matrix",
    summary:
      "Inspect color-coded seating bowls, filter sections, preview sightlines, and select up to 6 seats together.",
    image: FEATURED_VENUE_PREVIEWS.matrix,
  },
];

export function SpatialBookingPromo({
  featuredEvent,
}: SpatialBookingPromoProps) {
  const [activeMode, setActiveMode] = useState<"overview" | "matrix">(
    "overview"
  );
  const current =
    PREVIEW_STEPS.find((s) => s.id === activeMode) ?? PREVIEW_STEPS[0];

  return (
    <section
      aria-labelledby="spatial-booking-heading"
      className="border-t border-[#DEDDD7] bg-[#FFFFFF] py-12 md:py-16 lg:py-24"
    >
      <div className="site-container grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <p className="text-[13px] font-medium tracking-wider text-[#E85336] uppercase">
              Interactive 3D venue booking
            </p>
            <h2
              id="spatial-booking-heading"
              className="font-display text-[32px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[40px]"
            >
              See your view before booking a ticket.
            </h2>
            <p className="max-w-[46ch] text-[16px] leading-relaxed text-[#767671]">
              Choose an event and showtime to enter its interactive 3D stadium—explore
              sections, preview sightlines from individual seats, and build your
              booking in real time.
            </p>
          </div>

          <div className="divide-y divide-[#DEDDD7] border-y border-[#DEDDD7]">
            {PREVIEW_STEPS.map((step) => {
              const selected = step.id === activeMode;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveMode(step.id)}
                  className="flex w-full items-start gap-4 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85336]"
                >
                  <span
                    className={`mt-0.5 font-mono text-[13px] font-semibold ${
                      selected ? "text-[#E85336]" : "text-[#767671]"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="space-y-1">
                    <p
                      className={`font-display text-[17px] font-bold ${
                        selected ? "text-[#191919]" : "text-[#767671]"
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="text-[14px] leading-relaxed text-[#767671]">
                      {step.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <Link
              href={`/events/${featuredEvent.slug}`}
              className="group inline-flex h-12 items-center gap-2.5 rounded-[4px] bg-[#191919] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#E85336]"
            >
              Choose Date &amp; Explore 3D Stadium
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Approved Static Visual Capture From Real 3D Venue */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E1015]">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0.25 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0"
              >
                <Image
                  src={current.image.src}
                  alt={current.image.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 56vw"
                  className="object-cover object-center"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#767671]">
            <span>{current.label} &mdash; Horizon Dome</span>
            <span>Interactive scroll &amp; seat preview available per show</span>
          </div>
        </div>
      </div>
    </section>
  );
}
