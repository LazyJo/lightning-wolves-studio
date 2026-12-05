// Lazy Jo's world intro: LIGHTNING WOLVES CITY (Jo 2026-12-01: "a similar world but better", full colour, as real as a live
// browser scene gets; he picked "our own city" over Times Square / Rotterdam / a Tokyo street).
//
// The camera dives out of a storm over Lightning Wolves HQ (lightning hits its spire), glides down an avenue of towers -
// shop fronts, street lamps, car light trails, billboards with his covers, neon word screens - into LAZY JO SQUARE: a plaza
// walled with giant screens (his real music-video clips, covers, the Stay Up tee, neon lines from the hook) round a centre
// tower with a scrolling neon ticker. It circles the tower, then looks up as the saucer arrives over the square with its gold
// beam. Bloom makes the light glow, the wet street mirrors the city. On the "LAZY JO" title a gold wash runs over every
// screen. It's driven by the intro's clock (`frame(t)`), so it stays on the song's bars and kicks.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export interface CityOptions {
  covers: string[];
  /** words for the neon screens (the first is the gold one) */
  words: string[];
  /** the scrolling line round the centre tower */
  ticker: string;
  /** music-video clips for the big screens in the square */
  videos: string[];
  /** the same clips in ONE grid video (cols x rows tiles, in `videos` order; `small` for phones): one decoder keeps every
   *  screen moving smoothly. If it can't load, the screens fall back to the separate clips. */
  wall?: { src: string; small: string; cols: number; rows: number };
  /** a merch piece for its own screen (cut-out image) + its name */
  merch?: { image: string; title: string };
  /** the Lightning Wolves logo for the top of HQ and the square's floor */
  logo: string;
  /** seconds: the intro's length, and the song's bars */
  dur: number;
  bars: number[];
  calm: boolean;
}
export interface City { frame(t: number): void; pulse(k: number): void; resize(): void; destroy(): void }

const GOLD = new THREE.Color("#f5c518"), FOG = new THREE.Color("#0a0e22");
const NEON = ["#f5c518", "#ff3dbb", "#22d3ee", "#9b6dff", "#ff9500", "#69f0ae"];
const SCREEN = 0.72; // screens a little under full white, so bright images glow instead of blowing out
const SQ = -280; // Lazy Jo Square's centre (z); the avenue runs from +90 down to it
const PLAZA = 42; // half the plaza's size
const HQZ = SQ - 210; // Lightning Wolves HQ

const BUILDING_VERT = /* glsl */ `
attribute float aSeed; attribute float aStyle; attribute float aH;
varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vStyle; varying float vH; varying float vDepth;
void main(){
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz; vSeed = aSeed; vStyle = aStyle; vH = aH;
  vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vec4 mv = viewMatrix * w; vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const BUILDING_FRAG = /* glsl */ `
uniform vec3 uFog; uniform float uFogD; uniform float uFlash; uniform float uSky;
varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vStyle; varying float vH; varying float vDepth;
// small-number hash (a big sin() hash speckles far from the origin on some GPUs)
float h(vec2 p){ p = mod(p, 241.0); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec3 n = abs(vN);
  float y = abs(vW.y), up = clamp(y / max(vH, 1.0), 0.0, 1.0);
  vec3 col = vec3(0.022, 0.026, 0.048);
  if (n.y > 0.5) col = vec3(0.028, 0.03, 0.045);
  else {
    col += vec3(0.025, 0.03, 0.065) * up * (1.0 + uSky * 3.0); // the sky (and lightning) on the upper floors
    if (y > 5.5 && vStyle < 2.5) {
      vec2 uv = n.x > 0.5 ? vec2(vW.z, y) : vec2(vW.x, y);
      vec2 cell = vStyle < 0.5 ? vec2(1.9, 3.4) : vStyle < 1.5 ? vec2(1.4, 3.5) : vec2(2.6, 3.6);
      vec2 g = uv / cell, id = floor(g), f = fract(g);
      float win, lit;
      if (vStyle < 0.5) { win = step(0.16, f.x) * step(f.x, 0.84) * step(0.3, f.y) * step(f.y, 0.82); lit = step(0.6, h(id + floor(vSeed) * 7.0)); }
      else if (vStyle < 1.5) { win = step(0.34, f.y) * step(f.y, 0.86); lit = step(0.55, h(vec2(floor(g.x / 6.0), id.y) + floor(vSeed) * 7.0)); }
      else { win = step(0.04, f.x) * step(0.05, f.y); lit = step(0.72, h(id + floor(vSeed) * 7.0)); }
      // like a real city at night: mostly warm lamp light, some cool office white, a rare coloured one
      float tone = h(id.yx + floor(vSeed) * 3.0 + 11.0);
      vec3 wc = tone < 0.68 ? vec3(1.0, 0.78, 0.48) : tone < 0.9 ? vec3(0.82, 0.88, 1.0) : tone < 0.96 ? vec3(0.85, 1.0, 0.86) : tone < 0.98 ? vec3(1.0, 0.55, 0.8) : vec3(0.55, 0.9, 1.0);
      wc *= (0.22 + 0.45 * h(id + 3.1)) * (1.0 + uFlash * 0.8 * step(0.8, h(id + 9.0)));
      vec3 near = win * lit * wc;
      if (vStyle > 1.5) near += win * (1.0 - lit) * vec3(0.05, 0.06, 0.11) * (0.4 + up); // dark glass shows the sky
      // far away a window is smaller than a pixel: the facade's average glow instead of flicker
      float px = max(length(fwidth(g)), 0.0001), far = smoothstep(0.18, 0.55, px);
      col += mix(near, vec3(0.95, 0.82, 0.66) * 0.075 * (0.8 + 0.4 * fract(vSeed)), far);
    }
  }
  // colours above are on-screen (sRGB) values; the glow chain works in linear light
  col = pow(col, vec3(2.2));
  float fog = 1.0 - exp(-uFogD * uFogD * vDepth * vDepth);
  gl_FragColor = vec4(mix(col, uFog, clamp(fog, 0.0, 1.0)), 1.0);
}`;
const SKY_VERT = /* glsl */ `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = /* glsl */ `
uniform float uFlash; varying vec3 vP;
void main(){
  float k = clamp(vP.y * 1.6 + 0.1, 0.0, 1.0);
  vec3 c = mix(vec3(0.16, 0.1, 0.26), vec3(0.025, 0.04, 0.11), k);   // purple city glow at the horizon, deep blue above
  c += vec3(0.35, 0.4, 0.75) * uFlash * (0.4 + 0.6 * k);
  gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
}`;
const RAIN_VERT = /* glsl */ `
uniform float uTime; uniform vec3 uCam; attribute float aEnd;
void main(){
  vec3 p = position; p.y = mod(p.y - uTime * 38.0, 60.0); p.y -= aEnd * 1.6; p.x -= aEnd * 0.25;
  gl_Position = projectionMatrix * viewMatrix * vec4(uCam + vec3(p.x - 40.0, p.y - 30.0, p.z - 40.0), 1.0);
}`;
const RAIN_FRAG = /* glsl */ `void main(){ gl_FragColor = vec4(0.45, 0.52, 0.75, 0.14); }`;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const tex2d = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const canvas2d = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const loadImg = async (url: string) => { const i = new Image(); i.crossOrigin = "anonymous"; i.src = url; try { await i.decode(); return i; } catch { return null; } };

