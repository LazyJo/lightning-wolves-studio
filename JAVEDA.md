# JAVEDA on lightningwolves.studio

JAVEDA is Lazy Jo's playable album: every song is a level. It lives at
**/javeda/** as plain static files in `client/public/javeda/`, outside the React
app. The only React change is the 🛸 JAVEDA link in `Navbar.tsx`.

```
client/public/javeda/
├── index.html          # the hub: player, levels, scoreboard, profile pictures, links
├── avatars/<id>.svg    # 100 profile pictures (+ catalog.json); prices and what earns them live in the database
└── levels/
    ├── im-lost.html    # Level 1, 3D saucer runner (three.js r128 from cdnjs) + lvl1.mp3
    ├── somebody.html   # Level 2, 3D desert arena with Zirka (three.js r128) + lvl2.mp3
    ├── zirkas-ride.html # Level 2 Part 2, Zirka's bike ride to Jo (Level 1's road engine) + lvl2.mp3
    ├── my-heart.html   # Level 3 and its Parts 2-3 (?part=2|3), Explore: the red saucer mends a broken heart + lvl3.mp3
    ├── rollercoaster.html # Level 4 and its Parts 2-3, a music game on the song's measured grid + lvl4.mp3
    ├── feel-like-that.html # Level 5 and its Parts 2-3, fireflies to the park lamps (the cover's twin lamps at the end) + lvl5.mp3
    ├── no-rest-no-work.html # Level 6: Island Hopper, Crab Night, Surf the Sunset - three games on one beach + lvl6.mp3
    ├── journey.html    # Level 7 and its Parts 2-3: shield each planet, launch to the next, Earth to Planet Javeda + lvl7.mp3
    ├── myself.html     # Level 8: Petal Rain, The Stem, My Shadow (+ each endless, and the remix) + lvl8.mp3
    ├── oublie-moi.html # Level 9: Night Flight, Rooftop Run, The King (+ each endless, and the remix) + lvl9.mp3
    ├── going-crazy.html # Level 10: Freefall down a shaft between the towers (+ endless) + lvl10.mp3
    ├── la-night.html   # Level 11: Street Race - a night race, drift round the corners, nitro on the beat (+ endless)
    ├── need-more-time.html # Level 12: Pendulum Swing - hook on, swing higher, let go on the beat (+ endless)
    ├── you-ready.html      # Level 13: Light Trails - draw on the rug in the room from the cover (+ endless)
    ├── la-vibe.html        # Level 14: Ice Breaker - breakout in the neon cup, power shots on the beat (+ endless)
    ├── ghost.html          # Level 15: Haunted Windows - tap the ghosts in the windows of the old street (+ endless)
    ├── peace-inside.html   # Level 16: Hoops in the white sky (+ endless) - and the Online 1v1 (Live, H-O-R-S-E) over Supabase Realtime
    ├── true-fighter.html   # Level 17: Island Blocks - the falling pieces in a frame in the sea, the saucer carries them (+ endless)
    ├── issues.html         # Level 18: Unblock (the parking puzzle) and Part 2 Light Link (?part=2, the beam puzzle) (+ endless each, and the remix)
    ├── stay-up.html        # Level 19: Pad Memory - the drum machine in Jo's studio plays a pattern, play it back (+ endless)
    ├── stay-up-2.html      # Level 20: Pass It On - nine lights over the crowd, play it back and add one (+ endless) - and Pass It On 1v1 online (?online=pass)
    ├── blind-love.html     # Level 21: Love Cards (memory cards on her bed) and Part 2 Snap (?part=2) (+ endless each, and the remix) - and Love Cards 1v1 / Snap 1v1 online (?online=cards|snap)
    ├── space-kid.html      # Level 22: Planet Match (match three), Part 2 Rainbow Sort (?part=2), Part 3 Star Peaks (?part=3, the solitaire) (+ endless each, and the remix)
    ├── fall-in-love-again.html # Level 23: Heart Pop (bubble shooter), Part 2 Love Words (?part=2, word search), Part 3 Heart Merge (?part=3, 2048) (+ endless each, and the remix)
    ├── down-for-me.html    # Level 24: Sunset Swap - pictures from the cover cut into squares, swap them back (+ endless)
    ├── real-love.html      # Level 25: Heart Flow (link the pairs), Part 2 Crab Sweeper (?part=2), Part 3 Starlight (?part=3, lights out), Part 4 Shell Sudoku (?part=4) (+ endless each, and the remix)
    ├── lifestyle-crazy.html # Level 26: Neon Pinball (a new, harder table each time you hit the target), Part 2 Speaker Push (?part=2, Sokoban) (+ endless each, and the remix)
    ├── be-alright.html     # Level 27: Untangle (drag the birds until no strings cross), Part 2 Bird Code (?part=2, a code breaker) (+ endless each, and the remix)
    ├── go.html             # Level 28: Rooftop Golf (nine holes, each with something new), Part 2 Sky Hockey (?part=2, round after round against the shadow) (+ endless each, and the remix) - and online Golf for 2, 3 or 4 (?online=golf|golf3|golf4) and Hockey 1v1 (?online=hockey)
    └── hyperdrive.html # JAVEDA: HYPERDRIVE, the ultimate one: Jo's saucer or Zirka's flying bike, a run with no end (plays lvl1-9.mp3 as its radio)
supabase-javeda-schema.sql   # tables, rules and functions - run once in Supabase
```

## One-time setup (Jo)

1. **Database.** In Supabase › SQL Editor, paste and run `supabase-javeda-schema.sql`.
   It can be run again safely.
2. **Log-in redirects.** In Supabase › Authentication › URL Configuration, add
   `https://lightningwolves.studio/javeda/` (and the Vercel preview domain while testing)
   to *Redirect URLs*, so Google log-in and email confirmation come back to JAVEDA.
   **Google log-in** is off until Supabase › Authentication › Providers › Google is switched on (a Google Cloud OAuth
   client: its ID + secret there, the Supabase callback URL in Google). The hub asks `/auth/v1/settings` and shows
   "Continue with Google" only when it's on, so nobody lands on Supabase's "provider is not enabled" page.
3. **Discord.** The invite used everywhere is `discord.gg/SES7XPJvBH` (Expire After: Never). Discord invites
   stop working after 7 days unless made that way: the one before this ran out and left the button dead. To change it,
   replace it in `javeda/index.html` and every `levels/*.html` (each page has its own `LINKS.discord`).

Without step 1 the hub still works for guests (progress on the phone only), and the
scoreboard shows as offline.

### Switching on the JAVEDA Pass (Jo, once)

**On sale** (`pass_on = true`, checked 2026-12-12). Hour, Day and Pass are all sold from the same switch.

1. **Rotate the Stripe secret key first** (it's been flagged), then make sure Vercel has `STRIPE_SECRET_KEY`
   and `STRIPE_WEBHOOK_SECRET` (the studio subscriptions use the same ones).
2. **Webhook events.** The existing endpoint `https://lightningwolves.studio/api/stripe-webhook` needs
   `checkout.session.completed`, `checkout.session.async_payment_succeeded` (payments that settle later) and
   `charge.refunded` (a full refund takes the Pass away).
   **Bank statement:** Stripe > Settings > Business: shortened descriptor `LAZY JO`. The Pass adds its own suffix, so
   it reads `LAZY JO* JAVEDA PASS`. Without that field Stripe cuts the long descriptor to 10 letters, which makes it
   23 of the 22 allowed.
3. **Price / VAT (optional).** `JAVEDA_PASS_CENTS` (default `999` = EUR 9.99, VAT included), `JAVEDA_HOUR_CENTS`
   (default `99`), `JAVEDA_DAY_CENTS` (default `299`). **If Vercel still has `JAVEDA_PASS_CENTS=499`, remove it** (it
   would override the new default). With Stripe Tax set up in the Stripe dashboard, `JAVEDA_STRIPE_TAX=1` turns on
   automatic tax for all three checkouts.
   **Hour and Day need `supabase-javeda-time-pass.sql`** (**ran in prod on 2026-12-12**, verified: the three run functions,
   the four new ones and both tables; don't ask Jo again unless the JAVEDA schema is re-run, then re-run it after). Until it has
   run, the hub only offers the Pass (it can't read `javeda_open`) and the server refuses Hour/Day checkouts.
4. **Codes.** On the hub, as a creator: Continue card > **Pass codes**: make EVEN and merch codes (they already
   work before it's on sale). **See it free** shows the hub as a player without the Pass would see it.
5. **Put it on sale:** in Supabase > SQL Editor `UPDATE javeda_settings SET pass_on = true;` (`false` takes it
   off sale again, a Pass someone has keeps working; re-running the schema never flips it).

## How it works

- **Accounts** are Lightning Wolves accounts (same Supabase auth as the Wolf Hub), so a
  fan who is logged in on the site is logged in on JAVEDA too.
- **Guests** can play straight away. Their progress is kept in `localStorage`
  (`javeda.guest.v1`). On their first log-in the hub creates their player from the guest
  name and picture, then calls `javeda_import_guest` once to bring their levels along.
- **Gating.** A level opens when the level it `requires` is cleared (Level 1 → 2 → 9).
  A level can also need a best score there (`requires_score` in `javeda_levels`, `needScore`
  in `LEVELS` - keep the two equal): Level 4 Part 3 opens at 100,000 in Level 4 Part 2.
  The hub shows it ("Score 100,000 in Level 4 Part 2 to open"), and `javeda_submit_run`
  refuses runs on locked levels.
- **Creators.** Accounts listed in `javeda_creators` (Jo) can play every level without clearing
  the one before; the hub shows "creator, every level open" and `javeda_submit_run` skips the
  lock for them. Nobody can add themselves: the table is filled by hand in the SQL Editor
  (the statement is in a comment above the table in `supabase-javeda-schema.sql`).
- **Parts.** A song can have a Part 2, a bonus level (`part:2` in `LEVELS`): it opens when its Part 1
  is cleared and nothing waits on it. "Next level" always means the next song (`nextMain`).
  Level 2 Part 2 is ZIRKA'S RIDE (`lvl2b`).
- **Endless.** A gold list of its own, under the levels - and a gold ∞ beside each part's Play on the level row
  (Remix ∞ under the song's title), dim with a lock until it opens, so nobody has to scroll to find it (`ENDLESS` in the hub, `endless` in
  `javeda_levels`): for every song, each part with no end (`?endless=1`, id = the part's id + `x`,
  e.g. `lvl8bx`) and the song's **remix**, all its parts in turn (`?remix=1`, id `lvlNr`). A part's
  endless opens once that part is cleared (`requires` = the part); the remix once all the song's parts are
  (`requires` = its last part). Every song with more than one part has a remix. Level 2's two parts are two pages, so
  Somebody's page runs the remix and has Zirka's Ride in a same-origin frame (`?remix=1&guest=1`, it never talks to the hub).
  In the songs from Level 18 on, a game's turn is about 50 s; when it's up you finish what you're on, and its clock
  can't cost a heart any more (a mistake still can). Their scoreboards (the
  Endless ∞ choice of the scoreboard picker: Points / Online / Levels / Endless / HYPERDRIVE, then the
  level number, then the part) read from the `javeda_scores` view (per level), so a new one needs no new
  column. Endless levels follow their own rules:
  - **Points only for a new best**: the gain over your best, turned into points by `score_per_point`
    (at most 40 a run). No clear bonuses. So they can't be farmed for profile pictures.
  - **Held to real time**: the level posts `javeda:start` when the run begins and the hub calls
    `javeda_start_run`, which notes the time in `javeda_runs`. `javeda_submit_run` uses that up and
    caps the score at `max_rate` points per second since then (set about twice what a perfect bot
    scores after 10 minutes). No start, no score.
  - Guests keep their endless bests on the phone; `javeda_import_guest` skips them (they can't be checked).
- **JAVEDA: HYPERDRIVE** (`hyperdrive`, `ULT` in the hub). Not a level and not a part: a game of its
  own in the style of Jetpack Joyride, with its own section ("The ultimate") between the levels and the
  endless list, opened by clearing Level 9 Part 3. Lazy Jo flies his saucer (tractor beam pulls coins in)
  or Zirka rides his flying purple bike (a blaster that shoots down missiles); hold to rise. Zappers,
  missiles, lasers; power-ups (magnet, shield, double coins, HYPERDRIVE); ? boxes transform you (mech,
  gravity drive, warp core). Wolf Coins, 24 skins, 9 trails, 8 gadgets and missions live in the game
  (`localStorage`, `javeda.hyperdrive.v1` - on the device for now). To the hub it is an endless level:
  score = metres, `max_rate` 40 m/s, 50 m past your best = a point, its own gold scoreboard tab.
  It was called JUMPRIDE (`jumpride`) for a day; the schema moves those bests over.
  Source: `javeda/hyperdrive` on the desktop-tutorial branch.
- **Online 1v1** (Level 16's Hoops and Level 20's Pass It On, `VERSUS` in the hub, a card each under "Online 1v1"): quick match against
  a real player, open to everyone logged in (so there's someone to play) - guests are asked to log in. Two
  modes: **Live** (`lvl16live`, `?online=live`: same song, same seeded shots, side by side, highest score
  wins) and **H-O-R-S-E** (`lvl16horse`, `?online=horse`: take turns, five letters and you're out); and
  **Pass It On** (`lvl20pass`, `?online=pass` on Level 20: one pattern of lights, play it back and add one, a
  wrong light is a Z, three Z's and you fell asleep; mode `pass`, reports Z's left); and Level 21's **Love Cards**
  (`lvl21cards`, `?online=cards`: one shared bed, take turns, a pair and you go again; mode `cards`, reports pairs) and
  **Snap** (`lvl21snap`, `?online=snap`: the same 48 cards for both, the quicker snap takes the pair - each says how
  quick, both wait for both; mode `snap`, reports points); and Level 28's **GO!** card: **Golf 1v1** (`lvl28golf`,
  `?online=golf`: the same nine holes at the same time, the other ball a ghost; mode `golf`, reports holes x 100 +
  99 - strokes, so level on holes goes to the fewer strokes), **Golf · 3 / 4 players** (`lvl28golf3`, `lvl28golf4`,
  `?online=golf3|golf4`, see below) and **Hockey 1v1** (`lvl28hockey`, `?online=hockey`: one table, the first
  player's game runs it; mode `hockey`, reports rounds). Level 28's golf intro also has Play alone / Online 1v1 /
  3 / 4 buttons: on the hub they post `javeda:play` and the hub opens that one. The level
  page talks to the other player itself over **Supabase Realtime** (broadcast + presence; it makes its own
  client from `/api/config` and the saved log-in): a lobby channel per mode, a room channel per match. No
  bots and no made-up players, ever. When a match ends, each side's level posts `javeda:match` and that
  side's hub calls `javeda_report_match`; the match counts only when both reports say the same (mirrored):
  then a win/loss/draw for both in `javeda_1v1` (one record for every online game: the **Online 1v1** board tab, from the `javeda_1v1_board`
  view), +25 points for a win and +5 each for a draw - from at most 6 matches a day per player and 2 a day
  against the same player. A mismatch is `disputed` and counts for nobody; a match someone leaves has no
  result. Realtime needs nothing switched on: public broadcast/presence channels work with the anon key.
- **Online golf for 3 or 4** (Level 28): each size has its own lobby and the game starts when there are enough real
  players (it says how many are there and waits). Someone who leaves counts 9 strokes on every hole left and the rest
  play on (if everyone else leaves, no result). Each player's level posts `javeda:match` with everyone in it, the holes
  and strokes of each and who left; the hub calls `javeda_report_group`, and the game counts when everyone who stayed
  has reported exactly the same (`javeda_group_matches`; any difference: `disputed`, for nobody). Places by holes, then
  strokes; points with 3: 25 / 10 / 0, with 4: 25 / 15 / 5 / 0 (a shared place earns the place below it); on the
  Online record 1st alone is a win, a shared 1st a draw, the rest a loss. The 6-a-day limit counts these and 1v1s.
- **Invite a friend** (every online card): a private room. The hub makes a code and a link,
  `/javeda/?vs=<online mode>&room=<code>` (Share, Copy, WhatsApp), and opens the level with `&room=<code>`; the four
  online pages put `-room-<code>` in their lobby channel's name, so the same quick match there only finds the people
  with the link. Opening the link offers "Play now" (log in first; the invite is kept in `sessionStorage` through
  the log-in). Switching between online modes inside a level keeps the room. Results count like any online game.
- **Continue** (top of the page): "N of 28 songs cleared" (a song counts when all its parts are) and a button to the
  first level you can play and haven't cleared, after the last one you cleared.
- **The finale.** Clearing every part of all 28 songs (every `javeda_levels` row that isn't endless) sets
  `javeda_players.album_completed_at` (`javeda_album_check`, from `javeda_submit_run` and `javeda_import_guest`):
  a gold 28/28 badge beside the name on every board, the earned picture `complete` (`javeda_avatars.unlock =
  'album'`: cost 0 but not free, and never for sale), the credits (`CREDITS` in the hub; they roll to `lvl28.mp3`
  when the level closes) and the **album marathon** (`marathon`, `MARATHON` in the hub): Part 1 of every song back
  to back, one try each - fail one and the run ends. Score = songs x 1,000,000 + the level scores / 10;
  `javeda_start_run('marathon')` checks the album is done (or a creator), `max_rate` 10,000/s.
- **Daily challenge**: one song's Part 1 a day (Brussels time) for everyone, reached or not; the songs come round
  in a fixed shuffled order (`javeda_daily_level`), so none comes back within 28 days. Its own board
  (`javeda_daily_scores`: the best score that day, empty every day) through `javeda_start_daily` /
  `javeda_submit_daily(score, cleared)`.
  - **Cleared = it stays open.** A clear on a song you hadn't got to yet keeps that song's Part 1 open for you
    (`javeda_unlocks`; a guest keeps it in `javeda.guest.v1` `unlocks` and brings it along at the first log-in via
    `javeda_import_guest`'s `_unlocks`). Once the level is yours to play, the daily run also counts as a normal run
    of it (progress, points, the level board, the album).
  - Its Parts 2-3 (and its endless) then open as usual. **The next song does not**: it waits until you get to the
    kept song the normal way (`early()` in the hub; a locked card says "Get to Level N the normal way first").
    When you do, your earlier clear counts straight away.
- **JAVEDA Hour / JAVEDA Day / JAVEDA Pass (Jo, 2026-12-11): they skip the wait, they never lock anything.** The whole
  game is free if you can finish it: clearing a part opens the next one, for everyone. All three open every part,
  endless and remix, HYPERDRIVE and the marathon straight away: the **Hour** (EUR 0.99) for 1 hour, the **Day**
  (EUR 2.99) for 24 hours, the **Pass** (EUR 9.99) for good. `javeda_settings.pass_on` = all three on sale in the hub.
  **Live since 2026-12-12** (promoted by Jo).
  - **Hour and Day** (`supabase-javeda-time-pass.sql`, also in the schema): `javeda_open(user_id, until)` +
    `javeda_time_buys` (one row per checkout: plan, minutes, `refunded_at`). `javeda_grant_time(user, plan, ref)`
    (service role; the webhook or the return from Stripe, idempotent per checkout) adds the time on top of what's left.
    **A part cleared while the time runs stays open for good**: `javeda_submit_run` puts it in `javeda_unlocks` via
    `'time'` (only when it was locked the normal way; a run that started in time may end up to 15 minutes after it).
    After the time everything else locks again; the song after a kept part waits until you get there (`early()`, like
    the daily-challenge unlocks). `javeda_all_open(uid)` = forever Pass or time running, used by `javeda_start_run`,
    `javeda_submit_run`, `javeda_reached`. A full refund (`javeda_revoke_time`) takes that checkout's minutes off;
    parts already kept stay. Stripe metadata `kind: javeda_time`, `plan: hour|day`; statement suffix `JAVEDA HOUR` /
    `JAVEDA DAY`; the Pay button says it starts right away (no 14-day cancel). Buying while the forever Pass is on the
    account is refused (409). Hub: three choices in the sheet (Day picked), a countdown row on the Continue card
    ("More time"), a toast 10 minutes before the end and one at the end ("Everything you cleared stays yours").
  - **Prizes and codes give the forever Pass**, never time: EVEN/merch codes, weekly/Super prizes, and the prize
    checks (`has_pass`) and `javeda_use_key` only look at `javeda_passes`.
  - **The Pass: two ways in.** EUR 9.99 once through Stripe Checkout (`/api/javeda/pass/checkout`; back on the hub with
    `?pass=done&session_id=...`, which calls `/api/javeda/pass/confirm`; the webhook grants it too, whichever is
    first, via `javeda_grant_pass`, service role only) - or a code (`javeda_redeem`) from **EVEN** or **merch**: the
    same Pass. Codes (`javeda_codes`) can be shared (`max_uses`, none = no limit), expire (`expires_at`) and be
    switched off; one use per account, 10 tries an hour. Creators make and manage them (`javeda_make_code`,
    `javeda_codes_list`, `javeda_code_set`; the hub's **Pass codes**). The Pass itself is a row in `javeda_passes`
    (source `stripe` / `even` / `merch` / `gift`).
  - **A full refund takes it away** (`charge.refunded` in the webhook, that checkout's row only, what was played
    stays); the old return link and webhook retries don't bring it back, because the charge is asked first. A partial
    refund keeps it. A Pass from a code isn't touched. Chargebacks aren't handled: remove the row by hand.
  - **Enforced** in `javeda_submit_run` and `javeda_start_run`: "level locked" unless you cleared the level before
    it, or have a Pass, or are a creator. `javeda_import_guest` keeps the chain (a guest has no Pass).
  - **The hub**: while it's on sale, a locked part keeps its lock text and gets a small lightning button; the Continue
    card has a Pass row, which also leads a Pass holder to the marathon. It never opens by itself.
  - **Still earned by playing:** points, pictures, the album badge, Zirka's bike. Never points or random rewards for
    money.
- **Where players get stuck** (creators only, a button on the Continue card): `javeda_level_stats()` - per level,
  how many could play it, tried, cleared, are stuck (tried, never cleared) and runs per clear. Creators' own runs
  are left out; guests aren't in it.
- **Players & downloads** (creators only, a button on the Continue card): `javeda_creator_overview()` - every
  player with an account, newest first, with their email, points, parts cleared, when they joined and last played
  and whether they have the app; and the app downloads: every install counts once (`javeda_app_devices`, a random
  id the app keeps in `localStorage` `javeda.device.v1`, the kind of device, nothing else), split iPhone / Android /
  computer, new this week and opened this week. The hub reports it with `javeda_app_seen` on the browser's
  `appinstalled` (Android, computers) and on every open from the home screen (an open counts once per half hour;
  an iPhone app has its own storage, so it counts from its first open). Counted from 2 November 2026.
- **JAVEDA news by email** (opt-in, never ticked for them): a box when an account is made (kept for an hour on the
  phone in `localStorage` `javeda.newsWish`, for Google log-in, and in the sign-up data `javeda_news`, for an email
  confirmed elsewhere; applied once the player exists, the sign-up data only for a new player) and one in the
  profile to switch it on or off (`javeda_set_news`). `javeda_news` keeps who said yes and since when; a player
  reads only their own row. Players & downloads shows a **news** tag and a count, and **Copy news emails** copies
  only theirs (for Bcc). Every news email should say how to stop: profile > Email me JAVEDA news.
- **Notifications** (Web Push; an iPhone only has them in the installed app): "today's challenge is up" (once a day
  at 8:00 on the phone's own clock; the song is the one up then, as the challenge itself changes at midnight in Brussels) and "someone beat your score" (a level's board or today's; at most one every 6 hours a player, none between 22:00 and 8:00 on the phone's clock,
  "N more" when several). They start on in the installed app: its first tap brings up the phone's own question, once
  (nothing can switch them on without it; a permission already given needs no question), and turned off stays off.
  Elsewhere the 🔔 on the daily card; on or off as two boxes in the profile ("beaten" needs a player). The phone's push address and what it wants go to
  `javeda_push_set` (both off: `javeda_push` forgets the phone); the wish is kept in `localStorage` `javeda.push.v1`
  and saved again at start and after logging in or out (the player, the language). Triggers on `javeda_progress`
  and `javeda_daily_scores` queue the players a new best passes (`javeda_push_queue`); pg_cron calls the
  `javeda-push` edge function every 5 minutes, which sends the queue and the daily one and forgets phones that are
  gone. `sw.js` shows them; a tap opens `#board=<level>` / `#daily`. The VAPID public key is in index.html, the private
  one a Supabase secret: setup in `supabase/functions/javeda-push/README.md`.
- **Search engines.** The hub page has a canonical URL and JSON-LD (a VideoGame and a MusicAlbum, both by the
  MusicGroup Lazy Jo with his Spotify artist page and Instagram @lazyjo_ as `sameAs`). The site root has a real
  `robots.txt` and `sitemap.xml` (the home page and /javeda/) in `client/public`; before, both paths returned the
  Studio's page. Google Search Console (Jo's account) is what gets it crawled quickly: submit the sitemap there.
- **Delete my account** (the profile, logged-in players but creators): asked a second time, then
  `javeda_delete_account()`. A JAVEDA login is a Lightning Wolves login: when it's also used for the Studio or the
  Wolf Hub (a paid plan, or any row of theirs in those tables) only the JAVEDA player goes (everything JAVEDA hangs
  off `javeda_players`) and the login stays; otherwise the login itself is deleted (`auth.users`, and everything
  with it). The app install stays counted, without them. The hub logs out on that phone.
- **Share cards**: after a clear or a new best (and the marathon, the finale, a daily best) a Share button makes a
  1080x1920 picture in the browser (the level's colours, the score, your picture and name, the link) and shares it
  (phones) or shows it to save.
  **Instagram Story** and **TikTok** buttons: a web page can't open those apps with a picture in it, so the link goes
  on the clipboard first (for the story's Link sticker, or the caption) and the phone's share list opens with the
  picture only (pick Instagram > Story, or TikTok); a hint under the buttons says so. On a computer the picture is
  saved instead, to post from the phone.
- **Sound.** Two round buttons beside the way out over every level: the song on/off and the game's own sounds
  on/off. The choice is kept for every level (`localStorage` `javeda.sound.v1`) and also mutes the credits song.
  `sound.js`, loaded by every level, does it without touching the levels: it mutes whatever `new Audio(...)` makes
  (the song keeps playing, so the beat stays in time) and puts a gate between each Web Audio context and the
  speakers; the hub tells an open level at once (a `javedaSound` message).
- **Rides.** Clearing Level 2 Part 2 earns Zirka's bike: the hub opens Level 1 with `?rides=bike` and
  the level shows a Saucer / Zirka's bike picker. Creators always get it.
- **Points** come from playing only (never from streaming): up to 40 per run for the score, +50 to +100 per clear, plus
  a first-clear bonus (300 to 600), +25 for an online win; Endless and Remix only for a new best. Clearing the whole album once
  is about 27,000. `points` is what's left to spend, `points_earned` is everything ever earned and is what the Points board shows,
  so buying a picture doesn't cost you your place.
  **Explained to players (2026-12-17, Jo: "make it understandable"):** "How scores and points work" under the Scoreboard
  heading opens `#howSheet` (score vs points, stars, the per-run numbers, an example), in all 10 languages; after a run the
  points toast shows where they came from ("25 from your score · +50 for clearing it · +300 first clear"): `pointsWhy` in the
  hub reads `javeda_levels` once (public) and only shows it when the parts add up to the server's `earned`. Change a level's
  `clear_points` / `first_clear_points` ranges and the sheet's "+50 to +100" / "+300 to +600" lines must follow.
- **Profile pictures** (100, sheet tabs Yours / Points / Levels / Daily): 4 free, 30 bought with points (`javeda_buy_avatar`, 1,000 to 25,000:
  215,500 for all, so the album pays for about the first 12), 39 earned by levels (`unlock`: `song:N` every part of a song, `parts:N`, `remix:N`, `endless:N`, `album`),
  27 earned by the daily challenge (`days:N`, `streak:N` in a row, `wins:N` a finished day first with at least 2 players, `podium:N` top 3 with at least 4).
  `javeda_unlock_met` is the rule, worked out each time from progress and the daily scores (`javeda_stats_of`); the page only shows it, from `javeda_my_stats`.
  A new picture: a row in `javeda_avatars` and a file in `avatars/`.
- **The QR code** points at `/javeda/#app`, which opens the "Put JAVEDA on your phone" sheet at once. Keep that address working: the code is printed on things. An Android phone that can install gets a one-tap button in the sheet, the moment it says so.
- **50 downloads pop-up** (`#msSheet`, `msShow`/`msBoot`, Jo 2026-12-21): once per device (`javeda.ms.dl50`), when the challenge goal
  (`chGoal().dl`) has reached `MS_AT` = 50 and the Monthly isn't open yet; not on a pack link, not offline, waits while a level or sheet is open.
  Picture `fans/50-downloads.webp` (Jo + crowd) at the bottom, so the crowd points up at the message (Jo). Everyone: "We hit 50 downloads 🔥" + "Coming soon: the monthly challenges". Signed in:
  "Let's go" + Share JAVEDA; a guest: "You need a free account to play them" + **Create a free account** (opens the login) + Not now, and the
  account nudge (`acnShow`) waits for the next visit. **Let's go** (signed in) scrolls to the Monthly card and lights up its counts, Invite and
  "Tell me when it opens" (`chNews`: while the Monthly is locked, a signed-in player without news gets the button = `javeda_set_news` on,
  then "We'll email you when it opens."). Jo: no "practise" button, the month itself is enough practice. When the Monthly opens,
  send the news email to everyone with news on. `?ms50` shows it again on this device (preview). Next milestone: copy the block with a new key.
- **Rows that slide** (`class="hs"`: the scoreboard tabs, its level numbers on a phone and parts, the creator row): one line, soft edge where there is more; a phone swipes, a computer rolls the wheel or drags. Fill a box holding them with `hsPut`, so they stay where they were slid to.
- **Stars** (only in the hub, nothing in the database): every scoring game counts differently, so a score alone
  says little. A cleared part gets 1 star, 2 at half a great run and 3 for a great run (`GREAT` in the hub, one
  number per part: a bit under the best a person was measured at; from Level 15 on, about three quarters of what a
  bot made, less where the bot is far quicker than a hand). They show on the part's tile (gold the ones you have,
  "next star at" on hover), as "N of 165 stars" on the Continue card, in the message after a clear (with what the
  next star needs) and big on the share card. Endless and online have none. Once real players' scores come in,
  tune `GREAT` against `javeda_progress` (the cleared bests per level).
- **Safety.** Every `javeda_*` table can be read by anyone (the scoreboard is public)
  and written by no one directly; all changes go through the `SECURITY DEFINER`
  functions, which clamp scores to each level's `max_score`, refuse runs closer than
  10 s apart, and lock the player row so double taps can't double-spend. Scores are still
  reported by the browser, so a determined cheater could post a capped high score; the
  caps keep that bounded.

## Level ⇄ hub messages

The hub opens a level in a full-screen frame with `?hub=1` (plus `&part=N`, `&endless=1` or
`&remix=1`). Opened without `hub=1`, a level behaves exactly as standalone. Inside the
hub, the level posts to `window.parent` (same origin only):

| message | when |
|---|---|
| `{type:"javeda:start", level}` | a run began (the hub only acts on it for endless levels) |
| `{type:"javeda:result", level, cleared, score, ...}` | once per finished run, win or lose |
| `{type:"javeda:next", level}` | the player tapped "Next level" |
| `{type:"javeda:menu"}` | the player asked to go back to the level list |
| `{type:"javeda:match", level, match, mode, opponent, my, their}` | an online 1v1 ended (both scores; H-O-R-S-E: letters left) |
| `{type:"javeda:match", level, match, mode, players, seat, place, holes, strokes, left}` | an online golf game for 3 or 4 ended (everyone in seat order) |
| `{type:"javeda:play", level}` | the level asked the hub to open another way to play the same song (Level 28's golf: alone / 1v1 / 3 / 4) |

## Adding a level

1. Put the level page in `levels/` and make it post `javeda:result` (and `javeda:next`)
   when `?hub=1` is set.
   Load `../touch.js` and `../sound.js` before the level's own code, and play the song with
   `new Audio(...)` and the sounds through an `AudioContext`, so the sound buttons reach both.
2. Add it to `LEVELS` in `javeda/index.html` (id, number, title, `requires`, `src`, blurb, art).
3. Add a row to `javeda_levels` in `supabase-javeda-schema.sql` (cap, points) and re-run it.
4. Add a `<id>_best` column to the `javeda_board` view if it should get its own
   scoreboard tab, and a tab in `TABS`.
5. **The song does not go in `levels/`.** Level songs live in the public Supabase Storage
   bucket `media` at `javeda/lvlN.mp3` (192 kbps MP3), not in the deploy: on Vercel Hobby
   every deployment counts against 10 GB, and the songs alone were ~35 MB a deploy. A level
   plays it with `const SONGS = "https://wjvvkffroujkhbisxnab.supabase.co/storage/v1/object/public/media/javeda/";`
   and `new Audio(SONGS + "lvlN.mp3")`. Uploading needs the service-role key, so it is done
   from Jo's PC (Claude there fetches the key from the Supabase CLI login; never paste keys).
   Never commit an `.mp3` to `client/public`.

Levels 1 and 2 come from the JAVEDA folder on Jo's L: drive (and the
`claude/amazing-mccarthy-pvr6xv` branch of LazyJo/desktop-tutorial, `javeda/im-lost` and
`javeda/somebody`). `levels/im-lost.html` and `levels/somebody.html` are those files wrapped in a
`<!doctype html>` page; copy them over when a level changes.

Level 9 OUBLIE-MOI used to be the original JAVEDA game (`javeda.html`, a 2D side-scroller with
the songs embedded; it opened after Level 2). It is rebuilt in 3D as `oublie-moi.html` with three
parts, opens after Level 8 now, and the old page is gone from the site (it is in git history and
on Jo's L: drive). Its `lvl9` scores from the old game stay on the board until beaten.

Level 2 used to be the old JAVEDA game's Level 2 (`javeda.html?level=lvl2`). Its scores were on
the same scale (a strong clear is roughly 40k-75k, capped at 90k in the page and 95k in the
database), so the `javeda_levels` row did not need to change.

## True Fans → Lazy Jo's Universe (2026-11-23)

The **True Fans** buttons (follow row, the Level 14 "Become a True Fan" card, the album card and every
level page) now open Lazy Jo's Universe (`LINKS.universe` = `/lazyjo/?src=javeda`) instead of EVEN.
**Own this song (2026-12-15):** every song level's end screen has one button first in `#outs`, in the song's cover colours: cover + "Own this song" + title + price (`€0.99+` = pay what you want). It links to `/lazyjo/?single=<id>&own=1&src=javeda-own`: the Universe skips the email gate for that visit (doesn't mark the device as a fan; Stripe takes the email) and flies straight to the song with Buy ready. `javeda/own.js` (loaded by every level, in the service worker shell) reads `/javeda/own-songs.json`, made at build time from `src/lazyjo/singles.json` by a plugin in `client/vite.config.ts`: a song with `forSale: false` gets no button by itself, so it appears once its WAV is up; I'm Lost (the gift) gets "Free gift · with any song you buy". Level file name = Universe id (`OWN_LEVEL` maps zirkas-ride → somebody; hyperdrive/swarmfall have none). Not in the store apps. Words in all 10 languages (i18n-levels.js + lang/*.js).
**Own counter (2026-12-15):** the creator panel (Players & downloads → "Own this song") shows per song: taps (the Universe opened by the button, once per song per visit: `countOwnTap` in `src/lazyjo/shop.ts` → `POST /api/lazyjo/own-tap` → `javeda_own_tap`, service role only, id checked against the catalogue) and purchases made in that visit with the money. The Universe keeps the link's `?src=` for the visit (`lj-src`) and sends it with the checkout (Stripe metadata `src`), `recordLazyjoPurchase` saves it in `lazyjo_purchases.src` (without it until the SQL has run). SQL: `supabase-javeda-own-counter.sql` (`javeda_own_days`, the `src` column, `javeda_own_stats()` for creators); until it runs the panel says so.
**Zirka's packs (2026-12-07):** every Poké-Monde mystery pack holds Lazy Jo's French JAVEDA card; its QR opens
`/javeda/?src=poke-monde&key=ZIRKA-7K3Q`. The hub keeps the key for the visit (sessionStorage `javeda.packKey`, removed from the
address), shows Zirka's welcome sheet (`#packSheet`: log in, then `javeda_redeem`) and gives **5 song keys** (not the Pass: Jo
didn't want all 28 open; `javeda_badge_codes.keys`, added to `level_keys` like invite keys, spent with 🔑 on any locked song) + the
⚡ PACK OPENER badge (`javeda_badge_codes`, `javeda_name_badges`; a player with the Pass already gets just the badge). One shared code, 500 uses
(`UPDATE javeda_codes SET max_uses = ... WHERE code = 'ZIRKA7K3Q'` for more). SQL: `supabase-javeda-pack-opener.sql` (**ran in prod 2026-12-11**). Not in the store apps. The pack is French only for now: someone who came in from the card plays in French for the whole visit (`fromPack()` in i18n.js, sessionStorage `javeda.packFr`) unless they already picked a language.
The sheet has one unticked news box: JAVEDA news (`javeda_set_news`) + Lazy Jo's fan list (`/api/lazyjo/fans`, source `javeda-pack`;
a guest's tick is kept in sessionStorage `javeda.packNews` until they log in). Pack colour: toxic lime (Jo's pick), the `--pk-*` variables on `:root`. In the creator
Players list a player who used the key has a `zirka` tag (`javeda_creator_overview` → `pack`), a "From Zirka's pack" tile, and
the search "zirka" lists them.

**EVEN stays** only where JAVEDA Pass codes are concerned ("No code? EVEN", the EVEN code kind):
the Universe doesn't issue Pass codes. In the store apps (`?src=play` / `?src=appstore`) both
`data-link="even"` and `data-link="universe"` links are removed (report.js + the `.vfollow` STORE
line) — the stores want their own payment for anything sold outside them.


## Lazy Jo supporters (Universe buyers, 2026-11-24)

Someone who **bought a song in Lazy Jo's Universe** and plays JAVEDA with an account on the **same, confirmed email**
is a supporter: a purple **⚡ SUPPORTER** chip next to their name on every board and in the chat (`supBadge`, the list
comes from `javeda_supporters()`: usernames only), and **always in every Super** (`javeda_challenge_in` has one extra
rule). A full refund takes it away (`lazyjo_purchases.refunded_at`, set by the `charge.refunded` webhook). The Monthly
is unchanged. The data link is `lazyjo_purchases` (written by server.js from the Universe thank-you page and the
webhook); no code is shared between the two products. SQL: `supabase-lazyjo-supporters.sql` — run it once, and again
after any re-run of `supabase-javeda-schema.sql` (that file's `javeda_challenge_in` has no supporter rule).

**Ties on the boards (Jo, 2026-11-24):** on an equal score the player with more badges is higher: the badges of their
profile (`badgesGot` from `javeda_badges`, fetched only for tied players, once per visit, then the board redraws) plus
⚡ SUPPORTER; with the same number the board's own order stays (who got there first). Done in the hub's `boardRows`
(`badgeCount`, `askBadges`). **Challenge boards keep their published rule** ("on a tie, whoever got there first is
ahead"), because prizes depend on it.

**Chat keeps the newest 100 (Jo, 2026-11-24):** messages no longer go after 30 days; when the 101st comes in the
oldest goes (`javeda_chat_send`), the chat shows the newest 100 and old messages can still get reactions
(`supabase-javeda-chat-keep100.sql`, same functions as in `supabase-javeda-schema.sql`).

**Creator devices aren't visitors:** a phone/computer where a creator has been logged in sets
`localStorage["javeda.creatorDevice"]` and never counts in "Where visitors come from" (`LINK`, `linkFlush`). The
`lazyjo-universe` counter was Jo's own testing; reset it with
`DELETE FROM javeda_link_days WHERE src = 'lazyjo-universe';` (one-off, already done if CLAUDE.md says so).

**My Fault reel card (2026-11-28):** a one-time fan card (`fanCard("reel")`, `FAN_REEL` in `index.html`) for app users only
(`STANDALONE`, incl. store builds) until 2027-01-01: the "judged live on stream" Instagram reel, poster `fans/myfault-reel.jpg`.
First in the catching-up cards, shown once per phone (`javeda.fans.v1` → `c.reel`), respects the one-card-a-day rule.

**Universe fans in the creator panel (2026-11-29):** creator button "Universe fans" (`openUFans`, sheet `#ufans`) lists the
Lazy Jo's Universe email list read-only via `javeda_universe_fans()` (`supabase-javeda-universe-fans.sql`, creators only:
email, name, source, confirmed/waiting/unsubscribed, songs bought). "Copy confirmed emails" copies only double-opt-in,
not-unsubscribed fans. Same data as the main site's admin page → Fans tab (which also sends with the unsubscribe link).

**Level 21 Part 1 easier (2026-11-29, Jo: "too hard, hearts run out too fast"):** Love Cards on its own (`LC_STORY`: not
online, not endless/remix) now (A) shows the bed's time — a bar under PAIRS + "· 24S", red in the last 5 s; (B) shows the
whole bed face up first ("LOOK!", 2–3 beats, taps wait); (C) gives ×1.4 time; (D) a time-out costs a heart but keeps the
same bed with +10 s; (E) two beds cleared in a row give a heart back. The how-to/tip/HUD texts are translated in all 8
languages (i18n-levels.js + lang/*.js). Endless, remix and the 1v1 are unchanged.

**German (2026-11-29):** JAVEDA has a 10th language, **Deutsch** (`de`): `lang/de.js` (same keys as it.js: S, HTML, P, HP;
translated by section, checked for #, tags, entities and $-tokens), `i18n.js` (LANGS, PACKED, locale de-DE), `index.html`
(`APP_TXT.de`, `CARRY_TXT.de`), push words in `supabase/functions/javeda-push/index.ts` and the `de` code allowed in
`javeda_push_set` (`supabase-javeda-push-de.sql`, also in the schema). Terms: Challenge, Bestenliste, Endlos, Ufo,
"Hol dir die App", informal "du". **A new English text in the game needs a de.js entry too**, like it/tr/ja/zh/tw.

**Level 21 Part 2 (Snap) easier (2026-11-29, Jo: too hard when the beat drops):** on its own (`SN_STORY`: not online,
not endless/remix): (A) a late tap still takes the pair up to 0.25 s after the next card lands (`SN_GRACE`, `s.prev`,
`missPrev`); (B) no look-alikes (DECOY) in the hooks; (C) a pair let by in a hook only costs the combo, no heart (a snap on
no pair still does); (D) every 8 snaps a heart back; (E) the phone camera comes closer (cards ~30% bigger). Texts in all
10 languages. The hooks keep their 8ths.

**Level 29 LIFE BE MOVING QUICK (preview, 2026-11-30):** `levels/life-be-moving-quick.html`, a single that isn't on the album,
in the world of its cover (Rotterdam at sunset, the Erasmus bridge, Jo from behind on the quay, taped polaroids). You are the saucer (Jo: "the original idea is always the UFO"): its beam is the viewfinder in Part 1, it flies the lanes in Part 2. Grid from
the master: 143.55 BPM, first beat 0.906 s, END_AT = bar 89. **Part 1 · Catch the Moment** (`lvl29`): a camera roll, one
frame a beat; tap when a moment is in the viewfinder (on the beat = perfect, the hooks double); a moment let by = a heart;
every 12 kept = a heart back; rare gold "saucer" moment; at the end a 1080×1350 **collage** of the polaroids you kept
(Web Share / Save). **Part 2 · Slow It Down** (`lvl29b`, `?part=2`): run the quay in 3 lanes, dodge clocks/phones/pages/
NO TIME signs, grab polaroids (every 10 = a heart back); HOLD **SLOW** (or Space/Shift/S): `song.playbackRate = .5` with
pitch drop, the game follows the song's time, the meter drains in real time and fills +5% a beat. The free lane walks one
lane at a time. Both cleared by a bot at normal speed. Song: `media/javeda/lvl29.mp3`, uploaded from Jo's PC with
`node scripts/upload-level-song.js "<wav>" 29`. **Not wired yet** (waiting for Jo's OK): hub LEVELS entries, the
`javeda_levels` rows (lvl29/lvl29b, max scores from the bot: ~87k / ~26k), the translations, the Universe track number.

## Season events: from 14 songs cleared (Jo, 2026-12-02)

The season events (event card, advent calendar, event board tab, the event's picture and badge) are only for players who've
cleared 14 of the 28 songs: `EVENT_SONGS` / `evOpen()` in `client/public/javeda/index.html` (creators always see them).
The server agrees once `supabase-javeda-events-14.sql` has run (also appended to `supabase-javeda-schema.sql`):
`javeda_event_run` counts a run for an event only from 14 songs (`javeda_songs_done`), `javeda_advent_open` refuses before.
Prizes stay as they were: #1 a discount code for Lazy Jo's merch shop (Lazy Jo adds it with `javeda_event_codes`), the top 3
a key each, 5 days played = the event's saucer picture, 5 clears = its badge, the second weekend pays double points.
Home order (same day): today's challenge, then Continue, then Start here, then the rest (`#now` / `#nowMore`).

**#1 looks (Jo 2026-12-30):** the Points board's #1 gets the "Lightning" row (`champRow()`, css `.board li.one`: gold+cyan light runs round the row, pulsing picture, "⚡ CHAMPION"); a Monthly challenge's #1 gets the "Champion card" stage above its list (`champCard()`, css `.champ`: gold rays, spinning gold ring, crown, sparkles; "#1 · IN THE LEAD" while it runs, "#1 · CHAMPION" when over; the list goes on from #2 via `boardRows(..., start)`). Other boards keep the plain #1 (Jo: only Points). Both words are in all 11 languages.
