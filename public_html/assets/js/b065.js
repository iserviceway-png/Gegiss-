
/* GEGISS V1.42 — Nouveaux rôles départementaux (Ancien, Diacre, Diaconesse, Secrétaire de Classe,
   Président/Secrétaire/Trésorier de Chorale, Directeur/Secrétaire de Club) avec permissions scopées
   à leur seule classe / chorale / club — jamais les autres classes/chorales/clubs ni les finances
   générales de l'église. */
(function(){'use strict';
if(window.__v42)return;window.__v42=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v42 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const mine=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const NID=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const frd=d=>{try{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')}catch(e){return d||'—'}};
const fmt2=v=>Number(Math.round((+v||0)*100)/100).toLocaleString('fr-FR');
const role=()=>{try{return String((typeof me!=='undefined'&&me&&me.role)||'')}catch(e){return ''}};
const myDept=()=>{try{return String((typeof me!=='undefined'&&me&&me.dept)||'').trim()}catch(e){return ''}};

/* ================= 1. RÔLES ================= */
const ROLES=[
 ['ancien','Ancien',['accueil','anciennat','membres','depts','acts','contact']],
 ['diacre','Diacre',['accueil','membres','visiteurs','acts','contact']],
 ['diaconesse','Diaconesse',['accueil','membres','visiteurs','acts','contact']],
 ['secretaire_classe','Secrétaire de Classe (École du Sabbat)',['accueil','maclasse','contact']],
 ['president_chorale','Président de Chorale',['accueil','mondept','contact']],
 ['secretaire_chorale','Secrétaire de Chorale',['accueil','mondept','contact']],
 ['tresorier_chorale','Trésorier de Chorale',['accueil','mondept','mondeptfin','contact']],
 ['directeur_club','Directeur de Club',['accueil','mondept','contact']],
 ['secretaire_club','Secrétaire de Club',['accueil','mondept','contact']]
];
function seedRoles(){
  if(typeof db==='undefined'||!db)return;
  db.roles=Array.isArray(db.roles)?db.roles:[];
  ROLES.forEach(([key,label,perms])=>{if(!db.roles.some(r=>r&&r.key===key))db.roles.push({key,label,perms})});
}
setTimeout(()=>safe(seedRoles,'seedRoles0'),50);
setInterval(()=>safe(seedRoles,'seedRolesTick'),4000);
const DEPT_ROLES=['president_chorale','secretaire_chorale','tresorier_chorale','directeur_club','secretaire_club'];
const ROLE_LABELS={president_chorale:'Président de Chorale',secretaire_chorale:'Secrétaire de Chorale',tresorier_chorale:'Trésorier de Chorale',directeur_club:'Directeur de Club',secretaire_club:'Secrétaire de Club'};
safe(()=>{const f=window.frmU;if(typeof f==='function'&&!f.__v42){const w=function(){const r=f.apply(this,arguments);
  safe(()=>{const l=G('f_dept');if(!l)return;
    /* le champ « Département » (select) ne liste que db.depts ; on y ajoute les classes de l'École du
       Sabbat pour que l'admin puisse y rattacher un Secrétaire de Classe. */
    if(l.tagName==='SELECT'&&db.ecole&&Array.isArray(db.ecole.classes)){
      const existing=new Set([...l.options].map(o=>o.value));
      db.ecole.classes.forEach(c=>{if(c&&c.nom&&!existing.has(c.nom)){const op=document.createElement('option');op.value=c.nom;op.textContent=c.nom+' (classe École du Sabbat)';l.appendChild(op);existing.add(c.nom)}});
    }
    if(l.previousElementSibling&&/Département/.test(l.previousElementSibling.textContent||'')){
      const sel=G('f_role');const v=sel&&sel.value;
      if(v==='secretaire_classe')l.previousElementSibling.textContent='Classe (École du Sabbat) supervisée';
      else if(DEPT_ROLES.includes(v))l.previousElementSibling.textContent='Chorale / Club supervisé(e)'}},'frmU lbl');
  return r};w.__v42=1;window.frmU=w}},'wrap frmU');

/* ================= 2. « Ma classe » (Secrétaire de Classe) ================= */
function regMod(k,label,icon,grp,access){
  try{if(!MODS.some(m=>m[0]===k)){MODS.push([k,label]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);const g=GR.find(x=>x[0]===grp)||GR[1];if(g&&!g[1].includes(k))g[1].push(k);IC[k]=icon}}catch(e){safe(()=>console.warn('v42 reg '+k,e))}
  const c=window.can;if(typeof c==='function'&&!c['__v42'+k]){const w=function(m){if(m===k){try{return !!(typeof me!=='undefined'&&me&&access())}catch(e){return false}}return c.apply(this,arguments)};w['__v42'+k]=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}}
regMod('maclasse','Ma classe','📘','Général',()=>(['admin','secretaire_classe'].includes(role())||GL(['maclasse'],'view')));
function myClass(){const n=myDept();if(!n||!db.ecole||!Array.isArray(db.ecole.classes))return null;return db.ecole.classes.find(c=>(!c.egl||mine(c))&&nz(c.nom)===nz(n))||null}
V.maclasse=function(){
  const c=myClass();
  if(!c)return `<div class=card><h2>📘 Ma classe</h2><p class=mut>Aucune classe ne correspond à votre affectation (« ${E(myDept())||'—'} ») : contactez l’administrateur pour vérifier le nom exact de la classe.</p></div>`;
  const mb=(db.membres||[]).filter(m=>(c.memberIds||[]).includes(m.id));
  const Con=(db.ecole&&db.ecole.contributions||[]).filter(x=>x.classId===c.id).slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,40);
  const acts=(db.acts||[]).filter(a=>mine(a)&&nz(a.dept||a.departement)===nz(c.nom));
  return `<div class=card><h2>📘 Ma classe — ${E(c.nom)}</h2><p class=mut>Secrétaire de classe : consultation de votre classe uniquement (membres, présences/contributions, activités) et rapport de classe. Les autres classes et les finances globales de l’église ne sont pas accessibles depuis cet espace.</p></div>
  <div class=card><h3>👥 Membres de la classe (${mb.length})</h3>${mb.length?`<div class=tw><table><tr><th>Nom</th><th>Statut</th></tr>${mb.map(m=>`<tr><td>${E(m.nom)}</td><td>${E(m.statut||'—')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun membre dans cette classe.</p>'}</div>
  <div class=card><h3>📚 Présences et contributions</h3>${Con.length?`<div class=tw><table><tr><th>Date</th><th>Membre</th><th>Présent</th><th>Leçon</th><th>Montant</th></tr>${Con.map(x=>`<tr><td>${E(x.date)}</td><td>${E(x.member)}</td><td>${x.present?'Oui':'Non'}</td><td>${E(x.lesson||'—')}</td><td>${fmt2(x.montant)} ${E(x.dev||'')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune présence/contribution enregistrée.</p>'}</div>
  <div class=card><h3>📅 Activités de la classe</h3>${acts.length?acts.map(a=>`<div class=ev><small class=mut>${E(frd(a.date))}</small> — ${E(a.titre||a.nom||'Activité')}</div>`).join(''):'<p class=mut>Aucune activité enregistrée pour cette classe.</p>'}</div>
  <div class=card><h3>🖨️ Rapport de classe</h3><p>${fmt2(mb.length)} membre(s) · ${Con.filter(x=>x.present).length} présence(s) enregistrée(s) sur ${Con.length} ligne(s).</p><button type=button onclick="window.print()">🖨️ Imprimer ce rapport</button></div>`};

/* ================= 3. « Mon département » (Chorale / Club) ================= */
regMod('mondept',"Mon département",'🎵','Général',()=>(['admin',...DEPT_ROLES].includes(role())||GL(['mondept'],'view')));
function myDeptRec(){const n=myDept();if(!n)return null;return (db.depts||[]).find(d=>mine(d)&&nz(d.nom)===nz(n))||{nom:n}}
function labelFor(){return ROLE_LABELS[role()]||'Mon département'}
V.mondept=function(){
  const n=myDept();
  if(!n)return `<div class=card><h2>🎵 ${E(labelFor())}</h2><p class=mut>Aucun département ne vous est encore assigné : contactez l’administrateur (champ « Département » de votre compte, doit correspondre exactement au nom de la chorale/du club).</p></div>`;
  const d=myDeptRec();
  const mb=(db.membres||[]).filter(m=>nz(m.dept||'')===nz(n)||(m.depts||[]).some(x=>nz(x)===nz(n)));
  const acts=(db.acts||[]).filter(a=>mine(a)&&nz(a.dept||a.departement)===nz(n));
  const todayS=T0();
  const aVenir=acts.filter(a=>(a.date||'')>=todayS).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).slice(0,8);
  const real=acts.filter(a=>(a.date||'')<todayS).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,8);
  return `<div class=card><h2>🎵 ${E(labelFor())} — ${E(n)}</h2><p class=mut>Consultation de votre département uniquement : membres, activités${role()==='tresorier_chorale'?', et gestion financière de ce département (voir « Finances de mon département »)':''}. Les autres chorales/clubs et les finances générales de l’église ne sont pas accessibles depuis cet espace.</p>${d&&d.resp?`<p><small class=mut>Responsable : <b>${E(d.resp)}</b></small></p>`:''}</div>
  <div class=card><h3>👥 Membres (${mb.length})</h3>${mb.length?`<div class=tw><table><tr><th>Nom</th><th>Statut</th></tr>${mb.map(m=>`<tr><td>${E(m.nom)}</td><td>${E(m.statut||'—')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun membre rattaché à ce département.</p>'}</div>
  <div class=v30r>
  <div class=card><b>📅 Activités à venir</b>${aVenir.length?aVenir.map(a=>`<div class=ev><small class=mut>${E(frd(a.date))}</small> — ${E(a.titre||a.nom||'Activité')}</div>`).join(''):'<p class=mut>Aucune.</p>'}</div>
  <div class=card><b>✅ Activités réalisées</b>${real.length?real.map(a=>`<div class=ev><small class=mut>${E(frd(a.date))}</small> — ${E(a.titre||a.nom||'Activité')}</div>`).join(''):'<p class=mut>Aucune.</p>'}</div>
  </div>`};

/* ================= 4. « Finances de mon département » (Trésorier de Chorale) ================= */
regMod('mondeptfin','Finances de mon département','💶','Finance',()=>(['admin','tresorier_chorale'].includes(role())||GL(['mondeptfin'],'view')));
function deptFinRows(n){
  const ent=(db.entrees||[]).filter(e=>mine(e)&&nz(e.dept||e.departement||'')===nz(n));
  const sor=(db.sorties||[]).filter(o=>mine(o)&&nz(o.dept||o.bdept||'')===nz(n));
  return{ent,sor}}
window.v42DeptEntree=function(){
  const n=myDept();if(!n||role()!=='tresorier_chorale')return;
  const montant=+((G('v42em')||{}).value||0),dev=(G('v42ed')||{}).value||'USD',type=((G('v42et')||{}).value||'Recette').trim(),pers=((G('v42ep')||{}).value||'').trim();
  if(!(montant>0))return alert('Indiquez un montant valide.');
  AR('entrees').push({id:NID('e'),date:T0(),egl:eg(),dept:n,type,montant,dev,pers,par:(typeof me!=='undefined'&&me&&me.nom)||'',ts:Date.now()});
  try{log('Recette « '+n+' » (Trésorier de Chorale) : '+montant+' '+dev)}catch(e){}
  save();go('mondeptfin')};
window.v42DeptSortie=function(){
  const n=myDept();if(!n||role()!=='tresorier_chorale')return;
  const montant=+((G('v42sm')||{}).value||0),dev=(G('v42sd')||{}).value||'USD',motif=((G('v42smo')||{}).value||'').trim();
  if(!(montant>0))return alert('Indiquez un montant valide.');
  if(motif.length<3)return alert('Indiquez le motif de la dépense.');
  AR('sorties').push({id:NID('o'),date:T0(),egl:eg(),dept:n,bdept:n,montant,dev,motif,benef:motif,st:'Archivée',par:(typeof me!=='undefined'&&me&&me.nom)||'',ts:Date.now()});
  try{log('Dépense « '+n+' » (Trésorier de Chorale) : '+montant+' '+dev+' — '+motif)}catch(e){}
  save();go('mondeptfin')};
V.mondeptfin=function(){
  const n=myDept();
  if(role()!=='tresorier_chorale'&&(role()!=='admin'&&!GL(['mondeptfin'],'edit')))return '<div class=card><p class=mut>Réservé au Trésorier de Chorale.</p></div>';
  if(!n)return `<div class=card><h2>💶 Finances de mon département</h2><p class=mut>Aucun département ne vous est encore assigné.</p></div>`;
  const{ent,sor}=deptFinRows(n);
  const sum=(L,f)=>L.reduce((a,x)=>a+(+x[f]||0),0);
  const byDev=L=>(window.DEV||['USD','CDF','EUR']).map(d=>[d,sum(L.filter(x=>x.dev===d),'montant')]);
  return `<div class=card><h2>💶 Finances de ${E(n)}</h2><p class=mut>Recettes et dépenses de votre chorale uniquement. Aucun accès aux finances générales de l’église ni aux autres départements.</p>
  <div class=grid>${byDev(ent).map(([d,v])=>`<div class=card kpi pos><small>Recettes ${d}</small><div class=big>${fmt2(v)}</div></div>`).join('')}</div>
  <div class=grid>${byDev(sor).map(([d,v])=>`<div class=card kpi neg><small>Dépenses ${d}</small><div class=big>${fmt2(v)}</div></div>`).join('')}</div></div>
  <div class=card><h3>➕ Enregistrer une recette</h3><div class=v30r><div><label>Type</label><input id=v42et value="Recette"></div><div><label>Personne</label><input id=v42ep></div></div><div class=v30r><div><label>Montant</label><input id=v42em type=number min=0 step=0.01></div><div><label>Devise</label><select id=v42ed>${(window.DEV||['USD','CDF','EUR']).map(d=>`<option>${d}</option>`).join('')}</select></div></div><button class=pri type=button onclick="v42DeptEntree()">💰 Enregistrer la recette</button></div>
  <div class=card><h3>➖ Enregistrer une dépense</h3><label>Motif</label><input id=v42smo maxlength=150><div class=v30r><div><label>Montant</label><input id=v42sm type=number min=0 step=0.01></div><div><label>Devise</label><select id=v42sd>${(window.DEV||['USD','CDF','EUR']).map(d=>`<option>${d}</option>`).join('')}</select></div></div><button class=ko type=button onclick="v42DeptSortie()">💸 Enregistrer la dépense</button></div>
  <div class=card><h3>📜 Historique</h3><div class=tw><table><tr><th>Date</th><th>Type</th><th>Libellé</th><th>Montant</th></tr>${[...ent.map(e=>({...e,k:'Recette',lib:e.type+(e.pers?' — '+e.pers:'')})),...sor.map(o=>({...o,k:'Dépense',lib:o.motif||o.benef}))].sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,40).map(x=>`<tr><td>${E(frd(x.date))}</td><td>${E(x.k)}</td><td>${E(x.lib)}</td><td>${x.k==='Dépense'?'− ':''}${fmt2(x.montant)} ${E(x.dev)}</td></tr>`).join('')||'<tr><td colspan=4 class=mut>Aucun mouvement.</td></tr>'}</table></div></div>`};
})();

