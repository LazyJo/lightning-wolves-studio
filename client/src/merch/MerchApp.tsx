import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Garment from "./Garment";
import MerchHome from "./MerchHome";
import FanSignup, { isFan } from "./FanSignup";
import { currentSong, primeSong, stopSong } from "./introSong";
import { LANGS, SHORT, lang, locale, setLang, t, useLang } from "./i18n";
import type { City } from "./city";
import { BRANDS, PRODUCTS, SAMPLE, WORLDS, euro, priceFor, setLiveProducts, soldOut, worldOf, type Brand, type Garment as Kind, type Product, type World } from "./products";

// Lightning Wolves Merch (/merch): the storm home with a door per wolf (MerchHome), each wolf's world (its intro film,
// its shop), a product page and the cart. Addresses: /merch = home, ?w=<world>, ?p=<product> (its world comes with it).
// Checkout isn't connected yet (Printify + Stripe come next): the cart is real and saved on the device.

const SEEN = "lw-merch-intro", CART = "lw-merch-cart";
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

interface Line { id: string; colour: string; size: string; qty: number }
type Filter = "all" | Kind;
const FILTERS: [Filter, string][] = [["all", "All"], ["hoodie", "Hoodies"], ["tee", "Tees"], ["cap", "Caps"], ["tote", "Bags"]];
const seenKey = (w: Brand) => (w === "lazy-jo" ? SEEN : `${SEEN}-${w}`);
const byId = (id: string) => PRODUCTS.find((p) => p.id === id);
// the giant word fills the width without ever being cut: Syncopate's capitals run ~0.92em wide
/* The photo poster (Lazy Jo, Jo 2026-12-01): magazine-cover style - his studio shot fills the hero, LAZY JO runs across it and
   his cut-out (head, headphones, mic, hand) is drawn over the letters, so the name sits behind him. The photo is a square, so it
   is placed in px: covering the hero, face centred, the name's line at ~30% of the height. */
function PosterHero({ world, canShop, onIntro }: { world: World; canShop: boolean; onIntro?: () => void }) {
  const photo = world.photo!, tp = photo.title ?? { fx: 0.5, ny: 0.35 }, named = photo.name !== false;
  const box = useRef<HTMLElement>(null), probe = useRef<HTMLSpanElement>(null), probe1 = useRef<HTMLSpanElement>(null);
  const [lay, setLay] = useState<null | { S: number; x: number; y: number; ty: number; em: number; stack: boolean }>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
      // phones: two lines (LAZY clear above his hand, JO behind his head); bigger screens: one line across the top of his head
      const phone = W < 700, r = (probe.current?.scrollWidth ?? 590) / 100, r1 = (probe1.current?.scrollWidth ?? 340) / 100;
      const em = phone ? Math.min((W - 28) / r1, 150) : Math.min((W - 96) / r, 300);
      const S = Math.max(W, H) * (phone ? (named ? 1.08 : 1.35) : 1);
      const x = Math.min(0, Math.max(W - S, W / 2 - (phone && !named ? tp.fx - 0.05 : tp.fx) * S)); // phones: centre him with his hand, not just the face
      const y = Math.min(0, Math.max(H - S, H * (named ? (phone ? 0.34 : 0.27) : (phone ? 0.3 : 0.4)) - tp.ny * S));
      setLay({ S, x, y, ty: phone ? y + (tp.ny - 0.205) * S : y + tp.ny * S, em, stack: phone });
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [world.id, named]);
  const v = lay ? { ["--S" as string]: `${lay.S}px`, ["--px" as string]: `${lay.x}px`, ["--py" as string]: `${lay.y}px`,
    ["--ty" as string]: `${lay.ty}px`, ["--em" as string]: `${lay.em}px` } : {};
  return (
    <section ref={box} className={`mr-hero has-photo${lay ? " is-laid" : ""}${lay?.stack ? " is-stack" : ""}`} aria-labelledby="mr-h1" style={v}>
      <div className="mr-poster-photo"><img src={photo.src} srcSet={`${photo.small} 700w, ${photo.src} 1333w`} sizes="(min-width: 900px) 100vw, 200vw" alt={t(photo.alt)} /></div>
      <span className="mr-mega mr-measure" ref={probe} aria-hidden="true">{world.word}</span>
      <span className="mr-mega mr-measure" ref={probe1} aria-hidden="true">{world.word.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), "")}</span>
      {named && <h1 id="mr-h1" className="mr-poster-name"><span className="mr-mega">{world.word}</span></h1>}
      {named && photo.cut && <div className="mr-poster-photo is-cut" aria-hidden="true"><img src={photo.cut.src} srcSet={`${photo.cut.small} 700w, ${photo.cut.src} 1333w`} sizes="(min-width: 900px) 100vw, 200vw" alt="" /></div>}
      <div className="mr-hero-shade" aria-hidden="true" />
      <div className="mr-poster-foot">
        {named ? <p className="mr-hero-tag">{world.pre}</p>
          : <h1 id="mr-h1" className="mr-hero-tag is-title"><span className="mr-sr">{world.name} merch: </span>{world.pre}</h1>}
        <p className="mr-lede">{t(world.lede)}</p>
        <div className="mr-ctas">
          {canShop && <a className="mr-primary" href="#drop">{t("Shop the drop")}</a>}
          {onIntro && <button className="mr-glass" onClick={onIntro}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></svg>{t("Watch the intro")}</button>}
        </div>
      </div>
    </section>
  );
}

