<?php
declare(strict_types=1);

/**
 * GEGISS — contrôle des mesures disciplinaires (censure / radiation).
 * Un membre sous sanction n'exerce aucune charge : service du culte, chorale, direction d'un service, comité, ancien, moniteur, compte de gestion…
 * Utilisé par donnees.php (collections de charges) et users.php (comptes de gestion).
 */
function sx_norm($s): string
{
    $s = mb_strtolower(trim((string) $s), 'UTF-8');
    $s = strtr($s, ['é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','à'=>'a','â'=>'a','ä'=>'a','î'=>'i','ï'=>'i','ô'=>'o','ö'=>'o','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c']);
    return trim((string) preg_replace('/[^a-z0-9]+/', ' ', $s));
}

/** Noms (normalisés) des membres de l'église sous censure ou radiation → nom réel + statut. */
function sx_names(PDO $pdo, int $church): array
{
    $out = [];
    try {
        foreach (g_query($pdo, "SELECT full_name, status FROM members WHERE church_id = ? AND (status ILIKE 'cens%' OR status ILIKE 'radi%')", [$church])->fetchAll() as $r) {
            $k = sx_norm($r['full_name']);
            if ($k !== '') { $out[$k] = ['nom' => (string) $r['full_name'], 'statut' => preg_match('/^radi/i', (string) $r['status']) ? 'Radié' : 'Censuré']; }
        }
    } catch (Throwable $e) { error_log('[GEGISS] sx_names: ' . $e->getMessage()); }
    return $out;
}

/** Collections portant des charges → clés « nom de la personne » supplémentaires (en plus des clés de fonction reconnues partout). */
const SX_COLL = [
    'depts' => [], 'acts' => [], 'minperso' => [], 'depEv' => [], 'devAct' => [],
    'comite' => ['nom', 'membre', 'personne'], 'anciens' => ['nom', 'membre', 'personne'], 'affect' => ['nom', 'membre', 'personne'],
    'choChoristes' => ['nom', 'membre', 'choriste'], 'musChoeurs' => [], 'choList' => [], 'ecoClasses' => [],
    'gc_prog' => ['nom', 'membre', 'personne'], 'gc_resp' => ['nom', 'membre', 'personne'], 'gc_musique' => ['nom', 'membre', 'personne'],
    'gc_groupes' => [], 'gc_repet' => [], 'gc_pres' => ['nom', 'membre', 'personne'], 'gc_esMon' => ['nom', 'membre', 'personne'],
    'gc_events' => [], 'gc_logist' => [], 'gc_suivi' => [],
    'progSem' => [], 'progPas' => [], 'gcv' => [], 'visitesPast' => [], 'passations' => ['nom', 'membre', 'personne'],
];
const SX_KEYS = '/^(resp\w*|responsable\w*|chef\w*|dirigeant\w*|dirige\w*|moniteur\w*|directeur\w*|president\w*|vice\w*|secretaire\w*|tresorier\w*|diacre\w*|diaconesse\w*|ancien\w*|predicateur\w*|orateur\w*|officiant\w*|animateur\w*|titulaire\w*|chantre\w*|musicien\w*|pianiste\w*|organiste\w*|chorist\w*|charge\w*|fonction\w*|assure\w*|lecteur\w*|interprete\w*|presentateur\w*|intervenant\w*|leader\w*|coordinat\w*|conducteur\w*|directrice\w*|monitrice\w*|choeur\w*)$/i';

/** Cherche, dans un enregistrement, un nom sous sanction placé dans un champ de charge. Retourne [champ, nom, statut] ou null. */
function sx_find($data, array $names, array $extra = [], array $skip = [], string $key = '', bool $in = false): ?array
{
    if (!$names) { return null; }
    if (is_array($data)) {
        foreach ($data as $k => $v) {
            $ks = (string) $k;
            $isK = !is_int($k) && (preg_match(SX_KEYS, sx_norm($ks) === '' ? '' : str_replace(' ', '', sx_norm($ks))) || in_array($ks, $extra, true));
            $r = sx_find($v, $names, $extra, $skip, is_int($k) ? $key : $ks, $in || $isK);
            if ($r) { return $r; }
        }
        return null;
    }
    if (!$in || !is_string($data) || $data === '' || strlen($data) > 400) { return null; }
    foreach (preg_split('/[,;\/\n]+|\s+et\s+/u', $data) as $p) {
        $n = sx_norm($p);
        if ($n !== '' && isset($names[$n]) && !in_array($key . '|' . $n, $skip, true)) { return [$key, $names[$n]['nom'], $names[$n]['statut']]; }
    }
    return null;
}

/** Liste « champ|nom » des sanctionnés déjà présents dans un ancien enregistrement (on ne bloque que les NOUVELLES attributions). */
function sx_hits($data, array $names, array $extra = []): array
{
    $out = []; $skip = [];
    for ($i = 0; $i < 20; $i++) {
        $r = sx_find($data, $names, $extra, $skip);
        if (!$r) { break; }
        $skip[] = $r[0] . '|' . sx_norm($r[1]); $out[] = $r[0] . '|' . sx_norm($r[1]);
    }
    return $out;
}

/** Lève une erreur 422 si l'enregistrement attribue une charge à un membre sous sanction (nouvelle attribution seulement). */
function sx_guard(PDO $pdo, int $church, string $coll, array $new, ?array $old): void
{
    if (!isset(SX_COLL[$coll])) { return; }
    $names = sx_names($pdo, $church);
    if (!$names) { return; }
    $extra = SX_COLL[$coll];
    $skip = $old ? sx_hits($old, $names, $extra) : [];
    $r = sx_find($new, $names, $extra, $skip);
    if ($r) { throw new DnError('Sanction disciplinaire : « ' . $r[1] . ' » est ' . ($r[2] === 'Radié' ? 'radié(e)' : 'censuré(e)') . ' ; aucune fonction ou charge ne peut lui être confiée.', 422); }
}

/** Même contrôle pour un compte de gestion (nom complet). Retourne le message d'erreur ou null. */
function sx_user_name(PDO $pdo, int $church, string $name): ?string
{
    $n = sx_norm($name);
    if ($n === '') { return null; }
    $names = sx_names($pdo, $church);
    if (!isset($names[$n])) { return null; }
    return 'Sanction disciplinaire : « ' . $names[$n]['nom'] . ' » est ' . ($names[$n]['statut'] === 'Radié' ? 'radié(e)' : 'censuré(e)') . ' ; aucun compte de gestion ne peut lui être attribué.';
}
