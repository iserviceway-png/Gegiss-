<?php
declare(strict_types=1);

/**
 * GEGISS — Circuit de courrier Fédération ↔ Union : règles, permissions, visibilité (CÔTÉ SERVEUR).
 * Fichier HORS dossier web. Aucune décision de droit n'est prise dans l'interface : tout passe par ces fonctions.
 */

const CR_ROLES = ['REC_ENTRANT', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER', 'ASSISTANT', 'REC_SORTANT', 'ARCHIVISTE', 'SUPERADMIN'];
const CR_AUTORITES = ['PRESIDENT', 'SECRETAIRE', 'TRESORIER'];
const CR_MAX_FILE = 8388608; // 8 Mo par pièce
/** Droits qu'une délégation explicite peut transférer temporairement à un secrétaire de direction. */
const CR_DELEGABLE = ['valider', 'amender', 'refuser', 'signer', 'expedier', 'envoyer_email', 'remise_main_propre', 'donner_instructions', 'autoriser_prolongation', 'reaffecter'];
const CR_DELEG_MAX_DAYS = 90;

/** Correspondance fonction institutionnelle → rôle du circuit (lue en base, jamais fournie par le navigateur).
 *  Secrétaire particulier / de direction / assistant → ASSISTANT (rattaché à un directeur via superior_id). */
function cr_function_role(string $fedRole): string
{
    $r = mb_strtolower($fedRole);
    if (preg_match('/particulier|de direction|assistant|adjoint/u', $r)) { return 'ASSISTANT'; }
    if (preg_match('/pr[ée]sident/u', $r)) { return 'PRESIDENT'; }
    if (preg_match('/tr[ée]sor/u', $r)) { return 'TRESORIER'; }
    if (preg_match('/secr[ée]taire/u', $r)) { return 'SECRETAIRE'; }
    if (preg_match('/archiv/u', $r)) { return 'ARCHIVISTE'; }
    if (preg_match('/r[ée]ception/u', $r)) { return 'REC_ENTRANT'; }
    return '';
}

/** Libellé du circuit pour un compte (Directeur général / administratif / financier, secrétaire de direction…). */
function cr_label(array $a): string
{
    switch ($a['crole']) {
        case 'PRESIDENT':  return 'Directeur général';
        case 'SECRETAIRE': return 'Directeur administratif';
        case 'TRESORIER':  return 'Directeur financier';
        case 'REC_ENTRANT': case 'REC_SORTANT': return 'Réceptionniste';
        case 'ARCHIVISTE': return 'Archiviste';
        case 'SUPERADMIN': return 'Super Administrateur';
    }
    if (!empty($a['is_dept'])) { return 'Responsable départemental'; }
    if (!empty($a['director'])) {
        return match ($a['director']['crole']) {
            'PRESIDENT' => 'Secrétaire de direction générale', 'TRESORIER' => 'Secrétaire de direction financière',
            'SECRETAIRE' => 'Secrétaire de direction administrative', default => 'Secrétaire de direction',
        };
    }
    return 'Collaborateur';
}

/** Rôles du circuit n'ayant AUCUN accès aux données générales (rapports, statistiques, finances) de la Fédération/Union. */
function cr_courrier_only(array $a): bool
{
    return in_array($a['crole'] ?? '', ['REC_ENTRANT', 'REC_SORTANT', 'ARCHIVISTE'], true) || (($a['crole'] ?? '') === 'ASSISTANT' && !empty($a['superior_id']));
}

/** code => [libellé, description, périmètre, catégorie, réservée au Super Administrateur] */
function cr_catalogue(): array
{
    $p = static fn(string $l, string $d, string $s, string $c, bool $sa = false): array => [$l, $d, $s, $c, $sa];
    return [
        // — Réception —
        'consulter_entrants'   => $p('Consulter les courriers entrants', 'Voir le registre des courriers entrants de sa structure.', 'structure', 'Réception'),
        'enregistrer_entrant'  => $p('Enregistrer un courrier entrant', 'Saisir un courrier reçu (expéditeur, objet, pièces).', 'structure', 'Réception'),
        'accuser_reception'    => $p('Accuser réception', 'Confirmer officiellement la réception du courrier.', 'structure', 'Réception'),
        'numeroter_entrant'    => $p('Numéroter un courrier entrant', 'Générer le numéro unique d\'entrée.', 'structure', 'Réception'),
        'orienter'             => $p('Orienter un courrier', 'Transmettre au Président, au Secrétaire ou au Trésorier.', 'structure', 'Réception'),
        // — Rédaction / sortants —
        'consulter_envoyes'    => $p('Consulter les courriers envoyés', 'Voir les courriers sortants de son circuit.', 'service', 'Rédaction'),
        'rediger'              => $p('Rédiger un courrier', 'Créer un courrier sortant ou une réponse.', 'service', 'Rédaction'),
        'modifier_brouillon'   => $p('Modifier un brouillon', 'Modifier un courrier non encore validé.', 'service', 'Rédaction'),
        'joindre_pieces'       => $p('Joindre des pièces', 'Ajouter des pièces jointes autorisées.', 'service', 'Rédaction'),
        // — Circuit de traitement —
        'transmettre'          => $p('Transmettre un document', 'Faire avancer le document vers la personne suivante.', 'service', 'Circuit'),
        'recevoir_document'    => $p('Recevoir un document', 'Recevoir un document dans son espace personnel.', 'service', 'Circuit'),
        'consulter_confie'     => $p('Consulter un document confié', 'Lire les documents qui vous sont confiés.', 'service', 'Circuit'),
        'ajouter_observations' => $p('Ajouter des observations', 'Consigner des observations sur un dossier.', 'service', 'Circuit'),
        'donner_instructions'  => $p('Donner des instructions', 'Instruire le collaborateur chargé du traitement.', 'service', 'Circuit'),
        'confier_traitement'   => $p('Confier un traitement', 'Créer une mission de traitement pour un collaborateur.', 'service', 'Circuit'),
        'fixer_delai'          => $p('Fixer un délai', 'Définir 24 h, 48 h, 72 h ou un délai personnalisé.', 'service', 'Circuit'),
        'modifier_delai'       => $p('Modifier un délai autorisé', 'Modifier l\'échéance d\'une mission de son circuit.', 'service', 'Circuit'),
        'soumettre_approbation'=> $p('Soumettre un travail pour approbation', 'Renvoyer le travail au responsable.', 'service', 'Circuit'),
        'valider'              => $p('Valider un document', 'Approuver le travail soumis.', 'service', 'Décision'),
        'amender'              => $p('Amender un document', 'Demander des modifications précises (cycle répétable).', 'service', 'Décision'),
        'refuser'              => $p('Refuser un travail', 'Refuser avec motif obligatoire : reprise complète.', 'service', 'Décision'),
        'reprendre'            => $p('Reprendre un dossier', 'Retirer une mission à son collaborateur.', 'service', 'Décision'),
        'reaffecter'           => $p('Réaffecter un document', 'Confier le dossier à un autre collaborateur de son périmètre.', 'service', 'Décision'),
        'autoriser_prolongation'=> $p('Autoriser une prolongation', 'Accorder ou refuser une demande de prolongation.', 'service', 'Décision'),
        // — Expédition —
        'signer'               => $p('Signer un courrier', 'Apposer la signature officielle sur le courrier validé.', 'service', 'Expédition'),
        'expedier'             => $p('Expédier un courrier', 'Expédier le courrier définitif.', 'service', 'Expédition'),
        'remise_main_propre'   => $p('Enregistrer une remise en main propre', 'Consigner une remise physique avec preuve.', 'service', 'Expédition'),
        'envoyer_email'        => $p('Envoyer par e-mail', 'Envoyer le courrier signé par courrier électronique.', 'service', 'Expédition'),
        'accuser_sortie'       => $p('Accuser réception d\'une sortie', 'Confirmer la remise ou l\'expédition d\'un courrier sortant.', 'structure', 'Expédition'),
        // — Archives, statistiques, historique —
        'consulter_archives'   => $p('Consulter les archives', 'Lire les documents archivés et leurs métadonnées (lecture seule).', 'structure', 'Archives'),
        'archiver'             => $p('Archiver un document', 'Classer un courrier terminé aux archives.', 'service', 'Archives'),
        'consulter_statistiques'=> $p('Consulter les statistiques', 'Voir les indicateurs du circuit.', 'structure', 'Suivi'),
        'consulter_historique' => $p('Consulter l\'historique autorisé', 'Voir les événements relevant de ses autorisations.', 'service', 'Suivi'),
        'superviser'           => $p('Superviser un circuit', 'Suivre le circuit de ses collaborateurs.', 'service', 'Suivi'),
        'debloquer'            => $p('Débloquer un circuit', 'Débloquer un dossier de son service.', 'service', 'Suivi'),
        // — Supervision —
        'voir_missions_collaborateurs'    => $p('Voir les missions confiées à ses collaborateurs', 'Liste des missions de ses collaborateurs.', 'service', 'Supervision'),
        'voir_echeances_collaborateurs'   => $p('Voir les échéances de ses collaborateurs', 'Délais et temps restant.', 'service', 'Supervision'),
        'voir_retards_service'            => $p('Voir les retards de son service', 'Retards de ses propres collaborateurs uniquement.', 'service', 'Supervision'),
        'reprendre_mission'               => $p('Reprendre une mission confiée', 'Reprendre à son compte une mission en retard ou bloquée.', 'service', 'Supervision'),
        'reaffecter_mission'              => $p('Réaffecter une mission à un autre collaborateur', 'Réattribuer avec motif et nouveau délai.', 'service', 'Supervision'),
        'consulter_motifs_refus'          => $p('Consulter les motifs de refus', 'Lire les motifs de refus de son circuit.', 'service', 'Supervision'),
        'consulter_observations_circuit'  => $p('Consulter les observations de son propre circuit', 'Observations et instructions de son circuit.', 'service', 'Supervision'),
        'consulter_versions'              => $p('Consulter les versions successives', 'Versions des documents dont on est responsable.', 'service', 'Supervision'),
        // — Super Administrateur —
        // — Administration du circuit (non réservée au Super Administrateur : accordée explicitement) —
        'gerer_fonctions'      => $p('Gérer les fonctions du circuit', 'Créer, modifier, activer/désactiver les fonctions et les associer aux utilisateurs de sa structure.', 'structure', 'Administration'),
        'sa_visibilite_globale'   => $p('Visibilité globale', 'Voir tous les courriers de toutes les structures.', 'global', 'Super Administrateur', true),
        'sa_suivi_global'         => $p('Suivi global de tous les documents', 'Position, détenteur, délais, historique.', 'global', 'Super Administrateur', true),
        'sa_gerer_affectations'   => $p('Gestion de toutes les affectations', 'Retirer, suspendre, modifier une affectation.', 'global', 'Super Administrateur', true),
        'sa_reaffecter_interservices'   => $p('Réaffectation interservices', 'Réaffecter entre services d\'une même structure.', 'global', 'Super Administrateur', true),
        'sa_reaffecter_interstructures' => $p('Réaffectation interstructures', 'Réaffecter vers une autre structure.', 'global', 'Super Administrateur', true),
        'sa_gerer_permissions'    => $p('Gestion de toutes les permissions', 'Cocher / décocher les droits de chaque utilisateur.', 'global', 'Super Administrateur', true),
        'sa_debloquer_tous'       => $p('Déblocage de tous les circuits', 'Débloquer tout dossier.', 'global', 'Super Administrateur', true),
        'sa_consulter_audit'      => $p('Consultation de tous les journaux d\'audit', 'Historique complet.', 'global', 'Super Administrateur', true),
        'sa_gerer_archives'       => $p('Gestion des archives', 'Administrer les archives.', 'global', 'Super Administrateur', true),
        'sa_gerer_utilisateurs'   => $p('Gestion des utilisateurs et des accès', 'Rôles et rattachements du circuit.', 'global', 'Super Administrateur', true),
        'sa_suppression_controlee'=> $p('Suppression exceptionnelle et contrôlée', 'Mise en quarantaine avec justification et confirmation renforcée.', 'global', 'Super Administrateur', true),
    ];
}

/** Droits par défaut d'un rôle (modifiables individuellement par le Super Administrateur). */
function cr_defaults(string $role): array
{
    $c = array_keys(cr_catalogue());
    $sa = array_filter($c, static fn($k) => str_starts_with($k, 'sa_'));
    $resp = ['consulter_envoyes', 'rediger', 'modifier_brouillon', 'joindre_pieces', 'transmettre', 'recevoir_document', 'consulter_confie',
        'ajouter_observations', 'donner_instructions', 'confier_traitement', 'fixer_delai', 'modifier_delai', 'valider', 'amender', 'refuser',
        'reprendre', 'reaffecter', 'autoriser_prolongation', 'signer', 'expedier', 'remise_main_propre', 'envoyer_email', 'archiver',
        'consulter_statistiques', 'consulter_historique', 'superviser', 'debloquer', 'voir_missions_collaborateurs', 'voir_echeances_collaborateurs',
        'voir_retards_service', 'reprendre_mission', 'reaffecter_mission', 'consulter_motifs_refus', 'consulter_observations_circuit', 'consulter_versions'];
    return match ($role) {
        'SUPERADMIN'  => $c,
        'REC_ENTRANT' => ['consulter_entrants', 'enregistrer_entrant', 'accuser_reception', 'numeroter_entrant', 'orienter', 'joindre_pieces', 'consulter_historique'],
        'PRESIDENT', 'SECRETAIRE', 'TRESORIER' => $resp,
        'ASSISTANT'   => ['recevoir_document', 'consulter_confie', 'rediger', 'modifier_brouillon', 'joindre_pieces', 'soumettre_approbation',
                          'ajouter_observations', 'expedier', 'remise_main_propre', 'envoyer_email', 'consulter_historique'],
        'REC_SORTANT' => ['accuser_sortie', 'consulter_envoyes', 'consulter_historique'],
        'ARCHIVISTE'  => ['consulter_archives'],
        default       => [],
    } + [];
}

/** Compte authentifié + rôle courrier + droits effectifs (jamais plus que le catalogue, sa_* réservés au SUPERADMIN). */
function cr_account(PDO $pdo): array
{
    $a = fed_account($pdo);
    $x = g_query($pdo, 'SELECT courrier_role, superior_id, structure_code, password_hash, department FROM federation_accounts WHERE id = ?', [(int) $a['id']])->fetch() ?: [];
    $a['crole']       = strtoupper((string) ($x['courrier_role'] ?? ''));
    $a['mapped']      = false;
    if ($a['crole'] === '') {   // rôle déduit de la fonction réelle enregistrée en base
        $a['crole'] = cr_function_role((string) ($a['fed_role'] ?? ''));
        $a['mapped'] = $a['crole'] !== '';
    }
    $a['superior_id'] = !empty($x['superior_id']) ? (int) $x['superior_id'] : null;
    $a['structure']   = strtoupper((string) (($x['structure_code'] ?? '') !== '' && ($x['structure_code'] ?? null) !== null ? $x['structure_code'] : $a['fed_code']));
    $a['pwhash']      = (string) ($x['password_hash'] ?? '');
    $a['dept']        = trim((string) ($x['department'] ?? ''));
    if (!in_array($a['crole'], CR_ROLES, true)) {
        g_security_log('courrier_norole', 'acct=' . (int) $a['id']);
        g_fail(403, 'Ce compte n\'a pas de rôle dans le circuit du courrier.');
    }
    // Secrétaire de direction : doit être rattaché à un directeur réel, actif, de la même structure.
    $a['director'] = null;
    if ($a['crole'] === 'ASSISTANT' && $a['superior_id']) {
        $d = g_query($pdo, 'SELECT id, full_name, courrier_role, fed_role, structure_code, fed_code, is_blocked FROM federation_accounts WHERE id = ?', [$a['superior_id']])->fetch();
        if ($d) {
            $dr = strtoupper((string) ($d['courrier_role'] ?? '')) ?: cr_function_role((string) $d['fed_role']);
            $ds = strtoupper((string) (($d['structure_code'] ?? '') !== '' ? $d['structure_code'] : $d['fed_code']));
            if (in_array($dr, CR_AUTORITES, true) && $ds === $a['structure'] && !filter_var($d['is_blocked'], FILTER_VALIDATE_BOOLEAN)) {
                $a['director'] = ['id' => (int) $d['id'], 'nom' => (string) $d['full_name'], 'crole' => $dr];
            }
        }
    }
    $a['is_dept'] = $a['crole'] === 'ASSISTANT' && !$a['superior_id'] && $a['dept'] !== '';
    // Fonctions dynamiques attribuées (libellé seulement : jamais de droit implicite)
    $a['fonctions'] = [];
    try {
        foreach (g_query($pdo, 'SELECT f.id, f.intitule FROM courrier_fonction_attributions t JOIN courrier_fonctions f ON f.id = t.fonction_id WHERE t.account_id = ? AND t.actif = ? AND f.actif = ? ORDER BY t.id', [(int) $a['id'], true, true])->fetchAll() as $f) {
            $a['fonctions'][] = ['id' => (int) $f['id'], 'intitule' => (string) $f['intitule']];
        }
    } catch (Throwable $e) { /* migration 09 non appliquée */ }
    $a['fonction_active'] = null;
    $want = (int) ($_SERVER['HTTP_X_COURRIER_FONCTION'] ?? 0);   // choix d'une de SES fonctions, validé contre la base
    foreach ($a['fonctions'] as $f) {
        if ($a['fonction_active'] === null || $want === $f['id']) { $a['fonction_active'] = $f; }
    }
    $cat  = cr_catalogue();
    $base = array_flip(cr_defaults($a['crole']));
    // Délégations actives (explicites, limitées dans le temps, révocables) — uniquement pour un secrétaire de direction rattaché.
    $deleg = [];
    if ($a['director']) {
        $q = g_query($pdo, 'SELECT id, permission FROM courrier_delegations WHERE secretary_id = ? AND director_id = ? AND revoked_at IS NULL AND starts_at <= ? AND expires_at > ?',
            [(int) $a['id'], $a['director']['id'], cr_now(), cr_now()])->fetchAll();
        foreach ($q as $r) { if (in_array($r['permission'], CR_DELEGABLE, true)) { $deleg[$r['permission']] = (int) $r['id']; } }
    }
    $a['deleg'] = $deleg;
    $eff  = [];
    foreach ($cat as $code => $meta) {
        $on = false;   // aucun droit hérité d'un supérieur : droits cochés explicitement (+ délégations) pour les non-directeurs
        // Directeur (Président/Secrétaire/Trésorier) : droits de direction du circuit, sauf retrait explicite
        if ($a['mapped'] || in_array($a['crole'], CR_AUTORITES, true)) { $on = isset($base[$code]); }
        if (array_key_exists('cr_' . $code, $a['rights'])) { $on = (bool) $a['rights']['cr_' . $code]; }
        if ($a['crole'] === 'ASSISTANT' && $a['superior_id'] && !in_array($code, ['recevoir_document', 'consulter_confie', 'rediger', 'modifier_brouillon', 'joindre_pieces', 'soumettre_approbation', 'ajouter_observations', 'consulter_historique', 'transmettre', 'consulter_envoyes', 'consulter_entrants', 'enregistrer_entrant', 'accuser_reception', 'numeroter_entrant', 'orienter', 'consulter_archives', 'archiver', 'fixer_delai'], true)
            && !isset($deleg[$code])) { $on = false; }   // un secrétaire ne reçoit jamais de pouvoir de décision sans délégation
        if (isset($deleg[$code])) { $on = true; }
        if ($meta[4] && $a['crole'] !== 'SUPERADMIN') { $on = false; }       // sa_* jamais accordées à un autre rôle
        if ($a['crole'] === 'SUPERADMIN') { $on = true; }
        $eff[$code] = $on;
    }
    $a['perms'] = $eff;
    $a['label'] = $a['fonction_active'] ? $a['fonction_active']['intitule'] : cr_label($a);
    $a['service'] = $a['dept'] !== '' ? $a['dept'] : ($a['director'] ? 'Direction : ' . $a['director']['nom'] : '');
    return $a;
}

/** Le compte agit-il pour $id ? Soi-même, ou le directeur de rattachement UNIQUEMENT si une délégation active couvre l'un des droits. */
function cr_owns(array $a, int $id, array $perms): bool
{
    if ($id === (int) $a['id']) { return true; }
    if (empty($a['director']) || $id !== (int) $a['director']['id']) { return false; }
    foreach ($perms as $p) { if (!empty($a['deleg'][$p])) { return true; } }
    return false;
}
function cr_can(array $a, string $perm): bool { return !empty($a['perms'][$perm]); }
function cr_is_sa(array $a): bool { return $a['crole'] === 'SUPERADMIN'; }

function cr_require(array $a, string ...$perms): void
{
    foreach ($perms as $p) {
        if (!cr_can($a, $p)) {
            g_security_log('courrier_denied', 'perm=' . preg_replace('/[^a-z_]/', '', $p) . ' acct=' . (int) $a['id']);
            g_fail(403, 'Accès refusé : permission « ' . (cr_catalogue()[$p][0] ?? $p) . ' » non accordée.');
        }
        if (!empty($a['deleg'][$p])) { $GLOBALS['CR_DELEG_USED'][$p] = (int) $a['deleg'][$p]; }
    }
}

/** Authentification renforcée du Super Administrateur : mot de passe re-saisi à chaque opération sensible. */
function cr_sa_confirm(array $a): void
{
    if (!cr_is_sa($a)) { g_fail(403, 'Réservé au Super Administrateur.'); }
    if (g_rate_count('crsa', 900, false) >= 5) { g_security_log('courrier_sa_locked', 'acct=' . (int) $a['id']); g_fail(429, 'Trop d\'échecs de confirmation. Réessayez plus tard.'); }
    $pw = (string) ($_SERVER['HTTP_X_CONFIRM_PASSWORD'] ?? '');
    if ($pw === '' || $a['pwhash'] === '' || !password_verify($pw, $a['pwhash'])) {
        g_rate_count('crsa', 900, true);
        g_security_log('courrier_sa_auth_fail', 'acct=' . (int) $a['id']);
        g_fail(403, 'Confirmation du mot de passe Super Administrateur requise (en-tête X-Confirm-Password).');
    }
}

function cr_now(): string { return gmdate('Y-m-d H:i:s'); }
function cr_ts(string $s): int { return (int) strtotime($s . ' UTC'); }

/** Structures reliées : une Union et ses fédérations. */
function cr_related(PDO $pdo, string $a, string $b): bool
{
    if ($a === '' || $b === '' || $a === $b) { return false; }
    $q = 'SELECT 1 FROM federations f JOIN unions u ON u.id = f.union_id WHERE UPPER(f.code) = ? AND UPPER(u.code) = ?';
    return (bool) g_query($pdo, $q, [$a, $b])->fetchColumn() || (bool) g_query($pdo, $q, [$b, $a])->fetchColumn();
}

function cr_related_structures(PDO $pdo, string $s): array
{
    $u = g_query($pdo, 'SELECT u.code FROM federations f JOIN unions u ON u.id = f.union_id WHERE UPPER(f.code) = ?', [$s])->fetchAll(PDO::FETCH_COLUMN);
    $f = g_query($pdo, 'SELECT f.code FROM federations f JOIN unions u ON u.id = f.union_id WHERE UPPER(u.code) = ?', [$s])->fetchAll(PDO::FETCH_COLUMN);
    return array_values(array_unique(array_map('strtoupper', array_merge($u, $f))));
}

function cr_next_number(PDO $pdo, string $structure, string $kind): string
{
    $y = (int) gmdate('Y');
    $st = g_query($pdo, 'UPDATE courrier_sequences SET dernier = dernier + 1 WHERE structure_code = ? AND kind = ? AND annee = ?', [$structure, $kind, $y]);
    if ($st->rowCount() === 0) {
        try { g_query($pdo, 'INSERT INTO courrier_sequences (structure_code, kind, annee, dernier) VALUES (?,?,?,1)', [$structure, $kind, $y]); }
        catch (PDOException) { g_query($pdo, 'UPDATE courrier_sequences SET dernier = dernier + 1 WHERE structure_code = ? AND kind = ? AND annee = ?', [$structure, $kind, $y]); }
    }
    $n = (int) g_query($pdo, 'SELECT dernier FROM courrier_sequences WHERE structure_code = ? AND kind = ? AND annee = ?', [$structure, $kind, $y])->fetchColumn();
    return ($kind === 'ENTREE' ? 'E-' : 'D-') . $structure . '-' . $y . '-' . str_pad((string) $n, 5, '0', STR_PAD_LEFT);
}

/** Niveau de visibilité du dossier pour ce compte : FULL | LIMITED | PROOF | NONE. */
function cr_level(PDO $pdo, array $a, array $c): string
{
    if (cr_is_sa($a)) { return 'FULL'; }
    if (strtoupper((string) $c['structure_proprietaire']) !== $a['structure']) { return 'NONE'; }
    $id = (int) $a['id'];
    $phase = (string) $c['phase'];
    if ((int) ($c['responsable_account_id'] ?? 0) === $id || (int) ($c['holder_account_id'] ?? 0) === $id) { return 'FULL'; }
    // Secrétaire de direction : accès aux dossiers de SON directeur uniquement tant qu'une délégation active existe (sinon comportement d'origine : suivi par missions)
    if ($a['crole'] === 'ASSISTANT' && !empty($a['director']) && !empty($a['deleg'])
        && ((int) ($c['responsable_account_id'] ?? 0) === $a['director']['id'] || (int) ($c['holder_account_id'] ?? 0) === $a['director']['id'])) { return 'FULL'; }
    // Responsable départemental : uniquement le courrier de son département
    if (!empty($a['is_dept'])) {
        $m0 = g_query($pdo, "SELECT 1 FROM courrier_missions WHERE courrier_id = ? AND to_account_id = ? AND statut IN ('ACTIVE','AMENDEE','SUSPENDUE')", [(int) $c['id'], $id])->fetchColumn();
        return ($m0 || mb_strtoupper(trim((string) ($c['departement'] ?? ''))) === mb_strtoupper($a['dept'])) ? 'FULL' : 'NONE';
    }
    if ($a['crole'] === 'REC_ENTRANT') {
        if (!cr_can($a, 'consulter_entrants') && !cr_can($a, 'enregistrer_entrant')) { return 'NONE'; }
        if ($c['flux'] === 'ENTRANT') {
            return in_array($phase, ['RECEPTION', 'ORIENTATION'], true) ? 'FULL' : 'PROOF';
        }
        return 'NONE';
    }
    if ($a['crole'] === 'REC_SORTANT') {
        if (!cr_can($a, 'accuser_sortie') && !cr_can($a, 'consulter_envoyes')) { return 'NONE'; }
        if (in_array($phase, ['SORTIE', 'EXPEDITION'], true)) { return 'LIMITED'; }
        return !empty($c['numero_depart']) ? 'PROOF' : 'NONE';
    }
    if ($a['crole'] === 'ARCHIVISTE') {
        return cr_can($a, 'consulter_archives') && !empty($c['archived_at']) ? 'LIMITED' : 'NONE';
    }
    // collaborateur avec mission active ?
    $m = g_query($pdo, "SELECT 1 FROM courrier_missions WHERE courrier_id = ? AND to_account_id = ? AND statut IN ('ACTIVE','AMENDEE','SUSPENDUE')", [(int) $c['id'], $id])->fetchColumn();
    if ($m) { return 'FULL'; }
    // supervision : supérieur hiérarchique d'un acteur du circuit, avec droit de supervision
    if (cr_can($a, 'superviser') || cr_can($a, 'voir_missions_collaborateurs')) {
        $s = g_query($pdo, 'SELECT 1 FROM courrier_missions m JOIN federation_accounts t ON t.id = m.to_account_id WHERE m.courrier_id = ? AND t.superior_id = ?', [(int) $c['id'], $id])->fetchColumn();
        if ($s) { return 'FULL'; }
    }
    // a participé (a transmis / ancien détenteur / créateur) : preuve de transmission seulement
    $p = g_query($pdo, 'SELECT 1 FROM courrier_missions WHERE courrier_id = ? AND (to_account_id = ? OR from_account_id = ?)', [(int) $c['id'], $id, $id])->fetchColumn()
        ?: g_query($pdo, 'SELECT 1 FROM courrier_historique WHERE courrier_id = ? AND account_id = ?', [(int) $c['id'], $id])->fetchColumn();
    return $p ? 'PROOF' : 'NONE';
}

/** Un événement de l'historique est-il visible pour ce compte (selon sa portée) ? */
function cr_event_visible(PDO $pdo, array $a, array $c, string $level, array $e): bool
{
    if (cr_is_sa($a)) { return true; }
    $id = (int) $a['id'];
    $portee = (string) $e['portee'];
    if ($portee === 'ADMIN') { return false; }
    if ($portee === 'ACTEUR') { return (int) $e['account_id'] === $id; }
    if ($level === 'PROOF') { return false; }
    if ($portee === 'STRUCTURE') { return in_array($level, ['FULL', 'LIMITED'], true) && cr_can($a, 'consulter_historique'); }
    // CIRCUIT : responsable du circuit, ses collaborateurs mission, ou son supérieur supervisant
    if ($level !== 'FULL' || !cr_can($a, 'consulter_historique')) { return false; }
    $ca = (int) ($e['circuit_account_id'] ?? 0);
    if ($ca === $id) { return true; }
    $m = g_query($pdo, 'SELECT 1 FROM courrier_missions WHERE courrier_id = ? AND from_account_id = ? AND to_account_id = ?', [(int) $c['id'], $ca, $id])->fetchColumn();
    if ($m) { return true; }
    $sup = g_query($pdo, 'SELECT 1 FROM federation_accounts WHERE id = ? AND superior_id = ?', [$ca, $id])->fetchColumn();
    return $sup && cr_can($a, 'superviser');
}

/** Écrit un événement inaltérable. $idem rend l'opération rejouable sans doublon. */
function cr_event(PDO $pdo, array $c, ?array $a, string $action, ?string $old, ?string $new, string $pub, string $priv = '', string $portee = 'STRUCTURE', ?int $circuit = null, array $ctx = [], ?string $idem = null): void
{
    if ($a) { $ctx['acteur_fonction'] = (string) ($a['label'] ?? ''); }   // fonction effective au moment de l'action
    if ($a && !empty($a['director'])) {   // traçabilité : vrai acteur (secrétaire), direction rattachée, délégation utilisée
        $ctx['acteur_reel'] = ['id' => (int) $a['id'], 'nom' => (string) $a['full_name'], 'fonction' => (string) ($a['label'] ?? '')];
        $ctx['direction_rattachee'] = ['id' => $a['director']['id'], 'nom' => $a['director']['nom']];
        $ctx['action'] = $action;
        $ctx['date_heure_utc'] = cr_now();
        $ctx['delegation'] = !empty($GLOBALS['CR_DELEG_USED']) ? $GLOBALS['CR_DELEG_USED'] : null;
    }
    g_query($pdo, 'INSERT INTO courrier_historique (courrier_id, user_id, account_id, acteur_nom, structure_code, action, ancien_statut, nouveau_statut, description, description_privee, portee, circuit_account_id, contexte, adresse_ip, idem_key)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [
        (int) $c['id'], null, $a ? (int) $a['id'] : null, $a ? (string) $a['full_name'] : 'Système', $a ? (string) $a['structure'] : null,
        $action, $old, $new, $pub, $priv !== '' ? $priv : null, $portee, $circuit, $ctx ? json_encode($ctx, JSON_UNESCAPED_UNICODE) : null, g_client_ip(), $idem,
    ]);
}

