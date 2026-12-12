# JAVEDA: SWARMFALL — Complete Game Bible & Project Summary

**Version:** 1.0 — 12 November 2026  
**Project:** JAVEDA: SWARMFALL  
**Universe:** Lightning Wolves / Lazy Jo / JAVEDA  
**Purpose:** A single shareable reference for Claude and collaborators. **This is a design summary, not a claim that Swarmfall is already built.**

> **Status labels:** **CONFIRMED** = user-approved direction; **PROPOSED** = suggested design awaiting final balance/art approval; **EXISTING** = reported to already exist in the JAVEDA album/Hyperdrive; **UNDECIDED** = a technical or business choice that still needs validation. Numerical prices, XP, waves, tower counts and content are targets unless stated otherwise.

## 1. Executive summary

**JAVEDA: SWARMFALL** is a colorful 3D sci-fi tower-defense game inspired by the accessibility and depth of Bloons TD 6, but with **original** UFO defenders, armored Spaceguards, defense technology, cute-but-dangerous alien swarms, and named heroes. It is designed to be a standalone bonus game within the JAVEDA playable-album hub, and later potentially a standalone Android/iOS app.

**Core fantasy:** protect the Planetary Core from escalating waves of alien creatures. Place, target, buy and upgrade defenders; deploy **up to two heroes simultaneously**; evolve each hero through **20 in-match levels**; select one of two specializations at hero Level 10; and survive maps with changing terrain and enemy mechanics.

**Signature hook:** **BUY IT OR EARN IT.** Everyone may try a free demo. Players can purchase permanent full access (working example **€6.99**, not approved final price), **or** earn full access by completing **at least one part of each of all 28 JAVEDA song levels**. Album completion additionally grants rare cosmetics, heroes unlocked immediately and Legacy maps. **Streaming does not grant points or progress.**

**Tagline:** *The album was only the beginning.*  
**Alternate gameplay tagline:** *Cute. Deadly. Endless.*

## 2. JAVEDA universe: current context (EXISTING / reported)

- Hub: **lightningwolves.studio/javeda**; playable music album, browser-based on desktop and mobile, with a Three.js setup and Supabase accounts, scores and progression.
- Planned album: **28 songs**, one song per level, typically multiple playable parts; first **nine songs / 24 parts** were reported built in an earlier status brief. This is the historical context, not a fresh repository audit.
- Unlock rule for album: levels open in sequence; guests save locally and accounts sync progression. Creator access may be unrestricted.
- 31 reported Endless/Remix modes for the first nine songs, separate scores and time-based anti-cheat checks.
- **JAVEDA: HYPERDRIVE:** standalone endless-survival game connected to the hub; unlocks after Level 9 Part 3, with Lazy Jo in his saucer and Zirka (male) on his purple flying motorcycle. Existing code/visuals are potential reference material for Swarmfall.
- Hub includes scoreboards and links to Spotify, merch and Discord. Points are earned from **gameplay, never streaming**.
- Existing repositories, as reported: `LazyJo/desktop-tutorial` for games, `LazyJo/lightning-wolves-studio` for the hub/site/backend; working branch was `claude/amazing-mccarthy-pvr6xv` at the time of the architecture review. Actual current status must be checked before changes.
- **Rule:** Swarmfall adds to the existing hub, not as a replacement for album levels, Hyperdrive, Endless, existing leaderboards or account progress.

## 3. Core gameplay loop (CONFIRMED direction)

