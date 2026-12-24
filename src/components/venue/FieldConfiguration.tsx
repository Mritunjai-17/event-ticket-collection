"use client";

import type { EventTheme } from "@/types/event";
import type { VenueConfiguration } from "@/types/venue";

interface FieldConfigurationProps {
  venue: VenueConfiguration;
  theme: EventTheme;
}

export function FieldConfiguration({ venue, theme }: FieldConfigurationProps) {
  if (venue.floorConfiguration.type !== "SPORTS_FIELD") return null;

  const lineColor = venue.floorConfiguration.lineColor;
  const fieldW = 44;
  const fieldL = 68;

  return (
    <group name="fieldGroup">
      {/* Playing Pitch / Court Surface */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[fieldW, fieldL]} />
        <meshStandardMaterial
          color={venue.floorConfiguration.fieldColor}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      {/* Outer Touchlines */}
      <mesh position={[0, 0.06, -fieldL * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[fieldW, 0.26]} />
        <meshBasicMaterial color={lineColor} />
      </mesh>
      <mesh position={[0, 0.06, fieldL * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[fieldW, 0.26]} />
        <meshBasicMaterial color={lineColor} />
      </mesh>
      <mesh position={[-fieldW * 0.5, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.26, fieldL]} />
        <meshBasicMaterial color={lineColor} />
      </mesh>
      <mesh position={[fieldW * 0.5, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.26, fieldL]} />
        <meshBasicMaterial color={lineColor} />
      </mesh>

      {/* Halfway Line & Center Circle */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[fieldW, 0.24]} />
        <meshBasicMaterial color={lineColor} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.8, 7.08, 40]} />
        <meshBasicMaterial color={lineColor} />
      </mesh>

      {/* Goal / End Boxes & Perimeter Advertising LEDs */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[0, 0, dir * (fieldL * 0.5 - 6)]}>
          <mesh position={[0, 0.06, -dir * 6]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[18, 0.22]} />
            <meshBasicMaterial color={lineColor} />
          </mesh>
          <mesh position={[0, 1.3, dir * 6]}>
            <boxGeometry args={[7.4, 2.4, 0.2]} />
            <meshStandardMaterial
              color={theme.primary}
              emissive={theme.primary}
              emissiveIntensity={0.3}
              roughness={0.4}
              metalness={0.6}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
