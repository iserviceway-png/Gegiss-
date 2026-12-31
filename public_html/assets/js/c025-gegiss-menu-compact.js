/* GEGISS c025 — menu général compact : Thème d'affichage, Apparence, Églises et demandes (et Auto-réparation)
   sont regroupés dans une seule entrée repliable. Rien n'est supprimé : les éléments sont seulement déplacés. */
(function () {
  'use strict';
  if (window.__gg_c025) return; window.__gg_c025 = 1;
  var IDS = ['gnavt', 'pxskbtn', 'ggeNav', 'ggHealNav'];
  var LAB = { gnavt: 'Thème d’affichage', pxskbtn: 'Apparence', ggHealNav: 'Auto-réparation' };
  var KEY = 'gg_menu_grp_open';
  var st = document.createElement('style');
  st.textContent = '#ggTopGrp{border-bottom:1px solid var(--bd,#d9dee5)}#ggTopGrp>a.gg-gt{display:flex;justify-content:space-between;align-items:center;padding:11px 16px;cursor:pointer;font-weight:600}' +
    '#ggTopGrp>a.gg-gt .gg-n{background:#b42318;color:#fff;border-radius:10px;font-size:11px;padding:1px 7px;margin-left:8px;font-weight:600}' +
    '#ggTopGrp>a.gg-gt::after{content:"";width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);transition:transform .15s;margin-left:auto;opacity:.6}' +
    '#ggTopGrp.open>a.gg-gt::after{transform:rotate(-135deg)}#ggTopGrp .gg-sub{display:none;background:rgba(127,127,127,.07)}#ggTopGrp.open .gg-sub{display:block}' +
    '#ggTopGrp .gg-sub>*{display:block!important}#ggTopGrp .gg-sub a{display:block;padding:8px 16px 8px 28px!important;font-size:.93em;border-bottom:0!important;cursor:pointer}' +
    '#ggTopGrp .gg-sub a:hover{background:rgba(127,127,127,.12)}@media (prefers-reduced-motion:reduce){#ggTopGrp>a.gg-gt::after{transition:none}}';
  document.head.appendChild(st);
  function open_() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function setOpen(g, v) { g.classList.toggle('open', v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  function tick() {
    var nav = document.getElementById('nav'); if (!nav) return;
    var els = IDS.map(function (i) { return document.getElementById(i); }).filter(Boolean);
    if (!els.length) return;
    var g = document.getElementById('ggTopGrp');
    if (!g) {
      g = document.createElement('div'); g.id = 'ggTopGrp';
      g.innerHTML = '<a class="gg-gt" role="button" tabindex="0" aria-expanded="false"><span>Affichage et demandes<b class="gg-n" style="display:none"></b></span></a><div class="gg-sub"></div>';
      var t = g.firstChild, f = function () { var v = !g.classList.contains('open'); setOpen(g, v); t.setAttribute('aria-expanded', v); };
      t.onclick = f; t.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
      if (open_()) { g.classList.add('open'); t.setAttribute('aria-expanded', 'true'); }
      var who = nav.querySelector('.who'); if (who && who.nextSibling) nav.insertBefore(g, who.nextSibling); else nav.insertBefore(g, nav.firstChild);
    }
    var sub = g.querySelector('.gg-sub');
    els.forEach(function (e) {
      if (e.parentNode !== sub) sub.appendChild(e);
      var a = e.tagName === 'A' ? e : e.querySelector('a');
      if (a && LAB[e.id] && a.textContent !== LAB[e.id]) a.textContent = LAB[e.id];
    });
    /* pastille : nombre de demandes d'églises en attente */
    var ge = document.getElementById('ggeNav'), n = g.querySelector('.gg-n'), c = ge ? parseInt(ge.getAttribute('data-n') || '0', 10) : 0;
    if (n) { var s = c > 0 ? String(c) : ''; if (n.textContent !== s) n.textContent = s; n.style.display = c > 0 ? '' : 'none'; }
  }
  try { new MutationObserver(function () { tick(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  setInterval(tick, 1500);
})();
