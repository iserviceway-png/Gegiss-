
/* ===== V1.15 : tableau de bord stable (membres / départements / connectés en direct), circuit de transfert complet (envoi automatique, « Inscrire membre transféré », archivage), impressions (membres, donateurs, biens, J.A), formulaires embellis, nouveaux champs du portail membre ===== */
(function(){
'use strict';
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const nowHM=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const safe=(fn,tag)=>function(){try{return fn.apply(this,arguments)}catch(e){console.error('V1.15 '+(tag||''),e);try{alert('⚠ Action impossible ('+String(e&&e.message||e).slice(0,80)+'). Vos données sont conservées.')}catch(_){}}};
const fr=d=>{if(!d)return '—';const p=String(d).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d)};
const ownL=a=>{try{return own(a||[])}catch(e){return a||[]}};
const eglNow=()=>{try{return curEgl()}catch(e){return ''}};
const isSecr=()=>!!me&&(me.role==='secretaire'||(me.role==='admin'||GL(['secretariat'],'edit')));
const money=o=>{const k=Object.keys(o).filter(x=>o[x]);return k.length?k.map(d=>Number(o[d]).toLocaleString('fr-FR')+' '+d).join('<br>'):'—'};

/* ---------- 0. Styles : formulaires plus beaux, boutons et formulaires fixes ---------- */
if(!G('v15css')){const s=document.createElement('style');s.id='v15css';s.textContent=`
html{overflow-y:scroll;scroll-behavior:auto}
#main{overflow-anchor:none}
button,.btn,select,input,textarea{touch-action:manipulation}
#main button{visibility:visible!important;opacity:1!important}
#main input,#main select,#main textarea{font-size:16px}
/* Formulaires */
#main .v15form{max-width:880px;margin:0 auto;border-radius:16px;padding:20px 22px;border-top:5px solid var(--acc,#c8962e);background:linear-gradient(180deg,#fff 0,#fbfcfd 100%);box-shadow:0 6px 24px #12324a1a}
#main .v15form>h3{margin:0 0 4px;font-size:21px;color:var(--pri,#12324a);display:flex;align-items:center;gap:8px}
#main .v15form>h3:after{content:"";flex:1;height:2px;background:linear-gradient(90deg,var(--acc,#c8962e),transparent)}
.v15grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px 18px;margin-top:12px}
.v15grid .fgrp{display:flex;flex-direction:column;gap:5px;min-width:0}
.v15grid .fgrp.wide{grid-column:1/-1}
.v15form label{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--mut,#5d6d78);margin:0}
.v15form input,.v15form select,.v15form textarea{width:100%;border:1.5px solid var(--bd,#d5dde3);border-radius:10px;padding:11px 12px;background:#fff;transition:border-color .15s,box-shadow .15s;min-height:44px}
.v15form input:focus,.v15form select:focus,.v15form textarea:focus{outline:none;border-color:var(--acc,#c8962e);box-shadow:0 0 0 4px #c8962e2b}
.v15form input[readonly]{background:#f1f4f6;color:#5d6d78}
.v15sec{grid-column:1/-1;margin:10px 0 0;padding:6px 12px;border-left:4px solid var(--acc,#c8962e);background:#f4f1e8;border-radius:6px;font-size:13px;font-weight:700;color:var(--pri,#12324a);letter-spacing:.03em}
.v15form>.row:last-child,.v15bar{position:sticky;bottom:0;background:linear-gradient(0deg,#fff 70%,#fff0);padding:14px 0 4px;margin-top:16px;display:flex;gap:10px;flex-wrap:wrap}
.v15form>.row:last-child button{min-height:46px;padding:0 20px;border-radius:12px;font-weight:700}
/* Tableau de bord */
.v15dash{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:0 0 12px}
.v15k{border-radius:16px;padding:16px 18px;color:#fff;cursor:pointer;position:relative;overflow:hidden;min-height:112px;box-shadow:0 6px 18px #12324a30}
.v15k small{opacity:.85;font-size:12px;letter-spacing:.06em;text-transform:uppercase;font-weight:700}
.v15k .n{font-size:44px;font-weight:800;line-height:1.1;margin-top:6px;font-variant-numeric:tabular-nums}
.v15k .s{font-size:12px;opacity:.85}
.v15k i{position:absolute;right:12px;top:8px;font-size:34px;opacity:.28;font-style:normal}
.v15k.a{background:linear-gradient(135deg,#12324a,#1f5a7f)}.v15k.b{background:linear-gradient(135deg,#8a6a1c,#c8962e)}.v15k.c{background:linear-gradient(135deg,#1f6b44,#2e9d68)}
.v15k.c .n:before{content:"";display:inline-block;width:12px;height:12px;border-radius:50%;background:#7dffb0;margin-right:10px;vertical-align:middle;animation:v15p 1.6s infinite}
@keyframes v15p{0%{box-shadow:0 0 0 0 #7dffb099}70%{box-shadow:0 0 0 10px #7dffb000}100%{box-shadow:0 0 0 0 #7dffb000}}
.v15chart{margin:0 0 12px}.v15chart h4{margin:0 0 10px}
.v15bar1{display:grid;grid-template-columns:minmax(90px,170px) 1fr 40px;gap:8px;align-items:center;margin:6px 0;font-size:13px}
.v15bar1 .t{height:18px;border-radius:9px;background:#e8edf1;overflow:hidden}.v15bar1 .t b{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#c8962e,#e6bd6a);min-width:3px;transition:width .4s}
.v15bar1 span:last-child{text-align:right;font-weight:700}
.v15pr{border-radius:14px;border-left:5px solid var(--acc,#c8962e)}
.v15pr .row{gap:8px;flex-wrap:wrap}
.v15pr select,.v15pr input{width:auto;min-height:40px;border:1.5px solid var(--bd);border-radius:10px;padding:6px 10px}
.v15ar{border-left:5px solid #6a4c93;border-radius:12px}
.v15info{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.v15info>div{border-radius:12px;padding:12px;background:#f7f9fb;border:1px solid var(--bd)}
.v15info small{display:block;color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.05em;font-weight:700}
.v15info b{font-size:17px}.v15yes{color:#2e7d4f}.v15no{color:#b3372f}
`;document.head.appendChild(s)}

/* ---------- 1. Données dérivées ---------- */
const memberOf=n=>(db.membres||[]).find(m=>Z(m.nom)===Z(n));
const inClass=m=>(db.ecole&&db.ecole.classes||[]).filter(c=>(c.memberIds||[]).includes(m.id));
const ecoleDonne=m=>(db.ecole&&db.ecole.contributions||[]).filter(c=>c.memberId===m.id&&Number(c.montant)>0);
function chorOf(m){
  if(m.choriste==='Oui')return true;if(m.choriste==='Non')return false;
  try{return (db.chor||[]).some(c=>JSON.stringify(c).replace(/[^\p{L}\p{N} ]/gu,' ').split(/\s{2,}/).some(()=>false)||Z(JSON.stringify(c)).indexOf(Z(m.nom))>=0)}catch(e){return false}
}
function jaOf(m){
  if(m.ja==='Oui')return true;if(m.ja==='Non')return false;
  return (db.jaClubs||[]).some(j=>Z(j.nom)===Z(m.nom));
}
function depOf(m){
  if(m.dep==='Oui')return true;if(m.dep==='Non')return false;
  return (db.depts||[]).some(d=>Z(d.resp)===Z(m.nom))||(db.users||[]).some(u=>u.role==='departement'&&Z(u.nom)===Z(m.nom));
}
const statLabel=m=>{const s=m.statut||'Membre';return (s==='Membre'&&m.active!==false)?'Actif':s==='Membre'?'Inactif':s};

/* ---------- 2. Tableau de bord stable ---------- */
function presList(){
  let P={};try{P=JSON.parse(localStorage.egl_pres||'{}')}catch(e){}
  const my=Z(eglNow()),out=Object.values(P).filter(x=>x&&Date.now()-x.t<25e3&&(!my||me&&me.sup||!x.e||Z(x.e)===my));
  if(me&&!out.some(x=>x.n===me.nom))out.push({n:me.nom,r:me.role,e:eglNow(),t:Date.now()});
  return out;
}
function deptStats(){
  const ds=ownL(db.depts).filter(d=>d&&String(d.nom||'').trim());
  const seen=new Set(),L=[];
  ds.forEach(d=>{const k=Z(d.nom);if(seen.has(k))return;seen.add(k);
    const n=ownL(db.membres).filter(m=>Z(m.dept)===k&&!['Transféré','Radié'].includes(m.statut)).length;L.push({nom:d.nom,n})});
  return L.sort((a,b)=>b.n-a.n||a.nom.localeCompare(b.nom));
}
function v15Stats(){
  const nm=window.memberCount?memberCount():ownL(db.membres).length;
  const nd=window.deptCount?deptCount():ownL(db.depts).length;
  const pr=presList();
  return{nm,nd,nc:pr.length,pr,ds:deptStats()};
}
function chartHtml(ds){
  if(!ds.length)return '<p class=mut>Aucun département enregistré pour le moment.</p>';
  const max=Math.max(1,...ds.map(d=>d.n));
  return ds.slice(0,14).map(d=>`<div class=v15bar1><span>${E(d.nom)}</span><span class=t><b style="width:${Math.round(d.n/max*100)}%"></b></span><span>${d.n}</span></div>`).join('');
}
function v15DashBlock(){
  const s=v15Stats();
  return `<div class=v15dash id=v15dash>
  <div class="v15k a" onclick="go('membres')"><i>👥</i><small>Membres</small><div class=n id=v15m>${s.nm}</div><div class=s>Total, mis à jour automatiquement</div></div>
  <div class="v15k b" onclick="go('depts')"><i>🏛️</i><small>Départements</small><div class=n id=v15d>${s.nd}</div><div class=s>Avec répartition ci-dessous</div></div>
  <div class="v15k c"><i>🟢</i><small>Utilisateurs connectés</small><div class=n id=v15c>${s.nc}</div><div class=s id=v15cn>${E(s.pr.map(x=>x.n).slice(0,3).join(', '))}</div></div></div>
  <div class="card v15chart"><h4>📊 Départements — nombre de membres</h4><div id=v15ch>${chartHtml(s.ds)}</div></div>`;
}
function v15Refresh(){
  const a=G('v15m');if(!a){clearInterval(window._v15t);window._v15t=null;return}
  try{const s=v15Stats();
    const set=(id,v)=>{const e=G(id);if(e&&e.textContent!==String(v))e.textContent=v};
    set('v15m',s.nm);set('v15d',s.nd);set('v15c',s.nc);set('v15cn',s.pr.map(x=>x.n).slice(0,3).join(', '));
    const ch=G('v15ch');if(ch){const h=chartHtml(s.ds);if(ch._h!==h){ch._h=h;ch.innerHTML=h}}
    const cn=G('v15conn');if(cn){const hh=s.pr.map(x=>`<div class=ev><b>${E(x.n)}</b><div>${E((typeof RL!=='undefined'&&RL[x.r])||x.r||'')}${x.e?', '+E(x.e):''}</div></div>`).join('');if(cn._h!==hh){cn._h=hh;cn.innerHTML=hh}}}catch(e){console.warn(e)}
}
const _dash15=window.dash;
window.dash=function(){
  let h='';try{h=typeof _dash15==='function'?_dash15.apply(this,arguments):''}catch(e){console.error('dash',e);h=''}
  try{
    /* retire les anciennes cartes Membres/Départements (qui pouvaient rester à 0) */
    h=h.replace(/<div class="card kpi [^"]*" onclick="go\('(membres|depts)'\)">[\s\S]*?<\/div><\/div>/g,'');
    h=h.replace(/<div class=card><h4>Tableau de bord vide<\/h4>[\s\S]*?<\/div>/,'');
    const blk=v15DashBlock()+`<div class=card><h4><span class=pulse></span>Connectés maintenant</h4><div id=v15conn>${presList().map(x=>`<div class=ev><b>${E(x.n)}</b><div>${E((typeof RL!=='undefined'&&RL[x.r])||x.r||'')}${x.e?', '+E(x.e):''}</div></div>`).join('')}</div></div>`;
    const i=h.indexOf('<div class=row style="margin:0 0 10px">');
    h=i>=0?h.slice(0,i)+blk+h.slice(i):h+blk;
    clearInterval(window._v15t);window._v15t=setInterval(v15Refresh,3000);
    setTimeout(v15Refresh,60);
  }catch(e){console.error('dash V1.15',e)}
  return h;
};
/* Le tableau de bord se réaffiche dès qu'un membre est ajouté */
const _sv15=window.save;
if(typeof _sv15==='function'&&!_sv15.__v15){const w=function(){const r=_sv15.apply(this,arguments);try{setTimeout(v15Refresh,0)}catch(e){}return r};w.__v15=1;try{window.save=w}catch(e){}}
window.addEventListener('storage',()=>{try{v15Refresh()}catch(e){}});

/* ---------- 3. Transfert : envoi automatique + archivage + « Inscrire membre transféré » ---------- */
function addCorrTrace(x,action,note){x.trace=x.trace||[];x.trace.push({action,par:(me&&me.nom)||'—',date:today(),time:nowHM(),ts:Date.now(),note:note||''})}
function v15Dispatch(d){
  if(!d||!d.trf||d.trf.sent15)return;
  const m=(db.membres||[]).find(x=>x.id===d.trf.mid);if(!m)return;
  const dest=d.trf.dest||d.destE||'';if(!dest)return;
  const orig=d.egl||eglNow();
  const fin=[...(db.entrees||[]),...(db.camp||[])].filter(e=>e.pers===m.nom&&(!e.egl||Z(e.egl)===Z(orig)));
  const cls=inClass(m).map(c=>c.nom);
  const snap={nom:m.nom,sexe:m.sexe||'',tel:m.tel||'',adr:m.adr||'',dept:m.dept||'',origine:orig,bapt:m.bapt||'',categorie:m.categorie||'',age:m.age||'',dateAdhesion:m.date||'',
    choriste:chorOf(m)?'Oui':'Non',ja:jaOf(m)?'Oui':'Non',dep:depOf(m)?'Oui':'Non',classeEcole:cls.join(', '),statutAvant:(d.trf.prevStatut||'Membre'),
    ecoleDonne:ecoleDonne(m).length?'Oui':'Non',nbOperationsFinancieres:fin.length};
  const lettre='LETTRE DE TRANSFERT\n\nDe : '+orig+'\nÀ : Secrétariat de l’église « '+dest+' »\nDate : '+fr(today())+'\n\nObjet : Transfert du membre '+m.nom+'\n\nNous certifions que '+m.nom+', membre de l’église « '+orig+' », est transféré(e) vers votre église avec l’accord du Pasteur.\nMotif : '+(d.trf.motif||'—')+'\nDate souhaitée : '+fr(d.trf.souhait)+'\nValidé par : '+(d.pas||'le Pasteur')+'\nRéférence du dossier : '+d.ref+'\n\nInformations du membre : téléphone '+(m.tel||'—')+', adresse '+(m.adr||'—')+', département '+(m.dept||'—')+', baptisé(e) le '+fr(m.bapt)+'.\nChoriste : '+snap.choriste+' · J.A : '+snap.ja+' · Départementaire : '+snap.dep+(cls.length?' · Classe de l’École du Sabbat : '+snap.classeEcole:'')+'.\n\nNous vous prions de bien vouloir l’inscrire comme membre actif.';
  db.corr=db.corr||[];
  const c={id:uid(),ref:nref('COR',db.corr),de:orig,a:dest,type:'Transfert de membre',objet:'Lettre de transfert — '+m.nom,contenu:lettre,membre:snap,att:[...(d.att||[])],date:today(),par:(me&&me.nom)||'—',st:'Envoyé',ts:Date.now(),trfRef:d.ref,docId:d.id,auto:true,trace:[]};
  addCorrTrace(c,'Lettre et informations du membre envoyées automatiquement au Secrétariat de « '+dest+' »');
  db.corr.push(c);
  /* Archivage complet dans l'ancienne église */
  const arch={id:uid(),egl:orig,mid:m.id,nom:m.nom,dest,ref:d.ref,date:today(),par:(me&&me.nom)||'—',ts:Date.now(),
    fiche:JSON.parse(JSON.stringify(Object.assign({},m,{pinh:undefined}))),snap,finances:JSON.parse(JSON.stringify(fin)),
    ecole:{classes:cls,contributions:JSON.parse(JSON.stringify((db.ecole&&db.ecole.contributions||[]).filter(x=>x.memberId===m.id)))},
    lettre,corrRef:c.ref,trace:JSON.parse(JSON.stringify(d.trace||[]))};
  (db.archivesMembres=db.archivesMembres||[]).push(arch);
  m.archived=true;m.archiveId=arch.id;
  d.trf.sent15=true;d.trf.corrId=c.id;
  try{addTrace15(d,'Lettre et informations envoyées automatiquement au Secrétariat de « '+dest+' » ('+c.ref+') ; fiche du membre archivée')}catch(e){}
  try{log('Transfert : lettre envoyée à « '+dest+' » et fiche de '+m.nom+' archivée ('+c.ref+')')}catch(e){}
  save();
}
function addTrace15(d,action){d.trace=d.trace||[];d.trace.push({st:'Archivé',action,par:(me&&me.nom)||'—',role:'',date:today(),time:nowHM(),ts:Date.now(),note:''})}
const _ta=window.trfActivate;
if(typeof _ta==='function'){
  window.trfActivate=async function(d){
    const r=await _ta.apply(this,arguments);
    try{if(d&&d.st==='Archivé'&&d.trf&&d.trf.activatedAt&&!d.trf.sent15){v15Dispatch(d);go('secretariat')}}catch(e){console.error('V1.15 envoi',e);alert('⚠ Le transfert est activé mais l’envoi automatique a échoué : '+(e&&e.message||e))}
    return r;
  };
}
/* Remise à niveau : transferts déjà activés avant V1.15 */
function v15Catchup(){
  try{(db.docs||[]).forEach(d=>{if(d.trf&&d.trf.activatedAt&&!d.trf.sent15&&(d.trf.dest||d.destE)){const ok=(db.membres||[]).some(x=>x.id===d.trf.mid);if(ok)v15Dispatch(d)}})}catch(e){console.warn(e)}
}
window.v15Inscrire=function(id){
  if(!isSecr())return alert('Seul le Secrétariat peut inscrire un membre transféré.');
  const x=(db.corr||[]).find(c=>c.id===id);if(!x||!x.membre)return alert('Courrier introuvable.');
  if(window._v15busy)return;window._v15busy=true;setTimeout(()=>{window._v15busy=false},1500);
  const s=x.membre,my=eglNow();
  if(Z(x.a)!==Z(my))return alert('Ce courrier est destiné à « '+x.a+' ».');
  const ex=ownL(db.membres).find(m=>Z(m.nom)===Z(s.nom)&&!['Transféré','Radié'].includes(m.statut));
  if(ex)return alert('« '+s.nom+' » est déjà inscrit(e) dans votre église.');
  const go2=async()=>{
    const ok=typeof ensAsk==='function'?await ensAsk('Inscrire « '+s.nom+' » comme membre actif de « '+my+' » ?'):confirm('Inscrire « '+s.nom+' » comme membre actif ?');
    if(!ok)return;
    const dpt=ownL(db.depts).some(d=>Z(d.nom)===Z(s.dept))?s.dept:'';
    const m={id:uid(),egl:my,nom:s.nom,sexe:s.sexe||'',tel:s.tel||'',adr:s.adr||'',dept:dpt,bapt:s.bapt||'',categorie:s.categorie||(s.sexe==='F'?'Femmes':s.sexe==='M'?'Hommes':''),age:s.age||'',
      statut:'Membre',active:true,date:today(),choriste:s.choriste||'',ja:s.ja||'',dep:s.dep||'',transfertDe:s.origine||x.de,transfertRef:x.ref,par:me.nom,ts:Date.now()};
    m.statutHist=[{de:'Transfert reçu',vers:'Membre',par:me.nom,motif:'Inscription du membre transféré depuis « '+(s.origine||x.de)+' » ('+x.ref+')',d:today()}];
    db.membres.push(m);
    x.st='Traité';x.trPar=me.nom;x.trDate=today();x.trTs=Date.now();x.inscrit={mid:m.id,par:me.nom,date:today()};
    addCorrTrace(x,'Membre transféré inscrit comme membre actif dans « '+my+' »');
    /* retour d'information vers l'église d'origine (même appareil) */
    try{const d=(db.docs||[]).find(z=>z.id===x.docId);if(d){addTrace15(d,'Membre inscrit comme actif dans l’église d’accueil « '+my+' » par '+me.nom)}}catch(e){}
    try{log('Membre transféré inscrit (actif) : '+m.nom+' ← '+(s.origine||x.de)+' ('+x.ref+')')}catch(e){}
    save();go('secretariat');
  };
  go2();
};
/* Secrétariat : bouton « Inscrire membre transféré », archives et impressions */
function arrivalsCard(){
  const my=eglNow();
  const L=(db.corr||[]).filter(x=>x.type==='Transfert de membre'&&x.membre&&Z(x.a)===Z(my)).slice().reverse();
  if(!L.length)return '';
  return `<div class="card v15ar" style="border-left-color:#2e7d4f"><h3 style="margin:0 0 6px">📥 Membres transférés vers mon église</h3><p class=mut><small>La lettre et toutes les informations arrivent ici automatiquement. Le bouton inscrit le membre comme <b>membre actif</b>.</small></p>
  ${L.map(x=>{const done=x.st==='Traité'||ownL(db.membres).some(m=>Z(m.nom)===Z(x.membre.nom)&&!['Transféré','Radié'].includes(m.statut));
    return `<div class=cw-section style="margin:8px 0;padding:10px;border:1px solid var(--bd);border-radius:12px"><div class=row><b>${E(x.membre.nom)}</b><span class=tag>${done?'Inscrit ✔':'À inscrire'}</span></div>
    <small class=mut>${E(x.ref)} · de ${E(x.de)} · ${fr(x.date)}${x.membre.dept?' · '+E(x.membre.dept):''}${x.membre.tel?' · '+E(x.membre.tel):''}</small>
    <details><summary>✉️ Lettre de transfert</summary><pre style="white-space:pre-wrap;font:inherit">${E(x.contenu)}</pre></details>${typeof pj==='function'?pj(x.att):''}
    <div class=row>${done?'':`<button class=ok onclick="v15Inscrire('${x.id}')">✅ Inscrire membre transféré</button>`}</div>
    ${(x.trace||[]).length?`<details class=trc><summary>🧾 Traçabilité (${x.trace.length})</summary><ol>${x.trace.map(t=>`<li><b>${E(t.action)}</b><br><small>${E(t.par)} — ${fr(t.date)} ${E(t.time||'')}</small></li>`).join('')}</ol></details>`:''}</div>`}).join('')}</div>`;
}
function archivesCard(){
  const L=(db.archivesMembres||[]).filter(a=>!a.egl||Z(a.egl)===Z(eglNow())).slice().reverse();
  if(!L.length)return '';
  return `<div class="card v15ar"><h3 style="margin:0 0 6px">🗄️ Archives — membres transférés</h3><p class=mut><small>Fiche complète archivée automatiquement à l’activation du transfert.</small></p>
  ${L.slice(0,20).map(a=>`<div class=row style="border-bottom:1px solid var(--bd);padding:6px 0"><span><b>${E(a.nom)}</b> → ${E(a.dest)}<br><small class=mut>${fr(a.date)} · ${E(a.ref)} · ${(a.finances||[]).length} opération(s) financière(s)</small></span><button onclick="v15PrintArch('${a.id}')">🖨 Fiche</button></div>`).join('')}</div>`;
}
window.v15PrintArch=safe(function(id){
  const a=(db.archivesMembres||[]).find(x=>x.id===id);if(!a)return;const f=a.fiche||{};
  const rows=[['Nom',f.nom],['Sexe',f.sexe],['Téléphone',f.tel],['Adresse',f.adr],['Département',f.dept],['Baptême',fr(f.bapt)],['Adhésion',fr(f.date)],['Statut avant transfert',a.snap&&a.snap.statutAvant],['Choriste',a.snap&&a.snap.choriste],['J.A',a.snap&&a.snap.ja],['Départementaire',a.snap&&a.snap.dep],['Classe École du Sabbat',(a.ecole&&a.ecole.classes||[]).join(', ')],['Église d’accueil',a.dest],['Date d’archivage',fr(a.date)],['Référence',a.ref]];
  printDoc(`<h2>Fiche archivée — membre transféré</h2><table>${rows.map(r=>`<tr><th style="text-align:left;width:35%">${E(r[0])}</th><td>${E(r[1]||'—')}</td></tr>`).join('')}</table><h4>Opérations financières</h4><table><tr><th>Date<th>Nature<th>Montant</tr>${(a.finances||[]).map(e=>`<tr><td>${fr(e.date)}<td>${E(e.type||e.lieu||'Camp meeting')}<td>${Number(e.montant||0).toLocaleString('fr-FR')} ${E(e.dev||'')}`).join('')||'<tr><td colspan=3>Aucune</tr>'}</table><h4>Traçabilité</h4><ul>${(a.trace||[]).map(t=>`<li>${fr(t.date)} ${E(t.time||'')} — ${E(t.action)} (${E(t.par)})</li>`).join('')}</ul>`);
},'fiche');

/* ---------- 4. Impressions ---------- */
function filtMembres(f){
  let L=ownL(db.membres).filter(m=>m&&String(m.nom||'').trim());
  if(f&&f!=='tous'){L=L.filter(m=>{const s=statLabel(m);return f==='actif'?s==='Actif':f==='transféré'?['Transféré','Transfert demandé'].includes(s):f==='censuré'?s==='Censuré':f==='radié'?s==='Radié':true})}
  return L.sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));
}
window.v15PrintMembres=safe(function(){
  const f=(G('v15fm')||{}).value||'tous',L=filtMembres(f);
  if(!L.length)return alert('Aucun membre à imprimer pour ce filtre.');
  const cnt={};L.forEach(m=>{const s=statLabel(m);cnt[s]=(cnt[s]||0)+1});
  printDoc(`<h2>Liste complète des membres — ${E(eglNow())}</h2><p>Filtre : <b>${E(f)}</b> · Total : <b>${L.length}</b> (${Object.keys(cnt).map(k=>E(k)+' : '+cnt[k]).join(' · ')})</p>
  <table style="width:100%;border-collapse:collapse" border=1 cellpadding=4><tr><th>N°<th>Nom<th>Sexe<th>Statut<th>Département<th>Chantre<th>Membre J.A<th>Téléphone</tr>${L.map((m,i)=>`<tr><td>${i+1}<td>${E(m.nom)}<td>${E(m.sexe||'')}<td>${E(statLabel(m))}<td>${E(m.dept||'—')}<td>${chorOf(m)?'Oui':'Non'}<td>${jaOf(m)?'Oui':'Non'}<td>${E(m.tel||'')}`).join('')}</table>`);
  try{log('Impression : liste des membres ('+L.length+')')}catch(e){}
},'membres');
const secPrint=()=>`<div class="card v15pr"><h3 style="margin:0 0 6px">🖨️ Impression de la liste des membres</h3><p class=mut><small>Statut (actif, transféré, censuré, radié), département, chantre, membre J.A.</small></p><div class=row><select id=v15fm><option value=tous>Tous les membres</option><option value=actif>Actifs</option><option value=transféré>Transférés</option><option value=censuré>Censurés</option><option value=radié>Radiés</option></select><button class=pri onclick="v15PrintMembres()">🖨 Imprimer</button></div></div>`;
const _vs15=V.secretariat;
if(typeof _vs15==='function'){
  V.secretariat=function(){
    let h=_vs15.apply(this,arguments);
    try{
      h=h.replace(/onclick="accueilMembre\('([^']+)'\)">➕ Enregistrer ce membre chez moi/g,'onclick="v15Inscrire(\'$1\')">✅ Inscrire membre transféré');
      h=(isSecr()?arrivalsCard():'')+secPrint()+h+archivesCard();
    }catch(e){console.error(e)}
    return h;
  };
}
/* Finance : rapport des donateurs */
function donors(from,to){
  const R={};
  const add=(n,k,dev,mt,date)=>{if(!n||!(+mt>0))return;if(from&&date&&date<from)return;if(to&&date&&date>to)return;const r=R[n]=R[n]||{d:{},o:{},a:{}};(r[k][dev||'USD']=(r[k][dev||'USD']||0)+Number(mt))};
  ownL(db.entrees).forEach(e=>add(e.pers,e.type==='Dîme'?'d':e.type==='Offrande'?'o':'a',e.dev,e.montant,e.date));
  ownL(db.camp).forEach(e=>add(e.pers,'a',e.dev,e.montant,e.date));
  ownL(db.ecole&&db.ecole.contributions||[]).forEach(e=>add(e.member,'a',e.dev,e.montant,e.date));
  return R;
}
window.v15PrintDonateurs=safe(function(){
  const from=(G('v15df')||{}).value||'',to=(G('v15dt')||{}).value||'',R=donors(from,to),names=Object.keys(R).sort((a,b)=>a.localeCompare(b));
  if(!names.length)return alert('Aucune contribution enregistrée pour cette période.');
  const T={d:{},o:{},a:{}};names.forEach(n=>['d','o','a'].forEach(k=>Object.keys(R[n][k]).forEach(dv=>T[k][dv]=(T[k][dv]||0)+R[n][k][dv])));
  printDoc(`<h2>Rapport des membres donateurs — ${E(eglNow())}</h2><p>Période : <b>${from?fr(from):'début'}</b> au <b>${to?fr(to):fr(today())}</b> · ${names.length} donateur(s)</p>
  <table style="width:100%;border-collapse:collapse" border=1 cellpadding=4><tr><th>N°<th>Membre<th>Dîme<th>Offrandes<th>Autres contributions</tr>${names.map((n,i)=>`<tr><td>${i+1}<td>${E(n)}<td>${money(R[n].d)}<td>${money(R[n].o)}<td>${money(R[n].a)}`).join('')}<tr><th colspan=2>TOTAUX<th>${money(T.d)}<th>${money(T.o)}<th>${money(T.a)}</tr></table><p><small>Autres contributions = « Autre », camp meeting, École du Sabbat.</small></p>`);
  try{log('Impression : rapport des donateurs')}catch(e){}
},'donateurs');
const donCard=()=>`<div class="card v15pr"><h3 style="margin:0 0 6px">🖨️ Rapport des membres qui donnent</h3><p class=mut><small>Dîme, offrandes et autres contributions, par membre.</small></p><div class=row><label>Du <input type=date id=v15df></label><label>au <input type=date id=v15dt value="${today()}"></label><button class=pri onclick="v15PrintDonateurs()">🖨 Imprimer</button></div></div>`;
const _vf15=V.finance;
if(typeof _vf15==='function')V.finance=function(){let h=_vf15.apply(this,arguments);try{if(!G('v15df'))h=donCard()+h}catch(e){}return h};
/* Biens */
window.v15PrintBiens=safe(function(){
  const L=ownL(db.biens).filter(b=>b&&b.nom&&!b.archive);
  if(!L.length)return alert('Aucun bien enregistré.');
  const dt=b=>b.regDate||(b.ts?new Date(b.ts).toISOString().slice(0,10):b.date);
  const sect=(t,l)=>`<h3>${t} (${l.length})</h3><table style="width:100%;border-collapse:collapse" border=1 cellpadding=4><tr><th>N°<th>Bien<th>Diacre<th>Enregistré par<th>Date d’enregistrement</tr>${l.map((b,i)=>`<tr><td>${i+1}<td>${E(b.nom)}<td>${E(b.diacre||'—')}<td>${E(b.regPar||b.par||'—')}<td>${fr(dt(b))}`).join('')||'<tr><td colspan=5>Aucun</tr>'}</table>`;
  const bon=L.filter(b=>Z(b.etat).indexOf('bon')===0),mau=L.filter(b=>Z(b.etat).indexOf('mauvais')===0),aut=L.filter(b=>!bon.includes(b)&&!mau.includes(b));
  printDoc(`<h2>Biens de l’église — ${E(eglNow())}</h2>${sect('✅ Biens en bon état',bon)}${sect('⚠️ Biens en mauvais état',mau)}${aut.length?sect('Autres états',aut):''}`);
  try{log('Impression : liste des biens')}catch(e){}
},'biens');
const biensCard=()=>`<div class="card v15pr"><div class=row><div><h3 style="margin:0">🖨️ Liste des biens</h3><small class=mut>Bon état / mauvais état, avec la personne et la date d’enregistrement.</small></div><button class=pri onclick="v15PrintBiens()">🖨 Imprimer</button></div></div>`;
const _vb15=V.biens;
if(typeof _vb15==='function')V.biens=function(){let h=_vb15.apply(this,arguments);try{if((window._bcTab||'biens')==='biens')h=biensCard()+h}catch(e){}return h};
/* J.A */
const ageOf=dn=>{if(!dn)return null;const b=new Date(dn+'T00:00'),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))a--;return a>=0?a:null};
const JST={4:'Petit Agneau',5:'Castor Curieux',6:'Abeille Diligent',7:'Rayon de Soleil',8:'Bâtisseur',9:'Main Secourable',10:'Ami',11:'Compagnons',12:'Explorateur',13:'Pionnier',14:'Voyageur',15:'Guide'};
const jaSt=a=>a===null?'—':JST[a]||(a>=16&&a<=21?'Ambassadeur':a>=22?'Jeune Adulte':'—');
window.v15PrintJA=safe(function(){
  const my=Z(eglNow()),defs=(db.jaClubDefs||[]).filter(c=>!c.egl||Z(c.egl)===my),mem=(db.jaClubs||[]).filter(x=>!x.egl||Z(x.egl)===my);
  const cls=(db.ecole&&db.ecole.classes||[]).filter(c=>!c.egl||Z(c.egl)===my);
  if(!defs.length&&!mem.length&&!cls.length)return alert('Aucun club ni classe à imprimer.');
  const tb=l=>`<table style="width:100%;border-collapse:collapse" border=1 cellpadding=4><tr><th>N°<th>Nom<th>Sexe<th>Âge<th>Classe / statut</tr>${l.map((x,i)=>{const a=ageOf(x.dn);return `<tr><td>${i+1}<td>${E(x.nom)}<td>${E(x.sexe||'')}<td>${a===null?'—':a+' ans'}<td>${E(jaSt(a))}`}).join('')||'<tr><td colspan=5>Aucun membre</tr>'}</table>`;
  let h=`<h2>Jeunesse Adventiste — clubs, classes et membres — ${E(eglNow())}</h2>`;
  h+=defs.map(c=>{const l=mem.filter(x=>x.clubId===c.id).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));return `<h3>🏕️ Club : ${E(c.nom)} (${l.length} membre(s))</h3><p>Directeur : <b>${E(c.dir||'—')}</b></p>${tb(l)}`}).join('');
  const orph=mem.filter(x=>!defs.some(c=>c.id===x.clubId));if(orph.length)h+=`<h3>Fiches sans club (${orph.length})</h3>${tb(orph)}`;
  if(cls.length)h+='<h2>Classes de l’École du Sabbat</h2>'+cls.map(c=>{const l=(db.membres||[]).filter(m=>(c.memberIds||[]).includes(m.id));return `<h3>🎓 ${E(c.nom)} (${l.length} membre(s))</h3><table style="width:100%;border-collapse:collapse" border=1 cellpadding=4><tr><th>N°<th>Nom<th>Sexe<th>Statut</tr>${l.map((m,i)=>`<tr><td>${i+1}<td>${E(m.nom)}<td>${E(m.sexe||'')}<td>${E(statLabel(m))}`).join('')||'<tr><td colspan=4>Aucun</tr>'}</table>`}).join('');
  printDoc(h);try{log('Impression : clubs et classes J.A')}catch(e){}
},'ja');
const _dr15=window.depRender;
if(typeof _dr15==='function')window.depRender=function(){
  const r=_dr15.apply(this,arguments);
  try{const st=window._dep,m=G('main');if(st&&st.k==='ja'&&m&&!G('v15jaPr')){const c=document.createElement('div');c.id='v15jaPr';c.className='card v15pr';c.innerHTML='<div class=row><div><h3 style="margin:0">🖨️ Clubs, classes et membres</h3><small class=mut>Liste complète à imprimer.</small></div><button class=pri onclick="v15PrintJA()">🖨 Imprimer</button></div>';m.firstElementChild?m.firstElementChild.insertAdjacentElement('afterend',c):m.appendChild(c)}}catch(e){console.warn(e)}
  return r;
};

