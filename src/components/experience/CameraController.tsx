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
  const initializedMatrixRef = useRef(false);

  const { camera, size, gl } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const usableWidthRatio = size.width >= 1024 ? 0.8 : 1;

  const framing = useMemo(
    () => calculateVenueFraming(venue, 50, aspect, usableWidthRatio),
    [venue, aspect, usableWidthRatio]
  );

  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const focusedSectionId = useExperienceStore((s) => s.focusedSectionId);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const cameraOwnership = useExperienceStore((s) => s.cameraOwnership);
  const resetViewNonce = useExperienceStore((s) => s.resetViewNonce);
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
    cam.updateProjectionMatrix();
  }, [camera, framing]);

  const animateCameraTo = (
    toPos: [number, number, number],
    toTarget: [number, number, number],
    duration = 0.75
  ) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    setCameraOwnership("SECTION_TRANSITION");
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
        setCameraOwnership("USER_CONTROLLED");
      },
    });
  };

  // Initialize OrbitControls pose cleanly on entering Seat Matrix or Seat Preview
  useEffect(() => {
    const controls = controlsRef.current;

    if (previewSeatId) {
      const seat = seatMap.get(previewSeatId);
      if (!seat || !controls) return;
      scrollTimelineState.isSeatPreviewActive = true;

      const eye = new THREE.Vector3(...seat.previewCameraPosition);
      const look = new THREE.Vector3(...seat.previewLookAt);
      const dir = look.clone().sub(eye).normalize();
      const pivot = eye.clone().addScaledVector(dir, 0.25);

      camera.position.copy(eye);
      controls.target.copy(pivot);
      controls.update();
      return;
    }

    scrollTimelineState.isSeatPreviewActive = false;

    if (isMatrixInteractive && controls) {
      if (!initializedMatrixRef.current) {
        camera.position.set(...framing.matrixView.position);
        controls.target.set(...framing.matrixView.target);
        controls.update();
        initializedMatrixRef.current = true;
      }
    } else {
      initializedMatrixRef.current = false;
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
      }
    }
  }, [camera, framing, isMatrixInteractive, previewSeatId, seatMap]);

  // Smooth GSAP section zoom (Level 1 <-> Level 2)
  useEffect(() => {
    if (!isMatrixInteractive || previewSeatId) return;
    if (focusedSectionId === lastFocusedSectionRef.current) return;
    lastFocusedSectionRef.current = focusedSectionId;

    if (!focusedSectionId) {
      animateCameraTo(
        framing.matrixView.position,
        framing.matrixView.target,
        0.7
      );
      return;
    }

    const sec = sectionMap.get(focusedSectionId);
    if (!sec) return;
    const secSeats = seatsBySection.get(focusedSectionId) ?? [];
    const targetPose = calculateSectionFocusFraming(sec, secSeats, 50, aspect);
    animateCameraTo(targetPose.position, targetPose.target, 0.78);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect, focusedSectionId, isMatrixInteractive, previewSeatId]);

  // Reset View button
  useEffect(() => {
    if (resetViewNonce === lastResetRef.current) return;
    lastResetRef.current = resetViewNonce;
    if (!isMatrixInteractive || previewSeatId) return;
    lastFocusedSectionRef.current = null;
    animateCameraTo(
      framing.matrixView.position,
      framing.matrixView.target,
      0.65
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetViewNonce]);

  // Zoom In / Zoom Out toolbar buttons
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
    animateCameraTo(
      [nextPos.x, nextPos.y, nextPos.z],
      [controls.target.x, controls.target.y, controls.target.z],
      0.32
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomNonce]);

  // Seamless reverse-scroll handoff:
  // If user wheels UP while at full-map zoom-out (and not focused inside a section),
  // hand scroll ownership back to the page so reverse scrolling reverses the stadium cutaway.
  useEffect(() => {
    if (!isMatrixInteractive || previewSeatId) return;
    const dom = gl.domElement;

    const onWheelCapture = (e: WheelEvent) => {
      if (e.deltaY >= 0 || focusedSectionId) return;
      const controls = controlsRef.current;
      if (!controls) return;
      const dist = camera.position.distanceTo(controls.target);
      if (dist >= framing.matrixView.distance * 0.92) {
        // Let page scroll reverse smoothly instead of trapping the user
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

  // Authoritative single camera owner frame loop
  useFrame(() => {
    if (cameraOwnership === "SCROLL_CONTROLLED") {
      const [px, py, pz] = scrollTimelineState.cameraPos;
      const [tx, ty, tz] = scrollTimelineState.cameraTarget;
      camera.position.set(px, py, pz);
      targetVec.current.set(tx, ty, tz);
      camera.lookAt(targetVec.current);
      return;
    }

    const controls = controlsRef.current;
    if (controls && cameraOwnership === "USER_CONTROLLED") {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -48, 48);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -54, 54);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 24);
      if (camera.position.y < 6) camera.position.y = 6;
    }
  });

  if (!isMatrixInteractive && !previewSeatId) {
    return null;
  }

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={
        cameraOwnership === "USER_CONTROLLED" ||
        cameraOwnership === "SEAT_PREVIEW"
      }
      enableDamping
      dampingFactor={0.08}
      enableZoom={!previewSeatId}
      enablePan={!previewSeatId}
      minDistance={previewSeatId ? 0.2 : 12}
      maxDistance={
        previewSeatId ? 0.35 : Math.max(260, framing.matrixView.distance * 1.45)
      }
      minPolarAngle={previewSeatId ? 0.65 : 0.08}
      maxPolarAngle={previewSeatId ? Math.PI * 0.62 : Math.PI * 0.42}
      rotateSpeed={previewSeatId ? -0.45 : 0.65}
    />
  );
}
