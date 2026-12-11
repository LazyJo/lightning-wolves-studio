-- ============================================================================
-- JAVEDA Hour (1 h) and JAVEDA Day (24 h), Jo 2026-12-11. Run it once in the Supabase SQL Editor; twice changes nothing.
-- Everything open for a while; what you clear in that time stays yours, the rest locks again. The JAVEDA Pass (forever,
-- codes and prizes) doesn't change. Same pieces as in supabase-javeda-schema.sql.
-- It replaces javeda_start_run, javeda_submit_run and javeda_reached with their versions in the schema file
-- (the only change in them: an Hour or a Day counts like the Pass, and a part cleared on one is kept).
-- ============================================================================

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

NOTIFY pgrst, 'reload schema';