/* ---------- 5. Formulaires embellis + nouveaux champs ---------- */
try{
  const f=S.membres.f;
  [['choriste','Choriste (chante dans la chorale)',['Oui','Non']],['ja','Membre J.A',['Oui','Non']],['dep','Départementaire',['Oui','Non']]].forEach(x=>{if(!f.some(y=>y[0]===x[0])){const i=f.findIndex(y=>y[0]==='dept');f.splice(i>=0?i+1:f.length,0,x)}});
}catch(e){console.warn('champs membres',e)}
const SEC={membres:{nom:'👤 Identité',tel:'📞 Coordonnées',dept:'⛪ Vie dans l’église',date:'📅 Dates'}};
function beautify(m){
  const c=G('main')&&G('main').querySelector(':scope>.card');if(!c||c.classList.contains('v15form')||!c.querySelector('select,input,textarea'))return;
  c.classList.add('v15form');
  const grid=document.createElement('div');grid.className='v15grid';
  const kids=[...c.children];const first=kids.find(k=>k.tagName==='LABEL');if(!first)return;
  c.insertBefore(grid,first);
  const sec=SEC[m]||{};
  for(let i=0;i<kids.length;i++){
    const k=kids[i];if(k.tagName!=='LABEL')continue;
    const nx=kids[i+1];if(!nx||!/^(INPUT|SELECT|TEXTAREA)$/.test(nx.tagName))continue;
    const idk=(nx.id||'').replace(/^f_/,'');
    if(sec[idk]){const h=document.createElement('div');h.className='v15sec';h.textContent=sec[idk];grid.appendChild(h)}
    const g=document.createElement('div');g.className='fgrp'+(nx.tagName==='TEXTAREA'?' wide':'');g.appendChild(k);g.appendChild(nx);grid.appendChild(g);i++;
  }
  const cb=c.querySelector('#censBox');if(cb)grid.appendChild(Object.assign(cb,{})).style.gridColumn='1/-1';
}
const _frm15=window.frm;
if(typeof _frm15==='function')window.frm=function(m,id){const r=_frm15.apply(this,arguments);try{beautify(m);scrollTo(0,0)}catch(e){console.warn('beautify',e)}return r};
const _ah=window.accueilMembre;
window.accueilMembre=function(id){if(window.v15Inscrire&&isSecr())return window.v15Inscrire(id);return _ah?_ah.apply(this,arguments):undefined};

