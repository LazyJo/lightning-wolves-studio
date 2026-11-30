import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Garment from "./Garment";
import LightningLogo from "./LightningLogo";
import { BRANDS, PRODUCTS, SAMPLE, euro, type Brand, type Garment as Kind, type Product } from "./products";

// Lightning Wolves Merch (/merch): the intro film, the shop, a product page and the cart.
// Checkout isn't connected yet (Printify + Stripe come next): the cart is real and saved on the device.

const MEDIA = "https://wjvvkffroujkhbisxnab.supabase.co/storage/v1/object/public/media";
const INTRO = `${MEDIA}/merch/intro.mp4`, POSTER = `${MEDIA}/merch/intro-poster.jpg`;
const SEEN = "lw-merch-intro", CART = "lw-merch-cart";
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

interface Line { id: string; colour: string; size: string; qty: number }
type Filter = "all" | Brand | Kind;
const FILTERS: [Filter, string][] = [["all", "All"], ["lazy-jo", "Lazy Jo"], ["lightning-wolves", "Lightning Wolves"], ["hoodie", "Hoodies"], ["tee", "Tees"], ["cap", "Caps"], ["tote", "Bags"]];
const byId = (id: string) => PRODUCTS.find((p) => p.id === id);
// the giant word fills the width without ever being cut: Syncopate's capitals run ~0.92em wide
const mega = (word: string, cap: number) => ({ ["--mega" as string]: `min(${cap}px, ${(90 / (word.length * 0.92)).toFixed(2)}vw)` });
const lineKey = (l: Line) => `${l.id}|${l.colour}|${l.size}`;

/* ---------------- the intro: Jo's film of the city, once per device ---------------- */
function Intro({ onDone }: { onDone: () => void }) {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true), [leaving, setLeaving] = useState(false);
  const done = useCallback(() => { setLeaving(true); window.setTimeout(onDone, 600); }, [onDone]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter") done(); };
    addEventListener("keydown", k);
    // a film that can't play (not uploaded yet, no connection) never holds the shop back
    const t = window.setTimeout(() => { if (!v.current || v.current.readyState < 2) done(); }, 5000);
    return () => { removeEventListener("keydown", k); clearTimeout(t); };
  }, [done]);
  return (
    <div className={"mr-intro" + (leaving ? " is-leaving" : "")} role="dialog" aria-label="Intro">
      <img className="mr-intro-bg" src={POSTER} alt="" onError={(e) => (e.currentTarget.style.display = "none")} />
      <video ref={v} className="mr-intro-film" src={INTRO} poster={POSTER} autoPlay muted={muted} playsInline onEnded={done} onError={done} />
      <div className="mr-intro-ui">
        <button className="mr-ghost" onClick={() => { setMuted(!muted); if (v.current) { v.current.muted = !muted; v.current.play().catch(() => {}); } }}>
          {muted ? "🔊 Tap for sound" : "🔇 Mute"}
        </button>
        <button className="mr-ghost" onClick={done}>Skip ›</button>
      </div>
    </div>
  );
}

/* ---------------- a product card: the piece floating in its own colour, lit from the top left ---------------- */
function Card({ p, open, i }: { p: Product; open: (id: string) => void; i: number }) {
  const [c, setC] = useState(0);
  return (
    <article className="mr-card" style={{ ["--tone" as string]: p.tone, animationDelay: `${0.06 * i}s` }}>
      <button className="mr-card-pic" onClick={() => open(p.id)} aria-label={`${p.title}, ${euro(p.priceCents)}`}>
        <span className="mr-card-word" aria-hidden="true">{p.word}</span>
        <Garment kind={p.garment} colour={p.colours[c].hex} print={p.print} logo={p.printIsLogo} id={`card-${p.id}`} />
        {p.tag && <span className="mr-tag">{p.tag}</span>}
      </button>
      <div className="mr-card-body">
        <div>
          <p className="mr-brand">{BRANDS[p.brand].name}</p>
          <h3 className="mr-card-title"><button onClick={() => open(p.id)}>{p.title}</button></h3>
        </div>
        <div className="mr-card-row">
          <span className="mr-price">{euro(p.priceCents)}</span>
          <span className="mr-dots" role="group" aria-label="Colours">
            {p.colours.map((col, j) => (
              <button key={col.name} className={"mr-dot" + (j === c ? " is-on" : "")} style={{ background: col.hex }} aria-label={col.name} aria-pressed={j === c} onClick={() => setC(j)} />
            ))}
          </span>
        </div>
      </div>
    </article>
  );
}

