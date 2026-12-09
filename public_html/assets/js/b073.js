
/* =====================================================================
   GEGISS V1.42 — Module « Gestion des cultes » (clé : gcultes)
   Intégré à l'architecture existante : MODS/ALL/GR/IC, V/P, can()/canAct(),
   curEgl()/myEgl(), own(), log(), save(), db.membres, db.depts, db.users,
   db.visiteurs, db.ecole.classes, db.cultes (Statistiques secrétariat),
   db.entrees (Finance, via réception par le trésorier), db.progSem, db.chat.
   Données propres au module : db.gcultes.{events,prog,resp,lecons,esMon,pres,
   musique,groupes,repet,annonces,collectes,suivi,logist,params,modeles}
   Chaque enregistrement porte « egl » (isolation stricte par église).
   Persistance : celle de Gegiss (save() → localStorage + DataVault). Aucune
   sécurité serveur n'est simulée : voir Paramètres du module → Limites.
   ===================================================================== */
(function(){'use strict';
if(window.__gc42)return;window.__gc42=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const safe=(f,l,d)=>{try{return f()}catch(e){try{console.warn('gcultes '+(l||''),e)}catch(x){}return d}};
const T0=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const NID=p=>(p||'gc')+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const okId=s=>/^[A-Za-z0-9_\-]{1,64}$/.test(String(s||''));
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const nowS=()=>new Date().toLocaleString('fr-FR');
const f2=v=>Number(Math.round((+v||0)*100)/100).toLocaleString('fr-FR');
const ME=()=>{try{return (typeof me!=='undefined'&&me)?me:null}catch(e){return null}};
const role=()=>String((ME()||{}).role||'');
const isAdm=()=>{const m=ME();return !!(m&&(m.role==='admin'||m.sup))};
const EG=()=>safe(()=>{const m=ME();if(!m)return '';if(m.role==='admin'){const v=typeof myEgl==='function'?myEgl():'';return v||''}return (typeof curEgl==='function'?curEgl():'')||''},'EG','');
const sameE=a=>{const e=EG();return !!e&&nz(a)===nz(e)};
const DEVS=()=>{const d=safe(()=>(typeof DEV!=='undefined'&&Array.isArray(DEV)?DEV:[]),'dev',[]).filter(x=>['USD','CDF'].includes(x));return d.length?d:['USD','CDF']};
const LOG=a=>safe(()=>{if(typeof log==='function')log('Gestion des cultes : '+a)},'log');
const SAVE=()=>{try{save();return true}catch(e){console.error('gcultes save',e);alert('⚠️ L’enregistrement a échoué (mémoire du navigateur pleine ou indisponible). Faites une sauvegarde puis réessayez.');return false}};
const ASK=async m=>{try{if(typeof ensAsk==='function')return await ensAsk(m)}catch(e){}return confirm(m)};
const num=(v,min,max)=>{const n=Number(String(v==null?'':v).replace(',','.'));if(!isFinite(n))return NaN;if(min!=null&&n<min)return NaN;if(max!=null&&n>max)return NaN;return n};
const int0=v=>{const n=parseInt(v,10);return isFinite(n)&&n>=0&&n<=100000?n:0};
const val=i=>{const e=G(i);return e?String(e.value==null?'':e.value).trim():''};
const chk=i=>{const e=G(i);return !!(e&&e.checked)};
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s+'T00:00:00'));
const isTime=s=>!s||/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const clip=(s,n)=>String(s||'').slice(0,n);

/* ---------------- données ---------------- */
const KEYS=['events','prog','resp','lecons','esMon','pres','musique','groupes','repet','annonces','collectes','suivi','logist','params','modeles'];
function GC(){if(!db.gcultes||typeof db.gcultes!=='object'||Array.isArray(db.gcultes))db.gcultes={};const g=db.gcultes;KEYS.forEach(k=>{if(!Array.isArray(g[k]))g[k]=[]});return g}
const L=k=>GC()[k].filter(x=>x&&!x.del&&sameE(x.egl));
const byId=(k,id)=>GC()[k].find(x=>x&&x.id===id&&!x.del&&sameE(x.egl));
function stamp(x,isNew){const m=ME()||{};if(isNew){x.id=x.id||NID(); x.egl=EG(); x.cree=nowS(); x.par=m.id||''; x.parNom=m.nom||''; x.ts=Date.now()}x.maj=nowS();x.majPar=m.nom||'';return x}
function softDel(k,id,label){const x=byId(k,id);if(!x)return false;x.del={par:(ME()||{}).nom||'',d:nowS(),ts:Date.now()};LOG('suppression ('+k+') '+(label||id));return true}
/* membres / départements / utilisateurs réels de Gegiss, église courante uniquement */
const MEMB=()=>safe(()=>(db.membres||[]).filter(m=>m&&(!m.egl||sameE(m.egl))&&!/radi|transf[ée]r[ée]$/i.test(m.statut||'')).sort((a,b)=>String(a.nom||'').localeCompare(String(b.nom||''),'fr')),'memb',[]);
const memName=id=>{const m=(db.membres||[]).find(x=>x.id===id);return m?m.nom:''};
const DEPTS=()=>safe(()=>(db.depts||[]).filter(d=>d&&(!d.egl||sameE(d.egl))).sort((a,b)=>String(a.nom||'').localeCompare(String(b.nom||''),'fr')),'depts',[]);
const USERS=()=>safe(()=>(db.users||[]).filter(u=>u&&!u.blocked&&sameE(u.eglise||'')),'users',[]);
const CLASSES=()=>safe(()=>((db.ecole&&db.ecole.classes)||[]).filter(c=>c&&sameE(c.egl)),'classes',[]);
const VISIT=()=>safe(()=>(Array.isArray(db.visiteurs)?db.visiteurs:[]).filter(v=>v&&sameE(v.egl)&&!v.converti),'vis',[]);

/* ---------------- paramètres ---------------- */
const DEF_PAR={heureES:'09:00',heureCD:'10:30',approbateurs:['pasteur','ancien1'],delaiAnn:2,semaine:'dimanche'};
function PAR(){const p=GC().params.find(x=>x&&!x.del&&sameE(x.egl));return Object.assign({},DEF_PAR,p||{})}
const TYPES=['École du sabbat','Culte divin','Culte de prière','Culte de jeunesse (AJA)','Vêpres','Réunion de comité','Répétition','Autre réunion'];
const CERS=['Sainte-Cène','Baptême','Action de grâce','Mariage','Culte funèbre','Investiture','Évangélisation','Camp meeting'];
const CHECK={
 'Sainte-Cène':['Annonce faite le sabbat précédent','Pain sans levain préparé','Jus de raisin non fermenté','Linges et bassines (lavement des pieds)','Diacres et diaconesses désignés','Officiant (pasteur ou ancien consacré)'],
 'Baptême':['Candidats examinés et approuvés par le comité','Baptistère / lieu préparé','Robes baptismales','Certificats de baptême','Officiant désigné','Enregistrement dans le module Baptême'],
 'Action de grâce':['Motif et personnes concernées confirmés','Programme spécial','Offrande spéciale prévue'],
 'Mariage':['Dossier civil vérifié','Conseils prénuptiaux effectués','Officiant désigné','Décoration','Programme imprimé'],
 'Culte funèbre':['Famille contactée','Officiant désigné','Lieu et transport','Programme','Chants choisis'],
 'Investiture':['Liste des personnes à investir validée','Insignes / certificats','Officiant désigné','Programme'],
 'Évangélisation':['Thème / série de réunions','Lieu et autorisations','Sonorisation','Littérature et dépliants','Équipe d’accueil des visiteurs'],
 'Camp meeting':['Site et autorisations','Hébergement','Programme général','Restauration','Budget suivi dans le module Camp meeting']};
const ALLTYPES=()=>TYPES.concat(CERS);
const isCer=t=>CERS.includes(t);
const PARTIES=['Prélude','Accueil','Doxologie','Invocation','Chant d’assemblée','Lecture biblique','Prière pastorale','Rapport missionnaire','Étude de la leçon','Histoire des enfants','Offrandes','Chant spécial','Annonces','Sermon','Appel','Chant final','Bénédiction','Postlude'];
const MODELES_STD=[
 {id:'std_cd',nom:'Culte divin (modèle standard)',std:1,parties:[['Prélude',5],['Accueil',3],['Doxologie',3],['Invocation',2],['Lecture biblique',3],['Prière pastorale',5],['Annonces',5],['Offrandes',7],['Chant spécial',5],['Sermon',40],['Chant final',4],['Bénédiction',2]]},
 {id:'std_es',nom:'École du sabbat (modèle standard)',std:1,parties:[['Chant d’assemblée',5],['Prière',3],['Rapport missionnaire',10],['Étude de la leçon',40],['Offrandes',5],['Chant final',3]]},
 {id:'std_sc',nom:'Sainte-Cène',std:1,parties:[['Chant d’assemblée',5],['Lecture biblique',5],['Sermon',20],['Lavement des pieds',20],['Partage du pain',10],['Partage de la coupe',10],['Chant final',5],['Bénédiction',2]]}];
const MODELES=()=>MODELES_STD.concat(L('modeles'));
const RECUEILS=['Hymnes et Louanges','Chants d’Espérance','Nyimbo za Kristo','Nzembo','Autre'];
const LOGCAT=['Sonorisation','Accueil','Matériel','Projection','Décoration','Sécurité','Propreté','Autre'];
const LOGST=['À faire','En cours','Fait','Bloqué'];
const NATURES=[['Dîme','Dîme'],['Offrande ordinaire','Offrande'],['Offrande missionnaire','Offrande'],['Offrande spéciale','Offrande'],['Action de grâce','Offrande'],['Autre','Autre']];
const ETAPES=['Nouveau','À contacter','Contacté','Visité','Intégré (en préparation au baptême)','Sans suite'];

/* ---------------- droits ----------------
   1) le module doit être autorisé par le système Gegiss (can / canAct 'gcultes')
   2) puis la section doit être ouverte au rôle (matrice ci-dessous)          */
const W={cal:['pasteur','ancien1','secretaire'],prog:['pasteur','ancien1','secretaire'],interv:['pasteur','ancien1','secretaire'],
 ecole:['pasteur','ancien1','secretaire','sec_ecole'],pres:['pasteur','ancien1','secretaire','sec_ecole'],musique:['pasteur','ancien1','secretaire'],
 cer:['pasteur','ancien1','secretaire'],logist:['pasteur','ancien1','secretaire'],params:['pasteur'],dimes:['tresorier','secretaire'],visit:['pasteur','ancien1','secretaire']};
const VIEWX={dimes:['pasteur','tresorier','secretaire'],visit:['pasteur','ancien1','secretaire'],params:['pasteur']};
const PASTO=()=>isAdm()||['pasteur','ancien1'].includes(role());
const FINV=()=>isAdm()||VIEWX.dimes.includes(role());
const RCV=()=>isAdm()||role()==='tresorier';
const canMod=()=>safe(()=>typeof can==='function'&&can('gcultes'),'can',false);
const ca=a=>safe(()=>typeof canAct==='function'&&canAct('gcultes',a),'canAct',false);
function secView(s){if(!canMod())return false;if(isAdm())return true;if(VIEWX[s])return VIEWX[s].includes(role());return true}
function secW(s,a){if(!canMod()||!ca(a||'add'))return false;if(isAdm())return true;return (W[s]||[]).includes(role())}
function deny(a){alert('⛔ Action refusée : vous n’avez pas le droit « '+({add:'ajouter',edit:'modifier',delete:'supprimer',view:'consulter'}[a]||a)+' » dans cette partie de « Gestion des cultes ». Contactez l’administrateur.');return false}
/* départements gérés par l'utilisateur (responsable) */
function myDepts(){const m=ME();if(!m)return[];if(isAdm()||['pasteur','secretaire','ancien1'].includes(role()))return DEPTS().map(d=>d.nom);
 const s=new Set();if(m.role==='departement'&&m.dept)String(m.dept).split(',').forEach(x=>x.trim()&&s.add(x.trim()));
 DEPTS().forEach(d=>{if((d.respId&&d.respId===m.id)||(d.resp&&nz(d.resp)===nz(m.nom)))s.add(d.nom)});return [...s]}
