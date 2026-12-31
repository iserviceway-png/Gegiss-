/* GEGISS c022 — Réunion en ligne du comité (codes individuels), boutons du Secrétariat (points à traiter, codes),
   et prières des membres remontées vers le super administrateur. Ajout seulement : rien n'est retiré. */
(function () {
  'use strict';
  if (window.__gg_c022) return; window.__gg_c022 = 1;
  var KEY = 'reunion', TITLE = 'Réunion en ligne', ICON = '\uD83C\uDF99\uFE0F';
  var ROLES = ['admin', 'secretaire', 'admin_limite', 'pasteur', 'ancien', 'ancien1', 'tresorier'];
  var ME = function () { try { return typeof me !== 'undefined' ? me : null; } catch (e) { return null; } };
  var DBX = function () { try { return typeof db !== 'undefined' ? db : null; } catch (e) { return null; } };
  var allowed = function () { var u = ME(); return !!(u && !u.blocked && (u.sup || ROLES.indexOf(String(u.role || '')) >= 0)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nz = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); };
  var srvOn = function () { try { return !!(window.GS && GS.srvApi && (typeof window.__srvMode !== 'function' || window.__srvMode())); } catch (e) { return false; } };
  var NOCONF = 'Ce service n\u2019est pas encore configur\u00E9, merci d\u2019entrer en contact avec l\u2019administrateur syst\u00E8me.';
  function toast(t) {
    try { if (typeof window.toast === 'function') return window.toast(t); } catch (e) {}
    var e = document.createElement('div'); e.textContent = t; e.setAttribute('role', 'status');
    e.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14243b;color:#fff;padding:10px 16px;border-radius:10px;z-index:99999;font-size:14px;max-width:92vw';
    document.body.appendChild(e); setTimeout(function () { e.remove(); }, 4000);
  }
  var EGL = function () { try { if (typeof curEgl === 'function') { var v = curEgl(); if (v) return String(v); } } catch (e) {} var u = ME(); return String((u && u.eglise) || ''); };

  /* ── Membres du comité (mandats en cours) ── */
  function committee() {
    var d = DBX(), out = [], seen = {}; if (!d) return out;
    var tod = new Date().toISOString().slice(0, 10), mine = nz(EGL());
    (d.comite || []).forEach(function (c) {
      if (!c || !c.mid) return;
      if (c.egl && mine && nz(c.egl) !== mine) return;
      if ((c.fin || '9999') < tod || (c.debut && c.debut > tod)) return;
      var m = (d.membres || []).find(function (x) { return String(x.id) === String(c.mid); });
      if (!m) return;
      var k = String(c.mid); if (seen[k]) return; seen[k] = 1;
      out.push({ mid: String(c.mid), nom: String(m.nom || ''), poste: String(c.poste || 'Comit\u00E9') + (c.dept ? ' \u2014 ' + c.dept : ''), tel: String(m.tel || m.telephone || m.whatsapp || ''), role: 'membre' });
    });
    /* Mod\u00E9rateur : le Pasteur, sinon le 1er Ancien. Secr\u00E9taire de circonstance : le secr\u00E9taire de l\u2019\u00E9glise. */
    var mod = out.find(function (c) { return /pasteur/i.test(c.poste); }) || out.find(function (c) { return /(premier|1er|1\u00E8re?)\s*ancien|ancien\s*(principal|sup)/i.test(c.poste); });
    if (mod) mod.role = 'moderateur';
    var sec = out.find(function (c) { return c !== mod && /secr[e\u00E9]taire/i.test(c.poste) && !/adjoint/i.test(c.poste); });
    if (sec) sec.role = 'secretaire';
    return out;
  }
  function userName(roles) { var d = DBX(), mine = nz(EGL()); var u = d && (d.users || []).find(function (x) { return x && !x.blocked && roles.indexOf(x.role) >= 0 && (!x.eglise || !mine || nz(x.eglise) === mine); }); return u ? String(u.nom || u.login || '') : ''; }
  function roomUrl(code) { var u = new URL('reunion.html', location.href); if (code) u.searchParams.set('code', code); return u.href; }

  /* ── Page du module « Réunion en ligne » ── */
  var R = { sessions: [], sel: null, codes: [], live: null, timer: null, msg: '' };
  function root() { return document.getElementById('ggReuRoot'); }
  function api(act, body, qs) { return GS.srvApi('reunion', act, body, qs); }
  function view() {
    setTimeout(init, 30);
    return '<div id="ggReuRoot" class="card"><p>Chargement\u2026</p></div>';
  }
  function init() { if (!root()) return; if (!srvOn()) { root().innerHTML = '<h3>\uD83C\uDF99\uFE0F R\u00E9union en ligne</h3><p>' + NOCONF + '</p>'; return; } loadList(); }
  function loadList() {
    api('list').then(function (r) { R.sessions = r.sessions || []; paint(); }).catch(function (e) { R.sessions = []; R.msg = String((e && e.message) || 'Erreur'); paint(); });
  }
  function paint() {
    var el = root(); if (!el) return;
    var com = committee();
    var h = '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h3 style="margin:0">\uD83C\uDF99\uFE0F R\u00E9unions en ligne du comit\u00E9</h3><small class="mut">Chaque membre du comit\u00E9 (module \u00AB Membres du comit\u00E9 \u00BB) re\u00E7oit son propre code. Le compte rendu n\u2019est visible que par eux.</small></div><button class="pri" id="ggrNew">\u2795 Nouvelle r\u00E9union</button></div>';
    if (R.msg) h += '<p style="color:#b3362b">' + esc(R.msg) + '</p>';
    h += '<div id="ggrForm" style="display:none;margin:12px 0;padding:12px;border:1px solid #ddd6c6;border-radius:10px"><label>Intitul\u00E9<input id="ggrT" value="R\u00E9union du comit\u00E9" style="width:100%"></label><label>Date<input id="ggrD" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label>' +
      '<p><b>' + com.length + '</b> membre(s) du comit\u00E9 re\u00E7oivent un code :</p>' + (com.length ? '<div style="max-height:160px;overflow:auto;font-size:13px">' + com.map(function (c) { return '\u2022 ' + esc(c.nom) + ' \u2014 <small class="mut">' + esc(c.poste) + '</small>'; }).join('<br>') + '</div>' : '<p style="color:#b3362b">Aucun mandat actif : ajoutez d\u2019abord des mandats dans \u00AB Membres du comit\u00E9 \u00BB.</p>') +
      '<p><button class="pri" id="ggrCreate"' + (com.length ? '' : ' disabled') + '>G\u00E9n\u00E9rer les codes</button> <button id="ggrCancel">Annuler</button></p></div>';
    h += '<div style="margin-top:12px">' + (R.sessions.length ? R.sessions.map(function (s) {
      return '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid #eee8da"><div style="flex:1;min-width:200px"><b>' + esc(s.titre) + '</b><br><small class="mut">' + esc(s.date_at || '') + ' \u00B7 ' + (s.status === 'ouverte' ? '\uD83D\uDFE2 ouverte' : '\u26AB termin\u00E9e') + ' \u00B7 ' + s.connectes + ' connect\u00E9(s) / ' + s.membres + ' membres</small></div><button data-ggr="open" data-id="' + s.id + '">Codes et suivi</button></div>';
    }).join('') : '<p class="mut">Aucune r\u00E9union pour le moment.</p>') + '</div>';
    if (R.sel) h += detail();
    el.innerHTML = h; bind();
  }
  function detail() {
    var s = R.sessions.find(function (x) { return x.id === R.sel; }) || {};
    var h = '<div style="margin-top:16px;padding:14px;border:2px solid #b8923c;border-radius:12px"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><h4 style="margin:0">' + esc(s.titre || '') + '</h4><span><button data-ggr="close" ' + (s.status === 'ouverte' ? '' : 'style="display:none"') + '>Terminer</button><button data-ggr="reopen" ' + (s.status === 'ouverte' ? 'style="display:none"' : '') + '>Rouvrir</button> <button data-ggr="hide">Fermer</button></span></div>';
    h += '<p><button class="pri" data-ggr="room">\uD83C\uDF99\uFE0F Acc\u00E9der \u00E0 la salle de r\u00E9union</button> <small class="mut">Chaque membre y entre avec son code personnel. Le mod\u00E9rateur est le Pasteur ou le 1er Ancien ; le secr\u00E9taire de l\u2019\u00E9glise est secr\u00E9taire de s\u00E9ance et r\u00E9dige le compte rendu.</small></p>';
    h += '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Membre</th><th align="left">Poste</th><th align="left">Code personnel</th><th align="left">Pr\u00E9sence</th><th></th></tr></thead><tbody>';
    var live = {}; (R.live || []).forEach(function (p) { live[p.nom + '|' + p.role] = p; });
    R.codes.forEach(function (c) {
      var p = live[c.nom + '|' + c.role] || {};
      var st = p.online ? '\uD83D\uDFE2 en ligne' + (p.hand ? ' \u270B' : '') + (p.mic ? ' \uD83C\uDF99\uFE0F' : '') : '\u26AA absent(e)';
      var tel = (c.tel || '').replace(/\D/g, '');
      var msg = 'Bonjour ' + c.nom + ', voici votre code personnel pour la r\u00E9union en ligne du comit\u00E9 \u00AB ' + (s.titre || '') + ' \u00BB : ' + c.code + '\nLien : ' + roomUrl(c.code) + '\nCe code est strictement personnel.';
      h += '<tr style="border-top:1px solid #eee8da"><td><b>' + esc(c.nom) + '</b>' + (c.role === 'moderateur' ? ' <small>\u2696\uFE0F Mod\u00E9rateur</small>' : c.role === 'secretaire' ? ' <small>\uD83D\uDCDD Secr\u00E9taire de s\u00E9ance</small>' : '') + '</td><td><small>' + esc(c.poste) + '</small></td><td><code style="font-size:15px;font-weight:700">' + esc(c.code) + '</code></td><td><small>' + st + '</small></td><td style="white-space:nowrap"><button data-ggr="copy" data-v="' + esc(msg) + '">Copier le message</button> <a target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(msg) + '"><button type="button">WhatsApp</button></a> <button data-ggr="regen" data-id="' + c.id + '">Nouveau code</button></td></tr>';
    });
    h += '</tbody></table></div><h4 style="margin-top:14px">Compte rendu et communiqu\u00E9 (r\u00E9serv\u00E9s au comit\u00E9)</h4><textarea id="ggrRep" rows="5" style="width:100%" placeholder="Compte rendu"></textarea><textarea id="ggrCom" rows="3" style="width:100%;margin-top:6px" placeholder="Communiqu\u00E9"></textarea><p><button class="pri" data-ggr="saverep">Enregistrer</button></p></div>';
    return h;
  }
  function bind() {
    var el = root(); if (!el) return;
    var q = function (i) { return document.getElementById(i); };
    if (q('ggrNew')) q('ggrNew').onclick = function () { q('ggrForm').style.display = 'block'; };
    if (q('ggrCancel')) q('ggrCancel').onclick = function () { q('ggrForm').style.display = 'none'; };
    if (q('ggrCreate')) q('ggrCreate').onclick = function () {
      var b = this; b.disabled = true;
      api('create', { titre: q('ggrT').value, date: q('ggrD').value, members: committee().map(function (c) { return { mid: c.mid, nom: c.nom, poste: c.poste, role: c.role }; }), moderateur_nom: userName(['pasteur', 'ancien_sup']), secretaire_nom: userName(['secretaire']) }).then(function (r) {
        R.msg = ''; toast('Codes g\u00E9n\u00E9r\u00E9s.'); return openSession(r.id, true);
      }).catch(function (e) { b.disabled = false; R.msg = String((e && e.message) || 'Erreur'); paint(); });
    };
    el.onclick = function (e) {
      var b = e.target.closest('button[data-ggr]'); if (!b) return; var a = b.dataset.ggr;
      if (a === 'open') return openSession(+b.dataset.id);
      if (a === 'hide') { R.sel = null; clearInterval(R.timer); return paint(); }
      if (a === 'copy') return copy(b.dataset.v);
      if (a === 'room') { window.open(roomUrl(''), '_blank', 'noopener'); return; }
      if (a === 'regen') return api('regen', { id: R.sel, code_id: +b.dataset.id }).then(function () { return openSession(R.sel); });
      if (a === 'close' || a === 'reopen') return api('status', { id: R.sel, status: a === 'close' ? 'close' : 'ouverte' }).then(function () { loadList(); });
      if (a === 'saverep') return api('report_set', { id: R.sel, report: q('ggrRep').value, communique: q('ggrCom').value }).then(function () { toast('Enregistr\u00E9.'); });
    };
  }
  function copy(t) { try { navigator.clipboard.writeText(t).then(function () { toast('Copi\u00E9.'); }, function () { toast('Copie impossible : s\u00E9lectionnez le texte.'); }); } catch (e) { toast('Copie impossible : s\u00E9lectionnez le texte.'); } }
  function openSession(id) {
    R.sel = id; clearInterval(R.timer);
    var phone = {}; committee().forEach(function (c) { phone[c.mid] = c.tel; });
    return Promise.all([api('codes', undefined, 'id=' + id), api('report_get', undefined, 'id=' + id)]).then(function (rr) {
      R.codes = (rr[0].codes || []).map(function (c) { c.tel = phone[c.mid] || ''; return c; });
      return api('list').then(function (l) {
        R.sessions = l.sessions || []; R.live = null; paint();
        var a = document.getElementById('ggrRep'), b = document.getElementById('ggrCom'); if (a) a.value = rr[1].report || ''; if (b) b.value = rr[1].communique || '';
        R.timer = setInterval(function () { if (!root() || !R.sel) return clearInterval(R.timer); api('live', undefined, 'id=' + R.sel).then(function (x) { R.live = x.people || []; var keepA = (document.getElementById('ggrRep') || {}).value, keepB = (document.getElementById('ggrCom') || {}).value; paint(); var a2 = document.getElementById('ggrRep'), b2 = document.getElementById('ggrCom'); if (a2) a2.value = keepA; if (b2) b2.value = keepB; }).catch(function () {}); }, 6000);
      });
    });
  }

  /* ── Enregistrement du module (menu, droits, navigation) ── */
  function reg() {
    if (typeof MODS === 'undefined' || typeof V === 'undefined' || !V) return false;
    try {
      if (!MODS.some(function (m) { return m[0] === KEY; })) MODS.push([KEY, TITLE]);
      if (typeof ALL !== 'undefined' && Array.isArray(ALL) && ALL.indexOf(KEY) < 0) ALL.push(KEY);
      if (typeof IC !== 'undefined') IC[KEY] = IC[KEY] || ICON;
      if (typeof GR !== 'undefined' && Array.isArray(GR)) { var ga = GR.find(function (g) { return g[0] === 'Secr\u00E9tariat'; }) || GR.find(function (g) { return g[0] === 'Administration'; }); if (ga && ga[1].indexOf(KEY) < 0) ga[1].push(KEY); }
    } catch (e) {}
    if (!V[KEY]) V[KEY] = view;
    var c = window.can;
    if (typeof c === 'function' && !c['__gg_' + KEY]) {
      var w = function (m) { if (m === KEY) return allowed(); return c.apply(this, arguments); };
      Object.keys(c).forEach(function (k) { try { w[k] = c[k]; } catch (e) {} }); w['__gg_' + KEY] = 1; window.can = w;
    }
    if (typeof window.go === 'function' && !window.go['__gg_' + KEY]) {
      var og = window.go;
      var ng = function (m) {
        if (m === KEY && ME() && !window._sessionClosed && allowed() && typeof V[KEY] === 'function') {
          try {
            cur = m; try { att = []; } catch (e) {}
            if (innerWidth < 800) { var nv = document.getElementById('nav'); if (nv) nv.classList.remove('on'); document.body.classList.remove('mo'); }
            document.querySelectorAll('nav a').forEach(function (a) { a.classList.toggle('cur', a.id === 'n_' + m); });
            document.getElementById('main').innerHTML = V[KEY](); scrollTo(0, 0); return;
          } catch (e) { try { console.error('[gg reunion]', e); } catch (_) {} }
        }
        return og.apply(this, arguments);
      };
      ng['__gg_' + KEY] = 1; window.go = ng;
    }
    return true;
  }

  /* ── Secr\u00E9tariat : boutons \u00AB Points \u00E0 traiter \u00BB et \u00AB R\u00E9union en ligne \u00BB ── */
  function secWrap() {
    var P = window.PXSEC; if (!P || typeof P.html !== 'function' || typeof P.act !== 'function') return false;
    if (P.html.__gg22) return true;
    var h0 = P.html, a0 = P.act;
    var nh = function () {
      var s = h0.apply(this, arguments);
      if (typeof s !== 'string') return s;
      var anchor = "<button onclick=\"PXSEC.act('trf')\">";
      var i = s.indexOf(anchor); if (i < 0) return s;
      var j = s.indexOf('</button>', i) + 9;
      return s.slice(0, j) + "<button class=pxa onclick=\"PXSEC.act('pts')\">\uD83D\uDCCB Points \u00E0 traiter (comit\u00E9)</button><button onclick=\"PXSEC.act('reu')\">\uD83C\uDF99\uFE0F R\u00E9union en ligne (codes)</button>" + s.slice(j);
    };
    nh.__gg22 = 1; P.html = nh;
    P.act = function (k) {
      if (k === 'pts') {
        if (typeof V === 'undefined' || typeof V.pvgouv !== 'function') { toast('Module Proc\u00E8s-verbaux non install\u00E9.'); return; }
        window.__ggPtsPending = 1; if (typeof go === 'function') go('pvgouv'); return;
      }
      if (k === 'reu') { if (typeof go === 'function') go(KEY); return; }
      return a0.apply(this, arguments);
    };
    return true;
  }

  /* ── Pri\u00E8res des membres \u2192 super administrateur ── */
  var mirroring = false;
  function mirror() {
    var u = ME(), d = DBX(); if (!u || !u.sup || !d || !srvOn() || mirroring) return;
    mirroring = true;
    GS.srvApi('espace_membre', 'requests').then(function (r) {
      mirroring = false;
      var L = (r && r.demandes) || [], ch = 0; d.prieres = d.prieres || [];
      L.forEach(function (x) {
        if (!x || x.type !== 'priere') return;
        var id = 'mr' + x.church_id + '_' + x.id;
        if (d.prieres.some(function (p) { return p.id === id; })) return;
        var ts = Date.parse(x.date) || Date.now();
        d.prieres.push({ id: id, ref: 'MBR-' + x.id, egl: '', sujet: x.objet || 'Demande de pri\u00E8re', texte: x.message || '', anonyme: false, confidentiel: false, nom: x.membre || '', contact: '', date: String(x.date || '').slice(0, 10), ts: ts, u: Date.now(), statut: 'Nouvelle', source: 'Espace membre' });
        ch++;
      });
      if (ch) { try { if (typeof save === 'function') save(); } catch (e) {} toast(ch + ' nouvelle(s) demande(s) de pri\u00E8re de membres.'); }
    }).catch(function () { mirroring = false; });
  }

  var n = 0, t = setInterval(function () { try { reg(); secWrap(); } catch (e) {} if (++n > 150) clearInterval(t); }, 1000);
  setTimeout(mirror, 6000); setInterval(function () { if (document.visibilityState === 'visible') mirror(); }, 90000);
  window.__ggReunion = { committee: committee, roomUrl: roomUrl, view: view };
})();
