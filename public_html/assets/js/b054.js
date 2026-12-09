
/* =====================================================================
   GEGISS V1.30 — tableau de bord par profil, cartes, espace administratif, comité, contacts,
   anciennat, transferts, messagerie inter-églises, signalement de problème
   ===================================================================== */
(function(){'use strict';
if(window.__v30)return;window.__v30=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const warn=(a,e)=>{try{console.warn('V1.30',a,e)}catch(x){}};
const ME=()=>{try{return me}catch(e){return null}};
const role=()=>{const m=ME();return m?String(m.role||''):''};
const isAdm=()=>role()==='admin';const isSup=()=>{const m=ME();return !!(m&&m.sup)};
const isSec=()=>role()==='secretaire',isPas=()=>role()==='pasteur';
const AR=k=>{db[k]=Array.isArray(db[k])?db[k]:[];return db[k]};
const T0=()=>new Date().toISOString().slice(0,10);
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const NID=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const FMx=()=>{try{return window.fedMe&&fedMe()}catch(e){return null}};
const frd=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?m[3]+'/'+m[2]+'/'+m[1]:(d||'')};
const css=document.createElement('style');css.textContent=`
#grap,#gmh{display:none!important}
.v30t{width:100%;border-collapse:collapse}.v30t td,.v30t th{padding:5px 7px;border-bottom:1px solid var(--bd,#e3e8ec);text-align:left;vertical-align:top}
.v30r{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}.v30r>div{flex:1 1 150px}
.v30m{border-radius:10px;padding:6px 10px;margin:5px 0;background:#eef1f4;color:#16252f;max-width:88%}.v30m.me{background:#d8f0d2;margin-left:auto}
.v30ov{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px}
`;document.head.appendChild(css);
const modal=(id,html)=>{const o=G(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.className='v30ov';b.innerHTML='<div class=card style="width:min(560px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff);color:var(--ink,#16252f)">'+html+'</div>';document.body.appendChild(b)};
window.v30Close=id=>{const x=G(id);if(x)x.remove()};
function regMod(k,label,icon,grp,access){
  try{if(!MODS.some(m=>m[0]===k)){MODS.push([k,label]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);const g=GR.find(x=>x[0]===grp)||GR[1];if(g&&!g[1].includes(k))g[1].push(k);IC[k]=icon}}catch(e){warn('reg '+k,e)}
  const c=window.can;if(typeof c==='function'&&!c['__v30'+k]){const w=function(m){if(m===k){try{return !!(ME()&&access())}catch(e){return false}}return c.apply(this,arguments)};w['__v30'+k]=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}}

/* ---------------- 1. TABLEAU DE BORD : profils ---------------- */
function dashClean(){try{
  const admin=isAdm()||isSup();
  document.querySelectorAll('#main .card,#main .v15dash > div,#main .kpi').forEach(c=>{
    const t=(c.querySelector('h4,h3,small,b')||c).textContent||'';
    const hd=x=>{if(!x)return;if(!x.dataset.v30h)x.dataset.v30h=1;if(x.style.display!=='none')x.style.display='none'};
    if(/Rappels de la semaine/i.test(t))hd(c);
    if(!admin&&/Connectés maintenant|Utilisateurs connectés/i.test((c.textContent||'').slice(0,60)))hd(c)});
  if(!admin){const d=G('v15conn');if(d)hd(d.closest('.card'));const p=G('pr');if(p)hd(p.closest('.card'))}
}catch(e){warn('dash',e)}}
setInterval(dashClean,600);


/* ---------------- 3. Impression des cartes de membre ---------------- */
const cardOK=()=>isAdm()||isSup()||(isSec()&&!!(db.cardAuth&&db.cardAuth.sec));
window.v30CardPrint=function(mid){if(!cardOK())return alert('⛔ L’impression des cartes est réservée au Superadmin, à l’Administrateur et au Secrétaire autorisé par le Superadmin.');
  const m=(db.membres||[]).find(x=>x.id===mid);AR('cardPrints').push({id:NID('cp'),mid,nom:m?m.nom:'',egl:m?m.egl:'',by:(ME()||{}).nom||'',role:role(),ts:Date.now(),date:T0()});try{save()}catch(e){}window.print()};
function cardGuard(){try{document.querySelectorAll('button[onclick="print()"]').forEach(b=>{
  const box=b.closest('.card,div[style*="fixed"],.gqmodal,#gqm')||b.parentElement;if(!box||!box.querySelector('#gcard')&&!(G('gcard')&&box.contains(G('gcard'))))return;
  const mid=(box.querySelector('[onclick^="gqRegen"]')||{getAttribute:()=>''}).getAttribute('onclick').replace(/^gqRegen\('|'\)$/g,'');
  if(cardOK()&&mid){b.setAttribute('onclick',"v30CardPrint('"+mid+"')")}else{b.remove();if(!box.querySelector('.v30np')){const n=document.createElement('p');n.className='mut v30np';n.innerHTML='<small>🔒 Impression de la carte réservée au Superadmin, à l’Administrateur et au Secrétaire autorisé.</small>';box.appendChild(n)}}})}catch(e){warn('card',e)}}
setInterval(cardGuard,400);

/* ---------------- 4. Espace Administratif (libellé) + Membres par église (secrétaires fédéraux / union / UCO) ---------------- */
const STAT=[['Membre','Actifs'],['Inactif','Inactifs'],['Radié','Radiés'],['Censuré','Censurés'],['Transféré','Transférés'],['Témoignage','Témoignage']];
function scopeChurches(){const m=new Map();const put=e=>{const n=e&&(e.nom||e.eglise);if(n&&!m.has(nz(n)))m.set(nz(n),{nom:n,fed:String((e.federation||e.fed)||'').trim()})};
  (db.eglises||[]).forEach(put);try{put(db.eg)}catch(e){}(db.membres||[]).forEach(x=>{if(x&&x.egl&&!m.has(nz(x.egl)))m.set(nz(x.egl),{nom:x.egl,fed:''})});
  let L=[...m.values()];const f=FMx();if(f&&f.fed&&f.fed!=='UCO'&&f.fed!=='ACOMIKIN')L=L.filter(c=>nz(c.fed)===nz(f.fed));else if(f&&f.fed==='ACOMIKIN')L=L.filter(c=>['aco','mikin'].includes(nz(c.fed)));return L}
const MS={q:'',st:new Set(STAT.map(s=>s[0]))};
function mbHTML(){const q=nz(MS.q);if(!q)return '<p class=mut>Tapez le nom d’une église pour afficher ses membres.</p>';
  const L=scopeChurches().filter(c=>nz(c.nom).includes(q));if(!L.length)return '<p class=mut>Aucune église trouvée.</p>';
  return L.map(c=>{const ms=(db.membres||[]).filter(m=>nz(m.egl)===nz(c.nom)&&MS.st.has(m.statut||'Membre'));
    const cnt=STAT.map(s=>`${s[1]} : <b>${(db.membres||[]).filter(m=>nz(m.egl)===nz(c.nom)&&(m.statut||'Membre')===s[0]).length}</b>`).join(' · ');
    return `<h4 style="margin:10px 0 2px">⛪ ${E(c.nom)} <small class=mut>${E(c.fed)}</small></h4><small class=mut>${cnt}</small>
    <table class=v30t><tr><th>Nom<th>Sexe<th>Catégorie<th>Statut</tr>${ms.length?ms.map(m=>`<tr><td>${E(m.nom)}<td>${E(m.sexe||'')}<td>${E(m.categorie||'')}<td>${E(m.statut||'Membre')}`).join(''):'<tr><td colspan=4 class=mut>Aucun membre pour ces statuts.</td></tr>'}</table>`}).join('')}
function mbRender(){const o=G('v30mbOut');if(o)o.innerHTML=mbHTML()}
window.v30MbQ=v=>{MS.q=v;mbRender()};
window.v30MbSt=(k,on)=>{on?MS.st.add(k):MS.st.delete(k);mbRender()};
window.v30MbPrint=()=>{try{const o=G('v30mbOut');if(o&&window.printDoc)printDoc('<h2>Liste des membres par église</h2>'+o.innerHTML)}catch(e){}};
function injectMb(){try{
  const out=G('fedOut');if(!out||G('v30mb'))return;
  const r=FMx();if(r&&window.fedOK&&!window.fedOK('bdd','view'))return;
  const c=document.createElement('div');c.id='v30mb';c.className='card';
  c.innerHTML=`<h3>👥 Membres par église</h3><p class=mut>Recherchez une église : ses membres actifs, inactifs, radiés, censurés, transférés et en témoignage s’affichent. Vous pouvez imprimer la liste.</p>
   <input id=v30mbq list=v30mbdl placeholder="🔍 Nom de l’église…" oninput="v30MbQ(this.value)"><datalist id=v30mbdl>${scopeChurches().map(c=>`<option value="${E(c.nom)}">`).join('')}</datalist>
   <div class=perm style="margin:6px 0">${STAT.map(s=>`<label class=ck><input type=checkbox checked onchange="v30MbSt('${s[0]}',this.checked)"> ${s[1]}</label>`).join('')}</div>
   <button type=button onclick="v30MbPrint()">🖨️ Imprimer</button><div id=v30mbOut>${mbHTML()}</div>`;
  out.parentNode.insertBefore(c,G('v29st')||out)}catch(e){warn('mb',e)}}
function relabelBdd(){try{const h=[...document.querySelectorAll('#root h2')].find(x=>/Interroger la BDD/.test(x.textContent));
  if(h){const f=(window._fedSession&&window._fedSession.fed)||'ACO';const q=G('qfed');const sel=q&&q.value&&q.value!=='ALL'?q.value:f;const nm=sel==='ACOMIKIN'||sel==='ALL'?'ACO / MIKIN':sel;h.textContent='🏛️ Espace Administratif '+nm}
  document.querySelectorAll('#root button').forEach(b=>{if(/Interroger la BDD/.test(b.textContent))b.textContent=b.textContent.replace('Interroger la BDD','Espace Administratif')})}catch(e){}}
setInterval(()=>{injectMb();relabelBdd()},600);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='qfed')setTimeout(relabelBdd,50)});

