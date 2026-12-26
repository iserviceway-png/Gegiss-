-- GEGISS — Santé de l'application (rapports de surveillance pour le superadmin). Rejouable.
CREATE TABLE IF NOT EXISTS "sys_health_reports" (
  "id" BIGSERIAL PRIMARY KEY,
  "fp" VARCHAR(20) NOT NULL UNIQUE,
  "kind" VARCHAR(20) NOT NULL,
  "message" VARCHAR(300) NOT NULL,
  "source" VARCHAR(200) NOT NULL DEFAULT '',
  "page" VARCHAR(120) NOT NULL DEFAULT '',
  "build" VARCHAR(40) NOT NULL DEFAULT '',
  "ua" VARCHAR(160) NOT NULL DEFAULT '',
  "role" VARCHAR(30) NOT NULL DEFAULT '',
  "occurrences" INT NOT NULL DEFAULT 1,
  "auto_fixed" SMALLINT NOT NULL DEFAULT 0,
  "action" VARCHAR(200) NOT NULL DEFAULT '',
  "status" VARCHAR(10) NOT NULL DEFAULT 'ouvert',
  "first_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_by" VARCHAR(80) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS "idx_sys_health_status" ON "sys_health_reports" ("status", "last_at");
