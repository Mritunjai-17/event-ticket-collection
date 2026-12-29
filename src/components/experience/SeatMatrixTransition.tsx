"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useExperienceStore } from "@/store/experienceStore";

interface SeatMatrixTransitionProps {
  onSkipToSeats: () => void;
}

export function SeatMatrixTransition({
  onSkipToSeats,
}: SeatMatrixTransitionProps) {
  const experienceState = useExperienceStore((s) => s.experienceState);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);

  if (previewSeatId) return null;

  return (
    <AnimatePresence>
      {experienceState === "MATRIX_REVEAL" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4"
        >
          <div className="pointer-events-auto flex items-center gap-4 bg-[#20232B]/94 px-4 py-2 text-[13px] text-[#F5F4EF] shadow-xl">
            <span>Revealing seating matrix &amp; categories</span>
            <button
              type="button"
              onClick={onSkipToSeats}
              className="font-semibold text-[#E85336] hover:underline"
            >
              Select seats now
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
