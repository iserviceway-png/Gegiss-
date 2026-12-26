/* GEGISS — c017 : STABILISATEUR + SURVEILLANCE INTELLIGENTE
   1) Anti-clignotement : écran de chargement stable au démarrage ; pendant un rechargement de données, l'affichage précédent est maintenu
      (jamais de tableau de bord ou de menu qui disparaît 1 à 2 secondes puis réapparaît).
   2) Surveillance : erreurs, pannes d'API, page blanche, collections de données qui s'effondrent. Réparation automatique prudente.
   3) Rapport au super administrateur (api/sante.php) + panneau « Santé de l'application » (🩺) réservé au superadmin.
   Additif : ne modifie aucune donnée de l'application. Désactivation d'urgence : localStorage gg_stab_off=1 ou ?stab=off dans l'adresse. */
(function(){'use strict';
if(window.__c017)return;window.__c017=1;
var d=document,BUILD='c017-1',T0=Date.now(),OFF=false;
try{OFF=localStorage.getItem('gg_stab_off')==='1'||/[?&]stab=off\b/.test(location.search)}catch(e){}
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}function lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function ss(k){try{return sessionStorage.getItem(k)}catch(e){return null}}function sset(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}
function root(){return d.getElementById('root')}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ═════════ 1. ANTI-CLIGNOTEMENT ═════════ */
var veil=null,revealed=false,mo=null,quiet=null;
function injectCss(){var st=d.createElement('style');st.id='gg-stab-css';
  st.textContent='html.gg-boot #root{opacity:0!important}#gg-veil{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;text-align:center;background:#f6f1e6;color:#12324a;font:600 15px system-ui,Segoe UI,sans-serif;transition:opacity .28s}#gg-veil.out{opacity:0;pointer-events:none}#gg-veil i{width:42px;height:42px;border-radius:50%;border:4px solid #d8cfb8;border-top-color:#12324a;display:block;margin:0 auto 12px;animation:ggsp 1s linear infinite}@keyframes ggsp{to{transform:rotate(360deg)}}#gg-veil small{display:block;font-weight:400;opacity:.7;margin-top:4px}[data-gg-hold]{position:absolute;z-index:50;pointer-events:none;overflow:hidden;user-select:none}';
  (d.head||d.documentElement).appendChild(st)}
function mkVeil(){if(veil||revealed)return;veil=d.createElement('div');veil.id='gg-veil';veil.innerHTML='<div><i></i>GEGISS<small>Chargement de vos données…</small></div>';(d.body||d.documentElement).appendChild(veil)}
function reveal(why){if(revealed)return;revealed=true;d.documentElement.classList.remove('gg-boot');if(veil){var v=veil;v.classList.add('out');setTimeout(function(){try{v.remove()}catch(e){}},400)}
  if(mo)try{mo.disconnect()}catch(e){}if(why==='timeout')note('slow','Démarrage lent : affichage forcé après '+Math.round((Date.now()-T0)/1000)+' s',null,true,'affichage forcé')}
function bootWatch(){var r=root();if(!r){setTimeout(bootWatch,40);return}
  var seen=false;function arm(){clearTimeout(quiet);quiet=setTimeout(function(){if(d.readyState==='complete'&&(r.childElementCount>0&&r.textContent.length>120))reveal('ok');else arm()},650)}
  mo=new MutationObserver(function(){seen=true;arm()});mo.observe(r,{childList:true,subtree:true,characterData:true});arm();
  setTimeout(function(){reveal('timeout')},5200)}
if(!OFF){d.documentElement.classList.add('gg-boot');injectCss();if(d.body)mkVeil();else d.addEventListener('DOMContentLoaded',mkVeil);bootWatch()}

/* maintien de l'affichage précédent quand le contenu est vidé le temps d'un rechargement */
var good='',goodLen=0,hold=null,holdT=null,snapT=null,chkQ=false;
function snap(){var r=root();if(!r||hold)return;var L=r.innerHTML.length;if(L>4000&&r.textContent.trim().length>200){good=r.innerHTML;goodLen=L}}
function endHold(){if(!hold)return;try{hold.remove()}catch(e){}hold=null;clearTimeout(holdT);var r=root();if(r)r.style.visibility=''}
function startHold(){var r=root();if(!r||hold||!good)return;var b=r.getBoundingClientRect();hold=r.cloneNode(false);hold.removeAttribute('class');hold.setAttribute('data-gg-hold','1');hold.id='root';hold.innerHTML=good;
  hold.style.cssText='left:'+(b.left+scrollX)+'px;top:'+(b.top+scrollY)+'px;width:'+b.width+'px;height:'+Math.max(b.height,innerHeight)+'px';d.body.appendChild(hold);r.style.visibility='hidden';
  holdT=setTimeout(function(){endHold();note('blank','Affichage vide pendant plus de 2,5 s',null,false,'')},2500)}
function check(){chkQ=false;var r=root();if(!r||!revealed)return;var L=r.innerHTML.length;
  var tl=r.textContent.trim().length;
  if(hold){if(tl>=200)endHold();return}
  if(goodLen>4000&&tl<40&&logged()&&ls('gg_stab_hold')!=='0'){startHold();return}
  clearTimeout(snapT);snapT=setTimeout(snap,500)}
function startFlicker(){var r=root();if(!r){setTimeout(startFlicker,200);return}
  new MutationObserver(function(){if(chkQ)return;chkQ=true;requestAnimationFrame(check)}).observe(r,{childList:true,subtree:true,characterData:true})}
if(!OFF)startFlicker();

/* ═════════ 2. SURVEILLANCE ═════════ */
var LOG=[],SENT={},NSENT=0,HEAL={};
try{LOG=JSON.parse(ls('gg_mon_log')||'[]')}catch(e){}
function fp(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
function cfg(){var o={};try{o=JSON.parse(ls('egl_api')||'{}')}catch(e){}var G=window.GEGISS_CFG||{},base=String(o.base||G.apiBase||'').trim();
  if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
function who(){try{var m=(0,eval)('typeof me!=="undefined"&&me');return m?{role:String(m.role||'').slice(0,30),sup:!!m.sup}:null}catch(e){return null}}
function note(kind,msg,src,fixed,action){
  if(!msg)return;msg=String(msg).slice(0,300);var key=fp(kind+'|'+msg+'|'+(src||'')),now=Date.now();
  LOG.unshift({k:kind,m:msg,s:src||'',t:now,f:!!fixed,a:action||''});LOG=LOG.slice(0,50);lset('gg_mon_log',JSON.stringify(LOG));
  if(SENT[key]&&now-SENT[key]<600000)return;SENT[key]=now;if(NSENT>=25)return;NSENT++;
  var c=cfg();if(!c.base)return;var w=who();
  try{fetch(c.base+'sante.php?a=report',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+c.token},keepalive:true,
    body:JSON.stringify({kind:kind,message:msg,source:String(src||'').slice(0,200),page:location.pathname.slice(0,120),build:BUILD,ua:navigator.userAgent.slice(0,150),role:w?w.role:'',fixed:!!fixed,action:String(action||'').slice(0,200)})}).catch(function(){})}catch(e){}}
var NOISE=/ResizeObserver|Script error|extension|chrome-extension|moz-extension|Non-Error promise|Load failed|NetworkError when attempting|cancelled|AbortError/i;
addEventListener('error',function(e){var m=e&&e.message||'';if(NOISE.test(m)||(e.filename&&!/\.js|\/$|\.html/.test(e.filename)))return;
  note('error',m,(e.filename||'').split('/').pop()+':'+(e.lineno||0),false,'')},true);
addEventListener('unhandledrejection',function(e){var r=e&&e.reason,m=r&&(r.message||String(r))||'';if(!m||NOISE.test(m))return;note('promise',m,'',false,'')});
/* pannes d'API */
var NET=[];
try{var _f=window.fetch;if(_f&&!_f.__gg){var f2=function(){var a=arguments,u='';try{u=String((a[0]&&a[0].url)||a[0])}catch(e){}var p=_f.apply(this,a);
  if(/\/api\//.test(u)&&!/sante\.php/.test(u)){p.then(function(r){if(r&&r.status>=500)netFail(u,r.status)},function(){netFail(u,0)})}return p};f2.__gg=1;window.fetch=f2}}catch(e){}
function netFail(u,st){var now=Date.now();NET=NET.filter(function(t){return now-t<60000});NET.push(now);
  if(NET.length>=5){NET=[];note('network','Plusieurs appels au serveur échouent (dernier : '+u.replace(/^https?:\/\/[^/]+/,'').split('?')[0]+' · '+(st||'hors ligne')+')',null,false,'')}}

/* réparations prudentes (1 par type et par 5 minutes) */
function canHeal(k){var t=+ss('gg_heal_'+k)||0;if(Date.now()-t<300000)return false;sset('gg_heal_'+k,String(Date.now()));return true}
function rerender(){try{var c=(0,eval)('typeof cur!=="undefined"?cur:null');if(typeof go==='function'&&c)go(c);else if(typeof app==='function')app();return true}catch(e){return false}}
function hardRefresh(){var n=+ss('gg_hard')||0;if(n>=1)return false;sset('gg_hard',String(n+1));
  var p=[];try{if(window.caches)p.push(caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x)}))}))}catch(e){}
  try{if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}))}catch(e){}
  Promise.all(p).catch(function(){}).then(function(){location.reload()});return true}
