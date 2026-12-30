import type { SeatCategoryId } from "@/types/seat";
import type { TierLevel, VenueConfiguration, VenueSectionTemplate } from "@/types/venue";

interface BandBuilderSpec {
  tier: TierLevel;
  prefix: number;
  sectionCount: number;
  arcStart: number;
  arcEnd: number;
  aisleGap: number;
  innerRadiusX: number;
  innerRadiusZ: number;
  rowCount: number;
  seatsPerRow: number;
  baseElevation: number;
  rowRise: number;
  rowDepth: number;
  categoryForIndex: (index: number) => SeatCategoryId;
}

function buildBowlSections(bands: BandBuilderSpec[]): VenueSectionTemplate[] {
  const sections: VenueSectionTemplate[] = [];

  for (const band of bands) {
    const span = band.arcEnd - band.arcStart;
    const totalGap = band.aisleGap * (band.sectionCount - 1);
    const secArc = (span - totalGap) / band.sectionCount;

    for (let i = 0; i < band.sectionCount; i += 1) {
      const startAngle = band.arcStart + i * (secArc + band.aisleGap);
      const endAngle = startAngle + secArc;
      const code = String(band.prefix + i);
      sections.push({
        id: `SEC-${code}`,
        code,
        name: `Section ${code}`,
        tier: band.tier,
        category: band.categoryForIndex(i),
        startAngle,
        endAngle,
        innerRadiusX: band.innerRadiusX,
        innerRadiusZ: band.innerRadiusZ,
        rowCount: band.rowCount,
        seatsPerRow: band.seatsPerRow,
        baseElevation: band.baseElevation,
        rowRise: band.rowRise,
        rowDepth: band.rowDepth,
      });
    }
  }

  return sections;
}

const CONCERT_SECTIONS: VenueSectionTemplate[] = [
  {
    id: "SEC-VIP-L",
    code: "VIP-L",
    name: "VVIP Pit Left",
    tier: "FLOOR",
    category: "VVIP",
    startAngle: 0,
    endAngle: 0,
    innerRadiusX: 0,
    innerRadiusZ: 0,
    rowCount: 6,
    seatsPerRow: 10,
    baseElevation: 0.14,
    rowRise: 0.02,
    rowDepth: 1.5,
    isFloorSection: true,
    floorBounds: { xMin: -14.5, xMax: -4.2, zMin: -19.5, zMax: -6.5 },
  },
  {
    id: "SEC-VIP-R",
    code: "VIP-R",
    name: "VVIP Pit Right",
    tier: "FLOOR",
    category: "VVIP",
    startAngle: 0,
    endAngle: 0,
    innerRadiusX: 0,
    innerRadiusZ: 0,
    rowCount: 6,
    seatsPerRow: 10,
    baseElevation: 0.14,
    rowRise: 0.02,
    rowDepth: 1.5,
    isFloorSection: true,
    floorBounds: { xMin: 4.2, xMax: 14.5, zMin: -19.5, zMax: -6.5 },
  },
  {
    id: "SEC-FLR-C",
    code: "FLR-C",
    name: "VIP Floor Center",
    tier: "FLOOR",
    category: "VIP",
    startAngle: 0,
    endAngle: 0,
    innerRadiusX: 0,
    innerRadiusZ: 0,
    rowCount: 8,
    seatsPerRow: 14,
    baseElevation: 0.14,
    rowRise: 0.02,
    rowDepth: 1.4,
    isFloorSection: true,
    floorBounds: { xMin: -10.5, xMax: 10.5, zMin: 2.5, zMax: 21.5 },
  },
  ...buildBowlSections([
    {
      tier: "LOWER",
      prefix: 101,
      sectionCount: 7,
      arcStart: -2.08,
      arcEnd: 2.08,
      aisleGap: 0.055,
      innerRadiusX: 33.0,
      innerRadiusZ: 40.5,
      rowCount: 9,
      seatsPerRow: 16,
      baseElevation: 2.4,
      rowRise: 0.62,
      rowDepth: 1.15,
      categoryForIndex: (i) =>
        i === 3
          ? "GOLD"
          : i === 2 || i === 4
            ? "PREMIUM"
            : i === 1 || i === 5
              ? "SILVER"
              : "STANDARD",
    },
    {
      tier: "UPPER",
      prefix: 201,
      sectionCount: 9,
      arcStart: -2.14,
      arcEnd: 2.14,
      aisleGap: 0.048,
      innerRadiusX: 46.5,
      innerRadiusZ: 54.0,
      rowCount: 8,
      seatsPerRow: 18,
      baseElevation: 10.8,
      rowRise: 0.82,
      rowDepth: 1.15,
      categoryForIndex: (i) => (i >= 3 && i <= 5 ? "STANDARD" : "ECONOMY"),
    },
  ]),
];