const mega = (word: string, cap: number) => ({ ["--mega" as string]: `min(${cap}px, ${(90 / (word.length * 0.92)).toFixed(2)}vw)` });
const lineKey = (l: Line) => `${l.id}|${l.colour}|${l.size}`;

/* ---------------- a wolf's intro, cut to its song ----------------
   Lazy Jo: the live 3D city (city.ts) to Insane. (A world can also have a film instead.) Its own clock leads and the song
   follows it: a song that's still loading, or blocked, never freezes the picture. The song was started by the tap that opened
   the world (introSong.ts) and may be a moment ahead (under the bolt) - that head start is kept, so the titles land on its bars
   and the flashes on its kicks. Opened from a link there was no tap: it asks for one ("Tap for sound"). */
/** the full-HD film only where it shows: a big screen that isn't saving data (phones get the lighter 720p file) */
function filmSrc(f: { src: string; hd?: string }) {
  try {
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (f.hd && !save && matchMedia("(min-width: 900px)").matches) return f.hd;
  } catch { /* old browsers: the light file */ }
  return f.src;
}
function Intro({ world, onDone }: { world: World; onDone: () => void }) {
  // the rendered film plays when it's there; if it can't load (not uploaded yet, no connection) the live 3D city takes over
  const [useCity, setUseCity] = useState(!world.film);
  const film = useCity ? undefined : world.film, song = world.song, city = useCity ? world.city : undefined;
  const v = useRef<HTMLVideoElement>(null), cv = useRef<HTMLCanvasElement>(null), flash = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false), [step, setStep] = useState(0), [credit, setCredit] = useState(false), [needTap, setNeedTap] = useState(false), [muted, setMuted] = useState(!song);
  const done = useCallback(() => { setLeaving(true); stopSong(1.2); window.setTimeout(onDone, 600); }, [onDone]);
  const fallback = () => (world.city ? setUseCity(true) : done());
  useEffect(() => {
    let dead = false, raf = 0, scene: City | null = null;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter") done(); };
    addEventListener("keydown", k);
    // a film that can't play (not uploaded yet, no connection) never holds the shop back
    const t = film ? window.setTimeout(() => { if (!v.current || v.current.readyState < 2) fallback(); }, 5000) : 0;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const a = song ? currentSong() ?? primeSong(song.src) : null;
    a?.play().then(() => setMuted(false)).catch(() => setNeedTap(true));
    const dur = song?.length ?? 19;
    let lead = -1, k0 = 0, at = 0, punch = 0, last = performance.now(), ended = false;
    let t0 = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      const vid = v.current;
      // the picture's own time: the film's, or (city) the time since it started drawing
      const own = film ? (vid && vid.readyState >= 2 && vid.currentTime > 0 ? vid.currentTime : -1) : scene ? (now - t0) / 1000 : -1;
      const songOn = !!a && !a.paused && a.readyState >= 3 && a.currentTime > 0.05;
      if (lead < 0 && own >= 0) lead = songOn ? Math.max(0, a!.currentTime - own) : 0;
      const c = own >= 0 ? own + Math.max(0, lead) : 0;
      if (a && songOn && own >= 0 && Math.abs(a.currentTime - c) > 0.35) a.currentTime = c;
      if (song) {
        const b = song.bars, st = c < b[0] + 0.3 ? 0 : c < b[1] ? 1 : c < b[2] ? 2 : c < b[3] + 0.6 ? 3 : 4;
        setStep((p) => (p === st ? p : st)); setCredit(c > b[4] - 0.6 && c < b[5] + 2.4);
        while (k0 < song.kicks.length && song.kicks[k0] <= c) {
          const big = b.includes(song.kicks[k0]);
          if (!calm && c - song.kicks[k0] < 0.15) { at = (big ? 0.5 : 0.18) * (city || world.film?.fill ? 0.4 : 1); punch = big ? 1 : 0.5; scene?.pulse(big ? 1 : 0.5); }
          k0++;
        }
      }
      // the city ends on its own: a last white flash as the beam hits, then the world
      if (city && own >= 0 && c > dur - 0.35) at = Math.max(at, Math.min(1, (c - (dur - 0.35)) / 0.35));
      if (city && own >= 0 && c >= dur && !ended) { ended = true; done(); }
      at *= Math.pow(0.002, dt); punch *= Math.pow(0.004, dt);
      if (flash.current) flash.current.style.opacity = String(at);
      if (vid) vid.style.transform = `scale(${1.02 + punch * 0.035})`;
      if (scene && own >= 0) scene.frame(c);
    };
    if (city) {
      // three.js and the city are loaded only now (they're big); if they can't load, straight to the shop
      import("./city").then(({ createCity }) => {
        if (dead || !cv.current) return;
        return createCity(cv.current, { ...city, dur, bars: song?.bars ?? [0.5, 3.7, 6.8, 9.9, 13, 16.2], calm }).then((s) => {
          if (dead) { s.destroy(); return; }
          scene = s; t0 = performance.now();
        });
      }).catch(() => done());
    }
    tick();
    const onResize = () => scene?.resize();
    addEventListener("resize", onResize);
    return () => { dead = true; removeEventListener("keydown", k); removeEventListener("resize", onResize); clearTimeout(t); cancelAnimationFrame(raf); scene?.destroy(); };
  }, [done, song, film, city]); // eslint-disable-line react-hooks/exhaustive-deps
  const sound = () => {
    if (!song) { const m = !muted; setMuted(m); if (v.current) { v.current.muted = m; v.current.play().catch(() => {}); } return; }
    const a = currentSong() ?? primeSong(song.src);
    if (needTap || a.paused) { if (v.current) a.currentTime = v.current.currentTime; a.muted = false; a.play().then(() => { setNeedTap(false); setMuted(false); }).catch(() => {}); }
    else { a.muted = !a.muted; setMuted(a.muted); }
  };
  return (
    <div className={"mr-intro" + (song ? " is-cut" : "") + (city ? " is-city" : "") + (film?.fill ? " is-fill" : "") + (film?.bw ? " is-bw" : "") + (leaving ? " is-leaving" : "")} role="dialog" aria-label={t("{name}: intro", { name: world.name })}>
      {film && <img className="mr-intro-bg" src={film.poster} alt="" onError={(e) => (e.currentTarget.style.display = "none")} />}
      {film && <video ref={v} className="mr-intro-film" src={filmSrc(film)} poster={film.poster} autoPlay muted={!!song || muted} playsInline onEnded={done} onError={fallback} />}
      {city && <canvas ref={cv} className="mr-intro-city" aria-hidden="true" />}
      {song && (<>
        <div ref={flash} className="mr-intro-flash" aria-hidden="true" />
        {world.titles !== false && (<>
        <div className="mr-intro-titles" aria-hidden="true">
          <p className={"mr-it-pre" + (step === 1 ? " on" : "")}>{t("Lightning Wolves presents")}</p>
          <p className={"mr-it-of" + (step === 2 || step === 3 ? " on" : "")}>{t("The world of")}</p>
          <p className={"mr-it-name" + (step === 3 ? " on" : "")}>{world.name}</p>
        </div>
        <p className={"mr-intro-credit" + (credit ? " on" : "")}><span aria-hidden="true">♪</span> {world.name} · {song.title}</p>
        </>)}
      </>)}
      <div className="mr-intro-ui">
        <button className="mr-ghost" onClick={sound}>{needTap || muted ? t("🔊 Tap for sound") : t("🔇 Mute")}</button>
        <button className="mr-ghost" onClick={done}>{t("Skip ›")}</button>
      </div>
    </div>
  );
}

