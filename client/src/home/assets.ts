// Pictures and clips for the new homepage (Home.tsx). Public files by path, big videos from the Supabase `media` bucket.
// The design preview swaps this module for one with the files inlined, so keep every asset the page uses in here.
import { media } from "../lib/media";

export const A = {
  logo: "/merch/logo-wide.png",
  wolfMark: "/merch/wolf-mark.png",
  // TODO before going live: a short loop of the live show (the full clip is ~10 MB) - stage it in media-uploads/, Jo uploads it
  live: media("wolves/lazy-jo-performance.mp4"),
  livePoster: "/merch/lazy-jo-hero.webp",
  joWolf: media("wolves/lazy-jo-wolf-card.mp4"),
  joWolfPoster: "/LightningWolfYellowTransparentBG.png",
  javedaIcon: "/javeda/icons/icon-any-512.png",
  cover: "/lazyjo/covers/s09-get-what-i-want.webp",
  tee: "/merch/products/stay-up-photo/front.webp",
  pouch: "/merch/products/poke-monde/front.webp",
  spaceWide: "/merch/zirka/space-wide.webp",
  spaceTall: "/merch/zirka/space-tall.webp",
  wolves: {
    orange: media("wolves/wolf-orange.mp4"),
    blue: media("wolves/wolf-white-blue.mp4"),
    green: media("wolves/wolf-green.mp4"),
    red: media("wolves/wolf-red.mp4"),
  } as Record<string, string>,
  wolfPosters: {} as Record<string, string>,
  levels: {
    "la-vibe": "/home/levels/lv-la-vibe.webp",
    "zirkas-ride": "/home/levels/lv-zirkas-ride.webp",
    "space-kid": "/home/levels/lv-space-kid.webp",
    "stay-up": "/home/levels/lv-stay-up.webp",
    "true-fighter": "/home/levels/lv-true-fighter.webp",
    "real-love": "/home/levels/lv-real-love.webp",
  } as Record<string, string>,
};
