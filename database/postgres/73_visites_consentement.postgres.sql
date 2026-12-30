-- GEGISS 73 — Statistiques de visites (agrégées, sans IP, sans cookie, uniquement après consentement). PostgreSQL / Supabase.
-- ADDITIF et IDEMPOTENT. ROLLBACK : DROP TABLE IF EXISTS site_visits;
BEGIN;
CREATE TABLE IF NOT EXISTS "site_visits" (
  "day" DATE NOT NULL,
  "page" VARCHAR(80) NOT NULL,
  "hits" BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY ("day","page")
);
ALTER TABLE "site_visits" ENABLE ROW LEVEL SECURITY;
COMMIT;
