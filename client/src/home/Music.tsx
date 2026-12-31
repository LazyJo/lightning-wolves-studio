import { useCallback, useEffect, useRef, useState } from "react";
import { SINGLES, formatPrice, PREVIEW_SECONDS, MAX_CENTS, type Single } from "../lazyjo/catalog";
import { A } from "./assets";

/* Music (Jo 2026-12-30, after his "wall of covers" reference): every song as a cover on a wall that you drag in any
   direction and that never ends; tap a cover and they line up side by side (cover flow) with that song in the middle:
   play its preview, buy it right here (pay what you want, the Universe's own checkout), or explore it in the Universe. */

/** newest first: the new singles, then the album from its last track */
export const SONGS: Single[] = [
  ...SINGLES.filter((s) => s.track == null).reverse(),
  ...SINGLES.filter((s) => s.track != null).sort((a, b) => (b.track ?? 0) - (a.track ?? 0)),
];
const N = SONGS.length;
const wrap = (i: number) => ((i % N) + N) % N;
const SITE = A.preview ? "https://lightningwolves.studio" : "";
const ext = A.preview ? { target: "_blank", rel: "noopener" } : {};
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** the song at a spot on the endless wall: each row walks the songs with its own step (any step visits every song once,
 *  the count being prime) from its own start, so no run of covers repeats on the next row */
const STEPS = [7, 11, 5, 13, 9, 3, 15, 4];
const base = (c: number, r: number) => { const k = ((r % 8) + 8) % 8; return wrap(c * (N % STEPS[k] ? STEPS[k] : STEPS[k] + 1) + r * 17 + k * 5); };
/** two rows with different steps meet once every N columns: then take the next song so a cover never sits on itself */
const at = (c: number, r: number) => { const i = base(c, r); return i === base(c, r - 1) ? wrap(i + 1) : i; };

export type Buy = (s: Single, cents: number) => void;

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [s, setS] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setS({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); return () => ro.disconnect();
  }, [ref]);
  return s;
}

