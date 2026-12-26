/* GEGISS · c009 — Stabilité (16/12)
   1) Fin de la boucle « modification(s) de membre refusée(s) » : la fiche du serveur est adoptée sur place, sans relecture complète ni redessin de l'écran.
   2) Les modules ouverts dans un cadre (Gereg P, Hymnes, Régie…) ne sont plus redessinés (donc vidés) par un rafraîchissement automatique.
   3) Les messages répétitifs (« Membre introuvable », « refusée ») ne s'empilent plus : un seul message à la fois, non bloquant.
   Ce fichier ne modifie, ne déplace et ne supprime rien : il s'ajoute aux autres. */
(function(){
'use strict';
if(window.__gg009)return;window.__gg009=1;
var LOG=[];function note(m){try{LOG.push(new Date().toISOString()+' '+m);if(LOG.length>60)LOG.shift();window.__gg009log=LOG}catch(e){}}

/* ── 3) messages : même texte = au plus une fois par fenêtre de temps ── */
var seen={};
function wrapAlert(){
  var base=window.alert;if(typeof base!=='function'||base.__gg009)return;
  var f=function(m){
    var s=String(m==null?'':m),k=null,win=0;
    if(/modification\(s\) de membre refus/i.test(s)){k='refus';win=90000}
    else if(/membre introuvable|fiche membre introuvable/i.test(s)){k='intr';win=30000}
    else if(/Serveur injoignable/i.test(s)){k='net';win=60000}
    if(k){var t=Date.now();if(seen[k]&&t-seen[k]<win){note('message masqué ('+k+')');return}seen[k]=t}
    return base.apply(this,arguments)};
  f.__gg009=1;window.alert=f}
wrapAlert();
/* certains modules réinstallent leur propre alert après nous : on vérifie quelques fois */
var n=0,iv=setInterval(function(){wrapAlert();if(++n>20)clearInterval(iv)},1500);

/* ── 2) cadres de modules : pas de redessin automatique ── */
var lastUser=0;
['click','keydown','touchstart','pointerdown'].forEach(function(ev){document.addEventListener(ev,function(){lastUser=Date.now()},true)});
function moduleOpen(){try{return !!document.querySelector('#main iframe[src*="gegiss-p.html"],#main iframe[src*="gegiss-hymnes"],#main iframe[src*="gegiss-regie"],#main iframe[src*="hymne-viewer"],#main iframe.gg-modframe')}catch(e){return false}}
window.__ggModuleOpen=moduleOpen;
function wrapGo(){
  var g=window.go;if(typeof g!=='function'||g.__gg009)return;
  var w=function(m){
    try{if(typeof cur!=='undefined'&&m===cur&&moduleOpen()&&Date.now()-lastUser>1500){note('redessin automatique évité : '+m);return}}catch(e){}
    return g.apply(this,arguments)};
  w.__gg009=1;
  try{window.go=w}catch(e){}
  try{go=w}catch(e){}}
wrapGo();window.addEventListener('load',wrapGo);setTimeout(wrapGo,800);setTimeout(wrapGo,3000);

/* ── 1) conflits de fiches membres ── */
var T=[];
window.__gegissBad=function(bad){
  try{
    var S=window.__srv;if(!S||!Array.isArray(bad))return false;
    var now=Date.now();T=T.filter(function(t){return now-t<120000});T.push(now);
    var all=true,adopted=0;
    bad.forEach(function(b){
      try{
        var id=String(b&&b.id);
        if(b&&b.status===409&&b.current&&b.current.data){
          var m=(db.membres||[]).find(function(z){return z&&String(z.id)===id});
          var d=b.current.data;
          if(m){Object.keys(m).forEach(function(k){if(!(k in d))delete m[k]});Object.assign(m,d)}
          S.snap.set(id,JSON.stringify(d));S.ver.set(id,b.current.v);adopted++}
        else all=false}catch(e){all=false}});
    note('conflit : '+adopted+' fiche(s) adoptée(s) depuis le serveur, '+bad.length+' refus');
    if(adopted){try{if(typeof save==='function')save()}catch(e){}
      /* un seul redessin, jamais si un module est ouvert */
      try{if(!moduleOpen()&&typeof go==='function'&&typeof cur!=='undefined'&&typeof me!=='undefined'&&me)go(cur)}catch(e){}}
    /* tout a été adopté : inutile de tout relire. Sinon : relecture, mais pas plus de 2 fois en 2 minutes */
    return all||T.length>=3}
  catch(e){return false}};

/* ── 4) Espace membre : ses raccourcis n'apparaissent plus dans le tableau de bord général du personnel (masqués, rien n'est supprimé) ── */
function hideMemberQA(){
  try{if(typeof me==='undefined'||!me)return;
    document.querySelectorAll('#main #v50qa button[onclick]').forEach(function(b){
      var o=b.getAttribute('onclick')||'';
      if(/v50Assist|v50Badge|v50Rem\(|v50MyTal/.test(o)&&b.style.display!=='none'){b.style.display='none';b.setAttribute('data-gg-membre','1')}})}catch(e){}}
setInterval(hideMemberQA,1200);
})();
