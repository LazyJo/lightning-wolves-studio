import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ownDomain, joInAddress } from "./domain";
import { JOIN_CONSENT_TEXT } from "../lazyjo/catalog";
import { saveRoom, roomToken } from "../lazyjo/room/roomStore";
import { A } from "./assets";
import { MusicView, Landed, type Delivery } from "./Music";
import { ShopView } from "./Shop";
import { PixelUfo } from "./Ufo";
import "./home.css";

/* The homepage (Jo 2026-12-29, after his reference video of an album site that is "one screen"):
   - a first-visit intro: a lightning charge counts up and a bolt lets you in;
   - the pack page: white studio, giant LIGHTNING WOLVES, the three wolves faint behind it, a small menu at the bottom
     (the artists: Lazy Jo open, Zirka + Rosakay "soon"; then Videos, Shop -> /merch, Contact);
   - Lazy Jo's page (?a=lazy-jo): his music videos cut together behind a giant LAZY JO that flips colour with every cut,
     and his own menu (Music, Videos, Shop, Join, Links), each a card over the video without leaving the page.
   White by default, night mode with the moon button (localStorage lw-home-theme). */

type Theme = "light" | "dark";
type CardId = "music" | "videos" | "shop" | "join" | "links" | "contact" | "book" | "collab";

const SITE = A.preview ? "https://lightningwolves.studio" : "";
const ext = A.preview ? { target: "_blank", rel: "noopener" } : {};
const NEW_TAB = { target: "_blank", rel: "noopener" };

const LINKS = {
  javeda: `${SITE}/javeda/?src=home`,
  universe: `${SITE}/lazyjo/?src=home`,
  single: (id: string) => `${SITE}/lazyjo/?single=${id}&src=home`,
  merch: `${SITE}/merch?src=home`,
  joMerch: `${SITE}/merch?w=lazy-jo&src=home`,
  product: (id: string) => `${SITE}/merch?w=lazy-jo&p=${id}&src=home`,
  spotify: "https://open.spotify.com/artist/1gxwDVgOKYnTA3iq2CjLtM",
  youtube: "https://www.youtube.com/@lazyjo_",
  instagram: "https://instagram.com/lazyjo_",
  discord: "https://discord.gg/SES7XPJvBH",
};

const ARTISTS = [
  { id: "lazy-jo", name: "Lazy Jo", rgb: "255,200,0", open: true },
  { id: "zirka", name: "Zirka", rgb: "168,0,255", open: false },
  { id: "rosakay", name: "Rosakay", rgb: "240,130,16", open: false },
];

/** the reel: 6 cuts of CUT seconds, in this order (Jo 2026-12-30: no live clip, it isn't HD) */
const CUT = 2.4;
const REEL = [
  { id: "stay-up", title: "Stay Up" }, { id: "la-vibe", title: "LA Vibe" },
  { id: "feel-like-that", title: "Feel Like That" }, { id: "peace-inside", title: "Peace Inside" },
  { id: "fall-in-love-again", title: "Fall In Love Again" }, { id: "rollercoaster", title: "Rollercoaster" },
];

/** the Videos card: the clips we have, newest first; yt = the full video on YouTube */
const VIDEOS = [
  { id: "stay-up", title: "Stay Up", yt: "4XSHt9UaoD4" }, { id: "la-vibe", title: "LA Vibe", yt: "EFxrVS2EFXQ" },
  { id: "fall-in-love-again", title: "Fall In Love Again", yt: "_OcgGxtTYEk" }, { id: "peace-inside", title: "Peace Inside", yt: "RDpj1UPAL8E" },
  { id: "feel-like-that", title: "Feel Like That", yt: "jSx8Krl7kMw" }, { id: "rollercoaster", title: "Rollercoaster", yt: "4Wy0-a5CMYg" },
];

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

