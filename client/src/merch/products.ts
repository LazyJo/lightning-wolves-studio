// Lightning Wolves Merch: the catalogue.
// For now SAMPLE products (the layout, Jo 2026-11-30). Later they come from Printify (an "API" store): the same shape,
// filled by /api/merch/products from Printify's products (title, variants = colour × size, prices, mockup images).

export type Garment = "hoodie" | "tee" | "cap" | "tote";
export type Brand = "lazy-jo" | "lightning-wolves";

export interface Colour {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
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
  photos?: { front: string; back?: string; gallery: string[] };
}

export const BRANDS: Record<Brand, { name: string; accent: string }> = {
  "lazy-jo": { name: "Lazy Jo", accent: "#f5c518" },
  "lightning-wolves": { name: "Lightning Wolves", accent: "#f0f0f4" },
};

const APPAREL = ["S", "M", "L", "XL", "XXL"];
const LOGO = "/LightningWolvesLogoTransparentBG.png";

export const SAMPLE = true;

// The merch home is the storm (Jo 2026-11-30): every wolf is a door into its own world, with its own intro.
// Open now: Lazy Jo (his city film) and the Lightning Wolves pack. The other wolves show only as their coloured heads, no
// names yet, until they have a drop - give one a `World` entry (brand, products, intro) to open its door.
export interface World {
  id: Brand;
  name: string;
  /** its door shows the wolf from the logo in its colour, or the whole Lightning Wolves logo */
  mark: "wolf" | "logo";
  rgb: [number, number, number];
  /** the giant word on its page */
  word: string;
  pre: string;
  lede: string;
  /** its intro film (Supabase `media`), if it has one */
  film?: { src: string; poster: string };
  /** the song under its intro (instead of the film's own sound): `bars` = where the titles land, `kicks` = the flashes (seconds) */
  song?: { src: string; title: string; bars: number[]; kicks: number[] };
  /** the piece standing in its hero */
  hero: string;
}
const MEDIA = "https://wjvvkffroujkhbisxnab.supabase.co/storage/v1/object/public/media";
export const WORLDS: World[] = [
  { id: "lazy-jo", name: "Lazy Jo", mark: "wolf", rgb: [245, 197, 24], word: "Lazy Jo", pre: "The world of", hero: "stay-up-varsity",
    lede: "The covers off the records, on pieces made for late nights. Printed the moment you order it.",
    film: { src: `${MEDIA}/merch/intro.mp4`, poster: `${MEDIA}/merch/intro-poster.jpg` },
    // Insane (Jo 2026-11-30): its public 30 s preview, the same file the Universe plays - nothing new uploaded. ~77 BPM, a bar every 3.12 s.
    song: { src: `${MEDIA}/lazyjo/previews/insane.mp3`, title: "Insane",
      bars: [0.56, 3.69, 6.8, 9.91, 13.03, 16.16],
      kicks: [0.56, 1.74, 1.93, 2.14, 3.11, 3.69, 4.85, 6.22, 6.66, 6.8, 7.96, 8.17, 9.33, 9.8, 9.91, 10.59, 11.1, 12.45, 13.03, 13.77, 14.21, 14.4, 15.58, 16.16, 17.32] } },
  { id: "lightning-wolves", name: "Lightning Wolves", mark: "logo", rgb: [130, 165, 255], word: "Pack", pre: "Wear the", hero: "pack-hoodie",
    lede: "The Lightning Wolves mark. For everyone who runs with the pack." },
];
/** wolves whose door isn't open yet. Tapping one shows it behind a LOCKED band: Zirka and Rosakay with their name; the others
 *  only as their colour, no name (Jo 2026-11-30: not officially in the team yet). Same colours as src/data/wolves.ts. */
export const COMING: { rgb: [number, number, number]; name?: string }[] = [
  { rgb: [155, 109, 255], name: "Zirka" }, { rgb: [255, 149, 0], name: "Rosakay" },
  { rgb: [130, 177, 255] }, { rgb: [105, 240, 174] }, { rgb: [229, 57, 53] },
];
export const worldOf = (id: string | null | undefined) => WORLDS.find((w) => w.id === id);