/* ---------------- 5. À propos : signaler un problème ---------------- */
(function(){const o=V.apropos;if(typeof o!=='function')return;
  V.apropos=function(){const r=o.apply(this,arguments);try{if(typeof r!=='string')return r;
    let h=`<div class=card id=v30sig><h3>🛠️ Signaler un problème</h3><p class=mut>Dites-nous ce qui ne va pas.</p><label>Décrivez le problème</label><textarea id=v30pb rows=4 maxlength=1500></textarea><label>E-mail ou numéro de téléphone</label><input id=v30pc maxlength=80><div class=row style="margin-top:8px"><button class=pri type=button onclick="v30Report()">Enregistrer votre requête</button></div><p id=v30pe class=mut></p></div>`;
    if(isAdm()||isSup()){const L=(db.problemes||[]).slice().reverse();h+=`<div class=card><h3>📥 Requêtes reçues (${L.length})</h3>${L.length?L.slice(0,30).map(x=>`<div class=ev><small class=mut>${E(frd(x.date))} — ${E(x.contact)} ${x.par?'· '+E(x.par):''}</small><p style="white-space:pre-wrap;margin:3px 0">${E(x.txt)}</p><button type=button onclick="v30RepDel('${E(x.id)}')">🗑</button></div>`).join(''):'<p class=mut>Aucune requête.</p>'}</div>`}
    return r+h}catch(e){warn('apropos',e)}return r}})();
