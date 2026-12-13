# How Bloons TD 5 and Bloons TD 6 were made and run: development history, technology, business model, live ops

> Method note (2026-12-13): page fetching was blocked in this session (en.wikipedia.org and mobidictum.com would not resolve; they are outside the session's network allowlist). Every finding below comes from web-search results and their quoted snippets, not from reading full pages. Where sources disagreed, both are given. Fan wikis (bloons.fandom.com, bloonswiki.com) are community-edited: treat them as secondary.

## 1. Ninja Kiwi background: founders, size, locations, Bloons history from Flash

### Takeaway
The brothers Chris and Stephen Harris founded Ninja Kiwi in Auckland in 2006. It began as a part-time Flash studio run from a spare bedroom. Bloons (2007) and Bloons Tower Defense (August 2007) were free browser games. In 2012 the studio bought its Scottish mobile partner, Digital Goldfish (Dundee). Sweden's MTG bought Ninja Kiwi in 2021 for about US$141.8m upfront. By then it had about 70 staff and BTD6 had earned more than NZ$100m in its lifetime.

### Cited Findings
- **Founding:** Started in 2006 as "Kaiparasoft", run by brothers Chris and Stephen Harris. Wikipedia gives the founding date as 15 March 2006. — [Blooncyclopedia: Ninja Kiwi](https://www.bloonswiki.com/Ninja_Kiwi); [Wikipedia: Ninja Kiwi](https://en.wikipedia.org/wiki/Ninja_Kiwi)
- **Origin:** The brothers came from Kumeu, near Auckland. — [BusinessDesk: How Ninja Kiwi fought its way to the top](https://businessdesk.co.nz/article/technology/how-ninja-kiwi-fought-its-way-to-the-top)
- **Early setup:** They first made Flash games part-time, working from a spare bedroom (Stephen's, per TheGamer). — [SAS Zombie Assault wiki: Ninja Kiwi](https://saszombieassault.wiki.gg/wiki/Ninja_Kiwi); [TheGamer interview](https://www.thegamer.com/bloons-creator-interview-balloons-idea/)
- **Bloons (2007):** The original Bloons dart-throwing puzzle came out in March 2007; Wikipedia's Bloons article gives 27 March 2007. Wikipedia's Ninja Kiwi article says April 2007, so the sources conflict. — [Wikipedia: Bloons](https://en.wikipedia.org/wiki/Bloons); [Wikipedia: Ninja Kiwi](https://en.wikipedia.org/wiki/Ninja_Kiwi); [Flash Vault](https://flash-vault.com/article-126-bloons-original-balloon-popping-monkey)
- **Bloons Tower Defense (first BTD):** Free Flash release on 16 August 2007, about five months after Bloons. — [Flash Vault](https://flash-vault.com/article-126-bloons-original-balloon-popping-monkey); [Wikipedia: Bloons Tower Defense](https://en.wikipedia.org/wiki/Bloons_Tower_Defense)
- **Origin of the theme (TheGamer interview with a co-creator):** "The balloon popping was a suggestion from Stephen's wife… It was based on the fairground and carnival games with darts and balloons. I suggested the monkey element and the series was born." — [TheGamer](https://www.thegamer.com/bloons-creator-interview-balloons-idea/)
- **Mobile turning point (2008):** Scottish developer Digital Goldfish approached the studio about putting Bloons on iPhone. BusinessDesk's snippet instead mentions an unnamed company approaching around 2008, which conflicts with the other coverage. — [BusinessDesk](https://businessdesk.co.nz/article/technology/how-ninja-kiwi-fought-its-way-to-the-top); [Wikipedia: Bloons Tower Defense](https://en.wikipedia.org/wiki/Bloons_Tower_Defense)
- **Ninja Kiwi Europe:** Ninja Kiwi bought Digital Goldfish (Dundee, Scotland) in 2012 and renamed it Ninja Kiwi Europe. — [Wikipedia: Ninja Kiwi](https://en.wikipedia.org/wiki/Ninja_Kiwi)
- **Move from Flash to Unity:** Chris Harris said Digital Goldfish handled mobile while the Auckland team kept making Flash games. The Flash team later moved to Unity. — [search summary of Ninja Kiwi co-founder interview, via bloons.fandom.com/wiki/Ninja_Kiwi](https://bloons.fandom.com/wiki/Ninja_Kiwi)
- **First Unity games:** A Ninja Kiwi blog post from March 2022 says Fortress Destroyer Mobile was one of the studio's first Unity games, built before BTD6 used the engine. — [Bloons fandom: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Headcount at acquisition (2021):** Around 70 staff across the Auckland HQ and Dundee. All stayed on, including Scott Walker. — [BusinessDesk](https://businessdesk.co.nz/article/technology/how-ninja-kiwi-fought-its-way-to-the-top)
- **Later headcount:** A later BusinessDesk piece says about 100 people, roughly half in each country. Undated in the snippet; probably 2024. — [BusinessDesk: margins post-takeover](https://www.businessdesk.co.nz/technology/ninja-kiwis-margins-in-good-shape-post-takeover/7S4C63C46FOWROJ66C7EGY7YEI/)
- **Daily users (2021):** Chris Harris said the studio had 1.1m daily active users across its games, 860,000 of them on BTD6. — [BusinessDesk](https://businessdesk.co.nz/article/technology/how-ninja-kiwi-fought-its-way-to-the-top)
- **MTG acquisition:**
  - Announced 24 March 2021; the purchase of 100% of shares completed 1 June 2021. — [MTG press release](https://www.mtg.com/press-releases/mtg-acquires-leading-tower-defense-gaming-studio-and-publisher-ninja-kiwi-the-maker-of-bloons/); [MTG completion PDF](https://mb.cision.com/Main/56/3358845/1426275.pdf)
  - Price: about US$141.8m in cash and shares, plus up to SEK 406m (about US$47.2m) in earn-outs over 3 years; reported as SEK 1,217m / NZ$203m. — [Game Developer](https://www.gamedeveloper.com/game-platforms/mtg-acquires-i-bloons-i-dev-ninja-kiwi-for-141-8-million); [Stuff](https://www.stuff.co.nz/business/124657978/game-developer-ninja-kiwi-snapped-up-for-203m)
- **Finances:**
  - 2020: revenue US$39.2m, adjusted EBITDA US$19.2m (the deal valued it at 3.6x revenue and 7.2x EBITDA). Stuff reported "$56 million", likely in NZD. — [InvestGame](https://investgame.net/news/mtg-acquires-ninja-kiwi-and-completes-a-direct-share-issue/); [Stuff](https://www.stuff.co.nz/business/124657978/game-developer-ninja-kiwi-snapped-up-for-203m)
  - Year to 31 Dec 2023: revenue $89.5m and net profit $40.8m (currency not stated in the snippet; likely NZD). — [BusinessDesk](https://businessdesk.co.nz/article/technology/ninja-kiwis-margins-in-good-shape-post-takeover)
- **Leadership:**
  - The fan wiki says the Harris brothers stepped down as CEOs on 1 August 2023. No company statement was found. — [Bloons fandom: Ninja Kiwi](https://bloons.fandom.com/wiki/Ninja_Kiwi)
  - A studio profile lists Scott Walker as CEO, Chris Harris as co-founder/director and Stephen Harris as co-founder/Chief Creative Officer. — [jobvfx.com](https://jobvfx.com/studios/ninja-kiwi/)
  - Walker gave CEO interviews for the 20-year anniversary (2026). — [Mobidictum](https://mobidictum.com/bloons-ninja-kiwi-ceo-scott-walker-interview/); [GamesBeat](https://gamesbeat.com/ninja-kiwi-is-turning-bloons-into-an-animated-series/)
- **Studio culture:** Mobidictum says Ninja Kiwi grew "from its early Flash origins to becoming a globally recognized AA developer… without losing its small-team spirit," and has a reputation for keeping staff. — [Mobidictum](https://mobidictum.com/bloons-ninja-kiwi-ceo-scott-walker-interview/)
- **Animated series:** For the 20th anniversary, Ninja Kiwi is working with Digital Smiles on a 30-minute pilot for a Bloons animated series. — [GamesBeat](https://gamesbeat.com/ninja-kiwi-is-turning-bloons-into-an-animated-series/)
- **Level editor:** An early Bloons level editor let anyone on the small team build levels and led to "over a million player-made levels in the wild." — [Epic Games Store: Inside Bloons](https://store.epicgames.com/en-US/news/inside-bloons-the-multimillion-dollar-tower-defense-empire-built-on-monkeys)

### Inferences
- The series grew from free, ad- and sponsorship-era Flash games into a paid mobile game with IAP. The mobile skills came from buying a partner studio, not from building them in-house.
- A team of about 70–100 people running one of the top paid games shows that a small, long-tenured team can sustain years of live operations.

### Gaps
- I found no exact founding headcount or BTD5-era headcount.
- The details of the "close to a really bad decision" passage in the BusinessDesk article were not available.
- The CEO change date is from a fan wiki only.

---

## 2. Bloons TD 5: releases, technology, art, ports

### Takeaway
BTD5 began as a free Flash/ActionScript browser game (December 2011) with 2D vector-style sprites. Ninja Kiwi Europe (the former Digital Goldfish, Dundee) rebuilt it for mobile (iOS, November 2012) with better graphics and more content, and it reached Steam in November 2014.

### Cited Findings
- **Flash release:** Freemium Flash game released 13 December 2011. Blooncyclopedia gives 15 December 2011. — [Wikipedia: Bloons Tower Defense](https://en.wikipedia.org/wiki/Bloons_Tower_Defense); [Blooncyclopedia: Bloons TD 5](https://www.bloonswiki.com/Bloons_TD_5)
- **iOS release:** 15 November 2012, with "improved graphics and additional upgrades, tracks, towers, and bloon types." Developer credited as Ninja Kiwi Europe, publisher Ninja Kiwi. — [GameFAQs: BTD5 iOS release data](https://gamefaqs.gamespot.com/iphone/690573-bloons-td-5/data); [Wikipedia: Bloons Tower Defense](https://en.wikipedia.org/wiki/Bloons_Tower_Defense)
- **Steam release:** 19 November 2014. — [Wikipedia: Bloons Tower Defense](https://en.wikipedia.org/wiki/Bloons_Tower_Defense); [Blooncyclopedia: BTD5 (multiplatform)](https://www.bloonswiki.com/Bloons_TD_5_(multiplatform))
- **Who did the port:** The mobile/Steam version is a separate build ("BTD5 multiplatform") made by Ninja Kiwi Europe, not a wrapper around the Flash file. — [Blooncyclopedia: BTD5 (multiplatform)](https://www.bloonswiki.com/Bloons_TD_5_(multiplatform))
- **Digital Goldfish's earlier role:** It approached Ninja Kiwi about the original Bloons on iPhone (2008), before the 2012 buyout. — [Wikipedia: Bloons Tower Defense](https://en.wikipedia.org/wiki/Bloons_Tower_Defense)
- **Double Cash:** BTD5 had a "Premium Upgrade" called Double Cash. It is the only one carried into BTD6. — [Bloons fandom: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Graphics:** BTD6 was the first numbered BTD in 3D; earlier games were 2D. — [Bloons fandom: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6); [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/BloonsTowerDefense)

### Inferences
- The Flash version was built in Flash/ActionScript. That follows from it being a Flash game, but I found no source naming the ActionScript version or tools.
- The mobile port engine is not documented in what I found. It may have been an in-house C++/Marmalade-style engine, a common choice for 2012 UK mobile studios, but that is unverified.

### Gaps
- No source found for BTD5's mobile engine or tools.
- No source found for BTD5 sales or revenue.
- No source found for the exact BTD5 Flash monetisation: likely premium in-game items bought with Ninja Kiwi currency plus sponsorship and ads, unverified.

---

## 3. Bloons TD 6: release, engine, move to 3D, team, art pipeline

### Takeaway
BTD6 launched on 13 June 2018 (iOS and Android), built in Unity (C#). It was the series' move to 3D: 3D-modelled towers, obstacles and MOAB-class bloons, viewed from a fixed top-down camera, which later Bloons games share. Art lead Aimee Cairns gave a 2018 NZGDC talk on the 2D-to-3D switch. It topped the worldwide paid-app charts in launch week and later reached Steam (December 2018), Epic (2022), Xbox (2023), PlayStation (2024) and Switch (2026, per one store tracker).

### Cited Findings
- **Release date:**
  - Mobile launch on 13 June 2018 (iOS and Android). Some stores show 14 June. — [Wikipedia: Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
  - Steam 17 December 2018; SteamRaw says 18 December. — [Deku Deals](https://www.dekudeals.com/items/bloons-td-6); [SteamRaw](https://steamraw.com/app/960090/bloons-td-6)
  - macOS followed in 2020. — [SteamRaw](https://steamraw.com/app/960090/bloons-td-6)
- **Other platforms:**
  - Epic Games Store: Wikipedia says 19 June 2022 and the fan wiki says 19 July 2022. Ninja Kiwi's own post announcing it is dated 13 September 2022. — [Wikipedia](https://en.wikipedia.org/wiki/Bloons_TD_6); [Ninja Kiwi on X](https://x.com/ninjakiwigames/status/1569520215712579592?lang=en)
  - Xbox One on 6 September 2023 (also an MTG release, "Ninja Kiwi launches Bloons TD6 on Xbox"); PS4 on 31 July 2024; Nintendo Switch listed as 18 June 2026 ($29.99 MSRP on eShop). The Switch date is from a store tracker only. — [Deku Deals](https://www.dekudeals.com/items/bloons-td-6); [MTG/Cision PDF](https://mb.cision.com/Main/56/3835460/2296029.pdf)
  - BTD6+ on Apple Vision Pro launched "February 2". Vision Pro itself launched 2 February 2024, so this is very likely 2024 (inference). — [Nasdaq/MTG release](https://view.news.eu.nasdaq.com/view?id=bf7aa0052d19c2223acbf35d0e0a64590&lang=en)
- **Engine:** Made in Unity, written in C#. — [Wikipedia: Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6); [Bloons fandom](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Why Unity:** Chris Harris said the studio thought BTD6 "showcases the performance available through Unity pretty well." — [Bloons fandom: Ninja Kiwi](https://bloons.fandom.com/wiki/Ninja_Kiwi)
- **3D shift:** BTD6 uses 3D models for towers, some obstacles and MOABs. Bloons Adventure Time TD, Bloons TD Battles 2 and Bloons Blitz reuse the same 3D model style. — [Bloons fandom: BTD6](https://bloons.fandom.com/wiki/Bloons_TD_6); [mxdwn Games](https://games.mxdwn.com/news/bloons-tower-defense-developer-ninja-kiwi-unveils-brand-new-spin-off-title-bloons-blitz/)
- **Art pipeline talk:** "The Art of BTD6: You're Making it 3D!?" at NZGDC 2018 (New Zealand Game Developers Conference), by Aimee Cairns ("Tokenin"). She went from Ninja Kiwi concept artist to art lead and art direction. The session listing says the talk covers the challenges of the 2D-to-3D shift. Its content was not retrievable. — [NZGDC18 Sched](https://nzgdc18.sched.com/event/FXWy/the-art-of-btd6-youre-making-it-3d)
- **Design lead:** "Zach" is the BTD6 Design Co-Lead, interviewed in Ninja Kiwi Insider Session #3 (transcript not retrieved). — [YouTube: Ninja Kiwi Insider #3](https://www.youtube.com/watch?v=2dvdTgxdPB4)
- **Launch chart performance:**
  - Stuff (15 June 2018) reported BTD6 was "the world's most-bought paid app." — [Stuff](https://www.stuff.co.nz/entertainment/104765530/kiwidesigned-online-game-bloons-td6-tops-the-worldwide-paid-app-charts)
  - NZGDA's Stephen Knightly said it was the first time a New Zealand game had topped the Android, iPhone and iPad paid charts at the same time. — [Stuff](https://www.stuff.co.nz/entertainment/104765530/kiwidesigned-online-game-bloons-td6-tops-the-worldwide-paid-app-charts)
  - The article's author is given as Chris Harrowell in Wikiwand's reference and as "Catherine Harris" in Wikipedia's text. The sources conflict. — [Wikiwand](https://www.wikiwand.com/en/Bloons_TD_6)
- **Lifetime revenue:** BTD6 had passed SEK 603m (NZ$100m) by March 2021. — [Game Developer](https://www.gamedeveloper.com/game-platforms/mtg-acquires-i-bloons-i-dev-ninja-kiwi-for-141-8-million); [MTG](https://www.mtg.com/press-releases/mtg-acquires-leading-tower-defense-gaming-studio-and-publisher-ninja-kiwi-the-maker-of-bloons/)

### Inferences
- The art move kept 2D-style readability by using a fixed top-down camera with 3D models, as the fan wiki and store screenshots describe. 3D let one model show many upgrade states without hand-drawing every sprite. That benefit is inferred, not sourced.
- Unity work began before BTD6 (Fortress Destroyer Mobile), so the team had engine experience before the flagship moved.

### Gaps
- No source found for BTD6 development length or headcount during development.
- No Unity case study or GDC talk found. The NZGDC 2018 talk exists but its content (or a video) could not be read.
- No detail found on the modelling tools (e.g. Maya/Blender), animation method or shader approach.

---

## 4. Monetisation: premium + IAP, Netflix, Apple Arcade, ads

### Takeaway
BTD6 is a paid game, about US$6.99 on mobile and $13.99 on Steam (December 2026 trackers), with optional IAP. Almost everything sold can also be earned in play; Double Cash is the one exception. Cosmetics come from event Trophies. Ninja Kiwi also runs two subscription editions without IAP: Bloons TD 6+ on Apple Arcade (February 2022) and Bloons TD 6 NETFLIX (June 2023).

### Cited Findings
- **Prices:**
  - Steam $13.99. — [Steambase](https://steambase.io/games/bloons-td-6/price); [SteamRaw](https://steamraw.com/app/960090/bloons-td-6)
  - iOS $6.99. — [PSPrices](https://psprices.com/region-us/game/3732490/bloons-td-6)
  - Switch eShop MSRP $29.99. — [Deku Deals](https://www.dekudeals.com/items/bloons-td-6)
  - In 2021 BusinessDesk quoted $8.99 (likely NZD on mobile). — [BusinessDesk](https://businessdesk.co.nz/article/technology/how-ninja-kiwi-fought-its-way-to-the-top)
- **Pricing strategy (founders):** The Harris brothers saw Bloons as a "casualised, distilled version" of tower defense. They judged that pairing the IP with a paid-game-plus-IAP model would reach smartphone players widely. — [search summary of BusinessDesk / Pocket Gamer.biz coverage](https://www.pocketgamer.biz/ninja-kiwi-on-growing-a-portfolio-beyond-its-flagship-franchise/)
- **Currencies:**
  - Monkey Money is the main soft currency, earned mostly by completing maps. It buys Heroes, hero skins, Monkey Knowledge, Powers and Continues. — [Blooncyclopedia: BTD6](https://www.bloonswiki.com/Bloons_TD_6)
  - Trophies are earned mainly through events and spent in the Trophy Store, added in v19.0, on cosmetics Monkey Money can't buy. — [Bloons fandom: BTD6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Earn vs buy:** Every shop item except Double Cash can be earned in normal play. — [Bloons fandom: BTD6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Insta Monkeys:** Players could buy them with real money or claim them for Monkey Money after a short gameplay goal. — [Steam Community](https://steamcommunity.com/app/960090?curator_clanid=4777282)
- **v57.0 (Oct 2026):** Removed all randomised IAP purchases from the store and replaced them with an "Insta Store" tab. Its offers can be bought with IAP or Monkey Money. This means paid loot-box-style random bundles are gone. — [Blooncyclopedia: v57.0](https://www.bloonswiki.com/Update_history:Bloons_TD_6/Version_57.0)
- **IAP price range:** A third-party estimate puts IAP between $0.99 and $11.99 (iOS). — [trendapps.dev](https://trendapps.dev/app/ios/1118115766/)
- **Apple Arcade (Bloons TD 6+):** A separate Apple Arcade edition, released 11 February 2022 (US). — [GameFAQs](https://gamefaqs.gamespot.com/pc/254398-bloons-td-6/data); [Bloons fandom](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Netflix (Bloons TD 6 NETFLIX):**
  - Released 20 June 2023 per the wikis; Google Play lists 12 June 2023. — [Blooncyclopedia](https://www.bloonswiki.com/Bloons_TD_6_NETFLIX); [Bloons fandom](https://bloons.fandom.com/wiki/Bloons_TD_6_Netflix)
  - Free to download but needs a Netflix subscription. All IAP is disabled and the Shop can't be opened. Collaboration powers and skins can be bought with Monkey Money. — [Bloons fandom](https://bloons.fandom.com/wiki/Bloons_TD_6_Netflix); [App Store](https://apps.apple.com/us/app/bloons-td-6-netflix/id1671633204)
- **Ads:** The only claim that the mobile launch had no forced ads came from a low-quality site (mediatalky); Grokipedia (AI-written) wrongly calls the game free-to-play. Not confirmed. — [mediatalky](https://mediatalky.com/bloons-td-6-complete-release-history/)
- **Player view on pay-to-win:** Steam forum threads are split. Some say you can't pay for advantage in the modes that matter (achievements, competitive modes). Others call it "soft pay-to-win" because powers and Insta Monkeys speed up progress. — [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/5335049597108728589/?ctp=4)
- **Review trackers:** BTD6 is called "great value that isn't pay-to-win." — [trendinggames.gg](https://trendinggames.gg/games/bloons-td-6)

### Inferences
- The model is "premium first, fair IAP": a one-time price filters for committed players, and IAP mostly sells time or convenience that can also be grinded. Subscription editions add income without IAP.
- Removing randomised IAP in v57 (2026) fits the wider regulatory pressure on loot boxes. That link is my inference; no source states Ninja Kiwi's reason.

### Gaps
- No dated history found for when Heroes, Powers, Double Cash or Monkey Knowledge pricing changed. The Version History pages hold it but could not be fetched.
- No official Ninja Kiwi statement on ads or pay-to-win was found.
- Whether BTD6+ on Apple Arcade has the full live-ops feature set is unconfirmed.

---

## 5. Live ops: cadence, update content, community, numbers, ratings

### Takeaway
BTD6 is still updated eight years after launch. The latest version is 58.0 (1 December 2026), with hotfixes 58.1 (4 December) and probably 58.2 (9 December). Major updates come about every two months, six in 2026. Each adds a tower, hero or paragon, a map, systems and balance changes. Ninja Kiwi says the 2027 roadmap will lean towards new Monkeys and Heroes, with a big mid-year announcement. Steam reviews are 97% positive (Overwhelmingly Positive), from about 235k English and about 357k total reviews.

### Cited Findings
- **v58.0 (1 December 2026):** Added the Bloonscrapper tower (a successor to BTD5's Bloonchipper), the Intermediate map Scrapyard Derby, a Mod System/Mod Editor and Monkey Knowledge additions. It was the 6th major BTD6 update of 2026. — [Steam News: Update 58.0](https://store.steampowered.com/news/app/960090/view/687524138834722833); [bloon.games](https://bloon.games/btd6-update-58-mod-editor-bloonscrapper/)
- **v58.1 (4 December 2026):** Fixes and Bloonscrapper changes, plus 10 Mod Editor fixes. — [bloon.games](https://bloon.games/btd6-58-1-patch-notes/)
- **v58.2 (9 December 2026):** Fixes only. Reported by one source only. — [bloon.games news](https://bloon.games/btd6-news-updates/)
- **v58.0 notes:** A promised Power Pro for MOAB Mine (mentioned in the 57.0 notes) did not ship. — [Blooncyclopedia: v58.0](https://www.bloonswiki.com/Update_history:Bloons_TD_6/Version_58.0)
- **Recent cadence (announcement dates on X):**
  - Update 56 (Sky Warden tower) teased 31 July 2026. — [Ninja Kiwi on X: 56](https://x.com/ninjakiwigames/status/2083002024652607966?lang=en)
  - Update 57 (S.P.I.D.E.R Monkey sniper paragon, community-designed map, Insta Monkey rework) teased 2 October 2026. — [Ninja Kiwi on X: 57](https://x.com/ninjakiwigames/status/2106029995147612207)
  - Update 58 landed 1 December 2026.
  - Update 55 added licensed collab heroes He-Man and Dan D'Monke. — [Ninja Kiwi on X: 55](https://x.com/ninjakiwigames/status/2060345205765668948)
  - A third-party site describes a "roughly two-month update cycle." Not an official statement. — [views.terabox.com](https://views.terabox.com/hub/latest-bloons-td-6-patch-notes-and-how-update-v551-changes-the-meta)
- **2027 roadmap:** The v58.0 notes say Ninja Kiwi has "grand designs for our 2027 roadmap, including a big announcement for the middle of the year." Content will lean more towards Monkeys and Heroes than huge new systems, alongside QoL work and updates to older systems. — [Steam News: Update 58.0](https://store.steampowered.com/news/app/960090/view/687524138834722833?curator_clanid=41316928)
- **Past system updates:**
  - v27 added Boss Bloons. — [Bloons fandom: Version History](https://bloons.fandom.com/wiki/Version_History_(BTD6))
  - v32 added Contested Territories and the Engineer Paragon. — [Bloons fandom: Version History](https://bloons.fandom.com/wiki/Version_History_(BTD6))
  - v19 added the Trophy Store. — [Bloons fandom: BTD6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- **Community input:**
  - Maps designed by the community ship in updates (e.g. v57). — [Ninja Kiwi on X: 57](https://x.com/ninjakiwigames/status/2106029995147612207)
  - A mod editor shipped in v58. — [Steam News](https://store.steampowered.com/news/app/960090/view/687524138834722833)
  - Detailed balance notes come with every update. — [Pocket Gamer.biz](https://www.pocketgamer.biz/ninja-kiwi-on-growing-a-portfolio-beyond-its-flagship-franchise/)
  - Developer video series "Ninja Kiwi Insider". — [YouTube](https://www.youtube.com/watch?v=2dvdTgxdPB4)
- **Steam reviews (December 2026):**
  - Overwhelmingly Positive: 97% of 235,165 English reviews, 357,078 total in all languages. — [Steam store](https://store.steampowered.com/app/960090/Bloons_TD_6/)
  - Trackers count about 389k–402k reviews at about 97%. — [Steambase](https://steambase.io/games/bloons-td-6/reviews); [SteamPeaks](https://steampeaks.com/app/960090/bloons-td-6/reviews)
  - About 19k concurrent Steam players at one tracker's snapshot. — [SteamRanker](https://steamranker.com/game/960090/bloons-td-6)
- **Players (2021):** 860k daily active users on BTD6. — [BusinessDesk](https://businessdesk.co.nz/article/technology/how-ninja-kiwi-fought-its-way-to-the-top)
- **Epic giveaway:** BTD6 was free on the Epic Games Store during one week (Epic re-ran its Walker interview then). — [Epic Games on X](https://x.com/EpicGames/status/2010033994306613360?lang=en); [dlcompare](https://www.dlcompare.com/gaming-news/bloons-td-6-is-currently-free-to-grab-for-all-users-on-the-epic-games-store-69629)

### Inferences
- About six major updates a year, each built around one headline unit (a tower, hero or paragon) plus a map, works out to one big content beat roughly every 8–9 weeks. Hotfixes follow within days.
- Paid collab heroes (He-Man) show live ops now includes licensed content as well as original monkeys.

### Gaps
- No official lifetime sales, download or MAU figures beyond the 2021 DAU number and the NZ$100m lifetime revenue (March 2021).
- No list of awards found. Searches returned nothing on BAFTA or similar awards, and no Metacritic score was found.
- The full Version History (dates of v1–v54) was not retrievable.

---

## 6. Developer statements on design philosophy

### Takeaway
On record, Ninja Kiwi stresses three things: gameplay first, easy for casual phone players to pick up but with depth (and detailed public balance notes), and every new monkey or enemy must add a new design dimension. The theme came from a fairground darts-and-balloons idea plus monkeys, kept deliberately light and never over-explained.

### Cited Findings
- **Gameplay first:** "The ethos at the heart of Ninja Kiwi has been, and always will be, to create great games with a gameplay-first ideology." — [Pocket Gamer.biz](https://www.pocketgamer.biz/ninja-kiwi-on-growing-a-portfolio-beyond-its-flagship-franchise/)
- **New content rule (CEO):** When adding "a new monkey or a new zombie… we make sure it offers a new vector for the game design." — [Pocket Gamer.biz: Fightland](https://www.pocketgamer.biz/inside-ninja-kiwis-next-game-building-beyond-bloons-with-fightland/)
- **Accessibility and depth:** "Bloons games are intended to be easy for a casual phone audience to pick up, Ninja Kiwi publishes detailed balance notes with each update." — [Epic Games Store: Inside Bloons](https://store.epicgames.com/en-US/news/inside-bloons-the-multimillion-dollar-tower-defense-empire-built-on-monkeys)
- **Tone:** "Ninja Kiwi has never sought to overexplain the fundamentally daft concept at the heart of the series," even as the art moved away from the early carnival style. — [Epic Games Store: Inside Bloons](https://store.epicgames.com/en-US/news/inside-bloons-the-multimillion-dollar-tower-defense-empire-built-on-monkeys)
- **Theme origin:** Fairground darts and balloons (Stephen's wife's idea) plus monkeys. — [TheGamer](https://www.thegamer.com/bloons-creator-interview-balloons-idea/)
- **Founders' vision:** A "casualised, distilled version" of tower defense. — [Pocket Gamer.biz / BusinessDesk search summary](https://www.pocketgamer.biz/ninja-kiwi-on-growing-a-portfolio-beyond-its-flagship-franchise/)
- **Team tools:** An in-house level editor "allowed anyone on our small team to build levels." — [Epic Games Store](https://store.epicgames.com/en-US/news/inside-bloons-the-multimillion-dollar-tower-defense-empire-built-on-monkeys)

### Inferences
- The readable, high-contrast, slightly silly bloon/monkey language keeps play legible at a glance. A darker game would need another way to keep that clarity, such as colour-coded enemy tiers like the bloon colour ladder and clear silhouettes. This is design inference, not sourced.
- "A new vector per unit" is a usable rule for any roster: each tower or enemy should change how you decide, not just add stats.

### Gaps
- No developer statement found on difficulty tuning (round curves, CHIMPS mode design).
- No direct statement on why they avoid pay-to-win.
- No statement on readability or colour-coding choices. Aimee Cairns's NZGDC 2018 talk and the Ninja Kiwi Insider videos are the most likely sources but could not be read.
