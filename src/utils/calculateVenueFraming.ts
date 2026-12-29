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

  // Phase 01 (Shot A): Elevated 3/4 establishing view (~78-84% usable width)
  const elOverview = THREE.MathUtils.degToRad(28);
  const azOverview = THREE.MathUtils.degToRad(50);
  const projVOverview =
    effectiveWallH * 0.58 * Math.cos(elOverview) +
    outerRadiusZ * Math.sin(elOverview);
  const projHOverview =
    outerRadiusX * Math.cos(azOverview) +
    outerRadiusZ * Math.sin(azOverview) * 0.86;

  const overviewDist = Math.max(
    (projVOverview * 1.12) / tanHalfV,
    (projHOverview * (safeAspect < 0.85 ? 0.96 : 1.08)) / tanHalfH
  );

  const overviewPos: [number, number, number] = [
    center.x + overviewDist * Math.cos(elOverview) * Math.sin(azOverview),
    center.y + overviewDist * Math.sin(elOverview),
    center.z + overviewDist * Math.cos(elOverview) * Math.cos(azOverview),
  ];
  const overviewTarget: [number, number, number] = [0, 5.5, 0];

  // Phase 02 (Shot B): True orbital sweep (~36 deg) closer along exterior curtain wall
  const elApproach = THREE.MathUtils.degToRad(33);
  const azApproach = THREE.MathUtils.degToRad(14);
  const minSafeRadius = Math.max(outerRadiusX, outerRadiusZ) + 17;
  const approachDist = Math.max(
    minSafeRadius / Math.cos(elApproach),
    overviewDist * 0.72
  );
  const approachPos: [number, number, number] = [
    approachDist * Math.cos(elApproach) * Math.sin(azApproach),
    Math.max(effectiveWallH + 14, approachDist * Math.sin(elApproach)),
    approachDist * Math.cos(elApproach) * Math.cos(azApproach),
  ];
  const approachTarget: [number, number, number] = [
    0,
    5.5,
    venue.stageConfiguration.hasMainStage ? -12 : 0,
  ];

  // Phase 03 (Shot C): Interior fly-in descending into the bowl looking across crowd & stage
  const cutawayPos: [number, number, number] = [
    -17,
    Math.max(21.5, effectiveWallH * 0.84),
    Math.min(40, floorRadiusZ + 12),
  ];
  const cutawayTarget: [number, number, number] = [
    0,
    5.2,
    venue.stageConfiguration.hasMainStage ? -18 : 0,
  ];
  const cutawayDist = new THREE.Vector3(...cutawayPos).distanceTo(
    new THREE.Vector3(...cutawayTarget)
  );

  // Phase 04 & 05 (Shot D): Matrix bounds derived strictly from interactive bowl & floor
  const bowlRx = floorRadiusX + 24.5;
  const bowlRz = floorRadiusZ + 23.8;
  const bowlBox = new THREE.Box3(
    new THREE.Vector3(-bowlRx, 0, -bowlRz),
    new THREE.Vector3(bowlRx, 15, bowlRz)
  );
  const bowlSize = new THREE.Vector3();
  bowlBox.getSize(bowlSize);

  const elMatrix = THREE.MathUtils.degToRad(72);
  const projVMatrix =
    bowlSize.z * 0.5 * Math.sin(elMatrix) + 14 * Math.cos(elMatrix);
  const projHMatrix = bowlSize.x * 0.5;

  const effectiveWidthRatio = Math.max(0.58, usableWidthRatio);
  const matrixDist = Math.max(
    (projVMatrix * 1.14) / tanHalfV,
    (projHMatrix * 1.12) / (tanHalfH * effectiveWidthRatio)
  );

  // Shift camera/target slightly left so the bowl centers in open canvas beside left filter rail
  const railShiftX =
    effectiveWidthRatio < 0.95
      ? -bowlRx * (1 - effectiveWidthRatio) * 0.52
      : 0;

  const matrixPos: [number, number, number] = [
    railShiftX,
    matrixDist * Math.sin(elMatrix),
    matrixDist * Math.cos(elMatrix),
  ];
  const matrixTarget: [number, number, number] = [railShiftX, 2.0, 1.5];

  return {
    boundsCenter: [center.x, center.y, center.z],
    boundingRadius: sphere.radius,
    near: 0.45,
    far: Math.max(700, overviewDist * 5),
    overview: { position: overviewPos, target: overviewTarget, distance: overviewDist },
    approach: { position: approachPos, target: approachTarget, distance: approachDist },
    cutaway: { position: cutawayPos, target: cutawayTarget, distance: cutawayDist },
    matrixView: { position: matrixPos, target: matrixTarget, distance: matrixDist },
  };
}