const isMyDept=n=>myDepts().some(d=>nz(d)===nz(n));
const isMusicResp=()=>myDepts().some(d=>/musi|chant|louange|chor|chorale/i.test(d));
function approvers(){const p=PAR();return USERS().filter(u=>u.role==='admin'||(p.approbateurs||[]).includes(u.role)||u.canValidate)}
function canApprove(){const m=ME();if(!m||!canMod()||!ca('edit'))return false;if(isAdm())return true;return (PAR().approbateurs||[]).includes(m.role)||!!m.canValidate}
function notify(users,msg){safe(()=>{db.chat=Array.isArray(db.chat)?db.chat:[];const m=ME();const ts=Date.now();users.forEach((u,i)=>{if(!u||!m||u.id===m.id)return;db.chat.push({id:NID('ch'),ts:ts+i,date:T0(),r:0,egl:EG(),from:'u:'+m.id,to:'u:'+u.id,by:m.nom,txt:msg})});if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}

/* ---------------- état d'interface ---------------- */
const ST={tab:'dash',f:{},week:T0(),month:T0().slice(0,7)};
const TABS=[['dash','📊','Tableau de bord'],['cal','🗓️','Calendrier'],['prog','📝','Programmes'],['interv','🎤','Intervenants'],['ecole','📖','École du sabbat'],['pres','🧮','Présences'],['musique','🎵','Musique et louanges'],['annonces','📢','Annonces'],['dimes','💵','Dîmes et offrandes'],['visit','🤝','Visiteurs et suivi'],['cer','🕊️','Cérémonies'],['logist','🧰','Logistique'],['rapports','📈','Rapports'],['params','⚙️','Paramètres']];
const tabOk=k=>secView(k);

/* ---------------- petits composants ---------------- */
const opt=(v,l,s)=>`<option value="${E(v)}"${s?' selected':''}>${E(l==null?v:l)}</option>`;
const selL=(id,list,cur,blank)=>`<select id="${id}">${blank!=null?opt('',blank,!cur):''}${list.map(x=>Array.isArray(x)?opt(x[0],x[1],String(x[0])===String(cur)):opt(x,x,String(x)===String(cur))).join('')}</select>`;
const memSel=(id,cur,blank)=>selL(id,MEMB().map(m=>[m.id,m.nom+(m.fonction&&m.fonction!=='Membre'?' — '+m.fonction:'')]),cur,blank==null?'— Choisir un membre —':blank);
const deptSel=(id,cur,list)=>selL(id,(list||DEPTS().map(d=>d.nom)),cur,'— Département —');
const fl=(lab,html)=>`<div class=gcF><label>${lab}</label>${html}</div>`;
const inp=(id,v,t,extra)=>`<input id="${id}" type="${t||'text'}" value="${E(v==null?'':v)}" ${extra||''}>`;
const tag=(s,c)=>`<span class="gcTag ${c||''}">${E(s)}</span>`;
const stCls=s=>({'Planifié':'b','Confirmé':'g','Réalisé':'g','Annulé':'r','Brouillon':'n','Soumise':'b','Approuvée':'g','Refusée':'r','Présentée':'v','Comptée':'n','Remise au trésorier':'b','Réceptionnée en Finance':'g','Rejetée':'r','À faire':'n','En cours':'b','Fait':'g','Bloqué':'r'}[s]||'n');
const evLabel=e=>e?(frd(e.date)+(e.heure?' '+e.heure:'')+' — '+(e.titre||e.type)):'—';
const evSel=(id,cur,filter,blank)=>selL(id,L('events').filter(filter||(()=>true)).sort((a,b)=>(b.date+b.heure).localeCompare(a.date+a.heure)).slice(0,120).map(e=>[e.id,evLabel(e)]),cur,blank==null?'— Choisir un culte / une réunion —':blank);
const empty=t=>`<p class="mut gcEmpty">${E(t)}</p>`;
const tbl=(head,rows)=>`<div class="tw gcTw"><table class=gcT><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const btn=(lab,js,cls,title)=>`<button type=button class="${cls||''}" onclick="${E(js)}"${title?` title="${E(title)}"`:''}>${lab}</button>`;
const kpi=(lab,v,sub,cls)=>`<div class="gcK ${cls||''}"><small>${E(lab)}</small><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`;
function errBox(m){const e=G('gcErr');if(e){e.textContent=m;e.scrollIntoView({block:'nearest'})}else alert(m);return false}
function sabbatOf(d){const x=new Date((d||T0())+'T12:00:00');const k=(6-x.getDay()+7)%7;x.setDate(x.getDate()+k);return x.toISOString().slice(0,10)}
function weekRange(d){const x=new Date((d||T0())+'T12:00:00');const s=new Date(x);s.setDate(x.getDate()-x.getDay());const e=new Date(s);e.setDate(s.getDate()+6);return [s.toISOString().slice(0,10),e.toISOString().slice(0,10)]}
const addMin=(h,m)=>{if(!/^\d{2}:\d{2}$/.test(h||''))return '';const t=+h.slice(0,2)*60+ +h.slice(3)+m;const r=((t%1440)+1440)%1440;return String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0')};

/* ================= coquille du module ================= */
function shell(){
 const e=EG();
 if(!e)return `<div class="card gc"><h2>⛪ Gestion des cultes</h2><p class=mut>Mode « Toutes les églises » : choisissez d’abord une église dans le sélecteur en haut de l’écran. Les cultes, présences, annonces et collectes sont toujours gérés église par église (aucune donnée n’est mélangée entre églises ou entités).</p></div>`;
 return `<div class="card gc gcHead"><div class=gcHr><h2>⛪ Gestion des cultes</h2><span class=gcEg>${E(e)}</span></div>
 <div class=gcTabs id=gcTabs role=tablist>${TABS.filter(t=>tabOk(t[0])).map(t=>`<button type=button data-t="${t[0]}" class="${ST.tab===t[0]?'on':''}" onclick="gcTab('${t[0]}')"><i>${t[1]}</i>${E(t[2])}</button>`).join('')}</div></div>
 <div id=gcBody></div>`}
window.gcTab=function(t,keep){if(!TABS.some(x=>x[0]===t))t='dash';if(!tabOk(t)){deny('view');t='dash'}ST.tab=t;if(!keep)ST.f={};
 safe(()=>document.querySelectorAll('#gcTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t)),'tabs');
 const b=G('gcBody');if(!b)return;
 try{b.innerHTML=(R[t]||R.dash)()}catch(e){console.error('gcultes '+t,e);b.innerHTML=`<div class=card><p class=err>Une erreur a empêché l’affichage de cette partie. Aucune donnée n’a été supprimée.</p><small class=mut>${E(e&&e.message)}</small></div>`}};
window.gcBack=()=>gcTab(ST.tab,true);
const R={};

/* ================= 1. TABLEAU DE BORD ================= */
R.dash=function(){
 const t=T0(),in7=new Date(Date.now()+7*864e5).toISOString().slice(0,10);
 const EV=L('events'),next=EV.filter(e=>e.date>=t&&e.date<=in7&&e.statut!=='Annulé').sort((a,b)=>(a.date+(a.heure||'')).localeCompare(b.date+(b.heure||'')));
 const st=statsWeeks(4);
 const annP=L('annonces').filter(a=>a.statut==='Soumise').length;
 const colP=L('collectes').filter(c=>c.statut==='Remise au trésorier').length,colC=L('collectes').filter(c=>c.statut==='Comptée').length;
 const late=L('logist').filter(x=>x.statut!=='Fait'&&x.echeance&&x.echeance<t).length;
 const sv=L('suivi').filter(s=>s.consent&&s.consent.ok&&!['Intégré (en préparation au baptême)','Sans suite'].includes(s.etape)).length;
 const lec=L('lecons').find(l=>l.sabbat===sabbatOf(t));
 const n0=next[0];
 let progInfo='';if(n0){const P=progOf(n0.id);const tot=P.reduce((a,p)=>a+(+p.duree||0),0),sans=P.filter(p=>!p.intervId&&!p.intervExt).length;progInfo=`<p class=mut>${P.length} partie(s) · durée prévue ${tot} min${n0.heure?' · fin estimée '+addMin(n0.heure,tot):''}${sans?` · <b style="color:#b4534b">${sans} partie(s) sans intervenant</b>`:''}</p>`}
 return `<div class=gcKs>
  ${kpi('Cultes et réunions (7 jours)',next.length)}
  ${kpi('Culte divin — moyenne 4 sab.',st.n?f2(st.cd):'—',st.n?st.n+' sabbat(s) saisi(s)':'aucune présence saisie')}
  ${kpi('École du sabbat — moyenne',st.n?f2(st.es):'—')}
  ${kpi('Participants uniques — moyenne',st.n?f2(st.u):'—','sans double comptage','g')}
  ${canApprove()?kpi('Annonces à valider',annP,'',annP?'w':''):''}
  ${FINV()?kpi('Collectes à remettre / réceptionner',colC+' / '+colP,'',colP?'w':''):''}
  ${secView('logist')?kpi('Tâches logistiques en retard',late,'',late?'r':''):''}
  ${secView('visit')?kpi('Visiteurs en suivi (consentis)',sv):''}
 </div>
 <div class=gcG2>
 <div class=card><h3>Prochain culte</h3>${n0?`<p><b>${E(evLabel(n0))}</b> ${tag(n0.statut||'Planifié',stCls(n0.statut||'Planifié'))}</p><p class=mut>${E(n0.type)}${n0.lieu?' · '+E(n0.lieu):''}${n0.theme?' · Thème : '+E(n0.theme):''}</p>${progInfo}<div class=row>${btn('📝 Programme',`gcProg('${n0.id}')`,'pri')}${btn('🖨️ Imprimer',`gcPrintProg('${n0.id}')`)}</div>`:empty('Aucun culte planifié dans les 7 prochains jours.')}</div>
 <div class=card><h3>Leçon de la semaine</h3>${lec?`<p><b>${E(lec.titre)}</b></p><p class=mut>${E(lec.ref||'')}${lec.mission?'<br>Mission : '+E(lec.mission):''}</p>`:empty('Aucune leçon saisie pour le sabbat du '+frd(sabbatOf(t))+'.')}</div>
 </div>
 <div class=card><h3>Cette semaine</h3>${next.length?next.map(e=>`<div class=gcEv><span class=gcD>${E(frd(e.date))}<br>${E(e.heure||'')}</span><div><b>${E(e.titre||e.type)}</b> ${tag(e.statut||'Planifié',stCls(e.statut||'Planifié'))}<br><small class=mut>${E(e.type)}${e.lieu?' · '+E(e.lieu):''}</small></div></div>`).join(''):empty('Rien de prévu.')}</div>`};

/* ================= 2. CALENDRIER ================= */
R.cal=function(){
 const f=ST.f,m=f.month||ST.month,ty=f.type||'';
 const [y,mo]=m.split('-').map(Number);const first=new Date(y,mo-1,1),days=new Date(y,mo,0).getDate();
 const EV=L('events').filter(e=>e.date&&e.date.slice(0,7)===m&&(!ty||e.type===ty));
 const cells=[];for(let i=0;i<first.getDay();i++)cells.push('<div class="gcC x"></div>');
 for(let d=1;d<=days;d++){const ds=m+'-'+String(d).padStart(2,'0');const de=EV.filter(e=>e.date===ds).sort((a,b)=>(a.heure||'').localeCompare(b.heure||''));
  cells.push(`<div class="gcC${ds===T0()?' t':''}${new Date(ds+'T12:00:00').getDay()===6?' s':''}"><small>${d}</small>${de.map(e=>`<a href="javascript:void 0" onclick="gcEvForm('${e.id}')" class="gcCe ${isCer(e.type)?'c':''} ${e.statut==='Annulé'?'an':''}">${E((e.heure||'')+' '+(e.titre||e.type))}</a>`).join('')}</div>`)}
 const list=EV.sort((a,b)=>(a.date+(a.heure||'')).localeCompare(b.date+(b.heure||'')));
 const w=secW('cal','add');
 return `<div class=card><div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">
  ${fl('Mois',`<input type=month id=gcM value="${E(m)}" onchange="ST_gc('month',this.value)">`)}
  ${fl('Type',selL('gcTy',ALLTYPES(),ty,'Tous les types').replace('<select','<select onchange="ST_gc(\'type\',this.value)"'))}
  ${w?btn('➕ Nouveau culte / réunion',"gcEvForm()",'pri'):''}${w?btn('📅 Générer les sabbats du mois',"gcGenSabbats()"):''}
  ${secW('cal','edit')&&safe(()=>can('calendrier'),'c',false)?btn('📤 Publier dans « Programme de la semaine »',"gcPubSemaine()"):''}
 </div>
 <div class=gcCal><div class=gcCh>Dim</div><div class=gcCh>Lun</div><div class=gcCh>Mar</div><div class=gcCh>Mer</div><div class=gcCh>Jeu</div><div class=gcCh>Ven</div><div class="gcCh s">Sab</div>${cells.join('')}</div></div>
 <div class=card><h3>Liste du mois (${list.length})</h3>${list.length?tbl(['Date','Heure','Type','Titre / thème','Lieu','Statut',''],list.map(e=>`<tr><td>${E(frd(e.date))}</td><td>${E(e.heure||'')}${e.fin?'–'+E(e.fin):''}</td><td>${E(e.type)}</td><td><b>${E(e.titre||'')}</b>${e.theme?'<br><small class=mut>'+E(e.theme)+'</small>':''}</td><td>${E(e.lieu||'')}</td><td>${tag(e.statut||'Planifié',stCls(e.statut||'Planifié'))}</td><td class=gcAct>${btn('📝',`gcProg('${e.id}')`,'','Programme')}${secW('cal','edit')?btn('✎',`gcEvForm('${e.id}')`,'','Modifier')+btn('⧉',`gcEvDup('${e.id}')`,'','Dupliquer à la semaine suivante'):''}${secW('cal','delete')?btn('🗑',`gcEvDel('${e.id}')`,'ko','Supprimer'):''}</td></tr>`)):empty('Aucun culte ni réunion ce mois-ci.')}</div>`};
window.ST_gc=function(k,v){ST.f[k]=v;if(k==='month')ST.month=v;gcTab(ST.tab,true)};

window.gcEvForm=function(id,preType){
 const e=id?byId('events',id):null;if(id&&!e)return alert('Élément introuvable dans cette église.');
 const w=e?secW(isCer(e.type)?'cer':'cal','edit'):secW(preType&&isCer(preType)?'cer':'cal','add');
 const p=PAR(),x=e||{date:sabbatOf(T0()),heure:preType==='École du sabbat'?p.heureES:p.heureCD,type:preType||'Culte divin',statut:'Planifié'};
 const ro=w?'':'disabled';
 const cer=x.cer||{};const cl=(cer.check&&cer.check.length?cer.check:(CHECK[x.type]||[]).map(l=>({l,ok:false})));
 G('gcBody').innerHTML=`<div class=card><h3>${e?(w?'Modifier':'Détail')+' — '+E(e.titre||e.type):'Nouveau culte / réunion'}</h3>
 <div class=gcFG>
 ${fl('Date *',inp('ge_date',x.date,'date',ro))}${fl('Heure de début',inp('ge_h',x.heure,'time',ro))}${fl('Heure de fin',inp('ge_fin',x.fin,'time',ro))}
 ${fl('Type *',selL('ge_type',ALLTYPES(),x.type).replace('<select',`<select ${ro} onchange="gcEvTypeChg()"`))}
 ${fl('Titre',inp('ge_tit',x.titre,'text','maxlength=120 '+ro))}${fl('Thème / texte',inp('ge_th',x.theme,'text','maxlength=160 '+ro))}
 ${fl('Lieu',inp('ge_lieu',x.lieu||'','text','maxlength=120 '+ro))}
 ${fl('Prédicateur / officiant (membre)',memSel('ge_pred',x.predId,'— Aucun / externe —').replace('<select','<select '+ro))}
 ${fl('ou intervenant externe',inp('ge_predx',x.predExt,'text','maxlength=100 placeholder="Nom (invité externe)" '+ro))}
 ${fl('Statut',selL('ge_st',['Planifié','Confirmé','Réalisé','Annulé'],x.statut).replace('<select','<select '+ro))}
 </div>
 ${fl('Notes',`<textarea id=ge_note rows=2 maxlength=800 ${ro}>${E(x.notes||'')}</textarea>`)}
 <div id=ge_cer class=gcCer style="${isCer(x.type)?'':'display:none'}"><h4>🕊️ Cérémonie spéciale</h4>
  ${fl('Personnes concernées (noms uniquement, données minimales)',`<textarea id=ge_cp rows=2 maxlength=600 ${ro}>${E(cer.pers||'')}</textarea>`)}
  ${fl('Responsables / équipe',inp('ge_cr',cer.resp,'text','maxlength=200 '+ro))}
  <div id=ge_cl>${clHTML(cl,ro)}</div>
  ${x.type==='Baptême'&&safe(()=>can('bapteme'),'b',false)?`<p class=mut><small>Les baptêmes eux-mêmes (fiches, certificats) restent enregistrés dans le module existant « Baptême ». ${btn('💧 Ouvrir Baptême',"go('bapteme')")}</small></p>`:''}
  ${x.type==='Camp meeting'&&safe(()=>can('camp'),'b',false)?`<p class=mut><small>Les finances du camp restent dans le module « Camp meeting ». ${btn('⛺ Ouvrir',"go('camp')")}</small></p>`:''}
 </div>
 <p id=gcErr class=err></p>
 <div class=row>${w?btn('💾 Enregistrer',`gcEvSave('${e?e.id:''}')`,'pri'):''}${e?btn('📝 Programme',`gcProg('${e.id}')`):''}${btn('Retour','gcBack()')}</div>
 ${e?`<p class=mut><small>Créé le ${E(e.cree||'')} par ${E(e.parNom||'')}${e.maj?' · modifié le '+E(e.maj)+' par '+E(e.majPar||''):''}</small></p>`:''}</div>`};
function clHTML(cl,ro){return cl.length?`<b>Liste de contrôle</b>${cl.map((c,i)=>`<label class=ck><input type=checkbox class=ge_ck data-l="${E(c.l)}" ${c.ok?'checked':''} ${ro||''}> ${E(c.l)}</label>`).join('')}`:''}
window.gcEvTypeChg=function(){const t=val('ge_type');const b=G('ge_cer');if(b)b.style.display=isCer(t)?'':'none';const c=G('ge_cl');if(c&&!c.dataset.touched)c.innerHTML=clHTML((CHECK[t]||[]).map(l=>({l,ok:false})))};
window.gcEvSave=function(id){
 const e=id?byId('events',id):null;const ty=val('ge_type');
 const sec=isCer(ty)||(e&&isCer(e.type))?'cer':'cal';if(!secW(sec,e?'edit':'add'))return deny(e?'edit':'add');
 const o={date:val('ge_date'),heure:val('ge_h'),fin:val('ge_fin'),type:ty,titre:clip(val('ge_tit'),120),theme:clip(val('ge_th'),160),lieu:clip(val('ge_lieu'),120),predId:val('ge_pred'),predExt:clip(val('ge_predx'),100),statut:val('ge_st')||'Planifié',notes:clip(val('ge_note'),800)};
 if(!isDate(o.date))return errBox('Indiquez une date valide.');
 if(!isTime(o.heure)||!isTime(o.fin))return errBox('Heure invalide (format HH:MM).');
 if(o.heure&&o.fin&&o.fin<=o.heure)return errBox('L’heure de fin doit être après l’heure de début.');
 if(!ALLTYPES().includes(o.type))return errBox('Type invalide.');
 if(o.predId&&!MEMB().some(m=>m.id===o.predId))return errBox('Le prédicateur choisi n’appartient pas à cette église.');
 const dup=L('events').find(x=>x.id!==id&&x.date===o.date&&(x.heure||'')===(o.heure||'')&&x.type===o.type&&x.statut!=='Annulé');
 if(dup)return errBox('Doublon : un « '+o.type+' » existe déjà le '+frd(o.date)+(o.heure?' à '+o.heure:'')+'.');
 if(isCer(o.type)){o.cer={pers:clip(val('ge_cp'),600),resp:clip(val('ge_cr'),200),check:[...document.querySelectorAll('.ge_ck')].map(c=>({l:c.dataset.l,ok:c.checked}))}}else o.cer=null;
 let x=e;if(!x){x=stamp({},true);GC().events.push(x)}else stamp(x);Object.assign(x,o);
 LOG((e?'culte modifié : ':'culte planifié : ')+o.type+' du '+frd(o.date));if(SAVE())gcTab(sec==='cer'&&ST.tab==='cer'?'cer':ST.tab==='dash'?'cal':ST.tab,true)};
window.gcEvDup=function(id){const e=byId('events',id);if(!e)return;if(!secW('cal','add'))return deny('add');const d=new Date(e.date+'T12:00:00');d.setDate(d.getDate()+7);const nd=d.toISOString().slice(0,10);
 if(L('events').some(x=>x.date===nd&&(x.heure||'')===(e.heure||'')&&x.type===e.type&&x.statut!=='Annulé'))return alert('Un « '+e.type+' » existe déjà le '+frd(nd)+'.');
 const x=stamp({},true);Object.assign(x,{date:nd,heure:e.heure,fin:e.fin,type:e.type,titre:e.titre,lieu:e.lieu,statut:'Planifié',theme:'',notes:''});GC().events.push(x);
 progOf(e.id).forEach(p=>{const q=stamp({},true);Object.assign(q,{eventId:x.id,ordre:p.ordre,partie:p.partie,duree:p.duree,intervId:'',intervExt:'',note:''});GC().prog.push(q)});
 LOG('culte dupliqué vers le '+frd(nd));if(SAVE()){alert('✅ Culte dupliqué au '+frd(nd)+' (parties du programme copiées, intervenants à désigner).');gcTab(ST.tab,true)}};
window.gcEvDel=async function(id){const e=byId('events',id);if(!e)return;if(!secW(isCer(e.type)?'cer':'cal','delete'))return deny('delete');
 if(L('collectes').some(c=>c.eventId===id&&c.statut==='Réceptionnée en Finance'))return alert('⛔ Suppression impossible : des collectes de ce culte ont déjà été réceptionnées en Finance. Annulez plutôt le culte (statut « Annulé »).');
 if(!(await ASK('Supprimer « '+evLabel(e)+' » ? Son programme sera aussi masqué. (Restauration possible dans Paramètres → Corbeille du module)')))return;
 softDel('events',id,evLabel(e));progOf(id).forEach(p=>softDel('prog',p.id));if(SAVE())gcTab(ST.tab,true)};
window.gcGenSabbats=async function(){if(!secW('cal','add'))return deny('add');const m=ST.f.month||ST.month;const p=PAR();const [y,mo]=m.split('-').map(Number);let n=0;
 if(!(await ASK('Créer, pour chaque sabbat de '+m+', une « École du sabbat » ('+p.heureES+') et un « Culte divin » ('+p.heureCD+') avec les modèles standards ? Les doublons sont ignorés.')))return;
 for(let d=1;d<=new Date(y,mo,0).getDate();d++){const ds=m+'-'+String(d).padStart(2,'0');if(new Date(ds+'T12:00:00').getDay()!==6)continue;
  [['École du sabbat',p.heureES,'std_es'],['Culte divin',p.heureCD,'std_cd']].forEach(([t,h,mod])=>{if(L('events').some(x=>x.date===ds&&x.type===t&&x.statut!=='Annulé'))return;const x=stamp({},true);Object.assign(x,{date:ds,heure:h,type:t,titre:t,statut:'Planifié'});GC().events.push(x);applyModel(x.id,mod);n++})}
 LOG(n+' culte(s) générés pour '+m);if(SAVE()){alert(n?'✅ '+n+' culte(s) créé(s).':'Aucun nouveau culte : tous existaient déjà.');gcTab('cal',true)}};
window.gcPubSemaine=async function(){if(!secW('cal','edit'))return deny('edit');const [a,b]=weekRange(T0());const EV=L('events').filter(e=>e.date>=a&&e.date<=b&&e.statut!=='Annulé').sort((x,y)=>(x.date+(x.heure||'')).localeCompare(y.date+(y.heure||'')));
 if(!EV.length)return alert('Aucun culte ni réunion planifié cette semaine.');
 const ann=L('annonces').filter(x=>x.statut==='Approuvée'&&x.date>=a&&x.date<=b);
 const txt=EV.map(e=>{const pr=e.predId?memName(e.predId):e.predExt;return '• '+frd(e.date)+(e.heure?' à '+e.heure:'')+' — '+(e.titre||e.type)+(e.lieu?' ('+e.lieu+')':'')+(pr?' — '+pr:'')}).join('\n')+(ann.length?'\n\nAnnonces :\n'+ann.map(x=>'• ['+x.dept+'] '+x.titre).join('\n'):'');
 const cur=((db.progSem||{})[EG()]||{}).contenu;
 if(!(await ASK('Publier ce texte dans « Programme de la semaine »'+(cur?' (le programme actuel sera remplacé)':'')+' ?\n\n'+txt)))return;
 db.progSem=db.progSem&&typeof db.progSem==='object'?db.progSem:{};db.progSem[EG()]={contenu:txt,maj:T0(),par:(ME()||{}).nom||''};LOG('programme de la semaine publié depuis Gestion des cultes');if(SAVE())alert('✅ Programme de la semaine publié.')};

/* ================= 3. PROGRAMMES ================= */
const progOf=id=>L('prog').filter(p=>p.eventId===id).sort((a,b)=>(+a.ordre||0)-(+b.ordre||0));
function applyModel(evId,modId){const m=MODELES().find(x=>x.id===modId);if(!m)return 0;let o=progOf(evId).length;m.parties.forEach(([pt,du])=>{const q=stamp({},true);Object.assign(q,{eventId:evId,ordre:++o,partie:pt,duree:+du||0,intervId:'',intervExt:'',note:''});GC().prog.push(q)});return m.parties.length}
R.prog=function(){
 const id=ST.f.ev||'';const e=id?byId('events',id):null;
 const up=L('events').filter(x=>x.date>=T0()&&x.statut!=='Annulé').sort((a,b)=>(a.date+(a.heure||'')).localeCompare(b.date+(b.heure||'')));
 const head=`<div class=card><div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Culte / réunion',evSel('gcPe',id).replace('<select','<select onchange="gcProg(this.value)"'))}</div></div>`;
 if(!e)return head+`<div class=card><h3>Prochains cultes</h3>${up.length?up.slice(0,15).map(x=>{const P=progOf(x.id);return `<div class=gcEv><span class=gcD>${E(frd(x.date))}<br>${E(x.heure||'')}</span><div><b>${E(x.titre||x.type)}</b><br><small class=mut>${P.length} partie(s) · ${P.reduce((a,p)=>a+(+p.duree||0),0)} min</small></div>${btn('Ouvrir',`gcProg('${x.id}')`)}</div>`}).join(''):empty('Aucun culte à venir. Créez-en dans le Calendrier.')}</div>`;
 const P=progOf(id),w=secW('prog','edit'),tot=P.reduce((a,p)=>a+(+p.duree||0),0);let h=e.heure||'';
 const conflicts=conflictMap(e);
 const rows=P.map((p,i)=>{const deb=h;h=h?addMin(h,+p.duree||0):'';const who=p.intervId?memName(p.intervId):p.intervExt;const cf=p.intervId&&conflicts[p.intervId];
  return `<tr><td>${i+1}</td><td>${E(deb)}</td><td><b>${E(p.partie)}</b>${p.note?'<br><small class=mut>'+E(p.note)+'</small>':''}</td><td>${who?E(who):'<span class=gcWarn>à désigner</span>'}${cf?'<br><small class=gcWarn>⚠ aussi prévu(e) : '+E(cf)+'</small>':''}</td><td>${E(p.duree||0)} min</td><td class=gcAct>${w?btn('↑',`gcPMove('${p.id}',-1)`,'','Monter')+btn('↓',`gcPMove('${p.id}',1)`,'','Descendre')+btn('✎',`gcPForm('${p.id}')`,'','Modifier'):''}${secW('prog','delete')?btn('🗑',`gcPDel('${p.id}')`,'ko'):''}</td></tr>`});
 return head+`<div class=card><div class=gcHr><h3>📝 ${E(evLabel(e))}</h3>${tag(e.statut||'Planifié',stCls(e.statut||'Planifié'))}</div>
 <p class=mut>${E(e.type)}${e.lieu?' · '+E(e.lieu):''}${e.theme?' · Thème : '+E(e.theme):''}${(e.predId||e.predExt)?' · Prédicateur : '+E(e.predId?memName(e.predId):e.predExt):''}</p>
 <p><b>Durée totale : ${tot} min</b>${e.heure?` · de ${E(e.heure)} à ${E(addMin(e.heure,tot))}`:''}${e.fin&&e.heure&&addMin(e.heure,tot)>e.fin?` <span class=gcWarn>⚠ dépasse l’heure de fin prévue (${E(e.fin)})</span>`:''}</p>
 ${P.length?tbl(['#','Début','Partie','Intervenant','Durée',''],rows):empty('Programme vide : ajoutez des parties ou appliquez un modèle.')}
 <div class=row style="flex-wrap:wrap;gap:6px">${secW('prog','add')?btn('➕ Ajouter une partie',`gcPForm('','${e.id}')`,'pri')+`<select id=gcMod>${MODELES().map(m=>opt(m.id,m.nom)).join('')}</select>`+btn('Appliquer le modèle',`gcApplyMod('${e.id}')`):''}${btn('🖨️ Imprimer le programme',`gcPrintProg('${e.id}')`)}${secW('cal','edit')?btn('✎ Détails du culte',`gcEvForm('${e.id}')`):''}</div></div>
 ${annoncesBlock(e)}`};
window.gcProg=function(id){if(id&&!byId('events',id))return alert('Culte introuvable dans cette église.');ST.tab='prog';ST.f={ev:id||''};const b=G('gcBody');if(!b){go('gcultes');return}gcTab('prog',true)};
function conflictMap(e){const o={};const same=L('events').filter(x=>x.id!==e.id&&x.date===e.date&&x.statut!=='Annulé');same.forEach(x=>progOf(x.id).forEach(p=>{if(p.intervId)o[p.intervId]=(o[p.intervId]?o[p.intervId]+', ':'')+(x.titre||x.type)+(x.heure?' '+x.heure:'')}));return o}
function annoncesBlock(e){const A=L('annonces').filter(a=>(a.eventId===e.id||(!a.eventId&&a.date===e.date))&&['Approuvée','Présentée'].includes(a.statut));if(!A.length)return '';return `<div class=card><h3>📢 Annonces approuvées pour ce culte (${A.length})</h3>${A.map(a=>`<div class=gcEv><div><b>[${E(a.dept)}] ${E(a.titre)}</b> ${tag(a.statut,stCls(a.statut))}<br><small>${E(a.texte)}</small></div></div>`).join('')}</div>`}
window.gcPForm=function(pid,evId){const p=pid?byId('prog',pid):null;if(pid&&!p)return;if(!secW('prog',p?'edit':'add'))return deny(p?'edit':'add');const e=byId('events',p?p.eventId:evId);if(!e)return;
 G('gcBody').innerHTML=`<div class=card><h3>${p?'Modifier la partie':'Nouvelle partie'} — ${E(evLabel(e))}</h3><div class=gcFG>
 ${fl('Partie du culte *',inp('gp_pt',p?p.partie:'','text','list=gcPL maxlength=80')+`<datalist id=gcPL>${PARTIES.map(x=>opt(x)).join('')}</datalist>`)}
 ${fl('Durée (minutes) *',inp('gp_du',p?p.duree:5,'number','min=1 max=240 step=1'))}
 ${fl('Intervenant (membre)',memSel('gp_m',p&&p.intervId,'— Aucun / externe —'))}
 ${fl('ou intervenant externe / groupe',inp('gp_x',p&&p.intervExt,'text','maxlength=100'))}</div>
 ${fl('Remarque',inp('gp_n',p&&p.note,'text','maxlength=200'))}<p id=gcErr class=err></p>
 <div class=row>${btn('💾 Enregistrer',`gcPSave('${p?p.id:''}','${e.id}')`,'pri')}${btn('Annuler',`gcProg('${e.id}')`)}</div></div>`};
window.gcPSave=function(pid,evId){const p=pid?byId('prog',pid):null;if(!secW('prog',p?'edit':'add'))return deny(p?'edit':'add');if(!byId('events',evId))return;
 const o={partie:clip(val('gp_pt'),80),duree:num(val('gp_du'),1,240),intervId:val('gp_m'),intervExt:clip(val('gp_x'),100),note:clip(val('gp_n'),200)};
 if(o.partie.length<2)return errBox('Indiquez la partie du culte.');if(!Number.isInteger(o.duree))return errBox('Durée invalide : nombre entier entre 1 et 240 minutes.');
 if(o.intervId&&!MEMB().some(m=>m.id===o.intervId))return errBox('Intervenant hors de cette église.');if(o.intervId)o.intervExt='';
 let x=p;if(!x){x=stamp({},true);x.eventId=evId;x.ordre=progOf(evId).length+1;GC().prog.push(x)}else stamp(x);Object.assign(x,o);
 LOG('programme modifié ('+evLabel(byId('events',evId))+') : '+o.partie);if(SAVE())gcProg(evId)};
window.gcPMove=function(pid,d){const p=byId('prog',pid);if(!p||!secW('prog','edit'))return deny('edit');const P=progOf(p.eventId);const i=P.findIndex(x=>x.id===pid),j=i+d;if(j<0||j>=P.length)return;[P[i],P[j]]=[P[j],P[i]];P.forEach((x,k)=>x.ordre=k+1);if(SAVE())gcProg(p.eventId)};
window.gcPDel=async function(pid){const p=byId('prog',pid);if(!p)return;if(!secW('prog','delete'))return deny('delete');if(!(await ASK('Retirer « '+p.partie+' » du programme ?')))return;softDel('prog',pid,p.partie);progOf(p.eventId).forEach((x,k)=>x.ordre=k+1);if(SAVE())gcProg(p.eventId)};
window.gcApplyMod=async function(evId){if(!secW('prog','add'))return deny('add');const m=val('gcMod');const mo=MODELES().find(x=>x.id===m);if(!mo)return;if(progOf(evId).length&&!(await ASK('Le programme contient déjà des parties. Ajouter à la suite les '+mo.parties.length+' parties du modèle « '+mo.nom+' » ?')))return;applyModel(evId,m);LOG('modèle appliqué : '+mo.nom);if(SAVE())gcProg(evId)};

/* ================= 4. INTERVENANTS ET RESPONSABILITÉS ================= */
const RESPS=['Prédicateur','Ancien de service','Diacre / diaconesse de service','Directeur de chant','Lecteur','Moniteur d’École du sabbat','Musicien','Chorale / groupe','Sonorisation','Projection','Accueil','Histoire des enfants','Prière','Offrandes'];
R.interv=function(){
 const q=nz(ST.f.q||''),M=MEMB();
 const RS=L('resp');const rmap={};RS.forEach(r=>rmap[r.memberId]=r);
 const deptResp={};DEPTS().forEach(d=>{const m=M.find(x=>(d.respId&&x.id===d.respId)||(d.resp&&nz(x.nom)===nz(d.resp)));if(m)(deptResp[m.id]=deptResp[m.id]||[]).push(d.nom)});
 const up=L('events').filter(e=>e.date>=T0()&&e.statut!=='Annulé').map(e=>e.id);const cnt={};L('prog').filter(p=>p.intervId&&up.includes(p.eventId)).forEach(p=>cnt[p.intervId]=(cnt[p.intervId]||0)+1);L('events').filter(e=>e.predId&&up.includes(e.id)).forEach(e=>cnt[e.predId]=(cnt[e.predId]||0)+1);
 const L2=M.filter(m=>rmap[m.id]||deptResp[m.id]||(m.fonction&&m.fonction!=='Membre')||cnt[m.id]).filter(m=>!q||nz(m.nom).includes(q)||nz((rmap[m.id]||{}).roles||'').includes(q));
 const w=secW('interv','add');
 return `<div class=card><p class=mut>Le répertoire utilise la base des <b>membres de Gegiss</b> (aucune seconde base) : fonction d’église, responsabilités de département et responsabilités de culte attribuées ici.</p>
 <div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Rechercher',`<input id=gcQ value="${E(ST.f.q||'')}" placeholder="Nom ou responsabilité" onchange="ST_gc('q',this.value)">`)}${w?btn('➕ Attribuer une responsabilité','gcRForm()','pri'):''}</div></div>
 <div class=card>${L2.length?tbl(['Membre','Fonction','Responsabilités de culte','Départements dirigés','Prochaines interventions',''],L2.map(m=>{const r=rmap[m.id];return `<tr><td><b>${E(m.nom)}</b></td><td>${E(m.fonction||'Membre')}</td><td>${r?(r.roles||[]).map(x=>tag(x,'b')).join(' ')+(r.actif===false?' '+tag('inactif','r'):''):'—'}${r&&r.note?'<br><small class=mut>'+E(r.note)+'</small>':''}</td><td>${E((deptResp[m.id]||[]).join(', ')||'—')}</td><td>${cnt[m.id]||0}</td><td class=gcAct>${secW('interv',r?'edit':'add')?btn('✎',`gcRForm('${m.id}')`):''}${r&&secW('interv','delete')?btn('🗑',`gcRDel('${r.id}')`,'ko'):''}</td></tr>`})):empty('Aucun intervenant : attribuez des responsabilités aux membres.')}</div>`};
window.gcRForm=function(mid){if(!secW('interv',mid?'edit':'add'))return deny('add');const r=mid?L('resp').find(x=>x.memberId===mid):null;
 G('gcBody').innerHTML=`<div class=card><h3>Responsabilités de culte</h3>${fl('Membre *',memSel('gr_m',mid).replace('<select',mid?'<select disabled':'<select'))}
 <div class=gcCk>${RESPS.map(x=>`<label class=ck><input type=checkbox class=gr_r value="${E(x)}" ${r&&(r.roles||[]).includes(x)?'checked':''}> ${E(x)}</label>`).join('')}</div>
 ${fl('Disponibilités / remarque',inp('gr_n',r&&r.note,'text','maxlength=200'))}<label class=ck><input type=checkbox id=gr_a ${!r||r.actif!==false?'checked':''}> Actif</label><p id=gcErr class=err></p>
 <div class=row>${btn('💾 Enregistrer',`gcRSave('${mid||''}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcRSave=function(mid0){const mid=mid0||val('gr_m');const ex=L('resp').find(x=>x.memberId===mid);if(!secW('interv',ex?'edit':'add'))return deny('add');
 if(!mid||!MEMB().some(m=>m.id===mid))return errBox('Choisissez un membre de cette église.');
 const roles=[...document.querySelectorAll('.gr_r:checked')].map(c=>c.value).filter(v=>RESPS.includes(v));if(!roles.length)return errBox('Cochez au moins une responsabilité.');
 let x=ex;if(!x){x=stamp({},true);x.memberId=mid;GC().resp.push(x)}else stamp(x);Object.assign(x,{roles,note:clip(val('gr_n'),200),actif:chk('gr_a')});
 LOG('responsabilités de '+memName(mid)+' : '+roles.join(', '));if(SAVE())gcTab('interv',true)};
window.gcRDel=async function(id){const r=byId('resp',id);if(!r||!secW('interv','delete'))return deny('delete');if(!(await ASK('Retirer les responsabilités de culte de '+memName(r.memberId)+' ? (le membre n’est pas supprimé)')))return;softDel('resp',id,memName(r.memberId));if(SAVE())gcTab('interv',true)};

/* ================= 5. ÉCOLE DU SABBAT ================= */
R.ecole=function(){
 const C=CLASSES(),MON=L('esMon'),w=secW('ecole','edit');const lastP=L('pres').filter(p=>p.kind==='sabbat').sort((a,b)=>b.date.localeCompare(a.date))[0];
 const sab=sabbatOf(T0()),LE=L('lecons').sort((a,b)=>b.sabbat.localeCompare(a.sabbat));const cur=LE.find(l=>l.sabbat===sab);
 return `<div class=gcG2><div class=card><h3>📖 Leçon de la semaine — sabbat du ${E(frd(sab))}</h3>${cur?`<p><b>${E(cur.titre)}</b>${cur.trimestre?' <small class=mut>('+E(cur.trimestre)+')</small>':''}</p><p>📜 ${E(cur.ref||'—')}</p><p>🌍 Mission : ${E(cur.mission||'—')}</p>${secW('ecole','edit')?btn('✎ Modifier',`gcLForm('${cur.id}')`):''}`:empty('Aucune leçon saisie.')}${secW('ecole','add')&&!cur?btn('➕ Saisir la leçon','gcLForm()','pri'):''}</div>
 <div class=card><h3>Classes (${C.length})</h3><p class=mut><small>Les classes, membres inscrits et contributions viennent du module existant « École du sabbat » (aucune double saisie). Ici : moniteurs et suivi des présences par classe.</small></p>${safe(()=>can('ecole'),'e',false)?btn('📖 Ouvrir le module École du sabbat',"go('ecole')"):''}</div></div>
 <div class=card>${C.length?tbl(['Classe','Moniteur(s)','Inscrits','Présents (dernier sabbat)',''],C.map(c=>{const mo=MON.find(x=>x.classId===c.id);const pr=lastP&&lastP.classes?lastP.classes[c.id]:null;return `<tr><td><b>${E(c.nom)}</b></td><td>${mo&&mo.moniteurs&&mo.moniteurs.length?E(mo.moniteurs.map(memName).filter(Boolean).join(', ')):'<span class=gcWarn>à désigner</span>'}</td><td>${(c.memberIds||[]).length}</td><td>${pr==null?'—':E(pr)+((c.memberIds||[]).length?' ('+Math.round(100*pr/(c.memberIds||[]).length)+' %)':'')}</td><td>${w?btn('👤 Moniteurs',`gcMonForm('${c.id}')`):''}</td></tr>`})):empty('Aucune classe dans cette église. Créez les classes dans le module « École du sabbat ».')}</div>
 <div class=card><h3>Historique des leçons</h3>${LE.length?tbl(['Sabbat','Titre','Référence biblique','Mission',''],LE.slice(0,20).map(l=>`<tr><td>${E(frd(l.sabbat))}</td><td>${E(l.titre)}</td><td>${E(l.ref||'')}</td><td>${E(l.mission||'')}</td><td class=gcAct>${secW('ecole','edit')?btn('✎',`gcLForm('${l.id}')`):''}${secW('ecole','delete')?btn('🗑',`gcLDel('${l.id}')`,'ko'):''}</td></tr>`)):empty('—')}${secW('ecole','add')?btn('➕ Nouvelle leçon','gcLForm()'):''}</div>`};
window.gcLForm=function(id){const l=id?byId('lecons',id):null;if(!secW('ecole',l?'edit':'add'))return deny('add');
 G('gcBody').innerHTML=`<div class=card><h3>Leçon de l’École du sabbat</h3><div class=gcFG>${fl('Sabbat *',inp('gl_s',l?l.sabbat:sabbatOf(T0()),'date'))}${fl('Trimestre',inp('gl_t',l&&l.trimestre,'text','maxlength=60 placeholder="ex. 4e trimestre 2026"'))}${fl('Titre de la leçon *',inp('gl_ti',l&&l.titre,'text','maxlength=140'))}${fl('Référence biblique (texte à mémoriser)',inp('gl_r',l&&l.ref,'text','maxlength=160'))}</div>${fl('Rapport / récit missionnaire',`<textarea id=gl_m rows=2 maxlength=500>${E(l?l.mission:'')}</textarea>`)}<p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcLSave('${id||''}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcLSave=function(id){const l=id?byId('lecons',id):null;if(!secW('ecole',l?'edit':'add'))return deny('add');const s=val('gl_s');
 if(!isDate(s)||new Date(s+'T12:00:00').getDay()!==6)return errBox('Choisissez la date d’un sabbat (samedi).');const ti=clip(val('gl_ti'),140);if(ti.length<2)return errBox('Indiquez le titre de la leçon.');
 if(L('lecons').some(x=>x.id!==id&&x.sabbat===s))return errBox('Une leçon existe déjà pour ce sabbat.');
 let x=l;if(!x){x=stamp({},true);GC().lecons.push(x)}else stamp(x);Object.assign(x,{sabbat:s,titre:ti,trimestre:clip(val('gl_t'),60),ref:clip(val('gl_r'),160),mission:clip(val('gl_m'),500)});LOG('leçon ÉS du '+frd(s));if(SAVE())gcTab('ecole',true)};
window.gcLDel=async function(id){const l=byId('lecons',id);if(!l||!secW('ecole','delete'))return deny('delete');if(!(await ASK('Supprimer la leçon du '+frd(l.sabbat)+' ?')))return;softDel('lecons',id,l.titre);if(SAVE())gcTab('ecole',true)};
window.gcMonForm=function(cid){if(!secW('ecole','edit'))return deny('edit');const c=CLASSES().find(x=>x.id===cid);if(!c)return;const mo=L('esMon').find(x=>x.classId===cid);const cur=(mo&&mo.moniteurs)||[];
 G('gcBody').innerHTML=`<div class=card><h3>Moniteurs — ${E(c.nom)}</h3><div class=gcCk style="max-height:320px;overflow:auto">${MEMB().map(m=>`<label class=ck><input type=checkbox class=gm_m value="${E(m.id)}" ${cur.includes(m.id)?'checked':''}> ${E(m.nom)}</label>`).join('')}</div><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcMonSave('${cid}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcMonSave=function(cid){if(!secW('ecole','edit'))return deny('edit');const ids=[...document.querySelectorAll('.gm_m:checked')].map(c=>c.value).filter(id=>MEMB().some(m=>m.id===id));if(ids.length>4)return errBox('4 moniteurs au maximum par classe.');
 let mo=L('esMon').find(x=>x.classId===cid);if(!mo){mo=stamp({},true);mo.classId=cid;GC().esMon.push(mo)}else stamp(mo);mo.moniteurs=ids;LOG('moniteurs de classe ÉS mis à jour');if(SAVE())gcTab('ecole',true)};

/* ================= 6. PRÉSENCES (sans double comptage) =================
   ÉS = membres + visiteurs + enfants présents à l'École du sabbat
   CD = hommes + femmes + enfants + visiteurs présents au culte divin
   D  = personnes présentes aux DEUX (pointage nominatif : intersection automatique
        pour les membres ; + saisie manuelle pour visiteurs/enfants non pointés)
   Participants uniques de la journée = ÉS + CD − D   (D ≤ min(ÉS, CD))      */
const esTot=p=>int0(p.es&&p.es.m)+int0(p.es&&p.es.v)+int0(p.es&&p.es.e);
const cdTot=p=>int0(p.cd&&p.cd.h)+int0(p.cd&&p.cd.f)+int0(p.cd&&p.cd.e)+int0(p.cd&&p.cd.v);
const bothN=p=>{const a=new Set(p.nomES||[]),n=(p.nomCD||[]).filter(x=>a.has(x)).length;return n+int0(p.deuxAutres)};
const uniq=p=>p.kind==='sabbat'?Math.max(0,esTot(p)+cdTot(p)-Math.min(bothN(p),esTot(p),cdTot(p))):int0(p.total);
function statsWeeks(n,egl){const P=(egl?GC().pres.filter(x=>x&&!x.del&&nz(x.egl)===nz(egl)):L('pres')).filter(p=>p.kind==='sabbat').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,n);const k=P.length||1;
 return {n:P.length,es:P.reduce((a,p)=>a+esTot(p),0)/k,cd:P.reduce((a,p)=>a+cdTot(p),0)/k,u:P.reduce((a,p)=>a+uniq(p),0)/k,v:P.reduce((a,p)=>a+int0(p.cd&&p.cd.v)+int0(p.es&&p.es.v),0)/k}}
R.pres=function(){
 const P=L('pres').sort((a,b)=>b.date.localeCompare(a.date)),w=secW('pres','add');
 return `<div class=card><h3>🧮 Présences</h3><div class=gcInfo><b>Méthode de calcul (aucune personne comptée deux fois)</b><br>
 École du sabbat (ÉS) et culte divin (CD) sont comptés <b>séparément</b> (effectif par activité). Le total de la journée n’est pas ÉS + CD : on retire les personnes présentes aux deux (D).<br>
 <b>Participants uniques = ÉS + CD − D</b>. D est calculé automatiquement par pointage nominatif des membres (intersection des deux listes), complété si besoin par le nombre de visiteurs/enfants vus aux deux. D ne peut pas dépasser le plus petit des deux effectifs.</div>
 ${w?`<div class=row>${btn('➕ Saisir les présences d’un sabbat','gcPrForm()','pri')}${btn('➕ Autre réunion',"gcPrForm('','autre')")}</div>`:''}</div>
 <div class=card>${P.length?tbl(['Date','Activité','ÉS (m/v/e)','CD (h/f/e/v)','Aux deux','Uniques','Stats secrétariat',''],P.slice(0,60).map(p=>`<tr><td>${E(frd(p.date))}</td><td>${p.kind==='sabbat'?'Sabbat':E(p.libelle||'Réunion')}</td><td>${p.kind==='sabbat'?`<b>${esTot(p)}</b> <small class=mut>(${int0(p.es.m)}/${int0(p.es.v)}/${int0(p.es.e)})</small>`:'—'}</td><td>${p.kind==='sabbat'?`<b>${cdTot(p)}</b> <small class=mut>(${int0(p.cd.h)}/${int0(p.cd.f)}/${int0(p.cd.e)}/${int0(p.cd.v)})</small>`:'—'}</td><td>${p.kind==='sabbat'?Math.min(bothN(p),esTot(p),cdTot(p)):'—'}</td><td><b>${uniq(p)}</b></td><td>${p.cultesRef&&(db.cultes||[]).some(c=>c.id===p.cultesRef)?tag('synchronisé','g'):p.kind==='sabbat'?tag('non lié','n'):'—'}</td><td class=gcAct>${secW('pres','edit')?btn('✎',`gcPrForm('${p.id}')`):''}${secW('pres','delete')?btn('🗑',`gcPrDel('${p.id}')`,'ko'):''}</td></tr>`)):empty('Aucune présence saisie.')}</div>`};
window.gcPrForm=function(id,kind){const p=id?byId('pres',id):null;if(!secW('pres',p?'edit':'add'))return deny('add');const k=p?p.kind:(kind||'sabbat');const x=p||{date:sabbatOf(T0()),kind:k,es:{},cd:{},classes:{},nomES:[],nomCD:[]};
 const n=(id,v)=>inp(id,int0(v),'number','min=0 max=100000 step=1 oninput="gcPrCalc()"');
 const M=MEMB(),C=CLASSES();
 if(k!=='sabbat'){G('gcBody').innerHTML=`<div class=card><h3>Présences — autre réunion</h3><div class=gcFG>${fl('Date *',inp('pp_d',x.date,'date'))}${fl('Réunion',evSel('pp_ev',x.eventId,e=>!['École du sabbat','Culte divin'].includes(e.type),'— Libre —'))}${fl('Libellé',inp('pp_l',x.libelle,'text','maxlength=80'))}${fl('Total présents *',inp('pp_t',int0(x.total),'number','min=0 max=100000'))}</div><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcPrSave('${id||''}','autre')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`;return}
 const nomL=(cls,sel)=>`<div class=gcNom>${M.map(m=>`<label class=ck><input type=checkbox class=${cls} value="${E(m.id)}" ${sel.includes(m.id)?'checked':''} onchange="gcPrCalc()"> ${E(m.nom)}</label>`).join('')||'<small class=mut>Aucun membre.</small>'}</div>`;
 G('gcBody').innerHTML=`<div class=card><h3>Présences du sabbat</h3>${fl('Date du sabbat *',inp('pp_d',x.date,'date'))}
 <div class=gcG2><div class=gcBox><h4>📖 École du sabbat</h4><div class=gcFG>${fl('Membres',n('pp_esm',x.es.m))}${fl('Visiteurs',n('pp_esv',x.es.v))}${fl('Enfants',n('pp_ese',x.es.e))}</div>
  ${C.length?`<details><summary>Présents par classe (facultatif)</summary><div class=gcFG>${C.map(c=>fl(E(c.nom),inp('pp_c_'+c.id,(x.classes||{})[c.id]==null?'':x.classes[c.id],'number','min=0 max=1000 data-cls="'+E(c.id)+'"'))).join('')}</div></details>`:''}
  <details><summary>Pointage nominatif des membres (facultatif)</summary>${nomL('pp_nes',x.nomES||[])}</details></div>
 <div class=gcBox><h4>⛪ Culte divin</h4><div class=gcFG>${fl('Hommes',n('pp_cdh',x.cd.h))}${fl('Femmes',n('pp_cdf',x.cd.f))}${fl('Enfants',n('pp_cde',x.cd.e))}${fl('Visiteurs',n('pp_cdv',x.cd.v))}</div>
  <details><summary>Pointage nominatif des membres (facultatif)</summary>${nomL('pp_ncd',x.nomCD||[])}</details></div></div>
 ${fl('Visiteurs / enfants non pointés présents aux deux activités',n('pp_dx',x.deuxAutres))}
 <div class=gcInfo id=pp_res></div>
 <label class=ck><input type=checkbox id=pp_sync ${!p||p.cultesRef?'checked':''}> Transmettre l’effectif du culte divin aux « Statistiques secrétariat » (Cultes et présences), sans doublon</label>
 <p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcPrSave('${id||''}','sabbat')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`;gcPrCalc()};
function prRead(){const v=i=>int0(val(i));return {es:{m:v('pp_esm'),v:v('pp_esv'),e:v('pp_ese')},cd:{h:v('pp_cdh'),f:v('pp_cdf'),e:v('pp_cde'),v:v('pp_cdv')},deuxAutres:v('pp_dx'),nomES:[...document.querySelectorAll('.pp_nes:checked')].map(c=>c.value),nomCD:[...document.querySelectorAll('.pp_ncd:checked')].map(c=>c.value)}}
window.gcPrCalc=function(){const r=G('pp_res');if(!r)return;const o=prRead();o.kind='sabbat';const es=esTot(o),cd=cdTot(o),b=bothN(o),bb=Math.min(b,es,cd);
 r.innerHTML=`ÉS : <b>${es}</b> · Culte divin : <b>${cd}</b> · Présents aux deux : <b>${bb}</b>${b>bb?' <span class=gcWarn>(plafonné)</span>':''} → <b>Participants uniques : ${es+cd-bb}</b>${o.nomES.length>o.es.m?' <br><span class=gcWarn>⚠ Pointage ÉS ('+o.nomES.length+') supérieur au nombre de membres saisi ('+o.es.m+').</span>':''}${o.nomCD.length>o.cd.h+o.cd.f?' <br><span class=gcWarn>⚠ Pointage CD ('+o.nomCD.length+') supérieur aux adultes saisis ('+(o.cd.h+o.cd.f)+').</span>':''}`};
window.gcPrSave=async function(id,kind){const p=id?byId('pres',id):null;if(!secW('pres',p?'edit':'add'))return deny('add');const d=val('pp_d');if(!isDate(d))return errBox('Date invalide.');if(d>T0())return errBox('On ne saisit pas de présences pour une date future.');
 if(kind!=='sabbat'){const t=num(val('pp_t'),0,100000);if(!Number.isInteger(t))return errBox('Total invalide.');const ev=val('pp_ev');if(ev&&!byId('events',ev))return errBox('Réunion invalide.');
  if(L('pres').some(x=>x.id!==id&&x.kind!=='sabbat'&&x.date===d&&(x.eventId||'')===(ev||'')&&nz(x.libelle)===nz(val('pp_l'))))return errBox('Doublon : présences déjà saisies pour cette réunion.');
  let x=p;if(!x){x=stamp({},true);x.kind='autre';GC().pres.push(x)}else stamp(x);Object.assign(x,{date:d,eventId:ev,libelle:clip(val('pp_l'),80)||(ev?(byId('events',ev)||{}).titre:''),total:t});LOG('présences '+frd(d)+' ('+t+')');if(SAVE())gcTab('pres',true);return}
 if(new Date(d+'T12:00:00').getDay()!==6&&!(await ASK('La date choisie n’est pas un samedi. Continuer ?')))return;
 if(L('pres').some(x=>x.id!==id&&x.kind==='sabbat'&&x.date===d))return errBox('Doublon : les présences de ce sabbat sont déjà saisies. Modifiez la saisie existante.');
 const o=prRead();if(o.nomES.length>o.es.m)return errBox('Le pointage nominatif ÉS dépasse le nombre de membres saisis.');if(o.nomCD.length>o.cd.h+o.cd.f)return errBox('Le pointage nominatif CD dépasse le nombre d’adultes saisis.');
 if(esTot(o)+cdTot(o)===0)return errBox('Saisissez au moins un effectif.');
 const classes={};document.querySelectorAll('[data-cls]').forEach(i=>{if(i.value!=='')classes[i.dataset.cls]=int0(i.value)});
 let x=p;if(!x){x=stamp({},true);x.kind='sabbat';GC().pres.push(x)}else stamp(x);Object.assign(x,o,{date:d,classes});
 if(chk('pp_sync')){db.cultes=Array.isArray(db.cultes)?db.cultes:[];let c=x.cultesRef?db.cultes.find(y=>y.id===x.cultesRef):null;
  if(!c){const ex=db.cultes.find(y=>y.date===d&&sameE(y.egl)&&!y.gcRef);if(ex){if(await ASK('Les « Statistiques secrétariat » contiennent déjà un culte le '+frd(d)+'. Le mettre à jour avec ces chiffres (au lieu de créer un doublon) ?'))c=ex;}
   else{c={id:NID('cu'),egl:EG(),date:d,type:'Culte dominical'};db.cultes.push(c)}}
  if(c){Object.assign(c,{h:x.cd.h,f:x.cd.f,e:x.cd.e,v:x.cd.v,gcRef:x.id});x.cultesRef=c.id}}
 LOG('présences du sabbat '+frd(d)+' — ÉS '+esTot(x)+', CD '+cdTot(x)+', uniques '+uniq(x));if(SAVE())gcTab('pres',true)};
window.gcPrDel=async function(id){const p=byId('pres',id);if(!p||!secW('pres','delete'))return deny('delete');if(!(await ASK('Supprimer la saisie de présences du '+frd(p.date)+' ?'+(p.cultesRef?' (la ligne liée des Statistiques secrétariat est conservée)':''))))return;softDel('pres',id,frd(p.date));if(SAVE())gcTab('pres',true)};

/* ================= 7. MUSIQUE ET LOUANGES ================= */
const canMus=a=>secW('musique',a)||(canMod()&&ca(a)&&isMusicResp());
const MOMENTS=['Ouverture','Doxologie','Chant d’assemblée','Chant spécial','Offrandes','Avant le sermon','Après le sermon','Chant final','Sainte-Cène','Autre'];
R.musique=function(){const sub=ST.f.sub||'chants';
 const sb=`<div class=gcSub>${[['chants','🎶 Chants par culte'],['groupes','👥 Groupes et chorales'],['repet','🗓️ Répétitions']].map(([k,l])=>`<button type=button class="${sub===k?'on':''}" onclick="ST_gc('sub','${k}')">${l}</button>`).join('')}</div>`;
 if(sub==='groupes'){const Gs=L('groupes');return `<div class=card>${sb}${canMus('add')?btn('➕ Nouveau groupe','gcGForm()','pri'):''}</div><div class=card>${Gs.length?tbl(['Groupe','Responsable','Membres',''],Gs.map(g=>`<tr><td><b>${E(g.nom)}</b></td><td>${E(memName(g.respId)||'—')}</td><td>${(g.membres||[]).length}<br><small class=mut>${E((g.membres||[]).map(memName).filter(Boolean).slice(0,8).join(', '))}</small></td><td class=gcAct>${canMus('edit')?btn('✎',`gcGForm('${g.id}')`):''}${canMus('delete')?btn('🗑',`gcGDel('${g.id}')`,'ko'):''}</td></tr>`)):empty('Aucun groupe.')}</div>`}
 if(sub==='repet'){const Rp=L('repet').sort((a,b)=>(b.date+(b.heure||'')).localeCompare(a.date+(a.heure||'')));return `<div class=card>${sb}${canMus('add')?btn('➕ Planifier une répétition','gcRpForm()','pri'):''}</div><div class=card>${Rp.length?tbl(['Date','Heure','Groupe','Lieu','Pour le culte','Statut',''],Rp.map(r=>`<tr><td>${E(frd(r.date))}</td><td>${E(r.heure||'')}</td><td>${E((byId('groupes',r.groupeId)||{}).nom||'—')}</td><td>${E(r.lieu||'')}</td><td>${E(r.eventId?evLabel(byId('events',r.eventId)):'—')}</td><td>${tag(r.statut||'Planifiée',r.statut==='Annulée'?'r':r.statut==='Réalisée'?'g':'b')}</td><td class=gcAct>${canMus('edit')?btn('✎',`gcRpForm('${r.id}')`):''}${canMus('delete')?btn('🗑',`gcRpDel('${r.id}')`,'ko'):''}</td></tr>`)):empty('Aucune répétition.')}</div>`}
 const ev=ST.f.ev||'';const Ch=L('musique').filter(c=>!ev||c.eventId===ev).sort((a,b)=>{const ea=byId('events',a.eventId)||{},eb=byId('events',b.eventId)||{};return String(eb.date||'').localeCompare(String(ea.date||''))||(+a.ordre||0)-(+b.ordre||0)});
 return `<div class=card>${sb}<div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Culte',evSel('gcMe',ev,null,'Tous les cultes').replace('<select','<select onchange="ST_gc(\'ev\',this.value)"'))}${canMus('add')?btn('➕ Ajouter un chant',`gcChForm('','${E(ev)}')`,'pri'):''}</div></div>
 <div class=card>${Ch.length?tbl(['Culte','Moment','Chant','Recueil / n°','Groupe / soliste',''],Ch.slice(0,150).map(c=>`<tr><td><small>${E(evLabel(byId('events',c.eventId)))}</small></td><td>${E(c.moment||'')}</td><td><b>${E(c.titre||'')}</b></td><td>${E(c.recueil||'')}${c.numero?' n° '+E(c.numero):''}</td><td>${E(c.groupeId?(byId('groupes',c.groupeId)||{}).nom||'':c.soliste||'')}</td><td class=gcAct>${canMus('edit')?btn('✎',`gcChForm('${c.id}')`):''}${canMus('delete')?btn('🗑',`gcChDel('${c.id}')`,'ko'):''}</td></tr>`)):empty('Aucun chant enregistré.')}</div>`};
window.gcChForm=function(id,ev){const c=id?byId('musique',id):null;if(!canMus(c?'edit':'add'))return deny('add');const x=c||{eventId:ev||''};
 G('gcBody').innerHTML=`<div class=card><h3>${c?'Modifier le chant':'Ajouter un chant'}</h3><div class=gcFG>${fl('Culte *',evSel('gc_ev',x.eventId))}${fl('Moment',selL('gc_mo',MOMENTS,x.moment))}${fl('Titre *',inp('gc_t',x.titre,'text','maxlength=120'))}${fl('Recueil',selL('gc_r',RECUEILS,x.recueil||RECUEILS[0]))}${fl('Numéro',inp('gc_n',x.numero,'text','maxlength=8 inputmode=numeric'))}${fl('Groupe',selL('gc_g',L('groupes').map(g=>[g.id,g.nom]),x.groupeId,'— Assemblée / soliste —'))}${fl('Soliste / musicien',inp('gc_s',x.soliste,'text','maxlength=80'))}</div><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcChSave('${id||''}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcChSave=function(id){const c=id?byId('musique',id):null;if(!canMus(c?'edit':'add'))return deny('add');const o={eventId:val('gc_ev'),moment:val('gc_mo'),titre:clip(val('gc_t'),120),recueil:val('gc_r'),numero:clip(val('gc_n'),8),groupeId:val('gc_g'),soliste:clip(val('gc_s'),80)};
 if(!byId('events',o.eventId))return errBox('Choisissez le culte.');if(o.titre.length<2)return errBox('Indiquez le titre du chant.');if(o.numero&&!/^\d{1,4}[a-zA-Z]?$/.test(o.numero))return errBox('Numéro de recueil invalide.');if(!RECUEILS.includes(o.recueil))o.recueil='Autre';if(o.groupeId&&!byId('groupes',o.groupeId))o.groupeId='';
 if(L('musique').some(x=>x.id!==id&&x.eventId===o.eventId&&((o.numero&&x.numero===o.numero&&x.recueil===o.recueil)||nz(x.titre)===nz(o.titre))))return errBox('Doublon : ce chant est déjà prévu pour ce culte.');
 let x=c;if(!x){x=stamp({},true);x.ordre=L('musique').filter(y=>y.eventId===o.eventId).length+1;GC().musique.push(x)}else stamp(x);Object.assign(x,o);LOG('chant « '+o.titre+' »');ST.f.ev=o.eventId;if(SAVE())gcTab('musique',true)};
window.gcChDel=async function(id){const c=byId('musique',id);if(!c||!canMus('delete'))return deny('delete');if(!(await ASK('Retirer « '+c.titre+' » ?')))return;softDel('musique',id,c.titre);if(SAVE())gcTab('musique',true)};
window.gcGForm=function(id){const g=id?byId('groupes',id):null;if(!canMus(g?'edit':'add'))return deny('add');const cur=(g&&g.membres)||[];
 G('gcBody').innerHTML=`<div class=card><h3>${g?'Modifier':'Nouveau'} groupe</h3><div class=gcFG>${fl('Nom *',inp('gg_n',g&&g.nom,'text','maxlength=80'))}${fl('Responsable',memSel('gg_r',g&&g.respId,'— Aucun —'))}</div><b>Membres</b><div class=gcNom>${MEMB().map(m=>`<label class=ck><input type=checkbox class=gg_m value="${E(m.id)}" ${cur.includes(m.id)?'checked':''}> ${E(m.nom)}</label>`).join('')}</div><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcGSave('${id||''}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcGSave=function(id){const g=id?byId('groupes',id):null;if(!canMus(g?'edit':'add'))return deny('add');const nom=clip(val('gg_n'),80);if(nom.length<2)return errBox('Nom du groupe requis.');if(L('groupes').some(x=>x.id!==id&&nz(x.nom)===nz(nom)))return errBox('Un groupe porte déjà ce nom.');
 let x=g;if(!x){x=stamp({},true);GC().groupes.push(x)}else stamp(x);Object.assign(x,{nom,respId:val('gg_r'),membres:[...document.querySelectorAll('.gg_m:checked')].map(c=>c.value).filter(i=>MEMB().some(m=>m.id===i))});LOG('groupe musical '+nom);if(SAVE())gcTab('musique',true)};
window.gcGDel=async function(id){const g=byId('groupes',id);if(!g||!canMus('delete'))return deny('delete');if(!(await ASK('Supprimer le groupe « '+g.nom+' » ?')))return;softDel('groupes',id,g.nom);if(SAVE())gcTab('musique',true)};
window.gcRpForm=function(id){const r=id?byId('repet',id):null;if(!canMus(r?'edit':'add'))return deny('add');const x=r||{date:T0(),statut:'Planifiée'};
 G('gcBody').innerHTML=`<div class=card><h3>Répétition</h3><div class=gcFG>${fl('Groupe *',selL('gq_g',L('groupes').map(g=>[g.id,g.nom]),x.groupeId,'— Choisir —'))}${fl('Date *',inp('gq_d',x.date,'date'))}${fl('Heure',inp('gq_h',x.heure,'time'))}${fl('Lieu',inp('gq_l',x.lieu,'text','maxlength=80'))}${fl('Pour le culte',evSel('gq_e',x.eventId,null,'— Aucun —'))}${fl('Statut',selL('gq_s',['Planifiée','Réalisée','Annulée'],x.statut))}</div><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcRpSave('${id||''}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcRpSave=function(id){const r=id?byId('repet',id):null;if(!canMus(r?'edit':'add'))return deny('add');const o={groupeId:val('gq_g'),date:val('gq_d'),heure:val('gq_h'),lieu:clip(val('gq_l'),80),eventId:val('gq_e'),statut:val('gq_s')};
 if(!byId('groupes',o.groupeId))return errBox('Choisissez le groupe.');if(!isDate(o.date)||!isTime(o.heure))return errBox('Date ou heure invalide.');if(o.eventId&&!byId('events',o.eventId))o.eventId='';
 if(L('repet').some(x=>x.id!==id&&x.groupeId===o.groupeId&&x.date===o.date&&(x.heure||'')===(o.heure||'')))return errBox('Doublon : répétition déjà planifiée.');
 let x=r;if(!x){x=stamp({},true);GC().repet.push(x)}else stamp(x);Object.assign(x,o);LOG('répétition '+frd(o.date));if(SAVE())gcTab('musique',true)};
window.gcRpDel=async function(id){const r=byId('repet',id);if(!r||!canMus('delete'))return deny('delete');if(!(await ASK('Supprimer cette répétition ?')))return;softDel('repet',id,frd(r.date));if(SAVE())gcTab('musique',true)};

/* ================= 8. ANNONCES DES DÉPARTEMENTS =================
   Brouillon → Soumise → Approuvée | Refusée (motif) → Présentée
   Auteur : responsable du département (ou secrétaire/pasteur/1er ancien/admin)
   Validation : rôles « approbateurs » des Paramètres + comptes avec droit de validation */
function annCanEdit(a){const m=ME();if(!m||!ca('edit'))return false;if(!['Brouillon','Refusée'].includes(a.statut))return isAdm()&&a.statut==='Soumise';return isAdm()||a.par===m.id||(isMyDept(a.dept)&&['pasteur','secretaire','ancien1'].includes(role()))}
const canPresent=()=>canMod()&&ca('edit')&&(isAdm()||['pasteur','secretaire','ancien1'].includes(role()));
R.annonces=function(){const fs=ST.f.st||'';const mine=myDepts();const showAll=isAdm()||canApprove()||canPresent();
 const A=L('annonces').filter(a=>(showAll||isMyDept(a.dept)||a.par===(ME()||{}).id)&&(!fs||a.statut===fs)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.ts||0)-(a.ts||0));
 const cnt=s=>L('annonces').filter(a=>(showAll||isMyDept(a.dept))&&a.statut===s).length;
 const p=PAR();
 return `<div class=card><p class=mut>Circuit configuré : <b>Brouillon → Soumise → Approuvée / Refusée → Présentée</b>. Validation par : ${E((p.approbateurs||[]).map(r=>safe(()=>roleLabel(r),'rl',r)).join(', ')||'administrateur')} (et comptes ayant le droit de validation). Délai conseillé : ${E(p.delaiAnn)} jour(s) avant le culte.</p>
 <div class=gcSub>${['','Brouillon','Soumise','Approuvée','Refusée','Présentée'].map(s=>`<button type=button class="${fs===s?'on':''}" onclick="ST_gc('st','${s}')">${s||'Toutes'}${s?' ('+cnt(s)+')':''}</button>`).join('')}</div>
 ${ca('add')&&mine.length?btn('➕ Nouvelle annonce','gcAForm()','pri'):'<p class=mut><small>Seuls les responsables de département (et le secrétariat / pasteur) peuvent rédiger une annonce.</small></p>'}</div>
 <div class=card>${A.length?A.map(a=>`<div class=gcAn><div class=gcHr><b>[${E(a.dept)}] ${E(a.titre)}</b>${tag(a.statut,stCls(a.statut))}${a.tardive?tag('tardive','w'):''}</div><p>${E(a.texte)}</p><small class=mut>Pour le ${E(frd(a.date))}${a.eventId&&byId('events',a.eventId)?' — '+E(evLabel(byId('events',a.eventId))):''} · par ${E(a.parNom||'')}${a.motif?' · Motif du refus : '+E(a.motif):''}</small>
  <div class=row style="gap:6px;flex-wrap:wrap;margin-top:6px">${annCanEdit(a)?btn('✎ Modifier',`gcAForm('${a.id}')`):''}${a.statut==='Brouillon'&&(a.par===(ME()||{}).id||isAdm()||isMyDept(a.dept))&&ca('edit')?btn('📨 Soumettre',`gcASt('${a.id}','Soumise')`,'pri'):''}${a.statut==='Soumise'&&canApprove()?btn('✅ Approuver',`gcASt('${a.id}','Approuvée')`,'ok')+btn('❌ Refuser',`gcASt('${a.id}','Refusée')`,'ko'):''}${a.statut==='Approuvée'&&canPresent()?btn('📣 Marquer présentée',`gcASt('${a.id}','Présentée')`):''}${(a.statut==='Brouillon'&&a.par===(ME()||{}).id&&ca('delete'))||(isAdm()&&ca('delete'))?btn('🗑',`gcADel('${a.id}')`,'ko'):''}${btn('🕘 Historique',`gcAHist('${a.id}')`)}</div><div id="ah_${a.id}"></div></div>`).join(''):empty('Aucune annonce.')}</div>`};
window.gcAForm=function(id){const a=id?byId('annonces',id):null;if(a?!annCanEdit(a):!(ca('add')&&myDepts().length))return deny(a?'edit':'add');const x=a||{date:sabbatOf(T0())};
 G('gcBody').innerHTML=`<div class=card><h3>${a?'Modifier':'Nouvelle'} annonce</h3><div class=gcFG>${fl('Département *',deptSel('ga_d',x.dept,myDepts()))}${fl('Date de présentation *',inp('ga_dt',x.date,'date'))}${fl('Culte (facultatif)',evSel('ga_e',x.eventId,e=>e.date>=T0(),'— Selon la date —'))}${fl('Titre *',inp('ga_t',x.titre,'text','maxlength=100'))}</div>${fl('Texte de l’annonce * (600 caractères max.)',`<textarea id=ga_x rows=4 maxlength=600>${E(x.texte||'')}</textarea>`)}<p class=mut><small>N’indiquez pas de données personnelles sensibles (santé, situation familiale…) dans une annonce lue publiquement.</small></p><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer le brouillon',`gcASave('${id||''}',0)`)}${btn('📨 Enregistrer et soumettre',`gcASave('${id||''}',1)`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcASave=function(id,sub){const a=id?byId('annonces',id):null;if(a?!annCanEdit(a):!ca('add'))return deny('add');const o={dept:val('ga_d'),date:val('ga_dt'),eventId:val('ga_e'),titre:clip(val('ga_t'),100),texte:clip(val('ga_x'),600)};
 if(!isMyDept(o.dept))return errBox('Vous ne pouvez publier que pour vos départements.');if(!isDate(o.date))return errBox('Date invalide.');if(o.date<T0())return errBox('La date de présentation est passée.');if(o.titre.length<3||o.texte.length<5)return errBox('Titre et texte requis.');
 if(o.eventId){const e=byId('events',o.eventId);if(!e)o.eventId='';else o.date=e.date}
 if(L('annonces').some(x=>x.id!==id&&nz(x.dept)===nz(o.dept)&&x.date===o.date&&nz(x.titre)===nz(o.titre)))return errBox('Doublon : même annonce déjà enregistrée pour cette date.');
 let x=a;if(!x){x=stamp({},true);x.hist=[];GC().annonces.push(x)}else stamp(x);Object.assign(x,o);x.statut='Brouillon';x.motif='';(x.hist=x.hist||[]).push({s:a?'Modifiée':'Créée',par:(ME()||{}).nom,d:nowS()});
 LOG('annonce '+(a?'modifiée':'créée')+' : ['+o.dept+'] '+o.titre);if(sub){gcASt(x.id,'Soumise',1);return}if(SAVE())gcTab('annonces',true)};
window.gcASt=async function(id,s,quiet){const a=byId('annonces',id);if(!a)return;const m=ME();let motif='';
 const okT={'Soumise':['Brouillon'],'Approuvée':['Soumise'],'Refusée':['Soumise'],'Présentée':['Approuvée']};if(!(okT[s]||[]).includes(a.statut))return alert('Transition impossible depuis le statut « '+a.statut+' ».');
 if(s==='Soumise'&&!(ca('edit')||ca('add'))&&!(a.par===m.id||isMyDept(a.dept)))return deny('edit');
 if(s==='Soumise'&&!(a.par===m.id||isMyDept(a.dept)||isAdm()))return deny('edit');
 if((s==='Approuvée'||s==='Refusée')&&!canApprove())return deny('edit');
 if((s==='Approuvée'||s==='Refusée')&&a.par===m.id&&!isAdm()&&approvers().filter(u=>u.id!==m.id).length)return alert('Principe des quatre yeux : vous ne pouvez pas valider votre propre annonce. Un autre approbateur doit la traiter.');
 if(s==='Présentée'&&!canPresent())return deny('edit');
 if(s==='Refusée'){motif=clip((prompt('Motif du refus (obligatoire) :','')||'').trim(),200);if(motif.length<3)return alert('Le motif du refus est obligatoire.')}
 if(s==='Approuvée'&&!quiet&&!(await ASK('Approuver l’annonce « '+a.titre+' » ?')))return;
 if(s==='Soumise'){const dl=(new Date(a.date+'T12:00:00')-new Date(T0()+'T12:00:00'))/864e5;a.tardive=dl<(+PAR().delaiAnn||0)}
 a.statut=s;if(s==='Refusée')a.motif=motif;(a.hist=a.hist||[]).push({s,par:m.nom,d:nowS(),note:motif});if(s==='Approuvée'||s==='Refusée'){a.valPar=m.nom;a.valLe=nowS()}if(s==='Présentée'){a.presPar=m.nom;a.presLe=nowS()}
 LOG('annonce « '+a.titre+' » : '+s+(motif?' ('+motif+')':''));
 if(s==='Soumise')notify(approvers(),'📢 Annonce à valider ['+a.dept+'] « '+a.titre+' » pour le '+frd(a.date)+' — Gestion des cultes → Annonces.');
 if(s==='Approuvée'||s==='Refusée'){const au=(db.users||[]).find(u=>u.id===a.par);if(au)notify([au],'📢 Votre annonce « '+a.titre+' » a été '+(s==='Approuvée'?'approuvée':'refusée'+(motif?' : '+motif:''))+'.')}
 if(SAVE())gcTab('annonces',true)};
window.gcAHist=function(id){const a=byId('annonces',id),b=G('ah_'+id);if(!a||!b)return;b.innerHTML=b.innerHTML?'':`<div class=gcInfo>${(a.hist||[]).map(h=>`<div><small class=mut>${E(h.d)} · ${E(h.par)}</small> — <b>${E(h.s)}</b>${h.note?' — '+E(h.note):''}</div>`).join('')||'—'}</div>`};
window.gcADel=async function(id){const a=byId('annonces',id);if(!a)return;if(!((a.statut==='Brouillon'&&a.par===(ME()||{}).id&&ca('delete'))||(isAdm()&&ca('delete'))))return deny('delete');if(!(await ASK('Supprimer l’annonce « '+a.titre+' » ?')))return;softDel('annonces',id,a.titre);if(SAVE())gcTab('annonces',true)};

/* ================= 9. DÎMES ET OFFRANDES (relié au module Finance) =================
   Comptée (saisie du comptage)  →  Remise au trésorier  →  Réceptionnée en Finance
   Seule la réception par le trésorier (ou l'administrateur) crée l'écriture officielle
   dans db.entrees (même structure que Finance → Entrées) ; c'est elle qui fait varier
   le solde de la Caisse. Avant cela, aucun solde n'est modifié. Tout est journalisé. */
const colTot=(L0,dev)=>L0.filter(c=>c.dev===dev).reduce((a,c)=>a+(+c.montant||0),0);
R.dimes=function(){if(!FINV())return empty('Accès réservé (trésorier, pasteur, secrétaire, administrateur).');
 const ev=ST.f.ev||'',fs=ST.f.st||'';const C=L('collectes').filter(c=>(!ev||c.eventId===ev)&&(!fs||c.statut===fs)).sort((a,b)=>String(b.date).localeCompare(String(a.date))||(b.ts||0)-(a.ts||0));const D=DEVS();
 const sumBy=s=>D.map(d=>f2(colTot(L('collectes').filter(c=>c.statut===s),d))+' '+d).join(' · ');
 return `<div class=card><p class=mut>Circuit : <b>Comptée → Remise au trésorier → Réceptionnée en Finance</b>. Le solde de la caisse ne change qu’à la réception par le trésorier, qui crée l’écriture officielle dans <b>Finance → Entrées</b> (journalisée). Les offrandes propres à l’École du sabbat restent saisies dans le module École du sabbat.</p>
 <div class=gcKs>${kpi('Comptées (non remises)',sumBy('Comptée'))}${kpi('Remises au trésorier',sumBy('Remise au trésorier'),'','w')}${kpi('Réceptionnées en Finance',sumBy('Réceptionnée en Finance'),'','g')}</div>
 <div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Culte',evSel('gcDe',ev,null,'Tous').replace('<select','<select onchange="ST_gc(\'ev\',this.value)"'))}${fl('Statut',selL('gcDs',['Comptée','Remise au trésorier','Réceptionnée en Finance','Rejetée'],fs,'Tous').replace('<select','<select onchange="ST_gc(\'st\',this.value)"'))}${secW('dimes','add')?btn('➕ Saisir une collecte','gcCForm()','pri'):''}</div></div>
 <div class=card>${C.length?tbl(['Date','Culte','Nature','Montant','Donateur','Compté par / réf.','Statut',''],C.slice(0,200).map(c=>{const en=c.entreeId?(db.entrees||[]).find(x=>x.id===c.entreeId):null;return `<tr><td>${E(frd(c.date))}</td><td><small>${E(c.eventId?evLabel(byId('events',c.eventId)):'—')}</small></td><td>${E(c.nature)}</td><td><b>${f2(c.montant)} ${E(c.dev)}</b></td><td>${E(c.memberId?memName(c.memberId):'Collecte anonyme')}</td><td>${E(c.responsable||'')}<br><small class=mut>${E(c.ref||'')}</small></td><td>${tag(c.statut,stCls(c.statut))}${c.statut==='Réceptionnée en Finance'&&!en?'<br><small class=gcWarn>⚠ écriture introuvable en Finance</small>':''}${c.motif?'<br><small class=mut>'+E(c.motif)+'</small>':''}</td><td class=gcAct>${c.statut==='Comptée'&&secW('dimes','edit')?btn('✎',`gcCForm('${c.id}')`)+btn('📤 Remettre',`gcCSt('${c.id}','Remise au trésorier')`,'pri'):''}${c.statut==='Remise au trésorier'&&RCV()&&safe(()=>canAct('finance','add'),'f',false)?btn('📥 Réceptionner',`gcCRecv('${c.id}')`,'ok')+btn('↩ Rejeter',`gcCSt('${c.id}','Rejetée')`,'ko'):''}${c.statut==='Comptée'&&secW('dimes','delete')?btn('🗑',`gcCDel('${c.id}')`,'ko'):''}</td></tr>`})):empty('Aucune collecte.')}</div>`};
window.gcCForm=function(id){const c=id?byId('collectes',id):null;if(!secW('dimes',c?'edit':'add'))return deny('add');if(c&&c.statut!=='Comptée')return alert('Seule une collecte au statut « Comptée » peut être modifiée.');const x=c||{date:T0(),dev:DEVS()[0],nature:'Offrande ordinaire',responsable:(ME()||{}).nom||''};
 G('gcBody').innerHTML=`<div class=card><h3>${c?'Modifier':'Saisir'} une collecte</h3><div class=gcFG>${fl('Culte *',evSel('gk_e',x.eventId,e=>e.date<=T0()))}${fl('Nature *',selL('gk_n',NATURES.map(n=>n[0]),x.nature))}${fl('Montant *',inp('gk_m',x.montant,'number','min=0.01 max=1000000000 step=0.01 inputmode=decimal'))}${fl('Devise *',selL('gk_d',DEVS(),x.dev))}${fl('Donateur (dîme nominative, facultatif)',memSel('gk_p',x.memberId,'— Collecte anonyme —'))}${fl('Compté par (responsable) *',inp('gk_r',x.responsable,'text','maxlength=80'))}${fl('Référence (enveloppe, bordereau…)',inp('gk_f',x.ref,'text','maxlength=40'))}</div><p class=mut><small>Une dîme nominative apparaîtra au nom du membre dans Finance (reçus) après réception par le trésorier.</small></p><p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer (Comptée)',`gcCSave('${id||''}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcCSave=function(id){const c=id?byId('collectes',id):null;if(!secW('dimes',c?'edit':'add'))return deny('add');if(c&&c.statut!=='Comptée')return;
 const o={eventId:val('gk_e'),nature:val('gk_n'),montant:num(val('gk_m'),0.01,1e9),dev:val('gk_d'),memberId:val('gk_p'),responsable:clip(val('gk_r'),80),ref:clip(val('gk_f'),40)};const e=byId('events',o.eventId);
 if(!e)return errBox('Choisissez le culte.');if(e.date>T0())return errBox('Impossible de saisir une collecte pour un culte futur.');if(!NATURES.some(n=>n[0]===o.nature))return errBox('Nature invalide.');if(!isFinite(o.montant))return errBox('Montant invalide (supérieur à 0).');o.montant=Math.round(o.montant*100)/100;
 if(!DEVS().includes(o.dev))return errBox('Devise invalide.');if(o.memberId&&!MEMB().some(m=>m.id===o.memberId))return errBox('Donateur hors de cette église.');if(o.responsable.length<2)return errBox('Indiquez qui a compté.');
 if(o.ref&&L('collectes').some(x=>x.id!==id&&x.statut!=='Rejetée'&&nz(x.ref)===nz(o.ref)))return errBox('Doublon : cette référence est déjà utilisée.');
 if(L('collectes').some(x=>x.id!==id&&x.statut!=='Rejetée'&&x.eventId===o.eventId&&x.nature===o.nature&&x.dev===o.dev&&(x.memberId||'')===(o.memberId||'')&&+x.montant===o.montant&&(x.ref||'')===(o.ref||'')))return errBox('Doublon probable : même montant, même nature et même culte déjà saisis.');
 o.date=e.date;let x=c;if(!x){x=stamp({},true);x.statut='Comptée';x.hist=[];GC().collectes.push(x)}else stamp(x);Object.assign(x,o);(x.hist=x.hist||[]).push({s:c?'Modifiée':'Comptée',par:(ME()||{}).nom,d:nowS()});
 LOG('collecte '+(c?'modifiée':'saisie')+' : '+o.nature+' '+f2(o.montant)+' '+o.dev+' ('+evLabel(e)+')');if(SAVE())gcTab('dimes',true)};
window.gcCSt=async function(id,s){const c=byId('collectes',id);if(!c)return;let motif='';
 if(s==='Remise au trésorier'){if(c.statut!=='Comptée'||!secW('dimes','edit'))return deny('edit');if(!(await ASK('Confirmer la remise de '+f2(c.montant)+' '+c.dev+' ('+c.nature+') au trésorier ?')))return;c.remisPar=(ME()||{}).nom;c.remisLe=nowS();notify(USERS().filter(u=>u.role==='tresorier'),'💵 Collecte remise : '+c.nature+' '+f2(c.montant)+' '+c.dev+' du '+frd(c.date)+' — à réceptionner (Finance ou Gestion des cultes → Dîmes et offrandes).')}
 else if(s==='Rejetée'){if(c.statut!=='Remise au trésorier'||!RCV())return deny('edit');motif=clip((prompt('Motif du rejet (écart de comptage, erreur de saisie…) :','')||'').trim(),200);if(motif.length<3)return alert('Le motif est obligatoire.');c.motif=motif}
 else return;c.statut=s;(c.hist=c.hist||[]).push({s,par:(ME()||{}).nom,d:nowS(),note:motif});LOG('collecte '+c.nature+' '+f2(c.montant)+' '+c.dev+' : '+s+(motif?' ('+motif+')':''));if(SAVE())refreshAfterFin()};
window.gcCRecv=async function(id){const c=byId('collectes',id);if(!c)return;if(!RCV()||!safe(()=>canAct('finance','add'),'f',false))return alert('⛔ Seul le trésorier (ou l’administrateur) disposant du droit « Ajouter » en Finance peut réceptionner une collecte.');
 if(c.statut!=='Remise au trésorier')return alert('Cette collecte n’est pas en attente de réception.');
 db.entrees=Array.isArray(db.entrees)?db.entrees:[];if(c.entreeId&&db.entrees.some(x=>x.id===c.entreeId)||db.entrees.some(x=>x.gcCol===c.id))return alert('Cette collecte a déjà été enregistrée en Finance.');
 const src=(prompt('Compte de destination : Caisse ou Banque ?','Caisse')||'').trim();if(!/^(caisse|banque)$/i.test(src))return alert('Réception annulée : indiquez « Caisse » ou « Banque ».');
 const typ=(NATURES.find(n=>n[0]===c.nature)||[0,'Offrande'])[1];const pers=c.memberId?memName(c.memberId):('Collecte du culte du '+frd(c.date)+' — '+c.nature);
 if(!(await ASK('Enregistrer en Finance une entrée « '+typ+' » de '+f2(c.montant)+' '+c.dev+' ('+src+') ?\n'+pers)))return;
 const m=ME();const en={id:(typeof uid==='function'?uid():NID('en')),egl:EG(),pers,type:typ,montant:+c.montant,dev:c.dev,src:src[0].toUpperCase()+src.slice(1).toLowerCase(),date:c.date,par:m.nom,ts:Date.now(),gcCol:c.id,ref:c.ref||'',lib:c.nature+' — '+evLabel(byId('events',c.eventId))};
 db.entrees.push(en);c.entreeId=en.id;c.statut='Réceptionnée en Finance';c.recuPar=m.nom;c.recuLe=nowS();(c.hist=c.hist||[]).push({s:c.statut,par:m.nom,d:nowS()});
 safe(()=>log('Entrée : '+typ+' '+f2(c.montant)+' '+c.dev+' — '+pers+' (réception collecte Gestion des cultes)'),'logF');
 if(SAVE()){alert('✅ Collecte réceptionnée et enregistrée dans Finance → Entrées.');refreshAfterFin()}};
function refreshAfterFin(){if(G('gcBody'))gcTab('dimes',true);else if(safe(()=>cur,'c','')==='finance')go('finance')}
window.gcCDel=async function(id){const c=byId('collectes',id);if(!c)return;if(c.statut!=='Comptée'||!secW('dimes','delete'))return deny('delete');if(!(await ASK('Supprimer cette collecte non remise ?')))return;softDel('collectes',id,c.nature+' '+c.montant+' '+c.dev);if(SAVE())gcTab('dimes',true)};

/* ================= 10. VISITEURS ET SUIVI PASTORAL =================
   Base visiteurs = db.visiteurs (module « Visiteurs » existant) : aucune double base.
   Ce module ajoute seulement : consentement explicite au contact, étape de suivi,
   accompagnateur, notes pastorales et demandes de prière (accès restreint).
   - Secrétaire : noms, nombre de visites, consentement (saisie), étape. Pas de notes.
   - Pasteur / 1er Ancien / administrateur / accompagnateur désigné : notes et prières.
   - Coordonnées affichées UNIQUEMENT si consentement au contact = oui ET rôle pastoral.
   - Demande de prière « confidentielle » : pasteur, administrateur et auteur seulement. */
const suiviOf=vid=>L('suivi').find(s=>s.visId===vid);
const isAcc=s=>!!(s&&ME()&&s.accId===ME().id);
const seeNotes=s=>PASTO()||isAcc(s);
const seeContact=s=>!!(s&&s.consent&&s.consent.ok)&&(PASTO()||isAcc(s));
R.visit=function(){if(!secView('visit')&&!L('suivi').some(isAcc))return empty('Accès réservé au pasteur, aux anciens et au secrétariat.');
 const V0=VISIT().sort((a,b)=>String((b.visits||[]).slice(-1)[0]||'').localeCompare(String((a.visits||[]).slice(-1)[0]||'')));const fe=ST.f.et||'';
 const Vs=V0.filter(v=>secView('visit')||isAcc(suiviOf(v.id))).filter(v=>{const s=suiviOf(v.id);return !fe||(s?s.etape:'Nouveau')===fe});
 return `<div class=card><div class=gcInfo>🔒 <b>Protection des données</b> : seules les personnes autorisées voient les notes pastorales et demandes de prière. Les coordonnées ne sont affichées qu’avec le <b>consentement explicite</b> du visiteur à être contacté. Aucune de ces informations n’est incluse dans les exports.</div>
 <div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Étape',selL('gcVe',ETAPES,fe,'Toutes').replace('<select','<select onchange="ST_gc(\'et\',this.value)"'))}${safe(()=>can('visiteurs')&&canAct('visiteurs','add'),'v',false)?btn('➕ Enregistrer un visiteur (module Visiteurs)',"go('visiteurs');setTimeout(function(){try{visForm()}catch(e){}},60)",'pri'):''}</div></div>
 <div class=card>${Vs.length?tbl(['Visiteur','Visites','Dernière','Consentement au contact','Étape','Accompagnateur','Contact',''],Vs.map(v=>{const s=suiviOf(v.id);return `<tr><td><b>${E(v.nom)}</b></td><td>${(v.visits||[]).length}</td><td>${E(frd((v.visits||[]).slice(-1)[0]||''))}</td><td>${s&&s.consent?(s.consent.ok?tag('Oui — '+(s.consent.canal||''),'g'):tag('Refusé / retiré','r')):tag('Non recueilli','n')}</td><td>${E(s?s.etape:'Nouveau')}</td><td>${E(s&&s.accId?((db.users||[]).find(u=>u.id===s.accId)||{}).nom||'':'—')}</td><td>${seeContact(s)?E(v.tel||'—'):'<small class=mut>masqué</small>'}</td><td class=gcAct>${(secW('visit','edit')||isAcc(s))?btn('🤝 Suivi',`gcVForm('${v.id}')`):''}</td></tr>`})):empty('Aucun visiteur dans cette église.')}</div>`};
window.gcVForm=function(vid){const v=VISIT().find(x=>x.id===vid);if(!v)return;const s=suiviOf(vid)||{consent:null,etape:'Nouveau',notes:[],priere:[]};if(!(secW('visit','edit')||isAcc(suiviOf(vid))))return deny('edit');
 const accs=USERS().filter(u=>['pasteur','ancien1','admin','ancien_sup'].includes(u.role)||u.canValidate);const c=s.consent||{};
 G('gcBody').innerHTML=`<div class=card><h3>🤝 Suivi — ${E(v.nom)}</h3><p class=mut>${(v.visits||[]).length} visite(s)${v.invite?' · invité(e) par '+E(v.invite):''}${seeContact(s)?' · Tél. : '+E(v.tel||'—'):''}</p>
 <div class=gcBox><h4>Consentement au contact</h4><div class=gcFG>${fl('Le visiteur accepte d’être contacté ?',selL('gv_ok',[['','— Non recueilli —'],['oui','Oui, consentement explicite'],['non','Non / retiré']],c.ok===true?'oui':c.ok===false?'non':''))}${fl('Moyen accepté',selL('gv_ca',['Téléphone','SMS / WhatsApp','Visite à domicile','E-mail'],c.canal))}${fl('Recueilli par',selL('gv_src',['Fiche d’accueil signée','Accord verbal devant témoin','Formulaire en ligne'],c.source))}</div>${c.date?`<small class=mut>Dernière mise à jour du consentement : ${E(c.date)} par ${E(c.par||'')}</small>`:''}</div>
 <div class=gcFG>${fl('Étape du suivi',selL('gv_et',ETAPES,s.etape))}${PASTO()?fl('Accompagnateur (accès aux notes)',selL('gv_acc',accs.map(u=>[u.id,u.nom+' — '+safe(()=>roleLabel(u.role),'r',u.role)]),s.accId,'— Aucun —')):''}${fl('Prochain contact',inp('gv_nx',s.prochain,'date'))}</div>
 ${seeNotes(s)?`<div class=gcBox><h4>Notes pastorales (confidentielles)</h4>${(s.notes||[]).map(n=>`<div class=gcEv><div><small class=mut>${E(n.d)} · ${E(n.par)}</small><br>${E(n.txt)}</div></div>`).join('')||'<p class=mut>Aucune note.</p>'}${fl('Ajouter une note (sans données médicales inutiles)',`<textarea id=gv_n rows=2 maxlength=600></textarea>`)}
  <h4>Demandes de prière</h4>${(s.priere||[]).filter(p=>!p.conf||role()==='pasteur'||isAdm()||p.parId===(ME()||{}).id).map(p=>`<div class=gcEv><div><small class=mut>${E(p.d)} · ${E(p.par)}${p.conf?' · 🔒 confidentielle':''}</small><br>${E(p.txt)}</div></div>`).join('')||'<p class=mut>Aucune.</p>'}${fl('Nouvelle demande de prière',`<textarea id=gv_p rows=2 maxlength=400></textarea>`)}<label class=ck><input type=checkbox id=gv_pc> Confidentielle (pasteur uniquement)</label></div>`:'<p class=mut><small>🔒 Les notes pastorales et demandes de prière ne sont visibles que par le pasteur, les anciens et l’accompagnateur désigné.</small></p>'}
 <p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcVSave('${vid}')`,'pri')}${btn('Annuler','gcBack()')}</div></div>`};
window.gcVSave=function(vid){const v=VISIT().find(x=>x.id===vid);if(!v)return;let s=suiviOf(vid);if(!(secW('visit','edit')||isAcc(s)))return deny('edit');const m=ME();
 const ok=val('gv_ok');const nv=ok==='oui'?true:ok==='non'?false:null;const et=val('gv_et');
 const consentOk=nv===true||(nv===null&&!!(s&&s.consent&&s.consent.ok));
 if(['Contacté','Visité'].includes(et)&&!consentOk)return errBox('Étape « '+et+' » : le consentement explicite du visiteur à être contacté est requis.');
 const nx=val('gv_nx');if(nx&&!isDate(nx))return errBox('Date du prochain contact invalide.');
 if(!s){s=stamp({},true);s.visId=vid;s.notes=[];s.priere=[];s.etape='Nouveau';GC().suivi.push(s)}else stamp(s);
 const prev=s.consent?s.consent.ok:null;
 if(nv!==null&&(nv!==prev||!s.consent||s.consent.canal!==val('gv_ca'))){s.consent={ok:nv,canal:val('gv_ca'),source:val('gv_src'),date:nowS(),par:m.nom};LOG('consentement au contact '+(nv?'recueilli':'refusé/retiré')+' (visiteur réf. '+vid.slice(-5)+')')}
 if(ETAPES.includes(et))s.etape=et;s.prochain=nx||'';
 if(PASTO()&&G('gv_acc')){const a=val('gv_acc');s.accId=USERS().some(u=>u.id===a)?a:''}
 if(seeNotes(s)){const n=clip(val('gv_n'),600),p=clip(val('gv_p'),400);if(n){s.notes.push({d:nowS(),par:m.nom,parId:m.id,txt:n});LOG('note pastorale ajoutée (visiteur réf. '+vid.slice(-5)+')')}if(p){s.priere.push({d:nowS(),par:m.nom,parId:m.id,txt:p,conf:chk('gv_pc')});LOG('demande de prière enregistrée (visiteur réf. '+vid.slice(-5)+')')}}
 if(SAVE())gcTab('visit',true)};

/* ================= 11. CÉRÉMONIES SPÉCIALES ================= */
R.cer=function(){const C=L('events').filter(e=>isCer(e.type)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const w=secW('cer','add');
 return `<div class=card><p class=mut>Sainte-Cène, baptême, action de grâce, mariage, culte funèbre, investiture, évangélisation et camp meeting : chaque cérémonie est un culte du calendrier avec sa liste de contrôle, son programme et sa logistique.</p><div class=gcCk>${CERS.map(t=>w?btn('➕ '+E(t),`gcEvForm('','${E(t)}')`):'').join('')}</div></div>
 <div class=card>${C.length?tbl(['Date','Cérémonie','Titre','Préparation','Statut',''],C.map(e=>{const cl=(e.cer&&e.cer.check)||[];const ok=cl.filter(c=>c.ok).length;return `<tr><td>${E(frd(e.date))} ${E(e.heure||'')}</td><td><b>${E(e.type)}</b></td><td>${E(e.titre||'')}</td><td>${cl.length?`<div class=gcBar><i style="width:${Math.round(100*ok/cl.length)}%"></i></div><small>${ok}/${cl.length}</small>`:'—'}</td><td>${tag(e.statut||'Planifié',stCls(e.statut||'Planifié'))}</td><td class=gcAct>${btn('✎',`gcEvForm('${e.id}')`)}${btn('📝',`gcProg('${e.id}')`)}${btn('🧰',`gcLgForm('','${e.id}')`,'','Logistique')}</td></tr>`})):empty('Aucune cérémonie planifiée.')}</div>`};

/* ================= 12. PRÉPARATION / LOGISTIQUE ================= */
const canLg=(a,x)=>secW('logist',a)||(canMod()&&ca(a)&&role()==='departement'&&(!x||isMyDept(x.dept)));
R.logist=function(){const ev=ST.f.ev||'',fs=ST.f.st||'';const T=L('logist').filter(x=>(!ev||x.eventId===ev)&&(!fs||x.statut===fs)).sort((a,b)=>String(a.echeance||'9').localeCompare(String(b.echeance||'9')));const t=T0();
 return `<div class=card><div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Culte',evSel('gcLe',ev,null,'Tous').replace('<select','<select onchange="ST_gc(\'ev\',this.value)"'))}${fl('Statut',selL('gcLs',LOGST,fs,'Tous').replace('<select','<select onchange="ST_gc(\'st\',this.value)"'))}${canLg('add')?btn('➕ Nouvelle tâche',`gcLgForm('','${E(ev)}')`,'pri'):''}</div></div>
 <div class=card>${T.length?tbl(['Échéance','Culte','Catégorie','Tâche','Responsable','Statut',''],T.map(x=>`<tr${x.statut!=='Fait'&&x.echeance&&x.echeance<t?' class=gcLate':''}><td>${E(frd(x.echeance))}</td><td><small>${E(x.eventId?evLabel(byId('events',x.eventId)):'—')}</small></td><td>${E(x.cat)}</td><td><b>${E(x.tache)}</b></td><td>${E(x.respId?memName(x.respId):'')}${x.dept?'<br><small class=mut>'+E(x.dept)+'</small>':''}</td><td>${canLg('edit',x)?`<select onchange="gcLgSt('${x.id}',this.value)">${LOGST.map(s=>opt(s,s,s===x.statut)).join('')}</select>`:tag(x.statut,stCls(x.statut))}</td><td class=gcAct>${canLg('edit',x)?btn('✎',`gcLgForm('${x.id}')`):''}${canLg('delete',x)?btn('🗑',`gcLgDel('${x.id}')`,'ko'):''}</td></tr>`)):empty('Aucune tâche.')}</div>`};
window.gcLgForm=function(id,ev){const x0=id?byId('logist',id):null;if(!canLg(x0?'edit':'add',x0))return deny('add');const x=x0||{eventId:ev||'',statut:'À faire',cat:'Sonorisation'};const e=x.eventId?byId('events',x.eventId):null;if(!x0&&e)x.echeance=e.date;
 const dl=role()==='departement'&&!isAdm()?myDepts():DEPTS().map(d=>d.nom);
 if(!x0&&!x.dept&&dl.length===1)x.dept=dl[0];
 G('gcBody').innerHTML=`<div class=card><h3>${x0?'Modifier':'Nouvelle'} tâche logistique</h3><div class=gcFG>${fl('Culte',evSel('gt_e',x.eventId,null,'— Aucun —'))}${fl('Catégorie',selL('gt_c',LOGCAT,x.cat))}${fl('Tâche *',inp('gt_t',x.tache,'text','maxlength=140'))}${fl('Responsable',memSel('gt_r',x.respId,'— Aucun —'))}${fl('Département',deptSel('gt_d',x.dept,dl))}${fl('Échéance',inp('gt_x',x.echeance,'date'))}${fl('Statut',selL('gt_s',LOGST,x.statut))}</div>${fl('Remarque',inp('gt_n',x.note,'text','maxlength=200'))}<p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcLgSave('${id||''}')`,'pri')}${btn('Annuler',"gcTab('logist',true)")}</div></div>`};
window.gcLgSave=function(id){const x0=id?byId('logist',id):null;const o={eventId:val('gt_e'),cat:val('gt_c'),tache:clip(val('gt_t'),140),respId:val('gt_r'),dept:val('gt_d'),echeance:val('gt_x'),statut:val('gt_s'),note:clip(val('gt_n'),200)};
 if(!canLg(x0?'edit':'add',x0||o))return deny('add');if(role()==='departement'&&!isAdm()&&!isMyDept(o.dept))return errBox('Choisissez l’un de vos départements.');
 if(o.tache.length<2)return errBox('Décrivez la tâche.');if(o.echeance&&!isDate(o.echeance))return errBox('Échéance invalide.');if(!LOGST.includes(o.statut))o.statut='À faire';if(!LOGCAT.includes(o.cat))o.cat='Autre';if(o.eventId&&!byId('events',o.eventId))o.eventId='';if(o.respId&&!MEMB().some(m=>m.id===o.respId))o.respId='';
 if(L('logist').some(y=>y.id!==id&&y.eventId===o.eventId&&nz(y.tache)===nz(o.tache)))return errBox('Doublon : cette tâche existe déjà pour ce culte.');
 let x=x0;if(!x){x=stamp({},true);GC().logist.push(x)}else stamp(x);Object.assign(x,o);LOG('tâche logistique : '+o.tache+' ('+o.statut+')');ST.tab='logist';if(SAVE())gcTab('logist',true)};
window.gcLgSt=function(id,s){const x=byId('logist',id);if(!x||!canLg('edit',x))return deny('edit');if(!LOGST.includes(s))return;x.statut=s;stamp(x);LOG('tâche « '+x.tache+' » : '+s);if(SAVE())gcTab('logist',true)};
window.gcLgDel=async function(id){const x=byId('logist',id);if(!x||!canLg('delete',x))return deny('delete');if(!(await ASK('Supprimer la tâche « '+x.tache+' » ?')))return;softDel('logist',id,x.tache);if(SAVE())gcTab('logist',true)};

/* ================= 13. RAPPORTS ET STATISTIQUES ================= */
function weekData(d){const [a,b]=weekRange(d);const inW=x=>x>=a&&x<=b;
 const EV=L('events').filter(e=>inW(e.date)).sort((x,y)=>(x.date+(x.heure||'')).localeCompare(y.date+(y.heure||'')));
 const P=L('pres').filter(p=>inW(p.date));const A=L('annonces').filter(x=>inW(x.date));const C=L('collectes').filter(c=>inW(c.date)&&c.statut!=='Rejetée');
 const T=L('logist').filter(x=>x.eventId&&EV.some(e=>e.id===x.eventId));const lec=L('lecons').find(l=>inW(l.sabbat));
 const newV=VISIT().filter(v=>(v.visits||[]).some(inW)).length;return {a,b,EV,P,A,C,T,lec,newV}}
function weekHTML(w,forPrint){const D=DEVS();const sab=w.P.filter(p=>p.kind==='sabbat');
 return `<h2>Rapport hebdomadaire des cultes — ${E(EG())}</h2><p>Semaine du ${E(frd(w.a))} au ${E(frd(w.b))}${forPrint?' · édité le '+E(nowS())+' par '+E((ME()||{}).nom||''):''}</p>
 <h3>Cultes et réunions (${w.EV.length})</h3>${w.EV.length?`<table class=gcT><tr><th>Date</th><th>Type</th><th>Titre</th><th>Prédicateur</th><th>Statut</th></tr>${w.EV.map(e=>`<tr><td>${E(frd(e.date))} ${E(e.heure||'')}</td><td>${E(e.type)}</td><td>${E(e.titre||'')}</td><td>${E(e.predId?memName(e.predId):e.predExt||'')}</td><td>${E(e.statut||'')}</td></tr>`).join('')}</table>`:'<p>—</p>'}
 <h3>Présences</h3>${sab.length?`<table class=gcT><tr><th>Sabbat</th><th>École du sabbat</th><th>Culte divin</th><th>Présents aux deux</th><th>Participants uniques</th><th>dont visiteurs (CD)</th></tr>${sab.map(p=>`<tr><td>${E(frd(p.date))}</td><td>${esTot(p)}</td><td>${cdTot(p)}</td><td>${Math.min(bothN(p),esTot(p),cdTot(p))}</td><td><b>${uniq(p)}</b></td><td>${int0(p.cd.v)}</td></tr>`).join('')}</table>`:'<p>Aucune présence saisie pour le sabbat.</p>'}
 ${w.P.filter(p=>p.kind!=='sabbat').map(p=>`<p>${E(frd(p.date))} — ${E(p.libelle||'Réunion')} : ${int0(p.total)} présent(s)</p>`).join('')}
 <p><small>Méthode : ÉS et culte divin sont des effectifs par activité ; participants uniques = ÉS + CD − présents aux deux (pointage nominatif + saisie). Aucune personne n’est comptée deux fois dans le total de la journée.</small></p>
 ${w.lec?`<h3>École du sabbat</h3><p>Leçon : <b>${E(w.lec.titre)}</b> — ${E(w.lec.ref||'')}${w.lec.mission?'<br>Mission : '+E(w.lec.mission):''}</p>`:''}
 <h3>Annonces</h3><p>${['Soumise','Approuvée','Refusée','Présentée'].map(s=>s+' : '+w.A.filter(a=>a.statut===s).length).join(' · ')}</p>
 ${FINV()?`<h3>Dîmes et offrandes (collectes)</h3>${w.C.length?`<table class=gcT><tr><th>Nature</th>${D.map(d=>`<th>${d}</th>`).join('')}<th>Statut de remise</th></tr>${NATURES.map(n=>n[0]).filter(n=>w.C.some(c=>c.nature===n)).map(n=>{const X=w.C.filter(c=>c.nature===n);return `<tr><td>${E(n)}</td>${D.map(d=>`<td>${f2(colTot(X,d))}</td>`).join('')}<td>${['Comptée','Remise au trésorier','Réceptionnée en Finance'].map(s=>{const k=X.filter(c=>c.statut===s).length;return k?s+' : '+k:''}).filter(Boolean).join(' · ')}</td></tr>`}).join('')}</table>`:'<p>Aucune collecte.</p>'}`:''}
 <h3>Visiteurs</h3><p>${w.newV} visiteur(s) venu(s) cette semaine (effectif uniquement, aucune donnée personnelle).</p>
 <h3>Logistique</h3><p>${LOGST.map(s=>s+' : '+w.T.filter(x=>x.statut===s).length).join(' · ')}</p>`}
R.rapports=function(){const w=weekData(ST.week);const M=monthStats(ST.month);
 return `<div class=card><div class=row style="flex-wrap:wrap;gap:8px;align-items:flex-end">${fl('Semaine contenant le',`<input type=date id=gcW value="${E(ST.week)}" onchange="gcSetWeek(this.value)">`)}${btn('🖨️ Imprimer le rapport',"gcPrintWeek()",'pri')}${btn('⬇️ Export CSV (statistiques)',"gcCSV()")}</div></div>
 <div class="card gcRep">${weekHTML(w)}</div>
 <div class=card><h3>📈 Statistiques mensuelles</h3><div class=row style="gap:8px;align-items:flex-end">${fl('Mois',`<input type=month value="${E(ST.month)}" onchange="gcSetMonth(this.value)">`)}</div>
 <div class=gcKs>${kpi('Sabbats saisis',M.n)}${kpi('Moy. École du sabbat',f2(M.es))}${kpi('Moy. culte divin',f2(M.cd))}${kpi('Moy. participants uniques',f2(M.u),'','g')}${kpi('Moy. visiteurs',f2(M.v))}${kpi('Cultes réalisés / annulés',M.real+' / '+M.ann)}</div>
 ${M.rows.length?`<div class=gcChart>${M.rows.map(p=>{const mx=Math.max(1,...M.rows.map(r=>Math.max(esTot(r),cdTot(r),uniq(r))));return `<div class=gcCol><div class=gcBars><i class=a style="height:${Math.round(100*esTot(p)/mx)}%" title="ÉS ${esTot(p)}"></i><i class=b style="height:${Math.round(100*cdTot(p)/mx)}%" title="CD ${cdTot(p)}"></i><i class=c style="height:${Math.round(100*uniq(p)/mx)}%" title="Uniques ${uniq(p)}"></i></div><small>${E(p.date.slice(8))}</small></div>`}).join('')}</div><p class=mut><small>■ ÉS · ■ Culte divin · ■ Participants uniques</small></p>`:''}</div>`};
function monthStats(m){const P=L('pres').filter(p=>p.kind==='sabbat'&&p.date.slice(0,7)===m).sort((a,b)=>a.date.localeCompare(b.date));const k=P.length||1;const EV=L('events').filter(e=>String(e.date).slice(0,7)===m);
 return {n:P.length,rows:P,es:P.reduce((a,p)=>a+esTot(p),0)/k,cd:P.reduce((a,p)=>a+cdTot(p),0)/k,u:P.reduce((a,p)=>a+uniq(p),0)/k,v:P.reduce((a,p)=>a+int0(p.cd.v),0)/k,real:EV.filter(e=>e.statut==='Réalisé').length,ann:EV.filter(e=>e.statut==='Annulé').length}}
window.gcSetWeek=v=>{if(isDate(v))ST.week=v;gcTab('rapports',true)};
window.gcSetMonth=v=>{if(/^\d{4}-\d{2}$/.test(v||''))ST.month=v;gcTab('rapports',true)};
function printH(html,title){LOG('impression : '+title);SAVE();const css='.gcT{border-collapse:collapse;width:100%;margin:6px 0 12px}.gcT th,.gcT td{border:1px solid #9aa9b4;padding:4px 6px;font-size:12px;text-align:left}.gcT th{background:#eef3f6}h2{margin:0 0 4px}h3{margin:14px 0 4px;color:#2f5d62}body{font-family:system-ui,Segoe UI,Arial,sans-serif;color:#1d2a33}';
 const w=window.open('','_blank');if(!w){alert('Le navigateur a bloqué la fenêtre d’impression. Autorisez les fenêtres pop-up puis réessayez.');return}
 w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(title)+'</title><style>@page{size:A4;margin:14mm 12mm}'+css+'</style></head><body>'+html+'</body></html>');w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},350)}
