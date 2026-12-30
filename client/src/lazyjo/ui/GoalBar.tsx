import { useEffect, useState } from "react";
import { gt } from "./goalI18n";

/* The release goal (Jo 2026-12-30): the next song opens when enough people own a song - each buyer once, a merch order five
   times. Numbers from GET /api/release-goal (server.js; goal = 10% of Jo's Spotify listeners, confirmed by Jo). A small pill
   bottom right that fills up; tap it for the how. ?goal=N previews it with N supporters (made-up, nothing saved). */
interface Goal { on: boolean; song?: string; title: string; level: number; cover?: string; goal: number; count: number; reached: boolean }

function preview(): Goal | null {
  const v = new URLSearchParams(location.search).get("goal");
  if (v == null || !/^\d{1,4}$/.test(v)) return null;
  return { on: true, song: "back-again", title: "Back Again", level: 30, cover: "/lazyjo/covers/s03-back-again.webp", goal: 10, count: +v, reached: +v >= 10 };
}

// The pop-up (Jo 2026-12-30): every 2 days on this device until the goal is reached, then once "goal reached" per song.
// Not for someone who arrived to buy or collect (a song link, back from Stripe, a join link): they're busy already.
const POP_KEY = "lj-goal-pop", WON_KEY = "lj-goal-won", POP_EVERY = 2 * 864e5;
const ARRIVED_BUSY = /[?&](purchase|single|own|join|joined|session_id)=/.test(location.search);
function popDue(g: Goal): boolean {
  try {
    if (g.reached) return localStorage.getItem(WON_KEY) !== (g.song || g.title);
    return Date.now() - Number(localStorage.getItem(POP_KEY) || 0) >= POP_EVERY;
  } catch { return false; }
}
function popSeen(g: Goal) {
  try { if (g.reached) localStorage.setItem(WON_KEY, g.song || g.title); else localStorage.setItem(POP_KEY, String(Date.now())); } catch { /* private mode */ }
}

function GoalPop({ g, onClose, onPickSong }: { g: Goal; onClose(): void; onPickSong(): void }) {
  const n = Math.min(g.count, g.goal), pct = (n / g.goal) * 100;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", k, true);
    (document.querySelector(".lj-gp-card .lj-goal-btn") as HTMLElement | null)?.focus();
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  return (
    <div className="lj-gp" role="dialog" aria-modal="true" aria-labelledby="lj-gp-t" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`lj-gp-card ${g.reached ? "is-won" : ""}`}>
        <button className="lj-gp-x" onClick={onClose} aria-label={gt("Close")}>&times;</button>
        <p className="lj-goal-eyebrow">{gt(g.reached ? "Goal reached" : "Make it public · together")}</p>
        {g.cover && <div className="lj-gp-cover"><img src={g.cover} alt="" /><span>LVL {g.level}</span></div>}
        <h2 id="lj-gp-t" className="lj-gp-title">{g.title}</h2>
        <div className="lj-gp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={g.goal} aria-valuenow={n}><i style={{ width: `${Math.max(pct, 4)}%` }} /></div>
        <p className="lj-gp-num"><b>{n}</b> / {g.goal} <span>{gt("supporters")}</span></p>
        <p className="lj-goal-text">
          {g.reached
            ? gt("You did it! {title} comes out on Spotify, Apple Music and every streaming platform soon, and JAVEDA's Level {level} opens for everyone.", { title: g.title, level: g.level })
            : gt("When {goal} people own a song, {title} comes out on Spotify, Apple Music and every streaming platform, and JAVEDA's Level {level} opens for everyone.", { goal: g.goal, title: g.title, level: g.level })}
        </p>
        {g.reached ? (
          <div className="lj-goal-acts"><button className="lj-goal-btn is-gold" onClick={onClose}>{gt("Yes!")}</button></div>
        ) : (
          <>
            <p className="lj-goal-small">{gt("Each buyer counts once. A merch order counts five times.")}</p>
            <div className="lj-goal-acts">
              <button className="lj-goal-btn is-gold" onClick={() => { onClose(); onPickSong(); }}>{gt("Pick a song")}</button>
              <a className="lj-goal-btn" href="/merch?src=lazyjo-goal" target="_blank" rel="noopener">{gt("Merch")}</a>
            </div>
            <button className="lj-gp-later" onClick={onClose}>{gt("Not now")}</button>
          </>
        )}
      </div>
    </div>
  );
}

