
/* GEGISS V1.38 — Module GCV (Gestion Chrétienne de la Vie) : rapport mensuel d'évaluation généré automatiquement
   à partir des Membres, des Cultes/présences, des Entrées financières et des visites pastorales.
   Remplace l'ancien département « G.C.V ». */
(function(){'use strict';
if(window.__v38)return;window.__v38=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v38 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const NID=p=>(p||'g')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const role=()=>{try{return me.role}catch(e){return ''}};
const isGcvDeptHead=()=>{try{return role()==='departement'&&(nz(me.dept||'').includes('gcv')||(Array.isArray(me.perms)&&me.perms.includes('gcv')))}catch(e){return false}};
const canEdit=()=>(['admin','pasteur','secretaire'].includes(role())||GL(['gcv'],'edit'))||isGcvDeptHead();
/* V1.42 : un responsable départemental officiellement affecté au G.C.V (ou disposant de l'autorisation « gcv ») reçoit
   les mêmes droits de saisie que l'Administrateur/Pasteur/Secrétaire sur ce module, pour corriger l'audit « certains
   départements ne s'affichent pas entièrement » constaté pour le G.C.V. */
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)?0:n};
const f0=n=>Number(Math.round(+n||0)).toLocaleString('fr-FR');
const f2=n=>Number(Math.round((+n||0)*100)/100).toLocaleString('fr-FR');
const MOIS=['','Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const same=x=>!x||!x.egl||nz(x.egl)===nz(eg());
const pad=n=>String(n).padStart(2,'0');

/* ================= 1. ACQUISITION AUTOMATIQUE ================= */
const rates=()=>{const t=(db.budget&&db.budget.cfg&&db.budget.cfg.taux)||{};return{USD:1,CDF:t.CDF>0?t.CDF:2800,EUR:t.EUR>0?t.EUR:0.92}};
const conv=(m,from,to)=>{const r=rates();return (+m||0)/(r[from]||1)*(r[to]||1)};
const isDime=e=>nz(e.type)==='dime';
const isOff=e=>nz(e.type).startsWith('offrande');
function entrees(){return (db.entrees||[]).filter(same)}
function sumEnt(pred,from,to,dev){let t=0;entrees().forEach(e=>{if(!pred(e)||e.date<from||e.date>to)return;t+=conv(e.montant,e.dev||'USD',dev)});return t}
function distinctPers(pred,from,to){const s=new Set();entrees().forEach(e=>{if(!pred(e)||e.date<from||e.date>to)return;const k=nz(e.pers);if(k)s.add(k)});return s}
/* 10/12 : effectif = TOUS les membres de la base de l'église, sauf ceux dont le statut est « Transféré » ou « Radié » (Membre, Inactif, Transfert demandé, Censuré, Témoignage restent comptés). `jusqua` : on ne compte pas les personnes inscrites après la fin du mois évalué. */
function membresActifs(jusqua){return (db.membres||[]).filter(m=>same({egl:m.egl})&&!/^(transfere|radie)$/.test(nz(m.statut||'Membre'))&&(!jusqua||!m.date||m.date<=jusqua))}
function presenceMoyenne(from,to){const L=(db.cultes||[]).filter(c=>same(c)&&c.date>=from&&c.date<=to&&/culte/i.test(c.type||'Culte'));
  if(!L.length)return{v:0,n:0};const tot=L.reduce((a,c)=>a+(+c.h||0)+(+c.f||0)+(+c.e||0)+(+c.v||0),0);return{v:tot/L.length,n:L.length}}
function visites(from,to){return (db.visitesPast||[]).filter(v=>same(v)&&v.date>=from&&v.date<=to)}
function pasteurDe(){const u=(db.users||[]).find(x=>x.role==='pasteur'&&!x.blocked&&(!x.eglise||nz(x.eglise)===nz(eg())));return u?u.nom:''}

/* ================= 2. CALCULS ================= */
function pctOf(a,b){return b>0?a/b*100:null}
function calcRapport(mois,annee,dev,man){
  man=man||{};
  const from=`${annee}-${pad(mois)}-01`,to=`${annee}-${pad(mois)}-31`,fromN=`${annee}-01-01`,toN=to,fromP=`${annee-1}-01-01`,toP=`${annee-1}-${pad(mois)}-31`;
  const pres=presenceMoyenne(from,to);
  const rd=distinctPers(isDime,from,to),ro=distinctPers(isOff,from,to);
  const dbl=[...rd].filter(k=>ro.has(k)).length;
  const r={eglise_groupe:eg(),mois,annee,devise:dev,
    effectif_membres_debut:membresActifs(to).length,
    presence_moyenne_culte:Math.round(pres.v*10)/10,nb_cultes:pres.n,
    membres_enveloppe_double:man.membres_enveloppe_double!=null&&man.membres_enveloppe_double!==''?+man.membres_enveloppe_double:dbl,
    membres_rendant_dime:rd.size,
    objectif_dimes:+man.objectif_dimes||0,
    dimes_mensuelles_realisees:sumEnt(isDime,from,to,dev),
    dimes_cumulees_an_actuel:sumEnt(isDime,fromN,toN,dev),
    dimes_cumulees_an_precedent:sumEnt(isDime,fromP,toP,dev),
    nombre_donnant_offrandes:ro.size,
    objectif_offrandes:+man.objectif_offrandes||0,
    offrandes_mensuelles_realisees:sumEnt(isOff,from,to,dev),
    offrandes_cumulees_an_actuel:sumEnt(isOff,fromN,toN,dev),
    offrandes_cumulees_an_precedent:sumEnt(isOff,fromP,toP,dev),
    nombre_visites_pastorales:visites(from,to).length,
    pasteur_responsable:man.pasteur_responsable||pasteurDe()};
  /* lignes dérivées */
  r.pct_dimes=pctOf(r.dimes_mensuelles_realisees,r.objectif_dimes);
  r.diff_dimes=r.dimes_cumulees_an_actuel-r.dimes_cumulees_an_precedent;
  r.var_dimes=pctOf(r.diff_dimes,r.dimes_cumulees_an_precedent);
  r.percap_dimes=r.effectif_membres_debut>0?r.dimes_mensuelles_realisees/r.effectif_membres_debut:null;
  r.pct_offrandes=pctOf(r.offrandes_mensuelles_realisees,r.objectif_offrandes);
  r.diff_offrandes=r.offrandes_cumulees_an_actuel-r.offrandes_cumulees_an_precedent;
  r.var_offrandes=pctOf(r.diff_offrandes,r.offrandes_cumulees_an_precedent);
  r.percap_offrandes=r.effectif_membres_debut>0?r.offrandes_mensuelles_realisees/r.effectif_membres_debut:null;
  return r}
const rowKey=(m,a)=>nz(eg())+'|'+a+'|'+m;
window.gcvCalc=(m,a,dev,man)=>calcRapport(m,a,dev||((db.budget&&db.budget.cfg&&db.budget.cfg.base)||'USD'),man||{});
const saved=(m,a)=>AR('gcvRapports').find(x=>nz(x.eglise_groupe)===nz(eg())&&+x.mois===+m&&+x.annee===+a);

/* ================= 3. INTERFACE ================= */
const st=window.__gcv=window.__gcv||{m:(new Date().getMonth()+1),y:new Date().getFullYear(),dev:null};
const baseDev=()=>st.dev||((db.budget&&db.budget.cfg&&db.budget.cfg.base)||'USD');
const sg=(v,s)=>v>0?'+'+f2(v)+(s||''):f2(v)+(s||'');
const css=document.createElement('style');css.textContent=`
.gcvp{max-width:860px;margin:0 auto}.gcvh{text-align:center;margin:6px 0 12px}.gcvh h2{margin:0;letter-spacing:.5px}
.gcvt{width:100%;border-collapse:collapse;font-size:14.5px}.gcvt th,.gcvt td{border:1px solid #9aa8b3;padding:6px 9px}
.gcvt .sec td{background:#12324a;color:#fff;font-weight:700;letter-spacing:.4px}.gcvt td.n{width:36px;text-align:center;color:#6b7b86}
.gcvt td.v{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}.gcvt td.d{background:#f3f6f8}
.gcvt td.v input{width:130px;text-align:right}.gcvsel{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}.gcvsel>div{min-width:120px}
.gcvsig{display:flex;justify-content:space-between;margin-top:34px;gap:20px}.gcvsig div{flex:1;border-top:1px solid #333;text-align:center;padding-top:4px;font-size:13px}
@media print{.gcvno{display:none!important}}`;document.head.appendChild(css);

function linesDef(r,edit){
  const inp=(id,v,step)=>edit?`<input id=${id} type=number min=0 step=${step||'any'} value="${v}" oninput="gcvLive()">`:f2(v);
  const pc=v=>v==null?'—':f2(v)+' %';
  const d=r.devise,N=r.annee,P=r.annee-1;
  /* Fiche « Évaluation mensuelle des églises/groupe » : 22 rubriques, dans l'ordre et avec les libellés du formulaire papier */
  return [
   [1,'Effectif des membres (Début trimestre courant)',f0(r.effectif_membres_debut),'tous les membres de la base, sauf Transférés et Radiés'],
   [2,'Présence moyenne au culte',f2(r.presence_moyenne_culte)+(r.nb_cultes?` <small>(${r.nb_cultes} culte${r.nb_cultes>1?'s':''})</small>`:' <small>(aucun culte saisi)</small>'),'moyenne des cultes du mois (hommes + femmes + enfants + visiteurs)'],
   [3,'Nombre des membres qui ont les enveloppes à double poche',edit?inp('gcv_dbl',r.membres_enveloppe_double,1):f0(r.membres_enveloppe_double),'dîme + offrande donnés dans le mois (modifiable)'],
   [4,'Nombre des membres rendant la Dîme',f0(r.membres_rendant_dime),'membres distincts ayant une dîme dans le mois (Finance)'],
   [5,'Objectifs des dîmes mensuelles en '+d,edit?inp('gcv_od',r.objectif_dimes):f2(r.objectif_dimes),'saisi'],
   [6,'Dîmes mensuelles réalisées',f2(r.dimes_mensuelles_realisees),'Finance : entrées « Dîme » du mois'],
   [7,'% des dîmes mensuelles réalisées par rapport à l’objectif',pc(r.pct_dimes),'réalisé ÷ objectif',1],
   [8,'Dîmes cumulées '+P+' en '+d,f2(r.dimes_cumulees_an_precedent),'janvier → fin du mois, année '+P],
   [9,'Dîmes cumulées '+N+' en '+d,f2(r.dimes_cumulees_an_actuel),'janvier → fin du mois, année '+N],
   [10,'La différence des dîmes cumulées '+N+' – '+P+' en '+d,sg(r.diff_dimes),'',1],
   [11,'% de la différence des dîmes cumulées '+P+' et '+N,r.var_dimes==null?'—':sg(r.var_dimes,' %'),'(N − N-1) ÷ N-1',1],
   [12,'Per capita des dîmes (Dîmes moyenne par membre) en '+d,r.percap_dimes==null?'—':f2(r.percap_dimes),'dîmes du mois ÷ effectif des membres',1],
   [13,'Nombre des membres donnant les offrandes',f0(r.nombre_donnant_offrandes),'membres distincts ayant une offrande dans le mois (Finance)'],
   [14,'Objectif des offrandes mensuelles en '+d,edit?inp('gcv_oo',r.objectif_offrandes):f2(r.objectif_offrandes),'saisi'],
   [15,'Offrandes mensuelles réalisées en '+d+' (100 %)',f2(r.offrandes_mensuelles_realisees),'Finance : entrées « Offrande » du mois'],
   [16,'% des offrandes mensuelles réalisées par rapport à l’objectif',pc(r.pct_offrandes),'réalisé ÷ objectif',1],
   [17,'Offrandes cumulées en '+P+' '+d,f2(r.offrandes_cumulees_an_precedent),'janvier → fin du mois, année '+P],
   [18,'Offrandes cumulées en '+N+' '+d,f2(r.offrandes_cumulees_an_actuel),'janvier → fin du mois, année '+N],
   [19,'La différence des offrandes cumulées '+N+' et '+P+' en '+d,sg(r.diff_offrandes),'',1],
   [20,'% de la différence cumulée '+P+'-'+N,r.var_offrandes==null?'—':sg(r.var_offrandes,' %'),'(N − N-1) ÷ N-1',1],
   [21,'Per capita des offrandes (offrandes moyenne par membres)',r.percap_offrandes==null?'—':f2(r.percap_offrandes),'offrandes du mois ÷ effectif des membres',1],
   [22,'Nombre des visites pastorales aux membres',f0(r.nombre_visites_pastorales),'visites enregistrées ci-dessous']]}
function dFR(){const t=new Date();return pad(t.getDate())+'/'+pad(t.getMonth()+1)+'/'+t.getFullYear()}
function paperHead(r){return `<div class=gcvh style="line-height:1.4"><b>MISSION ÉVANGÉLIQUE DES ADVENTISTES DU SEPTIÈME JOUR</b><br><b>MISSION DE KINSHASA</b><br><b><u>GESTION CHRÉTIENNE DE LA VIE</u></b><h3 style="margin:16px 0 8px"><u>ÉVALUATION MENSUELLE DES ÉGLISES/GROUPE</u></h3><div>Église/Groupe de <b><u>&nbsp;${E(r.eglise_groupe||'…………')}&nbsp;</u></b> &nbsp; Mois de <b><u>&nbsp;${E(MOIS[st.m].toUpperCase())} ${st.y}&nbsp;</u></b></div></div>`}
function paperFoot(r){return `<div style="margin-top:18px"><p>Fait à Kinshasa, le <b><u>${dFR()}</u></b></p><p style="margin-top:14px">Par le pasteur <b>${E(r.pasteur_responsable||'………………………')}</b></p><p style="margin-top:14px">Signature</p><div style="height:60px"></div></div>`}
function tableHTML(r,edit){return `<table class=gcvt><tr><th>N°<th>Rubrique<th style="text-align:right">Valeur<th class=gcvno>Source / calcul</tr>${linesDef(r,edit).map(l=>l.length===1?`<tr class=sec><td colspan=4>${l[0]}`:`<tr><td class=n>${l[0]}<td>${l[1]}<td class="v${l[4]?' d':''}">${l[2]}<td class=gcvno><small class=mut>${l[3]}</small>`).join('')}</table>`}
function manual(){const s=saved(st.m,st.y);return s?{objectif_dimes:s.objectif_dimes,objectif_offrandes:s.objectif_offrandes,membres_enveloppe_double:s._manDbl,pasteur_responsable:s.pasteur_responsable}:{}}
function current(){const man=manual();const m2=window.__gcvDraft&&window.__gcvDraft.k===rowKey(st.m,st.y)?window.__gcvDraft.v:man;return calcRapport(st.m,st.y,baseDev(),m2)}
function visitesHTML(){const from=`${st.y}-${pad(st.m)}-01`,to=`${st.y}-${pad(st.m)}-31`,L=visites(from,to).sort((a,b)=>a.date<b.date?1:-1);
  return `<div class="card gcvno"><h4 style="margin:0 0 6px">🙏 Visites pastorales — ${MOIS[st.m]} ${st.y} (${L.length})</h4>
  ${canEdit()?`<div class=gcvsel><div><label>Date</label><input type=date id=vp_d value="${T0()}"></div><div style="flex:1;min-width:180px"><label>Personne / famille visitée</label><input id=vp_p maxlength=80></div><div><label>Motif</label><select id=vp_m><option>Maladie</option><option>Famille</option><option>Deuil</option><option>Réconciliation</option><option>Encouragement</option><option>Autre</option></select></div><div><label>&nbsp;</label><button type=button class=pri onclick="gcvVisAdd()">＋ Ajouter</button></div></div><p id=vp_e class=err></p>`:''}
  ${L.map(v=>`<div class=ev><small>${E(v.date)}</small> <b>${E(v.pers)}</b> — ${E(v.motif)} <small class=mut>${E(v.par||'')}</small>${canEdit()?` <button type=button onclick="gcvVisDel('${v.id}')">🗑</button>`:''}</div>`).join('')||'<p class=mut>Aucune visite enregistrée ce mois-ci.</p>'}</div>`}
window.gcvVisAdd=function(){if(!canEdit())return;const d=G('vp_d').value,p=G('vp_p').value.trim(),m=G('vp_m').value,e=G('vp_e');
  if(!d||p.length<2){if(e)e.textContent='Indiquez la date et la personne visitée.';return}
  AR('visitesPast').push({id:NID('vp'),egl:eg(),date:d,pers:p,motif:m,par:me.nom,ts:Date.now()});safe(()=>log('Visite pastorale : '+p));
  st.y=+d.slice(0,4);st.m=+d.slice(5,7);save();go('gcv')};
window.gcvVisDel=function(id){if(!canEdit()||!confirm('Supprimer cette visite ?'))return;db.visitesPast=AR('visitesPast').filter(x=>x.id!==id);save();go('gcv')};
window.gcvSel=function(){st.m=+G('gcv_m').value;st.y=+G('gcv_y').value;st.dev=G('gcv_dv').value;window.__gcvDraft=null;go('gcv')};
window.gcvLive=function(){const g=i=>G(i)?num(G(i).value):null;
  window.__gcvDraft={k:rowKey(st.m,st.y),v:{objectif_dimes:g('gcv_od')||0,objectif_offrandes:g('gcv_oo')||0,membres_enveloppe_double:G('gcv_dbl')?G('gcv_dbl').value:'',pasteur_responsable:(G('gcv_pas')||{}).value||''}};
  const r=current(),t=G('gcvtab');if(t){const a=document.activeElement&&document.activeElement.id,v=a&&G(a)?G(a).value:null,pos=a&&G(a)?G(a).selectionStart:null;t.innerHTML=tableHTML(r,canEdit());if(a&&G(a)){G(a).value=v;G(a).focus();try{G(a).setSelectionRange(pos,pos)}catch(e){}}}};
window.gcvSave=function(){if(!canEdit())return alert('⛔ Réservé à l’Administrateur, au Pasteur, au Secrétaire et au responsable départemental G.C.V autorisé.');
  gcvLive();const man=window.__gcvDraft.v,r=calcRapport(st.m,st.y,baseDev(),man);
  const row={...r,_manDbl:man.membres_enveloppe_double};delete row.nb_cultes;
  const ex=saved(st.m,st.y);
  if(ex){Object.assign(row,{id:ex.id,date_creation:ex.date_creation,date_maj:T0(),maj_par:me.nom});Object.assign(ex,row)}
  else AR('gcvRapports').push({...row,id:NID('gr'),date_creation:T0(),par:me.nom});
  safe(()=>log('Rapport GCV enregistré : '+MOIS[st.m]+' '+st.y));window.__gcvDraft=null;save();alert('✅ Rapport GCV de '+MOIS[st.m]+' '+st.y+' enregistré.');go('gcv')};
window.gcvDel=function(){const ex=saved(st.m,st.y);if(!ex||!canEdit()||!confirm('Supprimer le rapport enregistré ? (les chiffres automatiques restent recalculables)'))return;db.gcvRapports=AR('gcvRapports').filter(x=>x!==ex);save();go('gcv')};
window.gcvPrint=function(){if(typeof printDoc!=='function')return;gcvLive();const r=current();
  printDoc(paperHead(r)+tableHTML(r,false).replace(/<th class=gcvno>.*?<\/th>/,'').replace(/<td class=gcvno>.*?<\/td>/g,'').replace(/<th style="text-align:right">Valeur<th class=gcvno>Source \/ calcul/,'<th style="text-align:right">Valeur')+paperFoot(r))};
window.gcvOld=function(){const o=G('gcvold');if(o)o.style.display=o.style.display==='none'?'block':'none'};

V.gcv=function(){
  const yrs=[...new Set([new Date().getFullYear()+1,new Date().getFullYear(),new Date().getFullYear()-1,new Date().getFullYear()-2,st.y])].sort((a,b)=>b-a);
  const r=current(),ex=saved(st.m,st.y),edit=canEdit(),old=(db.gcv||[]).filter(x=>!x.egl||nz(x.egl)===nz(eg()));
  return `<div class=gcvp><div class="card gcvno"><div class=row><h3 style="margin:0">🧭 GCV — Gestion Chrétienne de la Vie</h3></div>
  <p class=mut style="margin:4px 0 8px">Rapport mensuel d’évaluation de l’église, généré automatiquement à partir des Membres, des Cultes et présences, des Entrées financières et des visites pastorales.</p>
  <div class=gcvsel><div><label>Mois</label><select id=gcv_m onchange="gcvSel()">${MOIS.slice(1).map((m,i)=>`<option value=${i+1}${i+1===st.m?' selected':''}>${m}</option>`).join('')}</select></div>
  <div><label>Année</label><select id=gcv_y onchange="gcvSel()">${yrs.map(y=>`<option${y===st.y?' selected':''}>${y}</option>`).join('')}</select></div>
  <div><label>Devise</label><select id=gcv_dv onchange="gcvSel()">${['USD','CDF','EUR'].map(d=>`<option${d===baseDev()?' selected':''}>${d}</option>`).join('')}</select></div></div>
  ${edit?`<div class=gcvsel style="margin-top:8px"><div style="flex:1;min-width:220px"><label>Pasteur responsable</label><input id=gcv_pas value="${E(r.pasteur_responsable)}" oninput="gcvLive()"></div></div>`:''}
  <div class=row style="gap:8px;flex-wrap:wrap;margin-top:10px">${edit?'<button type=button class=pri onclick="gcvSave()">💾 Enregistrer le rapport</button>':''}<button type=button onclick="gcvPrint()">🖨 Imprimer</button>${ex&&edit?'<button type=button class=ko onclick="gcvDel()">🗑 Supprimer l’enregistrement</button>':''}</div>
  <p class=mut style="margin:6px 0 0"><small>${ex?`✅ Rapport enregistré le ${E(ex.date_creation)}${ex.date_maj?' (mis à jour le '+E(ex.date_maj)+')':''}. Les chiffres ci-dessous sont recalculés en direct ; cliquez sur « Enregistrer » pour figer la version.`:'Les chiffres sont calculés en direct. « Enregistrer » conserve ce rapport dans l’historique.'} Taux de conversion : ceux du module Budget.</small></p></div>
  <div class=card style="padding:14px">${paperHead(r)}
  <div id=gcvtab class=tw>${tableHTML(r,edit)}</div>${paperFoot(r)}</div>
  ${visitesHTML()}
  <div class="card gcvno"><h4 style="margin:0 0 6px">📚 Rapports enregistrés</h4>${AR('gcvRapports').filter(x=>nz(x.eglise_groupe)===nz(eg())).sort((a,b)=>(b.annee*100+b.mois)-(a.annee*100+a.mois)).slice(0,24).map(x=>`<button type=button class=gcvh2 onclick="__gcv.m=${x.mois};__gcv.y=${x.annee};go('gcv')" style="margin:2px">${MOIS[x.mois].slice(0,4)}. ${x.annee}</button>`).join('')||'<p class=mut>Aucun rapport enregistré.</p>'}</div>
  ${old.length?`<div class="card gcvno"><button type=button onclick="gcvOld()">🗂 Anciens enregistrements G.C.V (${old.length})</button><div id=gcvold style="display:none;margin-top:6px">${old.map(x=>`<div class=ev><small>${E(x.date||'')}</small> <b>${E(x.titre||'G.C.V')}</b> — ${E(x.obs||'')} <small class=mut>${E(x.par||'')}</small></div>`).join('')}</div></div>`:''}
  ${edit?`<div class=card id=gcvFedCard><h3 style="margin:0 0 6px">🤝 Collaboration institutionnelle G.C.V</h3><p class=mut>Réservé au Directeur G.C.V local et au responsable officiel du département. Messagerie interne avec le Directeur Fédéral G.C.V : texte, pièces jointes (documents, images, PDF), historique des échanges et notifications.</p><button type=button class=pri onclick="depFedChat('gcv')">✉️ Écrire au Directeur Fédéral G.C.V</button></div>`:''}</div>`};

/* ================= 4. Remplacement de l'ancien département G.C.V ================= */
safe(()=>{const m=MODS.find(x=>x[0]==='gcv');if(m)m[1]='GCV — Gestion Chrétienne de la Vie';IC.gcv='🧭'},'label');
function retire(){safe(()=>{db.deptSup=AR('deptSup');['G.C.V','GCV'].forEach(n=>{if(!db.deptSup.some(x=>nz(x)===nz(n)))db.deptSup.push(n)});
  const D=window.DEPS_CAT;if(Array.isArray(D)){for(let i=D.length-1;i>=0;i--){if(nz(D[i][2])==='gcv')D.splice(i,1)}}
  if(Array.isArray(db.deptCustom))db.deptCustom=db.deptCustom.filter(d=>nz(d&&d.nom)!=='gcv');
  /* départements « G.C.V » sans responsable : retirés de la liste des départements d'église */
  if(Array.isArray(db.depts)){const n=db.depts.length;db.depts=db.depts.filter(d=>!(nz(d&&d.nom)==='gcv'&&!String(d.resp||'').trim()&&!d.respId));if(db.depts.length!==n)save()}},'retire')}
retire();setTimeout(retire,800);setInterval(retire,5000);
const os=window.sysDepts;if(typeof os==='function'&&!os.__v38){const w=function(){const r=os.apply(this,arguments);return Array.isArray(r)?r.filter(n=>nz(n)!=='gcv'):r};w.__v38=1;window.sysDepts=w}
})();

