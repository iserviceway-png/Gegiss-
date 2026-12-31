/* GEGISS c029 — consentement des visiteurs + comptage de visites sans cookie.
   Aucun comptage avant « Accepter ». Aucun cookie, aucune IP, aucun identifiant : seulement (jour, page) agrégé côté serveur.
   Choix mémorisé dans localStorage (clé gg_consent_v1). Lien « Confidentialité » toujours disponible. Arrêt d'urgence : window.GG_CONSENT_OFF=true. */
(function () {
  'use strict';
  if (window.GG_CONSENT_OFF) return;
  var KEY = 'gg_consent_v1', DAYKEY = 'gg_visit_day';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function pageName() {
    var p = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/i, '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return (p || 'index').slice(0, 60);
  }
  function count() {
    try {
      var today = new Date().toISOString().slice(0, 10) + ':' + pageName();
      if (sessionStorage.getItem(DAYKEY) === today) return;   // une fois par page et par session
      sessionStorage.setItem(DAYKEY, today);
    } catch (e) {}
    try {
      fetch('/api/visites.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: pageName() }), keepalive: true, credentials: 'omit' }).catch(function () {});
    } catch (e) {}
  }
  function css() {
    if (document.getElementById('ggCstCss')) return;
    var s = document.createElement('style'); s.id = 'ggCstCss';
    s.textContent = '#ggCst{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;max-width:560px;margin:0 auto;background:#fff;color:#1c2430;border:1px solid #c9d1dc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.18);padding:14px 16px;font:14px/1.45 system-ui,Arial,sans-serif}'
      + '#ggCst p{margin:0 0 10px}#ggCst a{color:#0b5cab}#ggCst .r{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}'
      + '#ggCst button{min-height:40px;padding:8px 16px;border-radius:6px;border:1px solid #0b5cab;background:#fff;color:#0b5cab;font:inherit;cursor:pointer}'
      + '#ggCst button.p{background:#0b5cab;color:#fff}#ggCst button:focus-visible{outline:3px solid #f0a500;outline-offset:2px}';
    document.head.appendChild(s);
  }
  function close() { var b = document.getElementById('ggCst'); if (b) b.remove(); }
  function banner() {
    if (document.getElementById('ggCst') || !document.body) return;
    css();
    var d = document.createElement('div'); d.id = 'ggCst'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Statistiques de visites');
    d.innerHTML = '<p>Avec votre accord, nous comptons les visites de manière anonyme (nombre de pages vues par jour). Aucun cookie, aucune adresse IP, aucun identifiant personnel n\'est enregistré. <a href="confidentialite.html">Politique de confidentialité</a></p>'
      + '<div class="r"><button type="button" data-v="no">Refuser</button><button type="button" class="p" data-v="yes">Accepter</button></div>';
    d.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return;
      set(v); close(); if (v === 'yes') count();
    });
    document.body.appendChild(d);
  }
  window.GGConsent = { reopen: function () { try { localStorage.removeItem(KEY); } catch (e) {} banner(); }, state: get };
  function init() {
    var c = get();
    if (c === 'yes') count(); else if (c !== 'no') banner();
    if (document.querySelectorAll('[data-gg-consent-reopen]').length) document.querySelectorAll('[data-gg-consent-reopen]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); window.GGConsent.reopen(); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
