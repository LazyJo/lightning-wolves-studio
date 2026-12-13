# Bloons TD Battles / Battles 2 (Ninja Kiwi): technology, business model, reception, and netcode options for an online 1v1 browser tower defense

Research date: 2026-12-13. **Method note:** in this session, direct page fetches were blocked for supabase.com, bloonswiki.com (and earlier sessions found Wikipedia, Steam and the fandom wiki blocked too). So every finding below comes from **search-engine excerpts** of the cited pages, not from reading the full page. The numbers are quoted as the excerpts gave them. Anything important (especially Supabase limits and prices) should be re-checked on the live page before budgeting. URLs are the pages the excerpts came from.

---

## 1. How Ninja Kiwi built and runs online Battles (BTDB1 and BTDB2)

### Takeaway
BTDB1 started as a 2012 Flash game. It was then remade for iOS/Android/PC by Ninja Kiwi Europe, and the Steam version is free to play. BTDB2 came out on **30 Nov 2021** (not May 2021: May 2021 was only a pre-launch Q&A) on Steam (Windows/macOS) and mobile, aiming for a simultaneous launch. A fan wiki says it runs on **Ninja Kiwi's own engine, not Unity**, and uses **server-based networking** for PvP. Ninja Kiwi has published nothing on whether it is deterministic lockstep or state replication. Cheating was a running theme in BTDB1, which had a "hacker pool" that matched flagged players with each other.