1. Choose a Swarmfall map, difficulty, and optional equipped hero duo.
2. Enter the angled 3D battlefield; a portal or multiple entrances lead toward the glowing **Planetary Core**.
3. Spend **in-match Credits** to deploy UFOs, Spaceguards and other defenders on suitable build pads/terrain.
4. Start enemy waves. Towers automatically target creatures; players can set targeting behavior, improve towers, manage heroes and trigger abilities.
5. Earn Credits from enemy defeats and wave completion. Build/upgrade defenses or save up for an expensive second hero.
6. Both deployed heroes earn XP from **all enemy defeats** and **completed waves** regardless of who landed the kill or how near the kill occurred. Heroes level automatically and can evolve during the battle.
7. At hero **Level 10**, choose one of two powers for that hero **for that match**. Levels 15 and 20 strengthen the choice; milestone levels noticeably change its appearance.
8. Keep creatures away from the Core. Reaching zero Core health loses the run; clearing a map's wave goal wins. Harder modes, boss waves and eventually Endless extend replayability.
9. Outside the match, gain medals, account progression, eligible map/hero unlocks and leaderboard records where supported. In-match hero levels and Credits reset for the next battle.

**Prototype knobs (PROPOSED):** five waves, starting Core health 100, manual Start and fast-forward, money per defeat plus wave bonus, defender sell refund around 70%, tap/click unit upgrades and targeting. These figures are playtest starting values, not promises for the final game.

## 4. Player progression and money

| System | Rules / intent | Status |
| --- | --- | --- |
| In-match Credits | Earn from kills/waves; pay for towers, tower upgrades and hero placement; reset per match | CONFIRMED |
| Hero XP | Shared per eligible defeat plus wave-clear bonus; both heroes gain full XP independently; level 1–20, resets per match | CONFIRMED |
| Regular defender upgrades | Three paths with five tiers each planned; prototype can implement only first two tiers per path | CONFIRMED target |
| Lightning Wolves hub points | Earn from verified gameplay; used for hub profile pictures; not spent on Swarmfall placements | EXISTING / protect |
| Hyperdrive currency | Hyperdrive coins and garage progression remain separate from Swarmfall credits | EXISTING / protect |
| Permanent unlocks | Account-bound maps, hero ownership, cosmetics, purchases and album rewards via Supabase, with guest import rules | CONFIRMED direction |
| Real-money monetization | Free demo; optional one-time purchase or full-game earned unlock; no subscription required for Swarmfall | CONFIRMED direction |

## 5. Dual-hero battles (CONFIRMED)

- **Maximum two deployed heroes** in one match; playing with one is allowed.
- Players choose a potential duo and decide when to spend Credits to place them.
- First deployed hero costs its normal price. **Second hero costs 1.5× its own base deployment price** (tuning proposal accepted in principle).
- **Both receive full shared battle XP**; no dilution of experience for the second hero.
- Hero ultimate abilities and synergy combinations are desirable; avoid unbalanced permanent boosts on competitive leaderboards.
- Example duo: **Lazy Jo** (slow/boost) + **Zirka** (speed/path damage). Special combo concepts below are **PROPOSED**, not implemented.

| Hero pair | Proposed synergy |
| --- | --- |
| Lazy Jo + Zirka | Lazy Lightning: slowed foes take extra damage from Zirka plasma trails |
| Zippi + Voltaris | Thunder Chase: electrical attacks chain through marked enemies |
| Cryo + Ember-X | Thermal Shock: frozen targets receive bonus explosive damage |
| Queen Lyra + Dr. Quibble | Biohazard: allied creatures spread a weakening toxin |
| Gravik + Solara | Singularity Burst: gravity pulls enemies into concentrated solar attacks |

## 6. Regular defenders: named roster

**Target:** **26 regular defenders** over time, split across aerial/UFO units, Spaceguards and support technology (target distribution flexible). The first concept poster named **12**, and the demo brief additionally named **Laser Turret** and **Drone Station**. Not all 26 have names yet. **Drone Hive and Drone Station may overlap** and should be reviewed rather than assumed to be distinct final units.

### 6A. Original 12 defender concepts (PROPOSED)

