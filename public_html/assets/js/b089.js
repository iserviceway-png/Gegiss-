
/* ===== Espaces Fédéral / Fédération / UCO : listes issues des Paramètres, Questions à cocher, Statistiques officielles ===== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Z=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const uniqBy=a=>{const s=new Set();return a.filter(x=>{const k=Z(x);if(!k||s.has(k))return false;s.add(k);return true})};
const ents=()=>((typeof db!=='undefined'&&db.entites)||[]).filter(x=>x&&x.nom);
const gone=n=>{try{return ((db.entSup)||[]).some(x=>Z(x)===Z(n))}catch(e){return false}};

/* ---------- 1. Source unique : Paramètres › Fédérations et Unions ---------- */
function allNames(){let L=[];try{L=window.gFeds?gFeds():[]}catch(e){}if(!L.length)L=['ACO','MIKIN','UCO'];return uniqBy(L.concat(ents().map(e=>e.nom)).filter(n=>!gone(n)))}
function kind(n){const k=Z(n);if(k==='uco')return 'union';const e=ents().find(x=>Z(x.nom)===k);return e&&e.type==='union'?'union':'fed'}
window.fedKind=kind;
window.fedNames=()=>allNames().filter(n=>kind(n)==='fed');
window.unionNames=()=>uniqBy(['UCO'].concat(allNames().filter(n=>kind(n)==='union')));
window.fedAllCodes=()=>fedNames();
function eglises(){return (typeof db!=='undefined'&&db.eglises)||[]}
/* Relation union ↔ fédération : champ « rattachée à » des Paramètres, sinon déduite des églises (fédération + union renseignées). */
window.fedUnionOf=function(u){const e=ents().find(x=>Z(x.nom)===Z(u)&&x.type==='union');if(e&&e.rattache)return e.rattache;
 const f=uniqBy(eglises().filter(x=>Z(x.union)===Z(u)&&x.federation).map(x=>x.federation));return f.length===1?f[0]:''};
window.unionsOf=function(fed){const U=unionNames();if(!fed)return U;const rel=U.filter(u=>{const e=ents().find(x=>Z(x.nom)===Z(u)&&x.type==='union');if(e&&e.rattache)return Z(e.rattache)===Z(fed);return eglises().some(c=>Z(c.union)===Z(u)&&Z(c.federation)===Z(fed))});
 const anyRel=U.some(u=>{const e=ents().find(x=>Z(x.nom)===Z(u)&&x.type==='union');return (e&&e.rattache)||eglises().some(c=>Z(c.union)===Z(u)&&c.federation)});
 return anyRel&&rel.length?rel:U};
window.fedsOf=function(union){const F=fedNames();if(!union)return F;const e=ents().find(x=>Z(x.nom)===Z(union)&&x.type==='union');
 /* relation réelle uniquement : « rattachée à » (Paramètres) ou églises portant à la fois la fédération et l'union ; sans relation connue, toutes les fédérations */
 const r=F.filter(f=>(e&&e.rattache&&Z(e.rattache)===Z(f))||eglises().some(c=>Z(c.union)===Z(union)&&Z(c.federation)===Z(f)));return r.length?r:F};
try{const _ep=window.entPick;if(typeof _ep==='function'&&!_ep.__fu){const w=function(){let L=[];try{L=_ep.apply(this,arguments)||[]}catch(e){L=[]}return uniqBy(L.concat(allNames()))};w.__fu=1;window.entPick=w}}catch(e){}
window.fedQueryOpts=function(f){if(f==='ACOMIKIN')return[['ACO','ACO'],['MIKIN','MIKIN'],['ALL','ACO et MIKIN']];
 if(f==='UCO'||kind(f)==='union'&&f==='UCO')return [['UCO','UCO — toutes les églises']].concat(fedNames().map(n=>[n,n]),unionNames().filter(n=>Z(n)!=='uco').map(n=>[n,n+' (union)']),[['ALL','Toutes les fédérations']]);
 return [[f,f]]};
window.fedQueryIntro=function(f){if(f==='UCO')return 'L’UCO peut interroger toutes les églises, une fédération, une union ou toutes les fédérations (liste alimentée par les Paramètres).';if(f==='ACOMIKIN')return 'Interrogez ACO, MIKIN, ou les deux côte à côte.';return 'Les résultats sont limités aux églises de '+f+'.'};

