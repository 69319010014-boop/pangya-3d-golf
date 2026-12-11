import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Grid, Info, Pause, Play, RotateCcw, Sparkles, Video } from 'lucide-react';
import { CLUBS, PANGYA_CENTER, STAGES, useGameStore } from '../../store/gameStore';
import { ClubId } from '../../types/game';

function AnimePortraitSvg({ hair, eye, accent }: { hair: string; eye: string; accent: string }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full">
      <circle cx="24" cy="24" r="22" fill={accent} opacity="0.25" />
      {/* Back Hair */}
      <ellipse cx="24" cy="25" rx="15" ry="17" fill={hair} />
      {/* Face */}
      <circle cx="24" cy="24" r="11" fill="#ffe8dc" />
      {/* Eyes */}
      <ellipse cx="19.5" cy="24" rx="2.2" ry="2.8" fill={eye} />
      <ellipse cx="28.5" cy="24" rx="2.2" ry="2.8" fill={eye} />
      <circle cx="20.2" cy="23" r="0.8" fill="#ffffff" />
      <circle cx="29.2" cy="23" r="0.8" fill="#ffffff" />
      {/* Blush */}
      <ellipse cx="16.5" cy="27.5" rx="2" ry="1" fill="#fda4af" opacity="0.7" />
      <ellipse cx="31.5" cy="27.5" rx="2" ry="1" fill="#fda4af" opacity="0.7" />
      {/* Front Bangs */}
      <path d="M12 20 Q24 10 36 20 Q30 16 24 19 Q18 16 12 20 Z" fill={hair} />
    </svg>
  );
}

