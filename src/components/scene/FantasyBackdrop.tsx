import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { getTerrainHeight } from '../../physics/terrain';

function createSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PANGYA', 256, 128);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('FANTASY GOLF TOUR', 256, 188);

  return new THREE.CanvasTexture(canvas);
}

function SakuraTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.24, 2.2, 10]} />
        <meshStandardMaterial color="#6e4730" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <dodecahedronGeometry args={[1.28, 1]} />
        <meshStandardMaterial color="#ff9ec4" roughness={0.72} />
      </mesh>
      <mesh position={[-0.82, 2.2, 0.35]} castShadow>
        <dodecahedronGeometry args={[0.88, 1]} />
        <meshStandardMaterial color="#ffc2dc" roughness={0.72} />
      </mesh>
      <mesh position={[0.85, 2.22, -0.3]} castShadow>
        <dodecahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color="#ff85b5" roughness={0.72} />
      </mesh>
      <mesh position={[0.1, 3.3, 0.15]} castShadow>
        <dodecahedronGeometry args={[0.75, 1]} />
        <meshStandardMaterial color="#ffd1e5" roughness={0.72} />
      </mesh>
    </group>
  );
}

function GreenTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]} scale={scale}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.26, 2.4, 10]} />
        <meshStandardMaterial color="#5c3b24" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.85, 0]} castShadow>
        <dodecahedronGeometry args={[1.38, 1]} />
        <meshStandardMaterial color="#38a84b" roughness={0.78} />
      </mesh>
      <mesh position={[0.65, 2.35, 0.5]} castShadow>
        <dodecahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#4ac45d" roughness={0.78} />
      </mesh>
    </group>
  );
}

