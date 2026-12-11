import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import { getSurfaceType, getTerrainHeight, getTerrainNormal } from '../../physics/terrain';
import { useGameStore } from '../../store/gameStore';
import { BALL_RADIUS, HOLE_RADIUS } from '../../physics/ballPhysics';

const TERRAIN_SIZE = 38;
const SEGMENTS = 160;

function createGrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  // Fine manicured turf grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = 225 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${shade}, 255, ${shade})`;
    ctx.fillRect(x, y, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

export function TerrainCourse() {
  const holePos = useGameStore((s) => s.holePos);
  const ballPos = useGameStore((s) => s.ballPos);
  const showGrid = useGameStore((s) => s.showGrid);
  const phase = useGameStore((s) => s.phase);

  const grassTex = useMemo(() => createGrassTexture(), []);

  // High-res vertex-colored terrain geometry with striped putting green
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const surface = getSurfaceType(x, z);
      if (surface === 'green') {
        const stripe = Math.floor((z + 20) * 1.15) % 2 === 0;
        c.set(stripe ? '#34d93f' : '#26bd31');
      } else if (surface === 'fairway') {
        const stripe = Math.floor((z + 20) * 0.9) % 2 === 0;
        c.set(stripe ? '#1fa129' : '#188822');
      } else if (surface === 'rough') {
        c.set('#186e1f');
      } else {
        c.set('#145819');
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Build Green Grid lines conforming to terrain height
  const gridGeo = useMemo(() => {
    const points: number[] = [];
    const min = -9.5;
    const max = 9.5;
    const step = 1.1;
    const sub = 0.3;

    for (let x = min; x <= max; x += step) {
      for (let z = min; z < max; z += sub) {
        if (getSurfaceType(x, z) !== 'green' && getSurfaceType(x, z + sub) !== 'green') continue;
        points.push(x, getTerrainHeight(x, z) + 0.015, z);
        points.push(x, getTerrainHeight(x, z + sub) + 0.015, z + sub);
      }
    }
    for (let z = min; z <= max; z += step) {
      for (let x = min; x < max; x += sub) {
        if (getSurfaceType(x, z) !== 'green' && getSurfaceType(x + sub, z) !== 'green') continue;
        points.push(x, getTerrainHeight(x, z) + 0.015, z);
        points.push(x + sub, getTerrainHeight(x + sub, z) + 0.015, z);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geo;
  }, []);

  // Slope indicator dots on the Green Grid
  const slopeDotsRef = useRef<THREE.InstancedMesh>(null);
  const dotSeeds = useMemo(() => {
    const seeds: { x: number; z: number; nx: number; nz: number }[] = [];
    for (let x = -8.4; x <= 8.4; x += 1.1) {
      for (let z = -8.4; z <= 8.4; z += 1.1) {
        if (getSurfaceType(x, z) === 'green') {
          const n = getTerrainNormal(x, z);
          seeds.push({ x, z, nx: -n.x, nz: -n.z });
        }
      }
    }
    return seeds;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!slopeDotsRef.current || !showGrid) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < dotSeeds.length; i++) {
      const s = dotSeeds[i];
      const slopeMag = Math.hypot(s.nx, s.nz);
      const cycle = ((t * (0.6 + slopeMag * 5.0)) % 1) - 0.5;
      const dx = s.x + s.nx * cycle * 2.2;
      const dz = s.z + s.nz * cycle * 2.2;
      const dy = getTerrainHeight(dx, dz) + 0.022;
      dummy.position.set(dx, dy, dz);
      dummy.rotation.x = -Math.PI / 2;
      dummy.scale.setScalar(0.04);
      dummy.updateMatrix();
      slopeDotsRef.current.setMatrixAt(i, dummy.matrix);
    }
    slopeDotsRef.current.instanceMatrix.needsUpdate = true;
  });

  const holeY = getTerrainHeight(holePos.x, holePos.z);
  const distToHole = Math.hypot(holePos.x - ballPos.x, holePos.z - ballPos.z);
  const elevDiff = holeY - ballPos.y;

  return (
    <group>
      {/* Main Terrain with Manicured Turf Texture */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial map={grassTex} vertexColors roughness={0.86} metalness={0.02} />
      </mesh>

      {/* Green Grid & Animated Slope Dots */}
      {showGrid && (
        <group>
          <lineSegments geometry={gridGeo}>
            <lineBasicMaterial color="#8aff85" transparent opacity={0.5} />
          </lineSegments>
          <instancedMesh ref={slopeDotsRef} args={[undefined, undefined, dotSeeds.length]}>
            <circleGeometry args={[1, 10]} />
            <meshBasicMaterial color="#f0ffbd" transparent opacity={0.9} />
          </instancedMesh>
        </group>
      )}

      {/* Hole Cup & Multi-layered Glowing Green Beam */}
      <group position={[holePos.x, holeY, holePos.z]}>
        {/* White cup rim */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 0]}>
          <ringGeometry args={[HOLE_RADIUS * 0.84, HOLE_RADIUS, 36]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        {/* Dark cup interior */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <circleGeometry args={[HOLE_RADIUS * 0.84, 36]} />
          <meshBasicMaterial color="#0b130c" />
        </mesh>

        {/* Inner Bright Beam */}
        <mesh position={[0, 2.3, 0]}>
          <cylinderGeometry args={[0.055, 0.095, 4.6, 24, 1, true]} />
          <meshBasicMaterial
            color="#86efac"
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Outer Soft Aura Beam */}
        <mesh position={[0, 2.3, 0]}>
          <cylinderGeometry args={[0.14, 0.2, 4.6, 24, 1, true]} />
          <meshBasicMaterial
            color="#22c55e"
            transparent
            opacity={0.18}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <Sparkles position={[0, 1.0, 0]} count={16} scale={[0.4, 2.2, 0.4]} size={2.5} speed={0.8} color="#86efac" />

        {/* Flagpole */}
        {distToHole > 1.1 && (
          <group>
            <mesh position={[0, 0.95, 0]} castShadow>
              <cylinderGeometry args={[0.014, 0.014, 1.9, 12]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.5} roughness={0.25} />
            </mesh>
            <mesh position={[0.19, 1.72, 0]} castShadow>
              <boxGeometry args={[0.38, 0.23, 0.02]} />
              <meshStandardMaterial color="#ef4444" roughness={0.45} />
            </mesh>
          </group>
        )}

        {/* Floating Distance & Elevation Badge above Hole */}
        {phase !== 'holed' && (
          <Html position={[0, 1.35, 0]} center distanceFactor={9} zIndexRange={[10, 0]}>
            <div className="pointer-events-none flex flex-col items-center select-none">
              <div className="flex items-center gap-1.5 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-bold text-white shadow-lg ring-1 ring-emerald-400/70 backdrop-blur-sm">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500 ring-1 ring-white" />
                <span>{elevDiff >= 0 ? `+${elevDiff.toFixed(2)}m` : `${elevDiff.toFixed(2)}m`}</span>
              </div>
              <div className="mt-0.5 text-sm font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                {distToHole.toFixed(2)}m
              </div>
            </div>
          </Html>
        )}
      </group>

      {/* Ball Ground Shadow Helper */}
      <mesh
        position={[ballPos.x, getTerrainHeight(ballPos.x, ballPos.z) + 0.009, ballPos.z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[BALL_RADIUS * 1.2, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.32} />
      </mesh>
    </group>
  );
}
