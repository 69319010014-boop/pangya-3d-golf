import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { ShotPhase } from '../../types/game';

export type CyborgMood = 'happy' | 'focused' | 'laugh' | 'sad';

function drawCyborgFace(canvas: HTMLCanvasElement, mood: CyborgMood, blink: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark glossy LED screen background
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle scanline glow
  ctx.fillStyle = 'rgba(34, 211, 238, 0.06)';
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawCheeks = (color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(58, 152, 18, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(198, 152, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  if (mood === 'laugh') {
    drawCheeks('rgba(251, 113, 133, 0.75)');
    // Sparkling Star / Joyful ^_^ eyes
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    // Left >
    ctx.beginPath();
    ctx.moveTo(54, 96);
    ctx.lineTo(94, 114);
    ctx.lineTo(54, 132);
    ctx.stroke();
    // Right <
    ctx.beginPath();
    ctx.moveTo(202, 96);
    ctx.lineTo(162, 114);
    ctx.lineTo(202, 132);
    ctx.stroke();

    // Big laughing D mouth
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 146, 28, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (mood === 'sad') {
    drawCheeks('rgba(96, 165, 250, 0.45)');
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 9;
    // Droopy sad eyes
    ctx.beginPath();
    ctx.moveTo(56, 118);
    ctx.quadraticCurveTo(76, 100, 96, 122);
    ctx.moveTo(160, 122);
    ctx.quadraticCurveTo(180, 100, 200, 118);
    ctx.stroke();

    // Little teardrops
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(54, 138, 6, 0, Math.PI * 2);
    ctx.arc(202, 138, 6, 0, Math.PI * 2);
    ctx.fill();

    // Wavy sad mouth
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 174, 18, Math.PI * 1.15, Math.PI * 1.85, false);
    ctx.stroke();
    return;
  }

  if (mood === 'focused') {
    drawCheeks('rgba(244, 114, 182, 0.55)');
    // Determined glowing cyan eyes
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.ellipse(78, 116, 16, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(178, 116, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye highlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(84, 106, 6, 0, Math.PI * 2);
    ctx.arc(184, 106, 6, 0, Math.PI * 2);
    ctx.fill();

    // Confident cat-smile
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(118, 152, 10, 0, Math.PI, false);
    ctx.arc(138, 152, 10, 0, Math.PI, false);
    ctx.stroke();
    return;
  }

  // Default 'happy' mood
  drawCheeks('rgba(251, 113, 133, 0.65)');
  if (blink) {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(78, 118, 18, Math.PI * 1.1, Math.PI * 1.9, false);
    ctx.moveTo(160, 118);
    ctx.arc(178, 118, 18, Math.PI * 1.1, Math.PI * 1.9, false);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.ellipse(78, 114, 17, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(178, 114, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(84, 104, 6.5, 0, Math.PI * 2);
    ctx.arc(184, 104, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute smile
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 146, 16, 0.15 * Math.PI, 0.85 * Math.PI, false);
  ctx.stroke();
}

interface CyborgCaddieProps {
  position: [number, number, number];
  phase: ShotPhase;
  isPangya: boolean;
  skillActive: boolean;
  lastBanner: string | null;
}

export function CyborgCaddie({
  position,
  phase,
  isPangya,
  skillActive,
  lastBanner,
}: CyborgCaddieProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const blinkRef = useRef(false);

  const mood: CyborgMood = useMemo(() => {
    if (phase === 'holed' || (isPangya && (phase === 'swinging' || phase === 'ball_moving'))) {
      return 'laugh';
    }
    if (
      lastBanner &&
      (lastBanner.includes('MISS') || lastBanner.includes('LIP OUT') || lastBanner.includes('OUT OF BOUNDS'))
    ) {
      return 'sad';
    }
    if (phase === 'power_up' || phase === 'accuracy_return' || skillActive) {
      return 'focused';
    }
    return 'happy';
  }, [phase, isPangya, skillActive, lastBanner]);

  const { faceCanvas, faceTex } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    drawCyborgFace(canvas, 'happy', false);
    tex.needsUpdate = true;
    return { faceCanvas: canvas, faceTex: tex };
  }, []);

  useEffect(() => {
    drawCyborgFace(faceCanvas, mood, blinkRef.current);
    faceTex.needsUpdate = true;
  }, [faceCanvas, faceTex, mood]);

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();

    // Periodic cute blink in happy mode
    const shouldBlink = mood === 'happy' && Math.sin(t * 1.4) > 0.96;
    if (shouldBlink !== blinkRef.current) {
      blinkRef.current = shouldBlink;
      drawCyborgFace(faceCanvas, mood, shouldBlink);
      faceTex.needsUpdate = true;
    }

    if (bodyRef.current) {
      if (mood === 'laugh') {
        bodyRef.current.position.y = 1.12 + Math.abs(Math.sin(t * 7.5)) * 0.22;
        bodyRef.current.rotation.z = Math.sin(t * 6) * 0.14;
        bodyRef.current.rotation.y = -0.45 + Math.sin(t * 3.5) * 0.25;
      } else if (mood === 'sad') {
        bodyRef.current.position.y = 0.88 + Math.sin(t * 1.6) * 0.04;
        bodyRef.current.rotation.z = Math.sin(t * 4.5) * 0.08;
        bodyRef.current.rotation.x = 0.2;
      } else if (mood === 'focused') {
        bodyRef.current.position.y = 1.06 + Math.sin(t * 4.2) * 0.06;
        bodyRef.current.rotation.z = 0;
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, -0.06, dt * 8);
        bodyRef.current.rotation.y = -0.48;
      } else {
        bodyRef.current.position.y = 1.05 + Math.sin(t * 2.5) * 0.1;
        bodyRef.current.rotation.z = Math.sin(t * 1.7) * 0.06;
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 8);
        bodyRef.current.rotation.y = -0.48 + Math.sin(t * 1.0) * 0.15;
      }
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (mood === 'laugh') {
        leftArmRef.current.position.y = 0.08 + Math.sin(t * 9) * 0.08;
        rightArmRef.current.position.y = 0.08 - Math.sin(t * 9) * 0.08;
        leftArmRef.current.rotation.z = 0.65;
        rightArmRef.current.rotation.z = -0.65;
      } else if (mood === 'sad') {
        leftArmRef.current.position.y = -0.14;
        rightArmRef.current.position.y = -0.14;
        leftArmRef.current.rotation.z = -0.2;
        rightArmRef.current.rotation.z = 0.2;
      } else {
        leftArmRef.current.position.y = -0.04 + Math.sin(t * 3) * 0.03;
        rightArmRef.current.position.y = -0.04 - Math.sin(t * 3) * 0.03;
        leftArmRef.current.rotation.z = 0.25;
        rightArmRef.current.rotation.z = -0.25;
      }
    }

    if (haloRef.current) {
      haloRef.current.rotation.z += dt * (mood === 'laugh' || mood === 'focused' ? 3.5 : 1.4);
    }
  });

  return (
    <group position={position}>
      {/* Ground Hover Shadow */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.3, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.26} />
      </mesh>

      <group ref={bodyRef} position={[0, 1.05, 0]}>
        {/* Main Glossy Round Cyborg Sphere */}
        <mesh castShadow>
          <sphereGeometry args={[0.27, 28, 28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.18} metalness={0.25} />
        </mesh>

        {/* Cyan Glowing Waist Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.272, 0.018, 12, 32]} />
          <meshStandardMaterial
            color={mood === 'laugh' ? '#fde047' : '#22d3ee'}
            emissive={mood === 'laugh' ? '#f59e0b' : '#06b6d4'}
            emissiveIntensity={0.85}
          />
        </mesh>

        {/* Curved Front LED Visor Screen */}
        <mesh position={[0, 0.02, 0.04]} rotation={[0, 0, 0]}>
          <sphereGeometry args={[0.242, 24, 24, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.28, Math.PI * 0.44]} />
          <meshBasicMaterial map={faceTex} />
        </mesh>

        {/* Cute Cyber Ear-Fins (Headset style) */}
        {[-0.27, 0.27].map((ex, idx) => (
          <group key={idx} position={[ex, 0.04, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 0.045, 16]} />
              <meshStandardMaterial color="#0ea5e9" roughness={0.25} metalness={0.4} />
            </mesh>
            <mesh position={[ex > 0 ? 0.02 : -0.02, 0.14, 0]} rotation={[0, 0, ex > 0 ? -0.25 : 0.25]}>
              <capsuleGeometry args={[0.022, 0.14, 8, 10]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={0.35} />
            </mesh>
          </group>
        ))}

        {/* Floating Little Cyber Hands */}
        <mesh ref={leftArmRef} position={[-0.36, -0.04, 0.08]} castShadow>
          <capsuleGeometry args={[0.042, 0.09, 8, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.2} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.36, -0.04, 0.08]} castShadow>
          <capsuleGeometry args={[0.042, 0.09, 8, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.2} />
        </mesh>

        {/* Hover Thruster Ring Underneath */}
        <mesh position={[0, -0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.12, 0.02, 10, 24]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* Floating Holo-Halo above head */}
        <mesh ref={haloRef} position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.14, 0.012, 8, 24, Math.PI * 1.4]} />
          <meshStandardMaterial
            color={mood === 'laugh' ? '#fde047' : '#38bdf8'}
            emissive={mood === 'laugh' ? '#f59e0b' : '#0284c7'}
            emissiveIntensity={0.9}
          />
        </mesh>

        {mood === 'laugh' && (
          <Sparkles count={18} scale={0.9} size={3.5} speed={1.5} color="#fde047" />
        )}
      </group>
    </group>
  );
}
