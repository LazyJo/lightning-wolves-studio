// SAVANNA LEAP - Level 29 (Stay Up, Afro Soul). A lion cub hops row by row across the savanna toward the low sun;
// keep moving and the points multiply; at sundown it bounds up a granite kopje and roars at the sun.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { audio, audioStart, audioNow, setMuted, suspend, sfx, musicDown, restartMusic, stopMusic } from "./audio.js";

// ---------------------------------------------------------------- JAVEDA: the hub, the links
const LEVEL_ID = "lvl29";
const HUB = window.parent !== window && new URLSearchParams(location.search).has("hub");
const toHub = (msg) => { try { window.parent.postMessage(msg, location.origin); } catch (e) {} };
const LINKS = {
  spotify: "https://open.spotify.com/artist/1gxwDVgOKYnTA3iq2CjLtM",     // the song's own Spotify link once it's out
  merch: "https://lightningwolves.studio/merch?src=javeda",
  universe: "/lazyjo/?src=javeda",
  discord: "https://discord.gg/SES7XPJvBH", youtube: "https://www.youtube.com/@lazyjo_?sub_confirmation=1",
  home: "https://lightningwolves.studio/javeda/",
};
document.querySelectorAll("[data-link]").forEach((a) => { a.href = LINKS[a.dataset.link]; });
if (HUB) {
  document.body.classList.add("hub");
  document.getElementById("home").addEventListener("click", (e) => { e.preventDefault(); stopMusic(); toHub({ type: "javeda:menu" }); });
}

const RUN = 80, HEARTS = 3, HALF = 4, WRAP = 14, SPAN = WRAP * 2, CHECK_EVERY = 15;
// keep moving: the next hop within FLOW seconds keeps the streak; every STEP forward hops the multiplier goes up, to MAXM
const FLOW = 1.2, STEP = 4, MAXM = 5;
const multOf = (n) => Math.min(MAXM, 1 + Math.floor(n / STEP));
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const PHONE = matchMedia("(pointer:coarse)").matches || Math.min(innerWidth, innerHeight) < 600;

// ---------------------------------------------------------------- renderer + scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 2 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
$("stage").appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
const FOG_A = new THREE.Color(0xe39a52), FOG_B = new THREE.Color(0xa8482a);
scene.fog = new THREE.Fog(FOG_A.clone(), 16, 44);

const hemi = new THREE.HemisphereLight(0xffc896, 0x4a2a14, 1.35);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc68c, 2.7);
sun.castShadow = true;
sun.shadow.mapSize.set(PHONE ? 1536 : 2048, PHONE ? 1536 : 2048);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 15, bottom: -15, near: 1, far: 60 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xffa070, 0.95);
scene.add(fill, fill.target);
const SUN_COL_A = new THREE.Color(0xffc68c), SUN_COL_B = new THREE.Color(0xff7a3c);

// ---------------------------------------------------------------- textures
function cvs(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }

const KENTE_COLS = ["#e8b23a", "#17110c", "#1f8a4c", "#ffd36b", "#c8321e", "#17110c", "#e8b23a", "#1f8a4c", "#17110c", "#c8321e"];
const KENTE_W = [42, 7, 22, 9, 26, 7, 36, 18, 7, 24];
function kenteCanvas(w, h) {
  const c = cvs(w, h), x = c.getContext("2d");
  let px = 0, i = 0;
  while (px < w) {
    const cw = KENTE_W[i % KENTE_W.length]; x.fillStyle = KENTE_COLS[i % KENTE_COLS.length]; x.fillRect(px, 0, cw, h);
    if (cw > 15) { x.fillStyle = "rgba(20,10,4,.28)"; for (let y = 0; y < h; y += 8) x.fillRect(px + 3 + ((y / 8) % 2) * 5, y, cw - 11, 2); }
    px += cw; i++;
  }
  // a woven block band across, like a kente strip changing pattern
  x.fillStyle = "rgba(255,211,107,.9)"; x.fillRect(0, h * 0.42, w, h * 0.16);
  for (let k = 0; k < w; k += 16) { x.fillStyle = (k / 16) % 2 ? "#17110c" : "#c8321e"; x.fillRect(k + 4, h * 0.45, 8, h * 0.1); }
  return c;
}
const kenteTex = tex(kenteCanvas(512, 64), true);

function stripeTex(bg, fg, n, wob) {
  const c = cvs(128, 64), x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, 128, 64); x.fillStyle = fg;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * (128 / n), w = 128 / n * 0.42;
    x.beginPath(); x.moveTo(cx - w / 2, 0);
    for (let y = 0; y <= 64; y += 8) x.lineTo(cx - w / 2 + Math.sin(y * 0.12 + i) * wob, y);
    for (let y = 64; y >= 0; y -= 8) x.lineTo(cx + w / 2 + Math.sin(y * 0.12 + i + 1) * wob, y);
    x.fill();
  }
  return tex(c);
}
const zebraTex = stripeTex("#f1e6d2", "#17110c", 7, 3);
function spotTex(bg, fg, n, r, ring) {
  const c = cvs(128, 128), x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < n; i++) {
    const px = Math.random() * 128, py = Math.random() * 128, rr = r * rand(0.7, 1.2);
    x.fillStyle = fg;
    if (ring) { x.lineWidth = rr * 0.5; x.strokeStyle = fg; x.beginPath(); x.arc(px, py, rr, 0, 6.3); x.stroke(); }
    else { x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, q = rr * rand(0.75, 1.2); x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.fill(); }
  }
  return tex(c);
}
const giraffeTex = spotTex("#e9c27a", "#7a3c16", 26, 10, false);
const leopardTex = spotTex("#d9a04a", "#2a1608", 46, 5, true);