window.v30Report=function(){const t=((G('v30pb')||{}).value||'').trim(),c=((G('v30pc')||{}).value||'').trim(),m=G('v30pe');
  if(t.length<5||!c){if(m)m.textContent='Décrivez le problème et indiquez un e-mail ou un numéro de téléphone.';return}
  AR('problemes').push({id:NID('pb'),txt:t.slice(0,1500),contact:c.slice(0,80),date:T0(),ts:Date.now(),par:(ME()||{}).nom||''});try{log('Problème signalé')}catch(e){}save();
  G('v30pb').value='';G('v30pc').value='';if(m)m.textContent='✅ Votre requête est enregistrée. Merci.'};
window.v30RepDel=function(id){if(!(isAdm()||isSup()))return;db.problemes=AR('problemes').filter(x=>x.id!==id);save();go('apropos')};

/* ---------------- 6. En-têtes : « Groupe local de … » ---------------- */
function grpOf(){try{const eg=EG();const e=(db.eglises||[]).find(x=>nz(x.nom)===nz(eg))||(db.eg&&nz(db.eg.nom)===nz(eg)?db.eg:null);return e&&e.groupe?String(e.groupe).trim():''}catch(x){return ''}}
function grpFix(h){try{const g=grpOf();if(!g||typeof h!=='string')return h;return h.replace(/Église locale de [^<]*/g,'Groupe local de '+E(g))}catch(e){return h}}
['rptHead','printDoc'].forEach(n=>{const f=window[n];if(typeof f!=='function')return;window[n]=function(){const a=[...arguments];if(n==='printDoc'&&typeof a[0]==='string')a[0]=grpFix(a[0]);const r=f.apply(this,a);return n==='rptHead'?grpFix(r):r}});

/* ---------------- 7. Responsable fédéral : Fonction ---------------- */
const FONC=['Président','Secrétaire','Trésorier','Départementaire','Autre'];
function presetRights(fn){const cbs=[...document.querySelectorAll('.fed_act')];if(!cbs.length)return;
  cbs.forEach(c=>{const t=c.dataset.task,a=c.dataset.act;let on=false;
    if(fn==='Président')on=true;
    else if(fn==='Secrétaire')on=a==='view'||(a!=='delete'&&['courrier','rapport','bdd','impression','plan_action','dept_chat'].includes(t));
    else if(fn==='Trésorier')on=a==='view'||(a!=='delete'&&['rapport','statistiques','graphiques','impression'].includes(t));
    else if(fn==='Départementaire')on=['plan_action','plan_action_print','dept_chat','biens_audit'].includes(t)&&(a==='view'||(t==='dept_chat'&&a==='add'));
    else return;c.checked=on})}
(function(){const o=window.frmFedResp;if(typeof o!=='function')return;
  window.frmFedResp=function(id){const r=o.apply(this,arguments);try{
    const nom=G('fr_nom');if(!nom||G('fr_fn'))return r;const role0=((G('fr_role')||{}).value||'');
    const lab=[...document.querySelectorAll('#main label')].find(l=>/Nom du responsable/.test(l.textContent));
    const cur=FONC.find(f=>nz(role0).includes(nz(f)))||'Autre';
    const w=document.createElement('div');w.innerHTML=`<label>Fonction</label><select id=fr_fn>${FONC.map(f=>`<option${f===cur?' selected':''}>${f}</option>`).join('')}</select><p class=mut id=fr_fnh style="margin:2px 0"><small>Président : droits complets. Secrétaire / Trésorier : droits étendus sans suppression. Départementaire : accès limité à son département (choisissez-le plus bas).</small></p>`;
    if(lab)lab.parentNode.insertBefore(w,lab);while(w.firstChild&&lab)lab.parentNode.insertBefore(w.firstChild,lab);
    const sel=G('fr_fn');sel.onchange=()=>{const f=sel.value;const ro=G('fr_role');if(ro&&f!=='Autre')ro.value=f==='Départementaire'?'Départementaire':'Responsable fédéral — '+f;
      const d=G('fr_dept');if(f!=='Départementaire'&&d)d.value='';presetRights(f)};
    if(!id)sel.onchange()}catch(e){warn('fn',e)}return r}})();
(function(){const o=window.svFedResp;if(typeof o!=='function')return;
  window.svFedResp=function(id){const f=(G('fr_fn')||{}).value;if(f==='Départementaire'&&!((G('fr_dept')||{}).value)){const e=G('fr_err');if(e)e.textContent='Choisissez le département pour un Départementaire.';return}return o.apply(this,arguments)}})();