/* ---------------- the product page: the piece over its giant word, in its own colour, one glass dock ---------------- */
function ProductView({ p, close, add, count, openCart }: { p: Product; close: () => void; add: (l: Line) => void; count: number; openCart: () => void }) {
  const [c, setC] = useState(0), [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : ""), [need, setNeed] = useState(0), [guide, setGuide] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [close]);
  const buy = () => { if (!size){ setNeed((n) => n + 1); return; } add({ id: p.id, colour: p.colours[c].name, size, qty: 1 }); };
  const one = p.sizes.length === 1;
  return (
    <div className="mr-pp" role="dialog" aria-modal="true" aria-label={p.title} style={{ ["--tone" as string]: p.tone }}>
      <div className="mr-pp-bar">
        <button className="mr-round" onClick={close} aria-label="Back to the shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <span className="mr-pp-brand">{BRANDS[p.brand].name}</span>
        <button className="mr-round" onClick={openCart} aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1.1 11.5H6.1L5 8.5ZM9 10.5V7a3 3 0 0 1 6 0v3.5" /></svg>{count > 0 && <span className="mr-count">{count}</span>}
        </button>
      </div>
      <div className="mr-pp-stage" style={mega(p.word, 300)}>
        <span className="mr-mega" aria-hidden="true">{p.word}</span>
        <div className="mr-pp-piece" key={c}><Garment kind={p.garment} colour={p.colours[c].hex} print={p.print} logo={p.printIsLogo} id={`pv-${p.id}`} /></div>
      </div>
      <div className="mr-pp-info">
        <h2 className="mr-pp-title">{p.title}</h2>
        <p className="mr-pp-price">{euro(p.priceCents)}{p.tag && <span className="mr-pp-tag">{p.tag}</span>}</p>
        <p className="mr-pp-blurb">{p.blurb}</p>
        <dl className="mr-facts">
          {p.details.map((d, i) => <div key={d}><dt>{["Made", "Print", "Care"][i] || "·"}</dt><dd>{d}</dd></div>)}
          <div><dt>Ships</dt><dd>From Europe, usually 3–7 working days</dd></div>
          <div><dt>Returns</dt><dd>14 days to change your mind</dd></div>
        </dl>
        {!one && (<>
          <button className="mr-link" onClick={() => setGuide(!guide)} aria-expanded={guide}>{guide ? "Hide the size guide" : "Size guide"}</button>
          {guide && (
            <table className="mr-guide"><thead><tr><th>Size</th><th>Chest (cm)</th><th>Length (cm)</th></tr></thead>
              <tbody>{[["S", 96, 69], ["M", 104, 72], ["L", 112, 74], ["XL", 122, 76], ["XXL", 132, 78]].map(([s2, w, l]) => <tr key={s2}><td>{s2}</td><td>{w}</td><td>{l}</td></tr>)}</tbody></table>
          )}
        </>)}
      </div>
      <div className="mr-dock" role="group" aria-label="Choose and add to cart">
        <div className="mr-dock-row">
          <span className="mr-dots big" role="group" aria-label={`Colour: ${p.colours[c].name}`}>
            {p.colours.map((col, i) => (
              <button key={col.name} className={"mr-dot" + (i === c ? " is-on" : "")} style={{ background: col.hex }} aria-label={col.name} aria-pressed={i === c} onClick={() => setC(i)} />
            ))}
          </span>
          {!one && (
            <span key={need} className={"mr-sizes" + (need ? " is-asking" : "")} role="group" aria-label="Size">
              {p.sizes.map((s2) => <button key={s2} className={"mr-size" + (s2 === size ? " is-on" : "")} onClick={() => setSize(s2)} aria-pressed={s2 === size}>{s2}</button>)}
            </span>
          )}
        </div>
        <button className="mr-primary" onClick={buy}>{!size && need ? "Pick your size" : `Add to cart · ${euro(p.priceCents)}`}</button>
      </div>
    </div>
  );
}