function cr_notify(PDO $pdo, int $courrierId, int $accountId, string $titre, string $msg, string $type, ?string $dedup = null): void
{
    try {
        g_query($pdo, 'INSERT INTO courrier_notifications (courrier_id, user_id, account_id, titre, message, lu, type_alerte, dedup_key) VALUES (?,?,?,?,?,?,?,?)',
            [$courrierId, null, $accountId, $titre, $msg, false, $type, $dedup]);
    } catch (PDOException) { /* clé de dédoublonnage déjà présente */ }
}

/** Mission active (collaborateur) d'un dossier. */
function cr_active_mission(PDO $pdo, int $courrierId, string $type = 'TRAITEMENT'): ?array
{
    $m = g_query($pdo, "SELECT * FROM courrier_missions WHERE courrier_id = ? AND type_mission = ? AND statut IN ('ACTIVE','SOUMISE','AMENDEE','SUSPENDUE') ORDER BY id DESC LIMIT 1", [$courrierId, $type])->fetch();
    return $m ?: null;
}

/** Alertes d'échéance : approche (≤ 25 % du délai restant) et retard — une seule notification par mission et par type. */
function cr_sweep(PDO $pdo): void
{
    $now = time();
    $rows = g_query($pdo, "SELECT m.*, c.reference FROM courrier_missions m JOIN courriers c ON c.id = m.courrier_id WHERE m.statut IN ('ACTIVE','AMENDEE')")->fetchAll();
    foreach ($rows as $m) {
        $lim = cr_ts((string) $m['date_limite']);
        $ass = cr_ts((string) $m['assigned_at']);
        $dur = max(1, $lim - $ass);
        if ($now > $lim && empty($m['alerte_retard_at'])) {
            foreach ([(int) $m['to_account_id'], (int) $m['from_account_id']] as $to) {
                cr_notify($pdo, (int) $m['courrier_id'], $to, 'Délai dépassé', 'Le dossier ' . $m['reference'] . ' a dépassé son échéance.', 'RETARD', 'RETARD:' . $m['id'] . ':' . $to);
            }
            g_query($pdo, 'UPDATE courrier_missions SET alerte_retard_at = ? WHERE id = ?', [cr_now(), (int) $m['id']]);
        } elseif ($now <= $lim && ($lim - $now) <= $dur * 0.25 && empty($m['alerte_approche_at'])) {
            cr_notify($pdo, (int) $m['courrier_id'], (int) $m['to_account_id'], 'Échéance proche', 'Le dossier ' . $m['reference'] . ' arrive à échéance.', 'APPROCHE', 'APPROCHE:' . $m['id']);
            g_query($pdo, 'UPDATE courrier_missions SET alerte_approche_at = ? WHERE id = ?', [cr_now(), (int) $m['id']]);
        }
    }
}