window.gcPrintWeek=function(){printH(weekHTML(weekData(ST.week),1),'Rapport hebdomadaire des cultes')};
window.gcPrintProg=function(id){const e=byId('events',id);if(!e)return;const P=progOf(id);let h=e.heure||'';const tot=P.reduce((a,p)=>a+(+p.duree||0),0);
 const mus=L('musique').filter(c=>c.eventId===id);const ann=L('annonces').filter(a=>(a.eventId===id||(!a.eventId&&a.date===e.date))&&a.statut==='Approuvée');
 printH(`<h2>${E(EG())}</h2><h2>${E(e.titre||e.type)}</h2><p>${E(e.type)} — ${E(frd(e.date))}${e.heure?' à '+E(e.heure):''}${e.lieu?' — '+E(e.lieu):''}${e.theme?'<br>Thème : '+E(e.theme):''}${(e.predId||e.predExt)?'<br>Prédicateur : '+E(e.predId?memName(e.predId):e.predExt):''}</p>
 <table class=gcT><tr><th>#</th><th>Heure</th><th>Partie</th><th>Intervenant</th><th>Durée</th></tr>${P.map((p,i)=>{const d=h;h=h?addMin(h,+p.duree||0):'';return `<tr><td>${i+1}</td><td>${E(d)}</td><td>${E(p.partie)}</td><td>${E(p.intervId?memName(p.intervId):p.intervExt||'')}</td><td>${E(p.duree)} min</td></tr>`}).join('')}</table><p>Durée totale : ${tot} min</p>
 ${mus.length?`<h3>Chants</h3><table class=gcT><tr><th>Moment</th><th>Chant</th><th>Recueil</th></tr>${mus.map(c=>`<tr><td>${E(c.moment)}</td><td>${E(c.titre)}</td><td>${E(c.recueil)} ${c.numero?'n° '+E(c.numero):''}</td></tr>`).join('')}</table>`:''}
 ${ann.length?`<h3>Annonces</h3>${ann.map(a=>`<p><b>[${E(a.dept)}] ${E(a.titre)}</b><br>${E(a.texte)}</p>`).join('')}`:''}`,'Programme — '+evLabel(e))};