function coinCanvas() {
  const c = cvs(128, 128), x = c.getContext("2d");
  const g = x.createRadialGradient(50, 44, 6, 64, 64, 64); g.addColorStop(0, "#fff1b8"); g.addColorStop(0.55, "#e8b23a"); g.addColorStop(1, "#9a6410");
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 63, 0, 6.3); x.fill();
  x.strokeStyle = "#7a4a08"; // Adinkrahene: three circles
  for (const [r, w] of [[46, 7], [30, 6], [14, 6]]) { x.lineWidth = w; x.beginPath(); x.arc(64, 64, r, 0, 6.3); x.stroke(); }
  return c;
}
const coinTex = tex(coinCanvas());
function dotCanvas() { const c = cvs(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
const dotTex = new THREE.CanvasTexture(dotCanvas());

// distant horizon silhouettes (seamless across the canvas width)
let BD_SEED = 1;
function seeded() { BD_SEED = (BD_SEED * 16807) % 2147483647; return (BD_SEED - 1) / 2147483646; }
function backdrop(far, look) {
  BD_SEED = far ? 7 : 11;     // the same hills and trees every time, so the redraw at the end only turns the giraffes' heads
  const W = 2048, H = 256, c = cvs(W, H), x = c.getContext("2d");
  const col = far ? "rgba(150,62,30,.75)" : "#2c1509";
  const hill = (px) => H - (far ? 40 : 18) - (far ? 16 : 7) * (Math.sin(px / W * Math.PI * 2 * 3 + (far ? 1 : 0)) + 0.6 * Math.sin(px / W * Math.PI * 2 * 7 + 2));
  x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
  for (let px = 0; px <= W; px += 8) x.lineTo(px, hill(px));
  x.lineTo(W, H); x.fill();
  const both = (px, fn) => { fn(px); if (px < 200) fn(px + W); if (px > W - 200) fn(px - W); };
  const acacia = (px, s) => {
    const b = hill(px) + 2;
    x.strokeStyle = col; x.lineCap = "round";
    x.lineWidth = 4 * s; x.beginPath(); x.moveTo(px, b); x.lineTo(px + 2 * s, b - 34 * s); x.stroke();
    x.lineWidth = 2.6 * s; x.beginPath(); x.moveTo(px + 2 * s, b - 30 * s); x.lineTo(px - 16 * s, b - 46 * s); x.moveTo(px + 2 * s, b - 32 * s); x.lineTo(px + 18 * s, b - 48 * s); x.stroke();
    x.beginPath(); x.ellipse(px + 1 * s, b - 50 * s, 40 * s, 7 * s, 0, 0, 6.3); x.ellipse(px - 18 * s, b - 47 * s, 18 * s, 5 * s, 0, 0, 6.3); x.ellipse(px + 20 * s, b - 49 * s, 20 * s, 5 * s, 0, 0, 6.3); x.fillStyle = col; x.fill();
  };
  const giraffe = (px, s, dir, front) => {
    const b = hill(px) + 2; x.fillStyle = col; x.strokeStyle = col; x.lineCap = "round";
    x.lineWidth = 3 * s; x.beginPath();
    for (const lx of [-10, -6, 8, 12]) { x.moveTo(px + lx * s * dir, b); x.lineTo(px + lx * s * dir + 1, b - 34 * s); }
    x.stroke();
    x.beginPath(); x.ellipse(px + 1 * s * dir, b - 38 * s, 16 * s, 8 * s, -0.12 * dir, 0, 6.3); x.fill();
    x.lineWidth = 5 * s; x.beginPath(); x.moveTo(px + 12 * s * dir, b - 40 * s); x.lineTo(px + 22 * s * dir, b - 80 * s); x.stroke();
    if (front) {     // turned to look: the face straight on, ears out, ossicones up
      const hx = px + 22 * s * dir, hy = b - 84 * s;
      x.beginPath(); x.ellipse(hx, hy, 3.6 * s, 7 * s, 0, 0, 6.3); x.fill();
      x.beginPath(); x.ellipse(hx - 6 * s, hy - 4 * s, 3.4 * s, 1.5 * s, -0.4, 0, 6.3); x.ellipse(hx + 6 * s, hy - 4 * s, 3.4 * s, 1.5 * s, 0.4, 0, 6.3); x.fill();
      x.lineWidth = 1.5 * s; x.beginPath(); x.moveTo(hx - 1.6 * s, hy - 6 * s); x.lineTo(hx - 2.4 * s, hy - 12 * s); x.moveTo(hx + 1.6 * s, hy - 6 * s); x.lineTo(hx + 2.4 * s, hy - 12 * s); x.stroke();
    } else {
      x.beginPath(); x.ellipse(px + 27 * s * dir, b - 81 * s, 7 * s, 3.4 * s, 0.35 * dir, 0, 6.3); x.fill();
      x.lineWidth = 1.5 * s; x.beginPath(); x.moveTo(px + 21 * s * dir, b - 83 * s); x.lineTo(px + 20 * s * dir, b - 89 * s); x.moveTo(px + 24 * s * dir, b - 84 * s); x.lineTo(px + 24 * s * dir, b - 90 * s); x.stroke();
    }
  };
  const elephant = (px, s, dir) => {
    const b = hill(px) + 2; x.fillStyle = col; x.strokeStyle = col;
    x.beginPath(); x.ellipse(px, b - 24 * s, 24 * s, 15 * s, 0, 0, 6.3); x.fill();
    for (const lx of [-15, -7, 8, 15]) x.fillRect(px + lx * s * dir - 3.5 * s, b - 16 * s, 7 * s, 16 * s);
    x.beginPath(); x.ellipse(px + 24 * s * dir, b - 28 * s, 10 * s, 11 * s, 0, 0, 6.3); x.fill();
    x.lineWidth = 5 * s; x.lineCap = "round"; x.beginPath(); x.moveTo(px + 31 * s * dir, b - 24 * s); x.quadraticCurveTo(px + 36 * s * dir, b - 8 * s, px + 33 * s * dir, b - 2 * s); x.stroke();
    x.beginPath(); x.ellipse(px + 17 * s * dir, b - 28 * s, 8 * s, 11 * s, 0, 0, 6.3); x.fill();
  };
  if (far) {
    for (let i = 0; i < 26; i++) { const px = seeded() * W, sc = 0.45 + seeded() * 0.35; both(px, (p) => acacia(p, sc)); }
  } else {
    for (let i = 0; i < 9; i++) { const px = (i + 0.1 + seeded() * 0.8) * (W / 9), sc = 0.9 + seeded() * 0.45; if (Math.abs(px - 1024) > 160) both(px, (p) => acacia(p, sc)); }
    giraffe(1000, 1.25, 1, look); giraffe(1056, 1.05, 1, look); giraffe(1120, 0.9, -1, look);    // the trio in front of the sun, like the cover; at the roar they turn to look
    both(380, (p) => elephant(p, 1.0, -1)); both(1600, (p) => giraffe(p, 0.8, -1)); both(1700, (p) => elephant(p, 0.8, 1));
  }
  const t = tex(c, true); t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ---------------------------------------------------------------- sky
const skyU = {
  uSun: { value: new THREE.Vector3(0, 0.1, -1).normalize() },
  uHor: { value: new THREE.Color(0xf0a25a) }, uMid: { value: new THREE.Color(0xd2602c) }, uTop: { value: new THREE.Color(0x3a1626) },
  uSunCol: { value: new THREE.Color(0xffb04a) }, uDusk: { value: 0 }, uDisc: { value: 0.9978 },
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `uniform vec3 uSun, uHor, uMid, uTop, uSunCol; uniform float uDusk, uDisc; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.16, h)); c = mix(c, uTop, smoothstep(0.12, 0.62, h));
      float s = max(dot(d, uSun), 0.0);
      c += uSunCol * (pow(s, 6.0) * 0.45 + pow(s, 40.0) * 0.7) * (1.0 - uDusk * 0.5);
      float disc = smoothstep(uDisc, uDisc + (1.0 - uDisc) * 0.28, s);
      c = mix(c, mix(vec3(1.0, 0.86, 0.55), vec3(1.0, 0.55, 0.25), uDusk), disc);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
sky.renderOrder = -10;
scene.add(sky);
const bdFar = new THREE.Mesh(new THREE.PlaneGeometry(320, 40), new THREE.MeshBasicMaterial({ map: backdrop(true), transparent: true, fog: false, depthWrite: false }));
const BD_NEAR = backdrop(false);
const bdNear = new THREE.Mesh(new THREE.PlaneGeometry(230, 28.75), new THREE.MeshBasicMaterial({ map: BD_NEAR, transparent: true, fog: false, depthWrite: false }));
let bdLook = null;    // the same backdrop with the giraffes looking at you, made at the roar
bdFar.renderOrder = -9; bdNear.renderOrder = -8;
scene.add(bdFar, bdNear);
const baseGround = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ color: 0x9c6a30, roughness: 1 }));
baseGround.rotation.x = -Math.PI / 2; baseGround.position.y = -0.45; baseGround.receiveShadow = false;
scene.add(baseGround);

// ---------------------------------------------------------------- materials + geometry helpers
const RIM = { value: new THREE.Color(0xffb44a) };
const TIME = { value: 0 };
function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, flatShading: true, ...o }); }
function rimMat(color, o = {}, k = 0.55) {
  const m = mat(color, o);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = RIM; sh.uniforms.uRimK = { value: k };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim; uniform float uRimK;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{ float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += uRim * uRimK * pow(fr, 2.4); }");
  };
  m.customProgramCacheKey = () => "rim";
  return m;
}
const GEO = {};
const box = (w, h, d) => (GEO[`b${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d));
const leg = (w, h, d) => (GEO[`l${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0));
const blob = (w, h, d) => (GEO[`s${w},${h},${d}`] ||= new THREE.SphereGeometry(0.5, 9, 6).scale(w, h, d));
const cyl = (a, b, h, n) => (GEO[`c${a},${b},${h},${n}`] ||= new THREE.CylinderGeometry(a, b, h, n));
function part(geo, m, x, y, z, parent, cast = true) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = cast; parent.add(me); return me; }

const M = {
  grassA: mat(0xc49a46, { flatShading: false }), grassB: mat(0xb88d3c, { flatShading: false }),
  bush: mat(0x7a5f2a, { flatShading: false }), track: mat(0xa77446, { flatShading: false }), trackSide: mat(0x8a5c34, { flatShading: false }),
  ele: mat(0x93653a, { flatShading: false }), bank: mat(0x6b4a26),
  trunk: mat(0x4a2c16), canopy: mat(0x5a6228), canopyTop: mat(0x77782f), rock: mat(0x8a6a52), mound: mat(0xa0582e),
  tuft: mat(0xf0cc78, { emissive: 0x6a4410, emissiveIntensity: 0.6 }), tuftDark: mat(0xc8a454, { emissive: 0x4a300c, emissiveIntensity: 0.6 }),
  zebra: rimMat(0xffffff, { map: zebraTex }), black: rimMat(0x17110c, {}, 0.4),
  wilde: rimMat(0x5a4a3e, {}, 0.6), wildeDark: rimMat(0x2e2620, {}, 0.5), horn: mat(0xd8c8a8),
  leopard: rimMat(0xffffff, { map: leopardTex }, 0.6),
  eleSkin: rimMat(0x8e8378, {}, 0.5), tusk: mat(0xf2e6c8), eleEar: rimMat(0x7c7068, {}, 0.5),
  giraffe: rimMat(0xffffff, { map: giraffeTex }, 0.5),
  hippo: rimMat(0x6a5560, {}, 0.6), hippoPink: rimMat(0xb07068, {}, 0.5),
  log: rimMat(0x6a4224, {}, 0.4), logEnd: mat(0xc89a62),
  gold: new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.85, roughness: 0.28, emissive: 0x6a3a00, emissiveIntensity: 0.5 }),
  coinFace: new THREE.MeshStandardMaterial({ map: coinTex, metalness: 0.6, roughness: 0.35, emissive: 0x5a3000, emissiveIntensity: 0.6 }),
  kente: new THREE.MeshStandardMaterial({ map: kenteTex, roughness: 0.6, metalness: 0.15, emissive: 0x2a1200, emissiveIntensity: 0.4 }),
};
M.kenteMat = new THREE.MeshStandardMaterial({ map: (() => { const t = kenteTex.clone(); t.repeat.set(6, 1); t.needsUpdate = true; return t; })(), roughness: 0.8 });
const water = new THREE.MeshStandardMaterial({ color: 0x154a50, roughness: 0.3, metalness: 0.1 });
water.onBeforeCompile = (sh) => {
  sh.uniforms.uT = TIME;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform float uT;")
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { float a = sin(vW.x * 2.3 + uT * 1.6 + sin(vW.z * 5.0)) * sin(vW.z * 9.0 - uT * 1.2 + vW.x * 0.6);
        float sp = pow(max(a, 0.0), 10.0);
        totalEmissiveRadiance += vec3(1.0, 0.6, 0.25) * (0.15 + sp * 1.4 + 0.08 * sin(vW.x * 0.7 + uT)); }`);
};

// ---------------------------------------------------------------- models
function makeCub() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const fur = rimMat(0xdca052, {}, 0.75), cream = rimMat(0xf2d29a, {}, 0.6), mane = rimMat(0xa8602a, {}, 0.7), dark = mat(0x2a1608);
  part(blob(0.5, 0.42, 0.72), fur, 0, 0.36, 0.04, body);
  part(box(0.36, 0.06, 0.5), cream, 0, 0.2, 0.04, body);
  const head = new THREE.Group(); head.position.set(0, 0.6, -0.3); body.add(head);
  part(blob(0.66, 0.6, 0.26), mane, 0, -0.02, 0.12, head);
  part(box(0.44, 0.4, 0.38), fur, 0, 0, 0, head);
  part(box(0.26, 0.16, 0.12), cream, 0, -0.1, -0.22, head);
  part(box(0.1, 0.06, 0.05), dark, 0, -0.04, -0.29, head);
  const jaw = part(box(0.18, 0.09, 0.1), dark, 0, -0.2, -0.2, head, false); jaw.visible = false;   // the open mouth, only for the roar
  for (const s of [-1, 1]) { part(box(0.07, 0.07, 0.03), dark, s * 0.11, 0.06, -0.2, head, false); part(box(0.13, 0.13, 0.08), fur, s * 0.17, 0.23, 0.04, head); part(box(0.07, 0.07, 0.03), mane, s * 0.17, 0.23, -0.0, head, false); }
  const legs = [];
  for (const [x, z] of [[-0.15, -0.18], [0.15, -0.18], [-0.15, 0.26], [0.15, 0.26]]) legs.push(part(leg(0.13, 0.22, 0.13), fur, x, 0.24, z, body));
  const tail = new THREE.Group(); tail.position.set(0, 0.44, 0.34); tail.rotation.x = 0.7; body.add(tail);
  part(box(0.06, 0.06, 0.4), fur, 0, 0, 0.2, tail); part(box(0.12, 0.12, 0.12), mane, 0, 0, 0.42, tail);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { g, body, head, legs, tail, jaw };
}

// merge a model's static parts into one mesh per material (shared by every copy of that animal) - far fewer draw calls on phones
const BAKED = {};
function bake(key, g, keep = []) {
  const statics = g.children.filter((o) => o.isMesh && !keep.includes(o));
  if (!BAKED[key]) {
    const byMat = new Map();
    for (const m of statics) { m.updateMatrix(); const geo = m.geometry.clone().applyMatrix4(m.matrix); if (!byMat.has(m.material)) byMat.set(m.material, []); byMat.get(m.material).push(geo); }
    BAKED[key] = [...byMat].map(([mat, geos]) => ({ mat, geo: mergeGeometries(geos) }));
  }
  for (const m of statics) g.remove(m);
  for (const { mat, geo } of BAKED[key]) { const me = new THREE.Mesh(geo, mat); me.castShadow = true; g.add(me); }
  return g;
}
function quad(g, m, hipY, xs, zs, w = 0.1) { const legs = []; for (const x of xs) for (const z of zs) legs.push(part(leg(w, hipY, w), m, x, hipY, z, g)); return legs; }

function makeZebra() {
  const g = new THREE.Group();
  part(blob(1.15, 0.56, 0.46), M.zebra, 0, 0.8, 0, g);
  const nk = part(box(0.24, 0.52, 0.22), M.zebra, 0.5, 1.12, 0, g); nk.rotation.z = -0.55;
  const hd = part(box(0.44, 0.2, 0.2), M.zebra, 0.8, 1.32, 0, g); hd.rotation.z = -0.4;
  part(box(0.1, 0.12, 0.17), M.black, 1.0, 1.21, 0, g);
  const mn = part(box(0.07, 0.5, 0.06), M.black, 0.43, 1.24, 0, g); mn.rotation.z = -0.55;
  const tl = part(box(0.05, 0.4, 0.05), M.black, -0.52, 0.72, 0, g); tl.rotation.z = -0.25;
  for (const s of [-1, 1]) part(box(0.06, 0.12, 0.05), M.zebra, 0.66, 1.48, s * 0.06, g);
  bake("zebra", g); return { g, legs: quad(g, M.zebra, 0.6, [-0.36, 0.36], [-0.13, 0.13]), w: 1.1, bob: 0.05 };
}
function makeWilde() {
  const g = new THREE.Group();
  part(blob(1.15, 0.58, 0.48), M.wilde, 0, 0.86, 0, g);
  part(blob(0.56, 0.7, 0.52), M.wildeDark, 0.34, 0.98, 0, g);
  const hd = part(box(0.2, 0.5, 0.2), M.wildeDark, 0.72, 0.9, 0, g); hd.rotation.z = 0.55;
  part(box(0.07, 0.26, 0.12), M.black, 0.62, 0.66, 0, g);
  for (const s of [-1, 1]) { const h = part(box(0.05, 0.24, 0.05), M.horn, 0.6, 1.2, s * 0.13, g); h.rotation.x = s * 1.0; }
  const tl = part(box(0.05, 0.42, 0.05), M.black, -0.52, 0.76, 0, g); tl.rotation.z = -0.3;
  bake("wilde", g); return { g, legs: quad(g, M.wildeDark, 0.66, [-0.36, 0.36], [-0.14, 0.14]), w: 1.1, bob: 0.06 };
}
function makeLeopard() {
  const g = new THREE.Group();
  part(blob(1.25, 0.4, 0.36), M.leopard, 0, 0.58, 0, g);
  part(box(0.32, 0.28, 0.28), M.leopard, 0.66, 0.68, 0, g);
  part(box(0.14, 0.12, 0.18), M.leopard, 0.84, 0.62, 0, g);
  for (const s of [-1, 1]) part(box(0.06, 0.08, 0.05), M.leopard, 0.62, 0.86, s * 0.09, g);
  const tl = part(box(0.6, 0.06, 0.06), M.leopard, -0.82, 0.6, 0, g); tl.rotation.z = 0.35;
  bake("leopard", g); return { g, legs: quad(g, M.leopard, 0.42, [-0.4, 0.4], [-0.11, 0.11], 0.09), w: 1.1, bob: 0.04, stride: 1.6 };
}
function makeElephant() {
  const g = new THREE.Group();
  part(blob(2.15, 1.4, 1.3), M.eleSkin, 0, 1.55, 0, g);
  part(blob(0.75, 0.9, 0.85), M.eleSkin, 1.05, 1.75, 0, g);
  for (const s of [-1, 1]) { const e = part(box(0.12, 0.85, 0.7), M.eleEar, 0.86, 1.72, s * 0.62, g); e.rotation.x = s * 0.25; }
  const trunk = new THREE.Group(); trunk.position.set(1.38, 1.6, 0); g.add(trunk);
  part(leg(0.2, 0.6, 0.2), M.eleSkin, 0, 0, 0, trunk); const t2 = part(leg(0.15, 0.5, 0.15), M.eleSkin, 0.04, -0.55, 0, trunk); t2.rotation.z = 0.35;
  for (const s of [-1, 1]) { const t = part(box(0.42, 0.07, 0.07), M.tusk, 1.5, 1.32, s * 0.22, g); t.rotation.z = 0.5; }
  const tl = part(box(0.05, 0.6, 0.05), M.eleSkin, -0.97, 1.4, 0, g); tl.rotation.z = -0.15;
  bake("ele", g); const legs = quad(g, M.eleSkin, 1.05, [-0.62, 0.62], [-0.33, 0.33], 0.3); g.scale.setScalar(0.86);
  return { g, legs, w: 2.15, bob: 0.04, stride: 0.6, trunk };
}
function makeGiraffe() {
  const g = new THREE.Group();
  part(blob(1.15, 0.58, 0.48), M.giraffe, 0, 1.75, 0, g);
  const nk = part(box(0.2, 1.4, 0.2), M.giraffe, 0.55, 2.5, 0, g); nk.rotation.z = -0.35;
  part(box(0.42, 0.18, 0.18), M.giraffe, 0.86, 3.18, 0, g);
  for (const s of [-1, 1]) part(box(0.04, 0.16, 0.04), M.wildeDark, 0.78, 3.34, s * 0.05, g);
  bake("giraffe", g); return { g, legs: quad(g, M.giraffe, 1.5, [-0.36, 0.36], [-0.13, 0.13], 0.09), w: 1.2, bob: 0.03, stride: 0.5 };
}
function makeHippo() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const back = part(GEO.hemi ||= new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.hippo, 0, -0.08, 0, body);
  back.scale.set(1.45, 0.5, 0.8);
  part(box(0.36, 0.2, 0.44), M.hippo, 0.66, 0.0, 0, body);
  for (const s of [-1, 1]) { part(box(0.08, 0.1, 0.08), M.hippoPink, 0.6, 0.13, s * 0.16, body); part(box(0.05, 0.05, 0.05), M.black, 0.76, 0.12, s * 0.1, body); part(box(0.06, 0.05, 0.06), M.black, 0.86, 0.1, s * 0.09, body); }
  bake("hippo", body); return { g, body, w: 1.5 };
}
function makeLog(w) {
  const g = new THREE.Group();
  const l = part(GEO["log" + w] ||= new THREE.CylinderGeometry(0.27, 0.3, w, 8), M.log, 0, 0.0, 0, g); l.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const e = part(cyl(0.2, 0.2, 0.02, 8), M.logEnd, s * (w / 2 + 0.005), 0.0, 0, g, false); e.rotation.z = Math.PI / 2; }
  const br = part(box(0.08, 0.3, 0.08), M.log, w * 0.2, 0.25, 0.1, g); br.rotation.z = 0.5;
  return { g, w };
}
function makeAcacia(scale, own) {
  const g = new THREE.Group(), tm = own ? M.trunk.clone() : M.trunk, cm = own ? M.canopy.clone() : M.canopy, ct = own ? M.canopyTop.clone() : M.canopyTop;
  const t = part(cyl(0.045, 0.08, 1.1, 5), tm, 0.05, 0.55, 0, g); t.rotation.z = -0.12;
  const b1 = part(cyl(0.03, 0.05, 0.6, 5), tm, -0.15, 1.1, 0, g); b1.rotation.z = 0.7;
  const b2 = part(cyl(0.03, 0.05, 0.6, 5), tm, 0.25, 1.12, 0, g); b2.rotation.z = -0.7;
  part(cyl(0.62, 0.72, 0.14, 8), cm, 0.05, 1.38, 0, g);
  part(cyl(0.42, 0.55, 0.1, 8), ct, 0.0, 1.5, 0, g);
  part(cyl(0.3, 0.38, 0.1, 7), cm, -0.42, 1.28, 0.1, g);
  if (!own) bake("acacia", g);
  g.scale.setScalar(scale);
  g.userData.mats = own ? [tm, cm, ct] : null;
  return g;
}
function makeRock() { const g = new THREE.Group(); const r = part(GEO.rock ||= new THREE.DodecahedronGeometry(0.34, 0), M.rock, 0, 0.18, 0, g); r.scale.set(1.15, 0.75, 1); r.rotation.y = rand(0, 3); const r2 = part(GEO.rock, M.rock, 0.22, 0.1, 0.15, g); r2.scale.setScalar(0.5); return g; }
function makeMound() { const g = new THREE.Group(); part(GEO.mound ||= new THREE.ConeGeometry(0.3, 1.0, 6), M.mound, 0, 0.5, 0, g); const s = part(GEO.mound2 ||= new THREE.ConeGeometry(0.16, 0.6, 5), M.mound, 0.2, 0.3, 0.08, g); s.rotation.z = -0.2; return g; }
// the granite kopje the cub climbs at sundown: a pile of warm boulders with a flat top to stand on
const KOPJE_TOP = 1.72;
function makeKopje() {
  const g = new THREE.Group(), m = rimMat(0xa8785a, {}, 0.35), m2 = rimMat(0x86583e, {}, 0.3), geo = new THREE.DodecahedronGeometry(1, 0);
  for (const [x, y, z, sx, sy, sz, mm] of [[0, 0.6, 0, 1.35, 1.1, 1.2, m], [-1.15, 0.4, 0.45, 0.85, 0.8, 0.8, m2], [1.15, 0.32, 0.3, 0.8, 0.62, 0.75, m2],
    [0.35, 0.3, 1.15, 0.62, 0.5, 0.55, m2], [-0.45, 0.25, -1.0, 0.8, 0.6, 0.7, m2], [0.05, 1.42, -0.05, 0.82, 0.36, 0.7, m]]) {
    const r = part(geo, mm, x, y, z, g); r.scale.set(sx, sy, sz); r.rotation.set(rand(-0.2, 0.2), rand(0, 6), rand(-0.2, 0.2)); r.receiveShadow = true;
  }
  const tuftsG = GEO.tuft ||= new THREE.ConeGeometry(0.045, 0.16, 4);
  for (let i = 0; i < 26; i++) { const a = rand(0, 6.28), rr = rand(1.4, 2.4); const t = new THREE.Mesh(tuftsG, Math.random() < 0.5 ? M.tuft : M.tuftDark); t.position.set(Math.cos(a) * rr, 0.08, Math.sin(a) * rr); g.add(t); }
  return g;
}
function makeBush() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = part(GEO.bush ||= new THREE.IcosahedronGeometry(0.32, 0), pick([M.canopy, M.canopyTop, M.tuftDark]), rand(-0.3, 0.3), 0.22, rand(-0.2, 0.2), g); b.scale.set(1, 0.7, 1); } return g; }

