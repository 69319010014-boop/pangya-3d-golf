import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Cloud, Sky } from '@react-three/drei';
import { TerrainCourse } from './TerrainCourse';
import { FantasyBackdrop } from './FantasyBackdrop';
import { GolferAndCaddie } from './GolferAndCaddie';
import { CameraRig } from './CameraRig';

export function GameScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      camera={{ fov: 46, near: 0.1, far: 160, position: [0, 2.2, 5.8] }}
      className="h-full w-full"
    >
      <color attach="background" args={['#87ceeb']} />
      <fog attach="fog" args={['#c8ebff', 28, 72]} />

      <Sky sunPosition={[18, 22, -15]} turbidity={2.5} rayleigh={0.75} />

      {/* Fluffy Stylized Clouds */}
      <Cloud position={[-14, 11, -28]} speed={0.15} opacity={0.65} segments={16} bounds={[8, 2, 3]} />
      <Cloud position={[16, 12, -32]} speed={0.12} opacity={0.6} segments={16} bounds={[9, 2, 3]} />

      <ambientLight intensity={0.72} color="#fff9eb" />
      <directionalLight
        position={[12, 18, 8]}
        intensity={1.75}
        color="#fff6e0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={55}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
      />
      <hemisphereLight args={['#a5e3ff', '#2a7a34', 0.5]} />

      <CameraRig />
      <TerrainCourse />
      <FantasyBackdrop />
      <GolferAndCaddie />
    </Canvas>
  );
}
