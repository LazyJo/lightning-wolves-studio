# Bloons TD 5 and 6: player flow and UI/UX layout, screen by screen

> **Method note (read first).** In this session, direct page fetches to `bloons.fandom.com`, `bloonswiki.com`, `breezewiki.com` and `interfaceingame.com` were blocked by the sandbox network (DNS refused). Everything below comes from web-search result summaries of those pages and others (URLs cited). Search summaries can be stale or slightly paraphrased. Where I add layout detail from general knowledge of the game that I could not source, it sits under **Inferences** and is marked **[UNVERIFIED, from memory]**. To verify, allow those hosts (or take fresh screenshots of BTD6 v50+).
>
> Fan-wiki dates: the Startup Screen and Loading Screen fandom pages were about 15 months old when searched, and the main-menu wiki data about a year old. Treat their details as the late-2025 layout, not confirmed for late 2026.

## 1. App launch: splash, intro/title, loading, tips, first-time tutorial

### Takeaway
BTD6 launch = Ninja Kiwi logo, then a loading state (an Ace plane flies across with a joke loading line), then the main theme over bloons, then the BTD6 logo. A tap skips ahead. The loading screen is a rotating star around a gold monkey icon, with **no gameplay tips**. In BTD5, a monkey eats a banana and "volcanic" title letters erupt from the ground; the monkey lands on top of "Bloons", which sits on "TD5". The BTD6 tutorial is a "Tutorial Monkey" walkthrough on **Town Center**: place a Dart Monkey, then unlock and buy an upgrade.

