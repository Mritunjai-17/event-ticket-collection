"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

interface PaymentPlaceholderProps {
  isOpen: boolean;
  onClose: () => void;
  eventTitle: string;
  totalFormatted: string;
  onSaveDemoPass?: () => void;
}

export function PaymentPlaceholder({
  isOpen,
  onClose,
  eventTitle,
  totalFormatted,
  onSaveDemoPass,
}: PaymentPlaceholderProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-[#FFFFFF] p-7 text-[#191919] shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment demonstration modal"
              className="absolute top-4 right-4 p-1 text-[#767671] hover:text-[#191919]"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-[13px] font-medium text-[#E85336]">
              Frontend demonstration
            </p>
            <h2 className="mt-1 font-display text-[22px] font-bold">
              Payment placeholder
            </h2>

            <div className="mt-4 space-y-2 border-y border-[#DEDDD7] py-4 text-[14px]">
              <p className="font-semibold text-[#191919]">
                Payment integration will be available in a future version.
              </p>
              <p className="leading-relaxed text-[#767671]">
                This demo does not collect card details or issue admission
                tickets for <strong>{eventTitle}</strong> ({totalFormatted}).
              </p>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="border border-[#DEDDD7] bg-[#FFFFFF] px-4 py-2.5 text-[14px] font-semibold text-[#191919] hover:border-[#191919]"
              >
                Close notice
              </button>
              {onSaveDemoPass && (
                <button
                  type="button"
                  onClick={onSaveDemoPass}
                  className="bg-[#E85336] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#d3462b]"
                >
                  Save Demo Pass
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