/* ---------------- the piece itself: Jo's real photo (cut out, front or back) or the flat stand-in mockup ---------------- */
function Piece({ p, colour, id, back = !!p.photos?.backFirst, worn = false }: { p: Product; colour: string; id: string; back?: boolean; worn?: boolean }) {
  if (!p.photos) return <Garment kind={p.garment} colour={colour} print={p.print} logo={p.printIsLogo} id={id} />;
  const f = p.photos;
  return (
    <span className={"mr-photo" + (back && f.back ? " is-back" : "") + (worn && f.worn ? " is-worn" : "") + (f.studio ? " is-studio" : "")}>
      <img src={f.front} alt="" className="mr-photo-front" loading="lazy" decoding="async" />
      {f.back && <img src={f.back} alt="" className="mr-photo-back" loading="lazy" decoding="async" />}
      {f.worn && worn && <img src={f.worn} alt={t("Lazy Jo wearing the {title}", { title: p.title })} className="mr-photo-worn" decoding="async" />}
    </span>
  );
}

/* ---------------- a world's deep-space backdrop (Zirka): a wide picture for screens, a tall one for phones, live twinkles ---------------- */
const TWINKLES = [[8, 14, 0], [22, 31, 1.6], [37, 9, 0.7], [63, 17, 2.4], [78, 28, 1.1], [91, 12, 3.0], [14, 58, 2.1], [86, 55, 0.4], [70, 70, 1.8], [30, 74, 2.8]];
function Space({ s }: { s: { wide: string; tall: string } }) {
  return (
    <div className="mr-space" aria-hidden="true">
      <picture><source media="(orientation: portrait)" srcSet={s.tall} /><img src={s.wide} alt="" decoding="async" /></picture>
      {TWINKLES.map(([x, y, d], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
    </div>
  );
}
/** the ring that orbits a floating piece: its back half behind it, its front half over it */
const Orbit = ({ front }: { front?: boolean }) => <span className={"mr-orbit" + (front ? " is-front" : "")} aria-hidden="true"><i /></span>;

/* ---------------- a product card: the piece floating in its own colour, lit from the top left ---------------- */
function Card({ p, open, i }: { p: Product; open: (id: string) => void; i: number }) {
  const [c, setC] = useState(0), space = worldOf(p.brand)?.space;
  return (
    <article className="mr-card" style={{ ["--tone" as string]: p.tone, animationDelay: `${0.06 * i}s` }}>
      <button className={"mr-card-pic" + (space ? " is-space" : "")} onClick={() => open(p.id)} aria-label={`${p.title}, ${euro(p.priceCents)}`}
        style={space ? { backgroundImage: `url(${space.tall})` } : undefined}>
        <span className="mr-card-word" aria-hidden="true">{p.word}</span>
        <Piece p={p} colour={p.colours[c].hex} id={`card-${p.id}`} />
        {p.tag && <span className="mr-tag">{t(p.tag)}</span>}
      </button>
      <div className="mr-card-body">
        <div>
          <p className="mr-brand">{BRANDS[p.brand].name}</p>
          <h3 className="mr-card-title"><button onClick={() => open(p.id)}>{p.title}</button></h3>
        </div>
        <div className="mr-card-row">
          <span className="mr-price">{euro(p.priceCents)}</span>
          {p.colours[0].name !== "Default" && <span className="mr-dots" role="group" aria-label={t("Colours")}>
            {p.colours.map((col, j) => (
              <button key={col.name} className={"mr-dot" + (j === c ? " is-on" : "")} style={{ background: col.hex }} aria-label={t(col.name)} aria-pressed={j === c} onClick={() => setC(j)} />
            ))}
          </span>}
        </div>
      </div>
    </article>
  );
}

/* ---------------- the product page: the piece over its giant word, in its own colour, one glass dock ---------------- */
function ProductView({ p, close, add, count, openCart }: { p: Product; close: () => void; add: (l: Line) => void; count: number; openCart: () => void }) {
  const [c, setC] = useState(0), [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : ""), [need, setNeed] = useState(0), [guide, setGuide] = useState(false);
  const [side, setSide] = useState<"front" | "back" | "worn">(p.photos?.backFirst ? "back" : "front"), [zoom, setZoom] = useState(-1);
  const shots = p.photos?.gallery || [];
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (zoom >= 0) { if (e.key === "Escape") setZoom(-1); if (e.key === "ArrowRight") setZoom((z) => (z + 1) % shots.length); if (e.key === "ArrowLeft") setZoom((z) => (z - 1 + shots.length) % shots.length); return; }
      if (e.key === "Escape") close();
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [close, zoom, shots.length]);
  const buy = () => { if (!size){ setNeed((n) => n + 1); return; } add({ id: p.id, colour: p.colours[c].name, size, qty: 1 }); };
  const one = p.sizes.length === 1, space = worldOf(p.brand)?.space;
  return (
    <div className={"mr-pp" + (space ? " is-space" : "")} role="dialog" aria-modal="true" aria-label={p.title} style={{ ["--tone" as string]: p.tone }}>
      {space && <Space s={space} />}
      <div className="mr-pp-bar">
        <button className="mr-round" onClick={close} aria-label={t("Back to the shop")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <span className="mr-pp-brand">{BRANDS[p.brand].name}</span>
        <span className="mr-nav"><LangPick /><button className="mr-round" onClick={openCart} aria-label={t("Cart: {n}", { n: count })}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1.1 11.5H6.1L5 8.5ZM9 10.5V7a3 3 0 0 1 6 0v3.5" /></svg>{count > 0 && <span className="mr-count">{count}</span>}
        </button></span>
      </div>
      <div className="mr-pp-stage" style={mega(p.word, 300)}>
        <span className="mr-mega" aria-hidden="true">{p.word}</span>
        <div className="mr-pp-piece" key={c}><Piece p={p} colour={p.colours[c].hex} id={`pv-${p.id}`} back={side === "back"} worn={side === "worn"} /></div>
        {(p.photos?.back || p.photos?.worn) && (
          <div className="mr-sides" role="group" aria-label={t("Show")}>
            {([["front", t("Front")], ...(p.photos.back ? [["back", t("Back")]] : []), ...(p.photos.worn ? [["worn", "Lazy"]] : [])] as ["front" | "back" | "worn", string][]).map(([k, label]) => (
              <button key={k} className={side === k ? "is-on" : ""} aria-pressed={side === k} onClick={() => setSide(k)}>{label}</button>
            ))}
          </div>
        )}
      </div>
      <div className="mr-pp-info">
        <h2 className="mr-pp-title">{p.title}</h2>
        <p className="mr-pp-price">{euro(priceFor(p, p.colours[c].name, size || null))}{p.tag && <span className="mr-pp-tag">{t(p.tag)}</span>}</p>
        <p className="mr-pp-blurb">{t(p.blurb)}</p>
        {p.photos?.gallery.length ? (
          <div className="mr-gallery" role="list" aria-label={t("Photos")}>
            {p.photos.gallery.map((g, i) => (
              <button key={g} role="listitem" className="mr-shot" onClick={() => setZoom(i)} aria-label={t("Photo {i} of {n}", { i: i + 1, n: p.photos!.gallery.length })}>
                <img src={g} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        ) : null}
        <dl className="mr-facts">
          {p.details.map((d, i) => <div key={d}><dt>{t((p.labels || ["Made", "Print", "Care"])[i] || "·")}</dt><dd>{t(d)}</dd></div>)}
          <div><dt>{t("Ships")}</dt><dd>{t(p.ships || "Printed to order, usually 1–2 weeks to arrive")}</dd></div>
          <div><dt>{t("Returns")}</dt><dd>{p.shop ? t("Through {shop}", { shop: p.shop.name }) : t("14 days to change your mind")}</dd></div>
        </dl>
        {p.shop && !p.shop.url && !isFan() && <div className="mr-pp-notify"><FanSignup compact source="merch-wolf" wolf={p.brand} button={t("Notify me")}
          title={t("Tell me when it's on {shop}", { shop: p.shop.name })} /></div>}
        {!one && (<>
          <button className="mr-link" onClick={() => setGuide(!guide)} aria-expanded={guide}>{guide ? t("Hide the size guide") : t("Size guide")}</button>
          {guide && (
            <table className="mr-guide"><thead><tr><th>{t("Size")}</th><th>{t("Chest (cm)")}</th><th>{t("Length (cm)")}</th></tr></thead>
              <tbody>{[["S", 96, 69], ["M", 104, 72], ["L", 112, 74], ["XL", 122, 76], ["XXL", 132, 78]].map(([s2, w, l]) => <tr key={s2}><td>{s2}</td><td>{w}</td><td>{l}</td></tr>)}</tbody></table>
          )}
        </>)}
      </div>
      <div className="mr-dock" role="group" aria-label={t("Choose and add to cart")}>
        {p.colours[0].name === "Default" && one ? <p className="mr-dock-name">{p.title}<small>{BRANDS[p.brand].name}</small></p> : <div className="mr-dock-row">
          {p.colours[0].name !== "Default" && <span className="mr-dots big" role="group" aria-label={t("Colour: {c}", { c: t(p.colours[c].name) })}>
            {p.colours.map((col, i) => (
              <button key={col.name} className={"mr-dot" + (i === c ? " is-on" : "")} style={{ background: col.hex }} aria-label={t(col.name)} aria-pressed={i === c} onClick={() => setC(i)} />
            ))}
          </span>}
          {!one && (
            <span key={need} className={"mr-sizes" + (need ? " is-asking" : "")} role="group" aria-label={t("Size")}>
              {p.sizes.map((s2) => <button key={s2} className={"mr-size" + (s2 === size ? " is-on" : "")} onClick={() => setSize(s2)} aria-pressed={s2 === size}>{s2}</button>)}
            </span>
          )}
        </div>}
        {p.shop ? (p.shop.url
          ? <a className="mr-primary" href={p.shop.url} target="_blank" rel="noopener noreferrer">{t("Buy on {shop} · {price}", { shop: p.shop.name, price: euro(p.priceCents) })}<span className="mr-sr"> {t("(opens {shop})", { shop: p.shop.name })}</span></a>
          : <button className="mr-primary" disabled>{t("Soon on {shop} · {price}", { shop: p.shop.name, price: euro(p.priceCents) })}</button>)
        : <button className="mr-primary" onClick={buy} disabled={!!size && soldOut(p, p.colours[c].name, size)}>
          {!size && need ? t("Pick your size") : size && soldOut(p, p.colours[c].name, size) ? t("Sold out in this size") : t("Add to cart · {price}", { price: euro(priceFor(p, p.colours[c].name, size || null)) })}</button>}
      </div>
      {zoom >= 0 && shots[zoom] && (
        <div className="mr-zoom" role="dialog" aria-modal="true" aria-label={t("Photo {i} of {n}", { i: zoom + 1, n: shots.length })} onClick={() => setZoom(-1)}>
          <img src={shots[zoom]} alt="" />
          <button className="mr-zoom-x" aria-label={t("Close")} onClick={() => setZoom(-1)}>×</button>
          {shots.length > 1 && (<>
            <button className="mr-zoom-nav prev" aria-label={t("Previous photo")} onClick={(e) => { e.stopPropagation(); setZoom((zoom - 1 + shots.length) % shots.length); }}>‹</button>
            <button className="mr-zoom-nav next" aria-label={t("Next photo")} onClick={(e) => { e.stopPropagation(); setZoom((zoom + 1) % shots.length); }}>›</button>
          </>)}
          <span className="mr-zoom-n">{zoom + 1} / {shots.length}</span>
        </div>
      )}
    </div>
  );
}

/* ---------------- the language picker (like JAVEDA's): a globe + the language, a native list over it ---------------- */
function LangPick() {
  const l = lang(), long = (LANGS.find((x) => x[0] === l) || LANGS[0])[1];
  return (
    <label className="mr-lang">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" /></svg>
      <span className="mr-lang-s" aria-hidden="true">{SHORT[l] || l.toUpperCase()}</span><span className="mr-lang-l" aria-hidden="true">{long}</span>
      <select aria-label={t("Language")} value={l} onChange={(e) => setLang(e.target.value)}>
        {LANGS.map(([k, name]) => <option key={k} value={k} lang={({ zh: "zh-Hans", tw: "zh-Hant" } as Record<string, string>)[k] || k}>{name}</option>)}
      </select>
    </label>
  );
}

/* ---------------- the cart ---------------- */
function Cart({ lines, setLines, close, live, countries }: { lines: Line[]; setLines: (l: Line[]) => void; close: () => void; live: boolean; countries: string[] }) {
  const [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [country, setCountry] = useState(() => store.get(COUNTRY) || guessCountry(countries));
  const unit = (l: Line) => { const p = byId(l.id); return p ? priceFor(p, l.colour, l.size) : 0; };
  const checkout = async () => {
    if (!live) { setTried(true); return; }
    setBusy(true); setErr(""); store.set(COUNTRY, country);
    try {
      const r = await fetch("/api/merch/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ country, lines }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) { location.href = j.url; return; }
      setErr(j.error || t("Checkout didn’t open - try again in a minute"));
    } catch { setErr(t("No connection - try again")); }
    setBusy(false);
  };
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && close(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [close]);
  const total = lines.reduce((t, l) => t + unit(l) * l.qty, 0);
  const change = (l: Line, d: number) => setLines(lines.flatMap((x) => (lineKey(x) === lineKey(l) ? (x.qty + d > 0 ? [{ ...x, qty: Math.min(9, x.qty + d) }] : []) : [x])));
  return (
    <div className="mr-drawer-wrap" onClick={(e) => e.target === e.currentTarget && close()}>
      <aside className="mr-drawer" role="dialog" aria-modal="true" aria-label={t("Your cart")}>
        <div className="mr-drawer-head"><h2>{t("Your cart")}</h2><button className="mr-x" onClick={close} aria-label={t("Close")}>×</button></div>
        {lines.length === 0 ? <p className="mr-empty">{t("Nothing here yet. Find something that fits.")}</p> : (
          <ul className="mr-lines">
            {lines.map((l) => { const p = byId(l.id); if (!p) return null; const col = p.colours.find((c) => c.name === l.colour) || p.colours[0];
              return (
                <li key={lineKey(l)} className="mr-line">
                  <div className="mr-line-pic"><Piece p={p} colour={col.hex} id={`ln-${lineKey(l)}`} /></div>
                  <div className="mr-line-info">
                    <p className="mr-line-title">{p.title}</p>
                    <p className="mr-line-meta">{[l.colour !== "Default" ? t(l.colour) : "", l.size !== "One size" ? l.size : ""].filter(Boolean).join(" · ")}</p>
                    <div className="mr-qty small"><button onClick={() => change(l, -1)} aria-label={t("One less")}>−</button><span>{l.qty}</span><button onClick={() => change(l, 1)} aria-label={t("One more")}>+</button></div>
                  </div>
                  <span className="mr-line-price">{euro(unit(l) * l.qty)}</span>
                </li>
              ); })}
          </ul>
        )}
        <div className="mr-drawer-foot">
          <p className="mr-total"><span>{t("Subtotal")}</span><b>{euro(total)}</b></p>
          {live && <label className="mr-country">{t("Ship to")}
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              {countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
            </select></label>}
          <p className="mr-small">{t(live ? (lines.some((l) => byId(l.id)?.maker) ? "VAT included. Shipping is added at checkout." : "VAT included. Shipping is added at checkout, printed just for you, ships in 3–7 working days.") : "Shipping and VAT are worked out at checkout.")}</p>
          <button className="mr-primary wide" disabled={!lines.length || busy} onClick={checkout}>{busy ? t("Opening checkout…") : t("Checkout")}</button>
          {err && <p className="mr-small mr-err" role="alert">{err}</p>}
          {tried && <p className="mr-small" role="status">{t("Checkout opens soon, the shop is still being set up. Your cart stays saved on this device.")}</p>}
        </div>
      </aside>
    </div>
  );
}

const COUNTRY = "lw-merch-country";
const countryName = (c: string) => { try { return new Intl.DisplayNames([locale()], { type: "region" }).of(c) || c; } catch { return c; } };
const guessCountry = (list: string[]) => { const m = (navigator.language || "").match(/-([A-Z]{2})$/i); const c = m ? m[1].toUpperCase() : "BE"; return list.includes(c) ? c : list[0] || "BE"; };

/* ---------------- back from Stripe: the order, a thank-you ---------------- */
function Thanks({ sessionId, close, paid }: { sessionId: string; close: () => void; paid: () => void }) {
  const [o, setO] = useState<{ paid: boolean; email: string | null; items: { name: string; qty: number }[] } | null>(null), [err, setErr] = useState(false);
  const [fan] = useState(isFan);
  useEffect(() => {
    fetch(`/api/merch/order?session_id=${encodeURIComponent(sessionId)}`).then((r) => r.json()).then((j) => { setO(j); if (j.paid) paid(); }).catch(() => setErr(true));
  }, [sessionId, paid]);
  return (
    <div className="mr-drawer-wrap" onClick={(e) => e.target === e.currentTarget && close()}>
      <aside className="mr-drawer mr-thanks" role="dialog" aria-modal="true" aria-label={t("Order confirmed")}>
        <div className="mr-drawer-head"><h2>{o && !o.paid ? t("Almost there") : t("It’s yours")}</h2><button className="mr-x" onClick={close} aria-label={t("Close")}>×</button></div>
        {!o && !err && <p className="mr-small">{t("Checking your order…")}</p>}
        {err && <p className="mr-small">{t("Your payment went through. The confirmation email is on its way.")}</p>}
        {o && o.paid && (<>
          <p className="mr-lede">{t("Thanks for running with the pack. It’s being printed just for you and should reach you in about 1–2 weeks.")}</p>
          <ul className="mr-thanks-list">{o.items.map((i, k) => <li key={k}>{i.qty} × {i.name}</li>)}</ul>
          {o.email && <p className="mr-small">{t("A confirmation is on its way to {email}, and a tracking link follows when it ships.", { email: o.email })}</p>}
          {!fan && <FanSignup source="merch-thanks" email={o.email} button={t("Count me in")} title={t("Get the next drop first")} line={t("New pieces, new wolves: you hear it before anyone else.")} />}
        </>)}
        {o && !o.paid && <p className="mr-small">{t("Your payment is still being confirmed. You’ll get an email as soon as it’s through.")}</p>}
        <button className="mr-primary wide" onClick={close}>{t("Back to the shop")}</button>
      </aside>
    </div>
  );
}

const params = () => new URLSearchParams(location.search);
const worldFromUrl = (): Brand | null => { const q = params(), w = worldOf(q.get("w")); if (w) return w.id; const p = byId(q.get("p") || ""); return p ? p.brand : null; };

export default function MerchApp() {
  useLang(); // a new language re-draws the whole shop
  const [world, setWorldRaw] = useState<Brand | null>(worldFromUrl);
  const [film, setFilm] = useState<World | null>(() => { const w = worldOf(worldFromUrl()); return (w?.film || w?.city) && !store.get(seenKey(w.id)) && !params().has("p") ? w : null; });
  const [beenHome, setBeenHome] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(() => params().get("p"));
  const [cartOpen, setCartOpen] = useState(false);
  const [lines, setLinesRaw] = useState<Line[]>(() => { try { const v = JSON.parse(store.get(CART) || "[]"); return Array.isArray(v) ? v.filter((l) => byId(l.id)) : []; } catch { return []; } });
  const [toast, setToast] = useState("");
  // already on the fan list on this device (Universe, a record, or here): no "next drop" form; ?joined=1 = back from the confirm email
  const [fanHere] = useState(isFan), [joined, setJoined] = useState(() => params().get("joined") === "1");
  useEffect(() => { if (!joined) return; const t = setTimeout(() => setJoined(false), 6000); return () => clearTimeout(t); }, [joined]);
  // Jo's Printify products (when the shop is connected); until then the built-in list stays and checkout says "opens soon"
  const [live, setLive] = useState(false), [countries, setCountries] = useState<string[]>(["BE"]), [, setVersion] = useState(0);
  const [thanks, setThanks] = useState(() => (params().get("order") === "success" && params().get("session_id")) || "");
  useEffect(() => {
    let dead = false;
    fetch("/api/merch/products").then((r) => r.json()).then((j) => {
      if (dead || !j || !Array.isArray(j.products)) return;
      if (Array.isArray(j.countries) && j.countries.length) setCountries(j.countries);
      if (j.live && j.products.length) { setLiveProducts(j.products); setLive(true); setVersion((v) => v + 1);
        // re-read the saved bag: before the live list arrived only the built-in ids were known, so live pieces were left out
        setLinesRaw(() => { try { const v = JSON.parse(store.get(CART) || "[]"); return Array.isArray(v) ? v.filter((l: Line) => byId(l.id)) : []; } catch { return []; } }); }
    }).catch(() => {});
    return () => { dead = true; };
  }, []);
  const clearCart = useCallback(() => { setLinesRaw([]); store.set(CART, "[]"); }, []);
  const setLines = (l: Line[]) => { setLinesRaw(l); store.set(CART, JSON.stringify(l)); };
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const here = worldOf(world);

  // a world and a product each have their own address, so they can be shared and the back button works
  const openP = useCallback((id: string | null) => {
    setOpen(id); const u = new URL(location.href); if (id) u.searchParams.set("p", id); else u.searchParams.delete("p");
    history[id ? "pushState" : "replaceState"]({}, "", u);
  }, []);
  const go = useCallback((w: Brand | null, viaDoor = false) => {
    if (world === null) setBeenHome(true);
    setWorldRaw(w); setOpen(null); setFilter("all"); scrollTo(0, 0);
    const u = new URL(location.href); u.searchParams.delete("p"); if (w) u.searchParams.set("w", w); else u.searchParams.delete("w"); history.pushState({}, "", u);
    // through its door a wolf's world always opens with its intro
    const wd = worldOf(w); if ((wd?.film || wd?.city) && viaDoor) { if (wd.song && !currentSong()) primeSong(wd.song.src); setFilm(wd); }
  }, [world]);
  useEffect(() => {
    const f = () => { setOpen(params().get("p")); setWorldRaw((was) => { const now = worldFromUrl(); if (was !== null && now === null) setBeenHome(true); return now; }); };
    addEventListener("popstate", f); return () => removeEventListener("popstate", f);
  }, []);
  useEffect(() => { document.body.style.overflow = film || open || cartOpen || world === null ? "hidden" : ""; }, [film, open, cartOpen, world]);
  useEffect(() => { document.title = here ? `${here.name} · Lightning Wolves Merch` : "Lightning Wolves Merch"; }, [here]);

  const mine = useMemo(() => PRODUCTS.filter((p) => p.brand === world), [world, live]);
  const kinds = FILTERS.filter(([f]) => f === "all" || mine.some((p) => p.garment === f));
  const shown = mine.filter((p) => filter === "all" || p.garment === filter);
  const product = open ? byId(open) : undefined;
  const add = (l: Line) => {
    const i = lines.findIndex((x) => lineKey(x) === lineKey(l));
    setLines(i >= 0 ? lines.map((x, j) => (j === i ? { ...x, qty: Math.min(9, x.qty + l.qty) } : x)) : [...lines, l]);
    openP(null); setToast(t("Added · {title}", { title: byId(l.id)?.title || "" })); window.setTimeout(() => setToast(""), 2200);
  };
  const endFilm = useCallback(() => { setFilm((f) => { if (f) store.set(seenKey(f.id), "1"); return null; }); }, []);
  const heroPiece = here ? byId(here.hero) || PRODUCTS.find((p) => p.brand === here.id) : undefined;
  const cartButton = (
    <button className="mr-round" onClick={() => setCartOpen(true)} aria-label={t("Cart: {n}", { n: count })}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1.1 11.5H6.1L5 8.5ZM9 10.5V7a3 3 0 0 1 6 0v3.5" /></svg>
      {count > 0 && <span className="mr-count">{count}</span>}
    </button>
  );

  return (
    <>
      {film && (film.film || film.city) && <Intro key={film.id} world={film} onDone={endFilm} />}
      <div className="mr-grain" aria-hidden="true" />
      <header className={"mr-top" + (here ? "" : " is-home")}>
        {here ? (
          <button className="mr-back" onClick={() => go(null)} aria-label={t("Back to Lightning Wolves merch, all wolves")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg><img src="/merch/logo-wide.png" alt="" /></button>
        ) : (
          <a className="mr-logo" href="/" aria-label={t("Lightning Wolves home")}><img src="/LightningWolvesLogoTransparentBG.png" alt="" /><span>Merch</span>{SAMPLE && !live && <em className="mr-preview">{t("Preview")}</em>}</a>
        )}
        {here && <span className="mr-top-world" style={{ ["--wolf" as string]: `rgb(${here.rgb.join(",")})` }}>{here.name}</span>}
        <nav className="mr-nav"><LangPick />{cartButton}</nav>
      </header>

      {!here ? (
        <main><MerchHome instant={beenHome} onEnter={(w) => go(w, true)} /></main>
      ) : (<>
        <main key={here.id} className="mr-world" style={{ ["--wolf" as string]: `rgb(${here.rgb.join(",")})`, ["--wolf-soft" as string]: `rgba(${here.rgb.join(",")},.12)` }}>
          {here.photo ? (
                    <PosterHero world={here} canShop={mine.length > 0} onIntro={(here.film || here.city) ? () => { if (here.song) primeSong(here.song.src); setFilm(here); } : undefined} />
          ) : (
          <section className={"mr-hero" + (here.space ? " is-space" : "")} aria-labelledby="mr-h1" style={mega(here.word.toUpperCase(), 340)}>
            {here.space && <Space s={here.space} />}
            <p className="mr-eyebrow">{here.eyebrow ? t(here.eyebrow) : t("{name} · Official merch", { name: here.name })}</p>
            <h1 id="mr-h1" className="mr-hero-h1"><span className="mr-hero-pre">{here.pre}</span><span className="mr-mega hero">{here.word}</span></h1>
            {heroPiece ? <div className="mr-hero-piece">{here.space && <Orbit />}<Piece p={heroPiece} colour={heroPiece.colours[0].hex} id="hero" />{here.space && <Orbit front />}</div>
              : <div className="mr-hero-piece is-mark">{here.mark === "logo" ? <img src="/merch/logo-wide.png" alt="" /> : <span className="mr-wolf" aria-hidden="true" />}</div>}
            <div className="mr-hero-foot">
              <p className="mr-lede">{t(here.lede)}</p>
              <div className="mr-ctas">
                {mine.length === 1 && here.space ? <button className="mr-primary" onClick={() => openP(mine[0].id)}>{t("Get the pack · {price}", { price: euro(mine[0].priceCents) })}</button>
                  : mine.length ? <a className="mr-primary" href="#drop">{t("Shop {name}", { name: here.name })}</a>
                  : WORLDS.filter((w) => w.id !== here.id && PRODUCTS.some((p) => p.brand === w.id)).slice(0, 1).map((w) => (
                    <button key={w.id} className="mr-primary" onClick={() => go(w.id, true)}>{t("Shop {name}", { name: w.name })}</button>))}
                {(here.film || here.city) && <button className="mr-glass" onClick={() => { if (here.song) primeSong(here.song.src); setFilm(here); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></svg>{t("Watch the intro")}</button>}
              </div>
            </div>
          </section>
          )}

          {mine.length > 0 && <section id="drop" className="mr-shop" aria-labelledby="mr-drop">
            <div className="mr-shop-head">
              <h2 id="mr-drop">{t("The drop")}</h2>
              <span className="mr-n">{String(shown.length).padStart(2, "0")}</span>
            </div>
            {kinds.length > 2 && (
              <div className="mr-chips" role="group" aria-label={t("Filter")}>
                {kinds.map(([f, label]) => (
                  <button key={f} className={"mr-chip" + (filter === f ? " is-on" : "")} aria-pressed={filter === f} onClick={() => setFilter(f)}>{t(label)}</button>
                ))}
              </div>
            )}
            <div className="mr-grid">{shown.map((p, i) => <Card key={p.id} p={p} open={openP} i={i} />)}</div>
            {!shown.length && <p className="mr-empty">{t("Nothing in this one yet.")}</p>}
            {here.ships ? <p className="mr-quiet" dangerouslySetInnerHTML={{ __html: t(here.ships) }} />
              : <p className="mr-quiet">{t("Printed when you order")} <i>·</i> {t("Arrives in about 1–2 weeks")} <i>·</i> {t("14 days to return")}</p>}
          </section>}

          <section className="mr-next" aria-label={t("Other worlds")}>
            {WORLDS.filter((w) => w.id !== here.id).map((w) => (
              <button key={w.id} className="mr-next-door" style={{ ["--wolf" as string]: `rgb(${w.rgb.join(",")})` }} onClick={() => go(w.id, true)}>
                {w.mark === "logo" ? <img src="/merch/logo-wide.png" alt="" /> : <span className="mr-wolf" aria-hidden="true" />}
                <span><small>{t("Also in the pack")}</small>{w.name}</span><b aria-hidden="true">›</b>
              </button>
            ))}
            <button className="mr-next-home" onClick={() => go(null)}>{t("All wolves")}</button>
          </section>

          {!fanHere && <section className="mr-drop-signup" aria-label={t("Next drop")}>
            <FanSignup source="merch-drop" button={t("Count me in")} title={t("Be first for the next drop")}
              line={t("New pieces and new wolves land here first. One email when they do.")} />
          </section>}
        </main>

        <footer className="mr-foot">
          <img src="/LightningWolvesLogoTransparentBG.png" alt="Lightning Wolves" />
          <nav>
            <a href="/lazyjo/">Lazy Jo’s Universe</a>
            <a href="/javeda/">JAVEDA</a>
            <a href="https://www.instagram.com/lazyjo_/" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href="/lazyjo/privacy.html">{t("Privacy")}</a>
          </nav>
          <p>© Lightning Wolves</p>
        </footer>
      </>)}

      {product && <ProductView key={product.id} p={product} close={() => openP(null)} add={add} count={count} openCart={() => setCartOpen(true)} />}
      {cartOpen && <Cart lines={lines} setLines={setLines} close={() => setCartOpen(false)} live={live} countries={countries} />}
      {thanks && <Thanks sessionId={thanks} close={() => { setThanks(""); const u = new URL(location.href); u.searchParams.delete("order"); u.searchParams.delete("session_id"); history.replaceState({}, "", u); }} paid={clearCart} />}
      <div className={"mr-toast is-note" + (joined ? " is-on" : "")} role="status">{joined ? t("You’re in. You’ll hear about the next drop first.") : ""}</div>
      <div className={"mr-toast" + (toast ? " is-on" : "")} role="status">{toast}<button onClick={() => { setToast(""); setCartOpen(true); }}>{t("View cart")}</button></div>
    </>
  );
}
