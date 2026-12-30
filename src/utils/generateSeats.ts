import * as THREE from "three";
import { DEFAULT_TICKET_CATEGORIES } from "@/data/ticketCategories";
import type {
  GeneratedSectionSummary,
  SeatAvailability,
  SeatData,
} from "@/types/seat";
import type { ShowItem } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import { createSeededRandom, hashString } from "./seededRandom";

export interface CanonicalVenueSeats {
  seats: SeatData[];
  seatMap: Record<string, SeatData>;
  sections: GeneratedSectionSummary[];
  sectionMap: Record<string, GeneratedSectionSummary>;
}

export function generateCanonicalSeats(
  venue: VenueConfiguration,
  show: ShowItem,
  unavailableSeatIds?: string[]
): CanonicalVenueSeats {
  const unavailableSet = new Set(unavailableSeatIds ?? []);
  const seats: SeatData[] = [];
  const seatMap: Record<string, SeatData> = {};
  const sections: GeneratedSectionSummary[] = [];
  const sectionMap: Record<string, GeneratedSectionSummary> = {};

  const categoryPriceMap = new Map(
    show.ticketCategories.map((c) => [c.id, c.price])
  );
  const focal = venue.stageConfiguration.stageFocalPoint;

  venue.seatingSections.forEach((sec, secIdx) => {
    const price =
      categoryPriceMap.get(sec.category) ??
      DEFAULT_TICKET_CATEGORIES[sec.category]?.price ??
      4500;
    let availableCount = 0;
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    let countInSec = 0;

    for (let r = 0; r < sec.rowCount; r += 1) {
      const rowLabel = String.fromCharCode(65 + r);
      const rowNumber = r + 1;

      for (let s = 0; s < sec.seatsPerRow; s += 1) {
        const seatNumber = s + 1;
        const seatId = `${show.id}:${sec.id}:${rowLabel}-${seatNumber}`;

        let x = 0;
        let y = 0;
        let z = 0;

        if (sec.isFloorSection && sec.floorBounds) {
          const { xMin, xMax, zMin, zMax } = sec.floorBounds;
          const tx = sec.seatsPerRow > 1 ? s / (sec.seatsPerRow - 1) : 0.5;
          const tz = sec.rowCount > 1 ? r / (sec.rowCount - 1) : 0.5;
          x = xMin + tx * (xMax - xMin);
          z = zMin + tz * (zMax - zMin);
          y = sec.baseElevation + r * sec.rowRise;
        } else {
          const rx = sec.innerRadiusX + r * sec.rowDepth;
          const rz = sec.innerRadiusZ + r * sec.rowDepth;
          const arcSpan = sec.endAngle - sec.startAngle;
          const pad = arcSpan * 0.065;
          const ts = sec.seatsPerRow > 1 ? s / (sec.seatsPerRow - 1) : 0.5;
          const theta = sec.startAngle + pad + ts * (arcSpan - 2 * pad);
          x = rx * Math.sin(theta);
          z = rz * Math.cos(theta);
          y = sec.baseElevation + r * sec.rowRise + 0.24;
        }

        const orientationY = Math.atan2(focal[0] - x, focal[2] - z);

        let availability: SeatAvailability = "AVAILABLE";
        if (show.status === "SOLD_OUT" || unavailableSet.has(seatId)) {
          availability = "UNAVAILABLE";
        } else {
          const rng = createSeededRandom(
            hashString(seatId) ^ show.availabilitySeed
          );
          const wave =
            Math.sin(seatNumber * 0.65 + r * 0.9 + secIdx * 1.4) * 0.5 + 0.5;
          const threshold = show.soldRatio + (wave - 0.5) * 0.22;
          if (rng() < threshold) {
            availability = "UNAVAILABLE";
          }
        }

        if (availability === "AVAILABLE") {
          availableCount += 1;
        }

        // Compute realistic seated/standing eye-level preview camera position
        const forward = new THREE.Vector3(0, 0, 1)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), orientationY)
          .normalize();
        const eyeHeight = sec.tier === "FLOOR" ? 1.72 : 1.24;
        const camX = x + forward.x * 0.28;
        const camY = y + eyeHeight;
        const camZ = z + forward.z * 0.28;

        const lookY =
          sec.tier === "UPPER" ? 4.5 : sec.tier === "LOWER" ? 6.0 : 7.8;

        const seat: SeatData = {
          id: seatId,
          index: seats.length,
          sectionId: sec.id,
          sectionCode: sec.code,
          sectionName: sec.name,
          tier: sec.tier,
          rowLabel,
          rowNumber,
          seatNumber,
          category: sec.category,
          price,
          availability,
          worldPosition: [x, y, z],
          orientationY,
          previewCameraPosition: [camX, camY, camZ],
          previewLookAt: [focal[0], lookY, focal[2]],
        };

        seats.push(seat);
        seatMap[seat.id] = seat;

        sumX += x;
        sumY += y;
        sumZ += z;
        countInSec += 1;
      }
    }

    const summary: GeneratedSectionSummary = {
      id: sec.id,
      code: sec.code,
      name: sec.name,
      tier: sec.tier,
      category: sec.category,
      price,
      availableCount,
      totalSeats: countInSec,
      centerPosition: [
        sumX / Math.max(1, countInSec),
        sumY / Math.max(1, countInSec),
        sumZ / Math.max(1, countInSec),
      ],
      template: sec,
    };

    sections.push(summary);
    sectionMap[sec.id] = summary;
  });

  return { seats, seatMap, sections, sectionMap };
}
