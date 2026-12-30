// Pictures and clips for the homepage (Home.tsx). Public files by path, videos from the Supabase `media` bucket.
// The design preview swaps this module for one that points at its own copies, so every file the page uses goes through here.
import { media } from "../lib/media";

export const A = {
  /** the three wolves behind the title (same mark, each artist's colour) */
  wolves: { "lazy-jo": "/LightningWolfYellowTransparentBG.png", zirka: "/LightningWolfPurpleTransparentBG.png", rosakay: "/LightningWolfOrangeTransparentBG.png" } as Record<string, string>,
  mark: "/merch/wolf-mark.png",
  /** Lazy Jo's music-video mix: 6 cuts of 2.4 s (scripts/upload-home-reel.js on Jo's PC); wide for screens, tall for phones */
  reel: { wide: media("home/lazy-jo-reel-wide.mp4"), tall: media("home/lazy-jo-reel-tall.mp4"), poster: "/home/reel-poster.webp", posterTall: "/home/reel-poster-tall.webp" },
  album: "/javeda/fans/album.jpg",
  joinPhoto: "/merch/city/stage-red.webp",
  merch: { hoodie: "/merch/products/stay-up-hoodie/back.webp", varsity: "/merch/products/stay-up-varsity/front.webp", photo: "/merch/products/stay-up-photo/front.webp" } as Record<string, string>,
  cover: (file: string) => file,
  /** the 30 s loops already in the bucket (the Universe's video screens) = the Videos card's previews */
  clips: {
    live: media("wolves/lazy-jo-performance.mp4"),
    "rollercoaster": media("lazyjo/videos/rollercoaster-mwubftsn.mp4"), "feel-like-that": media("lazyjo/videos/feel-like-that-mwubfy8z.mp4"),
    "la-vibe": media("lazyjo/videos/la-vibe-mwucv7i6.mp4"), "peace-inside": media("lazyjo/videos/peace-inside-mwubg9dt.mp4"),
    "stay-up": media("lazyjo/videos/stay-up-mwubgdex.mp4"), "fall-in-love-again": media("lazyjo/videos/fall-in-love-again-mwubgg3m.mp4"),
  } as Record<string, string>,
  /** 1080p clips for videos without a YouTube upload (scripts/upload-home-reel.js); the old clip plays if one is missing */
  hd: (id: string) => media(`home/videos/${id}-1080.mp4`),
  /** the 30 s preview of a song (the site uses the song's own previewUrl; the design preview has its own copies) */
  songPreview: (_s: { id: string; previewUrl: string | null }): string | null => null,
  /** the 1280×720 still per video from scripts/upload-home-reel.js; the small one below shows if it isn't uploaded yet */
  posterHd: (id: string) => media(`home/videos/${id}-poster.jpg`),
  /** a still per video (thumbnails + the player's first frame) */
  poster: (id: string) => `/home/v/${id}.webp`,
  /** design preview: links open the live site in a new tab, forms don't send */
  preview: false,
};
