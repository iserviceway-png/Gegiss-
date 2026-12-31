
/* =====================================================================
   GEGISS V1.23 — MODULE AFFECTATION
   Union → Fédérations → Églises.  Église → Pasteur ; Fédération → Administrateur fédéral ; Union → Administrateur union.
   Affectation = transfert automatique des droits, désactivation de l'ancien, historique, publication.
   ===================================================================== */
(function(){
'use strict';
if(window.__v23)return;window.__v23=1;
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const warn=(w,e)=>{try{console.warn('V1.23',w,e)}catch(x){}};
const isIn=()=>{try{return !!me}catch(e){return false}};
const isAdmin=()=>{try{return isIn()&&String(me.role||'').toLowerCase()==='admin'}catch(e){return false}};
const frd=d=>{if(!d)return '—';const p=String(d).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d)};
const clone=o=>JSON.parse(JSON.stringify(o));
const yr=()=>String(today()).slice(0,4);
const POSTES=['Président fédéral','Secrétaire fédéral','Trésorier fédéral'];

/* ---------- Enregistrement du module dans le menu ---------- */
try{
  if(!MODS.some(m=>m[0]==='affectation')){
    MODS.push(['affectation','Affectation']);
    if(Array.isArray(ALL)&&!ALL.includes('affectation'))ALL.push('affectation');
    const adm=GR.find(g=>g[0]==='Administration');
    if(adm){const i=adm[1].indexOf('users');adm[1].splice(i>=0?i+1:adm[1].length,0,'affectation')}
    IC.affectation='🧑‍💼';
  }
}catch(e){warn('menu',e)}

if(!G('v23css')){const s=document.createElement('style');s.id='v23css';s.textContent=`
.v23tree ul{list-style:none;margin:4px 0 4px 16px;padding:0;border-left:2px solid #dfe6ea}
.v23tree li{margin:4px 0;padding-left:10px}
.v23tree .u{font-weight:800}
.v23tree small{color:#6a7b86}
.v23rem{display:inline-block;font-size:11px;font-weight:700;padding:1px 8px;border-radius:999px;background:#fff1d6;color:#8a5a00;margin-left:4px}
.v23tag{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#e4eef8;color:#1d4a6b}
.v23box{border:1px solid #dfe6ea;border-radius:12px;padding:12px;margin:10px 0;background:#f9fbfc}
.v23sum{background:#f1f8f3;border-left:4px solid #2e7d4f;border-radius:8px;padding:10px;margin:10px 0}
.v23ld table{width:100%}
html[data-mode=dark] .v23box,html[data-mode=dark] .v23sum{filter:none}
`;document.head.appendChild(s)}

/* ---------- Données de structure ---------- */
const churches=()=>{try{return Array.from(new Set(knownEglises().filter(Boolean)))}catch(e){return []}};
const fedOf=e=>{try{return (window.fedOfChurch&&window.fedOfChurch(e))||''}catch(x){return ''}};
function fedsList(){
  const s=new Set(['ACO','MIKIN']);
  (db.eglises||[]).forEach(x=>{const f=String(x.federation||x.fed||'').trim();if(f&&f.toUpperCase()!=='UCO')s.add(f)});
  (db.fedResp||[]).forEach(x=>{const f=String(x.fed||'').trim();if(f&&f.toUpperCase()!=='UCO')s.add(f)});
  return [...s].sort();
}
const isAdminRec=r=>!!r&&!r.departmentHead&&!String(r.fedDept||'').trim()&&!/d[ée]partement/i.test(String(r.fedRole||''));
const fedAdmins=(fed,withBlocked)=>(db.fedResp||[]).filter(r=>Z(r.fed)===Z(fed)&&isAdminRec(r)&&(withBlocked||!r.blocked));
const pastorsOf=(egl,withBlocked)=>(db.users||[]).filter(u=>u.role==='pasteur'&&Z(u.eglise)===Z(egl)&&(withBlocked||!u.blocked));
const loginTaken=l=>(db.users||[]).some(u=>Z(u.login)===Z(l))||(db.fedResp||[]).some(r=>Z(r.login)===Z(l));
const affs=()=>Array.isArray(db.affect)?db.affect:[];
const isRemp=a=>!!a&&!!a.remplacant&&String(a.date||'').slice(0,4)===yr();

/* ---------- Formulaire : état ---------- */
const S=window.__v23S={level:'eglise',struct:'',out:'',poste:POSTES[0],mode:'new',exist:'',nom:'',login:'',pw:'',motif:'Transfert',note:''};
const MOTIFS=['Transfert','Mission','Discipline','Fin de mandat','Retraite','Autre'];
const LV={eglise:['⛪','Église','Pasteur'],federation:['🏛️','Fédération','Administrateur fédéral'],union:['🌐','Union','Administrateur union']};
function structOptions(){
  if(S.level==='union')return [['UCO','Union (UCO)']];
  if(S.level==='federation')return fedsList().map(f=>[f,'Fédération '+f]);
  return churches().map(e=>[e,e+(fedOf(e)?' — '+fedOf(e):'')]);
}
function outOptions(){
  if(!S.struct)return [];
  if(S.level==='eglise')return pastorsOf(S.struct).map(u=>[u.id,u.nom+' (Pasteur)']);
  return fedAdmins(S.level==='union'?'UCO':S.struct).map(r=>[r.id,r.nom+' — '+(r.fedRole||'Administrateur')]);
}
function existOptions(){
  const outId=S.out;
  if(S.level==='eglise')return (db.users||[]).filter(u=>u.role!=='admin'&&u.id!==outId&&!u.sup).map(u=>[u.id,u.nom+' — '+(RL[u.role]||u.role)+(u.eglise?' ('+u.eglise+')':'')+(u.blocked?' · désactivé':'')]);
  const fed=S.level==='union'?'UCO':S.struct;
  return (db.fedResp||[]).filter(r=>r.id!==outId&&Z(r.fed)===Z(fed)&&isAdminRec(r)).map(r=>[r.id,r.nom+' — '+(r.fedRole||'')+(r.blocked?' · désactivé':'')]);
}
const opt=(L,sel,ph)=>(ph?`<option value="">${E(ph)}</option>`:'')+L.map(([v,l])=>`<option value="${E(v)}"${v===sel?' selected':''}>${E(l)}</option>`).join('');

/* ---------- V1.42 : « Responsable sortant intelligent » — affiche automatiquement, dès la sélection
   du niveau et de la structure, le nom, le poste, la date de début et le statut du mandat en cours ---------- */
function v42OutCard(outRec,level){
  const poste=level==='eglise'?'Pasteur':(outRec.fedRole||'Administrateur');
  const debut=outRec.affecteLe||outRec.created||outRec.affectDate||'';
  const statut=outRec.blocked?'<span class=v23tag style="background:#f6d9d6;color:#8a2a22">Désactivé</span>':'<span class=v23tag>En fonction</span>';
  return `<div class=v23box style="background:#eef5f1;border-color:#bfe0cd"><b>👤 Responsable sortant</b>
  <table style="width:100%;margin-top:6px"><tr><td><small class=mut>Nom</small><br><b>${E(outRec.nom)}</b></td><td><small class=mut>Poste occupé</small><br><b>${E(poste)}</b></td></tr>
  <tr><td><small class=mut>Début du mandat</small><br>${E(frd(debut)||'—')}</td><td><small class=mut>Fin prévue</small><br>${outRec.affectEnd?E(frd(outRec.affectEnd)):'<span class=mut>— (mandat sans durée fixe, jusqu’à la prochaine affectation)</span>'}</td></tr>
  <tr><td colspan=2 style="padding-top:6px"><small class=mut>Statut du mandat</small><br>${statut}</td></tr></table></div>`;
}
function formHTML(){
  const lv=LV[S.level],so=structOptions();
  if(!S.struct||!so.some(x=>x[0]===S.struct))S.struct=so.length?so[0][0]:'';
  const oo=outOptions();
  if(S.out&&!oo.some(x=>x[0]===S.out))S.out='';
  if(!S.out&&!S.outTouched&&oo.length===1)S.out=oo[0][0];
  const outRec=S.out?(S.level==='eglise'?db.users.find(u=>u.id===S.out):db.fedResp.find(r=>r.id===S.out)):null;
  const eo=existOptions();
  const fedLine=S.level==='eglise'&&S.struct?`<small class=mut>Fédération de cette église : <b>${E(fedOf(S.struct)||'non renseignée')}</b> · Union : <b>UCO</b></small>`:S.level==='federation'?'<small class=mut>Union : <b>UCO</b></small>':'';
  return `<label>Niveau</label><select id=v23lv onchange="v23Set('level',this.value)">${Object.keys(LV).map(k=>`<option value="${k}"${k===S.level?' selected':''}>${LV[k][0]} ${LV[k][1]} → ${LV[k][2]}</option>`).join('')}</select>
  <label>${S.level==='eglise'?'Église':S.level==='federation'?'Fédération':'Union'}</label><select id=v23st onchange="v23Set('struct',this.value)">${opt(so,S.struct)}</select>${fedLine}
  <div class=v23box><b>Responsable sortant</b>
  <select id=v23out onchange="v23Set('out',this.value)">${opt(oo,S.out,oo.length?'— Aucun (première affectation) —':'— Aucun responsable actif —')}</select>
  ${S.level!=='eglise'&&!outRec?`<label>Poste à pourvoir</label><select id=v23po onchange="v23Set('poste',this.value)">${POSTES.map(p=>`<option${p===S.poste?' selected':''}>${p}</option>`).join('')}</select>`:''}
  ${outRec?v42OutCard(outRec,S.level):''}
  ${outRec?`<p class=mut style="margin:6px 0 0"><small>Les droits, privilèges et responsabilités de <b>${E(outRec.nom)}</b> seront transférés au nouveau responsable, puis son compte sera désactivé.</small></p>`:''}</div>
  <div class=v23box><b>Nouveau responsable</b>
  <div class=row style="justify-content:flex-start;gap:14px;margin:6px 0"><label style="display:flex;gap:6px;align-items:center;margin:0"><input type=radio name=v23m value=new ${S.mode==='new'?'checked':''} onchange="v23Set('mode','new')"> Créer un compte</label><label style="display:flex;gap:6px;align-items:center;margin:0"><input type=radio name=v23m value=exist ${S.mode==='exist'?'checked':''} onchange="v23Set('mode','exist')"> Compte existant</label></div>
  ${S.mode==='exist'?`<select id=v23ex onchange="v23Set('exist',this.value,1)">${opt(eo,S.exist,'— Choisir un compte —')}</select>`:`<label>Nom complet</label><input id=v23nom value="${E(S.nom)}" oninput="v23Set('nom',this.value,1)"><label>Identifiant de connexion</label><input id=v23lg value="${E(S.login)}" autocapitalize=off spellcheck=false oninput="v23Set('login',this.value,1)"><label>Mot de passe provisoire (6 caractères minimum)</label><input id=v23pw type=text value="${E(S.pw)}" autocomplete=off oninput="v23Set('pw',this.value,1)">`}</div>
  <label>Motif</label><select id=v23mo onchange="v23Set('motif',this.value,1)">${MOTIFS.map(m=>`<option${m===S.motif?' selected':''}>${m}</option>`).join('')}</select>
  <label>Précision (facultatif)</label><input id=v23no value="${E(S.note)}" oninput="v23Set('note',this.value,1)">
  <div class=v23sum><b>✅ Ce qui se passera automatiquement</b><ul style="margin:6px 0 0 18px;padding:0"><li>Le nouveau ${E(lv[2])} prend fonction <b>immédiatement</b> et hérite des droits de l’ancien.</li><li>L’ancien est <b>désactivé</b> aussitôt (plus d’accès).</li><li>L’affectation est enregistrée dans l’historique et <b>publiée</b> (Écouter les enseignements, Élections, espace membre).</li></ul></div>
  <p><button class=pri onclick="v23Go()">✅ Affecter et activer</button></p><p id=v23e class=err></p>`;
}
window.v23Set=function(k,v,quiet){
  S[k]=v;
  if(k==='level'){S.struct='';S.out='';S.exist='';S.outTouched=false}
  if(k==='struct'){S.out='';S.exist='';S.outTouched=false}
  if(k==='out'){S.exist='';S.outTouched=true}
  if(quiet)return;
  const f=G('v23form');if(f)f.innerHTML=formHTML();
};

/* ---------- Vue du module ---------- */
function treeHTML(){
  const fs=fedsList(),all=churches();
  const names=a=>a.length?a.map(x=>E(x.nom)).join(', '):'<span class=mut>non affecté</span>';
  const un=fedAdmins('UCO');
  return `<div class=v23tree><div><span class=u>🌐 Union (UCO)</span> <small>— Administrateurs : ${names(un)}</small></div><ul>`+fs.map(f=>{
    const ch=all.filter(e=>Z(fedOf(e))===Z(f)),adm=fedAdmins(f);
    return `<li><span class=u>🏛️ Fédération ${E(f)}</span> <small>— Administrateurs : ${names(adm)} · ${ch.length} église(s)</small><ul>${ch.map(e=>{const p=pastorsOf(e);return `<li>⛪ ${E(e)} <small>— Pasteur : ${names(p)}</small></li>`}).join('')||'<li><small>Aucune église rattachée</small></li>'}</ul></li>`}).join('')
    +(()=>{const o=all.filter(e=>!fs.some(f=>Z(f)===Z(fedOf(e))));return o.length?`<li><span class=u>Églises sans fédération renseignée</span><ul>${o.map(e=>`<li>⛪ ${E(e)} <small>— Pasteur : ${names(pastorsOf(e))}</small></li>`).join('')}</ul></li>`:''})()
    +`</ul></div>`;
}
function histHTML(){
  const L=affs().slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
  if(!L.length)return '<p class=mut>Aucune affectation enregistrée pour le moment.</p>';
  return `<div class=tw><table><tr><th>Date</th><th>Niveau</th><th>Structure</th><th>Fédération</th><th>Sortant</th><th>Entrant</th><th>Motif</th></tr>${L.map(a=>`<tr><td style="white-space:nowrap">${E(frd(a.date))}<br><small class=mut>${E(a.time||'')}</small></td><td>${E((LV[a.level]||[])[0]||'')} ${E((LV[a.level]||[])[2]||a.level)}</td><td>${E(a.structure)}</td><td>${E(a.fed||'—')}</td><td>${a.out?E(a.out.nom):'<span class=mut>—</span>'}</td><td><b>${E(a.in.nom)}</b>${isRemp(a)?' <span class=v23rem>Remplaçant</span>':''}</td><td>${E(a.motif||'')}${a.note?'<br><small>'+E(a.note)+'</small>':''}</td></tr>`).join('')}</table></div>`;
}
V.affectation=function(){
  if(!isAdmin())return `<div class=card><h2>🧑‍💼 Affectation</h2><p class=mut>Module réservé à l’administrateur.</p></div>`;
  return `<div class=card><h2>🧑‍💼 Affectation des responsables</h2><p class=mut>Union → supervise les Fédérations · Fédération → supervise ses Églises · Église → dirigée par un Pasteur. Chaque affectation transfère automatiquement les droits, désactive l’ancien responsable et est publiée.</p>${treeHTML()}</div>
  <div class=card><h3>➕ Nouvelle affectation</h3><div id=v23form>${formHTML()}</div></div>
  <div class=card><h3>🕘 Historique des affectations</h3>${histHTML()}</div>`;
};

/* ---------- Exécution de l'affectation ---------- */
const IDK=new Set(['id','nom','login','pw','created','tel','email','photo','strikes','bad','mustChange','blocked','desactiveLe','desactiveMotif','remplacePar','remplace','affecteLe','ts','sup']);
function inherit(nu,old){
  Object.keys(old).forEach(k=>{if(IDK.has(k)||/^face/i.test(k))return;nu[k]=clone(old[k])});
}
function pushTr(){}
async function perform(){
  const e=t=>{const x=G('v23e');if(x)x.textContent=t||''};
  if(!isAdmin())return e('Seul l’administrateur peut affecter.');
  if(!S.struct)return e('Choisissez la structure.');
  const lvl=S.level,isU=lvl==='eglise';
  const outRec=S.out?(isU?db.users.find(u=>u.id===S.out):db.fedResp.find(r=>r.id===S.out)):null;
  const fedCode=lvl==='union'?'UCO':lvl==='federation'?S.struct:fedOf(S.struct);
  let inRec=null,created=false;
  if(S.mode==='exist'){
    inRec=S.exist?(isU?db.users.find(u=>u.id===S.exist):db.fedResp.find(r=>r.id===S.exist)):null;
    if(!inRec)return e('Choisissez le compte du nouveau responsable.');
    if(outRec&&inRec.id===outRec.id)return e('Le nouveau responsable doit être différent de l’ancien.');
  }else{
    const nom=S.nom.trim(),lg=S.login.trim(),pw=S.pw;
    if(!nom||!lg)return e('Indiquez le nom et l’identifiant du nouveau responsable.');
    if(pw.length<6)return e('Le mot de passe provisoire doit avoir au moins 6 caractères.');
    if(loginTaken(lg))return e('Cet identifiant existe déjà.');
    created=true;
  }
  const poste=isU?'Pasteur':(outRec?outRec.fedRole:S.poste);
  const desc=(outRec?'Remplacer « '+outRec.nom+' » par ':'Affecter ')+'« '+(created?S.nom.trim():inRec.nom)+' » comme '+LV[lvl][2]+' de « '+(lvl==='union'?'l’Union':S.struct)+' » ?\n\n'+(outRec?'Les droits sont transférés et « '+outRec.nom+' » est désactivé immédiatement.':'Le nouveau responsable prend fonction immédiatement.');
  let warnOther='';
  if(isU&&inRec&&inRec.role==='pasteur'&&inRec.eglise&&Z(inRec.eglise)!==Z(S.struct)&&!inRec.blocked)warnOther='\n\n⚠️ Ce Pasteur quitte « '+inRec.eglise+' » (qui n’aura plus de Pasteur actif).';
  if(!(await ensAsk(desc+warnOther)))return;
  /* ---- application ---- */
  const now=new Date();
  const hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  let nu;
  if(created){
    if(isU){
      nu={id:uid(),nom:S.nom.trim(),login:S.login.trim(),pw:h('egl|'+S.pw),role:'pasteur',eglise:S.struct,dept:'',perms:['accueil'],actions:{},canValidate:true,blocked:false,mustChange:true};
      initActions(nu);
    }else{
      nu={id:'fr_'+uid(),fed:fedCode,nom:S.nom.trim(),login:S.login.trim(),pw:h('egl|'+S.pw),created:today(),fedRole:poste,fedDept:'',fedTasks:(typeof defaultFedTasks==='function'?defaultFedTasks(poste):{}),blocked:false,mustChange:true};
    }
    (isU?db.users:db.fedResp).push(nu);
  }else nu=inRec;
  const __prevEgl=(isU&&!created&&nu&&nu.eglise)||'';if(outRec)inherit(nu,outRec);
  /* identité de la fonction */
  if(isU){nu.role='pasteur';nu.eglise=S.struct;if(!outRec&&!created){nu.perms=Array.isArray(nu.perms)&&nu.perms.length?nu.perms:['accueil'];initActions(nu)}}
  else{nu.fed=fedCode;nu.fedRole=poste;if(!outRec&&!created&&!nu.fedTasks)nu.fedTasks=(typeof defaultFedTasks==='function'?defaultFedTasks(poste):{})}
  nu.blocked=false;nu.strikes=0;nu.bad=0;nu.affecteLe=today();
  if(outRec){nu.remplace={id:outRec.id,nom:outRec.nom};
    outRec.blocked=true;outRec.desactiveLe=today();outRec.desactiveMotif=S.motif+(S.note?' — '+S.note:'');outRec.remplacePar=nu.id;
    if(!isU){
      /* groupes de messagerie fédérale et messages reçus : continuité sans interruption */
      (db.fedGroups||[]).forEach(g=>{if(Array.isArray(g.members)&&g.members.includes(outRec.id)){g.members=g.members.filter(x=>x!==outRec.id);if(!g.members.includes(nu.id))g.members.push(nu.id)}});
      (db.fchat||[]).forEach(m=>{if(m.to===outRec.id)m.to=nu.id});
    }
  }
  const a={id:uid(),ts:Date.now(),date:today(),time:hm,level:lvl,structure:lvl==='union'?'Union (UCO)':S.struct,fed:fedCode,union:'UCO',poste:isU?'Pasteur':poste,
    out:outRec?{id:outRec.id,nom:outRec.nom,login:outRec.login||''}:null,in:{id:nu.id,nom:nu.nom,login:nu.login||'',nouveau:created},
    remplacant:!!outRec,motif:S.motif,note:S.note.trim(),by:me.nom,droits:isU?{modules:(nu.perms||[]).length}:{taches:Object.keys(nu.fedTasks||{}).length}};
  db.affect=affs();db.affect.push(a);try{if(window.__ggAffHook)window.__ggAffHook(a,outRec,nu,typeof __prevEgl==='undefined'?'':__prevEgl,S)}catch(x){warn('pasteurs',x)}
  /* publication : communiqué visible dans l'accueil / espace membre / site public (fédéral et union) */
  if(lvl!=='eglise'){
    const fin=new Date(Date.now()+90*864e5).toISOString().slice(0,10);
    db.fedAnn=Array.isArray(db.fedAnn)?db.fedAnn:[];
    db.fedAnn.push({id:uid(),fed:fedCode,type:'Communiqué',titre:(lvl==='union'?'Nouvel administrateur union : ':'Nouvel administrateur fédéral ('+fedCode+') : ')+nu.nom,txt:nu.nom+' prend fonction comme '+poste+(lvl==='union'?' de l’Union':' de la fédération '+fedCode)+(outRec?', en remplacement de '+outRec.nom:'')+', à compter du '+frd(a.date)+'.',date:a.date,fin,att:[],by:me.nom,ts:Date.now(),aff:a.id});
  }
  try{log('Affectation : '+nu.nom+' → '+LV[lvl][2]+' ('+a.structure+')'+(outRec?', remplace '+outRec.nom+' (désactivé)':''))}catch(x){}
  if(!save()){reload();return e('Affectation non enregistrée : mémoire de l’appareil pleine.')}
  S.nom='';S.login='';S.pw='';S.exist='';S.out='';S.note='';S.outTouched=false;
  try{toast('✅','Affectation effectuée',nu.nom+' prend fonction'+(outRec?' — '+outRec.nom+' est désactivé':''),()=>{})}catch(x){}
  go('affectation');
}
window.v23Go=function(){perform().catch(err=>{warn('affect',err);const x=G('v23e');if(x)x.textContent='Erreur : '+(err&&err.message||err)})};

/* =====================================================================
   PUBLICATION : Écouter les enseignements / Élections / espace membre
   ===================================================================== */
function remBadge(egl,u){
  const a=affs().filter(x=>x.level==='eglise'&&Z(x.structure)===Z(egl)&&x.in&&x.in.id===u.id).sort((p,q)=>(q.ts||0)-(p.ts||0))[0];
  return isRemp(a)?' <span class=v23rem>Remplaçant</span>':'';
}
function leadersHTML(egl,open){
  return ''; /* colonnes Pasteur / lieux d’affectation et sections Administrateurs fédéraux / unions retirées de « Connecte-moi à » */
  const fed=fedOf(egl),all=churches();
  const rows=all.map(e=>{const p=pastorsOf(e);return `<tr><td>${E(e)}</td><td>${E(fedOf(e)||'—')}</td><td>${p.length?p.map(u=>E(u.nom)+remBadge(e,u)).join(', '):'<span class=mut>Non affecté</span>'}</td></tr>`}).join('');
  const adminsOf=f=>POSTES.map(p=>{const r=fedAdmins(f).find(x=>Z(x.fedRole)===Z(p));return `<tr><td>${E(p)}</td><td>${r?E(r.nom):'<span class=mut>—</span>'}</td></tr>`}).join('');
  const feds=fed?[fed]:fedsList();
  const rec=affs().slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,5).map(a=>`<li>${E(frd(a.date))} — <b>${E(a.in.nom)}</b>, ${E((LV[a.level]||[])[2]||'')} ${a.level==='union'?'de l’Union':'« '+E(a.structure)+' »'}${a.out?' (remplace '+E(a.out.nom)+')':''}</li>`).join('');
  return `<details class="card v23ld" id=v23lead${open?' open':''}><summary><b>🧑‍💼 Responsables : Pasteurs, Administrateurs fédéraux et Administrateurs union</b></summary>
  ${rec?`<h4 style="margin:10px 0 4px">📢 Dernières affectations</h4><ul style="margin:0 0 0 18px;padding:0">${rec}</ul>`:''}
  <h4 style="margin:10px 0 4px">⛪ Pasteurs et lieux d’affectation</h4><div class=tw><table><tr><th>Église</th><th>Fédération</th><th>Pasteur</th></tr>${rows||'<tr><td colspan=3 class=mut>Aucune église enregistrée</td></tr>'}</table></div>
  ${feds.map(f=>`<h4 style="margin:10px 0 4px">🏛️ Administrateurs fédéraux — ${E(f)}</h4><div class=tw><table>${adminsOf(f)}</table></div>`).join('')}
  <h4 style="margin:10px 0 4px">🌐 Administrateurs union (UCO)</h4><div class=tw><table>${adminsOf('UCO')}</table></div></details>`;
}
const toEl=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
['pubHub','pubCat'].forEach(n=>{
  const f=window[n];if(typeof f!=='function'||f.__v23)return;
  const w=function(eg,k){
    const r=f.apply(this,arguments);
    try{
      const root=G('root');
      if(n==='pubHub'||k==='all'||k==='elections'){
        const old=G('v23lead');if(old)old.remove();
        const el=toEl(leadersHTML(eg,k==='elections'||n==='pubHub'));
        const anchor=n==='pubHub'?root.querySelector('.card .row'):root.querySelector('.card h2');
        if(anchor&&el)anchor.insertAdjacentElement('afterend',el);
      }
    }catch(x){warn(n,x)}
    return r;
  };
  w.__v23=1;window[n]=w;
});
/* module « Écouter les enseignements » (espace de travail) */
(function(){
  const v=V.enseign;if(typeof v!=='function'||v.__v23)return;
  const w=function(){const r=v.apply(this,arguments);try{return (typeof r==='string')?leadersHTML(curEgl(),false)+r:r}catch(e){return r}};
  w.__v23=1;V.enseign=w;
})();