const SPORTS_SECTIONS: VenueSectionTemplate[] = buildBowlSections([
  {
    tier: "LOWER",
    prefix: 101,
    sectionCount: 12,
    arcStart: -Math.PI + 0.12,
    arcEnd: Math.PI - 0.12,
    aisleGap: 0.05,
    innerRadiusX: 37.5,
    innerRadiusZ: 47.0,
    rowCount: 8,
    seatsPerRow: 14,
    baseElevation: 2.2,
    rowRise: 0.62,
    rowDepth: 1.15,
    categoryForIndex: (i) =>
      i === 2 || i === 8
        ? "VVIP"
        : i === 3 || i === 9
          ? "VIP"
          : i === 1 || i === 4 || i === 7 || i === 10
            ? "GOLD"
            : "PREMIUM",
  },
  {
    tier: "UPPER",
    prefix: 201,
    sectionCount: 12,
    arcStart: -Math.PI + 0.12,
    arcEnd: Math.PI - 0.12,
    aisleGap: 0.048,
    innerRadiusX: 50.5,
    innerRadiusZ: 60.0,
    rowCount: 7,
    seatsPerRow: 16,
    baseElevation: 10.2,
    rowRise: 0.8,
    rowDepth: 1.15,
    categoryForIndex: (i) =>
      i === 2 || i === 3 || i === 8 || i === 9
        ? "SILVER"
        : i === 1 || i === 4 || i === 7 || i === 10
          ? "STANDARD"
          : "ECONOMY",
  },
]);

const LIVE_SHOW_SECTIONS: VenueSectionTemplate[] = [
  {
    id: "SEC-ORCH-C",
    code: "ORCH-C",
    name: "Front Orchestra VVIP",
    tier: "FLOOR",
    category: "VVIP",
    startAngle: 0,
    endAngle: 0,
    innerRadiusX: 0,
    innerRadiusZ: 0,
    rowCount: 7,
    seatsPerRow: 14,
    baseElevation: 0.16,
    rowRise: 0.1,
    rowDepth: 1.35,
    isFloorSection: true,
    floorBounds: { xMin: -11.5, xMax: 11.5, zMin: -13.0, zMax: 3.5 },
  },
  {
    id: "SEC-ORCH-R",
    code: "ORCH-R",
    name: "Rear Orchestra VIP",
    tier: "FLOOR",
    category: "VIP",
    startAngle: 0,
    endAngle: 0,
    innerRadiusX: 0,
    innerRadiusZ: 0,
    rowCount: 6,
    seatsPerRow: 16,
    baseElevation: 0.95,
    rowRise: 0.14,
    rowDepth: 1.35,
    isFloorSection: true,
    floorBounds: { xMin: -13.0, xMax: 13.0, zMin: 6.0, zMax: 19.0 },
  },
  ...buildBowlSections([
    {
      tier: "LOWER",
      prefix: 101,
      sectionCount: 5,
      arcStart: -1.45,
      arcEnd: 1.45,
      aisleGap: 0.06,
      innerRadiusX: 29.0,
      innerRadiusZ: 34.5,
      rowCount: 7,
      seatsPerRow: 16,
      baseElevation: 3.2,
      rowRise: 0.68,
      rowDepth: 1.15,
      categoryForIndex: (i) =>
        i === 2 ? "GOLD" : i === 1 || i === 3 ? "PREMIUM" : "SILVER",
    },
    {
      tier: "UPPER",
      prefix: 201,
      sectionCount: 7,
      arcStart: -1.6,
      arcEnd: 1.6,
      aisleGap: 0.055,
      innerRadiusX: 40.5,
      innerRadiusZ: 46.5,
      rowCount: 6,
      seatsPerRow: 16,
      baseElevation: 10.6,
      rowRise: 0.85,
      rowDepth: 1.15,
      categoryForIndex: (i) => (i >= 2 && i <= 4 ? "STANDARD" : "ECONOMY"),
    },
  ]),
];

