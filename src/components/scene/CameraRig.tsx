import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGameStore } from '../../store/gameStore';

export function CameraRig() {
  const { camera } = useThree();
  const targetLook = useRef(new THREE.Vector3(0, 0.5, 0));
  const desiredPos = useRef(new THREE.Vector3(0, 2.2, 5.5));
  const desiredLook = useRef(new THREE.Vector3(0, 0.5, 0));

  useFrame(({ clock }, dt) => {
    const s = useGameStore.getState();
    s.tick(dt);

    const { ballPos, holePos, aimYaw, cameraMode, phase, skillActive, isPangya } =
      useGameStore.getState();
    const fwdX = Math.sin(aimYaw);
    const fwdZ = -Math.cos(aimYaw);
    const t = clock.getElapsedTime();

    if (phase === 'holed') {
      // Celebratory cinematic orbit around the cup
      const orbitAngle = aimYaw + Math.sin(t * 0.6) * 0.75;
      desiredPos.current.set(
        holePos.x - Math.sin(orbitAngle) * 3.1,
        holePos.y + 1.55,
        holePos.z + Math.cos(orbitAngle) * 3.1
      );
      desiredLook.current.set(holePos.x, holePos.y + 0.35, holePos.z);
    } else if (cameraMode === 'drone') {
      // High angled drone view showing the whole Green Grid and slopes
      const midX = (ballPos.x + holePos.x) * 0.5;
      const midZ = (ballPos.z + holePos.z) * 0.5;
      desiredPos.current.set(midX - fwdX * 4.2, 7.6, midZ - fwdZ * 4.2);
      desiredLook.current.set(midX, 0.1, midZ);
    } else if (cameraMode === 'low' && phase !== 'ball_moving') {
      // Dramatic low green-reading camera right behind the ball
      desiredPos.current.set(
        ballPos.x - fwdX * 1.85,
        ballPos.y + 0.58,
        ballPos.z - fwdZ * 1.85
      );
      desiredLook.current.set(
        holePos.x,
        holePos.y + 0.18,
        holePos.z
      );
    } else if (phase === 'ball_moving') {
      // Dynamic chase camera with subtle lateral banking to show off trail
      const sideOffset = isPangya || skillActive ? Math.sin(t * 1.2) * 0.55 : 0.25;
      const rightX = Math.cos(aimYaw) * sideOffset;
      const rightZ = Math.sin(aimYaw) * sideOffset;
      desiredPos.current.set(
        ballPos.x - fwdX * 2.9 + rightX,
        Math.max(ballPos.y + 1.25, 1.15),
        ballPos.z - fwdZ * 2.9 + rightZ
      );
      desiredLook.current.set(
        (ballPos.x * 2 + holePos.x) / 3,
        ballPos.y + 0.14,
        (ballPos.z * 2 + holePos.z) / 3
      );
    } else {
      // Classic Pangya aiming camera with subtle zoom-in during charge / SKILL
      const zoomPull =
        phase === 'power_up' || phase === 'accuracy_return'
          ? 2.85
          : skillActive
          ? 3.05
          : 3.35;
      const height = skillActive ? 1.48 : 1.62;
      desiredPos.current.set(
        ballPos.x - fwdX * zoomPull,
        ballPos.y + height,
        ballPos.z - fwdZ * zoomPull
      );
      desiredLook.current.set(
        ballPos.x + fwdX * 3.2,
        ballPos.y + 0.35,
        ballPos.z + fwdZ * 3.2
      );
    }

    const lerpAmt = Math.min(1, dt * 6.0);
    camera.position.lerp(desiredPos.current, lerpAmt);
    targetLook.current.lerp(desiredLook.current, lerpAmt);
    camera.lookAt(targetLook.current);
  });

  return null;
}