/* ---------- 2. « Questions à cocher » : configurées par l'administrateur (Utilisateurs) ---------- */
window.FED_QUESTIONS=[['members','1. Total cumul des membres'],['depts','2. Total des départements créés'],['hommes','3. Total cumul des hommes'],['femmes','4. Total cumul des femmes'],['enfants','5. Total cumul des enfants'],['usd','6. Total cumul des entrées de fonds USD'],['cdf','7. Total cumul des entrées de fonds CDF'],['eur','8. Total cumul des entrées de fonds EUR'],['sorties','9. Total cumul des sorties de fonds'],['baptized','10. Afficher tous les baptisés']];
window.fedQSel=function(){const all=FED_QUESTIONS.map(x=>x[0]).filter(k=>{try{return window.fedQOk?fedQOk(k):true}catch(e){return true}});return all};
window.fedQSave=function(){if(typeof me==='undefined'||!me||me.role!=='admin')return;db.fedQ=[...document.querySelectorAll('.fqa:checked')].map(x=>x.value);try{save();log('Questions à cocher des rapports fédéraux modifiées')}catch(e){}const m=$('fqaMsg');if(m)m.textContent='✅ Enregistré ('+db.fedQ.length+' question(s) active(s))'};
window.fedQAll=function(v){document.querySelectorAll('.fqa').forEach(x=>x.checked=!!v);fedQSave()};
function qCard(){const s=Array.isArray(db.fedQ)?db.fedQ:FED_QUESTIONS.map(x=>x[0]);
 return `<div class=card id=fqaCard style="padding:10px 14px"><h3 style="margin:0 0 4px">☑️ Questions à cocher — rapports fédéraux</h3><p class=mut><small>Questions proposées dans le rapport des responsables fédéraux (ex-espace Fédéral). Chaque responsable ne voit que celles que ses droits autorisent.</small></p><div class=perm>${FED_QUESTIONS.map(([k,l])=>`<label class=ck><input type=checkbox class=fqa value="${E(k)}" ${s.includes(k)?'checked':''} onchange="fedQSave()"> ${E(l)}</label>`).join('')}</div><div class=row style="gap:8px;margin-top:6px"><button type=button onclick="fedQAll(true)">Tout cocher</button><button type=button onclick="fedQAll(false)">Tout décocher</button><span id=fqaMsg class=mut></span></div></div>`}
try{const o=V.users;if(typeof o==='function'&&!o.__fq){const w=function(){const h=o.apply(this,arguments);return h};w.__fq=1;V.users=w}}catch(e){}

/* ---------- 3. Statistiques officielles (sources réelles uniquement) ---------- */
const SO={f:{fed:'',union:'',dist:'',egl:'',from:'',to:''},open:false,sec:null};
const show=k=>!SO.sec||SO.sec===k;
const nameKey=n=>Z(n).replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean).sort().join(' ');
const fmt=n=>(Math.round((+n||0)*100)/100).toLocaleString('fr-FR',{maximumFractionDigits:2});
const cur=x=>{try{return window.v25Cur?v25Cur(x):String(x.dev||'').toUpperCase()}catch(e){return ''}};
function sess(){return window._fedSession&&window._fedSession.user?window._fedSession:null}
function isAdm(){try{return typeof me!=='undefined'&&me&&me.role==='admin'}catch(e){return false}}
function baseNames(){const fs=sess();let L=[];
 if(fs){try{L=(window.v26Scope?v26Scope(fs.fed):fedChurches(fs.fed))||[]}catch(e){}}
 else if(isAdm()){L=eglises().map(e=>e.nom);try{if(window.knownEglises)L=L.concat(knownEglises())}catch(e){}[].concat(db.membres||[],db.entrees||[]).forEach(x=>{if(x&&x.egl)L.push(x.egl)})}
 else{try{L=[curEgl()]}catch(e){}}
 return uniqBy(L.filter(Boolean))}
const info=n=>{const e=eglises().find(x=>Z(x.nom)===Z(n))||{};return{nom:n,fed:e.federation||'',union:e.union||'',district:String(e.district||'').trim()}};
function scope(){let L=baseNames();const f=SO.f;
 if(f.fed)L=L.filter(n=>Z(info(n).fed)===Z(f.fed));if(f.union)L=L.filter(n=>Z(info(n).union)===Z(f.union));
 if(f.dist)L=L.filter(n=>Z(info(n).district)===Z(f.dist));if(f.egl)L=L.filter(n=>Z(n)===Z(f.egl));return L}