/* ---------------- the cart ---------------- */
function Cart({ lines, setLines, close }: { lines: Line[]; setLines: (l: Line[]) => void; close: () => void }) {
  const [tried, setTried] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [close]);
  const total = lines.reduce((t, l) => t + (byId(l.id)?.priceCents || 0) * l.qty, 0);
  const change = (l: Line, d: number) => setLines(lines.flatMap((x) => (lineKey(x) === lineKey(l) ? (x.qty + d > 0 ? [{ ...x, qty: Math.min(9, x.qty + d) }] : []) : [x])));
  return (
    <div className="mr-drawer-wrap" onClick={(e) => e.target === e.currentTarget && close()}>
      <aside className="mr-drawer" role="dialog" aria-modal="true" aria-label="Your cart">
        <div className="mr-drawer-head"><h2>Your cart</h2><button className="mr-x" onClick={close} aria-label="Close">×</button></div>
        {lines.length === 0 ? <p className="mr-empty">Nothing here yet. Find something that fits.</p> : (
          <ul className="mr-lines">
            {lines.map((l) => { const p = byId(l.id); if (!p) return null; const col = p.colours.find((c) => c.name === l.colour) || p.colours[0];
              return (
                <li key={lineKey(l)} className="mr-line">
                  <div className="mr-line-pic"><Garment kind={p.garment} colour={col.hex} print={p.print} logo={p.printIsLogo} id={`ln-${lineKey(l)}`} /></div>
                  <div className="mr-line-info">
                    <p className="mr-line-title">{p.title}</p>
                    <p className="mr-line-meta">{l.colour}{l.size !== "One size" ? ` · ${l.size}` : ""}</p>
                    <div className="mr-qty small"><button onClick={() => change(l, -1)} aria-label="One less">−</button><span>{l.qty}</span><button onClick={() => change(l, 1)} aria-label="One more">+</button></div>
                  </div>
                  <span className="mr-line-price">{euro(p.priceCents * l.qty)}</span>
                </li>
              ); })}
          </ul>
        )}
        <div className="mr-drawer-foot">
          <p className="mr-total"><span>Subtotal</span><b>{euro(total)}</b></p>
          <p className="mr-small">Shipping and VAT are worked out at checkout.</p>
          <button className="mr-primary wide" disabled={!lines.length} onClick={() => setTried(true)}>Checkout</button>
          {tried && <p className="mr-small" role="status">Checkout opens soon, the shop is still being set up. Your cart stays saved on this device.</p>}
        </div>
      </aside>
    </div>
  );
}