/* ---------------- 8. Transferts : anti-doublon + « Transfert traité » ---------------- */
(function(){const o=window.trfActivate;if(typeof o!=='function')return;const busy=new Set();
  window.trfActivate=async function(d){if(!d)return;if((d.trf&&d.trf.activatedAt)||d.st==='Archivé')return alert('Ce transfert est déjà activé : toute réactivation est impossible.');
    if(busy.has(d.id))return;busy.add(d.id);try{return await o.apply(this,arguments)}finally{busy.delete(d.id)}}})();
window.v30Traite=function(id){if(!isSec()&&!isPas()&&!isAdm())return;const d=(db.docs||[]).find(x=>x.id===id);if(!d||!d.trf)return;if(d.trf.traite)return;
  if(!confirm('Confirmer : dossier reçu et validé. Le transfert passera au statut « Transfert traité ».'))return;
  d.trf.traite={at:Date.now(),date:T0(),par:(ME()||{}).nom||'',egl:EG()};try{log('Transfert traité : '+d.trf.mb+' ← '+d.egl)}catch(e){}save();go('secretariat')};
(function(){const o=V.secretariat;if(typeof o!=='function')return;
  V.secretariat=function(){let h=o.apply(this,arguments);try{if(typeof h!=='string')return h;
    const eg=EG();const L=(db.docs||[]).filter(d=>d.trf&&(d.st==='Archivé')&&d.trf.activatedAt&&nz(d.destE||d.trf.dest)===nz(eg)&&nz(d.egl)!==nz(eg));
    const Lo=(db.docs||[]).filter(d=>d.trf&&d.trf.traite&&nz(d.egl)===nz(eg));
    if(L.length||Lo.length)h=`<div class=card id=v30tr><h3>📥 Transferts reçus</h3>${L.map(d=>`<div class=ev><b>${E(d.trf.mb)}</b> — de ${E(d.egl)} <small class=mut>(${E(d.ref)})</small> ${d.trf.traite?'<span class=tag style="background:#2e7d32;color:#fff">✅ Transfert traité</span>':(isSec()||isPas()||isAdm()?`<button class=pri type=button onclick="v30Traite('${E(d.id)}')">✅ Marquer « Transfert traité »</button>`:'<span class=tag>En attente</span>')}</div>`).join('')||'<p class=mut>Aucun transfert reçu.</p>'}${Lo.length?'<h4 style="margin:8px 0 2px">Vos transferts traités par l’église d’accueil</h4>'+Lo.map(d=>`<div class=ev>${E(d.trf.mb)} → ${E(d.trf.dest)} <span class=tag style="background:#2e7d32;color:#fff">✅ Transfert traité</span> <small class=mut>${E(frd(d.trf.traite.date))}</small></div>`).join(''):''}</div>`+h}catch(e){warn('trfrecu',e)}return h}})();

/* ---------------- 9. Finance : soldes disponibles USD / CDF / EUR ---------------- */
(function(){const o=V.finance;if(typeof o!=='function')return;
  V.finance=function(){const r=o.apply(this,arguments);try{if(typeof r!=='string')return r;
    const B=['USD','CDF','EUR'].map(d=>{let v=0;try{v=window.bal(d)}catch(e){}return [d,v]});
    return `<div class=card id=v30sd><h3>💰 Soldes disponibles</h3><div class=grid>${B.map(x=>`<div class="card kpi ${x[1]<0?'neg':'pos'}"><small>Solde ${x[0]}</small><div class=big>${Number(x[1]).toLocaleString('fr-FR')} ${x[0]}</div></div>`).join('')}</div><small class=mut>Mis à jour automatiquement à chaque opération.</small></div>`+r}catch(e){warn('fin',e)}return r}})();