window.gcCSV=function(){const m=ST.month;const rows=[['Église','Date','Activité','ÉS membres','ÉS visiteurs','ÉS enfants','ÉS total','CD hommes','CD femmes','CD enfants','CD visiteurs','CD total','Présents aux deux','Participants uniques']];
 L('pres').filter(p=>p.date.slice(0,4)===m.slice(0,4)).sort((a,b)=>a.date.localeCompare(b.date)).forEach(p=>{if(p.kind==='sabbat')rows.push([EG(),p.date,'Sabbat',int0(p.es.m),int0(p.es.v),int0(p.es.e),esTot(p),int0(p.cd.h),int0(p.cd.f),int0(p.cd.e),int0(p.cd.v),cdTot(p),Math.min(bothN(p),esTot(p),cdTot(p)),uniq(p)]);else rows.push([EG(),p.date,p.libelle||'Réunion','','','','','','','','','','',int0(p.total)])});
 if(FINV()){rows.push([]);rows.push(['Église','Date','Nature','Devise','Montant','Statut']);L('collectes').filter(c=>String(c.date).slice(0,4)===m.slice(0,4)&&c.statut!=='Rejetée').forEach(c=>rows.push([EG(),c.date,c.nature,c.dev,c.montant,c.statut]))}
 const csv='\ufeff'+rows.map(r=>r.map(v=>{let s=String(v==null?'':v);if(/^[=+\-@]/.test(s))s="'"+s;return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(';')).join('\r\n');
 try{const b=new Blob([csv],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='gegiss_cultes_'+nz(EG()).replace(/[^a-z0-9]+/g,'_')+'_'+m.slice(0,4)+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);LOG('export CSV des statistiques '+m.slice(0,4)+' (données agrégées, sans données personnelles)');SAVE()}catch(e){alert('Export impossible sur cet appareil : '+e.message)}};

/* ================= 14. PARAMÈTRES ET MODÈLES ================= */
R.params=function(){if(!secView('params'))return empty('Réservé au pasteur et à l’administrateur.');const p=PAR(),w=secW('params','edit');const RLs=safe(()=>roleList(),'rl',[]).filter(r=>r.key!=='admin');
 const trash=[];KEYS.forEach(k=>GC()[k].forEach(x=>{if(x&&x.del&&sameE(x.egl))trash.push([k,x])}));trash.sort((a,b)=>(b[1].del.ts||0)-(a[1].del.ts||0));
 return `<div class=card><h3>⚙️ Paramètres de l’église</h3><div class=gcFG>${fl('Heure de l’École du sabbat',inp('gx_es',p.heureES,'time'))}${fl('Heure du culte divin',inp('gx_cd',p.heureCD,'time'))}${fl('Délai conseillé pour les annonces (jours)',inp('gx_dl',p.delaiAnn,'number','min=0 max=30'))}</div>
 <b>Rôles qui valident les annonces</b><div class=gcCk>${RLs.map(r=>`<label class=ck><input type=checkbox class=gx_ap value="${E(r.key)}" ${(p.approbateurs||[]).includes(r.key)?'checked':''} ${w?'':'disabled'}> ${E(r.label)}</label>`).join('')}</div><p class=mut><small>L’administrateur et les comptes ayant le « droit de validation » peuvent toujours valider.</small></p>
 ${w?btn('💾 Enregistrer les paramètres','gcParSave()','pri'):''}<p id=gcErr class=err></p></div>
 <div class=card><h3>📋 Modèles de programme</h3>${MODELES().map(m=>`<div class=gcEv><div><b>${E(m.nom)}</b>${m.std?' '+tag('standard','n'):''}<br><small class=mut>${E(m.parties.map(x=>x[0]+' ('+x[1]+' min)').join(' · '))}</small></div>${!m.std&&w?btn('✎',`gcModForm('${m.id}')`)+btn('🗑',`gcModDel('${m.id}')`,'ko'):''}</div>`).join('')}${w?btn('➕ Nouveau modèle','gcModForm()'):''}</div>
 <div class=card><h3>🗑️ Corbeille du module (${trash.length})</h3>${trash.length?tbl(['Supprimé le','Par','Type','Élément',''],trash.slice(0,50).map(([k,x])=>`<tr><td>${E(x.del.d)}</td><td>${E(x.del.par)}</td><td>${E(k)}</td><td>${E(x.titre||x.tache||x.nom||x.partie||x.nature||x.date||x.id)}</td><td>${w?btn('↩ Restaurer',`gcRestore('${k}','${x.id}')`):''}</td></tr>`)):empty('Vide.')}</div>
 <div class=card><h3>ℹ️ Stockage, sécurité et limites</h3><ul class=gcUl>
 <li>Les données du module sont enregistrées <b>comme le reste de Gegiss</b> : dans ce navigateur (localStorage) avec les instantanés de sauvegarde automatiques et les exports/sauvegardes de Gegiss. Ce n’est <b>pas une base de données partagée</b> : un autre appareil ne voit les données qu’après import d’une sauvegarde ou synchronisation.</li>
 <li>Les droits (rôles, Consulter/Ajouter/Modifier/Supprimer, isolation par église) sont appliqués <b>dans l’interface</b>. Sans serveur, une personne ayant accès physique à l’appareil et aux outils du navigateur peut lire les données locales : protégez l’appareil (verrouillage, session personnelle) et utilisez les sauvegardes chiffrées de Gegiss.</li>
 <li>Pour une vraie sécurité multi-utilisateurs, il faudra un serveur (API + base MySQL) qui contrôle les droits côté serveur ; la structure db.gcultes est prévue pour une migration table par table (voir rapport d’intégration).</li></ul></div>`};
window.gcParSave=function(){if(!secW('params','edit'))return deny('edit');const es=val('gx_es'),cd=val('gx_cd'),dl=num(val('gx_dl'),0,30);if(!isTime(es)||!isTime(cd)||!es||!cd)return errBox('Heures invalides.');if(!Number.isInteger(dl))return errBox('Délai invalide (0 à 30).');
 const ap=[...document.querySelectorAll('.gx_ap:checked')].map(c=>c.value);if(!ap.length)return errBox('Choisissez au moins un rôle approbateur.');
 let p=GC().params.find(x=>x&&!x.del&&sameE(x.egl));if(!p){p=stamp({},true);GC().params.push(p)}else stamp(p);Object.assign(p,{heureES:es,heureCD:cd,delaiAnn:dl,approbateurs:ap});LOG('paramètres mis à jour (approbateurs : '+ap.join(', ')+')');if(SAVE()){alert('✅ Paramètres enregistrés.');gcTab('params',true)}};
window.gcModForm=function(id){if(!secW('params','edit'))return deny('edit');const m=id?byId('modeles',id):null;
 G('gcBody').innerHTML=`<div class=card><h3>${m?'Modifier':'Nouveau'} modèle</h3>${fl('Nom *',inp('gm_n',m&&m.nom,'text','maxlength=80'))}${fl('Parties — une par ligne : « Partie | durée en minutes »',`<textarea id=gm_p rows=10>${E(m?m.parties.map(x=>x[0]+' | '+x[1]).join('\n'):'Chant d’assemblée | 5\nPrière | 3\nSermon | 30')}</textarea>`)}<p id=gcErr class=err></p><div class=row>${btn('💾 Enregistrer',`gcModSave('${id||''}')`,'pri')}${btn('Annuler',"gcTab('params',true)")}</div></div>`};
window.gcModSave=function(id){if(!secW('params','edit'))return deny('edit');const nom=clip(val('gm_n'),80);if(nom.length<2)return errBox('Nom requis.');const parts=[];
 for(const ln of val('gm_p').split('\n').map(s=>s.trim()).filter(Boolean)){const [a,b]=ln.split('|').map(s=>(s||'').trim());const d=num(b,1,240);if(!a||!Number.isInteger(d))return errBox('Ligne invalide : « '+ln+' » (attendu : Partie | minutes).');parts.push([clip(a,80),d])}
 if(!parts.length||parts.length>40)return errBox('Entre 1 et 40 parties.');if(MODELES().some(x=>x.id!==id&&nz(x.nom)===nz(nom)))return errBox('Un modèle porte déjà ce nom.');
 let m=id?byId('modeles',id):null;if(!m){m=stamp({},true);GC().modeles.push(m)}else stamp(m);m.nom=nom;m.parties=parts;LOG('modèle de programme « '+nom+' »');if(SAVE())gcTab('params',true)};
window.gcModDel=async function(id){if(!secW('params','edit'))return deny('edit');const m=byId('modeles',id);if(!m)return;if(!(await ASK('Supprimer le modèle « '+m.nom+' » ?')))return;softDel('modeles',id,m.nom);if(SAVE())gcTab('params',true)};
window.gcRestore=function(k,id){if(!secW('params','edit'))return deny('edit');if(!KEYS.includes(k)||!okId(id))return;const x=GC()[k].find(y=>y&&y.id===id&&y.del&&sameE(y.egl));if(!x)return;delete x.del;stamp(x);LOG('restauration ('+k+')');if(SAVE())gcTab('params',true)};

/* ================= ENREGISTREMENT DU MODULE DANS GEGISS ================= */
safe(()=>{
 if(!MODS.some(m=>m[0]==='gcultes')){MODS.push(['gcultes','Gestion des cultes']);}
 if(Array.isArray(ALL)&&!ALL.includes('gcultes'))ALL.push('gcultes'); /* DEF.admin = ALL */
 if(!GR.some(g=>g[0]==='Gestion des cultes')){const i=GR.findIndex(g=>g[0]==='Général');GR.splice(i>=0?i+1:1,0,['Gestion des cultes',['gcultes']])}
 IC.gcultes='⛪';
 /* droits par défaut des NOUVEAUX comptes (modifiables ensuite dans Utilisateurs / Rôles) */
 ['pasteur','secretaire','tresorier','departement','ancien1','sec_ecole'].forEach(r=>{if(DEF[r]&&Array.isArray(DEF[r])&&!DEF[r].includes('gcultes'))DEF[r].push('gcultes')});
},'register');
/* migration unique des comptes existants : accès au module selon le rôle (sans toucher aux autres droits) */
function migrate(){safe(()=>{if(typeof db==='undefined'||!db||!db.set)return;if(db.set.gcMig1)return;
 const full=['pasteur','secretaire','tresorier','ancien1','sec_ecole','departement'],ro=['ancien_sup'];let n=0;
 (db.users||[]).forEach(u=>{return;if(!u||u.role==='admin')return;const r=u.role;if(!full.includes(r)&&!ro.includes(r))return;u.perms=Array.isArray(u.perms)?u.perms:[];if(!u.perms.includes('gcultes'))u.perms.push('gcultes');u.actions=u.actions||{};if(!u.actions.gcultes){const w=full.includes(r);u.actions.gcultes={view:true,add:w,edit:w,delete:w&&r!=='departement'};n++}});
 (db.roles||[]).forEach(r=>{if(r&&r.key==='ancien_sup'&&Array.isArray(r.perms)&&!r.perms.includes('gcultes'))r.perms.push('gcultes')});
 db.set.gcMig1=Date.now();GC();if(n)safe(()=>log('Gestion des cultes : droits par défaut attribués à '+n+' compte(s) existant(s)'),'l');try{save()}catch(e){}},'migrate')}
setTimeout(migrate,400);
/* hook de connexion : la migration s'applique aussi après un rechargement des données */
safe(()=>{const o=window.app;if(typeof o==='function'&&!o.__gc42){const w=function(){migrate();return o.apply(this,arguments)};w.__gc42=1;window.app=w}},'wrap app');

V.gcultes=function(){return shell()};
P.gcultes=function(){if(EG())gcTab(TABS.some(t=>t[0]===ST.tab)&&tabOk(ST.tab)?ST.tab:'dash',true)};

/* ---- Finance : collectes à réceptionner (même écran que les autres réceptions) ---- */
safe(()=>{const o=V.finance;if(typeof o!=='function'||o.__gc42)return;const w=function(){let h=o.apply(this,arguments);try{if(typeof h==='string'&&RCV()&&EG()){const C=L('collectes').filter(c=>c.statut==='Remise au trésorier');
 if(C.length)h+=`<div class=card id=gcFinRcv><h3>⛪ Collectes des cultes à réceptionner (${C.length})</h3><p class=mut><small>Dîmes et offrandes comptées pendant les cultes et remises au trésorier. La réception crée l’écriture officielle dans les Entrées (journalisée).</small></p>${C.map(c=>`<div class=ev><b>${f2(c.montant)} ${E(c.dev)}</b> — ${E(c.nature)} — ${E(c.memberId?memName(c.memberId):'collecte anonyme')}<p class=mut>Culte du ${E(frd(c.date))} · compté par ${E(c.responsable||'')}${c.ref?' · réf. '+E(c.ref):''}</p>${safe(()=>canAct('finance','add'),'f',false)?`<button class=ok onclick="gcCRecv('${c.id}')">📥 Réceptionner</button> <button class=ko onclick="gcCSt('${c.id}','Rejetée')">↩ Rejeter</button>`:''}</div>`).join('')}</div>`}}catch(e){console.warn('gcultes finance',e)}return h};w.__gc42=1;V.finance=w},'wrap finance');

/* ---- Espace Fédération : statistiques AGRÉGÉES des cultes (aucune donnée personnelle) ----
   ACO → églises ACO ; MIKIN → églises MIKIN ; UCO → églises de l'union (fedChurches) ;
   affichage soumis au droit fédéral « statistiques / consulter ». */
function fedCard(){const s=window._fedSession;if(!s||!s.user)return '';if(typeof window.fedCan==='function'&&!window.fedCan('statistiques','view'))return '';
 let ch=[];try{ch=window.fedChurches(s.fed)||[]}catch(e){}if(!ch.length)return '';
 const m=T0().slice(0,7);const rows=ch.map(c=>{const P=GC().pres.filter(x=>x&&!x.del&&nz(x.egl)===nz(c)&&x.kind==='sabbat'&&String(x.date).slice(0,7)===m);const k=P.length||1;
  return [c,P.length,P.reduce((a,p)=>a+esTot(p),0)/k,P.reduce((a,p)=>a+cdTot(p),0)/k,P.reduce((a,p)=>a+uniq(p),0)/k,GC().events.filter(e=>e&&!e.del&&nz(e.egl)===nz(c)&&String(e.date).slice(0,7)===m&&isCer(e.type)).length]});
 return `<div class=card id=gcFed><h3>⛪ Gestion des cultes — statistiques agrégées (${E(m)})</h3><p class=mut><small>${E(s.fed)} : ${ch.length} église(s). Moyennes par sabbat saisi ; participants uniques sans double comptage ÉS/culte divin. Aucune donnée nominative.</small></p>${tbl(['Église','Sabbats saisis','Moy. ÉS','Moy. culte divin','Moy. uniques','Cérémonies'],rows.map(r=>`<tr><td>${E(r[0])}</td><td>${r[1]}</td><td>${r[1]?f2(r[2]):'—'}</td><td>${r[1]?f2(r[3]):'—'}</td><td>${r[1]?f2(r[4]):'—'}</td><td>${r[5]}</td></tr>`))}</div>`}
safe(()=>{const o=window.adminQueryUI;if(typeof o!=='function'||o.__gc42)return;const w=function(){const r=o.apply(this,arguments);safe(()=>{const root=G('root');if(!root||G('gcFed'))return;const h=fedCard();if(!h)return;const a=G('v41ft')||G('v35ft')||root.querySelector('.card');if(a)a.insertAdjacentHTML('afterend',h)},'fedcard');return r};w.__gc42=1;Object.keys(o).forEach(k=>{try{w[k]=o[k]}catch(e){}});window.adminQueryUI=w},'wrap adminQueryUI');

/* ---- styles (couleurs douces, responsive téléphone / tablette / ordinateur) ---- */
if(!G('gcCss')){const st=document.createElement('style');st.id='gcCss';st.textContent=`
.gc{--gcA:#3f7d74;--gcB:#4a74a8;--gcR:#b4534b;--gcW:#b7862f;--gcG:#3d8b5a;--gcN:#7b8790}
.gcHead{border-left:5px solid var(--gcA,#3f7d74)}.gcHr{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.gcHr h2,.gcHr h3{margin:0}
.gcEg{font-size:13px;padding:3px 10px;border-radius:999px;background:rgba(63,125,116,.12);color:#2f5d57}
.gcTabs{display:flex;gap:6px;overflow-x:auto;padding:10px 0 2px;-webkit-overflow-scrolling:touch;scrollbar-width:thin}
.gcTabs button,.gcSub button{flex:0 0 auto;border-radius:999px;padding:7px 12px;white-space:nowrap;font-size:13px}
.gcTabs button i{font-style:normal;margin-right:4px}.gcTabs button.on,.gcSub button.on{background:#3f7d74;color:#fff;border-color:#3f7d74}
.gcSub{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
.gcKs{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:0 0 12px}
.gcK{background:var(--card,#fff);border:1px solid rgba(120,140,150,.25);border-left:4px solid #4a74a8;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}
.gcK small{opacity:.75}.gcK b{font-size:20px;word-break:break-word}.gcK span{font-size:12px;opacity:.7}.gcK.g{border-left-color:#3d8b5a}.gcK.w{border-left-color:#b7862f}.gcK.r{border-left-color:#b4534b}
.gcG2{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}
.gcEv{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid rgba(120,140,150,.2)}.gcEv:first-of-type{border-top:0}.gcEv>div{flex:1;min-width:0}
.gcD{min-width:74px;font-size:12px;text-align:center;background:rgba(74,116,168,.1);border-radius:8px;padding:4px}
.gcTag{display:inline-block;font-size:11.5px;padding:2px 8px;border-radius:999px;background:#e9eef1;color:#44525b;margin:1px 2px;white-space:nowrap}
.gcTag.b{background:#e3ecf7;color:#2d5486}.gcTag.g{background:#e2f1e7;color:#2b6a43}.gcTag.r{background:#f6e3e1;color:#8e3a33}.gcTag.w{background:#f7eedb;color:#7d5a17}.gcTag.v{background:#ece6f5;color:#5a3f86}
.gcF{display:flex;flex-direction:column;gap:3px;min-width:0}.gcF label{font-size:13px;opacity:.85}.gcF input,.gcF select,.gcF textarea{width:100%;box-sizing:border-box;max-width:100%}
.gcFG{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:6px 0}
.gcCk{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0}.gcNom{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:2px 10px;max-height:260px;overflow:auto;padding:6px;border:1px solid rgba(120,140,150,.25);border-radius:8px;margin:6px 0}
.gcBox{border:1px solid rgba(120,140,150,.25);border-radius:10px;padding:10px;margin:8px 0}.gcBox h4{margin:0 0 6px}
.gcInfo{background:rgba(63,125,116,.08);border-radius:8px;padding:8px 10px;margin:8px 0;font-size:13.5px;line-height:1.45}
.gcWarn{color:#a5632a}.gcEmpty{padding:10px 0}.gcAct{white-space:nowrap}.gcAct button{padding:4px 8px;margin:1px}
.gcTw{overflow-x:auto;-webkit-overflow-scrolling:touch}.gcT{width:100%;border-collapse:collapse}.gcT th,.gcT td{padding:6px 8px;vertical-align:top;text-align:left;border-bottom:1px solid rgba(120,140,150,.2)}
.gcLate td{background:rgba(180,83,75,.07)}
.gcCal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:10px}.gcCh{text-align:center;font-size:12px;font-weight:600;opacity:.75}.gcCh.s{color:#3f7d74}
.gcC{min-height:78px;border:1px solid rgba(120,140,150,.22);border-radius:8px;padding:4px;display:flex;flex-direction:column;gap:2px;min-width:0;overflow:hidden}.gcC.x{border:0}.gcC.t{outline:2px solid #4a74a8}.gcC.s{background:rgba(63,125,116,.06)}
.gcCe{display:block;font-size:11px;line-height:1.25;padding:2px 4px;border-radius:5px;background:#e3ecf7;color:#2d5486;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gcCe.c{background:#ece6f5;color:#5a3f86}.gcCe.an{text-decoration:line-through;opacity:.6}
.gcAn{border-top:1px solid rgba(120,140,150,.2);padding:10px 0}.gcAn:first-child{border-top:0}.gcAn p{margin:6px 0;white-space:pre-wrap}
.gcBar{height:8px;background:#e9eef1;border-radius:6px;overflow:hidden;min-width:70px}.gcBar i{display:block;height:100%;background:#3d8b5a}
.gcChart{display:flex;gap:10px;align-items:flex-end;overflow-x:auto;padding:8px 0}.gcCol{display:flex;flex-direction:column;align-items:center;gap:3px}.gcBars{display:flex;gap:2px;align-items:flex-end;height:140px}.gcBars i{width:12px;border-radius:3px 3px 0 0;min-height:2px}.gcBars i.a{background:#7fa7d1}.gcBars i.b{background:#3f7d74}.gcBars i.c{background:#c49a4a}
.gcUl li{margin:6px 0;line-height:1.45}.gcRep h2{font-size:18px}.gcRep h3{font-size:15px;margin:14px 0 4px;color:#3f7d74}
body.dark .gcTag,.dark .gcTag{filter:brightness(.92)}
@media (max-width:640px){.gcC{min-height:54px}.gcCe{font-size:10px}.gcK b{font-size:17px}.gcFG{grid-template-columns:1fr}.gcTabs button{padding:6px 10px}.gcAct button{padding:6px 9px}}
@media print{.gcTabs,.gcAct,.gcSub{display:none!important}}`;document.head.appendChild(st)}
})();
