import { BallSpin, ClubSpec, Vec3, WindState } from '../types/game';
import { getSurfaceFriction, getSurfaceType, getTerrainHeight, getTerrainNormal } from './terrain';

export const BALL_RADIUS = 0.042; // visual slightly larger than real golf ball (0.0213m) for 3D readability
export const HOLE_RADIUS = 0.155; // slightly forgiving anime-golf cup radius
const GRAVITY = 9.81;

export interface BallStepResult {
  pos: Vec3;
  vel: Vec3;
  stopped: boolean;
  holed: boolean;
  lipOut: boolean;
  outOfBounds: boolean;
}

/**
 * Compute initial launch velocity for a shot.
 */
export function computeLaunchVelocity(
  club: ClubSpec,
  powerRatio: number, // 0..1.15 (Pangya critical can boost slightly)
  aimYaw: number, // radians, 0 = -Z? Let's define: dir = (sin(aimYaw), 0, -cos(aimYaw)) so 0 faces -Z, or +Z. Let's use: forward = (Math.sin(aimYaw), 0, -Math.cos(aimYaw))
  accuracyOffset: number, // -1..1 (0 = dead center)
  spin: BallSpin,
  isPangya: boolean,
  skillActive: boolean
): Vec3 {
  const effectivePower = Math.max(0.05, powerRatio) * (isPangya ? 1.03 : 1.0) * (skillActive ? 1.08 : 1.0);
  const accuracyPenalty = isPangya ? 0 : accuracyOffset * (club.id === 'PT' ? 0.075 : 0.14);
  const finalYaw = aimYaw + accuracyPenalty + spin.x * 0.04;

  const dirX = Math.sin(finalYaw);
  const dirZ = -Math.cos(finalYaw);

  if (club.id === 'PT') {
    // Putting: calibrate initial speed so v^2 / (2 * friction) ~= targetDistance
    const targetDist = club.maxDistance * effectivePower;
    const friction = getSurfaceFriction('green');
    // Empirical factor for slope & rolling resistance
    const speed = Math.sqrt(2 * friction * targetDist) * 1.06;
    return {
      x: dirX * speed,
      y: 0,
      z: dirZ * speed,
    };
  }

  // Lofted shot (SW / PW)
  const targetDist = club.maxDistance * effectivePower;
  const loftRad = (club.loftDeg * Math.PI) / 180;
  const sin2Theta = Math.sin(2 * loftRad) || 0.5;
  const speed = Math.sqrt((targetDist * GRAVITY) / sin2Theta) * 1.08;
  const vHoriz = speed * Math.cos(loftRad);
  const vVert = speed * Math.sin(loftRad);

  return {
    x: dirX * vHoriz,
    y: vVert,
    z: dirZ * vHoriz,
  };
}

/**
 * Step ball physics by dt seconds (use small substeps for accuracy).
 */
