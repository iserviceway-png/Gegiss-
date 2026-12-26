/* GEGISS c026 — stabilisation : messages d'erreur de synchronisation non bloquants, relecture automatique depuis le serveur,
   et fin des faux « action non aboutie ». Ne modifie, ne déplace et ne supprime rien. */
(function () {
  'use strict';
  if (window.__gg026) return; window.__gg026 = 1;
  var last = {}, lastSync = 0;
  function toast(t) {
    try {
      var b = document.getElementById('gg_syncnote');
      if (!b) { b = document.createElement('div'); b.id = 'gg_syncnote'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);max-width:min(92vw,520px);background:#1b2a3d;color:#fff;padding:10px 16px;border-radius:10px;font:14px/1.4 system-ui,sans-serif;z-index:2147483000;box-shadow:0 6px 24px rgba(0,0,0,.25)'; document.body.appendChild(b); }
      b.textContent = t; b.style.display = 'block'; clearTimeout(b._t); b._t = setTimeout(function () { b.style.display = 'none'; }, 7000);
    } catch (e) {}
  }
  function resync() {
    var n = Date.now(); if (n - lastSync < 60000) return; lastSync = n;
    try { if (window.__srv && typeof window.__srv.resync === 'function') window.__srv.resync(); } catch (e) {}
  }
  var RULES = [
    [/modification\(s\) de membre (refus|non enregistr)/i, 'Une fiche membre a été mise à jour ailleurs : la version du serveur a été reprise.', 1, 90000],
    [/enregistrement refus/i, 'Enregistrement non pris en compte : la liste a été relue depuis le serveur.', 1, 60000],
    [/fiche introuvable|membre introuvable/i, 'Cette fiche n’existe plus sur le serveur : la liste a été actualisée.', 1, 45000],
    [/doublon bloqu/i, 'Cette fiche existe déjà dans l’église : elle n’a pas été ajoutée (gardée à part, rien n’est perdu).', 0, 30000],
    [/serveur injoignable/i, 'Connexion au serveur interrompue : vos modifications seront renvoyées automatiquement.', 0, 60000]
  ];
  function wrap() {
    var base = window.alert; if (typeof base !== 'function' || base.__gg026) return;
    var f = function (m) {
      var s = String(m == null ? '' : m);
      for (var i = 0; i < RULES.length; i++) {
        if (RULES[i][0].test(s)) {
          var k = 'r' + i, n = Date.now();
          if (!last[k] || n - last[k] > RULES[i][3]) { last[k] = n; toast(RULES[i][1]); }
          if (RULES[i][2]) resync();
          return;
        }
      }
      return base.apply(this, arguments);
    };
    f.__gg026 = 1; window.alert = f;
  }
  wrap(); var n = 0, iv = setInterval(function () { wrap(); if (++n > 30) clearInterval(iv); }, 1500);
})();
