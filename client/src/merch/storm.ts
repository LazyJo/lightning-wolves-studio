// The Lightning Wolves logo, struck into the dark (Jo picked this over the particles, 2026-11-30).
// A rainy night sky; five bolts burn the logo in piece by piece, a last big one hits the wolf and the whole mark lights up.
// After that it stays charged: small arcs crawl along its edges, a strike lands now and then, a far flash lights the clouds,
// and a tap calls a bolt down to the finger.
// "Pack" colours: each intro bolt is one of the wolves in its colour (`names` adds the wolf's name for a moment - off for now,
// Jo 2026-11-30: the other wolves aren't announced yet), the last one is Lazy Jo in gold;
// later strikes and taps come in a random wolf's colour. The bolt's core stays white - only its glow takes the colour.
// Plain 2D canvas, no libraries. Also used as-is by the preview page (types stripped).

export type Rgb = [number, number, number];
export interface PackWolf { name: string; rgb: Rgb }

// same colours as src/data/wolves.ts
export const PACK: PackWolf[] = [
  { name: "Zirka", rgb: [155, 109, 255] },
  { name: "Rosakay", rgb: [255, 149, 0] },
  { name: "Drippydesigns", rgb: [130, 177, 255] },
  { name: "Shiteux", rgb: [105, 240, 174] },
  { name: "Hendrik Vits", rgb: [229, 57, 53] },
];
export const LAZY_JO: PackWolf = { name: "Lazy Jo", rgb: [245, 197, 24] };
const BLUE: Rgb = [120, 165, 255];

export interface StormOptions {
  /** wolves' colours (true) or plain electric blue (false) */
  pack: boolean;
  /** prefers-reduced-motion: no flashes, no rain motion, the logo just shows */
  calm: boolean;
  /** where the logo's centre sits, as a share of the height */
  centreY?: number;
  /** show each wolf's name over its intro bolt */
  names?: boolean;
  /** skip the strike-in: the logo is lit from the start (coming back to the page) */
  instant?: boolean;
  /** every bolt, for its thunder (thunder.ts): x = 0 left … 1 right, power 0…1, far = a distant flash in the clouds */
  onStrike?: (x: number, power: number, far?: boolean) => void;
}
export interface Storm {
  tap(x: number, y: number): void;
  /** a bolt in this colour down onto a spot (a door being picked); doesn't touch the logo */
  hit(x: number, y: number, rgb: Rgb, big?: boolean): void;
  replay(): void;
  resize(): void;
  setPack(on: boolean): void;
  pause(): void;
  resume(): void;
  destroy(): void;
}

type Pt = [number, number];
interface Bolt { main: Pt[]; br: Pt[][]; born: number; life: number; wd: number; hue: Rgb }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; born: number; col: Rgb }
interface Label { text: string; x: number; y: number; col: Rgb; born: number }