| Class | Defender | Battle role |
| --- | --- | --- |
| UFO | Scout Saucer | Fast, broad-range aerial attack; air/ground |
| UFO | Pulse Saucer | Burst energy damage |
| UFO | Frost Saucer | Slows and freezes |
| UFO | Bombard Saucer | Splash/explosive damage |
| Spaceguard | Trooper / Spaceguard Trooper | Affordable rapid-fire all-round ground unit |
| Spaceguard | Sniper | Long-range precision hits |
| Spaceguard | Engineer | Repairs and improves defenses |
| Spaceguard | Captain | Command buffs / aura |
| Support Tech | Drone Hive | Swarm of small attacking drones |
| Support Tech | Shield Relay | Protection and damage mitigation |
| Support Tech | Gravity Anchor | Stuns and pulls/controls groups |
| Support Tech | Mine Grid | Area traps and mine damage |

### 6B. Confirmed demo-roster direction (4 defenders)

The free demo should ultimately feature these four named defenders. The very first technical test may use only three. Each has **three upgrade paths** and visual changes per tier; descriptions below are concepts, not locked numerical effects.

| Demo defender | Path A | Path B | Path C |
| --- | --- | --- | --- |
| Scout Saucer | Precision: more range/damage / faster shots | Speed or Twin Beams: rapid fire, extra beams | Support: reveal cloaked enemies, slow targets |
| Spaceguard Trooper | Firepower: rapid fire, stronger shots | Explosives / Squad: grenades, squad support | Range / Defense: sniper range, durability |
| Laser Turret | Beam Power: longer-reaching / piercing beam | Heat / Overcharge: armor stripping, damage-over-time | Tech: chain lightning / smarter targeting |
| Drone Station | More Drones: extra autonomous units | Utility: slow, stun, disrupt | Core Systems: stronger drones, enhanced abilities |

**Upgrade policy:** Full game targets **3 paths × 5 tiers per defender**. Prototype may implement **3 paths × 2 tiers**, preserving data structures for tiers 3–5. Path restrictions, exact prices, damage, targeting and art at high tiers require playtesting.

## 7. Hero system — all 20 named heroes

**Every hero:** unique role, signature ultimate, level 1–20 in each battle; visual milestones at **1 / 5 / 10 / 15 / 20**; at Level 10 the player chooses Option A **or** B for that run. Powers evolve at levels 15 and 20. Some heroes grow into completely new forms; others keep their core silhouettes and gain weapons, drones, armor or effects.

**Important:** Level-10 options below are **design candidates**, not finished balancing; ultimate names are also design candidates except Lazy Jo / Zirka directions already preferred.

**1. Commander Vex** — Spaceguard leader; all-round damage / buffs.  **Ultimate:** Orbital Barrage.  **Level 10 choice:** A: *Orbital Cannons* / B: *Battle Commander*.

**2. Zippi** — Tiny autonomous UFO; mobility / damage.  **Ultimate:** Hyperzoom.  **Level 10 choice:** A: *Turbo Lasers* / B: *Rocket Swarm*.

**3. Boltz** — Engineer robot; repairs / boosts.  **Ultimate:** Overclock.  **Level 10 choice:** A: *Repair Station* / B: *Super Overclock*.

**4. Mox** — Friendly corrosive alien; armor weakening.  **Ultimate:** Slime Tsunami.  **Level 10 choice:** A: *Acid Rain* / B: *Toxic Mutation*.

**5. Nyra** — Elite sniper; priority-target removal.  **Ultimate:** Perfect Shot.  **Level 10 choice:** A: *Piercing Shot* / B: *Multi-Target Sniper*.

**6. Cryo** — Frost robot; slow / freeze.  **Ultimate:** Absolute Zero.  **Level 10 choice:** A: *Deep Freeze* / B: *Ice Explosion*.

**7. Gravik** — Gravity robot; grouping / control.  **Ultimate:** Black Hole.  **Level 10 choice:** A: *Black Hole* / B: *Gravity Crush*.

**8. Ember-X** — Combat mech; burn / explosions.  **Ultimate:** Inferno Mode.  **Level 10 choice:** A: *Inferno Cannon* / B: *Missile Storm*.

