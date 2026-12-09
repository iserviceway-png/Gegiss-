-- GEGISS — journal d'audit par déclencheurs (PostgreSQL). Optionnel mais recommandé.
-- L'API peut renseigner l'auteur par :  SELECT set_config('app.user_id', '42', true), set_config('app.ip', '1.2.3.4', true);
CREATE OR REPLACE FUNCTION audit_row() RETURNS trigger AS $$
DECLARE
  strip text[] := ARRAY['password_hash','totp_secret_enc','token_hash','card_key_hash','signature_data','activation_code_hash'];
  o jsonb; n jsonb; rid text; k text;
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN o := to_jsonb(OLD); END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN n := to_jsonb(NEW); END IF;
  FOREACH k IN ARRAY strip LOOP
    IF o IS NOT NULL THEN o := o - k; END IF;
    IF n IS NOT NULL THEN n := n - k; END IF;
  END LOOP;
  rid := COALESCE(n->>'id', o->>'id');
  INSERT INTO audit_logs (user_id, action, entity, entity_id, detail, ip)
  VALUES (NULLIF(current_setting('app.user_id', true), '')::bigint, lower(TG_OP), TG_TABLE_NAME, rid,
          jsonb_build_object('old', o, 'new', n), NULLIF(current_setting('app.ip', true), ''));
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_users_audit ON "users";
CREATE TRIGGER trg_users_audit AFTER INSERT OR UPDATE OR DELETE ON "users" FOR EACH ROW EXECUTE FUNCTION audit_row();
DROP TRIGGER IF EXISTS trg_user_module_rights_audit ON "user_module_rights";
CREATE TRIGGER trg_user_module_rights_audit AFTER INSERT OR UPDATE OR DELETE ON "user_module_rights" FOR EACH ROW EXECUTE FUNCTION audit_row();
DROP TRIGGER IF EXISTS trg_members_audit ON "members";
CREATE TRIGGER trg_members_audit AFTER INSERT OR UPDATE OR DELETE ON "members" FOR EACH ROW EXECUTE FUNCTION audit_row();
DROP TRIGGER IF EXISTS trg_finance_entries_audit ON "finance_entries";
CREATE TRIGGER trg_finance_entries_audit AFTER INSERT OR UPDATE OR DELETE ON "finance_entries" FOR EACH ROW EXECUTE FUNCTION audit_row();
DROP TRIGGER IF EXISTS trg_finance_transfers_audit ON "finance_transfers";
CREATE TRIGGER trg_finance_transfers_audit AFTER INSERT OR UPDATE OR DELETE ON "finance_transfers" FOR EACH ROW EXECUTE FUNCTION audit_row();

-- audit_logs : insertion seule
CREATE OR REPLACE FUNCTION audit_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs est en insertion seule';
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION audit_immutable();
