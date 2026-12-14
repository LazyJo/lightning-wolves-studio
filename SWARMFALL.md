# JAVEDA: SWARMFALL - design notes

Tower defense in the JAVEDA universe, its own game next to the album (like HYPERDRIVE). The playable test is
`client/public/javeda/levels/swarmfall.html` (creators only: Creator bar > **Swarmfall (test)**; nothing saved).
**The source of truth is Jo's Game Bible v1.0 (12 Nov 2026): `docs/swarmfall/JAVEDA_SWARMFALL_Game_Bible.md`** (added
2026-12-12, not deployed): heroes, roster, enemies, maps, BUY IT OR EARN IT, art budgets, open decisions. These notes add
what came after it: Jo's concept art (2026-12-12, also in `docs/swarmfall/`) and what the test build does.

## The look (Jo's pictures)

- `key-art-lazy-jo.webp` - the key art: Lazy Jo lounging in a hover-saucer chair over JAVEDA. **The planet**: floating
  islands with waterfalls, glowing purple trees, crystals, floating cities on saucer platforms, a light beam into the sky,
  a big purple planet. Palette: night blue/violet, neon purple + cyan, white, gold crown accents. Logo "JAVEDA / SWARMFALL".
- `hero-lazy-jo.webp` - **Lazy Jo · SUPPORT / CONTROL** - "He lets the gadgets do the work. You just enjoy the results."
  "Minimal effort. Maximum defense." Side list: drones, deploy, control, support, repeat. **Ultimate: ZERO EFFORT** - his
  drones circle him and the swarm around him. Look: hover-saucer gaming chair (chrome, cyan/purple lights, crown badge, cup
  holder with a crown cup), headphones, white/purple hoodie with crown, black cargo pants, white/purple high-tops. His
  helpers: small round white drone robots (propellers, black visor, cyan eyes), one carries a crown crate.
- `hero-zirka.webp` - **Zirka · SPEED / ASSAULT** - "Leave nothing but neon." "Speed creates survival." Side list: bikes,
  speed, assault, control, deploy, repeat. **Ultimate: NEON RUSH** - a neon circle ridden through the swarm. Look: black
  and purple neon hover-bike (hubless glowing rings), purple shades, grey-streaked hair, black/white jacket with crowns.
- `roster-and-map.webp` - the roster, the map and the upgrades (below).
- `style-turrets.webp` - a second style reference: outlined cartoon look, chunky turrets with glowing blue panels on
  cracked blue-lit rock, green-lit enemy saucers, a giant alien in the clouds.
- `name-ideas.webp` - a ChatGPT list of arcade game names (Saucer Scramble, Throttle Trouble, Boost Breakout, Hyper Havoc,
  Mad Dash): saved, but what it's for is still open (a UFO / motorbike arcade game, not SWARMFALL?).

## The map (roster picture, left)

"JAVEDA Battlefield Map": a green plateau of islands with waterfalls, rivers and crystals. The swarm comes in at the
**ENTRY** (top left), follows the glowing **SWARM PATH** around and through, and wants the **CORE** - a crystal tower in a
blue energy orb in the middle. **BUILD PADS**: round glowing pads beside the path - defenders go on pads (Crystal Falls
uses them; Crystal Planet still lets you place anywhere).

## Roster: 12 defenders + 6 gadgets

| UFO Defenders (aerial, versatile, high tech) | Spaceguards (ground forces, reliable) | Support Tech (area control) |
|---|---|---|
| Scout Saucer - basic | Trooper - all-round | Drone Hive - minis |
| Pulse Saucer - burst | Sniper - range | Shield Relay - defense |
| Frost Saucer - slow | Engineer - repair | Gravity Anchor - stun |
| Bombard Saucer - splash | Captain - aura | Mine Grid - trap |

Gadgets (one-off tools that turn a wave): EMP Burst (disable), Nano Patch (heal), Decoy Beacon (lure), Orbital Strike
(blast), Hyper Battery (boost), Cryo Field (freeze).

**Upgrades:** every unit LV1 base → LV2 **Firepower** (more damage) *or* **Control** (slow, stun, area) → LV3 **Elite**
(final form with its own ability). Example, Scout Saucer: → Hunter Saucer (faster shots, higher damage) → Sky Reaper
(barrages several targets); or → Radar Saucer (reveals cloaked enemies, more range) → Orbital Scan (global scan pulse,
boosts nearby allies).

