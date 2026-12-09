-- Un administrateur peut etre rattache a plusieurs eglises (ajout seul)
CREATE TABLE IF NOT EXISTS user_churches (user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, church_id BIGINT NOT NULL REFERENCES churches(id) ON DELETE CASCADE, granted_by BIGINT, granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (user_id, church_id));
DO $$ DECLARE r record; BEGIN FOR r IN SELECT DISTINCT grantee FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'users' AND grantee <> 'PUBLIC' LOOP
  EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON user_churches TO ' || quote_ident(r.grantee); END LOOP; END $$;
