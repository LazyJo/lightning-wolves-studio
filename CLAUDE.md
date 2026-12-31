# Lightning Wolves Studio — Claude working notes

The flagship product. Marketed as the AI music-video studio inside the
Lightning Wolves brand. Modeled after [LYRC](https://lyrc.studio) — when
Jo says "LYRC-style" or "match LYRC", he means that site's UX patterns.

Production: <https://lightningwolves.studio>.
Branch: **`claude/amazing-mccarthy-pvr6xv`** — the one branch prod is promoted from
(studio + JAVEDA + LAZY JO UNIVERSE). `claude/build-lyrics-studio-app-LwcvI` is the
old v1 branch: it has no JAVEDA, so promoting it drops JAVEDA from prod — don't.
JAVEDA is also an installed phone app (PWA, scope `/javeda/`): never move it.

---

## Tech stack

- **Frontend**: React 19 + Vite 6 + Tailwind 4 + Motion (Framer)
- **3D / canvas**: three.js (Wolf Hub map), wavesurfer.js (Studio Step 3)
- **Browser-side rendering**: `@ffmpeg/ffmpeg` 0.12.x (single-thread WASM)
- **Backend**: Node + Express in `server.js`, mounted on Vercel via `api/index.js`
- **Auth/DB**: Supabase (`wjvvkffroujkhbisxnab` project, EU region)
- **AI**: Claude API (Anthropic), OpenAI Whisper, Replicate (Kling Motion / nano-banana / Flux / Seedream)
- **Payments**: Stripe (Connect for promoter checkout)
- **Hosting**: Vercel — build command in `vercel.json` copies root assets into `client/public`, then `cd client && npm install --legacy-peer-deps && npm run build`

## Repo layout (the parts you'll actually touch)

```
lightning-wolves-studio/
├── client/                          # Vite app
│   ├── public/
│   │   ├── ffmpeg/                  # ESM core copied here by postinstall — DO NOT use UMD
│   │   ├── scenes/<id>.jpg          # Curated preset backdrops for Scenes
│   │   └── wolf-*.svg, *.mp4        # Brand assets
│   ├── scripts/copy-ffmpeg-core.mjs # postinstall — copies ESM bundle from node_modules
│   └── src/
│       ├── components/
│       │   ├── studio/              # All Studio surfaces (the bulk of recent work)
│       │   │   ├── StudioDashboard, TemplateEditor, TemplatesList, TemplateModePicker,
│       │   │   ├── ScenesView, RemixView, PerformanceView, CoverArtView,
│       │   │   ├── ArtistPageBuilder, LyricsEditor, WaveformSelector,
│       │   │   ├── ScenePresetPicker, GenerationResults, WolfVisionPanel
│       │   ├── Wolf*, Pack*, Versus*, GoldenBoard*, Promoter*, Admin*
│       │   └── (Hero, Navbar, Footer, etc.)
│       ├── lib/
│       │   ├── templates.ts         # Template CRUD + clip-window resolver
│       │   ├── useFfmpeg.ts         # Lazy ffmpeg loader (ESM same-origin, blob fallback)
│       │   ├── assembleLyricVideo.ts# Browser ffmpeg pipeline (image + clip-stitch)
│       │   ├── api.ts               # All /api/* fetch wrappers
│       │   ├── useSession, useProfile, useTemplates, useStudioPrefs, useCredits, ...
│       │   └── supabaseClient.ts
│       └── data/
│           ├── wolves.ts, events.ts, scenePresets.ts
├── server.js                        # Express app — mounted by Vercel
├── api/index.js                     # `module.exports = require('../server.js')`
├── scripts/run-wolf-hub-migration.js
├── supabase-schema.sql, supabase-wolf-hub-schema.sql
└── vercel.json                      # buildCommand + /ffmpeg/* headers
```

## Deploy flow

1. Edit, build (`cd client && npm run build`) to confirm Vite passes.
2. `git commit` (per-feature messages — keep them tight, scope-tagged).
3. `git push` — branch `claude/amazing-mccarthy-pvr6xv`. Vercel auto-builds a **preview**.
4. Jo tests the preview URL (he defaults to testing on prod, so he'll often refresh prod expecting your changes — push fast and tell him the preview URL).
5. When green: `npx vercel promote <preview-url> --yes` to push to lightningwolves.studio.

**Never force-push main.** Don't promote without explicit Jo confirmation.

### Keep every deployment small (Vercel Hobby: 10 GB for ALL deployments)

Every push builds a preview, and each deployment is a full copy of `client/dist`. In
October 2026 ~32 pushes at ~150-250 MB each filled the 10 GB, so:

- **Big media lives in the public Supabase Storage bucket `media`**, not in `client/public`:
  the wolf videos (`media/wolves/*.mp4`), the 3D wolf (`media/3d/optimized-wolf.glb`) and the
  JAVEDA level songs (`media/javeda/lvlN.mp3`), plus the JAVEDA teaser for the video box (`media/javeda/javeda-teaser.mp4`, 720p, ~7 MB). Point at them with `media("...")` from
  `client/src/lib/media.ts` (or the full public URL in plain HTML). Uploads need the
  service-role key: do them from Jo's PC, never ask Jo to paste a key.
- **Do not add videos, `.glb` or `.mp3` files to `client/public`.** `client/dist` is ~50 MB now,
  31 MB of it the ffmpeg core (which must stay same-origin, see below).
- `vercel.json` no longer copies the repo-root media into `client/public` (every root file
  was a duplicate). The root `public/` and root `*.mp4` are not deployed.
- `scripts/vercel-ignore.sh` (vercel.json `ignoreCommand`) skips builds that only touch
  `*.md` / `*.sql` / `.claude/` / `.impeccable/` / `media-uploads/`, and skips the old duplicate
  project `lightning-wolves-studio-jc1w`.
- `node scripts/upload-media.js` (Jo's PC, uses `.env`) uploads everything in `media-uploads/`
  to the `media` bucket at the same path.
- **Functions Storage** (each deployment's server bundle) hit 10.6 GB / 10 GB on 2026-11-23:
  `express.static(public)` in `server.js` made Vercel trace the 69 MB root `public/` (old videos)
  into every function. `vercel.json` → `functions["api/index.js"].excludeFiles` now leaves out
  media folders/files. **Never exclude `uploads/`** (server.js mkdirs it at boot; the function FS
  is read-only → crash) or `client/src/` (`singles.json` is required).
- **Hobby also caps deployments at 100 per 24 h** (hit on 2026-11-23: a promote was refused with
  `api-deployments-free-per-day`; a promote rebuilds, so it counts). Skipped/cancelled builds count too, so
  `vercel.json` → `git.deploymentEnabled` turns Claude session branches (`ccr-*`) off entirely (no deployment record).
  Batch commits and push to `claude/amazing-mccarthy-pvr6xv` a few times a day, not after every small change.
- `vercel-ignore.sh` builds previews **only for `claude/amazing-mccarthy-pvr6xv`** (session
  branches used to double every deployment); production always builds.

## Studio architecture (the part that bites)

### Templates

`TemplateMeta` (in `client/src/lib/templates.ts`) is the reusable song
object. One upload → endless promo. State splits across two stores:

- **localStorage `lw-templates`**: metadata (id, title, transcript, wordTimings, srt, cutMarkers, clipStart, clipDuration)
- **IndexedDB `lw-template-audio`**: the audio Blob keyed by template id

Helper: `resolveClipWindow(template) → { start, duration }`. Always use
this — *never* read `audioDurationSec` directly when you mean "how long
should this render be." The full song length and the picked clip window
are different things and confusing them is the bug Jo hit on 2026-05-03.

### Render pipeline (`assembleLyricVideo.ts`)

Two modes share lyric overlay + audio trim:

- **Image mode** (`bgImageUrl`): looped still + zoompan Ken-Burns motion. Used for Scenes preset path. ~10–15s render.
- **Clip-stitch mode** (`clipUrls`): pre-rendered clips concat'd with normalize pass. Used for Scenes Custom AI, Remix exports, Performance stylize.

Audio is always **pre-trimmed** to `[clipStart, clipStart+clipDuration]`
into `song.clip.audio` before any filter step. Both branches read from
that file, never `song.audio`.

Lyric overlay tries an **ASS karaoke → static SRT → no overlay** fallback
chain — keeps the export from coming back blank if libass quietly fails
inside ffmpeg.wasm.

### ffmpeg loading gotcha (CRITICAL)

@ffmpeg/ffmpeg 0.12.x spawns its worker as `{ type: "module" }`. In a
module worker, `importScripts()` is undefined. The worker falls back to
`await import(coreURL)` — which only resolves a real ES module. If you
ever flip the postinstall back to copying `dist/umd/`, prod will throw
"failed to import ffmpeg-core.js" again. **Always serve the ESM bundle**
from `client/public/ffmpeg/`. The `vercel.json` `/ffmpeg/(.*)` headers
must include `Content-Disposition: inline` and `Access-Control-Allow-Origin: *`.

### Server / Vercel limits

- Vercel function `maxDuration: 60` (in `vercel.json`). Any AI generation
  longer than that is async — server returns a prediction ID, client
  polls `GET /api/visuals/:id` every few seconds.
- Replicate predictions are prefixed `rep_`, OpenAI `oa_`. Status endpoint
  routes by prefix.
- Kling stylize (Performance) takes 3–10 min — client `pollVisual`
  timeout is **12 min**. Don't drop it back to 5.
- `REPLICATE_API_TOKEN`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY` must all be set on
  Vercel for the AI surfaces to work.

## Conventions

- **Per-surface accent color** (LYRC parity):
  - Templates: yellow `#f5c518` (brand)
  - Scenes: green `#69f0ae`
  - Remix: yellow `#f5c518`
  - Performance: pink `#E040FB`
  - Cover Art: cyan `#22d3ee`
- **Credits inline on every CTA**: `Generate Video 💎 60`, never hidden in tooltip.
- **Health indicator under generate buttons**: `● Running smoothly · Powered by <model>`.
- **Inline validation card**: a small accent-bordered card under disabled CTAs explaining what's missing.
- **Pro Tip callouts**: ⓘ icon + accent border, no modals.
- **Resolution/model tiers show their cost**: `1K 💎15 | 2K 💎15 | 4K 💎20`.

## Common dev commands

```bash
# Frontend dev server
cd client && npm run dev          # http://localhost:5173

# Backend (in another shell)
node server.js                    # http://localhost:3001

# Production build (always run before pushing)
cd client && npm run build

# Type-check (pre-existing canvas warnings are not blocking)
cd client && npx tsc --noEmit

# Run a Supabase schema migration
SBP_TOKEN=<token> node scripts/run-wolf-hub-migration.js
```

## Active wolves (homepage / Wolf Hub data)

Lazy Jo (yellow), Zirka (purple), Rosakay (orange), Drippydesigns (white/blue),
Shiteux (green), Hendrik Vits (red). 5+ locked slots. See `client/src/data/wolves.ts`.

## Homepage (`/`) and the old site (`/invincible-wolf`)

**Since 2026-12-30 `lightningwolves.studio/` is the new homepage** (`client/src/home/`: white studio / night mode, giant
LIGHTNING WOLVES, menu in the top bar; Lazy Jo's page `?a=lazy-jo` with the HD music-video mix, Music cover wall with
pay-what-you-want buy, Shop with the Merch bag, Videos (YouTube HD), pixel UFO → Play JAVEDA). `client/src/main.tsx` picks:
`/` = Home (own small bundle, no globals.css), `/invincible-wolf` = the old site (`OldSite.tsx` → `App.tsx`: Studio, Wolf Hub,
Map, Versus, sign-in, **admin**), hidden and not linked (Jo's bookmark). Old links on `/` are forwarded: `?wolf=lazy-jo` →
`?a=lazy-jo`; other `?wolf=`, `?challenge=`, `?checkout=`, `?reset`, `?code`, sign-in hashes → the old site. Sign-in emails,
Studio checkout and the billing portal return to `/invincible-wolf/`. Contact form = `POST /api/contact` (kept in
`lazyjo-masters/contact/*.json` + emailed to `CONTACT_EMAIL` or `MERCH_NOTIFY_EMAIL`, Reply = sender). The HD mix behind
LAZY JO = `media/home/lazy-jo-reel-{wide,tall}.mp4` (6 cuts, no live clip: Jo), made + uploaded by Jo with
`scripts/upload-home-reel.js` (repo on his PC: `C:\Users\joeri\Desktop\lightning-wolves-studio`). Design preview: scratchpad `home2/`.
**Book + Collabs (2026-12-31, Jo):** `RequestCard` in Home.tsx (kind `book` | `collab`), buttons in the pack menu (Videos · Shop · Book · Collabs · Contact) and Lazy Jo's menu (one row on phones, swipes on very narrow ones). Book = live show/festival or private event, date, city, venue, crowd, set length, "Shows from €400 (30-60 min). Travel and sound outside the area are extra." (Jo's price). Collabs & brands = feature/collab or brand deal/content, link, timing. Both post to `/api/contact` with `kind` + `details` (emailed as [Booking] / [Collab/Brand], kept in `lazyjo-masters/contact/`); Contact no longer offers Bookings. **Link counter (2026-12-30):** a homepage link with `&src=<name>` (Jo's Instagram bio: `/?a=lazy-jo&src=ig-bio`; komi page stays too) is counted by `client/src/home/visits.ts` (device's first visit = person, again after 30 min = click; tag then removed from the address bar) -> `POST /api/home/visit` -> `home_link_days` (`supabase-home-links.sql`, own table, not JAVEDA's; service role only). Admin tab "Homepage links" (`components/admin/HomeLinksTab.tsx`, `GET /api/home/admin/links`); opening it marks the device `lw-home-creator` so Jo's own visits don't count.
**Own domain (2026-12-31, Jo's Instagram bio):** `client/src/home/domain.ts` (`OWN_DOMAINS`: `lazyjomusic.com` bought by Jo in Vercel 2026-12-31, `lazyjo.music`; www too): the domain serves this same Vercel project (Settings → Domains, Production); on it Lazy Jo's page is the clean `/` (no `?a=lazy-jo`), the crew page is `/?a=pack`, and the front door counts as `src=lazyjomusic` (admin Homepage links names it); every other path (/javeda, /merch, /lazyjo) works on it as on the main domain; canonical stays lightningwolves.studio. lazyjo.com belongs to HugeDomains (reseller, since 2016) - not Jo's. **Google (2026-12-30):** `client/public/sitemap.xml` = `/`, `/?a=lazy-jo` (Home sets its own canonical), `/javeda/`, `/lazyjo/`,
JAVEDA privacy. Not listed: `/invincible-wolf` (OldSite adds `noindex`, kept out of robots.txt so the address isn't advertised),
`/lazyjo/room/` (noindex), **`/merch` stays `noindex`** until Jo has seen orders print and ship (Jo). JAVEDA counts as done (Jo);
store apps only once it has ~100 players.
**Release goal (Jo 2026-12-30):** the next song (Back Again = JAVEDA Level 30) opens when enough people buy. Goal = 10% of Jo's
Spotify monthly listeners rounded down to tens (141 -> 10, 222 -> 20, 1000 -> 100): **Claude reads the number on his public Spotify
page (open.spotify.com/artist/1gxwDVgOKYnTA3iq2CjLtM) and Jo confirms it** before it goes in `client/src/data/release-goal.json`
(`confirmed: true` turns the bars on). Counts from `since`: each song buyer once (Universe + homepage Music shop) + each paid merch
order x5 (Jo). `GET /api/release-goal` (server.js, 60 s cache); reaching it writes `lazyjo-masters/goal/<song>.json` (stays reached)
and emails Jo. Bars: JAVEDA hub card (`goalCard()`, 10 languages) + Universe pill (`ui/GoalBar.tsx`, bottom right, under the top
buttons on phones; wording "Make it public" = out on every streaming platform, Jo 2026-12-30; its texts in 11 languages in `ui/goalI18n.ts`,
the only translated part of the Universe: `?lang=`, else `lw-merch-lang`, else `javeda.lang`, else the phone). **Pop-up every 2 days** per device until reached, then once "goal reached" (JAVEDA: fan card `goal`, `goalDue()`, never in store apps; Universe: `GoalPop`, `lj-goal-pop`/`lj-goal-won`, not for visitors arriving to buy). `?goal=N` previews bars + pop-up with made-up numbers. **Level 29 = Savanna Leap** (Jo 2026-12-30): `javeda/levels/stay-up-afro-soul.html` (one file, three.js bundled; source in
`javeda-src/stay-up-afro-soul/`: edit game.js/audio.js/shell.html, then `bash javeda-src/stay-up-afro-soul/build.sh`), lion cub hops to the sun, keep-moving streak up to x5 (the song has no beat),
sundown finale (kopje, roar, giant sun). **Locked until the Back Again goal is reached** so 29 + 30 open together: `GOAL_LEVELS` in
javeda/index.html stay out of `LEVELS` (no counts/album/marathon) until `/api/release-goal` says reached (creators always have it), one locked
card meanwhile. **`supabase-javeda-lvl29.sql` runs only then** (the goal email reminds Jo): javeda_levels feeds every "whole album" count.
Music = the 30 s Apple preview looped (`SONG_URL` in audio.js) until Jo has the full file -> then `media/javeda/lvl29.mp3`. Its texts are in all 11 languages (i18n-levels.js + lang/*.js; hub card in i18n.js, 2026-12-30). Level 30's game still has to be built.

## LAZY JO UNIVERSE (`/lazyjo/`)

**JAVEDA and the LAZY JO UNIVERSE are two separate products — never mix them.**
JAVEDA = the playable album at `/javeda/` (static files in `client/public/javeda/`,
origin branch `claude/amazing-mccarthy-pvr6xv`, its own JAVEDA Pass checkout).
LAZY JO UNIVERSE = the 3D single store at `/lazyjo/` (below). They only share the
repo/deploy so promoting one doesn't drop the other: separate pages, code, nav
buttons, payments and catalogues.

Standalone 3D single store for Lazy Jo — second Vite entry (`client/lazyjo/index.html`,
code in `client/src/lazyjo/`, wired in `vite.config.ts` `rollupOptions.input`).
Catalogue = `client/src/lazyjo/singles.json` (the 28 JAVEDA songs in album order + 2 newer singles, Life Be Moving Quick
and Stay Up (Afro Soul), WAVs pending; €0.99 min / €5 suggested,
previews = public `media/javeda/lvlN.mp3`, WAVs uploaded by Jo with `node scripts/upload-masters.js <folder>`; 21/28 uploaded 2026-11-23 from
`L:\Lazy Jo\Lightning Wolves\Lazy Jo\MUSIC\3 - WAV`, + LA Vibe, Be Alright, Life Be Moving Quick on 2026-11-26; still `"forSale": false` (no WAV yet): I'm Lost, Somebody, No Rest/No Work, Journey, Myself, Stay Up (Afro Soul); covers = official artwork from Apple Music in
`client/public/lazyjo/covers/` — the personal cloud environment `lightning-wolves-studio` allows `itunes.apple.com` +
`is1..5-ssl.mzstatic.com` for that), which **server.js also requires** to
price `POST /api/lazyjo/checkout` (Stripe, guest, `mode: payment`) and to deliver
via `GET /api/lazyjo/download` (re-verifies the session, signs a URL from the private
`lazyjo-masters` Supabase bucket). Full setup: `SETUP-LAZYJO-UNIVERSE.md`.
**JAVEDA keeps growing** (Jo, 2026-11-23): every ~10 new songs he upgrades JAVEDA with new levels/games. When that
happens, mirror it in the Universe: give each new song the next `track` number (29, 30, …) in JAVEDA's level order,
`previewUrl` = its `media/javeda/lvlN.mp3`, cover from Apple Music (`covers/NN-id.webp`), `"forSale": false` until its
WAV is uploaded. **2027 singles** (Jo, 2026-11-24), release order: Back Again, Insane, Only Ones, My Fault, Break My Heart, Come Closer,
Get What I Want. Each goes in after Stay Up (Afro Soul) in that order once Jo sends its cover (`covers/sNN-id.webp`, s03…s09),
`year: 2027`, for sale now (Jo: they can be bought before the release). WAVs in Jo's `3 - WAV` folder (files 31–37).
Their previews come from the WAV: `upload-masters.js` also cuts the loudest 30 s to the public `media/lazyjo/previews/<id>.mp3`
(= `previewUrl`; `--start "Title=m:ss"` re-cuts one). A song with `previewUrl: null` shows "Preview drops on release".
**Live since 2026-11-24** (WAVs + previews uploaded, promoted). Back Again, Insane, Get What I Want are B&W covers: gold frames
(palette accent `#f5c518`) and their webps are softened (blur 3 px at 3000 px, then 800 px + light unsharp) so the grain doesn't flicker in 3D.
Newer singles that aren't on JAVEDA yet (no `track`) sit after the album; when one joins JAVEDA, give it
its track number, move it into album order and switch its preview to the level song.
**Per-song colours:** each song's `palette` = [dark, accent, accent 2] picked from its cover; `themeStyle()` in
`catalog.ts` sets the player's CSS variables (`--lj-cyan/--lj-blue/--lj-purple/--lj-line/--lj-on-accent`) so the
border, corners, play button, prices and Buy button match the cover, and the 3D frame glows in the same colours.
In `lazyjo.css` accents are `color-mix(var(--lj-cyan) …)`, never a hard-coded cyan. Don't use motif `portrait` for a
real cover (it adds the old B&W "LAZY JO" photo treatment).
**Music videos:** the 5 JAVEDA songs with a video (Feel Like That, LA Vibe, Peace Inside, Stay Up, Fall In Love Again —
same YouTube ids as JAVEDA's `FAN_VIDEOS`) have `youtube: {id, start, zoom}` in `singles.json`. When their player opens,
`ui/VideoScreen.tsx` lays a youtube-nocookie embed exactly over the presented 3D cover (engine `onFocusScreen` rect),
cropped square, muted, looping 30 s from `start` (`ytLoop.ts`, postMessage protocol, no API script). Pressing play
un-mutes it (preview = the video's own sound, in sync); if it stays muted (some phones) the normal mp3 preview plays.
`start` is 30 s for all five until Jo picks moments. **Uploaded clips win over YouTube** (Jo downloaded the real
videos, 2026-11-24): `scripts/upload-video-loops.js` (Jo's PC: square 30 s mp4 clips from the same `start` →
`media/lazyjo/videos/` + `index.json`) — a song in that index plays its clip as a 3D VideoTexture (`videos.ts`,
`hasVideoClip`) and the YouTube embed isn't loaded. **Uploaded 2026-11-24** from `L:\Lazy Jo\Lightning Wolves\Lazy Jo\MUSIC\6 - Music Videos`:
Rollercoaster (from 0:41), LA Vibe (from 1:57, Jo's pick), Feel Like That, Peace Inside, Stay Up, Fall In Love Again (from 0:30). More videos:
drop them in that folder and re-run the script (it skips what's there; `--start "Title=m:ss" --force` re-cuts one).
**Flight order (Jo, 2026-11-24):** the 3D road runs **newest → oldest** (`FLIGHT_ORDER` = reversed `SINGLES` in
`LazyJoUniverse.tsx`): Stay Up (Afro Soul) first, I'm Lost last — flying forward is travelling back in time. The Singles
list keeps album order. `warpIn()` always lands just before the newest song; `open(id)` from the list is an eased
"journey" (≤ 3.2 s, speed lines/blur) that stays on the current pass of the road, never across the loop seam.
Design rule from Jo: straight forward flight only — no circular gallery, tunnel, road or well.
Gateways: the big ringed purple planet = JAVEDA (warp, then a plain link to
`/javeda/?src=lazyjo-universe` — never import JAVEDA code); the spiral galaxy opens the
Lazy Jo card (`ARTIST_PROFILE` in `catalog.ts`; also reachable via the glowing yellow dot):
"My story" expands the full bio *inside* the card (Jo doesn't want it to leave), co-sign faces
show their proof (quote + link + optional photos/video), "Merch" is hidden for now (`merchUrl: null`; the old Shopify store behind the EVEN link is gone, 2026-11-30 - Jo plans his own shop: Printify API + Stripe), IG is @lazyjo_.
Proof media: small images in `client/public/lazyjo/proof/`; videos go to Supabase `media`
(`media/lazyjo/…`) — stage them in `media-uploads/` (not deployed) and Jo runs
`node scripts/upload-media.js` on his PC. DDG's crowd video (`lazyjo/ddg-crowd.mp4`) was
uploaded via the Supabase dashboard on 2026-11-23 (default cache time — re-running the script
would set the 1-year cache); it still falls back to its poster if it ever fails to load.
`/?wolf=<slug>` in `App.tsx` still opens any artist profile. Title is "Lazy Jo's Universe".
**Own fan list (replacing EVEN):** `lazyjo_fans` + `lazyjo_broadcasts` tables (`supabase-lazyjo-fans.sql`,
service-role only; **created in prod on 2026-11-23** — don't ask Jo to run it again), `/api/lazyjo/fans*` + admin routes in `server.js`, `JoinForm` in the Universe (bell button,
Lazy Jo card, thank-you screen, `?join=1`), admin tab `components/admin/LazyJoFansTab.tsx`.
**Email gate:** `IntroScreen` shows `JoinForm` (source `gate`) before the Enter buttons; once per device
(`lj-fan` in localStorage via `fanGate.ts`, also set on `?joined=1` and a paid `?purchase=success`);
fail-open on network/5xx; `EMAIL_GATE = "optional"` adds a skip link. Double opt-in, consent text stored (keep `JOIN_CONSENT_TEXT` in `catalog.ts` and
`LAZYJO_CONSENT_TEXT` in `server.js` identical), one-click unsubscribe, privacy page
`client/public/lazyjo/privacy.html`. Emails via Resend (`RESEND_API_KEY`, `LAZYJO_EMAIL_FROM`) —
**live since 2026-11-23**: domain `lightningwolves.studio` verified in Resend (Ireland/eu-west-1,
DNS records added by Resend's Vercel auto-configure), both keys set on the Vercel project
(Production + Preview), sender `Lazy Jo <news@lightningwolves.studio>`; Jo's own sign-up confirmed.
EVEN import: `node scripts/import-fans.js export.csv` on Jo's PC. **Merch is hidden everywhere** (2026-11-30: the old store is gone): `MERCH_ON = false` in javeda/index.html, `class="merch hid"` on every level's end screen, `merchUrl: null` in the Universe, no merch link on Lazy Jo's Wolf profile or in the Discord bot. Next: Jo's own shop (Printify "API" store + Stripe + Resend), then turn them back on.
**Supporters (2026-11-24):** Universe buyers with a JAVEDA account on the same confirmed email get a ⚡ SUPPORTER badge
on JAVEDA boards/chat and are always in every Super (`supabase-lazyjo-supporters.sql`: `lazyjo_purchases` filled by
`recordLazyjoPurchase` in server.js from the download page + Stripe webhook, `javeda_supporters()`, extra rule in
`javeda_challenge_in`; refund removes it). Data link only, no shared code. Re-run that SQL after re-running the JAVEDA schema.
**Name badges (2026-11-27):** `supabase-javeda-ranks.sql` → `javeda_name_badges()`: 🎤 OWNER for creator accounts, 💜 TRUE FAN = paid €5+ for any song
(the player's "TRUE FAN" price tag) or owns 3+ different songs, ⚡ SUPPORTER = any other buyer (`BADGE_HTML` in `javeda/index.html`; falls back to `javeda_supporters()` until that SQL runs).
**Delivery (2026-11-24):** back from Stripe (`?purchase=success&session_id=`) the page fetches the purchase, auto-enters
and `engine.deliver(id)` beams the record in (UFO surge + journey + present); when it lands "IT'S YOURS" shows, then the
docked delivery panel (`PurchaseResult`, themed). `ui/SupporterCard.tsx` draws a 1080×1920 story card (cover + record with
artwork label, "SUPPORTER · N RECORDS", #NNN, owner, date; Share/Save). server.js: `recordLazyjoPurchase` inserts into
`lazyjo_purchases` once (thank-you page or webhook) and then sends "Your record has landed" (`lib/lazyjo-delivery.js`,
covers from `client/public/lazyjo/covers/email/*.jpg`); supporter number = order of a buyer's first purchase, records =
distinct songs owned; both come back from `/api/lazyjo/download`. All of it needs `supabase-lazyjo-supporters.sql`
(**run in prod on 2026-11-24**: `lazyjo_purchases`, `javeda_is_supporter`, `javeda_supporters` and the supporter rule in
`javeda_challenge_in` verified live — don't ask Jo to run it again unless the JAVEDA schema is re-run).
**JAVEDA chat + link counter (2026-11-24):** `supabase-javeda-chat-keep100.sql` **ran in prod** (the chat keeps the newest
100 messages, no 30-day expiry); the `lazyjo-universe` rows in `javeda_link_days` were **deleted** (Jo's own tests). Creator
devices no longer count as link visitors (`javeda.creatorDevice` in localStorage). Don't re-run either.
**My Room (2026-11-26, step 1 of 4):** a buyer's private penthouse on the ship at `/lazyjo/room/` (3rd Vite entry `client/lazyjo/room/index.html`,
code `client/src/lazyjo/room/`, vercel.json rewrite). A "living picture": Jo's ChatGPT room images (`public/lazyjo/room/room-desk.webp` 3200×1800,
`room-phone.webp` 1440×2560, window cut out to transparent; 16K originals in Supabase `media/lazyjo/room/*.jpg`) with live layers placed in the
picture's own units (1672×941 / 941×1672; frames mapped with a CSS matrix3d homography): the Universe drifting in the window (`window.webp`),
8 wall frames (newest record in the spotlit one, empty = "+ COLLECT" → `/lazyjo/?single=`), the big frame = hidden "?" until **3 records**, then a
gold plaque with their name (label = their 3rd song), name + Supporter # engraved in the gold floor circle, the selected record spinning on the
turntable, gold hologram (play 30 s preview, WAV via `/api/lazyjo/download?session_id=`, supporter card), crate = all records, Discord
(discord.gg/SES7XPJvBH). No accounts: `GET /api/lazyjo/room?t=` takes an HMAC token for the buyer's email (`lazyjoRoomToken` in server.js, key
derived from `LAZYJO_ROOM_SECRET` or the service-role key, 1 year, renewed on every visit); `/api/lazyjo/download` returns `roomToken`, the
Universe saves it (`room/roomStore.ts`, localStorage `lj-room` + `lj-room-n`), so the thank-you page or the delivery-email link on any device opens
the room. HUD: "My room" ship button under the wordmark with the records count. `?demo=1&n=N` = Sam's demo room with N bought records.
**Step 2 (2026-11-26):** plaque levels **Gold 3 / Platinum 7 / Diamond 15** bought records (the gift doesn't count; label = the record that
unlocked it); **full songs** for owners (`GET /api/lazyjo/room/play?t=&id=`: private `lazyjo-masters/stream/<id>.mp3` 320 kbps made by
`upload-masters.js` from every WAV, else the full JAVEDA level mp3; `&download=1` for the gift); **Arrange** (tap a record, tap a frame, they
swap; saved via `POST /api/lazyjo/room/layout` to `lazyjo-masters/rooms/<sha256>.json`, no SQL table; records not on the 8-frame wall live in
the crate); **I'm Lost = free welcome gift** (`gift: true` in singles.json, Jo has no WAV: the gift is its JAVEDA level mp3): gold "FREE GIFT"
ribbon + lock on its 3D cover, gift panel instead of Buy, in every buyer's room after their first purchase; the first delivery email mentions it;
every delivery email has "Open my room" (room token link); `POST /api/lazyjo/room/link` emails a room link (same answer whether or not the email
bought). **Admin look-in:** admin page tab "Supporter rooms" (`components/admin/LazyJoRoomsTab.tsx`, `GET /api/lazyjo/admin/rooms`) lists every
buyer (from their first purchase) with records/level and "Open room" = `/lazyjo/room/?view=<2-hour read-only key>` (claim `v:1`; can play, can't
arrange, never saved on the device; label "view only"; privacy page says so).
**Step 3 (2026-11-26):** **private photo** in the side-table frame (Jo: private to the buyer AND Jo, shown in the admin look-in, never public):
the browser shrinks it to a ≤900 px JPEG, `POST /api/lazyjo/room/photo?t=` (raw image/jpeg, owner keys only) → private
`lazyjo-masters/photos/<roomKey>.jpg`, `DELETE` removes it, the room returns a 1-hour signed `photoUrl`. **Unlock moment** the first time a level
is reached on a device (`lj-room-seen-<gold|platinum|diamond>`; `&reveal=1` forces it in the demo): rays, the disc spins in, a line from Jo,
"Hang it on my wall" → the plaque glows. **Window loop**: `media/lazyjo/room/window-loop.mp4` (10 s, 1280×512, seamless; recorded from the
Universe with a fake clock, staged in `media-uploads/lazyjo/room/`, Jo uploads it with upload-media.js); until it exists the still `window.webp` shows.
**Room sign-in without leaving the site (2026-11-27):** the room screen asks for the email (pre-filled from the gate: `lj-fan-email`,
saved by `markFan(email)`), `POST /api/lazyjo/room/link` emails a 6-digit code + a one-tap link and returns a stateless signed challenge
(HMAC of email|expiry|code, 15 min; non-buyers get one that never verifies), `POST /api/lazyjo/room/verify` turns challenge + code into the
1-year room key. No auto-login from the gate's email alone: it isn't proof of ownership and the room holds a private photo.
"My room" is a gold dot in the sky (engine `onRoomScreen`, top left), not a HUD button.
JAVEDA's **Own this song** button (every level's end screen, `javeda/own.js`) opens `/lazyjo/?single=<id>&own=1`: no email gate, straight to Buy (JAVEDA.md).
JAVEDA's **True Fans** buttons link to the Universe (`/lazyjo/?src=javeda`, a plain link); JAVEDA
Pass codes still come from EVEN ("No code? EVEN"), and store-app builds hide both (see JAVEDA.md).

## LIGHTNING WOLVES MERCH (`/merch`)

Jo's own merch shop (2026-11-30), replacing the dead Shopify store behind the EVEN link: 4th Vite entry `client/merch/index.html`,
code `client/src/merch/` (`MerchApp.tsx`, `products.ts`, `Garment.tsx`, `merch.css`), vercel.json rewrite `/merch`. Main-brand look
(DESIGN.md: night black, one gold action per view, Syncopate/Inter/Bebas Neue). **Redesign 2026-11-30** (Jo's two reference videos +
the motionsites skill): the product floats over a giant silver word (`.mr-mega`, sized by `mega()` to fit: `--mega`), one studio light
from the top left + a grounded blurred shadow (`Garment.tsx`), each page tinted from its product (`tone`, giant `word` in products.ts),
one frosted glass dock (colour · size · Add to cart) on the full-screen product page, grain overlay; no bordered notes / 3-box strips.
**Storm home + wolf worlds (2026-11-30, Jo):** `/merch` opens on the storm (`MerchHome.tsx` + engine `storm.ts`, plain 2D canvas):
five bolts in the pack's colours (Zirka, Rosakay, Drippydesigns, Shiteux, Hendrik Vits) burn the LW logo in, a last gold one (Lazy Jo)
hits the wolf; **no names on the bolts yet** (`names` option off: the other wolves aren't announced). Then "Pick your wolf": a door per
open `WORLDS` entry in products.ts (Lazy Jo = the logo's wolf in gold via `public/merch/wolf-mark.png` as a CSS mask; Lightning Wolves =
`public/merch/logo-wide.png`) + 5 small coloured wolves (`COMING`): a tap swaps that wolf into the left door (Lazy Jo's) behind a "LOCKED" tape, and Lazy Jo drops into the row as a
small gold wolf (tap = back) - Zirka and Rosakay with
their name, blue/green/red only as their colour, no name (Jo: not officially in the team yet). A door gets a bolt in its colour, then that
wolf's world (`?w=lazy-jo` / `?w=lightning-wolves`): its intro (Lazy Jo = **LIGHTNING WOLVES CITY rendered in Blender** (Jo 2026-12-01: "a really real version like my previous video", made by us, not Videobolt): `WORLDS` lazy-jo `film` =
`media/merch/lazy-jo-city-v1.mp4` (1280x720, 10 MB: phones / data saver) + `hd` = `lazy-jo-city-v2.mp4` (1920x1080, 28 MB: screens ≥ 900 px, `filmSrc()` in MerchApp.tsx), poster `-v2-poster.jpg`, `fill: true` = cover-cropped on phones. **Rendered + uploaded 2026-12-04/05** (912 frames on Jo's laptop, ~5.5 min each). **Jo didn't like it → `film` removed 2026-12-05, the live 3D city plays again.** **City v2 (2026-12-05, Jo):** covers only Peace Inside, Stay Up 2, I'm Lost, Life Be Moving Quick, the rest his photos (`public/merch/city/*.webp`, centre-cropped); all 6 music-video clips on every big square screen + the 4 tower faces + every 3rd avenue billboard (tilted to the camera); one `<video>` per clip shared by its screens (3 on phones). Preview recorder: scratchpad `cityrec/` (esbuild harness, steps `frame(t)` at 24 fps, seeks the clips). + his live show (`wolves/lazy-jo-performance.mp4`) and the Brussels crowd (`lazyjo/ddg-crowd.mp4`) = 8 clips; Life Be Moving Quick out. **All screens always moving (Jo):** one grid video `media/merch/city/videos-wall.mp4` (4x2 tiles of 480 px, 30 s, ~3 Mbit/s; `-sm` = 240 px tiles for phones, ~1.2 Mbit/s; black bars cropped, live show from 0:04, Brussels from 0:36), each screen's UVs point at its tile (`wall` in `WORLDS.city`); staged in `media-uploads/merch/city/`, Jo uploads it; if it can't load (9 s / error) the separate clips play, only those in view (5, phones 3). It had gone live by itself because the site pointed at the file before it existed: **never pre-wire media to go live on upload - show Jo a preview (contact sheet/clip) first, then wire it.** Jo renders it on his laptop (ROG Strix G513IM,
RTX 3060): render package `blender-city/` (gitignored; .blend + assets + `gpu.py` + `RENDER-INTRO.bat`, resumable PNG frames) built from the
scene script kept in the session scratchpad (`city_anim.py`, bpy 5.3: same layout/timing as below, Cycles, Bloom compositor); the .bat then
runs `scripts/encode-merch-intro.js` (frames rendered 1920x1080 / 48 samples, 912 frames, ~2.5-3 min each on the laptop → 1920x1080 H.264 (Jo: full quality, don't drop to 720p) → upload-media; re-renders go up as `--v 2`, bump the URL - the bucket caches a
year). Until the film exists or if it fails to load, the intro falls back to the live city:  (`city.ts`, three.js + bloom, loaded only then; Jo 2026-12-01 picked
"our own city" over Times Square/Rotterdam/Tokyo, full colour, as realistic as live 3D gets): dive out of a storm over Lightning Wolves HQ
(lightning on its spire, LW logo on top) into an avenue (shader windows mostly warm, neon edges in the pack's colours, shop fronts,
lamps, car light trails, covers + neon word billboards) to **Lazy Jo Square** (plaza walled with giant screens: 3 of his music-video
clips `media/lazyjo/videos/*.mp4` as VideoTextures (2 on phones; a cover until a clip plays), covers, the Stay Up tee, hook lines),
circle the centre tower (screens + scrolling gold ticker), end looking up at the saucer beaming down; the wet street mirrors the near
city (a flipped copy under a see-through road); bloom drops itself on slow devices; building/sky shaders convert to linear light
(the bloom chain), keep that or colours wash out. `city` in `WORLDS` (covers, words, ticker, videos, merch, logo) **Text rule (Jo 2026-12-01): text only ONCE - one "LAZY JO WORLD" screen (the Blender film puts it on the tower the drone whips to on the drop; the live city on the centre tower's front face); everything else pictures: covers (Get What I Want, LA Vibe, Life Be Moving Quick first) + Jo's photos (`public/merch/city/*.webp`; the Blender package `assets/07-photos`), the music videos and his live performance; no merch/Stay Up tee in the intro; `titles: false` = no overlay titles/credit over the intro.** cut to **the Insane hook** (0:00-0:38, `media/merch/insane-hook.mp3`, cut by Jo 2026-12-01 (re-cut to 0:38) with `scripts/cut-intro-song.js`;
quiet until the drop at 11.63 s: LAZY JO + the gold screen wash land on the drop (`bars[2]`), dive over the quiet part, square from
~18.5 s, saucer in the last 5.5 s; `bars`/`kicks`/`length` in `WORLDS.song` were measured from that file - re-measure if it's re-cut); titles on its bars, flashes on its kicks, `song` in
`WORLDS`; `introSong.ts` starts the song from the door tap so phones allow sound; always through the door, once per device by link), hero, its own products, "Also in the pack" + "All wolves". A new wolf's drop = a `WORLDS` entry (brand, mark, colour, film) and
products with that brand. Reduced motion = logo shown, no flashes. **Thunder (Jo 2026-12-02):** every storm bolt rumbles (`thunder.ts`: Web Audio synth - crack + rolling brown-noise body + sub thump, no sound files; storm.ts `onStrike` / `boom` per strike, far flashes = distant roll); the strike-in only sounds where the browser already allows sound on the site (e.g. arriving from JAVEDA), otherwise the first tap unlocks it and that tap thunders; speaker button bottom right of the home turns it off (`lw-merch-sound`). Private previews (built from the real code with esbuild, assets inlined):
the whole shop claude.ai/artifact/SErzNnJB8ZUxq9HKBKczpR, the storm alone claude.ai/artifact/Jf7SGGFqb9TP86D58xGzNN. **First real pieces (2026-12-01):** Stay Up Varsity Tee + Stay Up Photo Tee (white, 100% polyester, Jo's Printify mockups) in
Lazy Jo's world: `photos` in products.ts = front/back cut out of the white background (cut in the scratchpad: pure-white flood fill,
closed + rounded outline) as `public/merch/products/<id>/front|back.webp`, + 6 model shots for the gallery (tap = zoom). Prices are
placeholders until Printify feeds them. **All layout samples removed** (Jo, 2026-12-01: only real pieces); a world without products
shows its mark as the hero + "Shop <a world that has products>", no drop section. Intro sync: the film leads and the song follows it
(a loading/blocked song must never freeze the film). **Layout stage:** 6 SAMPLE products (`SAMPLE = true`,
"Preview" bar), flat SVG mockups (`Garment.tsx`) with real artwork (covers, album art, the LW logo); filter chips, product sheet (`?p=id`,
colours, sizes + guide, qty), cart drawer saved in localStorage `lw-merch-cart`, Checkout shows "opens soon". **Old intro (not used now):** Jo's 18 s city film
(`media/merch/intro.mp4`, 4.5 MB, + `intro-poster.jpg`; staged in `media-uploads/merch/`, Jo uploads with upload-media.js) = Lazy Jo's
world intro (`lw-merch-intro`), Skip / tap for sound, "Watch the intro" replays; a film that can't load never blocks the shop (5 s). Later: a live 3D
version of that city. **Printify + Stripe live code (2026-12-01, `lib/merch.js`, mounted in server.js):** `GET /api/merch/products` = Jo's Printify API store (shop = `PRINTIFY_SHOP_ID` or the one with a custom/API sales channel) mapped to the `Product` shape (variants colour×size with their own price, Printify mockups as `photos.studio` = white studio cards; brand = lazy-jo unless tagged Lightning Wolves; `LOOKS[printifyId]` in products.ts can dress one in our cut-outs/word/tone); the page swaps its list for these when `live` (and drops the Preview badge). `POST /api/merch/checkout` re-prices on the server, shipping = Printify's standard rate for the picked country (cart "Ship to"), Stripe Checkout (VAT-inclusive prices, address + phone, `MERCH_STRIPE_TAX=1` for Stripe Tax). Paid (webhook `kind: merch` or the thank-you page) → `onPaid`: one Printify order per session (marker `lazyjo-masters/merch-orders/<session>.json`, retries never duplicate), sent to production unless `MERCH_HOLD_ORDERS=1`, Resend email to the buyer (+ `MERCH_NOTIFY_EMAIL`). Prices are set in Printify (read as `MERCH_CURRENCY`, default EUR). Test: scratchpad merch-test.js (fake Printify/Stripe). **Status 2026-12-01:** promoted; `/api/merch/products` live with Jo's 2 jerseys (Printify ids `…557` = Stay Up Varsity €40, `…556` = Stay Up Photo €45, dressed via `DRESS` in products.ts); checkout reaches Stripe; `MERCH_HOLD_ORDERS=1` set on Production (orders land as Printify drafts, Jo sends them to production by hand). Print provider = Miami Sublimation (USA) - copy says "about 1-2 weeks", suggest an EU provider. Before opening: Jo adds a payment method in Printify **Wallet** + fills the **GPSR** (EU) section in Store Settings; **Printers panel** (2026-12-30, same tab, `GET /api/merch/admin/printers`, read-only): for every Printify product its print provider and every other provider Printify has for that blueprint (where it really produces = its facilities from the public catalogue `printify.com/product-catalog-service/api/v2/blueprints/<id>/print-providers`, NOT the v1 company address: Subliminator = office NL, made in China; production time, shipping to BE/US) + "Find EU printers" (catalogue search); EU buyers should get an EU-printed `[EU]` twin (outside-EU parcels pay the EU customs fee). **Baseball jersey (Printify #593) tried and cancelled (Jo 2026-12-30):** only printer makes it in China, the button strip cuts the Stay Up design, and a split design didn't look good; the Miami jerseys stay as they are (no [US]/[EU] twins: no EU printer makes an all-over-print jersey). **Admin "Merch orders" tab** (2026-12-02, `components/admin/MerchOrdersTab.tsx`, `GET /api/merch/admin/orders` in lib/merch.js): paid Stripe sessions (`kind: merch`) + the bucket marker (`none|creating|created|held|sent|failed`) + Printify status/tracking; "Send to production" for held orders, "Retry" for failed/missing ones (reuses an existing Printify order, never makes two). after 1-2 good orders remove `MERCH_HOLD_ORDERS`, **the merch switch** `client/src/data/merch-live.json` (one file, 2026-12-02; **on since 2026-12-02**, Jo: "make it visible", before Wallet): it turns on the Merch button on the Universe's Lazy Jo card (`catalog.ts` merchUrl, `?src=lazyjo-universe`), Lazy Jo's Wolf profile (`wolves.ts`, `?src=wolf-profile`) and the Discord bot's cards (`lightning-bot.js` musicRow, `?src=discord`); all land on the storm start. **Share card:** `public/merch/og.jpg` (1200x630, LW logo + MERCH / Wear the pack; og/twitter tags in `client/merch/index.html`, bump `?v=` when it changes). **US + EU twins (2026-12-02, the Stay Up hoodie):** one Printify product = one print provider, so a piece printed in the USA for US/CA buyers and in Europe for everyone else is two Printify products titled `<name> [US]` / `<name> [EU]` (or tag `US`/`EU`); `pairTwins` in lib/merch.js shows them as one product (the EU id, tag stripped) and checkout uses the twin for the ship-to country (`US_ZONE`), matched by colour + size - keep price, colours and sizes the same on both. A hoodie shows its back mockup as its picture everywhere and its product page opens on the back (`photos.backFirst`, set by `toProduct` for garment hoodie or tag `back first`); twin tags also read `- US`, `| EU`, a bare ` US`. Hoodie plan: Gildan 18500 (US provider) + AWDis JH001 (EU provider), black, back print = Jo's StayUp design (print file 4500 px, upscaled from his 926 px PNG - a higher-res original is better). **Mockup picking (2026-12-02):** `toProduct` uses only the mockups Jo ticks in Printify (`is_selected_for_publishing`, when some but not all are ticked); the gallery = those minus the flat front/back; Printify's `.:` bullets are stripped; our own copy per shop title in `COPY` (products.ts, e.g. Stay Up Hoodie); `CUTOUTS` (by title) swaps the flat front/back for our cut-outs so it floats like the tees (hoodie = `public/merch/products/stay-up-hoodie/front|back.webp`, cut from Jo's Printify flats: white flood fill + side/low white gaps + edge decontamination), its gallery stays Printify's; a twin pair shows the **US** product's mockups + gallery (Jo ticks them on `Stay Up Hoodie [US]`); flat front/back are found by the mockup URL's `camera_label` (front/back; person-*/lifestyle-* are gallery shots), never by the ★ Primary alone (the hoodie's Primary is its back). **"Lazy" switch (2026-12-02):** a product page shows Front / Back / **Lazy** when `photos.worn` is set = Jo wearing it, cut out of the photo (rembg isnet in the scratchpad `cutenv` + hand-drawn fix for the shirt in shadow, bottom faded) and floating like the shirts; Varsity Tee = `public/merch/products/stay-up-varsity/lazy.webp` (Jo on stage, 1113x900). Photo Tee + hoodie get one when Jo sends a photo in them. **JAVEDA merch is back on (Jo 2026-12-01):** `MERCH_ON = true`, `LINKS.merch` = `https://lightningwolves.studio/merch?src=javeda` (the storm start screen, Jo: not straight into his world) in javeda/index.html and every level (Hyperdrive had still pointed at the dead store). **Lazy Jo hero = Jo's studio photo** (`WORLDS` lazy-jo `photo`, `public/merch/lazy-jo-hero(-sm).webp`, lighten blend + oval fade) instead of the floating tee: `PosterHero` in MerchApp.tsx, photo full-bleed placed in px (square, face centred), **no name over it** (Jo: "best without my name"; `photo.name: false`; tried split-around-the-neck and name-behind-him with a rembg cut-out, both rejected), title = `pre` ( "THE STAY UP DROP" = `pre`, LAZY JO, lede "Straight out the booth…", Shop the drop + Watch the intro; Jo disliked "The world of" + the mixed alignment). **Fan sign-ups in the shop (Jo 2026-12-01, never a gate):** `FanSignup.tsx` in 3 spots - a locked wolf ("Tell me when Zirka drops", button in that wolf's colour; `COMING[].id` = zirka/rosakay/blue/green/red), the thank-you drawer (email pre-filled from the order) and "Be first for the next drop" above the world footer; the last two hide for a device that's already a fan (`lj-fan`, shared with the Universe). All post to `/api/lazyjo/fans` (same list, double opt-in) with sources `merch-wolf|merch-thanks|merch-drop` and `MERCH_CONSENT_TEXT` (keep identical in FanSignup.tsx and server.js); a wolf sign-up also goes in `merch_waitlist` (`supabase-merch-waitlist.sql`, Jo runs it once; best-effort until then); confirmed merch fans land on `/merch?joined=1`. Privacy page covers merch + Printify. Earlier plan: Printify "API" store + `PRINTIFY_API_TOKEN` on Vercel → `/api/merch/products` (Printify products =
the same `Product` shape, real mockups), Stripe checkout with shipping from Printify + Stripe Tax, webhook → Printify order, Resend
order emails; then `MERCH_ON = true` / merch links back everywhere (see the Universe notes). Not linked from anywhere yet.

**Languages (Jo 2026-12-08, "like JAVEDA"):** the shop speaks JAVEDA's 11 languages (`client/src/merch/i18n.ts`: `t("English", {vars})` + a table of [nl, fr, es, de, it, tr, ja, zh, tw, pt] - new languages go at the END of each row; **Português = Portugal's** (Jo 2026-12-30), also in JAVEDA as `lang/pt.js` + privacy page; a sentence not in it stays English, so **add every new shop sentence and product copy there**). Choice = `lw-merch-lang`, else JAVEDA's `javeda.lang`, else the phone; globe picker (`LangPick`) in the top bar and on the product page; a pick re-draws without reloading. Names, giant words and `pre` titles stay English; Printify's own copy stays as Printify has it; prices follow the language's number format. The consent box is translated on screen, the server keeps storing `MERCH_CONSENT_TEXT` (English), same as JAVEDA.

**Zirka's world (2026-12-07):** Zirka's world is open (`WORLDS` zirka, removed from `COMING`) but **has no big door** (Jo: the old style, "a little fun"): `swap: true` = a lit small wolf in the row that swaps into Lazy Jo's door as an open door (Enter), Lazy Jo drops into the row; the locked wolves still swap in behind the LOCKED tape. Until the first swap the row glows in a slow wave (ring + hop, every 5 s, "Tap a wolf"; `mr-beckon`/`mr-hop`, off with reduced motion). Inside: his Poké-Monde Mystery Pack (€34.95)
floats in deep space (`space` backdrop `public/merch/zirka/space-wide|tall.webp`, our own procedural render from the scratchpad
`zirka/space_bg.py`; pouch cut from Zirka's photo → `public/merch/products/poke-monde/front.webp`) inside a glowing orbit ring.
**Zirka sells it on Amazon** (Jo): this is a showcase - product `shop: { name: "Amazon", url }` turns Add to cart into "Buy on Amazon"
(new tab); `url: null` = "Soon on Amazon" + a notify form (Zirka's waiting list). `maker: true` keeps it when the Printify list
replaces `PRODUCTS`. Put the Amazon link in products.ts when Zirka has it. **French only for now** (Jo 2026-12-08): the pack copy says French edition (tag "New · FR", a Language row), and JAVEDA opens in French for anyone who came in from the card (`src=poke-monde` or the pack key, kept for the visit: sessionStorage `javeda.packFr`) unless they already picked a language (`fromPack()` in javeda/i18n.js). **No official card-game logos or card art on the site.**
**JAVEDA key in every pack (Jo 2026-12-07):** the French front-only JAVEDA card (500 printed, Jo sends them to Zirka) has a QR to
`/javeda/?src=poke-monde&key=ZIRKA-7K3Q` (src = the link counter) + the key printed. One **shared** code `ZIRKA7K3Q` (500 uses).
**Not the whole album** (Jo: "not all 28"): it gives **5 song keys** (`javeda_badge_codes.keys = 5` → `javeda_players.level_keys`, the
invite keys: tap 🔑 on any locked song, `javeda_use_key` opens its Part 1, Parts 2-3 by playing) + the ⚡ PACK OPENER badge
(`javeda_name_badges`, after owner/true fan/supporter; not a Super tie-break); a Pass holder gets only the badge, without spending a
use. Card pill "SCANNE & OUVRE 5 SONS"; another number = `UPDATE javeda_badge_codes SET keys = N` (+ reprint the pill).
Emails (Jo: "keep track"): the welcome sheet has one unticked box "Email me news from Lazy Jo and JAVEDA…" (= `PACK_CONSENT_TEXT`
in server.js, keep identical) → JAVEDA news on the account (`javeda_set_news`) **and** Lazy Jo's fan list (`POST /api/lazyjo/fans`,
source **`javeda-pack`** = "Zirka's pack (JAVEDA)" in the admin Fans tab / "Zirka's pack" in the hub's Universe fans; double opt-in,
confirmed → back to `/javeda/`; its confirmation email is **French** unless the game ran in another language: the hub sends `lang`, `lazyjoConfirmMessage` has a `javeda-pack` branch, eyebrow "JAVEDA · Lazy Jo"). A guest's tick is kept for the visit (sessionStorage `javeda.packNews`) and pre-ticked after log-in.
**Pack colour = toxic lime** (Jo's pick; no AI purple): `--pk-a/--pk-b/--pk-ink/--pk-glow` on `:root` in javeda/index.html (badge, welcome sheet,
`zirka` tag). Board rows: badges never get cut off (the name ellipsizes instead). The hub's
creator **Players** list shows a lime `zirka` tag (overview field `pack` = when they used the key), a "From Zirka's pack" tile,
and searching "zirka" lists them with their emails; scans without an account = the `poke-monde` link counter. JAVEDA hub:
`?key=` is kept for the visit (sessionStorage `javeda.packKey`, taken out of the address bar), Zirka's welcome sheet `#packSheet`
(log in → unlock), not in the store apps. SQL: `supabase-javeda-pack-opener.sql` (**ran in prod on 2026-12-11**, verified: ZIRKA7K3Q active, 0/500 uses, badge `pack`, 5 keys,
new `javeda_redeem` + `javeda_name_badges` - don't ask Jo to run it again; same pieces in the schema + ranks files). Undo a test
redemption: the query in the 2026-12-11 session (by test email: unlocks via 'key' after the redemption, unspent keys, the use, the redemption, a `javeda-pack` fan row). Card files: scratchpad `card/` variant `ZK`.

## Design skills (`.claude/skills/`, vetted 2026-11-23)

- **Emil Kowalski** (motion/interaction craft, plain markdown): `animate`, `choreograph`,
  `review-animations`, `improve-animations`, `animation-performance`, `gestures`,
  `mobile-native`, `break-ui`, `emil-design-eng`, `apple-design` (motion, not Apple's look), …
  `ask-emil` routes between them.
- **Impeccable** (`impeccable`: layout, type, hierarchy, a11y, DESIGN.md). Its engine is a
  checksum-verified binary it downloads from github.com/pbakaus/impeccable on first use.
  **Don't run `impeccable hooks on`** — no auto-running hooks in this repo.
- **MotionSites** (`motionsites-web-builder`: cinematic heroes, effect recipes incl. 3D/WebGL +
  scroll, a screenshot-score-fix review). Project copy is trimmed: its "Sponsored by MotionSites"
  ad instructions are removed (never add MotionSites upsells to replies), and its `examples/` +
  `media/` aren't included (their licence forbids redistribution). MIT `LICENSE` kept.
- **Blender skills** (vetted 2026-12-01, from github.com/arjun988/blender-skills, MIT, licence in `.claude/skills/references/`):
  `blender-director`, `lighting`, `camera-cinematography`, `realistic-style`, `rendering`, `compositing`, `qa-review`,
  `environment-artist`, `materials`, `vehicle-artist`, `scene-assembly` + shared `references/`. Plain markdown (scan: no scripts,
  hooks, downloads, permissions, hidden characters or injected instructions). They're written for Blender MCP; here we run Blender
  ourselves (bpy in a venv in the scratchpad, see the merch city intro) - same advice. **Not installed:** the repo's `.mcp.json`
  (it would download and run `blender-mcp` via uvx) and the other 83 skills (game/genre styles we don't need).
- Not installed on purpose: `design-taste-frontend` (auto-adds a Stop hook that can block
  finishing, 40 MB, stock-photo downloads, rules aimed at generic company sites).
- **Read `PRODUCT.md` (who it's for, voice, open decisions) and `DESIGN.md` (tokens + rules,
  North Star "Lightning in the Dark", gold kept rare) before any UI work.** `DESIGN.md` covers
  the main site only; JAVEDA and the Universe keep their own styles. `.impeccable/design.json`
  is its sidecar — regenerate both together (`impeccable document`).
- Workflow: brand rules before code; test as its own step —
  Playwright screenshots at 1440 and 375, check links/menus/forms/keyboard, *then* fix.

## Jo's reference videos (2026-12-17: "add it in your brain")

Four short-form videos Jo sent as lessons (transcribed in the session, not stored):
- **Reel format that works** (an "AI skills" countdown reel + a dark "most installed Claude skill" reel): a bold claim or counter in the
  first second ("10/10", a big number), word-by-word captions with one highlighted word, a UI card or visual per point, fast cuts, and a
  **comment-keyword CTA** ("comment LIBRARY and I'll send it") because comments push the algorithm. Use this for Jo's daily reels and
  Planet/product videos; a keyword CTA (e.g. "comment JAVEDA") only with Jo's OK, he answers the comments/DMs himself.
- **Skills directory** (Vercel's `skills` / find-skills, `npx skills find <query>`): a search engine for agent skills. Fine to search
  it, but every skill is still vetted before install (see Design skills). The install counts in the video are its own claims.
- **Games with AI + money** (Unreal MCP + Fab/MetaHuman, Roblox Studio, three.js): we're three.js (JAVEDA, SWARMFALL, the
  Universe). The three ways the video gives to make money: sell the game, get views with "I built this with AI" content → brand
  deals, platform payouts. Build videos of our own games are content too.
- **Not for us:** removing AI watermarks, finding where a photo was taken (locating people), cloning paid apps, and using AI to
  cheat at poker/blackjack on real-money sites (against their rules, accounts and winnings get seized). Do the honest version:
  break down competitors' ads from screenshots, find people asking for music where the site allows it (no spam), help Jo get his
  own address/phone off data-broker sites (he sends the requests). And the cheating video is a reminder: JAVEDA's prize
  challenges (Supers) need server-side score sanity checks, because the same screen-reading tools can play our games.

## Future games

`GAME-TOOLS.md`: tools Jo flagged for new games/levels (Jolt Physics, Recast Navigation, meshoptimizer, FastNoise2, Material Maker, …)
with which ones run in the browser (JAVEDA = three.js). Vet a repo before using it.

## What I (Claude) tend to forget across sessions

- Jo defaults to **testing on prod, not localhost** — push fast, tell him the preview URL.
- New templates get `clipStart` + `clipDuration`. Pre-2026-05-03 templates don't —
  the legacy-template hint in the UI tells him to re-save.
- The `subs.ass` file with karaoke is rebuilt every render from `wordTimings`.
  `template.srt` is the static fallback (ASCII / ffmpeg `subtitles=` filter).
- Vercel preview URLs are auth-gated (Hobby plan default). The "Error: Forbidden"
  thumbnail Jo sees on the deployment page is normal — he can still visit while logged in.