const inP=d=>{const f=SO.f;return(!f.from||!d||d>=f.from)&&(!f.to||!d||d<=f.to)};
const inPstrict=d=>{const f=SO.f;if(!f.from&&!f.to)return true;if(!d)return false;return(!f.from||d>=f.from)&&(!f.to||d<=f.to)};
function compute(){const names=new Set(scope().map(Z)),has=n=>names.has(Z(n));const R={names:scope()};
 /* membres (module Membres / Secrétariat) */
 const mem=(db.membres||[]).filter(m=>m&&has(m.egl));const seenM=new Set(),M=[];mem.forEach(m=>{const k=m.id||('n:'+nameKey(m.nom)+'@'+Z(m.egl));if(seenM.has(k))return;seenM.add(k);M.push(m)});
 R.statuts={};M.forEach(m=>{const s=m.statut||'Membre';R.statuts[s]=(R.statuts[s]||0)+1});
 const out=['Transféré','Radié','Censuré'];R.effectif=M.filter(m=>!out.includes(m.statut||'Membre'));
 R.cat={};R.effectif.forEach(m=>{const c=m.categorie||(m.sexe==='M'?'Hommes':m.sexe==='F'?'Femmes':'Non renseigné');R.cat[c]=(R.cat[c]||0)+1});
 /* transferts : membres au statut Transféré + dossiers archivés (une seule fois par membre) */
 const tr=new Set();M.forEach(m=>{if(m.statut==='Transféré')tr.add(m.id||nameKey(m.nom)+'@'+Z(m.egl))});(db.archMembres||[]).forEach(a=>{if(a&&has(a.egl))tr.add(a.mid||nameKey(a.nom)+'@'+Z(a.egl))});
 R.transferes=tr.size;R.radies=R.statuts['Radié']||0;R.censures=R.statuts['Censuré']||0;R.transfertDemande=R.statuts['Transfert demandé']||0;
 /* baptisés : uniquement le registre Baptême, une seule fois par baptême (id, sinon nom + date + église) */
 const sb=new Set(),B=[];const unf=isAdm()&&!sess()&&!SO.f.fed&&!SO.f.union&&!SO.f.dist&&!SO.f.egl;(db.bapteme||[]).forEach(b=>{if(!b)return;const be=b.egl||b.eglise;if(!(be?has(be):unf))return;if(b.date&&b.date>(SO.f.to||'9999'))return;const k=b.id||(nameKey(b.nom)+'|'+(b.date||'')+'|'+Z(b.egl||b.eglise));const k2=nameKey(b.nom)+'|'+(b.date||'');if(sb.has(k)||sb.has(k2))return;sb.add(k);sb.add(k2);B.push(b)});
 R.bap=B;R.bapNew=B.filter(b=>inPstrict(b.date));R.bapParAn={};B.forEach(b=>{const y=(b.date||'').slice(0,4)||'sans date';R.bapParAn[y]=(R.bapParAn[y]||0)+1});R.bapSansDate=B.filter(b=>!b.date).length;
 /* structures */
 const E_=scope();R.nbEgl=E_.length;R.nbDist=uniqBy(E_.map(n=>info(n).district).filter(Boolean)).length;
 R.nbUnions=SO.f.fed||SO.f.union||SO.f.dist||SO.f.egl?uniqBy(E_.map(n=>info(n).union).filter(Boolean)).length:unionNames().length;
 R.nbFeds=SO.f.fed||SO.f.union||SO.f.dist||SO.f.egl?uniqBy(E_.map(n=>info(n).fed).filter(Boolean)).length:fedNames().length;
 /* finances : module Finances, par devise, sans mélange */
 const seenF=new Set(),Fin={};const add=(d,k,v)=>{(Fin[d]=Fin[d]||{entrees:0,sorties:0,attente:0,nE:0,nS:0})[k]+=v};
 (db.entrees||[]).forEach(e=>{if(!e||!has(e.egl)||!inPstrict(e.date)||/annul|rejet/i.test(e.st||''))return;const d=cur(e),m=+e.montant;if(!d||!(m>=0))return;const k='E'+(e.id||[e.egl,e.pers,e.type,e.date,e.montant,d].join('|'));if(seenF.has(k))return;seenF.add(k);add(d,'entrees',m);add(d,'nE',1)});
 (db.sorties||[]).forEach(e=>{if(!e||!has(e.egl)||!inPstrict(e.date))return;const d=cur(e),m=+e.montant;if(!d||!(m>=0))return;const k='S'+(e.id||[e.egl,e.date,e.montant,d].join('|'));if(seenF.has(k))return;seenF.add(k);if(e.st==='Archivée'){add(d,'sorties',m);add(d,'nS',1)}else add(d,'attente',m)});
 R.fin=Fin;return R}
/* ---------- 3b. Recettes par libellé / origine, Top 3 Camp Meeting, Top 3 fonds de la Fédération (opérations réelles) ---------- */
const bad=x=>/annul|rejet|refus/i.test(String(x&&x.st||''));
const nameOf=n=>{const i=info(n);return i.nom};
function deptLabel(k){try{const d=(window.DEPS_CAT||[]).find(x=>x[0]===k);return d?d[2]:({gcv:'G.C.V',minperso:'Ministère Personnel',ecole:'École du Sabbat',biens:'Gestion des Biens'}[k]||k)}catch(e){return k}}
function origins(){const names=new Set(scope().map(Z)),has=n=>names.has(Z(n)),seen=new Set(),O={};
 const put=(lab,dev,m,d,egl,who,k,ref)=>{if(!dev||!(m>0)||!inPstrict(d)||!has(egl))return;if(seen.has(k))return;seen.add(k);
  const c=O[dev]=O[dev]||{};const r=c[lab]=c[lab]||{lab,m:0,n:0,ops:[]};r.m+=m;r.n++;r.ops.push({d:d||'',egl,who:who||'',m,ref:ref||''})};
 (db.entrees||[]).forEach(e=>{if(!e||bad(e))return;const dv=cur(e);put(String(e.type||'').trim()||'Autre entrée',dv,+e.montant,e.date,e.egl,e.pers,'E'+(e.id||[e.egl,e.pers,e.type,e.date,e.montant,dv].join('|')),e.ref)});
 (db.camp||[]).forEach(e=>{if(!e||bad(e))return;const dv=cur(e);put('Camp Meeting',dv,+e.montant,e.date,e.egl,e.pers,'C'+(e.id||[e.egl,e.pers,e.date,e.montant,dv].join('|')),e.ref)});
 const ec=db.ecole||{};(Array.isArray(ec.contributions)?ec.contributions:[]).forEach(e=>{if(!e||bad(e))return;const dv=cur(e);put('École du Sabbat',dv,+e.montant,e.date,e.egl,e.member,'S'+(e.id||[e.egl,e.member,e.date,e.montant,dv].join('|')))});
 const dd=db.developpement||{};(Array.isArray(dd.activites)?dd.activites:[]).forEach(e=>{if(!e||bad(e))return;const dv=cur(e);put('Développement',dv,+e.montant,e.date,e.egl,e.responsable||e.motif||'','D'+(e.id||[e.egl,e.date,e.montant,dv].join('|')))});
 const dc=db.depCompte||{};(Array.isArray(dc.transferts)?dc.transferts:[]).forEach(e=>{if(!e||e.st!=='Reçu')return;const dv=cur(e),d=e.receivedAt?new Date(e.receivedAt).toLocaleDateString('en-CA'):e.date;put('Département : '+deptLabel(e.dep),dv,+e.montant,d,e.egl,e.responsable||'','T'+(e.id||[e.egl,e.dep,e.date,e.montant,dv].join('|')))});
 return O}