/* ---------- icons ---------- */
const I = {
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  sun: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  arrow: <path d="M7 17L17 7M9 7h8v8" />,
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />,
  pause: <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none" />,
  spotify: <><circle cx="12" cy="12" r="9.5" /><path d="M7.5 9.6c3-.9 6.4-.6 9 .9M8 12.6c2.5-.7 5.1-.4 7.2.8M8.6 15.4c2-.5 3.9-.3 5.6.6" /></>,
  youtube: <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor" stroke="none" /></>,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.9" /><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none" /></>,
  discord: <><path d="M7.5 7.5c3-1.3 6-1.3 9 0 1.6 2.4 2.3 5 2 7.8-1.3 1-2.6 1.6-4 2l-.9-1.6M7.5 7.5c-1.6 2.4-2.3 5-2 7.8 1.3 1 2.6 1.6 4 2l.9-1.6M8.3 15c2.5 1.1 4.9 1.1 7.4 0" /><circle cx="9.6" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="14.4" cy="12" r="1" fill="currentColor" stroke="none" /></>,
  record: <><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r=".6" fill="currentColor" /></>,
  bolt: <path d="M13.5 2L5 13.5h6L9.5 22 19 9.5h-6z" fill="currentColor" stroke="none" />,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3.8 7l8.2 6 8.2-6" /></>,
};
function Icon({ name, size = 20 }: { name: keyof typeof I; size?: number }) {
  return <svg className="hm-ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[name]}</svg>;
}

/* ---------- intro: the charge ---------- */
const CHARGE_TOP = 300, SEGS = 10;
function Intro({ onDone }: { onDone: () => void }) {
  const [v, setV] = useState(0);
  const [phase, setPhase] = useState<"charge" | "strike" | "out">("charge");
  const done = useRef(false);
  const finish = useCallback(() => { if (done.current) return; done.current = true; setPhase("out"); setTimeout(onDone, 520); }, [onDone]);
  useEffect(() => {
    if (reduced()) { setV(CHARGE_TOP); const t = setTimeout(finish, 700); return () => clearTimeout(t); }
    const t0 = performance.now(), D = 2300; let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / D), e = p * p * (3 - 2 * p); // builds, then settles at full
      setV(Math.round(e * CHARGE_TOP));
      if (p < 1) raf = requestAnimationFrame(tick);
      else { setPhase("strike"); setTimeout(finish, 560); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finish]);
  const lit = Math.round((v / CHARGE_TOP) * SEGS);
  return (
    <div className={`hm-intro is-${phase}`} role="dialog" aria-label="Lightning Wolves" aria-live="polite">
      <div className="hm-intro-in">
        <p className="hm-eyebrow"><span className="hm-dot" /> Charging</p>
        <div className="hm-charge"><span className="hm-charge-n">{String(v).padStart(3, "0")}</span><span className="hm-charge-u">MV</span></div>
        <div className="hm-gauge" aria-hidden="true">
          {Array.from({ length: SEGS }, (_, i) => <span key={i} className={`${i < lit ? "on" : ""} ${i >= SEGS - 2 ? "hot" : ""}`}><i />{i}</span>)}
        </div>
      </div>
      <svg className="hm-strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M55 -2 L47 30 L56 31 L42 62 L52 63 L38 102" /></svg>
      <button className="hm-skip" onClick={finish}>Skip</button>
    </div>
  );
}