/* ---------------- 10. MODULE Membres du comité ---------------- */
regMod('comite','Membres du comité','🗳️','Église',()=>(['admin','pasteur','secretaire','ancien1'].includes(role())||GL(['comite'],'view')));
const POSTES=['Président(e) du comité','Secrétaire','Trésorier(ère)','Ancien(ne)','Diacre','Diaconesse','Départementaire','Autre'];
V.comite=function(){const eg=EG();const L=(db.comite||[]).filter(c=>isSup()||nz(c.egl)===nz(eg));const t=T0();
  const ms=(db.membres||[]).filter(m=>nz(m.egl)===nz(eg)&&m.statut==='Membre');
  return `<div class=card><h3>🗳️ Membres du comité</h3><p class=mut>Membres élus ou nommés cette année. Mandat d’un an, renouvelable ou non. Un départementaire nommé crée automatiquement son département.</p>
  <div class=v30r><div><label>Membre</label><select id=cm_m><option value="">— choisir —</option>${ms.map(m=>`<option value="${E(m.id)}">${E(m.nom)}</option>`).join('')}</select></div>
  <div><label>Poste</label><select id=cm_p onchange="document.getElementById('cm_dw').style.display=this.value==='Départementaire'?'block':'none'">${POSTES.map(p=>`<option>${E(p)}</option>`).join('')}</select></div>
  <div id=cm_dw style="display:none"><label>Département</label><input id=cm_d list=cm_dl placeholder="Nom du département"><datalist id=cm_dl>${(window.DEPS_CAT||[]).map(d=>`<option value="${E(d[2])}">`).join('')}</datalist></div>
  <div><label>Début du mandat</label><input type=date id=cm_s value="${t}"></div>
  <div><label>Mode</label><select id=cm_k><option>Élu</option><option>Nommé</option></select></div>
  <div><label class=ck><input type=checkbox id=cm_r checked> Renouvelable</label></div></div>
  <div class=row style="margin-top:8px"><button class=pri type=button onclick="v30ComAdd()">＋ Enregistrer</button></div></div>
  <div class=card><div class=tw><table class=v30t><tr><th>Membre<th>Poste<th>Mandat<th>Statut<th></tr>${L.length?L.map(c=>{const exp=c.fin<t;return `<tr><td>${E(c.nom)}<td>${E(c.poste)}${c.dept?' — '+E(c.dept):''}<td>${E(frd(c.debut))} → ${E(frd(c.fin))}<br><small class=mut>${E(c.mode)} · ${c.renouv?'renouvelable':'non renouvelable'}</small><td>${exp?'<span class=tag style="background:#b3372f;color:#fff">Expiré</span>':'<span class=tag style="background:#2e7d32;color:#fff">En cours</span>'}<td>${c.renouv?`<button type=button onclick="v30ComRenew('${E(c.id)}')">🔁 Renouveler</button> `:''}<button type=button onclick="v30ComDel('${E(c.id)}')">🗑</button>`}).join(''):'<tr><td colspan=5 class=mut>Aucun membre du comité enregistré.</td></tr>'}</table></div></div>`};
window.v30ComAdd=function(){const mid=(G('cm_m')||{}).value,m=(db.membres||[]).find(x=>x.id===mid);if(!m)return alert('Choisissez un membre.');
  const poste=G('cm_p').value,dept=(G('cm_d')||{}).value.trim(),debut=G('cm_s').value||T0();
  if(poste==='Départementaire'&&!dept)return alert('Indiquez le nom du département.');
  if((db.comite||[]).some(c=>c.mid===mid&&c.poste===poste&&c.fin>=T0()&&nz(c.dept)===nz(dept)))return alert('Ce membre a déjà ce poste, mandat en cours.');
  const d=new Date(debut+'T12:00:00');d.setFullYear(d.getFullYear()+1);const fin=d.toISOString().slice(0,10);
  AR('comite').push({id:NID('cm'),mid,nom:m.nom,egl:m.egl||EG(),poste,dept:poste==='Départementaire'?dept:'',debut,fin,mode:G('cm_k').value,renouv:G('cm_r').checked,ts:Date.now()});
  let msg='✅ Enregistré.';
  if(poste==='Départementaire'){const eg=m.egl||EG();AR('depts');let dp=db.depts.find(x=>nz(x.nom)===nz(dept)&&nz(x.egl||eg)===nz(eg));
    if(!dp){const cat=(window.DEPS_CAT||[]).find(x=>nz(x[2])===nz(dept));dp={id:NID('d'),nom:cat?cat[2]:dept,resp:m.nom,egl:eg};db.depts.push(dp);msg+=' Département « '+dp.nom+' » créé avec '+m.nom+' comme départementaire.'}
    else{dp.resp=m.nom;msg+=' '+m.nom+' est désormais départementaire de « '+dp.nom+' ».'}
    m.dept=dp.nom}
  try{log('Comité : '+m.nom+' — '+poste+(dept?' ('+dept+')':''))}catch(e){}save();alert(msg);go('comite')};
window.v30ComRenew=function(id){const c=(db.comite||[]).find(x=>x.id===id);if(!c||!c.renouv)return;const d=new Date(c.fin+'T12:00:00');d.setFullYear(d.getFullYear()+1);c.fin=d.toISOString().slice(0,10);c.nbRenouv=(c.nbRenouv||0)+1;save();go('comite')};
window.v30ComDel=function(id){if(!confirm('Retirer ce membre du comité ?'))return;db.comite=AR('comite').filter(x=>x.id!==id);save();go('comite')};

