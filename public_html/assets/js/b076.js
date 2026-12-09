
/* =====================================================================
   GEGISS V1.53 — bloc ajouté après la V1.52
   1. Messagerie & appels : 2 boutons uniques (Audio / Vidéo), présence en ligne,
      « Destinataire non disponible » + appel manqué si hors ligne, accusé de sonnerie.
   2. Secrétariat : liaison directe Secrétaire fédéral / Secrétaire UCO ; circuit
      « Transfert de membre » supprimé (source) ; tableau de bord agrégé (compteurs).
   3. Plannings : Ministère Personnel (tableau), MIFEM (2 volets), Musique (+ envoi au Secrétariat) ;
      règle « un choriste = une chorale » (dérogation Superadmin uniquement).
   4. Demande de fonds standard (Exprimer le besoin) : champs normalisés, priorités Basse → Urgente.
   5. Biens : carte « Collaboration avec la fédération » unique (source).
   6. Plages d'accès horaires et jours ouvrés par utilisateur (Superadmin).
   ===================================================================== */
(function(){'use strict';
if(window.__v53)return;window.__v53=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const warn=(a,e)=>{try{console.warn('V1.53',a,e)}catch(x){}};
const safe=(f,n)=>{try{return f()}catch(e){warn(n,e)}};
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const DB=()=>{try{return typeof db!=='undefined'?db:null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
let saving=false;
const SAVE=()=>{if(saving)return;saving=true;try{save()}catch(e){warn('save',e)}finally{saving=false}};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){}};
const isAdm=u=>!!(u&&(u.role==='admin'||u.sup));
const isSupA=()=>{const u=ME();return !!(u&&u.sup)};
const T0=()=>new Date().toISOString().slice(0,10);
const ID=p=>(p||'x')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const AR=k=>{const d=DB();if(!d)return [];if(!Array.isArray(d[k]))d[k]=[];return d[k]};
const sameEg=(a,b)=>N(a)===N(b);
const SET=()=>{const d=DB();d.set=d.set||{};d.set.v53=d.set.v53||{};return d.set.v53};
const memberMode=()=>{try{if(ME())return null;if(window._gMember){return (DB().membres||[]).find(x=>x.id===window._gMember)||null}}catch(e){}return null};
const canMod=(k,a)=>{const u=ME();if(!u)return false;if(isAdm(u))return true;try{if(typeof can==='function'&&!can(k))return false}catch(e){return false}try{return typeof canAct==='function'?!!canAct(k,a||'view'):true}catch(e){return true}};
const DEPN={musique:'Musique',mifem:'MIFEM',dorcas:'Dorcas',coordmiss:'Coordinateur missionnaire',publication:'Ministère de publication',ja:'Jeunesse Adventiste (J.A)',enfants:'Ministère des enfants',communication:'Communication',education:'Éducation',viefamille:'Vie et familles',minperso:'Ministère Personnel',ecole:'École du Sabbat',developpement:'Développement',gcv:'G.C.V',secretariat:'Secrétariat',finance:'Finance',biens:'Gestion des biens'};
const depLabel=k=>DEPN[k]||DEPN[N(k)]||String(k||'—');
const depKeyOf=name=>{const n=N(name);if(!n)return '';for(const k in DEPN){if(N(DEPN[k])===n||k===n)return k}if(/musi/.test(n))return 'musique';if(/mifem|femme/.test(n))return 'mifem';if(/minist.*perso|minperso/.test(n))return 'minperso';return n};

/* découpe d'une carte (div équilibrée) dans une chaîne HTML */
function cutCard(html,marker){const i=html.indexOf(marker);if(i<0)return null;const s=html.lastIndexOf('<div class',i);if(s<0)return null;
  const re=/<div\b|<\/div>/g;re.lastIndex=s;let depth=0,m;while((m=re.exec(html))){if(m[0]==='</div>'){depth--;if(depth===0)return {s,e:m.index+6}}else depth++}return null}

const css=document.createElement('style');css.textContent=`
.v53dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#9aa5b1;margin-right:2px;flex:0 0 auto}
.v53dot.on{background:#22c55e;box-shadow:0 0 0 3px #22c55e33}
.cth .v52call{align-items:center}
.v53tbl{width:100%;border-collapse:collapse;font-size:14px}.v53tbl th,.v53tbl td{border-bottom:1px solid var(--line,#e3e8ee);padding:6px 6px;text-align:left;vertical-align:top}
.v53tbl th{background:var(--bg2,#f2f6f9);font-size:12.5px;white-space:nowrap}
.v53tbl input,.v53tbl select{width:100%;min-width:70px;padding:5px 6px;font-size:13px}
.v53chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.v53chips button{width:auto;padding:5px 10px;border-radius:999px}
.v53chips button.on{background:var(--pri,#0f3d56);color:#fff;border-color:var(--pri,#0f3d56)}
.v53kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:8px 0}
.v53kpi div{background:var(--bg2,#f2f6f9);border-radius:10px;padding:10px}.v53kpi b{display:block;font-size:22px}.v53kpi small{color:var(--mut,#5b6b79)}
.v53tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:#e8eef3}
.v53tag.env{background:#dbeafe;color:#1e3a8a}.v53tag.rec{background:#dcfce7;color:#14532d}.v53tag.br{background:#fef3c7;color:#78350f}
.v53pr-Basse{background:#e5e7eb}.v53pr-Moyenne{background:#dbeafe}.v53pr-Haute{background:#fed7aa}.v53pr-Urgente{background:#fecaca;color:#7f1d1d}
#v53na{position:fixed;inset:0;z-index:100001;background:#0009;display:flex;align-items:center;justify-content:center;padding:16px}
#v53na .bx{background:#fff;color:#14202b;border-radius:16px;max-width:420px;width:100%;padding:22px;text-align:center}
#v53na .bx .ic{font-size:44px}#v53na .row{justify-content:center;gap:8px;margin-top:12px}
.v53days label{display:inline-flex;align-items:center;gap:3px;margin-right:6px;font-size:13px}
.v53days input{width:auto}
.v53lk{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}
.v53lk .card{margin:0}
@media print{.v53noprint{display:none!important}}
`;document.head.appendChild(css);

/* =====================================================================
   1. PRÉSENCE & APPELS
   ===================================================================== */
const LSP='g53_presence';
function myKeys(){const u=ME(),ks=[];if(u){ks.push('u:'+u.id);try{const mid=window.gNet&&window.gNet.linkMid(u);if(mid)ks.push('m:'+mid)}catch(e){}}else{const m=memberMode();if(m)ks.push('m:'+m.id)}return ks}
function aliases(k){const out=[k];try{const d=DB();if(/^m:/.test(k)){const mid=k.slice(2);(d.users||[]).forEach(u=>{try{if(window.gNet.linkMid(u)===mid)out.push('u:'+u.id)}catch(e){}})}
  else if(/^u:/.test(k)){const u=(d.users||[]).find(x=>x.id===k.slice(2));const mid=u&&window.gNet&&window.gNet.linkMid(u);if(mid)out.push('m:'+mid)}}catch(e){}return out}
const lp=()=>{try{return JSON.parse(localStorage.getItem(LSP)||'{}')}catch(e){return {}}};
let lastRelay=0;
function publish(off){const ks=myKeys();if(!ks.length)return;const t=off?0:Date.now();
  try{const o=lp();ks.forEach(k=>o[k]=t);Object.keys(o).forEach(k=>{if(o[k]&&Date.now()-o[k]>3600e3)delete o[k]});localStorage.setItem(LSP,JSON.stringify(o))}catch(e){}
  /* présence réseau (relais) : au plus toutes les 30 s */
  if(off||Date.now()-lastRelay>30000){lastRelay=Date.now();const P=AR('presence53'),eg=(()=>{const m=memberMode();return m?(m.egl||EG()):EG()})();
    ks.forEach(k=>{const id='pr_'+N(k);let r=P.find(x=>x.id===id);if(!r){r={id,key:k};P.push(r)}r.t=t;r.egl=eg;r.ts=Date.now()});
    if(P.length>400)P.splice(0,P.length-400);SAVE()}}
function onlineInfo(k){const now=Date.now(),o=lp(),P=AR('presence53');let best=0,src='';
  aliases(k).forEach(a=>{const t=o[a]||0;if(t&&now-t<15000&&t>best){best=t;src='local'}const r=P.find(x=>x.key===a);if(r&&r.t&&now-r.t<95000&&r.t>best){best=r.t;src='relais'}});
  return {on:!!best,t:best,src}}
window.v53Online=k=>{if(!k)return false;return onlineInfo(k).on};
window.v53Presence=onlineInfo;
setInterval(()=>safe(()=>publish(false),'presence'),3000);
safe(()=>{const o=window.privateChatUI;if(typeof o!=='function'||o.__v53)return;const w=function(){const r=o.apply(this,arguments);setTimeout(()=>safe(()=>publish(false),'pcu'),50);return r};w.__v53=1;window.privateChatUI=w},'wrap pcu');
document.addEventListener('visibilitychange',()=>safe(()=>{if(!document.hidden)publish(false)},'vis'));
window.addEventListener('pagehide',()=>safe(()=>publish(true),'off'));
setTimeout(()=>safe(()=>publish(false),'p0'),1500);

/* destinataire hors ligne : pas d'« Appel en cours », appel enregistré comme manqué + message */
function nameOf(k){try{return window.gNet?window.gNet.nameOfKey(k):k}catch(e){return k}}
function myName(){const u=ME();if(u)return u.nom;const m=memberMode();return m?m.nom:'Membre'}
window.v53Unavailable=function(to,kind,rec){const from=myKeys()[0]||'';const now=Date.now();
  if(!rec){rec={id:ID('cl'),from,fromName:myName(),to,toName:nameOf(to),egl:EG(),kind:kind||'audio',st:'missed',reason:'offline',ts:now,sentAt:now,end:now,v:1,links:{}};AR('calls').push(rec)}
  /* message laissé dans la conversation : le destinataire le verra à sa reconnexion */
  safe(()=>{AR('chat').push({id:ID('ch'),ts:now,date:T0(),r:0,egl:EG(),from,to,by:myName(),txt:'📵 Appel '+(kind==='video'?'vidéo':'vocal')+' manqué — '+myName()+' a essayé de vous joindre ('+new Date(now).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})+').',sys53:1})},'msg');
  LOG('Appel '+(kind==='video'?'vidéo':'vocal')+' non abouti (destinataire non disponible) : '+myName()+' → '+nameOf(to));SAVE();
  const o=G('v53na');if(o)o.remove();const d=document.createElement('div');d.id='v53na';
  d.innerHTML=`<div class=bx role=alertdialog aria-label="Destinataire non disponible"><div class=ic>📵</div><h3 style="margin:6px 0">Destinataire non disponible</h3><p><b>${E(nameOf(to))}</b> n’est pas connecté${rec.reason==='unreachable'?' ou ne répond pas sur le réseau GEGISS':''} pour le moment.</p><p class=mut style="font-size:13px">L’appel a été enregistré comme <b>manqué</b> ; un message l’en informera dès sa reconnexion.</p><div class=row><button class=pri type=button onclick="document.getElementById('v53na').remove();try{chatOpen('${E(to)}')}catch(e){}">💬 Laisser un message</button><button type=button onclick="document.getElementById('v53na').remove()">Fermer</button></div></div>`;
  document.body.appendChild(d)};

