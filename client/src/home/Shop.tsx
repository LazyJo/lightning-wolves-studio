import { useEffect, useMemo, useState } from "react";
import { A } from "./assets";

/* Shop on the homepage (Jo 2026-12-30: "the user is able to purchase from the site immediately"): pick a piece, its size,
   add it to the bag and pay with Stripe without leaving the page. The bag is the Merch page's own (localStorage
   lw-merch-cart, same lines), so it is the same bag on /merch; checkout is the same /api/merch/checkout (the server
   re-prices everything and adds shipping for the country), and a paid order lands on the Merch page's thank-you. */

interface Variant { id: number; colour: string; size: string; priceCents: number; available: boolean }
interface Piece { id: string; title: string; priceCents: number; colours: { name: string; hex: string }[]; sizes: string[]; variants?: Variant[]; img: string; note: string }
interface Line { id: string; colour: string; size: string; qty: number }

const CART = "lw-merch-cart", COUNTRY = "lw-merch-country";
const SITE = A.preview ? "https://lightningwolves.studio" : "";
const ext = A.preview ? { target: "_blank", rel: "noopener" } : {};
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const euro = (c: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);

/** our pictures + words for Jo's three pieces (Printify ids); price, sizes and stock come from the live shop */
const LOOK: Record<string, { title: string; img: string; note: string }> = {
  "6b103cdd2f092f163c07ab13": { title: "Stay Up Hoodie", img: "hoodie", note: "Heavy black hoodie, STAY UP big on the back." },
  "6b0ef161d32c4af46c0ba557": { title: "Stay Up Varsity Tee", img: "varsity", note: "The jersey Lazy Jo wears on stage." },
  "6b0ef161d32c4af46c0ba556": { title: "Stay Up Photo Tee", img: "photo", note: "White jersey with the Stay Up photo." },
};
const APPAREL = ["XS", "S", "M", "L", "XL", "2XL"];
/** before the live shop answers (and in the design preview) */
const FALLBACK: Piece[] = [
  { id: "6b103cdd2f092f163c07ab13", priceCents: 5500, colours: [{ name: "Jet Black", hex: "#1d1e1b" }], sizes: ["S", "M", "L", "XL", "2XL"] },
  { id: "6b0ef161d32c4af46c0ba557", priceCents: 4000, colours: [{ name: "Default", hex: "#f4f4f2" }], sizes: APPAREL },
  { id: "6b0ef161d32c4af46c0ba556", priceCents: 4500, colours: [{ name: "Default", hex: "#f4f4f2" }], sizes: APPAREL },
].map((p) => ({ ...p, ...LOOK[p.id], img: A.merch[LOOK[p.id].img] }));
const ORDER = Object.keys(LOOK);

const unit = (p: Piece, colour: string, size: string) => p.variants?.find((v) => (v.colour === colour || p.colours.length === 1) && v.size === size)?.priceCents ?? p.priceCents;
const soldOut = (p: Piece, colour: string, size: string) => !!p.variants && !p.variants.some((v) => (v.colour === colour || p.colours.length === 1) && v.size === size && v.available);
const key = (l: Line) => `${l.id}|${l.colour}|${l.size}`;
const countryName = (c: string) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(c) || c; } catch { return c; } };
const guess = (list: string[]) => { const m = (navigator.language || "").match(/-([A-Z]{2})$/i); const c = m ? m[1].toUpperCase() : "BE"; return list.includes(c) ? c : list[0] || "BE"; };

