// Savanna Leap - the music + the sound effects.
// The music is the song itself when it loads (SONG_URL: for now the 30-second preview of Stay Up (Afro Soul), looped,
// until Lazy Jo has the full file); if it can't play, a soft drumless afro-soul loop is made right here (Web Audio).
const VOL = 1.6;
export const BPM = 100, BEAT = 60 / BPM, STEP = BEAT / 4;

export const SONG_URL = "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/58/fa/eb/58faeb8d-0b63-c035-966b-c2189891e3d2/mzaf_6891214995382795148.plus.aac.p.m4a";
const A = { song: null, synth: false, ac: null, out: null, music: null, sfx: null, rev: null, noise: null, t0: 0, step: 0, next: 0, timer: 0, muted: false };
export const audio = A;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// A minor afro soul: Am9 | Dm9 | Fmaj9 | E7sus  (bass root, pad voicing)
const PROG = [
  { b: 45, pad: [60, 64, 67, 71], pl: [72, 76, 79, 83] },
  { b: 50, pad: [60, 62, 65, 69], pl: [69, 72, 74, 77] },
  { b: 41, pad: [57, 60, 64, 67], pl: [69, 72, 76, 79] },
  { b: 40, pad: [59, 62, 64, 69], pl: [71, 74, 76, 81] },
];

function impulse(ac, sec) {
  const len = Math.floor(ac.sampleRate * sec), buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  return buf;
}

export function audioNow() {
  if (!A.ac) return performance.now() / 1000;
  return A.ac.currentTime - (A.ac.outputLatency || A.ac.baseLatency || 0);
}

export function audioStart() {
  if (A.ac) { if (A.ac.state === "suspended") A.ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { A.t0 = performance.now() / 1000; return; }
  const ac = (A.ac = new AC());
  if (ac.state === "suspended") ac.resume();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
  comp.connect(ac.destination);
  A.out = ac.createGain(); A.out.gain.value = A.muted ? 0 : VOL; A.out.connect(comp);
  A.music = ac.createGain(); A.music.gain.value = 0.85; A.music.connect(A.out);
  A.sfx = ac.createGain(); A.sfx.gain.value = 0.9; A.sfx.connect(A.out);
  A.rev = ac.createConvolver(); A.rev.buffer = impulse(ac, 2.2);
  const rg = ac.createGain(); rg.gain.value = 0.28; A.rev.connect(rg); rg.connect(A.out);
  const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  A.noise = nb;
  A.t0 = ac.currentTime + 0.15; A.step = 0; A.next = A.t0;
  playSong();
}
function startSynth() {
  if (A.synth || !A.ac) return; A.synth = true;
  A.t0 = A.ac.currentTime + 0.15; A.step = 0; A.next = A.t0;
  A.timer = setInterval(schedule, 25); schedule();
}
// the song: a plain <audio> (no CORS needed). Anything wrong with it - blocked, offline, an error - and the loop plays instead.
function playSong() {
  if (!SONG_URL) return startSynth();
  try {
    const el = (A.song = new Audio(SONG_URL));
    el.loop = true; el.preload = "auto"; el.volume = A.muted ? 0 : 0.8;
    let ok = false;
    const fail = () => { if (!ok) { A.song = null; startSynth(); } };
    el.addEventListener("playing", () => { ok = true; }, { once: true });
    el.addEventListener("error", fail, { once: true });
    setTimeout(() => { if (!ok && A.song === el && el.paused) { el.pause(); fail(); } }, 6000);
    const p = el.play(); if (p && p.catch) p.catch(fail);
  } catch (e) { startSynth(); }
}
// the end: the music sinks under the result card
export function musicDown(k) {
  if (A.song) A.song.volume = A.muted ? 0 : 0.8 * k;
  if (A.music && A.ac) A.music.gain.setTargetAtTime(0.85 * k, A.ac.currentTime, 0.6);
}
export function stopMusic() { if (A.song) A.song.pause(); if (A.music && A.ac) A.music.gain.setTargetAtTime(0, A.ac.currentTime, 0.05); }
export function restartMusic() {
  if (A.song && A.song.paused) A.song.play().catch(() => {});
  if (A.song) { A.song.currentTime = 0; A.song.volume = A.muted ? 0 : 0.8; }
  if (A.music && A.ac) A.music.gain.setTargetAtTime(0.85, A.ac.currentTime, 0.1);
}

export function setMuted(m) {
  A.muted = m;
  if (A.out) A.out.gain.setTargetAtTime(m ? 0 : VOL, A.ac.currentTime, 0.03);
  if (A.song) A.song.volume = m ? 0 : 0.8;
}
export function suspend(on) {
  if (A.song) { if (on) A.song.pause(); else A.song.play().catch(() => {}); }
  if (!A.ac) return; on ? A.ac.suspend() : A.ac.resume();
}

function schedule() {
  const ac = A.ac; if (!ac || ac.state !== "running") return;
  if (A.next < ac.currentTime - 0.05) { A.step = Math.ceil((ac.currentTime - A.t0) / STEP); A.next = A.t0 + A.step * STEP; }
  while (A.next < ac.currentTime + 0.16) { playStep(A.step, A.next); A.step++; A.next = A.t0 + A.step * STEP; }
}

function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
function osc(type, f0, f1, t, dur, peak, dest, glide = dur * 0.6, a = 0.004, filt = 0) {
  const ac = A.ac, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
  env(g, t, a, peak, dur);
  let n = o;
  if (filt) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filt; o.connect(f); n = f; }
  n.connect(g); g.connect(dest);
  o.start(t); o.stop(t + a + dur + 0.05);
  return g;
}
function hiss(t, dur, peak, dest, type = "highpass", freq = 6000, q = 0.7) {
  const ac = A.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = A.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  env(g, t, 0.002, peak, dur);
  s.connect(f); f.connect(g); g.connect(dest);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

function playStep(s, t) {
  const st = s % 16, barN = Math.floor(s / 16), ch = PROG[barN % 4], M = A.music;
  const intro = barN < 1;                                       // the first bar: the pad alone
  // (no drums: the song has none)
  // bass
  const BP = { 0: 0, 3: 0, 7: 7, 8: 12, 10: 0, 14: 10 };
  if (!intro && BP[st] !== undefined) osc("triangle", mtof(ch.b + BP[st]), mtof(ch.b + BP[st]), t, st === 0 ? 0.42 : 0.24, 0.32, M, 0.1, 0.006, 520);
  // pad
  if (st === 0) for (const n of ch.pad) for (const d of [-7, 7]) {
    const ac = A.ac, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = "sawtooth"; o.frequency.value = mtof(n); o.detune.value = d;
    f.type = "lowpass"; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1300, t + 1.2); f.frequency.linearRampToValueAtTime(800, t + 2.4);
    const L = BEAT * 4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 0.5); g.gain.setValueAtTime(0.022, t + L - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + L + 0.25);
    o.connect(f); f.connect(g); g.connect(M); g.connect(A.rev);
    o.start(t); o.stop(t + L + 0.3);
  }
  // highlife-ish pluck
  const PL = { 2: 0, 5: 1, 7: 2, 10: 3, 13: 1, 15: 2 };
  if (!intro && PL[st] !== undefined) {
    const f = mtof(ch.pl[(PL[st] + barN) % 4]);
    const g = osc("triangle", f, f, t, 0.3, 0.05, M, 0.1, 0.003, 3200); g.connect(A.rev);
  }
}

