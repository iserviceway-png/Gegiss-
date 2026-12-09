
/* GEGISS V1.37 — Module « Budget & Suivi financier » :
   budget annuel/mensuel par rubrique et département (USD/CDF/EUR + taux), contrôle de dépassement avant chaque
   validation de sortie (envoi, validation, paiement), suivi des recettes/dépenses avec soldes Caisse/Banque,
   rapport Prévisions vs Réalisations. */
(function(){'use strict';
if(window.__v37)return;window.__v37=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v37 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const NID=p=>(p||'b')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const role=()=>{try{return me.role}catch(e){return ''}};
const isAdm=()=>role()==='admin';
const isSup=()=>{try{return !!(typeof me!=='undefined'&&me&&me.sup)}catch(e){return false}};
const canEdit=()=>(['admin','tresorier'].includes(role())||GL(['budget'],'edit'));
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)?0:n};
const f2=n=>Number(Math.round((+n||0)*100)/100).toLocaleString('fr-FR');
const DEVS=['USD','CDF','EUR'];
const MOIS=['Annuel','Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const MCOURT=['','janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];

/* ---------- données ---------- */
function B(){const b=db.budget=(db.budget&&typeof db.budget==='object')?db.budget:{};
  b.cfg=b.cfg||{};b.cfg.base=b.cfg.base||'USD';b.cfg.taux=b.cfg.taux||{};
  if(!(b.cfg.taux.USD>0))b.cfg.taux.USD=1;if(!(b.cfg.taux.CDF>0))b.cfg.taux.CDF=2800;if(!(b.cfg.taux.EUR>0))b.cfg.taux.EUR=0.92;
  if(!(b.cfg.warn>0))b.cfg.warn=80;if(!(b.cfg.crit>0))b.cfg.crit=90;
  b.lignes=Array.isArray(b.lignes)?b.lignes:[];b.derog=Array.isArray(b.derog)?b.derog:[];return b}
const cfg=()=>B().cfg;
/* taux : unités de la devise pour 1 USD */
function conv(m,from,to){to=to||cfg().base;const t=cfg().taux;const a=t[from]||1,b=t[to]||1;return (+m||0)/a*b}
window.gegConv=conv; /* V1.74 : la conversion du budget est réutilisée telle quelle par le module Fédération (pas de second mécanisme) */
const mine=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const lignesMoi=()=>B().lignes.filter(mine);
const keyOf=(t,dept,rub)=>t+'|'+(t==='R'?'':nz(dept))+'|'+nz(rub);
const ym=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})/);return m?{y:+m[1],m:+m[2]}:null};

/* ---------- réalisations ---------- */
function sortiesMoi(){return (db.sorties||[]).filter(mine)}
function entreesMoi(){return [...(db.entrees||[]).filter(mine).map(e=>({d:e.date,dev:e.dev,m:+e.montant||0,cat:e.type||'Autre',src:e.src||'',pers:e.pers||'',o:e})),
  ...(db.camp||[]).filter(mine).map(e=>({d:e.date,dev:e.dev,m:+e.montant||0,cat:'Camp meeting',src:e.src||'',pers:e.pers||'',o:e}))]}
const sdate=o=>o.dp||o.date||'';
function depCons(brub,bdept,from,to,opt){ /* dépenses payées (réalisé) et validées (engagé) d'une rubrique, en devise de base */
  opt=opt||{};let real=0,eng=0;const k=nz(bdept)+'|'+nz(brub);
  sortiesMoi().forEach(o=>{if(o===opt.excl||!o.brub)return;if(nz(o.bdept)+'|'+nz(o.brub)!==k)return;const d=sdate(o);if(from&&d<from)return;if(to&&d>to)return;
    const v=conv(o.montant,o.dev||'USD');if(o.st==='Archivée')real+=v;else if(o.st==='Validée')eng+=v});
  return{real,eng}}
function recCons(rub,from,to){let r=0;entreesMoi().forEach(e=>{if(nz(e.cat)!==nz(rub))return;if(from&&e.d<from)return;if(to&&e.d>to)return;r+=conv(e.m,e.dev||'USD')});return r}
/* prévu d'une rubrique sur [from,to] : ligne mensuelle si elle existe, sinon ligne annuelle / 12 */
function prevu(t,dept,rub,from,to){let tot=0;const k=keyOf(t,dept,rub),L=lignesMoi().filter(l=>keyOf(l.type,l.dept,l.rubrique)===k);if(!L.length)return 0;
  const a=ym(from),z=ym(to);if(!a||!z)return 0;let y=a.y,m=a.m;
  while(y<z.y||(y===z.y&&m<=z.m)){
    const ml=L.find(l=>+l.annee===y&&+l.mois===m),al=L.find(l=>+l.annee===y&&+l.mois===0);
    if(ml)tot+=conv(ml.montant,ml.dev);else if(al)tot+=conv(al.montant,al.dev)/12;
    m++;if(m>12){m=1;y++}}
  return tot}

/* ---------- contrôle avant validation ---------- */
function check(o){
  const res={block:[],warn:[],info:[]};
  if(!o||!o.brub)return res;
  const d=o.date||T0(),p=ym(d);if(!p)return res;
  const k=keyOf('D',o.bdept,o.brub),L=lignesMoi().filter(l=>keyOf(l.type,l.dept,l.rubrique)===k&&+l.annee===p.y);
  if(!L.length){res.info.push('Aucun budget défini pour « '+(o.bdept?o.bdept+' — ':'')+o.brub+' » en '+p.y+'.');return res}
  const v=conv(o.montant,o.dev||'USD'),base=cfg().base,wn=cfg().warn,cr=cfg().crit;
  const test=(l,from,to,lab)=>{const lim=conv(l.montant,l.dev),c=depCons(o.brub,o.bdept,from,to,{excl:o}),used=c.real+c.eng,after=used+v,pct=lim>0?after/lim*100:999;
    const it={lab,lim,used,after,pct,over:after-lim,rub:o.brub,dept:o.bdept,ligne:l.id};
    if(after>lim+0.005)res.block.push(it);else if(pct>=cr)res.warn.push({...it,niv:'crit'});else if(pct>=wn)res.warn.push({...it,niv:'warn'})};
  L.filter(l=>+l.mois===0).forEach(l=>test(l,p.y+'-01-01',p.y+'-12-31','annuel '+p.y));
  L.filter(l=>+l.mois===p.m).forEach(l=>test(l,p.y+'-'+String(p.m).padStart(2,'0')+'-01',p.y+'-'+String(p.m).padStart(2,'0')+'-31','mensuel '+MCOURT[p.m]+' '+p.y));
  res.base=base;return res}