// ---------------------------------------------------------------- lanes
const lanes = new Map();
const LANE_GEO = { center: new THREE.BoxGeometry(HALF * 2 + 1, 0.3, 1), side: new THREE.BoxGeometry(24, 0.3, 1), water: new THREE.PlaneGeometry(60, 1) };
let genRow = -8, queue = [], lastType = "grass", lastDir = { herd: 1, river: -1, ele: 1 }, spine = 0, prevSpine = 0;
const diffAt = (r) => clamp((r - 4) / 85, 0, 1);
const SAFE = (t) => t === "grass" || t === "start" || t === "check";

function nextType(r) {
  if (r < 4) return "start";  // (negative rows too: scenery behind the start)
  if (r % CHECK_EVERY === 0) return "check";
  if (!queue.length) {
    const d = diffAt(r);
    const opts = [["herd", 3], ["river", 2.5], ["ele", 1.3], ["grass", 1.1]].filter(([t]) => t !== lastType);
    let sum = opts.reduce((s, o) => s + o[1], 0), k = Math.random() * sum, t = opts[0][0];
    for (const [tt, w] of opts) { if ((k -= w) <= 0) { t = tt; break; } }
    let n = 1;
    if (t === "herd") n = 1 + Math.floor(rand(0, 1.4 + d * 2.6));
    if (t === "river") n = 1 + Math.floor(rand(0, 1.3 + d * 1.8));
    if (t === "ele") n = 1 + (Math.random() < d * 0.5 ? 1 : 0);
    if (t === "grass") n = 1 + (Math.random() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++) queue.push(t);
    if (t !== "grass" && !(d > 0.5 && Math.random() < 0.3)) queue.push("grass");
    lastType = t;
  }
  return queue.shift();
}