/* ───────────────────────── Pièces jointes ───────────────────────── */

function cr_storage(): string
{
    $d = g_env('COURRIER_STORAGE', dirname(__DIR__) . '/storage/courrier');
    if (!is_dir($d) && !@mkdir($d, 0750, true) && !is_dir($d)) { throw new RuntimeException('Dossier de stockage du courrier inaccessible.'); }
    return rtrim($d, '/');
}

/** Types autorisés : extension ⇄ contenu réel (signature binaire), taille ≤ 8 Mo, jamais d'exécutable. */
function cr_check_file(string $name, string $bin): array
{
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $allow = ['pdf' => ['application/pdf'], 'png' => ['image/png'], 'jpg' => ['image/jpeg'], 'jpeg' => ['image/jpeg'],
        'txt' => ['text/plain'], 'docx' => ['application/zip', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'],
        'xlsx' => ['application/zip', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/octet-stream'],
        'odt' => ['application/zip', 'application/vnd.oasis.opendocument.text', 'application/octet-stream']];
    if (!isset($allow[$ext])) { g_fail(422, 'Type de fichier non autorisé (PDF, PNG, JPG, TXT, DOCX, XLSX, ODT).'); }
    if ($bin === '' || strlen($bin) > CR_MAX_FILE) { g_fail(422, 'Fichier vide ou trop volumineux (8 Mo maximum).'); }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($bin) ?: 'application/octet-stream';
    if (!in_array($mime, $allow[$ext], true)) { g_security_log('courrier_file_mismatch', $ext . '/' . $mime); g_fail(422, 'Le contenu du fichier ne correspond pas à son extension.'); }
    if (in_array($ext, ['docx', 'xlsx', 'odt'], true) && substr($bin, 0, 4) !== "PK\x03\x04") { g_security_log('courrier_file_nozip', $ext); g_fail(422, 'Le contenu du fichier ne correspond pas à son extension.'); }
    if (preg_match('/<\?php|<script|MZ\x90\x00/i', substr($bin, 0, 4096)) && $ext === 'txt') { g_fail(422, 'Contenu dangereux refusé.'); }
    return [$ext, $mime];
}

function cr_store_file(PDO $pdo, array $c, array $a, array $f, ?int $reponseId = null, bool $officielle = false): int
{
    $name = preg_replace('/[^\p{L}\p{N}._ -]/u', '_', basename((string) ($f['name'] ?? 'piece')));
    $name = mb_substr($name, 0, 120);
    $bin = base64_decode((string) ($f['data'] ?? ''), true);
    if ($bin === false) { g_fail(422, 'Pièce jointe : encodage invalide.'); }
    [$ext, $mime] = cr_check_file($name, $bin);
    $sha = hash('sha256', $bin);
    $rel = strtolower($c['structure_proprietaire']) . '/' . gmdate('Y') . '/' . substr($sha, 0, 16) . '-' . bin2hex(random_bytes(6)) . '.bin';
    $path = cr_storage() . '/' . $rel;
    if (!is_dir(dirname($path)) && !@mkdir(dirname($path), 0750, true) && !is_dir(dirname($path))) { throw new RuntimeException('Stockage indisponible.'); }
    file_put_contents($path, $bin, LOCK_EX);
    chmod($path, 0640);
    g_query($pdo, 'INSERT INTO courrier_pieces_jointes (courrier_id, reponse_id, nom_fichier, type_fichier, taille, chemin, sha256, ajoute_par, account_id, officielle) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [(int) $c['id'], $reponseId, $name, $mime, strlen($bin), $rel, $sha, null, (int) $a['id'], $officielle]);
    return g_insert_id($pdo, 'courrier_pieces_jointes');
}

/* ───────────────────────── Archivage et e-mail ───────────────────────── */

/** Copie officielle dans l'espace de l'archiviste (lecture seule). Idempotent : une seule archive par courrier. */
function cr_archive(PDO $pdo, array $c, array $a, bool $auto): int
{
    $e = g_query($pdo, 'SELECT id FROM courrier_archives WHERE courrier_id = ? ORDER BY id LIMIT 1', [(int) $c['id']])->fetchColumn();
    if ($e) { return (int) $e; }
    $sha = (string) g_query($pdo, "SELECT sha256 FROM courrier_reponses WHERE courrier_id = ? AND statut = 'VALIDEE' ORDER BY version DESC LIMIT 1", [(int) $c['id']])->fetchColumn();
    g_query($pdo, 'INSERT INTO courrier_archives (courrier_id, reference_archive, emplacement, date_archivage, archive_par, copie_originale, observation, account_id, sha256, structure_code) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [(int) $c['id'], 'ARC-' . $c['reference'], 'Archives ' . $c['structure_proprietaire'], cr_now(), null, true, $auto ? 'Archivage automatique à l\'expédition' : 'Archivage manuel', (int) $a['id'], $sha !== '' ? $sha : null, (string) $c['structure_proprietaire']]);
    g_query($pdo, 'UPDATE courriers SET archived_at = ? WHERE id = ?', [cr_now(), (int) $c['id']]);
    return g_insert_id($pdo, 'courrier_archives');
}

/**
 * Envoi e-mail. COURRIER_MAIL_TRANSPORT = « mail » (fonction mail() du serveur) ou « log » (développement/tests :
 * le message est écrit dans storage/courrier/outbox, sans prétendre qu'il est parti). Autre valeur / non configuré → 503, aucun état modifié.
 */
function cr_send_mail(string $to, string $subject, string $body, string $numero): string
{
    $cf = cr_mail_conf();
    $t = $cf['transport'];
    $from = $cf['from'];
    $subject = preg_replace('/[\r\n]+/', ' ', $subject);
    $mid = '<' . bin2hex(random_bytes(10)) . '@gegiss>';
    if ($t === 'mail' && $from !== '' && filter_var($from, FILTER_VALIDATE_EMAIL)) {
        $h = "From: $from\r\nMessage-ID: $mid\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n";
        if (!@mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $h)) { g_fail(502, 'Le serveur de messagerie a refusé l\'envoi : aucun état modifié.'); }
        return $mid;
    }
    if ($t === 'smtp' && $from !== '' && filter_var($from, FILTER_VALIDATE_EMAIL)) { cr_smtp_send($to, $subject, $body, $cf, $mid); return $mid; }
    if ($t === 'brevo' && $from !== '' && filter_var($from, FILTER_VALIDATE_EMAIL)) { cr_brevo_send($to, $subject, $body, $from, $mid); return $mid; }
    if ($t === 'log') {
        $d = cr_storage() . '/outbox';
        if (!is_dir($d) && !@mkdir($d, 0750, true) && !is_dir($d)) { g_fail(503, 'Boîte d\'envoi indisponible.'); }
        file_put_contents($d . '/' . preg_replace('/[^A-Za-z0-9._-]/', '_', $numero) . '-' . substr(md5($mid), 0, 8) . '.eml', "To: $to\r\nSubject: $subject\r\nMessage-ID: $mid\r\n\r\n$body", LOCK_EX);
        return $mid;
    }
    g_fail(503, 'La messagerie n\'est pas encore reliée : lancez CONFIGURER_MESSAGERIE.bat (serveur SMTP, adresse, mot de passe) puis réessayez. Aucun envoi effectué et aucun code modifié.');
}


/** Envoi par l'API web Brevo (HTTPS 443) : fonctionne sur Render gratuit, où les ports SMTP sont bloqués. Variables : COURRIER_MAIL_TRANSPORT=brevo, BREVO_API_KEY, COURRIER_MAIL_FROM (expéditeur validé chez Brevo). */
function cr_brevo_send(string $to, string $subject, string $body, string $from, string $mid): void
{
    $key = cr_cfg('BREVO_API_KEY', '');
    if ($key === '') { g_fail(503, 'Messagerie non configurée (BREVO_API_KEY manquant).'); }
    $payload = json_encode(['sender' => ['name' => 'GEGISS', 'email' => $from], 'to' => [['email' => $to]], 'subject' => $subject, 'textContent' => $body], JSON_UNESCAPED_UNICODE);
    $ch = curl_init('https://api.brevo.com/v3/smtp/email');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => ['accept: application/json', 'content-type: application/json', 'api-key: ' . $key]]);
    $res = curl_exec($ch); $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
    if ($res === false || $http < 200 || $http >= 300) {
        error_log('[GEGISS] brevo ' . $http . ' ' . $err . ' ' . substr((string) $res, 0, 200));
        g_fail(502, 'Le service de messagerie a refusé l\'envoi (code ' . $http . ') : aucun état modifié.');
    }
}