**9. Echo** — Hologram specialist; copies / decoys.  **Ultimate:** Mirror Army.  **Level 10 choice:** A: *Clone Army* / B: *Decoy Field*.

**10. Aegis** — Shield guardian; protection / mitigation.  **Ultimate:** Fortress Dome.  **Level 10 choice:** A: *Fortress Shield* / B: *Reflective Barrier*.

**11. Voltaris** — Electric UFO; chain damage.  **Ultimate:** Chain Storm.  **Level 10 choice:** A: *Chain Lightning* / B: *Thunderstorm*.

**12. Dr. Quibble** — Alien scientist; mutation / experimental tech.  **Ultimate:** Mutation Ray.  **Level 10 choice:** A: *Mutation Ray* / B: *Experimental Turrets*.

**13. Solara** — Solar battleship; massive area damage.  **Ultimate:** Supernova.  **Level 10 choice:** A: *Solar Beam* / B: *Meteor Shower*.

**14. Null-7** — Stealth robot; disruption / assassination.  **Ultimate:** System Override.  **Level 10 choice:** A: *Shadow Strike* / B: *EMP Shutdown*.

**15. Queen Lyra** — Friendly alien queen; allied summons / venom.  **Ultimate:** Royal Swarm.  **Level 10 choice:** A: *Allied Swarm* / B: *Royal Venom*.

**16. Titan R0K** — Titan mech; frontline impact / artillery.  **Ultimate:** Titanfall.  **Level 10 choice:** A: *Ground Slam* / B: *Siege Cannons*.

**17. Chronix** — Time-tech UFO; rewind / tempo control.  **Ultimate:** Time Reversal.  **Level 10 choice:** A: *Time Rewind* / B: *Time Acceleration*.

**18. Astra** — Guardian of Javeda; planetary control.  **Ultimate:** Planetary Awakening.  **Level 10 choice:** A: *Planetary Wrath* / B: *Nature's Protection*.

**19. Lazy Jo** — Black male with cornrows and headphones; support/control.  **Ultimate:** Zero Effort.  **Level 10 choice:** A: *Drone Army* / B: *Chill Zone*.

**20. Zirka** — Male rider of a purple neon hover-motorbike; speed/assault.  **Ultimate:** Neon Rush.  **Level 10 choice:** A: *Plasma Drift* / B: *Phantom Circuit*.


### 7A. Evolution styles and level-20 silhouettes

| Hero | Style | Level-20 visual fantasy |
| --- | --- | --- |
| Commander Vex | Hybrid | Commander-general armor, targeting drones and command systems |
| Zippi | Major | Scout saucer grows into armed mini-battleship |
| Boltz | Subtle | More tools, repair bots and master-engineer rig |
| Mox | Hybrid / major | Cute slime creature becomes corrosive alpha |
| Nyra | Subtle | Refined rifle, visor and cloaking technology |
| Cryo | Hybrid | Frost orbs, glacier shielding and an ice halo |
| Gravik | Major | Singularity core with large orbiting gravity rings |
| Ember-X | Major | Heavy inferno war-mech with vents and missile pods |
| Echo | Hybrid | Distortion cloak and layered holographic doubles |
| Aegis | Subtle | Fortified armor with floating shield panels |
| Voltaris | Hybrid / major | Storm saucer with thunder-core and electric crown |
| Dr. Quibble | Subtle | Mobile laboratory with specimen canisters and drones |
| Solara | Major | Solar battlecruiser with glowing flares and cannons |
| Null-7 | Subtle | Minimalist advanced suppression/stealth suit |
| Queen Lyra | Hybrid | Empress with royal attendants and bio-energy cape |
| Titan R0K | Major | Colossal siege titan with shockwave core |
| Chronix | Hybrid | Temporal rings, afterimages and glowing time halo |
| Astra | Major | Ascended guardian with giant energy roots and cosmic wings |
| Lazy Jo | Hybrid | Relaxed hover chair becomes gold-trimmed command UFO and drone entourage |
| Zirka | Major | Street bike evolves into armored Apex hoverbike with plasma wings |