function tile(lane, geo, m, x, y) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, 0); me.receiveShadow = true; lane.group.add(me); return me; }

function buildLane(r) {
  const type = nextType(r), d = diffAt(r);
  const lane = { row: r, type, group: new THREE.Group(), things: [], block: new Set(), coins: new Map(), trees: [], dir: 1, speed: 0, passed: false };
  lane.group.position.z = -r;
  const decor = (n, kinds) => { for (let i = 0; i < n; i++) { const s = pick([-1, 1]), x = s * rand(5.2, 12); const o = pick(kinds)(); o.position.set(x, 0, rand(-0.2, 0.2)); o.rotation.y = rand(0, 6); lane.group.add(o); } };
  const tufts = (n, y = 0) => { for (let i = 0; i < n; i++) { const t = new THREE.Mesh(GEO.tuft ||= new THREE.ConeGeometry(0.045, 0.16, 4), Math.random() < 0.5 ? M.tuft : M.tuftDark); t.position.set(rand(-HALF - 0.5, HALF + 0.5), y + 0.1, rand(-0.45, 0.45)); t.rotation.z = rand(-0.3, 0.3); lane.group.add(t); } };

  if (SAFE(type)) {
    tile(lane, LANE_GEO.center, r % 2 ? M.grassA : M.grassB, 0, -0.15);
    tile(lane, LANE_GEO.side, M.bush, -HALF - 0.5 - 12, -0.13); tile(lane, LANE_GEO.side, M.bush, HALF + 0.5 + 12, -0.13);
    tufts(PHONE ? 4 : 6);
    decor(Math.random() < 0.7 ? 2 : 1, [() => makeAcacia(rand(1.1, 1.7)), makeBush, makeBush]);
    if (Math.random() < 0.06) { const gi = makeGiraffe(); const s = pick([-1, 1]); gi.g.position.set(s * rand(6.5, 9), 0, 0); gi.g.rotation.y = s > 0 ? Math.PI * 0.8 : Math.PI * 0.2; lane.group.add(gi.g); lane.deco = gi; }
    if (type === "grass") {
      prevSpine = spine; spine = clamp(spine + pick([-1, 0, 0, 1]), -3, 3);
      const n = Math.floor(rand(0.6, 2.2 + d * 2.4));
      for (let i = 0; i < n; i++) {
        const c = Math.round(rand(-HALF, HALF));
        if (c === spine || c === prevSpine || lane.block.has(c)) continue;
        lane.block.add(c);
        const k = Math.random(), o = k < 0.55 ? makeAcacia(rand(0.85, 1.05), true) : k < 0.8 ? makeRock() : makeMound();
        o.position.set(c, 0, 0); o.rotation.y = rand(0, 6); lane.group.add(o);
        if (o.userData.mats) lane.trees.push(o);
      }
      if (Math.random() < 0.22) {
        const free = []; for (let c = -HALF; c <= HALF; c++) if (!lane.block.has(c)) free.push(c);
        const c = pick(free); const co = new THREE.Group();
        const disc = new THREE.Mesh(GEO.coin ||= new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), [M.gold, M.coinFace, M.coinFace]);
        disc.rotation.x = Math.PI / 2; disc.castShadow = true; co.add(disc); co.position.set(c, 0.45, 0); lane.group.add(co); lane.coins.set(c, co);
      }
    } else {
      prevSpine = spine;
      if (type === "start" && (r > 1 || r < -1)) { for (const c of [-4, 4, pick([-3, 3])]) if (Math.random() < 0.5) { lane.block.add(c); const o = makeAcacia(rand(0.85, 1.05), true); o.position.set(c, 0, 0); lane.group.add(o); lane.trees.push(o); } }
      if (type === "check") {
        const ring = new THREE.Mesh(GEO.ring ||= new THREE.TorusGeometry(HALF + 0.9, 0.17, 8, 64, Math.PI), M.kente.clone());
        ring.castShadow = true; lane.group.add(ring); lane.ring = ring;
        const halo = new THREE.Mesh(GEO.halo ||= new THREE.TorusGeometry(HALF + 0.9, 0.05, 6, 64, Math.PI), M.gold.clone()); lane.halo = halo;
        halo.position.z = -0.2; lane.group.add(halo);
        for (const s of [-1, 1]) { const p = part(cyl(0.22, 0.3, 0.35, 8), M.gold, s * (HALF + 0.9), 0.17, 0, lane.group); }
        const mat2 = new THREE.Mesh(GEO.mat ||= new THREE.PlaneGeometry(HALF * 2 + 1, 0.6), M.kenteMat);
        mat2.rotation.x = -Math.PI / 2; mat2.position.y = 0.006; mat2.receiveShadow = true; lane.group.add(mat2);
      }
    }
  } else if (type === "river") {
    const wm = new THREE.Mesh(LANE_GEO.water, water); wm.rotation.x = -Math.PI / 2; wm.position.y = -0.2; wm.receiveShadow = true; lane.group.add(wm);
    lane.dir = lastDir.river = -lastDir.river;
    lane.speed = lerp(0.9, 1.7, d) * rand(0.85, 1.15);
    let x = -WRAP + rand(0, 2);
    const diving = d > 0.45;
    while (x < WRAP - 1.5) {
      if (Math.random() < 0.38) {
        const n = Math.random() < 0.5 ? 1 : 2;
        for (let i = 0; i < n; i++) { const h = makeHippo(); add(lane, h, x + h.w / 2, -0.12); h.kind = "hippo"; h.dive = diving && Math.random() < 0.35; h.ph = rand(0, 6); x += h.w + 0.15; }
      } else {
        const w = pick(d > 0.6 ? [1.8, 2.2, 2.6] : [2.2, 2.6, 3.2]); const l = makeLog(w); add(lane, l, x + w / 2, -0.12); l.kind = "log"; x += w;
      }
      x += lerp(1.2, 2.1, d) * rand(0.75, 1.2);
    }
    for (const s of [-1, 1]) { const reed = makeBush(); reed.position.set(s * rand(5.5, 9), -0.15, 0); reed.scale.setScalar(0.8); lane.group.add(reed); }
  } else {
    const ele = type === "ele";
    tile(lane, LANE_GEO.center, ele ? M.ele : M.track, 0, -0.17);
    tile(lane, LANE_GEO.side, M.trackSide, -HALF - 0.5 - 12, -0.17); tile(lane, LANE_GEO.side, M.trackSide, HALF + 0.5 + 12, -0.17);
    const key = ele ? "ele" : "herd";
    lane.dir = lastDir[key] = -lastDir[key];
    let kind = "elephant", make = makeElephant;
    if (!ele) { const k = Math.random(); kind = d > 0.25 && k < 0.2 ? "leopard" : k < 0.6 ? "zebra" : "wilde"; make = { leopard: makeLeopard, zebra: makeZebra, wilde: makeWilde }[kind]; }
    lane.kind = kind;
    const SP = { elephant: [0.8, 1.35], zebra: [2.0, 3.8], wilde: [2.2, 4.0], leopard: [5.0, 7.0] }[kind];
    const GAP = { elephant: [lerp(4.6, 3.4, d), lerp(7.5, 5.2, d)], zebra: [lerp(4.4, 3.0, d), lerp(7.5, 5.0, d)], wilde: [lerp(4.4, 3.0, d), lerp(7.5, 5.0, d)], leopard: [8, 12] }[kind];
    lane.speed = lerp(SP[0], SP[1], d) * rand(0.88, 1.12);
    let x = -WRAP + rand(0, 3);
    while (x < WRAP - GAP[0]) {
      const n = kind === "zebra" || kind === "wilde" ? 1 + Math.floor(rand(0, 2 + d * 1.5)) : 1;
      for (let i = 0; i < n; i++) { const a = make(); add(lane, a, x + a.w / 2, 0); a.kind = kind; a.ph = rand(0, 6); x += a.w + (n > 1 ? 0.25 : 0); }
      x += rand(GAP[0], GAP[1]);
    }
    if (!ele) tufts(3, -0.02);
  }
  scene.add(lane.group);
  lanes.set(r, lane);
  return lane;
}
function add(lane, th, x, y) {
  th.x = x; th.g.position.set(x, y, 0);
  if (lane.dir < 0) th.g.rotation.y = Math.PI;
  lane.group.add(th.g); lane.things.push(th);
}
// animals in the rows between the camera and the cub turn see-through so they never hide it
const GHOST = new Map();
function ghostOf(m) { let g = GHOST.get(m); if (!g) { g = m.clone(); g.transparent = true; g.opacity = 0.3; g.depthWrite = false; GHOST.set(m, g); } return g; }
function setGhost(lane, on) {
  if (lane.ghost === on) return; lane.ghost = on;
  for (const th of lane.things) th.g.traverse((o) => { if (!o.isMesh) return; if (on) { o.userData.base = o.material; o.material = ghostOf(o.material); o.castShadow = false; } else if (o.userData.base) { o.material = o.userData.base; o.castShadow = true; } });
}
function ensureLanes(row) {
  while (genRow <= row + 26) buildLane(genRow++);
  for (const [r, l] of lanes) if (r < row - 9) { scene.remove(l.group); lanes.delete(r); }
}
function clearLanes() { for (const [, l] of lanes) scene.remove(l.group); lanes.clear(); genRow = -8; queue = []; lastType = "grass"; spine = 0; prevSpine = 0; }