// a cover on a screen: its own colours, a dark bezel with a thin light edge
async function coverTexture(url: string) {
  const img = await loadImg(url); if (!img) return null;
  const S = 384, [c, x] = canvas2d(S, S);
  x.fillStyle = "#0e1016"; x.fillRect(0, 0, S, S); x.strokeStyle = "rgba(255,255,255,.3)"; x.lineWidth = 3; x.strokeRect(4, 4, S - 8, S - 8);
  const m = Math.min(img.width, img.height); // centre-crop a photo to the square screen, never stretch it
  x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 12, 12, S - 24, S - 24);
  return tex2d(c);
}
// a neon word screen
function wordTexture(word: string, colour: string) {
  const W = 1024, H = 256, [c, x] = canvas2d(W, H);
  x.fillStyle = "#06070b"; x.fillRect(0, 0, W, H);
  x.strokeStyle = colour; x.lineWidth = 6; x.strokeRect(10, 10, W - 20, H - 20);
  let fs = 150; const font = () => `700 ${fs}px Syncopate, Impact, sans-serif`; x.font = font();
  while (x.measureText(word).width > W - 110 && fs > 40) { fs -= 6; x.font = font(); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.shadowColor = colour; x.shadowBlur = 34;
  x.fillStyle = colour; x.fillText(word, W / 2, H / 2 + 6); x.shadowBlur = 0; x.globalAlpha = 0.55; x.fillStyle = "#fff"; x.fillText(word, W / 2, H / 2 + 6);
  return tex2d(c);
}
// the scrolling ticker (repeats round the tower)
function tickerTexture(line: string) {
  const W = 2048, H = 128, [c, x] = canvas2d(W, H);
  x.fillStyle = "#050507"; x.fillRect(0, 0, W, H);
  x.font = "700 70px Syncopate, Impact, sans-serif"; x.textBaseline = "middle"; x.fillStyle = "#f5c518"; x.shadowColor = "#f5c518"; x.shadowBlur = 18;
  const step = x.measureText(line).width; // an empty line would loop forever
  let px = 20; while (step > 0 && px < W) { x.fillText(line, px, H / 2 + 4); px += step; }
  const t = tex2d(c); t.wrapS = THREE.RepeatWrapping; return t;
}
// the merch screen: the piece on a purple glow, its name, the address
async function merchTexture(m: { image: string; title: string }) {
  const img = await loadImg(m.image); const S = 512, [c, x] = canvas2d(S, S);
  const g = x.createRadialGradient(S / 2, S * 0.42, 10, S / 2, S * 0.42, S * 0.7); g.addColorStop(0, "#5a2ea6"); g.addColorStop(1, "#0b0614");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  if (img) { const r = Math.min(330 / img.width, 330 / img.height); x.drawImage(img, (S - img.width * r) / 2, 40, img.width * r, img.height * r); }
  x.textAlign = "center"; x.fillStyle = "#f5c518"; x.font = "700 30px Syncopate, Impact, sans-serif"; x.fillText("NEW", S / 2, 410);
  x.fillStyle = "#fff"; x.font = "700 34px Syncopate, Impact, sans-serif"; x.fillText(m.title.toUpperCase(), S / 2, 452, S - 40);
  x.fillStyle = "rgba(255,255,255,.7)"; x.font = "600 18px Inter, sans-serif"; x.fillText("lightningwolves.studio/merch", S / 2, 486);
  return tex2d(c);
}
function glowTexture() {
  const [c, x] = canvas2d(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex2d(c);
}
function cloudTexture() {
  const [c, x] = canvas2d(256, 256);
  for (let i = 0; i < 46; i++) {
    const cx = rnd(50, 206), cy = rnd(70, 186), r = rnd(26, 70), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  return tex2d(c);
}
function fadeTexture() {
  const [c, x] = canvas2d(4, 128), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

export async function createCity(canvas: HTMLCanvasElement, o: CityOptions): Promise<City> {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const ren = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let dpr = Math.min(small ? 1.5 : 1.75, devicePixelRatio || 1); ren.setPixelRatio(dpr);
  const scene = new THREE.Scene(); scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, 0.0055);
  const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 1600);
  const bin: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => { bin.push(x); return x; };
  const near = new THREE.Group(); scene.add(near); // everything the wet street mirrors
  const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), One = new THREE.Vector3(1, 1, 1);
  const flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

  // ---- the sky: a purple glow at the horizon, deep blue above; storm clouds over HQ ----
  const skyMat = keep(new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uFlash: { value: 0 } } }));
  scene.add(new THREE.Mesh(keep(new THREE.SphereGeometry(1400, 32, 16)), skyMat));
  const cloudTex = keep(cloudTexture()), clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 22; i++) {
    const m = keep(new THREE.SpriteMaterial({ map: cloudTex, color: 0x2a3050, transparent: true, depthWrite: false, fog: false, opacity: rnd(0.6, 0.95) }));
    const s = new THREE.Sprite(m); const sc = rnd(160, 320); s.scale.set(sc, sc * 0.55, 1);
    s.position.set(rnd(-260, 260), rnd(250, 340), HQZ + rnd(-220, 160)); scene.add(s); clouds.push(s);
  }

  // ---- the street: a wet road (it lets the mirrored city through), lane lines, crossings ----
  const road = new THREE.Mesh(keep(new THREE.PlaneGeometry(900, 1100)), keep(new THREE.MeshBasicMaterial({ color: 0x07080e, transparent: true, opacity: 0.8 })));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -250); road.renderOrder = 1; scene.add(road);
  const paint: [number, number, number, number][] = []; // x, z, width, length
  for (let z = 80; z > SQ + PLAZA + 4; z -= 12) paint.push([0, z, 0.32, 4]);
  for (const zc of [SQ + PLAZA + 3, SQ - PLAZA - 3]) for (let x = -12; x <= 12; x += 2.4) paint.push([x, zc, 1.2, 5]);
  const paints = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0x8c8c96, transparent: true, opacity: 0.85 })), paint.length);
  paint.forEach(([x, z, w, l], i) => { M.compose(V.set(x, 0.03, z), flatQ, S3.set(w, l, 1)); paints.setMatrixAt(i, M); });
  paints.renderOrder = 2; scene.add(paints);
  for (const sx of [-1, 1]) {
    const k = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.28, 90 - (SQ + PLAZA))), keep(new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.5 })));
    k.rotation.x = -Math.PI / 2; k.position.set(sx * 12.4, 0.03, (90 + SQ + PLAZA) / 2); k.renderOrder = 2; scene.add(k);
  }

  // ---- towers (one draw call): the avenue's two rows each side, the plaza's walls, HQ; a far skyline ----
  type T = { x: number; z: number; w: number; d: number; h: number; style: number; side?: number; front?: boolean; base?: number };
  type P = T & { face: "e" | "w" | "n" | "s" };
  const towers: T[] = [];
  const add = (t: T) => { towers.push(t); if (t.h > 95 && Math.random() < 0.6) { const k = rnd(0.62, 0.82); towers.push({ ...t, w: t.w * k, d: t.d * k, base: t.h, h: rnd(14, 46), front: false }); } return t; };
  for (const side of [-1, 1]) for (const row of [0, 1]) {
    let z = 90;
    while (z > SQ + PLAZA + 44) {
      const w = rnd(11, 24), d = row ? rnd(16, 34) : rnd(12, 22), h = row ? rnd(80, 220) : rnd(26, 120);
      const inner = row ? 14 + 24 + rnd(0, 8) : 14;
      add({ x: side * (inner + d / 2), z: z - w / 2, w, d, h, style: (Math.random() * 3) | 0, side, front: !row });
      z -= w + (row ? rnd(2, 9) : rnd(1.5, 5));
    }
  }
  // the plaza's walls: east/west in three blocks, north/south either side of the avenue, and the corners
  const plaza: P[] = [];
  [SQ + 28, SQ, SQ - 28].forEach((zc, i) => {
    plaza.push({ x: PLAZA + 20, z: zc, w: 26, d: 40, h: [118, 156, 104][i], style: 2, face: "e" });
    plaza.push({ x: -PLAZA - 20, z: zc, w: 26, d: 40, h: [132, 98, 146][i], style: i % 2 ? 0 : 2, face: "w" });
  });
  for (const sx of [-1, 1]) {
    plaza.push({ x: sx * (14 + (PLAZA - 14) / 2), z: SQ - PLAZA - 20, w: 40, d: PLAZA - 14, h: sx < 0 ? 150 : 120, style: 1, face: "n" });
    plaza.push({ x: sx * (14 + (PLAZA - 14) / 2), z: SQ + PLAZA + 20, w: 40, d: PLAZA - 14, h: sx < 0 ? 96 : 124, style: 0, face: "s" });
    for (const sz of [-1, 1]) add({ x: sx * (PLAZA + 20), z: SQ + sz * (PLAZA + 20), w: 40, d: 40, h: rnd(110, 180), style: 2 });
  }
  plaza.forEach((p) => add(p));
  towers.push({ x: 0, z: SQ, w: 12, d: 12, h: 66, style: 3 }); // the centre tower (no windows: it's all screens)
  towers.push({ x: 0, z: HQZ, w: 52, d: 52, h: 300, style: 2 }, { x: 0, z: HQZ, w: 34, d: 34, base: 300, h: 34, style: 1 }); // HQ + crown
  const farStart = towers.length;
  for (let i = 0; i < 150; i++) {
    const a = rnd(-Math.PI, Math.PI), r = rnd(120, 520), x = Math.cos(a) * r * 1.2, z = SQ - 60 + Math.sin(a) * r;
    if (Math.abs(x) < 70 && z > SQ - 80) continue;
    towers.push({ x, z, w: rnd(16, 40), d: rnd(16, 40), h: rnd(60, 260), style: (Math.random() * 3) | 0 });
  }
  const bMat = keep(new THREE.ShaderMaterial({ vertexShader: BUILDING_VERT, fragmentShader: BUILDING_FRAG,
    uniforms: { uFog: { value: FOG }, uFogD: { value: 0.0055 }, uFlash: { value: 0 }, uSky: { value: 0 } } }));
  const mkTowers = (list: T[]) => {
    const g = keep(new THREE.BoxGeometry(1, 1, 1)); g.translate(0, 0.5, 0);
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(list.map(() => Math.random() * 100)), 1));
    g.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(list.map((t) => t.style)), 1));
    g.setAttribute("aH", new THREE.InstancedBufferAttribute(new Float32Array(list.map((t) => (t.base || 0) + t.h)), 1));
    const m = new THREE.InstancedMesh(g, bMat, list.length);
    list.forEach((t, i) => { M.compose(V.set(t.x, t.base || 0, t.z), Qn, S3.set(t.d, t.h, t.w)); m.setMatrixAt(i, M); });
    return m;
  };
  const nearTowers = mkTowers(towers.slice(0, farStart)), farTowers = mkTowers(towers.slice(farStart));
  near.add(nearTowers); scene.add(farTowers);

  // neon edges up the street corners and along roof lines, in the pack's colours
  const edged = towers.slice(0, farStart).filter((t) => (t.front || plaza.includes(t as P)) && !t.base && Math.random() < 0.5);
  const edges = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), Math.max(1, edged.length * 2));
  edged.forEach((t, i) => {
    const sx = Math.sign(t.x) || 1, fx = t.x - sx * t.d / 2 + sx * 0.15, cz = t.z + t.w / 2 - 0.15, col = new THREE.Color(pick(NEON));
    M.compose(V.set(fx, t.h / 2, cz), Qn, S3.set(0.3, t.h, 0.3)); edges.setMatrixAt(i * 2, M);
    M.compose(V.set(fx, t.h - 0.15, t.z), Qn, S3.set(0.3, 0.3, t.w)); edges.setMatrixAt(i * 2 + 1, M);
    edges.setColorAt(i * 2, col); edges.setColorAt(i * 2 + 1, col);
  });
  near.add(edges);

  // ---- street level: lit shop fronts, street lamps, rooftop warning lights ----
  const shops: { x: number; z: number; w: number; ry: number; c: THREE.Color }[] = [];
  towers.slice(0, farStart).filter((t) => t.front).forEach((t) => {
    const sx = t.side!, n = Math.max(1, Math.floor(t.w / 7));
    for (let k = 0; k < n; k++) if (Math.random() < 0.8) shops.push({ x: t.x - sx * (t.d / 2 + 0.08), z: t.z - t.w / 2 + (k + 0.5) * (t.w / n), w: t.w / n - 1.2, ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2,
      c: new THREE.Color(pick(["#ffd29a", "#ffe2bd", "#ffd29a", "#cfe6ff", "#ffc4a0", "#ffe9b0"])).multiplyScalar(rnd(0.3, 0.6)) });
  });
  const shopMesh = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), Math.max(1, shops.length));
  shops.forEach((s, i) => { M.compose(V.set(s.x, 2.4, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.ry, 0)), S3.set(s.w, 3.6, 1)); shopMesh.setMatrixAt(i, M); shopMesh.setColorAt(i, s.c); });
  near.add(shopMesh);
  const glowTex = keep(glowTexture());
  const lampPos: number[] = [], poleList: [number, number][] = [];
  for (let z = 80; z > SQ + PLAZA + 6; z -= 26) for (const sx of [-1, 1]) { lampPos.push(sx * 10.6, 8.6, z); poleList.push([sx * 11.6, z]); }
  for (const [x, z] of [[-30, SQ + 30], [30, SQ + 30], [-30, SQ - 30], [30, SQ - 30]]) { lampPos.push(x, 8.6, z); poleList.push([x, z]); }
  const poles = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.25, 9, 0.25)), keep(new THREE.MeshBasicMaterial({ color: 0x1a1c24 })), poleList.length);
  poleList.forEach(([x, z], i) => { M.compose(V.set(x, 4.5, z), Qn, One); poles.setMatrixAt(i, M); }); near.add(poles);
  const lampGeo = keep(new THREE.BufferGeometry()); lampGeo.setAttribute("position", new THREE.Float32BufferAttribute(lampPos, 3));
  near.add(new THREE.Points(lampGeo, keep(new THREE.PointsMaterial({ map: glowTex, color: 0xffcf8a, size: 3.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))));
  const roofPos: number[] = [];
  towers.slice(0, farStart).forEach((t) => { if (t.h + (t.base || 0) > 100 && Math.random() < 0.5) roofPos.push(t.x, (t.base || 0) + t.h + 3, t.z); });
  roofPos.push(0, 394, HQZ);
  const roofGeo = keep(new THREE.BufferGeometry()); roofGeo.setAttribute("position", new THREE.Float32BufferAttribute(roofPos, 3));
  const roofMat = keep(new THREE.PointsMaterial({ map: glowTex, color: 0xff2a2a, size: 4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(new THREE.Points(roofGeo, roofMat));

  // ---- screens ----
  const [covers, merchTex] = await Promise.all([
    Promise.all(o.covers.map(coverTexture)).then((a) => a.filter(Boolean) as THREE.Texture[]),
    o.merch ? merchTexture(o.merch) : Promise.resolve(null),
  ]);
  const wordTex = o.words.map((w, i) => wordTexture(w, NEON[i % NEON.length])), tick = tickerTexture(o.ticker);
  [...covers, ...wordTex, tick].forEach(keep); if (merchTex) keep(merchTex);
  const screens: THREE.MeshBasicMaterial[] = [];
  let ci = 0, wi = 1;
  const nextCover = () => covers[ci++ % Math.max(1, covers.length)];
  void wi;
  const screen = (tex: THREE.Texture | undefined | null, w: number, h: number, pos: THREE.Vector3, ry: number) => {
    if (!tex) return null;
    const mat = keep(new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(SCREEN, SCREEN, SCREEN) }));
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), mat); m.position.copy(pos); m.rotation.y = ry; near.add(m);
    const f = new THREE.Mesh(keep(new THREE.PlaneGeometry(w + 0.8, h + 0.8)), keep(new THREE.MeshBasicMaterial({ color: 0x0b0c11 })));
    f.position.copy(pos).addScaledVector(new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), -0.05); f.rotation.y = ry; near.add(f);
    screens.push(mat); mat.userData.mesh = m;
    return mat;
  };
  // the avenue's billboards
  const aveVids: [number, THREE.Vector3, number][] = [];
  towers.slice(0, farStart).filter((t) => t.front && !t.base && t.h > 34 && t.w > 13 && t.z < 60).forEach((t, i) => {
    if (i % 3 === 1) return;
    const sx = t.side!, ry = sx < 0 ? Math.PI / 2 : -Math.PI / 2, word = i % 4 === 2;
    const w = Math.min(t.w - 2, 13), h = w; // Jo: text only once - every billboard is a picture
    const y = word ? rnd(18, Math.min(t.h - 5, 44)) : rnd(13, Math.min(t.h - h / 2 - 3, 38));
    const at = new THREE.Vector3(t.x - sx * (t.d / 2 + 0.12), y, t.z);
    // every third block one of his videos, bigger and turned towards the camera coming down the avenue; the rest pictures
    if (i % 3 === 0) { const vw = Math.min(t.w, 16), turn = 0.55; aveVids.push([vw, at.clone().setX(at.x - sx * (vw / 2) * Math.sin(turn) - sx * 0.3).setY(Math.max(y, vw / 2 + 11)), ry + sx * turn]); }
    else screen(word ? nextCover() : i % 7 === 3 && merchTex ? merchTex : nextCover(), w, h, at, ry);
  });
  // Jo's music videos on every big screen in the square (Jo: show my videos well): each clip is one <video> shared by
  // every screen that shows it (8 clips, 5 on phones); until a clip plays, its screen shows a picture. Only the clips the
  // camera can see play (nearest first, PLAYING at most), the rest wait paused - 8 at once made them all stutter (Jo)
  const vids: HTMLVideoElement[] = [], vtex: THREE.VideoTexture[] = [], nVid = Math.min(o.videos.length, small ? 5 : 8);
  const clipMeshes: THREE.Mesh[][] = [], PLAYING = small ? 3 : 5;
  const vScreens: [THREE.MeshBasicMaterial, number][] = [];
  const videoScreen = (i: number, w: number, pos: THREE.Vector3, ry: number) => {
    const mat = screen(nextCover(), w, w, pos, ry);
    if (mat) vScreens.push([mat, i]);
  };
  const clipScreen = (mat: THREE.MeshBasicMaterial, i: number) => {
    if (!nVid) return;
    const k = i % nVid;
    (clipMeshes[k] ??= []).push(mat.userData.mesh);
    let v = vids[k];
    if (!v) {
      const nv = (v = document.createElement("video")); v.crossOrigin = "anonymous"; v.muted = true; v.loop = true; v.playsInline = true; v.preload = "metadata";
      v.setAttribute("playsinline", ""); v.src = o.videos[k]; vids[k] = v;
      const t = (vtex[k] = keep(new THREE.VideoTexture(v))); t.colorSpace = THREE.SRGBColorSpace;
      // a clip that isn't square (the live show is wide, the crowd video tall) is centre-cropped, never squashed
      v.addEventListener("loadedmetadata", () => {
        const a = nv.videoWidth / nv.videoHeight || 1;
        if (a > 1) { t.repeat.set(1 / a, 1); t.offset.set((1 - 1 / a) / 2, 0); } else { t.repeat.set(1, a); t.offset.set(0, (1 - a) / 2); }
      }, { once: true });
    }
    const vt = vtex[k];
    const on = () => { mat.map = vt; mat.needsUpdate = true; };
    if (!v.paused && v.readyState >= 2) on(); else v.addEventListener("playing", on, { once: true });
  };
  aveVids.forEach(([w, at, ry], i) => videoScreen(i + 2, w, at, ry));
  // the plaza's walls: a giant screen (video or cover) + a neon line on every block, the Stay Up tee on one
  let vi = 4; // the centre tower's four faces take clips 0-3
  plaza.forEach((p, i) => {
    const ry = p.face === "e" ? -Math.PI / 2 : p.face === "w" ? Math.PI / 2 : p.face === "n" ? 0 : Math.PI;
    const fx = p.face === "e" ? p.x - p.d / 2 - 0.12 : p.face === "w" ? p.x + p.d / 2 + 0.12 : p.x;
    const fz = p.face === "n" ? p.z + p.w / 2 + 0.12 : p.face === "s" ? p.z - p.w / 2 - 0.12 : p.z;
    const big = p.face === "s" ? 0 : 24;
    if (big) videoScreen(vi++, 24, new THREE.Vector3(fx, 30, fz), ry);
    screen(nextCover(), 13, 13, new THREE.Vector3(fx, big ? 52 : 22, fz), ry);
    if (p.h > 120) screen(nextCover(), 12, 12, new THREE.Vector3(fx, 70, fz), ry);
  });
  // the centre tower: screens on every face, the gold ticker round it, LAZY JO on top
  for (let f = 0; f < 4; f++) {
    const ry = (f * Math.PI) / 2, n = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), at = (y: number) => new THREE.Vector3(0, y, SQ).addScaledVector(n, 6.15);
    videoScreen(f, 11.2, at(14), ry);
    screen(f % 2 ? nextCover() : merchTex ?? nextCover(), 10.5, 10.5, at(38), ry);
    // the one line of text in the whole city (Jo: "LAZY JO WORLD", once), on the face the camera comes in on
    if (f === 0 && wordTex[0]) screen(wordTex[0], 11.4, 2.85, at(60), ry);
    if (o.ticker) {
      const tk = new THREE.Mesh(keep(new THREE.PlaneGeometry(12.3, 2.6)), keep(new THREE.MeshBasicMaterial({ map: tick })));
      tk.position.copy(at(25.5)).addScaledVector(n, 0.05); tk.rotation.y = ry; near.add(tk);
    }
  }
  tick.repeat.x = 0.6;
  // start the videos: the grid video if there is one (every screen shows its own tile, all always moving), else the clips
  let wallVid: HTMLVideoElement | null = null;
  if (o.wall) {
    const W = o.wall, wv = (wallVid = document.createElement("video")), n = W.cols * W.rows;
    wv.crossOrigin = "anonymous"; wv.muted = true; wv.loop = true; wv.playsInline = true; wv.preload = "auto"; wv.setAttribute("playsinline", "");
    let mode = 0; // 0 waiting, 1 grid, 2 clips
    const toClips = () => { if (mode) return; mode = 2; wv.removeAttribute("src"); wv.load(); wallVid = null; vScreens.forEach(([m, i]) => clipScreen(m, i)); };
    const timer = window.setTimeout(toClips, 9000);
    wv.addEventListener("error", toClips, { once: true });
    wv.addEventListener("playing", () => {
      if (mode) return; mode = 1; clearTimeout(timer);
      const vt = keep(new THREE.VideoTexture(wv)); vt.colorSpace = THREE.SRGBColorSpace;
      const e = 0.002; // a hair inside each tile so the neighbours never bleed in
      for (const [mat, i] of vScreens) {
        const k = i % n, u0 = (k % W.cols) / W.cols, v0 = 1 - (((k / W.cols) | 0) + 1) / W.rows;
        const uv = (mat.userData.mesh as THREE.Mesh).geometry.attributes.uv as THREE.BufferAttribute;
        for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + e + uv.getX(j) * (1 / W.cols - 2 * e), v0 + e + uv.getY(j) * (1 / W.rows - 2 * e));
        uv.needsUpdate = true; mat.map = vt; mat.needsUpdate = true;
      }
    }, { once: true });
    wv.src = small ? W.small : W.src; wv.play().catch(() => {});
  } else vScreens.forEach(([m, i]) => clipScreen(m, i));
  // the logo glowing on top of HQ, and the LW mark on the square's floor
  const logoImg = await loadImg(o.logo);
  if (logoImg) {
    const lt = keep(new THREE.Texture(logoImg)); lt.colorSpace = THREE.SRGBColorSpace; lt.needsUpdate = true;
    const asp = logoImg.width / logoImg.height;
    const sign = new THREE.Mesh(keep(new THREE.PlaneGeometry(46, 46 / asp)), keep(new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false })));
    sign.position.set(0, 316, HQZ + 17.2); near.add(sign);
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(30, 30 / asp)), keep(new THREE.MeshBasicMaterial({ map: lt, transparent: true, opacity: 0.32, depthWrite: false })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.05, SQ + 22); floor.renderOrder = 3; scene.add(floor);
  }
  const spire = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.4, 1.2, 60, 8)), keep(new THREE.MeshBasicMaterial({ color: 0x2a2d38 }))); spire.position.set(0, 364, HQZ); scene.add(spire);

  // ---- cars: white headlights coming, red tail lights going (mirrored by hand: they move) ----
  const nCar = small ? 26 : 44, cars = Array.from({ length: nCar }, (_, i) => ({ x: i % 2 ? 5.5 : -5.5, z: rnd(SQ + PLAZA + 10, 90), v: rnd(9, 14), dir: i % 2 ? -1 : 1 }));
  const carGeo = keep(new THREE.BoxGeometry(1.7, 0.35, 0.4)), carMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const carMesh = new THREE.InstancedMesh(carGeo, carMat, nCar), carMirror = new THREE.InstancedMesh(carGeo, carMat, nCar);
  cars.forEach((c, i) => { const col = new THREE.Color(c.dir < 0 ? "#ff3b30" : "#fff3d6"); carMesh.setColorAt(i, col); carMirror.setColorAt(i, col); });
  scene.add(carMesh, carMirror);

  // ---- rain ----
  const nR = small ? 900 : 1600, rp = new Float32Array(nR * 6), re = new Float32Array(nR * 2);
  for (let i = 0; i < nR; i++) { const x = rnd(0, 80), y = rnd(0, 60), z = rnd(0, 80); rp.set([x, y, z, x, y, z], i * 6); re.set([0, 1], i * 2); }
  const rGeo = keep(new THREE.BufferGeometry()); rGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3)); rGeo.setAttribute("aEnd", new THREE.BufferAttribute(re, 1));
  const rMat = keep(new THREE.ShaderMaterial({ vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() } } }));
  const rain = new THREE.LineSegments(rGeo, rMat); rain.frustumCulled = false; scene.add(rain);

  // ---- lightning over HQ ----
  const boltMat = keep(new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, fog: false }));
  const boltGeo = keep(new THREE.BufferGeometry()); scene.add(new THREE.Line(boltGeo, boltMat));
  let flashSky = 0;
  const strike = () => {
    let pts = [new THREE.Vector3(rnd(-80, 80), 330, HQZ + rnd(-40, 60)), new THREE.Vector3(0, 394, HQZ)];
    for (let s = 0; s < 6; s++) {
      const q: THREE.Vector3[] = [];
      for (let i = 0; i < pts.length - 1; i++) { const m = pts[i].clone().lerp(pts[i + 1], 0.5), d = pts[i].distanceTo(pts[i + 1]) * 0.22; m.x += rnd(-d, d); m.z += rnd(-d, d); q.push(pts[i], m); }
      q.push(pts[pts.length - 1]); pts = q;
    }
    boltGeo.setFromPoints(pts); boltMat.opacity = 1; flashSky = 1;
  };

  // ---- the saucer ----
  const ufo = new THREE.Group();
  const disc = new THREE.Mesh(keep(new THREE.SphereGeometry(6, 40, 16)), keep(new THREE.MeshBasicMaterial({ color: 0x353946, fog: false }))); disc.scale.set(1, 0.26, 1); ufo.add(disc);
  const rim = new THREE.Mesh(keep(new THREE.TorusGeometry(5.9, 0.28, 8, 48)), keep(new THREE.MeshBasicMaterial({ color: 0x7c8294, fog: false }))); rim.rotation.x = Math.PI / 2; ufo.add(rim);
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(2.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ color: 0xb6c0d8, transparent: true, opacity: 0.6, fog: false }))); dome.position.y = 1.1; ufo.add(dome);
  const ringMat = keep(new THREE.MeshBasicMaterial({ color: GOLD, fog: false })), ringGeo = keep(new THREE.SphereGeometry(0.34, 8, 6));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, l = new THREE.Mesh(ringGeo, ringMat); l.position.set(Math.cos(a) * 5.5, -0.35, Math.sin(a) * 5.5); ufo.add(l); }
  const under = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, color: GOLD, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })));
  under.scale.set(28, 28, 1); under.position.y = -1.5; ufo.add(under);
  const beamMat = keep(new THREE.MeshBasicMaterial({ color: GOLD, alphaMap: keep(fadeTexture()), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  const beam = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.6, 18, 96, 40, 1, true)), beamMat); beam.position.y = -49; ufo.add(beam);
  ufo.visible = false; scene.add(ufo);

  // ---- the wet street reflects the near city ----
  const mirror = near.clone(); mirror.scale.y = -1; scene.add(mirror);

  // ---- light: bloom (dropped automatically if the device can't keep up) ----
  const composer = new EffectComposer(ren); composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.55 : 0.65, 0.45, 0.6));
  composer.addPass(new OutputPass());
  let useBloom = true, slow = 0, frames = 0;

  // ---- the camera through the song ----
  const D = o.dur, b = o.bars, tDive = b[1] ?? 3.7, tSquare = Math.max(tDive + 4, D * 0.5), tUp = Math.max(tSquare + 4, D - 5.5);
  const zStart = 40, zEnd = SQ + 34, R0 = 34, tName = b[2] ?? 6.8; // the name lands on bars[2] (the titles' LAZY JO)
  const avenueZ = (t: number) => { const k = Math.min(1, Math.max(0, (t - tDive) / (tSquare - tDive))); return lerp(zStart, zEnd, k * 0.85 + ease(k) * 0.15); };
  const look = new THREE.Vector3(), lookTo = new THREE.Vector3();
  let fovKick = 0, flash = 0, last = -1, nextStrike = -1, lastVid = -9;
  // which clips play: those with a screen in view, nearest first; clips the camera is coming close to start buffering early
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere();
  const pickVideos = () => {
    cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
    const seen: [number, number][] = [];
    vids.forEach((v, k) => {
      let best = Infinity, close = Infinity;
      for (const m of clipMeshes[k] ?? []) {
        const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        sph.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
        const d = sph.center.distanceTo(cam.position); close = Math.min(close, d);
        if (d < 260 && frustum.intersectsSphere(sph)) best = Math.min(best, d);
      }
      if (close < 330 && v.preload !== "auto") v.preload = "auto";
      if (best < Infinity) seen.push([k, best]);
    });
    const on = new Set(seen.sort((a, b) => a[1] - b[1]).slice(0, PLAYING).map((x) => x[0]));
    vids.forEach((v, k) => { if (on.has(k)) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); });
  };

  const resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    ren.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  resize();

  return {
    pulse(k) { if (!o.calm) { fovKick = Math.max(fovKick, k); flash = Math.max(flash, k); } },
    frame(t) {
      const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      // camera: dive (sky → avenue), glide (avenue → square), circle the tower, look up to the saucer
      if (t < tDive) {
        const k = ease(t / tDive);
        cam.position.set(0, lerp(250, 9, k), lerp(170, zStart, k));
        look.set(0, lerp(300, 9, k), lerp(HQZ, zStart - 120, k));
      } else if (t < tSquare) {
        const z = avenueZ(t);
        cam.position.set(Math.sin(t * 0.33) * 2.2, 9 + Math.sin(t * 0.6) * 0.9, z);
        lookTo.set(cam.position.x * 0.4 + Math.sin(t * 0.2) * 5, 10, z - 120);
        look.lerp(lookTo, 1 - Math.pow(0.001, dt));
      } else {
        const kO = Math.min(1, (t - tSquare) / (tUp - tSquare)), kU = ease((t - tUp) / (D - tUp));
        const ang = -kO * 2.6 - Math.max(0, t - tUp) * 0.1, R = lerp(R0, 31, ease(kO)) + kU * 6;
        cam.position.set(Math.sin(ang) * R, lerp(9, 13, ease(kO)) + kU * 12, SQ + Math.cos(ang) * R);
        lookTo.set(0, lerp(20, 80, kU), SQ);
        look.lerp(lookTo, 1 - Math.pow(t - tSquare < 2 ? 0.02 : 0.0005, dt));
      }
      cam.lookAt(look);
      if (t > tDive) cam.rotation.z += Math.sin(t * 0.5) * 0.01;
      const baseFov = (canvas.clientWidth || 1) < (canvas.clientHeight || 1) ? 74 : 60;
      fovKick *= Math.pow(0.004, dt); flash *= Math.pow(0.01, dt);
      cam.fov = baseFov - fovKick * 4; cam.updateProjectionMatrix();
      // lightning: on the first beat, then every two or three bars
      if (!o.calm && t >= (b[0] ?? 0.5) && t >= nextStrike) { strike(); nextStrike = t + 3.12 * (2 + ((Math.random() * 2) | 0)); }
      boltMat.opacity = Math.max(0, boltMat.opacity - dt * 3.5) * (Math.random() < 0.2 ? 0.4 : 1);
      flashSky *= Math.pow(0.02, dt);
      skyMat.uniforms.uFlash.value = flashSky * 0.6;
      for (const c of clouds) c.material.color.setRGB(0.16 + flashSky * 0.5, 0.19 + flashSky * 0.55, 0.31 + flashSky * 0.7);
      bMat.uniforms.uFlash.value = flash; bMat.uniforms.uSky.value = flashSky;
      roofMat.opacity = Math.sin(t * 3.4) > 0 ? 1 : 0.15;
      tick.offset.x = (t * 0.06) % 1;
      // the gold moment: a warm gold wash over every screen on the name, then back to their colours
      const g = t > tName - 0.05 ? Math.exp(-(t - tName) * 1.4) : 0;
      for (const m of screens) m.color.setRGB(SCREEN + (1 - SCREEN) * g, lerp(SCREEN, 0.84, g), lerp(SCREEN, 0.35, g));
      // cars
      cars.forEach((c, i) => {
        c.z += c.dir * c.v * dt; if (c.z > 95) c.z = SQ + PLAZA + 10; if (c.z < SQ + PLAZA + 8) c.z = 92;
        M.compose(V.set(c.x, 0.6, c.z), Qn, One); carMesh.setMatrixAt(i, M);
        M.compose(V.set(c.x, -0.6, c.z), Qn, One); carMirror.setMatrixAt(i, M);
      });
      carMesh.instanceMatrix.needsUpdate = true; carMirror.instanceMatrix.needsUpdate = true;
      // the saucer: crosses high over the avenue mid-way, then arrives over the square and beams down
      const c0 = D * 0.3;
      if (t > c0 && t < c0 + 5 && t < tUp - 1.5) {
        const k = (t - c0) / 5; ufo.visible = true; beamMat.opacity = 0;
        ufo.position.set(lerp(-170, 170, k), 75 + Math.sin(k * Math.PI) * 12, avenueZ(t) - 160); ufo.rotation.set(0.1, t * 0.8, -0.18);
      } else if (t >= tUp - 1.5) {
        const k = ease((t - (tUp - 1.5)) / 3.5); ufo.visible = true;
        ufo.position.set(0, lerp(170, 98, k), SQ); ufo.rotation.set(0, t * 0.9, 0); beamMat.opacity = 0.42 * k;
      } else ufo.visible = false;
      under.material.opacity = 0.6 + Math.sin(t * 6) * 0.15;
      rMat.uniforms.uTime.value = t; rMat.uniforms.uCam.value.copy(cam.position);
      if (Math.abs(t - lastVid) > 0.3) { lastVid = t; pickVideos(); }
      // draw (and drop the bloom if this device is slow)
      const t0 = performance.now();
      if (useBloom) composer.render(); else ren.render(scene, cam);
      if (useBloom && ++frames > 20 && frames < 90) { if (performance.now() - t0 > 30) slow++; if (slow > 25) { useBloom = false; dpr = 1; ren.setPixelRatio(1); resize(); } }
    },
    resize,
    destroy() {
      [...vids, wallVid].forEach((v) => { if (!v) return; v.pause(); v.removeAttribute("src"); v.load(); });
      bin.forEach((d) => d.dispose());
      [paints, nearTowers, farTowers, edges, shopMesh, poles, carMesh, carMirror].forEach((m) => m.dispose());
      composer.dispose(); ren.dispose();
    },
  };
}