export function stepBallPhysics(
  pos: Vec3,
  vel: Vec3,
  holePos: Vec3,
  wind: WindState,
  spin: BallSpin,
  dt: number
): BallStepResult {
  let x = pos.x;
  let y = pos.y;
  let z = pos.z;
  let vx = vel.x;
  let vy = vel.y;
  let vz = vel.z;

  const groundY = getTerrainHeight(x, z);
  const isAirborne = y > groundY + 0.012 || vy > 0.08;

  if (isAirborne) {
    // Airborne forces: Gravity + Air Drag + Wind + Magnus Spin
    const windRad = (wind.angleDeg * Math.PI) / 180;
    const windVx = Math.sin(windRad) * wind.speed;
    const windVz = -Math.cos(windRad) * wind.speed;

    const relVx = vx - windVx * 0.35;
    const relVz = vz - windVz * 0.35;

    const dragCoeff = 0.14;
    vx -= relVx * dragCoeff * dt;
    vz -= relVz * dragCoeff * dt;
    vy -= GRAVITY * dt;

    // Curve from side spin
    const speedHoriz = Math.hypot(vx, vz);
    if (speedHoriz > 0.2) {
      const perpX = -vz / speedHoriz;
      const perpZ = vx / speedHoriz;
      const curveAccel = spin.x * 1.4;
      vx += perpX * curveAccel * dt;
      vz += perpZ * curveAccel * dt;
    }

    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    const newGroundY = getTerrainHeight(x, z);
    if (y <= newGroundY) {
      y = newGroundY;
      const normal = getTerrainNormal(x, z);
      const vn = vx * normal.x + vy * normal.y + vz * normal.z;
      if (vn < -0.45) {
        // Bounce
        const restitution = 0.42;
        vx -= (1 + restitution) * vn * normal.x;
        vy -= (1 + restitution) * vn * normal.y;
        vz -= (1 + restitution) * vn * normal.z;
        // Apply backspin/topspin on bounce
        const spinFactor = 1 + spin.y * 0.22;
        vx *= 0.72 * spinFactor;
        vz *= 0.72 * spinFactor;
      } else {
        vy = 0;
      }
    }
  } else {
    // Rolling on ground
    const normal = getTerrainNormal(x, z);
    const surface = getSurfaceType(x, z);
    const friction = getSurfaceFriction(surface);

    // Slope acceleration from gravity projected onto ground plane
    const slopeAx = -GRAVITY * normal.x * normal.y * 0.85;
    const slopeAz = -GRAVITY * normal.z * normal.y * 0.85;

    vx += slopeAx * dt;
    vz += slopeAz * dt;

    const speed = Math.hypot(vx, vz);
    if (speed > 0.0001) {
      const decel = friction * dt;
      if (speed <= decel && Math.hypot(slopeAx, slopeAz) < friction * 0.65) {
        vx = 0;
        vz = 0;
      } else {
        const scale = Math.max(0, speed - decel) / speed;
        vx *= scale;
        vz *= scale;
      }
    }

    x += vx * dt;
    z += vz * dt;
    y = getTerrainHeight(x, z);
    vy = 0;
  }

  // Check Out of Bounds
  const surfaceAfter = getSurfaceType(x, z);
  if (surfaceAfter === 'out') {
    return {
      pos: { x, y, z },
      vel: { x: 0, y: 0, z: 0 },
      stopped: true,
      holed: false,
      lipOut: false,
      outOfBounds: true,
    };
  }

  // Check Hole Capture
  const dx = x - holePos.x;
  const dz = z - holePos.z;
  const distToHole = Math.hypot(dx, dz);
  const groundAtBall = getTerrainHeight(x, z);
  const heightAboveGround = y - groundAtBall;
  const horizSpeed = Math.hypot(vx, vz);

  let lipOut = false;
  if (distToHole < HOLE_RADIUS && heightAboveGround < 0.14) {
    if (horizSpeed < 3.4) {
      // Captured!
      return {
        pos: { x: holePos.x, y: getTerrainHeight(holePos.x, holePos.z) - 0.06, z: holePos.z },
        vel: { x: 0, y: 0, z: 0 },
        stopped: true,
        holed: true,
        lipOut: false,
        outOfBounds: false,
      };
    } else {
      // Lip-out deflection when going too fast!
      lipOut = true;
      const nx = dx / (distToHole || 1);
      const nz = dz / (distToHole || 1);
      vx = vx * 0.55 + nx * 0.6;
      vz = vz * 0.55 + nz * 0.6;
    }
  }

  const finalSpeed = Math.hypot(vx, vy, vz);
  const stopped = !isAirborne && finalSpeed < 0.035;

  return {
    pos: { x, y, z },
    vel: stopped ? { x: 0, y: 0, z: 0 } : { x: vx, y: vy, z: vz },
    stopped,
    holed: false,
    lipOut,
    outOfBounds: false,
  };
}

/**
 * Predict trajectory points for aiming line / Skill preview.
 */
export function predictTrajectory(
  startPos: Vec3,
  club: ClubSpec,
  powerRatio: number,
  aimYaw: number,
  spin: BallSpin,
  wind: WindState,
  holePos: Vec3,
  skillActive: boolean
): Vec3[] {
  const vel = computeLaunchVelocity(club, powerRatio, aimYaw, 0, spin, true, skillActive);
  let pos = { ...startPos };
  let curVel = { ...vel };
  const points: Vec3[] = [{ ...pos }];

  const dt = 0.03;
  const maxSteps = 120;
  for (let i = 0; i < maxSteps; i++) {
    const res = stepBallPhysics(pos, curVel, holePos, wind, spin, dt);
    pos = res.pos;
    curVel = res.vel;
    if (i % 2 === 0) {
      points.push({ x: pos.x, y: pos.y + 0.03, z: pos.z });
    }
    if (res.stopped || res.holed || res.outOfBounds) break;
  }
  return points;
}
