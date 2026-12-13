# SWARMFALL — the plan after the Bloons research (2026-12-13)

Built on the two research reports (`reports/Bloons TD 5 and 6 breakdown.md`, `reports/Bloons TD Battles online PvP.md`)
and the Game Bible. Rule for everything below: we learn the *structure* (genre convention), every name, character,
look, map and number is our own. Never "Bloons", never monkeys/balloons, never their logo, layer colours or menu layout.

## 1. The look: Universe dark, not Bloons-bright

- **Night-violet world, bright creatures.** Violet is only for sky, ground and UI. Aliens get an unlit glowing core/eyes
  and a thin rim; defenders read cyan/white; the swarm reads orange-pink. Orange vs cyan is the main contrast pair
  (also works for colour-blind players).
- **Each enemy class has a shape or motion cue, not just a colour:** shell plates (Shellback), flicker (cloaked), streak
  (fast), shadow on the ground (flyers), wobble + split (Blob), crown + bar (bosses).
- **Effects never hide the swarm:** shots drawn under the aliens at lower opacity, an *Effects* slider (100 / 50 / off)
  in settings from day one, entity and particle caps so late waves don't lag (Bloons' #1 complaint).
- **Glass panels like the Universe** (dark frosted, thin violet line, one gold action per screen), Bungee for titles,
  Barlow for text. Portrait phone first; landscape and desktop get the same layout, wider.

## 2. Every screen, in order (better than Bloons' crowded menu)

1. **Intro** — done (logo sting, swarm falls, title crashes, saucer on top). Later: Lazy Jo in his hover chair replaces
   the saucer; a real loading bar + one rotating tip once the models grow.
2. **Home (the title screen)** — one big gold **PLAY**, under it three quiet buttons: **Duel** (online), **Defenders**
   (roster + upgrades preview), **Heroes**. One small "Today" card for whatever is live (a duel night, a new map, an
   album drop). No pop-ups, no chests, no five currencies. Settings + sound top right.
3. **Map & mode — one screen, not three.** Map cards in a swipe row (preview, name, medals earned). Under the selected
   map: difficulty (Cadet / Defender / Veteran / Nightmare — our names) and 3–4 modes max (Standard, Defenders-only
   challenges, Endless, a "Purist" no-gadget mode for leaderboards).
   *Built 2026-12-13:* the four difficulties (chip row under the map cards, Nightmare opens after a Veteran win on that
   map), a medal per difficulty per map, a third map (Crater Cross) and Endless (offered on the victory card). Hero duo picked here too, with a "same as last
   time" default. One **Launch** button.
4. **The match** — what we have now, polished:
   - Top bar: Lives · Lightning (the money) · Wave (+ boss bar when a boss is out).
   - Bottom dock: START WAVE (gold), speed x1/x2/x3, AUTO; the defender + hero row.
   - Drag a defender → it hovers *above* the finger → **Place / ✕**. Pads glow on maps with pads.
   - Tap a defender → bottom sheet with its upgrades, target (First / Last / Close / Strong), sell; the camera nudges so
     the defender stays visible above the sheet.
   - Before each new threat: the warning that names the counter ("FLYING ALIENS NEXT — a Scout Saucer hits them").
5. **Win / lose** — big result, the stats that teach (what leaked, what killed most, the tip), rewards earned, then
   **Again**, **Next map**, **Home**. Win → Endless offer. No paid "continue".

## 3. Systems (ours, not theirs)

- **Upgrades — decision needed.** Bloons' "one path to 5, one to 2" is their signature; we must not use it. Two
  options of our own:
  - **A. Fork:** Level 1 → choose *Firepower* or *Control* → *Elite* (matches the roster art Jo already has; less art).
  - **B. Shared budget:** 3 paths, 5 upgrade points per defender to spread any way (what the test build does now).
  Recommendation: **A** for regular defenders, heroes keep their 1–20 levels with the Level-10 choice.
- **Enemies:** keep the Bible's roster (Skitter, Blob, Shellback, Swarm Drone, cloaked, Brood Mother, Swarm Queen).
  Each new kind = one new question + its counter. Waves teach one question at a time in the first five waves.
- **Economy:** Lightning (the money) per alien + wave bonus, 70 % sell, income gets smaller in Endless so it can't snowball forever.
- **Heroes:** two at once is our signature (Bloons has one). Shared XP, Level-10 choice, ultimates.
- **Progress & money (JAVEDA rules):** BUY IT OR EARN IT unlock (pay once or earn it through the album). Gadgets are
  earned and slotted, never sold, off in Purist/ranked. No random rewards, no points for money, no paid continues.
