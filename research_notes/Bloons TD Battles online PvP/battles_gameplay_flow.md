# Bloons TD Battles (2012) and Bloons TD Battles 2 (2021): online 1v1 PvP design, player flow and UI

Research date: 2026-12-13. **Method note:** every page fetch was blocked by this session's network (bloons.fandom.com, charlieintel.com and bloonalytics.com fail DNS; earlier sessions found bloonswiki.com, Wikipedia and Steam blocked too). All facts below come from **search-engine result summaries** of the cited pages, not from reading the pages. Values are therefore one step removed from the source. Anything not in a summary is marked [UNVERIFIED]. The newest dated material found is BTDB2 v4.8 (July 2025) and a v4.10 balance note. Nothing from 2026 turned up, so "current" means mid-2025 at best.

## 1. Core loop: two boards, income ("eco") vs defence, sending, rounds, lives, match end

### Takeaway
Both games are a symmetric 1v1. Each player defends their own copy of a track against the same natural rounds and spends from one wallet on (a) towers or (b) "sends": extra enemies pushed onto the opponent's track. Most sends also raise your passive income, which is paid every 6 s instead of per pop. A player loses when their lives hit 0. Otherwise BTDB2 compares lives after the last round and goes to Sudden Death if they're tied.

### Cited Findings
**Economy (both games)**
- BTDB1: "Income is automatically generated every six seconds (there is no money gained for popping bloons)". In the original Flash version you raised it by sending bloons in Assault mode or by buying income in Defense mode. — [Bloons TD Battles Flash (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_Flash)
- BTDB1: income shows as "a green number under your current cash" and pays every 6 s. Starting income is 250. Most sends add about 0.04 × their price to eco (regen/camo surcharges don't count). Big sends *cut* eco: Grouped Ceramics −5, Spaced MOAB −60, Grouped/Spaced BFB −350, ZOMG −1500. Grouped Leads +6. — [Steam guide: Bloon eco vs farms (income table)](https://steamcommunity.com/sharedfiles/filedetails/?id=948285403) (community guide, old)
- BTDB1 benchmarks (community): ≥500 eco by round 10; 1000 by round 18 and 2000 by round 23 unless the opponent sends MOAB-class; "use eco boost on rounds 5, 8, and 11". — [Steam guide 948285403](https://steamcommunity.com/sharedfiles/filedetails/?id=948285403); [Quizlet BTD Battles eco flashcards](https://quizlet.com/197913623/btd-battles-eco-strategy-steam-version-flash-cards/)
- BTDB2 standard start: **650 cash, 250 income (eco), 150 lives**. "Each player gains cash equivalent to their current income every 6 seconds" instead of earning cash from pops. — [Private Match (BTDB2) / BTDB2 wiki summaries](https://bloons.fandom.com/wiki/Private_Match_(BTDB2)); [Bloons TD Battles 2 (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2)
- BTDB2: stronger sends lower your eco. The wiki keeps a "frontier eco" list of the best-eco send per round (v4.0.2: Grouped Ceramics on rounds 16–22, Tight Leads from round 23). — [Eco (BTDB2) (fandom)](https://bloons.fandom.com/wiki/Eco_(BTDB2))
- BTDB2 benchmarks (community): roughly 850–1,000 eco by round 10 and 1,750–2,000 by round 21. "Keep sending": grouped sends build eco fast, spaced sends while saving cash. — [Steam: Beginner Tips](https://steamcommunity.com/app/1276390/discussions/0/3191360100911579647/)
- BTDB2 openers differ between guides. One: grouped Reds R1–3, spaced Whites R6, spaced Blacks R7–10. Another: spaced Blues from R3, Greens from R5. — [Charlie INTEL beginner guide](https://www.charlieintel.com/games/bloons-td-battles-2-beginners-guide-eco-best-loadouts-more-235850/); [Steam guide How-2-Eco](https://steamcommunity.com/sharedfiles/filedetails/?id=2672222562)
- Two economies compete: eco from sends vs Banana Farm income. With a farm you send cost-efficient bloons for pressure, not for eco. A "no farm" build sends whatever earns the most eco fastest. Meta pages note farms "still are meta" while "pure eco strategies were on the rise". — [Steam guide How-2-Eco](https://steamcommunity.com/sharedfiles/filedetails/?id=2672222562); [Steam guide: How to eco (no farm)](https://steamcommunity.com/sharedfiles/filedetails/?id=3051052520); [BTDB2 Meta Strategies (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2/Strategies/Meta_Strategies)

**Send modifiers, pacing and boost (BTDB2)**
- Modifiers multiply a send's cost and unlock by round: **Regrow ×1.6 from round 8, Camo ×1.75 from round 12, Fortified ×2 from round 18**. Stacked modifiers multiply together. Only Ceramic, Lead and MOAB-class can be Fortified. Modifiers don't change the send's eco gain or loss, except Fortified MOAB-class sends, which cut income twice as much. — [Camo Bloon (Battles 2), Blooncyclopedia](https://www.bloonswiki.com/Camo_Bloon_(Battles_2)); [Bloon Sends (BTDB2) (fandom)](https://bloons.fandom.com/wiki/Bloon_Sends_(BTDB2))
- PC hotkeys: Z = Regrow, X = Camo, C = Fortified (toggles), A through ; = send slots 1–10. So the send panel is a 10-slot row plus 3 modifier toggles. — [Bloons TD Battles 2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2)
- Sends go through a **queue and leave over time**. Each send type has a "send time". Patch values: grouped Blacks total send time 0.32 s → 0.4 s (v4.10). Tight Leads 1.2 s → 1.5 s. Bug fixes mention "inconsistent delay between bloon sends when sending grouped bloons" and sends "stuck in the queue". — [BTDB2 v4.10, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2_v4.10); [BTDB2 Balance changes (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2/Balance_changes)
- **Bloon Boost** (speeds up the bloons you send) [exact scope UNVERIFIED]. The values differ by version: fandom says +25% move speed for 12 s, 30 s cooldown. Blooncyclopedia says +33% for 12 s, first use available 22.5 s into the match, 30 s cooldown after each use. Patch history went +25% → +40% → +33%. — [BTDB2 (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2); [BTDB2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2); [BTDB2 Balance changes](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2/Balance_changes)
- One wiki snippet says "each boost can be used up to three times per match". Which boost that means isn't clear (possibly the eco/"boost" sends). — [Bloon Sends (BTDB2)](https://bloons.fandom.com/wiki/Bloon_Sends_(BTDB2)) [context UNVERIFIED]

**Rounds and timing (BTDB2)**
- BTDB2 rounds are BTD6's **even rounds**: Battles 2 round 1 = BTD6 round 2, round 20 = BTD6 round 40. — [Lives / Sudden Death (fandom)](https://bloons.fandom.com/wiki/Lives)
- The next round starts a set time after the natural bloons spawn. The gap shortens when players clear faster: if both players pop all natural bloons it drops to **2 s flat**, but a round always lasts at least 5.5 s in total. — [Bloons TD Battles 2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2)
- Round-by-round natural unlock tables exist (e.g. R9 adds grouped Zebra, R10 grouped Black + Lead), which also gates which sends are available. — [BTDB2 Rounds Guide (bloonalytics)](https://bloonalytics.com/rounds)

**Lives, end of match, Sudden Death (BTDB2)**
- 150 lives each. You win when the opponent loses all 150. Otherwise "the player with the most lives wins" after **round 40** (100 in Bananza). — [Lives (fandom)](https://bloons.fandom.com/wiki/Lives); [Sudden Death (fandom)](https://bloons.fandom.com/wiki/Sudden_Death)
- Sudden Death starts if, after the final round, both players have the **same lives** or both still have **≥150**. Lives drop to **1**, and every life-regen and life-saving effect is disabled. A different timeline page says lives go to zero and income is disabled, so the sources conflict. It runs **round 41 to round 50** and ends at the first leak, or when the screen is clear after round 50 (sent bloons included). If both survive, it's a **draw and no trophies** are awarded. — [Sudden Death (fandom)](https://bloons.fandom.com/wiki/Sudden_Death); conflicting: [Timeline of BTDB2](https://bloons.fandom.com/wiki/Timeline_of_Bloons_TD_Battles_2)
- Surrender: "a player can surrender at any point to end the match in a loss early." — [Bloons TD Battles 2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2)

### Inferences
- The design pressure is a three-way split of one wallet: build towers now (survive), send for eco (grow, but at a moment's risk), or send big (hurt, at the cost of eco). Since big sends *cost* income, the late game turns from "grow" into "spend your economy to kill". That is the main pacing lever.
- Paying income on a fixed 6 s tick, not per pop, cuts the "rich get richer" loop of defence income and makes sending the main growth path.
- Round-gated modifiers (Regrow → Camo → Fortified) force both players to add counters on a known timetable. In practice the round number works as a tech clock.
- A send queue with per-type send times caps burst damage without a hard cooldown.
- Typical match length: a full 40-round game with 2 s minimum gaps [UNVERIFIED estimate] is probably about 10–20 min. Many games end earlier on a kill. No source gave an average.

### Gaps
- Exact BTDB1 lives, round cap and sudden-death rules. No BTDB1 source turned up (BTDB1 also used 150 lives [UNVERIFIED]).
- Full BTDB2 send price/eco table and the current (late 2026) values. Wiki pages couldn't be opened.
- Average match duration: no source.
- Whether BTDB2 caps sends per round or only meters them through the queue: not found.

## 2. Modes, arenas, ranked, seasons, clans

### Takeaway
BTDB1 had two base modes, Assault (send + build) and Defensive (no sends, buy eco, outlast). Variants included Battle Arenas, where players stake medallions and the winner takes 2× the entry, plus Card Battles and Bananza. BTDB2 dropped the betting arenas for trophy-based ranked arenas, which became weekly 30-player **Arena Leagues** with 4-week seasons in v4.0 (May 2024), plus a Hall of Masters top ladder. It also has Casual (removed in 4.0, back in 4.1 under "Social"), Private Matches, event rule modes (Bananza, Jump Start) and Clans with Clan Wars, which bring back medallion-staked arenas.

### Cited Findings
**BTDB1 (2012 Flash; mobile/Steam later)**
- Steam lists **Assault Mode, Defense Mode and Battle Arenas** ("players put medallions at stake in a high-stakes Assault game"). — [Bloons TD Battles on Steam](https://store.steampowered.com/app/444640/Bloons_TD_Battles/)
- "Two main game modes: Assault and Defense". The other modes are variants of one of these. — [Bloons TD Battles, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles)
- Assault: "balance your income between building defenses and sending groups of bloons at your opponent". Defensive: you don't send, you "outlast your challenger against endless waves". — [MMOGames](https://www.mmogames.com/game/bloons-td-battles/); [HubPages Assault guide](https://discover.hubpages.com/games-hobbies/Bloon-Battles-Tower-Defense-Strategy-Guide-Assault)
- Arena economics: the prize is usually **2× the entry**, both stakes pooled and the winner takes the pot. Example: BFB Colosseum entry 25,000, prize 50,000. The entry fee doesn't count toward leaderboard score. A Steam guide mentions a "Moab Pit" at 10K per entry. — [Arena (Battles), Blooncyclopedia](https://www.bloonswiki.com/Arena_(Battles)); [BFB Colosseum (BTDB1)](https://bloons.fandom.com/wiki/BFB_Colosseum_(BTDB1)); [Battle Arena (BTDB1)](https://bloons.fandom.com/wiki/Battle_Arena_(BTDB1)); [Steam guide 853133005](https://steamcommunity.com/sharedfiles/filedetails/?id=853133005)
- **Battle Energy** limited how many matches you could play: +1 every 12 minutes, refilled by potions (one potion = +50). — [Battle Energy (fandom)](https://bloons.fandom.com/wiki/Battle_Energy)
- **Card Battles** (added 2016 per the Steam news feed date): a 15-card deck with 5 cards in hand. Playing one draws the next. Non-power cards have a **tower side and a bloon-send side**, each with its own cost. Power cards trigger effects. Discarding costs $50 and adds a 4 s delay. — [Card Battles (fandom)](https://bloons.fandom.com/wiki/Card_Battles); [Card Battle, Blooncyclopedia](https://www.bloonswiki.com/Card_Battle); [Steam news "Card Battles!"](https://store.steampowered.com/news/posts/?feed=steam_community_announcements&appids=444640&enddate=1467198104)
- **Powers** in BTDB1: "supercharge your towers, boost your bloons, or try the new sabotage, eco, and track powers". Tiers like Bloon Boost / Improved / Super Bloon Boost and Tower Boost. — [Bloons TD Battles on Steam](https://store.steampowered.com/app/444640/Bloons_TD_Battles/); [BTD Battles/Strategies (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles/Strategies)
- BTDB1 had a **Bananza** mode. — [Bananza Mode (BTDB1)](https://bloons.fandom.com/wiki/Bananza_Mode)

**BTDB2 (2021)**
- Seasons existed from early on: v1.3.3 added a short **break between seasons** (ranked off, final trophies/arena and rankings shown). v1.6 shipped "Bling Season 8". — [Steam: BTDB2 1.3.3 patch notes](https://steamcommunity.com/games/1276390/announcements/detail/5973476545024126291); [Steam News: Update 1.6](https://store.steampowered.com/news/app/1276390/view/3302851370493478313)
- **v4.0 (22 May 2024), "Etienne & Arena Leagues"**: ranked became weekly **30-person leagues** where you earn trophies. Each season you get a **medal** for the highest league reached or your final Hall of Masters position. Seasons cut from **8 to 4 weeks**. A ranked win = **3 trophies + 50 Monkey Money**. Casual removed. — [SteamDB 4.0 patch notes](https://steamdb.info/patchnotes/14390547/); [BTDB2 v4.0, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2_v4.0); [UpdateCrazy 4.0](https://updatecrazy.com/bloons-td-battles-2-btdb2-update-4-0-patch-notes/)
- **Hall of Masters** is the top ladder. Its score "is not the same as the ELO value used for matchmaking but it is derived from skill". Some maps are kept out of HoM (e.g. "Up on the Roof"). — [Steam: 1.3.3 notes](https://steamcommunity.com/games/1276390/announcements/detail/5973476545024126291); [Steam News: Update 1.6](https://store.steampowered.com/news/app/1276390/view/3302851370493478313)
- **v4.1 (17 July 2024)**: Casual came back because players missed "the less competitive mentality", and now sits with Private in a **"Social"** section. New **Jump Start** mode: the game starts on a random round 10–30 (20–40 with Bananza), with starting cash and income scaled to it. — [SteamDB 4.1 notes](https://steamdb.info/patchnotes/14993026/); [UpdateCrazy 4.1](https://updatecrazy.com/bloons-td-battles-2-btdb2-update-4-1-patch-notes/)
- **Bananza** (event rule): all cash doubled, send eco changes doubled (negatives too), Sudden Death at round 101. — [BTDB2 (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2); [BTDB2 Balance changes](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2/Balance_changes)
- **Private Match** = Casual rules on a private lobby, no Monkey Money reward. From v1.7.0, **Club/VIP** members can add up to **3 event rules** to a private match. — [Private Match (BTDB2)](https://bloons.fandom.com/wiki/Private_Match_(BTDB2))
- **Clans (v3.0)**: up to **25 players**, clan chat, **Clan Wars** = a weekly leaderboard from matches in War Arenas that earn **medallions** (entry from Yellow Stadium 100 → ZOMG Superdome 2,000, prize = 2× entry). Members get tokens to decorate the clan's island base. One source: a 5-day war with free medallions for daily log-in. — [Steam News: Update 3.0 Clans](https://store.steampowered.com/news/app/1276390/view/6160422842967140386); [Clans (BTDB2)](https://bloons.fandom.com/wiki/Clans_(BTDB2)); [Clan (Battles 2), Blooncyclopedia](https://www.bloonswiki.com/Clan_(Battles_2)); [Arena (Battles 2), Blooncyclopedia](https://www.bloonswiki.com/Arena_(Battles_2))
- In BTDB2, "Medallions have been replaced with Monkey Money, and Trophies determine placement in Battle Arenas" (Clan Wars aside). — [Bloons TD Battles 2 (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2)
- Latest store version seen: **v4.8 (07/07/2025)**, which added the Splashdown map and Bloon Lab (sandbox send testing). — [App Store: Bloons TD Battles 2](https://apps.apple.com/lc/app/bloons-td-battles-2/id1540061397)

### Inferences
- The path from BTDB1 to BTDB2 moves away from *wager* ranking (entry fee + pot, which rewards bankroll) toward *skill* ranking (trophies, hidden Elo, weekly leagues). Staked arenas only survive as a clan-team activity, where the stake is a shared resource.
- Short (4-week) seasons, weekly 30-player leagues and a top ladder add many small goals. Casual coming back shows that a ranked-only queue pushes away mid-skill players.
- For SWARMFALL: Ranked (Elo + visible tier), Casual and Private with custom rules is the baseline BTDB2 ended up with after experimenting.

### Gaps
- No evidence of a **2v2** mode in either game (BTDB2 is 1v1 only [UNVERIFIED]).
- No BTDB2 **map-ban** system found. The closest is a one-time map reroll (section 3).
- The current (late 2026) league structure, and whether 4-week seasons still apply. Nothing newer than mid-2025 was found.
- The full BTDB1 arena list and fees. Only examples were found.

## 3. Pre-match flow, in-match HUD, post-match

### Takeaway
BTDB2 pre-match: queue → a random map with **one reroll per player** (a map can't come back once rolled away) → about 15 s to pick a hero, then about 30 s to pick 3 towers. **Heroes are revealed, towers stay hidden** until placed. Then about 6 s of countdown. Emotes work during setup and in the match. A loss can come early by surrender. Ranked results pay trophies (draws pay none) plus Monkey Money.

### Cited Findings
- A loadout = **1 hero + 3 towers**. Players pick a counter to the opponent's strategy. — [BTDB2/Loadouts (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2/Loadouts); [Pocket Gamer: best loadout and strategy](https://www.pocketgamer.com/bloons-td-battles-2/best-loadout-and-strategy/)
- Sequence (wiki summary): hero and 3 towers chosen before the match, the map picked at random. "**15 seconds to choose a hero and map, then 30 seconds to pick their tower loadout**". "After 6 seconds, the battle begins" (likely the pre-battle countdown). "Both players will reveal their heroes but not their tower loadout." — [BTDB2 (fandom)](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2); [BTDB2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2)
- **Map reroll:** "each player has the option to reroll the map one time; if a map was selected on a previous roll, it cannot be re-rolled for that match again." — [BTDB2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2)
- Emotes can be sent during setup. Battle Seasons give unique cosmetics and emotes. — [Clans (BTDB2) / BTDB2 summaries](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2); [Emote, Blooncyclopedia](https://www.bloonswiki.com/Emote); [YouTube: BTD Battles 2 All Emotes Showcase](https://www.youtube.com/watch?v=C0xbz9jzIo0)
- HUD details from hotkeys: send slots 1–10 + Regrow/Camo/Fortified toggles. BTDB1 shows income as a green number under cash. — [BTDB2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2); [Steam guide 948285403](https://steamcommunity.com/sharedfiles/filedetails/?id=948285403)
- Post-match: a ranked win = 3 trophies + 50 Monkey Money (v4.0). A draw = no trophies. Private matches give no Monkey Money. — [SteamDB 4.0](https://steamdb.info/patchnotes/14390547/); [Sudden Death (fandom)](https://bloons.fandom.com/wiki/Sudden_Death); [Private Match (BTDB2)](https://bloons.fandom.com/wiki/Private_Match_(BTDB2))

### Inferences
- Hidden towers with a public hero is a small piece of draft-style information play: you counter the hero you can see but must guess the towers. A reroll per player (no repeats) gives a soft veto without a full ban phase.
- Short, fixed pick timers (15 s / 30 s) keep queue-to-play time low on mobile.
- HUD layout (both tracks side by side or split; send panel along the bottom or side) [UNVERIFIED: no text source described it. From general knowledge, BTDB1 shows both tracks side by side at full size, and BTDB2 shows your own map large with the opponent's as a smaller live view. Check against gameplay footage].

### Gaps
- No text source on how the opponent's board is drawn in BTDB2 (size, position), where the eco/cash/lives readouts sit, or whether there's a rematch button. Pages couldn't be opened. YouTube footage would answer it.
- Post-match screen layout (trophy animation, chest/rewards) wasn't described.

## 4. BTDB1 vs BTDB2 differences, monetisation and pay-to-win

### Takeaway
BTDB1 was a 2D game built on BTD5 towers, with medallion wagers, Battle Energy, buyable powers/boosts and Card Battles. It drew lasting "pay-to-win" complaints. BTDB2 is the BTD6 3D engine with heroes and a 1 hero + 3 tower loadout. Medallion wagering and power-ups are gone in favour of trophies/leagues, and it monetises through heroes, cosmetics, Club membership and seasons. Some players still call that predatory.

### Cited Findings
- BTDB2 is "a multiplayer-oriented version of Bloons TD 6, as well as a sequel to Bloons TD Battles" (2021). — [Wikipedia: Bloons](https://en.wikipedia.org/wiki/Bloons)
- BTDB1 complaints: powers "take an eternity to unlock unless you pay for the XP boosts". Bought medallions skip the grind ("you can have million medallions without a single match played"). Combos like "eco choke + salted wounds + bloon upgrade + kidnap card" win card games outright. Counter-view: everything unlocks "in a week" if you win. — [Steam: Pay to Win mechanic](https://steamcommunity.com/app/444640/discussions/0/1760230682458656481/); [Steam: Is it p2w?](https://steamcommunity.com/app/444640/discussions/0/1751274001699487805/); [Steam: Game is too P2W](https://steamcommunity.com/app/444640/discussions/0/2595630410194083531/); [Steam: 4 million medallions](https://steamcommunity.com/app/444640/discussions/0/361798516940156742/); [App Store BTDB1 reviews](https://apps.apple.com/au/app/bloons-td-battles/id624533261?see-all=reviews&platform=iphone)
- BTDB2 reception: about 61% positive Steam sentiment. Complaints: disconnects, sync errors, matchmaking failures, little new content. Praise: addictive core TD. Monetisation is called "way too predatory", heroes "expensive". Others list "not pay to win" as a plus. — [Vaporlens BTDB2](https://vaporlens.app/app/1276390/bloons_td_battles_2); [Metacritic user reviews](https://www.metacritic.com/game/bloons-td-battles-2/user-reviews/); [App Store BTDB2 reviews](https://apps.apple.com/us/app/bloons-td-battles-2/id1540061397?see-all=reviews)
- BTDB2 has a separate Apple Arcade build, "Bloons TD Battles 2+". — [App Store: BTDB2+](https://apps.apple.com/us/app/id6466410976)
- BTDB2 cosmetics: seasonal emotes and cosmetics (Battle/"Bling" Seasons), clan base decorations. — [Steam News 1.6](https://store.steampowered.com/news/app/1276390/view/3302851370493478313); [Clans (BTDB2)](https://bloons.fandom.com/wiki/Clans_(BTDB2))

### Inferences
- Lesson for SWARMFALL: anything bought that changes the match (powers, boosts, stake size) turns into the community's main complaint. Keep paid items cosmetic. Unlocks may differ, but competitive play should be on even terms.
- Network stability is the top complaint about BTDB2. A deterministic lockstep or server-authoritative design with reconnect matters more than features.

### Gaps
- Exact release dates: BTDB1 Flash 2012 / mobile 2013 and BTDB2 May 2021 are [UNVERIFIED]. The search only confirmed "2021" for BTDB2.
- No official Ninja Kiwi statement on removing powers/medallion betting was found.

## 5. Spectating, replays, emotes, anti-toxicity

### Takeaway
There is evidence of a "Spectate Mode" that showed replays of yourself and top players, but it is titled for BTD Battles (1) Update 4.4. Nothing confirmed live spectating or replays in BTDB2. Emotes are the only communication channel. Nothing found on mute, report or chat filters, and players report using emotes to taunt.

### Cited Findings
- YouTube: "Bloons TD Battles NEW Update: Spectate Mode! (BTD Battles Update 4.4)": watch "all the replays of yourself and the best players around". — [YouTube](https://www.youtube.com/watch?v=pM-Ae-f1_U8) (BTDB1; BTDB2 support [UNVERIFIED])
- A community guide says spamming the laugh emote pushes opponents to surrender and calls its cooldown "notoriously fast" (anecdotal). — [Steam guide: How to win EVERY BTDB2 game](https://steamcommunity.com/sharedfiles/filedetails/?id=2670705784)
- Forcing an opponent to surrender by abusing Ninja Kiwi servers counts as cheating. — [Cheating (fandom)](https://bloons.fandom.com/wiki/Cheating); [Hacking (fandom)](https://bloons.fandom.com/wiki/Hacking)
- Clans have clan chat (inside the clan only). — [Clans (BTDB2)](https://bloons.fandom.com/wiki/Clans_(BTDB2))

### Inferences
- Emotes-only, no free text with strangers, is the main anti-toxicity tool. Taunt emotes on short cooldowns still get used for harassment, so a SWARMFALL design should add per-match mute, longer cooldowns for taunts, or an "emotes off" setting.

### Gaps
- BTDB2 mute or report options, live spectating and replay support were not confirmed.

## 6. Ninja Kiwi IP vs generic PvP-TD convention (avoid copying)

### Takeaway
The structure (mirrored boards, sends that raise passive income, round-gated send modifiers, lives + final-round tiebreak, hero + 3 tower loadout, reroll, trophy leagues) is genre convention or plain game rules that can be reused. The names and specific presentation are Ninja Kiwi IP and should be renamed.

### Cited Findings
- Ninja Kiwi-specific terms seen in sources: "Bloons", the bloon tiers (Red/Blue/Green/…/Ceramic/Lead/Zebra, MOAB/BFB/ZOMG), "Regrow", "Fortified", "Bloon Boost", "Monkey Money", "Medallions", "Hall of Masters", "Bananza", "Jump Start", "Bloon Lab", monkey tower names, hero names (Quincy, Gwendolin, Ezili, Etienne), arena names (Yellow Stadium, ZOMG Superdome, BFB Colosseum). — sources as cited above ([BTDB2, Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_Battles_2); [Arena (Battles 2)](https://www.bloonswiki.com/Arena_(Battles_2)); [Pocket Gamer loadouts](https://www.pocketgamer.com/bloons-td-battles-2/best-loadout-and-strategy/))
- "Eco" is the community/wiki word for income in BTDB2 (wiki page "Eco (BTDB2)"). — [Eco (BTDB2)](https://bloons.fandom.com/wiki/Eco_(BTDB2))

### Inferences
- "Eco" is a common gaming abbreviation for economy, not a protected mark [UNVERIFIED legal view]. An original name (e.g. a "hive yield"/"signal" income) would still help SWARMFALL's own identity.
- "Camo" (stealth) and "regrow" (regeneration) are generic TD ideas. Rename them in-world (cloaked / regenerating carapace / armoured) and use your own multipliers and unlock timings rather than ×1.6/×1.75/×2 at rounds 8/12/18.
- Generic and safe to use: the 6 s income tick, 150 lives as a number, side-by-side boards, a send queue, a draft-style hero reveal and a map reroll. The particular combination plus bloon names and art is what reads as "Bloons".

### Gaps
- No legal source was consulted on game-mechanic or IP boundaries.
