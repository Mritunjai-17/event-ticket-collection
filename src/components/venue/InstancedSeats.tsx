"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_TICKET_CATEGORIES } from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { SeatData } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";
import { getArenaTextures } from "@/utils/proceduralTextures";
import { createRealisticSeatGeometries } from "@/utils/seatGeometry";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

const NOOP_RAYCAST = () => null;

interface InstancedSeatsProps {
  seats: SeatData[];
  categories: ShowTicketCategory[];
}

const NATURAL_CHARCOAL = new THREE.Color("#4f5666");
const NATURAL_NAVY = new THREE.Color("#424a5d");
const NATURAL_VIP = new THREE.Color("#665c4c");
const DIM_COLOR = new THREE.Color("#2b2e37");
const WHITE_COLOR = new THREE.Color("#FFFFFF");
const SELECTED_COLOR = new THREE.Color("#E85336");
const UNAVAILABLE_COLOR = new THREE.Color("#464954");

export function InstancedSeats({ seats, categories }: InstancedSeatsProps) {
  const upholsteryRef = useRef<THREE.InstancedMesh>(null);
  const frameRef = useRef<THREE.InstancedMesh>(null);
  const upholsteryMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lastMatrixMixRef = useRef(-1);
  const lastPreviewActiveRef = useRef(false);
  const lastHoverIndexRef = useRef<number | null>(null);
  const pointerDownRef = useRef({ x: 0, y: 0 });

  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const categoryFilter = useBookingStore((s) => s.categoryFilter);
  const maxPriceFilter = useBookingStore((s) => s.maxPriceFilter);
  const sectionFilter = useBookingStore((s) => s.sectionFilter);
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);
  const toggleSeatSelection = useBookingStore((s) => s.toggleSeatSelection);

  const focusedSectionId = useExperienceStore((s) => s.focusedSectionId);
  const focusSection = useExperienceStore((s) => s.focusSection);
  const setInspectedSeat = useExperienceStore((s) => s.setInspectedSeat);
  const hoveredSeatId = useExperienceStore((s) => s.hoveredSeatId);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const setHoveredSeat = useExperienceStore((s) => s.setHoveredSeat);
  const setHoveredSection = useExperienceStore((s) => s.setHoveredSection);

  const textures = useMemo(() => getArenaTextures(), []);
  const { upholstery: upholsteryGeom, frame: frameGeom } = useMemo(
    () => createRealisticSeatGeometries(),
    []
  );

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, THREE.Color>();
    for (const [id, fallback] of Object.entries(DEFAULT_TICKET_CATEGORIES)) {
      map.set(id, new THREE.Color(fallback.color));
    }
    for (const c of categories) {
      map.set(c.id, new THREE.Color(c.color));
    }
    return map;
  }, [categories]);

  const applyInstanceTransforms = (scaleFactor: number) => {
    const mesh = upholsteryRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < seats.length; i += 1) {
      const seat = seats[i];
      dummy.position.set(
        seat.worldPosition[0],
        seat.worldPosition[1],
        seat.worldPosition[2]
      );
      dummy.rotation.set(0, seat.orientationY, 0);
      dummy.scale.set(scaleFactor, 1.15, scaleFactor);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (frameRef.current) {
        frameRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    if (frameRef.current) {
      frameRef.current.instanceMatrix.needsUpdate = true;
      frameRef.current.computeBoundingSphere();
    }
  };

  useEffect(() => {
    const mesh = upholsteryRef.current;
    if (!mesh) return;

    applyInstanceTransforms(1.16);

    if (!mesh.instanceColor || mesh.instanceColor.count !== seats.length) {
      mesh.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(seats.length * 3).fill(0.45),
        3
      );
      if (upholsteryMatRef.current) {
        upholsteryMatRef.current.needsUpdate = true;
      }
    }

    lastMatrixMixRef.current = -1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seats, graphicsQuality]);

  const applySeatColors = (mixFactor: number, isPreview: boolean) => {
    const mesh = upholsteryRef.current;
    if (!mesh || !mesh.instanceColor) return;

    const selectedSet = new Set(selectedSeatIds);
    const naturalCol = new THREE.Color();
    const matrixCol = new THREE.Color();
    const finalCol = new THREE.Color();

    for (let i = 0; i < seats.length; i += 1) {
      const seat = seats[i];
      const isSelected = selectedSet.has(seat.id);
      const isHovered = seat.id === hoveredSeatId;
      const isUnavailable = seat.availability !== "AVAILABLE";

      if (seat.category === "VVIP" || seat.category === "VIP") {
        naturalCol.copy(NATURAL_VIP);
      } else if (seat.category === "GOLD" || seat.category === "PREMIUM") {
        naturalCol.copy(NATURAL_NAVY);
      } else {
        naturalCol.copy(NATURAL_CHARCOAL);
      }

      if (isSelected) {
        matrixCol.copy(SELECTED_COLOR);
      } else if (isUnavailable) {
        matrixCol.copy(UNAVAILABLE_COLOR);
      } else {
        matrixCol.copy(categoryColorMap.get(seat.category) ?? NATURAL_CHARCOAL);
      }

      const activeSec = focusedSectionId ?? sectionFilter;
      const filteredOut =
        !isPreview &&
        ((categoryFilter && seat.category !== categoryFilter) ||
          (maxPriceFilter !== null && seat.price > maxPriceFilter) ||
          (activeSec && seat.sectionId !== activeSec));

      if (filteredOut && !isSelected) {
        matrixCol.lerp(DIM_COLOR, 0.72);
      }

      if (isPreview) {
        // Realistic upholstery in Seat Preview with subtle accent on user's selected seats
        finalCol.copy(naturalCol);
        if (isSelected) finalCol.lerp(SELECTED_COLOR, 0.55);
      } else if (isSelected) {
        finalCol.copy(SELECTED_COLOR);
      } else {
        finalCol.lerpColors(naturalCol, matrixCol, mixFactor);
      }

      if (!isPreview && isHovered && !isUnavailable && mixFactor > 0.45) {
        finalCol.lerp(WHITE_COLOR, 0.55);
      }

      mesh.setColorAt(i, finalCol);
    }

    mesh.instanceColor.needsUpdate = true;
  };

  useEffect(() => {
    const isPreview = Boolean(previewSeatId);
    const mix = isPreview ? 0 : scrollTimelineState.matrixMix;
    applySeatColors(mix, isPreview);
    lastMatrixMixRef.current = mix;
    lastPreviewActiveRef.current = isPreview;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    seats,
    selectedSeatIds,
    hoveredSeatId,
    categoryFilter,
    maxPriceFilter,
    sectionFilter,
    focusedSectionId,
    previewSeatId,
    categoryColorMap,
  ]);

  useFrame(() => {
    const isPreview = scrollTimelineState.isSeatPreviewActive;
    const targetMix = isPreview ? 0 : scrollTimelineState.matrixMix;
    if (
      Math.abs(targetMix - lastMatrixMixRef.current) > 0.015 ||
      isPreview !== lastPreviewActiveRef.current
    ) {
      applySeatColors(targetMix, isPreview);
      applyInstanceTransforms(1.16 + targetMix * 0.36);
      lastMatrixMixRef.current = targetMix;
      lastPreviewActiveRef.current = isPreview;
    }
  });

  const seatsInteractive = isMatrixInteractive && !previewSeatId;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!seatsInteractive || e.instanceId === undefined) return;
    e.stopPropagation();
    if (lastHoverIndexRef.current === e.instanceId) return;
    lastHoverIndexRef.current = e.instanceId;
    const seat = seats[e.instanceId];
    if (!seat) return;

    setHoveredSection(seat.sectionId);
    if (focusedSectionId) {
      setHoveredSeat(seat.id);
      document.body.style.cursor =
        seat.availability === "AVAILABLE" ? "pointer" : "not-allowed";
    } else {
      setHoveredSeat(null);
      document.body.style.cursor = "pointer";
    }
  };

  const handlePointerOut = () => {
    if (!seatsInteractive) return;
    lastHoverIndexRef.current = null;
    setHoveredSeat(null);
    setHoveredSection(null);
    document.body.style.cursor = "auto";
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!seatsInteractive || e.instanceId === undefined) return;
    const dist = Math.hypot(
      e.clientX - pointerDownRef.current.x,
      e.clientY - pointerDownRef.current.y
    );
    if (dist > 6) return;

    e.stopPropagation();
    const seat = seats[e.instanceId];
    if (!seat) return;

    if (!focusedSectionId || focusedSectionId !== seat.sectionId) {
      focusSection(seat.sectionId);
      setSectionFilter(seat.sectionId);
      return;
    }

    setInspectedSeat(seat.id);
    toggleSeatSelection(seat);
  };

  return (
    <group name="seatInstancesGroup">
      <instancedMesh
        ref={upholsteryRef}
        args={[upholsteryGeom, undefined, seats.length]}
        frustumCulled={false}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
        raycast={
          seatsInteractive
            ? THREE.InstancedMesh.prototype.raycast
            : NOOP_RAYCAST
        }
      >
        <meshStandardMaterial
          ref={upholsteryMatRef}
          bumpMap={textures?.fabricBump ?? null}
          bumpScale={0.012}
          roughness={0.72}
          metalness={0.06}
        />
      </instancedMesh>

      {graphicsQuality !== "LOW" && (
        <instancedMesh
          ref={frameRef}
          args={[frameGeom, undefined, seats.length]}
          frustumCulled={false}
          raycast={() => null}
        >
          <meshStandardMaterial
            color="#262932"
            roughness={0.48}
            metalness={0.62}
          />
        </instancedMesh>
      )}
    </group>
  );
}