/* ---------------- 11. MODULE Contacts (numéros GEGISS) ---------------- */
regMod('numeros','Contacts (numéros)','📞','Église',()=>(['admin','pasteur','secretaire'].includes(role())||GL(['numeros'],'view')));
const pre=()=>String((db.numCfg&&db.numCfg.prefix)||'002').replace(/\D/g,'').slice(0,6)||'002';
const fmtNum=n=>String(n).replace(/(\d{3})(?=\d)/g,'$1 ').trim();
const fullNum=c=>pre()+String(c.suf||'');
function genSuf(){const len=12-pre().length;let s,k=0;do{s='';for(let i=0;i<len;i++)s+=Math.floor(Math.random()*10);k++}while((db.numeros||[]).some(c=>c.suf===s)&&k<200);return s}
V.numeros=function(){const L=(db.numeros||[]).filter(c=>isSup()||nz(c.egl)===nz(EG()));
  return `<div class=card><h3>📞 Contacts — numéros GEGISS</h3><p class=mut>Numéro de 12 chiffres généré automatiquement (ex. 002 053 980 234), attribué aux membres inscrits d’une église adventiste. Il sert uniquement à joindre les membres du système.</p>
  ${isSup()?`<div class=card style="background:var(--bg,#f7f9fb)"><b>Format (Superadmin)</b><div class=v30r><div><label>Code de départ (1 à 6 chiffres)</label><input id=nm_pre value="${E(pre())}" maxlength=6 inputmode=numeric></div><div><button type=button class=pri onclick="v30NumPrefix()">Appliquer à tous les numéros</button></div></div></div>`:`<p class=mut><small>Code actuel : <b>${E(pre())}</b> (modifiable par le Superadmin).</small></p>`}
  <div class=v30r><div><label>Nom du membre</label><input id=nm_n list=nm_dl oninput="v30NumFill()" placeholder="Nom complet"><datalist id=nm_dl>${(db.membres||[]).filter(m=>nz(m.egl)===nz(EG())||isSup()).map(m=>`<option value="${E(m.nom)}">`).join('')}</datalist></div>
  <div><label>Sexe</label><select id=nm_s><option></option><option>M</option><option>F</option></select></div>
  <div><label>Date de naissance</label><input type=date id=nm_b></div>
  <div><label>Église</label><input id=nm_e readonly placeholder="(automatique)"></div></div>
  <div class=row style="margin-top:8px"><button class=pri type=button onclick="v30NumAdd()">📞 Générer le numéro</button></div></div>
  <div class=card><div class=tw><table class=v30t><tr><th>Nom<th>Sexe<th>Naissance<th>Église<th>Numéro<th></tr>${L.length?L.map(c=>`<tr><td>${E(c.nom)}<td>${E(c.sexe)}<td>${E(frd(c.naiss))}<td>${E(c.egl)}<td><b>${E(fmtNum(fullNum(c)))}</b><td><button type=button onclick="v30NumDel('${E(c.id)}')">🗑</button>`).join(''):'<tr><td colspan=6 class=mut>Aucun numéro attribué.</td></tr>'}</table></div></div>`};
window.v30NumFill=function(){const n=(G('nm_n')||{}).value||'';const m=(db.membres||[]).find(x=>nz(x.nom)===nz(n));
  G('nm_e').value=m?(m.egl||EG()):'';if(m){if(m.sexe)G('nm_s').value=m.sexe;if(m.naiss&&G('nm_b'))G('nm_b').value=m.naiss}};
window.v30NumAdd=function(){const n=((G('nm_n')||{}).value||'').trim();const m=(db.membres||[]).find(x=>nz(x.nom)===nz(n));
  if(!m)return alert('Seuls les membres inscrits dans le système peuvent recevoir un numéro : choisissez un nom de la liste.');
  if(['Radié','Transféré'].includes(m.statut))return alert('Ce membre n’est plus membre actif de l’église.');
  if((db.numeros||[]).some(c=>c.mid===m.id))return alert('Ce membre a déjà un numéro.');
  AR('numeros').push({id:NID('nu'),mid:m.id,nom:m.nom,sexe:G('nm_s').value||m.sexe||'',naiss:G('nm_b').value||'',egl:m.egl||EG(),suf:genSuf(),date:T0()});
  try{log('Numéro GEGISS attribué : '+m.nom)}catch(e){}save();go('numeros')};
window.v30NumPrefix=function(){if(!isSup())return;const p=((G('nm_pre')||{}).value||'').replace(/\D/g,'').slice(0,6);if(!p)return alert('Code invalide.');
  db.numCfg={prefix:p};const len=12-p.length;(db.numeros||[]).forEach(c=>{c.suf=String(c.suf||'').padStart(len,'0').slice(-len)});
  const seen=new Set();(db.numeros||[]).forEach(c=>{while(seen.has(c.suf)){c.suf=genSuf()}seen.add(c.suf)});try{log('Code des numéros GEGISS modifié : '+p)}catch(e){}save();go('numeros')};
window.v30NumDel=function(id){if(!confirm('Retirer ce numéro ?'))return;db.numeros=AR('numeros').filter(x=>x.id!==id);save();go('numeros')};

/* ---------------- 12. MODULE Anciennat ---------------- */
regMod('anciennat','Anciennat','👴','Église',()=>(['admin','pasteur','secretaire','ancien1'].includes(role())||GL(['anciennat'],'view')));
V.anciennat=function(){const eg=EG();const L=(db.anciens||[]).filter(a=>isSup()||nz(a.egl)===nz(eg));const depts=(window.DEPS_CAT||[]).map(d=>d[2]);
  return `<div class=card><h3>👴 Anciennat</h3><p class=mut>Gestion de tous les anciens. L’ancien devient superviseur du département choisi et suit toutes ses activités.</p>
  <div class=v30r><div><label>Nom de l’ancien</label><input id=an_n list=an_dl><datalist id=an_dl>${(db.membres||[]).filter(m=>nz(m.egl)===nz(eg)||isSup()).map(m=>`<option value="${E(m.nom)}">`).join('')}</datalist></div>
  <div><label>Église</label><input id=an_e value="${E(eg)}"></div><div><label>Date de naissance</label><input type=date id=an_b></div>
  <div><label>Sexe</label><select id=an_s><option>M</option><option>F</option></select></div>
  <div><label>Département supervisé</label><select id=an_d><option value="">— aucun —</option>${depts.map(d=>`<option>${E(d)}</option>`).join('')}</select></div></div>
  <div class=row style="margin-top:8px"><button class=pri type=button onclick="v30AncAdd()">＋ Enregistrer l’ancien</button></div></div>
  <div class=card><table class=v30t><tr><th>Ancien<th>Église<th>Naissance<th>Sexe<th>Supervise<th></tr>${L.length?L.map(a=>`<tr><td>${E(a.nom)}<td>${E(a.egl)}<td>${E(frd(a.naiss))}<td>${E(a.sexe)}<td>${E(a.dept||'—')}<td>${a.dept?`<button type=button class=pri onclick="v30AncSuivi('${E(a.id)}')">📂 Suivi</button> `:''}<button type=button onclick="v30AncDel('${E(a.id)}')">🗑</button>`).join(''):'<tr><td colspan=6 class=mut>Aucun ancien enregistré.</td></tr>'}</table></div>`};
