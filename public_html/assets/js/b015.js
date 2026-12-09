
/* ===== GEGISS · Coffre de sécurité des données : aucune perte, aucune sauvegarde manquée ===== */
(function(){
try{
const E=esc;
const KEY=K,KB=K+'_backup',LSU='egl_users_v1',LSDEL='egl_users_del',LSFILE='egl_lastfile',LSSRV='egl_lastsrv';
const EXCL=/^(egl_s|egl_adm|egl_skipIntro|egl_mfail|egl_mlock|egl_mpf_|egl_mpl_|egl_face_|egl_uco_|egl_prev|egl_gs_|egl_save_|egl_relay|egl_lastfile|egl_lastsrv|egl_users_)/;
const nz=t=>String(t==null?'':t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const fd=ts=>ts?new Date(ts).toLocaleString('fr-FR'):'—';
const mb=n=>(n/1048576).toFixed(n>=1048576*10?0:1)+' Mo';
const S={mode:'ok',lsOk:true,idbOk:null,err:'',lastSave:0,idbTs:0,persist:null,quota:0,usage:0,dir:'',dirOk:false,srvTs:+localStorage.getItem(LSSRV)||0,pendIdb:false};
const DV=window.DataVault={done:false,state:S};
/* ---------- IndexedDB : seconde copie durable + points de restauration ---------- */
const open=()=>DV._p||(DV._p=new Promise((ok,ko)=>{try{const r=indexedDB.open('gegiss_vault',1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('snap'))d.createObjectStore('snap',{keyPath:'id'});if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv')};r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);r.onblocked=()=>ko(new Error('base bloquée'))}catch(e){ko(e)}}).catch(e=>{DV._p=null;throw e}));
const tx=(st,mode,fn)=>open().then(d=>new Promise((ok,ko)=>{const t=d.transaction(st,mode);let q;try{q=fn(t.objectStore(st))}catch(e){return ko(e)}t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error)}));
const getIndex=()=>tx('kv','readonly',s=>s.get('index')).then(x=>x||[]).catch(()=>[]);
const setIndex=a=>tx('kv','readwrite',s=>s.put(a,'index'));
/* ---------- utilitaires ---------- */
const revOf=raw=>{if(!raw)return 0;const m=/"_rev":(\d+)/.exec(raw);return m?+m[1]:0};
const valid=x=>!!(x&&Array.isArray(x.users)&&x.users.length&&Array.isArray(x.membres));
const parse=raw=>{try{return JSON.parse(raw)}catch(e){return null}};
const isFresh=d=>!d||((d.users||[]).length<=1&&!(d.membres||[]).length&&!(d.entrees||[]).length&&!(d.sorties||[]).length&&!(d.docs||[]).length);
function collectAux(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||k===KEY||k===KB||EXCL.test(k))continue;if(/^(egl_|adm_egl)/.test(k)){const v=localStorage.getItem(k);if(v&&v.length<2e6)o[k]=v}}}catch(e){}return o}
const getDel=()=>{try{return JSON.parse(localStorage.getItem(LSDEL)||'{}')}catch(e){return{}}};
const setDel=o=>{try{localStorage.setItem(LSDEL,JSON.stringify(o))}catch(e){}};
let lastIds=new Set((db.users||[]).map(u=>u.id)),lastFed=new Set((db.fedResp||[]).map(u=>u.id));
function trackUsers(){const ids=new Set((db.users||[]).map(u=>u.id)),fed=new Set((db.fedResp||[]).map(u=>u.id)),del=getDel();let ch=false;
 lastIds.forEach(id=>{if(!ids.has(id)){del[id]=Date.now();ch=true}});lastFed.forEach(id=>{if(!fed.has(id)){del['f:'+id]=Date.now();ch=true}});ids.forEach(id=>{if(del[id]){delete del[id];ch=true}});fed.forEach(id=>{if(del['f:'+id]){delete del['f:'+id];ch=true}});if(ch)setDel(del);lastIds=ids;lastFed=fed}
/* comptes utilisateurs : copie miroir, réinjectée si un compte manque */
function mirrorUsers(){try{const m=parse(localStorage.getItem(LSU)||'null');if(!m)return false;const del=getDel();let ch=false;const ids=new Set(db.users.map(u=>u.id)),lg=new Set(db.users.map(u=>nz(u.login)));
 (m.users||[]).forEach(u=>{if(u&&u.id&&!ids.has(u.id)&&!del[u.id]&&!lg.has(nz(u.login))){db.users.push(u);ids.add(u.id);lg.add(nz(u.login));ch=true}});
 db.fedResp=db.fedResp||[];const fi=new Set(db.fedResp.map(u=>u.id)),fl=new Set(db.fedResp.map(u=>nz(u.login)));(m.fedResp||[]).forEach(u=>{if(u&&u.id&&!fi.has(u.id)&&!del['f:'+u.id]&&!fl.has(nz(u.login))){db.fedResp.push(u);fi.add(u.id);ch=true}});return ch}catch(e){return false}}
/* fusion « union par identifiant » (ne supprime jamais rien) */
function unionInto(dst,src,depth){let n=0;if(!src||typeof src!=='object')return 0;Object.keys(src).forEach(k=>{if(k==='set'||k==='eg'||k[0]==='_')return;const a=src[k],b=dst[k];
 if(Array.isArray(a)){if(!Array.isArray(b)){dst[k]=a;n+=a.length;return}const del=k==='users'?getDel():{},ids=new Set(b.map(x=>x&&x.id));a.forEach(it=>{if(it&&typeof it==='object'&&it.id!==undefined){if(!ids.has(it.id)&&!(k==='users'&&del[it.id])){if(k==='users'&&b.some(u=>nz(u.login)===nz(it.login)))return;b.push(it);ids.add(it.id);n++}}else if(!(it&&typeof it==='object')&&!b.includes(it)){b.push(it);n++}})}
 else if(a&&typeof a==='object'&&depth<2){if(!b||typeof b!=='object'||Array.isArray(b)){if(b===undefined){dst[k]=a;n++}}else n+=unionInto(b,a,depth+1)}});return n}
/* ---------- enregistrement (remplace l'ancien save0) ---------- */
let lastPayload=null,pend=null,tm=null,lastAuto=0,lastAutoUsers=-1;
const warn=(t)=>{try{toast('⚠️','Stockage',t,()=>{})}catch(e){}};
DV.persist=function(){db.set.last=new Date().toLocaleString('fr-FR');
 if(!Array.isArray(db.users)||!db.users.length||!Array.isArray(db.membres)){alert('Sauvegarde refusée : la liste des utilisateurs ou des membres est vide ou invalide. Les données en mémoire restent ouvertes ; exportez une sauvegarde avant de quitter.');return false}
 db._rev=(db._rev||0)+1;db._ts=Date.now();let payload;
 try{payload=JSON.stringify(db)}catch(e){alert('Sauvegarde impossible : '+(e&&e.message||e));return false}
 if(!payload||payload.length<100){alert('Sauvegarde refusée : données vides.');return false}
 let ok=false;try{localStorage.setItem(KEY,payload);ok=localStorage.getItem(KEY)===payload}catch(e){ok=false}
 try{if(ok&&payload.length<1200000)localStorage.setItem(KB,payload);else if(ok)localStorage.removeItem(KB)}catch(e){try{localStorage.removeItem(KB)}catch(x){}}
 try{localStorage.setItem(LSU,JSON.stringify({rev:db._rev,ts:Date.now(),users:db.users,fedResp:db.fedResp||[]}))}catch(e){}
 lastPayload=payload;S.lsOk=ok;S.lastSave=Date.now();S.mode=ok?'ok':'idb';S.err='';queueIdb(payload);paint();
 if(!ok)warn('Le stockage rapide est plein : vos données sont enregistrées dans la base du navigateur (IndexedDB). Exportez aussi une sauvegarde fichier.');
 return true};
function queueIdb(payload){pend={payload,rev:db._rev,ts:Date.now(),users:db.users.length,membres:(db.membres||[]).length};S.pendIdb=true;clearTimeout(tm);tm=setTimeout(()=>flush(),300)}
async function putSnap(id,kind,p){const rec={id,kind,ts:p.ts,rev:p.rev,users:p.users,membres:p.membres,size:p.payload.length,data:p.payload,aux:collectAux()};await tx('snap','readwrite',s=>s.put(rec));
 const idx=(await getIndex()).filter(x=>x.id!==id);idx.push({id,kind,ts:p.ts,rev:p.rev,users:p.users,membres:p.membres,size:p.payload.length});await setIndex(idx)}
async function prune(){const idx=await getIndex(),keep={auto:25,man:15,pre:8,srv:5},del=[];['auto','man','pre','srv'].forEach(k=>{idx.filter(x=>x.kind===k).sort((a,b)=>b.ts-a.ts).slice(keep[k]).forEach(x=>del.push(x.id))});
 if(del.length){await tx('snap','readwrite',s=>{del.forEach(id=>s.delete(id))});await setIndex(idx.filter(x=>!del.includes(x.id)))}}
async function flush(){if(!pend)return;const p=pend;pend=null;
 try{await putSnap('latest','latest',p);S.idbOk=true;S.idbTs=Date.now();S.pendIdb=false;S.err='';
  const now=Date.now();if(now-lastAuto>10*60e3||p.users!==lastAutoUsers){lastAuto=now;lastAutoUsers=p.users;await putSnap('auto-'+now,'auto',p);await prune();dirWrite(p)}
 }catch(e){S.idbOk=false;S.err=String(e&&e.message||e);S.pendIdb=false;if(!S.lsOk)critical()}paint()}
DV.flush=flush;
DV.snapshot=async function(kind){const p={payload:JSON.stringify(db),rev:db._rev||0,ts:Date.now(),users:db.users.length,membres:(db.membres||[]).length};try{await putSnap(kind+'-'+p.ts,kind,p);await prune();return true}catch(e){return false}};
function critical(){if(document.getElementById('vaultCrit'))return;const d=document.createElement('div');d.id='vaultCrit';d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99998;background:#b3372f;color:#fff;padding:10px 14px;text-align:center';d.innerHTML='⚠️ Impossible d’enregistrer dans ce navigateur (stockage plein ou bloqué). <button style="margin-left:8px" onclick="DataVault.exportDialog()">Télécharger une sauvegarde maintenant</button> <button onclick="this.parentNode.remove()">Fermer</button>';document.body.appendChild(d)}
/* ---------- protection entre onglets ---------- */
DV.beforeSave=function(){const raw=localStorage.getItem(KEY),r=revOf(raw);if(r>(db._rev||0)){const x=parse(raw);if(valid(x)){const n=unionInto(db,x,0);if(n)try{log('Fusion automatique de '+n+' élément(s) enregistrés dans un autre onglet')}catch(e){}}db._rev=r}trackUsers()};
function adoptStored(){const raw=localStorage.getItem(KEY),x=parse(raw);if(!valid(x))return false;
 /* V1.81 : mode serveur — les membres, empreintes de mots de passe et corbeille du serveur ne sont jamais écrits dans le navigateur ; l'adoption des données d'un AUTRE ONGLET ne doit pas les effacer (sinon : « fiches membres supprimées », menu et droits perdus) */
 let keep=null;try{const SV=window.__srv;if(SV&&typeof SV.on==='function'&&SV.on()&&typeof SV.keep==='function')keep=SV.keep()}catch(e){}
 db=Object.assign(dflt(),x);db.set=Object.assign(dflt().set,db.set);try{if(keep)window.__srv.afterAdopt(keep)}catch(e){console.warn('adoption (serveur)',e)}try{syncMemberDepartments();fixMsg()}catch(e){}lastPayload=raw;lastIds=new Set(db.users.map(u=>u.id));return true}
window.addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;const r=revOf(e.newValue);if(r<=(db._rev||0))return;try{const dirty=lastPayload!==null&&JSON.stringify(db)!==lastPayload;if(!dirty){if(adoptStored()&&typeof me!=='undefined'&&me){try{me=db.users.find(u=>u.id===me.id)||me}catch(x){}/* pas de rafraîchissement automatique de l'écran : un formulaire ou un module ouvert ne doit jamais disparaître seul */}}else{const x=parse(e.newValue);if(valid(x)){unionInto(db,x,0);db._rev=r;save()}}}catch(x){console.warn(x)}});
/* ---------- filet de sécurité : rien ne reste « non enregistré » ---------- */
function dirty(){try{return lastPayload!==null&&JSON.stringify(db)!==lastPayload}catch(e){return false}}
function saveIfDirty(){if(dirty()){try{save()}catch(e){}}}
setInterval(saveIfDirty,15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveIfDirty();flush()}});
window.addEventListener('pagehide',()=>{saveIfDirty();flush()});window.addEventListener('beforeunload',()=>{saveIfDirty();flush()});
/* ---------- récupération au démarrage ---------- */
function adoptData(raw,from){const x=parse(raw);if(!valid(x))return false;db=Object.assign(dflt(),x);db.set=Object.assign(dflt().set,db.set);try{syncMemberDepartments();fixMsg()}catch(e){}
 if(!db.users.length)db.users.push({id:'adm',nom:'Administrateur',login:'admin',pw:h('egl|admin123'),role:'admin',perms:ALL,dept:''});lastIds=new Set(db.users.map(u=>u.id));
 try{localStorage.setItem(KEY,raw)}catch(e){}lastPayload=raw;return true}
DV.ready=(async function(){let adopted='';
 try{if(mirrorUsers()){try{save()}catch(e){}}lastPayload=(function(){try{return localStorage.getItem(KEY)}catch(e){return null}})();
  const rec=await tx('snap','readonly',s=>s.get('latest')).catch(()=>null);S.idbOk=!!rec||S.idbOk;
  const cands=[{raw:localStorage.getItem(KEY),src:'principal'},{raw:localStorage.getItem(KB),src:'copie de secours'},{raw:rec&&rec.data,src:'base du navigateur'}].filter(c=>c.raw).map(c=>({...c,x:parse(c.raw)})).filter(c=>valid(c.x)).map(c=>({...c,rev:c.x._rev||0,ts:c.x._ts||0}));
  const cur=cands.find(c=>c.src==='principal'),best=[...cands].sort((a,b)=>b.rev-a.rev||b.ts-a.ts)[0];
  if(best&&(!cur||best.rev>cur.rev||(isFresh(db)&&!isFresh(best.x)))){const before=JSON.stringify(db);if(!isFresh(db)){try{await DV.snapshot('pre')}catch(e){}}
   if(adoptData(best.raw,best.src)){adopted=best.src;try{log('Données retrouvées et restaurées depuis : '+best.src+' (version '+best.rev+')')}catch(e){}}}
  if(mirrorUsers())save();
  if(!adopted&&!rec&&!isFresh(db))queueIdb(JSON.stringify(db));
 }catch(e){console.warn('Coffre : récupération',e)}
 DV.done=true;if(adopted)setTimeout(()=>{try{toast('🛡️','Données retrouvées','Vos données ont été restaurées depuis la '+adopted+'.',()=>{})}catch(e){}},1200);
 (DV._w||[]).forEach(f=>{try{f()}catch(e){}});DV._w=[]})();
DV.when=function(f){if(DV.done)return f();(DV._w=DV._w||[]).push(f);setTimeout(()=>{if(!DV.done){DV.done=true;(DV._w||[]).forEach(g=>{try{g()}catch(e){}});DV._w=[]}},2500)};
/* ---------- audios des enseignements (IndexedDB « egl_audio ») ---------- */
const audioDb=()=>new Promise((ok,ko)=>{try{const r=indexedDB.open('egl_audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(e){ko(e)}});
async function audioList(){const d=await audioDb();return new Promise((ok,ko)=>{const o=[],t=d.transaction('a','readonly'),c=t.objectStore('a').openCursor();c.onsuccess=()=>{const q=c.result;if(q){o.push({id:q.key,size:(q.value&&q.value.size)||0,type:(q.value&&q.value.type)||''});q.continue()}};t.oncomplete=()=>ok(o);t.onerror=()=>ko(t.error)})}
const b2d=bl=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ko(r.error);r.readAsDataURL(bl)});
async function audioAll(){const d=await audioDb(),L=await audioList(),out=[];for(const a of L){const bl=await new Promise((ok,ko)=>{const t=d.transaction('a','readonly'),q=t.objectStore('a').get(a.id);t.oncomplete=()=>ok(q.result);t.onerror=()=>ko(t.error)});if(bl)out.push({id:a.id,type:a.type||bl.type||'audio/mpeg',data:await b2d(bl)})}return out}
async function audioPut(L){const d=await audioDb();let n=0;for(const a of L||[]){try{const bl=await (await fetch(a.data)).blob();await new Promise((ok,ko)=>{const t=d.transaction('a','readwrite');const ex=t.objectStore('a').count(a.id);ex.onsuccess=()=>{if(!ex.result){t.objectStore('a').put(bl,a.id);n++}};t.oncomplete=()=>ok();t.onerror=()=>ko(t.error)})}catch(e){}}return n}
/* ---------- sauvegarde fichier complète ---------- */
function buildObj(){return{format:'gegiss-sauvegarde',version:2,app:'GEGISS',created:new Date().toISOString(),rev:db._rev||0,church:(db.eg&&db.eg.nom)||'',counts:{utilisateurs:db.users.length,membres:(db.membres||[]).length,entrees:(db.entrees||[]).length,sorties:(db.sorties||[]).length,documents:(db.docs||[]).length},db,aux:collectAux()}}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())};
DV.exportFile=async function(audio){saveIfDirty();await flush();const o=buildObj();if(audio){try{o.audios=await audioAll()}catch(e){console.warn(e)}}
 const name='gegiss-sauvegarde-'+stamp()+'.json';download(name,JSON.stringify(o));try{localStorage.setItem(LSFILE,String(Date.now()))}catch(e){}try{log('Sauvegarde complète exportée ('+db.users.length+' utilisateurs, '+(db.membres||[]).length+' membres'+(o.audios?', '+o.audios.length+' audio(s)':'')+')')}catch(e){}save();paint();return name};
const modal=(html)=>{const o=document.getElementById('vaultMod');if(o)o.remove();const d=document.createElement('div');d.id='vaultMod';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:14px';d.innerHTML='<div class=card style="max-width:520px;width:100%;max-height:90vh;overflow:auto;margin:0">'+html+'</div>';document.body.appendChild(d);return d};
DV.exportDialog=async function(){let au={n:0,size:0};try{const L=await audioList();au={n:L.length,size:L.reduce((n,x)=>n+x.size,0)}}catch(e){}
 modal(`<h3>⬇ Sauvegarde complète</h3><p class=mut>Le fichier contient <b>toutes vos données</b> : ${db.users.length} utilisateur(s) avec leurs comptes, ${(db.membres||[]).length} membre(s), finances, messages, départements, courrier…</p>${au.n?`<label class=ck><input type=checkbox id=vx_au> Inclure les ${au.n} audio(s) des enseignements (${mb(au.size)} environ, fichier plus gros)</label>`:''}<div class=row><button class=pri onclick="DataVault._doExport()">Télécharger</button><button onclick="document.getElementById('vaultMod').remove()">Annuler</button></div><p id=vx_m class=mut></p>`)};
DV._doExport=async function(){const a=document.getElementById('vx_au');document.getElementById('vx_m').textContent='Préparation du fichier…';try{const n=await DV.exportFile(!!(a&&a.checked));document.getElementById('vx_m').innerHTML='✅ Fichier téléchargé : <b>'+E(n)+'</b>. Conservez-le hors de ce téléphone (e-mail, cloud, ordinateur).';go('params')}catch(e){document.getElementById('vx_m').textContent='❌ '+(e&&e.message||e)}};
/* ---------- restauration / fusion ---------- */
function summarize(o){const d=o.db||o;return `<ul style="margin:6px 0 6px 18px"><li><b>${(d.users||[]).length}</b> utilisateur(s)</li><li><b>${(d.membres||[]).length}</b> membre(s)</li><li><b>${(d.entrees||[]).length}</b> entrée(s) · <b>${(d.sorties||[]).length}</b> sortie(s) · <b>${(d.docs||[]).length}</b> document(s)</li>${o.audios?`<li><b>${o.audios.length}</b> audio(s)</li>`:''}</ul>`}
/* V1.68 · B4 : en mode serveur, un fichier ne peut qu'être FUSIONNÉ (jamais « remplacer »), sans comptes, droits, codes ni clés ; seule la restauration serveur explicite (deux temps) remplace, et sans toucher aux comptes ni aux membres. */
const srvM3=()=>{try{return typeof window.__srvMode==='function'&&!!window.__srvMode()}catch(e){return false}};
const SECRET_M=['pinh','pin','pwd','pw','token','qrKey','password','mdp','passhash'];
function srvSanitizeFile(d){const c={};Object.keys(d).forEach(k=>{if(!/^(users|aux|qrKey|tokens?|sessions?)$/i.test(k))c[k]=d[k]});c.users=[];
 c.membres=(d.membres||[]).filter(m=>m&&m.id!=null&&typeof m==='object').map(m=>{const x=JSON.parse(JSON.stringify(m));SECRET_M.forEach(k=>delete x[k]);Object.keys(x).forEach(k=>{if(/^_?(pw|pin|token|secret)/i.test(k))delete x[k]});return x});
 try{const P=window.__srvUser&&window.__srvUser();if(P&&!P.super){const cn=(P.eglise&&P.eglise.nom||'').toString().trim().toLowerCase();if(cn)c.membres=c.membres.filter(m=>!m.egl||String(m.egl).trim().toLowerCase()===cn)}}catch(e){}
 return c}
async function applyImport(o,mode,opts){opts=opts||{};let d=o.db||o;if(!valid(d))throw new Error('Sauvegarde invalide : utilisateurs ou membres manquants.');
 if(srvM3()&&!opts.srvRestore){if(mode!=='merge')throw new Error('Mode serveur : seule la fusion est autorisée (le remplacement est désactivé pour protéger les membres et les comptes).');d=srvSanitizeFile(d)}
 await DV.snapshot('pre');
 if(mode==='merge'){const n=unionInto(db,d,0);db._rev=Math.max(db._rev||0,d._rev||0);if(o.audios)await audioPut(o.audios);log('Fusion d’une sauvegarde : '+n+' élément(s) ajouté(s)');save();alert('Fusion terminée : '+n+' élément(s) ajouté(s). Rien n’a été supprimé.');return}
 const rev=Math.max(db._rev||0,d._rev||0)+1;db=Object.assign(dflt(),d);db.set=Object.assign(dflt().set,db.set);db._rev=rev;try{syncMemberDepartments();fixMsg()}catch(e){}
 if(o.aux)Object.keys(o.aux).forEach(k=>{if(!EXCL.test(k)&&/^(egl_|adm_egl)/.test(k)){try{localStorage.setItem(k,o.aux[k])}catch(e){}}});
 if(o.audios)await audioPut(o.audios);lastIds=new Set(db.users.map(u=>u.id));log('Restauration d’une sauvegarde complète');save()}
DV.importObj=function(o,fresh,opts){opts=opts||{};const SV=srvM3(),LOCKREP=SV&&!opts.srvRestore;const d=modal(`<h3>📥 Restaurer une sauvegarde</h3><p class=mut>${o.created?'Créée le '+E(fd(o.created))+(o.church?' · '+E(o.church):''):'Ancienne sauvegarde'}</p>${summarize(o)}${LOCKREP?'<p><b>Mode serveur : fusion uniquement.</b> On ajoute seulement ce qui manque, <u>sans rien supprimer ni remplacer</u>. Les comptes, droits, codes personnels et clés du fichier ne sont <b>pas</b> importés.</p>'+'<p class=mut>Membres dans le fichier : <b>'+((o.db||o).membres||[]).length+'</b> · déjà présents (laissés inchangés) : <b>'+((o.db||o).membres||[]).filter(m=>m&&(db.membres||[]).some(x=>String(x.id)===String(m.id))).length+'</b>.</p>':'<p><b>Remplacer</b> : vos données actuelles sont remplacées (une copie de sécurité est gardée dans les points de restauration).<br><b>Fusionner</b> : on ajoute seulement ce qui manque, <u>sans rien supprimer</u> (utilisateurs, membres, finances…).</p>'}<div class=row>${LOCKREP?'':'<button class=pri id=vi_r>'+(opts.srvRestore?'Appliquer la restauration':'Remplacer')+'</button>'}<button ${LOCKREP?'class=pri ':''}id=vi_m>Fusionner</button><button id=vi_c>Annuler</button></div><p id=vi_e class=err></p>`);
 const run=async mode=>{try{await applyImport(o,mode,opts);d.remove();if(mode==='merge')go('params');else{boot()}}catch(e){document.getElementById('vi_e').textContent='❌ '+(e&&e.message||e)}};
 {const br=d.querySelector('#vi_r');if(br)br.onclick=()=>run('replace')}d.querySelector('#vi_m').onclick=()=>run('merge');d.querySelector('#vi_c').onclick=()=>d.remove()};
DV.importFile=function(el){const f=el.files&&el.files[0];if(!f)return;if(srvM3()&&!(window.__srvUser&&window.__srvUser())){el.value='';return alert('Mode serveur : l’importation d’un fichier avant connexion est désactivée. Connectez-vous d’abord, puis utilisez la fusion.')}const r=new FileReader();r.onload=()=>{const x=parse(r.result);if(!x)return alert('Fichier illisible : ce n’est pas une sauvegarde GEGISS. Vos données actuelles sont conservées.');const o=x.format==='gegiss-sauvegarde'?x:(valid(x)?{db:x}:null);if(!o||!valid(o.db))return alert('Sauvegarde invalide : utilisateurs ou membres manquants. Vos données actuelles sont conservées.');DV.importObj(o)};r.readAsText(f);el.value=''};
window.exp=function(){DV.exportDialog()};window.imp=function(el){DV.importFile(el)};window.imp0=function(el){DV.importFile(el)};
const _wipe=window.wipe;if(typeof _wipe==='function')window.wipe=async function(){try{await DV.snapshot('pre')}catch(e){}return _wipe.apply(this,arguments)};
/* ---------- points de restauration ---------- */
DV.points=async function(){const idx=(await getIndex()).filter(x=>x.id!=='latest').sort((a,b)=>b.ts-a.ts),box=document.getElementById('vaultPts');if(!box)return;const lab={auto:'Automatique',man:'Manuel',pre:'Avant restauration',srv:'Serveur'};
 box.innerHTML=idx.length?`<div class=tw><table><tr><th>Date</th><th>Type</th><th>Utilisateurs</th><th>Membres</th><th>Taille</th><th></th></tr>${idx.slice(0,30).map(x=>`<tr><td>${E(fd(x.ts))}</td><td>${E(lab[x.kind]||x.kind)}</td><td>${x.users}</td><td>${x.membres}</td><td>${mb(x.size)}</td><td><button onclick="DataVault.restore('${x.id}')">Restaurer</button> <button onclick="DataVault.dlPoint('${x.id}')">⬇</button></td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun point de restauration pour le moment (un point est créé automatiquement toutes les 10 minutes).</p>'};
async function getSnap(id){return tx('snap','readonly',s=>s.get(id))}
DV.restore=async function(id){const r=await getSnap(id);if(!r)return alert('Point introuvable.');const x=parse(r.data);if(!valid(x))return alert('Ce point est illisible.');DV.importObj({db:x,created:new Date(r.ts).toISOString(),church:(x.eg&&x.eg.nom)||''})};
DV.dlPoint=async function(id){const r=await getSnap(id);if(!r)return;const x=parse(r.data);download('gegiss-point-'+stamp()+'.json',JSON.stringify({format:'gegiss-sauvegarde',version:2,created:new Date(r.ts).toISOString(),db:x,aux:r.aux||{}}))};
DV.saveNow=async function(){const ok=save();await flush();alert(ok?'✅ Données enregistrées (stockage rapide + base du navigateur).':'⚠️ Enregistrement non confirmé : exportez une sauvegarde fichier.');go('params')};
DV.manual=async function(){await DV.snapshot('man');alert('✅ Point de restauration créé.');go('params')};
/* ---------- dossier de sauvegarde automatique (Chrome / Edge sur ordinateur) ---------- */
const kvGet=k=>tx('kv','readonly',s=>s.get(k)).catch(()=>null);
async function dirHandle(){const h=await kvGet('dir');return h||null}
DV.pickDir=async function(){if(!window.showDirectoryPicker)return alert('Cette fonction est disponible sur ordinateur avec Chrome ou Edge.');try{const h=await showDirectoryPicker({mode:'readwrite'});await tx('kv','readwrite',s=>s.put(h,'dir'));S.dir=h.name;S.dirOk=true;await dirWrite({payload:JSON.stringify(db),rev:db._rev||0});alert('✅ Dossier « '+h.name+' » configuré : une sauvegarde y sera écrite automatiquement.');go('params')}catch(e){if(e&&e.name!=='AbortError')alert('Dossier non configuré : '+(e.message||e))}};
DV.dirGrant=async function(){const h=await dirHandle();if(!h)return;try{const p=await h.requestPermission({mode:'readwrite'});S.dirOk=p==='granted';if(S.dirOk)await dirWrite({payload:JSON.stringify(db),rev:db._rev||0})}catch(e){}go('params')};
async function dirWrite(p){try{const h=await dirHandle();if(!h)return false;S.dir=h.name;let perm=await h.queryPermission({mode:'readwrite'});S.dirOk=perm==='granted';if(!S.dirOk)return false;
 const o=buildObj(),txt=JSON.stringify(o);for(const n of['gegiss-derniere-sauvegarde.json','gegiss-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json']){const f=await h.getFileHandle(n,{create:true}),w=await f.createWritable();await w.write(txt);await w.close()}try{localStorage.setItem(LSFILE,String(Date.now()))}catch(e){}return true}catch(e){S.dirOk=false;return false}}
/* ---------- sauvegarde sur le serveur (relais) ---------- */
const gz=async s=>{if(!window.CompressionStream)return{gz:0,b:btoa(unescape(encodeURIComponent(s)))};const st=new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')),buf=new Uint8Array(await new Response(st).arrayBuffer());let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return{gz:1,b:btoa(bin)}};
const ungz=async(b,g)=>{const bin=atob(b);if(!g)return decodeURIComponent(escape(bin));const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const st=new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(st).text()};
DV.srvOn=()=>!!(window.GS&&GS.cfgGet&&GS.cfgGet().url);
const SRVM2=()=>{try{return typeof window.__srvMode==='function'&&window.__srvMode()&&window.GS&&GS.srvApi}catch(e){return false}};
/* V1.67 · R2 : en mode serveur, sauvegarde chiffrée par église via sauvegardes.php (plus de passage par le relais) */
DV.srvBackup=async function(silent){if(SRVM2()){try{saveIfDirty();const z=await gz(JSON.stringify(buildObj()));const j=await GS.srvApi('sauvegardes','create',{kind:'client',snapshot:z});const u=Date.now();S.srvTs=u;try{localStorage.setItem(LSSRV,String(u))}catch(e){}paint();if(!silent)alert('☁️ Sauvegarde chiffrée enregistrée sur le serveur (vérifiée).');return 1}catch(e){if(!silent)alert('☁️ Échec : '+(e&&e.message||e));return 0}}
 if(!DV.srvOn())return silent?0:alert('Le serveur n’est pas configuré : Messagerie ou Paramètres › ⚙️ Serveur.');
 try{saveIfDirty();const ch=nz((db.eg&&db.eg.nom)||'eglise')||'eglise',o=buildObj(),z=await gz(JSON.stringify(o)),CH=500000,parts=[];for(let i=0;i<z.b.length;i+=CH)parts.push(z.b.slice(i,i+CH));const u=Date.now();
  const items=parts.map((p,i)=>({k:'bk',id:'bk_'+ch.replace(/\W/g,'_')+'_'+i,u,a:ch,b:'',body:JSON.stringify({d:p,i,t:u})}));items.push({k:'bk',id:'bk_'+ch.replace(/\W/g,'_')+'_meta',u,a:ch,b:'',body:JSON.stringify({parts:parts.length,gz:z.gz,ts:u,rev:db._rev||0,users:db.users.length,membres:(db.membres||[]).length,church:(db.eg&&db.eg.nom)||''})});
  for(let i=0;i<items.length;i+=2)await GS.post('push',{items:items.slice(i,i+2)});S.srvTs=u;try{localStorage.setItem(LSSRV,String(u))}catch(e){}paint();if(!silent)alert('☁️ Sauvegarde envoyée au serveur ('+parts.length+' morceau(x)).');return 1}catch(e){if(!silent)alert('☁️ Échec : '+(e&&e.message||e));return 0}};
DV.srvRestore=async function(){if(SRVM2()){try{const L=await GS.srvApi('sauvegardes','list');const ok=(L.sauvegardes||[]).filter(x=>x.statut==='ok'&&x.type!=='securite');if(!ok.length)return alert('Aucune sauvegarde disponible sur le serveur pour votre église.');
  const t=prompt('Sauvegardes disponibles (numéro à restaurer) :\n'+ok.slice(0,15).map((x,i)=>(i+1)+'. '+x.date+' · '+x.type+' · '+x.auteur).join('\n'),'1');if(t===null)return;const b=ok[(parseInt(t,10)||0)-1];if(!b)return alert('Numéro invalide.');
  const ck=await GS.srvApi('sauvegardes','restore_check',{id:b.id});const r=ck.rapport||{};
  if(!confirm('Vérification à blanc (rien n’a été modifié) :\n'+JSON.stringify(r.contenu||r.changements||{})+'\n\nJamais écrasés : '+(r.jamais_ecrase||[]).join(', ')+'\n\nUne sauvegarde de sécurité de l’état actuel sera créée avant. Continuer ?'))return;
  saveIfDirty();const sf=await GS.srvApi('sauvegardes','create',{kind:'securite',snapshot:await gz(JSON.stringify(buildObj()))});
  const ap=await GS.srvApi('sauvegardes','restore_apply',{id:b.id,ticket:ck.billet,safety_id:sf.id||sf.uid});
  if(!ap.snapshot){alert('Restauration serveur appliquée. Sauvegarde de sécurité : '+(ap.securite_id||''));return}
  const o=parse(await ungz(ap.snapshot.b,ap.snapshot.gz));if(!o||!o.db)return alert('Sauvegarde illisible. Vos données actuelles sont conservées.');
  /* comptes et fiches membres : toujours ceux du serveur / de l'appareil actuel, jamais ceux de l'instantané */
  o.db.users=JSON.parse(JSON.stringify(db.users||[]));o.db.membres=Array.from(db.membres||[],m=>JSON.parse(JSON.stringify(m)));DV.importObj(o,false,{srvRestore:true})}catch(e){alert('Restauration impossible : '+(e&&e.message||e))}return}
 if(!DV.srvOn())return alert('Configurez d’abord le serveur (adresse + clé).');let ch=nz((db.eg&&db.eg.nom)||'');const n=prompt('Nom exact de l’église à restaurer depuis le serveur :',(db.eg&&db.eg.nom)||'');if(n===null)return;ch=nz(n);if(!ch)return;
 try{let since=0;const items=[];for(let k=0;k<60;k++){const j=await GS.post('pull',{egls:[ch],since,kinds:['bk']});(j.items||[]).forEach(x=>items.push(x));if(!j.more)break;since=j.srv}const idp='bk_'+ch.replace(/\W/g,'_')+'_',meta=items.find(x=>x.id===idp+'meta');if(!meta)return alert('Aucune sauvegarde trouvée sur le serveur pour « '+n+' ».');const m=JSON.parse(meta.body),ps=[];items.forEach(x=>{if(x.id.startsWith(idp)&&x.id!==idp+'meta'){const b=JSON.parse(x.body);if(b.t===m.ts)ps[b.i]=b.d}});
  if(ps.length<m.parts||ps.some(x=>!x))return alert('La sauvegarde du serveur est incomplète. Réessayez.');const txt=await ungz(ps.join(''),m.gz),o=parse(txt);if(!o||!valid(o.db))return alert('Sauvegarde du serveur illisible.');DV.importObj(o)}catch(e){alert('Restauration impossible : '+(e&&e.message||e))}};
setInterval(()=>{try{if(DV.srvOn()&&me&&me.role==='admin'&&Date.now()-S.srvTs>15*60e3&&(db._rev||0)>0&&!document.hidden)DV.srvBackup(true)}catch(e){}},60000);
/* ---------- état, voyant et rappel ---------- */
function paint(){const el=document.getElementById('svState');const ok=S.lsOk||S.idbOk;const t=S.lastSave?new Date(S.lastSave).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'';
 if(el){el.textContent=ok?'💾 '+t:'⚠️ Non enregistré';el.style.background=ok?(S.lsOk?'rgba(255,255,255,.18)':'#a8791a'):'#b3372f';el.title=ok?'Données enregistrées à '+t+(S.lsOk?'':' (stockage rapide plein : base du navigateur)'):'Enregistrement impossible : exportez une sauvegarde'}
 const c=document.getElementById('vaultCard');if(c){const hh=cardHTML();if(c._h!==hh){c._h=hh;c.innerHTML=hh}}}
setInterval(()=>{try{const h=document.querySelector('header');if(h&&!document.getElementById('svState')){const s=document.createElement('span');s.id='svState';s.style.cssText='font-size:12px;padding:3px 8px;border-radius:12px;background:rgba(255,255,255,.18);white-space:nowrap;cursor:pointer';s.onclick=()=>{try{go('params')}catch(e){}};h.insertBefore(s,h.lastElementChild);paint()}}catch(e){}},2000);
const refreshEst=async()=>{try{if(navigator.storage){if(navigator.storage.persisted)S.persist=await navigator.storage.persisted();if(navigator.storage.estimate){const e=await navigator.storage.estimate();S.usage=e.usage||0;S.quota=e.quota||0}}}catch(e){}paint()};
document.addEventListener('click',function once(){document.removeEventListener('click',once);try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().then(g=>{S.persist=g;paint()})}catch(e){}},{once:true});
refreshEst();setInterval(refreshEst,60000);
setInterval(()=>{try{if(me&&me.role==='admin'&&!S._rem){const lf=+localStorage.getItem(LSFILE)||0;if(Date.now()-lf>7*864e5&&Date.now()-S.lastSave>0){S._rem=1;setTimeout(()=>toast('💾','Sauvegarde conseillée','Aucune sauvegarde fichier depuis plus de 7 jours : Paramètres › Coffre de sécurité.',()=>{go('params')}),500)}}}catch(e){}},30000);
function cardHTML(){const ok=S.lsOk||S.idbOk,lf=+localStorage.getItem(LSFILE)||0,old=!lf||Date.now()-lf>7*864e5,t=S.lastSave?fd(S.lastSave):'—';
 return `<h3>🛡️ Coffre de sécurité des données</h3><p class=mut>Vos données (y compris <b>tous les comptes utilisateurs</b>) sont enregistrées à chaque action, copiées dans une seconde base du navigateur, et conservées dans des points de restauration automatiques.</p>
 <div class=grid><div class=card style="margin:0"><small>État</small><div class=big style="font-size:18px">${ok?'✅ Enregistré':'⚠️ Problème'}</div><small class=mut>${E(t)} · version ${db._rev||0}</small></div><div class=card style="margin:0"><small>Stockage rapide</small><div class=big style="font-size:18px">${S.lsOk?'✅ OK':'⚠️ Plein'}</div><small class=mut>Base du navigateur : ${S.idbOk===false?'⚠️ erreur':'✅ OK'}</small></div><div class=card style="margin:0"><small>Comptes sauvegardés</small><div class=big style="font-size:18px">${db.users.length}</div><small class=mut>+ ${(db.fedResp||[]).length} compte(s) fédéral(aux)</small></div><div class=card style="margin:0"><small>Espace utilisé</small><div class=big style="font-size:18px">${S.quota?mb(S.usage):'—'}</div><small class=mut>${S.quota?'sur '+mb(S.quota):''} · ${S.persist?'stockage protégé ✅':'non protégé'}</small></div></div>
 <p>${old?'⚠️':'✅'} Dernière sauvegarde <b>fichier</b> : ${lf?E(fd(lf)):'jamais'}${old?' — exportez-en une pour être à l’abri d’un effacement du navigateur.':''}</p>
 <div class=row style="justify-content:flex-start;gap:8px;flex-wrap:wrap"><button class=pri onclick="DataVault.saveNow()">💾 Sauvegarder maintenant</button><button class=pri onclick="DataVault.exportDialog()">⬇ Sauvegarde complète (fichier)</button><span class=btn onclick="this.querySelector('input').click()">📥 Restaurer / fusionner un fichier<input class=vh type=file accept=".json,application/json" onchange="DataVault.importFile(this)"></span><button onclick="DataVault.manual()">📌 Créer un point de restauration</button></div>
 <div class=row style="justify-content:flex-start;gap:8px;flex-wrap:wrap;margin-top:8px">${window.showDirectoryPicker?`<button onclick="DataVault.pickDir()">📂 ${S.dir?'Changer le dossier':'Choisir un dossier'} de sauvegarde automatique</button>${S.dir&&!S.dirOk?'<button class=ko onclick="DataVault.dirGrant()">Réactiver le dossier « '+E(S.dir)+' »</button>':S.dir?'<span class=mut>✅ Dossier : '+E(S.dir)+'</span>':''}`:''}${DV.srvOn()?`<button onclick="DataVault.srvBackup()">☁️ Sauvegarder sur le serveur</button><button onclick="DataVault.srvRestore()">☁️ Restaurer depuis le serveur</button><span class=mut>${S.srvTs?'Dernier envoi : '+E(fd(S.srvTs)):''}</span>`:''}</div>
 <h4 style="margin-top:12px">🕘 Points de restauration</h4><div id=vaultPts><p class=mut>Chargement…</p></div>`}
const _vp=V.params;V.params=function(){setTimeout(()=>{refreshEst();DV.points()},50);return _vp.apply(this,arguments)+`<div class=card id=vaultCard>${cardHTML()}</div>`};
/* écran « nouvel appareil » : restauration depuis le serveur */
const _lu=window.loginUI;if(typeof _lu==='function')window.loginUI=function(){const r=_lu.apply(this,arguments);try{const nd=document.querySelector('.card.nd,.card[nd]');if(nd&&DV.srvOn()&&!nd.querySelector('.vsrv')){const b=document.createElement('button');b.className='vsrv';b.style.marginTop='8px';b.textContent='☁️ Restaurer depuis le serveur';b.onclick=()=>DV.srvRestore();nd.appendChild(b)}}catch(e){}return r};
}catch(e){console.error('Coffre de sécurité :',e)}
})();

