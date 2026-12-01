// Lazy Jo's world intro (Jo 2026-12-01: "a similar world but better", not his old film): a live 3D night city in full colour
// (Jo: "use all colors like normal"). The camera drops out of a deep blue night sky into an avenue of towers (thousands of
// warm and cool windows, neon edges in the pack's colours, rain), billboards carry his covers in their own colours, neon
// screens carry words from the hook, the saucer crosses overhead, and at the end the camera tilts up to it hovering with its
// gold beam. On the "LAZY JO" title a gold wash runs over every billboard. It's driven by the intro's clock (`frame(t)`), so
// it stays on the song's bars and kicks.
import * as THREE from "three";

export interface CityOptions {
  covers: string[];
  /** words for the big screens (the first one is the gold one) */
  words: string[];
  /** seconds: the intro's length, and the song's bars (the titles' moments) */
  dur: number;
  bars: number[];
  calm: boolean;
}
export interface City { frame(t: number): void; pulse(k: number): void; resize(): void; destroy(): void }

const GOLD = new THREE.Color("#f5c518"), FOG = new THREE.Color("#0b1024");
// neon: gold, pink, cyan, purple, orange, green (the pack's colours)
const NEON = ["#f5c518", "#ff3dbb", "#22d3ee", "#9b6dff", "#ff9500", "#69f0ae"];
const SPEED = 15; // avenue units per second

const BUILDING_VERT = /* glsl */ `
attribute float aSeed;
varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vDepth;
void main(){
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz; vSeed = aSeed;
  vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vec4 mv = viewMatrix * w; vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const BUILDING_FRAG = /* glsl */ `
