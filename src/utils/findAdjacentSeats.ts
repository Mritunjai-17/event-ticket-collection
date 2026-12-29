import type { SeatCategoryId, SeatData } from "@/types/seat";

export interface AdjacentSeatMatch {
  sectionId: string;
  sectionName: string;
  rowLabel: string;
  category: SeatCategoryId;
  totalPrice: number;
  seats: SeatData[];
}

/**
 * Finds `quantity` consecutive AVAILABLE seats in the same section and same row
 * (sections are separated by aisles, so matching within one section + row never
 * bridges across an aisle).
 */
export function findAdjacentSeats(
  allSeats: SeatData[],
  quantity: number,
  options?: {
    categoryFilter?: SeatCategoryId | null;
    maxPricePerSeat?: number | null;
  }
): AdjacentSeatMatch | null {
  if (quantity <= 0) return null;

  const grouped = new Map<string, SeatData[]>();
  for (const seat of allSeats) {
    if (
      options?.categoryFilter &&
      seat.category !== options.categoryFilter
    ) {
      continue;
    }
    if (
      options?.maxPricePerSeat !== null &&
      options?.maxPricePerSeat !== undefined &&
      seat.price > options.maxPricePerSeat
    ) {
      continue;
    }

    const key = `${seat.sectionId}:${seat.rowLabel}`;
    const list = grouped.get(key);
    if (list) list.push(seat);
    else grouped.set(key, [seat]);
  }

  for (const rowSeats of grouped.values()) {
    rowSeats.sort((a, b) => a.seatNumber - b.seatNumber);

    let run: SeatData[] = [];
    for (const seat of rowSeats) {
      if (seat.availability !== "AVAILABLE") {
        run = [];
        continue;
      }

      if (
        run.length === 0 ||
        seat.seatNumber === run[run.length - 1].seatNumber + 1
      ) {
        run.push(seat);
        if (run.length === quantity) {
          const totalPrice = run.reduce((acc, s) => acc + s.price, 0);
          return {
            sectionId: seat.sectionId,
            sectionName: seat.sectionName,
            rowLabel: seat.rowLabel,
            category: seat.category,
            totalPrice,
            seats: run,
          };
        }
      } else {
        run = [seat];
      }
    }
  }

  return null;
}
