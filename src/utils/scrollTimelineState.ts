/**
 * Mutable high-frequency animation state shared between the single authoritative
 * GSAP ScrollTrigger master timeline and Three.js `useFrame` loops.
 */
export const scrollTimelineState = {
  progress: 0, // 0..1 continuous scroll progress
  outerOpacity: 1, // 1 -> 0 during Architectural Cutaway (40-60%)
  matrixMix: 0, // 0 (neutral stadium upholstery) -> 1 (color-coded seat matrix)
  stageDim: 0, // 0 -> 1 balancing lights during matrix
  cameraPos: [70, 56, 88] as [number, number, number],
  cameraTarget: [0, 3.5, 0] as [number, number, number],
  isSeatPreviewActive: false,
};
