"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import type { EventItem } from "@/types/event";
import { HOMEPAGE_MEDIA_BY_EVENT_ID } from "./homepageMedia";

gsap.registerPlugin(ScrollTrigger);

interface SignatureEditorialBandProps {
  event: EventItem;
  startingPrice: number;
  dateLabel: string;
}

export function SignatureEditorialBand({
  event,
  startingPrice,
  dateLabel,
}: SignatureEditorialBandProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);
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
    if (
      prefersReducedMotion ||
      window.innerWidth < 768 ||
      !sectionRef.current ||
      !frameRef.current ||
      !imageWrapRef.current
    ) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        frameRef.current,
        { clipPath: "inset(4% 4% 4% 4%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 82%",
            end: "center 48%",
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        imageWrapRef.current,
        { yPercent: -6 },
        {
          yPercent: 6,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const media = HOMEPAGE_MEDIA_BY_EVENT_ID[event.id];

  return (
    <section
      ref={sectionRef}
      aria-label="Featured stadium championship spotlight"
      className="bg-[#111319] py-10 text-[#F5F4EF] md:py-16 lg:py-20"
    >
      <div className="site-container">
        <div
          ref={frameRef}
          className="relative min-h-[420px] overflow-hidden bg-[#0E1015] md:min-h-[540px] lg:min-h-[600px]"
        >
          <div
            ref={imageWrapRef}
            className="pointer-events-none absolute -inset-y-8 inset-x-0"
          >
            <Image
              src={media?.src ?? event.artwork}
              alt={media?.alt ?? event.title}
              fill
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>

          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/92 via-[#0B0D12]/48 to-transparent" />

          <div className="relative z-10 flex min-h-[420px] flex-col justify-end p-6 sm:p-10 md:min-h-[540px] lg:min-h-[600px] lg:p-14">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
              <div className="space-y-3 lg:col-span-7">
                <p className="text-[13px] font-medium tracking-wider text-[#E85336] uppercase">
                  Championship venue spotlight &middot; {event.city}
                </p>
                <h2 className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.03] font-bold tracking-tight text-[#F5F4EF]">
                  {event.title}
                </h2>
                <p className="max-w-[52ch] text-[15px] leading-relaxed text-[#D0D2DA] sm:text-[16px]">
                  {event.description}
                </p>
              </div>

              <div className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end lg:text-right">
                <div className="text-[14px] text-[#D0D2DA]">
                  <p className="font-semibold text-[#F5F4EF]">{dateLabel}</p>
                  <p>
                    {event.venueName} &middot; From {formatINR(startingPrice)}
                  </p>
                </div>
                <Link
                  href={`/events/${event.slug}`}
                  className="group inline-flex h-12 items-center gap-2.5 rounded-[4px] bg-[#E85336] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b]"
                >
                  Inspect Sovereign Stadium
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
