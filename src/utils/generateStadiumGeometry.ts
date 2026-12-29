import * as THREE from "three";
import type { VenueSectionTemplate } from "@/types/venue";

function pushQuad(
  positions: number[],
  indices: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number]
) {
  const base = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/**
 * Generates a realistic stepped elliptical tier wedge for one bowl section.
 */
export function createSteppedSectionGeometry(
  section: VenueSectionTemplate,
  arcSegments = 10
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  const angleSpan = section.endAngle - section.startAngle;

  for (let r = 0; r < section.rowCount; r += 1) {
    const rx0 = section.innerRadiusX + r * section.rowDepth - 0.45;
    const rz0 = section.innerRadiusZ + r * section.rowDepth - 0.45;
    const rx1 = rx0 + section.rowDepth;
    const rz1 = rz0 + section.rowDepth;
    const yTop = section.baseElevation + r * section.rowRise;
    const yBot =
      r === 0
        ? section.baseElevation - 0.9
        : section.baseElevation + (r - 1) * section.rowRise;

    for (let s = 0; s < arcSegments; s += 1) {
      const t0 = s / arcSegments;
      const t1 = (s + 1) / arcSegments;
      const a0 = section.startAngle + t0 * angleSpan;
      const a1 = section.startAngle + t1 * angleSpan;

      const sin0 = Math.sin(a0);
      const cos0 = Math.cos(a0);
      const sin1 = Math.sin(a1);
      const cos1 = Math.cos(a1);

      // Horizontal step tread
      pushQuad(
        positions,
        indices,
        [rx0 * sin0, yTop, rz0 * cos0],
        [rx1 * sin0, yTop, rz1 * cos0],
        [rx1 * sin1, yTop, rz1 * cos1],
        [rx0 * sin1, yTop, rz0 * cos1]
      );

      // Front vertical riser face
      pushQuad(
        positions,
        indices,
        [rx0 * sin0, yBot, rz0 * cos0],
        [rx0 * sin0, yTop, rz0 * cos0],
        [rx0 * sin1, yTop, rz0 * cos1],
        [rx0 * sin1, yBot, rz0 * cos1]
      );
    }

    // Left and right side walls of each step so aisle gaps look solid
    const aL = section.startAngle;
    const aR = section.endAngle;
    pushQuad(
      positions,
      indices,
      [rx0 * Math.sin(aL), yBot, rz0 * Math.cos(aL)],
      [rx1 * Math.sin(aL), yBot, rz1 * Math.cos(aL)],
      [rx1 * Math.sin(aL), yTop, rz1 * Math.cos(aL)],
      [rx0 * Math.sin(aL), yTop, rz0 * Math.cos(aL)]
    );
    pushQuad(
      positions,
      indices,
      [rx0 * Math.sin(aR), yTop, rz0 * Math.cos(aR)],
      [rx1 * Math.sin(aR), yTop, rz1 * Math.cos(aR)],
      [rx1 * Math.sin(aR), yBot, rz1 * Math.cos(aR)],
      [rx0 * Math.sin(aR), yBot, rz0 * Math.cos(aR)]
    );
  }

  // Outer back wall closing the top row down to base elevation
  const lastRx =
    section.innerRadiusX + section.rowCount * section.rowDepth - 0.45;
  const lastRz =
    section.innerRadiusZ + section.rowCount * section.rowDepth - 0.45;
  const maxY =
    section.baseElevation + (section.rowCount - 1) * section.rowRise;
  const minY = section.baseElevation - 0.9;

  for (let s = 0; s < arcSegments; s += 1) {
    const a0 = section.startAngle + (s / arcSegments) * angleSpan;
    const a1 = section.startAngle + ((s + 1) / arcSegments) * angleSpan;
    pushQuad(
      positions,
      indices,
      [lastRx * Math.sin(a0), maxY, lastRz * Math.cos(a0)],
      [lastRx * Math.sin(a0), minY, lastRz * Math.cos(a0)],
      [lastRx * Math.sin(a1), minY, lastRz * Math.cos(a1)],
      [lastRx * Math.sin(a1), maxY, lastRz * Math.cos(a1)]
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a curved surface overlay floating slightly above a bowl section
 * for hover/selection boundary feedback.
 */
export function createSectionOverlayGeometry(
  section: VenueSectionTemplate,
  arcSegments = 12
): THREE.BufferGeometry {
  if (section.isFloorSection && section.floorBounds) {
    const { xMin, xMax, zMin, zMax } = section.floorBounds;
    const pad = 0.65;
    const w = xMax - xMin + pad * 2;
    const d = zMax - zMin + pad * 2;
    const geom = new THREE.PlaneGeometry(w, d);
    geom.rotateX(-Math.PI / 2);
    geom.translate((xMin + xMax) * 0.5, 0.08, (zMin + zMax) * 0.5);
    return geom;
  }

  const positions: number[] = [];
  const indices: number[] = [];
  const angleSpan = section.endAngle - section.startAngle;

  const rx0 = section.innerRadiusX - 0.5;
  const rz0 = section.innerRadiusZ - 0.5;
  const rx1 = section.innerRadiusX + section.rowCount * section.rowDepth - 0.35;
  const rz1 = section.innerRadiusZ + section.rowCount * section.rowDepth - 0.35;
  const y0 = section.baseElevation + 0.16;
  const y1 =
    section.baseElevation + (section.rowCount - 1) * section.rowRise + 0.16;

  for (let s = 0; s < arcSegments; s += 1) {
    const a0 = section.startAngle + (s / arcSegments) * angleSpan;
    const a1 = section.startAngle + ((s + 1) / arcSegments) * angleSpan;
    pushQuad(
      positions,
      indices,
      [rx0 * Math.sin(a0), y0, rz0 * Math.cos(a0)],
      [rx1 * Math.sin(a0), y1, rz1 * Math.cos(a0)],
      [rx1 * Math.sin(a1), y1, rz1 * Math.cos(a1)],
      [rx0 * Math.sin(a1), y0, rz0 * Math.cos(a1)]
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a solid 3D elliptical ring (concourse walkway, outer wall, or roof halo).
 */
export function createEllipticalRingGeometry(params: {
  innerRx: number;
  innerRz: number;
  outerRx: number;
  outerRz: number;
  yBottom: number;
  yTop: number;
  startAngle?: number;
  endAngle?: number;
  segments?: number;
}): THREE.BufferGeometry {
  const {
    innerRx,
    innerRz,
    outerRx,
    outerRz,
    yBottom,
    yTop,
    startAngle = 0,
    endAngle = Math.PI * 2,
    segments = 72,
  } = params;

  const positions: number[] = [];
  const indices: number[] = [];
  const span = endAngle - startAngle;

  for (let i = 0; i < segments; i += 1) {
    const a0 = startAngle + (i / segments) * span;
    const a1 = startAngle + ((i + 1) / segments) * span;
    const sin0 = Math.sin(a0);
    const cos0 = Math.cos(a0);
    const sin1 = Math.sin(a1);
    const cos1 = Math.cos(a1);

    // Top face
    pushQuad(
      positions,
      indices,
      [innerRx * sin0, yTop, innerRz * cos0],
      [outerRx * sin0, yTop, outerRz * cos0],
      [outerRx * sin1, yTop, outerRz * cos1],
      [innerRx * sin1, yTop, innerRz * cos1]
    );

    // Bottom face
    pushQuad(
      positions,
      indices,
      [outerRx * sin0, yBottom, outerRz * cos0],
      [innerRx * sin0, yBottom, innerRz * cos0],
      [innerRx * sin1, yBottom, innerRz * cos1],
      [outerRx * sin1, yBottom, outerRz * cos1]
    );

    // Inner wall
    pushQuad(
      positions,
      indices,
      [innerRx * sin0, yBottom, innerRz * cos0],
      [innerRx * sin0, yTop, innerRz * cos0],
      [innerRx * sin1, yTop, innerRz * cos1],
      [innerRx * sin1, yBottom, innerRz * cos1]
    );

    // Outer wall
    pushQuad(
      positions,
      indices,
      [outerRx * sin0, yTop, outerRz * cos0],
      [outerRx * sin0, yBottom, outerRz * cos0],
      [outerRx * sin1, yBottom, outerRz * cos1],
      [outerRx * sin1, yTop, outerRz * cos1]
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates an elliptical flat floor plate geometry.
 */
export function createEllipticalFloorGeometry(
  rx: number,
  rz: number,
  segments = 72
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const x = rx * Math.sin(theta);
    const y = rz * Math.cos(theta);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geometry = new THREE.ShapeGeometry(shape, segments);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}
