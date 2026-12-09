
/* ================= GEGISS · Synchronisation de la messagerie (relais) ================= */
(function(){
/* ---- À RENSEIGNER UNE FOIS AVANT DE DISTRIBUER LE FICHIER (ou à régler dans ⚙️ par l'administrateur) ---- */
const RELAY_URL='';   /* ex. 'https://votre-site.com/relais/relay.php' */
const RELAY_KEY='';   /* clé d’accès : la même que dans relay.php / relay.js */
/* ---------------------------------------------------------------------------------------------------------- */
try{
const LSC='egl_relay',LSCUR='egl_gs_cur',LSTOMB='egl_gs_tomb',STAMP='egl_gs_stamp',INTERVAL=4000;
const nz=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
const L$=id=>document.getElementById(id);
const CWT=['courriers','courrier_historique','courrier_notifications','courrier_instructions','courrier_reponses','courrier_corrections','courrier_transferts','courrier_pieces_jointes','courrier_validations','courrier_envois','courrier_representations','courrier_archives','courrier_circuits','courrier_directions','courrier_directeurs','courrier_secretaires'];
/* Chaque « famille » de données échangées : où la lire, à quelle(s) église(s) elle appartient */
const KINDS=[
 {k:'chat',arr:()=>db.chat||(db.chat=[]),eg:x=>{const e=p=>{try{const t=String(p||'')[0],id=String(p||'').slice(2);if(t==='u'){const u=(window.gDir?gDir():db.users).find(a=>a.id===id);return u?(u.eglise||db.eg.nom):''}if(t==='m'){const m=db.membres.find(a=>a.id===id);return m?(m.egl||db.eg.nom):''}}catch(e){}return''};const r=[e(x.from),e(x.to)].filter(Boolean);return r.length?r:[x.egl]}},
 {k:'fchat',arr:()=>db.fchat||(db.fchat=[]),eg:x=>['fed:'+x.ff,'fed:'+x.tf]},
 {k:'fedresp',arr:()=>db.fedResp||(db.fedResp=[]),eg:x=>['fed:'+x.fed]},
 {k:'fedgroups',arr:()=>db.fedGroups||(db.fedGroups=[]),eg:x=>(x.feds||[]).map(f=>'fed:'+f)},
 {k:'cgroups',arr:()=>db.cgroups||(db.cgroups=[]),eg:x=>[x.egl]},
 {k:'cmsgs',arr:()=>db.cmsgs||(db.cmsgs=[]),eg:x=>[x.egl]},
 {k:'annfed',arr:()=>db.annFed||(db.annFed=[]),eg:x=>['fed:'+x.fed]},
 {k:'fedann',arr:()=>Array.isArray(db.fedAnn)?db.fedAnn:(db.fedAnn=[]),eg:x=>['fed:'+x.fed]},
 {k:'fedgroupmsg',arr:()=>db.fedGroupMsgs||(db.fedGroupMsgs=[]),eg:x=>{const g=(db.fedGroups||[]).find(g=>g.id===x.gid);return g?(g.feds||[]).map(f=>'fed:'+f):['fed:'+x.fed]}},
 {k:'corr',arr:()=>db.corr||(db.corr=[]),eg:x=>[x.de,x.a]},
 {k:'contact',arr:()=>db.contact||(db.contact=[]),eg:x=>[x.egl]},
 {k:'docs',arr:()=>db.docs||(db.docs=[]),ok:x=>!!x.dep,eg:x=>[x.egl]},
 ...CWT.map(t=>({k:'cw:'+t,arr:()=>{db.courrier=db.courrier||{};return Array.isArray(db.courrier[t])?db.courrier[t]:(db.courrier[t]=[])},eg:x=>[x.eglise||x.egl]}))
];
/* V1.93 : messagerie privée universelle (discussions, groupes, messages de groupe) via le relais ; le serveur ne les remet qu'aux participants et à l'administrateur */KINDS.push({k:'pchat',arr:()=>Array.isArray(db.privateChat)?db.privateChat:(db.privateChat=[]),eg:x=>KINDS[0].eg(x)},{k:'pgroups',arr:()=>Array.isArray(db.privateGroups)?db.privateGroups:(db.privateGroups=[]),eg:x=>KINDS[0].eg({from:x.createdBy,to:x.createdBy})},{k:'pgchat',arr:()=>Array.isArray(db.privateGroupChat)?db.privateGroupChat:(db.privateGroupChat=[]),eg:x=>KINDS[0].eg({from:x.from,to:x.from})});
KINDS.push({k:'calls',arr:()=>db.calls||(db.calls=[]),eg:x=>[x.egl]});KINDS.push({k:'presence53',arr:()=>Array.isArray(db.presence53)?db.presence53:(db.presence53=[]),eg:x=>[x.egl]});KINDS.push({k:'plan53',arr:()=>Array.isArray(db.plan53)?db.plan53:(db.plan53=[]),eg:x=>[x.egl]});KINDS.push({k:'besoins',arr:()=>Array.isArray(db.besoins)?db.besoins:(db.besoins=[]),eg:x=>[x.egl]});/* V1.53 */KINDS.push({k:'notif54',arr:()=>Array.isArray(db.notif54)?db.notif54:(db.notif54=[]),eg:x=>[x.egl]});/* V1.54 */KINDS.push({k:'chorPlan54',arr:()=>Array.isArray(db.chorPlan54)?db.chorPlan54:(db.chorPlan54=[]),eg:x=>[x.egl]});/* V1.98 : courrier inter-chorales (invitations, transmissions) entre églises */KINDS.push({k:'chinter',arr:()=>{const c=(db.chorale=db.chorale||{});return Array.isArray(c.inter)?c.inter:(c.inter=[])},eg:x=>[x.fromEgl,x.toEgl]});KINDS.push({k:'chinterRep',arr:()=>{const c=(db.chorale=db.chorale||{});return Array.isArray(c.interRep)?c.interRep:(c.interRep=[])},eg:x=>[x.fromEgl,x.toEgl]});KINDS.push({k:'planMus54',arr:()=>Array.isArray(db.planMus54)?db.planMus54:(db.planMus54=[]),eg:x=>[x.egl]});KINDS.push({k:'muscal',arr:()=>Array.isArray(db.musCal)?db.musCal:(db.musCal=[]),eg:x=>[x.egl,x.t==='cal'&&x.fed?'fed:'+x.fed:'']});/* V1.46 : calendrier & plannings Musique synchronisés */const KMAP=Object.fromEntries(KINDS.map(d=>[d.k,d]));
/* ---- configuration ---- */
/* V1.67 · R1 : en mode serveur, le relais est celui du serveur, authentifié par la session du compte ; la clé partagée n'existe plus. */
const SRVR=()=>{try{return typeof window.__srvMode==='function'&&window.__srvMode()}catch(e){return false}};
function srvRelayUrl(){try{const o=JSON.parse(localStorage.getItem('egl_api')||'{}');let b=String(o.base||(window.GEGISS_CFG||{}).apiBase||'').trim();if(!b&&/^https?:/.test(location.protocol))b=new URL('api/',location.href).href;return b?b.replace(/\/?$/,'/')+'relay.php':''}catch(e){return''}}
function srvHeaders(){const h={};try{const o=JSON.parse(localStorage.getItem('egl_api')||'{}');if(o.token)h['Authorization']='Bearer '+o.token}catch(e){}
 try{const u=JSON.parse(sessionStorage.getItem('egl_utok')||'null');if(u&&u.exp>Date.now()&&u.t)h['X-User-Token']=u.t}catch(e){}
 try{const f=JSON.parse(sessionStorage.getItem(typeof SST==='string'?SST:'egl_fedtok')||'null');if(f&&f.exp>Date.now()&&f.token&&!h['X-User-Token'])h['X-Fed-Token']=f.token}catch(e){}return h}
function cfg(){let o={};try{o=JSON.parse(localStorage.getItem(LSC)||'{}')}catch(e){}if(SRVR())return{url:srvRelayUrl(),key:''};return{url:String(o.url||RELAY_URL||'').trim(),key:String(o.key||RELAY_KEY||'')}}
/* ---- signature légère d'un élément (détecte les modifications sans relire les pièces jointes) ---- */
function sig(v,d){if(v==null)return'';const t=typeof v;if(t==='string')return v.length>120?v.length+':'+v.slice(0,20)+v.slice(-20):v;if(t!=='object')return String(v);if(d>2)return'#';if(Array.isArray(v))return'['+v.length+':'+v.slice(0,40).map(a=>sig(a,d+1)).join(',')+']';return'{'+Object.keys(v).filter(k=>k[0]!=='_'&&k!=='u').sort().map(k=>k+'='+sig(v[k],d+1)).join(';')+'}'}
const FP=new Map(),KNOWN={};let myStamp='';
const tombs=()=>{try{return JSON.parse(localStorage.getItem(LSTOMB)||'{}')}catch(e){return{}}};
const saveTombs=o=>{try{localStorage.setItem(LSTOMB,JSON.stringify(o))}catch(e){}};
function egOf(d,x){try{return d.eg(x).map(nz).filter(Boolean)}catch(e){return[]}}
/* ---- 1. estampille : tout élément nouveau ou modifié reçoit un « u » (date de dernière modification) ---- */
function scan(){const T=tombs();let tch=false,cur='';try{cur=nz(typeof curEgl==='function'?curEgl():'')}catch(e){}
 KINDS.forEach(d=>{let A;try{A=d.arr()}catch(e){return}if(!Array.isArray(A))return;const ids=new Set();
  A.forEach(x=>{if(!x||typeof x!=='object'||!x.id||(d.ok&&!d.ok(x)))return;ids.add(x.id);const key=d.k+'|'+x.id,s=sig(x);
   if(!x.u){x.u=+x.ts||Date.now();FP.set(key,s)}else if(FP.has(key)){if(FP.get(key)!==s){x.u=Math.max(Date.now(),x.u+1);FP.set(key,s)}}else FP.set(key,s);
   const e=egOf(d,x);x._eg=e.length?e:(cur?[cur]:[])});
  const prev=KNOWN[d.k];if(prev){prev.forEach(o=>{if(!ids.has(o.id)){T[d.k+'|'+o.id]={k:d.k,id:o.id,eg:o.eg,u:Date.now()};tch=true}})}
  KNOWN[d.k]=A.filter(x=>x&&x.id&&ids.has(x.id)).map(x=>({id:x.id,eg:x._eg}))});
 if(tch)saveTombs(T)}
/* ---- 2. fusion d'un élément reçu (autre onglet, autre appareil) ---- */
function mono(kind,L,R){let ch=false;
 const mx=f=>{const a=+L[f]||0,b=+R[f]||0;if(a!==b){L[f]=Math.max(a,b);ch=true}};
 if(kind==='chat'||kind==='fchat'){mx('r');mx('d')}
 else if(kind==='corr'){mx('dlv');mx('rd');if((R.st==='Traité'||L.st==='Traité')&&L.st!=='Traité'){L.st='Traité';L.trPar=R.trPar||L.trPar;L.trDate=R.trDate||L.trDate;L.trTs=R.trTs||L.trTs;ch=true}}
 else if(kind==='contact'||kind==='pchat'||kind==='pgchat'){const u=[...new Set([...(L.readBy||[]),...(R.readBy||[])])];if(u.length!==(L.readBy||[]).length){L.readBy=u;ch=true}}
 return ch}
function mergeItem(d,R,su){const A=d.arr(),i=A.findIndex(x=>x&&x.id===R.id),key=d.k+'|'+R.id;
 if(R.__del){if(KNOWN[d.k])KNOWN[d.k]=KNOWN[d.k].filter(o=>o.id!==R.id);if(i>=0){A.splice(i,1);FP.delete(key);return true}return false}
 const T=tombs();if(T[key]&&T[key].u>=(+R.u||0))return false;
 if(i<0){R._su=su;A.push(R);FP.set(key,sig(R));return true}
 const L=A[i];
 if((+R.u||0)>(+L.u||0)){const keep={...L};Object.keys(L).forEach(k=>delete L[k]);Object.assign(L,R);const ch=mono(d.k,L,keep);L._su=su;if(ch)L.u=Math.max(Date.now(),(+R.u||0)+1);FP.set(key,sig(L));return true}
 if((+R.u||0)===(+L.u||0)){if(su>(+L._su||0))L._su=su;return false}
 const ch=mono(d.k,L,R);if(ch){L.u=Math.max(Date.now(),(+L.u||0)+1);FP.set(key,sig(L))}return ch}
/* même appareil, autre onglet : l'autre onglet a enregistré depuis ma dernière sauvegarde */
function mergeStorage(){try{const raw=localStorage.getItem(typeof K==='string'?K:'egl_db');if(!raw)return;const x=JSON.parse(raw);
 KINDS.forEach(d=>{let S;if(d.k.slice(0,3)==='cw:')S=x.courrier&&x.courrier[d.k.slice(3)];else S=x[d.k];if(!Array.isArray(S))return;S.forEach(r=>{if(r&&r.id&&(!d.ok||d.ok(r))){const su=Math.max(+r._su||0,0);mergeItem(d,{...r},su)}})})}catch(e){console.warn('GS fusion onglets',e)}}
/* ---- sauvegarde : appelée par save() ---- */
function beforeSave(){try{if(localStorage.getItem(STAMP)&&localStorage.getItem(STAMP)!==myStamp)mergeStorage()}catch(e){}scan()}
let kt=null;function afterSave(){try{myStamp=Date.now()+'.'+Math.random().toString(36).slice(2,6);localStorage.setItem(STAMP,myStamp)}catch(e){}paintBar();if(cfg().url){clearTimeout(kt);kt=setTimeout(()=>sync(),400)}}
/* ---- 3. échange avec le serveur ---- */
const ST={state:cfg().url?'wait':'off',last:0,err:'',busy:false,pend:0};
function scope(){let out=[];try{if(typeof me!=='undefined'&&!me&&window._fedSession&&window._fedSession.fed){out=['fed:'+window._fedSession.fed]}else if(typeof me!=='undefined'&&me){if(me.role==='admin'){const a=localStorage.getItem('adm_egl');out=(a?[a]:(typeof knownEglises==='function'?knownEglises():[])).concat(['fed:aco','fed:mikin','fed:uco'])}else out=[curEgl()]}
 else if(window._gMember){const m=(db.membres||[]).find(x=>x.id===window._gMember);if(m)out=[m.egl||db.eg.nom]}}catch(e){}return[...new Set(out.map(nz).filter(Boolean))].sort()}
function foreign(eg){try{if(!SRVR()||typeof me==='undefined'||!me||me.sup||window._fedSession)return false;const m=[curEgl(),me.eglise].concat(me.srvEglises||[]).map(nz).filter(Boolean);return !!m.length&&!eg.some(k=>m.includes(k))}catch(e){return false}}
const WHO=()=>{try{return String((typeof me!=='undefined'&&me&&me.id)||(window._fedSession&&window._fedSession.fed)||window._gMember||'-')}catch(e){return'-'}};
function dirty(){const o=[];KINDS.forEach(d=>{let A;try{A=d.arr()}catch(e){return}A.forEach(x=>{if(!x||!x.id||(d.ok&&!d.ok(x)))return;if((+x.u||0)>(+x._su||0)&&(+((x._rejBy||{})[WHO()])||0)<(+x.u||0)){const eg=(x._eg||[]).filter(Boolean);if(!eg.length||foreign(eg))return;o.push({d,x,env:{k:d.k,id:x.id,u:+x.u,a:eg[0],b:eg[1]||'',body:null}})}})});
 const T=tombs();Object.keys(T).forEach(key=>{const t=T[key];if(t.sent&&t.sent>=t.u)return;if(((t.rejBy||{})[WHO()]||0)>=t.u)return;const eg=(t.eg||[]).filter(Boolean);if(!eg.length||foreign(eg))return;o.push({tomb:key,env:{k:t.k,id:t.id,u:t.u,a:eg[0],b:eg[1]||'',del:1}})});return o}
function strip(x){const o={};Object.keys(x).forEach(k=>{if(k[0]!=='_')o[k]=x[k]});return JSON.stringify(o)}
async function post(a,payload){const c=cfg(),ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
 try{const sv=SRVR(),r=await fetch(c.url+(c.url.includes('?')?'&':'?')+'a='+a,{method:'POST',headers:sv?Object.assign({'Content-Type':'application/json'},srvHeaders()):{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(sv?{...payload}:{key:c.key,...payload}),signal:ctl.signal});
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j||!j.ok)throw new Error((j&&j.err)||('HTTP '+r.status));return j}finally{clearTimeout(t)}}
async function sync(){const c=cfg();if(!c.url){ST.state='off';paintBar();return}
 /* V1.83 : en mode serveur, pas de session = pas d'appel au relais (évitait un 401 « relay_no_session » toutes les 2 à 6 s avant la connexion) */
 if(SRVR()){const hh=srvHeaders();if(!hh['X-User-Token']&&!hh['X-Fed-Token']){ST.state='off';try{paintBar()}catch(e){}return}}
 if(ST.busy)return;ST.busy=true;
 try{if(typeof db==='undefined'||!db)return;scan();
  /* envoi */
  ST.rejN=0;const D=dirty();ST.pend=D.length;let batch=[],size=0,sent=[];
  const flush=async()=>{if(!batch.length)return;const j=await post('push',{items:batch.map(b=>b.env)});
   /* V1.67 · R4 : seuls les éléments ACCEPTÉS par le serveur sont marqués envoyés ; les refusés restent non envoyés et ne sont pas renvoyés en boucle */
   const okS=Array.isArray(j.accepted)?new Set(j.accepted.map(a=>a[0]+'\u0001'+a[1]+'\u0001'+a[2])):null;
   batch.forEach(b=>{const acc=!okS||okS.has(b.env.k+'\u0001'+b.env.id+'\u0001'+b.env.u);
    if(b.x){if(acc)b.x._su=b.env.u;else{(b.x._rejBy||(b.x._rejBy={}))[WHO()]=b.env.u;ST.rejN=(ST.rejN||0)+1}}
    else if(b.tomb){const T=tombs();if(T[b.tomb]){if(acc)T[b.tomb].sent=b.env.u;else{(T[b.tomb].rejBy||(T[b.tomb].rejBy={}))[WHO()]=b.env.u;ST.rejN=(ST.rejN||0)+1}}saveTombs(T)}});batch=[];size=0};
  for(const b of D){if(b.x)b.env.body=strip(b.x);const n=(b.env.body||'').length+200;if(batch.length&&(size+n>1.2e6||batch.length>=100))await flush();batch.push(b);size+=n}
  await flush();
  /* réception */
  let eg=scope();const boot=!eg.length;if(boot)eg=['fed:aco','fed:mikin','fed:uco'];let ch=false,got=[];
  if(eg.length){const sg=(boot?'boot:':'')+eg.join('|');let cur={};try{cur=JSON.parse(localStorage.getItem(LSCUR)||'{}')}catch(e){}if(cur.sg!==sg)cur={sg,since:0};
   for(let loop=0;loop<20;loop++){const j=await post('pull',{egls:eg,since:cur.since||0,kinds:boot?['fedresp']:undefined});
    (j.items||[]).forEach(r=>{const d=KMAP[r.k];if(!d)return;let R;if(r.del)R={id:r.id,__del:1};else{try{R=JSON.parse(r.body)}catch(e){return}if(!R||!R.id)return;R._eg=[r.a,r.b].filter(Boolean)}if(mergeItem(d,R,+r.u)){ch=true;if(!r.del)got.push({d,R})}});
    cur.since=Math.max(0,(+j.srv||0)-3000);if(!j.more)break}
   try{localStorage.setItem(LSCUR,JSON.stringify(cur))}catch(e){}}
  if(afterPull(got))ch=true;if(fixSeq())ch=true;
  ST.state='ok';ST.err='';ST.last=Date.now();
  if(ch){try{window.__gchat&&window.__gchat.persist&&window.__gchat.persist()}catch(e){}save();refreshViews(got)}
 }catch(e){ST.state='err';ST.err=String(e&&e.message||e)}
 finally{ST.busy=false;ST.pend=dirty().length;paintBar()}}
/* accusés : « distribué » dès que l'appareil du destinataire a reçu le message */
function myChatIds(){try{if(typeof me!=='undefined'&&me)return['u:'+me.id];if(window._gMember)return['m:'+window._gMember]}catch(e){}return[]}
function afterPull(){let ch=false;const ids=myChatIds(),now=Date.now();
 try{const a=window.fedMe&&window.fedMe();if(a)(db.fchat||[]).forEach(x=>{if(x.to===a.id&&!x.d){x.d=now;ch=true}})}catch(e){}
 if(ids.length)(db.chat||[]).forEach(x=>{if(ids.includes(x.to)&&!x.d){x.d=now;ch=true}});
 try{if(typeof me!=='undefined'&&me){const my=nz(curEgl());(db.corr||[]).forEach(x=>{if(nz(x.a)===my&&!x.dlv){x.dlv=now;ch=true}})}}catch(e){}return ch}
function refreshViews(got){try{
 if(typeof checkNotifs==='function'&&typeof me!=='undefined'&&me&&got.some(g=>g.d.k==='corr'||g.d.k==='contact'))checkNotifs();
 if(window.__gchat&&window.__gchat.paint)window.__gchat.paint();
 if(window.fcPoll)window.fcPoll();
 cwNotify(got.filter(g=>g.d.k==='cw:courriers'))
 }catch(e){console.warn('GS rafraîchissement',e)}}
/* Circuit courrier : prévenir la personne concernée quand un courrier lui arrive ou change d'étape */
function cwNotify(L){if(!L.length||typeof me==='undefined'||!me||typeof toast!=='function')return;let seen={};try{seen=JSON.parse(localStorage.getItem('egl_gs_nseen')||'{}')}catch(e){}
 const fid=String(me.id||'').replace(/^fed-courier:/,'').replace(/^fr:/,''),cwx=db.courrier||{},act=[...(cwx.courrier_directeurs||[]),...(cwx.courrier_secretaires||[])].filter(a=>a.user_id===fid).map(a=>a.id);
 const mine=x=>{const n=nz(me.nom);return[x.directeur_destinataire_id,x.secretaire_destinataire_id,x.cree_par,x.destinataire_nom,x.expediteur_nom].some(v=>v&&(v===me.id||act.includes(v)||nz(v)===n))};
 let ch=false;L.forEach(({R})=>{if(!R||!R.id||!R.statut||seen[R.id]===R.statut)return;seen[R.id]=R.statut;ch=true;
  if(R.statut==='BROUILLON'||R.statut==='ENREGISTRE'||!mine(R)||R.updated_by===me.id)return;
  const lab=(typeof CW_LABEL==='object'&&CW_LABEL[R.statut])||R.statut;
  toast('📬','Courrier '+(R.reference||'')+' : '+lab,String(R.objet||'').slice(0,60),()=>{try{go('courrier');setTimeout(()=>window.cwOpen&&cwOpen(R.id),50)}catch(e){}})});
 if(ch){const k=Object.keys(seen);if(k.length>800)k.slice(0,k.length-800).forEach(i=>delete seen[i]);try{localStorage.setItem('egl_gs_nseen',JSON.stringify(seen))}catch(e){}}}
/* numéros de référence : ne pas réutiliser un numéro déjà pris sur un autre appareil */
function fixSeq(){try{const c=db.courrier;if(!c||!Array.isArray(c.courriers))return false;let mx=0;c.courriers.forEach(x=>{const m=/^COR-\d{4}-(\d+)$/.exec(x.reference||'');if(m)mx=Math.max(mx,+m[1])});if((+c.seq||1)<=mx){c.seq=mx+1;return true}}catch(e){}return false}
/* ---- 4. barre d'état + réglage du serveur ---- */
function barHTML(){const c=cfg();let t,col;
 if(!c.url){t='⚪ Mode local : les messages restent sur cet appareil.'+((typeof me!=='undefined'&&me&&me.role==='admin')?' Réglez le serveur pour échanger avec les autres appareils.':' L’administrateur doit régler le serveur de messagerie.');col='#6b7a86'}
 else if(ST.state==='err'){t='🔴 Serveur injoignable ('+E(ST.err)+'). Vos messages sont gardés et partiront dès le retour de la connexion.';col='#b3372f'}
 else if(ST.state==='ok'){t='🟢 Connecté au serveur · synchro '+new Date(ST.last).toLocaleTimeString('fr-FR')+(ST.pend?' · '+ST.pend+' en attente d’envoi':'')+(ST.rejN?' · ⚠ '+ST.rejN+' élément(s) refusé(s) par le serveur (non envoyés ; modifiez-les pour réessayer)':'');col=ST.rejN?'#a8791a':'#1f8a4c'}
 else{t='🟡 Connexion au serveur…';col='#a8791a'}
 return `<span style="color:${col}">${t}</span>`+((typeof me!=='undefined'&&me&&me.role==='admin')?` <button type=button onclick="GS.cfgUI()" style="width:auto;padding:3px 9px">⚙️ Serveur</button>`:'')+(c.url?` <button type=button onclick="GS.now()" style="width:auto;padding:3px 9px">⟳</button>`:'')}
const bar=()=>`<div class=card id=gsStat style="padding:8px 12px;font-size:13px">${barHTML()}</div>`;
function paintBar(){const b=L$('gsStat');if(b){const hh=barHTML();if(b._h!==hh){b._h=hh;b.innerHTML=hh}}}
function cfgUI(){if(typeof me==='undefined'||!me||me.role!=='admin')return;const c=cfg(),d=document.createElement('div');d.id='gsCfg';d.style.cssText='position:fixed;inset:0;background:#0007;z-index:9999;display:grid;place-items:center;padding:14px';
 d.innerHTML=`<div class=card style="max-width:460px;width:100%;text-align:left"><h3>⚙️ Serveur de messagerie</h3><p class=mut>Adresse du relais (relay.php ou relay.js) et clé d’accès. Même réglage sur chaque appareil. Laissez l’adresse vide pour travailler en mode local.</p><label>Adresse du relais</label><input id=gs_u value="${E(c.url)}" placeholder="https://votre-site.com/relais/relay.php" autocapitalize=off><label>Clé d’accès</label><input id=gs_k type=password value="${E(c.key)}" autocomplete=off><p id=gs_m class=mut></p><div class=row><button class=pri type=button onclick="GS.cfgSave()">Enregistrer et tester</button><button type=button onclick="document.getElementById('gsCfg').remove()">Fermer</button></div></div>`;document.body.appendChild(d)}
async function cfgSave(){const u=L$('gs_u').value.trim(),k=L$('gs_k').value,m=L$('gs_m');if(u&&!/^https?:\/\//i.test(u)){m.textContent='❌ L’adresse doit commencer par http:// ou https://';return}
 try{localStorage.setItem(LSC,JSON.stringify({url:u,key:k}))}catch(e){}try{localStorage.removeItem(LSCUR)}catch(e){}
 if(!u){ST.state='off';paintBar();m.textContent='Mode local activé.';return}
 m.textContent='Test en cours…';ST.state='wait';ST.busy=false;await sync();
 if(ST.state==='ok'){m.textContent='✅ Connecté. Les messages sont maintenant échangés avec les autres appareils.';try{log('Serveur de messagerie configuré')}catch(e){}}else m.textContent='❌ '+ST.err}
/* ---- 6. raccordement aux vues existantes ---- */
function wrap(){
 if(typeof V!=='object')return;
 const wr=(name,fn)=>{const o=V[name];if(typeof o!=='function'||o.__gs)return;const w=function(){return fn(o.apply(this,arguments))};w.__gs=1;V[name]=w};
 wr('contact',h=>bar()+h);
 wr('courrier',h=>bar()+h)}
wrap();
/* V1.67 · R2 : appel authentifié (session du compte) vers un autre point d'accès du serveur, ex. sauvegardes.php */
async function srvApi(file,act,body,qs){const u=srvRelayUrl();if(!u)throw new Error('Serveur non configuré');const url=u.replace(/relay\.php$/,file+'.php')+'?a='+encodeURIComponent(act)+(qs?'&'+qs:'');const get=body===undefined;const r=await fetch(url,{method:get?'GET':'POST',headers:Object.assign({'Content-Type':'application/json'},srvHeaders()),body:get?undefined:JSON.stringify(body)});let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j||j.ok===false)throw new Error((j&&(j.err||j.error))||('Erreur '+r.status));return j}
function srvUrl(file,act,qs){const u=srvRelayUrl();if(!u)return'';return u.replace(/relay\.php$/,file+'.php')+'?a='+encodeURIComponent(act)+(qs?'&'+qs:'')}function srvUpload(file,act,qs,blob,onp){return new Promise((ok,ko)=>{const url=srvUrl(file,act,qs);if(!url)return ko(new Error('Serveur non configuré'));const x=new XMLHttpRequest();x.open('POST',url);const h=Object.assign({'Content-Type':'application/octet-stream'},srvHeaders());for(const k in h)x.setRequestHeader(k,h[k]);x.upload.onprogress=e=>{if(onp&&e.lengthComputable)onp(e.loaded/e.total)};x.onload=()=>{let j=null;try{j=JSON.parse(x.responseText)}catch(e){}if(x.status>=200&&x.status<300&&j&&j.ok!==false)ok(j);else ko(new Error((j&&(j.err||j.error))||('Erreur '+x.status)))};x.onerror=()=>ko(new Error('Serveur injoignable.'));x.send(blob)})}
window.GS={srvUrl,srvUpload,srvApi,bar,cfgGet:cfg,post,cfgOn:()=>!!cfg().url,beforeSave,afterSave,sync,now:()=>{ST.busy=false;sync()},cfgUI,cfgSave,status:()=>({...ST,cfg:cfg().url,scope:scope()}),scan,mergeStorage};
setInterval(()=>{if(!document.hidden&&cfg().url)sync()},INTERVAL);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cfg().url)sync()});window.addEventListener('online',()=>{if(cfg().url){ST.busy=false;sync()}});
window.addEventListener('storage',e=>{if(e.key===STAMP||e.key===(typeof K==='string'?K:'egl_db')){try{mergeStorage();if(window.__gchat&&window.__gchat.poll)window.__gchat.poll()}catch(x){}}});
setTimeout(()=>{try{scan();if(cfg().url)sync()}catch(e){}},1500);
}catch(e){console.error('GS : module de synchronisation indisponible',e)}
})();


