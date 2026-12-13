# Bloons TD 6 (and BTD5) core gameplay systems, mechanical reference

> **How these notes were made.** This session's network sandbox could not open bloons.fandom.com,
> www.bloonswiki.com (Blooncyclopedia, the wiki's newer home), topper64.co.uk (BTD6 Index), game8.co or reddit.com
> (DNS blocked / fetch refused). Every page fetch failed, so **all cited findings below come from web-search result
> summaries that quote those pages**, not from reading the pages in full. The URLs are the pages the search tool quoted.
> Values marked **[unverified]** in the Gaps sections are from the researcher's prior knowledge of the game. They
> are included so a designer has the shape of the system, but they have no source in this session and must be checked
> against the wiki or the in-game Pedia before anyone relies on them. To fetch the wikis directly, a later session needs
> `bloons.fandom.com` and `www.bloonswiki.com` allowed in the session's network settings.

## 1. Towers: categories, counts, placement, combat stats

### Takeaway
BTD6 has roughly two dozen towers in four categories (Primary, Military, Magic, Support), each with three upgrade paths. Damage is typed (sharp, explosion, cold, energy, shatter and others), and each bloon type is immune to some of those types. That immunity matrix is the main design lever for forcing tower variety.

### Cited Findings
- Tower counts across versions: one comparison gives 21 towers for BTD5 and 22 for BTD6. The counts conflict between sources and are out of date for BTD6, which has added towers since launch — [kyusaimedia BTD5 vs BTD6](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6); [Steam discussion BTD5 vs 6](https://steamcommunity.com/app/960090/discussions/0/1628538707072696633/)
- Damage types appear in immunity lists. The DDT is listed as immune to Sharp, Shatter, Cold, Energy and Explosion — [Blooncyclopedia via search](https://www.bloonswiki.com/DDT_(BTD6))
- Lead bloons are immune to sharp attacks and need explosive or magic damage. The Lead page lists Black, White and Purple as also unpoppable by some sharp-only or other attacks; that is a per-damage-type immunity note, not one general rule — [Fandom: Lead Bloon](https://bloons.fandom.com/wiki/Lead_Bloon); [Blooncyclopedia: Lead Bloon (BTD6)](https://www.bloonswiki.com/Lead_Bloon_(BTD6))
- A community tier list ranks "every tower and tier 5" as of v58, which shows the game was on v5x in 2026 — [bloon.games tier list v58](https://bloon.games/btd6-tower-tier-list/)

### Inferences
- The design depth comes from *pierce × damage × attack rate × damage type × detection (camo)*, more than from raw DPS. Each enemy property punishes one of those axes.

### Gaps
- Exact per-tower base stats (range, attack cooldown, pierce, damage) could not be fetched. Example [unverified]: Dart Monkey base pierce 2, damage 1, attack ~0.95 s, range 32. Use topper64's BTD6 Index (btd6index / topper64.co.uk) when reachable.
- Current tower roster [unverified, check]: Primary = Dart, Boomerang, Bomb Shooter, Tack Shooter, Ice, Glue, (Desperado, added 2025). Military = Sniper, Monkey Sub, Monkey Buccaneer, Monkey Ace, Heli Pilot, Mortar, Dartling Gunner. Magic = Wizard, Super Monkey, Ninja, Alchemist, Druid, (Mermonkey, added 2024). Support = Banana Farm, Spike Factory, Monkey Village, Engineer, Beast Handler (2024). That is about 25 towers in late 2026.
- Placement rules [unverified]: land towers on land and water towers (Sub, Buccaneer, Mermonkey water-capable) on water. Footprints are circles that cannot overlap. Towers cannot sit on the track except Spike Factory/trap outputs. Some maps have line-of-sight blockers, and removable obstacles that cost cash to clear.

## 2. Upgrade system: paths, tiers, crosspathing, difficulty price scaling, Paragons, XP

### Takeaway
BTD6 has 3 paths × 5 tiers per tower. Only one path may reach tier 3+, so the maximum is 5-2-0 in any order. Prices scale by difficulty at about ×0.85 / ×1.00 / ×1.08 / ×1.20 (Easy / Medium / Hard / Impoppable), and selling refunds about 70%. Paragons are a sixth-tier tower made by combining three tier-5 paths. Their strength (Degree 1-100) is bought with "power" from pops, cash and sacrificed towers.

### Cited Findings
- Crosspath rule: one path can go to tier 5 with at most tier 2 in a second path and tier 0 in the third. The maximum is 5-2-0 or any permutation (for example 0-2-5) — [mobilegamemaster crosspathing guide](https://mobilegamemaster.com/btd6-crosspathing-guide/); [KosGames best crosspath](https://kosgames.com/bloons-td-6-best-crosspath-tier-5-tower-15974/)
- Difficulty price scaling, worked out from one cost table: Archmage 5-0-0 total = $37,670 Easy / $44,325 Medium / $47,870 Hard / $53,190 Impoppable. That gives ratios of about 0.85 / 1.00 / 1.08 / 1.20. This ratio is the search tool's own calculation from the table, not a stated rule — [Fandom: Archmage](https://bloons.fandom.com/wiki/Archmage)
- Sell value from the same table: $26,369 (Easy) and $31,028 (Medium), which is about 70% of purchase price — [Fandom: Archmage](https://bloons.fandom.com/wiki/Archmage)
- BTD5 gives each tower two upgrade paths. BTD6 has three paths up to tier 5 — [kyusaimedia BTD5 vs BTD6](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6); [classic.bloon.games BTD5 guide](https://classic.bloon.games/btd5/)
- Paragon power sources: 1 power per 180 pops and 1 power per $45 cash generated. Sacrificed towers add power based on the Paragon's price. Each Paragon Power Totem (from the hero Geraldo) adds a flat 2,000 power — [tdgametools: how Paragon degree works](https://tdgametools.com/btd6/how-paragon-degree-works); [Fandom: Paragons](https://bloons.fandom.com/wiki/Paragons); [btd6portal paragon calculator](https://btd6portal.com/calculators/paragondegree)
- Paragon caps conflict by version. One source: each extra tier-5 tower beyond the three sacrificed adds 6,000 power, up to 50,000. Another: money spent on sacrificed towers gives up to 80,000. Fandom gives a sacrifice max of 60,000 and says Degree 100 is reachable in single player from pops and cash without totems. A calculator says that **since v57.0** the cash and damage caps are 80,000 and 125,000, enough for 200,000 power (Degree 100) in single player. **Flag: changed in recent versions** — [Fandom: Paragons](https://bloons.fandom.com/wiki/Paragons); [btd6paragoncalculator.org](https://btd6paragoncalculator.org/paragon-degree-calculator/); [bloon.games paragon calculator](https://bloon.games/tools/paragon-degree-calculator/)

### Inferences
- The crosspath limit turns each tower into about 3 × 3 = several distinct builds. The roles come from which path is primary and which tier-1/2 "utility" upgrades (camo, lead-popping, range) ride along. This is cheap content depth: about 15 upgrade nodes per tower produce many viable combinations.
- Paragons are a late-game sink that turns accumulated economy (pops, cash, spare tier-5 towers) into one power curve. It is a good model for an "ascension" mechanic.

### Gaps
- Paragon base cost, the Degree-to-stat curve, and the list of towers with paragons could not be fetched. [unverified]: Degree 1-100; each degree adds about +1% damage and pierce, a bonus to attack speed, and extra damage to bosses, with bigger boosts every 20 degrees. Paragons existed in 2026 for Dart, Boomerang, Ninja, Buccaneer, Engineer, Ace, Wizard, Sub, Spike Factory, Mortar? (list uncertain). Prices are about 3-6× a tier-5 tower. Only one Paragon is allowed per tower type.
- Tower XP [unverified]: each tower earns XP while used in games. Upgrades must be unlocked with that tower's XP before they can be bought, and tier-5 unlocks cost the most XP. Monkey Money can't buy these; only XP or Insta-Monkeys reach them.

## 3. Targeting priorities

### Takeaway
The standard four priorities are First, Last, Close and Strong, plus tower-specific modes.

### Cited Findings
- No sourced page on targeting was reachable in this session.

### Inferences
- n/a

### Gaps
- [unverified]: First / Last / Close / Strong on most towers. Special modes include Sniper "Strong", Mortar/Spike target placement ("Set target"), Heli Pilot "Lock in place / Pursuit / Follow touch / Patrol", Ace "Circle / Infinite / Figure-eight / Centered path", Dartling "follows cursor/aim point", Engineer sentry "Close". Some bosses and MOABs are prioritised by "Strong". The Monkey Knowledge "Smart" options are uncertain.

## 4. Enemy (bloon) system: layers, RBE, properties, MOAB-class, freeplay scaling, bosses

### Takeaway
Bloons are nested shells: popping a layer reveals its children. RBE (Red Bloon Equivalent) measures the total hits needed to clear one bloon and everything inside it. Properties (camo, lead, regrow, fortified, purple, black, white) each block a specific counter. MOAB-class blimps are HP sponges (MOAB 200, ZOMG 4,000, BAD 20,000) that release lower tiers on death. After round 80 health and speed ramp by percentage per round.

### Cited Findings
- **Lead:** 1 HP, **23 RBE**. Fortified: 4 HP, 26 RBE. Immune to sharp; popped by explosive/magic — [Blooncyclopedia: Lead Bloon (BTD6)](https://www.bloonswiki.com/Lead_Bloon_(BTD6))
- **Ceramic:** 10 HP, **104 RBE**. Fortified: 20 HP (114 RBE). A regrow ceramic regenerates its shell when left damaged — [Fandom: Ceramic Bloon](https://bloons.fandom.com/wiki/Ceramic_Bloon); [Fandom: Fortified Bloon](https://bloons.fandom.com/wiki/Fortified_Bloon)
- **Regrow:** regenerates one layer every **3 seconds** after taking damage — [Fandom: Bloon Health](https://bloons.fandom.com/wiki/Bloon_Health)
- **MOAB:** 200 HP, **616 RBE** — [Blooncyclopedia: Bloons TD 6 stats table](https://www.bloonswiki.com/Bloons_TD_6); [Fandom: BTD6 Bloons Stats](https://bloons.fandom.com/wiki/Bloons_TD_6_Bloons_Stats)
- **DDT:** 400 HP, **816 RBE**, immune to Sharp, Shatter, Cold, Energy, Explosion. The Fandom page's DDT values differ, so treat as conflicting — [Blooncyclopedia: DDT (BTD6)](https://www.bloonswiki.com/DDT_(BTD6))
- **ZOMG:** 4,000 HP, total **16,656 RBE** — [Fandom: BTD6 Bloons Stats](https://bloons.fandom.com/wiki/Bloons_TD_6_Bloons_Stats)
- **BAD:** 20,000 HP (40,000 fortified). Fortified RBE 98,360 (Fandom) vs 99,008 (Steam guide): **conflict** — [Fandom: BTD6 Bloons Stats](https://bloons.fandom.com/wiki/Bloons_TD_6_Bloons_Stats); [Steam: BTD6 complete guide](https://steamcommunity.com/sharedfiles/filedetails/?id=1641631453)
- **BFB:** the search found a 700 (1,400 fortified) HP entry in a Steam guide but could not tie it clearly to the BFB. Treat **700 HP as likely but unverified** — [Steam: BTD6 complete guide](https://steamcommunity.com/sharedfiles/filedetails/?id=1641631453)
- MOAB-class speed: the Fandom MOAB-class page says MOAB-class move at 75% of a Pink Bloon's speed in BTD6. A file page says the BFB moves at 0.25× a Red. These sources are inconsistent, as quoted — [Fandom: MOAB-class](https://bloons.fandom.com/wiki/MOAB-class); [Fandom file page](https://bloons.fandom.com/wiki/File:BfbWarningGeraldo.ogg)
- Blimp colour order: MOAB (blue), BFB (red), ZOMG (green), DDT (black), BAD (purple) — [Fandom: MOAB](https://bloons.fandom.com/wiki/Massive_Ornary_Air_Blimp_(MOAB))
- **Freeplay/late-game ramp (wiki table, current version):**
  - Rounds 81-100: health ×1 +2%/round, speed ×1 +2%/round
  - Rounds 101-124: health ×1.4 +5%/round, speed ×1.58 +2%/round
  - Rounds 125-150: health ×2.6 +15%/round, speed ×2.06 +2%/round
  - Rounds 151-200: health ×6.5 +35%/round, speed ×2.98 +2%/round
  — [Fandom: Bloon](https://bloons.fandom.com/wiki/Bloon); [Fandom: Late Game and Freeplay (BTD6)](https://bloons.fandom.com/wiki/Late_Game_and_Freeplay_(BTD6)) (flagged outdated on the wiki)
- **Changed in a recent update:** the MOAB health increase per round was cut from 0.20 to 0.15 (rounds 125+) and from 0.50 to 0.35 (from round 152 per Blooncyclopedia, 151 per Fandom). The boundary round conflicts — [Blooncyclopedia: Freeplay](https://www.bloonswiki.com/Freeplay)
- Freeplay rules also change how descendants spawn from round 81 — [Fandom: Late Game and Freeplay (BTD6)](https://bloons.fandom.com/wiki/Late_Game_and_Freeplay_(BTD6))
- **Boss bloons:** the rotation is Bloonarius → Lych → Vortex → Dreadbloon → Phayze → Blastapopoulos → **Diamondback** (a 7th boss, newer than most guides). Each has Normal and Elite versions — [Blooncyclopedia: Boss Bloon Event](https://www.bloonswiki.com/Boss_Bloon_Event)
  - Bloonarius: slow, very tanky, spawns bloons as it takes damage and dumps big clusters at each skull (HP threshold).
  - Lych: heals from tower sells and some abilities; disables farms and the Energizer.
  - Vortex: stuns/disables towers in a radius as it passes.
  - Dreadbloon: heavily armoured; rewards mixing tower categories.
  - Phayze: camo boss with a speed shield; warps forward at each skull; jams camo-detection buffs (e.g. Radar Scanner) for 12 s.
  — [bloon.games boss events](https://bloon.games/btd6-wiki/topics/boss-events/); [btd6apk boss guide](https://btd6apk.com/btd6-boss-events-guide/); [mobilegamemaster boss strategies](https://mobilegamemaster.com/btd6-best-boss-event-strategies-team-comps/)
- Boss HP modifiers vary per event. Example from the v50.0 list: Phayze Normal at 90% health, Elite at 75%; Bloonarius Normal at 500% boss health; Lych Normal at 130% — [Fandom: Boss Events v50.0](https://bloons.fandom.com/wiki/Boss_Bloon_Event_(BTD6)/List_of_Boss_Events/Version_50.0)

### Inferences
- RBE is the right balance currency for an original game. Total RBE per round × required pierce/damage throughput gives the DPS check for that round, and properties are hard gates on top of it.
- The ramp table shows the late game is tuned so health grows faster than speed (×6.5 vs ×2.98 by round 151+). Endgame becomes a damage-scaling race, not a reaction test.

### Gaps
- Exact layer chain and RBE for regular bloons [unverified]: Red 1 → Blue 2 → Green 3 → Yellow 4 → Pink 5. Black and White = 11 each (2 Pinks; Black immune to explosion, White immune to cold/freeze). Purple = 11 (immune to energy/fire/plasma: magic). Lead = 23 (2 Blacks). Zebra = 23 (Black + White; both immunities). Rainbow = 47 (2 Zebras). Ceramic = 104 (2 Rainbows, 10 HP). MOAB = 4 Ceramics. BFB 700 HP = 4 MOABs (3,164 RBE). ZOMG = 4 BFBs. DDT = 6 camo-regrow-lead Ceramics, camo + lead + black properties, fastest blimp. BAD = 2 ZOMGs + 3 DDTs. Relative speeds: Red 1, Blue 1.4, Green 1.8, Yellow 3.2, Pink 3.5, Black 1.8, White 2, Purple 3, Lead 1, Zebra 1.8, Rainbow 2.2, Ceramic 2.5, MOAB 1, BFB 0.25, ZOMG 0.18, DDT 2.75, BAD 0.18.
- Fortified [unverified]: doubles HP of Lead/Ceramic/MOAB-class (Lead 1→4 hits as cited above).
- Camo [unverified]: invisible to towers without camo detection.
- Exact skull counts, boss tier HP (Tier 1-5), and Blastapopoulos/Diamondback mechanics were not reached. [unverified]: Blastapopoulos heats up and melts/disables towers near it, and is immune to fire.

## 5. Rounds: length by difficulty, composition, first appearances, spikes

### Takeaway
Standard games end at round 40 (Easy), 60 (Medium), 80 (Hard) or 100 (Impoppable/CHIMPS), and freeplay continues beyond. Blimp milestones arrive at about 40 (MOAB), 60 (BFB), 80 (ZOMG) and 100 (BAD). The community's named spikes are rounds 63, 76, 78, 95, 98 and 100.

### Cited Findings
- Hardest-round list used across community guides: **63** ceramic rush, **76/78** ceramic rushes, **95** DDT wall (about 30 DDTs), **98** fortified BFB spam, **100** the BAD — [mobilegamemaster hardest rounds](https://mobilegamemaster.com/btd6-hardest-rounds-guide-63-76-78-95-98-100/); [Fandom discussion: hardest rounds](https://bloons.fandom.com/f/p/3480940005294381904/r/4400000000000113415)
- A fan list gives Lead from round 10, camo lead at 24, first ceramics at 32, MOAB at 40, BFB at 54 (fortified at 60) and ZOMG at 79. **Caution: this is from bloonsconception.fandom.com, a fan-concept wiki. Its BFB/ZOMG rounds conflict with the commonly cited 60/80** — [bloonsconception: Round List for BTD6](https://bloonsconception.fandom.com/wiki/Round_List_for_BTD6)
- An authoritative per-round table exists on Blooncyclopedia ("List of rounds in BTD6") and in a Steam guide covering rounds 1-100 in all modes; neither could be fetched — [Blooncyclopedia](https://www.bloonswiki.com/List_of_rounds_in_BTD6); [Steam: Bloons by round](https://steamcommunity.com/sharedfiles/filedetails/?id=2988513597)

### Inferences
- The escalation pattern is: introduce one property at a time, then combine properties, then convert mass into blimps (MOAB = 4 ceramics). Spikes are "density" rounds (63) and "property stack" rounds (95: camo + lead + black-immune fast blimps) placed just after a new tier appears.

### Gaps
- [unverified, common knowledge]: first camo round 24, first lead round 28, first ceramic in the 30s, MOAB 40, BFB 60, ZOMG 80, DDT 90, BAD 100. Round lengths: Easy 40 / Medium 60 / Hard 80 / Impoppable 100 / CHIMPS 6-100. Alternate Bloons Rounds is a separate, harder round set.

## 6. Economy

### Takeaway
Cash comes from $1 per layer popped (reduced in late rounds), an end-of-round bonus, and income towers. CHIMPS starts at $650 on round 6 with no selling or income. Late-game pop cash falls in steps (half / fifth / tenth) to stop runaway snowballing.

### Cited Findings
- CHIMPS starts on round 6 with **$650** at Hard prices; selling is disabled — [Fandom: C.H.I.M.P.S.](https://bloons.fandom.com/wiki/C.H.I.M.P.S.); [bloon.games CHIMPS](https://bloon.games/btd6-wiki/topics/game-modes/chimps/)
- Pop-cash reduction: half value from round 51, one fifth from round 61, one tenth from round **86** (not 85). A Steam post claims a reduction from round 40, which conflicts — [Nerd Lodge CHIMPS guide](https://nerdlodge.com/chimps-btd6-guide/); [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/3820795131605596905)
- CHIMPS: Blooncyclopedia says every cash source except starting cash, pop cash and end-of-round cash is disabled. Some guides say end-of-round cash is removed too, which **conflicts**. Fandom notes a change: "End-of-round cash is now given every round" — [Blooncyclopedia: CHIMPS](https://www.bloonswiki.com/CHIMPS); [Fandom: C.H.I.M.P.S.](https://bloons.fandom.com/wiki/C.H.I.M.P.S.)
- Sell ≈ 70% (derived from the Archmage table, section 2) — [Fandom: Archmage](https://bloons.fandom.com/wiki/Archmage)

### Inferences
- Stepped pop-cash decay (×0.5 → ×0.2 → ×0.1) is a clean way to cap late economy without touching the bloon tables.

### Gaps
- [unverified]: end-of-round bonus = $100 + round number (round 1 = $101), starting cash $650 in normal modes, sell refund 70% (Monkey Knowledge "Better Sell Deals" raises it; 95% applies to towers sold in the same round they were placed, often confused with a knowledge perk). Income towers: Banana Farm (bananas collected or auto-banked; Monkey Bank, Banana Central, Monkey Wall Street), Monkey Village 0-0-3+ "Monkey Commerce" (discount) and "Monkey City" (income), Buccaneer "Merchantman / Favored Trades" (cash per round, raises sell value to 80%+), Engineer? (no), the hero Benjamin (cash per round).

## 7. Heroes

### Takeaway
Heroes are a single unique tower per game that levels 1-20 in-match from XP and unlocks two activated abilities. No source on the details could be reached.

### Cited Findings
- Heroes are BTD6's equivalent of BTD5's Special Agents — [kyusaimedia BTD5 vs BTD6](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6)
- Geraldo (hero) sells Paragon Power Totems at level 20 (2023 post; may be outdated) — [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/3806152724339538901)

### Inferences
- n/a

### Gaps
- [unverified]: about 17-18 heroes in late 2026 (Quincy, Gwendolin, Striker Jones, Obyn, Captain Churchill, Benjamin, Ezili, Pat Fusty, Adora, Admiral Brickell, Etienne, Sauda, Psi, Geraldo, Corvus, Rosalia, Silas). Only one per game. Levels 1-20 from XP gained each round (more per round later) plus pops near it. The two abilities usually unlock at level 3 and level 10; level 20 is the capstone. Each hero has its own XP-curve multiplier (e.g. some ×1.425, cheap heroes ×1.0). Hero cost is roughly $500-$1,500, at difficulty price scaling. Heroes are unlocked with Monkey Money; skins are cosmetic.

## 8. Abilities, Powers, Insta Monkeys, Monkey Knowledge, XP levels

### Takeaway
Activated abilities sit on certain tier-3/4/5 upgrades and on heroes. Powers are consumable items, and Insta Monkeys are pre-upgraded towers. Monkey Knowledge is a meta-progression perk tree that expands BTD5's purchasable-upgrade idea. Most CHIMPS-style modes disable some of these.

### Cited Findings
- Monkey Knowledge is described as an expanded version of BTD5's coin power-up and purchasable-enhancement system — [kyusaimedia BTD5 vs BTD6](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6)
- Activated abilities debuted in BTD5 — [classic.bloon.games BTD5 guide](https://classic.bloon.games/btd5/)

### Inferences
- n/a

### Gaps
- [unverified]: Monkey Knowledge has 6 trees (Primary, Military, Magic, Support, Heroes, Powers), unlocked with 1 Knowledge Point per player level after a set level. CHIMPS and other ranked/race modes can disable knowledge, powers or continues. Abilities run on cooldowns (often 30-90 s); Powers include Road Spikes, Monkey Boost, Cash Drop, Thrive, Time Stop, Camo Trap, Glue Trap, MOAB Mine, Super Monkey Storm, Tech Bot, Banana Farmer, Portable Lake, Pontoon, Energising Totem. Insta Monkeys are single-use pre-upgraded towers earned from rewards.

## 9. Game modes, CHIMPS, maps

### Takeaway
Each difficulty has sub-modes with extra rules. CHIMPS is the hardest standard rule set (no Continues, Hearts lost, Income, Monkey Knowledge, Powers or Selling).

### Cited Findings
- CHIMPS = rounds 6-100, start $650, Hard prices, no selling — [Fandom: C.H.I.M.P.S.](https://bloons.fandom.com/wiki/C.H.I.M.P.S.); [bloon.games CHIMPS](https://bloon.games/btd6-wiki/topics/game-modes/chimps/)
- Apopalypse is a mode with its own round set — [Blooncyclopedia: Apopalypse (BTD6)](https://www.bloonswiki.com/Apopalypse_(BTD6))

### Inferences
- n/a

### Gaps
- [unverified]: Easy = Primary Only, Deflation (fixed starting cash, no income, rounds 31-60). Medium = Military Only, Reverse, Apopalypse (rounds play continuously). Hard = Magic Only, Double HP MOABs, Half Cash, Alternate Bloons Rounds, Impoppable (1 life, ×1.2 prices), CHIMPS. Lives: Easy 200 / Medium 150 / Hard 100 / Impoppable 1. Maps: about 80+ in late 2026 across Beginner / Intermediate / Advanced / Expert tiers. Water maps allow naval towers; some maps have removable objects ($ to remove) and line-of-sight blockers.

## 10. Live modes: Co-op, Odysseys, Races, Boss events, Contested Territory, challenges, Collection

### Takeaway
Boss events (rotating, with Normal and Elite tiers and leaderboards) are confirmed; the other modes are only described from memory.

### Cited Findings
- Boss events rotate 7 bosses, each with Normal and Elite. Events often end early before a major update. Per-event HP modifiers vary — [Blooncyclopedia: Boss Bloon Event](https://www.bloonswiki.com/Boss_Bloon_Event); [Fandom: Boss Events v50.0](https://bloons.fandom.com/wiki/Boss_Bloon_Event_(BTD6)/List_of_Boss_Events/Version_50.0)
- Open leaderboard data exists for bosses — [btd6data.com bosses](https://btd6data.com/bosses)
- Co-op debuted in BTD5 — [classic.bloon.games BTD5 guide](https://classic.bloon.games/btd5/)

### Inferences
- n/a

### Gaps
- [unverified, one line each]: **Co-op**: up to 4 players, each gets a placement zone on a co-op map and shares bloons; cash is per player and can be gifted. **Odysseys**: a chain of 3-7 maps with a limited tower/hero crew carried between maps and a fixed number of tower slots. **Races**: same map/rules for everyone, ranked by fastest clear time. **Boss events**: beat a boss within a round limit; ranked by time or tier. **Contested Territory**: team-based map of tiles on a shared hex grid; teams claim tiles by beating challenges. **Daily challenges**: one fixed-rule game per day for rewards. **Advanced challenges**: harder community challenges. **Collection events**: themed play with crates/Insta Monkey rewards.

## 11. BTD5 differences

### Takeaway
BTD5 used 2 paths × 4 tiers with no crosspath limit. It introduced Special Agents (pre-hero consumable helpers), Specialty Buildings (one-off permanent upgrades per tower category), co-op and activated abilities. BTD6 replaced those with heroes, Monkey Knowledge, 3 × 5 paths and 3D maps with line-of-sight.

### Cited Findings
- BTD5: two upgrade paths per tower, no heroes, large map list. BTD6: three paths to tier 5, heroes, more modes, bigger updates — [kyusaimedia BTD5 vs BTD6](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6)
- Co-op, Special Agents, Specialty Buildings and activated abilities debuted in BTD5. BTD6 (2018) moved to 3D, added a third path and fifth tier, heroes, Monkey Knowledge and frequent updates — [classic.bloon.games BTD5 guide](https://classic.bloon.games/btd5/)
- BTD5 still got a new map on 11 Aug 2026 — [classic.bloon.games BTD5 guide](https://classic.bloon.games/btd5/)
- Heroes = BTD6's equivalent of Special Agents; Monkey Knowledge = expanded BTD5 purchasable enhancements — [kyusaimedia](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6)
- Achievements: BTD5 has 135 on Steam, BTD6 156 — [kyusaimedia](https://kyusaimedia.com/gaming/bloons-td-5-vs-bloons-td-6)
- A Steam thread discusses BTD5 vs 6 player opinions — [Steam BTD5 vs 6](https://steamcommunity.com/app/960090/discussions/0/1628538707072696633/)

### Inferences
- BTD6 moved buffs from account-level consumables (Agents, Specialty Buildings) into in-match decisions (heroes, crosspaths). That trades grind for tactical choice, while Monkey Knowledge keeps a meta layer.

### Gaps
- [unverified]: BTD5 paths are 4 tiers each, and both can be maxed only on 4/2 (one path to tier 3-4, the other ≤2). Monkey Lab (mobile) researches extra upgrade levels. Monkey Town (Flash/Steam) grants per-map XP bonuses and unlocks. Specialty Buildings cost large amounts of Monkey Money and give a whole category +range/+pierce/discount, with an activated-ability "power" unlocked by levelling them. Daily rewards come from a daily chest/spin. No sources for these could be fetched.