### 7B. Signature heroes: final intended character identities

**LAZY JO** — Black male character with **cornrows and headphones**, short beard, relaxed expression. Wears comfortable futuristic streetwear (white hoodie with purple crown motif was proposed). Lounges in a hover chair/mini UFO; floating drones and holographic panels do the work. **Support/control**, with aura boosts, drone attacks and slowing. **Ultimate: Zero Effort** — dispatches extra drones, boosts nearby defenses. **Level 10 A: Drone Army** = more autonomous attackers; **B: Chill Zone** = slows enemies (illustrative 40%) and increases friendly range. **Visuals:** L1 chair + 2 drones; L5 third drone and upgraded rim; L10 armrest screens and branch-colored drones; L15 crown hologram; L20 luxurious command saucer, bright aura, more drones. **Tagline:** *Minimal effort. Maximum defense.*

**ZIRKA** — **Male** rider on a sleek, futuristic **purple hoverbike** with neon-purple ring wheels, goggles/sunglasses, black-purple clothing. **Speed/assault hero**, able to patrol part of the enemy route, ram enemies and attack with blasters. **Ultimate: Neon Rush** — charges through many foes and leaves a plasma trail. **Level 10 A: Plasma Drift** = damaging lingering purple trails; **B: Phantom Circuit** = holographic riders on multiple lanes. **Visuals:** L1 street hoverbike; L5 brighter wheels / first blades; L10 more blasters and drifting effects; L15 copies, sparks, upgraded jacket; L20 **Apex Zirka** armored racing machine with bright energy wings and devastating trails. **Tagline:** *Leave nothing but neon.*

**Hero XP note:** The earlier prototype architecture suggested XP from nearby kills. **That rule was superseded.** The latest agreed rule gives both heroes XP for **every defeated enemy**, wherever it is defeated, plus the wave completion reward.

## 8. Enemy types, hazards and boss ideas

| Creature | What it does | First appearance in 5-wave prototype |
| --- | --- | --- |
| Skitter | Small, fast, low-health dark-purple bug with pink spikes and orange eyes | Wave 1 |
| Blob | Medium soft-bodied creature; splits into two Skitters on defeat | Wave 2 |
| Shellback | Armored beetle; lasers can deal extra damage to armor | Wave 3 |
| Swarm Drone | Flying alien bug/drone, immune to some ground-only targeting | Wave 4 |
| Brood Mother | Mini-boss with high health; releases Skitters | Wave 5 |

**Creature look:** Cute at first glance, hazardous when swarming; purple/black bodies, warm orange eyes, pink spikes. Never copy Bloons characters. Later factions and full boss roster remain **TBD**. Potential variety: armored, cloaked, flying, multiplying, shielded, fast, resistant to ice/fire, boss waves and multi-entry maps.

## 9. Gadgets and powers

The original concept art proposed **six named gadgets**. A later project scope considered **eight gadgets** for the full game, so **two more gadget slots remain unnamed**. Gadget access and costs will need balancing. These are distinct from tower upgrade paths and hero ultimates.

| Gadget | Concept effect | Category |
| --- | --- | --- |
| EMP Burst | Short disable/stun against enemies | Control |
| Nano Patch | Repair/heal friendly defenses or core, subject to balancing | Recovery |
| Decoy Beacon | Distract/lure enemies to a temporary target | Control |
| Orbital Strike | Call in concentrated blast on a target area | Damage |
| Hyper Battery | Temporarily boost allied attacks or power regeneration | Buff |
| Cryo Field | Area freeze/slow effect | Control |
| Gadget #7 | Not named yet | TBD |
| Gadget #8 | Not named yet | TBD |

## 10. Maps and regions (18-map campaign proposed)

**Design goal:** each region introduces a different mechanic, not just a different background. Suggested player-level unlock ranges are illustrative only; unlike battle hero levels, these would be permanent account levels/medals if adopted.

