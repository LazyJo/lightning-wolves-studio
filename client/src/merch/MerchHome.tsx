import { useEffect, useRef, useState } from "react";
import { createStorm, type Rgb, type Storm } from "./storm";
import { COMING, WORLDS, type Brand } from "./products";
import { primeSong } from "./introSong";
import FanSignup from "./FanSignup";
import { t } from "./i18n";
import { setThunder, thunder, thunderOn, unlockThunder, wakeThunder } from "./thunder";

// The merch home (Jo 2026-11-30): the Lightning Wolves logo struck into a stormy night (storm.ts), in the pack's colours.
// Once it's lit, the doors come up: Lazy Jo and the Lightning Wolves pack. Under them a row of small wolves: an open world with
// `swap` (Zirka) and the wolves still coming (COMING; Rosakay named, the rest colour only). Tapping a small wolf swaps it into Lazy
// Jo's door (open = Enter, coming = LOCKED tape + notify) and Lazy Jo drops into the row. The row glows in a slow wave until the
// first swap, so people see the wolves can be tapped. Picking a door sends a bolt in that wolf's colour onto it, then into its world.
const LOGO = "/merch/logo-wide.png";
export const PACK_COLOURS = true;
const rgb = (c: Rgb, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// a wolf whose door isn't open yet: it takes the left door's place, behind a LOCKED tape (Zirka/Rosakay named, the rest colour only)
function Locked({ wolf }: { wolf: (typeof COMING)[number] }) {
  return (
    <div className="mr-door mr-locked" role="status" style={{ ["--wolf" as string]: rgb(wolf.rgb), ["--wolf-soft" as string]: rgb(wolf.rgb, 0.16) }}>
      <span className="mr-wolf" aria-hidden="true" />
      {wolf.name ? <span className="mr-door-name">{wolf.name}</span> : <span className="mr-door-name" aria-hidden="true">&nbsp;</span>}
      <span className="mr-band" aria-hidden="true"><span>{Array(6).fill(t("Locked")).join(" · ")}</span></span>
      <span className="mr-sr">{wolf.name ? t("{name}: locked for now.", { name: wolf.name }) : t("A new wolf: locked for now.")}</span>
    </div>
  );
}

export default function MerchHome({ instant, onEnter }: { instant: boolean; onEnter: (w: Brand) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), storm = useRef<Storm | null>(null);
  const [leaving, setLeaving] = useState(false), [nudge, setNudge] = useState(-1);
  // the left door holds Lazy Jo (-1) or a coming wolf; the small row holds the rest. Tapping a small wolf swaps it with the left door.
  const [sound, setSound] = useState(thunderOn);
  // keys: "jo", "w:<world id>" (an open world that swaps in), "c:<index in COMING>"
  const [slot, setSlot] = useState("jo"), [swapped, setSwapped] = useState(false),
    [row, setRow] = useState<string[]>(() => [...WORLDS.filter((w) => w.swap).map((w) => "w:" + w.id), ...COMING.map((_, i) => "c:" + i)]);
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
  const who = (k: string) => k === "jo" ? { world: jo, rgb: jo.rgb, name: jo.name }
    : k.startsWith("w:") ? (() => { const w = WORLDS.find((x) => "w:" + x.id === k)!; return { world: w, rgb: w.rgb, name: w.name }; })()
    : { world: null, rgb: COMING[+k.slice(2)].rgb, name: COMING[+k.slice(2)].name, coming: COMING[+k.slice(2)] };
  const swap = (pos: number, el: HTMLElement) => {
    const k = row[pos], [x, y] = spot(el); storm.current?.hit(x, y, who(k).rgb);
    setRow((r) => r.map((v, i) => (i === pos ? slot : v))); setSlot(k); setSwapped(true);
    setNudge(-1); requestAnimationFrame(() => setNudge(pos));
  };
  const left = who(slot), comingLeft = slot.startsWith("c:") ? COMING[+slot.slice(2)] : null;
  const door = (w: (typeof WORLDS)[number], swappedIn = false) => (
    <button key={w.id} className={"mr-door" + (swappedIn ? " mr-swapin" : "")} style={{ ["--wolf" as string]: rgb(w.rgb), ["--wolf-soft" as string]: rgb(w.rgb, 0.16) }} onClick={(e) => enter(w, e.currentTarget)}>
      {w.mark === "logo" ? <img src="/merch/logo-wide.png" alt="" /> : <span className="mr-wolf" aria-hidden="true" />}
      <span className="mr-door-name">{w.name}</span>
      <span className="mr-door-go" aria-hidden="true">{t("Enter ›")}</span>
    </button>
  );

  return (
    <section className={"mr-home" + (instant || swapped ? " is-instant" : "") + (leaving ? " is-leaving" : "")} aria-label={t("Lightning Wolves merch")}
      onPointerDownCapture={unlockThunder} onKeyDownCapture={unlockThunder}>
      <canvas ref={canvas} className="mr-home-canvas" aria-hidden="true" />
      <button className="mr-sound" aria-pressed={sound} aria-label={sound ? t("Thunder sound on: turn off") : t("Thunder sound off: turn on")}
        onClick={() => { const v = !sound; setThunder(v); setSound(v); if (v) thunder({ x: 0.85, power: 0.5 }); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
          {sound ? <path className="mr-sound-w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path className="mr-sound-w" d="M15.5 9.5l5 5M20.5 9.5l-5 5" />}</svg>
      </button>
      <p className="mr-home-cap">Lightning Wolves <i>·</i> Merch</p>
      <h1 className="mr-sr">{t("Lightning Wolves merch: pick a wolf")}</h1>
      <div className={"mr-doors" + (comingLeft ? " has-notify" : "") + (swapped ? " has-swapped" : "")}>
        <p className="mr-doors-ask">{t("Pick your wolf")}</p>
        <div className="mr-doors-open">
          {left.world ? door(left.world, slot !== "jo") : <Locked key={slot} wolf={comingLeft!} />}
          {WORLDS.slice(1).filter((w) => !w.swap).map((w) => door(w))}
        </div>
        <div className="mr-doors-soon" role="group" aria-label={t("More wolves")}>
          {row.map((k, pos) => {
            const c = who(k), open = !!c.world;
            return (
              <button key={k} className={"mr-soon" + (nudge === pos ? " is-nudged" : "") + (k === "jo" ? " is-jo" : open ? " is-open" : "")}
                style={{ ["--wolf" as string]: rgb(c.rgb), ["--i" as string]: pos }}
                aria-label={k === "jo" ? t("Back to Lazy Jo") : open ? t("{name}: open", { name: c.name! }) : c.name ? t("{name}, locked", { name: c.name }) : t("A wolf, locked")} onClick={(e) => swap(pos, e.currentTarget)}>
                <span className="mr-wolf" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {comingLeft ? (
          <div className="mr-doors-notify" key={comingLeft.id} style={{ ["--wolf" as string]: rgb(comingLeft.rgb) }}>
            <FanSignup compact source="merch-wolf" wolf={comingLeft.id} button={t("Notify me")}
              title={comingLeft.name ? t("Tell me when {name} drops", { name: comingLeft.name }) : t("Tell me when this wolf drops")} />
          </div>
        ) : <p className="mr-doors-note">{swapped ? t("More wolves coming") : t("Tap a wolf")}</p>}
      </div>
    </section>
  );
}
