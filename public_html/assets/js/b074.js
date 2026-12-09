
/* GEGISS V1.51 — bloc ajouté après la V1.50 et après le module « Gestion des cultes » repris de la V1.46.
   1. Gestion des cultes : le module V1.46 remplace l'ancien écran « Gestion du culte » (l'ancien écran n'est plus
      accessible ; ses données sont conservées et reprises dans le nouveau module, sans doublon).
      Bulletin détaillé du Sabbat (École du Sabbat / 2e Service) intégré proprement dans le formulaire.
   2. Verrouillage financier : Finance, Dépenses / Sorties, Budget & suivi financier, Statistiques finance —
      accès réservé aux rôles habilités, lecture seule pour les rôles de contrôle, ré-authentification et
      verrouillage automatique, journal d'audit.
   3. « Exprimer un besoin » / « Suivre mes demandes » dans Secrétariat, Finance et Gestion des biens.
   4. Tableau de bord : la ligne des soldes de trésorerie passe en 2e place, la bannière d'accueil en 1re. */
(function(){'use strict';
if(window.__v51)return;window.__v51=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=(f,l,d)=>{try{return f()}catch(e){try{console.warn('v51 '+(l||''),e)}catch(x){}return d}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const SAVE=()=>{try{save();return true}catch(e){return false}};
const LOG=t=>{try{log(t)}catch(e){}};
const AUD=(a,t,c)=>{try{if(typeof window.v50AuditNote==='function')window.v50AuditNote(a,t,c)}catch(e){}};
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const clip=(s,n)=>String(s==null?'':s).trim().slice(0,n||200);
const nid=p=>(p||'v51')+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const isAdm=()=>{const u=ME();return !!(u&&u.role==='admin')};
const ROLE=()=>{const u=ME();return u?String(u.role||''):''};
const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const SET=()=>{db.set=db.set||{};return db.set};
const css=document.createElement('style');css.textContent=`
.v51lock{text-align:center;padding:26px 12px}.v51lock>div{font-size:46px}.v51lock h2{margin:6px 0}
.v51lock input{max-width:320px;margin:8px auto;display:block}.v51ro{background:#fff7e0;border:1px solid #e6c766;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:14px}
.v51blk{opacity:.45;cursor:not-allowed!important}
.v51tb td,.v51tb th{padding:6px 8px;border-bottom:1px solid rgba(120,140,150,.2);text-align:left}.v51tb select{min-width:150px}
#v51Bulletin h4{margin:0 0 6px}`;document.head.appendChild(css);

/* =====================================================================
   1. GESTION DES CULTES — module V1.46 en place de l'ancien écran
   ===================================================================== */
function gcReg(){safe(()=>{
  const m=MODS.find(x=>x[0]==='gcultes');if(m)m[1]='Gestion des cultes';else MODS.push(['gcultes','Gestion des cultes']);
  if(Array.isArray(ALL)&&!ALL.includes('gcultes'))ALL.push('gcultes');IC.gcultes='⛪';
  let g=GR.find(x=>x[0]==='Gestion des cultes');
  if(!g){const i=GR.findIndex(x=>x[0]==='Général');g=['Gestion des cultes',['gcultes']];GR.splice(i>=0?i+1:1,0,g)}
  if(!g[1].includes('gcultes'))g[1].unshift('gcultes');
  /* l'ancien emplacement (groupe Église) est retiré du menu : un seul module « Gestion des cultes » */
  GR.forEach(x=>{if(x!==g){const i=x[1].indexOf('gcultes');if(i>=0)x[1].splice(i,1)}});
},'gcReg')}
gcReg();setTimeout(gcReg,600);setInterval(gcReg,5000);

/* reprise des cultes déjà enregistrés (ancien écran « Gestion du culte » / Statistiques secrétariat)
   → calendrier (statut « Réalisé ») + présences liées, sans doublon (lien gcRef / cultesRef). */
function mapType(t){t=N(t);if(/ecole/.test(t))return 'École du sabbat';if(/priere/.test(t))return 'Culte de prière';
  if(/jeun|aja/.test(t))return 'Culte de jeunesse (AJA)';if(/vepre/.test(t))return 'Vêpres';return 'Culte divin'}
const isD=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const isT=s=>!s||/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s));
const int0=v=>{const n=Math.floor(+v||0);return n>0&&n<100000?n:0};
function gcMigrate(){if(typeof db==='undefined'||!db||!Array.isArray(db.cultes)||!db.cultes.length)return;
  if(!db.gcultes||typeof db.gcultes!=='object'||Array.isArray(db.gcultes))db.gcultes={};
  const g=db.gcultes;['events','pres'].forEach(k=>{if(!Array.isArray(g[k]))g[k]=[]});
  let n=0;const now=new Date().toLocaleString('fr-FR');
  db.cultes.forEach(c=>{if(!c||c.del||c.deleted||c.gcRef||c.v51mig||!isD(c.date)||!c.egl)return;
    const ty=mapType(c.type);const eid=nid('gc');
    const ev={id:eid,egl:c.egl,cree:now,par:'',parNom:'Reprise V1.51',ts:Date.now(),maj:now,majPar:'Reprise V1.51',
      date:c.date,heure:isT(c.hdeb)?(c.hdeb||''):'',fin:isT(c.hfin)?(c.hfin||''):'',type:ty,titre:clip(c.type||ty,120),theme:clip(c.theme,160),lieu:'',
      predId:'',predExt:clip(c.predic,100),statut:'Réalisé',
      notes:clip([c.respo?'Responsable : '+c.respo:'',c.deroul||'',c.ambiance?'Appréciation : '+c.ambiance:'','(Repris de l’ancien écran « Gestion du culte » — offrandes et dîmes restent dans Finance.)'].filter(Boolean).join(' · '),800),
      srcCulte:c.id};
    if(!g.events.some(e=>e&&e.srcCulte===c.id))g.events.push(ev);
    const sab=new Date(c.date+'T12:00:00').getDay()===6&&!g.pres.some(p=>p&&!p.del&&p.kind==='sabbat'&&p.date===c.date&&N(p.egl)===N(c.egl));
    const p={id:nid('gc'),egl:c.egl,cree:now,par:'',parNom:'Reprise V1.51',ts:Date.now(),maj:now,majPar:'Reprise V1.51',date:c.date,cultesRef:c.id};
    if(sab)Object.assign(p,{kind:'sabbat',es:{m:0,v:0,e:0},cd:{h:int0(c.h),f:int0(c.f),e:int0(c.e),v:int0(c.v)},deuxAutres:0,nomES:[],nomCD:[],classes:{}});
    else Object.assign(p,{kind:'autre',eventId:eid,libelle:clip(c.type||ty,80),total:int0(c.h)+int0(c.f)+int0(c.e)+int0(c.v)});
    g.pres.push(p);c.gcRef=p.id;c.v51mig=1;n++});
  if(n){LOG('Gestion des cultes : '+n+' culte(s) repris de l’ancien écran');SAVE()}}
window.v51GcMigrate=()=>safe(gcMigrate,'migW');setTimeout(()=>safe(gcMigrate,'mig0'),1700);setInterval(()=>safe(gcMigrate,'migT'),15000);

/* ---------- Bulletin détaillé du Sabbat (repris de la V1.46, corrigé) ----------
   Corrections : bloc placé DANS le formulaire, avant « Enregistrer » (et non sous les boutons) ;
   champs verrouillés en consultation ; liste des membres actualisée à chaque ouverture ;
   impression contrôlée (droit + église) ; bloc masqué pour les autres types de réunion. */
const ES_F=[['ouverture','Ouverture du programme','time','09:00'],['bienvenue','Mot et souhait de bienvenue'],['chantOuv','Chant d’ouverture'],['priereOuv','Prière d’ouverture','text','',1],
 ['cantiqueSp','Cantique spécial'],['directeur','Nom du directeur de programme','text','',1],['interprete','Interprète','text','',1],['lectureRapport','Lecture du rapport (Nom)','text','',1],
 ['priereConsecration','Prière de consécration avant l’étude de la leçon','text','',1],['chantCloture','Chant de clôture (École du Sabbat)'],['priereCloture','Prière de clôture (École du Sabbat)','text','',1],
 ['finLecon','Heure de fin de la leçon','time','10:30'],['quartHeure','Quart d’heure missionnaire'],['louanges','Louanges et adorations (Hymnes)']];
const S2_F=[['debut','Heure de début','time','11:20'],['annonces','Annonces','text','',1],['doxologie','Doxologie adventiste'],['psaume','Psaume'],['chantEnsemble','Chant d’ensemble'],
 ['verset','Verset du jour'],['theme','Thème du jour'],['typeCulte','Type de culte'],['moderateur','Modérateur du culte','text','',1],['serviceFidelite','Service de fidélité','text','',1],
 ['interprete','Interprète','text','',1],['prierePastorale','Prière pastorale','text','',1],['priereBenediction','Prière de bénédiction','text','',1],['organiste','Organiste du jour','text','',1],
 ['directionMusicale','Direction musicale','text','',1],['diaconat','Service du diaconat','text','',1],['choraleSF','Chorale S.F'],['choraleAvantOrateur','Chorale avant orateur'],['chantFinal','Chant final']];
const GCEG=()=>safe(()=>{const m=ME();if(!m)return '';if(m.role==='admin')return (typeof myEgl==='function'?myEgl():'')||'';return (typeof curEgl==='function'?curEgl():'')||''},'eg','');
function memNames(){const eg=GCEG();return (db.membres||[]).filter(m=>m&&m.nom&&(!m.egl||!eg||N(m.egl)===N(eg))&&!/radi|transf[ée]r[ée]$/i.test(m.statut||'')).map(m=>m.nom).sort((a,b)=>a.localeCompare(b,'fr'))}
function dlist(){let dl=G('v51mem');if(!dl){dl=document.createElement('datalist');dl.id='v51mem';document.body.appendChild(dl)}dl.innerHTML=memNames().map(n=>`<option value="${E(n)}">`).join('')}
const fid=(p,k)=>'v51'+p+'_'+k;
function fRow(p,f,bul,ro){const [k,l,t,def,mem]=f;const v=bul&&bul[k]!=null?bul[k]:(def||'');
  return `<div class=gcF><label for="${fid(p,k)}">${E(l)}</label><input id="${fid(p,k)}" type="${t==='time'?'time':'text'}" maxlength=160 value="${E(v)}"${mem?' list="v51mem" autocomplete="off"':''}${ro?' disabled':''}></div>`}
function bulRead(p,F){const o={};F.forEach(f=>{const e=G(fid(p,f[0]));o[f[0]]=e?clip(e.value,f[2]==='time'?5:160):''});
  F.forEach(f=>{if(f[2]==='time'&&o[f[0]]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(o[f[0]]))o[f[0]]=''});return o}
const evList=()=>(db.gcultes&&Array.isArray(db.gcultes.events))?db.gcultes.events:[];
window.v51BulToggle=function(){const ty=(G('ge_type')||{}).value||'';const es=G('v51bES'),s2=G('v51bS2'),w=G('v51Bulletin');
  if(es)es.style.display=ty==='École du sabbat'?'':'none';if(s2)s2.style.display=ty==='Culte divin'?'':'none';
  if(w)w.style.display=(ty==='École du sabbat'||ty==='Culte divin')?'':'none'};
safe(()=>{const o=window.gcEvForm;if(typeof o!=='function'||o.__v51)return;
  const w=function(id){const r=o.apply(this,arguments);safe(()=>{const body=G('gcBody');if(!body||G('v51Bulletin'))return;dlist();
    const e=id?evList().find(x=>x&&x.id===id):null;const d=G('ge_date');const ro=!!(d&&d.disabled);
    const html=`<div id=v51Bulletin class=gcBox><h4>🗒️ Bulletin détaillé du culte (structure de l’Église adventiste)</h4>
      <p class=mut style="margin:0 0 6px"><small>La partie affichée suit le type choisi : « École du sabbat » → Partie 1, « Culte divin » → Partie 2. Les deux parties d’un même Sabbat s’impriment ensemble avec « Bulletin du jour ».</small></p>
      <div id=v51bES><b>📘 Partie 1 — École du Sabbat</b><div class=gcFG>${ES_F.map(f=>fRow('es',f,e&&e.bulES,ro)).join('')}</div></div>
      <div id=v51bS2><b>📗 Partie 2 — 2e Service (Culte divin)</b><div class=gcFG>${S2_F.map(f=>fRow('s2',f,e&&e.bulS2,ro)).join('')}</div></div>
      ${e?`<div class=row><button type=button onclick="v51PrintJour('${E(e.id)}')">🖨️ Bulletin du jour (les deux parties)</button></div>`:''}</div>`;
    const err=G('gcErr');if(err&&body.contains(err))err.insertAdjacentHTML('beforebegin',html);else body.insertAdjacentHTML('beforeend',html);
    v51BulToggle()},'bul form');return r};w.__v51=1;window.gcEvForm=w},'wrap gcEvForm');
safe(()=>{const o=window.gcEvTypeChg;if(typeof o!=='function'||o.__v51)return;const w=function(){const r=o.apply(this,arguments);safe(v51BulToggle,'tg');return r};w.__v51=1;window.gcEvTypeChg=w},'wrap typechg');
safe(()=>{const o=window.gcEvSave;if(typeof o!=='function'||o.__v51)return;
  const w=function(id){const ty=(G('ge_type')||{}).value||'';const d=G('ge_date');const ro=!!(d&&d.disabled);
    const bES=!ro&&ty==='École du sabbat'&&G('v51bES')?bulRead('es',ES_F):null,bS2=!ro&&ty==='Culte divin'&&G('v51bS2')?bulRead('s2',S2_F):null;
    const before=new Set(evList().map(x=>x&&x.id));const r=o.apply(this,arguments);
    safe(()=>{if(!bES&&!bS2)return;const L=evList();const ev=id?L.find(x=>x&&x.id===id):L.find(x=>x&&!before.has(x.id));if(!ev)return;
      if(bES)ev.bulES=bES;if(bS2)ev.bulS2=bS2;SAVE()},'bul save');return r};w.__v51=1;window.gcEvSave=w},'wrap evsave');
window.v51PrintJour=function(id){safe(()=>{if(!(isAdm()||can('gcultes')))return alert('⛔ Consultation non autorisée.');
  const L=evList();const c=L.find(x=>x&&x.id===id&&!x.del);if(!c)return;const eg=GCEG();if(!isAdm()&&eg&&N(c.egl)!==N(eg))return alert('⛔ Ce culte appartient à une autre église.');
  const same=L.filter(x=>x&&!x.del&&N(x.egl)===N(c.egl)&&x.date===c.date&&x.statut!=='Annulé');
  const es=(same.find(x=>x.type==='École du sabbat')||{}).bulES||{},s2=(same.find(x=>x.type==='Culte divin')||{}).bulS2||{};
  const rows=(F,o)=>F.map(f=>o[f[0]]?`<tr><td>${E(f[1])}</td><td><b>${E(o[f[0]])}</b></td></tr>`:'').join('')||'<tr><td colspan=2><i>Non renseigné</i></td></tr>';
  const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pop-up pour imprimer.');
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bulletin du culte</title><style>body{font-family:Georgia,serif;max-width:760px;margin:20px auto;color:#2b2112}h1{text-align:center;margin:0;font-size:21px}.s{text-align:center;margin:4px 0 16px}h3{border-bottom:2px solid #b8860b;padding-bottom:3px}table{width:100%;border-collapse:collapse}td{padding:4px 8px;border-bottom:1px dotted #c9b78c;vertical-align:top}td:first-child{color:#5c4a2a;width:46%}</style></head><body>
   <h1>⛪ ${E(c.egl||'')}</h1><div class=s>Bulletin du culte — Sabbat du ${E(frd(c.date))}</div>
   <h3>📘 Partie 1 — École du Sabbat</h3><table>${rows(ES_F,es)}</table><h3>📗 Partie 2 — 2e Service (Culte divin)</h3><table>${rows(S2_F,s2)}</table>
   </body></html>`);w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},350)},'print')};

/* =====================================================================
   2. VERROUILLAGE DES MODULES FINANCIERS
   ===================================================================== */
const FIN=[['finance','💰 Finance'],['sorties','💸 Dépenses / Sorties'],['budget','💼 Budget & suivi financier'],['statsFin','📈 Statistiques finance (suivi)']];
const FINK=FIN.map(x=>x[0]);
const LV={none:'⛔ Aucun accès',view:'👁️ Lecture seule',valid:'✅ Lecture + validation',full:'🔓 Gestion complète'};
const DEFR={finance:{tresorier:'full',pasteur:'view',ancien1:'view'},sorties:{tresorier:'full',pasteur:'valid',ancien1:'valid'},
  budget:{tresorier:'full',pasteur:'valid'},statsFin:{tresorier:'view',pasteur:'view'}};
function CFG(){const s=SET();let c=s.v51fin;if(!c||typeof c!=='object'){c=s.v51fin={on:true,reauth:true,idle:10,roles:JSON.parse(JSON.stringify(DEFR))}}
  c.roles=c.roles||{};FINK.forEach(k=>{if(!c.roles[k]||typeof c.roles[k]!=='object')c.roles[k]=Object.assign({},DEFR[k])});
  if(!(c.idle>=2&&c.idle<=60))c.idle=10;return c}
function level(k,u){u=u||ME();if(!u)return 'none';if(u.role==='admin')return 'full';const c=CFG();if(!c.on)return 'legacy';
  const l=(c.roles[k]||{})[u.role];return LV[l]?l:'none'}
window.v51FinLevel=level;
/* accès au module : droit existant ET niveau autorisé par le verrouillage */
let canRaw=null;
safe(()=>{const o=window.can;if(typeof o!=='function'||o.__v51)return;canRaw=o;
  const w=function(m){const r=o.apply(this,arguments);if(r&&FINK.includes(m)){const l=safe(()=>level(m),'lv','none');if(l==='none')return false}return r};
  w.__v51=1;window.can=w},'wrap can');
safe(()=>{const o=window.canAct;if(typeof o!=='function'||o.__v51)return;
  const w=function(m,a){const r=o.apply(this,arguments);if(r&&FINK.includes(m)){const l=safe(()=>level(m),'lv','none');
    if(l==='none')return false;if(l==='view'&&a!=='view')return false;if(l==='valid'&&(a==='add'||a==='delete'))return false}return r};
  w.__v51=1;window.canAct=w},'wrap canAct');
/* un lien vers une section refusée affiche l'écran « accès réservé » au lieu de compter une tentative (pas de blocage du compte) */
safe(()=>{const o=window.go;if(typeof o!=='function'||o.__v51)return;
  const w=function(m){if(FINK.includes(m)&&ME()&&level(m)==='none'&&canRaw&&safe(()=>canRaw(m),'cr',false)){const main=G('main');
      if(main){main.innerHTML=lockHTML(m);AUD('denied','Accès refusé (verrouillage financier) : '+m,m)}return}
    return o.apply(this,arguments)};w.__v51=1;window.go=w},'wrap go');
/* ré-authentification (une seule ouverture pour les 4 modules) + verrouillage automatique après inactivité */
let U={uid:'',t:0},fails=0,lockUntil=0;
const open_=()=>{const u=ME();if(!u)return false;const c=CFG();if(!c.on||!c.reauth)return true;if(U.uid!==u.id)return false;return Date.now()-U.t<c.idle*60000};
const touch=()=>{const u=ME();if(u&&U.uid===u.id)U.t=Date.now()};
['click','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(FINK.includes(CUR()))touch()},true));
function lockHTML(k){const l=level(k);const lab=(FIN.find(x=>x[0]===k)||[])[1]||k;
  if(l==='none')return `<div class=card><div class=v51lock><div>⛔</div><h2>${E(lab)} — accès réservé</h2><p class=mut>Cette section financière est réservée aux rôles habilités (Trésorier, Pasteur…).<br>Si vous devez y accéder, adressez-vous à l’administrateur.</p><button type=button onclick="go('accueil')">Retour à l’accueil</button></div></div>`;
  const w=lockUntil>Date.now();
  return `<div class=card><div class=v51lock><div>🔒</div><h2>${E(lab)} — zone sécurisée</h2>
   <p class=mut>Confirmez votre identité pour ouvrir les sections financières (Finance, Dépenses, Budget, Statistiques).<br>Verrouillage automatique après ${CFG().idle} minutes d’inactivité.</p>
   <input id=v51pw type=password autocomplete="current-password" maxlength=128 placeholder="Votre mot de passe" ${w?'disabled':''} onkeydown="if(event.key==='Enter')v51FinUnlock('${k}')">
   <p id=v51pe class=err>${w?'Trop d’essais : réessayez dans '+Math.ceil((lockUntil-Date.now())/60000)+' min.':''}</p>
   <div class=row style="justify-content:center"><button class=pri type=button onclick="v51FinUnlock('${k}')" ${w?'disabled':''}>🔓 Déverrouiller</button><button type=button onclick="go('accueil')">Annuler</button></div>
   <p class=mut><small>Votre niveau : ${E(LV[l]||l)}</small></p></div></div>`}
const SRVF=()=>{try{return !!(typeof window.__srvMode==='function'&&window.__srvMode()&&typeof GS!=='undefined'&&GS&&GS.srvApi)}catch(e){return false}};
window.v51FinUnlock=function(k){const u=ME();if(!u)return;if(lockUntil>Date.now())return;const pw=(G('v51pw')||{}).value||'';
  if(SRVF()){GS.srvApi('finlock','unlock',{password:pw}).then(()=>{fails=0;U={uid:u.id,t:Date.now()};AUD('access','Ouverture des sections financières (serveur)',k);go(k)}).catch(e=>{const m=String(e&&e.message||e);AUD('denied','Verrouillage financier : '+m,k);const el=G('v51pe');if(el)el.textContent=m});return}
  let ok=false;try{ok=!!pwOK(u,pw)}catch(e){ok=false}
  if(!ok){fails++;AUD('denied','Verrouillage financier : mot de passe incorrect ('+fails+'/5)',k);
    if(fails>=5){lockUntil=Date.now()+5*60000;fails=0;AUD('denied','Verrouillage financier : blocage 5 min après 5 échecs',k)}
    const e=G('v51pe');if(e)e.textContent=lockUntil>Date.now()?'Trop d’essais : réessayez dans 5 min.':'Mot de passe incorrect ('+fails+'/5).';if(lockUntil>Date.now())go(k);return}
  fails=0;U={uid:u.id,t:Date.now()};AUD('access','Ouverture des sections financières ('+LV[level(k)]+')',k);go(k)};
window.v51FinLock=function(){U={uid:'',t:0};try{if(SRVF())GS.srvApi('finlock','lock',{}).catch(()=>{})}catch(e){}AUD('access','Fermeture des sections financières','finance');if(FINK.includes(CUR()))go(CUR())};
setInterval(()=>safe(()=>{if(SRVF()&&FINK.includes(CUR())&&U.uid&&open_())GS.srvApi('finlock','ping',{}).catch(()=>{})},'ping'),60000);
setInterval(()=>safe(()=>{const k=CUR();if(FINK.includes(k)&&U.uid&&!open_()){U={uid:'',t:0};const m=G('main');if(m&&!G('v51pw'))go(k)}},'idle'),20000);
function roBanner(k){const l=level(k);if(l==='full'||l==='legacy')return '';
  return `<div class=v51ro>🔒 <b>${E(LV[l])}</b> — ${l==='valid'?'vous pouvez consulter et valider / signer ; la saisie, la modification et la suppression sont réservées au Trésorier.':'les actions de saisie, de modification et de suppression sont désactivées pour votre rôle.'}</div>`}
function lockBar(){const c=CFG();return c.on&&c.reauth?`<div class=row style="justify-content:flex-end;margin:-4px 0 6px"><button type=button onclick="v51FinLock()" title="Fermer la zone sécurisée">🔒 Verrouiller maintenant</button></div>`:''}
FINK.forEach(k=>{safe(()=>{const o=V[k];if(typeof o!=='function'||o.__v51)return;
  const w=function(){const l=level(k);if(l==='none'||!open_()){window.__v51locked=k;return lockHTML(k)}window.__v51locked='';
    const h=o.apply(this,arguments);return (open_()&&CFG().on&&CFG().reauth?lockBar():'')+roBanner(k)+h};w.__v51=1;V[k]=w},'wrapV '+k);
  safe(()=>{const o=P[k];if(o&&o.__v51)return;const w=function(){if(window.__v51locked===k)return;if(typeof o==='function')return o.apply(this,arguments)};w.__v51=1;P[k]=w},'wrapP '+k)});
/* actions directes bloquées pour les niveaux « lecture » et « validation » (clic et envoi de formulaire) */
const WR=/(ajout|nouve|enregistr|modifi|✎|✏|supprim|🗑|effac|payer|paiement|ravitaill|transf[eé]r|mouvement|r[ée]ceptionn|import|restaur|cl[oô]tur|archiv|envoyer|soumettre|＋|^\s*\+|dupliqu|r[ée]initialis|remplac)/i;
const WRF=/(save|del|remove|add|new|edit|pay|transf|recv|recep|import|restore|send|submit|archive|reset|form)\w*\s*\(/i;
const VA=/(valid|sign|refus|rejet|approuv|viser|accord|d[ée]rogation.*(accept|refus))/i;
const NAV=/(imprim|🖨|export|csv|pdf|rapport|voir|d[ée]tail|filtr|recherch|fermer|retour|annuler|verrouill|go\(|print|tab\(|tab=)/i;
function blocked(el){const k=CUR();if(!FINK.includes(k))return false;if(el.closest&&el.closest('#v45bcard,.v51lock'))return false;const l=level(k);if(l==='full'||l==='legacy'||l==='none')return false;
  const t=(el.textContent||el.value||'').trim().slice(0,80),oc=el.getAttribute('onclick')||'';
  if(l==='valid'&&(VA.test(t)||VA.test(oc)))return false;
  if(WR.test(t))return true;if(NAV.test(t)||NAV.test(oc))return false;return WRF.test(oc)}
document.addEventListener('click',e=>{const el=e.target&&e.target.closest&&e.target.closest('button,a,[onclick],input[type=submit],input[type=button]');
  if(!el||!G('main')||!G('main').contains(el))return;if(safe(()=>blocked(el),'blk',false)){e.preventDefault();e.stopImmediatePropagation();
    AUD('denied','Action financière refusée : « '+clip(el.textContent||el.value,60)+' » ('+LV[level(CUR())]+')',CUR());
    alert('⛔ Action réservée au Trésorier.\nVotre niveau sur cette section : '+LV[level(CUR())]+'.')}},true);
document.addEventListener('submit',e=>{const k=CUR();if(FINK.includes(k)){const l=level(k);if(l==='view'||l==='valid'){e.preventDefault();e.stopImmediatePropagation();alert('⛔ Saisie réservée au Trésorier.')}}},true);
/* marquage visuel des boutons désactivés */
setInterval(()=>safe(()=>{const k=CUR();if(!FINK.includes(k))return;const l=level(k);if(l!=='view'&&l!=='valid')return;
  document.querySelectorAll('#main button,#main [onclick]').forEach(b=>{if(blocked(b)){b.classList.add('v51blk');b.title='Réservé au Trésorier'}})},'mark'),700);

/* Panneau d'administration « Verrouillage financier » */
function regFL(){safe(()=>{if(!MODS.some(m=>m[0]==='finlock'))MODS.push(['finlock','Verrouillage financier']);if(Array.isArray(ALL)&&!ALL.includes('finlock'))ALL.push('finlock');IC.finlock='🔒';
  let g=GR.find(x=>x[0]==='Administration');if(!g){g=['Administration',[]];GR.push(g)}if(!g[1].includes('finlock'))g[1].push('finlock')},'regFL')}
regFL();setInterval(regFL,5000);
const roleOpts=()=>safe(()=>(typeof roleList==='function'?roleList():(db.roles||[])).filter(r=>r&&r.key&&r.key!=='admin'),'roles',[]);
V.finlock=function(){if(!isAdm())return `<div class=card><div class=v51lock><div>⛔</div><h2>Réservé à l’administrateur</h2></div></div>`;
  const c=CFG(),R=roleOpts();
  return `<div class=card><h2>🔒 Verrouillage des modules financiers</h2>
  <p class=mut>Finance, Dépenses / Sorties, Budget & suivi financier et Statistiques finance : seuls les rôles cochés ci-dessous y accèdent, quel que soit le droit coché ailleurs. Chaque ouverture, refus et changement est inscrit au journal d’audit.</p>
  <div class=row style="gap:14px;flex-wrap:wrap"><label class=ck><input type=checkbox id=v51on ${c.on?'checked':''} onchange="v51FlSet()"> Verrouillage actif</label>
   <label class=ck><input type=checkbox id=v51ra ${c.reauth?'checked':''} onchange="v51FlSet()"> Mot de passe exigé à l’ouverture</label>
   <label>Verrouillage auto après <input id=v51id type=number min=2 max=60 value="${c.idle}" style="width:70px" onchange="v51FlSet()"> min d’inactivité</label></div></div>
  <div class=card style="overflow:auto"><table class=v51tb><thead><tr><th>Rôle</th>${FIN.map(f=>`<th>${E(f[1])}</th>`).join('')}</tr></thead><tbody>
  ${R.map(r=>`<tr><td>${E(r.label||r.key)}</td>${FINK.map(k=>`<td><select data-k="${E(k)}" data-r="${E(r.key)}" onchange="v51FlRole(this)">${Object.keys(LV).filter(x=>k!=='statsFin'||x==='none'||x==='view').map(x=>`<option value=${x} ${(c.roles[k][r.key]||'none')===x?'selected':''}>${LV[x]}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}
  </tbody></table><div class=row style="margin-top:10px"><button type=button onclick="v51FlReset()">↺ Valeurs recommandées</button></div>
  <p class=mut><small>Administrateur : accès complet permanent (mot de passe redemandé si l’option est active). « Lecture + validation » : consulter, valider, signer ou refuser, sans saisir ni supprimer.</small></p></div>`};
window.v51FlSet=function(){if(!isAdm())return;const c=CFG();c.srv=1;c.on=!!(G('v51on')||{}).checked;c.reauth=!!(G('v51ra')||{}).checked;const n=Math.round(+(G('v51id')||{}).value||10);c.idle=Math.min(60,Math.max(2,n));
  AUD('perm','Verrouillage financier : actif='+c.on+', mot de passe='+c.reauth+', délai='+c.idle+' min','finlock');SAVE()};
window.v51FlRole=function(s){if(!isAdm()||!s)return;const k=s.dataset.k,r=s.dataset.r,v=s.value;if(!FINK.includes(k)||!LV[v])return;const c=CFG();c.srv=1;
  if(v==='none')delete c.roles[k][r];else c.roles[k][r]=v;AUD('perm','Verrouillage financier : '+r+' → '+k+' = '+LV[v],'finlock');SAVE()};
window.v51FlReset=function(){if(!isAdm())return;if(!confirm('Rétablir les valeurs recommandées (Trésorier : gestion complète ; Pasteur : lecture + validation ; 1er Ancien : validation des sorties) ?'))return;
  const c=CFG();c.srv=1;c.roles=JSON.parse(JSON.stringify(DEFR));AUD('perm','Verrouillage financier : valeurs recommandées rétablies','finlock');SAVE();go('finlock')};
/* rappel dans la matrice d'autorisation */
setInterval(()=>safe(()=>{if(CUR()!=='matrix'||G('v51mxn'))return;const m=G('main');if(!m||!m.firstElementChild)return;
  m.firstElementChild.insertAdjacentHTML('afterend',`<div class="card v51ro" id=v51mxn>🔒 Finance, Dépenses / Sorties, Budget et Statistiques finance sont en plus soumis au <a style="cursor:pointer;text-decoration:underline" onclick="go('finlock')">verrouillage financier</a> : une case cochée ici ne suffit pas si le rôle n’y est pas autorisé.</div>`)},'mxn'),900);

/* =====================================================================
   3. « EXPRIMER UN BESOIN » / « SUIVRE MES DEMANDES » — Secrétariat, Finance, Gestion des biens
   ===================================================================== */
const SVC=[['secretariat','Secrétariat'],['finance','Finance'],['biens','Gestion des biens']];
function uCan(u,k){if(!u)return false;if(u.role==='admin')return true;try{initActions(u)}catch(e){}const v=!!(u.actions&&u.actions[k]&&u.actions[k].view);
  return FINK.includes(k)?v&&level(k,u)!=='none':v}
/* rattachement des services aux comptes (fait pour tous les comptes au démarrage, puis à l'ouverture des modules) */
function syncSvc(u){if(!u||u.role==='admin'||u.blocked)return false;let ch=false;
  u.besoinDepts=Array.isArray(u.besoinDepts)?u.besoinDepts:[];u.v51bd=Array.isArray(u.v51bd)?u.v51bd:[];
  SVC.forEach(([k,n])=>{const ok=uCan(u,k);const has=u.besoinDepts.some(x=>N(x)===N(n));
    if(ok&&!has){u.besoinDepts.push(n);if(!u.v51bd.includes(n))u.v51bd.push(n);ch=true}
    else if(!ok&&has&&u.v51bd.includes(n)){u.besoinDepts=u.besoinDepts.filter(x=>N(x)!==N(n));u.v51bd=u.v51bd.filter(x=>x!==n);ch=true}});
  /* droit « Demandes de besoin » (voir + ajouter) accordé une seule fois aux responsables de ces services */
  if(!u.v51bs&&SVC.some(([k])=>uCan(u,k))){u.v51bs=1;ch=true;u.actions=u.actions||{};const a=u.actions.besoins=u.actions.besoins||{};
    if(!a.view||!a.add){a.view=true;a.add=true;if(Array.isArray(u.perms)&&!u.perms.includes('besoins'))u.perms.push('besoins')}}
  return ch}
function syncAll(){if(typeof db==='undefined'||!db||!Array.isArray(db.users))return;let ch=false;db.users.forEach(u=>{if(safe(()=>syncSvc(u),'su',false))ch=true});
  const m=ME();if(m&&!db.users.includes(m)&&safe(()=>syncSvc(m),'sm',false))ch=true;if(ch)SAVE()}
function svcCard(k){const n=(SVC.find(x=>x[0]===k)||[])[1];if(!n)return '';const u=ME();if(!u)return '';
  if(u.role==='admin'){const L=(db.besoins||[]).filter(b=>b&&N(b.dept)===N(n)&&safe(()=>!b.egl||N(b.egl)===N(curEgl()||myEgl()),'e',true));
    return `<div class=card id=v45bcard><div class=row><h3 style="margin:0">🧾 Besoins — ${E(n)}</h3><div class=row style="gap:6px;flex-wrap:wrap"><button type=button onclick="go('besoins')">📋 Suivre les demandes${L.length?' ('+L.length+')':''}</button></div></div>
     <p class=mut style="margin:6px 0 0"><small>Les besoins du service « ${E(n)} » sont exprimés par ses responsables (même circuit que les départements : Ancien Superviseur → Trésorerie → Pasteur). Pour désigner un Ancien Superviseur, saisissez « ${E(n)} » dans le champ « Département(s) supervisé(s) » de son compte.</small></p></div>`}
  if(syncSvc(u))SAVE();return safe(()=>typeof window.v45BesoinCard==='function'?window.v45BesoinCard(n):'','card','')||''}
window.v51SvcCard=svcCard;
SVC.forEach(([k])=>safe(()=>{const o=V[k];if(typeof o!=='function'||o.__v51b)return;
  const w=function(){const h=o.apply(this,arguments);if(window.__v51locked===k)return h;const c=safe(()=>svcCard(k),'svc','');
    if(!c||typeof h!=='string')return h;
    /* placée après la barre de verrouillage / bandeau lecture seule, en tête du contenu, comme dans les autres modules */
    const m=h.match(/^(<div class=row style="justify-content:flex-end;margin:-4px 0 6px">[\s\S]*?<\/div>)?(<div class=v51ro>[\s\S]*?<\/div>)?/);const pre=m?m[0]:'';return pre+c+h.slice(pre.length)};
  w.__v51b=1;V[k]=w},'svc '+k));
setTimeout(()=>safe(syncAll,'s0'),1200);setInterval(()=>safe(syncAll,'sT'),15000);

/* =====================================================================
   4. TABLEAU DE BORD — bannière d'accueil en 1re place, soldes de trésorerie en 2e
   (remplace l'algorithme d'ordre V1.29 qui, avec les actions rapides V1.50, plaçait les soldes au-dessus de l'accueil)
   ===================================================================== */
const DSEC=['kpis','v15dash','v26me','v21trk','grap','v15chart','conn','blocks','g2'];
const dKey=c=>{if(!c||c.nodeType!==1)return null;if(c.classList.contains('hero')||c.id==='dashCfg'||c.id==='v50qa')return null;
  if(c.classList.contains('row')&&/Personnaliser/.test(c.textContent))return null;
  if(c.id&&DSEC.includes(c.id))return c.id;if(['gbk','v17bk','gverse','v17dsh','gmh','v24new','v105'].includes(c.id))return null;
  if(c.classList.contains('grid'))return 'kpis';if(c.classList.contains('v15chart'))return 'v15chart';if(c.classList.contains('g2'))return 'g2';
  if(/Connectés maintenant/.test(c.textContent.slice(0,40)))return 'conn';if(c.classList.contains('card')||c.tagName==='DIV')return 'blocks';return null};
const dOrd=()=>{const m=ME();const o=(m&&Array.isArray(m.dashOrder))?m.dashOrder.filter(k=>DSEC.includes(k)):[];DSEC.forEach(k=>{if(!o.includes(k))o.push(k)});return o};
const dHid=()=>{const m=ME();return (m&&m.dashHide&&typeof m.dashHide==='object')?m.dashHide:{}};
const o29=window.v29DashApply;
window.v29DashApply=function(){try{if(CUR()!=='accueil')return;const main=G('main');if(!main)return;const hero=main.querySelector(':scope > .hero');
    if(!hero){if(typeof o29==='function')return o29.apply(this,arguments);return}
    const kids=[...main.children].map(c=>[c,dKey(c)]).filter(x=>x[1]);const H=dHid();
    kids.forEach(([c,k])=>{if(c.getAttribute('data-v29k')!==k)c.setAttribute('data-v29k',k);const d=(H[k]||c.dataset.v30h||k==='grap')?'none':'';if(c.style.display!==d)c.style.display=d});
    const seq=[];dOrd().forEach(k=>kids.forEach(([c,kk])=>{if(kk===k)seq.push(c)}));
    const qa=G('v50qa'),tb=[...main.children].find(c=>c.classList.contains('row')&&/Personnaliser/.test(c.textContent)),cfg=G('dashCfg');
    /* ordre : 1 bannière · 2 soldes (kpis) · actions rapides · le reste selon « Réorganiser » · barre Personnaliser */
    const first=dOrd()[0]==='kpis';const kp=first?seq.filter(c=>c.getAttribute('data-v29k')==='kpis'):[];
    const rest=seq.filter(c=>!kp.includes(c));const want=[hero,...kp,...(qa&&qa.parentNode===main?[qa]:[]),...rest,...(tb?[tb]:[]),...(cfg&&cfg.parentNode===main?[cfg]:[])];
    const now=[...main.children].filter(c=>want.includes(c));if(now.length===want.length&&now.every((c,i)=>c===want[i]))return;
    const ph=document.createComment('v51');main.insertBefore(ph,now[0]||hero);want.forEach(c=>main.insertBefore(c,ph));ph.remove();
  }catch(e){try{console.warn('v51 dash',e)}catch(x){}}};
setTimeout(()=>safe(()=>window.v29DashApply(),'d0'),300);
let dT=0;new MutationObserver(()=>{if(CUR()!=='accueil')return;clearTimeout(dT);dT=setTimeout(()=>safe(()=>window.v29DashApply(),'dmo'),180)}).observe(document.documentElement,{childList:true,subtree:true});

/* réinitialisation à la déconnexion / changement d'utilisateur */
safe(()=>{const o=window.app;if(typeof o!=='function'||o.__v51)return;const w=function(){const u=ME();if(!u||U.uid!==u.id)U={uid:'',t:0};return o.apply(this,arguments)};w.__v51=1;window.app=w},'wrap app');
})();

