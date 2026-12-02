import { useEffect, useRef, useState } from "react";
import { createStorm, type Rgb, type Storm } from "./storm";
import { COMING, WORLDS, type Brand } from "./products";
import { primeSong } from "./introSong";
import FanSignup from "./FanSignup";
import { setThunder, thunder, thunderOn, unlockThunder, wakeThunder } from "./thunder";

// The merch home (Jo 2026-11-30): the Lightning Wolves logo struck into a stormy night (storm.ts), in the pack's colours.
// Once it's lit, the doors come up: Lazy Jo and the Lightning Wolves pack are open; the other wolves show only as their
// coloured wolves ("coming", no names yet). Picking a door sends a bolt in that wolf's colour onto it, then into that wolf's world.
const LOGO = "/merch/logo-wide.png";
export const PACK_COLOURS = true;
const rgb = (c: Rgb, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// a wolf whose door isn't open yet: it takes the left door's place, behind a LOCKED tape (Zirka/Rosakay named, the rest colour only)
function Locked({ wolf }: { wolf: (typeof COMING)[number] }) {
  return (
    <div className="mr-door mr-locked" role="status" style={{ ["--wolf" as string]: rgb(wolf.rgb), ["--wolf-soft" as string]: rgb(wolf.rgb, 0.16) }}>
      <span className="mr-wolf" aria-hidden="true" />
      {wolf.name ? <span className="mr-door-name">{wolf.name}</span> : <span className="mr-door-name" aria-hidden="true">&nbsp;</span>}
      <span className="mr-band" aria-hidden="true"><span>Locked · Locked · Locked · Locked · Locked · Locked</span></span>
      <span className="mr-sr">{wolf.name ? `${wolf.name}: locked for now.` : "A new wolf: locked for now."}</span>
    </div>
  );
}

export default function MerchHome({ instant, onEnter }: { instant: boolean; onEnter: (w: Brand) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), storm = useRef<Storm | null>(null);
  const [leaving, setLeaving] = useState(false), [nudge, setNudge] = useState(-1);
  // the left door holds Lazy Jo (-1) or a coming wolf; the small row holds the rest. Tapping a small wolf swaps it with the left door.
  const [sound, setSound] = useState(thunderOn);
  const [slot, setSlot] = useState(-1), [swapped, setSwapped] = useState(false), [row, setRow] = useState<number[]>(() => COMING.map((_, i) => i));
  useEffect(() => {
    let dead = false, rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(() => storm.current?.resize(), 150); };
    const onTap = (e: MouseEvent) => { const r = canvas.current!.getBoundingClientRect(); storm.current?.tap(e.clientX - r.left, e.clientY - r.top); };
    const onVis = () => (document.hidden ? storm.current?.pause() : storm.current?.resume());
    (async () => {
      const img = new Image(); img.src = LOGO;
      await img.decode().catch(() => {});
      if (dead || !canvas.current || !img.naturalWidth) return;
      wakeThunder();   // sound from the strike-in where the browser already allows it on this site
      storm.current = createStorm(canvas.current, img, { pack: PACK_COLOURS, instant, centreY: 0.4, calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onStrike: (x, power, far) => thunder({ x, power, far }) });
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
    if ((w.film || w.city) && w.song) primeSong(w.song.src); // the song kicks in under the bolt (it has to start from this tap)
    window.setTimeout(() => onEnter(w.id), 650);
  };
  const jo = WORLDS[0];
  const swap = (pos: number, el: HTMLElement) => {
    const id = row[pos], [x, y] = spot(el); storm.current?.hit(x, y, id < 0 ? jo.rgb : COMING[id].rgb);
    setRow((r) => r.map((v, k) => (k === pos ? slot : v))); setSlot(id); setSwapped(true);
    setNudge(-1); requestAnimationFrame(() => setNudge(pos));
  };
  const door = (w: (typeof WORLDS)[number]) => (
    <button key={w.id} className="mr-door" style={{ ["--wolf" as string]: rgb(w.rgb), ["--wolf-soft" as string]: rgb(w.rgb, 0.16) }} onClick={(e) => enter(w, e.currentTarget)}>
      {w.mark === "logo" ? <img src="/merch/logo-wide.png" alt="" /> : <span className="mr-wolf" aria-hidden="true" />}
      <span className="mr-door-name">{w.name}</span>
      <span className="mr-door-go" aria-hidden="true">Enter ›</span>
    </button>
  );

  return (
    <section className={"mr-home" + (instant || swapped ? " is-instant" : "") + (leaving ? " is-leaving" : "")} aria-label="Lightning Wolves merch"
      onPointerDownCapture={unlockThunder} onKeyDownCapture={unlockThunder}>
      <canvas ref={canvas} className="mr-home-canvas" aria-hidden="true" />
      <button className="mr-sound" aria-pressed={sound} aria-label={sound ? "Thunder sound on: turn off" : "Thunder sound off: turn on"}
        onClick={() => { const v = !sound; setThunder(v); setSound(v); if (v) thunder({ x: 0.85, power: 0.5 }); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
          {sound ? <path className="mr-sound-w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path className="mr-sound-w" d="M15.5 9.5l5 5M20.5 9.5l-5 5" />}</svg>
      </button>
      <p className="mr-home-cap">Lightning Wolves <i>·</i> Merch</p>
      <h1 className="mr-sr">Lightning Wolves merch: pick a wolf</h1>
      <div className={"mr-doors" + (slot >= 0 ? " has-notify" : "")}>
        <p className="mr-doors-ask">Pick your wolf</p>
        <div className="mr-doors-open">
          {slot < 0 ? door(jo) : <Locked key={slot} wolf={COMING[slot]} />}
          {WORLDS.slice(1).map(door)}
        </div>
        <div className="mr-doors-soon" role="group" aria-label="More wolves">
          {row.map((id, pos) => {
            const c = id < 0 ? { rgb: jo.rgb, name: jo.name } : COMING[id];
            return (
              <button key={id} className={"mr-soon" + (nudge === pos ? " is-nudged" : "") + (id < 0 ? " is-jo" : "")} style={{ ["--wolf" as string]: rgb(c.rgb) }}
                aria-label={id < 0 ? "Back to Lazy Jo" : c.name ? `${c.name}, locked` : "A wolf, locked"} onClick={(e) => swap(pos, e.currentTarget)}>
                <span className="mr-wolf" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {slot >= 0 ? (
          <div className="mr-doors-notify" key={COMING[slot].id} style={{ ["--wolf" as string]: rgb(COMING[slot].rgb) }}>
            <FanSignup compact source="merch-wolf" wolf={COMING[slot].id} button="Notify me"
              title={COMING[slot].name ? `Tell me when ${COMING[slot].name} drops` : "Tell me when this wolf drops"} />
          </div>
        ) : <p className="mr-doors-note">More wolves coming</p>}
      </div>
    </section>
  );
}
