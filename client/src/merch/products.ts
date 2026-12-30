// Lightning Wolves Merch: the catalogue.
// For now SAMPLE products (the layout, Jo 2026-11-30). Later they come from Printify (an "API" store): the same shape,
// filled by /api/merch/products from Printify's products (title, variants = colour × size, prices, mockup images).

import { locale } from "./i18n";

export type Garment = "hoodie" | "tee" | "cap" | "tote" | "pack";
export type Brand = "lazy-jo" | "lightning-wolves" | "zirka";

export interface Colour {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  /** a US/EU pair: the US copy's Printify id (lib/merch.js publicList) */
  twin?: string;
  title: string;
  brand: Brand;
  garment: Garment;
  priceCents: number;
  colours: Colour[];
  sizes: string[];
  /** the artwork printed on it */
  print: string;
  /** a logo (transparent) rather than a square picture */
  printIsLogo?: boolean;
  tag?: string;
  /** the giant word behind it on its page */
  word: string;
  /** the colour its page takes (from its artwork) */
  tone: string;
  blurb: string;
  details: string[];
  /** real photos (Jo's Printify mockups): front/back cut out so the piece floats on the page; gallery = the model shots */
  photos?: { front: string; back?: string; gallery: string[]; studio?: boolean; /** show the back as its picture (hoodies: the print is on the back) */ backFirst?: boolean; /** Jo wearing it (the "Lazy" switch next to Front / Back) */ worn?: string };
  /** live from Printify: every colour × size with its own price (the server re-checks prices at checkout) */
  variants?: { id: number; colour: string; size: string; priceCents: number; available: boolean }[];
  live?: boolean;
  /** made and shipped by the wolf himself (Zirka's mystery pack), not printed by Printify: it stays in the shop when the
   *  Printify list arrives, and its page says how it ships */
  maker?: boolean;
  /** its own "Ships" line on its page (default: printed to order) */
  ships?: string;
  /** sold elsewhere (Zirka's pack: Amazon, Jo 2026-12-07): the page links out instead of adding to the cart; url null = not listed yet */
  shop?: { name: string; url: string | null };
  /** the labels of its `details` rows (default Made / Print / Care) */
  labels?: string[];
}

export const BRANDS: Record<Brand, { name: string; accent: string }> = {
  "lazy-jo": { name: "Lazy Jo", accent: "#f5c518" },
  "lightning-wolves": { name: "Lightning Wolves", accent: "#f0f0f4" },
  zirka: { name: "Zirka", accent: "#9b6dff" },
};

const APPAREL = ["S", "M", "L", "XL", "XXL"];

export const SAMPLE = true;

/** Jo's Printify products replace the built-in list once /api/merch/products answers (same array, so imports stay live).
 *  LOOKS dresses a Printify product (by its Printify id) in our own cut-out photos, giant word and colour. */
