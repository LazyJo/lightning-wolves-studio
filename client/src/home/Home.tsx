import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { SINGLES, JOIN_CONSENT_TEXT } from "../lazyjo/catalog";
import { A } from "./assets";
import "./home.css";

/* The homepage (Jo 2026-12-29, after his reference video of an album site that is "one screen"):
   - a first-visit intro: a lightning charge counts up and a bolt lets you in;
   - the pack page: white studio, giant LIGHTNING WOLVES, the three wolves faint behind it, a small menu at the bottom
     (the artists: Lazy Jo open, Zirka + Rosakay "soon"; then Videos, Shop -> /merch, Contact);
   - Lazy Jo's page (?a=lazy-jo): his music videos cut together behind a giant LAZY JO that flips colour with every cut,
     and his own menu (Music, Videos, Shop, Join, Links), each a card over the video without leaving the page.
   White by default, night mode with the moon button (localStorage lw-home-theme). */

type Theme = "light" | "dark";
type CardId = "music" | "videos" | "shop" | "join" | "links" | "contact";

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

/** the reel: 7 cuts of CUT seconds, in this order */
const CUT = 2.4;
const REEL = [
  { id: "live", title: "Live" }, { id: "stay-up", title: "Stay Up" }, { id: "la-vibe", title: "LA Vibe" },
  { id: "feel-like-that", title: "Feel Like That" }, { id: "peace-inside", title: "Peace Inside" },
  { id: "fall-in-love-again", title: "Fall In Love Again" }, { id: "rollercoaster", title: "Rollercoaster" },
];

/** the Videos card: the clips we have, newest first; yt = the full video on YouTube */
const VIDEOS = [
  { id: "stay-up", title: "Stay Up", yt: "4XSHt9UaoD4" }, { id: "la-vibe", title: "LA Vibe", yt: "EFxrVS2EFXQ" },
  { id: "fall-in-love-again", title: "Fall In Love Again", yt: "_OcgGxtTYEk" }, { id: "peace-inside", title: "Peace Inside", yt: "RDpj1UPAL8E" },
  { id: "feel-like-that", title: "Feel Like That", yt: "jSx8Krl7kMw" }, { id: "rollercoaster", title: "Rollercoaster", yt: null },
  { id: "live", title: "Live on stage", yt: null },
];

const PRODUCTS = [
  { id: "6b103cdd2f092f163c07ab13", title: "Stay Up Hoodie", cents: 5500, img: "hoodie" },
  { id: "6b0ef161d32c4af46c0ba557", title: "Stay Up Varsity Tee", cents: 4000, img: "varsity" },
  { id: "6b0ef161d32c4af46c0ba556", title: "Stay Up Photo Tee", cents: 4500, img: "photo" },
];

