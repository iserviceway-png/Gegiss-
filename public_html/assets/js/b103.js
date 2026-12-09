
/* =====================================================================
   V1.102 — ADMINISTRATION reliée au serveur (A : droits / utilisateurs / rôles · B : églises · C : journal du serveur)
   Hors mode serveur : AUCUN changement (tout fonctionne comme avant). Rien n'est retiré ni remplacé : les écrans locaux gardent leur comportement,
   on AJOUTE l'envoi au serveur (qui reste l'autorité des droits) et on affiche clairement le résultat.
   ===================================================================== */
(function(){'use strict';
const SM=()=>{try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi&&!!(window.__srvUser&&window.__srvUser())}catch(e){return false}};
const SU_=()=>{try{return window.__srvUser()||{}}catch(e){return {}}};
const isSup=()=>{const u=SU_();return !!(u.super||u.is_super)};
const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const T=(i,a,b)=>{try{(window.toast||window.TOAST||window._toast)(i,a,b,()=>{})}catch(e){}};
const API=(f,a,b,q)=>GS.srvApi(f,a,b,q);
const ST=window.__admSrv=window.__admSrv||{last:'',err:''};
const fail=(what,e)=>{ST.err=what+' : '+(e&&e.message||e);ST.last='';T('⚠️','Serveur : '+what,String(e&&e.message||e))};
const okMsg=m=>{ST.last=m;ST.err='';T('☁️','Serveur',m)};
const ALLM=()=>{try{return ALL}catch(e){return []}};
let SUC=null,SUT=0;
async function srvUserList(force){if(!force&&SUC&&Date.now()-SUT<15000)return SUC;const r=await API('users','list');SUC=r.users||[];SUT=Date.now();return SUC}
const srvFind=async(login,force)=>{const L=await srvUserList(force);const k=String(login||'').toLowerCase();return L.find(x=>String(x.login||'').toLowerCase()===k)||null};
let CHC=null;
async function srvChurches(force){if(!force&&CHC)return CHC;const r=await API('eglises','list');CHC=r.eglises||[];return CHC}
const churchId=async name=>{const k=nz(name);if(!k)return 0;let L=await srvChurches();let c=L.find(x=>nz(x.nom)===k);if(!c){L=await srvChurches(true);c=L.find(x=>nz(x.nom)===k)}return c?c.id:0};

/* ---------- A1. Matrice : les droits cochés sont aussi enregistrés sur le serveur (une seule requête, regroupée) ---------- */
const mxTimers={};
function rightsOf(t){const R={};ALLM().forEach(k=>{if(!/^[a-zA-Z0-9_]{1,40}$/.test(k))return;const a=(t.actions||{})[k]||{};R[k]={view:!!a.view,add:!!a.add,edit:!!a.edit,delete:!!a.delete}});return R}
async function pushRights(uid){try{const t=(db.users||[]).find(u=>u.id===uid);if(!t||t.role==='admin')return;try{initActions(t)}catch(e){}
  const x=await srvFind(t.login,true);if(!x)return fail('droits non enregistrés',new Error('le compte « '+(t.login||t.nom)+' » n’existe pas encore sur le serveur : créez-le (Utilisateurs ou « Comptes du serveur »).'));
  await API('users','set_rights',{id:x.id,rights:rightsOf(t)});okMsg('Droits de '+(t.nom||t.login)+' enregistrés sur le serveur.')}catch(e){fail('droits de '+uid,e)}}
const mxTarget=()=>{const us=db.users||[];return us.find(u=>u.id===window.__v50mu)||us.find(u=>u.role!=='admin')};
['v50MxSet','v50MxRow','v50MxGrp','v50MxAll','v50MxRole','v50MxCopy'].forEach(n=>{const o=window[n];if(typeof o!=='function'||o.__v102)return;
  const w=function(){const t=mxTarget(),id=t&&t.id,r=o.apply(this,arguments);if(SM()&&id){clearTimeout(mxTimers[id]);mxTimers[id]=setTimeout(()=>pushRights(id),900)}return r};
  w.__v102=1;window[n]=w});

/* ---------- A2. Utilisateurs : création / modification reflétées sur le compte serveur (rôle, service, état, droits) ---------- */
const o_svU=window.svU;
if(typeof o_svU==='function'&&!o_svU.__v102){
  window.svU=async function(id){
    const g=i=>{const e=document.getElementById(i);return e?e.value:''};
    const pre={login:g('f_login').trim(),nom:g('f_nom').trim(),role:g('f_role'),dept:g('f_dept'),eglise:g('f_eglise').trim(),bl:!!(document.getElementById('f_bl')||{}).checked,pw:g('f_pw').trim()};
    const r=await o_svU.apply(this,arguments);
    if(!SM()||!pre.login)return r;
    try{const u=(db.users||[]).find(x=>id?x.id===id:String(x.login||'').toLowerCase()===pre.login.toLowerCase());if(!u||u.role==='admin'&&!isSup())return r;
      let x=await srvFind(u.login,true);
      if(!x){const body={login:u.login,full_name:u.nom||u.login,role:u.role,department:u.dept||undefined};
        if(isSup()||(SV()&&SV().user&&(SV().user.eglises||[]).length>1)){const c=await churchId(u.eglise);if(!c)throw new Error('église « '+(u.eglise||'?')+' absente du serveur : enregistrez-la d’abord (Administration › Églises).');body.church_id=c}
        if(pre.pw&&pre.pw.length>=10&&/[a-z]/.test(pre.pw)&&/[A-Z]/.test(pre.pw)&&/\d/.test(pre.pw)){body.password=pre.pw;body.definitif=1}body.legacy_id=String(u.id);
        const c=await API('users','create',body);
        okMsg('Compte « '+u.login+' » créé sur le serveur.');
        if(c.mot_de_passe_provisoire)alert('🔐 Compte serveur « '+u.login+' » créé.\nMot de passe PROVISOIRE (affiché une seule fois, à changer à la première connexion) :\n\n'+c.mot_de_passe_provisoire);
        SUC=null;x=await srvFind(u.login,true)}
      else{const b={id:x.id,full_name:u.nom||u.login,department:u.dept||null,is_active:!u.blocked,legacy_id:String(u.id)};if(u.role!==x.role)b.role=u.role;if(pre.pw&&!(me&&u.id===me.id)){b.password=pre.pw;b.definitif=1}
        try{await API('users','update',b);okMsg('Compte « '+u.login+' » mis à jour sur le serveur.')}catch(e){if(!/Aucune modification/.test(String(e.message)))throw e}}
      if(x&&u.role!=='admin')await pushRights(u.id)}catch(e){fail('compte « '+pre.login+' »',e)}
    return r};
  window.svU.__v102=1}

/* ---------- A3. Rôles personnalisés : enregistrés sur le serveur par le SUPERADMIN (droit « voir » aux modules choisis) ---------- */
const o_svRole=window.svRole,o_delRole=window.delRole;
if(typeof o_svRole==='function'&&!o_svRole.__v102){
  window.svRole=function(key){const kEl=document.getElementById('f_key'),k=key||(kEl?kEl.value.trim().toLowerCase().replace(/[^a-z0-9]/g,''):''),r=o_svRole.apply(this,arguments);
    if(!SM()||!k)return r;const ro=(db.roles||[]).find(x=>x.key===k);if(!ro)return r;
    if(!isSup()){T('ℹ️','Rôle enregistré sur cet appareil','Seul le super administrateur l’enregistre aussi sur le serveur.');return r}
    API('users','role_save',{code:k,label:ro.label,modules:ro.perms||[]}).then(()=>okMsg('Rôle « '+ro.label+' » enregistré sur le serveur.')).catch(e=>fail('rôle « '+k+' »',e));return r};
  window.svRole.__v102=1}
if(typeof o_delRole==='function'&&!o_delRole.__v102){
  window.delRole=async function(key){const had=(db.roles||[]).some(x=>x.key===key),r=await o_delRole.apply(this,arguments);
    if(!SM()||!had||(db.roles||[]).some(x=>x.key===key))return r;
    if(!isSup())return r;try{await API('users','role_delete',{code:key});okMsg('Rôle « '+key+' » retiré du serveur.')}catch(e){fail('suppression du rôle « '+key+' »',e)}return r};
  window.delRole.__v102=1}

/* ---------- B. Églises : fiche enregistrée / désactivée côté serveur (création et retrait : SUPERADMIN seul) ---------- */
const srvEg=e=>({nom:e.nom,adresse:e.adresse||'',ville:e.ville||'',pays:e.pays||'',telephone:e.tel||e.telephone||'',email:e.email||''});
async function egPush(e){if(isSup()){const r=await API('eglises','create',srvEg(e));CHC=null;return r}
  const id=await churchId(e.nom);if(!id)throw new Error('cette église n’existe pas sur le serveur : seul le super administrateur peut l’y ajouter.');const b=srvEg(e);delete b.nom;await API('eglises','update',Object.assign({id},b));CHC=null;return {id}}
const o_svEgl=window.svEgl;
if(typeof o_svEgl==='function'&&!o_svEgl.__v102){
  window.svEgl=function(id){const g=k=>{const el=document.getElementById('f_'+k);return el?el.value.trim():''};const e={nom:g('nom'),adresse:g('adresse'),ville:g('ville'),pays:g('pays'),tel:g('tel'),email:g('email')};
    const r=o_svEgl.apply(this,arguments);if(!SM()||!e.nom)return r;
    egPush(e).then(()=>okMsg('Église « '+e.nom+' » enregistrée sur le serveur.')).catch(x=>fail('église « '+e.nom+' »',x));return r};
  window.svEgl.__v102=1}
const o_egDel=window.egDelAll;
if(typeof o_egDel==='function'&&!o_egDel.__v102){
  window.egDelAll=async function(nom){const L=(window.knownEglises?knownEglises():[]).slice(),had=L.some(n=>nz(n)===nz(nom)),r=await o_egDel.apply(this,arguments);
    if(!SM()||!had)return r;const still=(window.knownEglises?knownEglises():[]).some(n=>nz(n)===nz(nom));if(still)return r;
    if(!isSup()){T('ℹ️','Église retirée sur cet appareil','Seul le super administrateur la retire aussi du serveur.');return r}
    try{const id=await churchId(nom);if(id){const x=await API('eglises','delete',{id,purge:true});CHC=null;okMsg('Église « '+nom+' » '+(x.mode==='desactivee'?'DÉSACTIVÉE sur le serveur (données conservées).':'supprimée du serveur.'))}}catch(e){fail('retrait de l’église « '+nom+' »',e)}
    return r};
  window.egDelAll.__v102=1}
window.admSrvEglises=async function(){if(!SM()||!isSup())return;const out=document.getElementById('admEgOut');const say=m=>{if(out)out.textContent=m};say('Envoi en cours…');
  try{const names=new Set((window.knownEglises?knownEglises():[]).filter(Boolean));const loc=db.eglises||[];loc.forEach(e=>e&&e.nom&&names.add(e.nom));let n=0,deja=0;
    for(const nom of names){const e=loc.find(x=>x.nom===nom)||{nom};const r=await API('eglises','create',srvEg(e));if(r.deja)deja++;else n++}
    CHC=null;say('✅ '+n+' église(s) créée(s) sur le serveur, '+deja+' déjà présente(s) (mises à jour). Rien n’a été supprimé.')}catch(e){say('⚠️ '+(e&&e.message||e))}};
(function(){const o=window.V&&V.eglises;if(typeof o!=='function'||o.__v102)return;V.eglises=function(){const h=o.apply(this,arguments);
  if(typeof h!=='string'||!SM()||!isSup())return h;
  return h+'<div class=card><h3>☁️ Églises sur le serveur</h3><p class=mut><small>Enregistre sur le serveur toutes les églises connues de cet appareil (création idempotente : aucun doublon, rien n’est supprimé). Seul le super administrateur ajoute ou retire une église du serveur ; une église liée à des données est désactivée, jamais effacée.</small></p><button class=pri onclick="admSrvEglises()">☁️ Envoyer les églises au serveur</button> <span id=admEgOut class=mut></span></div>'};V.eglises.__v102=1})();

/* ---------- C. Journal d'audit : onglet « Journal du serveur » (lecture seule, cloisonné par église côté serveur) ---------- */
const AF=window.__admAf=window.__admAf||{q:'',action:'',user:'',from:'',to:'',off:0};
window.admAudLoad=async function(off){if(!SM())return;const box=document.getElementById('admAudOut');if(!box)return;AF.off=Math.max(0,off|0);
  ['q','action','user','from','to'].forEach(k=>{const e=document.getElementById('admAf_'+k);if(e)AF[k]=e.value.trim()});
  box.innerHTML='<p class=mut>Chargement…</p>';
  const qs=['q','action','user','from','to'].filter(k=>AF[k]).map(k=>k+'='+encodeURIComponent(AF[k])).concat(['limit=100','offset='+AF.off]).join('&');
  try{const r=await API('audit','list',undefined,qs);const it=r.items||[];
    box.innerHTML='<p class=mut><small>'+r.total+' entrée(s) au total — affichage '+(it.length?AF.off+1:0)+'–'+(AF.off+it.length)+'. Journal du serveur : lecture seule, non modifiable depuis le navigateur.</small></p>'+(it.length?'<div class=tw><table><tr><th>Date (UTC)<th>Auteur<th>Action<th>Élément<th>Détail'+it.map(a=>'<tr><td>'+esc(String(a.created_at||'').slice(0,19))+'<td>'+esc(a.actor||'—')+'<td>'+esc(a.action)+'<td>'+esc((a.entity||'')+(a.entity_id?' #'+a.entity_id:''))+'<td><small>'+esc(JSON.stringify(a.detail||{}).slice(0,160))+'</small>').join('')+'</table></div>':'<p class=mut>Aucune entrée.</p>')+'<div class=row>'+(AF.off>0?'<button onclick="admAudLoad('+(AF.off-100)+')">← Plus récentes</button>':'')+(AF.off+it.length<r.total?'<button onclick="admAudLoad('+(AF.off+100)+')">Plus anciennes →</button>':'')+'</div>'}
  catch(e){box.innerHTML='<p class=err>⚠️ '+esc(e&&e.message||e)+'</p>'}};
(function(){const o=window.V&&V.audit;if(typeof o!=='function'||o.__v102)return;V.audit=function(){const h=o.apply(this,arguments);if(typeof h!=='string'||!SM())return h;
  const f=k=>esc(AF[k]||'');
  return h+'<div class=card id=admAudCard><h3>☁️ Journal du serveur</h3><p class=mut><small>Toutes les actions enregistrées par le serveur (connexions, droits, comptes, églises, données…), quel que soit l’appareil. Chaque église ne voit que son propre journal ; le super administrateur voit tout.</small></p><div class=row><input id=admAf_q placeholder="🔎 Rechercher…" value="'+f('q')+'" style="max-width:180px"><input id=admAf_action placeholder="Action exacte" value="'+f('action')+'" style="max-width:150px"><input id=admAf_user placeholder="Auteur (login)" value="'+f('user')+'" style="max-width:150px"><input type=date id=admAf_from value="'+f('from')+'" title="Du"><input type=date id=admAf_to value="'+f('to')+'" title="Au"><button class=pri onclick="admAudLoad(0)">Afficher</button></div><div id=admAudOut></div></div>'};V.audit.__v102=1})();
})();
/* V1.102 (E) — Appareils UCO enregistrés : liste et révocation par l'administration (le registre est aussi enregistré sur le serveur). */
(function(){const o=window.V&&V.users;if(typeof o!=='function'||o.__v102e)return;
 const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.ucoRevoke=async function(id){const d=(db.ucoDevices||[]).find(x=>x.id===id);if(!d)return;
  if(typeof ensAsk==='function'){const r=await ensAsk('Révoquer cet appareil UCO ? Il ne pourra plus ouvrir l’Espace Admin par QR tant qu’il n’est pas réenregistré.');if(!r)return}else if(!confirm('Révoquer cet appareil UCO ?'))return;
  db.ucoDevices=(db.ucoDevices||[]).filter(x=>x.id!==id);try{fedLog('Appareil UCO révoqué ('+(d.egl||'?')+', '+(d.registeredAt||'')+')')}catch(e){}save();try{go(cur)}catch(e){}};
 V.users=function(){const h=o.apply(this,arguments);if(typeof h!=='string')return h;
  const L=db.ucoDevices||[];
  return h+'<div class=card><h3>📱 Appareils UCO enregistrés</h3><p class=mut><small>Chaque appareil enregistré pour l’accès par QR à l’Espace Admin. Révoquer un appareil le retire du registre (aussi sur le serveur) : il ne pourra plus se connecter par QR.</small></p>'+(L.length?'<div class=tw><table><tr><th>Église<th>Enregistré le<th>Empreinte<th>'+L.map(d=>'<tr><td>'+esc(d.egl||'—')+'<td>'+esc(d.registeredAt||'—')+'<td><code>'+esc(String(d.fp||'').slice(0,8))+'</code><td><button class=dng onclick="ucoRevoke(\''+esc(d.id)+'\')">Révoquer</button>').join('')+'</table></div>':'<p class=mut>Aucun appareil enregistré.</p>')+'</div>'};V.users.__v102e=1})();