function grp(items,keyf){const M=new Map();items.forEach(x=>{const k=keyf(x);const o=M.get(k)||{k,m:0,n:0,x};o.m+=x.m;o.n++;M.set(k,o)});return [...M.values()]}
function top3(items,keyf){return grp(items,keyf).sort((a,b)=>b.m-a.m||String(a.k).localeCompare(String(b.k),'fr')).slice(0,3)}
function campData(){const names=new Set(scope().map(Z)),by={},seen=new Set();
 (db.camp||[]).forEach(e=>{if(!e||bad(e)||!names.has(Z(e.egl))||!inPstrict(e.date))return;const m=+e.montant,dv=cur(e);if(!dv||!(m>0))return;
  const k='C'+(e.id||[e.egl,e.pers,e.date,e.montant,dv].join('|'));if(seen.has(k))return;seen.add(k);(by[dv]=by[dv]||[]).push({m,egl:e.egl,who:String(e.pers||'').trim()})});
 const R={};Object.keys(by).sort().forEach(dv=>{const L=by[dv];R[dv]={total:L.reduce((n,x)=>n+x.m,0),
  egl:top3(L,x=>Z(x.egl)),mem:top3(L.filter(x=>x.who),x=>nameKey(x.who)+'@'+Z(x.egl))}});return R}
function fedSet(){const S=new Set(['federation']);try{(window.FEDDEST||[]).forEach(x=>S.add(Z(x)));(window.FEDBEN?FEDBEN():[]).forEach(x=>S.add(Z(x)));allNames().forEach(x=>S.add(Z(x)))}catch(e){}return S}
function fondData(){const names=new Set(scope().map(Z)),FS=fedSet(),seen=new Set(),by={},coll={};
 (db.camp||[]).forEach(e=>{if(!e||bad(e)||!names.has(Z(e.egl))||!inPstrict(e.date))return;const dv=cur(e),m=+e.montant;if(dv&&m>0)coll[dv]=(coll[dv]||0)+m});
 (db.sorties||[]).forEach(o=>{if(!o||!FS.has(Z(o.benef))||!names.has(Z(o.egl)))return;if(['Refusée','Annulée'].includes(o.st))return;const dt=o.dp||o.date;if(!inPstrict(dt))return;const m=+o.montant,dv=cur(o);if(!dv||!(m>0))return;
  const k='S'+(o.id||[o.egl,o.benef,o.date,o.montant,dv].join('|'));if(seen.has(k))return;seen.add(k);
  const stt=o.st==='Archivée'?'envoye':o.st==='Validée'?'valide':'attente';(by[dv]=by[dv]||[]).push({m,egl:o.egl,stt,dest:o.benef,d:dt,ref:o.ref||''})});
 const R={};new Set(Object.keys(by).concat(Object.keys(coll))).forEach(dv=>{const L=by[dv]||[],sum=f=>L.filter(f).reduce((n,x)=>n+x.m,0);
  const stat=eg=>{const l=L.filter(x=>Z(x.egl)===eg);const s=t=>l.filter(x=>x.stt===t).reduce((n,x)=>n+x.m,0);return{envoye:s('envoye'),valide:s('valide'),attente:s('attente'),n:l.length,nEnv:l.filter(x=>x.stt==='envoye').length}};
  const dest=top3(L,x=>Z(x.egl)).map(o=>Object.assign(o,{st:stat(Z(o.x.egl))}));
  const sent=top3(L.filter(x=>x.stt==='envoye'),x=>Z(x.egl)).map(o=>Object.assign(o,{st:stat(Z(o.x.egl))}));
  R[dv]={collecte:coll[dv]||0,dest:sum(()=>true),attente:sum(x=>x.stt==='attente'),valide:sum(x=>x.stt==='valide'),envoye:sum(x=>x.stt==='envoye'),topDest:dest,topSent:sent,n:L.length}});return R}
