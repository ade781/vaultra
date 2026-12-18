/**
 * lampSound.js
 * Zero-asset procedural Web Audio synthesizer for Vaultra's Woodcraft Atelier Lamp.
 * Synthesizes mechanical brass pull-chain switch clicks and rotary dimmer ticks
 * with cached micro-buffers and zero idle overhead.
 */

let sharedCtx = null;
let cachedNoiseBuffer = null;

function isReducedMotionPreferred() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function getNoiseBuffer(ctx) {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const frameCount = Math.max(1, Math.floor(ctx.sampleRate * 0.028));
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

export function playLampSwitchClick({ turningOn = true, variant = 'pull' } = {}) {
  if (isReducedMotionPreferred()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gainScale = variant === 'shade' ? 0.82 : 1.0;

    // 1. Escapement Ratchet Friction (14ms)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getNoiseBuffer(ctx);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(turningOn ? 2680 : 2140, now);
    bandpass.Q.setValueAtTime(2.3, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.052 * gainScale, now + 0.0016);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

    noiseSrc.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.017);

    // 2. Brass Socket Shell Ping (23ms)
    const pingOsc = ctx.createOscillator();
    pingOsc.type = 'triangle';
    if (turningOn) {
      pingOsc.frequency.setValueAtTime(1660, now);
      pingOsc.frequency.exponentialRampToValueAtTime(2360, now + 0.004);
      pingOsc.frequency.exponentialRampToValueAtTime(1440, now + 0.023);
    } else {
      pingOsc.frequency.setValueAtTime(2080, now);
      pingOsc.frequency.exponentialRampToValueAtTime(1260, now + 0.022);
    }

    const pingGain = ctx.createGain();
    pingGain.gain.setValueAtTime(0.0001, now);
    pingGain.gain.linearRampToValueAtTime(0.038 * gainScale, now + 0.0012);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    pingOsc.connect(pingGain);
    pingGain.connect(ctx.destination);
    pingOsc.start(now);
    pingOsc.stop(now + 0.025);

    // 3. Walnut & Brass Housing Thud (18ms)
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(turningOn ? 178 : 152, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(66, now + 0.018);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.045 * gainScale, now + 0.0015);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.019);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.02);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playDimmerTick(stepIndex = 1) {
  if (isReducedMotionPreferred()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseFreq = 1860 + Math.max(0, Math.min(2, stepIndex)) * 280;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3100, now);
    filter.Q.setValueAtTime(2.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.028, now + 0.001);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);

    noiseSrc.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.012);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.76, now + 0.012);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.linearRampToValueAtTime(0.026, now + 0.001);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.013);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.014);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playCordReturnTick(intensity = 0.5) {
  if (isReducedMotionPreferred() || intensity < 0.2) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.2, intensity));
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2750, now);
    osc.frequency.exponentialRampToValueAtTime(1450, now + 0.008);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.015 * clamped, now + 0.0008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.009);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.01);
  } catch {
    // Ignore audio context restrictions
  }
}

let lastRattleMs = 0;

export function playChainRattle(intensity = 0.4) {
  if (isReducedMotionPreferred() || intensity < 0.25) return;

  const nowMs = Date.now();
  if (nowMs - lastRattleMs < 220) return;
  lastRattleMs = nowMs;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.25, intensity));

    // Two tiny staggered brass-bead micro-ticks
    [0, 0.019].forEach((offset, idx) => {
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(idx === 0 ? 3600 : 4150, now + offset);
      filter.Q.setValueAtTime(3.8, now + offset);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.009 * clamped * (idx === 0 ? 1 : 0.7), now + offset + 0.0008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.008);

      noiseSrc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noiseSrc.start(now + offset);
      noiseSrc.stop(now + offset + 0.009);
    });
  } catch {
    // Ignore audio context restrictions
  }
}