/* V1.102 (F) — Notifications destinées aux membres (contribution enregistrée, message du comité, message d'un membre…) : enregistrées sur le serveur pour que le membre les lise depuis n'importe quel appareil. */
(function(){const SM=()=>{try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi&&!!(window.__srvUser&&window.__srvUser())}catch(e){return false}};
 const nz=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');let busy=false,CHL=null;
 async function chId(name){const k=nz(name);if(!k)return 0;if(!CHL){const r=await GS.srvApi('eglises','list');CHL=r.eglises||[]}let c=CHL.find(x=>nz(x.nom)===k);if(!c){const r=await GS.srvApi('eglises','list');CHL=r.eglises||[];c=CHL.find(x=>nz(x.nom)===k)}return c?c.id:0}
 async function push(){if(busy||!SM()||document.hidden)return;const L=(db.mbNotif||[]).filter(n=>n&&n.id&&n.mid&&n.msg&&!n.srv&&(n.srvTry||0)<6);if(!L.length)return;busy=true;
  try{const by={};L.slice(0,100).forEach(n=>{(by[n.egl||'']=by[n.egl||'']||[]).push(n)});let ch=false;
   for(const e of Object.keys(by)){const cid=await chId(e||(typeof curEgl==='function'?curEgl():''));const A=by[e];
    if(!cid){A.forEach(n=>{n.srvTry=(n.srvTry||0)+1});ch=true;continue}
    let r;try{r=await GS.srvApi('espace_membre','notif_push',{church_id:cid,items:A.map(n=>({ref:n.id,mid:n.mid,src:n.src,type:n.type,title:n.titre,message:n.msg,detail:n.detail,date:n.date}))})}catch(x){A.forEach(n=>{n.srvTry=(n.srvTry||0)+1});ch=true;continue}
    (r.resultats||[]).forEach(o=>{const n=A[o.i];if(!n)return;if(o.status===200||o.status===201)n.srv=1;else n.srvTry=(n.srvTry||0)+1;ch=true})}
   if(ch)try{save()}catch(x){}}catch(e){}finally{busy=false}}
 setInterval(push,15000);window.__mbNotifPush=push})();