export const LOOKS: Record<string, Partial<Product>> = {};
// Jo's two Printify jerseys (2026-12-01) wear the cut-outs, names and copy of the built-in pieces; price, sizes and stock stay Printify's
const DRESS: Record<string, string> = { "6b0ef161d32c4af46c0ba557": "stay-up-varsity", "6b0ef161d32c4af46c0ba556": "stay-up-photo" };
function dressFromBuiltIn() {
  for (const [pid, sid] of Object.entries(DRESS)) {
    const b = BUILT_IN.find((x) => x.id === sid); if (!b) continue;
    LOOKS[pid] = { title: b.title, word: b.word, tone: b.tone, tag: b.tag, blurb: b.blurb, details: b.details, photos: b.photos, print: b.print };
  }
}
/** the shop's order (Jo 2026-12-02), by title: these first in this order, anything else after them in Printify's order */
const SHOP_ORDER = ["Stay Up Baseball Jersey", "Stay Up Photo Tee", "Stay Up Varsity Tee", "Stay Up Hoodie"];
const rank = (p: Product) => { const i = SHOP_ORDER.indexOf(p.title); return i < 0 ? SHOP_ORDER.length : i; };
/** our own words for a Printify product, by its shop title (Printify's own copy is generic) */
const COPY: Record<string, Partial<Product>> = {
  // the button-up baseball jersey (Jo 2026-12-30): Printify #593, only printer = Subliminator, made in China -> slower than the rest
  "Stay Up Baseball Jersey": {
    tag: "New", tone: "#1c1430",
    blurb: "STAY UP in college letters right across the buttons, LAZY JO above it, the saucer below. On the back: Keep on going, can't stop.",
    details: ["Real button-up baseball jersey, white buttons", "Medium-weight polyester, 230 g/m², dries fast", "Printed all over, just for you"],
    ships: "Printed to order, usually 2–3 weeks to arrive",
  },
  "Stay Up Hoodie": {
    tag: "New", tone: "#1b1726",
    blurb: "STAY UP big on the back with the saucer and LAZY JO, the same piece small on the chest. Black, heavy and warm.",
    details: ["Soft cotton-rich fleece, kangaroo pocket", "Printed front and back", "Printed on demand, just for you"],
  },
};
/** our own cut-outs of a Printify product's flat front/back (by shop title) so it floats like the tees; its gallery stays Printify's */
const CUTOUTS: Record<string, { front: string; back: string }> = {
  "Stay Up Hoodie": { front: "/merch/products/stay-up-hoodie/front.webp", back: "/merch/products/stay-up-hoodie/back.webp" },
};
function withCutout(p: Product): Product {
  const c = CUTOUTS[p.title]; if (!c || !p.photos) return p;
  const backFirst = p.photos.backFirst;
  return { ...p, print: backFirst ? c.back : c.front, photos: { ...p.photos, front: c.front, back: c.back, studio: undefined } };
}
export function setLiveProducts(list: Product[]) {
  if (!Object.keys(LOOKS).length) dressFromBuiltIn();
  const dressed = list.map((p) => withCutout({ ...p, ...(COPY[p.title] || {}), ...(LOOKS[p.id] || (p.twin && LOOKS[p.twin]) || {}) })).map((p, i) => ({ p, i }))
    .sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p);
  PRODUCTS.splice(0, PRODUCTS.length, ...dressed, ...BUILT_IN.filter((p) => p.maker));
}
/** the price for a colour + size (the lowest one while no size is picked) */
export function priceFor(p: Product, colour?: string, size?: string | null) {
  const v = p.variants?.find((x) => (!colour || x.colour === colour || p.colours.length === 1) && x.size === size);
  return v ? v.priceCents : p.priceCents;
}
export const soldOut = (p: Product, colour: string, size: string) =>
  !!p.variants && !p.variants.some((x) => (x.colour === colour || p.colours.length === 1) && x.size === size && x.available);