function opsHtml(ops){const L=ops.slice().sort((a,b)=>String(b.d).localeCompare(String(a.d)));return `<details><summary>${L.length} opération(s)</summary><div class=tw><table class=so-t><thead><tr><th>Date</th><th>Église</th><th>Personne</th><th>Montant</th></tr></thead><tbody>${L.map(o=>`<tr><td>${E(o.d||'—')}</td><td>${E(o.egl||'—')}</td><td>${E(o.who||'—')}</td><td class=n>${fmt(o.m)}</td></tr>`).join('')}</tbody></table></div></details>`}
function periodTxt(){const f=SO.f;return (f.from||f.to)?'Période : '+E(f.from||'début')+' → '+E(f.to||'aujourd’hui'):'Période : toutes les opérations enregistrées'}
function origHtml(){const O=origins(),C=Object.keys(O).sort();
 if(!C.length)return `<h4>🧾 Recettes par libellé et origine</h4><p class=mut>Aucune recette enregistrée pour ce périmètre et cette période.</p>`;
 return `<h4>🧾 Recettes par libellé et origine (opérations réelles)</h4><p class=mut><small>${periodTxt()} · une recette n’apparaît que sous sa rubrique d’origine, jamais deux fois ; devises jamais additionnées.</small></p>`+C.map(c=>{const rows=Object.values(O[c]).sort((a,b)=>b.m-a.m||a.lab.localeCompare(b.lab,'fr')),tot=rows.reduce((n,r)=>n+r.m,0);
  return `<h5 style="margin:8px 0 2px">${E(c)}</h5>`+tbl(['Libellé','Montant','Détail des opérations'],rows.map(r=>`<tr><td>${E(r.lab)}</td><td class=n>${fmt(r.m)} ${E(c)}</td><td>${opsHtml(r.ops)}</td></tr>`).concat([`<tr><td><b>Total ${E(c)}</b></td><td class=n><b>${fmt(tot)} ${E(c)}</b></td><td></td></tr>`]))}).join('')}
function rk(i){return i===0?'1er':(i+1)+'e'}
function campHtml(){const R=campData(),C=Object.keys(R);
 let h=`<h4>🏕️ Top 3 des contributeurs du Camp Meeting</h4><p class=mut><small>${periodTxt()} · uniquement les contributions enregistrées au compte Camp Meeting, regroupées par église puis par membre, classements séparés par devise.</small></p>`;
 if(!C.length)return h+'<p class=mut>Aucune contribution Camp Meeting enregistrée pour ce périmètre et cette période.</p>';
 C.forEach(c=>{const v=R[c];h+=`<h5 style="margin:8px 0 2px">${E(c)} <small class=mut>— total Camp Meeting : ${fmt(v.total)} ${E(c)}</small></h5>`;
  h+='<b>Églises</b>'+tbl(['Rang','Église','District','Union','Fédération','Montant versé','Contributions'],v.egl.map((o,i)=>{const n=nameOf(o.x.egl),f=info(o.x.egl);return `<tr><td>${rk(i)}</td><td>${E(n)}</td><td>${E(f.district||'—')}</td><td>${E(f.union||'—')}</td><td>${E(f.fed||'—')}</td><td class=n>${fmt(o.m)} ${E(c)}</td><td class=n>${o.n}</td></tr>`}));
  h+='<b>Membres</b>'+tbl(['Rang','Membre','Église','Union','Fédération','Montant versé','Contributions'],v.mem.map((o,i)=>{const f=info(o.x.egl);return `<tr><td>${rk(i)}</td><td>${E(o.x.who)}</td><td>${E(f.nom||'—')}</td><td>${E(f.union||'—')}</td><td>${E(f.fed||'—')}</td><td class=n>${fmt(o.m)} ${E(c)}</td><td class=n>${o.n}</td></tr>`}))});
 return h}
function fondHtml(){const R=fondData(),C=Object.keys(R).sort();
 let h=`<h4>🏛️ Top 3 des églises — fonds de la Fédération</h4><p class=mut><small>${periodTxt()} · source : envois de fonds à la Fédération (module Dépenses / Sorties). Les fonds collectés ne sont jamais comptés comme envoyés ; les envois refusés ou annulés sont exclus ; les promesses ne sont pas des versements.</small></p>`;
 if(!C.length)return h+'<p class=mut>Aucune donnée : aucun fonds collecté ni envoi à la Fédération enregistré pour ce périmètre et cette période.</p>';
 const stCell=s=>`Envoyé : ${fmt(s.envoye)} · Validé (à payer) : ${fmt(s.valide)} · En attente : ${fmt(s.attente)}`;
 C.forEach(c=>{const v=R[c];h+=`<h5 style="margin:8px 0 2px">${E(c)}</h5>`+tbl(['Collecté (compte Camp Meeting)','Enregistré / destiné à la Fédération','En attente de validation','Validé, à payer','Effectivement envoyé','Réception confirmée'],[`<tr><td class=n>${fmt(v.collecte)} ${E(c)}</td><td class=n>${fmt(v.dest)} ${E(c)}</td><td class=n>${fmt(v.attente)} ${E(c)}</td><td class=n>${fmt(v.valide)} ${E(c)}</td><td class=n>${fmt(v.envoye)} ${E(c)}</td><td class=mut>non gérée par le système</td></tr>`]);
  const row=(o,i,sent)=>{const f=info(o.x.egl);return `<tr><td>${rk(i)}</td><td>${E(f.nom)}</td><td>${E(f.district||'—')}</td><td class=n>${fmt(o.m)} ${E(c)}</td><td class=n>${sent?o.st.nEnv:o.st.n}</td><td>${stCell(o.st)}</td></tr>`};
  h+='<b>a) Plus gros contributeurs au fonds destiné à la Fédération</b>'+tbl(['Rang','Église','District','Montant destiné','Versements','Statut des versements'],v.topDest.map((o,i)=>row(o,i,false)));
  h+='<b>b) Plus gros versements effectivement envoyés</b>'+tbl(['Rang','Église','District','Montant envoyé','Versements','Statut des versements'],v.topSent.map((o,i)=>row(o,i,true)))});
 return h+'<p class=mut><small>Le système enregistre l’envoi (état « Archivée ») mais pas un accusé de réception de la Fédération : le classement « envoyé et confirmé » ne peut donc pas être établi de façon fiable et n’est pas simulé.</small></p>'}