/* V1.103 — Diagnostic de synchronisation : plus aucun échec d'envoi silencieux. Bandeau « ⚠ Synchronisation » (seulement en cas de problème) + détail par module + contrôle des migrations du serveur (lecture seule). Aucune donnée modifiée. */
(function(){if(window.__syncDiag)return;const S=()=>window.__srv;const esc=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const probs=()=>{const s=S();if(!s)return [];const o=[];(s.stores||[]).forEach(st=>{if(st.err&&!(st.err.net&&Date.now()-st.err.t>120000&&false))o.push({nom:st.c.nom,m:st.err.m,net:!!st.err.net,refus:!!st.err.refus})});if(s.dnErr)o.unshift({nom:'Lecture du magasin de données (donnees.php)',m:'code '+s.dnErr.s+(s.dnErr.m?' : '+s.dnErr.m:''),net:false,refus:false,pull:true});return o};
 const authed=()=>{try{return !!(window.GS&&GS.srvApi&&typeof me!=='undefined'&&me)}catch(e){return false}};
 function badge(){let b=document.getElementById('syncWarn');const p=authed()?probs():[];
  if(!p.length){if(b)b.remove();return}
  if(!b){b=document.createElement('button');b.id='syncWarn';b.type='button';b.style.cssText='position:fixed;left:10px;bottom:10px;z-index:9998;background:#b45309;color:#fff;border:0;border-radius:20px;padding:7px 13px;font:600 12.5px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);cursor:pointer';b.onclick=panel;document.body.appendChild(b)}
  b.textContent='⚠ Synchronisation serveur : '+p.length+' module'+(p.length>1?'s':'')+' en échec'}
 async function panel(){const p=probs();const d=document.createElement('div');d.id='syncPanel';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px';
  d.innerHTML='<div style="background:var(--card,#fff);color:var(--tx,#111);max-width:640px;width:100%;max-height:88vh;overflow:auto;border-radius:12px;padding:16px;font:14px system-ui,sans-serif"><h3 style="margin:0 0 8px">⚠ Synchronisation avec le serveur</h3><p style="margin:0 0 8px">Les données de ces modules <b>restent enregistrées sur cet appareil</b> mais n\'ont pas pu être envoyées au serveur. Elles repartiront automatiquement dès que la cause sera réglée.</p><ul id=syncL style="padding-left:18px;margin:0 0 10px">'+p.map(x=>'<li><b>'+esc(x.nom)+'</b> — '+esc(x.m)+(x.net?' <i>(serveur injoignable)</i>':'')+(/indisponible/i.test(x.m)?' <i>(erreur 503 : base du serveur arrêtée ou migration manquante → bouton « Vérifier »)</i>':'')+'</li>').join('')+'</ul><div id=syncS style="margin:8px 0"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button id=syncChk class=btn>Vérifier les migrations du serveur</button><button id=syncClose class=btn>Fermer</button></div></div>';
  document.body.appendChild(d);d.querySelector('#syncClose').onclick=()=>d.remove();
  d.querySelector('#syncChk').onclick=async()=>{const o=d.querySelector('#syncS');o.textContent='Vérification…';try{const r=await S().req('health.php','schema=1');if(r.s!==200||!r.j){o.innerHTML='Contrôle impossible (code '+r.s+(r.j&&r.j.error?' : '+esc(r.j.error):'')+'). Le serveur est peut-être arrêté ou le fichier health.php est ancien : copiez la dernière version du dossier api/.';return}
    if(r.j.complet){o.innerHTML='✅ Toutes les migrations requises sont présentes sur le serveur ('+esc(r.j.pilote)+'). La cause est ailleurs : droits de l\'utilisateur (module non autorisé), église non reconnue ou erreur serveur — voir la liste ci-dessus.'}
    else{const mg=[...new Set(r.j.manquant.map(x=>x.migration))].sort((a,b)=>a-b);o.innerHTML='<b style="color:#b91c1c">Migrations manquantes sur la base du serveur :</b><ul style="padding-left:18px">'+r.j.manquant.map(x=>'<li>migration '+x.migration+' — table <code>'+esc(x.table)+'</code> absente → '+esc(x.fonction)+'</li>').join('')+'</ul><p>À appliquer (après une sauvegarde de la base) : '+mg.map(n=>'<code>'+n+'_*.'+esc(r.j.pilote==='pgsql'?'postgres':'mysql')+'.sql</code>').join(', ')+' dans le dossier <code>database/'+(r.j.pilote==='pgsql'?'postgres':'mysql')+'/</code>, dans l\'ordre.</p>'}}
   catch(e){o.textContent='Contrôle impossible : '+(e&&e.message||e)}}}
 window.__syncDiag={probs,badge,panel};setInterval(()=>{try{badge()}catch(e){}},4000)})();

/* V1.103 — Utilisateurs en mode serveur : (1) le mot de passe saisi par l'administrateur/superadmin doit respecter la règle du serveur AVANT tout enregistrement (sinon le compte existerait ici mais ne pourrait pas se connecter) ; (2) blocage / déblocage / suppression d'un compte → compte désactivé / réactivé sur le serveur. Création et modification (identifiant, mot de passe, rôle, droits) : voir V1.102 ci-dessus. */
(function(){if(window.__usrSrv)return;const on=()=>{try{return typeof window.__srvMode==='function'&&window.__srvMode()&&window.__srv&&__srv.req}catch(e){return false}};
 const pwOk=p=>p.length>=10&&p.length<=200&&/[a-z]/.test(p)&&/[A-Z]/.test(p)&&/\d/.test(p);
 const PWMSG='Mode serveur : le mot de passe doit avoir au moins 10 caractères, avec une minuscule, une majuscule et un chiffre (règle du serveur). Rien n\'a été enregistré.';
 async function srvFind(u){const r=await __srv.req('users.php','a=list');if(r.s!==200)return null;const L=r.j.users||[];return L.find(x=>x.legacy_id==='local:'+String(u.id).replace(/[^A-Za-z0-9_.-]/g,''))||L.find(x=>String(x.login).toLowerCase()===String(u.login).toLowerCase())||null}
 async function setActive(u,act){if(!on())return;try{const s=await srvFind(u);if(!s||!!s.actif===act)return;await __srv.req('users.php','',{a:'update',id:s.id,is_active:act})}catch(e){console.warn('user active',e)}}
 const w=(n,f)=>{try{const o=window[n];if(typeof o!=='function'||o.__u103)return;f.__u103=1;window[n]=f}catch(e){}};
 const s0=window.svU;if(typeof s0==='function')w('svU',function(id){if(on()){const pw=((document.getElementById('f_pw')||{}).value||'').trim();if(pw&&!pwOk(pw))return alert(PWMSG)}return s0.apply(this,arguments)});
 ['blkU','unb'].forEach(n=>{const o=window[n];if(typeof o!=='function')return;w(n,async function(id){const r=await o.apply(this,arguments);try{const u=db.users.find(x=>x.id===id);if(u&&on())await setActive(u,!u.blocked)}catch(e){}return r})});
 const d0=window.del;if(typeof d0==='function')w('del',async function(c,id){const u=c==='users'?db.users.find(x=>x.id===id):null,copy=u&&Object.assign({},u);const r=await d0.apply(this,arguments);try{if(copy&&on()&&!db.users.some(x=>x.id===id))await setActive(copy,false)}catch(e){}return r});
 /* comptes présents sur cet appareil mais ABSENTS du serveur (créés avant la liaison serveur) : listés dans l'écran Utilisateurs, avec envoi en un clic (mots de passe provisoires affichés une seule fois) */
 const esc=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 async function missing(){const r=await __srv.req('users.php','a=list');if(r.s!==200)return null;const L=r.j.users||[];const lg=new Set(L.map(x=>String(x.login).toLowerCase()),);
  return (db.users||[]).filter(u=>u&&u.login&&(!me||u.id!==me.id)&&!lg.has(String(u.login).toLowerCase()))}
 async function fillMiss(){const h=document.getElementById('usrMiss');if(!h||!on())return;let M;try{M=await missing()}catch(e){return}if(!M||!M.length){h.innerHTML='';return}
  h.innerHTML='<div class=card style="border-left:4px solid #b45309"><b>⚠ '+M.length+' compte'+(M.length>1?'s':'')+' de cet appareil absent'+(M.length>1?'s':'')+' du serveur</b> — ces personnes ne peuvent pas se connecter : '+M.map(u=>'<code>'+esc(u.login)+'</code>').join(', ')+'.<p class=mut style="margin:6px 0">Solution 1 : ouvrez le compte, saisissez un mot de passe et enregistrez (il est créé sur le serveur avec CE mot de passe). Solution 2 : envoi groupé ci-dessous (mots de passe provisoires générés par le serveur, affichés une seule fois, changement exigé à la 1re connexion).</p><button class=pri id=usrMissGo type=button>Créer ces comptes sur le serveur</button></div>';
  document.getElementById('usrMissGo').onclick=async()=>{if(!confirm('Créer '+M.length+' compte(s) sur le serveur avec un mot de passe provisoire ?'))return;
   const r=await __srv.req('users.php','',{a:'import_local',users:M.map(u=>({id:u.id,login:u.login,nom:u.nom,role:u.role,service:u.dept,eglise:u.eglise,blocked:!!u.blocked,actions:u.actions||{}}))});
   if(r.s!==200)return alert('Refusé par le serveur : '+((r.j&&r.j.error)||r.s));
   const t='Comptes créés sur le serveur :\n\n'+(r.j.crees||[]).map(x=>x.login+'  →  '+x.mot_de_passe_provisoire).join('\n')+((r.j.ignores||[]).length?'\n\nNon créés :\n'+r.j.ignores.map(x=>x.login+' ('+x.raison+')').join('\n'):'')+'\n\nNotez ces mots de passe maintenant : ils ne seront plus affichés.';
   const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px';d.innerHTML='<div style="background:var(--card,#fff);color:var(--tx,#111);max-width:560px;width:100%;border-radius:12px;padding:16px"><pre id=usrMissOut style="white-space:pre-wrap;font:13px monospace"></pre><button class=pri type=button id=usrMissOk>J\'ai noté</button></div>';document.body.appendChild(d);d.querySelector('#usrMissOut').textContent=t;d.querySelector('#usrMissOk').onclick=()=>{d.remove();fillMiss()}}}
 try{const o=V.users;if(typeof o==='function'&&!o.__u103){const f=function(){let h=o.apply(this,arguments);if(typeof h==='string'&&on()){h='<div id=usrMiss></div>'+h;setTimeout(fillMiss,60)}return h};f.__u103=1;V.users=f}}catch(e){}
 window.__usrSrv={srvFind,setActive,pwOk}})();

/* V1.104 — Appels reliés au serveur : configuration ICE (STUN + TURN à identifiants temporaires) fournie par api/appels.php ; l'appel attend (max 2,5 s) cette configuration avant de créer la connexion. Signalisation : relais serveur existant (db.calls). */
(function(){if(window.__callSrv)return;const on=()=>{try{return typeof window.__srvMode==='function'&&window.__srvMode()&&window.__srv&&__srv.req}catch(e){return false}};
 let pend=null;
 async function load(){if(!on())return;try{const r=await __srv.req('appels.php','a=ice');if(r.s===200&&r.j&&Array.isArray(r.j.iceServers)){window.__callIce={servers:r.j.iceServers,exp:Date.now()+Math.max(120,(r.j.ttl||3600)-120)*1000,turn:!!r.j.turn};return true}}catch(e){}return false}
 const prefetch=()=>{const c=window.__callIce;if(c&&c.exp>Date.now())return Promise.resolve();if(!pend){pend=load().finally(()=>{setTimeout(()=>{pend=null},3000)})}return Promise.race([pend,new Promise(r=>setTimeout(r,2500))])};
 const w=n=>{const o=window[n];if(typeof o!=='function'||o.__c104)return;const f=async function(){try{await prefetch()}catch(e){}return o.apply(this,arguments)};f.__c104=1;window[n]=f};
 w('v31Call');w('v31Accept');
 setTimeout(()=>{prefetch()},4000);setInterval(()=>{const c=window.__callIce;if(on()&&(!c||c.exp-Date.now()<600000))load()},300000);
 new MutationObserver(()=>{const h=document.getElementById('v31srv');if(!h||h.dataset.f||!on())return;h.dataset.f=1;__srv.req('appels.php','a=status').then(r=>{if(r.s!==200||!r.j)return h.textContent='Serveur d\'appels : état indisponible.';h.innerHTML=r.j.turn?'✅ Le serveur fournit déjà un relais TURN ('+(r.j.mode==='ephemeral'?'identifiants temporaires signés':'identifiants fixes')+') : '+(r.j.hotes||[]).map(x=>'<code>'+String(x).replace(/[<&]/g,'')+'</code>').join(', ')+'. Les champs ci-dessous sont facultatifs (secours).':'ℹ️ Aucun TURN configuré sur le serveur (TURN_URLS / TURN_SECRET dans .env) : appels directs seulement (STUN).'}).catch(()=>{})}).observe(document.body,{childList:true,subtree:true});
 window.__callSrv={load,prefetch}})();

