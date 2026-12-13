
/* ===== V1.13 : stabilisation de l'affichage, compteurs membres / départements ===== */
(function(){
try{
const nz=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
/* --- compteurs fiables : uniquement ce que l'utilisateur a enregistré --- */
window.memberCount=function(){const seen=new Set();let n=0;(own(db.membres||[])).forEach(m=>{if(!m||!String(m.nom||'').trim())return;if(['Transféré','Radié'].includes(m.statut))return;const k=m.id!=null?'i'+m.id:'n'+nz(m.nom)+'|'+nz(m.egl);if(seen.has(k))return;seen.add(k);n++});return n};
window.deptCount=function(){const seen=new Set();let n=0;(own(db.depts||[])).forEach(d=>{if(!d||!String(d.nom||'').trim())return;if(d.std&&!String(d.resp||'').trim())return;const k=nz(d.nom)+'|'+nz(d.egl);if(seen.has(k))return;seen.add(k);n++});return n};
/* --- purge des départements « standards » ajoutés automatiquement et jamais renseignés --- */
try{if(Array.isArray(db.depts)){const n=db.depts.length;db.depts=db.depts.filter(d=>!(d&&d.std&&!String(d.resp||'').trim()));if(db.depts.length!==n)save()}}catch(e){}
}catch(e){console.error('V1.13 :',e)}
})();
/* ===== V1.14 : stabilité des formulaires et boutons, tableau de bord personnalisé, circuit de transfert Secrétariat → Pasteur → Secrétariat, traçabilité ===== */
(function(){
try{
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $m=()=>document.getElementById('main');
const nowHM=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});

/* ---------- 0. Styles ---------- */
if(!document.getElementById('v114css')){const s=document.createElement('style');s.id='v114css';s.textContent=`
#main button,#main .btn{visibility:visible!important;opacity:1!important}
#main button[disabled]{opacity:.6!important}
.trc{margin-top:8px;border-top:1px dashed var(--bd);padding-top:6px}.trc summary{cursor:pointer;font-weight:600;color:var(--pri)}
.trc ol{margin:6px 0 0;padding-left:18px}.trc li{margin:3px 0;font-size:13px}.trc li small{color:var(--mut)}
.stp{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.stp span{padding:3px 10px;border-radius:99px;background:#eef3f6;font-size:12px;border:1px solid var(--bd)}
.stp span.done{background:#e3f4ea;border-color:#9fd3b2;color:#1e6b3f}.stp span.now{background:#fff4dc;border-color:#e6c36c;font-weight:700}.stp span.ko{background:#ffe3e0;border-color:#e6a39d;color:#a52d25}
.dcfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:2px 12px}
`;document.head.appendChild(s)}

/* ---------- 1. Stabilité : formulaires fixes, boutons fiables ---------- */
let lastUser=0;
['pointerdown','click','keydown','touchend','change'].forEach(ev=>document.addEventListener(ev,()=>{lastUser=Date.now()},true));
const formOpen=()=>{const m=$m();return !!(m&&m.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]),textarea'))};
const userInitiated=()=>!!window.event||(Date.now()-lastUser<6000);
const _go=window.go;
if(typeof _go==='function'){
  window.go=function(m){
    if(m===cur&&formOpen()&&!userInitiated()){console.info('V1.14 : rafraîchissement automatique ignoré, le formulaire reste ouvert.');return}
    try{trfReconcile()}catch(e){console.warn('V1.14 trace',e)}
    return _go.apply(this,arguments);
  };
}
/* Anti double-clic sur les boutons qui enregistrent (évite les doublons) */
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('button'):null;if(!b)return;
  const t=(b.textContent||'').trim();
  if(!/^(💾|✅|📤|✔️?)?\s*(Enregistrer|Envoyer|Valider|Créer|Activer|Publier|Payer|Archiver|Confirmer|Clôturer)/i.test(t))return;
  const n=Date.now();if(b._lk&&n-b._lk<800){e.stopImmediatePropagation();e.preventDefault();return}b._lk=n;
},true);
/* Une erreur ne doit jamais laisser l'écran muet */
let lastErr='',lastErrT=0;
const showErr=msg=>{msg=String(msg||'').slice(0,90);const n=Date.now();if(msg===lastErr&&n-lastErrT<5000)return;lastErr=msg;lastErrT=n;try{let t=document.getElementById('gg_errtoast');if(!t){t=document.createElement('div');t.id='gg_errtoast';t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);max-width:92vw;z-index:100000;background:#7a2e0e;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:14px system-ui,sans-serif;cursor:pointer';t.onclick=()=>{t.style.display='none'};document.body.appendChild(t)}t.textContent='⚠ Une action n’a pas pu aboutir ('+msg+'). Vos données sont conservées, réessayez.';t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>{t.style.display='none'},7000)}catch(e){}};
window.addEventListener('error',ev=>{if(ev&&ev.message&&!/ResizeObserver/i.test(ev.message)){try{console.warn('[GEGISS erreur]',ev.message,(ev.error&&ev.error.stack||'').split('\n').slice(0,6).join(' | '))}catch(e){}showErr(ev.message)}});
window.addEventListener('unhandledrejection',ev=>{const r=ev&&ev.reason;showErr(r&&r.message?r.message:r)});

/* ---------- 2. Traçabilité des documents ---------- */
const LBL={'Créé':'Demande créée par le Secrétariat','Envoyé au Pasteur':'Envoyée au Pasteur pour validation','Validé':'Validée et signée par le Pasteur — retour au Secrétariat pour activation','Amendement':'Amendement demandé par le Pasteur — retour au Secrétariat','Refusé':'Refusée par le Pasteur — retour au Secrétariat','Archivé':'Archivée'};
const roleOf=()=>{try{return roleLabel(me.role)}catch(e){return ''}};
function addTrace(d,st,action,par,note){d.trace=d.trace||[];d.trace.push({st,action:action||LBL[st]||st,par:par||(me&&me.nom)||'—',role:roleOf(),date:today(),time:nowHM(),ts:Date.now(),note:note||''})}
function trfReconcile(){
  if(!me||!Array.isArray(db.docs))return;let ch=false;
  own(db.docs).forEach(d=>{
    d.trace=d.trace||[];
    if(!d.trace.length){
      if(d.st==='Créé'||!(d.h&&d.h.length)){d.trace.push({st:'Créé',action:LBL['Créé'],par:d.sec||'—',role:'Secrétariat',date:d.date||today(),time:'',ts:0,note:''});ch=true}
      else{d.h.forEach(x=>d.trace.push({st:x.s,action:LBL[x.s]||x.s,par:x.par||'—',role:'',date:x.d||'',time:'',ts:0,note:'',legacy:true}));ch=true}
    }
    const last=d.trace[d.trace.length-1];
    if(last&&last.st!==d.st){
      const byPas=['Validé','Amendement','Refusé'].includes(d.st)&&d.pas;
      addTrace(d,d.st,null,byPas?d.pas:me.nom,['Amendement','Refusé'].includes(d.st)?d.note:'');ch=true;
    }
    /* Refus du Pasteur : le membre n'est plus bloqué */
    if(d.trf&&d.st==='Refusé'&&!d.trf.restored){trfRestore(d);ch=true}
  });
  if(ch){try{save()}catch(e){}}
}
function traceHtml(d){
  const L=d.trace||[];if(!L.length)return '';
  return `<details class=trc><summary>🧾 Traçabilité (${L.length} étape${L.length>1?'s':''})</summary><ol>${L.map(x=>`<li><b>${E(x.action)}</b><br><small>${E(x.par||'—')}${x.role?' ('+E(x.role)+')':''} — ${E(x.date||'')} ${E(x.time||'')}${x.note?' · « '+E(x.note)+' »':''}</small></li>`).join('')}</ol></details>`;
}

/* ---------- 3. Circuit de transfert de membre ---------- */
const BLOCK=['Transfert demandé','Transféré','Radié'];
const trfMember=d=>{if(!d)return null;if(d.trf&&d.trf.mid){const m=(db.membres||[]).find(x=>x.id===d.trf.mid);if(m)return m}
  if(!d.mb)return null;return (db.membres||[]).find(x=>Z(x.nom)===Z(d.mb)&&(!d.egl||!x.egl||Z(x.egl)===Z(d.egl)))||null};
const trfIs=d=>!!d&&(!!d.trf||/^(lettre|demande) de transfert$/i.test(d.type||''))&&!!trfMember(d);
const linkedUsers=m=>(db.users||[]).filter(u=>u.role!=='admin'&&(u.memberId===m.id||(Z(u.nom)===Z(m.nom)&&Z(u.eglise)===Z(m.egl))));
function hold(m,reason){linkedUsers(m).forEach(u=>{if(!u.trfHold){u.trfHold=true;u.trfHoldPrev=!!u.blocked}u.blocked=true;u.memberDisabled=true;u.memberStatus=m.statut;u.blockReason=reason})}
function release(m){linkedUsers(m).forEach(u=>{if(u.trfHold){u.blocked=!!u.trfHoldPrev;delete u.trfHold;delete u.trfHoldPrev;u.memberDisabled=false;delete u.memberStatus;delete u.blockReason}})}
function trfRestore(d){const m=trfMember(d);if(!m){d.trf.restored=true;return}
  const old=m.statut;m.statut=(d.trf&&d.trf.prevStatut)||'Membre';m.active=!(d.trf&&d.trf.prevActive===false);release(m);d.trf.restored=true;
  (m.statutHist=m.statutHist||[]).push({de:old,vers:m.statut,par:(me&&me.nom)||'—',motif:'Demande de transfert refusée par le Pasteur ('+d.ref+')',d:today()});
  try{log('Transfert refusé : '+m.nom+' rétabli au statut « '+m.statut+' » ('+d.ref+')')}catch(e){}}

window.trfForm=function(preId){
  if(!isS())return alert('Seul le Secrétariat peut initier une demande de transfert.');
  att=[];
  const ms=own(db.membres).filter(m=>!BLOCK.includes(m.statut)),eg=(typeof allEglises==='function'?allEglises():[]).filter(e=>Z(e)!==Z(curEgl()));
  $m().innerHTML=`<div class=card><h3>🔄 Demande de transfert de membre</h3><p class=mut>Circuit : <b>Secrétariat</b> (demande) → <b>Pasteur</b> (validation) → <b>Secrétariat</b> (activation). Chaque étape est tracée.</p>
  <label>Membre à transférer</label><select id=f_tm><option value="">— Choisir dans la base des membres —</option>${ms.map(m=>`<option value="${E(m.id)}"${m.id===preId?' selected':''}>${E(m.nom)}</option>`).join('')}</select>
  <label>Église d’accueil</label><select id=f_te><option value="">— Choisir —</option>${eg.map(e=>`<option>${E(e)}</option>`).join('')}<option value="__autre">Autre (préciser)…</option></select>
  <div id=teA style="display:none"><label>Nom de l’église d’accueil</label><input id=f_teA></div>
  <label>Motif du transfert</label><textarea id=f_tmo rows=4></textarea>
  <label>Date souhaitée</label><input id=f_td type=date value="${today()}">
  <label>Pièces jointes (facultatif)</label>${attUI()}
  <div class=row><button class=pri onclick="trfSave(false)">💾 Enregistrer</button><button class=ok onclick="trfSave(true)">📤 Enregistrer et envoyer au Pasteur</button><button onclick="go('secretariat')">Annuler</button></div></div>`;
  document.getElementById('f_te').onchange=()=>{document.getElementById('teA').style.display=document.getElementById('f_te').value==='__autre'?'block':'none'};
};
window.trfSave=function(send){
  if(!isS())return alert('Seul le Secrétariat peut initier une demande de transfert.');
  const g=i=>((document.getElementById(i)||{}).value||'').trim();
  const mid=g('f_tm'),dest=g('f_te')==='__autre'?g('f_teA'):g('f_te'),motif=g('f_tmo'),souhait=g('f_td');
  const m=(db.membres||[]).find(x=>x.id===mid);
  if(!m)return alert('Choisissez le membre à transférer.');
  if(!dest)return alert('Indiquez l’église d’accueil.');
  if(!motif)return alert('Le motif du transfert est obligatoire.');
  if(BLOCK.includes(m.statut))return alert('« '+m.nom+' » est déjà « '+m.statut+' » : demande impossible.');
  if(linkedUsers(m).some(u=>me&&u.id===me.id))return alert('Vous ne pouvez pas initier votre propre transfert.');
  if((db.docs||[]).some(d=>d.trf&&d.trf.mid===m.id&&d.st!=='Archivé'))return alert('Une demande de transfert est déjà en cours pour ce membre.');
  const d={id:uid(),ref:nref('DOC',db.docs),egl:curEgl(),type:'Lettre de transfert',sens:'Sortant',objet:'Demande de transfert — '+m.nom,
    contenu:'Membre : '+m.nom+'\nÉglise d’accueil : '+dest+'\nMotif : '+motif+'\nDate souhaitée : '+(souhait||'—'),mb:m.nom,destE:dest,att:[...att],date:today(),st:'Créé',sec:me.nom,
    mode:'Directe / Confidentielle',approvalRequired:true,
    trf:{mid:m.id,mb:m.nom,dest,motif,souhait,prevStatut:m.statut,prevActive:m.active!==false,by:me.nom,at:Date.now()},trace:[]};
  addTrace(d,'Créé',LBL['Créé'],me.nom);
  m.statut='Transfert demandé';m.active=false;hold(m,'Transfert demandé — compte désactivé');
  db.docs.push(d);
  log('Demande de transfert créée : '+m.nom+' → '+dest+' ('+d.ref+')');save();
  if(send){window.dc(d.id,'send')}else go('secretariat');
};
window.trfActivate=async function(d){
  if(!isS())return alert('Seul le Secrétariat peut activer un transfert validé par le Pasteur.');
  if(d.st!=='Validé')return alert('Le transfert doit d’abord être validé par le Pasteur.');
  const m=trfMember(d);if(!m)return alert('Membre introuvable dans la base : activation impossible.');
  const dest=(d.trf&&d.trf.dest)||d.destE||'—';
  if(!(await ensAsk('Activer le transfert de « '+m.nom+' » vers « '+dest+' » ? Son statut passera à « Transféré » et son compte sera désactivé.')))return;
  const old=m.statut;m.statut='Transféré';m.lockStatut=false;m.active=false;m.transferredAt=today();m.transferVers=dest;
  (m.statutHist=m.statutHist||[]).push({de:old,vers:'Transféré',par:me.nom,motif:'Transfert validé par '+(d.pas||'le Pasteur')+' puis activé par le Secrétariat ('+d.ref+')',d:today()});
  hold(m,'Membre transféré');
  try{(function(){const D=String(dest||'').trim();if(!D||D==='—')return;const N0=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
    let known=false;try{known=(typeof knownEglises==='function'?knownEglises():[]).some(e=>N0(e)===N0(D))}catch(e){}
    if(!known)return;
    if((db.membres||[]).some(x=>x&&x.id!==m.id&&N0(x.egl)===N0(D)&&N0(x.nom)===N0(m.nom)&&!['Transféré','Radié'].includes(x.statut)))return;
    const c=Object.assign({},m);['id','egl','statut','active','archived','archiveId','transferredAt','transferVers','lockStatut','statutHist','ts','par','date','u','_su','_eg','dossierTransfert54','memberId'].forEach(k=>delete c[k]);
    const n=Object.assign(c,{id:uid(),egl:D,nom:m.nom,statut:'Membre',active:true,date:today(),transfertDe:m.egl,transfertRef:d.ref,gnumHerite:m.gnum?m.egl:undefined,par:me.nom,ts:Date.now(),
      statutHist:[{de:'Transfert reçu',vers:'Membre',par:me.nom,motif:'Transféré d’office depuis « '+m.egl+' » ('+d.ref+') : activé dans la nouvelle église',d:today()}]});
    (db.membres=db.membres||[]).push(n);d.trf=d.trf||{};d.trf.destMid=n.id;
    log('Transfert d’office : '+m.nom+' désactivé dans « '+m.egl+' » et activé dans « '+D+' »');
  })()}catch(e){try{console.warn('transfert d’office',e)}catch(x){}}
  db.transferts=db.transferts||[];db.transferts.push({id:uid(),memberId:m.id,nom:m.nom,egl:m.egl,date:today(),final:true,par:me.nom,ref:d.ref,dest});
  d.st='Archivé';d.da=today();d.act=d.act||'Validé et signé';d.archive={categorie:'Courrier Sortant / Transferts',date:today(),mode:d.mode||'Directe / Confidentielle',ref:d.ref};
  d.trf=d.trf||{};d.trf.activatedAt=Date.now();d.trf.activatedBy=me.nom;
  addTrace(d,'Archivé','Transfert activé par le Secrétariat : le membre passe à « Transféré »',me.nom);
  log('Transfert activé : '+m.nom+' → '+dest+' ('+d.ref+')');save();go('secretariat');
};
window.trfClose=async function(d){
  if(!isS())return alert('Seul le Secrétariat peut clôturer ce dossier.');
  if(!(await ensAsk('Clôturer et archiver ce dossier refusé ?')))return;
  if(d.trf&&!d.trf.restored)trfRestore(d);
  d.st='Archivé';d.da=today();d.archive={categorie:d.trf?'Transfert refusé':'Document refusé',date:today(),mode:d.mode||'',ref:d.ref};
  addTrace(d,'Archivé','Dossier refusé clôturé et archivé par le Secrétariat',me.nom);
  log('Dossier refusé archivé : '+d.ref);save();go('secretariat');
};
/* Contrôle de l'ordre du circuit + routage activation / clôture */
const _dc=window.dc;
if(typeof _dc==='function'){
  window.dc=function(id,a){
    const d=(db.docs||[]).find(x=>x.id===id);
    if(d){
      if(a==='send'&&!['Créé','Amendement'].includes(d.st))return alert('Ce document n’est plus à l’étape « Secrétariat ».');
      if(['ok','am','rf'].includes(a)&&d.st!=='Envoyé au Pasteur')return alert('Ce document n’est pas en attente de validation du Pasteur.');
      if(a==='arc'&&d.st==='Validé'&&trfIs(d))return window.trfActivate(d);
      if(a==='arc'&&d.st==='Refusé')return window.trfClose(d);
    }
    const r=_dc.apply(this,arguments);
    try{trfReconcile()}catch(e){}
    return r;
  };
}
/* Plus de contournement : le statut « Transfert » ne se change pas à la main */
const _sv=window.sv;
if(typeof _sv==='function'){
  window.sv=function(m,id){
    if(m==='membres'){
      const el=document.getElementById('f_statut');
      if(el){const v=el.value,curS=id?((db.membres.find(x=>x.id===id)||{}).statut||''):'';
        if(['Transfert demandé','Transféré'].includes(v)&&v!==curS){alert('⛔ Un transfert de membre suit un circuit : Secrétariat → Pasteur → Secrétariat. Utilisez « 🔄 Demande de transfert » dans « Correspondance inter-église ».');return}}
    }
    return _sv.apply(this,arguments);
  };
}
const _svD=window.svD;
if(typeof _svD==='function'){
  window.svD=function(){
    const t=document.getElementById('f_type');
    if(t&&t.value==='Lettre de transfert'){alert('Les transferts de membres passent par le circuit « 🔄 Demande de transfert » (Secrétariat → Pasteur → Secrétariat).');return window.trfForm()}
    return _svD.apply(this,arguments);
  };
}
/* Impression : la traçabilité accompagne le document */
const _pr=window.pr;
if(typeof _pr==='function'){
  window.pr=function(id){
    const d=(db.docs||[]).find(x=>x.id===id);if(!d||!(d.trace||[]).length)return _pr.apply(this,arguments);
    const _pd=window.printDoc;window.printDoc=function(h){window.printDoc=_pd;return _pd(h+'<h4>Traçabilité</h4><ul>'+d.trace.map(x=>`<li>${E(x.date)} ${E(x.time||'')} — ${E(x.action)} (${E(x.par)})</li>`).join('')+'</ul>')};
    try{return _pr.apply(this,arguments)}finally{window.printDoc=_pd}
  };
}

/* Suivi du circuit dans le Secrétariat */
const stage=d=>d.st==='Archivé'&&d.trf&&d.trf.activatedAt?4:({'Créé':1,'Amendement':1,'Envoyé au Pasteur':2,'Validé':3,'Refusé':-2}[d.st]||1);
function stepper(d){
  const s=stage(d),L=['① Demande — Secrétariat','② Validation — Pasteur','③ Activation — Secrétariat'];
  return `<div class=stp>${L.map((x,i)=>{const n=i+1;let c='';if(s===-2)c=n===1?'done':n===2?'ko':'';else if(s===4)c='done';else c=n<s?'done':n===s?'now':'';return `<span class="${c}">${x}${c==='done'?' ✔':c==='ko'?' ✖':''}</span>`}).join('')}</div>`;
}
function trfActions(d){
  const B=(a,l,c)=>`<button class="${c||''}" onclick="dc('${d.id}','${a}')">${l}</button>`;let b='';
  if(isS()&&['Créé','Amendement'].includes(d.st))b=B('send','📤 Envoyer au Pasteur','pri');
  else if(isP()&&d.st==='Envoyé au Pasteur')b=B('ok','✍️ Valider et signer','ok')+B('am','Demander un amendement')+B('rf','Refuser','ko');
  else if(isS()&&d.st==='Validé')b=B('arc','✅ Activer le transfert','ok');
  else if(isS()&&d.st==='Refusé')b=B('arc','↩ Clôturer le dossier refusé','pri');
  return b;
}
function trfCard(){
  const L=own(db.docs).filter(d=>d.trf&&(d.st!=='Archivé'||(d.trf.activatedAt&&Date.now()-d.trf.activatedAt<30*864e5)||d.trf.restored)).slice().reverse();
  const open=L.filter(d=>d.st!=='Archivé');
  return `<div class=card id=trfCard><div class=row><h3>🔄 Circuit de transfert de membre</h3>${isS()?'<button class=pri onclick="trfForm()">+ Demande de transfert</button>':''}</div>
  <p class=mut><small>Secrétariat → Pasteur (validation) → Secrétariat (activation). ${open.length?open.length+' dossier(s) en cours.':'Aucun dossier en cours.'}</small></p>
  ${L.length?L.slice(0,15).map(d=>`<div class=cw-section style="margin:8px 0"><div class=row><b>${E((d.trf&&d.trf.mb)||d.mb)} → ${E((d.trf&&d.trf.dest)||d.destE||'—')}</b><span class=tag>${E(d.st==='Archivé'&&d.trf&&d.trf.activatedAt?'Transfert activé':d.st)}</span></div><small class=mut>${E(d.ref)} · ${E(d.date||'')}</small>${stepper(d)}${d.st==='Validé'?'<p class=warn>Validée par le Pasteur : le Secrétariat doit maintenant activer le transfert.</p>':''}${d.note&&['Amendement','Refusé'].includes(d.st)?`<p class=warn>Observation du Pasteur : ${E(d.note)}</p>`:''}<div class=cw-actions>${trfActions(d)}</div>${traceHtml(d)}</div>`).join(''):''}</div>`;
}
const _vSec=V.secretariat;
if(typeof _vSec==='function'){V.secretariat=function(){try{trfReconcile()}catch(e){}return _vSec.apply(this,arguments)+trfCard()}}
/* Décoration des cartes de documents : traçabilité + bouton d'activation */
function decorate(root){
  if(!root||!me)return;const map={};own(db.docs).forEach(d=>{if(d.ref)map[d.ref]=d});
  root.querySelectorAll('.card').forEach(c=>{
    if(c.id==='trfCard'||c.closest('#trfCard')||c.querySelector(':scope > .trc'))return;
    const b=c.querySelector(':scope > .row > b, :scope > b');if(!b)return;
    const ref=(b.textContent||'').split(' :')[0].trim(),d=map[ref];if(!d)return;
    c.querySelectorAll('button[onclick]').forEach(bt=>{
      const oc=bt.getAttribute('onclick')||'';
      if(oc.indexOf("dc('"+d.id+"','arc')")<0)return;
      if(d.st==='Validé'&&trfIs(d)){bt.textContent='✅ Activer le transfert';bt.className='ok'}
      else if(d.st==='Refusé'){bt.textContent='↩ Clôturer le dossier refusé'}
    });
    const t=traceHtml(d);if(t)c.insertAdjacentHTML('beforeend',t);
  });
}
const _ps=P.secretariat;P.secretariat=function(){const r=typeof _ps==='function'?_ps.apply(this,arguments):undefined;try{decorate($m())}catch(e){console.warn(e)}return r};
const _ar=window.ar;
if(typeof _ar==='function'){window.ar=function(k){const r=_ar.apply(this,arguments);try{if(k==='D')decorate(document.getElementById('al2'))}catch(e){}return r}}

/* ---------- 4. Tableau de bord : uniquement ce que l'utilisateur choisit et a saisi ---------- */
const DW=[
 ['k_membres','Effectif des membres'],['k_depts','Départements'],['k_acts','Activités à venir (compteur)'],['k_treso','Trésorerie par devise'],
 ['todo','Dossiers à traiter (circuits de validation)'],['alerts','Alertes de censure'],['sign','Documents à signer (Pasteur)'],['events','Prochaines activités'],
 ['charts','Graphiques financiers'],['donut','Répartition des membres'],['feed','Activité récente'],['admin','Outils d’administration'],['plan','Abonnement / période d’essai']
];
const DWDEF=['k_membres','k_depts','k_acts','k_treso','todo','alerts','sign','events'];
const dwOn=id=>{const p=me&&me.dashPrefs;return p&&Object.prototype.hasOwnProperty.call(p,id)?!!p[id]:DWDEF.includes(id)};
window.dashSet=function(id,v){me.dashPrefs=me.dashPrefs||{};me.dashPrefs[id]=!!v;try{save()}catch(e){}window.__dashCfg=true;go('accueil')};
window.dashReset=function(){delete me.dashPrefs;try{save()}catch(e){}window.__dashCfg=true;go('accueil')};
window.dashCfgToggle=function(){const x=document.getElementById('dashCfg');if(x)x.style.display=x.style.display==='none'?'block':'none'};
const DEFMSG='Bienvenue dans l’application de gestion de l’Église locale';
window.dash=function(){
  const n=new Date(),hr=n.getHours(),gr=hr<12?'Bonjour':hr<18?'Bon après-midi':'Bonsoir';
  const up=own(db.acts).filter(a=>a.date>=today()&&(me.role!=='departement'||a.dept===me.dept)).sort((a,b)=>a.date<b.date?-1:1);
  const KP=(l,v,f,g,c)=>`<div class="card kpi ${c||''}" onclick="go('${g}')"><small>${l}</small><div class=big data-n="${v}"${f?' data-f=1':''}>0</div></div>`;
  const k=[],blocks=[];
  if(dwOn('k_membres')&&can('membres')){const c=window.memberCount?memberCount():own(db.membres).length;if(c>0)k.push(KP('Membres',c,0,'membres'))}
  if(dwOn('k_depts')&&can('depts')){const c=window.deptCount?deptCount():own(db.depts).length;if(c>0)k.push(KP('Départements',c,0,'depts'))}
  if(dwOn('k_acts')&&can('acts')&&up.length)k.push(KP('Activités à venir',up.length,0,'acts'));
  if(dwOn('k_treso')&&can('finance')){k.push(`<div id=v39tr style="grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">${['USD','CDF','EUR'].map(d=>{const b=bal(d);return KP('Solde '+d,b,1,'finance',b<0?'neg':'pos')}).join('')}</div>`)}
  /* dossiers à traiter : uniquement des éléments réellement saisis dans les circuits */
  const w=[],D=own(db.docs),S=own(db.sorties);
  if(dwOn('todo')){
    if(isP()){const t=D.filter(d=>d.st==='Envoyé au Pasteur'),tr=t.filter(d=>d.trf).length,o=t.length-tr,b=S.filter(x=>x.st==='Envoyée au Pasteur').length;
      if(tr)w.push(['secretariat',tr+' demande(s) de transfert de membre à valider']);if(o)w.push(['secretariat',o+' document(s) du secrétariat à valider']);if(b)w.push(['sorties',b+' sortie(s) en attente de votre aval'])}
    if(me.role==='tresorier'||(me.role==='admin'||GL(['sorties'],'view'))){const c=S.filter(x=>x.st==='Validée').length;if(c&&isT())w.push(['sorties',c+' sortie(s) validée(s) à payer'])}
    if(isS()){const a=D.filter(d=>d.trf&&d.st==='Validé').length,r=D.filter(d=>d.trf&&d.st==='Refusé').length,am=D.filter(d=>d.st==='Amendement').length,re=D.filter(d=>d.st==='Créé'&&d.dep).length,br=D.filter(d=>d.trf&&d.st==='Créé').length;
      if(a)w.push(['secretariat',a+' transfert(s) validé(s) par le Pasteur à activer']);if(r)w.push(['secretariat',r+' transfert(s) refusé(s) à clôturer']);if(br)w.push(['secretariat',br+' demande(s) de transfert à envoyer au Pasteur']);
      if(am)w.push(['secretariat',am+' document(s) à corriger']);if(re)w.push(['secretariat',re+' document(s) reçu(s) à traiter'])}
  }
  try{if(isS()||isP()||me.role==='admin'||me.sup){const sx=window.pxSancExist?pxSancExist():[];if(sx.length)w.push(['membres','⛔ '+sx.slice(0,2).map(x=>x.nom+' ('+(x.statut==='Radié'?'radié':'censuré')+') : '+x.charge).join(' ; ')+(sx.length>2?' et '+(sx.length-2)+' autre(s)':'')+' — membre sous sanction exerçant une charge : à régulariser'])}}catch(e){}
  try{if(isS()||isP()){const vl=window.visAlerte3?visAlerte3():[];if(vl.length)w.push(['visiteurs',vl.map(x=>x.nom).slice(0,3).join(', ')+(vl.length>3?' et '+(vl.length-3)+' autre(s)':'')+' : 3 cultes ou plus — proposez-leur de devenir membre'])}}catch(e){}
  if(w.length)blocks.push(`<div class=card><h4>À traiter</h4>${w.map(x=>`<a class=todo onclick="go('${x[0]}')">🔔 ${x[1]}</a>`).join('')}</div>`);
  if(dwOn('alerts')&&can('membres')){const a=censAlert();if(a)blocks.push(a)}
  if(dwOn('sign')&&isP()){const s=sign();if(s)blocks.push(s)}
  const g2=[];
  if(dwOn('admin')&&me.role==='admin')g2.push(adminBox());
  if(dwOn('plan')&&me.plan==='free')g2.push(planBox());
  if(dwOn('charts')&&can('finance')){const M=mv();DEV.forEach(d=>{if(M.some(x=>x.dev===d))g2.push(chart(d))})}
  if(dwOn('donut')&&can('membres')&&own(db.membres).length)g2.push(donut());
  if(dwOn('events')&&up.length)g2.push(`<div class=card><h4>Prochaines activités</h4>${up.slice(0,5).map(a=>`<div class=ev><b>${a.date.slice(8)}/${a.date.slice(5,7)}</b><div>${E(a.nom)}<br><small class=mut>${E(a.lieu)}${a.dept?', '+E(a.dept):''}</small></div></div>`).join('')}</div>`);
  if(dwOn('feed')){const lg=(can('histo')?db.logs:db.logs.filter(l=>l.u===me.nom)).slice(0,6);if(lg.length)g2.push(`<div class=card><h4><span class=pulse></span>Activité récente</h4>${lg.map(l=>`<div class=ev><small class=mut>${E(l.t.slice(0,5))} ${E(l.t.slice(-8,-3))}</small><div>${E(l.u)} : ${E(l.a)}</div></div>`).join('')}</div>`)}
  const empty=!k.length&&!blocks.length&&!g2.length;
  const cfg=`<div id=dashCfg class=card style="display:${window.__dashCfg?'block':'none'}"><h4>⚙️ Ce que je veux voir sur mon tableau de bord</h4><p class=mut><small>Cochez ce que vous souhaitez afficher. Un élément n’apparaît que s’il contient des données que vous avez saisies.</small></p><div class=dcfg>${DW.map(x=>`<label class=ck><input type=checkbox ${dwOn(x[0])?'checked':''} onchange="dashSet('${x[0]}',this.checked)"> ${E(x[1])}</label>`).join('')}</div><div class=row><button onclick="dashReset()">Valeurs par défaut</button><button onclick="dashCfgToggle()">Fermer</button></div></div>`;
  const html=`<div class=hero><div><small>${n.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</small><h2>${gr}, ${E(me.nom)}</h2><small>${curEgl()?E(curEgl()):''}</small></div><div><div class=clk id=clk></div><small>${E(roleLabel(me.role))}</small></div></div>
  <div class=row style="margin:0 0 10px"><span class=mut><small>Tableau de bord personnalisé</small></span><button onclick="dashCfgToggle()">⚙️ Personnaliser</button></div>${cfg}
  ${k.length?`<div class=grid>${k.join('')}</div>`:''}${blocks.join('')}${g2.length?`<div class=g2>${g2.join('')}</div>`:''}
  ${empty?'<div class=card><h4>Tableau de bord vide</h4><p class=mut>Rien à afficher pour le moment : ce tableau se remplit uniquement avec ce que vous enregistrez dans l’application (membres, départements, activités, finances…). Utilisez « ⚙️ Personnaliser » pour choisir les éléments à afficher.</p></div>':''}`;
  window.__dashCfg=false;return html;
};
trfReconcile();
}catch(e){console.error('V1.14 :',e)}
})();