uniform vec3 uFog; uniform float uFogD; uniform float uFlash;
varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vDepth;
// small-number hash (the big sin() hash speckles on some GPUs far from the origin)
float h(vec2 p){ p = mod(p, 241.0); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec3 n = abs(vN);
  vec3 col = vec3(0.02, 0.024, 0.045);
  if (n.y < 0.5 && vW.y > 4.0) {
    vec2 uv = n.x > 0.5 ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y);
    vec2 cell = vec2(2.3, 3.1), g = uv / cell, id = floor(g), f = fract(g);
    float win = step(0.2, f.x) * step(f.x, 0.8) * step(0.26, f.y) * step(f.y, 0.78);
    float r = h(id + floor(vSeed) * 7.0);
    float lit = step(0.56, r);
    float tone = h(id.yx + floor(vSeed) * 3.0 + 11.0);
    // most windows warm (lamps), some cool (screens), a few coloured
    vec3 wc = tone < 0.55 ? vec3(1.0, 0.82, 0.55) : tone < 0.86 ? vec3(0.72, 0.84, 1.0) : tone < 0.92 ? vec3(1.0, 0.45, 0.8) : tone < 0.96 ? vec3(0.45, 0.95, 1.0) : vec3(1.0, 0.8, 0.2);
    wc *= 0.35 + 0.65 * h(id + 3.1);
    vec3 near = win * lit * wc * (1.0 + uFlash * 0.9 * step(0.8, h(id + 9.0)));
    // far away a window is smaller than a pixel: draw the facade's average glow there instead of flickering noise
    float px = max(length(fwidth(g)), 0.0001), far = smoothstep(0.18, 0.55, px);
    vec3 avg = vec3(0.9, 0.82, 0.7) * 0.44 * 0.31 * (0.85 + 0.3 * fract(vSeed));
    col += mix(near, avg, far);
  }
  float fog = 1.0 - exp(-uFogD * uFogD * vDepth * vDepth);
  gl_FragColor = vec4(mix(col, uFog, clamp(fog, 0.0, 1.0)), 1.0);
}`;
const RAIN_VERT = /* glsl */ `
uniform float uTime; uniform vec3 uCam;
attribute float aEnd;
varying float vA;
void main(){
  vec3 p = position;
  p.y = mod(p.y - uTime * 38.0, 60.0);
  p.y -= aEnd * 1.6; p.x -= aEnd * 0.25;
  vec3 w = uCam + vec3(p.x - 40.0, p.y - 30.0, p.z - 40.0);
  vA = 0.16 + aEnd * 0.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const RAIN_FRAG = /* glsl */ `varying float vA; void main(){ gl_FragColor = vec4(0.75, 0.8, 0.9, vA); }`;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function canvasTex(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// a cover as a billboard, in its own colours, in a dark bezel with a thin light edge
async function coverTexture(url: string): Promise<THREE.Texture | null> {
  const img = new Image(); img.src = url;
  try { await img.decode(); } catch { return null; }
  const S = 384, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#101218"; x.fillRect(0, 0, S, S);
  x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 3; x.strokeRect(4, 4, S - 8, S - 8);
  const m = 12; x.drawImage(img, m, m, S - m * 2, S - m * 2);
  // its average colour, for the glow it throws on the wet street
  const d = x.getImageData(m, m, S - m * 2, S - m * 2).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  const t = canvasTex(c); t.userData.avg = new THREE.Color(r / n / 255, g / n / 255, b / n / 255);
  return t;
}
// a big screen with one word or line
function wordTexture(word: string, colour: string) {
  const W = 1024, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = "#07070a"; x.fillRect(0, 0, W, H);
  x.strokeStyle = colour; x.lineWidth = 6; x.strokeRect(10, 10, W - 20, H - 20);
  let fs = 150; x.font = `700 ${fs}px Syncopate, Impact, sans-serif`;
  while (x.measureText(word).width > W - 110 && fs > 40) { fs -= 6; x.font = `700 ${fs}px Syncopate, Impact, sans-serif`; }
  x.textAlign = "center"; x.textBaseline = "middle";
  x.shadowColor = colour; x.shadowBlur = 34;
  x.fillStyle = colour; x.fillText(word, W / 2, H / 2 + 6);
  x.shadowBlur = 0; x.globalAlpha = 0.55; x.fillStyle = "#fff"; x.fillText(word, W / 2, H / 2 + 6);
  return canvasTex(c);
}
function glowTexture(rgb: string) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.35, `rgba(${rgb},.35)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return canvasTex(c);
}
function fadeTexture() { // bright at the top, gone at the bottom (beam, reflections)
  const c = document.createElement("canvas"); c.width = 4; c.height = 128; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

export async function createCity(canvas: HTMLCanvasElement, o: CityOptions): Promise<City> {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const ren = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  ren.setPixelRatio(Math.min(small ? 1.5 : 1.75, devicePixelRatio || 1));
  ren.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, 0.0085);
  const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 900);
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => { disposables.push(x); return x; };

  const travel = (o.dur + 2) * SPEED, zEnd = 10 - travel - 320;

  // the street: dark asphalt, a dashed white centre line, gold kerbs
  const road = new THREE.Mesh(keep(new THREE.PlaneGeometry(60, travel + 500)), keep(new THREE.MeshBasicMaterial({ color: 0x0b0c11 })));
  road.rotation.x = -Math.PI / 2; road.position.z = 60 - (travel + 500) / 2; scene.add(road);
  const dashGeo = keep(new THREE.PlaneGeometry(0.35, 4)), dashMat = keep(new THREE.MeshBasicMaterial({ color: 0x9a9aa4 }));
  const nD = Math.ceil((travel + 400) / 12), dashes = new THREE.InstancedMesh(dashGeo, dashMat, nD), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), V = new THREE.Vector3(), One = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < nD; i++) { M.compose(V.set(0, 0.02, 40 - i * 12), Q, One); dashes.setMatrixAt(i, M); }
  scene.add(dashes);
  for (const sx of [-1, 1]) { const k = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.3, travel + 500)), keep(new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.55 }))); k.rotation.x = -Math.PI / 2; k.position.set(sx * 12.2, 0.03, road.position.z); scene.add(k); }

  // the towers: two rows each side; windows are drawn by the shader from the world position (one draw call)
  const towers: { x: number; z: number; w: number; d: number; h: number; side: number; front: boolean }[] = [];
  for (const side of [-1, 1]) {
    for (const row of [0, 1]) {
      let z = 70;
      while (z > zEnd) {
        const w = rnd(10, 24), d = row ? rnd(16, 34) : rnd(10, 22), h = row ? rnd(70, 230) : rnd(22, 130);
        const inner = row ? 14 + 26 + rnd(0, 8) : 14;
        towers.push({ x: side * (inner + d / 2), z: z - w / 2, w, d, h, side, front: !row });
        z -= w + (row ? rnd(2, 10) : rnd(1.5, 6));
      }
    }
  }
  const bMat = keep(new THREE.ShaderMaterial({ vertexShader: BUILDING_VERT, fragmentShader: BUILDING_FRAG,
    uniforms: { uFog: { value: FOG }, uFogD: { value: 0.0085 }, uFlash: { value: 0 } } }));
  const bGeo = keep(new THREE.BoxGeometry(1, 1, 1)); bGeo.translate(0, 0.5, 0);
  const seeds = new Float32Array(towers.length).map(() => Math.random() * 100);
  bGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
  const blocks = new THREE.InstancedMesh(bGeo, bMat, towers.length);
  towers.forEach((t, i) => { M.compose(V.set(t.x, 0, t.z), new THREE.Quaternion(), new THREE.Vector3(t.d, t.h, t.w)); blocks.setMatrixAt(i, M); });
  scene.add(blocks);

  // gold edges on some front towers (the corner facing the street, and the roof line)
  const edgeMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), edgeGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  const edged = towers.filter((t) => t.front && Math.random() < 0.42);
  const edges = new THREE.InstancedMesh(edgeGeo, edgeMat, edged.length * 2);
  edged.forEach((t, i) => {
    const fx = t.x - t.side * t.d / 2 + t.side * 0.15, corner = t.z + t.w / 2 - 0.15;
    M.compose(V.set(fx, t.h / 2, corner), new THREE.Quaternion(), new THREE.Vector3(0.3, t.h, 0.3)); edges.setMatrixAt(i * 2, M);
    M.compose(V.set(fx, t.h - 0.15, t.z), new THREE.Quaternion(), new THREE.Vector3(0.3, 0.3, t.w)); edges.setMatrixAt(i * 2 + 1, M);
    const nc = new THREE.Color(NEON[(Math.random() * NEON.length) | 0]); edges.setColorAt(i * 2, nc); edges.setColorAt(i * 2 + 1, nc);
  });
  scene.add(edges);

  // billboards: covers (B&W, gold frame) and big word screens, on the street faces of the front towers,
  // each with a soft reflection streak on the wet street under it
  const [covers, fade] = [await Promise.all(o.covers.map(coverTexture)), keep(fadeTexture())];
  const coverTex = covers.filter(Boolean) as THREE.Texture[]; coverTex.forEach(keep);
  const wordTex = o.words.map((w, i) => { const t = keep(wordTexture(w, NEON[i % NEON.length])); t.userData.avg = new THREE.Color(NEON[i % NEON.length]); return t; });
  const boards: { mat: THREE.MeshBasicMaterial; word: boolean; gold: boolean }[] = [];
  const front = towers.filter((t) => t.front && t.h > 34 && t.w > 13 && t.z < 30);
  let ci = 0, wi = 0;
  front.forEach((t, i) => {
    if (i % 2 && Math.random() < 0.5) return;
    const word = i % 5 === 2 && wordTex.length > 0, tex = word ? wordTex[wi++ % wordTex.length] : coverTex[ci++ % Math.max(1, coverTex.length)];
    if (!tex) return;
    const wdt = word ? Math.min(t.w - 1.5, 20) : Math.min(t.w - 2, 12), hgt = word ? wdt / 4 : wdt;
    const mat = keep(new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff }));
    const b = new THREE.Mesh(keep(new THREE.PlaneGeometry(wdt, hgt)), mat);
    const y = word ? rnd(16, Math.min(t.h - 6, 46)) : rnd(12, Math.min(t.h - hgt / 2 - 3, 40));
    b.position.set(t.x - t.side * (t.d / 2 + 0.15), y, t.z); b.rotation.y = t.side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(b);
    boards.push({ mat, word, gold: word && tex === wordTex[0] });
    const glowCol = (tex.userData.avg as THREE.Color | undefined)?.clone().multiplyScalar(1.6) ?? new THREE.Color(0xbfc3cc);
    const refl = new THREE.Mesh(keep(new THREE.PlaneGeometry(wdt * 0.9, 16)), keep(new THREE.MeshBasicMaterial({ color: glowCol,
      alphaMap: fade, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })));
    refl.rotation.set(-Math.PI / 2, 0, t.side < 0 ? Math.PI / 2 : -Math.PI / 2); refl.position.set(b.position.x + t.side * -8.2, 0.05, t.z); scene.add(refl);
  });

  // rain, wrapped round the camera
  const nR = small ? 900 : 1600, rp = new Float32Array(nR * 6), re = new Float32Array(nR * 2);
  for (let i = 0; i < nR; i++) { const x = rnd(0, 80), y = rnd(0, 60), z = rnd(0, 80); rp.set([x, y, z, x, y, z], i * 6); re.set([0, 1], i * 2); }
  const rGeo = keep(new THREE.BufferGeometry()); rGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3)); rGeo.setAttribute("aEnd", new THREE.BufferAttribute(re, 1));
  const rMat = keep(new THREE.ShaderMaterial({ vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() } } }));
  const rain = new THREE.LineSegments(rGeo, rMat); rain.frustumCulled = false; scene.add(rain);

  // the saucer: a flat disc, a glass dome, a ring of gold lights, a glow under it and its beam
  const ufo = new THREE.Group();
  const disc = new THREE.Mesh(keep(new THREE.SphereGeometry(6, 40, 16)), keep(new THREE.MeshBasicMaterial({ color: 0x2c2f38, fog: false }))); disc.scale.set(1, 0.26, 1); ufo.add(disc);
  const rim = new THREE.Mesh(keep(new THREE.TorusGeometry(5.9, 0.28, 8, 48)), keep(new THREE.MeshBasicMaterial({ color: 0x6b7080, fog: false }))); rim.rotation.x = Math.PI / 2; ufo.add(rim);
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(2.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ color: 0xaab3c8, transparent: true, opacity: 0.55, fog: false }))); dome.position.y = 1.1; ufo.add(dome);
  const lightMat = keep(new THREE.MeshBasicMaterial({ color: GOLD, fog: false })), lightGeo = keep(new THREE.SphereGeometry(0.34, 8, 6));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, l = new THREE.Mesh(lightGeo, lightMat); l.position.set(Math.cos(a) * 5.5, -0.35, Math.sin(a) * 5.5); ufo.add(l); }
  const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: keep(glowTexture("245,197,24")), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: false })));
  glow.scale.set(30, 30, 1); glow.position.y = -1.5; ufo.add(glow);
  const beamMat = keep(new THREE.MeshBasicMaterial({ color: GOLD, alphaMap: fade, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  const beam = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.6, 15, 70, 40, 1, true)), beamMat); beam.position.y = -36; ufo.add(beam);
  scene.add(ufo);

  // the camera's path through the song: down out of the sky by the first bar, then along the avenue, and in the last
  // four seconds it slows and tilts up to the saucer above the street
  const b1 = o.bars[1] ?? 3.7, fin = Math.max(b1 + 2, o.dur - 4), b3 = o.bars[3] ?? 9.9;
  const zAt = (t: number) => 10 - Math.max(0, Math.min(t, fin) - b1) * SPEED - (t > fin ? (t - fin) * SPEED * (1 - 0.5 * ease((t - fin) / 4)) : 0);
  const look = new THREE.Vector3();
  let fovKick = 0, flash = 0, last = -1;

  const resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 60; cam.updateProjectionMatrix();
  };
  resize();

  return {
    pulse(k) { if (!o.calm) { fovKick = Math.max(fovKick, k); flash = Math.max(flash, k); } },
    frame(t) {
      const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      // camera
      const kD = ease(t / b1), kF = ease((t - fin) / 4), z = zAt(t);
      const x = t > b1 ? Math.sin(t * 0.35) * 2.2 : 0, y = lerp(150, 9 + Math.sin(t * 0.6) * 1.1, kD) + kF * 6;
      cam.position.set(x, y, lerp(70, z, Math.min(1, kD * 1.0 + (t > b1 ? 1 : 0))));
      const pitch = lerp(-1.35, -0.05, kD) + kF * 0.62, yaw = t > b1 ? Math.sin(t * 0.21) * 0.06 : 0;
      look.set(cam.position.x + Math.sin(yaw) * Math.cos(pitch), cam.position.y + Math.sin(pitch), cam.position.z - Math.cos(yaw) * Math.cos(pitch));
      cam.lookAt(look); cam.rotation.z += t > b1 ? Math.sin(t * 0.5) * 0.012 : 0;
      fovKick *= Math.pow(0.004, dt); flash *= Math.pow(0.01, dt);
      const baseFov = (canvas.clientWidth || 1) < (canvas.clientHeight || 1) ? 74 : 60;
      cam.fov = baseFov - fovKick * 4; cam.updateProjectionMatrix();
      bMat.uniforms.uFlash.value = flash;
      // the gold moment: on the name every billboard turns gold, then cools back to black and white
      const g = t > b3 - 0.05 ? Math.exp(-(t - b3) * 1.4) : 0;
      for (const b of boards) { if (b.gold) continue; b.mat.color.setRGB(1, lerp(1, 0.84, g), lerp(1, 0.35, g)); }
      // the saucer: crosses high over the street after the name, then waits above the end of the avenue with its beam on
      const cross = o.bars[4] ?? b3 + 3.1, c0 = cross - 0.5, c1 = cross + 4.5;
      if (t < fin - 1.5 && t > c0 && t < c1) {
        const k = (t - c0) / (c1 - c0);
        ufo.position.set(lerp(-150, 150, k), 62 + Math.sin(k * Math.PI) * 10, zAt(t) - 150 + k * 30); ufo.rotation.set(0.1, t * 0.8, -0.18); ufo.visible = true; beamMat.opacity = 0;
      } else if (t >= fin - 1.5) {
        const k = ease((t - (fin - 1.5)) / 3), ez = zAt(o.dur) - 70;
        ufo.position.set(0, lerp(120, 62, k), ez); ufo.rotation.set(0, t * 0.9, 0); ufo.visible = true; beamMat.opacity = 0.38 * k;
      } else ufo.visible = false;
      glow.material.opacity = 0.6 + Math.sin(t * 6) * 0.15;
      rMat.uniforms.uTime.value = t; rMat.uniforms.uCam.value.copy(cam.position);
      ren.render(scene, cam);
    },
    resize,
    destroy() { disposables.forEach((d) => d.dispose()); dashes.dispose(); blocks.dispose(); edges.dispose(); ren.dispose(); },
  };
}
