/* GEGISS c023 — (1) fusion des doublons de membres (base + formulaire) ; (2) formulaires de connexion masqués.
   Rien n'est supprimé du code : les formulaires sont seulement cachés (pour les réafficher : localStorage gg_show_hidden_forms = 1).
   Les fiches en double vont à la Corbeille (restaurables). */
(function () {
  'use strict';
  if (window.__gg_c023) return; window.__gg_c023 = 1;
  var ME = function () { try { return typeof me !== 'undefined' ? me : null; } catch (e) { return null; } };
  var DBX = function () { try { return typeof db !== 'undefined' ? db : null; } catch (e) { return null; } };
  var nz = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var nameKey = function (s) { return nz(s).split(/[^a-z0-9]+/).filter(Boolean).sort().join(' '); };
  var tel9 = function (s) { return String(s || '').replace(/\D+/g, '').slice(-9); };
  var toastMsg = function (t) {
    try { if (typeof window.toast === 'function') return window.toast(t); } catch (e) {}
    var e = document.createElement('div'); e.textContent = t; e.setAttribute('role', 'status');
    e.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14243b;color:#fff;padding:10px 16px;border-radius:10px;z-index:99999;font-size:14px;max-width:92vw';
    document.body.appendChild(e); setTimeout(function () { e.remove(); }, 4500);
  };
  var skipSt = function (m) { return /^(transf[eé]r[eé]|radi[eé]|d[eé]c[eé]d)/i.test(String(m.statut || '')); };
  function same(a, b) {
    if (nameKey(a.nom) !== nameKey(b.nom) || nameKey(a.nom) === '') return false;
    if (nz(a.egl || '') !== nz(b.egl || '')) return false;
    var ta = tel9(a.tel), tb = tel9(b.tel);
    if (ta.length >= 8 && tb.length >= 8) return ta === tb;
    if (ta.length < 8 && tb.length < 8) return !!(a.bapt && a.bapt === b.bapt);
    return false;
  }
  var score = function (m) { var n = 0; for (var k in m) { if (m[k] !== '' && m[k] != null) n++; } return n; };

  /* ── Fusion locale ── */
  function dedupeLocal(silent) {
    var d = DBX(); if (!d || !Array.isArray(d.membres) || d.membres.length < 2) return 0;
    var L = d.membres, drop = [], used = {};
    for (var i = 0; i < L.length; i++) {
      if (used[i] || !L[i] || skipSt(L[i])) continue;
      var grp = [i];
      for (var j = i + 1; j < L.length; j++) { if (!used[j] && L[j] && !skipSt(L[j]) && same(L[i], L[j])) { grp.push(j); used[j] = 1; } }
      if (grp.length < 2) continue;
      grp.sort(function (a, b) { return (score(L[b]) - score(L[a])) || (a - b); });
      var keep = L[grp[0]];
      for (var g = 1; g < grp.length; g++) {
        var dup = L[grp[g]];
        for (var k in dup) { if ((keep[k] === '' || keep[k] == null) && dup[k] !== '' && dup[k] != null && k !== 'id') keep[k] = dup[k]; }
        Object.keys(d).forEach(function (col) {
          if (col === 'membres' || col === 'trash' || !Array.isArray(d[col])) return;
          d[col].forEach(function (o) { if (o && typeof o === 'object') ['mid', 'membreId', 'memberId', 'mbId'].forEach(function (f) { if (o[f] != null && String(o[f]) === String(dup.id)) o[f] = keep.id; }); });
        });
        drop.push(grp[g]);
        d.trash = Array.isArray(d.trash) ? d.trash : [];
        d.trash.push({ t: new Date().toISOString(), c: 'membres', r: dup, why: 'doublon fusionné' });
      }
    }
    if (!drop.length) return 0;
    var set = {}; drop.forEach(function (x) { set[x] = 1; });
    d.membres = L.filter(function (_, idx) { return !set[idx]; });
    try { if (typeof save === 'function') save(); } catch (e) {}
    if (!silent) toastMsg(drop.length + ' doublon(s) de membres fusionné(s).');
    try { var u = ME(); if (u && typeof cur !== 'undefined' && cur === 'membres' && typeof go === 'function') go('membres'); } catch (e) {}
    return drop.length;
  }
  window.__ggDedupeMembres = dedupeLocal;

  /* ── Fusion côté serveur (super administrateur) ── */
  var srvDone = false;
  function dedupeServer() {
    var u = ME(); if (srvDone || !u || !u.sup) return Promise.resolve();
    if (!(window.GS && GS.srvApi && (typeof window.__srvMode !== 'function' || window.__srvMode()))) return Promise.resolve();
    srvDone = true;
    return GS.srvApi('membres', 'dedupe', { apply: 1 }).then(function (r) { if (r && r.supprimes) toastMsg(r.supprimes + ' doublon(s) supprimé(s) de la base du serveur.'); }).catch(function () { srvDone = false; });
  }

  /* ── Formulaire : même personne (nom dans n'importe quel ordre + téléphone) refusée ── */
  function wrapSv() {
    if (typeof window.sv !== 'function' || window.sv.__gg23) return;
    var o = window.sv;
    var w = function (m, id) {
      try {
        if (m === 'membres' && !id) {
          var nom = (document.getElementById('f_nom') || {}).value || '', tel = (document.getElementById('f_tel') || {}).value || '';
          var cand = { nom: nom, tel: tel, egl: (typeof curEgl === 'function' ? curEgl() : ''), bapt: (document.getElementById('f_bapt') || {}).value || '' };
          var d = DBX(), dup = d && (d.membres || []).find(function (x) { return !skipSt(x) && same(cand, { nom: x.nom, tel: x.tel, egl: x.egl || cand.egl, bapt: x.bapt }); });
          if (dup) { toastMsg('Ce membre existe déjà : « ' + dup.nom + ' ». Ouvrez sa fiche pour la modifier (doublon refusé).'); return; }
        }
      } catch (e) {}
      return o.apply(this, arguments);
    };
    Object.keys(o).forEach(function (k) { try { w[k] = o[k]; } catch (e) {} });
    w.__gg23 = 1; window.sv = w;
  }

  /* ── Formulaires masqués ── */
  var showHidden = false; try { showHidden = localStorage.getItem('gg_show_hidden_forms') === '1'; } catch (e) {}
  function hide(el) { if (!el || el.getAttribute('data-gg-hid')) return; el.setAttribute('data-gg-hid', '1'); el.setAttribute('aria-hidden', 'true'); el.style.setProperty('display', 'none', 'important'); }
  function sweep() {
    if (showHidden) return;
    ['v46chl', 'ggeLk'].forEach(function (id) { var b = document.getElementById(id); if (b) hide(b.closest('p') || b); });
    hide(document.getElementById('rlBox'));
    document.querySelectorAll('button[onclick="memberUI()"]').forEach(function (b) { if (/Je suis membre/i.test(b.textContent)) hide(b.closest('p') || b); });
    var r = document.getElementById('root'), h = r && r.querySelector('.login .card h2');
    if (h && /Espace Chorale|Mon espace membre/.test(h.textContent) && !window.__gg23back) {
      window.__gg23back = 1; setTimeout(function () { window.__gg23back = 0; try { if (typeof loginUI === 'function' && !ME()) loginUI(); } catch (e) {} }, 0);
    }
    var ov = document.getElementById('ggeDem'); if (ov && /Demander la cr/.test(ov.textContent)) hide(ov);
  }
  var n = 0;
  var mo = null;
  try { mo = new MutationObserver(function () { sweep(); }); mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  var t = setInterval(function () { try { sweep(); wrapSv(); } catch (e) {} if (++n > 200) clearInterval(t); }, 700);
  setTimeout(function () { var u = ME(); (u && u.sup ? dedupeServer() : Promise.resolve()).then(function () { dedupeLocal(false); }); }, 5000);
  setInterval(function () { if (ME()) { try { dedupeLocal(true); } catch (e) {} dedupeServer(); } }, 20000);
  document.addEventListener('DOMContentLoaded', sweep);
})();
