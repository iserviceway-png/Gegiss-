
/* GEGISS V1.43 — (1) Respect de la hiérarchie ecclésiastique : blocage du contournement de la Fédération
   par les rôles locaux non habilités. (12) Module Chorale complet. (13) Finance : fonds destinés à l'ACO —
   bénéficiaire automatiquement une Fédération (liste fermée), sauf exception « Camp meeting ».
   (14/15) Sécurité renforcée : réalisable côté client (déconnexion/force-brute/mdp déjà posés en V1.39 —
   complétés ici par détection d'activités suspectes + journal dédié). */
(function(){'use strict';
if(window.__v44)return;window.__v44=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v44 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const mine=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const NID=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const frd=d=>{try{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')}catch(e){return d||'—'}};
const fmt2=v=>Number(Math.round((+v||0)*100)/100).toLocaleString('fr-FR');
const role=()=>{try{return String((typeof me!=='undefined'&&me&&me.role)||'')}catch(e){return ''}};
const myDept=()=>{try{return String((typeof me!=='undefined'&&me&&me.dept)||'').trim()}catch(e){return ''}};
const DEVL=()=>(window.DEV||['USD','CDF','EUR']);

/* =====================================================================
   1. HIÉRARCHIE ECCLÉSIASTIQUE — blocage du contournement de la Fédération
   Circuit officiel : Responsable local → Secrétaire d'Église ou Pasteur → Fédération → Union → Division.
   Rôles qui ne doivent JAMAIS contacter la Fédération directement :
   Président de Chorale, Secrétaire de Chorale, Directeur de Club, Secrétaire de Club,
   Directeur / responsable local de l'École du Sabbat, Secrétaire de Classe.
   ===================================================================== */
const HIER_MSG='⛔ Ce rôle ne peut pas contacter la Fédération directement.\nCircuit officiel : Responsable local → Secrétaire d’Église ou Pasteur → Fédération → Union → Division.\nTransmettez votre demande au Secrétaire d’Église ou au Pasteur, qui la fera suivre.';
const isEcoleHead=()=>role()==='sec_ecole'||(role()==='departement'&&/ecole|sabbat/.test(nz(myDept())));
const HIER_BLOCKED=()=>['president_chorale','secretaire_chorale','directeur_club','secretaire_club','secretaire_classe'].includes(role())||isEcoleHead();
safe(()=>{
  const o=window.depFedChat;
  if(typeof o==='function'&&!o.__v44){
    const w=function(){if(HIER_BLOCKED()){alert(HIER_MSG);try{log('Sécurité hiérarchique : tentative de contact direct avec la Fédération bloquée ('+(role())+')')}catch(e){}return}return o.apply(this,arguments)};
    w.__v44=1;window.depFedChat=w;
  }
},'wrap depFedChat');
safe(()=>{
  const o=window.depFedSend;
  if(typeof o==='function'&&!o.__v44){
    const w=function(){if(HIER_BLOCKED())return;return o.apply(this,arguments)};
    w.__v44=1;window.depFedSend=w;
  }
},'wrap depFedSend');
/* retire visuellement le bouton « Écrire au directeur fédéral » de l'École du Sabbat pour les rôles non
   habilités : la carte générique (data-v22collab) est ajoutée sans contrôle de rôle par le noyau ; seul
   l'admin/pasteur/secrétaire d'église doit la voir pour l'École du Sabbat. */
safe(()=>{
  const v=window.V&&V.ecole;
  if(typeof v==='function'&&!v.__v44){
    const w=function(){let h=v.apply(this,arguments);try{if(isEcoleHead()&&typeof h==='string')h=h.replace(/<div class=card data-v22collab="ecole">[\s\S]*?<\/div>/,'')}catch(e){}return h};
    w.__v44=1;V.ecole=w;
  }
},'wrap V.ecole collab');

/* =====================================================================
   13. FINANCE — fonds destinés à l'ACO / une Fédération
   Si une sortie a une « Fédération bénéficiaire » (champ existant #f_dept) sélectionnée ET que la
   Rubrique n'est PAS « Camp meeting » (seule exception prévue), le bénéficiaire (#f_benef) doit
   automatiquement être cette fédération — liste fermée des fédérations enregistrées dans Gegiss
   (gFeds()/FEDBEN()), aucune saisie libre possible.
   ===================================================================== */
function v44FedOptions(){try{return (window.gFeds?gFeds():[]).concat(window.FEDBEN?FEDBEN():[]).filter((v,i,a)=>v&&a.indexOf(v)===i)}catch(e){return window.FEDDEST||['ACO','MIKIN','UCO']}}
function v44SyncBenef(){
  const dsel=G('f_dept'),csel=G('f_cat'),bsel=G('f_benef');
  if(!dsel||!csel||!bsel)return;
  const dept=dsel.value,cat=csel.value,aco=dept&&cat!=='Camp meeting';
  if(aco){
    if(bsel.tagName!=='SELECT'||!bsel.__v44aco){
      const sel=document.createElement('select');sel.id='f_benef';sel.__v44aco=true;
      bsel.parentNode.replaceChild(sel,bsel);
    }
    const cur=G('f_benef');const opts=v44FedOptions();
    cur.innerHTML=opts.map(f=>`<option${f===dept?' selected':''}>${E(f)}</option>`).join('')||`<option>${E(dept)}</option>`;
    cur.value=dept;cur.disabled=true;
    let note=G('v44acoNote');if(!note){note=document.createElement('p');note.id='v44acoNote';note.className='mut';cur.parentNode.insertBefore(note,cur.nextSibling)}
    note.innerHTML='<small>🔒 Fonds destiné à la Fédération « '+E(dept)+' » : le bénéficiaire est automatiquement cette fédération (liste fermée des fédérations enregistrées). Exception : rubrique « Camp meeting ».</small>';
  }else if(bsel.__v44aco){
    const sel=document.createElement('select');sel.id='f_benef';
    (window.own?own(db.membres):db.membres).forEach(m=>{const op=document.createElement('option');op.value=m.nom;op.textContent=m.nom;sel.appendChild(op)});
    bsel.parentNode.replaceChild(sel,bsel);
    const note=G('v44acoNote');if(note)note.remove();
  }
}
safe(()=>{
  const o=window.frmS;
  if(typeof o==='function'&&!o.__v44){
    const w=function(){const r=o.apply(this,arguments);
      safe(()=>{const d=G('f_dept'),c=G('f_cat');if(d)d.addEventListener('change',v44SyncBenef);if(c)c.addEventListener('change',v44SyncBenef);v44SyncBenef()},'frmS sync');
      return r};
    w.__v44=1;window.frmS=w;
  }
},'wrap frmS aco');
/* la validation d'origine accepte déjà un bénéficiaire présent dans FEDDEST ou dans les membres ; on
   élargit FEDDEST aux fédérations dynamiquement enregistrées (gFeds) pour que ce choix soit toujours
   accepté, quelle que soit la fédération choisie par l'administrateur superadmin. */
setInterval(()=>safe(()=>{window.FEDDEST=Array.from(new Set([...(window.FEDDEST||[]),...v44FedOptions()]))},'feddest sync'),4000);

/* =====================================================================
   12. MODULE CHORALE — sous-système complet
   Choristes (identité/voix/fonction/statut) · Présences (répétitions/concerts/cultes/évangélisation) ·
   Discipline (absences/retards/statistiques) · Contributions (cotisations/uniformes/activités/projets) ·
   Finances (recettes/dépenses/rapports — réutilise db.entrees/db.sorties scopés à la chorale) ·
   Patrimoine (uniformes/instruments/matériels) · Rapports.
   ===================================================================== */
function regMod(k,label,icon,grp,access){
  try{if(!MODS.some(m=>m[0]===k)){MODS.push([k,label]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);const g=GR.find(x=>x[0]===grp)||GR[1];if(g&&!g[1].includes(k))g[1].push(k);IC[k]=icon}}catch(e){safe(()=>console.warn('v44 reg '+k,e))}
  const c=window.can;if(typeof c==='function'&&!c['__v44'+k]){const w=function(m){if(m===k){try{return !!(typeof me!=='undefined'&&me&&access())}catch(e){return false}}return c.apply(this,arguments)};w['__v44'+k]=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}}

const CHOR_ROLES=['president_chorale','secretaire_chorale','tresorier_chorale'];
regMod('chorale','Chorale — Gestion complète','🎼','Église',()=>(['admin',...CHOR_ROLES].includes(role())||GL(['chorale'],'view')));

/* migration : accorde automatiquement le module « chorale » aux comptes et au rôle déjà existants */
function migrChorale(){
  if(typeof db==='undefined'||!db)return;
  (db.roles||[]).forEach(r=>{if(r&&CHOR_ROLES.includes(r.key)&&Array.isArray(r.perms)&&!r.perms.includes('chorale'))r.perms.push('chorale')});
  (db.users||[]).forEach(u=>{if(u&&CHOR_ROLES.includes(u.role)&&Array.isArray(u.perms)&&!u.perms.includes('chorale'))u.perms.push('chorale')});
}
setTimeout(()=>safe(migrChorale,'migrChorale0'),100);setInterval(()=>safe(migrChorale,'migrChoraleTick'),4000);

const chorDB=()=>{db.chorale=db.chorale||{};const c=db.chorale;c.choristes=Array.isArray(c.choristes)?c.choristes:[];c.presences=Array.isArray(c.presences)?c.presences:[];c.contributions=Array.isArray(c.contributions)?c.contributions:[];c.patrimoine=Array.isArray(c.patrimoine)?c.patrimoine:[];return c};
const VOIX=['Soprano','Alto','Ténor','Basse'];
const FONCTIONS=['Choriste','Chef de pupitre','Chef de chorale','Pianiste/Musicien','Soliste'];
const TYPES_PRES=['Répétition','Concert','Culte','Évangélisation'];
const CAT_CONTRIB=['Cotisation','Don','Quête','Recette d’événement','Offrande spéciale','Uniforme','Activité','Projet','Autre'];
const CAT_PATRIM=['Uniforme','Instrument','Matériel'];

function chorNames(){
  const set=new Set();
  (db.users||[]).forEach(u=>{if(u&&CHOR_ROLES.includes(u.role)&&mine({egl:u.eglise})&&u.dept)set.add(u.dept)});
  chorDB().choristes.forEach(c=>{if(mine(c)&&c.chorale)set.add(c.chorale)});
  return [...set].sort()}
function curChorale(){
  if(CHOR_ROLES.includes(role()))return myDept();
  const names=chorNames();
  if(!window.__chorSel||!names.includes(window.__chorSel))window.__chorSel=names[0]||'';
  return window.__chorSel;
}
function canEditChor(tab){
  if((role()==='admin'||GL(['chorale'],'edit')))return true;
  if(role()==='tresorier_chorale')return ['finances','contributions','patrimoine'].includes(tab);
  if(role()==='secretaire_chorale')return ['choristes','presences','discipline','patrimoine'].includes(tab);
  if(role()==='president_chorale')return false; /* consultation + validation projets uniquement */
  return false;
}
window.__chorTab=window.__chorTab||'choristes';
window.chorTab=function(t){window.__chorTab=t;go('chorale')};

function chorKpis(n){
  const ch=chorDB();
  const choristes=ch.choristes.filter(c=>mine(c)&&nz(c.chorale)===nz(n));
  const actifs=choristes.filter(c=>(c.statut||'Actif')==='Actif');
  const pres=ch.presences.filter(p=>mine(p)&&nz(p.chorale)===nz(n));
  return{choristes,actifs,pres}}

function tabChoristes(n,edit){
  const{choristes}=chorKpis(n);
  return `<div class=card><div class=row><h3>🎤 Choristes (${choristes.length})</h3></div>
  ${edit?`<div class=v30r><div><label>Nom complet</label><input id=ch_nom></div><div><label>Voix</label><select id=ch_voix>${VOIX.map(v=>`<option>${v}</option>`).join('')}</select></div></div>
  <div class=v30r><div><label>Fonction</label><select id=ch_fonc>${FONCTIONS.map(v=>`<option>${v}</option>`).join('')}</select></div><div><label>Téléphone</label><input id=ch_tel></div></div>
  <button class=pri type=button onclick="chorAddChoriste()">＋ Ajouter un(e) choriste</button>`:''}
  ${choristes.length?`<div class=tw style="margin-top:10px"><table><tr><th>Nom</th><th>Voix</th><th>Fonction</th><th>Statut</th>${edit?'<th></th>':''}</tr>${choristes.map(c=>`<tr><td>${E(c.nom)}</td><td>${E(c.voix||'—')}</td><td>${E(c.fonction||'Choriste')}</td><td>${E(c.statut||'Actif')}</td>${edit?`<td><select onchange="chorSetStatut('${c.id}',this.value)"><option${(!c.statut||c.statut==='Actif')?' selected':''}>Actif</option><option${c.statut==='Inactif'?' selected':''}>Inactif</option><option${c.statut==='Suspendu'?' selected':''}>Suspendu</option></select> <button onclick="chorDel('choristes','${c.id}')">🗑</button></td>`:''}</tr>`).join('')}</table></div>`:'<p class=mut>Aucun(e) choriste enregistré(e).</p>'}</div>`}
window.chorAddChoriste=function(){
  const n=curChorale();if(!n||!canEditChor('choristes'))return;
  const nom=(G('ch_nom').value||'').trim();if(!nom)return alert('Indiquez le nom du (de la) choriste.');
  chorDB().choristes.push({id:NID('ch'),egl:eg(),chorale:n,nom,voix:G('ch_voix').value,fonction:G('ch_fonc').value,tel:(G('ch_tel').value||'').trim(),statut:'Actif',ts:Date.now()});
  try{log('Choriste ajouté(e) à « '+n+' » : '+nom)}catch(e){}save();go('chorale')};
window.chorSetStatut=function(id,v){const c=chorDB().choristes.find(x=>x.id===id);if(!c||!canEditChor('choristes'))return;c.statut=v;save();go('chorale')};
window.chorDel=function(coll,id){const L=chorDB()[coll];const i=L.findIndex(x=>x.id===id);if(i<0||!canEditChor(coll==='choristes'?'choristes':coll))return;if(!confirm('Supprimer cet élément ?'))return;L.splice(i,1);save();go('chorale')};

function tabPresences(n,edit){
  const{choristes}=chorKpis(n);
  const pres=chorDB().presences.filter(p=>mine(p)&&nz(p.chorale)===nz(n)).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,60);
  return `<div class=card><h3>📋 Présences</h3><p class=mut>Répétitions, concerts, cultes et activités d’évangélisation.</p>
  ${edit?`<div class=v30r><div><label>Date</label><input id=pr_date type=date value="${T0()}"></div><div><label>Type</label><select id=pr_type>${TYPES_PRES.map(t=>`<option>${t}</option>`).join('')}</select></div></div>
  <label>Choriste</label><select id=pr_chor>${choristes.map(c=>`<option value="${E(c.id)}">${E(c.nom)}</option>`).join('')||'<option value="">— aucun choriste —</option>'}</select>
  <div class=v30r><div><label class=ck><input type=checkbox id=pr_present checked> Présent(e)</label></div><div><label class=ck><input type=checkbox id=pr_retard> En retard</label></div></div>
  <button class=pri type=button onclick="chorAddPresence()">＋ Enregistrer</button>`:''}
  ${pres.length?`<div class=tw style="margin-top:10px"><table><tr><th>Date</th><th>Type</th><th>Choriste</th><th>Présence</th></tr>${pres.map(p=>{const c=choristes.find(x=>x.id===p.choristeId);return `<tr><td>${E(frd(p.date))}</td><td>${E(p.type)}</td><td>${E(c?c.nom:'—')}</td><td>${p.present?(p.retard?'Présent (retard)':'Présent'):'Absent'}</td></tr>`}).join('')}</table></div>`:'<p class=mut>Aucune présence enregistrée.</p>'}</div>`}
window.chorAddPresence=function(){
  const n=curChorale();if(!n||!canEditChor('presences'))return;
  const cid=G('pr_chor').value;if(!cid)return alert('Sélectionnez un(e) choriste.');
  chorDB().presences.push({id:NID('pr'),egl:eg(),chorale:n,date:G('pr_date').value||T0(),type:G('pr_type').value,choristeId:cid,present:G('pr_present').checked,retard:G('pr_retard').checked,par:(typeof me!=='undefined'&&me&&me.nom)||'',ts:Date.now()});
  try{log('Présence « '+n+' » enregistrée')}catch(e){}save();go('chorale')};

function tabDiscipline(n){
  const{choristes}=chorKpis(n);
  const pres=chorDB().presences.filter(p=>mine(p)&&nz(p.chorale)===nz(n));
  const rows=choristes.map(c=>{const L=pres.filter(p=>p.choristeId===c.id);const abs=L.filter(p=>!p.present).length;const ret=L.filter(p=>p.present&&p.retard).length;const tot=L.length;const pct=tot?Math.round((tot-abs)/tot*100):null;return{c,abs,ret,tot,pct}});
  return `<div class=card><h3>📏 Discipline — statistiques d’assiduité</h3><p class=mut>Calculé automatiquement à partir des présences enregistrées (répétitions, concerts, cultes, évangélisation).</p>
  ${rows.length?`<div class=tw><table><tr><th>Choriste</th><th>Séances</th><th>Absences</th><th>Retards</th><th>Assiduité</th></tr>${rows.map(r=>`<tr><td>${E(r.c.nom)}</td><td>${r.tot}</td><td>${r.abs}</td><td>${r.ret}</td><td>${r.pct==null?'—':r.pct+'%'}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune donnée.</p>'}</div>`}

function tabContributions(n,edit){
  const{choristes}=chorKpis(n);
  const L=chorDB().contributions.filter(x=>mine(x)&&nz(x.chorale)===nz(n)).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,60);
  return `<div class=card><h3>💳 Contributions</h3><p class=mut>Cotisations, dons, quêtes, recettes d’événements, offrandes, uniformes, activités, projets — chaque contribution est comptabilisée automatiquement dans la <b>Caisse Chorale</b>, dans sa devise.</p>
  ${edit?`<div class=v30r><div><label>Choriste / contributeur</label><select id=co_chor onchange="var x=document.getElementById('co_extw');if(x)x.style.display=this.value==='__ext'?'':'none'">${choristes.map(c=>`<option value="${E(c.id)}">${E(c.nom)}</option>`).join('')}<option value="__ext">— Autre contributeur (non-choriste, donateur, quête…) —</option></select><div id=co_extw style="display:${choristes.length?'none':''}"><label>Nom du contributeur ou origine</label><input id=co_ext maxlength=80 placeholder="ex. Quête du culte, Frère X, Concert du 12/11"></div></div><div><label>Catégorie</label><select id=co_cat>${CAT_CONTRIB.map(c=>`<option>${c}</option>`).join('')}</select></div></div>
  <div class=v30r><div><label>Montant</label><input id=co_mont type=number min=0 step=0.01></div><div><label>Devise</label><select id=co_dev>${DEVL().map(d=>`<option>${d}</option>`).join('')}</select></div></div>
  <button class=pri type=button onclick="chorAddContrib()">＋ Enregistrer la contribution</button>`:''}
  ${L.length?`<div class=tw style="margin-top:10px"><table><tr><th>Date</th><th>Choriste / contributeur</th><th>Catégorie</th><th>Montant</th>${role()==='president_chorale'?'<th>Statut</th>':''}</tr>${L.map(x=>{const c=choristes.find(y=>y.id===x.choristeId);return `<tr><td>${E(frd(x.date))}</td><td>${E(c?c.nom:(x.pers||'—'))}</td><td>${E(x.cat)}</td><td>${fmt2(x.montant)} ${E(x.dev)}</td>${role()==='president_chorale'?`<td>${x.cat==='Projet'?(x.valide?'✅ Validé':`<button onclick="chorValideProjet('${x.id}')">Valider</button>`):'—'}</td>`:''}</tr>`}).join('')}</table></div>`:'<p class=mut>Aucune contribution enregistrée.</p>'}</div>`}
window.chorAddContrib=function(){
  const n=curChorale();if(!n||!canEditChor('contributions'))return;
  let cid=(G('co_chor')||{}).value||'__ext';const mont=+((G('co_mont')||{}).value||0),ext=((G('co_ext')||{}).value||'').trim();
  if(cid==='__ext'&&!ext)return alert('Indiquez le nom du contributeur ou l’origine du montant.');if(!(mont>0))return alert('Indiquez un montant valide.');
  chorDB().contributions.push({id:NID('co'),egl:eg(),chorale:n,choristeId:cid==='__ext'?'':cid,pers:cid==='__ext'?ext:'',cat:G('co_cat').value,montant:mont,dev:G('co_dev').value,date:T0(),par:(typeof me!=='undefined'&&me&&me.nom)||'',ts:Date.now()});
  try{log('Contribution « '+n+' » enregistrée : '+mont+' '+G('co_dev').value)}catch(e){}save();go('chorale')};
window.chorValideProjet=function(id){if(role()!=='president_chorale'&&(role()!=='admin'&&!GL(['chorale'],'edit')))return;const x=chorDB().contributions.find(y=>y.id===id);if(!x)return;x.valide=true;x.validePar=(typeof me!=='undefined'&&me&&me.nom)||'';try{log('Projet de chorale validé par le Président')}catch(e){}save();go('chorale')};

function tabFinances(n,edit){
  const ent=(db.entrees||[]).filter(e=>mine(e)&&nz(e.dept||e.departement||'')===nz(n));
  const sor=(db.sorties||[]).filter(o=>mine(o)&&nz(o.dept||o.bdept||'')===nz(n));
  try{if(window.v57Extra){const X=window.v57Extra(n);ent.push(...X.rec);sor.push(...X.out)}}catch(e){}
  const sum=(L,f)=>L.reduce((a,x)=>a+(+x[f]||0),0);
  const byDev=L=>DEVL().map(d=>[d,sum(L.filter(x=>x.dev===d),'montant')]);
  return (window.v57CaisseMini?window.v57CaisseMini(n):'')+`<div class=card><h3>💶 Finances de la chorale</h3><p class=mut>Recettes et dépenses de cette chorale uniquement — aucun accès aux finances générales de l’église.</p>
  <div class=grid>${byDev(ent).map(([d,v])=>`<div class=card kpi pos><small>Recettes ${d}</small><div class=big>${fmt2(v)}</div></div>`).join('')}</div>
  <div class=grid>${byDev(sor).map(([d,v])=>`<div class=card kpi neg><small>Dépenses ${d}</small><div class=big>${fmt2(v)}</div></div>`).join('')}</div>
  ${edit?`<div class=v30r><div><label>Type</label><input id=fi_type value="Recette"></div><div><label>Personne</label><input id=fi_pers></div></div><div class=v30r><div><label>Montant</label><input id=fi_mont type=number min=0 step=0.01></div><div><label>Devise</label><select id=fi_dev>${DEVL().map(d=>`<option>${d}</option>`).join('')}</select></div></div><button class=pri type=button onclick="chorFinEntree()">💰 Enregistrer la recette</button>
  <div style="margin-top:10px"><label>Motif de dépense</label><input id=fi_motif maxlength=150></div><div class=v30r><div><label>Montant</label><input id=fi_smont type=number min=0 step=0.01></div><div><label>Devise</label><select id=fi_sdev>${DEVL().map(d=>`<option>${d}</option>`).join('')}</select></div></div><button class=ko type=button onclick="chorFinSortie()">💸 Enregistrer la dépense</button>`:''}
  <div class=tw style="margin-top:10px"><table><tr><th>Date</th><th>Type</th><th>Libellé</th><th>Montant</th></tr>${[...ent.map(e=>({...e,k:'Recette',lib:e.type+(e.pers?' — '+e.pers:'')})),...sor.map(o=>({...o,k:'Dépense',lib:o.motif||o.benef}))].sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,40).map(x=>`<tr><td>${E(frd(x.date))}</td><td>${E(x.k)}</td><td>${E(x.lib)}</td><td>${x.k==='Dépense'?'− ':''}${fmt2(x.montant)} ${E(x.dev)}</td></tr>`).join('')||'<tr><td colspan=4 class=mut>Aucun mouvement.</td></tr>'}</table></div></div>`}
window.chorFinEntree=function(){
  const n=curChorale();if(!n||!canEditChor('finances'))return;
  const mont=+((G('fi_mont')||{}).value||0);if(!(mont>0))return alert('Indiquez un montant valide.');
  AR('entrees').push({id:NID('e'),date:T0(),egl:eg(),dept:n,type:G('fi_type').value||'Recette',montant:mont,dev:G('fi_dev').value,pers:(G('fi_pers').value||'').trim(),par:(typeof me!=='undefined'&&me&&me.nom)||'',ts:Date.now()});
  try{log('Recette chorale « '+n+' » : '+mont+' '+G('fi_dev').value)}catch(e){}save();go('chorale')};
window.chorFinSortie=function(){
  const n=curChorale();if(!n||!canEditChor('finances'))return;
  const mont=+((G('fi_smont')||{}).value||0),motif=(G('fi_motif').value||'').trim();
  if(!(mont>0))return alert('Indiquez un montant valide.');if(motif.length<3)return alert('Indiquez le motif de la dépense.');
  AR('sorties').push({id:NID('o'),date:T0(),egl:eg(),dept:n,bdept:n,montant:mont,dev:G('fi_sdev').value,motif,benef:motif,st:'Archivée',par:(typeof me!=='undefined'&&me&&me.nom)||'',ts:Date.now()});
  try{log('Dépense chorale « '+n+' » : '+mont+' '+G('fi_sdev').value+' — '+motif)}catch(e){}save();go('chorale')};

function tabPatrimoine(n,edit){
  const L=chorDB().patrimoine.filter(x=>mine(x)&&nz(x.chorale)===nz(n)).sort((a,b)=>(b.ts||0)-(a.ts||0));
  return `<div class=card><h3>📦 Patrimoine</h3><p class=mut>Uniformes, instruments, matériels de la chorale.</p>
  ${edit?`<div class=v30r><div><label>Catégorie</label><select id=pa_cat>${CAT_PATRIM.map(c=>`<option>${c}</option>`).join('')}</select></div><div><label>Désignation</label><input id=pa_nom></div></div>
  <div class=v30r><div><label>Quantité</label><input id=pa_qte type=number min=0 step=1 value=1></div><div><label>État</label><select id=pa_etat><option>Neuf</option><option>Bon</option><option>Usagé</option><option>À remplacer</option></select></div></div>
  <button class=pri type=button onclick="chorAddPatrim()">＋ Ajouter à l’inventaire</button>`:''}
  ${L.length?`<div class=tw style="margin-top:10px"><table><tr><th>Catégorie</th><th>Désignation</th><th>Quantité</th><th>État</th>${edit?'<th></th>':''}</tr>${L.map(x=>`<tr><td>${E(x.cat)}</td><td>${E(x.nom)}</td><td>${x.qte}</td><td>${E(x.etat)}</td>${edit?`<td><button onclick="chorDel('patrimoine','${x.id}')">🗑</button></td>`:''}</tr>`).join('')}</table></div>`:'<p class=mut>Aucun élément enregistré.</p>'}</div>`}
window.chorAddPatrim=function(){
  const n=curChorale();if(!n||!canEditChor('patrimoine'))return;
  const nom=(G('pa_nom').value||'').trim();if(!nom)return alert('Indiquez la désignation.');
  chorDB().patrimoine.push({id:NID('pa'),egl:eg(),chorale:n,cat:G('pa_cat').value,nom,qte:+G('pa_qte').value||1,etat:G('pa_etat').value,ts:Date.now()});
  try{log('Patrimoine chorale « '+n+' » : '+nom)}catch(e){}save();go('chorale')};

function tabRapports(n){
  const{choristes,actifs,pres}=chorKpis(n);
  const contrib=chorDB().contributions.filter(x=>mine(x)&&nz(x.chorale)===nz(n));
  const patrim=chorDB().patrimoine.filter(x=>mine(x)&&nz(x.chorale)===nz(n));
  const ent=(db.entrees||[]).filter(e=>mine(e)&&nz(e.dept||e.departement||'')===nz(n));
  const sor=(db.sorties||[]).filter(o=>mine(o)&&nz(o.dept||o.bdept||'')===nz(n));
  return `<div class=card><h3>🖨️ Rapports de la chorale</h3>
  <p>${choristes.length} choriste(s) dont ${actifs.length} actif(s) · ${pres.length} présence(s) enregistrée(s) · ${contrib.length} contribution(s) · ${patrim.length} élément(s) de patrimoine · ${ent.length} recette(s) · ${sor.length} dépense(s).</p>
  <button type=button onclick="window.print()">🖨️ Imprimer ce rapport</button></div>`}

V.chorale=function(){
  const n=curChorale();
  const edit=canEditChor(window.__chorTab||'choristes');
  const names=CHOR_ROLES.includes(role())?[]:chorNames();
  const sel=(role()==='admin'||GL(['chorale'],'view'))&&names.length>1?`<div style="margin:8px 0"><label>Chorale</label><select onchange="window.__chorSel=this.value;go('chorale')">${names.map(x=>`<option${x===n?' selected':''}>${E(x)}</option>`).join('')}</select></div>`:'';
  if(!n)return `<div class=card><h2>🎼 Chorale</h2><p class=mut>${CHOR_ROLES.includes(role())?'Aucune chorale ne vous est encore assignée : contactez l’administrateur (champ « Département » de votre compte doit correspondre exactement au nom de la chorale).':'Aucune chorale enregistrée pour cette église.'}</p></div>`;
  const tabs=[['choristes','🎤 Choristes'],['presences','📋 Présences'],['discipline','📏 Discipline'],['contributions','💳 Contributions'],['finances','💶 Finances'],['patrimoine','📦 Patrimoine'],['rapports','🖨️ Rapports']];
  const t=window.__chorTab||'choristes';
  const body=t==='choristes'?tabChoristes(n,canEditChor('choristes')):t==='presences'?tabPresences(n,canEditChor('presences')):t==='discipline'?tabDiscipline(n):t==='contributions'?tabContributions(n,canEditChor('contributions')):t==='finances'?tabFinances(n,canEditChor('finances')):t==='patrimoine'?tabPatrimoine(n,canEditChor('patrimoine')):tabRapports(n);
  return `<div class=card><h2>🎼 Chorale — ${E(n)}</h2><p class=mut>Gestion complète : choristes, présences, discipline, contributions, finances, patrimoine et rapports — isolée à cette chorale uniquement.</p>${sel}
  <div class=row style="gap:6px;flex-wrap:wrap">${tabs.map(([k,l])=>`<button type=button class="${k===t?'pri':''}" onclick="chorTab('${k}')">${l}</button>`).join('')}</div></div>
  ${body}`};

/* =====================================================================
   14/15. SÉCURITÉ — détection d'activités suspectes (complète la sécurité V1.39 déjà en place :
   verrouillage anti force brute, déconnexion automatique 20 min, mots de passe PBKDF2 salés + politique
   8 car./lettre/chiffre, nettoyage du balisage actif, journal des connexions/modifications/exports).
   Ici : repère un volume anormal d'actions sensibles (suppressions, rejets, paiements) par un même
   utilisateur sur une courte période, journalise une alerte et la rend consultable par l'Admin.
   ===================================================================== */
regMod('secalerts','Alertes de sécurité','🚨','Administration',()=>role()==='admin');
const SUSP_RX=/suppress|supprim|rejet|refus|archiv[ée]e? sortie|d[ée]sactiv/i;
const SUSP_WINDOW=120000,SUSP_THRESHOLD=8;
window.__secCursor=window.__secCursor||0;window.__secCounters=window.__secCounters||{};
function secScan(){
  if(typeof db==='undefined'||!db||!Array.isArray(db.logs))return;
  const L=db.logs;if(!L.length)return;
  const seen=window.__secCursor||0;
  if(L.length<seen){window.__secCursor=0}
  const freshN=Math.max(0,L.length-seen);
  if(freshN<=0)return;
  const fresh=L.slice(0,freshN); /* db.logs est en ordre décroissant (unshift) */
  window.__secCursor=L.length;
  const now=Date.now();
  fresh.slice().reverse().forEach(l=>{
    if(!l||!SUSP_RX.test(l.a||''))return;
    const key=l.u||'—';
    const c=window.__secCounters[key]=window.__secCounters[key]||[];
    c.push(l.ts||now);
    while(c.length&&now-c[0]>SUSP_WINDOW)c.shift();
    if(c.length>=SUSP_THRESHOLD){
      c.length=0;
      db.secAlerts=Array.isArray(db.secAlerts)?db.secAlerts:[];
      db.secAlerts.unshift({id:NID('sa'),ts:now,date:new Date().toLocaleString('fr-FR'),user:key,role:l.r||'',reason:SUSP_THRESHOLD+' actions sensibles (suppression/rejet/archivage) en moins de '+Math.round(SUSP_WINDOW/1000)+' s'});
      try{log('⚠️ Alerte sécurité : activité anormale détectée pour '+key)}catch(e){}
      try{save()}catch(e){}
    }
  });
}
setInterval(()=>safe(secScan,'secScan'),5000);
V.secalerts=function(){
  const L=(db.secAlerts||[]).slice(0,80);
  return `<div class=card><h2>🚨 Alertes de sécurité</h2><p class=mut>Détection automatique d’un volume anormal d’actions sensibles (suppressions, rejets, archivages) par un même utilisateur sur une courte période. Vient compléter le verrouillage anti force-brute, la déconnexion automatique (20 min) et le journal des connexions déjà actifs.</p>
  ${L.length?`<div class=tw><table><tr><th>Date</th><th>Utilisateur</th><th>Rôle</th><th>Motif</th></tr>${L.map(a=>`<tr><td>${E(a.date)}</td><td>${E(a.user)}</td><td>${E(a.role)}</td><td>${E(a.reason)}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune alerte à ce jour.</p>'}</div>`};
})();

