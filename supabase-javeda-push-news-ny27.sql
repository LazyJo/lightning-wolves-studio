-- JAVEDA news "ny27" (Jo, 2027-01-01): "Happy New Year from Lazy Jo", the tap opens JAVEDA with the New Year reel card.
-- Needs supabase-javeda-push-news.sql (ran for dl50) and the javeda-push function deployed WITH the ny27 words
-- (supabase/functions/javeda-push/index.ts, README next to it). Deploy first, then run this: it is the send switch.
-- Every phone that had notifications on before now gets it once, 10:00-20:59 on its own clock, over the next 3 days.

-- how many phones it will reach:
SELECT count(*) AS phones FROM javeda_push;

-- THE SEND SWITCH:
UPDATE javeda_settings SET news_id = 'ny27', news_at = now() WHERE id;