// The merch home is the storm (Jo 2026-11-30): every wolf is a door into its own world, with its own intro.
// Open now: Lazy Jo (his city film) and the Lightning Wolves pack. The other wolves show only as their coloured heads, no
// names yet, until they have a drop - give one a `World` entry (brand, products, intro) to open its door.
export interface World {
  id: Brand;
  name: string;
  /** no big door of its own: a small wolf in the row that swaps into Lazy Jo's door when tapped, open (Jo 2026-12-07: "it's a little fun") */
  swap?: boolean;
  /** its door shows the wolf from the logo in its colour, or the whole Lightning Wolves logo */
  mark: "wolf" | "logo";
  rgb: [number, number, number];
  /** the giant word on its page */
  word: string;
  pre: string;
  lede: string;
  /** its intro: a film (Supabase `media`), or the live 3D city (city.ts) with these covers on its billboards and words on its screens */
  /** hd = the full-HD file for big screens (laptops, tablets, TVs); phones and data-saver get `src` (lighter) */
  film?: { src: string; hd?: string; poster: string; fill?: boolean; bw?: boolean };
  city?: { covers: string[]; words: string[]; ticker: string; videos: string[]; wall?: { src: string; small: string; cols: number; rows: number }; merch?: { image: string; title: string }; logo: string };
  /** gold titles + song credit over the intro (off for Lazy Jo: the city shows "LAZY JO WORLD" itself, once) */
  titles?: boolean;
  /** the song under its intro (instead of the film's own sound): `bars` = where the titles land, `kicks` = the flashes (seconds) */
  song?: { src: string; title: string; bars: number[]; kicks: number[]; length: number };
  /** the piece standing in its hero */
  hero: string;
  /** a photo standing in the hero instead of the piece (Jo 2026-12-01: his studio shot for Lazy Jo); its black melts into the night */
  photo?: { src: string; small: string; alt: string;
    /** the person cut out (transparent webp, same square): drawn over the name, so the name sits behind them like a magazine title */
    cut?: { src: string; small: string };
    /** fractions of the square photo: fx = the face's x (kept centred), ny = the name's centre line */
    title?: { fx: number; ny: number };
    /** false = no name over the photo (Jo 2026-12-01: "best without my name" - the header already says it): `pre` becomes the title */
    name?: boolean };
  /** a deep-space backdrop behind its hero and product pages (Zirka): wide = screens, tall = phones */
  space?: { wide: string; tall: string };
  /** the quiet line under its shop */
  ships?: string;
  /** the small line at the top of its hero (default "<name> · Official merch") */
  eyebrow?: string;
}
const MEDIA = "https://wjvvkffroujkhbisxnab.supabase.co/storage/v1/object/public/media";
export const WORLDS: World[] = [
  { id: "lazy-jo", name: "Lazy Jo", mark: "wolf", rgb: [245, 197, 24], word: "Lazy Jo", pre: "The Stay Up drop", hero: "stay-up-varsity", titles: false,
    photo: { src: "/merch/lazy-jo-hero.webp", small: "/merch/lazy-jo-hero-sm.webp", alt: "Lazy Jo in the studio, headphones on, shouting into the mic",
      name: false, title: { fx: 0.55, ny: 0.5 } },
    lede: "Straight out the booth. Printed the moment you order.",
    // Lightning Wolves City rendered in Blender on Jo's laptop (scripts/encode-merch-intro.js uploads it); until it's there - or if
    // it can't load - the live 3D city below plays instead
    // v1 = 1280x720 (10 MB, phones), v2 = 1920x1080 (28 MB, big screens) - same 912 frames (2026-12-05)
    // OFF (Jo 2026-12-05: didn't like the Blender film; it went live without a preview - never again: show Jo first). Files stay in
    // the bucket. To bring a film back: film: { src: `${MEDIA}/merch/lazy-jo-city-v1.mp4`, hd: `${MEDIA}/merch/lazy-jo-city-v2.mp4`, poster: `${MEDIA}/merch/lazy-jo-city-v2-poster.jpg`, fill: true },
    // Lightning Wolves City, live in 3D (city.ts; Jo 2026-12-01: "a similar world but better", not the old film)
    city: {
      // Jo 2026-12-01: pictures only (covers - Get What I Want + LA Vibe first - and his photos), text ONCE: "LAZY JO WORLD"; no merch
      // Jo 2026-12-05: only these 3 covers (Peace Inside, Stay Up 2, I'm Lost), the rest his photos
      covers: ["/merch/city/stage-live.webp", "/lazyjo/covers/16-peace-inside.webp", "/merch/city/singing.webp", "/merch/city/with-6ix9ine-1.webp", "/lazyjo/covers/20-stay-up-2.webp", "/merch/city/stage-red.webp", "/merch/city/salute.webp", "/lazyjo/covers/01-im-lost.webp", "/merch/city/spotify-100k.webp", "/merch/city/studio.webp", "/merch/city/with-6ix9ine-2.webp"],
      words: ["LAZY JO WORLD"],
      ticker: "",
      // his music videos + his live show and the Brussels crowd (Jo: those have to move too); phones play the first 5
      videos: ["lazyjo/videos/la-vibe-mwucv7i6", "wolves/lazy-jo-performance", "lazyjo/videos/stay-up-mwubgdex", "lazyjo/ddg-crowd", "lazyjo/videos/feel-like-that-mwubfy8z",
        "lazyjo/videos/rollercoaster-mwubftsn", "lazyjo/videos/peace-inside-mwubg9dt", "lazyjo/videos/fall-in-love-again-mwubgg3m"].map((f) => `${MEDIA}/${f}.mp4`),
      // all 8 in one 4x2 grid video (30 s loop, black bars cropped; live show from 0:04, Brussels from 0:36) - made in the
      // scratchpad, staged in media-uploads/merch/city/, Jo uploads with upload-media.js; until then the separate clips play
      wall: { src: `${MEDIA}/merch/city/videos-wall.mp4`, small: `${MEDIA}/merch/city/videos-wall-sm.mp4`, cols: 4, rows: 2 },
      logo: "/merch/logo-wide.png",
    },
    // The Insane hook (0:00-0:37, cut by Jo with scripts/cut-intro-song.js → public media/merch/insane-hook.mp3). ~77 BPM, a bar
    // every 3.12 s; quiet until the drop at 11.63 s. bars = the titles' moments: presents, "the world of", LAZY JO on the drop,
    // name out, then the credit window. kicks = the flashes (the drop's fill thinned out so it never strobes).
    song: { src: `${MEDIA}/merch/insane-hook.mp3`, title: "Insane", length: 38.0,
      bars: [1.32, 7.55, 11.63, 13.77, 20.0, 26.23],
      kicks: [1.32, 3.83, 4.55, 6.15, 6.92, 7.55, 8.48, 11.63, 12.26, 13.77, 14.35, 15.51, 16.88, 17.46, 18.62, 18.83, 19.99, 20.57, 21.73, 23.1, 23.71,
        24.87, 25.08, 26.24, 26.82, 27.98, 29.35, 29.93, 31.09, 31.3, 32.46, 33.04, 34.2, 35.57] } },
  // Zirka's world (Jo 2026-12-07): his Poké-Monde mystery pack floating in deep space. Zirka sells it on Amazon: this is its
  // showcase, the button links out (product `shop`), no cart/checkout here. Our own backdrop (scratchpad zirka/space_bg.py);
  // no official card-game logos or card art anywhere on the page, only Zirka's own pouch
  { id: "zirka", name: "Zirka", swap: true, mark: "wolf", rgb: [155, 109, 255], word: "Mystery", pre: "Poké-Monde", hero: "poke-monde-mystery-pack",
    lede: "Two sealed French boosters, one guaranteed ultra-rare and a JAVEDA card from Lazy Jo in every pack. French edition only, for now.",
    space: { wide: "/merch/zirka/space-wide.webp", tall: "/merch/zirka/space-tall.webp" },
    eyebrow: "Zirka · Mystery pack · Français",
    ships: "Sold on Amazon <i>·</i> Shipped by Zirka" },
  { id: "lightning-wolves", name: "Lightning Wolves", mark: "logo", rgb: [130, 165, 255], word: "Pack", pre: "Wear the", hero: "",
    lede: "The Lightning Wolves mark, for everyone who runs with the pack. The first pack drop is on its way." },
];
/** wolves whose door isn't open yet. Tapping one shows it behind a LOCKED band: Zirka and Rosakay with their name; the others
 *  only as their colour, no name (Jo 2026-11-30: not officially in the team yet). Same colours as src/data/wolves.ts. */
