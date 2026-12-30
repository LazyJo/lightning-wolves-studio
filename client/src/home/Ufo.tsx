import { useEffect, useRef } from "react";

/* The pixel UFO in Lazy Jo's top bar (Jo 2026-12-30: "a cool cute animation of an UFO shooting aliens just like
   Oublie-moi but in pixel style, ending up into the Play JAVEDA button"). Jo's blue saucer from the Oublie-moi level
   (cyan dome, yellow lights round the rim) as 8-bit sprites: it flies in from the left, zaps the little aliens hopping
   along the bar, then dives into the Play JAVEDA button, which flashes. Plays when the page opens, then again 10 s after each landing (Jo: "every 10 seconds").
   Off with reduced motion. The canvas never takes clicks. */

const PX = 3; // one sprite pixel = 3 css px
const SAUCER = [
  "....cccc....",
  "...cCCwCc...",
  "..cCCCCCCc..",
  ".bbbbbbbbbb.",
  "bybbybbybbyb",
  ".dbbbbbbbbd.",
  "...dd..dd...",
];
const ALIEN = [
  ["...a..a...", "....aa....", "..aaaaaa..", ".aawkaawk.", ".aaaaaaaa.", "..a.aa.a..", ".a......a."],
  ["..a....a..", "....aa....", "..aaaaaa..", ".aakwaakw.", ".aaaaaaaa.", "..a.aa.a..", "..a....a.."],
];
const COL: Record<string, string> = { c: "#5fd8ff", C: "#a8efff", w: "#ffffff", b: "#2a8fd0", d: "#1a5a8a", y: "#ffd60a", k: "#111111" };
const ALIEN_COL = ["#7cff6b", "#c77dff", "#ff9f43", "#ff5ab0"];

function draw(g: CanvasRenderingContext2D, rows: string[], x: number, y: number, tint?: string) {
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    const ch = rows[r][c]; if (ch === ".") continue;
    g.fillStyle = ch === "a" ? tint! : COL[ch];
    g.fillRect(Math.round(x) + c * PX, Math.round(y) + r * PX, PX, PX);
  }
}

interface Alien { x: number; y: number; col: string; dead: number; hop: number }
interface Bolt { x: number; y: number }
interface Bit { x: number; y: number; vx: number; vy: number; col: string; life: number }

export function PixelUfo({ target, onLand }: { target: React.RefObject<HTMLElement | null>; onLand: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const land = useRef(onLand); land.current = onLand;
  useEffect(() => {
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = cv.current; if (!c) return;
    const g = c.getContext("2d"); if (!g) return;
    let W = 0, H = 0, raf = 0, t0 = 0, wait = 0, hidden = false;
    let ufo = { x: 0, y: 0, s: 1 }, aliens: Alien[] = [], bolts: Bolt[] = [], bits: Bit[] = [], landed = false, lastShot = 0;
    const size = () => {
      const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; c.width = Math.round(W * d); c.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingEnabled = false;
    };
    const goal = () => {
      const t = target.current?.getBoundingClientRect(), me = c.getBoundingClientRect();
      return t ? { x: t.left - me.left + t.width / 2, y: t.top - me.top + t.height / 2 } : { x: W - 60, y: H / 2 };
    };
    const start = (now: number) => {
      t0 = now; landed = false; bolts = []; bits = [];
      ufo = { x: -50, y: H / 2 - 14, s: 1 };
      const end = goal().x - 90, n = W < 520 ? 2 : 4;
      aliens = Array.from({ length: n }, (_, i) => ({ x: 150 + ((end - 150) * (i + 0.5)) / n, y: H / 2 - 8 + (i % 2 ? 6 : -4), col: ALIEN_COL[i % 4], dead: 0, hop: i * 0.7 }));
    };
    const pop = (a: Alien) => { a.dead = 1; for (let i = 0; i < 10; i++) { const ang = (i / 10) * Math.PI * 2; bits.push({ x: a.x + 15, y: a.y + 10, vx: Math.cos(ang) * (1.2 + Math.random()), vy: Math.sin(ang) * (1.2 + Math.random()) - 0.5, col: i % 3 ? a.col : "#ffd60a", life: 1 }); } };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (hidden) return;
      g.clearRect(0, 0, W, H);
      if (wait) { if (now < wait) return; wait = 0; start(now); }
      const t = (now - t0) / 1000, G = goal();
      // the flight: cruise along the bar (~4.5 s), then dive into the button (0.7 s)
      const cruiseEnd = G.x - 70;
      if (ufo.x < cruiseEnd) { ufo.x += Math.max(1.6, (cruiseEnd + 50) / 260); ufo.y = H / 2 - 14 + Math.sin(t * 5) * 3; }
      else if (!landed) {
        ufo.x += (G.x - 18 - ufo.x) * 0.16; ufo.y += (G.y - 10 - ufo.y) * 0.16; ufo.s = Math.max(0, ufo.s - 0.045);
        if (ufo.s <= 0.05) { landed = true; land.current(); wait = now + 10000; for (let i = 0; i < 14; i++) { const ang = (i / 14) * Math.PI * 2; bits.push({ x: G.x, y: G.y, vx: Math.cos(ang) * 2.2, vy: Math.sin(ang) * 1.4, col: i % 2 ? "#ffd60a" : "#5fd8ff", life: 1 }); } }
      }
      // shoot the next alien in range
      const next = aliens.find((a) => !a.dead && a.x > ufo.x + 30);
      if (next && next.x - ufo.x < 170 && now - lastShot > 380 && !landed && ufo.s > 0.9) { lastShot = now; bolts.push({ x: ufo.x + 36, y: ufo.y + 12 }); }
      for (const b of bolts) { b.x += 7; const hit = aliens.find((a) => !a.dead && b.x > a.x && b.x < a.x + 30 && Math.abs(b.y - (a.y + 10)) < 16); if (hit) { pop(hit); b.x = 1e9; } }
      bolts = bolts.filter((b) => b.x < W);
      for (const b of bolts) { g.fillStyle = "#ffd60a"; g.fillRect(Math.round(b.x), Math.round(b.y), PX * 3, PX); g.fillStyle = "#fff6b0"; g.fillRect(Math.round(b.x) + PX * 2, Math.round(b.y), PX, PX); }
      for (const a of aliens) if (!a.dead) draw(g, ALIEN[Math.floor(t * 4 + a.hop) % 2], a.x, a.y - Math.abs(Math.sin(t * 6 + a.hop)) * 4, a.col);
      for (const p of bits) { p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.life -= 0.025; g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.col; g.fillRect(Math.round(p.x / PX) * PX, Math.round(p.y / PX) * PX, PX, PX); }
      g.globalAlpha = 1; bits = bits.filter((p) => p.life > 0);
      if (!landed) {
        g.save(); g.translate(ufo.x + 18, ufo.y + 10); g.scale(ufo.s, ufo.s); draw(g, SAUCER, -18, -10); g.restore();
        // a little beam under the saucer while it cruises
        if (ufo.s > 0.9) { g.globalAlpha = 0.18 + 0.08 * Math.sin(t * 9); g.fillStyle = "#5fd8ff"; g.fillRect(Math.round(ufo.x) + 12, Math.round(ufo.y) + 21, 12, 6); g.globalAlpha = 1; }
      }
    };
    size(); start(performance.now() + 600); wait = performance.now() + 900;
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(size); ro.observe(c);
    const vis = () => { hidden = document.hidden; };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [target]);
  return <canvas ref={cv} className="hm-ufo" aria-hidden="true" />;
}