/* ---------- night sky: a far bolt now and then, in a wolf's colour ---------- */
function NightSky({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!on || !cv || reduced()) return;
    const c = cv.getContext("2d")!; let raf = 0, next = performance.now() + 1400;
    type B = { pts: [number, number][]; rgb: string; t0: number };
    let bolt: B | null = null;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; };
    size(); addEventListener("resize", size);
    const make = (): B => {
      const W = cv.width, H = cv.height, x0 = W * (0.12 + Math.random() * 0.76), pts: [number, number][] = [[x0, -10]];
      let x = x0, y = 0; const end = H * (0.45 + Math.random() * 0.35);
      while (y < end) { y += H * (0.03 + Math.random() * 0.05); x += (Math.random() - 0.5) * W * 0.06; pts.push([x, y]); }
      return { pts, rgb: ARTISTS[Math.floor(Math.random() * 3)].rgb, t0: performance.now() };
    };
    const loop = (t: number) => {
      c.clearRect(0, 0, cv.width, cv.height);
      if (!bolt && t > next) bolt = make();
      if (bolt) {
        const age = (t - bolt.t0) / 700;
        if (age >= 1) { bolt = null; next = t + 3500 + Math.random() * 4500; }
        else {
          const a = age < 0.08 ? 1 : (1 - age) * (Math.random() < 0.85 ? 1 : 0.4);
          c.fillStyle = `rgba(${bolt.rgb},${0.05 * a})`; c.fillRect(0, 0, cv.width, cv.height);
          c.lineJoin = "round"; c.lineCap = "round";
          for (const [w, al] of [[14, 0.12], [5, 0.35], [1.6, 0.95]] as const) {
            c.strokeStyle = w < 2 ? `rgba(255,255,255,${al * a})` : `rgba(${bolt.rgb},${al * a})`; c.lineWidth = w * (devicePixelRatio || 1);
            c.beginPath(); bolt.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, [on]);
  return <canvas ref={ref} className="hm-sky" aria-hidden="true" />;
}

/* ---------- a card over the page ---------- */
function Sheet({ title, onClose, children, size = "", label }: { title: ReactNode; onClose: () => void; children: ReactNode; size?: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>(".hm-x")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>("button,a[href],input,select,textarea,video[controls]")].filter((n) => !n.hasAttribute("disabled"));
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="hm-veil" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} className={`hm-card ${size}`} role="dialog" aria-modal="true" aria-label={label}>
        <header className="hm-card-h"><h2 className="hm-card-t">{title}</h2><button className="hm-x" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button></header>
        <div className="hm-card-b">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Videos (Jo 2026-12-30: "all HD premium") ----------
   The full videos play from YouTube in HD; before you press play the player shows an HD still. A video without a YouTube
   upload plays its 1080p clip (scripts/upload-home-reel.js on Jo's PC), or the old 720p loop until that exists. */
function VideosCard({ onClose }: { onClose: () => void }) {
  const [cur, setCur] = useState(VIDEOS[0]);
  const [on, setOn] = useState(false);
  const [low, setLow] = useState(false);
  const pick = (v: typeof VIDEOS[number]) => { setCur(v); setOn(false); setLow(false); };
  const yt = cur.yt && !A.preview;
  return (
    <Sheet title="Videos" label="Music videos" onClose={onClose} size="is-wide">
      <div className="hm-player">
        {on && yt
          ? <iframe src={`https://www.youtube-nocookie.com/embed/${cur.yt}?autoplay=1&rel=0&playsinline=1&modestbranding=1&vq=hd1080`} title={cur.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          : on
            ? <video key={cur.id + (low ? "l" : "h")} src={low || A.preview ? A.clips[cur.id] : A.hd(cur.id)} onError={() => setLow(true)} autoPlay playsInline controls />
            : (
              <button className="hm-poster" onClick={() => setOn(true)} aria-label={`Play ${cur.title}`}>
                <img key={cur.id} src={A.posterHd(cur.id)} onError={(e) => { const i = e.currentTarget; if (!i.dataset.low) { i.dataset.low = "1"; i.src = A.poster(cur.id); } }} alt="" />
                <span className="hm-bigplay"><Icon name="play" size={30} /></span>
                <span className="hm-hd">HD</span>
              </button>
            )}
      </div>
      <div className="hm-player-cap">
        <div><strong>{cur.title}</strong><span>{cur.yt ? "Official video · full · HD" : cur.id === "live" ? "Lazy Jo live · HD" : "Official video · HD clip"}</span></div>
        {cur.yt && <a className="hm-btn is-light" href={`https://www.youtube.com/watch?v=${cur.yt}`} {...NEW_TAB}><Icon name="youtube" size={16} />On YouTube</a>}
      </div>
      {A.preview && on && <p className="hm-small">In this preview a short low-res clip plays. On the site the full video plays in HD.</p>}
      <div className="hm-thumbs">
        {VIDEOS.map((v) => (
          <button key={v.id} className={`hm-vt ${v.id === cur.id ? "on" : ""}`} onClick={() => pick(v)} aria-pressed={v.id === cur.id}>
            <img src={A.poster(v.id)} alt="" loading="lazy" />
            <span>{v.title}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/* ---------- Shop: buy right here (Shop.tsx) ---------- */
function ShopCard({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Shop" label="Shop" onClose={onClose} size="is-wide">
      <ShopView />
      <a className="hm-strip" href={LINKS.universe} {...ext}>
        <Icon name="record" size={22} />
        <span><strong>Own the records</strong>Every song, from €0.99, in Music or in Lazy Jo's Universe</span>
        <Icon name="arrow" size={18} />
      </a>
    </Sheet>
  );
}

/* ---------- Join (Lazy Jo's fan list, double opt-in) ---------- */
function JoinCard({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [ok, setOk] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok || !email.includes("@")) return;
    setState("busy");
    if (A.preview) { setTimeout(() => setState("done"), 600); return; }
    try {
      const r = await fetch("/api/lazyjo/fans", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent: true, consentText: JOIN_CONSENT_TEXT, source: "home" }) });
      setState(r.ok ? "done" : "error");
      if (r.ok) store.set("lj-fan", "1");
    } catch { setState("error"); }
  };
  return (
    <Sheet title="Join" label="Join Lazy Jo's list" onClose={onClose} size="is-wide">
      <div className="hm-join">
        <div className="hm-join-pic">
          <img src={A.joinPhoto} alt="Lazy Jo on stage in a Stay Up tee" />
          <div className="hm-note"><span className="hm-note-a">Lazy Jo</span><span>New music just dropped. You heard it first ⚡</span></div>
        </div>
        {state === "done" ? (
          <div className="hm-join-f">
            <h3 className="hm-h3">Check your inbox</h3>
            <p className="hm-p">Tap the link in the email to confirm. Then you're on the list for every drop.</p>
          </div>
        ) : (
          <form className="hm-join-f" onSubmit={send}>
            <h3 className="hm-h3">Get the next drop first</h3>
            <p className="hm-p">Leave your email. You'll hear from Lazy Jo when new music, merch or shows go live. No spam.</p>
            <label className="hm-field"><span className="hm-sr">Email</span><Icon name="mail" size={18} /><input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <button className="hm-btn is-ink is-block" disabled={!ok || state === "busy"}>{state === "busy" ? "Joining…" : "Join the list"}</button>
            <label className="hm-check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>{JOIN_CONSENT_TEXT}</span></label>
            {state === "error" && <p className="hm-small hm-warn">That didn't go through. Try again in a moment.</p>}
          </form>
        )}
      </div>
    </Sheet>
  );
}

/* ---------- Links ---------- */
function LinksCard({ onClose }: { onClose: () => void }) {
  const rows: { icon: keyof typeof I; label: string; sub: string; href: string; site?: boolean }[] = [
    { icon: "instagram", label: "Instagram", sub: "@lazyjo_", href: LINKS.instagram },
    { icon: "youtube", label: "YouTube", sub: "@lazyjo_", href: LINKS.youtube },
    { icon: "spotify", label: "Spotify", sub: "Lazy Jo", href: LINKS.spotify },
    { icon: "discord", label: "Discord", sub: "The Lightning Wolves server", href: LINKS.discord },
    { icon: "bolt", label: "JAVEDA", sub: "The album you play", href: LINKS.javeda, site: true },
    { icon: "record", label: "Lazy Jo's Universe", sub: "Own the songs", href: LINKS.universe, site: true },
  ];
  return (
    <Sheet title="Links" label="Links" onClose={onClose}>
      <ul className="hm-links">
        {rows.map((r) => (
          <li key={r.label}><a href={r.href} {...(r.site ? ext : NEW_TAB)}><span className="hm-round"><Icon name={r.icon} /></span><span className="hm-lk"><strong>{r.label}</strong>{r.sub}</span><Icon name="arrow" size={18} /></a></li>
        ))}
      </ul>
    </Sheet>
  );
}

/* ---------- Contact (pack page) ---------- */
const TOPICS = ["Press", "My album as a game", "Something else"];
function ContactCard({ onClose }: { onClose: () => void }) {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [f, setF] = useState({ name: "", email: "", msg: "", website: "" });
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setState("busy");
    if (A.preview) { setTimeout(() => setState("done"), 600); return; }
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, topic }) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  };
  return (
    <Sheet title="Contact" label="Contact us" onClose={onClose}>
      {state === "done" ? (
        <div className="hm-done"><span className="hm-round is-big"><Icon name="bolt" size={26} /></span><h3 className="hm-h3">Message sent</h3><p className="hm-p">Thanks, {f.name.split(" ")[0] || "friend"}. We read every message and answer from our own inbox.</p></div>
      ) : (
        <form className="hm-form" onSubmit={send}>
          <p className="hm-p">Press, or you're an artist and want your album turned into a game: tell us. Booking Lazy Jo? Use Book.</p>
          <div className="hm-chips" role="radiogroup" aria-label="What is it about?">
            {TOPICS.map((t) => <button type="button" key={t} role="radio" aria-checked={topic === t} className={topic === t ? "on" : ""} onClick={() => setTopic(t)}>{t}</button>)}
          </div>
          <div className="hm-two">
            <label className="hm-field"><span className="hm-sr">Name</span><input required autoComplete="name" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="hm-field"><span className="hm-sr">Email</span><input type="email" required autoComplete="email" autoCapitalize="none" placeholder="you@email.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          </div>
          <label className="hm-field is-area"><span className="hm-sr">Message</span><textarea required rows={4} placeholder={topic === "My album as a game" ? "Your artist name, the album and a link to it" : "Your message"} value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} /></label>
          {/* spam trap: people never see or fill this */}
          <input className="hm-sr" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
          <button className="hm-btn is-ink is-block" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send"}</button>
          {state === "error" && <p className="hm-small hm-warn">That didn't go through. Try again in a moment.</p>}
        </form>
      )}
    </Sheet>
  );
}

/* ---------- Book Lazy Jo + Collabs & brands (Jo 2026-12-31) ----------
   Two short forms on the contact route (`kind` + `details`): shows from €400 for 30-60 min, travel and sound outside the
   area extra; features and brand deals have their own form. Jo answers each one from his inbox, nothing is paid here. */
type Ask = { q: string; key: string; opts: string[] };
/* Jo's feature-request folders (Google Drive, 2026-12-31): one for professional artists/labels, one for independent artists. */
const FEATURE_INFO: Record<string, string> = {
  "Professional artist / label": "https://drive.google.com/drive/folders/1zjOuqUvek3zTEXKb2OBber6AAMsifq-vPgIYYERC5DwbuX-wtTywXThRyI5UkaYPIlrwoAWQ",
  "Independent artist": "https://drive.google.com/drive/folders/1mFijSGn0fxnVxPJJFqEPq9CpdWNch4KGqd6VlzxyAkuquQu-FtIf61r2nTLLrbb4wU6B6jYs",
};
const WHO = Object.keys(FEATURE_INFO);
function RequestCard({ kind, onClose }: { kind: "book" | "collab"; onClose: () => void }) {
  const book = kind === "book";
  const TYPES = book ? ["Live show / festival", "Private event"] : ["Feature / collab", "Brand deal / content"];
  const ASKS: Ask[] = book ? [
    { q: "Expected crowd", key: "Crowd", opts: ["Under 100", "100–300", "300–1,000", "1,000+"] },
    { q: "Set length", key: "Set", opts: ["30 min", "45 min", "60 min", "Longer"] },
  ] : [];
  const [topic, setTopic] = useState(TYPES[0]);
  const [who, setWho] = useState(WHO[0]);
  const feature = !book && topic === "Feature / collab";
  const [pick, setPick] = useState<Record<string, string>>({});
  const [f, setF] = useState({ name: "", email: "", msg: "", website: "", date: "", city: "", venue: "", link: "", when: "" });
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setState("busy");
    const details: Record<string, string> = book
      ? { Date: f.date, City: f.city, "Venue / event": f.venue, ...pick }
      : { ...(feature ? { Artist: who } : {}), Link: f.link, Timing: f.when };
    if (A.preview) { setTimeout(() => setState("done"), 600); return; }
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.name, email: f.email, msg: f.msg, website: f.website, topic, kind, details }) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  };
  const title = book ? "Book Lazy Jo" : "Collabs & brands";
  return (
    <Sheet title={title} label={title} onClose={onClose}>
      {state === "done" ? (
        <div className="hm-done"><span className="hm-round is-big"><Icon name="bolt" size={26} /></span><h3 className="hm-h3">Request sent</h3><p className="hm-p">Thanks, {f.name.split(" ")[0] || "friend"}. Lazy Jo reads every request and answers personally, usually within a few days.</p></div>
      ) : (
        <form className="hm-form" onSubmit={send}>
          {book
            ? <p className="hm-p"><strong>Shows from €400</strong> (30–60 min). Travel and sound outside the area are extra.</p>
            : <p className="hm-p">A feature on your song, or a campaign for your brand: tell Lazy Jo what you have in mind.</p>}
          <div className="hm-chips" role="radiogroup" aria-label={book ? "Type of event" : "What is it?"}>
            {TYPES.map((t) => <button type="button" key={t} role="radio" aria-checked={topic === t} className={topic === t ? "on" : ""} onClick={() => setTopic(t)}>{t}</button>)}
          </div>
          {book ? (<>
            <div className="hm-two">
              <label className="hm-field"><span className="hm-fl">Date</span><input type="date" required value={f.date} onChange={set("date")} /></label>
              <label className="hm-field"><span className="hm-sr">City</span><input required autoComplete="address-level2" placeholder="City" value={f.city} onChange={set("city")} /></label>
            </div>
            <label className="hm-field"><span className="hm-sr">Venue or event</span><input placeholder="Venue or event name" value={f.venue} onChange={set("venue")} /></label>
            {ASKS.map((a) => (
              <div key={a.key}>
                <p className="hm-q">{a.q}</p>
                <div className="hm-chips" role="radiogroup" aria-label={a.q}>
                  {a.opts.map((o) => <button type="button" key={o} role="radio" aria-checked={pick[a.key] === o} className={pick[a.key] === o ? "on" : ""} onClick={() => setPick({ ...pick, [a.key]: o })}>{o}</button>)}
                </div>
              </div>
            ))}
          </>) : (<>
            {feature && (<div>
              <p className="hm-q">Who are you?</p>
              <div className="hm-chips" role="radiogroup" aria-label="Who are you?">
                {WHO.map((w) => <button type="button" key={w} role="radio" aria-checked={who === w} className={who === w ? "on" : ""} onClick={() => setWho(w)}>{w}</button>)}
              </div>
              <a className="hm-row hm-info" href={FEATURE_INFO[who]} {...NEW_TAB}><Icon name="record" size={20} /><span><b>How features work</b><small>{who === WHO[0] ? "For professionals" : "For independent artists"} · read this first</small></span><Icon name="arrow" size={16} /></a>
            </div>)}
            <label className="hm-field"><span className="hm-sr">Link</span><input type="url" inputMode="url" autoCapitalize="none" placeholder={topic === "Feature / collab" ? "Link to your song or demo" : "Your brand's website or Instagram"} value={f.link} onChange={set("link")} /></label>
            <label className="hm-field"><span className="hm-sr">Timing</span><input placeholder="When do you need it?" value={f.when} onChange={set("when")} /></label>
          </>)}
          <div className="hm-two">
            <label className="hm-field"><span className="hm-sr">Name</span><input required autoComplete="name" placeholder="Your name" value={f.name} onChange={set("name")} /></label>
            <label className="hm-field"><span className="hm-sr">Email</span><input type="email" required autoComplete="email" autoCapitalize="none" placeholder="you@email.com" value={f.email} onChange={set("email")} /></label>
          </div>
          <label className="hm-field is-area"><span className="hm-sr">Message</span><textarea required={!book} rows={3} placeholder={book ? "Anything else? (optional)" : "Tell us about it"} value={f.msg} onChange={set("msg")} /></label>
          <input className="hm-sr" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} />
          <button className="hm-btn is-ink is-block" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send request"}</button>
          {state === "error" && <p className="hm-small hm-warn">That didn't go through. Try again in a moment.</p>}
        </form>
      )}
    </Sheet>
  );
}