const derogOK=o=>B().derog.find(x=>x.sid===o.id&&x.statut==='Accordée'&&Math.abs((+x.montant)-(+o.montant))<0.005&&x.dev===o.dev);
const derogPend=o=>B().derog.find(x=>x.sid===o.id&&x.statut==='En attente');

/* ---------- fenêtres ---------- */
function modal(id,html){const o=G(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.style.cssText='position:fixed;inset:0;background:#000b;z-index:70;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto';b.innerHTML='<div class=card style="width:min(560px,100%);background:var(--card,#fff);color:var(--ink,#16252f)">'+html+'</div>';document.body.appendChild(b)}
window.v37Close=id=>{const x=G(id);if(x)x.remove()};
function banner(html,kind){let b=G('v37bn');if(b)b.remove();b=document.createElement('div');b.id='v37bn';b.setAttribute('role','alert');
  b.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:80;max-width:min(560px,94vw);padding:10px 14px;border-radius:12px;box-shadow:0 6px 24px #0005;font-size:14px;background:'+(kind==='crit'?'#fde4d3':'#fff6d6')+';border:2px solid '+(kind==='crit'?'#d35400':'#c8962e')+';color:#3a2a00';
  b.innerHTML=html+' <button type=button onclick="this.parentNode.remove()" style="margin-left:8px">OK</button>';document.body.appendChild(b);setTimeout(()=>{if(b.parentNode)b.remove()},9000)}
const money=(v)=>f2(v)+' '+cfg().base;
function blockText(o,r){return r.block.map(b=>`<p style="margin:6px 0"><b>${E((b.dept?b.dept+' — ':'')+b.rub)}</b> (${E(b.lab)})<br>Budget : <b>${money(b.lim)}</b> · déjà utilisé/engagé : ${money(b.used)} · cette dépense : ${money(conv(o.montant,o.dev))}<br><span style="color:#b3372f;font-weight:700">Dépassement : ${money(b.over)}</span> (${b.pct>=999?'—':f2(b.pct)+' % du budget)'})</p>`).join('')}

function showBlock(o,a,r){
  const adm=isAdm(),pend=derogPend(o);
  const over=r.block.reduce((m,b)=>Math.max(m,b.over),0);
  modal('v37blk',`<h3 style="margin:0 0 6px;color:#b3372f">⛔ Dépassement de budget — dépense bloquée</h3>
  <p class=mut style="margin:0">Sortie <b>${E(o.ref||'')}</b> · ${E(o.benef||'')} · ${f2(o.montant)} ${E(o.dev)}</p>${blockText(o,r)}
  ${pend&&!adm?`<p style="background:#fff6d6;padding:8px;border-radius:8px">📝 Une demande de dérogation est déjà en attente de l’administrateur.</p>`:''}
  ${adm?`<label>Motif de la dérogation (obligatoire)</label><textarea id=v37dm rows=3 maxlength=400 placeholder="Pourquoi autoriser ce dépassement ?"></textarea>`:(pend?'':`<label>Justification de la demande de dérogation</label><textarea id=v37dm rows=3 maxlength=400 placeholder="Pourquoi cette dépense dépasse-t-elle le budget ?"></textarea>`)}
  <p id=v37de class=err></p>
  <div class=row style="gap:8px;flex-wrap:wrap;margin-top:8px">
   <button type=button class=ko onclick="v37Refuse('${E(o.id)}')">⛔ Refuser la dépense</button>
   ${adm?`<button type=button class=pri onclick="v37Grant('${E(o.id)}','${a}')">✅ Accorder la dérogation (validation spéciale)</button>`:(pend?'':`<button type=button class=pri onclick="v37Ask('${E(o.id)}')">📝 Demander une dérogation à l’administrateur</button>`)}
   <button type=button onclick="v37Close('v37blk')">Fermer</button></div>`)}
window.v37Refuse=function(id){const o=(db.sorties||[]).find(x=>x.id===id);if(!o||!(isSup()||mine(o)))return;
  const r=check(o),over=r.block.reduce((m,b)=>Math.max(m,b.over),0);
  o.st='Refusée';o.note='Refus budgétaire : dépassement de '+f2(over)+' '+cfg().base+' sur « '+o.brub+' »';o.pas=o.pas||me.nom;o.dv=T0();
  (o.h=o.h||[]).push({s:'Refusée (budget)',par:me.nom,d:new Date().toLocaleString('fr-FR')});
  B().derog.filter(x=>x.sid===id&&x.statut==='En attente').forEach(x=>{x.statut='Refusée';x.par=me.nom;x.dateDec=T0();x.motifDec='Dépense refusée'});
  safe(()=>log('Sortie '+o.ref+' refusée : dépassement budgétaire'));save();v37Close('v37blk');go(cur)};
window.v37Ask=function(id){const o=(db.sorties||[]).find(x=>x.id===id);if(!o||!(isSup()||mine(o)))return;const m=((G('v37dm')||{}).value||'').trim();
  if(m.length<5){const e=G('v37de');if(e)e.textContent='Expliquez la demande (5 caractères minimum).';return}
  const r=check(o),over=r.block.reduce((x,b)=>Math.max(x,b.over),0);
  B().derog.push({id:NID('dg'),sid:o.id,ref:o.ref,egl:eg(),rub:o.brub,dept:o.bdept||'',montant:+o.montant,dev:o.dev,depassement:over,base:cfg().base,motif:m,par:me.nom,date:T0(),ts:Date.now(),statut:'En attente'});
  safe(()=>log('Demande de dérogation budgétaire : '+o.ref));save();v37Close('v37blk');alert('📝 Demande transmise à l’administrateur. La dépense reste en attente.');go(cur)};
window.v37Grant=function(id,a){const o=(db.sorties||[]).find(x=>x.id===id);if(!isAdm()||!o||!(isSup()||mine(o)))return;const m=((G('v37dm')||{}).value||'').trim();
  if(m.length<5){const e=G('v37de');if(e)e.textContent='Le motif de la dérogation est obligatoire (5 caractères minimum).';return}
  const r=check(o),over=r.block.reduce((x,b)=>Math.max(x,b.over),0);
  const p=derogPend(o);if(p){p.statut='Accordée';p.par=me.nom;p.dateDec=T0();p.motifDec=m}
  else B().derog.push({id:NID('dg'),sid:o.id,ref:o.ref,egl:eg(),rub:o.brub,dept:o.bdept||'',montant:+o.montant,dev:o.dev,depassement:over,base:cfg().base,motif:m,par:me.nom,date:T0(),ts:Date.now(),statut:'Accordée',dateDec:T0(),motifDec:m,direct:true});
  safe(()=>log('Dérogation budgétaire accordée : '+o.ref+' (+'+f2(over)+' '+cfg().base+')'));save();v37Close('v37blk');
  if(typeof window.so==='function')window.so(id,a)};
window.v37Decide=function(id,ok){if(!isAdm())return;const d=B().derog.find(x=>x.id===id);if(!d||!(isSup()||mine(d)))return;
  const m=ok?(prompt('Motif de la dérogation (obligatoire)','')||'').trim():(prompt('Motif du refus','')||'').trim();if(m.length<3&&ok)return alert('Motif obligatoire.');
  d.statut=ok?'Accordée':'Refusée';d.par=me.nom;d.dateDec=T0();d.motifDec=m;
  safe(()=>log('Dérogation budgétaire '+(ok?'accordée':'refusée')+' : '+d.ref));save();go('budget')};

/* ---------- branchement sur le circuit des sorties ---------- */
const oso=window.so;
if(typeof oso==='function'&&!oso.__v37)window.so=function(id,a){
  if(['env','val','pay'].includes(a)){const o=(db.sorties||[]).find(x=>x.id===id);
    if(o&&o.brub){const r=check(o);
      if(r.block.length&&!derogOK(o)){showBlock(o,a,r);return}
      if(r.block.length&&derogOK(o))banner('✅ Dérogation budgétaire accordée pour cette dépense.','warn');
      else if(r.warn.length){const w=r.warn.sort((x,y)=>y.pct-x.pct)[0];
        banner(`${w.niv==='crit'?'🟠':'⚠️'} <b>Seuil budgétaire ${w.niv==='crit'?'critique':'préventif'}</b> — « ${E((w.dept?w.dept+' — ':'')+w.rub)} » atteindra <b>${f2(w.pct)} %</b> du budget (${w.lab}) : reste ${money(Math.max(0,w.lim-w.after))}.`,w.niv)}}}
  return oso.apply(this,arguments)};
if(typeof window.so==='function')window.so.__v37=1;

/* formulaire de sortie : rubrique budgétaire */
function rubOptions(){const seen=new Set(),out=[];lignesMoi().filter(l=>l.type==='D').sort((a,b)=>(b.annee-a.annee)).forEach(l=>{const k=nz(l.dept)+'|'+nz(l.rubrique);if(seen.has(k))return;seen.add(k);out.push({dept:l.dept||'',rub:l.rubrique})});return out}
const ofs=window.frmS;
if(typeof ofs==='function')window.frmS=function(){const r=ofs.apply(this,arguments);
  safe(()=>{const m=G('main');if(!m||G('v37rub'))return;const lab=[...m.querySelectorAll('label')].find(l=>/Pièce justificative/.test(l.textContent));if(!lab)return;
    const L=rubOptions();const d=document.createElement('div');d.id='v37rub';
    d.innerHTML=`<label>Rubrique budgétaire <small class=mut>(contrôle automatique du budget)</small></label><select id=f_brub><option value="">— hors budget —</option>${L.map((x,i)=>`<option value="${i}">${E((x.dept?x.dept+' — ':'')+x.rub)}</option>`).join('')}</select>`;
    d._L=L;lab.parentNode.insertBefore(d,lab)},'frmS');return r};
const osv=window.svS;
if(typeof osv==='function')window.svS=function(){const sel=G('f_brub'),box=G('v37rub'),idx=sel?sel.value:'',L=box&&box._L,n0=(db.sorties||[]).length;
  const r=osv.apply(this,arguments);
  safe(()=>{if(idx===''||!L||(db.sorties||[]).length<=n0)return;const x=L[+idx];if(!x)return;const o=db.sorties[db.sorties.length-1];o.brub=x.rub;o.bdept=x.dept;
    const c=check(o);save();
    if(c.block.length)banner('⛔ Attention : cette dépense dépasse déjà le budget de « '+E(x.rub)+' » (+'+f2(c.block[0].over)+' '+cfg().base+'). Elle sera bloquée à l’envoi sans dérogation.','crit');
    else if(c.warn.length)banner('⚠️ « '+E(x.rub)+' » atteindra '+f2(c.warn[0].pct)+' % du budget.','warn')},'svS');return r};

/* ================= MODULE ================= */
const st=window.__bud=window.__bud||{tab:'budget',y:new Date().getFullYear(),f:{from:new Date().getFullYear()+'-01-01',to:T0(),cat:'',dept:'',statut:'',flux:''},r:{from:new Date().getFullYear()+'-01-01',to:new Date().getFullYear()+'-12-31'}};
const tabs=[['budget','🧮 Budget'],['suivi','📒 Recettes & dépenses'],['rapport','📊 Rapport'],['derog','📝 Dérogations'],['param','⚙️ Taux & seuils']];
function head(){const pend=B().derog.filter(x=>x.statut==='En attente'&&mine(x)).length;
  return `<div class=card><h3 style="margin:0 0 6px">💼 Budget & suivi financier</h3><p class=mut style="margin:0 0 8px">Église : <b>${E(eg()||'—')}</b> · Devise de référence : <b>${E(cfg().base)}</b> · 1 USD = ${f2(cfg().taux.CDF)} CDF · 1 USD = ${f2(cfg().taux.EUR)} EUR</p>
  <div class=row style="gap:6px;flex-wrap:wrap">${tabs.map(t=>`<button type=button class="${st.tab===t[0]?'pri':''}" onclick="v37Tab('${t[0]}')">${t[1]}${t[0]==='derog'&&pend?` <span class=tag style="background:#c0392b;color:#fff">${pend}</span>`:''}</button>`).join('')}</div></div>`}
window.v37Tab=function(t){st.tab=t;go('budget')};
const barCol=p=>p>100?'#c0392b':p>=cfg().crit?'#d35400':p>=cfg().warn?'#c8962e':'#2e7d32';
const bar=(p,rec)=>`<div style="background:#e3e8ec;border-radius:6px;height:10px;min-width:70px"><div style="width:${Math.min(100,Math.max(0,p))}%;height:10px;border-radius:6px;background:${rec?(p>=100?'#2e7d32':p>=50?'#c8962e':'#d35400'):barCol(p)}"></div></div>`;

/* ---- onglet Budget ---- */
function depNames(){const s=new Set();(db.depts||[]).forEach(d=>{if(d&&d.nom)s.add(d.nom)});['Musique','Culte','Logistique','Social','Jeunesse','Diaconat','Évangélisation','École du sabbat'].forEach(x=>s.add(x));try{(window.DEPS_CAT||[]).forEach(d=>s.add(d[2]))}catch(e){}return [...s].sort((a,b)=>a.localeCompare(b,'fr'))}
const RECS=['Dîme','Offrande','Contribution','Don','Autre','Camp meeting'];
function tabBudget(){const y=st.y,L=lignesMoi().filter(l=>+l.annee===y);
  const yrs=[...new Set([new Date().getFullYear()-1,new Date().getFullYear(),new Date().getFullYear()+1,...B().lignes.map(l=>+l.annee)])].sort();
  const form=canEdit()?`<div class=card><h4 style="margin:0 0 6px">＋ Ajouter / modifier une ligne de budget</h4>
   <div class=v37g>
   <div><label>Nature</label><select id=bl_t onchange="v37Nat()"><option value=D>Dépense</option><option value=R>Recette</option></select></div>
   <div id=bl_dw><label>Département</label><input id=bl_d list=bl_dl placeholder="Musique, Culte, Logistique, Social…"><datalist id=bl_dl>${depNames().map(d=>`<option value="${E(d)}">`).join('')}</datalist></div>
   <div><label>Rubrique / catégorie</label><input id=bl_r list=bl_rl placeholder="Ex. Sonorisation, Dîmes…"><datalist id=bl_rl>${[...new Set([...L.filter(l=>l.type==='D').map(l=>l.rubrique),'Sonorisation','Entretien','Transport','Aide sociale','Matériel','Événements'])].map(d=>`<option value="${E(d)}">`).join('')}</datalist></div>
   <div><label>Période</label><select id=bl_m>${MOIS.map((m,i)=>`<option value=${i}>${m}</option>`).join('')}</select></div>
   <div><label>Année</label><select id=bl_y>${yrs.map(a=>`<option${a===y?' selected':''}>${a}</option>`).join('')}</select></div>
   <div><label>Devise</label><select id=bl_v>${DEVS.map(d=>`<option>${d}</option>`).join('')}</select></div>
   <div><label>Montant</label><input id=bl_a type=number min=0 step=any inputmode=decimal></div></div>
   <p id=bl_e class=err></p><div class=row><button type=button class=pri onclick="v37Save()">Enregistrer la ligne</button></div>
   <p class=mut><small>Une ligne « Annuel » fixe le plafond de l’année ; une ligne mensuelle fixe le plafond d’un mois. Si les deux existent, les deux sont contrôlées. Une ligne identique existante est remplacée.</small></p></div>`:'<p class=mut>Consultation seule : la saisie du budget est réservée au Trésorier et à l’Administrateur.</p>';
  const rows=L.slice().sort((a,b)=>(a.type+a.dept+a.rubrique).localeCompare(b.type+b.dept+b.rubrique,'fr')||a.mois-b.mois).map(l=>{
    const from=l.mois?`${y}-${String(l.mois).padStart(2,'0')}-01`:`${y}-01-01`,to=l.mois?`${y}-${String(l.mois).padStart(2,'0')}-31`:`${y}-12-31`;
    let real=0,eng=0;if(l.type==='D'){const c=depCons(l.rubrique,l.dept,from,to);real=c.real;eng=c.eng}else real=recCons(l.rubrique,from,to);
    const lim=conv(l.montant,l.dev),p=lim>0?(real+eng)/lim*100:0;
    return `<tr><td>${l.type==='D'?'Dépense':'Recette'}<td>${E(l.dept||'—')}<td>${E(l.rubrique)}<td>${MOIS[l.mois]}<td style="text-align:right">${f2(l.montant)} ${E(l.dev)}<td style="text-align:right">${f2(real+eng)} ${E(cfg().base)}<td style="min-width:110px">${bar(p)}<small>${f2(p)} %</small><td>${canEdit()?`<button type=button onclick="v37Edit('${l.id}')">✏️</button> <button type=button onclick="v37Del('${l.id}')">🗑</button>`:''}`}).join('');
  return `<div class=card><div class=row><h4 style="margin:0">Budget ${y}</h4><select onchange="__bud.y=+this.value;go('budget')">${yrs.map(a=>`<option${a===y?' selected':''}>${a}</option>`).join('')}</select></div></div>${form}
  <div class=card><div class=tw><table class=v37t><tr><th>Nature<th>Département<th>Rubrique<th>Période<th>Prévu<th>Utilisé (payé + engagé)<th>Exécution<th></tr>${rows||'<tr><td colspan=8 class=mut>Aucune ligne de budget pour cette année.</td></tr>'}</table></div></div>`}
window.v37Nat=function(){const t=(G('bl_t')||{}).value,w=G('bl_dw');if(w)w.style.display=t==='R'?'none':''};
window.v37Save=function(){if(!canEdit())return;const e=G('bl_e'),er=t=>{if(e)e.textContent=t};
  const t=G('bl_t').value,dept=t==='D'?G('bl_d').value.trim():'',rub=G('bl_r').value.trim(),mois=+G('bl_m').value,an=+G('bl_y').value,dev=G('bl_v').value,m=num(G('bl_a').value);
  if(rub.length<2)return er('Indiquez la rubrique.');if(!(m>0))return er('Saisissez un montant supérieur à 0.');if(t==='D'&&!dept)return er('Indiquez le département (ou « Général »).');
  const k=keyOf(t,dept,rub),ex=B().lignes.find(l=>mine(l)&&keyOf(l.type,l.dept,l.rubrique)===k&&+l.annee===an&&+l.mois===mois);
  if(ex){ex.montant=m;ex.dev=dev;ex.maj=T0();ex.par=me.nom}else B().lignes.push({id:NID('bl'),egl:eg(),type:t,dept,rubrique:rub,annee:an,mois,dev,montant:m,par:me.nom,date:T0()});
  safe(()=>log('Budget '+an+' : '+(dept?dept+' — ':'')+rub+' '+f2(m)+' '+dev));st.y=an;save();go('budget')};
window.v37Edit=function(id){const l=B().lignes.find(x=>x.id===id);if(!l)return;
  G('bl_t').value=l.type;v37Nat();G('bl_d').value=l.dept||'';G('bl_r').value=l.rubrique;G('bl_m').value=l.mois;G('bl_y').value=l.annee;G('bl_v').value=l.dev;G('bl_a').value=l.montant;G('bl_a').scrollIntoView({block:'center'})};
window.v37Del=function(id){if(!canEdit()||!confirm('Supprimer cette ligne de budget ?'))return;B().lignes=B().lignes.filter(x=>x.id!==id);save();go('budget')};

/* ---- onglet Recettes & dépenses ---- */
function mouvements(){const f=st.f,out=[];
  entreesMoi().forEach(e=>out.push({d:e.d,s:'E',cat:e.cat,lb:(e.cat||'')+(e.pers?' : '+e.pers:''),dept:'',src:e.src||'—',m:e.m,dev:e.dev,st:'Enregistrée'}));
  sortiesMoi().forEach(o=>out.push({d:sdate(o),s:'S',cat:o.brub||o.motif||o.cat||'',lb:(o.motif||'')+' ('+(o.benef||'')+') '+(o.ref||''),dept:o.bdept||'',src:o.src||'—',m:+o.montant||0,dev:o.dev,st:o.st||'',ref:o.ref}));
  return out.filter(x=>(!f.from||x.d>=f.from)&&(!f.to||x.d<=f.to)&&(!f.flux||x.s===f.flux)&&(!f.cat||nz(x.cat)===nz(f.cat))&&(!f.dept||nz(x.dept)===nz(f.dept))&&(!f.statut||x.st===f.statut)).sort((a,b)=>String(b.d).localeCompare(String(a.d)))}
function soldes(){const out={};DEVS.forEach(d=>{let c=0,b=0,ca=0,ec=0,dv=0;
  const ab=(a)=>{try{return +window.accountBal(d,a)||0}catch(e){return 0}};
  c=ab('caisse');b=ab('banque');ca=ab('camp');ec=ab('ecole');dv=ab('developpement');
  out[d]={c,b,autres:ca+ec+dv,tot:c+b}});return out}
function soldeHTML(){const S=soldes();return `<div class=grid>${DEVS.map(d=>`<div class="card kpi ${S[d].tot<0?'neg':'pos'}"><small>Solde ${d}</small><div class=big style="font-size:1.05em;line-height:1.5">Caisse : ${f2(S[d].c)}<br>Banque : ${f2(S[d].b)}<br><b>Trésorerie : ${f2(S[d].tot)} ${d}</b>${S[d].autres?`<br><small>Hors trésorerie (camp meeting, école, développement) : ${f2(S[d].autres)}</small>`:''}</div></div>`).join('')}</div>`}
function cats(){const s=new Set();entreesMoi().forEach(e=>s.add(e.cat));sortiesMoi().forEach(o=>{if(o.brub)s.add(o.brub);else if(o.motif)s.add(o.motif)});return [...s].filter(Boolean).sort((a,b)=>a.localeCompare(b,'fr'))}
function tabSuivi(){const f=st.f,M=mouvements(),stat=['Enregistrée','Créée','Envoyée au Pasteur','Validée','Archivée','Refusée'];
  const tot={};M.forEach(x=>{const t=tot[x.dev]=tot[x.dev]||{E:0,S:0};t[x.s]+=x.m});
  return `<div class=card><h4 style="margin:0 0 6px">💰 Soldes en temps réel</h4><div id=v37sd>${soldeHTML()}</div>
   <div class=row style="gap:8px;margin-top:8px"><button type=button class=pri onclick="frm('finance')">＋ Nouvelle entrée</button><button type=button class=pri onclick="frmS()">＋ Nouvelle sortie</button></div></div>
  <div class=card><h4 style="margin:0 0 6px">🔎 Filtres</h4><div class=v37g>
   <div><label>Du</label><input type=date id=sf_from value="${E(f.from)}" onchange="v37F()"></div><div><label>Au</label><input type=date id=sf_to value="${E(f.to)}" onchange="v37F()"></div>
   <div><label>Flux</label><select id=sf_flux onchange="v37F()"><option value="">Tous</option><option value=E${f.flux==='E'?' selected':''}>Entrées</option><option value=S${f.flux==='S'?' selected':''}>Sorties</option></select></div>
   <div><label>Catégorie</label><select id=sf_cat onchange="v37F()"><option value="">Toutes</option>${cats().map(c=>`<option${nz(c)===nz(f.cat)&&f.cat?' selected':''}>${E(c)}</option>`).join('')}</select></div>
   <div><label>Département</label><select id=sf_dept onchange="v37F()"><option value="">Tous</option>${depNames().map(c=>`<option${nz(c)===nz(f.dept)&&f.dept?' selected':''}>${E(c)}</option>`).join('')}</select></div>
   <div><label>Statut</label><select id=sf_st onchange="v37F()"><option value="">Tous</option>${stat.map(c=>`<option${c===f.statut?' selected':''}>${c}</option>`).join('')}</select></div></div></div>
  <div class=card><p class=mut style="margin:0 0 6px">${M.length} mouvement(s) · ${Object.keys(tot).map(d=>`${d} : entrées ${f2(tot[d].E)} − sorties ${f2(tot[d].S)} = <b>${f2(tot[d].E-tot[d].S)}</b>`).join(' · ')||'—'}</p>
  <div class=tw><table class=v37t><tr><th>Date<th>Flux<th>Catégorie<th>Libellé<th>Département<th>Compte<th>Montant<th>Statut</tr>${M.slice(0,400).map(x=>`<tr><td>${E(x.d)}<td>${x.s==='E'?'⬆️ Entrée':'⬇️ Sortie'}<td>${E(x.cat)}<td>${E(x.lb)}<td>${E(x.dept||'—')}<td>${E(x.src)}<td style="text-align:right;color:${x.s==='E'?'#2e7d32':'#b3372f'}">${x.s==='E'?'+':'−'}${f2(x.m)} ${E(x.dev)}<td>${E(x.st)}`).join('')||'<tr><td colspan=8 class=mut>Aucun mouvement pour ces filtres.</td></tr>'}</table></div></div>`}
window.v37F=function(){const g=i=>(G(i)||{}).value||'';st.f={from:g('sf_from'),to:g('sf_to'),flux:g('sf_flux'),cat:g('sf_cat'),dept:g('sf_dept'),statut:g('sf_st')};go('budget')};
setInterval(()=>safe(()=>{const d=G('v37sd');if(d&&typeof cur!=='undefined'&&cur==='budget'){const h=soldeHTML();if(d._h!==h){d._h=h;d.innerHTML=h}}},3000),'live');

/* ---- onglet Rapport ---- */
function rapportData(from,to){
  const D=[],R=[];const L=lignesMoi();
  const keys=(t)=>{const m=new Map();L.filter(l=>l.type===t).forEach(l=>{const k=keyOf(l.type,l.dept,l.rubrique);if(!m.has(k))m.set(k,{dept:l.dept||'',rub:l.rubrique})});return m};
  keys('D').forEach(v=>{const p=prevu('D',v.dept,v.rub,from,to),c=depCons(v.rub,v.dept,from,to);D.push({...v,prevu:p,real:c.real,eng:c.eng,ecart:p-c.real,pct:p>0?c.real/p*100:(c.real>0?999:0),pctE:p>0?(c.real+c.eng)/p*100:((c.real+c.eng)>0?999:0)})});
  keys('R').forEach(v=>{const p=prevu('R','',v.rub,from,to),r=recCons(v.rub,from,to);R.push({...v,prevu:p,real:r,ecart:r-p,pct:p>0?r/p*100:(r>0?999:0)})});
  /* recettes réalisées sans prévision */
  const known=new Set(R.map(x=>nz(x.rub)));const extra=new Map();entreesMoi().forEach(e=>{if(e.d<from||e.d>to||known.has(nz(e.cat)))return;extra.set(e.cat,(extra.get(e.cat)||0)+conv(e.m,e.dev||'USD'))});
  extra.forEach((v,k)=>R.push({dept:'',rub:k,prevu:0,real:v,ecart:v,pct:v>0?999:0,hors:1}));
  /* dépenses payées sans rubrique budgétaire */
  let horsB=0;sortiesMoi().forEach(o=>{const d=sdate(o);if(o.brub||o.st!=='Archivée'||d<from||d>to)return;horsB+=conv(o.montant,o.dev||'USD')});
  const sum=(a,k)=>a.reduce((n,x)=>n+x[k],0);
  const tp={R:sum(R,'prevu'),D:sum(D,'prevu')},tr={R:sum(R,'real'),D:sum(D,'real')+horsB};
  return{D,R,horsB,tp,tr,net:tr.R-tr.D,netP:tp.R-tp.D}}
const pc=p=>p>=999?'—':f2(p)+' %';
function tabRapport(){const r=st.r,d=rapportData(r.from,r.to),b=cfg().base;
  const att=[];
  d.D.forEach(x=>{const lab=(x.dept?x.dept+' — ':'')+x.rub;if(x.pctE>100||x.real>x.prevu+0.005)att.push({n:3,t:`🔴 <b>${E(lab)}</b> : dépassement de ${f2(Math.max(x.real+x.eng-x.prevu,x.real-x.prevu))} ${b} (${pc(x.pctE)} du budget).`});else if(x.pctE>=cfg().crit)att.push({n:2,t:`🟠 <b>${E(lab)}</b> : ${pc(x.pctE)} du budget — plafond presque atteint (reste ${f2(x.prevu-x.real-x.eng)} ${b}).`});else if(x.pctE>=cfg().warn)att.push({n:1,t:`🟡 <b>${E(lab)}</b> : ${pc(x.pctE)} du budget — seuil préventif de ${cfg().warn} % franchi.`})});
  if(d.horsB>0)att.push({n:1,t:`⚪ Dépenses payées <b>hors budget</b> : ${f2(d.horsB)} ${b} (sans rubrique budgétaire).`});
  d.R.forEach(x=>{if(x.prevu>0&&x.pct<50&&r.to<=T0())att.push({n:0,t:`📉 Recette <b>${E(x.rub)}</b> : réalisée à ${pc(x.pct)} seulement de la prévision.`})});
  B().derog.filter(x=>mine(x)&&x.statut==='Accordée'&&x.dateDec>=r.from&&x.dateDec<=r.to).forEach(x=>att.push({n:2,t:`📝 Dérogation accordée : <b>${E((x.dept?x.dept+' — ':'')+x.rub)}</b> (+${f2(x.depassement)} ${E(x.base||b)}) — ${E(x.motifDec||x.motif||'')}`}));
  att.sort((a,c)=>c.n-a.n);
  const ln=(x,rec)=>`<tr><td>${E(rec?x.rub:((x.dept?x.dept+' — ':'')+x.rub))}${x.hors?' <small class=mut>(hors prévision)</small>':''}<td style="text-align:right">${f2(x.prevu)}<td style="text-align:right">${f2(x.real)}${!rec&&x.eng?`<br><small class=mut>+ ${f2(x.eng)} engagé</small>`:''}<td style="text-align:right;color:${x.ecart<0&&!rec?'#b3372f':x.ecart<0&&rec?'#d35400':'#2e7d32'}">${x.ecart>=0?'+':''}${f2(x.ecart)}<td style="min-width:120px">${bar(rec?x.pct:x.pctE,rec)}<small>${pc(rec?x.pct:x.pctE)}</small>`;
  const pcT=(a,p)=>p>0?f2(a/p*100)+' %':'—';
  return `<div class=card><h4 style="margin:0 0 6px">📊 Rapport Prévisions vs Réalisations</h4><div class=v37g><div><label>Du</label><input type=date id=rp_from value="${E(r.from)}"></div><div><label>Au</label><input type=date id=rp_to value="${E(r.to)}"></div>
   <div><label>&nbsp;</label><button type=button class=pri onclick="v37R()">Actualiser</button> <button type=button onclick="v37Pr()">🖨 Imprimer</button></div></div><p class=mut><small>Montants en ${E(b)} (taux du jour configurés). Prévision = ligne mensuelle, ou ligne annuelle ÷ 12 pour les mois sans ligne propre.</small></p></div>
  <div id=v37rep><div class=card><h4 style="margin:0 0 6px">⬆️ Recettes</h4><div class=tw><table class=v37t><tr><th>Rubrique<th>Prévu<th>Réalisé<th>Écart<th>Exécution</tr>${d.R.map(x=>ln(x,1)).join('')||'<tr><td colspan=5 class=mut>Aucune recette.</td></tr>'}<tr style="font-weight:700"><td>Total recettes<td style="text-align:right">${f2(d.tp.R)}<td style="text-align:right">${f2(d.tr.R)}<td style="text-align:right">${d.tr.R-d.tp.R>=0?'+':''}${f2(d.tr.R-d.tp.R)}<td>${pcT(d.tr.R,d.tp.R)}</table></div></div>
  <div class=card><h4 style="margin:0 0 6px">⬇️ Dépenses</h4><div class=tw><table class=v37t><tr><th>Département — Rubrique<th>Prévu<th>Réalisé<th>Reste / Écart<th>Exécution</tr>${d.D.map(x=>ln(x,0)).join('')||'<tr><td colspan=5 class=mut>Aucune dépense budgétisée.</td></tr>'}${d.horsB>0?`<tr><td>Dépenses hors budget<td style="text-align:right">0<td style="text-align:right">${f2(d.horsB)}<td style="text-align:right;color:#b3372f">−${f2(d.horsB)}<td>—`:''}<tr style="font-weight:700"><td>Total dépenses<td style="text-align:right">${f2(d.tp.D)}<td style="text-align:right">${f2(d.tr.D)}<td style="text-align:right">${d.tp.D-d.tr.D>=0?'+':''}${f2(d.tp.D-d.tr.D)}<td>${pcT(d.tr.D,d.tp.D)}</table></div></div>
  <div class=card style="border-left:6px solid ${d.net>=0?'#2e7d32':'#c0392b'}"><h4 style="margin:0 0 4px">Résultat net de la période</h4><div class=big style="color:${d.net>=0?'#2e7d32':'#c0392b'}">${d.net>=0?'Excédent':'Déficit'} : ${f2(Math.abs(d.net))} ${E(b)}</div><p class=mut style="margin:4px 0 0">Réalisé : recettes ${f2(d.tr.R)} − dépenses ${f2(d.tr.D)} · Prévu : ${d.netP>=0?'excédent':'déficit'} de ${f2(Math.abs(d.netP))} ${E(b)} · Écart sur le résultat : ${d.net-d.netP>=0?'+':''}${f2(d.net-d.netP)} ${E(b)}</p></div>
  <div class=card><h4 style="margin:0 0 6px">🚨 Points d’attention et alertes</h4>${att.length?att.map(a=>`<div class=ev>${a.t}</div>`).join(''):'<p class=mut>✅ Aucune rubrique en dépassement ni proche de son plafond sur cette période.</p>'}</div></div>`}
window.v37R=function(){st.r={from:(G('rp_from')||{}).value||st.r.from,to:(G('rp_to')||{}).value||st.r.to};go('budget')};
window.v37Pr=function(){const o=G('v37rep');if(!o||typeof printDoc!=='function')return;const r=st.r;
  printDoc((typeof rptHead==='function'?rptHead():'')+'<h2>Rapport d’utilisation du budget</h2><p>Période : '+E(r.from)+' au '+E(r.to)+' — montants en '+E(cfg().base)+'</p>'+o.innerHTML.replace(/<button[^>]*>.*?<\/button>/g,''))};

/* ---- onglet Dérogations ---- */
function tabDerog(){const L=B().derog.filter(mine).sort((a,b)=>b.ts-a.ts);
  return `<div class=card><h4 style="margin:0 0 6px">📝 Demandes de dérogation budgétaire</h4><p class=mut>Quand une dépense dépasse son budget, elle est bloquée : elle doit être refusée, ou autorisée par l’administrateur avec un motif.</p>
  ${L.map(x=>`<div class=ev><b>${E(x.ref||'')}</b> — ${E((x.dept?x.dept+' — ':'')+x.rub)} · ${f2(x.montant)} ${E(x.dev)} · dépassement <b>${f2(x.depassement)} ${E(x.base||'')}</b> <span class=tag style="background:${x.statut==='Accordée'?'#2e7d32':x.statut==='Refusée'?'#c0392b':'#c8962e'};color:#fff">${E(x.statut)}</span><br><small class=mut>Demandée par ${E(x.par)} le ${E(x.date)} — « ${E(x.motif)} »${x.dateDec?` · décision le ${E(x.dateDec)} par ${E(x.par&&x.statut!=='En attente'?x.par:'')} : ${E(x.motifDec||'')}`:''}</small>
   ${x.statut==='En attente'&&isAdm()?`<div class=row style="margin-top:4px"><button type=button class=pri onclick="v37Decide('${x.id}',true)">✅ Accorder</button><button type=button class=ko onclick="v37Decide('${x.id}',false)">⛔ Refuser</button></div>`:''}</div>`).join('')||'<p class=mut>Aucune demande.</p>'}</div>`}

/* ---- onglet Paramètres ---- */
function tabParam(){const c=cfg(),ed=canEdit();
  return `<div class=card><h4 style="margin:0 0 6px">⚙️ Taux de conversion et seuils</h4>
  <div class=v37g><div><label>Devise de référence</label><select id=pm_b ${ed?'':'disabled'}>${DEVS.map(d=>`<option${d===c.base?' selected':''}>${d}</option>`).join('')}</select></div>
  <div><label>1 USD = … CDF (FC)</label><input id=pm_c type=number min=1 step=any value="${c.taux.CDF}" ${ed?'':'disabled'}></div>
  <div><label>1 USD = … EUR</label><input id=pm_e type=number min=0.01 step=any value="${c.taux.EUR}" ${ed?'':'disabled'}></div>
  <div><label>Seuil préventif (%)</label><input id=pm_w type=number min=1 max=100 value="${c.warn}" ${ed?'':'disabled'}></div>
  <div><label>Seuil critique (%)</label><input id=pm_k type=number min=1 max=100 value="${c.crit}" ${ed?'':'disabled'}></div></div>
  <p id=pm_er class=err></p>${ed?'<button type=button class=pri onclick="v37Param()">Enregistrer</button>':''}
  <p class=mut><small>Tous les budgets et dépenses sont convertis dans la devise de référence pour le contrôle et le rapport.</small></p></div>`}
window.v37Param=function(){if(!canEdit())return;const g=i=>num((G(i)||{}).value),er=t=>{const e=G('pm_er');if(e)e.textContent=t};
  const c=g('pm_c'),e=g('pm_e'),w=g('pm_w'),k=g('pm_k');if(!(c>0)||!(e>0))return er('Les taux doivent être supérieurs à 0.');if(!(w>0&&k>0&&w<k&&k<=100))return er('Le seuil préventif doit être inférieur au seuil critique (≤ 100 %).');
  const C=cfg();C.base=G('pm_b').value;C.taux.CDF=c;C.taux.EUR=e;C.warn=w;C.crit=k;safe(()=>log('Budget : taux et seuils mis à jour'));save();go('budget')};

/* ---- vue ---- */
const css=document.createElement('style');css.textContent='.v37g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.v37t{width:100%;border-collapse:collapse}.v37t th,.v37t td{border-bottom:1px solid #e3e8ec;padding:6px 8px;text-align:left;vertical-align:top;font-size:14px}.v37t th{background:rgba(0,0,0,.04)}';document.head.appendChild(css);
V.budget=function(){let b='';try{b=({budget:tabBudget,suivi:tabSuivi,rapport:tabRapport,derog:tabDerog,param:tabParam}[st.tab]||tabBudget)()}catch(e){b='<div class=card><p class=err>Erreur d’affichage : '+E(e.message)+'</p></div>'}return head()+b};

/* ---- enregistrement du module (menu Finances) ---- */
(function(){try{
  if(!MODS.some(m=>m[0]==='budget')){MODS.push(['budget','Budget & suivi financier']);if(Array.isArray(ALL)&&!ALL.includes('budget'))ALL.push('budget');
    const g=GR.find(x=>x[0]==='Finance')||GR.find(x=>x[1].includes('finance'))||GR[1];if(g&&!g[1].includes('budget')){const i=g[1].indexOf('finance');g[1].splice(i>=0?i+1:g[1].length,0,'budget')}IC.budget='💼'}
}catch(e){console.warn('v37 reg',e)}
const c=window.can;if(typeof c==='function'&&!c.__v37){const w=function(m){if(m==='budget'){try{return !!(me&&(me.role==='admin'||((me.perms||[]).includes('budget')&&(initActions(me),!!me.actions?.budget?.view))))}catch(e){return false}}return c.apply(this,arguments)};w.__v37=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}})();
})();