export default function GoalBar({ hidden, onPickSong }: { hidden: boolean; onPickSong(): void }) {
  const [g, setG] = useState<Goal | null>(preview);
  const [open, setOpen] = useState(false);
  const [pop, setPop] = useState(false);
  const isPreview = useState(() => preview() != null)[0];
  // the pop-up: a few seconds into the flight, when nothing else is open (a preview shows it at once)
  useEffect(() => {
    if (!g || pop || hidden || (!isPreview && (ARRIVED_BUSY || !popDue(g)))) return;
    const t = setTimeout(() => { setPop(true); setOpen(false); if (!isPreview) popSeen(g); }, isPreview ? 1200 : 7000);
    return () => clearTimeout(t);
  }, [g, hidden]); // eslint-disable-line react-hooks/exhaustive-deps
  const [popDone, setPopDone] = useState(false);
  useEffect(() => {
    if (g) return;
    let gone = false;
    const load = () => fetch("/api/release-goal").then((r) => (r.ok ? r.json() : null)).then((d) => { if (!gone && d && d.on && d.goal > 0) setG(d); }).catch(() => {});
    load();
    const t = setInterval(load, 120000);   // a sale while you fly moves the bar
    return () => { gone = true; clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g) return null;
  const n = Math.min(g.count, g.goal), pct = (n / g.goal) * 100;
  return (
    <>
    {pop && !popDone && <GoalPop g={g} onClose={() => setPopDone(true)} onPickSong={onPickSong} />}
    <div className={`lj-goal ${hidden ? "is-hidden" : ""} ${g.reached ? "is-won" : ""} ${open ? "is-open" : ""}`}>
      {open && (
        <div className="lj-goal-card" id="lj-goal-card">
          <p className="lj-goal-eyebrow">{gt(g.reached ? "Goal reached" : "Make it public, together")}</p>
          <p className="lj-goal-text">
            {g.reached
              ? gt("You did it! {title} comes out on Spotify, Apple Music and every streaming platform soon, and JAVEDA's Level {level} opens for everyone.", { title: g.title, level: g.level })
              : gt("When {goal} people own a song, {title} comes out on Spotify, Apple Music and every streaming platform, and JAVEDA's Level {level} opens for everyone.", { goal: g.goal, title: g.title, level: g.level })}
          </p>
          {!g.reached && <p className="lj-goal-small">{gt("Each buyer counts once. A merch order counts five times.")}</p>}
          {!g.reached && (
            <div className="lj-goal-acts">
              <button className="lj-goal-btn is-gold" onClick={() => { setOpen(false); onPickSong(); }}>{gt("Pick a song")}</button>
              <a className="lj-goal-btn" href="/merch?src=lazyjo-goal" target="_blank" rel="noopener">{gt("Merch")}</a>
            </div>
          )}
        </div>
      )}
      <button className="lj-goal-pill" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="lj-goal-card"
        aria-label={`${gt("{title}: {n} of {goal} supporters.", { title: g.title, n, goal: g.goal })} ${gt(open ? "Close" : "How it works")}`}>
        {g.cover && <img src={g.cover} alt="" width={36} height={36} />}
        <span className="lj-goal-body">
          <span className="lj-goal-label">{gt(g.reached ? "Going public" : "Make it public")} · <b>{g.title}</b></span>
          <span className="lj-goal-bar"><i style={{ width: `${Math.max(pct, 4)}%` }} /></span>
        </span>
        <span className="lj-goal-num">{n}<small>/{g.goal}</small></span>
      </button>
    </div>
    </>
  );
}
