
/* GEGISS V1.45 — extensions ajoutées à la V1.44 (aucune fonction existante retirée ni réduite).
   (1) Départements : Chorale, Mon département, Ma classe, Finances de mon département, et les nouveaux
       espaces (Clubs J.A, Passation) sont placés au premier niveau, rubrique « Départements », et suivent
       la matrice Rôles & Actions (Consulter / Ajouter / Modifier / Supprimer) — migration sans perte.
   (2) Contacts : numéro de téléphone des membres associé au module Contacts, appel natif (tel:), SMS,
       WhatsApp et appel internet Gegiss (WebRTC existant) depuis les listes et les profils.
   (3) Gestion du culte : CRUD complet de l'Admin, champs offrandes / déroulement, analyse comparative et
       directives automatiques dans le module Rapport.
   (4) Chorales : registre et profil détaillé du choriste, feuille d'appel, suivi disciplinaire, PV,
       courrier, invitations inter-chorales, espace de connexion par chorale + code de fonction,
       vues Président / Trésorier / Secrétaire, rapports imprimables.
   (5) Passation de service : Musique (chorales), École du Sabbat (classes), J.A (clubs).
   (6) Clubs J.A : espace étanche par club et par classe, progression automatique de classe et transfert
       automatique de club selon l'âge, notification du Directeur de club. */
