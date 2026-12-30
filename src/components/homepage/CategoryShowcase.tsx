"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { EVENTS } from "@/data/events";
import type { LiveEventWithSummary } from "@/lib/backendClient";
import type { EventCategory } from "@/types/event";
import { HOMEPAGE_CATEGORIES } from "./homepageMedia";

interface CategoryShowcaseProps {
  events?: LiveEventWithSummary[];
  activeCategory: "All events" | EventCategory;
  onSelectCategory: (category: EventCategory) => void;
}

export function CategoryShowcase({
  events = EVENTS,
  activeCategory,
  onSelectCategory,
}: CategoryShowcaseProps) {
  return (
    <section
      aria-labelledby="browse-categories-heading"
      className="border-b border-[#DEDDD7] bg-[#F5F4EF] py-12 md:py-16 lg:py-24"
    >
      <div className="site-container">
        <div className="flex flex-col justify-between gap-4 border-b border-[#DEDDD7] pb-6 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium tracking-wider text-[#767671] uppercase">
              Curated disciplines
            </p>
            <h2
              id="browse-categories-heading"
              className="font-display text-[28px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[36px]"
            >
              Browse by live experience
            </h2>
          </div>
          <p className="max-w-[40ch] text-[15px] text-[#767671]">
            Select any category to jump directly to its upcoming dates and
            venues.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-5">
          {HOMEPAGE_CATEGORIES.map((item) => {
            const count = events.filter(
              (e) => e.category === item.category
            ).length;
            const isSelected = activeCategory === item.category;

            return (
              <button
                key={item.category}
                type="button"
                onClick={() => onSelectCategory(item.category)}
                className={`group flex flex-col text-left transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336] ${
                  isSelected ? "opacity-100" : "opacity-95 hover:opacity-100"
                }`}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#15171D]">
                  <Image
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    fill
                    sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 15vw"
                    className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.05]"
                  />
                  <div
                    className={`absolute inset-0 transition-colors duration-300 ${
                      isSelected
                        ? "bg-[#E85336]/20 ring-2 ring-[#E85336] ring-inset"
                        : "bg-gradient-to-t from-[#0E1015]/80 via-transparent to-transparent group-hover:from-[#0E1015]/65"
                    }`}
                  />
                  <span className="absolute bottom-3 left-3 text-[12px] font-medium text-[#F5F4EF]/90">
                    {count} {count === 1 ? "event" : "events"}
                  </span>
                </div>

                <div className="flex items-center justify-between border-b border-[#DEDDD7] pt-3 pb-2.5">
                  <span
                    className={`font-display text-[17px] font-bold transition-colors ${
                      isSelected
                        ? "text-[#E85336]"
                        : "text-[#191919] group-hover:text-[#E85336]"
                    }`}
                  >
                    {item.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#767671] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#E85336]" />
                </div>

                <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-[#767671]">
                  {item.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