/* V1.104 — GEGISS CALC : calculatrice du module Finance (priorités de calcul, %, historique, conversion USD/CDF/EUR avec les taux du budget). Aucune évaluation de code (analyseur arithmétique), aucune donnée envoyée. */
(function(){if(window.gCalc)return;
 const TAU=()=>{const t=(db.budget&&db.budget.cfg&&db.budget.cfg.taux)||{};return {USD:t.USD>0?+t.USD:1,CDF:t.CDF>0?+t.CDF:2800,EUR:t.EUR>0?+t.EUR:0.92}};
 const BASE=()=>(db.budget&&db.budget.cfg&&db.budget.cfg.base)||'USD';
 const HK='gcalc_hist';const hRead=()=>{try{return JSON.parse(localStorage.getItem(HK)||'[]')}catch(e){return[]}};const hWrite=a=>{try{localStorage.setItem(HK,JSON.stringify(a.slice(0,20)))}catch(e){}};
 /* analyse : nombres, + - * / %, moins unaire. Retourne un nombre ou lève 'err' */
 function calc(src){const s=String(src||'').replace(/\s+/g,'');if(!s)return null;const it=[];let i=0,exp='n';
  const num=()=>{let j=i;while(j<s.length&&/[0-9.]/.test(s[j]))j++;const t=s.slice(i,j);if(!/^(\d+\.?\d*|\.\d+)$/.test(t))throw 'err';i=j;return parseFloat(t)};
  let sign=1;const terms=[];let cur=null;
  while(i<s.length){const c=s[i];
   if(exp==='n'){if(c==='-'){sign=-sign;i++;continue}if(c==='+'){i++;continue}let v=sign*num();sign=1;let pct=false;while(s[i]==='%'){v/=100;pct=true;i++}cur={v,pct};exp='o';continue}
   if(c==='%'){cur.v/=100;cur.pct=true;i++;continue}
   if('+-*/'.includes(c)){it.push(cur,c);cur=null;exp='n';i++;continue}throw 'err'}
  if(exp==='n'){ if(it.length===0)return null; it.push({v:0,pct:false,vide:true}) } else it.push(cur);
  /* ignore un opérateur final en attente */
  if(it[it.length-1].vide){it.pop();it.pop()}
  /* passe 1 : * / */
  const o=[it[0]],ops=[];for(let k=1;k<it.length;k+=2){const op=it[k],r=it[k+1];if(op==='*'||op==='/'){const l=o.pop();if(op==='/'&&r.v===0)throw 'div0';o.push({v:op==='*'?l.v*r.v:l.v/r.v,pct:false})}else{ops.push(op);o.push(r)}}
  /* passe 2 : + - (le % à droite d'une addition/soustraction porte sur le total courant) */
  let acc=o[0].v;for(let k=0;k<ops.length;k++){const r=o[k+1];const v=r.pct?acc*r.v:r.v;acc=ops[k]==='+'?acc+v:acc-v}
  if(!isFinite(acc))throw 'err';return +acc.toPrecision(12)}
 const fmtN=(n,max)=>{if(n===null||n===undefined||n==='')return '0';try{return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:max==null?8:max}).format(n)}catch(e){return String(n)}};
 const disp=e=>String(e).replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−').replace(/\./g,',');
 let ex='',res=null,err='',fr=null,to=null;
 function css(){if(document.getElementById('gcalcCss'))return;const s=document.createElement('style');s.id='gcalcCss';s.textContent=`
#gcalcOv{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:12px;background:radial-gradient(circle at 20% 80%,rgba(120,40,160,.55),transparent 45%),radial-gradient(circle at 85% 20%,rgba(0,150,160,.5),transparent 45%),rgba(6,10,16,.92);overflow:auto}
#gcalc{width:100%;max-width:350px;border-radius:30px;padding:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.22);box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.25);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font-family:system-ui,sans-serif;color:#fff}
#gcalc .gh{display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px;font-size:13px;opacity:.85}
#gcalc .gh button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;opacity:.8}
#gcalc .gd{border-radius:20px;padding:10px 16px;margin-bottom:14px;text-align:right;background:rgba(0,0,0,.28);border:1px solid rgba(0,220,230,.28);min-height:78px;overflow:hidden}
#gcalc .ge{font-size:16px;opacity:.7;min-height:22px;word-break:break-all}
#gcalc .gr{font-size:34px;font-weight:600;color:#bff;word-break:break-all;line-height:1.2}
#gcalc .gg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
#gcalc .gg button{height:58px;border-radius:18px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.14);color:#fff;font-size:20px;cursor:pointer;transition:transform .08s,box-shadow .15s}
#gcalc .gg button:active{transform:scale(.94)}
#gcalc .gg .ac,#gcalc .gg .de{background:rgba(190,60,200,.35);border-color:rgba(230,120,240,.55);color:#f6d6ff}
#gcalc .gg .op{background:rgba(0,170,180,.3);border-color:rgba(0,220,230,.5);color:#aff}
#gcalc .gg .eq{background:rgba(0,200,215,.55);border-color:#4ff;box-shadow:0 0 22px rgba(0,220,255,.45);color:#fff}
#gcalc .gg .eq:hover{box-shadow:0 0 35px rgba(0,220,255,.7)}
#gcalc .gg .zr{grid-column:span 2}
#gcalc .gx{margin-top:12px;padding:10px;border-radius:16px;background:rgba(0,0,0,.25);font-size:13px}
#gcalc select,#gcalc .gx button{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:5px 8px;font-size:13px}
#gcalc select{width:auto!important;display:inline-block!important;margin:2px 0!important;min-width:0}#gcalc select option{color:#000}#gcalc .cv small{display:block;font-size:11.5px;opacity:.7;margin-top:2px}#gcalc .gx button{width:auto!important;margin:2px 0!important;display:inline-block!important}
#gcalc .gx .cv{font-size:17px;color:#bff;margin-top:6px;word-break:break-all}
#gcalc .gh2{max-height:96px;overflow:auto;margin-top:6px}
#gcalc .gh2 div{padding:3px 0;border-bottom:1px solid rgba(255,255,255,.1);cursor:pointer;opacity:.85;font-size:12.5px}`;document.head.appendChild(s)}
 function paint(){const o=document.getElementById('gcalc');if(!o)return;
  let pv=null;if(!err){try{pv=calc(ex)}catch(e){pv=null}}
  o.querySelector('.ge').textContent=disp(ex)||' ';
  o.querySelector('.gr').textContent=err?err:(res!==null&&ex===String(res)?fmtN(res):(pv!==null?fmtN(pv):(ex?'…':'0')));
  const cur=err?null:(pv!==null?pv:(res!==null?res:null));
  const T=TAU(),a=fr,b=to;o.querySelector('.cv').innerHTML=cur===null?'—':fmtN(cur/T[a]*T[b],2)+' '+b+'<small>1 '+a+' = '+fmtN(T[b]/T[a],6)+' '+b+'</small>';
  o.querySelector('.gh2').innerHTML=hRead().map((h,i)=>'<div data-i="'+i+'">'+disp(h.e)+' = <b>'+fmtN(h.r)+'</b></div>').join('')||'<div style="opacity:.5;cursor:default">Aucun calcul pour l\'instant</div>'}
 function press(k){err='';const last=ex.slice(-1);
  if(/^[0-9]$/.test(k)){const m=ex.match(/[0-9.]*$/)[0];if(m==='0'&&k==='0')return paint();if(m==='0'&&k!=='0')ex=ex.slice(0,-1);if(last==='%')ex+='*';ex+=k}
  else if(k==='.'){const m=ex.match(/[0-9.]*$/)[0];if(m.includes('.'))return;ex+=m===''?'0.':'.'}
  else if('+-*/'.includes(k)){if(ex===''){if(k==='-')ex='-';else if(res!==null)ex=String(res)+k}else if('+-*/'.includes(last)){if(ex.length===1&&last==='-')return;ex=ex.slice(0,-1)+k}else ex+=k}
  else if(k==='%'){if(ex===''||'+-*/%'.includes(last))return;ex+='%'}
  else if(k==='AC'){ex='';res=null}
  else if(k==='DEL'){ex=ex.slice(0,-1)}
  else if(k==='='){if(!ex)return;let r;try{r=calc(ex)}catch(e){err=e==='div0'?'Division par zéro':'Erreur';return paint()}if(r===null)return;const h=hRead();h.unshift({e:ex,r});hWrite(h);res=r;ex=String(r)}
  paint()}
 function open(){css();close();fr=fr||BASE();if(!TAU()[fr])fr='USD';to=to||(fr==='CDF'?'USD':'CDF');
  const d=document.createElement('div');d.id='gcalcOv';
  const keys=[['AC','ac','AC'],['DEL','de','DEL'],['%','op','%'],['/','op','÷'],['7','','7'],['8','','8'],['9','','9'],['*','op','×'],['4','','4'],['5','','5'],['6','','6'],['-','op','−'],['1','','1'],['2','','2'],['3','','3'],['+','op','+'],['0','zr','0'],['.','','.'],['=','eq','=']];
  d.innerHTML='<div id=gcalc role=dialog aria-label="Gegiss Calc"><div class=gh><b>🧮 Gegiss Calc</b><button type=button data-x aria-label="Fermer">✕</button></div><div class=gd><div class=ge></div><div class=gr>0</div></div><div class=gg>'+keys.map(k=>'<button type=button data-k="'+k[0]+'" class="'+k[1]+'">'+k[2]+'</button>').join('')+'</div><div class=gx><div>Conversion (taux du budget) : <select id=gcF>'+['USD','CDF','EUR'].map(c=>'<option'+(c===fr?' selected':'')+'>'+c+'</option>').join('')+'</select> → <select id=gcT>'+['USD','CDF','EUR'].map(c=>'<option'+(c===to?' selected':'')+'>'+c+'</option>').join('')+'</select> <button type=button id=gcS title="Inverser">⇄</button></div><div class=cv>—</div><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button type=button id=gcC>Copier le résultat</button><button type=button id=gcH>Effacer l\'historique</button></div><div class=gh2></div></div></div>';
  document.body.appendChild(d);
  d.addEventListener('click',e=>{const t=e.target.closest('[data-k],[data-x],[data-i]');if(e.target===d||(t&&t.hasAttribute('data-x')))return close();if(!t)return;if(t.dataset.k!==undefined)press(t.dataset.k);else if(t.dataset.i!==undefined){const h=hRead()[+t.dataset.i];if(h){ex=String(h.r);res=h.r;paint()}}});
  d.querySelector('#gcF').onchange=e=>{fr=e.target.value;paint()};d.querySelector('#gcT').onchange=e=>{to=e.target.value;paint()};
  d.querySelector('#gcS').onclick=()=>{const t=fr;fr=to;to=t;d.querySelector('#gcF').value=fr;d.querySelector('#gcT').value=to;paint()};
  d.querySelector('#gcC').onclick=()=>{let v=null;try{v=calc(ex)}catch(e){}if(v===null&&res!==null)v=res;if(v===null)return;try{navigator.clipboard.writeText(String(v).replace('.',','))}catch(e){}const b=d.querySelector('#gcC');b.textContent='Copié ✓';setTimeout(()=>{b.textContent='Copier le résultat'},1200)};
  d.querySelector('#gcH').onclick=()=>{hWrite([]);paint()};
  document.addEventListener('keydown',kd,true);paint()}
 function close(){const o=document.getElementById('gcalcOv');if(o)o.remove();document.removeEventListener('keydown',kd,true)}
 function kd(e){if(!document.getElementById('gcalcOv')||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;if(e.target&&/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName))return;
  if(k==='Escape')return close();let m=null;if(/^[0-9]$/.test(k))m=k;else if(k==='.'||k===',')m='.';else if('+-*/%'.includes(k))m=k;else if(k==='Enter'||k==='=')m='=';else if(k==='Backspace')m='DEL';else if(k==='Delete')m='AC';
  if(m!==null){e.preventDefault();e.stopPropagation();press(m)}}
 window.gCalc={open,close,calc,press:k=>press(k),state:()=>({ex,res,err})};
 /* insertion dans Finance */
 try{if(typeof V==='object'&&typeof V.finance==='function'){const o=V.finance;const f=function(){let h=o.apply(this,arguments);if(typeof h==='string'&&h.indexOf('id=gcalcBar')<0)h='<div class=card id=gcalcBar style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(135deg,rgba(120,40,160,.14),rgba(0,150,160,.14))"><b style="font-size:16px">🧮 Gegiss Calc</b><span class=mut style="flex:1;min-width:150px">Calculatrice de la trésorerie : pourcentages, historique et conversion USD / CDF / EUR.</span><button class=pri type=button onclick="gCalc.open()">Ouvrir</button></div>'+h;return h};f.__gc=1;V.finance=f}}catch(e){}
})();
/* ===== V1.105 · Tableau de bord en direct (admin / super administrateur), « connecté en tant que », consultation d'église, activer/désactiver ===== */
(function(){try{
const SV=()=>window.__srv,srvOn=()=>{try{return typeof window.__srvMode==='function'&&window.__srvMode()&&SV()&&SV().req&&!!SV().utok&&!!SV().utok()}catch(e){return false}};
const x=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isSup=()=>{try{return !!((me&&me.sup)||(SV()&&SV().user&&SV().user.super))}catch(e){return false}},isAdm=()=>{try{return !!(me&&(me.role==='admin'||me.sup))}catch(e){return false}};
const RL={admin:'Administrateur',pasteur:'Pasteur',secretaire:'Secrétaire',tresorier:'Trésorier',departement:'Responsable de département'};
const roleN=k=>{try{if(typeof roleLabel==='function'){const r=roleLabel(k);if(r)return r}}catch(e){}return RL[k]||(k?k.charAt(0).toUpperCase()+k.slice(1):'—')};
const viewN=v=>{if(!v)return '—';try{return lab(v)}catch(e){return v}};
const ago=t=>{if(!t)return '—';const d=new Date(String(t).replace(' ','T')+'Z'),s=Math.max(0,(Date.now()-d.getTime())/1000);if(isNaN(s))return '—';if(s<60)return 'à l’instant';if(s<3600)return 'il y a '+Math.floor(s/60)+' min';if(s<86400)return 'il y a '+Math.floor(s/3600)+' h';return 'le '+d.toLocaleDateString('fr-FR')};
const heure=t=>{try{return new Date(String(t).replace(' ','T')+'Z').toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
const VERBE={ajout:'a ajouté',modification:'a modifié',suppression:'a supprimé',consultation:'a consulté',securite:'sécurité'},ICO={ajout:'➕',modification:'✏️',suppression:'🗑️',consultation:'👁️',securite:'🛡️'};
const COL={ajout:'#34d399',modification:'#fbbf24',suppression:'#f87171',consultation:'#60a5fa'};
/* style */
if(!document.getElementById('v105css')){const st=document.createElement('style');st.id='v105css';st.textContent=`
#v105{--b0:#0b2a2f;--b1:#103a41;--b2:#16505a;--t:#e6f6f4;--m:#8fb9b6;--a:#2dd4bf;background:var(--b0);color:var(--t);border-radius:14px;padding:14px;margin:0 0 14px;font-size:14px}
#v105 *{box-sizing:border-box}#v105 h3{margin:0;font:600 17px system-ui,sans-serif;color:var(--t)}#v105 small,#v105 .m{color:var(--m)}
#v105 .hd{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between;margin-bottom:10px}
#v105 .tabs{display:flex;gap:6px;flex-wrap:wrap}#v105 .tabs button{background:var(--b1);color:var(--m);border:1px solid var(--b2);border-radius:99px;padding:5px 12px;font-size:13px}#v105 .tabs button.on{background:var(--a);color:#06312c;border-color:var(--a);font-weight:600}
#v105 .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:10px}
#v105 .c{background:var(--b1);border:1px solid var(--b2);border-radius:12px;padding:12px;min-width:0}#v105 .c h4{margin:0 0 8px;font:600 13px system-ui,sans-serif;color:var(--m);text-transform:uppercase;letter-spacing:.04em}
#v105 .kv{font:700 28px system-ui,sans-serif;color:var(--t);line-height:1.1}#v105 .ks{font-size:12px;color:var(--m);margin-top:4px}
#v105 .g2{display:grid;grid-template-columns:2fr 1fr;gap:10px;margin-bottom:10px}#v105 .g3{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:10px}
@media(max-width:760px){#v105 .g2{grid-template-columns:1fr}}
#v105 .bar{height:8px;border-radius:6px;background:var(--b2);overflow:hidden;margin:3px 0 9px}#v105 .bar i{display:block;height:100%}
#v105 table{width:100%;border-collapse:collapse;font-size:13px}#v105 th{text-align:left;color:var(--m);font-weight:500;padding:4px 6px}#v105 td{padding:7px 6px;border-top:1px solid var(--b2);vertical-align:top}
#v105 .av{width:30px;height:30px;border-radius:50%;background:var(--a);color:#06312c;display:inline-grid;place-items:center;font-weight:700;flex:none}
#v105 table,#v105 tr,#v105 th,#v105 td{background:transparent!important;color:var(--t)}#v105 th{color:var(--m)!important}#v105 .chip{color:var(--t)}#v105 .c h4,#v105 h3{background:none}#v105 .on{color:#34d399}#v105 .off{color:#f87171}#v105 .chip{display:inline-block;background:var(--b2);border-radius:99px;padding:3px 10px;margin:2px 4px 2px 0;font-size:12px}
#v105 button.sm{background:var(--b2);color:var(--t);border:1px solid #2a6a73;border-radius:8px;padding:4px 9px;font-size:12px;cursor:pointer}#v105 button.sm:hover{background:#1c6470}#v105 button.dg{border-color:#b45309;color:#fcd34d}
#v105 input{background:var(--b0);color:var(--t);border:1px solid var(--b2);border-radius:8px;padding:7px 10px;width:100%;max-width:340px}
#v105 .fd{max-height:340px;overflow:auto}#v105 .fd div{padding:6px 0;border-top:1px solid var(--b2)}
#v105x{position:fixed;inset:0;background:#000b;z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto}#v105x .bx{background:#0b2a2f;color:#e6f6f4;border:1px solid #16505a;border-radius:14px;padding:16px;width:min(640px,100%);max-height:94vh;overflow:auto}
#v105x input,#v105x textarea{width:100%;background:#103a41;color:#e6f6f4;border:1px solid #16505a;border-radius:8px;padding:8px}#v105x button{border-radius:8px}
#v105x table,#v105x tr,#v105x th,#v105x td{background:transparent!important;color:#e6f6f4!important}#v105x th{color:#8fb9b6!important}#v105x code{color:#9fe}
#v105imp{position:fixed;top:0;left:0;right:0;z-index:2147483001;background:#b45309;color:#fff;padding:7px 12px;font:600 13px system-ui,sans-serif;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;box-shadow:0 2px 8px #0006}#v105imp button{background:#fff;color:#7c2d12;border:0;border-radius:99px;padding:4px 12px;font-weight:700;cursor:pointer}
`;document.head.appendChild(st)}
const G=window.__v105=window.__v105||{tab:'live',data:null,q:'',res:null,timer:null,busy:false};
const q=(f,qs,b)=>SV().req(f,qs,b);
/* ---------- graphiques (SVG) ---------- */
function areaSvg(ser){const W=520,H=150,P=24,n=ser.length,tot=ser.map(d=>d.ajout+d.modification+d.suppression),cs=ser.map(d=>d.consultation),mx=Math.max(1,...tot,...cs),sx=i=>P+i*(W-2*P)/Math.max(1,n-1),sy=v=>H-P-(v*(H-2*P)/mx);
 const line=a=>a.map((v,i)=>(i?'L':'M')+sx(i).toFixed(1)+' '+sy(v).toFixed(1)).join(' ');
 return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Opérations des 7 derniers jours"><path d="${line(tot)} L${sx(n-1)} ${H-P} L${sx(0)} ${H-P}Z" fill="#2dd4bf" opacity=".22"/><path d="${line(tot)}" fill="none" stroke="#2dd4bf" stroke-width="2.5"/><path d="${line(cs)}" fill="none" stroke="#60a5fa" stroke-width="1.6" stroke-dasharray="4 3"/>`+
 ser.map((d,i)=>`<circle cx="${sx(i)}" cy="${sy(tot[i])}" r="3" fill="#2dd4bf"><title>${x(d.jour)} : ${tot[i]} opération(s), ${d.consultation} consultation(s)</title></circle><text x="${sx(i)}" y="${H-6}" font-size="10" fill="#8fb9b6" text-anchor="middle">${x(d.jour.slice(8,10)+'/'+d.jour.slice(5,7))}</text>`).join('')+`</svg><small><span style="color:#2dd4bf">━</span> ajouts + modifications + suppressions &nbsp; <span style="color:#60a5fa">┅</span> consultations</small>`}
function donutSvg(items){const tot=items.reduce((a,b)=>a+b.n,0);if(!tot)return '<p class=m>Aucune opération sur 7 jours.</p>';const pal=['#2dd4bf','#60a5fa','#fbbf24','#f472b6','#a78bfa','#34d399','#fb923c','#94a3b8'];let a=-Math.PI/2,s='';const R=52,r=32;
 items.forEach((it,i)=>{const f=it.n/tot,b=a+f*2*Math.PI,l=f>.5?1:0,p=(rr,t)=>[(70+rr*Math.cos(t)).toFixed(1),(70+rr*Math.sin(t)).toFixed(1)];const A=p(R,a),B=p(R,b-.0001),C=p(r,b-.0001),D=p(r,a);
  s+=f>=.9999?`<circle cx=70 cy=70 r=${(R+r)/2} fill=none stroke="${pal[i%8]}" stroke-width=${R-r}></circle>`:`<path d="M${A} A${R} ${R} 0 ${l} 1 ${B} L${C} A${r} ${r} 0 ${l} 0 ${D}Z" fill="${pal[i%8]}"><title>${x(it.nom)} : ${it.n}</title></path>`;a=b});
 return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 140 140" width="130" height="130" role="img" aria-label="Répartition des opérations par module">${s}<text x=70 y=75 text-anchor=middle font-size=18 font-weight=700 fill="#e6f6f4">${tot}</text></svg><div style="font-size:12px">`+items.map((it,i)=>`<div><span style="color:${pal[i%8]}">●</span> ${x(it.nom)} <b>${it.n}</b></div>`).join('')+`</div></div>`}
/* ---------- rendu ---------- */
function liveHtml(d){const k=d.kpi,sup=isSup(),opsJ=k.ajouts+k.modifications+k.suppressions,mxK=Math.max(1,k.ajouts,k.modifications,k.suppressions,k.consultations);
 const kp=`<div class=kp><div class=c><h4>Connectés</h4><div class=kv>${k.connectes}</div><div class=ks>actifs ces 5 dernières minutes</div></div>
 <div class=c><h4>Églises en ligne</h4><div class=kv>${k.eglises_en_ligne}<small> / ${k.eglises_total}</small></div><div class=ks>${k.eglises_actives} église(s) active(s)</div></div>
 <div class=c><h4>Opérations aujourd’hui</h4><div class=kv>${opsJ}</div><div class=ks>${k.ajouts} ajout(s) · ${k.modifications} modif. · ${k.suppressions} suppr.</div></div>
 <div class=c><h4>Comptes actifs</h4><div class=kv>${k.utilisateurs_actifs}<small> / ${k.utilisateurs}</small></div><div class=ks>${k.membres} membre(s)${k.membres_inactifs?' · '+k.membres_inactifs+' espace(s) désactivé(s)':''}</div></div></div>`;
 const bars=['ajout','modification','suppression','consultation'].map(g=>{const v=d.kpi[g==='ajout'?'ajouts':g==='modification'?'modifications':g==='suppression'?'suppressions':'consultations'];return `<div style="display:flex;justify-content:space-between"><span>${ICO[g]} ${g==='ajout'?'Ajouts':g==='modification'?'Modifications':g==='suppression'?'Suppressions':'Consultations'}</span><b>${v}</b></div><div class=bar><i style="width:${Math.round(v*100/mxK)}%;background:${COL[g]}"></i></div>`}).join('');
 const rows=d.en_ligne.map(u=>{const o=u.derniere_operation;const op=o?`${VERBE[o.genre]||'a agi sur'} · ${x(o.quoi)} <small>(${ago(o.quand)})</small>`:'<small>aucune opération</small>';
  return `<tr><td><span class=av>${x((u.nom||u.login||'?').charAt(0).toUpperCase())}</span></td><td><b>${x(roleN(u.role))} ${x(u.nom)}</b>${u.sous_identite?' <span class=chip style="background:#b45309">supervision</span>':''}<br><small>${u.eglise_id?'église de '+x(String(u.eglise).replace(/^(É|E)glise\s+/i,'')):x(u.eglise)} · ${x(u.login)}</small></td>
  <td>${x(viewN(u.ecran))}<br><small>${op}</small></td><td>${x(u.appareil)}<br><small>${x(u.ip||'')}</small></td><td><span class=on>● en ligne</span><br><small>${ago(u.vu)} · ${u.operations_aujourdhui} op.</small></td>${sup?`<td><button class=sm data-imp="${u.id}" data-nom="${x(u.nom)}">🔑 Se connecter</button></td>`:''}</tr>`}).join('');
 const live=`<div class=c style="margin-bottom:10px"><h4>Utilisateurs connectés en ce moment</h4>${d.en_ligne.length?`<div style="overflow:auto"><table><tr><th></th><th>Qui</th><th>Écran · dernière opération</th><th>Appareil</th><th>État</th>${sup?'<th></th>':''}</tr>${rows}</table></div>`:'<p class=m>Personne n’est connecté.</p>'}</div>`;
 const eg=`<div class=c><h4>Églises en ligne (${k.eglises_en_ligne})</h4>${d.eglises_en_ligne.length?d.eglises_en_ligne.map(e=>`<span class=chip>⛪ ${x(e.nom)} · ${e.connectes}</span>`).join(''):'<p class=m>Aucune église en ligne.</p>'}</div>`;
 const lead=`<div class=c><h4>Classement des utilisateurs (7 j)</h4>${d.top_acteurs.length?d.top_acteurs.map((a,i)=>`<div style="display:flex;justify-content:space-between;gap:8px"><span>${i+1}. ${x(roleN(a.role))} ${x(a.nom)} <small>· ${x(a.eglise)}</small></span><b>${a.n}</b></div>`).join(''):'<p class=m>Aucune opération.</p>'}</div>`;
 const feed=`<div class=c><h4>Journal des opérations</h4><div class=fd>${d.activite.length?d.activite.map(a=>`<div>${ICO[a.genre]||'•'} <b>${x(roleN(a.role))} ${x(a.qui)}</b> ${VERBE[a.genre]||''} — ${x(a.quoi)}<br><small>${x(a.eglise)} · ${x(a.appareil)} · ${heure(a.quand)}</small></div>`).join(''):'<p class=m>Aucune opération récente.</p>'}</div></div>`;
 return kp+`<div class=g2><div class=c><h4>Activité sur 7 jours</h4>${areaSvg(d.series)}</div><div class=c><h4>Aujourd’hui</h4>${bars}</div></div>`+live+`<div class=g3>${eg}<div class=c><h4>Modules les plus actifs (7 j)</h4>${donutSvg(d.top_modules)}</div>${lead}</div>`+feed}
function eglHtml(d){return `<div class=c><h4>Églises (${d.eglises.length})</h4><div style="overflow:auto"><table><tr><th>Église</th><th>État</th><th>Connectés</th><th></th></tr>`+d.eglises.map(e=>`<tr><td><b>${x(e.nom)}</b></td><td>${e.actif?'<span class=on>● active</span>':'<span class=off>● désactivée</span>'}</td><td>${e.connectes}${e.en_ligne?' <span class=on>en ligne</span>':''}</td><td><button class=sm data-cons="${e.id}">👁️ Consulter</button> <button class="sm dg" data-act="${e.id}" data-on="${e.actif?0:1}" data-nom="${x(e.nom)}">${e.actif?'⏸ Désactiver':'▶ Activer'}</button></td></tr>`).join('')+`</table></div><p class=m><small>« Consulter » ouvre une fiche en lecture seule, sans entrer dans l’église. Une église désactivée n’est plus accessible à ses utilisateurs (leurs sessions sont fermées) ; ses données sont conservées.</small></p></div>`}
function cptHtml(){const r=G.res;return `<div class=c><h4>Comptes et membres</h4><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><input id=v105q placeholder="Rechercher un nom ou un identifiant…" value="${x(G.q)}"><button class=sm id=v105s>Rechercher</button></div>`+(!r?'<p class=m>Saisissez au moins 2 lettres.</p>':
 `<h4>Utilisateurs (${r.utilisateurs.length})</h4>`+(r.utilisateurs.length?'<table>'+r.utilisateurs.map(u=>`<tr><td><b>${x(u.nom)}</b><br><small>${x(roleN(u.role))} · ${x(u.eglise)} · ${x(u.login)}</small></td><td>${u.actif?'<span class=on>● actif</span>':'<span class=off>● inactif</span>'}</td><td><button class="sm dg" data-ua="${u.id}" data-on="${u.actif?0:1}" data-nom="${x(u.nom)}">${u.actif?'Désactiver':'Activer'}</button> ${isSup()&&u.actif?`<button class=sm data-imp="${u.id}" data-nom="${x(u.nom)}">🔑 Se connecter</button>`:''}</td></tr>`).join('')+'</table>':'<p class=m>Aucun.</p>')+
 `<h4 style="margin-top:12px">Membres — accès Espace membre (${r.membres.length})</h4>`+(r.membres.length?'<table>'+r.membres.map(m=>`<tr><td><b>${x(m.nom)}</b><br><small>${x(m.eglise)}</small></td><td>${m.actif?'<span class=on>● actif</span>':'<span class=off>● inactif</span>'}</td><td><button class="sm dg" data-ma="${m.id}" data-on="${m.actif?0:1}" data-nom="${x(m.nom)}">${m.actif?'Désactiver':'Activer'}</button></td></tr>`).join('')+'</table>':'<p class=m>Aucun.</p>'))+'</div>'}
function paint(){const el=document.getElementById('v105');if(!el)return;const d=G.data,sup=isSup();
 const tabs=`<div class=tabs><button data-tab=live class="${G.tab==='live'?'on':''}">En direct</button>${sup?`<button data-tab=egl class="${G.tab==='egl'?'on':''}">Églises</button>`:''}<button data-tab=cpt class="${G.tab==='cpt'?'on':''}">Comptes & membres</button></div>`;
 let body;if(G.err)body=`<div class=c><p style="color:#fca5a5">⚠ ${x(G.err)}</p><small>Si le message parle d’une colonne ou d’une table absente, appliquez la migration 27 (voir LISEZ-MOI).</small></div>`;else if(!d)body='<div class=c><p class=m>Chargement…</p></div>';else body=G.tab==='egl'&&sup?eglHtml(d):G.tab==='cpt'?cptHtml():liveHtml(d);
 const keep=document.getElementById('v105q'),foc=keep&&document.activeElement===keep;const sc=window.scrollY;
 el.innerHTML=`<div class=hd><div><h3>📡 Tableau de bord en direct</h3><small>${sup?'Toutes les églises':'Votre église'} · ${d?'mis à jour à '+heure(d.maintenant):''}</small></div>${tabs}<button class=sm data-data=1>📤 Données</button>${sup&&d?`<button class=sm data-lock="${d.bloquee?0:1}">${d.bloquee?'🔓 Débloquer l’application':'🔒 Bloquer l’application'}</button>`:''}</div>`+body;
 if(foc){const n=document.getElementById('v105q');n.focus();n.setSelectionRange(n.value.length,n.value.length)}
 el.querySelectorAll('[data-data]').forEach(b=>b.onclick=dataPanel);
 el.querySelectorAll('[data-lock]').forEach(b=>b.onclick=()=>{const on=b.dataset.lock==='1';yesno((on?'Bloquer':'Débloquer')+' toute l’application ?',on?'Seul le super administrateur pourra encore l’utiliser. Aucune donnée n’est supprimée.':'Tous les comptes actifs pourront de nouveau se connecter.',async()=>{try{const r=await q('tableau.php','a=app_lock',{locked:on});if(r.s!==200)alert((r.j&&r.j.error)||'Refusé')}catch(e){alert('Serveur injoignable.')}refresh()})});
 el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{G.tab=b.dataset.tab;paint()});
 el.querySelectorAll('[data-imp]').forEach(b=>b.onclick=()=>impAsk(+b.dataset.imp,b.dataset.nom));
 el.querySelectorAll('[data-cons]').forEach(b=>b.onclick=()=>consult(+b.dataset.cons));
 el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>setChurch(+b.dataset.act,b.dataset.on==='1',b.dataset.nom));
 el.querySelectorAll('[data-ua]').forEach(b=>b.onclick=()=>setUser(+b.dataset.ua,b.dataset.on==='1',b.dataset.nom));
 el.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>setMember(+b.dataset.ma,b.dataset.on==='1',b.dataset.nom));
 const s=document.getElementById('v105s');if(s){s.onclick=search;document.getElementById('v105q').onkeydown=e=>{if(e.key==='Enter')search()}}}
async function refresh(){if(G.busy||!document.getElementById('v105'))return;G.busy=true;try{const r=await q('tableau.php','a=overview');if(r.s===200&&r.j.ok){G.data=r.j;G.err=null}else G.err=(r.j&&r.j.error)||('Erreur '+r.s)}catch(e){G.err=e&&e.message||'Serveur injoignable'}G.busy=false;paint()}
async function search(){const v=(document.getElementById('v105q')||{}).value||'';G.q=v.trim();if(G.q.length<2){G.res=null;return paint()}try{const r=await q('tableau.php','a=comptes&q='+encodeURIComponent(G.q));if(r.s===200)G.res=r.j;else alert((r.j&&r.j.error)||'Recherche refusée.')}catch(e){alert('Serveur injoignable.')}paint()}
function start(){clearInterval(G.timer);const el0=document.getElementById('v105');if(!el0)return;try{const front=()=>{const e=document.getElementById('v105');if(!e)return;const m=e.parentNode;if(m&&m.firstElementChild!==e)m.insertBefore(e,m.firstChild)};front();let nfix=0;const mo=new MutationObserver(()=>{try{const e=document.getElementById('v105');if(!e){mo.disconnect();return}if(e.parentNode.firstElementChild!==e&&nfix++<20)e.parentNode.insertBefore(e,e.parentNode.firstChild)}catch(x){}});mo.observe(el0.parentNode,{childList:true});setTimeout(()=>mo.disconnect(),20000)}catch(e){}paint();refresh();G.timer=setInterval(()=>{if(!document.getElementById('v105')){clearInterval(G.timer);return}if(!document.hidden&&G.tab==='live')refresh()},15000)}
/* ---------- fenêtres ---------- */
function box(h){document.getElementById('v105x')?.remove();const o=document.createElement('div');o.id='v105x';o.innerHTML='<div class=bx>'+h+'</div>';o.addEventListener('click',e=>{if(e.target===o)o.remove()});document.body.appendChild(o);return o}
async function consult(id){const o=box('<p>Chargement…</p>');try{const r=await q('eglises.php','a=consult&id='+id);if(r.s!==200){o.firstChild.innerHTML='<p>⚠ '+x((r.j&&r.j.error)||'Refusé')+'</p><button class=sm onclick="this.closest(\'#v105x\').remove()">Fermer</button>';return}const j=r.j,e=j.eglise||{};
 o.firstChild.innerHTML=`<h3 style="margin:0 0 4px">⛪ ${x(e.nom||'Église')}</h3><p class=m style="color:#8fb9b6;margin:0 0 10px"><small>👁️ Consultation en lecture seule — vous n’êtes pas entré dans cette église.</small></p>
 <div class=kp style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:10px">${[['Membres',j.membres],['Visiteurs',j.visiteurs],['Baptêmes',j.baptemes],['Sauvegardes',j.sauvegardes]].map(a=>`<div style="background:#103a41;border-radius:10px;padding:8px"><div style="font:700 22px system-ui">${a[1]}</div><small>${a[0]}</small></div>`).join('')}</div>
 ${(j.membres_par_statut||[]).length?'<p><b>Membres par statut :</b> '+j.membres_par_statut.map(s=>x(s.s)+' '+s.n).join(' · ')+'</p>':''}
 ${(j.finance||[]).length?'<p><b>Finance :</b> '+j.finance.map(f=>x(f.t)+' '+x(f.d)+' : '+f.n+' écriture(s), total '+Number(f.total).toLocaleString('fr-FR')).join(' · ')+'</p>':''}
 <p><b>Utilisateurs (${(j.utilisateurs||[]).length})</b></p><div style="max-height:180px;overflow:auto">${(j.utilisateurs||[]).map(u=>`<div style="padding:3px 0;border-top:1px solid #16505a">${x(roleN(u.role))} <b>${x(u.nom)}</b> <small>· ${x(u.login)} · ${u.actif?'actif':'inactif'}${u.derniere_connexion?' · dernière connexion '+ago(u.derniere_connexion):''}</small></div>`).join('')}</div>
 <p><b>Dernières opérations</b></p><div style="max-height:150px;overflow:auto">${(j.activite||[]).map(a=>`<div style="padding:3px 0;border-top:1px solid #16505a"><small>${ago(a.created_at)} · ${x(a.actor||'')} · ${x(a.action)} · ${x(a.entity||'')}</small></div>`).join('')||'<small>Aucune.</small>'}</div>
 <div style="text-align:right;margin-top:10px"><button class=sm style="background:#16505a;color:#fff;padding:7px 14px" onclick="this.closest('#v105x').remove()">Fermer</button></div>`}catch(e){o.firstChild.innerHTML='<p>⚠ Serveur injoignable.</p>'}}
function yesno(t,sub,cb,okl){const o=box(`<h3 style="margin:0 0 8px">${t}</h3><p>${sub}</p><div style="text-align:right;margin-top:12px;display:flex;gap:8px;justify-content:flex-end"><button class=sm id=v105n style="padding:7px 14px">Annuler</button><button class=sm id=v105y style="background:#2dd4bf;color:#06312c;padding:7px 14px;font-weight:700">${okl||'Confirmer'}</button></div>`);o.querySelector('#v105n').onclick=()=>o.remove();o.querySelector('#v105y').onclick=()=>{o.remove();cb()}}
function setChurch(id,on,nom){yesno((on?'Activer':'Désactiver')+' l’église « '+x(nom)+' » ?',on?'Ses utilisateurs pourront de nouveau se connecter.':'<b>Tous ses utilisateurs seront déconnectés</b> et ne pourront plus se connecter tant que l’église est désactivée. Aucune donnée n’est supprimée. Action journalisée.',async()=>{try{const r=await q('eglises.php','a=set_active',{id,active:on});if(r.s!==200)alert((r.j&&r.j.error)||'Refusé');}catch(e){alert('Serveur injoignable.')}refresh()},on?'Activer':'Désactiver')}
function setUser(id,on,nom){yesno((on?'Activer':'Désactiver')+' le compte de « '+x(nom)+' » ?',on?'Cet utilisateur pourra se reconnecter.':'Ses sessions seront fermées et il ne pourra plus se connecter. Aucune donnée n’est supprimée.',async()=>{try{const r=await q('users.php','a=update',{id,is_active:on});if(r.s!==200)alert((r.j&&r.j.error)||'Refusé')}catch(e){alert('Serveur injoignable.')}search();refresh()},on?'Activer':'Désactiver')}
function setMember(id,on,nom){yesno((on?'Activer':'Désactiver')+' l’espace membre de « '+x(nom)+' » ?',on?'Le membre pourra de nouveau se connecter à son espace.':'Le membre ne pourra plus se connecter à son Espace membre. Sa fiche est conservée.',async()=>{try{const r=await q('tableau.php','a=member_active',{member_id:id,active:on});if(r.s!==200)alert((r.j&&r.j.error)||'Refusé')}catch(e){alert('Serveur injoignable.')}search()},on?'Activer':'Désactiver')}
/* ---------- V1.105 · Données : cet appareil ↔ serveur (comptage par module + envoi forcé) ---------- */
const NAMES={};
async function dataRows(){const S=SV(),st=(S.stores||[]).filter(s=>s.c&&s.c.coll&&s.c.file==='donnees');let X={plain:true};try{X=await S.chCtx()}catch(e){}
 let cnt=null,err=null;try{const q2=(X&&X.def)?'&church_id='+X.def:'';const r=await S.req('donnees.php','a=count'+q2);if(r.s===200&&r.j&&r.j.count)cnt=r.j.count;else err=(r.j&&r.j.error)||('code '+r.s)}catch(e){err=e&&e.message||'Serveur injoignable'}
 const rows=st.map(s=>{let list=[];try{list=(s.c.list()||[]).filter(v=>v&&v.id!=null)}catch(e){}let pend=0;let gated=false;try{gated=!!(s.c.gate&&!s.c.gate())}catch(e){}if(!gated)list.forEach(v=>{try{const o=s.c.out(v);if(o&&s.snap.get(o.id)!==JSON.stringify(o))pend++}catch(e){}});
  return {nom:s.c.nom,coll:s.c.coll,loc:list.length,srv:cnt?(cnt[s.c.coll]!=null?cnt[s.c.coll]:'—'):'?',pend,err:s.err&&s.err.m||(gated?'non activé : ce module n’est envoyé que lorsque vous l’activez dans ses réglages':'')}}).filter(r=>r.loc>0||r.pend>0||(typeof r.srv==='number'&&r.srv>0)||r.err);
 if(S.dnErr){try{const t0=await S.req('donnees.php','a=list_all'+((X&&X.def)?'&church_id='+X.def:''));if(t0.s===200&&t0.j&&t0.j.ok){S.dnErr=null}}catch(e){}}
 rows.sort((a,b)=>(b.pend-a.pend)||((b.err?1:0)-(a.err?1:0))||a.nom.localeCompare(b.nom));
 return {rows,cnt,err,X,ready:!!(S.dnWait&&!S.dnWait()),dnErr:S.dnErr}}
async function dataPanel(){const o=box('<p>Analyse…</p>');const d=await dataRows();const S=SV();
 const noCh=d.X&&!d.X.plain&&!d.X.def;
 const tot=d.rows.reduce((a,r)=>a+r.pend,0);
 o.firstChild.innerHTML=`<h3 style="margin:0 0 6px">📤 Données : cet appareil ↔ serveur</h3><p style="margin:0 0 8px;color:#8fb9b6"><small>Pour chaque module : fiches présentes sur cet appareil, fiches déjà sur le serveur (église courante), fiches en attente d’envoi. Rien n’est supprimé ni modifié ici.</small></p>
 ${d.dnErr?`<p style="color:#fca5a5">⚠ Lecture du serveur impossible : code ${x(d.dnErr.s)} ${x(d.dnErr.m)}. Tant que ce message est là, rien ne part. Cliquez « Vérifier la base » ci-dessous.</p>`:''}
 ${d.err?`<p style="color:#fca5a5">⚠ Comptage serveur impossible : ${x(d.err)}</p>`:''}
 ${noCh?`<p style="color:#fcd34d">Compte global : choisissez l’église qui reçoit les fiches. <button class=sm id=v105ch>Choisir l’église…</button></p>`:''}
 <div style="overflow:auto;max-height:56vh"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="text-align:left;color:#8fb9b6"><th>Module</th><th>Appareil</th><th>Serveur</th><th>En attente</th></tr>`+
 (d.rows.length?d.rows.map(r=>`<tr style="border-top:1px solid #16505a"><td>${x(r.nom)}${r.err?`<br><small style="color:#fca5a5">${x(r.err)}</small>`:''}</td><td>${r.loc}</td><td>${r.srv}</td><td>${r.pend?'<b style="color:#fbbf24">'+r.pend+'</b>':'0'}</td></tr>`).join(''):'<tr><td colspan=4 style="padding:8px;color:#8fb9b6">Aucune donnée de ces modules sur cet appareil.</td></tr>')+`</table></div>
 <p id=v105dm style="margin:8px 0;min-height:20px">${tot?`<b style="color:#fbbf24">${tot} fiche(s) en attente d’envoi.</b>`:'✅ Rien en attente : tout ce qui est sur cet appareil est déjà sur le serveur.'}</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class=sm id=v105chk style="padding:7px 12px">🔍 Vérifier la base</button><button class=sm id=v105send style="background:#2dd4bf;color:#06312c;padding:7px 14px;font-weight:700">📤 Tout envoyer maintenant</button><button class=sm id=v105cl style="padding:7px 12px">Fermer</button></div>`;
 o.querySelector('#v105cl').onclick=()=>o.remove();
 const c=o.querySelector('#v105ch');if(c)c.onclick=async()=>{try{await d.X.askChurch()}catch(e){}dataPanel()};
 o.querySelector('#v105chk').onclick=async()=>{const m=o.querySelector('#v105dm');m.textContent='Vérification…';try{const r=await S.req('health.php','schema=1');if(r.s!==200)m.innerHTML='Contrôle impossible (code '+r.s+') : copiez la dernière version du dossier api/.';else{let t=r.j.complet?'✅ Base complète : toutes les migrations requises sont présentes.':'<b style="color:#fca5a5">Migrations manquantes :</b> '+r.j.manquant.map(a=>'n°'+a.migration+' ('+x(a.table)+')').join(', ');
   let ap='';try{const c2=(S.chCtx?await S.chCtx():{});const t2=await S.req('donnees.php','a=list_all'+((c2&&c2.def)?'&church_id='+c2.def:''));ap='<br>Test « donnees.php?a=list_all » : code <b>'+t2.s+'</b>'+(t2.j&&t2.j.error?' — '+x(t2.j.error):'')}catch(e){ap='<br>Test list_all : serveur injoignable'}
   if(r.j.absents&&r.j.absents.length)ap+='<br><b style="color:#fca5a5">Fichiers API ABSENTS sur ce serveur : '+r.j.absents.map(x).join(', ')+'</b> → recopiez le dossier public_html\\api du zip.';
   if(r.j.api)ap+='<br>Fichiers API servis (empreinte · date) : '+Object.keys(r.j.api).map(k=>'<code>'+x(k)+'</code> '+x(r.j.api[k])).join(' ; ');
   m.innerHTML=t+'<br>Version du serveur : '+x(r.j.build||'ancienne (health.php non mis à jour)')+' · dossier : <code>'+x(r.j.dossier_api||'?')+'</code>'+ap}}catch(e){m.textContent='Serveur injoignable.'}};
 o.querySelector('#v105send').onclick=async()=>{const m=o.querySelector('#v105dm'),b=o.querySelector('#v105send');b.disabled=true;m.textContent='Envoi en cours…';
  try{(S.stores||[]).forEach(s=>{try{s.refus&&s.refus.clear();s.hold&&s.hold.clear();s.err=null}catch(e){}});S.dnErr=null}catch(e){}
  try{if(S.dnPull)await S.dnPull()}catch(e){}
  for(let i=0;i<3;i++){for(const s of (S.stores||[])){try{if(s.tick)await s.tick()}catch(e){}}await new Promise(r=>setTimeout(r,1500))}
  dataPanel()}}
window.__v105Data=dataPanel;
/* ---------- « connecté en tant que » (super administrateur) ---------- */
function impAsk(id,nom){const o=box(`<h3 style="margin:0 0 8px">🔑 Se connecter en tant que « ${x(nom)} »</h3><p>Vous ouvrez une <b>session de supervision de 60 minutes</b> sous ce compte, sans son mot de passe. Chaque action est journalisée à votre nom. Dans ce mode : changement de mot de passe, gestion des comptes, des églises et des sauvegardes sont interdits.</p><label><small>Motif (facultatif, conservé dans le journal)</small></label><input id=v105m maxlength=200 placeholder="Ex. : assistance à la secrétaire de Lemba"><div style="text-align:right;margin-top:12px;display:flex;gap:8px;justify-content:flex-end"><button class=sm id=v105n style="padding:7px 14px">Annuler</button><button class=sm id=v105y style="background:#2dd4bf;color:#06312c;padding:7px 14px;font-weight:700">Ouvrir la session</button></div>`);
 o.querySelector('#v105n').onclick=()=>o.remove();o.querySelector('#v105y').onclick=async()=>{const motif=o.querySelector('#v105m').value;const b=o.querySelector('#v105y');b.disabled=true;
  try{const raw=sessionStorage.getItem('egl_utok');const r=await q('auth.php','a=impersonate',{user_id:id,motif});if(r.s!==200){alert((r.j&&r.j.error)||'Refusé');b.disabled=false;return}
   const S=SV(),prof=r.j.user;let prev;try{prev=(db.users||[]).find(u=>String(u.login||'').toLowerCase()===String(prof.login).toLowerCase());prev=prev&&prev.pw}catch(e){}
   sessionStorage.setItem('egl_imp_back',JSON.stringify({tok:raw,sid:ss('egl_s'),login:me.login,nom:me.nom,cible:prof.nom||prof.login}));
   S.setTok({t:r.j.token,exp:r.j.exp*1000,who:prof.login});S.user=prof;
   const u=S.localUser(prof,'imitation-'+Math.random());if(prev!==undefined)u.pw=prev;try{sessionStorage.removeItem('egl_pwh')}catch(e){}
   sset('egl_s',u.id);try{save()}catch(e){}location.reload()}catch(e){alert('Serveur injoignable.');b.disabled=false}}}
async function impEnd(){let b=null;try{b=JSON.parse(sessionStorage.getItem('egl_imp_back')||'null')}catch(e){}
 try{await q('auth.php','a=impersonate_end',{})}catch(e){}
 try{if(b&&b.tok)sessionStorage.setItem('egl_utok',b.tok);else sessionStorage.removeItem('egl_utok');if(b&&b.sid)sessionStorage.setItem('egl_s',b.sid);else sessionStorage.removeItem('egl_s');sessionStorage.removeItem('egl_imp_back')}catch(e){}location.reload()}
window.__v105End=impEnd;
function banner(){let b=null;try{b=JSON.parse(sessionStorage.getItem('egl_imp_back')||'null')}catch(e){}let el=document.getElementById('v105imp');
 if(!b){if(el)el.remove();return}let u=null;try{u=JSON.parse(sessionStorage.getItem('egl_utok')||'null')}catch(e){}
 if(!u||u.exp<=Date.now()){if(el)el.remove();try{sessionStorage.removeItem('egl_imp_back')}catch(e){}return}
 const m=Math.max(0,Math.floor((u.exp-Date.now())/1000)),t=Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
 if(!el){el=document.createElement('div');el.id='v105imp';document.body.appendChild(el);document.body.style.paddingTop='38px'}
 el.innerHTML='👁️ Session de supervision : vous êtes connecté en tant que <u>'+x(b.cible)+'</u> (compte de '+x(b.nom)+') · expire dans '+t+' <button type=button id=v105back>Revenir à mon compte</button>';el.querySelector('#v105back').onclick=impEnd}
setInterval(()=>{try{banner()}catch(e){}},1000);
/* ---------- présence : l'écran en cours est signalé au serveur (« beat ») ---------- */
let lastBeat=0,lastView='';function beat(v){try{if(!srvOn())return;const n=Date.now();if(v===lastView&&n-lastBeat<30000)return;lastView=v;lastBeat=n;SV().req('auth.php','a=beat',{view:String(v||'').slice(0,60)}).catch(()=>{})}catch(e){}}
const g0=window.go;if(typeof g0==='function'&&!g0.__v105){const W=function(m){const r=g0.apply(this,arguments);try{beat(m)}catch(e){}return r};W.__v105=1;window.go=W;try{go=W}catch(e){}}
setInterval(()=>{try{if(!document.hidden&&typeof cur!=='undefined'&&cur)beat(cur)}catch(e){}},45000);
/* ---------- intégration : carte sur l'accueil (admin / super) ---------- */
const va=V.accueil;if(typeof va==='function'&&!va.__v105){const W=function(){let h=va.apply(this,arguments);try{if(typeof h==='string'&&isSup()&&srvOn()){h='<div id=v105></div>'+h;setTimeout(start,30)}}catch(e){}return h};W.__v105=1;V.accueil=W}
}catch(e){try{console.warn('V1.105',e)}catch(x){}}})();