function can(k){try{const fs=sess();if(!fs)return true;return !!(window.fedCan&&fedCan(k,'view',fs))}catch(e){return false}}
const tbl=(h,r)=>`<div class=tw><table class=so-t><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.join('')||'<tr><td colspan="'+h.length+'" class=mut>Aucune donnée</td></tr>'}</tbody></table></div>`;
const kpi=(l,v,s)=>`<div><b>${v}</b><small>${l}${s?'<br>'+s:''}</small></div>`;
function css(){if($('soCss'))return;const s=document.createElement('style');s.id='soCss';s.textContent='.so .frk{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:8px 0}.so .frk>div{border:1px solid #dde;border-radius:8px;padding:8px;text-align:center}.so .frk b{display:block;font-size:20px}.so .frk small{color:#666}.so .sof{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}.so .sof label{font-size:12px;display:block}.so-t{width:100%;border-collapse:collapse;font-size:12px}.so-t th,.so-t td{border:1px solid #ccd;padding:4px 6px}.so-t th{background:#eef2f7}.so-t td.n{text-align:right;white-space:nowrap}';document.head.appendChild(s)}
function sel(id,label,opts,v,fn){return `<div><label>${label}</label><select onchange="${fn}">${opts.map(o=>`<option value="${E(o[0])}"${String(o[0])===String(v)?' selected':''}>${E(o[1])}</option>`).join('')}</select></div>`}
function secTable(k,R){R=R||compute();
 if(k==='membres')return `<h4>👥 Effectif des membres (module Membres)</h4>`+tbl(['Catégorie','Nombre'],Object.entries(R.cat).sort().map(([k,v])=>`<tr><td>${E(k)}${k==='Hommes'?' (H)':k==='Femmes'?' (F)':k==='Enfants'?' (E)':''}</td><td class=n>${v}</td></tr>`).concat([`<tr><td><b>Total effectif</b></td><td class=n><b>${R.effectif.length}</b></td></tr>`]));
 if(k==='statuts')return `<h4>🗂️ Statuts (module Secrétariat)</h4>`+tbl(['Statut','Nombre'],Object.entries(R.statuts).sort().map(([k,v])=>`<tr><td>${E(k)}</td><td class=n>${v}</td></tr>`).concat([`<tr><td><b>Transférés (dossiers distincts)</b></td><td class=n><b>${R.transferes}</b></td></tr>`,`<tr><td><b>Radiés</b></td><td class=n><b>${R.radies}</b></td></tr>`,`<tr><td><b>Censurés</b></td><td class=n><b>${R.censures}</b></td></tr>`]));
 if(k==='bapt')return `<h4>✝️ Baptisés (registre Baptême)</h4>`+tbl(['Année','Baptisés'],Object.entries(R.bapParAn).sort().map(([k,v])=>`<tr><td>${E(k)}</td><td class=n>${v}</td></tr>`).concat([`<tr><td><b>Total</b></td><td class=n><b>${R.bap.length}</b></td></tr>`]))+(R.bapSansDate?`<p class=mut><small>${R.bapSansDate} baptême(s) sans date au registre.</small></p>`:'');return ''}
