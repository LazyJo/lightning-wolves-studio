-- JAVEDA Level 29: STAY UP (AFRO SOUL) - Savanna Leap (levels/stay-up-afro-soul.html).
-- RUN THIS ONLY WHEN THE BACK AGAIN RELEASE GOAL IS REACHED (the goal email says so). Until then the level is not in
-- the database on purpose: every "whole album" count (album done, the 28/28 Discord role, stars, the daily and weekly
-- picks) reads javeda_levels, so adding it early would change them for everyone before anyone can play it.
-- Safe to run twice. Level 30 (Back Again) gets its row in the same way once its game exists.
--
-- Scores: 100 a row forward x the keep-moving streak (up to x5), 500 a gold coin, 1,000 a kente ring, 2,000 a heart
-- left at sunset. A strong 80-second run is ~30k; the most a run can reach is ~90k.
INSERT INTO javeda_levels (id, num, title, requires, requires_score, max_score, score_per_point, clear_points, first_clear_points, sort) VALUES
  ('lvl29', 29, 'STAY UP (AFRO SOUL)', 'lvl28', 0, 100000, 1000, 75, 500, 57)
ON CONFLICT (id) DO UPDATE SET num = EXCLUDED.num, title = EXCLUDED.title, requires = EXCLUDED.requires, requires_score = EXCLUDED.requires_score,
  max_score = EXCLUDED.max_score, score_per_point = EXCLUDED.score_per_point, clear_points = EXCLUDED.clear_points,
  first_clear_points = EXCLUDED.first_clear_points, sort = EXCLUDED.sort;
-- the 3-star score (the hub's GREAT table has the same number)
UPDATE javeda_levels SET great = 30000 WHERE id = 'lvl29';