// ---------- sound effects
const now = () => A.ac.currentTime;
export const sfx = {
  hop() { if (!A.ac) return; osc("triangle", 430, 250, now(), 0.08, 0.16, A.sfx, 0.06); },
  streak(n) { if (!A.ac) return; const t = now(), k = [76, 79, 81, 84, 88][n % 5];
    for (const m of [k, k + 7]) { const g = osc("sine", mtof(m), mtof(m), t, 0.5, 0.07, A.sfx, 0.1, 0.002); g.connect(A.rev); } },
  coin() { if (!A.ac) return; const t = now(); [88, 93].forEach((m, i) => { const g = osc("sine", mtof(m), mtof(m), t + i * 0.07, 0.35, 0.08, A.sfx); g.connect(A.rev); }); },
  bump() { if (!A.ac) return; osc("square", 180, 120, now(), 0.06, 0.06, A.sfx, 0.05, 0.002, 900); },
  splash() { if (!A.ac) return; const t = now(); hiss(t, 0.55, 0.3, A.sfx, "lowpass", 1800); osc("sine", 300, 90, t, 0.3, 0.15, A.sfx, 0.25); },
  hit() { if (!A.ac) return; const t = now(); osc("sine", 170, 55, t, 0.35, 0.5, A.sfx, 0.2); hiss(t, 0.3, 0.18, A.sfx, "lowpass", 700); },
  check() { if (!A.ac) return; const t = now(); [69, 72, 76, 81, 84].forEach((m, i) => { const g = osc("triangle", mtof(m), mtof(m), t + i * 0.07, 0.45, 0.08, A.sfx); g.connect(A.rev); }); },
  // the cub's roar on the rock: a growl that swells and falls, with breath on top
  roar() { if (!A.ac) return; const t = now(), ac = A.ac;
    for (const [f0, f1, pk] of [[150, 95, 0.32], [110, 70, 0.26], [300, 160, 0.08]]) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0, t + 0.25); o.frequency.exponentialRampToValueAtTime(f1, t + 1.5);
      lfo.frequency.value = 34; lg.gain.value = f0 * 0.06; lfo.connect(lg); lg.connect(o.frequency);
      f.type = "lowpass"; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(1500, t + 0.3); f.frequency.exponentialRampToValueAtTime(400, t + 1.5);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.18); g.gain.setValueAtTime(pk, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(f); f.connect(g); g.connect(A.sfx); g.connect(A.rev); o.start(t); lfo.start(t); o.stop(t + 1.8); lfo.stop(t + 1.8);
    }
    hiss(t, 1.3, 0.22, A.sfx, "bandpass", 900, 0.8);
  },
  leap() { if (!A.ac) return; const t = now(); osc("triangle", 300, 520, t, 0.18, 0.14, A.sfx, 0.14); hiss(t, 0.12, 0.06, A.sfx, "bandpass", 2000, 1); },
  rumble() { if (!A.ac) return; const t = now(); osc("sine", 70, 40, t, 1.1, 0.35, A.sfx, 0.9, 0.08); hiss(t, 1.0, 0.12, A.sfx, "lowpass", 400); },
  end() { if (!A.ac) return; const t = now(); [57, 64, 69, 72, 76].forEach((m, i) => { const g = osc("triangle", mtof(m), mtof(m), t + i * 0.12, 1.6, 0.06, A.sfx, 0.5, 0.02); g.connect(A.rev); }); },
};
