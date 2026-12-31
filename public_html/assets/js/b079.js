
/* GEGISS V1.55 — nouveau menu général (barre latérale à deux niveaux), ajouté après la V1.54.
   Le tableau de bord, les modules, les droits et toutes les fonctionnalités restent ceux de la V1.54 : seul l'habillage et
   le regroupement du menu changent. Chaque entrée appelle go(module) : le contrôle des droits est celui de l'application.
   - Barre latérale fixe sur ordinateur (≥ 800 px), réductible en icônes (bouton « ☰ Menu » de l'en-tête), tiroir sur téléphone.
   - Sections dépliables (une à la fois), page courante surlignée, recherche Ctrl K, volet flottant en mode réduit.
   - Tout module autorisé qui ne figure pas dans l'arborescence est ajouté automatiquement à « Autres modules » (rien ne disparaît). */
(function(){'use strict';
if(window.__v55)return;window.__v55=1;
const MENU=[{"id":"tableau-de-bord","label":"Tableau de bord","icon":"🏠","groups":[{"id":"accueil","label":"Accueil","ls":[{"id":"accueil","t":"Accueil","i":"🏠","m":"accueil"},{"id":"programme","t":"Programme de la semaine","i":"🗓️","m":"calendrier"},{"id":"enseignements","t":"Écouter les enseignements","i":"🎧","m":"enseign"},{"id":"mapaie","t":"Mes subsides","i":"🧾","m":"mapaie"},{"id":"hymnes-accueil","t":"Gegiss Hymnes & Louanges","i":"🎵","m":"hymnesGG"}]}]},{"id":"secretariat","label":"Secrétariat","icon":"🗂️","groups":[{"id":"membres-registre","label":"Membres & Registre","ls":[{"id":"membres-liste","t":"Liste des membres","i":"👥","m":"membres"},{"id":"transferts","t":"Transferts de membres (entrants / sortants)","i":"🔄","m":"transferts"},{"id":"historique","t":"Historique / Supprimés","i":"🕘","m":"histo"},{"id":"visiteurs","t":"Visiteurs","i":"🚶","m":"visiteurs"},{"id":"bapteme","t":"Baptêmes","i":"💧","m":"bapteme"},{"id":"cartes-qr","t":"Cartes QR des membres","i":"🔳","m":"qrCards"},{"id":"suivi","t":"Suivi des membres & visites","i":"🧭","m":"suivi"}]},{"id":"communication","label":"Communication","ls":[{"id":"courrier","t":"Gestion du courrier","i":"✉️","m":"courrier"},{"id":"correspondance","t":"Correspondance inter-églises","i":"📮","m":"correspondance"},{"id":"site-public","t":"Site public","i":"📣","m":"pubcontent"}]},{"id":"archives-stats","label":"Archives & Statistiques","ls":[{"id":"archives","t":"Archives du secrétariat","i":"📁","m":"archives"},{"id":"stats-sec","t":"Statistiques du secrétariat","i":"📈","m":"statsSec"},{"id":"biens","t":"Gestion des biens","i":"🏠","m":"biens"}]}]},{"id":"finances","label":"Finances & Trésorerie","icon":"💰","groups":[{"id":"operations","label":"Opérations","ls":[{"id":"recettes","t":"Entrées / Recettes","i":"💰","m":"finance"},{"id":"depenses","t":"Dépenses / Sorties","i":"💸","m":"sorties"},{"id":"tresor","t":"Trésorerie & dîmes (espace restreint)","i":"🔐","m":"tresor"},{"id":"besoins","t":"Demandes de besoin","i":"🧾","m":"besoins"},{"id":"recus-dons","t":"Reçus Dîmes et Offrandes (6 par feuille)","i":"🧾","m":"recusdons"}]},{"id":"budgets","label":"Budgets & Suivi","ls":[{"id":"budget","t":"Budget & suivi financier","i":"💼","m":"budget"},{"id":"budget-act","t":"Activation du budget","i":"🗳️","m":"budgetact"},{"id":"fin-mon-dept","t":"Finances de mon département","i":"💶","m":"mondeptfin"},{"id":"camp-meeting","t":"Camp meeting","i":"⛺","m":"camp"}]},{"id":"personnel-consacre","label":"Personnel consacré (ClerPay)","ls":[{"id":"clerpay","t":"ClerPay — Subsides pastoraux","i":"🕊️","m":"clerpay"}]},{"id":"rapports-archives","label":"Rapports & Archives","ls":[{"id":"rapport-fin","t":"Rapport financier","i":"📊","m":"rapport"},{"id":"stats-fin","t":"Statistiques financières","i":"📉","m":"statsFin"},{"id":"archives-tresor","t":"Archives trésorerie","i":"🗄️","m":"archT"},{"id":"verrou-fin","t":"Verrouillage financier","i":"🔒","m":"finlock"}]}]},{"id":"echanges","label":"Échanges & Contacts","icon":"📞","groups":[{"id":"annuaire","label":"Annuaire","ls":[{"id":"contacts","t":"Carnet de contacts / Numéros","i":"📞","m":"numeros"}]},{"id":"messagerie","label":"Messagerie","ls":[{"id":"msg-directe","t":"Messagerie directe","i":"💬","m":"contact"},{"id":"msg-groupes","t":"Groupes de discussion","i":"👥","m":"cgroups"}]}]},{"id":"eds","label":"École du Sabbat (EDS)","icon":"📖","groups":[{"id":"eds-classe","label":"Ma classe","ls":[{"id":"ma-classe","t":"Ma classe","i":"📘","m":"maclasse"}]},{"id":"eds-gestion","label":"Gestion","ls":[{"id":"eds-classes","t":"Classes, moniteurs & registre EDS","i":"🧑‍🏫","m":"ecole"}]}]},{"id":"musique","label":"Musique","icon":"🎵","groups":[{"id":"chorales","label":"Chorales","ls":[{"id":"chorale","t":"Chorales : effectifs, répertoires, voix","i":"🎼","m":"chorale"},{"id":"mon-dept-musique","t":"Mon département (Musique)","i":"🎵","m":"mondept"}]},{"id":"planning-musique","label":"Planning & Calendrier","ls":[{"id":"planning-chorales","t":"Planning des chorales","i":"🎼","m":"planchor54"},{"id":"calendrier-musical","t":"Calendrier musical","i":"🗓️","m":"calmusique"}]},{"id":"ressources-musique","label":"Partitions & Ressources","ls":[{"id":"partitions","t":"Partitions & ressources","i":"🎶","m":"dep_musique"},{"id":"hymnes-gegiss","t":"Gegiss Hymnes & Louanges","i":"🎵","m":"hymnesGG"},{"id":"hymnes-tshiluba","t":"Gegiss Hymnes & Louanges - Tshiluba","i":"🎵","m":"hymnesTSH"}]}]},{"id":"ja","label":"Jeunesse Adventiste (J.A.)","icon":"🧭","groups":[{"id":"clubs-ja","label":"Clubs J.A.","ls":[{"id":"clubs","t":"Clubs & classes J.A. (Bourgeons, Explorateurs, Compagnons, Aînés)","i":"🏕️","m":"clubsja"}]},{"id":"evenements-ja","label":"Événements & Camporées","ls":[{"id":"espace-ja","t":"Espace du département J.A.","i":"🧭","m":"dep_ja"},{"id":"evenements","t":"Événements & mobilisation","i":"📅","m":"events"}]}]},{"id":"cultes","label":"Cultes & Vie spirituelle","icon":"⛪","groups":[{"id":"gestion-cultes","label":"Gestion & Planning des cultes","ls":[{"id":"gestion-cultes","t":"Gestion des cultes (déroulé, intervenants)","i":"⛪","m":"gcultes"},{"id":"regie-annonces","t":"Regie des annonces","i":"📢","m":"regieAnn"},{"id":"gereg-p","t":"Gereg P - Presentations","i":"🎞","m":"geregP"}]},{"id":"analyse-cultes","label":"Analyse des cultes","ls":[{"id":"analyse-cultes","t":"Présence & assiduité, analyse comparative","i":"🧭","m":"cultesAna"}]}]},{"id":"ministeres","label":"Ministères & Départements","icon":"🏛️","groups":[{"id":"depts-registre","label":"Registre","ls":[{"id":"depts","t":"Départements (registre)","i":"🏛️","m":"depts"},{"id":"activites","t":"Activités","i":"📅","m":"acts"},{"id":"dep-secretariat","t":"Département Secrétariat","i":"🗂️","m":"secretariat"},{"id":"droits-dept","t":"Droits par département","i":"🛡️","m":"deptRights"},{"id":"supdept","t":"Supervision du département (lecture seule)","i":"👁️","m":"supdept"}]},{"id":"ministeres-spec","label":"Ministères spécialisés","ls":[{"id":"developpement","t":"Développement","i":"🌱","m":"developpement"},{"id":"gcv","t":"GCV — Gestion Chrétienne de la Vie","i":"🧭","m":"gcv"},{"id":"minperso","t":"Ministère Personnel","i":"🙋","m":"minperso"},{"id":"anciennat","t":"Anciennat","i":"👴","m":"anciennat"},{"id":"comite","t":"Membres du comité","i":"🗳️","m":"comite"},{"id":"gouvernance","t":"Gouvernance","i":"🏛️","m":"gouvernance"},{"id":"pvgouv","t":"Procès-verbaux","i":"📜","m":"pvgouv"},{"id":"patrimoine","t":"Patrimoine","i":"🏢","m":"patrimoine"},{"id":"pasteurs","t":"Affectation Pasteur","i":"🕊️","m":"pasteurs"},{"id":"talents","t":"Talents & ministères","i":"🎯","m":"talents"},{"id":"passation","t":"Passation de service","i":"🔁","m":"passation"}]},{"id":"autres-depts","label":"Autres départements","ls":[{"id":"dep_mifem","t":"Mifem","i":"👩","m":"dep_mifem"},{"id":"dep_dorcas","t":"Dorcas","i":"🧵","m":"dep_dorcas"},{"id":"dep_coordmiss","t":"Coordinateur missionnaire","i":"🌍","m":"dep_coordmiss"},{"id":"dep_publication","t":"Ministère de publication","i":"📚","m":"dep_publication"},{"id":"dep_enfants","t":"Ministère des enfants","i":"🧒","m":"dep_enfants"},{"id":"dep_communication","t":"Communication","i":"📡","m":"dep_communication"},{"id":"dep_education","t":"Éducation","i":"🎓","m":"dep_education"},{"id":"dep_viefamille","t":"Vie et familles","i":"👪","m":"dep_viefamille"}]}]},{"id":"administration","label":"Administration","icon":"⚙️","groups":[{"id":"comptes-droits","label":"Comptes & droits","ls":[{"id":"users","t":"Utilisateurs","i":"🔑","m":"users"},{"id":"archusers","t":"Archives utilisateurs","i":"🗃️","m":"archusers"},{"id":"affectation","t":"Affectation","i":"🧑‍💼","m":"affectation"},{"id":"roles","t":"Rôles","i":"🧩","m":"roles"},{"id":"matrix","t":"Matrice d'autorisation","i":"🧮","m":"matrix"}]},{"id":"securite","label":"Sécurité & audit","ls":[{"id":"audit","t":"Journal d'audit","i":"🧾","m":"audit"},{"id":"secalerts","t":"Alertes de sécurité","i":"🚨","m":"secalerts"}]},{"id":"organisation","label":"Organisation","ls":[{"id":"eglises","t":"Églises","i":"🏛️","m":"eglises"},{"id":"superadmin","t":"Super administrateur","i":"👑","m":"superadmin"},{"id":"actus-inst","t":"Actualités des institutions","i":"📰","m":"actusinst"},{"id":"annfed","t":"Annonces fédération","i":"📢","m":"annFed"},{"id":"fedview","t":"Vue fédération","i":"🏛️","m":"fedView"},{"id":"planfed","t":"Plans d'action fédéraux / UCO","i":"🗓️","m":"planFed"},{"id":"params","t":"Paramètres","i":"⚙️","m":"params"},{"id":"privacy","t":"Politique de confidentialité","i":"📜","m":"privacy"},{"id":"apropos","t":"À propos","i":"ℹ️","m":"apropos"}]}]}];
window.__pxMENU=MENU;
/* MAJ 04/12-J : « Autres départements » (Mifem, Dorcas…) remonté juste sous « Registre » */
try{MENU.forEach(function(s){if(s.id!=='ministeres')return;var g=s.groups,i=g.findIndex(function(x){return x.id==='autres-depts'}),j=g.findIndex(function(x){return x.id==='depts-registre'});if(i>0&&j>=0&&i!==j+1){var x=g.splice(i,1)[0];g.splice(j+1,0,x)}})}catch(e){}
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=(f,l,d)=>{try{return f()}catch(e){try{console.warn('v55 '+(l||''),e)}catch(x){}return d}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const N=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const isMod=k=>{try{return MODS.some(m=>m[0]===k)}catch(e){return false}};
const okMod=k=>{try{return isMod(k)&&!!(typeof canNav==='function'?canNav(k):can(k))}catch(e){return false}};
const LS='gegiss_v55';
const pref=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){return {}}};
const setPref=o=>{try{localStorage.setItem(LS,JSON.stringify(Object.assign(pref(),o)))}catch(e){}};
const W=()=>(pref().rail?72:284);

const css=document.createElement('style');css.id='v55css';css.textContent=`
body.v55{--v55w:284px}body.v55.v55rail{--v55w:72px}
body.v55 nav#nav{background:#12324a;color:#e9eff4;border-right:0;display:flex;flex-direction:column;overflow:hidden;width:var(--v55w);transition:width .2s ease,transform .2s}
@media(min-width:800px){body.v55 nav#nav{transform:none;bottom:0}body.v55 main{margin:0 0 0 var(--v55w);max-width:calc(100% - var(--v55w));transition:margin .2s,max-width .2s}body.v55 footer{margin-left:var(--v55w)}body.v55.mo main{margin:0 0 0 var(--v55w);max-width:calc(100% - var(--v55w))}}
@media(max-width:799px){body.v55 nav#nav{width:min(310px,88vw)}body.v55 nav#nav .v55f{display:none}}
nav#nav .v55who{padding:12px 16px 8px}nav#nav .v55who b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}nav#nav .v55who small{color:#9fb4c4}
nav#nav .v55s{padding:0 12px 10px}
nav#nav .v55s button{width:100%;height:38px;border-radius:10px;border:1px solid #ffffff22;background:#1b4466;color:#a9bccb;display:flex;align-items:center;gap:8px;padding:0 12px;text-align:left}
nav#nav .v55s button:hover{border-color:var(--acc,#c8962e);filter:none}
nav#nav .v55s kbd{margin-left:auto;font:500 11px monospace;border:1px solid currentColor;border-radius:5px;padding:1px 6px;opacity:.75}
nav#nav .v55t{flex:1;overflow-y:auto;padding:2px 8px 12px;min-height:0;scrollbar-width:thin}
nav#nav .v55sec{margin:2px 0}
nav#nav .v55sb{width:100%;display:flex;align-items:center;gap:12px;padding:9px 10px;border:0;background:none;border-radius:10px;text-align:left;color:#e9eff4;position:relative;font:inherit;transition:background .15s}
nav#nav .v55sb:hover{background:#1b4466;filter:none}
nav#nav .v55sec.cur>.v55sb{background:#1b4466}
nav#nav .v55sec.cur>.v55sb::before{content:"";position:absolute;left:-8px;top:9px;bottom:9px;width:3px;border-radius:0 3px 3px 0;background:var(--acc,#c8962e)}
nav#nav .v55ic{width:26px;text-align:center;font-size:18px;flex:none}
nav#nav .v55lb{flex:1;font-weight:600;min-width:0}
nav#nav .v55cn{font-size:11px;color:#9fb4c4;background:#ffffff14;border-radius:9px;padding:1px 7px}
nav#nav .v55ch{width:14px;height:14px;flex:none;color:#9fb4c4;transition:transform .2s}
nav#nav .v55sec.open>.v55sb .v55ch{transform:rotate(90deg)}
nav#nav .v55pn{display:grid;grid-template-rows:0fr;transition:grid-template-rows .22s ease}
nav#nav .v55sec.open>.v55pn{grid-template-rows:1fr}
nav#nav .v55pn>div{overflow:hidden;min-height:0}
nav#nav .v55in{margin:2px 0 8px 23px;padding-left:12px;border-left:1px solid #ffffff1c}
nav#nav .v55g,.v55fly .v55g{margin:10px 0 3px;padding:0 8px;font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:#9fb4c4;font-weight:600}
body.v55 nav#nav a.v55l{display:flex;align-items:center;gap:9px;padding:7px 8px;border:0;border-bottom:0;border-radius:8px;color:#e9eff4;box-shadow:none;background:none;transition:background .15s,transform .15s;min-width:0;cursor:pointer}
body.v55 nav#nav a.v55l:hover{background:#1b4466;transform:translateX(2px)}
body.v55 nav#nav a.v55l.cur{background:none;box-shadow:none}
body.v55 nav#nav a.v55l[aria-current=page],body.v55 nav#nav a.v55l[aria-current=page]:hover{background:var(--acc,#c8962e);color:#2a1c00;font-weight:600;transform:none}
nav#nav .v55li{width:20px;text-align:center;flex:none;font-size:14px}nav#nav .v55tx{min-width:0;overflow-wrap:anywhere}
nav#nav mark{background:#e3b650;color:#1b1300;border-radius:3px;padding:0 1px}
nav#nav .v55f{border-top:1px solid #ffffff1c;padding:10px 12px}
nav#nav .v55f button{width:100%;height:34px;border-radius:9px;border:1px solid #ffffff22;background:#1b4466;color:#e9eff4;display:flex;align-items:center;justify-content:center;gap:8px}
nav#nav .v55f button:hover{border-color:var(--acc,#c8962e);filter:none}
/* mode réduit */
@media(min-width:800px){
body.v55rail nav#nav .v55who,body.v55rail nav#nav .v55lb,body.v55rail nav#nav .v55cn,body.v55rail nav#nav .v55ch,body.v55rail nav#nav .v55pn,body.v55rail nav#nav .v55s .v55tt,body.v55rail nav#nav .v55s kbd,body.v55rail nav#nav .v55f .v55tt{display:none}
body.v55rail nav#nav .v55sb{justify-content:center;padding:10px 0}body.v55rail nav#nav .v55s button{justify-content:center;padding:0}body.v55rail nav#nav .v55s{padding:10px 14px}
body.v55rail nav#nav .v55f svg{transform:rotate(180deg)}}
/* volet flottant et palette */
.v55fly{position:fixed;z-index:9000;background:#fff;color:#16252f;border:1px solid #dce3e9;border-radius:14px;box-shadow:0 12px 36px #0f263840;padding:10px;min-width:240px;max-width:min(360px,92vw);max-height:82vh;overflow:auto}
.v55fly h4{margin:2px 8px 6px;font-size:13px;color:#16252f}.v55fly .v55g{color:#5b6b77}
.v55fly a{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:8px;cursor:pointer;color:inherit;border:0}.v55fly a:hover{background:#c8962e22}.v55fly a[aria-current=page]{background:var(--acc,#c8962e);color:#2a1c00;font-weight:600}
.gdark .v55fly,.gdark .v55pal{background:#1d2b36;color:#e6edf2;border-color:#2b3d4b}.gdark .v55fly h4{color:#e6edf2}
.v55ov{position:fixed;inset:0;background:#06101a99;z-index:9600;display:none;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}.v55ov.on{display:flex}
.v55pal{width:min(560px,100%);background:#fff;color:#16252f;border:1px solid #dce3e9;border-radius:16px;box-shadow:0 12px 36px #0f263866;overflow:hidden}
.v55pal input{width:100%;height:52px;border:0;border-bottom:1px solid #dce3e9;background:transparent;color:inherit;padding:0 18px;font-size:16px;outline:none;border-radius:0}
.v55pal ul{list-style:none;margin:0;padding:6px;max-height:50vh;overflow:auto}
.v55pal li button{display:flex;gap:10px;align-items:center;width:100%;padding:9px 10px;border:0;background:none;border-radius:9px;text-align:left;color:inherit}
.v55pal li button[aria-selected=true]{background:#c8962e26}.v55pal small{color:#5b6b77;margin-left:auto;white-space:nowrap}
@media(prefers-reduced-motion:reduce){nav#nav *,body.v55 main{transition:none!important}}
`;document.head.appendChild(css);

/* ---------- données : arborescence filtrée par droits + modules non classés ---------- */
function build(){
  const placed=new Set();const secs=[];
  MENU.forEach(s=>{const groups=[];s.groups.forEach(g=>{const ls=g.ls.filter(l=>okMod(l.m));if(ls.length){groups.push({id:g.id,label:g.label,ls});ls.forEach(l=>placed.add(l.m))}});if(groups.length)secs.push({id:s.id,label:s.label,icon:s.icon,groups})});
  /* modules autorisés mais absents de l'arborescence (ajoutés par d'autres versions) */
  const rest=[];try{GR.forEach(g=>g[1].forEach(k=>{if(!placed.has(k)&&!rest.some(r=>r.m===k)&&okMod(k)){let t=k;try{t=lab(k)}catch(e){}rest.push({id:'x_'+k,t:String(t).replace(/^[^\p{L}\p{N}]+/u,'').trim(),i:(typeof IC!=='undefined'&&IC[k])||'🗂️',m:k})}}))}catch(e){}
  if(rest.length)secs.push({id:'autres',label:'Autres modules',icon:'🧩',groups:[{id:'autres-g',label:'Divers',ls:rest}]});
  return secs}
const sigOf=secs=>secs.map(s=>s.id+':'+s.groups.map(g=>g.ls.map(l=>l.m).join(',')).join('|')).join(';');
let state={open:{},lastLeaf:'',sig:'',q:''};
const chev='<svg class="v55ch" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>';
function secOfCur(secs,k){const lid=state.lastLeaf;let hit=null;secs.forEach(s=>s.groups.forEach(g=>g.ls.forEach(l=>{if(l.m===k&&(!hit||l.id===lid))hit={s,l}})));return hit}
function leaf(l,first,cls){return `<a class="${cls}" ${first?'id="n_'+E(l.m)+'" ':''}data-m="${E(l.m)}" data-lid="${E(l.id)}" role="link" tabindex="0" onclick="go('${E(l.m)}')"><span class="v55li" aria-hidden="true">${E(l.i)}</span><span class="v55tx">${E(l.t)}</span></a>`}
function render(force){
  const nav=G('nav'),u=ME();if(!nav||!u)return;
  const secs=build(),sg=sigOf(secs)+'|'+(u.id||'')+'|'+(u.nom||'')+'|'+(pref().rail?1:0);
  if(!force&&nav.dataset.v55===sg&&nav.querySelector('.v55t'))return;
  nav.dataset.v55=sg;state.sig=sg;
  const hit=secOfCur(secs,CUR());if(hit&&!Object.keys(state.open).length)state.open[hit.s.id]=true;
  const seen=new Set();let role='';try{role=roleLabel(u.role)}catch(e){}
  let egl='';try{egl=curEgl()||''}catch(e){}
  nav.innerHTML=`<div class="v55who"><b>${E(u.nom||'')}</b><small>${E(role)}${egl?' · '+E(egl):''}</small></div>
   <div class="v55s"><button type="button" id="v55pb" aria-label="Chercher une page (Ctrl K)"><span aria-hidden="true">🔍</span><span class="v55tt">Chercher une page…</span><kbd>Ctrl K</kbd></button></div>
   <div class="v55t" role="tree">${secs.map(s=>{const open=!!state.open[s.id],cn=s.groups.reduce((n,g)=>n+g.ls.length,0);
    return `<div class="v55sec${open?' open':''}" data-s="${E(s.id)}"><button type="button" class="v55sb" data-sec="${E(s.id)}" aria-expanded="${open}" title="${E(s.label)}"><span class="v55ic" aria-hidden="true">${E(s.icon)}</span><span class="v55lb">${E(s.label)}</span><span class="v55cn">${cn}</span>${chev}</button><div class="v55pn"><div><div class="v55in">${s.groups.map(g=>`<div class="v55g">${E(g.label)}</div>`+g.ls.map(l=>{const f=!seen.has(l.m);seen.add(l.m);return leaf(l,f,'v55l')}).join('')).join('')}</div></div></div></div>`}).join('')}</div>
   <div class="v55f"><button type="button" class="v55rail-b" id="v55rb" title="Réduire / étendre le menu" aria-label="Réduire le menu"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg><span class="v55tt">Réduire</span></button></div>`;
  mark()}
function mark(){const nav=G('nav');if(!nav)return;const k=CUR(),secs=build();const hit=secOfCur(secs,k);
  nav.querySelectorAll('a.v55l').forEach(a=>{a.classList.remove('cur');const on=hit&&a.dataset.m===k&&a.dataset.lid===hit.l.id;if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  nav.querySelectorAll('.v55sec').forEach(s=>s.classList.toggle('cur',!!hit&&s.dataset.s===hit.s.id));
  if(hit&&state.cur!==k){state.cur=k;state.open={};state.open[hit.s.id]=true;nav.querySelectorAll('.v55sec').forEach(s=>{const o=s.dataset.s===hit.s.id;s.classList.toggle('open',o);const b=s.querySelector('.v55sb');if(b)b.setAttribute('aria-expanded',o)})}}

/* ---------- volet flottant (mode réduit) ---------- */
let fly=null,flyT=0,flyFor='';
const railOn=()=>innerWidth>=800&&document.body.classList.contains('v55rail');
function closeFly(){clearTimeout(flyT);if(fly){fly.remove();fly=null}flyFor=''}
function openFly(btn,sid){const s=build().filter(x=>x.id===sid)[0];if(!s)return;if(flyFor===sid&&fly)return;closeFly();flyFor=sid;
  fly=document.createElement('div');fly.className='v55fly';const k=CUR();
  fly.innerHTML=`<h4><span aria-hidden="true">${E(s.icon)}</span>${E(s.label)}</h4>`+s.groups.map(g=>`<div class="v55g">${E(g.label)}</div>`+g.ls.map(l=>`<a data-m="${E(l.m)}" data-lid="${E(l.id)}"${l.m===k?' aria-current="page"':''} onclick="go('${E(l.m)}')"><span aria-hidden="true">${E(l.i)}</span>${E(l.t)}</a>`).join('')).join('');
  document.body.appendChild(fly);const r=btn.getBoundingClientRect();fly.style.left=(r.right+8)+'px';fly.style.top=Math.max(60,Math.min(r.top,innerHeight-fly.offsetHeight-8))+'px';
  fly.addEventListener('mouseenter',()=>clearTimeout(flyT));fly.addEventListener('mouseleave',()=>{flyT=setTimeout(closeFly,220)});
  fly.addEventListener('click',e=>{const a=e.target.closest('a');if(a){state.lastLeaf=a.dataset.lid;closeFly()}})}

/* ---------- palette de recherche ---------- */
let pal={items:[],i:0};
function ov(){let o=G('v55ov');if(o)return o;o=document.createElement('div');o.id='v55ov';o.className='v55ov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML='<div class="v55pal"><input id="v55q" type="text" placeholder="Chercher une page ou un module…" autocomplete="off" aria-label="Chercher"><ul id="v55l"></ul></div>';document.body.appendChild(o);
  o.addEventListener('click',e=>{if(e.target===o)palClose();const b=e.target.closest('button[data-pi]');if(b){pal.i=+b.dataset.pi;palGo()}});
  G('v55q').addEventListener('input',()=>{pal.i=0;palRender()});return o}
function palRender(){const q=N(G('v55q').value.trim()),all=[];build().forEach(s=>s.groups.forEach(g=>g.ls.forEach(l=>all.push({s,g,l}))));
  pal.items=all.filter(x=>!q||N(x.l.t+' '+x.g.label+' '+x.s.label+' '+x.l.m).includes(q)).slice(0,30);pal.i=Math.min(pal.i,Math.max(0,pal.items.length-1));
  G('v55l').innerHTML=pal.items.map((x,i)=>`<li><button type="button" data-pi="${i}" aria-selected="${i===pal.i}"><span aria-hidden="true">${E(x.l.i)}</span>${E(x.l.t)}<small>${E(x.s.label)}</small></button></li>`).join('')||'<li style="padding:12px;color:#5b6b77">Aucune page ne correspond.</li>'}
function palOpen(){if(!ME())return;const o=ov();o.classList.add('on');G('v55q').value='';pal.i=0;palRender();setTimeout(()=>G('v55q').focus(),60)}
function palClose(){const o=G('v55ov');if(o)o.classList.remove('on')}
function palGo(){const x=pal.items[pal.i];if(!x)return;palClose();state.lastLeaf=x.l.id;try{document.getElementById('nav').classList.remove('on');document.body.classList.remove('mo')}catch(e){}go(x.l.m)}

/* ---------- événements ---------- */
document.addEventListener('click',e=>{
  /* ☰ Menu : réduit / étend sur ordinateur, ouvre le tiroir sur téléphone (comportement d'origine) */
  const t=e.target.closest&&e.target.closest('[onclick="tg()"],[onclick=tg\\(\\)]');
  if(t&&document.body.classList.contains('v55')&&innerWidth>=800){e.stopImmediatePropagation();e.preventDefault();toggleRail();return}
  const b=e.target.closest&&e.target.closest('#nav button');
  if(!e.target.closest('.v55fly')&&!(b&&b.classList.contains('v55sb')&&railOn()))closeFly();
  if(!b)return;
  if(b.id==='v55pb'){palOpen();return}
  if(b.id==='v55rb'){toggleRail();return}
  if(b.dataset.sec){const id=b.dataset.sec;if(railOn()){openFly(b,id);return}
    const sec=b.closest('.v55sec'),was=sec.classList.contains('open');document.querySelectorAll('#nav .v55sec').forEach(s=>{s.classList.remove('open');const x=s.querySelector('.v55sb');if(x)x.setAttribute('aria-expanded','false')});
    if(!was){sec.classList.add('open');b.setAttribute('aria-expanded','true')}state.open={};state.open[id]=!was}
},true);
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('#nav a.v55l');if(a)state.lastLeaf=a.dataset.lid},true);
function toggleRail(){const r=!document.body.classList.contains('v55rail');document.body.classList.toggle('v55rail',r);setPref({rail:r});closeFly();const n=G('nav');if(n)n.dataset.v55='';render(true)}
document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('#nav .v55sb');if(!b||!railOn()||!matchMedia('(hover:hover)').matches)return;clearTimeout(flyT);openFly(b,b.dataset.sec)});
document.addEventListener('mouseout',e=>{const b=e.target.closest&&e.target.closest('#nav .v55sb');if(b&&fly&&railOn())flyT=setTimeout(closeFly,260)});
window.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&ME()&&G('nav')){e.preventDefault();e.stopImmediatePropagation();palOpen();return}
  const o=G('v55ov');
  if(e.key==='Escape'){palClose();closeFly();return}
  if(o&&o.classList.contains('on')){if(e.key==='ArrowDown'){e.preventDefault();pal.i=Math.min(pal.i+1,pal.items.length-1);palRender()}else if(e.key==='ArrowUp'){e.preventDefault();pal.i=Math.max(pal.i-1,0);palRender()}else if(e.key==='Enter'){e.preventDefault();palGo()}return}
  const nav=e.target.closest&&e.target.closest('#nav');
  if(nav&&(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Enter'||e.key===' ')){
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('a.v55l')){e.preventDefault();e.target.click();return}
    if(e.key==='Enter'||e.key===' ')return;
    const items=[...nav.querySelectorAll('.v55sb,.v55sec.open a.v55l')].filter(x=>x.offsetParent!==null),i=items.indexOf(document.activeElement);if(i>=0){e.preventDefault();(items[i+(e.key==='ArrowDown'?1:-1)]||items[i]).focus()}}
},true);
window.addEventListener('resize',closeFly);

/* ---------- branchement ---------- */
safe(()=>{const o=window.go;if(typeof o!=='function'||o.__v55)return;const w=function(m){const r=o.apply(this,arguments);safe(mark,'mark');return r};w.__v55=1;window.go=w},'wrap go');
safe(()=>{const o=window.app;if(typeof o!=='function'||o.__v55)return;const w=function(){const r=o.apply(this,arguments);safe(()=>{document.body.classList.add('v55');document.body.classList.toggle('v55rail',!!pref().rail);render(true)},'app');return r};w.__v55=1;window.app=w},'wrap app');
setInterval(()=>safe(()=>{const has=!!(G('nav')&&ME());document.body.classList.toggle('v55',has);if(has){document.body.classList.toggle('v55rail',!!pref().rail);G('nav').querySelectorAll(':scope > details').forEach(d=>d.remove());render(false);if(!G('nav').querySelector('.v55t'))render(true)}else closeFly()},'tick'),350);
window.v55Render=()=>render(true);
})();

