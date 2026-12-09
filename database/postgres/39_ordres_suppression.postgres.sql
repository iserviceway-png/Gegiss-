-- Ordres de suppression : le superadmin autorise un admin à supprimer (durée + nb d'usages limités)
CREATE TABLE IF NOT EXISTS delete_orders (id BIGSERIAL PRIMARY KEY, issued_by BIGINT NOT NULL, to_user_id BIGINT NOT NULL, module VARCHAR(30) NOT NULL, entity_id VARCHAR(120) NULL, uses_left INT NOT NULL DEFAULT 1, expires_at TIMESTAMP NOT NULL, revoked_at TIMESTAMP NULL, note VARCHAR(200) NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_delete_orders_user ON delete_orders (to_user_id, expires_at);