The look of the units: cute and toy-like - the saucers are round white robots with a dark visor and cyan eyes, each with
its own colour (Pulse purple, Frost ice blue, Bombard orange); Spaceguards are white armoured robots; the swarm is black
and purple insect-like aliens with pink/magenta glow.

## The test build today (vs the plan)

1 map (Crystal Planet; the Bible's prototype says 5 waves, the test runs 30), 30 waves, 4 defenders (Scout Saucer, Spaceguard Trooper, Laser Turret, Drone Station; 3 paths
x 3 tiers), Lazy Jo + Zirka as heroes (levels 1-20, a choice at 10, an ultimate from 3), free placement, simple shapes.
**Samples (2026-12-12, Jo: "both"), shown to Jo as pictures, waiting for his OK:**
- **Scout Saucer in 3D**: Blender model (scratchpad `saucer/scout.py`, ~6k triangles, 178 KB) staged as
  `media-uploads/javeda/swarmfall/scout-saucer.glb`. The level loads `MODEL_FILES` from Supabase `media/javeda/swarmfall/`
  (GLTFLoader r128 from jsdelivr, SRI pinned); until the file is there the old shapes stand in. It faces its target and grows
  a little per tier. Jo uploads it with `node scripts/upload-media.js` once he likes it.
- **Skitter in 3D** (2026-12-12): Blender (scratchpad `skitter/skitter.py`, ~2.7k triangles = the Bible's swarm budget,
  92 KB) staged as `media-uploads/javeda/swarmfall/skitter.glb`. In the game each material of a swarm model is one
  InstancedMesh (`swarmModel`, `world.sm`): body tinted per alien (dark: kind colour x .32), eyes/spikes unlit; the old
  sphere + eyes + spikes stay for the other kinds and until the file is uploaded. Fixed with it: the swarm's instance
  colours had a zero-length buffer, so hit flashes / slow / burn tints never showed; now they do, and every kind is
  darkened (x .3) so the swarm keeps the Bible's dark purple.