window.v30AncAdd=function(){const n=((G('an_n')||{}).value||'').trim();if(n.length<3)return alert('Indiquez le nom de l’ancien.');
  const dept=G('an_d').value,eg=((G('an_e')||{}).value||EG()).trim();
  const ex=(db.anciens||[]).find(a=>nz(a.nom)===nz(n)&&nz(a.egl)===nz(eg));
  if(ex){ex.dept=dept;ex.naiss=G('an_b').value||ex.naiss;ex.sexe=G('an_s').value}else AR('anciens').push({id:NID('an'),nom:n,egl:eg,naiss:G('an_b').value||'',sexe:G('an_s').value,dept,date:T0()});
  try{log('Anciennat : '+n+(dept?' supervise '+dept:''))}catch(e){}save();go('anciennat')};
window.v30AncDel=function(id){if(!confirm('Retirer cet ancien ?'))return;db.anciens=AR('anciens').filter(x=>x.id!==id);save();go('anciennat')};
window.v30AncSuivi=function(id){const a=(db.anciens||[]).find(x=>x.id===id);if(!a)return;const d=a.dept,eg=a.egl;const same=x=>nz(x.dept)===nz(d)&&(!x.egl||nz(x.egl)===nz(eg));
  const dp=(db.depts||[]).find(x=>nz(x.nom)===nz(d)&&(!x.egl||nz(x.egl)===nz(eg)));
  const acts=(db.acts||[]).filter(same),sorties=(db.sorties||[]).filter(x=>same(x)||nz(x.src||x.dept)===nz(d));
  const plans=(db.planFed||[]).filter(x=>nz(x.dept)===nz(d));
  const msgs=(db.ancMsgs||[]).filter(m=>m.aid===a.id).sort((x,y)=>x.ts-y.ts);
  const sec=(t,rows)=>`<h4 style="margin:10px 0 2px">${t}</h4>${rows||'<p class=mut style="margin:0">Rien pour le moment.</p>'}`;
  modal('v30anc',`<div class=row><h3 style="margin:0">📂 ${E(a.nom)} — supervision de ${E(d)}</h3><button onclick="v30Close('v30anc')">Fermer ✕</button></div>
  <p class=mut>Responsable du département : <b>${E((dp&&dp.resp)||'non désigné')}</b></p>
  ${sec('📋 Plan d’action',plans.map(p=>`<div class=ev><b>${E(p.titre)}</b><br><small>${E(p.contenu||'')}</small></div>`).join(''))}
  ${sec('📅 Activités',acts.map(x=>`<div class=ev>${E(frd(x.date))} — <b>${E(x.nom)}</b> <small class=mut>${E(x.lieu||'')} · ${E(x.etat||'')}</small></div>`).join(''))}
  ${sec('🎯 Projets (activités prévues)',acts.filter(x=>x.etat==='Prévue').map(x=>`<div class=ev>${E(x.nom)} <small class=mut>budget ${E(x.budget||'—')}</small></div>`).join(''))}
  ${sec('💸 Sorties',sorties.map(x=>`<div class=ev>${E(frd(x.date))} — ${E(x.lib||x.motif||'')} <b>${E(x.montant||'')} ${E(x.dev||'')}</b></div>`).join(''))}
  ${sec('📊 Rapports',acts.filter(x=>x.etat==='Réalisée').map(x=>`<div class=ev>${E(x.nom)} — réalisée le ${E(frd(x.date))}</div>`).join(''))}
  <h4 style="margin:12px 0 2px">💬 Échange privé : ancien ↔ responsable du département</h4>
  <div style="max-height:200px;overflow:auto" id=v30am>${msgs.map(m=>`<div class="v30m ${m.fromAnc?'me':''}"><small class=mut>${E(m.by)} · ${E(frd(m.date))}</small><br>${E(m.txt)}</div>`).join('')||'<p class=mut>Aucun message. Conseils, suggestions, accompagnement…</p>'}</div>
  <textarea id=v30at rows=2 placeholder="Écrire (conseil, suggestion, accompagnement)…"></textarea>
  <div class=row style="margin-top:6px"><button class=pri type=button onclick="v30AncSend('${E(a.id)}',true)">Envoyer comme ancien</button><button type=button onclick="v30AncSend('${E(a.id)}',false)">Répondre comme responsable</button></div>`)};
window.v30AncSend=function(id,fromAnc){const t=((G('v30at')||{}).value||'').trim();if(!t)return;const a=(db.anciens||[]).find(x=>x.id===id);if(!a)return;
  AR('ancMsgs').push({id:NID('am'),aid:id,fromAnc:!!fromAnc,by:fromAnc?a.nom:'Responsable '+a.dept,txt:t.slice(0,1500),date:T0(),ts:Date.now()});save();window.v30AncSuivi(id)};

