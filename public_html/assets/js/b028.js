
/* =====================================================================
   GEGISS V1.22
   1. « Questions à cocher » : réservées au Président / Secrétaire / Trésorier fédéral
   2. Annonces et communiqués publiés par chaque fédération → page d'accueil
   3. Même carte « Collaboration avec la fédération » + même formulaire partout
      (départements, G.C.V, Développement, Ministère personnel, École du sabbat, Gestion des biens)
   ===================================================================== */
(function(){
'use strict';
if(window.__v22)return;window.__v22=1;
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const warn=(w,e)=>{try{console.warn('V1.22',w,e)}catch(x){}};
const isIn=()=>{try{return !!me}catch(e){return false}};
const frd=d=>{if(!d)return '—';const p=String(d).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d)};
const BUREAU=/^(Président|Trésorier|Secrétaire) fédéral$/;
const fedMeX=()=>{try{return window.fedMe&&window.fedMe()}catch(e){return null}};
const isBureau=r=>!!r&&BUREAU.test(String(r.fedRole||'').trim());
/* directeur de département fédéral = compte fédéral qui n'est pas du bureau et qui porte un département */
const deptOnly=()=>{const r=fedMeX();return !!r&&!isBureau(r)&&(!!r.departmentHead||!!String(r.fedDept||'').trim())};
const canPublish=()=>{const r=fedMeX();if(r)return isBureau(r);try{return isIn()&&String(me.role||'').toLowerCase()==='admin'}catch(e){return false}};

if(!G('v22css')){const s=document.createElement('style');s.id='v22css';s.textContent=`
.v22ann{border-left:5px solid var(--acc,#c8962e)}
.v22ann h3{margin:0 0 6px}
.v22i{padding:10px 0;border-top:1px solid #e3e8ec}
.v22i:first-of-type{border-top:0}
.v22i p{margin:4px 0;white-space:pre-wrap}
.v22tg{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#fff1d6;color:#8a5a00;margin-right:6px}
.v22tg.c{background:#e4eef8;color:#1d4a6b}
.v22who{margin:0 0 8px}
`;document.head.appendChild(s)}

/* =====================================================================
   1. QUESTIONS À COCHER : bureau fédéral uniquement
   ===================================================================== */
const _q=window.fedQOk;
if(typeof _q==='function'&&!_q.__v22){
  const w=function(k){if(deptOnly())return false;return _q.apply(this,arguments)};
  w.__v22=1;window.fedQOk=w;
}
function gateQuestions(){
  const rb=G('fedReportBtn');if(!rb)return;
  if(!deptOnly())return;
  const root=G('root');
  const hide=el=>{if(el&&el.style.display!=='none')el.style.display='none'};
  const qc=[...root.querySelectorAll('.card')].find(c=>/Questions à cocher/.test((c.querySelector('h3')||{}).textContent||''));
  if(qc){hide(qc.querySelector('h3'));hide(qc.querySelector('.perm'))}
  hide(rb);hide(G('fedPrintBtn'));
  const t2=G('fedChartsOn');if(t2)hide(t2.closest('.fed-report-tools'));
  hide(G('fedOut'));
  const first=[...root.querySelectorAll('.admc')].find(c=>c.querySelector('#qfed'));if(first)hide(first);
  if(!G('v22who')&&qc){
    const r=fedMeX(),n=document.createElement('div');n.id='v22who';n.className='card v22who';
    n.innerHTML=`<h3 style="margin:0 0 4px">🏛️ Espace du directeur fédéral${r&&r.fedDept?' — '+E(r.fedDept):''}</h3><p class=mut style="margin:0"><small>Les indicateurs et rapports de la fédération sont réservés au Président, au Secrétaire et au Trésorier fédéral. Vous gardez la messagerie, le courrier et votre lien avec les départements des églises.</small></p>`;
    qc.insertAdjacentElement('beforebegin',n);
  }
}

/* =====================================================================
   2. ANNONCES ET COMMUNIQUÉS
   ===================================================================== */
function allFeds(){
  return Array.from(new Set([...(window.entMerge?entMerge():['ACO','MIKIN','UCO']),...(db.fedResp||[]).map(x=>x.fed),...(db.eglises||[]).map(x=>x.federation||x.fed)].map(x=>String(x||'').trim()).filter(x=>x&&!(window.entGone&&entGone(x)))));
}
function myFeds(){
  const r=fedMeX();if(!r)return allFeds();
  return String(r.fed||'').toUpperCase()==='UCO'?allFeds():[r.fed];
}
function churchFed(egl){
  let f='';try{f=(window.fedOfChurch&&window.fedOfChurch(egl))||''}catch(e){}
  if(!f&&db.eg)f=db.eg.federation||db.eg.fed||'';
  return String(f||'').trim();
}
function annFor(egl){
  const f=churchFed(egl),t=today();
  return (db.fedAnn||[]).filter(a=>a&&(!a.fin||a.fin>=t)&&(!f||[f,'UCO'].some(x=>Z(x)===Z(a.fed)))).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,6);
}
const pj=a=>(a||[]).map(x=>`<a class=chip download="${E(x.n)}" href="${x.d}">📎 ${E(x.n)}</a>`).join(' ');
function annItems(L){
  return L.map(a=>`<div class=v22i><span class="v22tg ${a.type==='Communiqué'?'c':''}">${a.type==='Communiqué'?'📣 Communiqué':'📢 Annonce'} · ${E(a.fed)}</span><b>${E(a.titre)}</b> <small class=mut>${E(frd(a.date))}</small><p>${E(a.txt)}</p>${pj(a.att)}</div>`).join('');
}
function annCard(egl){
  const L=annFor(egl);if(!L.length)return null;
  const c=document.createElement('div');c.id='v22ann';c.className='card v22ann';
  c.innerHTML=`<h3>📢 Annonces et communiqués</h3>${annItems(L)}`;return c;
}
function injectAnn(){
  if(G('v22ann'))return;
  const root=G('root');if(!root)return;
  const dash=G('v15dash');
  let anchor=null,where='afterend',egl='';
  if(dash&&isIn()){anchor=dash;where='beforebegin';try{egl=curEgl()}catch(e){}}
  else if(window.__v22mid&&root.querySelector('.v16hero2')){
    const m=(db.membres||[]).find(x=>x.id===window.__v22mid);egl=(m&&m.egl)||(db.eg&&db.eg.nom)||'';
    anchor=root.querySelector('.v16hero2');
    const nx=G('v17pv');if(nx)anchor=nx;
  }else if(window.__v22hub&&/Écouter les enseignements/.test(root.textContent)&&root.querySelector('.card .row')){
    egl=window.__v22hub;anchor=root.querySelector('.card .row');
  }
  if(!anchor)return;
  const c=annCard(egl);if(!c)return;
  anchor.insertAdjacentElement(where,c);
}
['memberHome','pubHub'].forEach(n=>{
  const f=window[n];if(typeof f!=='function'||f.__v22)return;
  const w=function(a){if(n==='memberHome'){window.__v22mid=a;window.__v22hub=null}else{window.__v22hub=a;window.__v22mid=null}return f.apply(this,arguments)};
  w.__v22=1;window[n]=w;
});
const _go=window.go;
if(typeof _go==='function'&&!_go.__v22){const g=function(){window.__v22mid=null;window.__v22hub=null;return _go.apply(this,arguments)};g.__v22=1;window.go=g}