- **Fracture Falls** (was "Crystal Falls"; `?map=falls`, picker on the start screen; the old map = "Crystal Planet", the Bible's prototype map): islands over turquoise water
  (land = road shoulders + pads + the Core's island, cliffs = the outline stacked downwards, waterfalls where the land faces
  the camera), a pink swarm path spiralling from the top-left Entry into a Core citadel in the middle, **15 build pads**:
  a defender snaps onto the nearest free pad and can stand nowhere else (pads glow while you hold one). Road 84.5 m (the
  Crystal Planet's 74.5), not re-balanced yet. The Bible's demo 2nd map is "a second biome/two-entry layout": **a second
  portal** at the bottom (`MAPS.falls.branch`) wakes at wave 6 ("A SECOND PORTAL OPENS") and sends every 3rd alien down a
  7.5 m side road that joins the main road's bottom lane. A side-road alien keeps an `s` on the main road's scale
  (`BR.sj - what's left`, `e.br`), so targeting and leaks need nothing new; Zirka's ride/trail/Neon Rush skip it.
- **Bible checks:** Scout Saucer ~6k triangles is inside the regular-defender budget (4k-8k, 1K texture). The Bible's first
  three art tests are **Scout Saucer, Skitter, Lazy Jo** - the next two models. The engine is still UNDECIDED in the Bible
  (Three.js vs Unity): the test build is Three.js, which doesn't settle it.

## Making the 3D models

**Uploaded 2026-12-12** (Jo, `upload-media.js` with the two file paths): `media/javeda/swarmfall/scout-saucer.glb` and
`skitter.glb`, checked identical to the staged files. The bucket caches them for a year: a changed model goes up under
a new name (`skitter-v2.glb`) and `MODEL_FILES` points at it.

**The rest of the swarm in 3D (2026-12-14, Jo: "start with the 3D aliens"), test switch `?aliens=3d`, waiting for Jo's OK:**
seven Blender models in the Skitter's family (`docs/swarmfall/blender/aliens.py <kind> <outdir>`; faces -Y, centre at the origin,
~unit radius, feet at z -0.92): Blob (see-through jelly with two curled Skitters inside, ~5k tris), Shellback (banded shell,
~7k), Swarm Drone (wasp, ~4k), Brute (knuckle-walker, ~5k), Phaser (stilt stalker with phase rings, ~3.5k), Brood Mother
(egg sac, ~7k), Swarm Queen (~9k, horns swept back, no crown). Staged in `media-uploads/javeda/swarmfall/aliens/<kind>.glb`
(Supabase `media/javeda/swarmfall/aliens/`); without the switch, or until uploaded, the old shapes stay. `swarmModel` reads the
material names: `Body*` tinted per alien (the Blob's at 80 % opacity), `Eye*`/`Spike*`/`Glow*` unlit, `Shell*` = armour (its
instances go to zero scale once `e.armor` is 0, so a stripped Shellback/Queen loses its plates; `ShellGlow`/`ShellSpike` glow
and drop with it), `WingL`/`WingR` beat around their inner edge (`smSet`); the old shell/wing overlays are skipped for models.
**Own colours per alien** (Jo, same day: "we don't have to use the same color for all enemies"): orange eyes stay on all
(the family), the rest differs - Skitter violet, Blob magenta jelly + cyan spots, Shellback gunmetal + copper plates + amber,
Drone amber wasp with dark stripes + red stinger, Brute crimson + bone-yellow spikes, Phaser deep cyan + icy rings, Brood
Mother indigo + orange eggs + cyan spikes, Queen magenta-plum + obsidian armour + hot pink. `LOOK` in aliens.py (glows baked
in the model), `ALIEN_LOOK` in the game (`body` = tint of the model x `BODY_K`, `col` = warning card + old shapes); both only
with `?aliens=3d`.
Prompt for Jo's GPT "Astra" to draw its own versions to compare: `docs/swarmfall/astra-aliens-prompt.md`.

Blender (bpy) in the session, the render → critique → fix loop (`GAME-TOOLS.md`, "3D assets with Claude"). Models ship as
small `.glb` in Supabase `media/javeda/swarmfall/` (Jo uploads with `node scripts/upload-media.js`), never in `client/public`.
No Hunyuan3D for anything published (its licence excludes the EU).

## Intro (2026-12-13)
Jo wanted an opening like the one in the Bloons TD 5 app, in JAVEDA style. Same order of events, all our own art, drawn live in three.js
(no video file): the Lightning Wolves logo strikes in ("presents"); then a violet sky with slow rays and stars, the swarm falling with
pink trails, the Scout Saucer flying across and zapping it; the stone letters of FALL, then SWARM, slam onto a floating crystal island
(Bungee glyphs extruded in 3D, inlined as `GLYPHS`, OFL; the camera shakes, cracks glow pink/cyan, crystals sprout); the saucer settles
on top of the title and a Skitter hops onto the L to watch. Then the start screen (`#veil.menu`) fades in under the title, while the
swarm keeps falling in the back and the saucer zaps it. About 8 s; a tap or Skip jumps to the title; `?intro=0` and reduced motion
start on the title. Sounds are synthesised in Web Audio and only play where the browser already allows sound. Non-creators never see it
(the gate fails, the old "coming later" screen shows). Lazy Jo in his hover chair can take the saucer's place on the title once his
model exists.

## Decisions + build, 2026-12-13 (after the Bloons research, `docs/swarmfall/SWARMFALL-PLAN.md`)
- **Upgrades = Firepower or Control, then Elite** (Jo picked option A): a defender's first upgrade picks a direction and the
  other closes; 3 tiers, the third is its ELITE form (a gold/cyan crown for now, own model later). Not Bloons' 5-2-0.
  Names: Scout Twin Beams > Ion Cannon > Starbreaker / Tractor Beam > Gravity Well > Event Horizon; Trooper Rapid Fire >
  Marksman > Minigunner / Flash Grenades > Cluster Grenades > Shock Squad; Laser Long Beam > Piercing Beam > Lance /
  Armor Melt > Arc > Storm Core; Drones Third Drone > Hot Lasers > Hive / Shock Darts > Stun Net > Disruptor.
  A later SWARMFALL game should switch the system up (Jo).
- **Maps:** cards on the start screen above Start; `?map=` wins, else the last map played on the device (`javeda.swarmfall.map`),
  else Crystal Planet with a "Start here" tag. The intro plays once per visit (`sessionStorage javeda.swarmfall.intro`).
- **Ranked (later):** one ranked list for everyone. **Online:** recorded duels (labelled) first, live-only ranked once busy.
- **Match layout (2026-12-13, Jo's Bloons TD 6 videos: "similar but different, universe style"):** a wide screen (landscape
  ≥ 640 px: computer, phone on its side; `body.side`, set in `fitCam`) = map in the middle, a dark dock on the right
  (heroes on top, defenders in a 2-wide grid, START/WAVE + x1 + AUTO at the bottom), a picked defender opens as a card
  on the left under Core/Credits; Wave top right. Phone upright keeps the bottom bar, the panel is shorter (both paths side
  by side). If the panel would hide the picked defender, the map slides it into sight (`VIEW`/`nudge`/`viewStep`, a view
  offset, so taps still hit) and back when the panel closes. Path steps = glowing bars, target = ‹ FIRST › dial, the wave
  button fills while a wave runs. Not copied: no wooden frames, no round green play button, no monkey portraits.
- **Cartoon text (2026-12-13, Jo: "cartoon style, bubbly, universe style"):** fonts are CSS variables `--fd` (titles, numbers,
  buttons: **Titan One**) and `--fb` (text: **Fredoka**), both SIL OFL via Google Fonts; Bungee/Barlow are gone from SWARMFALL
  (JAVEDA itself still uses Bungee). Titles/numbers get a dark outline (`-webkit-text-stroke` + `paint-order:stroke fill`,
  `--edge`) and a 3D drop; buttons/cards are rounder with a pressed-in bottom edge. The 3D intro title is Titan One too
  (`GLYPHS` re-extracted with opentype.js at cap height 72).
- **Upgrade cards + LEVEL UP (2026-12-13, Jo: "1 side a color, another side another color", "show the LVL UP"):** Firepower =
  a warm orange tile, Control = a blue tile, each with a 3D picture of the defender as that upgrade makes it (`portrait()`:
  a second small WebGL renderer, glows swapped to plain colour, cached as images), an effect icon (`UPI`/`UP_IC`, crown on
  the Elite step), a coin price chip, an ELITE ribbon. Buying: the defender jumps, a pillar of light + rings in the path's
  colour, "LEVEL UP!" / "ELITE!" (big, rays, colour flash, its own sound) pops over it with flying stars (`levelPop`,
  `popsStep`); heroes get "LEVEL n" pops too. The scout's Elite crown now floats above the saucer (it sat inside the dome).
- **Space-blue + lightning money (2026-12-13, Jo: "the purple doesn't fit", "Lightning as coins", "Core, Credits and Wave too"):**
  panels, dock and buttons are dark space-blue glass (`--glass`, `--pan`, `--line`, `--edge`), not purple; the money icon is a
  gold coin with a bolt (`.lc` / `LC`) on every price, the shop and Sell; Core / Credits / Wave are chunky pills with a round
  icon badge (red heart = LIVES (was "Core", Jo 2026-12-13), gold bolt, green alien). The start screen sky stays purple.
- **The money is called LIGHTNING** (Jo 2026-12-13: "so people remember the label name"): the top pill, "NOT ENOUGH LIGHTNING",
  "costs N Lightning". Code still says `credits` inside (`G.credits`, `START_CREDITS`).
- **Dark map pass (2026-12-13):** both maps are dark alien rock now (navy, `rockPaint()`: thin glowing cyan cracks + crystal
  specks), a blue-lit rim, the swarm's lane a dark groove with violet glowing edges and orange dashes (`lanePaint()`); the
  scene and overlays are navy-black `#070b18` (no more purple-black). Every alien has a soft orange glow on the ground under it
  (`world.halo`, hidden while a Phaser is cloaked) so the swarm reads warm against the cyan defenders.
- **Effects: Full / Half / Off** (`#fxB` on the start screen, `javeda.swarmfall.fx`): Half = every other ring, fewer LEVEL UP
  stars, no colour flash, pixel ratio ≤ 1.25; Off = no rings/pillars/stars/flash, pixel ratio 1. Shots and the alien glow always
  stay. A device that runs under ~32 fps for most of 5 s in a wave drops to Half by itself once (`perfStep`, not saved).
- **Home + result screens (2026-12-13):** the home under the 3D title = map cards with a picture of each map (`mapThumb()`
  draws it from the same paths: rock or water, the lane, portals, the Core), an Easy/Harder pill, the best on this device
  ("Best: wave N/30" or ★★☆ cleared; `javeda.swarmfall.v1` → `maps[id]`), one big gold **PLAY**, then **Squad** (sheet: how
  to play in 3 steps, the 4 defenders with their 3D picture + "Hits flying / Ground only / Sees cloaked / Through armor", the
  2 heroes) and **Duel** (disabled, "soon"). Wide screens (landscape phone, desktop: `split`) put the title on the left half
  (`introCam` view offset) and the menu on the right. After a match: the battlefield stays behind a blur, one result card:
  VICTORY! + 1-3 stars (lives left: 90+ / 50+ / any win) or THE CORE FELL + a wave bar, tiles (aliens stopped, lives, wave,
  score + "New best"), hero levels, one tip; **Play again** reloads straight into a match on the same map
  (`javeda.swarmfall.again` in sessionStorage), **Maps** goes back to the home. The white dots in December are JAVEDA's
  winter snow (`season.js`), not a bug.
- **New-threat cards (2026-12-13):** when a wave is cleared and the next one brings an alien never seen before (Blob, Shellback,
  Swarm Drone, Brood Mother, Brute, Phaser, Queen), a card drops in (`threatCard()`, data in `THREAT`): the alien with its trait
  (SPLITS / ARMOR / FLIES / BOSS / TOUGH / CLOAK), one line on what it does, and **Counter it with** = the defenders' 3D
  pictures + names (+ a tip like "Set TARGET to STRONG"). "Got it" closes it; it also goes 6 s into the wave. Replaces the old
  one-line `NEWS` warnings and the "Lazy Jo and Zirka can join" line (now said when the guide ends).
- **First-game guide:** the first match on a device (`javeda.swarmfall.guide`, `?guide=0` skips) points at each step with a
  pulsing gold ring + a bubble (1 of 3 drag a Trooper, 2 of 3 start wave 1, 3 of 3 tap your defender when you can afford an
  upgrade, then pick Firepower or Control); ends at the first upgrade ("YOU'VE GOT IT") or with Skip. The bubble never takes
  taps (only its Skip link), so dragging and tapping work through it.
- **Upgrades you can see (2026-12-13):** every tier adds a part in its path's colour (FIREPOWER orange `0xFF8A2A`, CONTROL
  cyan), the ELITE is a new form on a bigger base with a glowing ring + studs (+ the crown). Trooper: ammo pack, scope,
  **Minigunner** spinning six-barrel gun + chest plate / grenade launcher + belt grenades, second tube, **Shock Squad** tesla
  coil + two small squad mates. Scout (`scoutParts()`): rim gun pods, front Ion Cannon, **Starbreaker** burning rim + orbiting
  orbs / tractor beam cone, Gravity Well anchors, **Event Horizon** black hole + disc. Laser: barrel coils, **Lance** long
  barrel + capacitors + gold body / heat fins, Arc prongs, **Storm Core** in a spinning cage. Drones: extra pads, hangars,
  **Hive** gold dome with circling drones / dish, Stun Net ring of emitters, **Disruptor** spinning radar dish. Spinning parts =
  `u.spins` (turned in `render`). Portraits frame the defender without its floor glow.