// ---------------------------------------------------------------- particles / effects
const sprites = [];
for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); sprites.push({ s, life: 0 }); }
function puff(x, y, z, n, color, spd, size, up = 1, additive = false) {
  for (let i = 0; i < n; i++) {
    const p = sprites.find((q) => q.life <= 0); if (!p) return;
    p.s.material.color.set(color); p.s.material.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    p.s.position.set(x, y, z); p.vx = rand(-1, 1) * spd; p.vz = rand(-1, 1) * spd; p.vy = rand(0.3, 1) * spd * up;
    p.life = p.max = rand(0.45, 0.8); p.size = size * rand(0.7, 1.2); p.s.visible = true;
  }
}
function updParticles(dt) {
  for (const p of sprites) if (p.life > 0) {
    p.life -= dt; const k = p.life / p.max;
    p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vy -= 1.2 * dt;
    p.s.material.opacity = Math.max(0, k) * 0.85; p.s.scale.setScalar(p.size * (1.6 - k * 0.6));
    if (p.life <= 0) p.s.visible = false;
  }
}
const rings = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(GEO.pr ||= new THREE.RingGeometry(0.36, 0.42, 48), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, life: 0 });
}
function ring(x, z, big = 1, color = 0xffd36b) { const r = rings.find((q) => q.life <= 0) || rings[0]; r.m.position.set(x, 0.03, z); r.m.material.color.set(color); r.life = r.max = 0.55 * big; r.big = big; r.m.visible = true; }
function updRings(dt) { for (const r of rings) if (r.life > 0) { r.life -= dt; const k = 1 - r.life / r.max; r.m.scale.setScalar(1 + k * 2.2 * r.big); r.m.material.opacity = (1 - k) * 0.8; if (r.life <= 0) r.m.visible = false; } }

// dust motes catching the sun
const MOTES = PHONE ? 90 : 160;
const moteGeo = new THREE.BufferGeometry(), motePos = new Float32Array(MOTES * 3), moteV = [];
for (let i = 0; i < MOTES; i++) { motePos[i * 3] = rand(-9, 9); motePos[i * 3 + 1] = rand(0.2, 4); motePos[i * 3 + 2] = rand(-22, 6); moteV.push(rand(0.2, 0.6)); }
moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.09, color: 0xffd58a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
scene.add(motes);
function updMotes(dt, cx, cz) {
  for (let i = 0; i < MOTES; i++) {
    let x = motePos[i * 3], y = motePos[i * 3 + 1], z = motePos[i * 3 + 2];
    x += Math.sin(TIME.value * 0.4 + i) * dt * 0.15 + dt * 0.12; y += Math.sin(TIME.value * 0.7 + i * 1.7) * dt * 0.1 * moteV[i];
    if (x - cx > 9) x -= 18; if (x - cx < -9) x += 18;
    if (z - cz > 6) z -= 28; if (z - cz < -22) z += 28;
    motePos[i * 3] = x; motePos[i * 3 + 1] = y; motePos[i * 3 + 2] = z;
  }
  moteGeo.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- the cub + state
const cub = makeCub();
scene.add(cub.g);
const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: 0x1a0c04, transparent: true, opacity: 0.35, depthWrite: false }));
shadowBlob.rotation.x = -Math.PI / 2; scene.add(shadowBlob);

const S = {
  mode: "title", t: 0, score: 0, shown: 0, hearts: HEARTS, x: 0, row: 0, maxRow: 0, hop: null, queued: null, face: 0, ride: null,
  inv: 0, down: 0, downKind: "", streak: 0, bestStreak: 0, onBeats: 0, hops: 0, rings: 0, coins: 0, shake: 0, endT: 0, endWhy: "", warned: false,
  camZ: 0, camX: 0, idle: 0, fin: null,
};
const DIRS = { up: [0, 1, 0], down: [0, -1, Math.PI], left: [-1, 0, Math.PI / 2], right: [1, 0, -Math.PI / 2] };

function curRow() { return S.hop ? (S.hop.t / S.hop.dur < 0.5 ? S.hop.fr : S.hop.tr) : S.row; }
function floaterAt(lane, x) {
  for (const f of lane.things) { if (f.kind === "hippo" && f.under) continue; if (Math.abs(x - f.x) < f.w / 2 + 0.12) return f; }
  return null;
}

function input(dir, at) {
  if (S.mode !== "play" || S.down > 0) return;
  if (S.hop) { S.queued = { dir, at }; return; }
  startHop(dir, at);
}
function startHop(dir, at) {
  const [dx, dr, face] = DIRS[dir];
  let tx = S.x + dx, tr = Math.max(0, S.row + dr);
  if (tr < S.maxRow - 8) tr = S.row;                              // no wandering far back
  const tl = lanes.get(tr);
  if (!tl) return;
  S.face = face;
  if (tl.type !== "river") { tx = Math.round(tx); if (lanes.get(S.row)?.type === "river") tx = clamp(tx, -HALF, HALF); }
  const lim = tl.type === "river" ? HALF + 0.45 : HALF;
  if ((tr === S.row && dx === 0) || Math.abs(tx) > lim + 0.01 || (SAFE(tl.type) && tl.block.has(Math.round(tx)))) {
    bump(); return;
  }
  // keep moving: a hop soon after the last one keeps the streak; standing still too long (not riding) or a hit ends it
  if (S.idle > FLOW) S.streak = 0;
  const fwd = tr > S.row;
  S.hop = { fx: S.x, fr: S.row, tx, tr, t: 0, dur: 0.15, fwd, dir };
  S.ride = null; S.hops++; S.idle = 0;
  sfx.hop();
}
function bump() { sfx.bump(); S.bumpT = 0.18; }

function land() {
  const h = S.hop; S.hop = null;
  S.x = h.tx; S.row = h.tr;
  const lane = lanes.get(S.row);
  const wz = -S.row;
  let up = false;
  if (h.fwd && h.tr > S.maxRow) {
    const before = multOf(S.streak); S.streak++; const m = multOf(S.streak);
    S.bestStreak = Math.max(S.bestStreak, m);
    if (m > before) { up = true; ring(S.x, wz, 1.3); puff(S.x, 0.3, wz, 10, 0xffd36b, 1.6, 0.2, 1.3, true); sfx.streak(m); multUp(); say("×" + m, m === MAXM ? "top streak · keep moving" : "keep moving", "g"); }
  }
  if (lane.type === "river") {
    const f = floaterAt(lane, S.x);
    if (!f) { hit("splash"); return; }
    S.ride = f; f.sink = 0.12;
  } else puff(S.x, 0.08, wz + 0.15, 4, 0xd8b07a, 0.7, 0.32, 0.6);
  if (S.row > S.maxRow) {
    S.maxRow = S.row; const m = multOf(S.streak), p = 100 * m; S.score += p;
    if (!up) pop(m > 1 ? `+${p} ×${m}` : `+${p}`, m > 1 ? "g" : "");
  }
  const c = Math.round(S.x);
  if (lane.coins.has(c)) { const co = lane.coins.get(c); lane.group.remove(co); lane.coins.delete(c); S.score += 500; S.coins++; sfx.coin(); puff(c, 0.5, wz, 10, 0xffc94a, 1.6, 0.16, 1.5, true); pop("+500 GOLD", "g"); }
  if (lane.type === "check" && !lane.passed) checkpoint(lane);
  if (S.queued) { const q = S.queued; S.queued = null; startHop(q.dir, q.at); }
}

function checkpoint(lane) {
  lane.passed = true; S.rings++; S.score += 1000;
  const back = S.hearts < HEARTS; if (back) { S.hearts++; heartsUI(); }
  sfx.check();
  for (let i = 0; i < 3; i++) setTimeout(() => ring(S.x, -lane.row, 2.2, i === 1 ? 0x1f8a4c : 0xffd36b), i * 110);
  for (let k = -4; k <= 4; k += 2) puff(k, 1 + Math.abs(k) * 0.2, -lane.row, 4, pick([0xffd36b, 0xe8742a, 0x1f8a4c, 0xc8321e]), 2, 0.22, 1.5, true);
  lane.flash = 1;
  say("GOLD RING", "+1,000" + (back ? " · a heart back" : ""), "g");
}