/** `id` = its waiting list (merch_waitlist.wolf) - colour names for the wolves that aren't announced yet */
export const COMING: { id: string; rgb: [number, number, number]; name?: string }[] = [
  { id: "rosakay", rgb: [255, 149, 0], name: "Rosakay" },
  { id: "blue", rgb: [130, 177, 255] }, { id: "green", rgb: [105, 240, 174] }, { id: "red", rgb: [229, 57, 53] },
];
export const worldOf = (id: string | null | undefined) => WORLDS.find((w) => w.id === id);

export const PRODUCTS: Product[] = [
  // Jo's real pieces only (Printify, 2026-12-01; the layout samples are gone). Prices are placeholders until they come from Printify.
  {
    id: "stay-up-varsity", word: "Stay Up", tone: "#2a1452", title: "Stay Up Varsity Tee", brand: "lazy-jo", garment: "tee", priceCents: 3500, tag: "New",
    colours: [{ name: "White", hex: "#f4f4f2" }], sizes: APPAREL, print: "/merch/products/stay-up-varsity/front.webp",
    photos: { front: "/merch/products/stay-up-varsity/front.webp", back: "/merch/products/stay-up-varsity/back.webp", gallery: [
      "/merch/products/stay-up-varsity/model-front.webp", "/merch/products/stay-up-varsity/model-back.webp", "/merch/products/stay-up-varsity/close.webp", "/merch/products/stay-up-varsity/side-left.webp", "/merch/products/stay-up-varsity/side-right.webp", "/merch/products/stay-up-varsity/collar.webp"],
      worn: "/merch/products/stay-up-varsity/lazy.webp" },   // Jo on stage in it (2026-12-02), cut out of the photo
    blurb: "LAZY JO · STAY UP in purple varsity letters with the saucer up front. On the back: Keep on going, can't stop.",
    details: ["100% polyester, light sports fabric", "Printed front and back", "Printed on demand, just for you"],
  },
  {
    id: "stay-up-photo", word: "Stay Up", tone: "#1a1a1e", title: "Stay Up Photo Tee", brand: "lazy-jo", garment: "tee", priceCents: 3900, tag: "New",
    colours: [{ name: "White", hex: "#f4f4f2" }], sizes: APPAREL, print: "/merch/products/stay-up-photo/front.webp",
    photos: { front: "/merch/products/stay-up-photo/front.webp", back: "/merch/products/stay-up-photo/back.webp", gallery: [
      "/merch/products/stay-up-photo/model-front.webp", "/merch/products/stay-up-photo/model-back.webp", "/merch/products/stay-up-photo/close.webp", "/merch/products/stay-up-photo/side-left.webp", "/merch/products/stay-up-photo/side-right.webp", "/merch/products/stay-up-photo/collar.webp"] },
    blurb: "Lazy Jo pointing to the sky, printed down the side. On the back: the crowd with their hands up, STAY UP.",
    details: ["100% polyester, light sports fabric", "Photo print front and back", "Printed on demand, just for you"],
  },
  {
    id: "poke-monde-mystery-pack", word: "Mystery", tone: "#2a1670", title: "Poké-Monde Mystery Pack (FR)", brand: "zirka", garment: "pack", priceCents: 3495, tag: "New · FR",
    maker: true, shop: { name: "Amazon", url: null }, colours: [{ name: "Default", hex: "#5b3fd1" }], sizes: ["One size"], print: "/merch/products/poke-monde/front.webp",
    photos: { front: "/merch/products/poke-monde/front.webp", gallery: [] },
    blurb: "Zirka’s mystery pack: two sealed French boosters of 10 cards each and one ultra-rare card, guaranteed. Every pack also hides a JAVEDA card from Lazy Jo. Only in French for now.",
    labels: ["Language", "Inside", "Rare", "Bonus"],
    details: ["French edition only (for now)", "2 sealed French boosters, 10 cards each", "1 ultra-rare card, guaranteed in every pack", "A JAVEDA card from Lazy Jo (in French)"],
    ships: "Sold on Amazon, sent by Zirka",
  },
];

/** the built-in pieces, kept for their looks once the live list replaces PRODUCTS */
const BUILT_IN: Product[] = PRODUCTS.slice();

export const euro = (cents: number) =>
  new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" }).format(cents / 100);