const ALBUM = SINGLES.filter((s) => s.track != null).sort((a, b) => (a.track ?? 0) - (b.track ?? 0));
const NEW_SINGLES = SINGLES.filter((s) => s.track == null).reverse();
const euro = (c: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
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

/* ---------- Music: JAVEDA + the new singles ---------- */
function MusicCard({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"album" | "singles">("album");
  const [playing, setPlaying] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => { audio.current?.pause(); }, []);
  const toggle = (id: string, url: string | null) => {
    if (!url) return;
    if (!audio.current) { audio.current = new Audio(); audio.current.addEventListener("ended", () => setPlaying(null)); audio.current.addEventListener("error", () => { setErr(true); setPlaying(null); }); }
    const a = audio.current;
    if (playing === id) { a.pause(); setPlaying(null); return; }
    setErr(false); a.src = url; a.currentTime = 0; void a.play().catch(() => setErr(true)); setPlaying(id);
  };
  return (
    <Sheet title="JAVEDA" label="Music" onClose={onClose} size="is-wide">
      <div className="hm-music">
        <div className="hm-album">
          <div className="hm-sleeve"><span className={`hm-disc ${playing ? "is-spin" : ""}`} aria-hidden="true"><img src={A.album} alt="" /></span><img className="hm-cover" src={A.album} alt="JAVEDA album cover" /></div>
          <p className="hm-meta">Album · {ALBUM.length} songs · playable</p>
          <div className="hm-actions">
            <a className="hm-btn is-ink" href={LINKS.javeda} {...ext}><Icon name="play" size={16} />Play the album</a>
            <a className="hm-round" href={LINKS.spotify} {...NEW_TAB} aria-label="Lazy Jo on Spotify"><Icon name="spotify" /></a>
            <a className="hm-round" href={LINKS.youtube} {...NEW_TAB} aria-label="Lazy Jo on YouTube"><Icon name="youtube" /></a>
            <a className="hm-round" href={LINKS.universe} {...ext} aria-label="Own the songs in Lazy Jo's Universe"><Icon name="record" /></a>
          </div>
          <p className="hm-small">JAVEDA is an album you play: every song is a level.</p>
        </div>
        <div className="hm-tracks">
          <div className="hm-tabs" role="tablist">
            <button role="tab" aria-selected={tab === "album"} className={tab === "album" ? "on" : ""} onClick={() => setTab("album")}>Album</button>
            <button role="tab" aria-selected={tab === "singles"} className={tab === "singles" ? "on" : ""} onClick={() => setTab("singles")}>New singles</button>
          </div>
          {tab === "album" ? (
            <ol className="hm-list">
              {ALBUM.map((s) => (
                <li key={s.id}>
                  <button className={`hm-row ${playing === s.id ? "is-on" : ""}`} onClick={() => toggle(s.id, s.previewUrl)} aria-label={`${playing === s.id ? "Pause" : "Play"} ${s.title}`}>
                    <span className="hm-n">{playing === s.id ? <span className="hm-eq" aria-hidden="true"><i /><i /><i /></span> : s.track}</span>
                    <span className="hm-tt">{s.title}</span>
                    <span className="hm-pp"><Icon name={playing === s.id ? "pause" : "play"} size={14} /></span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <ul className="hm-list">
              {NEW_SINGLES.map((s) => (
                <li key={s.id}>
                  <a className="hm-row" href={LINKS.single(s.id)} {...ext}>
                    {s.cover ? <img className="hm-thumb" src={A.cover(s.cover)} alt="" loading="lazy" /> : <span className="hm-thumb" />}
                    <span className="hm-tt">{s.title}</span>
                    <span className="hm-yr">{s.year}</span>
                    <span className="hm-pp"><Icon name="arrow" size={14} /></span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {err && <p className="hm-small hm-warn">That song won't play here. Open the album to hear it.</p>}
        </div>
      </div>
    </Sheet>
  );
}

/* ---------- Videos ---------- */
function VideosCard({ onClose }: { onClose: () => void }) {
  const [cur, setCur] = useState(VIDEOS[0]);
  const [full, setFull] = useState(false);
  const pick = (v: typeof VIDEOS[number]) => { setCur(v); setFull(false); };
  return (
    <Sheet title="Videos" label="Music videos" onClose={onClose} size="is-wide">
      <div className="hm-player">
        {full && cur.yt && !A.preview
          ? <iframe src={`https://www.youtube-nocookie.com/embed/${cur.yt}?autoplay=1&rel=0&playsinline=1`} title={cur.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          : <video key={cur.id} src={A.clips[cur.id]} poster={A.poster(cur.id)} autoPlay muted loop playsInline controls preload="metadata" />}
      </div>
      <div className="hm-player-cap">
        <div><strong>{cur.title}</strong><span>{cur.yt ? "Official video" : cur.id === "live" ? "Lazy Jo live" : "Official video · clip"}</span></div>
        {cur.yt && !full && (A.preview
          ? <a className="hm-btn is-light" href={`https://www.youtube.com/watch?v=${cur.yt}`} {...NEW_TAB}><Icon name="youtube" size={16} />Watch the full video</a>
          : <button className="hm-btn is-light" onClick={() => setFull(true)}><Icon name="youtube" size={16} />Watch the full video</button>)}
      </div>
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

/* ---------- Shop ---------- */
function ShopCard({ onClose }: { onClose: () => void }) {
  const [price, setPrice] = useState<Record<string, number>>({});
  useEffect(() => {
    if (A.preview) return;
    fetch("/api/merch/products").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d?.products) return;
      const m: Record<string, number> = {};
      for (const p of d.products as { id: string; priceCents: number }[]) m[p.id] = p.priceCents;
      setPrice(m);
    }).catch(() => {});
  }, []);
  return (
    <Sheet title="Shop" label="Shop" onClose={onClose} size="is-wide">
      <div className="hm-shop">
        {PRODUCTS.map((p) => (
          <a key={p.id} className="hm-prod" href={LINKS.product(p.id)} {...ext}>
            <span className="hm-prod-img"><img src={A.merch[p.img]} alt="" loading="lazy" /></span>
            <span className="hm-prod-t">{p.title}</span>
            <span className="hm-prod-p">{euro(price[p.id] ?? p.cents)}</span>
            <span className="hm-btn is-ink is-block">View</span>
          </a>
        ))}
      </div>
      <a className="hm-strip" href={LINKS.universe} {...ext}>
        <Icon name="record" size={22} />
        <span><strong>Own the records</strong>Every song in Lazy Jo's Universe, from €0.99</span>
        <Icon name="arrow" size={18} />
      </a>
      <a className="hm-btn is-ghost is-block" href={LINKS.joMerch} {...ext}>Open the full shop</a>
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
const TOPICS = ["Bookings", "Press", "My album as a game", "Something else"];
function ContactCard({ onClose }: { onClose: () => void }) {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [f, setF] = useState({ name: "", email: "", msg: "" });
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
          <p className="hm-p">Bookings, press, or you're an artist and want your album turned into a game: tell us.</p>
          <div className="hm-chips" role="radiogroup" aria-label="What is it about?">
            {TOPICS.map((t) => <button type="button" key={t} role="radio" aria-checked={topic === t} className={topic === t ? "on" : ""} onClick={() => setTopic(t)}>{t}</button>)}
          </div>
          <div className="hm-two">
            <label className="hm-field"><span className="hm-sr">Name</span><input required autoComplete="name" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="hm-field"><span className="hm-sr">Email</span><input type="email" required autoComplete="email" autoCapitalize="none" placeholder="you@email.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          </div>
          <label className="hm-field is-area"><span className="hm-sr">Message</span><textarea required rows={4} placeholder={topic === "My album as a game" ? "Your artist name, the album and a link to it" : "Your message"} value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} /></label>
          <button className="hm-btn is-ink is-block" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send"}</button>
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
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#07080d" : "#f3f3f1");
  }, [t]);
  return [t, () => setT((x) => (x === "dark" ? "light" : "dark"))];
}

const readView = () => (new URLSearchParams(location.search).get("a") === "lazy-jo" ? "jo" : "pack");

export default function Home() {
  const [theme, flip] = useTheme();
  const [intro, setIntro] = useState(() => new URLSearchParams(location.search).has("intro") || (!store.get("lw-home-intro") && readView() === "pack"));
  const [view, setView] = useState<"pack" | "jo">(readView);
  const [card, setCard] = useState<CardId | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { const pop = () => { setView(readView()); setCard(null); }; addEventListener("popstate", pop); return () => removeEventListener("popstate", pop); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { document.title = view === "jo" ? "Lazy Jo · Lightning Wolves" : "Lightning Wolves"; }, [view]);

  const go = (v: "pack" | "jo") => {
    const u = new URL(location.href);
    if (v === "jo") u.searchParams.set("a", "lazy-jo"); else u.searchParams.delete("a");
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
          <nav className="hm-menu" aria-label="Lightning Wolves">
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
              <button onClick={() => setCard("contact")}>Contact</button>
            </div>
          </nav>
        </section>
      ) : (
        <JoPage theme={theme} flip={flip} back={() => go("pack")} open={setCard} card={card} />
      )}

      {card === "music" && <MusicCard onClose={close} />}
      {card === "videos" && <VideosCard onClose={close} />}
      {card === "shop" && <ShopCard onClose={close} />}
      {card === "join" && <JoinCard onClose={close} />}
      {card === "links" && <LinksCard onClose={close} />}
      {card === "contact" && <ContactCard onClose={close} />}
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
  const menu: { id: CardId; label: string }[] = [{ id: "music", label: "Music" }, { id: "videos", label: "Videos" }, { id: "shop", label: "Shop" }, { id: "join", label: "Join" }, { id: "links", label: "Links" }];
  return (
    <section className="hm-jo" aria-label="Lazy Jo">
      <header className="hm-top">
        <button className="hm-back" onClick={back}><Icon name="back" size={18} /><span>Lightning Wolves</span></button>
        <div className="hm-top-r">
          <button className="hm-mode" onClick={flip} aria-label={theme === "dark" ? "Day mode" : "Night mode"}><Icon name={theme === "dark" ? "sun" : "moon"} size={18} /></button>
          <a className="hm-pill" href={LINKS.javeda} {...ext}>Play JAVEDA</a>
        </div>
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