function html(){const R=compute(),f=SO.f,B=baseNames();const emb=!!($('soCard')&&$('soCard').dataset.emb)||SO.embNext;
 const feds=isAdm()||(sess()&&sess().fed==='UCO')?fedNames():uniqBy(B.map(n=>info(n).fed).filter(Boolean));
 const unions=f.fed?unionsOf(f.fed):unionNames().filter(Boolean);
 const dist=uniqBy(B.filter(n=>(!f.fed||Z(info(n).fed)===Z(f.fed))&&(!f.union||Z(info(n).union)===Z(f.union))).map(n=>info(n).district).filter(Boolean)).sort();
 const eg=B.filter(n=>(!f.fed||Z(info(n).fed)===Z(f.fed))&&(!f.union||Z(info(n).union)===Z(f.union))&&(!f.dist||Z(info(n).district)===Z(f.dist))).sort((a,b)=>a.localeCompare(b,'fr'));
 const o=(l,a)=>[['',l]].concat(a.map(x=>[x,x]));
 const fin=can('statistiques')&&(!sess()||(window.fedCan&&(fedCan('rap_tresorier','view',sess())||fedCan('usd_total','view',sess())||fedCan('cdf_total','view',sess()))));
 const adm=!sess()||(window.fedCan&&(fedCan('rap_secretaire','view',sess())||fedCan('membres_total','view',sess())||fedCan('baptises','view',sess())));
 let h=`<div class="so"><div class=sof>${sel('f','Fédération',o('Toutes',feds),f.fed,"statOff.set('fed',this.value)")}${sel('u','Union',o('Toutes',unions),f.union,"statOff.set('union',this.value)")}${sel('d','District',o('Tous',dist),f.dist,"statOff.set('dist',this.value)")}${sel('e','Église',o('Toutes',eg),f.egl,"statOff.set('egl',this.value)")}<div><label>Du</label><input type=date value="${E(f.from)}" onchange="statOff.set('from',this.value)"></div><div><label>Au</label><input type=date value="${E(f.to)}" onchange="statOff.set('to',this.value)"></div></div>`;
 if(show('struct'))h+=`<div class=frk>${kpi('Églises',R.nbEgl)}${kpi('Districts',R.nbDist)}${kpi('Unions',R.nbUnions)}${kpi('Fédérations',R.nbFeds)}${adm?kpi('Membres (effectif)',R.effectif.length)+kpi('Baptisés',R.bap.length,(f.from||f.to)?R.bapNew.length+' sur la période':''):''}</div>`;
 if(adm&&!emb&&show('membres')){h+=`<h4>👥 Effectif des membres (module Membres)</h4>`+tbl(['Catégorie','Nombre'],Object.entries(R.cat).sort().map(([k,v])=>`<tr><td>${E(k)}${k==='Hommes'?' (H)':k==='Femmes'?' (F)':k==='Enfants'?' (E)':''}</td><td class=n>${v}</td></tr>`).concat([`<tr><td><b>Total effectif</b></td><td class=n><b>${R.effectif.length}</b></td></tr>`]));
  }
 if(adm&&!emb&&show('statuts')){h+=`<h4>🗂️ Statuts (module Secrétariat)</h4>`+tbl(['Statut','Nombre'],Object.entries(R.statuts).sort().map(([k,v])=>`<tr><td>${E(k)}</td><td class=n>${v}</td></tr>`).concat([`<tr><td><b>Transférés (dossiers distincts)</b></td><td class=n><b>${R.transferes}</b></td></tr>`,`<tr><td><b>Radiés</b></td><td class=n><b>${R.radies}</b></td></tr>`,`<tr><td><b>Censurés</b></td><td class=n><b>${R.censures}</b></td></tr>`]));
  }
 if(adm&&!emb&&show('bapt')){h+=`<h4>✝️ Baptisés (registre Baptême)</h4>`+tbl(['Année','Baptisés'],Object.entries(R.bapParAn).sort().map(([k,v])=>`<tr><td>${E(k)}</td><td class=n>${v}</td></tr>`).concat([`<tr><td><b>Total</b></td><td class=n><b>${R.bap.length}</b></td></tr>`]))+(R.bapSansDate?`<p class=mut><small>${R.bapSansDate} baptême(s) sans date au registre.</small></p>`:'')}
 if(fin&&show('fin')){const C=Object.keys(R.fin).sort();h+=`<h4>💰 Finances par devise (module Finances)</h4>`+tbl(['Devise','Entrées','Sorties (archivées)','Solde','Sorties en attente (non comptées)','Opérations'],C.map(c=>{const v=R.fin[c];return `<tr><td><b>${E(c)}</b></td><td class=n>${fmt(v.entrees)} ${E(c)}</td><td class=n>${fmt(v.sorties)} ${E(c)}</td><td class=n><b>${fmt(v.entrees-v.sorties)} ${E(c)}</b></td><td class=n>${fmt(v.attente)} ${E(c)}</td><td class=n>${v.nE} / ${v.nS}</td></tr>`}))+'<p class=mut><small>Les devises ne sont jamais additionnées.</small></p>'}
 if(fin){try{if(show('orig'))h+=origHtml();if(show('camp'))h+=campHtml();if(show('fond'))h+=fondHtml()}catch(e){h+='<p class=err>Section financière indisponible : '+E(e.message)+'</p>'}}
 const eg2=scope().sort((a,b)=>a.localeCompare(b,'fr'));
 if(show('struct'))h+=`<h4>⛪ Structures</h4>`+tbl(['Église','District','Fédération','Union'].concat(adm?['Membres','Baptisés']:[]),eg2.map(n=>{const i=info(n);return `<tr><td>${E(n)}</td><td>${E(i.district||'—')}</td><td>${E(i.fed||'—')}</td><td>${E(i.union||'—')}</td>${adm?`<td class=n>${R.effectif.filter(m=>Z(m.egl)===Z(n)).length}</td><td class=n>${R.bap.filter(b=>Z(b.egl||b.eglise)===Z(n)).length}</td>`:''}</tr>`}));
 const check=[];if(adm&&show('struct')){const sum=Object.values(R.cat).reduce((a,b)=>a+b,0);check.push(sum===R.effectif.length?'✅ H + F + E + non renseigné = effectif':'⚠️ catégories ≠ effectif');check.push(R.bap.length===Object.values(R.bapParAn).reduce((a,b)=>a+b,0)?'✅ baptisés par année = total du registre':'⚠️ écart baptisés')}
 h+=`<p class=mut><small>Contrôle de cohérence : ${check.join(' · ')||'—'} · Sources : Membres, Baptême, Secrétariat, Finances, Églises/Districts, Paramètres. Mise à jour automatique à chaque enregistrement.</small></p></div>`;return h}
