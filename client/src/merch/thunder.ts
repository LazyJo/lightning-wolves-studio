// Thunder for the merch storm (Jo 2026-12-02): every bolt on the home screen rumbles. Made in the browser with Web Audio
// (filtered noise: a crack, a rolling body, a sub thump), so there's no sound file to load and every clap sounds a bit different.
// Browsers only allow sound after the visitor has tapped/clicked on the site: if that already happened (e.g. they came from
// JAVEDA's Merch button) the logo strike-in thunders straight away; otherwise the first tap unlocks it, and that tap thunders.
// A speaker button on the home screen turns it off (remembered per device in `lw-merch-sound`).

type AC = AudioContext;
let ctx: AC | null = null, out: GainNode | null = null, brown: AudioBuffer | null = null, white: AudioBuffer | null = null;
const KEY = "lw-merch-sound";
let on = (() => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } })();

function ensure(): AC | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try { ctx = new Ctor(); } catch { return null; }
  const comp = ctx.createDynamicsCompressor();   // overlapping claps (the strike-in) never clip
  comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.4;
  out = ctx.createGain(); out.gain.value = 0.7; out.connect(comp); comp.connect(ctx.destination);
  const sr = ctx.sampleRate;
  white = ctx.createBuffer(1, sr * 1, sr); const w = white.getChannelData(0);
  for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  brown = ctx.createBuffer(2, sr * 5, sr);
  for (let ch = 0; ch < 2; ch++) { const b = brown.getChannelData(ch); let last = 0; for (let i = 0; i < b.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; } }
  return ctx;
}

/** call from any tap/click/key: lets the browser start the sound */
let gestureAt = -1e9;
export function unlockThunder() { const c = ensure(); if (c && c.state !== "running") { gestureAt = performance.now(); void c.resume().catch(() => {}); } }
/** try at load: works where the browser already allows sound on this site */
export function wakeThunder() { if (on) { const c = ensure(); if (c && c.state === "suspended") void c.resume().catch(() => {}); } }
export const thunderOn = () => on;
export function setThunder(v: boolean) { on = v; try { localStorage.setItem(KEY, v ? "on" : "off"); } catch { /* private mode */ } if (v) unlockThunder(); }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** one clap. x = where the bolt is (0 left … 1 right), power 0…1, far = a distant roll (no crack, later, darker) */
export function thunder(o: { x?: number; power?: number; far?: boolean }) {
  if (!on || !ctx) return;
  if (ctx.state === "running") return clap(o);
  // the tap that unlocks the sound: play once the browser has started it (strikes from before any tap stay silent)
  if (performance.now() - gestureAt < 600) void ctx.resume().then(() => { if (ctx && ctx.state === "running") clap(o); }).catch(() => {});
}
function clap({ x = 0.5, power = 0.6, far = false }: { x?: number; power?: number; far?: boolean }) {
  if (!ctx || !out || !brown || !white) return;
  const c = ctx, t = c.currentTime + (far ? rnd(0.6, 1.6) : rnd(0, 0.05)), p = Math.max(0.05, Math.min(1, power));
  const pan = c.createStereoPanner ? c.createStereoPanner() : null;
  if (pan) { pan.pan.value = Math.max(-0.7, Math.min(0.7, (x * 2 - 1) * 0.7)); pan.connect(out); }
  const dest: AudioNode = pan || out;

  // crack: a bright snap right on the flash (close bolts only)
  if (!far) {
    const s = c.createBufferSource(); s.buffer = white; s.playbackRate.value = rnd(0.8, 1.1);
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = rnd(1400, 2400);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55 * p, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + rnd(0.12, 0.22));
    s.connect(hp).connect(g).connect(dest); s.start(t, rnd(0, 0.7)); s.stop(t + 0.3);
  }

  // body: brown noise through a low-pass that closes as it rolls away, with a few uneven swells
  const dur = (far ? 2.6 : 2.2) + p * 2.4;
  const b = c.createBufferSource(); b.buffer = brown; b.playbackRate.value = rnd(0.85, 1.1);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.7;
  const top = far ? rnd(260, 420) : rnd(700, 1100) * (0.7 + p * 0.5);
  lp.frequency.setValueAtTime(top, t); lp.frequency.exponentialRampToValueAtTime(far ? 110 : 140, t + dur * 0.8);
  const g = c.createGain(), peak = (far ? 0.5 : 0.95) * p;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + (far ? 0.35 : 0.04));
  let at = t + (far ? 0.35 : 0.04), level = peak;
  const swells = far ? 3 : 2 + Math.round(p * 3);
  for (let k = 0; k < swells; k++) {
    at += rnd(0.18, 0.55) * (1 + k * 0.35); level *= rnd(0.45, 0.75);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * rnd(0.5, 0.8)), at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + rnd(0.06, 0.16));
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  b.connect(lp).connect(g).connect(dest); b.start(t, rnd(0, 2)); b.stop(t + dur + 0.05);

  // sub thump: the boom you feel (close, strong bolts)
  if (!far && p > 0.45) {
    const o = c.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(rnd(55, 70), t); o.frequency.exponentialRampToValueAtTime(32, t + 0.7);
    const og = c.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.7 * p, t + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(og).connect(dest); o.start(t); o.stop(t + 1);
  }
}
