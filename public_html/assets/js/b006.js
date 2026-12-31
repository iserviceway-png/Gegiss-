
(function(){function mk(){const m={},api={getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]},clear:()=>{for(const k in m)delete m[k]},key:i=>Object.keys(m)[i]||null};return new Proxy(api,{get:(t,p)=>p in t?t[p]:(p==='length'?Object.keys(m).length:m[p]),set:(t,p,v)=>{m[p]=String(v);return true},deleteProperty:(t,p)=>{delete m[p];return true}})}
['localStorage','sessionStorage'].forEach(n=>{try{const st=window[n];st.setItem('_t','1');st.removeItem('_t')}catch(e){try{Object.defineProperty(window,n,{value:mk(),configurable:true})}catch(e2){}}})})();
function uiMsg(m){let b=document.getElementById('uiMsg');if(!b){b=document.createElement('div');b.id='uiMsg';b.style.cssText='position:fixed;left:10px;right:10px;top:10px;z-index:100000;display:flex;flex-direction:column;gap:6px;pointer-events:none';document.body.appendChild(b)}
const d=document.createElement('div');d.style.cssText='background:#1b2733;color:#fff;border-radius:10px;padding:10px 14px;box-shadow:0 4px 18px rgba(0,0,0,.3);font-size:15px;pointer-events:auto;max-width:520px;margin:0 auto;width:100%;box-sizing:border-box;border-left:4px solid #e0a82e';d.textContent=String(m);d.onclick=()=>d.remove();b.appendChild(d);setTimeout(()=>d.remove(),8000)}
window.alert=uiMsg;
const ss=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}},sset=(k,v)=>{try{sessionStorage.setItem(k,v)}catch(e){}},sdel=k=>{try{sessionStorage.removeItem(k)}catch(e){}},ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const K='egl_v2',$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),today=()=>new Date().toISOString().slice(0,10),fmt=n=>(+n).toLocaleString('fr-FR',{maximumFractionDigits:2}),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const h=s=>{let a=3735928559,b=1103547991;for(let i=0;i<s.length;i++){let c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
function norm(x){return String(x==null?'':x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'').toLowerCase()}
const DEV=['USD','CDF','EUR'],RL={admin:'Administrateur',pasteur:'Pasteur',secretaire:'Secrétaire',tresorier:'Trésorier(ère)',departement:'Départementaire'};
const MODS=[['accueil','Accueil'],['calendrier','Programme de la semaine'],['enseign','Écouter les enseignements'],['ecole','École du Sabbat'],['developpement','Développement'],['gcv','G.C.V'],['minperso','Ministère Personnel'],['membres','Membres'],['visiteurs','Visiteurs'],['bapteme','Baptême'],['depts','Départements'],['acts','Activités'],['camp','Camp meeting'],['finance','Finance'],['sorties','Dépenses / Sorties'],['secretariat','Secrétariat'],['pubcontent','Site public'],['correspondance','Correspondance inter-églises'],['statsSec','Statistiques secrétariat'],['statsFin','Statistiques finance'],['rapport','Rapport'],['archives','Archives'],['archT','Archives trésorerie'],['contact','Nous écrire'],['biens','Gestion des biens'],['planFed','Plans d’action fédéraux / UCO'],['histo','Historique'],['superadmin','Super administrateur'],['users','Utilisateurs'],['roles','Rôles'],['eglises','Églises'],['params','Paramètres'],['privacy','Politique de confidentialité']];
const ALL=MODS.map(m=>m[0]),DEF={admin:ALL,pasteur:ALL.filter(x=>!['params','histo','users','roles','eglises','privacy','pubcontent'].includes(x)),secretaire:['accueil','biens','membres','visiteurs','bapteme','acts','secretariat','correspondance','statsSec','rapport','archives','contact'],tresorier:['accueil','visiteurs','camp','finance','sorties','statsFin','rapport','archT','contact'],departement:['accueil','depts','acts','contact']};
// Migration des droits du module Développement pour les comptes existants : seuls Admin et Pasteur reçoivent le droit par défaut. Les autres rôles restent soumis à l'attribution explicite dans Utilisateurs/Rôles.
function migrateDeveloppementRights(){try{(db.users||[]).forEach(u=>{if(u.role==='admin'){u.perms=u.perms||[];if(!u.perms.includes('developpement'))u.perms.push('developpement');u.actions=u.actions||{};u.actions.developpement={view:true,add:true,edit:true,delete:true}}});if(typeof me!=='undefined'&&me&&(me.role==='admin')){me.perms=me.perms||[];if(!me.perms.includes('developpement'))me.perms.push('developpement');me.actions=me.actions||{};me.actions.developpement={view:true,add:true,edit:true,delete:true}}}catch(e){console.error(e)}}
const lab=m=>MODS.find(x=>x[0]===m)[1];const GR=[['Général',['accueil','calendrier','enseign','ecole','developpement','gcv','minperso']],['Église',['membres','visiteurs','bapteme','depts','acts','camp']],['Finance',['finance','sorties','archT']],['Secrétariat',['secretariat','pubcontent','correspondance','archives','contact','biens']],['Statistiques',['statsSec','statsFin']],['Analyse',['rapport']],['Administration',['superadmin','histo','users','roles','eglises','params','privacy']]];const IC={accueil:'🏠',calendrier:'🗓️',enseign:'🎧',ecole:'📖',developpement:'🌱',gcv:'🧭',minperso:'🙋',membres:'👥',visiteurs:'🚶',bapteme:'💧',depts:'🏛️',acts:'📅',camp:'⛺',finance:'💰',sorties:'💸',secretariat:'🗂️',pubcontent:'📣',correspondance:'📮',rapport:'📊',statsSec:'📈',statsFin:'📉',archives:'📁',archT:'🧾',contact:'✉️',biens:'🏠',planFed:'🗓️',histo:'🕘',users:'🔑',roles:'🧩',eglises:'🏛️',params:'⚙️',privacy:'📜'},AB={admin:'Admin',pasteur:'Pasteur',secretaire:'Sec',tresorier:'Très.',departement:'Dép.'};
const roleList=()=>{const base=Object.keys(RL).map(k=>({key:k,label:RL[k],perms:DEF[k]})),cst=db.roles||[];return base.map(b=>cst.find(x=>x.key===b.key)||b).concat(cst.filter(x=>!base.some(b=>b.key===x.key)))};
const roleLabel=k=>{if(k==='admin_limite')k='admin';const r=roleList().find(x=>x.key===k);return r?r.label:k};
const roleDefPerms=k=>{const r=roleList().find(x=>x.key===k);return r?r.perms:['accueil']};
const BASE_ROLES=['admin','pasteur','secretaire','tresorier','departement'];
const dflt=()=>({membres:[],bapteme:[],depts:[],acts:[],cultes:[],eg:{},ro:{},rc:{},clot:[],logArch:[],camp:[],entrees:[],sorties:[],docs:[],corr:[],eglises:[],progSem:{},progPas:{},pub:{},ens:[],contact:[],biens:[],plansFed:[],archivesBiens:[],users:[],logs:[],trash:[],transferts:[],ecole:{classes:[],contributions:[],visiteurs:[],rapportsClasses:[],transferts:[]},developpement:{activites:[],transferts:[],archives:[]},set:{msg:'Bienvenue dans l’application de gestion de l’Église locale',logo:'',priv:'Les données des membres sont confidentielles et réservées à la gestion de l’Église.',last:'',gt:['bar']}});
function fixMsg(){if(db.set&&/Billingue Church/i.test(db.set.msg))db.set.msg=db.set.msg.replace(/\s*Billingue Church\s*/i,'').trim()}
let db;try{db=JSON.parse(localStorage.getItem(K))}catch(e){}
if(!db){try{db=JSON.parse(localStorage.getItem(K+'_backup'))}catch(e){}}
db=Object.assign(dflt(),db||{});db.set=Object.assign(dflt().set,db.set);
// Synchronisation Membres ↔ Départements : le département est toujours conservé sur la fiche du membre.
function syncMemberDepartments(){try{
  if(!Array.isArray(db.membres)) db.membres=[]; if(!Array.isArray(db.depts)) db.depts=[];
  db.membres.forEach(m=>{
    if(!m.dept && m.departement) m.dept=m.departement;
    const d=db.depts.find(x=>x.resp===m.nom && (!x.egl || !m.egl || x.egl===m.egl));
    if(d && !m.dept) m.dept=d.nom;
  });
}catch(e){console.error('Synchronisation département membre:',e)}}
syncMemberDepartments();fixMsg();
if(!db.users.length)db.users.push({id:'adm',nom:'Administrateur',login:'admin',pw:h('egl|admin123'),role:'admin',perms:ALL,dept:''});
let me=null,cur='accueil',att=[],pend=null;
// Migration des droits Développement après initialisation réelle de la BDD (après la déclaration de « me »).
try{migrateDeveloppementRights()}catch(e){console.warn('Migration droits Développement:',e)}
const save0L=()=>{db.set.last=new Date().toLocaleString('fr-FR');try{const old=localStorage.getItem(K);if(old){try{const prior=JSON.parse(old);if(prior&&Array.isArray(prior.users)&&Array.isArray(prior.membres))localStorage.setItem(K+'_backup',old)}catch(e){}}const payload=JSON.stringify(db);if(!payload||payload.length<100)throw new Error('Données vides : sauvegarde refusée');localStorage.setItem(K,payload);const check=localStorage.getItem(K);const parsed=check&&JSON.parse(check);if(!parsed||!Array.isArray(parsed.users)||!Array.isArray(parsed.membres))throw new Error('Vérification de sauvegarde impossible');localStorage.setItem(K+'_backup',check);return true}catch(e){console.error('Sauvegarde GEGISS:',e);alert('Sauvegarde non confirmée : '+(e&&e.message||'stockage indisponible')+'. Les données en mémoire restent ouvertes. Exportez une sauvegarde avant de quitter.');return false}};
const save0=()=>window.DataVault?DataVault.persist():save0L();
const save=()=>{try{window.DataVault&&DataVault.beforeSave()}catch(e){console.warn('DV',e)}try{window.GS&&GS.beforeSave()}catch(e){console.warn('GS',e)}const r=save0();try{window.GS&&GS.afterSave()}catch(e){}return r};window.save=save;
function brandize(m){try{if(!m)return m;const B=[[/^(SM-|GT-|Galaxy)/i,'Samsung'],[/^(Redmi|POCO|Mi |M\d{4}|2\d{6,}[A-Z]*$)/i,'Xiaomi'],[/^(CPH|OPPO)/i,'Oppo'],[/^(RMX|realme)/i,'Realme'],[/^V\d{4}|^vivo/i,'Vivo'],[/^(TECNO|Tecno)/,'Tecno'],[/^(Infinix|X\d{3,4})/i,'Infinix'],[/^itel/i,'itel'],[/^(moto|XT\d)/i,'Motorola'],[/^(HUAWEI|[A-Z]{3}-[A-Z]?L\d\d|[A-Z]{3}-AL\d\d)/i,'Huawei'],[/^(Pixel)/i,'Google'],[/^(Nokia|TA-\d)/i,'Nokia'],[/^(ONEPLUS|[A-Z]{2}\d{4}$)/i,'OnePlus']];for(const[r,b]of B)if(r.test(m))return new RegExp('^'+b,'i').test(m)?m:b+' '+m;return m}catch(e){return m}}
function devLabel(){try{const ua=navigator.userAgent||'',am=ua.match(/Android[^;]*;\s*([^;)]+?)(?:\sBuild|[;)])/);let m=window._devModel||(am&&am[1].trim()!=='K'?am[1].trim():'');if(!m)m=/iPhone/.test(ua)?'Apple iPhone':/iPad/.test(ua)?'Apple iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'PC Windows':/Macintosh/.test(ua)?'Mac':/CrOS/.test(ua)?'Chromebook':/Linux/.test(ua)?'PC Linux':'Appareil inconnu';const br=/Edg\//.test(ua)?'Edge':/OPR\//.test(ua)?'Opera':/Firefox\//.test(ua)?'Firefox':/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'navigateur',os=((ua.match(/Android [\d.]+/)||ua.match(/iPhone OS [\d_]+/)||ua.match(/Windows NT [\d.]+/)||ua.match(/Mac OS X [\d_.]+/)||[''])[0]).replace(/_/g,'.');return brandize(m)+' ('+(os?os+', ':'')+br+')'}catch(e){return'Appareil inconnu'}}
try{navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues(['model']).then(v=>{window._devModel=v.model||''}).catch(()=>{})}catch(e){}
const log=(a,u,r)=>{db.logs.unshift({ts:Date.now(),t:new Date().toLocaleString('fr-FR'),u:u||(me?me.nom:'—'),r:r||(me?roleLabel(me.role):''),a,d:devLabel()});if(db.logs.length>1500){const ov=db.logs.splice(1500);(db.logArch=db.logArch||[]).push(...ov.map(l=>[l.t,l.u,l.r,l.a]))}};
const canBase=m=>m==='accueil'||m==='calendrier'||me.role==='admin'||((m!=='camp'||['pasteur','tresorier'].includes(me.role))&&(me.perms||[]).includes(m));
function initActions(u){u.actions=u.actions||{};ALL.forEach(m=>{if(!u.actions[m]){const v=((u.perms||[]).includes(m)||u.role==='admin');u.actions[m]={view:v,add:v,edit:v,delete:v};}else ['view','add','edit','delete'].forEach(a=>{u.actions[m][a]=!!u.actions[m][a]});});return u.actions}
/* administrateur limité : un bouton réservé à l'administrateur suit le droit accordé sur le module */
function GL(m,a){try{return !!(me&&me.role==='admin_limite'&&[].concat(m).some(k=>canAct(k,a||'edit')))}catch(e){return false}}
function can(m){if(m==='superadmin')return !!(me&&me.sup);if(me.role==='admin')return true;initActions(me);return !!me.actions?.[m]?.view}
function canAct(m,a){if(me.role==='admin')return true;initActions(me);return !!me.actions?.[m]?.[a]}
function denyAction(m,a){return alert('⛔ Action refusée : le droit « '+({view:'consulter',add:'ajouter',edit:'modifier',delete:'supprimer'}[a]||a)+' » n’est pas accordé pour « '+lab(m)+' ». Contactez l’administrateur.')}const myEgl=()=>me&&me.role==='admin'?(localStorage.getItem('adm_egl')||null):((me&&me.eglise)||db.eg.nom||'');const own=l=>{const e=myEgl(),z=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();return e?l.filter(x=>!x.egl||z(x.egl)===z(e)):l};
const curEgl=()=>myEgl()||db.eg.nom||'';
function knownEglises(){const s=new Set();db.users.forEach(x=>{if(x.eglise)s.add(x.eglise)});[...db.membres,...db.depts,...db.acts,...db.entrees,...db.sorties,...db.camp,...db.docs,...(db.ens||[])].forEach(x=>{if(x.egl)s.add(x.egl)});(db.corr||[]).forEach(x=>{if(x.de)s.add(x.de);if(x.a)s.add(x.a)});if(db.eg.nom)s.add(db.eg.nom);try{(window.__srvChurchNames||[]).forEach(n=>{if(n)s.add(n)})}catch(e){}return[...s].filter(Boolean).sort()}
function allEglises(){const cur=me.role==='admin'?'':curEgl();return knownEglises().filter(e=>e!==cur)}
function setAdmEgl(v){if(v)lset('adm_egl',v);else{try{localStorage.removeItem('adm_egl')}catch(e){}}rl()}
const isT=()=>(['admin','tresorier'].includes(me.role)||GL(['finance', 'sorties'],'edit')),isP=()=>(['admin','pasteur'].includes(me.role)||GL(['sorties', 'secretariat'],'edit'))||!!me.canValidate,isS=()=>(['admin','secretaire'].includes(me.role)||GL(['secretariat'],'edit'));
function seenK(){return 'egl_seen_'+me.id}
function markSeen(k,ts){let s={};try{s=JSON.parse(localStorage.getItem(seenK())||'{}')}catch(e){}s[k]=Math.max(s[k]||0,ts);localStorage.setItem(seenK(),JSON.stringify(s))}
function toast(icon,title,body,onclick){const d=document.createElement('div');d.className='tst';d.innerHTML=`<div class=row><b>${icon} ${esc(title)}</b><span onclick="event.stopPropagation();this.parentElement.parentElement.remove()">✕</span></div><small>${esc(body)}</small>`;d.onclick=onclick;document.body.appendChild(d);setTimeout(()=>d.remove(),7000)}
function checkNotifs(){if(!me)return;let seen={};try{seen=JSON.parse(localStorage.getItem(seenK())||'{}')}catch(e){}ensNotif(seen);ensNewNotif();corrNotif(seen);
if(can('contact')){const base=(db.contact||[]).filter(x=>!x.pub&&x.sujet!=='Message du site public'&&x.par!==me.nom&&((me.role==='admin'&&me.sup)||!myEgl()||ensNorm(x.egl)===ensNorm(myEgl())));const l=base.filter(x=>(x.ts||0)>(seen.contact||0));if(l.length){const x=l[l.length-1];toast('💬','Nouveau message : '+esc(x.pers||x.par||''),(x.sujet||x.msg||'').slice(0,60),()=>{ctChat(ctThreadKey(x))})}}
if(isS()){const l=own(db.docs).filter(x=>x.dep&&x.st==='Créé'&&(x.ts||0)>(seen.docs||0)&&x.dep!==me.nom);if(l.length){const x=l[l.length-1];toast('📨','Document reçu : '+esc(x.mb||x.dep),(x.objet||'').slice(0,60),()=>{markSeen('docs',x.ts);go('secretariat')})}markSeen('docs',db.docs.reduce((n,x)=>Math.max(n,x.dep?x.ts||0:0),seen.docs||0))}}
/* ===== Écouter les enseignements ===== */
let ensK=null;
const ENS_IMP=[['joie','😄','Joie'],['emotion','🥹','Émotion'],['bon','👍','Bon'],['mauvais','👎','Mauvais']];
const ensUrl=s=>/^https?:\/\/\S+$/i.test(s||'')?s:'';
function ensSync(){try{const x=JSON.parse(localStorage.getItem(K));if(x&&Array.isArray(x.ens))db.ens=x.ens}catch(e){}if(!Array.isArray(db.ens))db.ens=[]}
function ensRe(){const y=scrollY;$('main').innerHTML=ensView();scrollTo(0,y)}
function ensOpen(k){ensK=k;$('main').innerHTML=ensView();scrollTo(0,0)}
function ensCnt(e,k){return Object.values(e.votes||{}).filter(x=>x.k===k).length}
function ensVerdict(e){const t=Object.keys(e.votes||{}).length;if(!t)return['Aucune impression',''];const p=Math.round((ensCnt(e,'joie')+ensCnt(e,'emotion')+ensCnt(e,'bon'))*100/t);return[p>=70?'✅ Aimé':p>=40?'🟡 Mitigé':'❌ Peu aimé',p+' % positif']}
function ensView(){ensSync();const L=ensMine().filter(x=>!ensK||x.cat===ensK).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0)),pub=canAct('enseign','add');
setTimeout(ensHydrate,0);return ensHint()+ensAdmCard(db.ens)+`<div class=card><div class=row><h3 style="margin:0">🎧 Écouter les enseignements</h3>${pub?'<div><button class=pri onclick="ensForm()">+ Publier un enseignement</button> <button onclick="ensForm();$(\'f_file\').click()">📎 Importer un audio</button> <button onclick="ensDiag()">🔧 Vérifier</button></div>':''}</div><div style="margin-top:8px"><button class="chip" onclick="ensOpen(null)" style="cursor:pointer${!ensK?';background:#fff4dc;border-color:var(--acc)':''}">Toutes</button>${PUBCATS.map(([k,ic,l])=>`<button class="chip" onclick="ensOpen('${k}')" style="cursor:pointer${ensK===k?';background:#fff4dc;border-color:var(--acc)':''}">${ic} ${l}</button>`).join('')}</div></div>
<div class=card><div class=tw><table><tr><th>Date</th><th>Rubrique</th><th>Thèmes</th><th>Animateur</th><th>Suivre via YouTube</th><th>Vos impressions</th></tr>${L.length?L.map(ensRow).join(''):`<tr><td colspan=6 class=mut>Aucun enseignement publié pour « ${esc(myEgl()||'toutes les églises')} » sur cet appareil.</td></tr>`}</table></div></div>${ensXchg()}`}
function ensRow(e){const mine=((e.votes||{})[ensUid()]||{}).k,src=e.data||e.url,yt=ensUrl(e.yt),c=PUBCATS.find(x=>x[0]===e.cat)||['','','—'];
return `<tr style="vertical-align:top"><td style="white-space:nowrap">${esc(e.date||'')}</td><td>${c[1]} ${esc(c[2])}${me&&!myEgl()&&e.egl?`<br><small class=mut>${esc(e.egl)}</small>`:''}</td>
<td style="min-width:210px"><b>${esc(e.titre||e.nom||'Enseignement')}</b>${(src||e.aid)?`<audio controls preload=none data-aid="${e.aid||''}" data-nom="${esc(e.nom||'')}" style="width:100%;max-width:260px;display:block;margin:4px 0"${e.aid?'':` src="${esc(src)}"`}></audio><small class=err data-note style="display:none">Ce format ne se lit pas dans ce navigateur, mais vous pouvez le télécharger.</small>`:''}<small class=mut>${esc(e.nom||'')}</small>${e.tmp?'<br><small class=err>⚠️ Audio temporaire (stockage bloqué) : perdu à la fermeture de la page</small>':''}<div style="margin-top:4px">${(src||e.aid)?`<button onclick="ensDl('${e.id}')">⬇ Télécharger</button> `:''}<small class=mut>Téléchargé ${e.dl||0} fois</small> ${me&&canAct('enseign','edit')?`<button onclick="ensForm('${e.id}')" title="Modifier">✏️</button>`:''}${me&&canAct('enseign','delete')?` <button class=ko onclick="ensDel('${e.id}')" title="Supprimer">🗑</button>`:''}</div></td>
<td>${esc(e.anim||'—')}</td><td>${yt?`<a class=chip href="${esc(yt)}" target=_blank rel=noopener>▶ YouTube</a>`:'<small class=mut>—</small>'}</td>
<td><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;min-width:150px">${ENS_IMP.map(([k,ic,l])=>`<button onclick="ensVote('${e.id}','${k}')" title="${l}" style="padding:4px;text-align:center;${mine===k?'background:#fff4dc;border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)':''}"><span style="font-size:22px">${ic}</span><br><small>${l} · <b>${ensCnt(e,k)}</b></small></button>`).join('')}</div></td></tr>`}
function ensUid(){if(me)return me.id;let v=ls('egl_vid');if(!v){v='v_'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);lset('egl_vid',v)}return v}
function ensAfter(){const y=scrollY;if(me)ensRe();else pubCat(window._pc.eg,window._pc.k);scrollTo(0,y)}
function ensVote(id,k){ensSync();const e=db.ens.find(x=>x.id===id);if(!e)return;e.votes=e.votes||{};const u=ensUid(),o=e.votes[u];if(o&&o.k===k){delete e.votes[u]}else{e.votes[u]={k,nom:me?me.nom:'Visiteur',role:me?roleLabel(me.role):'Visiteur',ts:Date.now()};const I=ENS_IMP.find(x=>x[0]===k);toast(I[1],'Merci pour votre impression',I[2],()=>{})}save();ensAfter()}
const ensDb=()=>new Promise((ok,ko)=>{try{const r=indexedDB.open('egl_audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(e){ko(e)}});
const ensTx=(m,f)=>ensDb().then(d=>new Promise((ok,ko)=>{const t=d.transaction('a',m),q=f(t.objectStore('a'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error)}));
const ensMem={};
const ensPut=async(id,bl)=>{await ensTx('readwrite',o=>o.put(bl,id));delete ensMem[id]},ensGet=async id=>ensMem[id]||ensTx('readonly',o=>o.get(id)),ensDelA=id=>{delete ensMem[id];return ensTx('readwrite',o=>o.delete(id))};
const ensUrls={};
const ENS_MIME={mp3:'audio/mpeg',m4a:'audio/mp4',m4b:'audio/mp4',mp4:'audio/mp4',aac:'audio/aac',wav:'audio/wav',wave:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',webm:'audio/webm',weba:'audio/webm',flac:'audio/flac',amr:'audio/amr','3gp':'audio/3gpp',aif:'audio/aiff',aiff:'audio/aiff'};
function ensFixBlob(bl,nom){const ext=((nom||'').split('.').pop()||'').toLowerCase(),m=ENS_MIME[ext];if(!m||bl.type===m)return bl;return bl.slice(0,bl.size,m)}
async function ensHydrate(){for(const a of document.querySelectorAll('audio[data-aid]')){const id=a.dataset.aid,nt=a.nextElementSibling,note=t=>{if(nt&&nt.dataset&&nt.dataset.note!==undefined){nt.textContent=t;nt.style.display='block'}};
a.onerror=async()=>{if(!a.dataset.fb&&a._bl){a.dataset.fb=1;try{a.src=await ensDU(a._bl);return}catch(e){}}note(a.error&&a.error.code===4?'Ce format ne se lit pas dans ce navigateur. Cliquez sur « Télécharger » pour l’écouter avec une autre application.':'Lecture impossible. Essayez « Télécharger ».')};
if(!id||a.getAttribute('src'))continue;try{const bl=await ensGet(id);if(bl){a._bl=ensFixBlob(bl,a.dataset.nom);a.preload='metadata';a.src=ensUrls[id]||(ensUrls[id]=URL.createObjectURL(a._bl))}else note('Audio introuvable sur cet appareil (publié depuis un autre appareil, ou stockage bloqué). Importez le fichier d’échange de l’admin ou ouvrez « 🔧 Vérifier ».')}catch(e){note('Stockage audio inaccessible sur ce navigateur.')}}}
async function ensMigrate(){ensSync();const done=[];for(const e of db.ens.slice()){if(e.data&&!e.aid){try{const bl=ensDU2Blob(e.data);await ensPut(e.id,bl);done.push([e.id,bl.size,bl.type])}catch(x){}}}
if(!done.length)return;ensSync();done.forEach(([id,sz,ty])=>{const e=db.ens.find(x=>x.id===id);if(e){e.aid=id;e.data='';e.size=sz;e.mime=ty}});save()}
async function ensDl(id){ensSync();const e=db.ens.find(x=>x.id===id);if(!e)return;let href=e.data||e.url,tmp=0;if(e.aid){try{const bl=await ensGet(e.aid);if(!bl)return toast('⚠️','Audio indisponible','Le fichier n’est pas sur cet appareil',()=>{});href=URL.createObjectURL(bl);tmp=1}catch(x){return toast('⚠️','Audio indisponible','',()=>{})}}
if(!href)return toast('⚠️','Aucun fichier audio à télécharger','',()=>{});e.dl=(e.dl||0)+1;save();const a=document.createElement('a');a.href=href;a.download=e.nom||'enseignement';if(!tmp){a.target='_blank';a.rel='noopener'}document.body.appendChild(a);a.click();a.remove();if(tmp)setTimeout(()=>URL.revokeObjectURL(href),4000);ensAfter()}
function ensAsk(msg){return new Promise(ok=>{const d=document.createElement('div');d.id='ensMod';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px';d.innerHTML='<div style="background:#fff;color:#1b2733;border-radius:14px;padding:18px;max-width:340px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.3)"><p style="margin:0 0 14px;font-size:16px;line-height:1.4"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button id=ensNo>Annuler</button><button id=ensYes class=ko>Confirmer</button></div></div>';d.querySelector('p').textContent=msg;document.body.appendChild(d);const end=v=>{d.remove();ok(v)};d.querySelector('#ensNo').onclick=()=>end(false);d.querySelector('#ensYes').onclick=()=>end(true)})}
async function ensDel(id){if(!canAct('enseign','delete'))return denyAction('enseign','delete');if(!(await ensAsk('Supprimer cet enseignement et ses impressions ?')))return;ensSync();const e=db.ens.find(x=>x.id===id);db.ens=db.ens.filter(x=>x.id!==id);if(e&&e.aid){ensDelA(e.aid).catch(()=>{});delete ensUrls[e.aid]}log('Enseignement supprimé : '+(e?e.nom:''));save();if($('dgTbl'))ensDiag();else ensRe()}
let ensD=null,ensR=null;
function ensRecStop(drop){const r=ensR;if(!r)return;ensR=null;clearInterval(r.tm);r.drop=!!drop;try{if(r.mr.state!=='inactive')r.mr.stop()}catch(e){}try{r.st.getTracks().forEach(t=>t.stop())}catch(e){}}
function ensForm(eid){if(eid){if(!canAct('enseign','edit'))return denyAction('enseign','edit')}else{if(!canAct('enseign','add'))return denyAction('enseign','add')}ensRecStop(1);ensD=null;ensSync();window._ensEdit=eid||null;const E=eid?db.ens.find(x=>x.id===eid):null;$('main').innerHTML=`<div class=card><h3>${E?'✏️ Modifier l’enseignement':'+ Publier un enseignement'}</h3>
${me.role==='admin'?`<label>Église destinataire</label><select id=f_eg>${[...new Set([E?E.egl:curEgl(),curEgl(),...knownEglises()].filter(Boolean))].map(g=>`<option${g===(E?E.egl:curEgl())?' selected':''}>${esc(g)}</option>`).join('')}</select><p class=mut style="margin:2px 0"><small>Seuls les utilisateurs de cette église verront cet enseignement.</small></p>`:`<p class=mut>Église : <b>${esc(curEgl())}</b></p>`}<label>Rubrique</label><select id=f_ec>${PUBCATS.map(([k,ic,l])=>`<option value=${k}${(E?E.cat:ensK)===k?' selected':''}>${ic} ${l}</option>`).join('')}</select>
<label>Date de publication</label><input type=date id=f_ed value="${E?E.date:today()}">
<label>Thème</label><input id=f_et placeholder="ex. La foi qui sauve" value="${esc(E?E.titre:'')}">
<label>Animateur</label><input id=f_ea value="${esc(E?E.anim:me.nom)}">
<label>Audio</label>
<div class=row style="justify-content:flex-start"><button onclick="$('f_file').click()">📎 Joindre un fichier audio</button><input type=file id=f_file style="display:none" onchange="ensAttach(this)"><button id=f_rb onclick="ensRec()">🎙️ Enregistrer l’audio</button></div>
<p class=mut style="margin:4px 0"><small>Tous les formats sont acceptés (mp3, m4a, wav, aac, ogg, opus, flac, amr, wma, mp4…). Choisissez un seul fichier.</small></p>
<p id=f_rs class=mut style="margin:6px 0">${E&&(E.aid||E.data||E.url)?'🎵 Audio actuel conservé : '+esc(E.nom||'')+' (joignez ou enregistrez un autre audio pour le remplacer)':''}</p><div id=f_rp></div>
<label>Nom du fichier audio</label><input id=f_en placeholder="rempli automatiquement" value="${esc(E?E.nom:'')}"${E?' data-auto=1':''}>
<label>Lien du fichier audio (facultatif)</label><input id=f_eu placeholder="https://…" value="${esc(E?E.url:'')}">
<label>Lien YouTube (facultatif)</label><input id=f_ey placeholder="https://youtube.com/…" value="${esc(E?E.yt:'')}">
${(me.role==='admin'||GL(['enseign'],'edit'))?`<label>Téléchargement par les utilisateurs (audio et autres fichiers)</label><select id=f_dlok><option value=1${!E||E.dlOk!==false?' selected':''}>🔓 Téléchargement autorisé</option><option value=0${E&&E.dlOk===false?' selected':''}>🔒 Téléchargement non autorisé</option></select><p class=mut style="margin:2px 0"><small>Seul l’administrateur décide. L’écoute en ligne reste toujours possible.</small></p>`:''}<p><button class=ok id=f_pb onclick="ensSave()">${E?'💾 Enregistrer les modifications':'✅ Publier pour les utilisateurs'}</button> <button onclick="ensRecStop(1);ensRe()">Annuler</button></p><p id=f_eerr class=err></p></div>`}
const ENS_MAX=157286400,ENS_EXT=/\.(mp3|m4a|m4b|aac|wav|wave|ogg|oga|opus|flac|amr|awb|wma|webm|weba|3gp|3ga|mp4|mka|aif|aiff|mid|midi|ac3|caf)$/i;
function ensPrev(bl,nom,msg){ensD={blob:bl,nom};const en=$('f_en');if(!en.value||en.dataset.auto){en.value=nom;en.dataset.auto=1}if(ensD.u)URL.revokeObjectURL(ensD.u);ensD.u=URL.createObjectURL(ensFixBlob(bl,nom));$('f_rp').innerHTML=`<audio controls style="width:100%" src="${SU(ensD.u)}"></audio>`;const au=$('f_rp').querySelector('audio');au.onerror=async()=>{if(!au.dataset.fb){au.dataset.fb=1;try{au.src=await ensDU(bl)}catch(e){}}};$('f_rs').textContent=msg}
async function ensAttach(el){const f=el.files[0];if(!f)return;const er=$('f_eerr');er.textContent='';
const t=f.type||'';
if(/^(image|text)\//.test(t)||/pdf|zip|msword|officedocument|json|javascript|html/.test(t)&&!ENS_EXT.test(f.name)){el.value='';return er.textContent='Ce fichier n’est pas un audio ('+t+'). Choisissez un fichier audio.'}
if(f.size>ENS_MAX){el.value='';return er.textContent='Fichier trop lourd (150 Mo max). Collez plutôt son lien.'}
if(!f.size){el.value='';return er.textContent='Ce fichier est vide (0 octet). S’il est sur Google Drive ou iCloud, téléchargez-le d’abord sur le téléphone puis rejoignez-le.'}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
let bl=f;if(f.size<=104857600){try{bl=new File([await f.arrayBuffer()],f.name,{type:f.type||''})}catch(e){if(e&&e.name==='NotReadableError'||e&&e.name==='NotFoundError'||e&&e.name==='SecurityError')return er.textContent='Lecture du fichier impossible ('+e.name+'). S’il est sur Google Drive, iCloud ou une carte mémoire, copiez-le d’abord dans le téléphone puis rejoignez-le.';bl=f}}
ensPrev(bl,f.name,'📎 Fichier choisi : '+f.name+' ('+(f.size>1048576?(f.size/1048576).toFixed(1)+' Mo':Math.max(1,Math.round(f.size/1024))+' Ko')+')')}
async function ensRec(){const er=m=>{$('f_eerr').textContent=m};
if(ensR){ensRecStop();return}
if(!navigator.mediaDevices||!window.MediaRecorder)return er('Enregistrement non pris en charge par ce navigateur. Utilisez « Joindre un fichier audio ».');
let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return er('Micro inaccessible ici. Utilisez « Joindre un fichier audio » (enregistrez d’abord avec l’application Dictaphone du téléphone).')}
er('');const types=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'],mt=types.find(t=>MediaRecorder.isTypeSupported(t))||'';
let mr;try{mr=new MediaRecorder(st,Object.assign({audioBitsPerSecond:32000},mt?{mimeType:mt}:{}))}catch(e){st.getTracks().forEach(t=>t.stop());return er('Enregistrement impossible sur ce navigateur.')}
const ch=[],r=ensR={mr,st,t0:Date.now()};
mr.ondataavailable=ev=>{if(ev.data&&ev.data.size)ch.push(ev.data)};
mr.onstop=()=>{if(r.drop||!$('f_rp'))return;const bl=new Blob(ch,{type:mr.mimeType||mt||'audio/webm'}),ext=/mp4/.test(bl.type)?'m4a':/ogg/.test(bl.type)?'ogg':'webm';$('f_rb').textContent='🎙️ Enregistrer l’audio';const n=new Date();ensPrev(bl,'enregistrement-'+today()+'-'+String(n.getHours()).padStart(2,'0')+String(n.getMinutes()).padStart(2,'0')+'.'+ext,'🎙️ Enregistrement terminé ('+(bl.size>1048576?(bl.size/1048576).toFixed(1)+' Mo':Math.max(1,Math.round(bl.size/1024))+' Ko')+')')};
mr.start(1000);$('f_rb').textContent='⏹ Arrêter l’enregistrement';
r.tm=setInterval(()=>{if(!$('f_rs')){ensRecStop(1);return}const t=Math.round((Date.now()-r.t0)/1000);$('f_rs').innerHTML='<span class=pulse></span>Enregistrement… '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(t>=7200)ensRecStop()},500)}
const ensDU=bl=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(bl)});
async function ensSave(){const eid0=window._ensEdit;if(eid0? !canAct('enseign','edit') : !canAct('enseign','add'))return denyAction('enseign',eid0?'edit':'add');ensRecStop();const er=m=>{$('f_eerr').textContent=m},tit=$('f_et').value.trim(),ru=$('f_eu').value.trim(),ry=$('f_ey').value.trim(),u=ensUrl(ru),y=ensUrl(ry);
if(!tit)return er('Indiquez le thème.');if(ru&&!u)return er('Lien audio invalide (il doit commencer par http).');if(ry&&!y)return er('Lien YouTube invalide (il doit commencer par http).');
if(!ensD&&!window._ensDoc&&!u&&!y&&!(window._ensEdit&&db.ens.some(x=>x.id===window._ensEdit&&(x.aid||x.data||x.url||x.yt))))return er('Joignez ou enregistrez un audio, ou collez un lien.');
const bt=$('f_pb');bt.disabled=true;er('Publication en cours…');const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);let aid='',data='',size=0,mime='';
let tmp=false,why='';
if(ensD){size=ensD.blob.size;mime=ensD.blob.type||'';try{await ensPut(id,ensD.blob);aid=id}catch(x){why=(x&&x.name)||'erreur';if(size<=1572864){try{data=await ensDU(ensD.blob)}catch(y2){}}if(!data){ensMem[id]=ensD.blob;aid=id;tmp=true}}}
const eid=window._ensEdit;if(eid){ensSync();const E=db.ens.find(x=>x.id===eid);if(E){if(ensD){if(E.aid&&E.aid!==aid)ensDelA(E.aid).catch(()=>{});E.aid=aid;E.data=data;E.size=size;E.mime=mime;E.tmp=tmp}
E.cat=$('f_ec').value;E.titre=tit;E.anim=$('f_ea').value.trim();E.date=$('f_ed').value||E.date;E.nom=$('f_en').value.trim()||(ensD?ensD.nom:E.nom);E.url=u;E.yt=y;if($('f_eg'))E.egl=$('f_eg').value;if($('f_dlok'))E.dlOk=$('f_dlok').value!=='0';
log('Enseignement modifié : '+tit);save();if(ensD&&ensD.u)URL.revokeObjectURL(ensD.u);ensD=null;window._ensEdit=null;ensK=E.cat;toast('✅','Modifications enregistrées',tit,()=>{});return ensRe()}}
ensSync();const cat=$('f_ec').value;db.ens.push({id,egl:($('f_eg')?$('f_eg').value:curEgl()),cat,titre:tit,anim:$('f_ea').value.trim(),date:$('f_ed').value||today(),nom:$('f_en').value.trim()||(ensD?ensD.nom:''),url:u,yt:y,aid,data,size,mime,tmp,dl:0,dlOk:($('f_dlok')?$('f_dlok').value!=='0':true),votes:{},ts:Date.now(),par:me.nom});
log('Enseignement publié : '+tit);save();let okS=false;try{okS=JSON.parse(localStorage.getItem(K)).ens.some(y=>y.id===id)}catch(x){}if(!okS){db.ens=db.ens.filter(x=>x.id!==id);if(aid)ensDelA(aid).catch(()=>{});bt.disabled=false;return er('⚠ Publication NON enregistrée : la mémoire du navigateur est pleine. Supprimez d’anciens enseignements (🔧 Vérifier) puis réessayez.')}if(ensD&&ensD.u)URL.revokeObjectURL(ensD.u);ensD=null;ensK=cat;toast('✅','Enseignement publié','Visible par les utilisateurs de '+(db.ens[db.ens.length-1].egl||'l’église'),()=>{});if(tmp)uiMsg('⚠️ Ce navigateur bloque l’enregistrement des fichiers ('+why+'). Cet audio reste disponible seulement jusqu’à la fermeture de la page. Ouvrez le fichier HTML directement dans Chrome (pas depuis un aperçu) ou collez un lien audio.');ensRe()}
function ensChurches(){const l=new Set(knownEglises());db.ens.forEach(x=>{if(x.egl)l.add(x.egl)});if(curEgl())l.add(curEgl());return[...l].sort()}
const ensSz=n=>n>1048576?(n/1048576).toFixed(1)+' Mo':Math.max(1,Math.round(n/1024))+' Ko';
function ensDiag(){if(!can('pubcontent'))return;const adm=me.role==='admin';ensSync();const LL=adm?db.ens:own(db.ens),E=ensChurches(),eo=v=>E.map(g=>`<option${g===v?' selected':''}>${esc(g)}</option>`).join(''),co=v=>PUBCATS.map(([k,ic,l])=>`<option value=${k}${k===v?' selected':''}>${ic} ${l}</option>`).join('');
$('main').innerHTML=`<div class=card id=dgTbl><div class=row><h3 style="margin:0">🔧 Vérifier les enseignements</h3><div><button class=ko onclick="ensWipe()">🗑 Tout effacer</button> <button onclick="ensRe()">↩ Retour</button></div></div><p class=mut>Tout ce qui est enregistré sur cet appareil, toutes églises confondues. Corrigez l’église ou la rubrique si besoin, puis cliquez 💾.</p>
<div class=tw><table><tr><th>Enseignement</th><th>Église</th><th>Rubrique</th><th>Audio</th><th></th></tr>${LL.length?LL.map(e=>`<tr data-id="${e.id}" style="vertical-align:top"><td><b>${esc(e.titre||e.nom||'—')}</b><br><small class=mut>${esc(e.date||'')} · ${esc(e.anim||'')}<br>${esc(e.nom||'')}</small></td><td><select class=dg-e${adm?'':' disabled'}>${eo(e.egl||'')}</select></td><td><select class=dg-c>${co(e.cat)}</select></td><td id="dst_${e.id}" class=mut><small>…</small></td><td style="white-space:nowrap"><button class=ok onclick="ensDgSave('${e.id}')">💾</button> <button class=ko onclick="ensDel('${e.id}')">🗑</button></td></tr>`).join(''):'<tr><td colspan=5 class=mut>Aucun enseignement enregistré sur cet appareil.</td></tr>'}</table></div></div><div class=card id=dgOrph style="display:none"></div>`;
LL.forEach(e=>{const c=$('dst_'+e.id);if(!c)return;if(e.aid)ensGet(e.aid).then(bl=>{c.innerHTML=bl?`<small>✅ Sur cet appareil (${ensSz(bl.size)})</small>`:'<small class=err>❌ Fichier absent de cet appareil</small>'}).catch(()=>{c.innerHTML='<small class=err>❌ Stockage inaccessible</small>'});else c.innerHTML=e.data?'<small>✅ Ancien format</small>':e.url?'<small>🔗 Lien externe</small>':'<small class=mut>Aucun audio (YouTube seul)</small>'});
(adm?ensTx('readonly',o=>o.getAllKeys()):Promise.resolve([])).then(async ks=>{const used=new Set(db.ens.map(x=>x.aid).filter(Boolean)),orph=(ks||[]).filter(k=>!used.has(k));if(!orph.length)return;const box=$('dgOrph');if(!box)return;let h='';for(const k of orph){const bl=await ensGet(k);if(!bl)continue;h+=`<tr data-k="${esc(k)}"><td><b>${esc(bl.name||'Audio sans titre')}</b><br><small class=mut>${ensSz(bl.size)}</small></td><td><select class=dg-e>${eo(curEgl())}</select></td><td><select class=dg-c>${co('predication')}</select></td><td><button class=pri onclick="ensRecover('${esc(k)}')">Récupérer</button> <button class=ko onclick="ensOrphDel('${esc(k)}')">🗑</button></td></tr>`}
if(h){box.style.display='block';box.innerHTML=`<h3>🛟 Audios retrouvés non publiés</h3><p class=mut>Ces fichiers sont sur l’appareil mais n’apparaissent dans aucun enseignement. Choisissez l’église et la rubrique, puis « Récupérer ».</p><div class=tw><table><tr><th>Fichier</th><th>Église</th><th>Rubrique</th><th></th></tr>${h}</table></div>`}}).catch(()=>{})}
function ensDgSave(id){ensSync();const e=db.ens.find(x=>x.id===id),tr=document.querySelector('tr[data-id="'+id+'"]');if(!e||!tr)return;e.egl=tr.querySelector('.dg-e').value;e.cat=tr.querySelector('.dg-c').value;log('Enseignement corrigé : '+(e.titre||e.nom));save();toast('✅','Enregistré',(e.titre||e.nom||'')+' → '+e.egl,()=>{})}
async function ensWipe(){if(!can('pubcontent'))return;const adm=me.role==='admin';ensSync();const mine=adm?db.ens.slice():own(db.ens),n=mine.length;if(!(await ensAsk('Effacer définitivement '+(adm?'TOUS les enseignements':'les enseignements de votre église')+' ('+n+'), leurs audios et leurs impressions sur cet appareil ?')))return;const ids=new Set(mine.map(x=>x.id));db.ens=db.ens.filter(x=>!ids.has(x.id));log('Enseignements effacés ('+n+')');save();Object.keys(ensUrls).forEach(k=>{try{URL.revokeObjectURL(ensUrls[k])}catch(e){}delete ensUrls[k]});try{if(adm)await ensTx('readwrite',o=>o.clear());else for(const x of mine)if(x.aid)await ensDelA(x.aid)}catch(e){}toast('🗑','Effacé',n+' enseignement(s) supprimé(s)',()=>{});ensDiag()}
async function ensOrphDel(k){if(!(await ensAsk('Supprimer ce fichier audio ?')))return;try{await ensDelA(k)}catch(e){}ensDiag()}
async function ensRecover(k){const tr=document.querySelector('tr[data-k="'+k+'"]');if(!tr)return;const bl=await ensGet(k);if(!bl)return;const nm=bl.name||'enregistrement';ensSync();db.ens.push({id:k,egl:tr.querySelector('.dg-e').value,cat:tr.querySelector('.dg-c').value,titre:nm.replace(/\.[^.]+$/,''),anim:me.nom,date:today(),nom:nm,url:'',yt:'',aid:k,data:'',size:bl.size,mime:bl.type||'',dl:0,votes:{},ts:Date.now(),par:me.nom});log('Audio récupéré : '+nm);save();ensDiag()}
function ensAdmCard(L){if((me.role!=='admin'&&!GL(['enseign'],'view')))return'';const V=[];L.forEach(e=>Object.values(e.votes||{}).forEach(v=>V.push({e,v})));V.sort((a,b)=>b.v.ts-a.v.ts);
const tot=k=>V.filter(x=>x.v.k===k).length,rk=[...L].filter(e=>Object.keys(e.votes||{}).length).sort((a,b)=>Object.keys(b.votes).length-Object.keys(a.votes).length);
return `<div class=card><div class=row><h3 style="margin:0">📬 Impressions reçues — toutes les églises</h3><button onclick="ensDiag()">🔧 Vérifier</button></div><p class=mut style="margin:6px 0"><small>Impressions enregistrées sur cet appareil. Pour celles données sur un autre appareil : <label class=btn style="display:inline-block">📥 Importer (audio ou fichier d’échange)<input type=file class=vh onchange="ensImport(this)"></label></small></p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px">${ENS_IMP.map(([k,ic,l])=>`<div style="text-align:center;background:#f4f7f9;border-radius:10px;padding:6px 2px"><div style="font-size:24px">${ic}</div><small>${l}</small><div class=big>${tot(k)}</div></div>`).join('')}</div>${rk.length?`<div class=tw><table><tr><th>Enseignement</th><th>😄</th><th>🥹</th><th>👍</th><th>👎</th><th>Bilan</th></tr>${rk.map(e=>{const b=ensVerdict(e);return `<tr><td>${esc(e.titre||e.nom)}<br><small class=mut>${esc(e.egl||'—')} · ${esc((PUBCATS.find(x=>x[0]===e.cat)||[])[2]||'')} · ${esc(e.date||'')}${e.anim?' · '+esc(e.anim):''}</small></td><td>${ensCnt(e,'joie')}</td><td>${ensCnt(e,'emotion')}</td><td>${ensCnt(e,'bon')}</td><td>${ensCnt(e,'mauvais')}</td><td>${b[0]}<br><small class=mut>${b[1]}</small></td></tr>`}).join('')}</table></div><details style="margin-top:8px"><summary>Qui a donné son impression</summary>${V.slice(0,40).map(x=>{const I=ENS_IMP.find(i=>i[0]===x.v.k);return `<div class=ev><small>${new Date(x.v.ts).toLocaleString('fr-FR')}</small><span>${I[1]} <b>${esc(x.v.nom)}</b> (${esc(x.v.role||'')}) — ${esc(x.e.titre||x.e.nom)} <small class=mut>(${esc(x.e.egl||'—')})</small></span></div>`}).join('')}</details>`:'<p class=mut>Aucune impression reçue pour le moment.</p>'}</div>`}
function ensSeenGet(){try{return JSON.parse(localStorage.getItem(seenK())||'{}')}catch(e){return{}}}
function ensMine(){const e=myEgl();return e?db.ens.filter(x=>!x.egl||ensNorm(x.egl)===ensNorm(e)):db.ens}
function ensVis(){ensSync();return ensMine()}
function ensNewCount(){const sn=ensSeenGet().ens||0;return ensVis().filter(x=>(x.ts||0)>sn&&x.par!==me.nom).length}
function ensBadge(){const a=$('n_enseign');if(!a)return;const n=ensNewCount();a.innerHTML=IC.enseign+' '+lab('enseign')+(n?` <span class=tag style="background:var(--ko);color:#fff">${n} nouveau${n>1?'x':''}</span>`:'')}
function ensSeen(){const L=ensVis(),mx=L.reduce((n,x)=>Math.max(n,x.ts||0),0);if(mx){markSeen('ens',mx);markSeen('ensT',mx)}setTimeout(ensBadge,0)}
function ensNewNotif(){if(!me)return;const t=ensSeenGet().ensT||0,L=ensVis(),mx=L.reduce((n,x)=>Math.max(n,x.ts||0),0),N=L.filter(x=>(x.ts||0)>t&&x.par!==me.nom);
if(N.length){const x=N[N.length-1];toast('🎧',N.length>1?N.length+' enseignements disponibles':'Nouvel enseignement',(x.titre||x.nom||'').slice(0,60)+(x.anim?' — '+x.anim:''),()=>{window._ensGo=null;go('enseign')})}
if(mx>t)markSeen('ensT',mx);ensBadge()}
function ensHome(){const L=ensVis().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));if(!L.length)return'';const sn=ensSeenGet().ens||0;
return `<div class=card><div class=row><h3 style="margin:0">🎧 Derniers enseignements</h3><button class=pri onclick="window._ensGo=null;go('enseign')">Écouter</button></div>${L.slice(0,3).map(e=>{const c=PUBCATS.find(x=>x[0]===e.cat)||['','','—'];return `<div class=ev style="cursor:pointer" onclick="window._ensGo='${e.cat}';go('enseign')"><small>${esc(e.date||'')}</small><span>${c[1]} <b>${esc(e.titre||e.nom||'Enseignement')}</b>${e.anim?' — '+esc(e.anim):''} ${(e.ts||0)>sn&&e.par!==me.nom?'<span class=tag style="background:var(--ko);color:#fff">Nouveau</span>':''}</span></div>`}).join('')}</div>`}
function ensDU2Blob(u){const i=u.indexOf(','),m=/^data:([^;,]*)/.exec(u.slice(0,i)),bin=atob(u.slice(i+1)),a=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)a[j]=bin.charCodeAt(j);return new Blob([a],{type:m?m[1]:''})}
async function ensSaveFile(name,blob){let d=null;try{if(window.claude&&claude.use)d=await claude.use('downloads')}catch(e){}
if(d){try{await d.save({filename:name,data:blob});return true}catch(e){if(e&&e.code==='declined')return false}}
const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return true}
function ensXchg(){const pubr=me&&can('pubcontent');return `<div class=card><details><summary><b>🔄 Échanger avec un autre appareil</b></summary><p class=mut><small>Cette application n’a pas de serveur : chaque appareil garde ses propres données. Ces boutons transfèrent par fichier (WhatsApp, e-mail…) les enseignements et les impressions.</small></p><div style="display:flex;gap:6px;flex-wrap:wrap">${pubr?'<button onclick="ensExport(\'full\')">📤 Exporter les enseignements (avec audios)</button>':''}<button onclick="ensExport(\'impr\')">📤 Envoyer mes impressions à l’admin</button><label class=btn>📥 Importer (audio ou fichier d’échange)<input type=file class=vh onchange="ensImport(this)"></label></div></details></div>`}
async function ensExport(mode){ensSync();const uidv=ensUid(),L=me?own(db.ens):db.ens,items=[];let big=0;
for(const e of L){const o={id:e.id,egl:e.egl,cat:e.cat,titre:e.titre,anim:e.anim,date:e.date,nom:e.nom,ts:e.ts,par:e.par};
if(mode==='full'){if(!(me&&can('pubcontent')))continue;Object.assign(o,{url:e.url,yt:e.yt,mime:e.mime,size:e.size,dl:e.dl||0,votes:e.votes||{}});let bl=null;if(e.aid){try{bl=await ensGet(e.aid)}catch(x){}}
if(bl){if(bl.size<=26214400)o.audio=await ensDU(bl);else big++}else if(e.data)o.audio=e.data}
else{const v=(e.votes||{})[uidv];if(!v)continue;o.votes={[uidv]:v}}
items.push(o)}
if(!items.length)return toast('ℹ️',mode==='full'?'Rien à exporter':'Aucune impression à envoyer',mode==='full'?'Publiez d’abord un enseignement':'Donnez d’abord une impression (😄 🥹 👍 👎)',()=>{});
const blob=new Blob([JSON.stringify({app:'egl-ens',v:1,mode,from:me?me.nom:'Visiteur',ts:Date.now(),items})],{type:'application/json'});
const ok=await ensSaveFile((mode==='full'?'enseignements-':'impressions-')+today()+'.json',blob);
if(ok)toast('📤','Fichier prêt',(mode==='full'?'Envoyez-le aux utilisateurs.':'Envoyez-le à l’admin.')+(big?' '+big+' audio(s) > 25 Mo non inclus(s).':''),()=>{})}
async function ensImport(el){const f=el.files[0];el.value='';if(!f)return;
if(/^audio\//.test(f.type)||(ENS_EXT.test(f.name)&&!/\.json$/i.test(f.name))){if(!(me&&canAct('enseign','add')))return toast('⚠️','Importer un audio','Réservé aux personnes autorisées à publier (droit « Site public »)',()=>{});ensForm();return ensAttach({files:[f],value:''})}
let j;try{j=JSON.parse(await f.text())}catch(e){}
if(!j||j.app!=='egl-ens'||!Array.isArray(j.items))return toast('⚠️','Fichier non reconnu','Choisissez un fichier « enseignements » ou « impressions »',()=>{});
ensSync();let add=0,vm=0,au=0;
for(const o of j.items){let e=db.ens.find(x=>x.id===o.id);
if(!e){e={id:o.id,egl:o.egl||(me?curEgl():''),cat:o.cat||'predication',titre:o.titre||'',anim:o.anim||'',date:o.date||today(),nom:o.nom||'',url:o.url||'',yt:o.yt||'',aid:'',data:'',size:o.size||0,mime:o.mime||'',dl:o.dl||0,votes:{},ts:o.ts||Date.now(),par:o.par||''};db.ens.push(e);add++}
if(o.audio&&!e.aid&&!e.data){try{await ensPut(e.id,ensDU2Blob(o.audio));e.aid=e.id;au++}catch(x){}}
for(const [u,v] of Object.entries(o.votes||{})){const c=(e.votes=e.votes||{})[u];if(!c||(v.ts||0)>(c.ts||0)){e.votes[u]=v;vm++}}
e.dl=Math.max(e.dl||0,o.dl||0)}
save();toast('📥','Import terminé',add+' enseignement(s) ajouté(s), '+au+' audio(s), '+vm+' impression(s) fusionnée(s)',()=>{});
if(me)ensRe();else if($('root').innerText.includes('Connecte-moi à'))landing();else if(window._pc)pubCat(window._pc.eg,window._pc.k);else landing()}
function ensHint(){const mn=new Set(ensMine().map(x=>x.id)),oth=db.ens.filter(x=>x.egl&&!mn.has(x.id));if(!oth.length)return'';return `<div class=card style="border-left:4px solid var(--acc)"><small>ℹ️ ${oth.length} enseignement(s) sur cet appareil appartiennent à d’autres églises (${[...new Set(oth.map(x=>x.egl))].map(esc).join(', ')}) et ne sont pas affichés pour « ${esc(myEgl()||'')} ».${me.role==='admin'?' Changez d’église en haut de l’écran ou corrigez-les dans 🔧 Vérifier.':''}</small></div>`}
function egReset(){if(!me||me.role!=='admin')return;const d=document.createElement('div');d.id='ensMod';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px';
d.innerHTML=`<div style="background:#fff;color:#1b2733;border-radius:14px;padding:18px;max-width:390px;width:100%;max-height:92vh;overflow:auto"><h3 style="margin:0 0 8px">🔄 Réinitialiser</h3>
<label style="display:block;margin:8px 0"><input type=radio name=rm value=data checked> <b>Compteurs à zéro</b><br><small>Efface, pour TOUTES les églises : membres, départements, activités, finances, documents, correspondance, enseignements, audios et impressions. Les fiches des églises et les comptes utilisateurs sont conservés.</small></label>
<label style="display:block;margin:8px 0"><input type=radio name=rm value=all> <b>État initial complet</b><br><small>Efface aussi les fiches des églises, les comptes et les paramètres. L’application revient à sa première ouverture (compte admin / admin123).</small></label>
<p style="margin:10px 0 4px"><small>Action définitive, sur cet appareil. Tapez <b>EFFACER</b> pour confirmer :</small></p><input id=rmIn autocomplete=off autocapitalize=characters>
<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button id=rmNo>Annuler</button><button id=rmYes class=ko disabled>Réinitialiser</button></div></div>`;document.body.appendChild(d);
const inp=d.querySelector('#rmIn'),yes=d.querySelector('#rmYes');inp.oninput=()=>{yes.disabled=inp.value.trim().toUpperCase()!=='EFFACER'};d.querySelector('#rmNo').onclick=()=>d.remove();
yes.onclick=async()=>{const mode=d.querySelector('input[name=rm]:checked').value;yes.disabled=true;d.remove();await egDoReset(mode)}}
async function egDoReset(mode){Object.keys(ensUrls).forEach(k=>{try{URL.revokeObjectURL(ensUrls[k])}catch(e){}delete ensUrls[k]});try{await ensTx('readwrite',o=>o.clear())}catch(e){}
if(mode==='all'){try{Object.keys(localStorage).filter(k=>/^egl_|^adm_egl$/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}try{sessionStorage.clear()}catch(e){}rl();return}
const z=dflt();['membres','depts','acts','cultes','clot','logArch','camp','entrees','sorties','docs','corr','progSem','progPas','pub','ens','contact','trash','transferts','ro','rc'].forEach(k=>{db[k]=z[k]});db.logs=[];log('Réinitialisation : compteurs de toutes les églises remis à zéro');
try{Object.keys(localStorage).filter(k=>/^egl_seen_/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}save();ensK=null;toast('🔄','Réinitialisé','Toutes les églises sont à zéro',()=>{});go('accueil');setTimeout(ensBadge,0)}
function ensNotif(seen){if(!me||me.role!=='admin')return;ensSync();const old=seen.impr||0;let mx=old,last=null;db.ens.forEach(e=>Object.values(e.votes||{}).forEach(v=>{const t=v.ts||0;if(t>mx)mx=t;if(t>old&&v.nom!==me.nom&&(!last||t>last.v.ts))last={e,v}}));
if(last){const I=ENS_IMP.find(x=>x[0]===last.v.k);toast('🎧','Impression '+I[1]+' '+I[2]+' — '+last.v.nom,(last.e.titre||last.e.nom||'').slice(0,60),()=>{window._ensGo=last.e.cat;go('enseign')})}
if(mx>old)markSeen('impr',mx)}
function boot(){if(window.DataVault&&!DataVault.done){DataVault.when(boot);return}try{const s=ss('egl_s');me=db.users.find(u=>u.id===s&&!u.blocked)||null;me?app():landing()}catch(e){try{$('root').innerHTML='<div class="login"><div class="card"><h2>⚠️ Problème de chargement</h2><p>L’application n’a pas pu démarrer correctement sur ce navigateur ('+esc(e.message)+').</p><p>Essayez d’ouvrir ce fichier avec <b>Chrome</b> ou <b>Firefox</b> plutôt que depuis un aperçu (WhatsApp, etc.), ou activez le stockage local du navigateur.</p><p><button onclick="rl()">Réessayer</button></p></div></div>'}catch(e2){}}}
const FOOT=`<div class=lfoot>© 2026 Ir IssaCanoe, Gegiss tout droits réservés.<br><a href="mailto:Issacano@gmail.com">Issacano@gmail.com</a> | <a href="tel:+243814157638">+243 814 157 638</a><br>Gegiss V1.0.0.1</div>`;
const MB_ST={'Membre':['✅','Membre inscrit — actif','Vous êtes inscrit(e) et actif(ve) dans votre église.','#2e7d4f'],
'Inactif':['🟠','Membre inscrit — inactif','Votre inscription est conservée, mais vous êtes actuellement inactif(ve).','#b7791f'],
'Transfert demandé':['🔄','Transfert demandé — en cours','Votre demande de transfert est en cours de traitement par le secrétariat.','#b7791f'],
'Transféré':['➡️','Transféré(e) vers une autre église','Vous avez été transféré(e). Pour toute question, écrivez au secrétariat.','#5d6d78'],
'Censuré':['⛔','Censuré(e)','Vous êtes actuellement sous mesure de censure.','#b3372f'],
'Radié':['🚫','Radié(e)','Vous n’êtes plus inscrit(e) comme membre de cette église.','#b3372f'],
'Témoignage':['✝️','Membre — reçu(e) par témoignage','Vous êtes inscrit(e) comme membre reçu(e) par témoignage.','#2e7d4f']};
const mbFr=d=>d?String(d).split('-').reverse().join('/'):'—';
const mbWrap=h=>`<div class=login style="place-items:start center;padding:16px"><div style="width:100%;max-width:640px;display:flex;flex-direction:column;gap:12px">${h}</div></div>`;
const mbCard=(h)=>`<div class=card style="max-width:none;text-align:left;padding:18px">${h}</div>`;
const pinH=(id,p)=>h('mb|'+id+'|'+p);
function genPin(){let n;do{const a=new Uint32Array(1);crypto.getRandomValues(a);n=1000+a[0]%9000}while(/^(\d)\1{3}$/.test(''+n)||n===1234||n===4321||n===1000);return String(n)}
const pinOK=()=>!!me&&(['admin','pasteur','secretaire'].includes(me.role)||GL(['membres'],'edit'));
function pinBlock(r){return `<div class=card style="margin:10px 0;background:#f7f9fb"><b>🔑 Code personnel du membre</b><p class=mut style="margin:4px 0">${r.pinh?'✅ Un code est attribué. Il n’est plus affichable : générez-en un nouveau si le membre l’a perdu.':'❌ Aucun code attribué : le membre ne peut pas encore consulter son espace.'}</p><button type=button onclick="pinReset('${r.id}')">🔑 ${r.pinh?'Réinitialiser le code':'Générer le code'}</button></div>`}
function pinShow(L,title){const d=document.createElement('div');d.id='ensMod';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:14px';
d.innerHTML='<div style="background:#fff;color:#1b2733;border-radius:14px;padding:16px;max-width:460px;width:100%;max-height:92vh;display:flex;flex-direction:column"><h3 style="margin:0 0 6px"></h3><p class=mut style="margin:0 0 8px"><small>⚠️ Ces codes ne seront <b>plus affichés</b>. Notez-les, copiez-les ou imprimez-les avant de fermer, puis remettez chaque code à son membre.</small></p><div style="overflow:auto;flex:1"><table id=pinT></table></div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button id=pnCp>📋 Copier</button><button id=pnPr>🖨️ Imprimer</button><button id=pnOk class=pri style="margin-left:auto">J’ai noté, fermer</button></div></div>';
d.querySelector('h3').textContent=title||'Codes membres';
d.querySelector('#pinT').innerHTML='<tr><th>Membre</th><th>Téléphone</th><th>Code</th></tr>'+L.map(x=>`<tr><td>${esc(x.nom)}</td><td>${esc(x.tel||'')}</td><td><b style="font-size:20px;letter-spacing:.15em">${esc(x.pin)}</b></td></tr>`).join('');
document.body.appendChild(d);
d.querySelector('#pnOk').onclick=()=>d.remove();
d.querySelector('#pnCp').onclick=async()=>{const t=L.map(x=>x.nom+'\t'+(x.tel||'')+'\t'+x.pin).join('\n');try{await navigator.clipboard.writeText(t);uiMsg('Codes copiés.')}catch(e){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');uiMsg('Codes copiés.')}catch(x){uiMsg('Copie impossible : notez les codes.')}ta.remove()}};
d.querySelector('#pnPr').onclick=()=>{try{printDoc('<h2>'+esc(title||'Codes membres')+' — '+esc(curEgl())+'</h2><p>Document confidentiel : remettre chaque code à son titulaire.</p><table border=1 cellpadding=6 style="border-collapse:collapse"><tr><th>Membre</th><th>Téléphone</th><th>Code</th></tr>'+L.map(x=>'<tr><td>'+esc(x.nom)+'</td><td>'+esc(x.tel||'')+'</td><td><b>'+esc(x.pin)+'</b></td></tr>').join('')+'</table>')}catch(e){uiMsg('Impression impossible ici : utilisez « Copier ».')}}}
async function pinReset(id){if(!pinOK())return;const m=db.membres.find(x=>x.id===id);if(!m)return;
if(m.pinh&&!(await ensAsk('Générer un nouveau code pour '+m.nom+' ? L’ancien code ne fonctionnera plus.')))return;
const c=genPin();m.pinh=pinH(m.id,c);log('Code membre '+(m.pinh?'généré':'')+' : '+m.nom);save();pinShow([{nom:m.nom,tel:m.tel,pin:c}],'Code de '+m.nom);if(cur==='membres')go('membres')}
async function pinBulk(){if(!pinOK())return;const L=own(db.membres),miss=L.filter(x=>!x.pinh);
if(!miss.length)return uiMsg('Tous les membres ont déjà un code. Pour en refaire un, utilisez le bouton 🔑 sur la ligne du membre.');
if(!(await ensAsk('Générer un code personnel pour les '+miss.length+' membre(s) qui n’en ont pas encore ? (sur '+L.length+' membres)')))return;
const out=miss.map(m=>{const c=genPin();m.pinh=pinH(m.id,c);return{nom:m.nom,tel:m.tel,pin:c}});log(out.length+' code(s) membre généré(s)');save();pinShow(out,'Codes générés ('+out.length+')');go('membres')}
function memberUI(){const L=[...new Set([db.eg.nom,...knownEglises()])].filter(Boolean);
$('root').innerHTML=`<div class=login><div class=card><h2>📨 Mon espace membre</h2><p class=mut>Consultez votre statut et votre état financier. Réservé aux membres enregistrés dans la base de l’église.</p>${L.length>1?`<label>Mon église</label><select id=f_meg>${L.map(e=>`<option>${esc(e)}</option>`).join('')}</select>`:''}`+fld(['mnom','Nom complet (tel qu’enregistré)'],'')+fld(['mtel','Téléphone (tel qu’enregistré)'],'')+`<label>Code personnel (4 chiffres)</label><input id=f_mpin type=password inputmode=numeric maxlength=4 autocomplete=off placeholder="••••" onkeydown="if(event.key==='Enter')memberCheck()"><p class=mut style="margin:4px 0;text-align:left"><small>Ce code vous est remis par le secrétariat de votre église.</small></p><p><button class=pri onclick=memberCheck()>Continuer</button></p><p id=le class=err></p><p><button onclick=memberNoCode()>Je n’ai pas encore de code</button></p>
<div id=rlBox style="margin-top:14px;border-top:1px solid var(--bd,#d5dde3);padding-top:12px;text-align:left"><h3 style="margin:0 0 6px">🔐 Connexion des responsables</h3><p class=mut style="margin:0 0 6px"><small>Chorales, secrétaires, moniteurs de l’École du Sabbat : un seul formulaire, le système reconnaît automatiquement votre fonction.</small></p>
<label>Identifiant</label><input id=rl_l autocomplete=username><label>Mot de passe</label><input id=rl_p type=password autocomplete=current-password onkeydown="if(event.key==='Enter')rlLogin()"><p><button class=pri type=button onclick="rlLogin()">Se connecter</button></p></div>
<p><button onclick=loginUI()>Retour</button></p></div></div>`}
const RL_ROLES=['president_chorale','secretaire_chorale','tresorier_chorale','secretaire','moniteur_classe'];
function rlLogin(){reload();const l=($('rl_l')||{}).value||'',pw=($('rl_p')||{}).value||'',le=$('le');
const u=db.users.find(x=>x.login&&x.login.toLowerCase()===l.trim().toLowerCase());
if(!l.trim()||!pw){if(le)le.textContent='Indiquez votre identifiant et votre mot de passe.';return}
if(!u||!pwOK(u,pw)||!RL_ROLES.includes(u.role)){log('Échec de connexion (formulaire responsables) : identifiant ou mot de passe incorrect, ou compte d’un autre type',l.trim()||'—');save();if(le)le.textContent='Identifiant ou mot de passe incorrect.';return}
['lg','pw'].forEach((id,i)=>{let e=$(id);if(!e){e=document.createElement('input');e.id=id;e.type=i?'password':'text';e.style.display='none';$('root').appendChild(e)}e.value=i?pw:l.trim()});
login()}
window.rlLogin=rlLogin;
function memberNoCode(){const eg=$('f_meg')?$('f_meg').value:(db.eg.nom||knownEglises()[0]||'');if(!eg)return loginUI();$('root').innerHTML=mbWrap(mbCard(`<div style="font-size:44px;text-align:center">🔑</div><h2 style="text-align:center">Demander mon code</h2><p>Le code personnel à 4 chiffres est remis par le secrétariat de <b>${esc(eg)}</b> (après le culte ou sur demande). Vous pouvez aussi lui écrire pour le demander.</p><p><button onclick=memberUI()>Retour</button></p>`))}
function memberCheck(){reload();const nom=$('f_mnom').value.trim(),tel=$('f_mtel').value.trim(),pin=($('f_mpin').value||'').trim(),eg=$('f_meg')?$('f_meg').value:'',err=t=>{$('le').textContent=t};
if(!nom||!tel)return err('Indiquez votre nom complet et votre téléphone.');
if(!/^\d{4}$/.test(pin))return err('Entrez votre code personnel à 4 chiffres.');
const lk=+ls('egl_mlock')||0;if(Date.now()<lk)return err('Trop de tentatives. Réessayez dans '+Math.ceil((lk-Date.now())/60000)+' minute(s).');
const norm=x=>(x||'').replace(/\s+/g,'').toLowerCase(),nn=x=>ensNorm(x).replace(/\s+/g,' ');
const m=db.membres.find(x=>nn(x.nom)===nn(nom)&&norm(x.tel)===norm(tel)&&(!eg||!x.egl||ensNorm(x.egl)===ensNorm(eg)));
if(!m){const f=(+ls('egl_mfail')||0)+1;if(f>=5){lset('egl_mlock',String(Date.now()+5*60000));lset('egl_mfail','0')}else lset('egl_mfail',String(f));log('Échec connexion espace membre : membre non reconnu « '+nom+' »',nom,'Membre');save();return memberNone(eg)}
if(!m.pinh)return memberNoCodeFor(m);
const lkM=+ls('egl_mpl_'+m.id)||0;if(Date.now()<lkM)return err('Trop d’essais incorrects. Réessayez dans '+Math.ceil((lkM-Date.now())/60000)+' minute(s).');
if(m.pinh!==pinH(m.id,pin)){const f=(+ls('egl_mpf_'+m.id)||0)+1;if(f>=5){lset('egl_mpl_'+m.id,String(Date.now()+10*60000));lset('egl_mpf_'+m.id,'0');log('Code membre : 5 essais incorrects',m.nom);save();return err('Code incorrect. Accès bloqué 10 minutes.')}lset('egl_mpf_'+m.id,String(f));log('Échec connexion espace membre : code incorrect ('+f+'/5)',m.nom,'Membre');save();return err('Code incorrect. Il vous reste '+(5-f)+' essai(s).')}
lset('egl_mfail','0');lset('egl_mpf_'+m.id,'0');log('Connexion espace membre',m.nom,'Membre');save();memberHome(m.id)}
function memberNoCodeFor(m){$('root').innerHTML=mbWrap(mbCard(`<div style="font-size:44px;text-align:center">🔑</div><h2 style="text-align:center">Code non attribué</h2><p>Bonjour ${esc(m.nom)}, vous êtes bien enregistré(e), mais aucun code personnel ne vous a encore été attribué. Demandez-le au secrétariat de votre église.</p><p><button onclick=memberUI()>Retour</button></p>`))}
function memberNone(eg){$('root').innerHTML=mbWrap(mbCard(`<div style="font-size:44px;text-align:center">❔</div><h2 style="text-align:center">Non enregistré(e)</h2><p>Aucun membre inscrit ne correspond à ces informations${eg?' dans <b>'+esc(eg)+'</b>':''}. Vous n’êtes donc pas (encore) enregistré(e) comme membre, ou votre nom ou votre téléphone est écrit autrement dans la base.</p><p class=mut>Vérifiez l’orthographe exacte, ou écrivez au secrétariat pour être inscrit(e) ou corriger votre fiche.</p><p><button class=pri onclick=memberUI()>Réessayer</button></p><p><button onclick=loginUI()>Retour</button></p>`))}
function mbMonths(n){const a=[],d=new Date();d.setDate(1);for(let i=0;i<n;i++){a.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));d.setMonth(d.getMonth()-1)}return a}
const mbMon=k=>{const[y,m]=k.split('-');return new Date(+y,+m-1,1).toLocaleDateString('fr-FR',{month:'short',year:'2-digit'})};
function mbFin(m){const ok=x=>x.pers===m.nom&&(!x.egl||!m.egl||ensNorm(x.egl)===ensNorm(m.egl)),NA=['Dîme','Offrande','Autre'];
return[...(db.entrees||[]).filter(ok).map(e=>({d:e.date||'',dev:e.dev||DEV[0],v:+e.montant||0,n:NA.includes(e.type)?e.type:'Autre'})),...(db.camp||[]).filter(ok).map(e=>({d:e.date||'',dev:e.dev||DEV[0],v:+e.montant||0,n:'Camp meeting'})),...((db.ecole&&db.ecole.contributions)||[]).filter(c=>c.memberId===m.id||(c.member===m.nom&&(!c.egl||!m.egl||ensNorm(c.egl)===ensNorm(m.egl)))).map(c=>({d:String(c.date||'').slice(0,10),dev:c.dev||DEV[0],v:+c.montant||0,n:'École du Sabbat'}))].filter(x=>x.v>0)}
function mbChart(L,dev,M12){const ms=M12.slice().reverse(),tot=ms.map(mo=>L.filter(e=>e.dev===dev&&String(e.d||'').slice(0,7)===mo).reduce((a,e)=>a+e.v,0)),mx=Math.max(1,...tot);
return `<div class="mbch" role="img" aria-label="Mes contributions des 12 derniers mois en ${esc(dev)}">`+ms.map((mo,i)=>`<div class=mbc title="${esc(mbMon(mo))} : ${tot[i]?fmt(tot[i]):'0'} ${esc(dev)}"><i style="--h:${Math.round(tot[i]*100/mx)}%;--d:${i*70}ms"></i><span>${esc(mbMon(mo).slice(0,3))}</span></div>`).join('')+`</div>`}
function mbFinCard(m){return mbFinCardL(mbFin(m),{nom:m.nom,key:m.id,egl:m.egl})}
function mbFinCardL(L,o){o=o||{};const NAT=[['Dîme','Dîmes'],['Offrande','Offrandes'],['École du Sabbat','École du Sabbat'],['Autre','Dons et autres contributions'],['Camp meeting','Camp meeting']].filter(n=>!(o.nocamp&&n[0]==='Camp meeting')),M12=mbMonths(12),M6=M12.slice(0,6),yr=today().slice(0,4);
const rows=NAT.map(([k,l])=>{const x=L.filter(e=>e.n===k),k6=M6.filter(mo=>x.some(e=>e.d.slice(0,7)===mo)).length,last=x.map(e=>e.d).sort().pop();let b;
if(!x.length)b=['❌','Aucun enregistrement','#b3372f'];else if(k6>=4)b=['✅','Régulier ('+k6+'/6 derniers mois)','#2e7d4f'];else if(k6>=1)b=['🟡','Occasionnel ('+k6+'/6 derniers mois)','#b7791f'];else b=['⚠️','Rien ces 6 derniers mois','#b3372f'];
return `<tr><td>${l}</td><td style="color:${b[2]}"><b>${b[0]} ${b[1]}</b></td><td style="white-space:nowrap">${last?mbFr(last):'—'}</td></tr>`}).join('');
let h=`<h3 style="margin:0 0 6px">💰 Mon état financier</h3><div class=tw><table><tr><th>Contribution</th><th>Situation</th><th>Dernier don</th></tr>${rows}</table></div>`;
if(!L.length)return mbCard(h+'<p class=mut>Aucune dîme, offrande, don ni autre contribution n’est enregistré à votre nom pour le moment.</p>');
const devs=[...new Set(L.map(e=>e.dev))],sum=(f,dev)=>L.filter(e=>e.dev===dev&&f(e)).reduce((a,e)=>a+e.v,0),v=n=>n?fmt(n):'—';
devs.forEach(dev=>{h+=`<h4 style="margin:14px 0 4px">Totaux en ${esc(dev)}</h4><div class=tw><table><tr><th>Nature</th><th>Ce mois</th><th>Cette année</th><th>Total</th></tr>${NAT.map(([k,l])=>`<tr><td>${l}</td><td>${v(sum(e=>e.n===k&&e.d.slice(0,7)===M12[0],dev))}</td><td>${v(sum(e=>e.n===k&&e.d.slice(0,4)===yr,dev))}</td><td>${v(sum(e=>e.n===k,dev))}</td></tr>`).join('')}<tr><td><b>Ensemble</b></td><td><b>${v(sum(e=>e.d.slice(0,7)===M12[0],dev))}</b></td><td><b>${v(sum(e=>e.d.slice(0,4)===yr,dev))}</b></td><td><b>${v(sum(e=>true,dev))}</b></td></tr></table></div>`;
h+=mbChart(L,dev,M12);h+=`<details style="margin-top:8px"><summary><b>Suivi mensuel (12 derniers mois) — ${esc(dev)}</b></summary><div class=tw><table><tr><th>Mois</th>${NAT.map(n=>`<th>${n[1].split(' ')[0]}</th>`).join('')}</tr>${M12.map(mo=>`<tr><td style="white-space:nowrap">${mbMon(mo)}</td>${NAT.map(([k])=>`<td>${v(sum(e=>e.n===k&&e.d.slice(0,7)===mo,dev))}</td>`).join('')}</tr>`).join('')}</table></div></details>`});
const rec=L.slice().sort((a,b)=>(b.d||'').localeCompare(a.d||'')).slice(0,8);
h+=`<details style="margin-top:8px"><summary><b>Mes dernières contributions</b></summary><div class=tw><table><tr><th>Date</th><th>Nature</th><th>Montant</th></tr>${rec.map(e=>`<tr><td style="white-space:nowrap">${mbFr(e.d)}</td><td>${esc(e.n)}</td><td>${fmt(e.v)} ${esc(e.dev)}</td></tr>`).join('')}</table></div></details>`;
h+=mbFinExtras(L,o);return mbCard(h)}
function mbFinExtras(L,o){const dev=(L[0]||{}).dev||'USD',yr=today().slice(0,4),K='gg_goal_'+(o.key||'m'),tot=L.filter(e=>e.dev===dev&&e.d.slice(0,4)===yr).reduce((a,e)=>a+e.v,0);let g=0;try{g=+localStorage.getItem(K)||0}catch(e){}
const last=L.map(e=>e.d).sort().pop(),days=last?Math.floor((Date.now()-new Date(last+'T00:00'))/864e5):999;let h='';
if(days>60)h+=`<p style="margin:10px 0;padding:8px 10px;border-radius:8px;background:#fff7e0;color:#7a5a00">🕊️ Cela fait un moment que nous n’avons pas enregistré de contribution de votre part. Ce n’est pas un reproche : si vous avez donné récemment, parlez-en au trésorier de votre église pour qu’elle soit bien notée.</p>`;
const pc=g>0?Math.min(100,Math.round(tot*100/g)):0;
h+=`<div class=mbgoal style="margin-top:12px"><b>🎯 Mon objectif ${yr} (${esc(dev)})</b><div style="display:flex;gap:6px;margin:6px 0;flex-wrap:wrap"><input type=number min=0 id=mbGoalIn value="${g||''}" placeholder="Montant visé" style="flex:1;min-width:120px"><button type=button class=btn onclick="try{localStorage.setItem('${K}',String(Math.max(0,+document.getElementById('mbGoalIn').value||0)))}catch(e){}this.closest('.mbgoal').querySelector('.mbgb').textContent='Objectif enregistré ✔'">Enregistrer</button></div><div style="height:12px;border-radius:8px;background:#e3e9ee;overflow:hidden"><i style="display:block;height:100%;width:${pc}%;background:linear-gradient(90deg,#34d399,#2e7d4f);transform-origin:left;animation:dzGrow 1.2s cubic-bezier(.2,.8,.2,1) both"></i></div><small class=mbgb>${g>0?fmt(tot)+' / '+fmt(g)+' '+esc(dev)+' ('+pc+' %)':'Fixez-vous un objectif personnel pour suivre votre progression.'}</small></div>`;
h+=`<p style="margin-top:12px"><button type=button class=btn onclick="mbFinPrint('${yr}')">🖨️ Reçu annuel ${yr} (PDF / impression)</button></p>`;
window.__mbLst=L;window.__mbNm=o.nom||'Membre';window.__mbEgl=o.egl||window.__mbEgl||'';const t0=today();h+=`<div style="margin-top:12px"><b>🧾 Reçu Dîmes et Offrandes</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;align-items:center"><span>Du</span><input type=date id=mbRdF value="${t0.slice(0,8)}01"><span>au</span><input type=date id=mbRdT value="${t0}"><button type=button class=btn onclick="RD.mine()">🖨️ Générer mon reçu</button></div><small class=mut>Reçu provisoire généré à partir de vos contributions enregistrées ; le reçu officiel numéroté est émis par le trésorier.</small></div>`;return h}
function mbFinPrint(yr){const nom=esc(window.__mbNm||'Membre');const L=(window.__mbLst||[]).filter(e=>e.d.slice(0,4)===yr).sort((a,b)=>a.d.localeCompare(b.d));const w=window.open('','_blank');if(!w){alert('Autorisez les fenêtres pour imprimer.');return}
const tot={};L.forEach(e=>tot[e.dev]=(tot[e.dev]||0)+e.v);w.document.write(`<!doctype html><meta charset=utf-8><title>Reçu ${yr}</title><body style="font:14px Arial;margin:30px"><h2>Reçu annuel des contributions ${yr}</h2><p>Membre : <b>${nom}</b></p><table border=1 cellpadding=6 style="border-collapse:collapse;width:100%"><tr><th>Date</th><th>Nature</th><th>Montant</th></tr>${L.map(e=>`<tr><td>${e.d}</td><td>${esc(e.n)}</td><td>${fmt(e.v)} ${esc(e.dev)}</td></tr>`).join('')||'<tr><td colspan=3>Aucune contribution enregistrée.</td></tr>'}</table><h3>Total : ${Object.keys(tot).map(d=>fmt(tot[d])+' '+esc(d)).join(' + ')||'—'}</h3><p style="color:#666">Document généré le ${new Date().toLocaleDateString('fr-FR')} — à valider auprès du trésorier de l’église.</p>`);w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},300)}
function memberHome(mid){const m=db.membres.find(x=>x.id===mid);if(!m)return loginUI();att=[];
const st=MB_ST[m.statut||'Membre']||['ℹ️',m.statut||'Membre','', '#5d6d78'];let cens='';
if(m.statut==='Censuré'){const j=m.censFin?Math.ceil((new Date(m.censFin+'T00:00')-Date.now())/864e5):null;cens=`<p><b>Période :</b> du ${mbFr(m.censDebut)} au ${mbFr(m.censFin)}${m.censDuree?' ('+esc(m.censDuree)+' mois)':''}${j!==null?(j>0?' — il reste '+j+' jour(s).':' — la période est terminée : contactez le secrétariat.'):''}</p>`}
const opts=['Membre','Inactif','Témoignage','Censuré'].includes(m.statut||'Membre')?'<option value=Transfert>Demande de transfert</option>':'';
$('root').innerHTML=mbWrap(
mbCard(`<div class=row><h2 style="margin:0">Bonjour ${esc(m.nom)}</h2><button style="width:auto" onclick=loginUI()>Quitter</button></div>`)+
mbCard(`<h3 style="margin:0 0 8px">📋 Mon statut dans l’église</h3><div style="border-left:5px solid ${st[3]};padding:8px 12px;background:#f7f9fb;border-radius:8px"><div style="font-size:19px;font-weight:700;color:${st[3]}">${st[0]} ${esc(st[1])}</div><div class=mut>${esc(st[2])}</div></div>${cens}<table style="margin-top:10px"><tr><td class=mut>Église</td><td>${esc(m.egl||'—')}</td></tr><tr><td class=mut>Département</td><td>${esc(m.dept||'—')}</td></tr><tr><td class=mut>Inscrit depuis</td><td>${mbFr(m.date)}</td></tr></table>`)+
mbFinCard(m)+mbReqCard(m)+
mbCard(`<h3 style="margin:0 0 6px">✉️ Écrire au secrétariat</h3><p class=mut>Votre message sera transmis directement au secrétariat de votre église.</p><label>Objet de votre démarche</label><select id=f_mtype>${opts}<option value=Info>Information générale</option><option value=Autre>Autre demande</option></select><label>Votre message</label><textarea id=f_mmsg rows=4></textarea><label>Pièce jointe (facultatif)</label>${attUI()}<p><button class=pri onclick="memberSend('${m.id}')">Envoyer au secrétariat</button></p><p id=le class=err></p>`)+mbCard(`<h3 style="margin:0 0 6px">🔑 Changer mon code</h3><label>Code actuel</label><input id=f_pa type=password inputmode=numeric maxlength=4 autocomplete=off><label>Nouveau code (4 chiffres)</label><input id=f_pb2 type=password inputmode=numeric maxlength=4 autocomplete=off><p><button onclick="memberPinChange('${m.id}')">Changer mon code</button></p><p id=lp class=err></p>`));scrollTo(0,0)}
function memberPinChange(mid){const m=db.membres.find(x=>x.id===mid),a=$('f_pa').value.trim(),b=$('f_pb2').value.trim(),e=t=>{$('lp').style.color='';$('lp').textContent=t};if(!m)return;
if(m.pinh!==pinH(m.id,a))return e('Le code actuel est incorrect.');if(!/^\d{4}$/.test(b))return e('Le nouveau code doit comporter exactement 4 chiffres.');if(a===b)return e('Choisissez un code différent de l’ancien.');
m.pinh=pinH(m.id,b);log('Code membre modifié par le membre',m.nom);save();$('f_pa').value='';$('f_pb2').value='';$('lp').style.color='#2e7d4f';$('lp').textContent='✅ Votre code a été changé.'}
function memberForm(mid){memberHome(mid)}
function memberSend(mid){reload();const m=db.membres.find(x=>x.id===mid);if(!m)return loginUI();
const type=$('f_mtype').value,msg=$('f_mmsg').value.trim();if(!msg)return $('le').textContent='Écrivez votre message avant d’envoyer.';
const oldSt=m.statut;if(type==='Transfert'){if(m.statut==='Transfert demandé')return $('le').textContent='Une demande de transfert est déjà en cours pour vous.';m.statut='Transfert demandé'}
const o={egl:m.egl||'',type:type==='Transfert'?'Demande de transfert':'Autre document',sens:'Entrant',objet:(type==='Transfert'?'Demande de transfert — ':'Message du portail membre — ')+m.nom,contenu:msg,mb:m.nom,dep:m.nom};
db.docs.push({id:uid(),ref:nref('DOC',db.docs),...o,date:today(),att:[...att],st:'Créé',sec:'',ts:Date.now(),par:m.nom});
log('Demande reçue via le portail membre ('+(type==='Transfert'?'transfert':type==='Info'?'information':'autre')+')',m.nom);
if(!save()){db.docs.pop();m.statut=oldSt;return $('le').textContent='Envoi impossible : la mémoire de l’appareil est pleine (pièces jointes trop lourdes ?). Retirez-les puis réessayez.'}
$('root').innerHTML=`<div class=login><div class=card><div style="font-size:46px">✅</div><h2>Demande envoyée</h2><p class=mut>Le secrétariat de votre église a bien reçu votre message et reviendra vers vous. Vous pourrez voir son état et sa réponse dans « Mes demandes », sur votre espace.</p><p><button class=pri onclick="memberHome('${m.id}')">Retour à mon espace</button></p><p><button onclick=loginUI()>Retour à l’accueil</button></p></div></div>`}
function mbReqCard(m){const L=db.docs.filter(d=>d.dep===m.nom&&(!d.egl||!m.egl||ensNorm(d.egl)===ensNorm(m.egl))).slice().sort((a,b)=>(b.ts||0)-(a.ts||0)||(b.date||'').localeCompare(a.date||'')).slice(0,10);if(!L.length)return'';
const lab=t=>({'Créé':'📨 Reçue par le secrétariat','Envoyé au Pasteur':'⏳ En cours de traitement','Amendement':'⏳ En cours de traitement','Validé':'✅ Traitée','Refusé':'❌ Refusée','Archivé':'✅ Traitée'}[t]||t);
return mbCard(`<h3 style="margin:0 0 6px">🗂️ Mes demandes</h3>${L.map(d=>`<div style="padding:8px 0;border-top:1px solid #e3e8ec"><small class=mut>${mbFr(d.date)}</small><br><b>${esc(d.objet)}</b><br><span class=mut>${lab(d.st)}</span>${d.rep?`<div style="margin-top:6px;padding:8px;background:#f3f8f3;border-left:4px solid #2e7d4f;border-radius:6px"><small><b>Réponse du secrétariat (${mbFr(d.rep.date)}) :</b></small><br>${esc(d.rep.txt)}</div>`:''}</div>`).join('')}`)}
function pubCal(){const list=[...new Set([db.eg.nom,...knownEglises()])].filter(Boolean);$('root').innerHTML=`<div class=login><div class=card><h2>🗓️ Calendrier hebdomadaire</h2>${list.length>1?`<label>Église</label><select id=f_pceg onchange=rpCal()>${list.map(e=>`<option value="${esc(e)}">${esc(e)}</option>`).join('')}</select>`:''}<div id=pcBox></div><p><button onclick=loginUI()>Retour</button></p></div></div>`;rpCal()}
function rpCal(){const eg=$('f_pceg')?$('f_pceg').value:(db.eg.nom||knownEglises()[0]||''),s=(db.progSem||{})[eg]||{},p=(db.progPas||{})[eg]||{};$('pcBox').innerHTML=`<div class=card><h4>Programme de la semaine</h4>${s.contenu?`<p style="white-space:pre-wrap">${esc(s.contenu)}</p><p class=mut><small>Mis à jour le ${s.maj}</small></p>`:'<p class=mut>Aucun programme publié pour le moment.</p>'}</div><div class=card><h4>Programme du Pasteur</h4>${p.contenu&&p.statut==='Publié'?`<p style="white-space:pre-wrap">${esc(p.contenu)}</p><p class=mut><small>Publié le ${p.datePub}</small></p>`:'<p class=mut>Aucun programme publié pour le moment.</p>'}</div>`}
const PUBCATS=[['predication','⛪','La prédication'],['priere','🙏','Prière Matinales'],['seminaires','🎙️','Séminaires'],['campagne','📣','Campagne d’évangélisation'],['chorales','🎶','Nos Chorales'],['hymnes','🎵','Nos Hymnes'],['temoignages','💬','Témoignages'],['priere_soir','🌙','Prière du Soir'],['histoire_adv','📜','Histoire de l’église Adventiste'],['semaine_prieres','🙏','Semaine de Prières'],['histoire_ja','🧭','Histoire du mouvement volontaire (J.A)'],['sante','🩺','Santé'],['elections','🗳️','Élections']];
const egKey=n=>{const a=(window._egn=window._egn||[]);let i=a.indexOf(n);if(i<0)i=a.push(n)-1;return i};
function landing(){const L=[...new Set([db.eg.nom,...knownEglises()])].filter(Boolean);
$('root').innerHTML=`<div class="login hasft"><div class=card><img alt="GEGISS" src="${INTRO_LOGO}" style="max-width:150px;max-height:150px;object-fit:contain;margin:4px auto 14px;display:block"><h2>Connecte-moi à</h2>${L.length?L.map(e=>`<p><button class=pri onclick='pubHub(_egn[${egKey(e)}])'>${esc(e)}</button></p>`).join(''):'<p class=mut>Aucune église enregistrée pour le moment.</p>'}<p><button class=ok onclick="adminSpaceUI()">🏛️ Espace Admin</button></p><p class=mut><small><a onclick='loginUI()' style="cursor:pointer;text-decoration:underline">Première connexion ou connexion du personnel</a></small></p></div>${FOOT}</div>`}
function pubHub(eg){const k=egKey(eg),n=ensPubList(eg,'all').length;
$('root').innerHTML=`<div class="login hasft"><div class=card style="max-width:560px"><div class=row><h2 style="margin:0">${esc(eg)}</h2><div><button onclick='landing()'>🔁 Changer d’église</button></div></div>
<div class=card onclick='pubCat(_egn[${k}],"all")' style="cursor:pointer;text-align:center;border:2px solid var(--acc)"><div style="font-size:30px">🎧</div><b>Écouter les enseignements</b>${n?`<br><small class=mut>${n} publié${n>1?'s':''}</small>`:''}</div>
<div class=grid>${PUBCATS.map(([c,ic,l])=>{const m=ensPubList(eg,c).length;return `<div class=card onclick='pubCat(_egn[${k}],"${c}")' style="cursor:pointer;text-align:center"><div style="font-size:28px">${ic}</div><b>${l}</b>${m?`<br><small class=mut>${m} enseignement${m>1?'s':''}</small>`:''}</div>`}).join('')}</div><p class=mut><small><a onclick='loginUI()' style="cursor:pointer;text-decoration:underline">Se connecter (personnel)</a></small></p></div>${FOOT}</div>`}
const ensNorm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function ensPubList(eg,k){ensSync();return db.ens.filter(x=>ensNorm(x.egl)===ensNorm(eg)&&(k==='all'||x.cat===k)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0))}
function pubCat(eg,k){window._pc={eg,k};const all=k==='all',e=all?['all','🎧','Tous les enseignements']:PUBCATS.find(x=>x[0]===k),d=all?{}:((db.pub||{})[eg]||{})[k]||{},L=ensPubList(eg,k);
$('root').innerHTML=`<div class=login><div class=card style="max-width:920px;text-align:left"><h2>${e[1]} ${e[2]} — ${esc(eg)}</h2>${d.contenu?`<p style="white-space:pre-wrap">${esc(d.contenu)}</p><p class=mut><small>Mis à jour le ${d.maj}</small></p>`:''}${L.length?`<div class=tw><table><tr><th>Date</th><th>Rubrique</th><th>Thèmes</th><th>Animateur</th><th>Suivre via YouTube</th><th>Vos impressions</th></tr>${L.map(ensRow).join('')}</table></div>`:(d.contenu?'':'<p class=mut>Rien de publié pour le moment.</p>')}${ensXchg()}<p><button onclick='pubHub(_egn[${egKey(eg)}])'>↩ Retour</button></p></div></div>`;setTimeout(ensHydrate,0)}
function ctThreadKey(x){return x.thread||x.id}
function ctIsPublic(x){return !!x.pub||x.sujet==='Message du site public'}
function ctVisible(x){
  if(ctIsPublic(x))return false;
  /* confidentialité : personne ne voit les conversations des autres (administrateur compris) */
  return !!me&&(x.par===me.nom||x.to===me.nom||x.pers===me.nom&&x.reply!==1&&false);
}
function ctThreadMessages(key){
  return ctThreads().filter(t=>t.key===key).flatMap(t=>t.L).sort((a,b)=>(a.ts||0)-(b.ts||0));
}
function ctThreads(){
  const map=new Map();
  (db.contact||[]).filter(x=>!ctIsPublic(x)).forEach(x=>{
    const k=ctThreadKey(x), arr=map.get(k)||[];arr.push(x);map.set(k,arr);
  });
  for(const [k,L] of [...map.entries()]){if(!L.some(ctVisible))map.delete(k)}
  return [...map.entries()].map(([key,L])=>{
    L.sort((a,b)=>(a.ts||0)-(b.ts||0));
    const first=L[0],last=L[L.length-1];
    return {key,L,first,last,unread:L.filter(x=>x.par!==me.nom&&!x.readBy?.includes(me.id)).length};
  }).sort((a,b)=>(b.last.ts||0)-(a.last.ts||0));
}
function ctChat(id){
  const T=ctThreads().find(x=>x.key===id);
  if(!T)return go('contact');
  T.L.forEach(x=>{x.readBy=Array.isArray(x.readBy)?x.readBy:[];if(me.id&&!x.readBy.includes(me.id))x.readBy.push(me.id)});
  save();markSeen('contact',T.last.ts||Date.now());
  const title=T.first.pers||T.first.par||'Utilisateur';
  const church=T.first.egl||'—';
  $('main').innerHTML=`<div class=card style="max-width:760px;margin:auto;padding:0;overflow:hidden">
    <div style="padding:12px 14px;background:#12324a;color:#fff"><div class=row><div><b>💬 ${esc(title)}</b><br><small>${esc(church)} · ${T.L.length} message${T.L.length>1?'s':''}</small></div><button onclick="go('contact')">← Messages</button></div></div>
    <div id=ctChatBox style="padding:14px;background:#eef2f5;max-height:55vh;overflow:auto">
      ${T.L.map(x=>`<div style="display:flex;justify-content:${x.par===me.nom?'flex-end':'flex-start'};margin:7px 0"><div style="max-width:82%;padding:9px 11px;border-radius:12px;background:${x.par===me.nom?'#d9fdd3':'#fff'};box-shadow:0 1px 2px #0001"><small class=mut><b>${esc(x.par||x.pers||'')}</b> · ${esc(x.date||'')}</small><div style="white-space:pre-wrap;margin-top:3px">${esc(x.msg||'')}</div></div></div>`).join('')}
    </div>
    <div style="padding:12px;border-top:1px solid #d5dde3;background:#fff"><textarea id=ctReplyBox rows=3 placeholder="Écrire une réponse…"></textarea><div class=row><small class=mut>Réponse enregistrée dans cette conversation.</small><button class=pri onclick="ctReply('${esc(id)}')">Envoyer</button></div></div>
  </div>`;
  const b=$('ctChatBox');if(b)b.scrollTop=b.scrollHeight;
}
function ctReply(id){
  const T=ctThreads().find(x=>x.key===id),box=$('ctReplyBox');
  if(!T||!box)return;
  const msg=box.value.trim();if(!msg)return alert('Écrivez votre réponse avant de l’envoyer.');
  const first=T.first;
  const recipient=first.par||first.pers||'';
  db.contact=db.contact||[];
  db.contact.push({id:uid(),thread:id,egl:first.egl||curEgl(),pers:me.nom,par:me.nom,to:recipient,sujet:first.sujet||'Conversation',msg,date:today(),ts:Date.now(),reply:1,readBy:[me.id]});
  log('Réponse à un message de '+recipient+' dans « '+(first.sujet||'Conversation')+' »');
  save();ctChat(id);
}
function ctPub(){
  const adm=me.role==='admin',e=myEgl();
  let pub=(db.contact||[]).filter(x=>x.pub||x.sujet==='Message du site public');
  if(!adm)pub=pub.filter(x=>!e||ensNorm(x.egl)===ensNorm(e));
  pub=pub.slice().sort((a,b)=>(b.ts||0)-(a.ts||0)||(b.date||'').localeCompare(a.date||''));
  const pubBox=pub.length?`<div class=tw><table><tr><th>Date</th>${adm?'<th>Église</th>':''}<th>Expéditeur</th><th>Message</th>${adm?'<th></th>':''}</tr>${pub.map(x=>`<tr><td style="white-space:nowrap">${esc(x.date||'')}</td>${adm?`<td>${esc(x.egl||'')}</td>`:''}<td>${esc(x.pers||'')}</td><td style="white-space:pre-wrap">${esc(x.msg||'')}</td>${adm?`<td><button class=ko onclick="ctDel('${x.id}')">🗑</button></td>`:''}</tr>`).join('')}</table></div>`:'<p class=mut>Aucun message public reçu.</p>';
  const th=ctThreads();
  return `<div class=card><div class=row><div><h3 style="margin:0">💬 Messagerie</h3><p class=mut style="margin:3px 0">${adm?'Administrateur : toutes les églises, tous les utilisateurs.':'Conversations de votre église.'}</p></div><span class=tag>${th.length} conversation${th.length>1?'s':''}</span></div>
    ${th.length?`<div style="display:grid;gap:8px">${th.map(t=>{const n=t.first.pers||t.first.par||'Utilisateur';const last=t.last;return `<div class="card" style="margin:0;cursor:pointer" onclick="ctChat('${esc(t.key)}')"><div class=row><div><b>👤 ${esc(n)}</b><br><small class=mut>${esc(t.first.egl||'')} · ${esc(last.sujet||'Conversation')}</small></div>${t.unread?`<span class=tag style="background:#dff5e5;color:#176b3a">${t.unread} nouveau${t.unread>1?'x':''}</span>`:''}</div><div style="margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(last.msg||'')}</div><small class=mut>${esc(last.date||'')}</small></div>`}).join('')}</div>`:'<p class=mut>Aucune conversation interne pour le moment.</p>'}
  </div>`;
}
async function ctDel(id){if(!(await ensAsk('Supprimer ce message ?')))return;db.contact=db.contact.filter(x=>x.id!==id);save();go('contact')}
window.ctChat=ctChat;window.ctReply=ctReply;window.ctThreads=ctThreads;
function pubSent(){try{return JSON.parse(ls('egl_sent')||'[]')}catch(e){return[]}}
function pubWrite(eg){return loginUI(); /* messagerie du site public supprimée */const k=egKey(eg),mine=pubSent().filter(x=>x.egl===eg);
$('root').innerHTML=`<div class=login><div class=card style="max-width:520px;text-align:left"><h2>✉️ Écrire à ${esc(eg)}</h2><label>Votre nom</label><input id=f_wn><label>Téléphone (facultatif)</label><input id=f_wt><label>Message</label><textarea id=f_wm rows=4></textarea><p><button class=pri onclick='pubSend(_egn[${k}])'>Envoyer</button></p><p id=le class=err></p>${mine.length?`<details open><summary><b>Vos messages envoyés depuis cet appareil (${mine.length})</b></summary>${mine.slice().reverse().map(x=>`<div class=ev><small>${esc(x.date)}</small><span>${esc(x.msg)}</span></div>`).join('')}</details>`:''}<p><button onclick='pubHub(_egn[${k}])'>Retour</button></p></div></div>`}
function pubSend(eg){return; /* messagerie du site public supprimée */reload();const n=$('f_wn').value.trim(),t=$('f_wt').value.trim(),m=$('f_wm').value.trim();if(!n||!m)return $('le').textContent='Indiquez votre nom et votre message.';
db.contact=db.contact||[];db.contact.push({id:uid(),egl:eg,pers:n+(t?' ('+t+')':''),sujet:'Message du site public',msg:m,date:today(),ts:Date.now(),par:n,pub:1});if(!save()){db.contact.pop();return $('le').textContent='Message non enregistré : la mémoire de l’appareil est pleine.'}
try{const l=pubSent();l.push({egl:eg,nom:n,msg:m,date:today()});lset('egl_sent',JSON.stringify(l.slice(-30)))}catch(e){}
$('root').innerHTML=`<div class=login><div class=card><div style="font-size:46px">✅</div><h2>Message envoyé</h2><p class=mut>Merci, votre message a bien été transmis à ${esc(eg)}. Les responsables le trouveront dans « Nous écrire ».</p><div class=ev><small>${today()}</small><span>${esc(m)}</span></div><p><button onclick='pubHub(_egn[${egKey(eg)}])'>Retour</button></p></div></div>`}
function loginUI(){const vide=!ls(K);$('root').innerHTML=`<div class="login hasft">${vide?`<div class=card nd><b>📂 Nouvel appareil</b><p class=mut>Aucune donnée trouvée ici. Si vous avez déjà utilisé l’application ailleurs, importez votre sauvegarde pour retrouver vos données.</p><span class=btn onclick="this.querySelector('input').click()">Importer une sauvegarde<input class=vh type=file accept=".json,application/json" onchange=imp0(this)></span></div>`:''}<div class=card><img alt="GEGISS" src="${INTRO_LOGO}" style="max-width:150px;max-height:150px;object-fit:contain;margin:4px auto 14px;display:block"><h2>Gestion de l’Église</h2><p class=mut>${esc(db.eg.nom||'Multi-églises')}</p><label>Identifiant</label><input id=lg autocapitalize=off autocomplete=username spellcheck=false><label>Mot de passe</label><input id=pw type=password onkeydown="if(event.key==='Enter')login()"><p><button class=pri onclick=login()>Se connecter</button></p><p><button onclick=egUI('new')>🏛️ Première connexion : configurer mon église</button></p><p><button onclick=codeUI()>J’ai un code provisoire</button></p><p><button onclick=memberUI()>📨 Je suis membre : contacter le secrétariat et connaître mon compte</button></p><p><button onclick=pubCal()>🗓️ Calendrier hebdomadaire</button></p><p id=le class=err></p></div>${FOOT}</div>`}
function login(){reload();const l=$('lg').value.trim(),pw=$('pw').value,u=db.users.find(x=>x.login.toLowerCase()===l.toLowerCase());if(!u||!pwOK(u,pw)){log('Échec de connexion : '+(!u?'identifiant inconnu':'mot de passe incorrect')+' (identifiant « '+l+' »)',l||'—');save();return $('le').textContent=!u?'Identifiant inconnu. Vérifiez qu’il a été créé sur cet appareil.':'Mot de passe incorrect.'}
if(u.plan==='free'&&u.trialEnd&&Date.now()>u.trialEnd&&!u.blocked&&u.role!=='admin'){u.blocked=true;log('Compte bloqué : délai d’essai dépassé',u.nom);save()}
if(u.blocked){log('Connexion refusée (compte bloqué)',u.nom);save();return $('le').textContent='Compte bloqué. Contactez l’administrateur.'}
if(u.role!=='admin'&&window.churchOff&&churchOff(u.eglise)){log('Connexion refusée (église désactivée)',u.nom);save();return $('le').textContent='Cette église est désactivée. Contactez l’administrateur.'}
me=u;sdel('egl_adm');sset('egl_s',u.id);log('Connexion');save();app()}
function closeSessionScreen(msg){
  try{document.body.classList.remove('mo');$('root').innerHTML=`<div class="login hasft"><div class="card" style="text-align:center;max-width:620px">
    <img src="${INTRO_LOGO}" style="max-width:150px;max-height:150px;object-fit:contain;margin:4px auto 14px;display:block" alt="GEGISS">
    <h1 style="margin:4px 0">GEGISS</h1><h2 style="margin:4px 0">Gestion et Administration de l’Église</h2>
    ${msg?`<p style="font-weight:700;color:#b3372f">${esc(msg)}</p>`:''}
    <p style="font-size:22px;font-weight:700;margin:18px 0 4px">Merci</p><p style="font-size:20px;margin:0">Au revoir</p>
  </div>${FOOT}</div>`;
    $('nav')?.classList.remove('on');
  }catch(e){document.body.innerHTML='<div style="font-family:system-ui;text-align:center;padding:40px"><h2>GEGISS</h2><p>Merci</p><p>Au revoir</p></div>';}
}
function out(){
  if(!me)return;
  /* Fenêtre non bloquante : « Oui » = sauvegarder et se déconnecter ; « Non » = rester dans l'application (rien n'est fermé). */
  const old=document.getElementById('gg_outask');if(old)old.remove();
  const d=document.createElement('div');d.id='gg_outask';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,35,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML='<div style="background:#fff;color:#1b2733;border-radius:16px;padding:20px;max-width:420px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit"><h3 style="margin:0 0 8px">Se déconnecter ?</h3><p style="margin:0 0 16px;line-height:1.45">Oui : vos données sont sauvegardées puis vous êtes déconnecté.<br>Non : vous restez dans l’application.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" id="gg_outY" style="flex:1;min-width:140px;padding:12px;border:0;border-radius:10px;background:#12324a;color:#fff;font-weight:700;cursor:pointer">Oui, sauvegarder et me déconnecter</button><button type="button" id="gg_outN" style="flex:1;min-width:120px;padding:12px;border:1px solid #9aa7b4;border-radius:10px;background:#fff;color:#1b2733;font-weight:700;cursor:pointer">Non, rester</button></div></div>';
  document.body.appendChild(d);
  const fin=()=>{try{d.remove()}catch(e){}};
  d.querySelector('#gg_outN').onclick=fin;
  d.addEventListener('click',e=>{if(e.target===d)fin()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape')fin()});
  d.querySelector('#gg_outY').onclick=()=>{fin();outDo(true)};
  try{d.querySelector('#gg_outN').focus()}catch(e){}
}
function outDo(ok){
  if(!me)return;
  unbeat();
  clearInterval(window._aw); clearInterval(window._hb); clearInterval(window._tm); clearTimeout(window._logoutTimer);
  sdel('egl_adm'); sdel('egl_sk');
  let saved=false;
  if(ok){
    log('Déconnexion');
    saved=!!save();
    if(!saved){

    }
  }else{
    log('Déconnexion annulée');
  }
  sdel('egl_s');
  sdel('egl_adm'); sdel('egl_sk');
  me=null;
  window._sessionClosed=true;
  closeSessionScreen((ok&&saved)?'Session fermée et données sauvegardées.':'Session fermée.');
  window._logoutTimer=setTimeout(()=>{closeIntro();try{loginUI()}catch(e){landing()}},6000);
}
function app(){if(!me||window._sessionClosed)return;window._sessionClosed=false;if(me.role==='admin'&&ls('adm_egl')===null){const first=db.eg.nom||knownEglises()[0]||'';if(first)lset('adm_egl',first)}
$('root').innerHTML=`<header>${db.set.logo?`<img src="${SU(db.set.logo)}" onclick=tg()>`:''}<button class=mg onclick=tg()>☰ Menu<span class=lt> général</span></button><h1 onclick=tg()>${esc(curEgl()||'Gestion de l’Église')}</h1>${me.role==='admin'?`<select onchange="setAdmEgl(this.value)" style="max-width:150px;margin:0 6px" title="Église gérée actuellement">${['',...knownEglises()].map(e=>`<option value="${esc(e)}"${(ls('adm_egl')||'')===e?' selected':''}>${e?esc(e):'🌐 Toutes les églises'}</option>`).join('')}</select><button class="ok" onclick="adminSpaceUI(fedOfChurch(curEgl())||'ACO')" title="Administration ecclésiastique fédérale">🏛️ Espace Admin</button>`:''}<span class=cn>${AB[me.role]||roleLabel(me.role).slice(0,6)} ${esc(me.nom)} Connecté</span>${ss('egl_adm')?'<button onclick=back()>↩ Admin</button>':''}<button onclick=out()>🚪<span class=lt> Déconnexion</span></button></header><nav id=nav><div class=who>${esc(me.nom)}<br><small>${roleLabel(me.role)}</small></div>${GR.filter(g=>g[1].some(k=>canNav(k))).map(g=>`<details open><summary>${g[0]}</summary>${g[1].filter(k=>canNav(k)).map(k=>`<a id=n_${k} onclick="go('${k}')">${IC[k]} ${lab(k)}</a>`).join('')}</details>`).join('')}<a onclick=out() style="color:#b3372f;font-weight:600;border-top:1px solid var(--bd)">🚪 Déconnexion</a></nav><div id=bn style="display:none;position:sticky;top:52px;z-index:4;background:#fff4dc;border-bottom:2px solid var(--acc);padding:8px 14px"></div><main id=main></main><footer>© 2026 Ir IssaCanoe, Gegiss tout droits réservés.<br><a href="mailto:Issacano@gmail.com">Issacano@gmail.com</a> | <a href="tel:+243814157638">+243 814 157 638</a><br>Gegiss V1.0.0.1</footer>`;document.body.classList.remove('mo');purge();if(me.role==='admin'){clearInterval(window._aw);window._aw=setInterval(adminWatch,2000);adminWatch()}clearInterval(window._hb);window._hb=setInterval(beat,8000);beat();go('accueil');ensBadge();setTimeout(()=>{ensMigrate().catch(()=>{})},2500);setTimeout(()=>{try{ensNewNotif()}catch(e){}},1500);if(me.w&&!ss('egl_adm')){me.w=0;save();splash()}}
const tg=()=>{$('nav').classList.toggle('on');document.body.classList.toggle('mo',$('nav').classList.contains('on'))};
function strike(t){const n=me.strikes=(me.strikes||0)+1;log('Tentative refusée : '+t+' ('+n+'/3)');try{window.pxViol&&window.pxViol(String(t).slice(0,30))}catch(e){}save();if(n>=3&&me.role!=='admin'&&me.role!=='admin_limite'){me.blocked=true;save();alert('Compte bloqué après 3 tentatives. Contactez l’administrateur.');return out()}alert('⚠ '+t+' Encore '+(3-n)+' tentative(s) avant le blocage.')}
function go(m){if(!me||window._sessionClosed)return;if(!can(m)){const n=me.strikes=(me.strikes||0)+1;log('Tentative d’accès non autorisée : '+lab(m)+' ('+n+'/3)');try{window.pxViol&&window.pxViol(m)}catch(e){}if(n>=3){me.blocked=true;save();alert('Compte bloqué après 3 tentatives non autorisées. Contactez l’administrateur.');return out()}save();return alert('⚠ Accès refusé : « '+lab(m)+' » ne fait pas partie de vos autorisations. Encore '+(3-n)+' tentative(s) avant le blocage de votre compte.')}
cur=m;att=[];try{ensRecStop(1)}catch(e){}if(innerWidth<800){$('nav').classList.remove('on');document.body.classList.remove('mo')}document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('cur',a.id==='n_'+m));try{if(typeof V[m]!=='function')throw new Error('Vue indisponible : '+m);$('main').innerHTML=V[m]();if(P[m])P[m]();scrollTo(0,0)}catch(e){console.error('Erreur ouverture module '+m,e);let ok=false;try{if(typeof window.__pxHeal==='function'&&typeof V[m]==='function'&&window.__pxHeal(e)){$('main').innerHTML=V[m]();if(P[m])P[m]();scrollTo(0,0);ok=true}}catch(e2){console.error('2e essai module '+m,e2)}if(!ok)$('main').innerHTML=`<div class=card><h2>${esc(lab(m))}</h2><p class=mut>Une erreur a empêché l'ouverture de ce module. Les données ne sont pas supprimées.</p><p><small class=mut>Détail technique : ${esc((e&&e.message)||'inconnu')}</small></p><button class=pri onclick=go('${String(m).replace(/[^a-z0-9_]/gi,'')}')>↻ Réessayer</button> <button onclick=go('accueil')>← Retour à l'accueil</button></div>`;}}
/* Finance */
function devRecus(){try{return own((db.developpement&&db.developpement.transferts)||[]).filter(t=>t&&t.st==='Reçu'&&(+t.montant)>0).map(t=>({d:(t.receivedAt?new Date(t.receivedAt).toLocaleDateString('en-CA'):(t.date||'')),dev:t.dev||'USD',m:+t.montant,cat:'Développement',s:'E',l:t.responsable||'',lb:'Fonds Développement reçu : '+(t.motif||''),pay:t.receivedBy||'',app:''}))}catch(e){return[]}}
const mv=()=>[...devRecus(),...own(db.entrees).map(e=>({d:e.date,dev:e.dev,m:+e.montant,cat:e.type,s:'E',l:e.pers,lb:e.type+' : '+e.pers,pay:'',app:''})),...own(db.camp).map(e=>({d:e.date,dev:e.dev,m:+e.montant,cat:'Camp meeting',s:'E',l:e.pers,lb:'Camp meeting : '+e.pers,pay:'',app:''})),...own(db.sorties).filter(o=>o.st==='Archivée').map(o=>({d:o.dp||o.date,dev:o.dev,m:+o.montant,cat:o.cat==='Camp meeting'?'Camp meeting':o.motif,s:'S',l:o.benef,lb:o.motif+' ('+o.benef+')',pay:o.payeur,app:o.pas})),...own(db.transferts||[]).filter(t=>t.dir).map(t=>({d:t.date,dev:t.dev,m:+t.montant,cat:t.type==='versCM'?(t.dir==='S'?'Trésorerie':'Camp meeting'):(t.dir==='S'?'Camp meeting':'Trésorerie'),s:t.dir,l:t.lb,lb:t.lb,pay:t.par,app:''}))];
const bal=(d,c)=>{const sv=window.__srvSolde&&window.__srvSolde(d,c?'camp':'caisse');return sv!=null?sv:((c?db.rc:db.ro)[d]||0)+mv().filter(x=>x.dev===d&&(x.cat==='Camp meeting')===!!c).reduce((a,x)=>a+(x.s==='E'?x.m:-x.m),0)};
const engaged=(d,c)=>own(db.sorties).filter(o=>o.st==='Validée'&&o.dev===d&&(o.cat==='Camp meeting')===!!c).reduce((a,o)=>a+ +o.montant,0);
const balCards=()=>`<div class=grid>${DEV.map(d=>{const b=bal(d);return `<div class=card><small>Solde trésorerie ${d}</small><div class=big style="${b<0?'color:#b3372f':''}">${fmt(b)}</div></div>`}).join('')}${DEV.map(d=>`<div class=card><small>Solde camp meeting ${d}</small><div class=big style="${bal(d,1)<0?'color:#b3372f':''}">${fmt(bal(d,1))}</div></div>`).join('')}</div><p class=mut><small>Sorties validées en attente de paiement : ${DEV.map(d=>d+' '+fmt(engaged(d,0)+engaged(d,1))).join(' · ')}</small></p>${usageAlert()}`;
function usageAlert(){if(me.role!=='tresorier'&&(me.role!=='admin'&&!GL(['finance'],'view')))return'';const w=[];DEV.forEach(d=>{const E=mv().filter(x=>x.dev===d&&x.s==='E').reduce((n,x)=>n+x.m,0),S=mv().filter(x=>x.dev===d&&x.s==='S').reduce((n,x)=>n+x.m,0);if(E>0&&S/E>=.9)w.push(d+' : '+(S/E*100).toFixed(0)+'% des fonds déjà utilisés')});return w.length?`<div class=card style="border:2px solid var(--ko)"><b>⚠ Alerte trésorerie</b><br>${w.join('<br>')} — le solde restant risque de ne pas couvrir les prochaines opérations.</div>`:''}
function rng(t,d){const n={mois:1,trim:3,sem:6,an:12}[t],y=d.getFullYear(),s=t==='an'?0:Math.floor(d.getMonth()/n)*n;return[new Date(y,s,1),new Date(y,s+n,1)]}
const perSel=(id,fn,v)=>`<select id=${id} onchange=${fn}>${[['mois','Mois'],['trim','Trimestre'],['sem','6 mois'],['an','Année']].map(o=>`<option value=${o[0]}${o[0]===v?' selected':''}>${o[1]}`).join('')}</select>`;
const repBox=(sc,m)=>{const k=sc+m;return `<div class=card><div class=row><h3>${m==='C'?'Rapport de la comptabilité':'État financier'} ${sc==='camp'?'du camp meeting':''}</h3><button onclick="prR('${k}','${sc}','${m}')">🖨 Imprimer</button></div><div class=row><div>${perSel('rp'+k,`rep('${sc}','${m}')`,'mois')} <label style=margin-left:8px>Du <input type=date id=rdF${k} onchange=rep('${sc}','${m}')></label> <label>Au <input type=date id=rdT${k} onchange=rep('${sc}','${m}')></label> <select id=rs${k} onchange="rep('${sc}','${m}')"><option value=ES>Entrées et sorties<option value=E>Entrées<option value=S>Sorties</select> <select id=rv${k} onchange="rep('${sc}','${m}')"><option value=A>${DEV.join(' et ')}${DEV.map(d=>`<option>${d}`).join('')}</select></div></div><div id=ro${k}></div></div>`};
const SDA_LOGO='https://cdn.adventist.org/adventist-logo/2/symbol/adventist-symbol--black.svg';
function rptHead(o){o=o||{};let eg='';try{eg=curEgl()||''}catch(e){}const org=o.org||('<b>Mission Évangélique des Adventistes du 7ème Jour</b>'+(eg?'<br><b>Église locale de '+esc(eg)+'</b>':''));return '<div class="rh" data-rpt-head><img class="rh-logo" alt="Logo de l’Église Adventiste du Septième Jour" src="'+SDA_LOGO+'"><div class="rh-org">'+org+'</div><div class="rh-sp"></div></div>'}
window.rptHead=rptHead;window.SDA_LOGO=SDA_LOGO;
function rptPrepare(html){html=String(html==null?'':html);if(!/data-rpt-head/.test(html)){let org=null;html=html.replace(/<div class=["']?lettr["']?>([\s\S]*?)<\/div>/,(m,inner)=>{if(org===null)org=inner;return''});const eg=esc(curEgl()||'');if(eg)html=html.replace(new RegExp('^\\s*<h2>'+eg.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'</h2>'),'');org=org?org.replace(/<br\s*\/?>\s*/gi,'<br>').replace(/<span>([\s\S]*?)<\/span>/g,'$1'):null;html=rptHead(org?{org}:{})+html}
if(!/rp-foot/.test(html)){let who='';try{who=me&&me.nom?' par '+esc(me.nom):''}catch(e){}html+='<div class="rp-foot"><span>Imprimé le '+new Date().toLocaleDateString('fr-FR')+who+'</span><span>GEGISS — Gestion et administration de l’Église</span></div>'}
return '<div class="rp">'+html+'</div>'}
window.rptPrepare=rptPrepare;
function printDoc(html){html=rptPrepare(html);const w=window.open('','_blank');if(!w){alert('Le navigateur a bloqué l’ouverture de la fenêtre d’impression. Autorisez les fenêtres pop-up pour ce site puis réessayez.');return}
const css=(document.getElementById('rptCss')||{}).textContent||'';
w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Rapport</title><style>@page{size:A4;margin:14mm 12mm 16mm}body{margin:0;padding:18px;max-width:900px;margin:0 auto;background:#fff}@media print{body{padding:0;max-width:none}}'+css+'</style></head><body>'+html+'</body></html>');
w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},350)}
function prR(k,sc,m){const per={mois:'Mois',trim:'Trimestre',sem:'6 mois',an:'Année'}[$('rp'+k).value]||'Période personnalisée';const du=$('rdF'+k)?.value||'—',au=$('rdT'+k)?.value||'—';const rows=mv().filter(x=>((x.cat==='Camp meeting')===(sc==='camp'))).filter(x=>{const a=du!=='—'?new Date(du+'T00:00'):null,b=au!=='—'?new Date(au+'T23:59:59'):null,d=new Date(x.d+'T00:00');return (!a||d>=a)&&(!b||d<=b)});const pay=[...rows].reverse().find(x=>x.pay)?.pay||'—',app=[...rows].reverse().find(x=>x.app)?.app||'—';printDoc(`<div class=lettr><b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>Église locale de ${esc(curEgl())}</b></div><h3>${m==='C'?'Rapport de la comptabilité':'État financier'} ${sc==='camp'?'du camp meeting':''}</h3><p>Période : ${esc(per)} — Du <b>${esc(du)}</b> au <b>${esc(au)}</b>. Édité par ${esc(me.nom)} le ${today()}.</p>${$('ro'+k).innerHTML}<div style="margin-top:45px;display:flex;justify-content:space-between;gap:40px;text-align:center"><div style="width:48%"><b>Trésorier ayant payé</b><br><br>${esc(pay)}</div><div style="width:48%"><b>Pasteur ayant validé</b><br><br>${esc(app)}</div></div>`)}
const repBoth=sc=>repBox(sc,'C')+repBox(sc,'F'),repRun=sc=>{rep(sc,'C');rep(sc,'F')};
function rep(sc,m){const k=sc+m,cv=$('rv'+k).value,z=$('rs'+k).value,[a,b]=((($('rdF'+k)?.value)&&($('rdT'+k)?.value))?[new Date($('rdF'+k).value+'T00:00'),new Date(new Date($('rdT'+k).value+'T00:00').getTime()+86400000)]:rng($('rp'+k).value,new Date((today())+'T00:00'))),L=mv().filter(x=>{const d=new Date(x.d+'T00:00');return d>=a&&d<b&&((x.cat==='Camp meeting')===(sc==='camp'))&&z.includes(x.s)&&(cv==='A'||x.dev===cv)}).sort((x,y)=>x.d<y.d?-1:1);
$('ro'+k).innerHTML=!L.length?'<p class=mut>Aucun rapport à afficher pour cette opération.</p>':(cv==='A'?DEV:[cv]).map(d=>{const l=L.filter(x=>x.dev===d);if(!l.length)return `<h4>${d}</h4><p class=mut>Aucune opération en ${d}.</p>`;const sm=t=>l.filter(x=>x.s===t).reduce((n,x)=>n+x.m,0),E=sm('E'),S=sm('S');
if(m==='C'){let c=0;return `<h4>${d}</h4><div class=tw><table><tr><th>Date<th>Libellé<th>Mont crédit ${d}<th>Mont débit ${d}<th>Solde ${d}<th>Payée par<th>Approuvé par</tr>${l.map(x=>{c+=x.s==='E'?x.m:-x.m;return `<tr><td>${x.d}<td>${esc(x.lb)}<td>${x.s==='E'?fmt(x.m):''}<td>${x.s==='S'?fmt(x.m):''}<td>${fmt(c)}<td>${esc(x.pay||'—')}<td>${esc(x.app||'—')}`}).join('')}<tr><th colspan=2>Total ${d}<th>${fmt(E)}<th>${fmt(S)}<th>${fmt(E-S)}<th><th></tr></table></div>`}
return `<h4>${d}</h4><p>Total entrées : <b>${fmt(E)}</b> Total sorties : <b>${fmt(S)}</b> Solde de la période : <b style="${E-S<0?'color:#b3372f':''}">${fmt(E-S)}</b><br>Solde de trésorerie à ce jour : <b>${fmt(bal(d,sc==='camp'?1:0))} ${d}</b></p>`+['E','S'].map(t=>[...new Set(l.filter(x=>x.s===t).map(x=>x.cat))].map(c=>{const v=l.filter(x=>x.s===t&&x.cat===c).reduce((n,x)=>n+x.m,0),T=t==='E'?E:S,p=T?v/T*100:0;return `<div class=bar><span>${t==='E'?'Entrée':'Sortie'} : ${esc(c)}, ${fmt(v)} (${p.toFixed(1)} %)</span><i style="width:${p}%"></i></div>`}).join('')).join('')}).join('')}

/* V1.3 — corrections demandées : membres + champs obligatoires */
setTimeout(function(){
  try{
    /* Ne pas reconstruire S.membres ici : sa définition complète ci-dessous contient notamment Âge et Département.
       Cette correction conserve donc la structure et évite d'effacer ces deux colonnes après le chargement. */
    const _svMember=sv;
    sv=function(m,id){
      if(m==='membres'){const req=[['f_nom','Nom'],['f_sexe','Sexe'],['f_categorie','Catégorie'],['f_tel','Téléphone'],['f_adr','Adresse'],['f_statut','Statut'],['f_date','Date d’adhésion']];const miss=req.find(x=>!$(x[0])?.value?.trim());if(miss)return alert('Le champ « '+miss[1]+' » est obligatoire.');}
      return _svMember(m,id);
    };
  }catch(e){console.warn(e)}
},0);

/* CRUD générique */
const D={date:today(),dev:'USD',src:'Caisse',statut:'Membre',type:'Offrande',etat:'Prévue'};
const S={bapteme:{c:'bapteme',t:'Baptême',f:[['nom','Nom du baptisé'],['date','Date baptisé','date'],['age','Années depuis le baptême'],['pasteur','Nom du Pasteur'],['observation','Observation','area'],['actif','Membre actif de l’église',['Oui','Non']],['eglise','Nom de l’église']],cols:['nom','date','age','pasteur','observation','actif','eglise']},
membres:{c:'membres',t:'Membres',f:[['nom','Nom complet'],['sexe','Sexe',['M','F']],['bapt','Date baptême','date'],['categorie','Catégorie',['Hommes','Femmes','Enfants']],['age','Âge'],['tel','Téléphone'],['email','Adresse e-mail'],['adr','Adresse'],['dept','Département','depts'],['statut','Statut',['Membre','Inactif','Transfert demandé','Transféré','Censuré','Radié','Témoignage']],['date','Date d’adhésion','date']],cols:['nom','sexe','bapt','categorie','age','tel','dept','statut','date']},
depts:{c:'depts',t:'Départements',f:[['nom','Nom du département'],['resp','Départementaire (responsable)','membres']],cols:['nom','resp','membres']},
acts:{c:'acts',t:'Activités',f:[['nom','Nom de l’activité'],['lieu','Lieu'],['date','Date','date'],['dept','Département','depts'],['budget','Budget','number'],['plan','Plan d’action','area'],['etat','État de l’activité',['Prévue','Réalisée','Non réalisée']]],cols:['nom','lieu','date','dept','resp','budget','etat']},
camp:{c:'camp',t:'Camp meeting : contributions',f:[['pers','Contributeur','membres'],['lieu','Lieu'],['montant','Montant','number'],['dev','Devise',DEV],['src','Source',['Caisse','Banque']],['date','Date','date']],cols:['pers','lieu','montant','dev','src','date']},
finance:{c:'entrees',t:'Entrées (dîmes, offrandes, autres)',f:[['pers','Membre','membres'],['type','Nature',['Dîme','Offrande','Autre']],['montant','Montant','number'],['dev','Devise',DEV],['src','Source',['Caisse','Banque']],['date','Date','date']],cols:['pers','type','montant','dev','src','date']},
statsSec:{c:'cultes',t:'Cultes et présences',f:[['date','Date du culte','date'],['type','Culte',['Culte dominical','Prière','Autre']],['h','Hommes','number'],['f','Femmes','number'],['e','Enfants','number'],['v','Visiteurs','number']],cols:['date','type','h','f','e','v']},
contact:{c:'contact',t:'Messages reçus',f:[['pers','Expéditeur'],['sujet','Sujet'],['msg','Message','area'],['date','Date','date']],cols:['pers','sujet','msg','date']}};
function ageFromBapt(d){if(!d)return '';const b=new Date(d+'T00:00:00'),n=new Date();if(Number.isNaN(b.getTime())||b>n)return '';let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;return String(Math.max(0,a));}
const fld=([k,l,o],v)=>`<label>${l}</label>`+(o==='area'?`<textarea id=f_${k}>${esc(v)}</textarea>`:Array.isArray(o)||o==='depts'||o==='membres'?`<select id=f_${k}><option value="">—</option>${(o==='depts'?own(db.depts).map(d=>d.nom):o==='membres'?own(db.membres).map(d=>d.nom):o).map(x=>`<option${x==v?' selected':''}>${esc(x)}</option>`).join('')}</select>`:`<input id=f_${k} type=${o||'text'} value="${esc(v)}">`);
/* V1.72 : affichage du module Baptême identique à celui de l'administrateur (les droits réels restent contrôlés à chaque action) */
function bpUD(m){try{return m==='bapteme'&&!!window.BP&&typeof BP.ud==='function'&&BP.ud()}catch(e){return false}}
function list(m,x=''){const s=S[m];let r=own(db[s.c]);if(m==='contact')r=r.filter(x=>!x.pub&&x.sujet!=='Message du site public');if(me.role==='departement'){if(m==='acts')r=r.filter(a=>a.dept===me.dept);if(m==='depts')r=r.filter(a=>a.nom===me.dept)}
const addBtn=(m==='depts'&&me.role==='departement')?'':((canAct(m,'add')||bpUD(m))?`<button class=pri onclick="frm('${m}')">+ Ajouter</button>`:'');
return x+`<div class=card><div class=row><h3>${s.t}</h3>${m==='bapteme'?`<span class=tag>${r.length} baptisé(s)</span>`:''}${addBtn}${m==='membres'&&pinOK()?` <button onclick="pinBulk()">🔑 Codes</button>`:''}</div>`+(r.length?`<div class=tw><table><tr>${s.cols.map(c=>`<th>${(s.f.find(f=>f[0]===c)||[0,c==='membres'?'Membres liés':'Départementaire'])[1]}</th>`).join('')}<th></th></tr>${r.map(o=>`<tr>${s.cols.map(c=>`<td>${c==='age'?esc(ageFromBapt(m==='bapteme'?o.date:o.bapt)||o.age||'—'):c==='dept'&&m==='membres'?esc(o.dept||o.departement||'—'):c==='montant'||c==='budget'?fmt(o[c]||0):c==='membres'&&m==='depts'?esc(db.membres.filter(mm=>(!mm.egl||mm.egl===o.egl)&&((mm.dept||mm.departement)===o.nom)).map(mm=>mm.nom).join(', ')||'—'):esc(o[c]??'—')}</td>`).join('')}<td>${(canAct(m,'edit')||bpUD(m))?`<button onclick="frm('${m}','${o.id}')">✎</button>`:''}${m==='membres'&&pinOK()?` <button onclick="pinReset('${o.id}')" title="Code membre">${o.pinh?'🔑':'🔓'}</button>`:''}${(canAct(m,'delete')||bpUD(m))?` <button onclick="del('${s.c}','${o.id}')">🗑</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun élément à afficher.</p>')+'</div>'}
function frm(m,id){if(!canAct(m,id?'edit':'add'))return denyAction(m,id?'edit':'add');const s=S[m],r=id?db[s.c].find(x=>x.id===id):{...D,dept:me.role==='departement'?me.dept:''};$('main').innerHTML=`<div class=card><h3>${id?'Modifier':'Ajouter'} : ${s.t}</h3>${s.f.map(f=>f[0]==='age'?`<label>${m==='bapteme'?'Années depuis le baptême':'Âge'} <small class=mut>(calculé automatiquement depuis la date de baptême)</small></label><input id=f_age type=number readonly value="${esc(ageFromBapt(r.bapt)||r.age||'')}">`:fld(f,r[f[0]]??'')).join('')}${m==='membres'?`<div id=censBox style="display:${r.statut==='Censuré'?'block':'none'}"><label>Durée de la censure</label><select id=f_censDuree onchange=censCalc()>${[1,2,3,4,5,6,9,12].map(n=>`<option value=${n}${+r.censDuree===n?' selected':''}>${n} mois</option>`).join('')}</select><label>Censuré à partir du</label><input id=f_censDebut type=date value="${r.censDebut||today()}" onchange=censCalc()><label>Prendra fin le</label><input id=f_censFin type=date value="${r.censFin||''}"></div>`:''}${m==='membres'&&id&&pinOK()?pinBlock(r):''}<div class=row><button class=pri onclick="sv('${m}','${id||''}')">Enregistrer</button><button onclick="go('${m}')">Annuler</button></div></div>`;
if(m==='bapteme'){const bd=$('f_date'),ag=$('f_age');if(bd&&ag){const calcAge=()=>{ag.value=ageFromBapt(bd.value);ag.dispatchEvent(new Event('input',{bubbles:true}))};bd.addEventListener('input',calcAge);bd.addEventListener('change',calcAge);bd.addEventListener('blur',calcAge);calcAge()}}
if(m==='membres'){const sel=$('f_statut');if(sel)sel.onchange=toggleCens;const bd=$('f_bapt'),ag=$('f_age');if(bd&&ag){const calcAge=()=>{ag.value=ageFromBapt(bd.value);ag.dispatchEvent(new Event('input',{bubbles:true}))};bd.addEventListener('input',calcAge);bd.addEventListener('change',calcAge);bd.addEventListener('blur',calcAge);calcAge()}censCalc()}}
function toggleCens(){const b=$('censBox');if(b)b.style.display=$('f_statut').value==='Censuré'?'block':'none'}
function censCalc(){const d=$('f_censDebut'),n=$('f_censDuree'),fn=$('f_censFin');if(!d||!n||!fn||!d.value)return;const dt=new Date(d.value+'T00:00');dt.setMonth(dt.getMonth()+ +n.value);fn.value=dt.toISOString().slice(0,10)}
function sv(m,id){if(!canAct(m,id?'edit':'add'))return denyAction(m,id?'edit':'add');const s=S[m],o={egl:curEgl()};s.f.forEach(f=>o[f[0]]=$('f_'+f[0]).value.trim());if(!o[s.f[0][0]])return alert('Le champ « '+s.f[0][1]+' » est obligatoire.');if((m==='finance'||m==='camp')&&!chkMembre(o.pers))return;
if('montant'in o&&!(+o.montant>0))return alert('Saisissez un montant supérieur à 0.');
if(m==='depts'&&o.resp&&!db.membres.some(x=>x.nom===o.resp))return strike('Le départementaire « '+o.resp+' » n’est pas répertorié dans la base des membres. Enregistrez-le d’abord dans Membres.');
if(m==='acts'){if(me.role==='departement')o.dept=me.dept;if(!o.dept)return alert('Choisissez le département.');const d=db.depts.find(x=>nz(x.nom)===nz(o.dept)&&(!x.egl||sameE(x.egl,o.egl)));o.resp=d?(d.resp||((db.users||[]).find(u=>u.role==='departement'&&nz(u.dept)===nz(o.dept)&&sameE(u.eglise,o.egl))||{}).nom||'') :''}
if(m==='bapteme'){o.age=ageFromBapt(o.date);o.actif=o.actif||'Oui';if(o.actif==='Oui'&&!o.eglise)o.eglise=curEgl();/* V1.69 : plus de création ni de modification automatique de membre à l'enregistrement d'un baptême (intégration explicite : onglet Intégration) */}
if(m==='membres'){o.age=ageFromBapt(o.bapt);o.dept=(o.dept||o.departement||'').trim();if(o.dept){const d=db.depts.find(x=>x.nom===o.dept&&(!x.egl||x.egl===o.egl));if(!d)return alert('Le département « '+o.dept+' » n’est pas encore enregistré dans le menu Départements de cette église. Enregistrez d’abord le département, puis sélectionnez-le pour le membre.');o.dept=d.nom;o.departement=o.dept;}else{o.departement='';}if(o.statut==='Censuré'){o.censDuree=$('f_censDuree').value;o.censDebut=$('f_censDebut').value;o.censFin=$('f_censFin').value;if(!o.censFin)return alert('Indiquez la durée de la censure.')}else{o.censDuree='';o.censDebut='';o.censFin=''}}
if(m==='depts'){const old=id?db.depts.find(x=>x.id===id):null;if(old&&old.nom!==o.nom){db.membres.forEach(x=>{if(x.dept===old.nom&&(!x.egl||x.egl===o.egl))x.dept=o.nom});db.acts.forEach(x=>{if(x.dept===old.nom&&(!x.egl||x.egl===o.egl))x.dept=o.nom});db.users.forEach(u=>{if(u.dept===old.nom)u.dept=o.nom})}
if(o.resp){const mb=db.membres.find(x=>x.nom===o.resp&&x.egl===o.egl)||db.membres.find(x=>x.nom===o.resp);if(mb)mb.dept=o.nom}}
if(id)Object.assign(db[s.c].find(x=>x.id===id),o);else{const nid=uid();if(m==='membres'){const pn=genPin();o.pinh=pinH(nid,pn);window._newPin={nom:o.nom,tel:o.tel,pin:pn}}db[s.c].push({id:nid,...o,par:me.nom,ts:Date.now()})}if(m==='membres'||m==='depts')syncMemberDepartments();log((id?'Modification : ':'Création : ')+s.t+' / '+o[s.f[0][0]]);save();go(m);if(window._newPin){const n=window._newPin;window._newPin=null;pinShow([n],'Code du nouveau membre')}}
async function del(c,id){const mm=Object.keys(S).find(k=>S[k].c===c);if(mm&&!canAct(mm,'delete'))return denyAction(mm,'delete');if(c==='users'&&id===me.id)return alert('Vous ne pouvez pas supprimer votre propre compte.');if(c==='users'&&db.users.find(u=>u.id===id).role==='admin'&&db.users.filter(u=>u.role==='admin').length<=1)return alert('Il doit rester au moins un administrateur.');if(!await ensAsk('Supprimer cet élément ? Il ira dans la corbeille.'))return;const i=db[c].findIndex(x=>x.id===id);db.trash.push({c,r:db[c].splice(i,1)[0],t:new Date().toLocaleString('fr-FR')});log('Suppression ('+c+')');save();go(cur)}
/* Pièces jointes */
const attUI=()=>`<span class=btn onclick="this.querySelector('input').click()">📎 Joindre un fichier<input class=vh type=file multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" onchange=addF(this)></span> <span class=btn onclick="this.querySelector('input').click()">📷 Prendre une photo<input class=vh type=file accept="image/*" capture=environment onchange=addF(this)></span><p class=mut><small>Images, PDF ou Word (2 Mo max par document).</small></p><div id=al></div>`;
const rAtt=()=>{$('al').innerHTML=att.map((a,i)=>`<span class=chip>${esc(a.n)} <b onclick="att.splice(${i},1);rAtt()">×</b></span>`).join('')};
const pj=a=>(a||[]).map(x=>`<a class=chip download="${esc(x.n)}" href="${SU(x.d)}">📎 ${esc(x.n)}</a>`).join('')||'<small class=mut>Aucune pièce jointe</small>';
function comp(f,max,cb){const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.6))};i.onerror=()=>alert('Image illisible : '+f.name);i.src=r.result};r.readAsDataURL(f)}
function addF(el){[...el.files].forEach(f=>{if(f.type.startsWith('image/'))comp(f,900,d=>{att.push({n:f.name||'photo.jpg',d});rAtt()});else if(f.size>2097152)alert('Fichier trop lourd (max 2 Mo) : '+f.name);else{const r=new FileReader();r.onload=()=>{att.push({n:f.name,d:r.result});rAtt()};r.readAsDataURL(f)}});el.value=''}
function askInput(title,hint,defVal,cb){const prev=document.getElementById('askBox');if(prev)prev.remove();
const d=document.createElement('div');d.id='askBox';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;display:flex;align-items:center;justify-content:center;padding:16px';
d.innerHTML=`<div class=card style="max-width:420px;width:100%"><h4>${esc(title)}</h4>${hint?`<p class=mut><small>${esc(hint)}</small></p>`:''}<textarea id=askVal rows=3 style="width:100%;box-sizing:border-box">${esc(defVal||'')}</textarea><div class=row style="margin-top:8px"><button class=pri onclick=askOk()>Confirmer</button><button onclick=askCancel()>Annuler</button></div></div>`;
document.body.appendChild(d);window.__askCb=cb;setTimeout(()=>{const t=$('askVal');if(t){t.focus();t.select&&t.select()}},60)}
function askOk(){const t=$('askVal'),v=t?t.value.trim():'',cb=window.__askCb,b=document.getElementById('askBox');if(b)b.remove();window.__askCb=null;if(cb)cb(v)}
function askCancel(){const b=document.getElementById('askBox');if(b)b.remove();window.__askCb=null}
/* Sorties */
const chkMembre=nom=>{if(!nom)return true;const m=db.membres.find(x=>x.nom===nom);if(m&&['Transfert demandé','Transféré','Radié'].includes(m.statut)){alert('« '+nom+' » est '+(m.statut==='Radié'?'radié':'transféré')+' : ce membre ne peut plus bénéficier d’aucune opération. Prévenez le secrétariat si cela semble une erreur.');return false}return true};
const nref=(p,a)=>{const y=new Date().getFullYear();return p+'-'+y+'-'+String(a.filter(x=>(x.ref||'').includes('-'+y+'-')).length+1).padStart(3,'0')};
function frmS(pre={}){att=[];$('main').innerHTML=`<div class=card><h3>Nouvelle sortie</h3>`+[['benef','Nom du bénéficiaire','membres'],['dept','Fédération bénéficiaire',(window.FEDBEN?window.FEDBEN():[''])],['motif','Motif'],['montant','Montant','number'],['dev','Devise',DEV],['cat','Rubrique',['Trésorerie','Camp meeting']],['src','Source',['Caisse','Banque']],['date','Date','date']].map(f=>fld(f,{...D,cat:'Trésorerie',...pre}[f[0]]||'')).join('')+`<label>Pièce justificative</label>${attUI()}<div class=row><button class=pri onclick=svS()>Enregistrer la sortie</button><button onclick="go('sorties')">Annuler</button></div></div>`}
function svS(){const g=k=>$('f_'+k).value.trim(),o={egl:curEgl(),benef:g('benef'),dept:g('dept'),motif:g('motif'),montant:g('montant'),dev:g('dev'),cat:g('cat'),src:g('src'),date:g('date')};
if(!o.benef||!o.motif||!o.dev||!o.cat||!o.date)return alert('Bénéficiaire, motif, devise, rubrique et date sont obligatoires.');if(!chkMembre(o.benef))return;if(!(+o.montant>0))return alert('Saisissez un montant supérieur à 0.');if(!att.length)return alert('Joignez une pièce justificative (fichier ou photo).');
db.sorties.push({id:uid(),ref:nref('SRT',db.sorties),...o,att:[...att],st:'Créée',tres:me.nom,h:[{s:'Créée',par:me.nom,d:new Date().toLocaleString('fr-FR')}]});log('Création sortie : '+o.benef+' '+o.montant+' '+o.dev);save();go('sorties')}
function so(id,a){const o=db.sorties.find(x=>x.id===id),now=new Date().toLocaleString('fr-FR');
const done=()=>{o.h.push({s:o.st,par:me.nom,d:now});log('Sortie '+o.ref+' : '+o.st);save();go(cur)};
if(a==='env'&&isT()){if(!o.att.length)return alert('Joignez une pièce justificative avant l’envoi.');if(!chkMembre(o.benef))return;const c=o.cat==='Camp meeting'?1:0,disp=bal(o.dev,c)-engaged(o.dev,c);if(+o.montant>disp*.98)return alert('Solde insuffisant : cette sortie dépasserait 98% du solde disponible ('+fmt(disp)+' '+o.dev+' restant, compte tenu des sorties déjà validées en attente de paiement). Opération bloquée avant l’envoi au Pasteur.');o.st='Envoyée au Pasteur';done()}
else if(a==='val'&&isP()){askInput('Signature électronique','Tapez votre nom pour valider et signer cette sortie.',me.nom,sg=>{if(!sg)return;o.st='Validée';o.pas=me.nom;o.dv=today();o.sig=sg;done()})}
else if(a==='ref'&&isP()){askInput('Motif du refus','Expliquez pourquoi cette sortie est refusée.','',n=>{o.st='Refusée';o.pas=me.nom;o.dv=today();o.note=n;done()})}
else if(a==='pay'&&isT()){if(!chkMembre(o.benef))return;const disp=bal(o.dev,o.cat==='Camp meeting'?1:0);if(+o.montant>disp)return alert('Solde insuffisant : solde réel disponible '+fmt(disp)+' '+o.dev+', opération de '+fmt(o.montant)+' '+o.dev+'. Le paiement n’est pas exécuté.');o.h.push({s:'Payée',par:me.nom,d:now});o.st='Archivée';o.payeur=me.nom;o.dp=today();done()}
}
const sc=o=>{const B=(a,l,c='')=>`<button class="${c}" onclick="so('${o.id}','${a}')">${l}</button>`;let b='';if(isT()&&o.st==='Créée')b=B('env','Envoyer au Pasteur','pri');if(isP()&&o.st==='Envoyée au Pasteur')b=B('val','Valider et signer','ok')+B('ref','Refuser','ko');if(isT()&&o.st==='Validée')b=B('pay','Payer','pri');if((me.role==='admin'||GL(['sorties'],'delete')))b+=` <button onclick="del('sorties','${o.id}')">🗑</button>`;
return `<div class=card><div class=row><b>${o.ref} : ${esc(o.benef)}</b><span class=tag>${o.st}</span></div><p class=mut><small>${(o.h||[]).map(x=>x.s+' ('+esc(x.par)+', '+x.d+')').join(' → ')}</small></p><p>${fmt(o.montant)} ${o.dev}, ${esc(o.cat)}, ${esc(o.src)}<br>Fédération bénéficiaire : ${esc(o.dept)||'—'}<br><small>${esc(o.motif)}. Le ${o.date}. Trésorier : ${esc(o.tres)}${o.note?'. Motif du refus : '+esc(o.note):''}${o.pas?'. Pasteur : '+esc(o.pas)+(o.sig?' — signé : '+esc(o.sig):''):''}</small></p>${pj(o.att)}<div class=row>${b}</div></div>`};
const aT=o=>`<div class=card><b>${o.ref}</b> <span class=tag>Archivée</span><p>Nom du bénéficiaire : <b>${esc(o.benef)}</b><br>Fédération bénéficiaire : ${esc(o.dept)||'—'}<br>Montant : ${fmt(o.montant)} ${o.dev} (${esc(o.motif)})<br>Trésorier qui a validé le paiement : ${esc(o.payeur)} (${o.dp})<br>Pasteur qui a donné son aval : ${esc(o.pas)}${o.sig?' (signé : '+esc(o.sig)+')':''}<br>Date du document validé : ${o.dv}</p>${pj(o.att)}<p><button onclick="prT('${o.id}')">🖨 Imprimer</button></p></div>`;
function prT(id){const o=db.sorties.find(x=>x.id===id);printDoc(`<h2>${esc(curEgl())}</h2><h3>${esc(o.ref)} : sortie de trésorerie</h3><p>Bénéficiaire : ${esc(o.benef)}<br>Fédération bénéficiaire : ${esc(o.dept)||'—'}<br>Montant : ${fmt(o.montant)} ${o.dev}<br>Motif : ${esc(o.motif)}<br>Date : ${o.date}<br>Trésorier ayant payé : ${esc(o.payeur)}<br>Pasteur : ${esc(o.pas)}${o.sig?' — signé : '+esc(o.sig):''}<br>Date de validation : ${o.dv||''}</p><h4>Historique</h4><ul>${(o.h||[]).map(x=>`<li>${x.d} — ${x.s} par ${esc(x.par)}</li>`).join('')}</ul>`)}
/* Secrétariat */
const DT=['Demande de transfert','Lettre de témoignage','Lettre de transfert','Lettre','PV','Rapport','Autre document'];
function frmD(){att=[];$('main').innerHTML=`<div class=card><h3>Nouveau document</h3>`+[['type','Type',DT],['sens','Sens',['Entrant','Sortant']],['objet','Objet'],['contenu','Contenu','area'],['mb','Membre concerné (lier la lettre)','membres'],['nm','Ou nouveau membre (nom), pour un témoignage ou un transfert'],['avis','Avis reçu (ex. Ministère personnel, Pasteur) — facultatif']].map(f=>fld(f,'')).join('')+`<label>Pièces jointes</label>${attUI()}<div class=row><button class=pri onclick=svD()>Enregistrer</button><button onclick="go('secretariat')">Annuler</button></div></div>`}
function svD(){const g=k=>$('f_'+k).value.trim(),o={egl:curEgl(),type:g('type'),sens:g('sens'),objet:g('objet'),contenu:g('contenu'),mb:g('mb'),avis:g('avis')},nm=g('nm');if(!o.type||!o.sens||!o.objet)return alert('Type, sens et objet sont obligatoires.');
if(nm){o.mb=nm;o.nm=nm}
if(o.type==='Demande de transfert'&&o.mb&&!nm){const m=db.membres.find(x=>x.nom===o.mb);if(!m)return alert('Ce membre n’est pas enregistré dans la bdd membre.');if(m.statut==='Transféré')return alert('Ce membre a déjà été transféré : impossible de créer une nouvelle demande.');m.statut='Transfert demandé';log('Demande de transfert enregistrée pour : '+o.mb)}
db.docs.push({id:uid(),ref:nref('DOC',db.docs),...o,date:today(),att:[...att],st:'Créé',sec:me.nom});log('Création document : '+o.objet+(nm?' (nouveau membre en attente : '+nm+')':''));save();go('secretariat')}
function dc(id,a){const d=db.docs.find(x=>x.id===id);if(!d)return;
if(a==='rep'){if(!(isS()||isP()))return;askInput('Réponse au membre','Cette réponse sera visible par le membre dans son espace (« Mes demandes »).',d.rep?d.rep.txt:'',t=>{if(!t)return;d.rep={txt:t,par:me.nom,date:today(),ts:Date.now()};log('Réponse au membre : '+(d.mb||d.dep));save();go(cur)});return}
if(['ok','am','rf'].includes(a)&&!isP())return;if(['send','arc'].includes(a)&&!isS())return;
const done=()=>{log('Document '+d.ref+' : '+d.st);save();go(cur)};
if(a==='send'){d.st='Envoyé au Pasteur';done()}
else if(a==='ok'){askInput('Signature électronique','Tapez votre nom pour valider et signer ce document.',me.nom,sg=>{if(!sg)return;d.st='Validé';d.pas=me.nom;d.act='Validé et signé';d.dv=today();d.note='';d.sig=sg;done()})}
else if(a==='am'||a==='rf'){askInput(a==='am'?'Amendements demandés':'Motif du refus',a==='am'?'Précisez ce qui doit être corrigé.':'Expliquez pourquoi ce document est refusé.','',n=>{d.st=a==='am'?'Amendement':'Refusé';d.pas=me.nom;d.act=a==='am'?'Amendement demandé':'Refusé';d.dv=today();d.note=n;done()})}
else if(a==='arc'){if(d.st==='Validé'){if(d.nm){const statutFinal=/transfert/i.test(d.type)?'Transféré':'Témoignage',ex=db.membres.find(m=>m.nom===d.nm);if(ex)ex.statut=statutFinal;else db.membres.push({id:uid(),egl:d.egl,nom:d.nm,statut:statutFinal,date:today(),par:me.nom});log('Enregistrement définitif du membre : '+d.nm+' ('+statutFinal+')')}else if(d.mb&&d.type==='Lettre de transfert'){const ex=db.membres.find(m=>m.nom===d.mb);if(ex){ex.statut='Transféré';log('Transfert finalisé pour le membre : '+d.mb)}}else if(d.mb&&d.type==='Lettre de témoignage'){const ex=db.membres.find(m=>m.nom===d.mb);if(ex){ex.statut='Témoignage';log('Statut mis à jour (témoignage) pour : '+d.mb)}}}d.st='Archivé';d.da=today();d.sec=me.nom;done()}
}
const dcard=d=>{const B=(a,l,c='')=>`<button class="${c}" onclick="dc('${d.id}','${a}')">${l}</button>`;let b='';if(isS()&&['Créé','Amendement'].includes(d.st))b=B('send','Envoyer au Pasteur','pri');if(isP()&&d.st==='Envoyé au Pasteur')b=B('ok','Valider et signer','ok')+B('am','Demander un amendement')+B('rf','Refuser','ko');if(isS()&&['Validé','Refusé'].includes(d.st))b=B('arc','Archiver','pri');if((me.role==='admin'||GL(['secretariat'],'delete')))b+=` <button onclick="del('docs','${d.id}')">🗑</button>`;if(d.dep&&(isS()||isP()))b+=' '+B('rep','✉️ Répondre au membre');
return `<div class=card><div class=row><b>${d.ref} : ${esc(d.objet)}</b><span class=tag>${d.st}</span></div><small>${d.sens}, ${d.type}, ${d.date}${d.mb?'. Membre lié : '+esc(d.mb):''}${d.dep?'. Déposé par '+esc(d.dep):''}</small><p>${esc(d.contenu)}</p>${d.avis?`<p class=mut><small>Avis reçu : ${esc(d.avis)}</small></p>`:''}${d.pas?`<p class=mut><small>Pasteur : ${esc(d.pas)}${d.sig?' — signé : '+esc(d.sig):''}</small></p>`:''}${d.note?`<p class=warn>Observation du Pasteur : ${esc(d.note)}</p>`:''}${d.rep?`<p class=mut><small>✉️ Réponse au membre (${esc(d.rep.par)}, ${d.rep.date}) : ${esc(d.rep.txt)}</small></p>`:''}${pj(d.att)}<div class=row>${b}</div></div>`};
const aD=d=>`<div class=card><b>${d.ref} : ${esc(d.objet)}</b> <span class=tag>Archivé</span><p>${d.type}, ${d.sens}<br>Secrétaire : ${esc(d.sec)}<br>Pasteur : ${esc(d.pas)}<br>Action du Pasteur : ${esc(d.act)}<br>Date de validation : ${d.dv||''}${d.note?'<br>Observation : '+esc(d.note):''}</p>${pj(d.att)}<p><button onclick="pr('${d.id}')">🖨 Imprimer</button></p></div>`;
function pr(id){const d=db.docs.find(x=>x.id===id);printDoc(`<h2>${esc(curEgl())}</h2><h3>${esc(d.ref)} : ${esc(d.objet)}</h3><p>${d.type}, ${d.sens}, ${d.date}</p><p>${esc(d.contenu).replace(/\n/g,'<br>')}</p><hr><p>Secrétaire : ${esc(d.sec)}<br>Pasteur : ${esc(d.pas)}${d.sig?' — signé : '+esc(d.sig):''}<br>Action du Pasteur : ${esc(d.act)}<br>Date de validation : ${d.dv||''}<br>Observation : ${esc(d.note)}</p>`)}
function ar(k){const q=$('q').value.trim().toLowerCase(),L=own(k==='T'?db.sorties:db.docs).filter(x=>['Archivée','Archivé'].includes(x.st)&&(x.ref||'').toLowerCase().includes(q)).reverse();$('al2').innerHTML=L.length?L.map(k==='T'?aT:aD).join(''):'<div class=card><p class=mut>Aucun document archivé à afficher.</p></div>'}
const CTYPES=['Transfert de membre','Demande d’occupation de salle','Renseignements','Lettre','Autre'];
function frmCorr(){att=[];const eg=allEglises();$('main').innerHTML=`<div class=card><h3>Nouveau courrier vers une autre église</h3><label>Église destinataire</label><select id=f_ca>${eg.map(e=>`<option value="${esc(e)}">${esc(e)}</option>`).join('')}<option value=__autre>Autre (préciser)…</option></select><div id=caAutre style="display:none">${fld(['caTxt','Nom de l’église (si non listée)'],'')}</div><label>Type</label><select id=f_ctype>${CTYPES.map(t=>`<option>${esc(t)}</option>`).join('')}</select><div id=cmb style="display:none">${fld(['cmn','Membre concerné (transfert)','membres'],'')}</div><label>Objet</label><input id=f_cobjet><label>Contenu du message</label><textarea id=f_ccontenu rows=4></textarea><label>Pièces jointes</label>${attUI()}<div class=row><button class=pri onclick=svCorr()>Envoyer</button><button onclick="go('correspondance')">Annuler</button></div></div>`;
$('f_ca').onchange=()=>{$('caAutre').style.display=$('f_ca').value==='__autre'?'block':'none'};
const toggleCmb=()=>{$('cmb').style.display=$('f_ctype').value==='Transfert de membre'?'block':'none'};
$('f_ctype').onchange=toggleCmb;toggleCmb()}
function svCorr(){const dest=$('f_ca').value==='__autre'?$('f_caTxt').value.trim():$('f_ca').value;if(!dest)return alert('Choisissez ou indiquez l’église destinataire.');
const type=$('f_ctype').value,objet=$('f_cobjet').value.trim(),contenu=$('f_ccontenu').value.trim();if(!objet)return alert('Indiquez l’objet du courrier.');
let membreSnap=null;
if(type==='Transfert de membre'){const mn=$('f_cmn').value.trim();if(!mn)return alert('Choisissez le membre concerné par le transfert.');const mm=own(db.membres).find(x=>x.nom===mn)||db.membres.find(x=>x.nom===mn);if(!mm)return alert('Ce membre n’est pas enregistré dans votre base.');membreSnap={nom:mm.nom,tel:mm.tel||'',adr:mm.adr||'',sexe:mm.sexe||'',dept:mm.dept||'',origine:curEgl()}}
db.corr.push({id:uid(),ref:nref('COR',db.corr),de:curEgl(),a:dest,type,objet,contenu,membre:membreSnap,att:[...att],date:today(),par:me.nom,st:'Envoyé',ts:Date.now()});
log('Courrier envoyé à '+dest+' ('+type+')');if(!save()){db.corr.pop();return alert('Courrier non enregistré : la mémoire de l’appareil est pleine. Réduisez les pièces jointes.')}go('correspondance')}
function repCorr(id){const x=db.corr.find(c=>c.id===id);if(!x)return;frmCorr();const sel=$('f_ca');if(![...sel.options].some(o=>o.value===x.de)){const op=document.createElement('option');op.value=x.de;op.textContent=x.de;sel.insertBefore(op,sel.firstChild)}sel.value=x.de;$('f_cobjet').value=/^Re:/i.test(x.objet)?x.objet:'Re: '+x.objet}
async function expCorr(id){const x=db.corr.find(c=>c.id===id);if(!x)return;const ok=await ensSaveFile('courrier-'+(x.ref||x.id)+'.json',new Blob([JSON.stringify({app:'egl-corr',v:1,ts:Date.now(),items:[x]})],{type:'application/json'}));if(ok)toast('📤','Fichier prêt','Envoyez-le à « '+x.a+' » (WhatsApp, e-mail…) : elle l’importera dans Correspondance.',()=>{})}
async function impCorr(el){const f=el.files[0];el.value='';if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(e){}
if(!j||j.app!=='egl-corr'||!Array.isArray(j.items))return alert('Fichier non reconnu : choisissez un fichier « courrier » reçu d’une autre église.');
reload();const S=v=>String(v==null?'':v).slice(0,5000);let n=0;
for(const o of j.items){if(!o||!o.id||db.corr.some(c=>c.id===S(o.id)))continue;const mb=o.membre&&typeof o.membre==='object'?{nom:S(o.membre.nom),tel:S(o.membre.tel),adr:S(o.membre.adr),sexe:S(o.membre.sexe),dept:S(o.membre.dept),origine:S(o.membre.origine)}:null;
db.corr.push({id:S(o.id),ref:S(o.ref)||nref('COR',db.corr),de:S(o.de),a:S(o.a),type:S(o.type),objet:S(o.objet),contenu:S(o.contenu),membre:mb,att:(Array.isArray(o.att)?o.att:[]).filter(a=>a&&typeof a.d==='string'&&/^data:[\w\/+.;=-]*;base64,[A-Za-z0-9+\/=]*$/.test(a.d)).map(a=>({n:S(a.n),d:a.d})),date:S(o.date)||today(),par:S(o.par),st:o.st==='Traité'?'Traité':'Envoyé',trPar:S(o.trPar),trDate:S(o.trDate),ts:+o.ts||Date.now(),imp:1});n++}
if(!save())return;toast('📥','Import terminé',n+' courrier(s) ajouté(s)',()=>{});go('correspondance')}
function corrNotif(seen){if(!can('correspondance'))return;const my=curEgl();
const inc=db.corr.filter(x=>ensNorm(x.a)===ensNorm(my)&&(x.ts||0)>(seen.corr||0)&&x.par!==me.nom);
if(inc.length){const x=inc[inc.length-1];toast('📮','Courrier reçu de '+x.de,(x.objet||'').slice(0,60),()=>go('correspondance'))}
markSeen('corr',db.corr.reduce((n,x)=>Math.max(n,x.ts||0),seen.corr||0));
const done=db.corr.filter(x=>ensNorm(x.de)===ensNorm(my)&&(x.trTs||0)>(seen.corrT||0));
if(done.length){const x=done[done.length-1];toast('✅','Courrier traité par '+x.a,(x.objet||'').slice(0,60),()=>go('correspondance'))}
markSeen('corrT',db.corr.reduce((n,x)=>Math.max(n,x.trTs||0),seen.corrT||0))}
function traiterCorr(id){const x=db.corr.find(c=>c.id===id);if(!x)return;x.st='Traité';x.trPar=me.nom;x.trDate=today();x.trTs=Date.now();log('Courrier traité : '+x.ref);save();go('correspondance')}
function accueilMembre(id){const x=db.corr.find(c=>c.id===id);if(!x||!x.membre)return;frm('membres','');$('f_nom').value=x.membre.nom;if($('f_sexe'))$('f_sexe').value=x.membre.sexe||'M';$('f_tel').value=x.membre.tel||'';$('f_adr').value=x.membre.adr||'';$('f_statut').value='Membre'}
const corrCard=x=>{const my=curEgl(),recu=ensNorm(x.a)===ensNorm(my);return `<div class=card><div class=row><b>${x.ref} : ${esc(x.objet)}</b><span class=tag>${x.st}</span></div><small>${esc(x.type)} — ${recu?'De '+esc(x.de):'Vers '+esc(x.a)} — ${x.date}, par ${esc(x.par)}</small><p>${esc(x.contenu)}</p>${x.membre?`<div class=card><small>Membre concerné : <b>${esc(x.membre.nom)}</b>${x.membre.tel?' — '+esc(x.membre.tel):''}${x.membre.adr?', '+esc(x.membre.adr):''}${x.membre.dept?', '+esc(x.membre.dept):''}. Église d’origine : ${esc(x.membre.origine)}</small>${recu&&!own(db.membres).some(m=>m.nom===x.membre.nom)?`<p><button onclick="accueilMembre('${x.id}')">➕ Enregistrer ce membre chez moi</button></p>`:''}</div>`:''}${pj(x.att)}<div class=row>${recu?`<button onclick="repCorr('${x.id}')">↩ Répondre</button>`:`<button onclick="expCorr('${x.id}')">📤 Envoyer en fichier</button>`}${(me.role==='admin'||GL(['secretariat'],'delete'))?`<button class=ko onclick="del('corr','${x.id}')">🗑 Supprimer</button>`:''}</div>${recu&&x.st==='Envoyé'?`<div class=row><button class=pri onclick="traiterCorr('${x.id}')">Marquer traité</button></div>`:x.st==='Traité'&&x.trPar?`<p class=mut><small>Traité par ${esc(x.trPar)} le ${x.trDate}</small></p>`:''}</div>`};
const secBox=()=>`<div class=card><h3>Tableau de bord et calendrier du secrétariat</h3><div class=row>${perSel('sp','sec()','trim')}<input type=date id=sd value="${today()}" onchange=sec()></div><div id=so2></div></div>`;
function rares(){const l=new Date();l.setMonth(l.getMonth()-3);const L3=l.toISOString().slice(0,10),lc=n=>own(db.entrees).filter(e=>e.pers===n&&['Dîme','Offrande'].includes(e.type)).map(e=>e.date).sort().pop()||'',R=own(db.membres).filter(m=>m.statut!=='Inactif'&&(lc(m.nom)||m.date)&&(lc(m.nom)||m.date)<L3);
return `<h4>Membres devenus rares</h4><p class=mut>Aucune dîme ni offrande depuis plus de 3 mois.</p>`+(R.length?`<div class=tw><table><tr><th>Membre<th>Dernière contribution<th></tr>${R.map(m=>`<tr><td>${esc(m.nom)}<td>${lc(m.nom)||'Aucune'}<td>${isS()?`<button onclick="mkIn('${m.id}')">Marquer inactif</button>`:''}`).join('')}</table></div>`:'<p class=mut>Aucun membre concerné.</p>')}
function mkIn(id){db.membres.find(m=>m.id===id).statut='Inactif';log('Membre marqué inactif');save();go(cur)}
function sec(){const [a,b]=rng($('sp').value,new Date(($('sd').value||today())+'T00:00')),inn=x=>{const d=new Date(x+'T00:00');return d>=a&&d<b},Dc=own(db.docs).filter(d=>inn(d.date)),A=own(db.acts).filter(x=>inn(x.date)).sort((x,y)=>x.date<y.date?-1:1);
const AA=[...db.acts].sort((x,y)=>x.date<y.date?-1:1),etatA=x=>x.etat&&x.etat!=='Prévue'?x.etat:(x.date<today()?'Passée':x.date===today()?'En cours':'À venir');
const tM=own(db.membres).length,aM=own(db.membres).filter(m=>m.statut==='Membre').length,iM=own(db.membres).filter(m=>m.statut==='Inactif').length,tdM=own(db.membres).filter(m=>m.statut==='Transfert demandé').length,trM=own(db.membres).filter(m=>m.statut==='Transféré').length,cM=own(db.membres).filter(m=>m.statut==='Censuré').length,rM=own(db.membres).filter(m=>m.statut==='Radié').length,teM=own(db.membres).filter(m=>m.statut==='Témoignage').length,dT=own(db.docs).filter(d=>d.type==='Lettre de transfert').length,dW=own(db.docs).filter(d=>d.type==='Lettre de témoignage').length,pv=Dc.filter(d=>d.type==='PV').length;
$('so2').innerHTML=`<p>Documents entrants : <b>${Dc.filter(d=>d.sens==='Entrant').length}</b> Sortants : <b>${Dc.filter(d=>d.sens==='Sortant').length}</b> PV / réunions sur la période : <b>${pv}</b> Nouveaux membres sur la période : <b>${db.membres.filter(m=>inn(m.date)).length}</b></p><div class=tw><table><tr><th>Total<th>Actifs<th>Inactifs<th>Demandes de transfert<th>Transférés<th>Censurés<th>Radiés<th>Témoignages<th>Lettres de témoignage<tr><td>${tM}<td>${aM}<td>${iM}<td>${tdM}<td>${trM}<td>${cM}<td>${rM}<td>${teM}<td>${dW}</table></div>`+(A.length?`<div class=tw><table><tr><th>Date<th>Activité<th>Lieu<th>Département<th>Responsable<th>Budget<th>Plan d’action</tr>${A.map(x=>`<tr><td>${x.date}<td>${esc(x.nom)}<td>${esc(x.lieu)}<td>${esc(x.dept)}<td>${esc(x.resp)}<td>${esc(x.budget)}<td>${esc(x.plan)}`).join('')}</table></div>`:'<p class=mut>Aucune activité à afficher pour cette période.</p>')+rares()+`<h4>Toutes les activités (passées, en cours, à venir)</h4>`+(AA.length?`<div class=tw><table><tr><th>Date<th>Activité<th>Département<th>État</tr>${AA.map(x=>`<tr><td>${x.date}<td>${esc(x.nom)}<td>${esc(x.dept)}<td><span class=tag>${etatA(x)}</span>`).join('')}</table></div>`:'<p class=mut>Aucune activité enregistrée.</p>')}
/* Utilisateurs */
function frmRole(key){const rl=roleList(),r=key?rl.find(x=>x.key===key):{key:'',label:'',perms:['accueil']},isNew=!key;$('main').innerHTML=`<div class=card><h3>${isNew?'Nouveau rôle':'Modifier le rôle'}</h3>${isNew?fld(['key','Clé technique (sans espace ni accent, ex. adjoint)'],''):''}${fld(['label','Libellé affiché'],r.label)}<label>Modules accessibles par défaut</label><div class=perm>${MODS.map(m=>`<label class=ck><input type=checkbox class=rp value=${m[0]}${r.perms.includes(m[0])?' checked':''}> ${m[1]}</label>`).join('')}</div><div class=row><button class=pri onclick="svRole('${key||''}')">Enregistrer</button><button onclick="go('roles')">Annuler</button></div></div>`}
function svRole(key){const isNew=!key,k=isNew?$('f_key').value.trim().toLowerCase().replace(/[^a-z0-9]/g,''):key,label=$('f_label').value.trim(),perms=[...document.querySelectorAll('.rp:checked')].map(x=>x.value);
if(!k||!label)return alert('Clé et libellé sont obligatoires.');
if(isNew&&roleList().some(r=>r.key===k))return alert('Cette clé de rôle existe déjà.');
db.roles=db.roles||[];const ex=db.roles.find(x=>x.key===k);if(ex)Object.assign(ex,{label,perms});else db.roles.push({key:k,label,perms});
log((isNew?'Création':'Modification')+' du rôle : '+label);save();go('roles')}
async function delRole(key){if(BASE_ROLES.includes(key))return alert('Ce rôle de base ne peut pas être supprimé.');if(db.users.some(u=>u.role===key))return alert('Des utilisateurs utilisent encore ce rôle : impossible de le supprimer.');if(!await ensAsk('Supprimer ce rôle ?'))return;db.roles=(db.roles||[]).filter(x=>x.key!==key);log('Suppression du rôle : '+key);save();go('roles')}
function actionMatrix(u){initActions(u);return `<div class=tw><table><tr><th>Module</th><th>Consulter</th><th>Ajouter / Publier</th><th>Modifier</th><th>Supprimer</th></tr>${ALL.map(m=>{const a=u.actions[m]||{};const second=m==='enseign'?'Publier':'Ajouter';return `<tr><td>${esc(lab(m))}</td><td><input type=checkbox class=act_view data-mod="${m}" data-act="view"${a.view?' checked':''}></td><td><input type=checkbox class=act_add data-mod="${m}" data-act="add"${a.add?' checked':''}> <small>${second}</small></td><td><input type=checkbox class=act_edit data-mod="${m}" data-act="edit"${a.edit?' checked':''}></td><td><input type=checkbox class=act_delete data-mod="${m}" data-act="delete"${a.delete?' checked':''}></td></tr>`}).join('')}</table></div>`}
function frmU(id){const u=id?db.users.find(x=>x.id===id):{role:'secretaire',perms:['accueil'],dept:''};initActions(u);$('main').innerHTML=`<div class=card><h3>${id?'Modifier':'Nouvel'} utilisateur</h3>`+fld(['nom','Nom complet'],u.nom||'')+fld(['login','Identifiant'],u.login||'')+`<label>Mot de passe ${id?'(laisser vide pour ne pas changer)':''}</label><input id=f_pw type=password autocomplete=new-password><label>Rôle</label><select id=f_role onchange=roleChg()>${roleList().map(r=>`<option value=${r.key}${r.key===u.role?' selected':''}>${esc(r.label)}`).join('')}</select><small class=mut>Le rôle n’attribue aucun droit : cochez ci-dessous les autorisations à accorder. Rien de coché = aucun accès.</small>`+fld(['eglise','Église'],u.eglise||db.eg.nom||'')+fld(['dept','Département (obligatoire pour un départementaire)','depts'],u.dept||'')+`<label>Autorisations</label><div class=perm>${MODS.map(m=>`<label class=ck><input type=checkbox class=pm value=${m[0]}${(u.perms||[]).includes(m[0])||u.role==='admin'?' checked':''}> ${m[1]}</label>`).join('')}</div><label style=display:block;margin-top:12px><b>Droits détaillés par action</b></label><p class=mut><small>Pour « Écouter les enseignements », « Publier » est indépendant de « Consulter ». Pour les autres modules, Ajouter / Modifier / Supprimer restent indépendants.</small></p>${actionMatrix(u)}<p class=mut><small>Les cases cochées sont réellement appliquées au compte. Décocher une action la refuse, même si le module reste consultable.</small></p><label class=ck><input type=checkbox id=f_cv${u.canValidate?' checked':''}> Droit de validation des sorties et documents (comme le Pasteur)</label><label class=ck><input type=checkbox id=f_bl${u.blocked?' checked':''}> Compte bloqué</label><div class=row><button class=pri onclick="svU('${id||''}')">Enregistrer</button><button onclick="go('users')">Annuler</button></div></div>`}
function ensTrialFix(u){u.strikes=0;u.bad=0;if(u.plan==='free'&&u.trialEnd&&Date.now()>u.trialEnd)u.trialEnd=Date.now()+30*864e5}
function unb(id){const u=db.users.find(x=>x.id===id);if(!u)return;u.blocked=false;ensTrialFix(u);log('Déblocage du compte : '+u.nom);save();toast('✅','Compte débloqué',u.nom+(u.plan==='free'&&u.trialEnd?' (essai prolongé de 30 jours)':''),()=>{});go('users')}
async function blkU(id){const u=db.users.find(x=>x.id===id);if(!u||u.id===me.id||u.role==='admin')return;if(!(await ensAsk('Bloquer le compte de '+u.nom+' ? Il ne pourra plus se connecter.')))return;u.blocked=true;log('Blocage du compte : '+u.nom);save();go('users')}
const roleChg=()=>{/* le rôle n'attribue aucun droit : seules les cases cochées par l'administrateur comptent */};
function svU(id){const o={nom:$('f_nom').value.trim(),login:$('f_login').value.trim(),role:$('f_role').value,eglise:$('f_eglise').value.trim(),dept:$('f_dept').value,perms:[...document.querySelectorAll('.pm:checked')].map(x=>x.value),actions:{},canValidate:$('f_cv').checked,blocked:$('f_bl').checked},pw=$('f_pw').value.trim();
ALL.forEach(m=>{o.actions[m]={};['view','add','edit','delete'].forEach(a=>{const c=document.querySelector(`.act_${a}[data-mod="${m}"]`);o.actions[m][a]=!!c?.checked});if(m==='enseign'&&!o.actions[m].add)o.actions[m].add=false;});
if(!o.eglise)return alert('Indiquez l’église de cet utilisateur.');
if(!o.nom||!o.login)return alert('Nom et identifiant obligatoires.');if(db.users.some(u=>u.login.toLowerCase()===o.login.toLowerCase()&&u.id!==id))return alert('Cet identifiant existe déjà.');if(!id&&!pw)return alert('Choisissez un mot de passe.');
if(o.role==='departement'&&!o.dept)return alert(db.depts.length?'Associez d’abord ce départementaire à son département.':'Créez d’abord le département, puis associez-y le départementaire.');
if(id&&!o.blocked){const c0=db.users.find(u=>u.id===id);if(c0&&c0.blocked)ensTrialFix(c0)}
if(id&&o.blocked&&id===me.id)return alert('Vous ne pouvez pas bloquer votre propre compte.');
if(id){const cu=db.users.find(u=>u.id===id);if(cu.role==='admin'&&(o.role!=='admin'||o.blocked)&&db.users.filter(u=>u.role==='admin'&&!u.blocked).length<=1)return alert('Il doit rester au moins un administrateur actif.')}
if(pend&&!id){const d=dtick().find(x=>x.id===pend);if(!d||d.st!=='Connecté'){pend=null;return alert('Le compte provisoire a expiré ou a déjà été traité.')}if(o.role==='admin')return alert('Un compte enregistré par le formulaire ne peut pas être administrateur.');Object.assign(o,{eglise:d.eg.nom,fn:d.cf,plan:d.plan||'free',w:1,trialEnd:(d.plan==='vie')?null:Date.now()+10*60*1000});registerEglise(d.eg,d.cn+' ('+d.cf+(d.ct?', '+d.ct:'')+')')}
if(!o.blocked)o.strikes=0;o.perms=[...new Set([...o.perms,'accueil','contact'])];if(pw)o.pw=pwNew(o,pw);if(id)Object.assign(db.users.find(u=>u.id===id),o);else db.users.push({id:uid(),...o});log((id?'Modification':'Création')+' utilisateur : '+o.nom);save();if(pend&&!id){const l=dtick(),d=l.find(x=>x.id===pend);d.st='Attribué';sdm(l);pend=null}alert((id?'Utilisateur modifié':'Utilisateur créé')+' : identifiant « '+o.login+' »'+(pw?', mot de passe enregistré.':'.'));go('users')}
/* Paramètres */
function exp(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='sauvegarde-eglise-'+today()+'.json';a.click();log('Export de sauvegarde');save()}
function imp(el){if((typeof window.__srvMode==='function'&&window.__srvMode())&&window.DataVault&&DataVault.importFile)return DataVault.importFile(el);const f=el.files[0];if(!f)return;const r=new FileReader();r.onload=async()=>{try{const x=JSON.parse(r.result);if(!Array.isArray(x.users)||!Array.isArray(x.membres))throw 0;if(!await ensAsk('Remplacer toutes les données actuelles ? Une copie de sécurité sera conservée.'))return;localStorage.setItem('egl_prev',JSON.stringify(db));db=Object.assign(dflt(),x);db.set=Object.assign(dflt().set,db.set);log('Restauration d’une sauvegarde');save();boot()}catch(e){alert('Sauvegarde invalide : les données actuelles sont conservées.')}};r.readAsText(f);el.value=''}
const logo=el=>{if(el.files[0])comp(el.files[0],200,d=>{db.set.logo=d;save();app();go('params')})};
function hc(){const p=[];db.sorties.forEach(o=>{if(!o.att||!o.att.length)p.push('Sortie sans pièce : '+o.benef)});db.users.filter(u=>u.role==='departement'&&!db.depts.some(d=>d.nom===u.dept)).forEach(u=>p.push('Départementaire sans département : '+u.nom));alert('Soldes recalculés. '+DEV.map(d=>d+' : '+fmt(bal(d))).join(', ')+'\n'+(p.join('\n')||'Aucun problème détecté.'))}
function rst(i){const t=db.trash.splice(i,1)[0];if(!t)return alert('La corbeille est vide.');db[t.c].push(t.r);log('Restauration ('+t.c+')');save();go('params')}
function trashV(){$('main').innerHTML=`<div class=card><h3>Corbeille</h3>${db.trash.length?`<table>${db.trash.map((t,i)=>`<tr><td>${t.t}<td>${t.c} : ${esc(t.r.nom||t.r.benef||t.r.objet||t.r.pers||t.r.id)}<td><button onclick="rst(${i})">Restaurer</button>`).join('')}</table>`:'<p class=mut>La corbeille est vide.</p>'}<button onclick="go('params')">Retour</button></div>`}
async function wipe(all){if(!await ensAsk('Action irréversible. Continuer ?'))return;const keep=all?[]:[...document.querySelectorAll('.kp:checked')].map(x=>x.value);['membres','depts','acts','camp','entrees','sorties','docs','contact','logs','trash'].forEach(c=>{if(!keep.includes(c))db[c]=[]});log('Nettoyage des données');save();go('params')}
/* Vues */
const MN=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
function chart(dev,camp){const ms=[0,1,2,3,4,5].map(i=>{const d=new Date(new Date().getFullYear(),new Date().getMonth()-5+i,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}),M=mv().filter(x=>x.dev===dev&&(x.cat==='Camp meeting')===!!camp),sm=(k,t)=>M.filter(x=>x.s===t&&x.d.slice(0,7)===k).reduce((a,x)=>a+x.m,0),E=ms.map(k=>sm(k,'E')),O=ms.map(k=>sm(k,'S')),mx=Math.max(1,...E,...O);
return `<div class=card><h4>Entrées et sorties ${dev}${camp?' — Camp meeting':''}, 6 derniers mois</h4><div class=ch>${ms.map((k,i)=>`<div class=cg><div class=cb><i class=ce style="height:${E[i]/mx*100}%" title="Entrées ${fmt(E[i])}"></i><i class=co style="height:${O[i]/mx*100}%" title="Sorties ${fmt(O[i])}"></i></div><small>${MN[+k.slice(5)-1]}</small></div>`).join('')}</div><small><span class=lg1></span>Entrées<span class=lg2></span>Sorties</small></div>`}
function chartPie(dev,camp){const ms=[0,1,2,3,4,5].map(i=>{const d=new Date(new Date().getFullYear(),new Date().getMonth()-5+i,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}),M=mv().filter(x=>x.dev===dev&&(x.cat==='Camp meeting')===!!camp&&ms.includes(x.d.slice(0,7))),E=M.filter(x=>x.s==='E').reduce((a,x)=>a+x.m,0),S=M.filter(x=>x.s==='S').reduce((a,x)=>a+x.m,0),t=E+S;
if(!t)return `<div class=card><h4>Répartition entrées / sorties ${dev}${camp?' — Camp meeting':''}, 6 derniers mois</h4><p class=mut>Aucune opération à afficher.</p></div>`;
const pE=E/t*100;
return `<div class=card><h4>Répartition entrées / sorties ${dev}${camp?' — Camp meeting':''}, 6 derniers mois</h4><div class=dn><div class=ring style="background:conic-gradient(var(--ok) 0% ${pE}%, var(--ko) ${pE}% 100%)"><b>${fmt(t)}</b></div><div><div><span class=dot style="background:var(--ok)"></span>Entrées : ${fmt(E)} (${pE.toFixed(0)}%)</div><div><span class=dot style="background:var(--ko)"></span>Sorties : ${fmt(S)} (${(100-pE).toFixed(0)}%)</div></div></div></div>`}
const GTL={bar:'Barres',pie:'Camembert'};
function renderGT(sel){return sel.map(t=>t==='bar'?DEV.map(d=>chart(d,0)).join(''):DEV.map(d=>chartPie(d,0)).join('')).join('')}
function finGraphs(){const valid=Object.keys(GTL);let sel=(db.set.gt||[]).filter(t=>valid.includes(t));if(!sel.length)sel=['bar'];return `<div class=card><h4>📊 Type de graphique</h4><div class=row>${Object.entries(GTL).map(([k,l])=>`<label class=ck><input type=checkbox class=gt value=${k}${sel.includes(k)?' checked':''} onchange="setGT('${k}')"> ${l}</label>`).join('')}</div></div><div id=fg>${renderGT(sel)}</div>`}
function setGT(t){const valid=Object.keys(GTL);let sel=(db.set.gt||[]).filter(x=>valid.includes(x));if(!sel.length)sel=['bar'];const i=sel.indexOf(t);if(i>-1){if(sel.length>1)sel.splice(i,1)}else sel.push(t);db.set.gt=sel;save();$('fg').innerHTML=renderGT(sel)}
function censAlert(){const now=new Date(today()+'T00:00'),L=own(db.membres).filter(m=>m.statut==='Censuré'&&m.censFin).map(m=>({m,d:Math.round((new Date(m.censFin+'T00:00')-now)/864e5)})).filter(x=>x.d<=3);
if(!L.length)return '';
return `<div class=card style="border:2px solid var(--ko)"><b>⚠️ Censures arrivant à échéance</b>${L.map(x=>`<div class=todo>${esc(x.m.nom)} : censure ${x.d<0?'expirée depuis '+Math.abs(x.d)+' jour(s)':x.d===0?'expire aujourd’hui':'expire dans '+x.d+' jour(s)'} (le ${x.m.censFin}). Veuillez le rétablir dans ses droits. <button onclick="leverCens('${x.m.id}')">Lever la censure</button></div>`).join('')}</div>`}
function leverCens(id){const m=db.membres.find(x=>x.id===id);if(!m)return;m.statut='Membre';m.censDuree='';m.censDebut='';m.censFin='';log('Censure levée pour : '+m.nom);save();go(cur)}
function donut(){const st=['Membre','Inactif','Transfert demandé','Transféré','Censuré','Radié','Témoignage'],col=['#2e7d4f','#9aa8b2','#c8962e','#7a6ad8','#b3372f','#555','#1d4a6b'],n=st.map(x=>own(db.membres).filter(m=>m.statut===x).length),t=n.reduce((a,b)=>a+b,0),actifs=n[0];
if(!t)return `<div class=card><h4>Répartition des membres</h4><p class=mut>Aucun membre à afficher.</p></div>`;let ac=0;const g=n.map((v,i)=>{const a=ac/t*100;ac+=v;return `${col[i]} ${a}% ${ac/t*100}%`}).join(',');
return `<div class=card><h4>Répartition des membres</h4><p class=mut>Membres actifs (hors transférés/censurés/radiés) : <b>${actifs}</b> sur <b>${t}</b> enregistrés</p><div class=dn><div class=ring style="background:conic-gradient(${g})"><b>${t}</b></div><div>${st.map((x,i)=>`<div><span class=dot style="background:${col[i]}"></span>${x} : ${n[i]}</div>`).join('')}</div></div></div>`}
function dash(){const n=new Date(),hr=n.getHours(),gr=hr<12?'Bonjour':hr<18?'Bon après-midi':'Bonsoir',up=own(db.acts).filter(a=>a.date>=today()&&(me.role!=='departement'||a.dept===me.dept)).sort((a,b)=>a.date<b.date?-1:1),k=[],w=[];
const KP=(l,v,f,g,c)=>`<div class="card kpi ${c||''}" onclick="go('${g}')"><small>${l}</small><div class=big data-n="${v}"${f?' data-f=1':''}>0</div></div>`;
if(can('membres'))k.push(KP('Membres',(window.memberCount?memberCount():own(db.membres).length),0,'membres'));if(can('depts'))k.push(KP('Départements',(window.deptCount?deptCount():own(db.depts).length),0,'depts'));if(can('acts'))k.push(KP('Activités à venir',up.length,0,'acts'));
if(can('finance'))DEV.forEach(d=>{const b=bal(d);k.push(KP('Trésorerie '+d,b,1,'finance',b<0?'neg':'pos'))});
if(isP()){const a=own(db.docs).filter(d=>d.st==='Envoyé au Pasteur').length,b=own(db.sorties).filter(o=>o.st==='Envoyée au Pasteur').length;if(a)w.push(['secretariat',a+' document(s) du secrétariat à valider']);if(b)w.push(['sorties',b+' sortie(s) en attente de votre aval'])}
if(me.role==='tresorier'){const c=own(db.sorties).filter(o=>o.st==='Validée').length;if(c)w.push(['sorties',c+' sortie(s) validée(s) à payer'])}
if(me.role==='secretaire'){const c=own(db.docs).filter(d=>d.st==='Amendement').length,r=own(db.docs).filter(d=>d.st==='Créé'&&d.dep).length;if(c)w.push(['secretariat',c+' document(s) à corriger']);if(r)w.push(['secretariat',r+' document(s) reçu(s) à traiter'])}
if(me.role==='secretaire'||isP()){const vl=window.visAlerte3?visAlerte3():[];if(vl.length)w.push(['visiteurs','🔔 '+vl.map(x=>x.nom).slice(0,3).join(', ')+(vl.length>3?' et '+(vl.length-3)+' autre(s)':'')+' : 3 cultes ou plus — proposez-leur de devenir membre'])}
if(me.role==='admin'&&!db.eg.nom)w.push(['params','Profil de l’église à renseigner (Paramètres)']);
if(me.role==='admin'){const y=n.getMonth()===11?n.getFullYear():n.getFullYear()-1;if((n.getMonth()===11||n.getMonth()<=1)&&!db.clot.some(c=>c.an===y))w.push(['params','Clôture annuelle '+y+' disponible : exportez les données avec votre aval'])}
const lg=(can('histo')?db.logs:db.logs.filter(l=>l.u===me.nom)).slice(0,6);
return `<div class=hero><div><small>${n.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</small><h2>${gr}, ${esc(me.nom)}</h2><small>${curEgl()?esc(curEgl()):''}</small></div><div><div class=clk id=clk></div><small>${roleLabel(me.role)}</small></div></div><div class=grid>${k.join('')}</div>${w.length?`<div class=card><h4>À traiter</h4>${w.map(x=>`<a class=todo onclick="go('${x[0]}')">🔔 ${x[1]}</a>`).join('')}</div>`:''}${can('membres')?censAlert():''}${isP()?sign():''}<div class=g2>${me.role==='admin'?adminBox():''}${me.plan==='free'?planBox():''}${can('finance')?DEV.map(chart).join(''):''}${can('membres')?donut():''}<div class=card><h4>Prochaines activités</h4>${up.length?up.slice(0,5).map(a=>`<div class=ev><b>${a.date.slice(8)}/${a.date.slice(5,7)}</b><div>${esc(a.nom)}<br><small class=mut>${esc(a.lieu)}, ${esc(a.dept)}</small></div></div>`).join(''):'<p class=mut>Aucune activité à venir.</p>'}</div><div class=card><h4><span class=pulse></span>En direct : activité récente</h4>${lg.length?lg.map(l=>`<div class=ev><small class=mut>${l.t.slice(0,5)} ${l.t.slice(-8,-3)}</small><div>${esc(l.u)} : ${esc(l.a)}</div></div>`).join(''):'<p class=mut>Aucune action pour le moment.</p>'}</div></div>`}
function live(){clearInterval(window._ck);const tick=()=>{const c=$('clk');if(c)c.textContent=new Date().toLocaleTimeString('fr-FR');const pr=$('planRem');if(pr&&me.trialEnd){const rem=me.trialEnd-Date.now();if(rem<=0){pr.innerHTML='⏳ Temps restant avant blocage définitif si non activé : <b>0:00</b>'}else{pr.innerHTML='⏳ Temps restant avant blocage définitif si non activé : <b>'+mm(rem)+'</b>';pr.style.cssText=rem<2*60000?'color:#b3372f;font-weight:600':'color:var(--mut)'}}else if(!c&&!pr)return clearInterval(window._ck)};tick();window._ck=setInterval(tick,1000);
document.querySelectorAll('[data-n]').forEach(e=>{const t=+e.dataset.n,t0=performance.now(),st=x=>{const p=1,v=t;e.textContent=e.dataset.f?fmt(v):Math.round(v);if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st);setTimeout(()=>{e.textContent=e.dataset.f?fmt(t):Math.round(t)},1200)})}
const sign=()=>{const L=[...db.docs.filter(d=>d.st==='Envoyé au Pasteur').map(dcard),...db.sorties.filter(o=>o.st==='Envoyée au Pasteur').map(sc)];return L.length?`<div class=card><h4>✍️ À signer et valider</h4>${L.join('')}</div>`:''};
function frmR(){att=[];$('main').innerHTML=`<div class=card><h3>Envoyer un document au secrétariat</h3>`+[['mb','Expéditeur (membre)','membres'],['type','Type',DT],['objet','Objet'],['contenu','Message','area']].map(f=>fld(f,'')).join('')+`<label>Pièces jointes</label>${attUI()}<div class=row><button class=pri onclick=svR()>Envoyer</button><button onclick="go('contact')">Annuler</button></div></div>`}
function svR(){const g=k=>$('f_'+k).value.trim(),mb=g('mb'),o={egl:curEgl(),type:g('type'),objet:g('objet'),contenu:g('contenu')};if(!mb)return alert('Choisissez l’expéditeur parmi les membres.');if(!db.membres.some(m=>m.nom===mb))return strike('Cet expéditeur n’est pas répertorié dans la base des membres.');if(!o.type||!o.objet)return alert('Type et objet obligatoires.');
db.docs.push({id:uid(),ref:nref('DOC',db.docs),...o,sens:'Entrant',mb,dep:me.nom,date:today(),att:[...att],st:'Créé',sec:'—',ts:Date.now()});log('Envoi de document au secrétariat : '+o.objet);save();alert('Document envoyé au secrétariat.');go('contact')}
function frmTr(){$('main').innerHTML=`<div class=card><h3>🔁 Ravitaillement / Transfert interne</h3><p class=mut>Déplacer des fonds entre la caisse et la banque, ou entre la trésorerie et le camp meeting.</p><label>Type de mouvement</label><select id=f_ty><option value=ravB>Caisse → Banque (ravitaillement)<option value=ravC>Banque → Caisse (ravitaillement)<option value=versCM>Trésorerie → Camp meeting<option value=versTR>Camp meeting → Trésorerie</select><label>Devise</label><select id=f_dv>${DEV.map(d=>`<option>${d}`).join('')}</select><label>Montant</label><input id=f_mt type=number><label>Motif</label><input id=f_mo value="Rééquilibrage de trésorerie"><label>Date</label><input id=f_da type=date value="${today()}"><div class=row><button class=pri onclick=svTr()>Enregistrer</button><button onclick="go(cur)">Annuler</button></div></div>`}
function svTr(){const ty=$('f_ty').value,dev=$('f_dv').value,mt=+$('f_mt').value,mo=$('f_mo').value.trim(),da=$('f_da').value;if(!(mt>0))return alert('Saisissez un montant supérieur à 0.');if(!mo)return alert('Indiquez un motif.');
const camp=v=>ty==='versCM'||ty==='versTR';let disp;
if(ty==='ravB'||ty==='ravC')disp=bal(dev,0);else if(ty==='versCM')disp=bal(dev,0);else disp=bal(dev,1);
if(mt>disp)return alert('Solde insuffisant : solde disponible '+fmt(disp)+' '+dev+', opération de '+fmt(mt)+' '+dev+'. Le mouvement n’est pas exécuté.');
db.transferts=db.transferts||[];const egl=curEgl();
if(ty==='ravB'||ty==='ravC'){db.transferts.push({id:uid(),date:da,dev,montant:mt,type:ty,lb:(ty==='ravB'?'Ravitaillement Caisse → Banque':'Ravitaillement Banque → Caisse')+' : '+mo,par:me.nom,egl});log('Ravitaillement interne : '+mo+' ('+fmt(mt)+' '+dev+')')}
else{const lb=(ty==='versCM'?'Transfert Trésorerie → Camp meeting':'Transfert Camp meeting → Trésorerie')+' : '+mo;
db.transferts.push({id:uid(),date:da,dev,montant:mt,type:ty,dir:'S',lb,par:me.nom,egl});
db.transferts.push({id:uid(),date:da,dev,montant:mt,type:ty,dir:'E',lb,par:me.nom,egl});
log(lb+' ('+fmt(mt)+' '+dev+')')}
save();alert('Mouvement enregistré.');go(cur)}
/* V1.97 : nom du mouvement = provenance de l'argent (École du Sabbat, Développement, don d'une personne…) ; « Par » = responsable qui a fait le transfert */
function mvAcc(a){return ({caisse:'Caisse',banque:'Banque',camp:'Camp meeting',ecole:'École du Sabbat',developpement:'Développement'})[a]||a||''}
function mvName(t){if(t.lb)return t.lb;const S=mvAcc(t.src),D=mvAcc(t.dst),who=t.donateur||t.pers||'';if(who)return 'Don de '+who+' : '+S+' → '+D;
  const o=({ecole:'École du Sabbat',developpement:'Développement'})[t.src];return (o?'Transfert provenant de '+o:'Transfert interne')+' : '+S+' → '+D}
function mvResp(t){return t.responsable||t.par||''}
const trBox=()=>{const L=own(db.transferts||[]).filter(t=>!t.dir||t.dir==='E').slice(-8).reverse();return `<div class=card><div class=row><h3>Ravitaillements et transferts</h3>${isT()?'<button class=pri onclick=frmTr()>+ Nouveau mouvement</button>':''}</div>${L.length?`<div class=tw><table><tr><th>Date<th>Mouvement<th>Montant<th>Par</tr>${L.map(t=>`<tr><td>${t.date}<td>${esc(mvName(t))}<td>${fmt(t.montant)} ${t.dev}<td>${esc(mvResp(t))}`).join('')}</table></div>`:'<p class=mut>Aucun mouvement enregistré.</p>'}</div>`};
window.FEDDEST=['Fédération','ACO','MIKIN','Mission de Bandundu','Mission de Kongo Central','Mission de Mai-Ndombe','Association du Kasaï Centre','Association de l’Équateur','Association du Kasaï','Association du Bas Congo','Association du Bandundu'];
const acoBox=()=>{const FD=window.FEDDEST;const L=own(db.sorties).filter(o=>FD.includes(o.benef)&&o.cat==='Camp meeting');return `<div class=card><h3>Fonds à envoyer</h3><label>Fonds à envoyer à (liste au choix)</label><select id=cmDest>${FD.map(d=>`<option>${esc(d)}</option>`).join('')}</select>${DEV.map(d=>`<p>${d} : <b>${fmt(L.filter(o=>o.dev===d&&['Validée','Archivée'].includes(o.st)).reduce((n,o)=>n+ +o.montant,0))}</b> <small class=mut>déjà envoyés</small></p>`).join('')}<p class=mut>Les dépenses du camp meeting se saisissent dans Dépenses / Sorties, rubrique « Camp meeting ».</p>${isT()?`<button class=pri onclick="cmEnvoyer()">Envoyer les fonds</button>`:''}${L.length?`<div class=tw><table><tr><th>Réf.<th>Destination<th>Montant<th>État</tr>${L.map(o=>`<tr><td>${o.ref}<td>${esc(o.benef)}<td>${fmt(o.montant)} ${o.dev}<td>${o.st}`).join('')}</table></div>`:'<p class=mut>Aucun envoi de fonds.</p>'}</div>`};
window.cmEnvoyer=function(){const d=($('cmDest')||{}).value||'ACO';frmS({benef:d,motif:'Fonds camp meeting envoyés à '+d,cat:'Camp meeting'});const sb=$('f_benef');if(sb){sb.innerHTML='<option>'+esc(d)+'</option>';sb.value=d}};
function stS(){
const t=$('tp2')?.value||'mois',d=new Date(($('td2')?.value||today())+'T00:00:00');
let a,b;if(t==='jour'){a=new Date(d);b=new Date(d);b.setDate(b.getDate()+1)}else if(t==='mois'){a=new Date(d.getFullYear(),d.getMonth(),1);b=new Date(d.getFullYear(),d.getMonth()+1,1)}else if(t==='trim'){const q=Math.floor(d.getMonth()/3)*3;a=new Date(d.getFullYear(),q,1);b=new Date(d.getFullYear(),q+3,1)}else if(t==='sem'){const q=Math.floor(d.getMonth()/6)*6;a=new Date(d.getFullYear(),q,1);b=new Date(d.getFullYear(),q+6,1)}else{a=new Date(d.getFullYear(),0,1);b=new Date(d.getFullYear()+1,0,1)}
if($('tdFrom')?.value&&$('td2')?.value){if($('tdFrom').value>$('td2').value){$('to').innerHTML='<p class=err>La date « Du » doit être antérieure ou égale à la date « Au ».</p>';return}a=new Date($('tdFrom').value+'T00:00:00');b=new Date($('td2').value+'T00:00:00');b.setDate(b.getDate()+1)}
const inR=c=>{const x=new Date(String(c.date)+'T00:00:00');return x>=a&&x<b},C=own(db.cultes||[]).filter(inR).sort((x,y)=>x.date.localeCompare(y.date)),sum=k=>C.reduce((n,c)=>n+(+c[k]||0),0),H=sum('h'),F=sum('f'),E=sum('e'),Vi=sum('v'),TM=H+F+E,T=TM+Vi;
const ms=own(db.membres||[]).filter(m=>m.statut==='Membre'||m.active===true),u=new Map();ms.forEach(m=>u.set(m.id||String(m.nom||'').trim().toLowerCase(),m));const RM=[...u.values()],RH=RM.filter(m=>m.sexe==='M'||String(m.sexe||'').toLowerCase()==='homme'||m.categorie==='Hommes').length,RF=RM.filter(m=>m.sexe==='F'||String(m.sexe||'').toLowerCase()==='femme'||m.categorie==='Femmes').length,RE=RM.filter(m=>m.categorie==='Enfants'||m.sexe==='E'||String(m.sexe||'').toLowerCase()==='enfant').length,RG=RM.length;
const pct=(v,n)=>n?Math.min(100,v/n*100).toFixed(1):'0.0',bar=(l,v,n)=>`<div class=bar><span>${l} : ${v} (${pct(v,n)} %)</span><i style="width:${n?Math.min(100,v/n*100):0}%"></i></div>`;
const all=own(db.cultes||[]).filter(c=>c.date).sort((x,y)=>x.date.localeCompare(y.date)),last=C[C.length-1],prev=last?[...all].reverse().find(c=>c.date<last.date):null,pV=prev?(+prev.v||0):0,pT=prev?((+prev.h||0)+(+prev.f||0)+(+prev.e||0)+(+prev.v||0)):0,dV=Vi-pV,dT=T-pT;
const NC=C.length,avgM=NC?TM/NC:0,rateTxt=(RG&&avgM<=RG)?'Taux de présence moyen : <b>'+(avgM/RG*100).toFixed(1)+' %</b> ('+avgM.toFixed(1)+' membre(s) présent(s) par culte en moyenne, sur '+RG+' membre(s) enregistré(s)).':'La présence moyenne ('+avgM.toFixed(1)+' membre(s) par culte) dépasse le nombre de membres enregistrés ('+RG+') : la liste des membres est incomplète, le taux de présence ne peut donc pas être calculé de façon fiable. Enregistrez tous les membres dans la base.';
const analysis=!RG?'Aucun membre reconnu n’est disponible dans la base pour calculer le taux.':`${rateTxt} ${dT>0?'La fréquentation totale est en croissance par rapport au culte précédent.':dT<0?'La fréquentation totale est en baisse par rapport au culte précédent.':'La fréquentation totale est stable par rapport au culte précédent.'} ${dV>0?'Le nombre de visiteurs progresse.':dV<0?'Le nombre de visiteurs baisse.':'Le nombre de visiteurs reste stable.'}`;
const compare=last?`<div class=card><h4>Comparaison avec le culte précédent</h4><p>Visiteurs : <b>${Vi}</b> contre <b>${pV}</b> ${dV>0?'— croissance de '+dV+' ('+pct(Math.abs(dV),pV)+' %).':dV<0?'— baisse de '+Math.abs(dV)+' ('+pct(Math.abs(dV),pV)+' %).':'— stabilité.'}</p><p>Fréquentation totale : <b>${T}</b> contre <b>${pT}</b> ${dT>0?'— croissance de '+dT+'.':dT<0?'— baisse de '+Math.abs(dT)+'.':'— stabilité.'}</p></div>`:'';
const mx=Math.max(1,RG,T),pieTotal=T||1,pH=H/pieTotal*360,pF=(H+F)/pieTotal*360,pE=(H+F+E)/pieTotal*360;
const rows=all.filter(c=>{const x=new Date(c.date+'T00:00:00');return x>=new Date(a.getTime()-370*86400000)&&x<b}),points=rows.map((c,i)=>{const v=(+c.h||0)+(+c.f||0)+(+c.e||0)+(+c.v||0),x=rows.length===1?50:(i*100/(rows.length-1)),y=95-(v/Math.max(1,...rows.map(z=>(+z.h||0)+(+z.f||0)+(+z.e||0)+(+z.v||0))))*80;return {x,y,v,l:c.date.slice(8,10)+'/'+c.date.slice(5,7)}}),poly=points.map(p=>p.x+','+p.y).join(' ');
$('to').innerHTML=`<div class=card><h4>Effectif général reconnu — base des membres</h4><div class=row><b>Total général : ${RG}</b><b>Hommes : ${RH}</b><b>Femmes : ${RF}</b><b>Enfants : ${RE}</b></div></div><div class=card><h4>Pour ce culte / cette période</h4><div class=row><b>Total général : ${T}</b><b>Hommes : ${H}</b><b>Femmes : ${F}</b><b>Enfants : ${E}</b><b>Visiteurs : ${Vi}</b></div><p class=mut>${analysis}</p></div>${compare}<div class=card><h4>📊 Graphique à barres</h4><p class=mut style="margin:0 0 6px">Part de chaque groupe dans la présence totale (${T}).</p>${bar('Hommes',H,T)}${bar('Femmes',F,T)}${bar('Enfants',E,T)}${bar('Visiteurs',Vi,T)}</div><div class=card><h4>🥧 Camembert</h4><div style="width:180px;height:180px;border-radius:50%;margin:8px auto;background:conic-gradient(#2563eb 0 ${pH}deg,#ef4444 ${pH}deg ${pF}deg,#22c55e ${pF}deg ${pE}deg,#f59e0b ${pE}deg 360deg)"></div><p class=mut>Hommes ${pct(H,pieTotal)} % · Femmes ${pct(F,pieTotal)} % · Enfants ${pct(E,pieTotal)} % · Visiteurs ${pct(Vi,pieTotal)} %</p></div><div class=card><h4>📈 Courbe — croissance et baisse des cultes</h4><p class=mut>La courbe compare les cultes passés enregistrés et met en évidence les montées et les descentes de fréquentation.</p>${points.length?`<svg viewBox="0 0 100 110" style="width:100%;height:260px"><polyline points="${poly}" fill="none" stroke="currentColor" stroke-width="1.5"/>${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="1.8" fill="currentColor"><title>${p.l} : ${p.v}</title></circle>`).join('')}</svg>`:'<p class=mut>Aucun culte passé à comparer.</p>'}</div>${C.length?`<div class=card><h4>Évolution des cultes de la période</h4>${C.map(c=>{const v=(+c.h||0)+(+c.f||0)+(+c.e||0)+(+c.v||0);return bar(c.date,v,mx)}).join('')}</div>`:''}`;
}
function stF(){const fa=$('fdFrom')?.value||today(),fb=$('fd')?.value||today();if(fa>fb){$('fo').innerHTML='<p class=err>La date « Du » doit être antérieure ou égale à la date « Au ».</p>';return}const a=new Date(fa+'T00:00'),b=new Date(fb+'T00:00');b.setDate(b.getDate()+1);const L=mv().filter(x=>{const d=new Date(x.d+'T00:00');return d>=a&&d<b&&x.cat!=='Camp meeting'});
$('fo').innerHTML=!L.length?'<p class=mut>Aucune statistique à afficher pour cette période.</p>':DEV.map(d=>{const l=L.filter(x=>x.dev===d),sm=t=>l.filter(x=>x.s===t).reduce((n,x)=>n+x.m,0),E=sm('E'),S=sm('S'),T=E+S;if(!l.length)return `<h4>${d}</h4><p class=mut>Aucune opération en ${d}.</p>`;
const pb=(t,v,tt)=>`<div class=bar><span>${t} : ${fmt(v)} ${d} (${tt?(v/tt*100).toFixed(1):0} %)</span><i style="width:${tt?v/tt*100:0}%"></i></div>`;
return `<h4>${d}</h4>${pb('Entrées',E,T)}${pb('Sorties',S,T)}<p>Solde de la période : <b>${fmt(E-S)} ${d}</b> Taux de dépense : <b>${E?(S/E*100).toFixed(1):'0.0'} %</b></p>`+['E','S'].map(t=>[...new Set(l.filter(x=>x.s===t).map(x=>x.cat))].map(c=>pb((t==='E'?'Entrée : ':'Sortie : ')+esc(c),l.filter(x=>x.s===t&&x.cat===c).reduce((n,x)=>n+x.m,0),t==='E'?E:S)).join('')).join('')}).join('')}
function purge(){const c=Date.now()-30*864e5,tsf=l=>l.ts||(m=>m?new Date(+m[3],m[2]-1,+m[1]).getTime():0)(String(l.t).match(/(\d+)\/(\d+)\/(\d+)/)),old=db.logs.filter(l=>tsf(l)&&tsf(l)<c);if(old.length){db.logArch.push(...old.map(l=>[l.t,l.u,l.r,l.a]));db.logs=db.logs.filter(l=>!old.includes(l));save()}}
const dl=(o,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=n;a.click()};
const expLog=()=>{dl(db.logArch,'historique-archive-'+today()+'.json');log('Export de l’historique archivé');save()};
const clotCard=()=>{const y=new Date().getFullYear();return `<div class=card><h3>📦 Clôture annuelle</h3><p class=mut>Exporte les données de l’année dans un fichier de sauvegarde, puis les retire de l’application, avec votre aval. Les membres, les départements et les utilisateurs restent. Les soldes sont reportés.</p><div class=row><select id=cy><option>${y-1}<option selected>${y}</select><button class=ko onclick=clos()>Clôturer l’année</button></div>${db.clot.length?'<p>Années clôturées : '+db.clot.map(c=>c.an).join(', ')+'</p>':''}</div>`};
async function clos(){const y=+$('cy').value,lim=y+'-12-31',ok=x=>x.date<=lim;if(db.clot.some(c=>c.an===y))return alert('Cette année est déjà clôturée.');
const ent=db.entrees.filter(ok),cp=db.camp.filter(ok),so=db.sorties.filter(o=>ok(o)&&['Archivée','Refusée'].includes(o.st)),ex={an:y,date:today(),par:me.nom,entrees:ent,camp:cp,sorties:so,docs:db.docs.filter(d=>ok(d)&&d.st==='Archivé'),acts:db.acts.filter(ok),cultes:db.cultes.filter(ok),contact:db.contact.filter(ok),report_avant:{finance:db.ro,camp:db.rc}};
if(!await ensAsk('Clôturer '+y+' ? Un fichier de sauvegarde va être téléchargé (conservez-le), puis ces données seront retirées de l’application. Membres et départements restent.'))return;dl(ex,'archive-cloture-'+y+'.json');
if(!await ensAsk('Le fichier archive-cloture-'+y+'.json est-il bien téléchargé ? Confirmer le retrait des données de '+y+' de l’application.'))return;
DEV.forEach(d=>{const t=(l,f)=>l.filter(f).reduce((n,x)=>n+ +x.montant,0);db.ro[d]=(db.ro[d]||0)+t(ent,x=>x.dev===d)-t(so,x=>x.dev===d&&x.st==='Archivée'&&x.cat!=='Camp meeting');db.rc[d]=(db.rc[d]||0)+t(cp,x=>x.dev===d)-t(so,x=>x.dev===d&&x.st==='Archivée'&&x.cat==='Camp meeting')});
const rm=(k,l)=>db[k]=db[k].filter(x=>!l.includes(x));rm('entrees',ent);rm('camp',cp);rm('sorties',so);rm('docs',ex.docs);rm('acts',ex.acts);rm('cultes',ex.cultes);rm('contact',ex.contact);db.clot.push({an:y,date:today(),par:me.nom});log('Clôture annuelle '+y);save();go('params')}
const DK='egl_dem',dm=()=>{try{return JSON.parse(localStorage.getItem(DK))||[]}catch(e){return[]}},sdm=l=>localStorage.setItem(DK,JSON.stringify(l)),mm=t=>{t=Math.max(0,t);return Math.floor(t/6e4)+':'+String(Math.floor(t%6e4/1e3)).padStart(2,'0')};
const blk=()=>JSON.parse(localStorage.egl_blk||'[]'),sblk=l=>localStorage.egl_blk=JSON.stringify(l);
const dtick=()=>{const l=dm(),n=Date.now();let c=0,b=blk();l.forEach(d=>{if(d.st==='Code émis'&&n-d.t0>6e5){d.st='Expiré';c=1;b.push({eg:d.eg.nom,cn:d.cn,t:n})}if(d.st==='Connecté'&&n-d.t1>6e5){d.st='Bloqué';c=1;b.push({eg:d.eg.nom,cn:d.cn,t:n})}});if(c){sdm(l);sblk(b)}return l};
function reload(){
 let x=null,source='primary';
 try{x=JSON.parse(localStorage.getItem(K)||'null')}catch(e){x=null}
 if(!x||!Array.isArray(x.users)||!Array.isArray(x.membres)){
   try{const b=JSON.parse(localStorage.getItem(K+'_backup')||'null');if(b&&Array.isArray(b.users)&&Array.isArray(b.membres)){x=b;source='backup';try{localStorage.setItem(K,JSON.stringify(b))}catch(e){}}}catch(e){}
 }
 if(x){db=Object.assign(dflt(),x);db.set=Object.assign(dflt().set,db.set);syncMemberDepartments();fixMsg();if((db.eg.monnaies||[]).length){DEV.length=0;DEV.push(...db.eg.monnaies)}D.dev=DEV[0];if(source==='backup')setTimeout(()=>{try{uiMsg('Données restaurées depuis la sauvegarde locale. Vérifiez puis exportez une sauvegarde.')}catch(e){}},0)}
}
function registerEglise(e,contact){db.eglises=db.eglises||[];const ex=db.eglises.find(x=>x.nom===e.nom);
const vals={federation:e.federation||(ex?ex.federation:'')||'',union:e.union||(ex?ex.union:'')||'',adresse:e.adresse||(ex?ex.adresse:'')||'',ville:e.ville||(ex?ex.ville:'')||'',pays:e.pays||(ex?ex.pays:'')||'',tel:e.tel||(ex?ex.tel:'')||'',email:e.email||(ex?ex.email:'')||'',denom:e.denom||(ex?ex.denom:'')||'',pasteur:e.pasteur||(ex?ex.pasteur:'')||'',annee:e.annee||(ex?ex.annee:'')||'',culte:e.culte||(ex?ex.culte:'')||'',langues:e.langues||(ex?ex.langues:'')||'',nbm:e.nbm||(ex?ex.nbm:'')||'',reg:e.reg||(ex?ex.reg:'')||'',monnaies:(e.monnaies&&e.monnaies.length)?e.monnaies:(ex?ex.monnaies:[])||[]};
if(ex){Object.assign(ex,vals);if(contact)ex.contact=contact}else db.eglises.push({id:uid(),nom:e.nom,...vals,contact:contact||'',date:today()})}
function applyEg(e){const u=new Set([...db.entrees,...db.camp,...db.sorties].map(x=>x.dev));e.monnaies=[...new Set([...e.monnaies,...u])].filter(Boolean);db.eg=e;DEV.length=0;DEV.push(...e.monnaies);D.dev=DEV[0]}
const CUR=['USD','CDF','EUR','XAF','XOF','RWF','UGX','KES','ZAR'],EF=[['nom','Nom de l’église'],['federation','Fédération / entité',['ACO','MIKIN','Mission de Bandundu','Mission de Kongo Central','Mission de Mai-Ndombe','Association du Kasai Centre']],['union','Votre Union',['Union du Congo Ouest','Union du Congo Est','Union du Congo Nord Est']],['adresse','Adresse'],['ville','Ville'],['pays','Pays'],['tel','Téléphone de l’église'],['email','E-mail de l’église'],['denom','Dénomination / fédération'],['pasteur','Pasteur principal'],['annee','Année de fondation','number'],['culte','Jour et heure du culte principal'],['langues','Langues des cultes'],['nbm','Nombre approximatif de membres','number'],['reg','Numéro d’enregistrement légal']];
function egUI(mo){const e=mo==='adm'?db.eg:{},cu=e.monnaies||['USD','CDF'];$('root').innerHTML=`<div class=login><div class=card style="max-width:520px;text-align:left"><h2>${mo==='adm'?'Paramétrage de l’église':'Première connexion'}</h2><p class=mut>${mo==='adm'?'Profil de votre église (facultatif : les valeurs par défaut s’appliquent sinon).':'Renseignez votre église. Un code provisoire valable 10 minutes vous sera remis.'}</p>${EF.map(f=>fld(f,e[f[0]]??'')).join('')}<label>Monnaies utilisées</label><div class=perm>${CUR.map(c=>`<label class=ck><input type=checkbox class=cu value=${c}${cu.includes(c)?' checked':''}> ${c}</label>`).join('')}</div>${fld(['autre','Autre monnaie (code, ex. GBP)'],'')}${mo==='new'?fld(['ac','Code d’activation à vie (ou écrivez « abonnement free »)'],'')+fld(['cn','Votre nom complet'],'')+fld(['cf','Votre fonction',['Pasteur','Secrétaire','Trésorier','Départementaire']],'')+fld(['ct','Votre téléphone'],''):''}<p class=err id=le></p><div class=row><button class=pri onclick="svEg('${mo}')">${mo==='adm'?'Enregistrer et commencer':'Valider et obtenir mon code'}</button><button onclick="${mo==='new'?'loginUI()':'sset(\'egl_sk\',\'1\');app()'}">${mo==='new'?'Retour':'Annuler'}</button></div></div></div>`}
function svEg(mo){const g=k=>$('f_'+k).value.trim(),e={};EF.forEach(f=>e[f[0]]=g(f[0]));const c=[...document.querySelectorAll('.cu:checked')].map(x=>x.value),au=g('autre').toUpperCase();if(au)c.push(au);
if(!e.nom||!e.adresse)return $('le').textContent='Le nom et l’adresse de l’église sont obligatoires.';if(!c.length)return $('le').textContent='Choisissez au moins une monnaie.';e.monnaies=[...new Set(c)];
if(mo==='adm'){applyEg(e);registerEglise(e,'');log('Paramétrage de l’église');save();return app()}
const cn=g('cn');if(!cn)return $('le').textContent='Indiquez votre nom complet.';
if(blk().some(x=>x.eg.toLowerCase()===e.nom.toLowerCase()||x.cn.toLowerCase()===cn.toLowerCase()))return $('le').textContent='Cette église ou ce nom a été bloqué après un délai dépassé sans confirmation. Seul l’administrateur peut débloquer l’accès.';
const lk=+localStorage.egl_lock||0;if(Date.now()<lk)return $('le').textContent='Trop de tentatives : formulaire bloqué encore '+mm(lk-Date.now())+'.';
const ac=g('ac');let plan='';if(!ac||/^abonnement\s*free$/i.test(ac))plan='free';else{const cs=cdl(),c=/^\d{8}$/.test(ac)&&cs.find(x=>x.code===ac&&x.st!=='Utilisé'&&!x.pour);
if(!c){const n=(+localStorage.egl_bad||0)+1;localStorage.egl_bad=n>=3?0:n;if(n>=3)localStorage.egl_lock=Date.now()+18e5;return $('le').textContent='Ce code que vous tentez est erroné. Merci de contacter l’administrateur IssaCanoe.'+(n>=3?' Formulaire bloqué 30 minutes.':'')}
c.st='Utilisé';c.par=cn;sdc(cs);plan='vie';localStorage.egl_bad=0}const l=dtick();let code;do code=String(Math.floor(1e5+Math.random()*9e5));while(l.some(d=>d.code===code));
const did=uid();l.push({id:did,code,t0:Date.now(),st:'Code émis',eg:e,plan,cn,cf:g('cf'),ct:g('ct')});sdm(l);codeUI(code,did)}
function codeUI(c,id){clearInterval(window._wt);$('root').innerHTML=`<div class=login><div class=card><h2>Code provisoire</h2>${c?`<div class=big style="letter-spacing:6px">${c}</div><p class=mut>Valable 10 minutes. Saisissez-le ci-dessous.</p>`:''}<div class=big id=wc>--:--</div><p id=wm class=mut></p><label>Code</label><input id=cd inputmode=numeric autocomplete=off><p><button class=pri onclick=codeLogin()>Se connecter avec le code</button></p><p class=err id=le></p><p><button onclick=loginUI()>Retour</button></p></div></div>`;
if(!id)return;const t=()=>{const d=dtick().find(x=>x.id===id);if(!$('wc'))return clearInterval(window._wt);if(!d||d.st!=='Code émis'){clearInterval(window._wt);if(d&&d.st==='Expiré')lockScreen();return}const rem=d.t0+6e5-Date.now();$('wc').textContent=mm(rem);$('wm').textContent=rem<=12e4?'⚠️ Attention : le système sera bloqué dans '+Math.ceil(rem/60000)+' minute(s) si le code n’est pas saisi.':''};t();window._wt=setInterval(t,1000)}
function codeLogin(){log('Tentative de connexion par code provisoire','—');save();const l=dtick(),d=l.find(x=>x.code===$('cd').value.trim()),E=t=>$('le').textContent=t;if(!d)return E('Code inconnu.');if(d.st==='Expiré')return E('Ce code a expiré (10 minutes). Recommencez la configuration.');if(d.st==='Bloqué')return E('Compte provisoire bloqué : l’administrateur n’a pas répondu dans les 10 minutes.');if(d.st==='Attribué')return E('Votre compte est créé : connectez-vous avec vos identifiants.');
if(d.st==='Code émis'){d.st='Connecté';d.t1=Date.now();sdm(l)}waitUI(d.id)}
function waitUI(id){clearInterval(window._wt);$('root').innerHTML=`<div class=login><div class=card><h2>Compte provisoire</h2><p>En attente que l’administrateur vous communique votre nom d’utilisateur et votre mot de passe.</p><div class=big id=wc>--:--</div><p id=wm class=mut></p><p id=wb><button onclick="clearInterval(window._wt);loginUI()">Aller à la connexion</button></p></div></div>`;
const t=()=>{const d=dtick().find(x=>x.id===id);if(!$('wc'))return clearInterval(window._wt);if(d.st==='Connecté'){const rem=d.t1+6e5-Date.now();$('wc').textContent=mm(rem);$('wm').textContent=rem<=12e4?'⚠️ Attention : le système sera bloqué dans '+Math.ceil(rem/60000)+' minute(s) si l’administrateur ne vous a pas encore créé de compte.':''}
else if(d.st==='Attribué'){clearInterval(window._wt);$('wc').textContent='✅';$('wm').textContent='Votre compte est prêt : utilisez les identifiants donnés par l’administrateur.'}
else{clearInterval(window._wt);lockScreen()}};t();window._wt=setInterval(t,1000)}
function lockScreen(){$('root').innerHTML=`<div class=spl style="background:linear-gradient(135deg,#3a0d0d,#7a1717)"><div><div class=spe>🚫</div><h1>Application bloquée</h1><p>Le délai de 10 minutes est dépassé.<br>Votre nom et le nom de votre église sont désormais bloqués.<br>Seul l’administrateur peut vous débloquer et créer votre compte.<br>Fermez cette page et contactez l’administrateur.</p></div></div>`}
function adminWatch(){if(!me||me.role!=='admin'){clearInterval(window._aw);return}const b=$('bn');if(!b)return;const l=dtick().filter(d=>d.st==='Connecté');
const q=cdl().filter(x=>x.st==='Demandé');b.innerHTML=(q.length?`🔑 ${q.map(x=>esc(x.nom)+' ('+esc(x.eg||'')+') demande l’activation à vie. Code : '+x.code).join(' | ')} <button class=ok onclick="go('accueil')">Voir</button> `:'')+(l.length?`🔔 ${l.map(d=>esc(d.cn)+' ('+esc(d.cf)+', '+esc(d.eg.nom)+') se connecte, il reste '+mm(d.t1+6e5-Date.now())).join(' | ')} <button class=ok onclick="go('users')">Donner l’accès</button>`:'');b.style.display=(l.length||q.length)?'block':'none';const pr=$('pr');if(pr)pr.innerHTML=presH();const nn=l.length+q.length;if(nn>(window._ln||0)&&navigator.vibrate)navigator.vibrate(300);window._ln=nn}
const demCard=()=>{const l=dtick().slice(-8).reverse();return l.length?`<div class=card><h3>🔔 Demandes de connexion</h3><div class=tw><table><tr><th>Nom<th>Fonction<th>Église<th>État<th></tr>${l.map(d=>`<tr><td>${esc(d.cn)}<td>${esc(d.cf)}<td>${esc(d.eg.nom)}<td>${d.st}<td>${d.st==='Connecté'?`<button class=ok onclick="frmUd('${d.id}')">Créer le compte</button> <button onclick="apDem('${d.id}')">Appliquer le profil</button> ${mm(d.t1+6e5-Date.now())}`:''}`).join('')}</table></div></div>`:''};
function frmUd(did){const d=dtick().find(x=>x.id===did);if(!d||d.st!=='Connecté')return alert('Cette demande a expiré ou a déjà été traitée.');pend=did;frmU();$('f_nom').value=d.cn;$('f_eglise').value=d.eg.nom;$('f_role').value={'Pasteur':'pasteur','Secrétaire':'secretaire','Trésorier':'tresorier','Départementaire':'departement'}[d.cf]||'secretaire';roleChg()}
async function apDem(did){const d=dtick().find(x=>x.id===did);if(!d)return;if(!await ensAsk('Appliquer le profil « '+d.eg.nom+' » (monnaies : '+d.eg.monnaies.join(', ')+') à l’application ?'))return;applyEg({...d.eg});registerEglise(d.eg,d.cn+' ('+d.cf+(d.ct?', '+d.ct:'')+')');log('Profil de l’église appliqué : '+d.eg.nom);save();go('users')}
const CK='egl_codes',cdl=()=>{try{return JSON.parse(localStorage.getItem(CK))||[]}catch(e){return[]}},sdc=l=>localStorage.setItem(CK,JSON.stringify(l)),gen8=()=>{const l=cdl();let c;do c=String(Math.floor(1e7+Math.random()*9e7));while(l.some(x=>x.code===c));return c};
const beat=()=>{if(!me)return;if(me.plan==='free'&&me.trialEnd&&Date.now()>me.trialEnd&&me.role!=='admin'&&me.role!=='admin_limite'){const u=db.users.find(x=>x.id===me.id);if(u&&!u.blocked){u.blocked=true;log('Compte bloqué : délai d’essai dépassé',me.nom);save()}alert('Le délai d’essai est dépassé : votre compte est définitivement bloqué. Contactez l’administrateur pour activer l’abonnement à vie.');return out()}let P={};try{P=JSON.parse(localStorage.egl_pres||'{}')}catch(e){}P[me.id]={n:me.nom,r:me.role,e:curEgl(),t:Date.now()};localStorage.egl_pres=JSON.stringify(P)};
const unbeat=()=>{clearInterval(window._hb);if(!me)return;try{const P=JSON.parse(localStorage.egl_pres||'{}');delete P[me.id];localStorage.egl_pres=JSON.stringify(P)}catch(e){}};
const presH=()=>{let P={};try{P=JSON.parse(localStorage.egl_pres||'{}')}catch(e){}const l=Object.values(P).filter(x=>Date.now()-x.t<25e3);return l.length?l.map(x=>`<div class=ev><b>${esc(x.n)}</b><div>${RL[x.r]}${x.e?', '+esc(x.e):''}</div></div>`).join(''):'<p class=mut>Personne.</p>'};
const unblk=i=>{const l=blk();l.splice(i,1);sblk(l);log('Déblocage église/nom : accès rétabli');go('accueil')};
const adminBox=()=>{const cs=cdl(),rq=cs.filter(x=>x.st==='Demandé'),lib=cs.filter(x=>x.st==='Disponible'),bl=blk();return `<div class=card><h4>🔑 Activation à vie</h4>${rq.length?rq.map(x=>`<div class=todo>${esc(x.nom)} (${esc(x.eg||'')}) demande l’activation à vie. Code à lui envoyer : <b>${x.code}</b></div>`).join(''):'<p class=mut>Aucune demande d’activation.</p>'}<p><button onclick=newCode()>Générer un code d’activation à vie</button></p>${lib.map(x=>`<div class=ev><b>${x.code}</b><small class=mut>Disponible, usage unique</small></div>`).join('')}</div>${bl.length?`<div class=card><h4>🚫 Églises / noms bloqués (délai dépassé)</h4>${bl.map((x,i)=>`<div class=ev>${esc(x.cn)} — ${esc(x.eg)}<button onclick="unblk(${i})">Débloquer</button></div>`).join('')}</div>`:''}<div class=card><h4><span class=pulse></span>Connectés maintenant</h4><div id=pr>${presH()}</div></div>`};
const newCode=()=>{const l=cdl();l.push({code:gen8(),st:'Disponible',t:Date.now()});sdc(l);log('Code d’activation généré');save();go('accueil')};
const planBox=()=>{const r=cdl().find(x=>x.st==='Demandé'&&x.pour===me.id),rem=me.trialEnd?me.trialEnd-Date.now():null;return `<div class=card id=planBoxCard style="border:2px solid var(--acc)"><h4>⭐ Activez votre abonnement à vie</h4>${rem!=null?`<p id=planRem style="${rem<2*60000?'color:#b3372f;font-weight:600':'color:var(--mut)'}">⏳ Temps restant avant blocage définitif si non activé : <b>${mm(Math.max(0,rem))}</b></p>`:''}${r?`<p class=mut>Demande envoyée à l’administrateur. Saisissez le code de 8 chiffres reçu.</p><input id=ac inputmode=numeric maxlength=8><p><button class=pri onclick=actCode()>Valider le code</button></p>`:`<p class=mut>Abonnement free en cours.</p><button class=pri onclick=actReq()>Activer</button>`}</div>`};
function actReq(){const l=cdl();if(!l.some(x=>x.st==='Demandé'&&x.pour===me.id)){l.push({code:gen8(),st:'Demandé',pour:me.id,nom:me.nom,eg:curEgl(),t:Date.now()});sdc(l)}log('Demande d’activation à vie');save();alert('L’administrateur est alerté. Il vous enverra un code de 8 chiffres.');go('accueil')}
function actCode(){const c=$('ac').value.trim(),l=cdl(),x=/^\d{8}$/.test(c)&&l.find(y=>y.code===c&&y.st!=='Utilisé'&&(!y.pour||y.pour===me.id));
if(!x){me.bad=(me.bad||0)+1;log('Code d’activation erroné ('+me.bad+'/3)');save();if(me.bad>=3){me.blocked=true;save();alert('Ce code que vous tentez est erroné. Compte bloqué : contactez l’administrateur IssaCanoe.');return out()}return alert('Ce code que vous tentez est erroné. Merci de contacter l’administrateur IssaCanoe. Encore '+(3-me.bad)+' essai(s).')}
x.st='Utilisé';x.par=me.nom;sdc(l);me.plan='vie';me.bad=0;me.trialEnd=null;log('Abonnement à vie activé');save();alert('✅ Abonnement à vie activé. Merci !');go('accueil')}
function imp2(id){const u=db.users.find(x=>x.id===id),ea=ss('egl_adm'),a=ea?db.users.find(x=>x.id===ea):me;if(!u||!a||a.role!=='admin')return;if(u.blocked)return alert('Ce compte est bloqué : débloquez-le d’abord.');sset('egl_adm',a.id);log('Connexion en tant que '+u.nom+' (admin : '+a.nom+')',a.nom);unbeat();me=u;sset('egl_s',u.id);save();app()}
function back(){const a=db.users.find(x=>x.id===ss('egl_adm'));unbeat();sdel('egl_adm');if(!a)return out();me=a;sset('egl_s',a.id);log('Retour au compte admin');save();app()}
function splash(){const d=document.createElement('div');d.className='spl';d.innerHTML=`<div><div class=spe>🎉 🙌 ✨ 🎊 🙏</div><h1>${esc(me.nom)}, Bienvenue dans l’application Gestion de l’Église ${esc(curEgl())}</h1><p>${me.plan==='vie'?'✅ Abonnement à vie activé':'Abonnement free : activez votre abonnement à vie depuis le tableau de bord'}</p></div>`;document.body.appendChild(d);setTimeout(()=>d.remove(),5500)}
const eglCard=e=>`<div class=card><h3>${esc(e.nom)}</h3><p>${esc(e.adresse)}${e.ville?', '+esc(e.ville):''}${e.pays?', '+esc(e.pays):''}</p><p class=mut><small>${e.federation?'<b>'+esc(e.federation)+'</b> — ':''}${e.denom?esc(e.denom)+' — ':''}${e.pasteur?'Pasteur : '+esc(e.pasteur)+' — ':''}${e.tel?'Tél : '+esc(e.tel)+' — ':''}${e.email?esc(e.email):''}</small></p><p class=mut><small>${e.culte?'Culte : '+esc(e.culte)+' — ':''}${e.langues?'Langues : '+esc(e.langues)+' — ':''}${e.annee?'Fondée en '+esc(e.annee):''}</small></p><p class=mut><small>Monnaies : ${(e.monnaies||[]).join(', ')||'—'} · Membres enregistrés : ${db.membres.filter(m=>m.egl===e.nom).length} · Utilisateurs : ${db.users.filter(u=>u.eglise===e.nom).length}</small></p><p class=mut><small>Enregistrée le ${e.date||'—'}${e.contact?' · Contact initial : '+esc(e.contact):''}</small></p><div class=row><button onclick="frmEg2('${e.id}')">Modifier</button><button onclick="delEgl('${e.id}')">Supprimer la fiche</button><button onclick="setAdmEgl(_egn[${egKey(e.nom)}])">Gérer cette église</button><button class=ko onclick="egDelAll(_egn[${egKey(e.nom)}])">🗑 Supprimer l’église</button></div></div>`;
function frmEg2(id){const e=id?db.eglises.find(x=>x.id===id):{nom:'',adresse:'',ville:'',pays:'',tel:'',email:'',denom:'',pasteur:'',annee:'',culte:'',langues:'',nbm:'',reg:'',monnaies:[]};$('main').innerHTML=`<div class=card><h3>${id?'Modifier':'Ajouter'} une église</h3>${EF.map(f=>fld(f,e[f[0]]||'')).join('')}<label>Monnaies (séparées par une virgule)</label><input id=f_mon value="${esc((e.monnaies||[]).join(', '))}"><div class=row><button class=pri onclick="svEgl('${id||''}')">Enregistrer</button><button onclick="go('eglises')">Annuler</button></div></div>`}
function svEgl(id){const g=k=>$('f_'+k).value.trim(),e={};EF.forEach(f=>e[f[0]]=g(f[0]));if(!e.nom)return alert('Le nom de l’église est obligatoire.');e.monnaies=g('mon').split(',').map(x=>x.trim().toUpperCase()).filter(Boolean);db.eglises=db.eglises||[];const ex=id?db.eglises.find(x=>x.id===id):db.eglises.find(x=>x.nom===e.nom);if(ex)Object.assign(ex,e);else{e.id=uid();e.date=today();db.eglises.push(e)}log((id?'Modification':'Ajout')+' de la fiche église : '+e.nom);save();go('eglises')}
function egAskType(html,word){return new Promise(ok=>{const d=document.createElement('div');d.id='ensMod';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px';d.innerHTML='<div style="background:#fff;color:#1b2733;border-radius:14px;padding:18px;max-width:390px;width:100%;max-height:92vh;overflow:auto"><div id=eaT></div><p style="margin:10px 0 4px"><small>Tapez <b id=eaW></b> pour confirmer :</small></p><input id=eaI autocomplete=off autocapitalize=characters><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button id=eaN>Annuler</button><button id=eaY class=ko disabled>Supprimer</button></div></div>';d.querySelector('#eaT').innerHTML=html;d.querySelector('#eaW').textContent=word;document.body.appendChild(d);const i=d.querySelector('#eaI'),y=d.querySelector('#eaY'),end=v=>{d.remove();ok(v)};i.oninput=()=>{y.disabled=i.value.trim().toUpperCase()!==word.toUpperCase()};d.querySelector('#eaN').onclick=()=>end(false);y.onclick=()=>end(true)})}
async function egDelAll(nom){if(!me||me.role!=='admin')return;const q=x=>ensNorm(x)===ensNorm(nom),cols=['membres','depts','acts','entrees','sorties','camp','docs','cultes','ens','contact'],
lab={membres:'membre(s)',depts:'département(s)',acts:'activité(s)',entrees:'entrée(s)',sorties:'sortie(s)',camp:'ligne(s) camp meeting',docs:'document(s)',cultes:'culte(s)',ens:'enseignement(s) et audios',contact:'message(s)'};
ensSync();const lines=cols.map(c=>[c,(db[c]||[]).filter(x=>q(x.egl)).length]).filter(x=>x[1]).map(x=>x[1]+' '+lab[x[0]]),nu=db.users.filter(u=>u.role!=='admin'&&q(u.eglise)).length,nc=(db.corr||[]).filter(x=>q(x.de)||q(x.a)).length;
if(nu)lines.push(nu+' compte(s) utilisateur');if(nc)lines.push(nc+' courrier(s)');
if(!(await egAskType('<h3 style="margin:0 0 8px">🗑 Supprimer l’église « '+esc(nom)+' »</h3><p>Seront supprimés définitivement, sur cet appareil :</p><ul style="margin:6px 0 6px 18px"><li>la fiche et les paramètres de l’église</li>'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ul><p class=mut><small>Les comptes administrateur sont conservés.</small></p>','SUPPRIMER')))return;
const gone=db.ens.filter(x=>q(x.egl));cols.forEach(c=>{db[c]=(db[c]||[]).filter(x=>!q(x.egl))});
for(const x of gone){if(x.aid)try{await ensDelA(x.aid)}catch(e){}}
db.corr=(db.corr||[]).filter(x=>!(q(x.de)||q(x.a)));db.users=db.users.filter(u=>u.role==='admin'||!q(u.eglise));db.eglises=(db.eglises||[]).filter(x=>!q(x.nom));
['pub','progSem','progPas'].forEach(k=>{Object.keys(db[k]||{}).forEach(n=>{if(q(n))delete db[k][n]})});
const rest=knownEglises().filter(n=>!q(n));db.users.forEach(u=>{if(q(u.eglise))u.eglise=rest[0]||''});if(db.eg&&q(db.eg.nom))db.eg.nom=rest[0]||'';
log('Suppression de l’église : '+nom);save();toast('🗑','Église supprimée',nom,()=>{});
if(q(ls('adm_egl')||'')){if(rest[0])setAdmEgl(rest[0]);else{try{localStorage.removeItem('adm_egl')}catch(e){}rl()}return}
go('eglises')}
async function delEgl(id){const e=db.eglises.find(x=>x.id===id);if(!e)return;if(!await ensAsk('Supprimer la fiche de configuration de « '+e.nom+' » ? Les membres, utilisateurs et données existantes de cette église NE seront PAS supprimés — seule la fiche descriptive disparaît.'))return;db.eglises=db.eglises.filter(x=>x.id!==id);log('Suppression de la fiche église : '+e.nom);save();go('eglises')}
function svPubContent(){const eg=curEgl();db.pub=db.pub||{};db.pub[eg]=db.pub[eg]||{};PUBCATS.forEach(([k])=>{const v=$('f_pub_'+k).value.trim();if(v)db.pub[eg][k]={contenu:v,maj:today(),par:me.nom};else delete db.pub[eg][k]});log('Mise à jour du contenu public');save();go('pubcontent')}
function editProgSem(){const cur=(db.progSem||{})[curEgl()]||{};$('main').innerHTML=`<div class=card><h3>Programme de la semaine</h3><label>Contenu (activités, horaires, cultes...)</label><textarea id=f_ps rows=8 style="width:100%;box-sizing:border-box">${esc(cur.contenu||'')}</textarea><div class=row><button class=pri onclick=svProgSem()>Enregistrer et publier</button><button onclick="go('calendrier')">Annuler</button></div></div>`}
function svProgSem(){const v=$('f_ps').value.trim();if(!v)return alert('Le programme ne peut pas être vide.');db.progSem=db.progSem||{};db.progSem[curEgl()]={contenu:v,maj:today(),par:me.nom};log('Programme de la semaine publié');save();go('calendrier')}
function editProgPas(){const cur=(db.progPas||{})[curEgl()]||{};$('main').innerHTML=`<div class=card><h3>Programme du Pasteur</h3><label>Contenu</label><textarea id=f_pp rows=8 style="width:100%;box-sizing:border-box">${esc(cur.contenu||'')}</textarea><div class=row><button class=pri onclick=svProgPas()>Enregistrer (brouillon)</button><button onclick="go('calendrier')">Annuler</button></div></div>`}
function svProgPas(){const v=$('f_pp').value.trim();if(!v)return alert('Le programme ne peut pas être vide.');db.progPas=db.progPas||{};db.progPas[curEgl()]={contenu:v,statut:'Brouillon',par:me.nom,date:today()};log('Programme du Pasteur enregistré (brouillon)');save();go('calendrier')}
function envoyerProgPas(){const p=(db.progPas||{})[curEgl()];if(!p||!p.contenu)return;p.statut='Envoyé';log('Programme du Pasteur envoyé au secrétariat pour publication');save();go('calendrier')}
function publierProgPas(){const p=(db.progPas||{})[curEgl()];if(!p||!p.contenu)return;p.statut='Publié';p.publiePar=me.nom;p.datePub=today();log('Programme du Pasteur publié pour tous');save();go('calendrier')}

/* Correctifs et modules complémentaires : données conservées dans la base existante. */
db.biens=Array.isArray(db.biens)?db.biens:[];
db.plansFed=Array.isArray(db.plansFed)?db.plansFed:[];
function biensView(){
 const L=(db.biens||[]).filter(x=>(me.role==='admin'&&me.sup)||!x.egl||ensNorm(x.egl)===ensNorm(curEgl())).slice().reverse();
 return `<div class=card><div class=row><h3>🏠 Gestion des biens</h3><button class=pri onclick="bienForm()">＋ Déclarer un bien</button></div><p class=mut>Registre des biens, pièces jointes, état, signature et opérations financières traçables.</p><p class=mut><small>Circuit : Enregistrement → Vérification Pasteur → Validation Responsable → Archivage.</small></p></div>${window.bienQueueHTML?bienQueueHTML():''}
 ${L.length?L.map(x=>`<div class=card><div class=row><b>${esc(x.nom||'Bien sans nom')}</b><span class=tag>${esc(x.etat||'État non déclaré')}</span></div><p>Diacre : ${esc(x.diacre||'—')} · ${esc(x.sexe||'—')} · Établi le ${esc(x.date||'—')}</p><p>Observations : ${esc(x.obs||'—')}</p>${window.bienCircuitHTML?bienCircuitHTML(x):''}${x.sig?`<p>Signature : ${esc(x.sig)}</p>`:''}${(x.files||[]).map(f=>`<p>📎 ${esc(f.name)} ${f.data?`<a href="${SU(f.data)}" download="${esc(f.name)}">Voir/télécharger</a>`:''}</p>`).join('')}<div class=cw-actions><button onclick="bienPreview('${x.id}')">Aperçu</button><button onclick="bienFin('${x.id}','entrée')">Finance / Ajouter une entrée</button><button onclick="bienFin('${x.id}','sortie')">Ajouter une sortie</button><button onclick="bienFin('${x.id}','transfert')">Transfert vers trésorerie</button></div></div>`).join(''):'<div class=card class=mut>Aucun bien enregistré.</div>'}
 ${window.bienRespCard?bienRespCard():''}<div class=card><h3>✉️ Écrire au directeur fédéral d’audit</h3><label>Objet</label><input id=bauditobj><label>Message</label><textarea id=bauditmsg></textarea><button class=pri onclick="bienAudit()">Envoyer au directeur fédéral d’audit</button></div>`;
}
function bienForm(id){
 const x=(db.biens||[]).find(v=>v.id===id)||{};
 $('main').innerHTML=`<div class=card><h3>Déclaration d’un bien</h3><label>Nom / désignation du bien</label><input id=bien_nom value="${esc(x.nom||'')}"><label>Nom du diacre</label><input id=bd value="${esc(x.diacre||'')}"><label>Sexe</label><select id=bs><option>Homme</option><option ${x.sexe==='Femme'?'selected':''}>Femme</option></select><label>Date d’établissement</label><input id=bt type=date value="${esc(x.date||today())}"><label>État du bien</label><select id=be><option ${x.etat==='Bon état'?'selected':''}>Bon état</option><option ${x.etat==='Mauvais état'?'selected':''}>Mauvais état</option></select><label>Joindre images, PDF ou Word (2 Mo maximum par document)</label><input id=bf type=file multiple accept="image/*,.pdf,.doc,.docx"><label>Signature manuscrite (dessiner ci-dessous)</label><canvas id=bsig width=600 height=140 style="width:100%;border:1px solid #aaa;background:#fff;touch-action:none"></canvas><button onclick="bienClearSig()">Effacer signature</button><label>Observations</label><textarea id=bo>${esc(x.obs||'')}</textarea><button class=pri onclick="bienSave('${x.id||''}')">Enregistrer le bien</button> <button onclick="go('biens')">Annuler</button></div>`;
 const c=$('bsig'),ctx=c.getContext('2d');ctx.strokeStyle='#12324a';ctx.lineWidth=2;let on=false;const pos=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);const p=pos(e);ctx.beginPath();ctx.moveTo(...p)};c.onpointermove=e=>{if(on){ctx.lineTo(...pos(e));ctx.stroke()}};c.onpointerup=()=>on=false;
 if(x.signature){const im=new Image();im.onload=()=>ctx.drawImage(im,0,0,c.width,c.height);im.src=x.signature}
}
function bienClearSig(){const c=$('bsig');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height)}
async function bienSave(id){
 const files=[];for(const f of Array.from($('bf').files||[])){if(!(/^image\//.test(f.type)||/\.(pdf|docx?)$/i.test(f.name))){alert('Formats acceptés : images, PDF ou Word.');return}if(f.size>2*1024*1024){alert('Chaque document doit faire 2 Mo maximum : '+f.name);return}files.push({name:f.name,data:await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(f)})})}
 const old=(db.biens||[]).find(x=>x.id===id),c=$('bsig'),signature=c.toDataURL('image/png');
 const x={id:id||uid(),nom:$('bien_nom').value.trim(),diacre:$('bd').value.trim(),sexe:$('bs').value,date:$('bt').value,etat:$('be').value,obs:$('bo').value,signature, sig:'Signature manuscrite enregistrée',egl:curEgl(),archive:false,files:[...(old?.files||[]),...files],operations:old?.operations||[],federation:(typeof fedOfChurch==='function'?fedOfChurch(curEgl()):'')||old?.federation||'',etape:old?(old.etape&&old.etape!=='Rejeté'?old.etape:'Pasteur'):'Pasteur',hist:[...(old?.hist||[])],regPar:old?.regPar||me.nom,ts:Date.now()};
 if(!x.nom||!x.diacre){alert('Renseignez le nom du bien et le nom du diacre.');return}
 const _prev=old&&old.etape;if(old)Object.assign(old,x);else db.biens.push(x);try{window.bienCircuitSubmit&&bienCircuitSubmit(old||x,!old,_prev)}catch(e){console.warn(e)}log('Gestion des biens : '+x.nom+(old?' modifié':' enregistré — transmis au Pasteur pour vérification'));save();go('biens');
}
function bienPreview(id){const x=db.biens.find(v=>v.id===id);if(!x)return;const w=window.open('','_blank');if(!w){alert('Autorisez la fenêtre d’aperçu dans le navigateur.');return}w.document.write('<meta charset="utf-8"><title>Aperçu du bien</title><h2>Fiche de gestion des biens</h2>'+['nom','diacre','sexe','date','etat','obs'].map(k=>'<p><b>'+k+'</b> : '+esc(x[k]||'—')+'</p>').join('')+(x.signature?'<img style="max-width:400px" src="'+x.signature+'">':''));w.document.close()}
function bienFin(id,type){const x=db.biens.find(v=>v.id===id);if(!x)return;const montant=prompt('Montant de l’opération (laisser vide si non financier) :','');const note=prompt('Description / référence :','');x.operations=x.operations||[];x.operations.push({id:uid(),type,montant:montant||'',note:note||'',date:today(),par:me.nom,egl:curEgl(),statut:type==='transfert'?'À transférer':'Enregistrée'});if(type==='entrée'&&montant){db.entrees.push({id:uid(),date:today(),src:'Gestion des biens — '+x.nom,lib:'Entrée liée au bien',montant:+montant,dev:'CDF',egl:curEgl(),st:'Validée'})}if(type==='sortie'&&montant){db.sorties.push({id:uid(),date:today(),src:'Gestion des biens — '+x.nom,lib:'Sortie liée au bien',montant:+montant,dev:'CDF',egl:curEgl(),st:'Créée'})}log('Gestion des biens : '+type+' — '+x.nom);save();go('biens')}
function bienArchive(id){const x=db.biens.find(v=>v.id===id);if(!x)return;x.archive=true;x.archiveDate=today();(db.archivesBiens=db.archivesBiens||[]).push(JSON.parse(JSON.stringify(x)));log('Bien archivé : '+x.nom);save();go('biens')}
function bienAudit(){const msg=$('bauditmsg').value.trim();if(!msg){alert('Écrivez un message.');return}db.contact.push({id:uid(),thread:'audit-'+uid(),egl:curEgl(),pers:me.nom,sujet:'Message au directeur fédéral d’audit',msg,par:me.nom,date:today(),ts:Date.now(),auditFed:true});log('Message envoyé au directeur fédéral d’audit');save();alert('Message enregistré dans Nous écrire avec sa traçabilité.');$('bauditmsg').value=''}
function planFedView(){const L=(db.plansFed||[]).filter(x=>me.role==='admin'||ensNorm(x.federation||'UCO')===ensNorm(me.federation||me.fn||'UCO')||ensNorm(x.dept)===ensNorm(me.dept));return `<div class=card><h3>🗓️ Plans d’action fédéraux / UCO</h3><p class=mut>Les plans publiés par un département fédéral sont visibles par le département UCO correspondant.</p><label>Fédération</label><select id=pfed>${(window.gFeds?gFeds():['UCO','ACO','MIKIN']).map(x=>`<option>${esc(x)}</option>`).join('')}</select><label>Département</label><select id=pdept>${window.sysDepts(['Musique','MIFEM','Dorcas','J.A','Communication','Éducation','École du sabbat','Développement','G.C.V','Ministère personnel','Publication','Ministère des enfants','Vie et familles']).map(x=>`<option>${x}</option>`).join('')}</select><label>Titre</label><input id=ptitre><label>Plan d’action / planning</label><textarea id=pcontenu></textarea><button class=pri onclick="planFedSave()">Publier le plan</button></div>${L.map(x=>`<div class=card><b>${esc(x.dept)} — ${esc(x.titre)}</b><p>Fédération : ${esc(x.federation)} · publié par ${esc(x.par)} le ${esc(x.date)}</p><p style="white-space:pre-wrap">${esc(x.contenu)}</p></div>`).join('')}`}
function planFedSave(){const titre=$('ptitre').value.trim(),contenu=$('pcontenu').value.trim();if(!titre||!contenu){alert('Renseignez le titre et le contenu du plan.');return}db.plansFed.push({id:uid(),federation:$('pfed').value,dept:$('pdept').value,titre,contenu,par:me.nom,date:today(),ts:Date.now()});log('Plan d’action fédéral publié : '+titre);save();go('planFed')}
const V={accueil:()=>ensHome()+dash(),enseign:()=>{ensK=window._ensGo||null;window._ensGo=null;const h=ensView();ensSeen();return h},
membres:()=>list('membres'),bapteme:()=>list('bapteme'),depts:()=>list('depts'),acts:()=>list('acts'),biens:biensView,planFed:planFedView,contact:()=>ctPub()+`<div class=card><h3>Envoyer un document au secrétariat</h3><p class=mut>L’expéditeur doit être enregistré dans la base des membres.</p><button class=pri onclick=frmR()>📨 Envoyer un document</button></div>`+list('contact'),
finance:()=>balCards()+finGraphs()+trBox()+repBoth('all')+list('finance'),
developpement:()=>typeof window.renderDeveloppement==='function'?window.renderDeveloppement():`<div class=card><h2>🌱 Développement</h2><p class=mut>Chargement du module Développement…</p></div>`,
camp:()=>`<div class=grid>${DEV.map(d=>`<div class=card><small>Solde camp meeting ${d}</small><div class=big>${fmt(bal(d,1))}</div></div>`).join('')}</div>`+`<div class=g2>${DEV.map(d=>chart(d,1)).join('')}</div>`+repBoth('camp')+trBox()+acoBox()+list('camp'),
statsSec:()=>`<div class=card><h3>Statistiques du secrétariat</h3><div class=row>${perSel('tp2','stS()','mois')}<input type=date id=td2 value="${today()}" onchange=stS()></div><div id=to></div></div>`+list('statsSec'),
statsFin:()=>`<div class=card><h3>Statistiques financières</h3><div class=row>${perSel('fp','stF()','mois')}<label>Du</label><input type=date id=fdFrom value="${today()}" onchange=stF()><label>Au</label><input type=date id=fd value="${today()}" onchange=stF()></div><div id=fo></div></div><div class=g2>${DEV.map(chart).join('')}</div>`,
sorties:()=>{const L=own(db.sorties).filter(o=>o.st!=='Archivée').reverse();return `<div class=card><div class=row><h3>Dépenses / Sorties</h3>${isT()?'<button class=pri onclick=frmS()>+ Nouvelle sortie</button>':''}</div><p class=mut>Chemin : Créée, envoyée au Pasteur, validée, payée, puis archivée automatiquement. Le montant est réservé (« engagé ») dès la validation du Pasteur ; le solde réel ne diminue qu’au paiement.</p></div>`+(L.length?L.map(sc).join(''):'<div class=card><p class=mut>Aucune sortie à afficher.</p></div>')},
secretariat:()=>{const L=own(db.docs).filter(d=>d.st!=='Archivé').reverse();return `<div class=card><div class=row><h3>Documents du secrétariat</h3>${isS()?'<button class=pri onclick=frmD()>+ Nouveau document</button>':''}</div></div>`+(L.length?L.map(dcard).join(''):'<div class=card><p class=mut>Aucun document en cours.</p></div>')+secBox()},
rapport:()=>(can('finance')?balCards()+`<div class=g2>${DEV.map(d=>chart(d,0)).join('')}</div>`+repBoth('all'):'')+(can('camp')?repBoth('camp'):'')+(can('secretariat')?secBox()+donut():''),
eglises:()=>{const L=db.eglises||[],extra=knownEglises().filter(e=>!L.some(x=>x.nom===e));return `<div class=card><div class=row><h3>🏛️ Églises enregistrées</h3><div><button class=ko onclick="egReset()">🔄 Réinitialiser</button> <button class=pri onclick=frmEg2()>+ Ajouter manuellement</button></div></div><p class=mut>${L.length+extra.length} église(s) connue(s) dans le système. Données saisies lors de la configuration initiale.</p></div>${L.map(eglCard).join('')}${extra.map(nom=>`<div class=card><h3>${esc(nom)}</h3><p class=mut><small>Pas de fiche de configuration détaillée (église créée sans passer par le formulaire d’inscription).</small></p><p class=mut><small>Membres : ${db.membres.filter(m=>m.egl===nom).length} · Utilisateurs : ${db.users.filter(u=>u.eglise===nom).length}</small></p><div class=row><button onclick="frmEg2('')" data-n="${esc(nom)}">Compléter la fiche</button><button onclick="setAdmEgl(_egn[${egKey(nom)}])">Gérer cette église</button><button class=ko onclick="egDelAll(_egn[${egKey(nom)}])">🗑 Supprimer l’église</button></div></div>`).join('')}`},
calendrier:()=>{const eg=curEgl(),s=(db.progSem||{})[eg]||{},p=(db.progPas||{})[eg]||{};
return `<div class=card><div class=row><h3>🗓️ Programme de la semaine</h3>${isS()||(me.role==='admin'||GL(['calendrier'],'edit'))?`<button onclick=editProgSem()>✏️ ${s.contenu?'Modifier':'Rédiger'}</button>`:''}</div>${s.contenu?`<p style="white-space:pre-wrap">${esc(s.contenu)}</p><p class=mut><small>Mis à jour le ${s.maj} par ${esc(s.par)}</small></p>`:'<p class=mut>Aucun programme publié pour cette semaine.</p>'}</div>
<div class=card><div class=row><h3>⛪ Programme du Pasteur</h3>${isP()?`<button onclick=editProgPas()>✏️ ${p.contenu?'Modifier':'Rédiger'}</button>`:''}</div>${p.contenu?`<p style="white-space:pre-wrap">${esc(p.contenu)}</p><p class=mut><small>${p.statut==='Publié'?'Publié le '+esc(p.datePub)+' par '+esc(p.publiePar):p.statut} — rédigé par ${esc(p.par)}</small></p>`:'<p class=mut>Aucun programme du Pasteur pour le moment.</p>'}${isP()&&p.contenu&&p.statut==='Brouillon'?`<div class=row><button class=pri onclick=envoyerProgPas()>Envoyer au secrétariat</button></div>`:''}${(isS()||(me.role==='admin'||GL(['calendrier'],'edit')))&&p.statut==='Envoyé'?`<div class=row><button class=pri onclick=publierProgPas()>📣 Publier pour tous</button></div>`:''}</div>`},
pubcontent:()=>{const eg=curEgl(),d=(db.pub||{})[eg]||{};return `<div class=card><h3>📣 Contenu du site public</h3><p class=mut>Le « Site public » est ce que voit n’importe quel visiteur <b>avant de se connecter</b> : il choisit l’église, lit les textes des rubriques ci-dessous, écoute les enseignements publiés (menu « Écouter les enseignements ») et peut écrire à l’église (les messages arrivent dans « Nous écrire »).</p></div>${PUBCATS.map(([k,ic,l])=>`<div class=card><h4>${ic} ${l}</h4><textarea id=f_pub_${k} rows=4 style="width:100%;box-sizing:border-box">${esc((d[k]&&d[k].contenu)||'')}</textarea></div>`).join('')}<div class=row><button class=pri onclick=svPubContent()>Enregistrer</button></div>`},
correspondance:()=>{const my=curEgl(),recu=db.corr.filter(x=>ensNorm(x.a)===ensNorm(my)).slice().reverse(),envoye=db.corr.filter(x=>ensNorm(x.de)===ensNorm(my)).slice().reverse();return `<div class=card><div class=row><h3>📮 Correspondance inter-églises</h3><div><button class=pri onclick=frmCorr()>+ Nouveau courrier</button> <button onclick="$('f_corrimp').click()">📥 Importer un courrier reçu</button><input type=file id=f_corrimp style="display:none" onchange="impCorr(this)"></div></div><p class=mut>Transfert de membre, demande d’occupation de salle, renseignements ou lettre échangés avec une autre église. Si l’autre église utilise un autre appareil : « 📤 Envoyer en fichier » sur le courrier, puis elle l’importe ici.</p></div><div class=card><h4>📥 Reçus${recu.filter(x=>x.st==='Envoyé').length?' — '+recu.filter(x=>x.st==='Envoyé').length+' en attente':''}</h4>${recu.length?recu.map(corrCard).join(''):'<p class=mut>Aucun courrier reçu.</p>'}</div><div class=card><h4>📤 Envoyés</h4>${envoye.length?envoye.map(corrCard).join(''):'<p class=mut>Aucun courrier envoyé.</p>'}</div>`},
roles:()=>{const rl=roleList();return `<div class=card><div class=row><h3>Gestion des rôles</h3><button class=pri onclick=frmRole()>+ Nouveau rôle</button></div><div class=tw><table><tr><th>Libellé<th>Modules autorisés par défaut<th></tr>${rl.map(r=>`<tr><td>${esc(r.label)}<td>${r.perms.map(p=>lab(p)).join(', ')}<td><button onclick="frmRole('${r.key}')">Modifier</button>${BASE_ROLES.includes(r.key)?'':` <button onclick="delRole('${r.key}')">Supprimer</button>`}`).join('')}</table></div></div>`},
archives:()=>`<div class=card><h3>Archives du secrétariat</h3><input id=q placeholder="Rechercher par référence (ex. DOC-2026-001)" oninput="ar('D')"></div><div id=al2></div>`,
archT:()=>`<div class=card><h3>Archives trésorerie</h3><input id=q placeholder="Rechercher par référence (ex. SRT-2026-001)" oninput="ar('T')"></div><div id=al2></div>`,
histo:()=>`<div class=card><h3>Historique des actions</h3>${db.logs.length?`<div class=tw><table><tr><th>Date<th>Utilisateur<th>Rôle<th>Action<th>Appareil</tr>${db.logs.map(l=>`<tr><td>${l.t}<td>${esc(l.u)}<td>${esc(l.r)}<td>${esc(l.a)}<td>${esc(l.d||'—')}`).join('')}</table></div>`:'<p class=mut>Aucune action enregistrée.</p>'}</div><div class=card><h4>Historique archivé</h4><p class=mut>Les actions de plus de 30 jours quittent ce tableau et sont archivées : ${db.logArch.length} ligne(s).</p><button onclick=expLog()>Exporter l’archive</button></div>`,
users:()=>demCard()+`<div class=card><div class=row><h3>Utilisateurs</h3><button class=pri onclick=frmU()>+ Ajouter</button></div><div class=tw><table><tr><th>Nom<th>Identifiant<th>Rôle<th>Département<th>Église<th>Abonnement<th>État<th></tr>${db.users.map(u=>`<tr><td>${esc(u.nom)}<td>${esc(u.login)}<td>${roleLabel(u.role)}<td>${esc(u.dept)}<td>${esc(u.eglise||'')}${u.fn?' ('+esc(u.fn)+')':''}<td>${u.plan==='free'?'Free':u.plan==='vie'?'À vie':''}<td>${u.blocked?'Bloqué':'Actif'}<td>${u.blocked?`<button class=ok onclick="unb('${u.id}')">Débloquer</button> `:(u.id!==me.id&&u.role!=='admin'?`<button onclick="blkU('${u.id}')">Bloquer</button> `:'')}${u.id!==me.id&&u.role!=='admin'?`<button onclick="imp2('${u.id}')">Se connecter</button> `:''}<button onclick="frmU('${u.id}')">✎</button> <button onclick="del('users','${u.id}')">🗑</button>`).join('')}</table></div></div>`,
privacy:()=>`<div class=card><h3>Politique de confidentialité</h3><textarea id=pv style="min-height:200px">${esc(db.set.priv)}</textarea><p><button class=pri onclick="db.set.priv=$('pv').value;save();alert('Enregistré')">Enregistrer</button></p></div>`,
params:()=>`<div class=card><h3>Paramétrage</h3><p class=mut>Accès réservé à l’administrateur.</p><label>Logo de l’église</label><span class=btn onclick="this.querySelector('input').click()">📷 Choisir le logo<input class=vh type=file accept="image/*" onchange=logo(this)></span></div>
<div class=card><h3>Sauvegarde des données</h3><p class=mut>Les données restent dans ce navigateur pendant les mises à jour de l’application. Avant de remplacer le fichier, exportez une sauvegarde JSON et gardez-la à part. Sur un autre appareil ou si les données ne se chargent pas après mise à jour, utilisez « Importer une sauvegarde » pour les récupérer.</p><div class=row><button class=pri onclick=exp()>Exporter une sauvegarde</button><button onclick="save();go('params')">Sauvegarder maintenant</button><span class=btn onclick="this.querySelector('input').click()">Importer une sauvegarde<input class=vh type=file accept=".json,application/json" onchange=imp(this)></span></div><p>Dernière sauvegarde automatique : ${db.set.last||'—'}</p></div>
<div class=card><h3>🛡️ Sécurité et contrôle du système</h3><div class=row><button onclick=hc()>🔍 Vérifier la santé du système</button><button onclick="rst(db.trash.length-1)">↩️ Restaurer la dernière suppression</button><button onclick=trashV()>🗑️ Voir la corbeille</button><button class=ko onclick="wipe(true)">Effacer toutes les données</button></div><h4>🧹 Vider tout sauf :</h4>${[['membres','Membres'],['bapteme','Baptême'],['depts','Départements'],['acts','Activités'],['camp','Camp meeting'],['entrees','Entrées'],['sorties','Sorties'],['docs','Documents'],['contact','Messages'],['logs','Historique']].map(c=>`<label class=ck><input type=checkbox class=kp value=${c[0]}${['membres','depts'].includes(c[0])?' checked':''}> ${c[1]}</label>`).join('')}<p class=mut>Les utilisateurs sont toujours conservés.</p><button class=ko onclick=wipe()>Vider</button></div><div class=card><h3>🏛️ Profil de l’église</h3><p>${esc(db.eg.nom||'Non renseigné')}, ${esc(db.eg.adresse||'')}<br>Monnaies : ${DEV.join(', ')}</p><button onclick="egUI('adm')">Modifier le profil de l’église</button></div>${clotCard()}<p class=mut>Version du logiciel : V4.3</p>`};
const P={accueil:live,finance:()=>repRun('all'),camp:()=>repRun('camp'),rapport:()=>{if(can('finance'))repRun('all');if(can('secretariat'))sec()},statsSec:stS,statsFin:stF,secretariat:sec,archives:()=>ar('D'),archT:()=>ar('T')};
db.users.forEach(u=>initActions(u));
db.users.forEach(u=>{if(['admin','pasteur','secretaire'].includes(u.role)){u.perms=u.perms||[];['biens','planFed'].forEach(k=>{if(!u.perms.includes(k))u.perms.push(k)});u.actions=u.actions||{};['biens','planFed'].forEach(k=>u.actions[k]={view:true,add:true,edit:true,delete:u.role==='admin'})}});
db.users.forEach(u=>{if(false&&!u.v3&&u.role!=='admin'){(DEF[u.role]||[]).filter(k=>['statsSec','statsFin'].includes(k)&&!(u.perms||[]).includes(k)).forEach(k=>u.perms=[...(u.perms||[]),k]);u.v3=1}});
if((db.eg.monnaies||[]).length){DEV.length=0;DEV.push(...db.eg.monnaies)}D.dev=DEV[0];
window.setInterval(()=>{try{dtick()}catch(e){}},2e4);
function imp0(el){if((typeof window.__srvMode==='function'&&window.__srvMode())){el.value='';return alert('Mode serveur : l’importation d’un fichier avant connexion est désactivée. Connectez-vous d’abord, puis utilisez la fusion.')}const f=el.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const x=JSON.parse(r.result);if(!Array.isArray(x.users)||!Array.isArray(x.membres))throw 0;db=Object.assign(dflt(),x);db.set=Object.assign(dflt().set,db.set);save();loginUI()}catch(e){alert('Sauvegarde invalide.')}};r.readAsText(f)}
window.setInterval(checkNotifs,6000);

/* ===== Écran d'accueil (générique de 10 secondes) ===== */
const INTRO_LOGO='data:image/webp;base64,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';
function rl(){try{sessionStorage.setItem('egl_skipIntro','1')}catch(e){}location.reload()}
function closeIntro(){if(document.getElementById('intro'))return;try{window.GSound&&GSound.play('close')}catch(e){}const d=document.createElement('div');d.id='intro';d.setAttribute('role','img');d.setAttribute('aria-label','GEGISS — Fermeture session');d.innerHTML='<div class=lg><div class=gr></div><img alt="" src="'+INTRO_LOGO+'"></div><div class=t1>GEGISS</div><div class=bar></div><div class=t2>Gestion et Administration<br>de l’Église</div><div class=t3>Fermeture session…</div><div class=prog><i></i></div>';d.classList.add('cls');if(!document.getElementById('clsCss')){const st=document.createElement('style');st.id='clsCss';st.textContent='#intro.cls .t1{animation-delay:.2s}#intro.cls .bar{animation-delay:.4s}#intro.cls .t2{animation-delay:.6s}#intro.cls .t3{animation-delay:.9s}#intro.cls .prog i{animation-duration:10s}';document.head.appendChild(st)}document.body.appendChild(d);setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),600)},10000)}
function intro(done){let fin=false;const d=document.createElement('div');d.id='intro';d.setAttribute('role','img');d.setAttribute('aria-label','GEGISS — Gestion et Administration de l’Église');
d.innerHTML='<div class=lg><div class=gr></div><img alt="" src="'+INTRO_LOGO+'"></div><div class=t1>GEGISS</div><div class=bar></div><div class=t2>Gestion et Administration<br>de l’Église</div><div class=t3>Bienvenue</div><div class=prog><i></i></div><button class=skip>Passer ›</button>';
document.body.appendChild(d);
const end=()=>{if(fin)return;fin=true;clearTimeout(tm);done();d.classList.add('out');setTimeout(()=>d.remove(),600)};
const tm=setTimeout(end,5000);d.querySelector('.skip').onclick=end}
let skipI=false;try{skipI=sessionStorage.getItem('egl_skipIntro')==='1';sessionStorage.removeItem('egl_skipIntro')}catch(e){}

/* ===== V1.2 CORRECTIFS FONCTIONNELS ===== */
(function(){
  const sameE=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
  const churchOfUser=u=>u&&u.eglise||'';
  const churchOfMember=m=>m&&m.egl||curEgl();
  const activeMembers=()=>own(db.membres).filter(m=>!['Transfert demandé','Transféré','Radié'].includes(m.statut));
  const findMemberByUser=u=>{if(!u)return null;return db.membres.find(m=>m.id===u.memberId)||db.membres.find(m=>sameE(m.nom,u.nom)&&(!u.eglise||sameE(m.egl,u.eglise)));};
  const isRestrictedMember=m=>!!m&&['Transfert demandé','Transféré','Radié'].includes(m.statut);

  function cascadeChurchBlock(egl,reason){
    if(!egl)return;
    let n=0;
    db.users.forEach(u=>{if(u.role!=='admin'&&sameE(u.eglise,egl)){if(!u.blocked){u.blocked=true;n++}u.blockReason=reason||'Blocage de sécurité de l’église';}});
    if(n)log('Blocage en cascade de '+n+' compte(s) de l’église '+egl);
  }
  function cascadeChurchUnblock(egl){
    if(!egl)return;
    db.users.forEach(u=>{if(u.role!=='admin'&&sameE(u.eglise,egl)&&u.blockReason==='Blocage du secrétaire'){u.blocked=false;u.blockReason='';}});
  }
  function markMemberTransfer(m,final){
    if(!m)return false;
    m.statut=final?'Transféré':'Transfert demandé';
    m.transferredAt=m.transferredAt||today();
    m.active=false;
    const us=db.users.filter(u=>u.role!=='admin' && (u.memberId===m.id || (sameE(u.nom,m.nom)&&sameE(u.eglise,m.egl))));
    us.forEach(u=>{u.blocked=true;u.memberDisabled=true;u.memberStatus=m.statut;u.blockReason=final?'Membre transféré':'Transfert demandé — compte désactivé';});
    if(final){db.transferts=db.transferts||[];if(!db.transferts.some(t=>t.memberId===m.id&&t.final))db.transferts.push({id:uid(),memberId:m.id,nom:m.nom,egl:m.egl,date:today(),final:true,par:me&&me.nom});}
    log((final?'Transfert finalisé':'Demande de transfert')+' : '+m.nom);
    return true;
  }
  function memberGuard(nom){
    if(!nom)return true;
    const m=db.membres.find(x=>sameE(x.nom,nom));
    if(isRestrictedMember(m)){alert('Opération bloquée : « '+nom+' » est « '+m.statut+' ». Aucune nouvelle opération ne peut être enregistrée pour ce membre.');return false;}
    return true;
  }

  /* Connexion : contrôle membre + blocage en cascade. */
  login=function(){
    reload();
    const l=$('lg').value.trim(),pw=$('pw').value,u=db.users.find(x=>x.login.toLowerCase()===l.toLowerCase());
    if(!u||!pwOK(u,pw)){log('Échec de connexion : '+(!u?'identifiant inconnu':'mot de passe incorrect')+' (identifiant « '+l+' »)',l||'—');save();return $('le').textContent=!u?'Identifiant inconnu. Vérifiez qu’il a été créé sur cet appareil.':'Mot de passe incorrect.'}
    if(u.role==='secretaire'&&u.blocked&&u.eglise){cascadeChurchBlock(u.eglise,'Blocage du secrétaire');save();}
    const cm=findMemberByUser(u);
    if(cm&&isRestrictedMember(cm)){u.blocked=true;u.memberDisabled=true;save();return $('le').textContent='Compte désactivé : ce membre est '+cm.statut+'.';}
    if(u.plan==='free'&&u.trialEnd&&Date.now()>u.trialEnd&&!u.blocked&&u.role!=='admin'){u.blocked=true;log('Compte bloqué : délai d’essai dépassé',u.nom);save()}
    if(u.blocked){log('Connexion refusée (compte bloqué)',u.nom);save();return $('le').textContent='Compte bloqué. Seul l’administrateur général peut réactiver ce compte.'}
    me=u;sdel('egl_adm');sset('egl_s',u.id);log('Connexion');save();app()
  };

  unb=function(id){
    if(!me||me.role!=='admin')return alert('Seul l’Administrateur général peut réactiver un compte.');
    const u=db.users.find(x=>x.id===id);if(!u)return;
    if(u.memberDisabled)return alert('Ce compte appartient à un membre transféré/désactivé et ne peut pas être réactivé.');
    u.blocked=false;u.blockReason='';u.strikes=0;ensTrialFix(u);log('Déblocage administrateur : '+u.nom);save();toast('✅','Compte débloqué',u.nom,()=>{});go('users')
  };
  blkU=async function(id){
    if(!me||me.role!=='admin')return alert('Seul l’Administrateur général peut effectuer ce blocage.');
    const u=db.users.find(x=>x.id===id);if(!u||u.id===me.id||u.role==='admin')return;
    if(!(await ensAsk('Bloquer le compte de '+u.nom+' ?')))return;
    u.blocked=true;u.blockReason='Blocage administrateur';
    if(u.role==='secretaire'&&u.eglise){cascadeChurchBlock(u.eglise,'Blocage du secrétaire');db.users.filter(x=>x.eglise===u.eglise&&x.role!=='admin').forEach(x=>x.blockReason='Blocage du secrétaire');}
    log('Blocage administrateur : '+u.nom);save();go('users')
  };

  /* Validation générale des opérations impliquant un membre. */
  const oldSv=sv;
  sv=function(m,id){
    if(m==='membres'&&id){const old=db.membres.find(x=>x.id===id);if(old&&isRestrictedMember(old)&&me.role!=='admin')return alert('Ce membre est '+old.statut+' : modification interdite.');}
    return oldSv(m,id);
  };

  /* Statistiques : 3 tentatives, cohérence avec la BDD. */
  const oldStS=stS;
  stS=function(){return oldStS();};
  const validateStat=function(){
    if(!me)return false;
    const vals=['h','f','e','v'].map(k=>Math.max(0,parseInt($('f_'+k)?.value||0,10)||0));
    const [H,F,E,V]=vals;
    const members=activeMembers();
    const men=members.filter(m=>m.sexe==='M' && !((+m.age||999)<18) && !['Enfant','enfant','Enfant(e)'].includes(m.categorie)).length;
    const women=members.filter(m=>m.sexe==='F' && !((+m.age||999)<18) && !['Enfant','enfant','Enfant(e)'].includes(m.categorie)).length;
    const children=members.filter(m=>['Enfant','enfant','Enfant(e)'].includes(m.categorie)||(+m.age>=0&&+m.age<18)).length;
    const errs=[];if(H>men)errs.push('Hommes saisis '+H+' > '+men+' enregistrés');if(F>women)errs.push('Femmes saisies '+F+' > '+women+' enregistrées');if(E>children)errs.push('Enfants saisis '+E+' > '+children+' enregistrés');
    if(H+F+E+V<0)return ['Valeurs invalides'];
    return errs;
  };
  function statSave(){
    const errs=validateStat();
    if(errs.length){me.statStrikes=(me.statStrikes||0)+1;log('Incohérence statistique : '+errs.join('; ')+' ('+me.statStrikes+'/3)');save();if(me.statStrikes>=3&&me.role!=='admin'&&me.role!=='admin_limite'){me.blocked=true;me.blockReason='3 incohérences statistiques';save();alert('Compte bloqué après 3 tentatives de saisie statistique incohérente. Seul l’Administrateur général peut le réactiver.');return out()}alert('Saisie incohérente. '+errs.join(' ; ')+'\nTentative '+me.statStrikes+'/3.');return false}
    me.statStrikes=0;return true;
  }
  const oldFrm=frm;
  frm=function(m,id){
    if(m==='statsSec')return oldFrm(m,id);
    return oldFrm(m,id);
  };

  /* Documents secrétariat selon les spécifications. */
  const INTERNAL=['Procès-verbal (PV)','Certificat','Attestation','Autres'];
  const INTER=['Transfert de membre','Certificat','Témoignage','Demande d’occupation d’église','Attestation','Fiche de renseignements','Autres'];
  frmD=function(){
    att=[];$('main').innerHTML=`<div class=card><h3>🗂️ Nouveau document du secrétariat</h3>
      <label>Catégorie</label><select id=f_dtype><option value="internal">Document interne</option><option value="inter">Document inter-églises / acte administratif</option></select>
      <label>Type</label><select id=f_type></select><label>Sens</label><select id=f_sens><option>Interne</option><option>Sortant</option></select>
      <label>Objet</label><input id=f_objet><label>Destinataire membre (BDD)</label><select id=f_mb><option value="">— Sélection obligatoire pour un document interne</option>${own(db.membres).filter(m=>!isRestrictedMember(m)).map(m=>`<option>${esc(m.nom)}</option>`).join('')}</select>
      <label>Église d’accueil</label><select id=f_destE><option value="">— Sélection obligatoire pour un document inter-églises</option>${allEglises().filter(e=>!sameE(e,curEgl())).map(e=>`<option>${esc(e)}</option>`).join('')}</select>
      <label>Contenu</label><textarea id=f_contenu rows=8></textarea><label>Mode d’expédition</label><select id=f_mode><option>Directe / Confidentielle</option><option>Mains propres</option></select>
      <label>Pièces jointes</label>${attUI()}<div class=row><button class=pri onclick=svD()>Enregistrer</button><button onclick="go('secretariat')">Annuler</button></div></div>`;
    const fill=()=>{const inter=$('f_dtype').value==='inter';$('f_type').innerHTML=(inter?INTER:INTERNAL).map(x=>`<option>${esc(x)}</option>`).join('');$('f_sens').value=inter?'Sortant':'Interne';$('f_sens').disabled=inter;$('f_mb').style.display=inter?'none':'block';$('f_destE').style.display=inter?'block':'none';};
    $('f_dtype').onchange=fill;fill();
  };
  svD=function(){
    const inter=$('f_dtype').value==='inter',type=$('f_type').value,sens=$('f_sens').value,objet=$('f_objet').value.trim(),contenu=$('f_contenu').value.trim(),mb=$('f_mb').value,destE=$('f_destE').value,mode=$('f_mode').value;
    if(!type||!objet||!contenu)return alert('Type, objet et contenu sont obligatoires.');if(!att.length)return alert('Joignez au moins une pièce justificative.');
    if(inter&&!destE)return alert('Sélectionnez obligatoirement l’église d’accueil.');if(!inter&&!mb)return alert('Sélectionnez obligatoirement le destinataire dans la BDD des membres.');if(mb&&!memberGuard(mb))return;
    const o={id:uid(),ref:nref('DOC',db.docs),egl:curEgl(),type,sens,objet,contenu,mb:inter?'':mb,destE:inter?destE:'',att:[...att],date:today(),st:sens==='Sortant'?'Créé':'Créé',sec:me.nom,mode,approvalRequired:sens==='Sortant'||inter};
    if(type==='Lettre de transfert'&&mb){const m=db.membres.find(x=>sameE(x.nom,mb));if(m)markMemberTransfer(m,false)}
    db.docs.push(o);log('Création document : '+o.objet);save();go('secretariat')
  };

  /* Validation pastorale + archivage courrier sortant. */
  dc=function(id,a){
    const d=db.docs.find(x=>x.id===id);if(!d)return;
    if(a==='ok'&&!isP())return alert('Seul le Pasteur ou un validateur autorisé peut approuver.');
    if(a==='send'&&!isS())return alert('Seul le secrétariat peut envoyer le document au Pasteur.');
    if(a==='send'){d.st='Envoyé au Pasteur';d.h=(d.h||[]).concat({s:d.st,par:me.nom,d:today()});log('Document envoyé au Pasteur : '+d.ref);save();go(cur);return}
    if(a==='ok'){askInput('Validation pastorale','Saisissez votre signature / nom de validation.',me.nom,sg=>{if(!sg)return;d.st='Validé';d.pas=me.nom;d.sig=sg;d.dv=today();d.act='Validé et signé';d.approved=true;d.approvedAt=Date.now();d.h=(d.h||[]).concat({s:'Validé',par:me.nom,d:today()});log('Document validé par le Pasteur : '+d.ref);save();go(cur)});return}
    if(a==='am'||a==='rf'){askInput(a==='am'?'Amendements demandés':'Motif du refus','Observation',d.note||'',n=>{d.st=a==='am'?'Amendement':'Refusé';d.note=n;d.pas=me.nom;d.dv=today();save();go(cur)});return}
    if(a==='arc'){
      if(!d.approved&&d.st!=='Validé')return alert('Le document doit être approuvé par le Pasteur avant archivage.');
      d.st='Archivé';d.archive={categorie:/transfert/i.test(d.type)?'Courrier Sortant / Transferts':'Courrier Sortant',date:today(),mode:d.mode||'Directe / Confidentielle',ref:d.ref};
      if(d.type==='Lettre de transfert'&&d.mb){const m=db.membres.find(x=>sameE(x.nom,d.mb));if(m)markMemberTransfer(m,true)}
      log('Document archivé : '+d.ref+' — '+d.archive.categorie);save();go(cur)
    }
  };

  /* Correspondance inter-églises enrichie. */
  frmCorr=function(){
    att=[];const eg=allEglises().filter(e=>!sameE(e,curEgl()));$('main').innerHTML=`<div class=card><h3>📮 Nouveau courrier inter-églises</h3><label>Église d’accueil</label><select id=f_ca><option value="">— Sélection obligatoire —</option>${eg.map(e=>`<option>${esc(e)}</option>`).join('')}</select><label>Type</label><select id=f_ctype>${INTER.map(t=>`<option>${esc(t)}</option>`).join('')}</select><label>Membre concerné</label><select id=f_cmn><option value="">— Aucun / sélectionner —</option>${own(db.membres).filter(m=>!isRestrictedMember(m)).map(m=>`<option>${esc(m.nom)}</option>`).join('')}</select><label>Objet</label><input id=f_cobjet><label>Contenu</label><textarea id=f_ccontenu rows=8></textarea><label>Mode d’expédition</label><select id=f_cmode><option>Directe / Confidentielle</option><option>Mains propres</option></select><label>Pièces jointes</label>${attUI()}<div class=row><button class=pri onclick=svCorr()>Enregistrer le courrier</button><button onclick="go('correspondance')">Annuler</button></div></div>`;
  };
  svCorr=function(){const dest=$('f_ca').value,type=$('f_ctype').value,m=$('f_cmn').value,objet=$('f_cobjet').value.trim(),contenu=$('f_ccontenu').value.trim(),mode=$('f_cmode').value;if(!dest||!type||!objet||!contenu)return alert('Église d’accueil, type, objet et contenu sont obligatoires.');if(!att.length)return alert('Ajoutez les documents justificatifs.');if(m&&!memberGuard(m))return;db.corr.push({id:uid(),ref:nref('COR',db.corr),de:curEgl(),a:dest,type,objet,contenu,membre:m,att:[...att],date:today(),par:me.nom,st:'À valider par le Pasteur',mode,approvalRequired:true});log('Courrier inter-églises préparé : '+dest);save();go('correspondance')};

  /* Champs membres : catégorie et date de baptême. L’âge n’est plus un champ du formulaire. */
  /* Âge est conservé et calculé automatiquement depuis la date de baptême. */
  if(!S.membres.f.some(x=>x[0]==='bapt'))S.membres.f.splice(2,0,['bapt','Date baptême','date']);
  if(!S.membres.f.some(x=>x[0]==='categorie'))S.membres.f.splice(3,0,['categorie','Catégorie',['Hommes','Femmes','Enfants']]);

  /* Intercepter la sauvegarde d'une statistique depuis le formulaire générique. */
  const origSv=sv;
  sv=function(m,id){
    if(m==='cultes'){
      if(!statSave())return;
    }
    return origSv(m,id);
  };

  /* Bouton d'archivage PDF : le navigateur produit le PDF via sa boîte d'impression. */
  const oldPr=pr;
  pr=function(id){const d=db.docs.find(x=>x.id===id);if(!d)return;printDoc(`<h2>${esc(curEgl())}</h2><h3>${esc(d.ref)} — ${esc(d.objet)}</h3><p><b>Type :</b> ${esc(d.type)}<br><b>Destinataire :</b> ${esc(d.mb||d.destE||'—')}<br><b>Sens :</b> ${esc(d.sens)}<br><b>Mode :</b> ${esc(d.mode||'—')}<br><b>Date :</b> ${esc(d.date)}</p><hr><div>${esc(d.contenu).replace(/\n/g,'<br>')}</div><hr><p><b>Secrétaire :</b> ${esc(d.sec||'—')}<br><b>Pasteur :</b> ${esc(d.pas||'—')}<br><b>Signature :</b> ${esc(d.sig||'—')}<br><b>Validation :</b> ${esc(d.dv||'—')}</p>`)};

  /* Rendre le module statistiques plus explicite. */
  P.statsSec=()=>`<div class=card><h3>Statistiques du secrétariat</h3><p class=mut>Statistiques calculées à partir des membres reconnus dans la base et des présences enregistrées.</p><div class=row><label>Période</label><select id=tp2 onchange=stS()><option value=jour>Par jour / culte</option><option value=mois selected>Par mois</option><option value=trim>Par trimestre</option><option value=sem>Par semestre</option><option value=an>Par année</option></select><label>Du</label><input type=date id=tdFrom value="${today()}" onchange=stS()><label>Au</label><input type=date id=td2 value="${today()}" onchange=stS()></div><div id=to></div></div>`+list('statsSec');

  /* Mise à niveau des données existantes. */
  db.membres.forEach(m=>{if(!m.active&&m.statut&&!['Transfert demandé','Transféré','Radié'].includes(m.statut))m.active=true;if(['Transfert demandé','Transféré','Radié'].includes(m.statut))m.active=false;});
  try{db.membres.forEach(m=>{if(m.statut!=='Transféré')return;db.users.forEach(u=>{if(u.role!=='admin'&&!u.blocked&&(u.memberId===m.id||(sameE(u.nom,m.nom)&&sameE(u.eglise,m.egl)))){if(!u.trfHold){u.trfHold=true;u.trfHoldPrev=false}u.blocked=true;u.memberDisabled=true;u.memberStatus='Transféré';u.blockReason='Membre transféré'}})})}catch(e){}
  db.users.forEach(u=>{if(u.role==='admin')u.blockedByCascade=false;});db.users.forEach(u=>{if(u.role==='admin'){u.perms=ALL.slice();initActions(u);}});
  /* Fonctions utilisées par les correctifs V1.3 suivants : exposition explicite pour éviter un ReferenceError au démarrage. */
  window.sameE=sameE;
  window.activeMembers=activeMembers;
  window.isRestrictedMember=isRestrictedMember;
  window.memberGuard=memberGuard;
  window.cascadeChurchBlock=cascadeChurchBlock;
  window.cascadeChurchUnblock=cascadeChurchUnblock;
  window.markMemberTransfer=markMemberTransfer;
  save();
})();

/* V1.3 */
(function(){
  try{
    const mf=S.membres.f;
    const ci=mf.findIndex(x=>x[0]==='categorie');
    if(ci>=0) mf[ci]=['categorie','Catégorie',['Hommes','Femmes','Enfants']];
    else mf.splice(3,0,['categorie','Catégorie',['Hommes','Femmes','Enfants']]);
    /* Ne pas supprimer Âge : il est calculé automatiquement et affiché dans Membres. */
    if(!mf.some(x=>x[0]==='bapt'))mf.splice(2,0,['bapt','Date baptême','date']);
    db.membres.forEach(m=>{
      if(m.categorie==='Adulte') m.categorie=m.sexe==='F'?'Femmes':'Hommes';
      if(['Enfant','enfant','Enfant(e)'].includes(m.categorie)) m.categorie='Enfants';
      if(!m.categorie) m.categorie=m.sexe==='F'?'Femmes':m.sexe==='M'?'Hommes':'';
      if(m.categorie==='Hommes')m.sexe='M';
      if(m.categorie==='Femmes')m.sexe='F';
    });
  }catch(e){console.warn(e)}
  const _sv13=sv;
  sv=function(m,id){
    if(m==='membres'){
      const c=$('f_categorie')?.value||'';
      if(!['Hommes','Femmes','Enfants'].includes(c))return alert('Sélectionnez une catégorie : Hommes, Femmes ou Enfants.');
    }
    const r=_sv13(m,id);
    if(m==='membres'){
      const mm=id?db.membres.find(x=>x.id===id):db.membres.slice(-1)[0],c=$('f_categorie')?.value||mm?.categorie||'';
      if(mm){mm.categorie=c;mm.sexe=c==='Hommes'?'M':c==='Femmes'?'F':'';mm.active=!['Transfert demandé','Transféré','Radié'].includes(mm.statut);save()}
    }
    return r;
  };
  try{
    for(let i=MODS.length-1;i>=0;i--)if(MODS[i][0]==='correspondance')MODS.splice(i,1);
    for(let i=ALL.length-1;i>=0;i--)if(ALL[i]==='correspondance')ALL.splice(i,1);
    Object.keys(DEF).forEach(k=>{if(Array.isArray(DEF[k]))DEF[k]=DEF[k].filter(x=>x!=='correspondance')});
    GR.forEach(g=>g[1]=g[1].filter(x=>x!=='correspondance'));delete IC.correspondance;
  }catch(e){console.warn(e)}
  const _sec13=V.secretariat;
  V.secretariat=function(){
    const base=_sec13(),my=curEgl(),recu=(db.corr||[]).filter(x=>ensNorm(x.a)===ensNorm(my)).slice().reverse(),env=(db.corr||[]).filter(x=>ensNorm(x.de)===ensNorm(my)).slice().reverse();
    const box=`<div class=card><div class=row><h3>📮 Correspondance inter église</h3>${isS()||(me.role==='admin'||GL(['secretariat'],'add'))?'<button class=pri onclick=frmCorr()>+ Nouveau document inter église</button>':''}</div><p class=mut>Les documents inter église sont désormais gérés directement dans le Secrétariat.</p><h4>📥 Reçus</h4>${recu.length?recu.map(corrCard).join(''):'<p class=mut>Aucun courrier reçu.</p>'}<h4>📤 Envoyés</h4>${env.length?env.map(corrCard).join(''):'<p class=mut>Aucun courrier envoyé.</p>'}</div>`;return base+box;
  };
  const _fc13=frmCorr;
  frmCorr=function(){_fc13();const h=$('main')?.querySelector('h3');if(h)h.textContent='📮 Nouveau document — Correspondance inter église';const b=[...($('main')?.querySelectorAll('button')||[])].find(x=>/Annuler/.test(x.textContent));if(b)b.setAttribute('onclick',"go('secretariat')");const s=[...($('main')?.querySelectorAll('button')||[])].find(x=>/Enregistrer le courrier/.test(x.textContent));if(s)s.textContent='💾 Enregistrer dans le Secrétariat'};
  window.v13CaptureAudio=function(){let old=$('v13AudioCapture');if(old)old.remove();const i=document.createElement('input');i.type='file';i.accept='audio/*';i.setAttribute('capture','microphone');i.style.display='none';i.id='v13AudioCapture';i.onchange=function(){if(this.files?.[0])ensAttach(this)};document.body.appendChild(i);i.click()};
  const _ef13=ensForm;
  ensForm=function(eid){_ef13(eid);const rb=$('f_rb');if(rb&&!$('v13CaptureBtn')){const b=document.createElement('button');b.id='v13CaptureBtn';b.type='button';b.textContent='📱 Enregistrer avec le téléphone';b.onclick=v13CaptureAudio;rb.parentNode.insertBefore(b,rb.nextSibling);}};
  const _mr13=markMemberTransfer;
  markMemberTransfer=function(m,final){const r=_mr13(m,final);try{db.users.filter(u=>u.role!=='admin'&&(u.memberId===m.id||(sameE(u.nom,m.nom)&&sameE(u.eglise,m.egl)))).forEach(u=>{u.blocked=true;u.memberDisabled=true;u.memberStatus=m.statut;u.blockReason=final?'Membre transféré':'Transfert demandé'});save()}catch(e){}return r};
  const _su13=svU;
  svU=function(id){const before=id?db.users.find(u=>u.id===id):null,r=_su13(id),after=id?db.users.find(u=>u.id===id):null;if(after?.role==='secretaire'&&after.blocked&&!before?.blocked){cascadeChurchBlock(after.eglise,'Blocage du secrétaire');save()}return r};
  save();
})();
/* ===== V1.3.1 STABLE — finances, école du Sabbat, contrôle et sécurité ===== */
(function(){
  try{
    const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
    const church=x=>String(x||'').trim();
    const ownEgl=a=>{const ce=me?(curEgl()):(db.eg?.nom||'');return Array.isArray(a)?a.filter(x=>!x.egl||!ce||norm(x.egl)===norm(ce)):[]};

    /* ---------- Migration sûre : aucune suppression des données V1.3 ---------- */
    db.ecole=db.ecole||{};
    db.developpement=db.developpement||{};
    if(!Array.isArray(db.developpement.activites))db.developpement.activites=[];
    if(!Array.isArray(db.developpement.transferts))db.developpement.transferts=[];
    if(!Array.isArray(db.developpement.archives))db.developpement.archives=[];
    if(!Array.isArray(db.ecole.classes))db.ecole.classes=[];
    if(!Array.isArray(db.ecole.contributions))db.ecole.contributions=[];
    if(!Array.isArray(db.ecole.visiteurs))db.ecole.visiteurs=[];
    if(!Array.isArray(db.ecole.rapportsClasses))db.ecole.rapportsClasses=[];
    if(!Array.isArray(db.ecole.transferts))db.ecole.transferts=[];
    db.apropos=db.apropos||{texte:'Appropos pour vos suggestions, soutien matériels, financiers et dons nous joindre à.......',maj:today(),par:'Administrateur'};
    db.comptes=db.comptes||{};
    DEV.forEach(d=>{if(!db.comptes[d])db.comptes[d]={caisse:0,banque:0,camp:0,ecole:0};});

    /* ---------- Nouveaux rôles / menus ---------- */
    if(!RL.ancien1)RL.ancien1='1er Ancien';
    if(!RL.sec_ecole)RL.sec_ecole='Secrétaire de classe';
    DEF.ancien1=DEF.ancien1||['accueil','camp','sorties','finance','rapport','contact'];
    DEF.sec_ecole=DEF.sec_ecole||['accueil','ecole','contact'];
    if(!DEF.departement.includes('ecole'))DEF.departement.push('ecole');
    if(!DEF.tresorier.includes('ecole'))DEF.tresorier.push('ecole');
    if(!MODS.some(x=>x[0]==='ecole'))MODS.push(['ecole','École du Sabbat']);
    if(!MODS.some(x=>x[0]==='apropos'))MODS.push(['apropos','À propos']);
    if(!IC.ecole)IC.ecole='📖';
    if(!IC.apropos)IC.apropos='ℹ️';
    if(!AB.ancien1)AB.ancien1='1er Anc.';
    if(!AB.sec_ecole)AB.sec_ecole='Sec. École';
    if(!GR.some(g=>g[1].includes('ecole')))GR.splice(2,0,['École du Sabbat',['ecole']]);
    if(!GR.some(g=>g[1].includes('apropos')))GR.push(['Informations',['apropos']]);
    db.users.forEach(u=>{
      if(!Array.isArray(u.perms))u.perms=['accueil']; /* aucun droit hérité du rôle */
      if(u.role==='admin'){u.perms=ALL.slice()}
    });

    /* ---------- Comptabilité par compte : caisse / banque / camp / école ---------- */
    function opening(dev,account){
      if(account==='camp')return +(db.rc?.[dev]||0);
      if(account==='caisse')return +(db.ro?.[dev]||0);
      return 0;
    }
    function accountBal(dev,account){
      let n=opening(dev,account);
      ownEgl(db.entrees).filter(x=>x.dev===dev&&((x.src||'Caisse').toLowerCase()===account)).forEach(x=>n+=+x.montant||0);
      ownEgl(db.camp).filter(x=>x.dev===dev&&account==='camp').forEach(x=>n+=+x.montant||0);
      (db.developpement?.activites||[]).filter(x=>(!x.egl||!curEgl()||norm(x.egl)===norm(curEgl()))&&x.dev===dev).forEach(x=>{if(account==='developpement')n+=+x.montant||0});
      (db.developpement?.transferts||[]).filter(x=>(!x.egl||!curEgl()||norm(x.egl)===norm(curEgl()))&&x.dev===dev&&x.src&&x.dst).forEach(x=>{if(x.src===account)n-=+x.montant||0;if(x.dst===account)n+=+x.montant||0});
      (db.ecole.contributions||[]).filter(x=>(!x.egl||!curEgl()||norm(x.egl)===norm(curEgl()))&&x.dev===dev).forEach(x=>{if(account==='ecole')n+=+x.montant||0});
      ownEgl(db.sorties).filter(x=>x.st==='Archivée'&&x.dev===dev&&((x.src||'Caisse').toLowerCase()===account)).forEach(x=>n-=+x.montant||0);
      /* Les transferts Développement sont comptabilisés côté Caisse uniquement après réception par le trésorier. Le miroir db.transferts ne doit pas doubler la sortie Développement. */
      (db.transferts||[]).filter(x=>(!x.egl||!curEgl()||norm(x.egl)===norm(curEgl()))&&x.dev===dev&&x.src&&x.dst).forEach(x=>{
        if(x.type==='developpement'){
          if(x.st==='Reçu' && x.dst===account)n+=+x.montant||0;
          return;
        }
        if(x.src===account)n-=+x.montant||0;
        if(x.dst===account)n+=+x.montant||0;
      });
      (db.ecole.transferts||[]).filter(x=>(!x.egl||!curEgl()||norm(x.egl)===norm(curEgl()))&&x.dev===dev&&x.src&&x.dst).forEach(x=>{if(x.src===account)n-=+x.montant||0;if(x.dst===account)n+=+x.montant||0});
      return n;
    }
    window.accountBal=accountBal;
    function treasuryTotal131(dev){return accountBal(dev,'caisse')+accountBal(dev,'banque')}
    window.treasuryTotal131=treasuryTotal131;

    /* Les anciens transferts V1.3 sont conservés. Les nouveaux ont src/dst et un double effet. */
    function transferLabel(a){return ({caisse:'Caisse',banque:'Banque',camp:'Camp meeting',ecole:'École du Sabbat',developpement:'Développement'})[a]||a}
    window.frmTr=function(){
      if(!isT()&&(me.role!=='admin'&&!GL(['finance'],'add'))&&me.role!=='departement'&&me.role!=='sec_ecole')return alert('Vous n’êtes pas autorisé à effectuer un mouvement interne.');
      const allowSchool=(me.role==='admin'||GL(['finance'],'add'))||me.role==='tresorier'||me.role==='departement'||me.role==='sec_ecole';
      $('main').innerHTML=`<div class=card><h3>🔁 Ravitaillement / transfert interne</h3><p class=mut>Chaque mouvement produit automatiquement deux effets comptables : le compte source diminue et le compte destination augmente.</p><label>Compte source</label><select id=f_trsrc>${['caisse','banque','camp',...(allowSchool?['ecole']:[])].map(a=>`<option value="${a}">${transferLabel(a)}</option>`).join('')}</select><label>Compte destination</label><select id=f_trdst>${['caisse','banque','camp',...(allowSchool?['ecole']:[])].map(a=>`<option value="${a}">${transferLabel(a)}</option>`).join('')}</select><label>Devise</label><select id=f_trdev>${DEV.map(d=>`<option>${d}</option>`).join('')}</select><label>Montant</label><input id=f_tramt type=number min=0 step=0.01><label>Motif</label><input id=f_trmot value="Ravitaillement / rééquilibrage"><label>Date</label><input id=f_trdate type=date value="${today()}"><div class=row><button class=pri onclick=svTr()>Enregistrer le mouvement</button><button onclick="go(cur)">Annuler</button></div><div id=f_trinfo class=mut style="margin-top:8px"></div></div>`;
      const info=()=>{const s=$('f_trsrc')?.value,d=$('f_trdst')?.value,v=$('f_trdev')?.value;if(s&&d&&v&&s!==d)$('f_trinfo').textContent='Solde source disponible : '+fmt(accountBal(v,s))+' '+v};
      $('f_trsrc').onchange=info;$('f_trdst').onchange=info;$('f_trdev').onchange=info;info();
    };
    window.svTr=function(){
      const src=$('f_trsrc')?.value,dst=$('f_trdst')?.value,dev=$('f_trdev')?.value,montant=+$('f_tramt')?.value,motif=$('f_trmot')?.value.trim(),date=$('f_trdate')?.value||today();
      if(!src||!dst||src===dst)return alert('Le compte source et le compte destination doivent être différents.');
      if(!(montant>0))return alert('Saisissez un montant supérieur à 0.');
      if(!motif)return alert('Indiquez le motif du mouvement.');
      const disponible=accountBal(dev,src);
      if(montant>disponible)return alert('Trésorier (ière) '+me.nom+', l’opération ne peut pas aboutir car votre solde est insuffisant. Merci de ravitailler la caisse.!!');
      const t={id:uid(),egl:curEgl(),src,dst,dev,montant,motif,date,par:me.nom,ts:Date.now(),type:'double'};
      db.transferts=db.transferts||[];db.transferts.push(t);log('Transfert interne '+transferLabel(src)+' → '+transferLabel(dst)+' : '+fmt(montant)+' '+dev+' — '+motif);if(!save())return;
      alert('✅ Mouvement enregistré : '+transferLabel(src)+' − '+fmt(montant)+' '+dev+' / '+transferLabel(dst)+' + '+fmt(montant)+' '+dev+'.');go(cur);
    };
    window.trBox=function(){const L=ownEgl(db.transferts||[]).filter(t=>t.src&&t.dst).slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,10);return `<div class=card><div class=row><h3>🔁 Mouvements internes</h3>${isT()||(me.role==='admin'||GL(['finance'],'add'))||me.role==='departement'||me.role==='sec_ecole'?'<button class=pri onclick=frmTr()>+ Nouveau mouvement</button>':''}</div>${L.length?`<div class=tw><table><tr><th>Date</th><th>Mouvement</th><th>Source</th><th>Destination</th><th>Montant</th><th>Motif</th><th>Par</th></tr>${L.map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(mvName(t))}</td><td>− ${esc(transferLabel(t.src))}</td><td>+ ${esc(transferLabel(t.dst))}</td><td>${fmt(t.montant)} ${esc(t.dev)}</td><td>${esc(t.motif)}</td><td>${esc(mvResp(t))}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun mouvement interne enregistré.</p>'}</div>`};

    /* ---------- Sorties : destinataire + signature manuscrite ---------- */
    const validators=()=>db.users.filter(u=>u.eglise===curEgl()&&['pasteur','ancien1'].includes(u.role)&&!u.blocked);
    window.frmS=function(pre={}){
      att=[];const Vv=validators();
      $('main').innerHTML=`<div class=card><h3>Nouvelle sortie</h3>${[['benef','Nom du bénéficiaire','membres'],['dept','Fédération bénéficiaire',(window.FEDBEN?window.FEDBEN():[''])],['motif','Motif'],['montant','Montant','number'],['dev','Devise',DEV],['cat','Rubrique',['Trésorerie','Camp meeting']],['src','Source',['Caisse','Banque']],['date','Date','date']].map(f=>fld(f,{...D,cat:'Trésorerie',...pre}[f[0]]||'')).join('')}<label>Responsable ayant l’autorisation</label><select id=f_destval><option value="pasteur">Pasteur</option><option value="ancien1">1er Ancien</option><option value="both">Pasteur + 1er Ancien</option></select><small class=mut>${Vv.length?'Validateurs disponibles : '+Vv.map(x=>esc(x.nom)).join(', '):'Aucun compte Pasteur/1er Ancien n’est encore enregistré dans cette église.'}</small><label>Pièce justificative</label>${attUI()}<div class=row><button class=pri onclick=svS()>Enregistrer la sortie</button><button onclick="go('sorties')">Annuler</button></div></div>`;
    };
    window.svS=function(){
      const g=k=>$('f_'+k)?.value.trim()||'',o={egl:curEgl(),benef:g('benef'),dept:g('dept'),motif:g('motif'),montant:g('montant'),dev:g('dev'),cat:g('cat'),src:g('src'),date:g('date'),dest:g('destval')||'pasteur'};
      if(!o.benef||!o.motif||!o.dev||!o.cat||!o.date)return alert('Bénéficiaire, motif, devise, rubrique et date sont obligatoires.');
      if(!(window.FEDDEST||[]).includes(o.benef)&&!db.membres.some(m=>m.nom===o.benef))return alert('Le bénéficiaire doit exister dans la base centrale des membres.');
      if(!chkMembre(o.benef))return;if(!(+o.montant>0))return alert('Saisissez un montant supérieur à 0.');if(!att.length)return alert('Joignez une pièce justificative (fichier ou photo).');
      const c=o.cat==='Camp meeting'?1:0,disp=bal(o.dev,c)-engaged(o.dev,c);if(+o.montant>disp)return alert('Trésorier (ière) '+me.nom+', l’opération ne peut pas aboutir car votre solde est insuffisant. Merci de ravitailler la caisse.!!');
      const o2={id:uid(),ref:nref('SRT',db.sorties),...o,montant:+o.montant,att:[...att],st:'Créée',tres:me.nom,h:[{s:'Créée',par:me.nom,d:new Date().toLocaleString('fr-FR')}]};
      db.sorties.push(o2);log('Création sortie : '+o2.benef+' '+o2.montant+' '+o2.dev+' — validation demandée à '+(o.dest==='both'?'Pasteur et 1er Ancien':o.dest==='ancien1'?'1er Ancien':'Pasteur'));save();go('sorties');
    };
    function drawSig(canvas){const ctx=canvas.getContext('2d');ctx.lineWidth=2;ctx.lineCap='round';let down=false,last=null;const pos=e=>{const r=canvas.getBoundingClientRect(),p=e.touches?e.touches[0]:e;return{x:(p.clientX-r.left)*canvas.width/r.width,y:(p.clientY-r.top)*canvas.height/r.height}};const start=e=>{e.preventDefault();down=true;last=pos(e)};const move=e=>{if(!down)return;e.preventDefault();const p=pos(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p};const end=()=>{down=false;last=null};canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointerleave',end);canvas.addEventListener('touchstart',start,{passive:false});canvas.addEventListener('touchmove',move,{passive:false});canvas.addEventListener('touchend',end)}
    window.sigModal=function(o,cb){
      const both=o.dest==='both',names={pasteur:'',ancien1:''};
      const d=document.createElement('div');d.id='sigModal131';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.62);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:14px';d.innerHTML=`<div class=card style="max-width:720px;width:100%;max-height:94vh;overflow:auto"><h3>✍️ Validation et signature manuscrite</h3><p class=mut>Tracez la signature au doigt ou à la souris. La signature est conservée avec la sortie.</p>${both||o.dest==='pasteur'?`<label>Nom du Pasteur</label><input id=sigNameP value="${esc(me.role==='pasteur'?me.nom:'')}"><canvas id=sigP width=650 height=180 style="width:100%;height:180px;border:1px solid #bbb;background:#fff;border-radius:8px;touch-action:none"></canvas><button onclick="document.getElementById('sigP').getContext('2d').clearRect(0,0,650,180)">Effacer</button>`:''}${both||o.dest==='ancien1'?`<label>Nom du 1er Ancien</label><input id=sigNameA value="${esc(me.role==='ancien1'?me.nom:'')}"><canvas id=sigA width=650 height=180 style="width:100%;height:180px;border:1px solid #bbb;background:#fff;border-radius:8px;touch-action:none"></canvas><button onclick="document.getElementById('sigA').getContext('2d').clearRect(0,0,650,180)">Effacer</button>`:''}<div class=row><button class=pri onclick="sigOk131()">Valider</button><button onclick="sigCancel131()">Annuler</button></div></div>`;document.body.appendChild(d);if($('sigP'))drawSig($('sigP'));if($('sigA'))drawSig($('sigA'));window.__sigCb131=cb;window.__sigObj131=o;
    };
    window.sigCancel131=function(){document.getElementById('sigModal131')?.remove();window.__sigCb131=null};
    window.sigOk131=function(){const o=window.__sigObj131,cb=window.__sigCb131;if(!o||!cb)return;const P=$('sigP'),A=$('sigA'),pname=$('sigNameP')?.value.trim()||'',aname=$('sigNameA')?.value.trim()||'';if((o.dest==='pasteur'||o.dest==='both')&&(!pname||!P))return alert('Nom et signature du Pasteur obligatoires.');if((o.dest==='ancien1'||o.dest==='both')&&(!aname||!A))return alert('Nom et signature du 1er Ancien obligatoires.');const r={};if(P)r.pasteur={nom:pname,data:P.toDataURL('image/png')};if(A)r.ancien1={nom:aname,data:A.toDataURL('image/png')};document.getElementById('sigModal131')?.remove();window.__sigCb131=null;cb(r)};

    const validatorFor=o=>o.dest==='ancien1'?'ancien1':o.dest==='both'?'both':'pasteur';
    window.so=function(id,a){
      const o=db.sorties.find(x=>x.id===id);if(!o)return;const now=new Date().toLocaleString('fr-FR');const done=()=>{o.h=o.h||[];o.h.push({s:o.st,par:me.nom,d:now});log('Sortie '+o.ref+' : '+o.st);save();go('sorties')};
      const canVal=(['admin','pasteur','ancien1'].includes(me.role)||GL(['sorties'],'edit'))||!!me.canValidate;
      if(a==='env'&&isT()){if(!o.att?.length)return alert('Joignez une pièce justificative avant l’envoi.');if(!chkMembre(o.benef))return;o.st='Envoyée au '+(o.dest==='both'?'Pasteur et 1er Ancien':o.dest==='ancien1'?'1er Ancien':'Pasteur');done();return}
      if(a==='val'&&canVal){const target=validatorFor(o);if(target==='both'&&!['pasteur','ancien1'].includes(me.role)&&(me.role!=='admin'&&!GL(['sorties'],'edit')))return alert('Un validateur habilité est requis.');if(target==='pasteur'&&!(['pasteur','admin'].includes(me.role)||GL(['sorties'],'edit'))&&!me.canValidate)return alert('Validation réservée au Pasteur.');if(target==='ancien1'&&!(['ancien1','admin'].includes(me.role)||GL(['sorties'],'edit'))&&!me.canValidate)return alert('Validation réservée au 1er Ancien.');sigModal(o,sigs=>{o.st='Validée';o.pas=sigs.pasteur?.nom||o.pas||'';o.ancien=sigs.ancien1?.nom||o.ancien||'';o.signatures=sigs;o.dv=today();done()});return}
      if(a==='ref'&&canVal){askInput('Motif du refus','Expliquez pourquoi cette sortie est refusée.','',n=>{o.st='Refusée';o.note=n;o.refPar=me.nom;o.dv=today();done()});return}
      if(a==='pay'&&isT()){const disp=bal(o.dev,o.cat==='Camp meeting'?1:0);if(+o.montant>disp)return alert('Trésorier (ière) '+me.nom+', l’opération ne peut pas aboutir car votre solde est insuffisant. Merci de ravitailler la caisse.!!');o.st='Archivée';o.payeur=me.nom;o.dp=today();done()}
    };
    window.sortieCard131=function(o){const B=(a,l,c='')=>`<button class="${c}" onclick="so('${o.id}','${a}')">${l}</button>`;let b='';if(isT()&&o.st==='Créée')b=B('env','Envoyer au validateur','pri');if(((['admin','pasteur','ancien1'].includes(me.role)||GL(['sorties'],'edit'))||me.canValidate)&&/^Envoyée au /.test(o.st))b=B('val','Valider et signer','ok')+B('ref','Refuser','ko');if(isT()&&o.st==='Validée')b=B('pay','Payer','pri');if((me.role==='admin'||GL(['sorties'],'delete')))b+=` <button onclick="del('sorties','${o.id}')">🗑</button>`;const sigs=o.signatures||{};return `<div class=card><div class=row><b>${esc(o.ref)} : ${esc(o.benef)}</b><span class=tag>${esc(o.st)}</span></div><p class=mut><small>${(o.h||[]).map(x=>esc(x.s)+' ('+esc(x.par)+', '+esc(x.d)+')').join(' → ')}</small></p><p>${fmt(o.montant)} ${esc(o.dev)}, ${esc(o.cat)}, ${esc(o.src)}<br>Fédération bénéficiaire : ${esc(o.dept)||'—'}<br><small>${esc(o.motif)}. Demande à : ${o.dest==='both'?'Pasteur + 1er Ancien':o.dest==='ancien1'?'1er Ancien':'Pasteur'}. Trésorier : ${esc(o.tres)}${o.pas?'. Pasteur : '+esc(o.pas):''}${o.ancien?'. 1er Ancien : '+esc(o.ancien):''}${o.payeur?'. Payé par : '+esc(o.payeur):''}</small></p>${sigs.pasteur?.data?'<small>✍️ Signature Pasteur enregistrée</small><br>':''}${sigs.ancien1?.data?'<small>✍️ Signature 1er Ancien enregistrée</small>':''}${pj(o.att)}<div class=row>${b}</div></div>`};
    window.V=V;
    const oldSorties=V.sorties;V.sorties=function(){const L=ownEgl(db.sorties).filter(o=>o.st!=='Archivée').slice().reverse();return `<div class=card><div class=row><h3>💸 Dépenses / Sorties</h3>${isT()?'<button class=pri onclick=frmS()>+ Nouvelle sortie</button>':''}</div><p class=mut>Chemin : Créée → envoyée au validateur → validée et signée → payée → archivée.</p></div>`+(L.length?L.map(sortieCard131).join(''):'<div class=card><p class=mut>Aucune sortie à afficher.</p></div>')};

    /* ---------- École du Sabbat ---------- */
    function schoolOwn(a){return ownEgl(a)}
    function schoolBal(dev){const sv=window.__srvSolde&&window.__srvSolde(dev,'ecole');if(sv!=null)return sv;let n=0;schoolOwn(db.ecole.contributions).filter(x=>x.dev===dev).forEach(x=>n+=+x.montant||0);schoolOwn(db.ecole.transferts).filter(x=>x.dev===dev).forEach(x=>{if(x.dst==='ecole')n+=+x.montant||0;if(x.src==='ecole')n-=+x.montant||0});return n}
    window.ecoleClassForm=function(){if(!(['admin','departement','sec_ecole'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add')))return alert('La création de classe est réservée à l’Admin et au départementaire de l’École du Sabbat.');const mem=schoolOwn(db.membres).filter(m=>!['Transféré','Radié'].includes(m.statut));$('main').innerHTML=`<div class=card><h3>➕ Nouvelle classe de l’École du Sabbat</h3><label>Nom de la classe</label><input id=ecl_nom><label>Secrétaire de classe</label><select id=ecl_sec><option value="">— Sélectionner un membre —</option>${mem.map(m=>`<option value="${esc(m.id)}">${esc(m.nom)}</option>`).join('')}</select><label>Membres de la classe</label><div class=perm style="max-height:280px;overflow:auto">${mem.map(m=>`<label class=ck><input type=checkbox class=ecl_mem value="${esc(m.id)}"> ${esc(m.nom)}</label>`).join('')}</div><label>Montant USD / membre</label><input id=ecl_usd type=number min=0 step=0.01><label>Montant CDF / membre</label><input id=ecl_cdf type=number min=0 step=0.01><label>Date</label><input id=ecl_date type=date value="${today()}"><label>Observation</label><textarea id=ecl_obs rows=3></textarea><div class=row><button class=pri onclick=ecoleClassSave()>Enregistrer</button><button onclick="go('ecole')">Annuler</button></div></div>`}
    window.ecoleAddMemberForm=function(){const C=db.ecole.classes.filter(c=>!c.egl||norm(c.egl)===norm(curEgl()));if(!C.length)return alert('Créez d’abord une classe.');$('main').innerHTML=`<div class=card><h3>➕ Ajouter un membre à une classe</h3><label>Choisir la classe</label><select id=eam_cl onchange=ecoleAddMemberRefresh()>${C.map(c=>`<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}</select><div id=eam_box></div><div class=row><button class=pri onclick=ecoleAddMemberSave()>Enregistrer</button><button onclick=go('ecole')>Annuler</button></div></div>`;ecoleAddMemberRefresh()};
window.ecoleAddMemberRefresh=function(){const c=db.ecole.classes.find(x=>x.id===$('eam_cl')?.value);if(!c)return;const ids=new Set(c.memberIds||[]),mem=schoolOwn(db.membres).filter(m=>!ids.has(m.id)&&!['Transféré','Radié'].includes(m.statut));$('eam_box').innerHTML='<label>Membre à ajouter</label><select id=eam_mem><option value="">— Sélectionner un membre —</option>'+mem.map(m=>`<option value="${esc(m.id)}">${esc(m.nom)}</option>`).join('')+'</select>'+(!mem.length?'<p class=mut>Aucun nouveau membre disponible pour cette classe.</p>':'')};
window.ecoleAddMemberSave=function(){const c=db.ecole.classes.find(x=>x.id===$('eam_cl').value),mid=$('eam_mem')?.value;if(!c||!mid)return alert('Choisissez une classe et un membre.');c.memberIds=c.memberIds||[];if(c.memberIds.includes(mid))return alert('Ce membre est déjà dans cette classe.');const m=db.membres.find(x=>x.id===mid);if(!m)return alert('Membre introuvable.');c.memberIds.push(mid);log('Ajout membre à la classe École du Sabbat : '+m.nom);save();alert('Membre ajouté à la classe.');go('ecole')};
window.ecoleClassSave=function(){const nom=$('ecl_nom').value.trim(),sec=$('ecl_sec').value,ids=[...document.querySelectorAll('.ecl_mem:checked')].map(x=>x.value);if(!nom||!sec)return alert('Nom et secrétaire de classe obligatoires.');if(!ids.length)return alert('Sélectionnez au moins un membre de la classe.');if(!ids.includes(sec))return alert('Le secrétaire de classe doit appartenir à la classe.');const clash=db.ecole.classes.find(c=>norm(c.nom)===norm(nom)&&norm(c.egl||'')===norm(curEgl()));if(clash)return alert('Cette classe existe déjà dans cette église.');db.ecole.classes.push({id:uid(),egl:curEgl(),nom,secId:sec,memberIds:ids,usd:+$('ecl_usd').value||0,cdf:+$('ecl_cdf').value||0,date:$('ecl_date').value||today(),obs:$('ecl_obs').value.trim(),par:me.nom,ts:Date.now()});log('Création classe École du Sabbat : '+nom);save();go('ecole')}
    window.ecoleContributionForm=function(classId){const c=db.ecole.classes.find(x=>x.id===classId),ids=c?.memberIds||[],mem=ids.map(id=>db.membres.find(m=>m.id===id)).filter(Boolean);if(!c)return;if(!(['admin','departement','sec_ecole'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add'))&&me.role!=='tresorier')return alert('Accès non autorisé.');$('main').innerHTML=`<div class=card><h3>📖 Contribution / présence — ${esc(c.nom)}</h3><label>Membre</label><select id=ec_mem>${mem.map(m=>`<option value="${esc(m.id)}">${esc(m.nom)}</option>`).join('')}</select><label>Devise</label><select id=ec_dev>${DEV.map(d=>`<option>${d}</option>`).join('')}</select><label>Montant</label><input id=ec_mont type=number min=0 step=0.01><label>Date</label><input id=ec_date type=date value="${today()}"><label>Leçon / thème</label><input id=ec_les><label>Présent</label><select id=ec_pres><option value="1">Oui</option><option value="0">Non</option></select><div class=row><button class=pri onclick=ecoleContributionSave('${c.id}')>Enregistrer</button><button onclick="go('ecole')">Annuler</button></div></div>`}
    window.ecoleContributionSave=function(classId){const c=db.ecole.classes.find(x=>x.id===classId),memberId=$('ec_mem').value,dev=$('ec_dev').value,montant=+$('ec_mont').value||0,date=$('ec_date').value||today(),lesson=$('ec_les').value.trim(),present=$('ec_pres').value==='1';if(!c||!c.memberIds.includes(memberId))return alert('Ce membre n’est pas inscrit dans cette classe.');if(montant<0)return alert('Montant invalide.');const m=db.membres.find(x=>x.id===memberId);if(!m)return alert('Le membre doit exister dans la base centrale.');db.ecole.contributions.push({id:uid(),egl:curEgl(),classId,memberId,member:m.nom,dev,montant,date,lesson,present,par:me.nom,ts:Date.now()});log('École du Sabbat : contribution/présence de '+m.nom);save();go('ecole')}
    window.ecoleVisitorForm=function(){const C=schoolOwn(db.ecole.classes);$('main').innerHTML=`<div class=card><h3>👤 Enregistrer un visiteur — École du Sabbat</h3><label>Nom complet du visiteur</label><input id=ev_nom placeholder="Nom et prénom"><label>Classe</label><select id=ev_cl><option value="">— Aucune classe / général —</option>${C.map(c=>`<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}</select><label>Date de visite</label><input id=ev_date type=date value="${today()}"><label>Leçon / thème</label><input id=ev_les placeholder="Leçon du jour"><label>Participation à la leçon</label><select id=ev_part><option value="1">Oui</option><option value="0">Non</option></select><label>Observation</label><textarea id=ev_obs rows=3 placeholder="Observation facultative"></textarea><div class=row><button class=pri onclick=ecoleVisitorSave()>Enregistrer</button><button onclick="go('ecole')">Annuler</button></div></div>`};
    window.ecoleVisitorSave=function(){const nom=$('ev_nom').value.trim(),classId=$('ev_cl').value,date=$('ev_date').value||today(),lesson=$('ev_les').value.trim(),participant=$('ev_part').value==='1',obs=$('ev_obs').value.trim();if(!nom)return alert('Le nom du visiteur est obligatoire.');db.ecole.visiteurs.push({id:uid(),egl:curEgl(),nom,classId,date,lesson,participant,obs,par:me.nom,ts:Date.now()});log('École du Sabbat : visiteur enregistré — '+nom);save();alert('✅ Visiteur enregistré.');go('ecole')};
    function schoolVisitorReport(period,ref){const all=schoolOwn(db.ecole.visiteurs).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));const d=new Date((ref||today())+'T12:00:00');let from=new Date(d),to=new Date(d);if(period==='mois'){from=new Date(d.getFullYear(),d.getMonth(),1);to=new Date(d.getFullYear(),d.getMonth()+1,0)}else if(period==='trim'){const q=Math.floor(d.getMonth()/3);from=new Date(d.getFullYear(),q*3,1);to=new Date(d.getFullYear(),q*3+3,0)}else if(period==='sem'){const m=d.getMonth()<6?0:6;from=new Date(d.getFullYear(),m,1);to=new Date(d.getFullYear(),m+6,0)}else if(period==='an'){from=new Date(d.getFullYear(),0,1);to=new Date(d.getFullYear(),12,0)}else{from=new Date(d.getFullYear(),d.getMonth(),d.getDate());to=new Date(d.getFullYear(),d.getMonth(),d.getDate())}const iso=x=>new Date((x).getTime()-(x).getTimezoneOffset()*6e4).toISOString().slice(0,10),rows=all.filter(x=>x.date>=iso(from)&&x.date<=iso(to)),unique=new Set(rows.map(x=>norm(x.nom))).size,particip=rows.filter(x=>x.participant).length;return {rows,unique,particip,from:iso(from),to:iso(to)}}
    window.schoolVisitorReportRender=function(){const r=schoolVisitorReport($('svr_per')?.value||'mois',$('svr_ref')?.value||today()),nameMap={};r.rows.forEach(x=>{const k=norm(x.nom);nameMap[k]=nameMap[k]||{nom:x.nom,n:0};nameMap[k].n++});const names=Object.values(nameMap).sort((a,b)=>a.nom.localeCompare(b.nom));$('svr_out').innerHTML=`<div class=grid><div class=card><small>Visites enregistrées</small><div class=big>${r.rows.length}</div></div><div class=card><small>Visiteurs distincts</small><div class=big>${r.unique}</div></div><div class=card><small>Participations à la leçon</small><div class=big>${r.particip}</div></div></div>${r.rows.length?`<div class=tw><table><tr><th>Date</th><th>Nom du visiteur</th><th>Classe</th><th>Leçon</th><th>Participation</th><th>Observation</th></tr>${r.rows.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.nom)}</td><td>${esc(db.ecole.classes.find(c=>c.id===x.classId)?.nom||'Général')}</td><td>${esc(x.lesson||'—')}</td><td>${x.participant?'Oui':'Non'}</td><td>${esc(x.obs||'')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun visiteur enregistré pour cette période.</p>'}<div class=card><h4>Visiteurs par nom</h4>${names.length?names.map(x=>`<p>• ${esc(x.nom)} — ${x.n} visite${x.n>1?'s':''}</p>`).join(''):'<p class=mut>Aucun visiteur.</p>'}</div>`};
    window.schoolVisitorPrint=function(){const r=schoolVisitorReport($('svr_per').value,$('svr_ref').value),label={mois:'Mois',trim:'Trimestre',sem:'Semestre',an:'Année'}[$('svr_per').value]||'Mois';printDoc(`<div class=lettr><b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>Église locale de ${esc(curEgl())}</b></div><h3>Rapport des visiteurs — École du Sabbat</h3><p>Période : ${label} — du <b>${r.from}</b> au <b>${r.to}</b></p><p><b>Visites enregistrées :</b> ${r.rows.length} &nbsp; <b>Visiteurs distincts :</b> ${r.unique} &nbsp; <b>Participations à la leçon :</b> ${r.particip}</p><table><tr><th>Date</th><th>Visiteur</th><th>Classe</th><th>Leçon</th><th>Participation</th></tr>${r.rows.length?r.rows.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.nom)}</td><td>${esc(db.ecole.classes.find(c=>c.id===x.classId)?.nom||'Général')}</td><td>${esc(x.lesson||'—')}</td><td>${x.participant?'Oui':'Non'}</td></tr>`).join(''):'<tr><td colspan=5>Aucun visiteur enregistré pour cette période.</td></tr>'}</table><div style="margin-top:45px;display:flex;justify-content:space-between;text-align:center"><div style="width:45%"><b>Secrétaire de classe</b><br><br>________________________</div><div style="width:45%"><b>Responsable École du Sabbat</b><br><br>________________________</div></div>`) }
    /* ---------- Suivi quotidien de l'École du Sabbat par classe ---------- */
    window.ecoleClasseJourForm=function(editId){
      const C=schoolOwn(db.ecole.classes),r=editId?db.ecole.rapportsClasses.find(x=>x.id===editId):null;
      if(!(['admin','departement','sec_ecole','tresorier'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add')))return alert('Accès non autorisé.');
      if(!C.length)return alert('Créez d’abord une classe de l’École du Sabbat.');
      $('main').innerHTML=`<div class=card><h3>📋 ${r?'Modifier':'Enregistrer'} le suivi quotidien — École du Sabbat</h3>
      <label>Classe</label><select id=ej_cl>${C.map(c=>`<option value="${esc(c.id)}"${r&&r.classId===c.id?' selected':''}>${esc(c.nom)}</option>`).join('')}</select>
      <label>Date</label><input id=ej_date type=date value="${r?.date||today()}">
      <label>Étude quotidienne</label><textarea id=ej_etude rows=3 placeholder="Leçon / étude réalisée aujourd’hui">${esc(r?.etude||'')}</textarea>
      <div class=grid><div><label>Vêtements distribués</label><input id=ej_vet type=number min=0 step=1 value="${r?.vetements||0}"></div>
      <div><label>Livres distribués</label><input id=ej_liv type=number min=0 step=1 value="${r?.livres||0}"></div>
      <div><label>Personnes aidées</label><input id=ej_aid type=number min=0 step=1 value="${r?.aides||0}"></div>
      <div><label>Heures des bienfaisances</label><input id=ej_hb type=number min=0 step=0.25 value="${r?.heures||0}"></div>
      <div><label>Total ayant participé à la leçon d’aujourd’hui</label><input id=ej_part type=number min=0 step=1 value="${r?.participants||0}"></div>
      <div><label>Devise de l’offrande</label><select id=ej_dev>${DEV.map(d=>`<option${r?.dev===d?' selected':''}>${d}</option>`).join('')}</select></div>
      <div><label>Offrandes récoltées</label><input id=ej_off type=number min=0 step=0.01 value="${r?.offrande||0}"></div></div>
      <label>Prière finale</label><textarea id=ej_priere rows=4 placeholder="Résumé ou contenu de la prière finale">${esc(r?.priere||'')}</textarea>
      <div class=row><button class=pri onclick="ecoleClasseJourSave('${editId||''}')">Enregistrer</button><button onclick="go('ecole')">Annuler</button></div></div>`;
    };
    window.ecoleClasseJourSave=function(editId){
      const classId=$('ej_cl')?.value,date=$('ej_date')?.value||today(),etude=$('ej_etude')?.value.trim()||'',vetements=Math.max(0,+$('ej_vet')?.value||0),livres=Math.max(0,+$('ej_liv')?.value||0),aides=Math.max(0,+$('ej_aid')?.value||0),heures=Math.max(0,+$('ej_hb')?.value||0),participants=Math.max(0,+$('ej_part')?.value||0),dev=$('ej_dev')?.value||DEV[0],offrande=Math.max(0,+$('ej_off')?.value||0),priere=$('ej_priere')?.value.trim()||'';
      const c=db.ecole.classes.find(x=>x.id===classId); if(!c)return alert('Classe introuvable.');
      if(participants<0)return alert('Le total des participants est invalide.');
      let r=editId?db.ecole.rapportsClasses.find(x=>x.id===editId):null;
      if(r){Object.assign(r,{egl:curEgl(),classId,date,etude,vetements,livres,aides,heures,participants,dev,offrande,priere,modifiePar:me.nom,modifieLe:Date.now()});log('Modification du suivi quotidien École du Sabbat — '+c.nom+' — '+date)}
      else{r={id:uid(),egl:curEgl(),classId,date,etude,vetements,livres,aides,heures,participants,dev,offrande,priere,par:me.nom,ts:Date.now()};db.ecole.rapportsClasses.push(r);log('Enregistrement du suivi quotidien École du Sabbat — '+c.nom+' — '+date)}
      save();alert('✅ Suivi de la classe enregistré.');go('ecole');
    };
    window.ecoleClasseJourDelete=function(id){
      if((me.role!=='admin'&&!GL(['ecole'],'delete')))return alert('Seul l’administrateur peut supprimer ce suivi.');
      const r=db.ecole.rapportsClasses.find(x=>x.id===id);if(!r)return;
      if(!confirm('Supprimer cet enregistrement du suivi de classe ?'))return;
      db.ecole.rapportsClasses=db.ecole.rapportsClasses.filter(x=>x.id!==id);log('Suppression du suivi quotidien École du Sabbat');save();go('ecole');
    };
    window.ecoleClasseJourPrint=function(){
      const per=$('ejr_per')?.value||'mois',ref=$('ejr_ref')?.value||today(),all=schoolOwn(db.ecole.rapportsClasses);const d=new Date(ref+'T12:00:00');let from,to;
      if(per==='jour'){from=new Date(d.getFullYear(),d.getMonth(),d.getDate());to=new Date(d.getFullYear(),d.getMonth(),d.getDate())}
      else if(per==='trim'){const q=Math.floor(d.getMonth()/3);from=new Date(d.getFullYear(),q*3,1);to=new Date(d.getFullYear(),q*3+3,0)}
      else if(per==='sem'){const m=d.getMonth()<6?0:6;from=new Date(d.getFullYear(),m,1);to=new Date(d.getFullYear(),m+6,0)}
      else if(per==='an'){from=new Date(d.getFullYear(),0,1);to=new Date(d.getFullYear(),12,0)}
      else{from=new Date(d.getFullYear(),d.getMonth(),1);to=new Date(d.getFullYear(),d.getMonth()+1,0)}
      const iso=x=>new Date((x).getTime()-(x).getTimezoneOffset()*6e4).toISOString().slice(0,10),rows=all.filter(x=>x.date>=iso(from)&&x.date<=iso(to)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
      const label={jour:'Jour',mois:'Mois',trim:'Trimestre',sem:'Semestre',an:'Annuel'}[per]||'Mois';
      printDoc(`<div class="lettr"><b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>Église locale de ${esc(curEgl())}</b></div><h3>Rapport du suivi quotidien — École du Sabbat</h3><p>Période : ${label} — du <b>${iso(from)}</b> au <b>${iso(to)}</b></p><table><tr><th>Date</th><th>Classe</th><th>Étude quotidienne</th><th>Vêtements</th><th>Livres</th><th>Personnes aidées</th><th>Heures bienfaisances</th><th>Participants</th><th>Offrandes</th><th>Prière finale</th></tr>${rows.length?rows.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(db.ecole.classes.find(c=>c.id===x.classId)?.nom||'—')}</td><td>${esc(x.etude||'—')}</td><td>${x.vetements||0}</td><td>${x.livres||0}</td><td>${x.aides||0}</td><td>${x.heures||0}</td><td>${x.participants||0}</td><td>${fmt(x.offrande||0)} ${esc(x.dev||'')}</td><td>${esc(x.priere||'—')}</td></tr>`).join(''):'<tr><td colspan=10>Aucun enregistrement pour cette période.</td></tr>'}</table><div style="margin-top:45px;display:flex;justify-content:space-between;text-align:center"><div style="width:45%"><b>Secrétaire de classe</b><br><br>________________________</div><div style="width:45%"><b>Responsable École du Sabbat</b><br><br>________________________</div></div>`);
    };
    function schoolClasseJourCard(){
      const rows=schoolOwn(db.ecole.rapportsClasses).slice().sort((a,b)=>((b.date||'').localeCompare(a.date||''))||(b.ts||0)-(a.ts||0)).slice(0,50),C=schoolOwn(db.ecole.classes);return `<div class=card><div class=row><h3>📋 Suivi quotidien par classe</h3><div><button class=pri onclick=ecoleClasseJourForm()>+ Enregistrer</button> <button onclick=ecoleClasseJourPrint()>🖨 Aperçu / impression</button></div></div><div class=row><label>Période <select id=ejr_per><option value=jour>Jour</option><option value=mois selected>Mois</option><option value=trim>Trimestre (3 mois)</option><option value=sem>Semestre (6 mois)</option><option value=an>Annuel</option></select></label><label>Référence <input id=ejr_ref type=date value="${today()}"></label></div>${rows.length?`<div class=tw><table><tr><th>Date</th><th>Classe</th><th>Étude quotidienne</th><th>Vêtements</th><th>Livres</th><th>Personnes aidées</th><th>Heures</th><th>Participants</th><th>Offrandes</th><th>Prière finale</th><th>Actions</th></tr>${rows.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(C.find(c=>c.id===x.classId)?.nom||'—')}</td><td>${esc(x.etude||'—')}</td><td>${x.vetements||0}</td><td>${x.livres||0}</td><td>${x.aides||0}</td><td>${x.heures||0}</td><td>${x.participants||0}</td><td>${fmt(x.offrande||0)} ${esc(x.dev||'')}</td><td>${esc(x.priere||'—')}</td><td><button onclick="ecoleClasseJourForm('${x.id}')">✎</button> ${(me.role==='admin'||GL(['ecole'],'delete'))?`<button onclick="ecoleClasseJourDelete('${x.id}')">🗑</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun suivi quotidien enregistré par classe.</p>'}</div>`;
    }

    window.ecoleTransferForm=function(type,classId){if(type==='class'&&!(['admin','departement','sec_ecole'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add')))return alert('Le transfert classe → caisse École du Sabbat est réservé au secrétaire de classe, au départementaire ou à l’administrateur.');if(type==='school'&&!(['admin','tresorier','departement'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add')))return alert('Le transfert École du Sabbat → trésorerie est réservé au trésorier, au départementaire ou à l’administrateur.');const c=classId?db.ecole.classes.find(x=>x.id===classId):null;$('main').innerHTML=`<div class=card><h3>🔁 ${type==='class'?'Classe → caisse École du Sabbat':'Caisse École du Sabbat → trésorerie'}</h3>${type==='class'?`<label>Classe</label><select id=et_cl>${db.ecole.classes.map(x=>`<option value="${x.id}"${x.id===classId?' selected':''}>${esc(x.nom)}</option>`).join('')}</select>`:''}<label>Devise</label><select id=et_dev>${DEV.map(d=>`<option>${d}</option>`).join('')}</select><label>Montant</label><input id=et_mont type=number min=0 step=0.01><label>Date / heure</label><input id=et_date type=datetime-local value="${new Date().toISOString().slice(0,16)}"><label>Motif</label><input id=et_motif value="${type==='class'?'Versement des fonds de classe':'Versement de la caisse École du Sabbat à la trésorerie'}"><div class=row><button class=pri onclick=ecoleTransferSave('${type}')>Enregistrer</button><button onclick="go('ecole')">Annuler</button></div></div>`}
    window.ecoleTransferSave=function(type){const dev=$('et_dev').value,montant=+$('et_mont').value||0,date=$('et_date').value||new Date().toISOString(),motif=$('et_motif').value.trim();if(!(montant>0))return alert('Saisissez un montant supérieur à 0.');if(!motif)return alert('Indiquez le motif.');let src='classe',dst='ecole',classId=null;if(type==='class'){classId=$('et_cl').value;const c=db.ecole.classes.find(x=>x.id===classId);if(!c)return alert('Classe introuvable.');const total=schoolOwn(db.ecole.contributions).filter(x=>x.classId===classId&&x.dev===dev).reduce((n,x)=>n+(+x.montant||0),0)-schoolOwn(db.ecole.transferts).filter(x=>x.classId===classId&&x.dev===dev&&x.src==='classe').reduce((n,x)=>n+(+x.montant||0),0);if(montant>total)return alert('Solde de la classe insuffisant.');}else{src='ecole';dst='caisse';if(montant>schoolBal(dev))return alert('Trésorerie École du Sabbat insuffisante.');}
      const t={id:uid(),egl:curEgl(),src,dst,dev,montant,date,motif,par:me.nom,classId,ts:Date.now()};db.ecole.transferts.push(t);db.transferts=db.transferts||[];db.transferts.push({...t,type:'ecole',dst:dst==='caisse'?'caisse':dst});log('École du Sabbat : '+transferLabel(src)+' → '+transferLabel(dst)+' '+fmt(montant)+' '+dev);save();alert('✅ Transfert enregistré. Le compte source diminue et le compte destination augmente.');go('ecole')}
    function schoolStats(){const C=schoolOwn(db.ecole.contributions),out=schoolOwn(db.ecole.transferts),r=[];DEV.forEach(d=>{const e=C.filter(x=>x.dev===d).reduce((n,x)=>n+(+x.montant||0),0),s=out.filter(x=>x.dev===d&&x.src==='ecole').reduce((n,x)=>n+(+x.montant||0),0);r.push(`<div class=card><b>${d}</b><p>Contributions : <strong>${fmt(e)}</strong></p><p>Transféré à la trésorerie : <strong>${fmt(s)}</strong></p><p>Solde École : <strong>${fmt(schoolBal(d))}</strong></p></div>`)});return r.join('')}
    function schoolView(){const C=db.ecole.classes.filter(c=>!c.egl||norm(c.egl)===norm(curEgl())),Con=schoolOwn(db.ecole.contributions).slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,30),Vis=schoolOwn(db.ecole.visiteurs).slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,30),manager=(['admin','departement','tresorier','sec_ecole'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add'));return `<div class=card><div class=row><h2>📖 École du Sabbat</h2>${manager?'<button class=pri onclick=ecoleClassForm()>+ Créer une classe</button> <button onclick=ecoleAddMemberForm()>+ Ajouter un membre à une classe</button> <button onclick=ecoleVisitorForm()>+ Ajouter un visiteur</button>':''}</div><p class=mut>Les membres de classe proviennent obligatoirement de la base centrale des membres. Les visiteurs sont enregistrés séparément avec leur nom, date, classe et participation à la leçon.</p></div><div class=grid>${DEV.map(d=>`<div class=card><small>Caisse École ${d}</small><div class=big>${fmt(schoolBal(d))}</div></div>`).join('')}</div>${schoolStats()}<div class=card><div class=row><h3>Classes</h3></div>${C.length?`<div class=tw><table><tr><th>Classe</th><th>Secrétaire</th><th>Membres</th><th>USD/membre</th><th>CDF/membre</th><th>Actions</th></tr>${C.map(c=>{const sm=db.membres.find(m=>m.id===c.secId)?.nom||'—';return `<tr><td>${esc(c.nom)}</td><td>${esc(sm)}</td><td>${c.memberIds.length}</td><td>${fmt(c.usd)}</td><td>${fmt(c.cdf)}</td><td><button onclick="ecoleContributionForm('${c.id}')">Contribution / présence</button> <button onclick="ecoleTransferForm('class','${c.id}')">Transférer à la caisse</button></td></tr>`}).join('')}</table></div>`:'<p class=mut>Aucune classe créée pour cette église.</p>'}</div><div class=card><h3>📚 Présences et contributions</h3>${Con.length?`<div class=tw><table><tr><th>Date</th><th>Classe</th><th>Membre</th><th>Présent</th><th>Leçon</th><th>Montant</th></tr>${Con.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(C.find(c=>c.id===x.classId)?.nom||'—')}</td><td>${esc(x.member)}</td><td>${x.present?'Oui':'Non'}</td><td>${esc(x.lesson||'—')}</td><td>${fmt(x.montant)} ${esc(x.dev)}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune contribution/présence enregistrée.</p>'}</div><div class=card><div class=row><h3>👤 Visiteurs de l’École du Sabbat</h3><button onclick="ecoleVisitorForm()">+ Enregistrer un visiteur</button></div>${Vis.length?`<div class=tw><table><tr><th>Date</th><th>Visiteur</th><th>Classe</th><th>Leçon</th><th>Participation</th></tr>${Vis.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.nom)}</td><td>${esc(C.find(c=>c.id===x.classId)?.nom||'Général')}</td><td>${esc(x.lesson||'—')}</td><td>${x.participant?'Oui':'Non'}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun visiteur enregistré.</p>'}</div><div class=card><div class=row><h3>📊 Rapport des visiteurs</h3><label>Période <select id=svr_per onchange=schoolVisitorReportRender()><option value=mois>Mois</option><option value=trim>Trimestre (3 mois)</option><option value=sem>Semestre (6 mois)</option><option value=an>Annuel</option></select></label><label>Référence <input id=svr_ref type=date value="${today()}" onchange=schoolVisitorReportRender()></label><button class=pri onclick=schoolVisitorReportRender()>Afficher</button><button onclick=schoolVisitorPrint()>🖨 Aperçu / impression</button></div><div id=svr_out><p class=mut>Choisissez une période pour afficher le rapport.</p></div></div>${schoolClasseJourCard()}<div class=card><div class=row><h3>🏦 Transfert École → trésorerie</h3>${(['admin','tresorier','departement'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add'))?'<button class=pri onclick="ecoleTransferForm(\'school\')">+ Transférer à la trésorerie</button>':''}</div><p class=mut>Destination : trésorerie caisse. Le transfert diminue la caisse École et augmente la caisse trésorerie du même montant.</p></div>`}
    V.ecole=schoolView;P.ecole=()=>{};

    /* ---------- À propos ---------- */
    V.apropos=function(){const admin=(me.role==='admin'||GL(['apropos'],'edit'));return `<div class=card><h2>ℹ️ À propos</h2><p class=mut>Suggestions, soutien matériels, financiers et dons.</p>${admin?`<textarea id=aproTxt rows=8 style="width:100%;box-sizing:border-box">${esc(db.apropos.texte||'')}</textarea><p><button class=pri onclick="saveApropos131()">Enregistrer</button></p>`:`<div style="white-space:pre-wrap">${esc(db.apropos.texte||'')}</div>`}<small class=mut>Dernière modification : ${esc(db.apropos.maj||'—')} par ${esc(db.apropos.par||'—')}</small></div>`};
    window.saveApropos131=function(){if((me.role!=='admin'&&!GL(['apropos'],'edit')))return alert('Seul l’administrateur peut modifier À propos.');db.apropos.texte=$('aproTxt').value.trim();db.apropos.maj=new Date().toLocaleString('fr-FR');db.apropos.par=me.nom;log('Modification du contenu À propos');save();go('apropos')};P.apropos=()=>{};

    /* ---------- Rapport comptable / état financier — Du / Au ---------- */
    function reportRange131(preset,ref){
      const d=new Date((ref||today())+'T12:00:00');let f=new Date(d),t=new Date(d);
      if(preset==='mois'){f=new Date(d.getFullYear(),d.getMonth(),1);t=new Date(d.getFullYear(),d.getMonth()+1,0)}
      else if(preset==='trimestre'){const q=Math.floor(d.getMonth()/3);f=new Date(d.getFullYear(),q*3,1);t=new Date(d.getFullYear(),q*3+3,0)}
      else if(preset==='semestre'){const q=d.getMonth()<6?0:6;f=new Date(d.getFullYear(),q,1);t=new Date(d.getFullYear(),q+6,0)}
      else if(preset==='annuel'){f=new Date(d.getFullYear(),0,1);t=new Date(d.getFullYear(),12,0)}
      const iso=x=>new Date((x).getTime()-(x).getTimezoneOffset()*6e4).toISOString().slice(0,10);return [iso(f),iso(t)]
    }
    function financeRows131(from,to){const a=new Date(from+'T00:00'),b=new Date(to+'T23:59:59');const L=[];
      ownEgl(db.entrees).forEach(x=>{const d=new Date(x.date+'T00:00');if(d>=a&&d<=b)L.push({date:x.date,lib:x.type+' : '+x.pers,dev:x.dev,in:+x.montant||0,out:0,pay:'',app:''})});
      ownEgl(db.camp).forEach(x=>{const d=new Date(x.date+'T00:00');if(d>=a&&d<=b)L.push({date:x.date,lib:'Camp meeting : '+x.pers,dev:x.dev,in:+x.montant||0,out:0,pay:'',app:''})});
      devRecus().forEach(t=>{const d=new Date(t.d+'T00:00');if(d>=a&&d<=b)L.push({date:t.d,lib:t.lb,dev:t.dev,in:t.m,out:0,pay:t.pay,app:''})});
      ownEgl(db.sorties).filter(x=>x.st==='Archivée').forEach(x=>{const d=new Date((x.dp||x.date)+'T00:00');if(d>=a&&d<=b)L.push({date:x.dp||x.date,lib:x.motif+' ('+x.benef+')',dev:x.dev,in:0,out:+x.montant||0,pay:x.payeur||'',app:x.pas||x.ancien||''})});
      ownEgl(db.transferts||[]).filter(x=>x.src&&x.dst).forEach(x=>{const d=new Date((x.date||today()).slice(0,10)+'T00:00');if(d>=a&&d<=b)L.push({date:(x.date||today()).slice(0,10),lib:mvName(x)+' : '+x.motif,dev:x.dev,in:0,out:0,pay:mvResp(x),app:'Interne'})});
      return L.sort((x,y)=>x.date<y.date?-1:1)
    }
    function chart131(rows,kind){
      const vals=DEV.map(d=>{const x=rows.filter(r=>r.dev===d);return {d,E:x.reduce((n,r)=>n+r.in,0),S:x.reduce((n,r)=>n+r.out,0)}}),tot=vals.reduce((z,x)=>({E:z.E+x.E,S:z.S+x.S}),{E:0,S:0});
      if(kind==='bar')return `<div class=grid>${vals.map(x=>{const mx=Math.max(1,x.E,x.S);return `<div class=card><b>${x.d}</b><div class=bar><span>Entrées : ${fmt(x.E)}</span><i style="width:${x.E/mx*100}%"></i></div><div class=bar><span>Sorties : ${fmt(x.S)}</span><i style="width:${x.S/mx*100}%"></i></div></div>`}).join('')}</div>`;
      if(kind==='pie'){const total=tot.E+tot.S||1;const p=Math.round(tot.E/total*100);return `<div class=card><b>Répartition globale</b><div style="width:190px;height:190px;border-radius:50%;margin:12px auto;background:conic-gradient(var(--acc) 0 ${p}%,#d9dee5 ${p}% 100%);display:grid;place-items:center"><div style="width:100px;height:100px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:700">${p}%<small> entrées</small></div></div><p>Entrées : <b>${fmt(tot.E)}</b> — Sorties : <b>${fmt(tot.S)}</b></p></div>`}
      const max=Math.max(1,...vals.flatMap(x=>[x.E,x.S]));const pts=vals.map((x,i)=>`${20+i*90},${150-(x.E/max*120)}`).join(' '),pts2=vals.map((x,i)=>`${20+i*90},${150-(x.S/max*120)}`).join(' ');return `<div class=card><b>Évolution comparative</b><svg viewBox="0 0 ${Math.max(140,vals.length*90)} 180" style="width:100%;height:190px"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="3"/><polyline points="${pts2}" fill="none" stroke="var(--acc)" stroke-width="3"/><line x1="10" y1="150" x2="${Math.max(130,vals.length*90)}" y2="150" stroke="currentColor" opacity=".25"/>${vals.map((x,i)=>`<text x="${20+i*90}" y="172" text-anchor="middle" font-size="13">${x.d}</text>`).join('')}</svg><p class=mut>Première courbe : entrées. Deuxième courbe : sorties.</p></div>`
    }
    function report131(){
      const f=$('r131f')?.value||today(),t=$('r131t')?.value||today();if(f>t)return alert('La date « Du » doit être antérieure ou égale à la date « Au ».');
      const L=financeRows131(f,t),mode=$('r131m')?.value||'C',showCharts=$('r131charts')?.checked!==false,kind=$('r131chart')?.value||'bar';
      const title=mode==='C'?'Rapport de la comptabilité':'État financier';
      const html=DEV.map(d=>{const x=L.filter(r=>r.dev===d),E=x.reduce((n,r)=>n+r.in,0),S=x.reduce((n,r)=>n+r.out,0),net=E-S;return `<h3>${d}</h3><div class=tw><table><tr><th>Date</th><th>Libellé</th><th>Entrées</th><th>Sorties</th><th>Payée par</th><th>Approuvée par</th></tr>${x.length?x.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.lib)}</td><td>${r.in?fmt(r.in):'—'}</td><td>${r.out?fmt(r.out):'—'}</td><td>${esc(r.pay||'—')}</td><td>${esc(r.app||'—')}</td></tr>`).join(''):'<tr><td colspan=6>Pas de rapports à afficher</td></tr>'}<tr><th colspan=2>Total</th><th>${fmt(E)}</th><th>${fmt(S)}</th><th colspan=2>Solde net : ${fmt(net)} ${d}</th></tr></table></div><p class=mut>Lecture progressive : entrées − sorties = solde net sur la période pour ${d}.</p>`}).join('');
      $('r131out').innerHTML=`<div class=card><b>${title}</b><p>Période : du <b>${esc(f)}</b> au <b>${esc(t)}</b>. Les devises USD et CDF sont séparées.</p></div>`+html+(showCharts?`<div id=r131graphs class=card><div class=row><h3>📊 Graphiques</h3><span class=mut>Lecture visuelle progressive des données</span></div>${chart131(L,kind)}<p class=mut>Barres : comparaison entrées/sorties. Camembert : proportion globale. Courbe : évolution comparative.</p></div>`:'');
    }
    function printReport131(){const f=$('r131f').value,t=$('r131t').value,mode=$('r131m').value,L=financeRows131(f,t);if(f>t)return alert('La date « Du » doit être antérieure ou égale à la date « Au ».');const title=mode==='C'?'Rapport de la comptabilité':'État financier';const h=`<h2>${esc(curEgl())}</h2><h3>${title} — du ${esc(f)} au ${esc(t)}</h3>${DEV.map(d=>{const x=L.filter(r=>r.dev===d),E=x.reduce((n,r)=>n+r.in,0),S=x.reduce((n,r)=>n+r.out,0);return `<h4>${d}</h4><table><tr><th>Date</th><th>Libellé</th><th>Entrée</th><th>Sortie</th><th>Payée par</th><th>Approuvée par</th></tr>${x.length?x.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.lib)}</td><td>${r.in?fmt(r.in):''}</td><td>${r.out?fmt(r.out):''}</td><td>${esc(r.pay||'')}</td><td>${esc(r.app||'')}</td></tr>`).join(''):'<tr><td colspan=6>Pas de rapports à afficher</td></tr>'}<tr><th colspan=2>Total</th><th>${fmt(E)}</th><th>${fmt(S)}</th><th colspan=2>Solde : ${fmt(E-S)} ${d}</th></tr></table>`}).join('')}<p><b>Trésorier ayant payé :</b> ${esc(L.filter(x=>x.pay).map(x=>x.pay).filter((v,i,a)=>a.indexOf(v)===i).join(', ')||'—')}</p><p><b>Pasteur / 1er Ancien ayant validé :</b> ${esc(L.filter(x=>x.app&&x.app!=='Interne').map(x=>x.app).filter((v,i,a)=>a.indexOf(v)===i).join(', ')||'—')}</p>`;printDoc(h)}
    function reportPreset131(v){const r=reportRange131(v,$('r131ref')?.value||today());$('r131f').value=r[0];$('r131t').value=r[1];report131()}
    function toggleReportCharts131(){const c=$('r131charts');if(c)c.checked=!c.checked;report131()}
    /* Exposer les actions du rapport utilisées par les boutons HTML inline. */
    window.report131=report131;
    window.reportPreset131=reportPreset131;
    window.toggleReportCharts131=toggleReportCharts131;
    window.printReport131=printReport131;
    V.rapport=function(){return `<div class=card><h2>📊 Rapports financiers</h2><div class=row><label>Type <select id=r131m onchange="report131()"><option value=C>Rapport de la comptabilité</option><option value=E>État financier</option></select></label><label>Période rapide <select id=r131preset onchange="reportPreset131(this.value)"><option value="">Choisir…</option><option value=mois>Mois</option><option value=trimestre>Trimestre (3 mois)</option><option value=semestre>Semestre (6 mois)</option><option value=annuel>Annuel</option></select></label><label>Référence <input type=date id=r131ref value="${today()}"></label></div><div class=row><label>Du <input type=date id=r131f value="${today()}" onchange="report131()"></label><label>Au <input type=date id=r131t value="${today()}" onchange="report131()"></label><button class=pri onclick="report131()">Afficher le rapport</button><button onclick="printReport131()">🖨 Aperçu / impression</button><button onclick="toggleReportCharts131()">📊 Activer / désactiver les graphiques</button></div><div class=row><label class=ck><input type=checkbox id=r131charts checked onchange="report131()"> Afficher les graphiques</label><label>Graphique <select id=r131chart onchange="report131()"><option value=bar>Barres</option><option value=pie>Camembert</option><option value=line>Courbe</option></select></label></div><div id=r131out><p class=mut>Choisissez une période puis cliquez sur « Afficher le rapport ».</p></div></div>`};P.rapport=()=>{};

    /* ---------- Statistiques finance séparées USD / CDF ---------- */
    V.statsFin=function(){return `<div class=card><h2>📈 Statistiques financières</h2><p class=mut>Entrées et sorties séparées par devise.</p>${DEV.map(d=>{const L=ownEgl(db.entrees).filter(x=>x.dev===d),S=ownEgl(db.sorties).filter(x=>x.dev===d&&x.st==='Archivée'),E=L.reduce((n,x)=>n+(+x.montant||0),0)+devRecus().filter(t=>t.dev===d).reduce((n,t)=>n+t.m,0),O=S.reduce((n,x)=>n+(+x.montant||0),0),mx=Math.max(1,E,O);return `<div class=card><h3>${d}</h3><div class=bar><span>Entrées : ${fmt(E)}</span><i style="width:${E/mx*100}%"></i></div><div class=bar><span>Sorties : ${fmt(O)}</span><i style="width:${O/mx*100}%"></i></div><p>Solde : <b>${fmt(E-O)} ${d}</b></p></div>`}).join('')}</div>`};P.statsFin=()=>{};

    /* ---------- Inactivité automatique après 6 mois ---------- */
    function autoInactive131(){const now=Date.now(),six=183*864e5;db.membres.forEach(m=>{if(m.statut!=='Membre')return;const dates=[];ownEgl(db.entrees).filter(x=>norm(x.pers)===norm(m.nom)).forEach(x=>{const t=new Date(x.date+'T23:59:59').getTime();if(isFinite(t))dates.push(t)});ownEgl(db.camp).filter(x=>norm(x.pers)===norm(m.nom)).forEach(x=>{const t=new Date(x.date+'T23:59:59').getTime();if(isFinite(t))dates.push(t)});(db.ecole.contributions||[]).filter(x=>norm(x.member)===norm(m.nom)&&(!x.egl||norm(x.egl)===norm(curEgl()))).forEach(x=>{const t=new Date(x.date+'T23:59:59').getTime();if(isFinite(t))dates.push(t)});const last=dates.length?Math.max(...dates):new Date((m.date||today())+'T23:59:59').getTime();if(now-last>=six){m.statut='Inactif';m.active=false;log('Membre passé automatiquement Inactif après 6 mois sans contribution : '+m.nom)}});save()}
    autoInactive131();

    /* ---------- Blocage d’une église entière si le secrétaire expire ---------- */
    function enforceChurchBlock131(){const now=Date.now(),egl=new Set();db.users.forEach(u=>{if(u.role==='secretaire'&&u.eglise&&u.plan==='free'&&u.trialEnd&&now>u.trialEnd){u.blocked=true;u.blockReason='Blocage du secrétaire';egl.add(u.eglise)}});egl.forEach(e=>{if(typeof cascadeChurchBlock==='function')cascadeChurchBlock(e,'Blocage du secrétaire');else db.users.forEach(u=>{if(u.role!=='admin'&&norm(u.eglise)===norm(e)){u.blocked=true;u.blockReason='Blocage du secrétaire'}})});if(egl.size)save()}
    enforceChurchBlock131();

    /* ---------- Contrôle système ---------- */
    const oldHc=window.hc;window.hc=function(){const issues=[];if(!db.eg?.nom)issues.push('Profil de l’église non renseigné.');db.users.forEach(u=>{if(u.role==='departement'&&!u.dept)issues.push('Départementaire sans département : '+u.nom)});db.sorties.forEach(o=>{if(o.st==='Archivée'&&(!o.payeur||!o.montant))issues.push('Sortie archivée incomplète : '+o.ref)});db.ecole.classes.forEach(c=>{if(!c.memberIds?.every(id=>db.membres.some(m=>m.id===id)))issues.push('Classe École avec membre absent de la BDD : '+c.nom)});DEV.forEach(d=>{['caisse','banque','camp','ecole','developpement'].forEach(a=>{if(accountBal(d,a)<-0.000001)issues.push('Solde négatif '+a+' '+d+' : '+fmt(accountBal(d,a)))});});if(oldHc)oldHc();alert(issues.length?'⚠ Contrôle terminé. '+issues.length+' point(s) à vérifier :\n'+issues.slice(0,12).join('\n'):'✅ Contrôle terminé : aucune incohérence bloquante détectée.')} 

    /* ---------- Finance : soldes par compte ---------- */
    V.finance=function(){return `<div class=card><h2>💰 Finance</h2><div class=grid>${DEV.map(d=>`<div class=card><h3>${d}</h3><p>Caisse : <b>${fmt(accountBal(d,'caisse'))}</b></p><p>Banque : <b>${fmt(accountBal(d,'banque'))}</b></p><p>Camp meeting : <b>${fmt(accountBal(d,'camp'))}</b></p><p>École du Sabbat : <b>${fmt(accountBal(d,'ecole'))}</b></p><p>Trésorerie totale : <b>${fmt(treasuryTotal131(d))}</b></p></div>`).join('')}</div></div>`+trBox()+finGraphs()+list('finance')};P.finance=()=>{};

    /* Dashboard : soldes trésorerie réels après transferts. */
    const oldDash=V.accueil;V.accueil=function(){return ensHome()+dash()};
    const originalDash=window.dash;window.dash=function(){const html=originalDash();return html};

    save();
  }catch(e){
    console.error('V1.3.1 patch error',e);
    /* Le patch ne doit jamais empêcher V1.3 de démarrer. */
  }
})();


/* ===== V1.3 — AJOUT DÉVELOPPEMENT : activités, sorties, transferts et archives ===== */
(function(){
  try{
    db.developpement=db.developpement||{};
    if(!Array.isArray(db.developpement.activites))db.developpement.activites=[];
    if(!Array.isArray(db.developpement.transferts))db.developpement.transferts=[];
    if(!Array.isArray(db.developpement.archives))db.developpement.archives=[];

    const devOwn=a=>own(a||[]);
    /* accountBal est exposé globalement par le module comptable. Le module Développement doit l'appeler via window pour rester indépendant de sa portée JavaScript. */
    const devBal=dev=>typeof window.accountBal==='function'?window.accountBal(dev,'developpement'):0;
    window.devBal=devBal;

    function devArchive(t){
      db.developpement.archives=db.developpement.archives||[];
      const x={...t,archiveAt:Date.now(),archiveBy:me?.nom||'—'};
      const old=db.developpement.archives.findIndex(a=>a.id===t.id);
      if(old>=0)db.developpement.archives[old]=x; else db.developpement.archives.unshift(x);
    }
    window.devArchive=devArchive;

    window.developpementActiviteForm=function(id){
      if(!canAct('developpement','add') && !canAct('developpement','edit'))return denyAction('developpement',id?'edit':'add');
      const r=id?db.developpement.activites.find(x=>x.id===id):{};
      $('main').innerHTML=`<div class=card><h3>🌱 ${id?'Modifier':'Nouvelle'} activité — Développement</h3>
      <label>Nom responsable</label><input id=dv_resp value="${esc(r.responsable||'')}" placeholder="Nom du responsable">
      <label>Libellé Activité</label><input id=dv_lib value="${esc(r.libelle||'')}" placeholder="Libellé de l’activité">
      <label>Montant mobiliser</label><input id=dv_mont type=number min=0 step=0.01 value="${r.montant??''}">
      <label>Devise</label><select id=dv_dev>${DEV.map(d=>`<option ${r.dev===d?'selected':''}>${d}</option>`).join('')}</select>
      <label>Date</label><input id=dv_date type=date value="${r.date||today()}">
      <div class=row><button class=pri onclick="developpementActiviteSave('${id||''}')">Enregistrer</button><button onclick="go('developpement')">Annuler</button></div></div>`;
    };
    window.developpementActiviteSave=function(id){
      if(!canAct('developpement',id?'edit':'add'))return denyAction('developpement',id?'edit':'add');
      const responsable=$('dv_resp').value.trim(),libelle=$('dv_lib').value.trim(),montant=+$('dv_mont').value||0,dev=$('dv_dev').value,date=$('dv_date').value||today();
      if(!responsable||!libelle||!(montant>0)||!date)return alert('Nom responsable, libellé, montant et date sont obligatoires.');
      let r=id?db.developpement.activites.find(x=>x.id===id):null;
      if(!r){r={id:uid(),egl:curEgl(),ts:Date.now()};db.developpement.activites.unshift(r)}
      Object.assign(r,{egl:curEgl(),responsable,libelle,montant,dev,date,par:me.nom,updatedAt:Date.now()});
      log((id?'Modification':'Création')+' activité Développement : '+libelle);save();go('developpement');
    };
    window.developpementActiviteDelete=function(id){
      if(!canAct('developpement','delete'))return denyAction('developpement','delete');
      const r=db.developpement.activites.find(x=>x.id===id);if(!r)return;
      if(!confirm('Supprimer cette activité ?'))return;
      db.developpement.activites=db.developpement.activites.filter(x=>x.id!==id);log('Suppression activité Développement : '+r.libelle);save();go('developpement');
    };

    window.developpementTransferForm=function(){
      if(!canAct('developpement','add'))return denyAction('developpement','add');
      $('main').innerHTML=`<div class=card><h3>💸 Sortie / transfert vers la trésorerie</h3>
      <p class=mut>Source : Développement. Le transfert diminue immédiatement le solde Développement. La Caisse augmente uniquement lorsque le trésorier réceptionne le fonds.</p>
      <label>Source</label><input value="Développement" readonly>
      <label>Nom responsable</label><input id=dvt_resp placeholder="Nom responsable">
      <label>Motif</label><input id=dvt_motif placeholder="Motif du transfert">
      <label>Montant</label><input id=dvt_mont type=number min=0 step=0.01>
      <label>Devise</label><select id=dvt_dev>${DEV.map(d=>`<option>${d}</option>`).join('')}</select>
      <label>Date</label><input id=dvt_date type=date value="${today()}">
      <p id=dvt_solde class=mut></p>
      <div class=row><button class=pri onclick=developpementTransferSave()>📤 Envoyer à la trésorerie</button><button onclick="go('developpement')">Annuler</button></div></div>`;
      const refresh=()=>{try{const d=$('dvt_dev').value;const church=(me.role==='admin'?(localStorage.getItem('adm_egl')||db.eg?.nom||''):(me.eglise||db.eg?.nom||''));const eq=x=>{const a=String(x.egl||'').trim().toLowerCase(),b=String(church||'').trim().toLowerCase();return !a||!b||a===b};const A=(db.developpement?.activites||[]).filter(x=>eq(x)&&String(x.dev||'').toUpperCase()===d).reduce((n,x)=>n+(Number(x.montant)||0),0);const T=(db.developpement?.transferts||[]).filter(x=>eq(x)&&x.src==='developpement'&&String(x.dev||'').toUpperCase()===d).reduce((n,x)=>n+(Number(x.montant)||0),0);$('dvt_solde').textContent='Solde Développement disponible : '+fmt(A-T)+' '+d}catch(e){$('dvt_solde').textContent='Solde indisponible';}};
      $('dvt_dev').onchange=refresh;refresh();
    };
    window.developpementTransferSave=function(){
      try{
        if(!db) throw new Error('Base de données indisponible.');
        if(!me) throw new Error('Session utilisateur indisponible.');
        if(me.role!=='admin' && typeof canAct==='function' && !canAct('developpement','add')) return denyAction('developpement','add');
        const el=id=>document.getElementById(id);
        const responsable=String(el('dvt_resp')?.value||'').trim();
        const motif=String(el('dvt_motif')?.value||'').trim();
        const montant=Number(el('dvt_mont')?.value||0);
        const dev=String(el('dvt_dev')?.value||'USD').trim().toUpperCase();
        const date=String(el('dvt_date')?.value||today());
        if(!responsable||!motif||!Number.isFinite(montant)||montant<=0||!date) return alert('Nom responsable, motif, montant, devise et date sont obligatoires.');
        if(!['USD','CDF'].includes(dev)) return alert('Devise invalide. Choisissez USD ou CDF.');

        const church=(me.role==='admin'?(localStorage.getItem('adm_egl')||db.eg?.nom||''):(me.eglise||db.eg?.nom||''));
        const sameChurch=x=>{const a=String(x||'').trim().toLowerCase(),b=String(church||'').trim().toLowerCase();return !a||!b||a===b};
        db.developpement=db.developpement||{};
        db.developpement.activites=Array.isArray(db.developpement.activites)?db.developpement.activites:[];
        db.developpement.transferts=Array.isArray(db.developpement.transferts)?db.developpement.transferts:[];
        db.developpement.archives=Array.isArray(db.developpement.archives)?db.developpement.archives:[];
        db.transferts=Array.isArray(db.transferts)?db.transferts:[];

        // Solde Développement calculé directement : activités moins transferts déjà envoyés.
        const entrees=db.developpement.activites.filter(x=>sameChurch(x.egl)&&String(x.dev||'').toUpperCase()===dev)
          .reduce((n,x)=>n+(Number(x.montant)||0),0);
        const sorties=db.developpement.transferts.filter(x=>sameChurch(x.egl)&&String(x.dev||'').toUpperCase()===dev&&x.src==='developpement')
          .reduce((n,x)=>n+(Number(x.montant)||0),0);
        const disponible=entrees-sorties;
        if(montant>disponible) return alert('Solde Développement insuffisant : '+fmt(disponible)+' '+dev+'.');

        const now=Date.now();
        const id=uid();
        const t={id,egl:church,src:'developpement',dst:'caisse',responsable,motif,montant,dev,date,par:me.nom||'—',st:'Envoyé',sentAt:now,ts:now,type:'developpement'};
        db.developpement.transferts.unshift(t);
        db.transferts.push({...t});
        const arch={...t,archiveAt:now,archiveBy:me.nom||'—'};
        db.developpement.archives.unshift(arch);
        if(typeof log==='function') log('Développement : transfert vers trésorerie '+fmt(montant)+' '+dev+' — '+motif);

        // Enregistrement direct dans localStorage, sans dépendre d'une autre fonction de la vue.
        db.set=db.set||{}; db.set.last=new Date().toLocaleString('fr-FR');
        const payload=JSON.stringify(db);
        localStorage.setItem(K,payload);
        alert('✅ Fonds envoyé à la trésorerie. Le transfert est enregistré et attend la réception du trésorier.');
        go('developpement');
      }catch(e){
        console.error('Transfert Développement:',e);
        alert('Erreur lors de l’enregistrement du transfert : '+(e&&e.message?e.message:String(e)));
      }
    };

    window.developpementReceive=function(id){
      if(!(['admin','tresorier'].includes(me.role)||GL(['developpement'],'edit')))return alert('Seul le trésorier ou l’administrateur peut réceptionner ce fonds.');
      const t=db.developpement.transferts.find(x=>x.id===id);if(!t||t.st==='Reçu')return;
      /* La réception déclenche maintenant l'entrée comptable dans la Caisse : le solde Caisse augmente immédiatement. */
      t.st='Reçu';t.receivedBy=me.nom;t.receivedAt=Date.now();
      const miroir=db.transferts?.find(x=>x.id===id&&x.type==='developpement');
      if(miroir){miroir.st='Reçu';miroir.receivedBy=me.nom;miroir.receivedAt=t.receivedAt;}
      devArchive(t);log('Réception trésorerie du transfert Développement : '+fmt(t.montant)+' '+t.dev+' — Caisse augmentée immédiatement');save();
      /* Recalcule et affiche immédiatement les soldes après réception, sans rechargement de la page. */
      go('finance');
      setTimeout(()=>alert('✅ Fonds réceptionné. La Caisse a été créditée immédiatement de '+fmt(t.montant)+' '+t.dev+'. Le solde Développement a été diminué et les deux soldes sont actualisés.'),0);
    };

    window.developpementArchive=function(){
      const L=devOwn(db.developpement.archives).slice().sort((a,b)=>(b.archiveAt||b.ts||0)-(a.archiveAt||a.ts||0));
      return `<div class=card><h2>🗄️ Archives développement</h2><p class=mut>Historique des activités et des fonds envoyés à la trésorerie.</p>${L.length?`<div class=tw><table><tr><th>Date</th><th>Type</th><th>Responsable</th><th>Libellé / Motif</th><th>Montant</th><th>État</th><th>Réceptionné par</th><th>Date/heure réception</th></tr>${L.map(x=>`<tr><td>${esc(x.date||'')}</td><td>${x.src==='developpement'?'Transfert vers trésorerie':'Activité'}</td><td>${esc(x.responsable||x.par||'—')}</td><td>${esc(x.libelle||x.motif||'—')}</td><td>${fmt(x.montant||0)} ${esc(x.dev||'')}</td><td>${esc(x.st||'Enregistrée')}</td><td>${esc(x.receivedBy||x.par||'—')}</td><td>${esc(x.receivedAt?new Date(x.receivedAt).toLocaleString('fr-FR'):'—')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune archive développement.</p>'}</div>`;
    };

    function developmentNotifications(){
      if(!me)return;
      const L=devOwn(db.developpement.transferts||[]).filter(x=>x.st==='Envoyé');
      const key='devTransferSeen_'+me.id;let seen={};try{seen=JSON.parse(localStorage.getItem(key)||'{}')}catch(e){}
      if((['admin','tresorier'].includes(me.role)||GL(['developpement'],'edit'))){
        const fresh=L.filter(x=>(x.ts||0)>(seen.last||0));
        if(fresh.length){const x=fresh[0];toast('💰','Fonds Développement reçu à traiter',fmt(x.montant)+' '+x.dev+' — '+(x.motif||''),()=>go('finance'));}
        seen.last=Math.max(seen.last||0,...L.map(x=>x.ts||0));
      }
      if(me.role==='admin'||can('developpement')){
        const received=devOwn(db.developpement.transferts||[]).filter(x=>x.st==='Reçu'&&(x.receivedAt||0)>(seen.received||0));
        if(received.length){const x=received[0];toast('🔔','Trésorerie a réceptionné le fonds',fmt(x.montant)+' '+x.dev+' — '+(x.motif||''),()=>go('developpement'));}
        seen.received=Math.max(seen.received||0,...devOwn(db.developpement.transferts||[]).map(x=>x.receivedAt||0));
      }
      try{localStorage.setItem(key,JSON.stringify(seen))}catch(e){}
    }
    const oldCheckNotifs=checkNotifs;
    checkNotifs=function(){try{oldCheckNotifs();developmentNotifications()}catch(e){console.error(e)}};

    window.renderDeveloppement=function(){
      const A=devOwn(db.developpement.activites).slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
      const T=devOwn(db.developpement.transferts).slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
      const canAdd=canAct('developpement','add'),canEdit=canAct('developpement','edit'),canDel=canAct('developpement','delete');
      const sent=T.filter(x=>x.st==='Envoyé'),received=T.filter(x=>x.st==='Reçu');
      return `<div class=card style="border-left:5px solid var(--acc)"><div class=row><h2>🌱 Menu Développement</h2><div>${canAdd?'<button class=pri onclick=developpementActiviteForm()>➕ Ajouter une entrée</button>':''} ${canAdd?'<button onclick=developpementTransferForm()>📤 Sortie / Transfert vers trésorerie</button>':''} <button onclick="showDevArchive()">🗄️ Archive Développement</button></div></div>
      <p class=mut><b>Gestion complète du Développement.</b> Toutes les opérations ci-dessous sont séparées en USD et CDF. Les soldes sont recalculés automatiquement.</p></div>
      <div class=grid>${DEV.map(d=>`<div class=card><small>💰 Solde Développement ${d}</small><div class=big>${fmt(devBal(d))} ${d}</div></div>`).join('')}</div>
      <div class=card><h3>1️⃣ Entrées — Fonds mobilisés</h3><p class=mut>Champs obligatoires : Nom responsable, Libellé Activité, Montant mobiliser, Devise USD/CDF, Date.</p>${A.length?`<div class=tw><table><tr><th>Nom responsable</th><th>Libellé Activité</th><th>Montant mobiliser</th><th>Devise</th><th>Date</th><th>Actions</th></tr>${A.map(x=>`<tr><td>${esc(x.responsable)}</td><td>${esc(x.libelle)}</td><td>${fmt(x.montant)}</td><td>${esc(x.dev)}</td><td>${esc(x.date)}</td><td>${canEdit?`<button onclick="developpementActiviteForm('${x.id}')">✎ Modifier</button>`:''} ${canDel?`<button class=ko onclick="developpementActiviteDelete('${x.id}')">🗑 Supprimer</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune entrée de développement enregistrée.</p>'}</div>
      <div class=card><h3>2️⃣ Sortie / Transfert vers la trésorerie</h3><p><b>Source :</b> Développement</p><p class=mut>Nom responsable · Motif · Montant · Devise USD/CDF · Date. L'envoi diminue immédiatement le solde Développement. La Caisse augmente uniquement lorsque le trésorier réceptionne.</p>${sent.length?sent.map(x=>`<div class=ev><b>📤 ${fmt(x.montant)} ${esc(x.dev)}</b> — ${esc(x.motif)}<br><small>Responsable : ${esc(x.responsable)} · ${esc(x.date)} · <b>En attente de réception par la trésorerie</b></small></div>`).join(''):'<p class=mut>Aucun fonds en attente de réception.</p>'}</div>
      <div class=card><h3>3️⃣ Réception par la trésorerie</h3><p><b>Fonds en attente</b></p><p class=mut>Réception réservée au trésorier/admin. Lorsque le trésorier clique sur « Réceptionner le fonds », la Caisse est créditée immédiatement et son solde affiché est recalculé sans recharger la page.</p>${sent.length?sent.map(x=>`<div class=card><b>${fmt(x.montant)} ${esc(x.dev)}</b> — ${esc(x.motif)}<p class=mut>Responsable : ${esc(x.responsable)} · Date : ${esc(x.date)}</p>${(['admin','tresorier'].includes(me.role)||GL(['developpement'],'edit'))?`<button class=ok onclick="developpementReceive('${x.id}')">✓ Réceptionner le fonds</button>`:'<span class=mut>Réception réservée au trésorier.</span>'}</div>`).join(''):'<p class=mut>Aucun fonds à réceptionner.</p>'}</div>
      <div class=card><h3>4️⃣ Historique des fonds envoyés</h3>${T.length?`<div class=tw><table><tr><th>Date</th><th>Responsable</th><th>Motif</th><th>Montant</th><th>Devise</th><th>État</th><th>Réceptionné par</th></tr>${T.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.responsable)}</td><td>${esc(x.motif)}</td><td>${fmt(x.montant)}</td><td>${esc(x.dev)}</td><td>${esc(x.st)}</td><td>${esc(x.receivedBy||'En attente')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun transfert enregistré.</p>'}</div>
      <div class=card><h3>5️⃣ Fonds réceptionnés</h3><p class=mut>Chaque réception conserve le <b>Trésorier ayant réceptionné</b> et la date/heure exacte.</p>${received.length?received.map(x=>`<p>✅ <b>${fmt(x.montant)} ${esc(x.dev)}</b> — ${esc(x.motif)} — réceptionné par <b>${esc(x.receivedBy||'—')}</b> le ${esc(x.receivedAt?new Date(x.receivedAt).toLocaleString('fr-FR'):'—')}</p>`).join(''):'<p class=mut>Aucun fonds réceptionné.</p>'}</div>`;
    };
    window.showDevArchive=function(){if(!can('developpement'))return denyAction('developpement','view');try{$('main').innerHTML=developpementArchive()+`<div class=card><button onclick="go('developpement')">← Retour à Développement</button></div>`}catch(e){console.error('Archive Développement:',e);$('main').innerHTML=`<div class=card><h2>🗄️ Archives développement</h2><p class=mut>Impossible d'afficher les archives. Les données ne sont pas supprimées.</p><button onclick="go('developpement')">← Retour à Développement</button></div>`}};
    // La vue Finance autonome ci-dessus inclut déjà la réception des fonds Développement.
    save();
  }catch(e){console.error('Développement patch error',e)}
})();

/* ===== V1.3.6 — CORRECTIF FINANCE ROBUSTE ===== */
(function(){
  try{
    const n0=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
    const d0=v=>{const s=String(v||'');return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:today()};
    const eg0=v=>{const ce=typeof curEgl==='function'?curEgl():'';return !v||!ce||norm(String(v))===norm(String(ce))};
    const arr=k=>Array.isArray(db[k])?db[k]:[];

    /* Nettoyage non destructif des anciennes écritures : aucune donnée supprimée. */
    window.mv=function(){
      const L=[];
      arr('entrees').filter(eg0).forEach(e=>L.push({d:d0(e.date),dev:e.dev||DEV[0],m:n0(e.montant),cat:e.type||'Entrée',s:'E',l:e.pers||'',lb:(e.type||'Entrée')+' : '+(e.pers||''),pay:'',app:''}));
      arr('camp').filter(eg0).forEach(e=>L.push({d:d0(e.date),dev:e.dev||DEV[0],m:n0(e.montant),cat:'Camp meeting',s:'E',l:e.pers||'',lb:'Camp meeting : '+(e.pers||''),pay:'',app:''}));
      arr('sorties').filter(o=>eg0(o.egl)&&o.st==='Archivée').forEach(o=>L.push({d:d0(o.dp||o.date),dev:o.dev||DEV[0],m:n0(o.montant),cat:o.cat==='Camp meeting'?'Camp meeting':(o.motif||'Sortie'),s:'S',l:o.benef||'',lb:(o.motif||'Sortie')+' ('+(o.benef||'')+')',pay:o.payeur||'',app:o.pas||''}));
      arr('transferts').filter(t=>eg0(t.egl)&&t.dir).forEach(t=>L.push({d:d0(t.date),dev:t.dev||DEV[0],m:n0(t.montant),cat:t.type==='versCM'?(t.dir==='S'?'Trésorerie':'Camp meeting'):(t.dir==='S'?'Camp meeting':'Trésorerie'),s:t.dir,l:t.lb||'',lb:t.lb||'',pay:t.par||'',app:''}));
      return L;
    };

    /* Solde par compte : une seule comptabilisation pour chaque opération. */
    window.accountBal=function(dev,account){
      let n=account==='camp'?n0(db.rc?.[dev]):account==='caisse'?n0(db.ro?.[dev]):0;
      arr('entrees').filter(e=>eg0(e.egl)&&e.dev===dev&&String(e.src||'Caisse').toLowerCase()===account).forEach(e=>n+=n0(e.montant));
      arr('camp').filter(e=>eg0(e.egl)&&e.dev===dev&&account==='camp').forEach(e=>n+=n0(e.montant));
      const dd=db.developpement||{};
      (dd.activites||[]).filter(e=>eg0(e.egl)&&e.dev===dev&&account==='developpement').forEach(e=>n+=n0(e.montant));
      (dd.transferts||[]).filter(e=>eg0(e.egl)&&e.dev===dev&&e.src&&e.dst).forEach(e=>{
        if(e.src===account)n-=n0(e.montant);
        if(e.dst===account && e.st==='Reçu')n+=n0(e.montant);
      });
      (db.ecole?.contributions||[]).filter(e=>eg0(e.egl)&&e.dev===dev&&account==='ecole').forEach(e=>n+=n0(e.montant));
      arr('sorties').filter(e=>eg0(e.egl)&&e.st==='Archivée'&&e.dev===dev&&String(e.src||'Caisse').toLowerCase()===account).forEach(e=>n-=n0(e.montant));
      arr('transferts').filter(e=>eg0(e.egl)&&e.dev===dev&&e.src&&e.dst).forEach(e=>{
        if(e.type==='developpement'||e.type==='ecole'){return;} /* copie miroir : déjà comptée via db.developpement.transferts / db.ecole.transferts (V1.89 : évite le double comptage École) */
        if(e.src===account)n-=n0(e.montant);
        if(e.dst===account)n+=n0(e.montant);
      });
      (db.ecole?.transferts||[]).filter(e=>eg0(e.egl)&&e.dev===dev&&e.src&&e.dst).forEach(e=>{if(e.src===account)n-=n0(e.montant);if(e.dst===account)n+=n0(e.montant)});
      return n;
    };
    window.treasuryTotal131=dev=>accountBal(dev,'caisse')+accountBal(dev,'banque');
    window.bal=function(dev,camp){return accountBal(dev,camp?'camp':'caisse')};

    /* Finance : vue autonome et robuste. Elle ne dépend plus d'un ancien wrapper pouvant remplacer l'affichage. */
    V.finance=function(){
      try{
        const cards=`<div class=card><h2>💰 Finance</h2><p class=mut>Gestion financière — soldes calculés automatiquement. USD et CDF sont séparés.</p><div class=grid>${DEV.map(d=>`<div class=card><h3>💵 ${esc(d)}</h3><p>Caisse : <b>${fmt(accountBal(d,'caisse'))} ${esc(d)}</b></p><p>Banque : <b>${fmt(accountBal(d,'banque'))} ${esc(d)}</b></p><p>Camp meeting : <b>${fmt(accountBal(d,'camp'))} ${esc(d)}</b></p><p>École du Sabbat : <b>${fmt(accountBal(d,'ecole'))} ${esc(d)}</b></p><p>Développement : <b>${fmt(accountBal(d,'developpement'))} ${esc(d)}</b></p><p><strong>Trésorerie totale : ${fmt(treasuryTotal131(d))} ${esc(d)}</strong></p></div>`).join('')}</div></div>`;
        const pending=(db.developpement?.transferts||[]).filter(x=>x&&x.st==='Envoyé'&&(!x.egl||eg0(x.egl)||String(x.egl).trim().toLowerCase()===String(curEgl()||'').trim().toLowerCase()));
        const pendingBox=(isT()?`<div class=card><h3>📥 Fonds Développement à réceptionner</h3>${pending.length?pending.map(x=>`<div class=ev><b>${fmt(x.montant)} ${esc(x.dev)}</b> — ${esc(x.motif)}<p class=mut>Responsable : ${esc(x.responsable)} · ${esc(x.date)}</p><button class=ok onclick="developpementReceive('${x.id}')">✓ Réceptionner le fonds</button></div>`).join(''):'<p class=mut>Aucun fonds Développement en attente de réception.</p>'}</div>`:'');
        let extra='';
        try{extra=(typeof trBox==='function'?trBox():'')+(typeof finGraphs==='function'?finGraphs():'')+(typeof list==='function'?list('finance'):'')}catch(e){console.warn('Finance extras:',e)}
        return cards+pendingBox+extra;
      }catch(e){
        console.error('Finance render error',e);
        return `<div class=card><h2>💰 Finance</h2><p class=mut>Vue Finance sécurisée. Une ancienne donnée a été ignorée pour éviter de bloquer le module.</p>${DEV.map(d=>`<div class=card><h3>${esc(d)}</h3><p>Caisse : <b>${fmt(accountBal(d,'caisse'))} ${esc(d)}</b></p><p>Banque : <b>${fmt(accountBal(d,'banque'))} ${esc(d)}</b></p><p>Trésorerie totale : <b>${fmt(treasuryTotal131(d))} ${esc(d)}</b></p></div>`).join('')}</div>`;
      }
    };
    P.finance=()=>{};

    /* Réception Développement : effet comptable unique au moment de la réception. */
    const oldReceive=window.developpementReceive;
    window.developpementReceive=function(id){
      try{
        if(!(['admin','tresorier'].includes(me.role)||GL(['developpement'],'edit')))return alert('Seul le trésorier ou l’administrateur peut réceptionner ce fonds.');
        const t=(db.developpement?.transferts||[]).find(x=>x.id===id);if(!t||t.st==='Reçu')return;
        t.st='Reçu';t.receivedBy=me.nom;t.receivedAt=Date.now();
        const m=arr('transferts').find(x=>x.id===id&&x.type==='developpement');if(m){m.st='Reçu';m.receivedBy=me.nom;m.receivedAt=t.receivedAt}
        if(typeof window.devArchive==='function')window.devArchive(t);
        log('Réception trésorerie Développement : '+fmt(n0(t.montant))+' '+(t.dev||''));
        if(!save())return alert('La réception a échoué : impossible d’enregistrer les données.');
        go('finance');
        setTimeout(()=>alert('✅ Fonds réceptionné. La Caisse a été créditée immédiatement et le solde a été actualisé.'),0);
      }catch(e){console.error('Development reception error',e);alert('Erreur lors de la réception du fonds : '+(e.message||e));}
    };
    save();
  }catch(e){console.error('V1.3.6 finance patch error',e)}
})();


/* ===== V1.3.7 — FINANCE : tableaux de saisie + graphiques réels, sans modifier la structure générale ===== */
(function(){
  try{
    const nF=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
    const eg0=v=>{const ce=typeof curEgl==='function'?curEgl():'';return !v||!ce||norm(String(v))===norm(String(ce))};
    const ownF=a=>Array.isArray(a)?a.filter(x=>!x.egl||!curEgl()||norm(String(x.egl))===norm(String(curEgl()))):[];
    const escF=v=>typeof esc==='function'?esc(v==null?'':String(v)):String(v==null?'':v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

    function financeEntryPanel(){
      const canAdd=canAct('finance','add'),canEdit=canAct('finance','edit'),canDel=canAct('finance','delete');
      const entries=ownF(db.entrees||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
      return `<div class="card">
        <div class="row"><div><h3>Entrées — dîmes, offrandes et autres</h3><p class="mut">Saisissez ici les recettes réelles. La devise et le compte source sont conservés séparément (USD / CDF).</p></div>${canAdd?'<button class=pri onclick="frm(\'finance\')">+ Ajouter une entrée</button>':''}</div>
        ${DEV.map(dev=>{
          const L=entries.filter(x=>(x.dev||DEV[0])===dev);
          return `<div class="card" style="margin-top:10px"><div class="row"><h4>💵 Entrées ${escF(dev)}</h4>${canAdd?'<button onclick="frm(\'finance\')">+ Ajouter</button>':''}</div>
            ${L.length?`<div class=tw><table><tr><th>Date</th><th>Membre</th><th>Nature</th><th>Montant</th><th>Source</th><th>Actions</th></tr>${L.map(o=>`<tr><td>${escF(o.date)}</td><td>${escF(o.pers)}</td><td>${escF(o.type)}</td><td><b>${fmt(nF(o.montant))} ${escF(dev)}</b></td><td>${escF(o.src||'Caisse')}</td><td>${canEdit?`<button onclick="frm('finance','${o.id}')">✎</button>`:''} ${canDel?`<button class=ko onclick="del('entrees','${o.id}')">🗑</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune entrée enregistrée pour cette devise.</p>'}
          </div>`;
        }).join('')}
      </div>`;
    }

    function financeLineChart(dev){
      const ms=[0,1,2,3,4,5].map(i=>{const d=new Date(new Date().getFullYear(),new Date().getMonth()-5+i,1);return {k:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),l:MN[d.getMonth()]}});
      const rows=mv().filter(x=>x.dev===dev); const E=ms.map(m=>rows.filter(x=>x.s==='E'&&x.d.slice(0,7)===m.k).reduce((a,x)=>a+nF(x.m),0)); const S=ms.map(m=>rows.filter(x=>x.s==='S'&&x.d.slice(0,7)===m.k).reduce((a,x)=>a+nF(x.m),0));
      const max=Math.max(1,...E,...S), W=760,H=250, left=48,right=16,top=20,bottom=42,iw=W-left-right,ih=H-top-bottom;
      const pts=a=>a.map((v,i)=>`${(left+(i/(ms.length-1))*iw).toFixed(1)},${(top+ih-(v/max)*ih).toFixed(1)}`).join(' ');
      const has=E.some(v=>v)||S.some(v=>v);
      return `<div class=card><h4>Courbe — Entrées / sorties ${escF(dev)}, 6 derniers mois</h4>${has?`<div style="overflow:auto"><svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:620px;height:250px;background:rgba(255,255,255,.22);border-radius:10px"><line x1="${left}" y1="${top+ih}" x2="${W-right}" y2="${top+ih}" stroke="currentColor" opacity=".35"/><line x1="${left}" y1="${top}" x2="${left}" y2="${top+ih}" stroke="currentColor" opacity=".25"/><polyline points="${pts(E)}" fill="none" stroke="var(--ok)" stroke-width="3"/><polyline points="${pts(S)}" fill="none" stroke="var(--ko)" stroke-width="3"/>${ms.map((m,i)=>`<text x="${left+(i/(ms.length-1))*iw}" y="${H-16}" text-anchor="middle" font-size="12" fill="currentColor">${m.l}</text>`).join('')}<text x="12" y="${top+10}" font-size="13" fill="currentColor">${fmt(max)}</text><text x="${left-4}" y="${top+ih+4}" text-anchor="end" font-size="13" fill="currentColor">0</text></svg></div><p class=mut><span class=lg1></span>Entrées &nbsp;&nbsp; <span class=lg2></span>Sorties</p>`:'<p class=mut>Aucune opération enregistrée sur les 6 derniers mois.</p>'}</div>`;
    }

    function financeChartsEnhanced(){
      const valid=['bar','pie','line']; let sel=(db.set.gt||[]).filter(x=>valid.includes(x)); if(!sel.length)sel=['bar'];
      const checks=valid.map(k=>`<label class=ck><input type=checkbox class=gt2 value=${k}${sel.includes(k)?' checked':''} onchange="setGTEnhanced('${k}')"> ${k==='bar'?'Barres':k==='pie'?'Camembert':'Courbe'}</label>`).join('');
      const render=sel.map(t=>DEV.map(d=>t==='bar'?chart(d,0):t==='pie'?chartPie(d,0):financeLineChart(d)).join('')).join('');
      return `<div class=card><div class=row><h3>📊 Graphiques financiers</h3><span class=mut>USD et CDF séparés — 6 derniers mois</span></div><div class=row>${checks}</div></div><div id=fgEnhanced>${render}</div>`;
    }
    window.setGTEnhanced=function(t){
      const valid=['bar','pie','line']; let sel=(db.set.gt||[]).filter(x=>valid.includes(x)); if(!sel.length)sel=['bar'];
      const i=sel.indexOf(t); if(i>=0){if(sel.length>1)sel.splice(i,1)}else sel.push(t); db.set.gt=sel; save();
      const box=$('fgEnhanced'); if(box)box.innerHTML=sel.map(k=>DEV.map(d=>k==='bar'?chart(d,0):k==='pie'?chartPie(d,0):financeLineChart(d)).join('')).join('');
    };

    V.finance=function(){
      try{
        const cards=`<div class=card><h2>💰 Finance</h2><p class=mut>Tableau financier complet — soldes, entrées, sorties, transferts, rapports et graphiques. USD et CDF sont séparés.</p><div class=grid>${DEV.map(d=>`<div class=card><h3>💵 ${esc(d)}</h3><p>Caisse : <b>${fmt(accountBal(d,'caisse'))} ${esc(d)}</b></p><p>Banque : <b>${fmt(accountBal(d,'banque'))} ${esc(d)}</b></p><p>Camp meeting : <b>${fmt(accountBal(d,'camp'))} ${esc(d)}</b></p><p>École du Sabbat : <b>${fmt(accountBal(d,'ecole'))} ${esc(d)}</b></p><p>Développement : <b>${fmt(accountBal(d,'developpement'))} ${esc(d)}</b></p><p><strong>Trésorerie totale : ${fmt(treasuryTotal131(d))} ${esc(d)}</strong></p></div>`).join('')}</div></div>`;
        const pending=(db.developpement?.transferts||[]).filter(x=>x&&x.st==='Envoyé'&&(!x.egl||eg0(x.egl)||String(x.egl).trim().toLowerCase()===String(curEgl()||'').trim().toLowerCase()));
        const pendingBox=isT()?`<div class=card><h3>📥 Fonds Développement à réceptionner</h3>${pending.length?pending.map(x=>`<div class=ev><b>${fmt(x.montant)} ${esc(x.dev)}</b> — ${esc(x.motif)}</div><p class=mut>Responsable : ${esc(x.responsable)} · Date : ${esc(x.date)}</p><button class=ok onclick="developpementReceive('${x.id}')">✓ Réceptionner le fonds</button>`).join(''):'<p class=mut>Aucun fonds Développement en attente de réception.</p>'}</div>`:'';
        let entries=''; try{entries=typeof financeEntryPanel==='function'?financeEntryPanel():''}catch(e){console.warn(e)}
        let transfers=''; try{transfers=typeof trBox==='function'?trBox():''}catch(e){console.warn(e)}
        let graphs=''; /* V1.70 : courbe et répartitions entrées/sorties retirées de Finance (demande utilisateur) */
        let reports=''; try{reports=typeof repBoth==='function'?repBoth('all'):''}catch(e){console.warn(e)}
        const outs=(()=>{const L=own(db.sorties||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));const rows=L.length?L.map(o=>`<tr><td>${esc(o.date||'')}</td><td>${esc(o.ref||'—')}</td><td>${esc(o.benef||'—')}</td><td>${esc(o.motif||'—')}</td><td><b>${fmt(nF(o.montant))} ${esc(o.dev||'')}</b></td><td>${esc(o.st||'—')}</td><td>${esc(o.payeur||'—')}</td><td>${esc(o.pas||'—')}</td></tr>`).join(''):'<tr><td colspan=8><span class=mut>Aucune sortie enregistrée.</span></td></tr>';return `<div class=card><div class=row><h3>💸 Tableau des sorties / dépenses</h3>${canAct('sorties','add')?'<button class=pri onclick="frmS()">+ Ajouter une sortie</button>':''}</div><div class=tw><table><tr><th>Date</th><th>Référence</th><th>Bénéficiaire</th><th>Motif</th><th>Montant</th><th>État</th><th>Trésorier</th><th>Pasteur</th></tr>${rows}</table></div></div>`})()
        const opTable=(()=>{const L=mv().slice().sort((a,b)=>(b.d||'').localeCompare(a.d||''));const rows=L.length?L.map(x=>`<tr><td>${esc(x.d||'')}</td><td>${esc(x.lb||'')}</td><td>${x.s==='E'?fmt(x.m):''}</td><td>${x.s==='S'?fmt(x.m):''}</td><td>${fmt(x.s==='E'?x.m:-x.m)}</td><td>${esc(x.dev||'')}</td><td>${esc(x.pay||'—')}</td><td>${esc(x.app||'—')}</td></tr>`).join(''):'<tr><td colspan=8><span class=mut>Aucune opération financière enregistrée.</span></td></tr>';return `<div class=card><h3>📋 Tableau général de la finance</h3><div class=tw><table><tr><th>Date</th><th>Libellé</th><th>Entrées</th><th>Sorties</th><th>Variation</th><th>Devise</th><th>Payée par</th><th>Approuvée par</th></tr>${rows}</table></div></div>`})()
        return cards+pendingBox+entries+outs+transfers+opTable+graphs+reports;
      }catch(e){console.error('Finance render error',e);return `<div class=card><h2>💰 Finance</h2><p class=mut>Erreur d’affichage isolée : ${esc(e.message||e)}</p><button class=pri onclick="go('finance')">↻ Réessayer</button></div>`}
    };
    P.finance=()=>{};
    save();
  }catch(e){console.error('V1.3.7 Finance patch error',e)}
})();

window.__buildFinanceDevelopment='V1.3-FINANCE-DEVELOPPEMENT-FINAL';

/* =========================================================
   GESTION DU COURRIER — module intégré Gegiss
   Stockage local structuré en tables pour prototype autonome.
   Le schéma est prévu pour être migré vers MySQL/API sans changer
   les circuits métier.
   ========================================================= */
(function(){
  try{
    const cwTables=[
      'courrier_directions','courrier_directeurs','courrier_secretaires','courriers',
      'courrier_circuits','courrier_instructions','courrier_reponses','courrier_corrections',
      'courrier_transferts','courrier_pieces_jointes','courrier_validations','courrier_envois',
      'courrier_representations','courrier_archives','courrier_historique','courrier_notifications'
    ];
    db.courrier=db.courrier||{};
    cwTables.forEach(k=>{if(!Array.isArray(db.courrier[k]))db.courrier[k]=[]});
    db.courrier.seq=db.courrier.seq||1;

    const CW_STATUS=[
      'BROUILLON','ENREGISTRE','TRANSMIS','RECU','LU','INSTRUCTION_DONNEE',
      'EN_PREPARATION','REPONSE_SOUMISE','A_VALIDER','CORRECTION_DEMANDEE',
      'EN_CORRECTION','REPONSE_RESOUMISE','VALIDE','REFUSE','PRET_A_ENVOYER',
      'ENVOYE','ACCUSÉ_RECEPTION','EN_REPRESENTATION','REPRESENTATION_ACCEPTEE',
      'REPRESENTATION_REFUSEE','REPRESENTATION_TERMINEE','ARCHIVE','CLOTURE'
    ];
    const CW_LABEL={
      BROUILLON:'Brouillon',ENREGISTRE:'Enregistré',TRANSMIS:'Transmis',RECU:'Reçu',
      LU:'Lu',INSTRUCTION_DONNEE:'Instruction donnée',EN_PREPARATION:'En préparation',
      REPONSE_SOUMISE:'Réponse soumise',A_VALIDER:'À valider',
      CORRECTION_DEMANDEE:'Correction demandée',EN_CORRECTION:'En correction',
      REPONSE_RESOUMISE:'Réponse resoumise',VALIDE:'Validé',REFUSE:'Refusé',
      PRET_A_ENVOYER:'Prêt à envoyer',ENVOYE:'Envoyé',ACCUSÉ_RECEPTION:'Accusé réception',
      EN_REPRESENTATION:'En représentation',REPRESENTATION_ACCEPTEE:'Représentation acceptée',
      REPRESENTATION_REFUSEE:'Représentation refusée',REPRESENTATION_TERMINEE:'Représentation terminée',
      ARCHIVE:'Archivé',CLOTURE:'Clôturé'
    };
    const cw=()=>db.courrier;
    const cwid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const cwRef=()=>{const y=new Date().getFullYear(),n=String(cw().seq++).padStart(5,'0');return 'COR-'+y+'-'+n};
    const cwNow=()=>new Date().toISOString();
    const cwDate=x=>x?new Date(x).toLocaleString('fr-FR'):'—';
    const cwEsc=x=>esc(x);
    const cwUser=()=>me?me.nom:'Système';
    const cwChurch=()=>curEgl();

    function cwLog(courrierId,action,oldSt,newSt,description){
      cw().courrier_historique.unshift({id:cwid(),courrier_id:courrierId,user_id:me?.id||'',action,ancien_statut:oldSt||'',nouveau_statut:newSt||'',description:description||'',date_action:cwNow(),adresse_ip:''});
    }
    function cwSetStatus(id,st,action,description){
      const x=cw().courriers.find(a=>a.id===id);if(!x)return false;
      const old=x.statut;x.statut=st;x.updated_at=cwNow();cwLog(id,action||st,old,st,description||'');
      return true;
    }
    function cwCan(a){
      if(!me)return false;
      if(me.role==='admin')return true;
      const u=(me.courrierRights||[]);
      const map={view:'consulter',add:'ajouter',edit:'modifier',delete:'supprimer',receive:'recevoir',transfer:'transférer',instruction:'donner_instruction',prepare:'preparer_reponse',correct:'demander_correction',validate:'valider',refuse:'refuser',send:'envoyer',archive:'archiver',represent:'representation',history:'voir_historique',all:'voir_tous'};
      return !!u.includes(map[a]||a) || (a==='view' && can('courrier'));
    }
    function cwSeedRights(){(db.users||[]).forEach(u=>{if(!Array.isArray(u.courrierRights))u.courrierRights=[]})} /* aucun droit courrier par rôle */
    cwSeedRights();

    function cwDirections(){
      return cw().courrier_directions.filter(x=>x.statut!=='INACTIF').sort((a,b)=>a.nom.localeCompare(b.nom));
    }
    function cwDirecteurs(dirId){
      return cw().courrier_directeurs.filter(x=>x.direction_id===dirId&&x.statut!=='INACTIF');
    }
    function cwSecretaires(dirId,dirUser){
      return cw().courrier_secretaires.filter(x=>(!dirId||x.direction_id===dirId)&&(!dirUser||x.directeur_id===dirUser)&&x.statut!=='INACTIF');
    }
    function cwDirectionName(id){return cw().courrier_directions.find(x=>x.id===id)?.nom||'—'}
    function cwDirectorName(id){return cw().courrier_directeurs.find(x=>x.id===id)?.nom||db.users.find(u=>u.id===id)?.nom||'—'}
    function cwSecretaryName(id){return cw().courrier_secretaires.find(x=>x.id===id)?.nom||db.users.find(u=>u.id===id)?.nom||'—'}
    function cwTypeLabel(t){return ({EXTERNE_ENTRANT:'Externe entrant',INTERNE:'Interne',EXTERNE_SORTANT:'Externe sortant',REPRESENTATION:'Représentation'})[t]||t}
    function cwPriority(p){return `<span class="cw-status cw-pri-${cwEsc(p)}">${cwEsc(p||'Normale')}</span>`}
    function cwScope(L){
      const eg=cwChurch();
      return L.filter(x=>!x.eglise||!eg||norm(x.eglise)===norm(eg));
    }

    /* Vue principale */
    V.courrier=function(){
      if(!cwCan('view'))return `<div class=card><h2>📬 Gestion du courrier</h2><p class=err>Vous n'avez pas le droit de consulter ce module.</p></div>`;
      const L=cwScope(cw().courriers),c=n=>L.filter(x=>x.statut===n).length;
      const pending=L.filter(x=>['TRANSMIS','RECU','INSTRUCTION_DONNEE','EN_PREPARATION','A_VALIDER','CORRECTION_DEMANDEE','EN_CORRECTION','EN_REPRESENTATION'].includes(x.statut)).length;
      return `<div class=hero><div><h2>📬 Gestion du courrier</h2><small>Réception, transmission, instruction, réponse, validation, représentation et archivage.</small></div><div class=clk>${L.length}<br><small>courrier(s)</small></div></div>
      <div class=cw-kpis>
        <div class=cw-kpi onclick="cwList('EXTERNE_ENTRANT')">📥 <b>${L.filter(x=>x.type_courrier==='EXTERNE_ENTRANT').length}</b>Entrants</div>
        <div class=cw-kpi onclick="cwList('INTERNE')">🔄 <b>${L.filter(x=>x.type_courrier==='INTERNE').length}</b>Internes</div>
        <div class=cw-kpi onclick="cwList('EXTERNE_SORTANT')">📤 <b>${L.filter(x=>x.type_courrier==='EXTERNE_SORTANT').length}</b>Sortants</div>
        <div class=cw-kpi onclick="cwList('A_TRAITER')">⏳ <b>${pending}</b>À traiter</div>
        <div class=cw-kpi onclick="cwList('A_VALIDER')">✍️ <b>${c('A_VALIDER')}</b>À valider</div>
        <div class=cw-kpi onclick="cwList('CORRECTION_DEMANDEE')">⚠️ <b>${c('CORRECTION_DEMANDEE')}</b>Corrections</div>
        <div class=cw-kpi onclick="cwList('EN_REPRESENTATION')">🤝 <b>${c('EN_REPRESENTATION')+c('REPRESENTATION_ACCEPTEE')}</b>Représentations</div>
        <div class=cw-kpi onclick="cwList('ARCHIVE')">📁 <b>${c('ARCHIVE')}</b>Archives</div>
      </div>
      <div class=card style="border-left:4px solid #1d4f7a"><div class=row><div><h3>🔐 Circuit officiel Fédération ↔ Union</h3><small class=mut>Réception, numérotation, orientation, missions avec délais, validation, expédition et archives — droits vérifiés par le serveur.</small></div><button class=pri onclick="window.crc&&crc.open()">Ouvrir le circuit officiel</button></div></div>
      <div class=card><div class=row><h3>📨 Actions</h3><div class=cw-actions>
        ${cwCan('add')?'<button class=pri onclick="cwForm()">+ Nouveau courrier</button>':''}
        <button onclick="cwList('ALL')">🔎 Rechercher</button>
        <button onclick="cwMy()">⏳ Mes courriers à traiter</button>
        <button onclick="cwReports()">📊 Rapports</button>
        ${(me.role==='admin'||GL(['courrier'],'edit'))?'<button onclick="cwSettings()">⚙️ Paramètres courrier</button>':''}
      </div></div></div>
      ${cwListHtml(L.slice().sort((a,b)=>(b.updated_at||'').localeCompare(a.updated_at||'')).slice(0,10),'Derniers courriers')}
      ${cwCan('history')?`<div class=card><h3>🕘 Dernières actions</h3>${cw().courrier_historique.slice(0,8).map(h=>`<div class=ev><small>${cwDate(h.date_action)}</small><span><b>${cwEsc(h.action)}</b> — ${cwEsc(h.description||'')} <small class=mut>(${cwEsc(h.user_id||'')})</small></span></div>`).join('')||'<p class=mut>Aucune action.</p>'}</div>`:''}`;
    };

    function cwListHtml(L,title){
      return `<div class=card><div class=row><h3>${title||'Courriers'}</h3><small class=mut>${L.length} résultat(s)</small></div><div class=tw><table><tr><th>Référence</th><th>Date</th><th>Type</th><th>Expéditeur</th><th>Objet</th><th>Destinataire</th><th>Priorité</th><th>Statut</th><th></th></tr>
      ${L.length?L.map(x=>`<tr><td><b>${cwEsc(x.reference)}</b></td><td>${cwEsc(x.date_reception||x.date_document||'—')}</td><td>${cwEsc(cwTypeLabel(x.type_courrier))}</td><td>${cwEsc(x.expediteur_nom||'—')}</td><td>${cwEsc(x.objet||'—')}</td><td>${cwEsc(x.destinataire_nom||cwDirectorName(x.directeur_destinataire_id))}</td><td>${cwPriority(x.priorite)}</td><td><span class=cw-status>${cwEsc(CW_LABEL[x.statut]||x.statut)}</span></td><td><button onclick="cwOpen('${x.id}')">Voir</button></td></tr>`).join(''):'<tr><td colspan=9 class=mut>Aucun courrier trouvé.</td></tr>'}</table></div></div>`;
    }
    window.cwList=function(filter){
      if(!cwCan('view'))return denyAction('courrier','view');
      let L=cwScope(cw().courriers);
      if(filter==='A_TRAITER')L=L.filter(x=>['TRANSMIS','RECU','INSTRUCTION_DONNEE','EN_PREPARATION','A_VALIDER','CORRECTION_DEMANDEE','EN_CORRECTION','EN_REPRESENTATION'].includes(x.statut));
      else if(filter==='ALL'){}
      else if(filter==='ARCHIVE')L=L.filter(x=>['ARCHIVE','CLOTURE'].includes(x.statut));
      else if(filter==='A_VALIDER')L=L.filter(x=>x.statut==='A_VALIDER');
      else if(filter)L=L.filter(x=>x.type_courrier===filter);
      $('main').innerHTML=`<div class=card><div class=row><h2>🔎 Courriers</h2><button onclick="go('courrier')">← Retour</button></div>
      <div class=cw-grid><div><label>Recherche</label><input id=cw_q placeholder="Référence, objet, expéditeur…"></div><div><label>Statut</label><select id=cw_st><option value="">Tous</option>${CW_STATUS.map(s=>`<option value="${s}">${CW_LABEL[s]}</option>`).join('')}</select></div><div><label>Priorité</label><select id=cw_pr><option value="">Toutes</option><option>Urgente</option><option>Haute</option><option>Normale</option><option>Basse</option></select></div></div></div><div id=cwRes></div>`;
      const render=()=>{let q=norm($('cw_q').value),st=$('cw_st').value,pr=$('cw_pr').value;let X=L.filter(x=>(!q||norm([x.reference,x.objet,x.expediteur_nom,x.expediteur_organisation,x.numero_officiel].join(' ')).includes(q))&&(!st||x.statut===st)&&(!pr||x.priorite===pr));$('cwRes').innerHTML=cwListHtml(X,'Résultats')};
      $('cw_q').oninput=render;$('cw_st').onchange=render;$('cw_pr').onchange=render;render();
    };
    window.cwMy=function(){
      let L=cwScope(cw().courriers);
      const n=me?.nom||'';
      L=L.filter(x=>[x.destinataire_nom,x.secretaire_destinataire_id,x.directeur_destinataire_id,x.cree_par].some(v=>norm(v)===norm(n)||v===me?.id));
      cwListHtml;
      $('main').innerHTML=`<div class=card><div class=row><h2>⏳ Mes courriers à traiter</h2><button onclick="go('courrier')">← Retour</button></div>${cwListHtml(L,'Mes courriers')}</div>`;
    };

    window.cwForm=function(){
      if(!cwCan('add'))return denyAction('courrier','add');
      const dirs=cwDirections();
      $('main').innerHTML=`<div class=card><h2>📨 Nouveau courrier</h2>
      <div class=cw-note>La référence est générée automatiquement. Le statut ne peut pas être modifié manuellement : il évolue uniquement par les actions autorisées.</div>
      <div class=cw-grid>
      <div><label>Type de courrier</label><select id=cw_type><option value=EXTERNE_ENTRANT>Externe entrant</option><option value=INTERNE>Interne</option><option value=EXTERNE_SORTANT>Externe sortant</option><option value=REPRESENTATION>Représentation</option></select></div>
      <div><label>Numéro officiel</label><input id=cw_num></div><div><label>Date du document</label><input type=date id=cw_date value="${today()}"></div><div><label>Date de réception</label><input type=date id=cw_rec value="${today()}"></div>
      <div><label>Expéditeur</label><input id=cw_exp placeholder="Nom de la personne / société"></div><div><label>Organisation</label><input id=cw_org></div>
      <div><label>Objet</label><input id=cw_obj required></div><div><label>Priorité</label><select id=cw_pr><option>Normale</option><option>Haute</option><option>Urgente</option><option>Basse</option></select></div>
      <div><label>Confidentialité</label><select id=cw_conf><option>Normale</option><option>Confidentiel</option><option>Très confidentiel</option></select></div>
      <div><label>Direction destinataire</label><select id=cw_dir><option value="">— Choisir —</option>${dirs.map(d=>`<option value="${d.id}">${cwEsc(d.nom)}</option>`).join('')}</select></div>
      <div><label>Directeur destinataire</label><select id=cw_dirct><option value="">— Choisir —</option></select></div>
      <div><label>Secrétaire destinataire</label><select id=cw_sec><option value="">— Choisir —</option></select></div>
      </div>
      <label>Description / contenu</label><textarea id=cw_desc></textarea>
      <label>Pièce jointe</label><input type=file id=cw_file accept="*/*"><p class=mut><small>Compatible mobile : choisissez un fichier depuis le téléphone ou l'appareil photo si le navigateur le propose.</small></p>
      <div class=cw-actions><button class=pri onclick="cwSaveNew(false)">💾 Enregistrer</button><button class=ok onclick="cwSaveNew(true)">📤 Enregistrer et transmettre</button><button onclick="go('courrier')">Annuler</button></div></div>`;
      $('cw_dir').onchange=()=>cwFillDest();
      $('cw_dirct').onchange=()=>cwFillSec();
    };
    function cwFillDest(){
      const d=$('cw_dir')?.value; if(!$('cw_dirct'))return;
      $('cw_dirct').innerHTML='<option value="">— Choisir —</option>'+cwDirecteurs(d).map(x=>`<option value="${x.id}">${cwEsc(x.nom)}</option>`).join('');
      cwFillSec();
    }
    function cwFillSec(){
      const d=$('cw_dir')?.value,dr=$('cw_dirct')?.value;
      if(!$('cw_sec'))return;
      $('cw_sec').innerHTML='<option value="">— Choisir —</option>'+cwSecretaires(d,dr).map(x=>`<option value="${x.id}">${cwEsc(x.nom)}</option>`).join('');
    }
    async function cwReadFile(el){
      const f=el?.files?.[0];if(!f)return null;
      if(f.size>15*1024*1024)throw new Error('Pièce jointe trop volumineuse (15 Mo maximum dans cette version locale).');
      return new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok({nom:f.name,type:f.type,taille:f.size,data:r.result});r.onerror=()=>ko(new Error('Lecture du fichier impossible.'));r.readAsDataURL(f)});
    }
    window.cwSaveNew=async function(transmit){
      if(!cwCan('add'))return denyAction('courrier','add');
      const obj=$('cw_obj').value.trim();if(!obj)return alert('Indiquez l’objet du courrier.');
      try{
        const id=cwid(),x={id,eglise:cwChurch(),reference:cwRef(),numero_officiel:$('cw_num').value.trim(),type_courrier:$('cw_type').value,sous_type:'',objet:obj,description:$('cw_desc').value.trim(),expediteur_nom:$('cw_exp').value.trim(),expediteur_organisation:$('cw_org').value.trim(),expediteur_email:'',expediteur_telephone:'',destinataire_nom:cwDirectorName($('cw_dirct').value),destinataire_organisation:cwDirectionName($('cw_dir').value),date_document:$('cw_date').value,date_reception:$('cw_rec').value,date_limite:'',priorite:$('cw_pr').value,confidentialite:$('cw_conf').value,direction_destinataire_id:$('cw_dir').value,directeur_destinataire_id:$('cw_dirct').value,secretaire_destinataire_id:$('cw_sec').value,statut:'ENREGISTRE',cree_par:me?.id||'',created_at:cwNow(),updated_at:cwNow()};
        cw().courriers.unshift(x);cwLog(id,'ENREGISTRE','',x.statut,'Courrier enregistré par '+cwUser());
        const f=await cwReadFile($('cw_file'));if(f)cw().courrier_pieces_jointes.push({id:cwid(),courrier_id:id,reponse_id:'',nom_fichier:f.nom,type_fichier:f.type,taille:f.taille,chemin:f.data,ajoute_par:me?.id||'',date_ajout:cwNow()});
        if(transmit)cwTransmit(id);save();toast('📬','Courrier enregistré',x.reference+' — '+x.objet,()=>cwOpen(id));cwOpen(id);
      }catch(e){alert(e.message||e)}
    };
    window.cwTransmit=function(id){
      if(!cwCan('transfer'))return denyAction('courrier','transfer');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      if(!x.directeur_destinataire_id&&!x.destinataire_nom)return alert('Désignez un directeur destinataire avant la transmission.');
      cwSetStatus(id,'TRANSMIS','TRANSMIS','Transmis au directeur destinataire : '+cwDirectorName(x.directeur_destinataire_id));
      cw().courrier_circuits.push({id:cwid(),courrier_id:id,numero_etape:1,type_acteur:'DIRECTEUR',acteur_id:x.directeur_destinataire_id,action_attendue:'Lire et donner instruction',statut:'EN_ATTENTE',date_entree:cwNow(),date_traitement:'',date_limite:'',commentaire:''});
      save();cwOpen(id);
    };

    window.cwOpen=function(id){
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const hist=cw().courrier_historique.filter(h=>h.courrier_id===id).sort((a,b)=>new Date(a.date_action)-new Date(b.date_action));
      const files=cw().courrier_pieces_jointes.filter(f=>f.courrier_id===id);
      const rep=cw().courrier_reponses.filter(r=>r.courrier_id===id).sort((a,b)=>a.version-b.version);
      const cor=cw().courrier_corrections.filter(r=>r.courrier_id===id);
      const vr=cw().courrier_validations.filter(r=>r.courrier_id===id);
      const repr=cw().courrier_representations.filter(r=>r.courrier_id===id);
      let actions='';
      if(x.statut==='ENREGISTRE'&&cwCan('transfer'))actions+='<button class=pri onclick="cwTransmit(\''+id+'\')">📤 Transmettre au directeur</button>';
      if(['TRANSMIS','RECU','LU'].includes(x.statut)&&cwCan('instruction'))actions+='<button class=pri onclick="cwInstruction(\''+id+'\')">📝 Donner instruction</button>';
      if(['INSTRUCTION_DONNEE','EN_PREPARATION','CORRECTION_DEMANDEE','EN_CORRECTION','REPONSE_RESOUMISE'].includes(x.statut)&&cwCan('prepare'))actions+='<button class=pri onclick="cwResponse(\''+id+'\')">✍️ Préparer / modifier la réponse</button>';
      if(x.statut==='A_VALIDER'&&cwCan('validate'))actions+='<button class=ok onclick="cwValidate(\''+id+'\',\'VALIDE\')">✅ VALIDER</button><button class=pri onclick="cwCorrection(\''+id+'\')">⚠️ DEMANDER CORRECTION</button><button class=ko onclick="cwValidate(\''+id+'\',\'REFUSE\')">❌ REFUSER</button>';
      if(x.statut==='VALIDE'&&cwCan('send'))actions+='<button class=pri onclick="cwSend(\''+id+'\')">📤 Envoyer</button>';
      if(x.statut==='EN_REPRESENTATION'&&cwCan('represent'))actions+='<button class=ok onclick="cwRepresentationDecision(\''+id+'\',true)">🤝 Accepter la mission</button><button class=ko onclick="cwRepresentationDecision(\''+id+'\',false)">Refuser</button>';
      if(['VALIDE','ENVOYE','ACCUSÉ_RECEPTION','REPRESENTATION_TERMINEE'].includes(x.statut)&&cwCan('archive'))actions+='<button onclick="cwArchive(\''+id+'\')">📁 Archiver</button>';
      if(['TRANSMIS','RECU'].includes(x.statut)&&cwCan('receive'))actions+='<button onclick="cwReceive(\''+id+'\')">📥 Réceptionner</button>';
      if(['TRANSMIS','RECU','LU'].includes(x.statut)&&cwCan('represent'))actions+='<button onclick="cwRepresentation(\''+id+'\')">🤝 Désigner un représentant</button>';
      $('main').innerHTML=`<div class=card><div class=row><h2>📬 ${cwEsc(x.reference)}</h2><button onclick="go('courrier')">← Retour</button></div>
      <p><span class=cw-status>${cwEsc(CW_LABEL[x.statut]||x.statut)}</span> ${cwPriority(x.priorite)} · <span class=tag>${cwEsc(cwTypeLabel(x.type_courrier))}</span></p>
      <div class=cw-grid><div class=cw-section><b>Expéditeur</b><p>${cwEsc(x.expediteur_nom||'—')}<br><small>${cwEsc(x.expediteur_organisation||'')}</small></p></div><div class=cw-section><b>Objet</b><p>${cwEsc(x.objet)}</p></div><div class=cw-section><b>Destination</b><p>${cwEsc(cwDirectionName(x.direction_destinataire_id))}<br>Directeur : ${cwEsc(cwDirectorName(x.directeur_destinataire_id))}<br>Secrétaire : ${cwEsc(cwSecretaryName(x.secretaire_destinataire_id))}</p></div></div>
      <div class=card><h3>📄 Document</h3><p>${cwEsc(x.description||'Aucune description.')}</p>${files.length?files.map(f=>`<div class=chip>📎 ${cwEsc(f.nom_fichier)} · ${Math.round(f.taille/1024)} Ko <button onclick="cwDownload('${f.id}')">⬇</button></div>`).join(''):'<p class=mut>Aucune pièce jointe.</p>'}</div>
      ${cwResponseHtml(x,rep,cor)}
      ${repr.length?`<div class=card><h3>🤝 Représentation</h3>${repr.map(r=>`<p><b>Responsable dossier :</b> ${cwEsc(cwDirectorName(r.directeur_responsable_id))}<br><b>Représentant :</b> ${cwEsc(cwDirectorName(r.directeur_representant_id))}<br><b>Mission :</b> ${cwEsc(r.mission)}<br><b>État :</b> ${cwEsc(CW_LABEL[r.statut]||r.statut)}</p>`).join('')}</div>`:''}
      <div class=card><h3>⚙️ Actions</h3><div class=cw-actions>${actions||'<span class=mut>Aucune action disponible pour votre rôle et l’état actuel.</span>'}</div></div>
      ${cwCan('history')?`<div class=card><h3>🕘 Historique chronologique</h3><div class=cw-timeline>${hist.map(h=>`<div class=cw-tl><b>${cwEsc(h.action)}</b> · ${cwDate(h.date_action)}<br><small>${cwEsc(h.description||'')} ${h.nouveau_statut?`— ${cwEsc(CW_LABEL[h.nouveau_statut]||h.nouveau_statut)}`:''}</small></div>`).join('')||'<p class=mut>Aucun historique.</p>'}</div></div>`:''}
      </div>`;
    };
    function cwResponseHtml(x,rep,cor){
      return `<div class=card><h3>✍️ Réponse</h3>${rep.length?rep.map(r=>`<div class=cw-section style="margin:6px 0"><b>Version V${r.version}</b> · ${cwDate(r.date_creation)} · ${cwEsc(r.statut)}<p>${cwEsc(r.contenu||'')}</p></div>`).join(''):'<p class=mut>Aucune réponse préparée.</p>'}${cor.length?`<div class=cw-note><b>Corrections demandées</b>${cor.map(c=>`<p>${cwEsc(c.commentaire)} <small>(${cwDate(c.date_demande)})</small></p>`).join('')}</div>`:''}</div>`;
    }
    window.cwReceive=function(id){
      if(!cwCan('receive'))return denyAction('courrier','receive');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      cwSetStatus(id,'RECU','RECEPTION','Courrier réceptionné par '+cwUser());save();cwOpen(id);
    };
    window.cwInstruction=function(id){
      if(!cwCan('instruction'))return denyAction('courrier','instruction');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const txt=prompt('Instruction stricte du directeur au secrétaire :','');if(!txt)return;
      cw().courrier_instructions.push({id:cwid(),courrier_id:id,directeur_id:x.directeur_destinataire_id,secretaire_id:x.secretaire_destinataire_id,instruction:txt,priorite:'Normale',obligatoire:true,date_instruction:cwNow(),statut:'EN_ATTENTE'});
      cwSetStatus(id,'INSTRUCTION_DONNEE','INSTRUCTION_DONNEE','Instruction donnée au secrétaire : '+txt);
      save();cwOpen(id);
    };
    window.cwResponse=function(id){
      if(!cwCan('prepare'))return denyAction('courrier','prepare');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const old=cw().courrier_reponses.filter(r=>r.courrier_id===id);const ver=old.length?Math.max(...old.map(r=>r.version))+1:1;
      $('main').innerHTML=`<div class=card><h2>✍️ Préparer la réponse — ${cwEsc(x.reference)}</h2>
      <div class=cw-note><b>Règle :</b> le secrétaire prépare la réponse, mais ne peut jamais la valider ni l'envoyer à la place du directeur.</div>
      <p><b>Instruction :</b> ${cwEsc(cw().courrier_instructions.filter(i=>i.courrier_id===id).slice(-1)[0]?.instruction||'Aucune instruction')}</p>
      <label>Version</label><input value="V${ver}" disabled><label>Réponse</label><textarea id=cw_rep rows=10></textarea>
      <label>Pièce jointe de la réponse</label><input type=file id=cw_repfile>
      <div class=cw-actions><button class=pri onclick="cwSaveResponse('${id}',${ver})">📨 Soumettre au directeur</button><button onclick="cwOpen('${id}')">Annuler</button></div></div>`;
    };
    window.cwSaveResponse=async function(id,ver){
      if(!cwCan('prepare'))return denyAction('courrier','prepare');
      const txt=$('cw_rep').value.trim();if(!txt)return alert('Rédigez la réponse.');
      cw().courrier_reponses.push({id:cwid(),courrier_id:id,auteur_id:me?.id||'',version:ver,contenu:txt,fichier:'',statut:'SOUMISE',date_creation:cwNow(),date_soumission:cwNow(),date_validation:'',valide_par:''});
      cwSetStatus(id,ver>1?'REPONSE_RESOUMISE':'REPONSE_SOUMISE','REPONSE_SOUMISE','Réponse V'+ver+' soumise au directeur');
      cwSetStatus(id,'A_VALIDER','A_VALIDER','Réponse V'+ver+' en attente de validation du directeur');
      save();cwOpen(id);
    };
    window.cwValidate=function(id,decision){
      if(decision==='VALIDE'&&!cwCan('validate'))return denyAction('courrier','validate');
      if(decision==='REFUSE'&&!cwCan('refuse'))return denyAction('courrier','refuse');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const last=cw().courrier_reponses.filter(r=>r.courrier_id===id).slice(-1)[0];
      const com=prompt(decision==='VALIDE'?'Commentaire de validation (facultatif)':'Motif du refus :','')||'';
      cw().courrier_validations.push({id:cwid(),courrier_id:id,reponse_id:last?.id||'',directeur_id:x.directeur_destinataire_id,decision,commentaire:com,signature:'',date_validation:cwNow()});
      cwSetStatus(id,decision,'VALIDATION',decision==='VALIDE'?'Réponse validée par le directeur':'Courrier refusé : '+com);
      if(last){last.statut=decision==='VALIDE'?'VALIDEE':'REFUSEE';last.date_validation=cwNow();last.valide_par=me?.id||''}
      save();cwOpen(id);
    };
    window.cwCorrection=function(id){
      if(!cwCan('validate')&&!cwCan('correct'))return denyAction('courrier','correct');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const com=prompt('Indiquez précisément les corrections demandées :','');if(!com)return;
      const last=cw().courrier_reponses.filter(r=>r.courrier_id===id).slice(-1)[0];
      cw().courrier_corrections.push({id:cwid(),courrier_id:id,reponse_id:last?.id||'',directeur_id:x.directeur_destinataire_id,secretaire_id:x.secretaire_destinataire_id,commentaire:com,zone_concernee:'Réponse',statut:'OUVERTE',date_demande:cwNow(),date_correction:''});
      cwSetStatus(id,'CORRECTION_DEMANDEE','CORRECTION_DEMANDEE','Correction demandée : '+com);save();cwOpen(id);
    };
    window.cwSend=function(id){
      if(!cwCan('send'))return denyAction('courrier','send');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const dest=prompt('Destinataire / adresse d’envoi :',x.expediteur_nom||'');if(!dest)return;
      cw().courrier_envois.push({id:cwid(),courrier_id:id,destinataire:dest,adresse:dest,mode_envoi:'Courrier / e-mail',envoye_par:me?.id||'',date_envoi:cwNow(),preuve_envoi:'',commentaire:''});
      cwSetStatus(id,'ENVOYE','ENVOYE','Courrier envoyé par la réception : '+dest);save();cwOpen(id);
    };
    window.cwArchive=function(id){
      if(!cwCan('archive'))return denyAction('courrier','archive');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      cw().courrier_archives.push({id:cwid(),courrier_id:id,reference_archive:'ARC-'+x.reference,emplacement:'Archives courrier',date_archivage:cwNow(),archive_par:me?.id||'',copie_originale:true,observation:''});
      cwSetStatus(id,'ARCHIVE','ARCHIVE','Copie du courrier archivée');save();cwOpen(id);
    };
    window.cwDownload=function(pid){
      const f=cw().courrier_pieces_jointes.find(a=>a.id===pid);if(!f||!f.chemin)return alert('Pièce jointe indisponible.');
      const a=document.createElement('a');a.href=f.chemin;a.download=f.nom_fichier||'piece-jointe';document.body.appendChild(a);a.click();a.remove();
    };

    window.cwInstructionDirect=function(id){
      cwInstruction(id);
    };

    window.cwRepresentation=function(id){
      if(!cwCan('represent'))return denyAction('courrier','represent');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const dirs=cwDirecteurs(x.direction_destinataire_id).filter(d=>d.id!==x.directeur_destinataire_id);
      const names=dirs.map(d=>d.nom).join(', ');
      const who=prompt('Nom / ID du directeur représentant ('+names+') :','');if(!who)return;
      const rd=dirs.find(d=>norm(d.nom)===norm(who))||dirs.find(d=>norm(d.id)===norm(who));
      if(!rd)return alert('Directeur représentant introuvable dans les paramètres courrier.');
      const mission=prompt('Mission du représentant :','');if(!mission)return;
      cw().courrier_representations.push({id:cwid(),courrier_id:id,directeur_responsable_id:x.directeur_destinataire_id,directeur_representant_id:rd.id,mission,date_demande:cwNow(),date_acceptation:'',date_depart:'',date_retour:'',statut:'EN_REPRESENTATION',compte_rendu:'',piece_justificative:''});
      cwSetStatus(id,'EN_REPRESENTATION','REPRESENTATION','Le directeur responsable a désigné '+rd.nom+' comme représentant.');
      save();cwOpen(id);
    };
    window.cwRepresentationDecision=function(id,ok){
      if(!cwCan('represent'))return denyAction('courrier','represent');
      const x=cw().courriers.find(a=>a.id===id);if(!x)return;
      const r=cw().courrier_representations.filter(a=>a.courrier_id===id).slice(-1)[0];if(!r)return;
      r.statut=ok?'REPRESENTATION_ACCEPTEE':'REPRESENTATION_REFUSEE';r.date_acceptation=cwNow();
      cwSetStatus(id,ok?'REPRESENTATION_ACCEPTEE':'REPRESENTATION_REFUSEE','REPRESENTATION','Représentation '+(ok?'acceptée':'refusée')+' par '+cwUser());
      save();cwOpen(id);
    };

    window.cwReports=function(){
      const L=cwScope(cw().courriers),by=s=>L.filter(x=>x.statut===s).length;
      $('main').innerHTML=`<div class=card><div class=row><h2>📊 Rapports courrier</h2><button onclick="go('courrier')">← Retour</button></div>
      <div class=cw-grid><div class=cw-section><b>Total</b><div class=big>${L.length}</div></div><div class=cw-section><b>Validés</b><div class=big>${by('VALIDE')}</div></div><div class=cw-section><b>Envoyés</b><div class=big>${by('ENVOYE')}</div></div><div class=cw-section><b>Archivés</b><div class=big>${by('ARCHIVE')}</div></div></div>
      <h3>Par type</h3><div class=tw><table><tr><th>Type</th><th>Nombre</th></tr>${['EXTERNE_ENTRANT','INTERNE','EXTERNE_SORTANT','REPRESENTATION'].map(t=>`<tr><td>${cwTypeLabel(t)}</td><td>${L.filter(x=>x.type_courrier===t).length}</td></tr>`).join('')}</table></div>
      </div>`;
    };

    window.cwSettings=function(){
      if((me.role!=='admin'&&!GL(['courrier'],'edit')))return alert('Réservé à l’administrateur.');
      $('main').innerHTML=`<div class=card><div class=row><h2>⚙️ Paramètres courrier</h2><button onclick="go('courrier')">← Retour</button></div>
      <div class=cw-note>La structure est dynamique : vous pouvez créer autant de directions, directeurs et secrétaires que nécessaire.</div>
      <h3>🏢 Directions</h3><div class=cw-actions><button class=pri onclick="cwDirForm()">+ Direction</button></div><div class=tw><table><tr><th>Direction</th><th>Code</th><th>Directeurs</th><th>Secrétaires</th></tr>${cwDirections().map(d=>`<tr><td>${cwEsc(d.nom)}</td><td>${cwEsc(d.code||'')}</td><td>${cwDirecteurs(d.id).length}</td><td>${cwSecretaires(d.id).length}</td></tr>`).join('')||'<tr><td colspan=4 class=mut>Aucune direction.</td></tr>'}</table></div>
      <div class=card><h3>👤 Directeurs et secrétaires</h3><div class=cw-actions><button onclick="cwDirectorForm()">+ Directeur</button><button onclick="cwSecretaryForm()">+ Secrétaire</button></div><div class=tw><table><tr><th>Personne</th><th>Fonction</th><th>Direction</th><th>Responsable</th></tr>${cw().courrier_directeurs.map(d=>`<tr><td>${cwEsc(d.nom)}</td><td>Directeur</td><td>${cwEsc(cwDirectionName(d.direction_id))}</td><td>—</td></tr>`).join('')}${cw().courrier_secretaires.map(s=>`<tr><td>${cwEsc(s.nom)}</td><td>Secrétaire</td><td>${cwEsc(cwDirectionName(s.direction_id))}</td><td>${cwEsc(cwDirectorName(s.directeur_id))}</td></tr>`).join('')||''}</table></div></div>
      <div class=card><h3>🔑 Droits courrier</h3><p class=mut>Les droits peuvent être accordés par utilisateur. Les actions sensibles restent réservées aux utilisateurs autorisés.</p>${(db.users||[]).map(u=>`<div class=ev><b>${cwEsc(u.nom)}</b><span>${cwEsc(roleLabel(u.role))} · ${cwEsc((u.courrierRights||[]).join(', ')||'aucun droit courrier')}</span></div>`).join('')}</div></div>`;
    };
    window.cwDirForm=function(){
      const n=prompt('Nom de la direction :','Direction Générale');if(!n)return;
      const code=prompt('Code court :','DG')||'';
      cw().courrier_directions.push({id:cwid(),nom:n,code,description:'',directeur_principal_id:'',statut:'ACTIF',created_at:cwNow(),updated_at:cwNow()});
      save();cwSettings();
    };
    window.cwDirectorForm=function(){
      const ds=cwDirections();if(!ds.length)return alert('Créez d’abord une direction.');
      const n=prompt('Nom complet du directeur :','');if(!n)return;
      const list=ds.map((d,i)=>(i+1)+'. '+d.nom).join('\n');const k=prompt('Choisissez la direction :\n'+list,'1');const d=ds[+k-1];if(!d)return;
      cw().courrier_directeurs.push({id:cwid(),user_id:'',direction_id:d.id,nom:n,matricule:'',fonction:'Directeur',telephone:'',email:'',statut:'ACTIF',created_at:cwNow(),updated_at:cwNow()});
      save();cwSettings();
    };
    window.cwSecretaryForm=function(){
      const ds=cwDirections();if(!ds.length)return alert('Créez d’abord une direction.');
      const n=prompt('Nom complet du secrétaire :','');if(!n)return;
      const d=ds[0];const dr=cwDirecteurs(d.id);const k=prompt('Direction (numéro 1-'+ds.length+') :', '1');const dir=ds[+k-1]||d;
      const dl=cwDirecteurs(dir.id);const j=prompt('Directeur responsable (1-'+dl.length+') :','1');const direct=dl[+j-1];
      cw().courrier_secretaires.push({id:cwid(),user_id:'',directeur_id:direct?.id||'',direction_id:dir.id,nom:n,secretariat_principal:true,statut:'ACTIF',created_at:cwNow(),updated_at:cwNow()});
      save();cwSettings();
    };

    /* Trois circuits exacts, affichés comme règles de traitement. */
    
    window.cwCircuitsFed=function(fed){
      fed=((window.gFeds?gFeds():['ACO','MIKIN','UCO']).includes(fed)?fed:((typeof fedOfChurch==='function'?fedOfChurch(curEgl()):'')||(window.gFeds?gFeds():['ACO','MIKIN','UCO'])[0]||'ACO'));
      const churches=(typeof knownEglises==='function'?knownEglises():[]).filter(e=>((typeof fedOfChurch==='function'?fedOfChurch(e):'')||'ACO')===fed);
      $('main').innerHTML=`<div class=card>
        <h2>🔄 Circuit courrier — ${fed}</h2>
        <p class=mut>Administration ecclésiastique : <b>${fed}</b>. Ce circuit est affiché uniquement dans l'espace de la fédération actuellement connectée.</p>
        <div class=cw-section><h3>1. 📥 Courrier externe entrant</h3><p>Expéditeur → Réception → Enregistrement → Directeur responsable → Lecture → Instruction → Secrétaire → Réponse → Directeur → Validation → Réception → Envoi → Archivage → Clôture.</p></div>
        <div class=cw-section><h3>2. 🔄 Courrier interne</h3><p>Directeur X → Secrétaire X → Directeur Y → Lecture → Instructions → Secrétaire Y → Réponse → Directeur Y → Validation → Transmission → Archivage.</p></div>
        <div class=cw-section><h3>3. 🤝 Représentation</h3><p>Réception → Directeur responsable → Désignation du représentant → Acceptation → Mission → Compte rendu → Réception → Archivage → Clôture.</p></div>
        <div class=cw-section><h3>🏛️ Églises de ${fed}</h3><ul>${churches.length?churches.map(e=>`<li><b>${esc(e)}</b></li>`).join(''):'<li>Aucune église disponible dans cette fédération.</li>'}</ul></div>
        <button type="button" onclick="window.go('courrier')">📬 Gestion du courrier</button>
        <button type="button" onclick="window.adminQueryUI()">⬅️ Retour à Interroger la BDD</button>
      </div>`;
    };


window.FED_LABELS=window.FED_LABELS||{ACO:'ACO',MIKIN:'MIKIN',UCO:'UCO',ACOMIKIN:'ACO et MIKIN',ALL:'Toutes les fédérations'};

window.openFederalCourier=function(fed){fed=((window.gFeds?gFeds():['ACO','MIKIN','UCO']).includes(fed)?fed:(window._fedSession?.fed||(window.gFeds?gFeds():['ACO','MIKIN','UCO'])[0]||'ACO'));try{if(!fedCan('courrier','view'))return alert('Votre rôle fédéral n’a pas le droit « Circuit courrier ».');const fr=fedRespById(window._fedSession?.user);const eg=(window._fedSession?.churches||[])[0]||db.eg.nom||'';me={id:'fed-courier:'+String(window._fedSession?.user||Date.now()),nom:window._fedWho||fr?.nom||'Responsable fédéral',role:'federation',eglise:eg,perms:['courrier'],cwPoste:(fr&&fr.poste)||'',courrierRights:(fr&&fr.courrierRights&&fr.courrierRights.length?fr.courrierRights:['consulter','ajouter','modifier','recevoir','transférer','donner_instruction','preparer_reponse','demander_correction','valider','refuser','envoyer','archiver','representation','voir_historique'])};window._fedCourierMode=true;window._sessionClosed=false;$('root').innerHTML=`<header><h1>📬 Gestion du courrier</h1><span class=cn>${esc(FED_LABELS[fed]||fed)}</span>${String(me.cwPoste||'').startsWith('cw_')?'<button onclick=admExit()>🚪 Sortir</button>':'<button onclick=adminQueryUI()>↩ Retour à l’Espace fédéral</button>'}</header><main id=main></main>`;cur='courrier';$('main').innerHTML=V.courrier()}catch(e){console.error(e);$('main').innerHTML=`<div class=card><p class=err>Erreur d'ouverture : ${esc(e.message||e)}</p><button onclick=adminQueryUI()>← Retour</button></div>`}};

window.interrogerCircuitCourrier=function(fed){
  fed=((window.gFeds?gFeds():['ACO','MIKIN','UCO']).includes(fed)?fed:'');
  const label=fed||'Toutes les fédérations';
  const badge=fed?`<span class=tag>${esc(fed)}</span>`:'<span class=tag>ACO · MIKIN · UCO</span>';
  $('root').innerHTML=admShell(`<div class="card admc">
    <div class=admhd>
      <div>
        <h2>🔎 Interroger la BDD — 🔄 Circuit courrier</h2>
        <p class=mut>Consultation lisible du circuit administratif du courrier. Fédération interrogée : <b>${esc(label)}</b> ${badge}</p>
      </div>
    </div>

    <div class="cw-section">
      <h3>📥 1. Courrier externe entrant</h3>
      <ol>
        <li><b>Réception</b> : le courrier est reçu et enregistré.</li>
        <li><b>Attribution</b> : il est transmis au Directeur responsable.</li>
        <li><b>Instruction</b> : le Directeur lit le courrier et donne ses instructions.</li>
        <li><b>Secrétariat</b> : le Secrétaire prépare la réponse ou exécute l'instruction.</li>
        <li><b>Contrôle</b> : la réponse revient au Directeur.</li>
        <li><b>Correction</b> : si nécessaire, le Directeur demande une correction.</li>
        <li><b>Validation</b> : le Directeur valide ou refuse la réponse.</li>
        <li><b>Envoi</b> : la Réception effectue l'envoi et conserve la preuve.</li>
        <li><b>Archivage</b> : le dossier et ses pièces sont archivés.</li>
        <li><b>Clôture</b> : le courrier est marqué comme clôturé.</li>
      </ol>
    </div>

    <div class="cw-section">
      <h3>🔄 2. Courrier interne — Directeur X → Directeur Y</h3>
      <ol>
        <li><b>Directeur X</b> transmet le courrier à son Secrétaire.</li>
        <li><b>Secrétaire X</b> prépare et transmet le dossier.</li>
        <li><b>Directeur Y</b> reçoit et lit le courrier.</li>
        <li><b>Directeur Y</b> donne ses instructions ou amendements.</li>
        <li><b>Secrétaire Y</b> prépare ou corrige la réponse.</li>
        <li><b>Directeur Y</b> effectue la lecture finale.</li>
        <li><b>Validation</b> par le Directeur Y.</li>
        <li><b>Transmission / envoi</b> au Directeur X ou au destinataire.</li>
        <li><b>Archivage</b> et conservation de l'historique.</li>
      </ol>
    </div>

    <div class="cw-section">
      <h3>🤝 3. Courrier nécessitant une représentation</h3>
      <ol>
        <li><b>Réception</b> et enregistrement du document.</li>
        <li><b>Directeur responsable</b> : lecture et analyse du dossier.</li>
        <li><b>Désignation</b> d'un Directeur représentant.</li>
        <li><b>Acceptation</b> ou refus de la mission par le représentant.</li>
        <li><b>Mission</b> : suivi du déplacement ou de la représentation.</li>
        <li><b>Compte rendu</b> et pièces justificatives au retour.</li>
        <li><b>Réception</b> : récupération et contrôle du dossier.</li>
        <li><b>Archivage</b> puis <b>clôture</b>.</li>
      </ol>
    </div>

    <div class="card" style="margin-top:14px">
      <h3>🔐 Séparation fédérale</h3>
      <p class=mut>Cette interrogation est limitée au périmètre de la fédération sélectionnée. Les circuits ACO, MIKIN et UCO restent séparés.</p>
    </div>

    <p class=row style="justify-content:flex-start">
      <button onclick="adminQueryUI()">← Retour à Interroger la BDD</button>
      <button class=ko onclick="admExit()">🚪 Sortir</button>
    </p>
  </div>`,`<span class=cn>${FED_LABELS[fed]||label}</span>`,true,'adminQueryUI()');
};

window.cwCircuits=function(){
      $('main').innerHTML=`<div class=card><h2>🔄 Les 3 circuits du courrier</h2>
      <div class=cw-section><h3>1. 📥 Externe entrant</h3><p>Expéditeur → Réception → Enregistrement → Directeur désigné → lecture → instruction stricte → Secrétaire → préparation de la réponse → Directeur → lecture finale → correction si nécessaire → validation → Réception → envoi → copie archivée → clôture.</p></div>
      <div class=cw-section><h3>2. 🔄 Directeur X → Directeur Y</h3><p>Directeur X → Secrétaire X → Directeur Y → lecture → instructions/amendements → Secrétaire Y → correction/rédaction → Directeur Y → lecture finale → correction si nécessaire → validation → envoi → Directeur X.</p></div>
      <div class=cw-section><h3>3. 🤝 Document externe nécessitant une représentation</h3><p>Expéditeur externe → Réception → Directeur A responsable → lecture → désignation du Directeur B représentant → acceptation de la mission → suivi par la Réception → confirmation au Directeur A → archivage du dossier → accusé de bonne réception et réponse au destinataire.</p></div>
      <div class=cw-note><b>Règle impérative :</b> un secrétaire ne peut jamais contourner le directeur pour valider ou envoyer une réponse.</div></div>`;
    };

    /* Ajouter le module au menu et aux droits par défaut. */
    for(let i=MODS.length-1;i>=0;i--)if(MODS[i][0]==='courrier')MODS.splice(i,1);for(let i=GR.length-1;i>=0;i--)GR[i][1]=GR[i][1].filter(x=>x!=='courrier');MODS.push(['courrier','Gestion du courrier']);
    if(!ALL.includes('courrier'))ALL.push('courrier');
    if(!DEF.admin.includes('courrier'))DEF.admin.push('courrier');
    if(!DEF.pasteur.includes('courrier'))DEF.pasteur.push('courrier');
    if(!DEF.secretaire.includes('courrier'))DEF.secretaire.push('courrier');
    /* Gestion du courrier : retirée du Menu général, accessible uniquement depuis Espace Admin › Circuit courrier */
    IC.courrier='📬';
    /* Rafraîchit les droits de l'utilisateur courant si le module vient d'être ajouté. */
    (db.users||[]).forEach(u=>{u.perms=u.perms||[];if(['admin','pasteur','secretaire'].includes(u.role)&&!u.perms.includes('courrier'))u.perms.push('courrier');initActions(u)});
    if(me&&['admin','pasteur','secretaire'].includes(me.role)){me.perms=me.perms||[];if(!me.perms.includes('courrier'))me.perms.push('courrier');initActions(me)}
    save();
  }catch(e){console.error('Module Gestion du courrier:',e)}
})();

(function(){const st=function(){if(window.__noIntro||navigator.webdriver||skipI)boot();else intro(boot)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',st);else st()})();
/* ===== CORRECTIF OUVERTURE GCV / DEVELOPPEMENT / MINISTERE PERSONNEL ===== */
(function(){
  try{
    db.gcv=db.gcv||[];
    db.minperso=db.minperso||[];

    /* G.C.V : vue autonome, même mécanisme d'ouverture que Membres/Finance. */
    V.gcv=function(){
      const L=(db.gcv||[]).filter(x=>!x.egl||!curEgl()||norm(String(x.egl))===norm(String(curEgl())));
      return `<div class=card><div class=row><h2>🧭 G.C.V</h2></div><p class=mut>Gestion et traçabilité des éléments du G.C.V. Les enregistrements sont conservés par église.</p>${L.length?L.map(x=>`<div class=ev><small>${esc(x.date||'')}</small><span><b>${esc(x.titre||'G.C.V')}</b> — ${esc(x.obs||'')} — ${esc(x.par||'')}</span></div>`).join(''):'<p class=mut>Aucun enregistrement G.C.V.</p>'}</div>`;
    };

    /* Ministère Personnel : vue et fonctions autonomes. */
    window.mpForm=function(){
      if(!canAct('minperso','add'))return denyAction('minperso','add');
      $('main').innerHTML=`<div class=card><h3>🙋 Ministère Personnel — Programme</h3><label>Type</label><select id=mp_type><option>Campagne</option><option>Culte</option><option>Autre</option></select><label>Date</label><input id=mp_date type=date value="${today()}"><label>Thème / activité</label><input id=mp_titre><label>Personne / intervenant</label><input id=mp_personne><label>Observation</label><textarea id=mp_obs></textarea><div class=row><button class=pri onclick=mpSave()>Enregistrer et envoyer au Secrétariat</button><button onclick="go('minperso')">Annuler</button></div></div>`;
    };
    window.mpSave=function(){
      try{
        if(me&&me.role!=='admin' && typeof canAct==='function' && !canAct('minperso','add')) return denyAction('minperso','add');
        db.minperso=Array.isArray(db.minperso)?db.minperso:[]; db.docs=Array.isArray(db.docs)?db.docs:[];
        const type=document.getElementById('mp_type')?.value||'Campagne', date=document.getElementById('mp_date')?.value||today();
        const titre=(document.getElementById('mp_titre')?.value||'').trim(), personne=(document.getElementById('mp_personne')?.value||'').trim(), obs=(document.getElementById('mp_obs')?.value||'').trim();
        if(!titre)return alert('Le thème/activité est obligatoire.');
        const id=uid();
        const x={id,egl:curEgl(),type,date,titre,personne,obs,statut:'Envoyé au Secrétariat',par:me?.nom||'—',ts:Date.now()};
        db.minperso.unshift(x);
        const doc={id:uid(),ref:nref('MP',db.docs),egl:curEgl(),type:'Ministère Personnel',sens:'Entrant',objet:titre,contenu:'Programme '+type+' — Intervenant : '+(personne||'—')+'\n'+obs,dep:'Ministère Personnel',date,att:[],st:'Créé',sec:'—',par:me?.nom||'—',mpId:id,ts:Date.now()};
        db.docs.push(doc); x.docId=doc.id;
        if(typeof log==='function')log('Programme Ministère Personnel envoyé au Secrétariat : '+titre);
        if(!save()){db.minperso=db.minperso.filter(z=>z.id!==id);db.docs=db.docs.filter(z=>z.id!==doc.id);return alert('Impossible d’enregistrer le programme.');}
        alert('✅ Programme enregistré et envoyé au Secrétariat.'); go('minperso');
      }catch(e){console.error('Ministère Personnel save:',e);alert('Erreur lors de l’enregistrement du programme : '+(e.message||e));}
    };
    window.mpPublish=function(id){
      try{
        if(!(['admin','secretaire'].includes(me.role)||GL(['minperso'],'edit')))return alert('Publication réservée à l’administrateur ou au secrétaire.');
        const x=db.minperso.find(x=>x.id===id);if(!x)return alert('Programme introuvable.');
        x.statut='Publié';x.publiePar=me.nom;x.datePub=today();
        const doc=(db.docs||[]).find(d=>d.id===x.docId||d.mpId===x.id);
        if(doc){doc.st='Publié';doc.publiePar=me.nom;doc.datePub=today();}
        if(typeof log==='function')log('Publication Ministère Personnel : '+x.titre);
        save(); alert('📣 Programme publié pour le secrétariat et l’église.'); go('minperso');
      }catch(e){console.error('Ministère Personnel publish:',e);alert('Erreur lors de la publication : '+(e.message||e));}
    };
    V.minperso=function(){
      const L=(db.minperso||[]).filter(x=>!x.egl||!curEgl()||norm(String(x.egl))===norm(String(curEgl()))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
      return `<div class=card><div class=row><h2>🙋 Ministère Personnel</h2>${canAct('minperso','add')?'<button class=pri onclick=mpForm()>+ Programme</button>':''}</div><p class=mut>Le Ministère Personnel prépare les programmes de campagne et les intervenants de chaque culte, puis les transmet au Secrétariat.</p>${L.length?L.map(x=>`<div class=ev><small>${esc(x.date||'')}</small><span><b>${esc(x.titre||'')}</b> — ${esc(x.personne||'—')} — ${esc(x.statut||'Envoyé au Secrétariat')} ${(['admin','secretaire'].includes(me.role)||GL(['minperso'],'edit'))&&x.statut==='Envoyé au Secrétariat'?`<button onclick="mpPublish('${x.id}')">📣 Publier</button>`:''}</span></div>`).join(''):'<p class=mut>Aucun programme.</p>'}</div>`;
    };

    /* Développement : son renderer existant est conservé; si une ancienne extension
       avait échoué, cette vue minimale permet toujours l'ouverture du menu. */
    if(typeof window.renderDeveloppement!=='function'){
      window.renderDeveloppement=function(){
        const d=db.developpement=db.developpement||{};
        d.activites=Array.isArray(d.activites)?d.activites:[];d.transferts=Array.isArray(d.transferts)?d.transferts:[];d.archives=Array.isArray(d.archives)?d.archives:[];
        const A=d.activites.filter(x=>!x.egl||!curEgl()||norm(String(x.egl))===norm(String(curEgl())));
        return `<div class=card><div class=row><h2>🌱 Menu Développement</h2>${canAct('developpement','add')?'<button class=pri onclick="developpementActiviteForm()">➕ Ajouter une entrée</button>':''}</div><p class=mut>Le module Développement est actif. Les fonds USD et CDF sont séparés.</p>${A.length?A.map(x=>`<div class=ev><b>${esc(x.responsable||'')}</b> — ${esc(x.libelle||'')} — ${fmt(x.montant||0)} ${esc(x.dev||'')} — ${esc(x.date||'')}</div>`).join(''):'<p class=mut>Aucune entrée de développement enregistrée.</p>'}</div>`;
      };
    }
    save();
  }catch(e){console.error('Correctif ouverture modules:',e)}
})();

/* ===== CORRECTIF FINAL — ouverture robuste des modules ===== */
(function(){
  try{
    const safeText=v=>{try{return typeof esc==='function'?esc(v==null?'':String(v)):String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}catch(e){return ''}};
    const safeFmt=v=>{try{return typeof fmt==='function'?fmt(+v||0):(+v||0).toLocaleString('fr-FR')}catch(e){return String(+v||0)}};
    const safeToday=()=>{try{return typeof today==='function'?today():new Date().toISOString().slice(0,10)}catch(e){return new Date().toISOString().slice(0,10)}};
    const safeEglise=()=>{try{return (typeof curEgl==='function'?curEgl():'')||(me&&me.eglise)||((db.eg||{}).nom)||''}catch(e){return ''}};
    const sameEglise=x=>{const e=safeEglise();if(!e||!x)return true;return !x.egl||norm(x.egl)===norm(e)};
    const hasRight=(m,a)=>{try{if(me&&me.role==='admin')return true;if(typeof canAct==='function')return !!canAct(m,a);return true}catch(e){return true}};

    V.developpement=function(){
      const d=db.developpement=db.developpement||{};
      d.activites=Array.isArray(d.activites)?d.activites:[];
      d.transferts=Array.isArray(d.transferts)?d.transferts:[];
      d.archives=Array.isArray(d.archives)?d.archives:[];
      const A=d.activites.filter(sameEglise).sort((a,b)=>(b.ts||0)-(a.ts||0));
      const T=d.transferts.filter(sameEglise).sort((a,b)=>(b.ts||0)-(a.ts||0));
      const sent=T.filter(x=>x.st==='Envoyé'), received=T.filter(x=>x.st==='Reçu');
      const balDev=dev=>{try{if(typeof window.accountBal==='function')return window.accountBal(dev,'developpement');const base=A.filter(x=>String(x.dev||'').toUpperCase()===dev).reduce((n,x)=>n+(+x.montant||0),0);const sent=T.filter(x=>String(x.dev||'').toUpperCase()===dev&&x.src==='developpement').reduce((n,x)=>n+(+x.montant||0),0);return base-sent}catch(e){return 0}};
      const add=hasRight('developpement','add'), edit=hasRight('developpement','edit'), del=hasRight('developpement','delete');
      return `<div class="card"><div class="row"><h2>🌱 Développement</h2><div>${add?'<button class="pri" onclick="developpementActiviteForm()">➕ Ajouter une entrée</button>':''} ${add?'<button onclick="developpementTransferForm()">📤 Sortie / Transfert vers trésorerie</button>':''} <button onclick="showDevArchive()">🗄️ Archive Développement</button></div></div><p class="mut">Gestion des fonds mobilisés, transferts vers la trésorerie et réceptions.</p></div>
      <div class="grid">${['USD','CDF'].map(dev=>`<div class="card"><h3>💰 Solde Développement ${dev}</h3><div class="big">${safeFmt(balDev(dev))} ${dev}</div></div>`).join('')}</div>
      <div class="card"><h3>1️⃣ Entrées — Fonds mobilisés</h3><p class="mut">Nom responsable · Libellé Activité · Montant mobiliser · Devise USD/CDF · Date</p>${A.length?`<div class="tw"><table><tr><th>Nom responsable</th><th>Libellé Activité</th><th>Montant mobiliser</th><th>Devise</th><th>Date</th><th>Actions</th></tr>${A.map(x=>`<tr><td>${safeText(x.responsable)}</td><td>${safeText(x.libelle)}</td><td>${safeFmt(x.montant)}</td><td>${safeText(x.dev)}</td><td>${safeText(x.date)}</td><td>${edit?`<button onclick="developpementActiviteForm('${safeText(x.id)}')">✎ Modifier</button>`:''} ${del?`<button class="ko" onclick="developpementActiviteDelete('${safeText(x.id)}')">🗑 Supprimer</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class="mut">Aucune entrée de développement enregistrée.</p>'}</div>
      <div class="card"><h3>2️⃣ Sortie / Transfert vers la trésorerie</h3><p><b>Source : Développement</b></p><p class="mut">L'envoi diminue le solde Développement. La Caisse augmente uniquement à la réception.</p>${sent.length?sent.map(x=>`<div class="ev"><b>📤 ${safeFmt(x.montant)} ${safeText(x.dev)}</b> — ${safeText(x.motif)}<br><small>Responsable : ${safeText(x.responsable)} · ${safeText(x.date)} · En attente de réception</small></div>`).join(''):'<p class="mut">Aucun transfert en attente.</p>'}</div>
      <div class="card"><h3>3️⃣ Réception par la trésorerie</h3><p><b>Fonds en attente</b></p>${sent.length?sent.map(x=>`<div class="ev"><b>${safeFmt(x.montant)} ${safeText(x.dev)}</b> — ${safeText(x.motif)}<br><small>Responsable : ${safeText(x.responsable)} · ${safeText(x.date)}</small> ${me&&(['admin','tresorier'].includes(me.role)||GL(['developpement'],'edit'))?`<button class="ok" onclick="developpementReceive('${safeText(x.id)}')">✓ Réceptionner le fonds</button>`:'<span class="mut">Réception réservée au trésorier/admin.</span>'}</div>`).join(''):'<p class="mut">Aucun fonds à réceptionner.</p>'}</div>
      <div class="card"><h3>4️⃣ Historique des fonds envoyés</h3>${T.length?`<div class="tw"><table><tr><th>Date</th><th>Responsable</th><th>Motif</th><th>Montant</th><th>Devise</th><th>État</th><th>Réceptionné par</th></tr>${T.map(x=>`<tr><td>${safeText(x.date)}</td><td>${safeText(x.responsable)}</td><td>${safeText(x.motif)}</td><td>${safeFmt(x.montant)}</td><td>${safeText(x.dev)}</td><td>${safeText(x.st)}</td><td>${safeText(x.receivedBy||'En attente')}</td></tr>`).join('')}</table></div>`:'<p class="mut">Aucun transfert enregistré.</p>'}</div>
      <div class="card"><h3>5️⃣ Fonds réceptionnés</h3>${received.length?received.map(x=>`<div class="ev">✅ <b>${safeFmt(x.montant)} ${safeText(x.dev)}</b> — ${safeText(x.motif)} — réceptionné par <b>${safeText(x.receivedBy||'—')}</b> le ${safeText(x.receivedAt?new Date(x.receivedAt).toLocaleString('fr-FR'):'—')}</div>`).join(''):'<p class="mut">Aucun fonds réceptionné.</p>'}</div>`;
    };

    V.gcv=function(){
      const L=Array.isArray(db.gcv)?db.gcv.filter(sameEglise):[];
      return `<div class="card"><div class="row"><h2>🧭 G.C.V</h2></div><p class="mut">Gestion et traçabilité des éléments du G.C.V. Les enregistrements sont conservés par église.</p>${L.length?L.map(x=>`<div class="ev"><small>${safeText(x.date||'')}</small><span><b>${safeText(x.titre||'G.C.V')}</b> — ${safeText(x.obs||'')} — ${safeText(x.par||'')}</span></div>`).join(''):'<p class="mut">Aucun enregistrement G.C.V.</p>'}</div>`;
    };

    V.minperso=function(){
      db.minperso=Array.isArray(db.minperso)?db.minperso:[];
      const L=db.minperso.filter(sameEglise).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
      const add=hasRight('minperso','add');
      return `<div class="card"><div class="row"><h2>🙋 Ministère Personnel</h2>${add?'<button class="pri" onclick="mpForm()">+ Programme</button>':''}</div><p class="mut">Programmes de campagne, cultes et activités du Ministère Personnel.</p>${L.length?L.map(x=>`<div class="ev"><small>${safeText(x.date||'')}</small><span><b>${safeText(x.titre||'')}</b> — ${safeText(x.personne||'—')} — ${safeText(x.statut||'Envoyé au Secrétariat')} ${me&&(['admin','secretaire'].includes(me.role)||GL(['minperso'],'edit'))&&x.statut==='Envoyé au Secrétariat'?`<button onclick="mpPublish('${safeText(x.id)}')">📣 Publier</button>`:''}</span></div>`).join(''):'<p class="mut">Aucun programme.</p>'}</div>`;
    };
    console.log('V1.3 correctif final modules : Développement/GCV/Ministère Personnel prêts');
  }catch(e){console.error('Correctif final modules:',e)}
})();

/* ===== CORRECTIF G.C.V + MINISTÈRE PERSONNEL : ajout / modification / suppression sécurisés ===== */
(function(){
  try{
    const E=v=>{try{return esc(v==null?'':String(v))}catch(e){return ''}};
    const same=x=>{try{const e=curEgl();return !x||!x.egl||!e||norm(x.egl)===norm(e)}catch(err){return true}};
    const right=(m,a)=>{try{return me&&(me.role==='admin'||!!canAct(m,a))}catch(e){return false}};
    const arrOf=k=>{if(!Array.isArray(db[k]))db[k]=[];return db[k]};
    const val=id=>{const el=document.getElementById(id);return el?String(el.value||'').trim():''};

    /* ---------- G.C.V ---------- */
    window.gcvForm=function(id){
      if(!right('gcv',id?'edit':'add'))return denyAction('gcv',id?'edit':'add');
      const r=id?(arrOf('gcv').find(x=>x.id===id)||{}):{};
      $('main').innerHTML=`<div class="card"><h3>🧭 ${id?'Modifier':'Nouvel enregistrement'} — G.C.V</h3>
      <label>Titre</label><input id=gcv_titre value="${E(r.titre)}" placeholder="Titre">
      <label>Date</label><input id=gcv_date type=date value="${E(r.date||today())}">
      <label>Responsable</label><input id=gcv_resp value="${E(r.resp||r.par||'')}" placeholder="Nom du responsable">
      <label>Observation</label><textarea id=gcv_obs>${E(r.obs)}</textarea>
      <div class=row><button class=pri onclick="gcvSave('${E(id||'')}')">Enregistrer</button><button onclick="go('gcv')">Annuler</button></div></div>`;
    };
    window.gcvSave=function(id){
      try{
        if(!right('gcv',id?'edit':'add'))return denyAction('gcv',id?'edit':'add');
        const titre=val('gcv_titre'),date=val('gcv_date')||today(),resp=val('gcv_resp'),obs=val('gcv_obs');
        if(!titre)return alert('Le titre est obligatoire.');
        const L=arrOf('gcv');let r=id?L.find(x=>x.id===id):null;
        if(!r){r={id:uid(),egl:curEgl(),ts:Date.now()};L.unshift(r)}
        Object.assign(r,{titre,date,resp,obs,par:resp||(me&&me.nom)||'—',updatedAt:Date.now()});
        log((id?'Modification':'Création')+' G.C.V : '+titre);
        if(!save())return alert('Impossible d’enregistrer : stockage du navigateur plein.');
        go('gcv');
      }catch(e){console.error('G.C.V save:',e);alert('Erreur lors de l’enregistrement G.C.V : '+(e.message||e))}
    };
    window.gcvDelete=function(id){
      try{
        if(!right('gcv','delete'))return denyAction('gcv','delete');
        const r=arrOf('gcv').find(x=>x.id===id);if(!r)return;
        if(!confirm('Supprimer cet enregistrement G.C.V ?'))return;
        db.gcv=db.gcv.filter(x=>x.id!==id);log('Suppression G.C.V : '+(r.titre||''));save();go('gcv');
      }catch(e){console.error('G.C.V delete:',e);alert('Erreur lors de la suppression : '+(e.message||e))}
    };
    V.gcv=function(){
      const L=arrOf('gcv').filter(same).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||((b.ts||0)-(a.ts||0)));
      const add=right('gcv','add'),ed=right('gcv','edit'),del=right('gcv','delete');
      return `<div class="card"><div class="row"><h2>🧭 G.C.V</h2>${add?'<button class="pri" onclick="gcvForm()">+ Ajouter</button>':''}</div><p class="mut">Gestion et traçabilité des éléments du G.C.V. Les enregistrements sont conservés par église.</p>
      ${L.length?`<div class="tw"><table><tr><th>Date</th><th>Titre</th><th>Responsable</th><th>Observation</th><th>Actions</th></tr>${L.map(x=>`<tr><td>${E(x.date)}</td><td><b>${E(x.titre||'G.C.V')}</b></td><td>${E(x.resp||x.par||'—')}</td><td>${E(x.obs)}</td><td>${ed?`<button onclick="gcvForm('${E(x.id)}')">✎</button>`:''} ${del?`<button class="ko" onclick="gcvDelete('${E(x.id)}')">🗑</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class="mut">Aucun enregistrement G.C.V.</p>'}</div>`;
    };

    /* ---------- Ministère Personnel ---------- */
    window.mpForm=function(id){
      if(!right('minperso',id?'edit':'add'))return denyAction('minperso',id?'edit':'add');
      const r=id?(arrOf('minperso').find(x=>x.id===id)||{}):{};
      const types=['Campagne','Culte','Autre'];
      $('main').innerHTML=`<div class="card"><h3>🙋 ${id?'Modifier le':'Nouveau'} programme — Ministère Personnel</h3>
      <label>Type</label><select id=mp_type>${types.map(t=>`<option${(r.type||'Campagne')===t?' selected':''}>${t}</option>`).join('')}</select>
      <label>Date</label><input id=mp_date type=date value="${E(r.date||today())}">
      <label>Thème / activité</label><input id=mp_titre value="${E(r.titre)}">
      <label>Personne / intervenant</label><input id=mp_personne value="${E(r.personne)}">
      <label>Observation</label><textarea id=mp_obs>${E(r.obs)}</textarea>
      <div class=row><button class=pri onclick="mpSave('${E(id||'')}')">${id?'Enregistrer':'Enregistrer et envoyer au Secrétariat'}</button><button onclick="go('minperso')">Annuler</button></div></div>`;
    };
    window.mpSave=function(id){
      try{
        if(typeof id!=='string')id='';
        if(!right('minperso',id?'edit':'add'))return denyAction('minperso',id?'edit':'add');
        const type=val('mp_type')||'Campagne',date=val('mp_date')||today(),titre=val('mp_titre'),personne=val('mp_personne'),obs=val('mp_obs');
        if(!titre)return alert('Le thème/activité est obligatoire.');
        const L=arrOf('minperso'),D=arrOf('docs');
        const contenu='Programme '+type+' — Intervenant : '+(personne||'—')+'\n'+obs;
        if(id){
          const x=L.find(z=>z.id===id);if(!x)return alert('Programme introuvable.');
          Object.assign(x,{type,date,titre,personne,obs,updatedAt:Date.now()});
          const doc=D.find(d=>d.id===x.docId||d.mpId===x.id);
          if(doc)Object.assign(doc,{objet:titre,contenu,date});
          log('Modification Ministère Personnel : '+titre);
          if(!save())return alert('Impossible d’enregistrer : stockage du navigateur plein.');
          alert('✅ Programme modifié.');return go('minperso');
        }
        const mid=uid(),did=uid();
        let ref='MP';try{ref=nref('MP',D)}catch(e){ref='MP-'+Date.now()}
        const x={id:mid,egl:curEgl(),type,date,titre,personne,obs,statut:'Envoyé au Secrétariat',par:(me&&me.nom)||'—',ts:Date.now(),docId:did};
        const doc={id:did,ref,egl:curEgl(),type:'Ministère Personnel',sens:'Entrant',objet:titre,contenu,dep:'Ministère Personnel',date,att:[],st:'Créé',sec:'—',par:(me&&me.nom)||'—',mpId:mid,ts:Date.now()};
        L.unshift(x);D.push(doc);
        log('Programme Ministère Personnel envoyé au Secrétariat : '+titre);
        if(!save()){db.minperso=db.minperso.filter(z=>z.id!==mid);db.docs=db.docs.filter(z=>z.id!==did);return alert('Impossible d’enregistrer le programme : stockage du navigateur plein.')}
        alert('✅ Programme enregistré et envoyé au Secrétariat.');go('minperso');
      }catch(e){console.error('Ministère Personnel save:',e);alert('Erreur lors de l’enregistrement du programme : '+(e.message||e))}
    };
    window.mpDelete=function(id){
      try{
        if(!right('minperso','delete'))return denyAction('minperso','delete');
        const x=arrOf('minperso').find(z=>z.id===id);if(!x)return;
        if(!confirm('Supprimer ce programme ?'))return;
        db.minperso=db.minperso.filter(z=>z.id!==id);
        db.docs=arrOf('docs').filter(d=>!(d.mpId===id||d.id===x.docId));
        log('Suppression Ministère Personnel : '+(x.titre||''));save();go('minperso');
      }catch(e){console.error('Ministère Personnel delete:',e);alert('Erreur lors de la suppression : '+(e.message||e))}
    };
    window.mpPublish=function(id){
      try{
        if(!me||!(['admin','secretaire'].includes(me.role)||GL(['minperso'],'edit')))return alert('Publication réservée à l’administrateur ou au secrétaire.');
        const x=arrOf('minperso').find(z=>z.id===id);if(!x)return alert('Programme introuvable.');
        x.statut='Publié';x.publiePar=me.nom;x.datePub=today();
        const doc=arrOf('docs').find(d=>d.id===x.docId||d.mpId===x.id);
        if(doc){doc.st='Publié';doc.publiePar=me.nom;doc.datePub=today()}
        log('Publication Ministère Personnel : '+x.titre);save();
        alert('📣 Programme publié pour le secrétariat et l’église.');go('minperso');
      }catch(e){console.error('Ministère Personnel publish:',e);alert('Erreur lors de la publication : '+(e.message||e))}
    };
    V.minperso=function(){
      const L=arrOf('minperso').filter(same).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
      const add=right('minperso','add'),ed=right('minperso','edit'),del=right('minperso','delete');
      const pub=me&&(['admin','secretaire'].includes(me.role)||GL(['minperso'],'edit'));
      return `<div class="card"><div class="row"><h2>🙋 Ministère Personnel</h2>${add?'<button class="pri" onclick="mpForm()">+ Programme</button>':''}</div><p class="mut">Programmes de campagne, cultes et activités du Ministère Personnel, transmis au Secrétariat.</p>
      ${L.length?L.map(x=>`<div class="ev"><small>${E(x.date)}</small><span><b>${E(x.titre)}</b> — ${E(x.type||'')} — ${E(x.personne||'—')} — <i>${E(x.statut||'Envoyé au Secrétariat')}</i><br>${E(x.obs)}<br>${pub&&x.statut!=='Publié'?`<button onclick="mpPublish('${E(x.id)}')">📣 Publier</button> `:''}${ed?`<button onclick="mpForm('${E(x.id)}')">✎ Modifier</button> `:''}${del?`<button class="ko" onclick="mpDelete('${E(x.id)}')">🗑 Supprimer</button>`:''}</span></div>`).join(''):'<p class="mut">Aucun programme.</p>'}</div>`;
    };
    /* ---------- Espace Admin fédération ACO / MIKIN / UCO ---------- */
    const FED_LABELS={ACO:'ACO',MIKIN:'MIKIN',UCO:'UCO',ACOMIKIN:'ACO et MIKIN',ALL:'Toutes les fédérations'};
    const FED_OPTS=[['ACO','ACO','Églises de la fédération ACO'],['MIKIN','MIKIN','Églises de la fédération MIKIN'],['UCO','UCO','Toutes les églises · mot de passe + visage'],['ACOMIKIN','ACO et MIKIN','ACO et MIKIN côte à côte']];
    function admLogo(){try{return INTRO_LOGO}catch(e){return ''}}
    function admShell(inner,right,wide,back){const lg=admLogo(),fr=window.fedMe&&window.fedMe(),frRole=fr&&fr.fedDept&&/responsable fédéral/i.test(String(fr.fedRole||''))?('Directeur '+fr.fedDept):(fr&&fr.fedRole||'Responsable fédéral'),role=fr?(String(frRole)+' — '+String(fr.fed||'Fédération')):'';const badge=role?`<span class=cn title="Session fédérale">Connecté comme : ${E(role)}</span>`:(right||'');return `<header class=admh>${lg?`<img alt="GEGISS" src="${SU(lg)}">`:''}<h1>Espace Admin</h1>${badge}<button onclick="${back||'landing()'}">← Retour</button><button onclick="admExit()">🚪 Sortir</button></header><main><div class="admw${wide?' wide':''}"><div class=admnav><button onclick="${back||'landing()'}">← Retour</button><button class=ko onclick="admExit()">🚪 Sortir</button></div>${inner}</div></main><footer>© 2026 Ir IssaCanoe, Gegiss tout droits réservés.<br><a href="mailto:Issacano@gmail.com">Issacano@gmail.com</a> | <a href="tel:+243814157638">+243 814 157 638</a><br>Gegiss V1.0.0.1</footer>`}
    function admPickFed(v){const h=$('fa_fed');if(h)h.value=v;document.querySelectorAll('.fedpick button').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===v)))}
    function fedOfChurch(nom){const e=(db.eglises||[]).find(x=>ensNorm(x.nom)===ensNorm(nom));return e&&e.federation?e.federation:''}
    function fedChurches(fed){const names=knownEglises();if(fed==='UCO')return names;if(fed==='ACOMIKIN')return names.filter(n=>['ACO','MIKIN'].includes(fedOfChurch(n)));if(fed==='ALL')return names;const k=ensNorm(fed),un=n=>{const e=(db.eglises||[]).find(x=>ensNorm(x.nom)===ensNorm(n));return e&&e.union?ensNorm(e.union):''};return names.filter(n=>ensNorm(fedOfChurch(n))===k||un(n)===k)}
    function fedAuth(nom,pw,fed){const n=String(nom||'').trim().toLowerCase();if(!n)return null;try{window.fedRespInit&&window.fedRespInit()}catch(e){}const r=(db.fedResp||[]).find(x=>!x.blocked&&x.fed===fed&&x.fed!=='UCO'&&(String(x.nom||'').trim().toLowerCase()===n||String(x.login||'').trim().toLowerCase()===n)&&pwOK(x,pw));if(r){const ok=[r.fed];return ok.includes(fed)?{id:'fr:'+r.id,nom:r.nom,fed:r.fed}:null}const u=(db.users||[]).find(x=>(String(x.nom||'').trim().toLowerCase()===n||String(x.login||'').trim().toLowerCase()===n)&&pwOK(x,pw));return u&&u.role==='admin'?u:null}
    function deviceFingerprint(){try{const c=[navigator.userAgent,navigator.language,screen.width+'x'+screen.height,screen.colorDepth,navigator.platform,navigator.hardwareConcurrency||'',navigator.maxTouchPoints||'',Intl.DateTimeFormat().resolvedOptions().timeZone||''].join('|');return h(c)}catch(e){return h('device|'+location.origin)}}
    function qrToken(){return h('GEGISS-UCO|'+deviceFingerprint()+'|'+(db.eg&&db.eg.nom||''))}
    function qrRegister(){db.ucoDevices=db.ucoDevices||[];const fp=deviceFingerprint();const existing=db.ucoDevices.find(x=>x.fp===fp);if(!existing)db.ucoDevices.push({id:uid(),fp,egl:curEgl(),registeredAt:today(),token:h(qrToken()+'|'+uid()+'|'+Date.now()+'|'+Math.random())});save();return db.ucoDevices.find(x=>x.fp===fp)}
    function adminSpaceUI(preFed){
      const lg=admLogo();
      $('root').innerHTML=admShell(`<div class="card admc"><div class=admhd>${lg?`<img alt="" src="${SU(lg)}">`:''}<div><h2>🏛️ Administration ecclésiastique</h2><p class=mut>Administration ecclésiastique fédérale · accès réservé aux Responsables autorisés.</p></div></div><label for=fa_nom>Nom ou identifiant du responsable</label><input id=fa_nom autocomplete=username autocapitalize=off autocorrect=off spellcheck=false><label for=fa_pw>Mot de passe</label><input id=fa_pw type=password autocomplete=current-password autocapitalize=off autocorrect=off onkeydown="if(event.key==='Enter')fedAdminLogin()"><div class="card" style="margin:10px 0;padding:10px;text-align:left"><b>Structure</b><br><small class=mut>Fédération → Églises → Responsables → Administration et supervision</small></div><label id=fa_lbl for=fa_fed>Fédération (liste au choix)</label><select id=fa_fed data-nofed=1 aria-labelledby=fa_lbl>${window.entOpts(FED_OPTS).map(([v,t,d],i)=>{const sel=window.entPick().includes(preFed)?preFed===v:i===0;return `<option value="${v}"${sel?' selected':''}>${t}</option>`}).join('')}</select><p id=fa_err class=err></p><div class=row><button class=pri onclick=fedAdminLogin()>Se connecter</button><button onclick=loginUI()>Retour</button><button class=ko onclick=admExit()>🚪 Sortir</button></div></div>`,'<span class=admtag>Accès réservé</span>',false,'landing()');
    }
    function fedAdminLogin(){const nom=$('fa_nom').value.trim(),pw=$('fa_pw').value,fed=$('fa_fed').value,E=t=>$('fa_err').textContent=t,fr=window.fedRespFind&&window.fedRespFind(nom);
      if(fr&&fr.fed==='UCO'){if(fed!=='UCO'){fedLog('Échec de connexion Espace Admin : le responsable UCO a choisi la fédération '+(FED_LABELS[fed]||fed),fr.nom,'Responsable UCO');return E('Un responsable UCO doit choisir la fédération UCO.')}return ucoStep1(fr,pw,E)}
      const u=fedAuth(nom,pw,fed);if(!u){fedLog('Échec de connexion Espace Admin ('+(FED_LABELS[fed]||fed)+') : identifiant « '+nom+' » ou mot de passe incorrect',nom||'—');return E('Identification refusée : Responsable, mot de passe ou fédération incorrect.')}
      fedLog('Identification réussie Espace Admin ('+(FED_LABELS[fed]||fed)+')',u.nom,u.fed?'Responsable '+u.fed:'Administrateur');fedAfterAuth(u,fed)}
    function fedAfterAuth(u,fed){window._fedWho=u.nom;window._fedSession={user:u.id,fed,churches:fedChurches(fed)};fedLog('Connexion Espace Admin accordée ('+(FED_LABELS[fed]||fed)+')',u.nom);const _cr=fedRespById(u.id);if(_cr&&String(_cr.poste||'').startsWith('cw_'))return openFederalCourier(fed);adminQueryUI()}
    /* ---- UCO : étape 1 (nom + mot de passe) puis étape 2 (visage) ---- */
    function ucoStep1(fr,pw,E){
      const R='Responsable UCO',m=window.faceLockMin&&window.faceLockMin();
      if(m){fedLog('Connexion UCO refusée : verrouillage actif ('+m+' min)',fr.nom,R);return E('Accès verrouillé : réessayez dans '+m+' minute(s).')}
      if(fr.blocked){fedLog('Connexion Espace Admin refusée : compte bloqué',fr.nom,R);return E('Compte bloqué. Contactez l’administrateur.')}
      if(!pw||fr.pw!==h('egl|'+pw)){
        const k='egl_uco_pw_try_'+fr.id,n=(+ls(k)||0)+1;lset(k,String(n));
        fedLog('Échec étape 1/2 UCO : mot de passe incorrect ('+n+'/3)',fr.nom,R);
        if(n>=3){lset(k,'0');fedLog('Déconnexion automatique après 3 tentatives de mot de passe échouées : fermeture de l’application',fr.nom,R);window.ucoCloseApp&&window.ucoCloseApp('3 tentatives de mot de passe ont échoué. Vous êtes déconnecté et l’application se ferme.');return}
        return E('Nom ou mot de passe incorrect. Il reste '+(3-n)+' tentative(s).')}
      lset('egl_uco_pw_try_'+fr.id,'0');
      fedLog('Étape 1/2 UCO réussie : nom et mot de passe validés',fr.nom,R);
      if(fr.faceReq===true)return window.faceLoginUI(fr,'UCO',()=>ucoDone(fr));
      return ucoDone(fr)}
    function ucoDone(fr){window._fedWho=fr.nom;window._fedSession={user:'fr:'+fr.id,fed:'UCO',churches:fedChurches('UCO')};fedLog('Étape 2/2 UCO réussie : connexion Espace Admin accordée (UCO)',fr.nom,'Responsable UCO');adminQueryUI()}
    function fedLog(a,who,role){try{log(a,who||window._fedWho||'—',role||(u2r(who)));save()}catch(e){}}
    function u2r(w){try{const r=(db.fedResp||[]).find(x=>x.nom===w);return r?'Responsable '+r.fed:'Responsable fédéral'}catch(e){return 'Responsable fédéral'}}
    function admExit(){try{window.GSound&&GSound.play('close')}catch(e){}fedLog('Sortie de l’Espace Admin');window._fedSession=null;window._fedPending=null;window._fedWho=null;try{window.faceStop&&window.faceStop()}catch(e){}landing()}
    function adminUcoQR(u,fed){window._fedPending=fed||'UCO';db.ucoDevices=db.ucoDevices||[];const registered=db.ucoDevices.some(x=>x.fp===deviceFingerprint());$('root').innerHTML=admShell(`<div class="card admc"><div class=admhd><div><h2>📱 Vérification UCO</h2><p class=mut>Accès « ${FED_LABELS[window._fedPending]} ». Le téléphone doit être reconnu dans la base UCO : scannez le QR d’autorisation enregistré pour cet appareil. ${registered?'Cet appareil est déjà connu de la base UCO.':'Aucun enregistrement local ne doit être créé automatiquement : l’appareil doit d’abord être autorisé par l’UCO.'}</p></div></div><div class=admqr><b>QR UCO requis</b><br><small class=mut>Le contenu du QR doit être présent dans la base UCO et correspondre à ce téléphone.</small></div><label>Scanner le QR</label><div class=row style="justify-content:flex-start"><button class=pri onclick=startUcoScan()>📷 Scanner avec la caméra</button><button onclick=manualUcoToken()>⌨️ Saisir / coller le code</button></div><div id=ucoScan class=mut style="margin-top:10px"></div><p><button onclick=adminSpaceUI()>Retour</button></p></div>`,'<span class=admtag>Appareil à vérifier</span>',false,'adminSpaceUI()')}
    async function startUcoScan(){const box=$('ucoScan');if(!box)return;if(!('BarcodeDetector' in window))return box.innerHTML='⚠️ Ce navigateur ne propose pas la lecture QR native. Utilisez « Saisir / coller le code ». ';try{const v=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const video=document.createElement('video');video.autoplay=true;video.playsInline=true;video.style.cssText='width:100%;max-height:280px;border-radius:10px';box.innerHTML='';box.appendChild(video);video.srcObject=v;const det=new BarcodeDetector({formats:['qr_code']});const scan=async()=>{if(!video.isConnected){v.getTracks().forEach(t=>t.stop());return}try{const r=await det.detect(video);if(r&&r[0]){v.getTracks().forEach(t=>t.stop());verifyUcoToken(r[0].rawValue);return}}catch(e){}requestAnimationFrame(scan)};scan()}catch(e){box.textContent='Caméra inaccessible. Vérifiez l’autorisation ou utilisez la saisie manuelle.'}}
    function manualUcoToken(){const v=prompt('Entrez le code contenu dans le QR autorisé :');if(v)verifyUcoToken(v.trim())}
    function verifyUcoToken(token){db.ucoDevices=db.ucoDevices||[];const fp=deviceFingerprint(),ok=db.ucoDevices.some(x=>x.fp===fp&&x.token===token);if(!ok){fedLog('Échec vérification QR UCO : appareil non reconnu');$('ucoScan').innerHTML='<span class=err>❌ Appareil non reconnu ou QR incorrect. Accès UCO refusé.</span>';return}const fed=window._fedPending||'UCO';fedLog('Connexion Espace Admin accordée ('+(FED_LABELS[fed]||fed)+') : appareil UCO reconnu');window._fedSession={user:db.users.find(x=>x.id===ss('egl_s'))?.id||null,fed,churches:fedChurches(fed)};adminQueryUI()}
    function fedDateFr(v){if(!v)return '—';const a=String(v).split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:String(v)}
    function fedPeriodRange(kind,ref){if(kind==='range'){const z=String(ref||'').split('|');return [z[0]||today(),z[1]||today()]}const d=new Date((ref||today())+'T00:00:00'),end=new Date(d),start=new Date(d);if(kind==='mois'){start.setDate(1);end.setMonth(end.getMonth()+1,0)}else if(kind==='trimestre'){const q=Math.floor(d.getMonth()/3);start.setMonth(q*3,1);end.setMonth(q*3+3,0)}else if(kind==='semestre'){const q=d.getMonth()<6?0:6;start.setMonth(q,1);end.setMonth(q+6,0)}else{start.setMonth(0,1);end.setMonth(12,0)}return [new Date((start).getTime()-(start).getTimezoneOffset()*6e4).toISOString().slice(0,10),new Date((end).getTime()-(end).getTimezoneOffset()*6e4).toISOString().slice(0,10)]}
    const fedActiveM=m=>!['Transféré','Radié','Censuré'].includes(m.statut||'Membre');
    const fedUniqB=L=>{const s=new Set();return L.filter(b=>{const nk=String(b.nom||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean).sort().join(' ');const k=b.id?('i'+b.id):('n'+nk+'|'+(b.date||''));const k2='n'+nk+'|'+(b.date||'');if(s.has(k)||(nk&&s.has(k2)))return false;s.add(k);if(nk)s.add(k2);return true})};
    function fedReportData(fed,kind,ref){const churches=(window.v26Scope?window.v26Scope(fed):fedChurches(fed)),[from,to]=fedPeriodRange(kind,ref),hasE=n=>churches.some(c=>ensNorm(c)===ensNorm(n));const mem=(db.membres||[]).filter(m=>hasE(m.egl)&&(!m.date||m.date<=to)&&fedActiveM(m));const depts=(db.depts||[]).filter(d=>hasE(d.egl));const ent=(db.entrees||[]).filter(x=>hasE(x.egl)&&x.date>=from&&x.date<=to),sort=(db.sorties||[]).filter(x=>hasE(x.egl)&&x.date>=from&&x.date<=to&&x.st==='Archivée');const val=l=>l.reduce((n,x)=>n+(+x.montant||0),0);return{fed,kind,from,to,churches,members:mem.length,departments:depts.length,departmentList:depts.map(d=>({nom:d.nom,resp:d.resp||'—',egl:d.egl||'—'})),baptized:fedUniqB((db.bapteme||[]).filter(b=>hasE(b.egl||b.eglise)&&(!b.date||b.date<=to))),baptizedPeriod:fedUniqB((db.bapteme||[]).filter(b=>hasE(b.egl||b.eglise)&&b.date&&b.date>=from&&b.date<=to)).length,hommes:mem.filter(m=>m.categorie==='Hommes'||(!m.categorie&&m.sexe==='M')).length,femmes:mem.filter(m=>m.categorie==='Femmes'||(!m.categorie&&m.sexe==='F')).length,enfants:mem.filter(m=>m.categorie==='Enfants').length,usd:val(ent.filter(x=>v25Cur(x)==='USD')),cdf:val(ent.filter(x=>v25Cur(x)==='CDF')),eur:val(ent.filter(x=>v25Cur(x)==='EUR')),sortiesUsd:val(sort.filter(x=>v25Cur(x)==='USD')),sortiesCdf:val(sort.filter(x=>v25Cur(x)==='CDF')),sortiesEur:val(sort.filter(x=>v25Cur(x)==='EUR')),entrees:val(ent),sorties:val(sort)} }
    function adminQueryUI(){
      const _mainAdmin=(typeof me!=='undefined'&&me&&!me.blocked&&String(me.role||'').toLowerCase()==='admin');
      const _fedId=String(window._fedSession&&window._fedSession.user||'').replace(/^fr:/,'');
      const _fedAccount=_fedId&&(db.fedResp||[]).find(x=>String(x.id)===_fedId&&!x.blocked);
      if(!_mainAdmin&&!_fedAccount){try{window._fedSession=null}catch(e){}loginUI();return;}
      const _deptFederal=window.fedMe&&window.fedMe();
      if(_deptFederal&&String(_deptFederal.fedDept||'').trim()) return window.fedDeptDashboard();
      const f=window._fedSession?.fed||'ACO',opts=window.fedQueryOpts(f),def=f==='ACOMIKIN'?'ALL':f,
      intro=window.fedQueryIntro(f);
      window._fedReportCharts=false; window._fedReportStats=false; window._fedReportChartType='bar';
      $('root').innerHTML=admShell(`<div class="card admc"><div class=admhd><div><h2>🔎 Interroger la BDD</h2><p class=mut>${intro}</p></div></div>
      <label>Fédération à interroger</label><select id=qfed onchange=fedQueryFederationChanged()>${opts.map(([v,t])=>`<option value="${v}"${v===def?' selected':''}>${t}</option>`).join('')}</select>
      <label>Du</label><input id=qfrom type=date value=${today().slice(0,8)+'01'}><label>Au</label><input id=qto type=date value=${today()}></div>
      <div class="card"><h3>📋 Rapport fédéral</h3><p class=mut><small>Les questions du rapport sont définies par l’administrateur (Administration ▸ Utilisateurs ▸ Questions à cocher).</small></p><h3 hidden>Questions à cocher</h3><div class=perm hidden></div>
      <div class="fed-report-tools"><button class=pri id=fedReportBtn type=button>☑️ Valider et afficher le rapport</button><button class=ok id=btnCircuitCourrier type=button>🔄 Circuit courrier</button><button class=pri id=btnFedChat type=button onclick="fedChatUI()">💬 Messagerie<span id=fcBadge>${window.fcUnread&&window.fcUnread()?' ('+window.fcUnread()+')':''}</span></button><button class=pri id=btnFedDeptLink type=button onclick="fedDeptLinkUI()">🤝 Mon département d’église</button><button class=pri id=btnFedBiens type=button onclick="fedBiensAudit()">🏠 Biens (audit)</button>${window.planFedBtn?window.planFedBtn():''}<button id=fedPrintBtn type=button>🖨️ Imprimer</button></div>
      <div class="fed-report-tools"><button id=fedChartsOn type=button>📊 Activer les graphiques</button><button id=fedChartsOff type=button>🚫 Désactiver les graphiques</button><button id=fedStatsOn type=button>📈 Activer les statistiques</button><button id=fedStatsOff type=button>🚫 Désactiver les statistiques</button>
      <label>Type de graphique <select id=fedChartType><option value=bar>📊 Barres</option><option value=pie>🥧 Camembert</option><option value=line>📈 Courbe</option><option value=hist>▥ Histogramme</option></select></label><div id=fedGraphTypes class=fed-report-tools style=margin:0><button type=button data-gtype=bar>📊 Barres</button><button type=button data-gtype=pie>🥧 Camembert</button><button type=button data-gtype=line>📈 Courbe</button><button type=button data-gtype=hist>▥ Histogramme</button></div></div></div>
      <div id=fedOut><div class=card><p class=mut>Choisissez les questions puis cliquez sur « Valider et afficher le rapport ».</p></div></div>
      <p class=row style="justify-content:flex-start"><button onclick=adminSpaceUI()>← Retour</button><button class=ko onclick=admExit()>🚪 Sortir</button></p>`,`<span class=cn>Connecté comme : ${esc((window.fedMe&&window.fedMe()&&window.fedMe().fedRole)||'Responsable fédéral')} — ${esc(FED_LABELS[f]||f)}</span>`,true,'adminSpaceUI()');
      const btn=id=>document.getElementById(id);
      btn('fedReportBtn').addEventListener('click',()=>{try{fedQueryReport()}catch(e){console.error('Rapport fédéral:',e);const out=document.getElementById('fedOut');if(out)out.innerHTML='<div class=card><p class=err>Impossible d’afficher le rapport : '+String(e&&e.message||e).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'</p><p class=mut>Vérifiez la période et les indicateurs sélectionnés, puis réessayez.</p></div>';else alert('Impossible d’afficher le rapport : '+(e&&e.message||e));}});const _fr=fedRespById(window._fedSession?.user);if(_fr){const sh=(id,ok)=>{const e=btn(id);if(e)e.style.display=ok?'':'none'};sh('fedPrintBtn',true);sh('btnCircuitCourrier',fedCan('courrier'));sh('btnFedChat',true);sh('btnFedDeptLink',!!_fr.fedDept&&(fedCan('plan_action')||fedCan('plan_action_print')||fedCan('dept_chat')));sh('fedChartsOn',true);sh('fedChartsOff',true);sh('fedStatsOn',true);sh('fedStatsOff',true);}
      btn('fedPrintBtn').addEventListener('click',()=>{if(!fedOK('impression','view'))return alert('Le droit impression / export n’est pas autorisé par l’Admin.');try{printFedReport()}catch(e){console.error(e)}});
      btn('fedChartsOn').addEventListener('click',()=>{if(!fedOK('graphiques','view'))return alert('Le droit impression / export n’est pas autorisé par l’Admin.');window._fedReportCharts=true;fedQueryReport()});
      btn('fedChartsOff').addEventListener('click',()=>{if(!fedOK('graphiques','edit'))return alert('Le droit impression / export n’est pas autorisé par l’Admin.');window._fedReportCharts=false;fedQueryReport()});
      btn('fedStatsOn').addEventListener('click',()=>{if(!fedOK('statistiques','view'))return alert('Le droit impression / export n’est pas autorisé par l’Admin.');window._fedReportStats=true;fedQueryReport()});
      btn('fedStatsOff').addEventListener('click',()=>{if(!fedOK('statistiques','edit'))return alert('Le droit impression / export n’est pas autorisé par l’Admin.');window._fedReportStats=false;fedQueryReport()});
      btn('fedChartType').addEventListener('change',e=>{if(!fedOK('graphiques','edit')){e.target.value=window._fedReportChartType||'bar';return alert('Le droit impression / export n’est pas autorisé par l’Admin.')}window._fedReportChartType=e.target.value; if(window._fedReportCharts)fedQueryReport()});
      document.querySelectorAll('#fedGraphTypes [data-gtype]').forEach(b=>b.addEventListener('click',()=>{if(!fedOK('graphiques','edit'))return alert('Le droit impression / export n’est pas autorisé par l’Admin.');window._fedReportChartType=b.dataset.gtype;const s=btn('fedChartType');if(s)s.value=b.dataset.gtype;window._fedReportCharts=true;fedQueryReport();}));
      btn('btnCircuitCourrier').addEventListener('click',()=>{
        try{
          const fed=btn('qfed')?.value||window._fedSession?.fed||'ACO';
          window.openFederalCourier(fed);
        }catch(e){console.error('Ouverture circuit courrier:',e);alert('Impossible d’ouvrir le formulaire Gestion du courrier.');}
      });
    }

    function fedOK(t,a){try{if(!fedRespById(window._fedSession?.user))return true}catch(e){}return fedCan(t,a)}
    function fedQueryFederationChanged(){if(window._fedSession?.fed!=='UCO')return;}
    function selectedFed(){return $('qfed')?.value==='ALL'?'ALL':($('qfed')?.value||window._fedSession?.fed||'ACO')}
    function fedMetricValue(x,k){return k==='depts'?(+x.departments||0):k==='sorties'?(+x.sortiesUsd||0)+(+x.sortiesCdf||0)+(+x.sortiesEur||0):k==='baptized'?(Array.isArray(x.baptized)?x.baptized.length:(+x.baptized||0)):(+x[k]||0)}
    function fedMetricLabel(k){return {members:'Membres',depts:'Départements',hommes:'Hommes',femmes:'Femmes',enfants:'Enfants',usd:'Entrées USD',cdf:'Entrées CDF',eur:'Entrées EUR',sorties:'Sorties',baptized:'Baptisés (total cumulé)'}[k]||k}
    function fedPreviousRef(ref,kind){if(kind==='range'){const z=String(ref).split('|'),a=new Date(z[0]+'T12:00:00'),b=new Date(z[1]+'T12:00:00'),n=Math.round((b-a)/864e5)+1,pe=new Date(a);pe.setDate(pe.getDate()-1);const ps=new Date(pe);ps.setDate(ps.getDate()-(n-1));return ps.toISOString().slice(0,10)+'|'+pe.toISOString().slice(0,10)}const d=new Date((ref||today())+'T12:00:00'); if(kind==='annuel')d.setFullYear(d.getFullYear()-1); else if(kind==='semestre')d.setMonth(d.getMonth()-6); else if(kind==='trimestre')d.setMonth(d.getMonth()-3); else d.setMonth(d.getMonth()-1); return d.toISOString().slice(0,10)}
    function fedSumFor(rows,qs){return qs.reduce((o,k)=>{o[k]=rows.reduce((n,x)=>n+fedMetricValue(x,k),0);return o},{})}
    function fedEscText(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
    function fedChartSvg(rows,qs,type){
      if(!qs.length)return '<p class=mut>Aucun indicateur sélectionné pour le graphique.</p>';
      const W=760,H=340,ml=58,mr=25,mt=35,mb=65,iw=W-ml-mr,ih=H-mt-mb,colors=['#2563eb','#f59e0b'];
      const vals=rows.map(r=>qs.map(k=>fedMetricValue(r,k))), max=Math.max(1,...vals.flat());
      let svg=`<div class="fed-chart-title">${type==='pie'?'Répartition des indicateurs':type==='line'?'Évolution des indicateurs':type==='hist'?'Histogramme des indicateurs':'Comparaison des indicateurs'}</div><svg class="fed-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graphique statistique"><line x1="${ml}" y1="${mt+ih}" x2="${W-mr}" y2="${mt+ih}" stroke="#667085"/><line x1="${ml}" y1="${mt}" x2="${ml}" y2="${mt+ih}" stroke="#667085"/>`;
      if(type==='pie'){
        const r=rows[0], total=qs.reduce((n,k)=>n+fedMetricValue(r,k),0)||1;let a=-Math.PI/2,cx=W/2,cy=150,rad=105;
        qs.forEach((k,i)=>{const v=fedMetricValue(r,k),da=v/total*Math.PI*2,x1=cx+rad*Math.cos(a),y1=cy+rad*Math.sin(a),a2=a+da,x2=cx+rad*Math.cos(a2),y2=cy+rad*Math.sin(a2),large=da>Math.PI?1:0;svg+=`<path d="M ${cx} ${cy} L ${x1} ${y1} A ${rad} ${rad} 0 ${large} 1 ${x2} ${y2} Z" fill="${colors[i%2]}" opacity="${i%2?.78:'.9'}" stroke="#fff" stroke-width="2"/>`;a=a2});
        svg+=`<text x="${cx}" y="${cy}" text-anchor="middle" font-size="14" font-weight="700">${total.toLocaleString('fr-FR')}</text></svg><div class="fed-chart-legend">`+qs.map((k,i)=>`<span><i class=fed-dot style="background:${colors[i%2]}"></i>${fedEscText(fedMetricLabel(k))} : ${fedMetricValue(r,k).toLocaleString('fr-FR')}</span>`).join('')+'</div>';return svg;
      }
      const groups=qs.length, step=iw/groups, y=v=>mt+ih-(v/max)*ih;
      if(type==='line'){
        rows.forEach((r,ri)=>{let pts=qs.map((k,i)=>`${ml+i*step+step/2},${y(fedMetricValue(r,k))}`).join(' ');svg+=`<polyline fill="none" stroke="${colors[ri%2]}" stroke-width="4" points="${pts}"/>`;qs.forEach((k,i)=>{const x=ml+i*step+step/2,yy=y(fedMetricValue(r,k));svg+=`<circle cx="${x}" cy="${yy}" r="6" fill="${colors[ri%2]}"/><text x="${x}" y="${yy-10}" text-anchor="middle" font-size="13">${fedMetricValue(r,k).toLocaleString('fr-FR')}</text>`})});
      }else{
        const bw=Math.max(18,(step/(rows.length+1))*0.65);rows.forEach((r,ri)=>qs.forEach((k,i)=>{const v=fedMetricValue(r,k),x=ml+i*step+(ri+.5)*step/(rows.length+0.5)-bw/2,yy=y(v),hh=mt+ih-yy;svg+=`<rect x="${x}" y="${yy}" width="${bw}" height="${hh}" rx="3" fill="${colors[ri%2]}"/><text x="${x+bw/2}" y="${Math.max(16,yy-5)}" text-anchor="middle" font-size="12">${v.toLocaleString('fr-FR')}</text>`}) );
      }
      qs.forEach((k,i)=>{const x=ml+i*step+step/2;svg+=`<text x="${x}" y="${H-30}" text-anchor="middle" font-size="13">${fedEscText(fedMetricLabel(k))}</text>`});
      svg+='</svg><div class="fed-chart-legend">'+rows.map((r,i)=>`<span><i class=fed-dot style="background:${colors[i%2]}"></i>${fedEscText(r.fed)}</span>`).join('')+'</div>';return svg;
    }
    function fedAnalysis(rows,prevRows,qs){
      const cur=fedSumFor(rows,qs),prev=fedSumFor(prevRows||[],qs),items=[];qs.forEach(k=>{const c=cur[k]||0,p=prev[k]||0,pct=p?((c-p)/p*100):null;items.push(`<div class="fed-stat-item"><b>${fedEscText(fedMetricLabel(k))}</b><br><strong>${c.toLocaleString('fr-FR')}</strong>${pct===null?' <span class=mut>— pas de base de comparaison</span>':` <span>${pct>=0?'▲':'▼'} ${Math.abs(pct).toFixed(1)}%</span>`}</div>`)});
      const financial=qs.some(k=>['usd','cdf','eur','sorties'].includes(k));let directive='Poursuivre le suivi régulier, documenter les actions qui donnent de bons résultats et fixer un objectif supérieur pour la prochaine période.';
      const changes=qs.map(k=>prev[k]?((cur[k]-prev[k])/prev[k]*100):0),avg=changes.length?changes.reduce((a,b)=>a+b,0)/changes.length:0;
      if(avg>5)directive='La période montre une progression. Conserver les pratiques efficaces, renforcer les points qui progressent et fixer un objectif légèrement supérieur pour éviter de redescendre.';
      else if(avg<-5)directive='La période est en recul. Identifier les causes, concentrer les efforts sur les indicateurs les plus faibles, suivre les résultats chaque semaine et mettre en place rapidement des actions correctives.';
      else if(financial)directive='Le résultat est globalement stable. Maintenir la discipline de suivi, contrôler les entrées et sorties et rechercher des améliorations mesurables pour la prochaine période.';
      return `<div class="fed-stat-card"><h4>📈 Statistiques et lecture de la période</h4><div class="fed-stat-grid">${items.join('')}</div><div class="fed-directive"><b>🧭 Directives pour les prochains jours</b><br>${directive}</div></div>`;
    }
    function fedReportHeader(){const f=window._fedSession?.fed||'ACO';const org=f==='UCO'?'<b>Union du Congo de l’Ouest</b>':'<b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>'+(f==='MIKIN'?'Mission de Kinshasa':'Association du Congo Ouest')+'</b>';return window.rptHead({org})}
    function fedQueryReport(){
      const out=document.getElementById('fedOut');
      const escT=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      try{
        if(!out)throw new Error('Zone d’affichage introuvable. Revenez à Interroger la BDD.');
        const f=(typeof selectedFed==='function'?selectedFed():(document.getElementById('qfed')?.value||window._fedSession?.fed||'ACO'));
        const qa=document.getElementById('qfrom')?.value||today(),qb=document.getElementById('qto')?.value||today();
        if(!/^\d{4}-\d{2}-\d{2}$/.test(qa)||!/^\d{4}-\d{2}-\d{2}$/.test(qb)){out.innerHTML='<div class="card"><p class=err>Choisissez une date de début et une date de fin valides.</p></div>';return;}
        if(qa>qb){out.innerHTML='<div class="card"><p class=err>La date « Du » doit être antérieure ou égale à la date « Au ».</p></div>';return;}
        const keys=window.fedQSel();
        const qfedVal=(document.getElementById('qfed')||{}).value||f;const selected=(qfedVal==='ALL'?window.fedAllCodes():qfedVal==='ACOMIKIN'?['ACO','MIKIN']:[qfedVal]);
        const fallbackData=code=>{
          const churchNames=(window.v26Scope?window.v26Scope(code):(typeof fedChurches==='function'?fedChurches(code):[]));
          const normName=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
          const belongs=name=>churchNames.some(c=>normName(c)===normName(name));
          const mem=(db.membres||[]).filter(m=>belongs(m.egl||m.eglise||m.nomEglise)&&(!m.date||m.date<=qb)&&fedActiveM(m));
          const deps=(db.depts||[]).filter(d=>belongs(d.egl||d.eglise));
          const ent=(db.entrees||[]).filter(x=>belongs(x.egl||x.eglise)&&String(x.date||'')>=qa&&String(x.date||'')<=qb);
          const sort=(db.sorties||[]).filter(x=>belongs(x.egl||x.eglise)&&String(x.date||'')>=qa&&String(x.date||'')<=qb&&x.st==='Archivée');
          const sum=a=>a.reduce((n,x)=>n+(Number(x.montant)||0),0);
          const bapt=fedUniqB((db.bapteme||[]).filter(b=>belongs(b.egl||b.eglise)&&(!b.date||b.date<=qb)));
          return {fed:code,from:qa,to:qb,churches:churchNames,members:mem.length,departments:deps.length,departmentList:deps.map(d=>({nom:d.nom||'Département',resp:d.resp||'—',egl:d.egl||d.eglise||'—'})),baptized:bapt,hommes:mem.filter(m=>m.categorie==='Hommes'||(!m.categorie&&m.sexe==='M')).length,femmes:mem.filter(m=>m.categorie==='Femmes'||(!m.categorie&&m.sexe==='F')).length,enfants:mem.filter(m=>m.categorie==='Enfants').length,usd:sum(ent.filter(x=>v25Cur(x)==='USD')),cdf:sum(ent.filter(x=>v25Cur(x)==='CDF')),sortiesUsd:sum(sort.filter(x=>v25Cur(x)==='USD')),sortiesCdf:sum(sort.filter(x=>v25Cur(x)==='CDF')),sortiesEur:sum(sort.filter(x=>v25Cur(x)==='EUR')),eur:sum(ent.filter(x=>v25Cur(x)==='EUR'))};
        };
        const rows=selected.map(code=>{try{if(typeof fedReportData==='function')return fedReportData(code,'range',qa+'|'+qb)}catch(e){console.warn('Utilisation du calcul de secours du rapport',e)}return fallbackData(code)});
        const labels={members:'Membres',depts:'Départements',hommes:'Hommes',femmes:'Femmes',enfants:'Enfants',usd:'Entrées USD',cdf:'Entrées CDF',eur:'Entrées EUR',sorties:'Sorties',baptized:'Baptisés (total cumulé)'};
        const val=(r,k)=>k==='depts'?(Number(r.departments)||0):k==='sorties'?(Number(r.sortiesUsd)||0)+(Number(r.sortiesCdf)||0)+(Number(r.sortiesEur)||0):k==='baptized'?(Array.isArray(r.baptized)?r.baptized.length:Number(r.baptized)||0):(Number(r[k])||0);
        const fmtN=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
        const shown=keys.length?keys:Object.keys(labels);
        let reportHead='';try{if(typeof fedReportHeader==='function')reportHead=fedReportHeader()}catch(headErr){console.warn('En-tête facultatif du rapport indisponible',headErr)}
        let html=`<div class="card" id="fedPrint">${reportHead}<h3>📊 Rapport fédéral — ${escT(selected.join(' et '))}</h3><p>Période : <b>du ${escT(qa)} au ${escT(qb)}</b></p><p>Églises concernées : ${rows.map(r=>(r.churches||[]).length).join(' + ')}</p><div class="tw"><table><thead><tr><th>Indicateur</th>${rows.map(r=>`<th>${escT(r.fed||'Fédération')}</th>`).join('')}</tr></thead><tbody>`;
        html+=shown.map(k=>`<tr><td>${escT(labels[k]||k)}</td>${rows.map(r=>`<td><b>${k==='usd'?fmtN(r.usd)+' USD':k==='cdf'?fmtN(r.cdf)+' CDF':k==='eur'?fmtN(r.eur)+' EUR':k==='sorties'?`USD ${fmtN(r.sortiesUsd)} · CDF ${fmtN(r.sortiesCdf)} · EUR ${fmtN(r.sortiesEur)}`:fmtN(val(r,k))}</b></td>`).join('')}</tr>`).join('');
        html+='</tbody></table></div>';
        if(shown.includes('depts'))html+=`<div class=card><h4>🏛️ Départements enregistrés</h4>${rows.map(r=>`<p><b>${escT(r.fed)}</b></p>${(r.departmentList||[]).length?'<ul>'+r.departmentList.map(d=>`<li>${escT(d.nom)} — responsable : ${escT(d.resp)} — église : ${escT(d.egl)}</li>`).join('')+'</ul>':'<p class=mut>Aucun département enregistré.</p>'}`).join('')}</div>`;
        if(shown.includes('baptized'))html+=`<div class=card><h4>✝️ Baptisés</h4>${rows.map(r=>{const L=(Array.isArray(r.baptized)?r.baptized:[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));return `<p><b>${escT(r.fed)}</b> : ${L.length} baptisé(s) au total${r.baptizedPeriod!=null?` · dont <b>${r.baptizedPeriod}</b> sur la période`:''}</p>${L.length?'<div class=tw><table><tr><th>Nom<th>Date<th>Église<th>Pasteur</tr>'+L.map(b=>`<tr><td>${escT(b.nom||'—')}<td>${escT(b.date||'—')}<td>${escT(b.egl||b.eglise||'—')}<td>${escT(b.pasteur||'—')}`).join('')+'</table></div>':'<p class=mut>Aucun baptisé enregistré.</p>'}`}).join('')}</div>`;
        if(window._fedReportCharts){try{if(typeof fedChartSvg==='function')html+=`<div class="fed-chart-box">${fedChartSvg(rows,shown,window._fedReportChartType||'bar')}</div>`}catch(e){console.warn('Graphique ignoré',e);html+='<p class=mut>Le rapport est affiché; le graphique facultatif est indisponible.</p>'}}
        if(window._fedReportStats){try{const _pr=fedPreviousRef(qa+'|'+qb,'range');const prev=selected.map((code,i)=>{try{return fedReportData(code,'range',_pr)}catch(e){return {...rows[i]}}});if(typeof fedAnalysis==='function')html+=fedAnalysis(rows,prev,shown)}catch(e){console.warn('Analyse ignorée',e);html+='<p class=mut>Le rapport est affiché; les statistiques comparatives sont indisponibles.</p>'}}
        html+='<p class=mut>Source : données enregistrées dans les églises de la fédération sélectionnée.</p></div>';
        out.innerHTML=html;window._fedLast={rows,qs:shown};
      }catch(e){
        console.error('Rapport fédéral:',e);
        if(out)out.innerHTML=`<div class="card"><p class=err>Le rapport n’a pas pu être calculé : ${escT(e&&e.message||e||'erreur inconnue')}</p><p class=mut>Les données n’ont pas été supprimées. Vérifiez les dates et réessayez.</p></div>`;
      }
    }

    function printFedReport(){
      if(!window._fedLast)return alert('Affichez d’abord un rapport.');
      const x=window._fedLast,labels={members:'Membres',depts:'Départements',hommes:'Hommes',femmes:'Femmes',enfants:'Enfants',usd:'Entrées USD',cdf:'Entrées CDF',eur:'Entrées EUR',sorties:'Sorties',baptized:'Baptisés (total cumulé)'};
      const period=x.rows.map(r=>'Du '+fedDateFr(r.from)+' au '+fedDateFr(r.to)).join(' | ');
      const fsel=(typeof selectedFed==='function'?selectedFed():(window._fedSession?.fed||'ACO'));const ttl=fsel==='ALL'?'ACO et MIKIN':fsel;
      const html=window.rptPrepare(fedReportHeader()+`<h3>Rapport fédéral — ${fedEscText(ttl)}</h3><p style="text-align:center">Période : <b>${period}</b></p><table><thead><tr><th>Indicateur</th>${x.rows.map(r=>'<th>'+fedEscText(r.fed)+'</th>').join('')}</tr></thead><tbody>${x.qs.map(k=>'<tr><td>'+fedEscText(labels[k]||k)+'</td>'+x.rows.map(r=>'<td><b>'+((k==='usd'||k==='cdf'||k==='eur')?fmt(r[k])+' '+k.toUpperCase():k==='sorties'?`USD ${fmt(r.sortiesUsd)} · CDF ${fmt(r.sortiesCdf)} · EUR ${fmt(r.sortiesEur)}`:fmt(fedMetricValue(r,k)))+'</b></td>').join('')+'</tr>').join('')}</tbody></table><h4>Églises concernées</h4><p>${x.rows.map(r=>'<b>'+fedEscText(r.fed)+'</b> : '+(r.churches.length?r.churches.map(fedEscText).join(', '):'—')).join('<br>')}</p><div style="margin-top:40px;display:flex;justify-content:space-between;gap:40px;text-align:center"><div style="width:48%"><b>Le responsable</b><br><br><br>______________________</div><div style="width:48%"><b>Le Président / Directeur</b><br><br><br>______________________</div></div>`);
      let box=document.getElementById('printBox');if(box)box.remove();box=document.createElement('div');box.id='printBox';box.innerHTML=html;document.body.appendChild(box);
      const cleanup=()=>{box.remove();window.removeEventListener('afterprint',cleanup)};window.addEventListener('afterprint',cleanup);setTimeout(()=>{window.print();setTimeout(cleanup,1200)},80);
    }

    // Exposer les fonctions de l'Espace Admin utilisées par les boutons inline.
    // Elles sont définies dans cette IIFE : sans ces références globales, onclick=... ne pouvait pas les trouver.
    window.adminSpaceUI=adminSpaceUI;
    window.fedAdminLogin=fedAdminLogin;
    window.adminUcoQR=adminUcoQR;
    window.startUcoScan=startUcoScan;
    window.manualUcoToken=manualUcoToken;
    window.verifyUcoToken=verifyUcoToken;
    window.adminQueryUI=adminQueryUI;
    window.fedQueryFederationChanged=fedQueryFederationChanged;
    window.fedQueryReport=fedQueryReport;
    window.printFedReport=printFedReport;
    window.admPickFed=admPickFed;
    window.admShell=admShell;window.admExit=admExit;window.fedOfChurch=fedOfChurch;window.fedChurches=fedChurches;window.fedLog=fedLog;window.fedAfterAuth=fedAfterAuth;
    save();
  }catch(e){console.error('Correctif GCV / Ministère Personnel:',e)}
})();

/* Membres : champ Âge (calculé automatiquement depuis la date de baptême), rétabli après les correctifs précédents */
setTimeout(function(){try{
  const f=S.membres.f,c=S.membres.cols;
  if(!f.some(x=>x[0]==='age')){const i=f.findIndex(x=>x[0]==='categorie');f.splice(i>=0?i+1:f.length,0,['age','Âge'])}
  if(!c.includes('age')){const i=c.indexOf('categorie');c.splice(i>=0?i+1:c.length,0,'age')}
}catch(e){console.error('Âge (membres) :',e)}},120);

/* ===== Messagerie interne (type WhatsApp) + Responsables fédéraux (table à part) ===== */
(function(){
try{
/* comptes de cet appareil + annuaire du serveur (jamais enregistré dans db.users) */
window.gDir=function(){const L=(db&&db.users)||[],D=window.__annu||[];if(!D.length)return L;const o=L.slice();D.forEach(a=>{const i=o.findIndex(u=>u.id===a.id||u.srvId===a.srvId||u.id==='srv'+a.srvId);if(i<0)o.push(a);else o[i]=Object.assign({},o[i],{annu:1,eglise:o[i].eglise||a.eglise})});return o};
const E=esc,nz=t=>ensNorm(t);
const CK='egl_chat_v1';
const C=()=>db.chat||(db.chat=[]);
const isSec=()=>!!me&&me.role==='secretaire';
const church=()=>curEgl()||'';
const hhmm=ts=>new Date(ts).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const dayLabel=d=>{const y=new Date(Date.now()-864e5).toISOString().slice(0,10);return d===today()?'Aujourd’hui':d===y?'Hier':String(d||'').split('-').reverse().join('/')};
const col=n=>['#2a8fe0','#25a55a','#c8962e','#8e44ad','#d35400','#16a085','#c0392b'][[...String(n)].reduce((a,c)=>a+c.charCodeAt(0),0)%7];
const ini=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
function userTag(u){let t=roleLabel(u.role);if(u.role==='departement'&&u.dept)t+=' · '+u.dept;if(!['admin','pasteur','secretaire','departement'].includes(u.role)){const p=u.perms||[],x=[];if(p.includes('developpement'))x.push('Développement');if(p.includes('gcv'))x.push('G.C.V');if(x.length)t+=' · '+x.join(' · ')}return t}

/* Libellé + icône du module */
const mc=MODS.find(x=>x[0]==='contact');if(mc)mc[1]='Messagerie';IC.contact='💬';
/* Tout compte créé dans Utilisateurs a accès à la messagerie avec le Secrétariat */
const _can=can;can=function(m){if(m==='contact'&&me&&!me.blocked)return true;return _can(m)};

/* ---- stockage / synchronisation entre onglets de cet appareil ---- */
/* Modèle simple : un message va d'une personne à une autre. Personnes : u:<compte> ou m:<membre>. Aucun filtre par église. */
const sameEg=(a,b)=>!a||!b||nz(a)===nz(b);
const secOf=(eg,by)=>{const S=gDir().filter(u=>u.role==='secretaire');return(by&&S.find(u=>nz(u.nom)===nz(by)))||S.find(u=>sameEg(u.eglise||db.eg.nom,eg))||S[0]||null};
function chatMigrate(arr){arr.forEach(m=>{if(m.to===undefined&&m.k){const sec='s:'+nz(m.egl||'');if(m.from==='p'){m.from=m.k;m.to=sec}else{m.from=sec;m.to=m.k}}
if(String(m.from).startsWith('s:')){const u=secOf(m.egl,m.by);if(u)m.from='u:'+u.id}
if(String(m.to).startsWith('s:')){const u=secOf(m.egl);if(u)m.to='u:'+u.id}});return arr}
function chatSync(){try{const raw=localStorage.getItem(CK),x=raw?JSON.parse(raw):[],m=new Map(chatMigrate(C()).map(a=>[a.id,a]));if(Array.isArray(x))chatMigrate(x).forEach(b=>{const a=m.get(b.id);if(!a)m.set(b.id,b);else{if(b.r&&!a.r)a.r=1;if(b.d&&!a.d)a.d=b.d}});db.chat=[...m.values()].sort((a,b)=>(a.ts||0)-(b.ts||0))}catch(e){}}
function chatPersist(){try{localStorage.setItem(CK,JSON.stringify(C()));return true}catch(e){return false}}
function pushMsg(o){chatSync();C().push({id:uid(),ts:Date.now(),date:today(),r:0,...o});const ok=chatPersist();save();return ok}

/* ---- personnes ---- */
const myKey=()=>me?'u:'+me.id:'';
function party(k,eg){const t=k[0],id=k.slice(2);if(t==='u'){const u=gDir().find(x=>x.id===id);if(!u)return{k,n:'(compte supprimé)',r:''};const e=u.eglise||'';return{k,n:u.nom,r:userTag(u)+(e&&eg&&!sameEg(e,eg)?' · '+e:'')}}if(t==='m'){const m=db.membres.find(x=>x.id===id);return{k,n:m?m.nom:'(membre supprimé)',r:'Membre'}}return{k,n:'Secrétariat',r:''}}
const inThread=(m,a,b)=>(m.from===a&&m.to===b)||(m.from===b&&m.to===a);

/* ---- conversations et contacts : tout compte voit tous les autres comptes ---- */
function convs(){const me_=myKey(),map=new Map();C().filter(m=>m.from===me_||m.to===me_).forEach(m=>{const o=m.from===me_?m.to:m.from;let v=map.get(o);if(!v){v={k:o,last:m,un:0};map.set(o,v)}v.last=m;if(m.to===me_&&!m.r)v.un++});return[...map.values()].sort((a,b)=>b.last.ts-a.last.ts)}
const roleRank=u=>u.role==='secretaire'?0:u.role==='admin'?1:2;
function teamFor(){const eg=church(),sec=me.role==='secretaire',sup=!!me.sup;return gDir().filter(u=>u.id!==me.id&&!u.blocked&&!(window.__annu&&window.__annu.length&&u.id==='adm'&&!u.annu)&&(sup||sameEg(u.eglise||db.eg.nom,eg)||(sec&&u.role==='secretaire'))).sort((a,b)=>((sameEg(b.eglise||db.eg.nom,eg)?1:0)-(sameEg(a.eglise||db.eg.nom,eg)?1:0))||roleRank(a)-roleRank(b)||nz(a.nom).localeCompare(nz(b.nom))).map(u=>'u:'+u.id)}
function itemHTML(k,c){const p=party(k,church()),l=c&&c.last,t=l?(new Date(l.ts).toDateString()===new Date().toDateString()?hhmm(l.ts):new Date(l.ts).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})):'';return `<div class="ci${window._chatSel===k?' on':''}" onclick="chatOpen('${E(k)}')"><div class=av style="background:${col(p.n)}">${E(ini(p.n))}</div><div class=mid><div class=nm>${E(p.n)}</div><div class=sn>${l?(l.from===myKey()?'Vous : ':'')+E(String(l.txt||l.sticker|| (l.file?'📎 Pièce jointe':'' )||'').slice(0,50)):E(p.r||'')}</div></div><div class=tm>${t}${c&&c.un?`<br><span class=ub>${c.un}</span>`:''}</div></div>`}
function chatListHTML(){const cs=convs(),have=new Set(cs.map(c=>c.k));let s=cs.map(c=>itemHTML(c.k,c)).join('');const team=teamFor().filter(k=>!have.has(k));if(team.length)s+='<div class=dsep style="margin:8px auto">Contacts : démarrer une conversation</div>'+team.map(k=>itemHTML(k)).join('');return s||'<p class=mut style="padding:12px">Aucun contact.</p>'}
function chatListPaint(){const b=$('chatList');if(!b)return;const s=chatListHTML();if(b.dataset.sig!==s){b.dataset.sig=s;b.innerHTML=s}}

/* ---- écran de messagerie du personnel ---- */
function chatHostHTML(){const sel=window._chatSel,p=sel?party(sel,church()):null;
let s=`<div class="card chatc"><div class="chat${sel?' sel':''}"><div class=cl><div class=cs><input id=chatQ placeholder="🔍 Chercher un membre ou un responsable" oninput=chatSearch() autocomplete=off></div><div id=chatRes></div><div id=chatList></div></div>`;
s+=`<div class=ct><div class=cth><button onclick=chatBack()>←</button><div><b>${sel?E(p.n):'Messagerie'}</b><br><small>${sel?E(p.r||''):'Choisissez une conversation'}</small></div></div>`;
if(!sel)s+=`<div class=cms style="align-items:center;justify-content:center;color:var(--mut);text-align:center">Sélectionnez une conversation ou cherchez quelqu’un.</div></div>`;
else s+=`<div class=cms id=chatMsgs></div><div class=ctc><textarea id=chatTxt rows=1 placeholder="Écrire un message" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!/Mobi|Android/i.test(navigator.userAgent)){event.preventDefault();chatSend()}"></textarea><button class=pri onclick=chatSend() aria-label="Envoyer">➤</button></div></div>`;
return s+'</div></div>'}
function chatRender(){const h=$('chatHost');if(!h)return;h.innerHTML=chatHostHTML();chatPaint(1);chatListPaint();const t=$('chatTxt');if(t&&innerWidth>760)t.focus()}
window.chatOpen=function(k){window._chatSel=k;chatRender()};
window.chatBack=function(){window._chatSel=null;chatRender()};
window.chatSearch=function(){const q=nz($('chatQ').value),R=$('chatRes');if(q.length<2){R.innerHTML='';return}let ms=[];try{ms=own(db.membres).filter(m=>nz(m.nom).includes(q)).slice(0,20).map(m=>'m:'+m.id)}catch(e){}const us=teamFor().filter(k=>nz(party(k).n).includes(q));R.innerHTML='<div class=dsep style="margin:6px auto">Résultats</div>'+([...us,...ms].map(k=>itemHTML(k)).join('')||'<p class=mut style="padding:8px">Aucun résultat.</p>')};
window.chatSend=function(){const t=($('chatTxt')||{}).value?.trim(),k=window._chatSel;if(!t||!k)return;if(!pushMsg({egl:church()||'',from:myKey(),to:k,by:me.nom,txt:t}))alert('Message enregistré, mais la mémoire de l’appareil est presque pleine.');$('chatTxt').value='';chatPaint(1);chatListPaint()};

/* ---- espace membre : écrire à tous les responsables de l'église ---- */
const mEgl=m=>m.egl||db.eg.nom||'';
function memberContacts(m){const eg=mEgl(m);let L=gDir().filter(u=>!u.blocked&&((u.role==='admin'&&u.sup)||sameEg(u.eglise||db.eg.nom,eg)));if(!L.some(u=>u.role==='secretaire'))L=gDir().filter(u=>!u.blocked);return L.sort((a,b)=>roleRank(a)-roleRank(b)||nz(a.nom).localeCompare(nz(b.nom))).map(u=>'u:'+u.id)}
function memberChatCard(m){const L=memberContacts(m);if(!L.includes(window._chatTo))window._chatTo=L[0]||'';const opts=L.map(k=>{const p=party(k),un=C().filter(x=>x.to==='m:'+m.id&&x.from===k&&!x.r).length;return `<option value="${E(k)}"${k===window._chatTo?' selected':''}>${E(p.n)}${p.r&&p.r!==p.n?' — '+E(p.r):''}${un?' ('+un+' nouveau)':''}</option>`}).join('');
return `<div class=card style="max-width:none;text-align:left;padding:18px"><h3 style="margin:0 0 6px">💬 Messagerie</h3><p class=mut>Écrivez au secrétariat, à l’administrateur ou aux responsables de votre église : les réponses apparaissent ici.</p><label>Écrire à</label><select id=chatTo onchange="chatMemberTo(this.value)">${opts}</select><div class=chat1 style="margin-top:8px"><div class=ct style="height:380px"><div class=cms id=chatMsgs data-mid="${E(m.id)}" data-to="${E(window._chatTo)}"></div><div class=ctc><textarea id=chatTxt rows=1 placeholder="Écrire un message" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!/Mobi|Android/i.test(navigator.userAgent)){event.preventDefault();chatMemberSend('${E(m.id)}')}"></textarea><button class=pri onclick="chatMemberSend('${E(m.id)}')" aria-label="Envoyer">➤</button></div></div></div></div>`}
window.chatMemberTo=function(k){window._chatTo=k;const b=$('chatMsgs');if(b){b.dataset.to=k;b.dataset.sig=''}chatPaint(1)};
window.chatMemberSend=function(mid){const m=db.membres.find(x=>x.id===mid),t=($('chatTxt')||{}).value?.trim();if(!m||!t||!window._chatTo)return;if(!pushMsg({egl:mEgl(m),from:'m:'+m.id,to:window._chatTo,by:m.nom,txt:t}))alert('Message enregistré, mais la mémoire de l’appareil est presque pleine.');$('chatTxt').value='';chatPaint(1)};
const _mh=memberHome;memberHome=function(mid){window._gMember=mid;_mh(mid);try{const m=db.membres.find(x=>x.id===mid),f=$('f_mtype');if(m&&f){const c=f.closest('.card');c.querySelector('h3').textContent='📄 Demande officielle (transfert, document)';c.insertAdjacentHTML('beforebegin',memberChatCard(m));chatPaint(1)}}catch(e){console.error(e)}};

/* ---- affichage des bulles (commun) ---- */
function chatPaint(force){const box=$('chatMsgs');if(!box)return;let X,A;
if(box.dataset.mid){A='m:'+box.dataset.mid;X=box.dataset.to}else if(me){A=myKey();X=window._chatSel}else return;
if(!X)return;
const L=C().filter(x=>inThread(x,A,X));let ch=false;
if(!document.hidden)L.forEach(x=>{if(x.to===A&&!x.r){x.r=1;ch=true}});if(ch){chatPersist();save()}
const sig=X+'|'+L.length+'|'+L.map(x=>(x.r?1:0)+(x.d?2:0)+(x._su?4:0)).join('')+'|'+(L.length?L[L.length-1].id:'');
if(!force&&box.dataset.sig===sig)return;box.dataset.sig=sig;
const near=force||box.scrollHeight-box.scrollTop-box.clientHeight<80;let s='',d='';
L.forEach(x=>{if(x.date!==d){d=x.date;s+=`<div class=dsep>${dayLabel(d)}</div>`}const mine=x.from===A;s+=`<div class="bb${mine?' me':''}">${E(String(x.txt||x.sticker||'')).replace(/\n/g,'<br>')}${window.gAtt?gAtt(x):''}<span class=mt>${hhmm(x.ts)}${mine?` <span class="tk${x.r?' rd':''}">${x.r?'✓✓':x.d?'✓✓':(window.GS&&GS.status().cfg&&!(x._su&&x._su>=(x.u||0))?'🕓':'✓')}</span>`:''}</span></div>`});
box.innerHTML=s||'<div class=dsep>Aucun message. Écrivez le premier.</div>';if(near)box.scrollTop=box.scrollHeight}

/* ---- notification + pastille ---- */
function unreadN(){return me?C().filter(x=>x.to===myKey()&&!x.r).length:0}
function chatBadge(){const a=$('n_contact');if(!a||!me)return;const n=unreadN();a.innerHTML=IC.contact+' '+lab('contact')+(n?` <span class=tag style="background:var(--ko);color:#fff">${n}</span>`:'');if(n>(window._chatUn||0)&&cur!=='contact'){const l=[...C()].reverse().find(x=>!x.r&&x.to===myKey());if(l)toast('💬',party(l.from).n,String(l.txt||l.sticker||'').slice(0,60),()=>go('contact'))}window._chatUn=n}
const poll=()=>{try{chatSync();chatPaint();chatListPaint();chatBadge()}catch(e){}};
setInterval(poll,3000);setTimeout(poll,1200);
window.addEventListener('storage',e=>{if(e.key===CK)poll()});
window.__gchat={persist:chatPersist,poll:poll,paint:function(){try{chatSync();chatPaint();chatListPaint();chatBadge()}catch(e){}}};

/* ---- module « Messagerie » ---- */
const _vc=V.contact;V.contact=function(){return `<div id=chatHost>${chatHostHTML()}</div><details class=card><summary><b>📂 Site public, documents et anciens messages</b></summary>${_vc()}</details>`};
const _pc=P.contact;P.contact=function(){chatPaint(1);chatListPaint();if(_pc)_pc()};

/* ---- styles ---- */
const st=document.createElement('style');st.textContent=`
.chatc{padding:0;overflow:hidden}
.chat{display:grid;grid-template-columns:320px 1fr;height:min(72vh,640px);min-height:420px}
.cl{border-right:1px solid var(--bd);overflow:auto;background:#fff}
.cs{padding:8px;position:sticky;top:0;background:#fff;border-bottom:1px solid var(--bd);z-index:1}
.ci{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid #eef2f5;cursor:pointer}
.ci:hover,.ci.on{background:#e6edf2}
.av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;flex:none}
.ci .mid{flex:1;min-width:0}.ci .nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ci .sn{font-size:13px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ci .tm{font-size:11px;color:var(--mut);text-align:right}
.ub{background:#25a55a;color:#fff;border-radius:99px;font-size:11px;padding:1px 7px;display:inline-block;margin-top:3px}
.ct{display:flex;flex-direction:column;min-width:0;min-height:0;background:#efe9df}
.cth{display:flex;gap:10px;align-items:center;padding:8px 12px;background:var(--pri);color:#fff}
.cth button{width:auto;display:none;background:transparent;color:#fff;border-color:#ffffff66}
.cms{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:4px;min-height:0}
.bb{max-width:82%;align-self:flex-start;padding:6px 10px 4px;border-radius:10px;background:#fff;box-shadow:0 1px 1px #0002;word-break:break-word}
.bb.me{align-self:flex-end;background:#dcf8c6}
.bb small.by{display:block;font-weight:600;color:var(--pri);font-size:12px}
.bb .mt{display:block;text-align:right;font-size:11px;color:var(--mut)}
.bb .tk.rd{color:#2a8fe0}
.dsep{align-self:center;background:#e1ddd0;border-radius:8px;padding:2px 10px;font-size:12px;color:#555;margin:6px 0;text-align:center}
.ctc{display:flex;gap:6px;align-items:flex-end;padding:8px;background:#f0f0f0}
.ctc textarea{min-height:40px;max-height:120px;resize:none;border-radius:20px;padding:9px 14px}
.ctc>button{width:44px;height:44px;border-radius:50%;padding:0;flex:none}
.chat1{border:1px solid var(--bd);border-radius:10px;overflow:hidden}
@media(max-width:760px){.chat{grid-template-columns:1fr}.chat.sel .cl{display:none}.chat:not(.sel) .ct{display:none}.cth button{display:block}}
`;document.head.appendChild(st);

/* ===== Responsables fédéraux : rôles et tâches attribués individuellement par l'Admin ===== */
const FED_TASKS=[['bdd','Interroger la BDD'],['rapport','Rapports fédéraux'],['graphiques','Graphiques'],['statistiques','Statistiques et analyse'],['courrier','Circuit courrier'],['impression','Impression / export des rapports'],['plan_action','Consulter le plan d’action du département rattaché'],['plan_action_print','Imprimer le plan d’action du département rattaché'],['biens_audit','Audit : consulter les biens enregistrés et archivés (lecture seule)'],['dept_chat','Messagerie avec le département rattaché'],['membres_total','1. Total cumul des membres'],['depts_total','2. Total des départements créés'],['hommes_total','3. Total cumul des hommes'],['femmes_total','4. Total cumul des femmes'],['enfants_total','5. Total cumul des enfants'],['usd_total','6. Total cumul des entrées de fonds USD'],['cdf_total','7. Total cumul des entrées de fonds CDF'],['eur_total','8. Total cumul des entrées de fonds EUR'],['sorties_total','9. Total cumul des sorties de fonds'],['baptises','10. Afficher tous les baptisés'],['rap_tresorier','Rapport du Trésorier (financier, par devise)'],['rap_secretaire','Rapport du Secrétaire (administratif et statistique)'],['rap_compiler','Compiler les données des églises et districts'],['rap_generer','Générer le rapport général'],['rap_donateurs','Liste détaillée des donateurs et classements Top 3'],['rap_baptises','Statistiques des baptisés'],['rap_comparaison','Comparaison des deux dernières années'],['rap_presidents','Consulter les rapports des présidents de fédération (UCO)'],['rap_export','Exports PDF / Excel des rapports'],['rap_historique','Historique des rapports générés']];
const FED_ACTIONS=[['view','Consulter'],['add','Ajouter / lancer'],['edit','Modifier'],['delete','Supprimer']];window.FED_TASKS_X=FED_TASKS;window.initFedRightsX=initFedRights;
const RAP_BY_ROLE=role=>{const r=String(role||'');const v={view:true,add:true,edit:false,delete:false},A={view:true,add:true,edit:true,delete:true},o={};
  const give=(ks,x)=>ks.forEach(k=>o['rap_'+k]=x);
  if(/pr[ée]sident/i.test(r))give(['tresorier','secretaire','compiler','generer','donateurs','baptises','comparaison','presidents','export','historique'],A);
  else if(/tr[ée]sor/i.test(r))give(['tresorier','donateurs','comparaison','export','historique'],v);
  else if(/secr[ée]taire/i.test(r))give(['secretaire','compiler','generer','baptises','comparaison','export','historique'],v);
  return o};
function defaultFedTasks(role){const o={};FED_TASKS.forEach(([k])=>o[k]={view:false,add:false,edit:false,delete:false});return o}
function fedRespById(id){fedRespInit();const k=String(id||'').replace(/^fr:/,'');return db.fedResp.find(x=>x.id===k)||null}
function initFedRights(r){
  r.fedRole=r.fedRole||'Responsable fédéral';
  r.fedTasks=r.fedTasks||{};
  FED_TASKS.forEach(([k])=>{
    if(k==='eur_total'&&!r.fedTasks[k]&&r.fedTasks.usd_total&&r.fedTasks.usd_total.view)r.fedTasks[k]={...r.fedTasks.usd_total};
    if(!r.fedTasks[k])r.fedTasks[k]={view:false,add:false,edit:false,delete:false}; /* aucun droit sans attribution explicite */
    FED_ACTIONS.forEach(([a])=>r.fedTasks[k][a]=!!r.fedTasks[k][a]);
  });
  return r.fedTasks;
}
function fedCan(task,action='view',session){
  const r=fedRespById(session?.user||window._fedSession?.user);
  if(!r)return false;
  initFedRights(r);
  return !!r.fedTasks?.[task]?.[action] && !r.blocked;
}
function fedRightsSummary(r){
  initFedRights(r);
  return FED_TASKS.filter(([k])=>r.fedTasks[k]?.view).map(([,l])=>l).join(' · ')||'Aucune tâche attribuée';
}
/* ===== Responsables fédéraux ACO / MIKIN / UCO : table à part (db.fedResp), sans droits détaillés ===== */
function fedRespInit(){if(db.fedAccountsReset){db.fedResp=Array.isArray(db.fedResp)?db.fedResp:[];return}db.fedResp=db.fedResp||[];let changed=false;if(!db.fedRespSeeded){[['ACO','Responsable ACO','aco','aco@2026'],['MIKIN','Responsable MIKIN','mikin','mikin@2026'],['UCO','Responsable UCO','uco','uco@2026']].forEach(([f,n,l,p])=>{if(!db.fedResp.some(x=>x.fed===f)){const r={id:'fb_'+f.toLowerCase(),fed:f,nom:n,login:l,pw:h('egl|'+p),created:today(),fedRole:'Responsable fédéral',fedDept:'',fedTasks:{}};initFedRights(r);db.fedResp.push(r);changed=true}});db.fedRespSeeded=1;changed=true}if(!db.fedPwFixed2&&!db.fedAccountsReset){const D={ACO:['Responsable ACO','aco','aco@2026'],MIKIN:['Responsable MIKIN','mikin','mikin@2026'],UCO:['Responsable UCO','uco','uco@2026']};Object.keys(D).forEach(f=>{let r=db.fedResp.find(x=>x.fed===f&&String(x.login||'').trim().toLowerCase()===D[f][1]);if(!r)r=db.fedResp.find(x=>x.id==='fb_'+f.toLowerCase());if(!r){r={id:'fb_'+f.toLowerCase(),fed:f,nom:D[f][0],login:D[f][1],created:today(),fedRole:'Responsable fédéral',fedDept:'',fedTasks:{}};db.fedResp.push(r);r.pw=pwNew(r,D[f][2]);r.blocked=false}});try{localStorage.removeItem('egl_face_lock');db.fedResp.forEach(r=>{localStorage.removeItem('egl_uco_pw_try_'+r.id);localStorage.removeItem('egl_face_try_'+r.id)})}catch(e){}db.fedPwFixed2=1;changed=true}db.fedResp.forEach(r=>{const before=JSON.stringify(r.fedTasks||{});initFedRights(r);if(r.fedRole===undefined){r.fedRole='Responsable fédéral';changed=true}if(JSON.stringify(r.fedTasks)!==before)changed=true});if(window.fedPostesSeed&&window.fedPostesSeed())changed=true;if(changed)save()}
window.fedRespInit=fedRespInit;fedRespInit();
window.fedRespById=fedRespById;window.initFedRights=initFedRights;window.fedCan=fedCan;window.fedRightsSummary=fedRightsSummary;
window.fedRespFind=function(nom){fedRespInit();const n=String(nom||'').trim().toLowerCase();return n?db.fedResp.find(x=>String(x.nom||'').trim().toLowerCase()===n||String(x.login||'').trim().toLowerCase()===n):null};
function fedRespCard(){fedRespInit();return `<div class=card><div class=row><h3>🏛️ Responsables fédéraux</h3><button class=pri onclick="frmFedResp()">+ Ajouter</button></div><p class=mut>Les rôles et tâches sont attribués individuellement par l’Admin. Chaque responsable ne peut utiliser que les tâches qui lui sont accordées.</p><div class=tw><table><tr><th>Fédération</th><th>Nom</th><th>Identifiant</th><th>Rôle</th><th>Connexion</th><th>Tâches autorisées</th><th>État</th><th></th></tr>${db.fedResp.map(r=>{initFedRights(r);return `<tr><td><b>${E(r.fed)}</b></td><td>${E(r.nom)}</td><td>${E(r.login)}</td><td>${E(r.fedRole||'Responsable fédéral')}</td><td>${r.fed==='UCO'?(r.face?'🔑 + 📷 Visage ✅':'🔑 + 📷 <b>Visage à enregistrer</b> ⚠️'):'🔑 Mot de passe'}</td><td><small>${E(fedRightsSummary(r))}</small></td><td>${r.blocked?'Bloqué':'Actif'}</td><td><button onclick="frmFedResp('${E(r.id)}')">✎</button> <button onclick="delFedResp('${E(r.id)}')">🗑</button></td></tr>`}).join('')}</table></div></div>`}
const _vu=V.users;V.users=function(){return _vu()+fedRespCard()};
window.frmFedResp=function(id){if((me.role!=='admin'&&!GL(['users'],'edit')))return;window._frId=id||'';window._frFace=null;const r=id?db.fedResp.find(x=>x.id===id):{fed:'ACO',nom:'',login:'',fedRole:'Responsable fédéral',fedDept:'',fedTasks:{}};initFedRights(r);$('main').innerHTML=`<div class=card><h3>${id?'Modifier':'Nouveau'} responsable fédéral</h3><label>Fédération</label><select id=fr_fed onchange="$('frFaceBox').style.display=this.value==='UCO'?'block':'none'">${Array.from(new Set([...(window.entMerge?entMerge():['ACO','MIKIN','UCO']),...(db.fedResp||[]).map(x=>x.fed),...(db.eglises||[]).map(x=>x.federation||x.fed),...(db.eg?[db.eg.federation||db.eg.fed]:[])].map(x=>String(x||'').trim()).filter(x=>x&&!(window.entGone&&entGone(x))))).sort((a,b)=>a.localeCompare(b)).map(f=>`<option${f===r.fed?' selected':''}>${E(f)}</option>`).join('')}</select><label>Nom du responsable</label><input id=fr_nom value="${E(r.nom||'')}"><label>Identifiant (login)</label><input id=fr_login value="${E(r.login||'')}" autocapitalize=off autocomplete=off><label>Adresse e-mail (vérification de sécurité à la connexion)</label><input id=fr_email type=email value="${E(r.email||'')}" autocapitalize=off autocomplete=off placeholder="nom@exemple.com"><label>Département fédéral</label><select id=fr_dept><option value=''>-- Choisir --</option>${window.sysDepts(['Musique','Mifem','Dorcas','Coordinateur missionnaire','Ministère de publication','Jeunesse Adventiste (J.A)','Ministère des enfants','Communication','Éducation','Vie et familles','École du sabbat','Développement','G.C.V']).map(d=>`<option value="${E(d)}"${r.fedDept===d?' selected':''}>${E(d)}</option>`).join('')}</select><label>Rôle attribué par l’Admin</label><input id=fr_role value="${E(r.fedRole||'Responsable fédéral')}"><label>Mot de passe ${id?'(laisser vide pour ne pas changer)':''}</label><input id=fr_pw type=password autocomplete=new-password autocapitalize=off><div id=frFaceBox class=card style="background:#f7f9fb;margin-top:12px;display:${r.fed==='UCO'?'block':'none'}"><b>📷 Visage du responsable UCO</b><p class=mut>Le visage est pris par la caméra (3 captures) et enregistré dans la base utilisateur. À la connexion (étape 2/2), la caméra le compare à celui-ci.</p><div id=frFaceSt>${r.face?'✅ Visage enregistré le '+E(r.face.at||''):'⚠️ Aucun visage enregistré : ce responsable ne pourra pas se connecter.'}</div>${r.face&&r.face.img?`<img alt="" src="${SU(r.face.img)}" style="width:84px;border-radius:8px;margin-top:6px">`:''}<div id=frFaceCam></div><div class=row style="justify-content:flex-start;margin-top:8px"><button type=button onclick=frFaceStart()>📷 ${r.face?'Refaire':'Enregistrer'} le visage</button>${r.face?'<button type=button onclick=frFaceClear()>Effacer</button>':''}</div></div><h4 style="margin:16px 0 6px">🔐 Tâches et droits de ce responsable</h4><p class=mut><small>Cochez uniquement les tâches et questions des rapports que ce responsable peut effectuer. Aucune case cochée = aucun accès. Ces droits s’appliquent à sa session fédérale.</small></p><div class=tw><table><tr><th>Tâche</th>${FED_ACTIONS.map(x=>`<th>${x[1]}</th>`).join('')}</tr>${FED_TASKS.map(([k,l])=>{const a=r.fedTasks[k]||{};return `<tr><td><b>${E(l)}</b></td>${FED_ACTIONS.map(([act])=>`<td><input type=checkbox class=fed_act data-task="${k}" data-act="${act}"${a[act]?' checked':''}></td>`).join('')}</tr>`}).join('')}</table></div><label class=ck style="margin-top:12px"><input type=checkbox id=fr_bl${r.blocked?' checked':''}> Compte bloqué</label><p id=fr_err class=err></p><div class=row><button class=pri onclick="svFedResp('${id||''}')">Enregistrer</button><button onclick="go('users')">Annuler</button></div></div>`};
window.frFaceClear=function(){window._frFace='clear';window.faceStop&&window.faceStop();$('frFaceSt').textContent='Visage effacé (à valider avec Enregistrer).'};
window.svFedResp=function(id){if((me.role!=='admin'&&!GL(['users'],'edit')))return;const o={fed:$('fr_fed').value,nom:$('fr_nom').value.trim(),login:$('fr_login').value.trim(),email:(($('fr_email')&&$('fr_email').value)||'').trim().toLowerCase(),fedRole:$('fr_role').value.trim()||'Responsable fédéral',fedDept:($('fr_dept')&&$('fr_dept').value)||'',blocked:$('fr_bl').checked,faceReq:!!(window._frFace&&window._frFace!=='clear'),fedTasks:{}};FED_TASKS.forEach(([k])=>{o.fedTasks[k]={};FED_ACTIONS.forEach(([a])=>{const c=document.querySelector(`.fed_act[data-task="${k}"][data-act="${a}"]`);o.fedTasks[k][a]=!!c?.checked})});const pw=$('fr_pw').value,e=t=>$('fr_err').textContent=t;if(!o.nom||!o.login)return e('Nom et identifiant obligatoires.');if(o.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email))return e('Adresse e-mail invalide.');if(!o.fedRole)return e('Indiquez le rôle de ce responsable.');if(!id&&!pw)return e('Choisissez un mot de passe.');if(db.fedResp.some(x=>x.id!==id&&x.login.toLowerCase()===o.login.toLowerCase()))return e('Cet identifiant existe déjà.');const fc=window._frFace;window._frFace=null;window.faceStop&&window.faceStop();if(id){const r=db.fedResp.find(x=>x.id===id);Object.assign(r,o);if(pw)r.pw=pwNew(r,pw);if(fc==='clear'){r.face=null;r.faceOn=false}else if(fc){r.face=fc;r.faceOn=false}initFedRights(r)}else{const r={id:uid(),...o,pw:h('egl|'+pw),created:today(),face:fc&&fc!=='clear'?fc:null};initFedRights(r);db.fedResp.push(r)}log((id?'Modification':'Création')+' responsable fédéral : '+o.fed+' — '+o.nom+' — rôle '+o.fedRole);save();go('users')};
window.delFedResp=async function(id){if((me.role!=='admin'&&!GL(['users'],'delete')))return;const r=db.fedResp.find(x=>x.id===id);if(!r)return;if(!(await ensAsk('Supprimer le responsable « '+r.nom+' » ('+r.fed+') ?')))return;db.fedResp=db.fedResp.filter(x=>x.id!==id);log('Suppression responsable fédéral : '+r.nom);save();go('users')};
}catch(e){console.error('Messagerie / Responsables fédéraux :',e)}
})();

/* ===== Reconnaissance faciale (responsables fédéraux) : moteur précis en ligne + mode local de secours ===== */
(function(){
try{
const E=esc;
const BASES=['https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/','https://fastly.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/','https://gcore.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/','https://unpkg.com/@vladmandic/face-api@1.7.13/'];
const SEUIL=0.5,MAXT=3,LOCKMIN=30,LBP_MAX=1.6;
let stream=null,state='idle',loadP=null,retryAt=0;
const faceReady=()=>state==='fa'&&!!window.faceapi;
/* ---------- chargement du moteur précis : plusieurs miroirs, cache local, jamais bloquant ---------- */
/* MAJ 08/12 Lot 2 — INTÉGRITÉ : chaque fichier face-api (script + modèles) est vérifié par empreinte SHA-384 (crypto.subtle) AVANT injection.
   Empreintes attendues : window.GEGISS_FACE_SRI (assets/js/face-sri.js, généré par « php security/scripts/preparer-ressources.php »).
   Empreinte absente / différente / crypto indisponible → fichier REFUSÉ → le moteur en ligne échoue proprement → mode local de secours (lbp). Jamais bloquant. */
const FACE_CACHE='gegiss-face-v2';
function sriFiles(){const o=window.GEGISS_FACE_SRI;return o&&o.files&&typeof o.files==='object'?o.files:{}}
async function sriCheck(rel,buf){const exp=sriFiles()[rel];if(!exp)throw new Error('empreinte non fournie : '+rel);
 if(!window.crypto||!crypto.subtle)throw new Error('vérification impossible (connexion non sécurisée)');
 const u=new Uint8Array(await crypto.subtle.digest('SHA-384',buf));let b='';for(let k=0;k<u.length;k++)b+=String.fromCharCode(u[k]);
 if('sha384-'+btoa(b)!==exp)throw new Error('empreinte différente : '+rel)}
function cachePatch(){if(window._faceFetchPatched||!window.fetch)return;window._faceFetchPatched=1;const f0=window.fetch.bind(window);
 window.fetch=async function(u,o){const url=typeof u==='string'?u:(u&&u.url)||'';const m=/face-api@[^\/]+\/((?:dist|model)\/[^?#]+)/.exec(url);if(!m)return f0(u,o);const rel=m[1];
  const mk=(buf,ct)=>new Response(buf,{status:200,headers:{'Content-Type':ct||'application/octet-stream'}});
  let c=null;try{if(window.caches)c=await caches.open(FACE_CACHE)}catch(e){}
  if(c){try{const hit=await c.match(url);if(hit){const buf=await hit.arrayBuffer();try{await sriCheck(rel,buf);return mk(buf,hit.headers.get('Content-Type'))}catch(e){await c.delete(url)}}}catch(e){}}
  const r=await f0(u,o);if(!r||!r.ok)return r;const ct=r.headers.get('Content-Type');const buf=await r.arrayBuffer();
  try{await sriCheck(rel,buf)}catch(e){try{console.warn('[GEGISS] face-api refusé (',rel,') :',e.message)}catch(x){}throw e}
  if(c){try{await c.put(url,mk(buf.slice(0),ct))}catch(e){}}
  return mk(buf,ct)}}
function loadScript(url,ms){return new Promise(async(res,rej)=>{let done=false;const end=(f,v)=>{if(done)return;done=true;clearTimeout(t);f(v)};const t=setTimeout(()=>end(rej,new Error('délai')),ms);
 try{const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);const src=URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'text/javascript'}));
  const s=document.createElement('script');s.src=src;s.onload=()=>window.faceapi?end(res):end(rej,new Error('bibliothèque vide'));s.onerror=()=>{s.remove();end(rej,new Error('inaccessible'))};document.head.appendChild(s)}catch(e){end(rej,e)}})}
async function loadEngine(){cachePatch();
 if(!window.faceapi){let ok=false;for(const b of BASES){try{await loadScript(b+'dist/face-api.js',9000);ok=true;break}catch(e){}}if(!ok)throw new Error('bibliothèque faciale inaccessible')}
 let last=null;for(const b of BASES){try{const M=b+'model/';await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(M),faceapi.nets.faceLandmark68Net.loadFromUri(M),faceapi.nets.faceRecognitionNet.loadFromUri(M)]);return}catch(e){last=e}}
 throw last||new Error('modèles inaccessibles')}
window.faceLoad=function(force){if(faceReady())return Promise.resolve('fa');if(loadP&&!force)return loadP;if(state==='lbp'&&!force&&Date.now()<retryAt)return Promise.resolve('lbp');
 state='loading';paintEng();return loadP=loadEngine().then(()=>{state='fa';loadP=null;paintEng();return 'fa'}).catch(e=>{state='lbp';retryAt=Date.now()+60000;loadP=null;paintEng();return 'lbp'})};
window.faceEngine=()=>state;
function paintEng(){const el=document.getElementById('fcEng');if(!el)return;el.innerHTML=state==='fa'?'🟢 Moteur précis actif':state==='loading'?'⏳ Chargement du moteur précis (le mode local fonctionne déjà)…':'🟠 Mode local simplifié (moteur en ligne indisponible) — moins précis'}
/* ---------- caméra : s'ouvre toujours en premier ---------- */
window.faceStop=function(){try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}stream=null};
window.camErr=function(e){const n=e&&e.name;return '<span class=err>❌ '+(!navigator.mediaDevices?'La caméra n’est pas disponible ici : ouvrez l’application avec Chrome (adresse https:// ou fichier local) et autorisez la caméra.':n==='NotAllowedError'||n==='SecurityError'?'Caméra refusée : autorisez la caméra pour ce site dans le navigateur, puis réessayez.':n==='NotFoundError'||n==='OverconstrainedError'?'Aucune caméra trouvée sur cet appareil.':n==='NotReadableError'?'La caméra est utilisée par une autre application : fermez-la puis réessayez.':'Impossible d’ouvrir la caméra : '+E((e&&e.message)||e))+'</span>'};
window.faceCam=async function(box){window.faceStop();if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Object.assign(new Error('pas de caméra'),{name:'NoMedia'});
 box.innerHTML='<div style="position:relative;width:100%;max-width:340px;margin:6px auto"><video id=fcVid autoplay playsinline muted style="width:100%;border-radius:12px;background:#000;transform:scaleX(-1);display:block"></video><div style="position:absolute;left:50%;top:50%;width:46%;height:72%;transform:translate(-50%,-50%);border:3px dashed rgba(255,255,255,.85);border-radius:50%;pointer-events:none;box-shadow:0 0 0 999px rgba(0,0,0,.18)"></div></div><p id=fcEng class=mut style="text-align:center;font-size:12px;margin:2px"></p>';
 const v=$('fcVid');try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})}catch(e){if(e&&(e.name==='OverconstrainedError'||e.name==='NotFoundError'))stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});else throw e}
 v.srcObject=stream;try{await v.play()}catch(e){}await new Promise(r=>{if(v.videoWidth)return r();v.onloadeddata=r;setTimeout(r,3000)});paintEng();return v};
/* ---------- empreinte locale (LBP) : fonctionne sans bibliothèque ni Internet ---------- */
const UNI=(()=>{const t=new Array(256);let n=0;for(let c=0;c<256;c++){let tr=0;for(let i=0;i<8;i++){const a=(c>>i)&1,b=(c>>((i+1)%8))&1;if(a!==b)tr++}t[c]=tr<=2?n++:58}return t})();
function lbpDesc(v){const W=64,H=80,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true}),vw=v.videoWidth||v.naturalWidth||v.width||640,vh=v.videoHeight||v.naturalHeight||v.height||480,cw=Math.min(vw,vh)*0.62,ch=Math.min(vw,vh)*0.80;
 x.drawImage(v,(vw-cw)/2,(vh-ch)/2,cw,ch,0,0,W,H);const d=x.getImageData(0,0,W,H).data,g=new Float32Array(W*H);for(let i=0;i<W*H;i++)g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
 let m=0;for(let i=0;i<g.length;i++)m+=g[i];m/=g.length;let s=0;for(let i=0;i<g.length;i++)s+=(g[i]-m)*(g[i]-m);s=Math.sqrt(s/g.length);if(s<14)return null;
 const q=new Uint8Array(W*H),hs=new Array(256).fill(0);for(let i=0;i<g.length;i++){q[i]=Math.max(0,Math.min(255,g[i]|0));hs[q[i]]++}let cum=0;const lut=new Uint8Array(256);for(let i=0;i<256;i++){cum+=hs[i];lut[i]=Math.round(cum/g.length*255)}for(let i=0;i<q.length;i++)q[i]=lut[q[i]];
 const GX=4,GY=5,cwid=(W-2)/GX,chei=(H-2)/GY,B=59,H1=new Float32Array(GX*GY*B),nb=[[-1,-1],[-1,0],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1]];
 for(let y=1;y<H-1;y++)for(let xx=1;xx<W-1;xx++){const cv=q[y*W+xx];let code=0;for(let k=0;k<8;k++)if(q[(y+nb[k][0])*W+xx+nb[k][1]]>=cv)code|=1<<k;const cell=Math.min(GY-1,((y-1)/chei)|0)*GX+Math.min(GX-1,((xx-1)/cwid)|0);H1[cell*B+UNI[code]]++}
 const out=[];for(let c2=0;c2<GX*GY;c2++){let t=0;for(let b=0;b<B;b++)t+=H1[c2*B+b];for(let b=0;b<B;b++)out.push(+Math.sqrt(H1[c2*B+b]/(t||1)).toFixed(3))}return out}
window._lbpDesc=lbpDesc;
const dist=(a,b)=>{let s=0;for(let i=0;i<a.length;i++){const t=a[i]-b[i];s+=t*t}return Math.sqrt(s)};
window._faceDist=dist;
const thumb=v=>{try{const c=document.createElement('canvas');c.width=120;c.height=90;c.getContext('2d').drawImage(v,0,0,120,90);return c.toDataURL('image/jpeg',.6)}catch(e){return''}};
async function faceDesc(v){const o={fa:null,lbp:null,none:false,multi:false};try{o.lbp=lbpDesc(v)}catch(e){}
 if(faceReady()){try{const r=await faceapi.detectAllFaces(v,new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:0.5})).withFaceLandmarks().withFaceDescriptors();if(r&&r.length===1)o.fa=Array.from(r[0].descriptor).map(x=>+(+x).toFixed(4));else if(r&&r.length>1)o.multi=true;else o.none=true}catch(e){}}
 return o}
window.faceDesc=faceDesc;
const fl=(a,r)=>{try{log(a,(window._faceWho||'—'),r||'Responsable UCO');save()}catch(e){}};
const hasFace=f=>!!(f&&((f.d&&f.d.length)||(f.l&&f.l.length)));
window.faceHasRef=hasFace;
/* ---------- enregistrement du visage par l'administrateur : la caméra s'ouvre tout de suite ---------- */
window.frFaceStart=async function(){const st=$('frFaceSt'),box=$('frFaceCam');if(me&&(me.role!=='admin'&&!GL(['users'],'edit')))return;const T={d:[],l:[],img:''};window._frTmp=T;
 st.textContent='Ouverture de la caméra…';let v;try{v=await faceCam(box)}catch(e){faceStop();box.innerHTML='';st.innerHTML=camErr(e);return}
 faceLoad();st.textContent='Caméra ouverte. Placez le visage dans l’ovale, bien éclairé, de face, puis appuyez sur Capturer (1/3).';
 box.insertAdjacentHTML('beforeend','<p style="text-align:center"><button type=button class=pri id=fcShot>📸 Capturer (1/3)</button></p>');
 $('fcShot').onclick=async()=>{const b=$('fcShot');b.disabled=true;st.textContent='Analyse…';let d=null;try{d=await faceDesc(v)}catch(e){}
  if(!d||(!d.fa&&!d.lbp)||(faceReady()&&!d.fa)){st.textContent=d&&d.multi?'Plusieurs visages détectés : une seule personne devant la caméra.':'Aucun visage net détecté. Placez le visage dans l’ovale, avec plus de lumière, puis recommencez.';b.disabled=false;return}
  if(T.l.length&&d.lbp&&dist(T.l[0],d.lbp)>LBP_MAX){st.textContent='Ce visage ne ressemble pas à la première capture. Recommencez avec la même personne.';b.disabled=false;return}
  if(T.d.length&&d.fa&&dist(T.d[0],d.fa)>SEUIL){st.textContent='Ce visage ne correspond pas à la première capture. Recommencez.';b.disabled=false;return}
  if(d.fa)T.d.push(d.fa);if(d.lbp)T.l.push(d.lbp);const n=Math.max(T.d.length,T.l.length);if(n===1)T.img=thumb(v);
  if(n>=3){faceStop();let mx=0;for(let i=0;i<T.l.length;i++)for(let j=i+1;j<T.l.length;j++)mx=Math.max(mx,dist(T.l[i],T.l[j]));
   const face={d:T.d,l:T.l,thr:+Math.max(.5,Math.min(1.5,mx*1.3+.1)).toFixed(3),img:T.img,at:today(),by:me?me.nom:'',eng:T.d.length?'fa+lbp':'lbp'};window._frFace=face;box.innerHTML='';
   const r=window._frId&&(db.fedResp||[]).find(x=>x.id===window._frId);
   if(r){r.face=face;r.faceOn=false;window._frFace=null;try{log('Visage enregistré dans la base utilisateur : '+r.nom+' ('+r.fed+')');save()}catch(e){}st.innerHTML='✅ Visage enregistré dans la base le '+E(today())+'.'+(face.img?'<br><img alt="" src="'+face.img+'" style="width:84px;border-radius:8px;margin-top:6px">':'')}
   else st.textContent='✅ 3 captures prises. Cliquez sur « Enregistrer » pour valider.'}
  else{b.textContent='📸 Capturer ('+(n+1)+'/3)';b.disabled=false;st.textContent='Capture '+n+'/3 faite. Tournez très légèrement la tête, puis capturez.'}}};
/* ---------- connexion par le visage ---------- */
function lockMsg(){const l=+ls('egl_face_lock')||0;return Date.now()<l?Math.ceil((l-Date.now())/60000):0}
function closeApp(msg){faceStop();try{me=null;sdel('egl_s');sdel('egl_adm');window._fedSession=null;window._sessionClosed=true}catch(e){}
$('root').innerHTML=`<div class=login><div class=card style="max-width:420px"><div style="font-size:46px">🚫</div><h2>Accès refusé</h2><p>${msg||'3 tentatives de reconnaissance faciale ont échoué. Vous êtes déconnecté et l’application se ferme.'}</p></div></div>`;
setTimeout(()=>{try{window.close()}catch(e){}setTimeout(()=>{try{location.replace('about:blank')}catch(e){}},500)},2200)}
window.faceLockMin=lockMsg;
window.ucoCloseApp=function(msg){lset('egl_face_lock',String(Date.now()+LOCKMIN*60000));closeApp(msg)};
window.faceBack=function(){fl('Abandon de la vérification faciale : retour à l’Espace Admin');faceStop();window.adminSpaceUI()};
window.faceLoginUI=async function(fr,fed,ok){window._faceWho=fr.nom;const sh=window.admShell,m=lockMsg(),first=!fr.faceOn;
const nav=`<p class=row><button onclick=adminSpaceUI()>← Retour</button><button class=ko onclick=admExit()>🚪 Sortir</button></p>`;
if(m){fl('Connexion Espace Admin refusée : verrouillage facial actif ('+m+' min)');$('root').innerHTML=sh(`<div class="card admc"><h2>🔒 Accès verrouillé</h2><p>Trop de tentatives faciales échouées. Réessayez dans ${m} minute(s).</p>${nav}</div>`,'',false,'adminSpaceUI()');return}
if(!hasFace(fr.face)){fl('Connexion Espace Admin refusée : aucun visage enregistré pour '+fr.nom);$('root').innerHTML=sh(`<div class="card admc"><h2>📷 Visage non enregistré</h2><p>Le visage de ce responsable n’est pas encore enregistré. L’administrateur doit l’enregistrer dans Utilisateurs › Responsables fédéraux › ✎ › « Enregistrer le visage ».</p>${nav}</div>`,'',false,'adminSpaceUI()');return}
$('root').innerHTML=sh(`<div class="card admc"><div class=admhd><div><h2>🙂 ${first?'Activation du visage':'Vérification du visage'} · étape 2/2</h2><p class=mut>Bonjour ${E(fr.nom)}. ${first?'Première connexion : activez la reconnaissance faciale. Votre visage est pris par la caméra puis comparé à celui enregistré dans la base utilisateur.':'Regardez la caméra : votre visage est comparé à celui enregistré.'}</p></div></div><div id=fcAct style="text-align:center;display:${first?'block':'none'}"><button class=pri id=fcActBtn>📷 Activer la reconnaissance faciale</button></div><div id=fcBox class=mut style="text-align:center">${first?'La caméra s’ouvrira après activation.':'Ouverture de la caméra…'}</div><p id=fcSt style="text-align:center;min-height:22px"></p><div class=row><button class=pri id=fcGo disabled>📷 Vérifier mon visage</button><button onclick=faceBack()>← Retour</button><button class=ko onclick=admExit()>🚪 Sortir</button></div></div>`,'<span class=admtag>Visage requis</span>',false,'faceBack()');
const st=$('fcSt'),go=$('fcGo');let v;
if(first){await new Promise(r=>{$('fcActBtn').onclick=r});$('fcAct').style.display='none';fl('Activation de la reconnaissance faciale demandée (1ère connexion)')}
try{v=await faceCam($('fcBox'))}catch(e){fl('Vérification faciale indisponible : '+(e&&e.name==='NotAllowedError'?'caméra refusée':(e&&e.message||'erreur')));$('fcBox').textContent='';st.innerHTML=camErr(e);return}
st.textContent='Placez votre visage dans l’ovale puis appuyez sur Vérifier.';go.disabled=false;faceLoad();
go.onclick=async()=>{go.disabled=true;st.textContent='Analyse…';
 const needFa=!(fr.face.l&&fr.face.l.length)&&fr.face.d&&fr.face.d.length;if(needFa&&state!=='fa'){st.textContent='Chargement du moteur précis…';await faceLoad(true);if(state!=='fa'){st.innerHTML='<span class=err>❌ Ce visage a été enregistré avec le moteur en ligne : connectez-vous à Internet, ou demandez à l’administrateur de ré-enregistrer le visage.</span>';go.disabled=false;return}}
 let d=null;try{d=await faceDesc(v)}catch(e){}
 if(!d||(!d.fa&&!d.lbp)||(faceReady()&&fr.face.d&&fr.face.d.length&&!d.fa)){fl('Visage non détecté lors de la vérification (étape 2/2)');st.innerHTML='<span class=err>Aucun visage unique détecté. Face à la caméra, dans l’ovale, bien éclairé.</span>';go.disabled=false;return}
 let okF=false,best=0,eng='';
 if(d.fa&&fr.face.d&&fr.face.d.length){best=Math.min(...fr.face.d.map(x=>dist(x,d.fa)));okF=best<=SEUIL;eng='précis'}
 else if(d.lbp&&fr.face.l&&fr.face.l.length){best=Math.min(...fr.face.l.map(x=>dist(x,d.lbp)));okF=best<=(fr.face.thr||1);eng='local'}
 else{st.innerHTML='<span class=err>❌ Ce visage ne peut pas être comparé avec le moteur actuel : connectez-vous à Internet ou ré-enregistrez le visage.</span>';go.disabled=false;return}
 if(okF){lset('egl_face_try_'+fr.id,'0');faceStop();if(first){fr.faceOn=true;fr.faceOnAt=today()}fl((first?'Reconnaissance faciale activée (1ère connexion) et ':'')+'Visage reconnu ('+eng+') : connexion Espace Admin autorisée (écart '+best.toFixed(2)+')');ok();return}
 const n=(+ls('egl_face_try_'+fr.id)||0)+1;lset('egl_face_try_'+fr.id,String(n));
 fl('Échec de reconnaissance faciale ('+n+'/'+MAXT+', moteur '+eng+') : accès refusé');
 if(n>=MAXT){lset('egl_face_try_'+fr.id,'0');lset('egl_face_lock',String(Date.now()+LOCKMIN*60000));fl('Déconnexion automatique après '+MAXT+' tentatives faciales échouées : fermeture de l’application');closeApp();return}
 st.innerHTML='<span class=err>❌ Visage non reconnu : accès refusé. Reprenez l’opération. Il reste '+(MAXT-n)+' tentative(s).</span>';go.disabled=false}};
}catch(e){console.error('Reconnaissance faciale :',e)}
})();


/* ===== Statistiques « du … au … » et Gestion du courrier réservée à l'Espace Admin ===== */
(function(){
try{
const ms=()=>today().slice(0,8)+'01';
V.statsSec=()=>`<div class=card><h3>Statistiques du secrétariat</h3><p class=mut>Statistiques calculées à partir des membres reconnus dans la base et des présences enregistrées, du … au …</p><div class=row><label>Du</label><input type=date id=tdFrom value="${ms()}" onchange=stS()><label>Au</label><input type=date id=td2 value="${today()}" onchange=stS()></div><div id=to></div></div>`+list('statsSec');
P.statsSec=()=>stS();
V.statsFin=()=>`<div class=card><h2>📈 Statistiques financières</h2><p class=mut>Entrées et sorties séparées par devise, du … au …</p><div class=row><label>Du</label><input type=date id=fdFrom value="${ms()}" onchange=stF()><label>Au</label><input type=date id=fd value="${today()}" onchange=stF()></div><div id=fo></div></div>`;
P.statsFin=()=>stF();
const _vcr=V.courrier;
V.courrier=function(){if(!(me&&me.role==='federation'))return `<div class=card><h3>📬 Gestion du courrier</h3><p>La gestion du courrier est accessible uniquement depuis l’<b>Espace Admin</b>, avec le bouton « Circuit courrier ».</p></div>`;return _vcr.apply(this,arguments)};
}catch(e){console.error('Statistiques / courrier :',e)}
})();
