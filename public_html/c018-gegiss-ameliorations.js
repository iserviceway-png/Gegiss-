/* GEGISS — c018 : améliorations des modules Gouvernance / PV / Patrimoine / Affectation Pasteur.
   1) Module « Affectation » existant : le nom du nouveau responsable se choisit dans le répertoire des pasteurs (liste de suggestions).
   2) Rappels : une notification discrète quand une affectation prévue arrive à échéance (7 jours) ou est en retard.
   Additif : ne modifie ni ne supprime rien. Aucune boîte de dialogue bloquante. */
(function(){'use strict';
if(window.__c018)return;window.__c018=1;
function srvOn(){try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi}catch(e){return false}}
function ME(){try{return typeof me!=='undefined'?me:null}catch(e){return null}}
function allowed(){var u=ME();return !!(u&&!u.blocked&&(u.sup||['admin','secretaire','admin_limite','pasteur'].indexOf(String(u.role||''))>=0))}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var CACHE={pastors:null,movements:null,t:0};
function localData(){try{var d=typeof db!=='undefined'?db:null;if(d&&d.pasteurs&&(d.pasteurs.pastors||[]).length)return{pastors:d.pasteurs.pastors,movements:d.pasteurs.movements||[]}}catch(e){}return null}
function load(){var l=localData();if(l){CACHE.pastors=l.pastors;CACHE.movements=l.movements;CACHE.t=Date.now();return Promise.resolve(CACHE)}
  if(!srvOn()||!allowed())return Promise.resolve(CACHE);
  if(Date.now()-CACHE.t<600000&&CACHE.pastors)return Promise.resolve(CACHE);
  return GS.srvApi('pasteurs','load').then(function(r){CACHE.pastors=r.pastors||[];CACHE.movements=r.movements||[];CACHE.t=Date.now();return CACHE}).catch(function(){return CACHE})}

/* 1 ─ suggestions dans le module Affectation */
function plug(){var inp=document.getElementById('v23nom');if(!inp||inp.getAttribute('data-c018'))return;inp.setAttribute('data-c018','1');
  load().then(function(c){var P=(c.pastors||[]).filter(function(p){return p.status!=='archive'&&p.status!=='decede'});if(!P.length)return;
    var dl=document.getElementById('gg_pas_dl');if(!dl){dl=document.createElement('datalist');dl.id='gg_pas_dl';document.body.appendChild(dl)}
    dl.innerHTML=P.map(function(p){return '<option value="'+E(p.name)+'">'+E((p.rank||'Pasteur')+(p.phone?' · '+p.phone:'')+(p.church?' · '+p.church:''))+'</option>'}).join('');
    inp.setAttribute('list','gg_pas_dl');inp.setAttribute('placeholder','Tapez ou choisissez dans le répertoire des pasteurs');
    var hint=document.createElement('div');hint.className='mut';hint.style.cssText='font-size:12px;margin:2px 0 6px';hint.innerHTML='🕊️ '+P.length+' pasteur(s) dans le répertoire « Affectation Pasteur » : choisissez un nom dans la liste.';
    if(inp.parentNode)inp.parentNode.insertBefore(hint,inp.nextSibling)})}
new MutationObserver(function(){if(document.getElementById('v23nom'))plug()}).observe(document.documentElement,{childList:true,subtree:true});

/* 2 ─ rappels d'affectation */
var DAY=86400000;function ymd(d){return d.toISOString().slice(0,10)}
function remind(){if(!allowed()||document.hidden||typeof window.toast!=='function')return;
  load().then(function(c){var M=(c.movements||[]).filter(function(m){return m.status==='prevu'&&m.effective}),t=ymd(new Date()),lim=ymd(new Date(Date.now()+7*DAY));
    var due=M.filter(function(m){return m.effective<=lim});if(!due.length)return;
    var seen={};try{seen=JSON.parse(localStorage.getItem('gg_pas_rem')||'{}')}catch(e){}
    var fresh=due.filter(function(m){return seen[m.id]!==t});if(!fresh.length)return;
    fresh.forEach(function(m){seen[m.id]=t});try{localStorage.setItem('gg_pas_rem',JSON.stringify(seen))}catch(e){}
    var late=fresh.filter(function(m){return m.effective<=t}).length;
    try{window.toast('🕊️',late?'Affectation à valider':'Affectation à venir',fresh.length+' mouvement(s) '+(late?'dont '+late+' en retard ':'')+'d’ici 7 jours. Ouvrez « Affectation Pasteur ».',function(){try{go('pasteurs')}catch(e){}})}catch(e){}})}
setTimeout(remind,9000);setInterval(remind,3600000);
})();