(function(){'use strict';
if(window.__v46)return;window.__v46=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v46 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const mine=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const NID=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const role=()=>{const u=ME();return u?String(u.role||''):''};
const isAdm=()=>role()==='admin';
const myDept=()=>{const u=ME();return u?String(u.dept||'').trim():''};
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const fmt2=v=>Number(Math.round((+v||0)*100)/100).toLocaleString('fr-FR');
const DEVL=()=>{try{return (typeof DEV!=='undefined'&&Array.isArray(DEV)&&DEV.length)?DEV:['USD','CDF']}catch(e){return ['USD','CDF']}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){}};
const ACTS=['view','add','edit','delete'];
const FULL={view:true,add:true,edit:true,delete:true},VIEW={view:true,add:false,edit:false,delete:false},VAE={view:true,add:true,edit:true,delete:false},VA={view:true,add:true,edit:false,delete:false};
function act(u,m,a){if(!u)return false;if(u.role==='admin')return true;try{initActions(u)}catch(e){}return !!(u.actions&&u.actions[m]&&u.actions[m][a])}
function setAct(u,m,o){try{initActions(u)}catch(e){}u.actions=u.actions||{};
  const r=Object.assign({view:false,add:false,edit:false,delete:false},u.actions[m]||{},o||{});
  if(r.add||r.edit||r.delete)r.view=true;u.actions[m]=r;
  u.perms=Array.isArray(u.perms)?u.perms:[];
  if(r.view&&!u.perms.includes(m))u.perms.push(m);if(!r.view)u.perms=u.perms.filter(x=>x!==m)}
const can2=(m,a)=>{const u=ME();return !!u&&(u.role==='admin'||act(u,m,a||'view'))};
function notify(L,msg,egl){safe(()=>{const u0=ME();db.chat=db.chat||[];const ts=Date.now();const seen=new Set();
  (L||[]).forEach((u,i)=>{if(!u||seen.has(u.id)||(u0&&u.id===u0.id))return;seen.add(u.id);db.chat.push({id:(typeof uid==='function'?uid():NID('ch')),ts:ts+i,date:T0(),r:0,egl:egl||u.eglise||eg(),from:'u:'+(u0?u0.id:'sys'),to:'u:'+u.id,by:(u0&&u0.nom)||'Gegiss',txt:msg})});
  if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}
function printIt(title,html){try{if(typeof printDoc==='function')return printDoc(`<h2>${E(title)}</h2>`+html)}catch(e){}window.print()}
function modal(id,html,w){const o=G(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.className='v46ov';
  b.innerHTML=`<div class=card style="width:min(${w||620}px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)">${html}</div>`;
  b.addEventListener('click',e=>{if(e.target===b)b.remove()});document.body.appendChild(b);return b}
window.v46Close=id=>{const x=G(id);if(x)x.remove()};
const usersOfEgl=e=>(db.users||[]).filter(u=>u&&u.role!=='admin'&&(!e||nz(u.eglise)===nz(e)));
const randPin=n=>{let s='';for(let i=0;i<(n||4);i++)s+=Math.floor(Math.random()*10);return s};
const addDays=(d,n)=>{const x=new Date((d||T0())+'T12:00:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};

if(!G('v46css')){const s=document.createElement('style');s.id='v46css';s.textContent=`
.v46ov{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:10px}
.v46tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.v46cb{padding:2px 8px!important;margin-left:4px;width:auto!important;font-size:13px}
.v46tel{white-space:nowrap}
.v46callgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin:10px 0}
.v46callgrid a,.v46callgrid button{display:flex;align-items:center;justify-content:center;gap:6px;padding:12px;border-radius:10px;border:1px solid #cfd8de;text-decoration:none;font-weight:600;color:inherit;background:#f6f9fb;cursor:pointer}
.v46callgrid a.pri{background:#1e7d4a;color:#fff;border-color:#1e7d4a}
.v46kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.v46kpi>div{border:1px solid #e1e7eb;border-radius:10px;padding:8px 10px}
.v46kpi b{display:block;font-size:20px}
.v46up{color:#1e7d4a;font-weight:700}.v46dn{color:#b3372f;font-weight:700}
.v46dir{border-left:5px solid #b49a55;background:#fbf8f0;padding:8px 12px;margin:8px 0;border-radius:6px}
.v46dir h4{margin:0 0 4px}
.v46warn{border-left:5px solid #c0392b;background:#fdf2f1;padding:8px 12px;border-radius:6px}
.v46ok{border-left:5px solid #2e7d4f;background:#f2f9f5;padding:8px 12px;border-radius:6px}
.v46grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}
.v46tag{display:inline-block;padding:1px 8px;border-radius:10px;background:#eef3f6;font-size:12px;margin:1px}
`;document.head.appendChild(s)}

/* =====================================================================
   1. MODULES DE PREMIER NIVEAU + DROITS GRANULAIRES
   ===================================================================== */
function regMod(k,label,icon,grp){
  safe(()=>{if(!MODS.some(m=>m[0]===k))MODS.push([k,label]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);IC[k]=icon;
    let g=GR.find(x=>x[0]===grp);if(!g){g=[grp,[]];GR.push(g)}if(!g[1].includes(k))g[1].push(k)},'reg '+k)}
function depGroup(){let g=GR.find(x=>x[0]==='Départements');if(!g){const i=GR.findIndex(x=>x[0]==='Église');g=['Départements',[]];GR.splice(i>=0?i+1:1,0,g)}return g}
const MOVE=['chorale','maclasse','mondept','mondeptfin'];
function moveToDeps(){safe(()=>{const g=depGroup();
  [...MOVE,'clubsja','passation'].forEach(k=>{if(!MODS.some(m=>m[0]===k))return;GR.forEach(x=>{if(x!==g){const i=x[1].indexOf(k);if(i>=0)x[1].splice(i,1)}});if(!g[1].includes(k))g[1].push(k)})},'move')}
regMod('clubsja','Clubs & classes J.A','🏕️','Départements');
regMod('passation','Passation de service','🔁','Départements');
regMod('gcultes','Gestion du culte','⛪','Église');
regMod('cultesAna','Analyse comparative des cultes','🧭','Analyse');
moveToDeps();setTimeout(()=>safe(moveToDeps,'mv0'),800);setInterval(()=>safe(moveToDeps,'mvT'),5000);

/* Rôle supplémentaire : Moniteur de classe (École du Sabbat) */
function seedRoles46(){if(typeof db==='undefined'||!db)return;db.roles=Array.isArray(db.roles)?db.roles:[];
  if(!db.roles.some(r=>r&&r.key==='moniteur_classe'))db.roles.push({key:'moniteur_classe',label:'Moniteur de classe (École du Sabbat)',perms:['accueil','maclasse','contact']})}
setTimeout(()=>safe(seedRoles46,'roles0'),120);setInterval(()=>safe(seedRoles46,'rolesT'),5000);

const MX=['chorale','mondept','maclasse','mondeptfin','numeros','clubsja','passation','gcultes','cultesAna'];
const CHOR_R=['president_chorale','secretaire_chorale','tresorier_chorale'];
const CLUB_R=['directeur_club','secretaire_club'];
const isJA=n=>/jeunesse|^ja$|\bj\.?a\b/i.test(String(n||''))||nz(n).indexOf('jeunesseadventiste')===0;
const isMus=n=>/musique/i.test(String(n||''));
const isEco=n=>/ecole|sabbat/.test(nz(n));
function legacy(u,k){return null; /* aucun droit hérité du rôle */ const r=u.role,d=u.dept||'';
  switch(k){
    case 'chorale':if(CHOR_R.includes(r))return FULL;if(r==='departement'&&isMus(d))return VA;return null;
    case 'mondept':return [...CHOR_R,...CLUB_R].includes(r)?VIEW:null;
    case 'maclasse':return ['secretaire_classe','moniteur_classe'].includes(r)?VIEW:null;
    case 'mondeptfin':return r==='tresorier_chorale'?FULL:null;
    case 'numeros':return ['pasteur','secretaire'].includes(r)?FULL:null;
    case 'clubsja':if(['pasteur','secretaire'].includes(r))return FULL;if(r==='departement'&&isJA(d))return FULL;if(r==='directeur_club')return FULL;if(r==='secretaire_club')return VAE;return null;
    case 'passation':if(['pasteur','secretaire'].includes(r))return FULL;if(r==='departement'&&(isMus(d)||isJA(d)||isEco(d)))return VA;return null;
    case 'gcultes':if(['pasteur','secretaire'].includes(r))return FULL;if(['ancien','ancien_sup'].includes(r))return VIEW;return null;
    case 'cultesAna':return ['pasteur','secretaire','ancien','ancien_sup','tresorier'].includes(r)?VIEW:null;
  }return null}
const ROLE_DEF={pasteur:['numeros','clubsja','passation','gcultes','cultesAna'],secretaire:['numeros','clubsja','passation','gcultes','cultesAna'],ancien:['gcultes','cultesAna'],ancien_sup:['gcultes','cultesAna'],tresorier:['cultesAna'],directeur_club:['clubsja'],secretaire_club:['clubsja'],moniteur_classe:['maclasse'],president_chorale:['chorale'],secretaire_chorale:['chorale'],tresorier_chorale:['chorale']};
function seedDefaults(){safe(()=>{Object.keys(ROLE_DEF).forEach(rk=>{
  if(typeof DEF!=='undefined'&&Array.isArray(DEF[rk]))ROLE_DEF[rk].forEach(k=>{if(!DEF[rk].includes(k))DEF[rk].push(k)});
  (db.roles||[]).forEach(r=>{if(r&&r.key===rk&&Array.isArray(r.perms)){r.__v46=r.__v46||[];ROLE_DEF[rk].forEach(k=>{if(!r.__v46.includes(k)){r.__v46.push(k);if(!r.perms.includes(k))r.perms.push(k)}})}})})},'defaults')}
function migrate(){if(typeof db==='undefined'||!db||!Array.isArray(db.users))return;let ch=false;seedDefaults();
  db.users.forEach(u=>{if(!u||u.role==='admin')return;u.v46seen=Array.isArray(u.v46seen)?u.v46seen:[];
    MX.forEach(k=>{if(u.v46seen.includes(k))return;u.v46seen.push(k);ch=true;const r=legacy(u,k);if(r&&!act(u,k,'view'))setAct(u,k,r)})});
  if(ch)SAVE()}
window.v46Migrate=migrate;setTimeout(()=>safe(migrate,'mig0'),1000);setInterval(()=>safe(migrate,'migT'),6000);
function installCan(){const c=window.can;if(typeof c!=='function'||c.__v46)return;
  const w=function(m){const u=ME();if(u&&MX.includes(m))return u.role==='admin'||act(u,m,'view');return c.apply(this,arguments)};
  w.__v46=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}
installCan();setInterval(()=>safe(installCan,'can'),3000);

/* Champ « Département » de la fiche utilisateur : on y ajoute les chorales et les clubs J.A */
safe(()=>{const f=window.frmU;if(typeof f!=='function'||f.__v46)return;const w=function(){const r=f.apply(this,arguments);
  safe(()=>{const l=G('f_dept');if(!l||l.tagName!=='SELECT')return;const ex=new Set([...l.options].map(o=>nz(o.value)));
    const add=(v,t)=>{if(!v||ex.has(nz(v)))return;const op=document.createElement('option');op.value=v;op.textContent=t;l.appendChild(op);ex.add(nz(v))};
    chorAll().filter(c=>mine(c)).forEach(c=>add(c.nom,c.nom+' (chorale)'));
    clubDefs().filter(c=>mine(c)).forEach(c=>add(c.nom,c.nom+' (club J.A)'));
    const sel=G('f_role');if(sel&&sel.value==='moniteur_classe'&&l.previousElementSibling)l.previousElementSibling.textContent='Classe (École du Sabbat) supervisée'},'frmU opts');
  return r};w.__v46=1;Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});window.frmU=w},'wrap frmU');

/* =====================================================================
   2. CONTACTS — téléphone des membres, appel natif multiplateforme
   ===================================================================== */
const CC=()=>String((db.set&&db.set.cc46)||'+243');
function telNorm(t){let s=String(t||'').replace(/[^\d+]/g,'');if(s.replace(/\D/g,'').length<6)return '';
  if(s.indexOf('00')===0)s='+'+s.slice(2);else if(s[0]==='+'){}else if(s[0]==='0')s=CC()+s.slice(1);else if(s.length<=9)s=CC()+s;else s='+'+s;
  return s.replace(/(?!^)\+/g,'')}
const isMobile=()=>/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent||'');
function userOfMember(m){const L=db.users||[];return L.find(u=>u.mid===m.id)||L.find(u=>nz(u.nom)===nz(m.nom)&&!u.blocked)||null}
function telOfUser(u){if(!u)return '';if(u.tel)return u.tel;const m=(db.membres||[]).find(x=>x.id===u.mid)||(db.membres||[]).find(x=>nz(x.nom)===nz(u.titulaire||u.nom));return m&&m.tel||''}
window.v46Call=function(tel,nom,ukey){const n=telNorm(tel);const dig=n.replace(/\D/g,'');
  const net=ukey&&typeof window.v31Call==='function'&&/^u:/.test(ukey);
  modal('v46call',`<div class=row><h3 style="margin:0">📞 Appeler ${E(nom||'')}</h3><button type=button onclick="v46Close('v46call')">✕</button></div>
  ${n?`<p style="font-size:22px;font-weight:700;margin:8px 0">${E(n)}</p>`:'<p class=v46warn>Aucun numéro de téléphone enregistré pour cette personne.</p>'}
  <div class=v46callgrid>
   ${n?`<a class=pri href="tel:${E(n)}" onclick="v46CallLog('${E(nom||'')}','téléphone')">📱 Appel téléphonique (réseau)</a>
   <a href="sms:${E(n)}" onclick="v46CallLog('${E(nom||'')}','SMS')">💬 SMS</a>
   <a href="https://wa.me/${E(dig)}" target="_blank" rel="noopener" onclick="v46CallLog('${E(nom||'')}','WhatsApp')">🟢 WhatsApp</a>
   <button type=button onclick="v46Copy('${E(n)}')">📋 Copier le numéro</button>`:''}
   ${net?`<button type=button onclick="v46Close('v46call');v31Call('${E(ukey)}','audio')">🌐 Appel internet Gegiss</button><button type=button onclick="v46Close('v46call');v31Call('${E(ukey)}','video')">📹 Appel vidéo Gegiss</button>`:''}
  </div>
  <p class=mut><small>${isMobile()?'Sur téléphone et tablette, « Appel téléphonique » ouvre directement le composeur de l’appareil.':'Sur ordinateur, « Appel téléphonique » ouvre l’application d’appel associée (Lien avec le téléphone sous Windows, FaceTime / Continuité sur Mac, Skype, Teams…). L’appel internet Gegiss fonctionne sans carte SIM entre deux comptes connectés.'}</small></p>`,460)};
window.v46CallLog=(nom,k)=>{LOG('Appel ('+k+') : '+nom);setTimeout(()=>v46Close('v46call'),300)};
window.v46Copy=t=>{try{navigator.clipboard.writeText(t);alert('Numéro copié : '+t)}catch(e){prompt('Numéro :',t)}};
function callBtn(tel,nom,ukey){const n=telNorm(tel);if(!n)return '';return `<button type=button class=v46cb title="Appeler" data-tel="${E(n)}" data-nom="${E(nom||'')}" data-uk="${E(ukey||'')}">📞</button>`}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.v46cb');if(!b)return;e.preventDefault();e.stopPropagation();window.v46Call(b.dataset.tel,b.dataset.nom,b.dataset.uk||'')},true);
/* tableaux : toute colonne « Téléphone » devient appelable */
function enhanceTel(){const main=G('main');if(!main)return;
  main.querySelectorAll('table').forEach(t=>{const hr=t.querySelector('tr');if(!hr)return;const hs=[...hr.children];
    const idx=hs.findIndex(h=>h.tagName==='TH'&&/^\s*(t[ée]l[ée]phone|t[ée]l\.?|n° de t[ée]l[ée]phone)\s*$/i.test(h.textContent||''));if(idx<0)return;
    [...t.querySelectorAll('tr')].slice(1).forEach(tr=>{const td=tr.children[idx];if(!td||td.dataset.v46)return;td.dataset.v46=1;
      const n=telNorm(td.textContent);if(!n)return;const nom=(tr.children[0]&&tr.children[0].textContent||'').trim();
      let uk='';const m=(db.membres||[]).find(x=>nz(x.nom)===nz(nom));const u=m&&userOfMember(m);if(u)uk='u:'+u.id;
      td.insertAdjacentHTML('beforeend',callBtn(n,nom,uk))})})}
let telT=null;safe(()=>new MutationObserver(()=>{clearTimeout(telT);telT=setTimeout(()=>safe(enhanceTel,'tel'),60)}).observe(document.body,{childList:true,subtree:true}),'obs tel');
window.v46TelEdit=function(mid){const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;
  if(!(isAdm()||can2('membres','edit')||can2('numeros','edit')))return alert('⛔ Le droit « Modifier » sur Membres ou Contacts est nécessaire pour changer un numéro.');
  modal('v46tel',`<h3>📱 Téléphone de ${E(m.nom)}</h3><label>Numéro (format local ou international)</label><input id=v46tv value="${E(m.tel||'')}" inputmode=tel placeholder="Ex. 0812345678 ou +243812345678"><p class=mut><small>Indicatif par défaut : ${E(CC())} (modifiable par l’Admin dans l’Annuaire).</small></p><div class=row><button class=pri type=button onclick="v46TelSave('${E(mid)}')">Enregistrer</button><button type=button onclick="v46Close('v46tel')">Annuler</button></div>`,420)};
window.v46TelSave=function(mid){const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;const v=((G('v46tv')||{}).value||'').trim();
  if(v&&!telNorm(v))return alert('Numéro invalide (6 chiffres minimum).');m.tel=v;LOG('Téléphone mis à jour : '+m.nom);SAVE();v46Close('v46tel');try{go(cur)}catch(e){}};
window.v46SetCC=function(){if(!isAdm())return;const v=((G('v46cc')||{}).value||'').trim().replace(/[^\d+]/g,'');if(!/^\+\d{1,4}$/.test(v))return alert('Indicatif invalide (ex. +243).');db.set=db.set||{};db.set.cc46=v;SAVE();go(cur)};
function annuaireHTML(){const q=nz(window.__v46q||'');
  const L=(typeof own==='function'?own(db.membres||[]):(db.membres||[]).filter(mine)).filter(m=>!['Radié','Transféré'].includes(m.statut)).filter(m=>!q||nz(m.nom).includes(q)||String(m.tel||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')||'§')).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));
  const sans=L.filter(m=>!telNorm(m.tel)).length;const ed=isAdm()||can2('membres','edit')||can2('numeros','edit');
  return `<div class=card id=v46ann><h3>📇 Annuaire téléphonique des membres</h3><p class=mut>Le numéro de téléphone enregistré dans la fiche du membre est associé à son contact : appel téléphonique direct, SMS, WhatsApp, ou appel internet Gegiss s’il possède un compte.</p>
  <div class=row><input id=v46q placeholder="🔎 Rechercher un nom ou un numéro" value="${E(window.__v46q||'')}" oninput="window.__v46q=this.value;clearTimeout(window.__v46qt);window.__v46qt=setTimeout(()=>{const b=document.getElementById('v46ann');if(b){b.outerHTML=window.v46AnnHTML();const i=document.getElementById('v46q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}},250)">
  ${isAdm()?`<span>Indicatif par défaut <input id=v46cc value="${E(CC())}" style="width:80px"> <button type=button onclick="v46SetCC()">OK</button></span>`:''}</div>
  ${sans?`<p class=mut><small>⚠️ ${sans} membre(s) sans numéro de téléphone${ed?' — touchez ✎ pour l’ajouter':''}.</small></p>`:''}
  <div class=tw><table><tr><th>Nom</th><th>Téléphone</th><th>Département</th><th></th></tr>${L.slice(0,300).map(m=>{const u=userOfMember(m);const n=telNorm(m.tel);return `<tr><td>${E(m.nom)}</td><td data-v46=1><span class=v46tel>${n?E(n):'<span class=mut>—</span>'}</span></td><td>${E(m.dept||m.departement||'—')}</td><td>${n?callBtn(n,m.nom,u?'u:'+u.id:''):''}${ed?` <button type=button class=v46cb onclick="event.stopPropagation();v46TelEdit('${E(m.id)}')" data-x=1>✎</button>`:''}</td></tr>`}).join('')||'<tr><td colspan=4 class=mut>Aucun membre.</td></tr>'}</table></div></div>`}
window.v46AnnHTML=annuaireHTML;
/* le bouton ✎ partage la classe v46cb : on l'exclut du gestionnaire d'appel */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.v46cb[data-x]');if(b)e.stopImmediatePropagation()},true);
safe(()=>{const o=V.numeros;if(typeof o!=='function'||o.__v46)return;const w=function(){let h=o.apply(this,arguments);return (typeof h==='string'?h:'')+annuaireHTML()};w.__v46=1;V.numeros=w},'wrap numeros');
safe(()=>{const op=P.numeros;const w=function(){if(typeof op==='function')safe(()=>op.apply(this,arguments),'P num');safe(()=>{const t=document.querySelector('#main table.v30t');if(!t||t.dataset.v46)return;t.dataset.v46=1;
  const rows=[...t.querySelectorAll('tr')];if(!rows.length)return;const h=rows[0];const last=h.lastElementChild;const th=document.createElement('th');th.textContent='Téléphone (réseau)';h.insertBefore(th,last);
  rows.slice(1).forEach(tr=>{const b=tr.querySelector('button[onclick*="v30NumDel"]');if(!b){return}const id=((b.getAttribute('onclick')||'').match(/'([^']+)'/)||[])[1];const c=(db.numeros||[]).find(x=>x.id===id);const m=c&&(db.membres||[]).find(x=>x.id===c.mid);
    const td=document.createElement('td');td.dataset.v46=1;const n=m&&telNorm(m.tel);const u=m&&userOfMember(m);
    td.innerHTML=m?`${n?`<span class=v46tel>${E(n)}</span>${callBtn(n,m.nom,u?'u:'+u.id:'')}`:'<span class=mut>—</span>'} <button type=button class=v46cb data-x=1 onclick="event.stopPropagation();v46TelEdit('${E(m.id)}')">✎</button>`:'—';
    tr.insertBefore(td,tr.lastElementChild)})},'num col')};w.__v46=1;P.numeros=w},'P numeros');
/* Messagerie : appel direct d'un membre + bouton d'appel téléphonique dans la conversation */
safe(()=>{const o=V.contact;if(typeof o!=='function'||o.__v46)return;const w=function(){let h=o.apply(this,arguments);
  if(typeof h!=='string')return h;if(!(can2('membres')||can2('numeros')))return h;
  return `<div class=card><div class=row><h3 style="margin:0">📱 Appeler un membre</h3><button type=button onclick="v46AnnOpen()">📇 Ouvrir l’annuaire téléphonique</button></div><p class=mut style="margin:4px 0 0"><small>Appel téléphonique (réseau), SMS, WhatsApp ou appel internet Gegiss, sur téléphone, tablette et ordinateur.</small></p></div>`+h};w.__v46=1;V.contact=w},'wrap contact');
window.v46AnnOpen=function(){modal('v46annm',`<div class=row><h3 style="margin:0">📇 Annuaire</h3><button type=button onclick="v46Close('v46annm')">✕</button></div>`+annuaireHTML(),760)};
safe(()=>{const o=window.chatRender;if(typeof o!=='function'||o.__v46)return;const w=function(){const r=o.apply(this,arguments);safe(()=>{const k=window._chatSel||'';const box=G('chatMsgs');if(!box||G('v46chatcall'))return;
  let tel='',nom='';if(/^u:/.test(k)){const u=(db.users||[]).find(x=>'u:'+x.id===k);tel=telOfUser(u);nom=u&&u.nom||''}else if(/^m:/.test(k)){const m=(db.membres||[]).find(x=>'m:'+x.id===k);tel=m&&m.tel;nom=m&&m.nom||''}
  const n=telNorm(tel);if(!n)return;const d=document.createElement('div');d.id='v46chatcall';d.style.cssText='margin:4px 0';d.innerHTML=`<button type=button class=v46cb data-tel="${E(n)}" data-nom="${E(nom)}" data-uk="${E(/^u:/.test(k)?k:'')}">📱 Appeler ${E(nom)} par téléphone</button>`;box.parentNode.insertBefore(d,box)},'chat call');return r};
  w.__v46=1;window.chatRender=w},'wrap chatRender');

/* =====================================================================
   3. GESTION DU CULTE + ANALYSE COMPARATIVE
   ===================================================================== */
const CTYPES=['Culte du Sabbat','Culte dominical','Prière','Culte de jeunesse','Semaine de prière','Autre'];
safe(()=>{const s=S.statsSec;if(!s||s.__v46)return;s.__v46=1;
  const tf=s.f.find(f=>f[0]==='type');if(tf&&Array.isArray(tf[2]))CTYPES.forEach(t=>{if(!tf[2].includes(t))tf[2].push(t)});
  [['respo','Ancien / responsable du culte'],['predic','Prédicateur / orateur'],['theme','Thème du message'],['hdeb','Heure de début (HH:MM)'],['hfin','Heure de fin (HH:MM)'],['retard','Retard au démarrage (minutes)','number'],['offr','Offrandes du culte (montant)','number'],['odev','Devise des offrandes',DEVL()],['dimes','Dîmes reçues (montant)','number'],['decis','Décisions / appels (nombre)','number'],['ambiance','Déroulement — appréciation',['Excellent','Bon','Moyen','Insuffisant']],['deroul','Déroulement / faits marquants','area']].forEach(f=>{if(!s.f.some(x=>x[0]===f[0]))s.f.push(f)});
  if(!s.cols.includes('offr'))s.cols.push('offr')},'statsSec fields');
const CU=()=>AR('cultes');
const tot=c=>(+c.h||0)+(+c.f||0)+(+c.e||0)+(+c.v||0);
const minOf=t=>{const m=String(t||'').match(/^(\d{1,2})[:hH.](\d{2})/);return m?(+m[1])*60+(+m[2]):null};
const dur=c=>{const a=minOf(c.hdeb),b=minOf(c.hfin);return a!=null&&b!=null&&b>a?b-a:null};
const AMB={Excellent:4,Bon:3,Moyen:2,Insuffisant:1};
function offrOf(c){const r={};if(+c.offr>0){r[c.odev||DEVL()[0]]=(+c.offr)}else{(typeof own==='function'?own(db.entrees||[]):(db.entrees||[])).filter(e=>e.date===c.date&&/offrande/i.test(e.type||'')).forEach(e=>{r[e.dev||'USD']=(r[e.dev||'USD']||0)+(+e.montant||0)})}return r}
function dimOf(c){const r={};if(+c.dimes>0){r[c.odev||DEVL()[0]]=(+c.dimes)}else{(typeof own==='function'?own(db.entrees||[]):(db.entrees||[])).filter(e=>e.date===c.date&&/d[iî]me/i.test(e.type||'')).forEach(e=>{r[e.dev||'USD']=(r[e.dev||'USD']||0)+(+e.montant||0)})}return r}
const cultesMine=()=>CU().filter(mine).filter(c=>c&&c.date).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const FIELDS=[['date','Date du culte','date'],['type','Type de culte',CTYPES],['respo','Ancien / responsable du culte'],['predic','Prédicateur / orateur'],['theme','Thème du message'],['hdeb','Heure de début (HH:MM)','time'],['hfin','Heure de fin (HH:MM)','time'],['retard','Retard au démarrage (minutes)','number'],['h','Hommes','number'],['f','Femmes','number'],['e','Enfants','number'],['v','Visiteurs','number'],['offr','Offrandes (montant)','number'],['odev','Devise',null],['dimes','Dîmes (montant)','number'],['decis','Décisions / appels','number'],['ambiance','Déroulement — appréciation',['','Excellent','Bon','Moyen','Insuffisant']],['deroul','Déroulement / faits marquants','area']];
window.v46CulteForm=function(id){const c=id?CU().find(x=>x.id===id):null;if(id&&!c)return;
  if(!can2('gcultes',id?'edit':'add'))return alert('⛔ Droit « '+(id?'Modifier':'Ajouter')+' » non accordé pour la Gestion du culte.');
  const r=c||{date:T0(),type:'Culte du Sabbat',odev:DEVL()[0]};
  modal('v46cf',`<div class=row><h3 style="margin:0">⛪ ${id?'Modifier':'Enregistrer'} un culte</h3><button type=button onclick="v46Close('v46cf')">✕</button></div>
  <div class=v46grid2>${FIELDS.map(([k,l,t])=>{const v=r[k]==null?'':r[k];if(k==='odev')t=DEVL();
    if(Array.isArray(t))return `<div><label>${l}</label><select id=v46c_${k}>${[...new Set([...(t||[]),...(v&&!t.includes(v)?[v]:[])])].map(o=>`<option${String(o)===String(v)?' selected':''}>${E(o)}</option>`).join('')}</select></div>`;
    if(t==='area')return `<div style="grid-column:1/-1"><label>${l}</label><textarea id=v46c_${k} rows=3>${E(v)}</textarea></div>`;
    return `<div><label>${l}</label><input id=v46c_${k} type=${t==='number'?'number min=0 step=any':t==='date'?'date':t==='time'?'time':'text'} value="${E(v)}"></div>`}).join('')}</div>
  <div class=row style="margin-top:10px"><button class=pri type=button onclick="v46CulteSave('${E(id||'')}')">💾 Enregistrer</button><button type=button onclick="v46Close('v46cf')">Annuler</button></div>`,760)};
window.v46CulteSave=function(id){const isEd=!!id;if(!can2('gcultes',isEd?'edit':'add'))return;const o={};FIELDS.forEach(([k])=>{const el=G('v46c_'+k);if(el)o[k]=String(el.value||'').trim()});
  if(!o.date)return alert('La date du culte est obligatoire.');if(!o.type)return alert('Choisissez le type de culte.');
  if(['h','f','e','v','offr','dimes','decis','retard'].some(k=>o[k]!==''&&(+o[k]<0||isNaN(+o[k]))))return alert('Les nombres doivent être positifs.');
  if(isEd){const c=CU().find(x=>x.id===id);if(!c)return;Object.assign(c,o,{modPar:(ME()||{}).nom||'',modTs:Date.now()});LOG('Culte modifié : '+o.date+' ('+o.type+')')}
  else{CU().push(Object.assign({id:(typeof uid==='function'?uid():NID('cu')),egl:eg(),par:(ME()||{}).nom||'',ts:Date.now()},o));LOG('Culte enregistré : '+o.date+' ('+o.type+')')}
  SAVE();v46Close('v46cf');go(cur)};
function culteDel(ids){const L=CU();let n=0;ids.forEach(id=>{const i=L.findIndex(x=>x.id===id);if(i<0)return;const r=L.splice(i,1)[0];try{AR('trash').push({c:'cultes',r,t:new Date().toLocaleString('fr-FR')})}catch(e){}n++});if(n){LOG('Suppression ('+n+' culte(s))');SAVE()}return n}
window.v46CulteDel=async function(id){if(!can2('gcultes','delete'))return alert('⛔ Droit « Supprimer » non accordé pour la Gestion du culte.');
  const ok=typeof ensAsk==='function'?await ensAsk('Supprimer ce culte ? Il ira dans la corbeille.'):confirm('Supprimer ce culte ? Il ira dans la corbeille.');if(!ok)return;culteDel([id]);go(cur)};
window.v46CulteDelSel=async function(){if(!isAdm())return;const ids=[...document.querySelectorAll('.v46csel:checked')].map(x=>x.value);if(!ids.length)return alert('Cochez au moins un culte.');
  const ok=typeof ensAsk==='function'?await ensAsk('Supprimer '+ids.length+' culte(s) ? Ils iront dans la corbeille.'):confirm('Supprimer '+ids.length+' culte(s) ?');if(!ok)return;culteDel(ids);go(cur)};
window.v46CulteView=function(id){const c=CU().find(x=>x.id===id);if(!c)return;const o=offrOf(c),d=dimOf(c);
  modal('v46cv',`<div class=row><h3 style="margin:0">⛪ ${E(c.type||'Culte')} — ${E(frd(c.date))}</h3><button type=button onclick="v46Close('v46cv')">✕</button></div>
  <div class=v46kpi><div>Total<b>${tot(c)}</b></div><div>Hommes<b>${+c.h||0}</b></div><div>Femmes<b>${+c.f||0}</b></div><div>Enfants<b>${+c.e||0}</b></div><div>Visiteurs<b>${+c.v||0}</b></div><div>Offrandes<b>${Object.keys(o).map(k=>fmt2(o[k])+' '+k).join(' · ')||'—'}</b></div><div>Dîmes<b>${Object.keys(d).map(k=>fmt2(d[k])+' '+k).join(' · ')||'—'}</b></div><div>Décisions<b>${+c.decis||0}</b></div></div>
  <p><b>Responsable :</b> ${E(c.respo||'—')} · <b>Prédicateur :</b> ${E(c.predic||'—')} · <b>Thème :</b> ${E(c.theme||'—')}</p>
  <p><b>Horaire :</b> ${E(c.hdeb||'—')} → ${E(c.hfin||'—')}${dur(c)!=null?' ('+dur(c)+' min)':''} · <b>Retard :</b> ${c.retard!==''&&c.retard!=null?E(c.retard)+' min':'—'} · <b>Appréciation :</b> ${E(c.ambiance||'—')}</p>
  ${c.deroul?`<p style="white-space:pre-wrap"><b>Déroulement :</b> ${E(c.deroul)}</p>`:''}
  <div class=row>${can2('gcultes','edit')?`<button type=button onclick="v46Close('v46cv');v46CulteForm('${E(c.id)}')">✎ Modifier</button>`:''}${can2('cultesAna')?`<button class=pri type=button onclick="v46Close('v46cv');window.__v46cu='${E(c.id)}';go('cultesAna')">🧭 Analyser ce culte</button>`:''}</div>`,720)};
V.gcultes=function(){const L=cultesMine();const ty=window.__v46ct||'';const F=ty?L.filter(c=>c.type===ty):L;const adm=isAdm();
  const types=[...new Set(L.map(c=>c.type).filter(Boolean))];
  return `<div class=card><div class=row><h2 style="margin:0">⛪ Gestion du culte</h2><span>${can2('gcultes','add')?`<button class=pri type=button onclick="v46CulteForm()">＋ Enregistrer un culte</button>`:''} ${can2('cultesAna')?`<button type=button onclick="go('cultesAna')">🧭 Analyse comparative</button>`:''}</span></div>
  <p class=mut>Registre complet des cultes : fréquentation, offrandes, horaires et déroulement. ${adm?'<b>Administrateur : droits complets</b> (création, modification, suppression unitaire ou groupée) sur tous les enregistrements de cultes.':'Vos boutons suivent les droits accordés par l’Admin (Rôles & Actions → « Gestion du culte »).'} Les cultes saisis dans « Statistiques secrétariat » apparaissent ici aussi (même registre).</p>
  <div class=row><label style="margin:0">Type</label><select onchange="window.__v46ct=this.value;go('gcultes')"><option value="">Tous</option>${types.map(t=>`<option${t===ty?' selected':''}>${E(t)}</option>`).join('')}</select>${adm&&F.length?`<button type=button class=ko onclick="v46CulteDelSel()">🗑 Supprimer la sélection</button>`:''}</div></div>
  <div class=card><div class=tw><table><tr>${adm?'<th><input type=checkbox onclick="document.querySelectorAll(\'.v46csel\').forEach(x=>x.checked=this.checked)"></th>':''}<th>Date</th><th>Type</th><th>Prédicateur</th><th>H</th><th>F</th><th>E</th><th>Visit.</th><th>Total</th><th>Offrandes</th><th>Appréciation</th><th></th></tr>
  ${F.map(c=>{const o=offrOf(c);return `<tr>${adm?`<td><input type=checkbox class=v46csel value="${E(c.id)}"></td>`:''}<td>${E(frd(c.date))}</td><td>${E(c.type||'—')}</td><td>${E(c.predic||'—')}</td><td>${+c.h||0}</td><td>${+c.f||0}</td><td>${+c.e||0}</td><td>${+c.v||0}</td><td><b>${tot(c)}</b></td><td>${Object.keys(o).map(k=>fmt2(o[k])+' '+k).join(' · ')||'—'}</td><td>${E(c.ambiance||'—')}</td><td style="white-space:nowrap"><button type=button onclick="v46CulteView('${E(c.id)}')">👁</button>${can2('gcultes','edit')?` <button type=button onclick="v46CulteForm('${E(c.id)}')">✎</button>`:''}${can2('gcultes','delete')?` <button type=button onclick="v46CulteDel('${E(c.id)}')">🗑</button>`:''}</td></tr>`}).join('')||`<tr><td colspan=12 class=mut>Aucun culte enregistré.</td></tr>`}</table></div></div>`};

/* ----- analyse comparative ----- */
function metricsOf(c){const o=offrOf(c),d=dimOf(c);return {tot:tot(c),h:+c.h||0,f:+c.f||0,e:+c.e||0,v:+c.v||0,offr:o,dimes:d,decis:+c.decis||0,retard:c.retard===''||c.retard==null?null:+c.retard,amb:AMB[c.ambiance]||null,dur:dur(c)}}
const MET=[['tot','Fréquentation totale',1],['h','Hommes',1],['f','Femmes',1],['e','Enfants',1],['v','Visiteurs',1],['offr','Offrandes',1],['dimes','Dîmes',1],['decis','Décisions / appels',1],['retard','Retard au démarrage (min)',-1],['amb','Appréciation du déroulement',1]];
const sumObj=(o,dev)=>dev?(+o[dev]||0):Object.values(o||{}).reduce((a,x)=>a+(+x||0),0);
function cmp(cur,ref,k,dir){if(k==='offr'||k==='dimes'){const devs=[...new Set([...Object.keys(cur[k]||{}),...Object.keys(ref[k]||{})])];return devs.map(d=>({dev:d,a:sumObj(cur[k],d),b:sumObj(ref[k],d)})).map(x=>({...x,worse:dir*(x.a-x.b)<0,better:dir*(x.a-x.b)>0}))}
  const a=cur[k],b=ref[k];if(a==null||b==null)return [{a,b,worse:false,better:false,na:true}];return [{a,b,worse:dir*(a-b)<0,better:dir*(a-b)>0}]}
const AMBL=['','Insuffisant','Moyen','Bon','Excellent'];
const showV=(k,v,dev)=>v==null?'—':k==='amb'?(AMBL[Math.round(v)]||v):(k==='offr'||k==='dimes')?fmt2(v)+' '+dev:fmt2(v);
const DIRS={
 tot:{t:'Fréquentation générale',resp:'Anciens, Diacres et Diaconesses, Communication',act:['Contacter personnellement (appel ou visite) les membres absents dans la semaine, avec un message d’encouragement.','Annoncer le programme du prochain culte 48 h à l’avance (Messagerie Gegiss, WhatsApp, annonces).','Soigner l’accueil à l’entrée : une équipe d’accueil en place 20 minutes avant le début.']},
 h:{t:'Participation des hommes',resp:'Anciens, Ministère des hommes',act:['Confier des responsabilités visibles aux hommes (lecture, prière, accueil).','Organiser un contact fraternel avec les frères absents.']},
 f:{t:'Participation des femmes',resp:'Mifem, Dorcas',act:['Mobiliser le réseau Mifem pour encourager les sœurs absentes.','Valoriser la participation des femmes dans le programme (chant spécial, témoignage).']},
 e:{t:'Présence des enfants',resp:'Ministère des enfants, moniteurs de l’École du Sabbat, J.A',act:['Préparer un moment adapté aux enfants (histoire, chant) et le faire savoir aux parents.','Faire appeler les familles dont les enfants étaient absents.']},
 v:{t:'Accueil des visiteurs',resp:'Ministère personnel, Coordinateur missionnaire, équipe d’accueil',act:['Chaque membre invite au moins une personne au prochain culte (cartes d’invitation).','Prévoir une fiche visiteur et un suivi dans la semaine (appel ou visite).']},
 offr:{t:'Offrandes',resp:'Trésorerie, Diacres, G.C.V',act:['Présenter brièvement et positivement l’usage des offrandes (projets réalisés, transparence).','Rappeler les moyens de don disponibles et préparer le moment de l’offrande avec un texte biblique.']},
 dimes:{t:'Fidélité dans les dîmes',resp:'G.C.V, Trésorerie, Pasteur',act:['Programmer une courte méditation sur la fidélité et la gestion chrétienne de la vie.','Assurer la remise de reçus et la confidentialité pour renforcer la confiance.']},
 decis:{t:'Appels et décisions',resp:'Pasteur, Ancien de service, Ministère personnel',act:['Préparer l’appel en prière avec l’équipe pastorale avant le culte.','Prévoir le suivi immédiat des personnes intéressées (nom, contact, visite).']},
 retard:{t:'Ponctualité',resp:'Ancien de service, Diacres, Musique',act:['Réunir les participants au programme 30 minutes avant le début.','Valider l’ordre du culte la veille et tester la sonorisation à l’avance.']},
 amb:{t:'Qualité du déroulement',resp:'Comité de culte, Musique / chorales, Ancien de service',act:['Faire une courte évaluation après le culte (ce qui a bien marché, ce qui est à améliorer).','Prévoir une répétition des chants et des transitions entre les parties du programme.']}};
function analyse(c,basis){const all=cultesMine();const same=all.filter(x=>x.id!==c.id&&x.type===c.type&&x.date<c.date);const prevAny=all.filter(x=>x.id!==c.id&&x.date<c.date);
  const prev=same[0]||prevAny[0]||null;const last4=(same.length?same:prevAny).slice(0,4);
  const cur=metricsOf(c);let ref=null;
  if(prev&&basis!=='moy')ref=metricsOf(prev);
  else if(last4.length){const ms=last4.map(metricsOf);ref={};MET.forEach(([k])=>{if(k==='offr'||k==='dimes'){const o={};ms.forEach(m=>Object.keys(m[k]).forEach(d=>o[d]=(o[d]||0)+m[k][d]/ms.length));ref[k]=o}else{const v=ms.map(m=>m[k]).filter(x=>x!=null);ref[k]=v.length?v.reduce((a,x)=>a+x,0)/v.length:null}})}
  const rows=[],worse=[],better=[];if(ref)MET.forEach(([k,l,dir])=>{cmp(cur,ref,k,dir).forEach(x=>{rows.push({k,l,...x});if(x.worse)worse.push({k,l,...x});if(x.better)better.push({k,l,...x})})});
  return {c,prev,last4,cur,ref,rows,worse,better,basis:basis==='moy'||!prev?'moy':'prev'}}
function directivesHTML(A){if(!A.ref)return '<p class=mut>Aucun culte antérieur pour comparer : enregistrez au moins deux cultes.</p>';
  const next=addDays(A.c.date,7);const refLbl=A.basis==='moy'?'la moyenne des '+A.last4.length+' culte(s) précédent(s)':'le culte du '+frd(A.prev.date);
  let h='';
  if(A.better.length)h+=`<div class=v46ok><b>✅ Points forts à conserver</b><ul>${A.better.map(x=>`<li>${E(x.l)}${x.dev?' ('+E(x.dev)+')':''} : ${showV(x.k,x.a,x.dev)} contre ${showV(x.k,x.b,x.dev)} — bravo à toute l’équipe, continuons ainsi.</li>`).join('')}</ul></div>`;
  if(!A.worse.length)return h+`<div class=v46ok><b>🎉 Culte au moins aussi bon que ${E(refLbl)}.</b> Aucune baisse constatée : maintenez la préparation actuelle et partagez ce qui a bien fonctionné.</div>`;
  const keys=[...new Set(A.worse.map(x=>x.k))];
  h+=`<div class=v46warn><b>📉 Constat</b> — par rapport ${E(String(refLbl).replace(/^le /,'au ').replace(/^la /,'à la '))}, ${keys.length} indicateur(s) sont en retrait. Ce n’est pas un échec : c’est une occasion de mieux préparer le prochain culte.</div>
  <h3>🧭 Directives pour le prochain culte (${E(frd(next))})</h3>`;
  keys.forEach((k,i)=>{const D=DIRS[k];if(!D)return;const xs=A.worse.filter(x=>x.k===k);
    const obj=xs.map(x=>k==='retard'?`démarrer à l’heure (retard ≤ ${showV(k,x.b)} min, contre ${showV(k,x.a)} min)`:`revenir au moins à ${showV(k,Math.ceil(x.b*100)/100,x.dev)} (actuel : ${showV(k,x.a,x.dev)})`).join(' ; ');
    h+=`<div class=v46dir><h4>${i+1}. ${E(D.t)}</h4><p style="margin:2px 0"><b>Objectif :</b> ${E(obj)}.</p><p style="margin:2px 0"><b>Actions proposées :</b></p><ul style="margin:2px 0">${D.act.map(a=>`<li>${E(a)}</li>`).join('')}</ul><p style="margin:2px 0"><b>Responsables :</b> ${E(D.resp)} · <b>Échéance :</b> avant le ${E(frd(next))}</p></div>`});
  h+=`<p class=mut><small>Directives générées automatiquement à partir des données enregistrées. Le Pasteur et le comité restent libres de les adapter.</small></p>`;return h}
function analyseHTML(A){const c=A.c;
  return `<div class=card><h3>📊 ${E(c.type||'Culte')} du ${E(frd(c.date))} — comparaison avec ${A.ref?(A.basis==='moy'?'la moyenne des '+A.last4.length+' culte(s) précédent(s)':'le culte du '+E(frd(A.prev.date))):'—'}</h3>
  ${A.ref?`<div class=tw><table><tr><th>Indicateur</th><th>Culte analysé</th><th>Référence</th><th>Écart</th><th>Tendance</th></tr>${A.rows.map(x=>{const d=x.a!=null&&x.b!=null?x.a-x.b:null;return `<tr><td>${E(x.l)}${x.dev?' ('+E(x.dev)+')':''}</td><td>${showV(x.k,x.a,x.dev)}</td><td>${showV(x.k,x.b,x.dev)}</td><td>${d==null?'—':(d>0?'+':'')+fmt2(d)}${d!=null&&x.b?' ('+(d>0?'+':'')+(d/x.b*100).toFixed(1)+' %)':''}</td><td>${x.na?'<span class=mut>non renseigné</span>':x.worse?'<span class=v46dn>▼ en retrait</span>':x.better?'<span class=v46up>▲ en progrès</span>':'= stable'}</td></tr>`}).join('')}</table></div>`:''}
  </div><div class=card id=v46dirs>${directivesHTML(A)}</div>`}
V.cultesAna=function(){const L=cultesMine();if(!L.length)return `<div class=card><h2>🧭 Analyse comparative des cultes</h2><p class=mut>Aucun culte enregistré. Enregistrez les cultes dans « Gestion du culte » ou « Statistiques secrétariat ».</p>${can2('gcultes','add')?'<button class=pri type=button onclick="go(\'gcultes\')">⛪ Gestion du culte</button>':''}</div>`;
  const id=window.__v46cu&&L.some(c=>c.id===window.__v46cu)?window.__v46cu:L[0].id;const basis=window.__v46basis||'prev';const c=L.find(x=>x.id===id);const A=analyse(c,basis);
  return `<div class=card><h2>🧭 Analyse comparative des cultes</h2><p class=mut>Compare le culte choisi au culte précédent du même type (ou à la moyenne des 4 derniers) : fréquentation, offrandes, dîmes, décisions, ponctualité et déroulement. Si le culte passé était meilleur, Gegiss propose des directives positives et structurées pour le prochain culte.</p>
  <div class=row><label style="margin:0">Culte</label><select onchange="window.__v46cu=this.value;go('cultesAna')">${L.map(x=>`<option value="${E(x.id)}"${x.id===id?' selected':''}>${E(frd(x.date))} — ${E(x.type||'Culte')} (${tot(x)})</option>`).join('')}</select>
  <label style="margin:0">Référence</label><select onchange="window.__v46basis=this.value;go('cultesAna')"><option value=prev${basis==='prev'?' selected':''}>Culte précédent</option><option value=moy${basis==='moy'?' selected':''}>Moyenne des 4 précédents</option></select>
  <button type=button onclick="v46AnaPrint()">🖨️ Imprimer / PDF</button>${(isAdm()||['pasteur','secretaire','ancien','ancien_sup'].includes(role()))?`<button type=button onclick="v46AnaSend()">📨 Transmettre aux responsables</button>`:''}</div></div>`+analyseHTML(A)};
const curAna=()=>{const L=cultesMine();const id=window.__v46cu&&L.some(c=>c.id===window.__v46cu)?window.__v46cu:(L[0]&&L[0].id);const c=L.find(x=>x.id===id);return c?analyse(c,window.__v46basis||'prev'):null};
window.v46AnaPrint=function(){const A=curAna();if(!A)return;printIt('Analyse comparative du culte — '+frd(A.c.date),analyseHTML(A).replace(/<div class=card[^>]*>/g,'<div>'))};
window.v46AnaSend=async function(){const A=curAna();if(!A)return;const ok=typeof ensAsk==='function'?await ensAsk('Envoyer la synthèse et les directives aux responsables (Pasteur, Anciens, Secrétaire, Diacres) par la Messagerie ?'):confirm('Envoyer aux responsables ?');if(!ok)return;
  const R=['pasteur','ancien','ancien_sup','secretaire','diacre','diaconesse'];const L=usersOfEgl(eg()).filter(u=>R.includes(u.role)&&!u.blocked);
  const ks=[...new Set(A.worse.map(x=>x.k))];const txt='🧭 Analyse du culte du '+frd(A.c.date)+' ('+(A.c.type||'Culte')+') : '+(ks.length?ks.length+' point(s) à améliorer — '+ks.map(k=>DIRS[k]&&DIRS[k].t).filter(Boolean).join(', ')+'. Directives détaillées : Analyse → Analyse comparative des cultes.':'aucune baisse constatée, félicitations à toutes les équipes.');
  notify(L,txt);LOG('Analyse de culte transmise ('+L.length+' destinataire(s))');SAVE();alert('✅ Synthèse transmise à '+L.length+' responsable(s).')};
/* carte dans le module Rapport */
safe(()=>{const o=V.rapport;if(typeof o!=='function'||o.__v46)return;const w=function(){let h=o.apply(this,arguments);if(typeof h!=='string')return h;if(!can2('cultesAna'))return h;
  const L=cultesMine();let s='<p class=mut>Aucun culte enregistré.</p>';
  if(L.length){const A=analyse(L[0],'prev');s=`<p>Dernier culte : <b>${E(frd(L[0].date))}</b> (${E(L[0].type||'Culte')}) — ${tot(L[0])} présent(s).${A.ref?` ${A.worse.length?`<span class=v46dn>${[...new Set(A.worse.map(x=>x.k))].length} indicateur(s) en retrait</span> par rapport au culte précédent : des directives sont proposées.`:'<span class=v46up>Aucune baisse par rapport au culte précédent.</span>'}`:''}</p>`}
  return h+`<div class=card><div class=row><h3 style="margin:0">🧭 Analyse comparative des cultes</h3><button class=pri type=button onclick="window.__v46cu=null;go('cultesAna')">Ouvrir l’analyse</button></div>${s}</div>`};w.__v46=1;V.rapport=w},'wrap rapport');

/* =====================================================================
   4. CHORALES — registre, profils, appel, discipline, PV, courrier, inter-chorales, accès par code
   ===================================================================== */
const CH=()=>{db.chorale=db.chorale||{};const c=db.chorale;['choristes','presences','contributions','patrimoine','list','pv','courrier','inter','discipline'].forEach(k=>{if(!Array.isArray(c[k]))c[k]=[]});return c};
const FN={pres:['president_chorale','Président(e)'],tres:['tresorier_chorale','Trésorier(ère)'],sec:['secretaire_chorale','Secrétaire']};
function chorAll(){const map=new Map();const add=(egl,nom)=>{if(!nom)return;const k=nz(egl)+'|'+nz(nom);if(!map.has(k))map.set(k,{egl:egl||'',nom})};
  safe(()=>{CH().list.forEach(c=>add(c.egl,c.nom));(db.users||[]).forEach(u=>{if(u&&CHOR_R.includes(u.role)&&u.dept)add(u.eglise,u.dept)});CH().choristes.forEach(c=>add(c.egl,c.chorale))},'chorAll');return [...map.values()]}
function chorNamesMine(){const s=new Set();(db.users||[]).forEach(u=>{if(u&&CHOR_R.includes(u.role)&&mine({egl:u.eglise})&&u.dept)s.add(u.dept)});CH().choristes.forEach(c=>{if(mine(c)&&c.chorale)s.add(c.chorale)});return [...s].sort()}
function chorCur(){if(CHOR_R.includes(role()))return myDept();const n=chorNamesMine();if(!window.__chorSel||!n.includes(window.__chorSel))window.__chorSel=n[0]||'';return window.__chorSel}
const fnOf=()=>({president_chorale:'pres',tresorier_chorale:'tres',secretaire_chorale:'sec'}[role()]||'');
const chorManage=()=>isAdm()||(!CHOR_R.includes(role())&&can2('chorale','add'));
const TABS=[['choristes','🎤 Choristes'],['profils','👤 Profils & registre'],['presences','📋 Présences'],['appel','🗒️ Feuille d’appel'],['discipline','📏 Discipline'],['incidents','⚖️ Suivi disciplinaire'],['contributions','💳 Contributions'],['finances','💶 Finances'],['caisse','🏦 Caisse chorale'],['patrimoine','📦 Patrimoine'],['pv','📝 Procès-verbaux'],['courrier','✉️ Courrier & invitations'],['inter','🤝 Inter-chorales'],['rapports','🖨️ Rapports'],['codes','🔐 Accès & codes']];
const NEW_TABS=['profils','appel','incidents','pv','courrier','inter','rapports','codes','caisse'];
function tabsFor(){const f=fnOf();
  if(f==='tres')return ['contributions','finances','caisse','patrimoine','rapports','codes'];
  if(f==='sec')return ['choristes','profils','presences','appel','discipline','incidents','patrimoine','pv','courrier','inter','rapports','codes'];
  if(f==='pres')return TABS.map(t=>t[0]);
  return TABS.map(t=>t[0]).filter(t=>t!=='codes'||chorManage())}
function ed46(tab){if(isAdm())return true;const f=fnOf();
  if(f==='sec')return ['profils','appel','incidents','pv','courrier','inter'].includes(tab);
  if(f==='pres')return ['incidents','inter'].includes(tab);
  if(f==='tres')return false;
  return can2('chorale','add')}
const chorUsers=(nom,egl)=>(db.users||[]).filter(u=>u&&CHOR_R.includes(u.role)&&nz(u.dept)===nz(nom)&&(!egl||nz(u.eglise)===nz(egl))&&!u.blocked);
const funcAcc=(cid,fn)=>(db.users||[]).find(u=>u&&u.v46chor&&u.v46chor.cid===cid&&u.v46chor.fn===fn);
safe(()=>{const o=V.chorale;if(typeof o!=='function'||o.__v46)return;const w=function(){
  const allowed=tabsFor();let t=window.__chorTab||'choristes';if(!allowed.includes(t)){t=allowed[0];window.__chorTab=t}
  const mineTab=NEW_TABS.includes(t);let h;
  if(mineTab){const keep=window.__chorTab;window.__chorTab=allowed.find(x=>!NEW_TABS.includes(x))||'choristes';try{h=o.apply(this,arguments)}finally{window.__chorTab=keep}}else h=o.apply(this,arguments);
  if(typeof h!=='string')return h;
  const rx=/<div class=row style="gap:6px;flex-wrap:wrap">[\s\S]*?<\/div><\/div>/;const m=h.match(rx);
  const n=chorCur();
  const bar=`<div class=row style="gap:6px;flex-wrap:wrap">${TABS.filter(x=>allowed.includes(x[0])).map(([k,l])=>`<button type=button class="${k===t?'pri':''}" onclick="chorTab('${k}')">${l}</button>`).join('')}</div></div>`;
  let sel='';if(!isAdm()&&!CHOR_R.includes(role())){const L=chorNamesMine();if(L.length>1)sel=`<div style="margin:8px 0"><label>Chorale</label><select onchange="window.__chorSel=this.value;go('chorale')">${L.map(x=>`<option${x===n?' selected':''}>${E(x)}</option>`).join('')}</select></div>`}
  const fl=fnOf();const who=fl?`<p class=mut style="margin:4px 0"><small>Connecté(e) : <b>${E(FN[fl][1])}</b>${ME().titulaire?' — '+E(ME().titulaire):''} · vue ${fl==='pres'?'globale (toutes les données de la chorale)':fl==='tres'?'financière (entrées, sorties, cotisations)':'secrétariat (présences, PV, courrier, invitations)'}</small></p>`:'';
  if(!m){if(!n&&isAdm())return h+chorCodesHTML('');return h}
  const head=h.slice(0,m.index)+sel+who+bar;
  if(!n)return head+(chorManage()?chorCodesHTML(''):'');
  if(!mineTab)return head+h.slice(m.index+m[0].length);
  return head+safe(()=>chorTabHTML(t,n),'tab '+t)||head};
  w.__v46=1;V.chorale=w},'wrap V.chorale');
function chorTabHTML(t,n){switch(t){case 'profils':return chorProfils(n);case 'appel':return chorAppel(n);case 'incidents':return chorIncidents(n);case 'pv':return chorPV(n);case 'courrier':return chorCourrier(n);case 'inter':return chorInter(n);case 'rapports':return chorRapports(n);case 'codes':return chorCodesHTML(n);case 'caisse':return window.v57Caisse?window.v57Caisse(n):''}return ''}
const chOf=n=>CH().choristes.filter(c=>mine(c)&&nz(c.chorale)===nz(n));
const prOf=n=>CH().presences.filter(p=>mine(p)&&nz(p.chorale)===nz(n));
const coOf=n=>CH().contributions.filter(x=>mine(x)&&nz(x.chorale)===nz(n));
/* --- profils & registre --- */
function chorProfils(n){const L=chOf(n).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));const P=prOf(n),C=coOf(n),D=CH().discipline.filter(x=>mine(x)&&nz(x.chorale)===nz(n));const e=ed46('profils');
  const mem=(typeof own==='function'?own(db.membres||[]):(db.membres||[]).filter(mine)).filter(m=>!['Radié','Transféré'].includes(m.statut)&&!L.some(c=>c.mid===m.id||nz(c.nom)===nz(m.nom)));
  return `<div class=card><h3>👤 Registre des choristes — ${E(n)} (${L.length})</h3><p class=mut>Chaque choriste est relié à tout le circuit de sa chorale : cotisations et contributions, présences aux répétitions et prestations, discipline et profil détaillé.</p>
  ${e?`<div class=card style="background:#f7f9fb"><b>＋ Inscrire un membre de l’église dans la chorale</b><div class=v46grid2><div><label>Membre</label><select id=v46pm><option value="">— Choisir —</option>${mem.map(m=>`<option value="${E(m.id)}">${E(m.nom)}</option>`).join('')}</select></div><div><label>Voix</label><select id=v46pv>${['Soprano','Alto','Ténor','Basse'].map(v=>`<option>${v}</option>`).join('')}</select></div><div><label>Fonction</label><select id=v46pf>${['Choriste','Chef de pupitre','Chef de chorale','Pianiste/Musicien','Soliste'].map(v=>`<option>${v}</option>`).join('')}</select></div><div><label>Date d’entrée</label><input id=v46pd type=date value="${T0()}"></div></div><button class=pri type=button onclick="v46ChorInscr()">＋ Inscrire</button></div>`:''}
  <div class=tw><table><tr><th>Nom</th><th>Voix</th><th>Fonction</th><th>Statut</th><th>Téléphone</th><th>Assiduité</th><th>Cotisations</th><th>Discipline</th><th></th></tr>${L.map(c=>{const p=P.filter(x=>x.choristeId===c.id);const pr=p.filter(x=>x.present).length;const co=C.filter(x=>x.choristeId===c.id);const by={};co.forEach(x=>by[x.dev]=(by[x.dev]||0)+(+x.montant||0));const dn=D.filter(x=>x.choristeId===c.id&&x.type!=='Félicitations').length;const tel=c.tel||(((db.membres||[]).find(m=>m.id===c.mid)||{}).tel)||'';
    return `<tr><td><b>${E(c.nom)}</b></td><td>${E(c.voix||'—')}</td><td>${E(c.fonction||'Choriste')}</td><td>${E(c.statut||'Actif')}</td><td data-v46=1>${telNorm(tel)?E(telNorm(tel))+callBtn(tel,c.nom,''):'—'}</td><td>${p.length?Math.round(pr/p.length*100)+' %':'—'}</td><td>${Object.keys(by).map(d=>fmt2(by[d])+' '+d).join(' · ')||'—'}</td><td>${dn?`<span class=v46dn>${dn}</span>`:'0'}</td><td><button type=button onclick="v46ChorProfil('${E(c.id)}')">👁 Profil</button></td></tr>`}).join('')||'<tr><td colspan=9 class=mut>Aucun choriste.</td></tr>'}</table></div></div>`}
window.v46ChorInscr=function(){const n=chorCur();if(!n||!ed46('profils'))return;const m=(db.membres||[]).find(x=>x.id===(G('v46pm')||{}).value);if(!m)return alert('Choisissez un membre.');
  if(chOf(n).some(c=>c.mid===m.id||nz(c.nom)===nz(m.nom)))return alert('Ce membre est déjà inscrit dans cette chorale.');
  CH().choristes.push({id:NID('ch'),egl:eg(),chorale:n,nom:m.nom,mid:m.id,voix:G('v46pv').value,fonction:G('v46pf').value,tel:m.tel||'',statut:'Actif',dateEntree:G('v46pd').value||T0(),ts:Date.now()});
  LOG('Choriste inscrit(e) à « '+n+' » : '+m.nom);SAVE();go('chorale')};
window.v46ChorProfil=function(id){const c=CH().choristes.find(x=>x.id===id);if(!c||!mine(c))return;const n=c.chorale;
  if(CHOR_R.includes(role())&&nz(n)!==nz(myDept()))return;
  const m=(db.membres||[]).find(x=>x.id===c.mid)||(db.membres||[]).find(x=>nz(x.nom)===nz(c.nom));
  const P=prOf(n).filter(x=>x.choristeId===c.id).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const rep=P.filter(x=>/r[ée]p[ée]t/i.test(x.type||'')),pre=P.filter(x=>!/r[ée]p[ée]t/i.test(x.type||''));
  const rate=L=>L.length?Math.round(L.filter(x=>x.present).length/L.length*100)+' %':'—';
  const C=coOf(n).filter(x=>x.choristeId===c.id).sort((a,b)=>(b.ts||0)-(a.ts||0));const by={};C.forEach(x=>by[x.dev]=(by[x.dev]||0)+(+x.montant||0));
  const D=CH().discipline.filter(x=>x.choristeId===c.id).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const showFin=fnOf()!=='sec',e=ed46('profils')||isAdm();const tel=c.tel||(m&&m.tel)||'';
  window.__v46prof=id;
  modal('v46prof',`<div class=row><h3 style="margin:0">👤 ${E(c.nom)}</h3><span><button type=button onclick="v46ProfPrint()">🖨️</button> <button type=button onclick="v46Close('v46prof')">✕</button></span></div>
  <div id=v46profBody><p><span class=v46tag>${E(n)}</span><span class=v46tag>${E(c.voix||'—')}</span><span class=v46tag>${E(c.fonction||'Choriste')}</span><span class=v46tag>${E(c.statut||'Actif')}</span></p>
  <div class=v46grid2><div><b>Téléphone :</b> ${telNorm(tel)?E(telNorm(tel))+callBtn(tel,c.nom,m&&userOfMember(m)?'u:'+userOfMember(m).id:''):'—'}</div><div><b>Membre de l’église :</b> ${m?E(m.nom)+' ('+E(m.statut||'—')+')':'non relié'}</div><div><b>Date d’entrée :</b> ${E(frd(c.dateEntree||''))}</div><div><b>Adresse :</b> ${E(c.adr||(m&&m.adr)||'—')}</div></div>
  ${c.notes?`<p style="white-space:pre-wrap"><b>Notes :</b> ${E(c.notes)}</p>`:''}
  <h4>📋 Présences</h4><div class=v46kpi><div>Répétitions<b>${rate(rep)}</b><small>${rep.length} séance(s)</small></div><div>Prestations / cultes / concerts<b>${rate(pre)}</b><small>${pre.length} séance(s)</small></div><div>Retards<b>${P.filter(x=>x.present&&x.retard).length}</b></div><div>Absences<b>${P.filter(x=>!x.present).length}</b></div></div>
  ${showFin?`<h4>💳 Cotisations & contributions</h4><p>${Object.keys(by).map(d=>'<b>'+fmt2(by[d])+' '+E(d)+'</b>').join(' · ')||'Aucune contribution.'}</p>${C.length?`<div class=tw><table><tr><th>Date</th><th>Catégorie</th><th>Montant</th></tr>${C.slice(0,20).map(x=>`<tr><td>${E(frd(x.date))}</td><td>${E(x.cat)}</td><td>${fmt2(x.montant)} ${E(x.dev)}</td></tr>`).join('')}</table></div>`:''}`:''}
  <h4>⚖️ Suivi disciplinaire</h4>${D.length?`<div class=tw><table><tr><th>Date</th><th>Type</th><th>Motif</th><th>Mesure</th></tr>${D.map(x=>`<tr><td>${E(frd(x.date))}</td><td>${E(x.type)}</td><td>${E(x.motif||'')}</td><td>${E(x.mesure||'')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun incident enregistré.</p>'}</div>
  ${e?`<h4>✎ Compléter le profil</h4><div class=v46grid2><div><label>Téléphone</label><input id=v46ct value="${E(c.tel||'')}" inputmode=tel></div><div><label>Date d’entrée</label><input id=v46cd type=date value="${E(c.dateEntree||'')}"></div><div><label>Adresse</label><input id=v46ca value="${E(c.adr||'')}"></div><div><label>Membre relié</label><select id=v46cm><option value="">— aucun —</option>${(typeof own==='function'?own(db.membres||[]):[]).map(x=>`<option value="${E(x.id)}"${m&&x.id===m.id?' selected':''}>${E(x.nom)}</option>`).join('')}</select></div></div><label>Notes</label><textarea id=v46cn rows=2>${E(c.notes||'')}</textarea><button class=pri type=button onclick="v46ProfSave('${E(c.id)}')">💾 Enregistrer le profil</button>`:''}`,760)};
window.v46ProfSave=function(id){const c=CH().choristes.find(x=>x.id===id);if(!c||!(ed46('profils')||isAdm()))return;const t=(G('v46ct').value||'').trim();if(t&&!telNorm(t))return alert('Numéro de téléphone invalide.');
  c.tel=t;c.dateEntree=G('v46cd').value||'';c.adr=(G('v46ca').value||'').trim();c.mid=G('v46cm').value||'';c.notes=(G('v46cn').value||'').trim();LOG('Profil choriste mis à jour : '+c.nom);SAVE();v46Close('v46prof');go('chorale')};
window.v46ProfPrint=function(){const c=CH().choristes.find(x=>x.id===window.__v46prof);const b=G('v46profBody');if(!c||!b)return;printIt('Profil du choriste — '+c.nom,b.innerHTML.replace(/<button[\s\S]*?<\/button>/g,''))};
/* --- feuille d'appel --- */
function chorAppel(n){const L=chOf(n).filter(c=>(c.statut||'Actif')==='Actif').sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));const e=ed46('appel');
  return `<div class=card><h3>🗒️ Feuille d’appel — répétitions et prestations</h3><p class=mut>Pointez tous les choristes en une fois. Les présences alimentent automatiquement la discipline, le profil de chaque choriste et les rapports.</p>
  ${e?`<div class=v46grid2><div><label>Date</label><input id=v46ad type=date value="${T0()}"></div><div><label>Type de séance</label><select id=v46at>${['Répétition','Prestation','Concert','Culte','Évangélisation'].map(x=>`<option>${x}</option>`).join('')}</select></div><div><label>Lieu / observation</label><input id=v46al></div></div>
  <div class=tw><table><tr><th>Choriste</th><th>Voix</th><th>Présent</th><th>Retard</th><th>Absent</th></tr>${L.map(c=>`<tr><td>${E(c.nom)}</td><td>${E(c.voix||'—')}</td><td><input type=radio name="v46a_${E(c.id)}" value=p checked></td><td><input type=radio name="v46a_${E(c.id)}" value=r></td><td><input type=radio name="v46a_${E(c.id)}" value=a></td></tr>`).join('')||'<tr><td colspan=5 class=mut>Aucun choriste actif.</td></tr>'}</table></div>
  ${L.length?'<button class=pri type=button onclick="v46AppelSave()">💾 Enregistrer la feuille d’appel</button>':''}`:'<p class=mut>Consultation uniquement.</p>'}</div>`}
window.v46AppelSave=function(){const n=chorCur();if(!n||!ed46('appel'))return;const date=G('v46ad').value||T0(),type=G('v46at').value,lieu=(G('v46al').value||'').trim();
  const L=chOf(n).filter(c=>(c.statut||'Actif')==='Actif');if(prOf(n).some(p=>p.date===date&&p.type===type)&&!confirm('Une séance « '+type+' » existe déjà le '+frd(date)+'. Ajouter quand même ?'))return;
  L.forEach(c=>{const r=(document.querySelector(`input[name="v46a_${c.id}"]:checked`)||{}).value||'p';CH().presences.push({id:NID('pr'),egl:eg(),chorale:n,date,type,lieu,choristeId:c.id,present:r!=='a',retard:r==='r',par:(ME()||{}).nom||'',ts:Date.now()})});
  LOG('Feuille d’appel « '+n+' » : '+type+' du '+date+' ('+L.length+' choriste(s))');SAVE();window.__chorTab='presences';go('chorale')};
/* --- suivi disciplinaire --- */
function chorIncidents(n){const L=CH().discipline.filter(x=>mine(x)&&nz(x.chorale)===nz(n)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const cs=chOf(n);const e=ed46('incidents');
  return `<div class=card><h3>⚖️ Suivi disciplinaire</h3><p class=mut>Avertissements, blâmes, suspensions et félicitations — en complément des statistiques d’assiduité (onglet Discipline).</p>
  ${e?`<div class=v46grid2><div><label>Choriste</label><select id=v46ic>${cs.map(c=>`<option value="${E(c.id)}">${E(c.nom)}</option>`).join('')}</select></div><div><label>Type</label><select id=v46it>${['Avertissement verbal','Avertissement écrit','Blâme','Suspension','Félicitations'].map(x=>`<option>${x}</option>`).join('')}</select></div><div><label>Date</label><input id=v46id type=date value="${T0()}"></div><div><label>Mesure / durée</label><input id=v46im placeholder="Ex. suspension 2 semaines"></div></div><label>Motif</label><input id=v46io maxlength=200><button class=pri type=button onclick="v46IncSave()">＋ Enregistrer</button>`:''}
  <div class=tw style="margin-top:8px"><table><tr><th>Date</th><th>Choriste</th><th>Type</th><th>Motif</th><th>Mesure</th><th>Par</th>${e?'<th></th>':''}</tr>${L.map(x=>{const c=cs.find(y=>y.id===x.choristeId);return `<tr><td>${E(frd(x.date))}</td><td>${E(c?c.nom:'—')}</td><td>${E(x.type)}</td><td>${E(x.motif||'')}</td><td>${E(x.mesure||'')}</td><td>${E(x.par||'')}</td>${e?`<td><button type=button onclick="v46IncDel('${E(x.id)}')">🗑</button></td>`:''}</tr>`}).join('')||'<tr><td colspan=7 class=mut>Aucun enregistrement.</td></tr>'}</table></div></div>`}
window.v46IncSave=function(){const n=chorCur();if(!n||!ed46('incidents'))return;const cid=G('v46ic').value;if(!cid)return alert('Choisissez un choriste.');const motif=(G('v46io').value||'').trim();if(motif.length<3)return alert('Indiquez le motif.');
  CH().discipline.push({id:NID('di'),egl:eg(),chorale:n,choristeId:cid,type:G('v46it').value,date:G('v46id').value||T0(),mesure:(G('v46im').value||'').trim(),motif,par:(ME()||{}).nom||'',ts:Date.now()});LOG('Discipline chorale « '+n+' » : '+G('v46it').value);SAVE();go('chorale')};
window.v46IncDel=function(id){if(!ed46('incidents'))return;if(!confirm('Supprimer cet enregistrement ?'))return;const L=CH().discipline;const i=L.findIndex(x=>x.id===id);if(i>=0)L.splice(i,1);SAVE();go('chorale')};
/* --- procès-verbaux --- */
function chorPV(n){const L=CH().pv.filter(x=>mine(x)&&nz(x.chorale)===nz(n)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const e=ed46('pv');const val=isAdm()||fnOf()==='pres';
  return `<div class=card><h3>📝 Procès-verbaux des réunions</h3><p class=mut>Rédaction par le Secrétaire, validation par le Président, impression ou export PDF.</p>
  ${e?`<button class=pri type=button onclick="v46PVForm()">＋ Rédiger un PV</button>`:''}
  <div class=tw style="margin-top:8px"><table><tr><th>Date</th><th>Réunion</th><th>Rédigé par</th><th>Statut</th><th></th></tr>${L.map(x=>`<tr><td>${E(frd(x.date))}</td><td>${E(x.type)}${x.lieu?' — '+E(x.lieu):''}</td><td>${E(x.par||'')}</td><td>${x.st==='Validé'?'<span class=v46up>✅ Validé</span>'+(x.valPar?' ('+E(x.valPar)+')':''):'Brouillon'}</td><td style="white-space:nowrap"><button type=button onclick="v46PVPrint('${E(x.id)}')">🖨️</button>${e&&x.st!=='Validé'?` <button type=button onclick="v46PVForm('${E(x.id)}')">✎</button>`:''}${val&&x.st!=='Validé'?` <button type=button class=pri onclick="v46PVVal('${E(x.id)}')">✅ Valider</button>`:''}${e&&x.st!=='Validé'?` <button type=button onclick="v46PVDel('${E(x.id)}')">🗑</button>`:''}</td></tr>`).join('')||'<tr><td colspan=5 class=mut>Aucun procès-verbal.</td></tr>'}</table></div></div>`}
window.v46PVForm=function(id){if(!ed46('pv'))return;const n=chorCur();const x=id?CH().pv.find(y=>y.id===id):{date:T0(),type:'Réunion de comité'};if(!x)return;
  modal('v46pvf',`<h3>📝 ${id?'Modifier':'Rédiger'} un procès-verbal — ${E(n)}</h3><div class=v46grid2><div><label>Date</label><input id=v46pd2 type=date value="${E(x.date||'')}"></div><div><label>Type de réunion</label><select id=v46pt>${['Réunion de comité','Assemblée générale','Réunion de répétition','Réunion extraordinaire','Autre'].map(t=>`<option${t===x.type?' selected':''}>${t}</option>`).join('')}</select></div><div><label>Lieu</label><input id=v46pl value="${E(x.lieu||'')}"></div><div><label>Présidée par</label><input id=v46pp value="${E(x.preside||'')}"></div></div>
  <label>Présents</label><textarea id=v46ppr rows=2>${E(x.presents||chOf(n).filter(c=>(c.statut||'Actif')==='Actif').map(c=>c.nom).join(', '))}</textarea><label>Ordre du jour</label><textarea id=v46po rows=3>${E(x.ordre||'')}</textarea><label>Délibérations</label><textarea id=v46pdl rows=4>${E(x.delib||'')}</textarea><label>Décisions et résolutions</label><textarea id=v46pdc rows=3>${E(x.decis||'')}</textarea>
  <div class=row><button class=pri type=button onclick="v46PVSave('${E(id||'')}')">💾 Enregistrer</button><button type=button onclick="v46Close('v46pvf')">Annuler</button></div>`,760)};
window.v46PVSave=function(id){if(!ed46('pv'))return;const n=chorCur();const o={date:G('v46pd2').value||T0(),type:G('v46pt').value,lieu:(G('v46pl').value||'').trim(),preside:(G('v46pp').value||'').trim(),presents:(G('v46ppr').value||'').trim(),ordre:(G('v46po').value||'').trim(),delib:(G('v46pdl').value||'').trim(),decis:(G('v46pdc').value||'').trim()};
  if(!o.ordre)return alert('Indiquez l’ordre du jour.');
  if(id){const x=CH().pv.find(y=>y.id===id);if(!x||x.st==='Validé')return;Object.assign(x,o)}else CH().pv.push(Object.assign({id:NID('pv'),egl:eg(),chorale:n,st:'Brouillon',par:(ME()||{}).titulaire||(ME()||{}).nom||'',ts:Date.now()},o));
  LOG('PV chorale « '+n+' » enregistré');SAVE();v46Close('v46pvf');go('chorale')};
window.v46PVVal=function(id){if(!(isAdm()||fnOf()==='pres'))return;const x=CH().pv.find(y=>y.id===id);if(!x)return;x.st='Validé';x.valPar=(ME()||{}).titulaire||(ME()||{}).nom||'';x.valTs=Date.now();LOG('PV chorale validé par le Président');SAVE();go('chorale')};
window.v46PVDel=function(id){if(!ed46('pv'))return;if(!confirm('Supprimer ce brouillon de PV ?'))return;const L=CH().pv;const i=L.findIndex(y=>y.id===id&&y.st!=='Validé');if(i>=0)L.splice(i,1);SAVE();go('chorale')};
window.v46PVPrint=function(id){const x=CH().pv.find(y=>y.id===id);if(!x)return;printIt('Procès-verbal — '+x.chorale,`<p><b>${E(x.type)}</b> du <b>${E(frd(x.date))}</b>${x.lieu?' — '+E(x.lieu):''}${x.preside?' · Présidée par '+E(x.preside):''}</p><h4>Présents</h4><p>${E(x.presents||'—')}</p><h4>Ordre du jour</h4><p style="white-space:pre-wrap">${E(x.ordre)}</p><h4>Délibérations</h4><p style="white-space:pre-wrap">${E(x.delib||'—')}</p><h4>Décisions et résolutions</h4><p style="white-space:pre-wrap">${E(x.decis||'—')}</p><p>Statut : <b>${E(x.st)}</b>${x.valPar?' — validé par '+E(x.valPar):''}</p><div style="margin-top:40px;display:flex;justify-content:space-between;text-align:center"><div style="width:45%"><b>Le Secrétaire</b><br><br>${E(x.par||'')}<br>__________________</div><div style="width:45%"><b>Le Président</b><br><br>${E(x.valPar||'')}<br>__________________</div></div>`)};
/* --- courrier --- */
function chorCourrier(n){const L=CH().courrier.filter(x=>mine(x)&&nz(x.chorale)===nz(n)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const e=ed46('courrier');
  return `<div class=card><h3>✉️ Courrier & invitations (entrées / sorties)</h3><p class=mut>Registre du courrier reçu et envoyé par la chorale. Les invitations entre chorales sont aussi enregistrées automatiquement ici.</p>
  ${e?`<div class=v46grid2><div><label>Sens</label><select id=v46qs><option>Entrant</option><option>Sortant</option></select></div><div><label>Date</label><input id=v46qd type=date value="${T0()}"></div><div><label>Expéditeur / destinataire</label><input id=v46qc></div><div><label>Nature</label><select id=v46qn>${['Invitation','Lettre','Convocation','Remerciement','Autre'].map(x=>`<option>${x}</option>`).join('')}</select></div></div><label>Objet</label><input id=v46qo maxlength=160><button class=pri type=button onclick="v46CourSave()">＋ Enregistrer</button>`:''}
  <div class=tw style="margin-top:8px"><table><tr><th>N°</th><th>Date</th><th>Sens</th><th>Nature</th><th>Correspondant</th><th>Objet</th><th>Statut</th>${e?'<th></th>':''}</tr>${L.map(x=>`<tr><td>${E(x.ref||'')}</td><td>${E(frd(x.date))}</td><td>${x.sens==='Entrant'?'📥 Entrant':'📤 Sortant'}</td><td>${E(x.nat||'')}</td><td>${E(x.corresp||'')}</td><td>${E(x.objet||'')}</td><td>${E(x.st||'')}</td>${e?`<td>${x.st!=='Traité'?`<button type=button onclick="v46CourSt('${E(x.id)}')">✔ Traité</button>`:''}</td>`:''}</tr>`).join('')||'<tr><td colspan=8 class=mut>Aucun courrier.</td></tr>'}</table></div>
  <button type=button onclick="v46CourPrint()">🖨️ Imprimer le registre</button></div>`}
function courRef(n){const y=new Date().getFullYear();const k=CH().courrier.filter(x=>nz(x.chorale)===nz(n)&&String(x.ref||'').indexOf('-'+y+'-')>0).length+1;return 'CH-'+y+'-'+String(k).padStart(3,'0')}
function courAdd(n,egl,o){CH().courrier.push(Object.assign({id:NID('cr'),egl,chorale:n,ref:courRef(n),ts:Date.now(),st:o.sens==='Entrant'?'Reçu':'Envoyé'},o))}
window.v46CourSave=function(){const n=chorCur();if(!n||!ed46('courrier'))return;const o={sens:G('v46qs').value,date:G('v46qd').value||T0(),corresp:(G('v46qc').value||'').trim(),nat:G('v46qn').value,objet:(G('v46qo').value||'').trim()};if(!o.objet||!o.corresp)return alert('Indiquez le correspondant et l’objet.');courAdd(n,eg(),o);LOG('Courrier chorale « '+n+' » enregistré');SAVE();go('chorale')};
window.v46CourSt=function(id){if(!ed46('courrier'))return;const x=CH().courrier.find(y=>y.id===id);if(x){x.st='Traité';SAVE();go('chorale')}};
window.v46CourPrint=function(){const n=chorCur();const L=CH().courrier.filter(x=>mine(x)&&nz(x.chorale)===nz(n));printIt('Registre du courrier — '+n,`<table><tr><th>N°</th><th>Date</th><th>Sens</th><th>Nature</th><th>Correspondant</th><th>Objet</th><th>Statut</th></tr>${L.map(x=>`<tr><td>${E(x.ref)}</td><td>${E(frd(x.date))}</td><td>${E(x.sens)}</td><td>${E(x.nat||'')}</td><td>${E(x.corresp)}</td><td>${E(x.objet)}</td><td>${E(x.st)}</td></tr>`).join('')}</table>`)};
/* --- inter-chorales (fédération) --- */
const fedOf=e=>{try{return (window.fedOfChurch&&window.fedOfChurch(e))||''}catch(x){return ''}};
function chorInter(n){const me0=eg();const myFed=fedOf(me0);const dir=chorAll().filter(c=>!(nz(c.egl)===nz(me0)&&nz(c.nom)===nz(n))).filter(c=>!myFed||!fedOf(c.egl)||fedOf(c.egl)===myFed);
  const I=CH().inter;const inb=I.filter(x=>nz(x.toEgl)===nz(me0)&&nz(x.to)===nz(n)).sort((a,b)=>(b.ts||0)-(a.ts||0));const out=I.filter(x=>nz(x.fromEgl)===nz(me0)&&nz(x.from)===nz(n)).sort((a,b)=>(b.ts||0)-(a.ts||0));const e=ed46('inter');
  const row=(x,inb)=>`<tr><td>${E(frd(x.date))}</td><td>${inb?E(x.from)+' <small class=mut>('+E(x.fromEgl)+')</small>':E(x.to)+' <small class=mut>('+E(x.toEgl)+')</small>'}</td><td>${E(x.type)}</td><td><b>${E(x.objet)}</b>${x.evDate?'<br><small>📅 '+E(frd(x.evDate))+(x.lieu?' — '+E(x.lieu):'')+'</small>':''}${x.msg?'<br><small style="white-space:pre-wrap">'+E(x.msg)+'</small>':''}${x.rep?'<br><small>↩️ '+E(x.rep)+'</small>':''}</td><td>${x.st==='Acceptée'?'<span class=v46up>Acceptée</span>':x.st==='Déclinée'?'<span class=v46dn>Déclinée</span>':E(x.st)}</td><td>${inb&&e&&x.type==='Invitation'&&x.st==='Envoyée'?`<button type=button class=pri onclick="v46InterRep('${E(x.id)}','Acceptée')">✅ Accepter</button> <button type=button onclick="v46InterRep('${E(x.id)}','Déclinée')">Décliner</button>`:''}</td></tr>`;
  return `<div class=card><h3>🤝 Réseau inter-chorales${myFed?' — Fédération '+E(myFed):''}</h3><p class=mut>Envoi et réception officiels d’invitations et d’échanges entre chorales des églises de la fédération. Chaque envoi est enregistré dans le courrier des deux chorales, et le Pasteur de l’église est informé.</p>
  ${e?`<div class=card style="background:#f7f9fb"><b>📤 Nouvel envoi</b><div class=v46grid2><div><label>Chorale destinataire</label><select id=v46xt>${dir.map((c,i)=>`<option value="${i}">${E(c.nom)} — ${E(c.egl||'—')}</option>`).join('')||'<option value="">Aucune autre chorale enregistrée</option>'}</select></div><div><label>Type</label><select id=v46xy><option>Invitation</option><option>Échange</option><option>Remerciement</option></select></div><div><label>Date de l’événement</label><input id=v46xd type=date></div><div><label>Lieu</label><input id=v46xl></div></div><label>Objet</label><input id=v46xo maxlength=160 placeholder="Ex. Invitation au concert de louange"><label>Message</label><textarea id=v46xm rows=3></textarea><button class=pri type=button onclick="v46InterSend()">📨 Envoyer</button></div>`:''}
  <h4>📥 Reçus (${inb.length})</h4><div class=tw><table><tr><th>Date</th><th>De</th><th>Type</th><th>Objet</th><th>Statut</th><th></th></tr>${inb.map(x=>row(x,1)).join('')||'<tr><td colspan=6 class=mut>Aucun.</td></tr>'}</table></div>
  <h4>📤 Envoyés (${out.length})</h4><div class=tw><table><tr><th>Date</th><th>À</th><th>Type</th><th>Objet</th><th>Statut</th><th></th></tr>${out.map(x=>row(x,0)).join('')||'<tr><td colspan=6 class=mut>Aucun.</td></tr>'}</table></div></div>`;
  }
window.__v46dir=()=>{const n=chorCur(),me0=eg(),myFed=fedOf(me0);return chorAll().filter(c=>!(nz(c.egl)===nz(me0)&&nz(c.nom)===nz(n))).filter(c=>!myFed||!fedOf(c.egl)||fedOf(c.egl)===myFed)};
window.v46InterSend=function(){const n=chorCur();if(!n||!ed46('inter'))return;const d=window.__v46dir()[+((G('v46xt')||{}).value)];if(!d)return alert('Choisissez la chorale destinataire.');
  const o={type:G('v46xy').value,evDate:G('v46xd').value||'',lieu:(G('v46xl').value||'').trim(),objet:(G('v46xo').value||'').trim(),msg:(G('v46xm').value||'').trim()};if(o.objet.length<3)return alert('Indiquez l’objet.');
  const x=Object.assign({id:NID('ix'),date:T0(),ts:Date.now(),fromEgl:eg(),from:n,toEgl:d.egl,to:d.nom,st:o.type==='Invitation'?'Envoyée':'Transmis',par:(ME()||{}).titulaire||(ME()||{}).nom||''},o);CH().inter.push(x);
  courAdd(n,eg(),{sens:'Sortant',date:T0(),corresp:d.nom+' ('+d.egl+')',nat:o.type,objet:o.objet});courAdd(d.nom,d.egl,{sens:'Entrant',date:T0(),corresp:n+' ('+eg()+')',nat:o.type,objet:o.objet});
  notify(chorUsers(d.nom,d.egl).filter(u=>['president_chorale','secretaire_chorale'].includes(u.role)),'🤝 '+o.type+' de la chorale « '+n+' » ('+eg()+') : '+o.objet+(o.evDate?' — '+frd(o.evDate):'')+'. Voir Chorale → Inter-chorales.',d.egl);
  notify(usersOfEgl(eg()).filter(u=>u.role==='pasteur'),'ℹ️ La chorale « '+n+' » a envoyé une '+o.type.toLowerCase()+' à « '+d.nom+' » ('+d.egl+') : '+o.objet);
  LOG('Inter-chorales : '+o.type+' « '+n+' » → « '+d.nom+' »');SAVE();alert('✅ Envoyé à « '+d.nom+' ».');go('chorale')};
window.v46InterRep=function(id,st){const x=CH().inter.find(y=>y.id===id);const n=chorCur();if(!x||!ed46('inter')||nz(x.to)!==nz(n))return;const rep=prompt(st==='Acceptée'?'Message de confirmation (facultatif) :':'Motif (facultatif) :','')||'';
  x.st=st;x.rep=rep;x.repTs=Date.now();courAdd(x.from,x.fromEgl,{sens:'Entrant',date:T0(),corresp:x.to+' ('+x.toEgl+')',nat:'Réponse',objet:'Réponse — '+x.objet+' : '+st});
  notify(chorUsers(x.from,x.fromEgl).filter(u=>['president_chorale','secretaire_chorale'].includes(u.role)),'↩️ « '+x.to+' » a '+(st==='Acceptée'?'accepté':'décliné')+' votre invitation : '+x.objet+(rep?' — '+rep:''),x.fromEgl);
  LOG('Inter-chorales : invitation '+st.toLowerCase());SAVE();go('chorale')};
/* --- rapports par fonction --- */
function chorRapports(n){const f=fnOf();const types=f==='tres'?['fin']:f==='sec'?['sec']:['glob','fin','sec'];const t=types.includes(window.__v46rt)?window.__v46rt:types[0];const per=window.__v46rp||'all';
  return `<div class=card><h3>🖨️ Rapports de la chorale — ${E(n)}</h3><div class=row>${types.length>1?`<label style="margin:0">Rapport</label><select onchange="window.__v46rt=this.value;go('chorale')">${types.map(x=>`<option value=${x}${x===t?' selected':''}>${{glob:'Rapport du Président (global)',fin:'Rapport du Trésorier (financier)',sec:'Rapport du Secrétaire (présences, PV, courrier)'}[x]}</option>`).join('')}</select>`:''}<label style="margin:0">Période</label><select onchange="window.__v46rp=this.value;go('chorale')">${[['mois','Mois en cours'],['an','Année en cours'],['all','Tout']].map(([k,l])=>`<option value=${k}${k===per?' selected':''}>${l}</option>`).join('')}</select><button class=pri type=button onclick="v46RepPrint()">🖨️ Imprimer / PDF</button></div></div><div class=card id=v46rep>${repHTML(n,t,per)}</div>`}
function inPer(d,per){if(per==='all')return true;const s=String(d||'');const t=T0();return per==='mois'?s.slice(0,7)===t.slice(0,7):s.slice(0,4)===t.slice(0,4)}
function repHTML(n,t,per){const cs=chOf(n),P=prOf(n).filter(x=>inPer(x.date,per)),C=coOf(n).filter(x=>inPer(x.date,per));
  const ent=(db.entrees||[]).filter(e=>mine(e)&&nz(e.dept||e.departement||'')===nz(n)&&inPer(e.date,per)),sor=(db.sorties||[]).filter(o=>mine(o)&&nz(o.dept||o.bdept||'')===nz(n)&&inPer(o.date,per));
  const by=(L,f)=>{const r={};L.forEach(x=>r[x.dev||'USD']=(r[x.dev||'USD']||0)+(+x[f]||0));return r};const show=o=>Object.keys(o).map(d=>fmt2(o[d])+' '+E(d)).join(' · ')||'0';
  const fin=()=>{const re=by(ent,'montant'),de=by(sor,'montant'),co=by(C,'montant');const devs=[...new Set([...Object.keys(re),...Object.keys(de),...Object.keys(co)])];
    return `<h4>💶 Situation financière</h4><table><tr><th>Devise</th><th>Recettes</th><th>Cotisations / contributions</th><th>Dépenses</th><th>Solde (recettes + cotisations − dépenses)</th></tr>${devs.map(d=>`<tr><td>${E(d)}</td><td>${fmt2(re[d]||0)}</td><td>${fmt2(co[d]||0)}</td><td>${fmt2(de[d]||0)}</td><td><b>${fmt2((re[d]||0)+(co[d]||0)-(de[d]||0))}</b></td></tr>`).join('')||'<tr><td colspan=5>Aucun mouvement.</td></tr>'}</table>
    <h4>💳 Cotisations par choriste</h4><table><tr><th>Choriste</th><th>Total</th><th>Nombre</th></tr>${cs.map(c=>{const L=C.filter(x=>x.choristeId===c.id);return `<tr><td>${E(c.nom)}</td><td>${show(by(L,'montant'))}</td><td>${L.length}</td></tr>`}).join('')}</table>
    <h4>📜 Mouvements</h4><table><tr><th>Date</th><th>Type</th><th>Libellé</th><th>Montant</th></tr>${[...ent.map(e=>({d:e.date,k:'Recette',l:(e.type||'')+(e.pers?' — '+e.pers:''),m:e.montant,dev:e.dev})),...C.map(x=>({d:x.date,k:'Cotisation',l:x.cat+' — '+((cs.find(c=>c.id===x.choristeId)||{}).nom||''),m:x.montant,dev:x.dev})),...sor.map(o=>({d:o.date,k:'Dépense',l:o.motif||o.benef,m:-(+o.montant||0),dev:o.dev}))].sort((a,b)=>String(b.d).localeCompare(String(a.d))).slice(0,80).map(x=>`<tr><td>${E(frd(x.d))}</td><td>${x.k}</td><td>${E(x.l)}</td><td>${fmt2(x.m)} ${E(x.dev)}</td></tr>`).join('')||'<tr><td colspan=4>Aucun.</td></tr>'}</table>`};
  const sec=()=>{const ses={};P.forEach(p=>{const k=p.date+'|'+p.type;ses[k]=ses[k]||{d:p.date,t:p.type,p:0,a:0,r:0};if(p.present){ses[k].p++;if(p.retard)ses[k].r++}else ses[k].a++});const S=Object.values(ses).sort((a,b)=>String(b.d).localeCompare(String(a.d)));
    const pv=CH().pv.filter(x=>mine(x)&&nz(x.chorale)===nz(n)&&inPer(x.date,per)),cr=CH().courrier.filter(x=>mine(x)&&nz(x.chorale)===nz(n)&&inPer(x.date,per));
    return `<h4>📋 Séances et présences</h4><table><tr><th>Date</th><th>Séance</th><th>Présents</th><th>dont retards</th><th>Absents</th></tr>${S.map(s=>`<tr><td>${E(frd(s.d))}</td><td>${E(s.t)}</td><td>${s.p}</td><td>${s.r}</td><td>${s.a}</td></tr>`).join('')||'<tr><td colspan=5>Aucune séance.</td></tr>'}</table>
    <h4>📏 Assiduité par choriste</h4><table><tr><th>Choriste</th><th>Séances</th><th>Absences</th><th>Retards</th><th>Assiduité</th></tr>${cs.map(c=>{const L=P.filter(x=>x.choristeId===c.id);const a=L.filter(x=>!x.present).length;return `<tr><td>${E(c.nom)}</td><td>${L.length}</td><td>${a}</td><td>${L.filter(x=>x.present&&x.retard).length}</td><td>${L.length?Math.round((L.length-a)/L.length*100)+' %':'—'}</td></tr>`}).join('')}</table>
    <h4>📝 Procès-verbaux (${pv.length})</h4><table><tr><th>Date</th><th>Réunion</th><th>Statut</th></tr>${pv.map(x=>`<tr><td>${E(frd(x.date))}</td><td>${E(x.type)}</td><td>${E(x.st)}</td></tr>`).join('')||'<tr><td colspan=3>Aucun.</td></tr>'}</table>
    <h4>✉️ Courrier (${cr.length})</h4><table><tr><th>N°</th><th>Date</th><th>Sens</th><th>Objet</th></tr>${cr.map(x=>`<tr><td>${E(x.ref)}</td><td>${E(frd(x.date))}</td><td>${E(x.sens)}</td><td>${E(x.objet)}</td></tr>`).join('')||'<tr><td colspan=4>Aucun.</td></tr>'}</table>`};
  const perL={mois:'mois en cours',an:'année en cours',all:'toutes périodes'}[per];
  if(t==='fin')return `<h3>Rapport du Trésorier — ${E(n)} (${perL})</h3>`+fin();
  if(t==='sec')return `<h3>Rapport du Secrétaire — ${E(n)} (${perL})</h3>`+sec();
  const voix={};cs.forEach(c=>voix[c.voix||'—']=(voix[c.voix||'—']||0)+1);
  return `<h3>Rapport du Président — ${E(n)} (${perL})</h3><p>${cs.length} choriste(s) dont ${cs.filter(c=>(c.statut||'Actif')==='Actif').length} actif(s) · ${P.length} présence(s) enregistrée(s) · ${C.length} contribution(s) · ${CH().patrimoine.filter(x=>mine(x)&&nz(x.chorale)===nz(n)).length} élément(s) de patrimoine · ${ent.length} recette(s) · ${sor.length} dépense(s).</p><p><b>Répartition par voix :</b> ${Object.keys(voix).map(v=>E(v)+' '+voix[v]).join(' · ')||'—'}</p>
  <p><b>Discipline :</b> ${CH().discipline.filter(x=>mine(x)&&nz(x.chorale)===nz(n)&&inPer(x.date,per)&&x.type!=='Félicitations').length} mesure(s) · <b>Inter-chorales :</b> ${CH().inter.filter(x=>(nz(x.from)===nz(n)&&nz(x.fromEgl)===nz(eg()))||(nz(x.to)===nz(n)&&nz(x.toEgl)===nz(eg()))).length} échange(s)</p>`+fin()+sec()}
window.v46RepPrint=function(){const b=G('v46rep');if(!b)return;printIt('Rapport de chorale',b.innerHTML)};
/* --- accès & codes de fonction --- */
function chorCodesHTML(n){const f=fnOf();
  if(f){return `<div class=card><h3>🔐 Mon code d’accès</h3><p class=mut>Vous êtes connecté(e) avec le compte de fonction <b>${E(FN[f][1])}</b> de « ${E(myDept())} ». Changez votre code PIN régulièrement et ne le communiquez qu’à votre successeur lors de la passation.</p><div class=v46grid2><div><label>Code actuel</label><input id=v46k0 type=password inputmode=numeric></div><div><label>Nouveau code (4 à 8 chiffres)</label><input id=v46k1 type=password inputmode=numeric></div><div><label>Confirmer</label><input id=v46k2 type=password inputmode=numeric></div></div><button class=pri type=button onclick="v46PinChange()">💾 Changer mon code</button></div>`}
  if(!chorManage())return '';
  const egl=eg();const L=CH().list.filter(c=>nz(c.egl)===nz(egl));const names=chorNamesMine().filter(x=>!L.some(c=>nz(c.nom)===nz(x)));
  return `<div class=card><h3>🔐 Chorales & espaces de connexion — ${E(egl)}</h3><p class=mut>Chaque chorale est indépendante (données étanches) et dispose de 3 comptes de fonction : Président, Trésorier et Secrétaire. Sur l’écran de connexion, l’utilisateur choisit « 🎼 Espace Chorale », sa chorale, sa fonction, puis saisit le code PIN de sa fonction.</p>
  <div class=card style="background:#f7f9fb"><b>＋ Créer une chorale</b><div class=v46grid2><div><label>Nom de la chorale</label><input id=v46cn2 placeholder="Ex. Chorale Les Messagers"></div>${Object.keys(FN).map(k=>`<div><label>Code PIN ${FN[k][1]}</label><input id=v46cp_${k} value="${randPin(4)}" inputmode=numeric maxlength=8></div>`).join('')}</div><button class=pri type=button onclick="v46ChorCreate()">＋ Créer la chorale et ses accès</button></div>
  ${names.length?`<div class=v46warn>Chorales existantes sans espace de connexion : ${names.map(x=>`<b>${E(x)}</b> <button type=button onclick="v46ChorActivate('${E(x).replace(/'/g,'&#39;')}')">Activer</button>`).join(' · ')}</div>`:''}
  <div class=tw style="margin-top:8px"><table><tr><th>Chorale</th>${Object.keys(FN).map(k=>`<th>${FN[k][1]}</th>`).join('')}<th></th></tr>${L.map(c=>`<tr><td><b>${E(c.nom)}</b><br><small class=mut>${chOf(c.nom).length} choriste(s)</small></td>${Object.keys(FN).map(k=>{const u=funcAcc(c.id,k);return `<td>${u?`${E(u.titulaire||'— titulaire non renseigné —')}<br><small class=mut>Identifiant : ${E(u.login)}</small><br><button type=button onclick="v46PinReset('${E(c.id)}','${k}')">🔁 Nouveau code</button>${u.blocked?' <span class=v46dn>bloqué</span>':''}`:'—'}</td>`}).join('')}<td><button type=button onclick="window.__chorSel='${E(c.nom).replace(/'/g,'&#39;')}';window.__chorTab='choristes';go('chorale')">Ouvrir</button></td></tr>`).join('')||'<tr><td colspan=5 class=mut>Aucune chorale avec espace de connexion.</td></tr>'}</table></div></div>`}
const pinOk=p=>/^\d{4,8}$/.test(p);
function mkFuncAcc(c,k,pin){const id='chf_'+c.id+'_'+k;let u=(db.users||[]).find(x=>x.id===id);const slug=nz(c.nom).slice(0,18)||'chorale';
  if(!u){u={id,nom:FN[k][1]+' — '+c.nom,login:'chorale.'+slug+'.'+k+'.'+c.id.slice(-4),role:FN[k][0],eglise:c.egl,dept:c.nom,perms:['accueil','chorale','contact'],v46chor:{cid:c.id,fn:k},titulaire:'',date:T0()};db.users.push(u)}
  u.pw=(typeof window.pwNew==='function')?window.pwNew(u,pin):pin;u.mustChange=false;u.blocked=false;try{initActions(u)}catch(e){}setAct(u,'chorale',FULL);u.v46seen=MX.slice();return u}
window.v46ChorCreate=function(){if(!chorManage())return;const nom=(G('v46cn2').value||'').trim();if(nom.length<2)return alert('Indiquez le nom de la chorale.');
  if(chorAll().some(c=>nz(c.egl)===nz(eg())&&nz(c.nom)===nz(nom))&&CH().list.some(c=>nz(c.egl)===nz(eg())&&nz(c.nom)===nz(nom)))return alert('Cette chorale existe déjà dans cette église.');
  const pins={};for(const k of Object.keys(FN)){const p=(G('v46cp_'+k).value||'').trim();if(!pinOk(p))return alert('Code PIN '+FN[k][1]+' invalide : 4 à 8 chiffres.');pins[k]=p}
  if(new Set(Object.values(pins)).size<3)return alert('Les trois codes doivent être différents.');
  const c={id:NID('chl'),egl:eg(),nom,ts:Date.now(),par:(ME()||{}).nom||''};CH().list.push(c);Object.keys(FN).forEach(k=>mkFuncAcc(c,k,pins[k]));LOG('Chorale créée avec espace de connexion : '+nom);SAVE();showPins(c,pins);};
window.v46ChorActivate=function(nom){if(!chorManage())return;nom=String(nom).replace(/&#39;/g,"'");if(CH().list.some(c=>nz(c.egl)===nz(eg())&&nz(c.nom)===nz(nom)))return;const c={id:NID('chl'),egl:eg(),nom,ts:Date.now(),par:(ME()||{}).nom||''};CH().list.push(c);const pins={};Object.keys(FN).forEach(k=>{let p;do{p=randPin(4)}while(Object.values(pins).includes(p));pins[k]=p;mkFuncAcc(c,k,p)});LOG('Espace de connexion activé : '+nom);SAVE();showPins(c,pins)};
window.v46PinReset=function(cid,k){if(!chorManage())return;const c=CH().list.find(x=>x.id===cid);if(!c)return;if(!confirm('Générer un nouveau code pour '+FN[k][1]+' de « '+c.nom+' » ? L’ancien code ne fonctionnera plus.'))return;const p=randPin(4);mkFuncAcc(c,k,p);LOG('Nouveau code de fonction : '+FN[k][1]+' — '+c.nom);SAVE();showPins(c,{[k]:p})};
function showPins(c,pins){window.__v46pins={c,pins};modal('v46pins',`<h3>🔐 Codes d’accès — ${E(c.nom)}</h3><p class=v46warn>Notez ou imprimez ces codes maintenant : pour des raisons de sécurité, ils ne seront plus affichés.</p><table><tr><th>Fonction</th><th>Identifiant</th><th>Code PIN</th></tr>${Object.keys(pins).map(k=>{const u=funcAcc(c.id,k);return `<tr><td>${FN[k][1]}</td><td>${E(u?u.login:'')}</td><td style="font-size:20px;font-weight:700;letter-spacing:3px">${E(pins[k])}</td></tr>`}).join('')}</table><p class=mut><small>Connexion : écran d’accueil → « 🎼 Espace Chorale » → église, chorale, fonction, code.</small></p><div class=row><button type=button onclick="v46PinsPrint()">🖨️ Imprimer (confidentiel)</button><button class=pri type=button onclick="v46Close('v46pins');go('chorale')">J’ai noté les codes</button></div>`,520)}
window.v46PinsPrint=function(){const x=window.__v46pins;if(!x)return;printIt('Codes d’accès confidentiels — '+x.c.nom,`<table><tr><th>Fonction</th><th>Identifiant</th><th>Code PIN</th></tr>${Object.keys(x.pins).map(k=>{const u=funcAcc(x.c.id,k);return `<tr><td>${FN[k][1]}</td><td>${E(u?u.login:'')}</td><td><b>${E(x.pins[k])}</b></td></tr>`}).join('')}</table><p>Document confidentiel — à remettre en main propre.</p>`)};
window.v46PinChange=function(){const u=ME();if(!u||!u.v46chor)return;const a=G('v46k0').value,b=G('v46k1').value,c=G('v46k2').value;if(!pwOK(u,a))return alert('Code actuel incorrect.');if(!pinOk(b))return alert('Le nouveau code doit comporter 4 à 8 chiffres.');if(b!==c)return alert('La confirmation ne correspond pas.');
  u.pw=window.pwNew?window.pwNew(u,b):b;LOG('Code de fonction modifié ('+u.nom+')');SAVE();alert('✅ Code modifié.');go('chorale')};
/* --- écran de connexion « Espace Chorale » --- */
safe(()=>{const o=window.loginUI;if(typeof o!=='function'||o.__v46)return;const w=function(){safe(()=>document.querySelectorAll('.v46ov').forEach(x=>x.remove()),'ov');const r=o.apply(this,arguments);safe(()=>{const le=G('le');if(!le||G('v46chl'))return;if(!CH().list.length)return;const p=document.createElement('p');p.innerHTML='<button id=v46chl type=button onclick="v46ChorLoginUI()">🎼 Espace Chorale — connexion par code de fonction</button>';le.parentNode.insertBefore(p,le)},'login btn');return r};
  w.__v46=1;Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});window.loginUI=w},'wrap loginUI');
const LK='egl_chorlock46';const lkGet=()=>{try{return JSON.parse(localStorage.getItem(LK)||'{}')}catch(e){return {}}};const lkSet=o=>{try{localStorage.setItem(LK,JSON.stringify(o))}catch(e){}};
window.v46ChorLoginUI=function(){document.querySelectorAll('.v46ov').forEach(x=>x.remove());const L=CH().list;const egls=[...new Set(L.map(c=>c.egl))].sort();
  G('root').innerHTML=`<div class="login hasft"><div class=card style="max-width:460px"><h2>🎼 Espace Chorale</h2><p class=mut>Connexion réservée au Président, au Trésorier et au Secrétaire de chaque chorale, avec le code PIN de la fonction.</p>
  <label>Église</label><select id=v46le onchange="v46ChorLoginFill()">${egls.map(e=>`<option>${E(e)}</option>`).join('')}</select><label>Chorale</label><select id=v46lc></select>
  <label>Fonction</label><select id=v46lf>${Object.keys(FN).map(k=>`<option value=${k}>${FN[k][1]}</option>`).join('')}</select><label>Code PIN de la fonction</label><input id=v46lp type=password inputmode=numeric autocomplete=off onkeydown="if(event.key==='Enter')v46ChorLogin()">
  <p><button class=pri type=button onclick="v46ChorLogin()">Se connecter</button></p><p><button type=button onclick="loginUI()">← Retour</button></p><p id=v46lerr class=err></p></div></div>`;v46ChorLoginFill()};
window.v46ChorLoginFill=function(){const e=(G('v46le')||{}).value||'';const s=G('v46lc');if(!s)return;s.innerHTML=CH().list.filter(c=>nz(c.egl)===nz(e)).sort((a,b)=>a.nom.localeCompare(b.nom)).map(c=>`<option value="${E(c.id)}">${E(c.nom)}</option>`).join('')};
window.v46ChorLogin=function(){try{if(typeof reload==='function')reload()}catch(e){}const cid=(G('v46lc')||{}).value,k=(G('v46lf')||{}).value,pin=(G('v46lp')||{}).value||'';const err=t=>{const x=G('v46lerr');if(x)x.textContent=t};
  const c=CH().list.find(x=>x.id===cid);if(!c)return err('Choisissez votre chorale.');const key=cid+'|'+k;const lk=lkGet();const st=lk[key]||{n:0,until:0};
  if(st.until>Date.now())return err('Trop de tentatives. Réessayez dans '+Math.ceil((st.until-Date.now())/60000)+' min.');
  const u=funcAcc(cid,k);if(!u||!pwOK(u,pin)){st.n=(st.n||0)+1;if(st.n>=5){st.until=Date.now()+5*60000;st.n=0}lk[key]=st;lkSet(lk);LOG('Échec de connexion Espace Chorale ('+c.nom+' — '+FN[k][1]+')');SAVE();return err('Code incorrect.')}
  if(u.blocked)return err('Ce compte de fonction est bloqué. Contactez l’administrateur.');
  try{if(window.churchOff&&churchOff(u.eglise))return err('Cette église est désactivée.')}catch(e){}
  delete lk[key];lkSet(lk);me=u;try{sdel('egl_adm');sset('egl_s',u.id)}catch(e){}LOG('Connexion — Espace Chorale ('+c.nom+' · '+FN[k][1]+')');SAVE();window.__chorTab=k==='tres'?'finances':k==='sec'?'presences':'choristes';app();setTimeout(()=>safe(()=>{if(can('chorale'))go('chorale')},'go chorale'),150)};

/* =====================================================================
   6. CLUBS J.A — espace étanche par club / classe + progression automatique
   ===================================================================== */
const clubDefs=()=>Array.isArray(db.jaClubDefs)?db.jaClubDefs:(db.jaClubDefs=[]);
const clubMem=()=>Array.isArray(db.jaClubs)?db.jaClubs:(db.jaClubs=[]);
const JA=()=>{db.ja46=db.ja46||{};const j=db.ja46;['log','pres'].forEach(k=>{if(!Array.isArray(j[k]))j[k]=[]});j.cfg=j.cfg||{mode:'seuil',passage:'01-01'};return j};
const CLASSES=[[4,'Petit Agneau'],[5,'Castor Curieux'],[6,'Abeille Diligent'],[7,'Rayon de Soleil'],[8,'Bâtisseur / Constructeur'],[9,'Main Secourable'],[10,'Ami'],[11,'Compagnons'],[12,'Explorateur'],[13,'Pionnier'],[14,'Voyageur'],[15,'Guide'],[16,'Ambassadeur'],[22,'Jeune Adulte']];
const classOf=a=>{if(a==null||a<4)return null;let r=null;CLASSES.forEach(([x,l])=>{if(a>=x)r=l});return r};
const classIdx=l=>CLASSES.findIndex(c=>c[1]===l);
const ageAt=(dn,ref)=>{if(!dn)return null;const d=new Date(dn+'T12:00:00');if(isNaN(d))return null;const t=ref?new Date(ref+'T12:00:00'):new Date();let a=t.getFullYear()-d.getFullYear();const m=t.getMonth()-d.getMonth();if(m<0||(m===0&&t.getDate()<d.getDate()))a--;return a<0?null:a};
function lastPassage(){const p=(JA().cfg.passage||'01-01');const y=new Date().getFullYear();const d=y+'-'+p;return d<=T0()?d:(y-1)+'-'+p}
const refAge=m=>JA().cfg.mode==='annuel'?ageAt(m.dn,lastPassage()):ageAt(m.dn);
function rangeOf(c){if(!c)return null;if(c.ageMin!=null&&c.ageMin!==''&&c.ageMax!=null&&c.ageMax!=='')return {min:+c.ageMin,max:+c.ageMax,auto:false};const n=nz(c.nom);
  if(/aventur/.test(n))return {min:4,max:9,auto:true};if(/explor|pathfind/.test(n))return {min:10,max:15,auto:true};if(/ambassad/.test(n))return {min:16,max:21,auto:true};if(/jeunesadult|jeuneadult|adulte/.test(n))return {min:22,max:99,auto:true};return null}
function clubDirectors(c){if(!c)return [];const L=(db.users||[]).filter(u=>u&&!u.blocked&&(!c.egl||nz(u.eglise)===nz(c.egl)));
  return L.filter(u=>(u.role==='directeur_club'&&nz(u.dept)===nz(c.nom))||(c.dir&&nz(u.nom)===nz(c.dir))||(u.role==='departement'&&isJA(u.dept)))}
function jaMirror46(){try{localStorage.setItem('egl_jaclubs_v1',JSON.stringify({c:clubMem(),t:db.jaTrash||[],d:clubDefs()}))}catch(e){}}
function jaLog(o){JA().log.unshift(Object.assign({id:NID('jl'),ts:Date.now(),date:T0()},o));if(JA().log.length>2000)JA().log.length=2000}
function jaAuto(){if(typeof db==='undefined'||!db)return 0;try{if(window.__srv&&typeof window.__srv.dnWait==='function'&&window.__srv.dnWait())return 0}catch(e){}let ch=0;/* V1.99 : pas de passage automatique avant la première synchronisation (évite les doublons entre appareils) */const defs=clubDefs();
  clubMem().forEach(m=>{if(!m)return;const a=refAge(m);const tgt=classOf(a);const t=T0();
    if(!m.classe46){if(tgt){m.classe46=tgt;m.classeSince46=t;ch++}}
    else if(tgt&&classIdx(tgt)>classIdx(m.classe46)){const from=m.classe46;m.classe46=tgt;m.classeSince46=t;m.histo46=m.histo46||[];m.histo46.push({date:t,type:'classe',from,to:tgt,age:a});ch++;
      const c=defs.find(x=>x.id===m.clubId);jaLog({egl:m.egl,clubId:m.clubId,mid:m.id,nom:m.nom,type:'classe',from,to:tgt,age:a});
      notify(clubDirectors(c),'🎓 Le membre '+m.nom+' a atteint l’âge requis ('+a+' ans) et a été transféré vers la classe « '+tgt+' »'+(c?' (club « '+c.nom+' »)':'')+'.',m.egl)}
    else if(!a&&m.classe46&&m.classeSince46&&(Date.now()-new Date(m.classeSince46+'T12:00:00').getTime())>=365*86400000){const i=classIdx(m.classe46);if(i>=0&&i<CLASSES.length-1){const from=m.classe46,to=CLASSES[i+1][1];m.classe46=to;m.classeSince46=t;m.histo46=m.histo46||[];m.histo46.push({date:t,type:'classe',from,to,annuel:1});ch++;const c=defs.find(x=>x.id===m.clubId);jaLog({egl:m.egl,clubId:m.clubId,mid:m.id,nom:m.nom,type:'classe',from,to,annuel:1});notify(clubDirectors(c),'🎓 Le membre '+m.nom+' a terminé son année dans « '+from+' » et passe dans la classe « '+to+' ».',m.egl)}}
    const c=defs.find(x=>x.id===m.clubId);const rg=rangeOf(c);
    if(c&&rg&&a!=null&&a>rg.max){const dst=defs.filter(x=>x.id!==c.id&&nz(x.egl)===nz(c.egl)).find(x=>{const r=rangeOf(x);return r&&a>=r.min&&a<=r.max});
      if(dst){m.clubId=dst.id;m.histo46=m.histo46||[];m.histo46.push({date:t,type:'club',from:c.nom,to:dst.nom,fromId:c.id,toId:dst.id,age:a});m.horsTranche46=false;ch++;
        jaLog({egl:m.egl,clubId:dst.id,fromClub:c.id,mid:m.id,nom:m.nom,type:'club',from:c.nom,to:dst.nom,age:a});
        notify([...clubDirectors(c),...clubDirectors(dst)],'🏕️ Le membre '+m.nom+' a atteint l’âge requis ('+a+' ans) et a été transféré vers le club « '+dst.nom+' »'+(m.classe46?' / classe « '+m.classe46+' »':'')+' (ancien club : « '+c.nom+' »).',m.egl)}
      else if(!m.horsTranche46){m.horsTranche46=true;ch++;jaLog({egl:m.egl,clubId:c.id,mid:m.id,nom:m.nom,type:'hors',from:c.nom,age:a});
        notify(clubDirectors(c),'⚠️ Le membre '+m.nom+' ('+a+' ans) dépasse la tranche d’âge du club « '+c.nom+' » ('+rg.min+'–'+rg.max+' ans) et aucun club correspondant n’existe : créez le club adapté (ex. Ambassadeurs, Jeunes Adultes).',m.egl)}}
  });
  JA().lastRun=Date.now();if(ch){SAVE();jaMirror46()}return ch}
window.v46JaAuto=jaAuto;setTimeout(()=>safe(jaAuto,'ja0'),2500);{let n=0;const w=setInterval(()=>{try{if(++n>40||!(window.__srv&&window.__srv.dnWait&&window.__srv.dnWait())){clearInterval(w);if(n<=40)safe(jaAuto,'ja1')}}catch(e){clearInterval(w)}},3000)}setInterval(()=>safe(jaAuto,'jaT'),10*60*1000);
const CLUBTABS=[['membres','👥 Membres'],['classes','🎓 Classes'],['presences','📋 Présences'],['progression','📈 Progression'],['rapports','🖨️ Rapports']];
function myClubs(){const D=clubDefs().filter(mine);if(CLUB_R.includes(role()))return D.filter(c=>nz(c.nom)===nz(myDept()));return D}
function clubCur(){const L=myClubs();if(!window.__v46club||!L.some(c=>c.id===window.__v46club))window.__v46club=L[0]&&L[0].id||'';return L.find(c=>c.id===window.__v46club)||null}
const clubEd=()=>isAdm()||can2('clubsja','add');
const clubCfg=()=>isAdm()||(role()==='departement'&&isJA(myDept()))||role()==='directeur_club'||role()==='pasteur';
V.clubsja=function(){const L=myClubs();const c=clubCur();
  if(!c)return `<div class=card><h2>🏕️ Clubs & classes J.A</h2><p class=mut>${CLUB_R.includes(role())?'Aucun club ne correspond à votre affectation (« '+E(myDept()||'—')+' ») : l’administrateur doit choisir le nom exact du club dans le champ « Département » de votre compte ou faire la passation de service.':'Aucun club J.A n’est encore créé pour cette église. Créez les clubs dans Départements → Jeunesse Adventiste (J.A) → « Créer un club », ou ci-dessous.'}</p>${clubEd()&&!CLUB_R.includes(role())?'<button class=pri type=button onclick="v46ClubNew()">＋ Créer un club</button>':''}</div>`;
  const t=CLUBTABS.some(x=>x[0]===window.__v46ct2)?window.__v46ct2:'membres';const rg=rangeOf(c);
  return `<div class=card><h2>🏕️ ${E(c.nom)}</h2><p class=mut>Espace propre à ce club : ses membres, ses classes, ses présences et ses rapports — les autres clubs n’y ont pas accès. Directeur : <b>${E(c.dir||'—')}</b>${c.sec46?' · Secrétaire : <b>'+E(c.sec46)+'</b>':''} · Tranche d’âge : <b>${rg?rg.min+'–'+(rg.max>=99?'+':rg.max)+' ans'+(rg.auto?' (déduite du nom)':''):'non définie'}</b></p>
  ${L.length>1?`<div class=row><label style="margin:0">Club</label><select onchange="window.__v46club=this.value;go('clubsja')">${L.map(x=>`<option value="${E(x.id)}"${x.id===c.id?' selected':''}>${E(x.nom)}</option>`).join('')}</select>${clubEd()&&!CLUB_R.includes(role())?'<button type=button onclick="v46ClubNew()">＋ Créer un club</button>':''}</div>`:''}
  <div class=v46tabs>${CLUBTABS.map(([k,l])=>`<button type=button class="${k===t?'pri':''}" onclick="window.__v46ct2='${k}';go('clubsja')">${l}</button>`).join('')}</div></div>`+safe(()=>clubTab(c,t),'club '+t)};
const memOf=c=>clubMem().filter(m=>m.clubId===c.id).map(m=>({...m,age:ageAt(m.dn)})).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));
function clubTab(c,t){const M=memOf(c);const e=clubEd();
  if(t==='membres')return `<div class=card><div class=row><h3 style="margin:0">👥 Membres (${M.length})</h3>${e?`<button class=pri type=button onclick="v46ClubMemForm('${E(c.id)}')">＋ Ajouter un J.A</button>`:''}</div>
   <div class=tw><table><tr><th>Nom</th><th>Sexe</th><th>Naissance</th><th>Âge</th><th>Classe</th><th>Depuis</th><th>Téléphone</th><th></th></tr>${M.map(m=>`<tr><td><b>${E(m.nom)}</b>${m.horsTranche46?' <span class=v46dn title="Hors tranche d’âge">⚠️</span>':''}</td><td>${E(m.sexe||'')}</td><td>${E(frd(m.dn))}</td><td>${m.age==null?'—':m.age+' ans'}</td><td>${E(m.classe46||classOf(m.age)||'—')}</td><td>${E(frd(m.classeSince46||''))}</td><td data-v46=1>${telNorm(m.tel)?E(telNorm(m.tel))+callBtn(m.tel,m.nom,''):'—'}</td><td style="white-space:nowrap"><button type=button onclick="v46JaProfil('${E(m.id)}')">👁</button>${e?` <button type=button onclick="v46ClubMemForm('${E(c.id)}','${E(m.id)}')">✎</button>`:''}</td></tr>`).join('')||'<tr><td colspan=8 class=mut>Aucun membre.</td></tr>'}</table></div></div>`;
  if(t==='classes'){const by={};M.forEach(m=>{const k=m.classe46||classOf(m.age)||'Sans classe';(by[k]=by[k]||[]).push(m)});const ks=Object.keys(by).sort((a,b)=>classIdx(a)-classIdx(b));
    return ks.map(k=>`<div class=card><div class=row><h3 style="margin:0">🎓 Classe « ${E(k)} » <span class=tag>${by[k].length}</span></h3><button type=button onclick="v46ClassPrint('${E(c.id)}','${E(k).replace(/'/g,'&#39;')}')">🖨️ Imprimer la classe</button></div><div class=tw><table><tr><th>Nom</th><th>Âge</th><th>Depuis</th><th>Assiduité</th></tr>${by[k].map(m=>{const P=JA().pres.filter(p=>p.memberId===m.id);return `<tr><td>${E(m.nom)}</td><td>${m.age==null?'—':m.age+' ans'}</td><td>${E(frd(m.classeSince46||''))}</td><td>${P.length?Math.round(P.filter(p=>p.present).length/P.length*100)+' %':'—'}</td></tr>`}).join('')}</table></div></div>`).join('')||'<div class=card><p class=mut>Aucune classe : ajoutez des membres.</p></div>'}
  if(t==='presences'){const P=JA().pres.filter(p=>p.clubId===c.id);const ses={};P.forEach(p=>{const k=p.date+'|'+p.type;ses[k]=ses[k]||{d:p.date,t:p.type,p:0,a:0};p.present?ses[k].p++:ses[k].a++});
    return `<div class=card><h3>📋 Feuille de présence</h3>${e?`<div class=v46grid2><div><label>Date</label><input id=v46jd type=date value="${T0()}"></div><div><label>Activité</label><select id=v46jt>${['Réunion du club','Sortie','Camp','Formation / spécialités','Investiture','Culte J.A'].map(x=>`<option>${x}</option>`).join('')}</select></div></div><div class=tw><table><tr><th>Membre</th><th>Classe</th><th>Présent</th></tr>${M.map(m=>`<tr><td>${E(m.nom)}</td><td>${E(m.classe46||'—')}</td><td><input type=checkbox class=v46jp value="${E(m.id)}" checked></td></tr>`).join('')}</table></div>${M.length?`<button class=pri type=button onclick="v46JaPresSave('${E(c.id)}')">💾 Enregistrer</button>`:''}`:''}
    <h4>Séances</h4><div class=tw><table><tr><th>Date</th><th>Activité</th><th>Présents</th><th>Absents</th></tr>${Object.values(ses).sort((a,b)=>String(b.d).localeCompare(String(a.d))).map(s=>`<tr><td>${E(frd(s.d))}</td><td>${E(s.t)}</td><td>${s.p}</td><td>${s.a}</td></tr>`).join('')||'<tr><td colspan=4 class=mut>Aucune séance.</td></tr>'}</table></div></div>`}
  if(t==='progression'){const Lg=JA().log.filter(l=>l.clubId===c.id||l.fromClub===c.id).slice(0,200);const rg=rangeOf(c);const cfg=JA().cfg;
    return `<div class=card><h3>📈 Progression automatique</h3><p class=mut>${cfg.mode==='annuel'?'Passage annuel : chaque année au '+E(frd(new Date().getFullYear()+'-'+cfg.passage).slice(0,5))+', le jeune passe dans la classe correspondant à son âge à cette date.':'Passage au seuil d’âge : dès son anniversaire, le jeune passe dans la classe supérieure.'} S’il dépasse la tranche d’âge du club, il est transféré automatiquement vers le club de sa nouvelle tranche, et le Directeur de club est notifié dans la Messagerie. Dernière vérification : ${JA().lastRun?E(new Date(JA().lastRun).toLocaleString('fr-FR')):'—'}.</p>
    <div class=row><button class=pri type=button onclick="v46JaRun()">▶️ Vérifier maintenant</button></div>
    ${clubCfg()?`<div class=card style="background:#f7f9fb"><b>⚙️ Tranche d’âge de ce club</b><div class=v46grid2><div><label>Âge minimum</label><input id=v46rmin type=number min=0 value="${rg?rg.min:''}"></div><div><label>Âge maximum</label><input id=v46rmax type=number min=0 value="${rg?rg.max:''}"></div></div><button type=button onclick="v46JaRange('${E(c.id)}')">💾 Enregistrer la tranche</button>
    ${isAdm()||(role()==='departement'&&isJA(myDept()))?`<div class=v46grid2 style="margin-top:8px"><div><label>Mode de passage (toutes les classes)</label><select id=v46jm><option value=seuil${cfg.mode!=='annuel'?' selected':''}>Au seuil d’âge (anniversaire)</option><option value=annuel${cfg.mode==='annuel'?' selected':''}>Passage annuel à date fixe</option></select></div><div><label>Date du passage annuel (JJ/MM)</label><input id=v46jpd value="${E(cfg.passage.split('-').reverse().join('/'))}" placeholder="01/01"></div></div><button type=button onclick="v46JaCfg()">💾 Enregistrer le mode</button>`:''}</div>`:''}
    <h4>Journal</h4><div class=tw><table><tr><th>Date</th><th>Membre</th><th>Événement</th>${clubCfg()?'<th></th>':''}</tr>${Lg.map(l=>`<tr><td>${E(frd(l.date))}</td><td>${E(l.nom)}</td><td>${l.type==='classe'?'🎓 Classe : '+E(l.from)+' → <b>'+E(l.to)+'</b>'+(l.age!=null?' ('+l.age+' ans)':''):l.type==='club'?'🏕️ Club : '+E(l.from)+' → <b>'+E(l.to)+'</b> ('+l.age+' ans)':l.type==='annule'?'↩️ '+E(l.txt||'Transfert annulé'):'⚠️ Hors tranche : '+E(l.from)+' ('+l.age+' ans)'}</td>${clubCfg()?`<td>${l.type==='club'&&!l.undone?`<button type=button onclick="v46JaUndo('${E(l.id)}')">↩️ Annuler</button>`:''}</td>`:''}</tr>`).join('')||'<tr><td colspan=4 class=mut>Aucun événement.</td></tr>'}</table></div></div>`}
  if(t==='rapports')return `<div class=card><div class=row><h3 style="margin:0">🖨️ Rapport du club</h3><button class=pri type=button onclick="v46ClubPrint('${E(c.id)}')">🖨️ Imprimer / PDF</button></div><div id=v46clr>${clubRep(c)}</div></div>`;
  return ''}
function clubRep(c){const M=memOf(c);const by={};M.forEach(m=>{const k=m.classe46||classOf(m.age)||'Sans classe';by[k]=(by[k]||0)+1});const P=JA().pres.filter(p=>p.clubId===c.id);const y=T0().slice(0,4);const Lg=JA().log.filter(l=>(l.clubId===c.id||l.fromClub===c.id)&&String(l.date).slice(0,4)===y);
  return `<p><b>${M.length}</b> membre(s) · ${M.filter(m=>/^M/i.test(m.sexe||'')).length} garçon(s) · ${M.filter(m=>/^F/i.test(m.sexe||'')).length} fille(s) · Assiduité moyenne : <b>${P.length?Math.round(P.filter(p=>p.present).length/P.length*100)+' %':'—'}</b></p>
  <table><tr><th>Classe</th><th>Effectif</th></tr>${Object.keys(by).sort((a,b)=>classIdx(a)-classIdx(b)).map(k=>`<tr><td>${E(k)}</td><td>${by[k]}</td></tr>`).join('')}</table>
  <h4>Progression ${y}</h4><p>${Lg.filter(l=>l.type==='classe').length} passage(s) de classe · ${Lg.filter(l=>l.type==='club').length} transfert(s) de club · ${Lg.filter(l=>l.type==='hors').length} alerte(s) hors tranche</p>
  <table><tr><th>Nom</th><th>Âge</th><th>Classe</th><th>Depuis</th></tr>${M.map(m=>`<tr><td>${E(m.nom)}</td><td>${m.age==null?'—':m.age}</td><td>${E(m.classe46||'—')}</td><td>${E(frd(m.classeSince46||''))}</td></tr>`).join('')}</table>`}
window.v46ClubPrint=id=>{const c=clubDefs().find(x=>x.id===id);if(c)printIt('Rapport du club '+c.nom,clubRep(c))};
window.v46ClassPrint=(id,k)=>{const c=clubDefs().find(x=>x.id===id);if(!c)return;k=String(k).replace(/&#39;/g,"'");const M=memOf(c).filter(m=>(m.classe46||classOf(m.age)||'Sans classe')===k);printIt('Classe « '+k+' » — '+c.nom,`<p>Directeur : ${E(c.dir||'—')} · ${M.length} membre(s)</p><table><tr><th>Nom</th><th>Sexe</th><th>Naissance</th><th>Âge</th><th>Depuis</th></tr>${M.map(m=>`<tr><td>${E(m.nom)}</td><td>${E(m.sexe||'')}</td><td>${E(frd(m.dn))}</td><td>${m.age==null?'—':m.age}</td><td>${E(frd(m.classeSince46||''))}</td></tr>`).join('')}</table>`)};
window.v46ClubNew=function(){if(!clubEd()||CLUB_R.includes(role()))return;modal('v46cn',`<h3>🏕️ Créer un club</h3><label>Nom du club</label><input id=v46cnn placeholder="Ex. Club des Explorateurs"><label>Directeur</label><input id=v46cnd><div class=v46grid2><div><label>Âge minimum</label><input id=v46cna type=number min=0></div><div><label>Âge maximum</label><input id=v46cnb type=number min=0></div></div><p class=mut><small>Tranches usuelles : Aventuriers 4–9, Explorateurs 10–15, Ambassadeurs 16–21, Jeunes Adultes 22 et +.</small></p><div class=row><button class=pri type=button onclick="v46ClubNewSave()">Créer</button><button type=button onclick="v46Close('v46cn')">Annuler</button></div>`,460)};
window.v46ClubNewSave=function(){if(!clubEd())return;const nom=(G('v46cnn').value||'').trim(),dir=(G('v46cnd').value||'').trim();if(!nom||!dir)return alert('Nom du club et directeur obligatoires.');if(clubDefs().some(c=>mine(c)&&nz(c.nom)===nz(nom)))return alert('Ce club existe déjà.');
  const c={id:(typeof uid==='function'?uid():NID('cl')),egl:eg(),nom,dir,sexe:'',dn:'',ts:Date.now(),by:(ME()||{}).nom||''};const a=G('v46cna').value,b=G('v46cnb').value;if(a!==''&&b!==''){c.ageMin=+a;c.ageMax=+b}clubDefs().push(c);LOG('Club J.A créé : '+nom);SAVE();jaMirror46();v46Close('v46cn');window.__v46club=c.id;go('clubsja')};
window.v46ClubMemForm=function(cid,mid){if(!clubEd())return;const c=clubDefs().find(x=>x.id===cid);if(!c)return;const m=mid?clubMem().find(x=>x.id===mid):{};if(!m)return;
  modal('v46jm2',`<h3>${mid?'✎ Modifier':'＋ Ajouter'} un J.A — ${E(c.nom)}</h3><label>Nom complet</label><input id=v46jn value="${E(m.nom||'')}"><div class=v46grid2><div><label>Sexe</label><select id=v46js><option value="">—</option>${['Masculin','Féminin'].map(s=>`<option${s===m.sexe?' selected':''}>${s}</option>`).join('')}</select></div><div><label>Date de naissance</label><input id=v46jb type=date value="${E(m.dn||'')}" max="${T0()}"></div><div><label>Téléphone (parent / tuteur)</label><input id=v46jtl value="${E(m.tel||'')}" inputmode=tel></div><div><label>Parent / tuteur</label><input id=v46jpa value="${E(m.parent46||'')}"></div></div><p class=mut><small>La classe est attribuée automatiquement selon l’âge ; le passage et le transfert se font tout seuls ensuite.</small></p><div class=row><button class=pri type=button onclick="v46ClubMemSave('${E(cid)}','${E(mid||'')}')">💾 Enregistrer</button><button type=button onclick="v46Close('v46jm2')">Annuler</button></div>`,520)};
window.v46ClubMemSave=function(cid,mid){if(!clubEd())return;const c=clubDefs().find(x=>x.id===cid);if(!c)return;const nom=(G('v46jn').value||'').trim(),sx=G('v46js').value,dn=G('v46jb').value,tel=(G('v46jtl').value||'').trim();
  if(!nom)return alert('Saisissez le nom.');if(!dn||ageAt(dn)==null)return alert('Saisissez une date de naissance valide.');if(tel&&!telNorm(tel))return alert('Numéro invalide.');
  if(mid){const m=clubMem().find(x=>x.id===mid);if(!m)return;Object.assign(m,{nom,sexe:sx,dn,tel,parent46:(G('v46jpa').value||'').trim()})}else clubMem().push({id:(typeof uid==='function'?uid():NID('ja')),clubId:c.id,egl:c.egl||eg(),nom,sexe:sx,dn,tel,parent46:(G('v46jpa').value||'').trim(),ts:Date.now(),by:(ME()||{}).nom||''});
  LOG('J.A '+(mid?'modifié':'ajouté')+' : '+nom+' — '+c.nom);SAVE();jaMirror46();v46Close('v46jm2');jaAuto();go('clubsja')};
window.v46JaProfil=function(id){const m=clubMem().find(x=>x.id===id);if(!m)return;const c=clubDefs().find(x=>x.id===m.clubId);if(CLUB_R.includes(role())&&(!c||nz(c.nom)!==nz(myDept())))return;const P=JA().pres.filter(p=>p.memberId===m.id);const a=ageAt(m.dn);
  modal('v46jp',`<div class=row><h3 style="margin:0">👤 ${E(m.nom)}</h3><button type=button onclick="v46Close('v46jp')">✕</button></div><p><span class=v46tag>${E(c?c.nom:'—')}</span><span class=v46tag>${E(m.classe46||classOf(a)||'—')}</span><span class=v46tag>${a==null?'—':a+' ans'}</span></p><p><b>Naissance :</b> ${E(frd(m.dn))} · <b>Parent / tuteur :</b> ${E(m.parent46||'—')} · <b>Téléphone :</b> ${telNorm(m.tel)?E(telNorm(m.tel))+callBtn(m.tel,m.nom,''):'—'}</p><p><b>Assiduité :</b> ${P.length?Math.round(P.filter(p=>p.present).length/P.length*100)+' % ('+P.length+' séance(s))':'—'}</p><h4>Parcours</h4>${(m.histo46||[]).length?`<ul>${m.histo46.slice().reverse().map(h=>`<li>${E(frd(h.date))} — ${h.type==='club'?'Club : '+E(h.from)+' → '+E(h.to):'Classe : '+E(h.from)+' → '+E(h.to)}</li>`).join('')}</ul>`:'<p class=mut>Aucun passage enregistré.</p>'}`,560)};
window.v46JaPresSave=function(cid){if(!clubEd())return;const c=clubDefs().find(x=>x.id===cid);if(!c)return;const date=G('v46jd').value||T0(),type=G('v46jt').value;const ids=new Set([...document.querySelectorAll('.v46jp:checked')].map(x=>x.value));
  memOf(c).forEach(m=>JA().pres.push({id:NID('jp'),egl:c.egl,clubId:c.id,memberId:m.id,date,type,present:ids.has(m.id),par:(ME()||{}).nom||'',ts:Date.now()}));LOG('Présences club « '+c.nom+' » : '+type+' du '+date);SAVE();go('clubsja')};
window.v46JaRun=function(){const n=jaAuto();alert(n?'✅ '+n+' mise(s) à jour effectuée(s) (classes / clubs). Les directeurs concernés ont été notifiés.':'Aucun changement : tous les membres sont dans la bonne classe et le bon club.');go('clubsja')};
window.v46JaRange=function(id){if(!clubCfg())return;const c=clubDefs().find(x=>x.id===id);if(!c)return;const a=G('v46rmin').value,b=G('v46rmax').value;if(a===''||b===''||+a>+b)return alert('Tranche invalide.');c.ageMin=+a;c.ageMax=+b;LOG('Tranche d’âge du club « '+c.nom+' » : '+a+'–'+b);SAVE();jaMirror46();jaAuto();go('clubsja')};
window.v46JaCfg=function(){if(!(isAdm()||(role()==='departement'&&isJA(myDept()))))return;const mode=G('v46jm').value;const p=(G('v46jpd').value||'01/01').trim().match(/^(\d{1,2})\/(\d{1,2})$/);if(!p)return alert('Date au format JJ/MM.');JA().cfg={mode,passage:String(p[2]).padStart(2,'0')+'-'+String(p[1]).padStart(2,'0')};LOG('Mode de passage J.A : '+mode);SAVE();go('clubsja')};
window.v46JaUndo=function(lid){if(!clubCfg())return;const l=JA().log.find(x=>x.id===lid);if(!l||l.type!=='club'||l.undone)return;const m=clubMem().find(x=>x.id===l.mid);if(!m)return;if(!confirm('Annuler le transfert de '+l.nom+' et le remettre dans « '+l.from+' » ? (la tranche d’âge de ce club sera élargie pour éviter un nouveau transfert)'))return;
  const src=clubDefs().find(x=>x.id===l.fromClub);if(!src)return alert('Le club d’origine n’existe plus.');m.clubId=src.id;const rg=rangeOf(src);const a=ageAt(m.dn);if(rg&&a!=null&&a>rg.max){src.ageMin=rg.min;src.ageMax=a}l.undone=1;jaLog({egl:m.egl,clubId:src.id,mid:m.id,nom:m.nom,type:'annule',txt:'Transfert vers « '+l.to+' » annulé — retour dans « '+l.from+' »'});SAVE();jaMirror46();go('clubsja')};

/* =====================================================================
   5. PASSATION DE SERVICE — équipes sortantes / entrantes
   ===================================================================== */
const PS=()=>AR('passations');
const PDEPS={musique:{l:'🎵 Musique — chorales',fns:[['pres','Président(e)','president_chorale'],['sec','Secrétaire','secretaire_chorale'],['tres','Trésorier(ère)','tresorier_chorale']]},ecole:{l:'📖 École du Sabbat — classes',fns:[['mon','Moniteur','moniteur_classe'],['sec','Secrétaire de classe','secretaire_classe']]},ja:{l:'🧭 Jeunesse Adventiste — clubs',fns:[['dir','Directeur de club','directeur_club'],['sec','Secrétaire de club','secretaire_club']]}};
function pAllowed(){if(isAdm()||['pasteur','secretaire'].includes(role()))return Object.keys(PDEPS);if(role()==='departement'){const d=myDept();return Object.keys(PDEPS).filter(k=>(k==='musique'&&isMus(d))||(k==='ecole'&&isEco(d))||(k==='ja'&&isJA(d)))}return Object.keys(PDEPS)}
function pEntities(k){if(k==='musique')return chorAll().filter(c=>mine(c)).map(c=>({id:'m|'+c.nom,nom:c.nom}));if(k==='ecole')return ((db.ecole&&db.ecole.classes)||[]).filter(c=>mine(c)).map(c=>({id:'e|'+c.id,nom:c.nom,rec:c}));if(k==='ja')return clubDefs().filter(mine).map(c=>({id:'j|'+c.id,nom:c.nom,rec:c}));return []}
function holders(k,ent,fn){const R=fn[2];const L=usersOfEgl(eg()).filter(u=>u.role===R&&nz(u.dept)===nz(ent.nom)).map(u=>({nom:u.v46chor?(u.titulaire||'Titulaire non renseigné'):u.nom,uid:u.id,func:!!u.v46chor}));
  if(k==='ecole'&&ent.rec){if(fn[0]==='sec'&&ent.rec.secId){const m=(db.membres||[]).find(x=>x.id===ent.rec.secId);if(m&&!L.some(x=>nz(x.nom)===nz(m.nom)))L.push({nom:m.nom})}if(fn[0]==='mon'&&ent.rec.moniteur46&&!L.some(x=>nz(x.nom)===nz(ent.rec.moniteur46)))L.push({nom:ent.rec.moniteur46})}
  if(k==='ja'&&ent.rec){if(fn[0]==='dir'&&ent.rec.dir&&!L.some(x=>nz(x.nom)===nz(ent.rec.dir)))L.push({nom:ent.rec.dir});if(fn[0]==='sec'&&ent.rec.sec46&&!L.some(x=>nz(x.nom)===nz(ent.rec.sec46)))L.push({nom:ent.rec.sec46})}
  if(k==='musique'){const c=CH().list.find(x=>mine(x)&&nz(x.nom)===nz(ent.nom));if(c&&c.team46&&c.team46[fn[0]]&&!L.some(x=>nz(x.nom)===nz(c.team46[fn[0]])))L.push({nom:c.team46[fn[0]]})}
  return L}
V.passation=function(){const al=pAllowed();const k=al.includes(window.__v46pk)?window.__v46pk:al[0];const ents=k?pEntities(k):[];const eid=ents.some(x=>x.id===window.__v46pe)?window.__v46pe:(ents[0]&&ents[0].id);const ent=ents.find(x=>x.id===eid);const e=can2('passation','add');
  const H=PS().filter(mine).sort((a,b)=>(b.ts||0)-(a.ts||0));const soon=H.filter(p=>p.fin&&p.fin>=T0()&&p.fin<=addDays(T0(),30));
  const users=usersOfEgl(eg()).filter(u=>!u.v46chor&&!u.blocked).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));
  const mems=(typeof own==='function'?own(db.membres||[]):[]).filter(m=>!['Radié','Transféré'].includes(m.statut));
  let form='';
  if(ent&&e){const D=PDEPS[k];form=`<div class=card><h3>🔁 Passation — ${E(ent.nom)}</h3>
   <div class=tw><table><tr><th>Fonction</th><th>Équipe sortante</th><th>Équipe entrante — personne</th><th>Compte utilisateur (accès)</th></tr>${D.fns.map(fn=>{const h=holders(k,ent,fn);return `<tr><td><b>${fn[1]}</b></td><td>${h.map(x=>E(x.nom)+(x.func?' <small class=mut>(compte de fonction)</small>':'')).join('<br>')||'<span class=mut>—</span>'}</td><td><input id=v46pn_${fn[0]} list=v46pml placeholder="Nom de la personne"></td><td>${k==='musique'?`<select id=v46pu_${fn[0]}><option value="">Compte de fonction (code PIN)</option>${users.map(u=>`<option value="${E(u.id)}">${E(u.nom)} — ${E(u.role)}</option>`).join('')}</select>`:`<select id=v46pu_${fn[0]}><option value="">— aucun compte —</option>${users.map(u=>`<option value="${E(u.id)}">${E(u.nom)} — ${E(u.role)}</option>`).join('')}</select>`}</td></tr>`}).join('')}</table></div>
   <datalist id=v46pml>${mems.map(m=>`<option value="${E(m.nom)}">`).join('')}</datalist>
   <div class=v46grid2><div><label>Date d’effet</label><input id=v46pde type=date value="${T0()}"></div><div><label>Début du mandat</label><input id=v46pdb type=date value="${T0()}"></div><div><label>Fin du mandat</label><input id=v46pdf type=date value="${addDays(T0(),365)}"></div><div><label>Solde de caisse remis</label><input id=v46psm type=number min=0 step=any placeholder="Montant"></div><div><label>Devise</label><select id=v46psd>${DEVL().map(d=>`<option>${d}</option>`).join('')}</select></div></div>
   <p><b>Remise de service</b></p><div class=v46grid2>${[['arch','Archives et registres remis'],['caisse','Caisse et pièces comptables remises'],['inv','Inventaire du patrimoine vérifié'],['acc','Accès et codes transmis']].map(([x,l])=>`<label class=ck><input type=checkbox id=v46pc_${x}> ${l}</label>`).join('')}</div>
   <label class=ck><input type=checkbox id=v46pold checked> Retirer l’accès de l’équipe sortante (comptes personnels)</label>${k==='musique'?'<label class=ck><input type=checkbox id=v46ppin checked> Générer de nouveaux codes PIN pour les comptes de fonction</label>':''}
   <label>Observations</label><textarea id=v46pobs rows=2></textarea>
   <button class=pri type=button onclick="v46PassSave()">✅ Valider la passation</button></div>`}
  return `<div class=card><h2>🔁 Passation de service</h2><p class=mut>Affectation des mandats et passation entre l’équipe sortante et l’équipe entrante : Musique (Président, Secrétaire, Trésorier de chorale), École du Sabbat (Moniteur, Secrétaire de classe), J.A (Directeur, Secrétaire de club). Les accès sont transférés automatiquement et un procès-verbal de passation est généré.</p>
  ${soon.length?`<div class=v46warn>⏳ ${soon.length} mandat(s) arrivent à échéance dans les 30 jours : ${soon.map(p=>E(p.entite)+' ('+E(frd(p.fin))+')').join(', ')}.</div>`:''}
  <div class=row><label style="margin:0">Département</label><select onchange="window.__v46pk=this.value;window.__v46pe=null;go('passation')">${al.map(x=>`<option value=${x}${x===k?' selected':''}>${PDEPS[x].l}</option>`).join('')}</select>
  <label style="margin:0">${k==='musique'?'Chorale':k==='ecole'?'Classe':'Club'}</label><select onchange="window.__v46pe=this.value;go('passation')">${ents.map(x=>`<option value="${E(x.id)}"${x.id===eid?' selected':''}>${E(x.nom)}</option>`).join('')||'<option>— aucune entité —</option>'}</select></div></div>
  ${ent?form:`<div class=card><p class=mut>Aucune ${k==='musique'?'chorale':k==='ecole'?'classe':'club'} enregistrée pour cette église.</p></div>`}
  <div class=card><h3>📜 Historique des passations</h3><div class=tw><table><tr><th>Date</th><th>Département</th><th>Entité</th><th>Sortants → Entrants</th><th>Mandat</th><th>Par</th><th></th></tr>${H.map(p=>`<tr><td>${E(frd(p.date))}</td><td>${E(PDEPS[p.dep]?PDEPS[p.dep].l:p.dep)}</td><td>${E(p.entite)}</td><td>${p.lignes.map(l=>`<small><b>${E(l.fn)}</b> : ${E(l.sortant||'—')} → <b>${E(l.entrant||'—')}</b></small>`).join('<br>')}</td><td>${E(frd(p.debut))} → ${E(frd(p.fin))}</td><td>${E(p.par)}</td><td><button type=button onclick="v46PassPrint('${E(p.id)}')">🖨️ PV</button></td></tr>`).join('')||'<tr><td colspan=7 class=mut>Aucune passation enregistrée.</td></tr>'}</table></div></div>`};
window.v46PassSave=async function(){if(!can2('passation','add'))return alert('⛔ Droit « Ajouter » non accordé pour la Passation de service.');
  const al=pAllowed();const k=al.includes(window.__v46pk)?window.__v46pk:al[0];const ents=pEntities(k);const eid=ents.some(x=>x.id===window.__v46pe)?window.__v46pe:(ents[0]&&ents[0].id);const ent=ents.find(x=>x.id===eid);if(!ent)return;const D=PDEPS[k];
  const lines=D.fns.map(fn=>({fn,nom:((G('v46pn_'+fn[0])||{}).value||'').trim(),uid:(G('v46pu_'+fn[0])||{}).value||''})).filter(x=>x.nom||x.uid);
  if(!lines.length)return alert('Indiquez au moins une personne de l’équipe entrante.');
  const chg=lines.filter(l=>{const u=l.uid&&(db.users||[]).find(x=>x.id===l.uid);return u&&u.role!==l.fn[2]}).map(l=>{const u=(db.users||[]).find(x=>x.id===l.uid);return u.nom+' : '+u.role+' → '+l.fn[2]});
  const msg='Valider la passation pour « '+ent.nom+' » ?'+(chg.length?'\nChangement de rôle : '+chg.join(' ; '):'');const ok=typeof ensAsk==='function'?await ensAsk(msg):confirm(msg);if(!ok)return;  const removeOld=!!(G('v46pold')||{}).checked,regen=!!(G('v46ppin')||{}).checked;const pins={};
  const rec={id:NID('ps'),egl:eg(),dep:k,entite:ent.nom,date:G('v46pde').value||T0(),debut:G('v46pdb').value||T0(),fin:G('v46pdf').value||'',solde:(G('v46psm')||{}).value||'',dev:(G('v46psd')||{}).value||'',
    remise:{arch:!!(G('v46pc_arch')||{}).checked,caisse:!!(G('v46pc_caisse')||{}).checked,inv:!!(G('v46pc_inv')||{}).checked,acc:!!(G('v46pc_acc')||{}).checked},obs:((G('v46pobs')||{}).value||'').trim(),par:(ME()||{}).nom||'',ts:Date.now(),lignes:[]};
  const msgs=[];const memByName=n=>(db.membres||[]).find(m=>mine(m)&&nz(m.nom)===nz(n));const srvIn={dep:k,entite:ent.nom,entrants:[],sortants:[]};
  D.fns.forEach(fn=>{const l=lines.find(x=>x.fn===fn);if(!l)return;const sort=holders(k,ent,fn);const u=l.uid&&(db.users||[]).find(x=>x.id===l.uid);const entrant=l.nom||(u&&u.nom)||'';
    rec.lignes.push({fn:fn[1],sortant:sort.map(x=>x.nom).join(', '),entrant,compte:u?u.nom:''});
    if(removeOld)sort.filter(x=>x.uid&&!x.func&&x.uid!==l.uid).forEach(x=>{const ou=(db.users||[]).find(y=>y.id===x.uid);if(!ou)return;if(ou.login)srvIn.sortants.push(ou.login);ou.v46prevDept=ou.dept;ou.dept='';msgs.push([ou,'🔁 Passation « '+ent.nom+' » : votre mandat de '+fn[1]+' a pris fin le '+frd(rec.date)+'. Merci pour votre service.'])});
    if(u&&u.login)srvIn.entrants.push({login:u.login,role:fn[2],fn:fn[0]});
    if(u){if(u.role!==fn[2]){u.v46prevRole=u.role;u.role=fn[2];u.perms=[...new Set([...(Array.isArray(u.perms)?u.perms:[]),'accueil'])]}
      u.dept=ent.nom;const mod=k==='musique'?'chorale':k==='ja'?'clubsja':'maclasse';setAct(u,mod,k==='ecole'?VIEW:(fn[0]==='sec'&&k==='ja'?VAE:FULL));if(k!=='ecole')setAct(u,'mondept',VIEW);if(fn[2]==='tresorier_chorale')setAct(u,'mondeptfin',FULL);
      msgs.push([u,'🔁 Passation « '+ent.nom+' » : vous êtes désormais '+fn[1]+' à compter du '+frd(rec.date)+'. Vos accès ont été activés.'])}
    if(k==='musique'){const c=CH().list.find(x=>mine(x)&&nz(x.nom)===nz(ent.nom));if(c){c.team46=c.team46||{};c.team46[fn[0]]=entrant;const acc=funcAcc(c.id,fn[0]);if(acc){acc.titulaire=entrant;if(regen){const p=randPin(6);acc.pw=(typeof window.pwNew==='function')?window.pwNew(acc,p):p;pins[fn[0]]=p}}}}
    if(k==='ecole'&&ent.rec){if(fn[0]==='sec'){const m=memByName(entrant);if(m){ent.rec.secId=m.id;ent.rec.memberIds=Array.isArray(ent.rec.memberIds)?ent.rec.memberIds:[];if(!ent.rec.memberIds.includes(m.id))ent.rec.memberIds.push(m.id)}}if(fn[0]==='mon')ent.rec.moniteur46=entrant}
    if(k==='ja'&&ent.rec){if(fn[0]==='dir'){if(entrant)ent.rec.dir=entrant}else ent.rec.sec46=entrant}});
  if(k==='ja')jaMirror46();
  PS().push(rec);msgs.forEach(([u,t])=>notify([u],t));notify(usersOfEgl(eg()).filter(u=>u.role==='pasteur'),'🔁 Passation de service effectuée pour « '+ent.nom+' » ('+PDEPS[k].l.replace(/^\S+\s/,'')+') le '+frd(rec.date)+'.');
  LOG('Passation de service : '+ent.nom+' ('+rec.lignes.map(l=>l.fn+' → '+(l.entrant||'—')).join(', ')+')');SAVE();
  if(Object.keys(pins).length){const c=CH().list.find(x=>mine(x)&&nz(x.nom)===nz(ent.nom));if(c)showPins(c,pins)}
  let srvMsg='';
  try{if(typeof window.__srvMode==='function'&&window.__srvMode()&&window.GS&&GS.srvApi&&(srvIn.entrants.length||srvIn.sortants.length)){const r=await GS.srvApi('users','passation',srvIn);const bad=(r.comptes||[]).filter(x=>!x.ok);srvMsg='\n\n🔐 Comptes du serveur mis à jour (rôle, service, droits du poste).'+(bad.length?'\n⚠ Non mis à jour : '+bad.map(x=>x.login+' ('+x.raison+')').join(', ')+' — accordez-leur les droits dans « Comptes du serveur ».':'')}}
  catch(x){srvMsg='\n\n⚠ Les comptes du SERVEUR n’ont pas pu être mis à jour ('+(x&&x.message||'erreur')+'). La passation est enregistrée ; accordez les droits dans « Comptes du serveur » ou recommencez.'}
  alert('✅ Passation enregistrée. Le procès-verbal est disponible dans l’historique.'+srvMsg);go('passation')};
window.v46PassPrint=function(id){const p=PS().find(x=>x.id===id);if(!p)return;const R=p.remise||{};const ck=b=>b?'☑':'☐';
  printIt('Procès-verbal de passation de service — '+p.entite,`<p><b>Département :</b> ${E(PDEPS[p.dep]?PDEPS[p.dep].l.replace(/^\S+\s/,''):p.dep)} · <b>Entité :</b> ${E(p.entite)} · <b>Date d’effet :</b> ${E(frd(p.date))} · <b>Mandat :</b> ${E(frd(p.debut))} au ${E(frd(p.fin))}</p>
  <table><tr><th>Fonction</th><th>Équipe sortante</th><th>Équipe entrante</th></tr>${p.lignes.map(l=>`<tr><td>${E(l.fn)}</td><td>${E(l.sortant||'—')}</td><td>${E(l.entrant||'—')}${l.compte&&l.compte!==l.entrant?' (compte : '+E(l.compte)+')':''}</td></tr>`).join('')}</table>
  <h4>Remise de service</h4><p>${ck(R.arch)} Archives et registres · ${ck(R.caisse)} Caisse et pièces comptables${p.solde?' (solde remis : '+E(fmt2(p.solde))+' '+E(p.dev)+')':''} · ${ck(R.inv)} Inventaire du patrimoine · ${ck(R.acc)} Accès et codes</p>
  ${p.obs?`<p><b>Observations :</b> ${E(p.obs)}</p>`:''}<p class=mut>Établi par ${E(p.par)}.</p>
  <table style="margin-top:30px"><tr><td style="height:70px;width:33%">Équipe sortante</td><td style="width:33%">Équipe entrante</td><td>Pasteur / témoin</td></tr></table>`)};
safe(()=>{const p0=P.passation;P.passation=function(){if(typeof p0==='function')safe(()=>p0.apply(this,arguments),'P pass')}},'P passation');
})();