/* Publication (bureau fédéral et administrateur) */
window.v22AnnUI=function(){
  if(!canPublish())return alert('Seuls le Président, le Secrétaire et le Trésorier fédéral peuvent publier.');
  att=[];
  const feds=myFeds(),mine=(db.fedAnn||[]).filter(a=>feds.some(f=>Z(f)===Z(a.fed))).sort((a,b)=>(b.ts||0)-(a.ts||0));
  const t=today();
  const list=mine.length?mine.map(a=>`<div class=v22i><span class="v22tg ${a.type==='Communiqué'?'c':''}">${E(a.type)} · ${E(a.fed)}</span><b>${E(a.titre)}</b> <small class=mut>${E(frd(a.date))}${a.fin?' → '+E(frd(a.fin)):''}${a.fin&&a.fin<t?' · expirée':''}</small><p>${E(a.txt)}</p>${pj(a.att)}<p><button class=ko onclick="v22AnnDel('${E(a.id)}')">🗑 Supprimer</button></p></div>`).join(''):'<p class=mut>Aucune publication pour le moment.</p>';
  $('root').innerHTML=admShell(`<div class="card admc"><div class=admhd><div><h2>📢 Annonces et communiqués</h2><p class=mut>Ce que vous publiez ici s’affiche sur la page d’accueil des églises de la fédération choisie.</p></div></div>
  <label>Fédération</label><select id=v22f>${feds.map(f=>`<option>${E(f)}</option>`).join('')}</select>
  <label>Type</label><select id=v22t><option>Annonce</option><option>Communiqué</option></select>
  <label>Titre</label><input id=v22ti maxlength=120>
  <label>Texte</label><textarea id=v22tx rows=5></textarea>
  <label>Afficher jusqu’au (facultatif)</label><input type=date id=v22fin>
  <label>Pièce jointe (facultatif)</label>${attUI()}
  <p><button class=pri onclick="v22AnnSave()">📢 Publier</button></p><p id=v22e class=err></p></div>
  <div class=card><h3>Publications</h3>${list}</div>
  <p class=row style="justify-content:flex-start"><button onclick="adminQueryUI()">← Retour</button><button class=ko onclick="admExit()">🚪 Sortir</button></p>`,'',true,'adminQueryUI()');
};
window.v22AnnSave=function(){
  const e=t=>{const x=G('v22e');if(x)x.textContent=t},v=i=>((G(i)||{}).value||'').trim();
  if(!canPublish())return e('Publication non autorisée.');
  const fed=v('v22f'),type=v('v22t'),titre=v('v22ti'),txt=v('v22tx'),fin=v('v22fin');
  if(!fed||!titre||!txt)return e('Choisissez la fédération, puis écrivez un titre et un texte.');
  if(fin&&fin<today())return e('La date de fin est déjà passée.');
  db.fedAnn=Array.isArray(db.fedAnn)?db.fedAnn:[];
  const a={id:uid(),fed,type,titre,txt,date:today(),fin,att:[...att],by:(fedMeX()&&fedMeX().nom)||(me&&me.nom)||'—',ts:Date.now()};
  db.fedAnn.push(a);
  if(!save()){db.fedAnn.pop();return e('Publication non enregistrée : mémoire de l’appareil pleine (pièce jointe trop lourde ?).')}
  try{log((type==='Communiqué'?'Communiqué':'Annonce')+' publié(e) pour '+fed+' : '+titre,a.by,'Responsable fédéral');save()}catch(x){}
  att=[];window.v22AnnUI();
};
window.v22AnnDel=async function(id){
  if(!canPublish())return;
  const a=(db.fedAnn||[]).find(x=>x.id===id);if(!a)return;
  if(!myFeds().some(f=>Z(f)===Z(a.fed)))return;
  let ok=true;try{ok=await ensAsk('Supprimer « '+a.titre+' » ?')}catch(e){}
  if(!ok)return;
  db.fedAnn=db.fedAnn.filter(x=>x.id!==id);save();window.v22AnnUI();
};
function addAnnBtn(){
  const rb=G('fedReportBtn');if(!rb||G('v22annBtn')||!canPublish())return;
  const b=document.createElement('button');b.id='v22annBtn';b.type='button';b.className='pri';b.textContent='📢 Annonces & communiqués';b.setAttribute('onclick','v22AnnUI()');
  rb.insertAdjacentElement('afterend',b);
}

