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

const RIB_COUNT = 44;
const TUNNEL_COUNT = 12;
const BOLLARD_COUNT = 18;
const FLOODPOD_COUNT = 20;

export function StadiumGeometry({ venue }: StadiumGeometryProps) {
  const outerArchitectureGroupRef = useRef<THREE.Group>(null);
  const roofGroupRef = useRef<THREE.Group>(null);
  const surroundingsGroupRef = useRef<THREE.Group>(null);
  const outerMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const glazingMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const facadeBandMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ribMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const roofMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trussMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ribsRef = useRef<THREE.InstancedMesh>(null);
  const roofTrussesRef = useRef<THREE.InstancedMesh>(null);
  const floodPodsRef = useRef<THREE.InstancedMesh>(null);
  const bollardsRef = useRef<THREE.InstancedMesh>(null);
  const tunnelsRef = useRef<THREE.InstancedMesh>(null);
  const stairsRef = useRef<THREE.InstancedMesh>(null);

  const textures = useMemo(() => getArenaTextures(), []);
  const { floorRadiusX, floorRadiusZ, outerRadiusX, outerRadiusZ, wallHeight } =
    venue.dimensions;

  const plazaGeom = useMemo(
    () =>
      createEllipticalFloorGeometry(outerRadiusX + 48, outerRadiusZ + 48, 48),
    [outerRadiusX, outerRadiusZ]
  );

  const plazaCurbGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX + 1.5,
        innerRz: outerRadiusZ + 1.5,
        outerRx: outerRadiusX + 6.0,
        outerRz: outerRadiusZ + 6.0,
        yBottom: 0,
        yTop: 0.35,
        segments: 64,
      }),
    [outerRadiusX, outerRadiusZ]
  );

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
        outerRx: floorRadiusX + 14.6,
        outerRz: floorRadiusZ + 14.6,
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
        startAngle: -2.15,
        endAngle: 2.15,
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
        startAngle: -2.2,
        endAngle: 2.2,
        segments: 48,
      }),
    [floorRadiusX, floorRadiusZ]
  );

  const outerWallGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 3.2,
        innerRz: outerRadiusZ - 3.2,
        outerRx: outerRadiusX - 0.5,
        outerRz: outerRadiusZ - 0.5,
        yBottom: 0,
        yTop: wallHeight * 0.58,
        segments: 72,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  // Sculpted glazed multi-level concourse facade sleeve outside structural wall
  const facadeGlazingGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 0.45,
        innerRz: outerRadiusZ - 0.45,
        outerRx: outerRadiusX + 0.15,
        outerRz: outerRadiusZ + 0.15,
        yBottom: 2.0,
        yTop: wallHeight * 0.54,
        segments: 72,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  // Warm illuminated architectural entrance podium band around exterior
  const facadeWarmBandGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 0.1,
        innerRz: outerRadiusZ - 0.1,
        outerRx: outerRadiusX + 0.65,
        outerRz: outerRadiusZ + 0.65,
        yBottom: 1.6,
        yTop: 2.35,
        segments: 64,
      }),
    [outerRadiusX, outerRadiusZ]
  );

  // Warm golden concourse crown & interior arena LED fascia ribbon
  const interiorRibbonGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: floorRadiusX + 11.6,
        innerRz: floorRadiusZ + 11.6,
        outerRx: floorRadiusX + 11.95,
        outerRz: floorRadiusZ + 11.95,
        yBottom: 8.35,
        yTop: 9.4,
        startAngle: -2.18,
        endAngle: 2.18,
        segments: 72,
      }),
    [floorRadiusX, floorRadiusZ]
  );

  // Warm golden stadium perimeter crown ring above upper stands
  const upperWarmCrownGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 7.9,
        innerRz: outerRadiusZ - 7.9,
        outerRx: outerRadiusX - 7.2,
        outerRz: outerRadiusZ - 7.2,
        yBottom: wallHeight * 0.58 - 0.45,
        yTop: wallHeight * 0.58 + 0.15,
        segments: 72,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  // Open-roof dark-steel outer tension ring & slim inner compression ring (replaces flat chunky collar)
  const roofCantileverGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 1.2,
        innerRz: outerRadiusZ - 1.2,
        outerRx: outerRadiusX + 0.9,
        outerRz: outerRadiusZ + 0.9,
        yBottom: wallHeight * 0.58,
        yTop: wallHeight * 0.58 + 0.9,
        segments: 72,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  const roofTrimGeom = useMemo(
    () =>
      createEllipticalRingGeometry({
        innerRx: outerRadiusX - 7.8,
        innerRz: outerRadiusZ - 7.8,
        outerRx: outerRadiusX - 7.35,
        outerRz: outerRadiusZ - 7.35,
        yBottom: wallHeight * 0.58 + 0.6,
        yTop: wallHeight * 0.58 + 1.0,
        segments: 72,
      }),
    [outerRadiusX, outerRadiusZ, wallHeight]
  );

  // Calculate radial aisle stair step instances between bowl sections
  const stairMatrices = useMemo(() => {
    const mats: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const bowlSections = venue.seatingSections.filter((s) => !s.isFloorSection);
    for (let i = 0; i < bowlSections.length - 1; i += 1) {
      const a = bowlSections[i];
      const b = bowlSections[i + 1];
      if (a.tier !== b.tier) continue;
      const gapAngle = (a.endAngle + b.startAngle) * 0.5;
      for (let r = 0; r < a.rowCount; r += 1) {
        const rx = a.innerRadiusX + r * a.rowDepth;
        const rz = a.innerRadiusZ + r * a.rowDepth;
        const y = a.baseElevation + r * a.rowRise + 0.08;
        dummy.position.set(rx * Math.sin(gapAngle), y, rz * Math.cos(gapAngle));
        dummy.rotation.set(0, gapAngle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mats.push(dummy.matrix.clone());
      }
    }
    return mats;
  }, [venue.seatingSections]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (ribsRef.current) {
      for (let i = 0; i < RIB_COUNT; i += 1) {
        const theta = (i / RIB_COUNT) * Math.PI * 2;
        dummy.position.set(
          (outerRadiusX - 0.5) * Math.sin(theta),
          wallHeight * 0.29,
          (outerRadiusZ - 0.5) * Math.cos(theta)
        );
        dummy.rotation.set(-0.08, theta, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribsRef.current.setMatrixAt(i, dummy.matrix);
      }
      ribsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (roofTrussesRef.current) {
      for (let i = 0; i < RIB_COUNT; i += 1) {
        const theta = (i / RIB_COUNT) * Math.PI * 2;
        dummy.position.set(
          (outerRadiusX - 3.9) * Math.sin(theta),
          wallHeight * 0.58 + 0.85,
          (outerRadiusZ - 3.9) * Math.cos(theta)
        );
        dummy.rotation.set(-0.06, theta, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        roofTrussesRef.current.setMatrixAt(i, dummy.matrix);
      }
      roofTrussesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (floodPodsRef.current) {
      for (let i = 0; i < FLOODPOD_COUNT; i += 1) {
        const theta = (i / FLOODPOD_COUNT) * Math.PI * 2;
        dummy.position.set(
          (outerRadiusX - 7.1) * Math.sin(theta),
          wallHeight * 0.58 + 0.8,
          (outerRadiusZ - 7.1) * Math.cos(theta)
        );
        dummy.rotation.set(0.36, theta, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        floodPodsRef.current.setMatrixAt(i, dummy.matrix);
      }
      floodPodsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bollardsRef.current) {
      for (let i = 0; i < BOLLARD_COUNT; i += 1) {
        const theta = (i / BOLLARD_COUNT) * Math.PI * 2;
        dummy.position.set(
          (outerRadiusX + 11.5) * Math.sin(theta),
          0.95,
          (outerRadiusZ + 11.5) * Math.cos(theta)
        );
        dummy.rotation.set(0, theta, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardsRef.current.setMatrixAt(i, dummy.matrix);
      }
      bollardsRef.current.instanceMatrix.needsUpdate = true;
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
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tunnelsRef.current.setMatrixAt(i, dummy.matrix);
      }
      tunnelsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (stairsRef.current && stairMatrices.length > 0) {
      stairMatrices.forEach((m, idx) => {
        stairsRef.current?.setMatrixAt(idx, m);
      });
      stairsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [
    floorRadiusX,
    floorRadiusZ,
    outerRadiusX,
    outerRadiusZ,
    stairMatrices,
    wallHeight,
  ]);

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
    if (surroundingsGroupRef.current) {
      surroundingsGroupRef.current.visible = isVisible;
    }

    const isFading = op < 0.99;
    const mats = [
      outerMatRef.current,
      glazingMatRef.current,
      facadeBandMatRef.current,
      ribMatRef.current,
      roofMatRef.current,
      trussMatRef.current,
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
      {/* Nighttime Stadium Plaza, Illuminated Bollards & Horizon Skyline */}
      <group ref={surroundingsGroupRef} name="nighttimeSurroundingsGroup">
        <mesh geometry={plazaGeom} position={[0, -0.15, 0]} receiveShadow>
          <meshStandardMaterial
            color="#0b0e16"
            roughness={0.86}
            metalness={0.12}
          />
        </mesh>
        <mesh geometry={plazaCurbGeom} receiveShadow>
          <meshStandardMaterial
            map={textures?.concreteMap ?? null}
            color="#2b303d"
            roughness={0.82}
            metalness={0.16}
          />
        </mesh>
        <instancedMesh
          ref={bollardsRef}
          args={[undefined, undefined, BOLLARD_COUNT]}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.18, 0.22, 1.9, 8]} />
          <meshStandardMaterial
            color="#f5d9a8"
            emissive="#f5d9a8"
            emissiveIntensity={0.8}
            roughness={0.3}
          />
        </instancedMesh>
      </group>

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
            color="#3d424e"
            roughness={0.78}
            metalness={0.18}
          />
        </mesh>
      </group>

      {/* Persistent Interior Concourse, Radial Staircases, Railings & Vomitories */}
      <group name="aisleGroup">
        <mesh geometry={concourseRing} receiveShadow>
          <meshStandardMaterial
            map={textures?.concreteMap ?? null}
            bumpMap={textures?.concreteBump ?? null}
            bumpScale={0.04}
            color="#454a58"
            roughness={0.82}
            metalness={0.14}
          />
        </mesh>
        <mesh geometry={interiorRibbonGeom}>
          <meshStandardMaterial
            color={venue.lightingConfiguration.primaryColor}
            emissive={venue.lightingConfiguration.primaryColor}
            emissiveIntensity={0.45}
            roughness={0.35}
          />
        </mesh>
        <mesh geometry={lowerRailGeom}>
          <meshStandardMaterial
            color="#808796"
            roughness={0.36}
            metalness={0.78}
          />
        </mesh>
        <mesh geometry={upperRailGeom}>
          <meshStandardMaterial
            color="#808796"
            roughness={0.36}
            metalness={0.78}
          />
        </mesh>
        <instancedMesh
          ref={tunnelsRef}
          args={[undefined, undefined, TUNNEL_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[2.8, 2.4, 2.0]} />
          <meshStandardMaterial
            color="#191c24"
            roughness={0.88}
            metalness={0.1}
          />
        </instancedMesh>
        {stairMatrices.length > 0 && (
          <instancedMesh
            ref={stairsRef}
            args={[undefined, undefined, stairMatrices.length]}
            frustumCulled={false}
          >
            <boxGeometry args={[1.35, 0.24, 0.92]} />
            <meshStandardMaterial
              color="#525766"
              roughness={0.84}
              metalness={0.12}
            />
          </instancedMesh>
        )}
      </group>

      {/* Obstructive Outer Facade & Structural Piers (fades cleanly in cutaway) */}
      <group ref={outerArchitectureGroupRef} name="outerArchitectureGroup">
        <mesh geometry={outerWallGeom}>
          <meshStandardMaterial
            ref={outerMatRef}
            map={textures?.concreteMap ?? null}
            color="#353b4a"
            roughness={0.78}
            metalness={0.22}
          />
        </mesh>

        {/* Illuminated Multi-Level Glazed Concourse Curtain Wall */}
        <mesh geometry={facadeGlazingGeom}>
          <meshStandardMaterial
            ref={glazingMatRef}
            map={textures?.facadeWindowMap ?? null}
            emissiveMap={textures?.facadeWindowEmissive ?? null}
            emissive="#ffe2b5"
            emissiveIntensity={0.95}
            roughness={0.26}
            metalness={0.62}
          />
        </mesh>

        {/* Warm architectural entrance facade podium ring */}
        <mesh geometry={facadeWarmBandGeom}>
          <meshStandardMaterial
            ref={facadeBandMatRef}
            color="#eccb9b"
            emissive="#eccb9b"
            emissiveIntensity={0.58}
            roughness={0.35}
          />
        </mesh>

        <instancedMesh
          ref={ribsRef}
          args={[undefined, undefined, RIB_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.95, wallHeight * 0.62, 3.2]} />
          <meshStandardMaterial
            ref={ribMatRef}
            color="#363d4c"
            roughness={0.55}
            metalness={0.48}
          />
        </instancedMesh>
      </group>

      {/* Open Cantilevered Steel Roof Canopy Lattice & Floodlight Pods */}
      <group ref={roofGroupRef} name="roofGroup">
        <mesh geometry={roofCantileverGeom}>
          <meshStandardMaterial
            ref={roofMatRef}
            color="#242936"
            roughness={0.52}
            metalness={0.62}
          />
        </mesh>

        <instancedMesh
          ref={roofTrussesRef}
          args={[undefined, undefined, RIB_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.46, 0.9, 10.6]} />
          <meshStandardMaterial
            ref={trussMatRef}
            color="#50586b"
            roughness={0.4}
            metalness={0.8}
          />
        </instancedMesh>

        <instancedMesh
          ref={floodPodsRef}
          args={[undefined, undefined, FLOODPOD_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1.8, 0.75, 0.95]} />
          <meshStandardMaterial
            color="#fff6e3"
            emissive="#ffebd0"
            emissiveIntensity={1.65}
            roughness={0.2}
          />
        </instancedMesh>

        <mesh geometry={roofTrimGeom}>
          <meshStandardMaterial
            ref={trimMatRef}
            color="#ffd89c"
            emissive="#ffd89c"
            emissiveIntensity={0.95}
          />
        </mesh>

        <mesh geometry={upperWarmCrownGeom}>
          <meshStandardMaterial
            color="#ffcf8a"
            emissive="#ffcf8a"
            emissiveIntensity={0.78}
            roughness={0.25}
          />
        </mesh>
      </group>
    </group>
  );
}
