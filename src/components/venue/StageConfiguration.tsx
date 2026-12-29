"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useExperienceStore } from "@/store/experienceStore";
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
    vec2 p = uv - 0.5;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Kaleidoscopic starburst petals + concentric mandala resonance
    float petals = cos(angle * 10.0 + uTime * 0.6) * 0.5 + 0.5;
    float petals2 = sin(angle * 16.0 - uTime * 0.85) * 0.5 + 0.5;
    float radialWaves = sin(r * 28.0 - uTime * 1.4) * 0.5 + 0.5;
    float starburst = pow(petals, 2.2) * exp(-r * 1.55);
    float coreGlow = exp(-r * 4.2);

    float ring1 = smoothstep(0.024, 0.0, abs(r - (0.22 + 0.015 * sin(uTime * 0.9))));
    float ring2 = smoothstep(0.016, 0.0, abs(r - (0.36 + 0.02 * cos(uTime * 0.65))));
    float verticalBars = pow(max(0.0, sin(uv.x * 32.0 + uTime * 0.8)), 5.0) * 0.35;

    vec3 magentaHot = vec3(0.94, 0.18, 0.66);
    vec3 goldCore = vec3(1.0, 0.84, 0.52);
    vec3 bg = vec3(0.05, 0.04, 0.12);

    vec3 col = mix(bg, uSecondary, radialWaves * 0.52);
    col = mix(col, magentaHot, petals2 * smoothstep(0.65, 0.05, r) * 0.58);
    col += uPrimary * (starburst * 0.95 + verticalBars);
    col += goldCore * (coreGlow * 0.72 + ring1 * 0.7 + ring2 * 0.45);

    // Fine LED pitch micro-grid
    float ledGrid = (0.91 + 0.09 * sin(uv.x * 280.0)) * (0.91 + 0.09 * sin(uv.y * 160.0));
    gl_FragColor = vec4(col * ledGrid * uOpacity, 1.0);
  }
`;

const BEAM_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float verticalFade = pow(vUv.y, 1.5) * smoothstep(0.0, 0.32, vUv.y);
    float radialSoft = sin(vUv.x * 3.14159265);
    float alpha = verticalFade * (0.45 + 0.55 * radialSoft) * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const HALO_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    float glow = exp(-d * d * 2.6) * smoothstep(1.0, 0.15, d);
    gl_FragColor = vec4(uColor, glow * uOpacity);
  }
`;

const HAZE_FRAGMENT = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    float drift = 0.5 + 0.5 * sin(vUv.x * 8.0 + uTime * 0.4) * cos(vUv.y * 6.0 - uTime * 0.3);
    float mask = exp(-d * d * 3.1) * smoothstep(1.0, 0.1, d);
    vec3 col = mix(uColorA, uColorB, drift);
    gl_FragColor = vec4(col, mask * uOpacity * (0.65 + 0.35 * drift));
  }