| Region | Illustrative unlock range | Three maps | Gameplay character |
| --- | --- | --- | --- |
| Glowfield Plains | 1–10 | Landing Strip; Crater Cross; Pulsar Pass | Open terrain, tutorial maps, simple routes |
| Crystal Shardlands | 11–20 | Shard Maze; Prism Crossing; Fracture Falls | Crystals amplify/obstruct tower placement and line of sight |
| Sporewood Marsh | 21–30 | Spore Trail; Slime Delta; Nest Pit | Stealth, multiplying enemies, swamp obstacles |
| Rustbelt Wastes | 31–40 | Junkyard Nine; Magnet Mile; Reactor Run | Magnetic interference, old machines, environmental hazards |
| Cryostep Peaks | 41–50 | Frozen Circuit; Icefall Bend; Whiteout Gate | Icy hazards and resistance to slowing |
| Blackcore Basin | 51–60 | Eclipse Bridge; Last Beacon; Swarmheart | Multiple routes, high-pressure bosses, invasion heart |

### Additional named maps / variants

- **Crystal Planet:** working name for the **first technical prototype** map; violet/green alien plateau, crystals, glowing mushrooms, angled camera, portal, winding path and luminous Planetary Core. Could later be renamed to fit a campaign region.
- **Crystal Sanctuary** and **The Wolf's Core:** proposed **Legacy Pack** secret maps unlocked by album completion, separate from the 18 campaign map names until final placement is decided.
- **Free demo:** **two maps** (final demo goal); one polished map for the initial prototype and a second biome/two-entry layout later.
- Hard and Endless map modes, special bosses, difficulty medals and map-specific leaderboards are desirable future expansions.

## 11. Build sizes and development roadmap

| Stage | Intended scope | Release status |
| --- | --- | --- |
| Technical benchmark / proof of concept | Small scene, representative swarms/towers and one real model; measure browser/native phone FPS, memory and loading | Testing only |
| Playable prototype | One map; 3 regular defenders; 5 waves; enemy path/core/credits; basic Jo + Zirka deployment and shared XP | First implementation milestone |
| Free demo | 2 maps; 4 defenders; trials of **both** Lazy Jo and Zirka; upgrades, waves, core, dual-hero system | Public free entry point |
| Full-game initial target | Expand map regions, enemy/boss variety, achievements and heroes; tune balance and accessibility | Paid or earned unlock |
| Long-term expansion | Target ~26 regular defenders; 20 heroes × 20 levels; 3×5 paths; 18+ campaign maps; 8 gadgets | Long-term target, not launch promise |

## 12. BUY IT OR EARN IT / access, rewards and fairness (CONFIRMED concept)

- **Free demo:** any player (including guest) can try two maps, four defenders and both signature heroes as trials without buying or completing songs.
- **Buy it:** a **single permanent payment** for the full standard game, working example **€6.99**; no Swarmfall subscription or pay-to-win design is desired. Exact pricing, tax and storefront rules TBD.
- **Earn it:** finishing **at least ONE playable part of EACH of the 28 distinct JAVEDA songs** permanently unlocks the full game **for free**. **Not:** completing 28 arbitrary parts; **not:** every part of each song; **not:** Endless, Remix, Hyperdrive or streaming. Verified by account progression.
- **JAVEDA LEGEND / Legacy Pack:** all 28 song milestones completed unlock (a) the full game, (b) immediate Lazy Jo and Zirka ownership, (c) distinct Lazy Jo / Zirka **Legacy appearances**, (d) **Crystal Sanctuary** and **The Wolf's Core** secret maps (working titles), and (e) JAVEDA LEGEND badge.
- Paid owners who later complete the album still earn the Legacy Pack. Standard Lazy Jo and Zirka should be unlockable via normal Swarmfall play. Legacy cosmetics should not create leaderboard pay-to-win advantages.
- **Account integration:** local guest progress may import on sign-in; server verifies full-game entitlements and claimed rewards; leaderboard submissions should be validated against elapsed time and game rules.
- **Store caveat:** desktop web Stripe, iOS App Store and Google Play purchases have different policies. Cross-platform ownership synchronization is a design goal, not a guaranteed entitlement implementation yet.