var blankN=0,peakMenu=0,peak={};
function logged(){try{return !!(0,eval)('typeof me!=="undefined"&&me')}catch(e){return false}}
function menuCount(){return d.querySelectorAll('aside a,nav a,.sb a,.side a,.menu a,.sidebar a').length}
function watch(){if(!revealed||hold)return;var r=root();if(!r||!logged())return;
  /* page blanche */
  if(r.textContent.trim().length<30){blankN++;if(blankN>=2){var did=false;if(canHeal('blank')){did=rerender();note('blank','Page blanche détectée : réaffichage automatique',null,did,'réaffichage')}else if(blankN>=4&&canHeal('hard')){did=hardRefresh();note('blank','Page blanche persistante : cache vidé et rechargement',null,did,'rechargement')}}}else blankN=0;
  /* menu qui disparaît */
  var mc=menuCount();if(mc>peakMenu)peakMenu=mc;
  if(peakMenu>=8&&mc<=2&&r.textContent.length>300){if(canHeal('menu')){var ok=rerender();note('menu','Menu des modules disparu : réaffichage automatique',null,ok,'réaffichage')}}
  /* collections de données qui s'effondrent */
  try{['membres','depts','acts','users'].forEach(function(k){var n=(0,eval)('typeof db!=="undefined"&&db&&Array.isArray(db["'+k+'"])?db["'+k+'"].length:-1');if(n<0)return;
    if(n>(peak[k]||0))peak[k]=n;
    if(n===0&&(peak[k]||0)>=3){if(canHeal('data_'+k)){var ok=false;try{if(window.GS&&GS.cfgOn&&GS.cfgOn()&&GS.now){GS.now();ok=true}}catch(e){}note('data','La liste « '+k+' » est passée de '+peak[k]+' à 0'+(ok?' : resynchronisation lancée':' : à vérifier'),null,ok,ok?'resynchronisation':'')}}})}catch(e){}}
