import { useEffect, useState } from "react";

/* The release goal (Jo 2026-12-30): the next song opens when enough people own a song - each buyer once, a merch order five
   times. Numbers from GET /api/release-goal (server.js; goal = 10% of Jo's Spotify listeners, confirmed by Jo). A small pill
   bottom right that fills up; tap it for the how. ?goal=N previews it with N supporters (made-up, nothing saved). */
interface Goal { on: boolean; title: string; level: number; cover?: string; goal: number; count: number; reached: boolean }

function preview(): Goal | null {
  const v = new URLSearchParams(location.search).get("goal");
  if (v == null || !/^\d{1,4}$/.test(v)) return null;
  return { on: true, title: "Back Again", level: 30, cover: "/lazyjo/covers/s03-back-again.webp", goal: 10, count: +v, reached: +v >= 10 };
}

export default function GoalBar({ hidden, onPickSong }: { hidden: boolean; onPickSong(): void }) {
  const [g, setG] = useState<Goal | null>(preview);
  const [open, setOpen] = useState(false);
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
    <div className={`lj-goal ${hidden ? "is-hidden" : ""} ${g.reached ? "is-won" : ""} ${open ? "is-open" : ""}`}>
      {open && (
        <div className="lj-goal-card" id="lj-goal-card">
          <p className="lj-goal-eyebrow">{g.reached ? "Goal reached" : "We open the next song together"}</p>
          <p className="lj-goal-text">
            {g.reached
              ? `You did it! ${g.title} drops on Spotify soon, and JAVEDA's Level ${g.level} opens for everyone.`
              : `When ${g.goal} people own a song, ${g.title} drops on Spotify and JAVEDA's Level ${g.level} opens for everyone.`}
          </p>
          {!g.reached && <p className="lj-goal-small">Each buyer counts once. A merch order counts five times.</p>}
          {!g.reached && (
            <div className="lj-goal-acts">
              <button className="lj-goal-btn is-gold" onClick={() => { setOpen(false); onPickSong(); }}>Pick a song</button>
              <a className="lj-goal-btn" href="/merch?src=lazyjo-goal" target="_blank" rel="noopener">Merch</a>
            </div>
          )}
        </div>
      )}
      <button className="lj-goal-pill" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="lj-goal-card"
        aria-label={`${g.title}: ${n} of ${g.goal} supporters. ${open ? "Close" : "How it works"}`}>
        {g.cover && <img src={g.cover} alt="" width={36} height={36} />}
        <span className="lj-goal-body">
          <span className="lj-goal-label">{g.reached ? "Unlocked" : "Next drop"} · <b>{g.title}</b></span>
          <span className="lj-goal-bar"><i style={{ width: `${Math.max(pct, 4)}%` }} /></span>
        </span>
        <span className="lj-goal-num">{n}<small>/{g.goal}</small></span>
      </button>
    </div>
  );
}