export const VENUE_CONFIGS: Record<string, VenueConfiguration> = {
  "venue-concert-arena": {
    id: "venue-concert-arena",
    name: "Horizon Dome",
    venueType: "CONCERT",
    dimensions: {
      floorRadiusX: 32,
      floorRadiusZ: 39.5,
      outerRadiusX: 62,
      outerRadiusZ: 70,
      wallHeight: 26,
    },
    seatingTiers: ["FLOOR", "LOWER", "UPPER"],
    seatingSections: CONCERT_SECTIONS,
    stageConfiguration: {
      hasMainStage: true,
      hasRunway: true,
      hasBStage: true,
      hasLedScreens: true,
      stageFocalPoint: [0, 5.0, -28],
    },
    floorConfiguration: {
      type: "CONCERT_PIT",
      fieldColor: "#14151c",
      lineColor: "#38BDF8",
    },
    lightingConfiguration: {
      primaryColor: "#38BDF8",
      secondaryColor: "#F59E0B",
      ambientIntensity: 0.7,
    },
    cameraPresets: {
      introStart: { position: [56, 42, 72], target: [0, 4, -8] },
      overview: { position: [44, 32, 58], target: [0, 4, -6] },
      midOrbit: { position: [-28, 36, 48], target: [0, 3, 2] },
      interiorReveal: { position: [0, 56, 42], target: [0, 2, 4] },
      matrixView: { position: [0, 86, 20], target: [0, 1, 5] },
    },
  },

  "venue-sports-stadium": {
    id: "venue-sports-stadium",
    name: "Sovereign Stadium",
    venueType: "SPORTS",
    dimensions: {
      floorRadiusX: 36,
      floorRadiusZ: 46,
      outerRadiusX: 66,
      outerRadiusZ: 76,
      wallHeight: 28,
    },
    seatingTiers: ["LOWER", "UPPER"],
    seatingSections: SPORTS_SECTIONS,
    stageConfiguration: {
      hasMainStage: false,
      hasRunway: false,
      hasBStage: false,
      hasLedScreens: false,
      stageFocalPoint: [0, 1.5, 0],
    },
    floorConfiguration: {
      type: "SPORTS_FIELD",
      fieldColor: "#143826",
      lineColor: "#D4E8DA",
    },
    lightingConfiguration: {
      primaryColor: "#10B981",
      secondaryColor: "#F59E0B",
      ambientIntensity: 0.85,
    },
    cameraPresets: {
      introStart: { position: [62, 46, 74], target: [0, 2, 0] },
      overview: { position: [50, 36, 62], target: [0, 2, 0] },
      midOrbit: { position: [24, 42, 54], target: [0, 1, 0] },
      interiorReveal: { position: [0, 66, 38], target: [0, 1, 0] },
      matrixView: { position: [0, 102, 12], target: [0, 0, 0] },
    },
  },

  "venue-live-theater": {
    id: "venue-live-theater",
    name: "Lyric Grand Hall",
    venueType: "LIVE_SHOW",
    dimensions: {
      floorRadiusX: 28,
      floorRadiusZ: 33.5,
      outerRadiusX: 52,
      outerRadiusZ: 60,
      wallHeight: 22,
    },
    seatingTiers: ["FLOOR", "LOWER", "UPPER"],
    seatingSections: LIVE_SHOW_SECTIONS,
    stageConfiguration: {
      hasMainStage: true,
      hasRunway: false,
      hasBStage: false,
      hasLedScreens: true,
      stageFocalPoint: [0, 4.2, -23],
    },
    floorConfiguration: {
      type: "THEATER_FLOOR",
      fieldColor: "#181516",
      lineColor: "#D7C3A0",
    },
    lightingConfiguration: {
      primaryColor: "#F59E0B",
      secondaryColor: "#EF4444",
      ambientIntensity: 0.65,
    },
    cameraPresets: {
      introStart: { position: [44, 34, 58], target: [0, 3, -6] },
      overview: { position: [36, 27, 48], target: [0, 3, -6] },
      midOrbit: { position: [-20, 30, 42], target: [0, 2, 2] },
      interiorReveal: { position: [0, 48, 34], target: [0, 1, 2] },
      matrixView: { position: [0, 74, 16], target: [0, 1, 4] },
    },
  },
};