/* ===== V1.3 — Renfort Secrétariat, rapports imprimables, son Windows-like et postes fédéraux ===== */
(function(){
  const esc0=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function secPeriod(){
    const mode=document.getElementById('secRptMode')?.value||'mois',now=new Date(),end=document.getElementById('secRptTo')?.value||today();
    let start=document.getElementById('secRptFrom')?.value||today();
    if(mode!=='custom'){let d=new Date(end+'T12:00:00');if(mode==='mois')d.setMonth(d.getMonth()-1);else if(mode==='trim')d.setMonth(d.getMonth()-3);else if(mode==='sem')d.setMonth(d.getMonth()-6);else if(mode==='an')d.setFullYear(d.getFullYear()-1);start=new Date(d.getTime()+86400000).toISOString().slice(0,10)}
    return [start,end];
  }
  function secRptUI(){return `<div class="card" id="secRptCard"><h3>🖨️ Rapports du secrétariat et listes des membres</h3><p class="mut">Choisissez une période, puis imprimez une catégorie ou un rapport complet. Les listes utilisent les statuts enregistrés dans les fiches membres.</p><div class="row" style="justify-content:flex-start"><label style="min-width:145px">Période</label><select id="secRptMode" onchange="secRptModeChange()" style="max-width:190px"><option value="mois">1 mois</option><option value="trim">3 mois (trimestre)</option><option value="sem">6 mois (semestre)</option><option value="an">Annuel</option><option value="custom">Du… au…</option></select><label>Du</label><input id="secRptFrom" type="date" value="${today()}" style="max-width:170px"><label>Au</label><input id="secRptTo" type="date" value="${today()}" style="max-width:170px"></div><div class="row" style="justify-content:flex-start;margin-top:8px"><button class="pri" onclick="secPrintMembers('all')">🖨️ Tous les membres</button><button onclick="secPrintMembers('Actif')">Actifs</button><button onclick="secPrintMembers('Inactif')">Inactifs</button><button onclick="secPrintMembers('Radié')">Radiés</button><button onclick="secPrintMembers('Censuré')">Censurés</button><button onclick="secPrintMembers('Témoignage')">Reçus par témoignage</button><button onclick="secPrintMembers('Transfert entrant')">Transferts entrants</button><button onclick="secPrintMembers('Transfert sortant')">Transferts sortants</button><button class="ok" onclick="secPrintReport()">📑 Rapport du secrétariat</button></div><p class="mut"><small>Remarque : la liste « Actifs » regroupe les statuts Membre/Actif. Les transferts sont déterminés à partir des fiches et courriers de transfert présents dans cette base.</small></p></div>`}
  window.secRptModeChange=function(){const mode=document.getElementById('secRptMode')?.value;if(!mode)return;const end=document.getElementById('secRptTo');if(mode!=='custom'){const [a,b]=secPeriod();document.getElementById('secRptFrom').value=a;end.value=b}};
  function inSecPeriod(x){const [a,b]=secPeriod(),d=String(x||'');return (!d||d>=a)&&(!d||d<=b)}
  function secMembersFor(kind){const ms=(typeof own==='function'?own(db.membres):db.membres)||[];const docs=(typeof own==='function'?own(db.docs):db.docs)||[];return ms.filter(m=>{
    const st=String(m.statut||'Membre'),date=m.date||m.created||'';
    if(kind==='all')return true;
    if(kind==='Actif')return ['Membre','Actif'].includes(st)&&inSecPeriod(date);
    if(kind==='Inactif'||kind==='Radié'||kind==='Censuré'||kind==='Témoignage')return (st===kind||kind==='Témoignage'&&/Témoignage/i.test(st))&&inSecPeriod(date);
    if(kind==='Transfert entrant'||kind==='Transfert sortant'){
      const sens=kind==='Transfert entrant'?'Entrant':'Sortant';
      return docs.some(d=>/transfert/i.test(d.type||d.objet||'')&&(d.sens===sens||kind==='Transfert entrant'&&/entrant/i.test(d.type||'')||kind==='Transfert sortant'&&/sortant/i.test(d.type||''))&&inSecPeriod(d.date)&&((d.mb&&String(d.mb).toLowerCase()===String(m.nom).toLowerCase())||(d.membre&&String(d.membre).toLowerCase()===String(m.nom).toLowerCase())||d.membreId===m.id));
    } return false;
  })}
  window.secPrintMembers=function(kind){const labels={'all':'Tous les membres','Actif':'Membres actifs','Inactif':'Membres inactifs','Radié':'Membres radiés','Censuré':'Membres censurés','Témoignage':'Membres reçus par témoignage','Transfert entrant':'Transferts entrants','Transfert sortant':'Transferts sortants'};const L=secMembersFor(kind),[from,to]=secPeriod();const rows=L.map((m,i)=>`<tr><td>${i+1}</td><td>${esc0(m.nom)}</td><td>${esc0(m.statut||'Membre')}</td><td>${esc0(m.sexe||'—')}</td><td>${esc0(m.tel||'—')}</td><td>${esc0(m.dept||m.departement||'—')}</td><td>${esc0(m.date||'—')}</td></tr>`).join('');printDoc(`<div class="lettr"><b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>Église locale de ${esc0(curEgl())}</b></div><h2>${labels[kind]||labels.all}</h2><p>Période : du ${from} au ${to} · Total : <b>${L.length}</b> · Imprimé par ${esc0(me?.nom||'Secrétariat')} le ${today()}</p><table><thead><tr><th>N°</th><th>Nom complet</th><th>Statut</th><th>Sexe</th><th>Téléphone</th><th>Département</th><th>Date</th></tr></thead><tbody>${rows||'<tr><td colspan="7">Aucun enregistrement pour cette période.</td></tr>'}</tbody></table>`)};
  window.secPrintReport=function(){const [from,to]=secPeriod(),M=(typeof own==='function'?own(db.membres):db.membres)||[],D=(typeof own==='function'?own(db.docs):db.docs)||[],A=(typeof own==='function'?own(db.acts):db.acts)||[],mIn=M.filter(m=>inSecPeriod(m.date)),docs=D.filter(d=>inSecPeriod(d.date)),acts=A.filter(a=>inSecPeriod(a.date));const count=k=>M.filter(m=>k==='Actif'?['Membre','Actif'].includes(m.statut||'Membre'):m.statut===k).length;const rows=docs.map(d=>`<tr><td>${esc0(d.date||'')}</td><td>${esc0(d.type||'Document')}</td><td>${esc0(d.objet||d.nom||'')}</td><td>${esc0(d.sens||'')}</td><td>${esc0(d.st||'')}</td></tr>`).join('');printDoc(`<div class="lettr"><b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>Église locale de ${esc0(curEgl())}</b></div><h2>Rapport périodique du secrétariat</h2><p>Période : du <b>${from}</b> au <b>${to}</b>. Édité par ${esc0(me?.nom||'Secrétariat')} le ${today()}.</p><h3>Situation des membres (effectif actuel)</h3><table><tr><th>Catégorie</th><th>Effectif</th></tr><tr><td>Total enregistré</td><td>${M.length}</td></tr><tr><td>Actifs</td><td>${count('Actif')}</td></tr><tr><td>Inactifs</td><td>${count('Inactif')}</td></tr><tr><td>Radiés</td><td>${count('Radié')}</td></tr><tr><td>Censurés</td><td>${count('Censuré')}</td></tr><tr><td>Reçus par témoignage</td><td>${count('Témoignage')}</td></tr></table><h3>Activités et réunions</h3><p>Activités enregistrées sur la période : <b>${acts.length}</b></p><h3>Documents traités sur la période (${docs.length})</h3><table><tr><th>Date</th><th>Type</th><th>Objet</th><th>Sens</th><th>État</th></tr>${rows||'<tr><td colspan="5">Aucun document sur cette période.</td></tr>'}</table><p style="margin-top:40px">Signature du Secrétaire : __________________________</p>`)};
  const oldV=window.V?.secretariat;
  if(typeof oldV==='function'){window.V.secretariat=function(){return oldV()+secRptUI()}}
  // Son bref de démarrage/fin, inspiré des notifications système classiques, sans fichier audio externe.
  window.gegissSystemTone=function(which){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const c=new AC(),seq=which==='end'?[[659,0],[523,.13],[392,.27]]:[[523,0],[659,.13],[784,.27]];seq.forEach(([f,t])=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.10,c.currentTime+t+.025);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t+.18);o.connect(g);g.connect(c.destination);o.start(c.currentTime+t);o.stop(c.currentTime+t+.2)});setTimeout(()=>c.close(),900)}catch(e){}}
  const oldSplash=window.splash;if(typeof oldSplash==='function')window.splash=function(){window.gegissSystemTone('start');return oldSplash.apply(this,arguments)};
  const oldOut=window.out;if(typeof oldOut==='function')window.out=function(){window.gegissSystemTone('end');return oldOut.apply(this,arguments)};
  // Ajouter les postes de département aux formulaires de responsables ACO/MIKIN/UCO si le formulaire standard est utilisé.
  const FED_DEPT_POSTS=['Musique','J.A','MIFEM','Dorcas','Coordonnateur missionnaire','Publication','Ministère des Enfants','Communication','Éducation','Vie et Santé'];
  window.GEGISS_FED_DEPT_POSTS=FED_DEPT_POSTS;
  try{if(typeof FED_TASKS!=='undefined'){FED_DEPT_POSTS.forEach((p,i)=>{const k='dept_'+i;if(!FED_TASKS.some(x=>x[0]===k))FED_TASKS.push([k,'Responsable '+p])})}}catch(e){}
})();

