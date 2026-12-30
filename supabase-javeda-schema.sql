-- ═══════════════════════════════════════════════════════════════════════════
-- JAVEDA (lightningwolves.studio/javeda) — players, level progress, profile
-- pictures, points and the scoreboard.
-- Run this in Supabase > SQL Editor. Safe to re-run (IF NOT EXISTS guards,
-- seeds upsert).
--
-- Shape of it: every table is readable by everyone (the scoreboard is public,
-- signed in or not) and writable by nobody directly. Everything a player can
-- change goes through the javeda_* functions at the bottom, which run as
-- SECURITY DEFINER and check the rules themselves - so points, unlocks and
-- level progress can only move the way those functions allow.
-- A player is a Lightning Wolves account (auth.users): the same login as the
-- Wolf Hub.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Levels ─────────────────────────────────────────────────────────────────
-- `requires` is the gate: a level opens once the level it names is cleared (a song's Part 1 opens the next song's Part 1) -
-- and, when requires_score is set, scored at least that much there too.
-- max_score is a sanity cap on what a client may report, just above each
-- level's real ceiling (Level 1 and Level 2 Part 2 ~3.5k; Level 2 up to 90k; Level 9 ~140k,
-- set by its x8 combo). A "Part 2" is a bonus level: it needs its Part 1 cleared, and
-- nothing after it needs it. score_per_point turns a score into points so that a strong
-- clear earns the 40-point per-run maximum in javeda_submit_run.
CREATE TABLE IF NOT EXISTS javeda_levels (
  id                 TEXT PRIMARY KEY,
  num                INT  NOT NULL,
  title              TEXT NOT NULL,
  requires           TEXT REFERENCES javeda_levels(id),
  max_score          INT  NOT NULL,
  score_per_point    INT  NOT NULL,
  clear_points       INT  NOT NULL,
  first_clear_points INT  NOT NULL,
  sort               INT  NOT NULL
);
ALTER TABLE javeda_levels ADD COLUMN IF NOT EXISTS requires_score INT NOT NULL DEFAULT 0;
-- Endless levels (the gold Endless list: every part of a song with no end, id + "x", and
-- the song's remix of all its parts, lvlNr; a part's endless opens once that part is
-- cleared, the remix once all the song's parts are) have no end and no top score: they are for the scoreboard. A run
-- has to be started with javeda_start_run, and its score may be at most max_rate per
-- second of real time since then. Only a new best earns points (see javeda_submit_run).
ALTER TABLE javeda_levels ADD COLUMN IF NOT EXISTS endless  BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE javeda_levels ADD COLUMN IF NOT EXISTS max_rate INT NOT NULL DEFAULT 0;

INSERT INTO javeda_levels (id, num, title, requires, requires_score, max_score, score_per_point, clear_points, first_clear_points, sort) VALUES
  ('lvl1', 1, 'I''M LOST',   NULL,   0, 4000,   100, 50, 300, 1),
  ('lvl2', 2, 'SOMEBODY',    'lvl1', 0, 95000,  2000, 50, 300, 2),
  ('lvl2b', 2, 'ZIRKA''S RIDE', 'lvl2', 0, 4000, 100, 50, 300, 3),   -- Level 2 Part 2, scored like Level 1
  ('lvl3', 3, 'MY HEART',    'lvl2', 0, 12000, 250, 50, 300, 4),     -- Explore: time + petals, ~11k at best
  ('lvl3b', 3, 'LIGHTS OUT', 'lvl3', 0, 16000, 400, 50, 300, 5),     -- Level 3 Part 2, ~15.5k at best
  ('lvl3c', 3, 'HEARTBREAK', 'lvl3b', 0, 20000, 450, 75, 400, 6),    -- Level 3 Part 3, ~18.5k at best
  ('lvl4', 4, 'ROLLERCOASTER', 'lvl3', 0, 110000, 2500, 50, 300, 7),  -- music game: a perfect run is 100,900
  ('lvl4b', 4, 'FULL SPEED',  'lvl4', 0, 175000, 4000, 50, 300, 8),     -- 163,300 perfect
  ('lvl4c', 4, 'NO BRAKES',   'lvl4b', 100000, 145000, 3500, 75, 400, 9), -- free flight, 134,500 perfect; opens at 100,000 in Part 2
  ('lvl5', 5, 'FEEL LIKE THAT', 'lvl4', 0, 30000, 500, 50, 300, 10),  -- fireflies to the lamps: ~20k for a quick clear
  ('lvl5b', 5, 'MOTH NIGHT',  'lvl5', 0, 30000, 500, 50, 300, 11),     -- Level 5 Part 2
  ('lvl5c', 5, 'STAY LIT',    'lvl5b', 0, 30000, 500, 75, 400, 12),    -- Level 5 Part 3: the lamps burn down
  ('lvl6', 6, 'NO REST/NO WORK', 'lvl5', 0, 50000, 1000, 50, 300, 13), -- Island Hopper: ~39k for a clean run
  ('lvl6b', 6, 'CRAB NIGHT',  'lvl6', 0, 90000, 2000, 50, 300, 14),     -- Level 6 Part 2: hold the arch, ~60k
  ('lvl6c', 6, 'SURF THE SUNSET', 'lvl6b', 0, 30000, 600, 75, 400, 15), -- Level 6 Part 3: ~20k
  ('lvl7', 7, 'JOURNEY',     'lvl6', 0, 90000, 2000, 50, 300, 16),     -- shield the planets, launch to the next: ~64k
  ('lvl7b', 7, 'METEOR SHOWER', 'lvl7', 0, 100000, 2000, 50, 300, 17), -- Level 7 Part 2: ~69k
  ('lvl7c', 7, 'THE LONG WAY HOME', 'lvl7b', 0, 130000, 3000, 75, 400, 18), -- Level 7 Part 3: ~94k
  ('lvl8', 8, 'MYSELF',      'lvl7', 0, 100000, 2000, 50, 300, 19),    -- Petal Rain: ~85k
  ('lvl8b', 8, 'THE STEM',   'lvl8', 0, 40000, 800, 50, 300, 20),      -- Level 8 Part 2: ~33k
  ('lvl8c', 8, 'MY SHADOW',  'lvl8b', 0, 30000, 600, 75, 400, 21),     -- Level 8 Part 3: ~24k
  ('lvl9', 9, 'OUBLIE-MOI',  'lvl8', 0, 260000, 6000, 75, 500, 22),    -- rebuilt in 3D: Night Flight, ~220k with every heart
  ('lvl9b', 9, 'ROOFTOP RUN', 'lvl9', 0, 120000, 3000, 75, 400, 23),   -- Level 9 Part 2: ~92k
  ('lvl9c', 9, 'THE KING',   'lvl9b', 0, 80000, 1800, 100, 600, 24),   -- Level 9 Part 3: the King falls, ~57k with the gadgets
  ('lvl10', 10, 'GOING CRAZY', 'lvl9', 0, 70000, 1200, 75, 500, 25),  -- Freefall down the towers: ~45k with every heart (1:43 of the song)
  ('lvl10b', 10, 'RUSH HOUR', 'lvl10', 0, 80000, 1200, 75, 400, 25),  -- Part 2: faster, the holes slide, 2 hearts: ~51k for the bot
  ('lvl11', 11, 'LA NIGHT',   'lvl10', 0, 110000, 1200, 75, 500, 26),  -- Street Race: ~77k for P1 with every heart (3:03 of the song)
  ('lvl12', 12, 'NEED MORE TIME', 'lvl11', 0, 100000, 1200, 75, 500, 27),  -- Pendulum Swing: ~50k with every heart (3:25 of the song)
  ('lvl13', 13, 'YOU READY?', 'lvl12', 0, 40000, 450, 75, 500, 28),  -- Light Trails on the rug: ~16-25k (2:06 of the song)
  ('lvl14', 14, 'LA VIBE',    'lvl13', 0, 90000, 1000, 75, 500, 29),  -- Ice Breaker in the cup: ~43k with every heart (2:30 of the song)
  ('lvl15', 15, 'GHOST',        'lvl14', 0, 270000, 3000, 75, 500, 30),  -- Haunted Windows: ~128k for a bot that taps every ghost (3:22)
  ('lvl16', 16, 'PEACE INSIDE', 'lvl15', 0, 350000, 4000, 75, 500, 31),  -- Hoops in the white sky: ~169k for a bot that makes nearly everything (2:48)
  ('lvl17', 17, 'TRUE FIGHTER', 'lvl16', 0, 95000, 1000, 75, 500, 32),  -- Island Blocks: ~44k for a bot that stacks well and drops on the beat (3:04)
  ('lvl17b', 17, 'TARGET ROWS', 'lvl17', 0, 320000, 3000, 75, 300, 33),  -- Part 2: ~149k for a bot that hits 19 targets (6 to clear it)
  ('lvl18', 18, 'ISSUES',       'lvl17', 0, 450000, 4000, 75, 500, 34),  -- Unblock: ~209k for a bot that solves every car park in a few seconds (3:00)
  ('lvl18b', 18, 'LIGHT LINK',  'lvl18', 0, 1100000, 7000, 75, 300, 35),  -- Part 2: ~520k for a bot that knows every mirror; a person is far slower
  ('lvl19', 19, 'STAY UP',      'lvl18', 0, 120000, 1200, 75, 500, 36),  -- Pad Memory: ~54k for a bot that plays every pattern back on the beat (2:31)
  ('lvl20', 20, 'STAY UP 2',    'lvl19', 0, 100000, 1000, 75, 500, 37),  -- Pass It On: ~45k for a bot that plays every pattern back on the beat (2:43)
  ('lvl21', 21, 'BLIND LOVE',   'lvl20', 0, 130000, 1300, 75, 500, 38),  -- Love Cards: ~59k for a bot that remembers every card (2:57)
  ('lvl21b', 21, 'SNAP',        'lvl21', 0, 120000, 1200, 75, 300, 39),  -- Part 2: ~58k for a bot that snaps every pair
  ('lvl22', 22, 'SPACE KID',    'lvl21', 0, 240000, 2400, 75, 500, 40),  -- Planet Match: ~100k for a bot that takes the first swap it sees, one a beat (2:50)
  ('lvl22b', 22, 'RAINBOW SORT', 'lvl22', 0, 100000, 1000, 75, 300, 41),  -- Part 2: ~44k for a bot that knows the shortest way
  ('lvl22c', 22, 'STAR PEAKS',   'lvl22b', 0, 80000, 800, 75, 300, 42),  -- Part 3: ~33k for a bot that plays the first card that fits
  ('lvl23', 23, 'FALL IN LOVE AGAIN', 'lvl22', 0, 170000, 1700, 75, 500, 43),  -- Heart Pop: ~78k for a bot that tries every angle, a shot a beat (3:21)
  ('lvl23b', 23, 'LOVE WORDS',  'lvl23', 0, 300000, 3000, 75, 300, 44),  -- Part 2: ~143k for a bot that finds a word every other beat
  ('lvl23c', 23, 'HEART MERGE', 'lvl23b', 0, 90000, 900, 75, 300, 45),  -- Part 3: ~39k for a bot that takes the slide that merges most
  ('lvl24', 24, 'DOWN FOR ME', 'lvl23', 0, 60000, 600, 75, 500, 46),  -- Sunset Swap: ~27k for a bot that puts a square in its place every other beat (2:29)
  ('lvl25', 25, 'REAL LOVE',    'lvl24', 0, 170000, 1700, 75, 500, 47),  -- Heart Flow: ~77k for a bot that links a pair a beat (2:52)
  ('lvl25b', 25, 'CRAB SWEEPER', 'lvl25', 0, 45000, 450, 75, 300, 48),  -- Part 2: ~20k for a bot that digs a safe mound a beat
  ('lvl25c', 25, 'STARLIGHT',   'lvl25b', 0, 120000, 1200, 75, 300, 49),  -- Part 3: ~57k for a bot that knows the taps
  ('lvl25d', 25, 'SHELL SUDOKU', 'lvl25c', 0, 66000, 660, 75, 300, 50),  -- Part 4: ~30k for a bot that places a picture a beat
  ('lvl26', 26, 'LIFESTYLE CRAZY', 'lvl25', 0, 130000, 1300, 75, 500, 51),  -- Neon Pinball: ~59k (table 2) for a bot that flips when the ball is out along a flipper (3:12)
  ('lvl26b', 26, 'SPEAKER PUSH', 'lvl26', 0, 66000, 660, 75, 300, 52),  -- Part 2: ~30k for a bot that takes the shortest way, a move a beat (13 floors)
  ('lvl27', 27, 'BE ALRIGHT', 'lvl26', 0, 100000, 1000, 75, 500, 53),  -- Untangle: ~45k (8 flocks) for a bot that puts a bird where it belongs every beat (1:30)
  ('lvl27b', 27, 'BIRD CODE', 'lvl27', 0, 22000, 220, 75, 300, 54),  -- Part 2: ~10k (6 codes) for a bot that plays an order that fits every answer so far
  ('lvl28', 28, 'GO!', 'lvl27', 0, 130000, 1300, 75, 500, 55),  -- Rooftop Golf: ~58k (28 holes, 74 strokes) for a bot that tries each putt in the game's physics first (2:35)
  ('lvl28b', 28, 'SKY HOCKEY', 'lvl28', 0, 190000, 1900, 75, 300, 56)  -- Part 2: ~84k (6 rounds won, none lost) for a bot that drives the puck at the open post
ON CONFLICT (id) DO UPDATE SET
  num = EXCLUDED.num, title = EXCLUDED.title, requires = EXCLUDED.requires, requires_score = EXCLUDED.requires_score,
  max_score = EXCLUDED.max_score, score_per_point = EXCLUDED.score_per_point,
  clear_points = EXCLUDED.clear_points, first_clear_points = EXCLUDED.first_clear_points,
  sort = EXCLUDED.sort;

-- the endless ones. No clear bonuses; score_per_point turns a new best's gain into points
-- (still at most 40 a run). max_rate (points a second, over the whole run) sits about twice
-- above the best a perfect bot managed in each mode. They sort after the levels.
INSERT INTO javeda_levels (id, num, title, requires, requires_score, max_score, score_per_point, clear_points, first_clear_points, sort, endless, max_rate) VALUES
  ('lvl1x',  1, 'I''M LOST',        'lvl1',  0, 50000000, 300,   0, 0, 100, true, 60),     -- score = metres, ~30/s at 30 m/s
  ('lvl2x',  2, 'SOMEBODY',         'lvl2',  0, 50000000, 3000,  0, 0, 101, true, 1800),   -- ~860/s at best
  ('lvl2bx', 2, 'ZIRKA''S RIDE',    'lvl2b', 0, 50000000, 300,   0, 0, 102, true, 60),     -- metres, like Level 1
  ('lvl3x',  3, 'MY HEART',         'lvl3',  0, 50000000, 700,   0, 0, 103, true, 300),    -- ~140/s at best
  ('lvl3bx', 3, 'LIGHTS OUT',       'lvl3b', 0, 50000000, 700,   0, 0, 104, true, 300),
  ('lvl3cx', 3, 'HEARTBREAK',       'lvl3c', 0, 50000000, 700,   0, 0, 105, true, 300),
  ('lvl3r',  3, 'REMIX',            'lvl3c', 0, 50000000, 700,   0, 0, 106, true, 300),
  ('lvl4x',  4, 'ROLLERCOASTER',    'lvl4',  0, 50000000, 15000, 0, 0, 107, true, 5000),   -- a perfect run ~2,600/s at full speed
  ('lvl4bx', 4, 'FULL SPEED',       'lvl4b', 0, 50000000, 15000, 0, 0, 108, true, 5000),
  ('lvl4cx', 4, 'NO BRAKES',        'lvl4c', 0, 50000000, 15000, 0, 0, 109, true, 5000),
  ('lvl4r',  4, 'REMIX',            'lvl4c', 0, 50000000, 15000, 0, 0, 110, true, 5000),
  ('lvl5x',  5, 'FEEL LIKE THAT',   'lvl5',  0, 50000000, 2000,  0, 0, 111, true, 700),    -- ~330/s at best
  ('lvl5bx', 5, 'MOTH NIGHT',       'lvl5b', 0, 50000000, 2000,  0, 0, 112, true, 700),
  ('lvl5cx', 5, 'STAY LIT',         'lvl5c', 0, 50000000, 2000,  0, 0, 113, true, 700),
  ('lvl5r',  5, 'REMIX',            'lvl5c', 0, 50000000, 2000,  0, 0, 114, true, 700),
  ('lvl6x',  6, 'ISLAND HOPPER',    'lvl6',  0, 50000000, 2500,  0, 0, 115, true, 600),    -- ~280/s
  ('lvl6bx', 6, 'CRAB NIGHT',       'lvl6b', 0, 50000000, 6000,  0, 0, 116, true, 3500),   -- climbs to ~1,700/s
  ('lvl6cx', 6, 'SURF THE SUNSET',  'lvl6c', 0, 50000000, 1500,  0, 0, 117, true, 400),    -- ~160/s
  ('lvl6r',  6, 'REMIX',            'lvl6c', 0, 50000000, 3000,  0, 0, 118, true, 1800),   -- ~880/s
  ('lvl7x',  7, 'JOURNEY',          'lvl7',  0, 50000000, 6000,  0, 0, 119, true, 1300),   -- ~625/s over a run
  ('lvl7bx', 7, 'METEOR SHOWER',    'lvl7b', 0, 50000000, 6000,  0, 0, 120, true, 1300),
  ('lvl7cx', 7, 'THE LONG WAY HOME','lvl7c', 0, 50000000, 6000,  0, 0, 121, true, 1300),
  ('lvl7r',  7, 'REMIX',            'lvl7c', 0, 50000000, 6000,  0, 0, 122, true, 1300),
  ('lvl8x',  8, 'PETAL RAIN',  'lvl8',  0, 50000000, 3000, 0, 0, 123, true, 2500),   -- bot ~950/s at 10 min
  ('lvl8bx', 8, 'THE STEM',    'lvl8b', 0, 50000000, 1000, 0, 0, 124, true, 800),    -- ~300/s
  ('lvl8cx', 8, 'MY SHADOW',   'lvl8c', 0, 50000000, 1000, 0, 0, 125, true, 600),    -- ~200/s
  ('lvl8r',  8, 'REMIX',       'lvl8c', 0, 50000000, 1500, 0, 0, 126, true, 1000),   -- all three in turn, ~370/s
  ('lvl9x',  9, 'NIGHT FLIGHT', 'lvl9',  0, 50000000, 10000, 0, 0, 127, true, 3200),  -- ~1,500/s
  ('lvl9bx', 9, 'ROOFTOP RUN',  'lvl9b', 0, 50000000, 6000,  0, 0, 128, true, 1800),  -- ~900/s
  ('lvl9cx', 9, 'THE KING',     'lvl9c', 0, 50000000, 3000,  0, 0, 129, true, 900),   -- ~430/s
  ('lvl9r',  9, 'REMIX',        'lvl9c', 0, 50000000, 5000,  0, 0, 131, true, 1500),  -- all three, ~730/s
  ('lvl10x', 10, 'FREEFALL',    'lvl10', 0, 50000000, 6000,  0, 0, 132, true, 1200),  -- ~560/s
  ('lvl10bx', 10, 'RUSH HOUR',  'lvl10b', 0, 50000000, 6000,  0, 0, 132, true, 1200),  -- ~530/s
  ('lvl11x', 11, 'STREET RACE', 'lvl11', 0, 50000000, 6000, 0, 0, 133, true, 1300),   -- ~600/s
  ('lvl12x', 12, 'PENDULUM SWING', 'lvl12', 0, 50000000, 2600, 0, 0, 134, true, 600),  -- ~280/s
  ('lvl13x', 13, 'LIGHT TRAILS', 'lvl13', 0, 50000000, 2000, 0, 0, 135, true, 450),   -- ~170/s
  ('lvl14x', 14, 'ICE BREAKER', 'lvl14', 0, 50000000, 6000, 0, 0, 136, true, 1100),  -- ~500/s
  ('lvl15x', 15, 'HAUNTED WINDOWS', 'lvl15', 0, 50000000, 9000, 0, 0, 137, true, 1500),  -- ~730/s
  ('lvl16x', 16, 'HOOPS', 'lvl16', 0, 50000000, 13000, 0, 0, 138, true, 2400),  -- ~1,130/s
  ('lvl17x', 17, 'ISLAND BLOCKS', 'lvl17', 0, 50000000, 3500, 0, 0, 139, true, 600),  -- ~280/s
  ('lvl18x', 18, 'UNBLOCK', 'lvl18',  0, 50000000, 12000, 0, 0, 140, true, 1800),  -- ~890/s
  ('lvl18bx', 18, 'LIGHT LINK', 'lvl18b', 0, 50000000, 25000, 0, 0, 141, true, 4300),  -- ~2,100/s
  ('lvl19x', 19, 'PAD MEMORY', 'lvl19', 0, 50000000, 5500, 0, 0, 142, true, 900),  -- ~420/s
  ('lvl20x', 20, 'PASS IT ON', 'lvl20', 0, 50000000, 4000, 0, 0, 143, true, 650),  -- ~340/s
  ('lvl21x', 21, 'LOVE CARDS', 'lvl21',  0, 50000000, 4500, 0, 0, 144, true, 700),  -- ~360/s
  ('lvl21bx', 21, 'SNAP', 'lvl21b', 0, 50000000, 4400, 0, 0, 145, true, 700),  -- ~350/s
  ('lvl22x', 22, 'PLANET MATCH', 'lvl22',  0, 50000000, 6200, 0, 0, 146, true, 1000),  -- ~500/s
  ('lvl22bx', 22, 'RAINBOW SORT', 'lvl22b', 0, 50000000, 3100, 0, 0, 147, true, 500),  -- ~250/s
  ('lvl22cx', 22, 'STAR PEAKS', 'lvl22c', 0, 50000000, 3100, 0, 0, 148, true, 500),  -- ~250/s
  ('lvl23x', 23, 'HEART POP', 'lvl23',  0, 50000000, 4800, 0, 0, 149, true, 780),  -- ~390/s
  ('lvl23bx', 23, 'LOVE WORDS', 'lvl23b', 0, 50000000, 8800, 0, 0, 150, true, 1400),  -- ~710/s
  ('lvl23cx', 23, 'HEART MERGE', 'lvl23c', 0, 50000000, 2500, 0, 0, 151, true, 400),  -- ~200/s
  ('lvl24x', 24, 'SUNSET SWAP', 'lvl24', 0, 50000000, 2000, 0, 0, 152, true, 330),  -- ~165/s
  ('lvl25x', 25, 'HEART FLOW', 'lvl25',  0, 50000000, 5500, 0, 0, 153, true, 900),  -- ~450/s
  ('lvl25bx', 25, 'CRAB SWEEPER', 'lvl25b', 0, 50000000, 1450, 0, 0, 154, true, 230),  -- ~120/s
  ('lvl25cx', 25, 'STARLIGHT', 'lvl25c', 0, 50000000, 3800, 0, 0, 155, true, 620),  -- ~310/s
  ('lvl25dx', 25, 'SHELL SUDOKU', 'lvl25d', 0, 50000000, 2200, 0, 0, 156, true, 350),  -- ~180/s
  ('lvl26x', 26, 'NEON PINBALL', 'lvl26',  0, 50000000, 4900, 0, 0, 157, true, 800),  -- ~410/s
  ('lvl26bx', 26, 'SPEAKER PUSH', 'lvl26b', 0, 50000000, 2000, 0, 0, 158, true, 320),  -- ~160/s
  ('lvl27x', 27, 'UNTANGLE', 'lvl27',  0, 50000000, 7400, 0, 0, 159, true, 1200),  -- ~610/s
  ('lvl27bx', 27, 'BIRD CODE', 'lvl27b', 0, 50000000, 1300, 0, 0, 160, true, 210),  -- ~107/s
  ('lvl28x', 28, 'ROOFTOP GOLF', 'lvl28',  0, 50000000, 11400, 0, 0, 161, true, 1900),  -- ~950/s
  ('lvl28bx', 28, 'SKY HOCKEY', 'lvl28b', 0, 50000000, 28400, 0, 0, 162, true, 4800),  -- ~2370/s
  ('lvl2r', 2, 'REMIX', 'lvl2b', 0, 50000000, 3400, 0, 0, 163, true, 1300),  -- Somebody and Zirka's Ride in turn, ~285/s
  ('lvl18r', 18, 'REMIX', 'lvl18b', 0, 50000000, 21000, 0, 0, 164, true, 3500),  -- both, ~1,760/s
  ('lvl21r', 21, 'REMIX', 'lvl21b', 0, 50000000, 3800, 0, 0, 165, true, 640),  -- both, ~320/s
  ('lvl22r', 22, 'REMIX', 'lvl22c', 0, 50000000, 4300, 0, 0, 166, true, 800),  -- all three, ~360/s
  ('lvl23r', 23, 'REMIX', 'lvl23c', 0, 50000000, 4800, 0, 0, 167, true, 1100),  -- all three, ~400/s
  ('lvl25r', 25, 'REMIX', 'lvl25d', 0, 50000000, 3400, 0, 0, 168, true, 700),  -- all four, ~280/s
  ('lvl26r', 26, 'REMIX', 'lvl26b', 0, 50000000, 12000, 0, 0, 169, true, 2000),  -- both, ~980/s
  ('lvl27r', 27, 'REMIX', 'lvl27b', 0, 50000000, 4200, 0, 0, 170, true, 920),  -- both, ~350/s
  ('lvl28r', 28, 'REMIX', 'lvl28b', 0, 50000000, 18500, 0, 0, 171, true, 3600),  -- both, ~1,540/s
  -- JAVEDA: HYPERDRIVE, the ultimate one: its own game, open after Level 9 Part 3.
  -- Score = metres (8 to 24 m/s, about 44 in HYPERDRIVE for a few seconds); 50 m past your best = a point
  ('hyperdrive', 9, 'JAVEDA: HYPERDRIVE', 'lvl9c', 0, 50000000, 50, 0, 0, 200, true, 40),
  -- The album marathon: Part 1 of every song back to back, one try - fail a song and the run ends. Open once the
  -- album is complete (javeda_start_run checks that: no single level can say it). Score = songs cleared x 1,000,000
  -- + the run's level scores / 10 (the tiebreak, at most 999,999). max_rate 10,000/s: a song at least every 100 s
  -- on average, where the real album takes well over twice that. A song more than your best = 40 points.
  ('marathon', 28, 'ALBUM MARATHON', NULL, 0, 28999999, 25000, 0, 0, 300, true, 10000),
  -- Level 17 got its Part 2 later (2026-11-15, push-setup/fn-truefighter2.sql): its endless and the remix sort last
  ('lvl17bx', 17, 'TARGET ROWS', 'lvl17b', 0, 50000000, 9500, 0, 0, 301, true, 1600),  -- ~750/s
  ('lvl17r', 17, 'REMIX', 'lvl17b', 0, 50000000, 6300, 0, 0, 302, true, 1100)  -- both games, ~500/s
ON CONFLICT (id) DO UPDATE SET
  num = EXCLUDED.num, title = EXCLUDED.title, requires = EXCLUDED.requires, requires_score = EXCLUDED.requires_score,
  max_score = EXCLUDED.max_score, score_per_point = EXCLUDED.score_per_point,
  clear_points = EXCLUDED.clear_points, first_clear_points = EXCLUDED.first_clear_points,
  sort = EXCLUDED.sort, endless = EXCLUDED.endless, max_rate = EXCLUDED.max_rate;
-- a test build had Level 8 "No Stop" as lvl8d: it is the remix now (lvl8r)
DELETE FROM javeda_levels WHERE id = 'lvl8d' AND NOT EXISTS (SELECT 1 FROM javeda_progress WHERE level = 'lvl8d');
-- and Level 9 had a Part 4 for a day: it is JAVEDA: HYPERDRIVE now, a game of its own
DELETE FROM javeda_runs WHERE level IN ('lvl9d', 'lvl9dx');
DELETE FROM javeda_levels WHERE id IN ('lvl9d', 'lvl9dx') AND NOT EXISTS (SELECT 1 FROM javeda_progress WHERE level IN ('lvl9d', 'lvl9dx'));
-- the first version of HYPERDRIVE was called JUMPRIDE ('jumpride'): its bests move over, then it goes
UPDATE javeda_progress p SET level = 'hyperdrive' WHERE level = 'jumpride'
  AND NOT EXISTS (SELECT 1 FROM javeda_progress q WHERE q.user_id = p.user_id AND q.level = 'hyperdrive');
DELETE FROM javeda_progress WHERE level = 'jumpride';
DELETE FROM javeda_runs WHERE level = 'jumpride';
DELETE FROM javeda_levels WHERE id = 'jumpride';

-- ── Profile pictures ───────────────────────────────────────────────────────
-- Cost 0 = free to pick from the start. The pictures themselves are static
-- files at /javeda/avatars/<id>.svg.
CREATE TABLE IF NOT EXISTS javeda_avatars (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cost INT  NOT NULL CHECK (cost >= 0),
  sort INT  NOT NULL
);
-- unlock: a picture you can't buy, only earn. Its cost is 0 but it is not free. 'album' finish the whole album, 'song:N' every part of
-- song N, 'parts:N' any N parts, 'remix:N' 'endless:N' played N of them, 'days:N' daily challenges played, 'streak:N' days in a row,
-- 'wins:N' days finished first, 'podium:N' days finished in the top 3 (javeda_stats_of counts them).
ALTER TABLE javeda_avatars ADD COLUMN IF NOT EXISTS unlock TEXT;

INSERT INTO javeda_avatars (id, name, cost, sort, unlock) VALUES
  ('saucer', 'Blue Saucer', 0, 1, NULL),
  ('bike', 'Zirka''s Bike', 0, 2, NULL),
  ('wolf', 'Wolf', 0, 3, NULL),
  ('planet', 'Planet Javeda', 0, 4, NULL),
  ('vortex', 'Vortex', 1000, 5, NULL),
  ('moon', 'Night Moon', 1250, 6, NULL),
  ('earth', 'Earth', 1500, 7, NULL),
  ('greenufo', 'Green Saucer', 1750, 8, NULL),
  ('redufo', 'Red Saucer', 2000, 9, NULL),
  ('orangeufo', 'Orange Saucer', 2250, 10, NULL),
  ('comet', 'Re-entry', 2500, 11, NULL),
  ('shootingstar', 'Shooting Star', 2750, 12, NULL),
  ('purpleufo', 'Purple Saucer', 3000, 13, NULL),
  ('satellite', 'Satellite', 3250, 14, NULL),
  ('headphones', 'Stay Up', 3500, 15, NULL),
  ('neonbike', 'Neon Bike', 3750, 16, NULL),
  ('ringed', 'Ringed Giant', 4000, 17, NULL),
  ('rocket', 'Rocket', 4500, 18, NULL),
  ('lightning', 'Lightning', 5000, 19, NULL),
  ('astronaut', 'Astronaut', 5500, 20, NULL),
  ('meteors', 'Meteor Storm', 6000, 21, NULL),
  ('station', 'Space Station', 6500, 22, NULL),
  ('aurora', 'Aurora', 7000, 23, NULL),
  ('goldwolf', 'Gold Wolf', 7500, 24, NULL),
  ('blackhole', 'Black Hole', 8000, 25, NULL),
  ('galaxy', 'Galaxy', 9000, 26, NULL),
  ('supernova', 'Supernova', 10000, 27, NULL),
  ('mothership', 'Mothership', 11000, 28, NULL),
  ('chromeufo', 'Chrome Saucer', 12000, 29, NULL),
  ('diamondufo', 'Diamond Saucer', 13500, 30, NULL),
  ('crown', 'Crowned Saucer', 15000, 31, NULL),
  ('goldplanet', 'Golden Planet', 17500, 32, NULL),
  ('stormcrown', 'Storm Crown', 20000, 33, NULL),
  ('legend', 'Legend', 25000, 34, NULL),
  ('song01', 'Lost Saucer', 0, 35, 'song:1'),
  ('song02', 'Dust Sea', 0, 36, 'song:2'),
  ('song03', 'Broken Heart', 0, 37, 'song:3'),
  ('song04', 'Neon Coaster', 0, 38, 'song:4'),
  ('song05', 'Firefly Park', 0, 39, 'song:5'),
  ('song06', 'Palm Rock', 0, 40, 'song:6'),
  ('song07', 'Earth in Hand', 0, 41, 'song:7'),
  ('song08', 'Giant Rose', 0, 42, 'song:8'),
  ('song09', 'District 9', 0, 43, 'song:9'),
  ('song10', 'Orange Drop', 0, 44, 'song:10'),
  ('song11', 'Moon Race', 0, 45, 'song:11'),
  ('song12', 'Clockwork', 0, 46, 'song:12'),
  ('song13', 'Rug Lights', 0, 47, 'song:13'),
  ('song14', 'Neon Cup', 0, 48, 'song:14'),
  ('song15', 'Window Ghost', 0, 49, 'song:15'),
  ('song16', 'White Sky', 0, 50, 'song:16'),
  ('song17', 'Sky Islands', 0, 51, 'song:17'),
  ('song18', 'Rainy Night', 0, 52, 'song:18'),
  ('song19', 'Night Studio', 0, 53, 'song:19'),
  ('song20', 'Blue Crowd', 0, 54, 'song:20'),
  ('song21', 'Two Rooms', 0, 55, 'song:21'),
  ('song22', 'Red Flying Car', 0, 56, 'song:22'),
  ('song23', 'Smoke Heart', 0, 57, 'song:23'),
  ('song24', 'Sunset Table', 0, 58, 'song:24'),
  ('song25', 'Heart Over the Sea', 0, 59, 'song:25'),
  ('song26', 'Pink Hood', 0, 60, 'song:26'),
  ('song27', 'Cloud Car', 0, 61, 'song:27'),
  ('song28', 'Sunset Roof', 0, 62, 'song:28'),
  ('cadet', 'Cadet', 0, 63, 'parts:5'),
  ('pilot', 'Pilot', 0, 64, 'parts:10'),
  ('captain', 'Captain', 0, 65, 'parts:20'),
  ('commander', 'Commander', 0, 66, 'parts:30'),
  ('admiral', 'Admiral', 0, 67, 'parts:40'),
  ('remix1', 'First Remix', 0, 68, 'remix:1'),
  ('remix8', 'Turntable', 0, 69, 'remix:8'),
  ('remix16', 'Remix Master', 0, 70, 'remix:16'),
  ('endless10', 'No End in Sight', 0, 71, 'endless:10'),
  ('endless55', 'Infinity', 0, 72, 'endless:55'),
  ('complete', 'JAVEDA Complete', 0, 73, 'album'),
  ('day1', 'First Light', 0, 74, 'days:1'),
  ('day3', 'Three Suns', 0, 75, 'days:3'),
  ('day7', 'Full Week', 0, 76, 'days:7'),
  ('day14', 'Two Weeks', 0, 77, 'days:14'),
  ('day30', 'Full Month', 0, 78, 'days:30'),
  ('day60', 'Two Months', 0, 79, 'days:60'),
  ('day100', 'Hundred Suns', 0, 80, 'days:100'),
  ('day200', 'Long Road', 0, 81, 'days:200'),
  ('day365', 'Around the Sun', 0, 82, 'days:365'),
  ('streak3', 'Spark', 0, 83, 'streak:3'),
  ('streak5', 'Ember', 0, 84, 'streak:5'),
  ('streak7', 'Flame', 0, 85, 'streak:7'),
  ('streak14', 'Blaze', 0, 86, 'streak:14'),
  ('streak21', 'Wildfire', 0, 87, 'streak:21'),
  ('streak30', 'Inferno', 0, 88, 'streak:30'),
  ('streak60', 'Solar Flare', 0, 89, 'streak:60'),
  ('streak100', 'Eternal Flame', 0, 90, 'streak:100'),
  ('win1', 'Day Winner', 0, 91, 'wins:1'),
  ('win3', 'Hat-Trick', 0, 92, 'wins:3'),
  ('win7', 'Lucky Seven', 0, 93, 'wins:7'),
  ('win14', 'Silver Cup', 0, 94, 'wins:14'),
  ('win30', 'Champion', 0, 95, 'wins:30'),
  ('win60', 'Grand Champion', 0, 96, 'wins:60'),
  ('win100', 'Hall of Fame', 0, 97, 'wins:100'),
  ('podium1', 'Bronze Podium', 0, 98, 'podium:1'),
  ('podium5', 'Silver Podium', 0, 99, 'podium:5'),
  ('podium25', 'Gold Podium', 0, 100, 'podium:25')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, cost = EXCLUDED.cost, sort = EXCLUDED.sort, unlock = EXCLUDED.unlock;

-- ── Players ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS javeda_players (
  user_id     UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT NOT NULL,
  avatar      TEXT NOT NULL DEFAULT 'saucer' REFERENCES javeda_avatars(id),
  points      INT  NOT NULL DEFAULT 0 CHECK (points >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_run_at TIMESTAMPTZ,
  imported_at TIMESTAMPTZ
);
ALTER TABLE javeda_players ADD COLUMN IF NOT EXISTS imported_at TIMESTAMPTZ;
-- set once, the moment every level (every part of all 28 songs) is cleared: the gold JAVEDA Complete badge
ALTER TABLE javeda_players ADD COLUMN IF NOT EXISTS album_completed_at TIMESTAMPTZ;
-- how many times the player changed their name (javeda_join, javeda_rename): the first change is free
ALTER TABLE javeda_players ADD COLUMN IF NOT EXISTS name_changes INT NOT NULL DEFAULT 0;
-- one name per person, whatever the capitals
CREATE UNIQUE INDEX IF NOT EXISTS javeda_players_username_key ON javeda_players (lower(username));
CREATE INDEX IF NOT EXISTS javeda_players_points_idx ON javeda_players (points DESC);

CREATE TABLE IF NOT EXISTS javeda_progress (
  user_id          UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level            TEXT NOT NULL REFERENCES javeda_levels(id),
  cleared          BOOLEAN NOT NULL DEFAULT false,
  best_score       INT NOT NULL DEFAULT 0,
  best_metres      INT NOT NULL DEFAULT 0,
  runs             INT NOT NULL DEFAULT 0,
  clears           INT NOT NULL DEFAULT 0,
  first_cleared_at TIMESTAMPTZ,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, level)
);
CREATE INDEX IF NOT EXISTS javeda_progress_level_best_idx ON javeda_progress (level, best_score DESC);

-- pictures bought with points (the free ones are never stored here)
CREATE TABLE IF NOT EXISTS javeda_owned (
  user_id     UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  avatar      TEXT NOT NULL REFERENCES javeda_avatars(id),
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, avatar)
);

