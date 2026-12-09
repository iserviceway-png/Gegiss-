
/* =====================================================================
   GEGISS V1.26
   1 Tableau de bord : plus de « Rappel de la semaine » ni de connexions des autres (sauf Admin / Super Admin) ; carte personnelle
   2 Espace membre : plus de verset ; message + nom du Pasteur de SON église
   3 Pasteurs remplacés / transférés / bloqués : retirés de la liste active, archivés après 72 h
   4 Espace Fédération / Espace UCO distincts ; impression par période (1, 3, 6 mois, annuel)
   5 Consultation par Église / Fédération / District
   6 Signature manuscrite du Pasteur enregistrée et réutilisée
   7 Membres transférés : archivage complet dans Archives du Secrétariat
   ===================================================================== */
(function(){
'use strict';
if(window.__v26)return;window.__v26=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const MEv=()=>{try{return me}catch(e){return null}};
const isIn=()=>!!MEv();
const isAdm=()=>{const m=MEv();return !!(m&&String(m.role||'').toLowerCase()==='admin')};
const T0=()=>{try{return today()}catch(e){return new Date().toISOString().slice(0,10)}};
const frd=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(d||'—')};
const warn=(a,e)=>{try{console.warn('V1.26',a,e)}catch(x){}};
const clone=o=>JSON.parse(JSON.stringify(o));
const doPrint=h=>{try{printDoc(h)}catch(e){alert('Impression impossible : '+(e&&e.message||e))}};
function printer(){const m=MEv();if(m&&m.nom){let r='';try{r=(typeof RL!=='undefined'&&RL[m.role])||m.role||''}catch(e){}return m.nom+(r?' ('+r+')':'')}
  try{const f=window._fedSession&&window.fedRespById&&fedRespById(window._fedSession.user);if(f)return f.nom+' ('+(f.fedRole||'Responsable fédéral')+' — '+f.fed+')'}catch(e){}return '—'}
const printBy=()=>`<p style="margin:6px 0;padding:6px 8px;border:1px solid #999;border-radius:4px"><b>Imprimé par :</b> ${E(printer())} · <b>le</b> ${E(new Date().toLocaleString('fr-FR'))}</p>`;
const mk=(id,html,w)=>{const o=G(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';b.innerHTML=`<div class=card style="width:min(${w||680}px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)">${html}</div>`;document.body.appendChild(b);return b};
window.v26Close=id=>{const x=G(id);if(x)x.remove()};
if(!G('v26css')){const s=document.createElement('style');s.id='v26css';s.textContent=`
.v26c{border-left:5px solid #2e7d4f}.v26c h3{margin:0 0 6px}
.v26r{padding:6px 0;border-top:1px solid #e3e8ec;font-size:14px}.v26r:first-of-type{border-top:0}
.v26pm{background:#f4f9f6;border-left:5px solid #b49a55}
.v26sp{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.v26sp button{flex:1 1 200px}
.v26tb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}
.v26tbl{width:100%;border-collapse:collapse}.v26tbl td,.v26tbl th{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}
`;document.head.appendChild(s)}

/* ================= 1. TABLEAU DE BORD ================= */
function personalCard(){
  const m=MEv();if(!m)return null;
  const logs=(db.logs||[]).filter(l=>l&&l.u===m.nom).slice(-6).reverse();
  let acts=[];try{acts=own(db.acts||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,4)}catch(e){}
  const notes=[];
  try{if(typeof unreadN==='function'){const n=unreadN();if(n)notes.push(['💬',n+' message(s) non lu(s)',"go('contact')"])}}catch(e){}
  try{if((['admin','pasteur'].includes(m.role)||GL(['secretariat'],'view'))){const c=own(db.docs||[]).filter(d=>d.st==='Envoyé au Pasteur').length;if(c)notes.push(['✍️',c+' document(s) à valider / signer',"go('secretariat')"])}}catch(e){}
  try{if((['admin','secretaire','pasteur'].includes(m.role)||GL(['secretariat'],'view'))){const c=(db.corr||[]).filter(x=>x&&x.type==='Transfert de membre'&&x.membre&&x.st!=='Traité'&&N(x.a)===N(curEgl())).length;if(c)notes.push(['📥',c+' membre(s) transféré(s) à inscrire',"go('secretariat')"])}}catch(e){}
  const c=document.createElement('div');c.id='v26me';c.className='card v26c';
  c.innerHTML=`<h3>👤 Mon espace personnel</h3>
  <h4 style="margin:8px 0 2px">🔔 Mes notifications</h4>${notes.length?notes.map(n=>`<div class=v26r onclick="${n[2]}" style="cursor:pointer">${n[0]} ${E(n[1])}</div>`).join(''):'<p class=mut style="margin:0">Aucune notification personnelle.</p>'}<button type=button style="margin-top:6px" onclick="try{bellOpen()}catch(e){}">🔔 Ouvrir mes notifications</button>
  <h4 style="margin:10px 0 2px">⚡ Mes activités récentes</h4>${acts.length?acts.map(a=>`<div class=v26r>📅 ${E(frd(a.date))} — ${E(a.titre||a.nom||a.motif||a.type||'Activité')}${a.dept?' <small class=mut>('+E(a.dept)+')</small>':''}</div>`).join(''):'<p class=mut style="margin:0">Aucune activité récente.</p>'}
  <h4 style="margin:10px 0 2px">🕘 Mon historique</h4>${logs.length?logs.map(l=>`<div class=v26r><small class=mut>${E(l.t||'')}</small><br>${E(l.a||'')}</div>`).join(''):'<p class=mut style="margin:0">Aucune action enregistrée.</p>'}`;
  return c}
function pastorCard(){
  const m=MEv();if(!m||m.role!=='pasteur')return null;
  let eg='';try{eg=curEgl()||m.eglise||''}catch(e){eg=m.eglise||''}
  const cur=((db.pasMsg||{})[eg]||{}).txt||'';
  const c=document.createElement('div');c.id='v26pm';c.className='card v26pm';
  c.innerHTML=`<h3>🙏 Mon message aux membres de ${E(eg)}</h3><p class=mut><small>Affiché dans l’espace des membres de votre église uniquement, avec votre nom.</small></p><textarea id=v26pmt rows=3 maxlength=600>${E(cur)}</textarea><button class=pri onclick="v26PmSave()">💾 Publier mon message</button>`;
  return c}
window.v26PmSave=function(){const m=MEv();if(!m||m.role!=='pasteur')return;let eg='';try{eg=curEgl()||m.eglise||''}catch(e){eg=m.eglise||''}
  db.pasMsg=db.pasMsg||{};const t=((G('v26pmt')||{}).value||'').trim();db.pasMsg[eg]={txt:t,by:m.nom,pasId:m.id,date:T0(),ts:Date.now()};
  try{log('Message du Pasteur publié pour '+eg)}catch(e){}save();try{toast('🙏','Message publié','Visible dans l’espace des membres de '+eg,()=>{})}catch(e){}};
function decorDash(){
  if(typeof cur==='undefined'||cur!=='accueil'||!isIn())return;
  document.querySelectorAll('.v17rem').forEach(x=>x.remove());
  if(!isAdm()){
    document.querySelectorAll('.v15k.c').forEach(x=>x.remove());
    const cn=G('v15conn');if(cn){const c=cn.closest('.card');if(c)c.remove()}
  }
  const anchor=G('v17dsh')||G('v15dash');
  if(anchor&&!G('v26me')){const p=pastorCard();let pos=anchor;if(p){pos.insertAdjacentElement('afterend',p);pos=p}const c=personalCard();if(c)pos.insertAdjacentElement('afterend',c)}
}

/* ================= 2. ESPACE MEMBRE ================= */
const pastorOf=eg=>(db.users||[]).find(u=>u.role==='pasteur'&&!u.blocked&&N(u.eglise)===N(eg));
function pastoralHTML(m){
  const eg=m.egl||(db.eg&&db.eg.nom)||'';const p=pastorOf(eg);if(!p)return '';
  const msg=(db.pasMsg||{})[eg];const ok=msg&&msg.txt&&(msg.pasId===p.id||msg.by===p.nom);
  return `<div class="card v26pm" style="border-radius:20px;padding:16px;text-align:left"><h3 style="margin:0 0 6px">🙏 Message du Pasteur</h3><p style="margin:0 0 6px"><b>Pasteur de ${E(eg)} :</b> ${E(p.nom)}</p>${ok?`<p style="white-space:pre-wrap;margin:0">${E(msg.txt)}</p><small class=mut>${E(frd(msg.date))}</small>`:'<p class=mut style="margin:0">Pas de message pour le moment.</p>'}</div>`}
(function(){const o=window.memberHome;if(typeof o!=='function')return;
  window.memberHome=function(mid){const r=o.apply(this,arguments);try{
    const m=(db.membres||[]).find(x=>x.id===mid);const v=G('v17pv');
    if(v&&m){v.innerHTML=pastoralHTML(m);v.dataset.v26=1}
    else if(m){const hero=document.querySelector('#root .v16hero2');if(hero&&!G('v26pastor')){const d=document.createElement('div');d.id='v26pastor';d.innerHTML=pastoralHTML(m);hero.insertAdjacentElement('afterend',d)}}
  }catch(e){warn('portail',e)}return r}})();

/* ================= 3. PASTEURS : désactivation, retrait, archivage 72 h ================= */
const H72=72*3600*1000;
try{
  if(!MODS.some(m=>m[0]==='archusers')){MODS.push(['archusers','Archives utilisateurs']);if(Array.isArray(ALL)&&!ALL.includes('archusers'))ALL.push('archusers');
    const adm=GR.find(g=>g[0]==='Administration');if(adm){const i=adm[1].indexOf('users');adm[1].splice(i>=0?i+1:adm[1].length,0,'archusers')}IC.archusers='🗃️'}
}catch(e){warn('menu',e)}
function sweepPastors(){
  if(typeof db==='undefined'||!db||!Array.isArray(db.users))return;
  let ch=false;const now=Date.now();
  db.users.forEach(u=>{if(u.role!=='pasteur'||u.sup)return;if(u.blocked&&!u.blockedAt){u.blockedAt=now;ch=true}if(!u.blocked&&u.blockedAt){delete u.blockedAt;ch=true}});
  const old=db.users.filter(u=>u.role==='pasteur'&&!u.sup&&u.blocked&&u.blockedAt&&now-u.blockedAt>=H72);
  if(old.length){
    db.archUsers=Array.isArray(db.archUsers)?db.archUsers:[];
    old.forEach(u=>{db.archUsers.push({id:'au_'+now.toString(36)+Math.random().toString(36).slice(2,6),ts:now,date:T0(),nom:u.nom,login:u.login,eglise:u.eglise||'',motif:u.desactiveMotif||u.blockReason||'Remplacé / transféré / bloqué',remplacePar:u.remplacePar||'',blockedAt:u.blockedAt,
      user:Object.assign(clone(u),{pw:'(masqué)'}),historique:(db.logs||[]).filter(l=>l&&l.u===u.nom).slice(-300)})});
    db.users=db.users.filter(u=>!old.includes(u));
    try{log('Archives utilisateurs : '+old.map(u=>u.nom).join(', ')+' (72 h écoulées)')}catch(e){}
    ch=true}
  const m=MEv();if(m&&m.role==='pasteur'&&m.blocked){ch=true;try{save()}catch(e){}try{alert('Votre accès a été désactivé.');if(window.out)out()}catch(e){}}
  if(ch){try{save()}catch(e){}}
}
window.v26Sweep=sweepPastors;
window.v26React=function(id){if(!isAdm())return;const u=db.users.find(x=>x.id===id);if(!u)return;if(!confirm('Réactiver le compte de '+u.nom+' ?'))return;u.blocked=false;u.strikes=0;delete u.blockedAt;try{log('Pasteur réactivé : '+u.nom)}catch(e){}save();go('users')};
(function(){const o=V.users;if(typeof o!=='function')return;
  V.users=function(){const ru=db.users;let h;
    const off=ru.filter(u=>u.role==='pasteur'&&!u.sup&&u.blocked);
    try{db.users=ru.filter(u=>!off.includes(u));h=o.apply(this,arguments)}finally{db.users=ru}
    if(off.length&&isAdm()){const now=Date.now();
      h+=`<div class="card v26c"><h3>⏳ Pasteurs désactivés (archivés après 72 h)</h3><p class=mut>Ces comptes n’ont plus aucun accès et sont retirés de la liste active. Passé 72 h, ils sont déplacés dans « Archives utilisateurs ».</p>${off.map(u=>{const left=Math.max(0,Math.ceil((H72-(now-(u.blockedAt||now)))/3600000));return `<div class=v26r><b>${E(u.nom)}</b> — ${E(u.eglise||'—')} · ${E(u.desactiveMotif||u.blockReason||'désactivé')} · <small class=mut>archivage dans ${left} h</small> <button onclick="v26React('${u.id}')">Réactiver</button></div>`}).join('')}</div>`}
    return h}})();
V.archusers=function(){
  if(!isAdm())return '<div class=card><p class=err>⛔ Accès réservé à l’administrateur.</p></div>';
  const L=(db.archUsers||[]).slice().reverse();
  return `<div class=card><h3>🗃️ Archives utilisateurs</h3><p class=mut>Comptes de Pasteurs remplacés, transférés ou bloqués, archivés automatiquement 72 h après leur désactivation. Rien n’est perdu : le dossier et l’historique sont conservés.</p></div>
  ${L.length?`<div class=card><div class=tw><table class=v26tbl><tr><th>Nom<th>Église<th>Motif<th>Remplacé par<th>Archivé le<th></tr>${L.map(a=>`<tr><td>${E(a.nom)}<td>${E(a.eglise||'—')}<td>${E(a.motif)}<td>${E(a.remplacePar?((db.users||[]).find(x=>x.id===a.remplacePar)||{}).nom||'—':'—')}<td>${E(frd(a.date))}<td><button onclick="v26AuView('${a.id}')">👁 Consulter</button>`).join('')}</table></div></div>`:'<div class=card><p class=mut>Aucun compte archivé.</p></div>'}`};
window.v26AuView=function(id){const a=(db.archUsers||[]).find(x=>x.id===id);if(!a)return;const u=a.user||{};
  mk('v26au',`<div class=row><h3 style="margin:0">🗃️ ${E(a.nom)}</h3><button onclick="v26Close('v26au')">Fermer ✕</button></div><table class=v26tbl><tr><th>Identifiant<td>${E(a.login||'—')}<tr><th>Rôle<td>Pasteur<tr><th>Église<td>${E(a.eglise||'—')}<tr><th>Motif<td>${E(a.motif)}<tr><th>Désactivé le<td>${E(a.blockedAt?new Date(a.blockedAt).toLocaleString('fr-FR'):'—')}<tr><th>Archivé le<td>${E(frd(a.date))}<tr><th>Signature enregistrée<td>${u.sigImg?`<img src="${u.sigImg}" style="max-height:60px;background:#fff">`:'—'}</table><h4>Historique (${(a.historique||[]).length})</h4><div style="max-height:200px;overflow:auto">${(a.historique||[]).slice().reverse().map(l=>`<div class=v26r><small class=mut>${E(l.t||'')}</small> ${E(l.a||'')}</div>`).join('')||'<p class=mut>—</p>'}</div>`)};
function navFix(){if(!isAdm())return;const nav=G('nav');if(!nav||G('n_archusers'))return;const ref=nav.querySelector('#n_users')||nav.querySelector('#n_roles');if(!ref)return;
  const a=document.createElement('a');a.id='n_archusers';a.setAttribute('onclick',"go('archusers')");a.textContent=IC.archusers+' Archives utilisateurs';ref.insertAdjacentElement('afterend',a)}

/* ================= 7. MEMBRES TRANSFÉRÉS : archivage complet ================= */
function sweepMembers(){
  if(typeof db==='undefined'||!db||!Array.isArray(db.membres))return;
  db.archMembres=Array.isArray(db.archMembres)?db.archMembres:[];let ch=false;
  db.membres.forEach(m=>{
    if(m.statut!=='Transféré')return;
    if(db.archMembres.some(a=>a.mid===m.id))return;
    const nm=m.nom;
    const docs=(db.docs||[]).filter(d=>d&&(d.dep===nm||d.mb===nm||d.nm===nm)).map(d=>{const c=clone(d);c.att=(c.att||[]).map(x=>({name:x.name||x.n,type:x.type||''}));return c});
    const corr=(db.corr||[]).filter(x=>x&&(x.membre===nm||x.mb===nm)).map(x=>{const c=clone(x);delete c.att;return c});
    const logs=(db.logs||[]).filter(l=>l&&String(l.a||'').includes(nm)).slice(-300);
    const contrib=(db.entrees||[]).filter(e=>e&&e.pers===nm).map(clone);
    const bapt=(db.bapteme||[]).filter(b=>b&&N(b.nom)===N(nm)).map(clone);
    const dem=(db.statutDemandes||[]).filter(d=>d&&d.mid===m.id).map(clone);
    m.active=false;m.compteDesactive=true;m.desactiveLe=m.desactiveLe||T0();
    db.archMembres.push({id:'am_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),ts:Date.now(),date:T0(),mid:m.id,nom:nm,egl:m.egl||'',membre:Object.assign(clone(m),{pinh:'(masqué)'}),documents:docs,courriers:corr,historique:logs,contributions:contrib,baptemes:bapt,demandesStatut:dem,par:(MEv()||{}).nom||'Système'});
    try{log('Archives du Secrétariat : dossier complet de '+nm+' (transféré)')}catch(e){}ch=true});
  if(ch)try{save()}catch(e){}}
window.v26SweepM=sweepMembers;
function archMemCard(){
  let L=db.archMembres||[];try{const eg=curEgl();if(eg&&!(isAdm()&&!eg))L=L.filter(a=>N(a.egl)===N(eg))}catch(e){}
  L=L.slice().reverse();
  return `<div class="card v26c" id=v26am><h3>🗃️ Membres transférés — dossiers archivés</h3><p class=mut>Dossier complet, historique, documents et informations personnelles conservés après la désactivation du compte.</p>${L.length?`<div class=tw><table class=v26tbl><tr><th>Nom<th>Église<th>Archivé le<th>Documents<th></tr>${L.map(a=>`<tr><td>${E(a.nom)}<td>${E(a.egl||'—')}<td>${E(frd(a.date))}<td>${(a.documents||[]).length}<td><button onclick="v26AmView('${a.id}')">👁 Consulter</button> <button onclick="v26AmPrint('${a.id}')">🖨</button>`).join('')}</table></div>`:'<p class=mut>Aucun membre transféré archivé.</p>'}</div>`}
function amBody(a){const m=a.membre||{};const row=(k,v)=>`<tr><th style="width:36%">${k}</th><td>${v}</td></tr>`;
  const skip=new Set(['id','photo','pinh','active']);const info=Object.keys(m).filter(k=>!skip.has(k)&&m[k]!==''&&m[k]!=null&&typeof m[k]!=='object').map(k=>row(E(k),E(m[k]))).join('');
  return `${m.photo?`<img src="${m.photo}" style="max-height:90px;border-radius:8px">`:''}<h4>Informations personnelles</h4><table class=v26tbl>${info}</table>
  <h4>Documents (${(a.documents||[]).length})</h4>${(a.documents||[]).map(d=>`<div class=v26r>${E(d.ref||'')} — ${E(d.objet||d.type||'')} <small class=mut>${E(d.st||'')} ${E(frd(d.date))}</small></div>`).join('')||'<p class=mut>—</p>'}
  <h4>Courriers (${(a.courriers||[]).length})</h4>${(a.courriers||[]).map(d=>`<div class=v26r>${E(d.type||'')} — ${E(d.objet||'')} <small class=mut>${E(d.st||'')}</small></div>`).join('')||'<p class=mut>—</p>'}
  <h4>Contributions (${(a.contributions||[]).length})</h4>${(a.contributions||[]).map(e=>`<div class=v26r>${E(frd(e.date))} — ${E(e.type||'')} : ${E(e.montant)} ${E(e.dev||'')}</div>`).join('')||'<p class=mut>—</p>'}
  <h4>Baptême</h4>${(a.baptemes||[]).map(b=>`<div class=v26r>${E(frd(b.date))} — ${E(b.egl||b.eglise||'')} ${E(b.pasteur||'')}</div>`).join('')||'<p class=mut>—</p>'}
  <h4>Historique (${(a.historique||[]).length})</h4>${(a.historique||[]).slice().reverse().map(l=>`<div class=v26r><small class=mut>${E(l.t||'')}</small> ${E(l.a||'')}</div>`).join('')||'<p class=mut>—</p>'}`}
window.v26AmView=function(id){const a=(db.archMembres||[]).find(x=>x.id===id);if(!a)return;mk('v26amv',`<div class=row><h3 style="margin:0">🗃️ ${E(a.nom)} — dossier archivé</h3><button onclick="v26Close('v26amv')">Fermer ✕</button></div>${amBody(a)}<div class=row><button class=pri onclick="v26AmPrint('${a.id}')">🖨 Imprimer</button></div>`,760)};
window.v26AmPrint=function(id){const a=(db.archMembres||[]).find(x=>x.id===id);if(!a)return;doPrint(`<h3>Archives du Secrétariat — dossier de ${E(a.nom)}</h3>${printBy()}${amBody(a)}`)};
['archives'].forEach(n=>{const o=V[n];if(typeof o!=='function')return;V[n]=function(){try{sweepMembers()}catch(e){}const h=o.apply(this,arguments);return h+archMemCard()}});

/* ================= 6. SIGNATURE MANUSCRITE DU PASTEUR ================= */
const isPas=()=>{const m=MEv();return !!(m&&m.role==='pasteur')};
function saveSig(png){const m=MEv();if(!m)return;m.sigImg=png;m.sigDate=T0();const u=(db.users||[]).find(x=>x.id===m.id);if(u){u.sigImg=png;u.sigDate=m.sigDate}try{log('Signature manuscrite du Pasteur enregistrée')}catch(e){}save()}
window.v26SigAsk=function(cb,force){
  const m=MEv();if(!m)return;
  if(m.sigImg&&!force){cb&&cb();return}
  window.__v26cb=cb;
  mk('v26sg',`<div class=row><h3 style="margin:0">✍️ Signature manuscrite du Pasteur</h3><button onclick="v26Close('v26sg')">Fermer ✕</button></div><p class=mut>Tracez votre signature. Elle sera <b>conservée</b> et utilisée automatiquement pour vos prochaines validations.</p><canvas id=v26sgc class=v25cv width=520 height=170 style="width:100%;max-width:520px;border:1px dashed #667;background:#fff;touch-action:none;border-radius:6px"></canvas><div class=row><button onclick="(function(){var c=document.getElementById('v26sgc');c.getContext('2d').clearRect(0,0,c.width,c.height);c.dataset.drawn=''})()">Effacer</button><button class=pri onclick="v26SigOk()">✅ Enregistrer et continuer</button></div>`,580)};
window.v26SigOk=function(){const c=G('v26sgc');if(!c||c.dataset.drawn!=='1')return alert('Veuillez tracer votre signature.');saveSig(c.toDataURL('image/png'));v26Close('v26sg');const cb=window.__v26cb;window.__v26cb=null;if(cb)cb()};
/* validation de document par le Pasteur (circuit courrier) */
(function(){const o=window.dc;if(typeof o!=='function')return;
  window.dc=function(id,a){
    if(a==='ok'&&isPas()){const self=this,args=arguments;
      return window.v26SigAsk(function(){const oa=window.askInput;window.askInput=function(t,msg,def,cb){if(t==='Validation pastorale')return cb(MEv().nom);return oa.apply(this,arguments)};
        try{o.apply(self,args)}finally{window.askInput=oa}
        const d=(db.docs||[]).find(x=>x.id===id);if(d&&d.st==='Validé'){d.sigImg=MEv().sigImg;d.sigPar=MEv().nom;d.sigDate=T0();try{save()}catch(e){}}})}
    return o.apply(this,arguments)}})();
/* impression d'un document : signature du Pasteur */
(function(){const o=window.pr;if(typeof o!=='function')return;
  window.pr=function(id){const d=(db.docs||[]).find(x=>x.id===id);const op=window.printDoc;
    if(d&&d.sigImg){window.printDoc=function(h){window.printDoc=op;return op(h+`<div style="margin-top:14px"><b>Signature manuscrite du Pasteur ${E(d.sigPar||d.pas||'')} :</b><br><img src="${d.sigImg}" style="max-height:70px;background:#fff"></div>`)}}
    try{return o.apply(this,arguments)}finally{window.printDoc=op}}})();
/* sorties : signature du Pasteur appliquée automatiquement */
(function(){const o=window.sigModal;if(typeof o!=='function')return;
  window.sigModal=function(x,cb){const m=MEv();
    if(m&&m.role==='pasteur'&&m.sigImg&&x&&x.dest==='pasteur'){return cb({pasteur:{nom:m.nom,data:m.sigImg}})}
    const r=o.apply(this,arguments);
    try{if(m&&m.role==='pasteur'){const nm=G('sigNameP');if(nm&&!nm.value)nm.value=m.nom;const c=G('sigP');if(c&&m.sigImg){const im=new Image();im.onload=()=>{c.getContext('2d').drawImage(im,0,0,c.width,c.height)};im.src=m.sigImg}}}catch(e){}
    return r}})();
(function(){const o=window.sigOk131;if(typeof o!=='function')return;
  window.sigOk131=function(){const m=MEv();try{if(m&&m.role==='pasteur'&&!m.sigImg){const c=G('sigP');if(c){const t=document.createElement('canvas');t.width=c.width;t.height=c.height;if(c.toDataURL()!==t.toDataURL())saveSig(c.toDataURL('image/png'))}}}catch(e){}return o.apply(this,arguments)}})();
/* biens : approbation du Pasteur */
(function(){const o=window.bienPas;if(typeof o!=='function')return;
  window.bienPas=function(id,ok){if(ok&&isPas()){const self=this,args=arguments;return window.v26SigAsk(function(){o.apply(self,args);const x=(db.biens||[]).find(b=>b.id===id);if(x){x.pasSig=MEv().sigImg;x.pasSigDate=T0();try{save()}catch(e){}}})}return o.apply(this,arguments)}})();
/* autres validations pastorales (askInput « signature ») */
(function(){const o=window.askInput;if(typeof o!=='function')return;
  window.askInput=function(t,msg,def,cb){
    if(isPas()&&/validation pastorale|autorisation pastorale|signature pastorale/i.test(String(t))){return window.v26SigAsk(function(){cb(MEv().nom)})}
    return o.apply(this,arguments)}})();
/* carte « Ma signature » */
function sigCard(){const m=MEv();if(!m||m.role!=='pasteur'||G('v26sgcard'))return;
  const c=document.createElement('div');c.id='v26sgcard';c.className='card v26c';
  c.innerHTML=`<h3>✍️ Ma signature manuscrite</h3>${m.sigImg?`<img src="${m.sigImg}" alt="Signature" style="max-height:70px;background:#fff;border:1px solid #ccc;border-radius:6px"><p class=mut><small>Enregistrée le ${E(frd(m.sigDate))} — utilisée automatiquement pour vos validations.</small></p>`:'<p class=mut>Aucune signature enregistrée. Elle vous sera demandée une seule fois à votre prochaine validation.</p>'}<button onclick="v26SigAsk(function(){go('accueil')},true)">${m.sigImg?'Refaire ma signature':'Enregistrer ma signature'}</button>`;
  const a=G('v26pm')||G('v26me')||G('v15dash');if(a)a.insertAdjacentElement('afterend',c)}

/* ================= 4. ESPACES FÉDÉRATION / UCO ================= */
window.__v26space='fed';
(function(){const o=window.adminSpaceUI;if(typeof o!=='function')return;
  window.adminSpaceUI=function(pre){const r=o.apply(this,arguments);try{
    const uco=pre==='UCO';window.__v26space=uco?'uco':'fed';
    const card=document.querySelector('#root .admc');if(!card)return r;
    const h=G('fa_fed');if(h&&h.tagName==='SELECT'){[...h.options].forEach(o=>{const isU=window.fedKind?fedKind(o.value)==='union':o.value==='UCO';if(uco?!isU:isU)o.remove()});
      if(uco&&![...h.options].some(o=>o.value==='UCO')){const o=document.createElement('option');o.value='UCO';o.textContent='UCO';h.insertBefore(o,h.firstChild)}
      const want=uco?'UCO':pre;if(want&&[...h.options].some(o=>o.value===want))h.value=want;else if(h.options.length)h.selectedIndex=0}
    const hd=card.querySelector('h2');if(hd)hd.textContent=uco?'🏢 Espace UCO':'🏛️ Espace Fédération';
    const p=card.querySelector('.admhd p');if(p)p.textContent=uco?'Accès réservé au Président UCO et aux responsables autorisés.':'Accès réservé au Président de Fédération et aux responsables autorisés.';
    if(!G('v26sp')){const d=document.createElement('div');d.id='v26sp';d.className='v26sp';d.innerHTML=`<button class="${uco?'':'pri'}" onclick="adminSpaceUI('ACO')">🏛️ Espace Fédération</button><button class="${uco?'pri':''}" onclick="adminSpaceUI('UCO')">🏢 Espace UCO</button>`;card.insertBefore(d,card.firstChild)}
    const st=card.querySelector('.card[style*="margin:10px 0"]');if(st&&uco)st.remove();
  }catch(e){warn('espaces',e)}return r}})();
(function(){const o=window.fedAdminLogin;if(typeof o!=='function')return;
  window.fedAdminLogin=function(){const fed=(G('fa_fed')||{}).value,sp=window.__v26space,er=G('fa_err');
    if(sp==='fed'&&(fed==='UCO'||(window.fedKind&&fedKind(fed)==='union'))){if(er)er.textContent='Cet accès est l’Espace Fédération. Pour l’UCO, ouvrez l’Espace UCO.';return}
    if(sp==='uco'&&fed!=='UCO'&&!(window.fedKind&&fedKind(fed)==='union')){if(er)er.textContent='Cet accès est l’Espace UCO. Pour une fédération, ouvrez l’Espace Fédération.';return}
    return o.apply(this,arguments)}})();
function fixTitle(){const s=window._fedSession;const h=document.querySelector('header.admh h1');if(!h)return;
  const t=s&&s.fed==='UCO'?'Espace UCO':(s&&s.fed?'Espace Fédération':null);if(t&&h.textContent!==t)h.textContent=t}
/* impression par période */
const PER=[[1,'1 mois'],[3,'3 mois'],[6,'6 mois'],[12,'Annuel']];
const addM=(d,n)=>{const x=new Date(d+'T12:00:00');x.setMonth(x.getMonth()-n);return x.toISOString().slice(0,10)};
window.v26RepPeriod=function(n){const a=G('qfrom'),b=G('qto');if(!a||!b)return;b.value=T0();a.value=addM(b.value,n);
  try{fedQueryReport()}catch(e){return alert('Rapport indisponible : '+e.message)}setTimeout(()=>{try{printFedReport()}catch(e){alert('Impression impossible : '+e.message)}},150)};
function perBtns(fn,cls){return PER.map(([n,l])=>`<button type=button class="${cls||''}" onclick="${fn}(${n})">🖨 ${l}</button>`).join('')}
function injectPer(){
  const t=document.querySelector('.fed-report-tools');
  if(t&&!G('v26per')){const d=document.createElement('div');d.id='v26per';d.className='v26tb';d.innerHTML='<b>🖨 Imprimer par période :</b>'+perBtns('v26RepPeriod');t.insertAdjacentElement('afterend',d)}
  const pubs=[...document.querySelectorAll('#root .card h3')].find(h=>h.textContent.trim()==='Publications');
  if(pubs&&!G('v26annper')){const d=document.createElement('div');d.id='v26annper';d.className='v26tb';
    d.innerHTML=`<select id=v26at><option value="all">Annonces et publications</option><option value="Annonce">Annonces</option><option value="Communiqué">Publications (communiqués)</option></select>`+perBtns('v26AnnPrint');pubs.insertAdjacentElement('afterend',d)}}
window.v26AnnPrint=function(n){const k=(G('v26at')||{}).value||'all',to=T0(),from=addM(to,n);const s=window._fedSession;let feds=[];
  try{const fm=window.fedMe&&fedMe();feds=s&&s.fed==='UCO'?null:[(s&&s.fed)||(fm&&fm.fed)||'ACO']}catch(e){feds=null}
  let L=(db.fedAnn||[]).filter(a=>a&&(k==='all'||a.type===k)&&String(a.date||'')>=from&&String(a.date||'')<=to&&(!feds||feds.some(f=>N(f)===N(a.fed))||N(a.fed)==='uco')).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  if(!L.length)return alert('Aucune publication sur cette période.');
  let head='';try{head=window.rptHead({org:'<b>Mission Évangélique des Adventistes du Septième Jours</b>'})}catch(e){}
  doPrint(`${head}<h3>${k==='Annonce'?'Annonces':k==='Communiqué'?'Publications (communiqués)':'Annonces et publications'} de la fédération</h3><p>Période : du ${E(frd(from))} au ${E(frd(to))} — ${L.length} élément(s)</p>${printBy()}${L.map(a=>`<div style="margin:10px 0;padding-bottom:8px;border-bottom:1px solid #bbb"><b>${E(a.type)} · ${E(a.fed)} — ${E(a.titre)}</b> <small>${E(frd(a.date))}</small><p style="white-space:pre-wrap">${E(a.txt)}</p></div>`).join('')}`)};

/* ================= 5. CONSULTATION Église / Fédération / District ================= */
try{if(typeof EF!=='undefined'&&Array.isArray(EF)&&!EF.some(f=>f[0]==='district')){const i=EF.findIndex(f=>f[0]==='federation');EF.splice(i>=0?i+1:2,0,['district','District'])}}catch(e){warn('EF',e)}
const distOf=n=>{const e=(db.eglises||[]).find(x=>N(x.nom)===N(n));return e&&e.district?String(e.district).trim():''};
window.__v26cons={mode:'fed',egl:'',district:''};
window.v26Scope=function(fed){
  let base=[];try{base=window.fedChurches(fed)||[]}catch(e){}
  const c=window.__v26cons||{};
  if(c.mode==='eglise'&&c.egl)return base.filter(x=>N(x)===N(c.egl));
  if(c.mode==='district'&&c.district)return base.filter(x=>N(distOf(x))===N(c.district));
  return base};
function selFed(){const v=(G('qfed')||{}).value||(window._fedSession&&window._fedSession.fed)||'ACO';return v}
function allowedChurches(){const v=selFed();let L=[];try{L=window.fedChurches(v)}catch(e){}return L}
window.v26ConsRender=function(){
  const c=window.__v26cons,L=allowedChurches();
  const dist=[...new Set(L.map(distOf).filter(Boolean))].sort();
  const w=G('v26consBody');if(!w)return;
  w.innerHTML=`<div class=v26tb><label><input type=radio name=v26m value=fed ${c.mode==='fed'?'checked':''} onchange="v26ConsSet('mode','fed')"> Par Fédération</label><label><input type=radio name=v26m value=eglise ${c.mode==='eglise'?'checked':''} onchange="v26ConsSet('mode','eglise')"> Par Église</label><label><input type=radio name=v26m value=district ${c.mode==='district'?'checked':''} onchange="v26ConsSet('mode','district')"> Par District</label></div>
  ${c.mode==='eglise'?`<select onchange="v26ConsSet('egl',this.value)"><option value="">-- Choisir une église --</option>${L.map(x=>`<option${N(x)===N(c.egl)?' selected':''}>${E(x)}</option>`).join('')}</select><p class=mut><small>Affiche uniquement les données de l’église sélectionnée.</small></p>`:''}
  ${c.mode==='district'?`<select onchange="v26ConsSet('district',this.value)"><option value="">-- Choisir un district --</option>${dist.map(x=>`<option${N(x)===N(c.district)?' selected':''}>${E(x)}</option>`).join('')}</select><p class=mut><small>${dist.length?'Affiche toutes les églises du district sélectionné.':'Aucun district défini : renseignez le champ « District » dans la fiche de chaque église.'}</small></p>`:''}
  ${c.mode==='fed'?'<p class=mut><small>Affiche toutes les églises appartenant à la fédération choisie ci-dessus.</small></p>':''}`};
window.v26ConsSet=function(k,v){const c=window.__v26cons;c[k]=v;if(k==='mode'){c.egl='';c.district=''}window.v26ConsRender()};
function injectCons(){
  const sel=G('qfed');if(!sel||G('v26cons'))return;
  const d=document.createElement('div');d.id='v26cons';d.className='card v26c';d.innerHTML='<h3>🔎 Consultation</h3><div id=v26consBody></div>';
  const card=sel.closest('.card');if(card)card.insertAdjacentElement('afterend',d);else sel.insertAdjacentElement('afterend',d);
  sel.addEventListener('change',()=>{window.__v26cons.egl='';window.__v26cons.district='';window.v26ConsRender()});
  window.v26ConsRender()}
function consNote(){const out=G('fedPrint');if(!out||out.dataset.v26)return;out.dataset.v26=1;const c=window.__v26cons||{};
  const t=c.mode==='eglise'&&c.egl?'Consultation par église : '+c.egl:c.mode==='district'&&c.district?'Consultation par district : '+c.district:'Consultation par fédération';
  const p=document.createElement('p');p.innerHTML='<b>'+E(t)+'</b>';const h=out.querySelector('h3');if(h)h.insertAdjacentElement('afterend',p)}

/* ================= boucle de décoration ================= */
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{if(tmr)return;tmr=setTimeout(()=>{tmr=null;dec()},120)});
function observe(){if(document.body)obs.observe(document.body,{childList:true,subtree:true})}
function dec(){if(busy)return;busy=true;obs.disconnect();
  try{[decorDash,sigCard,navFix,fixTitle,injectPer,injectCons,consNote].forEach(f=>{try{f()}catch(e){warn(f.name,e)}})}finally{observe();busy=false}}
observe();setTimeout(dec,300);
setInterval(()=>{try{sweepPastors();sweepMembers()}catch(e){warn('sweep',e)}},60000);
setTimeout(()=>{try{sweepPastors();sweepMembers()}catch(e){warn('sweep',e)}},1500);
})();

