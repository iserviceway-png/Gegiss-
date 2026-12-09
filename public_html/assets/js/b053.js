
/* =====================================================================
   GEGISS V1.29 — Fédérations/Unions dynamiques, départements du système (Superadmin),
   tableau de bord épuré et réorganisable, Annonces/Vue fédération déplacées vers l'Espace Fédération/UCO
   ===================================================================== */
(function(){'use strict';
if(window.__v29)return;window.__v29=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const warn=(a,e)=>{try{console.warn('V1.29',a,e)}catch(x){}};
const ME=()=>{try{return me}catch(e){return null}};
const isAdm=()=>{const m=ME();return !!(m&&m.role==='admin')};
const isSup=()=>{const m=ME();return !!(m&&m.sup)};
const AR=(k)=>{if(typeof db==='undefined'||!db)return [];return db[k]=Array.isArray(db[k])?db[k]:[]};
const css=document.createElement('style');css.id='v29css';
css.textContent=`
#gbk,#v17bk,#gverse,#v17dsh,#gmh,.v17verse{display:none!important}
.v29ed [data-v29k]{outline:2px dashed var(--acc,#c8962e);outline-offset:2px;cursor:grab;margin-bottom:10px}
.v29ed [data-v29k]:focus{outline:3px solid var(--acc,#c8962e)}
.v29ls{list-style:none;margin:0;padding:0}
.v29ls li{display:flex;gap:8px;align-items:center;padding:8px;border:1px solid var(--bd,#d6dde2);border-radius:8px;margin:5px 0;background:var(--card,#fff)}
.v29ls li:focus{outline:3px solid var(--acc,#c8962e)}
.v29ls li.drag{opacity:.5}
.v29ls li span.l{flex:1}
.v29row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.v29row>*{width:auto;flex:1 1 150px}
`;
document.head.appendChild(css);

/* ------------------------------------------------------------------ 1. FÉDÉRATIONS / UNIONS */
const BASE_FED=['ACO','MIKIN','UCO'];
const EFSNAP={fed:null,uni:null};
const ETYPES={fed:'Fédération',mission:'Mission',association:'Association',union:'Union',division:'Division'};
const allEnts=()=>AR('entites').filter(x=>x&&x.nom);
const ents=()=>allEnts().filter(e=>e.type!=='division');   /* V1.101 : les divisions ne sont pas des choix de « fédération » dans les listes existantes */
const gone=()=>AR('entSup').map(nz);
const isGone=n=>gone().includes(nz(n));
window.entNames=function(){const o=[];const s=new Set();const add=n=>{n=String(n||'').trim();if(!n||isGone(n)||s.has(nz(n)))return;s.add(nz(n));o.push(n)};BASE_FED.forEach(add);ents().forEach(e=>add(e.nom));return o};
window.entGone=isGone;
window.entMerge=function(){const o=BASE_FED.filter(n=>!isGone(n));ents().forEach(e=>{if(!o.some(x=>nz(x)===nz(e.nom)))o.push(e.nom)});return o};
window.entPick=function(){const o=BASE_FED.filter(n=>!isGone(n));ents().forEach(e=>{if(!o.some(x=>nz(x)===nz(e.nom)))o.push(e.nom)});return o};
window.entOpts=function(FO){const out=[];const pick=window.entPick();pick.forEach(n=>{const f=(FO||[]).find(x=>nz(x[0])===nz(n));out.push(f||[n,n,'Églises de la fédération '+n])});return out};
(function(){const o=window.gFeds;if(typeof o!=='function')return;
  window.gFeds=function(){let L=[];try{L=o.apply(this,arguments)||[]}catch(e){L=BASE_FED.slice()}
    const s=new Set(),out=[];const add=n=>{n=String(n||'').trim();const k=nz(n);if(!n||!k||isGone(n)||s.has(k))return;s.add(k);out.push(n)};
    L.forEach(add);ents().forEach(e=>add(e.nom));return out}})();
(function(){const o=window.FEDBEN;if(typeof o!=='function')return;
  window.FEDBEN=function(){const s=new Set(),out=[];[].concat(o.apply(this,arguments)||[],window.gFeds?gFeds():[]).forEach(n=>{const k=nz(n);if(n&&k&&!isGone(n)&&!s.has(k)){s.add(k);out.push(n)}});return out}})();
/* listes de la configuration d'église (EF) : champs réordonnés Nom → Groupe → Fédération / Entité */
function efSync(){try{
  if(typeof EF==='undefined'||!Array.isArray(EF))return;
  let fi=EF.findIndex(f=>f[0]==='federation'),ui=EF.findIndex(f=>f[0]==='union');if(fi<0||ui<0)return;
  if(!EFSNAP.fed){EFSNAP.fed=(EF[fi][2]||[]).slice();EFSNAP.uni=(EF[ui][2]||[]).slice()}
  const mk=(base,type)=>{const s=new Set(),o=[];const add=n=>{n=String(n||'').trim();if(!n||isGone(n)||s.has(nz(n)))return;s.add(nz(n));o.push(n)};base.forEach(add);ents().filter(e=>(e.type==='union')===(type==='union')).forEach(e=>add(e.nom));
    try{(db.eglises||[]).forEach(x=>add(type==='union'?x.union:x.federation));if(db.eg)add(type==='union'?db.eg.union:db.eg.federation)}catch(e){}return o};
  EF[fi][2]=mk(EFSNAP.fed,'fed');EF[ui][2]=mk(EFSNAP.uni,'union');
  EF[ui][1]='Votre Union';EF[fi][1]='Fédération / Entité';
  if(!EF.some(f=>f[0]==='groupe'))EF.push(['groupe','Groupe']);
  /* ordre : nom, groupe, fédération, union, puis le reste */
  const nm=EF.findIndex(f=>f[0]==='nom'),gi=EF.findIndex(f=>f[0]==='groupe');
  if(nm>=0){const arr=[EF[nm],EF[gi],EF[fi],EF[ui]];const rest=EF.filter(f=>!arr.includes(f));EF.length=0;arr.concat(rest).forEach(x=>EF.push(x))}
}catch(e){warn('EF',e)}}
['egUI','frmEg2'].forEach(n=>{const f=window[n];if(typeof f!=='function')return;window[n]=function(){efSync();return f.apply(this,arguments)}});
setTimeout(efSync,300);
window.entParentOpts=function(t){const un=ents().filter(e=>e.type==='union').map(e=>e.nom);const legacy=(window.gFeds?gFeds():[]).filter(n=>/^(UCO|union)/i.test(n)&&!un.some(x=>nz(x)===nz(n)));
  if(t==='division')return '<option value="__CG">Conférence Générale</option>';
  if(t==='union')return '<option value="">Rattachement : division…</option>'+allEnts().filter(e=>e.type==='division').map(e=>`<option value="${E(e.nom)}">${E(e.nom)}</option>`).join('');
  return '<option value="">Rattachement : union…</option>'+un.concat(legacy).map(n=>`<option value="${E(n)}">${E(n)}</option>`).join('')};
window.entTypeChg=function(){const t=(G('v29et')||{}).value||'fed',p=G('v29ep');if(p)p.innerHTML=entParentOpts(t)};
window.entAdd=function(){if(!isSup())return alert('⛔ Seul le Superadmin peut ajouter une fédération, mission, association, union ou division.');const t=(G('v29et')||{}).value||'fed',n=((G('v29en')||{}).value||'').trim().replace(/\s+/g,' '),par=(G('v29ep')||{}).value||'';
  if(!ETYPES[t])return alert('Type invalide.');
  if(n.length<2||n.length>60||/[<>"'`\\]/.test(n))return alert('Nom invalide (2 à 60 caractères, sans guillemets ni chevrons).');
  if(t!=='division'&&!par)return alert(t==='union'?'Rattachez cette Union à une Division.':'Rattachez cette entité à une Union (fédération, mission et association dépendent d’une Union).');
  if(allEnts().some(x=>nz(x.nom)===nz(n))||(window.gFeds&&gFeds().some(x=>nz(x)===nz(n))))return alert('Ce nom existe déjà.');
  db.entSup=AR('entSup').filter(x=>nz(x)!==nz(n));
  AR('entites').push(Object.assign({id:'en_'+Date.now().toString(36),type:t,nom:n,date:new Date().toISOString().slice(0,10)},t==='division'?{parent:'Conférence Générale'}:{parent:par}));
  try{log(ETYPES[t]+' ajoutée : '+n+(t==='division'?'':' (rattachée à '+par+')'))}catch(e){}save();efSync();try{window.FEDDEST=Array.from(new Set([...(window.FEDDEST||[]),n]));window.refreshFedUnionLists&&refreshFedUnionLists()}catch(e){}alert('✅ '+n+' ajoutée. Elle apparaît désormais dans toutes les listes.');go('params')};
window.entDelId=function(id){if(!isSup())return alert('⛔ Seul le Superadmin peut retirer une fédération, mission, association, union ou division.');const e=allEnts().find(x=>String(x.id)===String(id));if(!e)return;
  const kids=allEnts().filter(x=>nz(x.parent)===nz(e.nom)).map(x=>x.nom);if(kids.length)return alert('Impossible : « '+e.nom+' » a des entités rattachées ('+kids.join(', ')+'). Retirez ou rattachez-les d’abord ailleurs.');
  if(!confirm('Retirer « '+e.nom+' » de toutes les listes et sélecteurs ?\n\nLes églises et données déjà enregistrées ne sont pas effacées, mais ce nom n’apparaîtra plus dans les choix.'))return;
  db.entites=AR('entites').filter(x=>String(x.id)!==String(id));if(!AR('entSup').some(x=>nz(x)===nz(e.nom)))db.entSup.push(e.nom);
  try{log(ETYPES[e.type||'fed']+' retirée : '+e.nom)}catch(x){}save();efSync();try{window.FEDDEST=(window.FEDDEST||[]).filter(x=>nz(x)!==nz(e.nom));window.refreshFedUnionLists&&refreshFedUnionLists()}catch(x){}go('params')};
window.entDel=function(i){if(!isSup())return alert('⛔ Seul le Superadmin peut retirer une fédération ou une union.');const L=window.gFeds?gFeds():[];const n=L[i];if(!n)return;
  if(!confirm('Supprimer « '+n+' » de toutes les listes et sélecteurs ?\n\nLes églises et données déjà enregistrées ne sont pas effacées, mais ce nom n’apparaîtra plus dans les choix.'))return;
  db.entites=AR('entites').filter(x=>nz(x.nom)!==nz(n));
  if(!AR('entSup').some(x=>nz(x)===nz(n)))db.entSup.push(n);
  try{log('Fédération / union supprimée : '+n)}catch(e){}save();efSync();try{window.FEDDEST=(window.FEDDEST||[]).filter(x=>nz(x)!==nz(n));window.refreshFedUnionLists&&refreshFedUnionLists()}catch(e){}go('params')};

/* ------------------------------------------------------------------ 2. DÉPARTEMENTS DU SYSTÈME (Superadmin) */
let DBASE=null;
function depSync(){try{
  const DEPS=window.DEPS_CAT;if(!Array.isArray(DEPS))return;
  if(!DBASE)DBASE=DEPS.map(x=>x.slice());
  const rm=AR('deptSup').map(nz);
  const base=DBASE.filter(d=>!rm.includes(nz(d[2])));
  const cust=AR('deptCustom').filter(d=>d&&d.nom&&!rm.includes(nz(d.nom))).map(d=>[d.key,d.icon||'🗂️',d.nom,d.desc||'Département ajouté par le Superadmin']);
  DEPS.length=0;base.concat(cust).forEach(x=>DEPS.push(x));
}catch(e){warn('DEPS',e)}}
window.sysDepts=function(arr){const rm=AR('deptSup').map(nz);const out=(arr||[]).filter(n=>!rm.includes(nz(n)));AR('deptCustom').forEach(d=>{if(d&&d.nom&&!rm.includes(nz(d.nom))&&!out.some(x=>nz(x)===nz(d.nom)))out.push(d.nom)});return out};
window.deptAdd=function(){if(!isSup())return alert('⛔ Réservé au Superadmin.');const n=((G('v29dn')||{}).value||'').trim().replace(/\s+/g,' '),ic=((G('v29di')||{}).value||'🗂️').trim().slice(0,4)||'🗂️',ds=((G('v29dd')||{}).value||'').trim().slice(0,120);
  if(n.length<2||n.length>60||/[<>"'`\\]/.test(n)||/[<>]/.test(ds))return alert('Nom invalide (2 à 60 caractères, sans guillemets ni chevrons).');
  depSync();if(window.DEPS_CAT.some(d=>nz(d[2])===nz(n)))return alert('Ce département existe déjà.');
  db.deptSup=AR('deptSup').filter(x=>nz(x)!==nz(n));
  AR('deptCustom').push({key:'c'+Date.now().toString(36),icon:ic,nom:n,desc:ds});
  try{log('Département système ajouté : '+n)}catch(e){}save();depSync();go('params')};
window.deptDel=function(i){if(!isSup())return alert('⛔ Réservé au Superadmin.');depSync();const d=window.DEPS_CAT[i];if(!d)return;
  if(!confirm('Supprimer le département « '+d[2]+' » du système ? Il disparaît des listes et espaces. Les activités et finances déjà enregistrées ne sont pas effacées.'))return;
  db.deptCustom=AR('deptCustom').filter(x=>x.key!==d[0]);
  if(!AR('deptSup').some(x=>nz(x)===nz(d[2])))db.deptSup.push(d[2]);
  try{log('Département système supprimé : '+d[2])}catch(e){}save();depSync();go('params')};
/* doublon « Gestion des biens » : l'entrée sans bouton « Déclarer un bien » est retirée de la liste des départements */
function purgeBiens(){try{if(!db||!Array.isArray(db.depts))return;const n=db.depts.length;const seenB={};db.depts=db.depts.filter(d=>{if(nz(d&&d.nom)!=='gestiondesbiens')return true;if(!String(d.resp||'').trim()&&!d.respId)return false;const k=nz(d.egl);if(seenB[k])return false;seenB[k]=1;return true});if(db.depts.length!==n)save()}catch(e){warn('biens',e)}}
(function(){const o=V.depts;if(typeof o!=='function')return;V.depts=function(){purgeBiens();depSync();return o.apply(this,arguments)}})();
setTimeout(()=>{purgeBiens();depSync()},600);

/* ------------------------------------------------------------------ 3. TABLEAU DE BORD : ordre + masquage */
const SEC=[['kpis','Cartes : membres, départements, trésorerie'],['v15dash','Résumé (membres, départements, connectés)'],['v26me','Mon espace personnel'],['v21trk','Suivi des demandes'],['grap','Rappels de la semaine'],['v15chart','Graphique des départements'],['conn','Connectés maintenant'],['blocks','À traiter / alertes / outils'],['g2','Finances, graphiques, activités']];
const keyOf=c=>{if(!c||c.nodeType!==1)return null;if(c.classList.contains('hero')||c.id==='dashCfg')return null;
  if(c.classList.contains('row')&&/Personnaliser/.test(c.textContent))return null;
  if(c.id&&SEC.some(s=>s[0]===c.id))return c.id;if(c.id==='gbk'||c.id==='v17bk'||c.id==='gverse'||c.id==='v17dsh'||c.id==='gmh'||c.id==='v24new')return null;
  if(c.classList.contains('grid'))return 'kpis';if(c.classList.contains('v15chart'))return 'v15chart';if(c.classList.contains('g2'))return 'g2';
  if(/Connectés maintenant/.test(c.textContent.slice(0,40)))return 'conn';
  if(c.classList.contains('card')||c.tagName==='DIV')return 'blocks';return null};
const order=()=>{const m=ME();return (m&&Array.isArray(m.dashOrder))?m.dashOrder.filter(k=>SEC.some(s=>s[0]===k)):[]};
const fullOrder=()=>{const o=order();SEC.forEach(s=>{if(!o.includes(s[0]))o.push(s[0])});return o};
const hid=()=>{const m=ME();return (m&&m.dashHide&&typeof m.dashHide==='object')?m.dashHide:{}};
window.v29DashApply=function(){try{
  if(typeof cur==='undefined'||cur!=='accueil')return;const main=G('main');if(!main||!main.querySelector('.hero'))return;
  const kids=[...main.children].map(c=>[c,keyOf(c)]).filter(x=>x[1]);if(!kids.length)return;
  const ord=fullOrder(),seen={};kids.forEach(([c,k])=>{c.setAttribute('data-v29k',k);c.style.display=hid()[k]?'none':''});
  /* plusieurs éléments peuvent avoir la même clé (« blocks ») : on garde leur ordre relatif */
  const seq=[];ord.forEach(k=>kids.forEach(([c,kk])=>{if(kk===k)seq.push(c)}));
  const cur0=kids.map(x=>x[0]);if(seq.length===cur0.length&&seq.every((c,i)=>c===cur0[i]))return;
  const ph=cur0.map(c=>{const p=document.createComment('v29');main.insertBefore(p,c);return p});
  cur0.forEach(c=>c.remove());ph.forEach((p,i)=>{main.insertBefore(seq[i],p);p.remove()});
}catch(e){warn('apply',e)}};
let tmr=0;new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(()=>{window.v29DashApply();if(window.__v29edit)v29Edit(true)},150)}).observe(document.documentElement,{childList:true,subtree:true});
function v29Move(k,d){const o=fullOrder(),i=o.indexOf(k),j=i+d;if(i<0||j<0||j>=o.length)return false;o.splice(i,1);o.splice(j,0,k);ME().dashOrder=o;try{save()}catch(e){}return true}
function v29Edit(on){const main=G('main');if(!main)return;window.__v29edit=!!on;main.classList.toggle('v29ed',!!on);
  main.querySelectorAll('[data-v29k]').forEach(c=>{if(on){c.tabIndex=0;c.draggable=true}else{c.removeAttribute('tabindex');c.draggable=false}})}
window.v29EditToggle=function(){v29Edit(!window.__v29edit);const b=G('v29eb');if(b)b.textContent=window.__v29edit?'✅ Terminer':'🧩 Réorganiser';
  if(window.__v29edit)try{window.gToast&&gToast('Cliquez un bloc puis Maj + flèches pour le déplacer, ou glissez-le.')}catch(e){}};
window.v29Hide=function(k,v){const m=ME();m.dashHide=m.dashHide||{};m.dashHide[k]=!v;try{save()}catch(e){}window.v29DashApply()};
window.v29PanelMove=function(k,d){if(v29Move(k,d)){window.v29DashApply();const ul=G('v29ul');if(ul)ul.outerHTML=panelList();const li=document.querySelector('#v29ul li[data-k="'+k+'"]');if(li)li.focus()}};
/* clavier : Maj + flèches (tableau de bord en mode réorganisation ET liste du panneau Paramètres) */
document.addEventListener('keydown',function(e){
  if(!e.shiftKey||!/^Arrow(Up|Down|Left|Right)$/.test(e.key))return;const t=e.target;if(!t||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable)return;
  const d=(e.key==='ArrowUp'||e.key==='ArrowLeft')?-1:1;
  const li=t.closest&&t.closest('#v29ul li[data-k]');
  if(li){e.preventDefault();window.v29PanelMove(li.getAttribute('data-k'),d);return}
  const sec=t.closest&&t.closest('#main.v29ed [data-v29k]');
  if(sec&&window.__v29edit){e.preventDefault();const k=sec.getAttribute('data-v29k');if(v29Move(k,d)){window.v29DashApply();const el=document.querySelector('#main [data-v29k="'+k+'"]');if(el){el.tabIndex=0;el.focus()}}}
},true);
/* glisser-déposer */
let dragK=null;
document.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('[data-v29k],#v29ul li[data-k]');if(!t)return;dragK=t.getAttribute('data-v29k')||t.getAttribute('data-k');try{e.dataTransfer.setData('text/plain',dragK);e.dataTransfer.effectAllowed='move'}catch(x){}});
document.addEventListener('dragover',e=>{if(dragK&&e.target.closest&&e.target.closest('[data-v29k],#v29ul li[data-k]'))e.preventDefault()});
document.addEventListener('drop',e=>{if(!dragK)return;const t=e.target.closest&&e.target.closest('[data-v29k],#v29ul li[data-k]');if(!t)return;e.preventDefault();
  const k2=t.getAttribute('data-v29k')||t.getAttribute('data-k');if(k2&&k2!==dragK){const o=fullOrder();o.splice(o.indexOf(dragK),1);o.splice(o.indexOf(k2),0,dragK);ME().dashOrder=o;try{save()}catch(x){}window.v29DashApply();const ul=G('v29ul');if(ul)ul.outerHTML=panelList()}dragK=null});
document.addEventListener('dragend',()=>{dragK=null});
/* bouton « Réorganiser » sur le tableau de bord (à côté de Personnaliser) */
function addEditBtn(){try{if(typeof cur==='undefined'||cur!=='accueil'||G('v29eb'))return;const b=[...document.querySelectorAll('#main button')].find(x=>/Personnaliser/.test(x.textContent));if(!b)return;
  const n=document.createElement('button');n.id='v29eb';n.type='button';n.textContent=window.__v29edit?'✅ Terminer':'🧩 Réorganiser';n.setAttribute('onclick','v29EditToggle()');b.parentNode.insertBefore(n,b)}catch(e){}}
setInterval(addEditBtn,700);

/* ------------------------------------------------------------------ 4. PANNEAU PARAMÈTRES */
function panelList(){const o=fullOrder(),h=hid();return `<ul class=v29ls id=v29ul aria-label="Ordre des éléments du tableau de bord">${o.map((k,i)=>{const s=SEC.find(x=>x[0]===k);return `<li data-k="${k}" tabindex=0 draggable=true><span class=l>${E(s[1])}</span><label class=ck style="margin:0"><input type=checkbox ${h[k]?'':'checked'} onchange="v29Hide('${k}',this.checked)"> visible</label><button type=button title="Monter" onclick="v29PanelMove('${k}',-1)">▲</button><button type=button title="Descendre" onclick="v29PanelMove('${k}',1)">▼</button></li>`}).join('')}</ul>`}
function dwList(){try{return (typeof DW!=='undefined'?DW:[])}catch(e){return []}}
function panelHTML(){if(!isAdm())return '';
  const feds=window.gFeds?gFeds():[];const un=new Set(ents().filter(e=>e.type==='union').map(e=>nz(e.nom)));
  const AE=allEnts(),ICO={division:'🌍',union:'🏛️',fed:'⛪',mission:'🧭',association:'🤝'};const known=new Set(AE.map(x=>nz(x.nom)));const legacy=feds.map((n,i)=>({n,i})).filter(x=>!known.has(nz(x.n)));
  const kidsOf=n=>AE.filter(x=>nz(x.parent)===nz(n));const li=(e,l)=>`<li style="margin-left:${l*20}px"><span class=l>${ICO[e.type||'fed']||'⛪'} ${E(e.nom)} <small class=mut>${ETYPES[e.type||'fed']||'Fédération'}</small></span>${isSup()?`<button type=button class=ko onclick="entDelId('${E(e.id)}')">🗑 Retirer</button>`:''}</li>`;
  const tree=e=>li(e,e._l)+kidsOf(e.nom).map(k=>tree(Object.assign({},k,{_l:(e._l||0)+1}))).join('');
  const divs=AE.filter(x=>x.type==='division'),unionsNoDiv=AE.filter(x=>x.type==='union'&&!AE.some(d=>d.type==='division'&&nz(d.nom)===nz(x.parent))),others=AE.filter(x=>x.type!=='division'&&x.type!=='union'&&!AE.some(u=>u.type==='union'&&nz(u.nom)===nz(x.parent)));
  let h=`<div class=card id=v29p1><h3>🏛️ Conférence — Fédérations, Missions, Associations, Unions et Divisions</h3><p class=mut>Hiérarchie : <b>Conférence Générale</b> → <b>Divisions</b> → <b>Unions</b> → <b>Fédérations, Missions et Associations</b>. ${isSup()?'Toute liste et sélecteur du système (configuration d’église, responsables fédéraux, annonces, plans d’action…) est mis à jour automatiquement.':'L’ajout et le retrait sont réservés au Superadmin.'}</p>
   ${isSup()?`<div class=v29row><select id=v29et onchange="entTypeChg()"><option value=fed>Fédération</option><option value=mission>Mission</option><option value=association>Association</option><option value=union>Union</option><option value=division>Division</option></select><select id=v29ep title="Rattachement (Union pour une fédération, mission ou association ; Division pour une union)">${entParentOpts('fed')}</select><input id=v29en maxlength=60 placeholder="Nom (ex. Mission du Kasaï)"><button class=pri type=button onclick="entAdd()">＋ Ajouter</button></div>`:''}
   <ul class=v29ls><li><span class=l>✝️ <b>Conférence Générale</b> <small class=mut>niveau mondial</small></span></li>${divs.map(d=>tree(Object.assign({},d,{_l:1}))).join('')}${unionsNoDiv.map(u=>tree(Object.assign({},u,{_l:1}))).join('')}${others.map(o=>li(o,1)).join('')}${legacy.map(x=>`<li style="margin-left:20px"><span class=l>${un.has(nz(x.n))||/^(UCO|union)/i.test(x.n)?'🏛️':'⛪'} ${E(x.n)} <small class=mut>${un.has(nz(x.n))||/^(UCO|union)/i.test(x.n)?'Union':'Fédération'}${window.fedUnionOf&&fedUnionOf(x.n)?' · rattachée à '+E(fedUnionOf(x.n)):''} · non rattachée</small></span>${isSup()?`<button type=button class=ko onclick="entDel(${x.i})">🗑 Retirer</button>`:''}</li>`).join('')}</ul></div>`;
  if(isSup()){depSync();h+=`<div class=card id=v29p2><h3>🗂️ Départements du système <small class=mut>(Superadmin)</small></h3><p class=mut>Ajoutez ou supprimez les départements proposés dans « Départements » et dans la création des responsables fédéraux.</p>
   <div class=v29row><input id=v29di maxlength=4 placeholder="Icône" style="flex:0 1 80px" value="🗂️"><input id=v29dn maxlength=60 placeholder="Nom du département"><input id=v29dd maxlength=120 placeholder="Description (facultatif)"><button class=pri type=button onclick="deptAdd()">＋ Ajouter</button></div>
   <ul class=v29ls>${window.DEPS_CAT.map((d,i)=>`<li><span class=l>${E(d[1])} ${E(d[2])}</span><button type=button class=ko onclick="deptDel(${i})">🗑 Supprimer</button></li>`).join('')}</ul></div>`}
  else h+=`<div class=card id=v29p2><h3>🗂️ Départements du système</h3><p class=mut>L’ajout et la suppression de départements sont réservés au Superadmin.</p></div>`;
  h+=`<div class=card id=v29p3><h3>🧩 Mon tableau de bord</h3><p class=mut>Choisissez ce qui s’affiche et dans quel ordre. Cliquez sur une ligne puis utilisez <b>Maj + flèches</b> (↑ ↓ ← →), les boutons ▲▼ ou le glisser-déposer. Sur le tableau de bord, le bouton « 🧩 Réorganiser » fait de même directement.</p>${panelList()}
   <div class=row style="margin-top:8px"><button type=button onclick="(function(){delete me.dashOrder;delete me.dashHide;save();document.getElementById('v29ul').outerHTML=window.v29PL();window.v29DashApply()})()">↺ Ordre par défaut</button><button type=button onclick="go('accueil')">Voir le tableau de bord</button></div></div>`;
  return h}
window.v29PL=panelList;
(function(){const o=V.params;if(typeof o!=='function')return;V.params=function(){const r=o.apply(this,arguments);try{if(typeof r==='string')return r+panelHTML()}catch(e){warn('params',e)}return r}})();

/* ------------------------------------------------------------------ 5. ANNONCES + VUE FÉDÉRATION : déplacées vers l'Espace Fédération / UCO */
(function(){const c=window.canNav;if(typeof c!=='function')return;window.canNav=function(k){if(k==='annFed'||k==='fedView')return false;return c.apply(this,arguments)}})();
function fedShellOpen(which){try{const fn=which==='annFed'?V.annFed:V.fedView;let body=fn();
  const t=which==='annFed'?'📢 Annonces fédération':'🏛️ Vie fédérale';
  $('root').innerHTML=admShell((window.GS&&GS.bar?GS.bar():'')+body,'<span class=cn>'+t+'</span>',true,'adminSpaceUI()')}catch(e){warn('shell',e)}}
window.v29FedOpen=fedShellOpen;
(function(){const g=window.go;if(typeof g!=='function'||g.__v29)return;const w=function(m){if((m==='annFed'||m==='fedView')&&isAdm()&&!G('main')){fedShellOpen(m);return}return g.apply(this,arguments)};w.__v29=1;window.go=w})();
(function(){const o=window.adminSpaceUI;if(typeof o!=='function')return;
  window.adminSpaceUI=function(){const r=o.apply(this,arguments);try{
    if(isAdm()&&!G('v29fedtools')){const host=G('v26sp')||document.querySelector('#root .admc');if(host){const d=document.createElement('div');d.id='v29fedtools';d.className='card';
      d.innerHTML='<b>Outils fédéraux et UCO</b><div class=row style="margin-top:6px"><button type=button onclick="v29FedOpen(\'annFed\')">📢 Annonces fédération</button><button type=button onclick="v29FedOpen(\'fedView\')">🏛️ Vie fédérale</button></div>';
      host.parentNode.insertBefore(d,host.nextSibling)}}}catch(e){warn('tools',e)}return r}})();
/* annonces « Tous » (bureau fédéral : v22) */
(function(){const o=window.v22AnnUI;if(typeof o!=='function')return;
  window.v22AnnUI=function(){const r=o.apply(this,arguments);try{const s=G('v22f');if(s&&s.options.length>1&&![...s.options].some(x=>x.value==='__all__')){const op=document.createElement('option');op.value='__all__';op.textContent='🌐 Tous (toutes les fédérations)';s.insertBefore(op,s.firstChild)}}catch(e){warn('tous',e)}return r}})();
(function(){const o=window.v22AnnSave;if(typeof o!=='function')return;
  window.v22AnnSave=function(){const s=G('v22f');if(!s||s.value!=='__all__')return o.apply(this,arguments);
    const v=i=>((G(i)||{}).value||'').trim(),e=t=>{const x=G('v22e');if(x)x.textContent=t};
    const titre=v('v22ti'),txt=v('v22tx'),fin=v('v22fin'),type=v('v22t');if(!titre||!txt)return e('Écrivez un titre et un texte.');
    const today0=new Date().toISOString().slice(0,10);if(fin&&fin<today0)return e('La date de fin est déjà passée.');
    const feds=[...s.options].map(x=>x.value).filter(x=>x&&x!=='__all__');if(!feds.length)return e('Aucune fédération enregistrée.');
    db.fedAnn=Array.isArray(db.fedAnn)?db.fedAnn:[];const by=(ME()&&ME().nom)||'—';const att0=(typeof att!=='undefined'&&att)?att.slice():[];
    feds.forEach(f=>db.fedAnn.push({id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),fed:f,type,titre,txt,date:today0,fin,att:att0.slice(),by,ts:Date.now()}));
    if(!save()){db.fedAnn.splice(-feds.length);return e('Publication non enregistrée : mémoire de l’appareil pleine.')}
    try{log('Annonce publiée pour toutes les fédérations ('+feds.length+') : '+titre)}catch(x){}
    try{att=[]}catch(x){}window.v22AnnUI()}})();

/* ------------------------------------------------------------------ 6. GESTION DES BIENS : accès direct à l'enregistrement et à l'archivage */
(function(){const o=V.biens;if(typeof o!=='function')return;
  V.biens=function(){const r=o.apply(this,arguments);try{if(typeof r!=='string'||r.indexOf('v29bz')>=0)return r;
    const bar=`<div class=card id=v29bz><h3>📝 Enregistrement et archivage des biens</h3><p class=mut>Déclarez un nouveau bien, puis suivez-le jusqu’à son archivage (Pasteur → Responsable → Archive).</p><div class=row><button class=pri type=button onclick="bienForm()">＋ Enregistrer un nouveau bien</button><button type=button onclick="bcTab('archive')">🗄️ Archiver / consulter les archives</button></div></div>`;
    return bar+r}catch(e){warn('biens',e)}return r}})();
window.GEGISS_V29=1;
})();

