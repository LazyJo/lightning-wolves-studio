-- Lightning Wolves merch: who's waiting for which locked wolf (Jo 2026-12-01).
-- Filled by POST /api/lazyjo/fans with source 'merch-wolf' (server.js merchWaitlist). Service role only.
-- The person is on the fan list (lazyjo_fans) too; this table only says which wolf they want to hear about.
-- Run once in the Supabase SQL editor. Safe to re-run.
CREATE TABLE IF NOT EXISTS merch_waitlist (
  email      TEXT NOT NULL,
  wolf       TEXT NOT NULL,              -- zirka | rosakay | blue | green | red (COMING ids in client/src/merch/products.ts)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (email, wolf)
);
ALTER TABLE merch_waitlist ENABLE ROW LEVEL SECURITY;   -- no policies: only the server (service role) reads or writes it
REVOKE ALL ON merch_waitlist FROM anon, authenticated;

-- how many are waiting per wolf:
--   SELECT wolf, count(*) FROM merch_waitlist GROUP BY wolf ORDER BY 2 DESC;
