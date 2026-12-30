"use client";

import { useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_TICKET_CATEGORIES } from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import {
  createSectionOverlayGeometry,
  createSteppedSectionGeometry,
} from "@/utils/generateStadiumGeometry";
import {
  getArenaTextures,
  getSectionSignTexture,
} from "@/utils/proceduralTextures";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

const NOOP_RAYCAST = () => null;

interface SeatingTiersProps {
  venue: VenueConfiguration;
  sections: GeneratedSectionSummary[];
  categories: ShowTicketCategory[];
}

export function SeatingTiers({ sections, categories }: SeatingTiersProps) {
  const labelsGroupRef = useRef<THREE.Group>(null);
  const pointerDownRef = useRef({ x: 0, y: 0 });
  const textures = useMemo(() => getArenaTextures(), []);

  const sectionFilter = useBookingStore((s) => s.sectionFilter);
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);

  const focusedSectionId = useExperienceStore((s) => s.focusedSectionId);
  const standExploreSectionId = useExperienceStore(
    (s) => s.standExploreSectionId
  );
  const hoveredSectionId = useExperienceStore((s) => s.hoveredSectionId);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const enterStandExplore = useExperienceStore((s) => s.enterStandExplore);
  const focusSection = useExperienceStore((s) => s.focusSection);
  const setHoveredSection = useExperienceStore((s) => s.setHoveredSection);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const sectionMeshes = useMemo(() => {
    return sections.map((sec) => {
      const tpl = sec.template;
      const stepped = tpl.isFloorSection
        ? null
        : createSteppedSectionGeometry(tpl, 8);
      const overlay = createSectionOverlayGeometry(tpl, 8);
      const catInfo = categoryMap.get(sec.category);
      const fallbackInfo = DEFAULT_TICKET_CATEGORIES[sec.category];
      const labelTex = getSectionSignTexture(
        sec.code,
        catInfo?.label ?? fallbackInfo?.label ?? sec.category
      );

      return {
        sec,
        stepped,
        overlay,
        catColor: catInfo?.color ?? fallbackInfo?.color ?? "#3B82F6",
        labelTex,
      };
    });
  }, [sections, categoryMap]);

  useFrame(() => {
    if (!labelsGroupRef.current) return;
    labelsGroupRef.current.visible =
      (scrollTimelineState.matrixMix > 0.35 ||
        (!isMatrixInteractive &&
          hoveredSectionId !== null &&
          !standExploreSectionId)) &&
      !scrollTimelineState.isSeatPreviewActive;
  });

  const sectionsInteractive = !previewSeatId && !standExploreSectionId;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSectionClick = (
    e: ThreeEvent<MouseEvent>,
    sectionId: string
  ) => {
    if (!sectionsInteractive) return;
    // Ignore drag-to-pan releases
    const dist = Math.hypot(
      e.clientX - pointerDownRef.current.x,
      e.clientY - pointerDownRef.current.y
    );
    if (dist > 6) return;

    e.stopPropagation();
    if (isMatrixInteractive) {
      focusSection(sectionId);
      setSectionFilter(sectionId);
    } else {
      enterStandExplore(sectionId);
    }
  };

  return (
    <group name="seatingPlatformGroup">
      {sectionMeshes.map(({ sec, stepped, overlay, catColor }) => {
        const isFocused = focusedSectionId === sec.id || sectionFilter === sec.id;
        const isHovered = sectionsInteractive && hoveredSectionId === sec.id;

        return (
          <group key={sec.id}>
            {stepped && (
              <mesh
                geometry={stepped}
                receiveShadow
                onPointerDown={handlePointerDown}
                onPointerOver={(e) => {
                  if (!sectionsInteractive) return;
                  e.stopPropagation();
                  setHoveredSection(sec.id);
                  document.body.style.cursor = "pointer";
                }}
                onPointerOut={() => {
                  if (!sectionsInteractive) return;
                  if (
                    useExperienceStore.getState().hoveredSectionId === sec.id
                  ) {
                    setHoveredSection(null);
                  }
                  document.body.style.cursor = "auto";
                }}
                onClick={(e) => handleSectionClick(e, sec.id)}
                raycast={
                  sectionsInteractive
                    ? THREE.Mesh.prototype.raycast
                    : NOOP_RAYCAST
                }
              >
                <meshStandardMaterial
                  map={textures?.concreteMap ?? null}
                  bumpMap={textures?.concreteBump ?? null}
                  bumpScale={0.04}
                  color={isFocused ? "#555b6c" : isHovered ? "#4b5161" : "#3e4350"}
                  roughness={0.82}
                  metalness={0.12}
                />
              </mesh>
            )}

            {/* Floor section hit pad & luminous stand hover highlight */}
            <mesh
              geometry={overlay}
              onPointerDown={handlePointerDown}
              onPointerOver={(e) => {
                if (!sectionsInteractive) return;
                e.stopPropagation();
                setHoveredSection(sec.id);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                if (!sectionsInteractive) return;
                if (useExperienceStore.getState().hoveredSectionId === sec.id) {
                  setHoveredSection(null);
                }
                document.body.style.cursor = "auto";
              }}
              onClick={(e) => handleSectionClick(e, sec.id)}
              raycast={
                sectionsInteractive && !focusedSectionId
                  ? THREE.Mesh.prototype.raycast
                  : NOOP_RAYCAST
              }
            >
              <meshBasicMaterial
                color={isFocused ? "#E85336" : catColor}
                transparent
                opacity={
                  isFocused
                    ? 0.16
                    : isHovered
                      ? isMatrixInteractive
                        ? 0.28
                        : 0.42
                      : 0
                }
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}

      {/* Section Identification Labels (revealed during Matrix or active Stand hover) */}
      <group ref={labelsGroupRef} name="sectionLabelsGroup" visible={false}>
        {sectionMeshes.map(({ sec, labelTex }) =>
          labelTex &&
          focusedSectionId !== sec.id &&
          (scrollTimelineState.matrixMix > 0.35 ||
            hoveredSectionId === sec.id) ? (
            <mesh
              key={`lbl-${sec.id}`}
              position={[
                sec.centerPosition[0],
                sec.centerPosition[1] + 2.2,
                sec.centerPosition[2],
              ]}
              rotation={[-Math.PI / 2.5, 0, 0]}
              raycast={() => null}
            >
              <planeGeometry args={[5.6, 2.2]} />
              <meshBasicMaterial map={labelTex} transparent opacity={0.94} />
            </mesh>
          ) : null
        )}
      </group>
    </group>
  );
}