export function createStorm(cv: HTMLCanvasElement, img: HTMLImageElement, opt: StormOptions): Storm {
  const c = cv.getContext("2d")!;
  const DPR = Math.min(2, window.devicePixelRatio || 1), calm = opt.calm, GP = 70, BLUR = typeof (c as { filter?: unknown }).filter === "string";
  let pack = opt.pack;
  let w = 0, h = 0, lw = 0, lh = 0, lx = 0, ly = 0, raf = 0, running = false, last = 0;
  let logoC!: HTMLCanvasElement, maskC: HTMLCanvasElement | null = null, mc!: CanvasRenderingContext2D, compC!: HTMLCanvasElement, cc!: CanvasRenderingContext2D;
  let glowW!: HTMLCanvasElement, glowT!: HTMLCanvasElement, sky!: HTMLCanvasElement, skyLit!: HTMLCanvasElement;
  let opaque: Pt[] = [], edges: Pt[] = [], bolts: Bolt[] = [], sparks: Spark[] = [], labels: Label[] = [], rain: { x: number; y: number; l: number; v: number }[] = [];
  let flash = 0, flare = 0, lit = 0, t0 = 0, nextArc = 0, nextStrike = 0, nextSheet = 0, glowDirty = true;
  let tint: Rgb = [...BLUE], tintDrawn = "";
  let script: { at: number; go: () => void }[] = [], first = !!opt.instant;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const now = () => performance.now() / 1000;
  const mk = (a: number, b: number) => { const k = document.createElement("canvas"); k.width = Math.max(1, a); k.height = Math.max(1, b); return k; };
  const rgba = (k: Rgb, a: number) => `rgba(${k[0] | 0},${k[1] | 0},${k[2] | 0},${a})`;
  const toward = (k: Rgb, to: number, f: number): Rgb => [k[0] + (to - k[0]) * f, k[1] + (to - k[1]) * f, k[2] + (to - k[2]) * f];
  const anyWolf = (): Rgb => pack ? PACK[(Math.random() * PACK.length) | 0].rgb : BLUE;

  function sizeUp() {
    w = cv.clientWidth; h = cv.clientHeight; if (!w || !h) return;
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); c.setTransform(DPR, 0, 0, DPR, 0, 0);
    lw = Math.round(Math.min(w * 0.86, 760)); lh = Math.round(lw * img.naturalHeight / img.naturalWidth);
    lx = Math.round((w - lw) / 2); ly = Math.round(h * (opt.centreY ?? 0.47) - lh / 2);
    // the logo at its drawn size, and the burn mask (what the strikes have revealed so far)
    logoC = mk(lw, lh); logoC.getContext("2d")!.drawImage(img, 0, 0, lw, lh);
    const keep = maskC; maskC = mk(lw, lh); mc = maskC.getContext("2d")!;
    if (keep && lit >= 1) full(); else if (keep) mc.drawImage(keep, 0, 0, lw, lh);
    compC = mk(lw, lh); cc = compC.getContext("2d")!;
    glowW = mk(lw + GP * 2, lh + GP * 2); glowT = mk(lw + GP * 2, lh + GP * 2); glowDirty = true;
    // where bolts can land and arcs can run: the logo's lit pixels and its edges
    const d = logoC.getContext("2d")!.getImageData(0, 0, lw, lh).data, A = (i: number, j: number) => (i < 0 || j < 0 || i >= lw || j >= lh) ? 0 : d[(j * lw + i) * 4 + 3];
    opaque = []; edges = [];
    for (let j = 0; j < lh; j += 3) for (let i = 0; i < lw; i += 3) {
      if (A(i, j) < 140) continue; opaque.push([i, j]);
      if (A(i - 3, j) < 140 || A(i + 3, j) < 140 || A(i, j - 3) < 140 || A(i, j + 3) < 140) edges.push([i, j]);
    }
    sky = clouds(false); skyLit = clouds(true);
    rain = Array.from({ length: Math.round(w * h / 9000) }, () => ({ x: rnd(-50, w), y: rnd(0, h), l: rnd(10, 26), v: rnd(700, 1100) }));
  }
  // dark clouds, and the same clouds lit from inside for the flashes
  function clouds(litUp: boolean) {
    const k = mk(Math.round(w * 1.2), h), x = k.getContext("2d")!, r = mulberry(7);
    if (!litUp) { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0b0e1a"); gr.addColorStop(0.55, "#06070d"); gr.addColorStop(1, "#040406"); x.fillStyle = gr; x.fillRect(0, 0, k.width, h); }
    for (let i = 0; i < 70; i++) {
      const cx = r() * k.width, cy = r() * h * 0.5 - h * 0.05, rr = (60 + r() * 220) * Math.max(0.6, w / 1200);
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, litUp ? `rgba(160,180,255,${0.1 + r() * 0.12})` : `rgba(42,50,78,${0.18 + r() * 0.2})`); gr.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill();
    }
    return k;
  }
  function mulberry(a: number) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // a jagged path by midpoint displacement
  function path(x0: number, y0: number, x1: number, y1: number, rough: number, steps = 7): Pt[] {
    let p: Pt[] = [[x0, y0], [x1, y1]], disp = Math.hypot(x1 - x0, y1 - y0) * rough;
    for (let s = 0; s < steps; s++) {
      const q: Pt[] = [];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = (Math.random() - 0.5) * disp;
        q.push(a, [(a[0] + b[0]) / 2 - dy / l * o, (a[1] + b[1]) / 2 + dx / l * o]);
      }
      q.push(p[p.length - 1]); p = q; disp *= 0.55;
    }
    return p;
  }
  function bolt(x0: number, y0: number, x1: number, y1: number, o: { rough?: number; branches?: number; life?: number; width?: number; hue?: Rgb } = {}) {
    const main = path(x0, y0, x1, y1, o.rough ?? 0.22), br: Pt[][] = [];
    for (let k = 0; k < (o.branches ?? 3); k++) {
      const s = main[Math.floor(rnd(0.15, 0.75) * main.length)], rest = Math.hypot(x1 - s[0], y1 - s[1]);
      const ang = Math.atan2(y1 - s[1], x1 - s[0]) + (Math.random() < 0.5 ? -1 : 1) * rnd(0.35, 0.8), len = rest * rnd(0.25, 0.5);
      br.push(path(s[0], s[1], s[0] + Math.cos(ang) * len, s[1] + Math.sin(ang) * len, 0.3, 5));
    }
    bolts.push({ main, br, born: now(), life: o.life ?? 0.5, wd: o.width ?? 2, hue: o.hue || BLUE });
  }

  // a strike: bolt from the sky, a flash, the spot burns in, sparks fly; in pack colours the glow takes the wolf's colour
  function strike(px: number, py: number, o: { width?: number; branches?: number; life?: number; flash?: number; flare?: number; reveal?: boolean; radius?: number; sparks?: number; hue?: Rgb; name?: string; boom?: number } = {}) {
    const hue = o.hue || BLUE;
    opt.onStrike?.(w ? px / w : 0.5, o.boom ?? 0.6);
    bolt(px + rnd(-0.25, 0.25) * w * 0.5, -20, px, py, { width: o.width ?? 2.2, branches: o.branches ?? 4, life: o.life ?? 0.55, hue });
    if (!calm) flash = Math.max(flash, o.flash ?? 0.7);
    flare = Math.max(flare, o.flare ?? 0.8); if (o.reveal !== false) tint = [...hue];
    if (o.reveal !== false) burn(px - lx, py - ly, o.radius ?? lw * 0.26);
    for (let i = 0; i < (o.sparks ?? 26); i++) {
      const a = rnd(-Math.PI, 0), v = rnd(90, 420);
      sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, life: rnd(0.35, 0.9), born: now(), col: Math.random() < 0.4 ? [235, 240, 255] : hue });
    }
    if (o.name) labels.push({ text: o.name.toUpperCase(), x: Math.min(w - 16, Math.max(16, px)), y: Math.max(ly - 12, 70), col: hue, born: now() });
  }
  function burn(x: number, y: number, r: number) {
    const g = mc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.6, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)");
    mc.fillStyle = g; mc.beginPath(); mc.arc(x, y, r, 0, 7); mc.fill(); glowDirty = true;
  }
  function full() { mc.fillStyle = "#fff"; mc.fillRect(0, 0, lw, lh); lit = 1; glowDirty = true; }
  // the soft glow around whatever has been burnt in (white, rebuilt only when the burn changes) ...
  function makeGlow() {
    const gx = glowW.getContext("2d")!; gx.clearRect(0, 0, glowW.width, glowW.height);
    if (BLUR) { gx.filter = `blur(${Math.round(lw / 40)}px)`; gx.drawImage(compC, GP, GP); gx.filter = "none"; }
    else {
      const k = 10, s = mk(Math.ceil(glowW.width / k), Math.ceil(glowW.height / k)); s.getContext("2d")!.drawImage(compC, GP / k, GP / k, lw / k, lh / k);
      gx.imageSmoothingQuality = "high"; gx.drawImage(s, 0, 0, glowW.width, glowW.height);
    }
    glowDirty = false; tintDrawn = "";
  }
  // ... and that glow in the current colour (the last strike's wolf, easing back to electric blue)
  function tintGlow() {
    const key = tint.map(v => v | 0).join(); if (key === tintDrawn) return; tintDrawn = key;
    const gx = glowT.getContext("2d")!; gx.globalCompositeOperation = "source-over"; gx.clearRect(0, 0, glowT.width, glowT.height); gx.drawImage(glowW, 0, 0);
    gx.globalCompositeOperation = "source-in"; gx.fillStyle = rgba(tint, 1); gx.fillRect(0, 0, glowT.width, glowT.height); gx.globalCompositeOperation = "source-over";
  }
  const at = (a: number, b: number, y0 = 0, y1 = 1): Pt => {
    const pool = opaque.filter(p => p[0] >= a * lw && p[0] < b * lw && p[1] >= y0 * lh && p[1] < y1 * lh), p = pool[(Math.random() * pool.length) | 0] || opaque[0] || [lw / 2, lh / 2];
    return [lx + p[0], ly + p[1]];
  };

  function intro() {
    bolts = []; sparks = []; labels = []; flash = 0; flare = 0; lit = 0; tint = [...BLUE]; if (mc) mc.clearRect(0, 0, lw, lh); glowDirty = true;
    if (calm || first) { first = false; full(); script = []; t0 = now(); nextArc = t0 + 1.5; nextStrike = t0 + rnd(6, 10); nextSheet = t0 + rnd(3, 6); return; }
    // five strikes across the mark (shuffled left to right), then the big one on the wolf
    const bands: [number, number][] = [[0, 0.2], [0.62, 0.82], [0.2, 0.4], [0.82, 1], [0.4, 0.62]], times = [0.55, 1.05, 1.5, 2.0, 2.45];
    script = bands.map((b, i) => ({ at: times[i], go: () => {
      const [x, y] = at(b[0], b[1]), wolf = pack ? PACK[i] : null;
      strike(x, y, { flash: 0.55, radius: lw * 0.2, boom: 0.55, hue: wolf?.rgb, name: opt.names ? wolf?.name : undefined }); lit = Math.min(0.9, lit + 0.18);
    } }));
    script.push({ at: 3.25, go: () => {
      const [x, y] = at(0.12, 0.26, 0.4, 0.62);
      strike(x, y, { width: 3.4, branches: 6, flash: 1, flare: 1.4, radius: lw * 0.4, sparks: 60, life: 0.75, boom: 1, hue: pack ? LAZY_JO.rgb : BLUE, name: pack && opt.names ? LAZY_JO.name : undefined }); full();
    } });
    t0 = now(); nextArc = t0 + 4; nextStrike = t0 + rnd(9, 13); nextSheet = t0 + rnd(5, 8);
  }

  function stroke(p: Pt[], lwd: number, col: string) { c.strokeStyle = col; c.lineWidth = lwd; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.stroke(); }
  // a little arc of electricity jumping between two nearby edge points
  function arc() {
    const a = edges[(Math.random() * edges.length) | 0]; let best: Pt | null = null, bd = 1e9;
    for (let i = 0; i < 40; i++) { const b = edges[(Math.random() * edges.length) | 0], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > 18 && d < 70 && d < bd) { bd = d; best = b; } }
    if (!best) return;
    bolt(lx + a[0], ly + a[1], lx + best[0], ly + best[1], { rough: 0.35, branches: 1, width: 1.1, life: 0.22, hue: anyWolf() });
    flare = Math.max(flare, 0.12);
  }

  function draw() {
    raf = requestAnimationFrame(draw);
    const t = now(), dt = Math.min(0.05, t - (last || t)); last = t;
    while (script.length && t - t0 >= script[0].at) script.shift()!.go();
    if (!script.length && lit >= 1 && !calm) {
      if (t > nextArc && edges.length) { arc(); nextArc = t + rnd(0.6, 1.8); }
      if (t > nextStrike) { const [x, y] = at(0, 1); strike(x, y, { flash: 0.45, flare: 0.7, sparks: 18, boom: 0.4, hue: anyWolf() }); nextStrike = t + rnd(9, 14); }
      if (t > nextSheet) { flash = Math.max(flash, 0.22); const x = rnd(0.1, 0.9) * w; bolt(x, -10, x + rnd(-120, 120), h * rnd(0.12, 0.25), { width: 0.9, branches: 2, life: 0.35, hue: [150, 170, 230] }); opt.onStrike?.(x / w, 0.35, true); nextSheet = t + rnd(6, 11); }
    }
    // sky + rain
    const pan = calm ? -w * 0.1 : Math.sin(t * 0.05) * w * 0.08 - w * 0.1;
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.drawImage(sky, pan, 0);
    if (flash > 0.01) { c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, flash); c.drawImage(skyLit, pan, 0); c.globalAlpha = 1; }
    c.globalCompositeOperation = "source-over"; c.strokeStyle = `rgba(170,190,235,${0.13 + flash * 0.25})`; c.lineWidth = 1; c.beginPath();
    for (const d of rain) { if (!calm) { d.y += d.v * dt; d.x += d.v * dt * 0.18; if (d.y > h) { d.y = -d.l; d.x = rnd(-80, w); } } c.moveTo(d.x, d.y); c.lineTo(d.x - d.l * 0.18, d.y - d.l); }
    c.stroke();
    // a flash shows the whole mark for a split second before it's burnt in
    if (flash > 0.05 && lit < 1) { c.globalAlpha = flash * 0.14; c.drawImage(logoC, lx, ly); c.globalAlpha = 1; }
    // the burnt-in logo with its glow
    cc.globalCompositeOperation = "source-over"; cc.clearRect(0, 0, lw, lh); cc.drawImage(maskC!, 0, 0); cc.globalCompositeOperation = "source-in"; cc.drawImage(logoC, 0, 0);
    if (glowDirty) makeGlow();
    const ease = Math.min(1, dt * 0.9); tint = [tint[0] + (BLUE[0] - tint[0]) * ease, tint[1] + (BLUE[1] - tint[1]) * ease, tint[2] + (BLUE[2] - tint[2]) * ease];
    tintGlow();
    const hum = calm ? 0 : (Math.sin(t * 2.1) + Math.sin(t * 5.3) * 0.4) * 0.04;
    c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, 0.45 + flare * 0.45 + hum); c.drawImage(glowT, lx - GP, ly - GP); c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over"; c.drawImage(compC, lx, ly);
    if (flare > 0.02) { c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, flare * 0.75); c.drawImage(compC, lx, ly); c.globalAlpha = 1; }
    // bolts: a wide coloured glow, a brighter middle, a white-hot core
    c.globalCompositeOperation = "lighter"; c.lineCap = "round"; c.lineJoin = "round";
    bolts = bolts.filter(b => {
      const k = 1 - (t - b.born) / b.life; if (k <= 0) return false;
      const a = k * k * (Math.random() < 0.22 ? 0.35 : 1), mid = toward(b.hue, 255, 0.35);
      for (const [pp, wm] of [[b.main, 1], ...b.br.map(q => [q, 0.45])] as [Pt[], number][]) {
        stroke(pp, b.wd * wm * 7, rgba(b.hue, 0.14 * a)); stroke(pp, b.wd * wm * 2.6, rgba(mid, 0.5 * a)); stroke(pp, b.wd * wm, `rgba(255,255,255,${a})`);
      }
      return true;
    });
    sparks = sparks.filter(s => {
      const k = 1 - (t - s.born) / s.life; if (k <= 0) return false; s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      c.fillStyle = rgba(s.col, k); c.fillRect(s.x - 1, s.y - 1, 2.2, 2.2); return true;
    });
    // the wolf's name, for a moment, above where it struck
    c.globalCompositeOperation = "source-over"; c.textAlign = "center"; c.textBaseline = "alphabetic";
    const fs = w < 600 ? 10 : 12; c.font = `700 ${fs}px Syncopate, Inter, system-ui, sans-serif`; (c as { letterSpacing?: string }).letterSpacing = `${fs * 0.3}px`;
    labels = labels.filter(l => {
      const age = t - l.born; if (age > 1.6) return false;
      const a = Math.min(1, age / 0.15) * Math.min(1, (1.6 - age) / 0.5);
      c.shadowColor = rgba(l.col, 0.9); c.shadowBlur = 14; c.fillStyle = rgba(toward(l.col, 255, 0.25), a); c.fillText(l.text, l.x, l.y - age * 8); c.shadowBlur = 0;
      return true;
    });
    if (flash > 0.01) { c.globalCompositeOperation = "lighter"; c.fillStyle = `rgba(150,170,255,${flash * 0.18})`; c.fillRect(0, 0, w, h); }
    c.globalCompositeOperation = "source-over";
    flash *= Math.pow(0.02, dt * 1.6); flare *= Math.pow(0.05, dt);
  }

  const run = () => { if (running || !w) return; running = true; last = 0; draw(); };
  const halt = () => { running = false; cancelAnimationFrame(raf); };
  sizeUp(); intro(); run();

  return {
    tap(x, y) {
      if (!w) return;
      const ix = Math.round(x - lx), iy = Math.round(y - ly), hit = ix >= 0 && iy >= 0 && ix < lw && iy < lh && logoC.getContext("2d")!.getImageData(ix, iy, 1, 1).data[3] > 100;
      strike(x, y, { flash: 0.5, flare: hit ? 0.9 : 0.15, reveal: hit, radius: lw * 0.18, sparks: hit ? 30 : 22, boom: hit ? 0.8 : 0.7, hue: anyWolf() });
    },
    hit(x, y, rgb, big) { if (w) strike(x, y, { hue: rgb, reveal: false, flash: big ? 0.8 : 0.4, flare: big ? 0.5 : 0.1, sparks: big ? 40 : 20, width: big ? 3 : 2, life: big ? 0.7 : 0.5, boom: big ? 0.95 : 0.6 }); },
    replay() { intro(); },
    resize() { const was = !!w; sizeUp(); if (!was && w) { intro(); run(); } },
    setPack(on) { pack = on; },
    pause: halt,
    resume() { if (!running) { if (t0) { const gap = now() - (last || now()); t0 += gap; nextArc += gap; nextStrike += gap; nextSheet += gap; } run(); } },
    destroy() { halt(); },
  };
}