/**
 * Builds synchronized CatmullRomCurve3 camera & target splines with safe
 * rim-clearing waypoints across Shot A -> Shot B -> Rim Fly-Over -> Shot C -> Shot D.
 */
export function buildCinematicStadiumCurves(
  venue: VenueConfiguration,
  framing: DynamicVenueFraming
): {
  positionCurve: THREE.CatmullRomCurve3;
  targetCurve: THREE.CatmullRomCurve3;
} {
  const wallH = venue.dimensions.wallHeight * 0.8;
  const stageZ = venue.stageConfiguration.hasMainStage ? -16 : 0;

  const p0 = new THREE.Vector3(...framing.overview.position);
  // Early orbital glide around exterior colonnade (0-18%)
  const p1 = new THREE.Vector3(
    framing.overview.position[0] * 0.72 + framing.approach.position[0] * 0.28,
    framing.overview.position[1] * 0.96,
    framing.overview.position[2] * 0.88
  );
  const p2 = new THREE.Vector3(...framing.approach.position);
  // High clearance waypoint gliding right over the south-west roof rim before interior dive
  const p3 = new THREE.Vector3(
    -14,
    wallH + 17,
    venue.dimensions.outerRadiusZ * 0.84
  );
  // Interior bowl vantage point facing stage monolith, halo rig & glowing crowd
  const p4 = new THREE.Vector3(...framing.cutaway.position);
  // Pull up into readable elevated 3D matrix angle before arriving at Shot D
  const p5 = new THREE.Vector3(
    framing.matrixView.position[0] - 8,
    Math.max(58, framing.matrixView.position[1] * 0.78),
    framing.matrixView.position[2] * 1.4
  );
  const p6 = new THREE.Vector3(...framing.matrixView.position);

  const t0 = new THREE.Vector3(...framing.overview.target);
  const t1 = new THREE.Vector3(0, 5.5, -4);
  const t2 = new THREE.Vector3(...framing.approach.target);
  const t3 = new THREE.Vector3(0, 5.4, stageZ);
  const t4 = new THREE.Vector3(...framing.cutaway.target);
  const t5 = new THREE.Vector3(framing.matrixView.target[0], 3.0, -4);
  const t6 = new THREE.Vector3(...framing.matrixView.target);

  return {
    positionCurve: new THREE.CatmullRomCurve3(
      [p0, p1, p2, p3, p4, p5, p6],
      false,
      "catmullrom",
      0.5
    ),
    targetCurve: new THREE.CatmullRomCurve3(
      [t0, t1, t2, t3, t4, t5, t6],
      false,
      "catmullrom",
      0.5
    ),
  };
}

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
      position: [
        section.centerPosition[0],
        section.centerPosition[1] + 24,
        section.centerPosition[2] + 22,
      ],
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
  const dist = (radius / Math.sin(Math.min(fovV, fovH) * 0.5)) * 1.15;

  if (section.template.isFloorSection) {
    return {
      position: [
        center.x * 0.75,
        Math.max(15, dist * 0.75),
        center.z + Math.max(13, dist * 0.56),
      ],
      target: [center.x, center.y + 0.4, center.z],
    };
  }

  const inward = new THREE.Vector3(-center.x, 0, -center.z);
  if (inward.lengthSq() < 0.01) inward.set(0, 0, 1);
  inward.normalize();

  const camPos = center
    .clone()
    .addScaledVector(inward, dist * 0.62)
    .add(new THREE.Vector3(0, Math.max(13, dist * 0.66), 0));

  return {
    position: [camPos.x, camPos.y, camPos.z],
    target: [center.x, center.y + 0.5, center.z],
  };
}