/* =====================================================================
   V1.29b — Interroger la BDD : filtres globaux + Top 3 + transferts ; Écouter les enseignements sans profils Admin/Pasteurs
   ===================================================================== */
(function(){'use strict';
if(window.__v29b)return;window.__v29b=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const FMx=()=>{try{return window.fedMe&&fedMe()}catch(e){return null}};
const css=document.createElement('style');css.textContent=`
#v29st .f{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
#v29st .t3{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin:6px 0 14px}
#v29st .t3>div{border:1px solid var(--bd,#d6dde2);border-radius:10px;padding:8px}
#v29st ol{margin:4px 0 0;padding-left:20px}#v29st li{margin:3px 0}
#v29st table{width:100%;border-collapse:collapse}#v29st td,#v29st th{padding:4px 6px;border-bottom:1px solid var(--bd,#e3e8ec);text-align:left}`;
document.head.appendChild(css);
function churches(){
  const m=new Map();const put=(e)=>{if(!e)return;const n=e.nom||e.eglise;if(!n)return;const k=nz(n);const o=m.get(k)||{nom:n,fed:'',district:'',union:'',groupe:''};
    ['fed','district','union','groupe'].forEach(a=>{const v=a==='fed'?(e.federation||e.fed):e[a];if(v&&!o[a])o[a]=String(v).trim()});m.set(k,o)};
  (db.eglises||[]).forEach(put);try{put(db.eg)}catch(e){}
  [].concat(db.entrees||[],db.membres||[]).forEach(x=>{if(x&&x.egl&&!m.has(nz(x.egl)))put({nom:x.egl})});
  let L=[...m.values()];const f=FMx();if(f&&f.fed&&f.fed!=='UCO'&&f.fed!=='ACOMIKIN')L=L.filter(c=>nz(c.fed)===nz(f.fed));
  else if(f&&f.fed==='ACOMIKIN')L=L.filter(c=>['aco','mikin'].includes(nz(c.fed)));
  return L}
const uniq=(L,a)=>[...new Set(L.map(c=>c[a]).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'fr'));
function opt(label,vals,sel){return `<option value="">${E(label)}</option>`+vals.map(v=>`<option${v===sel?' selected':''}>${E(v)}</option>`).join('')}
const ST={fed:'',district:'',union:'',groupe:'',egl:'',dev:'',from:'',to:''};
function filters(){const L=churches();const sub=L.filter(c=>(!ST.fed||nz(c.fed)===nz(ST.fed))&&(!ST.district||nz(c.district)===nz(ST.district))&&(!ST.union||nz(c.union)===nz(ST.union))&&(!ST.groupe||nz(c.groupe)===nz(ST.groupe)));return {L,sub}}
const money=(n)=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
const cat=t=>/d[iî]me/i.test(t||'')?'dime':/offrande/i.test(t||'')?'offr':'autre';
function compute(){
  const {L,sub}=filters();const names=new Set(sub.filter(c=>!ST.egl||nz(c.nom)===nz(ST.egl)).map(c=>nz(c.nom)));
  const info=new Map(L.map(c=>[nz(c.nom),c]));
  const rows=(db.entrees||[]).filter(e=>e&&names.has(nz(e.egl))&&(!ST.from||String(e.date||'')>=ST.from)&&(!ST.to||String(e.date||'')<=ST.to)&&!/annul|rejet/i.test(e.st||''));
  const devs=[...new Set(rows.map(e=>e.dev||'USD'))].sort();const dev=ST.dev&&devs.includes(ST.dev)?ST.dev:(devs.includes('USD')?'USD':(devs[0]||''));
  const R=rows.filter(e=>(e.dev||'USD')===dev);
  const agg=(keyf,labf)=>{const o={dime:new Map(),offr:new Map(),autre:new Map()};R.forEach(e=>{const k=keyf(e);if(!k)return;const c=cat(e.type),m=o[c];const v=m.get(k)||{n:labf(e,k),t:0,g:e.egl||''};v.t+=(+e.montant||0);m.set(k,v)});return o};
  const eg=agg(e=>nz(e.egl),e=>(info.get(nz(e.egl))||{}).nom||e.egl);
  const gr=agg(e=>nz((info.get(nz(e.egl))||{}).groupe),e=>(info.get(nz(e.egl))||{}).groupe);
  const mb=agg(e=>nz(e.pers),e=>String(e.pers||'').trim());
  /* transferts de membres : cumul (membres au statut Transféré + dossiers archivés) */
  const seen=new Set(),T=[];(db.membres||[]).forEach(m=>{if(m&&m.statut==='Transféré'&&!seen.has(m.id)){seen.add(m.id);T.push(m.egl)}});(db.archMembres||[]).forEach(a=>{if(a&&a.mid&&!seen.has(a.mid)){seen.add(a.mid);T.push(a.egl)}});
  const TT=T.filter(g=>names.has(nz(g)));const by=(f)=>{const m=new Map();TT.forEach(g=>{const c=info.get(nz(g))||{};const k=f(c,g)||'(non renseigné)';m.set(k,(m.get(k)||0)+1)});return [...m.entries()].sort((a,b)=>b[1]-a[1])};
  return {dev,devs,eg,gr,mb,tr:{total:TT.length,fed:by(c=>c.fed),district:by(c=>c.district),egl:by((c,g)=>(c.nom||g)),groupe:by(c=>c.groupe)},n:R.length}}
const top3=m=>[...m.values()].sort((a,b)=>b.t-a.t).slice(0,3);
function t3box(title,o,dev){const col=(k,l)=>{const L=top3(o[k]);return `<div><b>${l}</b><ol>${L.length?L.map(x=>`<li>${E(x.n)}${/Membres/.test(title)&&x.g?` <span class=mut>(⛪ ${E(x.g)})</span>`:''} — <b>${money(x.t)}</b> ${E(dev)}</li>`).join(''):'<li class=mut>Aucune donnée</li>'}</ol></div>`};
  return `<h4 style="margin:12px 0 4px">${title}</h4><div class=t3>${col('dime','💰 Dîmes')}${col('offr','🙏 Offrandes')}${col('autre','➕ Autres contributions')}</div>`}
const trTable=(t,rows)=>`<div><b>${t}</b><table>${rows.length?rows.map(r=>`<tr><td>${E(r[0])}</td><td style="text-align:right"><b>${r[1]}</b></td></tr>`).join(''):'<tr><td class=mut>—</td></tr>'}</table></div>`;
function render(){const box=G('v29stOut');if(!box)return;const r=compute();
  box.innerHTML=`<p class=mut><small>Devise comptée : <b>${E(r.dev||'—')}</b> · ${r.n} versement(s) pris en compte.</small></p>`+
   t3box('⛪ Top 3 des Églises',r.eg,r.dev)+t3box('👥 Top 3 des Groupes',r.gr,r.dev)+t3box('🧑 Top 3 des Membres',r.mb,r.dev)+
   `<h4 style="margin:12px 0 4px">🔄 Nombre cumulé de transferts : ${r.tr.total}</h4><div class=t3>${trTable('Par Fédération',r.tr.fed)}${trTable('Par District',r.tr.district)}${trTable('Par Église',r.tr.egl)}${trTable('Par Groupe',r.tr.groupe)}</div>`}
window.v29StSet=function(k,v){ST[k]=v;if(['fed','district','union','groupe'].includes(k)&&!(k==='fed'&&0))ST.egl='';build();};
function build(){const host=G('v29st');if(!host)return;const {L,sub}=filters();const devs=compute().devs;
  const sel=(id,k,label,vals)=>`<div><label>${label}</label><select onchange="v29StSet('${k}',this.value)">${opt('Tous',vals,ST[k])}</select></div>`;
  host.querySelector('.f').innerHTML=sel('','fed','Fédération',[...new Set([...(window.gFeds?gFeds():[]),...uniq(L,'fed')])].filter(f=>L.some(c=>nz(c.fed)===nz(f))||true))+sel('','district','District',uniq(L,'district'))+sel('','union','Union',uniq(L,'union'))+sel('','groupe','Groupe',uniq(L,'groupe'))+
   `<div><label>Église</label><select onchange="v29StSet('egl',this.value)">${opt('Toutes',sub.map(c=>c.nom).sort((a,b)=>a.localeCompare(b,'fr')),ST.egl)}</select></div>`+
   `<div><label>Devise</label><select onchange="v29StSet('dev',this.value)">${devs.map(d=>`<option${d===compute().dev?' selected':''}>${E(d)}</option>`).join('')||'<option>—</option>'}</select></div>`+
   `<div><label>Du</label><input type=date value="${E(ST.from)}" onchange="v29StSet('from',this.value)"></div><div><label>Au</label><input type=date value="${E(ST.to)}" onchange="v29StSet('to',this.value)"></div>`;
  render()}
window.v29StReset=function(){Object.keys(ST).forEach(k=>ST[k]='');build()};
window.v29StPrint=function(){try{const o=G('v29stOut');if(o&&window.printDoc)printDoc('<h2>Statistiques — Top 3 et transferts</h2>'+o.innerHTML)}catch(e){}};
function inject(){try{const old=G('v29st');if(old)old.remove();return;const out=G('fedOut');if(!out||!out.parentNode)return;
  const c=document.createElement('div');c.id='v29st';c.className='card';
  c.innerHTML='<h3>🏆 Top 3 et filtres globaux</h3><p class=mut>Filtrez par fédération, district, union, période, église et groupe. Les classements s’appliquent à la devise choisie.</p><div class=f></div><div class=row style="margin-top:8px"><button type=button onclick="v29StReset()">↺ Réinitialiser</button><button type=button onclick="v29StPrint()">🖨️ Imprimer</button></div><div id=v29stOut></div>';
  out.parentNode.insertBefore(c,out);build()}catch(e){try{console.warn('v29b',e)}catch(x){}}}
setInterval(inject,600);
new MutationObserver(()=>{if(G('fedOut')&&!G('v29st'))inject()}).observe(document.documentElement,{childList:true,subtree:true});

/* ---- Écouter les enseignements : plus de profils / accès Administrateur et Pasteurs ---- */
function cleanEns(){try{if(typeof cur==='undefined'||cur!=='enseign')return;const m=G('main');if(!m)return;
  [...m.children].forEach(c=>{const t=(c.querySelector('h3,h4,b')||c).textContent||'';if(/Pasteurs et administrateurs|Responsables|Affectations valid|Annonce officielle/i.test(t)&&!/Écouter les enseignements/.test(t))c.remove()})}catch(e){}}
setInterval(cleanEns,500);
new MutationObserver(cleanEns).observe(document.documentElement,{childList:true,subtree:true});
})();

