"use client";

import { useEffect, useMemo, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { VenueConfiguration } from "@/types/venue";
import {
  calculateSectionFocusFraming,
  calculateVenueFraming,
} from "@/utils/calculateVenueFraming";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface CameraControllerProps {
  venue: VenueConfiguration;
  seats: SeatData[];
  sections: GeneratedSectionSummary[];
}

export function CameraController({
  venue,
  seats,
  sections,
}: CameraControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const lastResetRef = useRef(0);
  const lastZoomIdRef = useRef(0);
  const lastFocusedSectionRef = useRef<string | null>(null);
  const lastPreviewSeatRef = useRef<string | null>(null);
  const lastStandExploreRef = useRef<string | null>(null);
  const initializedMatrixRef = useRef(false);
  const initializedOverviewRef = useRef(false);

  // Subtle cursor parallax in Stadium Overview (CINEMATIC_SCROLL)
  const cursorTargetRef = useRef({ x: 0, y: 0 });
  const cursorSmoothRef = useRef({ x: 0, y: 0 });

  // Restricted seat-level look-around state (active only in USER_LOOK_AROUND)
  const lookAnchorRef = useRef(new THREE.Vector3());
  const lookBaseEulerRef = useRef({ yaw: 0, pitch: 0 });
  const lookTargetOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const lookCurrentOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const lookDraggingRef = useRef(false);
  const lookLastPointerRef = useRef({ x: 0, y: 0 });

  const { camera, size, gl } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const usableWidthRatio = size.width >= 1024 ? 0.8 : 1;

  const framing = useMemo(
    () => calculateVenueFraming(venue, 52, aspect, usableWidthRatio),
    [venue, aspect, usableWidthRatio]
  );

  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const standExploreSectionId = useExperienceStore(
    (s) => s.standExploreSectionId
  );
  const focusedSectionId = useExperienceStore((s) => s.focusedSectionId);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const cameraOwnership = useExperienceStore((s) => s.cameraOwnership);
  const resetViewNonce = useExperienceStore((s) => s.resetViewNonce);
  const resetLookNonce = useExperienceStore((s) => s.resetLookNonce);
  const zoomNonce = useExperienceStore((s) => s.zoomNonce);
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );
  const setCameraOwnership = useExperienceStore((s) => s.setCameraOwnership);

  const seatMap = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);
  const sectionMap = useMemo(
    () => new Map(sections.map((s) => [s.id, s])),
    [sections]
  );

  const seatsBySection = useMemo(() => {
    const map = new Map<string, Array<[number, number, number]>>();
    for (const s of seats) {
      const list = map.get(s.sectionId);
      if (list) list.push(s.worldPosition);
      else map.set(s.sectionId, [s.worldPosition]);
    }
    return map;
  }, [seats]);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.near = framing.near;
    cam.far = framing.far;
    cam.fov = previewSeatId || standExploreSectionId ? 56 : 52;
    cam.updateProjectionMatrix();
  }, [camera, framing, previewSeatId, standExploreSectionId]);

  const killActiveTween = () => {
    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }
  };

  const animateOrbitCameraTo = (
    toPos: [number, number, number],
    toTarget: [number, number, number],
    duration = 0.78,
    endOwnership:
      | "STADIUM_OVERVIEW"
      | "MATRIX_OVERVIEW"
      | "SECTION_FOCUS" = "MATRIX_OVERVIEW"
  ) => {
    const controls = controlsRef.current;
    if (!controls) return;
    killActiveTween();

    const startPos = camera.position.clone();
    const endPos = new THREE.Vector3(...toPos);
    const startTarget = controls.target.clone();
    const endTarget = new THREE.Vector3(...toTarget);
    const state = { t: 0 };

    tweenRef.current = gsap.to(state, {
      t: 1,
      duration: prefersReducedMotion ? 0.05 : duration,
      ease: "power3.inOut",
      onUpdate: () => {
        camera.position.lerpVectors(startPos, endPos, state.t);
        controls.target.lerpVectors(startTarget, endTarget, state.t);
        camera.lookAt(controls.target);
        controls.update();
      },
      onComplete: () => {
        tweenRef.current = null;
        setCameraOwnership(endOwnership);
      },
    });
  };

  // Drag-based restricted look-around listeners for USER_LOOK_AROUND
  useEffect(() => {
    const dom = gl.domElement;

    const onDown = (e: PointerEvent) => {
      if (
        useExperienceStore.getState().cameraOwnership !== "USER_LOOK_AROUND" ||
        e.button !== 0
      ) {
        return;
      }
      lookDraggingRef.current = true;
      lookLastPointerRef.current = { x: e.clientX, y: e.clientY };
      dom.setPointerCapture(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (!lookDraggingRef.current) return;
      const dx = e.clientX - lookLastPointerRef.current.x;
      const dy = e.clientY - lookLastPointerRef.current.y;
      lookLastPointerRef.current = { x: e.clientX, y: e.clientY };

      const sens = 0.0032;
      lookTargetOffsetRef.current.yaw = THREE.MathUtils.clamp(
        lookTargetOffsetRef.current.yaw - dx * sens,
        -1.18,
        1.18
      );
      lookTargetOffsetRef.current.pitch = THREE.MathUtils.clamp(
        lookTargetOffsetRef.current.pitch - dy * sens,
        -0.36,
        0.62
      );
    };

    const onUp = (e: PointerEvent) => {
      if (!lookDraggingRef.current) return;
      lookDraggingRef.current = false;
      if (dom.hasPointerCapture(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    };

    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointercancel", onUp);
    return () => {
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointercancel", onUp);
    };
  }, [gl]);

  // Subtle normalized pointer tracking for overview cursor glide
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      cursorTargetRef.current.x =
        (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      cursorTargetRef.current.y =
        (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [prefersReducedMotion]);

  // Reset Look direction inside Seat Preview
  useEffect(() => {
    if (cameraOwnership !== "USER_LOOK_AROUND") return;
    lookTargetOffsetRef.current = { yaw: 0, pitch: 0 };
  }, [cameraOwnership, resetLookNonce]);

  // Collision-safe smooth transition INTO & OUT OF Virtual Seat Preview
  useEffect(() => {
    if (previewSeatId === lastPreviewSeatRef.current) return;
    const prevSeatId = lastPreviewSeatRef.current;
    lastPreviewSeatRef.current = previewSeatId;

    if (previewSeatId) {
      const seat = seatMap.get(previewSeatId);
      if (!seat) return;
      killActiveTween();
      scrollTimelineState.isSeatPreviewActive = true;
      setCameraOwnership("SEAT_PREVIEW");

      const startPos = camera.position.clone();
      const endPos = new THREE.Vector3(...seat.previewCameraPosition);
      const lookTarget = new THREE.Vector3(...seat.previewLookAt);

      const startQuat = camera.quaternion.clone();
      const targetMat = new THREE.Matrix4().lookAt(
        endPos,
        lookTarget,
        new THREE.Vector3(0, 1, 0)
      );
      const endQuat = new THREE.Quaternion().setFromRotationMatrix(targetMat);
      const endEuler = new THREE.Euler().setFromQuaternion(endQuat, "YXZ");

      // Lift arc midpoint slightly above adjacent seating rows when moving between distant seats
      const dist = startPos.distanceTo(endPos);
      const arcLift = dist > 20 ? 12 : dist > 3 ? 2.4 : 0.4;
      const midPos = startPos
        .clone()
        .lerp(endPos, 0.5)
        .add(new THREE.Vector3(0, arcLift, 0));

      const state = { t: 0 };
      tweenRef.current = gsap.to(state, {
        t: 1,
        duration: prefersReducedMotion ? 0.05 : dist > 20 ? 1.15 : 0.72,
        ease: "power3.inOut",
        onUpdate: () => {
          const t = state.t;
          const inv = 1 - t;
          camera.position.set(
            inv * inv * startPos.x + 2 * inv * t * midPos.x + t * t * endPos.x,
            inv * inv * startPos.y + 2 * inv * t * midPos.y + t * t * endPos.y,
            inv * inv * startPos.z + 2 * inv * t * midPos.z + t * t * endPos.z
          );
          camera.quaternion.slerpQuaternions(startQuat, endQuat, t);
        },
        onComplete: () => {
          tweenRef.current = null;
          lookAnchorRef.current.copy(endPos);
          lookBaseEulerRef.current = { yaw: endEuler.y, pitch: endEuler.x };
          lookTargetOffsetRef.current = { yaw: 0, pitch: 0 };
          lookCurrentOffsetRef.current = { yaw: 0, pitch: 0 };
          camera.position.copy(endPos);
          camera.quaternion.copy(endQuat);
          setCameraOwnership("USER_LOOK_AROUND");
        },
      });
      return;
    }

    // Returning from Seat Preview back to Stadium Overview, Seat Map, or Focused Section
    if (prevSeatId) {
      scrollTimelineState.isSeatPreviewActive = false;
      const store = useExperienceStore.getState();
      if (!store.isMatrixInteractive) {
        initializedOverviewRef.current = true;
        animateOrbitCameraTo(
          framing.overview.position,
          framing.overview.target,
          0.95,
          "STADIUM_OVERVIEW"
        );
        return;
      }
      if (focusedSectionId) {
        const sec = sectionMap.get(focusedSectionId);
        if (sec) {
          const secSeats = seatsBySection.get(focusedSectionId) ?? [];
          const pose = calculateSectionFocusFraming(sec, secSeats, 52, aspect);
          animateOrbitCameraTo(pose.position, pose.target, 0.9, "SECTION_FOCUS");
          return;
        }
      }
      animateOrbitCameraTo(
        framing.matrixView.position,
        framing.matrixView.target,
        0.9,
        "MATRIX_OVERVIEW"
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewSeatId]);

  // Smooth fly-in to a clicked Stand during Stadium Overview & glide back
  useEffect(() => {
    if (standExploreSectionId === lastStandExploreRef.current) return;
    const prevStandId = lastStandExploreRef.current;
    lastStandExploreRef.current = standExploreSectionId;

    if (previewSeatId || isMatrixInteractive) return;

    if (standExploreSectionId) {
      const secSeats = seats.filter((s) => s.sectionId === standExploreSectionId);
      const midSeat =
        secSeats[Math.floor(secSeats.length * 0.45)] ?? secSeats[0];
      if (!midSeat) return;

      killActiveTween();
      scrollTimelineState.isSeatPreviewActive = true;
      setCameraOwnership("SEAT_PREVIEW");

      const startPos = camera.position.clone();
      const endPos = new THREE.Vector3(
        midSeat.previewCameraPosition[0],
        midSeat.previewCameraPosition[1] + 0.55,
        midSeat.previewCameraPosition[2]
      );
      const lookTarget = new THREE.Vector3(...midSeat.previewLookAt);

      const startQuat = camera.quaternion.clone();
      const targetMat = new THREE.Matrix4().lookAt(
        endPos,
        lookTarget,
        new THREE.Vector3(0, 1, 0)
      );
      const endQuat = new THREE.Quaternion().setFromRotationMatrix(targetMat);
      const endEuler = new THREE.Euler().setFromQuaternion(endQuat, "YXZ");

      const dist = startPos.distanceTo(endPos);
      const midPos = startPos
        .clone()
        .lerp(endPos, 0.5)
        .add(new THREE.Vector3(0, dist > 25 ? 14 : 3.5, 0));

      const state = { t: 0 };
      tweenRef.current = gsap.to(state, {
        t: 1,
        duration: prefersReducedMotion ? 0.05 : 1.05,
        ease: "power3.inOut",
        onUpdate: () => {
          const t = state.t;
          const inv = 1 - t;
          camera.position.set(
            inv * inv * startPos.x + 2 * inv * t * midPos.x + t * t * endPos.x,
            inv * inv * startPos.y + 2 * inv * t * midPos.y + t * t * endPos.y,
            inv * inv * startPos.z + 2 * inv * t * midPos.z + t * t * endPos.z
          );
          camera.quaternion.slerpQuaternions(startQuat, endQuat, t);
        },
        onComplete: () => {
          tweenRef.current = null;
          lookAnchorRef.current.copy(endPos);
          lookBaseEulerRef.current = { yaw: endEuler.y, pitch: endEuler.x };
          lookTargetOffsetRef.current = { yaw: 0, pitch: 0 };
          lookCurrentOffsetRef.current = { yaw: 0, pitch: 0 };
          camera.position.copy(endPos);
          camera.quaternion.copy(endQuat);
          setCameraOwnership("USER_LOOK_AROUND");
        },
      });
      return;
    }

    if (prevStandId) {
      killActiveTween();
      scrollTimelineState.isSeatPreviewActive = false;
      const inOverviewTop = scrollTimelineState.progress <= 0.03;
      const startPos = camera.position.clone();
      const endPos = new THREE.Vector3(
        ...(inOverviewTop
          ? framing.overview.position
          : scrollTimelineState.cameraPos)
      );
      const endTarget = new THREE.Vector3(
        ...(inOverviewTop
          ? framing.overview.target
          : scrollTimelineState.cameraTarget)
      );
      const startQuat = camera.quaternion.clone();
      const targetMat = new THREE.Matrix4().lookAt(
        endPos,
        endTarget,
        new THREE.Vector3(0, 1, 0)
      );
      const endQuat = new THREE.Quaternion().setFromRotationMatrix(targetMat);
      const midPos = startPos
        .clone()
        .lerp(endPos, 0.5)
        .add(new THREE.Vector3(0, 16, 0));

      const state = { t: 0 };
      tweenRef.current = gsap.to(state, {
        t: 1,
        duration: prefersReducedMotion ? 0.05 : 0.9,
        ease: "power3.inOut",
        onUpdate: () => {
          const t = state.t;
          const inv = 1 - t;
          camera.position.set(
            inv * inv * startPos.x + 2 * inv * t * midPos.x + t * t * endPos.x,
            inv * inv * startPos.y + 2 * inv * t * midPos.y + t * t * endPos.y,
            inv * inv * startPos.z + 2 * inv * t * midPos.z + t * t * endPos.z
          );
          camera.quaternion.slerpQuaternions(startQuat, endQuat, t);
        },
        onComplete: () => {
          tweenRef.current = null;
          if (inOverviewTop) {
            initializedOverviewRef.current = true;
            if (controlsRef.current) {
              controlsRef.current.target.copy(endTarget);
              controlsRef.current.update();
            }
            setCameraOwnership("STADIUM_OVERVIEW");
          } else {
            setCameraOwnership("CINEMATIC_SCROLL");
          }
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standExploreSectionId]);

  // Initialize OrbitControls pose cleanly between Stadium Overview & Interactive Matrix
  useEffect(() => {
    const controls = controlsRef.current;
    if (previewSeatId || standExploreSectionId) return;

    if (isMatrixInteractive && controls) {
      initializedOverviewRef.current = false;
      if (!initializedMatrixRef.current) {
        camera.position.set(...framing.matrixView.position);
        controls.target.set(...framing.matrixView.target);
        controls.update();
        initializedMatrixRef.current = true;
      }
    } else if (!isMatrixInteractive && cameraOwnership === "STADIUM_OVERVIEW" && controls) {
      initializedMatrixRef.current = false;
      if (!initializedOverviewRef.current && !tweenRef.current) {
        camera.position.set(...framing.overview.position);
        controls.target.set(...framing.overview.target);
        controls.update();
        initializedOverviewRef.current = true;
      }
    } else if (!isMatrixInteractive && cameraOwnership === "CINEMATIC_SCROLL") {
      initializedMatrixRef.current = false;
      initializedOverviewRef.current = false;
      killActiveTween();
    }
  }, [
    camera,
    cameraOwnership,
    framing,
    isMatrixInteractive,
    previewSeatId,
    standExploreSectionId,
  ]);

  // Section-level zoom transition
  useEffect(() => {
    if (!isMatrixInteractive || previewSeatId) return;
    if (focusedSectionId === lastFocusedSectionRef.current) return;
    lastFocusedSectionRef.current = focusedSectionId;

    if (!focusedSectionId) {
      animateOrbitCameraTo(
        framing.matrixView.position,
        framing.matrixView.target,
        0.7,
        "MATRIX_OVERVIEW"
      );
      return;
    }

    const sec = sectionMap.get(focusedSectionId);
    if (!sec) return;
    const secSeats = seatsBySection.get(focusedSectionId) ?? [];
    const targetPose = calculateSectionFocusFraming(sec, secSeats, 52, aspect);
    animateOrbitCameraTo(
      targetPose.position,
      targetPose.target,
      0.78,
      "SECTION_FOCUS"
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect, focusedSectionId, isMatrixInteractive, previewSeatId]);

  // Reset Matrix View button
  useEffect(() => {
    if (resetViewNonce === lastResetRef.current) return;
    lastResetRef.current = resetViewNonce;
    if (!isMatrixInteractive || previewSeatId) return;
    lastFocusedSectionRef.current = null;
    animateOrbitCameraTo(
      framing.matrixView.position,
      framing.matrixView.target,
      0.65,
      "MATRIX_OVERVIEW"
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetViewNonce]);

  // Toolbar Zoom In / Zoom Out
  useEffect(() => {
    if (!zoomNonce || zoomNonce.id === lastZoomIdRef.current) return;
    lastZoomIdRef.current = zoomNonce.id;
    const controls = controlsRef.current;
    if (!controls || !isMatrixInteractive || previewSeatId) return;

    const offset = camera.position.clone().sub(controls.target);
    const nextLen = THREE.MathUtils.clamp(
      offset.length() * (zoomNonce.delta < 0 ? 0.78 : 1.26),
      12,
      Math.max(260, framing.matrixView.distance * 1.45)
    );
    offset.setLength(nextLen);
    const nextPos = controls.target.clone().add(offset);
    nextPos.y = Math.max(8, nextPos.y);
    animateOrbitCameraTo(
      [nextPos.x, nextPos.y, nextPos.z],
      [controls.target.x, controls.target.y, controls.target.z],
      0.32,
      focusedSectionId ? "SECTION_FOCUS" : "MATRIX_OVERVIEW"
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomNonce]);

  // Reverse-scroll handoff when wheeling UP from zoomed-out full map
  useEffect(() => {
    if (!isMatrixInteractive || previewSeatId) return;
    const dom = gl.domElement;

    const onWheelCapture = (e: WheelEvent) => {
      if (e.deltaY >= 0 || focusedSectionId) return;
      const controls = controlsRef.current;
      if (!controls) return;
      const dist = camera.position.distanceTo(controls.target);
      if (dist >= framing.matrixView.distance * 0.92) {
        e.stopPropagation();
        window.scrollBy({ top: e.deltaY * 1.2, behavior: "auto" });
      }
    };

    dom.addEventListener("wheel", onWheelCapture, { capture: true, passive: true });
    return () => {
      dom.removeEventListener("wheel", onWheelCapture, { capture: true });
    };
  }, [
    camera,
    focusedSectionId,
    framing.matrixView.distance,
    gl,
    isMatrixInteractive,
    previewSeatId,
  ]);

  const targetVec = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    if (cameraOwnership === "CINEMATIC_SCROLL") {
      const [px, py, pz] = scrollTimelineState.cameraPos;
      const [tx, ty, tz] = scrollTimelineState.cameraTarget;
      if (
        Number.isFinite(px) &&
        Number.isFinite(py) &&
        Number.isFinite(pz) &&
        Number.isFinite(tx) &&
        Number.isFinite(ty) &&
        Number.isFinite(tz)
      ) {
        const parallaxWeight =
          prefersReducedMotion || scrollTimelineState.progress > 0.72
            ? 0
            : 1 - scrollTimelineState.progress / 0.72;
        const damp = Math.min(1, delta * 4.2);
        cursorSmoothRef.current.x = THREE.MathUtils.lerp(
          cursorSmoothRef.current.x,
          cursorTargetRef.current.x * parallaxWeight,
          damp
        );
        cursorSmoothRef.current.y = THREE.MathUtils.lerp(
          cursorSmoothRef.current.y,
          cursorTargetRef.current.y * parallaxWeight,
          damp
        );

        camera.position.set(
          px + cursorSmoothRef.current.x * 5.2,
          py - cursorSmoothRef.current.y * 2.1,
          pz
        );
        targetVec.current.set(tx, ty, tz);
        camera.lookAt(targetVec.current);
      }
      return;
    }

    if (cameraOwnership === "USER_LOOK_AROUND") {
      const damp = prefersReducedMotion ? 1 : Math.min(1, delta * 12);
      lookCurrentOffsetRef.current.yaw = THREE.MathUtils.lerp(
        lookCurrentOffsetRef.current.yaw,
        lookTargetOffsetRef.current.yaw,
        damp
      );
      lookCurrentOffsetRef.current.pitch = THREE.MathUtils.lerp(
        lookCurrentOffsetRef.current.pitch,
        lookTargetOffsetRef.current.pitch,
        damp
      );

      camera.position.copy(lookAnchorRef.current);
      camera.quaternion.setFromEuler(
        new THREE.Euler(
          lookBaseEulerRef.current.pitch + lookCurrentOffsetRef.current.pitch,
          lookBaseEulerRef.current.yaw + lookCurrentOffsetRef.current.yaw,
          0,
          "YXZ"
        )
      );
      return;
    }

    const controls = controlsRef.current;
    if (
      controls &&
      (cameraOwnership === "MATRIX_OVERVIEW" ||
        cameraOwnership === "SECTION_FOCUS")
    ) {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -48, 48);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -54, 54);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 24);
      if (camera.position.y < 6) camera.position.y = 6;
    }
  });

    const orbitActive =
      !previewSeatId &&
      !standExploreSectionId &&
      (cameraOwnership === "STADIUM_OVERVIEW" ||
        cameraOwnership === "MATRIX_OVERVIEW" ||
        cameraOwnership === "SECTION_FOCUS");

    if (!orbitActive) {
      return null;
    }

    const isOverviewOrbit = cameraOwnership === "STADIUM_OVERVIEW";

    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={orbitActive}
        enableDamping
        dampingFactor={0.08}
        enableZoom
        enablePan={!isOverviewOrbit}
        minDistance={isOverviewOrbit ? 44 : 12}
        maxDistance={
          isOverviewOrbit
            ? Math.max(250, framing.overview.distance * 1.45)
            : Math.max(260, framing.matrixView.distance * 1.45)
        }
        minPolarAngle={isOverviewOrbit ? 0.14 : 0.08}
        maxPolarAngle={isOverviewOrbit ? Math.PI * 0.44 : Math.PI * 0.42}
        rotateSpeed={0.68}
      />
    );
}