/* ---------- the endless wall ---------- */
function Wall({ onPick }: { onPick: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(box);
  const small = w > 0 && w < 640;
  const TS = small ? 124 : 176, GAP = small ? 12 : 18, CAP = small ? 30 : 34;
  const TW = TS + GAP, TH = TS + CAP + GAP;
  const pos = useRef({ x: 0, y: 0, vx: 0, vy: 0, drift: true });
  const [cell, setCell] = useState({ cx: 0, cy: 0 });
  const cur = useRef(cell);
  const apply = useCallback(() => {
    // the layer moves by the full offset and every tile sits at its own wall spot, so the picture never depends on
    // React having re-rendered yet (re-basing the layer per cell made the whole wall jump one cover for a frame)
    const p = pos.current, cx = Math.floor(-p.x / TW), cy = Math.floor(-p.y / TH);
    if (layer.current) layer.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    if (cx !== cur.current.cx || cy !== cur.current.cy) { cur.current = { cx, cy }; setCell(cur.current); }
  }, [TW, TH]);
  // start centred on the newest song, then drift slowly until someone touches it
  useEffect(() => { if (!w) return; pos.current.x = w / 2 - TS / 2 - GAP; pos.current.y = h / 2 - TH / 2; apply(); }, [w > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let raf = 0, last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(48, t - last) / 16.67; last = t;
      const p = pos.current;
      if (drag.current.on) { /* the finger moves it */ }
      else if (Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.94, dt); p.vy *= Math.pow(0.94, dt); apply(); }
      else if (p.drift && !reduced()) { p.x -= 0.22 * dt; p.y -= 0.12 * dt; apply(); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [apply]);
  const drag = useRef({ on: false, id: 0, x: 0, y: 0, moved: 0, t: 0 });
  const down = (e: React.PointerEvent) => {
    drag.current = { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
    pos.current.vx = pos.current.vy = 0; pos.current.drift = false;
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d.on || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(), dt = Math.max(1, now - d.t) / 16.67;
    d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved > 6 && !box.current?.hasPointerCapture(e.pointerId)) box.current?.setPointerCapture(e.pointerId);
    pos.current.x += dx; pos.current.y += dy; pos.current.vx = dx / dt; pos.current.vy = dy / dt;
    d.x = e.clientX; d.y = e.clientY; d.t = now; apply();
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current; if (!d.on) return; d.on = false;
    if (performance.now() - d.t > 90) { pos.current.vx = pos.current.vy = 0; }
    if (d.moved <= 6) { const t = (e.target as HTMLElement).closest<HTMLElement>("[data-i]"); if (t) onPick(Number(t.dataset.i)); }
  };
  useEffect(() => {
    const el = box.current; if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); pos.current.drift = false; pos.current.x -= e.deltaX; pos.current.y -= e.deltaY; apply(); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [apply]);
  const key = (e: React.KeyboardEvent) => {
    const k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!k) return; e.preventDefault(); pos.current.drift = false; pos.current.vx = k[0] * 14; pos.current.vy = k[1] * 14;
  };
  // one spare ring of covers all round, so a fast fling never shows an empty edge before the next render
  const cols = Math.ceil(w / TW) + 3, rows = Math.ceil(h / TH) + 3;
  const tiles: { c: number; r: number; i: number }[] = [];
  if (w) for (let r = -1; r < rows - 1; r++) for (let c = -1; c < cols - 1; c++) tiles.push({ c: cell.cx + c, r: cell.cy + r, i: at(cell.cx + c, cell.cy + r) });
  return (
    <div ref={box} className="mu-wall" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} tabIndex={0}
      aria-label="All of Lazy Jo's songs. Drag in any direction, tap a cover to open it.">
      <div ref={layer} className="mu-layer">
        {tiles.map(({ c, r, i }) => {
          const s = SONGS[i];
          return (
            <button key={`${c}:${r}`} className="mu-tile" data-i={i} style={{ transform: `translate3d(${c * TW}px, ${r * TH}px, 0)`, width: TS }}
              onKeyDown={(e) => e.key === "Enter" && onPick(i)} aria-label={s.title} tabIndex={-1}>
              <img src={A.cover(s.cover || "")} alt="" draggable={false} decoding="async" style={{ width: TS, height: TS }} />
              <span>{s.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- the covers lined up (cover flow) ---------- */
function Flow({ index, go, onOpen }: { index: number; go: (i: number) => void; onOpen?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { w } = useSize(box);
  const C = Math.max(180, Math.min(w * 0.3, 360));
  const drag = useRef({ on: false, x0: 0, dx: 0 });
  const [dx, setDx] = useState(0);
  const step = C * 0.34;
  const down = (e: React.PointerEvent) => { drag.current = { on: true, x0: e.clientX, dx: 0 }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => { if (!drag.current.on) return; drag.current.dx = e.clientX - drag.current.x0; setDx(drag.current.dx); };
  const up = (e: React.PointerEvent) => {
    if (!drag.current.on) return; drag.current.on = false;
    const d = drag.current.dx; setDx(0);
    if (Math.abs(d) < 6) { const t = (e.target as HTMLElement).closest<HTMLElement>("[data-d]"); const k = t ? Number(t.dataset.d) : 0; if (k) go(index + k); else onOpen?.(); return; }
    go(index - Math.round(d / step));
  };
  const items = [];
  const shift = dx / step;
  for (let d = -6; d <= 6; d++) {
    const s = SONGS[wrap(index + d)], e = d + shift, a = Math.abs(e), sg = Math.sign(e);
    const x = a < 1 ? e * C * 0.7 : sg * (C * 0.7 + (a - 1) * C * 0.3);
    const ry = a < 1 ? -e * 64 : -sg * 64, z = a < 1 ? -a * C * 0.55 : -C * 0.55 - (a - 1) * 10;
    items.push(
      <div key={index + d} data-d={d} className={`mu-fc ${d === 0 ? "is-mid" : ""}`}
        style={{ width: C, height: C, zIndex: 50 - Math.round(a * 2), transform: `translate3d(${x}px,0,${z}px) rotateY(${ry}deg)`, transition: drag.current.on ? "none" : undefined, opacity: a > 5.2 ? 0 : 1 }}>
        <img src={A.cover(s.cover || "")} alt={d === 0 ? `${s.title} cover` : ""} draggable={false} />
      </div>,
    );
  }
  return (
    <div ref={box} className="mu-flow" style={{ height: C * 1.32 }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="mu-flow-in" style={{ height: C }}>{items}</div>
    </div>
  );
}

/* ---------- pay what you want (same rules as the Universe) ---------- */
function BuyBox({ s, onBuy }: { s: Single; onBuy: Buy }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); }, []);
  const min = s.priceCents, sug = s.suggestedCents > min ? s.suggestedCents : min + 400;
  const [pick, setPick] = useState<number | "custom">(sug);
  const [txt, setTxt] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const custom = Math.round(parseFloat(txt.replace(",", ".")) * 100);
  const amount = pick === "custom" ? custom : pick;
  const err = pick === "custom" ? (!txt ? "" : !Number.isFinite(custom) || custom < min ? `From ${formatPrice(min)}` : custom > MAX_CENTS ? `Up to ${formatPrice(MAX_CENTS)}` : "") : "";
  const can = ok && !busy && !err && Number.isFinite(amount) && amount >= min;
  return (
    <div ref={box} className="mu-buy">
      <div className="mu-tiers" role="radiogroup" aria-label="Choose an amount">
        {[min, sug].map((t) => <button key={t} role="radio" aria-checked={pick === t} className={pick === t ? "on" : ""} onClick={() => setPick(t)}>{formatPrice(t)}{t === sug && <small>True fan</small>}</button>)}
        <button role="radio" aria-checked={pick === "custom"} className={pick === "custom" ? "on" : ""} onClick={() => setPick("custom")}>Your amount</button>
      </div>
      {pick === "custom" && (
        <label className="mu-amt"><span>€</span><input inputMode="decimal" autoFocus placeholder={(sug / 100).toFixed(2)} value={txt} onChange={(e) => setTxt(e.target.value.replace(/[^0-9.,]/g, "").slice(0, 7))} aria-label={`Your amount, from ${formatPrice(min)}`} /><em>{err || `From ${formatPrice(min)}`}</em></label>
      )}
      <label className="hm-check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>Deliver it right away. It's mine forever, and I understand I then lose my 14-day right to cancel (no refunds).</span></label>
      <button className="hm-btn is-ink is-block" disabled={!can} onClick={() => { setBusy(true); onBuy(s, amount); setTimeout(() => setBusy(false), 6000); }}>
        {busy ? "Opening secure checkout…" : <>Buy · {Number.isFinite(amount) && amount >= min ? formatPrice(amount) : formatPrice(min)}</>}
      </button>
      <p className="hm-small">WAV download, in your room forever. Paid securely with Stripe.</p>
    </div>
  );
}

/* ---------- the Music view ---------- */
export function MusicView({ onClose, onBuy, hasRoom, startId }: { onClose: () => void; onBuy: Buy; hasRoom: boolean; startId?: string | null }) {
  // ?music=<song id> (e.g. back from a cancelled checkout) opens straight on that song
  const [index, setIndex] = useState<number | null>(() => { const i = startId ? SONGS.findIndex((x) => x.id === startId) : -1; return i >= 0 ? i : null; });
  const [buying, setBuying] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = useCallback(() => { audio.current?.pause(); setPlaying(false); }, []);
  useEffect(() => () => { audio.current?.pause(); }, []);
  useEffect(() => { stop(); setBuying(false); setNote(""); }, [index, stop]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (index != null) setIndex(null); else onClose(); }
      if (index != null && (e.target as HTMLElement)?.tagName !== "INPUT") { if (e.key === "ArrowLeft") setIndex((i) => (i ?? 0) - 1); if (e.key === "ArrowRight") setIndex((i) => (i ?? 0) + 1); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [index, onClose]);
  const s = index == null ? null : SONGS[wrap(index)];
  const src = s ? (A.preview ? A.songPreview(s) : s.previewUrl) : null;
  const play = () => {
    if (!s) return;
    if (playing) { stop(); return; }
    if (!src) { setNote(A.preview ? "The preview plays on the site." : "Preview drops on release."); return; }
    if (!audio.current) {
      const a = new Audio(); audio.current = a;
      a.addEventListener("timeupdate", () => { if (a.currentTime >= PREVIEW_SECONDS) { a.pause(); setPlaying(false); } });
      a.addEventListener("ended", () => setPlaying(false));
      a.addEventListener("error", () => { setPlaying(false); setNote("That preview won't play right now."); });
    }
    audio.current.src = src; audio.current.currentTime = 0;
    void audio.current.play().then(() => setPlaying(true)).catch(() => setNote("Tap play again to listen."));
  };
  const status = !s ? "" : s.gift ? "gift" : s.forSale === false ? "soon" : "sale";
  return (
    <div className={`mu ${s ? "is-flow" : ""}`} role="dialog" aria-modal="true" aria-label="Music">
      <header className="mu-top">
        <h2 className="hm-card-t">Music</h2>
        <div className="mu-top-r">
          {hasRoom && <a className="hm-btn is-ghost mu-sm" href={`${SITE}/lazyjo/room/`} {...ext}>My room</a>}
          <a className="hm-btn is-ghost mu-sm" href={`${SITE}/lazyjo/?src=home`} {...ext}>Explore the Universe</a>
          <button className="hm-x" onClick={onClose} aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
      </header>
      {!s && <Wall onPick={(i) => setIndex(i)} />}
      {!s && <p className="mu-hint">Drag in any direction · tap a cover</p>}
      {s && index != null && (
        <div className="mu-stage">
          <button className="mu-back" onClick={() => setIndex(null)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>All covers</button>
          <Flow index={index} go={setIndex} onOpen={play} />
          <div className="mu-info" key={s.id}>
            <h3 className="mu-title">{s.title}</h3>
            <p className="mu-meta">{s.track ? `JAVEDA · track ${s.track} · ${s.year}` : `Single · ${s.year}`}</p>
            <div className="mu-acts">
              <button className={`mu-play ${playing ? "is-on" : ""}`} onClick={play} aria-label={playing ? "Pause the preview" : "Play the preview"}>
                {playing ? <svg width="20" height="20" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>}
              </button>
              {status === "sale" && <button className={`hm-btn ${buying ? "is-ghost" : "is-ink"}`} onClick={() => setBuying((b) => !b)} aria-expanded={buying}>{buying ? "Close" : <>Buy · from {formatPrice(s.priceCents)}</>}</button>}
              {status === "soon" && <a className="hm-btn is-ink" href={`${SITE}/javeda/?src=home`} {...ext}>Play it in JAVEDA</a>}
              {status === "gift" && <span className="mu-gift">Free gift with your first record</span>}
              <a className="hm-btn is-ghost" href={`${SITE}/lazyjo/?single=${s.id}&src=home`} {...ext}>See it in the Universe</a>
            </div>
            {status === "soon" && <p className="hm-small">Not for sale yet: the studio file is on its way.</p>}
            {note && <p className="hm-small">{note}</p>}
            {buying && status === "sale" && <BuyBox s={s} onBuy={onBuy} />}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- back from Stripe: the record lands ---------- */
export interface Delivery { title: string; singleId?: string; url?: string; status: "ready" | "pending"; supporterNo?: number | null; records?: number | null; name?: string | null; message?: string }
export function Landed({ d, onClose }: { d: Delivery | "loading" | { error: string }; onClose: () => void }) {
  const s = typeof d === "object" && "singleId" in d ? SONGS.find((x) => x.id === d.singleId) : undefined;
  return (
    <div className="hm-veil" role="dialog" aria-modal="true" aria-label="Your record">
      <div className="hm-card mu-landed">
        {d === "loading" ? <p className="hm-p">Checking your purchase…</p> : "error" in d ? (
          <><h3 className="hm-h3">We couldn't check that purchase</h3><p className="hm-p">{d.error}. The email from Stripe has your receipt, and your record also comes by email.</p><button className="hm-btn is-ink" onClick={onClose}>OK</button></>
        ) : (
          <>
            <p className="mu-yours">It's yours</p>
            <div className="mu-landed-art">{s && <span className="hm-disc is-spin" aria-hidden="true"><img src={A.cover(s.cover || "")} alt="" /></span>}{s && <img className="hm-cover" src={A.cover(s.cover || "")} alt="" />}</div>
            <h3 className="hm-h3">{d.title}</h3>
            <p className="hm-p">{d.name ? `Thank you, ${d.name}. ` : "Thank you. "}{d.supporterNo ? `Supporter #${d.supporterNo}` : ""}{d.records ? ` · ${d.records} record${d.records > 1 ? "s" : ""}` : ""}</p>
            <div className="mu-acts">
              {d.status === "ready" && d.url ? <a className="hm-btn is-ink" href={d.url}>Download the WAV</a> : <span className="hm-small">{d.message || "Your download link is on its way by email."}</span>}
              <a className="hm-btn is-ink" href={`${SITE}/lazyjo/room/`} {...ext}>Open my room</a>
              <a className="hm-btn is-ghost" href={`${SITE}/lazyjo/?src=home`} {...ext}>Explore the Universe</a>
            </div>
            <button className="hm-x mu-landed-x" onClick={onClose} aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          </>
        )}
      </div>
    </div>
  );
}