## 13. Secret album reward trail / marketing rollout

Players encounter artifacts and transmissions as they progress through the music album. The rewards should be **gameplay achievement rewards**, never streaming rewards. For early rewards, clarify what is unlocked when Swarmfall becomes public.

| Album song milestone | Event / teaser | Proposed reward |
| --- | --- | --- |
| 5 — The First Signal | Unknown signal; strange alien artifact | Mysterious collectible / teaser |
| 10 — Unknown Technology | Reveal that the artifact relates to another JAVEDA game | Exclusive UFO skin |
| 15 — Incoming Transmission | Invasion warning from unknown aliens | Exclusive Spaceguard skin |
| 20 — The Swarm Approaches | First glimpse of dangerous cute aliens | Exclusive gadget cosmetic |
| 25 — Final Warning | Lazy Jo and Zirka prepare to defend the planet | Legendary hero cosmetic |
| 28 — JAVEDA LEGEND | Full cinematic reveal of SWARMFALL | Full game + Legacy Pack; exclusive maps, variants and badge |

**Reveal text:** *Unknown signal detected … something is approaching Javeda …*  
**Final reveal:** *JAVEDA: SWARMFALL UNLOCKED — Your journey continues in Swarmfall.*  
**Campaign tagline:** *The album was only the beginning.*

Milestones 10/15/20/25/28 may not yet be implemented as playable album songs; reward checkpoints must only become claimable when corresponding game progress is real. Rewards should be server-checked and claimed once.

## 14. Visual identity / art production (Art Brief summary)

- **Style:** chunky, toy-like, vibrant sci-fi; clear silhouettes at a 40-degree angled camera, not photorealism. Rounded white/silver heroes and machines with limited meaningful neon glows; dark alien purple/orange creatures.
- **Palette:** dark UI `#0B0618`; violet `#B04DFF`; cyan `#3FD8FF`; hot pink `#FF4FA8`; Legacy gold `#FFC23A`; support green `#3DFF8A`; armor white `#E9E6F6`; creature purple `#5A1F8A`; grass green `#2C8A36`–`#7AD446`.
- **Camera/readability:** units identifiable at ~64 px; features belong on top/front; single dominant glow per unit; heroes get more detail in character menus than in play.
- **Asset pipeline PROPOSED:** reference sheet (front/side/back/3/4) → AI image-to-3D (Tripo / Meshy / Rodin candidates) → Blender clean-up and rigging → `.glb` export → in-game review on phone. Commercial asset licenses must be checked.
- **Original art brief budgets (targets):** hero+vehicle ~15k–25k triangles / 2K texture; regular defender ~4k–8k / 1K; swarm enemy ~1.5k–3k / 512; miniboss ~8k–12k / 1K. These limits should be validated in the chosen engine and especially with 400–800 creatures.
- **First three art-pipeline tests:** **Scout Saucer, Skitter, Lazy Jo**. Other early demo art: Zirka, Trooper, Laser Turret, Drone Station, Shellback, portal, Planetary Core, map kit and UI.
- **Hero upgrade silhouettes:** gradual improvements plus larger visible jumps at L5/10/15/20. Legacy versions are rare full reskins, not extra statistical advantages.
- Avoid tracing copyrighted Bloons art or using its proprietary character silhouettes/assets; Swarmfall needs a recognizable original identity.

## 15. Tech, integration and benchmark — current decision status

**UNDECIDED:** whether the full Swarmfall game should use **Three.js + TypeScript** (natural integration with the existing web hub) or **Unity** (well-established native mobile/3D tooling). The initial 14-page architecture draft proposed Vite + TypeScript + Three.js as a modular package. Later discussions suggested testing Unity as well. **Do not treat either engine as approved just because it was discussed.**

