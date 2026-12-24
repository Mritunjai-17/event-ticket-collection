"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { EventTheme } from "@/types/event";
import type { VenueConfiguration } from "@/types/venue";
import { getArenaTextures } from "@/utils/proceduralTextures";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface StageConfigurationProps {
  venue: VenueConfiguration;
  theme: EventTheme;
}

const SCREEN_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCREEN_FRAGMENT = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float wave = sin(uv.x * 7.0 + uTime * 0.6 + sin(uv.y * 4.0 - uTime * 0.4));
    float dist = length(uv - 0.5);
    float ring = smoothstep(0.025, 0.0, abs(dist - (0.24 + 0.02 * sin(uTime * 0.8))));

    vec3 bg = vec3(0.05, 0.055, 0.08);
    vec3 col = mix(bg, uSecondary, smoothstep(-0.2, 0.9, wave) * 0.48);
    col += uPrimary * exp(-dist * 3.0) * 0.6;
    col += vec3(0.95, 0.94, 0.9) * ring * 0.7;

    gl_FragColor = vec4(col * uOpacity, 1.0);
  }
`;

export function StageConfiguration({ venue, theme }: StageConfigurationProps) {
  const beamsRef = useRef<THREE.Group>(null);
  const textures = useMemo(() => getArenaTextures(), []);
  const { stageConfiguration, venueType } = venue;

  const ledMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SCREEN_VERTEX,
        fragmentShader: SCREEN_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 1 },
          uPrimary: { value: new THREE.Color(theme.primary) },
          uSecondary: { value: new THREE.Color(theme.secondary) },
        },
      }),
    [theme.primary, theme.secondary]
  );

  useFrame((_, delta) => {
    ledMaterial.uniforms.uTime.value += delta;
    ledMaterial.uniforms.uOpacity.value = 1 - scrollTimelineState.stageDim * 0.55;
    if (beamsRef.current) {
      beamsRef.current.visible = scrollTimelineState.stageDim < 0.75;
    }
  });

  if (!stageConfiguration.hasMainStage) return null;

  const isTheater = venueType === "LIVE_SHOW";
  const stageZ = isTheater ? -23.0 : -29.0;
  const stageW = isTheater ? 22 : 32;
  const stageD = isTheater ? 10 : 13;

  return (
    <group name="venue-stage-configuration">
      {/* Main Performance Deck */}
      <mesh position={[0, 1.2, stageZ]} receiveShadow>
        <boxGeometry args={[stageW, 2.4, stageD]} />
        <meshStandardMaterial
          map={textures?.stageDeckMap ?? null}
          color="#1a1c22"
          roughness={0.62}
          metalness={0.32}
        />
      </mesh>

      {/* Stage Accent Front Lip */}
      <mesh position={[0, 2.38, stageZ + stageD * 0.5 + 0.02]}>
        <boxGeometry args={[stageW, 0.08, 0.1]} />
        <meshStandardMaterial
          color={theme.primary}
          emissive={theme.primary}
          emissiveIntensity={0.45}
        />
      </mesh>

      {/* LED Backdrop Screen */}
      {stageConfiguration.hasLedScreens && (
        <group position={[0, isTheater ? 7.4 : 9.6, stageZ - stageD * 0.42]}>
          <mesh material={ledMaterial}>
            <planeGeometry args={[isTheater ? 16 : 22, isTheater ? 8.5 : 12]} />
          </mesh>
          <mesh position={[0, 0, -0.25]}>
            <boxGeometry
              args={[isTheater ? 16.8 : 22.8, isTheater ? 9.2 : 12.7, 0.4]}
            />
            <meshStandardMaterial color="#15171c" roughness={0.55} metalness={0.75} />
          </mesh>
        </group>
      )}

      {/* Extended Runway + B-Stage for Concert Config */}
      {stageConfiguration.hasRunway && (
        <>
          <mesh position={[0, 1.12, -13.5]} receiveShadow>
            <boxGeometry args={[3.4, 2.24, 18.5]} />
            <meshStandardMaterial
              map={textures?.stageDeckMap ?? null}
              color="#1b1d24"
              roughness={0.55}
              metalness={0.38}
            />
          </mesh>
          {stageConfiguration.hasBStage && (
            <mesh position={[0, 1.12, -3.5]} receiveShadow>
              <cylinderGeometry args={[4.2, 4.4, 2.24, 8]} />
              <meshStandardMaterial
                map={textures?.stageDeckMap ?? null}
                color="#1c1f26"
                roughness={0.52}
                metalness={0.42}
              />
            </mesh>
          )}
        </>
      )}

      {/* Overhead Stage Truss & Line Arrays */}
      <mesh position={[0, isTheater ? 12.8 : 16.8, stageZ + 3.5]}>
        <boxGeometry args={[stageW - 1, 0.75, 0.85]} />
        <meshStandardMaterial color="#25282f" roughness={0.45} metalness={0.8} />
      </mesh>
      {[-stageW * 0.42, stageW * 0.42].map((x) => (
        <mesh key={x} position={[x, isTheater ? 7 : 9, stageZ + 3.5]}>
          <boxGeometry args={[0.7, isTheater ? 12 : 16.5, 0.7]} />
          <meshStandardMaterial color="#25282f" roughness={0.45} metalness={0.8} />
        </mesh>
      ))}

      {/* Subtle Atmospheric Stage Light Cones (faded out in Seat Matrix) */}
      <group ref={beamsRef}>
        {[-8, 0, 8].map((x, idx) => (
          <mesh
            key={x}
            position={[x, isTheater ? 12.5 : 16.5, stageZ + 3.5]}
            rotation={[0.42, 0, idx === 0 ? 0.14 : idx === 2 ? -0.14 : 0]}
          >
            <coneGeometry args={[3.6, 26, 16, 1, true]} />
            <meshBasicMaterial
              color={idx === 1 ? theme.primary : theme.secondary}
              transparent
              opacity={0.075}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