function mount(){const b=$('soBody');if(b)b.innerHTML=html()}
window.statOff={membersOverview(){const f0=SO.f;try{SO.f={fed:'',union:'',dist:'',egl:'',from:'',to:''};const R=compute();const bd={},bf={},eg=new Set();R.effectif.forEach(m=>{const i=info(m.egl)||{};const d=i.district||'(district non renseigné)',fd=i.fed||'(fédération non renseignée)';eg.add(Z(m.egl));(bd[d]=bd[d]||{n:0,e:new Set(),fed:i.fed||''}).n++;bd[d].e.add(Z(m.egl));(bf[fd]=bf[fd]||{n:0,e:new Set()}).n++;bf[fd].e.add(Z(m.egl))});const L=o=>Object.entries(o).sort((a,b)=>a[0].localeCompare(b[0],'fr')).map(([k,v])=>({nom:k,membres:v.n,eglises:v.e.size,fed:v.fed||''}));return{total:R.effectif.length,eglises:eg.size,districts:L(bd),feds:L(bf)}}catch(e){console.warn(e);return{total:0,eglises:0,districts:[],feds:[]}}finally{SO.f=f0}},secTable(k){const f0=SO.f;try{css();SO.f={fed:'',union:'',dist:'',egl:'',from:'',to:''};return '<div class=so>'+secTable(k)+'</div>'}catch(e){return ''}finally{SO.f=f0}},view(s){SO.sec=s||null;mount()},rights(){return{fin:!!(can('statistiques')&&(!sess()||(window.fedCan&&(fedCan('rap_tresorier','view',sess())||fedCan('usd_total','view',sess())||fedCan('cdf_total','view',sess()))))),adm:!!(!sess()||(window.fedCan&&(fedCan('rap_secretaire','view',sess())||fedCan('membres_total','view',sess())||fedCan('baptises','view',sess()))))}},set(k,v){SO.f[k]=v;if(k==='fed'){SO.f.union=SO.f.union&&unionsOf(v).some(u=>Z(u)===Z(SO.f.union))?SO.f.union:'';SO.f.dist='';SO.f.egl=''}if(k==='union'){SO.f.dist='';SO.f.egl=''}if(k==='dist')SO.f.egl='';mount()},refresh:mount,compute,html,_SO:SO};
function card(emb){css();SO.embNext=!!emb;let b='';try{b=html()}finally{SO.embNext=false}return `<div class=card id=soCard${emb?' data-emb=1':''}><h3>📊 Statistiques officielles — données réelles</h3><div id=soBody>${b}</div></div>`}
/* injection : espace Fédération / UCO (à la place du bloc Top 3), Statistiques financières */
function inject(){try{const out=$('fedOut');if(out&&out.parentNode&&!$('soCard')&&sess()){out.parentNode.insertBefore((()=>{const d=document.createElement('div');d.innerHTML=card();return d.firstChild})(),out)}}catch(e){}}
try{const mo=new MutationObserver(()=>{if(inject.busy)return;inject.busy=1;try{inject()}catch(e){}try{mo.takeRecords()}catch(e){}inject.busy=0});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}
try{const o=V.statsFin;if(typeof o==='function'&&!o.__so){const w=function(){const h=o.apply(this,arguments);SO.sec=null;return card(true)+h};w.__so=1;V.statsFin=w}}catch(e){}
/* mise à jour automatique après chaque enregistrement */
/* actualisation automatique : le panneau se recalcule dès que les données sources changent */
(function(){let last='';const sig=()=>{try{return JSON.stringify([db.membres,db.bapteme,db.entrees,db.sorties,db.archMembres,db.eglises,db.entites,db.entSup,db.camp,db.ecole,db.developpement,db.depCompte]).length+'|'+((db.membres||[]).map(m=>m.statut).join(',')).length+'|'+(db.bapteme||[]).map(b=>b.date).join(',').length+'|'+(db.membres||[]).map(m=>m.egl+m.categorie).join('').length}catch(e){return ''}};
 setInterval(()=>{if(!$('soBody')||document.hidden)return;const a=document.activeElement;if(a&&a.closest&&a.closest('#soBody')&&/INPUT|SELECT/.test(a.tagName))return;const s=sig();if(s!==last){last=s;mount()}},1500)})();
try{const s0=window.save;if(typeof s0==='function'&&!s0.__so){const w=function(){const r=s0.apply(this,arguments);try{clearTimeout(w._t);w._t=setTimeout(mount,250)}catch(e){}return r};w.__so=1;window.save=w}}catch(e){}
})();

