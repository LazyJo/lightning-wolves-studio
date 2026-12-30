/*
 * Lightning Wolves Merch: Printify (products, shipping, orders) + Stripe (payment) + Resend (order email).
 *
 *   GET  /api/merch/products          Jo's products from his Printify "API" store, in the shop's shape (cached 5 min)
 *   POST /api/merch/checkout          { lines: [{ id, colour, size, qty }], country } -> { url } (Stripe Checkout)
 *   GET  /api/merch/order?session_id= what was bought (the thank-you screen)
 *   onPaid(session)                   from the Stripe webhook: sends the order to Printify once, then emails the buyer
 *   GET  /api/merch/admin/orders               admin: every paid merch order (Stripe) + its Printify state / tracking
 *   POST /api/merch/admin/orders/:session/send admin: send a held order to production (MERCH_HOLD_ORDERS=1)
 *   POST /api/merch/admin/orders/:session/retry admin: run a failed order again (never makes a second Printify order)
 *
 * Env: PRINTIFY_API_TOKEN (Jo set it in Vercel), PRINTIFY_SHOP_ID (optional: otherwise the shop whose sales channel is the
 * API / custom integration, or whose title says "merch"), MERCH_CURRENCY (default eur: Printify's prices are taken as that
 * currency), MERCH_HOLD_ORDERS=1 (create orders in Printify but don't send them to production: Jo approves them by hand),
 * MERCH_NOTIFY_EMAIL (Jo gets a copy of each order), MERCH_STRIPE_TAX=1 (Stripe Tax on, once it's set up in Stripe).
 * Prices always come from Printify on the server: the browser's numbers are never trusted.
 *
 * US + EU twins (Jo 2026-12-02, the Stay Up hoodie): a Printify product has ONE print provider, so a piece printed in the US
 * for American buyers and in Europe for everyone else is two Printify products with the same title + " [US]" / " [EU]" (or the
 * tag "US" / "EU"). The shop shows them as one product (the EU one, title without the tag); checkout picks the twin for the
 * ship-to country (US_ZONE -> the US twin, everywhere else -> the EU twin), matching the variant by colour + size.
 * Keep both twins at the same price in Printify: the page shows the EU price.
 */
const API = 'https://api.printify.com/v1';
const UA = 'LightningWolvesMerch/1.0';
const CURRENCY = (process.env.MERCH_CURRENCY || 'eur').toLowerCase();
// where Printify ships and Stripe can collect an address for (the cart offers these)
const COUNTRIES = ['BE', 'NL', 'LU', 'FR', 'DE', 'AT', 'ES', 'PT', 'IT', 'IE', 'DK', 'SE', 'FI', 'PL', 'CZ', 'SK', 'SI', 'HU', 'RO', 'BG', 'HR', 'GR',
  'EE', 'LV', 'LT', 'CY', 'MT', 'GB', 'CH', 'NO', 'US', 'CA', 'AU', 'NZ'];

// ship-to countries printed by the US twin of a US/EU pair (everything else: the EU twin)
const US_ZONE = ['US', 'CA'];
// "Stay Up Hoodie [US]", "(EU)", "- US", "| EU", "USA" ...
const REGION_RE = /\s*(?:[[(]\s*(US|USA|EU|EUROPE)\s*[\])]|(?:[-–—|·:]\s*|\s)(US|USA|EU|EUROPE))\s*$/i;

const token = () => process.env.PRINTIFY_API_TOKEN || '';
async function pf(path, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, 'User-Agent': UA, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await r.text();
  let body = null; try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text.slice(0, 300) }; }
  if (!r.ok) { const e = new Error(`Printify ${r.status} ${path}: ${JSON.stringify(body).slice(0, 300)}`); e.status = r.status; e.body = body; throw e; }
  return body;
}

let shopCache = null;
async function shopId() {
  if (process.env.PRINTIFY_SHOP_ID) return process.env.PRINTIFY_SHOP_ID;
  if (shopCache) return shopCache;
  const shops = await pf('/shops.json');
  const list = Array.isArray(shops) ? shops : [];
  const pick = list.find((s) => /custom|api/i.test(String(s.sales_channel || ''))) || list.find((s) => /merch/i.test(String(s.title || ''))) || null;
  if (!pick) throw new Error('No Printify API store found (shops: ' + list.map((s) => `${s.title}/${s.sales_channel}`).join(', ') + ')');
  shopCache = String(pick.id);
  return shopCache;
}

const strip = (html) => String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div)>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .split('\n').map((l) => l.trim().replace(/^[.:•\-–\s]+/, '').trim()).filter(Boolean);
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', 'XXXL', '4XL', '5XL'];