/* ---------- the page ---------- */
function useTheme(): [Theme, () => void] {
  const [t, setT] = useState<Theme>(() => (store.get("lw-home-theme") === "dark" ? "dark" : "light"));
  useEffect(() => {
    store.set("lw-home-theme", t);
    const bg = t === "dark" ? "#07080d" : "#f3f3f1";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
    if (!A.preview) { document.documentElement.style.background = bg; document.body.style.background = bg; }
  }, [t]);
  return [t, () => setT((x) => (x === "dark" ? "light" : "dark"))];
}

const readView = () => (joInAddress(new URLSearchParams(location.search)) ? "jo" : "pack");

export default function Home() {
  const [theme, flip] = useTheme();
  const [intro, setIntro] = useState(() => new URLSearchParams(location.search).has("intro") || (!store.get("lw-home-intro") && readView() === "pack"));
  const [view, setView] = useState<"pack" | "jo">(readView);
  const [card, setCard] = useState<CardId | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [musicAt, setMusicAt] = useState<string | null>(null);
  // back from Stripe after buying a song in Music (?purchase=success&session_id=): the record lands here
  const [landed, setLanded] = useState<Delivery | "loading" | { error: string } | null>(() => (new URLSearchParams(location.search).get("purchase") === "success" ? "loading" : null));
  useEffect(() => {
    const q = new URLSearchParams(location.search), sid = q.get("session_id");
    if (q.get("music") != null) { setMusicAt(q.get("music")); setCard("music"); }
    if (q.get("purchase") !== "success" || !sid) return;
    let tries = 0;
    const load = () => fetch(`/api/lazyjo/download?session_id=${encodeURIComponent(sid)}`).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (r.status === 402 && tries++ < 5) { setTimeout(load, 1500); return; } // the payment is still settling
      if (!r.ok) { setLanded({ error: d.error || "Something went wrong" }); return; }
      saveRoom(d.roomToken, d.records); setLanded(d as Delivery);
    }).catch(() => setLanded({ error: "No connection" }));
    load();
    const u = new URL(location.href); ["purchase", "session_id", "music"].forEach((k) => u.searchParams.delete(k));
    try { history.replaceState(null, "", u); } catch { /* sandboxed preview */ }
  }, []);
  // a song bought here: Stripe, then back to this page (server.js: back = 'home')
  const buy = useCallback(async (s: { id: string }, cents: number) => {
    if (A.preview) { setToast("In this preview checkout doesn't open. On the site this goes to Stripe."); return; }
    try {
      const r = await fetch("/api/lazyjo/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ singleId: s.id, amountCents: cents, src: "home", back: "home" }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) { location.assign(d.url); return; }
      setToast(d.error || "Checkout didn't open. Try again in a minute.");
    } catch { setToast("No connection. Try again."); }
  }, []);

  useEffect(() => { const pop = () => { setView(readView()); setCard(null); }; addEventListener("popstate", pop); return () => removeEventListener("popstate", pop); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    document.title = view === "jo" ? "Lazy Jo · Lightning Wolves" : "Lightning Wolves";
    // Lazy Jo's page is its own page for Google (it's in the sitemap), so it gets its own canonical address
    const url = "https://lightningwolves.studio/" + (view === "jo" ? "?a=lazy-jo" : "");
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", url);
  }, [view]);

  const go = (v: "pack" | "jo") => {
    const u = new URL(location.href);
    // on Lazy Jo's own domain his page is the clean "/" and the pack page carries ?a=pack (home/domain.ts)
    if (ownDomain()) { if (v === "pack") u.searchParams.set("a", "pack"); else u.searchParams.delete("a"); }
    else if (v === "jo") u.searchParams.set("a", "lazy-jo"); else u.searchParams.delete("a");
    u.searchParams.delete("intro");
    try { history.pushState(null, "", u); } catch { /* sandboxed preview */ }
    setCard(null); setView(v); scrollTo(0, 0);
  };
  const openJo = () => {
    if (leaving) return;
    setHot("lazy-jo");
    if (reduced()) { go("jo"); return; }
    setLeaving(true);
    setTimeout(() => { go("jo"); setLeaving(false); setHot(null); }, 650);
  };
  const endIntro = useCallback(() => { store.set("lw-home-intro", "1"); setIntro(false); }, []);
  const close = useCallback(() => setCard(null), []);

  return (
    <div className={`hm is-${theme} ${view === "jo" ? "on-jo" : "on-pack"}`}>
      {view === "pack" ? (
        <section className={`hm-pack ${leaving ? "is-leaving" : ""} ${intro ? "is-wait" : ""}`} aria-label="Lightning Wolves">
          <NightSky on={theme === "dark"} />
          <header className="hm-top">
            <span className="hm-logo" role="img" aria-label="Lightning Wolves" style={{ WebkitMaskImage: `url(${A.mark})`, maskImage: `url(${A.mark})` }} />
            <button className="hm-mode" onClick={flip} aria-label={theme === "dark" ? "Day mode" : "Night mode"}><Icon name={theme === "dark" ? "sun" : "moon"} size={18} /></button>
          </header>
          <div className="hm-stage">
            <div className="hm-wolves" data-hot={hot ?? ""} aria-hidden="true">
              {ARTISTS.map((a, i) => <img key={a.id} className={`hm-wolf w${i} ${hot === a.id ? "is-hot" : ""}`} src={A.wolves[a.id]} alt="" style={{ "--rgb": a.rgb } as React.CSSProperties} />)}
            </div>
            <h1 className="hm-title"><span>Lightning</span><span>Wolves</span></h1>
          </div>
          <nav className="hm-menu is-top" aria-label="Lightning Wolves">
            <div className="hm-artists" onMouseLeave={() => setHot(null)}>
              <span className="hm-menu-l">Artists</span>
              {ARTISTS.map((a) => (
                <button key={a.id} className={`hm-artist ${a.open ? "" : "is-soon"}`} style={{ "--rgb": a.rgb } as React.CSSProperties}
                  aria-disabled={!a.open} onMouseEnter={() => setHot(a.id)} onFocus={() => setHot(a.id)} onBlur={() => setHot(null)}
                  onClick={() => (a.open ? openJo() : (setHot(a.id), setToast(`${a.name}'s page opens soon`)))}>
                  <i className="hm-adot" />{a.name}{!a.open && <small>Soon</small>}
                </button>
              ))}
            </div>
            <span className="hm-sep" aria-hidden="true" />
            <div className="hm-more">
              <button onClick={() => setCard("videos")}>Videos</button>
              <a href={LINKS.merch} {...ext}>Shop</a>
              <button onClick={() => setCard("book")}>Book</button>
              <button onClick={() => setCard("collab")}>Collabs</button>
              <button onClick={() => setCard("contact")}>Contact</button>
            </div>
          </nav>
        </section>
      ) : (
        <JoPage theme={theme} flip={flip} back={() => go("pack")} open={setCard} card={card} />
      )}

      {card === "music" && <MusicView onClose={() => { setMusicAt(null); close(); }} onBuy={buy} hasRoom={!!roomToken()} startId={musicAt} />}
      {card === "videos" && <VideosCard onClose={close} />}
      {card === "shop" && <ShopCard onClose={close} />}
      {card === "join" && <JoinCard onClose={close} />}
      {card === "links" && <LinksCard onClose={close} />}
      {card === "contact" && <ContactCard onClose={close} />}
      {card === "book" && <RequestCard kind="book" onClose={close} />}
      {card === "collab" && <RequestCard kind="collab" onClose={close} />}
      {landed && <Landed d={landed} onClose={() => setLanded(null)} />}
      {toast && <div className="hm-toast" role="status">{toast}</div>}
      {intro && <Intro onDone={endIntro} />}
    </div>
  );
}

