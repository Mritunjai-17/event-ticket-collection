import * as THREE from "three";
import type { GeneratedSectionSummary } from "@/types/seat";
import type { VenueConfiguration } from "@/types/venue";

export interface DynamicVenueFraming {
  boundsCenter: [number, number, number];
  boundingRadius: number;
  near: number;
  far: number;
  overview: { position: [number, number, number]; target: [number, number, number]; distance: number };
  approach: { position: [number, number, number]; target: [number, number, number]; distance: number };
  cutaway: { position: [number, number, number]; target: [number, number, number]; distance: number };
  matrixView: { position: [number, number, number]; target: [number, number, number]; distance: number };
}

/**
 * Computes tight, aspect-aware camera framing from the venue's Box3 bounds
 * so the stadium occupies ~75-85% of the viewport with ~10-15% margin on
 * widescreen desktop, tablet, and portrait mobile screens.
 */
export function calculateVenueFraming(
  venue: VenueConfiguration,
  fovDegrees: number,
  aspect: number,
  usableWidthRatio = 1
): DynamicVenueFraming {
  const { outerRadiusX, outerRadiusZ, wallHeight, floorRadiusX, floorRadiusZ } =
    venue.dimensions;

  const effectiveWallH = wallHeight * 0.8;
  const fullBox = new THREE.Box3(
    new THREE.Vector3(-outerRadiusX, 0, -outerRadiusZ),
    new THREE.Vector3(outerRadiusX, effectiveWallH, outerRadiusZ)
  );
  const center = new THREE.Vector3();
  fullBox.getCenter(center);

  const sphere = new THREE.Sphere();
  fullBox.getBoundingSphere(sphere);

  const safeAspect = Math.max(0.42, aspect || 1.6);
  const fovV = THREE.MathUtils.degToRad(fovDegrees);
  const tanHalfV = Math.tan(fovV * 0.5);
  const tanHalfH = tanHalfV * safeAspect;

  // Phase 1 (Overview): Elevated 3/4 view fitting full stadium with ~12% margin
  const elOverview = THREE.MathUtils.degToRad(34);
  const azOverview = THREE.MathUtils.degToRad(36);
  const projVOverview =
    (effectiveWallH * 0.5) * Math.cos(elOverview) +
    outerRadiusZ * Math.sin(elOverview);
  const projHOverview =
    outerRadiusX * Math.cos(azOverview) + outerRadiusZ * Math.sin(azOverview) * 0.82;

  const overviewDist = Math.max(
    (projVOverview * 1.18) / tanHalfV,
    (projHOverview * 1.14) / tanHalfH
  );

  const overviewPos: [number, number, number] = [
    center.x + overviewDist * Math.cos(elOverview) * Math.sin(azOverview),
    center.y + overviewDist * Math.sin(elOverview),
    center.z + overviewDist * Math.cos(elOverview) * Math.cos(azOverview),
  ];
  const overviewTarget: [number, number, number] = [0, 3.5, 0];

  // Phase 2 (Approach): Closer & higher, strictly outside outer wall & roof rim
  const elApproach = THREE.MathUtils.degToRad(48);
  const azApproach = THREE.MathUtils.degToRad(18);
  const minSafeRadius = Math.max(outerRadiusX, outerRadiusZ) + 18;
  const approachDist = Math.max(minSafeRadius / Math.cos(elApproach), overviewDist * 0.78);
  const approachPos: [number, number, number] = [
    approachDist * Math.cos(elApproach) * Math.sin(azApproach),
    Math.max(effectiveWallH + 22, approachDist * Math.sin(elApproach)),
    approachDist * Math.cos(elApproach) * Math.cos(azApproach),
  ];
  const approachTarget: [number, number, number] = [0, 2.5, 0];

  // Phase 3 (Cutaway): Elevated bowl reveal while outer walls fade
  const elCutaway = THREE.MathUtils.degToRad(62);
  const cutawayDist = Math.max(minSafeRadius * 1.12, overviewDist * 0.84);
  const cutawayPos: [number, number, number] = [
    0,
    Math.max(effectiveWallH + 38, cutawayDist * Math.sin(elCutaway)),
    cutawayDist * Math.cos(elCutaway),
  ];
  const cutawayTarget: [number, number, number] = [0, 2.0, 0];

  // Phase 4 & 5 (Seat Matrix): Elevated near-top-down view framing all seating sections
  const bowlRx = floorRadiusX + 25.5;
  const bowlRz = floorRadiusZ + 24.5;
  const elMatrix = THREE.MathUtils.degToRad(77);
  const projVMatrix = bowlRz * Math.sin(elMatrix) + 12 * Math.cos(elMatrix);
  const projHMatrix = bowlRx;

  const matrixDist = Math.max(
    (projVMatrix * 1.15) / tanHalfV,
    (projHMatrix * 1.16) / (tanHalfH * Math.max(0.55, usableWidthRatio))
  );

  const matrixPos: [number, number, number] = [
    0,
    matrixDist * Math.sin(elMatrix),
    matrixDist * Math.cos(elMatrix),
  ];
  const matrixTarget: [number, number, number] = [0, 1.5, 2];

  return {
    boundsCenter: [center.x, center.y, center.z],
    boundingRadius: sphere.radius,
    near: 0.5,
    far: Math.max(600, overviewDist * 4.5),
    overview: { position: overviewPos, target: overviewTarget, distance: overviewDist },
    approach: { position: approachPos, target: approachTarget, distance: approachDist },
    cutaway: { position: cutawayPos, target: cutawayTarget, distance: cutawayDist },
    matrixView: { position: matrixPos, target: matrixTarget, distance: matrixDist },
  };
}

/**
 * Computes an individual camera focus pose from a section's actual 3D bounding box.
 */
export function calculateSectionFocusFraming(
  section: GeneratedSectionSummary,
  seatPositions: Array<[number, number, number]>,
  fovDegrees: number,
  aspect: number
): { position: [number, number, number]; target: [number, number, number] } {
  const box = new THREE.Box3();
  const pt = new THREE.Vector3();
  for (const pos of seatPositions) {
    pt.set(pos[0], pos[1], pos[2]);
    box.expandByPoint(pt);
  }

  if (box.isEmpty()) {
    return {
      position: [section.centerPosition[0], section.centerPosition[1] + 24, section.centerPosition[2] + 22],
      target: section.centerPosition,
    };
  }

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const radius = Math.max(8, size.length() * 0.5);
  const fovV = THREE.MathUtils.degToRad(fovDegrees);
  const fovH = 2 * Math.atan(Math.tan(fovV * 0.5) * Math.max(0.45, aspect));
  const dist = (radius / Math.sin(Math.min(fovV, fovH) * 0.5)) * 1.18;

  if (section.template.isFloorSection) {
    return {
      position: [center.x * 0.75, Math.max(16, dist * 0.78), center.z + Math.max(14, dist * 0.58)],
      target: [center.x, center.y + 0.4, center.z],
    };
  }

  // Pull inward toward arena center and elevate above the section tier
  const inward = new THREE.Vector3(-center.x, 0, -center.z);
  if (inward.lengthSq() < 0.01) inward.set(0, 0, 1);
  inward.normalize();

  const camPos = center
    .clone()
    .addScaledVector(inward, dist * 0.62)
    .add(new THREE.Vector3(0, Math.max(14, dist * 0.68), 0));

  return {
    position: [camPos.x, camPos.y, camPos.z],
    target: [center.x, center.y + 0.5, center.z],
  };
}
