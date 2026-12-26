/* GEGISS — module « Gegiss Hymnes & Louanges » : menu général (Musique + Accueil) et Espace Membre.
   Ajout pur : aucune fonction existante n'est supprimée ; le module est ouvert à tout utilisateur connecté (lecture seule).
   Le recueil est le fichier gegiss-hymnes.html (même origine), affiché dans un cadre. */
(function(){'use strict';
if(window.__c008)return;window.__c008=1;
var K='hymnesGG',URL='gegiss-hymnes.html?v=1',NOM='Gegiss Hymnes & Louanges';
function $$(i){return document.getElementById(i)}
function frame(h){return '<iframe title="'+NOM+'" src="'+URL+'" loading="lazy" style="width:100%;height:'+h+';border:0;border-radius:14px;background:#fff" allow="autoplay"></iframe>'}
/* 1. Module du menu général */
try{if(typeof MODS!=='undefined'&&!MODS.some(function(x){return x[0]===K}))MODS.push([K,NOM])}catch(e){}
try{if(typeof IC!=='undefined')IC[K]='🎵'}catch(e){}
/* Menu classique (versions sans barre latérale V1.55) : le module est ajouté au groupe « Musique » s'il existe, sinon à « Général » */
try{if(typeof GR!=='undefined'&&Array.isArray(GR)&&!GR.some(function(g){return g[1].indexOf(K)>=0})){var g1=GR.filter(function(g){return /musique/i.test(g[0])})[0]||GR.filter(function(g){return g[0]==='Général'})[0]||GR[0];if(g1)g1[1].push(K)}}catch(e){}
try{if(typeof V!=='undefined'&&typeof V[K]!=='function')V[K]=function(){return '<div class=card style="padding:10px"><div class=row style="margin-bottom:8px"><h2 style="margin:0">🎵 '+NOM+'</h2><a class=pri href="'+URL+'" target="_blank" rel="noopener" style="text-decoration:none;padding:8px 12px;border-radius:10px">Plein écran ↗</a></div>'+frame('calc(100vh - 170px);min-height:520px')+'</div>'}}catch(e){}
/* 2. Accès autorisé à tout utilisateur connecté (pas de tentative non autorisée comptée) */
(function(){var o=window.can;if(typeof o!=='function'||o.__c008)return;var w=function(m){if(m===K){try{return !!(typeof me!=='undefined'&&me&&!me.blocked)}catch(e){return false}}return o.apply(this,arguments)};w.__c008=1;window.can=w;try{can=w}catch(e){}})();
/* 2b. Barre latérale (toutes versions) : ajoute l'entrée sous « Partitions & ressources » si le menu ne la contient pas déjà */
function sideFix(){try{var nav=document.getElementById('nav');if(!nav)return;
  var ref=nav.querySelector('a[data-m="dep_musique"]');
  if(ref&&!ref.parentNode.querySelector('a[data-m="'+K+'"]')){
    var c=ref.cloneNode(true);c.setAttribute('data-m',K);c.setAttribute('data-lid','hymnes-gegiss');c.removeAttribute('id');c.removeAttribute('aria-current');c.classList.remove('cur');
    c.setAttribute('onclick',"go('"+K+"')");
    var sp=c.querySelectorAll('span'),tx=c.querySelector('.v55tx');
    if(tx){tx.textContent=NOM}else{c.textContent='';c.innerHTML='<span aria-hidden="true">🎵</span>'+NOM}
    var ic=c.querySelector('.v55li');if(ic)ic.textContent='🎵';
    ref.insertAdjacentElement('afterend',c)}
}catch(e){}}
setInterval(sideFix,1500);
/* 3. Espace Membre : fenêtre plein écran + carte d'accès */
window.gegissHymnes=function(){
  if($$('c008Ov'))return;
  var o=document.createElement('div');o.id='c008Ov';o.setAttribute('role','dialog');o.setAttribute('aria-label',NOM);
  o.style.cssText='position:fixed;inset:0;z-index:99998;background:#eef6ff;display:flex;flex-direction:column';
  o.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#0756a5;color:#fff"><b style="color:#fff">🎵 '+NOM+'</b><button type="button" id="c008X" style="width:auto;padding:7px 12px;border-radius:10px;border:0;background:#fff;color:#0756a5;font-weight:700;cursor:pointer">← Retour</button></div>'+frame('100%').replace('style="','style="flex:1;border-radius:0;');
  document.body.appendChild(o);
  function close(){o.remove();document.removeEventListener('keydown',kd)}
  function kd(e){if(e.key==='Escape')close()}
  document.addEventListener('keydown',kd);$$('c008X').onclick=close};
function card(){return '<div class=card id="c008Card"><h3 style="margin:0 0 6px">🎵 '+NOM+'</h3><p class=mut>Chantez et louez Dieu avec les hymnes : recherche par numéro ou titre, favoris et lecture des paroles.</p><p><button type="button" class=pri onclick="gegissHymnes()">Ouvrir les hymnes</button></p></div>'}
function injectMember(){var r=$$('root');if(!r||$$('c008Card'))return;var cs=r.querySelectorAll('.card');if(!cs.length||!/Bonjour/.test(cs[0].textContent||''))return;cs[0].insertAdjacentHTML('afterend',card())}
function hook(){var f=window.memberHome;if(typeof f!=='function'||f.__c008)return false;var w=function(){var r=f.apply(this,arguments);try{injectMember()}catch(e){}return r};w.__c008=1;window.memberHome=w;try{memberHome=w}catch(e){}return true}
if(!hook()){var n=0,t=setInterval(function(){if(hook()||++n>40)clearInterval(t)},500)}
/* Portail public (espace membre moderne) : bouton discret si le panneau membre est ouvert */
window.addEventListener('message',function(){});
})();