### Cited Findings
- BTD6 startup: a 2D Ninja Kiwi "shine" logo, then an Ace flies across the screen while a loading message shows. When loading finishes, the Ace flies out of frame, the main theme plays over some bloons and the BTD6 logo appears. Tapping during the second stage makes the logo appear early. — [Bloons Wiki: Startup Screen](https://bloons.fandom.com/wiki/Startup_Screen)
- Players quote BTD6's loading text lines (e.g. "unleashing the sun god") in bug threads about stuck loading. — [Steam: Stuck on loading screen](https://steamcommunity.com/app/960090/discussions/0/3881599433109747651/); [Steam: Fix for Infinite Loading Screen](https://steamcommunity.com/app/960090/discussions/0/1741103267274479978/?ctp=4)
- BTD6 loading screen (between menus and maps): a rotating 4-pointed star around a closed golden monkey icon (the Tier 5 upgrade symbol). There are **no in-game tips** on it. — [Bloons Wiki: Loading Screen](https://bloons.fandom.com/wiki/Loading_Screen)
- BTD5 startup, Flash and mobile alike: a monkey eats a banana, then volcanic letters erupt from the ground. The monkey lands safely on top of "Bloons", which sits on "TD5". The mobile version has different graphics and no sound. In the mobile and Steam versions, a tap or click goes to the main menu. — [Bloons Wiki: Startup Screen](https://bloons.fandom.com/wiki/Startup_Screen) (via search summary). The brief said "stone letters crashing down"; the wiki calls them **volcanic letters erupting from the ground**. A gallery image shows a scared monkey in the mobile intro. — [Bloons Wiki: Bloons TD 5 Mobile](https://bloons.fandom.com/wiki/Bloons_TD_5_Mobile)
- BTD5 loading screen: "Bloons / TD5" below a Dart Monkey icon. — [Bloons Wiki: Loading Screen](https://bloons.fandom.com/wiki/Loading_Screen)
- BTD5 Flash showed **pre-round tips** at the bottom of the screen before each round, labelled "Tips". — [Bloons Wiki: Pre-Round Comment](https://bloons.fandom.com/wiki/Pre-Round_Comment)
- BTD6 first launch: "Tutorial Monkey" teaches the game on **Town Center** (not Monkey Meadow). It has the player place a Dart Monkey, then tap the Dart Monkey icon to unlock an upgrade. — [Bloons Wiki: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6) (via search summary)

### Inferences
- The BTD6 launch has three beats (publisher logo, then a loading toy with humour copy, then a title reveal with music) and is skippable by tap. That pattern carries over to a dark-themed game: one brand sting, then a loading animation that shows real progress, then a title reveal the player can skip.
- Neither game puts tips on its loading screens. A designer can fill that dead time with one rotating tip (BTD5 Flash put tips in front of each round instead).
- [UNVERIFIED, from memory] The tutorial greys out the UI and points at one element at a time with a hand or arrow. After the first win it unlocks more maps and towers step by step.

### Gaps
- No source on the BTD6 title screen as of late 2026 (seasonal title art changes with updates).
- No exact text for the tutorial steps beyond place → upgrade. It was not confirmed whether the tutorial still teaches targeting, selling or fast-forward.

## 2. Main menu layout (BTD6)

### Takeaway
Sources place **Play** as a large light-green button at the **bottom centre**, **Monkeys** (Dart Monkey icon) at the **bottom-left**, **Heroes** as the second icon from the bottom-left (it shows your selected hero), **Powers** (yellow lightning bolt) at the **bottom-right**, and the **Trophy Store** on the **left side**. The daily reward is a **treasure chest** on the main menu. Reviewers call the menu crowded and "generic mobile".

### Cited Findings
- Play is a light-green icon at the bottom centre and leads to map select. Powers is a yellow lightning bolt at the bottom-right. Monkeys is a Dart Monkey icon at the lower-left. Heroes is the second icon from the bottom-left and shows the currently selected hero. Monkey Knowledge is a monkey-book icon. — [NamuWiki: Bloons TD 6](https://en.namu.wiki/w/%EB%B8%94%EB%A3%AC%EC%8A%A4%20TD%206) (via search summary; one source only)
- The Trophy Store button (trophy icon) is on the left-hand side of the main menu. — [BasicallyAverage: BTD6 Trophies Guide](https://basicallyaverage.com/btd6-trophies-guide-trophy-store/) (refers to patch 20.0, older)
- Daily Reward: collected from a treasure chest on the main menu, once a day. Missing a day does not reset the streak counter. Rewards are mostly Monkey Money (50 MM on early days, more later), with Insta Monkeys or Monkey Boost / Super Monkey Storm on some days. An achievement for opening the chest 365 times gives 365 MM and a Monkey Knowledge point. — [Bloonswiki: Daily Reward](https://www.bloonswiki.com/Daily_Reward); [Bloons Wiki: Monkey Money (BTD6)](https://bloons.fandom.com/wiki/Monkey_Money_(BTD6))
- Monkey Money (MM) is the main meta currency. It buys powers, extra Monkey Knowledge points, heroes and skins, race attempts and continues. — [Bloons Wiki: Monkey Money (BTD6)](https://bloons.fandom.com/wiki/Monkey_Money_(BTD6))
- Events (reached from the menu) come in six types: Collection Events (seasonal and not), Race Events, Odyssey, Boss Bloon Events, Contested Territory and Boss Rush. Daily Challenges are a separate daily feature drawn from the Challenge Editor. — [Bloons Wiki: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6); [Bloonswiki: Daily Challenge (BTD6)](https://www.bloonswiki.com/Daily_Challenge_(BTD6))
- Player-level milestones give rewards. A wiki table lists MM at levels 13, 18, 25 and 27, and level 20 unlocks co-op events (unconfirmed against the current game). — [Bloons Wiki: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6) (via search summary)
- Reviewer opinions: "The main menu looks extremely generic in BTD6, like almost any other main menu to any other Mobile game", and BTD5's was more intuitive — [Metacritic user review](https://www.metacritic.com/game/bloons-td-6/). The main menu is the reviewer's one major complaint: crowded and hard to parse, "a bunch of pop ups, colorful icons, and seemingly random assortment of menus around" — [Wolff Kelly, Substack](https://thermalwolff.substack.com/p/bloons-td-6-casual-review). "It can take some time to get used to the various menus and options" — [Lunar Nebula](https://lunarnebula.com/gaming-tips-and-tricks-75-bloons-td-6-3-tips-and-a-general-review/)

### Inferences
- [UNVERIFIED, from memory] The rest of the current BTD6 home screen: the **player level badge + XP bar** and player name sit at the **top-left**. **Monkey Money** (with a "+" store button) and Trophies are in the **top-right** cluster, with **Settings** (gear) and Achievements nearby. **Events / Daily Challenges / Odyssey / Boss / Races / Contested Territory** sit as tiles on the **right side**. The **Store**, **Collection/Insta Monkeys**, **Co-op** and **Monkey Knowledge** sit in the **bottom bar** either side of Play. **Red notification dots** mark anything new. Check this against a fresh screenshot.
- Design lesson from the reviews: BTD6 has a dozen or more equal-weight colourful entry points around one Play button. A better layout keeps one dominant Play button, groups the live-ops items (events, daily, chest) into a single "Today" panel, and keeps currencies in one consistent strip.

### Gaps
- No reliable source for the exact current (v50+, late 2026) positions of settings, achievements, events, the level bar or notifications. The wiki pages that would cover this could not be fetched.
- No source for screen-space sizes (px or %) of any menu button.

## 3. Pre-match flow: map select → difficulty → mode → hero; starting cash/lives

### Takeaway
Play → map select (maps grouped **Beginner / Intermediate / Advanced / Expert**, with medal icons on each map) → pick map → pick **Easy / Medium / Hard** → pick a mode within that difficulty → start. Easy/Medium/Hard all start with **$650**. Lives are **200 / 150 / 100**, and the rounds to win are **1–40 / 1–60 / 3–80**. Impoppable and CHIMPS are **1 life, rounds 6–100**. Deflation gives a fixed **$20,000** and no income, rounds **31–60**. Half Cash halves all income. CHIMPS unlocks by beating the map on Impoppable and gives the black medal.

### Cited Findings
- Map categories: Beginner, Intermediate, Advanced, Expert. Higher categories unlock by winning on 5 / 12 / 20 different maps. Hero and tower XP multipliers are 1× / 1.1× / 1.2× / 1.3×. — [Bloons Wiki: Map Difficulty](https://bloons.fandom.com/wiki/Map_Difficulty)
- Map counts (version-dependent, sources disagree): 26 Beginner, 25 Intermediate, 22 Advanced (another source says 24), 13 Expert, 2 hidden. — [Bloons Wiki: Maps](https://bloons.fandom.com/wiki/Maps); [Bloonswiki: Map](https://www.bloonswiki.com/Map)
- Map select shows medal emblems per map (an old post said "4 emblems"). A recent fan site says 14 medals per map, i.e. per difficulty+mode combination. — [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/3059618578279944759/); [BTD6 Master](https://bloon.games/) (conflict: older 4-emblem layout vs the current per-mode medal set)
- Easy: 200 lives, $650, rounds 1–40. Medium: 150 lives, $650, rounds 1–60. Hard: 100 lives, $650, rounds 3–80. Impoppable and CHIMPS: 1 life, rounds 6–100. — [Bloons Wiki: Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6); [Bloons Wiki: Impoppable (BTD6)](https://bloons.fandom.com/wiki/Impoppable_(BTD6)); [BTD6 Master round cash calculator](https://bloon.games/tools/round-cash-calculator/)
- Cost modifiers: Easy ×0.85, Medium ×1.0, Hard ×1.08, plus a bloon-speed modifier that rises with difficulty (search summary says from 1.0 up to 1.25). Impoppable removes all ways of gaining lives. — [Bloonswiki: Difficulty](https://www.bloonswiki.com/Difficulty); [Bloons Wiki: Impoppable (BTD6)](https://bloons.fandom.com/wiki/Impoppable_(BTD6))
- Deflation (an Easy-tier mode): starts with $20,000 ($20,200 with the More Cash knowledge point) and earns nothing after that. Rounds 31–60. — [Bloons Wiki: Deflation (BTD6)](https://bloons.fandom.com/wiki/Deflation_(BTD6)); [BTD6 Master](https://bloon.games/tools/round-cash-calculator/)
- Apopalypse is a Medium-tier mode (some older lists say Hard). A player review says it now gives end-of-round cash, making it "a nothingburger". — [Bloonswiki: Difficulty](https://www.bloonswiki.com/Difficulty); [Backloggd review](https://www.backloggd.com/u/copyleft/review/1479973)
- Half Cash (Hard tier): halves starting cash, pop cash, end-of-round cash and income-tower cash. It was formerly "Half Starting Cash". — [Bloonswiki: Hard](https://www.bloonswiki.com/Hard)
- CHIMPS: the hardest Hard-tier mode, unlocked by beating the map on Impoppable. $650, 1 life, rounds 6–100. The black CHIMPS medal (without Save & Load) is the top skill badge. CHIMPS bans Continues, Hearts, Income, Monkey Knowledge, Powers and Selling (the acronym). One recent source notes CHIMPS now gives end-of-round cash. — [BTD6 Master: CHIMPS](https://bloon.games/btd6-wiki/topics/game-modes/chimps/); [GamerJournalist: CHIMPS](https://gamerjournalist.com/?p=23335); [KosGames mode guide](https://kosgames.com/bloons-td-6-every-difficulty-and-game-mode-15977/)
- The mode navigation template lists the BTD6 modes by difficulty: Easy (Standard, Primary Monkeys Only, Deflation), Medium (Standard, Military Only, Apopalypse, Reverse), Hard (Standard, Magic Monkeys Only, Double HP MOABs, Half Cash, Alternate Bloons Rounds, Impoppable, CHIMPS). — [Bloonswiki: Template:BTD6 mode nav](https://www.bloonswiki.com/Template:BTD6_mode_nav)

### Inferences
- That makes 3 + 4 + 7 = 14 medal slots per map, matching the "14 medals per map" claim. The old "4 emblems" view likely showed Easy/Medium/Hard/Impoppable before CHIMPS and modes were counted separately.
- [UNVERIFIED, from memory] Pre-match screens: map select is a grid of map thumbnails (about 6 per page) with category tabs on the sides or top, arrows to page, and small medal pips under each map. Picking a map opens the difficulty panel (three large buttons, Easy/Medium/Hard). Picking one opens that difficulty's mode cards, each showing its medal. Hero choice is **not** a step in this flow: the hero is pre-chosen from the main-menu Heroes screen and the selected hero shows on the main menu. The map-select header also offers Search and filter (e.g. by medals still missing).
- A designer can collapse map → difficulty → mode into one screen (map preview on the left, a difficulty/mode matrix with medal state on the right) to save two taps per run.

### Gaps
- Impoppable's starting cash and cost multiplier (about ×1.2) were not confirmed in the search results.
- Exact starting rounds and rules for Reverse, Alternate Bloons Rounds, Primary/Military/Magic Only and Double HP MOABs were not individually sourced beyond the mode list.
- No sourced description of the in-game hero select step or a per-map hero override; the hero-on-main-menu point rests on the NamuWiki summary only.

## 4. In-game HUD (BTD6): positions, placement, upgrade panel, PC vs phone

### Takeaway
BTD6 has a **right-side vertical tower panel** (scrollable, hero slot at the top). Lives and cash sit along the top, the round counter at the top-right, and **Play / Fast-forward** in the **bottom-right** corner (Space on PC, default fast-forward 3×). Placement is **drag from the panel onto the map**, with a range circle that **turns red on invalid ground**. Nudge Mode and "Drop & Lock" help with fine placement on touch. Selecting a placed tower opens the **upgrade panel on the side opposite the tower** (three paths, sell, targeting First/Last/Close/Strong). The panel can be hidden. On console, a ring of options around the tower replaces the side panel.

### Cited Findings
- PC hotkeys: Space = Play / Fast Forward (Shift+Space sends the next round in Races). Backspace/Delete sells the selected tower; Xbox Y sells. Activated abilities are numbered "in order starting from the bottom left". Tower-panel-type heroes (Geraldo's shop, Corvus' spellbook) map slots 1–16 in a Z-zigzag. — [Bloons Wiki: Hotkeys](https://bloons.fandom.com/wiki/Hotkeys) (the page is flagged as possibly outdated)
- Default fast-forward is 3× (a mod adds 5×/10×/25×). — [doombubbles BTD6 mods](https://github.com/doombubbles/BTD6-Mods)
- Placement: dragging a tower over an invalid spot (track, obstacle, another tower) turns the placement circle red. With **Nudge Mode** on, a second press-and-drag moves the tower much slower than the finger, pixel by pixel, until valid. The setting is "Disable Nudge Mode" in Settings, on all platforms. — [BTD6 Master: Nudge Mode](https://bloon.games/what-is-nudge-mode-in-btd6-and-how-does-it-work/) (third-party guide)
- "Drop & Lock" placement means the finger no longer covers the spot: "drag it to the place you want, and nudge it by swiping anywhere on the screen." — [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/6929409304779853033)
- Known mobile bug: if the placement shifts as the finger lifts, the range circle may not update to red, so the player isn't told the tower wasn't placed. A user says this has plagued every version. — [Ninja Kiwi Forums: BTD6 bug report thread](https://forums.ninjakiwi.com/forum/bloons-td-6/140893-btd6-bug-report-thread-known-issues-list#post141648)
- Upgrade-panel side: selecting a tower on the left of the screen opens the upgrade menu on the right, and vice versa. Once open, the menu stays on that side when you click other towers. The menu can be hidden to see more of the field. The thread is titled "UI placement was better in Bloon TD5". — [Steam: UI placement was better in Bloon TD5](https://steamcommunity.com/app/960090/discussions/0/2986411348905563000/) (older user report). Map guides say "the upgrade menu for the Sniper Monkey is visible on the left side" and "Monkey Village ... on the right side", consistent with the opposite-side rule. — [Gamesteed Monkey Meadow guides](https://www.gamesteed.org/guide/btd6-monkey-meadow-alternate-bloons-rounds-guide)
- Targeting priority: First, Last, Close, Strong as standard. Snipers add Elite and Camo priority. Boomerang Monkeys get a separate "Change Hands" button above the targeting tabber. Robo Monkey+ Super Monkeys get two sets ("Alternate Arm"). — [Bloons Wiki: Targeting Priority](https://bloons.fandom.com/wiki/Targeting_Priority); [Bloons Wiki: Elite Sniper](https://bloons.fandom.com/wiki/Elite_Sniper)
- Console: R3 toggles the side panel. Selecting a tower shows a **ring of options around it** instead of a side panel. — [Bloonswiki: Bloons TD 6 (console)](https://www.bloonswiki.com/Bloons_TD_6_(console))
- iPad player: using Powers is awkward because "I'm constantly pulling up my menu bar from the iPad's bottom edge". — [Wolff Kelly, Substack](https://thermalwolff.substack.com/p/bloons-td-6-casual-review). On larger screens "everything is a little bigger than it needs to be", likely from scaling the phone UI up. — [Save or Quit review](https://saveorquit.com/2019/02/14/review-bloons-td-6/)
- Co-op: up to 4 players. Each gets their own cash and tower limits; the shared map is split into areas. — [Bloonswiki: Co-op (BTD6)](https://www.bloonswiki.com/Co-op_(BTD6))

### Inferences
- [UNVERIFIED, from memory] Typical current BTD6 HUD on a 16:9 screen:
  - **Top-left:** lives (heart icon + number), then cash ($ icon + number) beside it, large white numerals with dark outlines.
  - **Top-right**, just left of the tower panel: "Round N / End" and the **settings gear / pause** at the far top-right corner.
  - **Right edge:** the tower panel (about 15–20% of screen width on PC). The selected hero portrait is at the top. Below it is a 2-column grid of tower portraits with their price under each, grouped Primary / Military / Magic / Support with category colours. It scrolls vertically. Locked towers show a padlock.
  - **Bottom-right**, below or at the bottom of the tower panel: a big round **Play** button that turns into a Fast-forward toggle (one or two arrows) once the round starts. An **Insta/Powers** button sits next to or above it.
  - **Bottom-left:** activated-ability buttons appear in a row as abilities are unlocked (consistent with the hotkey note "starting from the bottom left").
  - **Upgrade panel** (opposite side to the tower): tower portrait and editable name at the top, **pop count** ("Pops: N") and sometimes cash generated. Then **three stacked path rows**, each showing the current tier pips (0–5) and a buy card for the next upgrade (icon, name, price; greyed when unaffordable, padlock when blocked by the crosspath rule or not unlocked). Then a **targeting selector** (left/right arrows around "First"). Then a **Sell** button showing the refund. An "i" stats button and the paragon / Monkey Knowledge badges are also on it. On phones the panel covers about a third of the map width.
  - **Range circle:** a semi-transparent grey-white disc around the tower while placing or selected; red when invalid.
  - **Shop collapse:** on phones the tower panel can be swiped or arrowed closed. With a tower selected, the upgrade panel takes its own side (the panel "is hidable").
- The opposite-side rule and the persistence of the upgrade panel cause the Steam complaint: the panel jumps and covers part of the map. A better layout uses a fixed upgrade dock (e.g. bottom sheet on phone, fixed left column on PC) that never covers the selected tower, plus a compact radial menu for quick sell/target on touch (the console version already proves the radial idea).
- Placement on touch suffers from finger occlusion; Nudge and Drop & Lock are patches for it. An original game can ship an offset ghost (tower drawn above the finger) plus a confirm tick from the start.

### Gaps
- Could not source official element positions, sizes or the current (2026) layout. The fandom "User Interface"/HUD pages were unreachable.
- Could not confirm where the Powers/Insta button sits in-match now, or how the shop scroll and category tabs behave in the 2026 build.
- No sourced PC vs phone side-by-side beyond hotkeys, console radial and the "too big on large screens" remark.

## 5. Round flow, victory, defeat, rewards

### Takeaway
Rounds start manually (Play) or auto-start (a settings toggle). Fast-forward toggles during a round. On **defeat** you can **Continue** for Monkey Money: 100 MM for rounds 1–20, rising by 100 per 20 rounds to 500 MM at round 81+, first continue free; continue-from-current-round costs double since v35. Or restart, or go home. On **victory** you get XP, Monkey Money and the medal, then choose **Freeplay** (endless, no MM; an Insta Monkey every 100 rounds) or home.

### Cited Findings
- Continue costs in BTD6 depend on the round lost: 100 MM for rounds 1–20, +100 per 20-round band, up to 500 MM for round 81+. The first continue per account is free. — [Bloons Wiki: Continue Game](https://bloons.fandom.com/wiki/Continue_Game)
- Since version 35.0, "restart from current round" costs double the MM of restarting from a checkpoint. — [Bloonswiki: Continue](https://www.bloonswiki.com/Continue)
- Player workaround: going Home before you lose (or at the Defeated screen, even in CHIMPS) and resuming the saved game restarts from the start of that round. Community-reported, not official. — [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/599638390296621189); [Steam discussion](https://steamcommunity.com/app/960090/discussions/0/3053985636026548187)
- After winning, the player can exit home or continue into endless **Freeplay**. — [Wikipedia: Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Freeplay gives no Monkey Money. The only freeplay reward is an Insta Monkey per 100 rounds completed. — [Steam: Does Freeplay Give Monkey Money?](https://steamcommunity.com/app/960090/discussions/0/3001051775903500644/). A fan guide on Update 57 says Round 200 and later 100-round milestones give Tier 3–4 Insta Monkeys. A "Featured Freeplay Challenge" gives an Insta chest with three choices, and your highest freeplay round shows next to friends'. — [dq7reimagined BTD6 Update 57 guide](https://dq7reimagined.com/btd6/) (fan-written, low authority)
- Achievement example: First Monkeys First (10 wins using only Primary monkeys) gives 2 Monkey Boosts and a 3-0-0 Dart Monkey Insta. — [Bloons Wiki: First Monkeys First](https://bloons.fandom.com/wiki/First_Monkeys_First)
- Late-game slowdown comes from the number of calculations, not drawn projectiles, according to a reported Ninja Kiwi statement (secondhand). — [Steam: Optimize late game](https://steamcommunity.com/app/960090/discussions/0/3806153138193895152/)

### Inferences
- [UNVERIFIED, from memory] Victory screen: a "VICTORY" banner, the newly earned medal animating onto the map's medal slot, then counters ticking up for XP (player and tower/hero XP) and Monkey Money, plus any Insta Monkey or collection-event loot. Buttons: **Home**, **Freeplay** (continue playing), and on some versions Replay/Restart. Defeat screen: "DEFEAT" / "Bloons leaked!" with **Continue (MM cost)**, **Restart** and **Home**. **Auto-Start** is a Settings toggle; when on, the next round begins automatically.
- A designer can make the end-of-run sequence faster: rewards on one card with a "skip count-up" tap, and the next useful action (next map, harder difficulty, freeplay) as the single main button.

### Gaps
- Exact victory/defeat screen layout and button order in the current build: unsourced.
- How Hero/tower XP is shown on the victory screen, and whether MM rewards per map/difficulty are shown: unsourced here.

## 6. BTD5 layout differences (Flash, mobile, Steam)

### Takeaway
BTD5 put the **tower menu along the bottom** (Flash/Steam) rather than a right-side column. On mobile, a **lower-left button opens your towers** and a **lower-right button opens Special Agents** (consumable "agents" you swipe through). Space = Play / Fast Forward. Tips appeared at the bottom before each round. Players on Steam have argued BTD5's UI placement was better than BTD6's.

### Cited Findings
- BTD5 (platform unspecified, likely mobile): "The icon in the lower left corner is used to place down your own towers. The icon in the lower right is for Special Agents", where you swipe through agents. — [Gamezebo: Bloons TD 5 Walkthrough](https://www.gamezebo.com/walkthroughs/bloons-td-5-walkthrough/)
- In BTD5 Sandbox, Special Agents can't be placed because the bloons menu covers the agents menu (a UI overlap bug). — [Bloons Wiki: Sandbox Mode](https://bloons.fandom.com/wiki/Sandbox_Mode)
- BTD5 Flash hotkeys: Space = Play Round / Fast Forward / Fast Forward Off. — [Bloons Wiki: Hotkeys](https://bloons.fandom.com/wiki/Hotkeys)
- BTD5 Flash showed pre-round "Tips" at the bottom of the screen. — [Bloons Wiki: Pre-Round Comment](https://bloons.fandom.com/wiki/Pre-Round_Comment)
- BTD5 Flash has its own known-bugs list and Special Missions; it is a distinct version from Mobile/Steam. — [Bloons Wiki: Bloons TD 5 Flash](https://bloons.fandom.com/wiki/Bloons_TD_5_Flash); [Bloons Wiki: Special Missions](https://bloons.fandom.com/wiki/Special_Missions)
- Steam thread title: "UI placement was better in Bloon TD5". — [Steam](https://steamcommunity.com/app/960090/discussions/0/2986411348905563000/). A Metacritic user found the BTD5 main menu "more intuitive". — [Metacritic](https://www.metacritic.com/game/bloons-td-6/)

### Inferences
- [UNVERIFIED, from memory] BTD5 Flash/Steam: the bottom bar held tower icons (paged with arrows), lives, cash and round on the bar, and a Start Round / fast-forward button at the bottom-right. The upgrade panel replaced the tower bar at the bottom when a tower was selected (two upgrade paths, 4 tiers each, plus sell and targeting). BTD5 Mobile: a collapsible tower drawer from the lower-left, with lives, cash and round at the top. Two upgrade paths of 4 tiers in BTD5 vs three paths of 5 tiers in BTD6 is general knowledge, not sourced here.
- A bottom bar keeps the whole map width free on landscape screens but costs height. BTD6's right column keeps height but steals width. On a phone, a dark-themed game can use a slim bottom dock with a pull-up sheet for upgrades (BTD5-like), keeping the right edge free.

### Gaps
- No sourced exact BTD5 Flash bottom-bar layout (the wiki's Flash page and screenshots could not be fetched).
- BTD5 difficulty values (lives/cash per Easy/Medium/Hard/Impoppable) not gathered.

## 7. What players and reviewers say about BTD6's UI (clutter, readability, buttons, effects settings)

### Takeaway
The main complaints: a **crowded, generic main menu** with many pop-ups; **projectiles and effects hiding bloons** in the late game (players asked to turn projectiles off or shrink them); **finger occlusion and mis-placement on phones**; awkward Powers access on iPad; and phone UI **oversized on big screens**. Ninja Kiwi added an accessibility "turn down FX" option and size options (small bloons/towers), but no full "projectiles off".

### Cited Findings
- r/btd6 (2021), "Ninja Kiwi! Please Let us turn off Projectiles... I want to SEE!!!!". Commenters proposed a "Small Projectiles" option like the existing small bloons/towers options, or transparent projectiles. One mentions a mod that disables projectile sprites. — [r/btd6 via libredd.it](https://libredd.it/r/btd6/comments/pbicmc/ninja_kiwi_please_let_us_turn_off_projectiles_i/)
- Ninja Kiwi added a "turn down fx" option under accessibility. Per the thread, NK said fewer projectiles would make the game look cleaner but not run faster. — [Steam: Optimize late game](https://steamcommunity.com/app/960090/discussions/0/3806153138193895152/) (secondhand, about 3.5 years old)
- Main menu crowded with pop-ups and colourful icons — [Substack review](https://thermalwolff.substack.com/p/bloons-td-6-casual-review). "Extremely generic" main menu — [Metacritic](https://www.metacritic.com/game/bloons-td-6/). Takes time to learn the menus — [Lunar Nebula](https://lunarnebula.com/gaming-tips-and-tricks-75-bloons-td-6-3-tips-and-a-general-review/)
- Positive: menus easy to navigate, placement simple, but elements oversized on bigger screens. — [Save or Quit](https://saveorquit.com/2019/02/14/review-bloons-td-6/)
- Range circle not turning red on finger-lift shift (mobile mis-placement). — [Ninja Kiwi Forums bug thread](https://forums.ninjakiwi.com/forum/bloons-td-6/140893-btd6-bug-report-thread-known-issues-list#post141648)
- Upgrade panel side-switching and map coverage criticised against BTD5. — [Steam thread](https://steamcommunity.com/app/960090/discussions/0/2986411348905563000/)

### Inferences
- Design opportunities for an original dark-themed TD:
  1. Keep bloon-equivalents readable over effects: draw enemies on a layer above projectiles; give them an outline or rim light that contrasts with dark ground; offer an "FX opacity" slider (not just on/off).
  2. Keep the track clear: projectiles and auras at reduced alpha over the path; never put UI over the path's exit.
  3. One fixed, predictable upgrade location instead of an opposite-side panel.
  4. Thumb-reachable controls on phones (play/FF and powers in the bottom corner of the dominant hand; a "left-handed" mirror toggle).
  5. Size the UI by physical size (dp) rather than scaling the phone layout up on tablets and PC.
- Dark themes make BTD6's colourful projectiles even louder by contrast, so effect alpha and enemy outlines matter more.

### Gaps
- Could not reach TouchArcade, Pocket Gamer or PC Gamer reviews (none came up in search). Opinions here are from smaller blogs, Steam, Metacritic users and one Reddit thread.
- Not confirmed: the current exact names and locations of the accessibility/visual settings (e.g. "Small Bloons", "Small Towers", "Reduced FX", colour-blind options) in the late-2026 build.
- No YouTube "first time playing" transcripts were reachable.
