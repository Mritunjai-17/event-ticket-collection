"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import * as THREE from "three";
import { useExperienceStore } from "@/store/experienceStore";
import type { ExperienceStateId } from "@/types/booking";
import type { VenueConfiguration } from "@/types/venue";
import {
  buildCinematicStadiumCurves,
  calculateVenueFraming,
} from "@/utils/calculateVenueFraming";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

gsap.registerPlugin(ScrollTrigger);

interface MasterScrollTimelineProps {
  trackRef: React.RefObject<HTMLDivElement | null>;
  venue: VenueConfiguration;
  onLenisReady: (lenis: Lenis | null) => void;
}

function stateForProgress(p: number): ExperienceStateId {
  if (p < 0.12) return "VENUE_OVERVIEW";
  if (p < 0.32) return "VENUE_APPROACH";
  if (p < 0.55) return "ENTER_STADIUM";
  if (p < 0.89) return "MATRIX_REVEAL";
  return "MATRIX_READY";
}

export function MasterScrollTimeline({
  trackRef,
  venue,
  onLenisReady,
}: MasterScrollTimelineProps) {
  const isVenueReady = useExperienceStore((s) => s.isVenueReady);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const standExploreSectionId = useExperienceStore(
    (s) => s.standExploreSectionId
  );
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );
  const setExperienceState = useExperienceStore((s) => s.setExperienceState);
  const setCameraOwnership = useExperienceStore((s) => s.setCameraOwnership);
  const setMatrixInteractive = useExperienceStore((s) => s.setMatrixInteractive);
  const focusSection = useExperienceStore((s) => s.focusSection);

  useEffect(() => {
    const lenisInst = (window as unknown as { __eventraLenis?: Lenis })
      .__eventraLenis;
    if (!lenisInst) return;
    if (
      previewSeatId ||
      standExploreSectionId ||
      (isMatrixInteractive && scrollTimelineState.progress >= 0.9)
    ) {
      lenisInst.stop();
    } else {
      lenisInst.start();
    }
  }, [isMatrixInteractive, previewSeatId, standExploreSectionId]);

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl || !isVenueReady) return;

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const usableWidthRatio = window.innerWidth >= 1024 ? 0.8 : 1;
    const framing = calculateVenueFraming(venue, 52, aspect, usableWidthRatio);
    const { positionCurve, targetCurve } = buildCinematicStadiumCurves(
      venue,
      framing
    );

    scrollTimelineState.progress = 0;
    scrollTimelineState.outerOpacity = 1;
    scrollTimelineState.crowdOpacity = 1;
    scrollTimelineState.matrixMix = 0;
    scrollTimelineState.stageDim = 0;
    scrollTimelineState.cameraPos = [...framing.overview.position];
    scrollTimelineState.cameraTarget = [...framing.overview.target];
    scrollTimelineState.isSeatPreviewActive = false;

    const lenis = new Lenis({
      smoothWheel: !prefersReducedMotion,
      lerp: prefersReducedMotion ? 1 : 0.1,
    });
    (window as unknown as { __eventraLenis?: Lenis }).__eventraLenis = lenis;
    onLenisReady(lenis);

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const tmpPos = new THREE.Vector3();
    const tmpTarget = new THREE.Vector3();
    const proxy = { curveT: 0, outerOpacity: 1, crowdOpacity: 1, matrixMix: 0, stageDim: 0 };

    const syncState = () => {
      const t = THREE.MathUtils.clamp(proxy.curveT, 0, 1);
      positionCurve.getPointAt(t, tmpPos);
      targetCurve.getPointAt(t, tmpTarget);
      scrollTimelineState.cameraPos[0] = tmpPos.x;
      scrollTimelineState.cameraPos[1] = tmpPos.y;
      scrollTimelineState.cameraPos[2] = tmpPos.z;
      scrollTimelineState.cameraTarget[0] = tmpTarget.x;
      scrollTimelineState.cameraTarget[1] = tmpTarget.y;
      scrollTimelineState.cameraTarget[2] = tmpTarget.z;
      scrollTimelineState.outerOpacity = proxy.outerOpacity;
      scrollTimelineState.crowdOpacity = proxy.crowdOpacity;
      scrollTimelineState.matrixMix = proxy.matrixMix;
      scrollTimelineState.stageDim = proxy.stageDim;
    };

    let lastState: ExperienceStateId = "VENUE_OVERVIEW";
    let lastInteractive = false;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: syncState,
        scrollTrigger: {
          trigger: trackEl,
          start: "top top",
          end: "bottom bottom",
          scrub: prefersReducedMotion ? false : 0.45,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            scrollTimelineState.progress = p;
            const interactive = p >= 0.9;
            const nextState = stateForProgress(p);
            const store = useExperienceStore.getState();

            if (nextState !== lastState) {
              lastState = nextState;
              if (
                !(
                  interactive &&
                  (store.focusedSectionId !== null || store.previewSeatId !== null)
                )
              ) {
                setExperienceState(nextState);
              }
            }

            if (interactive !== lastInteractive) {
              lastInteractive = interactive;
              setMatrixInteractive(interactive);
              if (interactive) {
                setCameraOwnership("MATRIX_OVERVIEW");
              } else {
                focusSection(null);
                setCameraOwnership(
                  p <= 0.03 ? "STADIUM_OVERVIEW" : "CINEMATIC_SCROLL"
                );
              }
            } else if (
              !interactive &&
              !store.standExploreSectionId &&
              !store.previewSeatId
            ) {
              const desired =
                p <= 0.03 ? "STADIUM_OVERVIEW" : "CINEMATIC_SCROLL";
              if (store.cameraOwnership !== desired) {
                setCameraOwnership(desired);
              }
            }
          },
        },
      });

      // Continuous spline flight across Phases 01-04 arriving at Shot D cleanly BEFORE handoff (0 -> 0.88)
      tl.to(proxy, { curveT: 1, duration: 0.88 }, 0);
      // Fade outer obstructive facade & roof smoothly after interior fly-in (0.48 -> 0.68)
      tl.to(proxy, { outerOpacity: 0, duration: 0.2 }, 0.48);
      // Fade simulated live audience during Seating Reveal (0.56 -> 0.76)
      tl.to(proxy, { crowdOpacity: 0, duration: 0.2 }, 0.56);
      // Reveal category seating matrix & soften concert beams (0.58 -> 0.82)
      tl.to(proxy, { matrixMix: 1, stageDim: 1, duration: 0.24 }, 0.58);
      // Dwell in settled Shot D pose cleanly through handoff (0.88 -> 1.0)
      tl.to(proxy, { matrixMix: 1, duration: 0.12 }, 0.88);
    }, trackRef);

    ScrollTrigger.refresh();

    const st = ScrollTrigger.getAll().at(-1);
    if (st && st.progress >= 0.9) {
      scrollTimelineState.progress = st.progress;
      scrollTimelineState.outerOpacity = 0;
      scrollTimelineState.crowdOpacity = 0;
      scrollTimelineState.matrixMix = 1;
      scrollTimelineState.stageDim = 1;
      setMatrixInteractive(true);
      setCameraOwnership("MATRIX_OVERVIEW");
      setExperienceState("MATRIX_READY");
    }

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete (window as unknown as { __eventraLenis?: Lenis }).__eventraLenis;
      onLenisReady(null);
    };
  }, [
    focusSection,
    isVenueReady,
    onLenisReady,
    prefersReducedMotion,
    setCameraOwnership,
    setExperienceState,
    setMatrixInteractive,
    trackRef,
    venue,
  ]);

  return null;
}