function CyborgBadgeSvg() {
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
      {/* Ears */}
      <rect x="2" y="13" width="4" height="10" rx="2" fill="#0ea5e9" />
      <rect x="30" y="13" width="4" height="10" rx="2" fill="#0ea5e9" />
      {/* Round Body */}
      <circle cx="18" cy="18" r="14" fill="#f8fafc" stroke="#22d3ee" strokeWidth="2.5" />
      {/* LED Visor */}
      <rect x="8" y="11" width="20" height="13" rx="6" fill="#0f172a" />
      {/* Happy Cyan Eyes */}
      <circle cx="14" cy="17" r="2.2" fill="#22d3ee" />
      <circle cx="22" cy="17" r="2.2" fill="#22d3ee" />
      <path d="M15 20.5 Q18 22.5 21 20.5" stroke="#22d3ee" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function ClubIconSvg({ clubId }: { clubId: ClubId }) {
  return (
    <svg viewBox="0 0 36 36" className="h-6 w-6">
      <line x1="25" y1="4" x2="14" y2="28" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
      {clubId === 'PT' ? (
        <rect x="7" y="26" width="13" height="5" rx="1.8" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
      ) : (
        <path d="M7 28 Q13 24 18 29 L14 32 L7 30 Z" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.2" />
      )}
    </svg>
  );
}

export function PangyaHud() {
  const stageIndex = useGameStore((s) => s.stageIndex);
  const phase = useGameStore((s) => s.phase);
  const paused = useGameStore((s) => s.paused);
  const showInfo = useGameStore((s) => s.showInfo);
  const clubId = useGameStore((s) => s.clubId);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const showGrid = useGameStore((s) => s.showGrid);
  const ballPos = useGameStore((s) => s.ballPos);
  const holePos = useGameStore((s) => s.holePos);
  const wind = useGameStore((s) => s.wind);
  const spin = useGameStore((s) => s.spin);
  const barCursor = useGameStore((s) => s.barCursor);
  const lockedPower = useGameStore((s) => s.lockedPower);
  const isPangya = useGameStore((s) => s.isPangya);
  const lastBanner = useGameStore((s) => s.lastBanner);
  const pt = useGameStore((s) => s.pt);
  const maxPt = useGameStore((s) => s.maxPt);
  const strokes = useGameStore((s) => s.strokes);
  const skillGauge = useGameStore((s) => s.skillGauge);
  const skillActive = useGameStore((s) => s.skillActive);

  const togglePause = useGameStore((s) => s.togglePause);
  const toggleInfo = useGameStore((s) => s.toggleInfo);
  const toggleGrid = useGameStore((s) => s.toggleGrid);
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const setClub = useGameStore((s) => s.setClub);
  const adjustAim = useGameStore((s) => s.adjustAim);
  const setSpin = useGameStore((s) => s.setSpin);
  const toggleSkill = useGameStore((s) => s.toggleSkill);
  const selectStage = useGameStore((s) => s.selectStage);
  const resetShot = useGameStore((s) => s.resetShot);
  const handleBarAction = useGameStore((s) => s.handleBarAction);

  const ballWidgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleBarAction();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        adjustAim(-0.045);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        adjustAim(0.045);
      } else if (e.code === 'KeyG') {
        toggleGrid();
      } else if (e.code === 'KeyC') {
        cycleCamera();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBarAction, adjustAim, toggleGrid, cycleCamera]);

  const club = CLUBS[clubId];
  const distToHole = Math.hypot(holePos.x - ballPos.x, holePos.z - ballPos.z);
  const targetMarkerRatio = Math.min(0.95, Math.max(0.08, distToHole / club.maxDistance));

  const cursorLeftPct = (1 - Math.max(0, Math.min(1, barCursor))) * 100;
  const pangyaLeftPct = (1 - PANGYA_CENTER) * 100;
  const targetFlagLeftPct = (1 - targetMarkerRatio) * 100;
  const fillWidthPct =
    (phase === 'accuracy_return' && lockedPower !== null ? lockedPower : barCursor) * 100;

  const handleBallSpinClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ballWidgetRef.current) return;
    const rect = ballWidgetRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    setSpin({ x: nx, y: ny });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* TOP BAR */}
      <div className="flex items-start justify-between">
        {/* Top-Left: Stage Pills, PT Gauge, Anime Character Roster */}
        <div className="flex flex-col gap-2.5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-900/60 p-1 backdrop-blur-md ring-1 ring-white/25 shadow-lg">
              {STAGES.map((st, idx) => (
                <button
                  key={st.id}
                  onClick={() => selectStage(idx)}
                  className={`h-7 w-7 rounded-lg text-xs font-black transition ${
                    idx === stageIndex
                      ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.85)]'
                      : 'bg-sky-500/75 text-white hover:bg-sky-400'
                  }`}
                >
                  {st.id}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 rounded-full bg-slate-900/70 px-3 py-1 backdrop-blur-md ring-1 ring-cyan-300/50 shadow-lg">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-emerald-300 to-cyan-400 text-[10px] font-black text-slate-950">
                PT
              </span>
              <span className="text-sm font-extrabold tracking-wide text-white drop-shadow">
                {pt}/{maxPt}
              </span>
            </div>

            <div className="rounded-full bg-slate-900/65 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-300/40 backdrop-blur-md shadow">
              Stroke: {strokes} (Par {STAGES[stageIndex].par})
            </div>
          </div>

          {/* Left Vertical Anime Character Portraits */}
          <div className="flex flex-col gap-1.5">
            {[
              { name: 'Nuri', hair: '#1e293b', eye: '#e11d48', accent: '#f43f5e', active: false },
              { name: 'Hana', hair: '#a855f7', eye: '#ec4899', accent: '#d946ef', active: false },
              { name: 'Arin', hair: '#2563eb', eye: '#0284c7', accent: '#38bdf8', active: true },
            ].map((ch) => (
              <div
                key={ch.name}
                className={`relative h-12 w-12 overflow-hidden rounded-xl bg-slate-900/70 shadow-lg backdrop-blur-sm ${
                  ch.active
                    ? 'ring-2 ring-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.85)]'
                    : 'opacity-80 ring-1 ring-white/40'
                }`}
                title={ch.name}
              >
                <AnimePortraitSvg hair={ch.hair} eye={ch.eye} accent={ch.accent} />
                <span className="absolute inset-x-0 bottom-0 bg-slate-950/65 text-center text-[9px] font-bold text-white">
                  {ch.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top-Right: Info, Wind Compass, Pause */}
        <div className="pointer-events-auto flex items-start gap-2.5">
          <button
            onClick={toggleInfo}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-b from-sky-300 to-sky-600 text-white shadow-lg ring-2 ring-white/85 hover:brightness-110"
            title="Controls & Info"
          >
            <Info className="h-5 w-5" />
          </button>

          <div className="flex flex-col items-center rounded-2xl bg-slate-900/65 px-3 py-1.5 backdrop-blur-md ring-1 ring-amber-300/45 shadow-lg">
            <div
              className="flex h-9 w-9 items-center justify-center transition-transform duration-300"
              style={{ transform: `rotate(${wind.angleDeg}deg)` }}
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                <path d="M12 2L19 20L12 16L5 20L12 2Z" fill="#fb923c" stroke="#fff7ed" strokeWidth="1.5" />
              </svg>
            </div>
            <span className="text-xs font-extrabold text-amber-200 drop-shadow">
              {wind.speed.toFixed(1)}m/s
            </span>
          </div>

          <button
            onClick={togglePause}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800/85 text-white shadow-lg ring-2 ring-white/75 hover:bg-slate-700"
            title="Pause"
          >
            {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* CENTER OVERLAYS */}
      <div className="relative flex flex-1 items-center justify-center">
        {phase === 'aiming' && !paused && (
          <div className="pointer-events-auto absolute inset-x-4 flex items-center justify-between sm:inset-x-12">
            <button
              onClick={() => adjustAim(-0.08)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/55 text-white ring-1 ring-white/45 backdrop-blur-md transition hover:scale-105 hover:bg-cyan-500/80"
              title="Aim Left (A / ←)"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              onClick={() => adjustAim(0.08)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/55 text-white ring-1 ring-white/45 backdrop-blur-md transition hover:scale-105 hover:bg-cyan-500/80"
              title="Aim Right (D / →)"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        )}

        {lastBanner && phase !== 'holed' && (
          <div
            className={`animate-bounce rounded-2xl px-7 py-2.5 text-2xl font-black tracking-wider shadow-2xl ring-2 ${
              isPangya
                ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-300 text-slate-950 ring-white shadow-[0_0_25px_rgba(253,224,71,0.85)]'
                : 'bg-slate-900/85 text-white ring-cyan-300'
            }`}
          >
            {lastBanner}
          </div>
        )}

        {phase === 'holed' && (
          <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-3xl bg-slate-900/85 px-8 py-6 text-center shadow-2xl ring-2 ring-emerald-400 backdrop-blur-md">
            <div className="text-3xl font-black tracking-wider text-amber-300 drop-shadow">
              {lastBanner ?? 'NICE PUTT!'}
            </div>
            <div className="text-sm font-semibold text-cyan-200">
              Stage {STAGES[stageIndex].id} เสร็จสิ้นใน {strokes} สโตรก
            </div>
            <div className="mt-2 flex gap-3">
              <button
                onClick={resetShot}
                className="flex items-center gap-1.5 rounded-full bg-slate-700 px-4 py-2 text-sm font-bold text-white hover:bg-slate-600"
              >
                <RotateCcw className="h-4 w-4" />
                เล่นซ้ำ
              </button>
              <button
                onClick={() => selectStage((stageIndex + 1) % STAGES.length)}
                className="rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
              >
                ด่านถัดไป →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM HUD */}
      <div className="flex items-end justify-between gap-2">
        {/* Bottom-Left: Glossy Fantasy SKILL Button */}
        <div className="pointer-events-auto flex flex-col items-center">
          <button
            onClick={toggleSkill}
            disabled={phase !== 'aiming' || (skillGauge < 30 && !skillActive)}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full border-4 transition-all sm:h-24 sm:w-24 ${
              skillActive
                ? 'scale-105 border-amber-200 bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.95)]'
                : skillGauge >= 30
                ? 'border-cyan-300 bg-gradient-to-b from-slate-800/90 to-slate-950/90 text-white shadow-xl hover:scale-105'
                : 'border-slate-500/60 bg-slate-900/55 text-slate-400 opacity-70'
            }`}
          >
            <svg
              className={`absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] -rotate-90 ${
                skillActive ? 'animate-spin' : ''
              }`}
              style={{ animationDuration: '4s' }}
              viewBox="0 0 100 100"
            >
              <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="6" />
              <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke={skillActive ? '#fef08a' : '#c084fc'}
                strokeWidth="6"
                strokeDasharray={`${(skillGauge / 100) * 289} 289`}
                strokeLinecap="round"
              />
            </svg>
            <div className="flex flex-col items-center">
              <Sparkles className={`h-4 w-4 mb-0.5 ${skillActive ? 'text-slate-950' : 'text-amber-300'}`} />
              <span className="text-sm font-black italic tracking-wider sm:text-base">SKILL</span>
              <span className="text-[10px] font-bold opacity-90">{skillGauge}%</span>
            </div>
          </button>
        </div>

        {/* Bottom-Center: PANGYA 3-Click Power & Timing Bar */}
        <div className="pointer-events-auto flex w-full max-w-xl flex-col items-center gap-1 px-2">
          <div className="rounded-full bg-slate-900/75 px-3.5 py-0.5 text-[11px] font-bold text-cyan-200 backdrop-blur-md ring-1 ring-white/15">
            {phase === 'aiming' && 'กดแถบด้านล่าง (หรือ Space) เพื่อเริ่มตี — เล็งด้วย ← / →'}
            {phase === 'power_up' && 'กดอีกครั้งเพื่อล็อกความแรง!'}
            {phase === 'accuracy_return' && 'กดให้ตรงโซน PANGYA!!'}
            {(phase === 'swinging' || phase === 'ball_moving') && 'กำลังเดินทาง...'}
          </div>

          <div className="relative h-8 w-full">
            <div
              className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${targetFlagLeftPct}%` }}
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md ring-2 ring-rose-500">
                <span className="text-xs font-black text-rose-500">⚑</span>
              </div>
            </div>

            <div
              className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${pangyaLeftPct}%` }}
            >
              <CyborgBadgeSvg />
              <div className="-mt-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 px-2 py-0 text-[9px] font-black text-indigo-950 shadow ring-1 ring-white">
                PANGYA
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBarAction}
            className="relative h-9 w-full overflow-hidden rounded-xl border-2 border-cyan-200 bg-slate-950/85 shadow-[0_6px_22px_rgba(0,0,0,0.65)] active:scale-[0.99]"
          >
            <div className="absolute inset-0 grid grid-cols-10 divide-x divide-white/25">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="bg-emerald-950/45" />
              ))}
            </div>

            <div
              className="absolute inset-y-0 right-0 bg-gradient-to-l from-cyan-400 via-sky-400 to-teal-300 opacity-90 transition-none"
              style={{ width: `${Math.min(100, Math.max(0, fillWidthPct))}%` }}
            />

            <div
              className="absolute inset-y-0 -translate-x-1/2 bg-gradient-to-r from-orange-500 via-yellow-300 to-rose-500 opacity-95"
              style={{ left: `${pangyaLeftPct}%`, width: '9%' }}
            />

            <div
              className="absolute inset-y-0 w-1.5 -translate-x-1/2 rounded-full bg-amber-300 shadow-[0_0_12px_#fde047] ring-1 ring-slate-900"
              style={{ left: `${cursorLeftPct}%` }}
            />
          </button>

          <div className="flex w-full justify-between px-1 text-xs font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            <span>{club.maxDistance.toFixed(0)}m</span>
            <span>{(club.maxDistance / 2).toFixed(1)}m</span>
            <span className="text-amber-300">0m</span>
          </div>
        </div>

        {/* Bottom-Right: Club Selector, Grid/Cam Toggles, 3D Ball Spin Widget */}
        <div className="pointer-events-auto flex items-end gap-2.5">
          <div className="flex flex-col items-end gap-2">
            <div className="flex gap-1.5">
              {(['PT', 'SW', 'PW'] as ClubId[]).map((id) => (
                <button
                  key={id}
                  onClick={() => setClub(id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                    clubId === id
                      ? 'bg-gradient-to-b from-cyan-300 to-sky-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.85)]'
                      : 'bg-slate-900/75 text-white/85 ring-1 ring-white/30 hover:bg-slate-800'
                  }`}
                >
                  {id}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={toggleGrid}
                className={`flex h-10 w-10 items-center justify-center rounded-full ring-2 transition shadow-lg ${
                  showGrid
                    ? 'bg-emerald-500/90 text-white ring-emerald-200'
                    : 'bg-slate-900/80 text-slate-300 ring-white/40'
                }`}
                title="Toggle Green Grid (G)"
              >
                <Grid className="h-5 w-5" />
              </button>
              <button
                onClick={cycleCamera}
                className={`flex h-10 items-center gap-1 rounded-full px-3 ring-2 transition shadow-lg ${
                  cameraMode !== 'aim'
                    ? 'bg-cyan-500/90 text-white ring-cyan-200'
                    : 'bg-slate-900/80 text-slate-200 ring-white/40'
                }`}
                title="Cycle Camera: Aim / Low / Drone (C)"
              >
                <Video className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase">{cameraMode}</span>
              </button>
            </div>
          </div>

          {/* PANGYA Golf Ball Spin Widget */}
          <div className="relative flex flex-col items-center">
            <div className="mb-1 flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[10px] font-black text-cyan-300 ring-1 ring-cyan-300/45 shadow">
              <ClubIconSvg clubId={clubId} />
              <span>{club.name}</span>
            </div>
            <div
              ref={ballWidgetRef}
              onClick={handleBallSpinClick}
              className="relative flex h-20 w-20 cursor-crosshair items-center justify-center rounded-full border-4 border-cyan-300 bg-gradient-to-br from-white via-slate-100 to-slate-300 shadow-[0_0_24px_rgba(34,211,238,0.55)] sm:h-24 sm:w-24"
              title="คลิกเพื่อปรับจุดกระทบ (Spin / Curve)"
            >
              {/* Crosshair Guides */}
              <div className="pointer-events-none absolute inset-x-3 top-1/2 h-px bg-cyan-500/25" />
              <div className="pointer-events-none absolute inset-y-3 left-1/2 w-px bg-cyan-500/25" />
              <div className="pointer-events-none text-xs font-black tracking-widest text-cyan-600/85">
                PANGYA
              </div>
              <div
                className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_10px_#f43f5e] ring-2 ring-white"
                style={{
                  left: `${50 + spin.x * 34}%`,
                  top: `${50 - spin.y * 34}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* PAUSE MODAL */}
      {paused && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-slate-900 p-6 text-white shadow-2xl ring-2 ring-cyan-400">
            <h2 className="text-xl font-black tracking-wide">PAUSED</h2>
            <div className="flex gap-3">
              <button
                onClick={togglePause}
                className="rounded-full bg-cyan-400 px-5 py-2 text-sm font-black text-slate-950"
              >
                เล่นต่อ
              </button>
              <button
                onClick={resetShot}
                className="rounded-full bg-slate-700 px-5 py-2 text-sm font-bold text-white"
              >
                เริ่มด่านใหม่
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INFO MODAL */}
      {showInfo && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-w-md rounded-3xl bg-slate-900 p-6 text-white shadow-2xl ring-2 ring-cyan-400">
            <h2 className="mb-3 text-lg font-black text-cyan-300">วิธีเล่น Pangya 3D (1-Scene)</h2>
            <ul className="space-y-2 text-sm text-slate-200">
              <li>
                • <strong>เล็งทิศทาง:</strong> กดปุ่มซ้าย/ขวาบนจอ หรือปุ่ม{' '}
                <code className="rounded bg-slate-800 px-1">← / →</code> (
                <code className="rounded bg-slate-800 px-1">A / D</code>)
              </li>
              <li>
                • <strong>ตี 3 จังหวะ:</strong> กดที่แถบด้านล่างหรือ{' '}
                <code className="rounded bg-slate-800 px-1">Space</code> (1: เริ่ม, 2: ล็อกความแรง, 3: กดให้ตรงโซน{' '}
                <strong>PANGYA</strong>)
              </li>
              <li>
                • <strong>SKILL:</strong> เปิดใช้เพื่อปลุกวงแหวนพลังสีทอง เส้นนำวิถีเรืองแสง และเพิ่มแรงตี
              </li>
              <li>
                • <strong>Green Grid & กล้อง:</strong> กดปุ่มมุมขวาล่าง (
                <code className="rounded bg-slate-800 px-1">G</code> /{' '}
                <code className="rounded bg-slate-800 px-1">C</code>) เพื่อสลับมุมกล้อง Aim / Low / Drone
              </li>
              <li>
                • <strong>Spin:</strong> คลิกบนลูกกอล์ฟมุมขวาล่างเพื่อปรับจุดกระทบ
              </li>
            </ul>
            <button
              onClick={toggleInfo}
              className="mt-5 w-full rounded-full bg-cyan-400 py-2 text-sm font-black text-slate-950"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
