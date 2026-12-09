-- Retour arrière V1.71 : supprime UNIQUEMENT les deux tables ajoutées. ATTENTION : efface l'historique des paiements Mobile Money.
-- Les écritures déjà passées dans finance_entries (legacy_id « momo:… ») et les soldes de finance_accounts ne sont PAS modifiés.
DROP TABLE IF EXISTS "momo_events";
DROP TABLE IF EXISTS "momo_payments";
