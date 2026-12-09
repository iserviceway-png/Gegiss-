
/* ===== V1.18 : classements fédéraux, circuit « Enregistrer et envoyer au Pasteur » (documents et correspondance inter-église), Demande de transfert déplacée, départements sans activités, compte du membre (Camp meeting, École du Sabbat, Chorale). Tout s'ajoute : les données existantes ne sont jamais supprimées, seulement masquées à l'écran. ===== */
(function(){
'use strict';
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const warn=(t,e)=>{try{console.warn('V1.18 '+t,e)}catch(_){}};
const isIn=()=>{try{return !!me}catch(e){return false}};
const egNow=()=>{try{return curEgl()}catch(e){return ''}};
const fr=d=>{if(!d)return '—';const p=String(d).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d)};
const nowHM=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const isSec=()=>isIn()&&(['admin','secretaire'].includes(me.role)||GL(['secretariat'],'edit'));
const isPas=()=>isIn()&&(['admin','pasteur'].includes(me.role)||GL(['secretariat'],'edit'));
const roleName=()=>{try{return roleLabel(me.role)}catch(e){return ''}};
const toast=(m,k)=>{try{window.v17Toast?window.v17Toast(m,k):0}catch(e){}};
const fmtN=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const pushTrace=(o,st,action,note)=>{o.trace=o.trace||[];o.trace.push({st:st||'',action,par:(isIn()&&me.nom)||'—',role:roleName(),date:today(),time:nowHM(),ts:Date.now(),note:note||''})};
const traceBlock=o=>{const L=(o&&o.trace)||[];if(!L.length)return '';return `<details class="trc v18trc"><summary>🧾 Traçabilité (${L.length} étape${L.length>1?'s':''})</summary><ol>${L.map(x=>`<li><b>${E(x.action)}</b><br><small>${E(x.par||'—')}${x.role?' ('+E(x.role)+')':''} — ${E(fr(x.date))} ${E(x.time||'')}${x.note?' · « '+E(x.note)+' »':''}</small></li>`).join('')}</ol></details>`};

/* ---------- Styles ---------- */
if(!G('v18css')){const s=document.createElement('style');s.id='v18css';s.textContent=`
.v18rank h3{margin:0 0 4px}.v18tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.v18tools select{width:auto;min-height:40px;border-radius:10px}
.v18grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-top:10px}
.v18box{border:1px solid var(--bd);border-radius:16px;padding:12px;background:#fff}
.v18box h4{margin:0 0 8px;font:700 14px Georgia,serif;color:var(--pri)}
.v18pod{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--bd)}.v18pod:first-of-type{border-top:0}
.v18pod .m{flex:0 0 32px;font-size:22px;text-align:center}.v18pod .n{flex:1;min-width:0}.v18pod .n b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.v18pod .n small{color:var(--mut)}.v18pod .v{font-weight:700;white-space:nowrap}
.v18big{background:linear-gradient(135deg,var(--pri),var(--pri2,#1f5a7f));color:#fff;border-radius:16px;padding:14px;margin-top:10px}.v18big small{opacity:.85}.v18big b{display:block;font:700 20px Georgia,serif}
.v18kv{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin-top:8px;font-size:14px}.v18kv span:nth-child(odd){opacity:.8}
.v18acc{border-left:5px solid var(--acc);border-radius:14px}
.v18sub{border:1px solid var(--bd);border-radius:14px;padding:10px 12px;margin:8px 0;background:#fafcfd}.v18sub h4{margin:0 0 4px}
.v18sub table{width:100%}.v18sub th,.v18sub td{font-size:13px;padding:5px 6px}
`;document.head.appendChild(s)}

/* =====================================================================
   1. FÉDÉRATION : CLASSEMENTS ET INDICATEURS
   ===================================================================== */
function fedScope(){
  const sel=G('qfed'),v=sel?sel.value:((window._fedSession&&window._fedSession.fed)||'ACO');
  let names=[];try{names=window.fedChurches?window.fedChurches(v):knownEglises()}catch(e){names=[]}
  return {v,names};
}
function fedName(e){try{return (window.fedOfChurch&&window.fedOfChurch(e))||'ACO'}catch(x){return 'ACO'}}
function inPeriod(d,mode){
  if(mode==='tout'||!d)return true;const n=new Date(),s=String(d).slice(0,10);
  if(mode==='annee')return s.slice(0,4)===String(n.getFullYear());
  if(mode==='mois')return s.slice(0,7)===today().slice(0,7);
  if(mode==='trim'){const a=(q=>new Date((q).getTime()-(q).getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date(n.getFullYear(),Math.floor(n.getMonth()/3)*3,1));return s>=a&&s<=today()}
  return true;
}
function rankData(names,dev,mode){
  const set=new Set(names.map(Z)),inSet=e=>e&&set.has(Z(e));
  const eg={},mb={},dp={};
  const bump=(map,key,cat,v,meta)=>{const o=map[key]=map[key]||Object.assign({d:0,o:0,a:0},meta);o[cat]+=v};
  const add=(egl,pers,cat,v,date,devise)=>{
    if(!(v>0)||!inSet(egl)||(devise||'USD')!==dev||!inPeriod(date,mode))return;
    bump(eg,Z(egl),cat,v,{egl});
    if(pers)bump(mb,Z(pers)+'|'+Z(egl),cat,v,{nom:pers,egl});
  };
  (db.entrees||[]).forEach(e=>add(e.egl,e.pers,e.type==='Dîme'?'d':e.type==='Offrande'?'o':'a',+e.montant,e.date,e.dev));
  (db.camp||[]).forEach(e=>add(e.egl,e.pers,'a',+e.montant,e.date,e.dev));
  ((db.ecole&&db.ecole.contributions)||[]).forEach(c=>add(c.egl,c.member,'a',+c.montant,c.date,c.dev));
  (db.chorFin||[]).forEach(c=>{if(c.s==='E')add(c.egl,c.pers,'a',+c.montant,c.date,c.dev)});
  /* départements : fonds mobilisés (entrées de caisse du département) */
  const names18={};try{(window.DEPS_CAT||[]).forEach(d=>names18[d[0]]=d[2])}catch(e){}
  Object.assign(names18,{gcv:'G.C.V',developpement:'Développement',minperso:'Ministère personnel'});
  const dpAdd=(egl,key,v,date,devise,src)=>{if(!(v>0)||!inSet(egl)||(devise||'USD')!==dev||!inPeriod(date,mode))return;const k=Z(egl)+'|'+key;const o=dp[k]=dp[k]||{egl,dept:names18[key]||key,v:0};o.v+=v};
  (db.depFin||[]).forEach(x=>{if(x.s==='E')dpAdd(x.egl,x.dep,+x.montant,x.date,x.dev)});
  (db.chorFin||[]).forEach(x=>{if(x.s==='E')dpAdd(x.egl,'musique',+x.montant,x.date,x.dev)});
  /* effectif des églises */
  const eff={};
  (db.membres||[]).forEach(m=>{if(!m||!inSet(m.egl))return;if(['Radié','Transféré'].includes(m.statut))return;const k=Z(m.egl);eff[k]=eff[k]||{egl:m.egl,n:0};eff[k].n++});
  return {eg:Object.values(eg),mb:Object.values(mb),dp:Object.values(dp),eff:Object.values(eff)};
}
const MEDAL=['🥇','🥈','🥉'];
function podium(list,keyFn,labelFn,subFn,dev){
  const L=list.filter(x=>keyFn(x)>0).sort((a,b)=>keyFn(b)-keyFn(a)).slice(0,3);
  if(!L.length)return '<p class=mut style="margin:0">Aucune donnée pour cette période.</p>';
  return L.map((x,i)=>`<div class=v18pod><div class=m>${MEDAL[i]}</div><div class=n><b>${E(labelFn(x))}</b>${subFn?`<small>${E(subFn(x))}</small>`:''}</div><div class=v>${fmtN(keyFn(x))} ${E(dev)}</div></div>`).join('');
}
function rankHTML(){
  const sc=fedScope(),dev=(G('v18dev')||{}).value||'USD',mode=(G('v18per')||{}).value||'annee';
  const R=rankData(sc.names,dev,mode);
  const cats=[['d','Dîme','💰'],['o','Offrandes','🎁'],['a','Autres contributions','🤝']];
  let h='<h3 style="margin:14px 0 4px">⛪ 3 premières églises — contributions</h3><div class=v18grid>';
  cats.forEach(([k,l,i])=>{h+=`<div class=v18box><h4>${i} ${l}</h4>${podium(R.eg,x=>x[k],x=>x.egl,x=>fedName(x.egl),dev)}</div>`});
  h+='</div><h3 style="margin:16px 0 4px">👤 3 premiers membres donateurs</h3><div class=v18grid>';
  cats.forEach(([k,l,i])=>{h+=`<div class=v18box><h4>${i} ${l}</h4>${podium(R.mb,x=>x[k],x=>x.nom,x=>x.egl,dev)}</div>`});
  h+='</div>';
  const best=R.dp.slice().sort((a,b)=>b.v-a.v)[0];
  h+='<h3 style="margin:16px 0 4px">🏛️ Département le plus mobilisateur de fonds</h3>'+(best?`<div class=v18big><small>Département</small><b>${E(best.dept)}</b><div class=v18kv><span>Fédération</span><span><b style="font:700 15px system-ui">${E(fedName(best.egl))}</b></span><span>Église</span><span><b style="font:700 15px system-ui">${E(best.egl)}</b></span><span>Fonds mobilisés</span><span><b style="font:700 15px system-ui">${fmtN(best.v)} ${E(dev)}</b></span></div></div>`:'<p class=mut>Aucune entrée de caisse de département enregistrée pour cette période.</p>');
  const E3=R.eff.slice().sort((a,b)=>b.n-a.n).slice(0,3);
  h+='<h3 style="margin:16px 0 4px">👥 Église avec le plus grand nombre de membres</h3>'+(E3.length?`<div class=v18big><small>Première église</small><b>${E(E3[0].egl)}</b><div class=v18kv><span>Fédération</span><span><b style="font:700 15px system-ui">${E(fedName(E3[0].egl))}</b></span><span>Membres</span><span><b style="font:700 15px system-ui">${E3[0].n}</b></span></div></div>`+(E3.length>1?`<div class=v18box style="margin-top:10px">${E3.map((x,i)=>`<div class=v18pod><div class=m>${MEDAL[i]}</div><div class=n><b>${E(x.egl)}</b><small>${E(fedName(x.egl))}</small></div><div class=v>${x.n} membres</div></div>`).join('')}</div>`:''):'<p class=mut>Aucun membre enregistré dans cette sélection.</p>');
  return h;
}
function currencies(){const s=new Set(['USD','CDF']);[...(db.entrees||[]),...(db.camp||[]),...(db.depFin||[]),...(db.chorFin||[])].forEach(x=>{if(x&&x.dev)s.add(x.dev)});return [...s]}
function drawRank(){const o=G('v18out');if(o)o.innerHTML=rankHTML()}
window.v18RankDraw=drawRank;
window.v18RankPrint=function(){
  const sc=fedScope();
  try{printDoc('<h2>Fédération — classements et indicateurs</h2><p>Fédération interrogée : <b>'+E(sc.v)+'</b> · Période : <b>'+E((G('v18per').selectedOptions[0]||{}).text)+'</b> · Devise : <b>'+E(G('v18dev').value)+'</b> · Édité le '+E(fr(today()))+'</p>'+G('v18out').innerHTML)}catch(e){warn('print rank',e)}
};
/* Classements : réservés au bureau fédéral (Président, Trésorier, Secrétaire) + administrateur de l'application */
function canSeeRank(){
  try{
    const ses=window._fedSession;
    if(me&&String(me.role||'').toLowerCase()==='admin')return true;
    if(!ses||!window.fedRespById)return false;
    const u=window.fedRespById(ses.user);
    return !!u&&!u.blocked&&/^(Président|Trésorier|Secrétaire) fédéral$/.test(String(u.fedRole||'').trim());
  }catch(e){return false}
}
window.v18CanSeeRank=canSeeRank;
function injectRank(){
  if(!canSeeRank()){const o=G('v18rank');if(o)o.remove();return}
  if(!G('fedReportBtn')||G('v18rank'))return;
  const anchor=G('fedOut');if(!anchor)return;
  const c=document.createElement('div');c.id='v18rank';c.className='card v18rank';
  c.innerHTML=`<h3>🏆 Classements et indicateurs</h3><p class=mut style="margin:0"><small>Calculés sur les églises de la fédération interrogée ci-dessus.</small></p>
  <div class=v18tools><select id=v18per aria-label="Période"><option value=annee>Cette année</option><option value=trim>Ce trimestre</option><option value=mois>Ce mois</option><option value=tout>Depuis toujours</option></select><select id=v18dev aria-label="Devise">${currencies().map(d=>`<option>${E(d)}</option>`).join('')}</select><button type=button onclick="v18RankPrint()" style="width:auto">🖨️ Imprimer</button></div><div id=v18out></div>`;
  anchor.insertAdjacentElement('beforebegin',c);
  ['v18per','v18dev'].forEach(i=>G(i).addEventListener('change',drawRank));
  const q=G('qfed');if(q)q.addEventListener('change',drawRank);
  drawRank();
}

/* =====================================================================
   2. DOCUMENTS, CORRESPONDANCE, TRANSFERT
   ===================================================================== */
/* 2a. Nouveau document : uniquement des documents internes, « Concerné », envoi au Pasteur */
const _frmD=window.frmD;
if(typeof _frmD==='function'&&!_frmD.__v18){
  const f=function(){
    const r=_frmD.apply(this,arguments);
    try{
      const dt=G('f_dtype');
      if(dt){
        const op=[...dt.options].find(o=>o.value==='inter');if(op)op.remove();
        dt.value='internal';try{dt.onchange&&dt.onchange()}catch(e){}
        const lab=dt.previousElementSibling;if(lab&&lab.tagName==='LABEL')lab.style.display='none';dt.style.display='none';
      }
      const mbL=G('f_mb')&&G('f_mb').previousElementSibling;if(mbL&&mbL.tagName==='LABEL')mbL.textContent='Concerné (membre de la base)';
      const dl=G('f_destE');if(dl){dl.style.display='none';const l=dl.previousElementSibling;if(l&&l.tagName==='LABEL')l.style.display='none'}
      const row=G('main').querySelector('.card>.row:last-child');
      if(row&&!row.querySelector('#v18sendD')){
        const pri=row.querySelector('button.pri');
        if(pri){
          const keep=document.createElement('button');keep.type='button';keep.textContent='💾 Garder en brouillon';keep.setAttribute('onclick','svD()');
          pri.id='v18sendD';pri.textContent='📤 Enregistrer et envoyer au Pasteur';pri.setAttribute('onclick','v18SendDoc()');
          pri.insertAdjacentElement('afterend',keep);
        }
      }
      const h=G('main').querySelector('h3');if(h&&!G('v18noteD')){h.insertAdjacentHTML('afterend','<p id=v18noteD class=mut style="margin:0 0 6px"><small>Documents internes uniquement. Les documents destinés à une autre église se préparent dans « Correspondance inter-église ».</small></p>')}
    }catch(e){warn('frmD',e)}
    return r;
  };
  f.__v18=1;window.frmD=f;
}
window.v18SendDoc=function(){
  try{
    const n0=(db.docs||[]).length;
    svD();
    if((db.docs||[]).length>n0){
      const d=db.docs[db.docs.length-1];
      d.sentVia='v18';
      dc(d.id,'send');
      toast('📤 Document envoyé au Pasteur');
    }
  }catch(e){warn('sendDoc',e);toast('Envoi impossible','err')}
};

/* 2b. Correspondance inter-église : Enregistrer et envoyer au Pasteur */
const _frmCorr=window.frmCorr;
if(typeof _frmCorr==='function'&&!_frmCorr.__v18){
  const f=function(){
    const r=_frmCorr.apply(this,arguments);
    try{
      const row=G('main').querySelector('.card>.row:last-child');
      if(row&&!row.querySelector('#v18sendC')){
        const pri=row.querySelector('button.pri');
        if(pri){
          const keep=document.createElement('button');keep.type='button';keep.textContent='💾 Garder en brouillon';keep.setAttribute('onclick','v18SendCorr(true)');
          pri.id='v18sendC';pri.textContent='📤 Enregistrer et envoyer au Pasteur';pri.setAttribute('onclick','v18SendCorr()');
          pri.insertAdjacentElement('afterend',keep);
        }
      }
      const h=G('main').querySelector('h3');if(h&&!G('v18noteC'))h.insertAdjacentHTML('afterend','<p id=v18noteC class=mut style="margin:0 0 6px"><small>Circuit : Secrétariat → Pasteur (validation et signature) → Secrétariat (envoi à l’église) → réception. Chaque étape est tracée.</small></p>');
    }catch(e){warn('frmCorr',e)}
    return r;
  };
  f.__v18=1;window.frmCorr=f;
}
window.v18SendCorr=function(draft){
  try{
    if(!isSec())return alert('Seul le Secrétariat peut préparer un courrier inter-église.');
    const g=i=>((G(i)||{}).value||'').trim();
    const dest=g('f_ca'),type=g('f_ctype'),mb=g('f_cmn'),objet=g('f_cobjet'),contenu=g('f_ccontenu'),mode=g('f_cmode');
    if(!dest||!type||!objet||!contenu)return alert('Église d’accueil, type, objet et contenu sont obligatoires.');
    if(!att.length)return alert('Ajoutez les documents justificatifs.');
    if(/transfert/i.test(type||'')){const _d=(G('f_ca')||{}).value;return window.trfForm&&window.trfForm(null,_d==='__autre'?'':_d)}/* V1.54 */
    if(mb&&window.memberGuard&&!window.memberGuard(mb))return;
    const d={id:uid(),ref:nref('DOC',db.docs),egl:egNow(),type,sens:'Sortant',objet,contenu,mb:mb||'',destE:dest,att:[...att],date:today(),st:'Créé',sec:me.nom,mode,approvalRequired:true,inter:true,trace:[]};
    pushTrace(d,'Créé','Courrier inter-église préparé par le Secrétariat pour « '+dest+' »');
    db.docs.push(d);
    try{log('Courrier inter-église préparé : '+objet+' → '+dest+' ('+d.ref+')')}catch(e){}
    save();
    if(draft){toast('💾 Brouillon enregistré dans le Secrétariat');go('secretariat');return}
    dc(d.id,'send');
    toast('📤 Courrier envoyé au Pasteur');
  }catch(e){warn('sendCorr',e);toast('Envoi impossible','err')}
};
/* Après validation du Pasteur : le Secrétariat envoie à l'église d'accueil (courrier reçu + traçabilité) */
function dispatchInter(d){
  if(!d||!d.inter||d.corrId||!d.destE)return;
  let snap='';
  if(d.mb){const m=(db.membres||[]).find(x=>Z(x.nom)===Z(d.mb));if(m)snap={nom:m.nom,sexe:m.sexe||'',tel:m.tel||'',adr:m.adr||'',dept:m.dept||'',origine:d.egl||egNow()}}
  const c={id:uid(),ref:nref('COR',db.corr),de:d.egl||egNow(),a:d.destE,type:d.type,objet:d.objet,contenu:d.contenu,membre:snap,att:[...(d.att||[])],date:today(),par:(isIn()&&me.nom)||'—',st:'Envoyé',mode:d.mode,approvalRequired:true,docId:d.id,docRef:d.ref,valide:{par:d.pas||'',sig:d.sig||'',date:d.dv||''},trace:[]};
  pushTrace(c,'Envoyé','Validé par le Pasteur'+(d.pas?' ('+d.pas+')':'')+' — envoyé au Secrétariat de « '+d.destE+' »');
  db.corr.push(c);d.corrId=c.id;
  pushTrace(d,'Archivé','Envoyé au Secrétariat de « '+d.destE+' » ('+c.ref+')');
  try{log('Courrier inter-église envoyé : '+d.ref+' → '+d.destE+' ('+c.ref+')')}catch(e){}
  save();
}
const _dc=window.dc;
if(typeof _dc==='function'&&!_dc.__v18){
  const w=function(id,a){
    let pre=null;try{const d=(db.docs||[]).find(x=>x.id===id);if(a==='arc'&&d&&d.inter&&!d.corrId&&(d.approved||d.st==='Validé'))pre=d}catch(e){}
    const r=_dc.apply(this,arguments);
    try{if(pre&&pre.st==='Archivé'){dispatchInter(pre);toast('📤 Courrier envoyé à '+pre.destE);try{go(cur)}catch(e){}}}catch(e){warn('dc18',e)}
    return r;
  };
  w.__v18=1;window.dc=w;
}
/* 2c. Accusé de réception : Pasteur (document reçu) et Secrétariat destinataire (courrier reçu) */
function receptions(){
  if(!isIn())return;let ch=false;
  try{
    if(isPas()){
      (db.docs||[]).forEach(d=>{if(d&&d.st==='Envoyé au Pasteur'&&!d.recuAt&&(!d.egl||Z(d.egl)===Z(egNow())||(me.role==='admin'||GL(['secretariat'],'view')))){d.recuAt=Date.now();pushTrace(d,'Envoyé au Pasteur','Reçu par le Pasteur ('+me.nom+')');ch=true}});
    }
    if((['admin','secretaire','pasteur'].includes(me.role)||GL(['secretariat'],'view'))){
      (db.corr||[]).forEach(c=>{if(c&&Z(c.a)===Z(egNow())&&c.st==='Envoyé'&&!c.recuAt){c.recuAt=Date.now();pushTrace(c,'Envoyé','Reçu par le Secrétariat de « '+egNow()+' »');ch=true}});
    }
  }catch(e){warn('recep',e)}
  if(ch){try{save()}catch(e){}}
}
function decorCorrCards(){
  const main=G('main');if(!main||!isIn())return;
  if(!['correspondance','secretariat'].includes(cur))return;
  const map={};(db.corr||[]).forEach(c=>{if(c.ref)map[c.ref]=c});
  main.querySelectorAll('.card').forEach(card=>{
    if(card.querySelector(':scope>.v18trc'))return;
    const b=card.querySelector(':scope>.row>b');if(!b)return;
    const ref=(b.textContent||'').split(' :')[0].trim(),c=map[ref];if(!c||!(c.trace||[]).length)return;
    card.insertAdjacentHTML('beforeend',traceBlock(c));
  });
  /* bouton d'envoi au lieu de « Archiver » pour un courrier inter-église validé */
  (db.docs||[]).filter(d=>d.inter&&d.st==='Validé'&&!d.corrId).forEach(d=>{
    main.querySelectorAll('button[onclick*="dc(\''+d.id+'\',\'arc\')"]').forEach(bt=>{if(!bt.dataset.v18){bt.dataset.v18=1;bt.textContent='📤 Envoyer à '+d.destE;bt.className='ok'}});
  });
}
/* 2d. Demande de transfert : déplacée dans Correspondance inter-église */
function moveTransferBtn(){
  const main=G('main');if(!main||!isIn())return;
  const old=main.querySelector('#trfCard button[onclick*="trfForm"]');
  if(old&&!old.dataset.v18){
    old.dataset.v18=1;
    const s=document.createElement('button');s.type='button';s.textContent='📮 Créer depuis Correspondance';s.setAttribute('onclick',"go('correspondance')");s.style.width='auto';
    old.insertAdjacentElement('afterend',s);old.remove();
  }
  if(!['correspondance','secretariat'].includes(cur)||!isSec())return;
  const hd=[...main.querySelectorAll('h3')].find(h=>/Correspondance inter/.test(h.textContent));
  if(!hd)return;
  const row=hd.closest('.row')||hd.parentElement;
  if(row&&!row.querySelector('.v18trfb')){
    const b=document.createElement('button');b.type='button';b.className='pri v18trfb';b.textContent='🔄 Demande de transfert';b.setAttribute('onclick','trfForm()');b.style.width='auto';
    row.appendChild(b);
  }
}

/* =====================================================================
   3. DÉPARTEMENTS : plus de champs « Activités »
   ===================================================================== */
function cleanDepts(){
  const main=G('main');if(!main||!isIn())return;
  const isJA=!!window._dep; /* MAJ 04/12-J : onglet Activités rétabli dans tous les départements *//* V1.53 : MIFEM et Musique gardent l'onglet Planning */
  if(isJA)return;
  if(window._dep&&window._dep.tab==='ev'&&cur==='depts'){window._dep.tab='apercu';try{window.depRender()}catch(e){}return}
  main.querySelectorAll('button[onclick*="depTab(\'ev\')"]').forEach(b=>b.remove());
  if(cur==='depts'){
    [...main.querySelectorAll('.card')].forEach(c=>{
      const h=c.querySelector('h3,h4');if(h&&/^\s*(📅\s*)?Prochaines activités/.test(h.textContent)&&c.querySelector('.v17empty,p')&&!c.querySelector('table')&&window._dep)c.remove();
    });
    main.querySelectorAll('p.mut').forEach(p=>{
      if(/activités, finances/.test(p.textContent)&&!p.dataset.v18){p.dataset.v18=1;p.textContent=p.textContent.replace('activités, finances','finances')}
    });
    main.querySelectorAll('.card p.mut').forEach(p=>{if(/ : sorties, formations/.test(p.textContent)&&!p.dataset.v18){p.dataset.v18=1;p.textContent=p.textContent.replace(' : sorties, formations','')}});
  }
}


/* ---------- J.A : « Sorties et formations » conservé, et reporté dans le module Activités global ---------- */
function jaDeptName(egl){
  if(me&&me.role==='departement'&&me.dept&&/jeun|j\.?\s?a\b/i.test(me.dept))return me.dept;
  const d=(db.depts||[]).find(x=>/jeunesse|^j\.?\s?a\.?$/i.test(String(x.nom||''))&&(!x.egl||!egl||Z(x.egl)===Z(egl)));
  return d?d.nom:'Jeunesse Adventiste (J.A)';
}
function syncJA(){
  try{
    if(!db||!Array.isArray(db.depEv))return;
    if(!Array.isArray(db.acts))db.acts=[];
    let ch=false;
    db.depEv.filter(x=>x&&x.dep==='ja').forEach(x=>{
      let a=db.acts.find(y=>y.srcId===x.id);
      if(!a){
        a={id:'acja_'+String(x.id),egl:x.egl||'',nom:x.titre||'',lieu:x.lieu||'',date:x.date||'',dept:jaDeptName(x.egl),budget:x.budget||0,plan:[x.type,x.note].filter(Boolean).join(' — '),etat:x.etat||'Prévue',resp:x.par||'',src:'depEv-ja',srcId:x.id};
        if(a.etat==='Annulée')a.etat='Non réalisée';
        db.acts.push(a);ch=true;
      }else{
        const e=x.etat==='Annulée'?'Non réalisée':(x.etat||'Prévue');
        if(a.etat!==e){a.etat=e;ch=true}
      }
    });
    /* retirer le reflet d'une sortie supprimée */
    const ids=new Set(db.depEv.map(x=>x.id));
    const n=db.acts.length;db.acts=db.acts.filter(a=>a.src!=='depEv-ja'||ids.has(a.srcId));
    if(db.acts.length!==n)ch=true;
    if(ch)save();
  }catch(e){warn('syncJA',e)}
}
['depEvSave','depEvEtat','depDel'].forEach(n=>{
  const f=window[n];
  if(typeof f!=='function'||f.__v18)return;
  const w=function(){const r=f.apply(this,arguments);
    const fin=()=>{try{syncJA()}catch(e){}};
    if(r&&typeof r.then==='function')return r.then(v=>{fin();return v});
    fin();return r};
  w.__v18=1;window[n]=w;
});
setTimeout(syncJA,600);
/* Anciens courriers « À valider par le Pasteur » (sans écran de validation) -> documents du circuit Pasteur */
function migrateLegacyCorr(){
  try{
    if(!Array.isArray(db.corr)||!Array.isArray(db.docs))return;
    const L=db.corr.filter(c=>c&&c.st==='À valider par le Pasteur'&&!c.docId);
    if(!L.length)return;
    L.forEach(c=>{
      const d={id:uid(),ref:nref('DOC',db.docs),egl:c.de||'',type:c.type,sens:'Sortant',objet:c.objet,contenu:c.contenu,mb:(typeof c.membre==='string'?c.membre:(c.membre&&c.membre.nom)||''),destE:c.a,att:[...(c.att||[])],date:c.date||today(),st:'Créé',sec:c.par||'',mode:c.mode,approvalRequired:true,inter:true,trace:[]};
      pushTrace(d,'Créé','Repris depuis l’ancien courrier '+(c.ref||'')+' (à valider par le Pasteur)');
      db.docs.push(d);
    });
    db.corr=db.corr.filter(c=>!L.includes(c));
    save();
  }catch(e){warn('migrateLegacyCorr',e)}
}
setTimeout(migrateLegacyCorr,700);

/* =====================================================================
   4. ESPACE MEMBRE : compte (Camp meeting, École du Sabbat, Chorale)
   ===================================================================== */
function sumBy(L){const t={};L.forEach(x=>{t[x.dev]=(t[x.dev]||0)+x.v});return t}
const tot=o=>{const k=Object.keys(o);return k.length?k.map(d=>fmtN(o[d])+' '+d).join(' · '):'—'};
function memberChoirs(m){
  return (db.chor||[]).filter(c=>(!c.egl||!m.egl||Z(c.egl)===Z(m.egl))&&(Z(c.president)===Z(m.nom)||Z(c.tresorier)===Z(m.nom)||(c.comite||[]).some(x=>Z(x)===Z(m.nom))||(db.chorFin||[]).some(f=>f.chor===c.id&&Z(f.pers)===Z(m.nom))));
}
function compteCard(m){
  const same=x=>!x.egl||!m.egl||Z(x.egl)===Z(m.egl);
  /* Camp meeting */
  const camp=(db.camp||[]).filter(x=>x.pers===m.nom&&same(x)&&+x.montant>0).map(x=>({d:x.date||'',dev:x.dev||'USD',v:+x.montant}));
  /* École du Sabbat : classe(s) du membre */
  const classes=((db.ecole&&db.ecole.classes)||[]).filter(c=>(c.memberIds||[]).includes(m.id));
  const eco=((db.ecole&&db.ecole.contributions)||[]).filter(c=>c.memberId===m.id);
  /* Chorale */
  const isCh=m.choriste==='Oui'||(m.choriste!=='Non'&&memberChoirs(m).length>0);
  const choirs=memberChoirs(m),chorL=(db.chorFin||[]).filter(f=>f.s==='E'&&Z(f.pers)===Z(m.nom)&&same(f)&&+f.montant>0).map(f=>({d:f.date||'',dev:f.dev||'USD',v:+f.montant,c:f.chor}));
  const last=L=>L.map(x=>x.d).sort().pop();
  const lines=L=>L.slice().sort((a,b)=>String(b.d).localeCompare(String(a.d))).slice(0,5).map(x=>`<tr><td>${E(fr(x.d))}</td><td>${fmtN(x.v)} ${E(x.dev)}</td></tr>`).join('');
  const blk=(ico,titre,sous,L,extra)=>`<div class=v18sub><h4>${ico} ${E(titre)}</h4><div class=mut style="margin-bottom:4px"><small>${sous}</small></div>${L.length?`<div><b>Total : ${tot(sumBy(L))}</b> · ${L.length} versement(s) · dernier : ${E(fr(last(L)))}</div><details style="margin-top:4px"><summary>Derniers versements</summary><table><tr><th>Date</th><th>Montant</th></tr>${lines(L)}</table></details>`:'<div style="color:#b3372f"><b>❌ Aucune contribution enregistrée</b></div>'}${extra||''}</div>`;
  let h=`<h3 style="margin:0 0 4px">🧾 Mon compte</h3><p class=mut style="margin:0 0 6px"><small>Vos contributions enregistrées par l’église : camp meeting, École du Sabbat${isCh?' et chorale':''}.</small></p>`;
  h+=blk('⛺','Camp meeting','Contributions au camp meeting de l’église.',camp);
  if(classes.length){
    classes.forEach(c=>{
      const L=eco.filter(x=>x.classId===c.id&&+x.montant>0).map(x=>({d:x.date||'',dev:x.dev||'USD',v:+x.montant})),pres=eco.filter(x=>x.classId===c.id&&x.present).length;
      h+=blk('📖','École du Sabbat — '+c.nom,'Votre classe · présences enregistrées : <b>'+pres+'</b>',L);
    });
  }else h+=`<div class=v18sub><h4>📖 École du Sabbat</h4><div class=mut><small>Vous n’êtes inscrit(e) dans aucune classe pour le moment. Contactez le secrétariat.</small></div></div>`;
  if(isCh)h+=blk('🎵','Chorale'+(choirs.length?' — '+choirs.map(c=>c.nom).join(', '):''),'Contributions de répétition et de chorale.',chorL);
  return h;
}
function decorPortal18(mid){
  const root=G('root');if(!root||G('v18cpt'))return;
  const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;
  const fin=[...root.querySelectorAll('.card')].find(c=>/Mon état financier/.test(c.textContent));
  const box=document.createElement('div');box.id='v18cpt';box.className='card';box.style.cssText='border-radius:20px;padding:18px;text-align:left';
  box.innerHTML=compteCard(m);
  if(fin)fin.insertAdjacentElement('afterend',box);else root.querySelector('.card')&&root.querySelector('.card').insertAdjacentElement('afterend',box);
}
['memberHome'].forEach(n=>{
  const f=window[n];if(typeof f!=='function'||f.__v18)return;
  const w=function(mid){const r=f.apply(this,arguments);try{decorPortal18(mid)}catch(e){warn('portail18',e)}return r};
  w.__v18=1;window[n]=w;
});

/* ---------- Orchestration ---------- */
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(decorate18,140)});
function observe(){const r=G('root');if(r)obs.observe(r,{childList:true,subtree:true})}
function decorate18(){
  if(busy)return;busy=true;obs.disconnect();
  try{[injectRank,receptions,decorCorrCards,moveTransferBtn,cleanDepts].forEach(f=>{try{f()}catch(e){warn(f.name,e)}})}
  finally{observe();busy=false}
}
const _dr=window.depRender;
if(typeof _dr==='function'&&!_dr.__v18){const w=function(){const r=_dr.apply(this,arguments);try{cleanDepts()}catch(e){}return r};w.__v18=1;window.depRender=w}
const _go=window.go;
if(typeof _go==='function'&&!_go.__v18){const g=function(){const r=_go.apply(this,arguments);try{clearTimeout(tmr);tmr=setTimeout(decorate18,40)}catch(e){}return r};g.__v18=1;window.go=g}
observe();setTimeout(decorate18,300);
})();