setInterval(function(){try{watch()}catch(e){}},3000);
/* statistiques de démarrage */
addEventListener('load',function(){setTimeout(function(){var n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];if(n&&n.duration>15000)note('slow','Chargement très lent : '+Math.round(n.duration/1000)+' s',null,false,'')},1500)});

/* ═════════ 3. PANNEAU SUPERADMIN « Santé de l'application » ═════════ */
function isSuper(){var w=who();return !!(w&&w.role==='admin'&&w.sup)}
function srvOn(){try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi}catch(e){return false}}
var PN={open:false,rows:[],cnt:0,err:'',lastOpen:0,btn:null,last:0};
function api(act,body,qs){return GS.srvApi('sante',act,body,qs)}
function fdt(s){var x=new Date(String(s||'').replace(' ','T')+'Z');if(isNaN(x))return '';var p=function(n){return (n<10?'0':'')+n};return p(x.getDate())+'/'+p(x.getMonth()+1)+' '+p(x.getHours())+':'+p(x.getMinutes())}
function btn(){if(PN.btn)return;var b=d.createElement('button');b.id='gg-sante-btn';b.title='Santé de l\u2019application';b.setAttribute('aria-label','Santé de l\u2019application');
  b.style.cssText='position:fixed;left:12px;bottom:56px;z-index:9000;border:0;border-radius:99px;padding:7px 11px;background:#12324a;color:#fff;font:600 13px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer';
  b.onclick=function(){PN.open=!PN.open;paintPanel();if(PN.open)load()};d.body.appendChild(b);PN.btn=b;paintBtn()}
