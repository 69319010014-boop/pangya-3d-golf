import { create } from 'zustand';
import {
  BallSpin,
  CameraMode,
  ClubId,
  ClubSpec,
  ShotPhase,
  StagePreset,
  Vec3,
  WindState,
} from '../types/game';
import { getTerrainHeight } from '../physics/terrain';
import { computeLaunchVelocity, stepBallPhysics } from '../physics/ballPhysics';
import { playClickSound, playCupDropSound, playPangyaHitSound } from '../utils/sound';

export const CLUBS: Record<ClubId, ClubSpec> = {
  PT: { id: 'PT', name: 'Putter', maxDistance: 10.0, loftDeg: 0, spinFactor: 0.4 },
  SW: { id: 'SW', name: 'Sand Wedge', maxDistance: 14.0, loftDeg: 46, spinFactor: 1.0 },
  PW: { id: 'PW', name: 'Pitching Wedge', maxDistance: 18.0, loftDeg: 38, spinFactor: 0.85 },
};

export const PANGYA_CENTER = 0.08; // 8% from right edge of bar (where PANGYA badge sits)
export const PANGYA_TOLERANCE = 0.045;

function makePos(x: number, z: number): Vec3 {
  return { x, y: getTerrainHeight(x, z), z };
}

export const STAGES: StagePreset[] = [
  {
    id: 1,
    label: 'Stage 1 — Classic Green',
    ballStart: makePos(0.15, 2.35),
    holePos: makePos(-0.25, -1.68),
    wind: { speed: 1.4, angleDeg: 35 },
    par: 2,
  },
  {
    id: 2,
    label: 'Stage 2 — Gentle Break',
    ballStart: makePos(-2.6, 3.2),
    holePos: makePos(1.8, -2.1),
    wind: { speed: 2.6, angleDeg: 115 },
    par: 2,
  },
  {
    id: 3,
    label: 'Stage 3 — Ridge Challenge',
    ballStart: makePos(3.5, 4.1),
    holePos: makePos(-1.6, -3.3),
    wind: { speed: 3.2, angleDeg: 240 },
    par: 3,
  },
  {
    id: 4,
    label: 'Stage 4 — Long Approach',
    ballStart: makePos(-4.2, 6.2),
    holePos: makePos(2.2, -3.5),
    wind: { speed: 4.1, angleDeg: 310 },
    par: 3,
  },
  {
    id: 5,
    label: 'Stage 5 — Master Putt',
    ballStart: makePos(4.8, 5.8),
    holePos: makePos(-3.2, -4.4),
    wind: { speed: 4.8, angleDeg: 165 },
    par: 3,
  },
];

function yawToTarget(from: Vec3, to: Vec3): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return Math.atan2(dx, -dz);
}

interface GameStore {
  stageIndex: number;
  phase: ShotPhase;
  paused: boolean;
  showInfo: boolean;

  clubId: ClubId;
  cameraMode: CameraMode;
  showGrid: boolean;

  ballPos: Vec3;
  lastBallPos: Vec3;
  ballVel: Vec3;
  holePos: Vec3;
  wind: WindState;

  aimYaw: number;
  spin: BallSpin;

  // 3-click bar: 0 = right (PANGYA zone), 1 = left (max power 10m/club max)
  barCursor: number;
  barDirection: 1 | -1;
  lockedPower: number | null; // 0..1
  accuracyOffset: number;
  isPangya: boolean;
  lastBanner: string | null;

  // Progression & Skill
  pt: number;
  maxPt: number;
  strokes: number;
  skillGauge: number; // 0..100
  skillActive: boolean;

  // Actions
  togglePause: () => void;
  toggleInfo: () => void;
  toggleGrid: () => void;
  cycleCamera: () => void;
  setClub: (id: ClubId) => void;
  adjustAim: (deltaRad: number) => void;
  setAimYaw: (yaw: number) => void;
  setSpin: (spin: BallSpin) => void;
  toggleSkill: () => void;
  selectStage: (index: number) => void;
  resetShot: () => void;

  // 3-Click Bar interaction
  handleBarAction: () => void;
  tick: (dt: number) => void;
}

const initialStage = STAGES[0];

