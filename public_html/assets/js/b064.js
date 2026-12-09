
/* GEGISS V1.41 — Espace Fédération consolidé (toutes les fédérations enregistrées, un seul espace) ;
   nouveau rôle « Ancien Superviseur » (consultation + validation des demandes de besoin d'un ou plusieurs
   départements, sans droit sur les finances) ; workflow complet « Demande de besoin » :
   Départementaire → Ancien Superviseur → Trésorerie → Pasteur (circuit de validation des sorties inchangé),
   avec historique, badges de statut, notifications et préremplissage automatique du formulaire de sortie. */
(function(){'use strict';
if(window.__v41)return;window.__v41=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v41 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const isSup=()=>{try{return !!(typeof me!=='undefined'&&me&&me.sup)}catch(e){return false}};
const mine=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const NID=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const frd=d=>{try{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')}catch(e){return d||'—'}};
const now=()=>new Date().toLocaleString('fr-FR');
const fmt2=v=>Number(Math.round((+v||0)*100)/100).toLocaleString('fr-FR');
function regMod(k,label,icon,grp,access){
  try{if(!MODS.some(m=>m[0]===k)){MODS.push([k,label]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);const g=GR.find(x=>x[0]===grp)||GR[1];if(g&&!g[1].includes(k))g[1].push(k);IC[k]=icon}}catch(e){safe(()=>console.warn('v41 reg '+k,e))}
  const c=window.can;if(typeof c==='function'&&!c['__v41'+k]){const w=function(m){if(m===k){try{return !!(typeof me!=='undefined'&&me&&access())}catch(e){return false}}return c.apply(this,arguments)};w['__v41'+k]=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}}
const role=()=>{try{return String((typeof me!=='undefined'&&me&&me.role)||'')}catch(e){return ''}};

/* ================= 1. RÔLE « Ancien Superviseur » ================= */
function seedRole(){
  if(typeof db==='undefined'||!db)return;
  db.roles=Array.isArray(db.roles)?db.roles:[];
  if(!db.roles.some(r=>r&&r.key==='ancien_sup')){
    db.roles.push({key:'ancien_sup',label:'Ancien Superviseur',perms:['accueil','depts','acts','besoins','rapport','contact']});
  }
}
setTimeout(()=>safe(seedRole,'seedRole0'),50);
setInterval(()=>safe(seedRole,'seedRoleTick'),4000);
/* le champ « Département » du formulaire Utilisateur sert aussi, pour ce rôle, à lister (séparés par des virgules)
   le ou les départements supervisés */
function supDepts(u){u=u||(typeof me!=='undefined'?me:null);if(!u)return[];return String(u.dept||'').split(',').map(s=>s.trim()).filter(Boolean)}
window.v41SupDepts=supDepts;
safe(()=>{const f=window.frmU;if(typeof f==='function'&&!f.__v41){const w=function(){const r=f.apply(this,arguments);
  safe(()=>{const l=G('f_dept');if(l&&l.previousElementSibling&&/Département/.test(l.previousElementSibling.textContent||'')){
    const sel=G('f_role');if(sel&&sel.value==='ancien_sup')l.previousElementSibling.textContent='Département(s) supervisé(s) — séparés par une virgule (obligatoire pour l’Ancien Superviseur)'}},'frmU lbl');
  return r};w.__v41=1;window.frmU=w}},'wrap frmU');

/* ================= 2. MODULE « Demandes de besoin » ================= */
regMod('besoins','Demandes de besoin','🧾',"Finance",()=>(['admin','pasteur','tresorier','departement','ancien_sup'].includes(role())||GL(['besoins'],'view')));
const PRIOS=['Normale','Urgente','Très urgente'];
const BADGE={
 Ancien:'<span class=tag style="background:#b8860b;color:#fff">🟡 En attente de l’Ancien Superviseur</span>',
 Precisions:'<span class=tag style="background:#b8860b;color:#fff">🟠 Précisions demandées</span>',
 Tresorerie:'<span class=tag style="background:#2a6fb0;color:#fff">🔵 En attente de la Trésorerie</span>',
 Pasteur:'<span class=tag style="background:#7a3fb0;color:#fff">🟣 Transformée en dépense — en attente du Pasteur</span>',
 Rejete:'<span class=tag style="background:#b3372f;color:#fff">🔴 Rejetée</span>'};
function badgeOf(b){
  if(b.statut==='Rejete')return BADGE.Rejete;
  if(b.sortieId){const o=(db.sorties||[]).find(x=>x.id===b.sortieId);
    if(o){if(o.st==='Validée')return '<span class=tag style="background:#2e7d32;color:#fff">🟢 Dépense validée par le Pasteur</span>';
      if(o.st==='Archivée')return '<span class=tag style="background:#2e7d32;color:#fff">🟢 Dépense payée</span>';
      if(o.st==='Refusée')return '<span class=tag style="background:#b3372f;color:#fff">🔴 Dépense refusée par le Pasteur</span>';
      return BADGE.Pasteur}
    return BADGE.Pasteur}
  return BADGE[b.statut]||BADGE.Ancien}
function listBesoins(){return AR('besoins').filter(x=>isSup()||mine(x))}
function deptOf(name){return (db.depts||[]).find(d=>mine(d)&&nz(d.nom)===nz(name))}
function isDeptResp(d,u){u=u||me;if(!d||!u)return false;return !!((d.respId&&nz(d.respId)===nz(u.id))||(d.resp&&nz(d.resp)===nz(u.nom)))}
function myDepts(){ /* départements dont l'utilisateur connecté est responsable (bouton « Envoyer une demande ») */
  if((me.role==='admin'||GL(['depts'],'view')))return (db.depts||[]).filter(mine);
  return (db.depts||[]).filter(d=>mine(d)&&isDeptResp(d));
}
function ancienSupsFor(deptName){
  return (db.users||[]).filter(u=>!u.blocked&&u.role==='ancien_sup'&&nz(u.eglise||eg())===nz(eg())&&supDepts(u).some(d=>nz(d)===nz(deptName)));
}
function tresoriers(){return (db.users||[]).filter(u=>!u.blocked&&u.role==='tresorier'&&nz(u.eglise||eg())===nz(eg()))}
function pasteurs(){return (db.users||[]).filter(u=>!u.blocked&&(u.role==='pasteur'||u.canValidate)&&nz(u.eglise||eg())===nz(eg()))}
function notifyUsers(L,msg){safe(()=>{db.chat=db.chat||[];const ts=Date.now();L.forEach((u,i)=>{if(!me||u.id===me.id)return;db.chat.push({id:(typeof uid==='function'?uid():NID('ch')),ts:ts+i,date:T0(),r:0,egl:eg(),from:'u:'+me.id,to:'u:'+u.id,by:me.nom,txt:msg})});
  if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}
function hist(b,s,note){b.hist=b.hist||[];b.hist.push({s,par:(typeof me!=='undefined'&&me&&me.nom)||'',d:now(),note:note||''})}
function histHTML(b){return (b.hist||[]).map(h=>`<div class=ev><small class=mut>${E(h.d)} · ${E(h.par)}</small><br><b>${E(h.s)}</b>${h.note?' — '+E(h.note):''}</div>`).join('')||'<p class=mut>Aucun historique.</p>'}

/* ---------- 2.1 Formulaire de demande (Départementaire) ---------- */
window.besoinForm=function(){
  const DL=myDepts();
  if(!DL.length)return alert('Vous n’êtes responsable d’aucun département dans cette église : seul le responsable d’un département peut envoyer une demande de besoin.');
  const brubs=(typeof window.gcvCalc==='function'||1)?[]:[]; // rubrique libre (le module Budget propose déjà ses propres rubriques via le formulaire de sortie)
  G('main').innerHTML=`<div class=card><h3>🧾 Envoyer une demande de besoin</h3>
  <label>Nom du Directeur</label><input id=bs_dir value="${E(me.nom||'')}">
  <label>Département</label><select id=bs_dept>${DL.map(d=>`<option value="${E(d.nom)}">${E(d.nom)}</option>`).join('')}</select>
  <label>Motif</label><input id=bs_motif maxlength=150 placeholder="Ex. Achat de matériel de sonorisation">
  <label>Description détaillée</label><textarea id=bs_desc rows=4 maxlength=1500></textarea>
  <div class=v30r><div><label>Montant demandé</label><input id=bs_mt type=number min=0 step=0.01></div><div><label>Devise</label><select id=bs_dev>${(window.DEV||['USD','CDF','EUR']).map(d=>`<option>${d}</option>`).join('')}</select></div></div>
  <label>Rubrique budgétaire</label><input id=bs_rub maxlength=120 placeholder="Ex. Musique — Sonorisation">
  <label>Source de financement souhaitée</label><select id=bs_src><option>Caisse</option><option>Banque</option><option>Autre</option></select>
  <div class=v30r><div><label>Date de la demande</label><input id=bs_date type=date value="${T0()}"></div><div><label>Niveau de priorité</label><select id=bs_prio>${PRIOS.map(p=>`<option>${p}</option>`).join('')}</select></div></div>
  <label>Pièce jointe (facultatif, image ou PDF, 1,5 Mo max)</label><input id=bs_piece type=file accept="image/*,.pdf">
  <label>Observations</label><textarea id=bs_obs rows=2 maxlength=600></textarea>
  <p id=bs_err class=err></p>
  <div class=row style="margin-top:8px"><button class=pri type=button onclick="besoinSend()">📨 Envoyer à l’Ancien Superviseur</button><button type=button onclick="go('besoins')">Annuler</button></div></div>`};
window.besoinSend=function(){
  const dept=(G('bs_dept')||{}).value,motif=((G('bs_motif')||{}).value||'').trim(),mt=+((G('bs_mt')||{}).value||0);
  if(!dept)return;
  if(motif.length<3){G('bs_err').textContent='Indiquez le motif de la demande.';return}
  if(!(mt>0)){G('bs_err').textContent='Indiquez un montant valide.';return}
  const sups=ancienSupsFor(dept);
  const finish=piece=>{
    const b={id:NID('bs'),ref:'BD-'+new Date().getFullYear()+'-'+String((AR('besoins').filter(x=>mine(x)).length)+1).padStart(3,'0'),
      egl:eg(),dept,directeur:((G('bs_dir')||{}).value||me.nom||'').trim(),par:me.id,parNom:me.nom,
      motif,description:((G('bs_desc')||{}).value||'').trim(),montant:mt,dev:(G('bs_dev')||{}).value||'USD',
      rubrique:((G('bs_rub')||{}).value||'').trim(),source:(G('bs_src')||{}).value||'Caisse',
      date:(G('bs_date')||{}).value||T0(),priorite:(G('bs_prio')||{}).value||'Normale',
      piece:piece||null,observations:((G('bs_obs')||{}).value||'').trim(),
      statut:'Ancien',ts:Date.now(),hist:[]};
    hist(b,'Demande créée',motif);
    AR('besoins').push(b);
    if(sups.length)notifyUsers(sups,'🧾 Nouvelle demande de besoin « '+b.ref+' » — '+b.dept+' : '+b.motif+' ('+fmt2(b.montant)+' '+b.dev+'). Merci de la traiter dans « Demandes de besoin ».');
    try{log('Demande de besoin créée : '+b.ref+' ('+b.dept+')')}catch(e){}
    save();alert(sups.length?'✅ Demande envoyée à l’Ancien Superviseur du département.':'⚠️ Demande enregistrée, mais aucun Ancien Superviseur n’est encore assigné à ce département : contactez l’administrateur.');
    go('besoins')};
  const f=G('bs_piece'),file=f&&f.files&&f.files[0];
  if(file){if(file.size>1572864){G('bs_err').textContent='Pièce jointe trop volumineuse (1,5 Mo maximum).';return}
    const fr=new FileReader();fr.onload=()=>finish({name:file.name,type:file.type,data:fr.result});fr.readAsDataURL(file)}
  else finish(null)};

/* ---------- 2.2 Décision de l'Ancien Superviseur ---------- */
window.besoinAncienDecide=function(id,action){
  const b=AR('besoins').find(x=>x.id===id);if(!b||!(isSup()||mine(b)))return;
  if(me.role!=='ancien_sup'&&(me.role!=='admin'&&!GL(['besoins'],'edit')))return alert('Réservé à l’Ancien Superviseur du département.');
  if(b.statut!=='Ancien'&&b.statut!=='Precisions')return;
  if(action==='precisions'){const c=(prompt('Quelles précisions demandez-vous au Directeur ?','')||'').trim();if(!c)return;
    b.statut='Precisions';hist(b,'Précisions demandées',c);
    notifyUsers((db.users||[]).filter(u=>u.id===b.par),'🟠 Précisions demandées sur votre demande « '+b.ref+' » par '+me.nom+' : '+c);
    save();go('besoins');return}
  const c=(prompt(action==='approuver'?'Commentaire (facultatif)':'Motif du rejet','')||'').trim();
  if(action==='rejeter'&&!c)return alert('Indiquez le motif du rejet.');
  if(action==='approuver'){b.statut='Tresorerie';b.ancienAvis={par:me.nom,date:T0(),avis:'Approuvé',commentaire:c};
    hist(b,'Approuvée par l’Ancien Superviseur',c);
    notifyUsers(tresoriers(),'🔵 Demande de besoin « '+b.ref+' » approuvée par '+me.nom+' — '+b.dept+' : '+b.motif+' ('+fmt2(b.montant)+' '+b.dev+'). Disponible dans Finance → Demandes à réceptionner.');
    notifyUsers((db.users||[]).filter(u=>u.id===b.par),'🟢 Votre demande « '+b.ref+' » a été approuvée par l’Ancien Superviseur et transmise à la Trésorerie.')}
  else{b.statut='Rejete';b.ancienAvis={par:me.nom,date:T0(),avis:'Rejeté',commentaire:c};
    hist(b,'Rejetée par l’Ancien Superviseur',c);
    notifyUsers((db.users||[]).filter(u=>u.id===b.par),'🔴 Votre demande « '+b.ref+' » a été rejetée par l’Ancien Superviseur : '+c)}
  try{log('Demande de besoin '+b.ref+' : '+b.statut)}catch(e){}
  save();go('besoins')};
window.besoinComment=function(id){
  const b=AR('besoins').find(x=>x.id===id);if(!b||!(isSup()||mine(b)))return;
  const c=(prompt('Ajouter un commentaire à la demande « '+b.ref+' »','')||'').trim();if(!c)return;
  hist(b,'Commentaire de '+me.nom,c);save();go('besoins')};
window.besoinRenvoi=function(id){ /* le Directeur complète suite à une demande de précisions */
  const b=AR('besoins').find(x=>x.id===id);if(!b||!(isSup()||mine(b))||b.par!==me.id||b.statut!=='Precisions')return;
  const c=(prompt('Précisions apportées :','')||'').trim();if(!c)return;
  b.statut='Ancien';hist(b,'Précisions apportées par le Directeur',c);
  notifyUsers(ancienSupsFor(b.dept),'📨 Précisions apportées sur « '+b.ref+' » par '+me.nom+'.');
  save();go('besoins')};

/* ---------- 2.3 Trésorerie : réception et transformation en dépense ---------- */
window.besoinTransform=function(id){
  const b=AR('besoins').find(x=>x.id===id);if(!b||!(isSup()||mine(b))||b.statut!=='Tresorerie')return;
  if(!(me.role==='tresorier'||(me.role==='admin'||GL(['besoins'],'edit'))))return alert('Réservé à la Trésorerie.');
  window.__v41besoin=id;go('sorties');setTimeout(()=>safe(()=>{if(typeof frmS==='function')frmS({benef:b.directeur,motif:b.dept+' — '+b.motif+(b.description?' : '+b.description:''),montant:b.montant,dev:b.dev,date:T0()})},'frmS besoin'),200)};
const _ofs2=window.frmS;
if(typeof _ofs2==='function'&&!_ofs2.__v41)window.frmS=function(pre){const r=_ofs2.apply(this,arguments);
  safe(()=>{const id=window.__v41besoin;if(!id)return;const b=(db.besoins||[]).find(x=>x.id===id);if(!b)return;
    const sel=G('f_brub'),box=G('v37rub'),L=box&&box._L;if(sel&&L){const i=L.findIndex(x=>nz(x.dept)===nz(b.dept)&&nz(x.rub)===nz(b.rubrique));if(i>=0)sel.value=i}
    if(b.piece){try{if(typeof att!=='undefined'&&Array.isArray(att)){att.push({n:b.piece.name||'pièce.jpg',d:b.piece.data});if(typeof rAtt==='function')rAtt()}}catch(e){}}
    const m=G('main');if(m&&!G('v41besoinTag')){const h=m.querySelector('h3');if(h)h.insertAdjacentHTML('afterend',`<p id=v41besoinTag class=mut>🧾 Depuis la demande de besoin <b>${E(b.ref)}</b> (${E(b.dept)}, priorité ${E(b.priorite)})${b.piece?' · pièce jointe du département reprise automatiquement':' · pensez à joindre une pièce justificative'}</p>`)}},'frmS tag');
  return r};
if(typeof window.frmS==='function')window.frmS.__v41=1;
const _osv2=window.svS;
if(typeof _osv2==='function'&&!_osv2.__v41)window.svS=function(){const id=window.__v41besoin,n0=(db.sorties||[]).length;const r=_osv2.apply(this,arguments);
  safe(()=>{if(!id||(db.sorties||[]).length<=n0)return;const b=(db.besoins||[]).find(x=>x.id===id);const o=db.sorties[db.sorties.length-1];if(!b||!o)return;
    b.sortieId=o.id;o.besoinId=b.id;o.ref=o.ref||'';hist(b,'Transformée en dépense par la Trésorerie','Sortie '+(o.ref||o.id));
    notifyUsers(pasteurs(),'🟣 Dépense « '+E(o.motif||'')+' » issue de la demande '+b.ref+' créée par la Trésorerie, en attente de votre validation.');
    window.__v41besoin=null;save()},'svS link');
  return r};
if(typeof window.svS==='function')window.svS.__v41=1;

/* ---------- 2.4 Carte et module ---------- */
function besoinCard(b){
  const d=deptOf(b.dept);const canAncien=(me.role==='ancien_sup'||(me.role==='admin'||GL(['besoins'],'edit')))&&supDepts(me).some(x=>nz(x)===nz(b.dept))||((me.role==='admin'||GL(['besoins'],'edit')));
  const canDecide=(b.statut==='Ancien'||b.statut==='Precisions')&&((me.role==='admin'||GL(['besoins'],'edit'))||(me.role==='ancien_sup'&&supDepts(me).some(x=>nz(x)===nz(b.dept))));
  const canTransform=b.statut==='Tresorerie'&&(me.role==='tresorier'||(me.role==='admin'||GL(['besoins'],'edit')));
  const canRenvoi=b.statut==='Precisions'&&b.par===me.id;
  return `<div class=card><div class=row><b>${E(b.ref)} — ${E(b.dept)}</b>${badgeOf(b)}</div>
  <p><small class=mut>Directeur : ${E(b.directeur)} · ${E(frd(b.date))} · Priorité : ${E(b.priorite)}</small></p>
  <p><b>${E(b.motif)}</b>${b.description?'<br>'+E(b.description):''}</p>
  <p>${fmt2(b.montant)} ${E(b.dev)} · Rubrique : ${E(b.rubrique||'—')} · Source souhaitée : ${E(b.source)}</p>
  ${b.observations?`<p class=mut><small>Observations : ${E(b.observations)}</small></p>`:''}
  ${b.piece?`<p><small>📎 Pièce jointe : <a href="${(typeof SU==='function'?SU(b.piece.data):'')}" target=_blank rel=noopener>${E(b.piece.name)}</a></small></p>`:''}
  <details><summary>Historique</summary>${histHTML(b)}</details>
  <div class=row style="margin-top:6px;flex-wrap:wrap;gap:6px">
  ${canDecide?`<button class=pri type=button onclick="besoinAncienDecide('${E(b.id)}','approuver')">✅ Approuver</button><button class=ko type=button onclick="besoinAncienDecide('${E(b.id)}','rejeter')">⛔ Rejeter</button><button type=button onclick="besoinAncienDecide('${E(b.id)}','precisions')">❓ Demander des précisions</button>`:''}
  ${canTransform?`<button class=pri type=button onclick="besoinTransform('${E(b.id)}')">💸 Transformer en dépense</button>`:''}
  ${canRenvoi?`<button class=pri type=button onclick="besoinRenvoi('${E(b.id)}')">📨 Apporter les précisions et renvoyer</button>`:''}
  ${(isSup()||mine(b))&&!canDecide?`<button type=button onclick="besoinComment('${E(b.id)}')">💬 Commenter</button>`:''}
  </div></div>`}
V.besoins=function(){
  const L=listBesoins().slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
  const mD=myDepts();
  const pendForMe=me.role==='ancien_sup'?L.filter(b=>(b.statut==='Ancien'||b.statut==='Precisions')&&supDepts(me).some(x=>nz(x)===nz(b.dept))):
    me.role==='tresorier'?L.filter(b=>b.statut==='Tresorerie'):[];
  return `<div class=card><div class=row><h3>🧾 Demandes de besoin</h3>${mD.length?'<button class=pri type=button onclick="besoinForm()">📨 Envoyer une demande de besoin</button>':''}</div>
  <p class=mut>Circuit : Départementaire → Ancien Superviseur → Trésorerie → Pasteur (circuit de validation des sorties inchangé).</p></div>
  ${pendForMe.length?`<div class=card><h4 style="margin:0 0 6px">⏳ En attente de votre action (${pendForMe.length})</h4>${pendForMe.map(besoinCard).join('')}</div>`:''}
  <div class=card><h4 style="margin:0 0 6px">Toutes les demandes${isSup()?' (toutes les églises)':''}</h4>${L.length?L.map(besoinCard).join(''):'<p class=mut>Aucune demande de besoin enregistrée.</p>'}</div>`};

/* ---------- 2.5 Tableau de bord de l'Ancien Superviseur (page d'accueil) ---------- */
function supDashHTML(){
  const depts=supDepts(me);
  if(!depts.length)return '<div class=card><h3>👴 Espace Ancien Superviseur</h3><p class=mut>Aucun département ne vous est encore assigné : contactez l’administrateur (champ « Département(s) supervisé(s) » de votre compte).</p></div>';
  const L=listBesoins();
  const pend=L.filter(b=>(b.statut==='Ancien'||b.statut==='Precisions')&&depts.some(d=>nz(d)===nz(b.dept)));
  const acts=(db.acts||[]).filter(a=>mine(a)&&depts.some(d=>nz(d)===nz(a.dept||a.departement)));
  const todayS=T0();
  const aVenir=acts.filter(a=>(a.date||'')>=todayS).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).slice(0,5);
  const real=acts.filter(a=>(a.date||'')<todayS).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,5);
  const mois=todayS.slice(0,7);
  const entrees=(db.entrees||[]).filter(e=>mine(e)&&(e.date||'').slice(0,7)===mois&&depts.some(d=>nz(d)===nz(e.dept||e.departement)));
  const sorties=(db.sorties||[]).filter(o=>mine(o)&&(o.date||'').slice(0,7)===mois&&depts.some(d=>nz(d)===nz(o.bdept||o.dept)));
  const sum=(L,f)=>L.reduce((a,x)=>a+(+x[f]||0),0);
  return `<div class=card id=v41sup><h3>👴 Espace Ancien Superviseur — ${E(depts.join(', '))}</h3>
  <p class=mut>Consultation du (des) département(s) supervisé(s) : plan d’action / activités, projets, recettes et dépenses, rapports, et traitement des demandes de besoin. Aucun droit de modification des finances.</p>
  ${pend.length?`<p><b>${pend.length}</b> demande(s) de besoin en attente de votre décision. <button class=pri type=button onclick="go('besoins')">Traiter</button></p>`:'<p class=mut>Aucune demande de besoin en attente.</p>'}
  <div class=v30r>
  <div><b>📅 Activités à venir</b>${aVenir.length?aVenir.map(a=>`<div class=ev><small class=mut>${E(frd(a.date))}</small> — ${E(a.titre||a.nom||'Activité')}</div>`).join(''):'<p class=mut>Aucune.</p>'}</div>
  <div><b>✅ Activités / projets réalisés</b>${real.length?real.map(a=>`<div class=ev><small class=mut>${E(frd(a.date))}</small> — ${E(a.titre||a.nom||'Activité')}</div>`).join(''):'<p class=mut>Aucun.</p>'}</div>
  </div>
  <p><b>💰 Ce mois (${E(mois)})</b> — Recettes du département : ${fmt2(sum(entrees,'montant'))} · Dépenses du département : ${fmt2(sum(sorties,'montant'))}</p>
  <div class=row style="flex-wrap:wrap;gap:6px"><button type=button onclick="go('depts')">🏛️ Départements</button><button type=button onclick="go('acts')">📅 Activités</button><button type=button onclick="go('rapport')">📊 Rapports</button><button type=button onclick="go('besoins')">🧾 Demandes de besoin</button></div></div>`}
const _va2=window.V&&V.accueil;
if(typeof _va2==='function')V.accueil=function(){let h=_va2.apply(this,arguments);
  try{if(me&&me.role==='ancien_sup')h=supDashHTML()+h}catch(e){}return h};

/* ================= 3. ESPACE FÉDÉRATION consolidé ================= */
/* v35Open() (V1.35) ouvrait déjà Consultation / Annonces fédération / Vue fédération ; on y ajoute
   Plan d'action fédéral, Rapports fédéraux, Statistiques fédérales, et un sélecteur listant TOUTES
   les fédérations/unions enregistrées dans Paramètres → Fédérations et Unions (gFeds()), au lieu
   de la liste fixe ACO/MIKIN/UCO. */
function fedList(){try{return (window.gFeds?gFeds():['UCO','ACO','MIKIN'])}catch(e){return ['UCO','ACO','MIKIN']}}
function v41FedTools(){
  const feds=fedList();
  return `<div class=card id=v41ft><b>🏛️ Espace Fédération — toutes les fédérations enregistrées</b>
  <p class=mut>Fédérations/unions disponibles : ${feds.map(E).join(', ')||'aucune'}.</p>
  <div class=v35ba>
  <button type=button class=pri onclick="v35Open('cons')">🔎 Consultation</button>
  <button type=button class=pri onclick="v35Open('annFed')">📢 Annonces fédération</button>
  <button type=button class=pri onclick="v35Open('fedView')">🏛️ Vue fédération</button>
  <button type=button onclick="go('planFed')">🗓️ Plan d’action fédéral</button>
  <button type=button onclick="v41FedReports()">📊 Rapports fédéraux</button>
  <button type=button onclick="v41FedStats()">📈 Statistiques fédérales</button>
  </div></div>`}
window.v41FedReports=function(){safe(()=>{if(typeof window.fedQueryReport==='function'){window._fedReportStats=false;fedQueryReport()}else if(typeof window.adminQueryUI==='function')adminQueryUI();else alert('Rapports fédéraux : ouvrez d’abord l’Espace Fédération (connexion responsable).')},'fedrep')};
window.v41FedStats=function(){safe(()=>{if(typeof window.fedQueryReport==='function'){window._fedReportStats=true;fedQueryReport()}else if(typeof window.adminQueryUI==='function')adminQueryUI();else alert('Statistiques fédérales : ouvrez d’abord l’Espace Fédération (connexion responsable).')},'fedstat')};
safe(()=>{const o=window.adminQueryUI;if(typeof o!=='function'||o.__v41)return;
  const w=function(){const r=o.apply(this,arguments);
    safe(()=>{const root=G('root');if(!root||G('v41ft'))return;const anchor=root.querySelector('.card.admc')||G('v35ft')||root.querySelector('.card');if(!anchor)return;
      anchor.insertAdjacentHTML('afterend',v41FedTools())},'tools');return r};w.__v41=1;window.adminQueryUI=w},'wrap adminQueryUI');
})();