- **Lazy Jo + Zirka in 3D (2026-12-13, Jo OK'd them the same day, on by default; `?heroes=0` = the old shapes):** Blender models built from Jo's hero art (scene scripts in the
  session scratchpad `heroes/`: `lazyjo.py`, `zirka.py`, shared `common.py`): `lazy-jo.glb` (silver hover chair with a purple
  neon rim + gold crown, black gaming chair with a crowned cup, chibi Jo in the white crown hoodie, headphones, hand on chin,
  legs crossed; ~20k tris, 551 KB) and `zirka.glb` (black hoverbike with purple neon ring wheels, chibi Zirka in purple shades
  and swept silver hair; ~13k tris, 380 KB). Staged in `media-uploads/javeda/swarmfall/`, **not uploaded**, and the game only
  asks for them with `?heroes=3d` (`HEROES3D` → `MODEL_FILES`); without it the old shapes stay. With them: Jo's model turns to
  face his target on the pad, Zirka's bike rides the lane (front = -z, turned PI) and keeps its trail/wings at levels 3+/4+, and
  **Jo flies in on his chair and lands on the title** in the intro (instead of the Scout Saucer). Their metal is capped at .3
  (`HERO_K`): no environment map here, so full metal rendered near black. They show once Jo has uploaded both (until then, or if one fails to load, the old shapes stay, no error)
  (`node scripts/upload-media.js media-uploads/javeda/swarmfall/lazy-jo.glb media-uploads/javeda/swarmfall/zirka.glb`).
  A changed model goes up under a new file name (the bucket caches a year).
- **Real Elite forms (2026-12-13, on since Jo's OK 2026-12-14):** 8 Blender models, one per defender + path, in the
  style of Jo's references (`docs/swarmfall/ref-*.webp`: glossy white/silver armour, dark joints, a glowing lens/visor, the path
  colour as the glow): Starbreaker / Event Horizon (Scout), Minigunner / Shock Squad (Trooper), Lance / Storm Core (Laser),
  Hive / Disruptor (Drones). Files `elite-<scout|trooper|laser|drones>-<fp|ct>.glb` (4-12k tris, 130-340 KB) staged in
  `media-uploads/javeda/swarmfall/`, preview sheet `docs/swarmfall/elite-models-sheet.jpg`, scripts in `docs/swarmfall/blender/`
  (`elite-*.py` + `ecommon.py`, run with bpy 5.3: `python elite-lance.py <outdir>`). Built in the defender's head units, front = Blender -Y.
  The game (`wantElite`) fetches one only when that Elite is built or its picture is drawn, swaps materials by name (`glow*` = the
  game's path-colour glow, `halo*` = see-through glow, `glowHot` = white-hot, `white` = the toy white; others keep theirs, metal capped
  at .3), and reads node names: `spin<X|Y|Z>[n]<speed×10>` turn (barrels, cages, dishes, orbits), `orb` pulses on a shot. The code elite
  base + crown stay. Until a model has loaded (or without the switch) the code-built Elite stays. **Jo OK'd them 2026-12-14: `ELITES3D` is on by default** (`?elites=0` = the code-built ones). Jo uploads
  them (`node scripts/upload-media.js` + the 8 explicit `media-uploads/javeda/swarmfall/elite-*.glb` paths); until then the code-built
  Elite shows (a missing file is a 400 from Supabase; tested, no errors).
- **Difficulties, medals, Crater Cross, Endless (2026-12-13):** a chip row under the map cards picks **Cadet** (150 lives, 1000
  Lightning, aliens x0.75), **Defender** (100 / 800 / x1, the old tuning), **Veteran** (50 / 700 / x1.3) or **Nightmare** (1 life,
  650, x1.55; opens on a map once it's won there on Veteran). Saved in `javeda.swarmfall.diff` (`?diff=` wins), applied when the
  match starts (`DIFFS`, `newGame`). Score x0.5 / 1 / 1.6 / 2.5, so one ranked list still works; lives now count as a share
  (`G.hp/CORE*5000`), stars too (90% / 50%). **Medals:** a win puts that difficulty's bolt medal on the map (`mapRec`:
  `maps[id].med[diff] = stars`; old saves count as Defender); map cards show the 4 medal slots + the Endless best (∞ N); the
  result card shows a new medal (and "Nightmare is open"). **Crater Cross** (`MAPS.crater`, the Bible's Glowfield Plains name,
  "Medium"): open ground in a green glow (`LOOKS.glow`: rim, gradient, crack colour, crystals), the road crosses itself once.
  Three cards in a row; blurbs hide under 520 px. **Endless:** the victory card offers "Keep going: Endless" (`endless()`): the
  same match carries on; waves 31+ come from `waveAt(i)` (two kinds from `ENDLESS_MIX` + a skitter rush, x1.06 per wave, Brood
  Mothers every 5th, a Queen every 10th), Lightning pays less every wave (`payMul`: -3.5% a wave, floor 30%), the HUD says
  ENDLESS; when the Core falls: "WHAT A RUN!", lasted until wave N, best saved as `maps[id].endless`. Short phones: the title
  shrinks until the whole menu fits under it (`IN.squeeze` in `introCam`), `.by` + `#intro` hide below 740 px tall.

## New world look (2026-12-13, the default since Jo's "Yes"; `?world=1` = the old flat look)

Jo: "update the current maps to look wayy better, more real". `WORLD2` in swarmfall.html (on unless `?world=1`).
- Ground = one heightfield mesh (`wHeight`): the playable mesa on top, a rounded shoulder, real cliffs down into a canyon with
  ledges/gullies and big fractured boulders; Crystal Falls = islands (`landSD`) in a dark sea with a scrolling normal-map water plane.
- PBR textures in `client/public/javeda/levels/swarmfall-world/` (rock/paving/water, 512 px webp, made procedurally with numpy, ours):
  triplanar rock on cliffs, paved road with violet edges + pulsing orange arrows, emissive cracks, de-tiling, depth darkening
  (all in a `onBeforeCompile` on one MeshStandardMaterial; macro canvases for road mask/occlusion/cracks).
- Moon light with soft shadows (Full 2048 / Half 1024 / Off none; defenders, aliens and props cast them), violet fill,
  point lights at portal + core, crystal clusters with env reflections, mushrooms, alien grass, floating spores.
- Bloom (`swarmfall-world/post.js` = three r128 post-processing examples bundled, MIT) only on Effects: Full.
- Round 2 (Jo: "still not 100%", "the circles can be better"): Crystal Falls build pads = octagonal stone plinths with a dark
  metal plate, a turning light pattern (canvas art) and light studs; while you hold a defender the free ones pulse and send up a
  light beam (`w2Pad`); the "it goes here" marker is a hologram beam + the same pattern (`w2Ghost`). Warm/cool dust variation and
  lichen on the mesa, glowing veins on the canyon floor, boulders with dusty tops, fewer/smaller canyon boulders, stronger moon
  (1.3) vs sky (.42), a gentle colour grade after the bloom, a CSS vignette (`#cab.w2`).
- Round 3 (Jo: "the concept is it's in space / universe"): every map is a **floating island in space**. The canyon and
  badlands are gone: the ground mesh is cut along the island's outline (`aSD` attribute, discard where > 0) and `w2Underside`
  hangs a rock wall + rough cone under it (glowing veins, violet underglow). Around it: `swarmfall-world/space.webp` (our own
  numpy nebula, equirect, on an inside-out sphere that follows the camera), ~2,600 real star points, a far teal gas giant with an
  atmosphere glow, drifting asteroids (some with crystals). Crystal Falls = its sea in a floating rock basin (`basinSD`, a rim
  just above the water) with waterfalls pouring off the rim into space (`w2RimFalls`). The island hugs the board a bit more
  (1.6 margin) so space shows on phones too.
- Gameplay, paths, pads and build zones are untouched; `?world=1` still shows the old look.
- Skills review pass (2026-12-14, Jo: "use all skills"): crystals read as coloured gems again (env reflection 1.4 → .45,
  emissive .26; they were blowing out white), bloom threshold .9 so only real lights bloom, moon 1.2 + a teal rim light from the
  front-right for silhouettes. ACES tone mapping was tried (exposure 1.6 / 2.1) and dropped: it washed the board out. Half/Off
  effects build the ground with half the grid. Phone feel: hover effects only on mouse devices, press feedback (`:active` scale
  .96, `touch-action: manipulation`), no pull-to-refresh/overscroll, no text inflation, `theme-color`. Zirka's bike: the wheels are
  their own nodes (`wheelF`/`wheelB`, spokes added) and roll by the distance he rides (`bike()` in render); `common.py` keeps any
  `wheel*` object separate and bakes rotation/scale on export. zirka.glb was rebuilt (never uploaded before, so same name).

## Godot version (2026-12-14, Jo: "let's do Godot, only here first, not Steam")

`games/swarmfall/` = a Godot 4.8 project (not deployed; `games/**` is in the Vercel skip list). Brief + reference
analysis of the key art: `games/swarmfall/LOOK-BRIEF.md`. World kit from Blender: `games/swarmfall/blender/world_kit.py`
(space trees, crystals, the Crystal Planet island with tall banded cliffs, round islets, a saucer city → `assets/world/`).
Look test scene `scenes/look_test.tscn` (`scripts/look_test.gd`): island + rounded road with chevrons, 14k grass tufts,
glowing violet space trees, crystals, waterfalls, cloud sea, ringed planet + light beam + saucer cities, the current
character glbs. Shaders in `shaders/`. Tonemapper AgX (+ contrast 1.14, saturation 1.3): ACES/Filmic turned violet pink.
Render here: Xvfb + Mesa (lavapipe/llvmpipe), `godot --path games/swarmfall --write-movie renders/x.png --fixed-fps 30
--quit-after 12 -- shot=overview|hero|phone`. The Compatibility renderer (what a browser/phone gets) looks almost the
same as Forward+ for this scene. Jo's priority: each character's look/expression right; little movement; the Steam
action game comes later.

## The look-test world in the browser game (2026-12-14, Jo: "you haven't updated the map ... with the space trees")

The Godot look test's world is now in `swarmfall.html` itself, built in code (no new files to upload), on by default;
`?world=2` = the rock look before it, `?world=1` = the old flat look. `W3` in the page. Per map look (`LEAF`, `GRASS`):
- **Grass top** (ground shader, `tGrass` = a blade texture drawn on a canvas, tinted per look) with a darker band at the lip,
  short green tufts everywhere off the road; the cyan cracks are off on grass; road edges cyan. Cliffs: a soil band under the
  lip, warmer strata.
- **Space trees** (`w2TreeGeo`: tube trunk splitting into 3-4 limbs, flat canopies of displaced puffy clumps; 3 variants,
  instanced): violet on Crystal Planet, pink on Crater Cross; leaves glow from inside + a rim at grazing angles, sway in
  the vertex shader (no CPU per frame). They stand on a wider grassy rim (`mesaSD` margin 3.0) and never inside
  BOUNDS + .9, so they never cover a build spot. Fracture Falls: on its land blobs.
- **Waterfalls** off the rim (`w2MesaFalls`, additive scrolling streaks), **islets** with a tree each (some pour a fall),
  a **pink cloud sea** far below (2 fbm layers; 1 cheaper layer on Half/Off), **saucer cities** (one sends a light beam up),
  the planet is the key art's **ringed purple** one; fewer drifting rocks.
- **Not always trees** (Jo): each rim spot is a tree or a space-rock set (`w2RockSets`: a stacked rock spire with glowing
  veins + crystals at its foot, or a boulder with small rocks floating over it on a glow). Tree share per map: Crystal
  Planet 60 %, Fracture Falls 45 %, Crater Cross 30 %. Islets too (about half get a tree).

## Effects + sounds per defender, path, hero and alien (2026-12-14, Jo: "all actions are the same ... different effects and different sounds for everything")
Visual and audio only: **the rules are untouched.** The rules only append data to their events (the defender `t`, the alien kind),
plus new events `gren`, `strip`, `tink`, `lay`, `boss`, `net`, `joUlt`. Effects code uses `Math.random`, never `rand()`.
Proof: scratchpad `fx/sim.cjs` plays 30 waves with every path and both heroes. The per-wave kills, leaks, lives, Lightning, time and levels are
**identical** before/after on plateau, falls and crater (`&aliens=3d`), with 0 effect errors.
- **Engine** (`fxInit/fxStep`): 3 pools = 3 draw calls, all additive. Beams/bolts/lightning are 420 instanced boxes, rings + hexagon nets 120 + 48,
  sparks 2,600 points with their own shader (velocity, gravity + ground bounce, colour over life). Effects setting: sparks ×1 / ×.55 / ×.22;
  shake and screen flashes only at Full and never with reduced motion. A grenade still in the air when its slot is reused lands at once (its blast still shows).
- **Looks:** Scout = cyan pulse beam / Ion = wider / Starbreaker = white star burst / Tractor-Gravity-Horizon = wavy purple beam + a ring pulling in.
  Trooper = cream tracer + muzzle flash / Rapid thinner / Marksman = sniper streak + dust trail / Minigunner = orange tracers + falling brass;
  grenades are lobbed: Flash = white flash + frost ring, Cluster = fireball + 3 small ones, Shock = electric blast + arcs. Laser = flickering pink beam
  / Piercing = a line through / Lance = huge white-pink beam + shake; Melt = orange burning beam, flames, copper shards when the armour comes off;
  Arc = jagged lightning hopping on; Storm Core = a bolt out of the sky + thunder + flash. Drones = green zaps / Hot Lasers + Hive = orange bolts /
  Shock Darts + Stun Net = blue darts, a stun = a hexagon net / Disruptor = purple. Lazy Jo = gold bolts; Zero Effort = gold beams from the sky on
  every alien + a shockwave. Zirka = neon tracers, rams burst, Plasma Drift road sparks, Neon Rush = a neon comet down the road.
  Every frame: burning aliens flame, stunned ones have orbiting sparks, slowed ones frost motes, weakened ones a purple swirl.
  Deaths in the alien's own colour: Skitter goo, Blob jelly splash, Shellback copper shards, Drone falling sparks, Brute dust ring + shake,
  Phaser rising dissolve, Brood Mother egg burst, Queen rings + flash + big shake. Leak = red burst at the Core.
- **Sounds** (`SND`, Web Audio, no files): every recipe is built from oscillators and filtered noise, panned to where it happens on screen,
  with ±3.5% pitch variation, a 30-voice cap, a per-sound repeat limit and a compressor on the master. Levels (`SVOL`) were measured offline
  into 3 bands (shots ~-23 dB, hits/deaths ~-19 dB, big moments ~-11 dB). Checks: scratchpad `fx/sounds.cjs` renders all 52 through the
  game's own chain: none silent, none clipping, no errors; the reel is `fx/sound-reel.wav`. Pictures: `fx/shots.cjs`.
