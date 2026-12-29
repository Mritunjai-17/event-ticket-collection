"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import type { EventItem } from "@/types/event";
import { HOMEPAGE_MEDIA_BY_EVENT_ID } from "./homepageMedia";

gsap.registerPlugin(ScrollTrigger);

export interface HeroSlideData {
  event: EventItem;
  startingPrice: number;
  dateLabel: string;
}

interface CinematicHeroProps {
  slides: HeroSlideData[];
}

const SLIDE_DURATION_MS = 6500;

export function CinematicHero({ slides }: CinematicHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgParallaxRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, slides.length]);

  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current || !bgParallaxRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bgParallaxRef.current,
        { yPercent: 0 },
        {
          yPercent: 10,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const activeSlide = slides[activeIndex] ?? slides[0];
  if (!activeSlide) return null;

  const { event, startingPrice, dateLabel } = activeSlide;
  const media = HOMEPAGE_MEDIA_BY_EVENT_ID[event.id];

  return (
    <section
      ref={sectionRef}
      aria-label="Featured live events"
      className="relative min-h-[78dvh] overflow-hidden bg-[#0E1015] text-[#F5F4EF] lg:h-[85dvh] lg:min-h-[600px]"
    >
      {/* Background Photography Layer with Subtle Scale & Parallax */}
      <div
        ref={bgParallaxRef}
        className="pointer-events-none absolute inset-0 -top-6 -bottom-10"
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={event.id}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.04 }
            }
            animate={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={media?.src ?? event.artwork}
              alt={media?.alt ?? event.title}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </motion.div>
        </AnimatePresence>

        {/* Restrained Scrim Preserving Photography Contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/92 via-[#0B0D12]/42 to-[#0B0D12]/28" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/80 via-[#0B0D12]/25 to-transparent" />
      </div>

      {/* Foreground Content Anchored to Global 12-Col Grid */}
      <div className="site-container relative z-10 flex h-full min-h-[78dvh] flex-col justify-end pt-12 pb-8 sm:pb-10 lg:min-h-0 lg:pt-16 lg:pb-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-5 lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${event.id}`}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.42, ease: "easeOut" }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center gap-3 text-[13px] font-medium text-[#D0D2DA] sm:text-[14px]">
                  <span
                    className="inline-block h-2 w-2"
                    style={{ backgroundColor: event.theme.primary }}
                  />
                  <span>{event.category}</span>
                  <span className="text-white/30">&middot;</span>
                  <span>
                    {event.venueName}, {event.city}
                  </span>
                </div>

                <h1 className="font-display text-[clamp(2.4rem,5.2vw,4.75rem)] leading-[0.98] font-bold tracking-tight text-[#F5F4EF]">
                  {event.title}
                </h1>

                <p className="max-w-[54ch] text-[15px] leading-relaxed text-[#D0D2DA] sm:text-[17px]">
                  {event.subtitle}. {event.description}
                </p>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
                  <Link
                    href={`/events/${event.slug}`}
                    className="group inline-flex h-12 items-center gap-2.5 rounded-[4px] bg-[#E85336] px-7 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    Explore Event
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>

                  <div className="text-[14px] text-[#D0D2DA]">
                    <p className="font-medium text-[#F5F4EF]">{dateLabel}</p>
                    <p>
                      Tickets from{" "}
                      <strong className="font-semibold text-[#F5F4EF]">
                        {formatINR(startingPrice)}
                      </strong>
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