-- Creators: accounts that can play every level without clearing the one
-- before (Jo, to test and show levels). Keyed by account, filled by hand in
-- the SQL Editor - nothing a player can call ever writes here:
--   INSERT INTO javeda_creators (user_id, note)
--   SELECT id, 'Lazy Jo' FROM auth.users WHERE email = '<login email>'
--   ON CONFLICT DO NOTHING;
-- An endless run in progress: when it started, by the database's clock. One per
-- player and level; javeda_submit_run uses it up. Nobody reads or writes it directly.
CREATE TABLE IF NOT EXISTS javeda_runs (
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level      TEXT NOT NULL REFERENCES javeda_levels(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, level)
);

CREATE TABLE IF NOT EXISTS javeda_creators (
  user_id  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  note     TEXT,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Access: read for everyone, write through the functions only ────────────
ALTER TABLE javeda_levels   ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_avatars  ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_players  ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_owned    ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_runs     ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS javeda_levels_read   ON javeda_levels;
DROP POLICY IF EXISTS javeda_avatars_read  ON javeda_avatars;
DROP POLICY IF EXISTS javeda_players_read  ON javeda_players;
DROP POLICY IF EXISTS javeda_progress_read ON javeda_progress;
DROP POLICY IF EXISTS javeda_owned_read    ON javeda_owned;
DROP POLICY IF EXISTS javeda_creators_read ON javeda_creators;
CREATE POLICY javeda_levels_read   ON javeda_levels   FOR SELECT USING (true);
CREATE POLICY javeda_avatars_read  ON javeda_avatars  FOR SELECT USING (true);
CREATE POLICY javeda_players_read  ON javeda_players  FOR SELECT USING (true);
CREATE POLICY javeda_progress_read ON javeda_progress FOR SELECT USING (true);
CREATE POLICY javeda_owned_read    ON javeda_owned    FOR SELECT USING (auth.uid() = user_id);
-- you can see whether you are a creator, and nobody else's row
CREATE POLICY javeda_creators_read ON javeda_creators FOR SELECT USING (auth.uid() = user_id);

GRANT SELECT ON javeda_levels, javeda_avatars, javeda_players, javeda_progress, javeda_owned TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON javeda_levels, javeda_avatars, javeda_players, javeda_progress, javeda_owned FROM anon, authenticated;
REVOKE ALL ON javeda_creators FROM anon, authenticated;
REVOKE ALL ON javeda_runs FROM anon, authenticated;
GRANT SELECT ON javeda_creators TO authenticated;

-- The scoreboard: one row per player. security_invoker so it reads through
-- the same public SELECT policies as everything else. Dropped and made again on
-- every run, so its columns can change.
-- points_earned: every point a player ever got. points is what's left to spend and points_earned is what the Points board shows, so buying a
-- picture doesn't cost you your place on it. The prices here are the ones players paid until 2026-11-04.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'javeda_players' AND column_name = 'points_earned') THEN
    ALTER TABLE javeda_players ADD COLUMN points_earned INT NOT NULL DEFAULT 0;
    UPDATE javeda_players p SET points_earned = p.points + COALESCE((SELECT sum(CASE o.avatar WHEN 'vortex' THEN 250 WHEN 'moon' THEN 300 WHEN 'earth' THEN 400 WHEN 'redufo' THEN 500
      WHEN 'comet' THEN 600 WHEN 'headphones' THEN 800 WHEN 'goldwolf' THEN 1200 WHEN 'crown' THEN 2000 ELSE 0 END) FROM javeda_owned o WHERE o.user_id = p.user_id), 0);
  END IF;
END $$;
CREATE OR REPLACE FUNCTION public.javeda_players_earned()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.points > OLD.points THEN NEW.points_earned := OLD.points_earned + NEW.points - OLD.points; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS javeda_players_earned ON javeda_players;
CREATE TRIGGER javeda_players_earned BEFORE UPDATE OF points ON javeda_players
  FOR EACH ROW EXECUTE FUNCTION public.javeda_players_earned();
DROP VIEW IF EXISTS javeda_board;
CREATE VIEW javeda_board WITH (security_invoker = true) AS
SELECT p.username, p.avatar, p.points_earned AS points, (p.album_completed_at IS NOT NULL) AS album_complete,
       COALESCE(SUM(CASE WHEN g.cleared THEN 1 ELSE 0 END), 0)::INT AS levels_cleared,
       COALESCE(MAX(CASE WHEN g.level = 'lvl1' THEN g.best_score END), 0)::INT AS lvl1_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl2' THEN g.best_score END), 0)::INT AS lvl2_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl9' THEN g.best_score END), 0)::INT AS lvl9_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl2b' THEN g.best_score END), 0)::INT AS lvl2b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl3' THEN g.best_score END), 0)::INT AS lvl3_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl3b' THEN g.best_score END), 0)::INT AS lvl3b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl3c' THEN g.best_score END), 0)::INT AS lvl3c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl4' THEN g.best_score END), 0)::INT AS lvl4_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl4b' THEN g.best_score END), 0)::INT AS lvl4b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl4c' THEN g.best_score END), 0)::INT AS lvl4c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl5' THEN g.best_score END), 0)::INT AS lvl5_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl5b' THEN g.best_score END), 0)::INT AS lvl5b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl5c' THEN g.best_score END), 0)::INT AS lvl5c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl6' THEN g.best_score END), 0)::INT AS lvl6_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl6b' THEN g.best_score END), 0)::INT AS lvl6b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl6c' THEN g.best_score END), 0)::INT AS lvl6c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl7' THEN g.best_score END), 0)::INT AS lvl7_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl7b' THEN g.best_score END), 0)::INT AS lvl7b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl7c' THEN g.best_score END), 0)::INT AS lvl7c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl8' THEN g.best_score END), 0)::INT AS lvl8_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl8b' THEN g.best_score END), 0)::INT AS lvl8b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl8c' THEN g.best_score END), 0)::INT AS lvl8c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl9b' THEN g.best_score END), 0)::INT AS lvl9b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl9c' THEN g.best_score END), 0)::INT AS lvl9c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl10' THEN g.best_score END), 0)::INT AS lvl10_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl10b' THEN g.best_score END), 0)::INT AS lvl10b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl11' THEN g.best_score END), 0)::INT AS lvl11_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl12' THEN g.best_score END), 0)::INT AS lvl12_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl13' THEN g.best_score END), 0)::INT AS lvl13_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl14' THEN g.best_score END), 0)::INT AS lvl14_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl15' THEN g.best_score END), 0)::INT AS lvl15_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl16' THEN g.best_score END), 0)::INT AS lvl16_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl17' THEN g.best_score END), 0)::INT AS lvl17_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl18' THEN g.best_score END), 0)::INT AS lvl18_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl18b' THEN g.best_score END), 0)::INT AS lvl18b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl19' THEN g.best_score END), 0)::INT AS lvl19_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl20' THEN g.best_score END), 0)::INT AS lvl20_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl21' THEN g.best_score END), 0)::INT AS lvl21_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl21b' THEN g.best_score END), 0)::INT AS lvl21b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl22' THEN g.best_score END), 0)::INT AS lvl22_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl22b' THEN g.best_score END), 0)::INT AS lvl22b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl22c' THEN g.best_score END), 0)::INT AS lvl22c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl23' THEN g.best_score END), 0)::INT AS lvl23_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl23b' THEN g.best_score END), 0)::INT AS lvl23b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl23c' THEN g.best_score END), 0)::INT AS lvl23c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl24' THEN g.best_score END), 0)::INT AS lvl24_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl25' THEN g.best_score END), 0)::INT AS lvl25_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl25b' THEN g.best_score END), 0)::INT AS lvl25b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl25c' THEN g.best_score END), 0)::INT AS lvl25c_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl25d' THEN g.best_score END), 0)::INT AS lvl25d_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl26' THEN g.best_score END), 0)::INT AS lvl26_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl26b' THEN g.best_score END), 0)::INT AS lvl26b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl27' THEN g.best_score END), 0)::INT AS lvl27_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl27b' THEN g.best_score END), 0)::INT AS lvl27b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl28' THEN g.best_score END), 0)::INT AS lvl28_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl28b' THEN g.best_score END), 0)::INT AS lvl28b_best,
       COALESCE(MAX(CASE WHEN g.level = 'lvl17b' THEN g.best_score END), 0)::INT AS lvl17b_best   -- added later, so it's last
FROM javeda_players p
LEFT JOIN javeda_progress g ON g.user_id = p.user_id
GROUP BY p.user_id, p.username, p.avatar, p.points_earned, p.album_completed_at;
GRANT SELECT ON javeda_board TO anon, authenticated;

-- Per-level scores, one row per player and level: the endless scoreboards read this
-- (filtered by level), so a new endless level needs no new column anywhere.
DROP VIEW IF EXISTS javeda_scores;
CREATE VIEW javeda_scores WITH (security_invoker = true) AS
SELECT g.level, p.username, p.avatar, g.best_score, (p.album_completed_at IS NOT NULL) AS album_complete
FROM javeda_progress g JOIN javeda_players p ON p.user_id = g.user_id
WHERE g.best_score > 0;
GRANT SELECT ON javeda_scores TO anon, authenticated;

-- ── Functions ──────────────────────────────────────────────────────────────
-- What a player has done, for the pictures you earn instead of buy. Nothing is stored: it's worked out from what's already
-- there, and all of it only goes up. A win is a finished day (not today's) at the top of the daily board with at least 2 players
-- on it, the top 3 needs at least 4; a score of 0 doesn't count for either. (plpgsql, so it can stand here before the daily tables.)
CREATE OR REPLACE FUNCTION public.javeda_stats_of(p_user UUID)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  today DATE := (now() AT TIME ZONE 'Europe/Brussels')::DATE;
  res JSON;
BEGIN
  SELECT json_build_object(
    'parts',   (SELECT count(*) FROM javeda_progress g JOIN javeda_levels l ON l.id = g.level WHERE g.user_id = p_user AND g.cleared AND NOT l.endless),
    'songs',   (SELECT COALESCE(json_agg(n.num ORDER BY n.num), '[]'::JSON) FROM (SELECT DISTINCT num FROM javeda_levels WHERE NOT endless) n
                WHERE NOT EXISTS (SELECT 1 FROM javeda_levels l WHERE l.num = n.num AND NOT l.endless AND NOT EXISTS (
                  SELECT 1 FROM javeda_progress g WHERE g.user_id = p_user AND g.level = l.id AND g.cleared))),
    'remix',   (SELECT count(*) FROM javeda_progress WHERE user_id = p_user AND level ~ '^lvl[0-9]+r$'),
    'endless', (SELECT count(*) FROM javeda_progress WHERE user_id = p_user AND level ~ '^lvl[0-9]+[a-z]*x$'),
    'days',    (SELECT count(*) FROM javeda_daily_scores WHERE user_id = p_user),
    'streak',  (SELECT COALESCE(max(r.n), 0) FROM (SELECT count(*) AS n FROM (
                  SELECT d.day - (row_number() OVER (ORDER BY d.day))::INT AS island FROM javeda_daily_scores d WHERE d.user_id = p_user) i GROUP BY i.island) r),
    'wins',    (SELECT count(*) FILTER (WHERE t.rk = 1 AND t.n >= 2) FROM (
                  SELECT d.user_id, rank() OVER (PARTITION BY d.day ORDER BY d.best_score DESC) AS rk, count(*) OVER (PARTITION BY d.day) AS n
                  FROM javeda_daily_scores d WHERE d.best_score > 0 AND d.day < today
                    AND d.day IN (SELECT m.day FROM javeda_daily_scores m WHERE m.user_id = p_user)) t WHERE t.user_id = p_user),
    'podium',  (SELECT count(*) FILTER (WHERE t.rk <= 3 AND t.n >= 4) FROM (
                  SELECT d.user_id, rank() OVER (PARTITION BY d.day ORDER BY d.best_score DESC) AS rk, count(*) OVER (PARTITION BY d.day) AS n
                  FROM javeda_daily_scores d WHERE d.best_score > 0 AND d.day < today
                    AND d.day IN (SELECT m.day FROM javeda_daily_scores m WHERE m.user_id = p_user)) t WHERE t.user_id = p_user)
  ) INTO res;
  RETURN res;
END;
$$;
-- a picture that is given, never counted ('event:winter', 'prize:monthly'): javeda_owned holds who has it; its rule is never met here
CREATE OR REPLACE FUNCTION public.javeda_unlock_met(p_user UUID, p_unlock TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  kind TEXT := split_part(p_unlock, ':', 1);
  n INT;
  st JSON;
BEGIN
  IF kind = 'album' THEN RETURN EXISTS (SELECT 1 FROM javeda_players WHERE user_id = p_user AND album_completed_at IS NOT NULL); END IF;
  IF split_part(p_unlock, ':', 2) !~ '^[0-9]+$' THEN RETURN false; END IF;
  n := split_part(p_unlock, ':', 2)::INT;
  st := javeda_stats_of(p_user);
  IF kind = 'song' THEN RETURN EXISTS (SELECT 1 FROM json_array_elements_text(st -> 'songs') x WHERE x::INT = n); END IF;
  RETURN COALESCE((st ->> kind)::INT, 0) >= n;
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_owns(p_user UUID, p_avatar TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM javeda_avatars WHERE id = p_avatar AND cost = 0 AND unlock IS NULL)
      OR EXISTS (SELECT 1 FROM javeda_owned WHERE user_id = p_user AND avatar = p_avatar)
      OR EXISTS (SELECT 1 FROM javeda_avatars a WHERE a.id = p_avatar AND a.unlock IS NOT NULL AND javeda_unlock_met(p_user, a.unlock));
$$;

-- Has this player just finished the album? Every level that isn't endless cleared: then the badge goes on, once.
-- True only the moment it happens. javeda_submit_run and javeda_import_guest ask after a first clear.
CREATE OR REPLACE FUNCTION public.javeda_album_check(p_user UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM javeda_players WHERE user_id = p_user AND album_completed_at IS NOT NULL)
     OR EXISTS (SELECT 1 FROM javeda_levels l WHERE NOT l.endless AND NOT EXISTS (
                  SELECT 1 FROM javeda_progress g WHERE g.user_id = p_user AND g.level = l.id AND g.cleared)) THEN
    RETURN false;
  END IF;
  UPDATE javeda_players SET album_completed_at = now(), updated_at = now() WHERE user_id = p_user;
  RETURN true;
END;
$$;
-- anyone who finished before the badge existed has it too
UPDATE javeda_players p SET album_completed_at = now()
WHERE p.album_completed_at IS NULL AND NOT EXISTS (
  SELECT 1 FROM javeda_levels l WHERE NOT l.endless AND NOT EXISTS (
    SELECT 1 FROM javeda_progress g WHERE g.user_id = p.user_id AND g.level = l.id AND g.cleared));

-- Create or rename your player. A new player may only start with a free
-- picture; an existing one may switch to any picture they own.
-- Names: a player's first name change is free; after that a new name costs javeda_settings.name_cost points, paid
-- through javeda_rename once the player has said yes to the price. Here a change that would cost points is refused
-- with the price, so a page that doesn't know about the price never takes any. Only the capitals changed: free and
-- not counted. A creator changes for free.
CREATE OR REPLACE FUNCTION public.javeda_join(p_username TEXT, p_avatar TEXT)
RETURNS javeda_players
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  name TEXT := btrim(p_username);
  row javeda_players;
  price INT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF name !~ '^[A-Za-z0-9_.-]{3,16}$' THEN
    RAISE EXCEPTION 'name must be 3-16 letters, numbers, _ . or -' USING ERRCODE = '22023';
  END IF;
  IF NOT javeda_owns(uid, p_avatar) THEN
    RAISE EXCEPTION 'that picture is locked' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO row FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF NOT FOUND THEN
    BEGIN
      INSERT INTO javeda_players (user_id, username, avatar) VALUES (uid, name, p_avatar) RETURNING * INTO row;
      RETURN row;
    EXCEPTION WHEN unique_violation THEN
      -- two taps at once: the other one made the player, so this one goes on as a change
      IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN
        RAISE EXCEPTION 'that name is taken' USING ERRCODE = '23505';
      END IF;
      SELECT * INTO row FROM javeda_players WHERE user_id = uid FOR UPDATE;
    END;
  END IF;
  -- someone else has it (in any capitals): say so before anything about points
  IF EXISTS (SELECT 1 FROM javeda_players WHERE lower(username) = lower(name) AND user_id <> uid) THEN
    RAISE EXCEPTION 'that name is taken' USING ERRCODE = '23505';
  END IF;
  price := javeda_name_price(uid, row.username, name, row.name_changes);
  IF price > 0 THEN
    RAISE EXCEPTION 'a new name costs % points', to_char(price, 'FM999,999,999') USING ERRCODE = '22023';
  END IF;
  BEGIN
    UPDATE javeda_players SET username = name, avatar = p_avatar, updated_at = now(),
      name_changes = name_changes + CASE WHEN lower(name) = lower(row.username) THEN 0 ELSE 1 END
    WHERE user_id = uid RETURNING * INTO row;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'that name is taken' USING ERRCODE = '23505';
  END;
  RETURN row;
END;
$$;

-- what changing from p_old to p_new costs this player: nothing for the same name in other capitals, the first change
-- or a creator; javeda_settings.name_cost after that
CREATE OR REPLACE FUNCTION public.javeda_name_price(p_user UUID, p_old TEXT, p_new TEXT, p_changes INT)
RETURNS INT
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF lower(p_new) = lower(p_old) OR COALESCE(p_changes, 0) < 1 OR EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = p_user) THEN
    RETURN 0;
  END IF;
  RETURN COALESCE((SELECT name_cost FROM javeda_settings WHERE id), 1000);
END;
$$;

-- A new name for the price the player saw and said yes to (p_cost; 0 for the free one). Costs more now (Jo changed the
-- price, or the free change went on another phone): nothing happens and the player is told the price. Costs less: they
-- pay the lower one. The points come off what they can spend, not off the Points board.
CREATE OR REPLACE FUNCTION public.javeda_rename(p_username TEXT, p_avatar TEXT, p_cost INT)
RETURNS javeda_players
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  name TEXT := btrim(p_username);
  row javeda_players;
  price INT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF name !~ '^[A-Za-z0-9_.-]{3,16}$' THEN
    RAISE EXCEPTION 'name must be 3-16 letters, numbers, _ . or -' USING ERRCODE = '22023';
  END IF;
  IF NOT javeda_owns(uid, p_avatar) THEN
    RAISE EXCEPTION 'that picture is locked' USING ERRCODE = '42501';
  END IF;
  -- the row lock makes two quick taps pay only once
  SELECT * INTO row FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  -- someone else has it (in any capitals): say so before anything about points
  IF EXISTS (SELECT 1 FROM javeda_players WHERE lower(username) = lower(name) AND user_id <> uid) THEN
    RAISE EXCEPTION 'that name is taken' USING ERRCODE = '23505';
  END IF;
  price := javeda_name_price(uid, row.username, name, row.name_changes);
  IF price > COALESCE(p_cost, 0) THEN
    RAISE EXCEPTION 'a new name costs % points', to_char(price, 'FM999,999,999') USING ERRCODE = '22023';
  END IF;
  IF row.points < price THEN RAISE EXCEPTION 'not enough points' USING ERRCODE = '22003'; END IF;
  BEGIN
    UPDATE javeda_players SET username = name, avatar = p_avatar, points = points - price, updated_at = now(),
      name_changes = name_changes + CASE WHEN lower(name) = lower(row.username) THEN 0 ELSE 1 END
    WHERE user_id = uid RETURNING * INTO row;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'that name is taken' USING ERRCODE = '23505';
  END;
  RETURN row;
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_set_avatar(p_avatar TEXT)
RETURNS javeda_players
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); row javeda_players;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF NOT javeda_owns(uid, p_avatar) THEN RAISE EXCEPTION 'that picture is locked' USING ERRCODE = '42501'; END IF;
  UPDATE javeda_players SET avatar = p_avatar, updated_at = now() WHERE user_id = uid RETURNING * INTO row;
  IF row IS NULL THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  RETURN row;
END;
$$;

-- Spend points on a picture; it becomes yours and goes on straight away.
CREATE OR REPLACE FUNCTION public.javeda_buy_avatar(p_avatar TEXT)
RETURNS javeda_players
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); price INT; row javeda_players;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  SELECT cost INTO price FROM javeda_avatars WHERE id = p_avatar;
  IF price IS NULL THEN RAISE EXCEPTION 'no such picture' USING ERRCODE = 'P0002'; END IF;
  IF javeda_owns(uid, p_avatar) THEN RAISE EXCEPTION 'you already have it' USING ERRCODE = '23505'; END IF;
  IF EXISTS (SELECT 1 FROM javeda_avatars WHERE id = p_avatar AND unlock IS NOT NULL) THEN
    RAISE EXCEPTION 'that one is earned, not bought' USING ERRCODE = '42501';
  END IF;
  -- the row lock makes two quick taps spend the points only once
  SELECT * INTO row FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF row IS NULL THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF row.points < price THEN RAISE EXCEPTION 'not enough points' USING ERRCODE = '22003'; END IF;
  INSERT INTO javeda_owned (user_id, avatar) VALUES (uid, p_avatar);
  UPDATE javeda_players SET points = points - price, avatar = p_avatar, updated_at = now()
  WHERE user_id = uid RETURNING * INTO row;
  RETURN row;
END;
$$;

-- Start an endless run: the database notes the time, so the score it gets back
-- can be held to what that much real play could score.
CREATE OR REPLACE FUNCTION public.javeda_start_run(p_level TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  lv javeda_levels;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = p_level;
  IF lv IS NULL OR NOT lv.endless THEN RAISE EXCEPTION 'no such endless level' USING ERRCODE = 'P0002'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF lv.requires IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM javeda_progress WHERE user_id = uid AND level = lv.requires AND cleared
                                       AND best_score >= lv.requires_score)
     AND NOT javeda_all_open(uid)            -- the Pass, or an Hour or a Day still running
     AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = uid) THEN
    RAISE EXCEPTION 'level locked' USING ERRCODE = '42501';
  END IF;
  IF lv.id = 'marathon' AND NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid AND album_completed_at IS NOT NULL)
     AND NOT javeda_all_open(uid)            -- the Pass, or an Hour or a Day still running
     AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = uid) THEN
    RAISE EXCEPTION 'finish the album to open the marathon' USING ERRCODE = '42501';
  END IF;
  INSERT INTO javeda_runs (user_id, level, started_at) VALUES (uid, p_level, now())
  ON CONFLICT (user_id, level) DO UPDATE SET started_at = now();
  RETURN json_build_object('level', p_level, 'started_at', now());
END;
$$;

-- Report a finished run. The client says what happened; this decides what it
-- is worth. Locked levels are refused (a JAVEDA Pass opens them all), scores are clamped to the
-- level's cap, runs closer than 10 s apart are refused, and a run's score is worth at most
-- 40 points before the clear bonuses. An endless run must have been started
-- (javeda_start_run), its score is held to max_rate a second since then, and it
-- earns points only for what it beats the player's best by.
CREATE OR REPLACE FUNCTION public.javeda_submit_run(p_level TEXT, p_score INT, p_metres INT, p_cleared BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  lv javeda_levels;
  me javeda_players;
  prog javeda_progress;
  score INT;
  first_clear BOOLEAN;
  earned INT;
  started TIMESTAMPTZ;
  new_best BOOLEAN;
  album BOOLEAN := false;
  x INT := javeda_points_x();
  ev JSON;
  ch JSON := NULL;
  by_time BOOLEAN := false;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = p_level;
  IF lv IS NULL THEN RAISE EXCEPTION 'no such level' USING ERRCODE = 'P0002'; END IF;
  SELECT * INTO me FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF me IS NULL THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF lv.requires IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM javeda_progress WHERE user_id = uid AND level = lv.requires AND cleared
                                       AND best_score >= lv.requires_score)
     AND NOT EXISTS (SELECT 1 FROM javeda_unlocks WHERE user_id = uid AND level = p_level)
     AND NOT EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = uid)
     AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = uid) THEN
    -- open only thanks to an Hour or a Day (a run that started in time may end up to 15 minutes after it)
    IF NOT javeda_time_open(uid, INTERVAL '15 minutes') THEN RAISE EXCEPTION 'level locked' USING ERRCODE = '42501'; END IF;
    by_time := true;
  END IF;
  IF me.last_run_at IS NOT NULL AND me.last_run_at > now() - INTERVAL '10 seconds' THEN
    RAISE EXCEPTION 'slow down' USING ERRCODE = '53400';
  END IF;

  score := GREATEST(0, LEAST(COALESCE(p_score, 0), lv.max_score));
  SELECT * INTO prog FROM javeda_progress WHERE user_id = uid AND level = p_level;
  new_best := prog IS NULL OR score > prog.best_score;
  IF lv.endless THEN
    DELETE FROM javeda_runs WHERE user_id = uid AND level = p_level RETURNING started_at INTO started;
    IF started IS NULL THEN RAISE EXCEPTION 'no run started' USING ERRCODE = '22023'; END IF;
    score := LEAST(score, FLOOR(lv.max_rate * EXTRACT(EPOCH FROM now() - started))::INT);
    new_best := prog IS NULL OR score > prog.best_score;
    first_clear := false;
    earned := LEAST(40, GREATEST(0, score - COALESCE(prog.best_score, 0)) / lv.score_per_point);
    p_cleared := true;
  ELSE
    first_clear := p_cleared AND (prog IS NULL OR NOT prog.cleared);
    earned := LEAST(40, score / lv.score_per_point)
            + CASE WHEN p_cleared THEN lv.clear_points ELSE 0 END
            + CASE WHEN first_clear THEN lv.first_clear_points ELSE 0 END;
  END IF;

  earned := earned * x;            -- a double points weekend (javeda_points_x)
  INSERT INTO javeda_progress AS g (user_id, level, cleared, best_score, best_metres, runs, clears, first_cleared_at)
  VALUES (uid, p_level, p_cleared, score, GREATEST(0, LEAST(COALESCE(p_metres, 0), 100000)), 1,
          CASE WHEN p_cleared THEN 1 ELSE 0 END, CASE WHEN p_cleared THEN now() END)
  ON CONFLICT (user_id, level) DO UPDATE SET
    cleared          = g.cleared OR EXCLUDED.cleared,
    best_score       = GREATEST(g.best_score, EXCLUDED.best_score),
    best_metres      = GREATEST(g.best_metres, EXCLUDED.best_metres),
    runs             = g.runs + 1,
    clears           = g.clears + EXCLUDED.clears,
    first_cleared_at = COALESCE(g.first_cleared_at, EXCLUDED.first_cleared_at),
    updated_at       = now()
  RETURNING * INTO prog;
  -- cleared on an Hour or a Day: it stays open when the time is up (an unlock, like a key)
  IF by_time AND p_cleared AND NOT lv.endless THEN
    INSERT INTO javeda_unlocks (user_id, level, via) VALUES (uid, p_level, 'time') ON CONFLICT DO NOTHING;
  END IF;
  IF first_clear THEN album := javeda_album_check(uid); END IF;

  UPDATE javeda_players SET points = points + earned, last_run_at = now(), updated_at = now()
  WHERE user_id = uid RETURNING * INTO me;
  ev := javeda_event_run(uid, earned, p_cleared);    -- a season event: its board, its days, its picture
  IF lv.endless THEN ch := javeda_challenge_run(uid, p_level, score, started); END IF;   -- a Monthly or a Super

  RETURN json_build_object('player', row_to_json(me), 'progress', row_to_json(prog),
                           'earned', earned, 'first_clear', first_clear, 'new_best', new_best, 'score', score,
                           'album_complete', album, 'double', x > 1, 'event', ev, 'challenge', ch);
END;
$$;

-- Someone who played as a guest and then signed in brings their clears with
-- them. It works once, only for a brand-new player (made in the last 15
-- minutes, no runs of their own yet), and in level order - so it cannot be
-- used later to mint points. Imported clears earn the first-clear bonus.
CREATE OR REPLACE FUNCTION public.javeda_import_guest(p_progress JSONB)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  me javeda_players;
  lv javeda_levels;
  item JSONB;
  imported INT := 0;
  earned INT := 0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  SELECT * INTO me FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF me IS NULL THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF me.imported_at IS NOT NULL OR me.created_at < now() - INTERVAL '15 minutes'
     OR EXISTS (SELECT 1 FROM javeda_progress WHERE user_id = uid) THEN
    RETURN json_build_object('player', row_to_json(me), 'imported', 0, 'earned', 0);
  END IF;
  -- songs a guest kept open by clearing a daily challenge before getting there (Part 1s only)
  IF jsonb_typeof(p_progress -> '_unlocks') = 'array' THEN
    INSERT INTO javeda_unlocks (user_id, level)
    SELECT uid, l.id FROM javeda_levels l
    WHERE NOT l.endless AND l.id ~ '^lvl[0-9]+$'
      AND l.id IN (SELECT jsonb_array_elements_text(p_progress -> '_unlocks') LIMIT 60)
    ON CONFLICT DO NOTHING;
  END IF;
  FOR lv IN SELECT * FROM javeda_levels ORDER BY sort LOOP
    item := p_progress -> lv.id;
    CONTINUE WHEN item IS NULL OR jsonb_typeof(item) <> 'object';
    CONTINUE WHEN lv.endless;              -- a guest's endless score can't be checked: it stays on the phone
    CONTINUE WHEN EXISTS (SELECT 1 FROM javeda_progress WHERE user_id = uid AND level = lv.id);
    -- a guest clear only counts if the level before it is cleared too (or a daily kept it open)
    CONTINUE WHEN lv.requires IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM javeda_progress WHERE user_id = uid AND level = lv.requires AND cleared
                                      AND best_score >= lv.requires_score)
      AND NOT EXISTS (SELECT 1 FROM javeda_unlocks WHERE user_id = uid AND level = lv.id);
    INSERT INTO javeda_progress (user_id, level, cleared, best_score, best_metres, runs, clears, first_cleared_at)
    VALUES (uid, lv.id,
            COALESCE((item ->> 'cleared')::BOOLEAN, false),
            GREATEST(0, LEAST(COALESCE((item ->> 'best')::INT, 0), lv.max_score)),
            GREATEST(0, LEAST(COALESCE((item ->> 'metres')::INT, 0), 100000)),
            GREATEST(1, LEAST(COALESCE((item ->> 'runs')::INT, 1), 1000)),
            CASE WHEN COALESCE((item ->> 'cleared')::BOOLEAN, false) THEN 1 ELSE 0 END,
            CASE WHEN COALESCE((item ->> 'cleared')::BOOLEAN, false) THEN now() END);
    imported := imported + 1;
    IF COALESCE((item ->> 'cleared')::BOOLEAN, false) THEN earned := earned + lv.first_clear_points; END IF;
  END LOOP;
  PERFORM javeda_album_check(uid);
  UPDATE javeda_players SET points = points + earned, imported_at = now(), updated_at = now()
  WHERE user_id = uid RETURNING * INTO me;
  RETURN json_build_object('player', row_to_json(me), 'imported', imported, 'earned', earned);
END;
$$;

