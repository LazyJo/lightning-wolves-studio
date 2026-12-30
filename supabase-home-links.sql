-- ============================================================================
-- Homepage link counter (lightningwolves.studio/, 2026-12-30). Its own table, apart from JAVEDA's javeda_link_days:
-- the homepage and JAVEDA are separate products. A homepage link with ?src=<a short name> at its end (the Instagram
-- bio: ?a=lazy-jo&src=ig-bio) is counted per day: 'people' = a phone or computer's first visit by that link, 'clicks' =
-- every time it was opened (again after 30 minutes on the same device). Never who it was. Only the server writes and
-- reads it (service role): POST /api/home/visit and the admin tab "Homepage links" (GET /api/home/admin/links).
-- Run once in the Supabase SQL editor. Safe to run again.
-- ============================================================================
CREATE TABLE IF NOT EXISTS home_link_days (
  src     TEXT NOT NULL CHECK (src ~ '^[a-z0-9][a-z0-9_-]{0,23}$'),
  day     DATE NOT NULL,
  page    TEXT NOT NULL DEFAULT 'home' CHECK (page IN ('home', 'lazy-jo')),
  clicks  INT NOT NULL DEFAULT 0,
  people  INT NOT NULL DEFAULT 0,
  PRIMARY KEY (src, day, page)
);
ALTER TABLE home_link_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON home_link_days FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.home_link_seen(p_src TEXT, p_what TEXT, p_page TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  today DATE := (now() AT TIME ZONE 'Europe/Brussels')::date;
  pg TEXT := CASE WHEN p_page = 'lazy-jo' THEN 'lazy-jo' ELSE 'home' END;
BEGIN
  IF p_src IS NULL OR p_src !~ '^[a-z0-9][a-z0-9_-]{0,23}$' THEN RETURN; END IF;
  IF p_what IS NULL OR p_what NOT IN ('click', 'person') THEN RETURN; END IF;
  -- made-up names are cut off: 40 different links is far more than there will be
  IF NOT EXISTS (SELECT 1 FROM home_link_days WHERE src = p_src)
     AND (SELECT count(DISTINCT src) FROM home_link_days) >= 40 THEN RETURN; END IF;
  INSERT INTO home_link_days AS d (src, day, page, clicks, people)
  VALUES (p_src, today, pg, 1, CASE WHEN p_what = 'person' THEN 1 ELSE 0 END)
  ON CONFLICT (src, day, page) DO UPDATE SET
    clicks = d.clicks + 1,
    people = d.people + EXCLUDED.people
  WHERE d.clicks < 50000;                    -- a flood stops counting for the day
END;
$$;
REVOKE ALL ON FUNCTION public.home_link_seen(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.home_link_seen(TEXT, TEXT, TEXT) TO service_role;

-- the admin tab: every link with its totals, the busiest first; 'week' = the last 7 days
CREATE OR REPLACE FUNCTION public.home_link_stats()
RETURNS JSON
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT json_build_object(
    'since', (SELECT min(day) FROM home_link_days),
    'links', COALESCE((SELECT json_agg(x ORDER BY x.people DESC, x.clicks DESC, x.src) FROM (
        SELECT src, sum(people)::int AS people, sum(clicks)::int AS clicks,
               COALESCE(sum(people) FILTER (WHERE day >= (now() AT TIME ZONE 'Europe/Brussels')::date - 6), 0)::int AS week,
               COALESCE(sum(people) FILTER (WHERE page = 'lazy-jo'), 0)::int AS jo_people,
               min(day) AS first_day, max(day) AS last_day
        FROM home_link_days GROUP BY src) x), '[]'::json));
$$;
REVOKE ALL ON FUNCTION public.home_link_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.home_link_stats() TO service_role;
