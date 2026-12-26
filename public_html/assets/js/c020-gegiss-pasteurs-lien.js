/* GEGISS — c020 : lien entre le module « Affectation » et le Répertoire des pasteurs (module « Affectation Pasteur »).
   Principe : UNE SEULE information par pasteur. Le répertoire (db.pasteurs) est la fiche de référence.
   1) Une affectation faite dans le module « Affectation » (église) met aussitôt à jour la fiche du pasteur
      (poste, niveau, statut) et enregistre le mouvement (affectation ou mutation) dans l'historique.
   2) Le formulaire « Nouvelle affectation » propose tous les pasteurs enregistrés dans le répertoire.
   3) Un mouvement exécuté dans le répertoire propose d'ouvrir le module Affectation pré-rempli (le compte et les droits
      se transfèrent uniquement depuis le module Affectation).
   Additif : ne retire rien, aucune boîte de dialogue bloquante. */
(function () {
  'use strict';
  if (window.__c020) return; window.__c020 = 1;
  var Z = function (t) { return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DB = function () { try { return typeof db !== 'undefined' ? db : null; } catch (e) { return null; } };
  var srvOn = function () { try { return typeof window.__srvMode === 'function' && !!window.__srvMode() && !!window.GS && !!GS.srvApi; } catch (e) { return false; } };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  var uid = function (p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

  function reg() {
    var d = DB(); if (!d) return null;
    var r = d.pasteurs = d.pasteurs || {};
    r.pastors = r.pastors || []; r.movements = r.movements || []; r._lu = r._lu || {};
    return r;
  }
  /* si le répertoire n'a jamais été ouvert sur cet appareil, on récupère d'abord celui du serveur (évite les doublons) */
  function adopt() {
    var r = reg(); if (!r) return Promise.resolve(null);
    if (r.pastors.length || !srvOn()) return Promise.resolve(r);
    return GS.srvApi('pasteurs', 'load').then(function (x) {
      (x.pastors || []).forEach(function (o) { delete o._u; if (!r.pastors.some(function (p) { return p.id === o.id; })) r.pastors.push(o); });
      (x.movements || []).forEach(function (o) { delete o._u; if (!r.movements.some(function (m) { return m.id === o.id; })) r.movements.push(o); });
      return r;
    }).catch(function () { return r; });
  }
  function persist(ch) {
    var now = Date.now(), out = { pastors: [], movements: [] };
    ['pastors', 'movements'].forEach(function (c) {
      var seen = {};
      (ch[c] || []).forEach(function (o) { if (!o || seen[o.id]) return; seen[o.id] = 1; var x = JSON.parse(JSON.stringify(o)); x._u = now; out[c].push(x); });
    });
    try { if (typeof save === 'function') save(); } catch (e) {}
    if (srvOn() && (out.pastors.length || out.movements.length)) { try { GS.srvApi('pasteurs', 'push', out).catch(function () {}); } catch (e) {} }
  }
  function find(r, u, name, pid) {
    var p = null;
    if (pid) p = r.pastors.filter(function (x) { return x.id === pid; })[0];
    if (!p && u && u.id) p = r.pastors.filter(function (x) { return x.userId && x.userId === u.id; })[0];
    if (!p && name) p = r.pastors.filter(function (x) { return Z(x.name) === Z(name) && x.status !== 'archive'; })[0];
    return p || null;
  }
  function mv(p, dir, from, to, kind, note, t) {
    return { id: uid('m'), pastorId: p.id, pastorName: p.name, dir: dir, from: from || '', to: to || '', kind: kind, decidedBy: 'Module Affectation', ref: 'Module Affectation', decisionOn: t, effective: t, status: 'effectif', note: note || '', created: t, auto: true };
  }
  var OUT_STATUS = { 'Retraite': ['retraite', 'retraite'], 'Mission': ['mission', 'mission'], 'Discipline': ['suspendu', 'fin'], 'Fin de mandat': ['disponible', 'fin'], 'Transfert': ['disponible', 'retour'], 'Autre': ['disponible', 'retour'] };

  /* 1 ─ appelé par le module Affectation après chaque affectation enregistrée */
  window.__ggAffHook = function (a, outRec, nu, prevEgl, S) {
    if (!a || a.level !== 'eglise' || !nu) return;
    adopt().then(function (r) {
      if (!r) return;
      var to = String(a.structure || '').trim(), t = today(), ch = { pastors: [], movements: [] };
      var mot = (S && S.motif) || 'Transfert', note = ((S && S.note) || '').trim(), nt = mot + (note ? ' — ' + note : '');
      var p = find(r, nu, nu.nom, S && S.regPas);
      if (!p) {
        p = { id: uid('p'), name: nu.nom, sex: '', birth: '', phone: String(nu.tel || nu.phone || ''), email: String(nu.email || ''), ordination: '', rank: 'Pasteur', status: 'actif', church: '', level: 'eglise', entity: to, post: 'Pasteur', notes: 'Enregistré automatiquement depuis le module Affectation.', created: t, userId: nu.id };
        r.pastors.push(p);
      }
      var from = String(prevEgl || p.church || '').trim();
      var pend = r.movements.filter(function (m) { return m.pastorId === p.id && m.status === 'prevu' && m.dir === 'entrant' && Z(m.to) === Z(to); });
      if (pend.length) {
        pend.forEach(function (m) {
          m.status = 'effectif'; m.effective = m.effective || t; ch.movements.push(m);
          var l = m.link && r.movements.filter(function (x) { return x.id === m.link && x.status === 'prevu'; })[0];
          if (l) { l.status = 'effectif'; l.effective = l.effective || t; ch.movements.push(l); }
        });
      } else if (!r.movements.some(function (m) { return m.pastorId === p.id && m.dir === 'entrant' && m.status === 'effectif' && Z(m.to) === Z(to) && m.effective === t; })) {
        var kind = from && Z(from) !== Z(to) ? 'mutation' : 'affectation';
        var b = mv(p, 'entrant', kind === 'mutation' ? from : '', to, kind, nt, t);
        if (kind === 'mutation') { var s = mv(p, 'sortant', from, to, kind, nt, t); s.link = b.id; b.link = s.id; r.movements.push(s, b); ch.movements.push(s, b); }
        else { r.movements.push(b); ch.movements.push(b); }
      }
      p.church = to; p.entity = to; p.level = 'eglise'; p.status = 'actif'; p.userId = nu.id;
      if (!p.phone && (nu.tel || nu.phone)) p.phone = String(nu.tel || nu.phone);
      if (!p.email && nu.email) p.email = String(nu.email);
      ch.pastors.push(p);
      /* responsable sortant (s'il était pasteur) : sa fiche suit */
      if (outRec && outRec.id !== nu.id && String(outRec.role || '') === 'pasteur') {
        var q = find(r, outRec, outRec.nom);
        if (q && q.id !== p.id) {
          var os = OUT_STATUS[mot] || OUT_STATUS['Autre'];
          var qfrom = String(q.church || to).trim();
          if (!r.movements.some(function (m) { return m.pastorId === q.id && m.dir === 'sortant' && m.status === 'effectif' && m.effective === t && m.ref === 'Module Affectation'; })) {
            var sm = mv(q, 'sortant', qfrom, '', os[1], nt, t); r.movements.push(sm); ch.movements.push(sm);
          }
          if (!q.church || Z(q.church) === Z(to) || Z(q.church) === Z(qfrom)) { q.church = ''; q.entity = ''; q.level = ''; }
          q.status = os[0]; q.userId = q.userId || outRec.id; ch.pastors.push(q);
        }
      }
      persist(ch);
      try { if (typeof window.toast === 'function') window.toast('🕊️', 'Répertoire des pasteurs mis à jour', p.name + ' → ' + to + ' (fiche et historique synchronisés).'); } catch (e) {}
    });
  };

  /* 3 ─ appelé par le répertoire quand un mouvement entrant est exécuté */
  window.__ggAffSuggest = function (p, to) {
    try {
      var d = DB(); if (!d || !p || !to) return;
      var u = (d.users || []).filter(function (x) { return String(x.role || '') === 'pasteur' && ((p.userId && x.id === p.userId) || Z(x.nom) === Z(p.name)); })[0];
      if (!u || Z(u.eglise) === Z(to) || (u.blocked)) return;
      if (typeof window.toast !== 'function') return;
      window.toast('🧑‍💼', 'Appliquer dans le module Affectation', p.name + ' → ' + to + '. Cliquez ici : le compte et les droits se transfèrent depuis « Affectation ».', function () {
        var S = window.__v23S; if (!S) return;
        S.level = 'eglise'; S.struct = to; S.out = ''; S.outTouched = false; S.mode = 'exist'; S.exist = u.id; S.regPas = p.id; S.motif = 'Transfert';
        if (typeof window.go === 'function') window.go('affectation');
      });
    } catch (e) {}
  };

  /* 2 ─ le formulaire « Nouvelle affectation » retrouve tous les pasteurs du répertoire */
  function plug() {
    var f = document.getElementById('v23form'); if (!f) return;
    var S = window.__v23S; if (!S || S.level !== 'eglise') { var o = document.getElementById('gg_regbox'); if (o) o.remove(); return; }
    if (document.getElementById('gg_regbox')) return;
    var host = null; Array.prototype.forEach.call(f.querySelectorAll('.v23box'), function (bx) { var b = bx.querySelector('b'); if (b && /Nouveau responsable/.test(b.textContent)) host = bx; });
    if (!host) return;
    var r = reg(); if (!r) return;
    var build = function () {
      var P = (r.pastors || []).filter(function (p) { return p.status !== 'archive' && p.status !== 'decede'; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'fr'); });
      if (!P.length || document.getElementById('gg_regbox')) return;
      var d = DB(), users = (d && d.users) || [];
      var div = document.createElement('div'); div.id = 'gg_regbox'; div.style.cssText = 'margin:6px 0 8px;padding:8px;border:1px dashed #9db8c9;border-radius:10px;background:#f4f9fc';
      div.innerHTML = '<label style="margin:0">🕊️ Choisir dans le répertoire des pasteurs <small class=mut>(' + P.length + ' enregistré(s))</small></label><select id=gg_regsel><option value="">— Sélectionner un pasteur —</option>' +
        P.map(function (p) { var acc = users.some(function (x) { return String(x.role || '') === 'pasteur' && ((p.userId && x.id === p.userId) || Z(x.nom) === Z(p.name)); });
          return '<option value="' + E(p.id) + '"' + (S.regPas === p.id ? ' selected' : '') + '>' + E(p.name + ' — ' + (p.church || p.entity || 'sans poste') + (acc ? ' · compte existant' : ' · sans compte')) + '</option>'; }).join('') + '</select>' +
        '<small class=mut style="display:block;margin-top:4px">Le compte existant est sélectionné automatiquement ; sinon le nom est repris pour créer le compte.</small>';
      var anchor = host.querySelector('b'); anchor.parentNode.insertBefore(div, anchor.nextSibling);
      document.getElementById('gg_regsel').onchange = function () {
        var id = this.value; if (!id) { S.regPas = ''; return; }
        var p = (r.pastors || []).filter(function (x) { return x.id === id; })[0]; if (!p) return;
        S.regPas = id;
        var u = users.filter(function (x) { return String(x.role || '') === 'pasteur' && ((p.userId && x.id === p.userId) || Z(x.nom) === Z(p.name)); })[0];
        if (u) { S.mode = 'exist'; S.exist = u.id; }
        else { S.mode = 'new'; S.nom = p.name; if (!S.login) S.login = Z(p.name).replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, ''); }
        if (typeof window.v23Set === 'function') window.v23Set('regPas', id);
      };
    };
    adopt().then(build);
    build();
  }
  new MutationObserver(function () { if (document.getElementById('v23form')) plug(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
