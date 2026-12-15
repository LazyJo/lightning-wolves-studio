-- ════════════════════════════════════════════════════════════════════════════
-- "Own this song" counter (Jo, 2026-12-15): does the button at the end of every JAVEDA level sell songs?
-- Shown in JAVEDA's creator panel (Players & downloads → "Own this song"), per song:
--   taps    : someone tapped the button and Lazy Jo's Universe opened on that song (once per song per browser visit)
--   bought  : purchases made in a Universe visit that started from the button (lazyjo_purchases.src = 'javeda-own'),
--             with the money; refunds don't count
-- Taps come in through server.js (POST /api/lazyjo/own-tap, service role only): the song id is checked against the
-- catalogue there. Numbers a page sends in good faith: good for seeing what works, never for prizes.
-- Needs supabase-lazyjo-supporters.sql (lazyjo_purchases) first. Run once in Supabase → SQL Editor (safe to re-run).
-- ════════════════════════════════════════════════════════════════════════════

-- 1. the taps, one row per song per day (Brussels time)
CREATE TABLE IF NOT EXISTS javeda_own_days (
  single_id TEXT NOT NULL CHECK (single_id ~ '^[a-z0-9][a-z0-9-]{0,47}$'),
  day       DATE NOT NULL,
  taps      INT NOT NULL DEFAULT 0,
  PRIMARY KEY (single_id, day)
);
ALTER TABLE javeda_own_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_own_days FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.javeda_own_tap(p_single TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  today DATE := (now() AT TIME ZONE 'Europe/Brussels')::date;
BEGIN
  IF p_single IS NULL OR p_single !~ '^[a-z0-9][a-z0-9-]{0,47}$' THEN RETURN; END IF;
  INSERT INTO javeda_own_days AS d (single_id, day, taps) VALUES (p_single, today, 1)
  ON CONFLICT (single_id, day) DO UPDATE SET taps = d.taps + 1
  WHERE d.taps < 50000;                                   -- a flood stops counting for the day
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_own_tap(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.javeda_own_tap(TEXT) TO service_role;

-- 2. where a Universe purchase came from (server.js fills it from the Stripe checkout: 'javeda-own' = the button)
ALTER TABLE lazyjo_purchases ADD COLUMN IF NOT EXISTS src TEXT;

-- 3. the creator's screen: every song that was tapped or bought through the button, the busiest first;
--    'week' = the last 7 days
CREATE OR REPLACE FUNCTION public.javeda_own_stats()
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
    'since', (SELECT min(day) FROM javeda_own_days),
    'songs', COALESCE((SELECT json_agg(x ORDER BY x.cents DESC, x.taps DESC, x.single_id) FROM (
        SELECT s.single_id,
               COALESCE(t.taps, 0) AS taps, COALESCE(t.week, 0) AS week,
               COALESCE(b.bought, 0) AS bought, COALESCE(b.week_bought, 0) AS week_bought, COALESCE(b.cents, 0) AS cents
        FROM (SELECT single_id FROM javeda_own_days
              UNION SELECT single_id FROM lazyjo_purchases WHERE src = 'javeda-own' AND refunded_at IS NULL) s
        LEFT JOIN (SELECT single_id, sum(taps)::int AS taps,
                          COALESCE(sum(taps) FILTER (WHERE day >= wk), 0)::int AS week
                   FROM javeda_own_days GROUP BY single_id) t USING (single_id)
        LEFT JOIN (SELECT single_id, count(*)::int AS bought,
                          (count(*) FILTER (WHERE (created_at AT TIME ZONE 'Europe/Brussels')::date >= wk))::int AS week_bought,
                          COALESCE(sum(amount_cents), 0)::int AS cents
                   FROM lazyjo_purchases WHERE src = 'javeda-own' AND refunded_at IS NULL GROUP BY single_id) b USING (single_id)
      ) x), '[]'::json));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_own_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_own_stats() TO authenticated;
