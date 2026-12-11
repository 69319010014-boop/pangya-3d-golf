import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line, Sparkles, Trail } from '@react-three/drei';
import { CLUBS, useGameStore } from '../../store/gameStore';
import { BALL_RADIUS, predictTrajectory } from '../../physics/ballPhysics';
import { getTerrainHeight } from '../../physics/terrain';
import { CyborgCaddie } from './CyborgCaddie';

export function GolferAndCaddie() {
  const ballPos = useGameStore((s) => s.ballPos);
  const lastBallPos = useGameStore((s) => s.lastBallPos);
  const ballVel = useGameStore((s) => s.ballVel);
  const holePos = useGameStore((s) => s.holePos);
  const aimYaw = useGameStore((s) => s.aimYaw);
  const phase = useGameStore((s) => s.phase);
  const clubId = useGameStore((s) => s.clubId);
  const spin = useGameStore((s) => s.spin);
  const wind = useGameStore((s) => s.wind);
  const isPangya = useGameStore((s) => s.isPangya);
  const skillActive = useGameStore((s) => s.skillActive);
  const barCursor = useGameStore((s) => s.barCursor);
  const lastBanner = useGameStore((s) => s.lastBanner);

  const ballRef = useRef<THREE.Mesh>(null);
  const golferRootRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const clubPivotRef = useRef<THREE.Group>(null);
  const hairBackRef = useRef<THREE.Group>(null);
  const impactRing1Ref = useRef<THREE.Mesh>(null);
  const impactRing2Ref = useRef<THREE.Mesh>(null);
  const skillCircleRef = useRef<THREE.Group>(null);
  const landingRingRef = useRef<THREE.Mesh>(null);
  const impactTimer = useRef(0);

  // Anchor golfer & caddie at shot origin while ball is moving
  const anchorPos =
    phase === 'swinging' || phase === 'ball_moving' || phase === 'holed'
      ? lastBallPos
      : ballPos;

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    const smooth = Math.min(1, dt * 16);

    // 1. Golfer fluid multi-joint swing & victory animation
    if (clubPivotRef.current && upperBodyRef.current && golferRootRef.current && headRef.current) {
      let targetClubRot = 0;
      let targetTorsoTwist = 0;
      let targetTorsoPitch = 0.2;
      let targetHeadYaw = 0;
      let targetJumpY = 0;

      if (phase === 'power_up') {
        targetClubRot = -barCursor * 0.92;
        targetTorsoTwist = -barCursor * 0.34;
        targetTorsoPitch = 0.22 + barCursor * 0.05;
      } else if (phase === 'accuracy_return') {
        targetClubRot = -0.75;
        targetTorsoTwist = -0.26;
      } else if (phase === 'swinging') {
        targetClubRot = 0.85;
        targetTorsoTwist = 0.36;
        targetTorsoPitch = 0.16;
      } else if (phase === 'ball_moving') {
        targetClubRot = 0.58;
        targetTorsoTwist = 0.24;
        targetHeadYaw = 0.25; // Watch the ball!
      } else if (phase === 'holed') {
        targetClubRot = -0.45;
        targetTorsoTwist = Math.sin(t * 4) * 0.12;
        targetTorsoPitch = 0.05;
        targetJumpY = Math.abs(Math.sin(t * 6.8)) * 0.22;
      } else {
        targetClubRot = Math.sin(t * 2.1) * 0.018;
        targetTorsoTwist = Math.sin(t * 1.4) * 0.015;
        targetHeadYaw = Math.sin(t * 0.9) * 0.06;
      }

      clubPivotRef.current.rotation.x = THREE.MathUtils.lerp(
        clubPivotRef.current.rotation.x,
        targetClubRot,
        smooth
      );
      upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.y,
        targetTorsoTwist,
        smooth
      );
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.x,
        targetTorsoPitch,
        smooth
      );
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetHeadYaw,
        smooth
      );

      const baseGroundY = getTerrainHeight(
        anchorPos.x - Math.cos(aimYaw) * 0.5,
        anchorPos.z - Math.sin(aimYaw) * 0.5
      );
      golferRootRef.current.position.y = THREE.MathUtils.lerp(
        golferRootRef.current.position.y,
        baseGroundY + targetJumpY,
        smooth
      );
    }

    // 2. Flowing anime hair sway
    if (hairBackRef.current) {
      hairBackRef.current.rotation.x = 0.16 + Math.sin(t * 3.1) * 0.06;
      hairBackRef.current.rotation.z = Math.sin(t * 2.1) * 0.045;
    }

    // 3. Ball rolling rotation
    if (ballRef.current && phase === 'ball_moving') {
      const speed = Math.hypot(ballVel.x, ballVel.z);
      ballRef.current.rotation.x -= speed * dt * 11;
    }

    // 4. Dual Impact Shockwave Rings
    if (impactRing1Ref.current && impactRing2Ref.current) {
      if (phase === 'swinging') {
        impactTimer.current = 0;
        impactRing1Ref.current.visible = true;
        impactRing2Ref.current.visible = true;
      } else if (impactRing1Ref.current.visible) {
        impactTimer.current += dt * 3.0;
        const p = impactTimer.current;
        impactRing1Ref.current.scale.setScalar(0.2 + p * 2.6);
        impactRing2Ref.current.scale.setScalar(0.15 + p * 1.8);
        (impactRing1Ref.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
        (impactRing2Ref.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - p * 0.9);
        if (p >= 1) {
          impactRing1Ref.current.visible = false;
          impactRing2Ref.current.visible = false;
        }
      }
    }

    // 5. Rotating Magic/Cyber SKILL Circle
    if (skillCircleRef.current && skillActive) {
      skillCircleRef.current.rotation.y += dt * 1.6;
    }

    // 6. Pulsing Landing Target Ring
    if (landingRingRef.current) {
      const pulse = 1 + Math.sin(t * 5) * 0.14;
      landingRingRef.current.scale.setScalar(pulse);
    }
  });

  // Aiming / Skill trajectory preview
  const previewPoints = useMemo(() => {
    if (phase !== 'aiming' && phase !== 'power_up' && phase !== 'accuracy_return') return null;
    const club = CLUBS[clubId];
    const dist = Math.hypot(holePos.x - ballPos.x, holePos.z - ballPos.z);
    const estPower = Math.min(1.0, Math.max(0.15, dist / club.maxDistance));
    const pts = predictTrajectory(
      ballPos,
      club,
      phase === 'power_up' ? Math.max(0.1, barCursor) : estPower,
      aimYaw,
      spin,
      wind,
      holePos,
      skillActive
    );
    return pts.map((p) => [p.x, p.y + 0.03, p.z] as [number, number, number]);
  }, [phase, clubId, holePos, ballPos, barCursor, aimYaw, spin, wind, skillActive]);

  const landingPoint = previewPoints && previewPoints.length > 1 ? previewPoints[previewPoints.length - 1] : null;

  // Golfer & Cyborg Caddie world positions
  const sideX = -Math.cos(aimYaw) * 0.5;
  const sideZ = -Math.sin(aimYaw) * 0.5;
  const golferX = anchorPos.x + sideX;
  const golferZ = anchorPos.z + sideZ;
  const golferY = getTerrainHeight(golferX, golferZ);

  const caddieX = anchorPos.x + Math.cos(aimYaw) * 1.48 + Math.sin(aimYaw) * 1.25;
  const caddieZ = anchorPos.z + Math.sin(aimYaw) * 1.48 - Math.cos(aimYaw) * 1.25;
  const caddieGroundY = getTerrainHeight(caddieX, caddieZ);

  const trailColor = skillActive ? '#fde047' : isPangya ? '#22d3ee' : '#e0f2fe';

  return (
    <group>
      {/* 3D Golf Ball with Smooth Lit Trail */}
      <Trail
        width={phase === 'ball_moving' ? (isPangya || skillActive ? 0.44 : 0.2) : 0}
        length={isPangya || skillActive ? 16 : 9}
        color={trailColor}
        attenuation={(t) => t * t}
      >
        <mesh ref={ballRef} position={[ballPos.x, ballPos.y + BALL_RADIUS, ballPos.z]} castShadow>
          <sphereGeometry args={[BALL_RADIUS, 32, 32]} />
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.14}
            metalness={0.12}
            emissive={skillActive ? '#f59e0b' : isPangya && phase === 'ball_moving' ? '#0ea5e9' : '#000000'}
            emissiveIntensity={skillActive ? 0.85 : isPangya ? 1.0 : 0}
          />
        </mesh>
      </Trail>

      {/* SKILL Magic/Cyber Ground Circle around Ball */}
      {skillActive && (phase === 'aiming' || phase === 'power_up' || phase === 'accuracy_return') && (
        <group ref={skillCircleRef} position={[ballPos.x, ballPos.y + 0.025, ballPos.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.45, 0.52, 36]} />
            <meshBasicMaterial color="#fde047" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.7, 0.75, 6]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
          <Sparkles count={28} scale={[1.4, 1.2, 1.4]} position={[0, 0.45, 0]} size={4.2} speed={1.6} color="#fde047" />
        </group>
      )}

      {/* Dual Impact Shockwave Rings */}
      <mesh
        ref={impactRing1Ref}
        position={[anchorPos.x, anchorPos.y + 0.04, anchorPos.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.18, 0.28, 36]} />
        <meshBasicMaterial
          color={skillActive || isPangya ? '#fde047' : '#38bdf8'}
          transparent
          opacity={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        ref={impactRing2Ref}
        position={[anchorPos.x, anchorPos.y + 0.05, anchorPos.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.12, 0.22, 36]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Ball Aura Sparkles & Dynamic Point Light */}
      {(skillActive || (isPangya && phase === 'ball_moving')) && (
        <group position={[ballPos.x, ballPos.y + 0.14, ballPos.z]}>
          <pointLight
            color={skillActive ? '#fde047' : '#38bdf8'}
            intensity={2.2}
            distance={3.5}
          />
          <Sparkles
            count={36}
            scale={0.65}
            size={4.8}
            speed={2.4}
            color={skillActive ? '#fde047' : '#38bdf8'}
          />
        </group>
      )}

      {/* Celebration Sparkles on Hole-out */}
      {phase === 'holed' && (
        <group position={[holePos.x, getTerrainHeight(holePos.x, holePos.z) + 0.75, holePos.z]}>
          <pointLight color="#fde047" intensity={3.0} distance={5} />
          <Sparkles count={56} scale={[1.6, 2.0, 1.6]} size={6} speed={2.0} color="#fde047" />
        </group>
      )}

      {/* Glowing Trajectory Line + Target Landing Ring */}
      {previewPoints && previewPoints.length >= 2 && (
        <group>
          <Line
            points={previewPoints}
            color={skillActive ? '#fde047' : '#38bdf8'}
            lineWidth={skillActive ? 4.5 : 2.6}
            transparent
            opacity={skillActive ? 0.96 : 0.8}
            dashed={!skillActive}
            dashSize={0.22}
            gapSize={0.12}
          />
          {landingPoint && (
            <mesh
              ref={landingRingRef}
              position={[landingPoint[0], landingPoint[1] + 0.01, landingPoint[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.09, 0.15, 24]} />
              <meshBasicMaterial
                color={skillActive ? '#fde047' : '#38bdf8'}
                transparent
                opacity={0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
        </group>
      )}

      {/* FANTASY ANIME GOLFER */}
      <group
        ref={golferRootRef}
        position={[golferX, golferY, golferZ]}
        rotation={[0, -aimYaw + Math.PI / 2, 0]}
      >
        <Sparkles
          count={20}
          scale={[0.95, 1.8, 0.95]}
          position={[0, 0.95, 0]}
          size={2.6}
          speed={0.45}
          color={skillActive ? '#fde047' : '#bae6fd'}
        />

        {/* Stylish Fantasy Golf Sneakers */}
        {[-0.1, 0.1].map((lx, idx) => (
          <group key={idx} position={[lx, 0.055, 0.03]}>
            <mesh castShadow>
              <boxGeometry args={[0.105, 0.085, 0.21]} />
              <meshStandardMaterial color="#0284c7" roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.035, 0]}>
              <boxGeometry args={[0.114, 0.025, 0.22]} />
              <meshStandardMaterial color="#ffffff" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.01, 0.1]}>
              <boxGeometry args={[0.08, 0.02, 0.02]} />
              <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.35} />
            </mesh>
          </group>
        ))}

        {/* Knee-high Socks with Cyan & Gold Trim */}
        {[-0.1, 0.1].map((lx, idx) => (
          <group key={idx} position={[lx, 0.23, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.048, 0.042, 0.26, 14]} />
              <meshStandardMaterial color="#ffffff" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <cylinderGeometry args={[0.051, 0.051, 0.026, 14]} />
              <meshStandardMaterial color="#06b6d4" />
            </mesh>
          </group>
        ))}

        {/* Upper Legs */}
        {[-0.1, 0.1].map((lx, idx) => (
          <mesh key={idx} position={[lx, 0.5, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.26, 10, 14]} />
            <meshStandardMaterial color="#ffe4d6" roughness={0.5} />
          </mesh>
        ))}
        {/* Cute Glowing Cyan Leg Band */}
        <mesh position={[-0.1, 0.57, 0]} rotation={[0.08, 0, 0.15]}>
          <torusGeometry args={[0.058, 0.013, 10, 20]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.45} />
        </mesh>

        {/* Pleated Fantasy Golf Skirt with Gold-Cyan Trim */}
        <group position={[0, 0.72, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.14, 0.215, 0.22, 20]} />
            <meshStandardMaterial color="#ffffff" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.095, 0]}>
            <cylinderGeometry args={[0.208, 0.22, 0.026, 20]} />
            <meshStandardMaterial color="#06b6d4" />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.145, 0.15, 0.028, 20]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.4} roughness={0.3} />
          </mesh>
        </group>

        {/* Upper Body (Twists & Pitches fluidly) */}
        <group ref={upperBodyRef} position={[0, 0.82, 0]} rotation={[0.2, 0, 0]}>
          <group position={[0, 0.18, 0.02]}>
            {/* Vibrant Aqua-Cyan Fantasy Jacket */}
            <mesh castShadow>
              <capsuleGeometry args={[0.135, 0.24, 12, 18]} />
              <meshStandardMaterial color="#06b6d4" roughness={0.36} />
            </mesh>
            {/* White Front Zip Panel */}
            <mesh position={[0, 0.01, 0.118]}>
              <boxGeometry args={[0.075, 0.28, 0.04]} />
              <meshStandardMaterial color="#ffffff" roughness={0.32} />
            </mesh>
            {/* Collar */}
            <mesh position={[0, 0.16, 0.02]} rotation={[0.2, 0, 0]}>
              <cylinderGeometry args={[0.095, 0.125, 0.07, 18]} />
              <meshStandardMaterial color="#e0f2fe" roughness={0.38} />
            </mesh>

            {/* Anime Head */}
            <group ref={headRef} position={[0, 0.34, 0.04]} rotation={[-0.14, 0, 0]}>
              <mesh position={[0, -0.11, -0.01]}>
                <cylinderGeometry args={[0.042, 0.048, 0.09, 12]} />
                <meshStandardMaterial color="#ffe4d6" roughness={0.5} />
              </mesh>
              <mesh castShadow>
                <sphereGeometry args={[0.142, 28, 28]} />
                <meshStandardMaterial color="#ffeadf" roughness={0.48} />
              </mesh>

              {/* Expressive Anime Eyes */}
              {[-0.048, 0.048].map((ex, idx) => (
                <group key={idx} position={[ex, -0.005, 0.128]}>
                  <mesh>
                    <sphereGeometry args={[0.024, 14, 14]} />
                    <meshBasicMaterial color="#0f172a" />
                  </mesh>
                  <mesh position={[0, -0.003, 0.008]}>
                    <sphereGeometry args={[0.019, 14, 14]} />
                    <meshBasicMaterial color="#0284c7" />
                  </mesh>
                  <mesh position={[0.007, 0.007, 0.019]}>
                    <sphereGeometry args={[0.007, 10, 10]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                </group>
              ))}
              {/* Rosy Blush */}
              {[-0.075, 0.075].map((bx, idx) => (
                <mesh key={idx} position={[bx, -0.032, 0.116]} rotation={[0, bx > 0 ? 0.5 : -0.5, 0]}>
                  <circleGeometry args={[0.019, 12]} />
                  <meshBasicMaterial color="#fda4af" transparent opacity={0.6} />
                </mesh>
              ))}

              {/* Layered Anime Blue Hair */}
              <mesh position={[0, 0.035, -0.015]} castShadow>
                <sphereGeometry args={[0.153, 28, 28]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.28} metalness={0.2} />
              </mesh>
              {[-0.11, 0.11].map((hx, idx) => (
                <mesh key={idx} position={[hx, -0.06, 0.06]} rotation={[0.08, 0, hx > 0 ? -0.15 : 0.15]} castShadow>
                  <capsuleGeometry args={[0.036, 0.16, 10, 14]} />
                  <meshStandardMaterial color="#2563eb" roughness={0.3} metalness={0.18} />
                </mesh>
              ))}
              {[-0.055, 0, 0.055].map((fx, idx) => (
                <mesh key={idx} position={[fx, 0.08, 0.125]} rotation={[0.45, 0, fx * -1.4]} castShadow>
                  <coneGeometry args={[0.042, 0.11, 10]} />
                  <meshStandardMaterial color="#2563eb" roughness={0.3} />
                </mesh>
              ))}

              {/* Flowing Long Back Hair */}
              <group ref={hairBackRef} position={[0, 0.0, -0.11]}>
                <mesh position={[0, -0.16, -0.04]} rotation={[0.12, 0, 0]} castShadow>
                  <capsuleGeometry args={[0.112, 0.3, 12, 16]} />
                  <meshStandardMaterial color="#1e40af" roughness={0.32} metalness={0.2} />
                </mesh>
                <mesh position={[-0.075, -0.23, -0.02]} rotation={[0.15, 0, 0.16]} castShadow>
                  <coneGeometry args={[0.078, 0.27, 12]} />
                  <meshStandardMaterial color="#2563eb" roughness={0.32} />
                </mesh>
                <mesh position={[0.075, -0.23, -0.02]} rotation={[0.15, 0, -0.16]} castShadow>
                  <coneGeometry args={[0.078, 0.27, 12]} />
                  <meshStandardMaterial color="#2563eb" roughness={0.32} />
                </mesh>
              </group>

              {/* Glowing Cyber-Fantasy Hairband */}
              <mesh position={[0, 0.095, 0.06]} rotation={[0.25, 0, 0]}>
                <torusGeometry args={[0.146, 0.017, 12, 28, Math.PI]} />
                <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.55} />
              </mesh>
            </group>

            {/* Arms + Fantasy Crystal Golf Club */}
            <group ref={clubPivotRef} position={[0, 0.14, 0.11]}>
              <mesh position={[-0.13, -0.16, 0.09]} rotation={[-0.45, 0, -0.26]} castShadow>
                <capsuleGeometry args={[0.038, 0.25, 10, 12]} />
                <meshStandardMaterial color="#22d3ee" roughness={0.38} />
              </mesh>
              <mesh position={[0.13, -0.16, 0.09]} rotation={[-0.45, 0, 0.26]} castShadow>
                <capsuleGeometry args={[0.038, 0.25, 10, 12]} />
                <meshStandardMaterial color="#22d3ee" roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.31, 0.19]}>
                <sphereGeometry args={[0.048, 14, 14]} />
                <meshStandardMaterial color="#ffffff" roughness={0.45} />
              </mesh>

              <group position={[0, -0.32, 0.2]} rotation={[0.2, 0, 0]}>
                <mesh position={[0, -0.32, 0]} castShadow>
                  <cylinderGeometry args={[0.011, 0.013, 0.74, 14]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.15} />
                </mesh>
                <mesh position={[0, 0.02, 0]}>
                  <cylinderGeometry args={[0.019, 0.019, 0.18, 14]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.5} />
                </mesh>
                <mesh position={[0.055, -0.69, 0]} castShadow>
                  <boxGeometry args={[0.15, 0.058, 0.052]} />
                  <meshStandardMaterial
                    color={clubId === 'PT' ? '#f8fafc' : '#38bdf8'}
                    metalness={0.92}
                    roughness={0.14}
                  />
                </mesh>
                <mesh position={[0.055, -0.69, 0.028]}>
                  <boxGeometry args={[0.095, 0.024, 0.008]} />
                  <meshStandardMaterial
                    color={skillActive ? '#fde047' : '#22d3ee'}
                    emissive={skillActive ? '#f59e0b' : '#06b6d4'}
                    emissiveIntensity={0.85}
                  />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* CUTE ROUND CYBORG MASCOT */}
      <CyborgCaddie
        position={[caddieX, caddieGroundY, caddieZ]}
        phase={phase}
        isPangya={isPangya}
        skillActive={skillActive}
        lastBanner={lastBanner}
      />
    </group>
  );
}