/* ---------- Espace membre / accueil : annonce officielle + liste des responsables ---------- */
function officialAff(egl){
  const lim=new Date(Date.now()-90*864e5).toISOString().slice(0,10);
  return affs().filter(a=>a.level==='eglise'&&Z(a.structure)===Z(egl)&&String(a.date||'')>=lim).sort((x,y)=>(y.ts||0)-(x.ts||0)).slice(0,2);
}
function officialCard(egl){
  const L=officialAff(egl);if(!L.length)return null;
  const c=document.createElement('div');c.id='v23off';c.className='card v22ann';
  c.innerHTML=`<h3>🎉 Annonce officielle</h3>`+L.map(a=>`<div class=v22i><b>${E(a.in.nom)}</b> est affecté(e) comme <b>Pasteur</b> de l’église « ${E(a.structure)} » depuis le ${E(frd(a.date))}.${isRemp(a)?` <span class=v23rem>Remplaçant</span>${a.out?' de '+E(a.out.nom):''}`:''}<p class=mut style="margin:2px 0 0"><small>Que Dieu bénisse son ministère parmi nous.</small></p></div>`).join('');
  return c;
}
function respCard(m){
  const egl=m.egl||(db.eg&&db.eg.nom)||'';
  const roles=[['pasteur','Pasteur'],['ancien1','1er Ancien'],['secretaire','Secrétaire'],['tresorier','Trésorier(ère)']];
  const rows=roles.map(([r,l])=>{const us=(db.users||[]).filter(u=>u.role===r&&!u.blocked&&Z(u.eglise)===Z(egl));return us.length?`<tr><td class=mut>${E(RL&&RL[r]||l)}</td><td>${us.map(u=>E(u.nom)+(r==='pasteur'?remBadge(egl,u):'')).join(', ')}</td></tr>`:''}).join('');
  if(!rows)return null;
  const c=document.createElement('div');c.id='v23resp';c.className='card';c.style.cssText='border-radius:20px;padding:18px;text-align:left';
  c.innerHTML=`<h3 style="margin:0 0 6px">👥 Responsables de mon église</h3><div class=tw><table>${rows}</table></div>`;return c;
}
(function(){
  const f=window.memberHome;if(typeof f!=='function'||f.__v23)return;
  const w=function(mid){window.__v23mid=mid;return f.apply(this,arguments)};w.__v23=1;window.memberHome=w;
  const g=window.go;if(typeof g==='function'&&!g.__v23){const x=function(){window.__v23mid=null;return g.apply(this,arguments)};x.__v23=1;window.go=x}
})();
function inject23(){
  const root=G('root');if(!root)return;
  if(window.__v23mid&&root.querySelector('.v16hero2')){
    const m=(db.membres||[]).find(x=>x.id===window.__v23mid);if(!m)return;
    const hero=root.querySelector('.v16hero2');
    if(!G('v23off')){const c=officialCard(m.egl||(db.eg&&db.eg.nom)||'');if(c)hero.insertAdjacentElement('afterend',c)}
    if(!G('v23resp')){const c=respCard(m);const anchor=G('v15mi')||[...root.querySelectorAll('.card')].find(x=>/Mon statut dans l/.test(x.textContent));if(c&&anchor)anchor.insertAdjacentElement('afterend',c)}
  }else if(G('v15dash')&&isIn()&&!G('v23off')){
    let egl='';try{egl=curEgl()}catch(e){}
    const c=officialCard(egl);if(c)G('v15dash').insertAdjacentElement('beforebegin',c);
  }
}
/* menu (si la session était déjà ouverte avant le chargement du module) */
function navFix(){
  if(!isAdmin())return;
  const nav=G('nav');if(!nav||G('n_affectation'))return;
  const ref=nav.querySelector('#n_users')||nav.querySelector('#n_roles');
  if(!ref)return;
  const a=document.createElement('a');a.id='n_affectation';a.setAttribute('onclick',"go('affectation')");a.textContent=IC.affectation+' Affectation';
  ref.insertAdjacentElement('afterend',a);
}
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(decorate,110)});
function observe(){if(document.body)obs.observe(document.body,{childList:true,subtree:true})}
function decorate(){
  if(busy)return;busy=true;obs.disconnect();
  try{[inject23,navFix].forEach(f=>{try{f()}catch(e){warn(f.name,e)}})}finally{observe();busy=false}
}
observe();setTimeout(decorate,300);
})();

