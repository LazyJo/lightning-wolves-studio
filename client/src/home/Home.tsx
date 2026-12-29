import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createStorm, type Rgb, type Storm } from "../merch/storm";
import { setThunder, thunder, thunderOn, unlockThunder, wakeThunder } from "../merch/thunder";
import { A } from "./assets";
import "./home.css";

// The new Lightning Wolves homepage (Jo 2026-12-29: "like the Merch page, but a more premium version").
// Same world as /merch: the logo struck into a stormy night by the pack's colours (merch/storm.ts), "Pick your wolf" doors, giant
// silver words with the piece floating in front, one studio light, grain. Then each open wolf's world (Lazy Jo, Zirka), the wolves
// still coming (colour only, no names except Rosakay), JAVEDA as the proof, and "Your album, playable" for other artists.

type Wolf = { id: string; name?: string; rgb: Rgb; go?: string; note?: string };
const JO: Wolf = { id: "jo", name: "Lazy Jo", rgb: [245, 197, 24], go: "lazy-jo", note: "Enter" };
const ZIRKA: Wolf = { id: "zirka", name: "Zirka", rgb: [155, 109, 255], go: "zirka", note: "New drop" };
const COMING: (Wolf & { clip: string })[] = [
  { id: "rosakay", name: "Rosakay", rgb: [255, 149, 0], clip: "orange" },
  { id: "blue", rgb: [130, 177, 255], clip: "blue" },
  { id: "green", rgb: [105, 240, 174], clip: "green" },
  { id: "red", rgb: [229, 57, 53], clip: "red" },
];
const LINKS = { javeda: "/javeda/?src=home", universe: "/lazyjo/?src=home", merch: "/merch?w=lazy-jo&src=home", zirka: "/merch?w=zirka&src=home" };
const rgb = (c: Rgb, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const wolfVars = (c: Rgb) => ({ ["--wolf" as string]: rgb(c), ["--wolf-soft" as string]: rgb(c, 0.16) }) as CSSProperties;

const Arrow = () => <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 7h10M8 3l4 4-4 4" /></svg>;
const Play = () => <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M4 2.5v9l7.5-4.5z" /></svg>;

// a giant silver word that always fits its box on one line
function Mega({ word, className = "", fill = 1 }: { word: string; className?: string; fill?: number }) {
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const s = el.current!, box = s.parentElement!;
    const fit = () => { s.style.fontSize = "100px"; const k = (box.clientWidth * fill) / s.scrollWidth; s.style.fontSize = Math.max(24, 100 * k) + "px"; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [word, fill]);
  return <span ref={el} className={"hm-mega " + className} aria-hidden="true">{word}</span>;
}

// scroll reveals (visible by default: only hidden once the script runs and motion is allowed)
function useReveal() {
  useEffect(() => {
    if (calm() || !("IntersectionObserver" in window)) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".hm-rv"));
    els.forEach((e) => e.classList.add("is-wait"));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

function Count({ n }: { n: number }) {
  const el = useRef<HTMLElement>(null);
  useEffect(() => {
    const e = el.current!; if (calm() || !("IntersectionObserver" in window)) return;
    e.textContent = "0";
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), step = (t: number) => { const k = Math.min(1, (t - t0) / 1200); e.textContent = String(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    io.observe(e); return () => io.disconnect();
  }, [n]);
  return <b ref={el}>{n}</b>;
}

/* ---------------- 1. the storm ---------------- */
function StormHero({ onReady }: { onReady: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), storm = useRef<Storm | null>(null);
  const [sound, setSound] = useState(thunderOn);
  const [slot, setSlot] = useState("jo"), [swapped, setSwapped] = useState(false), [nudge, setNudge] = useState(-1);
  const [row, setRow] = useState<string[]>(COMING.map((_, i) => "c:" + i));
  useEffect(() => {
    let dead = false, rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(() => storm.current?.resize(), 150); };
    const onTap = (e: MouseEvent) => { const r = canvas.current!.getBoundingClientRect(); storm.current?.tap(e.clientX - r.left, e.clientY - r.top); };
    const onVis = () => (document.hidden ? storm.current?.pause() : storm.current?.resume());
    // the storm stops drawing once it's scrolled away
    const io = new IntersectionObserver(([x]) => (x.isIntersecting ? storm.current?.resume() : storm.current?.pause()));
    (async () => {
      const img = new Image(); img.src = A.logo;
      await img.decode().catch(() => {});
      if (dead || !canvas.current || !img.naturalWidth) return;
      wakeThunder();
      // the logo sits high enough to leave room for the line under it and the doors (storm.ts draws it min(86vw, 760px) wide)
      const cv = canvas.current, W = cv.clientWidth, H = cv.clientHeight, lh = Math.min(W * 0.86, 760) * (img.naturalHeight / img.naturalWidth);
      const cy = Math.max(128 + lh / 2, Math.min(0.38 * H, H - 402 - lh / 2)) / H;   // under the top bar + caption, above the line + doors
      cv.parentElement!.style.setProperty("--cy", String(cy));
      storm.current = createStorm(canvas.current, img, { pack: true, instant: false, centreY: cy, calm: calm(), onStrike: (x, power, far) => thunder({ x, power, far }) });
      addEventListener("resize", onResize); document.addEventListener("visibilitychange", onVis);
      canvas.current.addEventListener("click", onTap); io.observe(canvas.current);
      window.setTimeout(onReady, calm() ? 0 : 3400);
    })();
    return () => { dead = true; clearTimeout(rt); io.disconnect(); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis);
      canvas.current?.removeEventListener("click", onTap); storm.current?.destroy(); storm.current = null; };
  }, [onReady]);

  const spot = (el: HTMLElement) => { const r = el.getBoundingClientRect(), c = canvas.current!.getBoundingClientRect(); return [r.left + r.width / 2 - c.left, r.top + r.height * 0.3 - c.top] as const; };
  const enter = (w: Wolf, el: HTMLElement) => {
    const [x, y] = spot(el); storm.current?.hit(x, y, w.rgb, true);
    window.setTimeout(() => document.getElementById(w.go!)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" }), 420);
  };
  const who = (k: string) => (k === "jo" ? JO : COMING[+k.slice(2)]);
  const swap = (pos: number, el: HTMLElement) => {
    const k = row[pos], [x, y] = spot(el); storm.current?.hit(x, y, who(k).rgb);
    setRow((r) => r.map((v, i) => (i === pos ? slot : v))); setSlot(k); setSwapped(true);
    setNudge(-1); requestAnimationFrame(() => setNudge(pos));
  };
  const door = (w: Wolf, again = false) => (
    <button key={w.id} className={"hm-door" + (again ? " is-swapin" : "")} style={wolfVars(w.rgb)} onClick={(e) => enter(w, e.currentTarget)}>
      <span className="hm-wolf" aria-hidden="true" />
      <span className="hm-door-name">{w.name}</span>
      <span className="hm-door-go">{w.note} <span aria-hidden="true">›</span></span>
    </button>
  );
  const left = who(slot);
  return (
    <section className={"hm-storm" + (swapped ? " is-instant" : "")} aria-label="Lightning Wolves" onPointerDownCapture={unlockThunder} onKeyDownCapture={unlockThunder}>
      <canvas ref={canvas} className="hm-storm-canvas" aria-hidden="true" />
      <p className="hm-storm-cap">An artist-run music pack</p>
      <h1 className="hm-storm-line"><span className="hm-sr">Lightning Wolves. </span>Real artists. <em>Every one gets a world.</em></h1>
      <div className={"hm-doors" + (swapped ? " has-swapped" : "")}>
        <p className="hm-doors-ask">Pick your wolf</p>
        <div className="hm-doors-open">
          {left.go ? door(left, slot !== "jo") : (
            <div className="hm-door is-locked" role="status" key={slot} style={wolfVars(left.rgb)}>
              <span className="hm-wolf" aria-hidden="true" />
              <span className="hm-door-name">{left.name ?? "\u00a0"}</span>
              <span className="hm-band" aria-hidden="true"><span>{Array(6).fill("Locked").join(" · ")}</span></span>
              <span className="hm-sr">{left.name ? `${left.name}: locked for now.` : "A new wolf: locked for now."}</span>
            </div>
          )}
          {door(ZIRKA)}
        </div>
        <div className="hm-doors-soon" role="group" aria-label="More wolves">
          {row.map((k, pos) => {
            const c = who(k);
            return (
              <button key={k} className={"hm-soon" + (nudge === pos ? " is-nudged" : "") + (k === "jo" ? " is-open" : "")} style={{ ...wolfVars(c.rgb), ["--i" as string]: pos }}
                aria-label={k === "jo" ? "Back to Lazy Jo" : c.name ? `${c.name}, locked` : "A wolf, locked"} onClick={(e) => swap(pos, e.currentTarget)}>
                <span className="hm-wolf" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <p className="hm-doors-note">{swapped ? (slot.startsWith("c:") ? (left.name ? `${left.name} opens soon` : "Coming to the pack") : "More wolves coming") : "Tap a wolf"}</p>
      </div>
      <button className="hm-sound" aria-pressed={sound} aria-label={sound ? "Thunder sound on: turn off" : "Thunder sound off: turn on"}
        onClick={() => { const v = !sound; setThunder(v); setSound(v); if (v) thunder({ x: 0.85, power: 0.5 }); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
          {sound ? <path className="hm-sound-w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path className="hm-sound-w" d="M15.5 9.5l5 5M20.5 9.5l-5 5" />}</svg>
      </button>
    </section>
  );
}

/* ---------------- 2. Lazy Jo's world ---------------- */
function World({ n, word, tone, title, text, go, href, children }: { n: string; word: string; tone: string; title: string; text: string; go: ReactNode; href: string; children: ReactNode }) {
  return (
    <a className="hm-card hm-rv" href={href} style={{ ["--tone" as string]: tone }}>
      <div className="hm-stage">
        <Mega word={word} className="hm-card-word" fill={0.92} />
        <div className="hm-piece">{children}</div>
        <span className="hm-ground" aria-hidden="true" />
      </div>
      <div className="hm-card-info">
        <span className="hm-n">{n}</span>
        <h3>{title}</h3>
        <p>{text}</p>
        <span className="hm-go">{go}</span>
      </div>
    </a>
  );
}

function LazyJo() {
  return (
    <section id="lazy-jo" className="hm-jo" style={wolfVars(JO.rgb)}>
      <div className="hm-film">
        <img className="hm-film-poster" src={A.livePoster} alt="" />
        <video className="hm-film-v" src={A.live} autoPlay muted loop playsInline preload="metadata" aria-hidden="true"
          onLoadedData={(e) => e.currentTarget.classList.add("is-on")} />
        <div className="hm-film-scrim" />
        <div className="hm-wrap hm-film-in">
          <p className="hm-label hm-rv">Wolf 01 <i>·</i> Brussels</p>
          <div className="hm-film-name hm-rv"><Mega word="Lazy Jo" /></div>
          <div className="hm-film-foot hm-rv">
            <p>Melodic flows, hooks that stay with you. <strong>Co-signed by Timbaland, Symba, DDG and more.</strong> His album is a game, his singles are records you own, and his drop is on the rack.</p>
            <span className="hm-disc" aria-hidden="true"><video src={A.joWolf} poster={A.joWolfPoster} autoPlay muted loop playsInline preload="metadata" /></span>
          </div>
        </div>
      </div>
      <div className="hm-wrap">
        <div className="hm-head hm-rv">
          <p className="hm-label">Three worlds, one wolf</p>
          <h2>Step into Lazy Jo's worlds.</h2>
        </div>
        <div className="hm-worlds">
          <World n="01" word="Javeda" tone="#0c1640" title="JAVEDA" text="His album as a game. 28 songs, 28 levels, free on your phone." go={<>Play the album <Play /></>} href={LINKS.javeda}>
            <img className="hm-icon" src={A.javedaIcon} alt="" />
          </World>
          <World n="02" word="Universe" tone="#1d0f33" title="Lazy Jo's Universe" text="Fly through his singles in 3D, play them, and own the record." go={<>Fly in <Arrow /></>} href={LINKS.universe}>
            <span className="hm-record"><span className="hm-vinyl" /><img src={A.cover} alt="" /></span>
          </World>
          <World n="03" word="Stay Up" tone="#24170a" title="The Stay Up drop" text="His merch, printed the moment you order and shipped to your door." go={<>Shop the drop <Arrow /></>} href={LINKS.merch}>
            <img className="hm-tee" src={A.tee} alt="" />
          </World>
        </div>
      </div>
    </section>
  );
}

/* ---------------- 3. Zirka's world ---------------- */
function Zirka() {
  return (
    <section id="zirka" className="hm-zk" style={wolfVars(ZIRKA.rgb)}>
      <picture className="hm-zk-bg" aria-hidden="true"><source media="(max-width: 760px)" srcSet={A.spaceTall} /><img src={A.spaceWide} alt="" /></picture>
      <div className="hm-wrap hm-zk-g">
        <div className="hm-zk-t hm-rv">
          <p className="hm-label">Wolf 02 <i>·</i> Zirka</p>
          <h2>Poké-Monde<br /><span>Mystery Pack</span></h2>
          <span className="hm-chip">New · French edition</span>
          <p>Two sealed boosters, one ultra-rare card, and a key in every pack that opens 5 JAVEDA songs.</p>
          <a className="hm-btn glass" href={LINKS.zirka}>Enter Zirka's world <span className="hm-ar"><Arrow /></span></a>
        </div>
        <div className="hm-zk-stage hm-rv">
          <Mega word="Mystery" className="hm-zk-word" fill={1} />
          <span className="hm-orbit" aria-hidden="true" />
          <img className="hm-pouch" src={A.pouch} alt="Zirka's Poké-Monde Mystery Pack" />
          <span className="hm-ground" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

/* ---------------- 4. coming to the pack ---------------- */
function Coming() {
  return (
    <section className="hm-sec hm-coming">
      <div className="hm-wrap">
        <div className="hm-head hm-rv">
          <p className="hm-label">Coming to the pack</p>
          <h2>More wolves are on the way.</h2>
        </div>
        <div className="hm-pack">
          {COMING.map((w) => (
            <div key={w.id} className="hm-tile hm-rv" style={wolfVars(w.rgb)}>
              <video src={A.wolves[w.clip]} poster={A.wolfPosters[w.clip]} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
              <span className="hm-lock">{w.name ? "Soon" : "Locked"}</span>
              <div className="hm-tile-t"><b>{w.name ?? "Unannounced"}</b><span>{w.name ? "Opens soon" : "Next drop"}</span></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 5. JAVEDA, the proof ---------------- */
const LEVELS: [string, string][] = [["la-vibe", "LA Vibe"], ["zirkas-ride", "Zirka’s Ride"], ["space-kid", "Space Kid"], ["stay-up", "Stay Up"], ["true-fighter", "True Fighter"], ["real-love", "Real Love"]];
function Javeda() {
  return (
    <section id="javeda" className="hm-sec hm-jv">
      <div className="hm-jv-word" aria-hidden="true"><Mega word="Javeda" className="hm-outline" /></div>
      <div className="hm-wrap hm-jv-g">
        <div className="hm-levels hm-rv" role="img" aria-label="Six levels from JAVEDA, each one a different game">
          {LEVELS.map(([k, name], i) => (
            <figure key={k}><img src={A.levels[k]} alt="" loading="lazy" /><figcaption><i>{String(i + 1).padStart(2, "0")}</i>{name}</figcaption></figure>
          ))}
        </div>
        <div className="hm-jv-t hm-rv">
          <p className="hm-label">The proof</p>
          <h2>Every song<br />is a level.</h2>
          <p>JAVEDA turned Lazy Jo's album into a game his fans come back to every day. Clear the songs, climb the board, keep it on your phone.</p>
          <div className="hm-stats"><div><Count n={28} /><span>songs</span></div><div><Count n={28} /><span>levels</span></div><div><Count n={50} /><span>downloads</span></div></div>
          <p className="hm-next"><i aria-hidden="true" />Monthly challenges are coming soon</p>
          <a className="hm-btn gold" href={LINKS.javeda}>Play JAVEDA <span className="hm-ar"><Play /></span></a>
        </div>
      </div>
    </section>
  );
}

/* ---------------- 6. for artists ---------------- */
function Artists() {
  return (
    <section id="artists" className="hm-sec hm-art">
      <div className="hm-wrap hm-art-g">
        <div className="hm-rv">
          <p className="hm-label">For artists</p>
          <h2>Your album,<br /><span>playable.</span></h2>
          <p className="hm-sub">We can do for your music what JAVEDA did for Lazy Jo's: a level for every song, a scoreboard, and a direct way for fans to support you.</p>
          <a className="hm-btn gold" href="#artists">Tell us about your album <span className="hm-ar"><Arrow /></span></a>
        </div>
        <ol className="hm-steps hm-rv">
          <li><span className="hm-k">01</span><div><h3>Send us your album</h3><p>The songs, the artwork and the story behind each track.</p></div></li>
          <li><span className="hm-k">02</span><div><h3>We build a level for every song</h3><p>Each track becomes its own game, made to its beat and its mood.</p></div></li>
          <li><span className="hm-k">03</span><div><h3>Your fans play and support you</h3><p>Scores, monthly challenges, and a way to buy your music straight from the game.</p></div></li>
        </ol>
      </div>
    </section>
  );
}

export default function Home({ note }: { note?: string }) {
  const [ready, setReady] = useState(false), [solid, setSolid] = useState(false);
  useReveal();
  useEffect(() => {
    const on = () => setSolid(scrollY > innerHeight * 0.7);
    on(); addEventListener("scroll", on, { passive: true }); return () => removeEventListener("scroll", on);
  }, []);
  return (
    <div className="hm" style={{ ["--wolf-mark" as string]: `url("${A.wolfMark}")` }}>
      <header className={"hm-top" + (ready ? " is-on" : "") + (solid ? " is-solid" : "")}>
        <a className="hm-logo" href="#" aria-label="Lightning Wolves, home"><span className="hm-wolf" aria-hidden="true" />Lightning Wolves</a>
        <nav aria-label="Main">
          <a href="#lazy-jo">The pack</a><a href={LINKS.javeda}>JAVEDA</a><a href={LINKS.merch}>Merch</a><a href="#artists">For artists</a>
        </nav>
        <a className="hm-login" href="#">Log in</a>
      </header>
      <main>
        <StormHero onReady={useStable(() => setReady(true))} />
        <LazyJo />
        <Zirka />
        <Coming />
        <Javeda />
        <Artists />
      </main>
      <footer className="hm-foot">
        <div className="hm-wrap">
          <div className="hm-foot-l"><a className="hm-logo" href="#"><span className="hm-wolf" aria-hidden="true" />Lightning Wolves</a>
            <nav aria-label="More"><a href={LINKS.javeda}>JAVEDA</a><a href={LINKS.universe}>Lazy Jo's Universe</a><a href={LINKS.merch}>Merch</a><a href="https://www.instagram.com/lazyjo_/">Instagram</a><a href="https://discord.gg/SES7XPJvBH">Discord</a></nav>
          </div>
          <div className="hm-foot-word" aria-hidden="true"><Mega word="Wolves" /></div>
        </div>
        {note ? <p className="hm-note">{note}</p> : null}
      </footer>
      <div className="hm-grain" aria-hidden="true" />
    </div>
  );
}

function useStable<T extends (...a: never[]) => unknown>(f: T): T {
  const r = useRef(f); r.current = f;
  const [s] = useState(() => ((...a: never[]) => r.current(...a)) as T);
  return s;
}
