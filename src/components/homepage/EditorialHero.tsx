"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import type { EventItem } from "@/types/event";

interface EditorialHeroProps {
  event: EventItem;
  startingPrice: number;
  nextDateLabel: string;
}

export function EditorialHero({
  event,
  startingPrice,
  nextDateLabel,
}: EditorialHeroProps) {
  return (
    <section className="border-b border-[#DEDDD7] bg-[#F5F4EF]">
      <div className="site-container py-10 md:py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="order-2 space-y-5 lg:order-1 lg:col-span-5"
          >
            <div className="flex items-center gap-2.5 text-[14px] font-medium text-[#767671]">
              <span className="text-[#E85336]">{event.category}</span>
              <span>&middot;</span>
              <span>Featured production</span>
            </div>

            <h1 className="font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-[1.02] font-bold tracking-tight text-[#191919]">
              {event.title}
            </h1>

            <p className="max-w-[48ch] text-[16px] leading-relaxed text-[#767671]">
              {event.subtitle}. {event.description}
            </p>

            <div className="space-y-1 border-t border-[#DEDDD7] pt-5 text-[15px] text-[#191919]">
              <p className="font-medium">{nextDateLabel}</p>
              <p className="text-[#767671]">
                {event.venueName}, {event.city} &middot; From{" "}
                <strong className="font-semibold text-[#191919]">
                  {formatINR(startingPrice)}
                </strong>
              </p>
            </div>

            <div className="pt-2">
              <Link
                href={`/events/${event.slug}`}
                className="inline-flex h-12 items-center gap-2.5 rounded-[4px] bg-[#E85336] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#191919]"
              >
                Explore Event
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="order-1 overflow-hidden bg-[#15171D] lg:order-2 lg:col-span-7"
          >
            <img
              src={event.artwork}
              alt={`${event.title} live stage photography`}
              className="aspect-[16/10] w-full object-cover object-center"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