/* appels manqués reçus pendant l'absence : notification une seule fois */
function missedNotify(){const ks=myKeys();if(!ks.length)return;const seen=(()=>{try{return JSON.parse(localStorage.getItem('g53_missed')||'{}')}catch(e){return {}}})();let ch=false;
  AR('calls').forEach(c=>{if(c&&c.st==='missed'&&ks.includes(c.to)&&!seen[c.id]&&Date.now()-(c.ts||0)<7*864e5){seen[c.id]=1;ch=true;TOAST('📵','Appel manqué',(c.fromName||'')+' — '+new Date(c.ts).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}))}});
  if(ch)try{localStorage.setItem('g53_missed',JSON.stringify(seen))}catch(e){}}
setInterval(()=>safe(missedNotify,'missed'),6000);

/* indicateur de présence dans la barre d'appel (2 boutons uniques) */
function presTick(){document.querySelectorAll('.v52call').forEach(w=>{const k=w.dataset.k;if(!k)return;let dot=w.querySelector('.v53dot');
  if(!dot){dot=document.createElement('span');dot.className='v53dot';w.insertBefore(dot,w.firstChild)}
  const on=window.v53Online(k);dot.classList.toggle('on',on);dot.title=on?'En ligne : l’appel sonnera':'Hors ligne : l’appel sera enregistré comme manqué'});
  /* anciens boutons d'appel (V1.31) : retirés partout */
  document.querySelectorAll('.v31b,[data-v31b]').forEach(b=>b.remove())}
setInterval(()=>safe(presTick,'pres'),1500);

/* =====================================================================
   2. SECRÉTARIAT — liaison hiérarchique, transfert supprimé, tableau de bord agrégé
   ===================================================================== */
/* V1.54 : circuit de transfert rétabli (voir bloc V1.54) */
function fedOf(eg){const d=DB();const e=(d.eglises||[]).find(x=>sameEg(x.nom,eg));return (e&&(e.federation||e.fed))||(sameEg(d.eg&&d.eg.nom,eg)?(d.eg.federation||d.eg.fed||''):'')}
const isSecRec=r=>r&&!r.blocked&&(r.poste==='secretaire'||/secr[eé]t/i.test(String(r.fedRole||''))||/secr[eé]tariat/i.test(String(r.fedDept||'')));
function secOf(fed){if(!fed)return null;return (DB().fedResp||[]).filter(r=>r&&N(r.fed)===N(fed)&&isSecRec(r)).sort((a,b)=>(a.poste==='secretaire'?0:1)-(b.poste==='secretaire'?0:1))[0]||null}
const secLid=()=>'churchdept:sec:'+N(EG()).slice(0,24);
function thread(rid){const L=AR('fchat'),me0=secLid();return L.filter(m=>(m.from===me0&&m.to===rid)||(m.from===rid&&m.to===me0)).sort((a,b)=>(a.ts||0)-(b.ts||0))}
function liaisonCard(){const eg=EG();if(!eg)return '';const fed=fedOf(eg),sf=secOf(fed),su=secOf('UCO');
  const box=(lvl,r,fedName)=>{const L=r?thread(r.id):[],unread=L.filter(m=>m.from===r.id&&!m.r53).length;
    return `<div class=card><h4 style="margin:0 0 4px">${lvl==='fed'?'🏛️ Secrétaire fédéral':'🌍 Secrétaire UCO'}</h4><p class=mut style="margin:0 0 6px;font-size:13px">${lvl==='fed'?('Fédération : <b>'+E(fedName||'non renseignée')+'</b>'):'Union (niveau UCO)'}</p>${r?`<p style="margin:0 0 8px"><b>${E(r.nom)}</b>${r.tel?' · '+E(r.tel):''}<br><small class=mut>${E(r.fedRole||'Secrétaire')}</small></p><div class=row style="gap:6px;flex-wrap:wrap"><button class=pri type=button onclick="v53SecChat('${E(r.id)}')">💬 Écrire${unread?' ('+unread+')':''}</button><button type=button onclick="v53SecReport('${E(r.id)}')">📊 Transmettre le tableau de bord</button></div><small class=mut>${L.length?L.length+' message(s) échangé(s)':'Aucun échange pour l’instant'}</small>`:`<p class=mut>${lvl==='fed'&&!fedName?'Renseignez la fédération de l’église dans le registre des églises.':'Aucun secrétaire n’est encore enregistré à ce niveau (Espace Admin → responsables fédéraux, poste « Secrétaire »).'}</p>`}</div>`};
  return `<div class=card id=v53lk><h3>🔗 Liaison hiérarchique du Secrétariat</h3><p class=mut>Le Secrétariat de l’église « ${E(eg)} » est relié directement au Secrétaire fédéral et au Secrétaire UCO. Les échanges sont partagés par tous les secrétaires de l’église et restent dans l’historique.</p><div class=v53lk>${box('fed',sf,fed)}${box('uco',su,'UCO')}</div></div>`}
