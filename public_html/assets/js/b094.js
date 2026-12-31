
/* GEGISS V1.64 · Membres et comptes sous contrôle du SERVEUR (mode serveur).
   Le serveur (auth.php, users.php, membres.php) décide de chaque droit ; ici : session, cache en mémoire, synchronisation, migration contrôlée.
   Hors mode serveur, rien ne change : l'application fonctionne comme avant. */
(function(){'use strict';
const GC=window.GEGISS_CFG||{},LSA='egl_api',MODE='egl_srvmode',UT='egl_utok',PRE='egl_members_premigration';
const lg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},ls_=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mode=()=>!!GC.serverRequired||lg(MODE)==='1';
function acfg(){let o={};try{o=JSON.parse(lg(LSA)||'{}')}catch(e){}let base=String(o.base||GC.apiBase||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
const utok=()=>{try{const o=JSON.parse(sessionStorage.getItem(UT)||'null');if(o&&o.exp>Date.now())return o}catch(e){}return null};
const setTok=o=>{try{o?sessionStorage.setItem(UT,JSON.stringify(o)):sessionStorage.removeItem(UT)}catch(e){}};
async function req(file,qs,body,tok){const c=acfg();if(!c.base)throw new Error('Serveur non configuré.');const h={'Authorization':'Bearer '+c.token};const t=tok||utok();if(t)h['X-User-Token']=t.t;
  if(body&&body.a&&!/(^|&)a=/.test(qs||'')){qs=(qs?qs+'&':'')+'a='+encodeURIComponent(body.a)}let url=c.base+file+(qs?'?'+qs:'');const o={method:body?'POST':'GET',headers:h};if(body){h['Content-Type']='application/json';o.body=JSON.stringify(body)}
  let r;try{r=await fetch(url,o)}catch(e){const x=new Error('Serveur injoignable.');x.net=true;throw x}
  let j={};try{j=await r.json()}catch(e){}
  if(r.status===401&&t&&!tok){setTok(null)}
  return{s:r.status,j}}
const tok=null;
const S=window.__srv={ready:false,user:null,snap:new Map(),ver:new Map(),busy:null,timer:null,fails:0,pendingMsg:false};
S.on=mode;S.transfer=async(legacyId,toName,idem,motif)=>{const body={a:'transfer',id:String(legacyId),to_church_name:String(toName||''),idem:String(idem),motif:String(motif||'')};
  /* V1.94 : un compte GLOBAL doit indiquer l'église de la fiche (église d'ORIGINE du membre) ; compte rattaché : le serveur impose la sienne. Jamais deviné. */
  let cid=0;try{const m=((typeof db!=='undefined'&&db.membres)||[]).find(x=>String(x.id)===String(legacyId));cid=await S.churchFor(m?m.egl:'')}catch(e){const x=new Error(e&&e.message||'Église introuvable.');throw x}
  if(cid===null)return{s:422,j:{ok:false,error:'Église de la fiche non déterminée : choisissez-la puis réessayez.'}};
  if(cid)body.church_id=cid;return req('membres.php','',body)}; /* V1.75 : transfert de membre — exécuté une seule fois côté serveur */
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');

/* ── membres : en mémoire seulement, jamais écrits dans le stockage du navigateur ── */
/* V1.65 : rien de sensible n'est persisté — corbeille des membres (mémoire seule) et empreintes de mots de passe (mémoire seule, jamais dans egl_v2 / sauvegardes / IndexedDB) */
function scrub(){try{if(!mode()||typeof db==='undefined'||!db)return;
  if(Array.isArray(db.trash)&&!db.trash.__srvT){try{Object.defineProperty(db.trash,'toJSON',{value:function(){return this.filter(x=>!(x&&x.c==='membres'))},enumerable:false,configurable:true,writable:true});Object.defineProperty(db.trash,'__srvT',{value:1,enumerable:false})}catch(e){}}
  (db.users||[]).forEach(u=>{if(u&&Object.prototype.propertyIsEnumerable.call(u,'pw')){const v=u.pw;try{Object.defineProperty(u,'pw',{value:v,enumerable:false,writable:true,configurable:true})}catch(e){}}})}catch(e){}}
function restorePw(){try{const o=JSON.parse(sessionStorage.getItem('egl_pwh')||'null');if(!o||typeof db==='undefined')return;const u=(db.users||[]).find(x=>x.login===o.l);if(u&&!u.pw)Object.defineProperty(u,'pw',{value:o.p,enumerable:false,writable:true,configurable:true})}catch(e){}}
function guard(){try{if(!mode()||typeof db==='undefined'||!db)return;scrub();const d=Object.getOwnPropertyDescriptor(db,'membres');if(d&&d.get&&d.get.__srv)return;
  const mk=a=>{try{Object.defineProperty(a,'toJSON',{value:()=>[],enumerable:false,configurable:true,writable:true})}catch(e){}return a};
  let arr=mk(Array.isArray(db.membres)?db.membres:[]);const g=function(){return arr};g.__srv=1;
  Object.defineProperty(db,'membres',{enumerable:true,configurable:true,get:g,set(v){arr=mk(Array.isArray(v)?v:[])}})}catch(e){console.warn('srv guard',e)}}
function inject(list){guard();db.membres.length=0;list.forEach(x=>db.membres.push(x))}
function rerender(){try{if(typeof me!=='undefined'&&me&&typeof go==='function'&&typeof cur!=='undefined')go(cur)}catch(e){}}
async function load(){const r=await req('membres.php','a=sync');
  if(r.s===403){S.snap.clear();S.ver.clear();inject([]);S.ready=true;return 0}
  if(r.s!==200)throw new Error(r.j.error||('Erreur serveur ('+r.s+')'));
  const L=r.j.members.map(m=>m.data);S.snap.clear();S.ver.clear();r.j.members.forEach((m,i)=>{S.snap.set(m.id,JSON.stringify(L[i]));S.ver.set(m.id,m.v)});
  inject(L);S.ready=true;
  try{const t=await req('membres.php','a=trash');if(t.s===200&&Array.isArray(t.j.trash)){db.trash=(db.trash||[]).filter(x=>!(x&&x.srvT));scrub();t.j.trash.forEach(x=>{if(x&&x.data)db.trash.push({c:'membres',r:x.data,t:x.supprime_le,srvT:1})})}}catch(e){}
  return L.length}
/* V1.81 : conservation des données serveur quand un autre onglet impose ses données locales (adoptStored) */
S.keep=function(){try{return{m:Array.isArray(db.membres)?db.membres.slice():null,pw:(db.users||[]).filter(u=>u&&u.pw).map(u=>[u.id,String(u.login||'').toLowerCase(),u.pw]),tr:(db.trash||[]).filter(x=>x&&x.c==='membres'&&x.srvT)}}catch(e){return null}};
S.afterAdopt=function(k){if(!k)return;guard();if(S.ready&&k.m&&k.m.length)inject(k.m);
  (db.users||[]).forEach(u=>{if(!u||u.pw)return;const o=k.pw.find(a=>a[0]===u.id||(a[1]&&a[1]===String(u.login||'').toLowerCase()));if(o){try{Object.defineProperty(u,'pw',{value:o[2],enumerable:false,writable:true,configurable:true})}catch(e){}}});
  try{if(k.tr&&k.tr.length){db.trash=(db.trash||[]).filter(x=>!(x&&x.srvT));scrub();k.tr.forEach(x=>db.trash.push(x))}}catch(e){}scrub()};
S.reload=load; /* V1.75 : relecture des fiches après un transfert exécuté par le serveur (versions à jour, aucun faux conflit) */
/* diff → opérations → lot serveur ; calculé AU MOMENT de l'envoi (jamais deux fois la même opération) */
function schedule(){if(!mode()||!S.ready)return;clearTimeout(S.timer);S.timer=setTimeout(flush,250)}
/* V1.82 : compte global (sans église) — chaque fiche part vers SON église (champ « eglise » de la fiche, ou de sa dernière version enregistrée) ; à défaut l'église choisie à l'écran, sinon l'unique église du serveur. Jamais devinée au hasard. */
/* V1.84 : contexte « église » partagé (membres, baptêmes…) : profil relu si absent (V1.83f), liste des églises du serveur, reconnaissance par nom, église par défaut, choix demandé une fois */
async function chCtx(){if(!S.user&&utok()){const m=await req('auth.php','a=me');if(m.s===200&&m.j&&m.j.user)S.user=m.j.user}
  const u=S.user;const multi=!!(u&&!u.super&&Array.isArray(u.eglises)&&u.eglises.length>1);if(!u||(!u.super&&!multi))return{plain:true};if(multi)S.chs=u.eglises.slice();
  if(!S.chs||!S.chs.length){if(!S.chsP||(S.chsP.done&&Date.now()-S.chsP.t>30000)){const P={t:Date.now()};S.chsP=P;P.p=req('espace_membre.php','a=churches').finally(()=>{P.done=1})}const r=await S.chsP.p;S.chs=(r.s===200&&r.j&&r.j.eglises)||[];if(!S.chs.length)return{err:'la liste des églises du serveur est indisponible (code '+r.s+(r.j&&r.j.error?' : '+r.j.error:'')+')'}}
  try{window.__srvChurchNames=(S.chs||[]).map(c=>c&&c.nom).filter(Boolean);S.chMaj&&S.chMaj()}catch(e){}
  const nzz=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
  const byName=nm=>{const k=nzz(nm);if(!k)return null;const ex=S.chs.filter(c=>nzz(c.nom)===k);if(ex.length>1)return null; /* V1.84 : deux églises de même nom → jamais devinée */let m=ex[0];if(!m){const c2=S.chs.filter(c=>{const z=nzz(c.nom);return z&&(z.includes(k)||k.includes(z))});if(c2.length===1)m=c2[0]}return m?m.id:null};
  /* aucune église reconnue : on demande une fois à la personne, parmi les églises du serveur (choix gardé pour la session) */
  const askChurch=()=>S.pickCh?Promise.resolve(S.pickCh):(S.askP||(S.askP=new Promise(res=>{const d=dlg('<h3>⛪ À quelle église appartient cette fiche ?</h3><p class=mut>Votre compte est global (sans église). Choisissez l\'église du serveur qui reçoit ces fiches ; le choix est gardé jusqu\'à la déconnexion.</p><select id=srvChSel style="width:100%;padding:10px;font-size:16px">'+S.chs.map(c=>'<option value="'+c.id+'">'+String(c.nom).replace(/[<>&"]/g,'')+'</option>').join('')+'</select><div style="display:flex;gap:8px;margin-top:12px"><button class=btn id=srvChOk>Valider</button><button class="btn s" id=srvChNo>Annuler</button></div>');
    d.querySelector('#srvChOk').onclick=()=>{const v=+d.querySelector('#srvChSel').value;d.remove();S.pickCh=v||null;S.askP=null;res(S.pickCh)};
    d.querySelector('#srvChNo').onclick=()=>{d.remove();S.askP=null;res(null)}})));
  let def=null;try{def=byName(typeof curEgl==='function'?curEgl():'')}catch(e){}if(!def&&u.eglise&&u.eglise.id)def=u.eglise.id;if(!def&&S.chs.length===1)def=S.chs[0].id;
  if(!def&&S.pickCh)def=S.pickCh;
  return{u,byName,def,askChurch,multi}}
/* église d'un enregistrement (nom de l'église de la fiche) : reconnue par nom, sinon église par défaut, sinon choix demandé une fois ; null si indéterminée */
S.chCtx=chCtx;S.churchFor=async function(name){const X=await chCtx();if(X.plain)return 0;if(X.err)throw new Error(X.err);const id=X.byName(name);if(id)return id;if(X.def)return X.def;if(S.chs.length>1)return await X.askChurch();return null};
/* V1.84 : baptêmes — un compte GLOBAL doit indiquer l'église de chaque dossier (même règle que les membres). Compte rattaché : rien ne change (le serveur impose son église). */
S.bpCh=S.bpCh||{};
(function(){const G=window.GS;if(!G||!G.srvApi||G.srvApi.__ch)return;const o=G.srvApi;
  const nm=r=>(r&&(r.egl||r.eglise))||'';const NOCH='Choisissez d\'abord l\'église concernée : votre compte est global et l\'église du dossier n\'est pas reconnue.';
  G.srvApi=async function(file,act,body){const a=arguments;if((file!=='baptemes'&&file!=='visiteurs'&&file!=='finances'&&file!=='tresorerie'&&file!=='donnees'&&file!=='enseignements')||!body||typeof body!=='object'||body.church_id||!mode())return o.apply(this,a);const K=x=>file+':'+(file==='donnees'&&body.coll?body.coll+'/':'')+String(x),NM=x=>file==='tresorerie'&&x&&x.egl?String(x.egl):nm(x);
    const X=await chCtx();if(X.plain)return o.apply(this,a);if(X.err)throw new Error(X.err);
    if(act==='save'){const id=await S.churchFor(NM(body.record));if(!id)throw new Error(NOCH);const r=await o.call(this,file,act,Object.assign({},body,{church_id:id}));if(body.record&&body.record.id!=null)S.bpCh[K(body.record.id)]=id;return r}
    if(act==='delete'){const id=S.bpCh[K(body.id)]||await S.churchFor(body.egl||'');if(!id)throw new Error(NOCH);return o.call(this,file,act,Object.assign({},body,{church_id:id}))}
    if(act==='import'&&Array.isArray(body.records)){const grp=new Map(),hors=[];for(let i=0;i<body.records.length;i++){const r=body.records[i];if(X.multi&&NM(r)&&!X.byName(NM(r))){hors.push(i);continue}let id=X.byName(NM(r))||X.def||0;if(!id&&S.chs.length>1)id=await X.askChurch()||0;if(!id)throw new Error(NOCH);(grp.get(id)||grp.set(id,[]).get(id)).push(i)}
      const tot={ok:true,crees:0,mis_a_jour:0,refuses:hors.length,resultats:hors.map(i=>({i,status:403,error:'Église non attribuée (réservé au Superadmin).'}))};
      for(const [id,idx] of grp){const r=await o.call(this,file,act,Object.assign({},body,{church_id:id,records:idx.map(i=>body.records[i])}));tot.crees+=r.crees||0;tot.mis_a_jour+=r.mis_a_jour||0;tot.refuses+=r.refuses||0;(r.resultats||[]).forEach(x=>{const oi=idx[x.i];tot.resultats.push(Object.assign({},x,{i:oi}));const rr=body.records[oi];if(rr&&rr.id!=null&&x.status<300)S.bpCh[K(rr.id)]=id})}
      return tot}
    return o.apply(this,a)}
  G.srvApi.__ch=1})();
/* V1.85 : visiteurs, entrées et sorties de finance → serveur (copie serveur de la fiche du navigateur, même modèle que les baptêmes). Les fiches modifiées sont envoyées toutes les quelques secondes ; une suppression faite par l'écran est envoyée au moment où elle a lieu. Rien n'est supprimé localement ; les pièces jointes (att) ne sont pas envoyées. */
(function(){S.vis={};const NET=/Serveur injoignable|Failed to fetch|NetworkError/i;
  /* un compte sans aucun droit d'écriture sur un module ne peut rien y avoir saisi : refus silencieux (le serveur reste seul juge) */
  S.sansDroit=m=>{const u=S.user;if(!u||u.super)return false;if(/réservé au Superadmin/i.test(m||''))return true;const g=/droit « (\w+) \//.exec(m||'');if(!g)return false;const r=(u.droits||{})[g[1]]||{};return !r.add&&!r.edit};
  const on=()=>{try{return mode()&&!!window.GS&&!!GS.srvApi&&!!utok()&&typeof db!=='undefined'}catch(e){return false}};
  function mk(c){const SNAP=new Map(),REFUS=new Map(),HOLD=new Map();let busy=false,warned=false;const st={snap:SNAP,refus:REFUS,hold:HOLD,c,err:null,ok:0};(S.stores=S.stores||[]).push(st);
    async function tick(){if(busy||!on())return;if(c.gate&&!c.gate())return;busy=true;try{
      const ch=[],cur=new Set();(c.list()||[]).forEach(v=>{if(!v||v.id==null)return;const o=c.out(v);if(!o)return;cur.add(String(o.id));const j=JSON.stringify(o);if(SNAP.get(o.id)!==j&&REFUS.get(o.id)!==j&&!((HOLD.get(o.id)||0)>Date.now()))ch.push([o,j])});
      /* V1.91 : suppression constatée (fiche synchronisée, absente de l'écran à 2 contrôles de suite, même base ouverte) → supprimée aussi sur le serveur (copie en corbeille côté serveur) */
      if(c.track){if(st.dbr!==db){st.dbr=db;st.seen=new Set(cur);st.miss=new Map()}else{for(const id of [...st.seen]){if(cur.has(id)){st.miss.delete(id);continue}if(!SNAP.has(id)){st.seen.delete(id);continue}const n=(st.miss.get(id)||0)+1;st.miss.set(id,n);if(n>=2){st.seen.delete(id);st.miss.delete(id);try{await GS.srvApi(c.file,'delete',Object.assign({id},c.body||{}));SNAP.delete(id);REFUS.delete(id)}catch(e){if(NET.test(String(e&&e.message||e))){st.seen.add(id);st.miss.delete(id)}}}}cur.forEach(id=>st.seen.add(id))}}
      const parts=[];{let a=[],b=0;for(const x of ch){if(a.length&&(a.length>=200||b+x[1].length>1200000)){parts.push(a);a=[];b=0}a.push(x);b+=x[1].length}if(a.length)parts.push(a)}
      for(const part of parts){let r;
        try{r=await GS.srvApi(c.file,'import',Object.assign({records:part.map(x=>x[0]),dry_run:false},c.body||{}))}catch(e){const m=String(e&&e.message||e);st.err={m,t:Date.now(),net:NET.test(m)};if(NET.test(m)||/verrouill/i.test(m))break;if(!warned){warned=true;try{alert('⚠ '+c.nom+' : envoi au serveur refusé : '+m)}catch(x){}}break}
        (r.resultats||[]).forEach(x=>{const e=part[x.i];if(!e)return;if(x.status<300){SNAP.set(e[0].id,e[1]);REFUS.delete(e[0].id);st.err=null;st.ok=Date.now();if(S.sol)S.sol.dirty=1}else if(x.status===409&&/Solde insuffisant/.test(x.error||'')){HOLD.set(e[0].id,Date.now()+30000);if(!warned){warned=true;try{alert('⛔ '+c.nom+' : '+x.error)}catch(z){}}}else if(x.status===403&&/droit « \w+ \/ edit »/.test(x.error||'')){REFUS.set(e[0].id,e[1]);st.err=null;(st.stale||(st.stale=new Set())).add(String(e[0].id));if(S.dn)S.dn.now=null;clearTimeout(S.staleT);S.staleT=setTimeout(()=>{try{S.trPull&&S.trPull()}catch(z){}},1500)}else if(x.status===403&&S.sansDroit(x.error)){REFUS.set(e[0].id,e[1]);st.err=null}else{REFUS.set(e[0].id,e[1]);st.err={m:'fiche refusée : '+(x.error||x.status),t:Date.now(),refus:1};if(!warned){warned=true;try{alert('⚠ '+c.nom+' : une fiche est refusée par le serveur ('+(e[0].nom||e[0].benef||e[0].pers||e[0].id)+') : '+x.error)}catch(z){}}}})}
    }catch(e){console.warn(c.nom,e)}finally{busy=false}}
    st.tick=tick;setInterval(tick,5000);
    const hook=()=>{if(typeof window[c.fn]!=='function'||window[c.fn].__vs)return false;const d0=window[c.fn];window[c.fn]=async function(){const k=c.delKey.apply(null,arguments),had=k!=null&&c.has(k);const r=await d0.apply(this,arguments);try{if(had&&!c.has(k)&&on()){SNAP.delete(c.sid(k));REFUS.delete(c.sid(k));GS.srvApi(c.file,'delete',{id:c.sid(k)}).then(()=>{if(S.sol)S.sol.dirty=1}).catch(()=>{})}}catch(e){}return r};window[c.fn].__vs=1;return true};
    if(!hook()){let n=0;const t=setInterval(()=>{if(hook()||++n>40)clearInterval(t)},1500)}
    return st}
  S.vis=mk({nom:'Visiteurs',file:'visiteurs',fn:'visDel',list:()=>db.visiteurs,out:v=>v.nom?v:null,delKey:id=>id,has:id=>(db.visiteurs||[]).some(x=>x&&x.id===id),sid:id=>String(id),arr:()=>db.visiteurs,back:d=>d&&d.id?Object.assign({},d):null,same:(x,d)=>x.id===d.id});
  const fin=(coll,k,pre)=>({nom:k==='E'?'Entrées de finance':'Sorties de finance',file:'finances',fn:'del',list:()=>db[coll],out:v=>{const o=Object.assign({},v,{__k:k,id:pre+String(v.id)});delete o.att;return o},delKey:(cc,id)=>cc===coll?id:null,has:id=>(db[coll]||[]).some(x=>x&&x.id===id),sid:id=>pre+String(id),arr:()=>db[coll],back:d=>{d=Object.assign({},d);const i0=String(d.id||'');if(!i0.startsWith(pre))return null;d.id=i0.slice(pre.length);return d.id?d:null},same:(x,d)=>x.id===d.id});
  S.finE=mk(fin('entrees','E','e_'));S.finS=mk(fin('sorties','S','s_'));
  /* V1.88/V1.89 : trésorerie complète → serveur : transferts, clôtures, archives, camp meeting, Développement, École du Sabbat, soldes d'ouverture.
     Relecture au démarrage (le serveur fait foi pour les fiches non modifiées ici) ; les SOLDES sont calculés par le serveur. Aucune suppression de transfert ni de clôture. */
  const nz2=x=>String(x==null?'':x);
  const tre=(nom,k,pre,arr,o)=>Object.assign({nom,file:'tresorerie',fn:'__trNone',list:()=>(arr()||[]).map(v=>v&&v.id==null&&v.an!=null?Object.assign({},v,{id:'c_'+v.an}):v),
    out:v=>{if(o.ok&&!o.ok(v))return null;const i=o.id?o.id(v):(v.id!=null?pre+nz2(v.id):'');if(!i)return null;const r=Object.assign({},o.out0?o.out0(v):v,{__k:k,id:i});delete r.att;return r},
    delKey:()=>null,has:()=>false,sid:x=>String(x),arr,pre,k,
    back:d=>{d=Object.assign({},d);if(k==='C'){return d.an!=null?{an:+d.an,date:d.date,par:d.par}:null}const i0=nz2(d.id);if(pre&&!i0.startsWith(pre))return null;d.id=i0.slice(pre.length);delete d.__chor;return d.id?d:null},
    same:(x,d)=>k==='C'?+x.an===+d.an:nz2(x.id)===nz2(d.id)},o);
  const hasDev=v=>!!(v&&v.dev&&v.montant!=null&&v.montant!=='');
  const dd=()=>{db.developpement=db.developpement||{};return db.developpement};
  S.trT=mk(tre('Transferts de trésorerie','T','t_',()=>db.transferts,{ok:hasDev}));
  S.trC=mk(tre('Clôtures annuelles','C','c_',()=>db.clot,{id:v=>v.an!=null?'c_'+nz2(v.an):''}));
  S.trA=mk(tre('Archives de trésorerie','A','',()=>db.archTreso,{}));
  S.trK=mk(tre('Camp meeting','K','k_',()=>db.camp,{ok:hasDev,fn:'del',delKey:(cc,id)=>cc==='camp'?id:null,has:id=>(db.camp||[]).some(x=>x&&x.id===id),sid:id=>'k_'+id}));
  S.trD=mk(tre('Développement (activités)','D','d_',()=>dd().activites,{ok:hasDev,fn:'developpementActiviteDelete',delKey:id=>id,has:id=>(dd().activites||[]).some(x=>x&&x.id===id),sid:id=>'d_'+id}));
  S.trV=mk(tre('Développement (transferts)','V','v_',()=>dd().transferts,{ok:v=>hasDev(v)&&v.src&&v.dst}));
  S.trX=mk(tre('École du Sabbat (cotisations)','X','x_',()=>(db.ecole||{}).contributions,{ok:hasDev}));
  S.trY=mk(tre('École du Sabbat (transferts)','Y','y_',()=>(db.ecole||{}).transferts,{ok:v=>hasDev(v)&&v.src&&v.dst}));
  const hold=()=>[{id:'ouverture',egl:(db.eg&&db.eg.nom)||'',ro:db.ro||{},rc:db.rc||{}}];
  S.trO=mk({nom:'Soldes d\'ouverture',file:'tresorerie',fn:'__trNone',list:hold,out:v=>Object.assign({__k:'O'},v),delKey:()=>null,has:()=>false,sid:x=>String(x),arr:hold,k:'O'});
  /* V1.90 : comptes des départements/biens (entrées, transferts, archives) et caisse des chorales (séances, contributions, transferts) */
  const dcA=k=>()=>{db.depCompte=db.depCompte||{};return db.depCompte[k]=db.depCompte[k]||[]};
  const chN=v=>{const c=(db.chor||[]).find(x=>x&&x.id===v.chor);return c&&c.nom?String(c.nom):''};
  const okDep=v=>!!(v&&v.dep&&v.dev&&v.montant!=null&&v.montant!=='');
  S.trP=mk(tre('Comptes des départements (entrées)','P','p_',dcA('entrees'),{ok:okDep,fn:'dcEntryDel',delKey:id=>id,has:id=>((db.depCompte||{}).entrees||[]).some(x=>x&&x.id===id),sid:id=>'p_'+id}));
  S.trQ=mk(tre('Comptes des départements (transferts)','Q','q_',dcA('transferts'),{ok:okDep}));
  S.trR=mk(tre('Comptes des départements (archives)','R','r_',dcA('archives'),{ok:v=>!!(v&&v.dep)}));
  S.trF=mk(tre('Caisse des chorales (séances)','F','f_',()=>db.chorFin||(db.chorFin=[]),{ok:v=>!!(v&&v.dev&&v.montant!=null&&(v.s==='E'||v.s==='S')&&chN(v)),
    out0:v=>Object.assign({},v,{__chor:chN(v)})}));
  S.trG=mk(tre('Caisse des chorales (contributions)','G','g_',()=>{db.chorale=db.chorale||{};return db.chorale.contributions=db.chorale.contributions||[]},{ok:v=>!!(v&&v.chorale&&v.dev&&v.montant!=null)}));
  S.trH=mk(tre('Caisse des chorales (transferts)','H','h_',()=>{db.chorCaisse=db.chorCaisse||{};return db.chorCaisse.transferts=db.chorCaisse.transferts||[]},{ok:v=>!!(v&&v.chorale&&v.dev&&v.montant!=null)}));
  S.trW=mk(tre('Caisse des départements (mouvements)','W','w_',()=>db.depFin||(db.depFin=[]),{ok:v=>!!(v&&v.dep&&v.dev&&v.montant!=null&&(v.s==='E'||v.s==='S')),fn:'depDel',delKey:(col,id)=>col==='depFin'?id:null,has:id=>(db.depFin||[]).some(x=>x&&x.id===id),sid:id=>'w_'+id}));
  const ALL=()=>[S.trT,S.trC,S.trA,S.trK,S.trD,S.trV,S.trX,S.trY,S.trW,S.trP,S.trQ,S.trR,S.trF,S.trG,S.trH,S.trO,S.finE,S.finS];
  const BYK={T:'trT',C:'trC',A:'trA',K:'trK',D:'trD',V:'trV',X:'trX',Y:'trY',P:'trP',Q:'trQ',R:'trR',F:'trF',G:'trG',H:'trH',W:'trW'};
  const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
  function adopt(st,recs){const c=st.c,A=c.arr();if(!Array.isArray(A))return false;let ch=false;
    for(const r of recs){const d=c.back(r.data||{});if(!d)continue;const loc=A.find(x=>x&&c.same(x,d));
      if(!loc){A.push(d);const o=c.out(d);if(o){st.snap.set(o.id,JSON.stringify(o));if(st.seen&&st.dbr===db)st.seen.add(o.id)}ch=true;continue}
      const lo=c.out(loc);if(!lo)continue;const old=!!(st.stale&&st.stale.delete(String(lo.id)));
      if(!old&&st.snap.get(lo.id)!==JSON.stringify(lo))continue; /* modifiée ici depuis le dernier envoi : la version locale part au serveur */
      if(canon(lo)===canon(c.out(d))){st.snap.set(lo.id,JSON.stringify(lo));continue}
      const keep={att:loc.att};Object.keys(loc).forEach(k=>delete loc[k]);Object.assign(loc,d);if(keep.att!==undefined)loc.att=keep.att;
      const o=c.out(loc);if(o)st.snap.set(o.id,JSON.stringify(o));ch=true}
    return ch}
  const pendingOf=st=>{try{return(st.c.list()||[]).some(v=>{if(!v||v.id==null)return false;const o=st.c.out(v);if(!o)return false;const j=JSON.stringify(o);return st.snap.get(o.id)!==j&&st.refus.get(o.id)!==j&&!((st.hold&&st.hold.get(o.id)||0)>Date.now())})}catch(e){return false}};
  S.trPending=()=>ALL().some(pendingOf);
  async function ctxId(){const X=await chCtx();if(X.plain)return 0;if(X.err||!X.def)return null;return {id:X.def}}
  S.sol={v:null,t:0,dirty:1,eg:null,busy:false};
  async function pull(){if(!on())return;const X=await ctxId();if(X===null)return;const q=X===0?'':'&church_id='+X.id;let ch=false;
    try{const r=await req('tresorerie.php','a=list'+q);if(r.s===200&&r.j&&Array.isArray(r.j.enregistrements)){const by={};r.j.enregistrements.forEach(e=>{(by[e.k]||(by[e.k]=[])).push(e)});
      for(const k in BYK){if(by[k]&&adopt(S[BYK[k]],by[k]))ch=true}
      const o=(by.O||[])[0];if(o&&o.data){const cur=S.trO.c.out(hold()[0]),sj=S.trO.snap.get('ouverture'),empty=!Object.keys(db.ro||{}).length&&!Object.keys(db.rc||{}).length;
        if((sj&&sj===JSON.stringify(cur))||(!sj&&empty)){const ro=o.data.ro||{},rc=o.data.rc||{};if(canon(ro)!==canon(db.ro||{})||canon(rc)!==canon(db.rc||{})){db.ro=ro;db.rc=rc;ch=true}S.trO.snap.set('ouverture',JSON.stringify(S.trO.c.out(hold()[0])))}}}}catch(e){}
    try{const r=await req('finances.php','a=list'+q);if(r.s===200&&r.j&&Array.isArray(r.j.ecritures)){const E=r.j.ecritures.filter(e=>e.k==='E'),Sx=r.j.ecritures.filter(e=>e.k==='S');if(adopt(S.finE,E))ch=true;if(adopt(S.finS,Sx))ch=true}}catch(e){}
    try{const r=await req('visiteurs.php','a=list'+q);if(r.s===200&&r.j&&Array.isArray(r.j.visiteurs)){db.visiteurs=db.visiteurs||[];if(adopt(S.vis,r.j.visiteurs))ch=true}}catch(e){}
    if(await S.dnPull(X,q))ch=true;
    try{const r=await req('baptemes.php','a=list'+q);if(r.s===200&&r.j&&Array.isArray(r.j.baptemes)){db.bapteme=db.bapteme||[];const byId=new Map(db.bapteme.filter(x=>x&&x.id!=null).map(x=>[String(x.id),x]));
        const tv=v=>{const t=Date.parse(String(v||'').replace(' ','T').replace(/([+-]\d\d)$/,'$1:00'));return isNaN(t)?0:t};
        r.j.baptemes.forEach(b=>{if(!b||!b.data||b.data.id==null)return;const loc=byId.get(String(b.data.id));
          if(!loc){db.bapteme.push(Object.assign({},b.data));ch=true;return}
          /* fiche déjà ici : le serveur l'emporte seulement si elle a été modifiée ailleurs APRÈS notre dernier envoi réussi et qu'aucun envoi n'est en échec ; les champs propres à cet écran (certificat, historique) sont conservés */
          if(loc.srvAt&&!loc.srvErr&&tv(b.v)>loc.srvAt+5000){const before=canon(loc);Object.assign(loc,b.data);loc.srvAt=Date.now();if(canon(loc)!==before)ch=true}})}}catch(e){}
    if(ch){try{save()}catch(e){}try{if(typeof window.__trRedraw==='function')window.__trRedraw()}catch(e){}}
    S.sol.dirty=1}
  async function soldes(){if(S.sol.busy||!on())return;S.sol.busy=true;try{const X=await ctxId();if(X===null)return;const q=X===0?'':'&church_id='+X.id;const r=await req('tresorerie.php','a=soldes'+q);
      if(r.s===200&&r.j&&r.j.soldes){const eg=(typeof curEgl==='function'?curEgl():'');S.sol.v=r.j.soldes;S.sol.dep=r.j.departements||{};S.sol.wf=r.j.caisses_dep||{};S.sol.chor=r.j.chorales||{};S.sol.t=Date.now();S.sol.eg=eg;S.sol.dirty=0}}catch(e){}finally{S.sol.busy=false}}
  /* Solde donné par le serveur : seulement si tout a été envoyé (sinon l'écran calcule provisoirement, le temps de l'envoi) */
  window.__srvSolde=(dev,acc)=>{try{if(!on()||!S.sol.v||S.trPending()||Date.now()-S.sol.t>180000)return null;if(S.sol.eg!==(typeof curEgl==='function'?curEgl():''))return null;const x=S.sol.v[dev];return x&&x[acc]!=null?+x[acc]:null}catch(e){return null}};
  const nzc=x=>String(x==null?'':x).toLowerCase().trim().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');
  const fresh=()=>{try{return on()&&S.sol.v&&!S.trPending()&&Date.now()-S.sol.t<=180000&&S.sol.eg===(typeof curEgl==='function'?curEgl():'')}catch(e){return false}};
  window.__srvDep=(k,dev)=>{try{if(!fresh()||!Object.keys(S.sol.dep||{}).length)return null;const x=S.sol.dep[k];return x&&x[dev]!=null?+x[dev]:0}catch(e){return null}};
  window.__srvDepFin=(k,dev)=>{try{if(!fresh()||!Object.keys(S.sol.wf||{}).length)return null;const x=S.sol.wf[k];return x&&x[dev]!=null?+x[dev]:0}catch(e){return null}};
  window.__srvChor=(n,dev)=>{try{if(!fresh()||!Object.keys(S.sol.chor||{}).length)return null;const x=S.sol.chor[nzc(n)];return x&&x[dev]!=null?+x[dev]:0}catch(e){return null}};
  const ab0=window.accountBal;if(typeof ab0==='function'&&!ab0.__sv){window.accountBal=function(dev,acc){const v=window.__srvSolde(dev,acc);return v!=null?v:ab0.apply(this,arguments)};window.accountBal.__sv=1}
  /* V1.91 : « magasin de données » serveur — inventaires des biens, plans fédération, besoins, documents/courriers du secrétariat, archives (membres, biens), demandes de statut, transferts de membres, rapports, budget, ClerPay.
     Même principe que les autres : la copie du serveur fait foi pour toute fiche non modifiée ici ; fiche modifiée ici → envoyée ; suppression constatée → supprimée aussi sur le serveur. */
  const DN={};let dnReady=false;
  const dnA=(nom,coll,arr,o)=>{DN[coll]=mk(Object.assign({nom,file:'donnees',fn:'__dnNone',list:arr,out:v=>Object.assign({},v,{id:String(v.id)}),delKey:()=>null,has:()=>false,sid:x=>String(x),arr,coll,track:true,body:{coll},
    back:d=>d&&d.id!=null?Object.assign({},d,{id:String(d.id)}):null,same:(x,d)=>String(x.id)===String(d.id)},o));return DN[coll]};
  const ar=k=>()=>{if(!Array.isArray(db[k]))db[k]=[];return db[k]};
  dnA('Inventaire des biens','biens',ar('biens'));dnA('Plans fédération','plansFed',ar('plansFed'));dnA('Archives des biens','archivesBiens',ar('archivesBiens'));
  /* « besoins », « corr » et les documents marqués « dep » circulent déjà par le relais (inter-églises) : on ne les double pas ici */dnA('Documents du secrétariat','docs',ar('docs'),{list:()=>(Array.isArray(db.docs)?db.docs:[]).filter(x=>x&&!x.dep),back:d=>d&&d.id!=null&&!d.dep?Object.assign({},d,{id:String(d.id)}):null});
  dnA('Archives des membres','archivesMembres',ar('archivesMembres'));dnA('Demandes de statut (radiation, censure…)','statutDemandes',ar('statutDemandes'));
  dnA('Transferts de membres','transfertsMembres',()=>(db.transferts=db.transferts||[]),{list:()=>(db.transferts||[]).filter(t=>t&&t.memberId),back:d=>d&&d.id!=null&&d.memberId?Object.assign({},d,{id:String(d.id)}):null});
  [['Anciens d\'église','anciens'],['Suivi des anciens','ancMsgs'],['Comité d\'église','comite'],['Diffusions du comité','comDiff'],['Numéros de membres','numeros'],['Cartes de membre imprimées','cardPrints'],['Visites pastorales','visitesPast'],['Fiches dîmes et offrandes (FDO)','fdoFiches'],['Passations de service','passations'],['Problèmes signalés','problemes']].forEach(x=>dnA(x[0],x[1],ar(x[1])));
  [['Événements','ev50'],['Suivi pastoral — demandes','pastoral50'],['Suivi pastoral — visites','vis50'],['Suivi pastoral — parcours','parc50'],['Talents des membres','tal50'],['Contacts externes (secrétariat)','contactsExt'],['Courrier externe (secrétariat)','courrierExt'],['Bordereaux (secrétariat)','bordereaux'],['Rapports financiers conservés','rapportsFin'],['Archives trésorerie (copies)','archTreso'],['Archives des membres (retirés)','archMembres'],['Archives des comptes','archUsers'],['Alertes de sécurité','secAlerts'],['Candidats au baptême','baptCand'],['Cérémonies de baptême','baptCer'],['Affectations','affect']].forEach(x=>dnA(x[0],x[1],ar(x[1])));
  /* V1.95 — École du Sabbat : classes, visiteurs et suivi quotidien (db.ecole.*) enregistrés sur le serveur. Cotisations et transferts d'argent restent sur la trésorerie serveur (X/Y). */
  const arE=k=>()=>{const e=(db.ecole=db.ecole||{});if(!Array.isArray(e[k]))e[k]=[];return e[k]};
  [['École du Sabbat — classes','ecoClasses','classes'],['École du Sabbat — visiteurs','ecoVisiteurs','visiteurs'],['École du Sabbat — suivi quotidien','ecoRapports','rapportsClasses']].forEach(x=>dnA(x[0],x[1],arE(x[2])));
  /* V1.95 — registre des cultes (db.cultes) : alimente Statistiques secrétariat et l'analyse des cultes */
  dnA('Registre des cultes','cultes',ar('cultes'));
  /* V1.96 — Musique : chorales, choristes, présences, patrimoine, PV, courrier, discipline (db.chor, db.chorale.*) sur le serveur. Caisse des chorales : déjà sur la trésorerie serveur (F/G/H). */
  dnA('Musique — chorales','musChoeurs',ar('chor'));
  [['choristes','choChoristes','Choristes'],['presences','choPresences','Présences chorale'],['patrimoine','choPatrimoine','Patrimoine chorale'],['pv','choPv','PV chorale'],['courrier','choCourrier','Courrier chorale'],['discipline','choDiscipline','Discipline chorale'],['list','choList','Chorales (espaces)']].forEach(x=>dnA(x[2],x[1],()=>{const c=(db.chorale=db.chorale||{});if(!Array.isArray(c[x[0]]))c[x[0]]=[];return c[x[0]]}));
  /* collections « dictionnaire » (clé = église, utilisateur…) : une fiche serveur par clé */
  const slug=k=>{const t=String(k||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40);let h=5381;for(const ch of String(k||''))h=((h<<5)+h+ch.charCodeAt(0))>>>0;return 'k_'+(t||'x')+'_'+h.toString(36)};
  const dnM=(nom,coll,key,egk)=>{const get=()=>{const o=db[key];return o&&typeof o==='object'&&!Array.isArray(o)?o:null};
    const st=dnA(nom,coll,()=>{const o=get();return o?Object.keys(o).filter(k=>o[k]&&typeof o[k]==='object'&&Object.keys(o[k]).length).map(k=>({id:slug(k),k,v:o[k]})):[]},{track:false,gate:()=>dnReady,out:v=>egk?{id:v.id,k:v.k,v:v.v,egl:v.k}:{id:v.id,k:v.k,v:v.v},back:d=>d&&d.k?{id:slug(d.k),k:d.k,v:d.v}:null});st.map={get,key};return st};
  /* V1.98 — Gestion des cultes (db.gcultes.*) : programmes, responsables, leçons, École du Sabbat (mission), présences (lues par Statistiques secrétariat), musique, groupes, répétitions, annonces, collectes, suivi, logistique, paramètres, modèles. Suppressions = drapeau « del » (propagé). */
  ['events','prog','resp','lecons','esMon','pres','musique','groupes','repet','annonces','collectes','suivi','logist','params','modeles'].forEach(k=>dnA('Gestion des cultes — '+k,'gc_'+k,()=>{const g=(db.gcultes&&typeof db.gcultes==='object'&&!Array.isArray(db.gcultes))?db.gcultes:(db.gcultes={});if(!Array.isArray(g[k]))g[k]=[];return g[k]},{list:()=>{const g=db.gcultes;return g&&Array.isArray(g[k])?g[k].filter(x=>x&&x.id!=null):[]}}));
  /* V1.98 — Historique des actions (db.logs) et archives du journal (db.logArch) : journal serveur en AJOUT SEUL (jamais modifié ni effacé). Sans droit « Historique », on ne reçoit que ses propres lignes. */
  (function(){const C=new WeakMap();const hh=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;return h.toString(36)};
    const hid=(t,u,r,a)=>'h'+hh(String(t)+'|'+String(u)+'|'+String(r)+'|'+String(a));
    const pT=t=>{const m=String(t||'').match(/(\d+)\/(\d+)\/(\d+)/);return m?new Date(+m[3],m[2]-1,+m[1]).getTime():0};
    const rec=(o,ar)=>{let c=C.get(o);if(!c){c=ar?{id:hid(o[0],o[1],o[2],o[3]),t:o[0],u:o[1],r:o[2],a:o[3],d:'',ts:0,ar:1}:{id:hid(o.t,o.u,o.r,o.a),t:o.t,u:o.u,r:o.r,a:o.a,d:o.d||'',ts:o.ts||0};C.set(o,c)}return c};
    const list=()=>{const o=[],vu=new Set(),add=x=>{if(!vu.has(x.id)){vu.add(x.id);o.push(x)}};for(const l of (db.logs||[]))if(l&&l.a)add(rec(l));for(const a of (db.logArch||[]))if(Array.isArray(a)&&a[3])add(rec(a,1));return o};
    dnA('Historique des actions','histo',()=>(db.logs=db.logs||[]),{list,track:false,gate:()=>dnReady,out:v=>v,back:d=>d&&d.id&&d.a?{id:String(d.id),t:d.t,u:d.u,r:d.r,a:d.a,d:d.d||'',ts:+d.ts||0,ar:d.ar?1:0}:null,
      adoptX:(st,recs)=>{let ch=false;db.logs=db.logs||[];db.logArch=db.logArch||[];const have=new Set(list().map(x=>x.id));
        for(const r of recs){const d=st.c.back(r.data||{});if(!d||have.has(d.id))continue;have.add(d.id);const ts=d.ts||pT(d.t);
          if(d.ar||(ts&&Date.now()-ts>30*864e5))db.logArch.push([d.t,d.u,d.r,d.a]);else db.logs.push({ts:ts||Date.now(),t:d.t,u:d.u,r:d.r,a:d.a,d:d.d||''});
          st.snap.set(d.id,JSON.stringify(st.c.out(d)));ch=true}
        if(ch){db.logs.sort((x,y)=>(y.ts||0)-(x.ts||0));if(db.logs.length>1500){const ov=db.logs.splice(1500);db.logArch.push(...ov.map(l=>[l.t,l.u,l.r,l.a]))}}
        return ch}})})();
  /* V1.98 — J.A. (clubs & classes) : membres, clubs, corbeille, journal de progression, présences et réglages enregistrés sur le serveur. Les fiches supprimées vont dans la corbeille J.A. (elle-même enregistrée) : restauration possible depuis n'importe quel appareil. */
  dnA('J.A. — membres des clubs','jaMembres',ar('jaClubs'));dnA('J.A. — clubs','jaClubDefs',ar('jaClubDefs'));dnA('J.A. — corbeille','jaTrash',ar('jaTrash'));
  const arJ=k=>()=>{const j=(db.ja46=db.ja46||{});if(!Array.isArray(j[k]))j[k]=[];return j[k]};
  dnA('J.A. — journal de progression','jaLog',arJ('log'),{track:false,list:()=>{const j=db.ja46;return j&&Array.isArray(j.log)?j.log.filter(x=>x&&x.id!=null):[]}});dnA('J.A. — présences','jaPres',arJ('pres'),{list:()=>{const j=db.ja46;return j&&Array.isArray(j.pres)?j.pres.filter(x=>x&&x.id!=null):[]}});
  dnM('Programme de la semaine','progSem','progSem',1);dnM('Programme du Pasteur','progPas','progPas',1);dnM('Message du Pasteur','pasMsg','pasMsg',1);dnM('Contenu du site public','pub','pub',1);dnM('Droits du module baptême','baptDroits','baptDroits');
  function adoptMap(st,recs){let ch=false;const g=st.map;let o=g.get();for(const r of recs){const d=st.c.back(r.data||{});if(!d)continue;if(!o){o=db[g.key]={}}
      const loc=o[d.k],cur=loc&&typeof loc==='object'?JSON.stringify(st.c.out({id:d.id,k:d.k,v:loc})):null,sj=st.snap.get(d.id);
      if(loc&&sj!==cur)continue;/* modifié ici depuis le dernier envoi : la version locale part au serveur */
      if(loc&&canon(loc)===canon(d.v)){st.snap.set(d.id,cur);continue}
      o[d.k]=d.v;st.snap.set(d.id,JSON.stringify(st.c.out({id:d.id,k:d.k,v:d.v})));ch=true}
    return ch}
  dnA('Historique des rapports','rapHist',ar('rapHist'));dnA('Rapports GCV','gcvRapports',ar('gcvRapports'));
  const blank=(o,ks)=>!o||typeof o!=='object'||ks.every(k=>!o[k]||(Array.isArray(o[k])?!o[k].length:!Object.keys(o[k]).length));
  const dnS=(nom,coll,get,ks,sw,apply)=>{const st=dnA(nom,coll,()=>{const d=get();return d?[{id:'main',egl:(typeof curEgl==='function'?curEgl():'')||(db.eg&&db.eg.nom)||'',data:d}]:[]},{track:false,gate:()=>dnReady,
    out:v=>({id:'main',egl:v.egl,data:v.data}),back:d=>d&&d.data?{id:'main',data:d.data}:null});st.single={get,ks,coll,sw:sw||coll==='finlock',apply};return st};
  dnS('Subsides ClerPay','clerpay',()=>db.clerpay&&typeof db.clerpay==='object'?db.clerpay:null,['serv','grades','cycles','audit','adv','docs']);
  dnS('Budget et suivi financier','budget',()=>db.budget&&typeof db.budget==='object'?db.budget:null,['lignes','derog']);
  function adoptSingle(st,rec){const g=st.single,loc=g.get(),d=rec&&rec.data;if(!d||typeof d!=='object')return false;const cur=st.c.out({id:'main',egl:(st.c.list()[0]||{}).egl||'',data:loc||{}}),cj=JSON.stringify(cur),sj=st.snap.get('main');
    const same=sj&&sj===cj,empty=g.sw||blank(loc,g.ks);
    if(!(same||(!sj&&empty)))return false;if(canon(loc||{})===canon(d)){st.snap.set('main',cj);return false}
    if(g.apply){g.apply(d);st.snap.set('main',JSON.stringify(st.c.out({id:'main',egl:(st.c.list()[0]||{}).egl||'',data:g.get()||{}})));return true}
    const t=g.coll==='clerpay'?(db.clerpay=db.clerpay||{}):g.coll==='finlock'?((db.set=db.set||{}).v51fin=db.set.v51fin||{}):(db.budget=db.budget||{});Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,d);const o=st.c.out({id:'main',egl:(st.c.list()[0]||{}).egl||'',data:t});st.snap.set('main',JSON.stringify(o));return true}
  dnA('Groupes GCV','gcv',ar('gcv'));
  dnS('À propos (texte)','apropos',()=>db.apropos&&typeof db.apropos==='object'?db.apropos:null,['texte'],1,d=>{db.apropos=d});
  dnS('J.A. — réglages (âge, passage)','jaCfg',()=>db.ja46&&db.ja46.cfg&&typeof db.ja46.cfg==='object'?db.ja46.cfg:null,['mode','passage'],1,d=>{(db.ja46=db.ja46||{}).cfg=d});
  /* V1.100 — Ministères & Départements : départements, activités, Ministère Personnel, sorties/événements de départements (par église) + listes du système (départements et fédérations ajoutés/retirés : communes à toutes les églises ; seuls les comptes autorisés les envoient, tous les reçoivent). */
  dnA('Départements','depts',ar('depts'));dnA('Activités des départements','acts',ar('acts'));dnA('Ministère Personnel — programmes','minperso',ar('minperso'));dnA('Sorties et événements de départements','depEv',ar('depEv'));
  (function(){const okSup=()=>dnReady&&!!((me&&me.sup)||(S.user&&S.user.super));
    const strList=(nom,coll,key,gate)=>dnA(nom,coll,ar(key),{gate,list:()=>(Array.isArray(db[key])?db[key]:[]).filter(x=>typeof x==='string'&&x).map(n=>({id:slug(n),nom:n})),
      back:d=>d&&d.nom?{id:slug(d.nom),nom:String(d.nom)}:null,
      adoptX:(st,recs)=>{let ch=false;const A=ar(key)();for(const r of recs){const d=st.c.back(r.data||{});if(!d)continue;if(!A.some(x=>slug(x)===d.id)){A.push(d.nom);ch=true}st.snap.set(d.id,JSON.stringify(st.c.out(d)))}return ch},
      goneX:(st,id)=>{const A=ar(key)(),n=A.length;db[key]=A.filter(x=>slug(x)!==id);st.snap.delete(id);if(st.seen)st.seen.delete(id);return db[key].length!==n}});
    strList('Départements retirés du système','deptSup','deptSup',okSup);strList('Fédérations / unions retirées','entSup','entSup',okSup);
    dnA('Départements ajoutés au système','deptCustom',ar('deptCustom'),{gate:okSup,out:v=>Object.assign({},v,{id:String(v.key)}),back:d=>d&&d.key?Object.assign({},d,{id:String(d.key)}):null,same:(x,d)=>String(x.key)===String(d.key!=null?d.key:d.id)});
    dnA('Fédérations / unions du système','entites',ar('entites'),{gate:okSup});})();
  dnS('Numérotation des membres','numCfg',()=>db.numCfg&&typeof db.numCfg==='object'?db.numCfg:null,['prefix'],1,d=>{db.numCfg=d});
  dnS('Autorisation d\'impression des cartes','cardAuth',()=>db.cardAuth&&typeof db.cardAuth==='object'?db.cardAuth:null,['sec'],1,d=>{db.cardAuth=d});
  /* V1.102 — Paramètres visibles de l'église (logo, message, thème d'église, modèles de certificats, indicatif…) et fiche de l'église (fédération, union, monnaies, adresse). JAMAIS synchronisés : serveur TURN (identifiants), dates de dernière sauvegarde, drapeaux de migration, préférences d'affichage personnelles. */
  (function(){const WS=['logo','msg','priv','certLogo','certModels','audioDl','cc','cc46','theme'],WE=['federation','fed','union','monnaies','adresse','ville'];
    dnS('Paramètres de l\'église','setEglise',()=>{const o={set:{},eg:{}};let n=0;const S=db.set||{},E=db.eg||{};let DF={};try{DF=dflt().set||{}}catch(e){}WS.forEach(k=>{if(S[k]!=null&&S[k]!==''&&JSON.stringify(S[k])!==JSON.stringify(DF[k])){o.set[k]=S[k];n++}});WE.forEach(k=>{if(E[k]!=null&&E[k]!==''){o.eg[k]=E[k];n++}});return n?o:null},['set','eg'],0,d=>{db.set=db.set||{};db.eg=db.eg||{};const a=d&&d.set||{},b=d&&d.eg||{};WS.forEach(k=>{if(a[k]!==undefined)db.set[k]=a[k]});WE.forEach(k=>{if(b[k]!==undefined)db.eg[k]=b[k]})});
    DN.setEglise.c.gate=()=>dnReady&&!!me&&((me.role==='admin'||GL(['params'],'edit'))||!!(S&&S.user&&S.user.super));})();
  /* V1.102 — Menu Développement : activités, archives et transferts enregistrés sur le serveur (par église, droit « developpement »). */
  (function(){const dv=k=>()=>{const d=(db.developpement=db.developpement||{});return Array.isArray(d[k])?d[k]:(d[k]=[])};
    dnA('Développement — activités','devAct',dv('activites'),{gate:()=>dnReady});dnA('Développement — archives','devArch',dv('archives'),{gate:()=>dnReady});dnA('Développement — transferts','devTransf',dv('transferts'),{gate:()=>dnReady})})();
  /* V1.102 — Appareils UCO : registre central (administrateur). Un appareil révoqué par l'administration disparaît de tous ses appareils. */
  dnA('Appareils UCO','ucoDevices',ar('ucoDevices'),{gate:()=>dnReady});
  /* V1.102 — Corbeille de l'Administration (db.trash) : chaque suppression gardée ici est aussi enregistrée → restauration possible depuis un autre appareil. Les membres (corbeille serveur dédiée) et les entrées > 300 Ko restent locaux. */
  (function(){const tid=t=>{if(!t||typeof t!=='object')return null;if(t.id==null||t.id===''){const r=t.r||{};const b=r.id!=null?r.id:JSON.stringify(r).length+'_'+String(t.t||'');t.id='tr_'+String(t.c||'x')+'_'+String(b)+(r.id!=null?'_'+String(t.t||'').replace(/[^0-9]/g,''):'')}return t};
    const okT=t=>{try{return t&&t.c&&t.c!=='membres'&&t.r&&JSON.stringify(t).length<300000}catch(e){return false}};
    dnA('Corbeille (Administration)','trash',()=>(db.trash=db.trash||[]),{list:()=>(db.trash||[]).filter(t=>okT(t)&&tid(t)),gate:()=>dnReady});})();
  dnS('Clé des cartes de membre (QR)','qrKey',()=>db.qrKey?{k:String(db.qrKey)}:null,['k'],1,d=>{if(d&&d.k)db.qrKey=String(d.k)});
  dnS('Verrouillage financier (configuration)','finlock',()=>{db.set=db.set||{};return db.set.v51fin&&typeof db.set.v51fin==='object'?db.set.v51fin:null},['roles']);
  DN.finlock.c.gate=()=>dnReady&&!!(me&&me.role==='admin'&&db.set&&db.set.v51fin&&db.set.v51fin.srv);
  S.dn={now:null,ref:null,q:null};
  async function pullDn(X,q){let ch=false;try{
    const full=S.dn.ref!==db||S.dn.q!==q||!S.dn.now;const since=full?'':'&since='+encodeURIComponent(new Date(Date.parse(S.dn.now)-3000).toISOString());
    const r=await req('donnees.php','a=list_all'+q+since);if(!(r.s===200&&r.j&&Array.isArray(r.j.enregistrements))){S.dnErr={s:r.s,m:(r.j&&(r.j.error||r.j.message))||'',t:Date.now()};return false}S.dnErr=null;
    const by={};r.j.enregistrements.forEach(e=>{(by[e.coll]||(by[e.coll]=[])).push(e);if(X&&X.id&&e.id!=null)S.bpCh['donnees:'+e.coll+'/'+e.id]=X.id});
    /* V1.98 : suppressions faites sur un autre appareil → appliquées ici si la fiche n'a pas été modifiée depuis (sinon la version locale est conservée et renvoyée) */
    for(const g of (r.j.supprimes||[])){const st=DN[g.coll];if(!st||st.single||st.map)continue;if(st.c.goneX){try{if(st.c.goneX(st,String(g.id)))ch=true}catch(e){}continue}if(st.c.adoptX)continue;try{const A=st.c.arr(),id=String(g.id),i=A.findIndex(x=>x&&st.c.same(x,{id}));
      if(i>=0){const o=st.c.out(A[i]),j=o&&JSON.stringify(o);if(j&&st.snap.get(String(o.id))===j){A.splice(i,1);ch=true}}
      st.snap.delete(id);if(st.seen)st.seen.delete(id)}catch(e){}}
    for(const k in DN){const st=DN[k];if(!by[k])continue;if(st.single){if(adoptSingle(st,by[k][0]))ch=true}else if(st.c&&st.c.adoptX){if(st.c.adoptX(st,by[k]))ch=true}else if(st.map){if(adoptMap(st,by[k].map(e=>({data:e.data}))))ch=true}else if(adopt(st,by[k].map(e=>({data:e.data}))))ch=true}
    S.dn={now:r.j.now||S.dn.now,ref:db,q};dnReady=true}catch(e){S.dnErr={s:0,m:String(e&&e.message||e),t:Date.now()}}
    try{if(me&&me.role!=='admin'){const r=await req('finlock.php','a=status'+q);if(r.s===200&&r.j&&r.j.config&&typeof r.j.config==='object'){db.set=db.set||{};if(canon(db.set.v51fin||{})!==canon(r.j.config)){db.set.v51fin=r.j.config;ch=true}}}}catch(e){}
    return ch}
  S.dnPull=pullDn;S.dnStores=DN;S.dnWait=()=>{try{return !!on()&&!dnReady}catch(e){return false}};/* V1.99 : vrai tant que la première synchronisation des données n'est pas faite */
  S.trPull=pull;S.trSoldes=soldes;S.req=req;S.chCtx=chCtx;
  S.setTok=setTok;S.localUser=localUser;S.utok=utok;/* V1.105 : « connecté en tant que » */
  setInterval(()=>{try{if(!on())return;if(!S.trPending()&&(S.sol.dirty||Date.now()-S.sol.t>20000))soldes()}catch(e){}},3000);
  /* églises du serveur : ajoutées à la liste déroulante de l'en-tête (appareil neuf, données locales vides) */
  S.chMaj=function(){try{const sel=document.querySelector('header select[onchange^="setAdmEgl"]');if(!sel||typeof knownEglises!=='function')return;const have=new Set([...sel.options].map(o=>o.value));knownEglises().forEach(n=>{if(n&&!have.has(n)){const o=document.createElement('option');o.value=n;o.textContent=n;sel.appendChild(o)}})}catch(e){}};
  setInterval(()=>{try{S.chMaj()}catch(e){}},4000);
  setInterval(()=>{try{if(on()&&!S.trPending())pull()}catch(e){}},45000);
  let n0=0;const bt=setInterval(()=>{if(on()){clearInterval(bt);setTimeout(()=>pull().then(soldes),1500)}else if(++n0>120)clearInterval(bt)},1000)})();
/* V1.87 : Écouter les enseignements ↔ serveur. Publication (admin / superadmin) : fiche + fichiers (audio, PDF, HTML, APK ; 100 Mo max) envoyés au serveur ; écoute publique, téléchargement seulement si l'administrateur l'autorise ; avis du public. La copie du navigateur est conservée. */
(function(){const ST={list:[],sig:'',t:0,busy:false};window.__ensRemote=ST;const MAXF=104857600,DOCX=/\.(pdf|html?|apk)$/i;
  const base=()=>{try{return acfg().base}catch(e){return ''}};const fu=(pid,dl)=>base()+'enseignements.php?a=file&pid='+pid+(dl?'&dl=1':'');
  const canPub=()=>{try{return mode()&&!!utok()&&!!me&&(me.role==='admin'||GL(['enseign'],'add'))&&canAct('enseign','add')}catch(e){return false}};
  const ico={audio:'🎵',pdf:'📕',html:'🌐',apk:'📱'},lab={audio:'Audio',pdf:'PDF',html:'Page HTML',apk:'Application (APK)'};
  const sz=n=>n>1048576?(n/1048576).toFixed(1)+' Mo':Math.max(1,Math.round(n/1024))+' Ko';
  function rem(o){const au=(o.files||[]).find(f=>f.kind==='audio');const v={};let i=0;['joie','emotion','bon','mauvais'].forEach(k=>{let n=o.votes[k]||0;if(o.mine&&o.mine.k===k)n--;for(let j=0;j<n;j++)v['x'+(i++)]={k,nom:'Visiteur',ts:0}});if(o.mine&&o.mine.k)v[ensUid()]={k:o.mine.k,nom:'Vous',ts:1};
    return{id:'srv_'+o.church_id+'_'+o.id,rid:o.id,rsid:o.sid,rcid:o.church_id,remote:1,egl:o.egl,cat:o.cat,titre:o.titre,anim:o.anim,date:o.date,nom:o.nom||(au&&au.name)||'',yt:o.yt,url:au?fu(au.pid):(o.url||''),dlOk:o.dlOk,dl:(o.files||[]).reduce((t,f)=>t+f.dl,0),files:o.files||[],avis:o.avis||[],mine:o.mine,votes:v,par:o.par,ts:Date.parse(o.date)||0}}
  const nz=x=>{try{return ensNorm(x)}catch(e){return String(x||'').toLowerCase()}};
  function merge(){if(!Array.isArray(db.ens))return;db.ens=db.ens.filter(x=>!x.remote);const loc=new Map(db.ens.map(x=>[x.id,x]));
    for(const o of ST.list){const l=loc.get(o.id);if(l&&nz(l.egl)===nz(o.egl)){l.rsid=o.sid;l.rcid=o.church_id;l.files=o.files;l.avis=o.avis;l.srvMine=o.mine;continue}db.ens.push(rem(o))}}
  const sy0=window.ensSync;window.ensSync=function(){const r=sy0.apply(this,arguments);try{merge()}catch(e){}return r};
  async function fetchList(force){if(ST.busy||!mode())return;if(!force&&Date.now()-ST.t<8000)return;ST.busy=true;ST.t=Date.now();try{const r=await req('enseignements.php','a=list&voter='+encodeURIComponent(ensUid()));if(r.s===200&&r.j&&Array.isArray(r.j.enseignements)){const sig=JSON.stringify(r.j.enseignements.map(o=>[o.sid,o.titre,o.dlOk,o.files.map(f=>f.pid+f.dl),o.votes,(o.avis||[]).length,o.mine]));ST.list=r.j.enseignements;if(sig!==ST.sig){ST.sig=sig;redraw()}}}catch(e){}finally{ST.busy=false}}
  function redraw(){try{const m=$('main');if(me&&m&&/Écouter les enseignements/.test((m.innerText||'').slice(0,300))&&!document.querySelector('#f_pb'))return ensRe();if(!me&&window._pc&&$('root')&&/Tous les enseignements|Enseignement|Rien de publié/.test(($('root').innerText||'').slice(0,400)))pubCat(window._pc.eg,window._pc.k)}catch(e){}}
  const v0=window.ensView;window.ensView=function(){const h=v0.apply(this,arguments);setTimeout(()=>fetchList(),60);return h};
  const pc0=window.pubCat;window.pubCat=function(){const r=pc0.apply(this,arguments);setTimeout(()=>fetchList(),60);return r};
  S.ensFetch=fetchList;
  /* --- affichage : fichiers, avis, envoi manuel --- */
  const rw0=window.ensRow;window.ensRow=function(e){let h=rw0.apply(this,arguments);let X='';
    (e.files||[]).filter(f=>f.kind!=='audio').forEach(f=>{const ok=e.dlOk!==false||(me&&(me.role==='admin'||GL(['enseign'],'edit')));X+=`<div style="margin:4px 0"><small>${ico[f.kind]||'📎'} <b>${esc(lab[f.kind]||f.kind)}</b> — ${esc(f.name)} (${sz(f.size)})</small><br>`+(f.kind!=='apk'?`<a class=chip href="${esc(fu(f.pid))}" target=_blank rel=noopener>👁 Ouvrir</a> `:'')+(ok?`<a class=chip href="${esc(fu(f.pid,1))}" download>⬇ Télécharger</a>`:`<small class=mut>🔒 téléchargement non autorisé</small>`)+`</div>`});
    if(canPub()&&!e.remote&&!e.rsid&&(e.aid||e.data||e.url||e.yt||true))X+=`<div style="margin:4px 0"><button onclick="ensPushNow('${e.id}')" title="Envoyer cet enseignement et son fichier au serveur">☁ Envoyer au serveur</button>${e.srvErr?` <small class=err>${esc(e.srvErr)}</small>`:''}</div>`;
    const av=(e.avis||[]).slice(-3);if(e.rsid||e.remote){X+=`<div style="margin:4px 0;border-top:1px dashed #ccc;padding-top:4px"><button onclick="ensAvis('${e.id}')">💬 Laisser un avis</button>`+av.map(a=>`<div><small><b>${esc(a.nom)}</b> : ${esc(a.txt)}${me&&(me.role==='admin'||GL(['enseign'],'delete'))?` <a href="#" onclick="ensAvisDel(${a.id});return false" title="Supprimer cet avis">🗑</a>`:''}</small></div>`).join('')+`</div>`}
    return X?h.replace('<div style="margin-top:4px">',X+'<div style="margin-top:4px">'):h};
  /* --- téléchargement d'un enseignement venant du serveur --- */
  const dl0=window.ensDl;window.ensDl=function(id){ensSync();const e=db.ens.find(x=>x.id===id);if(e&&e.remote){const au=(e.files||[]).find(f=>f.kind==='audio');if(!au)return toast('⚠️','Aucun fichier audio à télécharger','',()=>{});if(e.dlOk===false&&!(me&&(me.role==='admin'||GL(['enseign'],'edit'))))return toast('🔒','Téléchargement non autorisé','',()=>{});const a=document.createElement('a');a.href=fu(au.pid,1);a.download=e.nom||'enseignement';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>fetchList(true),1500);return}return dl0.apply(this,arguments)};
  /* --- envoi au serveur --- */
  const meta=e=>({id:e.rid||e.id,egl:e.egl,cat:e.cat,titre:e.titre,anim:e.anim,date:e.date,nom:e.nom,url:e.url&&!/enseignements\.php/.test(e.url)?e.url:'',yt:e.yt,dlOk:e.dlOk!==false,par:e.par});
  async function upload(e,blob,name){const c=acfg();const cid=e.rcid||await S.churchFor(e.egl);const q='&tid='+encodeURIComponent(e.rid||e.id)+'&name='+encodeURIComponent(name)+(cid?'&church_id='+cid:'');const h={'Authorization':'Bearer '+c.token,'Content-Type':'application/octet-stream'};const t=utok();if(t)h['X-User-Token']=t.t;
    let r;try{r=await fetch(c.base+'enseignements.php?a=upload'+q,{method:'POST',headers:h,body:blob})}catch(x){throw new Error('Serveur injoignable.')}const j=await r.json().catch(()=>({}));if(!r.ok||j.ok===false)throw new Error(j.error||('Erreur '+r.status));return j}
  async function pushAll(e,aud,doc,drop){const m=meta(e);const body={record:m};if(e.rcid)body.church_id=e.rcid;await GS.srvApi('enseignements','save',body);
    for(const f of drop||[]){try{await GS.srvApi('enseignements','delfile',{pid:f.pid})}catch(x){}}
    if(aud)await upload(e,aud.blob,aud.name);if(doc)await upload(e,doc.blob,doc.name)}
  function warn(e,x){const t=String(x&&x.message||x);try{ensSync();const l=db.ens.find(y=>y.id===e.id&&!y.remote);if(l){l.srvErr=t.slice(0,160);save()}}catch(z){}msg('⚠ Enseignement enregistré dans CE NAVIGATEUR mais PAS (entièrement) sur le serveur.\nMotif : '+t.slice(0,260)+'\nVous pourrez le renvoyer avec le bouton « ☁ Envoyer au serveur ».')}
  const sv0=window.ensSave;window.ensSave=async function(){const before=new Set((db.ens||[]).map(x=>x.id)),D=ensD,doc=window._ensDoc,eid=window._ensEdit;const r=await sv0.apply(this,arguments);
    try{ensSync();const e=eid?db.ens.find(x=>x.id===eid):db.ens.find(x=>!before.has(x.id)&&!x.remote);if(e&&canPub()&&(!eid||ensD===null)){window._ensDoc=null;const drop=D&&D.blob?(e.files||[]).filter(f=>f.kind==='audio'):[];try{await pushAll(e,D&&D.blob?{blob:D.blob,name:D.nom||e.nom||'audio.mp3'}:null,doc,drop);try{delete e.srvErr}catch(z){}toast('☁','Enseignement envoyé au serveur',e.titre||'',()=>{});fetchList(true)}catch(x){warn(e,x)}}}catch(x){}
    return r};
  window.ensPushNow=async function(id){ensSync();const e=db.ens.find(x=>x.id===id);if(!e)return;try{let aud=null;if(e.aid){const bl=await ensGet(e.aid);if(bl)aud={blob:ensFixBlob(bl,e.nom),name:e.nom||'audio.mp3'}}else if(e.data){aud={blob:ensDU2Blob(e.data),name:e.nom||'audio.mp3'}}
      if(aud&&!/\.[A-Za-z0-9]{2,5}$/.test(aud.name))aud.name+='.'+((aud.blob.type||'').split('/')[1]||'mp3').replace(/mpeg/,'mp3');await pushAll(e,aud,null,[]);try{delete e.srvErr;save()}catch(z){}toast('☁','Envoyé au serveur',e.titre||'',()=>{});fetchList(true)}catch(x){warn(e,x)}};
  const del0=window.ensDel;window.ensDel=async function(id){ensSync();const e=db.ens.find(x=>x.id===id);const r=await del0.apply(this,arguments);try{ensSync();if(e&&(e.remote||e.rsid||canPub())&&!db.ens.some(x=>x.id===id)&&mode()&&utok()){try{await GS.srvApi('enseignements','delete',{id:e.rid||e.id,church_id:e.rcid||undefined,egl:e.egl})}catch(x){if(!/introuvable/i.test(String(x.message)))msg('⚠ Supprimé dans ce navigateur mais PAS sur le serveur : '+String(x.message).slice(0,200))}ST.t=0;fetchList(true)}}catch(x){}return r};
  const dt0=window.ensDlToggle;window.ensDlToggle=function(id){const r=dt0.apply(this,arguments);try{ensSync();const e=db.ens.find(x=>x.id===id);if(e&&(e.remote||e.rsid)){const t=ST.list.find(o=>o.id===(e.rid||e.id)&&o.church_id===e.rcid);if(t)t.dlOk=e.dlOk;if(e.remote){const x=ST.list.find(o=>o.sid===e.rsid);if(x)x.dlOk=!(x.dlOk)}GS.srvApi('enseignements','save',{record:meta(e),church_id:e.rcid}).then(()=>fetchList(true)).catch(x=>msg('⚠ Changement non enregistré sur le serveur : '+String(x.message).slice(0,200)))}}catch(x){}return r};
  /* --- impressions et avis --- */
  async function sendVote(e,k,txt,nom){try{await req('enseignements.php','a=vote',{a:'vote',sid:e.rsid,voter:ensUid(),name:nom||(me?me.nom:'Visiteur'),kind:k||'',comment:txt||''});ST.t=0;fetchList(true)}catch(x){fetchList(true)}}
  const vt0=window.ensVote;window.ensVote=function(id,k){ensSync();const e=db.ens.find(x=>x.id===id);const sid=e&&e.rsid;let nk=null,txt='';
    if(sid){const o=ST.list.find(z=>z.sid===sid);if(o){const cur=o.mine&&o.mine.k;txt=o.mine?o.mine.txt:'';if(cur===k){o.votes[k]--;o.mine=txt?{k:'',txt}:null;nk=''}else{if(cur)o.votes[cur]--;o.votes[k]++;o.mine={k,txt};nk=k}}}
    const r=vt0.apply(this,arguments);if(sid&&nk!==null)sendVote(e,nk,txt);return r};
  function modal(html){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px';d.innerHTML='<div style="background:#fff;color:#1b2733;border-radius:14px;padding:18px;max-width:380px;width:100%">'+html+'</div>';document.body.appendChild(d);return d}
  window.ensAvis=function(id){ensSync();const e=db.ens.find(x=>x.id===id);if(!e||!e.rsid)return;const d=modal(`<h3 style="margin:0 0 8px">💬 Votre avis</h3><input id=avN placeholder="Votre nom (facultatif)" maxlength=60 style="width:100%;margin-bottom:6px" value="${esc(me?me.nom:(ls('egl_vnom')||''))}"><textarea id=avT rows=4 maxlength=500 placeholder="Écrivez votre avis, un témoignage, un merci…" style="width:100%"></textarea><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button id=avNo>Annuler</button><button id=avOk class=ok>Envoyer</button></div>`);
    d.querySelector('#avNo').onclick=()=>d.remove();d.querySelector('#avOk').onclick=async()=>{const t=d.querySelector('#avT').value.trim(),n=d.querySelector('#avN').value.trim();if(!t)return;try{if(!me)lset('egl_vnom',n)}catch(x){}const o=ST.list.find(z=>z.sid===e.rsid);d.remove();await sendVote(e,o&&o.mine?o.mine.k:'',t,n);toast('💬','Merci pour votre avis','',()=>{})}};
  window.ensAvisDel=async function(vid){if(!me||(me.role!=='admin'&&!GL(['enseign'],'delete')))return;if(!(await ensAsk('Supprimer cet avis ?')))return;try{await req('enseignements.php','a=delvote',{a:'delvote',id:vid});ST.t=0;fetchList(true)}catch(x){msg('⚠ '+String(x.message).slice(0,200))}};
  /* --- formulaire : document à joindre (PDF, HTML, APK) --- */
  const fm0=window.ensForm;window.ensForm=function(){window._ensDoc=null;const r=fm0.apply(this,arguments);try{const pb=$('f_pb');if(pb&&mode())pb.parentElement.insertAdjacentHTML('beforebegin',`<label>Document à joindre (PDF, page HTML ou application APK)</label><div class=row style="justify-content:flex-start"><button onclick="$('f_doc').click()">📎 Joindre un PDF / HTML / APK</button><input type=file id=f_doc accept=".pdf,.html,.htm,.apk" style="display:none" onchange="ensDocPick(this)"></div><p class=mut style="margin:4px 0"><small>100 Mo maximum. Le fichier est vérifié à l’envoi (un faux fichier est refusé). Les fichiers sont publiés sur le serveur pour tous ; le téléchargement dépend du réglage ci-dessous.</small></p><p id=f_docs class=mut style="margin:6px 0"></p>`)}catch(e){}return r};
  window.ensDocPick=function(el){const f=el.files[0];const st=$('f_docs');if(!f){window._ensDoc=null;return}if(!DOCX.test(f.name)){el.value='';window._ensDoc=null;return st.innerHTML='<span class=err>Type non accepté : choisissez un PDF, une page HTML ou un APK.</span>'}if(f.size>MAXF){el.value='';window._ensDoc=null;return st.innerHTML='<span class=err>Fichier trop lourd (100 Mo maximum).</span>'}if(!f.size){el.value='';window._ensDoc=null;return st.innerHTML='<span class=err>Fichier vide.</span>'}window._ensDoc={blob:f,name:f.name};st.textContent='📎 '+f.name+' ('+sz(f.size)+')'};
})();

/* V1.97 : « Nos Hymnes » ↔ serveur (api/hymnes.php, table hymn_files). Le fichier (APK/HTML, 80 Mo max) est envoyé au serveur dès qu'il est importé,
   puis retrouvé sur tout autre appareil et par le public du site de l'église ; le cache local (ensPut) est conservé : rien n'est retiré. */
(function(){
  const S=window.__srv;if(!S)return;
  const N=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const curE=()=>{try{return curEgl()||''}catch(e){return ''}},isAdm=()=>!!(me&&me.role==='admin');
  const HYM=()=>db.hymnFiles||(db.hymnFiles={}),key=eg=>N(eg||(db.eg&&db.eg.nom)||'');
  const burl=()=>{try{return acfg().base}catch(e){return ''}};
  const furl=pid=>burl()+'hymnes.php?a=file&pid='+pid;
  const hdr=(extra)=>{const c=acfg(),h=Object.assign({'Authorization':'Bearer '+c.token},extra||{});const t=utok();if(t&&t.t)h['X-User-Token']=t.t;return h};
  const canW=()=>!!me&&(isAdm()||canAct('pubcontent','add'));
  async function info(eg){const c=acfg();if(!c.base||!c.token)return null;let r;try{r=await fetch(c.base+'hymnes.php?a=info&egl='+encodeURIComponent(eg||''),{headers:hdr()})}catch(e){return null}if(!r.ok)return null;const j=await r.json().catch(()=>null);return j&&j.ok?j:null}
  async function upload(eg,blob,name){const cid=await S.churchFor(eg);const q='&name='+encodeURIComponent(name)+(cid?'&church_id='+cid:'');
    let r;try{r=await fetch(burl()+'hymnes.php?a=upload'+q,{method:'POST',headers:hdr({'Content-Type':'application/octet-stream'}),body:blob})}catch(x){throw new Error('Serveur injoignable.')}
    const j=await r.json().catch(()=>({}));if(!r.ok||j.ok===false)throw new Error(j.error||('Erreur '+r.status));return j.fichier}
  let busy=false,warned='';
  async function sync(){if(busy||!me||!utok())return;busy=true;try{
    const eg=curE();if(!eg)return;const k=key(eg),m=HYM()[k];
    if(m&&!m.pid&&canW()){let b=null;try{b=await ensGet('hy:'+k)}catch(e){}
      if(b){try{const f=await upload(eg,b,m.nom||'hymnes.'+(m.kind||'html'));if(HYM()[k]===m){m.pid=f.pid;m.sha256=f.sha256;m.size=f.size;m.srv=1;save()}}catch(e){if(warned!==e.message){warned=e.message;try{toast('⚠️','Nos Hymnes : envoi au serveur impossible',e.message,()=>{})}catch(x){}}}}}
    else{const j=await info(eg);if(j){const f=j.fichier,cur=HYM()[k];
      if(f&&(!cur||cur.pid!==f.pid)){HYM()[k]={nom:f.nom,kind:f.kind,size:f.size,date:new Date(f.date+'T00:00').toLocaleDateString('fr-FR'),pid:f.pid,sha256:f.sha256,srv:1};if(cur){try{await ensDelA('hy:'+k)}catch(e){}}save()}
      else if(!f&&cur&&cur.pid&&cur.srv){delete HYM()[k];try{await ensDelA('hy:'+k)}catch(e){}save()}}}
  }catch(e){console.warn('hymnes',e)}finally{busy=false}}
  setInterval(sync,6000);setTimeout(sync,2500);S.hySync=sync;
  /* ouverture : si le fichier n'est pas sur cet appareil, il est lu depuis le serveur (public, sans connexion) */
  const o0=window.hymnOpen;
  window.hymnOpen=async function(eg){const k=key(eg);let m=HYM()[k];
    if(!m){const j=await info(eg);if(j&&j.fichier){const f=j.fichier;HYM()[k]=m={nom:f.nom,kind:f.kind,size:f.size,date:f.date,pid:f.pid,sha256:f.sha256,srv:1}}}
    if(m&&m.pid){let b=null;try{b=await ensGet('hy:'+k)}catch(e){}
      if(!b){try{const r=await fetch(furl(m.pid));if(r.ok){b=await r.blob();await ensPut('hy:'+k,b)}}catch(e){}}}
    return o0.apply(this,arguments)};
  /* site public : « Nos Hymnes » doit s'ouvrir même sur un appareil qui n'a jamais reçu le fichier */
  const p0=window.pubCat;
  if(typeof p0==='function')window.pubCat=function(eg,k){if(k==='hymnes'&&!HYM()[key(eg)]){window._pc={eg,k};info(eg).then(j=>{if(j&&j.fichier){const f=j.fichier;HYM()[key(eg)]={nom:f.nom,kind:f.kind,size:f.size,date:f.date,pid:f.pid,sha256:f.sha256,srv:1};window.hymnOpen(eg).then(ok=>{if(!ok)p0.call(window,eg,k)})}else p0.call(window,eg,k)});return}return p0.apply(this,arguments)};
  /* retrait : le serveur d'abord (copie conservée en corbeille serveur), puis l'appareil — comportement et message d'origine conservés */
  const d0=window.hymnDel;
  window.hymnDel=async function(){const eg=curE(),m=HYM()[key(eg)];
    if(m&&m.pid&&utok()){if(!confirm('Retirer le fichier « Nos Hymnes » ?'))return;try{const cid=await S.churchFor(eg);const r=await fetch(burl()+'hymnes.php?a=delete',{method:'POST',headers:hdr({'Content-Type':'application/json'}),body:JSON.stringify(cid?{church_id:cid}:{})});const j=await r.json().catch(()=>({}));if(!r.ok&&r.status!==404)return alert('Le serveur n’a pas retiré le fichier : '+(j.error||('Erreur '+r.status)))}catch(e){return alert('Serveur injoignable : le fichier n’a pas été retiré.')}
      try{await ensDelA('hy:'+key(eg))}catch(e){}delete HYM()[key(eg)];try{log('Nos Hymnes : fichier retiré')}catch(e){}save();go('pubcontent');return}
    return d0.apply(this,arguments)};
})();
/* V1.98 : courrier inter-chorales — la RÉPONSE (Acceptée / Déclinée) est un élément propre à l'église qui répond (le relais n'autorise que le propriétaire à modifier un élément) ;
   l'église émettrice la lit et met à jour sa lettre. Fonctionne dans les deux sens. */
(function(){
  const I=()=>{const c=(db.chorale=db.chorale||{});return Array.isArray(c.inter)?c.inter:(c.inter=[])},R=()=>{const c=(db.chorale=db.chorale||{});return Array.isArray(c.interRep)?c.interRep:(c.interRep=[])};
  const o=window.v46InterRep;
  if(typeof o==='function')window.v46InterRep=function(id,st){const r=o.apply(this,arguments);
    try{const x=I().find(y=>y.id===id);if(x&&x.repTs&&x.st===st){const k='rp_'+id,e=R().find(y=>y.id===k),b={id:k,ref:id,st:x.st,rep:x.rep||'',repTs:x.repTs,fromEgl:x.toEgl,toEgl:x.fromEgl,from:x.to,to:x.from,ts:Date.now()};if(e)Object.assign(e,b);else R().push(b);save()}}catch(e){}return r};
  setInterval(()=>{try{let ch=false;for(const e of R()){const x=I().find(y=>y.id===e.ref);if(x&&(+e.repTs||0)>(+x.repTs||0)){x.st=e.st;x.rep=e.rep;x.repTs=e.repTs;ch=true}}if(ch)save()}catch(e){}},3000);
})();
async function sendBatch(ops){try{const X=await chCtx();if(X.plain)return req('membres.php','',{a:'batch',ops});if(X.err)return{s:422,j:{error:X.err}};const {u,byName,askChurch}=X;let def=X.def;
  /* Chaque fiche part dans SON église (champ « egl » de la fiche, ou « eglise »). Une fiche DÉJÀ enregistrée dont l'église n'est pas reconnue n'est jamais envoyée dans une autre église (aucun doublon, aucun transfert involontaire) ; seule une fiche NOUVELLE reçoit l'église par défaut / choisie. */
  const nameOf=o=>{let r=o.record;if(!r){try{r=JSON.parse(S.snap.get(String(o.id))||'{}')}catch(e){r={}}}return (r&&(r.egl||r.eglise))||''};
  let need=false;const grp=new Map();
  ops.forEach(o=>{let id=byName(nameOf(o));
    if(!id&&X.multi&&nameOf(o))return;
    if(!id){const existing=S.snap.has(String(o.record?o.record.id:o.id));if(existing)return;id=def||0;if(!id)need=true}
    (grp.get(id)||grp.set(id,[]).get(id)).push(o)});
  if(need&&S.chs.length>1){const pk=await askChurch();if(pk){const z=grp.get(0)||[];grp.delete(0);(grp.get(pk)||grp.set(pk,[]).get(pk)).push(...z)}}
  const res=[];let last=null;
  for(const [id,list] of grp){for(let k=0;k<list.length;k+=150){const body={a:'batch',ops:list.slice(k,k+150)};if(id)body.church_id=id;const r=await req('membres.php','',body);if(r.s!==200)return r;res.push(...(r.j.results||[]));last=r}}
  return last?{s:200,j:Object.assign({},last.j,{results:res})}:{s:200,j:{ok:true,results:[]}}}catch(e){if(e&&e.net)throw e;return{s:422,j:{error:'erreur interne d\'envoi vers l\'église ('+(e&&e.message||e)+')'}}}}
/* V08/12-L : conflit de version → fusion automatique champ par champ (mes changements + ceux de l'autre), sans alerte ni retour en arrière */
function mergeConf(id,x,sentStr){S.mc=S.mc||{};S.mc[id]=(S.mc[id]||0)+1;if(S.mc[id]>8)return false;
  try{const base=JSON.parse(S.snap.get(id)||'{}'),mine=JSON.parse(sentStr||'{}'),th=x.current.data||{},mg=Object.assign({},th);
    new Set([...Object.keys(base),...Object.keys(mine)]).forEach(k=>{if(k==='id')return;if(JSON.stringify(mine[k])!==JSON.stringify(base[k])){if(k in mine)mg[k]=mine[k];else delete mg[k]}});
    mg.id=mine.id!=null?mine.id:th.id;const m=(db.membres||[]).find(z=>z&&String(z.id)===id);if(!m)return false;
    Object.keys(m).forEach(k=>{if(!(k in mg))delete m[k]});Object.assign(m,mg);S.snap.set(id,JSON.stringify(th));S.ver.set(id,x.current.v);try{save()}catch(e){}return true}catch(e){return false}}
/* V08/12-L : doublon refusé par le serveur → la fiche est mise de côté (db.doublonsBloques, jamais supprimée), la liste revient à l'état du serveur */
function dupHold(dups,sent){try{const H=(db.doublonsBloques=db.doublonsBloques||[]);const names=[];
  dups.forEach(x=>{const id=String(x.id);let rec=null;try{rec=JSON.parse(sent.get(id)||'null')}catch(e){}if(rec){H.push({fiche:rec,ressemble_a:x.existing||'',date:new Date().toISOString()});names.push(rec.nom||id)}
    const i=(db.membres||[]).findIndex(z=>z&&String(z.id)===id);if(i>=0)db.membres.splice(i,1);S.snap.delete(id);S.ver.delete(id)});
  try{save()}catch(e){}setTimeout(()=>{alert('⛔ Doublon bloqué : '+names.join(', ')+' existe déjà dans cette église. La fiche n’a pas été enregistrée (elle est gardée à part, rien n’est perdu).')},0)}catch(e){}}
async function flush(){if(S.busy){S.again=true;return S.busy}
  const P_=(async()=>{await 0;try{do{S.again=false;
    const ops=[],sent=new Map();const seen=new Set();
    (db.membres||[]).forEach(m=>{if(!m||m.id==null)return;const id=String(m.id);seen.add(id);const s=JSON.stringify(m);if(S.snap.get(id)!==s){ops.push({op:'save',record:m,base_version:S.ver.get(id)||undefined});sent.set(id,s)}});
    {const dels=[];S.snap.forEach((s,id)=>{if(!seen.has(id))dels.push(id)});
     /* V1.68 · B4 : garde-fou anti-suppression de masse (remplacement/import accidentel) : on n'envoie PAS ces suppressions, on rétablit la liste du serveur */
     if(dels.length>=5&&dels.length>=0.3*S.snap.size){setTimeout(()=>{alert('🛡️ '+dels.length+' fiches membres semblaient supprimées en une seule fois (importation ou remplacement ?). Par sécurité, rien n\'a été supprimé sur le serveur : la liste du serveur est rétablie. Pour supprimer des fiches, faites-le une par une depuis la liste des membres.');resync()},0)}
     else dels.forEach(id=>ops.push({op:'delete',id}))}
    if(!ops.length)break;
    let r;try{r=await sendBatch(ops)}catch(e){S.fails++;if(S.fails<=2&&!S.pendingMsg){S.pendingMsg=true;setTimeout(()=>S.pendingMsg=false,30000);alert('⚠ Serveur injoignable : vos dernières modifications de membres ne sont pas encore enregistrées. Ne fermez pas la page ; nouvelle tentative automatique.')}S.timer=setTimeout(flush,5000);return}
    S.fails=0;
    if(r.s===401||(r.s===403&&/désactivé|Session/.test(r.j.error||''))){alert(r.j.error||'Session terminée.');await endSession();return}
    if(r.s!==200){alert('Enregistrement refusé : '+(r.j.error||r.s)+' [V1.83e]');await resync();return}
    const bad=[],dups=[];
    r.j.results.forEach(x=>{const id=String(x.id);if(x.status===200||x.status===201){if(x.op==='delete'){S.snap.delete(id);S.ver.delete(id)}else{S.snap.set(id,sent.get(id));S.ver.set(id,x.v)}}else if(x.op==='delete'&&x.status===404){S.snap.delete(id);S.ver.delete(id)}else if(x.status===409&&x.dup)dups.push(x);else if(x.status===409&&x.current&&mergeConf(id,x,sent.get(id)))S.again=true;else bad.push(x)});
    if(dups.length){dupHold(dups,sent)}
    if(bad.length){const msg=[...new Set(bad.map(b=>b.status===409?'une fiche a été modifiée par quelqu\'un d\'autre':(b.error||('erreur '+b.status))))].join(' ; ');try{const _m=bad.length+' modification(s) de membre non enregistrée(s) : '+msg+'. La fiche a été rechargée depuis le serveur.';if(typeof window.toast==='function')window.toast('⚠️','Fiche mise à jour ailleurs',_m);else console.warn(_m)}catch(e){}/*__ggConfl*/if(!(window.__gegissBad&&window.__gegissBad(bad)))await resync()}
  }while(S.again)}finally{S.busy=null;S.mc={}}})();S.busy=P_;return P_}
S.flushNow=()=>flush();
async function resync(){if(S.rs)return;S.rs=1;try{await load();rerender()}catch(e){}finally{S.rs=0}}
window.addEventListener('beforeunload',e=>{if(mode()&&S.ready){const p=(db.membres||[]).some(m=>m&&S.snap.get(String(m.id))!==JSON.stringify(m))||[...S.snap.keys()].some(id=>!(db.membres||[]).some(m=>String(m.id)===id));if(p){e.preventDefault();e.returnValue=''}}});
async function endSession(){try{await req('auth.php','a=logout',{})}catch(e){}setTok(null);S.ready=false;S.user=null;try{if(db&&db.membres)db.membres.length=0}catch(e){}
  try{sessionStorage.removeItem('egl_s')}catch(e){}setTimeout(()=>{try{location.reload()}catch(e){}},50)}

/* ── connexion : le serveur est seul juge ── */
/* V1.72 : application des droits du serveur à la fiche locale (connexion, actualisation de la page, revalidation périodique).
   Cause des « boutons qui apparaissent puis disparaissent / droits périmés » : les droits locaux (actions, perms, rbac) d'une session précédente survivaient à la
   connexion, à l'actualisation et à la révocation. Le serveur fait foi : on remplace, y compris pour les modules dont le droit a été RETIRÉ. */
function applyRights(u,p){u.sup=!!p.super;delete u.mustChange;if(p.role==='admin'&&!p.super)u.role='admin_limite';
  if(p.role==='admin'&&!p.super){const EL=(p.eglises||[]).map(c=>c.nom);u.egAssigned=EL.length>1?EL:[];if(EL.length>1){let s='';try{s=localStorage.getItem('egl_sel_'+p.login)||''}catch(e){}u.eglise=EL.includes(s)?s:((p.eglise&&p.eglise.nom)||EL[0])}u.srvEglises=EL}else u.srvEglises=[];const D=p.droits||{};u.actions=u.actions||{};const now=Object.keys(D),prev=Array.isArray(u.srvMods)?u.srvMods:[];const off={view:false,add:false,edit:false,delete:false};
  prev.filter(m=>!now.includes(m)).forEach(m=>{u.actions[m]=Object.assign({},off)});
  now.forEach(m=>{const r=D[m];u.actions[m]={view:!!r.view,add:!!r.add,edit:!!r.edit,delete:!!r.delete}});
  const lost=new Set([...prev.filter(m=>!now.includes(m)),...now.filter(m=>!D[m].view)]);
  u.perms=[...new Set([...(u.perms||[]).filter(m=>!lost.has(m)),...now.filter(m=>D[m].view)])];u.srvMods=now;
  try{if(u.rbac&&typeof u.rbac==='object'){u.rbac.actions=u.rbac.actions||{};prev.filter(m=>!now.includes(m)).forEach(m=>{u.rbac.actions[m]=Object.assign({},off)});now.forEach(m=>{u.rbac.actions[m]={view:!!D[m].view,add:!!D[m].add,edit:!!D[m].edit,delete:!!D[m].delete}});u.rbac.role=u.role;u.rbac.ts=Date.now();u.rbac.by='serveur'}}catch(e){}
  if(u.role==='admin_limite'){ALL.forEach(m=>{const r=D[m]||{};u.actions[m]={view:!!r.view,add:!!r.add,edit:!!r.edit,delete:!!r.delete}});u.perms=ALL.filter(m=>u.actions[m].view);if(u.rbac&&typeof u.rbac==='object'){u.rbac.role=u.role;u.rbac.actions=JSON.parse(JSON.stringify(u.actions))}}}
async function refreshRights(force){try{if(!mode()||!utok())return;const r=await req('auth.php','a=me');if(r.s!==200||!r.j||!r.j.user)return;const p=r.j.user;const u=(db.users||[]).find(x=>String(x.login||'').toLowerCase()===String(p.login).toLowerCase());if(!u)return;
  if(S.user&&String(S.user.login).toLowerCase()===String(p.login).toLowerCase())S.user=p;const sig=JSON.stringify(p.droits||{})+'|'+p.role+'|'+(!!p.super)+'|r3|'+JSON.stringify(p.eglises||[]);if(!force&&u.srvSig===sig)return;const first=u.srvSig===undefined;u.srvSig=sig;u.role=p.role;applyRights(u,p);
  try{if(typeof me!=='undefined'&&me&&me!==u&&String(me.login).toLowerCase()===String(p.login).toLowerCase()){me.role=u.role;me.sup=u.sup;me.egAssigned=u.egAssigned;me.srvEglises=u.srvEglises;if((u.srvEglises||[]).length>1)me.eglise=u.eglise;me.actions=u.actions;me.perms=u.perms;me.rbac=u.rbac;me.srvMods=u.srvMods}}catch(e){}
  try{save()}catch(e){}if(!first||force)rerender()}catch(e){}}
window.__refreshRights=refreshRights;
function localUser(p,pw){let u=(db.users||[]).find(x=>String(x.login||'').toLowerCase()===p.login);
  const lg=String(p.legacy_id||''),li=lg.indexOf('local:')===0?lg.slice(6):'';
  if(!u){u={id:li&&!(db.users||[]).some(x=>x.id===li)?li:'srv'+p.id,nom:p.nom,login:p.login,pw:'x',role:p.role,perms:[],dept:p.service||'',eglise:(p.eglise&&p.eglise.nom)||''};db.users.push(u)}
  u.nom=p.nom;u.role=p.role;u.srvId=p.id;if(p.eglise&&p.eglise.nom)u.eglise=p.eglise.nom;u.blocked=false;
  applyRights(u,p);
  try{u.pw=window.__gstrong('s2|'+String(u.id).toLowerCase()+'|'+pw);sessionStorage.setItem('egl_pwh',JSON.stringify({l:u.login,p:u.pw}))}catch(e){}
  return u}
function dlg(html,id){const d=document.createElement('div');d.id=id||'srvDlg';d.style.cssText='position:fixed;inset:0;background:#0008;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto';d.innerHTML='<div class=card style="max-width:760px;width:100%;max-height:92vh;overflow:auto;text-align:left">'+html+'</div>';document.body.appendChild(d);return d}
function askNewPw(){return new Promise(res=>{const d=dlg('<h3>🔑 Nouveau mot de passe</h3><p class=mut>Votre mot de passe est provisoire : choisissez-en un nouveau (10 caractères minimum, avec minuscule, majuscule et chiffre).</p><label>Nouveau mot de passe</label><input id=srvNp1 type=password autocomplete=new-password><label>Confirmer</label><input id=srvNp2 type=password autocomplete=new-password><p id=srvNpE class=err></p><p><button class=pri type=button id=srvNpOk>Enregistrer</button></p>','srvNp');
  d.querySelector('#srvNpOk').onclick=()=>{const a=d.querySelector('#srvNp1').value,b=d.querySelector('#srvNp2').value;if(a!==b){d.querySelector('#srvNpE').textContent='Les deux saisies diffèrent.';return}d.remove();res(a)}})}
async function srvLogin(orig,args){const l=((document.getElementById('lg')||{}).value||'').trim().toLowerCase(),pw=(document.getElementById('pw')||{}).value||'',le=document.getElementById('le');
  const say=m=>{if(le)le.textContent=m};if(!l||!pw)return say('Indiquez votre identifiant et votre mot de passe.');say('Connexion au serveur…');
  let r;try{r=await req('auth.php','a=login',{login:l,password:pw},{t:''})}catch(e){return say(e.net?'Serveur injoignable. Vérifiez la connexion (mode serveur : aucune connexion locale possible).':e.message)}
  if(r.s!==200)return say(r.j.error||('Connexion refusée ('+r.s+')'));
  let token=r.j.token,prof=r.j.user;setTok({t:token,exp:r.j.exp*1000,who:prof.login});
  if(prof.must_change_pw){const np=await askNewPw();const c=await req('auth.php','a=change_password',{old_password:pw,new_password:np});if(c.s!==200){setTok(null);return say(c.j.error||'Changement refusé.')}
    const r2=await req('auth.php','a=login',{login:l,password:np},{t:''});if(r2.s!==200){setTok(null);return say('Reconnectez-vous avec le nouveau mot de passe.')}setTok({t:r2.j.token,exp:r2.j.exp*1000,who:prof.login});prof=r2.j.user;pw=np}
  S.user=prof;
  try{await load()}catch(e){setTok(null);return say(/Authentification requise/i.test(e.message)?'Connexion acceptée, mais ce serveur exige encore une clé d\'appareil : le serveur n\'est pas à jour (poussez la dernière version sur GitHub puis laissez Render redéployer). Aucun autre appareil n\'a besoin de clé.':'Chargement des membres impossible : '+e.message)}
  try{reload()}catch(e){}guard();localUser(prof,pw);try{save();save()}catch(e){}
  /* la fiche locale est prête, le mot de passe saisi correspond : le déroulement d'origine (journal, écrans, rôles) continue */
  setTimeout(()=>{try{chip()}catch(e){}},900);return orig.apply(null,args)}
function install(){
  const L0=window.login;if(typeof L0==='function'&&!L0.__srv){const W=function(){if(!mode())return L0.apply(this,arguments);srvLogin(L0,arguments);};W.__srv=1;window.login=W;try{login=W}catch(e){}}
  const R0=window.rlLogin;if(typeof R0==='function'&&!R0.__srv){const W=function(){if(!mode())return R0.apply(this,arguments);const l=(document.getElementById('rl_l')||{}).value||'',pw=(document.getElementById('rl_p')||{}).value||'';
    ['lg','pw'].forEach((id,i)=>{let e=document.getElementById(id);if(!e){e=document.createElement('input');e.id=id;e.type=i?'password':'text';e.style.display='none';document.getElementById('root').appendChild(e)}e.value=i?pw:l.trim()});return window.login()};W.__srv=1;window.rlLogin=W;try{rlLogin=W}catch(e){}}
  const Rl0=window.reload;if(typeof Rl0==='function'&&!Rl0.__srv){const W=function(){const r=Rl0.apply(this,arguments);if(mode()){guard();restorePw();if(S.ready){/* le rechargement local ne doit jamais écraser les données du serveur */const cur_=[...(S.__last||[])];if(cur_.length)inject(cur_)}}return r};W.__srv=1;window.reload=W;try{reload=W}catch(e){}}
  const O0=window.out;if(typeof O0==='function'&&!O0.__srv){const W=function(){if(mode()&&S.ready){try{req('auth.php','a=logout',{})}catch(e){}setTok(null);S.ready=false;try{db.membres.length=0}catch(e){}try{sessionStorage.removeItem('egl_pwh')}catch(e){}}return O0.apply(this,arguments)};W.__srv=1;window.out=W;try{out=W}catch(e){}}
  const dv=window.DataVault;if(dv&&typeof dv.beforeSave==='function'&&!dv.beforeSave.__srv){const o=dv.beforeSave;dv.beforeSave=function(){const r=o.apply(this,arguments);if(mode()){guard();try{(db.logs||[]).slice(0,30).forEach(l=>{if(l&&typeof l.a==='string'&&/dans « membres » : /.test(l.a))l.a=l.a.replace(/(dans « membres » : ).*$/,'$1(fiche masquée : le journal du serveur la détaille)')})}catch(e){}schedule()}return r};dv.beforeSave.__srv=1}}
/* reload() local ne remplace pas les membres : on garde la dernière liste serveur en réserve */
const _inj=inject;inject=function(l){S.__last=l;return _inj(l)};
/* ── démarrage ── */
function boot(){install();if(!mode())return banner();guard();
  const has=typeof me!=='undefined'&&me;
  if(has&&!utok()){try{sessionStorage.removeItem('egl_s')}catch(e){}return location.reload()}
  if(utok())load().then(async()=>{try{if(!S.user){const m=await req('auth.php','a=me');if(m.s===200&&m.j&&m.j.user)S.user=m.j.user}}catch(e){}await refreshRights(true);restorePw();rerender();chip()}).catch(e=>{if(e.net)return;setTok(null);try{sessionStorage.removeItem('egl_s')}catch(x){}location.reload()});
  else chip()}
window.addEventListener('load',()=>setTimeout(boot,400));
setInterval(()=>{try{install()}catch(e){}},1500);
setInterval(()=>{if(!document.hidden)refreshRights()},45000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRights()});

/* ── bandeau / puce ── */
function chip(){document.getElementById('srvChip')?.remove();if(!mode())return;const u=utok();if(!u||typeof me==='undefined'||!me)return;
  const d=document.createElement('div');d.id='srvChip';d.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9000;background:#0d3b2e;color:#fff;border-radius:18px;padding:5px 12px;font-size:12px;box-shadow:0 2px 8px #0005;display:flex;gap:8px;align-items:center';
  d.innerHTML='🛡️ Serveur · '+E((S.user&&S.user.nom)||u.who)+' · <a href="#" id=srvDataBtn style="color:#9fe">Données</a>'+((S.user&&S.user.droits&&S.user.droits.users&&S.user.droits.users.view)||(S.user&&S.user.super)?' · <a href="#" id=srvUsersBtn style="color:#9fe">Comptes</a>':'')+((S.user&&S.user.super)?' · <a href="#" id=srvHeldBtn style="color:#9fe" title="Anciens éléments du relais dont l\'église n\'a pas pu être établie">En attente</a>':'');
  document.body.appendChild(d);const db_=d.querySelector('#srvDataBtn');if(db_)db_.onclick=e=>{e.preventDefault();if(window.__v105Data)window.__v105Data()};const b=d.querySelector('#srvUsersBtn');if(b)b.onclick=e=>{e.preventDefault();srvUsers()};const hb=d.querySelector('#srvHeldBtn');if(hb)hb.onclick=e=>{e.preventDefault();srvHeld()}}
/* V1.68 · R5 : examen et rattachement (Super Administrateur) des anciennes lignes du relais sans propriétaire établi. Rien n'est supprimé ; aucune décision automatique. */
async function srvHeld(){document.getElementById('srvHeldW')?.remove();const w=document.createElement('div');w.id='srvHeldW';w.style.cssText='position:fixed;inset:0;background:#0008;z-index:9500;display:grid;place-items:center;padding:12px';
 w.innerHTML='<div class=card style="max-width:980px;width:100%;max-height:92vh;overflow:auto;text-align:left"><h3>📌 Éléments en attente du relais</h3><p class=mut>Anciens messages dont l’église propriétaire ne peut pas être établie de façon fiable. Ils restent <b>conservés et invisibles</b> pour les églises tant que vous ne les rattachez pas. Rien n’est supprimé. Une proposition n’est qu’une suggestion.</p><div id=shMsg class=mut>Chargement…</div><div id=shBody></div><div class=row style="margin-top:10px;gap:8px;flex-wrap:wrap"><select id=shEg></select><button class=pri type=button id=shGo>Rattacher la sélection à cette église</button><button type=button id=shAll>Tout cocher</button><button type=button id=shX>Fermer</button></div></div>';document.body.appendChild(w);
 const $=i=>w.querySelector('#'+i);$('shX').onclick=()=>w.remove();let data=null;
 const load=async()=>{try{data=await GS.srvApi('relay','held');$('shMsg').textContent=data.total+' élément(s) en attente'+(data.total>data.items.length?' (les '+data.items.length+' premiers affichés)':'')+'.';
   const nm=id=>{const e=data.eglises.find(x=>+x.id===+id);return e?e.nom:''};
   $('shEg').innerHTML='<option value="">— choisir l’église —</option>'+data.eglises.map(e=>'<option value="'+e.id+'">'+E(e.nom)+'</option>').join('');
   $('shBody').innerHTML=data.items.length?'<table style="width:100%;font-size:12.5px;border-collapse:collapse"><tr style="text-align:left"><th></th><th>Type</th><th>De / vers</th><th>Aperçu</th><th>Proposition</th></tr>'+data.items.map((x,i)=>'<tr style="border-top:1px solid #8884"><td><input type=checkbox data-i="'+i+'"></td><td>'+E(x.k)+'</td><td>'+E(x.a)+(x.b?' → '+E(x.b):'')+'</td><td>'+E(x.apercu)+'</td><td>'+(x.propositions.length?x.propositions.map(c=>'<a href="#" data-p="'+c+'">'+E(nm(c))+'</a>').join(', '):'<i>aucune</i>')+'</td></tr>').join('')+'</table>':'<p>Aucun élément en attente. ✅</p>';
   $('shBody').querySelectorAll('a[data-p]').forEach(a=>a.onclick=ev=>{ev.preventDefault();$('shEg').value=a.dataset.p})}catch(e){$('shMsg').textContent='❌ '+(e&&e.message||e)}};
 $('shAll').onclick=()=>$('shBody').querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=true);
 $('shGo').onclick=async()=>{const sel=[...$('shBody').querySelectorAll('input:checked')].map(c=>data.items[+c.dataset.i]);const cid=+$('shEg').value;if(!sel.length)return alert('Cochez au moins un élément.');if(!cid)return alert('Choisissez l’église.');
  const en=data.eglises.find(x=>+x.id===cid).nom;if(!confirm('Rattacher '+sel.length+' élément(s) à « '+en+' » ?\nL’église concernée pourra les lire et les modifier. Action journalisée.'))return;
  try{const items=sel.map(x=>({k:x.k,id:x.id}));let r=await GS.srvApi('relay','adopt',{items,church_id:cid});let msg=r.rattaches+' rattaché(s).';
   if(r.confirmation_requise&&r.confirmation_requise.length){if(confirm(r.confirmation_requise.length+' élément(s) ne mentionnent PAS « '+en+' » (ni comme expéditeur ni comme destinataire). Les rattacher quand même ?\nChoisissez Annuler en cas de doute : ils resteront en attente.')){const r2=await GS.srvApi('relay','adopt',{items:r.confirmation_requise,church_id:cid,force:true});msg+=' + '+r2.rattaches+' après confirmation.'}else msg+=' '+r.confirmation_requise.length+' laissé(s) en attente.'}
   $('shMsg').textContent='✅ '+msg;await load()}catch(e){alert('Échec : '+(e&&e.message||e))}};
 await load()}
function banner(){if(mode()||typeof me==='undefined'||!me||me.role!=='admin'||!/^https?:/.test(location.protocol)||sessionStorage.getItem('srvBannerOff'))return setTimeout(banner,4000);
  if(document.getElementById('srvBan'))return;const d=document.createElement('div');d.id='srvBan';d.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9000;background:#12355b;color:#fff;border-radius:10px;padding:8px 12px;font-size:12.5px;box-shadow:0 2px 8px #0005;max-width:330px';
  d.innerHTML='🛡️ <b>Protéger les membres et les comptes sur le serveur</b><br><button type=button id=srvBanGo style="margin-top:5px;width:auto;padding:4px 10px">Migrer maintenant</button> <button type=button id=srvBanNo style="margin-top:5px;width:auto;padding:4px 10px">Plus tard</button>';
  document.body.appendChild(d);d.querySelector('#srvBanGo').onclick=()=>{d.remove();wizard()};d.querySelector('#srvBanNo').onclick=()=>{sessionStorage.setItem('srvBannerOff','1');d.remove()}}

/* ── assistant de migration (administrateur) ── */
function localMembers(){return(typeof db!=='undefined'&&db&&Array.isArray(db.membres)?db.membres:[]).filter(m=>m&&m.id!=null&&m.nom)}
function csv(rows){return rows.map(r=>r.map(x=>'"'+String(x==null?'':x).replace(/"/g,'""')+'"').join(';')).join('\n')}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function wizard(){const c=acfg(),mem=localMembers(),us=(db.users||[]).filter(u=>{if(!u||!u.login)return false;try{if(window.pwOK(u,'admin123')||window.pwOK(u,'Super@2026'))return false}catch(e){}return true});/* les comptes qui gardent le mot de passe par défaut ne sont pas migrés */
  const d=dlg(`<h3>🛡️ Migration vers le serveur — Membres et comptes</h3>
  <p class=mut>Jusqu'ici, les membres et les comptes de cet appareil sont stockés dans le navigateur et modifiables par n'importe qui. Cette migration les place sur le serveur, où chaque opération est contrôlée.<br><b>Rien n'est effacé</b> : une copie de sécurité est conservée et téléchargée avant toute opération.</p>
  <div id=srvW1><label>Adresse de l'API</label><input id=srvWu value="${E(c.base)}"><label>Jeton d'accès de l'application (API_TOKEN)</label><input id=srvWt type=password value="${E(c.token)}" autocomplete=off>
  <label>Identifiant administrateur serveur</label><input id=srvWl autocomplete=username><label>Mot de passe</label><input id=srvWp type=password autocomplete=current-password>
  <p class=mut><small>Le compte administrateur serveur est créé par la personne qui installe le serveur (<code>php security/scripts/create-admin.php</code>).</small></p>
  <p id=srvWe class=err></p><p><button class=pri type=button id=srvWgo>Se connecter et analyser</button> <button type=button id=srvWx>Annuler</button></p></div><div id=srvW2></div>`);
  d.querySelector('#srvWx').onclick=()=>d.remove();
  d.querySelector('#srvWgo').onclick=async()=>{const e=d.querySelector('#srvWe');e.textContent='';
    const base=d.querySelector('#srvWu').value.trim().replace(/\/?$/,'/'),tk=d.querySelector('#srvWt').value.trim();ls_(LSA,JSON.stringify({base,token:tk}));
    let r;try{r=await req('auth.php','a=login',{login:d.querySelector('#srvWl').value.trim().toLowerCase(),password:d.querySelector('#srvWp').value},{t:''})}catch(x){return e.textContent=x.message}
    if(r.s!==200)return e.textContent=r.j.error||('Refusé ('+r.s+')');
    setTok({t:r.j.token,exp:r.j.exp*1000,who:r.j.user.login});S.user=r.j.user;
    if(r.j.user.must_change_pw){const pw0=d.querySelector('#srvWp').value,np=await askNewPw();const c=await req('auth.php','a=change_password',{old_password:pw0,new_password:np});if(c.s!==200){setTok(null);return e.textContent=c.j.error||'Changement refusé.'}const r2=await req('auth.php','a=login',{login:d.querySelector('#srvWl').value.trim().toLowerCase(),password:np},{t:''});if(r2.s!==200){setTok(null);return e.textContent='Reconnectez-vous avec le nouveau mot de passe.'}setTok({t:r2.j.token,exp:r2.j.exp*1000,who:r2.j.user.login});S.user=r2.j.user}
    const P=S.user,isSuper=!!P.super,chN=P.eglise?P.eglise.nom:'';const cn=norm(chN);
    const mine=mem.filter(m=>isSuper||!m.egl||norm(m.egl)===cn),other=mem.length-mine.length;
    const rep=await analyse(mine,isSuper,chN).catch(x=>({err:x.message}));if(rep.err)return e.textContent=rep.err;
    d.querySelector('#srvW1').style.display='none';
    d.querySelector('#srvW2').innerHTML=`<h4>Analyse (rien n'a encore été écrit)</h4><ul>
    <li>Connecté : <b>${E(P.nom)}</b> (${E(P.role)}) — église <b>${E(chN||'toutes (compte global)')}</b></li>
    <li>Membres sur cet appareil : <b>${mem.length}</b> — à migrer pour votre église : <b>${mine.length}</b>${other?` — <span class=err>${other} d'une autre église (ignorés ; un compte global est nécessaire)</span>`:''}</li>
    <li>Déjà sur le serveur (mêmes identifiants) : <b>${rep.deja}</b> · À créer : <b>${rep.creer}</b> · Doublons probables (même nom + téléphone) : <b>${rep.dups.length}</b> · Fiches invalides : <b>${rep.err2}</b></li>
    <li>Comptes locaux à créer sur le serveur : <b>${us.filter(u=>u.login.toLowerCase()!==P.login).length}</b> (mots de passe provisoires générés, changement obligatoire à la première connexion)</li></ul>
    ${rep.dups.length?`<details><summary>Doublons probables (non migrés)</summary><ul>${rep.dups.slice(0,50).map(x=>'<li>'+E(x.nom)+'</li>').join('')}</ul></details>`:''}
    <label><input type=checkbox id=srvWc> Je confirme : une copie de sécurité va être téléchargée, puis les données seront envoyées au serveur et l'application passera en <b>mode serveur</b> sur cet appareil.</label>
    <p id=srvWe2 class=err></p><p><button class=pri type=button id=srvWdo>Migrer maintenant</button> <button type=button id=srvWx2>Annuler</button></p>`;
    d.querySelector('#srvWx2').onclick=()=>d.remove();
    d.querySelector('#srvWdo').onclick=()=>run(d,mine,us,isSuper,chN)};
  return d}
async function importBatches(recs,extra,dry){let tot={recus:0,crees:0,deja:0,dups:[],err:0,total:0,aCreer:0},i=0;
  while(i<recs.length||i===0){let size=0,part=[];while(i<recs.length&&part.length<500&&size<2200000){const s=JSON.stringify(recs[i]).length;if(part.length&&size+s>2200000)break;part.push(recs[i]);size+=s;i++}
    const r=await req('membres.php','',Object.assign({a:'import',records:part,dry_run:!!dry},extra));if(r.s!==200)throw new Error(r.j.error||('Import refusé ('+r.s+')'));
    tot.recus+=r.j.recus;tot.crees+=r.j.crees;tot.deja+=r.j.deja_presents;tot.dups.push(...r.j.doublons_probables);tot.err+=r.j.erreurs.length;tot.aCreer+=r.j.a_creer;tot.total=r.j.total_serveur;if(i>=recs.length)break}
  return tot}
async function analyse(mine,isSuper,chN){const groups=groupBy(mine,isSuper,chN);let creer=0,deja=0,err2=0,dups=[];
  for(const g of groups){const t=await importBatches(g.list,g.extra,true);creer+=t.aCreer;deja+=t.deja;err2+=t.err;dups.push(...t.dups.map(x=>({nom:x.nom})))}
  return{creer,deja,err2,dups}}
function groupBy(mine,isSuper,chN){if(!isSuper)return[{list:mine,extra:{}}];const m=new Map();mine.forEach(x=>{const k=x.egl||chN||'Église principale';(m.get(k)||m.set(k,[]).get(k)).push(x)});return[...m].map(([k,list])=>({list,extra:{church_name:k}}))}
async function run(d,mine,us,isSuper,chN){const e=d.querySelector('#srvWe2');e.textContent='';if(!d.querySelector('#srvWc').checked)return e.textContent='Cochez la confirmation.';
  const b=d.querySelector('#srvWdo');b.disabled=true;
  try{const stamp=new Date().toISOString();const pre={date:stamp,membres:localMembers(),comptes:(db.users||[]).map(u=>({id:u.id,login:u.login,nom:u.nom,role:u.role,eglise:u.eglise}))};
    ls_(PRE,JSON.stringify(pre));download('gegiss-copie-avant-migration-'+stamp.slice(0,10)+'.json',JSON.stringify(Object.assign({},pre,{comptes:(db.users||[]).map(u=>({id:u.id,login:u.login,nom:u.nom,role:u.role,eglise:u.eglise,pw:u.pw}))})));
    /* 1. comptes */
    const P=S.user;let acc={crees:[],ignores:[]};
    const toImp=us.filter(u=>String(u.login).toLowerCase()!==P.login).map(u=>({id:u.id,login:u.login,nom:u.nom,role:u.role,service:u.dept,eglise:u.eglise,blocked:!!u.blocked,actions:u.actions||{}}));
    if(toImp.length){const r=await req('users.php','',{a:'import_local',users:toImp});if(r.s!==200)throw new Error('Comptes : '+(r.j.error||r.s));acc=r.j}
    /* 2. membres */
    const before=(await req('membres.php','a=count')).j.count;let created=0;
    for(const g of groupBy(mine,isSuper,chN)){const t=await importBatches(g.list,g.extra,false);created+=t.crees}
    /* 3. vérification : le serveur doit contenir exactement l'ancien contenu + les créations */
    const after=(await req('membres.php','a=count')).j.count;
    const ver=await req('membres.php','a=sync');const ids=new Set((ver.j.members||[]).map(m=>m.id));const missing=mine.filter(m=>!ids.has(String(m.id))).length;
    const okC=after===before+created;
    ls_(MODE,'1');await load();guard();try{save();save()}catch(x){}
    d.querySelector('#srvW2').innerHTML=`<h4>${okC&&missing===0?'✅ Migration vérifiée':'⚠ Migration à contrôler'}</h4><ul>
      <li>Membres créés sur le serveur : <b>${created}</b> (avant : ${before} — après : ${after}) ${okC?'✔':'<span class=err>écart !</span>'}</li>
      <li>Fiches locales retrouvées sur le serveur : <b>${mine.length-missing}/${mine.length}</b>${missing?` <span class=err>(${missing} absentes — probablement des doublons probables écartés)</span>`:' ✔'}</li>
      <li>Comptes créés : <b>${acc.crees.length}</b> · ignorés : <b>${acc.ignores.length}</b>${acc.ignores.length?' ('+acc.ignores.map(x=>E(x.login)+' : '+E(x.raison)).join(' ; ')+')':''}</li>
      <li>Copie de sécurité : téléchargée et conservée dans ce navigateur (clé « ${PRE} ») jusqu'à votre décision ci-dessous.</li></ul>
      ${acc.crees.length?`<h4>Mots de passe provisoires — à transmettre, affichés une seule fois</h4><div class=tw><table><tr><th>Identifiant</th><th>Mot de passe provisoire</th></tr>${acc.crees.map(c=>'<tr><td>'+E(c.login)+'</td><td><code>'+E(c.mot_de_passe_provisoire)+'</code></td></tr>').join('')}</table></div><p><button type=button id=srvCsv>Télécharger en CSV</button></p>`:''}
      <p class=mut>L'application est maintenant en <b>mode serveur</b> : connexion par le serveur, membres chargés depuis le serveur, aucune donnée de membre n'est plus écrite dans ce navigateur.</p>
      <p><button type=button id=srvPurge>🗑 Supprimer la copie locale de sécurité</button> <button class=pri type=button id=srvEnd>Terminer</button></p>`;
    const csvB=d.querySelector('#srvCsv');if(csvB)csvB.onclick=()=>download('comptes-provisoires.csv',csv([['identifiant','mot_de_passe_provisoire'],...acc.crees.map(c=>[c.login,c.mot_de_passe_provisoire])]),'text/csv');
    d.querySelector('#srvPurge').onclick=()=>{if(confirm('Supprimer définitivement la copie de sécurité enregistrée dans ce navigateur ? (Gardez le fichier téléchargé.)')){try{localStorage.removeItem(PRE)}catch(x){}d.querySelector('#srvPurge').disabled=true}};
    d.querySelector('#srvEnd').onclick=()=>{d.remove();try{save()}catch(x){}rerender();chip()}
  }catch(x){e.textContent='Échec : '+x.message+' — rien n\'a été supprimé localement.';b.disabled=false}}

/* ── gestion des comptes serveur ── */
async function srvUsers(){const r=await req('users.php','a=list');if(r.s!==200)return alert(r.j.error||'Accès refusé');
  const roles=(await req('users.php','a=roles')).j.roles||[];const MOD=(typeof MODS!=='undefined'?MODS:[]).map(m=>m[0]);
  const draw=users=>{const d=document.getElementById('srvUsr');d.querySelector('.card').innerHTML=`<h3>👥 Comptes serveur</h3><p class=mut>Ces comptes et ces droits sont contrôlés par le serveur. Vous ne pouvez accorder que les droits que vous détenez.</p>
   <div class=tw><table><tr><th>Identifiant</th><th>Nom</th><th>Rôle</th><th>État</th><th>Actions</th></tr>${users.map(u=>`<tr><td>${E(u.login)}</td><td>${E(u.nom)}</td><td>${E(u.role)}</td><td>${u.actif?'actif':'<b>désactivé</b>'}${u.must_change_pw?' · mdp provisoire':''}</td><td><button data-r="${u.id}" type=button>Droits</button> <button data-p="${u.id}" type=button>Réinit. mdp</button> <button data-t="${u.id}:${u.actif?0:1}" type=button>${u.actif?'Désactiver':'Réactiver'}</button> <button data-o="${u.id}" type=button>Déconnecter</button></td></tr>`).join('')}</table></div>
   <h4>Nouvel utilisateur</h4><div class=tw><input id=srvNl placeholder="identifiant"> <input id=srvNn placeholder="nom complet"> <select id=srvNr>${roles.map(x=>`<option value="${E(x.code)}">${E(x.label)}</option>`).join('')}</select> <button class=pri type=button id=srvNc>Créer</button></div><p id=srvUe class=err></p><div id=srvUo></div><p><button type=button id=srvUx>Fermer</button></p>`;
   const refresh=async()=>draw((await req('users.php','a=list')).j.users||[]);const err=m=>d.querySelector('#srvUe').textContent=m||'';
   d.querySelector('#srvUx').onclick=()=>d.remove();
   d.querySelector('#srvNc').onclick=async()=>{const x=await req('users.php','',{a:'create',login:d.querySelector('#srvNl').value.trim(),full_name:d.querySelector('#srvNn').value.trim(),role:d.querySelector('#srvNr').value});if(x.s!==201)return err(x.j.error||x.s);await refresh();document.getElementById('srvUo').innerHTML='<p><b>Mot de passe provisoire (affiché une seule fois) :</b> <code>'+E(x.j.mot_de_passe_provisoire)+'</code></p>'};
   d.querySelectorAll('[data-t]').forEach(b=>b.onclick=async()=>{const[i,a]=b.dataset.t.split(':');const x=await req('users.php','',{a:'update',id:+i,is_active:a==='1'});if(x.s!==200)return err(x.j.error||x.s);refresh()});
   d.querySelectorAll('[data-o]').forEach(b=>b.onclick=async()=>{const x=await req('users.php','',{a:'revoke_sessions',id:+b.dataset.o});err(x.s===200?'':x.j.error)});
   d.querySelectorAll('[data-p]').forEach(b=>b.onclick=async()=>{if(!confirm('Réinitialiser ce mot de passe ?'))return;const x=await req('users.php','',{a:'reset_password',id:+b.dataset.p});if(x.s!==200)return err(x.j.error||x.s);document.getElementById('srvUo').innerHTML='<p><b>Mot de passe provisoire (affiché une seule fois) :</b> <code>'+E(x.j.mot_de_passe_provisoire)+'</code></p>'});
   d.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const u=users.find(z=>z.id===+b.dataset.r),ex=u.droits_explicites||{};
     document.getElementById('srvUo').innerHTML=`<h4>Droits de ${E(u.login)} <small class=mut>(remplace les droits du rôle pour les modules cochés)</small></h4><div class=tw><table><tr><th>Module</th><th>Voir</th><th>Ajouter</th><th>Modifier</th><th>Supprimer</th></tr>${MOD.map(m=>`<tr><td>${E(m)}</td>${['view','add','edit','delete'].map(a=>`<td><input type=checkbox data-m="${m}" data-a="${a}"${ex[m]&&ex[m][a]?' checked':''}></td>`).join('')}</tr>`).join('')}</table></div><p><button class=pri type=button id=srvRs>Enregistrer les droits</button></p>`;
     document.getElementById('srvRs').onclick=async()=>{const rights={};document.querySelectorAll('#srvUo input[data-m]').forEach(c=>{if(c.checked){(rights[c.dataset.m]=rights[c.dataset.m]||{})[c.dataset.a]=true}});const x=await req('users.php','',{a:'set_rights',id:u.id,rights});err(x.s===200?'':x.j.error);if(x.s===200)refresh()}})};
  document.getElementById('srvUsr')?.remove();const dd=dlg('<div class=card></div>','srvUsr');dd.innerHTML='<div class=card style="max-width:900px;width:100%;max-height:92vh;overflow:auto;text-align:left"></div>';draw(r.j.users||[])}
window.__srvMode=mode;window.__srvUser=()=>S.user;window.srvWizard=wizard;window.srvUsers=srvUsers;window.__srvFlush=flush;
})();
