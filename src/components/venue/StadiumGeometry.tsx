"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VenueConfiguration } from "@/types/venue";
import {
  createEllipticalFloorGeometry,
  createEllipticalRingGeometry,
} from "@/utils/generateStadiumGeometry";
import { getArenaTextures } from "@/utils/proceduralTextures";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface StadiumGeometryProps {
  venue: VenueConfiguration;
}

const RIB_COUNT = 32;
const TUNNEL_COUNT = 12;

export function StadiumGeometry({ venue }: StadiumGeometryProps) {
  const outerArchitectureGroupRef = useRef<THREE.Group>(null);
  const roofGroupRef = useRef<THREE.Group>(null);
  const outerMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ribMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const roofMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ribsRef = useRef<THREE.InstancedMesh>(null);
  const tunnelsRef = useRef<THREE.InstancedMesh>(null);

  const textures = useMemo(() => getArenaTextures(), []);
  const { floorRadiusX, floorRadiusZ, outerRadiusX, outerRadiusZ, wallHeight } =
    venue.dimensions;

  const floorGeom = useMemo(
    () =>
      createEllipticalFloorGeometry(floorRadiusX + 1.5, floorRadiusZ + 1.5, 64),
    [floorRadiusX, floorRadiusZ]
  );

  const floorCurbGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: floorRadiusX - 0.1,
        innerRz: floorRadiusZ - 0.1,
        outerRx: floorRadiusX + 1.1,
        outerRz: floorRadiusZ + 1.1,
        yBottom: 0,
        yTop: 0.45,
        segments: 64,
      }),
    [floorRadiusX, floorRadiusZ]
  );

  const concourseRing = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: floorRadiusX + 11.8,
        innerRz: floorRadiusZ + 11.8,
        outerRx: floorRadiusX + 14.5,
        outerRz: floorRadiusZ + 14.5,
        yBottom: 7.4,
        yTop: 9.8,
        segments: 64,
      }),
    [floorRadiusX, floorRadiusZ]
  );

  const lowerRailGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: floorRadiusX + 0.6,
        innerRz: floorRadiusZ + 0.6,
        outerRx: floorRadiusX + 0.8,
        outerRz: floorRadiusZ + 0.8,
        yBottom: 2.3,
        yTop: 2.46,
        startAngle: -2.1,
        endAngle: 2.1,
        segments: 48,
      }),
    [floorRadiusX, floorRadiusZ]
  );

  const upperRailGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: floorRadiusX + 14.0,
        innerRz: floorRadiusZ + 14.0,
        outerRx: floorRadiusX + 14.2,
        outerRz: floorRadiusZ + 14.2,
        yBottom: 10.6,
        yTop: 10.76,
        startAngle: -2.15,
        endAngle: 2.15,
        segments: 48,
      }),
    [floorRadiusX, floorRadiusZ]
  );

  const outerWallGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 3.2,
        innerRz: outerRadiusZ - 3.2,
        outerRx: outerRadiusX,
        outerRz: outerRadiusZ,
        yBottom: 0,
        yTop: wallHeight * 0.78,
        segments: 64,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  const roofCantileverGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 4.8,
        innerRz: outerRadiusZ - 4.8,
        outerRx: outerRadiusX + 1.0,
        outerRz: outerRadiusZ + 1.0,
        yBottom: wallHeight * 0.78,
        yTop: wallHeight * 0.78 + 1.6,
        segments: 64,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  const roofTrimGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 5.0,
        innerRz: outerRadiusZ - 5.0,
        outerRx: outerRadiusX - 4.65,
        outerRz: outerRadiusZ - 4.65,
        yBottom: wallHeight * 0.78 - 0.05,
        yTop: wallHeight * 0.78 + 0.2,
        segments: 64,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (ribsRef.current) {
      for (let i = 0; i < RIB_COUNT; i += 1) {
        const theta = (i / RIB_COUNT) * Math.PI * 2;
        dummy.position.set(
          (outerRadiusX - 2.2) * Math.sin(theta),
          wallHeight * 0.39,
          (outerRadiusZ - 2.2) * Math.cos(theta)
        );
        dummy.rotation.set(0, theta, 0);
        dummy.updateMatrix();
        ribsRef.current.setMatrixAt(i, dummy.matrix);
      }
      ribsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (tunnelsRef.current) {
      for (let i = 0; i < TUNNEL_COUNT; i += 1) {
        const theta = -1.9 + (i / (TUNNEL_COUNT - 1)) * 3.8;
        dummy.position.set(
          (floorRadiusX + 13.0) * Math.sin(theta),
          11.1,
          (floorRadiusZ + 13.0) * Math.cos(theta)
        );
        dummy.rotation.set(0, theta, 0);
        dummy.updateMatrix();
        tunnelsRef.current.setMatrixAt(i, dummy.matrix);
      }
      tunnelsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [floorRadiusX, floorRadiusZ, outerRadiusX, outerRadiusZ, wallHeight]);

  // Animate ONLY obstructive outer architecture and roof during Phase 03 cutaway
  useFrame(() => {
    const op = scrollTimelineState.outerOpacity;
    const isVisible = op > 0.02;
    const dropY = (1 - op) * -6.0;

    if (outerArchitectureGroupRef.current) {
      outerArchitectureGroupRef.current.visible = isVisible;
      outerArchitectureGroupRef.current.position.y = dropY;
    }
    if (roofGroupRef.current) {
      roofGroupRef.current.visible = isVisible;
      roofGroupRef.current.position.y = dropY;
    }

    const isFading = op < 0.99;
    const mats = [
      outerMatRef.current,
      ribMatRef.current,
      roofMatRef.current,
      trimMatRef.current,
    ];
    for (const mat of mats) {
      if (!mat) continue;
      mat.opacity = op;
      mat.transparent = isFading;
      mat.depthWrite = !isFading;
    }
  });

  return (
    <group name="venue-architecture-root">
      {/* Persistent Arena Floor */}
      <group name="floorGroup">
        <mesh geometry={floorGeom} position={[0, 0, 0]} receiveShadow>
          <meshStandardMaterial
            map={textures?.floorMap ?? null}
            roughnessMap={textures?.floorRoughness ?? null}
            color={venue.floorConfiguration.fieldColor}
            roughness={0.86}
            metalness={0.08}
          />
        </mesh>
        <mesh geometry={floorCurbGeom}>
          <meshStandardMaterial
            color="#434754"
            roughness={0.78}
            metalness={0.18}
          />
        </mesh>
      </group>

      {/* Persistent Interior Concourse, Aisles & Railings */}
      <group name="aisleGroup">
        <mesh geometry={concourseRing} receiveShadow>
          <meshStandardMaterial
            map={textures?.concreteMap ?? null}
            bumpMap={textures?.concreteBump ?? null}
            bumpScale={0.04}
            color="#4c515f"
            roughness={0.82}
            metalness={0.14}
          />
        </mesh>
        <mesh geometry={lowerRailGeom}>
          <meshStandardMaterial
            color="#7d8494"
            roughness={0.38}
            metalness={0.75}
          />
        </mesh>
        <mesh geometry={upperRailGeom}>
          <meshStandardMaterial
            color="#7d8494"
            roughness={0.38}
            metalness={0.75}
          />
        </mesh>
        <instancedMesh
          ref={tunnelsRef}
          args={[undefined, undefined, TUNNEL_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[2.8, 2.4, 2.0]} />
          <meshStandardMaterial
            color="#22252e"
            roughness={0.88}
            metalness={0.1}
          />
        </instancedMesh>
      </group>

      {/* Obstructive Outer Architecture (fades independently in Phase 03) */}
      <group ref={outerArchitectureGroupRef} name="outerArchitectureGroup">
        <mesh geometry={outerWallGeom}>
          <meshStandardMaterial
            ref={outerMatRef}
            map={textures?.concreteMap ?? null}
            color="#434855"
            roughness={0.82}
            metalness={0.18}
          />
        </mesh>

        <instancedMesh
          ref={ribsRef}
          args={[undefined, undefined, RIB_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1.35, wallHeight * 0.78 + 1.4, 3.6]} />
          <meshStandardMaterial
            ref={ribMatRef}
            color="#5a6172"
            roughness={0.62}
            metalness={0.38}
          />
        </instancedMesh>
      </group>

      {/* Perimeter Cantilever Roof Ring (fades independently in Phase 03) */}
      <group ref={roofGroupRef} name="roofGroup">
        <mesh geometry={roofCantileverGeom}>
          <meshStandardMaterial
            ref={roofMatRef}
            color="#525868"
            roughness={0.58}
            metalness={0.45}
          />
        </mesh>

        <mesh geometry={roofTrimGeom}>
          <meshStandardMaterial
            ref={trimMatRef}
            color={venue.lightingConfiguration.primaryColor}
            emissive={venue.lightingConfiguration.primaryColor}
            emissiveIntensity={0.45}
          />
        </mesh>
      </group>
    </group>
  );
}