/** A Printify product -> the shop's Product shape (see client/src/merch/products.ts). */
function toProduct(p) {
  const opts = Array.isArray(p.options) ? p.options : [];
  const colourOpt = opts.find((o) => o.type === 'color' || /colou?r/i.test(o.name));
  const sizeOpt = opts.find((o) => o.type === 'size' || /size/i.test(o.name));
  const valueTitle = new Map();
  for (const o of opts) for (const v of o.values || []) valueTitle.set(v.id, { title: String(v.title), hex: (v.colors && v.colors[0]) || null, opt: o });
  const variants = (p.variants || []).filter((v) => v.is_enabled !== false).map((v) => {
    const vals = (v.options || []).map((id) => valueTitle.get(id)).filter(Boolean);
    const colour = vals.find((x) => x.opt === colourOpt), size = vals.find((x) => x.opt === sizeOpt);
    return { id: v.id, colour: colour ? colour.title : 'Default', hex: colour ? colour.hex : null, size: size ? size.title : 'One size',
      priceCents: Math.round(Number(v.price) || 0), available: v.is_available !== false };
  }).filter((v) => v.priceCents > 0);
  if (!variants.length) return null;
  const colours = [], seenC = new Set();
  for (const v of variants) if (!seenC.has(v.colour)) { seenC.add(v.colour); colours.push({ name: v.colour, hex: v.hex || '#f4f4f2' }); }
  const sizes = [...new Set(variants.map((v) => v.size))].sort((a, b) => (SIZE_ORDER.indexOf(a) + 1 || 99) - (SIZE_ORDER.indexOf(b) + 1 || 99));
  const all = (p.images || []).filter((i) => i && i.src);
  // Jo picks the mockups in Printify ("Selected mockups"): when some are ticked, only those are used (2026-12-02)
  const picked = all.filter((i) => i.is_selected_for_publishing === true);
  const imgs = picked.length && picked.length < all.length ? picked : all;
  // which mockup is the flat front / flat back: Printify's camera label in the URL (front, back, person-4-back...) when it's there,
  // else its position + not a model shot. The ★ Primary (is_default) may be the BACK now (the hoodie), so it never decides front alone.
  const lab = (i) => { try { return (new URL(i.src).searchParams.get('camera_label') || '').toLowerCase(); } catch { return ''; } };
  const flat = (i) => !/person|lifestyle|model|folded|context|couch|man|woman/.test(lab(i));
  const def = imgs.find((i) => lab(i) === 'front')
    || imgs.find((i) => i.position === 'front' && flat(i) && i.is_default) || imgs.find((i) => i.position === 'front' && flat(i))
    || imgs.find((i) => i.position !== 'back' && flat(i)) || imgs.find((i) => i.position !== 'back') || imgs[0];
  const back = imgs.find((i) => lab(i) === 'back' && i !== def)
    || imgs.find((i) => i.position === 'back' && flat(i) && i.is_default && i !== def)
    || imgs.find((i) => i.position === 'back' && flat(i) && i !== def);
  const title = String(p.title || 'Lightning Wolves');
  const tags = (p.tags || []).map(String).join(' ');
  const brand = /lightning[ -]?wolves/i.test(tags) && !/lazy[ -]?jo/i.test(tags + ' ' + title) ? 'lightning-wolves' : 'lazy-jo';
  const garment = /hood/i.test(title) ? 'hoodie' : /\bcap\b|hat/i.test(title) ? 'cap' : /tote|bag/i.test(title) ? 'tote' : 'tee';
  const lines = strip(p.description);
  // a hoodie's statement is on the back (the Stay Up hoodie, Jo 2026-12-02): the back mockup is its picture everywhere,
  // the product page opens on the back (Front / Back still switch); tag "back first" does the same for any piece
  const backFirst = !!back && (garment === 'hoodie' || /back[ -]?first/i.test(tags));
  const main = backFirst ? back : def;
  return {
    id: String(p.id), title, brand, garment, live: true,
    priceCents: Math.min(...variants.map((v) => v.priceCents)),
    colours, sizes, variants: variants.map(({ hex, ...v }) => v),
    print: main ? main.src : '', photos: def ? { front: def.src, back: back ? back.src : undefined, backFirst: backFirst || undefined,
      // the gallery = the other picked mockups (models, flat lay...): the flat front/back already have their own switch
      gallery: imgs.filter((i) => i !== def && i !== back).slice(0, 10).map((i) => i.src), studio: true } : undefined,
    word: (title.match(/stay up|insane|javeda|lazy jo|pack|wolves?/i) || ['Lazy Jo'])[0].replace(/\b\w/g, (c) => c.toUpperCase()),
    tone: '#1c1430', blurb: lines[0] || '', details: lines.slice(1, 4),
  };
}

/** "Stay Up Hoodie [US]" / tag "US" -> 'US'; "[EU]" / tag "EU" -> 'EU'; else null. */
function regionOf(p) {
  const m = String(p.title || '').match(REGION_RE);
  if (m) return /^us/i.test(m[1] || m[2]) ? 'US' : 'EU';
  const tags = (p.tags || []).map((t) => String(t).trim().toUpperCase());
  return tags.includes('US') || tags.includes('USA') ? 'US' : tags.includes('EU') || tags.includes('EUROPE') ? 'EU' : null;
}

