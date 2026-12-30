# javeda-push — JAVEDA's notifications

"Today's challenge is up" and "someone beat your score", for phones (and browsers) that turned them on in JAVEDA.

How it fits together:

1. **The page** (`client/public/javeda/index.html`) asks the browser for a push address and sends it, with what the
   player wants, to `javeda_push_set` (the Notifications section of `supabase-javeda-schema.sql`). Then it calls this
   function with `{"hello": "<that address>"}` for a first message, so the player sees it works.
2. **The scores**: triggers on `javeda_progress` and `javeda_daily_scores` queue everyone a new best passes who asked
   for "beaten" (`javeda_push_queue`).
3. **pg_cron** calls this function every 5 minutes with `{"run": true}` and the `x-javeda-key` header. It sends the
   queue (`javeda_push_take`: one message a player, at most one every 6 hours, none during the phone's night) and, once a day at 8:00 on each phone's clock,
   today's challenge (`javeda_push_daily_due`), and the chat ones (`javeda_push_chat_take`: someone reacted to your
   message or @mentioned you - one message a player, at most one an hour, a mention after 15 minutes, none at night;
   the queue is `javeda_push_chat_queue`, filled by triggers on `javeda_chat_reacts` and `javeda_chat`).
4. **News, once a phone** (`NEWS` in index.ts): deploying sends nothing; `supabase-javeda-push-news.sql` switches one on
   (`javeda_settings.news_id` + `news_at`) and the next runs send it to every phone that had notifications on, 10:00-20:59 on its clock, for 3 days.
   A new one: add its words to `NEWS` under a new id, deploy, then `UPDATE javeda_settings SET news_id = '<id>', news_at = now() WHERE id;`.
5. **The service worker** (`client/public/javeda/sw.js`) shows the message; a tap opens JAVEDA on that board.

The secrets are in `L:\Lazy Jo\Lightning Wolves\GAME\.env.javeda-push.local` (never in the repo). The public VAPID
key is also in index.html (`VAPID`) — the two must match, or no phone gets anything.

Setting it up again (project `wjvvkffroujkhbisxnab`):

```bash
npx supabase secrets set --env-file "L:/Lazy Jo/Lightning Wolves/GAME/.env.javeda-push.local" --project-ref wjvvkffroujkhbisxnab
npx supabase functions deploy javeda-push --no-verify-jwt --use-api --project-ref wjvvkffroujkhbisxnab
```

and once, in the SQL editor (with the JAVEDA_PUSH_KEY value from that file in place of `<key>`):

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
SELECT vault.create_secret('<key>', 'javeda_push_key');
SELECT cron.schedule('javeda-push', '*/5 * * * *', $$
  SELECT net.http_post(
    url := 'https://wjvvkffroujkhbisxnab.supabase.co/functions/v1/javeda-push',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-javeda-key', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'javeda_push_key')),
    body := '{"run": true}'::jsonb,
    timeout_milliseconds := 60000);
$$);
```

Is it running? `SELECT * FROM cron.job_run_details WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'javeda-push') ORDER BY start_time DESC LIMIT 5;`
and `SELECT status_code, content FROM net._http_response ORDER BY created DESC LIMIT 5;`