export function ShopView() {
  const [pieces, setPieces] = useState<Piece[]>(FALLBACK);
  const [live, setLive] = useState(false);
  const [countries, setCountries] = useState<string[]>(["BE", "NL", "LU", "FR", "DE", "US", "GB"]);
  const [lines, setLinesRaw] = useState<Line[]>(() => { try { const v = JSON.parse(store.get(CART) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } });
  const setLines = (l: Line[]) => { setLinesRaw(l); store.set(CART, JSON.stringify(l)); };
  const [open, setOpen] = useState<string | null>(null);
  const [bag, setBag] = useState(false);
  useEffect(() => {
    if (A.preview) return;
    fetch("/api/merch/products").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d || !Array.isArray(d.products)) return;
      if (Array.isArray(d.countries) && d.countries.length) setCountries(d.countries);
      if (!d.live) return;
      const got = (d.products as Piece[]).filter((p) => LOOK[p.id]).map((p) => ({ ...p, ...LOOK[p.id], img: A.merch[LOOK[p.id].img] }));
      if (got.length) { setPieces(got.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))); setLive(true); }
    }).catch(() => {});
  }, []);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const piece = pieces.find((p) => p.id === open);
  return (
    <div className="sh">
      <div className="sh-bar">
        {piece || bag ? <button className="sh-back" onClick={() => { setOpen(null); setBag(false); }}>← All pieces</button> : <span className="sh-lede">The Stay Up drop. Printed for you, shipped to your door.</span>}
        <button className={`sh-bagbtn ${count ? "has" : ""}`} onClick={() => { setBag(true); setOpen(null); }} aria-label={`Bag, ${count} item${count === 1 ? "" : "s"}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
          Bag{count ? <b>{count}</b> : null}
        </button>
      </div>
      {bag ? <Bag pieces={pieces} lines={lines} setLines={setLines} countries={countries} live={live} />
        : piece ? <PieceView p={piece} add={(l) => { const k = key(l); const has = lines.find((x) => key(x) === k); setLines(has ? lines.map((x) => (key(x) === k ? { ...x, qty: Math.min(9, x.qty + l.qty) } : x)) : [...lines, l]); }} openBag={() => { setOpen(null); setBag(true); }} />
        : (
          <div className="hm-shop">
            {pieces.map((p) => (
              <button key={p.id} className="hm-prod" onClick={() => setOpen(p.id)}>
                <span className="hm-prod-img"><img src={p.img} alt="" loading="lazy" /></span>
                <span className="hm-prod-t">{p.title}</span>
                <span className="hm-prod-p">{euro(p.priceCents)}</span>
                <span className="hm-btn is-ink is-block">Choose size</span>
              </button>
            ))}
          </div>
        )}
      {!piece && !bag && <a className="hm-btn is-ghost is-block" href={`${SITE}/merch?w=lazy-jo&src=home`} {...ext}>Open the full shop</a>}
    </div>
  );
}

function PieceView({ p, add, openBag }: { p: Piece; add: (l: Line) => void; openBag: () => void }) {
  const colour = p.colours[0]?.name || "Default";
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const price = size ? unit(p, colour, size) : p.priceCents;
  return (
    <div className="sh-piece">
      <div className="sh-pic"><img src={p.img} alt={p.title} /></div>
      <div className="sh-info">
        <h3 className="hm-h3">{p.title}</h3>
        <p className="sh-price">{euro(price * qty)}</p>
        <p className="hm-p">{p.note}</p>
        <p className="sh-label">Size</p>
        <div className="sh-sizes" role="radiogroup" aria-label="Size">
          {p.sizes.map((s) => { const out = soldOut(p, colour, s); return <button key={s} role="radio" aria-checked={size === s} disabled={out} className={size === s ? "on" : ""} onClick={() => { setSize(s); setAdded(false); }}>{s}</button>; })}
        </div>
        <div className="sh-row">
          <div className="sh-qty"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="One less">−</button><span aria-live="polite">{qty}</span><button onClick={() => setQty(Math.min(9, qty + 1))} aria-label="One more">+</button></div>
          <button className="hm-btn is-ink sh-add" disabled={!size} onClick={() => { if (!size) return; add({ id: p.id, colour, size, qty }); setAdded(true); }}>{size ? "Add to bag" : "Pick a size"}</button>
        </div>
        {added && <p className="sh-added" role="status">In your bag. <button className="sh-link" onClick={openBag}>Check out now</button></p>}
        <p className="hm-small">VAT included. Shipping is added at checkout. Printed to order, ships in about 1-2 weeks.</p>
      </div>
    </div>
  );
}

function Bag({ pieces, lines, setLines, countries, live }: { pieces: Piece[]; lines: Line[]; setLines: (l: Line[]) => void; countries: string[]; live: boolean }) {
  const byId = useMemo(() => new Map(pieces.map((p) => [p.id, p])), [pieces]);
  const shown = lines.filter((l) => byId.has(l.id));
  const [country, setCountry] = useState(() => store.get(COUNTRY) || guess(countries));
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  useEffect(() => { if (!countries.includes(country)) setCountry(guess(countries)); }, [countries]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = shown.reduce((t, l) => t + unit(byId.get(l.id)!, l.colour, l.size) * l.qty, 0);
  const change = (l: Line, d: number) => setLines(lines.flatMap((x) => (key(x) === key(l) ? (x.qty + d > 0 ? [{ ...x, qty: Math.min(9, x.qty + d) }] : []) : [x])));
  const checkout = async () => {
    if (A.preview) { setMsg("In this preview checkout doesn't open. On the site this goes straight to Stripe."); return; }
    if (!live) { setMsg("The shop is loading, try again in a second."); return; }
    setBusy(true); setMsg(""); store.set(COUNTRY, country);
    try {
      const r = await fetch("/api/merch/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ country, lines: shown }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) { location.href = j.url; return; }
      setMsg(j.error || "Checkout didn't open. Try again in a minute.");
    } catch { setMsg("No connection. Try again."); }
    setBusy(false);
  };
  if (!shown.length) return <p className="hm-p sh-empty">Your bag is empty. Pick a piece and a size.</p>;
  return (
    <div className="sh-bag">
      <ul className="sh-lines">
        {shown.map((l) => { const p = byId.get(l.id)!; return (
          <li key={key(l)}>
            <img src={p.img} alt="" />
            <span className="sh-lt"><strong>{p.title}</strong><em>{[l.colour !== "Default" ? l.colour : "", l.size].filter(Boolean).join(" · ")}</em>
              <span className="sh-qty small"><button onClick={() => change(l, -1)} aria-label="One less">−</button><span>{l.qty}</span><button onClick={() => change(l, 1)} aria-label="One more">+</button></span></span>
            <span className="sh-lp">{euro(unit(p, l.colour, l.size) * l.qty)}</span>
          </li>); })}
      </ul>
      <div className="sh-foot">
        <p className="sh-total"><span>Subtotal</span><b>{euro(total)}</b></p>
        <label className="sh-country">Ship to<select value={country} onChange={(e) => setCountry(e.target.value)}>{countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select></label>
        <button className="hm-btn is-ink is-block" disabled={busy} onClick={checkout}>{busy ? "Opening secure checkout…" : "Checkout"}</button>
        <p className="hm-small">VAT included, shipping added at checkout. Paid securely with Stripe. Same bag as the Merch page.</p>
        {msg && <p className="hm-small" role="status">{msg}</p>}
      </div>
    </div>
  );
}