/** Printify products (already mapped) -> the shop list: US/EU twins become one product (the EU one) with `twins.US`. */
function pairTwins(mapped) {
  const out = [], byKey = new Map();
  for (const { m, region } of mapped) {
    m.title = m.title.replace(REGION_RE, '');
    if (!region) { out.push(m); continue; }
    const key = m.title.toLowerCase() + '|' + m.garment;
    let g = byKey.get(key);
    if (!g) { g = { at: out.length }; byKey.set(key, g); out.push(null); }   // keeps Printify's order (newest first)
    if (!g[region]) g[region] = m;
  }
  for (const g of byKey.values()) {
    // Jo picks the mockups on the [US] twin (2026-12-02): a pair shows the US product's photos + gallery (EU's only if US has none)
    if (g.EU && g.US && g.US.photos) { g.EU.photos = g.US.photos; g.EU.print = g.US.print; }
    out[g.at] = g.EU && g.US ? Object.assign(g.EU, { twins: { US: g.US } }) : g.EU || g.US;   // one side only: sells everywhere
  }
  return out;
}

let productCache = { at: 0, list: null };
async function products() {
  if (productCache.list && Date.now() - productCache.at < 5 * 60e3) return productCache.list;
  const id = await shopId(), mapped = [];
  for (let page = 1; page <= 4; page++) {
    const r = await pf(`/shops/${id}/products.json?limit=50&page=${page}`);
    for (const p of (r && r.data) || []) { if (p.visible === false) continue; const m = toProduct(p); if (m) mapped.push({ m, region: regionOf(p) }); }
    if (!r || !r.last_page || page >= r.last_page) break;
  }
  const out = pairTwins(mapped);
  productCache = { at: Date.now(), list: out };
  return out;
}
/** for the browser: the list without the twins' internals */
// `twin` = the US copy's id, so a look keyed on the original Printify id (DRESS in products.ts) still finds the pair
const publicList = (list) => list.map(({ twins, ...p }) => (twins && twins.US ? { ...p, twin: twins.US.id } : p));
/** any product id we sell, the US twins included (emails, admin) */
function findProduct(list, id) {
  for (const p of list) { if (p.id === id) return p; if (p.twins && p.twins.US && p.twins.US.id === id) return p.twins.US; }
  return null;
}

/** The browser's cart -> Printify line items with server prices. Throws a user-readable error. */
async function resolveLines(lines, country) {
  if (!Array.isArray(lines) || !lines.length) throw Object.assign(new Error('Your cart is empty'), { user: true });
  const list = await products(), out = [];
  for (const l of lines.slice(0, 10)) {
    const shown = list.find((x) => x.id === String(l && l.id));
    // a US/EU pair: the twin that prints closest to the buyer
    const p = shown && shown.twins && shown.twins.US && US_ZONE.includes(country) ? shown.twins.US : shown;
    if (!p) throw Object.assign(new Error('Something in your cart isn’t available any more'), { user: true });
    const v = p.variants.find((x) => x.colour === String(l.colour) && x.size === String(l.size))
      || (p.colours.length === 1 ? p.variants.find((x) => x.size === String(l.size)) : null)
      || (p.sizes.length === 1 ? p.variants.find((x) => x.colour === String(l.colour)) : null);
    if (!v || !v.available) throw Object.assign(new Error(`${p.title} (${l.colour}, ${l.size}) is sold out`), { user: true });
    const qty = Math.max(1, Math.min(9, parseInt(l.qty, 10) || 1));
    out.push({ product: p, variant: v, qty });
  }
  return out;
}

async function shippingCost(items, country) {
  const id = await shopId();
  const r = await pf(`/shops/${id}/orders/shipping.json`, { method: 'POST', body: JSON.stringify({
    line_items: items.map((i) => ({ product_id: i.product.id, variant_id: i.variant.id, quantity: i.qty })),
    address_to: { country, region: '', city: '', zip: '', address1: '', first_name: '', last_name: '', email: '' },
  }) });
  const std = Number(r && (r.standard ?? r.economy));
  if (!Number.isFinite(std)) throw new Error('No shipping price from Printify: ' + JSON.stringify(r).slice(0, 200));
  return Math.round(std);
}

const pack = (items) => items.map((i) => `${i.product.id}:${i.variant.id}:${i.qty}`).join(',');
const unpack = (s) => String(s || '').split(',').filter(Boolean).map((x) => { const [product_id, v, q] = x.split(':'); return { product_id, variant_id: Number(v), quantity: Number(q) || 1 }; });

/* ---- printers (admin, Jo 2026-12-30): for every piece in the Printify store, who prints it, where, and which other printers
   Printify has for the same product - with their country, production time and shipping to Belgium / the USA - so we can pick a
   European printer for European buyers (a parcel from outside the EU pays an EU customs fee + takes 1-2 weeks). Read-only:
   Printify can't switch a product's printer over the API, so a new printer = an "[EU]" twin made in the dashboard (pairTwins). */
