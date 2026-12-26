/* GEGISS c011 — (1) Activation du budget annuel : secrétariat -> Pasteur + 1er Ancien -> accusé de réception de la finance
                  (2) Actualités des institutions (Unions, fédérations, associations, missions) publiées par le super administrateur.
   Module AJOUTÉ : il n'enlève rien ; il enveloppe V.budget / V.accueil / V.superadmin et enregistre deux modules. */
(function () {
  'use strict';
  if (window.__gBA) return; window.__gBA = 1;

  /* ───────── outils ───────── */
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nz = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); };
  var ME = function () { try { return typeof me !== 'undefined' ? me : null; } catch (e) { return null; } };
  var DB = function () { try { return typeof db !== 'undefined' ? db : null; } catch (e) { return null; } };
  var NOW = function () { return Date.now(); };
  var T0 = function () { return new Date().toISOString().slice(0, 10); };
  var YEAR = function () { return new Date().getFullYear(); };
  var FRD = function (t) { try { var d = new Date(t); return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  var FRJ = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  var who = function () { var u = ME(); return u ? (u.nom || u.login || '') : ''; };
  var role = function () { var u = ME(); return u ? String(u.role || '') : ''; };
  var isSup = function () { var u = ME(); return !!(u && u.sup && !u.blocked); };
  var LOGX = function (t) { try { if (typeof log === 'function') log(t); } catch (e) {} };
  var SAVEX = function () { try { if (typeof save === 'function') save(); } catch (e) {} };
  var REN = function () { try { if (typeof go === 'function' && typeof cur !== 'undefined' && cur) go(cur); } catch (e) {} };
  var EGL = function () {
    try { if (typeof curEgl === 'function') { var v = curEgl(); if (v) return String(v); } } catch (e) {}
    var u = ME(), d = DB(); return String((u && u.eglise) || (d && d.eg && d.eg.nom) || '');
  };
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var e = $(id); return e ? String(e.value || '').trim() : ''; };

  /* ═════════════════ 1. ACTIVATION DU BUDGET ═════════════════ */
  var ST = { an: YEAR(), err: '', ok: '', refus: '' };
  function recs() { var d = DB(); if (!d) return []; if (!Array.isArray(d.budgetAct)) d.budgetAct = []; return d.budgetAct; }
  function rec(egl, an) { var L = recs().filter(function (r) { return nz(r.egl) === nz(egl) && +r.annee === +an && !r.arch; }); return L.length ? L[L.length - 1] : null; }
  function stat(r) {
    if (!r) return { k: 'none', t: 'Non activé', c: '#b3372f' };
    if ((r.pas && r.pas.ok === false) || (r.anc && r.anc.ok === false)) return { k: 'refuse', t: 'Refusé', c: '#b3372f' };
    var p = !!(r.pas && r.pas.ok === true), a = !!(r.anc && r.anc.ok === true);
    if (!p || !a) return { k: 'attente', t: 'En attente d’approbation' + (p ? ' (1er Ancien)' : a ? ' (Pasteur)' : ' (Pasteur et 1er Ancien)'), c: '#d35400' };
    if (!(r.fin && r.fin.le)) return { k: 'approuve', t: 'Approuvé — en attente de l’accusé de réception de la finance', c: '#8e6b00' };
    return { k: 'actif', t: 'Actif', c: '#2e7d32' };
  }
  function budgetActive(egl) { egl = egl == null ? EGL() : egl; return [YEAR(), YEAR() + 1].some(function (an) { return stat(rec(egl, an)).k === 'actif'; }); }
  var canSec = function () { return ['admin', 'secretaire', 'admin_limite'].indexOf(role()) >= 0 || isSup(); };
  var canFin = function () { return ['admin', 'tresorier', 'admin_limite'].indexOf(role()) >= 0 || isSup(); };
  var canPas = function () { return role() === 'pasteur'; };
  var canAnc = function () { return role() === 'ancien1'; };
  var budgetRole = function () { return canSec() || canFin() || canPas() || canAnc(); };

  function push(r, s) { r.h = Array.isArray(r.h) ? r.h : []; r.h.push({ s: s, par: who(), d: NOW() }); }
  function done(msg) { ST.ok = msg || ''; ST.err = ''; SAVEX(); REN(); }
  function fail(msg) { ST.err = msg; ST.ok = ''; REN(); }

  var BA = {
    an: function (v) { ST.an = +v; ST.err = ST.ok = ''; REN(); },
    envoyer: function () {
      if (!canSec()) return fail('Seul le secrétariat peut activer le budget.');
      var egl = EGL(), an = ST.an, r = rec(egl, an), s = stat(r);
      if (!egl) return fail('Église non identifiée.');
      if (r && s.k !== 'refuse') return fail('Une activation est déjà ' + (s.k === 'actif' ? 'active' : 'en cours') + ' pour ' + an + '.');
      var date = val('ba_date'), pv = val('ba_pv'), note = val('ba_note');
      if (!document.getElementById('ba_vote') || !$('ba_vote').checked) return fail('Cochez la case : le comité a voté et accepté le budget.');
      if (!date) return fail('Indiquez la date de la réunion du comité.');
      if (!pv) return fail('Indiquez la référence du procès-verbal (ou n° de résolution).');
      if (r) r.arch = true;
      var n = { id: 'ba' + NOW().toString(36) + Math.random().toString(36).slice(2, 5), egl: egl, annee: an, sec: { par: who(), le: NOW(), date: date, pv: pv, note: note }, pas: null, anc: null, fin: null, h: [] };
      push(n, 'Budget ' + an + ' voté par le comité (PV ' + pv + ') — activation envoyée par le secrétariat');
      recs().push(n); LOGX('Budget ' + an + ' : activation envoyée par le secrétariat (PV ' + pv + ')');
      done('Activation envoyée. Le Pasteur et le 1er Ancien doivent maintenant approuver ; la finance en est avertie et accusera réception.');
    },
    retirer: function () {
      var r = rec(EGL(), ST.an), s = stat(r);
      if (!canSec() || !r || s.k === 'actif' || (r.pas && r.pas.ok != null) || (r.anc && r.anc.ok != null)) return fail('Retrait impossible : une approbation a déjà eu lieu.');
      r.arch = true; LOGX('Budget ' + ST.an + ' : demande d’activation retirée'); done('Demande retirée.');
    },
    approuver: function (w) {
      var r = rec(EGL(), ST.an), s = stat(r);
      if (!r || s.k === 'refuse' || s.k === 'actif') return fail('Aucune demande à approuver.');
      if (w === 'pas' ? !canPas() : !canAnc()) return fail('Cette approbation est réservée au ' + (w === 'pas' ? 'Pasteur' : '1er Ancien') + '.');
      if (r[w] && r[w].ok === true) return fail('Déjà approuvé.');
      r[w] = { ok: true, par: who(), le: NOW() };
      push(r, (w === 'pas' ? 'Pasteur' : '1er Ancien') + ' : approbation et accusé de réception');
      LOGX('Budget ' + ST.an + ' : approuvé par le ' + (w === 'pas' ? 'Pasteur' : '1er Ancien'));
      done('Approbation enregistrée.' + (stat(r).k === 'approuve' ? ' La finance peut maintenant accuser réception.' : ''));
    },
    refuser: function (w) {
      var r = rec(EGL(), ST.an), s = stat(r), m = val('ba_motif');
      if (!r || s.k === 'refuse' || s.k === 'actif') return fail('Aucune demande à refuser.');
      if (w === 'pas' ? !canPas() : !canAnc()) return fail('Ce refus est réservé au ' + (w === 'pas' ? 'Pasteur' : '1er Ancien') + '.');
      if (m.length < 5) return fail('Indiquez le motif du refus (5 caractères au moins).');
      r[w] = { ok: false, par: who(), le: NOW(), motif: m };
      push(r, (w === 'pas' ? 'Pasteur' : '1er Ancien') + ' : refus — ' + m);
      LOGX('Budget ' + ST.an + ' : refusé par le ' + (w === 'pas' ? 'Pasteur' : '1er Ancien')); done('Refus enregistré : le budget reste non activé.');
    },
    accuser: function () {
      var r = rec(EGL(), ST.an), s = stat(r);
      if (!canFin()) return fail('L’accusé de réception est réservé à la finance.');
      if (!r || s.k !== 'approuve') return fail('Le Pasteur et le 1er Ancien doivent d’abord approuver.');
      r.fin = { par: who(), le: NOW() }; push(r, 'Finance : accusé de réception — budget activé');
      LOGX('Budget ' + ST.an + ' : accusé de réception de la finance — budget ACTIVÉ'); done('Budget ' + ST.an + ' activé : l’onglet « Budget & suivi financier » est maintenant utilisable.');
    }
  };
  window.gBA = BA; window.gBudgetActive = budgetActive; BA._rec = rec; BA._stat = stat; BA._egl = EGL;

  function stepRow(icon, label, det, c) {
    return '<div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid #e3e8ec"><div style="font-size:20px;width:26px">' + icon + '</div><div><b>' + E(label) + '</b><br><small class=mut style="color:' + (c || '') + '">' + det + '</small></div></div>';
  }
  function stepsHTML(r) {
    var h = '';
    var sec = r && r.sec;
    h += stepRow(sec ? '✅' : '⏳', '1. Secrétariat — vote du comité et envoi', sec ? 'Envoyé par ' + E(sec.par) + ' le ' + E(FRD(sec.le)) + ' · réunion du ' + E(FRJ(sec.date)) + ' · PV ' + E(sec.pv) + (sec.note ? ' · ' + E(sec.note) : '') : 'Pas encore envoyé.');
    ['pas', 'anc'].forEach(function (w) {
      var x = r && r[w], nm = w === 'pas' ? '2. Pasteur' : '3. 1er Ancien';
      h += stepRow(x ? (x.ok ? '✅' : '❌') : '⏳', nm + ' — approbation et accusé de réception', x ? (x.ok ? 'Approuvé par ' : 'Refusé par ') + E(x.par) + ' le ' + E(FRD(x.le)) + (x.motif ? ' · motif : ' + E(x.motif) : '') : (sec ? 'En attente.' : '—'), x && !x.ok ? '#b3372f' : '');
    });
    var f = r && r.fin;
    h += stepRow(f ? '✅' : '⏳', '4. Finance — accusé de réception de l’activation', f ? 'Accusé par ' + E(f.par) + ' le ' + E(FRD(f.le)) : (r && stat(r).k === 'approuve' ? 'À faire par la finance.' : 'Possible après les deux approbations.'));
    return h;
  }
  function viewAct() {
    var egl = EGL(), r = rec(egl, ST.an), s = stat(r), yrs = [YEAR(), YEAR() + 1];
    var h = '<div class=card><h3 style="margin:0 0 6px">🗳️ Activation du budget annuel</h3><p class=mut style="margin:0 0 8px">Église : <b>' + E(egl || '—') + '</b>. Le budget voté par le comité reste <b>désactivé (false)</b> tant que le secrétariat ne l’a pas envoyé, que le Pasteur et le 1er Ancien ne l’ont pas approuvé, et que la finance n’a pas accusé réception.</p>' +
      '<label>Année budgétaire</label><select onchange="gBA.an(this.value)">' + yrs.map(function (y) { return '<option' + (y === ST.an ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>' +
      '<p style="margin:10px 0 0">État : <span class=tag style="background:' + s.c + ';color:#fff">' + E(s.t) + '</span></p></div>';
    if (ST.err) h += '<div class=card><p class=err>⛔ ' + E(ST.err) + '</p></div>';
    if (ST.ok) h += '<div class=card><p style="color:#2e7d32"><b>✅ ' + E(ST.ok) + '</b></p></div>';
    h += '<div class=card><h4 style="margin:0 0 4px">Suivi</h4>' + stepsHTML(r && s.k !== 'none' ? r : null) + '</div>';
    /* actions selon le rôle */
    var a = '';
    if (canSec() && (!r || s.k === 'refuse')) {
      a += '<h4 style="margin:0 0 6px">' + (r ? 'Renvoyer l’activation (après refus)' : 'Activer le budget ' + ST.an) + '</h4>' +
        '<label style="display:flex;gap:8px;align-items:center"><input type=checkbox id=ba_vote style="width:auto"> Le comité a voté et accepté le budget ' + ST.an + '</label>' +
        '<label>Date de la réunion du comité</label><input type=date id=ba_date value="' + E(T0()) + '">' +
        '<label>Référence du procès-verbal / n° de résolution</label><input id=ba_pv maxlength=80 placeholder="ex. PV n°12/' + ST.an + '">' +
        '<label>Note (facultatif)</label><input id=ba_note maxlength=200>' +
        '<div class=row style="margin-top:8px"><button class=pri onclick="gBA.envoyer()">🗳️ Activer le budget ' + ST.an + '</button></div>';
    } else if (canSec() && s.k === 'attente' && !(r.pas && r.pas.ok != null) && !(r.anc && r.anc.ok != null)) {
      a += '<div class=row><button onclick="gBA.retirer()">↩ Retirer la demande</button></div>';
    }
    [['pas', canPas(), 'Pasteur'], ['anc', canAnc(), '1er Ancien']].forEach(function (x) {
      if (x[1] && r && (s.k === 'attente' || s.k === 'approuve') && !(r[x[0]] && r[x[0]].ok != null)) {
        a += '<h4 style="margin:10px 0 6px">Décision du ' + x[2] + '</h4><p class=mut>Le budget ' + ST.an + ' a été voté par le comité (PV ' + E(r.sec.pv) + '). Votre approbation vaut accusé de réception.</p>' +
          '<div class=row><button class=pri onclick="gBA.approuver(\'' + x[0] + '\')">✅ Approuver et accuser réception</button></div>' +
          '<label>Motif (obligatoire pour refuser)</label><input id=ba_motif maxlength=200><div class=row style="margin-top:6px"><button class=ko onclick="gBA.refuser(\'' + x[0] + '\')">❌ Refuser</button></div>';
      }
    });
    if (canFin() && r && s.k === 'approuve') a += '<h4 style="margin:10px 0 6px">Accusé de réception de la finance</h4><p class=mut>Le Pasteur et le 1er Ancien ont approuvé. Votre accusé active l’onglet « Budget & suivi financier ».</p><div class=row><button class=pri onclick="gBA.accuser()">📥 Accuser réception de l’activation</button></div>';
    if (!a && s.k !== 'actif') a = '<p class=mut>Aucune action requise de votre part pour le moment.</p>';
    if (s.k === 'actif') a = '<p style="color:#2e7d32"><b>✅ Budget ' + ST.an + ' actif.</b> <button class=pri onclick="go(\'budget\')">Ouvrir Budget & suivi financier</button></p>';
    h += '<div class=card>' + a + '</div>';
    if (r && r.h && r.h.length) h += '<div class=card><h4 style="margin:0 0 4px">Historique</h4>' + r.h.slice().reverse().map(function (x) { return '<div style="padding:5px 0;border-top:1px solid #e3e8ec"><small class=mut>' + E(FRD(x.d)) + ' · ' + E(x.par) + '</small><br>' + E(x.s) + '</div>'; }).join('') + '</div>';
    return h;
  }

  function lockHTML() {
    var egl = EGL(), s0 = stat(rec(egl, YEAR())), s1 = stat(rec(egl, YEAR() + 1));
    var s = s1.k !== 'none' ? s1 : s0, an = s1.k !== 'none' ? YEAR() + 1 : YEAR();
    return '<div class=card style="border-left:6px solid #b3372f"><h3 style="margin:0 0 6px">🔒 Budget & suivi financier — non activé</h3>' +
      '<p>Le budget de l’année n’est pas encore activé. Il reste <b>désactivé (false)</b> tant que :</p><ol style="margin:6px 0 8px 18px"><li>le secrétariat n’a pas envoyé l’activation après le vote du comité ;</li><li>le Pasteur et le 1er Ancien n’ont pas approuvé (accusé de réception) ;</li><li>la finance n’a pas accusé réception de l’activation.</li></ol>' +
      '<p>État pour ' + an + ' : <span class=tag style="background:' + s.c + ';color:#fff">' + E(s.t) + '</span></p>' +
      (budgetRole() ? '<div class=row><button class=pri onclick="go(\'budgetact\')">🗳️ Ouvrir l’activation du budget</button></div>' : '<p class=mut>Contactez le secrétariat.</p>') + '</div>';
  }

  /* bannière d'accueil : uniquement si une action est attendue du rôle connecté */
  function bannerHTML() {
    if (!budgetRole()) return '';
    var egl = EGL(); if (!egl) return '';
    var msg = '';
    [YEAR(), YEAR() + 1].forEach(function (an) {
      if (msg) return; var r = rec(egl, an), s = stat(r);
      if (s.k === 'attente') { if (canPas() && !(r.pas && r.pas.ok != null)) msg = 'Budget ' + an + ' voté par le comité : votre approbation (Pasteur) est attendue.'; else if (canAnc() && !(r.anc && r.anc.ok != null)) msg = 'Budget ' + an + ' voté par le comité : votre approbation (1er Ancien) est attendue.'; else if (canFin()) msg = 'Budget ' + an + ' : activation envoyée par le secrétariat — en attente des approbations (vous serez invité à accuser réception).'; }
      if (s.k === 'approuve' && canFin()) msg = 'Budget ' + an + ' approuvé par le Pasteur et le 1er Ancien : accusez réception pour activer le budget.';
      if (s.k === 'refuse' && canSec()) msg = 'Budget ' + an + ' refusé : corrigez puis renvoyez l’activation.';
    });
    if (!msg) return '';
    return '<div class=card style="border-left:5px solid #d35400"><div class=row><div><b>🗳️ Activation du budget</b><br><span class=mut>' + E(msg) + '</span></div><button class=pri onclick="go(\'budgetact\')">Ouvrir</button></div></div>';
  }

  /* ═════════════════ 2. ACTUALITÉS DES INSTITUTIONS (super administrateur) ═════════════════ */
  var AI = { edit: null, del: null, img: '', msg: '', err: '', busy: false };
  var ORGT = ['Union', 'Fédération', 'Association', 'Mission', 'Conférence / Champ', 'Division', 'Autre'];
  function pnews(w) { var d = DB(); if (!d) return []; if (!d.portail || typeof d.portail !== 'object') { if (!w) return []; d.portail = {}; } if (!Array.isArray(d.portail.news)) d.portail.news = []; return d.portail.news; }
  function mine() { return pnews(false).filter(function (x) { return x && x.srcMod === 'actusinst'; }).sort(function (a, b) { return (+b.u || 0) - (+a.u || 0); }); }
  function srv(act, body, qs) {
    if (!(window.GS && GS.srvApi)) return Promise.reject(new Error('Serveur non configuré'));
    return GS.srvApi('actus', act, body, qs);
  }
  function orgNames() {
    var d = DB(), s = {}; (d && d.eglises || []).forEach(function (e) { ['union', 'federation', 'district'].forEach(function (k) { if (e && e[k]) s[String(e[k]).trim()] = 1; }); });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
  }
  function shrink(file) {
    return new Promise(function (ok, ko) {
      var fr = new FileReader(); fr.onerror = function () { ko(new Error('lecture impossible')); };
      fr.onload = function () {
        var im = new Image(); im.onerror = function () { ko(new Error('image illisible')); };
        im.onload = function () {
          var q = 0.82, w = Math.min(1000, im.width), h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(im, 0, 0, w, h); var u = c.toDataURL('image/jpeg', q);
          while (u.length > 420000 && q > 0.35) { q -= 0.1; u = c.toDataURL('image/jpeg', q); }
          u.length > 580000 ? ko(new Error('image trop lourde')) : ok(u);
        };
        im.src = String(fr.result);
      };
      fr.readAsDataURL(file);
    });
  }
  function readForm() {
    return { orgType: val('ai_type'), org: val('ai_org'), titre: val('ai_titre'), resume: val('ai_resume'), contenu: val('ai_contenu'), lien: val('ai_lien'), date: val('ai_date') || T0() };
  }
  var AIX = {
    img: function (inp) {
      var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
      shrink(f).then(function (u) { AI.img = u; var p = $('ai_prev'); if (p) p.innerHTML = '<img src="' + u + '" style="max-height:120px;border-radius:8px" alt="">'; })
        .catch(function (e) { AI.err = 'Photo refusée : ' + e.message; REN(); });
    },
    noimg: function () { AI.img = ''; var p = $('ai_prev'); if (p) p.innerHTML = ''; },
    nouveau: function () { AI.edit = null; AI.img = ''; AI.err = AI.msg = ''; AI.del = null; REN(); },
    modifier: function (id) { var x = mine().find(function (y) { return y.id === id; }); AI.edit = id; AI.img = x ? (x.img || '') : ''; AI.err = AI.msg = ''; AI.del = null; REN(); },
    save: function (pub) {
      if (!isSup()) return;
      var f = readForm();
      if (!f.org) { AI.err = 'Indiquez le nom de l’institution (ex. Union du Congo, Fédération…).'; return REN(); }
      if (!f.titre) { AI.err = 'Le titre est obligatoire.'; return REN(); }
      if (!f.contenu) { AI.err = 'Le contenu est obligatoire.'; return REN(); }
      if (f.lien && !/^https?:\/\/[^\s<>"']+$/i.test(f.lien)) { AI.err = 'Le lien officiel doit commencer par http:// ou https://.'; return REN(); }
      var L = pnews(true), old = AI.edit ? L.find(function (y) { return y.id === AI.edit; }) : null;
      var id = old ? old.id : 'ai' + NOW().toString(36) + Math.random().toString(36).slice(2, 6);
      var x = Object.assign({}, old || {}, { id: id, srcMod: 'actusinst', titre: f.titre, resume: f.resume, contenu: f.contenu, org: f.org, orgType: f.orgType, lien: f.lien, img: AI.img, date: f.date, pub: !!pub, u: NOW(), by: who() });
      if (pub && !x.pubAt) x.pubAt = new Date().toISOString();
      if (!x.created) x.created = T0();
      if (old) L[L.indexOf(old)] = x; else L.unshift(x);
      var d = DB(); d.portail.updated = NOW();
      LOGX('Actualité d’institution ' + (pub ? 'publiée' : 'enregistrée (brouillon)') + ' — ' + f.org + ' : ' + f.titre); SAVEX();
      AI.edit = null; AI.img = ''; AI.err = '';
      AI.msg = pub ? 'Actualité publiée.' : 'Brouillon enregistré.';
      AIX.push(x);
    },
    push: function (x) {
      /* publication serveur : visible par TOUS les visiteurs du portail */
      srv('save', { id: x.id, titre: x.titre, resume: x.resume, contenu: x.contenu, org: x.org, orgType: x.orgType, lien: x.lien, img: x.img, date: x.date, pub: !!x.pub })
        .then(function (j) { if (j && j.pubAt && !x.pubAt) { x.pubAt = j.pubAt; SAVEX(); } AI.msg += x.pub ? ' Elle est visible par tous dans le portail (Actualités).' : ''; REN(); })
        .catch(function (e) {
          AI.msg += (x.pub ? ' Publiée sur cet appareil ; ' : ' ') + 'serveur non joint (' + (e && e.message || 'erreur') + '). Pour la rendre visible à tous : relancez « Publier » quand le serveur est joignable, ou exportez portail-public.json depuis « Gérer le portail → Publication ».';
          REN();
        });
      REN();
    },
    bascule: function (id) {
      if (!isSup()) return; var x = mine().find(function (y) { return y.id === id; }); if (!x) return;
      x.pub = !x.pub; if (x.pub && !x.pubAt) x.pubAt = new Date().toISOString(); x.u = NOW();
      LOGX('Actualité d’institution ' + (x.pub ? 'publiée' : 'retirée du portail') + ' — ' + x.titre); SAVEX();
      AI.err = ''; AI.msg = x.pub ? 'Actualité publiée.' : 'Actualité retirée du portail.';
      srv('publier', { id: id, pub: !!x.pub }).then(function () { REN(); }).catch(function (e) {
        /* l'actualité n'existe peut-être pas encore côté serveur : on l'y crée */
        srv('save', { id: x.id, titre: x.titre, resume: x.resume, contenu: x.contenu, org: x.org, orgType: x.orgType, lien: x.lien, img: x.img, date: x.date, pub: !!x.pub }).then(function () { REN(); }).catch(function (e2) { AI.msg += ' (serveur non joint : ' + (e2 && e2.message || 'erreur') + ')'; REN(); });
      });
      REN();
    },
    suppr: function (id) {
      if (AI.del !== id) { AI.del = id; return REN(); }
      var L = pnews(true), i = L.findIndex(function (y) { return y.id === id; });
      if (i >= 0) { var t = L[i].titre; L.splice(i, 1); LOGX('Actualité d’institution supprimée — ' + t); }
      try { var p = DB().portail; (p.del = Array.isArray(p.del) ? p.del : []); if (p.del.indexOf(id) < 0) p.del.push(id); } catch (e) {}
      SAVEX(); AI.del = null; AI.msg = 'Actualité supprimée.'; AI.err = '';
      srv('supprimer', { id: id }).catch(function () {}).then(function () { REN(); }); REN();
    }
  };
  window.gAI = AIX;

  function viewActus() {
    if (!isSup()) return '<div class=card><p class=err>⛔ Réservé au super administrateur.</p></div>';
    var L = mine(), x = AI.edit ? L.find(function (y) { return y.id === AI.edit; }) : null; x = x || {};
    var h = '<div class=card><h3 style="margin:0 0 6px">📰 Actualités des institutions</h3><p class=mut style="margin:0">Ajoutez ici les actualités et informations des Unions, fédérations, associations et missions. Une fois <b>publiées</b>, elles apparaissent pour tous les visiteurs dans la page <b>Actualités</b> du portail, avec le nom de l’institution.</p></div>';
    if (AI.err) h += '<div class=card><p class=err>⛔ ' + E(AI.err) + '</p></div>';
    if (AI.msg) h += '<div class=card><p style="color:#2e7d32"><b>✅ ' + E(AI.msg) + '</b></p></div>';
    h += '<div class=card><h4 style="margin:0 0 6px">' + (AI.edit ? 'Modifier l’actualité' : '＋ Nouvelle actualité') + '</h4>' +
      '<label>Type d’institution</label><select id=ai_type>' + ORGT.map(function (o) { return '<option' + (x.orgType === o ? ' selected' : '') + '>' + E(o) + '</option>'; }).join('') + '</select>' +
      '<label>Nom de l’institution</label><input id=ai_org list=ai_orgs maxlength=160 value="' + E(x.org || '') + '" placeholder="Ex. Union des Églises du Congo, Fédération du Katanga, Mission…"><datalist id=ai_orgs>' + orgNames().map(function (n) { return '<option value="' + E(n) + '">'; }).join('') + '</datalist>' +
      '<label>Titre</label><input id=ai_titre maxlength=200 value="' + E(x.titre || '') + '">' +
      '<label>Résumé (aperçu, facultatif)</label><input id=ai_resume maxlength=300 value="' + E(x.resume || '') + '">' +
      '<label>Contenu</label><textarea id=ai_contenu style="min-height:180px">' + E(x.contenu || '') + '</textarea>' +
      '<label>Date de l’actualité</label><input type=date id=ai_date value="' + E(x.date || T0()) + '">' +
      '<label>Lien officiel (facultatif)</label><input id=ai_lien maxlength=300 value="' + E(x.lien || '') + '" placeholder="https://…">' +
      '<label>Photo (facultatif)</label><input type=file accept="image/*" onchange="gAI.img(this)"><div id=ai_prev style="margin-top:6px">' + (AI.img ? '<img src="' + E(AI.img) + '" style="max-height:120px;border-radius:8px" alt="">' : '') + '</div>' + (AI.img ? '<button type=button onclick="gAI.noimg()">Retirer la photo</button>' : '') +
      '<div class=row style="margin-top:10px"><button class=pri onclick="gAI.save(true)">📣 Publier dans le portail</button><button onclick="gAI.save(false)">💾 Enregistrer en brouillon</button>' + (AI.edit ? '<button onclick="gAI.nouveau()">Annuler</button>' : '') + '</div></div>';
    h += '<div class=card><h4 style="margin:0 0 6px">Actualités enregistrées (' + L.length + ')</h4>' + (L.length ? L.map(function (y) {
      return '<div style="padding:8px 0;border-top:1px solid #e3e8ec"><span class=tag>' + E((y.orgType ? y.orgType + ' · ' : '') + y.org) + '</span> ' + (y.pub ? '<span class=tag style="background:#2e7d32;color:#fff">Publié</span>' : '<span class=tag style="background:#b3372f;color:#fff">Brouillon</span>') + '<br><b>' + E(y.titre) + '</b><br><small class=mut>' + E(FRJ(y.date)) + (y.pubAt ? ' · publié le ' + E(FRJ(String(y.pubAt).slice(0, 10))) : '') + '</small>' +
        '<div class=row style="margin-top:6px"><button onclick="gAI.modifier(\'' + E(y.id) + '\')">Modifier</button><button onclick="gAI.bascule(\'' + E(y.id) + '\')">' + (y.pub ? 'Retirer du portail' : 'Publier') + '</button><button class=ko onclick="gAI.suppr(\'' + E(y.id) + '\')">' + (AI.del === y.id ? '⚠ Confirmer la suppression' : '🗑 Supprimer') + '</button></div></div>';
    }).join('') : '<p class=mut>Aucune actualité d’institution pour le moment.</p>') + '</div>';
    return h;
  }

  /* lecture PUBLIQUE (portail) : actualités publiées sur le serveur, visibles par tous les visiteurs */
  function poke() { try { if (!ME()) window.dispatchEvent(new Event('hashchange')); } catch (e) {} }
  function loadPub() {
    if (typeof fetch !== 'function' || !/^https?:$/.test(location.protocol)) return;
    fetch('api/actus.php?a=liste', { credentials: 'omit', cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !Array.isArray(j.actus)) return;
      var ids = (window.__gActus || []).map(function (x) { return x.id; }).join('|');
      window.__gActus = j.actus.filter(function (x) { return x && x.id && x.titre && x.pub !== false; }).map(function (x) {
        return { id: String(x.id), titre: String(x.titre), resume: String(x.resume || ''), contenu: String(x.contenu || ''), img: String(x.img || ''), org: String(x.org || ''), orgType: String(x.orgType || ''), lien: String(x.lien || ''), pubAt: String(x.pubAt || ''), date: String(x.date || ''), u: +x.u || 0, pub: true };
      });
      if ((window.__gActus || []).map(function (x) { return x.id; }).join('|') !== ids) poke();
    }).catch(function () {});
  }

  /* ═════════════════ branchement (enveloppes, sans rien retirer) ═════════════════ */
  function reg() {
    if (typeof MODS === 'undefined' || typeof V === 'undefined' || !V) return false;
    try {
      if (!MODS.some(function (m) { return m[0] === 'budgetact'; })) MODS.push(['budgetact', 'Activation du budget']);
      if (!MODS.some(function (m) { return m[0] === 'actusinst'; })) MODS.push(['actusinst', 'Actualités des institutions']);
      if (typeof ALL !== 'undefined' && Array.isArray(ALL)) ['budgetact', 'actusinst'].forEach(function (k) { if (ALL.indexOf(k) < 0) ALL.push(k); });
      if (typeof IC !== 'undefined') { IC.budgetact = IC.budgetact || '🗳️'; IC.actusinst = IC.actusinst || '📰'; }
      if (typeof GR !== 'undefined' && Array.isArray(GR)) {
        var gf = GR.find(function (g) { return g[0] === 'Finance'; }), ga = GR.find(function (g) { return g[0] === 'Administration'; });
        if (gf && gf[1].indexOf('budgetact') < 0) gf[1].push('budgetact');
        if (ga && ga[1].indexOf('actusinst') < 0) ga[1].push('actusinst');
      }
    } catch (e) {}
    if (!V.budgetact) V.budgetact = function () { return viewAct(); };
    if (!V.actusinst) V.actusinst = function () { return viewActus(); };
    return true;
  }
  function wrapAll() {
    if (!reg()) return false;
    var c = window.can;
    if (typeof c === 'function' && !c.__ba) {
      var w = function (m) { if (m === 'budgetact') return budgetRole(); if (m === 'actusinst') return isSup(); return c.apply(this, arguments); };
      Object.keys(c).forEach(function (k) { try { w[k] = c[k]; } catch (e) {} }); w.__ba = 1; window.can = w;
    }
    /* accès direct : même si une autre couche de droits (can) masque nos deux modules, le rôle autorisé y accède ; sinon le contrôle normal s'applique */
    if (typeof window.go === 'function' && !window.go.__baGo) {
      var og = window.go;
      var ng = function (m) {
        if ((m === 'budgetact' || m === 'actusinst') && typeof me !== 'undefined' && me && !window._sessionClosed && (m === 'budgetact' ? budgetRole() : isSup()) && typeof V[m] === 'function') {
          try {
            cur = m; try { att = []; } catch (e) {}
            if (innerWidth < 800) { var nv = $('nav'); if (nv) nv.classList.remove('on'); document.body.classList.remove('mo'); }
            document.querySelectorAll('nav a').forEach(function (a) { a.classList.toggle('cur', a.id === 'n_' + m); });
            $('main').innerHTML = V[m](); scrollTo(0, 0); return;
          } catch (e) { try { console.error('[c011] ' + m, e); } catch (_) {} }
        }
        return og.apply(this, arguments);
      };
      ng.__baGo = 1; window.go = ng;
    }
    if (typeof V.budget === 'function' && !V.budget.__ba) {
      var vb = V.budget; var nb = function () { if (budgetActive()) return vb.apply(this, arguments); return lockHTML(); }; nb.__ba = 1; Object.keys(vb).forEach(function (k) { try { nb[k] = vb[k]; } catch (e) {} }); V.budget = nb;
    }
    if (typeof V.accueil === 'function' && !V.accueil.__ba) {
      var va = V.accueil; var na = function () { var h = va.apply(this, arguments); if (typeof h === 'string') { try { h = bannerHTML() + h; } catch (e) {} } return h; }; na.__ba = 1; Object.keys(va).forEach(function (k) { try { na[k] = va[k]; } catch (e) {} }); V.accueil = na;
    }
    if (typeof V.superadmin === 'function' && !V.superadmin.__ba) {
      var vs = V.superadmin; var ns = function () {
        var h = vs.apply(this, arguments);
        if (typeof h === 'string' && isSup()) h += '<div class=card style="border-left:5px solid #b49a55"><h3 style="margin:0 0 6px">📰 Actualités des institutions</h3><p class=mut>Publiez les actualités des Unions, fédérations, associations et missions : elles apparaissent dans le portail (Actualités), lisibles par tous.</p><div class=row><button class=pri onclick="go(\'actusinst\')">Ouvrir l’éditeur d’actualités</button></div></div>';
        return h;
      }; ns.__ba = 1; Object.keys(vs).forEach(function (k) { try { ns[k] = vs[k]; } catch (e) {} }); V.superadmin = ns;
    }
    return true;
  }
  var n = 0, t = setInterval(function () { try { wrapAll(); } catch (e) {} if (++n > 120) clearInterval(t); }, 1000);
  try { wrapAll(); } catch (e) {}
  loadPub(); setInterval(loadPub, 300000);
})();
