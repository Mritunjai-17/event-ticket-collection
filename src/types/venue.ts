import type { SeatCategoryId } from "./seat";

export type VenueType = "CONCERT" | "SPORTS" | "LIVE_SHOW";

export type TierLevel = "FLOOR" | "LOWER" | "MIDDLE" | "UPPER";

export interface VenueSectionTemplate {
  id: string;
  code: string;
  name: string;
  tier: TierLevel;
  category: SeatCategoryId;
  startAngle: number;
  endAngle: number;
  innerRadiusX: number;
  innerRadiusZ: number;
  rowCount: number;
  seatsPerRow: number;
  baseElevation: number;
  rowRise: number;
  rowDepth: number;
  isFloorSection?: boolean;
  floorBounds?: {
    xMin: number;
    xMax: number;
    zMin: number;
    zMax: number;
  };
}

export interface VenueConfiguration {
  id: string;
  name: string;
  venueType: VenueType;
  dimensions: {
    floorRadiusX: number;
    floorRadiusZ: number;
    outerRadiusX: number;
    outerRadiusZ: number;
    wallHeight: number;
  };
  seatingTiers: TierLevel[];
  seatingSections: VenueSectionTemplate[];
  stageConfiguration: {
    hasMainStage: boolean;
    hasRunway: boolean;
    hasBStage: boolean;
    hasLedScreens: boolean;
    stageFocalPoint: [number, number, number];
  };
  floorConfiguration: {
    type: "CONCERT_PIT" | "SPORTS_FIELD" | "THEATER_FLOOR";
    fieldColor: string;
    lineColor: string;
  };
  lightingConfiguration: {
    primaryColor: string;
    secondaryColor: string;
    ambientIntensity: number;
  };
  cameraPresets: {
    introStart: { position: [number, number, number]; target: [number, number, number] };
    overview: { position: [number, number, number]; target: [number, number, number] };
    midOrbit: { position: [number, number, number]; target: [number, number, number] };
    interiorReveal: { position: [number, number, number]; target: [number, number, number] };
    matrixView: { position: [number, number, number]; target: [number, number, number] };
  };
}
