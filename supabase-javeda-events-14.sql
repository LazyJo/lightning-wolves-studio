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
