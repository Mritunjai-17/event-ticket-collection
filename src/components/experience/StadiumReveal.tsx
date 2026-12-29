"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useExperienceStore } from "@/store/experienceStore";

interface StadiumRevealProps {
  venueName: string;
  onSkipToSeats: () => void;
}

export function StadiumReveal({
  venueName,
  onSkipToSeats,
}: StadiumRevealProps) {
  const experienceState = useExperienceStore((s) => s.experienceState);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);

  if (previewSeatId) return null;

  const showIntro = experienceState === "VENUE_OVERVIEW";
  const showExplore =
    experienceState === "VENUE_APPROACH" ||
    experienceState === "ENTER_STADIUM";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4 sm:bottom-8">
      <AnimatePresence mode="wait">
        {showIntro && (
          <motion.div
            key="phase-intro"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-4 bg-[#20232B]/94 px-5 py-3 text-[13px] text-[#F5F4EF] shadow-xl"
          >
            <span className="font-medium text-[#B5B7BF]">{venueName}</span>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="inline-flex items-center gap-1.5">
              <ArrowDown className="h-3.5 w-3.5 text-[#E85336]" />
              Scroll to enter stadium
            </span>
            <button
              type="button"
              onClick={onSkipToSeats}
              className="bg-[#E85336] px-3.5 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#d3462b]"
            >
              Skip to Seat Selection
            </button>
          </motion.div>
        )}

        {showExplore && (
          <motion.div
            key="phase-explore"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex items-center gap-4 bg-[#20232B]/94 px-4 py-2 text-[13px] text-[#B5B7BF] shadow-xl"
          >
            <span>
              {experienceState === "VENUE_APPROACH"
                ? "Approaching illuminated stadium exterior"
                : "Entering stadium interior — live stage & audience"}
            </span>
            <button
              type="button"
              onClick={onSkipToSeats}
              className="font-semibold text-[#E85336] hover:underline"
            >
              Skip to Seat Selection
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
