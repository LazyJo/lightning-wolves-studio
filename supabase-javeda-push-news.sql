-- JAVEDA: one notification to every phone that has JAVEDA notifications on ("news"), sent once a phone by the
-- javeda-push edge function. The words live in the function (NEWS in supabase/functions/javeda-push/index.ts).
-- Steps: 1) deploy the function (README next to it), 2) run this file. The LAST statement is the send switch.
-- It reaches the phones that had notifications on before news_at, only between 10:00 and 20:59 on each phone's clock,
-- over the next 3 days (so every time zone gets it in the daytime). Safe to run twice: a phone never gets the same news twice.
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

-- how many phones it will reach:
SELECT count(*) AS phones FROM javeda_push;

-- THE SEND SWITCH: "50 downloads". The function picks it up within 5 minutes.
UPDATE javeda_settings SET news_id = 'dl50', news_at = now() WHERE id;
