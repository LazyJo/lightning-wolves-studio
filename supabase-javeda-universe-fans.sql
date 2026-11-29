-- ════════════════════════════════════════════════════════════════════════════
-- Lazy Jo's Universe fan list in JAVEDA's creator panel (2026-11-29)
-- Creators only (javeda_creators), read-only: the emails people gave when they entered the Universe (lazyjo_fans,
-- supabase-lazyjo-fans.sql) with their status, plus how many songs each one bought (lazyjo_purchases).
-- Same list as the main site's admin page → Fans tab. Run once in Supabase → SQL Editor (safe to re-run).
-- ════════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.javeda_universe_fans()
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM javeda_creators WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'creators only' USING ERRCODE = '42501';
  END IF;
  RETURN json_build_object('fans', COALESCE((
    SELECT json_agg(x ORDER BY x.created_at DESC) FROM (
      SELECT f.email, f.name, f.source, f.created_at, f.confirmed_at, f.unsubscribed_at,
             (SELECT count(DISTINCT p.single_id) FROM lazyjo_purchases p
               WHERE lower(p.email) = lower(f.email) AND p.refunded_at IS NULL) AS records
      FROM lazyjo_fans f
    ) x), '[]'::json));
END;
$$;
REVOKE ALL ON FUNCTION public.javeda_universe_fans() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.javeda_universe_fans() TO authenticated;
