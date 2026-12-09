
/* GEGISS V1.36 — Gestion des biens : le responsable choisi (membre) est lié au département ET au circuit des biens */
(function(){'use strict';
if(window.__v36)return;window.__v36=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v36 '+l,e)}catch(x){}}};
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const isBiens=d=>d&&nz(d.nom)==='gestiondesbiens';
const bizDept=e=>(db.depts||[]).find(d=>isBiens(d)&&nz(d.egl)===nz(e));
const memberOfUser=u=>(db.membres||[]).find(m=>(u.mid&&m.id===u.mid)||nz(m.nom)===nz(u.nom));
const userOfMember=(m,e)=>(db.users||[]).find(u=>!u.sup&&((u.mid&&u.mid===m.id)||nz(u.nom)===nz(m.nom))&&(!u.eglise||!e||nz(u.eglise)===nz(e)));
function sync(){let ch=false;
  (db.depts||[]).filter(isBiens).forEach(d=>{
    const m=(db.membres||[]).find(x=>(d.respId&&x.id===d.respId)||(!d.respId&&d.resp&&nz(x.nom)===nz(d.resp)));
    const u=m?userOfMember(m,d.egl):null;
    (db.users||[]).forEach(x=>{if(x.respAuto===d.id&&(!u||x.id!==u.id)){x.respBiens=false;delete x.respAuto;ch=true}});
    if(u&&!u.respBiens){u.respBiens=true;u.respAuto=d.id;ch=true}
    d.respCompte=!!u;
  });
  return ch}
window.v36Sync=function(){if(safe(sync,'sync'))safe(()=>save())};
setInterval(()=>safe(window.v36Sync,'tick'),2500);setTimeout(()=>safe(window.v36Sync,'init'),1000);
const osv=window.sv;
if(typeof osv==='function'&&!osv.__v36){const w=function(m){const r=osv.apply(this,arguments);if(m==='depts')safe(window.v36Sync,'sv');return r};w.__v36=1;window.sv=w}
/* désignation par le circuit des biens (cases à cocher des comptes) -> département */
const obs=window.bienRespSet;
if(typeof obs==='function')window.bienRespSet=function(id,v){const r=obs.apply(this,arguments);
  safe(()=>{const u=(db.users||[]).find(x=>x.id===id);if(!u)return;const m=memberOfUser(u);if(!m)return;const e=u.eglise||eg();let d=bizDept(e);
    if(v){if(!d){d={id:'d'+Date.now().toString(36),nom:'Gestion des biens',egl:e,resp:m.nom,respId:m.id,par:(me&&me.nom)||'',ts:Date.now()};db.depts.push(d)}else{d.resp=m.nom;d.respId=m.id}u.respAuto=d.id}
    else if(d&&d.respId===m.id){d.resp='';delete d.respId}
    save()});return r};
/* sélection d'un membre du registre dans la carte « Responsable de la Gestion des Biens » */
window.v36BienResp=function(){
  if(!me||!(['admin','pasteur'].includes(me.role)||GL(['biens'],'edit')))return alert('⛔ Réservé à l’Administrateur et au Pasteur.');
  const id=(G('v36m')||{}).value;const e=eg();
  if(!id){const d0=bizDept(e);if(d0){d0.resp='';delete d0.respId}window.v36Sync();save();return window.go&&go('biens')}
  const m=(db.membres||[]).find(x=>x.id===id);if(!m)return alert('Membre introuvable.');
  let d=bizDept(e);
  if(!d){d={id:'d'+Date.now().toString(36),nom:'Gestion des biens',egl:e,resp:m.nom,respId:m.id,par:me.nom,ts:Date.now()};db.depts.push(d)}
  else{d.resp=m.nom;d.respId=m.id}
  m.dept=m.dept||'Gestion des biens';
  safe(()=>log('Département Gestion des biens : responsable '+m.nom));
  window.v36Sync();save();
  const u=userOfMember(m,e);
  if(!u)alert('✅ '+m.nom+' est enregistré(e) comme responsable du département « Gestion des biens ».\n\nPour qu’il/elle puisse valider et archiver les biens, créez-lui un compte dans « Utilisateurs » (même nom) : la désignation s’appliquera alors automatiquement.');
  window.go&&go('biens')};
const obc=window.bienRespCard;
if(typeof obc==='function')window.bienRespCard=function(){let h=obc.apply(this,arguments);if(!h)return h;
  const e=eg(),d=bizDept(e),ms=(db.membres||[]).filter(m=>nz(m.egl)===nz(e)&&!['Radié','Transféré'].includes(m.statut));
  const cur=d&&(d.respId||'');
  h+=`<div class=card id=v36br><h3>🏠 Département « Gestion des biens » — responsable (registre des membres)</h3>
  <p class=mut>Responsable actuel : <b>${E((d&&d.resp)||'non désigné')}</b>${d&&d.resp?(d.respCompte?' <span class=tag style="background:#2e7d32;color:#fff">compte actif</span>':' <span class=tag>sans compte utilisateur</span>'):''}</p>
  <div class=row><select id=v36m><option value="">— aucun —</option>${ms.map(m=>`<option value="${E(m.id)}"${m.id===cur?' selected':''}>${E(m.nom)}</option>`).join('')}</select><button type=button class=pri onclick="v36BienResp()">Enregistrer le responsable</button></div></div>`;
  return h};
})();

