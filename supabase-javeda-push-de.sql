-- ════════════════════════════════════════════════════════════════════════════
-- JAVEDA in German (2026-11-29): notifications for phones that picked Deutsch.
-- javeda_push_set kept only the nine older languages (anything else became 'en'); this adds 'de'.
-- The same change is in supabase-javeda-schema.sql. Run once in Supabase → SQL Editor (safe to re-run).
-- The German words themselves are in supabase/functions/javeda-push/index.ts (deploy that function again).
-- ════════════════════════════════════════════════════════════════════════════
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
REVOKE ALL ON FUNCTION public.javeda_push_set(TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_push_set(TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT, BOOLEAN) TO anon, authenticated;
