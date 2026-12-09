-- GEGISS - Alertes pastorales (Pasteur seul / toute l'eglise ; motifs Hospitalise, Agression, Deuil ; "vu par")
CREATE TABLE IF NOT EXISTS "pastoral_alerts" (
  "id" BIGSERIAL PRIMARY KEY,
  "church_id" BIGINT NOT NULL,
  "member_id" BIGINT NOT NULL,
  "member_name" VARCHAR(150) NOT NULL,
  "target" VARCHAR(10) NOT NULL,
  "reason" VARCHAR(30) NOT NULL,
  "message" TEXT,
  "place" VARCHAR(160),
  "phone" VARCHAR(40),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "closed_at" TIMESTAMPTZ NULL
);
CREATE INDEX IF NOT EXISTS "pastoral_alerts_church_idx" ON "pastoral_alerts" ("church_id", "id");
CREATE TABLE IF NOT EXISTS "pastoral_alert_views" (
  "alert_id" BIGINT NOT NULL,
  "viewer_kind" VARCHAR(1) NOT NULL,
  "viewer_id" BIGINT NOT NULL,
  "viewer_name" VARCHAR(150) NOT NULL,
  "seen_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("alert_id", "viewer_kind", "viewer_id")
);