/* ---------------- 13. Messagerie inter-églises entre membres ---------------- */
function memberFromPortal(){try{const b=G('v27box');return null}catch(e){return null}}
window.v30MemMsg=function(mid){const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;
  modal('v30mm',`<div class=row><h3 style="margin:0">✉️ Écrire à un membre d’une autre église</h3><button onclick="v30Close('v30mm')">Fermer ✕</button></div>
  <p class=mut>Recherchez par nom complet tel qu’enregistré dans la base des membres.</p>
  <input id=v30mq placeholder="🔍 Nom complet (3 lettres minimum)…" oninput="v30MemSearch('${E(mid)}')"><div id=v30mr></div><div id=v30mc></div>`)};
window.v30MemSearch=function(mid){const q=nz((G('v30mq')||{}).value||'');const R=G('v30mr');if(!R)return;if(q.length<3){R.innerHTML='';return}
  const me0=(db.membres||[]).find(x=>x.id===mid);
  const L=(db.membres||[]).filter(x=>x.id!==mid&&nz(x.nom).includes(q)&&!['Radié','Transféré'].includes(x.statut)).slice(0,15);
  R.innerHTML=L.length?L.map(x=>`<div class=ev><b>${E(x.nom)}</b> <small class=mut>${E(x.egl||'')}</small> <button type=button class=pri onclick="v30MemTo('${E(mid)}','${E(x.id)}')">Écrire</button></div>`).join(''):'<p class=mut>Aucun membre trouvé.</p>'};
window.v30MemTo=function(mid,to){const x=(db.membres||[]).find(m=>m.id===to);if(!x)return;G('v30mr').innerHTML='';
  G('v30mc').innerHTML=`<p>À : <b>${E(x.nom)}</b> <small class=mut>${E(x.egl||'')}</small></p><textarea id=v30mt rows=4 maxlength=1000 placeholder="Votre message…"></textarea><div class=row style="margin-top:6px"><button class=pri type=button onclick="v30MemSend('${E(mid)}','${E(to)}')">Envoyer</button></div>`};
window.v30MemSend=function(mid,to){const t=((G('v30mt')||{}).value||'').trim();if(!t)return alert('Écrivez votre message.');
  const a=(db.membres||[]).find(m=>m.id===mid),b=(db.membres||[]).find(m=>m.id===to);if(!a||!b)return;
  AR('mbNotif').push({id:'mn_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),mid:b.id,egl:b.egl||'',eid:'im'+Date.now(),src:'inter',type:'Message',titre:'Message de '+a.nom,msg:'De : '+a.nom+' ('+(a.egl||'—')+')\n\n'+t.slice(0,1000),date:T0(),ts:Date.now(),lu:false,detail:{date:T0(),nature:'Message',montant:'',dev:'',source:a.nom,egl:a.egl||''},from:a.id});
  try{log('Message inter-églises : '+a.nom+' → '+b.nom)}catch(e){}save();v30Close('v30mm');alert('✅ Message envoyé à '+b.nom+'.')};
(function(){const o=window.memberHome;if(typeof o!=='function')return;
  window.memberHome=function(mid){const r=o.apply(this,arguments);try{const m=(db.membres||[]).find(x=>x.id===mid);if(!m||G('v30mmb'))return r;
    const d=document.createElement('div');d.innerHTML=`<div class=card id=v30mmb><button class=pri type=button onclick="v30MemMsg('${E(mid)}')">✉️ Écrire à un membre d’une autre église</button></div>`;
    const anchor=G('v27box')||document.querySelector('#root .v16hero2')||document.querySelector('#root .card');if(anchor)anchor.insertAdjacentElement('afterend',d.firstElementChild)}catch(e){warn('mm',e)}return r}})();

/* ---------------- 14. Paramètres : impressions de cartes (Superadmin) ---------------- */
(function(){const o=V.params;if(typeof o!=='function')return;
  V.params=function(){const r=o.apply(this,arguments);try{if(typeof r!=='string'||!(isAdm()||isSup()))return r;
    const L=(db.cardPrints||[]).slice().reverse();
    return r+`<div class=card id=v30cp><h3>🪪 Impression des cartes de membre</h3><p class=mut>Interdite aux membres. Autorisée au Superadmin, à l’Administrateur et — sur autorisation du Superadmin — au Secrétaire.</p>
    ${isSup()?`<label class=ck><input type=checkbox ${db.cardAuth&&db.cardAuth.sec?'checked':''} onchange="db.cardAuth={sec:this.checked};save()"> Autoriser les Secrétaires à imprimer les cartes</label>`:`<p class=mut><small>Secrétaires autorisés : <b>${db.cardAuth&&db.cardAuth.sec?'oui':'non'}</b> (décision du Superadmin).</small></p>`}
    ${isSup()?`<p><b>${L.length}</b> impression(s) enregistrée(s).</p><div style="max-height:220px;overflow:auto"><table class=v30t><tr><th>Date<th>Membre<th>Par</tr>${L.slice(0,100).map(x=>`<tr><td>${E(frd(x.date))}<td>${E(x.nom)} <small class=mut>${E(x.egl)}</small><td>${E(x.by)} <small class=mut>${E(x.role)}</small>`).join('')}</table></div>`:''}</div>`}catch(e){warn('params',e)}return r}})();
window.GEGISS_V30=1;
})();

