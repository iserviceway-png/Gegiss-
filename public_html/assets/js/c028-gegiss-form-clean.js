/* GEGISS c028 — nettoyage des formulaires après un enregistrement réussi (nouvelle version du module).
   Après un POST de création réussi vers /api/… (sans identifiant existant), les champs du formulaire ou de la fenêtre d'origine sont vidés.
   Ignorés : champs cachés, champs de recherche/filtre, [data-no-autoclear]/[data-keep], échecs (ok:false), PUT/PATCH/DELETE, auth/clef/csp-report/health/visites/webhooks.
   Arrêt d'urgence : window.GG_FORM_CLEAN_OFF=true. */
(function () {
  'use strict';
  if (window.GG_FORM_CLEAN_OFF || !window.fetch) return;
  var CREATE = /^(|add|create|new|save|insert|register|enregistrer|ajout|ajouter|submit|send|declare|initiate|post)([_-].*)?$/i;
  var SKIP_URL = /\/api\/(auth|clef|csp-report|health|visites|momo_webhook|fed_auth)\.php/i;
  var SKIP_NAME = /^(q|s|search|recherche|filtre|filter|tri|sort|page|limit|lang|theme)$/i;
  var lastTarget = null, lastTime = 0;
  document.addEventListener('submit', function (e) { lastTarget = e.target; lastTime = Date.now(); }, true);
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button,input[type=submit],[role=button]');
    if (b) { lastTarget = b.form || b.closest('form,[role=dialog],.modal,dialog') || lastTarget; lastTime = Date.now(); }
  }, true);
  function clearBox(box) {
    if (!box || !box.querySelectorAll) return;
    box.querySelectorAll('input,textarea,select').forEach(function (el) {
      var t = (el.type || '').toLowerCase();
      if (t === 'hidden' || t === 'button' || t === 'submit' || t === 'reset' || t === 'file' && false) return;
      if (el.hasAttribute('data-no-autoclear') || el.hasAttribute('data-keep') || (el.closest && el.closest('[data-no-autoclear],[data-keep]'))) return;
      if (SKIP_NAME.test(el.name || '') || SKIP_NAME.test(el.id || '') || t === 'search') return;
      if (t === 'checkbox' || t === 'radio') el.checked = false;
      else if (el.tagName === 'SELECT') el.selectedIndex = 0;
      else el.value = '';
      try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) {}
    });
  }
  var orig = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    var box = (Date.now() - lastTime < 3000) ? lastTarget : null;   // seulement si la requête suit de près une action de l'utilisateur (pas les synchronisations de fond)
    var p = orig.apply(this, arguments);
    if (method !== 'POST' || url.indexOf('/api/') < 0 || SKIP_URL.test(url) || !box) return p;
    var body = init && init.body, a = '', hasId = false;
    try {
      var q = new URL(url, location.href).searchParams; a = q.get('a') || ''; if (q.get('id')) hasId = true;
      if (typeof body === 'string' && body.charAt(0) === '{') { var j = JSON.parse(body); if (j.a != null) a = String(j.a); if (j.id) hasId = true; }
    } catch (x) {}
    if (hasId || !CREATE.test(a)) return p;
    p.then(function (r) { return r.clone().json().catch(function () { return null; }); }).then(function (j) {
      if (j && j.ok === true) setTimeout(function () { clearBox(box.tagName === 'FORM' ? box : box); }, 400);
    }).catch(function () {});
    return p;
  };
})();