/* Portail membre : état financier de l'école du sabbat, classe, choriste, départementaire */
function mbInfoCard(m){
  const d=ecoleDonne(m),cl=inClass(m).map(c=>c.nom),ch=chorOf(m),dp=depOf(m),last=d.map(x=>x.date).sort().pop();
  const yn=(v,t,f)=>`<b class="${v?'v15yes':'v15no'}">${v?t:f}</b>`;
  return `<div class="card" style="border-radius:14px;border-left:5px solid #c8962e;margin:0 0 12px;padding:14px;background:#fff"><h3 style="margin:0 0 10px">🙏 Ma vie dans l’église</h3><div class=v15info>
  <div><small>École du Sabbat — état financier</small>${yn(d.length,'✅ Donne','❌ Ne donne pas')}${last?`<br><small>Dernier don : ${fr(last)}</small>`:''}</div>
  <div><small>Classe de l’École du Sabbat</small><b>${cl.length?E(cl.join(', ')):'—'}</b></div>
  <div><small>Choriste</small>${yn(ch,'🎵 Oui','Non')}</div>
  <div><small>Départementaire</small>${yn(dp,'✅ Oui'+(m.dept?' — '+E(m.dept):''),'Non')}</div></div></div>`;
}
const _mh=window.memberHome;
if(typeof _mh==='function')window.memberHome=function(mid){
  const r=_mh.apply(this,arguments);
  try{const m=(db.membres||[]).find(x=>x.id===mid),root=G('root');
    if(m&&root&&!G('v15mi')){const w=document.createElement('div');w.id='v15mi';w.innerHTML=mbInfoCard(m);
      const cards=[...root.querySelectorAll('.card')];const t=cards.find(c=>/Mon statut dans l/.test(c.textContent));
      if(t)t.insertAdjacentElement('afterend',w);else root.firstElementChild&&root.firstElementChild.appendChild(w)}}catch(e){console.warn('portail',e)}
  return r;
};

/* ---------- 6. Stabilité : anti-double-clic étendu, navigation sûre ---------- */
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('button');if(!b)return;
  const t=(b.textContent||'').trim();
  if(!/(Inscrire|Imprimer|Activer|Envoyer|Enregistrer)/i.test(t))return;
  const n=Date.now();if(b._v15&&n-b._v15<900){e.stopImmediatePropagation();e.preventDefault();return}b._v15=n;
},true);
const _go=window.go;
if(typeof _go==='function'&&!_go.__v15){const g=function(){try{return _go.apply(this,arguments)}catch(e){console.error('go',e);try{showToast15('Affichage rechargé')}catch(_){}try{if(G('main'))G('main').innerHTML='<div class=card><h3>⚠️ Cet écran n’a pas pu s’afficher</h3><p class=mut>Vos données sont conservées. Revenez à l’accueil.</p><button class=pri onclick="go(\'accueil\')">🏠 Accueil</button></div>'}catch(_){}}};g.__v15=1;window.go=g}
function showToast15(){}
try{v15Catchup()}catch(e){console.warn(e)}
})();