const EU27 = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']);
const COUNTRY_CODE = { 'united states': 'US', usa: 'US', 'united kingdom': 'GB', uk: 'GB', latvia: 'LV', lithuania: 'LT', germany: 'DE', poland: 'PL',
  spain: 'ES', france: 'FR', 'czech republic': 'CZ', czechia: 'CZ', netherlands: 'NL', belgium: 'BE', italy: 'IT', portugal: 'PT', canada: 'CA',
  australia: 'AU', china: 'CN', estonia: 'EE', sweden: 'SE', denmark: 'DK', ireland: 'IE', austria: 'AT', hungary: 'HU', romania: 'RO', slovakia: 'SK', slovenia: 'SI', greece: 'GR', finland: 'FI', bulgaria: 'BG', croatia: 'HR' };
const ccOf = (c) => { const x = String(c || '').trim(); return /^[A-Z]{2}$/.test(x) ? x : COUNTRY_CODE[x.toLowerCase()] || x || null; };
// where a printer really produces (its facilities), from Printify's public catalogue: the v1 API only gives the company address,
// and e.g. Subliminator's address is in the Netherlands while it prints in China (2026-12-30). Best-effort: null = unknown.
const factoryCache = new Map();
function factories(bid) {
  if (!factoryCache.has(bid)) factoryCache.set(bid, (async () => {
    const r = await fetch(`https://printify.com/product-catalog-service/api/v2/blueprints/${bid}/print-providers`,
      { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; ' + UA + ')' } });
    if (!r.ok) throw new Error('catalogue ' + r.status);
    const j = await r.json(), m = new Map();
    for (const p of (j && j.data) || []) m.set(p.id, [...new Set((p.facilities || []).map((f) => f.country_code).filter(Boolean))]);
    return m;
  })().catch(() => { factoryCache.delete(bid); return null; }));
  return factoryCache.get(bid);
}
const madeInEu = (made, cc) => (made && made.length ? made.some((c) => EU27.has(c)) : EU27.has(cc));
let printerCache = { at: 0, data: null };
const providerInfo = new Map();
async function printers() {
  if (printerCache.data && Date.now() - printerCache.at < 10 * 60e3) return printerCache.data;
  const id = await shopId(), raw = [];
  for (let page = 1; page <= 4; page++) {
    const r = await pf(`/shops/${id}/products.json?limit=50&page=${page}`);
    raw.push(...((r && r.data) || []));
    if (!r || !r.last_page || page >= r.last_page) break;
  }
  const provider = async (pid) => {
    if (!providerInfo.has(pid)) providerInfo.set(pid, pf(`/catalog/print_providers/${pid}.json`).catch(() => null));
    return providerInfo.get(pid);
  };
  const ship = (bid, pid) => pf(`/catalog/blueprints/${bid}/print_providers/${pid}/shipping.json`).catch(() => null);
  const shipTo = (sh, cc) => {
    const prof = ((sh && sh.profiles) || []).find((x) => (x.countries || []).includes(cc)) || ((sh && sh.profiles) || []).find((x) => (x.countries || []).includes('REST_OF_THE_WORLD'));
    return prof && prof.first_item ? { cents: prof.first_item.cost, currency: prof.first_item.currency || 'USD' } : null;
  };
  const blueprints = new Map();
  const options = async (bid) => {
    if (!blueprints.has(bid)) blueprints.set(bid, (async () => {
      const [bp, list] = await Promise.all([pf(`/catalog/blueprints/${bid}.json`).catch(() => null), pf(`/catalog/blueprints/${bid}/print_providers.json`).catch(() => [])]);
      const opts = [], todo = Array.isArray(list) ? list.slice() : [], fac = await factories(bid);
      // 6 printers at a time: a Gildan hoodie has ~20, one by one that's ~10 s
      await Promise.all(Array.from({ length: Math.min(6, todo.length) }, async () => { for (let o; (o = todo.shift());) {
        const [info, sh] = await Promise.all([provider(o.id), ship(bid, o.id)]);
        const loc = (info && info.location) || o.location || {};
        const cc = ccOf(loc.country);
        const made = fac ? fac.get(o.id) || null : null;
        opts.push({ id: o.id, title: o.title || (info && info.title) || `#${o.id}`, country: cc, city: loc.city || null, madeIn: made, eu: madeInEu(made, cc),
          days: sh && sh.handling_time ? `${sh.handling_time.value} ${sh.handling_time.unit}` : null, shipBE: shipTo(sh, 'BE'), shipUS: shipTo(sh, 'US') });
      } }));
      opts.sort((a, b) => (b.eu - a.eu) || String(a.country).localeCompare(String(b.country)));
      return { title: (bp && bp.title) || `Product #${bid}`, brand: bp && bp.brand, model: bp && bp.model, options: opts };
    })());
    return blueprints.get(bid);
  };
  await Promise.all([...new Set(raw.map((p) => p.blueprint_id))].map(options));
  const out = [];
  for (const p of raw) {
    const bp = await options(p.blueprint_id);
    const now = bp.options.find((o) => o.id === p.print_provider_id) || { id: p.print_provider_id, title: `#${p.print_provider_id}` };
    const vs = (p.variants || []).filter((v) => v.is_enabled !== false);
    const cost = vs.length ? Math.min(...vs.map((v) => Number(v.cost) || 0).filter(Boolean)) : null;
    const price = vs.length ? Math.min(...vs.map((v) => Number(v.price) || 0).filter(Boolean)) : null;
    out.push({ id: String(p.id), title: String(p.title || ''), visible: p.visible !== false, region: regionOf(p), blueprint: p.blueprint_id,
      product: bp.title, brandModel: [bp.brand, bp.model].filter(Boolean).join(' '), printer: now, costCents: Number.isFinite(cost) ? cost : null,
      priceCents: Number.isFinite(price) ? price : null, options: bp.options });
  }
  printerCache = { at: Date.now(), data: out };
  return out;
}

/* ---- find EU printers (admin, 2026-12-30): Printify catalogue products whose name matches (default: all-over-print shirts
   and jerseys) that at least one printer in the EU makes, with those printers. Read-only; 10-min cache per search. */
const findCache = new Map();
async function findEuPrinters(q) {
  const key = String(q || '').toLowerCase();
  const hit = findCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60e3) return hit.data;
  const re = q ? new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split(/\s*,\s*|\s+or\s+/i).filter(Boolean).join('|'), 'i')
    : /\(AOP\)|all[- ]over|sublimat|(sports|football|soccer|basketball|baseball|hockey) jersey/i;
  const [bps, provs] = await Promise.all([pf('/catalog/blueprints.json'), pf('/catalog/print_providers.json').catch(() => [])]);
  const where = new Map();
  for (const pv of Array.isArray(provs) ? provs : []) { const loc = pv.location || {}; where.set(pv.id, { country: ccOf(loc.country), city: loc.city || null }); }
  const list = (Array.isArray(bps) ? bps : []).filter((b) => re.test(`${b.title} ${b.brand || ''} ${b.model || ''}`)).slice(0, 80);
  const out = [], todo = list.slice();
  await Promise.all(Array.from({ length: Math.min(8, todo.length) }, async () => { for (let b; (b = todo.shift());) {
    const [ps, fac] = await Promise.all([pf(`/catalog/blueprints/${b.id}/print_providers.json`).catch(() => []), factories(b.id)]);
    const eu = [];
    for (const o of Array.isArray(ps) ? ps : []) {
      let w = where.get(o.id);
      if (!w) { const info = await pf(`/catalog/print_providers/${o.id}.json`).catch(() => null); const loc = (info && info.location) || {}; w = { country: ccOf(loc.country), city: loc.city || null }; where.set(o.id, w); }
      const made = fac ? fac.get(o.id) || null : null;
      if (madeInEu(made, w.country)) eu.push({ id: o.id, title: o.title, country: w.country, city: w.city, madeIn: made });
    }
    if (eu.length) out.push({ blueprint: b.id, title: b.title, brandModel: [b.brand, b.model].filter(Boolean).join(' '), image: (b.images || [])[0] || null, printers: eu });
  } }));
  out.sort((x, y) => String(x.title).localeCompare(String(y.title)));
  const data = { searched: list.length, matches: out };
  findCache.set(key, { at: Date.now(), data });
  return data;
}

