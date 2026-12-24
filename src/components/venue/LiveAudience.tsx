"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary } from "@/types/seat";
import type { EventTheme } from "@/types/event";
import type { VenueConfiguration } from "@/types/venue";
import { createSeededRandom } from "@/utils/seededRandom";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface LiveAudienceProps {
  venue: VenueConfiguration;
  sections: GeneratedSectionSummary[];
  theme: EventTheme;
}

interface AudienceAgent {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scaleY: number;
  phase: number;
  clothing: string;
  hasPhoneLight: boolean;
}

const CLOTHING_TONES = [
  "#343b4d",
  "#473d52",
  "#2f4254",
  "#544248",
  "#3d4452",
  "#5b5563",
];

/**
 * Optimized instanced live-event audience across the floor pit and bowl tiers.
 * Fades out smoothly during Matrix Reveal (Phase 04) and restores completely
 * during Seat Preview so seat perspectives show believable human depth.
 */
export function LiveAudience({ venue, sections, theme }: LiveAudienceProps) {
  const bodiesRef = useRef<THREE.InstancedMesh>(null);
  const bodiesMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);
  const lightsMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );

  const targetCount =
    graphicsQuality === "HIGH" ? 2100 : graphicsQuality === "MEDIUM" ? 1200 : 460;

  const audience = useMemo<AudienceAgent[]>(() => {
    const rng = createSeededRandom(20270815);
    const list: AudienceAgent[] = [];
    const focal = venue.stageConfiguration.stageFocalPoint;

    const floorPitCount =
      venue.venueType === "CONCERT" ? Math.floor(targetCount * 0.44) : 0;

    // 1. Concert standing floor pit near stage & runway (keep VIP/Floor seat boxes clear!)
    const floorSeatBoxes = sections
      .filter((s) => s.template.isFloorSection && s.template.floorBounds)
      .map((s) => s.template.floorBounds!);

    let attempts = 0;
    while (list.length < floorPitCount && attempts < floorPitCount * 7) {
      attempts += 1;
      const x = (rng() - 0.5) * 44;
      const z = -22 + rng() * 34.0;
      if (Math.abs(x) < 2.6 && z < -0.5) continue;
      if (Math.hypot(x, z + 3.5) < 5.0) continue;

      const insideSeatBlock = floorSeatBoxes.some(
        (b) =>
          x >= b.xMin - 1.2 &&
          x <= b.xMax + 1.2 &&
          z >= b.zMin - 1.2 &&
          z <= b.zMax + 1.2
      );
      if (insideSeatBlock) continue;

      list.push({
        x,
        y: 0,
        z,
        rotY: Math.atan2(focal[0] - x, focal[2] - z),
        scaleY: 0.92 + rng() * 0.28,
        phase: rng() * Math.PI * 2,
        clothing: CLOTHING_TONES[Math.floor(rng() * CLOTHING_TONES.length)],
        hasPhoneLight: rng() < 0.56,
      });
    }

    // 2. Populated bowl spectators (purely atmospheric event simulation)
    const bowlSections = sections.filter((s) => !s.template.isFloorSection);
    while (list.length < targetCount && bowlSections.length > 0) {
      const sec = bowlSections[Math.floor(rng() * bowlSections.length)];
      const tpl = sec.template;
      const r = Math.floor(rng() * tpl.rowCount);
      const s = Math.floor(rng() * tpl.seatsPerRow);
      const rx = tpl.innerRadiusX + r * tpl.rowDepth;
      const rz = tpl.innerRadiusZ + r * tpl.rowDepth;
      const span = tpl.endAngle - tpl.startAngle;
      const theta =
        tpl.startAngle + span * 0.08 + rng() * span * 0.84;
      const x = rx * Math.sin(theta);
      const z = rz * Math.cos(theta);
      const y = tpl.baseElevation + r * tpl.rowRise + 0.32;

      list.push({
        x,
        y,
        z,
        rotY: Math.atan2(focal[0] - x, focal[2] - z) + (rng() - 0.5) * 0.25,
        scaleY: 0.86 + rng() * 0.22,
        phase: rng() * Math.PI * 2,
        clothing: CLOTHING_TONES[Math.floor(rng() * CLOTHING_TONES.length)],
        hasPhoneLight: rng() < 0.48,
      });
      void s;
    }

    return list;
  }, [sections, targetCount, venue.stageConfiguration.stageFocalPoint, venue.venueType]);

  const litAgents = useMemo(
    () => audience.filter((a) => a.hasPhoneLight),
    [audience]
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    if (bodiesRef.current) {
      audience.forEach((a, i) => {
        dummy.position.set(a.x, a.y + a.scaleY * 0.7, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(1, a.scaleY, 1);
        dummy.updateMatrix();
        bodiesRef.current?.setMatrixAt(i, dummy.matrix);
        col.set(a.clothing);
        bodiesRef.current?.setColorAt(i, col);
      });
      bodiesRef.current.instanceMatrix.needsUpdate = true;
      if (bodiesRef.current.instanceColor) {
        bodiesRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (lightsRef.current) {
      const phonePalette = ["#fff3cf", "#ffd28a", "#f02daa", theme.primary, theme.secondary];
      litAgents.forEach((a, i) => {
        dummy.position.set(a.x + 0.14, a.y + a.scaleY * 1.48, a.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lightsRef.current?.setMatrixAt(i, dummy.matrix);
        col.set(phonePalette[i % phonePalette.length]);
        lightsRef.current?.setColorAt(i, col);
      });
      lightsRef.current.instanceMatrix.needsUpdate = true;
      if (lightsRef.current.instanceColor) {
        lightsRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [audience, litAgents, theme.primary, theme.secondary]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const op = scrollTimelineState.isSeatPreviewActive
      ? 1
      : scrollTimelineState.crowdOpacity;

    const visible = op > 0.03;
    if (bodiesRef.current) bodiesRef.current.visible = visible;
    if (lightsRef.current) lightsRef.current.visible = visible;

    if (bodiesMatRef.current) {
      bodiesMatRef.current.opacity = op;
      bodiesMatRef.current.transparent = op < 0.99;
    }
    if (lightsMatRef.current) {
      lightsMatRef.current.opacity = op * 0.9;
    }

    if (!visible || prefersReducedMotion || !lightsRef.current) return;

    const t = state.clock.getElapsedTime();
    for (let i = 0; i < litAgents.length; i += 1) {
      const a = litAgents[i];
      const lift = 0.07 * Math.sin(t * 2.2 + a.phase);
      dummy.position.set(a.x + 0.14, a.y + a.scaleY * 1.48 + lift, a.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lightsRef.current.setMatrixAt(i, dummy.matrix);
    }
    lightsRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="liveAudienceGroup">
      <instancedMesh
        ref={bodiesRef}
        args={[undefined, undefined, audience.length]}
        frustumCulled={false}
        raycast={() => null}
      >
        <capsuleGeometry args={[0.2, 0.9, 4, 6]} />
        <meshStandardMaterial
          ref={bodiesMatRef}
          roughness={0.64}
          metalness={0.08}
        />
      </instancedMesh>

      <instancedMesh
        ref={lightsRef}
        args={[undefined, undefined, litAgents.length]}
        frustumCulled={false}
        raycast={() => null}
      >
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshBasicMaterial ref={lightsMatRef} transparent opacity={0.95} />
      </instancedMesh>
    </group>
  );
}
