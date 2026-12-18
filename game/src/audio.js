// audio.js — tiny WebAudio synth: no files, no network, all beeps.
// Sounds are created on first user gesture so browsers never block them.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sfx = {
  deal()    { tone(520, 0.09, "triangle", 0.05, 760); },
  play()    { tone(340, 0.12, "square", 0.045, 180); },
  flip()    { tone(240, 0.28, "sine", 0.09, 880); tone(480, 0.28, "triangle", 0.05, 1320); },
  hit()     { tone(150, 0.18, "sawtooth", 0.09, 60); },
  shield()  { tone(660, 0.16, "sine", 0.07, 990); },
  heal()    { tone(523, 0.22, "sine", 0.06, 784); },
  combo(n)  { const base = 440 * Math.pow(1.122, n); tone(base, 0.16, "square", 0.05); tone(base * 1.5, 0.2, "square", 0.04); },
  hurt()    { tone(220, 0.2, "sawtooth", 0.08, 110); },
  win()     { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.08), i * 130)); },
  lose()    { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.08), i * 160)); },
};