export const PRODUCTS: Product[] = [
  // Jo's first real pieces (Printify, 2026-12-01). Prices are placeholders until they come from Printify.
  {
    id: "stay-up-varsity", word: "Stay Up", tone: "#2a1452", title: "Stay Up Varsity Tee", brand: "lazy-jo", garment: "tee", priceCents: 3500, tag: "New",
    colours: [{ name: "White", hex: "#f4f4f2" }], sizes: APPAREL, print: "/merch/products/stay-up-varsity/front.webp",
    photos: { front: "/merch/products/stay-up-varsity/front.webp", back: "/merch/products/stay-up-varsity/back.webp", gallery: [
      "/merch/products/stay-up-varsity/model-front.webp", "/merch/products/stay-up-varsity/model-back.webp", "/merch/products/stay-up-varsity/close.webp", "/merch/products/stay-up-varsity/side-left.webp", "/merch/products/stay-up-varsity/side-right.webp", "/merch/products/stay-up-varsity/collar.webp"] },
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
    id: "lbmq-hoodie", word: "QUICK", tone: "#3a1606", title: "Life Be Moving Quick Hoodie", brand: "lazy-jo", garment: "hoodie", priceCents: 5500, tag: "Sample",
    colours: [{ name: "Black", hex: "#141416" }, { name: "Sand", hex: "#d9ccb2" }], sizes: APPAREL,
    print: "/lazyjo/covers/s01-life-be-moving-quick.webp",
    blurb: "The sunset over the Erasmus bridge, on a heavy hoodie made for late nights.",
    details: ["Heavyweight cotton blend", "Cover print on the chest", "Printed on demand, just for you"],
  },
  {
    id: "javeda-tee", word: "JAVEDA", tone: "#24123e", title: "JAVEDA Album Tee", brand: "lazy-jo", garment: "tee", priceCents: 3200, tag: "Sample",
    colours: [{ name: "Black", hex: "#141416" }, { name: "White", hex: "#f2f1ec" }], sizes: APPAREL,
    print: "/javeda/fans/album.jpg",
    blurb: "The playable album, on a tee. Played all 28 levels? Wear it.",
    details: ["100% cotton", "Album art on the chest", "Printed on demand, just for you"],
  },
  {
    id: "pack-hoodie", word: "PACK", tone: "#16161c", title: "Pack Logo Hoodie", brand: "lightning-wolves", garment: "hoodie", priceCents: 5900,
    colours: [{ name: "Black", hex: "#141416" }, { name: "Bone", hex: "#e7e1d4" }], sizes: APPAREL,
    print: LOGO, printIsLogo: true,
    blurb: "The Lightning Wolves mark. For everyone who runs with the pack.",
    details: ["Heavyweight cotton blend", "Logo on the chest", "Printed on demand, just for you"],
  },
  {
    id: "insane-tee", word: "INSANE", tone: "#1c1c1c", title: "INSANE Tee", brand: "lazy-jo", garment: "tee", priceCents: 3200, tag: "Sample",
    colours: [{ name: "White", hex: "#f2f1ec" }, { name: "Black", hex: "#141416" }], sizes: APPAREL,
    print: "/lazyjo/covers/s04-insane.webp",
    blurb: "The black-and-white cover of the 2027 single, before it drops.",
    details: ["100% cotton", "Cover print on the chest", "Printed on demand, just for you"],
  },
  {
    id: "pack-cap", word: "PACK", tone: "#111a30", title: "Pack Cap", brand: "lightning-wolves", garment: "cap", priceCents: 2800,
    colours: [{ name: "Black", hex: "#141416" }, { name: "Navy", hex: "#1c2740" }], sizes: ["One size"],
    print: LOGO, printIsLogo: true,
    blurb: "Six panels, curved brim, the wolf up front.",
    details: ["Adjustable strap", "Embroidered-look logo", "Printed on demand, just for you"],
  },
  {
    id: "wolf-tote", word: "WOLF", tone: "#2a2216", title: "Wolf Tote", brand: "lightning-wolves", garment: "tote", priceCents: 2200,
    colours: [{ name: "Natural", hex: "#e8dcc4" }, { name: "Black", hex: "#141416" }], sizes: ["One size"],
    print: LOGO, printIsLogo: true,
    blurb: "Records, laptop, everything. Carry the pack.",
    details: ["Sturdy cotton canvas", "Logo print", "Printed on demand, just for you"],
  },
];

export const euro = (cents: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
