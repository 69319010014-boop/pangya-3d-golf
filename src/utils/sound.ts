// Lightweight procedural Web Audio API sound effects (no external audio assets required)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playClickSound(pitch = 660) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, ctx.currentTime + 0.06);
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.09);
}

export function playPangyaHitSound(isPangya: boolean, isPutter: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Impact thwack/tap
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = isPutter ? 'triangle' : 'sawtooth';
  osc.frequency.setValueAtTime(isPutter ? 240 : 420, now);
  osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
  gain.gain.setValueAtTime(isPutter ? 0.22 : 0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);

  if (isPangya) {
    // Signature Pangya chime chord!
    [880, 1108.73, 1318.51].forEach((freq, idx) => {
      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq, now + idx * 0.045);
      cGain.gain.setValueAtTime(0.14, now + idx * 0.045);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.45);
      chime.connect(cGain);
      cGain.connect(ctx.destination);
      chime.start(now + idx * 0.045);
      chime.stop(now + idx * 0.045 + 0.46);
    });
  }
}

export function playCupDropSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Cup rattle + cheerful fanfare
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.08);
    gain.gain.setValueAtTime(0.16, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.36);
  });
}