- **Updates:** a SWARMFALL drop with every album batch: one new defender or hero + one map + one new alien question.

## 4. Online: SWARMFALL Duel (our version of 1v1)

**How a duel plays.** Two players, each defends their own Core on their own copy of the map. Income ticks every few
seconds; **sending aliens to the opponent raises your income**, big sends cost income. Alien traits (armour, cloak,
regrow-style "mending") unlock by round — our own round numbers and costs. Every incoming send is announced with its
counter ("INCOMING: 12 cloaked Skitters — Drone Station sees them"). Lose all Core health → you lose; after a set
round, more Core wins; tie → a short sudden death.

**Screen (portrait):** own map big; the opponent's map as a small live window top right (tap to swap); the send row in
the bottom dock next to the defenders; income + next tick in the top bar. Emotes only (no chat), mute per match,
"emotes off" setting.

**Before a match:** loadout = **2 heroes + 3 defenders**; heroes are shown to the opponent, defenders stay hidden
until placed; one map reroll; under a minute from "match found" to wave 1.

**Fairness (needs Jo's OK):** one **fixed ranked roster for everyone**, whatever they bought or earned (the unlock buys
campaign content, never ranked power). No wagers, no boosts, no random drops. Ranked rewards = season medal, tier,
badge + JAVEDA's existing capped points.

**Tech (cheap, works with what JAVEDA has):**
- Both phones run the same simulation step by step ("lockstep"); they only exchange actions (place, upgrade, send),
  through Supabase Realtime, which JAVEDA already uses. Vercel only does matchmaking (its sockets close after 60 s).
- First job, before any online code: make the game logic exact and the same on every phone (fixed steps, whole
  numbers, our own sin/cos table, seeded random) — the test build doesn't do this yet.
- The same code replays each ranked match on the server to decide the result, so cheaters can't fake a win (Bloons
  Battles trusted the phones and had cheaters for years).
- Drop-out: 30–60 s to come back, then a forfeit.
- Cost (checked against Supabase's docs): about 550 matches a month fit in the Free plan, about 1,400 in Pro ($25/month);
  beyond that about $0.009 a match. Free handles about 16 matches at once, Pro about 400.

**Launch in steps (Battles shows the queue will be small):**
1. Duel a friend with an invite link (works with 2 players).
2. **Recorded duels** — play against the recorded game of a real player, always labelled as a recording with their
   name (JAVEDA never fakes players). Works when nobody else is online.
3. Duel nights (a scheduled hour) + an open casual queue.
4. Ranked seasons once the queue finds someone in ~30 s at peak.

## 5. Build order

1. Readability pass on the dark look + Effects slider + entity caps (fast, helps everything).
2. Home + one-screen Map & mode + better win/lose screen.
3. Upgrade structure (after Jo's pick) + Close targeting + camera nudge.
4. Lazy Jo hero model (hover chair), then Zirka; Lazy Jo takes his place in the intro.
5. Exact, step-based game logic (needed for online) + recorded duels.
6. Duel a friend → duel nights → casual queue → ranked.

**Order changed (Jo, 2026-12-13):** online duels (5 + 6) and SWARMFALL in JAVEDA's 10 languages come **last**, once
everything else in the game is done. For the translation: SWARMFALL builds most of its text from pieces, so it gets
its own words file (all 10 languages) + a `tx()` helper in the game rather than JAVEDA's page translator; names
(defenders, heroes, aliens, upgrades, maps) stay English, like song titles.

## 6. Jo's decisions (2026-12-13)

1. **Upgrades: A** — first upgrade picks Firepower or Control (the other closes), then 3 tiers up to the Elite form.
   Built in the test build on 2026-12-13 (placeholder Elite crown until each Elite gets its own model). For a later
   SWARMFALL game, switch the upgrade system up.
2. **Ranked:** everyone picks from the same ranked list (2 heroes + 3 defenders), whatever they bought or earned.
3. **Recorded duels** (always labelled, real players' games) at the start; once there are enough players, ranked is
   live players only (recordings can stay as practice).
4. **Maps: d + c** — the map is chosen on the start screen (cards, Crystal Planet marked "Start here" on a first visit),
   and the game remembers the last map played on the device. Built 2026-12-13. The intro plays once per visit, so a
   map switch doesn't replay it.
5. **Match layout** (Jo's BTD6 videos, "similar but different"): built 2026-12-13 - wide screens get a right-side dock +
   a left defender card, phones upright keep the bottom bar with a shorter panel; the map slides a covered defender into
   sight (the camera nudge from step 3 of the build order).
