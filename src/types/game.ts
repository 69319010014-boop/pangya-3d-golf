export type ShotPhase =
  | 'aiming'
  | 'power_up'
  | 'accuracy_return'
  | 'swinging'
  | 'ball_moving'
  | 'holed';

export type ClubId = 'PT' | 'SW' | 'PW';

export type CameraMode = 'aim' | 'low' | 'drone' | 'follow';

export type SurfaceType = 'green' | 'fairway' | 'rough' | 'out';

export interface ClubSpec {
  id: ClubId;
  name: string;
  maxDistance: number; // meters
  loftDeg: number; // launch angle in degrees (0 for putter)
  spinFactor: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BallSpin {
  x: number; // -1 (left/draw) to +1 (right/fade)
  y: number; // -1 (backspin) to +1 (topspin)
}

export interface WindState {
  speed: number; // m/s
  angleDeg: number; // 0 = +Z (away), 90 = +X (right)
}

export interface StagePreset {
  id: number;
  label: string;
  ballStart: Vec3;
  holePos: Vec3;
  wind: WindState;
  par: number;
}