export const useGameStore = create<GameStore>((set, get) => ({
  stageIndex: 0,
  phase: 'aiming',
  paused: false,
  showInfo: false,

  clubId: 'PT',
  cameraMode: 'aim',
  showGrid: true,

  ballPos: { ...initialStage.ballStart },
  lastBallPos: { ...initialStage.ballStart },
  ballVel: { x: 0, y: 0, z: 0 },
  holePos: { ...initialStage.holePos },
  wind: { ...initialStage.wind },

  aimYaw: yawToTarget(initialStage.ballStart, initialStage.holePos),
  spin: { x: 0, y: 0 },

  barCursor: PANGYA_CENTER,
  barDirection: 1,
  lockedPower: null,
  accuracyOffset: 0,
  isPangya: false,
  lastBanner: null,

  pt: 1790,
  maxPt: 8000,
  strokes: 0,
  skillGauge: 65,
  skillActive: false,

  togglePause: () => set((s) => ({ paused: !s.paused })),
  toggleInfo: () => set((s) => ({ showInfo: !s.showInfo })),
  toggleGrid: () => {
    playClickSound(720);
    set((s) => ({ showGrid: !s.showGrid }));
  },
  cycleCamera: () => {
    playClickSound(620);
    set((s) => ({
      cameraMode:
        s.cameraMode === 'aim' ? 'low' : s.cameraMode === 'low' ? 'drone' : 'aim',
    }));
  },
  setClub: (clubId) => {
    const s = get();
    if (s.phase !== 'aiming') return;
    playClickSound(540);
    set({ clubId });
  },
  adjustAim: (deltaRad) => {
    const s = get();
    if (s.phase !== 'aiming') return;
    set({ aimYaw: s.aimYaw + deltaRad });
  },
  setAimYaw: (aimYaw) => {
    if (get().phase !== 'aiming') return;
    set({ aimYaw });
  },
  setSpin: (spin) => {
    if (get().phase !== 'aiming') return;
    set({
      spin: {
        x: Math.max(-1, Math.min(1, spin.x)),
        y: Math.max(-1, Math.min(1, spin.y)),
      },
    });
  },
  toggleSkill: () => {
    const s = get();
    if (s.phase !== 'aiming') return;
    if (s.skillGauge < 30 && !s.skillActive) return;
    playClickSound(880);
    set({ skillActive: !s.skillActive });
  },
  selectStage: (index) => {
    const stage = STAGES[index] ?? STAGES[0];
    playClickSound(700);
    set({
      stageIndex: index,
      phase: 'aiming',
      paused: false,
      ballPos: { ...stage.ballStart },
      lastBallPos: { ...stage.ballStart },
      ballVel: { x: 0, y: 0, z: 0 },
      holePos: { ...stage.holePos },
      wind: { ...stage.wind },
      aimYaw: yawToTarget(stage.ballStart, stage.holePos),
      spin: { x: 0, y: 0 },
      barCursor: PANGYA_CENTER,
      barDirection: 1,
      lockedPower: null,
      accuracyOffset: 0,
      isPangya: false,
      lastBanner: null,
      strokes: 0,
      cameraMode: 'aim',
      skillActive: false,
    });
  },
  resetShot: () => {
    const s = get();
    get().selectStage(s.stageIndex);
  },

  handleBarAction: () => {
    const s = get();
    if (s.paused) return;

    if (s.phase === 'aiming') {
      playClickSound(600);
      set({
        phase: 'power_up',
        barCursor: PANGYA_CENTER,
        barDirection: 1,
        lockedPower: null,
        isPangya: false,
        lastBanner: null,
        cameraMode: 'aim',
      });
      return;
    }

    if (s.phase === 'power_up') {
      playClickSound(760);
      set({
        phase: 'accuracy_return',
        lockedPower: Math.max(0.06, s.barCursor),
        barDirection: -1,
      });
      return;
    }

    if (s.phase === 'accuracy_return') {
      const offset = (s.barCursor - PANGYA_CENTER) / 0.14;
      const clampedOffset = Math.max(-1, Math.min(1, offset));
      const pangya = Math.abs(s.barCursor - PANGYA_CENTER) <= PANGYA_TOLERANCE;
      const club = CLUBS[s.clubId];
      const power = s.lockedPower ?? 0.5;

      playPangyaHitSound(pangya, club.id === 'PT');

      const launchVel = computeLaunchVelocity(
        club,
        power,
        s.aimYaw,
        clampedOffset,
        s.spin,
        pangya,
        s.skillActive
      );

      set({
        phase: 'swinging',
        accuracyOffset: clampedOffset,
        isPangya: pangya,
        lastBanner: pangya ? 'PANGYA!!' : Math.abs(clampedOffset) < 0.35 ? 'NICE SHOT!' : 'MISS...',
        lastBallPos: { ...s.ballPos },
        strokes: s.strokes + 1,
        pt: Math.min(s.maxPt, s.pt + (pangya ? 250 : 60)),
        skillGauge: s.skillActive
          ? Math.max(0, s.skillGauge - 30)
          : Math.min(100, s.skillGauge + (pangya ? 25 : 10)),
      });

      // Short swing animation delay (~220ms) before ball launches
      setTimeout(() => {
        const cur = get();
        if (cur.phase !== 'swinging') return;
        set({
          phase: 'ball_moving',
          ballVel: launchVel,
          cameraMode: 'follow',
        });
      }, 240);
    }
  },

  tick: (dt) => {
    const s = get();
    if (s.paused) return;

    const clampedDt = Math.min(dt, 0.05);

    // 1. Animate 3-Click Bar
    if (s.phase === 'power_up') {
      const speed = 0.78;
      let next = s.barCursor + s.barDirection * speed * clampedDt;
      let dir = s.barDirection;
      if (next >= 1.0) {
        next = 1.0;
        dir = -1;
      } else if (next <= 0.0) {
        next = 0.0;
        dir = 1;
      }
      set({ barCursor: next, barDirection: dir });
    } else if (s.phase === 'accuracy_return') {
      const speed = 0.92;
      const next = s.barCursor - speed * clampedDt;
      if (next <= -0.05) {
        // Missed returning click: auto-hit with penalty
        set({ barCursor: 0.0 });
        get().handleBarAction();
      } else {
        set({ barCursor: next });
      }
    }

    // 2. Step Ball Physics
    if (s.phase === 'ball_moving') {
      const subSteps = 4;
      const subDt = clampedDt / subSteps;
      let pos = s.ballPos;
      let vel = s.ballVel;
      let holed = false;
      let stopped = false;
      let outOfBounds = false;
      let lipOut = false;

      for (let i = 0; i < subSteps; i++) {
        const res = stepBallPhysics(pos, vel, s.holePos, s.wind, s.spin, subDt);
        pos = res.pos;
        vel = res.vel;
        if (res.lipOut) lipOut = true;
        if (res.holed) {
          holed = true;
          break;
        }
        if (res.outOfBounds) {
          outOfBounds = true;
          break;
        }
        if (res.stopped) {
          stopped = true;
          break;
        }
      }

      if (holed) {
        playCupDropSound();
        const par = STAGES[s.stageIndex]?.par ?? 2;
        const diff = s.strokes - par;
        const label =
          s.strokes === 1
            ? 'HOLE IN ONE!!'
            : diff <= -2
            ? 'EAGLE!'
            : diff === -1
            ? 'BIRDIE!'
            : diff === 0
            ? 'PAR!'
            : `+${diff} BOGEY`;
        set({
          ballPos: pos,
          ballVel: { x: 0, y: 0, z: 0 },
          phase: 'holed',
          lastBanner: label,
          pt: Math.min(s.maxPt, s.pt + (s.strokes === 1 ? 1200 : 450)),
          skillActive: false,
        });
      } else if (outOfBounds) {
        set({
          ballPos: { ...s.lastBallPos },
          ballVel: { x: 0, y: 0, z: 0 },
          phase: 'aiming',
          cameraMode: 'aim',
          aimYaw: yawToTarget(s.lastBallPos, s.holePos),
          barCursor: PANGYA_CENTER,
          lockedPower: null,
          lastBanner: 'OUT OF BOUNDS! (+1)',
          strokes: s.strokes + 1,
          skillActive: false,
        });
      } else if (stopped) {
        set({
          ballPos: pos,
          ballVel: { x: 0, y: 0, z: 0 },
          phase: 'aiming',
          cameraMode: 'aim',
          aimYaw: yawToTarget(pos, s.holePos),
          barCursor: PANGYA_CENTER,
          lockedPower: null,
          lastBanner: lipOut ? 'LIP OUT!' : null,
          skillActive: false,
        });
      } else {
        set({
          ballPos: pos,
          ballVel: vel,
          lastBanner: lipOut ? 'LIP OUT!' : s.lastBanner,
        });
      }
    }
  },
}));
