-- GEGISS - Rappels par e-mail des programmes de l'eglise (le membre choisit, meme telephone ferme)
CREATE TABLE IF NOT EXISTS "member_reminders" (
  "member_id" BIGINT PRIMARY KEY REFERENCES "members"("id") ON DELETE CASCADE,
  "church_id" BIGINT NOT NULL,
  "email" VARCHAR(150) NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "member_reminder_log" (
  "member_id" BIGINT NOT NULL REFERENCES "members"("id") ON DELETE CASCADE,
  "ref" VARCHAR(64) NOT NULL,
  "sent_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("member_id", "ref")
);
CREATE TABLE IF NOT EXISTS "visitor_alert_log" (
  "church_id" BIGINT NOT NULL,
  "ref" VARCHAR(64) NOT NULL,
  "sent_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("church_id", "ref")
);
