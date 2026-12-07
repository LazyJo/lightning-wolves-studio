-- JAVEDA x Zirka's packs (2026-12-07): the ⚡ PACK OPENER badge and the shared key printed on the French JAVEDA card
-- inside every Poké-Monde mystery pack (QR: https://lightningwolves.studio/javeda/?src=poke-monde&key=ZIRKA-7K3Q).
-- Run once in Supabase > SQL Editor (after supabase-javeda-schema.sql and supabase-javeda-ranks.sql). Safe to run again.
-- The same pieces are in those two files, so re-running them keeps it.
-- The key: one shared code, 500 uses (= the 500 cards). It gives 5 song keys, not the Pass (Jo: "not all 28"):
-- the player taps the key on any 5 locked songs to open them (javeda_use_key; Parts 2-3 then open by playing).
-- See its uses in the hub's Pass codes (it's listed as a merch code). To change the number of songs:
--   UPDATE javeda_badge_codes SET keys = 3 WHERE code = 'ZIRKA7K3Q';
-- To allow more uses: UPDATE javeda_codes SET max_uses = 700 WHERE code = 'ZIRKA7K3Q';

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

INSERT INTO javeda_codes (code, kind, note, max_uses)
VALUES ('ZIRKA7K3Q', 'merch', 'Zirka''s mystery packs: the French JAVEDA card (500), 5 song keys + PACK OPENER', 500)
ON CONFLICT (code) DO UPDATE SET note = EXCLUDED.note;
-- 5 keys; a later change by hand (keys <> 0) is kept when this runs again
INSERT INTO javeda_badge_codes (code, badge, keys) VALUES ('ZIRKA7K3Q', 'pack', 5)
ON CONFLICT (code) DO UPDATE SET keys = EXCLUDED.keys WHERE javeda_badge_codes.keys = 0;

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


CREATE OR REPLACE FUNCTION public.javeda_name_badges()
RETURNS TABLE (username TEXT, kind TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth
AS $$
  WITH bought AS (
    SELECT pl.username, count(DISTINCT p.single_id) AS n, max(p.amount_cents) AS top
    FROM javeda_players pl
    JOIN auth.users u ON u.id = pl.user_id AND u.email_confirmed_at IS NOT NULL
    JOIN lazyjo_purchases p ON lower(p.email) = lower(u.email) AND p.refunded_at IS NULL
    WHERE pl.username IS NOT NULL
    GROUP BY pl.username
  ), owners AS (
    SELECT pl.username FROM javeda_players pl JOIN javeda_creators c ON c.user_id = pl.user_id
    WHERE pl.username IS NOT NULL
  ), packs AS (
    -- ⚡ PACK OPENER: used the key from one of Zirka's packs (javeda_badge_codes, 2026-12-07)
    SELECT DISTINCT pl.username FROM javeda_players pl
    JOIN javeda_redemptions r ON r.user_id = pl.user_id
    JOIN javeda_badge_codes b ON b.code = r.code AND b.badge = 'pack'
    WHERE pl.username IS NOT NULL
  )
  SELECT username, 'owner' FROM owners
  UNION ALL
  SELECT b.username, CASE WHEN b.n >= 3 OR COALESCE(b.top, 0) >= 500 THEN 'truefan' ELSE 'supporter' END
  FROM bought b WHERE b.username NOT IN (SELECT username FROM owners)
  UNION ALL
  SELECT p.username, 'pack' FROM packs p
  WHERE p.username NOT IN (SELECT username FROM owners) AND p.username NOT IN (SELECT username FROM bought);
$$;
REVOKE ALL ON FUNCTION public.javeda_name_badges() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.javeda_name_badges() TO anon, authenticated;

-- the hub's Players list (creators): a 'Zirka's pack' tag + count = who used the key, with their email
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