module.exports = function mountMerch(app, d) {
  const { bucket, sendEmails, emailHtml, esc, baseUrl, requireAdmin } = d;   // d.stripe / d.supabase are read when used (getters)
  app.get('/api/merch/products', async (req, res) => {
    if (!token()) { res.set('Cache-Control', 'no-store'); return res.json({ products: [], live: false, currency: CURRENCY, countries: COUNTRIES }); }
    try {
      const list = await products();
      res.set('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=3600');
      res.json({ products: publicList(list), live: true, currency: CURRENCY, countries: COUNTRIES });
    } catch (e) {
      console.error('[merch products]', e.message);
      res.set('Cache-Control', 'no-store');
      res.status(502).json({ products: [], live: false, error: 'Printify didn’t answer', currency: CURRENCY, countries: COUNTRIES });
    }
  });

  app.post('/api/merch/checkout', async (req, res) => {
    if (!d.stripe) return res.status(503).json({ error: 'Checkout is not configured yet' });
    if (!token()) return res.status(503).json({ error: 'The shop isn’t connected yet' });
    try {
      const country = String((req.body && req.body.country) || '').toUpperCase();
      if (!COUNTRIES.includes(country)) return res.status(400).json({ error: 'Pick the country we ship to' });
      const items = await resolveLines(req.body && req.body.lines, country);
      const ship = await shippingCost(items, country);
      const origin = baseUrl(req);
      const metadata = { kind: 'merch', lines: pack(items), country };
      if (metadata.lines.length > 490) return res.status(400).json({ error: 'That’s a big order - split it in two, please' });
      const session = await d.stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: items.map((i) => ({
          quantity: i.qty,
          price_data: {
            currency: CURRENCY, unit_amount: i.variant.priceCents, tax_behavior: 'inclusive',
            product_data: {
              name: i.product.title,
              description: [i.variant.colour !== 'Default' ? i.variant.colour : '', i.variant.size !== 'One size' ? i.variant.size : ''].filter(Boolean).join(' · ') || undefined,
              ...(i.product.print && /^https:\/\//.test(i.product.print) ? { images: [i.product.print] } : {}),
            },
          },
        })),
        shipping_address_collection: { allowed_countries: [country] },
        shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', display_name: 'Standard shipping (printed for you)',
          fixed_amount: { amount: ship, currency: CURRENCY }, tax_behavior: 'inclusive',
          delivery_estimate: { minimum: { unit: 'business_day', value: 6 }, maximum: { unit: 'business_day', value: 15 } } } }],
        phone_number_collection: { enabled: true },
        metadata, payment_intent_data: { metadata },
        ...(process.env.MERCH_STRIPE_TAX === '1' ? { automatic_tax: { enabled: true } } : {}),
        success_url: `${origin}/merch?order=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/merch?order=cancelled`,
        allow_promotion_codes: true,
      });
      res.json({ url: session.url });
    } catch (e) {
      if (e.user) return res.status(409).json({ error: e.message });
      console.error('[merch checkout]', e.message);
      res.status(500).json({ error: 'Could not start the checkout - try again in a minute' });
    }
  });

  app.get('/api/merch/order', async (req, res) => {
    if (!d.stripe) return res.status(503).json({ error: 'not configured' });
    try {
      const id = String(req.query.session_id || '');
      if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return res.status(400).json({ error: 'bad session' });
      const s = await d.stripe.checkout.sessions.retrieve(id, { expand: ['line_items'] });
      if (!s || s.metadata?.kind !== 'merch') return res.status(404).json({ error: 'not a merch order' });
      if (s.payment_status === 'paid') onPaid(s).catch((e) => console.error('[merch order from thank-you page]', e.message));
      res.json({ paid: s.payment_status === 'paid', email: s.customer_details?.email || null,
        items: (s.line_items?.data || []).map((l) => ({ name: l.description, qty: l.quantity })), total: s.amount_total, currency: s.currency });
    } catch (e) { console.error('[merch order]', e.message); res.status(500).json({ error: 'could not load the order' }); }
  });

  /** Paid: send it to Printify exactly once (a marker in the private bucket), then email the buyer (and Jo). */
  async function onPaid(session) {
    if (!session || session.metadata?.kind !== 'merch' || session.payment_status !== 'paid') return;
    if (!d.supabase) throw new Error('d.supabase not configured');
    const marker = `merch-orders/${session.id}.json`;
    const claim = await d.supabase.storage.from(bucket).upload(marker, Buffer.from(JSON.stringify({ at: new Date().toISOString(), state: 'creating' })), { contentType: 'application/json', upsert: false });
    let printifyOrder = null;
    if (claim.error) {
      // already done or being done (webhook / thank-you page) - unless an earlier try failed: then pick up where it stopped
      const prev = await d.supabase.storage.from(bucket).download(marker).then((r) => r.data ? r.data.text() : '{}').then(JSON.parse).catch(() => ({}));
      if (prev.state !== 'failed') return;
      printifyOrder = prev.printifyOrder || null;
    }
    try {
      const full = session.line_items ? session : await d.stripe.checkout.sessions.retrieve(session.id);
      const cd = full.customer_details || {}, sh = full.collected_information?.shipping_details || full.shipping_details || {};
      const a = sh.address || cd.address || {}, name = String(sh.name || cd.name || '').trim();
      const [first, ...rest] = name.split(/\s+/);
      const id = await shopId();
      const order = printifyOrder ? { id: printifyOrder } : await pf(`/shops/${id}/orders.json`, { method: 'POST', body: JSON.stringify({
        external_id: session.id, label: `LW ${session.id.slice(-8)}`,
        line_items: unpack(full.metadata.lines), shipping_method: 1, is_printify_express: false, send_shipping_notification: true,
        address_to: { first_name: first || 'Customer', last_name: rest.join(' ') || '-', email: cd.email || '', phone: cd.phone || '',
          country: a.country || full.metadata.country, region: a.state || '', address1: a.line1 || '', address2: a.line2 || '', city: a.city || '', zip: a.postal_code || '' },
      }) });
      printifyOrder = order && order.id;   // made: a retry must never make it twice
      await d.supabase.storage.from(bucket).upload(marker, Buffer.from(JSON.stringify({ at: new Date().toISOString(), state: 'created', printifyOrder })), { contentType: 'application/json', upsert: true });
      if (process.env.MERCH_HOLD_ORDERS !== '1' && order && order.id) await pf(`/shops/${id}/orders/${order.id}/send_to_production.json`, { method: 'POST', body: '{}' });
      const held = process.env.MERCH_HOLD_ORDERS === '1';   // 'held' = a Printify draft Jo still has to send (admin: Merch orders)
      await d.supabase.storage.from(bucket).upload(marker, Buffer.from(JSON.stringify({ at: new Date().toISOString(), state: held ? 'held' : 'sent', printifyOrder: order && order.id })), { contentType: 'application/json', upsert: true });
      const items = unpack(full.metadata.lines), list = await products().catch(() => []);
      const rows = items.map((i) => { const p = findProduct(list, i.product_id), v = p && p.variants.find((x) => x.id === i.variant_id);
        return `${i.quantity} × ${esc(p ? p.title : 'Item')}${v ? ' · ' + esc([v.colour !== 'Default' ? v.colour : '', v.size !== 'One size' ? v.size : ''].filter(Boolean).join(' · ')) : ''}`; });
      const html = emailHtml({ heading: 'Your order is in', paragraphs: [
        `Thanks${first ? ' ' + esc(first) : ''}! It's being printed just for you and should reach you in about 1–2 weeks. You'll get a tracking email when it's on its way.`,
        rows.join('<br>'), 'Questions? Just reply to this email.'] });
      const mails = [];
      if (cd.email) mails.push({ to: cd.email, subject: 'Your Lightning Wolves order is in', html });
      if (process.env.MERCH_NOTIFY_EMAIL) mails.push({ to: process.env.MERCH_NOTIFY_EMAIL, subject: `New merch order (${rows.length} item${rows.length === 1 ? '' : 's'})`, html });
      if (mails.length) await sendEmails(mails);
    } catch (e) {
      // leave the marker saying what failed, so it shows up and can be retried by hand; never charge twice for a retry
      await d.supabase.storage.from(bucket).upload(marker, Buffer.from(JSON.stringify({ at: new Date().toISOString(), state: 'failed', printifyOrder, error: String(e.message).slice(0, 500) })), { contentType: 'application/json', upsert: true }).catch(() => {});
      console.error('[merch onPaid]', session.id, e.message);
      throw e;
    }
  }

  /* ---------- admin: Merch orders (AdminMembersPage tab) ---------- */
  const readMarker = (sid) => d.supabase.storage.from(bucket).download(`merch-orders/${sid}.json`)
    .then((r) => r.data ? r.data.text().then(JSON.parse) : null).catch(() => null);
  const writeMarker = (sid, m) => d.supabase.storage.from(bucket).upload(`merch-orders/${sid}.json`, Buffer.from(JSON.stringify({ ...m, at: new Date().toISOString() })), { contentType: 'application/json', upsert: true });
  const okSession = (id) => /^cs_[A-Za-z0-9_]+$/.test(String(id || ''));
  async function adminOnly(req, res) {
    if (!requireAdmin) { res.status(503).json({ error: 'admin check not configured' }); return false; }
    if (!(await requireAdmin(req, res))) return false;
    if (!d.stripe || !d.supabase) { res.status(503).json({ error: 'Stripe / Supabase not configured' }); return false; }
    return true;
  }
  // a few at a time: Printify allows plenty, but a big list shouldn't fire 100 requests at once
  async function mapLimit(list, n, fn) {
    const out = new Array(list.length); let i = 0;
    await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k]).catch(() => null); } }));
    return out;
  }

  app.get('/api/merch/admin/orders', async (req, res) => {
    try {
      if (!(await adminOnly(req, res))) return;
      const sessions = [];
      let after;
      for (let page = 0; page < 5; page++) {   // the newest 500 Checkout sessions (all kinds), merch ones kept
        const r = await d.stripe.checkout.sessions.list({ limit: 100, status: 'complete', ...(after ? { starting_after: after } : {}) });
        for (const s of r.data) if (s.metadata?.kind === 'merch' && s.payment_status === 'paid') sessions.push(s);
        if (!r.has_more || !r.data.length) break;
        after = r.data[r.data.length - 1].id;
      }
      const list = token() ? await products().catch(() => []) : [];
      const id = token() ? await shopId().catch(() => null) : null;
      const markers = await mapLimit(sessions, 8, (s) => readMarker(s.id));
      const pfOrders = await mapLimit(markers, 4, (m) => id && m && m.printifyOrder ? pf(`/shops/${id}/orders/${m.printifyOrder}.json`) : Promise.resolve(null));
      const orders = sessions.map((s, k) => {
        const m = markers[k] || null, po = pfOrders[k] || null;
        const cd = s.customer_details || {}, sh = s.collected_information?.shipping_details || s.shipping_details || {};
        const a = sh.address || cd.address || {};
        const items = unpack(s.metadata.lines).map((i) => {
          const p = findProduct(list, i.product_id), v = p && p.variants.find((x) => x.id === i.variant_id);
          return { title: p ? p.title : 'Item ' + i.product_id.slice(-4), colour: v && v.colour !== 'Default' ? v.colour : null,
            size: v && v.size !== 'One size' ? v.size : null, qty: i.quantity, image: p ? p.print || null : null };
        });
        // state: what still needs Jo. 'none' = paid but no marker yet (webhook not run / missed): Retry makes it.
        let state = m ? m.state : 'none';
        const pfStatus = po ? String(po.status || '') : null;
        if (state === 'sent' && pfStatus === 'on-hold') state = 'held';   // older orders were written as 'sent' while held
        if (state === 'held' && pfStatus && !['on-hold', 'pending'].includes(pfStatus)) state = 'sent';   // sent from Printify itself
        return {
          session: s.id, label: `LW ${s.id.slice(-8)}`, created: new Date(s.created * 1000).toISOString(),
          email: cd.email || null, name: sh.name || cd.name || null, phone: cd.phone || null,
          address: [a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state, a.country].filter(Boolean),
          country: a.country || s.metadata.country || null,
          total: s.amount_total, shipping: s.shipping_cost?.amount_total ?? s.total_details?.amount_shipping ?? null, currency: s.currency,
          items, state, error: m && m.error ? m.error : null, printifyOrder: m ? m.printifyOrder || null : null,
          printifyStatus: pfStatus,
          tracking: po && Array.isArray(po.shipments) ? po.shipments.map((x) => ({ carrier: x.carrier || null, number: x.number || null, url: x.url || null })) : [],
          stripeUrl: s.payment_intent ? `https://dashboard.stripe.com/${s.livemode ? '' : 'test/'}payments/${s.payment_intent}` : null,
        };
      });
      res.set('Cache-Control', 'no-store');
      res.json({ orders, hold: process.env.MERCH_HOLD_ORDERS === '1', connected: !!token() });
    } catch (e) { console.error('[merch admin orders]', e.message); res.status(500).json({ error: 'Could not load the orders: ' + e.message.slice(0, 200) }); }
  });

  app.post('/api/merch/admin/orders/:session/send', async (req, res) => {
    try {
      if (!(await adminOnly(req, res))) return;
      const sid = req.params.session;
      if (!okSession(sid)) return res.status(400).json({ error: 'bad session' });
      const m = await readMarker(sid);
      if (!m || !m.printifyOrder) return res.status(409).json({ error: 'No Printify order for this one yet - use Retry first' });
      const id = await shopId();
      await pf(`/shops/${id}/orders/${m.printifyOrder}/send_to_production.json`, { method: 'POST', body: '{}' });
      await writeMarker(sid, { state: 'sent', printifyOrder: m.printifyOrder });
      res.json({ ok: true, state: 'sent' });
    } catch (e) { console.error('[merch admin send]', e.message); res.status(e.status === 400 ? 409 : 500).json({ error: 'Printify said no: ' + e.message.slice(0, 200) }); }
  });

  // who prints each piece + the other printers Printify has for it (read-only, admin)
  app.get('/api/merch/admin/printers', async (req, res) => {
    try {
      if (!requireAdmin) return res.status(503).json({ error: 'admin check not configured' });
      if (!(await requireAdmin(req, res))) return;
      if (!token()) return res.json({ connected: false, products: [] });
      res.json({ connected: true, currency: CURRENCY, products: await printers() });
    } catch (e) { console.error('[merch admin printers]', e.message); res.status(500).json({ error: 'Could not read Printify: ' + e.message.slice(0, 200) }); }
  });
  app.get('/api/merch/admin/printers/find', async (req, res) => {
    try {
      if (!requireAdmin) return res.status(503).json({ error: 'admin check not configured' });
      if (!(await requireAdmin(req, res))) return;
      if (!token()) return res.json({ connected: false, searched: 0, matches: [] });
      res.json({ connected: true, ...(await findEuPrinters(String(req.query.q || '').slice(0, 60).trim())) });
    } catch (e) { console.error('[merch admin find]', e.message); res.status(500).json({ error: 'Could not search Printify: ' + e.message.slice(0, 200) }); }
  });
  app.post('/api/merch/admin/orders/:session/retry', async (req, res) => {
    try {
      if (!(await adminOnly(req, res))) return;
      const sid = req.params.session;
      if (!okSession(sid)) return res.status(400).json({ error: 'bad session' });
      const m = await readMarker(sid);
      if (m && m.state !== 'failed') return res.status(409).json({ error: `This order is already ${m.state}` });
      const s = await d.stripe.checkout.sessions.retrieve(sid);
      await onPaid(s);   // picks up a failed one where it stopped (an existing Printify order is reused, never made twice)
      const after = await readMarker(sid);
      res.json({ ok: true, state: after ? after.state : 'none' });
    } catch (e) { console.error('[merch admin retry]', e.message); res.status(500).json({ error: 'Still failing: ' + e.message.slice(0, 200) }); }
  });

  return { onPaid };
};
module.exports.toProduct = toProduct;   // for the test
module.exports.pairTwins = pairTwins;
module.exports.regionOf = regionOf;
module.exports.COUNTRIES = COUNTRIES;
module.exports.printers = printers;   // for the test
module.exports.findEuPrinters = findEuPrinters;
