import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// JAVEDA's "Own this song" button (public/javeda/own.js) reads the songs from /javeda/own-songs.json, made here from the
// Universe's own catalogue (src/lazyjo/singles.json) on every build: a title, colours, price and "for sale" can't drift
// apart from the shop. Data only - JAVEDA never imports Universe code.
function ownSongs(): string {
  const cat = JSON.parse(readFileSync(here("./src/lazyjo/singles.json"), "utf8"));
  const out: Record<string, unknown> = {};
  for (const s of cat.singles) {
    out[s.id] = {
      t: s.title, c: [s.palette[1], s.palette[2]], p: s.priceCents, cv: s.cover || null,
      sale: s.forSale !== false, gift: s.gift === true,
    };
  }
  return JSON.stringify({ cur: cat.currency || "eur", songs: out });
}
const javedaOwnSongs = (): Plugin => ({
  name: "javeda-own-songs",
  configureServer(server) {
    server.middlewares.use("/javeda/own-songs.json", (_req, res) => {
      res.setHeader("Content-Type", "application/json");
      res.end(ownSongs());
    });
  },
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "javeda/own-songs.json", source: ownSongs() });
  },
});

export default defineConfig({
  plugins: [react(), javedaOwnSongs()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Multi-page: the main studio app at / and the standalone LAZY JO
    // UNIVERSE experience at /lazyjo/ (own bundle — no studio code).
    rollupOptions: {
      input: {
        main: here("./index.html"),
        lazyjo: here("./lazyjo/index.html"),
        lazyjoroom: here("./lazyjo/room/index.html"),
        merch: here("./merch/index.html"),          // Lightning Wolves Merch at /merch
      },
    },
  },
  server: {
    // Lightning Wolves Express backend runs on 3001 to avoid clashing with
    // the consulting-landing project that sits on 3000 in local dev.
    proxy: {
      "/api": "http://localhost:3001",
      "/health": "http://localhost:3001",
    },
  },
});