/* =====================================================================
   3. COLLABORATION AVEC LA FÉDÉRATION : même carte, même formulaire partout
   ===================================================================== */
const FD={
  musique:['🎵','Musique',['musique','musical','musique et chorales']],mifem:['👩','Mifem',['mifem','ministère de la femme']],dorcas:['🧵','Dorcas',['dorcas']],
  coordmiss:['🌍','Coordinateur missionnaire',['coordinateur missionnaire','coordonnateur missionnaire','missionnaire']],publication:['📚','Ministère de publication',['publication','ministère de publication']],
  ja:['🧭','Jeunesse Adventiste (J.A)',['jeunesse adventiste','j.a','jeunesse']],enfants:['🧒','Ministère des enfants',['ministère des enfants','enfants']],communication:['📡','Communication',['communication']],
  education:['🎓','Éducation',['éducation','education']],viefamille:['👪','Vie et familles',['vie et familles','vie et santé']],gcv:['🧭','G.C.V',['g.c.v','gcv']],
  ecole:['📖','École du sabbat',['école du sabbat','ecole du sabbat']],developpement:['🌱','Développement',['développement','developpement']],minperso:['🙋','Ministère personnel',['ministère personnel']],
  biens:['🏠','Audit',['audit','biens','gestion des biens']]
};
const dname=k=>(FD[k]||[])[1]||k;
const egName=()=>{try{if(typeof eg==='function')return eg()}catch(e){}return (db.eg&&db.eg.nom)||''};
const localIdOf=k=>'churchdept:'+String(me&&me.id||'guest')+':'+k+':'+Z(egName()).replace(/[^a-z0-9]/g,'').slice(0,18);
function dirsFor(k,f){
  const keys=(FD[k]||[])[2]||[dname(k)];
  return (db.fedResp||[]).filter(r=>!r.blocked&&Z(r.fed)===Z(f)&&(keys.some(a=>Z(r.fedDept||'').includes(Z(a)))||keys.some(a=>Z((r.fedRole||'')+' '+(r.poste||'')+' '+(r.nom||'')).includes(Z(a))))&&(/responsable|directeur|directrice|dir\.?|departement|dept/.test(Z((r.fedRole||'')+' '+(r.poste||'')))||keys.some(a=>Z(r.fedRole).includes(Z(a)))));
}
window.depFedChat=function(k){
  if(!FD[k])return;
  const fedChoices=allFeds().sort((a,b)=>a.localeCompare(b));
  const rawFed=String((db.eg&&(db.eg.fed||db.eg.federation||db.eg.federationCode||db.eg.unionFed))||'').trim();
  const sug=fedChoices.find(f=>f.toUpperCase()===rawFed.toUpperCase())||fedChoices.find(f=>rawFed&&rawFed.toUpperCase().includes(f.toUpperCase()))||churchFed(egName())||'ACO';
  const old=G('depFedModal');if(old)old.remove();
  const box=document.createElement('div');box.id='depFedModal';box.style='position:fixed;inset:0;z-index:99999;background:#0008;display:flex;align-items:center;justify-content:center;padding:12px';
  box.innerHTML=`<div class=card style="width:min(760px,100%);max-height:90vh;overflow:auto;background:var(--card,#fff)"><div class=row><h3 style="margin:0">💬 ${E(dname(k))} — Église ↔ Fédération</h3><button onclick="document.getElementById('depFedModal').remove()">Fermer ✕</button></div><p class=mut>Église : ${E(egName())}. Choisissez la fédération pour trouver le directeur du même département.</p><label>Fédération</label><select id=depFedPick onchange="depFedLoad('${k}')">${fedChoices.map(f=>`<option value="${E(f)}"${f.toUpperCase()===String(sug).toUpperCase()?' selected':''}>${E(f)}</option>`).join('')}</select><div id=depFedBody style="margin-top:10px"></div></div>`;
  document.body.appendChild(box);window.depFedLoad(k);
};
window.depFedLoad=function(k){
  const body=G('depFedBody'),pick=G('depFedPick');if(!FD[k]||!body||!pick)return;
  const f=pick.value,dirs=dirsFor(k,f),nm=dname(k);
  if(!dirs.length){body.innerHTML=`<p class=err>Aucun directeur fédéral correspondant à « ${E(nm)} » n’est enregistré pour ${E(f)}. Demandez à l’administrateur d’enregistrer son compte et d’indiquer clairement son rôle (ex. « Directeur fédéral de ${E(nm)} »).</p>`;return}
  const id=window._depFedTarget&&dirs.some(x=>x.id===window._depFedTarget)?window._depFedTarget:dirs[0].id;window._depFedTarget=id;
  const localId=localIdOf(k);
  const L=(db.fchat||[]).filter(m=>(m.from===localId&&m.to===id)||(m.from===id&&m.to===localId)).sort((a,b)=>(a.ts||0)-(b.ts||0));
  body.innerHTML=`<label>Directeur fédéral</label><select id=depFedDir onchange="window._depFedTarget=this.value;depFedLoad('${k}')">${dirs.map(x=>`<option value="${E(x.id)}"${x.id===id?' selected':''}>${E(x.nom)} — ${E(x.fedRole||'Responsable départementaire')}</option>`).join('')}</select><div style="border:1px solid var(--line,#ddd);border-radius:10px;padding:10px;margin:10px 0;max-height:280px;overflow:auto" id=depFedMsgs>${L.map(m=>`<div style="margin:7px 0;text-align:${m.from===localId?'right':'left'}"><span style="display:inline-block;background:${m.from===localId?'#d9f4df':'#edf1f5'};padding:8px 10px;border-radius:10px;max-width:90%">${E(m.txt||'').replace(/\n/g,'<br>')}<small style="display:block;opacity:.7">${E(m.by||'')} · ${new Date(m.ts||Date.now()).toLocaleString('fr-FR')}</small></span></div>`).join('')||'<p class=mut>Aucun message. Vous pouvez commencer la conversation.</p>'}</div><textarea id=depFedTxt rows=3 placeholder="${k==='biens'?'Écrire au directeur fédéral d’audit…':'Écrire au directeur fédéral de '+E(nm)+'…'}"></textarea><div class=row><button class=pri onclick="depFedSend('${k}')">➤ Envoyer</button><small class=mut>Le directeur fédéral retrouvera ce message dans sa messagerie fédérale.</small></div>`;
  const mb=G('depFedMsgs');if(mb)mb.scrollTop=mb.scrollHeight;
};
window.depFedSend=function(k){
  const t=G('depFedTxt'),dir=(db.fedResp||[]).find(x=>x.id===window._depFedTarget);
  if(!FD[k]||!t||!dir)return;
  const txt=t.value.trim();if(!txt)return;
  const by=((me&&me.nom)||'Responsable département')+' — '+egName();
  db.fchat=db.fchat||[];
  db.fchat.push({id:uid(),ts:Date.now(),date:today(),from:localIdOf(k),to:dir.id,ff:dir.fed,tf:dir.fed,by,localName:by,txt,r:0});
  save();
  try{if(window.GS&&GS.cfgOn&&GS.cfgOn())GS.sync()}catch(e){}
  t.value='';window.depFedLoad(k);
};
const COLLAB_TXT='Le responsable de ce département dans l’église peut écrire directement au directeur fédéral portant le même nom de département. Les réponses restent accessibles dans cette conversation.';
function collabHTML(k){
  const lab=k==='biens'?'Écrire au directeur fédéral d’audit':'Écrire au directeur fédéral de '+E(dname(k));
  return `<div class=card data-v22collab="${k}"><h3>🤝 Collaboration avec la fédération</h3><p class=mut>${COLLAB_TXT}</p><button class=pri onclick="depFedChat('${k}')">💬 ${lab}</button></div>`;
}
/* modules qui n'avaient pas (ou avaient un autre) formulaire : même carte ajoutée à la fin, rien n'est retiré */
['ecole'].forEach(k=>{/* V1.53 : « biens » retiré — la carte #gbaud (audit fédéral) est l'unique instance */
  const v=V[k];
  if(typeof v!=='function'||v.__v22)return;
  const w=function(){const r=v.apply(this,arguments);return (typeof r==='string'&&r.indexOf('Collaboration avec la fédération')<0)?r+collabHTML(k):r};
  w.__v22=1;V[k]=w;
});
/* texte identique partout */
function unifyCollab(){
  document.querySelectorAll('#main .card').forEach(c=>{
    const h=c.querySelector('h3');if(!h||!/Collaboration avec la fédération/.test(h.textContent))return;
    const p=c.querySelector('p.mut');if(p&&p.textContent!==COLLAB_TXT)p.textContent=COLLAB_TXT;
  });
}

/* ---------- Orchestration ---------- */
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(decorate,100)});
function observe(){if(document.body)obs.observe(document.body,{childList:true,subtree:true})}
function decorate(){
  if(busy)return;busy=true;obs.disconnect();
  try{[gateQuestions,addAnnBtn,injectAnn,unifyCollab].forEach(f=>{try{f()}catch(e){warn(f.name,e)}})}
  finally{observe();busy=false}
}
observe();setTimeout(decorate,300);
})();

