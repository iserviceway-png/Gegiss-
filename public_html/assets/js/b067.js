
/* GEGISS V1.44 — (1) Correctif « Demande de besoin » : le module et ses boutons obéissent désormais aux
   droits cochés dans Rôles / Utilisateurs (Consulter / Ajouter / Modifier / Supprimer) ; le bouton
   « Envoyer une demande » s'affiche pour tout utilisateur rattaché à un département (champ Département
   du compte, responsable de la fiche, ou attribution explicite) ; il est aussi présent dans l'espace du
   département, « Mon département », « Ma classe », « Chorale » et l'Accueil ; alerte de l'Admin quand
   aucun Ancien Superviseur n'est assigné.
   (2) Départements au premier niveau : chaque département (Musique, Mifem, Dorcas, J.A, … et ceux ajoutés
   par le Superadmin) devient un module à part entière, avec ses propres droits, dans une nouvelle rubrique
   « Départements » du menu (avec École du Sabbat, Développement, G.C.V, Ministère personnel).
   (3) Administration : nouvel écran « Droits par département » (utilisateurs × droits, responsable,
   Ancien superviseur, droit d'exprimer des besoins), matrice des droits groupée, propagation des
   modifications d'un rôle à ses utilisateurs. */
(function(){'use strict';
if(window.__v45)return;window.__v45=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v45 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const mine=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const NID=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const isAdm=()=>{const u=ME();return !!(u&&u.role==='admin')};
const ACTS=['view','add','edit','delete'];
const ACTL={view:'Consulter',add:'Ajouter',edit:'Modifier',delete:'Supprimer'};

/* =====================================================================
   0. UTILITAIRES DE DROITS
   ===================================================================== */
function act(u,m,a){if(!u)return false;if(u.role==='admin')return true;try{initActions(u)}catch(e){}return !!(u.actions&&u.actions[m]&&u.actions[m][a])}
function setAct(u,m,o){try{initActions(u)}catch(e){}u.actions=u.actions||{};
  const r=Object.assign({view:false,add:false,edit:false,delete:false},u.actions[m]||{},o||{});
  if(r.add||r.edit||r.delete)r.view=true;u.actions[m]=r;
  u.perms=Array.isArray(u.perms)?u.perms:[];
  if(r.view&&!u.perms.includes(m))u.perms.push(m);if(!r.view)u.perms=u.perms.filter(x=>x!==m)}
const FULL={view:true,add:true,edit:true,delete:true},NONE={view:false,add:false,edit:false,delete:false};
function notify(L,msg){safe(()=>{const u0=ME();db.chat=db.chat||[];const ts=Date.now();
  L.forEach((u,i)=>{if(!u||(u0&&u.id===u0.id))return;db.chat.push({id:(typeof uid==='function'?uid():NID('ch')),ts:ts+i,date:T0(),r:0,egl:eg(),from:'u:'+(u0?u0.id:'sys'),to:'u:'+u.id,by:(u0&&u0.nom)||'Gegiss',txt:msg})});
  if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}

/* =====================================================================
   1. CATALOGUE DES DÉPARTEMENTS → MODULES DE PREMIER NIVEAU
   ===================================================================== */
const SPEC=[['secretariat','🗂️','Secrétariat'],['finance','💰','Finance'],['ecole','📖','École du Sabbat'],['developpement','🌱','Développement'],['gcv','🧭','G.C.V'],['minperso','🙋','Ministère personnel']];
/* V1.52 : Secrétariat et Finance sont des départements à part entière ; leur carte « besoins » reste celle de la V1.51 */
const SPEC_OWNCARD=['secretariat','finance'];
const BACK_DEPTS=`<div class=card style="padding:8px 12px"><button onclick="go('depts')">← Départements</button></div>`;
function depCat(){return (window.DEPS_CAT||[]).filter(d=>d&&d[0]).map(d=>({k:d[0],mod:'dep_'+d[0],icon:d[1]||'🗂️',nom:d[2]||d[0],desc:d[3]||''}))}
function units(){return [...SPEC.filter(s=>MODS.some(m=>m[0]===s[0])).map(s=>({k:s[0],mod:s[0],icon:s[1],nom:s[2],spec:true})),...depCat()]}
function unitByName(n){return units().find(x=>nz(x.nom)===nz(n))||null}
function deptNames(){const s=new Map();units().forEach(x=>s.set(nz(x.nom),x.nom));(db.depts||[]).filter(mine).forEach(d=>{if(d&&d.nom&&!s.has(nz(d.nom)))s.set(nz(d.nom),d.nom)});return [...s.values()].sort((a,b)=>a.localeCompare(b))}
const canon=n=>{const all=deptNames();return all.find(x=>nz(x)===nz(n))||String(n||'').trim()};

function depGroup(){let g=GR.find(x=>x[0]==='Départements');if(!g){const i=GR.findIndex(x=>x[0]==='Église');g=['Départements',[]];GR.splice(i>=0?i+1:1,0,g)}return g}
function depView(k){return function(){return '<div class=card><p class=mut>Ouverture du département…</p></div>'}}
function depPost(k,mod){return function(){const t=window.__v45tab;window.__v45tab=null;const p=window._dep;
  window._dep={k,tab:t||(p&&p.k===k&&p.tab)||'apercu',ch:null};safe(()=>window.depRender(),'depRender '+k)}}
function syncDepMods(){
  if(typeof MODS==='undefined'||typeof GR==='undefined')return;
  const g=depGroup();
  SPEC.forEach(([k])=>{if(k==='finance'||!MODS.some(m=>m[0]===k))return;GR.forEach(x=>{if(x!==g){const i=x[1].indexOf(k);if(i>=0)x[1].splice(i,1)}});if(!g[1].includes(k))g[1].push(k)});
  depCat().forEach(d=>{
    const m=MODS.find(x=>x[0]===d.mod);if(!m)MODS.push([d.mod,d.nom]);else m[1]=d.nom;
    if(!ALL.includes(d.mod))ALL.push(d.mod);IC[d.mod]=d.icon;if(!g[1].includes(d.mod))g[1].push(d.mod);
    safe(()=>{if(typeof DEF!=='undefined'&&Array.isArray(DEF.pasteur)&&!DEF.pasteur.includes(d.mod))DEF.pasteur.push(d.mod)},'DEF pasteur');
    if(!V[d.mod]||!V[d.mod].__v45){V[d.mod]=depView(d.k);V[d.mod].__v45=1}
    if(typeof P==='object'&&P&&(!P[d.mod]||!P[d.mod].__v45)){P[d.mod]=depPost(d.k,d.mod);P[d.mod].__v45=1}
  });
  /* plus aucun module masqué derrière « Départements » */
  if(Array.isArray(window.NAVHIDE)&&window.NAVHIDE.length)window.NAVHIDE.length=0;
}
syncDepMods();setTimeout(()=>safe(syncDepMods,'sync0'),700);setInterval(()=>safe(syncDepMods,'syncTick'),5000);

/* les vues spécialisées n'affichent plus « ← Départements » (évite un refus d'accès / un avertissement
   pour un utilisateur qui n'a pas le module Départements) */
SPEC.forEach(([k])=>{if(SPEC_OWNCARD.includes(k))return;const o=V[k];if(typeof o!=='function'||o.__v45b)return;const w=function(){let h=o.apply(this,arguments);
  if(typeof h==='string')h=h.split(BACK_DEPTS).join('');return besoinCardFor(k)+h};w.__v45b=1;V[k]=w});

/* « Départements » (registre des fiches) : la carte « Espaces des départements » disparaît, les espaces
   sont dans le menu */
safe(()=>{const o=V.depts;if(typeof o!=='function'||o.__v45)return;const w=function(){let h=o.apply(this,arguments);
  if(typeof h==='string')h=h.replace(/<div class=card><h3>🗂️ Espaces des départements<\/h3>[\s\S]*?<\/div><\/div>/,'');
  const L=units().filter(x=>{try{return can(x.mod)}catch(e){return false}});
  const info=`<div class=card><p class=mut style="margin:0">🗂️ Les espaces des départements sont désormais accessibles directement dans le menu, rubrique <b>« Départements »</b>${L.length?' : '+L.map(x=>`<a style="cursor:pointer;text-decoration:underline" onclick="go('${x.mod}')">${x.icon} ${E(x.nom)}</a>`).join(' · '):''}.${isAdm()?` <button type=button onclick="go('deptRights')">🛡️ Droits par département</button>`:''}</p></div>`;
  const lst=L.length?`<div class=card><h3>🏛️ Départements et ministères (espaces)</h3><div class=tw><table><tr><th>Département</th><th></th></tr>${L.map(x=>`<tr><td>${x.icon} ${E(x.nom)}</td><td><button type=button onclick="go('${x.mod}')">Ouvrir</button></td></tr>`).join('')}</table></div></div>`:'';
  return info+lst+h};w.__v45=1;V.depts=w},'wrap V.depts');

/* depOpen : ouvre le module du département (contrôle par les droits du module, plus par le rôle) */
safe(()=>{const o=window.depOpen;if(typeof o!=='function'||o.__v45)return;const w=function(k,tab){const mod='dep_'+k;
  if(!MODS.some(m=>m[0]===mod))return o.apply(this,arguments);
  if(!can(mod))return alert('⛔ Accès non autorisé à « '+lab(mod)+' ». Demandez à l’administrateur le droit « Consulter » sur ce département (Administration → Droits par département).');
  if(cur===mod){window._dep={k,tab:tab||'apercu',ch:null};return window.depRender()}
  window.__v45tab=tab||null;return go(mod)};w.__v45=1;window.depOpen=w},'wrap depOpen');

/* espace du département : bouton retour adapté + carte « Besoins du département » */
safe(()=>{const o=window.depRender;if(typeof o!=='function'||o.__v45)return;const w=function(){const r=o.apply(this,arguments);
  safe(()=>{const st=window._dep,m=G('main');if(!st||!m)return;
    if(!can('depts'))m.querySelectorAll('button').forEach(b=>{if((b.getAttribute('onclick')||'').replace(/\s/g,'')==="go('depts')"){b.setAttribute('onclick',"go('accueil')");b.textContent='← Accueil'}});
    else m.querySelectorAll('button').forEach(b=>{if((b.getAttribute('onclick')||'').replace(/\s/g,'')==="go('depts')")b.textContent='← Registre des départements'});
    if(G('v45bcard'))return;const card=besoinCardFor(st.k);if(!card)return;const first=m.querySelector(':scope > .card:nth-of-type(2)')||m.querySelector(':scope > .card');
    if(first)first.insertAdjacentHTML('afterend',card)},'depRender post');
  hideDenied();return r};w.__v45=1;window.depRender=w},'wrap depRender');

/* actions dans l'espace d'un département : Ajouter / Modifier / Supprimer réellement appliqués */
const GUARD={add:['depEvSave','depFinSave','dcEntrySave','dcEntryForm','dcTransferForm','chorSave'],edit:['depEvEtat'],delete:['depDel','dcEntryDel']};
const curDepMod=()=>{try{return typeof cur==='string'&&cur.indexOf('dep_')===0?cur:null}catch(e){return null}};
Object.keys(GUARD).forEach(a=>GUARD[a].forEach(f=>{const o=window[f];if(typeof o!=='function'||o.__v45)return;
  const w=function(){const m=curDepMod();if(m&&!isAdm()&&!act(ME(),m,a)){try{return denyAction(m,a)}catch(e){return alert('⛔ Action refusée.')}}return o.apply(this,arguments)};
  w.__v45=1;window[f]=w}));
function hideDenied(){safe(()=>{const m=curDepMod(),main=G('main');if(!m||!main||isAdm())return;const u=ME();
  Object.keys(GUARD).forEach(a=>{if(act(u,m,a))return;main.querySelectorAll('button[onclick]').forEach(b=>{const oc=(b.getAttribute('onclick')||'').trim();if(GUARD[a].some(f=>oc.indexOf(f+'(')===0))b.style.display='none'})})},'hide')}
let hdT=null;safe(()=>new MutationObserver(()=>{if(!curDepMod())return;clearTimeout(hdT);hdT=setTimeout(hideDenied,40)}).observe(document.body,{childList:true,subtree:true}),'observer');

/* =====================================================================
   2. PERMISSIONS : can() suit la matrice des droits pour « besoins » et les départements
   ===================================================================== */
function installCan(){const c=window.can;if(typeof c!=='function'||c.__v45)return;
  const w=function(m){const u=ME();if(!u)return c.apply(this,arguments);
    if(m==='besoins')return u.role==='admin'||act(u,'besoins','view');
    if(typeof m==='string'&&m.indexOf('dep_')===0)return u.role==='admin'||act(u,m,'view');
    if(m==='deptRights')return u.role==='admin';
    return c.apply(this,arguments)};
  w.__v45=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}
installCan();setInterval(()=>safe(installCan,'can'),3000);

/* Rôle « Départementaire » : « Demandes de besoin » fait désormais partie de ses modules par défaut */
safe(()=>{if(typeof DEF!=='undefined'&&DEF.departement&&!DEF.departement.includes('besoins'))DEF.departement.push('besoins')},'DEF');

/* Migration unique : on reproduit à l'identique les accès d'avant (rien ne disparaît pour personne),
   puis l'Admin affine dans « Droits par département ». */
function legacyDept(u,d){return null; /* aucun droit hérité du rôle */ const r=u.role;
  if(['pasteur','secretaire','tresorier'].includes(r))return {view:true,add:true,edit:true,delete:r!=='tresorier'};
  if(r==='departement'&&nz(u.dept)===nz(d.nom))return FULL;
  if(r==='ancien_sup'&&String(u.dept||'').split(',').some(x=>nz(x)===nz(d.nom)))return {view:true,add:false,edit:false,delete:false};
  if(['president_chorale','secretaire_chorale','tresorier_chorale','directeur_club','secretaire_club'].includes(r)&&nz(u.dept)===nz(d.nom))return {view:true,add:true,edit:false,delete:false};
  return null}
function migrate(){if(typeof db==='undefined'||!db||!Array.isArray(db.users))return;let ch=false;const cat=depCat();if(!cat.length)return;
  db.users.forEach(u=>{if(!u||u.role==='admin')return;
    if(!u.v45b){u.v45b=1;ch=true;if(false&&['pasteur','tresorier','departement','ancien_sup'].includes(u.role)&&!act(u,'besoins','view'))setAct(u,'besoins',u.role==='departement'?{view:true,add:true,edit:true,delete:true}:{view:true})}
    u.v45seen=Array.isArray(u.v45seen)?u.v45seen:[];
    cat.forEach(d=>{if(u.v45seen.includes(d.k))return;u.v45seen.push(d.k);ch=true;const r=legacyDept(u,d);if(r&&!act(u,d.mod,'view'))setAct(u,d.mod,r)});
  });
  if(ch)safe(()=>save(),'save mig')}
window.v45Migrate=migrate;setTimeout(()=>safe(migrate,'mig0'),900);setInterval(()=>safe(migrate,'migTick'),6000);

/* =====================================================================
   3. DEMANDES DE BESOIN — correctif du bouton et du circuit
   ===================================================================== */
function supList(u){return String((u&&u.dept)||'').split(',').map(s=>s.trim()).filter(Boolean)}
function supsFor(dept){return (db.users||[]).filter(u=>u&&!u.blocked&&u.role==='ancien_sup'&&nz(u.eglise||eg())===nz(eg())&&supList(u).some(d=>nz(d)===nz(dept)))}
function respOf(name){return (db.depts||[]).find(d=>mine(d)&&nz(d.nom)===nz(name))||null}
/* départements pour lesquels l'utilisateur peut exprimer un besoin */
function myBesoinDepts(u){u=u||ME();if(!u)return [];const out=new Map(),add=n=>{n=canon(n);if(n)out.set(nz(n),n)};
  if(u.role==='admin'){deptNames().forEach(add);return [...out.values()]}
  (db.depts||[]).filter(mine).forEach(d=>{if((d.respId&&nz(d.respId)===nz(u.id))||(d.resp&&nz(d.resp)===nz(u.nom)))add(d.nom)});
  if(u.role!=='ancien_sup')supList(u).forEach(add);
  (u.besoinDepts||[]).forEach(add);
  return [...out.values()].sort((a,b)=>a.localeCompare(b))}
window.v45MyBesoinDepts=myBesoinDepts;
const canSend=()=>{const u=ME();return !!u&&act(u,'besoins','add')&&myBesoinDepts(u).length>0};
const canSendFor=n=>{const u=ME();return !!u&&act(u,'besoins','add')&&myBesoinDepts(u).some(x=>nz(x)===nz(n))};
function statLine(dept){const L=AR('besoins').filter(b=>mine(b)&&(!dept||nz(b.dept)===nz(dept))&&(isAdm()||b.par===(ME()||{}).id||myBesoinDepts().some(x=>nz(x)===nz(b.dept))));
  const c=s=>L.filter(b=>b.statut===s).length;return {n:L.length,ancien:c('Ancien')+c('Precisions'),treso:c('Tresorerie'),rej:c('Rejete')}}
/* carte réutilisable « Besoins du département » */
function besoinCardFor(keyOrName){const un=units().find(x=>x.k===keyOrName||x.mod===keyOrName);const name=un?un.nom:canon(keyOrName);
  if(!name||!canSendFor(name))return '';const s=statLine(name),sups=supsFor(name);
  return `<div class=card id=v45bcard><div class=row><h3 style="margin:0">🧾 Besoins — ${E(name)}</h3><div class=row style="gap:6px;flex-wrap:wrap"><button class=pri type=button onclick="besoinForm('${E(name).replace(/'/g,'&#39;')}')">📨 Exprimer un besoin</button><button type=button onclick="go('besoins')">📋 Suivre mes demandes${s.n?' ('+s.n+')':''}</button></div></div>
  <p class=mut style="margin:6px 0 0"><small>${sups.length?'Destinataire : Ancien Superviseur '+E(sups.map(u=>u.nom).join(', ')):'⚠️ Aucun Ancien Superviseur n’est assigné à ce département : vos demandes seront signalées à l’administrateur.'}${s.n?' · En attente de l’Ancien : '+s.ancien+' · Trésorerie : '+s.treso+' · Rejetées : '+s.rej:''}</small></p></div>`}
window.v45BesoinCard=besoinCardFor;

const PRIOS=['Normale','Urgente','Très urgente'];
window.besoinForm=function(pre){const u=ME();if(!u)return;
  if(!act(u,'besoins','add'))return alert('⛔ Le droit « Ajouter » du module « Demandes de besoin » ne vous est pas accordé.\nL’administrateur peut l’activer dans Utilisateurs (droits détaillés) ou dans Administration → Droits par département (colonne « Exprimer des besoins »).');
  const DL=myBesoinDepts(u);
  if(!DL.length)return alert('Aucun département n’est rattaché à votre compte.\nL’administrateur doit renseigner le champ « Département » de votre compte ou cocher « Exprimer des besoins » pour vous dans Administration → Droits par département.');
  if(cur!=='besoins')go('besoins');
  const sel=pre&&DL.find(x=>nz(x)===nz(pre))||DL[0];
  G('main').innerHTML=`<div class=card><h3>🧾 Envoyer une demande de besoin</h3>
  <label>Nom du Directeur</label><input id=bs_dir value="${E(u.nom||'')}">
  <label>Département</label><select id=bs_dept onchange="v45bsDest()">${DL.map(d=>`<option value="${E(d)}"${d===sel?' selected':''}>${E(d)}</option>`).join('')}</select>
  <p id=v45dest class=mut style="margin:4px 0"></p>
  <label>Motif</label><input id=bs_motif maxlength=150 placeholder="Ex. Achat de matériel de sonorisation">
  <label>Description détaillée</label><textarea id=bs_desc rows=4 maxlength=1500></textarea>
  <div class=v30r><div><label>Montant demandé</label><input id=bs_mt type=number min=0 step=0.01></div><div><label>Devise</label><select id=bs_dev>${(window.DEV||['USD','CDF','EUR']).map(d=>`<option>${E(d)}</option>`).join('')}</select></div></div>
  <label>Rubrique budgétaire</label><input id=bs_rub maxlength=120 placeholder="Ex. Musique — Sonorisation">
  <label>Source de financement souhaitée</label><select id=bs_src><option>Caisse</option><option>Banque</option><option>Autre</option></select>
  <div class=v30r><div><label>Date de la demande</label><input id=bs_date type=date value="${T0()}"></div><div><label>Niveau de priorité</label><select id=bs_prio>${PRIOS.map(p=>`<option>${p}</option>`).join('')}</select></div></div>
  <label>Pièce jointe (facultatif, image ou PDF, 1,5 Mo max)</label><input id=bs_piece type=file accept="image/*,.pdf">
  <label>Observations</label><textarea id=bs_obs rows=2 maxlength=600></textarea>
  <p id=bs_err class=err></p>
  <div class=row style="margin-top:8px"><button class=pri type=button onclick="besoinSend()">📨 Envoyer à l’Ancien Superviseur</button><button type=button onclick="go('besoins')">Annuler</button></div></div>`;
  window.v45bsDest();scrollTo(0,0)};
window.v45bsDest=function(){const d=(G('bs_dept')||{}).value,p=G('v45dest');if(!p)return;const s=supsFor(d);
  p.innerHTML=s.length?'<small>➡️ Sera transmise à : <b>'+E(s.map(u=>u.nom).join(', '))+'</b> (Ancien Superviseur)</small>':'<small style="color:#b3372f">⚠️ Aucun Ancien Superviseur assigné à « '+E(d)+' ». La demande sera enregistrée et l’administrateur sera alerté.</small>'};
safe(()=>{const o=window.besoinSend;if(typeof o!=='function'||o.__v45)return;const w=function(){const u=ME();
  if(!act(u,'besoins','add'))return alert('⛔ Droit « Ajouter » non accordé pour « Demandes de besoin ».');
  const dept=(G('bs_dept')||{}).value;if(!myBesoinDepts(u).some(x=>nz(x)===nz(dept)))return alert('⛔ Vous ne pouvez pas envoyer de demande pour ce département.');
  const sups=supsFor(dept),n0=AR('besoins').length;const r=o.apply(this,arguments);
  if(!sups.length){let tries=0;const chk=()=>{const L=AR('besoins');if(L.length>n0){const b=L[L.length-1];
      const adm=(db.users||[]).filter(x=>x&&!x.blocked&&(x.role==='admin'||(x.role==='pasteur'&&nz(x.eglise||eg())===nz(eg()))));
      notify(adm,'⚠️ Demande de besoin « '+b.ref+' » ('+b.dept+') bloquée : aucun Ancien Superviseur n’est assigné à ce département. Assignez-en un dans Administration → Droits par département.');
      try{log('Demande de besoin '+b.ref+' : aucun Ancien Superviseur assigné ('+b.dept+') — administrateur alerté')}catch(e){}safe(()=>save(),'s')}
    else if(++tries<30)setTimeout(chk,100)};chk()}
  return r};w.__v45=1;window.besoinSend=w},'wrap besoinSend');

/* annulation par l'auteur (droit « Supprimer ») tant que l'Ancien n'a pas statué */
window.v45BesoinCancel=function(id){const u=ME(),L=AR('besoins'),i=L.findIndex(x=>x.id===id);if(i<0||!u)return;const b=L[i];
  if(b.par!==u.id&&!isAdm())return;if(!act(u,'besoins','delete'))return alert('⛔ Droit « Supprimer » non accordé pour « Demandes de besoin ».');
  if(!['Ancien','Precisions'].includes(b.statut))return alert('Cette demande a déjà été traitée : elle ne peut plus être annulée.');
  if(!confirm('Annuler la demande « '+b.ref+' » ?'))return;L.splice(i,1);notify(supsFor(b.dept),'↩️ La demande « '+b.ref+' » ('+b.dept+') a été annulée par '+u.nom+'.');
  try{log('Demande de besoin annulée : '+b.ref)}catch(e){}save();go('besoins')};

/* liste filtrée + bouton corrigé */
function visible(b,u){if(!u)return false;if(u.role==='admin'||u.sup||u.canValidate||['pasteur','tresorier'].includes(u.role))return true;
  if(b.par===u.id)return true;if(u.role==='ancien_sup')return supList(u).some(d=>nz(d)===nz(b.dept));
  return myBesoinDepts(u).some(d=>nz(d)===nz(b.dept))}
safe(()=>{const o=V.besoins;if(typeof o!=='function'||o.__v45)return;const w=function(){const u=ME(),all=AR('besoins');let h;
  db.besoins=all.filter(b=>visible(b,u));try{h=o.apply(this,arguments)}finally{db.besoins=all}
  if(typeof h!=='string')return h;
  h=h.split('<button class=pri type=button onclick="besoinForm()">📨 Envoyer une demande de besoin</button>').join('');
  const DL=myBesoinDepts(u);
  const btn=canSend()?'<button class=pri type=button onclick="besoinForm()">📨 Envoyer une demande de besoin</button>':'';
  h=h.replace('<h3>🧾 Demandes de besoin</h3>','<h3>🧾 Demandes de besoin</h3>'+btn);
  const hint=act(u,'besoins','add')?(DL.length?`<p class=mut><small>Vos départements : ${E(DL.join(', '))}</small></p>`:'<p class=mut><small>ℹ️ Aucun département n’est rattaché à votre compte : demandez à l’administrateur de vous en attribuer un pour pouvoir envoyer une demande.</small></p>'):'';
  h=h.replace('(circuit de validation des sorties inchangé).</p>','(circuit de validation des sorties inchangé).</p>'+hint);
  if(act(u,'besoins','delete'))all.filter(b=>mine(b)&&(b.par===u.id||u.role==='admin')&&['Ancien','Precisions'].includes(b.statut)).forEach(b=>{
    const key='<b>'+E(b.ref)+' — ';let i=h.indexOf(key);while(i>=0){const j=h.indexOf('</div>',i);if(j<0)break;
      h=h.slice(0,j)+`<button type=button class=ko style="margin-left:6px" onclick="v45BesoinCancel('${E(b.id)}')">↩️ Annuler</button>`+h.slice(j);i=h.indexOf(key,j+60)}});
  return h};w.__v45=1;V.besoins=w},'wrap V.besoins');

/* bouton dans les environnements utilisateurs : Mon département, Ma classe, Chorale, Accueil */
[['mondept',()=>{try{return String(ME().dept||'')}catch(e){return ''}}],['maclasse',()=>{try{return String(ME().dept||'')}catch(e){return ''}}],['chorale',()=>{try{return String(ME().dept||'')}catch(e){return ''}}]].forEach(([k,f])=>{
  const o=V[k];if(typeof o!=='function'||o.__v45)return;const w=function(){const h=o.apply(this,arguments);let c='';safe(()=>{c=besoinCardFor(f())},'card '+k);return c+h};w.__v45=1;V[k]=w});
safe(()=>{const o=V.accueil;if(typeof o!=='function'||o.__v45)return;const w=function(){let h=o.apply(this,arguments);
  safe(()=>{const u=ME();if(!u||u.role==='admin'||!canSend())return;const DL=myBesoinDepts(u),s=statLine('');
    const sp=units().filter(x=>DL.some(n=>nz(n)===nz(x.nom))&&can(x.mod));
    h=`<div class=card id=v45home><h3>🏛️ Mon espace département — ${E(DL.join(', '))}</h3><div class=row style="gap:6px;flex-wrap:wrap;justify-content:flex-start">
    ${sp.map(x=>`<button type=button onclick="go('${x.mod}')">${x.icon} ${E(x.nom)}</button>`).join('')}
    <button class=pri type=button onclick="besoinForm()">📨 Exprimer un besoin</button><button type=button onclick="go('besoins')">🧾 Mes demandes${s.n?' ('+s.n+')':''}</button></div>
    ${s.n?`<p class=mut style="margin:6px 0 0"><small>En attente de l’Ancien : ${s.ancien} · À la Trésorerie : ${s.treso} · Rejetées : ${s.rej}</small></p>`:''}</div>`+h},'home');
  return h};w.__v45=1;V.accueil=w},'wrap V.accueil');

/* =====================================================================
   4. FORMULAIRE UTILISATEUR : matrice groupée, synchronisation, rattachement automatique
   ===================================================================== */
window.actionMatrix=function(u){initActions(u);const used=new Set();
  const groups=GR.map(g=>[g[0],g[1].filter(m=>ALL.includes(m)&&!used.has(m)&&(used.add(m),true))]).filter(g=>g[1].length);
  const rest=ALL.filter(m=>!used.has(m));if(rest.length)groups.push(['Autres modules',rest]);
  const row=m=>{const a=u.actions[m]||{},second=m==='enseign'?'Publier':'Ajouter';let L='';try{L=lab(m)}catch(e){L=m}
    return `<tr data-v45l="${E(nz(L))}"><td>${(IC&&IC[m])||''} ${E(L)}</td>${ACTS.map(x=>`<td><input type=checkbox class=act_${x} data-mod="${m}" data-act="${x}"${a[x]?' checked':''} onchange="v45ck(this)">${x==='add'?' <small>'+second+'</small>':''}</td>`).join('')}<td><input type=checkbox class=v45row title="Tout / rien pour ce module" onchange="v45rowAll(this)"${ACTS.every(x=>a[x])?' checked':''}></td></tr>`};
  return `<input type=search id=v45mxq placeholder="🔍 Filtrer les modules…" oninput="v45mxFilter(this.value)" style="width:100%;margin:6px 0">
  <div class=tw><table id=v45mx><tr><th>Module</th><th>Consulter</th><th>Ajouter / Publier</th><th>Modifier</th><th>Supprimer</th><th>Tout</th></tr>
  ${groups.map(([g,L])=>`<tbody><tr class=v45gh><th colspan=6 style="text-align:left;background:var(--bg2,#eef2f7)">${E(g)} <button type=button style="padding:2px 8px;margin-left:8px" onclick="v45grp(this,1)">Tout accorder</button><button type=button style="padding:2px 8px" onclick="v45grp(this,0)">Tout retirer</button><button type=button style="padding:2px 8px" onclick="v45grp(this,2)">Lecture seule</button></th></tr>${L.map(row).join('')}</tbody>`).join('')}
  </table></div>`};
const syncPm=mod=>{const v=document.querySelector(`.act_view[data-mod="${mod}"]`),p=document.querySelector(`.pm[value="${mod}"]`);if(v&&p)p.checked=v.checked};
window.v45ck=function(c){const m=c.dataset.mod,a=c.dataset.act;
  if(a!=='view'&&c.checked&&m!=='enseign'){const v=document.querySelector(`.act_view[data-mod="${m}"]`);if(v)v.checked=true}
  if(a==='view'&&!c.checked&&m!=='enseign')['add','edit','delete'].forEach(x=>{const y=document.querySelector(`.act_${x}[data-mod="${m}"]`);if(y)y.checked=false});
  const tr=c.closest('tr'),all=tr&&tr.querySelector('.v45row');if(all)all.checked=ACTS.every(x=>{const y=tr.querySelector(`.act_${x}`);return y&&y.checked});syncPm(m)};
window.v45rowAll=function(c){const tr=c.closest('tr');tr.querySelectorAll('[data-mod]').forEach(x=>x.checked=c.checked);const f=tr.querySelector('[data-mod]');if(f)syncPm(f.dataset.mod)};
window.v45grp=function(b,mode){const tb=b.closest('tbody');tb.querySelectorAll('tr').forEach(tr=>{if(tr.style.display==='none')return;
  tr.querySelectorAll('[data-mod]').forEach(x=>x.checked=mode===1||(mode===2&&x.dataset.act==='view'));const r=tr.querySelector('.v45row');if(r)r.checked=mode===1;const f=tr.querySelector('[data-mod]');if(f)syncPm(f.dataset.mod)})};
window.v45mxFilter=function(q){q=nz(q);document.querySelectorAll('#v45mx tr[data-v45l]').forEach(tr=>tr.style.display=!q||tr.dataset.v45l.includes(q)?'':'none')};
/* case « Autorisations » cochée ⇒ la ligne de la matrice suit (c'était la cause n°2 du bug : seule la
   matrice est lue par can()) */
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('pm'))return;const m=t.value;
  document.querySelectorAll(`[data-mod="${m}"]`).forEach(x=>x.checked=t.checked);
  const v=document.querySelector(`.act_view[data-mod="${m}"]`),r=v&&v.closest('tr')&&v.closest('tr').querySelector('.v45row');if(r)r.checked=t.checked});
/* correctif : le département d'un compte disparaissait à la modification quand il n'avait pas encore de
   fiche dans « Départements » (la liste déroulante ne le proposait pas → champ vidé à l'enregistrement) */
function keepDept(val){const s=G('f_dept');if(!s||s.tagName!=='SELECT'||!val)return;
  if(![...s.options].some(o=>o.value===val)){const op=document.createElement('option');op.value=val;op.textContent=val;s.appendChild(op)}s.value=val;s.dataset.cur=val}
safe(()=>{const o=window.userDeptFill;if(typeof o!=='function'||o.__v45)return;const w=function(){const s=G('f_dept'),c=s&&s.dataset.cur;const r=o.apply(this,arguments);if(c)keepDept(c);return r};w.__v45=1;window.userDeptFill=w},'wrap userDeptFill');
safe(()=>{const o=window.frmU;if(typeof o!=='function'||o.__v45)return;const w=function(id){const r=o.apply(this,arguments);
  safe(()=>{const u=id&&(db.users||[]).find(x=>x.id===id);if(u&&u.dept)keepDept(u.dept);
    const pm=document.querySelector('.pm[value="deptRights"]');if(pm&&pm.closest('label'))pm.closest('label').remove()},'frmU dept');
  safe(()=>{const d=G('f_dept');if(d&&!G('v45dn')){d.insertAdjacentHTML('afterend','<p id=v45dn class=mut><small>Le département choisi donne automatiquement accès à son espace et au bouton « Exprimer un besoin » (rôle Départementaire). Affinez ensuite dans <a style="cursor:pointer;text-decoration:underline" onclick="go(\'deptRights\')">🛡️ Droits par département</a>.</small></p>')}},'frmU note');
  return r};w.__v45=1;window.frmU=w},'wrap frmU');
safe(()=>{const o=window.svU;if(typeof o!=='function'||o.__v45)return;const w=function(id){
  const login=((G('f_login')||{}).value||'').trim(),newRole=(G('f_role')||{}).value,newDept=(G('f_dept')||{}).value||'';
  const old=id?JSON.parse(JSON.stringify((db.users||[]).find(x=>x.id===id)||{})):null;
  const r=o.apply(this,arguments);
  safe(()=>{const u=id?(db.users||[]).find(x=>x.id===id):(db.users||[]).find(x=>String(x.login||'').toLowerCase()===login.toLowerCase());if(!u||u.role!==newRole)return;
    let ch=false;
    /* l'Ancien Superviseur garde sa liste de départements supervisés (le champ du formulaire n'en accepte qu'un) */
    if(u.role==='ancien_sup'&&old&&old.role==='ancien_sup'&&supList(old).length>1){const L=supList(old);if(newDept&&!L.some(x=>nz(x)===nz(newDept)))L.push(newDept);u.dept=L.join(', ');ch=true}
    if(u.role==='departement'&&u.dept&&(!old||nz(old.dept)!==nz(u.dept)||old.role!=='departement')){
      const nu=unitByName(u.dept);if(nu){setAct(u,nu.mod,FULL);ch=true}
      if(old&&old.dept&&nz(old.dept)!==nz(u.dept)){const ou=unitByName(old.dept);if(ou&&ou.mod.indexOf('dep_')===0){setAct(u,ou.mod,NONE);ch=true}}
      if(!act(u,'besoins','add')){setAct(u,'besoins',{view:true,add:true,edit:true});ch=true}}
    u.v45b=1;u.v45seen=depCat().map(d=>d.k);
    if(ch){try{log('Droits départementaux mis à jour automatiquement : '+u.nom)}catch(e){}save()}},'svU post');
  return r};w.__v45=1;window.svU=w},'wrap svU');

/* modification d'un rôle : proposer de l'appliquer aux utilisateurs qui ont déjà ce rôle */
safe(()=>{const o=window.svRole;if(typeof o!=='function'||o.__v45)return;const w=function(key){
  const before=key?((roleList().find(r=>r.key===key)||{}).perms||[]).slice():null;const r=o.apply(this,arguments);
  safe(()=>{if(!key)return;const after=(roleList().find(x=>x.key===key)||{}).perms||[];const add=after.filter(x=>!before.includes(x)),rem=before.filter(x=>!after.includes(x));
    const US=(db.users||[]).filter(u=>u.role===key&&u.role!=='admin');if(!(add.length||rem.length)||!US.length)return;
    const L=m=>{try{return lab(m)}catch(e){return m}};
    if(!confirm('Appliquer cette modification aux '+US.length+' utilisateur(s) ayant déjà le rôle « '+roleLabel(key)+' » ?\n\n'+(add.length?'➕ Ajout : '+add.map(L).join(', ')+'\n':'')+(rem.length?'➖ Retrait : '+rem.map(L).join(', '):'')))return;
    US.forEach(u=>{add.forEach(m=>setAct(u,m,FULL));rem.forEach(m=>setAct(u,m,NONE))});
    try{log('Rôle « '+roleLabel(key)+' » appliqué à '+US.length+' utilisateur(s)')}catch(e){}save();go('roles')},'svRole post');
  return r};w.__v45=1;window.svRole=w},'wrap svRole');

/* =====================================================================
   5. ADMINISTRATION → « Droits par département »
   ===================================================================== */
safe(()=>{if(!MODS.some(m=>m[0]==='deptRights'))MODS.push(['deptRights','Droits par département']);IC.deptRights='🛡️';
  const g=GR.find(x=>x[0]==='Administration');if(g&&!g[1].includes('deptRights')){const i=g[1].indexOf('roles');g[1].splice(i>=0?i+1:g[1].length,0,'deptRights')}},'reg deptRights');
const drUsers=()=>{const e=eg();return (db.users||[]).filter(u=>u&&u.role!=='admin'&&(!e||!u.eglise||nz(u.eglise)===nz(e))).sort((a,b)=>String(a.nom||'').localeCompare(String(b.nom||'')))};
const PRESETS={aucun:NONE,lecture:{view:true,add:false,edit:false,delete:false},contrib:{view:true,add:true,edit:false,delete:false},complet:FULL};
V.deptRights=function(){if(!isAdm())return '<div class=card><p class=mut>Réservé à l’administrateur.</p></div>';
  const U=units();if(!U.length)return '<div class=card><p class=mut>Aucun département enregistré.</p></div>';
  let sel=window.__v45dr;if(!U.some(x=>x.mod===sel))sel=window.__v45dr=U[0].mod;const un=U.find(x=>x.mod===sel);
  const users=drUsers(),rec=respOf(un.nom),sups=supsFor(un.nom);
  const rows=users.map(u=>{initActions(u);const a=u.actions[un.mod]||{},bd=act(u,'besoins','add')&&myBesoinDepts(u).some(x=>nz(x)===nz(un.nom)),isResp=!!(rec&&((rec.respId&&nz(rec.respId)===nz(u.id))||(!rec.respId&&rec.resp&&nz(rec.resp)===nz(u.nom)))),isSupv=u.role==='ancien_sup'&&supList(u).some(x=>nz(x)===nz(un.nom));
    return `<tr data-uid="${E(u.id)}" data-v45l="${E(nz(u.nom+' '+roleLabel(u.role)))}"${u.blocked?' style="opacity:.55"':''}><td><b>${E(u.nom)}</b><br><small class=mut>${E(roleLabel(u.role))}${u.dept?' · '+E(u.dept):''}${u.blocked?' · bloqué':''}</small></td>
    <td><select class=v45pre onchange="v45drPreset(this)"><option value="">—</option><option value=aucun>Aucun</option><option value=lecture>Lecture</option><option value=contrib>Contributeur</option><option value=complet>Complet</option></select></td>
    ${ACTS.map(x=>`<td><input type=checkbox class="v45d_${x}" ${a[x]?'checked':''} onchange="v45drCk(this)"></td>`).join('')}
    <td><input type=checkbox class=v45d_bes ${bd?'checked':''} onchange="v45drCk(this)"></td>
    <td><input type=radio name=v45resp class=v45d_resp value="${E(u.id)}" ${isResp?'checked':''}></td>
    <td>${u.role==='ancien_sup'?`<input type=checkbox class=v45d_sup ${isSupv?'checked':''}>`:'<small class=mut>—</small>'}</td></tr>`}).join('');
  const ov=U.map(x=>{const n=users.filter(u=>act(u,x.mod,'view')).length,r=respOf(x.nom),s=supsFor(x.nom),b=users.filter(u=>act(u,'besoins','add')&&myBesoinDepts(u).some(d=>nz(d)===nz(x.nom))).length;
    return `<tr${x.mod===sel?' style="background:var(--bg2,#eef2f7)"':''}><td><a style="cursor:pointer" onclick="v45drPick('${x.mod}')">${x.icon} ${E(x.nom)}</a></td><td>${n}</td><td>${r&&r.resp?E(r.resp):'<span style="color:#b3372f">—</span>'}</td><td>${s.length?E(s.map(u=>u.nom).join(', ')):'<span style="color:#b3372f">⚠️ aucun</span>'}</td><td>${b}</td></tr>`}).join('');
  return `<div class=card><h2>🛡️ Droits par département</h2><p class=mut>Choisissez un département, puis attribuez précisément à chaque utilisateur de l’église « ${E(eg()||'toutes')} » : consultation, ajout, modification, suppression dans l’espace du département, droit d’exprimer des besoins, responsable du département et Ancien Superviseur (destinataire des demandes de besoin).</p>
  <label>Département</label><select id=v45drSel onchange="v45drPick(this.value)">${U.map(x=>`<option value="${x.mod}"${x.mod===sel?' selected':''}>${x.icon} ${E(x.nom)}</option>`).join('')}</select>
  <p style="margin:8px 0">${rec&&rec.resp?'👤 Responsable : <b>'+E(rec.resp)+'</b>':'<span style="color:#b3372f">👤 Aucun responsable désigné</span>'} · ${sups.length?'👴 Ancien(s) superviseur(s) : <b>'+E(sups.map(u=>u.nom).join(', '))+'</b>':'<span style="color:#b3372f">⚠️ Aucun Ancien Superviseur : les demandes de besoin de ce département resteraient bloquées.</span>'}</p>
  <input type=search placeholder="🔍 Filtrer les utilisateurs…" oninput="v45drFilter(this.value)" style="width:100%;margin:4px 0 8px">
  ${users.length?`<div class=tw><table id=v45dr><tr><th>Utilisateur</th><th>Profil rapide</th>${ACTS.map(x=>`<th>${ACTL[x]}<br><input type=checkbox title="Tout cocher" onchange="v45drCol('${x}',this.checked)"></th>`).join('')}<th>Exprimer des besoins<br><input type=checkbox title="Tout cocher" onchange="v45drCol('bes',this.checked)"></th><th>Responsable</th><th>Ancien superviseur</th></tr>${rows}</table></div>
  <div class=row style="margin-top:10px;gap:6px;justify-content:flex-start"><button class=pri type=button onclick="v45drSave()">💾 Enregistrer les droits de « ${E(un.nom)} »</button><button type=button onclick="go('deptRights')">Annuler</button><button type=button onclick="v45drClearResp()">Retirer le responsable</button></div>`:'<p class=mut>Aucun utilisateur dans cette église. Créez d’abord les comptes dans Utilisateurs.</p>'}
  <p class=mut><small>« Exprimer des besoins » accorde aussi automatiquement Consulter + Ajouter sur le module « Demandes de besoin ». La colonne « Ancien superviseur » n’est active que pour les comptes ayant le rôle Ancien Superviseur.</small></p></div>
  <div class=card><h3>📋 Vue d’ensemble</h3><div class=tw><table><tr><th>Département</th><th>Utilisateurs ayant accès</th><th>Responsable</th><th>Ancien superviseur</th><th>Peuvent exprimer des besoins</th></tr>${ov}</table></div></div>`};
window.v45drPick=function(m){window.__v45dr=m;window.__v45clr=false;go('deptRights')};
window.v45drFilter=function(q){q=nz(q);document.querySelectorAll('#v45dr tr[data-uid]').forEach(tr=>tr.style.display=!q||tr.dataset.v45l.includes(q)?'':'none')};
window.v45drCk=function(c){const tr=c.closest('tr');if(/v45d_(add|edit|delete|bes)/.test(c.className)&&c.checked){const v=tr.querySelector('.v45d_view');if(v)v.checked=true}
  if(c.classList.contains('v45d_view')&&!c.checked)['add','edit','delete','bes'].forEach(x=>{const y=tr.querySelector('.v45d_'+x);if(y)y.checked=false})};
window.v45drPreset=function(s){const p=PRESETS[s.value];if(!p)return;const tr=s.closest('tr');ACTS.forEach(x=>{const y=tr.querySelector('.v45d_'+x);if(y)y.checked=!!p[x]});
  const b=tr.querySelector('.v45d_bes');if(b){if(s.value==='aucun'||s.value==='lecture')b.checked=false;else if(s.value==='complet')b.checked=true}s.value=''};
window.v45drCol=function(x,on){document.querySelectorAll('#v45dr tr[data-uid]').forEach(tr=>{if(tr.style.display==='none')return;const y=tr.querySelector('.v45d_'+x);if(y){y.checked=on;window.v45drCk(y)}})};
window.v45drClearResp=function(){document.querySelectorAll('.v45d_resp').forEach(r=>r.checked=false);window.__v45clr=true};
window.v45drSave=function(){if(!isAdm())return;const un=units().find(x=>x.mod===window.__v45dr);if(!un)return;let n=0;
  document.querySelectorAll('#v45dr tr[data-uid]').forEach(tr=>{const u=(db.users||[]).find(x=>x.id===tr.dataset.uid);if(!u)return;
    const q=c=>{const y=tr.querySelector('.v45d_'+c);return !!(y&&y.checked)};
    const before=JSON.stringify([u.actions&&u.actions[un.mod],u.besoinDepts,u.dept]);
    setAct(u,un.mod,{view:q('view'),add:q('add'),edit:q('edit'),delete:q('delete')});
    let L=(u.besoinDepts||[]).filter(x=>nz(x)!==nz(un.nom));u.besoinNo=(u.besoinNo||[]).filter(x=>nz(x)!==nz(un.nom));
    if(q('bes')){L.push(un.nom);if(!act(u,'besoins','add'))setAct(u,'besoins',{view:true,add:true})}
    u.besoinDepts=L;
    if(!q('bes')&&_mbd(u).some(x=>nz(x)===nz(un.nom)))u.besoinNo.push(un.nom); /* rattaché par son compte ou comme responsable : le décochage est respecté */
    if(u.role==='ancien_sup'){const S=supList(u).filter(x=>nz(x)!==nz(un.nom));if(q('sup'))S.push(un.nom);u.dept=S.join(', ')}
    if(before!==JSON.stringify([u.actions&&u.actions[un.mod],u.besoinDepts,u.dept]))n++});
  const rr=document.querySelector('.v45d_resp:checked');let rec=respOf(un.nom);
  if(rr){const u=(db.users||[]).find(x=>x.id===rr.value);if(u){if(!rec){rec={id:(typeof uid==='function'?uid():NID('d')),nom:un.nom,egl:eg()};AR('depts').push(rec)}if(rec.respId!==u.id){rec.resp=u.nom;rec.respId=u.id;n++}}}
  else if(window.__v45clr&&rec&&(rec.resp||rec.respId)){rec.resp='';rec.respId='';n++}
  window.__v45clr=false;
  try{log('Droits par département modifiés : '+un.nom+' ('+n+' changement(s))')}catch(e){}save();
  try{toast('✅','Droits enregistrés',un.nom+' : '+n+' modification(s)',()=>{})}catch(e){alert('✅ Droits enregistrés.')}go('deptRights')};
/* « besoinNo » : l'admin peut retirer le droit d'exprimer des besoins même si le département figure sur le compte */
const _mbd=myBesoinDepts;myBesoinDepts=function(u){u=u||ME();const L=_mbd(u);if(!u||u.role==='admin'||!Array.isArray(u.besoinNo)||!u.besoinNo.length)return L;
  return L.filter(n=>!(u.besoinNo.some(x=>nz(x)===nz(n))&&!(u.besoinDepts||[]).some(x=>nz(x)===nz(n))))};
window.v45MyBesoinDepts=myBesoinDepts;

/* raccourcis depuis Rôles et Utilisateurs */
['roles','users'].forEach(k=>{const o=V[k];if(typeof o!=='function'||o.__v45)return;const w=function(){const h=o.apply(this,arguments);
  return (isAdm()?`<div class=card style="padding:10px 14px"><div class=row><span>🛡️ Attribuer les accès département par département (consultation, ajout, modification, suppression, besoins, responsable, Ancien superviseur).</span><button class=pri type=button onclick="go('deptRights')">Droits par département</button></div></div>`:'')+h};w.__v45=1;V[k]=w});
})();