function hit(kind) {
  if (S.inv > 0 || S.down > 0) return;
  S.hearts--; S.streak = 0; S.idle = 0; S.down = 0.85; S.downKind = kind; S.shake = 0.35; S.hop = null; S.queued = null;
  const wz = -S.row;
  if (kind !== "trample") { sfx.splash(); puff(S.x, 0, wz, 16, 0xcfe6e0, 2.2, 0.22, 1.8); ring(S.x, wz, 1.4, 0xcfe6e0); }
  else { sfx.hit(); puff(S.x, 0.3, wz, 14, 0xd8b07a, 2.4, 0.4, 1); }
  flash("#c8321e");
  const left = S.hearts;
  heartsUI(true);
  if (left <= 0) { S.endWhy = "hearts"; }
  else say(kind === "splash" ? "SPLASH!" : kind === "swept" ? "SWEPT AWAY" : "TRAMPLED", left + (left === 1 ? " heart" : " hearts") + " left", "x");
}
function respawn() {
  const ok = (r) => lanes.get(r) && SAFE(lanes.get(r).type);
  let r = S.row;
  while (r > S.row - 9 && r > 0 && !ok(r)) r--;
  if (!ok(r)) { r = S.row; while (!ok(r)) r++; }
  const lane = lanes.get(r);
  let c = clamp(Math.round(S.x), -HALF, HALF);
  if (lane.block.has(c)) { for (let k = 1; k < 9; k++) { if (!lane.block.has(c + k) && c + k <= HALF) { c += k; break; } if (!lane.block.has(c - k) && c - k >= -HALF) { c -= k; break; } } }
  S.row = r; S.x = c; S.ride = null; S.inv = 1.6; S.down = 0;
  cub.body.rotation.set(0, 0, 0); cub.g.position.y = 0;
}

// ---------------------------------------------------------------- UI
const popsEl = $("pops");
const tmpV = new THREE.Vector3();
function pop(txt, cls) {
  const e = document.createElement("div"); e.className = "pop " + (cls || ""); e.textContent = txt;
  tmpV.set(S.x, 1.1, -S.row).project(camera);
  e.style.left = ((tmpV.x * 0.5 + 0.5) * innerWidth) + "px"; e.style.top = ((-tmpV.y * 0.5 + 0.5) * innerHeight) + "px";
  popsEl.appendChild(e); setTimeout(() => e.remove(), 900);
}
let sayT = 0;
function say(big, small, cls) { const m = $("msg"); m.className = "on " + (cls || ""); m.innerHTML = big + (small ? `<small>${small}</small>` : ""); clearTimeout(sayT); sayT = setTimeout(() => (m.className = cls || ""), 1500); }
function flash(c) { const f = $("flash"); f.style.background = c; f.style.transition = "none"; f.style.opacity = 0.35; requestAnimationFrame(() => { f.style.transition = "opacity .45s"; f.style.opacity = 0; }); }
const HEART_SVG = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 10.6 19.7C5.4 15 2 12 2 8.3 2 5.3 4.4 3 7.4 3c1.7 0 3.4.8 4.6 2.1C13.2 3.8 14.9 3 16.6 3 19.6 3 22 5.3 22 8.3c0 3.7-3.4 6.7-8.6 11.4L12 21z"/></svg>';
function heartsUI(hurt) {
  const el = $("hearts"); let h = "";
  for (let i = 0; i < HEARTS; i++) h += `<i class="${i < S.hearts ? "f" : "e"}">${HEART_SVG}</i>`;
  el.innerHTML = h;
  if (hurt) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
}
function multUp() { const e = $("mult"); e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); }
function hud(dt) {
  if (S.shown !== S.score) { S.shown = Math.min(S.score, S.shown + Math.max(1, Math.ceil((S.score - S.shown) * dt * 10))); $("score").textContent = S.shown.toLocaleString("en-US"); }
  $("sunfill").style.transform = `scaleX(${Math.max(0, 1 - S.t / RUN)})`;
  $("time").textContent = Math.max(0, Math.ceil(RUN - S.t)) + "s";
  const m = multOf(S.streak), me = $("mult"), txt = "×" + m;
  if (me.textContent !== txt) { me.textContent = txt; me.classList.toggle("hot", m > 1); }
  // the bar: how long until a standing cub loses the streak (full while riding a log or mid-hop)
  const left = S.streak ? clamp(1 - S.idle / FLOW, 0, 1) : 0;
  $("flowfill").style.transform = `scaleX(${left})`;
}

