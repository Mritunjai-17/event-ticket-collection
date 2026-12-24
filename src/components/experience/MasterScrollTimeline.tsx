"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useExperienceStore } from "@/store/experienceStore";
import type { ExperienceStateId } from "@/types/booking";
import type { VenueConfiguration } from "@/types/venue";
import { calculateVenueFraming } from "@/utils/calculateVenueFraming";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

gsap.registerPlugin(ScrollTrigger);

interface MasterScrollTimelineProps {
  trackRef: React.RefObject<HTMLDivElement | null>;
  venue: VenueConfiguration;
  onLenisReady: (lenis: Lenis | null) => void;
}

function stateForProgress(p: number): ExperienceStateId {
  if (p < 0.15) return "VENUE_OVERVIEW";
  if (p < 0.4) return "VENUE_APPROACH";
  if (p < 0.6) return "ARCHITECTURAL_CUTAWAY";
  if (p < 0.85) return "MATRIX_REVEAL";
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
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );
  const setExperienceState = useExperienceStore((s) => s.setExperienceState);
  const setCameraOwnership = useExperienceStore((s) => s.setCameraOwnership);
  const setMatrixInteractive = useExperienceStore((s) => s.setMatrixInteractive);
  const focusSection = useExperienceStore((s) => s.focusSection);

  // Lock Lenis page scrolling ONLY after scroll reaches interactive matrix (>= 0.84)
  useEffect(() => {
    const lenisInst = (window as unknown as { __eventraLenis?: Lenis })
      .__eventraLenis;
    if (!lenisInst) return;
    if (previewSeatId || (isMatrixInteractive && scrollTimelineState.progress >= 0.84)) {
      lenisInst.stop();
    } else {
      lenisInst.start();
    }
  }, [isMatrixInteractive, previewSeatId]);

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl || !isVenueReady) return;

    const getFraming = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const usableWidthRatio = window.innerWidth >= 1024 ? 0.78 : 1;
      return calculateVenueFraming(venue, 50, aspect, usableWidthRatio);
    };

    const framing = getFraming();

    scrollTimelineState.progress = 0;
    scrollTimelineState.outerOpacity = 1;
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

    const camProxy = {
      px: framing.overview.position[0],
      py: framing.overview.position[1],
      pz: framing.overview.position[2],
      tx: framing.overview.target[0],
      ty: framing.overview.target[1],
      tz: framing.overview.target[2],
      outerOpacity: 1,
      matrixMix: 0,
      stageDim: 0,
    };

    const syncProxy = () => {
      scrollTimelineState.cameraPos[0] = camProxy.px;
      scrollTimelineState.cameraPos[1] = camProxy.py;
      scrollTimelineState.cameraPos[2] = camProxy.pz;
      scrollTimelineState.cameraTarget[0] = camProxy.tx;
      scrollTimelineState.cameraTarget[1] = camProxy.ty;
      scrollTimelineState.cameraTarget[2] = camProxy.tz;
      scrollTimelineState.outerOpacity = camProxy.outerOpacity;
      scrollTimelineState.matrixMix = camProxy.matrixMix;
      scrollTimelineState.stageDim = camProxy.stageDim;
    };

    let lastState: ExperienceStateId = "VENUE_OVERVIEW";
    let lastInteractive = false;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: syncProxy,
        scrollTrigger: {
          trigger: trackEl,
          start: "top top",
          end: "bottom bottom",
          scrub: prefersReducedMotion ? false : 0.45,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            scrollTimelineState.progress = p;
            const interactive = p >= 0.85;
            const nextState = stateForProgress(p);

            if (nextState !== lastState) {
              lastState = nextState;
              if (
                !(
                  interactive &&
                  useExperienceStore.getState().focusedSectionId !== null
                )
              ) {
                setExperienceState(nextState);
              }
            }

            if (interactive !== lastInteractive) {
              lastInteractive = interactive;
              setMatrixInteractive(interactive);
              if (interactive) {
                setCameraOwnership("USER_CONTROLLED");
              } else {
                focusSection(null);
                setCameraOwnership("SCROLL_CONTROLLED");
              }
            }
          },
        },
      });

      // Phase 01 (0 -> 0.15): Venue overview
      tl.to(
        camProxy,
        {
          px: framing.overview.position[0] * 0.94,
          py: framing.overview.position[1] * 0.97,
          pz: framing.overview.position[2] * 0.95,
          duration: 0.15,
        },
        0
      );

      // Phase 02 (0.15 -> 0.40): Stadium approach (outside wall, increasing elevation)
      tl.to(
        camProxy,
        {
          px: framing.approach.position[0],
          py: framing.approach.position[1],
          pz: framing.approach.position[2],
          tx: framing.approach.target[0],
          ty: framing.approach.target[1],
          tz: framing.approach.target[2],
          duration: 0.25,
        },
        0.15
      );

      // Phase 03 (0.40 -> 0.60): Architectural cutaway (only outer wall/roof fades)
      tl.to(
        camProxy,
        {
          px: framing.cutaway.position[0],
          py: framing.cutaway.position[1],
          pz: framing.cutaway.position[2],
          tx: framing.cutaway.target[0],
          ty: framing.cutaway.target[1],
          tz: framing.cutaway.target[2],
          outerOpacity: 0,
          stageDim: 0.75,
          duration: 0.2,
        },
        0.4
      );

      // Phase 04 (0.60 -> 0.85): Seat matrix reveal
      tl.to(
        camProxy,
        {
          px: framing.matrixView.position[0],
          py: framing.matrixView.position[1],
          pz: framing.matrixView.position[2],
          tx: framing.matrixView.target[0],
          ty: framing.matrixView.target[1],
          tz: framing.matrixView.target[2],
          matrixMix: 1,
          stageDim: 1,
          duration: 0.25,
        },
        0.6
      );

      // Phase 05 (0.85 -> 1.0): Stable interactive matrix
      tl.to(
        camProxy,
        {
          matrixMix: 1,
          duration: 0.15,
        },
        0.85
      );
    }, trackRef);

    ScrollTrigger.refresh();

    // Sync immediately if page was restored or navigated back at >0 scroll
    const st = ScrollTrigger.getAll().at(-1);
    if (st && st.progress >= 0.85) {
      scrollTimelineState.progress = st.progress;
      scrollTimelineState.outerOpacity = 0;
      scrollTimelineState.matrixMix = 1;
      scrollTimelineState.stageDim = 1;
      setMatrixInteractive(true);
      setCameraOwnership("USER_CONTROLLED");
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
