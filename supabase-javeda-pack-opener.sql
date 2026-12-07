-- JAVEDA x Zirka's packs (2026-12-07): the ⚡ PACK OPENER badge and the shared key printed on the French JAVEDA card
-- inside every Poké-Monde mystery pack (QR: https://lightningwolves.studio/javeda/?src=poke-monde&key=ZIRKA-7K3Q).
-- Run once in Supabase > SQL Editor (after supabase-javeda-schema.sql and supabase-javeda-ranks.sql). Safe to run again.
-- The same pieces are in those two files, so re-running them keeps it.
-- The key: one shared code, the JAVEDA Pass (kind merch), 500 uses (= the 500 cards). See its uses in the hub's
-- Pass codes; to allow more: UPDATE javeda_codes SET max_uses = 700 WHERE code = 'ZIRKA7K3Q';

-- a code that also gives a badge on the boards and in the chat (2026-12-07: 'pack' = the key in Zirka's packs, the
-- PACK OPENER badge, javeda_name_badges in supabase-javeda-ranks.sql). Service role only, like the codes.
CREATE TABLE IF NOT EXISTS javeda_badge_codes (
  code  TEXT PRIMARY KEY REFERENCES javeda_codes(code) ON DELETE CASCADE,
  badge TEXT NOT NULL CHECK (badge IN ('pack'))
);
ALTER TABLE javeda_badge_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON javeda_badge_codes FROM anon, authenticated;

INSERT INTO javeda_codes (code, kind, note, max_uses)
VALUES ('ZIRKA7K3Q', 'merch', 'Zirka''s mystery packs: the French JAVEDA card (500)', 500)
ON CONFLICT (code) DO NOTHING;
INSERT INTO javeda_badge_codes (code, badge) VALUES ('ZIRKA7K3Q', 'pack') ON CONFLICT (code) DO NOTHING;

-- an EVEN or merch code. A code that doesn't work comes back as { error } rather than an exception, so the try
-- it cost still counts. A badge code (javeda_badge_codes: the key in Zirka's packs) also gives its badge, and someone
-- who already has the Pass still gets that badge (without spending a use).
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
  SELECT badge INTO bdg FROM javeda_badge_codes WHERE code = c.code;
  -- a code someone else could use isn't spent on a player it gives nothing new (a badge code still gives its badge)
  IF EXISTS (SELECT 1 FROM javeda_passes WHERE user_id = uid) THEN
    IF bdg IS NULL THEN RETURN json_build_object('error', 'You already have the JAVEDA Pass.'); END IF;
    INSERT INTO javeda_redemptions (code, user_id) VALUES (c.code, uid);
    RETURN json_build_object('source', (SELECT source FROM javeda_passes WHERE user_id = uid), 'kind', c.kind, 'badge', bdg, 'already', true);
  END IF;
  IF c.max_uses IS NOT NULL AND c.uses >= c.max_uses THEN RETURN json_build_object('error', 'That code is used up.'); END IF;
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
