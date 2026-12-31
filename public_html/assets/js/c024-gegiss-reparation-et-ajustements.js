/* GEGISS c024 — auto-réparation intelligente avec rapport ; activités des départements ; bouton « Églises et demandes » dans le menu ;
   espacement GEGISS Pay / notifications ; champs TURN sans remplissage automatique. Ajout seulement : rien n'est supprimé. */
(function () {
  'use strict';
  if (window.__gg_c024) return; window.__gg_c024 = 1;
  var ME = function () { try { return typeof me !== 'undefined' ? me : null; } catch (e) { return null; } };
  var DBX = function () { try { return typeof db !== 'undefined' ? db : null; } catch (e) { return null; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nz = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); };
  var toast = function (t) {
    try { if (typeof window.toast === 'function') return window.toast(t); } catch (e) {}
    var e = document.createElement('div'); e.textContent = t; e.setAttribute('role', 'status');
    e.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14243b;color:#fff;padding:10px 16px;border-radius:10px;z-index:2147483000;font-size:14px;max-width:92vw';
    document.body.appendChild(e); setTimeout(function () { e.remove(); }, 5000);
  };
  var isStaff = function () { var u = ME(); return !!(u && (u.sup || u.role === 'admin' || u.role === 'pasteur' || u.role === 'secretaire')); };

  /* ── 1. Espacement : GEGISS Pay / cloche de notifications / sélecteur d'église ── */
  var st = document.createElement('style');
  st.textContent = '#gpay_fab{bottom:16px!important;right:14px!important}#gBell{bottom:112px!important;right:14px!important}#geglBox{bottom:172px!important}#ggeBtn{display:none!important}' +
    '@media (max-width:600px){#gpay_fab{bottom:12px!important;right:10px!important}#gBell{bottom:104px!important;right:12px!important}#geglBox{bottom:164px!important}}' +
    '#ggHealPan{position:fixed;inset:0;background:#0008;z-index:2147483200;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto}#ggHealPan .box{background:#fff;color:#1d2733;border-radius:14px;max-width:760px;width:100%;padding:18px;font:14px/1.5 system-ui,sans-serif}' +
    '#ggHealPan h3{margin:0 0 6px}#ggHealPan .ok{color:#1d7a4d}#ggHealPan .wa{color:#a86a00}#ggHealPan li{margin:4px 0}#ggHealPan button{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}#ggHealPan button.pri{background:#14243b;color:#fff;border-color:#14243b}';
  document.head.appendChild(st);

  /* ── 2. Menu général : « Églises et demandes » (ex-bouton flottant) ── */
  function navSync() {
    var nav = document.getElementById('nav'); if (!nav) return;
    var b = document.getElementById('ggeBtn'), a = document.getElementById('ggeNav');
    if (!b) { if (a) a.remove(); return; }
    if (!a) {
      a = document.createElement('a'); a.id = 'ggeNav'; a.style.cursor = 'pointer';
      a.onclick = function () { var x = document.getElementById('ggeBtn'); if (x) x.click(); if (innerWidth < 800) { nav.classList.remove('on'); document.body.classList.remove('mo'); } };
      var who = nav.querySelector('.who'); if (who && who.nextSibling) nav.insertBefore(a, who.nextSibling); else nav.insertBefore(a, nav.firstChild);
    }
    if (a.textContent !== 'Églises et demandes') a.textContent = 'Églises et demandes';
    var mm = /\((\d+)/.exec(b.textContent || ''), nn = mm ? mm[1] : '0'; if (a.getAttribute('data-n') !== nn) a.setAttribute('data-n', nn);
  }
  function healNav() {
    var nav = document.getElementById('nav'); if (!nav) return;
    var a = document.getElementById('ggHealNav');
    if (!isStaff()) { if (a) a.remove(); return; }
    if (!a) {
      a = document.createElement('a'); a.id = 'ggHealNav'; a.style.cursor = 'pointer'; a.textContent = 'Auto-r\u00E9paration';
      a.onclick = function () { GGHeal.show(true); if (innerWidth < 800) { nav.classList.remove('on'); document.body.classList.remove('mo'); } };
      var who = nav.querySelector('.who'); if (who && who.nextSibling) nav.insertBefore(a, who.nextSibling); else nav.insertBefore(a, nav.firstChild);
    }
  }

  /* ── 3. Activités des départements : le module « Activités » alimente l'onglet du département ── */
  function depName() { var h = document.querySelector('#main h2'); return h ? h.textContent.replace(/^[^A-Za-z\u00C0-\u00FF0-9]+/, '').trim() : ''; }
  function depBlock() {
    var s = window._dep, d = DBX(); if (!s || s.tab !== 'ev' || !d) return;
    var main = document.getElementById('main'); if (!main || main.querySelector('#ggDepActs')) return;
    var nm = nz(depName()), key = nz(s.k), mine = nz(typeof curEgl === 'function' ? curEgl() : '');
    var L = (d.acts || []).filter(function (a) { var x = nz(a.dept); return a && (x === nm || x === key) && (!a.egl || !mine || nz(a.egl) === mine); }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var f = function (v) { return v ? esc(String(v)) : '\u2014'; };
    var html = '<div class="card" id="ggDepActs"><h3>Activit\u00E9s enregistr\u00E9es dans le module Activit\u00E9s</h3>' + (L.length ? '<div class="tw"><table><tr><th>Date</th><th>Activit\u00E9</th><th>Lieu</th><th>Responsable</th><th>Plan d\u2019action</th><th>\u00C9tat</th></tr>' +
      L.map(function (a) { return '<tr><td>' + f(a.date) + '</td><td><b>' + f(a.nom) + '</b></td><td>' + f(a.lieu) + '</td><td>' + f(a.resp) + '</td><td>' + f(a.plan) + '</td><td>' + f(a.etat) + '</td></tr>'; }).join('') + '</table></div>' : '<p class="mut">Aucune activit\u00E9 enregistr\u00E9e pour ce d\u00E9partement dans le module Activit\u00E9s.</p>') + '</div>';
    var cards = main.querySelectorAll('.card'), anchor = null;
    cards.forEach(function (c) { if (/Collaboration avec la f/.test(c.textContent)) anchor = c; });
    if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else main.insertAdjacentHTML('beforeend', html);
  }
  function wrapDep() {
    if (typeof window.depRender !== 'function' || window.depRender.__gg24) return;
    var o = window.depRender, w = function () { var r = o.apply(this, arguments); try { depBlock(); } catch (e) {} return r; };
    Object.keys(o).forEach(function (k) { try { w[k] = o[k]; } catch (e) {} }); w.__gg24 = 1; window.depRender = w;
  }

  /* ── 4. Champs TURN : pas de remplissage automatique du navigateur ── */
  function turnFields() {
    ['v31tu', 'v31tn', 'v31tc'].forEach(function (id) {
      var el = document.getElementById(id); if (!el || el.__gg24) return; el.__gg24 = 1;
      el.setAttribute('autocomplete', id === 'v31tc' ? 'new-password' : 'off'); el.setAttribute('name', 'turn_' + id + '_' + Math.random().toString(36).slice(2, 6));
      var u = ME(); if (id === 'v31tn' && u && el.value && nz(el.value) === nz(u.login)) el.value = '';
      if (id === 'v31tc' && el.value && !el.dataset.saved) { /* mot de passe de connexion injecté par le navigateur : on le vide */ var t = (DBX() || {}).set; if (!t || !t.turn || t.turn.cred !== el.value) el.value = ''; }
    });
  }

  /* ── 5. Auto-réparation intelligente ── */
  var errs = [];
  window.addEventListener('error', function (e) { try { errs.push({ m: String(e.message || '').slice(0, 160), f: String(e.filename || '').split('/').pop(), t: Date.now() }); if (errs.length > 30) errs.shift(); } catch (x) {} });
  var LKEY = 'gg_heal_log';
  function readLog() { try { return JSON.parse(localStorage.getItem(LKEY) || '[]'); } catch (e) { return []; } }
  function writeLog(r) { try { var L = readLog(); L.unshift(r); localStorage.setItem(LKEY, JSON.stringify(L.slice(0, 20))); } catch (e) {} }

  function analyse(apply) {
    var d = DBX(), R = { at: new Date().toISOString(), fixed: [], attention: [] };
    if (!d) return R;
    var fix = function (t, n, detail) { if (n) R.fixed.push({ t: t, n: n, d: detail || '' }); };
    var att = function (t, detail, advice) { R.attention.push({ t: t, d: detail, a: advice || '' }); };
    var changed = false;
    /* a) doublons de membres */
    try { if (apply && typeof window.__ggDedupeMembres === 'function') { var n0 = window.__ggDedupeMembres(true); fix('Doublons de membres fusionn\u00E9s (copies gard\u00E9es en Corbeille)', n0); if (n0) changed = true; } } catch (e) {}
    /* b) espaces superflus dans les noms */
    var tr = 0;
    ['membres', 'users', 'depts', 'acts'].forEach(function (c) { (d[c] || []).forEach(function (o) { if (!o) return; ['nom', 'dept', 'resp', 'lieu'].forEach(function (k) { if (typeof o[k] === 'string' && o[k] !== o[k].replace(/\s+/g, ' ').trim()) { if (apply) o[k] = o[k].replace(/\s+/g, ' ').trim(); tr++; } }); }); });
    if (tr) { fix('Noms avec espaces superflus nettoy\u00E9s', tr); changed = true; }
    /* c) fiches sans identifiant */
    var noid = 0;
    Object.keys(d).forEach(function (c) { if (!Array.isArray(d[c]) || c === 'logs' || c === 'trash') return; d[c].forEach(function (o) { if (o && typeof o === 'object' && !Array.isArray(o) && (o.id === undefined || o.id === '' || o.id === null) && 'nom' in o) { if (apply) o.id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); noid++; } }); });
    if (noid) { fix('Fiches sans identifiant r\u00E9par\u00E9es', noid); changed = true; }
    /* d) \u00E2ge recalcul\u00E9 depuis la date de bapt\u00EAme */
    try { if (typeof ageFromBapt === 'function') { var ag = 0; (d.membres || []).forEach(function (m) { if (m && m.bapt) { var a = String(ageFromBapt(m.bapt)); if (a !== '' && a !== 'NaN' && String(m.age) !== a) { if (apply) m.age = a; ag++; } } }); if (ag) { fix('\u00C2ges des membres recalcul\u00E9s', ag); changed = true; } } } catch (e) {}
    /* e) r\u00E9f\u00E9rences cass\u00E9es */
    var ids = {}; (d.membres || []).forEach(function (m) { ids[String(m.id)] = 1; });
    var orph = (d.comite || []).filter(function (c) { return c && c.mid && !ids[String(c.mid)]; });
    if (orph.length) att(orph.length + ' mandat(s) du comit\u00E9 li\u00E9(s) \u00E0 un membre introuvable', 'Module Membres du comit\u00E9', 'Rouvrez chaque mandat et choisissez de nouveau le membre.');
    var dn = {}; (d.depts || []).forEach(function (x) { dn[nz(x.nom)] = 1; });
    var nod = {}; (d.acts || []).forEach(function (a) { if (a && a.dept && !dn[nz(a.dept)]) nod[a.dept] = 1; });
    if (Object.keys(nod).length) att('Activit\u00E9s li\u00E9es \u00E0 des d\u00E9partements inexistants : ' + Object.keys(nod).join(', '), 'Module Activit\u00E9s', 'Cr\u00E9ez le d\u00E9partement dans le menu D\u00E9partements.');
    var badm = 0; ['finance', 'camp'].forEach(function (c) { (d[c] || []).forEach(function (o) { if (o && o.montant !== undefined && !(+o.montant >= 0)) badm++; }); });
    if (badm) att(badm + ' op\u00E9ration(s) financi\u00E8re(s) au montant invalide', 'Finance', 'Ouvrez les lignes concern\u00E9es et corrigez le montant (non modifi\u00E9 automatiquement : argent).');
    /* f) alertes de s\u00E9curit\u00E9 (24 h) : on acquitte les b\u00E9nignes, on d\u00E9taille les autres */
    var since = Date.now() - 864e5, rx = /tentative|bloqu|refus|echec|\u00E9chec|sanction|violation|non autoris/i, byU = {}, rest = { bloq: 0, refus: 0, autre: 0 }, ack = 0, ex = [];
    (d.logs || []).forEach(function (l) { if (l && (l.ts || 0) >= since && !l.ack && rx.test(String(l.a || ''))) { var u = String(l.u || l.who || ''), a = String(l.a || ''); if (/tentative/i.test(a) && !/bloqu/i.test(a)) { (byU[u] = byU[u] || []).push(l); } else if (/r\u00E9seau|reseau|network|timeout|tls|synchro/i.test(a)) { if (apply) l.ack = 1; ack++; } else if (/bloqu/i.test(a)) { rest.bloq++; if (ex.length < 3) ex.push(a); } else if (/refus|non autoris|violation/i.test(a)) { rest.refus++; if (ex.length < 3) ex.push(a); } else { rest.autre++; } } });
    Object.keys(byU).forEach(function (u) { if (byU[u].length < 5) { byU[u].forEach(function (l) { if (apply) l.ack = 1; ack++; }); } else att('\u00C9checs de connexion r\u00E9p\u00E9t\u00E9s (' + byU[u].length + ') pour le compte \u00AB ' + (u || 'inconnu') + ' \u00BB', 'S\u00E9curit\u00E9', 'V\u00E9rifiez qu\u2019il s\u2019agit bien de l\u2019utilisateur ; sinon bloquez le compte et changez son mot de passe.'); });
    if (ack) { fix('Alertes b\u00E9nignes acquitt\u00E9es (\u00E9checs isol\u00E9s, r\u00E9seau)', ack); changed = true; }
    if (rest.bloq) att(rest.bloq + ' alerte(s) de compte bloqu\u00E9', 'S\u00E9curit\u00E9 : ' + ex.join(' | '), 'Contr\u00F4lez l\u2019origine, puis d\u00E9bloquez le compte dans Utilisateurs si c\u2019est l\u00E9gitime.');
    if (rest.refus) att(rest.refus + ' acc\u00E8s refus\u00E9(s) / non autoris\u00E9(s)', 'S\u00E9curit\u00E9', 'Quelqu\u2019un a tent\u00E9 une action sans le droit : v\u00E9rifiez ses droits dans Utilisateurs.');
    if (rest.autre) att(rest.autre + ' autre(s) alerte(s) \u00E0 examiner', 'S\u00E9curit\u00E9', 'Consultez le module Alertes de s\u00E9curit\u00E9.');
    /* g) erreurs de programme observ\u00E9es sur cet \u00E9cran */
    if (errs.length) { var g = {}; errs.forEach(function (e) { var k = e.m + ' (' + e.f + ')'; g[k] = (g[k] || 0) + 1; }); att(errs.length + ' erreur(s) d\u2019affichage observ\u00E9e(s)', Object.keys(g).slice(0, 3).join(' | '), 'Rechargez avec Ctrl+Maj+R ; si cela revient, envoyez-moi cette ligne.'); }
    if (changed && apply) { try { if (typeof save === 'function') save(); } catch (e) {} }
    return R;
  }
  function panel(R, manual) {
    var old = document.getElementById('ggHealPan'); if (old) old.remove();
    var p = document.createElement('div'); p.id = 'ggHealPan';
    var okN = R.fixed.reduce(function (n, x) { return n + x.n; }, 0);
    p.innerHTML = '<div class="box" role="dialog" aria-label="Rapport d\u2019auto-r\u00E9paration"><h3>Rapport d\u2019auto-r\u00E9paration</h3><p class="mut">Analyse du ' + esc(new Date(R.at).toLocaleString('fr-FR')) + '</p>' +
      '<h4 class="ok">Corrig\u00E9 automatiquement (' + okN + ')</h4>' + (R.fixed.length ? '<ul>' + R.fixed.map(function (x) { return '<li><b>' + x.n + '</b> \u2014 ' + esc(x.t) + '</li>'; }).join('') + '</ul>' : '<p>Rien \u00E0 corriger : les donn\u00E9es sont saines.</p>') +
      '<h4 class="wa">\u00C0 votre attention (' + R.attention.length + ')</h4>' + (R.attention.length ? '<ul>' + R.attention.map(function (x) { return '<li><b>' + esc(x.t) + '</b><br><small>' + esc(x.d) + (x.a ? ' \u2014 <i>' + esc(x.a) + '</i>' : '') + '</small></li>'; }).join('') + '</ul>' : '<p>Aucun probl\u00E8me restant.</p>') +
      '<p><small>Ce que la r\u00E9paration ne fait jamais : supprimer d\u00E9finitivement une fiche, modifier un montant, d\u00E9bloquer un compte ou changer un mot de passe. Les copies fusionn\u00E9es vont en Corbeille.</small></p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pri" id="ggHealAgain">Relancer l\u2019analyse</button><button id="ggHealHist">Historique</button><button id="ggHealClose">Fermer</button></div><div id="ggHealH"></div></div>';
    document.body.appendChild(p);
    p.querySelector('#ggHealClose').onclick = function () { p.remove(); };
    p.querySelector('#ggHealAgain').onclick = function () { GGHeal.show(true); };
    p.querySelector('#ggHealHist').onclick = function () { var L = readLog(); p.querySelector('#ggHealH').innerHTML = '<ul>' + (L.map(function (r) { return '<li>' + esc(new Date(r.at).toLocaleString('fr-FR')) + ' \u2014 ' + r.fixed.reduce(function (n, x) { return n + x.n; }, 0) + ' corrig\u00E9(s), ' + r.attention.length + ' \u00E0 voir</li>'; }).join('') || '<li>Aucun historique.</li>') + '</ul>'; };
    p.addEventListener('click', function (e) { if (e.target === p) p.remove(); });
  }
  var GGHeal = window.GGHeal = {
    run: function (silent) {
      var R = analyse(true); writeLog(R);
      if (!silent) panel(R, true);
      else { var n = R.fixed.reduce(function (a, x) { return a + x.n; }, 0); if (n) { toast('' + n + ' probl\u00E8me(s) corrig\u00E9(s) automatiquement \u2014 menu Auto-r\u00E9paration pour le rapport.'); } }
      return R;
    },
    show: function () { return GGHeal.run(false); }
  };
  function mcBtn() {
    var c = document.querySelector('#pxmc .mctl'); if (!c || c.querySelector('#ggHealMc')) return;
    var b = document.createElement('button'); b.id = 'ggHealMc'; b.className = 'mcbn'; b.title = 'R\u00E9parer automatiquement et afficher le rapport'; b.textContent = 'R\u00E9parer'; b.onclick = function () { GGHeal.show(); setTimeout(function () { try { if (window.PXMC && PXMC.refresh) PXMC.refresh(); else if (typeof go === 'function') go('superadmin'); } catch (e) {} }, 300); };
    c.insertBefore(b, c.firstChild);
  }

  var n = 0;
  var tick = function () { try { navSync(); healNav(); wrapDep(); turnFields(); mcBtn(); } catch (e) {} };
  try { new MutationObserver(function () { tick(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  var t = setInterval(function () { tick(); if (++n > 300) clearInterval(t); }, 1000);
  var first = setInterval(function () { if (ME() && DBX() && isStaff()) { clearInterval(first); setTimeout(function () { GGHeal.run(true); }, 8000); } }, 3000);
  setInterval(function () { if (ME() && isStaff()) GGHeal.run(true); }, 6 * 3600 * 1000);
})();