window.v53SecChat=function(rid){const r=(DB().fedResp||[]).find(x=>x.id===rid);if(!r)return;const L=thread(rid);L.forEach(m=>{if(m.from===rid)m.r53=1});
  const o=G('v53sc');if(o)o.remove();const d=document.createElement('div');d.id='v53sc';d.className='card';
  d.innerHTML=`<div class=row><h3 style="margin:0">💬 ${E(r.nom)} — ${E(r.fedRole||'Secrétaire')} (${E(r.fed)})</h3><button type=button onclick="document.getElementById('v53sc').remove()">✕</button></div><div style="max-height:320px;overflow:auto;margin:8px 0" id=v53scb>${L.map(m=>`<div class=ev style="${m.from===rid?'':'background:#eef6ff'}"><small class=mut>${E(new Date(m.ts).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}))} · ${E(m.from===rid?r.nom:(m.by||'Secrétariat'))}</small><br>${E(m.txt).replace(/\n/g,'<br>')}</div>`).join('')||'<p class=mut>Aucun message.</p>'}</div><textarea id=v53sct rows=3 maxlength=3000 placeholder="Votre message au ${E(r.fedRole||'Secrétaire')}…"></textarea><div class=row style="margin-top:6px"><button class=pri type=button onclick="v53SecSend('${E(rid)}')">📨 Envoyer</button></div>`;
  const host=G('v53lk');if(host)host.after(d);else (G('main')||document.body).prepend(d);d.scrollIntoView({behavior:'smooth',block:'center'});SAVE()};
window.v53SecSend=function(rid,txt0){const r=(DB().fedResp||[]).find(x=>x.id===rid);if(!r)return;const t=G('v53sct'),txt=String(txt0!=null?txt0:(t&&t.value)||'').trim();if(!txt)return alert('Écrivez votre message.');
  const eg=EG(),by=((ME()&&ME().nom)||'Secrétariat')+' — Secrétariat '+eg;
  AR('fchat').push({id:ID('fc'),ts:Date.now(),date:T0(),from:secLid(),to:r.id,ff:r.fed,tf:r.fed,by,localName:'Secrétariat — '+eg,txt,r:0,topic:'Secrétariat',egl:eg});
  LOG('Secrétariat → '+(r.fedRole||'Secrétaire')+' '+r.fed+' : message envoyé');SAVE();try{if(window.GS&&GS.cfgOn&&GS.cfgOn())GS.now()}catch(e){}
  if(txt0==null)window.v53SecChat(rid);TOAST('📨','Message transmis',r.nom+' ('+r.fed+')')};
window.v53SecReport=function(rid){const S=aggregate(null);const lines=S.rows.map(x=>'• '+x.lab+' : '+x.tot+' activité(s) planifiée(s) cette année, '+x.next+' à venir, '+x.done+' réalisée(s)').join('\n');
  const txt='📊 Tableau de bord des activités — '+EG()+' ('+new Date().toLocaleDateString('fr-FR')+')\n'+(lines||'Aucune activité planifiée.')+'\nTotal : '+S.tot+' activité(s), '+S.next+' à venir.';
  if(!confirm('Transmettre ce tableau de bord ?\n\n'+txt))return;window.v53SecSend(rid,txt)};

/* ---- agrégation des activités planifiées par département ---- */
function ownEg(x){return !x.egl||sameEg(x.egl,EG())}
function aggregate(range){const y=String(new Date().getFullYear()),td=T0(),mo=td.slice(0,7),by={};
  const add=(k,date,etat,sent)=>{if(!k)return;const b=by[k]||(by[k]={k,lab:depLabel(k),tot:0,per:0,next:0,month:0,done:0,sent:0});const d=String(date||'');
    if(d.slice(0,4)===y)b.tot++;if(d>=td&&!/annul/i.test(etat||''))b.next++;if(d.slice(0,7)===mo)b.month++;if(/r[ée]alis/i.test(etat||''))b.done++;if(sent)b.sent++;
    if(range&&d){const t=new Date(d+'T00:00');if(t>=range[0]&&t<range[1])b.per++}};
  safe(()=>(DB().acts||[]).filter(ownEg).forEach(x=>add(depKeyOf(x.dept||'Général')||'general',x.date,x.etat)),'a1');
  safe(()=>(DB().depEv||[]).filter(ownEg).forEach(x=>add(x.dep,x.date,x.etat)),'a2');
  safe(()=>AR('plan53').filter(x=>x.kind!=='lot'&&ownEg(x)).forEach(x=>add(x.dept,x.date,x.etat||'',x.st!=='Brouillon')),'a3');
  if(by.general)by.general.lab='Général / non classé';
  const rows=Object.values(by).sort((a,b)=>b.tot-a.tot||a.lab.localeCompare(b.lab,'fr'));
  return {rows,tot:rows.reduce((s,x)=>s+x.tot,0),next:rows.reduce((s,x)=>s+x.next,0),month:rows.reduce((s,x)=>s+x.month,0),per:rows.reduce((s,x)=>s+x.per,0),sent:rows.reduce((s,x)=>s+x.sent,0)}}
