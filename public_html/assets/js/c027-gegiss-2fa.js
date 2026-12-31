/* GEGISS — double authentification (TOTP) côté navigateur.
   1) À la connexion : si le serveur répond « code requis », demande le code puis rejoue la connexion (aucune modification des écrans existants).
   2) « Sécurité du compte » (lien dans la pastille serveur) : activer, désactiver, renouveler les codes de secours.
   3) Si la politique du serveur l'impose : l'activation devient obligatoire avant de continuer.
   Rien n'est stocké dans le navigateur (ni secret, ni code). Sans la migration 71 sur le serveur, ce script reste inactif. */
(function () {
  'use strict';
  if (window.__gg2fa) return; window.__gg2fa = true;
  var of = window.fetch ? window.fetch.bind(window) : null; if (!of) return;
  var enrollOpen = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cfg() {
    var o = {}; try { o = JSON.parse(localStorage.getItem('egl_api') || '{}'); } catch (e) {}
    var base = String(o.base || (window.GEGISS_CFG && window.GEGISS_CFG.apiBase) || '').trim();
    if (!base && /^https?:/.test(location.protocol)) { try { base = new URL('api/', location.href).href; } catch (e) {} }
    return { base: base ? base.replace(/\/?$/, '/') : '', token: String(o.token || '') };
  }
  function utok() { try { var o = JSON.parse(sessionStorage.getItem('egl_utok') || 'null'); if (o && o.exp > Date.now() && o.t) return o.t; } catch (e) {} return ''; }
  function api(act, body) {
    var c = cfg(), h = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + c.token }, t = utok(); if (t) h['X-User-Token'] = t;
    return of(c.base + 'auth.php?a=' + act, { method: 'POST', headers: h, body: JSON.stringify(body || {}) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; });
    });
  }

  /* ───── fenêtre ───── */
  var CSS = '#gg2fa{position:fixed;inset:0;background:rgba(10,20,30,.55);z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto}' +
    '#gg2fa .gg2c{background:var(--card,#fff);color:var(--tx,#1b2733);max-width:460px;width:100%;border-radius:10px;padding:20px 22px;box-shadow:0 10px 40px rgba(0,0,0,.35);max-height:94vh;overflow:auto;text-align:left;font-size:14px;line-height:1.45}' +
    '#gg2fa h3{margin:0 0 8px;font-size:17px}#gg2fa p{margin:8px 0}#gg2fa label{display:block;margin:10px 0 3px;font-weight:600;font-size:13px}' +
    '#gg2fa input[type=password],#gg2fa input[type=text]{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #8a97a6;border-radius:6px;font-size:15px;background:var(--bg,#fff);color:inherit}' +
    '#gg2fa .gg2code{letter-spacing:.35em;font-size:20px;text-align:center;font-variant-numeric:tabular-nums}' +
    '#gg2fa .gg2row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#gg2fa button{padding:9px 14px;border-radius:6px;border:1px solid #8a97a6;background:transparent;color:inherit;cursor:pointer;font-size:14px}' +
    '#gg2fa button.gg2pri{background:#0d3b2e;border-color:#0d3b2e;color:#fff}#gg2fa button:disabled{opacity:.5;cursor:default}' +
    '#gg2fa .gg2err{color:#b3261e;min-height:1.2em;margin:6px 0 0;font-size:13px}#gg2fa .gg2mut{color:#5b6b7b;font-size:13px}' +
    '#gg2fa .gg2sec{font-family:ui-monospace,Consolas,monospace;font-size:13.5px;letter-spacing:.03em;padding:8px 10px;background:rgba(127,127,127,.12);border-radius:6px;word-break:break-all;user-select:all}' +
    '#gg2fa .gg2rc{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;font-family:ui-monospace,Consolas,monospace;font-size:14px;padding:10px;background:rgba(127,127,127,.12);border-radius:6px}' +
    '#gg2fa .gg2qr{display:flex;justify-content:center;margin:8px 0}#gg2fa .gg2qr svg{border:1px solid #cfd6de;border-radius:4px}';
  function box(html) {
    var old = document.getElementById('gg2fa'); if (old) old.remove();
    if (!document.getElementById('gg2faCss')) { var st = document.createElement('style'); st.id = 'gg2faCss'; st.textContent = CSS; document.head.appendChild(st); }
    var d = document.createElement('div'); d.id = 'gg2fa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="gg2c">' + html + '</div>'; document.body.appendChild(d); return d;
  }
  function q(d, s) { return d.querySelector(s); }
  function groups(s) { return String(s).replace(/(.{4})/g, '$1 ').trim(); }

  /* ───── 1) défi à la connexion ───── */
  function askCode(msg) {
    return new Promise(function (res) {
      var d = box('<h3>Vérification en deux étapes</h3><p>' + esc(msg || 'Saisissez le code à 6 chiffres affiché par votre application d\u2019authentification.') + '</p>' +
        '<label for="gg2in">Code</label><input id="gg2in" class="gg2code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="14" autofocus>' +
        '<p class="gg2mut">Téléphone indisponible : saisissez un de vos codes de secours (format XXXXX-XXXXX).</p><p class="gg2err" id="gg2e"></p>' +
        '<div class="gg2row"><button type="button" class="gg2pri" id="gg2ok">Valider</button><button type="button" id="gg2no">Annuler</button></div>');
      var inp = q(d, '#gg2in'); setTimeout(function () { inp.focus(); }, 30);
      function go() { var v = inp.value.trim(); if (!v) { q(d, '#gg2e').textContent = 'Saisissez un code.'; return; } d.remove(); res(v); }
      q(d, '#gg2ok').onclick = go; q(d, '#gg2no').onclick = function () { d.remove(); res(null); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    });
  }
  function isLogin(url, opts) {
    try { var u = typeof url === 'string' ? url : (url && url.url) || ''; return /auth\.php/.test(u) && /[?&]a=login(&|$)/.test(u) && String((opts && opts.method) || (url && url.method) || 'GET').toUpperCase() === 'POST'; } catch (e) { return false; }
  }
  window.fetch = function (url, opts) {
    var p = of(url, opts);
    return p.then(function (r) {
      try {
        /* politique serveur : 2FA obligatoire mais non activée */
        if (r.status === 403 && !enrollOpen) {
          r.clone().json().then(function (j) { if (j && j.totp_enroll_required) { openEnroll(true); } }).catch(function () {});
        }
        if (!(r.status === 401 && isLogin(url, opts))) return r;
        return r.clone().json().then(function (j) {
          if (!j || !j.totp_required) return r;
          var body; try { body = JSON.parse(opts.body); } catch (e) { return r; }
          var loop = function (msg) {
            return askCode(msg).then(function (code) {
              if (code === null) return r;
              body.totp = code;
              return of(url, Object.assign({}, opts, { body: JSON.stringify(body) })).then(function (r2) {
                if (r2.status === 200) return r2;
                return r2.clone().json().catch(function () { return {}; }).then(function (j2) {
                  if (r2.status === 429) return r2;
                  return loop((j2 && j2.error) ? j2.error + ' Réessayez.' : 'Code incorrect. Réessayez.');
                });
              });
            });
          };
          return loop();
        }).catch(function () { return r; });
      } catch (e) { return r; }
    });
  };

  /* ───── 2) activation (écran en 3 étapes) ───── */
  function saveText(name, text) { try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) {} }
  function openEnroll(mandatory) {
    enrollOpen = true;
    function close() { enrollOpen = false; var d = document.getElementById('gg2fa'); if (d) d.remove(); }
    var intro = mandatory ? '<p>Votre profil exige la double authentification. Vous devez l\u2019activer avant de continuer.</p>' : '';
    var d = box('<h3>Activer la double authentification</h3>' + intro + '<p>À chaque connexion, un code temporaire de votre téléphone s\u2019ajoutera au mot de passe. Il faut une application d\u2019authentification (Google Authenticator, Microsoft Authenticator, FreeOTP, Aegis…).</p>' +
      '<label for="gg2pw">Mot de passe actuel</label><input id="gg2pw" type="password" autocomplete="current-password"><p class="gg2err" id="gg2e"></p>' +
      '<div class="gg2row"><button type="button" class="gg2pri" id="gg2go">Continuer</button>' + (mandatory ? '<button type="button" id="gg2out">Se déconnecter</button>' : '<button type="button" id="gg2no">Annuler</button>') + '</div>');
    var err = function (m) { q(d, '#gg2e').textContent = m || ''; };
    if (q(d, '#gg2no')) q(d, '#gg2no').onclick = close;
    if (q(d, '#gg2out')) q(d, '#gg2out').onclick = function () { api('logout', {}).then(function () { try { sessionStorage.clear(); } catch (e) {} location.reload(); }); };
    q(d, '#gg2pw').onkeydown = function (e) { if (e.key === 'Enter') q(d, '#gg2go').click(); };
    q(d, '#gg2go').onclick = function () {
      var pw = q(d, '#gg2pw').value; if (!pw) return err('Saisissez votre mot de passe.'); q(d, '#gg2go').disabled = true; err('');
      api('totp_setup', { password: pw }).then(function (r) {
        if (r.s !== 200) { q(d, '#gg2go').disabled = false; return err(r.j.error || ('Erreur ' + r.s)); }
        step2(r.j);
      }).catch(function () { q(d, '#gg2go').disabled = false; err('Serveur injoignable.'); });
    };
    function step2(j) {
      var qr = ''; try { var f = window.qrSvg || window.v17Qr; if (f) qr = f(j.uri, 190); } catch (e) {}
      var d2 = box('<h3>Enregistrer le compte dans l\u2019application</h3>' +
        (qr ? '<p>Dans votre application d\u2019authentification, choisissez « Scanner un code QR » :</p><div class="gg2qr">' + qr + '</div><p class="gg2mut">Pas de caméra ? Saisissez cette clé manuellement (type : basé sur l\u2019heure) :</p>' : '<p>Dans votre application d\u2019authentification, choisissez « Saisir une clé » (type : basé sur l\u2019heure) :</p>') +
        '<div class="gg2sec">' + esc(groups(j.secret)) + '</div><p class="gg2mut">Compte : ' + esc(j.account) + ' · Émetteur : GEGISS</p>' +
        '<label for="gg2c">Code à 6 chiffres affiché ensuite</label><input id="gg2c" class="gg2code" type="text" inputmode="numeric" autocomplete="off" maxlength="7"><p class="gg2err" id="gg2e"></p>' +
        '<div class="gg2row"><button type="button" class="gg2pri" id="gg2en">Activer</button>' + (mandatory ? '' : '<button type="button" id="gg2no">Annuler</button>') + '</div>');
      if (q(d2, '#gg2no')) q(d2, '#gg2no').onclick = close;
      var e2 = function (m) { q(d2, '#gg2e').textContent = m || ''; };
      q(d2, '#gg2c').onkeydown = function (e) { if (e.key === 'Enter') q(d2, '#gg2en').click(); };
      q(d2, '#gg2en').onclick = function () {
        var c = q(d2, '#gg2c').value.replace(/\s+/g, ''); if (!/^\d{6}$/.test(c)) return e2('Saisissez les 6 chiffres.'); q(d2, '#gg2en').disabled = true; e2('');
        api('totp_enable', { code: c }).then(function (r) {
          if (r.s !== 200) { q(d2, '#gg2en').disabled = false; return e2(r.j.error || ('Erreur ' + r.s)); }
          step3(r.j.recovery || []);
        }).catch(function () { q(d2, '#gg2en').disabled = false; e2('Serveur injoignable.'); });
      };
    }
    function step3(codes) { showCodes(codes, close, 'La double authentification est active'); }
  }
  function showCodes(codes, onDone, title) {
    var txt = 'GEGISS — codes de secours (chacun ne sert qu\u2019une fois)\r\n\r\n' + codes.join('\r\n') + '\r\n';
    var d = box('<h3>' + esc(title || 'Codes de secours') + '</h3><p>Conservez ces 8 codes en lieu sûr (hors de ce téléphone). Chacun remplace un code temporaire <b>une seule fois</b> si vous perdez l\u2019accès à votre application. <b>Ils ne seront plus affichés.</b></p>' +
      '<div class="gg2rc">' + codes.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<div class="gg2row"><button type="button" id="gg2cp">Copier</button><button type="button" id="gg2dl">Télécharger</button><button type="button" id="gg2pr">Imprimer</button></div>' +
      '<label style="font-weight:400"><input type="checkbox" id="gg2ck"> J\u2019ai conservé ces codes</label><div class="gg2row"><button type="button" class="gg2pri" id="gg2fin" disabled>Terminer</button></div>');
    q(d, '#gg2ck').onchange = function () { q(d, '#gg2fin').disabled = !this.checked; };
    q(d, '#gg2cp').onclick = function () { try { navigator.clipboard.writeText(codes.join('\n')); this.textContent = 'Copié'; } catch (e) { this.textContent = 'Copie impossible'; } };
    q(d, '#gg2dl').onclick = function () { saveText('GEGISS-codes-de-secours.txt', txt); };
    q(d, '#gg2pr').onclick = function () { var w = window.open('', '_blank'); if (w) { w.document.write('<pre style="font:16px monospace">' + esc(txt) + '</pre>'); w.document.close(); w.print(); } };
    q(d, '#gg2fin').onclick = function () { onDone(); if (enrollOpen) enrollOpen = false; try { if (window.__refreshRights) window.__refreshRights(true); } catch (e) {} };
  }

  /* ───── 3) gestion du compte ───── */
  function openManage() {
    var d = box('<h3>Sécurité du compte</h3><p class="gg2mut" id="gg2st">Chargement…</p><div id="gg2ac"></div><div class="gg2row"><button type="button" id="gg2x">Fermer</button></div>');
    q(d, '#gg2x').onclick = function () { d.remove(); };
    api('totp_status', {}).then(function (r) {
      var st = q(d, '#gg2st'), ac = q(d, '#gg2ac');
      if (r.s !== 200) { st.textContent = r.j.error || ('Erreur ' + r.s); return; }
      var j = r.j;
      if (!j.available) { st.textContent = 'La double authentification n\u2019est pas disponible sur ce serveur (mise à jour de la base à appliquer par l\u2019administrateur).'; return; }
      if (!j.enabled) {
        st.innerHTML = 'Double authentification : <b>non activée</b>.' + (j.enforced ? ' Votre profil l\u2019exige.' : '');
        ac.innerHTML = '<div class="gg2row"><button type="button" class="gg2pri" id="gg2on">Activer</button></div>';
        q(d, '#gg2on').onclick = function () { d.remove(); openEnroll(false); };
      } else {
        st.innerHTML = 'Double authentification : <b>active</b>. Codes de secours restants : <b>' + esc(j.recovery_left) + '</b>.' + (j.enforced ? ' Elle est exigée pour votre profil et ne peut pas être retirée.' : '');
        ac.innerHTML = '<div class="gg2row"><button type="button" id="gg2rg">Nouveaux codes de secours</button>' + (j.enforced ? '' : '<button type="button" id="gg2of">Désactiver</button>') + '</div>';
        q(d, '#gg2rg').onclick = function () { confirmAction(d, 'Nouveaux codes de secours', 'Les anciens codes seront invalidés.', 'totp_recovery', function (j2) { showCodes(j2.recovery || [], function () { d.remove(); }, 'Nouveaux codes de secours'); }); };
        if (q(d, '#gg2of')) q(d, '#gg2of').onclick = function () { confirmAction(d, 'Désactiver la double authentification', 'Votre compte ne sera plus protégé que par le mot de passe.', 'totp_disable', function () { d.remove(); toast('Double authentification désactivée.'); }); };
      }
    }).catch(function () { q(d, '#gg2st').textContent = 'Serveur injoignable.'; });
  }
  function confirmAction(parent, title, note, act, done) {
    var d = box('<h3>' + esc(title) + '</h3><p>' + esc(note) + '</p><label for="gg2pw">Mot de passe actuel</label><input id="gg2pw" type="password" autocomplete="current-password">' +
      '<label for="gg2c">Code à 6 chiffres (ou code de secours)</label><input id="gg2c" class="gg2code" type="text" autocomplete="off" maxlength="14"><p class="gg2err" id="gg2e"></p>' +
      '<div class="gg2row"><button type="button" class="gg2pri" id="gg2ok">Confirmer</button><button type="button" id="gg2no">Retour</button></div>');
    q(d, '#gg2no').onclick = function () { d.remove(); openManage(); };
    q(d, '#gg2ok').onclick = function () {
      var pw = q(d, '#gg2pw').value, c = q(d, '#gg2c').value.trim(); if (!pw || !c) return (q(d, '#gg2e').textContent = 'Mot de passe et code requis.');
      q(d, '#gg2ok').disabled = true;
      api(act, { password: pw, code: c }).then(function (r) { if (r.s === 200) { d.remove(); done(r.j); } else { q(d, '#gg2ok').disabled = false; q(d, '#gg2e').textContent = r.j.error || ('Erreur ' + r.s); } })
        .catch(function () { q(d, '#gg2ok').disabled = false; q(d, '#gg2e').textContent = 'Serveur injoignable.'; });
    };
  }
  function toast(m) { var t = document.createElement('div'); t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0d3b2e;color:#fff;padding:10px 16px;border-radius:8px;z-index:2147483300;font-size:14px'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4000); }

  /* point d'entrée : lien dans la pastille serveur (reconstruite par l'application à chaque connexion) */
  function hook() {
    var chip = document.getElementById('srvChip'); if (!chip || chip.querySelector('#gg2Btn')) return;
    var a = document.createElement('a'); a.href = '#'; a.id = 'gg2Btn'; a.textContent = 'Sécurité'; a.style.cssText = 'color:#9fe;margin-left:2px';
    a.onclick = function (e) { e.preventDefault(); openManage(); };
    chip.appendChild(document.createTextNode(' · ')); chip.appendChild(a);
  }
  function start() { hook(); try { new MutationObserver(hook).observe(document.body, { childList: true }); } catch (e) {} }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.__gg2fa_open = openManage;
})();