**Reported performance measurement** (user-provided): **800 creatures**, high quality, **60.0 average FPS**, **59.5 FPS 1% low**, **33.3 ms slowest frame**, **768×1334**, first frame **0.3 s**, **Adreno 830**. This is promising for that tested scene, but not evidence of finished-game performance until it includes representative textured/animated 3D models, tower attacks, particles, UI, sound, thermal load and lower-end phones.

**Architecture principles to keep with either engine:**

- One Swarmfall gameplay codebase for **demo + full game**, using an entitlement/feature gate, not two independent game implementations.
- Isolated Swarmfall source and deploy paths; do not overwrite JAVEDA album, Hyperdrive or existing Supabase schema.
- Server-controlled `swarmfall_*` account/entitlement/progress/reward/leaderboard data and anti-cheat checks; guests can play demos and import eligible local progress.
- UI designed for touchscreen and PC from the start; accessible tower placements, readable upgrades, 44px-ish touch targets, resizable camera, pause on background.
- Test both performance and user experience on a real phone and PC before committing the engine or buying large volumes of art.
- **No live deployment, production database migration, account/billing change or store release without explicit approval.**

## 16. Open decisions and risks (do not invent answers)

| Topic | Decision / work remaining |
| --- | --- |
| Engine | Unity vs modern Three.js: benchmark same representative scene on desktop plus multiple mobile devices |
| Final 26 defenders | Only the first 12 + 2 demo add-ons have names; expand/reconcile classes and prevent duplicates |
| 20-hero balance | XP curve, deploy prices, Level 10 choices, 15/20 upgrades and synergy caps |
| Gadgets | Two extra gadget names and whether reusable/consumable/slot-based |
| Full campaign release scope | Which of the 18 map ideas ship first; bosses and level/difficulty unlock pacing |
| Album completion data | Verify that existing progression tracks completed song parts and all 28 song IDs distinctly |
| Legacy fairness | Special maps and cosmetics are exclusive; preserve separate or fair leaderboards |
| Payment & store rules | Finalize price, receipt/refund handling, multi-platform entitlement and mobile packaging |
| Assets | Confirm commercial-use rights; 3D cleanup, rigs, clip consistency, performance on midrange phones |
| Build status | Verify current repositories and branches; all Swarmfall features are a design, not a confirmed shipped game |

## 17. Suggested first implementation order

1. **Confirm engine and integration approach** based on a small real-asset benchmark. Keep current JAVEDA live site untouched.
2. **Build an isolated vertical slice:** Crystal Planet map, portal + Core, five alien waves, Credits, Scout Saucer, Trooper, Laser Turret, basic upgrades, win/lose and phone input.
3. Add **Lazy Jo and Zirka**, two hero slots, second-hero price modifier, shared XP and basic ultimates; verify a support hero can level as fairly as a damage hero.
4. Expand to **the free demo:** second map, fourth defender (Drone Station), both hero trials, tutorial, mobile controls, saved medals.
5. Add Level-10 branch choice, 20-level table, milestone art and visual feedback, hero synergy and deeper defender upgrades.
6. Add account-bound Swarmfall saves, scoreboards, verified time rules and album milestone rewards **without touching existing song/Hyperdrive functionality**.
7. Implement and test **BUY IT OR EARN IT** with protected entitlements before public release; build toward standalone apps if the chosen engine and store requirements support it.
8. Scale content only after the first map and demo are consistently fun and technically sound.

---

### Compact source/status note

Compiled from the design conversation and two supplied project documents: **“JAVEDA: SWARMFALL — Phase 1 Architecture Plan” (25 Oct 2026, 14 pages)** and **“Swarmfall Art Brief” (25 Oct 2026, 9 pages)**. The documents describe **proposals and codebase findings at their creation dates**; their implementation status has not been independently rechecked. Later user decisions override earlier drafts, especially **one part of EACH song** for album completion, **shared XP for both heroes**, **both heroes playable in the free demo**, and **the engine still needs a comparison**.