export default function MerchApp() {
  const [intro, setIntro] = useState(() => !store.get(SEEN) && !new URLSearchParams(location.search).has("p"));
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(() => new URLSearchParams(location.search).get("p"));
  const [cartOpen, setCartOpen] = useState(false);
  const [lines, setLinesRaw] = useState<Line[]>(() => { try { const v = JSON.parse(store.get(CART) || "[]"); return Array.isArray(v) ? v.filter((l) => byId(l.id)) : []; } catch { return []; } });
  const [toast, setToast] = useState("");
  const setLines = (l: Line[]) => { setLinesRaw(l); store.set(CART, JSON.stringify(l)); };
  const count = lines.reduce((n, l) => n + l.qty, 0);

  // a product has its own address (?p=), so it can be shared and the back button closes it
  const openP = useCallback((id: string | null) => {
    setOpen(id); const u = new URL(location.href); if (id) u.searchParams.set("p", id); else u.searchParams.delete("p");
    history[id ? "pushState" : "replaceState"]({}, "", u);
  }, []);
  useEffect(() => { const f = () => setOpen(new URLSearchParams(location.search).get("p")); addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  useEffect(() => { document.body.style.overflow = intro || open || cartOpen ? "hidden" : ""; }, [intro, open, cartOpen]);

  const shown = useMemo(() => PRODUCTS.filter((p) => filter === "all" || p.brand === filter || p.garment === filter), [filter]);
  const product = open ? byId(open) : undefined;
  const add = (l: Line) => {
    const i = lines.findIndex((x) => lineKey(x) === lineKey(l));
    setLines(i >= 0 ? lines.map((x, j) => (j === i ? { ...x, qty: Math.min(9, x.qty + l.qty) } : x)) : [...lines, l]);
    openP(null); setToast(`Added · ${byId(l.id)?.title}`); window.setTimeout(() => setToast(""), 2200);
  };
  const endIntro = useCallback(() => { store.set(SEEN, "1"); setIntro(false); }, []);

  return (
    <>
      {intro && <Intro onDone={endIntro} />}
      <div className="mr-grain" aria-hidden="true" />
      <header className="mr-top">
        <a className="mr-logo" href="/" aria-label="Lightning Wolves home"><img src="/LightningWolvesLogoTransparentBG.png" alt="" /><span>Merch</span>{SAMPLE && <em className="mr-preview">Preview</em>}</a>
        <nav className="mr-nav">
          <a className="mr-navlink" href="#drop">The drop</a>
          <button className="mr-round" onClick={() => setCartOpen(true)} aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1.1 11.5H6.1L5 8.5ZM9 10.5V7a3 3 0 0 1 6 0v3.5" /></svg>
            {count > 0 && <span className="mr-count">{count}</span>}
          </button>
        </nav>
      </header>

      <main>
        <LightningLogo ready={!intro} />
        <section className="mr-hero" aria-labelledby="mr-h1" style={mega("PACK", 340)}>
          <p className="mr-eyebrow">Lightning Wolves · Official merch</p>
          <h1 id="mr-h1" className="mr-hero-h1"><span className="mr-hero-pre">Wear the</span><span className="mr-mega hero">Pack</span></h1>
          <div className="mr-hero-piece"><Garment kind="hoodie" colour="#141416" print="/LightningWolvesLogoTransparentBG.png" logo id="hero" /></div>
          <div className="mr-hero-foot">
            <p className="mr-lede">Lightning Wolves and Lazy Jo. Printed the moment you order it, shipped from Europe.</p>
            <div className="mr-ctas">
              <a className="mr-primary" href="#drop">Shop the drop</a>
              <button className="mr-glass" onClick={() => setIntro(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></svg>Watch the film</button>
            </div>
          </div>
        </section>

        <section id="drop" className="mr-shop" aria-labelledby="mr-drop">
          <div className="mr-shop-head">
            <h2 id="mr-drop">The drop</h2>
            <span className="mr-n">{String(shown.length).padStart(2, "0")}</span>
          </div>
          <div className="mr-chips" role="group" aria-label="Filter">
            {FILTERS.map(([f, label]) => (
              <button key={f} className={"mr-chip" + (filter === f ? " is-on" : "")} aria-pressed={filter === f} onClick={() => setFilter(f)}>{label}</button>
            ))}
          </div>
          <div className="mr-grid">{shown.map((p, i) => <Card key={p.id} p={p} open={openP} i={i} />)}</div>
          {!shown.length && <p className="mr-empty">Nothing in this one yet.</p>}
          <p className="mr-quiet">Printed when you order <i>·</i> Ships from Europe in 3–7 days <i>·</i> 14 days to return</p>
        </section>
      </main>

      <footer className="mr-foot">
        <img src="/LightningWolvesLogoTransparentBG.png" alt="Lightning Wolves" />
        <nav>
          <a href="/lazyjo/">Lazy Jo’s Universe</a>
          <a href="/javeda/">JAVEDA</a>
          <a href="https://www.instagram.com/lazyjo_/" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="/lazyjo/privacy.html">Privacy</a>
        </nav>
        <p>© Lightning Wolves</p>
      </footer>

      {product && <ProductView key={product.id} p={product} close={() => openP(null)} add={add} count={count} openCart={() => setCartOpen(true)} />}
      {cartOpen && <Cart lines={lines} setLines={setLines} close={() => setCartOpen(false)} />}
      <div className={"mr-toast" + (toast ? " is-on" : "")} role="status">{toast}<button onClick={() => { setToast(""); setCartOpen(true); }}>View cart</button></div>
    </>
  );
}