-- a player's own numbers, for the picture sheet (the rule itself is javeda_unlock_met: the page only shows it)
CREATE OR REPLACE FUNCTION public.javeda_my_stats()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT javeda_stats_of(auth.uid()); $$;
REVOKE ALL ON FUNCTION public.javeda_stats_of(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_unlock_met(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_my_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_my_stats() TO authenticated;

REVOKE ALL ON FUNCTION public.javeda_owns(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_join(TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_set_avatar(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_buy_avatar(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_submit_run(TEXT, INT, INT, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_start_run(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_import_guest(JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_album_check(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_join(TEXT, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.javeda_name_price(UUID, TEXT, TEXT, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_rename(TEXT, TEXT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_rename(TEXT, TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_set_avatar(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_buy_avatar(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_submit_run(TEXT, INT, INT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_start_run(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_import_guest(JSONB) TO authenticated;

-- ── Online 1v1 (Level 16, Hoops: LIVE and H-O-R-S-E) ───────────────────────
-- Two real players meet by quick match (Supabase Realtime, nothing stored for that).
-- When a match ends, each of them reports it from their own JAVEDA page: the match id,
-- the mode, who they played and both scores (H-O-R-S-E: letters left, 5 - letters).
-- One report alone does nothing. When the second comes in and says exactly the same
-- (mirrored), the match counts: a win, a loss or a draw on the 1v1 board for both,
-- +25 points for a win and +5 each for a draw - from at most 6 matches a day per
-- player, and at most 2 a day against the same player. Two reports that don't agree
-- count for nobody. Nobody reads or writes these tables directly.
CREATE TABLE IF NOT EXISTS javeda_matches (
  match_id    UUID NOT NULL,
  player      UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  opponent    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  mode        TEXT NOT NULL CHECK (mode IN ('live', 'horse', 'pass', 'cards', 'snap', 'golf', 'hockey')),
  my_score    INT  NOT NULL,
  their_score INT  NOT NULL,
  status      TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'settled', 'disputed')),
  result      TEXT CHECK (result IN ('win', 'loss', 'draw')),
  earned      INT  NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, player)
);
CREATE INDEX IF NOT EXISTS javeda_matches_player_idx ON javeda_matches (player, created_at DESC);
-- Level 20's Pass It On ('pass'), Level 21's Love Cards and Snap ('cards', 'snap') and Level 28's Golf and Hockey
-- ('golf', 'hockey') joined Hoops' two modes: let an older table take them too
ALTER TABLE javeda_matches DROP CONSTRAINT IF EXISTS javeda_matches_mode_check;
ALTER TABLE javeda_matches ADD CONSTRAINT javeda_matches_mode_check CHECK (mode IN ('live', 'horse', 'pass', 'cards', 'snap', 'golf', 'hockey'));

CREATE TABLE IF NOT EXISTS javeda_1v1 (
  user_id    UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  wins       INT NOT NULL DEFAULT 0,
  losses     INT NOT NULL DEFAULT 0,
  draws      INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE javeda_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_1v1     ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_matches_read ON javeda_matches;
DROP POLICY IF EXISTS javeda_1v1_read     ON javeda_1v1;
CREATE POLICY javeda_matches_read ON javeda_matches FOR SELECT USING (auth.uid() = player);
CREATE POLICY javeda_1v1_read     ON javeda_1v1     FOR SELECT USING (true);
REVOKE ALL ON javeda_matches, javeda_1v1 FROM anon, authenticated;
GRANT SELECT ON javeda_1v1 TO anon, authenticated;
GRANT SELECT ON javeda_matches TO authenticated;

-- the 1v1 board: one row per player who has played a counted match
DROP VIEW IF EXISTS javeda_1v1_board;
CREATE VIEW javeda_1v1_board WITH (security_invoker = true) AS
SELECT p.username, p.avatar, v.wins, v.losses, v.draws, (p.album_completed_at IS NOT NULL) AS album_complete
FROM javeda_1v1 v JOIN javeda_players p ON p.user_id = v.user_id;
GRANT SELECT ON javeda_1v1_board TO anon, authenticated;

-- ── Online golf for 3 or 4 (Level 28, GO!) ──────────────────────────────────
-- Three or four real players meet by quick match and play the same nine holes at the same time. When the game ends,
-- each reports it from their own JAVEDA page: the game id, the mode, everyone in it (in seat order), the holes each
-- won and the strokes each took, and who left during the game. It counts when everyone who didn't leave has reported
-- and every report says exactly the same; reports that don't agree count for nobody. Places: the most holes, then the
-- fewest strokes; level on both is a shared place. Points: with 3, 25 / 10 / 0; with 4, 25 / 15 / 5 / 0; a shared
-- place earns the points of the place below it. On the Online record: 1st alone is a win, a shared 1st a draw, the
-- rest a loss. Points from at most 6 online games a day per player (1v1s and these together). Someone who left gets
-- nothing. Nobody reads or writes this table directly.
CREATE TABLE IF NOT EXISTS javeda_group_matches (
  match_id   UUID NOT NULL,
  player     UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  mode       TEXT NOT NULL CHECK (mode IN ('golf3', 'golf4')),
  players    UUID[] NOT NULL,
  holes      INT[]  NOT NULL,
  strokes    INT[]  NOT NULL,
  left_ids   UUID[] NOT NULL DEFAULT '{}',
  status     TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'settled', 'disputed')),
  place      INT,
  result     TEXT CHECK (result IN ('win', 'loss', 'draw')),
  earned     INT  NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, player)
);
CREATE INDEX IF NOT EXISTS javeda_group_matches_player_idx ON javeda_group_matches (player, created_at DESC);
ALTER TABLE javeda_group_matches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_group_matches_read ON javeda_group_matches;
CREATE POLICY javeda_group_matches_read ON javeda_group_matches FOR SELECT USING (auth.uid() = player);
REVOKE ALL ON javeda_group_matches FROM anon, authenticated;
GRANT SELECT ON javeda_group_matches TO authenticated;

CREATE OR REPLACE FUNCTION public.javeda_report_match(p_match UUID, p_mode TEXT, p_opponent UUID, p_my INT, p_their INT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  -- letters left; pairs; points; golf: holes x 100 + 99 - strokes (level on holes, the fewer strokes wins); hockey: rounds
  cap INT := CASE WHEN p_mode IN ('horse', 'pass') THEN 5 WHEN p_mode = 'cards' THEN 10 WHEN p_mode = 'snap' THEN 100
                  WHEN p_mode = 'golf' THEN 999 WHEN p_mode = 'hockey' THEN 3 ELSE 350000 END;
  mine javeda_matches;
  theirs javeda_matches;
  me javeda_players;
  r_me TEXT;
  r_them TEXT;
  pts_me INT;
  pts_them INT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF p_mode IS NULL OR p_mode NOT IN ('live', 'horse', 'pass', 'cards', 'snap', 'golf', 'hockey') THEN RAISE EXCEPTION 'no such mode' USING ERRCODE = '22023'; END IF;
  IF p_match IS NULL OR p_opponent IS NULL OR p_opponent = uid THEN RAISE EXCEPTION 'no opponent' USING ERRCODE = '22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = p_opponent) THEN RAISE EXCEPTION 'no such player' USING ERRCODE = 'P0002'; END IF;
  -- the two reports of one match take turns here, so the second always sees the first
  PERFORM pg_advisory_xact_lock(hashtextextended(p_match::TEXT, 16));

  SELECT * INTO mine FROM javeda_matches WHERE match_id = p_match AND player = uid;
  IF mine.match_id IS NULL THEN
    -- a match is the two of them: nobody else reports into it
    IF EXISTS (SELECT 1 FROM javeda_matches WHERE match_id = p_match AND (player <> p_opponent OR opponent <> uid)) THEN
      RAISE EXCEPTION 'not your match' USING ERRCODE = '42501';
    END IF;
    INSERT INTO javeda_matches (match_id, player, opponent, mode, my_score, their_score)
    VALUES (p_match, uid, p_opponent, p_mode, GREATEST(0, LEAST(COALESCE(p_my, 0), cap)), GREATEST(0, LEAST(COALESCE(p_their, 0), cap)))
    RETURNING * INTO mine;
  END IF;

  SELECT * INTO theirs FROM javeda_matches WHERE match_id = p_match AND player = mine.opponent;
  IF mine.status = 'waiting' AND theirs.match_id IS NOT NULL THEN
    IF theirs.opponent = uid AND theirs.mode = mine.mode AND theirs.my_score = mine.their_score AND theirs.their_score = mine.my_score THEN
      r_me   := CASE WHEN mine.my_score > mine.their_score THEN 'win' WHEN mine.my_score < mine.their_score THEN 'loss' ELSE 'draw' END;
      r_them := CASE r_me WHEN 'win' THEN 'loss' WHEN 'loss' THEN 'win' ELSE 'draw' END;
      pts_me   := CASE r_me   WHEN 'win' THEN 25 WHEN 'draw' THEN 5 ELSE 0 END;
      pts_them := CASE r_them WHEN 'win' THEN 25 WHEN 'draw' THEN 5 ELSE 0 END;
      IF (SELECT count(*) FROM javeda_matches WHERE player = uid AND earned > 0 AND created_at > now() - INTERVAL '1 day')
         + (SELECT count(*) FROM javeda_group_matches WHERE player = uid AND earned > 0 AND created_at > now() - INTERVAL '1 day') >= 6
         OR (SELECT count(*) FROM javeda_matches WHERE player = uid AND opponent = theirs.player AND earned > 0 AND created_at > now() - INTERVAL '1 day') >= 2 THEN
        pts_me := 0;
      END IF;
      IF (SELECT count(*) FROM javeda_matches WHERE player = theirs.player AND earned > 0 AND created_at > now() - INTERVAL '1 day')
         + (SELECT count(*) FROM javeda_group_matches WHERE player = theirs.player AND earned > 0 AND created_at > now() - INTERVAL '1 day') >= 6
         OR (SELECT count(*) FROM javeda_matches WHERE player = theirs.player AND opponent = uid AND earned > 0 AND created_at > now() - INTERVAL '1 day') >= 2 THEN
        pts_them := 0;
      END IF;
      UPDATE javeda_matches SET status = 'settled', result = r_me, earned = pts_me WHERE match_id = p_match AND player = uid RETURNING * INTO mine;
      UPDATE javeda_matches SET status = 'settled', result = r_them, earned = pts_them WHERE match_id = p_match AND player = theirs.player;
      INSERT INTO javeda_1v1 AS v (user_id, wins, losses, draws)
      VALUES (uid,           (r_me = 'win')::INT,   (r_me = 'loss')::INT,   (r_me = 'draw')::INT),
             (theirs.player, (r_them = 'win')::INT, (r_them = 'loss')::INT, (r_them = 'draw')::INT)
      ON CONFLICT (user_id) DO UPDATE SET wins = v.wins + EXCLUDED.wins, losses = v.losses + EXCLUDED.losses,
                                          draws = v.draws + EXCLUDED.draws, updated_at = now();
      UPDATE javeda_players SET points = points + pts_me, updated_at = now() WHERE user_id = uid;
      UPDATE javeda_players SET points = points + pts_them, updated_at = now() WHERE user_id = theirs.player;
    ELSE
      UPDATE javeda_matches SET status = 'disputed' WHERE match_id = p_match;
      SELECT * INTO mine FROM javeda_matches WHERE match_id = p_match AND player = uid;
    END IF;
  END IF;

  SELECT * INTO me FROM javeda_players WHERE user_id = uid;
  RETURN json_build_object('status', mine.status, 'result', mine.result, 'earned', mine.earned, 'player', row_to_json(me),
                           'record', (SELECT row_to_json(v) FROM (SELECT wins, losses, draws FROM javeda_1v1 WHERE user_id = uid) v));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_report_match(UUID, TEXT, UUID, INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_report_match(UUID, TEXT, UUID, INT, INT) TO authenticated;

CREATE OR REPLACE FUNCTION public.javeda_report_group(p_match UUID, p_mode TEXT, p_players UUID[], p_holes INT[], p_strokes INT[], p_left UUID[])
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  n INT := CASE p_mode WHEN 'golf3' THEN 3 WHEN 'golf4' THEN 4 END;
  lft UUID[] := ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(p_left, '{}'::UUID[])) x ORDER BY x);
  mine javeda_group_matches;
  r javeda_group_matches;
  me javeda_players;
  i INT;
  j INT;
  pl INT;
  shared BOOLEAN;
  pts INT;
  res TEXT;
  table_pts INT[];
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF n IS NULL THEN RAISE EXCEPTION 'no such mode' USING ERRCODE = '22023'; END IF;
  IF p_match IS NULL OR array_length(p_players, 1) IS DISTINCT FROM n OR array_length(p_holes, 1) IS DISTINCT FROM n
     OR array_length(p_strokes, 1) IS DISTINCT FROM n OR (SELECT count(DISTINCT x) FROM unnest(p_players) x) <> n
     OR NOT (uid = ANY(p_players)) OR uid = ANY(lft) OR NOT (lft <@ p_players) THEN
    RAISE EXCEPTION 'not a game you were in' USING ERRCODE = '22023';
  END IF;
  -- nine holes: each won by one player at most, and at least a stroke a hole
  IF EXISTS (SELECT 1 FROM unnest(p_holes) h WHERE h IS NULL OR h < 0 OR h > 9) OR (SELECT sum(h) FROM unnest(p_holes) h) > 9
     OR EXISTS (SELECT 1 FROM unnest(p_strokes) k WHERE k IS NULL OR k < 9 OR k > 81) THEN
    RAISE EXCEPTION 'not a possible result' USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(*) FROM javeda_players WHERE user_id = ANY(p_players)) <> n THEN RAISE EXCEPTION 'no such player' USING ERRCODE = 'P0002'; END IF;
  -- the reports of one game take turns here, so the last always sees the others
  PERFORM pg_advisory_xact_lock(hashtextextended(p_match::TEXT, 17));

  SELECT * INTO mine FROM javeda_group_matches WHERE match_id = p_match AND player = uid;
  IF mine.match_id IS NULL THEN
    -- a game is the players in it: nobody else reports into it
    IF EXISTS (SELECT 1 FROM javeda_group_matches WHERE match_id = p_match AND players <> p_players) THEN
      RAISE EXCEPTION 'not your game' USING ERRCODE = '42501';
    END IF;
    INSERT INTO javeda_group_matches (match_id, player, mode, players, holes, strokes, left_ids)
    VALUES (p_match, uid, p_mode, p_players, p_holes, p_strokes, lft)
    RETURNING * INTO mine;
  END IF;

  IF mine.status = 'waiting' THEN
    IF EXISTS (SELECT 1 FROM javeda_group_matches WHERE match_id = p_match
               AND (mode <> mine.mode OR players <> mine.players OR holes <> mine.holes OR strokes <> mine.strokes OR left_ids <> mine.left_ids)) THEN
      UPDATE javeda_group_matches SET status = 'disputed' WHERE match_id = p_match;
    ELSIF (SELECT count(*) FROM javeda_group_matches WHERE match_id = p_match) = n - COALESCE(array_length(mine.left_ids, 1), 0) THEN
      -- everyone who stayed has said the same: the places, the points, the record
      table_pts := CASE n WHEN 3 THEN ARRAY[25, 10, 0] ELSE ARRAY[25, 15, 5, 0] END;
      FOR r IN SELECT * FROM javeda_group_matches WHERE match_id = p_match LOOP
        i := array_position(mine.players, r.player);
        pl := 1; shared := false;
        FOR j IN 1..n LOOP
          IF j <> i THEN
            IF mine.holes[j] > mine.holes[i] OR (mine.holes[j] = mine.holes[i] AND mine.strokes[j] < mine.strokes[i]) THEN pl := pl + 1;
            ELSIF mine.holes[j] = mine.holes[i] AND mine.strokes[j] = mine.strokes[i] THEN shared := true; END IF;
          END IF;
        END LOOP;
        pts := COALESCE(table_pts[pl + CASE WHEN shared THEN 1 ELSE 0 END], 0);
        res := CASE WHEN pl = 1 AND NOT shared THEN 'win' WHEN pl = 1 THEN 'draw' ELSE 'loss' END;
        IF (SELECT count(*) FROM javeda_matches WHERE player = r.player AND earned > 0 AND created_at > now() - INTERVAL '1 day')
         + (SELECT count(*) FROM javeda_group_matches WHERE player = r.player AND earned > 0 AND created_at > now() - INTERVAL '1 day') >= 6 THEN
          pts := 0;
        END IF;
        UPDATE javeda_group_matches SET status = 'settled', place = pl, result = res, earned = pts WHERE match_id = p_match AND player = r.player;
        INSERT INTO javeda_1v1 AS v (user_id, wins, losses, draws)
        VALUES (r.player, (res = 'win')::INT, (res = 'loss')::INT, (res = 'draw')::INT)
        ON CONFLICT (user_id) DO UPDATE SET wins = v.wins + EXCLUDED.wins, losses = v.losses + EXCLUDED.losses,
                                            draws = v.draws + EXCLUDED.draws, updated_at = now();
        UPDATE javeda_players SET points = points + pts, updated_at = now() WHERE user_id = r.player;
      END LOOP;
    END IF;
    SELECT * INTO mine FROM javeda_group_matches WHERE match_id = p_match AND player = uid;
  END IF;

  SELECT * INTO me FROM javeda_players WHERE user_id = uid;
  RETURN json_build_object('status', mine.status, 'place', mine.place, 'result', mine.result, 'earned', mine.earned, 'player', row_to_json(me),
                           'record', (SELECT row_to_json(v) FROM (SELECT wins, losses, draws FROM javeda_1v1 WHERE user_id = uid) v));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_report_group(UUID, TEXT, UUID[], INT[], INT[], UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_report_group(UUID, TEXT, UUID[], INT[], INT[], UUID[]) TO authenticated;

-- ── The daily challenge ─────────────────────────────────────────────────────
-- One level a day for everyone: Part 1 of one song (lvlN), with a scoreboard of its own (the best score that day)
-- that starts empty every day. The day is Brussels time. The songs come round in a fixed shuffled order, so no song
-- comes back within 28 days. Open to every player whether they have reached that song or not - a taste of the album.
-- Clear it and it's a real clear: a song you hadn't got to yet stays open for you (javeda_unlocks), and the run
-- counts like any other run of that level (the hub sends it on to javeda_submit_run). A run is started with
-- javeda_start_daily, which fixes the day and the level it counts for.
CREATE TABLE IF NOT EXISTS javeda_daily_scores (
  day        DATE NOT NULL,
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level      TEXT NOT NULL REFERENCES javeda_levels(id),
  best_score INT  NOT NULL DEFAULT 0,
  runs       INT  NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (day, user_id)
);
CREATE INDEX IF NOT EXISTS javeda_daily_scores_day_idx ON javeda_daily_scores (day, best_score DESC);
-- a daily run in progress, one per player; javeda_submit_daily uses it up. Nobody reads or writes it directly.
CREATE TABLE IF NOT EXISTS javeda_daily_runs (
  user_id    UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  level      TEXT NOT NULL REFERENCES javeda_levels(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- a song's Part 1 a player may play before reaching it: a daily challenge cleared there keeps it open. Its Parts 2-3
-- then open as usual when it's cleared; the next song still waits until they get there the normal way (the hub
-- keeps to that). Each player reads their own; nobody writes it directly.
CREATE TABLE IF NOT EXISTS javeda_unlocks (
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level      TEXT NOT NULL REFERENCES javeda_levels(id),
  via        TEXT NOT NULL DEFAULT 'daily',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, level)
);
ALTER TABLE javeda_daily_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_daily_runs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_unlocks      ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_daily_scores_read ON javeda_daily_scores;
CREATE POLICY javeda_daily_scores_read ON javeda_daily_scores FOR SELECT USING (true);
DROP POLICY IF EXISTS javeda_unlocks_read ON javeda_unlocks;
CREATE POLICY javeda_unlocks_read ON javeda_unlocks FOR SELECT USING (auth.uid() = user_id);
REVOKE ALL ON javeda_daily_scores, javeda_daily_runs, javeda_unlocks FROM anon, authenticated;
GRANT SELECT ON javeda_daily_scores TO anon, authenticated;
GRANT SELECT ON javeda_unlocks TO authenticated;

DROP VIEW IF EXISTS javeda_daily_board;
CREATE VIEW javeda_daily_board WITH (security_invoker = true) AS
SELECT d.day, d.level, p.username, p.avatar, d.best_score, (p.album_completed_at IS NOT NULL) AS album_complete
FROM javeda_daily_scores d JOIN javeda_players p ON p.user_id = d.user_id
WHERE d.best_score > 0;
GRANT SELECT ON javeda_daily_board TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_daily_level(p_day DATE)
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  -- until 10 November 2026: Part 1 of a song, never Level 1 Part 1 (it's open for everyone anyway: on its day the next
  -- song in the rotation). From 11 November: never the opening part of a song that has more - its Part 2, 3 or 4 - and
  -- the songs with one part as they are (Level 1 still never): harder, and a new rotation.
  WITH pool AS (SELECT id, row_number() OVER (ORDER BY md5('javeda-daily-' || id)) - 1 AS i, count(*) OVER () AS n
                FROM javeda_levels WHERE NOT endless AND id ~ '^lvl[0-9]+$'),
       pick AS (SELECT id, i, n FROM pool WHERE i = (((p_day - DATE '2026-11-01') % n) + n) % n),
       old AS (SELECT CASE WHEN pick.id = 'lvl1' THEN (SELECT p.id FROM pool p WHERE p.i = (pick.i + 1) % pick.n) ELSE pick.id END AS id FROM pick),
       pool2 AS (SELECT l.id, row_number() OVER (ORDER BY md5('javeda-daily2-' || l.id)) - 1 AS i, count(*) OVER () AS n
                 FROM javeda_levels l WHERE NOT l.endless AND l.id ~ '^lvl[0-9]+[b-d]?$' AND l.id <> 'lvl1'
                   AND NOT (l.id ~ '^lvl[0-9]+$' AND EXISTS (SELECT 1 FROM javeda_levels m WHERE m.id = l.id || 'b'))),
       new AS (SELECT id FROM pool2 WHERE i = (((p_day - DATE '2026-11-11') % n) + n) % n)
  SELECT CASE WHEN p_day < DATE '2026-11-11' THEN (SELECT id FROM old) ELSE (SELECT id FROM new) END;
$$;

-- today's challenge, for anyone (guests see it too)
CREATE OR REPLACE FUNCTION public.javeda_daily()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT json_build_object('day', d, 'level', javeda_daily_level(d))
  FROM (SELECT (now() AT TIME ZONE 'Europe/Brussels')::DATE AS d) t;
$$;

CREATE OR REPLACE FUNCTION public.javeda_start_daily()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  d DATE := (now() AT TIME ZONE 'Europe/Brussels')::DATE;
  lvl TEXT := javeda_daily_level((now() AT TIME ZONE 'Europe/Brussels')::DATE);
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  INSERT INTO javeda_daily_runs (user_id, day, level, started_at) VALUES (uid, d, lvl, now())
  ON CONFLICT (user_id) DO UPDATE SET day = EXCLUDED.day, level = EXCLUDED.level, started_at = now();
  RETURN json_build_object('day', d, 'level', lvl);
END;
$$;

-- a daily run is over: it counts for the day it started on (a run over midnight still counts for that day).
-- Cleared, the level stays open for the player ('kept').
DROP FUNCTION IF EXISTS public.javeda_submit_daily(INT);
CREATE OR REPLACE FUNCTION public.javeda_submit_daily(p_score INT, p_cleared BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  run javeda_daily_runs;
  lv javeda_levels;
  score INT;
  was INT;
  row javeda_daily_scores;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  DELETE FROM javeda_daily_runs WHERE user_id = uid RETURNING * INTO run;
  IF run.user_id IS NULL THEN RAISE EXCEPTION 'no run started' USING ERRCODE = '22023'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = run.level;
  score := GREATEST(0, LEAST(COALESCE(p_score, 0), lv.max_score));
  IF lv.endless THEN score := LEAST(score, FLOOR(lv.max_rate * EXTRACT(EPOCH FROM now() - run.started_at))::INT); END IF;
  SELECT best_score INTO was FROM javeda_daily_scores WHERE day = run.day AND user_id = uid;
  INSERT INTO javeda_daily_scores AS s (day, user_id, level, best_score, runs) VALUES (run.day, uid, run.level, score, 1)
  ON CONFLICT (day, user_id) DO UPDATE SET best_score = GREATEST(s.best_score, EXCLUDED.best_score), runs = s.runs + 1, updated_at = now()
  RETURNING * INTO row;
  IF p_cleared THEN
    INSERT INTO javeda_unlocks (user_id, level) VALUES (uid, run.level) ON CONFLICT DO NOTHING;
  END IF;
  RETURN json_build_object('day', run.day, 'level', run.level, 'score', score, 'best', row.best_score, 'kept', COALESCE(p_cleared, false),
                           'new_best', was IS NULL OR score > was,
                           'rank', (SELECT count(*) + 1 FROM javeda_daily_scores WHERE day = run.day AND best_score > row.best_score));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_daily_level(DATE) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.javeda_start_daily() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_submit_daily(INT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_daily_level(DATE) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_daily() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_start_daily() TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_submit_daily(INT, BOOLEAN) TO authenticated;

-- ── Where players get stuck (creators only) ─────────────────────────────────
-- Per level that isn't endless: how many players could play it (its gate cleared, no gate, or kept open by a daily), how many tried, how
-- many cleared it, how many tried and never did (stuck), and all their runs and clears. Creators' own runs are left
-- out, so testing doesn't skew it. Guests aren't in it (their runs stay on their phone).
CREATE OR REPLACE FUNCTION public.javeda_level_stats()
RETURNS TABLE (level TEXT, num INT, sort INT, could INT, tried INT, cleared INT, stuck INT, runs INT, clears INT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  WITH g AS (SELECT * FROM javeda_progress pr WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = pr.user_id)),
       pl AS (SELECT count(*)::INT AS n FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id))
  SELECT l.id, l.num, l.sort,
         CASE WHEN l.requires IS NULL THEN (SELECT n FROM pl)
              ELSE (SELECT count(*)::INT FROM (
                      SELECT g.user_id FROM g WHERE g.level = l.requires AND g.cleared AND g.best_score >= l.requires_score
                      UNION
                      SELECT u.user_id FROM javeda_unlocks u WHERE u.level = l.id
                        AND NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = u.user_id)) w) END,
         (SELECT count(*)::INT FROM g WHERE g.level = l.id AND g.runs > 0),
         (SELECT count(*)::INT FROM g WHERE g.level = l.id AND g.cleared),
         (SELECT count(*)::INT FROM g WHERE g.level = l.id AND g.runs > 0 AND NOT g.cleared),
         (SELECT COALESCE(sum(g.runs), 0)::INT FROM g WHERE g.level = l.id),
         (SELECT COALESCE(sum(g.clears), 0)::INT FROM g WHERE g.level = l.id)
  FROM javeda_levels l WHERE NOT l.endless ORDER BY l.sort;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_level_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_level_stats() TO authenticated;

-- ── Accounts: delete your own, and the creator's list of players and app downloads ──
-- The app on a phone or computer (Get the app): one row per install - a random id the app makes, the kind of device,
-- when it came and when it was last opened from the home screen. Nothing else about the device. Not public: only
-- javeda_app_seen writes it and only javeda_creator_overview reads it.
CREATE TABLE IF NOT EXISTS javeda_app_devices (
  device_id  UUID PRIMARY KEY,
  platform   TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'desktop')),
  -- where it came from: web = Get the app (home screen), play = Google Play, appstore = Apple's App Store
  source     TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'play', 'appstore')),
  user_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  first_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  opened_at  TIMESTAMPTZ,
  opens      INT NOT NULL DEFAULT 0
);
-- (the source came on 2026-11-14, with the store apps: every install before it is a home-screen one)
ALTER TABLE javeda_app_devices ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'play', 'appstore'));
ALTER TABLE javeda_app_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_app_devices FROM anon, authenticated;

-- the hub says so when the app is installed (where the browser tells it) and every time it opens from the home screen
-- or a store app; an open counts once per half hour. p_source is new and 'web' when it isn't sent, so the hub that's
-- live today (it sends three) keeps counting the same way. The old three-part one goes, so a call can't match both.
DROP FUNCTION IF EXISTS public.javeda_app_seen(UUID, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.javeda_app_seen(p_device UUID, p_platform TEXT, p_how TEXT, p_source TEXT DEFAULT 'web')
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  opened BOOLEAN := COALESCE(p_how = 'open', false);
BEGIN
  IF p_device IS NULL OR p_platform IS NULL OR p_platform NOT IN ('ios', 'android', 'desktop') THEN RETURN; END IF;
  IF p_source IS NULL OR p_source NOT IN ('web', 'play', 'appstore') THEN RETURN; END IF;
  -- a flood of made-up installs is cut off (60 new ones a minute is far more than real)
  IF (SELECT count(*) FROM javeda_app_devices WHERE first_at > now() - interval '1 minute') >= 60
     AND NOT EXISTS (SELECT 1 FROM javeda_app_devices WHERE device_id = p_device) THEN RETURN; END IF;
  -- an install keeps the source it came with (each source has its own id on the phone)
  INSERT INTO javeda_app_devices (device_id, platform, source, user_id, opened_at, opens)
  VALUES (p_device, p_platform, p_source, auth.uid(), CASE WHEN opened THEN now() END, CASE WHEN opened THEN 1 ELSE 0 END)
  ON CONFLICT (device_id) DO UPDATE SET
    user_id = COALESCE(auth.uid(), javeda_app_devices.user_id),
    opens = javeda_app_devices.opens + CASE WHEN opened AND (javeda_app_devices.opened_at IS NULL
              OR javeda_app_devices.opened_at < now() - interval '30 minutes') THEN 1 ELSE 0 END,
    opened_at = CASE WHEN opened THEN now() ELSE javeda_app_devices.opened_at END;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_app_seen(UUID, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_app_seen(UUID, TEXT, TEXT, TEXT) TO anon, authenticated;

-- Delete my account (the hub asks twice first). A JAVEDA login is a Lightning Wolves login, so when it is also used
-- for the Studio or the Wolf Hub (a paid plan, or anything of theirs in those tables) only the JAVEDA player goes -
-- name, progress, points, pictures, runs and scores (they hang off javeda_players) - and the login stays. Otherwise
-- the login itself is deleted, and everything of theirs with it (ON DELETE CASCADE). A creator can't do it here.
CREATE OR REPLACE FUNCTION public.javeda_delete_account()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid  UUID := auth.uid();
  used BOOLEAN := false;
  r    RECORD;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Log in first' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = uid) THEN
    RAISE EXCEPTION 'A creator account can''t be deleted here' USING ERRCODE = '42501';
  END IF;
  IF to_regclass('public.profiles') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = $1
               AND (COALESCE(tier, ''free'') <> ''free'' OR stripe_subscription_id IS NOT NULL))' INTO used USING uid;
  END IF;
  IF NOT used THEN
    FOR r IN SELECT c.table_name AS t, c.column_name AS col
             FROM information_schema.columns c
             JOIN information_schema.tables tb ON tb.table_schema = c.table_schema AND tb.table_name = c.table_name AND tb.table_type = 'BASE TABLE'
             WHERE c.table_schema = 'public' AND c.data_type = 'uuid' AND c.table_name NOT LIKE 'javeda%' AND c.table_name <> 'profiles'
               AND c.column_name IN ('user_id', 'author_id', 'sender_id', 'recipient_id', 'referrer_id', 'referred_user_id') LOOP
      EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I WHERE %I = $1)', r.t, r.col) INTO used USING uid;
      EXIT WHEN used;
    END LOOP;
  END IF;
  UPDATE javeda_app_devices SET user_id = NULL WHERE user_id = uid;
  IF used THEN
    DELETE FROM javeda_players WHERE user_id = uid;
    RETURN json_build_object('deleted', 'javeda');
  END IF;
  DELETE FROM auth.users WHERE id = uid;
  RETURN json_build_object('deleted', 'account');
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_delete_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_delete_account() TO authenticated;

-- JAVEDA news by email: only the players who said yes - a box when the account is made, and one in the profile to
-- switch it on or off. since = when they said yes. A player sees only their own row; the creators see who in the
-- overview. Deleting the player (or the whole account) deletes it too.
CREATE TABLE IF NOT EXISTS javeda_news (
  user_id UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  since   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE javeda_news ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_news_read ON javeda_news;
CREATE POLICY javeda_news_read ON javeda_news FOR SELECT USING (auth.uid() = user_id);
REVOKE ALL ON javeda_news FROM anon, authenticated;
GRANT SELECT ON javeda_news TO authenticated;

CREATE OR REPLACE FUNCTION public.javeda_set_news(p_on BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Log in first' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN
    RAISE EXCEPTION 'Make your player first' USING ERRCODE = 'P0002';
  END IF;
  IF COALESCE(p_on, false) THEN
    INSERT INTO javeda_news (user_id) VALUES (uid) ON CONFLICT (user_id) DO NOTHING;   -- keeps the first yes
  ELSE
    DELETE FROM javeda_news WHERE user_id = uid;
  END IF;
  RETURN COALESCE(p_on, false);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_set_news(BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_set_news(BOOLEAN) TO authenticated;

-- The creator's overview: every player with an account (newest first) with their email and whether they want
-- news, and the app downloads: by device, and by where they came from (home screen, Google Play, App Store).
CREATE OR REPLACE FUNCTION public.javeda_creator_overview()
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN json_build_object(
    'downloads', (SELECT json_build_object(
        'total',    count(*),
        'ios',      count(*) FILTER (WHERE platform = 'ios'),
        'android',  count(*) FILTER (WHERE platform = 'android'),
        'desktop',  count(*) FILTER (WHERE platform = 'desktop'),
        'web',      count(*) FILTER (WHERE source = 'web'),
        'play',     count(*) FILTER (WHERE source = 'play'),
        'appstore', count(*) FILTER (WHERE source = 'appstore'),
        'stores_week', count(*) FILTER (WHERE source <> 'web' AND first_at > now() - interval '7 days'),
        'week',     count(*) FILTER (WHERE first_at > now() - interval '7 days'),
        'active',   count(*) FILTER (WHERE opened_at > now() - interval '7 days'))
      FROM javeda_app_devices),
    'players', (SELECT COALESCE(json_agg(x ORDER BY x.joined DESC), '[]'::json) FROM (
        SELECT p.username AS name, u.email, p.avatar, p.points, p.created_at AS joined, p.last_run_at AS played,
               (SELECT count(*) FROM javeda_progress g JOIN javeda_levels l ON l.id = g.level
                 WHERE g.user_id = p.user_id AND g.cleared AND NOT l.endless)::INT AS parts,
               EXISTS (SELECT 1 FROM javeda_app_devices d WHERE d.user_id = p.user_id) AS app,
               EXISTS (SELECT 1 FROM javeda_news n WHERE n.user_id = p.user_id) AS news,
               EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id) AS creator,
               -- used the key from Zirka's packs (javeda_badge_codes 'pack'): when
               (SELECT min(r.redeemed_at) FROM javeda_redemptions r JOIN javeda_badge_codes b ON b.code = r.code AND b.badge = 'pack'
                 WHERE r.user_id = p.user_id) AS pack
        FROM javeda_players p LEFT JOIN auth.users u ON u.id = p.user_id) x),
    -- getting guests to make an account: the installs with none, the card, the notification
    'guests', (SELECT json_build_object(
        'app',         count(*) FILTER (WHERE d.user_id IS NULL),
        'ios',         count(*) FILTER (WHERE d.user_id IS NULL AND d.platform = 'ios'),
        'android',     count(*) FILTER (WHERE d.user_id IS NULL AND d.platform = 'android'),
        'desktop',     count(*) FILTER (WHERE d.user_id IS NULL AND d.platform = 'desktop'),
        'week',        count(*) FILTER (WHERE d.user_id IS NULL AND d.first_at > now() - interval '7 days'),
        'card_seen',   count(*) FILTER (WHERE d.card_shown > 0),
        'card_create', count(*) FILTER (WHERE d.card_create > 0),
        'card_joined', count(*) FILTER (WHERE d.card_shown > 0 AND d.user_id IS NOT NULL),
        'push_guests', (SELECT count(*) FROM javeda_push s WHERE s.user_id IS NULL),
        'push_sent',   (SELECT count(*) FROM javeda_push s WHERE s.acct_sent IS NOT NULL),
        'push_joined', (SELECT count(*) FROM javeda_push s WHERE s.acct_sent IS NOT NULL AND s.user_id IS NOT NULL),
        'push_wait',   (SELECT count(*) FROM javeda_push s WHERE s.user_id IS NULL AND s.daily AND s.acct_sent IS NULL),
        'push_last',   (SELECT max(s.acct_sent) FROM javeda_push s),
        'push_on',     (SELECT st.acct_push_at FROM javeda_settings st WHERE st.id),
        'since',       (SELECT st.acct_card_since FROM javeda_settings st WHERE st.id),
        'joined_since', (SELECT count(*) FROM javeda_players p WHERE p.created_at >= (SELECT st.acct_card_since FROM javeda_settings st WHERE st.id)
                           AND NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id)))
      FROM javeda_app_devices d)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_creator_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_creator_overview() TO authenticated;

-- ── The JAVEDA Pass ─────────────────────────────────────────────────────────
-- The whole game is free if you can finish it: clearing a part opens the next one, for everyone. The JAVEDA Pass only
-- skips the wait: every part, endless and remix, HYPERDRIVE and the album marathon open straight away. EUR 4.99 once
-- through Stripe (the server's /api/javeda/pass/*, which call javeda_grant_pass), or an EVEN or merch code. Points,
-- pictures and the album badge still come from playing. Creators need no Pass.
-- pass_on only says the Pass is on sale in the hub: a Pass or a code works either way.
--   UPDATE javeda_settings SET pass_on = true;

-- one row: the switches for the whole game (re-running this file never flips them)
CREATE TABLE IF NOT EXISTS javeda_settings (
  id      BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  pass_on BOOLEAN NOT NULL DEFAULT false
);
INSERT INTO javeda_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;
-- the video box's own list, for when YouTube's feed is off (server.js /api/javeda/videos): video IDs, newest first
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS videos TEXT[];
-- what a new name costs after the free one (javeda_rename). Change it any time:
--   UPDATE javeda_settings SET name_cost = 1000;
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS name_cost INT NOT NULL DEFAULT 1000 CHECK (name_cost >= 0);

CREATE TABLE IF NOT EXISTS javeda_passes (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  source     TEXT NOT NULL CHECK (source IN ('stripe', 'even', 'merch', 'gift')),
  merch      BOOLEAN NOT NULL DEFAULT false,   -- came with a merch code (a record: it opens the same as any Pass)
  ref        TEXT,                             -- the Stripe checkout session, or the code
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- a code is kept as its letters and digits, upper case (EVEN7K3PQ9XW, shown as EVEN-7K3P-Q9XW). One code can be
-- shared: max_uses (none = no limit) and expires_at (none = never) bound it, active switches it off.
CREATE TABLE IF NOT EXISTS javeda_codes (
  code       TEXT PRIMARY KEY CHECK (code ~ '^[A-Z0-9]{6,32}$'),
  kind       TEXT NOT NULL CHECK (kind IN ('even', 'merch')),
  note       TEXT,
  max_uses   INT CHECK (max_uses IS NULL OR max_uses > 0),
  uses       INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_redemptions (
  code        TEXT NOT NULL REFERENCES javeda_codes(code) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (code, user_id)
);
-- every try at a code, so nobody can guess one: 10 an hour per player
CREATE TABLE IF NOT EXISTS javeda_code_tries (
  user_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tried_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS javeda_code_tries_idx ON javeda_code_tries (user_id, tried_at);
-- a code that also gives a badge on the boards and in the chat (2026-12-07: 'pack' = the key in Zirka's packs, the
-- PACK OPENER badge, javeda_name_badges in supabase-javeda-ranks.sql). Service role only, like the codes.
CREATE TABLE IF NOT EXISTS javeda_badge_codes (
  code  TEXT PRIMARY KEY REFERENCES javeda_codes(code) ON DELETE CASCADE,
  badge TEXT NOT NULL CHECK (badge IN ('pack'))
);
-- keys > 0: the code gives that many song keys (javeda_use_key) instead of the Pass (Zirka's packs: 5)
ALTER TABLE javeda_badge_codes ADD COLUMN IF NOT EXISTS keys INT NOT NULL DEFAULT 0;
ALTER TABLE javeda_badge_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_badge_codes FROM anon, authenticated;
ALTER TABLE javeda_settings    ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_passes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_codes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_code_tries  ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_settings_read ON javeda_settings;
CREATE POLICY javeda_settings_read ON javeda_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS javeda_passes_read ON javeda_passes;
CREATE POLICY javeda_passes_read ON javeda_passes FOR SELECT USING (auth.uid() = user_id);
REVOKE ALL ON javeda_settings, javeda_passes, javeda_codes, javeda_redemptions, javeda_code_tries FROM anon, authenticated;
GRANT SELECT ON javeda_settings TO anon, authenticated;
GRANT SELECT ON javeda_passes TO authenticated;

-- the server, once Stripe says a Pass is paid: from the webhook, and again when the player comes back from the
-- checkout - whichever is first; twice changes nothing
CREATE OR REPLACE FUNCTION public.javeda_grant_pass(p_user UUID, p_source TEXT, p_ref TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  row javeda_passes;
BEGIN
  INSERT INTO javeda_passes AS x (user_id, source, merch, ref) VALUES (p_user, p_source, p_source = 'merch', p_ref)
  ON CONFLICT (user_id) DO UPDATE SET merch = x.merch OR EXCLUDED.merch, updated_at = now()
  RETURNING * INTO row;
  RETURN row_to_json(row);
END;
$$;

-- ---------------------------------------------------------------------------------------------------------------------
-- JAVEDA Hour and JAVEDA Day (Jo, 2026-12-11): everything open for 1 hour or 24 hours, bought through Stripe (EUR 0.99
-- and EUR 2.99). What you clear while your time runs stays yours (an unlock, via 'time', the same as a key: its Parts 2-3
-- then open by playing, the next song the normal way); the rest locks again when the time is up. The JAVEDA Pass
-- (javeda_passes) is the forever one (EUR 9.99, codes and prizes). Buying more time while some is left adds it on.
-- javeda_open = until when a player has everything open; javeda_time_buys = each payment, so a refund takes its time
-- back and a webhook retry never adds it twice. Written by the server only (service role).
CREATE TABLE IF NOT EXISTS javeda_open (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  until      TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_time_buys (
  ref        TEXT PRIMARY KEY,                 -- the Stripe checkout session
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan       TEXT NOT NULL CHECK (plan IN ('hour', 'day')),
  minutes    INT NOT NULL CHECK (minutes > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- a refunded payment stays here (refunded_at), so a late webhook retry for it never adds its time back
ALTER TABLE javeda_time_buys ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;
ALTER TABLE javeda_open      ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_time_buys ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_open_read ON javeda_open;
CREATE POLICY javeda_open_read ON javeda_open FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS javeda_time_buys_read ON javeda_time_buys;
CREATE POLICY javeda_time_buys_read ON javeda_time_buys FOR SELECT USING (auth.uid() = user_id);
REVOKE ALL ON javeda_open, javeda_time_buys FROM anon, authenticated;
GRANT SELECT ON javeda_open, javeda_time_buys TO authenticated;

-- the server, once Stripe says an Hour or a Day is paid (webhook or the return from the checkout, whichever is first):
-- adds the time on top of what's left; the same checkout twice changes nothing
CREATE OR REPLACE FUNCTION public.javeda_grant_time(p_user UUID, p_plan TEXT, p_ref TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  mins INT := CASE p_plan WHEN 'hour' THEN 60 WHEN 'day' THEN 1440 END;
  t TIMESTAMPTZ;
BEGIN
  IF mins IS NULL THEN RAISE EXCEPTION 'no such plan'; END IF;
  INSERT INTO javeda_time_buys (ref, user_id, plan, minutes) VALUES (p_ref, p_user, p_plan, mins) ON CONFLICT (ref) DO NOTHING;
  IF FOUND THEN
    INSERT INTO javeda_open AS o (user_id, until) VALUES (p_user, now() + make_interval(mins => mins))
    ON CONFLICT (user_id) DO UPDATE SET until = GREATEST(o.until, now()) + make_interval(mins => mins), updated_at = now();
  END IF;
  SELECT until INTO t FROM javeda_open WHERE user_id = p_user;
  RETURN json_build_object('plan', p_plan, 'until', t);
END;
$$;

-- a payment refunded in full: its time comes off (if that's all of it, everything locks again now)
CREATE OR REPLACE FUNCTION public.javeda_revoke_time(p_ref TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE b javeda_time_buys;
BEGIN
  UPDATE javeda_time_buys SET refunded_at = now() WHERE ref = p_ref AND refunded_at IS NULL RETURNING * INTO b;
  IF b.ref IS NULL THEN RETURN false; END IF;
  UPDATE javeda_open SET until = until - make_interval(mins => b.minutes), updated_at = now() WHERE user_id = b.user_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_grant_time(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_revoke_time(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_grant_time(UUID, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.javeda_revoke_time(TEXT) TO service_role;

-- an Hour or a Day still running (p_grace: a run that started in time and ends a bit after still counts)
CREATE OR REPLACE FUNCTION public.javeda_time_open(p_uid UUID, p_grace INTERVAL DEFAULT INTERVAL '0 minutes')
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM javeda_open WHERE user_id = p_uid AND until > now() - p_grace); $$;
-- everything open: the forever Pass, or an Hour or a Day still running
CREATE OR REPLACE FUNCTION public.javeda_all_open(p_uid UUID, p_grace INTERVAL DEFAULT INTERVAL '0 minutes')
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = p_uid) OR javeda_time_open(p_uid, p_grace); $$;
REVOKE ALL ON FUNCTION public.javeda_time_open(UUID, INTERVAL) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_all_open(UUID, INTERVAL) FROM PUBLIC, anon, authenticated;

-- an EVEN or merch code. A code that doesn't work comes back as { error } rather than an exception, so the try
-- it cost still counts. A badge code (javeda_badge_codes: the key in Zirka's packs) also gives its badge. A badge code
-- with keys (2026-12-07, Jo: "not all 28") gives that many song keys instead of the Pass: each key opens one locked
-- song of the player's choice, like an invite key (javeda_use_key). Someone with the Pass already has every song open,
-- so they only get the badge (without spending a use).
CREATE OR REPLACE FUNCTION public.javeda_redeem(p_code TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  k TEXT := regexp_replace(upper(COALESCE(p_code, '')), '[^A-Z0-9]', '', 'g');
  c javeda_codes;
  row javeda_passes;
  bdg TEXT;
  nk INT;
  total INT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  DELETE FROM javeda_code_tries WHERE tried_at < now() - INTERVAL '1 day';
  IF (SELECT count(*) FROM javeda_code_tries WHERE user_id = uid AND tried_at > now() - INTERVAL '1 hour') >= 10 THEN
    RETURN json_build_object('error', 'Too many tries. Wait an hour and try again.');
  END IF;
  INSERT INTO javeda_code_tries (user_id) VALUES (uid);
  SELECT * INTO c FROM javeda_codes WHERE code = k FOR UPDATE;
  IF c.code IS NULL THEN RETURN json_build_object('error', 'That code doesn''t exist. Check it and try again.'); END IF;
  IF NOT c.active THEN RETURN json_build_object('error', 'That code is switched off.'); END IF;
  IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN RETURN json_build_object('error', 'That code has expired.'); END IF;
  IF EXISTS (SELECT 1 FROM javeda_redemptions WHERE code = c.code AND user_id = uid) THEN
    RETURN json_build_object('error', 'You already used that code.');
  END IF;
  SELECT b.badge, b.keys INTO bdg, nk FROM javeda_badge_codes b WHERE b.code = c.code;
  nk := COALESCE(nk, 0);
  -- a code someone else could use isn't spent on a player it gives nothing new (a badge code still gives its badge)
  IF EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = uid) THEN
    IF bdg IS NULL THEN RETURN json_build_object('error', 'You already have the JAVEDA Pass.'); END IF;
    INSERT INTO javeda_redemptions (code, user_id) VALUES (c.code, uid);
    RETURN json_build_object('source', (SELECT source FROM javeda_passes WHERE user_id = uid), 'kind', c.kind, 'badge', bdg, 'already', true);
  END IF;
  IF c.max_uses IS NOT NULL AND c.uses >= c.max_uses THEN RETURN json_build_object('error', 'That code is used up.'); END IF;
  IF nk > 0 THEN
    -- song keys, not the Pass
    UPDATE javeda_players SET level_keys = level_keys + nk, updated_at = now() WHERE user_id = uid RETURNING level_keys INTO total;
    IF total IS NULL THEN RETURN json_build_object('error', 'Pick your player name first, then try again.'); END IF;
    INSERT INTO javeda_redemptions (code, user_id) VALUES (c.code, uid);
    UPDATE javeda_codes SET uses = uses + 1 WHERE code = c.code;
    RETURN json_build_object('kind', c.kind, 'badge', bdg, 'keys', nk, 'total', total);
  END IF;
  INSERT INTO javeda_redemptions (code, user_id) VALUES (c.code, uid);
  UPDATE javeda_codes SET uses = uses + 1 WHERE code = c.code;
  INSERT INTO javeda_passes AS x (user_id, source, merch, ref) VALUES (uid, c.kind, c.kind = 'merch', c.code)
  ON CONFLICT (user_id) DO UPDATE SET merch = x.merch OR EXCLUDED.merch, updated_at = now()
  RETURNING * INTO row;
  RETURN json_build_object('source', row.source, 'merch', row.merch, 'kind', c.kind, 'badge', bdg);
END;
$$;

-- creators make codes, see them all and switch them off and on
CREATE OR REPLACE FUNCTION public.javeda_make_code(p_kind TEXT, p_note TEXT, p_max_uses INT, p_days INT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  abc TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   -- no 0/O, 1/I/L
  b BYTEA;
  k TEXT;
  i INT;
  row javeda_codes;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('even', 'merch') THEN RAISE EXCEPTION 'a code is even or merch' USING ERRCODE = '22023'; END IF;
  LOOP
    -- the random bytes of a v4 uuid (not its version and variant bytes, 6 and 8)
    b := uuid_send(gen_random_uuid());
    k := upper(p_kind);
    FOR i IN 1..8 LOOP
      k := k || substr(abc, 1 + get_byte(b, (ARRAY[0, 1, 2, 3, 4, 5, 10, 11])[i]) % length(abc), 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM javeda_codes WHERE code = k);
  END LOOP;
  INSERT INTO javeda_codes (code, kind, note, max_uses, expires_at)
  VALUES (k, p_kind, NULLIF(btrim(COALESCE(p_note, '')), ''), NULLIF(GREATEST(COALESCE(p_max_uses, 0), 0), 0),
          CASE WHEN COALESCE(p_days, 0) > 0 THEN now() + make_interval(days => p_days) END)
  RETURNING * INTO row;
  RETURN row_to_json(row);
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_codes_list()
RETURNS SETOF javeda_codes
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT * FROM javeda_codes ORDER BY created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_code_set(p_code TEXT, p_active BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  row javeda_codes;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  UPDATE javeda_codes SET active = COALESCE(p_active, false) WHERE code = p_code RETURNING * INTO row;
  IF row.code IS NULL THEN RAISE EXCEPTION 'no such code' USING ERRCODE = 'P0002'; END IF;
  RETURN row_to_json(row);
END;
$$;

-- what the Pass was before it became a skip
DROP FUNCTION IF EXISTS public.javeda_needs_pass(UUID, TEXT);
DROP FUNCTION IF EXISTS public.javeda_free_gate(TEXT);
ALTER TABLE javeda_levels DROP COLUMN IF EXISTS pass;

REVOKE ALL ON FUNCTION public.javeda_grant_pass(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_redeem(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_make_code(TEXT, TEXT, INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_codes_list() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_code_set(TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_grant_pass(UUID, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.javeda_redeem(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_make_code(TEXT, TEXT, INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_codes_list() TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_code_set(TEXT, BOOLEAN) TO authenticated;

-- ============================================================================
-- Reports: crashes the game catches by itself (kind 'error') and problems players send (kind 'player',
-- from Report a problem on the JAVEDA page). Anyone can send one through javeda_report (logged in or not);
-- only creators read them (javeda_reports_list) and tick them off (javeda_report_done).
-- The same crash on the same level and kind of phone within a day is one row with a count, not a flood.
-- Reports go after 180 days (the privacy page says so).
-- ============================================================================
CREATE TABLE IF NOT EXISTS javeda_reports (
  id        BIGSERIAL PRIMARY KEY,
  kind      TEXT NOT NULL CHECK (kind IN ('error', 'player')),
  topic     TEXT,                     -- player: 'level', 'account', 'privacy', 'other'
  level     TEXT,                     -- the level it happened in, if any
  message   TEXT NOT NULL,            -- the error, or what the player wrote
  detail    TEXT,                     -- error: where in the code
  page      TEXT,                     -- which page (and part)
  device    TEXT,                     -- the kind of phone and browser, e.g. 'iPhone · iOS 17.4 · Safari'
  lang      TEXT,
  app       BOOLEAN NOT NULL DEFAULT false,   -- from the installed app
  contact   TEXT,                     -- player: an email, only if they gave one for an answer
  user_id   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  count     INT NOT NULL DEFAULT 1,
  first_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  done      BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS javeda_reports_open ON javeda_reports (done, last_at DESC);
ALTER TABLE javeda_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_reports FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_report(p_kind TEXT, p_topic TEXT, p_level TEXT, p_message TEXT, p_detail TEXT,
  p_page TEXT, p_device TEXT, p_lang TEXT, p_app BOOLEAN, p_contact TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  msg TEXT := left(btrim(coalesce(p_message, '')), CASE WHEN p_kind = 'player' THEN 1500 ELSE 400 END);
  dev TEXT := left(coalesce(p_device, ''), 120);
  hit BIGINT;
BEGIN
  IF p_kind NOT IN ('error', 'player') OR msg = '' THEN RETURN; END IF;
  -- a flood (a broken release, or someone spamming): stop taking new rows for a while
  IF (SELECT count(*) FROM javeda_reports WHERE first_at > now() - interval '10 minutes') > 400 THEN RETURN; END IF;
  DELETE FROM javeda_reports WHERE last_at < now() - interval '180 days';
  IF p_kind = 'error' THEN
    SELECT id INTO hit FROM javeda_reports
      WHERE kind = 'error' AND NOT done AND message = msg AND coalesce(level, '') = coalesce(left(p_level, 40), '')
        AND device = dev AND last_at > now() - interval '1 day'
      ORDER BY last_at DESC LIMIT 1;
    IF hit IS NOT NULL THEN
      UPDATE javeda_reports SET count = count + 1, last_at = now(), detail = left(p_detail, 2000),
        user_id = coalesce(auth.uid(), user_id) WHERE id = hit;
      RETURN;
    END IF;
  END IF;
  INSERT INTO javeda_reports (kind, topic, level, message, detail, page, device, lang, app, contact, user_id)
  VALUES (p_kind,
    CASE WHEN p_topic IN ('level', 'account', 'privacy', 'other') THEN p_topic END,
    left(p_level, 40), msg, left(p_detail, 2000), left(p_page, 200), dev, left(p_lang, 5), coalesce(p_app, false),
    CASE WHEN p_kind = 'player' THEN nullif(left(btrim(coalesce(p_contact, '')), 120), '') END,
    auth.uid());
END;
$$;

-- creators: the newest 300 (open or done), with the player's name when they were logged in
CREATE OR REPLACE FUNCTION public.javeda_reports_list(p_done BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((SELECT json_agg(r ORDER BY r.last_at DESC) FROM (
    SELECT rp.*, pl.username,
      (SELECT count(*) FROM javeda_reports o WHERE NOT o.done) AS open_total
    FROM javeda_reports rp LEFT JOIN javeda_players pl ON pl.user_id = rp.user_id
    WHERE rp.done = coalesce(p_done, false)
    ORDER BY rp.last_at DESC LIMIT 300) r), '[]'::json);
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_report_done(p_id BIGINT, p_done BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  UPDATE javeda_reports SET done = coalesce(p_done, true) WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.javeda_report(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.javeda_reports_list(BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.javeda_report_done(BIGINT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_report(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_reports_list(BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_report_done(BIGINT, BOOLEAN) TO authenticated;

-- ============================================================================
-- Notifications, for the app on a phone (or a browser that can): "today's challenge is up" (once a day, at 8:00 on
-- the phone's own clock) and "someone beat your score" (a level's board or today's, at most one every 6 hours a player).
-- javeda_push: a row per phone or browser that said yes - the push address its browser gave, the language, what it
-- wants, and the player when logged in ("beaten" only then; deleting the player deletes their rows).
-- The page calls javeda_push_set / javeda_push_off.
-- Triggers on the scores queue "beaten" (javeda_push_queue) for players who asked; the javeda-push edge function,
-- called every 5 minutes by pg_cron, sends the queue (javeda_push_take) and the daily one (javeda_push_daily_due).
-- Those two are for the service role only. The function, the cron job and its key: supabase/functions/javeda-push/README.md.
-- ============================================================================
CREATE TABLE IF NOT EXISTS javeda_push (
  endpoint   TEXT PRIMARY KEY,                 -- where the browser's push service takes messages for this phone
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  user_id    UUID REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  lang       TEXT NOT NULL DEFAULT 'en',
  daily      BOOLEAN NOT NULL DEFAULT false,
  beaten     BOOLEAN NOT NULL DEFAULT false,
  hello_at   TIMESTAMPTZ,                      -- the edge function's first message to this phone
  tz         TEXT,                             -- the phone's time zone, for its 8:00 (none yet: Brussels)
  daily_sent DATE,                             -- the day, on the phone's clock, it last got the daily one
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE javeda_push ADD COLUMN IF NOT EXISTS tz TEXT;
ALTER TABLE javeda_push ADD COLUMN IF NOT EXISTS daily_sent DATE;
ALTER TABLE javeda_push ADD COLUMN IF NOT EXISTS chat BOOLEAN NOT NULL DEFAULT false;   -- reactions and @mentions in the chat (logged in)
CREATE INDEX IF NOT EXISTS javeda_push_user ON javeda_push (user_id) WHERE beaten;
CREATE TABLE IF NOT EXISTS javeda_push_queue (
  id      BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,   -- the player who was passed
  level   TEXT NOT NULL,
  by_user UUID,                                                       -- who passed them
  score   INT,
  daily   BOOLEAN NOT NULL DEFAULT false,                             -- on today's board
  at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_push_sent (
  user_id   UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  beaten_at TIMESTAMPTZ NOT NULL
);
DROP TABLE IF EXISTS javeda_push_state;   -- was one "sent" day for everyone; now each phone has its own
ALTER TABLE javeda_push       ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_push_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_push_sent  ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_push, javeda_push_queue, javeda_push_sent FROM anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON javeda_push TO service_role;

-- from the page: what this phone wants (all off: it's forgotten). Only the push services browsers use are taken.
-- p_chat left out (a page from before the chat ones): what this phone had, or the same as "beaten" for a new one.
DROP FUNCTION IF EXISTS public.javeda_push_set(TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN);
DROP FUNCTION IF EXISTS public.javeda_push_set(TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT);
CREATE OR REPLACE FUNCTION public.javeda_push_set(p_endpoint TEXT, p_p256dh TEXT, p_auth TEXT, p_lang TEXT, p_daily BOOLEAN, p_beaten BOOLEAN, p_tz TEXT DEFAULT NULL, p_chat BOOLEAN DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := (SELECT user_id FROM javeda_players WHERE user_id = auth.uid());   -- logged in with a player, or null
  d BOOLEAN := coalesce(p_daily, false);
  b BOOLEAN := coalesce(p_beaten, false) AND uid IS NOT NULL;
  c BOOLEAN := coalesce(p_chat, (SELECT chat FROM javeda_push WHERE endpoint = p_endpoint), coalesce(p_beaten, false)) AND uid IS NOT NULL;
  zone TEXT;
BEGIN
  IF p_endpoint IS NULL OR length(p_endpoint) > 1000
     OR p_endpoint !~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' THEN
    RAISE EXCEPTION 'not a push address' USING ERRCODE = '22023';
  END IF;
  IF coalesce(length(p_p256dh), 0) NOT BETWEEN 40 AND 200 OR coalesce(length(p_auth), 0) NOT BETWEEN 8 AND 100 THEN
    RAISE EXCEPTION 'not a push key' USING ERRCODE = '22023';
  END IF;
  IF NOT d AND NOT b AND NOT c THEN
    DELETE FROM javeda_push WHERE endpoint = p_endpoint;
    RETURN json_build_object('daily', false, 'beaten', false, 'chat', false);
  END IF;
  -- the phone's time zone, if it's a real one (a wrong one is ignored, never a reason to refuse the phone)
  IF p_tz ~ '^[A-Za-z0-9_+/-]{1,64}$' THEN
    BEGIN PERFORM now() AT TIME ZONE p_tz; zone := p_tz; EXCEPTION WHEN OTHERS THEN zone := NULL; END;
  END IF;
  -- a flood of made-up addresses: stop taking new ones for a while
  IF NOT EXISTS (SELECT 1 FROM javeda_push WHERE endpoint = p_endpoint)
     AND (SELECT count(*) FROM javeda_push WHERE created_at > now() - interval '10 minutes') > 300 THEN
    RAISE EXCEPTION 'slow down' USING ERRCODE = '54000';
  END IF;
  INSERT INTO javeda_push (endpoint, p256dh, auth, user_id, lang, daily, beaten, chat, tz)
  VALUES (p_endpoint, p_p256dh, p_auth, uid, CASE WHEN p_lang IN ('en', 'nl', 'fr', 'es', 'de', 'it', 'tr', 'ja', 'zh', 'tw') THEN p_lang ELSE 'en' END, d, b, c, zone)
  ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, user_id = EXCLUDED.user_id,
    lang = EXCLUDED.lang, daily = EXCLUDED.daily, beaten = EXCLUDED.beaten, chat = EXCLUDED.chat, tz = coalesce(EXCLUDED.tz, javeda_push.tz), updated_at = now();
  RETURN json_build_object('daily', d, 'beaten', b, 'chat', c);
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_push_off(p_endpoint TEXT)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$ DELETE FROM javeda_push WHERE endpoint = p_endpoint; $$;

-- a new best: everyone it passed who asked to know (it never stops a run from saving)
CREATE OR REPLACE FUNCTION public.javeda_push_beaten()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  was INT := CASE WHEN TG_OP = 'UPDATE' THEN OLD.best_score ELSE 0 END;
BEGIN
  IF NEW.best_score <= was THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'javeda_daily_scores' THEN
    INSERT INTO javeda_push_queue (user_id, level, by_user, score, daily)
    SELECT g.user_id, NEW.level, NEW.user_id, NEW.best_score, true FROM javeda_daily_scores g
    WHERE g.day = NEW.day AND g.user_id <> NEW.user_id AND g.best_score > was AND g.best_score < NEW.best_score
      AND EXISTS (SELECT 1 FROM javeda_push s WHERE s.user_id = g.user_id AND s.beaten)
    ORDER BY g.best_score DESC LIMIT 50;
  ELSE
    INSERT INTO javeda_push_queue (user_id, level, by_user, score)
    SELECT g.user_id, NEW.level, NEW.user_id, NEW.best_score FROM javeda_progress g
    WHERE g.level = NEW.level AND g.user_id <> NEW.user_id AND g.best_score > was AND g.best_score < NEW.best_score
      AND EXISTS (SELECT 1 FROM javeda_push s WHERE s.user_id = g.user_id AND s.beaten)
    ORDER BY g.best_score DESC LIMIT 50;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS javeda_progress_push ON javeda_progress;
CREATE TRIGGER javeda_progress_push AFTER INSERT OR UPDATE OF best_score ON javeda_progress
  FOR EACH ROW EXECUTE FUNCTION public.javeda_push_beaten();
DROP TRIGGER IF EXISTS javeda_daily_push ON javeda_daily_scores;
CREATE TRIGGER javeda_daily_push AFTER INSERT OR UPDATE OF best_score ON javeda_daily_scores
  FOR EACH ROW EXECUTE FUNCTION public.javeda_push_beaten();

-- night on a phone's clock, 22:00 to 8:00: "someone beat your score" waits for its morning
CREATE OR REPLACE FUNCTION public.javeda_push_awake(p_tz TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SET search_path = public
AS $$ SELECT extract(hour FROM now() AT TIME ZONE coalesce(p_tz, 'Europe/Brussels')) BETWEEN 8 AND 21 $$;

-- the edge function: the queue, one message a player (the newest, and how many), at most one every 6 hours -
-- what comes in sooner waits, and goes with the next one. So does what comes in while all their phones are asleep
-- (a phone still asleep when another one is awake skips it). A player with no phone left: just emptied.
CREATE OR REPLACE FUNCTION public.javeda_push_take()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE out JSON;
BEGIN
  WITH due AS (
    SELECT DISTINCT q.user_id FROM javeda_push_queue q LEFT JOIN javeda_push_sent s ON s.user_id = q.user_id
    WHERE (s.beaten_at IS NULL OR s.beaten_at < now() - interval '6 hours')
      AND (EXISTS (SELECT 1 FROM javeda_push p WHERE p.user_id = q.user_id AND p.beaten AND javeda_push_awake(p.tz))
           OR NOT EXISTS (SELECT 1 FROM javeda_push p WHERE p.user_id = q.user_id AND p.beaten))),
  q AS (DELETE FROM javeda_push_queue WHERE user_id IN (SELECT user_id FROM due) RETURNING *),
  per AS (
    SELECT user_id, count(*)::INT AS n, count(DISTINCT by_user)::INT AS people,
      (array_agg(level ORDER BY at DESC, id DESC))[1] AS level, (array_agg(by_user ORDER BY at DESC, id DESC))[1] AS by_user,
      (array_agg(score ORDER BY at DESC, id DESC))[1] AS score, (array_agg(daily ORDER BY at DESC, id DESC))[1] AS daily
    FROM q GROUP BY user_id),
  mark AS (
    INSERT INTO javeda_push_sent (user_id, beaten_at) SELECT user_id, now() FROM per
    ON CONFLICT (user_id) DO UPDATE SET beaten_at = now())
  SELECT coalesce(json_agg(json_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth, 'lang', p.lang,
      'n', per.n, 'people', per.people, 'level', per.level, 'num', l.num, 'title', l.title, 'endless', l.endless,
      'daily', per.daily, 'by', pl.username, 'score', per.score)), '[]'::json)
  INTO out
  FROM per JOIN javeda_push p ON p.user_id = per.user_id AND p.beaten AND javeda_push_awake(p.tz)
  JOIN javeda_levels l ON l.id = per.level
  LEFT JOIN javeda_players pl ON pl.user_id = per.by_user;
  RETURN out;
END;
$$;

-- the edge function: every phone whose own clock is in the 8 o'clock hour and hasn't had it on that day (null: none).
-- The song is the one up right now, for everyone: the challenge itself changes at midnight in Brussels.
CREATE OR REPLACE FUNCTION public.javeda_push_daily_due()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  subs JSON;
  out JSON;
BEGIN
  WITH due AS (
    UPDATE javeda_push s SET daily_sent = (now() AT TIME ZONE coalesce(s.tz, 'Europe/Brussels'))::DATE
    WHERE s.daily
      AND extract(hour FROM now() AT TIME ZONE coalesce(s.tz, 'Europe/Brussels')) = 8
      AND (s.daily_sent IS NULL OR s.daily_sent < (now() AT TIME ZONE coalesce(s.tz, 'Europe/Brussels'))::DATE)
    RETURNING s.endpoint, s.p256dh, s.auth, s.lang
  )
  SELECT json_agg(json_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth, 'lang', lang)) INTO subs FROM due;
  IF subs IS NULL THEN RETURN NULL; END IF;
  SELECT json_build_object('level', l.id, 'num', l.num, 'title', l.title, 'subs', subs)
  INTO out FROM javeda_levels l WHERE l.id = javeda_daily_level((now() AT TIME ZONE 'Europe/Brussels')::DATE);
  RETURN out;
END;
$$;

REVOKE ALL ON FUNCTION public.javeda_push_set(TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.javeda_push_off(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.javeda_push_beaten() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_push_take() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_push_awake(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_push_daily_due() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_push_set(TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_push_off(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_push_take() TO service_role;
GRANT EXECUTE ON FUNCTION public.javeda_push_daily_due() TO service_role;

-- once a phone: "Join the JAVEDA challenges" to the phones with notifications on (the daily one) and no account, from
-- javeda_settings.acct_push_at (NULL = never): the first batch (phones there before it, within 2 days of it), then each new
-- phone 2 days after it said yes, in the 19:00 hour on its clock; awake, never its 8 o'clock hour. The edge function sends it.
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS acct_push_at TIMESTAMPTZ;
ALTER TABLE javeda_push ADD COLUMN IF NOT EXISTS acct_sent TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.javeda_push_acct_due()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  at TIMESTAMPTZ;
  subs JSON;
BEGIN
  SELECT acct_push_at INTO at FROM javeda_settings WHERE id;
  IF at IS NULL OR now() < at THEN RETURN NULL; END IF;
  WITH due AS (
    UPDATE javeda_push s SET acct_sent = now()
    WHERE s.user_id IS NULL AND s.daily AND s.acct_sent IS NULL
      AND javeda_push_awake(s.tz)
      AND extract(hour FROM now() AT TIME ZONE coalesce(s.tz, 'Europe/Brussels')) <> 8
      AND ((s.created_at <= at AND now() <= at + interval '2 days')
        OR (s.created_at <= now() - interval '2 days'
            AND extract(hour FROM now() AT TIME ZONE coalesce(s.tz, 'Europe/Brussels')) = 19))
    RETURNING s.endpoint, s.p256dh, s.auth, s.lang
  )
  SELECT json_agg(json_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth, 'lang', lang)) INTO subs FROM due;
  IF subs IS NULL THEN RETURN NULL; END IF;
  RETURN json_build_object('subs', subs, 'need', 30, 'open', javeda_challenges_on(),
    'accounts', (SELECT count(*) FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id)));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_push_acct_due() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_push_acct_due() TO service_role;

-- news, once a phone (supabase-javeda-push-news.sql switches one on: javeda_settings.news_id + news_at; words in the edge function)
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS news_id TEXT;
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS news_at TIMESTAMPTZ;
ALTER TABLE javeda_push ADD COLUMN IF NOT EXISTS news_sent TEXT;

CREATE OR REPLACE FUNCTION public.javeda_push_news_due(p_known TEXT[])
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  nid TEXT;
  nat TIMESTAMPTZ;
  subs JSON;
BEGIN
  SELECT news_id, news_at INTO nid, nat FROM javeda_settings WHERE id;
  IF nid IS NULL OR nat IS NULL OR NOT (nid = ANY(p_known)) OR now() < nat OR now() > nat + interval '3 days' THEN RETURN NULL; END IF;
  WITH due AS (
    UPDATE javeda_push s SET news_sent = nid
    WHERE s.news_sent IS DISTINCT FROM nid AND s.created_at <= nat
      AND javeda_push_awake(s.tz)
      AND extract(hour FROM now() AT TIME ZONE coalesce(s.tz, 'Europe/Brussels')) BETWEEN 10 AND 20
    RETURNING s.endpoint, s.p256dh, s.auth, s.lang
  )
  SELECT json_agg(json_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth, 'lang', lang)) INTO subs FROM due;
  IF subs IS NULL THEN RETURN NULL; END IF;
  RETURN json_build_object('id', nid, 'subs', subs);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_push_news_due(TEXT[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_push_news_due(TEXT[]) TO service_role;

-- the account card (fn-acctpush2.sql): which installs saw it / tapped Create, and since when it's live; the notification
-- also goes to each new phone with no account, 2 days after it said yes, at 19:00 on its clock ('open' once the challenges are)
ALTER TABLE javeda_app_devices ADD COLUMN IF NOT EXISTS card_shown INT NOT NULL DEFAULT 0;      -- times the card came up
ALTER TABLE javeda_app_devices ADD COLUMN IF NOT EXISTS card_create INT NOT NULL DEFAULT 0;     -- times "Create a free account" was tapped
ALTER TABLE javeda_app_devices ADD COLUMN IF NOT EXISTS card_at TIMESTAMPTZ;                    -- the first time it came up
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS acct_card_since TIMESTAMPTZ;               -- when the card went live
UPDATE javeda_settings SET acct_card_since = '2026-11-15 18:25:00+01' WHERE id AND acct_card_since IS NULL;
-- the app: the card came up ('shown') or "Create a free account" was tapped ('create') on this install
CREATE OR REPLACE FUNCTION public.javeda_card_seen(p_device UUID, p_what TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_device IS NULL OR p_what IS NULL OR p_what NOT IN ('shown', 'create') THEN RETURN; END IF;
  UPDATE javeda_app_devices SET
    card_shown = card_shown + CASE WHEN p_what = 'shown' THEN 1 ELSE 0 END,
    card_create = card_create + CASE WHEN p_what = 'create' THEN 1 ELSE 0 END,
    card_at = COALESCE(card_at, now())
  WHERE device_id = p_device AND card_shown < 1000 AND card_create < 1000;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_card_seen(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_card_seen(UUID, TEXT) TO anon, authenticated;

-- ============================================================================
-- Lightning Bot (the Discord bot, lightning-bot.js): what it keeps - which channel is the JAVEDA feed, the last day it
-- posted the daily challenge, who was #1 on each board. Only the server (service role) reads or writes it.
-- ============================================================================
CREATE TABLE IF NOT EXISTS lightning_bot_state (
  key        TEXT PRIMARY KEY,
  value      JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE lightning_bot_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lightning_bot_state FROM anon, authenticated;

-- Lightning Bot, the community part (lightning-community.js): XP for chatting (MEE6's rules) and the mods' warnings.
-- Discord user ids, not JAVEDA players. Only the server (service role) reads or writes them.
CREATE TABLE IF NOT EXISTS lightning_xp (
  user_id    TEXT PRIMARY KEY,                -- the Discord user id
  name       TEXT,
  xp         INT NOT NULL DEFAULT 0,
  level      INT NOT NULL DEFAULT 0,
  messages   INT NOT NULL DEFAULT 0,
  last_xp_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lightning_xp_top ON lightning_xp (xp DESC);
ALTER TABLE lightning_xp ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lightning_xp FROM anon, authenticated;
CREATE TABLE IF NOT EXISTS lightning_warns (
  id         BIGSERIAL PRIMARY KEY,
  user_id    TEXT NOT NULL,
  mod_id     TEXT NOT NULL,
  reason     TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lightning_warns_user ON lightning_warns (user_id, created_at DESC);
ALTER TABLE lightning_warns ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lightning_warns FROM anon, authenticated;

-- ============================================================================
-- The chat (on the JAVEDA page, a tab of the scoreboard): one room for every player with an account.
-- Read by anyone through javeda_chat_list (names, pictures, words - never who's behind them); written only through
-- javeda_chat_send: a player, not muted, 1-200 characters, no links, not too fast, the worst words starred out.
-- The chat keeps the newest 100 messages (Jo, 2026-11-24): when the 101st comes in, the oldest goes.
-- Delete: your own, or any if you're a creator; creators can also mute someone.
-- ============================================================================
CREATE TABLE IF NOT EXISTS javeda_chat (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  username   TEXT NOT NULL,
  avatar     TEXT,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS javeda_chat_time ON javeda_chat (created_at DESC);
CREATE INDEX IF NOT EXISTS javeda_chat_user ON javeda_chat (user_id, created_at DESC);
ALTER TABLE javeda_chat ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_chat FROM anon, authenticated;
CREATE TABLE IF NOT EXISTS javeda_chat_mutes (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  until      TIMESTAMPTZ NOT NULL,
  by_user    UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE javeda_chat_mutes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_chat_mutes FROM anon, authenticated;

-- the newest 60, or what came after p_after (the page asks every few seconds while the chat is open)
CREATE OR REPLACE FUNCTION public.javeda_chat_list(p_after BIGINT DEFAULT 0)
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(json_agg(x ORDER BY x.id), '[]'::json) FROM (
    SELECT c.id, c.username, c.avatar, c.body, c.created_at, (c.user_id = auth.uid()) AS mine,
           (p.album_completed_at IS NOT NULL) AS album_complete
    FROM javeda_chat c LEFT JOIN javeda_players p ON p.user_id = c.user_id
    WHERE c.id > coalesce(p_after, 0)
    ORDER BY c.id DESC LIMIT 100) x;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_chat_list(BIGINT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_chat_send(p_body TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  pl  javeda_players%ROWTYPE;
  msg TEXT := btrim(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g'));
  row javeda_chat%ROWTYPE;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'login'; END IF;
  SELECT * INTO pl FROM javeda_players WHERE user_id = uid;
  IF pl.user_id IS NULL THEN RAISE EXCEPTION 'player'; END IF;
  IF EXISTS (SELECT 1 FROM javeda_chat_mutes WHERE user_id = uid AND until > now()) THEN RAISE EXCEPTION 'muted'; END IF;
  IF msg = '' THEN RAISE EXCEPTION 'empty'; END IF;
  IF length(msg) > 200 THEN RAISE EXCEPTION 'long'; END IF;
  -- no links (spam and scams): a web address, or something.com / .gg / .be ...
  IF msg ~* '(https?://|www\.|[a-z0-9-]+\.(com|net|org|gg|io|be|nl|fr|es|it|de|co|me|ly|tv|xyz|app|link|shop|ru|cn)(\M|/))' THEN RAISE EXCEPTION 'link'; END IF;
  -- not too fast: one every 3 s, 8 a minute, and not the same words twice in 30 s
  IF EXISTS (SELECT 1 FROM javeda_chat WHERE user_id = uid AND created_at > now() - interval '3 seconds')
     OR (SELECT count(*) FROM javeda_chat WHERE user_id = uid AND created_at > now() - interval '1 minute') >= 8 THEN RAISE EXCEPTION 'slow'; END IF;
  IF EXISTS (SELECT 1 FROM javeda_chat WHERE user_id = uid AND body = msg AND created_at > now() - interval '30 seconds') THEN RAISE EXCEPTION 'same'; END IF;
  -- the worst words starred out (the players are young; Discord's AutoMod does the same on the server)
  msg := regexp_replace(msg, '\m(n[i1]gg\w*|f[a4]gg?[o0]t\w*|c[u\*]nt\w*|fuck\w*|motherf\w*|kanker\w*|hoer\w*|tering\w*|salope\w*|encul\w*|pute|puta\w*|put[o0]|maric[oó]n\w*|cabr[oó]n\w*|fdp|stfu|kys)\M', '***', 'gi');
  INSERT INTO javeda_chat (user_id, username, avatar, body) VALUES (uid, pl.username, pl.avatar, msg) RETURNING * INTO row;
  -- keep the newest 100: the oldest goes when there are more
  DELETE FROM javeda_chat WHERE id < (SELECT min(id) FROM (SELECT id FROM javeda_chat ORDER BY id DESC LIMIT 100) k);
  RETURN json_build_object('id', row.id, 'username', row.username, 'avatar', row.avatar, 'body', row.body, 'created_at', row.created_at, 'mine', true,
    'album_complete', pl.album_completed_at IS NOT NULL);
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_chat_send(TEXT) TO authenticated;

-- delete a message: your own, or any if you're a creator
CREATE OR REPLACE FUNCTION public.javeda_chat_delete(p_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM javeda_chat WHERE id = p_id
    AND (user_id = auth.uid() OR EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()));
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_chat_delete(BIGINT) TO authenticated;

-- creators: mute the player behind a message for p_hours (0 = unmute); their last day of messages goes too
CREATE OR REPLACE FUNCTION public.javeda_chat_mute(p_id BIGINT, p_hours INT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE who UUID; nm TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only'; END IF;
  SELECT user_id, username INTO who, nm FROM javeda_chat WHERE id = p_id;
  IF who IS NULL THEN RAISE EXCEPTION 'gone'; END IF;
  IF coalesce(p_hours, 0) <= 0 THEN DELETE FROM javeda_chat_mutes WHERE user_id = who; RETURN json_build_object('username', nm, 'muted', false); END IF;
  INSERT INTO javeda_chat_mutes (user_id, until, by_user) VALUES (who, now() + make_interval(hours => least(p_hours, 24 * 365)), auth.uid())
    ON CONFLICT (user_id) DO UPDATE SET until = EXCLUDED.until, by_user = EXCLUDED.by_user;
  DELETE FROM javeda_chat WHERE user_id = who AND created_at > now() - interval '1 day';
  RETURN json_build_object('username', nm, 'muted', true);
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_chat_mute(BIGINT, INT) TO authenticated;

-- the chat, from outside it (the page asks about once a minute while the chat tab is closed): how many new messages
-- since p_after (not your own, up to 99), the newest id, and who mentioned you (@yourname) in them, if anyone
CREATE OR REPLACE FUNCTION public.javeda_chat_peek(p_after BIGINT)
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT json_build_object(
    'last', (SELECT coalesce(max(id), 0) FROM javeda_chat),
    'n', (SELECT count(*) FROM (SELECT 1 FROM javeda_chat WHERE id > coalesce(p_after, 0) AND user_id IS DISTINCT FROM auth.uid() LIMIT 99) x),
    'by', (SELECT c.username FROM javeda_chat c JOIN javeda_players p ON p.user_id = auth.uid()
           WHERE c.id > coalesce(p_after, 0) AND c.user_id <> p.user_id
             AND c.body ~* ('(^|[^A-Za-z0-9_.-])@' || replace(p.username, '.', '[.]') || '([^A-Za-z0-9_.-]|$)')
           ORDER BY c.id DESC LIMIT 1));
$$;
GRANT EXECUTE ON FUNCTION public.javeda_chat_peek(BIGINT) TO anon, authenticated;

-- ============================================================================
-- Invite a friend: every player has an invite link (/javeda/?invite=CODE). A friend who opens it, makes an account
-- (within 7 days of that, a new account) and clears their first level gets a key, and so does the one who invited
-- them (at most 10 keys from inviting). A key opens one locked song of your choice: its Part 1 is kept open
-- (javeda_unlocks, via 'key'), like a daily challenge does; its Parts 2-3 then open as usual.
-- ============================================================================
ALTER TABLE javeda_players ADD COLUMN IF NOT EXISTS level_keys INT NOT NULL DEFAULT 0;
ALTER TABLE javeda_players ADD COLUMN IF NOT EXISTS keys_earned INT NOT NULL DEFAULT 0;
ALTER TABLE javeda_players ADD COLUMN IF NOT EXISTS invite_code TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS javeda_players_invite ON javeda_players (invite_code) WHERE invite_code IS NOT NULL;
CREATE TABLE IF NOT EXISTS javeda_invites (
  invitee     UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  inviter     UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  rewarded_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS javeda_invites_by ON javeda_invites (inviter);
ALTER TABLE javeda_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_invites FROM anon, authenticated;

-- your code (made the first time you ask), your keys, and how many friends came and cleared a level
CREATE OR REPLACE FUNCTION public.javeda_invite_code()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); me javeda_players%ROWTYPE; c TEXT;
BEGIN
  SELECT * INTO me FROM javeda_players WHERE user_id = uid;
  IF me.user_id IS NULL THEN RAISE EXCEPTION 'player'; END IF;
  c := me.invite_code;
  WHILE c IS NULL LOOP
    c := upper(substr(md5(random()::text || clock_timestamp()::text || uid::text), 1, 6));
    BEGIN UPDATE javeda_players SET invite_code = c WHERE user_id = uid;
    EXCEPTION WHEN unique_violation THEN c := NULL; END;
  END LOOP;
  RETURN json_build_object('code', c, 'keys', me.level_keys,
    'joined', (SELECT count(*) FROM javeda_invites WHERE inviter = uid),
    'cleared', (SELECT count(*) FROM javeda_invites WHERE inviter = uid AND rewarded_at IS NOT NULL));
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_invite_code() TO authenticated;

-- a key each, the first time the invited friend clears a level (inside: no one calls this directly)
CREATE OR REPLACE FUNCTION public.javeda_invite_reward(p_user UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE inv UUID; n INT;
BEGIN
  UPDATE javeda_invites SET rewarded_at = now() WHERE invitee = p_user AND rewarded_at IS NULL RETURNING inviter INTO inv;
  IF inv IS NULL THEN RETURN; END IF;
  -- Valentine (the duo bonus): two keys each instead of one
  n := CASE WHEN (SELECT kind FROM javeda_event_at(now())) = 'valentine' AND javeda_events_on() THEN 2 ELSE 1 END;
  UPDATE javeda_players SET level_keys = level_keys + n, keys_earned = keys_earned + 1 WHERE user_id = inv AND keys_earned < 10;
  UPDATE javeda_players SET level_keys = level_keys + n WHERE user_id = p_user;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_invite_reward(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_progress_invite()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.cleared AND (TG_OP = 'INSERT' OR NOT OLD.cleared)
     AND EXISTS (SELECT 1 FROM javeda_invites WHERE invitee = NEW.user_id AND rewarded_at IS NULL) THEN
    PERFORM javeda_invite_reward(NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS javeda_progress_invite ON javeda_progress;
CREATE TRIGGER javeda_progress_invite AFTER INSERT OR UPDATE OF cleared ON javeda_progress
  FOR EACH ROW EXECUTE FUNCTION public.javeda_progress_invite();

-- the new player came through a friend's link (the page keeps the code from the link and says so once the player exists)
CREATE OR REPLACE FUNCTION public.javeda_invited_by(p_code TEXT)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); me javeda_players%ROWTYPE; inv UUID;
BEGIN
  SELECT * INTO me FROM javeda_players WHERE user_id = uid;
  IF me.user_id IS NULL THEN RETURN 'player'; END IF;
  IF me.created_at < now() - interval '7 days' THEN RETURN 'old'; END IF;
  SELECT user_id INTO inv FROM javeda_players WHERE invite_code = upper(btrim(coalesce(p_code, '')));
  IF inv IS NULL THEN RETURN 'unknown'; END IF;
  IF inv = uid THEN RETURN 'self'; END IF;
  INSERT INTO javeda_invites (invitee, inviter) VALUES (uid, inv) ON CONFLICT (invitee) DO NOTHING;
  -- cleared something already (a guest's levels came along): the keys now
  IF EXISTS (SELECT 1 FROM javeda_progress WHERE user_id = uid AND cleared) THEN PERFORM javeda_invite_reward(uid); END IF;
  RETURN 'ok';
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_invited_by(TEXT) TO authenticated;

-- use a key on a locked song: its Part 1 opens
CREATE OR REPLACE FUNCTION public.javeda_use_key(p_level TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); me javeda_players%ROWTYPE; lv javeda_levels%ROWTYPE; left_ INT;
BEGIN
  SELECT * INTO me FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF me.user_id IS NULL THEN RAISE EXCEPTION 'player'; END IF;
  IF me.level_keys <= 0 THEN RAISE EXCEPTION 'no keys'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = p_level;
  IF lv.id IS NULL OR lv.endless OR p_level !~ '^lvl[0-9]+$' THEN RAISE EXCEPTION 'not a song'; END IF;
  IF lv.requires IS NULL
     OR EXISTS (SELECT 1 FROM javeda_progress WHERE user_id = uid AND level = lv.requires AND cleared AND best_score >= lv.requires_score)
     OR EXISTS (SELECT 1 FROM javeda_unlocks WHERE user_id = uid AND level = p_level)
     OR EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = uid) THEN RAISE EXCEPTION 'already open'; END IF;
  INSERT INTO javeda_unlocks (user_id, level, via) VALUES (uid, p_level, 'key');
  UPDATE javeda_players SET level_keys = level_keys - 1, updated_at = now() WHERE user_id = uid RETURNING level_keys INTO left_;
  RETURN json_build_object('level', p_level, 'keys', left_);
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_use_key(TEXT) TO authenticated;

-- ============================================================================
-- The weekly tournament: one song's Part 1 a week, for every player with an account (like the daily challenge, it
-- can be played before you've reached it, but it keeps nothing open). Monday 00:00 to Sunday 20:00, Brussels time;
-- your best run of the week counts. Lightning Bot closes it on Sunday evening (javeda_weekly_close, server only):
-- the winner (the best score, the earliest on a tie) gets a JAVEDA Pass if they haven't got one, and the 🏆 role.
-- ============================================================================
CREATE TABLE IF NOT EXISTS javeda_weekly_scores (
  week       DATE NOT NULL,
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level      TEXT NOT NULL REFERENCES javeda_levels(id),
  best_score INT  NOT NULL DEFAULT 0,
  runs       INT  NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (week, user_id)
);
CREATE INDEX IF NOT EXISTS javeda_weekly_top ON javeda_weekly_scores (week, best_score DESC, updated_at);
CREATE TABLE IF NOT EXISTS javeda_weekly_runs (
  user_id    UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  week       DATE NOT NULL,
  level      TEXT NOT NULL REFERENCES javeda_levels(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_weekly_winners (
  week       DATE PRIMARY KEY,
  level      TEXT NOT NULL,
  user_id    UUID REFERENCES javeda_players(user_id) ON DELETE SET NULL,
  username   TEXT,
  best_score INT,
  prize      TEXT,
  closed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE javeda_weekly_scores  ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_weekly_runs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_weekly_winners ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS javeda_weekly_scores_read ON javeda_weekly_scores;
CREATE POLICY javeda_weekly_scores_read ON javeda_weekly_scores FOR SELECT USING (true);
DROP POLICY IF EXISTS javeda_weekly_winners_read ON javeda_weekly_winners;
CREATE POLICY javeda_weekly_winners_read ON javeda_weekly_winners FOR SELECT USING (true);
REVOKE ALL ON javeda_weekly_scores, javeda_weekly_runs, javeda_weekly_winners FROM anon, authenticated;
GRANT SELECT ON javeda_weekly_scores, javeda_weekly_winners TO anon, authenticated;

DROP VIEW IF EXISTS javeda_weekly_board;
CREATE VIEW javeda_weekly_board WITH (security_invoker = true) AS
SELECT w.week, w.level, p.username, p.avatar, w.best_score, w.updated_at, (p.album_completed_at IS NOT NULL) AS album_complete
FROM javeda_weekly_scores w JOIN javeda_players p ON p.user_id = w.user_id
WHERE w.best_score > 0;
GRANT SELECT ON javeda_weekly_board TO anon, authenticated;

-- the Monday a moment falls in (Brussels), the week's song, and when its tournament ends
CREATE OR REPLACE FUNCTION public.javeda_week_of(p_at TIMESTAMPTZ)
RETURNS DATE LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT date_trunc('week', p_at AT TIME ZONE 'Europe/Brussels')::DATE; $$;
CREATE OR REPLACE FUNCTION public.javeda_weekly_level(p_week DATE)
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH pool AS (SELECT id, row_number() OVER (ORDER BY md5('javeda-weekly-' || id)) - 1 AS i, count(*) OVER () AS n
                FROM javeda_levels WHERE NOT endless AND id ~ '^lvl[0-9]+$')
  SELECT id FROM pool WHERE i = ((((p_week - DATE '2026-11-02') / 7) % n) + n) % n;
$$;
CREATE OR REPLACE FUNCTION public.javeda_weekly_end(p_week DATE)
RETURNS TIMESTAMPTZ LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT ((p_week + 6)::TIMESTAMP + TIME '20:00') AT TIME ZONE 'Europe/Brussels'; $$;

-- this week's tournament, for anyone: the song, when it ends, whether it's still on, and last week's winner
-- The tournament opens once JAVEDA has javeda_settings.weekly_from app downloads (100): the first time the count gets
-- there, weekly_on_since is set and it stays open from then on. Until then nothing can be played, closed or announced.
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS weekly_from INT NOT NULL DEFAULT 100;
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS weekly_on_since TIMESTAMPTZ;
CREATE OR REPLACE FUNCTION public.javeda_weekly_on()
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE st javeda_settings; n INT;
BEGIN
  SELECT * INTO st FROM javeda_settings WHERE id;
  IF st.weekly_on_since IS NOT NULL THEN RETURN true; END IF;
  SELECT count(*) INTO n FROM javeda_app_devices;
  IF n >= COALESCE(st.weekly_from, 100) THEN UPDATE javeda_settings SET weekly_on_since = now() WHERE id; RETURN true; END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_weekly_on() FROM PUBLIC, anon, authenticated;
-- the week: its song, when it ends, whether it can be played (open), and while it's locked (on = false) how many
-- downloads there are and how many it waits for
CREATE OR REPLACE FUNCTION public.javeda_weekly()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE w DATE := javeda_week_of(now()); live BOOLEAN := javeda_weekly_on();
BEGIN
  RETURN json_build_object('week', w, 'level', javeda_weekly_level(w), 'ends_at', javeda_weekly_end(w), 'open', live AND now() < javeda_weekly_end(w),
    'on', live, 'downloads', CASE WHEN live THEN NULL ELSE (SELECT count(*) FROM javeda_app_devices) END,
    'need', (SELECT weekly_from FROM javeda_settings WHERE id),
    'last', (SELECT json_build_object('week', x.week, 'level', x.level, 'username', x.username, 'best_score', x.best_score)
             FROM javeda_weekly_winners x WHERE x.week < w AND x.user_id IS NOT NULL ORDER BY x.week DESC LIMIT 1));
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_weekly() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_start_weekly()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); w DATE := javeda_week_of(now()); lvl TEXT := javeda_weekly_level(javeda_week_of(now()));
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF NOT javeda_weekly_on() THEN RAISE EXCEPTION 'the weekly tournament opens at % downloads', (SELECT weekly_from FROM javeda_settings WHERE id) USING ERRCODE = '42501'; END IF;
  IF now() >= javeda_weekly_end(w) THEN RAISE EXCEPTION 'this week''s tournament is over' USING ERRCODE = '42501'; END IF;
  INSERT INTO javeda_weekly_runs (user_id, week, level, started_at) VALUES (uid, w, lvl, now())
  ON CONFLICT (user_id) DO UPDATE SET week = EXCLUDED.week, level = EXCLUDED.level, started_at = now();
  RETURN json_build_object('week', w, 'level', lvl);
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_start_weekly() TO authenticated;

-- a weekly run is over: it counts for the week it started in, if it ends before the tournament does (+10 min for a run on the bell)
CREATE OR REPLACE FUNCTION public.javeda_submit_weekly(p_score INT, p_cleared BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); run javeda_weekly_runs; lv javeda_levels; score INT; was INT; row javeda_weekly_scores;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  DELETE FROM javeda_weekly_runs WHERE user_id = uid RETURNING * INTO run;
  IF run.user_id IS NULL THEN RAISE EXCEPTION 'no run started' USING ERRCODE = '22023'; END IF;
  IF now() > javeda_weekly_end(run.week) + interval '10 minutes' THEN RAISE EXCEPTION 'this week''s tournament is over' USING ERRCODE = '42501'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = run.level;
  score := GREATEST(0, LEAST(COALESCE(p_score, 0), lv.max_score));
  -- not faster than the song allows: a run shorter than 20 s doesn't count
  IF now() - run.started_at < interval '20 seconds' THEN score := 0; END IF;
  SELECT best_score INTO was FROM javeda_weekly_scores WHERE week = run.week AND user_id = uid;
  INSERT INTO javeda_weekly_scores AS s (week, user_id, level, best_score, runs) VALUES (run.week, uid, run.level, score, 1)
  ON CONFLICT (week, user_id) DO UPDATE SET best_score = GREATEST(s.best_score, EXCLUDED.best_score), runs = s.runs + 1,
    updated_at = CASE WHEN EXCLUDED.best_score > s.best_score THEN now() ELSE s.updated_at END
  RETURNING * INTO row;
  RETURN json_build_object('week', run.week, 'level', run.level, 'score', score, 'best', row.best_score, 'new_best', was IS NULL OR score > was,
    'rank', (SELECT count(*) + 1 FROM javeda_weekly_scores WHERE week = run.week AND (best_score > row.best_score OR (best_score = row.best_score AND updated_at < row.updated_at))));
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_submit_weekly(INT, BOOLEAN) TO authenticated;

-- Sunday evening (server only): the week's winner and their prize. Twice is the same as once.
CREATE OR REPLACE FUNCTION public.javeda_weekly_close(p_week DATE)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE w javeda_weekly_winners; top javeda_weekly_scores; nm TEXT; prize TEXT := NULL; lvl TEXT := javeda_weekly_level(p_week);
BEGIN
  SELECT * INTO w FROM javeda_weekly_winners WHERE week = p_week;
  IF w.week IS NULL THEN
    IF now() < javeda_weekly_end(p_week) THEN RAISE EXCEPTION 'not over yet'; END IF;
    SELECT * INTO top FROM javeda_weekly_scores WHERE week = p_week AND best_score > 0 ORDER BY best_score DESC, updated_at LIMIT 1;
    IF top.user_id IS NOT NULL THEN
      SELECT username INTO nm FROM javeda_players WHERE user_id = top.user_id;
      IF NOT EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = top.user_id) AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = top.user_id) THEN
        PERFORM javeda_grant_pass(top.user_id, 'gift', 'weekly ' || p_week); prize := 'pass';
      END IF;
    END IF;
    INSERT INTO javeda_weekly_winners (week, level, user_id, username, best_score, prize) VALUES (p_week, lvl, top.user_id, nm, top.best_score, prize)
    RETURNING * INTO w;
  END IF;
  RETURN json_build_object('week', w.week, 'level', w.level, 'username', w.username, 'user_id', w.user_id, 'best_score', w.best_score, 'prize', w.prize,
    'top', (SELECT coalesce(json_agg(json_build_object('username', p.username, 'user_id', s.user_id, 'best_score', s.best_score) ORDER BY s.best_score DESC, s.updated_at), '[]'::json)
            FROM (SELECT * FROM javeda_weekly_scores WHERE week = p_week AND best_score > 0 ORDER BY best_score DESC, updated_at LIMIT 3) s JOIN javeda_players p ON p.user_id = s.user_id),
    'players', (SELECT count(*) FROM javeda_weekly_scores WHERE week = p_week AND best_score > 0));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_weekly_close(DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_weekly_close(DATE) TO service_role;

-- ============================================================================
-- Link Discord: a JAVEDA player asks for a code (valid 15 minutes) and types /link CODE in Lazy Jo's Discord server;
-- Lightning Bot (the server, with the service key) ties the two. From then on the bot keeps their roles in step every
-- 5 minutes: 🏆 Top 10 (the Points board), 💿 28/28 (the whole album), 🎟️ JAVEDA Pass, 🏆 Weekly Champion. Unlink any
-- time, in JAVEDA or with /unlink.
-- ============================================================================
CREATE TABLE IF NOT EXISTS javeda_discord_links (
  user_id      UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  discord_id   TEXT NOT NULL UNIQUE,
  discord_name TEXT,
  linked_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_discord_codes (
  code       TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE javeda_discord_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_discord_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_discord_links, javeda_discord_codes FROM anon, authenticated;

-- a new code for the player (the old one goes), and whether they're linked already
CREATE OR REPLACE FUNCTION public.javeda_discord_code()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); c TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'player'; END IF;
  DELETE FROM javeda_discord_codes WHERE user_id = uid OR expires_at < now();
  LOOP
    c := upper(substr(translate(md5(random()::text || clock_timestamp()::text), '0o1il', ''), 1, 6));
    BEGIN INSERT INTO javeda_discord_codes (code, user_id, expires_at) VALUES (c, uid, now() + interval '15 minutes'); EXIT;
    EXCEPTION WHEN unique_violation THEN NULL; END;
  END LOOP;
  RETURN json_build_object('code', c, 'expires_at', now() + interval '15 minutes');
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_discord_code() TO authenticated;

CREATE OR REPLACE FUNCTION public.javeda_discord_status()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT json_build_object('linked', l.user_id IS NOT NULL, 'name', l.discord_name)
      FROM (SELECT auth.uid() AS uid) u LEFT JOIN javeda_discord_links l ON l.user_id = u.uid; $$;
GRANT EXECUTE ON FUNCTION public.javeda_discord_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.javeda_discord_unlink()
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$ DELETE FROM javeda_discord_links WHERE user_id = auth.uid(); $$;
GRANT EXECUTE ON FUNCTION public.javeda_discord_unlink() TO authenticated;

-- ── Where players get stuck: how runs end, and when in the song ─────────────
-- One row per run of a level (not the endless ones): cleared, out (fail) or given up (quit), the second in the song
-- it happened and the level's reason ("THE SEA GOT YOU"). Nobody's name or account goes with it - guests count too.
-- The JAVEDA page sends them (javeda_run_log); a creator's own testing is left out. Only creators read the totals
-- (javeda_run_stats, in "Where players get stuck"). Rows older than 180 days are cleared away.
CREATE TABLE IF NOT EXISTS javeda_run_log (
  id      BIGSERIAL PRIMARY KEY,
  level   TEXT NOT NULL REFERENCES javeda_levels(id) ON DELETE CASCADE,
  outcome TEXT NOT NULL CHECK (outcome IN ('clear', 'fail', 'quit')),
  t       REAL,
  why     TEXT,
  at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS javeda_run_log_level_idx ON javeda_run_log (level, at DESC);
ALTER TABLE javeda_run_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_run_log FROM anon, authenticated;

-- p_runs: [{ level, outcome, t, why }], at most 20 at a time
CREATE OR REPLACE FUNCTION public.javeda_run_log(p_runs JSONB)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE n INT;
BEGIN
  IF jsonb_typeof(p_runs) IS DISTINCT FROM 'array' OR jsonb_array_length(p_runs) > 20 THEN RAISE EXCEPTION 'runs' USING ERRCODE = '22023'; END IF;
  IF auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RETURN 0; END IF;
  INSERT INTO javeda_run_log (level, outcome, t, why)
  SELECT l.id, r ->> 'outcome',
         CASE WHEN jsonb_typeof(r -> 't') = 'number' THEN LEAST(GREATEST((r ->> 't')::REAL, 0), 1800) END,
         CASE WHEN r ->> 'outcome' = 'fail' THEN NULLIF(left(btrim(r ->> 'why'), 60), '') END
  FROM jsonb_array_elements(p_runs) r
  JOIN javeda_levels l ON l.id = r ->> 'level' AND NOT l.endless
  WHERE r ->> 'outcome' IN ('clear', 'fail', 'quit');
  GET DIAGNOSTICS n = ROW_COUNT;
  IF random() < .01 THEN DELETE FROM javeda_run_log WHERE at < now() - INTERVAL '180 days'; END IF;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_run_log(JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_run_log(JSONB) TO anon, authenticated;

-- per level, the last p_days days: how many runs were cleared / out / given up, the seconds the last 400 outs and
-- give-ups happened at, how long the part runs (from the clears), and the three reasons heard most
CREATE OR REPLACE FUNCTION public.javeda_run_stats(p_days INT DEFAULT 30)
RETURNS TABLE (level TEXT, clears INT, fails INT, quits INT, fail_t REAL[], quit_t REAL[], len REAL, whys JSON)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  WITH r AS (SELECT * FROM javeda_run_log WHERE at > now() - make_interval(days => GREATEST(1, LEAST(COALESCE(p_days, 30), 365))))
  SELECT l.id,
         (SELECT count(*)::INT FROM r WHERE r.level = l.id AND r.outcome = 'clear'),
         (SELECT count(*)::INT FROM r WHERE r.level = l.id AND r.outcome = 'fail'),
         (SELECT count(*)::INT FROM r WHERE r.level = l.id AND r.outcome = 'quit'),
         (SELECT COALESCE(array_agg(x.t), '{}') FROM (SELECT r.t FROM r WHERE r.level = l.id AND r.outcome = 'fail' AND r.t IS NOT NULL ORDER BY r.at DESC LIMIT 400) x),
         (SELECT COALESCE(array_agg(x.t), '{}') FROM (SELECT r.t FROM r WHERE r.level = l.id AND r.outcome = 'quit' AND r.t IS NOT NULL ORDER BY r.at DESC LIMIT 400) x),
         (SELECT percentile_cont(.9) WITHIN GROUP (ORDER BY r.t)::REAL FROM r WHERE r.level = l.id AND r.outcome = 'clear' AND r.t IS NOT NULL),
         (SELECT COALESCE(json_agg(json_build_object('why', w.why, 'n', w.n)), '[]') FROM
            (SELECT r.why, count(*) AS n FROM r WHERE r.level = l.id AND r.outcome = 'fail' AND r.why IS NOT NULL GROUP BY r.why ORDER BY n DESC LIMIT 3) w)
  FROM javeda_levels l WHERE NOT l.endless ORDER BY l.sort;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_run_stats(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_run_stats(INT) TO authenticated;

-- ── Badges ──────────────────────────────────────────────────────────────────
-- Shown on your player and to anyone who taps your name on a scoreboard. Most come from what's already here (clears,
-- daily challenges, weekly tournaments, 1v1 wins, friends invited, runs); the page decides which are earned
-- (the thresholds live in index.html, BADGES). One is new: the levels you cleared without losing a heart
-- (javeda_flawless, sent by the page after the run saved; only for a level you have cleared).
CREATE TABLE IF NOT EXISTS javeda_flawless (
  user_id UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level   TEXT NOT NULL REFERENCES javeda_levels(id) ON DELETE CASCADE,
  at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, level)
);
ALTER TABLE javeda_flawless ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_flawless FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_flawless_add(p_level TEXT)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_progress g JOIN javeda_levels l ON l.id = g.level
                 WHERE g.user_id = uid AND g.level = p_level AND g.cleared AND NOT l.endless) THEN
    RAISE EXCEPTION 'not cleared' USING ERRCODE = '42501';
  END IF;
  INSERT INTO javeda_flawless (user_id, level) VALUES (uid, p_level) ON CONFLICT DO NOTHING;
  RETURN (SELECT count(*)::INT FROM javeda_flawless WHERE user_id = uid);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_flawless_add(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_flawless_add(TEXT) TO authenticated;

-- a player's counters, by name (all of it is public already: progress, boards, 1v1 record)
CREATE OR REPLACE FUNCTION public.javeda_badges(p_username TEXT)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE p javeda_players;
BEGIN
  SELECT * INTO p FROM javeda_players WHERE lower(username) = lower(btrim(p_username));
  IF p IS NULL THEN RETURN NULL; END IF;
  RETURN json_build_object(
    'username', p.username, 'avatar', p.avatar, 'points', p.points, 'album', p.album_completed_at IS NOT NULL,
    'parts',    (SELECT count(*) FROM javeda_progress g JOIN javeda_levels l ON l.id = g.level WHERE g.user_id = p.user_id AND g.cleared AND NOT l.endless),
    'songs',    (SELECT count(*) FROM (SELECT l.num FROM javeda_levels l LEFT JOIN javeda_progress g ON g.level = l.id AND g.user_id = p.user_id
                   WHERE NOT l.endless GROUP BY l.num HAVING bool_and(COALESCE(g.cleared, false))) s),
    'runs',     (SELECT COALESCE(sum(g.runs), 0) FROM javeda_progress g WHERE g.user_id = p.user_id),
    'daily',    (SELECT count(*) FROM javeda_daily_scores d WHERE d.user_id = p.user_id),
    'champion', (SELECT count(*) FROM javeda_weekly_winners w WHERE w.user_id = p.user_id),
    'podium',   (SELECT count(*) FROM javeda_weekly_winners w JOIN javeda_weekly_scores s ON s.week = w.week AND s.user_id = p.user_id AND s.best_score > 0
                   WHERE (SELECT count(*) FROM javeda_weekly_scores o WHERE o.week = w.week AND o.best_score > s.best_score) < 3),
    'wins',     COALESCE((SELECT v.wins FROM javeda_1v1 v WHERE v.user_id = p.user_id), 0),
    'friends',  (SELECT count(*) FROM javeda_invites i WHERE i.inviter = p.user_id),
    'flawless', (SELECT count(*) FROM javeda_flawless f WHERE f.user_id = p.user_id),
    'events',   (SELECT COALESCE(json_agg(DISTINCT split_part(x.event, '-', 1)), '[]') FROM javeda_event_scores x WHERE x.user_id = p.user_id AND x.clears >= 5),
    'best',     (SELECT COALESCE(json_object_agg(g.level, g.best_score), '{}') FROM javeda_progress g WHERE g.user_id = p.user_id AND g.cleared),
    'monthly_played', (SELECT count(*) FROM javeda_challenge_entries e JOIN javeda_challenges c ON c.id = e.challenge WHERE e.user_id = p.user_id AND e.runs > 0 AND c.kind = 'monthly' AND NOT c.cancelled),
    'super_played',   (SELECT count(*) FROM javeda_challenge_entries e JOIN javeda_challenges c ON c.id = e.challenge WHERE e.user_id = p.user_id AND e.runs > 0 AND c.kind = 'super' AND NOT c.cancelled),
    'monthly_wins',   (SELECT count(*) FROM javeda_challenge_winners w JOIN javeda_challenges c ON c.id = w.challenge WHERE w.user_id = p.user_id AND w.place = 1 AND c.kind = 'monthly'),
    'super_wins',     (SELECT count(*) FROM javeda_challenge_winners w JOIN javeda_challenges c ON c.id = w.challenge WHERE w.user_id = p.user_id AND w.place = 1 AND c.kind = 'super'));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_badges(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_badges(TEXT) TO anon, authenticated;


-- ── Season events ───────────────────────────────────────────────────────────
-- Six a year, on the same dates (Brussels): winter 1 Dec - 6 Jan (with the advent calendar, 1-24 Dec), valentine
-- 7-21 Feb (an invite gives two keys each), spring 20 Mar - 20 Apr, summer 21 Jun - 31 Aug, halloween 24 Oct - 2 Nov,
-- autumn 10 - 23 Nov. In between (about half the year, a week at least around each event) the page looks as always.
-- During one: the page dresses up, runs count for the event's board, its second weekend pays double points, playing on
-- 5 different days gives the event's picture, clearing 5 levels its badge. When it ends (javeda_event_close_due, from
-- the bot's 5-minute feed) the top 3 are kept and each gets a key (open a song of their choice); #1 also gets a discount
-- code (never merch since 2026-11-14: merch is only for the Super; see the end of this file). Lazy Jo adds #1's code
-- (javeda_event_codes); the winner sees it on the JAVEDA page.
INSERT INTO javeda_avatars (id, name, cost, sort, unlock) VALUES
  ('ev-winter', 'Snow Saucer', 0, 200, 'event:winter'),
  ('ev-valentine', 'Heart Saucer', 0, 201, 'event:valentine'),
  ('ev-spring', 'Blossom Saucer', 0, 202, 'event:spring'),
  ('ev-summer', 'Sunset Saucer', 0, 203, 'event:summer'),
  ('ev-halloween', 'Pumpkin Saucer', 0, 204, 'event:halloween'),
  ('ev-gift', 'Gift Saucer', 0, 205, 'event:advent'),
  ('ev-autumn', 'Maple Saucer', 0, 206, 'event:autumn')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, cost = EXCLUDED.cost, sort = EXCLUDED.sort, unlock = EXCLUDED.unlock;

-- the event at a moment: its key ("winter-2026"), kind, start and end, and its double points weekend
CREATE OR REPLACE FUNCTION public.javeda_event_at(p_t TIMESTAMPTZ)
RETURNS TABLE (key TEXT, kind TEXT, starts TIMESTAMPTZ, ends TIMESTAMPTZ, double_from TIMESTAMPTZ, double_to TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SET search_path = public
AS $$
DECLARE d DATE := (p_t AT TIME ZONE 'Europe/Brussels')::date; y INT := extract(year FROM (p_t AT TIME ZONE 'Europe/Brussels'))::INT;
        k TEXT; a DATE; b DATE; sat DATE;
BEGIN
  IF d >= make_date(y, 12, 1) THEN k := 'winter'; a := make_date(y, 12, 1); b := make_date(y + 1, 1, 6);
  ELSIF d <= make_date(y, 1, 6) THEN k := 'winter'; a := make_date(y - 1, 12, 1); b := make_date(y, 1, 6);
  ELSIF d BETWEEN make_date(y, 2, 7) AND make_date(y, 2, 21) THEN k := 'valentine'; a := make_date(y, 2, 7); b := make_date(y, 2, 21);
  ELSIF d BETWEEN make_date(y, 3, 20) AND make_date(y, 4, 20) THEN k := 'spring'; a := make_date(y, 3, 20); b := make_date(y, 4, 20);
  ELSIF d BETWEEN make_date(y, 6, 21) AND make_date(y, 8, 31) THEN k := 'summer'; a := make_date(y, 6, 21); b := make_date(y, 8, 31);
  ELSIF d BETWEEN make_date(y, 10, 24) AND make_date(y, 11, 2) THEN k := 'halloween'; a := make_date(y, 10, 24); b := make_date(y, 11, 2);
  ELSIF d BETWEEN make_date(y, 11, 10) AND make_date(y, 11, 23) THEN k := 'autumn'; a := make_date(y, 11, 10); b := make_date(y, 11, 23);
  ELSE RETURN; END IF;
  sat := a + ((6 - extract(dow FROM a)::INT + 7) % 7) + 7;          -- the event's second Saturday
  RETURN QUERY SELECT k || '-' || extract(year FROM a)::INT, k,
    a::timestamp AT TIME ZONE 'Europe/Brussels', (b + 1)::timestamp AT TIME ZONE 'Europe/Brussels',
    sat::timestamp AT TIME ZONE 'Europe/Brussels', (sat + 2)::timestamp AT TIME ZONE 'Europe/Brussels';
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_event_at(TIMESTAMPTZ) TO anon, authenticated;

-- The events' games and gifts (the event board and its prizes, the double points weekend, the event's picture and badge,
-- the advent calendar, the Valentine duo bonus) wait for JAVEDA to have 100 downloads and 30 accounts (javeda_merch_on);
-- the season's look comes anyway. The first run after that sets events_on_since and they stay on from then.
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS events_on_since TIMESTAMPTZ;
CREATE OR REPLACE FUNCTION public.javeda_events_on()
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$ BEGIN RETURN COALESCE((SELECT events_on_since IS NOT NULL FROM javeda_settings WHERE id), false) OR javeda_merch_on(); END; $$;
REVOKE ALL ON FUNCTION public.javeda_events_on() FROM PUBLIC, anon, authenticated;

-- 2 on a double points weekend (once the events are on), else 1
CREATE OR REPLACE FUNCTION public.javeda_points_x()
RETURNS INT
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$ BEGIN
  IF NOT javeda_events_on() THEN RETURN 1; END IF;
  RETURN COALESCE((SELECT 2 FROM javeda_event_at(now()) e WHERE now() >= e.double_from AND now() < e.double_to), 1);
END; $$;

CREATE TABLE IF NOT EXISTS javeda_event_scores (
  event      TEXT NOT NULL,
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  points     INT  NOT NULL DEFAULT 0,
  clears     INT  NOT NULL DEFAULT 0,
  days       INT  NOT NULL DEFAULT 0,
  last_day   DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (event, user_id)
);
CREATE INDEX IF NOT EXISTS javeda_event_scores_board ON javeda_event_scores (event, points DESC);
CREATE TABLE IF NOT EXISTS javeda_event_winners (
  event     TEXT NOT NULL,
  place     INT  NOT NULL CHECK (place BETWEEN 1 AND 3),
  user_id   UUID REFERENCES javeda_players(user_id) ON DELETE SET NULL,
  username  TEXT,
  points    INT,
  prize     TEXT NOT NULL CHECK (prize IN ('merch', 'discount', 'key')),
  code      TEXT,
  closed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (event, place)
);
CREATE TABLE IF NOT EXISTS javeda_event_closed (
  event     TEXT PRIMARY KEY,
  players   INT NOT NULL DEFAULT 0,
  closed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_advent (
  user_id UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  year    INT  NOT NULL,
  day     INT  NOT NULL CHECK (day BETWEEN 1 AND 24),
  gift    TEXT NOT NULL,
  at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, year, day)
);
ALTER TABLE javeda_event_scores  ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_event_winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_event_closed  ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_advent        ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_event_scores, javeda_event_winners, javeda_event_closed, javeda_advent FROM anon, authenticated;

-- the goal: 100 downloads and 30 accounts (creators aside). Named for when it meant merch for an event's #1; now it
-- opens the season events and challenges (events give no merch since 2026-11-14)
CREATE OR REPLACE FUNCTION public.javeda_merch_on()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT (SELECT count(*) FROM javeda_app_devices) >= 100
         AND (SELECT count(*) FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id)) >= 30; $$;
REVOKE ALL ON FUNCTION public.javeda_merch_on() FROM PUBLIC, anon, authenticated;

-- a run during an event (from javeda_submit_run): its points on the event board, a day played, a clear; on the 5th day
-- the event's picture. Creators' runs don't count.
CREATE OR REPLACE FUNCTION public.javeda_event_run(p_user UUID, p_earned INT, p_cleared BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE e RECORD; today DATE := (now() AT TIME ZONE 'Europe/Brussels')::date; sc javeda_event_scores; pic BOOLEAN := false;
BEGIN
  SELECT * INTO e FROM javeda_event_at(now());
  IF e.key IS NULL OR EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = p_user) OR NOT javeda_events_on() THEN RETURN NULL; END IF;
  UPDATE javeda_settings SET events_on_since = now() WHERE id AND events_on_since IS NULL;
  INSERT INTO javeda_event_scores AS s (event, user_id, points, clears, days, last_day)
  VALUES (e.key, p_user, GREATEST(0, p_earned), CASE WHEN p_cleared THEN 1 ELSE 0 END, 1, today)
  ON CONFLICT (event, user_id) DO UPDATE SET points = s.points + GREATEST(0, p_earned), clears = s.clears + CASE WHEN p_cleared THEN 1 ELSE 0 END,
    days = s.days + CASE WHEN s.last_day IS DISTINCT FROM today THEN 1 ELSE 0 END, last_day = today, updated_at = now()
  RETURNING * INTO sc;
  IF sc.days >= 5 THEN
    INSERT INTO javeda_owned (user_id, avatar) VALUES (p_user, 'ev-' || e.kind) ON CONFLICT DO NOTHING;
    pic := FOUND;
  END IF;
  RETURN json_build_object('event', e.key, 'kind', e.kind, 'points', sc.points, 'days', sc.days, 'clears', sc.clears, 'picture', CASE WHEN pic THEN 'ev-' || e.kind END);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_event_run(UUID, INT, BOOLEAN) FROM PUBLIC, anon, authenticated;

-- the advent calendar's gift for a day: points most days, a key on the 6th, 13th and 20th, the Gift Saucer on the 24th
CREATE OR REPLACE FUNCTION public.javeda_advent_gift(p_day INT)
RETURNS JSON
LANGUAGE sql IMMUTABLE
AS $$ SELECT CASE WHEN p_day = 24 THEN json_build_object('gift', 'picture', 'picture', 'ev-gift')
                  WHEN p_day IN (6, 13, 20) THEN json_build_object('gift', 'key', 'keys', 1)
                  ELSE json_build_object('gift', 'points', 'points', 50 + ((p_day * 37) % 11) * 10) END; $$;

-- what's on now, for the page: the event, its double weekend, your place on its board, your days for the picture, and
-- in December the advent calendar (today's door, the doors you opened). While the events wait for the goals (on = false):
-- the event and how far the downloads and accounts are.
CREATE OR REPLACE FUNCTION public.javeda_event_now()
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE e RECORD; uid UUID := auth.uid(); sc javeda_event_scores; d DATE := (now() AT TIME ZONE 'Europe/Brussels')::date; adv JSON := NULL;
BEGIN
  SELECT * INTO e FROM javeda_event_at(now());
  IF e.key IS NULL THEN RETURN NULL; END IF;
  IF NOT javeda_events_on() THEN
    RETURN json_build_object('event', e.key, 'kind', e.kind, 'starts', e.starts, 'ends', e.ends, 'on', false, 'double', false, 'merch', false,
      'downloads', (SELECT count(*) FROM javeda_app_devices), 'need_downloads', 100,
      'accounts', (SELECT count(*) FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id)), 'need_accounts', 30);
  END IF;
  IF uid IS NOT NULL THEN SELECT * INTO sc FROM javeda_event_scores WHERE event = e.key AND user_id = uid; END IF;
  IF extract(month FROM d) = 12 AND extract(day FROM d) <= 24 THEN
    adv := json_build_object('day', extract(day FROM d)::INT, 'year', extract(year FROM d)::INT,
      'opened', (SELECT COALESCE(json_agg(json_build_object('day', a.day, 'gift', javeda_advent_gift(a.day)) ORDER BY a.day), '[]')
                 FROM javeda_advent a WHERE a.user_id = uid AND a.year = extract(year FROM d)::INT));
  END IF;
  RETURN json_build_object('event', e.key, 'kind', e.kind, 'starts', e.starts, 'ends', e.ends, 'double_from', e.double_from, 'double_to', e.double_to,
    'on', true, 'double', now() >= e.double_from AND now() < e.double_to, 'merch', javeda_merch_on(), 'advent', adv,
    'me', CASE WHEN sc.user_id IS NULL THEN NULL ELSE json_build_object('points', sc.points, 'days', sc.days, 'clears', sc.clears,
      'rank', (SELECT count(*) + 1 FROM javeda_event_scores o WHERE o.event = e.key AND o.points > sc.points)) END);
END;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_event_now() TO anon, authenticated;

-- open today's door (signed in, 1-24 December, once a day)
CREATE OR REPLACE FUNCTION public.javeda_advent_open()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); d DATE := (now() AT TIME ZONE 'Europe/Brussels')::date; dd INT := extract(day FROM d)::INT; g JSON;
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = '28000'; END IF;
  IF extract(month FROM d) <> 12 OR dd > 24 OR NOT javeda_events_on() THEN RAISE EXCEPTION 'no door today' USING ERRCODE = '42501'; END IF;
  g := javeda_advent_gift(dd);
  INSERT INTO javeda_advent (user_id, year, day, gift) VALUES (uid, extract(year FROM d)::INT, dd, g ->> 'gift') ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RAISE EXCEPTION 'already open' USING ERRCODE = '23505'; END IF;
  IF g ->> 'gift' = 'points' THEN UPDATE javeda_players SET points = points + (g ->> 'points')::INT, updated_at = now() WHERE user_id = uid;
  ELSIF g ->> 'gift' = 'key' THEN UPDATE javeda_players SET level_keys = level_keys + 1, updated_at = now() WHERE user_id = uid;
  ELSE INSERT INTO javeda_owned (user_id, avatar) VALUES (uid, 'ev-gift') ON CONFLICT DO NOTHING; END IF;
  RETURN json_build_object('day', dd, 'gift', g, 'player', (SELECT row_to_json(p) FROM javeda_players p WHERE p.user_id = uid));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_advent_open() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_advent_open() TO authenticated;

-- an event's board: the top 50
CREATE OR REPLACE FUNCTION public.javeda_event_board(p_event TEXT)
RETURNS TABLE (username TEXT, avatar TEXT, points INT, album_complete BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT p.username, p.avatar, s.points, p.album_completed_at IS NOT NULL
      FROM javeda_event_scores s JOIN javeda_players p ON p.user_id = s.user_id
      WHERE s.event = p_event AND s.points > 0 ORDER BY s.points DESC, s.updated_at LIMIT 50; $$;
GRANT EXECUTE ON FUNCTION public.javeda_event_board(TEXT) TO anon, authenticated;

-- the events that ended and aren't closed yet: their top 3 are kept, a key each; #1's prize is a discount code (merch
-- until 2026-11-14; replaced at the end of this file). For the bot's feed, which tells Discord; returns what it closed.
CREATE OR REPLACE FUNCTION public.javeda_event_close_due()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE e RECORD; out JSON[] := '{}'; i INT; merch BOOLEAN; n INT;
BEGIN
  FOR i IN 1..40 LOOP
    SELECT * INTO e FROM javeda_event_at(now() - make_interval(days => i));
    CONTINUE WHEN e.key IS NULL OR e.ends > now() OR EXISTS (SELECT 1 FROM javeda_event_closed WHERE event = e.key);
    -- an event that ended while the events were still waiting for the goals: closed, no winners
    IF NOT javeda_events_on() THEN INSERT INTO javeda_event_closed (event, players) VALUES (e.key, 0); CONTINUE; END IF;
    SELECT count(*) INTO n FROM javeda_event_scores WHERE event = e.key AND points > 0;
    merch := javeda_merch_on() AND NOT EXISTS (SELECT 1 FROM javeda_event_winners WHERE prize = 'merch'
               AND date_trunc('month', closed_at AT TIME ZONE 'Europe/Brussels') = date_trunc('month', now() AT TIME ZONE 'Europe/Brussels'));
    INSERT INTO javeda_event_winners (event, place, user_id, username, points, prize)
    SELECT e.key, r.place, r.user_id, r.username, r.points, CASE WHEN r.place > 1 THEN 'key' WHEN merch THEN 'merch' ELSE 'discount' END
    FROM (SELECT s.user_id, p.username, s.points, row_number() OVER (ORDER BY s.points DESC, s.updated_at)::INT AS place
          FROM javeda_event_scores s JOIN javeda_players p ON p.user_id = s.user_id WHERE s.event = e.key AND s.points > 0) r
    WHERE r.place <= 3 ON CONFLICT DO NOTHING;
    -- a key each for the top 3 (open a song of their choice)
    UPDATE javeda_players SET level_keys = level_keys + 1 WHERE user_id IN (SELECT user_id FROM javeda_event_winners WHERE event = e.key AND user_id IS NOT NULL);
    INSERT INTO javeda_event_closed (event, players) VALUES (e.key, n);
    out := out || json_build_object('event', e.key, 'kind', e.kind, 'players', n,
      'top', (SELECT COALESCE(json_agg(json_build_object('place', w.place, 'username', w.username, 'user_id', w.user_id, 'points', w.points, 'prize', w.prize) ORDER BY w.place), '[]')
              FROM javeda_event_winners w WHERE w.event = e.key));
  END LOOP;
  RETURN to_json(out);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_event_close_due() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_event_close_due() TO service_role;

-- Lazy Jo's code for an event's winner (#1; the others get a key): SELECT javeda_event_codes('winter-2026', ARRAY['CODE']);
-- (creators only; in the SQL Editor the creator check is skipped)
CREATE OR REPLACE FUNCTION public.javeda_event_codes(p_event TEXT, p_codes TEXT[])
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  UPDATE javeda_event_winners SET code = NULLIF(btrim(p_codes[place]), '') WHERE event = p_event AND place <= COALESCE(array_length(p_codes, 1), 0);
  RETURN (SELECT COALESCE(json_agg(json_build_object('place', place, 'username', username, 'prize', prize, 'code', code) ORDER BY place), '[]') FROM javeda_event_winners WHERE event = p_event);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_event_codes(TEXT, TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_event_codes(TEXT, TEXT[]) TO authenticated;

-- your prizes (only yours: the code is private)
CREATE OR REPLACE FUNCTION public.javeda_my_prizes()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT COALESCE(json_agg(json_build_object('event', event, 'kind', split_part(event, '-', 1), 'place', place, 'prize', prize, 'code', code) ORDER BY closed_at DESC), '[]')
      FROM javeda_event_winners WHERE user_id = auth.uid() AND closed_at > now() - INTERVAL '120 days'; $$;
REVOKE ALL ON FUNCTION public.javeda_my_prizes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_my_prizes() TO authenticated;

-- ── Chat reactions ──────────────────────────────────────────────────────────
-- An emoji under a message (🔥 💯 😁 ...), from a fixed set, one of each per player per message: tap again to take it
-- back. A deleted message takes its reactions with it. Read by anyone (javeda_chat_reacts), set through
-- javeda_chat_react only (players with a player, not muted).
CREATE TABLE IF NOT EXISTS javeda_chat_reacts (
  message_id BIGINT NOT NULL REFERENCES javeda_chat(id) ON DELETE CASCADE,
  user_id    UUID   NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji      TEXT   NOT NULL,
  at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id, emoji)
);
ALTER TABLE javeda_chat_reacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_chat_reacts FROM anon, authenticated;

-- the reactions on the chat's messages: { "<message id>": [{ "e": "🔥", "n": 3, "mine": true }, ...] }
CREATE OR REPLACE FUNCTION public.javeda_chat_reacts()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(json_object_agg(m.message_id, m.list), '{}') FROM (
    SELECT r.message_id, json_agg(json_build_object('e', r.emoji, 'n', r.n, 'mine', r.mine) ORDER BY r.first) AS list
    FROM (SELECT x.message_id, x.emoji, count(*)::INT AS n, bool_or(x.user_id = auth.uid()) AS mine, min(x.at) AS first
          FROM javeda_chat_reacts x JOIN javeda_chat c ON c.id = x.message_id
          GROUP BY x.message_id, x.emoji) r
    GROUP BY r.message_id) m;
$$;
GRANT EXECUTE ON FUNCTION public.javeda_chat_reacts() TO anon, authenticated;

-- put or take back a reaction; returns that message's reactions
CREATE OR REPLACE FUNCTION public.javeda_chat_react(p_id BIGINT, p_emoji TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'login'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'player'; END IF;
  IF EXISTS (SELECT 1 FROM javeda_chat_mutes WHERE user_id = uid AND until > now()) THEN RAISE EXCEPTION 'muted'; END IF;
  IF p_emoji IS NULL OR NOT (p_emoji = ANY (ARRAY['🔥', '💯', '😁', '😂', '❤️', '👍', '🐺', '⚡', '😮', '🎉'])) THEN RAISE EXCEPTION 'emoji'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_chat WHERE id = p_id) THEN RAISE EXCEPTION 'gone'; END IF;
  DELETE FROM javeda_chat_reacts WHERE message_id = p_id AND user_id = uid AND emoji = p_emoji;
  IF NOT FOUND THEN INSERT INTO javeda_chat_reacts (message_id, user_id, emoji) VALUES (p_id, uid, p_emoji); END IF;
  RETURN (SELECT COALESCE(json_agg(json_build_object('e', r.emoji, 'n', r.n, 'mine', r.mine) ORDER BY r.first), '[]')
          FROM (SELECT emoji, count(*)::INT AS n, bool_or(user_id = uid) AS mine, min(at) AS first FROM javeda_chat_reacts WHERE message_id = p_id GROUP BY emoji) r);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_chat_react(BIGINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_chat_react(BIGINT, TEXT) TO authenticated;

-- ── Chat notifications ──────────────────────────────────────────────────────
-- "Lazy Jo reacted 🔥 to your message" and "Lazy Jo mentioned you in the chat", on the phones of players who turned
-- them on (javeda_push.chat). A reaction or an @name fills the queue (never in the way of the chat itself; a reaction
-- taken back before it went takes its line with it); the javeda-push edge function sends it (javeda_push_chat_take):
-- one message a player, everything since the last one in it, at most one an hour - a mention sooner, 15 minutes after
-- the last one. Not at night on the phone's clock, and what's a day old is dropped.
CREATE TABLE IF NOT EXISTS javeda_push_chat_queue (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID   NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,   -- who gets it
  kind       TEXT   NOT NULL CHECK (kind IN ('react', 'mention')),
  by_user    UUID   NOT NULL,
  message_id BIGINT NOT NULL REFERENCES javeda_chat(id) ON DELETE CASCADE,
  emoji      TEXT,
  at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS javeda_push_chat_sent (
  user_id UUID PRIMARY KEY REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  at      TIMESTAMPTZ NOT NULL
);
ALTER TABLE javeda_push_chat_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_push_chat_sent  ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_push_chat_queue, javeda_push_chat_sent FROM anon, authenticated;

-- a reaction: to the message's writer (not your own message); taken back: gone from the queue
CREATE OR REPLACE FUNCTION public.javeda_push_react()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE writer UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM javeda_push_chat_queue WHERE kind = 'react' AND message_id = OLD.message_id AND by_user = OLD.user_id AND emoji = OLD.emoji;
    RETURN OLD;
  END IF;
  SELECT user_id INTO writer FROM javeda_chat WHERE id = NEW.message_id;
  IF writer IS NOT NULL AND writer <> NEW.user_id AND EXISTS (SELECT 1 FROM javeda_push WHERE user_id = writer AND chat) THEN
    INSERT INTO javeda_push_chat_queue (user_id, kind, by_user, message_id, emoji) VALUES (writer, 'react', NEW.user_id, NEW.message_id, NEW.emoji);
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
DROP TRIGGER IF EXISTS javeda_chat_reacts_push ON javeda_chat_reacts;
CREATE TRIGGER javeda_chat_reacts_push AFTER INSERT OR DELETE ON javeda_chat_reacts
  FOR EACH ROW EXECUTE FUNCTION public.javeda_push_react();

-- a message with @names in it (the page's own rule for an @name): to each of them, at most 5, not yourself
CREATE OR REPLACE FUNCTION public.javeda_push_mention()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF position('@' IN NEW.body) = 0 THEN RETURN NEW; END IF;
  INSERT INTO javeda_push_chat_queue (user_id, kind, by_user, message_id)
  SELECT p.user_id, 'mention', NEW.user_id, NEW.id FROM javeda_players p
  WHERE lower(p.username) IN (SELECT DISTINCT lower(m[2]) FROM regexp_matches(NEW.body, '(^|[^A-Za-z0-9_.-])@([A-Za-z0-9_.-]{3,16})(?![A-Za-z0-9_.-])', 'g') AS m LIMIT 5)
    AND p.user_id <> NEW.user_id
    AND EXISTS (SELECT 1 FROM javeda_push s WHERE s.user_id = p.user_id AND s.chat);
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS javeda_chat_push ON javeda_chat;
CREATE TRIGGER javeda_chat_push AFTER INSERT ON javeda_chat
  FOR EACH ROW EXECUTE FUNCTION public.javeda_push_mention();

-- the edge function: one message for each player who's due, to each of their awake phones that want it
CREATE OR REPLACE FUNCTION public.javeda_push_chat_take()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE out JSON;
BEGIN
  DELETE FROM javeda_push_chat_queue WHERE at < now() - interval '1 day';
  WITH due AS (
    SELECT q.user_id FROM javeda_push_chat_queue q LEFT JOIN javeda_push_chat_sent s ON s.user_id = q.user_id
    GROUP BY q.user_id, s.at
    HAVING (s.at IS NULL OR s.at < now() - interval '1 hour' OR (bool_or(q.kind = 'mention') AND s.at < now() - interval '15 minutes'))
      AND (EXISTS (SELECT 1 FROM javeda_push p WHERE p.user_id = q.user_id AND p.chat AND javeda_push_awake(p.tz))
           OR NOT EXISTS (SELECT 1 FROM javeda_push p WHERE p.user_id = q.user_id AND p.chat))),
  q AS (DELETE FROM javeda_push_chat_queue WHERE user_id IN (SELECT user_id FROM due) RETURNING *),
  per AS (
    SELECT user_id,
      count(*) FILTER (WHERE kind = 'mention')::INT AS mentions,
      (array_agg(by_user ORDER BY at DESC, id DESC) FILTER (WHERE kind = 'mention'))[1] AS m_by,
      (array_agg(message_id ORDER BY at DESC, id DESC) FILTER (WHERE kind = 'mention'))[1] AS m_msg,
      count(*) FILTER (WHERE kind = 'react')::INT AS reacts,
      count(DISTINCT by_user) FILTER (WHERE kind = 'react')::INT AS people,
      (array_agg(by_user ORDER BY at DESC, id DESC) FILTER (WHERE kind = 'react'))[1] AS r_by,
      (array_agg(message_id ORDER BY at DESC, id DESC) FILTER (WHERE kind = 'react'))[1] AS r_msg,
      array_to_string((array_agg(DISTINCT emoji) FILTER (WHERE kind = 'react'))[1:3], '') AS emojis
    FROM q GROUP BY user_id),
  mark AS (
    INSERT INTO javeda_push_chat_sent (user_id, at) SELECT user_id, now() FROM per
    ON CONFLICT (user_id) DO UPDATE SET at = now())
  SELECT coalesce(json_agg(json_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth, 'lang', p.lang,
      'mentions', per.mentions, 'm_by', mb.username, 'm_body', mm.body,
      'reacts', per.reacts, 'people', per.people, 'r_by', rb.username, 'emojis', per.emojis, 'r_body', rm.body)), '[]'::json)
  INTO out
  FROM per JOIN javeda_push p ON p.user_id = per.user_id AND p.chat AND javeda_push_awake(p.tz)
  LEFT JOIN javeda_players mb ON mb.user_id = per.m_by LEFT JOIN javeda_chat mm ON mm.id = per.m_msg
  LEFT JOIN javeda_players rb ON rb.user_id = per.r_by LEFT JOIN javeda_chat rm ON rm.id = per.r_msg;
  RETURN out;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_push_chat_take() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_push_chat_take() TO service_role;

-- ── Online: a record of its own for every game, and who may play ────────────
-- Every online game (Live, H-O-R-S-E, Pass It On, Love Cards, Snap, Golf, Golf for 3, Golf for 4, Hockey) keeps its
-- own wins, losses and draws: counted from the settled matches, so the ones already played are in it. The Online
-- board (javeda_1v1) stays the total of them all.
CREATE OR REPLACE FUNCTION public.javeda_online_record()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(json_object_agg(t.mode, json_build_object('wins', t.w, 'losses', t.l, 'draws', t.d)), '{}'::json)
  FROM (SELECT m.mode, count(*) FILTER (WHERE m.result = 'win')::INT AS w, count(*) FILTER (WHERE m.result = 'loss')::INT AS l,
               count(*) FILTER (WHERE m.result = 'draw')::INT AS d
        FROM (SELECT mode, result FROM javeda_matches WHERE player = auth.uid() AND status = 'settled'
              UNION ALL
              SELECT mode, result FROM javeda_group_matches WHERE player = auth.uid() AND status = 'settled') m
        GROUP BY m.mode) t;
$$;
REVOKE ALL ON FUNCTION public.javeda_online_record() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_online_record() TO authenticated;

-- An online game is for who has got to its song (Level 16, 20, 21 or 28 is open for them, the way the page opens it:
-- the song before it cleared, a daily challenge's unlock, a Pass, a creator) - or for a friend they invite. An invite
-- is a private room: the one who makes it must have got to the song, and the room is noted here, so a link somebody
-- made up opens nothing. A room is good for a day.
CREATE OR REPLACE FUNCTION public.javeda_reached(p_uid UUID, p_level TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM javeda_levels l WHERE l.id = p_level AND (
           l.requires IS NULL
        OR EXISTS (SELECT 1 FROM javeda_progress g WHERE g.user_id = p_uid AND g.level = l.requires AND g.cleared AND g.best_score >= l.requires_score)
        OR EXISTS (SELECT 1 FROM javeda_unlocks u WHERE u.user_id = p_uid AND u.level = l.id)
        OR javeda_all_open(p_uid)
        OR EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p_uid)));
$$;
REVOKE ALL ON FUNCTION public.javeda_reached(UUID, TEXT) FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS javeda_rooms (
  room       TEXT PRIMARY KEY CHECK (room ~ '^[a-z0-9]{6,16}$'),
  host       UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  level      TEXT NOT NULL CHECK (level IN ('lvl16', 'lvl20', 'lvl21', 'lvl28')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS javeda_rooms_host_idx ON javeda_rooms (host, created_at DESC);
ALTER TABLE javeda_rooms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_rooms FROM anon, authenticated;

-- the host makes a room for a song's online games
CREATE OR REPLACE FUNCTION public.javeda_room_open(p_room TEXT, p_level TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF p_room IS NULL OR p_room !~ '^[a-z0-9]{6,16}$' OR p_level IS NULL OR p_level NOT IN ('lvl16', 'lvl20', 'lvl21', 'lvl28') THEN
    RAISE EXCEPTION 'no such room' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF NOT javeda_reached(uid, p_level) THEN RAISE EXCEPTION 'level locked' USING ERRCODE = '42501'; END IF;
  DELETE FROM javeda_rooms WHERE created_at < now() - INTERVAL '2 days';
  IF (SELECT count(*) FROM javeda_rooms WHERE host = uid AND created_at > now() - INTERVAL '1 day') >= 40 THEN
    RAISE EXCEPTION 'slow down' USING ERRCODE = '53400';
  END IF;
  INSERT INTO javeda_rooms (room, host, level) VALUES (p_room, uid, p_level) ON CONFLICT (room) DO NOTHING;
  RETURN json_build_object('room', p_room, 'level', p_level);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_room_open(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_room_open(TEXT, TEXT) TO authenticated;

-- a friend with the link asks: is this a room somebody who may host made, today?
CREATE OR REPLACE FUNCTION public.javeda_room_check(p_room TEXT)
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((SELECT json_build_object('ok', true, 'level', r.level) FROM javeda_rooms r
                   WHERE r.room = p_room AND r.created_at > now() - INTERVAL '1 day'), json_build_object('ok', false));
$$;
REVOKE ALL ON FUNCTION public.javeda_room_check(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_room_check(TEXT) TO authenticated;

-- ============================================================================
-- JAVEDA challenges: the Monthly (one song's endless, a calendar month, for everyone who has it open) and the Super
-- (an endless or a remix, 2 weeks, 3 a year, invite only by the bar Lazy Jo sets). (Came on 2026-11-14 as
-- push-setup/fn-challenges.sql; javeda_submit_run, javeda_badges and javeda_unlock_met above were changed with it.)
--
-- * Nothing can be played until JAVEDA has 100 downloads and 30 accounts (creators aside), the season events' goal
--   (javeda_merch_on). The first time it's reached, challenges_since is set and they stay on from then.
-- * A Super also waits for 50 accounts (javeda_settings.super_accounts: change the number there). The first time
--   it's reached, super_since is set and Supers stay on from then.
-- * A challenge opens nothing: you play it in that endless or remix, so you need it open (cleared, or the Pass).
--   Every challenge can be reached by playing: no purchase needed.
-- * A challenge's runs are endless runs (javeda_start_run / javeda_submit_run): the same clock and the same score
--   cap. Only runs that start inside its dates count; your best run is your score; on a tie the earlier one wins.
-- * Who may join (the bar): parts with 3 stars (javeda_levels.great, the hub's GREAT table), 3 stars on every part of
--   the challenge's own song, songs fully cleared, played in the last N days, or names Lazy Jo picks. You join the moment you meet it, also while it runs; once
--   you've joined you stay in. The top two of a Monthly are always in the next Super (the first one that starts after
--   that Monthly ends; a Super that closed with nobody on its board doesn't use the invite up).
-- * A Super can offer 3 gifts: each player picks one before their first run (then it's locked); only #1 gets it.
-- * When it ends, the top 3 (creators aside) get their pictures and in-game prizes by themselves:
--   #1 the Champion picture + the Top 3 picture, #2 and #3 the Top 3 picture; and
--   a Monthly: #1 and #2 an invite to the next Super; #3 2 keys, or 2,500 points if they have the Pass;
--   a Super: #1 a Pass if they haven't got one; #2 a Pass, or 5,000 points; #3 2 keys, or 2,500 points.
--   Prize points are spendable points; they don't count on the Points board (points_earned).
--   Real prizes (gift card, merch, store gifts) Lazy Jo sends himself: addresses by DM or email, never in the game.
-- ============================================================================

-- ── 1. Stars, checked by the database ──────────────────────────────────────
-- a part's 3-star score: the hub's GREAT table (the same numbers; tune both together). 2 stars at half of it.
ALTER TABLE javeda_levels ADD COLUMN IF NOT EXISTS great INT;
UPDATE javeda_levels l SET great = g.v FROM (VALUES
  ('lvl1', 2800), ('lvl2', 60000), ('lvl2b', 2800), ('lvl3', 10000), ('lvl3b', 14000), ('lvl3c', 16500), ('lvl4', 85000), ('lvl4b', 140000), ('lvl4c', 115000),
  ('lvl5', 18000), ('lvl5b', 18000), ('lvl5c', 18000), ('lvl6', 35000), ('lvl6b', 54000), ('lvl6c', 18000), ('lvl7', 57000), ('lvl7b', 62000), ('lvl7c', 85000),
  ('lvl8', 76000), ('lvl8b', 30000), ('lvl8c', 21500), ('lvl9', 195000), ('lvl9b', 83000), ('lvl9c', 51000), ('lvl10', 40000), ('lvl10b', 38000), ('lvl11', 69000), ('lvl12', 45000),
  ('lvl13', 20000), ('lvl14', 39000), ('lvl15', 95000), ('lvl16', 125000), ('lvl17', 33000), ('lvl17b', 90000), ('lvl18', 125000), ('lvl18b', 230000), ('lvl19', 40000),
  ('lvl20', 34000), ('lvl21', 42000), ('lvl21b', 40000), ('lvl22', 75000), ('lvl22b', 28000), ('lvl22c', 26000), ('lvl23', 55000), ('lvl23b', 85000),
  ('lvl23c', 31000), ('lvl24', 20000), ('lvl25', 55000), ('lvl25b', 14000), ('lvl25c', 37000), ('lvl25d', 18000), ('lvl26', 45000), ('lvl26b', 18000),
  ('lvl27', 30000), ('lvl27b', 7500), ('lvl28', 38000), ('lvl28b', 55000)
) AS g(id, v) WHERE l.id = g.id AND l.great IS DISTINCT FROM g.v;

-- a player's parts with 3 stars, and their songs with every part cleared
CREATE OR REPLACE FUNCTION public.javeda_three_stars(p_user UUID)
RETURNS INT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT count(*)::INT FROM javeda_progress g JOIN javeda_levels l ON l.id = g.level
      WHERE g.user_id = p_user AND g.cleared AND NOT l.endless AND l.great IS NOT NULL AND g.best_score >= l.great; $$;
CREATE OR REPLACE FUNCTION public.javeda_songs_done(p_user UUID)
RETURNS INT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT count(*)::INT FROM (SELECT l.num FROM javeda_levels l LEFT JOIN javeda_progress g ON g.level = l.id AND g.user_id = p_user
      WHERE NOT l.endless GROUP BY l.num HAVING bool_and(COALESCE(g.cleared, false))) s; $$;
-- 3 stars on every part of a level's song (an endless or a remix belongs to the song with its number)
CREATE OR REPLACE FUNCTION public.javeda_song_three(p_user UUID, p_level TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT count(*) > 0 AND bool_and(COALESCE(g.cleared AND g.best_score >= s.great, false))
      FROM javeda_levels l JOIN javeda_levels s ON s.num = l.num AND NOT s.endless AND s.great IS NOT NULL
      LEFT JOIN javeda_progress g ON g.level = s.id AND g.user_id = p_user
      WHERE l.id = p_level; $$;
REVOKE ALL ON FUNCTION public.javeda_song_three(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_three_stars(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.javeda_songs_done(UUID) FROM PUBLIC, anon, authenticated;

-- ── 2. The winners' pictures (nobody can buy or earn them any other way) ───
INSERT INTO javeda_avatars (id, name, cost, sort, unlock) VALUES
  ('ch-monthly', 'Monthly Champion', 0, 210, 'prize:monthly'),
  ('ch-monthly3', 'Monthly Top 3', 0, 211, 'prize:monthly3'),
  ('ch-super', 'Super Champion', 0, 212, 'prize:super'),
  ('ch-super3', 'Super Top 3', 0, 213, 'prize:super3')   -- since 2026-11-15: #2 Silver, #3 Bronze (fn-podium, at the end of this file)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, cost = EXCLUDED.cost, sort = EXCLUDED.sort, unlock = EXCLUDED.unlock;

-- ── 3. The goal ────────────────────────────────────────────────────────────
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS challenges_since TIMESTAMPTZ;
-- true once JAVEDA has had 100 downloads and 30 accounts (or the season events are on: the same goal); stays true
CREATE OR REPLACE FUNCTION public.javeda_challenges_on()
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE st javeda_settings;
BEGIN
  SELECT * INTO st FROM javeda_settings WHERE id;
  IF st.challenges_since IS NOT NULL THEN RETURN true; END IF;
  IF st.events_on_since IS NOT NULL OR javeda_merch_on() THEN
    UPDATE javeda_settings SET challenges_since = now() WHERE id AND challenges_since IS NULL;
    RETURN true;
  END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenges_on() FROM PUBLIC, anon, authenticated;

ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS super_since TIMESTAMPTZ;
ALTER TABLE javeda_settings ADD COLUMN IF NOT EXISTS super_accounts INT NOT NULL DEFAULT 50;
-- a Super needs more: the goal above and super_accounts accounts (creators aside); once reached it stays true
CREATE OR REPLACE FUNCTION public.javeda_super_on()
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE st javeda_settings;
BEGIN
  SELECT * INTO st FROM javeda_settings WHERE id;
  IF st.super_since IS NOT NULL THEN RETURN true; END IF;
  IF javeda_challenges_on() AND (SELECT count(*) FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id))
       >= COALESCE(st.super_accounts, 50) THEN
    UPDATE javeda_settings SET super_since = now() WHERE id AND super_since IS NULL;
    RETURN true;
  END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_super_on() FROM PUBLIC, anon, authenticated;
-- the goal for one kind of challenge
CREATE OR REPLACE FUNCTION public.javeda_challenge_live(p_kind TEXT)
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$ SELECT CASE WHEN p_kind = 'super' THEN javeda_super_on() ELSE javeda_challenges_on() END; $$;
REVOKE ALL ON FUNCTION public.javeda_challenge_live(TEXT) FROM PUBLIC, anon, authenticated;

-- ── 4. The tables (nobody reads or writes them directly: only through the functions below) ──
CREATE TABLE IF NOT EXISTS javeda_challenges (
  id          BIGSERIAL PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('monthly', 'super')),
  level       TEXT NOT NULL REFERENCES javeda_levels(id),
  title       TEXT CHECK (char_length(title) <= 60),
  shows_at    TIMESTAMPTZ NOT NULL,             -- the card shows (and a Super's gift picks open) from here
  starts_at   TIMESTAMPTZ NOT NULL,
  ends_at     TIMESTAMPTZ NOT NULL,
  min_three   INT NOT NULL DEFAULT 0 CHECK (min_three BETWEEN 0 AND 200),   -- parts with 3 stars
  min_songs   INT NOT NULL DEFAULT 0 CHECK (min_songs BETWEEN 0 AND 28),    -- songs with every part cleared
  min_days    INT CHECK (min_days BETWEEN 1 AND 365),                       -- played in the last N days
  only_picked BOOLEAN NOT NULL DEFAULT false,   -- only the names Lazy Jo picked (javeda_challenge_invites)
  song_stars  BOOLEAN NOT NULL DEFAULT false,   -- 3 stars on every part of its own song
  gifts       JSONB NOT NULL DEFAULT '[]',      -- up to 3: [{ "key", "title", "note", "icon" }]
  prizes      JSONB NOT NULL DEFAULT '{}',      -- { "1": text, "2": text, "3": text }; empty = the game's own wording
  created_by  UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled   BOOLEAN NOT NULL DEFAULT false,
  closed_at   TIMESTAMPTZ,
  CHECK (shows_at <= starts_at AND starts_at < ends_at)
);
CREATE TABLE IF NOT EXISTS javeda_challenge_invites (
  challenge BIGINT NOT NULL REFERENCES javeda_challenges(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  PRIMARY KEY (challenge, user_id)
);
CREATE TABLE IF NOT EXISTS javeda_challenge_entries (
  challenge  BIGINT NOT NULL REFERENCES javeda_challenges(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  gift       TEXT,                              -- the gift they picked (a Super)
  best_score INT NOT NULL DEFAULT 0,
  runs       INT NOT NULL DEFAULT 0,
  best_at    TIMESTAMPTZ,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (challenge, user_id)
);
CREATE INDEX IF NOT EXISTS javeda_challenge_entries_top ON javeda_challenge_entries (challenge, best_score DESC, best_at);
-- every counted run, so Lazy Jo can check a winner before sending a real prize
CREATE TABLE IF NOT EXISTS javeda_challenge_runs (
  id        BIGSERIAL PRIMARY KEY,
  challenge BIGINT NOT NULL REFERENCES javeda_challenges(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES javeda_players(user_id) ON DELETE CASCADE,
  score     INT NOT NULL,
  secs      INT NOT NULL,
  at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS javeda_challenge_runs_who ON javeda_challenge_runs (challenge, user_id, at DESC);
CREATE TABLE IF NOT EXISTS javeda_challenge_winners (
  challenge BIGINT NOT NULL REFERENCES javeda_challenges(id) ON DELETE CASCADE,
  place     INT NOT NULL CHECK (place BETWEEN 1 AND 3),
  user_id   UUID REFERENCES javeda_players(user_id) ON DELETE SET NULL,   -- a deleted account: the place stays, no name
  score     INT NOT NULL,
  gift      TEXT,
  prize     TEXT,                               -- what the game gave by itself: 'pass', 'points', 'keys', 'invite' (a Super), joined by +
  sent_at   TIMESTAMPTZ,                        -- Lazy Jo ticks it once the real prize is sent
  PRIMARY KEY (challenge, place)
);
ALTER TABLE javeda_challenges        ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_challenge_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_challenge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_challenge_runs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE javeda_challenge_winners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_challenges, javeda_challenge_invites, javeda_challenge_entries, javeda_challenge_runs, javeda_challenge_winners FROM anon, authenticated;

-- ── 5. Who's in ────────────────────────────────────────────────────────────
-- a Monthly's top two are invited to the next Super: the first one (not cancelled, not this one) that starts at or
-- after that Monthly's end. A Super that closed with nobody on its board doesn't use the invite up.
CREATE OR REPLACE FUNCTION public.javeda_challenge_ticket_at(p_user UUID, p_starts TIMESTAMPTZ, p_self BIGINT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p_starts IS NOT NULL AND EXISTS (
    SELECT 1 FROM javeda_challenge_winners w JOIN javeda_challenges m ON m.id = w.challenge AND m.kind = 'monthly'
    WHERE w.user_id = p_user AND w.place <= 2 AND m.ends_at <= p_starts
      AND NOT EXISTS (SELECT 1 FROM javeda_challenges s WHERE s.kind = 'super' AND NOT s.cancelled AND s.id IS DISTINCT FROM p_self
                        AND s.starts_at >= m.ends_at AND s.starts_at < p_starts
                        AND (s.closed_at IS NULL OR EXISTS (SELECT 1 FROM javeda_challenge_winners x WHERE x.challenge = s.id))));
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_ticket_at(UUID, TIMESTAMPTZ, BIGINT) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.javeda_challenge_ticket(p_challenge BIGINT, p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM javeda_challenges c WHERE c.id = p_challenge AND c.kind = 'super' AND javeda_challenge_ticket_at(p_user, c.starts_at, c.id)); $$;
REVOKE ALL ON FUNCTION public.javeda_challenge_ticket(BIGINT, UUID) FROM PUBLIC, anon, authenticated;
-- NOTE: supabase-lazyjo-supporters.sql redefines javeda_challenge_in to also let Universe supporters into every
-- Super. If you re-run this file, run supabase-lazyjo-supporters.sql again afterwards.
-- in a challenge: a creator (to test it; never on its board), a picked name, someone who joined already, a Monthly's
-- top two (the next Super), or anyone who meets its bar (not when it's for picked names only)
CREATE OR REPLACE FUNCTION public.javeda_challenge_in(p_challenge BIGINT, p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = p_user)
      OR EXISTS (SELECT 1 FROM javeda_challenge_invites WHERE challenge = p_challenge AND user_id = p_user)
      OR EXISTS (SELECT 1 FROM javeda_challenge_entries WHERE challenge = p_challenge AND user_id = p_user AND (runs > 0 OR gift IS NOT NULL))
      OR javeda_challenge_ticket(p_challenge, p_user)
      OR EXISTS (SELECT 1 FROM javeda_challenges c JOIN javeda_players p ON p.user_id = p_user
                 WHERE c.id = p_challenge AND NOT c.only_picked
                   AND (c.min_three = 0 OR javeda_three_stars(p_user) >= c.min_three)
                   AND (c.min_songs = 0 OR javeda_songs_done(p_user) >= c.min_songs)
                   AND (c.min_days IS NULL OR p.last_run_at > now() - make_interval(days => c.min_days))
                   AND (NOT c.song_stars OR javeda_song_three(p_user, c.level)));
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_in(BIGINT, UUID) FROM PUBLIC, anon, authenticated;

-- ── 6. A run (from javeda_submit_run, after an endless run is scored) ──────
-- counts for an open challenge on that level if the run started inside its dates and ended before it closed (+10 min
-- for a run on the bell), the player is in, and (a Super with gifts) has picked one
CREATE OR REPLACE FUNCTION public.javeda_challenge_run(p_user UUID, p_level TEXT, p_score INT, p_started TIMESTAMPTZ)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE c javeda_challenges; e javeda_challenge_entries; was INT; out JSON := NULL;
BEGIN
  IF p_started IS NULL OR NOT EXISTS (SELECT 1 FROM javeda_challenges WHERE level = p_level AND NOT cancelled AND closed_at IS NULL
                                        AND now() >= starts_at AND now() < ends_at + INTERVAL '10 minutes') THEN RETURN NULL; END IF;
  IF NOT javeda_challenges_on() THEN RETURN NULL; END IF;
  FOR c IN SELECT * FROM javeda_challenges WHERE level = p_level AND NOT cancelled AND closed_at IS NULL
             AND p_started >= starts_at AND p_started < ends_at AND now() < ends_at + INTERVAL '10 minutes' ORDER BY id LOOP
    CONTINUE WHEN c.kind = 'super' AND NOT javeda_super_on();   -- a Super waits for its own goal
    CONTINUE WHEN NOT javeda_challenge_in(c.id, p_user);
    SELECT * INTO e FROM javeda_challenge_entries WHERE challenge = c.id AND user_id = p_user FOR UPDATE;
    IF c.kind = 'super' AND jsonb_array_length(c.gifts) > 0 AND e.gift IS NULL THEN
      out := json_build_object('id', c.id, 'kind', c.kind, 'need_gift', true);
      CONTINUE;
    END IF;
    was := COALESCE(e.best_score, 0);
    INSERT INTO javeda_challenge_entries AS x (challenge, user_id, best_score, runs, best_at)
    VALUES (c.id, p_user, GREATEST(0, p_score), 1, CASE WHEN p_score > 0 THEN now() END)
    ON CONFLICT (challenge, user_id) DO UPDATE SET runs = x.runs + 1,
      best_at = CASE WHEN EXCLUDED.best_score > x.best_score THEN now() ELSE x.best_at END,
      best_score = GREATEST(x.best_score, EXCLUDED.best_score)
    RETURNING * INTO e;
    INSERT INTO javeda_challenge_runs (challenge, user_id, score, secs)
    VALUES (c.id, p_user, GREATEST(0, p_score), GREATEST(0, LEAST(2000000000, EXTRACT(EPOCH FROM now() - p_started)))::INT);
    out := json_build_object('id', c.id, 'kind', c.kind, 'score', GREATEST(0, p_score), 'best', e.best_score, 'runs', e.runs,
      'new_best', p_score > was,
      'rank', CASE WHEN e.best_score > 0 AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = p_user) THEN
        (SELECT count(*) + 1 FROM javeda_challenge_entries o WHERE o.challenge = c.id AND o.best_score > 0
           AND NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = o.user_id)
           AND (o.best_score > e.best_score OR (o.best_score = e.best_score AND o.best_at < e.best_at))) END);
  END LOOP;
  RETURN out;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_run(UUID, TEXT, INT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;

-- ── 7. When one ends ───────────────────────────────────────────────────────
-- the top 3 (creators aside; the best score, the earlier one on a tie), their pictures and in-game prizes. Twice is
-- the same as once. A challenge that ended while its goal wasn't reached yet closes with no winners.
CREATE OR REPLACE FUNCTION public.javeda_challenge_finish(p_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE c javeda_challenges; r RECORD; pr TEXT; has_pass BOOLEAN; pts INT;
BEGIN
  SELECT * INTO c FROM javeda_challenges WHERE id = p_id FOR UPDATE;
  IF c.id IS NULL OR c.closed_at IS NOT NULL OR c.cancelled OR now() < c.ends_at + INTERVAL '10 minutes' THEN RETURN; END IF;
  IF javeda_challenge_live(c.kind) THEN
    FOR r IN SELECT e.user_id, e.best_score, e.gift, row_number() OVER (ORDER BY e.best_score DESC, e.best_at, e.joined_at)::INT AS place
             FROM javeda_challenge_entries e JOIN javeda_players p ON p.user_id = e.user_id
             WHERE e.challenge = p_id AND e.best_score > 0 AND NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = e.user_id)
             ORDER BY 4 LIMIT 3 LOOP
      has_pass := EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = r.user_id);
      pr := NULL; pts := 0;
      IF c.kind = 'monthly' AND r.place <= 2 THEN
        pr := 'invite';                             -- a Monthly's #1 and #2: in the next Super (javeda_challenge_ticket)
      ELSIF c.kind = 'super' AND r.place <= 2 AND NOT has_pass THEN
        PERFORM javeda_grant_pass(r.user_id, 'gift', c.kind || ' challenge ' || c.id); pr := 'pass';
      ELSIF r.place = 3 AND NOT has_pass THEN
        UPDATE javeda_players SET level_keys = level_keys + 2, updated_at = now() WHERE user_id = r.user_id; pr := 'keys';
      ELSIF r.place >= 2 THEN
        pts := CASE WHEN r.place = 2 THEN 5000 ELSE 2500 END; pr := 'points';
      END IF;
      IF pts > 0 THEN
        -- spendable, not on the Points board: the trigger counts any rise in points_earned, so take it back off
        UPDATE javeda_players SET points = points + pts, updated_at = now() WHERE user_id = r.user_id;
        UPDATE javeda_players SET points_earned = points_earned - pts WHERE user_id = r.user_id;
      END IF;
      INSERT INTO javeda_owned (user_id, avatar) VALUES (r.user_id, 'ch-' || c.kind || '3') ON CONFLICT DO NOTHING;
      IF r.place = 1 THEN INSERT INTO javeda_owned (user_id, avatar) VALUES (r.user_id, 'ch-' || c.kind) ON CONFLICT DO NOTHING; END IF;
      INSERT INTO javeda_challenge_winners (challenge, place, user_id, score, gift, prize)
      VALUES (p_id, r.place, r.user_id, r.best_score, r.gift, pr) ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
  UPDATE javeda_challenges SET closed_at = now() WHERE id = p_id;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_finish(BIGINT) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.javeda_challenge_close_due()
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE i BIGINT; n INT := 0;
BEGIN
  FOR i IN SELECT id FROM javeda_challenges WHERE closed_at IS NULL AND NOT cancelled AND ends_at + INTERVAL '10 minutes' <= now() ORDER BY id LOOP
    PERFORM javeda_challenge_finish(i); n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_close_due() FROM PUBLIC, anon, authenticated;

-- ── 8. For the page ────────────────────────────────────────────────────────
-- one challenge as the page shows it: its dates, bar, gifts and prizes, its board (creators aside), the winners once
-- it's closed, and (signed in) where you stand
CREATE OR REPLACE FUNCTION public.javeda_challenge_json(p_id BIGINT, p_user UUID, p_top INT)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE c javeda_challenges; e javeda_challenge_entries; me JSON := NULL; cr BOOLEAN;
BEGIN
  SELECT * INTO c FROM javeda_challenges WHERE id = p_id;
  IF c.id IS NULL THEN RETURN NULL; END IF;
  IF p_user IS NOT NULL AND EXISTS (SELECT 1 FROM javeda_players WHERE user_id = p_user) THEN
    SELECT * INTO e FROM javeda_challenge_entries WHERE challenge = p_id AND user_id = p_user;
    cr := EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = p_user);
    me := json_build_object('in', javeda_challenge_in(p_id, p_user), 'creator', cr,
      'invited', EXISTS (SELECT 1 FROM javeda_challenge_invites WHERE challenge = p_id AND user_id = p_user),
      'ticket', javeda_challenge_ticket(p_id, p_user),
      'three', javeda_three_stars(p_user), 'songs', javeda_songs_done(p_user), 'open', javeda_reached(p_user, c.level),
      'played_days', (SELECT CASE WHEN last_run_at IS NULL THEN NULL ELSE floor(EXTRACT(EPOCH FROM now() - last_run_at) / 86400)::INT END FROM javeda_players WHERE user_id = p_user),
      'song_three', javeda_song_three(p_user, c.level),
      'gift', e.gift, 'best', COALESCE(e.best_score, 0), 'runs', COALESCE(e.runs, 0),
      'rank', CASE WHEN COALESCE(e.best_score, 0) > 0 AND NOT cr THEN
        (SELECT count(*) + 1 FROM javeda_challenge_entries o WHERE o.challenge = p_id AND o.best_score > 0
           AND NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = o.user_id)
           AND (o.best_score > e.best_score OR (o.best_score = e.best_score AND o.best_at < e.best_at))) END);
  END IF;
  RETURN json_build_object('id', c.id, 'kind', c.kind, 'level', c.level, 'title', c.title,
    'shows_at', c.shows_at, 'starts_at', c.starts_at, 'ends_at', c.ends_at,
    'state', CASE WHEN c.closed_at IS NOT NULL THEN 'over' WHEN now() < c.starts_at THEN 'soon' WHEN now() < c.ends_at THEN 'open' ELSE 'ending' END,
    'bar', json_build_object('three', c.min_three, 'songs', c.min_songs, 'days', c.min_days, 'picked', c.only_picked, 'song', c.song_stars),
    'gifts', c.gifts, 'prizes', c.prizes,
    'players', (SELECT count(*) FROM javeda_challenge_entries o WHERE o.challenge = p_id AND o.runs > 0
                  AND NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = o.user_id)),
    'top', (SELECT COALESCE(json_agg(json_build_object('username', t.username, 'avatar', t.avatar, 'best', t.best_score, 'album', t.album) ORDER BY t.best_score DESC, t.best_at), '[]')
            FROM (SELECT p.username, p.avatar, o.best_score, o.best_at, p.album_completed_at IS NOT NULL AS album
                  FROM javeda_challenge_entries o JOIN javeda_players p ON p.user_id = o.user_id
                  WHERE o.challenge = p_id AND o.best_score > 0 AND NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = o.user_id)
                  ORDER BY o.best_score DESC, o.best_at LIMIT GREATEST(1, LEAST(COALESCE(p_top, 10), 50))) t),
    'winners', (SELECT COALESCE(json_agg(json_build_object('place', w.place, 'username', p.username, 'avatar', p.avatar, 'score', w.score) ORDER BY w.place), '[]')
                FROM javeda_challenge_winners w LEFT JOIN javeda_players p ON p.user_id = w.user_id WHERE w.challenge = p_id),
    'me', me);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_json(BIGINT, UUID, INT) FROM PUBLIC, anon, authenticated;

-- what's on, for anyone: the goal (and how far), and every challenge that shows now or ended in the last 14 days.
-- It also closes the ones that are over (their winners get their prizes then).
CREATE OR REPLACE FUNCTION public.javeda_challenges_now()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE live BOOLEAN := javeda_challenges_on(); uid UUID := auth.uid();
BEGIN
  PERFORM javeda_challenge_close_due();
  RETURN json_build_object('on', live,
    'downloads', (SELECT count(*) FROM javeda_app_devices), 'need_downloads', 100,
    'accounts', (SELECT count(*) FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id)), 'need_accounts', 30,
    'super_on', javeda_super_on(), 'super_need_accounts', (SELECT COALESCE(super_accounts, 50) FROM javeda_settings WHERE id),
    'list', (SELECT COALESCE(json_agg(javeda_challenge_json(c.id, uid, 10) ORDER BY c.starts_at), '[]') FROM javeda_challenges c
             WHERE NOT c.cancelled AND c.shows_at <= now() AND c.ends_at > now() - INTERVAL '14 days'));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenges_now() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_challenges_now() TO anon, authenticated;

-- one challenge's whole board (up to 50), for its board sheet
CREATE OR REPLACE FUNCTION public.javeda_challenge_board(p_id BIGINT)
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT javeda_challenge_json(c.id, auth.uid(), 50) FROM javeda_challenges c WHERE c.id = p_id AND NOT c.cancelled AND c.shows_at <= now(); $$;
REVOKE ALL ON FUNCTION public.javeda_challenge_board(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_board(BIGINT) TO anon, authenticated;

-- a Super's gift: picked before the first run, then locked
CREATE OR REPLACE FUNCTION public.javeda_challenge_pick(p_id BIGINT, p_gift TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); c javeda_challenges; e javeda_challenge_entries;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  SELECT * INTO c FROM javeda_challenges WHERE id = p_id AND NOT cancelled AND closed_at IS NULL AND shows_at <= now() AND now() < ends_at;
  IF c.id IS NULL THEN RAISE EXCEPTION 'no such challenge' USING ERRCODE = 'P0002'; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(c.gifts) g WHERE g ->> 'key' = p_gift) THEN RAISE EXCEPTION 'no such gift' USING ERRCODE = '22023'; END IF;
  IF NOT javeda_challenge_in(p_id, uid) THEN RAISE EXCEPTION 'not invited' USING ERRCODE = '42501'; END IF;
  SELECT * INTO e FROM javeda_challenge_entries WHERE challenge = p_id AND user_id = uid FOR UPDATE;
  IF e.gift IS NOT NULL AND e.gift <> p_gift THEN RAISE EXCEPTION 'your gift is locked' USING ERRCODE = '42501'; END IF;
  INSERT INTO javeda_challenge_entries AS x (challenge, user_id, gift) VALUES (p_id, uid, p_gift)
  ON CONFLICT (challenge, user_id) DO UPDATE SET gift = EXCLUDED.gift WHERE x.gift IS NULL;
  RETURN javeda_challenge_json(p_id, uid, 10);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_pick(BIGINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_pick(BIGINT, TEXT) TO authenticated;

-- the halls of fame: every Monthly and Super champion (a deleted account shows without a name)
CREATE OR REPLACE FUNCTION public.javeda_champions()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(json_agg(json_build_object('kind', c.kind, 'level', c.level, 'title', c.title, 'starts_at', c.starts_at, 'ends_at', c.ends_at,
           'place', w.place, 'username', p.username, 'avatar', p.avatar, 'score', w.score) ORDER BY c.ends_at DESC, w.place), '[]')
  FROM javeda_challenge_winners w JOIN javeda_challenges c ON c.id = w.challenge LEFT JOIN javeda_players p ON p.user_id = w.user_id;
$$;
REVOKE ALL ON FUNCTION public.javeda_champions() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_champions() TO anon, authenticated;

-- ── 9. The creator's panel ─────────────────────────────────────────────────
-- the names Lazy Jo typed, as players (unknown names come back in 'unknown')
CREATE OR REPLACE FUNCTION public.javeda_challenge_names(p_names JSONB)
RETURNS TABLE (user_id UUID, username TEXT, known BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.user_id, COALESCE(p.username, n.v), p.user_id IS NOT NULL
  FROM (SELECT DISTINCT btrim(x) AS v FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p_names) = 'array' THEN p_names ELSE '[]' END) x
        WHERE btrim(x) <> '' LIMIT 200) n
  LEFT JOIN javeda_players p ON lower(p.username) = lower(n.v);
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_names(JSONB) FROM PUBLIC, anon, authenticated;

-- who would be in with this bar, right now (creators aside): the count and the names
CREATE OR REPLACE FUNCTION public.javeda_challenge_match(p JSONB)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE three INT := GREATEST(0, COALESCE((p ->> 'min_three')::INT, 0)); songs INT := GREATEST(0, COALESCE((p ->> 'min_songs')::INT, 0));
        days INT := NULLIF(COALESCE((p ->> 'min_days')::INT, 0), 0); picked_only BOOLEAN := COALESCE((p ->> 'only_picked')::BOOLEAN, false);
        ss BOOLEAN := COALESCE((p ->> 'song_stars')::BOOLEAN, false);
        lvl TEXT := p ->> 'level'; kd TEXT := p ->> 'kind'; st TIMESTAMPTZ := NULLIF(p ->> 'starts_at', '')::TIMESTAMPTZ; me_id BIGINT := NULLIF(p ->> 'id', '')::BIGINT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  RETURN (SELECT json_build_object('count', count(*), 'open', count(*) FILTER (WHERE m.open),
            'names', COALESCE(json_agg(json_build_object('username', m.username, 'open', m.open, 'picked', m.picked, 'ticket', m.ticket) ORDER BY m.picked DESC, m.ticket DESC, lower(m.username)), '[]'),
            'unknown', (SELECT COALESCE(json_agg(n.username), '[]') FROM javeda_challenge_names(p -> 'names') n WHERE NOT n.known))
    FROM (SELECT pl.username, lvl IS NULL OR javeda_reached(pl.user_id, lvl) AS open,
                 pl.user_id IN (SELECT n.user_id FROM javeda_challenge_names(p -> 'names') n WHERE n.known) AS picked,
                 kd IS NOT DISTINCT FROM 'super' AND javeda_challenge_ticket_at(pl.user_id, st, me_id) AS ticket
          FROM javeda_players pl
          WHERE NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = pl.user_id)
            AND (pl.user_id IN (SELECT n.user_id FROM javeda_challenge_names(p -> 'names') n WHERE n.known)
                 OR (kd IS NOT DISTINCT FROM 'super' AND javeda_challenge_ticket_at(pl.user_id, st, me_id))
                 OR (NOT picked_only AND (three = 0 OR javeda_three_stars(pl.user_id) >= three) AND (songs = 0 OR javeda_songs_done(pl.user_id) >= songs)
                     AND (days IS NULL OR pl.last_run_at > now() - make_interval(days => days)) AND (NOT ss OR javeda_song_three(pl.user_id, lvl))))) m);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_match(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_match(JSONB) TO authenticated;

-- make or change a challenge: { id?, kind, level, title, shows_at, starts_at, ends_at, min_three, min_songs, min_days,
-- only_picked, names: [...], gifts: [...], prizes: {...} }. Once it has started, only the title, prizes, the end date
-- (later only) and the names can change.
CREATE OR REPLACE FUNCTION public.javeda_challenge_save(p JSONB)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE c javeda_challenges; old javeda_challenges; k TEXT := p ->> 'kind'; lvl TEXT := p ->> 'level'; lv javeda_levels;
        s1 TIMESTAMPTZ := (p ->> 'shows_at')::TIMESTAMPTZ; s2 TIMESTAMPTZ := (p ->> 'starts_at')::TIMESTAMPTZ; s3 TIMESTAMPTZ := (p ->> 'ends_at')::TIMESTAMPTZ;
        g JSONB := COALESCE(p -> 'gifts', '[]'); pz JSONB := COALESCE(p -> 'prizes', '{}'); gi JSONB; gk TEXT[] := '{}';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  IF (p ->> 'id') IS NOT NULL THEN
    SELECT * INTO old FROM javeda_challenges WHERE id = (p ->> 'id')::BIGINT FOR UPDATE;
    IF old.id IS NULL OR old.cancelled OR old.closed_at IS NOT NULL THEN RAISE EXCEPTION 'that challenge can''t be changed' USING ERRCODE = '42501'; END IF;
    IF now() >= old.starts_at THEN      -- running: the rules stay as they started
      k := old.kind; lvl := old.level; s1 := old.shows_at; s2 := old.starts_at; s3 := GREATEST(old.ends_at, COALESCE(s3, old.ends_at)); g := old.gifts;
      p := p || jsonb_build_object('min_three', old.min_three, 'min_songs', old.min_songs, 'min_days', old.min_days, 'only_picked', old.only_picked, 'song_stars', old.song_stars);
    END IF;
  END IF;
  IF k IS NULL OR k NOT IN ('monthly', 'super') THEN RAISE EXCEPTION 'monthly or super' USING ERRCODE = '22023'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = lvl;
  IF lv.id IS NULL OR NOT lv.endless OR lv.id IN ('hyperdrive', 'marathon') THEN RAISE EXCEPTION 'pick an endless or a remix' USING ERRCODE = '22023'; END IF;
  IF s1 IS NULL OR s2 IS NULL OR s3 IS NULL OR s1 > s2 OR s2 >= s3 THEN RAISE EXCEPTION 'check the dates' USING ERRCODE = '22023'; END IF;
  IF s3 - s2 > INTERVAL '62 days' THEN RAISE EXCEPTION 'two months at most' USING ERRCODE = '22023'; END IF;
  IF (p ->> 'id') IS NULL AND s3 <= now() THEN RAISE EXCEPTION 'that end date has passed' USING ERRCODE = '22023'; END IF;
  IF EXISTS (SELECT 1 FROM javeda_challenges o WHERE o.kind = k AND NOT o.cancelled AND o.id IS DISTINCT FROM old.id
             AND o.starts_at < s3 AND s2 < o.ends_at) THEN RAISE EXCEPTION 'another % challenge runs then', k USING ERRCODE = '23505'; END IF;
  IF jsonb_typeof(g) <> 'array' OR jsonb_array_length(g) > 3 THEN RAISE EXCEPTION 'three gifts at most' USING ERRCODE = '22023'; END IF;
  -- each gift: a key (a-z, 0-9), a title, a short note and an icon; the keys differ
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'key', COALESCE(NULLIF(left(lower(regexp_replace(COALESCE(NULLIF(t.x ->> 'key', ''), t.x ->> 'title', ''), '[^a-zA-Z0-9]', '', 'g')), 24), ''), 'g' || t.o),
           'title', left(btrim(COALESCE(t.x ->> 'title', '')), 40), 'note', left(btrim(COALESCE(t.x ->> 'note', '')), 140),
           'icon', CASE WHEN t.x ->> 'icon' IN ('gaming', 'scent', 'music', 'gift', 'shirt', 'star') THEN t.x ->> 'icon' ELSE 'gift' END) ORDER BY t.o), '[]')
  INTO gi FROM jsonb_array_elements(g) WITH ORDINALITY AS t(x, o) WHERE btrim(COALESCE(t.x ->> 'title', '')) <> '';
  SELECT array_agg(y ->> 'key') INTO gk FROM jsonb_array_elements(gi) y;
  IF EXISTS (SELECT 1 FROM unnest(gk) z WHERE z = '') OR (SELECT count(DISTINCT z) FROM unnest(gk) z) <> COALESCE(array_length(gk, 1), 0) THEN
    RAISE EXCEPTION 'give each gift its own name' USING ERRCODE = '22023';
  END IF;
  -- once it has started, or someone has picked a gift, the gifts stay as they are
  IF old.id IS NOT NULL AND (now() >= old.starts_at OR EXISTS (SELECT 1 FROM javeda_challenge_entries WHERE challenge = old.id AND gift IS NOT NULL)) THEN gi := old.gifts; END IF;
  pz := jsonb_strip_nulls(jsonb_build_object('1', NULLIF(left(btrim(COALESCE(pz ->> '1', '')), 200), ''), '2', NULLIF(left(btrim(COALESCE(pz ->> '2', '')), 200), ''),
                                             '3', NULLIF(left(btrim(COALESCE(pz ->> '3', '')), 200), '')));
  IF old.id IS NULL THEN
    INSERT INTO javeda_challenges (kind, level, title, shows_at, starts_at, ends_at, min_three, min_songs, min_days, only_picked, song_stars, gifts, prizes, created_by)
    VALUES (k, lvl, NULLIF(left(btrim(COALESCE(p ->> 'title', '')), 60), ''), s1, s2, s3,
            LEAST(200, GREATEST(0, COALESCE((p ->> 'min_three')::INT, 0))), LEAST(28, GREATEST(0, COALESCE((p ->> 'min_songs')::INT, 0))),
            NULLIF(LEAST(365, GREATEST(0, COALESCE((p ->> 'min_days')::INT, 0))), 0), COALESCE((p ->> 'only_picked')::BOOLEAN, false), COALESCE((p ->> 'song_stars')::BOOLEAN, false), gi, pz, auth.uid())
    RETURNING * INTO c;
  ELSE
    UPDATE javeda_challenges SET kind = k, level = lvl, title = NULLIF(left(btrim(COALESCE(p ->> 'title', '')), 60), ''), shows_at = s1, starts_at = s2, ends_at = s3,
      min_three = LEAST(200, GREATEST(0, COALESCE((p ->> 'min_three')::INT, 0))), min_songs = LEAST(28, GREATEST(0, COALESCE((p ->> 'min_songs')::INT, 0))),
      min_days = NULLIF(LEAST(365, GREATEST(0, COALESCE((p ->> 'min_days')::INT, 0))), 0), only_picked = COALESCE((p ->> 'only_picked')::BOOLEAN, false),
      song_stars = COALESCE((p ->> 'song_stars')::BOOLEAN, false), gifts = gi, prizes = pz
    WHERE id = old.id RETURNING * INTO c;
  END IF;
  -- the picked names: as typed now (a name can be added while it runs; one already in stays in once they've played)
  DELETE FROM javeda_challenge_invites WHERE challenge = c.id;
  INSERT INTO javeda_challenge_invites (challenge, user_id)
  SELECT c.id, n.user_id FROM javeda_challenge_names(p -> 'names') n WHERE n.known ON CONFLICT DO NOTHING;
  RETURN json_build_object('id', c.id, 'unknown', (SELECT COALESCE(json_agg(n.username), '[]') FROM javeda_challenge_names(p -> 'names') n WHERE NOT n.known));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_save(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_save(JSONB) TO authenticated;

-- every challenge for the panel (newest first): its settings, names, entries with their gift picks, the winners and
-- what still has to be sent. A Monthly #1 who already won one in the 90 days before gets 'recent' (the gift card goes
-- to the next one down; they keep the title and the board).
CREATE OR REPLACE FUNCTION public.javeda_challenge_admin()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  PERFORM javeda_challenge_close_due();
  RETURN (SELECT COALESCE(json_agg(json_build_object(
      'id', c.id, 'kind', c.kind, 'level', c.level, 'title', c.title, 'shows_at', c.shows_at, 'starts_at', c.starts_at, 'ends_at', c.ends_at,
      'min_three', c.min_three, 'min_songs', c.min_songs, 'min_days', c.min_days, 'only_picked', c.only_picked, 'song_stars', c.song_stars, 'gifts', c.gifts, 'prizes', c.prizes,
      'cancelled', c.cancelled, 'closed_at', c.closed_at,
      'state', CASE WHEN c.cancelled THEN 'cancelled' WHEN c.closed_at IS NOT NULL THEN 'over' WHEN now() < c.shows_at THEN 'hidden'
                    WHEN now() < c.starts_at THEN 'soon' WHEN now() < c.ends_at THEN 'open' ELSE 'ending' END,
      'names', (SELECT COALESCE(json_agg(p.username ORDER BY lower(p.username)), '[]') FROM javeda_challenge_invites i JOIN javeda_players p ON p.user_id = i.user_id WHERE i.challenge = c.id),
      'tickets', (SELECT COALESCE(json_agg(p.username ORDER BY lower(p.username)), '[]') FROM javeda_players p
                  WHERE c.kind = 'super' AND javeda_challenge_ticket_at(p.user_id, c.starts_at, c.id)),
      'entries', (SELECT COALESCE(json_agg(json_build_object('username', p.username, 'gift', e.gift, 'best', e.best_score, 'runs', e.runs,
                    'creator', EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = e.user_id)) ORDER BY e.best_score DESC, e.best_at NULLS LAST), '[]')
                  FROM javeda_challenge_entries e JOIN javeda_players p ON p.user_id = e.user_id WHERE e.challenge = c.id),
      'winners', (SELECT COALESCE(json_agg(json_build_object('place', w.place, 'username', p.username, 'score', w.score, 'gift', w.gift,
                    'prize', w.prize, 'sent', w.sent_at IS NOT NULL, 'gone', w.user_id IS NULL,
                    'recent', c.kind = 'monthly' AND w.place = 1 AND EXISTS (SELECT 1 FROM javeda_challenge_winners w2 JOIN javeda_challenges c2 ON c2.id = w2.challenge
                       WHERE w2.user_id = w.user_id AND w2.place = 1 AND c2.kind = 'monthly' AND c2.id <> c.id AND c2.ends_at < c.ends_at AND c2.ends_at > c.ends_at - INTERVAL '90 days')
                  ) ORDER BY w.place), '[]') FROM javeda_challenge_winners w LEFT JOIN javeda_players p ON p.user_id = w.user_id WHERE w.challenge = c.id)
    ) ORDER BY c.starts_at DESC), '[]') FROM javeda_challenges c WHERE c.created_at > now() - INTERVAL '2 years');
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_admin() TO authenticated;

-- one player's counted runs in a challenge (check a winner before sending a real prize)
CREATE OR REPLACE FUNCTION public.javeda_challenge_runs_of(p_id BIGINT, p_username TEXT)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  RETURN (SELECT COALESCE(json_agg(json_build_object('score', r.score, 'secs', r.secs, 'at', r.at) ORDER BY r.at DESC), '[]')
          FROM javeda_challenge_runs r JOIN javeda_players p ON p.user_id = r.user_id
          WHERE r.challenge = p_id AND lower(p.username) = lower(btrim(p_username)));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_runs_of(BIGINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_runs_of(BIGINT, TEXT) TO authenticated;

-- call one off (before it ends; its board and runs are kept, nobody wins)
CREATE OR REPLACE FUNCTION public.javeda_challenge_cancel(p_id BIGINT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  UPDATE javeda_challenges SET cancelled = true WHERE id = p_id AND closed_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'it''s closed already' USING ERRCODE = '42501'; END IF;
  RETURN json_build_object('id', p_id, 'cancelled', true);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_cancel(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_cancel(BIGINT) TO authenticated;

-- tick a winner's real prize as sent (or untick it)
CREATE OR REPLACE FUNCTION public.javeda_challenge_sent(p_id BIGINT, p_place INT, p_sent BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'creators only' USING ERRCODE = '42501'; END IF;
  UPDATE javeda_challenge_winners SET sent_at = CASE WHEN p_sent THEN COALESCE(sent_at, now()) END WHERE challenge = p_id AND place = p_place;
  RETURN json_build_object('id', p_id, 'place', p_place, 'sent', p_sent);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_sent(BIGINT, INT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_challenge_sent(BIGINT, INT, BOOLEAN) TO authenticated;

-- ============================================================================
-- JAVEDA song of the week (Jo, 2026-11-14). It replaces the weekly tournament.
-- * One song a week, Monday 00:00 to Monday 00:00 (Brussels), the same pick the tournament had (javeda_weekly_level:
--   the songs in a fixed shuffled order). Double points all week on every part of it, its endless and its remix.
--   No board, no prize. For everyone, from now on (no downloads goal: it's in-game points only).
-- * On a double points weekend that song stays double (it doesn't become 4x).
-- * The weekly tournament is retired: javeda_weekly_on() is always false, so it can't be played, closed or announced
--   (Lightning Bot skips it when javeda_weekly says on = false). It never opened, so nobody won a week; its tables stay.
-- Run it once in the Supabase SQL Editor; twice changes nothing. Nothing that is there today changes: no score, no
-- point, no Pass, no picture.
-- ============================================================================

-- ── 1. The weekly tournament: retired ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.javeda_weekly_on()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT false; $$;
REVOKE ALL ON FUNCTION public.javeda_weekly_on() FROM PUBLIC, anon, authenticated;

-- ── 2. The song of the week ────────────────────────────────────────────────
-- its number (a song is all the levels with that number), at a given moment
CREATE OR REPLACE FUNCTION public.javeda_song_week_num(p_at TIMESTAMPTZ)
RETURNS INT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT num FROM javeda_levels WHERE id = javeda_weekly_level(javeda_week_of(p_at)); $$;
REVOKE ALL ON FUNCTION public.javeda_song_week_num(TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;

-- for the hub: this week's song (its Part 1) and when the week ends
CREATE OR REPLACE FUNCTION public.javeda_song_week()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT json_build_object('week', w, 'level', javeda_weekly_level(w), 'ends_at', (w + 7)::TIMESTAMP AT TIME ZONE 'Europe/Brussels')
      FROM (SELECT javeda_week_of(now()) AS w) x; $$;
REVOKE ALL ON FUNCTION public.javeda_song_week() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_song_week() TO anon, authenticated;

-- ── 3. A run: double points on the song of the week ────────────────────────
-- (the same as fn-challenges.sql's, plus the lines marked "song of the week")
CREATE OR REPLACE FUNCTION public.javeda_submit_run(p_level TEXT, p_score INT, p_metres INT, p_cleared BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  lv javeda_levels;
  me javeda_players;
  prog javeda_progress;
  score INT;
  first_clear BOOLEAN;
  earned INT;
  started TIMESTAMPTZ;
  new_best BOOLEAN;
  album BOOLEAN := false;
  x INT := javeda_points_x();
  ev JSON;
  ch JSON := NULL;
  by_time BOOLEAN := false;
  sw BOOLEAN := false;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000'; END IF;
  SELECT * INTO lv FROM javeda_levels WHERE id = p_level;
  IF lv IS NULL THEN RAISE EXCEPTION 'no such level' USING ERRCODE = 'P0002'; END IF;
  sw := lv.num IS NOT NULL AND lv.num = javeda_song_week_num(now());   -- the song of the week: double points (not 4x on a double weekend)
  IF sw AND x < 2 THEN x := 2; END IF;
  SELECT * INTO me FROM javeda_players WHERE user_id = uid FOR UPDATE;
  IF me IS NULL THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = 'P0002'; END IF;
  IF lv.requires IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM javeda_progress WHERE user_id = uid AND level = lv.requires AND cleared
                                       AND best_score >= lv.requires_score)
     AND NOT EXISTS (SELECT 1 FROM javeda_unlocks WHERE user_id = uid AND level = p_level)
     AND NOT EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = uid)
     AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = uid) THEN
    -- open only thanks to an Hour or a Day (a run that started in time may end up to 15 minutes after it)
    IF NOT javeda_time_open(uid, INTERVAL '15 minutes') THEN RAISE EXCEPTION 'level locked' USING ERRCODE = '42501'; END IF;
    by_time := true;
  END IF;
  IF me.last_run_at IS NOT NULL AND me.last_run_at > now() - INTERVAL '10 seconds' THEN
    RAISE EXCEPTION 'slow down' USING ERRCODE = '53400';
  END IF;

  score := GREATEST(0, LEAST(COALESCE(p_score, 0), lv.max_score));
  SELECT * INTO prog FROM javeda_progress WHERE user_id = uid AND level = p_level;
  new_best := prog IS NULL OR score > prog.best_score;
  IF lv.endless THEN
    DELETE FROM javeda_runs WHERE user_id = uid AND level = p_level RETURNING started_at INTO started;
    IF started IS NULL THEN RAISE EXCEPTION 'no run started' USING ERRCODE = '22023'; END IF;
    score := LEAST(score, FLOOR(lv.max_rate * EXTRACT(EPOCH FROM now() - started))::INT);
    new_best := prog IS NULL OR score > prog.best_score;
    first_clear := false;
    earned := LEAST(40, GREATEST(0, score - COALESCE(prog.best_score, 0)) / lv.score_per_point);
    p_cleared := true;
  ELSE
    first_clear := p_cleared AND (prog IS NULL OR NOT prog.cleared);
    earned := LEAST(40, score / lv.score_per_point)
            + CASE WHEN p_cleared THEN lv.clear_points ELSE 0 END
            + CASE WHEN first_clear THEN lv.first_clear_points ELSE 0 END;
  END IF;

  earned := earned * x;            -- a double points weekend (javeda_points_x) or the song of the week
  INSERT INTO javeda_progress AS g (user_id, level, cleared, best_score, best_metres, runs, clears, first_cleared_at)
  VALUES (uid, p_level, p_cleared, score, GREATEST(0, LEAST(COALESCE(p_metres, 0), 100000)), 1,
          CASE WHEN p_cleared THEN 1 ELSE 0 END, CASE WHEN p_cleared THEN now() END)
  ON CONFLICT (user_id, level) DO UPDATE SET
    cleared          = g.cleared OR EXCLUDED.cleared,
    best_score       = GREATEST(g.best_score, EXCLUDED.best_score),
    best_metres      = GREATEST(g.best_metres, EXCLUDED.best_metres),
    runs             = g.runs + 1,
    clears           = g.clears + EXCLUDED.clears,
    first_cleared_at = COALESCE(g.first_cleared_at, EXCLUDED.first_cleared_at),
    updated_at       = now()
  RETURNING * INTO prog;
  -- cleared on an Hour or a Day: it stays open when the time is up (an unlock, like a key)
  IF by_time AND p_cleared AND NOT lv.endless THEN
    INSERT INTO javeda_unlocks (user_id, level, via) VALUES (uid, p_level, 'time') ON CONFLICT DO NOTHING;
  END IF;
  IF first_clear THEN album := javeda_album_check(uid); END IF;

  UPDATE javeda_players SET points = points + earned, last_run_at = now(), updated_at = now()
  WHERE user_id = uid RETURNING * INTO me;
  ev := javeda_event_run(uid, earned, p_cleared);    -- a season event: its board, its days, its picture
  IF lv.endless THEN ch := javeda_challenge_run(uid, p_level, score, started); END IF;   -- a Monthly or a Super

  RETURN json_build_object('player', row_to_json(me), 'progress', row_to_json(prog),
                           'earned', earned, 'first_clear', first_clear, 'new_best', new_best, 'score', score,
                           'album_complete', album, 'double', x > 1, 'song_week', sw, 'event', ev, 'challenge', ch);
END;
$$;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- JAVEDA season events: #1 gets a discount code, never merch (Jo, 2026-11-14: "Merch only for the super, events get
-- discounts"). The top 3 still get a key each. Lazy Jo still adds #1's code (javeda_event_codes).
-- javeda_event_now says merch = false (so the hub's card and Lightning Bot's posts say "discount code"), and
-- javeda_event_close_due gives #1 'discount'. javeda_merch_on() stays: it's the 100 downloads + 30 accounts goal.
-- Run it once in the Supabase SQL Editor; twice changes nothing. No score, point, prize or picture that exists changes.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.javeda_event_now()
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE e RECORD; uid UUID := auth.uid(); sc javeda_event_scores; d DATE := (now() AT TIME ZONE 'Europe/Brussels')::date; adv JSON := NULL;
BEGIN
  SELECT * INTO e FROM javeda_event_at(now());
  IF e.key IS NULL THEN RETURN NULL; END IF;
  IF NOT javeda_events_on() THEN
    RETURN json_build_object('event', e.key, 'kind', e.kind, 'starts', e.starts, 'ends', e.ends, 'on', false, 'double', false, 'merch', false,
      'downloads', (SELECT count(*) FROM javeda_app_devices), 'need_downloads', 100,
      'accounts', (SELECT count(*) FROM javeda_players p WHERE NOT EXISTS (SELECT 1 FROM javeda_creators c WHERE c.user_id = p.user_id)), 'need_accounts', 30);
  END IF;
  IF uid IS NOT NULL THEN SELECT * INTO sc FROM javeda_event_scores WHERE event = e.key AND user_id = uid; END IF;
  IF extract(month FROM d) = 12 AND extract(day FROM d) <= 24 THEN
    adv := json_build_object('day', extract(day FROM d)::INT, 'year', extract(year FROM d)::INT,
      'opened', (SELECT COALESCE(json_agg(json_build_object('day', a.day, 'gift', javeda_advent_gift(a.day)) ORDER BY a.day), '[]')
                 FROM javeda_advent a WHERE a.user_id = uid AND a.year = extract(year FROM d)::INT));
  END IF;
  RETURN json_build_object('event', e.key, 'kind', e.kind, 'starts', e.starts, 'ends', e.ends, 'double_from', e.double_from, 'double_to', e.double_to,
    'on', true, 'double', now() >= e.double_from AND now() < e.double_to, 'merch', false, 'advent', adv,   -- merch only in the Super
    'me', CASE WHEN sc.user_id IS NULL THEN NULL ELSE json_build_object('points', sc.points, 'days', sc.days, 'clears', sc.clears,
      'rank', (SELECT count(*) + 1 FROM javeda_event_scores o WHERE o.event = e.key AND o.points > sc.points)) END);
END;
$$;

CREATE OR REPLACE FUNCTION public.javeda_event_close_due()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE e RECORD; out JSON[] := '{}'; i INT; n INT;
BEGIN
  FOR i IN 1..40 LOOP
    SELECT * INTO e FROM javeda_event_at(now() - make_interval(days => i));
    CONTINUE WHEN e.key IS NULL OR e.ends > now() OR EXISTS (SELECT 1 FROM javeda_event_closed WHERE event = e.key);
    -- an event that ended while the events were still waiting for the goals: closed, no winners
    IF NOT javeda_events_on() THEN INSERT INTO javeda_event_closed (event, players) VALUES (e.key, 0); CONTINUE; END IF;
    SELECT count(*) INTO n FROM javeda_event_scores WHERE event = e.key AND points > 0;
    INSERT INTO javeda_event_winners (event, place, user_id, username, points, prize)
    SELECT e.key, r.place, r.user_id, r.username, r.points, CASE WHEN r.place > 1 THEN 'key' ELSE 'discount' END   -- #1: a discount code (merch only in the Super)
    FROM (SELECT s.user_id, p.username, s.points, row_number() OVER (ORDER BY s.points DESC, s.updated_at)::INT AS place
          FROM javeda_event_scores s JOIN javeda_players p ON p.user_id = s.user_id WHERE s.event = e.key AND s.points > 0) r
    WHERE r.place <= 3 ON CONFLICT DO NOTHING;
    -- a key each for the top 3 (open a song of their choice)
    UPDATE javeda_players SET level_keys = level_keys + 1 WHERE user_id IN (SELECT user_id FROM javeda_event_winners WHERE event = e.key AND user_id IS NOT NULL);
    INSERT INTO javeda_event_closed (event, players) VALUES (e.key, n);
    out := out || json_build_object('event', e.key, 'kind', e.kind, 'players', n,
      'top', (SELECT COALESCE(json_agg(json_build_object('place', w.place, 'username', w.username, 'user_id', w.user_id, 'points', w.points, 'prize', w.prize) ORDER BY w.place), '[]')
              FROM javeda_event_winners w WHERE w.event = e.key));
  END LOOP;
  RETURN to_json(out);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_event_close_due() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_event_close_due() TO service_role;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- JAVEDA challenges: #1, #2 and #3 each get their own picture (Jo, 2026-11-15: "2nd and 3rd got the same icon. 3rd got to be
-- different one too"). #1 = the Champion (as before), #2 = Silver (new: ch-monthly2 / ch-super2), #3 = Bronze (ch-monthly3 /
-- ch-super3, which until now went to all three of them). Only the pictures change: the Pass, keys, points, invites, the halls of
-- fame and the badges stay as they are. Nobody owns a challenge picture yet (0 winners, 0 challenges on 2026-11-15), so nothing
-- is taken from anyone. Run it once in the Supabase SQL Editor; twice changes nothing. Undo: fn-podium-undo.sql.
-- ============================================================================
-- the six winners' pictures, in podium order (the hub lists them the same way)
INSERT INTO javeda_avatars (id, name, cost, sort, unlock) VALUES
  ('ch-monthly', 'Monthly Champion', 0, 210, 'prize:monthly'),
  ('ch-monthly2', 'Monthly Silver', 0, 211, 'prize:monthly2'),
  ('ch-monthly3', 'Monthly Bronze', 0, 212, 'prize:monthly3'),
  ('ch-super', 'Super Champion', 0, 213, 'prize:super'),
  ('ch-super2', 'Super Silver', 0, 214, 'prize:super2'),
  ('ch-super3', 'Super Bronze', 0, 215, 'prize:super3')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, cost = EXCLUDED.cost, sort = EXCLUDED.sort, unlock = EXCLUDED.unlock;

-- the end of a challenge: each of the top 3 gets the picture of their place (javeda_owned needs the rows above first)
CREATE OR REPLACE FUNCTION public.javeda_challenge_finish(p_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE c javeda_challenges; r RECORD; pr TEXT; has_pass BOOLEAN; pts INT;
BEGIN
  SELECT * INTO c FROM javeda_challenges WHERE id = p_id FOR UPDATE;
  IF c.id IS NULL OR c.closed_at IS NOT NULL OR c.cancelled OR now() < c.ends_at + INTERVAL '10 minutes' THEN RETURN; END IF;
  IF javeda_challenge_live(c.kind) THEN
    FOR r IN SELECT e.user_id, e.best_score, e.gift, row_number() OVER (ORDER BY e.best_score DESC, e.best_at, e.joined_at)::INT AS place
             FROM javeda_challenge_entries e JOIN javeda_players p ON p.user_id = e.user_id
             WHERE e.challenge = p_id AND e.best_score > 0 AND NOT EXISTS (SELECT 1 FROM javeda_creators k WHERE k.user_id = e.user_id)
             ORDER BY 4 LIMIT 3 LOOP
      has_pass := EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = r.user_id);
      pr := NULL; pts := 0;
      IF c.kind = 'monthly' AND r.place <= 2 THEN
        pr := 'invite';                             -- a Monthly's #1 and #2: in the next Super (javeda_challenge_ticket)
      ELSIF c.kind = 'super' AND r.place <= 2 AND NOT has_pass THEN
        PERFORM javeda_grant_pass(r.user_id, 'gift', c.kind || ' challenge ' || c.id); pr := 'pass';
      ELSIF r.place = 3 AND NOT has_pass THEN
        UPDATE javeda_players SET level_keys = level_keys + 2, updated_at = now() WHERE user_id = r.user_id; pr := 'keys';
      ELSIF r.place >= 2 THEN
        pts := CASE WHEN r.place = 2 THEN 5000 ELSE 2500 END; pr := 'points';
      END IF;
      IF pts > 0 THEN
        -- spendable, not on the Points board: the trigger counts any rise in points_earned, so take it back off
        UPDATE javeda_players SET points = points + pts, updated_at = now() WHERE user_id = r.user_id;
        UPDATE javeda_players SET points_earned = points_earned - pts WHERE user_id = r.user_id;
      END IF;
      -- the place's own picture: #1 the Champion, #2 Silver, #3 Bronze
      INSERT INTO javeda_owned (user_id, avatar) VALUES (r.user_id, 'ch-' || c.kind || CASE WHEN r.place = 1 THEN '' ELSE r.place::TEXT END) ON CONFLICT DO NOTHING;
      INSERT INTO javeda_challenge_winners (challenge, place, user_id, score, gift, prize)
      VALUES (p_id, r.place, r.user_id, r.best_score, r.gift, pr) ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
  UPDATE javeda_challenges SET closed_at = now() WHERE id = p_id;
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_challenge_finish(BIGINT) FROM PUBLIC, anon, authenticated;

-- the API sees the change straight away
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- Where visitors come from (fn-links.sql): a link with ?src=<tag> at its end (lightningwolves.studio/javeda/?src=ig for
-- the Instagram bio, ?src=ig-story, ?src=tiktok ... - any short name) is counted. Totals per link per day and nothing
-- else: no phone, no account, no address. The browser keeps a note of its own, so one phone counts once per link.
--   clicks   every time the link was opened (again after half an hour counts again)
--   people   phones that came by the link (once per phone)
--   fresh    of those, phones with no trace of JAVEDA yet: new visitors
--   played   new visitors who went on to start a level
--   accounts new visitors who went on to make an account
-- These are numbers a page sends in good faith (like the downloads): good for seeing which link works, not for prizes.
-- ============================================================================
CREATE TABLE IF NOT EXISTS javeda_link_days (
  src      TEXT NOT NULL CHECK (src ~ '^[a-z0-9][a-z0-9_-]{0,23}$'),
  day      DATE NOT NULL,
  clicks   INT NOT NULL DEFAULT 0,
  people   INT NOT NULL DEFAULT 0,
  fresh    INT NOT NULL DEFAULT 0,
  played   INT NOT NULL DEFAULT 0,
  accounts INT NOT NULL DEFAULT 0,
  PRIMARY KEY (src, day)
);
ALTER TABLE javeda_link_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_link_days FROM anon, authenticated;

-- the page says so: 'click' (the link opened again), 'person' (a phone's first time by this link), 'new' (and it has
-- never had JAVEDA), 'played', 'account'. play and appstore are the store apps' own, not links.
CREATE OR REPLACE FUNCTION public.javeda_link_seen(p_src TEXT, p_what TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  today DATE := (now() AT TIME ZONE 'Europe/Brussels')::date;
BEGIN
  IF p_src IS NULL OR p_src !~ '^[a-z0-9][a-z0-9_-]{0,23}$' OR p_src IN ('play', 'appstore') THEN RETURN; END IF;
  IF p_what IS NULL OR p_what NOT IN ('click', 'person', 'new', 'played', 'account') THEN RETURN; END IF;
  -- made-up names are cut off: 40 different links is far more than there will be
  IF NOT EXISTS (SELECT 1 FROM javeda_link_days WHERE src = p_src)
     AND (SELECT count(DISTINCT src) FROM javeda_link_days) >= 40 THEN RETURN; END IF;
  INSERT INTO javeda_link_days AS d (src, day, clicks, people, fresh, played, accounts)
  VALUES (p_src, today,
          CASE WHEN p_what IN ('click', 'person', 'new') THEN 1 ELSE 0 END,
          CASE WHEN p_what IN ('person', 'new') THEN 1 ELSE 0 END,
          CASE WHEN p_what = 'new' THEN 1 ELSE 0 END,
          CASE WHEN p_what = 'played' THEN 1 ELSE 0 END,
          CASE WHEN p_what = 'account' THEN 1 ELSE 0 END)
  ON CONFLICT (src, day) DO UPDATE SET
    clicks   = d.clicks + EXCLUDED.clicks,
    people   = d.people + EXCLUDED.people,
    fresh    = d.fresh + EXCLUDED.fresh,
    played   = d.played + EXCLUDED.played,
    accounts = d.accounts + EXCLUDED.accounts
  WHERE d.clicks < 50000 AND d.played < 50000 AND d.accounts < 50000;      -- a flood stops counting for the day
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_link_seen(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_link_seen(TEXT, TEXT) TO anon, authenticated;

-- the creator's screen (Players & downloads): every link with its totals, the busiest first; 'week' = the last 7 days
CREATE OR REPLACE FUNCTION public.javeda_link_stats()
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  wk DATE := (now() AT TIME ZONE 'Europe/Brussels')::date - 6;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN json_build_object(
    'since', (SELECT min(day) FROM javeda_link_days),
    'links', COALESCE((SELECT json_agg(x ORDER BY x.people DESC, x.clicks DESC, x.src) FROM (
        SELECT src, sum(clicks)::int AS clicks, sum(people)::int AS people, sum(fresh)::int AS fresh,
               sum(played)::int AS played, sum(accounts)::int AS accounts,
               COALESCE(sum(people) FILTER (WHERE day >= wk), 0)::int AS week,
               COALESCE(sum(clicks) FILTER (WHERE day >= wk), 0)::int AS week_clicks,
               min(day) AS first_day, max(day) AS last_day
        FROM javeda_link_days GROUP BY src) x), '[]'::json));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_link_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_link_stats() TO authenticated;


-- ============================================================================
-- JAVEDA season events: for players who've cleared 14 of the 28 songs (Jo, 2026-12-02)
-- ============================================================================
-- The page only shows the event card, the advent calendar and the event board from 14 songs cleared (index.html
-- EVENT_SONGS). This makes the server agree: a run counts for an event (its board, its picture, its badge) only for a
-- player with 14+ songs (javeda_songs_done), and the advent doors open only for them. Points earned before that
-- simply don't go on the event board; nothing else about a run changes (its normal points, stars and progress stay).
-- Creators' runs still never count. Scores, prizes and pictures that already exist don't change.
-- Run it once in the Supabase SQL Editor; twice changes nothing. Also at the end of supabase-javeda-schema.sql.

CREATE OR REPLACE FUNCTION public.javeda_event_run(p_user UUID, p_earned INT, p_cleared BOOLEAN)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE e RECORD; today DATE := (now() AT TIME ZONE 'Europe/Brussels')::date; sc javeda_event_scores; pic BOOLEAN := false;
BEGIN
  SELECT * INTO e FROM javeda_event_at(now());
  IF e.key IS NULL OR EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = p_user) OR NOT javeda_events_on() THEN RETURN NULL; END IF;
  IF javeda_songs_done(p_user) < 14 THEN RETURN NULL; END IF;   -- events are for players with 14 of the 28 songs cleared
  UPDATE javeda_settings SET events_on_since = now() WHERE id AND events_on_since IS NULL;
  INSERT INTO javeda_event_scores AS s (event, user_id, points, clears, days, last_day)
  VALUES (e.key, p_user, GREATEST(0, p_earned), CASE WHEN p_cleared THEN 1 ELSE 0 END, 1, today)
  ON CONFLICT (event, user_id) DO UPDATE SET points = s.points + GREATEST(0, p_earned), clears = s.clears + CASE WHEN p_cleared THEN 1 ELSE 0 END,
    days = s.days + CASE WHEN s.last_day IS DISTINCT FROM today THEN 1 ELSE 0 END, last_day = today, updated_at = now()
  RETURNING * INTO sc;
  IF sc.days >= 5 THEN
    INSERT INTO javeda_owned (user_id, avatar) VALUES (p_user, 'ev-' || e.kind) ON CONFLICT DO NOTHING;
    pic := FOUND;
  END IF;
  RETURN json_build_object('event', e.key, 'kind', e.kind, 'points', sc.points, 'days', sc.days, 'clears', sc.clears, 'picture', CASE WHEN pic THEN 'ev-' || e.kind END);
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_event_run(UUID, INT, BOOLEAN) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_advent_open()
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE uid UUID := auth.uid(); d DATE := (now() AT TIME ZONE 'Europe/Brussels')::date; dd INT := extract(day FROM d)::INT; g JSON;
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM javeda_players WHERE user_id = uid) THEN RAISE EXCEPTION 'make your player first' USING ERRCODE = '28000'; END IF;
  IF extract(month FROM d) <> 12 OR dd > 24 OR NOT javeda_events_on() THEN RAISE EXCEPTION 'no door today' USING ERRCODE = '42501'; END IF;
  IF javeda_songs_done(uid) < 14 AND NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = uid) THEN
    RAISE EXCEPTION 'clear 14 songs first' USING ERRCODE = '42501'; END IF;
  g := javeda_advent_gift(dd);
  INSERT INTO javeda_advent (user_id, year, day, gift) VALUES (uid, extract(year FROM d)::INT, dd, g ->> 'gift') ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RAISE EXCEPTION 'already open' USING ERRCODE = '23505'; END IF;
  IF g ->> 'gift' = 'points' THEN UPDATE javeda_players SET points = points + (g ->> 'points')::INT, updated_at = now() WHERE user_id = uid;
  ELSIF g ->> 'gift' = 'key' THEN UPDATE javeda_players SET level_keys = level_keys + 1, updated_at = now() WHERE user_id = uid;
  ELSE INSERT INTO javeda_owned (user_id, avatar) VALUES (uid, 'ev-gift') ON CONFLICT DO NOTHING; END IF;
  RETURN json_build_object('day', dd, 'gift', g, 'player', (SELECT row_to_json(p) FROM javeda_players p WHERE p.user_id = uid));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_advent_open() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_advent_open() TO authenticated;
