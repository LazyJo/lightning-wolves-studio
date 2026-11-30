import { useEffect, useRef, useState } from "react";
import { createStorm, type Rgb, type Storm } from "./storm";
import { COMING, WORLDS, type Brand } from "./products";

// The merch home (Jo 2026-11-30): the Lightning Wolves logo struck into a stormy night (storm.ts), in the pack's colours.
// Once it's lit, the doors come up: Lazy Jo and the Lightning Wolves pack are open; the other wolves show only as their
// coloured wolves ("coming", no names yet). Picking a door sends a bolt in that wolf's colour onto it, then into that wolf's world.
const LOGO = "/merch/logo-wide.png";
export const PACK_COLOURS = true;
const rgb = (c: Rgb, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// a wolf whose door isn't open yet, behind a LOCKED band (in the doors' place; × or another wolf closes it)
function Locked({ wolf, close }: { wolf: (typeof COMING)[number]; close: () => void }) {
  return (
    <div className="mr-locked" role="status" style={{ ["--wolf" as string]: rgb(wolf.rgb), ["--wolf-soft" as string]: rgb(wolf.rgb, 0.16) }}>
      <span className="mr-wolf" aria-hidden="true" />
      {wolf.name ? <span className="mr-door-name">{wolf.name}</span> : <span className="mr-sr">A wolf</span>}
      <span className="mr-band" aria-hidden="true"><span>Locked · Locked · Locked · Locked · Locked · Locked</span></span>
      <span className="mr-sr">Locked for now.</span>
      <button className="mr-locked-x" onClick={close} aria-label="Close">×</button>
    </div>
  );
}

export default function MerchHome({ instant, onEnter }: { instant: boolean; onEnter: (w: Brand) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), storm = useRef<Storm | null>(null);
  const [leaving, setLeaving] = useState(false), [nudge, setNudge] = useState(-1), [peek, setPeek] = useState(-1);
  useEffect(() => {
    let dead = false, rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(() => storm.current?.resize(), 150); };
    const onTap = (e: MouseEvent) => { const r = canvas.current!.getBoundingClientRect(); storm.current?.tap(e.clientX - r.left, e.clientY - r.top); };
    const onVis = () => (document.hidden ? storm.current?.pause() : storm.current?.resume());
    (async () => {
      const img = new Image(); img.src = LOGO;
      await img.decode().catch(() => {});
      if (dead || !canvas.current || !img.naturalWidth) return;
      storm.current = createStorm(canvas.current, img, { pack: PACK_COLOURS, instant, centreY: 0.4, calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
      addEventListener("resize", onResize); document.addEventListener("visibilitychange", onVis);
      canvas.current.addEventListener("click", onTap);
    })();
    return () => { dead = true; clearTimeout(rt); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis);
      canvas.current?.removeEventListener("click", onTap); storm.current?.destroy(); storm.current = null; };
  }, [instant]);

  // where a door is, in the canvas's own units
  const spot = (el: HTMLElement) => { const r = el.getBoundingClientRect(), c = canvas.current!.getBoundingClientRect(); return [r.left + r.width / 2 - c.left, r.top + r.height * 0.3 - c.top] as const; };
  const enter = (w: (typeof WORLDS)[number], el: HTMLElement) => {
    if (leaving) return;
    const [x, y] = spot(el); storm.current?.hit(x, y, w.rgb, true); setLeaving(true);
    window.setTimeout(() => onEnter(w.id), 650);
  };
  const tease = (i: number, el: HTMLElement) => {
    const [x, y] = spot(el); storm.current?.hit(x, y, COMING[i].rgb);
    setNudge(-1); requestAnimationFrame(() => setNudge(i)); setPeek(i);
  };

  return (
    <section className={"mr-home" + (instant ? " is-instant" : "") + (leaving ? " is-leaving" : "")} aria-label="Lightning Wolves merch">
      <canvas ref={canvas} className="mr-home-canvas" aria-hidden="true" />
      <p className="mr-home-cap">Lightning Wolves <i>·</i> Merch</p>
      <h1 className="mr-sr">Lightning Wolves merch: pick a wolf</h1>
      <div className="mr-doors">
        <p className="mr-doors-ask">Pick your wolf</p>
        {peek >= 0 ? (
          <Locked key={peek} wolf={COMING[peek]} close={() => setPeek(-1)} />
        ) : (
        <div className="mr-doors-open">
          {WORLDS.map((w) => (
            <button key={w.id} className="mr-door" style={{ ["--wolf" as string]: rgb(w.rgb), ["--wolf-soft" as string]: rgb(w.rgb, 0.16) }} onClick={(e) => enter(w, e.currentTarget)}>
              {w.mark === "logo" ? <img src="/merch/logo-wide.png" alt="" /> : <span className="mr-wolf" aria-hidden="true" />}
              <span className="mr-door-name">{w.name}</span>
              <span className="mr-door-go" aria-hidden="true">Enter ›</span>
            </button>
          ))}
        </div>
        )}
        <div className="mr-doors-soon" role="group" aria-label="More wolves, coming soon">
          {COMING.map((c, i) => (
            <button key={i} className={"mr-soon" + (nudge === i ? " is-nudged" : "") + (peek === i ? " is-on" : "")} style={{ ["--wolf" as string]: rgb(c.rgb) }}
              aria-label={c.name ? `${c.name}, locked` : "A wolf, locked"} aria-pressed={peek === i} onClick={(e) => tease(i, e.currentTarget)}>
              <span className="mr-wolf" aria-hidden="true" />
            </button>
          ))}
        </div>
        <p className="mr-doors-note">More wolves coming</p>
      </div>
    </section>
  );
}