function paintBtn(){if(PN.btn)PN.btn.innerHTML='🩺'+(PN.cnt?' <span style="background:#c0392b;border-radius:99px;padding:0 7px;margin-left:3px">'+PN.cnt+'</span>':'')}
function paintPanel(){var o=d.getElementById('gg-sante');if(!PN.open){if(o)o.remove();return}
  if(!o){o=d.createElement('div');o.id='gg-sante';o.style.cssText='position:fixed;left:12px;bottom:96px;z-index:9001;width:min(560px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;color:#16252f;border:1px solid #cfd8de;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);padding:14px;font:13px/1.4 system-ui';d.body.appendChild(o)}
  var K={error:'Erreur de programme',promise:'Erreur asynchrone',network:'Serveur injoignable',blank:'Page blanche',menu:'Menu disparu',data:'Données',slow:'Lenteur',heal:'Réparation'};
  o.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px">🩺 Santé de l\u2019application</b><button id="gg-sx" style="border:0;background:none;font-size:18px;cursor:pointer">✕</button></div><div style="opacity:.7;margin:2px 0 8px">Le système surveille GEGISS, répare ce qui peut l\u2019être automatiquement et vous signale ici ce qu\u2019il a constaté.</div>'+
   (PN.err?'<div style="color:#c0392b">'+E(PN.err)+'</div>':'')+
   (PN.rows.length?PN.rows.map(function(r){return '<div style="border:1px solid #e1e7eb;border-radius:10px;padding:8px;margin:6px 0;background:'+(r.status==='resolu'?'#f4f8f5':'#fff')+'"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+E(K[r.kind]||r.kind)+(r.occurrences>1?' <small>×'+r.occurrences+'</small>':'')+'</b><span style="font-size:12px;'+(r.auto_fixed?'color:#1b8a4c':'color:#b7791f')+'">'+(r.status==='resolu'?'résolu':r.auto_fixed?'réparé automatiquement':'à surveiller')+'</span></div><div style="margin:3px 0;overflow-wrap:anywhere">'+E(r.message)+'</div><div style="opacity:.7;font-size:12px">'+E(r.source||'')+' · '+E(r.page||'')+' · rôle '+E(r.role||'—')+' · dernière fois '+E(fdt(r.last_at))+(r.action?' · action : '+E(r.action):'')+'</div>'+(r.status==='resolu'?'':'<button data-gg-res="'+r.id+'" style="margin-top:6px;border:1px solid #1b8a4c;background:#fff;color:#1b8a4c;border-radius:8px;padding:3px 10px;cursor:pointer">Marquer comme traité</button>')+'</div>'}).join(''):'<div style="padding:14px;text-align:center;opacity:.7">Aucun incident enregistré. Tout fonctionne normalement. ✅</div>');
  var x=d.getElementById('gg-sx');if(x)x.onclick=function(){PN.open=false;paintPanel()};
  [].forEach.call(o.querySelectorAll('[data-gg-res]'),function(b){b.onclick=function(){api('resolve',{id:+b.getAttribute('data-gg-res')}).then(load).catch(function(e){PN.err=e.message;paintPanel()})}})}
function load(){if(!srvOn()||!isSuper())return Promise.resolve();return api('list').then(function(r){PN.rows=r.rows||[];PN.cnt=+r.ouverts||0;PN.err='';paintBtn();paintPanel()}).catch(function(e){PN.err=e.message||'';paintPanel()})}
function poll(){if(!srvOn()||!isSuper()||document.hidden)return;btn();
  api('poll',undefined,'after='+PN.last).then(function(r){var n=+r.ouverts||0,mx=+r.max_id||0;
    if(PN.last&&mx>PN.last&&typeof window.toast==='function'){try{window.toast('🩺','Rapport de santé','Un incident a été détecté'+(r.auto?' et réparé automatiquement':'')+'. Ouvrez 🩺 pour le détail.',function(){PN.open=true;paintPanel();load()})}catch(e){}}
    PN.last=mx;if(n!==PN.cnt){PN.cnt=n;paintBtn()}}).catch(function(){})}
setInterval(poll,60000);setTimeout(poll,7000);
window.GGSANTE={rapport:function(){return LOG.slice()},etat:function(){return{build:BUILD,revele:revealed,incidents:LOG.length}},stop:function(){lset('gg_stab_off','1')},marche:function(){lset('gg_stab_off','0')}};
})();
