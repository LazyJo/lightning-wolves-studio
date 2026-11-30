import { useEffect, useRef } from "react";

// The Lightning Wolves logo as a swarm: the logo picture is read pixel by pixel, every lit spot becomes a particle in its
// own colour (the gold wolf, the white lettering). They fly in from a cloud of stars and lock into the logo, part round a
// finger or the mouse, and come apart into stars again as you scroll on. three.js is loaded only here, after the page is up.

const LOGO = "/LightningWolvesLogoTransparentBG.png";

const VERT = /* glsl */ `
uniform float uForm, uScatter, uTime, uSize, uCalm;
uniform vec2 uMouse;
attribute vec3 aStart;
attribute vec3 aColor;
attribute float aSeed;
varying vec3 vColor;
varying float vFade;
void main(){
  // each particle arrives a little after the one before it, so the logo draws itself in
  float f = smoothstep(0.0, 1.0, clamp((uForm - aSeed * 0.45) / 0.55, 0.0, 1.0));
  vec3 p = mix(aStart, position, f);
  // alive while it holds: a tiny shimmer
  p.xy += vec2(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 31.0)) * 1.1 * (1.0 - uCalm) * f;
  // the finger / mouse pushes them aside; they flow back when it leaves
  vec2 d = p.xy - uMouse; float r = length(d);
  p.xy += (d / max(r, 0.001)) * smoothstep(90.0, 0.0, r) * 38.0 * f;
  // scrolling on: back out into the stars
  p += (aStart - position) * uScatter * 1.15;
  vFade = 1.0 - uScatter * 0.85;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.65 + aSeed * 0.7) * mix(1.6, 1.0, f);
}`;
const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vFade;
void main(){
  vec2 c = gl_PointCoord - 0.5; float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor * (0.55 + a * 0.9), a * vFade);
}`;

export default function ParticleLogo() {
  const host = useRef<HTMLDivElement>(null), section = useRef<HTMLElement>(null);
  useEffect(() => {
    let dead = false, raf = 0, cleanup = () => {};
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      const THREE = await import("three");
      const img = new Image(); img.src = LOGO; await img.decode().catch(() => {});
      if (dead || !host.current || !img.naturalWidth) return;
      const el = host.current, W = () => el.clientWidth, H = () => el.clientHeight;
      const ren = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
      ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); ren.setSize(W(), H()); el.appendChild(ren.domElement);
      const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-W() / 2, W() / 2, H() / 2, -H() / 2, -1000, 1000);

      // read the logo: its lit pixels become the targets (only the part that has the logo in it)
      const small = innerWidth < 700, sw = small ? 230 : 330, bb = { x: 72, y: 277, w: 880, h: 446 };
      const sh = Math.round(sw * bb.h / bb.w), cv = document.createElement("canvas"); cv.width = sw; cv.height = sh;
      const x = cv.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, bb.x, bb.y, bb.w, bb.h, 0, 0, sw, sh);
      const px = x.getImageData(0, 0, sw, sh).data, pts: number[] = [], cols: number[] = [];
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const k = (j * sw + i) * 4; if (px[k + 3] < 140) continue;
        if (Math.random() > (small ? 0.62 : 0.55)) continue;
        pts.push(i, j); cols.push(px[k] / 255, px[k + 1] / 255, px[k + 2] / 255); }
      const n = pts.length / 2, pos = new Float32Array(n * 3), start = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = new Float32Array(n);
      let scale = 1;
      const layout = () => {
        scale = Math.min(W() * 0.86, 760) / sw;
        const R = Math.max(W(), H()) * 0.75;
        for (let p = 0; p < n; p++) {
          pos[p * 3] = (pts[p * 2] - sw / 2 + (Math.random() - 0.5) * 0.6) * scale; pos[p * 3 + 1] = -(pts[p * 2 + 1] - sh / 2 + (Math.random() - 0.5) * 0.6) * scale; pos[p * 3 + 2] = 0;
          const a = Math.random() * Math.PI * 2, rr = R * (0.35 + Math.sqrt(Math.random()) * 0.9);
          start[p * 3] = Math.cos(a) * rr; start[p * 3 + 1] = Math.sin(a) * rr * 0.8; start[p * 3 + 2] = (Math.random() - 0.5) * 200;
        }
      };
      layout();
      for (let p = 0; p < n; p++) { col.set(cols.slice(p * 3, p * 3 + 3), p * 3); seed[p] = Math.random(); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
      g.setAttribute("aColor", new THREE.BufferAttribute(col, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      const u = { uForm: { value: calm ? 1 : 0 }, uScatter: { value: 0 }, uTime: { value: 0 }, uSize: { value: (small ? 2.6 : 3.2) * Math.min(2, devicePixelRatio || 1) },
        uCalm: { value: calm ? 1 : 0 }, uMouse: { value: new THREE.Vector2(9999, 9999) } };
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      scene.add(new THREE.Points(g, m));

      // the pointer, in the scene's own units (the centre is 0,0)
      const mouse = new THREE.Vector2(9999, 9999), target = new THREE.Vector2(9999, 9999);
      const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); target.set(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)); };
      const leave = () => target.set(9999, 9999);
      el.addEventListener("pointermove", move); el.addEventListener("pointerdown", move); el.addEventListener("pointerleave", leave); el.addEventListener("pointerup", leave);
      const resize = () => { ren.setSize(W(), H()); cam.left = -W() / 2; cam.right = W() / 2; cam.top = H() / 2; cam.bottom = -H() / 2; cam.updateProjectionMatrix(); layout(); g.attributes.position.needsUpdate = true; g.attributes.aStart.needsUpdate = true; };
      addEventListener("resize", resize);
      // only draw while it's on screen
      let seen = true; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); if (section.current) io.observe(section.current);
      const t0 = performance.now();
      const tick = () => {
        raf = requestAnimationFrame(tick); if (!seen) return;
        const t = (performance.now() - t0) / 1000;
        if (!calm) u.uForm.value = Math.min(1, t / 2.6);
        u.uTime.value = t;
        const s = section.current; if (s){ const r = s.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight); u.uScatter.value = Math.min(1, Math.max(0, -r.top / span)); }
        mouse.lerp(target, target.x > 9000 || mouse.x > 9000 ? 1 : 0.18); u.uMouse.value.copy(mouse);
        ren.render(scene, cam);
      };
      tick();
      cleanup = () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("resize", resize); el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", move);
        el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerup", leave); g.dispose(); m.dispose(); ren.dispose(); ren.domElement.remove(); };
    })();
    return () => { dead = true; cleanup(); };
  }, []);
  return (
    <section ref={section} className="mr-swarm" aria-label="Lightning Wolves">
      <div className="mr-swarm-stage">
        <div ref={host} className="mr-swarm-canvas" />
        <p className="mr-swarm-cap">Lightning Wolves <i>·</i> Merch</p>
        <a className="mr-swarm-down" href="#mr-h1" aria-label="Scroll to the shop"><span />Scroll</a>
      </div>
    </section>
  );
}