### Cited Findings
- **BTDB1 origin:** the series timeline lists Bloons TD Battles under 2012. The mobile/PC Bloons TD Battles is described as "a remake of the Flash version, developed by Ninja Kiwi Europe for iOS and Android" — [Blooncyclopedia: Bloons TD Battles (multiplatform)](https://www.bloonswiki.com/Bloons_TD_Battles_(multiplatform)); [Wikipedia: Bloons TD (via search excerpt)](https://wikipedia.com/wiki/Bloons_TD)
- **BTDB1 on Steam** (app 444640) is listed as **Free To Play** and "contains in-game items that can be purchased with real money". It has "Battle Arenas where you put your medallions on the line in a high stakes Assault game. The winner takes all." — [Steam: Bloons TD Battles](https://store.steampowered.com/app/444640/Bloons_TD_Battles)
- **No primary source found for a 2016 Steam release date.** The search excerpts confirmed the Steam page exists but showed no date — [SteamDB 444640](https://steamdb.info/app/444640/graphs)
- **BTDB2 release:** Steam and Metacritic list **Initial Release Date: Nov 30, 2021**. In a **12 May 2021** Q&A Ninja Kiwi said there was "no set release date at the moment" and "the aim will be to launch Steam and mobile at the same time" (the Q&A is recorded on a fan wiki timeline). — [Steam: Bloons TD Battles 2](https://store.steampowered.com/app/1276390/Bloons_TD_Battles_2); [Metacritic details](https://www.metacritic.com/game/bloons-td-battles-2/details/); [SteamDB 1276390](https://steamdb.info/app/1276390)
  - *Conflict:* one aggregator excerpt gives Nov 30, 2022 as a "latest release" date. Treat Nov 30, 2021 as the launch. — [Blooncyclopedia update history](https://www.bloonswiki.com/Update_history:Bloons_TD_Battles_2)
- **Platforms:** Windows + macOS on Steam, plus iOS and Android. **Bloons TD Battles 2+** is a separate Apple Arcade version with "no ads. No in-app purchases." — [App Store: BTDB2](https://apps.apple.com/app/id1540061397); [App Store: BTDB2+ (Apple Arcade)](https://apps.apple.com/us/app/id6466410976)
- **Engine:** the fan wiki says BTDB2 "was remade entirely in Ninja Kiwi's native engine, as opposed to Unity for Bloons TD 6". **This contradicts the brief's assumption that BTDB2 is Unity.** It is unverified beyond the fan wiki. — [Bloons Wiki (fandom): BTDB2](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2)
- **Networking model:** the same wiki says PvP "runs on a server-based networking system" and "most gameplay relies on the server to synchronize gameplay between clients". A Steam user contrasted it with BTD6 co-op, saying BTDB2 "uses an actual server framework which causes almost no lag and no delay" (that is opinion). — [Bloons Wiki (fandom): BTDB2](https://bloons.fandom.com/wiki/Bloons_TD_Battles_2); [Steam BTD6 discussion](https://steamcommunity.com/app/960090/discussions/0/599664623303966493/)
- **No official source found** on whether BTDB2 is deterministic/lockstep, server-simulated, or state-replicated. No source was found on region servers or cross-play specifics either.
- **Lag at BTDB2 launch:** in Feb 2022 players reported "server lag in almost every match", and at that time "the developers are yet to acknowledge the issue". Ninja Kiwi's Update 1.0.8 notes (posted on r/battles2 by a Ninja Kiwi account, Feb 2022) list "latency fixes in all games and fixes to prevent the private match issues". — [PiunikaWeb, 2022-02-05](https://piunikaweb.com/2022/02/05/bloons-td-battles-2-lag-stuck-on-battle-chest-page-issues-come-to-light); [r/battles2 Update 1.0.8 (mirror)](https://redlib.belloworld.it/r/battles2/comments/socciv/update_108_patch_notes/hw7t5r1/?context=3)
- **BTDB1 cheating history (player anecdotes, unverified):**
  - 2016 thread: players asked how others reached millions of medallions so fast. A reply said people buy medallions and play big-entry arena battles — [Steam BTDB thread](https://steamcommunity.com/app/444640/discussions/0/364040961444962733)
  - 2017 thread: a #1 prestige player was accused of "abusing medals with DC [disconnect] glitch" — [Steam BTDB thread](https://steamcommunity.com/app/444640/discussions/0/1500126447395126746)
  - 2021 thread: "the amount of cheaters/hacker in this game is insane", with pushback from players who rarely met one — [Steam BTDB thread](https://steamcommunity.com/app/444640/discussions/0/3112522919517361814)
  - A **"hacker pool"** matchmaking group for flagged players: one player said they were put there after using a mod in *practice* mode — [Steam BTDB thread](https://steamcommunity.com/app/444640/discussions/0/2788173147737252351)
  - "Unlimited medallions" hack/generator sites are widespread and look like spam or malware.
- **BTDB2 cheating (anecdotes):** a 2022 thread asked about an opponent who leaked many bloons without losing lives. A 2023 thread asked for better anti-cheat. — [Steam BTDB2 thread 2022](https://steamcommunity.com/app/1276390/discussions/0/3266808619807861204); [Steam BTDB2 thread 2023](https://steamcommunity.com/app/1276390/discussions/0/3816291905692985946)
- **No official Ninja Kiwi statement** on BTDB2 anti-cheat was found. The only "Ninja Kiwi anti-cheat" pages found were generic SEO content and are not usable as evidence (cyberpost.co).

### Inferences
- The "DC glitch" medal abuse and the "leaks but doesn't lose lives" reports suggest that, at least in BTDB1, **match results and lives were trusted from the client**, and the disconnect outcome could be gamed. Inference: two lessons for us. Never let a client report its own result or lives in ranked. Define what a disconnect means for scoring explicitly, so rage-quits and pulled cables can't dodge a loss.
- The "hacker pool" (put cheaters together instead of banning them) is a cheap, low-drama way for a small studio to handle detected cheaters.
- BTDB2's "server-based" model plus the launch lag complaints show the cost of server-relayed play: lag appears when the server path is slow. The 1.0.8 "latency fixes in all games" hint that a server layer sat in every match.

### Gaps
- Exact BTDB1 dates per platform (Flash 2012, iOS/Android, Steam) could not be confirmed from primary sources, because Wikipedia, Steam and the wikis were not fetchable.
- BTDB2's sync model (lockstep vs. server-simulated), tick rate, region servers and cross-play behaviour: no primary source found. The fan wiki's "native engine" claim is also unverified.
- Ninja Kiwi's official cheating/ban policy for either game: not found.

---

## 2. Monetisation, player counts and reception (praise and complaints)

### Takeaway
BTDB1 tied its premium currency (**medallions**, buyable with real money on mobile) to competitive **wager arenas**. That fed "pay to win" and cheating suspicions, though no review source explicitly confirms the pay-to-win label. BTDB2 is free to play: ads on mobile, VIP/Club subscriptions, season packs, **Hero Packs**, cosmetics, and 4-week ranked seasons with a Hall of Masters leaderboard. Steam rates it **Very Positive**, but its population is small now: about **400–480 average concurrent players** in 2026, against a **~17.1k** launch peak. Mobile reviews are weaker. The main complaints are ads, grind, lag/freezes and matchmaking.

### Cited Findings
**BTDB1 monetisation**
- Medallions "can be bought with NK Coins" on Flash and "for real-world money" on mobile (fan wiki, via search excerpt). Battle Arenas put "your medallions on the line… winner takes all" — [Bloons Wiki (fandom), via search excerpt](https://bloons.fandom.com/wiki/File:Bronzemedal.png); [Steam: Bloons TD Battles](https://store.steampowered.com/app/444640/Bloons_TD_Battles)
- The BTDB1 Steam page has about **29,205 reviews across all languages**, with English reviews summarised as "Very Positive" (search excerpt) — [Steam: Bloons TD Battles](https://store.steampowered.com/app/444640)
- **"Banana bucks":** no source found for this name as a BTDB1 currency. The brief's term may be mistaken. Medallions (and, per memory only, energy) are the currencies the excerpts mention.

**BTDB2 monetisation**
- Free with in-app purchases. App Store IAP list: **VIP 30 Day Pass, Club Membership, Season Starter Pack, Pile O' Monkey Money, 100 Battle Points, Hero Pack** (prices vary by region) — [App Store: BTDB2](https://apps.apple.com/app/id1540061397)
- Customisation covers animations, emotes, bloon skins and more ("customise your loadout from hundreds of cosmetic items") — [Steam: BTDB2](https://store.steampowered.com/app/1276390/Bloons_TD_Battles_2)
- **Hero skins = "Hero Alts" with "subtle gameplay differences"** (unlike BTD6, where hero skins are purely cosmetic). Per the wiki, Hero Packs include an avatar, a banner and 40,000 Hero Points; they are bought in the main version and use Monkey Money in BTDB2+ — [Blooncyclopedia: Shop (Battles 2)](https://www.bloonswiki.com/Shop_(Battles_2))
- **Reward Boosts:** PC and BTDB2+ only; two free per day; buyable in packs on PC — [Blooncyclopedia: Shop (Battles 2)](https://www.bloonswiki.com/Shop_(Battles_2))
- **Seasons / ranked:** seasons last **4 weeks (28 days)**. A patch moved the "Bling Season" to every four weeks "to line up with ranked seasons", which made Hall of Masters medals and leaderboard resets twice as frequent. Each season has a **10-reward Season Rewards track** (cosmetics plus Hero Points / Bloon Bots), advanced by Season Quests and **Golden Bananas**. Since Season XIX, finishing the track gives an animated avatar/banner. End-of-season **medals** depend on the highest arena reached. **Hall of Masters** is a global leaderboard. Rank resets each season. — [Blooncyclopedia: Season](https://www.bloonswiki.com/Season); [Blooncyclopedia: Hall of Masters](https://www.bloonswiki.com/Hall_of_Masters); [Blooncyclopedia: Ranked](https://www.bloonswiki.com/Ranked); [SteamDB patch notes](https://steamdb.info/patchnotes/14390547)
  - *Conflict:* an older fandom page says seasons last 8 weeks (probably outdated) — [Bloons Wiki (fandom): Hall of Masters](https://bloons.fandom.com/wiki/Hall_of_Masters)
- **No evidence found of a classic paid "Battle Pass"** under that name. The pass-like products are the free Season Rewards track plus the VIP pass, Club and Season Starter Pack.
- **Live-ops is ongoing:** the BTDB2 update log runs at least to **v4.9 (1 Sep 2025)** — [Blooncyclopedia: Battles 2 updates](https://www.bloonswiki.com/Category:Battles_2_updates)

**Player counts**
- All-time peak on Steam: **~17,137 concurrent on 1 Dec 2021** (SteamDB). Other trackers give 17,082 and 16,814 — [SteamDB graphs](https://steamdb.info/app/1276390/graphs); [tracker.gg](https://tracker.gg/population/steam/1276390); [live-player-count](https://live-player-count.com/game/bloons-td-battles-2)
- Recent Steam averages: **Apr 2026 484, May 2026 461, Jun 2026 467**. A 30-day window around mid-2026 showed a 632 peak and 412 average — [Steambase](https://steambase.io/apps/1276390); [live-player-count](https://live-player-count.com/game/bloons-td-battles-2)
- Steam numbers exclude mobile (likely the bulk of players). No mobile player-count source was found.

**Reception**
- Steam: **"Very Positive" (24,614 English reviews; 34,017 across all languages)** per a search excerpt of the store page. Metacritic user score is 5.0 from only 8 ratings. An aggregator gives a 67% user score from about 9,998 reviews (mostly mobile) — [Steam: BTDB2](https://store.steampowered.com/app/1276390/Bloons_TD_Battles_2); [Metacritic user reviews](https://legacy.prod.metacritic.com/game/pc/bloons-td-battles-2/user-reviews); [GameBrain](https://gamebrain.co/game/bloons-td-battles-2)
- **Criticisms**, from an auto-generated aggregator summary, so moderate reliability: "frustration over lag, freezing screens, and issues with matchmaking, which often lead to unintended losses"; "heavy emphasis on grinding"; monetisation "drawn significant criticism… primarily due to the excessive and often unskippable ads" — [GameBrain](https://gamebrain.co/game/bloons-td-battles-2)
- A single user review says ranked rounds get harder higher up, while prizes stay "much the same" as a normal match — [justuseapp reviews](https://justuseapp.com/en/app/1540061397/bloons-td-battles-2/reviews)
- An App Store user said XP is useless except for "overpriced skins" (anecdote) — [App Store: BTDB2](https://apps.apple.com/app/id1540061397)
- **Praise:** a RAWG reviewer described a rocky release but strategy deep enough for "well over 1,500 hours" — [RAWG](https://rawg.io/games/bloons-td-battles-2)
- **Not found:** sourced evidence for the BTDB2-specific complaints the brief lists (smurfs, toxic emotes, stalling, disconnect handling, low match-finding). Generic searches only returned other games (Apex, StarCraft II, AoE), so they are not used here.

### Inferences
- The model that keeps BTDB2 alive is **free to play + cosmetics + seasons with a free reward track + subscriptions**. Its reputation problems come from **ads** and **grind**, plus Hero Alts with small gameplay differences, which blur "cosmetic only". Inference: for our game, keep anything purchasable strictly cosmetic in PvP, and never use paid currency as a ranked wager (that is the BTDB1 medallion-arena pattern that bred pay-to-win and cheat suspicion).
- Even a well-known IP sustains only a few hundred concurrent Steam players four years after launch. Inference: a new browser TD's real-time 1v1 queue will often be **empty at launch**. Plan around that (see sections 5–6).

### Gaps
- Verbatim Steam review themes (Steam was not fetchable). Reddit r/battles2 threads on smurfs, emotes, stalling and disconnects were not found via search.
- Current BTDB2 IAP prices and the exact VIP/Club perks.
- BTDB1 "energy" mechanics and medallion prices, which were not confirmed in this session.

---

## 3. Netcode for PvP tower defense: lockstep, determinism, latency hiding, reconnects, anti-cheat

### Takeaway
The proven pattern for RTS/TD is **deterministic lockstep**: send only inputs (place, upgrade, sell, send), stamp each with a future simulation tick (input delay), seed the RNG from the match, and exchange state **checksums** to catch desyncs. In JS, plain IEEE-754 arithmetic (+ − × ÷ sqrt) is identical across engines, but **Math.sin/cos/pow/exp/log etc. are not guaranteed identical across browsers**. Use integer or fixed-point math or our own trig tables in the simulation. Anti-cheat for a client-simulated game: **re-simulate the uploaded input log on a trusted server**, and never accept client-reported results.

### Cited Findings
- **Lockstep sends inputs, not state.** Bandwidth scales with input size, not simulation size. A lockstep sim "can't simulate frame n without input n", so it pauses or waits for late input. Most physics sims are not deterministic, and floating-point differences across compilers, operating systems and instruction sets make determinism hard. — [Gaffer On Games: Deterministic Lockstep](https://gafferongames.com/post/deterministic_lockstep/)
- **Floating point:** deterministic "as long as you stick to a single compiler, and a single CPU instruction set"; expecting the same results across compilers or architectures is "incredibly naive"; fixed point is the usual workaround. — [Gaffer On Games: Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism); [Unity discussion](https://discussions.unity.com/t/floating-point-determinism-in-unity-intel-vs-amd/813566); GDC 2024 talk slides on cross-platform determinism: [Pollard & Bradley, GDC 2024 (PDF)](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Pollard_Bradley_CrossPlatformDeterminism+2024-03-26+09.34.19.pdf)
- **Age of Empires ("1500 Archers on a 28.8", GDC 2001):**
  - Syncing 1500 units' positions would cost about 175 kB/s, so AoE synced commands and every client simulated the result.
  - Target: a Pentium 90 with a 28.8 modem at 15 sim fps.
  - The communication turn length "would quickly rise to handle Internet latency changes, and slowly settle back down". Each turn the host analysed "done" messages to set a target frame rate and a latency adjustment.
  - A related paper notes that strategy games tolerate latency of up to about 500 ms without noticeable impact.
  - Sources: [Game Developer: 1500 Archers](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond); [paper PDF (WPI mirror)](https://web.cs.wpi.edu/%7Eclaypool/courses/4513-B03/papers/games/aoe.pdf); [Deterministic lockstep paper (PDF)](https://hdms.bsz-bw.de/files/7107/DeterministicLockstepInNetworkedGamesPaper.pdf)
- RTS games often run lockstep with **no prediction plus artificial input delay** to stay in sync — [Bevy discussion #8675](https://github.com/bevyengine/bevy/discussions/8675)
- **JS Math is not bit-identical across engines:**
  - ECMAScript only requires approximations for sin, cos, tan, asin, acos, atan, atan2, sinh/cosh/tanh, exp, expm1, log*, cbrt, hypot and pow/`**` — [MDN Math](https://developer.mozilla.org/en-US/docs/JavaScript/Reference/Global_Objects/Math); [esdiscuss](https://esdiscuss.org/topic/es6-accuracy-of-special-functions)
  - Real divergences: a WebKit sin value differs from libc in the last digits; Math.pow(10,208)==1e208 was false in Firefox and true in Chrome (since fixed in Firefox 104); Math.tanh changed between Node versions — [WebKit bug 62629](https://bugs.webkit.org/show_bug.cgi?id=62629); [Mozilla bug 1775254](https://bugzilla.mozilla.org/show_bug.cgi?id=1775254); [macwright: Math keeps changing](https://macwright.com/2020/02/14/math-keeps-changing)
  - The Bounce JS physics engine found Math.sqrt hashing identically in Node and Chrome while Math.sin/cos diverged. Its fix was a deterministic opt-in path — [Codeberg perplexdotgg/bounce #8](https://codeberg.org/perplexdotgg/bounce/issues/8)
  - Software polyfills ("trigfills") are used for cross-browser determinism — [trigfills](https://awesome.ecosyste.ms/projects/github.com%2Fstrainer%2Ftrigfills)
- **Replay re-simulation anti-cheat:**
  - Photon Quantum (a deterministic engine) can re-run a match from the input history plus config/assets outside the client "to recheck the result", or run the simulation on a custom server — [Photon Quantum 2: cheat protection](https://doc.photonengine.com/quantum/v2/manual/cheat-protection)
  - A patent describes uploading all inputs at session end and re-simulating on the server to flag cheaters — [US 9675874 (PDF)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9675874)
  - The Accountable Virtual Machines research detected real Counter-Strike cheats by replaying logs — [AVM, OSDI 2010 (PDF)](https://www.cs.princeton.edu/courses/archive/fall10/cos597B/papers/avm-osdi10.pdf)
  - **Caveat:** when every client runs the full simulation, hidden information (fog of war, secret hands) is exposed — [Photon Quantum 2](https://doc.photonengine.com/quantum/v2/manual/cheat-protection)
- **Server authority** (the server simulates; clients send inputs only) removes whole classes of exploit by design. Client-side anti-cheat is a separate job — [AccelByte](https://accelbyte.io/blog/server-authoritative-logic-to-prevent-cheating)
- In general, a TD is deterministic when RNG is seeded, and lockstep suits 2-player matches (general article, not BTD-specific) — [Game-Ace: Engineering tower defense games](https://game-ace.com/blog/engineering-of-tower-defense-games/)

### Inferences (recommendations for our three.js TD)
- **A BTD-Battles-style match is loosely coupled.** Each player defends their own track, and the boards interact only through sends and eco. So the sim can absorb **200–500 ms** of network latency with a fixed **input delay** (e.g. an action placed at tick T executes at T+6 at 20 Hz = 300 ms), with no rollback needed. Placing a tower 300 ms later on your own board is barely noticeable if the UI shows a "ghost" tower immediately.
- **Sim design:**
  - Fixed tick (e.g. 20 Hz), separate from three.js render frames (interpolate visuals).
  - All sim state in integers or fixed point (e.g. positions in 1/1000 px, angles as integer indices into a precomputed sin/cos table built *once from literal constants*, not from Math.sin at runtime).
  - A seeded PRNG (e.g. mulberry32/xorshift) per match.
  - Iteration order of entities must be stable (arrays, not Set/Map iteration from unordered sources).
  - Never use Date.now() or performance.now() inside the sim.
- **Desync detection:** every N ticks (e.g. every 2 s) each client broadcasts a 32-bit hash of sim state for tick T. On mismatch, log both input logs to the DB for debugging, and resolve the match with the server's replay as the referee.
- **Both clients simulate both boards** from both input streams. That gives an instant opponent view and makes a cheating client's divergence detectable. Hidden information is a non-issue in a BTD-like game, because both boards are visible anyway.
- **Anti-cheat for ranked:**
  - At match end, both clients upload the full input log (small: tens of inputs per minute).
  - A Supabase Edge Function (or a Vercel function if it fits in 60 s) re-simulates headless with the *same TS sim module*, then writes the result and rating change.
  - Validate inputs for legality (affordability, placement validity, cooldowns) and rate-limit them (e.g. ≤ 10 actions/s).
  - Unranked or casual matches can skip validation.
  - Keep a "hacker pool" option for flagged accounts.
- **Disconnects/reconnects:**
  - Keep the authoritative input log in an ordered store: the DB, or a sequence-numbered broadcast with a DB backup.
  - A reconnecting client re-joins, fetches the input log, and fast-forwards the deterministic sim from tick 0 (cheap for a TD).
  - Define a grace window (e.g. 30–60 s). After that, the absent player auto-forfeits; during it, their towers keep defending, since the sim continues with no new inputs. This avoids the BTDB1 "DC glitch" style abuse.

### Gaps
- No public source on BTDB2's own tick rate or input-delay values.
- Current (2026) cross-browser Math divergence status was not re-verified. Most bug reports are from 2011–2022, so assume divergence until proven otherwise.

---

## 4. Browser transport options: Supabase Realtime vs WebSockets, WebRTC, Colyseus/Nakama/PartyKit/Durable Objects; what works with Vercel

### Takeaway
**Supabase Realtime Broadcast is a viable relay for a lockstep 1v1**: it is already in the stack, measured median latency is in the single to tens of ms server-side, and a 1v1 TD sends few messages. The tight constraints are the **project-wide per-second message caps (Free 100/s, Pro 500/s)** and **concurrent connections (200 / 500)**. Vercel added WebSockets (public beta, June 2026), but connections **close at the function's max duration**, and this project's is 60 s. So Vercel is not a match host. Dedicated options (Cloudflare Durable Objects, Colyseus, Nakama) give more control at extra cost or complexity. WebRTC P2P needs TURN for roughly 20% of sessions, and more on mobile carrier NAT.

### Cited Findings
**Supabase Realtime** (official docs; numbers from search excerpts, not fetched)

| Limit | Free | Pro | Pro (no spend cap) / Team |
|---|---|---|---|
| Messages per second (project-wide; over the limit the connection is disconnected, then auto-reconnects) | 100 | 500 | 2,500 |
| Presence messages per second | 20 | 50 | 1,000 |
| Concurrent connections | 200 | 500 | 10,000 |
| Included messages per month | 2 M | 5 M | 5 M (Team) |

- Overage is **$2.50 per 1 M messages**, and Pro peak-connection overage is **$10 per 1,000 peak connections**.
- **Broadcast billing counts the send plus one per receiving subscriber** (4 listeners = 5 billable messages).
- A "Max events per second" setting can be lowered. If set too low, channels close with "Too many messages per second".
- Broadcast payload limit: 256 KB (Free) / 3,000 KB (Pro+) per a mirror of the quotas page. *Conflict:* an unofficial older mirror says 1 MB payload and 1,000 msg/s. Use the official page.
- Sources: [Supabase Realtime Limits](https://supabase.com/docs/guides/realtime/limits); [Realtime Quotas](https://supabase.com/docs/guides/realtime/quotas); [Manage Realtime Messages usage](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages); [Realtime Pricing](https://supabase.com/docs/guides/realtime/pricing); [Manage Peak Connections](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-peak-connections); [Realtime settings](https://supabase.com/docs/guides/realtime/settings.md); [Project suspended for exceeding quotas](https://supabase.com/docs/guides/troubleshooting/realtime-project-suspended-for-exceeding-quotas)

**Supabase Realtime benchmarks** (vendor-run k6 on AWS)
- Broadcast over WebSockets: **median 6 ms, p95 28 ms, p99 213 ms** at 32k users / 224k msg/s (the figure came via a third-party mirror of the benchmarks page).
- Database-triggered broadcast: median 46 ms / p95 132 ms.
- An independent end-to-end test measured 58–125 ms median for trigger-based broadcast.
- These are server-side relay numbers and exclude players' last-mile latency.
- Sources: [Supabase benchmarks](https://supabase.com/docs/guides/realtime/benchmarks); [axonbuild mirror](https://axonbuild.com/blog/supabase-realtime-slow/); [DEV: Neon vs Supabase realtime](https://dev.to/kubeden/neon-realtime-vs-supabase-realtime-410g)

**Vercel**
- Vercel added native WebSocket support on Functions as a **public beta in June 2026** (Fluid Compute, all plans). Connections **close when the function hits its max duration**. A tester saw a disconnect at about 5 min 10 s with no clean close. Next.js needs an experimental `experimental_upgradeWebSocket()` helper. Vercel and Ably still point long-lived or fan-out realtime to external providers. — [Vercel changelog: WebSocket public beta](https://vercel.com/changelog/websocket-support-is-now-in-public-beta); [Vercel KB: WebSockets on Functions](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections); [Ably: WebSockets on Vercel](https://ably.com/vercel/websockets-on-vercel); [Classmethod test](https://dev.classmethod.jp/en/articles/vercel-functions-websocket-public-beta-verification/)

**Cloudflare Durable Objects** (one stateful object per match room)
- WebSocket **Hibernation API**: sockets stay connected, and billable duration does not accrue while hibernated. `accept()` instead bills for the whole connection. The constructor re-runs on wake, and per-socket state is kept with `serializeAttachment`.
- Prices: $0.15 per M requests; $12.50 per M GB-s; free allowance 100k requests and 13k GB-s per day.
- A secondary estimate puts 1,000 sockets over 20 rooms at about $5/month with hibernation, vs about $83 with `accept()`.
- *Conflict / unverified:* one excerpt says DOs need the Workers Paid plan ($5/mo minimum). My recollection is that SQLite-backed DOs became available on the free plan in 2025, but this was **not verified this session**.
- Sources: [CF DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing); [CF DO WebSockets](https://developers.cloudflare.com/durable-objects/learning/websockets); [CF DO product page](https://www.cloudflare.com/developer-platform/products/durable-objects/); [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/); [LeanOps estimate](https://leanopstech.com/blog/cloudflare-durable-objects-pricing/)

**Colyseus, Nakama, PartyKit**
- Colyseus is open source (free to self-host). Colyseus Cloud hosting starts at **$15/mo** with "no CCU limits", and there is reportedly no free hosted tier. Its docs cover client prediction with server reconciliation. — [Colyseus pricing](https://colyseus.io/pricing); [tech-insider Colyseus Cloud guide](https://tech-insider.org/colyseus-cloud-setup-2026/); [Colyseus netcode docs](https://docs.colyseus.io/netcode)
- Nakama is free to self-host. Heroic Cloud is reported "from ~$600/mo" by one comparison, but another says it has a free tier. The sources conflict; check Heroic's site. — [tech-insider: SpacetimeDB vs PlayFab vs Nakama 2026](https://tech-insider.org/spacetimedb-vs-playfab-vs-nakama-2026/); [Supercraft cost calculator](https://crux.supercraft.host/cost-calculator/)
- PartyKit: no authoritative 2026 pricing or status found. A directory calls it freemium (weak evidence). It is built on Cloudflare Durable Objects (from memory; not verified this session). — [Toolradar](https://toolradar.com/compare/nakama-vs-partykit)

**WebRTC**
- About **20–25% of WebRTC sessions go through TURN** (vendor and anecdotal figures, no game-specific data). Mobile carrier-grade NAT often behaves like symmetric NAT and blocks direct UDP. Measure it with ICE candidate stats. — [discuss-webrtc thread](https://groups.google.com/g/discuss-webrtc/c/5d_EJwM6iJM); [fippo: 20% of calls fail?](https://medium.com/@fippo/67b185e49765); [sover annex on P2P rates](https://sover-docs.pages.dev/annex-webrtc-p2p-direct-connection-rates-mobile-home-nat); [RFC 8656 TURN](https://www.rfc-editor.org/rfc/rfc8656)
- Riot moved 2XKO from P2P to client-server, partly so players' IP addresses are never exposed to each other — [Riot: How 2XKO handles online play](https://2xko.riotgames.com/en-us/news/dev/how-2xko-handles-online-play/)

### Inferences (recommended architecture, given the brief's stack)
- **Recommended v1 (inference):** **Supabase Realtime Broadcast as the relay, Postgres as the record, an Edge Function as the referee.**
  1. Matchmaking, via Supabase or a Vercel function (short request/response, fits 60 s): insert into `pvp_queue`. An RPC pairs players and creates a `pvp_matches` row with a `seed`, `start_tick_at`, and a private channel name `match:<uuid>`. Use private channels with RLS authorisation so only the two players can join.
  2. In the match, each client broadcasts only **actions** (`{tick, seq, type, args}`), plus a **heartbeat/ack with a state hash every ~1–2 s**. Turn on `ack`/self-broadcast as needed. Each action carries a monotonically increasing `seq` so gaps can be detected and re-requested.
  3. Durability for reconnects: also append actions to a `pvp_inputs` table, either via a batched RPC every few seconds or at round ends. A reconnecting client reads the log and fast-forwards.
  4. At the end, both clients submit the log. The **Edge Function re-simulates** the match (same TS sim, imported in Deno) and writes the result plus Glicko update.
- **Message budget, worked example (inference, using the limits above):**
  - An event-driven 1v1 sends about 1 heartbeat/s plus ~0.5 actions/s per player, so ~1.5 sends/s × 2 players.
  - Each send is billed ×2 (sender + 1 receiver) ≈ **6 billable msgs/s per match**.
  - A 10-minute match ≈ 3,600 messages. 2 M/month (Free) ≈ 550 matches; 5 M (Pro) ≈ 1,400 matches. Overage ≈ **$0.009 per match**.
  - Project-wide rate cap: **~16 simultaneous matches on Free (100/s), ~80 on Pro (500/s)**. That is fine at launch scale.
  - **Avoid** fixed 10–20 Hz "turn done" packets. They multiply message use by 10× or more and would hit the Free cap at about 5 concurrent matches.
  - It is unclear whether the per-second cap counts fan-out receivers or only sends. Verify on the limits page.
  - These caps are **shared with the rest of the project**, e.g. any JAVEDA chat or other Realtime use, as are the 200/500 connection limits.
- **Why not Vercel for matches:** the project's `maxDuration` is 60 s, so a Vercel WebSocket would drop mid-match. Use Vercel only for matchmaking and HTTP endpoints.
- **Upgrade path, if numbers grow or server-side simulation is wanted:** a **Cloudflare Durable Object per match** (hibernating WebSockets, cheap; can run the sim server-side as true authority), or **Colyseus on a $15/mo instance**. Supabase stays the DB/auth (verify the Supabase JWT in the DO/Colyseus).
- **WebRTC P2P is not recommended** for v1. It needs signalling (Supabase could do it) plus paid TURN for the ~20%+ of mobile sessions that can't connect directly, exposes IPs, and the lower latency isn't needed for a TD that tolerates 300 ms.

### Gaps
- No channel-joins-per-second limit was found, and the excerpts did not settle whether the msg/s cap counts fan-out.
- The Supabase pages could not be fetched directly (DNS blocked), so all figures need a live re-check.
- PartyKit's 2026 pricing and status, and the Cloudflare DO free-plan availability, are unverified.

---

## 5. Matchmaking and ranking for a small population (Elo/Glicko, bots/ghosts, invite codes)

### Takeaway
**Glicko-2's rating deviation (RD)** suits a small player base better than Elo. It marks ratings as provisional (new players start at RD ≈ 350), and matchmaking can widen its search for uncertain players. Its volatility term needs a fairly high game density to help, so **plain Glicko (or Glicko-2 with simple parameters) is enough**. With few concurrent players, a real-time queue must widen fast and fall back to bots or ghosts. Friend invite codes are essential.

### Cited Findings
- RD is one standard deviation of rating accuracy. An unrated player starts at an RD of about 350, which shrinks as games are played, and matchmaking can use RD to compensate for uncertain players. Glicko-2 adds volatility. — [Wikipedia: Glicko rating system](https://en.wikipedia.org/wiki/Glicko_rating_system); [fooskill docs: rating system](https://fooskill.readthedocs.io/en/latest/overview/rating_system.html)
- Glicko-2 works best with about **15–20 games per player per rating period**. With much less, "you won't see any of the benefits Glicko-2 has over Glicko". Glicko-2 is statistically preferable to Elo when games are few, and the two converge with many games. — [fooskill docs](https://fooskill.readthedocs.io/en/latest/overview/rating_system.html)
- Guild Wars 2 PvP matchmaking uses a Glicko-based rating — [GW2 wiki: Matchmaking](https://wiki.guildwars2.com/wiki/Matchmaking)
- Lichess's ratings use a Glicko-2 variant (implementation details differ) — [Lichess blog](https://lichess.org/@/Toadofsky/blog/lichess-ratings-are-not-glicko-2/x1bpwn38)
- A public Lua Glicko-2 implementation exists for Roblox skill-based matchmaking — [Roblox DevForum](https://devforum.roblox.com/t/a-lua-implementation-of-the-glicko-2-rating-algorithm-for-skill-based-matchmaking/1442673)
- Kingdom Clash (Azur Games) documents async matchmaking work on "balancing competitive fairness" and "fighting exploits" — [Azur Games blog](https://azurgames.com/blog/the-nuances-of-matchmaking-in-kingdom-clash-finding-balance-and-fighting-exploits)
- BTDB2 itself uses arenas/leagues with trophies, seasonal resets and a Hall of Masters top league (see section 2) — [Blooncyclopedia: Ranked](https://www.bloonswiki.com/Ranked)

### Inferences
- **Suggested matchmaking (inference):**
  - Postgres `pvp_queue` with `rating`, `rd`, `region_hint`, `queued_at`.
  - A pairing RPC widens the acceptable rating gap over time (e.g. ±100 at 0 s, ±300 at 10 s, anyone at 20 s).
  - After about 20–30 s with no human, offer a **ghost match** (a recorded real player's input log replayed against you; see section 6) or a bot, clearly labelled. Ghost or bot results count for at most a small rating change.
  - **Invite codes:** a 6-character code creates a private match row; the friend joins via `?pvp=CODE` (fits the site's link-driven patterns).
  - Unranked casual first. Turn on ranked only once concurrency supports it.
- Show a **visible rank tier** (arena names like BTDB2's) rather than raw rating, and hide or soften rating while RD is high.
- Glicko update runs in the same Edge Function that validates the replay, so a rating changes only after the result is verified.

### Gaps
- No empirical data was found comparing matchmaking quality across rating systems in small populations.

---

## 6. Async PvP alternatives (ghosts, recorded opponents) vs real-time, for a small game at launch

### Takeaway
Async "ghost" PvP (racing or fighting a recording of a real player's run) removes the empty-queue problem and suits mobile. Real Racing 3 and Clash of Clans/Boom Beach show it works commercially. It loses some of the tension of live 1v1, and many async games failed on matchmaking, session design and monetisation. For a deterministic TD, a ghost is just a **stored input log replayed by the same sim**, so supporting both modes costs little extra.

### Cited Findings
- Async PvP: players fight "ghost" versions of each other based on recorded data, which is ideal for mobile where real-time play is less practical. In Real Racing 3 you race another player's recording, and the ghost "magically re-adjusts" after being bumped. — [Mobile Free to Play: Multiplayer on Mobile, 3 approaches](https://mobilefreetoplay.com/?p=735)
- Async lets players play at their own pace "without worrying about looking for games in the lobby or rage-quitters" — [Game Developer: What I've learned about designing multiplayer games](https://www.gamedeveloper.com/design/what-i-ve-learned-about-designing-multiplayer-games-so-far)
- Clash of Clans and Boom Beach show async, asymmetric play works for mid-core F2P — [Game Developer: Analysis: Asynchronicity in game design](https://www.gamedeveloper.com/game-platforms/analysis-asynchronicity-in-game-design)
- Risks:
  - "Most games that go for this style of asynchronous have failed on the mobile marketplace, mostly due to matchmaking, session design and monetization limitations" — [Mobile Free to Play](https://mobilefreetoplay.com/?p=735)
  - AI-controlled battles and asynchrony "eat away" at skill depth and longevity — [Game Developer: Heroes Charge combat](https://www.gamedeveloper.com/design/why-heroes-charge-s-combat-system-is-so-engaging)
  - Dominant builds cycle through the meta — [Game Developer: design journal](https://www.gamedeveloper.com/design/design-journal-part-4)
- Clash Royale was positioned as a real-time PvP bet on mobile — [PocketGamer.biz Mobile Mavens: Clash Royale real-time PvP](https://www.pocketgamer.biz/mobile-mavens/63067/mobile-mavens-clash-royale-real-time-pvp/)
- **Clash Royale's actual netcode:** no Supercell source was found. The only result was a 2017 community server re-implementation, which is not official — [retroroyale/ClashRoyale](https://github.com/retroroyale/ClashRoyale)
- Defense Derby (a Krafton PvP TD) was reviewed as fun but complex — [91mobiles review](https://www.91mobiles.com/hub/defense-derby-review-a-fun-but-complex-pvp-tower-defence-game-for-mobile/amp/)
- **No sourced data was found on Rush Royale's** PvP/co-op netcode or ghost systems in other TDs.

### Inferences
- **Launch plan (inference):**
  - **(1) Ghost duels first.** Every completed run or match stores the input log, seed and version. A "challenge" pits you against a stored ghost of similar rating: the same deterministic sim runs both boards locally. Their recorded sends hit you on schedule; your sends hit their ghost board, which plays its recorded inputs (it won't react, like Real Racing 3's ghost). This works with zero concurrent players and costs no Realtime messages.
  - **(2) Live 1v1 via invite code**, for friends, streams and Discord nights.
  - **(3) Ranked live queue** only when concurrency justifies it, with ghost fallback after about 20 s.
  - **(4)** "Defend your record" leaderboards: a player's best ghost keeps fighting while they're offline, and they get a notification or email of the results (fits the existing Resend fan-mail setup).
- A ghost's sends don't adapt to your play. Inference: tune ghost-match scoring (e.g. compare survival rounds or score) rather than presenting it as a true live duel. Label it honestly ("vs ghost of X").
- **Version every ghost log with the sim version.** After a balance patch, old ghosts must either replay on the old sim (keep versioned sim modules) or be retired.

### Gaps
- No primary-source design write-ups for ghost systems specifically in tower defense (snapshotting, exploit prevention).
- Rush Royale's architecture was not found.