/** V02/12-H — réglage de la messagerie : variables d'environnement, sinon fichier config/messagerie.ini (créé par CONFIGURER_MESSAGERIE.bat). */
function cr_cfg(string $k, string $d = ''): string
{
    $v = trim(g_env($k, ''));
    if ($v !== '') { return $v; }
    static $ini = null;
    if ($ini === null) {
        $ini = [];
        $f = __DIR__ . '/messagerie.ini';
        if (is_file($f)) { $a = @parse_ini_file($f, false, INI_SCANNER_RAW); if (is_array($a)) { foreach ($a as $kk => $vv) { $ini[strtoupper((string) $kk)] = trim((string) $vv, " \t\"'"); } } }
    }
    return $ini[$k] ?? $d;
}

/** Réglage effectif de l'envoi d'e-mails (sans mot de passe pour l'affichage). */
function cr_mail_conf(): array
{
    $t = strtolower(cr_cfg('COURRIER_MAIL_TRANSPORT', ''));
    $host = cr_cfg('SMTP_HOST', '');
    if ($t === '' && $host !== '') { $t = 'smtp'; }
    $user = cr_cfg('SMTP_USER', '');
    $from = cr_cfg('COURRIER_MAIL_FROM', '');
    if ($from === '' && filter_var($user, FILTER_VALIDATE_EMAIL)) { $from = $user; }
    $sec = strtolower(cr_cfg('SMTP_SECURE', 'tls'));
    $port = (int) cr_cfg('SMTP_PORT', $sec === 'ssl' ? '465' : '587');
    return ['transport' => $t, 'from' => $from, 'host' => $host, 'port' => $port, 'secure' => $sec, 'user' => $user, 'pass' => cr_cfg('SMTP_PASS', '')];
}