function aggHTML(range,title){const S=aggregate(range);
  return `<div class=v53agg><h4 style="margin:10px 0 4px">${title||'📊 Activités planifiées par département'}</h4><p class=mut style="margin:0 0 6px;font-size:13px">Vue agrégée : le détail des plannings reste dans l’espace de chaque département.</p>
  <div class=v53kpi><div><b>${S.tot}</b><small>Planifiées (année)</small></div>${range?`<div><b>${S.per}</b><small>Sur la période</small></div>`:''}<div><b>${S.month}</b><small>Ce mois-ci</small></div><div><b>${S.next}</b><small>À venir</small></div><div><b>${S.sent}</b><small>Reçues au Secrétariat</small></div></div>
  ${S.rows.length?`<div class=tw><table class=v53tbl><tr><th>Département</th><th>Planifiées (année)</th>${range?'<th>Période</th>':''}<th>Ce mois</th><th>À venir</th><th>Réalisées</th><th>Reçues</th></tr>${S.rows.map(x=>`<tr><td><b>${E(x.lab)}</b></td><td>${x.tot}</td>${range?`<td>${x.per}</td>`:''}<td>${x.month}</td><td>${x.next}</td><td>${x.done}</td><td>${x.sent}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune activité planifiée.</p>'}</div>`}
const secOnly=()=>{const u=ME();return !!u&&!isAdm(u)&&u.role==='secretaire'&&!SET().secDetail};
/* tableau de bord du secrétariat : plannings détaillés retirés → compteurs */
function secPost(){safe(()=>{if(!secOnly())return;const so=G('so2');if(!so)return;let range=null;try{range=rng(G('sp').value,new Date((G('sd').value||T0())+'T00:00'))}catch(e){}
      so.querySelectorAll('table').forEach(t=>{const th=t.textContent;if(/Plan d.action|Activité/.test(th)&&/Département/.test(th)){const tw=t.closest('.tw')||t;tw.remove()}});
      so.querySelectorAll('h4').forEach(h=>{if(/Toutes les activités/.test(h.textContent))h.remove()});
      so.querySelectorAll('p.mut').forEach(p=>{if(/Aucune activité (à afficher|enregistrée)/.test(p.textContent))p.remove()});
      const old=G('v53agg');if(old)old.remove();const box=document.createElement('div');box.id='v53agg';box.innerHTML=aggHTML(range);so.appendChild(box)},'sec53')}
safe(()=>{const o=window.sec;if(typeof o!=='function'||o.__v53)return;const w=function(){const r=o.apply(this,arguments);secPost();return r};w.__v53=1;window.sec=w},'wrap sec');
safe(()=>{if(typeof P!=='object'||!P||typeof P.secretariat!=='function'||P.secretariat.__v53)return;const o=P.secretariat;const w=function(){const r=o.apply(this,arguments);secPost();return r};w.__v53=1;P.secretariat=w},'wrap P.sec');
/* carte liaison + plannings reçus, dans la vue Secrétariat */
safe(()=>{const o=V.secretariat;if(typeof o!=='function'||o.__v53)return;const w=function(){let r=o.apply(this,arguments);if(typeof r!=='string')return r;
    return liaisonCard()+r+recusCard()};w.__v53=1;V.secretariat=w},'wrap secretariat');

/* =====================================================================
   3. PLANNINGS DES DÉPARTEMENTS
   ===================================================================== */
const TYPES_MP=['Campagne','Culte','Semaine de prière','Autres'];
const TBL={
  pm:{dept:'minperso',titre:'🗓️ Planning du Ministère Personnel',cols:[['type','Type d’activité','sel',TYPES_MP],['date','Date','date'],['hd','H.D','time'],['hf','H.F','time'],['interv','Nom Intervenant','txt'],['role','Rôle','txt'],['chorale','Chorale','chor']]},
  mf1:{dept:'mifem',titre:'🗓️ Planning MIFEM — Plan d’action',cols:[['date','Date','date'],['depart','Département','dep'],['libelle','Libellé','txt'],['interv','Intervenant','txt'],['lieu','Lieu','txt'],['hd','H.D','time'],['hf','H.F','time']]},
  mf2:{dept:'mifem',titre:'🗓️ Tableau 2 — Détail des séances',cols:[['date','Date','date'],['hd','H.D','time'],['hf','H.F','time'],['interv','Nom Intervenant','txt'],['motif','Motif','txt'],['chorale','Chorale','chor']]},
  mu:{dept:'musique',titre:'🗓️ Planning du Département de Musique',cols:[['date','Date','date'],['chorale','Chorales / Département','chordep'],['motif','Motif','txt'],['mois','Mois/Année','month']]}};
function chorList(){const s=new Map(),add=n=>{n=String(n||'').trim();if(n&&!s.has(N(n)))s.set(N(n),n)},eg=EG(),d=DB();
  safe(()=>((d.chorale&&d.chorale.list)||[]).forEach(c=>{if(c&&(!c.egl||sameEg(c.egl,eg)))add(c.nom)}),'c1');
  safe(()=>(d.chor||[]).forEach(c=>{if(c&&(!c.egl||sameEg(c.egl,eg)))add(c.nom)}),'c2');
  safe(()=>((d.chorale&&d.chorale.choristes)||[]).forEach(c=>{if(c&&(!c.egl||sameEg(c.egl,eg)))add(c.chorale)}),'c3');
  safe(()=>(d.users||[]).forEach(u=>{if(u&&/chorale/.test(u.role||'')&&sameEg(u.eglise,eg))add(u.dept)}),'c4');
  return [...s.values()].sort((a,b)=>a.localeCompare(b,'fr'))}
function depList(){const s=new Set(Object.values(DEPN));safe(()=>(DB().depts||[]).forEach(x=>{if(x&&(!x.egl||sameEg(x.egl,EG())))s.add(x.nom)}),'d');return [...s].sort((a,b)=>a.localeCompare(b,'fr'))}
const PL=window.__v53pl=window.__v53pl||{};
function canEditPlan(dept){const u=ME();if(!u)return false;if(isAdm(u))return true;if(u.role==='secretaire')return false;
  const mod=dept==='minperso'?'minperso':'dep_'+dept;if(canMod(mod,'add'))return true;return u.role==='departement'&&depKeyOf(u.dept)===dept}
function rowsOf(t){return AR('plan53').filter(x=>x.kind!=='lot'&&x.tbl===t&&ownEg(x)).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||String(a.hd||'').localeCompare(String(b.hd||'')))}
function cell(c,v){const [k,,ty,opt]=c,id='v53f_'+k;
  if(ty==='sel')return `<select id=${id}>${opt.map(o=>`<option${o===v?' selected':''}>${E(o)}</option>`).join('')}</select>`;
  if(ty==='date')return `<input type=date id=${id} value="${E(v||T0())}">`;
  if(ty==='time')return `<input type=time id=${id} value="${E(v||'')}">`;
  if(ty==='month')return `<input type=month id=${id} value="${E(v||T0().slice(0,7))}">`;
  if(ty==='chor'||ty==='chordep'||ty==='dep'){const L=ty==='dep'?depList():ty==='chor'?chorList():[...chorList(),...depList()];return `<input id=${id} list=${id}_dl value="${E(v||'')}" placeholder="${ty==='dep'?'Département':'Chorale'}"><datalist id=${id}_dl>${L.map(x=>`<option value="${E(x)}">`).join('')}</datalist>`}
  return `<input id=${id} maxlength=120 value="${E(v||'')}">`}
const stTag=x=>x.st==='Reçu'?'<span class="v53tag rec">✅ Reçu au Secrétariat</span>':x.st==='Envoyé'?'<span class="v53tag env">📤 Envoyé</span>':'<span class="v53tag br">Brouillon</span>';
function planTable(t){const cfg=TBL[t],ed=canEditPlan(cfg.dept),st=PL[t]=PL[t]||{};let L=rowsOf(t);
  if(t==='pm'&&st.type)L=L.filter(x=>x.type===st.type);
  const draft=rowsOf(t).filter(x=>x.st==='Brouillon').length;
  const fmtv=(c,x)=>{const v=x[c[0]];if(c[2]==='date')return v?new Date(v+'T00:00').toLocaleDateString('fr-FR'):'—';if(c[2]==='month')return v?new Date(v+'-01T00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'—';return E(v||'—')};
  return `<div class=card id="v53t_${t}"><div class=row><h3 style="margin:0">${cfg.titre}</h3><div class="row v53noprint" style="gap:6px">${ed&&draft?`<button class=pri type=button onclick="v53PlanSend('${t}')">📤 Envoyer au Secrétariat (${draft})</button>`:''}<button type=button onclick="v53PlanPrint('${t}')">🖨️ Imprimer</button></div></div>
  ${t==='pm'?`<div class="v53chips v53noprint"><button type=button class="${!st.type?'on':''}" onclick="v53PlanType('')">Toutes</button>${TYPES_MP.map(x=>`<button type=button class="${st.type===x?'on':''}" onclick="v53PlanType('${E(x)}')">${E(x)} (${rowsOf('pm').filter(r=>r.type===x).length})</button>`).join('')}</div>`:''}
  <div class=tw><table class=v53tbl><tr>${cfg.cols.map(c=>`<th>${E(c[1])}</th>`).join('')}<th>Statut</th><th class=v53noprint></th></tr>
  ${L.map(x=>st.edit===x.id?`<tr>${cfg.cols.map(c=>`<td>${cell(c,x[c[0]])}</td>`).join('')}<td>${stTag(x)}</td><td class=v53noprint><button class=pri type=button onclick="v53PlanSave('${t}','${E(x.id)}')">💾</button> <button type=button onclick="v53PlanEdit('${t}','')">✕</button></td></tr>`
    :`<tr>${cfg.cols.map(c=>`<td>${fmtv(c,x)}</td>`).join('')}<td>${stTag(x)}</td><td class=v53noprint style="white-space:nowrap">${ed&&x.st!=='Reçu'?`<button type=button title="Modifier" onclick="v53PlanEdit('${t}','${E(x.id)}')">✏️</button> <button type=button class=ko title="Supprimer" onclick="v53PlanDel('${t}','${E(x.id)}')">🗑</button>`:''}</td></tr>`).join('')||`<tr><td colspan=${cfg.cols.length+2} class=mut>Aucune ligne${st.type?' pour « '+E(st.type)+' »':''}.</td></tr>`}
  ${ed&&!st.edit?`<tr class=v53noprint style="background:#f7fbff">${cfg.cols.map(c=>`<td>${cell(c,c[0]==='type'&&st.type?st.type:'')}</td>`).join('')}<td><small class=mut>Nouvelle ligne</small></td><td><button class=pri type=button onclick="v53PlanSave('${t}','')">＋ Ajouter</button></td></tr>`:''}
  </table></div><p class=err id="v53e_${t}"></p></div>`}
function rerender(){const c=CUR();try{if(window._dep&&/^dep_/.test(c)&&typeof window.depRender==='function')window.depRender();else go(c)}catch(e){try{go(c)}catch(x){}}}
window.v53PlanType=function(x){PL.pm=PL.pm||{};PL.pm.type=x;rerender()};
window.v53PlanEdit=function(t,id){PL[t]=PL[t]||{};PL[t].edit=id;rerender()};
window.v53PlanSave=function(t,id){const cfg=TBL[t];if(!canEditPlan(cfg.dept))return alert('Vous n’avez pas le droit de modifier ce planning.');
  const v={};cfg.cols.forEach(c=>{const el=G('v53f_'+c[0]);v[c[0]]=el?String(el.value||'').trim():''});const er=G('v53e_'+t),err=m=>{if(er)er.textContent=m;else alert(m)};
  if(cfg.cols.some(c=>c[0]==='date')&&!v.date)return err('Indiquez la date.');
  if(v.hd&&v.hf&&v.hf<=v.hd)return err('L’heure de fin (H.F) doit être postérieure à l’heure de début (H.D).');
  if(t==='mu'&&!v.mois&&v.date)v.mois=v.date.slice(0,7);
  const need={pm:['interv'],mf1:['libelle'],mf2:['interv'],mu:['chorale','motif']}[t]||[];const miss=need.find(k=>!v[k]);if(miss)return err('Champ obligatoire : '+cfg.cols.find(c=>c[0]===miss)[1]+'.');
  const L=AR('plan53');if(id){const x=L.find(r=>r.id===id);if(!x)return;if(x.st==='Reçu')return err('Ligne déjà reçue par le Secrétariat : modification impossible.');Object.assign(x,v,{maj:Date.now(),majPar:ME().nom});if(x.st==='Envoyé'){x.st='Brouillon';x.modApresEnvoi=1}}
  else L.push(Object.assign({id:ID('pl'),egl:EG(),dept:cfg.dept,tbl:t,st:'Brouillon',par:ME().nom,ts:Date.now()},v));
  PL[t]=PL[t]||{};PL[t].edit='';LOG('Planning '+depLabel(cfg.dept)+' : ligne '+(id?'modifiée':'ajoutée'));SAVE();rerender()};
window.v53PlanDel=function(t,id){const L=AR('plan53'),i=L.findIndex(x=>x.id===id);if(i<0||!canEditPlan(TBL[t].dept))return;if(L[i].st==='Reçu')return alert('Ligne déjà reçue par le Secrétariat.');if(!confirm('Supprimer cette ligne du planning ?'))return;L.splice(i,1);SAVE();rerender()};
window.v53PlanSend=function(t){const cfg=TBL[t];if(!canEditPlan(cfg.dept))return;const D=rowsOf(t).filter(x=>x.st==='Brouillon');if(!D.length)return alert('Aucune ligne en brouillon à envoyer.');
  if(!confirm('Envoyer '+D.length+' ligne(s) du planning « '+depLabel(cfg.dept)+' » au Secrétariat ?'))return;const ts=Date.now(),by=ME().nom;
  D.forEach(x=>{x.st='Envoyé';x.sent={ts,par:by}});
  const lot={id:ID('pe'),egl:EG(),dept:cfg.dept,tbl:t,n:D.length,ids:D.map(x=>x.id),par:by,ts,st:'Envoyé',kind:'lot'};AR('plan53').push(lot);
  safe(()=>{(DB().users||[]).filter(u=>u&&!u.blocked&&u.role==='secretaire'&&sameEg(u.eglise,EG())).forEach(u=>AR('chat').push({id:ID('ch'),ts,date:T0(),r:0,egl:EG(),from:'u:'+ME().id,to:'u:'+u.id,by,txt:'🗓️ Planning « '+depLabel(cfg.dept)+' » envoyé au Secrétariat : '+D.length+' activité(s). À consulter dans Secrétariat → Plannings reçus.',sys53:1}))},'notif');
  LOG('Planning '+depLabel(cfg.dept)+' envoyé au Secrétariat ('+D.length+' ligne(s))');SAVE();TOAST('📤','Planning envoyé au Secrétariat',D.length+' ligne(s)');rerender()};
window.v53PlanPrint=function(t){const el=G('v53t_'+t);if(!el)return;const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pour imprimer.');
  w.document.write(`<html><head><meta charset=utf-8><title>${E(TBL[t].titre)}</title><style>body{font-family:system-ui,sans-serif;padding:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px;font-size:13px;text-align:left}.v53noprint,button{display:none!important}</style></head><body><h2>${E(EG())}</h2>${el.innerHTML}</body></html>`);w.document.close();setTimeout(()=>{try{w.print()}catch(e){}},300)};
/* les lots envoyés ne sont pas des lignes de planning */
const realRows=()=>AR('plan53').filter(x=>x.kind!=='lot');
/* Secrétariat : plannings reçus (compteurs, sans le détail) */
function recusCard(){const lots=AR('plan53').filter(x=>x.kind==='lot'&&ownEg(x)).sort((a,b)=>b.ts-a.ts).slice(0,30);const u=ME();if(!u||!(isAdm(u)||u.role==='secretaire'||u.role==='pasteur'))return '';
  return `<div class=card id=v53rc><h3>📥 Plannings reçus des départements</h3><p class=mut style="font-size:13px">Le Secrétariat reçoit un récapitulatif chiffré. ${SET().secDetail?'':'Le détail reste consultable par le département (réglage Superadmin).'}</p>${lots.length?`<div class=tw><table class=v53tbl><tr><th>Date</th><th>Département</th><th>Activités</th><th>Période couverte</th><th>Envoyé par</th><th>Statut</th><th></th></tr>${lots.map(l=>{const R=realRows().filter(x=>(l.ids||[]).includes(x.id)),ds=R.map(x=>x.date).filter(Boolean).sort();
    return `<tr><td>${E(new Date(l.ts).toLocaleDateString('fr-FR'))}</td><td><b>${E(depLabel(l.dept))}</b>${l.tbl==='mf1'?' (plan global)':l.tbl==='mf2'?' (séances)':''}</td><td>${l.n}</td><td>${ds.length?E(new Date(ds[0]+'T00:00').toLocaleDateString('fr-FR'))+' → '+E(new Date(ds[ds.length-1]+'T00:00').toLocaleDateString('fr-FR')):'—'}</td><td>${E(l.par)}</td><td>${l.st==='Reçu'?'<span class="v53tag rec">✅ Reçu</span>':'<span class="v53tag env">📤 À accuser</span>'}</td><td>${l.st!=='Reçu'&&(isAdm(u)||u.role==='secretaire')?`<button type=button onclick="v53PlanAck('${E(l.id)}')">✅ Accuser réception</button>`:''}</td></tr>`}).join('')}</table></div>`:'<p class=mut>Aucun planning reçu.</p>'}</div>`}
window.v53PlanAck=function(id){const l=AR('plan53').find(x=>x.id===id);if(!l)return;const ts=Date.now(),by=ME().nom;l.st='Reçu';l.recu={ts,par:by};realRows().forEach(x=>{if((l.ids||[]).includes(x.id)&&x.st==='Envoyé'){x.st='Reçu';x.recu={ts,par:by}}});
  LOG('Secrétariat : réception du planning '+depLabel(l.dept)+' ('+l.n+' ligne(s))');SAVE();rerender()};
/* migration unique des anciens programmes du Ministère Personnel vers le nouveau tableau */
function migrateMP(){const d=DB();const old=Array.isArray(d.minperso)?d.minperso:[];if(!old.length)return;const L=AR('plan53');let n=0;
  old.forEach(x=>{if(!x||!x.id||L.some(r=>r.oldId===x.id))return;const ty=TYPES_MP.find(t=>N(t)===N(x.type))||(/campagne/i.test(x.type||'')?'Campagne':/culte/i.test(x.type||'')?'Culte':/pri[eè]re/i.test(x.type||'')?'Semaine de prière':'Autres');
    L.push({id:ID('pl'),oldId:x.id,egl:x.egl||EG(),dept:'minperso',tbl:'pm',type:ty,date:x.date||'',hd:'',hf:'',interv:x.personne||'',role:x.titre||'',chorale:'',note:x.obs||'',st:'Envoyé',sent:{ts:x.ts||Date.now(),par:x.par||''},par:x.par||'',ts:Date.now(),mig53:1});n++});
  if(n){LOG('V1.53 : '+n+' programme(s) du Ministère Personnel repris dans le nouveau planning');SAVE()}}
setTimeout(()=>safe(migrateMP,'mig'),2500);
const secView=dept=>`<div class=card id=v53secv><h3>🗓️ Planning — ${E(depLabel(dept))}</h3>${aggHTMLDept(dept)}</div>`;
function aggHTMLDept(dept){const R=realRows().filter(x=>x.dept===dept&&ownEg(x)),td=T0();const env=R.filter(x=>x.st!=='Brouillon').length;
  return `<div class=v53kpi><div><b>${R.length}</b><small>Activités planifiées</small></div><div><b>${R.filter(x=>(x.date||'')>=td).length}</b><small>À venir</small></div><div><b>${R.filter(x=>(x.date||'').slice(0,7)===td.slice(0,7)).length}</b><small>Ce mois-ci</small></div><div><b>${env}</b><small>Transmises au Secrétariat</small></div></div><p class=mut style="font-size:13px">En tant que Secrétaire, vous voyez la vue agrégée. Le détail est tenu par le département.</p>`}
/* Ministère Personnel : l'ancien bloc « Programmes » est remplacé par le tableau */
safe(()=>{const o=V.minperso;if(typeof o!=='function'||o.__v53)return;const w=function(){safe(migrateMP,'mig2');let r=o.apply(this,arguments);if(typeof r!=='string')return r;
    const rep=secOnly()?secView('minperso'):planTable('pm');const c=cutCard(r,'🙋 Ministère Personnel</h2>');
    if(c)r=r.slice(0,c.s)+rep+r.slice(c.e);else r=rep+r;return r};w.__v53=1;V.minperso=w},'wrap minperso');
/* MIFEM et Musique : l'onglet « Activités » de l'espace du département devient « Planning » */
function depPost(){const st=window._dep;if(!st)return;const k=st.k;const main=G('main');if(!main)return;
  if(!['mifem','musique'].includes(k)&&!secOnly())return;
  const tb=main.querySelector(`button[onclick*="depTab('ev')"]`);
  if(['mifem','musique'].includes(k)&&tb){tb.textContent=k==='mifem'?'🗓️ Planification':'🗓️ Planning'}
  const isEv=st.tab==='ev';
  if(secOnly()){/* le secrétaire ne consulte plus le détail des plannings / activités */
    main.querySelectorAll('.card').forEach(c=>{const h=c.querySelector('h3');if(h&&/^(Prochaines activités)/.test(h.textContent.trim())){c.innerHTML='<h3>📊 Activités du département</h3>'+aggHTMLDept(k)+aggDepEv(k)}});
    if(isEv){main.querySelectorAll('.card').forEach(c=>{const h=c.querySelector('h3');const t=h?h.textContent.trim():'';if(/^➕ Nouvelle/.test(t)||t==='Liste')c.remove()});if(!G('v53secv')){const hd=main.querySelector('#v45bcard')||[...main.querySelectorAll('.card')].find(c=>c.querySelector('h2'));const d=document.createElement('div');d.innerHTML=secView(k)+'';const n=d.firstElementChild;n.insertAdjacentHTML('beforeend',aggDepEv(k));if(hd)hd.after(n);else main.prepend(n)}}
    return}
  if(!isEv||G('v53t_'+(k==='mifem'?'mf1':'mu')))return;
  main.querySelectorAll('.card').forEach(c=>{const h=c.querySelector('h3');const t=h?h.textContent.trim():'';if(/^➕ Nouvelle/.test(t)||t==='Liste'){c.style.display='none';c.dataset.v53old='1'}});
  const hd=main.querySelector('#v45bcard')||[...main.querySelectorAll('.card')].find(c=>c.querySelector('h2'));const d=document.createElement('div');
  d.innerHTML=k==='mifem'?planTable('mf1'):planTable('mu');/* V1.54 : Tableau 2 (détail des séances) retiré du planning MIFEM */const nodes=[...d.children];let at=hd;nodes.forEach(n=>{if(at)at.after(n);else main.prepend(n);at=n});
  const old=[...main.querySelectorAll('[data-v53old]')];if(old.length){const det=document.createElement('details');det.className='card v53noprint';det.innerHTML='<summary>📁 Anciennes activités (format précédent)</summary>';old.forEach(c=>{c.style.display='';det.appendChild(c)});at.after(det)}}
function aggDepEv(k){const L=(DB().depEv||[]).filter(x=>x.dep===k&&ownEg(x)),td=T0();if(!L.length)return '';return `<p class=mut style="font-size:13px;margin-top:6px">Activités (ancien format) : ${L.length} au total, ${L.filter(x=>(x.date||'')>=td).length} à venir.</p>`}
safe(()=>{const o=window.depRender;if(typeof o!=='function'||o.__v53)return;const w=function(){const r=o.apply(this,arguments);safe(depPost,'depPost');return r};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v53=1;window.depRender=w},'wrap depRender');
/* le secrétaire ne voit plus le planning détaillé dans le module « Activités » non plus */
safe(()=>{const o=V.acts;if(typeof o!=='function'||o.__v53)return;const w=function(){const r=o.apply(this,arguments);if(!secOnly()||typeof r!=='string')return r;return `<div class=card><h3>📊 Activités de l’église</h3>${aggHTML(null,'Activités planifiées par département')}</div>`};w.__v53=1;V.acts=w},'wrap acts');

/* ---- règle stricte : un choriste = une seule chorale dans la même église ---- */
const OUTST=/inactif|sorti|radi|d[ée]mission|ancien|transf/i;
function chorConflict(c,ignoreId){const L=((DB().chorale&&DB().chorale.choristes)||[]);const eg=c.egl||EG();
  return L.find(x=>x&&x.id!==c.id&&x.id!==ignoreId&&sameEg(x.egl||eg,eg)&&!OUTST.test(x.statut||'')&&N(x.chorale)!==N(c.chorale)&&((c.mid&&x.mid===c.mid)||N(x.nom)===N(c.nom)))||null}
function guardChor(fname){const o=window[fname];if(typeof o!=='function'||o.__v53)return;
  const w=function(){const L0=((DB().chorale&&DB().chorale.choristes)||[]).map(x=>x.id);const r=o.apply(this,arguments);
    safe(()=>{const L=(DB().chorale&&DB().chorale.choristes)||[];const add=L.filter(x=>x&&!L0.includes(x.id));let blocked=0;
      add.forEach(c=>{const x=chorConflict(c);if(!x)return;
        if(isSupA()&&confirm('⚠️ '+c.nom+' est déjà choriste de « '+x.chorale+' ».\n\nRègle : un membre ne peut appartenir qu’à une seule chorale dans la même église.\n\nAccorder une DÉROGATION Superadmin pour l’inscrire aussi dans « '+c.chorale+' » ?')){c.derog53={par:ME().nom,ts:Date.now(),autre:x.chorale};LOG('Dérogation Superadmin : '+c.nom+' inscrit(e) dans « '+c.chorale+' » et « '+x.chorale+' »');return}
        const i=L.indexOf(c);if(i>=0)L.splice(i,1);blocked++;alert('⛔ Inscription refusée : '+c.nom+' appartient déjà à la chorale « '+x.chorale+' ».\n\nUn membre ne peut appartenir qu’à une seule chorale à la fois dans la même église. Seul le Superadmin peut accorder une dérogation.')});
      if(blocked||add.length){SAVE();if(blocked)rerender()}},'chor');return r};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v53=1;window[fname]=w}
setTimeout(()=>safe(()=>{guardChor('chorAddChoriste');guardChor('v46ChorInscr')},'chorwrap'),0);
setInterval(()=>safe(()=>{guardChor('chorAddChoriste');guardChor('v46ChorInscr')},'chorwrap2'),4000);
/* liste des membres proposés : on retire ceux qui sont déjà dans une autre chorale (sauf Superadmin) */
setInterval(()=>safe(()=>{const s=G('v46pm');if(!s||s.dataset.v53||isSupA())return;s.dataset.v53=1;const L=(DB().chorale&&DB().chorale.choristes)||[];
  [...s.options].forEach(o=>{if(!o.value)return;const x=L.find(c=>c&&c.mid===o.value&&!OUTST.test(c.statut||'')&&sameEg(c.egl||EG(),EG()));if(x){o.disabled=true;o.textContent+=' — déjà dans « '+x.chorale+' »'}})},'chsel'),800);
function chorAudit(){const L=((DB().chorale&&DB().chorale.choristes)||[]).filter(x=>x&&!OUTST.test(x.statut||''));const by={};
  L.forEach(c=>{const k=N(c.egl||EG())+'|'+(c.mid||N(c.nom));(by[k]=by[k]||[]).push(c)});return Object.values(by).filter(a=>new Set(a.map(c=>N(c.chorale))).size>1)}

/* =====================================================================
   4. DEMANDE DE FONDS STANDARD (Exprimer le besoin)
   ===================================================================== */
const PRIO=['Basse','Moyenne','Haute','Urgente'];
const SRC=['Caisse','Banque','Mobile Money','Budget du département','Subvention de la Fédération','Dons et collectes','Autre'];
function rubsFor(dept){const s=new Set();safe(()=>((DB().budget&&DB().budget.lignes)||[]).forEach(l=>{if(l&&l.type==='D'&&ownEg(l)&&(!dept||N(l.dept)===N(dept)||/general/i.test(N(l.dept))))s.add(l.rubrique)}),'rub');
  safe(()=>AR('besoins').forEach(b=>{if(b&&b.rubrique&&N(b.dept)===N(dept))s.add(b.rubrique)}),'rub2');return [...s].filter(Boolean).sort((a,b)=>a.localeCompare(b,'fr'))}
function besoinPost(){const f=G('bs_dept');if(!f||f.dataset.v53)return;f.dataset.v53=1;const card=f.closest('.card');
  const h=card&&card.querySelector('h3');if(h)h.textContent='🧾 Demande de fonds — Exprimer le besoin';
  const lab=(id,t)=>{const el=G(id);const l=el&&el.previousElementSibling;if(l&&l.tagName==='LABEL')l.innerHTML=t};
  lab('bs_motif','Motif <span class=err>*</span>');lab('bs_desc','Détails / Description <span class=err>*</span>');lab('bs_rub','Rubrique budgétaire <span class=err>*</span>');
  const p=G('bs_prio');if(p){p.innerHTML=PRIO.map(x=>`<option${x==='Moyenne'?' selected':''}>${x}</option>`).join('')}
  const s=G('bs_src');if(s){s.innerHTML=SRC.map(x=>`<option>${x}</option>`).join('')}
  const r=G('bs_rub');const upd=()=>{if(!r)return;let dl=G('bs_rub_dl');if(!dl){dl=document.createElement('datalist');dl.id='bs_rub_dl';r.after(dl);r.setAttribute('list','bs_rub_dl')}dl.innerHTML=rubsFor(f.value).map(x=>`<option value="${E(x)}">`).join('');r.placeholder=rubsFor(f.value).length?'Choisissez une rubrique du budget ou saisissez-la':'Ex. Sonorisation'};upd();f.addEventListener('change',upd);
  const pc=G('bs_piece');if(pc){pc.setAttribute('accept','image/*,.pdf,.doc,.docx,.xls,.xlsx');const l=pc.previousElementSibling;if(l&&l.tagName==='LABEL')l.textContent='Pièce jointe / justificatif (image, PDF, Word ou Excel — 1,5 Mo max)'}
  const dv=G('bs_dev');if(dv&&![...dv.options].some(o=>o.value==='EUR'))dv.insertAdjacentHTML('beforeend','<option>EUR</option>')}
setInterval(()=>safe(besoinPost,'bpost'),400);
safe(()=>{const o=window.besoinSend;if(typeof o!=='function'||o.__v53)return;const w=function(){const er=G('bs_err'),err=m=>{if(er)er.textContent=m;return false};
    const desc=((G('bs_desc')||{}).value||'').trim(),rub=((G('bs_rub')||{}).value||'').trim(),dt=(G('bs_date')||{}).value;
    if(((G('bs_motif')||{}).value||'').trim().length<3)return err('Indiquez le motif de la demande.');
    if(desc.length<5)return err('Décrivez le besoin (détails / description).');if(rub.length<2)return err('Indiquez la rubrique budgétaire.');if(!dt)return err('Indiquez la date.');
    if(!(+((G('bs_mt')||{}).value||0)>0))return err('Indiquez un montant valide.');
    return o.apply(this,arguments)};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v53=1;window.besoinSend=w},'wrap besoinSend');
/* étiquettes de priorité (anciennes valeurs conservées) */
setInterval(()=>safe(()=>{if(CUR()!=='besoins')return;document.querySelectorAll('#main .tag, #main span').forEach(s=>{if(s.dataset.v53p)return;const t=s.textContent.trim();if(PRIO.includes(t)){s.dataset.v53p=1;s.classList.add('v53tag','v53pr-'+t)}})},'prio'),1500);

/* =====================================================================
   5. BIENS : une seule carte « Collaboration avec la fédération » (filet de sécurité)
   ===================================================================== */
setInterval(()=>safe(()=>{if(CUR()!=='biens')return;const L=[...document.querySelectorAll('#main .card')].filter(c=>{const h=c.querySelector('h3');return h&&/Collaboration avec la f[ée]d[ée]ration/i.test(h.textContent)});
  if(L.length>1)L.filter(c=>c.id!=='gbaud').slice(0,L.length-1).forEach(c=>c.remove())},'biens'),700);

/* =====================================================================
   6. PLAGES D'ACCÈS (Superadmin)
   ===================================================================== */
const JOURS=[['1','Lun'],['2','Mar'],['3','Mer'],['4','Jeu'],['5','Ven'],['6','Sam'],['0','Dim']];
const TZ=()=>SET().tz||'Africa/Kinshasa';
function nowParts(){try{const f=new Intl.DateTimeFormat('fr-FR',{timeZone:TZ(),weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
    const wd=(f.find(p=>p.type==='weekday')||{}).value||'';const map={'lun.':1,'mar.':2,'mer.':3,'jeu.':4,'ven.':5,'sam.':6,'dim.':0};const h=(f.find(p=>p.type==='hour')||{}).value||'00',m=(f.find(p=>p.type==='minute')||{}).value||'00';
    return {d:map[wd.toLowerCase()]!=null?map[wd.toLowerCase()]:new Date().getDay(),hm:(h==='24'?'00':h)+':'+m}}catch(e){const d=new Date();return {d:d.getDay(),hm:String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}}}
function accessOK(u){if(!u||u.sup)return {ok:true};const a=u.access53;if(!a||!a.on)return {ok:true};const p=nowParts(),days=(a.days||[]).map(String);
  const inDay=days.includes(String(p.d)),from=a.from||'00:00',to=a.to||'23:59';const inTime=from<=to?(p.hm>=from&&p.hm<to):(p.hm>=from||p.hm<to);
  return {ok:inDay&&inTime,p,txt:accessTxt(a)}}
function accessTxt(a){if(!a||!a.on)return 'Aucune restriction';const ds=JOURS.filter(j=>(a.days||[]).map(String).includes(j[0])).map(j=>j[1]);return (ds.length===7?'Tous les jours':ds.join(', ')||'Aucun jour')+' · '+(a.from||'00:00')+' – '+(a.to||'23:59')}
window.v53AccessOK=u=>accessOK(u||ME());
safe(()=>{const o=window.login;if(typeof o!=='function'||o.__v53)return;const w=function(){
    /* contrôle AVANT ouverture de session : aucune donnée n'est affichée hors créneau */
    try{const l=((G('lg')||{}).value||'').trim().toLowerCase(),pw=(G('pw')||{}).value||'';const u=(db.users||[]).find(x=>String(x.login||'').toLowerCase()===l);
      if(u){pullAccess(u);const c=accessOK(u);if(!c.ok&&(typeof pwOK!=='function'||pwOK(u,pw))){LOG('Connexion refusée (hors plage d’accès : '+c.txt+')',u.nom);SAVE();
        const le=G('le');const msg='⏰ Accès refusé : votre compte n’est autorisé que '+c.txt+' (heure de '+TZ()+'). Réessayez dans votre créneau.';if(le)le.textContent=msg;else alert(msg);return}}}catch(e){}
    try{clearTimeout(window._logoutTimer);window._sessionClosed=false}catch(e){}
    return o.apply(this,arguments)};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v53=1;window.login=w},'wrap login');
let accWarned=0;
setInterval(()=>safe(()=>{const u=ME();if(!u||u.sup)return;pullAccess(u);const c=accessOK(u);if(c.ok)return;LOG('Session fermée : fin de la plage d’accès ('+c.txt+')');SAVE();
  const cf=window.confirm;window.confirm=()=>true;try{out()}catch(e){}finally{window.confirm=cf}/* déconnexion forcée avec sauvegarde, sans question */
  const msg='⏰ Votre plage d’accès est terminée ('+c.txt+'). La session a été fermée.';[200,6600].forEach(t=>setTimeout(()=>{const le=G('le');if(le)le.textContent=msg},t))},'accTick'),20000);
/* cohérence entre onglets : la plage la plus récente l'emporte */
function pullAccess(u){try{const j=JSON.parse(localStorage.getItem('egl_v2')||'null');const x=j&&(j.users||[]).find(v=>v.id===u.id);if(x&&x.access53&&(!u.access53||(x.access53.ts||0)>(u.access53.ts||0)))u.access53=x.access53}catch(e){}}
function accessCard(){if(!isSupA())return '';const U=(DB().users||[]).filter(u=>u&&!u.sup).sort((a,b)=>String(a.eglise||'').localeCompare(String(b.eglise||''),'fr')||String(a.nom).localeCompare(String(b.nom),'fr'));
  return `<div class=card id=v53acc><h3>⏰ Plages d’accès par utilisateur</h3><p class=mut>Définissez, pour chaque compte, les jours et l’horaire autorisés. En dehors du créneau, la connexion est refusée et une session ouverte est fermée automatiquement. Heure de référence : <select id=v53tz onchange="v53TzSave(this.value)">${['Africa/Kinshasa','Africa/Lubumbashi','Europe/Paris','UTC'].map(z=>`<option${z===TZ()?' selected':''}>${z}</option>`).join('')}</select> (heure de l’appareil convertie). Le Superadmin n’est jamais restreint.</p>
  <div class=tw><table class=v53tbl><tr><th>Utilisateur</th><th>Église</th><th>Restreindre</th><th>Jours autorisés</th><th>De</th><th>À</th><th></th></tr>${U.map(u=>{const a=u.access53||{on:false,days:['1','2','3','4','5'],from:'08:00',to:'18:00'};return `<tr data-u="${E(u.id)}"><td><b>${E(u.nom)}</b><br><small class=mut>${E(u.login||'')} · ${E(u.role||'')}</small></td><td>${E(u.eglise||'—')}</td><td><input type=checkbox class=v53on ${a.on?'checked':''} style="width:auto"></td><td class=v53days>${JOURS.map(j=>`<label><input type=checkbox class=v53d value="${j[0]}" ${(a.days||[]).map(String).includes(j[0])?'checked':''}>${j[1]}</label>`).join('')}</td><td><input type=time class=v53fr value="${E(a.from||'08:00')}"></td><td><input type=time class=v53to value="${E(a.to||'18:00')}"></td><td><button class=pri type=button onclick="v53AccSave('${E(u.id)}')">💾</button></td></tr>`}).join('')||'<tr><td colspan=7 class=mut>Aucun utilisateur.</td></tr>'}</table></div>
  <p class=mut style="font-size:12.5px">Exemple : Issa — Lun à Ven, 08:00 – 18:00. Une plage de nuit est possible (ex. 22:00 – 06:00).</p></div>`}
window.v53TzSave=function(z){if(!isSupA())return;SET().tz=z;LOG('Plages d’accès : fuseau de référence '+z);SAVE()};
window.v53AccSave=function(id){if(!isSupA())return alert('Réservé au Superadmin.');const u=(DB().users||[]).find(x=>x.id===id);if(!u||u.sup)return;const tr=document.querySelector(`#v53acc tr[data-u="${CSS.escape(id)}"]`);if(!tr)return;
  const a={on:tr.querySelector('.v53on').checked,days:[...tr.querySelectorAll('.v53d:checked')].map(x=>x.value),from:tr.querySelector('.v53fr').value||'00:00',to:tr.querySelector('.v53to').value||'23:59',ts:Date.now(),by:ME().nom};
  if(a.on&&!a.days.length)return alert('Cochez au moins un jour autorisé.');if(a.on&&a.from===a.to)return alert('L’heure de début et l’heure de fin doivent être différentes.');
  u.access53=a;LOG('Plage d’accès de '+u.nom+' : '+accessTxt(a));SAVE();TOAST('⏰','Plage d’accès enregistrée',u.nom+' — '+accessTxt(a))};

/* =====================================================================
   Superadmin : cartes de réglage V1.53
   ===================================================================== */
function v53AdminCard(){if(!isSupA())return '';const conf=chorAudit();
  return `<div class=card id=v53adm><h3>⚙️ Réglages V1.53</h3>
  <label class=ck><input type=checkbox ${SET().secDetail?'checked':''} onchange="v53SetSecDetail(this.checked)" style="width:auto"> Autoriser le Secrétaire à consulter le détail des plannings des départements (désactivé par défaut : vue agrégée)</label>
  <h4 style="margin:12px 0 4px">🎵 Appartenance aux chorales</h4>${conf.length?`<p>${conf.length} membre(s) appartiennent à plusieurs chorales :</p><ul>${conf.map(a=>`<li><b>${E(a[0].nom)}</b> : ${a.map(c=>E(c.chorale)+(c.derog53?' <small class=mut>(dérogation '+E(c.derog53.par)+')</small>':'')).join(' · ')}</li>`).join('')}</ul>`:'<p class=mut>Aucun choriste n’appartient à plusieurs chorales.</p>'}</div>`}
window.v53SetSecDetail=function(v){if(!isSupA())return;SET().secDetail=!!v;LOG('Secrétaire : détail des plannings '+(v?'autorisé':'masqué'));SAVE()};
['superadmin'].forEach(k=>safe(()=>{const o=V[k];if(typeof o!=='function'||o.__v53)return;const w=function(){const r=o.apply(this,arguments);return typeof r==='string'?r+accessCard()+v53AdminCard():r};w.__v53=1;V[k]=w},'wrap '+k));
})();

