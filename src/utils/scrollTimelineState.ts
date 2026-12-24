/**
 * Mutable high-frequency animation state shared between the authoritative
 * GSAP ScrollTrigger CatmullRomCurve3 timeline and Three.js `useFrame` loops.
 */
export const scrollTimelineState = {
  progress: 0, // 0..1 continuous scroll progress
  outerOpacity: 1, // 1 -> 0 during matrix transition
  crowdOpacity: 1, // 1 in live stadium & seat preview -> 0 in seat matrix
  matrixMix: 0, // 0 (natural upholstery) -> 1 (color-coded seat matrix)
  stageDim: 0, // 0 (live concert lighting) -> 1 (bright matrix readability)
  cameraPos: [70, 56, 88] as [number, number, number],
  cameraTarget: [0, 3.5, 0] as [number, number, number],
  isSeatPreviewActive: false,
};