/** Envoi SMTP (STARTTLS ou SSL, AUTH LOGIN). Lève une erreur 502 claire si le serveur de messagerie refuse : aucun état n'est modifié par l'appelant. */
function cr_ssl_opts(string $host): array
{
    $o = ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host, 'SNI_enabled' => true, 'SNI_server_name' => $host];
    $loc = function_exists('openssl_get_cert_locations') ? openssl_get_cert_locations() : [];
    foreach ([trim((string) g_env('SMTP_CAFILE', '')), __DIR__ . '/cacert.pem', (string) ini_get('openssl.cafile'), (string) ($loc['default_cert_file'] ?? ''), '/etc/ssl/certs/ca-certificates.crt', '/etc/ssl/cert.pem'] as $f) {
        if ($f !== '' && is_file($f) && filesize($f) > 1000) { $o['cafile'] = $f; break; }
    }
    return $o;
}

function cr_smtp_send(string $to, string $subject, string $body, array $c, string $mid): void
{
    if ($c['host'] === '') { g_fail(503, 'Messagerie SMTP non configurée (SMTP_HOST manquant).'); }
    $errno = 0; $errstr = '';
    $ctx = stream_context_create(['ssl' => cr_ssl_opts($c['host'])]);
    $s = @stream_socket_client(($c['secure'] === 'ssl' ? 'ssl://' : 'tcp://') . $c['host'] . ':' . $c['port'], $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if (!$s) { g_fail(502, 'Connexion au serveur de messagerie impossible (' . $c['host'] . ':' . $c['port'] . ') : ' . preg_replace('/[^\x20-\x7E]+/', '?', (string) $errstr)); }
    stream_set_timeout($s, 20);
    $read = static function () use ($s): array {
        $all = ''; $code = 0;
        while (($l = fgets($s, 1024)) !== false) { $all .= $l; $code = (int) substr($l, 0, 3); if (strlen($l) < 4 || $l[3] !== '-') { break; } }
        return [$code, $all];
    };
    $send = static function (string $cmd, array $ok) use ($s, $read): string {
        fwrite($s, $cmd . "\r\n");
        [$code, $all] = $read();
        if (!in_array($code, $ok, true)) { @fwrite($s, "QUIT\r\n"); @fclose($s); g_fail(502, 'Le serveur de messagerie a refusé l\'envoi (' . trim(preg_replace('/[^\x20-\x7E\r\n]+/', '?', substr($all, 0, 160))) . ').'); }
        return $all;
    };
    [$code] = $read();
    if ($code !== 220) { @fclose($s); g_fail(502, 'Le serveur de messagerie ne répond pas correctement.'); }
    $me = preg_replace('/[^A-Za-z0-9.-]/', '', (string) gethostname()) ?: 'gegiss';
    $send('EHLO ' . $me, [250]);
    if ($c['secure'] === 'tls') {
        $send('STARTTLS', [220]);
        $cm = STREAM_CRYPTO_METHOD_TLS_CLIENT; foreach (['STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT', 'STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT'] as $kk) { if (defined($kk)) { $cm |= constant($kk); } }
        if (!@stream_socket_enable_crypto($s, true, $cm)) { $oe = ''; while (($e1 = openssl_error_string()) !== false) { $oe = $e1; } @fclose($s); g_fail(502, 'Échec du chiffrement TLS avec le serveur de messagerie (' . $c['host'] . ':' . $c['port'] . ')' . ($oe !== '' ? ' : ' . preg_replace('/[^\x20-\x7E]+/', '?', substr($oe, 0, 140)) : '') . '. Vérifiez l\'heure de l\'ordinateur, le port (587 + tls, ou 465 + ssl) et lancez CONFIGURER_MESSAGERIE.bat.'); }
        $send('EHLO ' . $me, [250]);
    }
    if ($c['user'] !== '') {
        $send('AUTH LOGIN', [334]);
        $send(base64_encode($c['user']), [334]);
        $send(base64_encode($c['pass']), [235]);
    }
    $send('MAIL FROM:<' . $c['from'] . '>', [250]);
    $send('RCPT TO:<' . $to . '>', [250, 251]);
    $send('DATA', [354]);
    $h = 'From: GEGISS <' . $c['from'] . ">\r\nTo: <" . $to . ">\r\nSubject: =?UTF-8?B?" . base64_encode($subject) . "?=\r\nDate: " . date('r') . "\r\nMessage-ID: " . $mid . "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n";
    fwrite($s, $h . chunk_split(base64_encode(str_replace(["\r\n", "\r"], "\n", $body)), 76, "\r\n") . "\r\n.\r\n");
    [$code, $all] = $read();
    if ($code !== 250) { @fwrite($s, "QUIT\r\n"); @fclose($s); g_fail(502, 'Le serveur de messagerie n\'a pas accepté le message (' . trim(preg_replace('/[^\x20-\x7E\r\n]+/', '?', substr($all, 0, 160))) . ').'); }
    @fwrite($s, "QUIT\r\n"); @fclose($s);
}

/** Journal de supervision inaltérable (déclencheurs) : qui a changé quoi, ancienne/nouvelle valeur, motif, résultat. */
function cr_sup_log(PDO $pdo, array $a, ?int $target, string $action, ?string $perm, ?string $old, ?string $new, ?string $motif, string $result = 'ok'): void
{
    g_query($pdo, 'INSERT INTO courrier_supervision_log (actor_id, actor_fonction, target_id, action, permission, old_value, new_value, motif, resultat, ip) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [(int) $a['id'], mb_substr((string) ($a['label'] ?? ''), 0, 120), $target, $action, $perm, $old !== null ? mb_substr($old, 0, 255) : null, $new !== null ? mb_substr($new, 0, 255) : null,
         $motif !== null ? mb_substr($motif, 0, 500) : null, $result, g_client_ip()]);
}