`;

const FIXTURES = [
  { x: -14.2, zOffset: 3.5, yDrop: 0.4, phase: 0.0, sweepX: 0.44, sweepZ: 0.38 },
  { x: -10.5, zOffset: 3.5, yDrop: 0.4, phase: 0.8, sweepX: 0.55, sweepZ: -0.22 },
  { x: -6.2, zOffset: 3.5, yDrop: 0.4, phase: 1.7, sweepX: 0.48, sweepZ: 0.28 },
  { x: -2.0, zOffset: 3.5, yDrop: 0.4, phase: 2.5, sweepX: 0.62, sweepZ: -0.14 },
  { x: 2.0, zOffset: 3.5, yDrop: 0.4, phase: 3.3, sweepX: 0.62, sweepZ: 0.14 },
  { x: 6.2, zOffset: 3.5, yDrop: 0.4, phase: 4.1, sweepX: 0.48, sweepZ: -0.28 },
  { x: 10.5, zOffset: 3.5, yDrop: 0.4, phase: 4.9, sweepX: 0.55, sweepZ: 0.22 },
  { x: 14.2, zOffset: 3.5, yDrop: 0.4, phase: 5.7, sweepX: 0.44, sweepZ: -0.38 },
  { x: -3.5, zOffset: 24.5, yDrop: -1.6, phase: 1.4, sweepX: 0.22, sweepZ: 0.32 },
  { x: 3.5, zOffset: 24.5, yDrop: -1.6, phase: 3.9, sweepX: 0.22, sweepZ: -0.32 },
];

export function StageConfiguration({ venue, theme }: StageConfigurationProps) {
  const beamRefs = useRef<Array<THREE.Group | null>>([]);
  const beamsContainerRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Group>(null);
  const textures = useMemo(() => getArenaTextures(), []);
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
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

  const sideLedMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SCREEN_VERTEX,
        fragmentShader: SCREEN_FRAGMENT,
        uniforms: {
          uTime: { value: 1.6 },
          uOpacity: { value: 0.92 },
          uPrimary: { value: new THREE.Color(theme.secondary) },
          uSecondary: { value: new THREE.Color(theme.primary) },
        },
      }),
    [theme.primary, theme.secondary]
  );

  const beamGeometry = useMemo(() => {
    const geom = new THREE.ConeGeometry(5.6, 46, 20, 1, true);
    geom.translate(0, -23, 0);
    return geom;
  }, []);

  const beamMaterials = useMemo(
    () =>
      FIXTURES.map(
        (f, idx) =>
          new THREE.ShaderMaterial({
            vertexShader: BEAM_VERTEX,
            fragmentShader: BEAM_FRAGMENT,
            uniforms: {
              uColor: {
                value: new THREE.Color(
                  idx % 4 === 0
                    ? "#f02daa"
                    : idx % 4 === 1
                      ? theme.primary
                      : idx % 4 === 2
                        ? "#fff4dc"
                        : theme.secondary
                ),
              },
              uOpacity: { value: 0.22 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          })
      ),
    [theme.primary, theme.secondary]
  );

  const haloMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX,
        fragmentShader: HALO_FRAGMENT,
        uniforms: {
          uColor: { value: new THREE.Color("#f02daa") },
          uOpacity: { value: 0.42 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const hazeMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX,
        fragmentShader: HAZE_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.32 },
          uColorA: { value: new THREE.Color("#f02daa") },
          uColorB: { value: new THREE.Color(theme.primary) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [theme.primary]
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const speed = prefersReducedMotion ? 0.1 : 0.95;

    ledMaterial.uniforms.uTime.value += delta * speed;
    sideLedMaterial.uniforms.uTime.value += delta * speed;
    hazeMaterial.uniforms.uTime.value += delta * speed;

    const dim = scrollTimelineState.isSeatPreviewActive
      ? 0
      : scrollTimelineState.stageDim;
    ledMaterial.uniforms.uOpacity.value = 1 - dim * 0.45;
    sideLedMaterial.uniforms.uOpacity.value = (1 - dim * 0.45) * 0.9;
    haloMaterial.uniforms.uOpacity.value = (1 - dim) * 0.42;
    hazeMaterial.uniforms.uOpacity.value = (1 - dim) * 0.32;

    const beamOp = (1 - dim) * 0.28;
    if (beamsContainerRef.current) {
      beamsContainerRef.current.visible = beamOp > 0.015;
    }
    if (haloRef.current) {
      haloRef.current.visible =
        scrollTimelineState.isSeatPreviewActive || dim < 0.65;
    }

    for (let i = 0; i < FIXTURES.length; i += 1) {
      beamMaterials[i].uniforms.uOpacity.value = beamOp;
      const g = beamRefs.current[i];
      if (!g) continue;
      if (prefersReducedMotion) {
        g.rotation.set(FIXTURES[i].sweepX, 0, FIXTURES[i].sweepZ);
      } else {
        g.rotation.x =
          FIXTURES[i].sweepX + Math.sin(t * 0.34 + FIXTURES[i].phase) * 0.14;
        g.rotation.z =
          FIXTURES[i].sweepZ + Math.cos(t * 0.26 + FIXTURES[i].phase) * 0.18;
      }
    }
  });

  if (!stageConfiguration.hasMainStage) return null;

  const isTheater = venueType === "LIVE_SHOW";
  const stageZ = isTheater ? -23.0 : -29.0;
  const stageW = isTheater ? 22 : 32;
  const stageD = isTheater ? 10 : 13;
  const trussY = isTheater ? 12.8 : 16.8;

  return (
    <group name="stageGroup">
      {/* Soft HDR Bloom Halo Behind Main Stage Wall + Drifting Floor Concert Haze */}
      {stageConfiguration.hasLedScreens && (
        <mesh
          position={[0, isTheater ? 8.2 : 11.2, stageZ - stageD * 0.46]}
          material={haloMaterial}
        >
          <planeGeometry args={[isTheater ? 28 : 42, isTheater ? 16 : 24]} />
        </mesh>
      )}
      <mesh
        position={[0, 0.25, stageZ + 12]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={hazeMaterial}
      >
        <planeGeometry args={[42, 34]} />
      </mesh>

      {/* Main Performance Deck */}
      <mesh position={[0, 1.2, stageZ]} receiveShadow>
        <boxGeometry args={[stageW, 2.4, stageD]} />
        <meshStandardMaterial
          map={textures?.stageDeckMap ?? null}
          color="#1a1c22"
          roughness={0.6}
          metalness={0.35}
        />
      </mesh>

      {/* Stage Access Stairs (Left & Right) */}
      {[-stageW * 0.5 - 0.8, stageW * 0.5 + 0.8].map((sx, sIdx) => (
        <group key={sIdx} position={[sx, 0, stageZ + 2]}>
          {[0, 1, 2, 3].map((step) => (
            <mesh key={step} position={[0, 0.3 + step * 0.55, step * 0.5]}>
              <boxGeometry args={[1.6, 0.55, 0.55]} />
              <meshStandardMaterial
                color="#262933"
                roughness={0.7}
                metalness={0.35}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Stage Monitor Wedges */}
      {[-9, -4.5, 0, 4.5, 9].map((x) => (
        <mesh
          key={x}
          position={[x, 2.55, stageZ + stageD * 0.44]}
          rotation={[0.42, 0, 0]}
        >
          <boxGeometry args={[0.75, 0.32, 0.5]} />
          <meshStandardMaterial color="#181a20" roughness={0.65} metalness={0.45} />
        </mesh>
      ))}

      {/* Central Main LED Monolith */}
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

      {/* Angled Secondary Side IMAG LED Screens (Concert Config) */}
      {!isTheater && stageConfiguration.hasLedScreens && (
        <>
          <group position={[-15.8, 9.2, stageZ - 1.5]} rotation={[0, 0.34, 0]}>
            <mesh material={sideLedMaterial}>
              <planeGeometry args={[7.4, 9.4]} />
            </mesh>
            <mesh position={[0, 0, -0.22]}>
              <boxGeometry args={[8.0, 10.0, 0.36]} />
              <meshStandardMaterial color="#15171c" roughness={0.55} metalness={0.75} />
            </mesh>
          </group>
          <group position={[15.8, 9.2, stageZ - 1.5]} rotation={[0, -0.34, 0]}>
            <mesh material={sideLedMaterial}>
              <planeGeometry args={[7.4, 9.4]} />
            </mesh>
            <mesh position={[0, 0, -0.22]}>
              <boxGeometry args={[8.0, 10.0, 0.36]} />
              <meshStandardMaterial color="#15171c" roughness={0.55} metalness={0.75} />
            </mesh>
          </group>
        </>
      )}

      {/* Extended Runway & B-Stage with Illuminated Edge Trim & Halo Rig */}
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
          <mesh position={[-1.72, 2.26, -13.5]}>
            <boxGeometry args={[0.1, 0.08, 18.4]} />
            <meshBasicMaterial color={theme.primary} />
          </mesh>
          <mesh position={[1.72, 2.26, -13.5]}>
            <boxGeometry args={[0.1, 0.08, 18.4]} />
            <meshBasicMaterial color={theme.secondary} />
          </mesh>

          {stageConfiguration.hasBStage && (
            <group position={[0, 1.12, -3.5]}>
              <mesh receiveShadow>
                <cylinderGeometry args={[4.2, 4.4, 2.24, 12]} />
                <meshStandardMaterial
                  map={textures?.stageDeckMap ?? null}
                  color="#1c1f26"
                  roughness={0.52}
                  metalness={0.42}
                />
              </mesh>
              <mesh position={[0, 1.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[3.95, 4.2, 32]} />
                <meshBasicMaterial color={theme.secondary} />
              </mesh>
              {/* Overhead Circular Halo Lighting Truss over B-Stage (hidden in overhead Seat Matrix) */}
              <group ref={haloRef} position={[0, trussY + 0.6, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[5.8, 0.18, 10, 36]} />
                  <meshStandardMaterial
                    color="#232732"
                    roughness={0.45}
                    metalness={0.8}
                  />
                </mesh>
                <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[5.8, 0.065, 8, 36]} />
                  <meshBasicMaterial color={theme.primary} />
                </mesh>
              </group>
              <mesh position={[0, 2.02, 0]}>
                <capsuleGeometry args={[0.24, 0.96, 4, 8]} />
                <meshStandardMaterial
                  color="#f1efe9"
                  emissive={theme.primary}
                  emissiveIntensity={0.55}
                  roughness={0.45}
                />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* Stage Apron Rim Strip */}
      <mesh position={[0, 2.42, stageZ + stageD * 0.5]}>
        <boxGeometry args={[stageW, 0.14, 0.16]} />
        <meshBasicMaterial color={theme.primary} />
      </mesh>

      {/* Moving-Head Fixtures + Volumetric Light Beams */}
      <group ref={beamsContainerRef}>
        {FIXTURES.slice(0, graphicsQuality === "LOW" ? 3 : FIXTURES.length).map(
          (f, idx) => (
            <group
              key={`${f.x}-${idx}`}
              position={[f.x, trussY - f.yDrop, stageZ + f.zOffset]}
            >
              <mesh>
                <cylinderGeometry args={[0.24, 0.3, 0.48, 8]} />
                <meshStandardMaterial color="#2d303b" metalness={0.8} roughness={0.35} />
              </mesh>
              <group
                ref={(el) => {
                  beamRefs.current[idx] = el;
                }}
              >
                <mesh geometry={beamGeometry} material={beamMaterials[idx]} />
              </group>
            </group>
          )
        )}
      </group>
      <mesh position={[0, trussY, stageZ + 3.5]}>
        <boxGeometry args={[stageW - 1, 0.75, 0.85]} />
        <meshStandardMaterial color="#25282f" roughness={0.45} metalness={0.8} />
      </mesh>
      {[-stageW * 0.42, stageW * 0.42].map((x) => (
        <mesh key={x} position={[x, trussY * 0.52, stageZ + 3.5]}>
          <boxGeometry args={[0.7, trussY, 0.7]} />
          <meshStandardMaterial color="#25282f" roughness={0.45} metalness={0.8} />
        </mesh>
      ))}

      {/* Line-Array Speaker Clusters */}
      {[-stageW * 0.44, stageW * 0.44].map((x, idx) => (
        <group key={idx} position={[x, trussY - 3.2, stageZ + 3.8]}>
          {[0, 1, 2, 3].map((u) => (
            <mesh
              key={u}
              position={[0, -u * 0.68, u * 0.08]}
              rotation={[u * 0.09, 0, 0]}
            >
              <boxGeometry args={[1.45, 0.55, 0.95]} />
              <meshStandardMaterial
                color="#17191f"
                roughness={0.6}
                metalness={0.55}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Moving-Head Fixtures + Volumetric Light Beams */}
      <group ref={beamsContainerRef}>
        {FIXTURES.slice(0, graphicsQuality === "LOW" ? 3 : FIXTURES.length).map(
          (f, idx) => (
            <group key={f.x} position={[f.x, trussY - 0.5, stageZ + 3.5]}>
              <mesh>
                <cylinderGeometry args={[0.22, 0.28, 0.45, 8]} />
                <meshStandardMaterial color="#2d303b" metalness={0.8} roughness={0.35} />
              </mesh>
              <group
                ref={(el) => {
                  beamRefs.current[idx] = el;
                }}
              >
                <mesh geometry={beamGeometry} material={beamMaterials[idx]} />
              </group>
            </group>
          )
        )}
      </group>
    </group>
  );
}