/* ---------- Lazy Jo's page ---------- */
function JoPage({ theme, flip, back, open, card }: { theme: Theme; flip: () => void; back: () => void; open: (c: CardId) => void; card: CardId | null }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [cut, setCut] = useState(0);
  const [tall, setTall] = useState(() => typeof matchMedia === "function" && matchMedia("(max-aspect-ratio: 4/5)").matches);
  useEffect(() => {
    const m = matchMedia("(max-aspect-ratio: 4/5)"); const f = () => setTall(m.matches);
    m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, []);
  useEffect(() => {
    const v = vid.current; if (!v) return;
    let raf = 0;
    const tick = () => { setCut(Math.min(REEL.length - 1, Math.floor((v.currentTime || 0) / CUT))); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tall]);
  // pause the reel behind a card (saves the phone's battery, the card may play its own sound)
  useEffect(() => { const v = vid.current; if (!v) return; if (card) v.pause(); else void v.play().catch(() => {}); }, [card]);
  const seek = (i: number) => { const v = vid.current; if (v) { v.currentTime = i * CUT + 0.05; void v.play().catch(() => {}); } };
  const pill = useRef<HTMLAnchorElement>(null);
  const [zap, setZap] = useState(0);
  const onLand = useCallback(() => setZap((z) => z + 1), []);
  const menu: { id: CardId; label: string }[] = [{ id: "music", label: "Music" }, { id: "videos", label: "Videos" }, { id: "shop", label: "Shop" }, { id: "book", label: "Book" }, { id: "collab", label: "Collabs" }, { id: "join", label: "Join" }, { id: "links", label: "Links" }];
  return (
    <section className="hm-jo" aria-label="Lazy Jo">
      <header className="hm-top">
        <button className="hm-back" onClick={back}><Icon name="back" size={18} /><span>Lightning Wolves</span></button>
        <div className="hm-top-r">
          <button className="hm-mode" onClick={flip} aria-label={theme === "dark" ? "Day mode" : "Night mode"}><Icon name={theme === "dark" ? "sun" : "moon"} size={18} /></button>
          <a ref={pill} key={zap} className={`hm-pill ${zap ? "is-zap" : ""}`} href={LINKS.javeda} {...ext}>Play JAVEDA</a>
        </div>
        <PixelUfo target={pill} onLand={onLand} />
      </header>
      <div className="hm-frame">
        <video ref={vid} key={tall ? "t" : "w"} className="hm-reel" src={tall ? A.reel.tall : A.reel.wide} poster={tall ? A.reel.posterTall : A.reel.poster} autoPlay muted loop playsInline preload="auto" aria-label="Lazy Jo's music videos" />
        <div className="hm-frame-shade" aria-hidden="true" />
        <div className="hm-cutbar">
          <div className="hm-cuts" role="group" aria-label="Jump to a video">
            {REEL.map((r, i) => <button key={r.id} className={i === cut ? "on" : i < cut ? "past" : ""} onClick={() => seek(i)} aria-label={r.title}><i />{String(i + 1).padStart(2, "0")}</button>)}
          </div>
          <p className="hm-now" aria-live="off"><span key={cut}>{REEL[cut].title}</span></p>
        </div>
      </div>
      <h1 className="hm-title hm-jo-title" data-cut={cut % 2}><span>Lazy</span> <span>Jo</span></h1>
      <nav className="hm-menu hm-jo-menu" aria-label="Lazy Jo">
        {menu.map((m) => <button key={m.id} className={card === m.id ? "on" : ""} onClick={() => open(m.id)}>{m.label}</button>)}
      </nav>
    </section>
  );
}