function FantasyWindmill({ position }: { position: [number, number, number] }) {
  const bladesRef = useRef<THREE.Group>(null);
  const y = getTerrainHeight(position[0], position[2]);

  useFrame((_, dt) => {
    if (bladesRef.current) {
      bladesRef.current.rotation.z -= dt * 0.65;
    }
  });

  return (
    <group position={[position[0], y, position[2]]} rotation={[0, 0.32, 0]}>
      {/* Stone Base */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[1.55, 1.85, 1.0, 12]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.88} />
      </mesh>
      {/* Cream Tower */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[1.05, 1.5, 3.4, 12]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.82} />
      </mesh>
      {/* Conical Blue-Teal Fantasy Roof */}
      <mesh position={[0, 4.95, 0]} castShadow>
        <coneGeometry args={[1.45, 1.6, 12]} />
        <meshStandardMaterial color="#0284c7" roughness={0.65} />
      </mesh>
      {/* Rotating Windmill Blades */}
      <group ref={bladesRef} position={[0, 3.7, 1.25]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.3, 12]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
          <group key={i} rotation={[0, 0, ang]}>
            <mesh position={[0, 1.15, 0]} castShadow>
              <boxGeometry args={[0.1, 2.2, 0.05]} />
              <meshStandardMaterial color="#92400e" />
            </mesh>
            <mesh position={[0.24, 1.3, 0.02]} castShadow>
              <boxGeometry args={[0.42, 1.65, 0.03]} />
              <meshStandardMaterial color="#fffbeb" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function GardenGazebo({ position }: { position: [number, number, number] }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]}>
      {/* Stone Platform */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[1.65, 1.8, 0.24, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </mesh>
      {/* Pillars */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.3, 1.15, Math.sin(a) * 1.3]} castShadow>
            <cylinderGeometry args={[0.07, 0.08, 1.9, 8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
        );
      })}
      {/* Dome / Pagoda Roof */}
      <mesh position={[0, 2.55, 0]} castShadow>
        <coneGeometry args={[1.85, 1.1, 8]} />
        <meshStandardMaterial color="#ec4899" roughness={0.68} />
      </mesh>
      {/* Glowing Crystal Lantern inside */}
      <mesh position={[0, 1.75, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

function CrystalLamp({ position }: { position: [number, number, number] }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]}>
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.08, 1.3, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function WoodenFenceWithBunting() {
  const posts = useMemo(() => {
    const arr: { x: number; z: number; rot: number }[] = [];
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.2;
      const z = -12.6 + Math.abs(i) * 0.25;
      arr.push({ x, z, rot: -i * 0.05 });
    }
    return arr;
  }, []);

  const colors = ['#38bdf8', '#fde047', '#f472b6', '#4ade80'];

  return (
    <group>
      {posts.map((p, idx) => {
        const y = getTerrainHeight(p.x, p.z);
        return (
          <group key={idx} position={[p.x, y, p.z]} rotation={[0, p.rot, 0]}>
            <mesh position={[0, 0.46, 0]} castShadow>
              <boxGeometry args={[0.15, 0.92, 0.15]} />
              <meshStandardMaterial color="#b98b60" roughness={0.85} />
            </mesh>
            {idx < posts.length - 1 && (
              <>
                <mesh position={[1.1, 0.64, 0]} castShadow>
                  <boxGeometry args={[2.2, 0.1, 0.06]} />
                  <meshStandardMaterial color="#c99c72" roughness={0.85} />
                </mesh>
                <mesh position={[1.1, 0.32, 0]} castShadow>
                  <boxGeometry args={[2.2, 0.1, 0.06]} />
                  <meshStandardMaterial color="#c99c72" roughness={0.85} />
                </mesh>
                {/* Festive Pennant Flags */}
                {[0.45, 1.1, 1.75].map((fx, fi) => (
                  <mesh
                    key={fi}
                    position={[fx, 0.8, 0]}
                    rotation={[Math.PI, 0, 0]}
                    castShadow
                  >
                    <coneGeometry args={[0.14, 0.24, 3]} />
                    <meshStandardMaterial color={colors[(idx + fi) % colors.length]} roughness={0.5} />
                  </mesh>
                ))}
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}

function WoodenCart({ position }: { position: [number, number, number] }) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0.56, 0]} castShadow>
        <boxGeometry args={[1.45, 0.45, 0.88]} />
        <meshStandardMaterial color="#9c6b3b" roughness={0.85} />
      </mesh>
      <mesh position={[0.2, 0.85, 0]} castShadow>
        <boxGeometry args={[0.55, 0.35, 0.55]} />
        <meshStandardMaterial color="#c08452" roughness={0.85} />
      </mesh>
      {[-0.52, 0.52].map((wx) =>
        [-0.48, 0.48].map((wz) => (
          <mesh key={`${wx}_${wz}`} position={[wx, 0.28, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.08, 14]} />
            <meshStandardMaterial color="#6e4726" roughness={0.9} />
          </mesh>
        ))
      )}
    </group>
  );
}

function FantasyCottage({
  position,
  rotationY = 0.18,
  roofColor = '#c95b3c',
  scale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  roofColor?: string;
  scale?: number;
}) {
  const y = getTerrainHeight(position[0], position[2]);
  return (
    <group position={[position[0], y, position[2]]} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[4.4, 0.4, 3.6]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.45, 0]} castShadow>
        <boxGeometry args={[4.2, 2.5, 3.4]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.3, 1.95, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} />
      </mesh>
      <mesh position={[1.1, 3.2, -0.6]} castShadow>
        <boxGeometry args={[0.45, 1.1, 0.45]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.9, 1.72]}>
        <boxGeometry args={[0.8, 1.45, 0.06]} />
        <meshStandardMaterial color="#6e4226" roughness={0.85} />
      </mesh>
      {[-1.2, 1.2].map((wx) => (
        <mesh key={wx} position={[wx, 1.5, 1.72]}>
          <boxGeometry args={[0.68, 0.68, 0.06]} />
          <meshStandardMaterial color="#ffd97d" emissive="#ffb703" emissiveIntensity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Signboard({ position }: { position: [number, number, number] }) {
  const y = getTerrainHeight(position[0], position[2]);
  const signTex = useMemo(() => createSignTexture(), []);
  return (
    <group position={[position[0], y, position[2]]} rotation={[0, -0.3, 0]}>
      <mesh position={[-0.75, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 1.8, 10]} />
        <meshStandardMaterial color="#7d502b" roughness={0.9} />
      </mesh>
      <mesh position={[0.75, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 1.8, 10]} />
        <meshStandardMaterial color="#7d502b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.38, 0]} castShadow>
        <boxGeometry args={[1.95, 1.08, 0.12]} />
        <meshStandardMaterial color="#a67244" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.38, 0.07]}>
        <planeGeometry args={[1.72, 0.86]} />
        <meshStandardMaterial map={signTex} roughness={0.4} />
      </mesh>
    </group>
  );
}

function DistantHills() {
  return (
    <group>
      {[
        [-22, -2, -26, 14, 5],
        [0, -2, -30, 18, 6.5],
        [24, -2, -25, 15, 5.5],
        [-26, -2, 0, 14, 4.5],
        [26, -2, 2, 14, 4.5],
      ].map(([x, y, z, r, h], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <coneGeometry args={[r, h, 24]} />
          <meshStandardMaterial color="#2f9e44" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}

export function FantasyBackdrop() {
  return (
    <group>
      <DistantHills />
      <WoodenFenceWithBunting />
      <WoodenCart position={[0.8, 0, -11.5]} />

      {/* Fantasy Village Buildings */}
      <FantasyCottage position={[2.2, 0, -17.2]} rotationY={0.14} roofColor="#e05d44" scale={1.05} />
      <FantasyCottage position={[-12.5, 0, -14.8]} rotationY={0.55} roofColor="#8b5cf6" scale={0.88} />
      <FantasyWindmill position={[-6.8, 0, -18.5]} />
      <GardenGazebo position={[11.4, 0, -9.2]} />
      <Signboard position={[8.2, 0, -12.2]} />

      {/* Glowing Crystal Lamps */}
      <CrystalLamp position={[-5.2, 0, -11.6]} />
      <CrystalLamp position={[5.2, 0, -11.6]} />
      <CrystalLamp position={[10.5, 0, -4.5]} />
      <CrystalLamp position={[-10.5, 0, -4.5]} />

      {/* Drifting Sakura Petals */}
      <Sparkles
        position={[0, 2.4, -3]}
        count={55}
        scale={[22, 5, 24]}
        size={3.4}
        speed={0.5}
        color="#ffb3d1"
      />

      <SakuraTree position={[-9.2, 0, -13.5]} scale={1.25} />
      <SakuraTree position={[-4.5, 0, -14.8]} scale={1.0} />
      <SakuraTree position={[6.2, 0, -14.6]} scale={1.15} />
      <SakuraTree position={[10.8, 0, -12.5]} scale={1.1} />
      <GreenTree position={[-12.2, 0, -7.5]} scale={1.2} />
      <GreenTree position={[-11.8, 0, 2.5]} scale={1.1} />
      <GreenTree position={[12.2, 0, -3.2]} scale={1.15} />
      <GreenTree position={[11.8, 0, 4.8]} scale={1.0} />

      {[-7.2, -3.5, 3.8, 7.2].map((bx, idx) => {
        const bz = -13.2;
        return (
          <mesh key={idx} position={[bx, getTerrainHeight(bx, bz) + 0.35, bz]} castShadow>
            <dodecahedronGeometry args={[0.72, 1]} />
            <meshStandardMaterial color="#ffa6cb" roughness={0.78} />
          </mesh>
        );
      })}
    </group>
  );
}