// ---------------------------------------------------------------- camera
function camParams() {
  const a = innerWidth / innerHeight;
  if (a < 0.75) return { fov: 68, up: 5.9, back: 8.6, look: 6.0, xk: 0.7, title: 6 };
  if (a < 1.25) return { fov: 58, up: 5.4, back: 9.0, look: 6.2, xk: 0.55, title: 4 };
  return { fov: 50, up: 5.6, back: 9.2, look: 6.5, xk: 0.4, title: 2.5 };
}
let CP = camParams();
function resize() {
  CP = camParams();
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = CP.fov; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

// ---------------------------------------------------------------- game flow
function reset() {
  clearLanes();
  Object.assign(S, { t: 0, score: 0, shown: 0, hearts: HEARTS, x: 0, row: 1, maxRow: 1, hop: null, queued: null, face: 0, ride: null, inv: 0, down: 0, streak: 0, bestStreak: 1, hops: 0, rings: 0, coins: 0, shake: 0, endT: 0, endWhy: "", warned: false, camZ: -1, camX: 0, idle: 0 });
  if (S.fin) { scene.remove(S.fin.rock); S.fin = null; }
  bdNear.material.map = BD_NEAR; skyU.uDisc.value = 0.9978;
  ensureLanes(1);
  cub.body.rotation.set(0, 0, 0); cub.head.rotation.set(0, 0, 0); cub.jaw.visible = false; cub.g.visible = true; cub.g.rotation.set(0, 0, 0);
  $("score").textContent = "0"; heartsUI();
}
function start() {
  if (audio.ac) restartMusic();
  audioStart();
  reset();
  S.mode = "play";
  if (HUB) toHub({ type: "javeda:start", level: LEVEL_ID });
  $("veil").classList.add("hid"); $("card").classList.add("hid"); $("hud").classList.remove("off"); $("flow").classList.remove("off");
  say("GO!", PHONE ? "tap to hop · swipe to dodge" : "↑ hop · ← → dodge · ↓ back", "t");
}
function finish(why) {
  S.mode = "end"; S.endT = 0;
  const bonus = why === "sun" ? S.hearts * 2000 : 0; S.score += bonus;
  if (HUB) toHub({ type: "javeda:result", level: LEVEL_ID, cleared: why === "sun", score: S.score });
  if (why !== "sun") sfx.end();
  musicDown(0.45);
  $("hud").classList.add("off"); $("flow").classList.add("off");
  setTimeout(() => {
    $("endKick").textContent = why === "sun" ? "SUNSET" : "OUT OF HEARTS";
    $("endTitle").textContent = why === "sun" ? "You made it to sundown" : "The savanna wins this time";
    $("endScore").textContent = S.score.toLocaleString("en-US");
    $("stRows").textContent = S.maxRow - 1; $("stBeat").textContent = "×" + S.bestStreak;
    $("stRings").textContent = S.rings; $("stBonus").textContent = bonus ? `+${bonus.toLocaleString("en-US")} for ${S.hearts} ${S.hearts === 1 ? "heart" : "hearts"} left` : "";
    $("card").classList.remove("hid");
    $("again").focus({ preventScroll: true });
  }, why === "sun" ? 250 : 1100);
}

// ---------------------------------------------------------------- the sundown finale
// The clock runs out: the herds clear off, a granite kopje rises ahead, the cub bounds up it in two leaps, the camera
// swings down low with a giant sun right behind its head, it roars, the gold bursts and the giraffes turn to look.
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
function beginFinale() {
  const x0 = S.ride ? S.x : S.x, z0 = -S.row, rockZ = -(S.row + 4);
  S.mode = "fin"; S.hop = null; S.queued = null; S.inv = 0; cub.g.visible = true;
  $("hud").classList.add("off"); $("flow").classList.add("off");
  say("SUNSET", "", "t");
  // the herds bolt off sideways and don't come back; nothing stands where the rock comes up
  for (let r = S.row - 3; r <= S.row + 20; r++) {
    const l = lanes.get(r); if (!l) continue;
    if (l.type === "herd" || l.type === "ele") { l.flee = true; l.speed = 11; }
  }
  // clear the stage: trees, rocks, rings and coins near the kopje and the camera's swing are gone, the ground stays
  for (let r = S.row - 2; r <= S.row + 12; r++) {
    const l = lanes.get(r); if (!l) continue;
    for (const o of l.group.children) {
      if (o.geometry && (o.geometry === LANE_GEO.center || o.geometry === LANE_GEO.side || o.geometry === LANE_GEO.water)) continue;
      if (l.things.some((th) => th.g === o)) continue;
      if (Math.hypot(o.position.x, -r - rockZ) < 9) o.visible = false;
    }
  }
  const rock = makeKopje(); rock.position.set(0, -2.2, rockZ); rock.scale.set(1, 0.01, 1); scene.add(rock);
  for (const [, l] of lanes) setGhost(l, false);
  sfx.rumble();
  const lookNow = new THREE.Vector3(S.camX, 0.3, S.camZ - CP.look);
  S.fin = { f: 0, rock, rockZ, roared: false, card: false, x0, z0, y0: cub.g.position.y, camFrom: camera.position.clone(), lookFrom: lookNow,
    sunFrom: skyU.uSun.value.clone(), p1: new THREE.Vector3(0.35, 0.78, rockZ + 1.25), top: new THREE.Vector3(0, KOPJE_TOP, rockZ - 0.05) };
}
const _v = new THREE.Vector3(), _c = new THREE.Vector3(), _l = new THREE.Vector3(), _d = new THREE.Vector3();
function arc(out, a, b, k, h) { out.lerpVectors(a, b, k); out.y += Math.sin(Math.PI * k) * h; return out; }
function finCub(dt) {
  const F = S.fin, f = (F.f += dt);
  // the rock rises out of the grass with dust
  const rk = ease(f / 1.3);
  F.rock.position.y = lerp(-2.2, 0, rk); F.rock.scale.y = Math.max(0.01, rk);
  if (f < 1.3 && Math.random() < 0.5) puff(rand(-2, 2), 0.1, F.rockZ + rand(-1.5, 1.5), 2, 0xd8b07a, 1.2, 0.5, 0.8);
  if (f < 1.3) S.shake = Math.max(S.shake, 0.08);
  const start = _v.set(F.x0, F.y0, F.z0);
  let face = Math.atan2(-(0 - F.x0), -(F.rockZ - F.z0)), pos = _c, crouch = 0;
  if (f < 1.3) { pos.copy(start); crouch = ease((f - 0.8) / 0.5); }
  else if (f < 2.2) { const k = (f - 1.3) / 0.9; if (!F.l1) { F.l1 = true; sfx.leap(); puff(F.x0, 0.1, F.z0, 8, 0xd8b07a, 1.2, 0.35, 0.8); } arc(pos, start, F.p1, ease(k * 0.85 + k * k * 0.15), 1.9); }
  else if (f < 2.55) { pos.copy(F.p1); if (!F.d1) { F.d1 = true; puff(F.p1.x, F.p1.y, F.p1.z, 6, 0xd8b07a, 1, 0.3, 0.6); sfx.hop(); } crouch = ease((f - 2.25) / 0.3); }
  else if (f < 3.25) { const k = (f - 2.55) / 0.7; if (!F.l2) { F.l2 = true; sfx.leap(); } arc(pos, F.p1, F.top, ease(k), 1.0); face = Math.atan2(-(F.top.x - F.p1.x), -(F.top.z - F.p1.z)); }
  else { pos.copy(F.top); if (!F.d2) { F.d2 = true; puff(F.top.x, F.top.y, F.top.z, 10, 0xffd36b, 1.2, 0.25, 1, true); } }
  // on top it turns three-quarters toward the camera, so you see its face with the sun behind it
  if (f >= 3.25) { const cam = camera.position; const toCam = Math.atan2(-(cam.x - F.top.x), -(cam.z - F.top.z)); face = lerpAngle(0, toCam, 0.55); }
  cub.g.position.copy(pos);
  cub.g.rotation.y = lerpAngle(cub.g.rotation.y, face, Math.min(1, dt * 10));
  const air = f >= 1.3 && f < 3.25 && !(f >= 2.2 && f < 2.55);
  cub.legs.forEach((l, i) => (l.rotation.x = air ? (i < 2 ? -1 : 1) * 0.8 : 0));
  // the roar: rear up, head back, mouth open; gold everywhere; the giraffes turn their heads
  const R = 4.3;
  if (f >= R && !F.roared) {
    F.roared = true; sfx.roar(); flash("#ffd36b"); S.shake = 0.25;
    for (let i = 0; i < 4; i++) setTimeout(() => ring(F.top.x, F.rockZ, 2.6 + i * 0.4, i % 2 ? 0x1f8a4c : 0xffd36b), i * 140);
    for (let i = 0; i < 4; i++) setTimeout(() => puff(F.top.x, F.top.y + 0.6, F.top.z, 14, pick([0xffd36b, 0xe8742a, 0x1f8a4c, 0xc8321e, 0xffe9a8]), 3.2, 0.26, 1.8, true), i * 120);
    bdNear.material.map = bdLook ||= backdrop(false, true);
  }
  const rp = f < R ? 0 : f < R + 0.25 ? ease((f - R) / 0.25) : f < R + 1.6 ? 1 : 1 - ease((f - R - 1.6) / 0.5);
  cub.body.rotation.x = rp * 0.42 - crouch * 0.12;
  cub.head.rotation.x = rp * 0.45;
  cub.jaw.visible = rp > 0.3;
  cub.head.scale.setScalar(1 + rp * 0.06 + (rp > 0.3 ? Math.sin(f * 40) * 0.012 : 0));
  cub.body.scale.set(1, 1 - crouch * 0.12, 1);
  if (f > R && f < R + 2 && Math.random() < 0.35) puff(F.top.x + rand(-1.5, 1.5), F.top.y + rand(0.5, 2.5), F.top.z + rand(-1, 1), 1, pick([0xffd36b, 0xffe9a8]), 0.4, 0.14, 0.3, true);
  if (f >= R + 2.1 && !F.card) { F.card = true; S.hearts = Math.max(0, S.hearts); finish("sun"); }
  cub.tail.rotation.y = Math.sin(TIME.value * 3) * 0.4;
  shadowBlob.visible = false;
}
function finCamera(dt) {
  const F = S.fin, f = F.f;
  const port = innerWidth / innerHeight < 0.75, D = port ? 6.6 : 4.8;
  const head = _l.set(F.top.x, F.top.y + 0.55, F.top.z);
  // before the swing: the normal chase camera follows the cub over the rocks
  const fcx = cub.g.position.x, fcz = cub.g.position.z;
  S.camZ = lerp(S.camZ, fcz, Math.min(1, dt * 3)); S.camX = lerp(S.camX, fcx * CP.xk, Math.min(1, dt * 3));
  const chasePos = _v.set(S.camX, CP.up, S.camZ + CP.back), chaseLook = _d.set(S.camX, 0.3 + Math.max(0, cub.g.position.y) * 0.6, S.camZ - CP.look);
  // the swing: low beside the rock, looking up at the cub, then a slow drift round
  const a = 0.62 + Math.max(0, f - 3.2) * 0.07;
  const orbit = new THREE.Vector3(head.x + Math.sin(a) * D, head.y - 1.0, head.z + Math.cos(a) * D);
  const cardK = F.card ? ease((f - 6.4) / 0.9) : 0;
  const orbitLook = new THREE.Vector3(head.x, head.y - 0.1 - cardK * (port ? 1.5 : 1.0), head.z);
  const k = ease((f - 3.1) / 1.2);
  camera.position.lerpVectors(chasePos, orbit, k);
  const look = new THREE.Vector3().lerpVectors(chaseLook, orbitLook, k);
  let shx = 0, shy = 0; if (S.shake > 0) { S.shake -= dt; shx = rand(-1, 1) * S.shake * 0.3; shy = rand(-1, 1) * S.shake * 0.2; }
  camera.position.x += shx; camera.position.y += shy;
  camera.lookAt(look);
  // the sun slides in behind the cub's head and swells
  const want = new THREE.Vector3().subVectors(new THREE.Vector3(head.x, head.y + 0.25, head.z), camera.position).normalize();
  skyU.uSun.value.copy(F.sunFrom).lerp(want, k).normalize();
  skyU.uDisc.value = lerp(0.9978, 0.9835, k);
  skyU.uSunCol.value.setHex(0xffb04a).lerp(new THREE.Color(0xff8a3a), k);
  // the backdrop turns with the camera, the trio a little to the right of the cub
  const dir = new THREE.Vector3(look.x - camera.position.x, 0, look.z - camera.position.z).normalize(), right = new THREE.Vector3(-dir.z, 0, dir.x);
  bdNear.position.set(camera.position.x + dir.x * 95 + right.x * 16 * k, 11.9, camera.position.z + dir.z * 95 + right.z * 16 * k); bdNear.lookAt(camera.position.x, 11.9, camera.position.z);
  bdFar.position.set(camera.position.x + dir.x * 140, 13.3, camera.position.z + dir.z * 140); bdFar.lookAt(camera.position.x, 13.3, camera.position.z);
  baseGround.position.set(camera.position.x, -0.45, camera.position.z);
  sky.position.copy(camera.position);
  sun.target.position.set(0, 0, F.rockZ); sun.position.set(9, 3.4, F.rockZ - 12);
  fill.target.position.copy(sun.target.position); fill.position.set(camera.position.x, 5, camera.position.z + 4);
}

// ---------------------------------------------------------------- input
const surf = renderer.domElement;
let ptr = null;
surf.addEventListener("pointerdown", (e) => { if (S.mode !== "play") return; e.preventDefault(); ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, at: audioNow(), used: false }; });
surf.addEventListener("pointermove", (e) => {
  if (!ptr || ptr.used || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
  if (Math.hypot(dx, dy) > 26) { ptr.used = true; input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up", ptr.at); }
});
const endPtr = (e) => { if (!ptr || e.pointerId !== ptr.id) return; if (!ptr.used) input("up", ptr.at); ptr = null; };
surf.addEventListener("pointerup", endPtr);
surf.addEventListener("pointercancel", () => (ptr = null));
addEventListener("keydown", (e) => {
  const k = { ArrowUp: "up", KeyW: "up", Space: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" }[e.code];
  if (S.mode === "play" && k) { e.preventDefault(); if (!e.repeat) input(k, audioNow()); return; }
  if ((e.code === "Enter" || e.code === "Space") && S.mode !== "play" && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); start(); }
  if (e.code === "KeyM") toggleMute();
});
$("play").addEventListener("click", start);
$("again").addEventListener("click", start);
function toggleMute() { const m = !audio.muted; setMuted(m); $("mute").setAttribute("aria-pressed", String(m)); $("mute").classList.toggle("off", m); try { localStorage.setItem("leap.mute", m ? "1" : ""); } catch {} }
$("mute").addEventListener("click", toggleMute);
try { if (localStorage.getItem("leap.mute")) { audio.muted = true; $("mute").classList.add("off"); $("mute").setAttribute("aria-pressed", "true"); } } catch {}
let hidden = false;
document.addEventListener("visibilitychange", () => { hidden = document.hidden; suspend(hidden); });

// ---------------------------------------------------------------- the loop
let last = performance.now();
reset(); S.mode = "title";

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (hidden) return;
  TIME.value += dt;
  const playing = S.mode === "play";

  if (playing) {
    S.t += dt;
    if (!S.warned && S.t > RUN - 10) { S.warned = true; say("THE SUN IS SETTING", "10 seconds", "t"); }
    if (S.t >= RUN && S.down <= 0) beginFinale();
  }
  // lanes
  for (const [, lane] of lanes) {
    if (lane.speed) for (const th of lane.things) {
      th.x += lane.speed * (lane.flee ? Math.sign(th.x - (S.fin ? 0 : S.x)) || 1 : lane.dir) * dt;
      if (lane.flee) { if (Math.abs(th.x) > 13) th.g.visible = false; th.g.rotation.y = th.x > 0 ? 0 : Math.PI; }
      else if (th.x > WRAP) th.x -= SPAN; else if (th.x < -WRAP) th.x += SPAN;
      th.g.position.x = th.x;
      if (th.legs) {
        th.ph += dt * lane.speed * (th.stride || 2.6) * 1.6;
        th.legs.forEach((l, i) => (l.rotation.z = Math.sin(th.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55));
        th.g.position.y = Math.abs(Math.sin(th.ph)) * th.bob;
        if (th.trunk) th.trunk.rotation.z = Math.sin(th.ph * 0.5) * 0.18;
      }
      if (th.kind === "hippo") {
        th.ph += dt;
        let y = -0.12 + Math.sin(th.ph * 1.6) * 0.03;
        if (th.dive) { const c = (th.ph % 7) / 7; th.warn = c > 0.62 && c < 0.75; th.under = c >= 0.75 && c < 0.93; if (c >= 0.62) y -= (c < 0.75 ? (c - 0.62) / 0.13 * 0.12 : c < 0.93 ? 0.5 : 0.5 - (c - 0.93) / 0.07 * 0.5); th.body.rotation.x = th.warn ? Math.sin(TIME.value * 30) * 0.06 : 0; }
        th.g.position.y = y;
      }
      if (th.kind === "log") { th.sink = Math.max(0, (th.sink || 0) - dt * 0.5); th.g.position.y = -0.12 - (th.sink || 0) * 0.5 + Math.sin(TIME.value * 1.3 + th.x) * 0.015; }
    }
    if (lane.coins.size) for (const [, co] of lane.coins) { co.rotation.y += dt * 2.4; co.position.y = 0.45 + Math.sin(TIME.value * 3 + co.position.x) * 0.06; }
    if (lane.ring) {
      lane.flash = Math.max(0, (lane.flash || 0) - dt * 0.8); lane.ring.material.emissiveIntensity = 0.4 + lane.flash * 2;
      if (lane.passed && lane.ring.visible) {               // collected: the ring lifts, opens and fades so it never blocks the view
        lane.up = (lane.up || 0) + dt * 1.3; const u = Math.min(1, lane.up);
        for (const m of [lane.ring, lane.halo]) { m.material.transparent = true; m.material.opacity = 1 - u; m.position.y = u * u * 3; m.scale.setScalar(1 + u * 0.35); }
        if (u >= 1) { lane.ring.visible = false; lane.halo.visible = false; }
      }
    }
  }

  // the cub
  const wzLand = -S.row;
  if (playing || S.mode === "end") {
    if (S.inv > 0) S.inv -= dt;
    if (S.down > 0) {
      S.down -= dt;
      const k = 1 - S.down / 0.85;
      if (S.downKind === "splash" || S.downKind === "swept") { cub.g.position.y = -k * 0.8; cub.body.rotation.z = k * 0.6; }
      else { cub.body.rotation.z = k * Math.PI * 2; cub.g.position.y = Math.sin(k * Math.PI) * 0.6; cub.body.scale.set(1, 1 - Math.sin(k * Math.PI) * 0.2, 1); }
      if (S.down <= 0) { cub.body.scale.set(1, 1, 1); if (S.endWhy === "hearts") { finish("hearts"); cub.g.visible = false; } else respawn(); }
    } else if (playing) {
      if (S.hop) {
        const h = S.hop; h.t += dt;
        const p = Math.min(1, h.t / h.dur);
        S.dispX = lerp(h.fx, h.tx, p); S.dispZ = -lerp(h.fr, h.tr, p);
        cub.g.position.y = Math.sin(Math.PI * p) * 0.45;
        const sq = 1 + Math.sin(Math.PI * p) * 0.12; cub.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        cub.legs.forEach((l, i) => (l.rotation.x = (i < 2 ? -1 : 1) * Math.sin(Math.PI * p) * 0.7));
        if (p >= 1) { cub.body.scale.set(1, 1, 1); cub.g.position.y = 0; land(); }
      } else {
        if (S.ride) {
          const lane = lanes.get(S.row);
          S.x += lane.speed * lane.dir * dt;
          if (S.ride.under) { hit("splash"); }
          else if (Math.abs(S.x) > HALF + 0.75) { hit("swept"); }
          cub.g.position.y = S.ride.g.position.y + 0.14;
        }
        if (!S.ride) { S.idle += dt; if (S.idle > FLOW && S.streak) S.streak = 0; }
        const idle = Math.sin(TIME.value * Math.PI * 2 / 1.6);
        cub.body.scale.set(1, 1 + idle * 0.015, 1);
      }
      // collisions
      const row = curRow(), lane = lanes.get(row);
      if (lane && S.inv <= 0 && S.down <= 0 && (lane.type === "herd" || lane.type === "ele")) {
        const x = S.hop ? S.dispX : S.x;
        for (const th of lane.things) if (Math.abs(x - th.x) < th.w / 2 + 0.24) { hit("trample"); break; }
      }
      if (S.bumpT > 0) S.bumpT -= dt;
    }
  } else if (S.mode === "fin") {
    finCub(dt);
  } else {
    // title: the cub breathes
    cub.body.scale.set(1, 1 + Math.sin(TIME.value * Math.PI * 2 / 1.6) * 0.02, 1);
  }
  if (S.fin && S.mode === "end") finCub(dt);
  const cx = S.fin ? cub.g.position.x : S.hop ? S.dispX : S.x, cz = S.fin ? cub.g.position.z : S.hop ? S.dispZ : wzLand;
  if (!S.fin) {
  cub.g.position.x = cx + (S.bumpT > 0 ? Math.sin(S.bumpT * 60) * 0.05 : 0); cub.g.position.z = cz;
  cub.g.rotation.y = lerpAngle(cub.g.rotation.y, S.face, Math.min(1, dt * 18));
  cub.tail.rotation.y = Math.sin(TIME.value * 3) * 0.4;
  if (!S.fin && (S.mode !== "end" || S.endWhy !== "hearts")) cub.g.visible = S.inv > 0 ? Math.floor(S.inv * 12) % 2 === 0 : true;
  const onWater = lanes.get(S.row)?.type === "river";
  shadowBlob.position.set(cx, onWater ? -0.1 : 0.01, cz); shadowBlob.scale.setScalar(1 - Math.max(0, cub.g.position.y) * 0.8);
  shadowBlob.visible = !onWater && S.down <= 0;
  }

  // trees + big animals between the camera and the cub fade
  for (let r = S.row - 5; r <= S.row + 1; r++) { const l = lanes.get(r); if (l && (l.type === "herd" || l.type === "ele")) setGhost(l, r < S.row && r >= S.row - (l.type === "ele" ? 4 : 2) && S.mode !== "title"); }
  for (let r = S.row - 4; r <= S.row; r++) {
    const l = lanes.get(r); if (!l || !l.trees.length) continue;
    for (const t of l.trees) {
      const want = r < S.row && r >= S.row - 3 && Math.abs(t.position.x - cx) < 1.4 ? 0.28 : 1;
      for (const m of t.userData.mats) { m.transparent = true; m.opacity = lerp(m.opacity, want, Math.min(1, dt * 10)); m.depthWrite = m.opacity > 0.95; }
    }
  }

  // sun + light, setting over the run
  const k = S.mode === "title" ? 0.05 : clamp(S.t / RUN, 0, 1);
  const elev = lerp(2.6, -3.6, k) * Math.PI / 180;
  if (!S.fin) skyU.uSun.value.set(0, Math.sin(elev), -Math.cos(elev));
  skyU.uDusk.value = k;
  skyU.uHor.value.setHex(0xf0a25a).lerp(new THREE.Color(0xc0562e), k);
  skyU.uMid.value.setHex(0xd2602c).lerp(new THREE.Color(0x8a2e2a), k);
  skyU.uTop.value.setHex(0x3a1626).lerp(new THREE.Color(0x1a0a1e), k);
  scene.fog.color.copy(skyU.uHor.value);
  sun.color.copy(SUN_COL_A).lerp(SUN_COL_B, k); sun.intensity = lerp(2.7, 1.5, k);
  hemi.intensity = lerp(1.35, 0.85, k); fill.intensity = lerp(0.95, 0.6, k);
  RIM.value.setHex(0xffb44a).lerp(new THREE.Color(0xff7a3a), k);

  // camera
  if (S.fin) finCamera(dt); else {
  S.camZ = lerp(S.camZ, cz + (S.mode === "title" ? CP.title : 0), Math.min(1, dt * (S.mode === "title" ? 8 : 4.5)));
  S.camX = lerp(S.camX, cx * CP.xk, Math.min(1, dt * 4));
  const sway = S.mode === "title" ? Math.sin(TIME.value * 0.25) * 0.8 : 0;
  let shx = 0, shy = 0; if (S.shake > 0) { S.shake -= dt; shx = rand(-1, 1) * S.shake * 0.4; shy = rand(-1, 1) * S.shake * 0.3; }
  const endLift = S.mode === "end" ? Math.min(1, S.endT += dt * 0.35) : 0;
  camera.position.set(S.camX + sway + shx, CP.up + shy + endLift * 1.5, S.camZ + CP.back);
  camera.lookAt(S.camX + sway * 0.6, 0.3 + endLift * 2.2, S.camZ - CP.look);
  sky.position.copy(camera.position);
  bdNear.position.set(camera.position.x * 0.85, 11.9, camera.position.z - 95);
  bdFar.position.set(camera.position.x * 0.92, 13.3, camera.position.z - 140);
  baseGround.position.set(camera.position.x, -0.45, camera.position.z - 200);
  sun.target.position.set(S.camX, 0, S.camZ - 4);
  sun.position.set(S.camX + lerp(8, 10, k), lerp(4.6, 2.8, k), S.camZ - 16);
  fill.target.position.copy(sun.target.position); fill.position.set(S.camX - 4, 6, S.camZ + 10);
  }

  ensureLanes(Math.max(S.row, S.maxRow));
  updParticles(dt); updRings(dt); updMotes(dt, S.camX, S.camZ);
  if (playing) hud(dt);
  renderer.render(scene, camera);
}
function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
requestAnimationFrame(frame);
window.__leap = { S, input, start, lanes, renderer, audio, scene, camera };
