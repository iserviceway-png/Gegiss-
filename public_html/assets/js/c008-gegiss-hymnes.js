/* GEGISS — modules « Gegiss Hymnes & Louanges » (français), « … — Tshiluba » et « Régie des annonces » :
   menu général (Musique + Accueil, barre latérale et menu classique) et Espace Membre.
   Ajout pur : aucune fonction existante n'est supprimée ; ouverts à tout utilisateur connecté (lecture seule).
   Chaque recueil est un fichier HTML de même origine, affiché dans un cadre. */
(function(){'use strict';
if(window.__c008)return;window.__c008=1;
var LIST=[
 {k:'hymnesGG',url:'gegiss-hymnes.html?v=2',nom:'Gegiss Hymnes & Louanges',court:'Ouvrir les hymnes',desc:'Chantez et louez Dieu avec les hymnes : recherche par numéro ou titre, favoris et lecture des paroles.',lid:'hymnes-gegiss',ref:'dep_musique',membre:1,lbl:'Hymnes en français'},
 {k:'hymnesTSH',url:'gegiss-hymnes-tshiluba.html?v=1',nom:'Gegiss Hymnes & Louanges — Tshiluba',court:'Ouvrir les hymnes Tshiluba',desc:'Recueil de 200 cantiques en Tshiluba : recherche par numéro, titre ou mot, favoris et paroles.',lid:'hymnes-tshiluba',ref:'dep_musique',membre:1,lbl:'Hymnes en Tshiluba'}
 ,{k:'regieAnn',url:'gegiss-regie-annonces.html?v=1',nom:'Régie des annonces',lid:'regie-annonces',ref:'gcultes',icon:'📢'}
 ,{k:'geregP',url:'gegiss-p.html?v=7',nom:'Gereg P — Studio de présentations',lid:'gereg-p',ref:'gcultes',icon:'🎞️',inapp:1}
];
function $$(i){return document.getElementById(i)}
function byK(k){return LIST.filter(function(x){return x.k===k})[0]}
function frame(m,h){return '<iframe class="gg-modframe" title="'+m.nom+'" src="'+m.url+'" style="width:100%;height:'+h+';border:0;border-radius:14px;background:#fff" allow="autoplay; fullscreen" allowfullscreen></iframe>'}
LIST.forEach(function(m){
  try{if(typeof MODS!=='undefined'&&!MODS.some(function(x){return x[0]===m.k}))MODS.push([m.k,m.nom])}catch(e){}
  try{if(typeof IC!=='undefined')IC[m.k]=m.icon||'🎵'}catch(e){}
  try{if(typeof GR!=='undefined'&&Array.isArray(GR)&&!GR.some(function(g){return g[1].indexOf(m.k)>=0})){var g1=GR.filter(function(g){return /musique/i.test(g[0])})[0]||GR.filter(function(g){return g[0]==='Général'})[0]||GR[0];if(g1)g1[1].push(m.k)}}catch(e){}
  try{if(typeof V!=='undefined'&&typeof V[m.k]!=='function')V[m.k]=function(){return '<div class=card style="padding:10px"><div class=row style="margin-bottom:8px"><h2 style="margin:0">'+(m.icon||'🎵')+' '+m.nom+'</h2>'+(m.inapp?'<button class=pri type=button onclick="var f=this.parentNode.parentNode.getElementsByTagName(String.fromCharCode(105,102,114,97,109,101))[0];if(f&&f.requestFullscreen)f.requestFullscreen()" style="padding:8px 12px;border-radius:10px">Plein écran</button>':'<a class=pri href="'+m.url+'" target="_blank" rel="noopener" style="text-decoration:none;padding:8px 12px;border-radius:10px">Plein écran ↗</a>')+'</div>'+frame(m,m.inapp?'calc(100vh - 120px);min-height:640px':'calc(100vh - 170px);min-height:520px')+'</div>'}}catch(e){}
});
/* Accès autorisé à tout utilisateur connecté (aucune tentative non autorisée comptée) */
(function(){var o=window.can;if(typeof o!=='function'||o.__c008)return;var w=function(m){if(byK(m)){try{return !!(typeof me!=='undefined'&&me&&!me.blocked)}catch(e){return false}}return o.apply(this,arguments)};w.__c008=1;window.can=w;try{can=w}catch(e){}})();
/* Barre latérale : entrées sous « Partitions & ressources » si le menu ne les contient pas */
function sideFix(){try{var nav=$$('nav');if(!nav)return;var lastBy={};
  LIST.forEach(function(m){
    var ref=nav.querySelector('a[data-m="'+m.ref+'"]');if(!ref)return;
    var ex=nav.querySelector('a[data-m="'+m.k+'"]');
    if(ex){lastBy[m.ref]=ex;return}
    var c=ref.cloneNode(true),ic=m.icon||'🎵';c.setAttribute('data-m',m.k);c.setAttribute('data-lid',m.lid);c.removeAttribute('id');c.removeAttribute('aria-current');c.classList.remove('cur');
    c.setAttribute('onclick',"go('"+m.k+"')");
    var tx=c.querySelector('.v55tx');
    if(tx){tx.textContent=m.nom}else{c.innerHTML='<span aria-hidden="true">'+ic+'</span>'+m.nom}
    var li=c.querySelector('.v55li');if(li)li.textContent=ic;
    (lastBy[m.ref]||ref).insertAdjacentElement('afterend',c);lastBy[m.ref]=c})
}catch(e){}}
setInterval(sideFix,1500);
/* Espace Membre : fenêtre plein écran + cartes d'accès */
window.gegissHymnes=function(k){
  var m=byK(k||'hymnesGG')||LIST[0];
  if($$('c008Ov'))return;
  var o=document.createElement('div');o.id='c008Ov';o.setAttribute('role','dialog');o.setAttribute('aria-label',m.nom);
  o.style.cssText='position:fixed;inset:0;z-index:99998;background:#eef6ff;display:flex;flex-direction:column';
  o.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#0756a5;color:#fff"><b style="color:#fff">🎵 '+m.nom+'</b><button type="button" id="c008X" style="width:auto;padding:7px 12px;border-radius:10px;border:0;background:#fff;color:#0756a5;font-weight:700;cursor:pointer">← Retour</button></div>'+frame(m,'100%').replace('style="','style="flex:1;border-radius:0;');
  document.body.appendChild(o);
  function close(){o.remove();document.removeEventListener('keydown',kd)}
  function kd(e){if(e.key==='Escape')close()}
  document.addEventListener('keydown',kd);$$('c008X').onclick=close};
function card(){return '<div class=card id="c008Card"><h3 style="margin:0 0 6px">🎵 Gegiss Hymnes &amp; Louanges</h3><p class=mut>Chantez et louez Dieu : recherche par numéro ou titre, favoris et lecture des paroles.</p><p>'+LIST.filter(function(m){return m.membre}).map(function(m){return '<button type="button" class=pri style="margin:0 6px 6px 0" onclick="gegissHymnes(\''+m.k+'\')">'+m.lbl+'</button>'}).join('')+'</p></div>'}
function injectMember(){var r=$$('root');if(!r||$$('c008Card'))return;var cs=r.querySelectorAll('.card');if(!cs.length||!/Bonjour/.test(cs[0].textContent||''))return;cs[0].insertAdjacentHTML('afterend',card())}
function hook(){var f=window.memberHome;if(typeof f!=='function'||f.__c008)return false;var w=function(){var r=f.apply(this,arguments);try{injectMember()}catch(e){}return r};w.__c008=1;window.memberHome=w;try{memberHome=w}catch(e){}return true}
if(!hook()){var n=0,t=setInterval(function(){if(hook()||++n>40)clearInterval(t)},500)}

/* Pont finance pour Gereg P : dîme totale / offrande totale par devise (lecture seule, selon les droits de l'utilisateur) */
window.__gpFinance=function(o){o=o||{};
 try{if(typeof can==='function'&&!can('finance'))return{error:'Accès à la finance non autorisé pour votre compte.'};
  if(typeof db==='undefined'||!db||!db.entrees)return{error:'Données financières non chargées : ouvrez d’abord le module Finance dans GEGISS.'};
  var L=(typeof own==='function'?own(db.entrees):db.entrees)||[];
  var ce='';try{ce=(typeof curEgl==='function'&&curEgl())||''}catch(e){}
  if(o.scope!=='all'&&ce){var z=function(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase()};var f=L.filter(function(x){return !x.egl||z(x.egl)===z(ce)});L=f}
  var fr=o.from||'',to=o.to||'';
  L=L.filter(function(x){var d=String(x.date||'').slice(0,10);return(!fr||d>=fr)&&(!to||d<=to)});
  var m={},n=0,dn={};
  L.forEach(function(x){var t=String(x.type||''),v=+x.montant||0;if(!v)return;var dv=x.dev||'CDF';var r=m[dv]||(m[dv]={dev:dv,dime:0,offrande:0,autre:0});
   if(/d[iî]me/i.test(t))r.dime+=v;else if(/offrande/i.test(t))r.offrande+=v;else r.autre+=v;n++;var pp=String(x.pers||x.par||'').trim().toLowerCase();if(pp&&!/^(anonyme|culte|collecte)/.test(pp))dn[pp]=1});
  var rows=Object.keys(m).sort().map(function(k){return m[k]});
  return{rows:rows,count:n,donateurs:Object.keys(dn).length,church:ce||'toutes vos églises',from:fr,to:to}
 }catch(e){return{error:'Lecture des données impossible.'}}};
window.__gpApi=function(act,body,qs){return GS.srvApi('presentations',act,body,qs)};
})();
