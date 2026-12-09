
/* GEGISS V1.50 — bloc ajouté après la V1.49 (aucune fonction existante supprimée ni réduite).
   1. Accueil : barre « Actions rapides » contextuelle (Assistance pastorale / urgence, Mon badge virtuel QR,
      Événements, Mes rappels, Mes talents, Demandes à traiter) ; boutons inutiles masqués selon les droits.
   2. Nouveaux modules : Événements & mobilisation (présences par badge QR, quorum, rappels),
      Suivi des membres & visites (parcours, visites pastorales, demandes d'assistance),
      Talents & ministères (répertoire, affectations), Trésorerie & dîmes (espace restreint, rapport comité).
   3. Programme hebdomadaire : image Story WhatsApp/Facebook, PDF parchemin, consultation hors-ligne,
      rappels (notifications + agenda .ics).
   4. Sécurité : Matrice d'autorisation (Voir / Créer / Modifier / Supprimer) et Journal d'audit chaîné. */
(function(){'use strict';
if(window.__v50)return;window.__v50=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v50 '+l,e)}catch(x){}}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{return save()}catch(e){return false}};
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const EG=()=>{try{return curEgl()||''}catch(e){return (db.eg&&db.eg.nom)||''}};
const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){try{alert(t+(b?'\n'+b:''))}catch(x){}}};
const nid=()=>{try{return uid()}catch(e){return 'v50'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}};
const isAdm=()=>{const u=ME();return !!(u&&u.role==='admin')};
const CAN=k=>{try{return !!(ME()&&can(k))}catch(e){return false}};
const ACT=(k,a)=>{const u=ME();if(!u)return false;if(u.role==='admin')return true;try{return !!canAct(k,a)}catch(e){return false}};
const ARR=k=>{if(!Array.isArray(db[k]))db[k]=[];return db[k]};
const mineE=r=>!r||!r.egl||!EG()||N(r.egl)===N(EG());
const MEMB=()=>(db.membres||[]).filter(m=>m&&mineE(m));
const fmtN=(v,d)=>{try{return fmt(v)}catch(e){return Number(v||0).toLocaleString('fr-FR',{maximumFractionDigits:d==null?2:d})}};
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rnd=n=>{const a=new Uint32Array(n);crypto.getRandomValues(a);return [...a].map(x=>ALPH[x%ALPH.length]).join('')};
const clip=(s,n)=>String(s==null?'':s).slice(0,n);
const ROLE=()=>{const u=ME();try{return u?roleLabel(u.role):''}catch(e){return u?u.role:''}};
const dl=(name,data,type)=>{const b=data instanceof Blob?data:new Blob([data],{type:type||'text/plain;charset=utf-8'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},1500)};
const csv=rows=>'\ufeff'+rows.map(r=>r.map(c=>{let s=String(c==null?'':c);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(';')).join('\r\n');
const MEMID=()=>window.__v50mid||null;
function memberOfUser(u){if(!u)return null;const L=db.membres||[];if(u.mid){const m=L.find(x=>x.id===u.mid);if(m)return m}
  return L.find(x=>x&&N(x.nom)===N(u.nom)&&(!x.egl||!u.eglise||N(x.egl)===N(u.eglise)))||null}
function curMember(){const mid=MEMID();if(mid)return (db.membres||[]).find(x=>x.id===mid)||null;return memberOfUser(ME())}
function whoAmI(){const u=ME();if(u)return {by:u.nom||u.login||'—',role:ROLE()||u.role,uid:u.id};const m=MEMID()&&(db.membres||[]).find(x=>x.id===MEMID());if(m)return {by:m.nom,role:'Membre (espace membre)',mid:m.id};return {by:'Visiteur',role:'Public'}}

/* =============================== STYLE =============================== */
safe(()=>{if(G('v50css'))return;const s=document.createElement('style');s.id='v50css';s.textContent=`
#v50qa{padding:12px 14px}#v50qa h3{margin:0 0 8px;font-size:1.02em}
.v50qg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.v50q{display:flex;align-items:center;gap:9px;padding:11px 12px;border-radius:12px;border:1px solid rgba(0,0,0,.09);background:var(--card,#fff);cursor:pointer;text-align:left;font:inherit;color:inherit;min-height:52px;position:relative}
.v50q:hover{box-shadow:0 3px 12px rgba(0,0,0,.1)}.v50q i{font-style:normal;font-size:22px;line-height:1}.v50q b{display:block;font-size:.93em}.v50q small{display:block;opacity:.7;font-size:.78em}
.v50q.urg{background:linear-gradient(135deg,#b3372f,#d9574a);color:#fff;border-color:transparent}.v50q.urg small{opacity:.9}
.v50q .v50n{position:absolute;top:5px;right:7px;background:#b3372f;color:#fff;border-radius:9px;font-size:.72em;padding:0 6px;font-weight:700}
.v50tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.v50tabs button.on{background:var(--pri,#1e3a5f);color:#fff;border-color:var(--pri,#1e3a5f)}
.v50t{width:100%;border-collapse:collapse;font-size:.92em}.v50t th,.v50t td{border-bottom:1px solid rgba(0,0,0,.08);padding:6px 6px;text-align:left;vertical-align:top}
.v50t th{background:rgba(30,58,95,.07);position:sticky;top:0}.v50t td.c,.v50t th.c{text-align:center}
.v50wrap{overflow:auto;max-height:70vh;border:1px solid rgba(0,0,0,.08);border-radius:10px}
.v50chip{display:inline-block;padding:2px 9px;border-radius:12px;background:rgba(30,58,95,.09);margin:2px 3px 2px 0;font-size:.82em;cursor:default}
.v50chip.on{background:var(--pri,#1e3a5f);color:#fff}.v50chip[onclick]{cursor:pointer}
.v50st{display:inline-block;padding:1px 8px;border-radius:9px;font-size:.78em;font-weight:700}
.v50st.n{background:#fde7e4;color:#a12b22}.v50st.c{background:#fff3d6;color:#8a5b00}.v50st.t{background:#e3f4e6;color:#1e6b34}.v50st.x{background:#eee;color:#666}
.v50kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}
.v50kp>div{border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:8px 10px}.v50kp small{opacity:.7;display:block}.v50kp b{font-size:1.25em}
.v50f label{display:block;margin:8px 0 2px;font-weight:600;font-size:.9em}.v50f input,.v50f select,.v50f textarea{width:100%;box-sizing:border-box}
.v50f .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(max-width:520px){.v50f .two{grid-template-columns:1fr}}
.v50badge{max-width:340px;margin:0 auto;border-radius:18px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.18);background:#fff;color:#1b2430;text-align:center}
.v50badge .hd{background:linear-gradient(135deg,var(--pri,#1e3a5f),var(--acc,#c8962e));color:#fff;padding:10px 12px;font-size:.78em;line-height:1.3}
.v50badge .hd b{display:block;font-size:1.05em}.v50badge .bd{padding:12px}.v50badge .cd{font-family:monospace;font-size:1.25em;letter-spacing:2px;margin-top:4px}
.v50badge svg{width:100%;max-width:230px;height:auto}
.v50full{position:fixed;inset:0;background:#fff;z-index:10001;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px}
.v50full svg{width:min(88vw,70vh);height:auto}
.v50vid{width:100%;max-height:52vh;background:#000;border-radius:10px}
.v50mx td.c input{width:18px;height:18px}.v50mx tr.g td{background:rgba(200,150,46,.13);font-weight:700}
.v50mx td.c input:disabled{opacity:.35}
.v50tl{border-left:3px solid var(--acc,#c8962e);margin:6px 0 6px 6px;padding-left:12px}.v50tl>div{position:relative;margin:0 0 9px}
.v50tl>div:before{content:'';position:absolute;left:-18px;top:5px;width:9px;height:9px;border-radius:50%;background:var(--pri,#1e3a5f)}
.v50lock{text-align:center;padding:24px 10px}.v50lock div{font-size:44px}
.v50ptb{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px}.v50off{font-size:.8em;opacity:.75}
.v50pr{white-space:pre-wrap;line-height:1.75;font-size:1.02em}
@media print{.v50q,.v50tabs,.v50ptb{display:none!important}}
`;document.head.appendChild(s)},'css');

/* ============================ OVERLAY ============================ */
function ov(id,html,wide){const o=G(id);if(o)o.remove();const d=document.createElement('div');d.id=id;d.className='v49ov v50ov';
  d.innerHTML=`<div class=v49box style="${wide?'max-width:980px':''}">${html}</div>`;d.addEventListener('click',e=>{if(e.target===d)close(id)});document.body.appendChild(d);
  safe(()=>{const f=d.querySelector('input:not([type=hidden]):not([tabindex="-1"]),select,textarea');if(f&&innerWidth>700)f.focus()},'focus');return d}
function close(id){const o=G(id);if(o)o.remove();if(id==='v50scan')stopCam()}
window.v50Close=close;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const l=[...document.querySelectorAll('.v50ov')].pop();if(l)close(l.id)}});
const X=id=>`<button type=button style="float:right" onclick="v50Close('${id}')" aria-label="Fermer">✕</button>`;

/* ============================ REGISTRE DES MODULES ============================ */
const NEWM=[['events','Événements & mobilisation','📅','Église'],['suivi','Suivi des membres & visites','🧭','Église'],['talents','Talents & ministères','🎯','Départements'],
 ['tresor','Trésorerie & dîmes (espace restreint)','🔐','Finance'],['matrix','Matrice d’autorisation','🧮','Administration'],['audit','Journal d’audit','🧾','Administration']];
function regAll(){NEWM.forEach(([k,l,ic,g])=>safe(()=>{if(!MODS.some(m=>m[0]===k))MODS.push([k,l]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);IC[k]=ic;
  let gr=GR.find(x=>x[0]===g);if(!gr){gr=[g,[]];GR.push(gr)}if(!gr[1].includes(k))gr[1].push(k)},'reg '+k))}
regAll();setInterval(()=>safe(regAll,'regT'),5000);
const F={view:1,add:1,edit:1,delete:1},V_={view:1},VA={view:1,add:1},VAE={view:1,add:1,edit:1};
const RDEF={events:{pasteur:F,secretaire:F,ancien1:F,ancien:F,ancien_sup:F,departement:V_,tresorier:V_,diacre:V_,diaconesse:V_},
 suivi:{pasteur:F,secretaire:F,ancien1:VAE,ancien:VAE,ancien_sup:VAE},talents:{pasteur:F,secretaire:F,departement:VA,ancien1:V_,ancien:V_},
 tresor:{tresorier:F,pasteur:V_},audit:{pasteur:V_},matrix:{}};
function migrate(){if(typeof db==='undefined'||!db||!Array.isArray(db.users))return;let ch=false;
  db.users.forEach(u=>{if(!u||u.role==='admin')return;u.v50seen=Array.isArray(u.v50seen)?u.v50seen:[];u.actions=u.actions||{};
    NEWM.forEach(([k])=>{if(u.v50seen.includes(k))return;u.v50seen.push(k);ch=true;const r=(RDEF[k]||{})[u.role];
      const cur0=u.actions[k]||{};const nx={view:!!(cur0.view||(r&&r.view)),add:!!(cur0.add||(r&&r.add)),edit:!!(cur0.edit||(r&&r.edit)),delete:!!(cur0.delete||(r&&r.delete))};
      u.actions[k]=nx;u.perms=Array.isArray(u.perms)?u.perms:[];if(nx.view&&!u.perms.includes(k))u.perms.push(k)})});
  if(ch)SAVE()}
setTimeout(()=>safe(migrate,'mig0'),700);setInterval(()=>safe(migrate,'migT'),6000);
safe(()=>{const o=window.app;if(typeof o!=='function'||o.__v50)return;const w=function(){safe(migrate,'migA');window.__v50mid=null;tUnlock=0;tUser='';return o.apply(this,arguments)};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v50=1;window.app=w},'app');

/* =====================================================================
   JOURNAL D'AUDIT (diff automatique à chaque enregistrement, chaîne d'intégrité)
   ===================================================================== */
const AC=['membres','users','entrees','sorties','camp','docs','courrier','cultes','bapteme','transferts','biens','pubFiles','ens','roles','eglises','comptes','depts','acts','ev50','vis50','parc50','tal50','pastoral50','visiteurs','comite','budget'];
const AO=['progSem','progPas','set','apropos'];
const ACL={membres:'Fiche membre',users:'Utilisateur',entrees:'Entrée financière',sorties:'Sortie / dépense',camp:'Camp meeting',docs:'Document',courrier:'Courrier',cultes:'Culte',bapteme:'Baptême',transferts:'Transfert',biens:'Bien',pubFiles:'Document publié',ens:'Enseignement',roles:'Rôle',eglises:'Église',comptes:'Compte',depts:'Département',acts:'Activité',ev50:'Événement',vis50:'Visite pastorale',parc50:'Étape de parcours',tal50:'Talent',pastoral50:'Demande d’assistance',visiteurs:'Visiteur',comite:'Comité',budget:'Budget',progSem:'Programme de la semaine',progPas:'Programme du Pasteur',set:'Paramètres',apropos:'À propos'};
const IGN=/^(_|u$|ts$|last|seen|ping|online|sess|hb$|strikes$|v\d+\w*$|lastAct|lastLogin|actions$)/i;
const SENS=/pw|pass|salt|hash|pin|qrk|bdg|token|secret/i;
function norm(o){if(!o||typeof o!=='object')return o;const r={};Object.keys(o).sort().forEach(k=>{if(IGN.test(k))return;let v=o[k];if(typeof v==='string'&&v.length>400)v='[L'+v.length+':'+v.slice(-24)+']';r[k]=v});return r}
function sig(o){try{return JSON.stringify(norm(o))}catch(e){return ''}}
let SNAP=null,inSync=false;
function snapshot(){if(typeof db==='undefined'||!db)return;const S={};
  AC.forEach(c=>{const a=db[c];if(!Array.isArray(a))return;const m=new Map();a.forEach((r,i)=>{if(r&&typeof r==='object')m.set(String(r.id!=null?r.id:'#'+i),sig(r))});S[c]=m});
  AO.forEach(c=>{const o=db[c];if(!o||typeof o!=='object'||Array.isArray(o))return;const m=new Map();Object.keys(o).forEach(k=>{if(!IGN.test(k))m.set(k,sig(typeof o[k]==='object'?o[k]:{v:o[k]}))});S['o:'+c]=m});SNAP=S}
function fnv(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return ('0000000'+h.toString(16)).slice(-8)}
function chainH(prev,e){const c=Object.assign({},e);delete c.h;return fnv(prev+'|'+JSON.stringify(c))}
function lastH(){const a=db.audit50||[];return a.length?a[a.length-1].h:((db.audit50arch&&db.audit50arch.h)||'00000000')}
function vshow(k,v){if(SENS.test(k))return '••••';if(v==null||v==='')return '∅';if(typeof v==='object'){try{v=JSON.stringify(v)}catch(e){v='[objet]'}}return clip(v,90)}
function labelOf(r){if(!r||typeof r!=='object')return '';return clip(r.nom||r.titre||r.title||r.libelle||r.motif||r.pers||r.objet||r.type||r.login||r.date||'',60)}
function diffObj(a,b){const f=[];const ks=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);ks.forEach(k=>{const x=JSON.stringify(a?a[k]:undefined),y=JSON.stringify(b?b[k]:undefined);if(x!==y)f.push({k,a:vshow(k,a?a[k]:null),b:vshow(k,b?b[k]:null)})});return f.slice(0,30)}
function push(e){const a=ARR('audit50');const w=whoAmI();const en=Object.assign({id:nid(),ts:Date.now(),by:w.by,role:w.role,egl:EG()},e);en.h=chainH(lastH(),en);a.push(en);
  if(a.length>6000){const ov0=a.splice(0,a.length-6000);db.audit50arch={n:((db.audit50arch&&db.audit50arch.n)||0)+ov0.length,h:ov0[ov0.length-1].h}}}
window.v50AuditNote=function(act,txt,col){safe(()=>{push({act:act||'access',col:col||'',rid:'',lab:clip(txt,120),f:[]});SAVE()},'note')};
const SRVM=c=>c==='membres'&&typeof window.__srvMode==='function'&&window.__srvMode();
function auditDiff(){if(!SNAP||inSync||typeof db==='undefined'||!db)return;const old=SNAP;snapshot();const nw=SNAP;let n=0;
  Object.keys(nw).forEach(c=>{const A=old[c]||new Map(),B=nw[c];const isO=c.indexOf('o:')===0,col=isO?c.slice(2):c;
    const getR=id=>{if(isO){const o=db[col]||{};const v=o[id];return typeof v==='object'?v:{v}}return (db[col]||[]).find((r,i)=>String(r&&r.id!=null?r.id:'#'+i)===id)};
    B.forEach((s,id)=>{const p=A.get(id);if(p===s)return;if(n>200)return;const r=getR(id);
      if(p===undefined){if(!old[c]&&!Object.keys(old).length)return;push({act:'create',col,rid:id,lab:(isO||SRVM(col))?id:labelOf(r),f:[]});n++}
      else{let po={};try{po=JSON.parse(p)}catch(e){}const f=diffObj(po,norm(r));if(!f.length)return;
        if(col==='users'&&f.every(x=>x.k==='perms')&&!(Date.now()-(window.__v50usr||0)<8000))return;/* synchronisation automatique des droits par le système */
        push({act:'update',col,rid:id,lab:(isO||SRVM(col))?id:labelOf(r)||labelOf(po),f});n++}});
    A.forEach((s,id)=>{if(B.has(id)||n>200)return;let po={};try{po=JSON.parse(s)}catch(e){}push({act:'delete',col,rid:id,lab:(isO||SRVM(col))?id:labelOf(po),f:[]});n++})});
  if(n)snapshot()}
function hookGS(){const g=window.GS;if(g&&typeof g.beforeSave==='function'&&!g.beforeSave.__v50){const o=g.beforeSave;const w=function(){safe(auditDiff,'diff');const r=o.apply(this,arguments);safe(snapshot,'snap2');return r};w.__v50=1;g.beforeSave=w}
  if(g&&typeof g.sync==='function'&&!g.sync.__v50){const o=g.sync;const w=function(){inSync=true;let r;try{r=o.apply(this,arguments)}catch(e){inSync=false;throw e}Promise.resolve(r).finally(()=>{safe(snapshot,'snapS');inSync=false});return r};w.__v50=1;g.sync=w}
  const rl=window.reload;if(typeof rl==='function'&&!rl.__v50){const w=function(){safe(auditDiff,'diffR');const r=rl.apply(this,arguments);safe(snapshot,'snapR');return r};Object.keys(rl).forEach(x=>{try{w[x]=rl[x]}catch(e){}});w.__v50=1;window.reload=w}}
setTimeout(()=>{safe(snapshot,'snap0');safe(hookGS,'gs')},1500);setInterval(()=>safe(hookGS,'gsT'),4000);
/* sans couche GS : diff périodique de secours */
setInterval(()=>{if(!(window.GS&&window.GS.beforeSave&&window.GS.beforeSave.__v50))safe(auditDiff,'diffT')},4000);
function verifyChain(){const a=db.audit50||[];let p=(db.audit50arch&&db.audit50arch.h)||'00000000';for(let i=0;i<a.length;i++){if(chainH(p,a[i])!==a[i].h)return {ok:false,i,e:a[i]};p=a[i].h}return {ok:true,n:a.length}}

/* =====================================================================
   1. ACTIONS RAPIDES (Accueil + Espace membre + page publique)
   ===================================================================== */
function pastoralNew(){const a=(db.pastoral50||[]).filter(r=>mineE(r)&&r.st==='Nouvelle');return a}
function qaHTML(ctx){const u=ME(),m=curMember();const b=[];
  b.push(`<button type=button class="v50q urg" data-v49free=1 onclick="v50Assist()"><i>🆘</i><span><b>Assistance pastorale</b><small>Prière urgente, visite, maladie, deuil</small></span></button>`);
  if(m)b.push(`<button type=button class=v50q data-v49free=1 onclick="v50Badge()"><i>🪪</i><span><b>Mon badge virtuel</b><small>QR de présence</small></span></button>`);
  if(ctx==='app'&&CAN('events')){const n=upcoming(14).length;b.push(`<button type=button class=v50q data-v49free=1 onclick="go('events')"><i>📅</i><span><b>Événements</b><small>${n?n+' dans les 14 jours':'Planifier, présences'}</small></span>${n?`<em class=v50n>${n}</em>`:''}</button>`)}
  b.push(`<button type=button class=v50q data-v49free=1 onclick="v50Rem()"><i>🔔</i><span><b>Mes rappels</b><small>Dévotion, culte, événements</small></span></button>`);
  b.push(`<button type=button class=v50q data-v49free=1 onclick="v50ProgView()"><i>📖</i><span><b>Programme</b><small>Hors-ligne, image, PDF</small></span></button>`);
  if(m)b.push(`<button type=button class=v50q data-v49free=1 onclick="v50MyTal()"><i>🎯</i><span><b>Mes talents</b><small>Me proposer pour servir</small></span></button>`);
  if(ctx==='app'&&CAN('suivi')){const n=pastoralNew().length;b.push(`<button type=button class=v50q data-v49free=1 onclick="window.__v50tab='dem';go('suivi')"><i>🧭</i><span><b>Demandes à traiter</b><small>Assistance pastorale</small></span>${n?`<em class=v50n>${n}</em>`:''}</button>`)}
  if(ctx==='app'&&CAN('tresor'))b.push(`<button type=button class=v50q data-v49free=1 onclick="go('tresor')"><i>🔐</i><span><b>Trésorerie</b><small>Espace restreint</small></span></button>`);
  return `<div class=card id=v50qa data-v49free=1><h3>⚡ Actions rapides</h3><div class=v50qg>${b.join('')}</div></div>`}
function injectHome(){if(CUR()!=='accueil'||!ME())return;const main=G('main');if(!main||G('v50qa'))return;const first=main.querySelector(':scope > .hero')||main.querySelector(':scope > .card, :scope > div');
  const d=document.createElement('div');d.innerHTML=qaHTML('app');const el=d.firstElementChild;if(first)first.insertAdjacentElement('afterend',el);else main.prepend(el)}
/* navigation contextuelle : tout bouton/lien qui mène vers un module non autorisé est masqué */
function ctxHide(){const u=ME();if(!u||u.role==='admin')return;document.querySelectorAll('#main [onclick*="go("],#root>header [onclick*="go("]').forEach(el=>{
  const m=/go\(\s*['"](\w+)['"]/.exec(el.getAttribute('onclick')||'');if(!m||m[1]==='accueil')return;let ok=true;try{ok=can(m[1])}catch(e){}if(!ok&&el.style.display!=='none'){el.style.display='none';el.dataset.v50h=1}
  else if(ok&&el.dataset.v50h){el.style.display='';delete el.dataset.v50h}})}
/* Espace membre */
safe(()=>{const f=window.memberHome;if(typeof f!=='function'||f.__v50)return;const w=function(mid){window.__v50mid=mid;const r=f.apply(this,arguments);setTimeout(()=>safe(()=>injectMember(mid),'mem'),60);return r};
  Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});w.__v50=1;window.memberHome=w},'memberHome');
function injectMember(mid){if(G('v50qa'))return;const root=G('root');if(!root)return;const cards=root.querySelectorAll('.card');if(!cards.length)return;
  const d=document.createElement('div');d.innerHTML=qaHTML('member')+evMemberCard();const anchor=cards[0];[...d.children].reverse().forEach(el=>anchor.insertAdjacentElement('afterend',el))}
['landing','loginUI'].forEach(n=>safe(()=>{const f=window[n];if(typeof f!=='function'||f.__v50)return;const w=function(){window.__v50mid=null;return f.apply(this,arguments)};Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});w.__v50=1;window[n]=w},'w '+n));
/* Page publique de l'église */
safe(()=>{const f=window.pubHub;if(typeof f!=='function'||f.__v50)return;const w=function(eg){const r=f.apply(this,arguments);safe(()=>{window.__v50pubEg=eg;const c=document.querySelector('#root .login > .card');if(!c||G('v50pub'))return;
  const d=document.createElement('div');d.id='v50pub';d.className='grid';d.innerHTML=`<div class=card style="cursor:pointer;text-align:center" onclick="v50ProgView(window.__v50pubEg)"><div style="font-size:28px">📖</div><b>Programme de la semaine</b><br><small class=mut>Consultable hors-ligne</small></div><div class=card style="cursor:pointer;text-align:center;border:2px solid #b3372f" onclick="v50Assist(window.__v50pubEg)"><div style="font-size:28px">🆘</div><b>Assistance pastorale</b><br><small class=mut>Prière, visite, maladie, deuil</small></div>`;
  const g=c.querySelector('.grid');if(g)g.insertAdjacentElement('afterend',d);else c.appendChild(d)},'pub');return r};Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});w.__v50=1;window.pubHub=w},'pubHub');

/* ---------- Assistance pastorale / urgence ---------- */
const PTYPES=['Prière urgente','Visite pastorale','Cas de maladie','Deuil','Hospitalisation','Difficulté familiale','Autre'];
window.v50Assist=function(egPub){const m=curMember(),u=ME();const eg=egPub||EG()||(m&&m.egl)||'';
  ov('v50as',`${X('v50as')}<h3>🆘 Assistance pastorale</h3><p class=mut><small>Votre demande est transmise immédiatement au pasteur et aux responsables autorisés. Elle reste confidentielle.</small></p>
  <div class=v50f data-eg="${E(eg)}" id=v50asf><label>Type de demande</label><select id=v50at>${PTYPES.map(t=>`<option>${E(t)}</option>`).join('')}</select>
  <label>Niveau d’urgence</label><select id=v50au><option>Urgente</option><option>Très urgente (aujourd’hui)</option><option>Normale</option></select>
  <div class=two><div><label>Votre nom</label><input id=v50an maxlength=80 value="${E((m&&m.nom)||(u&&u.nom)||'')}"></div><div><label>Téléphone</label><input id=v50ap maxlength=30 inputmode=tel value="${E((m&&m.tel)||'')}"></div></div>
  <div class=two><div><label>Personne concernée</label><input id=v50ac maxlength=80 placeholder="Si différente de vous"></div><div><label>Lieu / adresse / hôpital</label><input id=v50al maxlength=120></div></div>
  <label>Message</label><textarea id=v50am rows=4 maxlength=1500 placeholder="Décrivez brièvement la situation…"></textarea>
  <input id=v50ahp tabindex=-1 autocomplete=off style="position:absolute;left:-9999px" aria-hidden=true>
  <p class=v49err id=v50ae></p><p><button class=pri type=button onclick="v50AssistSend()">📨 Envoyer la demande</button></p></div>`)};
window.v50AssistSend=function(){const box=G('v50asf');if(!box)return;const er=t=>{G('v50ae').textContent=t};const eg=box.dataset.eg||EG();
  if((G('v50ahp').value||'').trim())return close('v50as');
  const k='gg50as',now=Date.now();let L=[];try{L=JSON.parse(localStorage.getItem(k)||'[]').filter(t=>now-t<3600000)}catch(e){}if(L.length>=5)return er('Trop de demandes envoyées depuis cet appareil. Réessayez dans une heure ou appelez directement le pasteur.');
  const nom=clip(G('v50an').value.trim(),80),tel=clip(G('v50ap').value.trim(),30),msg=clip(G('v50am').value.trim(),1500);
  if(nom.length<2)return er('Indiquez votre nom.');if(!msg&&!tel)return er('Indiquez un message ou un numéro pour être rappelé.');if(tel&&!/^[+\d][\d\s().-]{5,}$/.test(tel))return er('Numéro de téléphone invalide.');
  if(!ME()){try{reload()}catch(e){}}const w=whoAmI();
  const r={id:nid(),egl:eg,type:G('v50at').value,urg:G('v50au').value,nom,tel,pour:clip(G('v50ac').value.trim(),80),lieu:clip(G('v50al').value.trim(),120),msg,date:T0(),ts:now,by:w.by,byRole:w.role,mid:w.mid||(curMember()||{}).id||'',st:'Nouvelle',hist:[]};
  ARR('pastoral50').push(r);
  ARR('contact').push({id:nid(),egl:eg,pers:nom,tel,sujet:'🆘 Assistance pastorale — '+r.type+' ('+r.urg+')',msg:(r.pour?'Pour : '+r.pour+'\n':'')+(r.lieu?'Lieu : '+r.lieu+'\n':'')+msg,date:T0(),ts:now,par:nom,to:'admin',pub:ME()?0:1,v50as:r.id});
  L.push(now);try{localStorage.setItem(k,JSON.stringify(L))}catch(e){}LOG('Demande d’assistance pastorale : '+r.type+' ('+r.urg+')');SAVE();close('v50as');
  TOAST('✅','Demande transmise','Le pasteur et les responsables ont été notifiés. Si la situation est grave, appelez aussi directement.')};

/* ---------- Badge virtuel ---------- */
function badgeCode(m,force){if(!m)return '';if(!m.bdg||force){m.bdg=rnd(5)+'-'+rnd(5);m.bdgAt=T0();SAVE()}return m.bdg}
window.v50Badge=function(mid){const m=mid?(db.membres||[]).find(x=>x.id===mid):curMember();if(!m)return TOAST('ℹ️','Aucune fiche membre liée','Demandez au secrétariat de lier votre compte à votre fiche membre.');
  const code=badgeCode(m);const qr=(window.v17Qr&&window.v17Qr('GEGISS-BADGE:'+code,230))||'';
  ov('v50bd',`${X('v50bd')}<h3>🪪 Mon badge virtuel</h3><div class=v50badge id=v50bdc><div class=hd>Mission Évangélique des Adventistes du 7ème Jour<b>Église Locale de ${E(m.egl||EG())}</b></div><div class=bd><b style="font-size:1.1em">${E(m.nom)}</b><br><small class=mut>Badge de présence</small><div>${qr}</div><div class=cd>${E(code)}</div><small class=mut>Présentez ce QR à l’entrée : assemblées, séminaires, élections.</small></div></div>
  <p style="text-align:center"><button type=button class=pri onclick="v50BadgeFull()">⛶ Plein écran</button> <button type=button onclick="v50BadgePrint()">🖨 Imprimer</button> <button type=button onclick="v50BadgeNew('${E(m.id)}')">♻ Nouveau code</button></p>
  <p class=mut><small>Ce badge sert uniquement à marquer votre présence : il ne permet pas de se connecter. Si vous pensez qu’il a été copié, générez un nouveau code ; l’ancien devient invalide.</small></p>`)};
window.v50BadgeFull=function(){const c=G('v50bdc');if(!c)return;const d=document.createElement('div');d.className='v50full';d.innerHTML=c.innerHTML.replace('class=hd','class=hd')+'<p><button type=button onclick="this.closest(\'.v50full\').remove()">✕ Fermer</button></p>';d.addEventListener('click',e=>{if(e.target===d)d.remove()});document.body.appendChild(d);safe(()=>{if(d.requestFullscreen)d.requestFullscreen().catch(()=>{})},'fs')};
window.v50BadgePrint=function(){const c=G('v50bdc');if(!c)return;try{printDoc(`<div style="max-width:340px;margin:20px auto;border:1px solid #ccc;border-radius:16px;overflow:hidden;text-align:center;font-family:sans-serif">${c.innerHTML}</div>`)}catch(e){window.print()}};
window.v50BadgeNew=function(mid){if(!confirm('Générer un nouveau code ? L’ancien badge ne sera plus accepté.'))return;const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;badgeCode(m,true);LOG('Badge virtuel régénéré : '+m.nom);v50Badge(mid)};
function memberByBadge(txt){const s=String(txt||'').toUpperCase();const mm=/([A-HJ-NP-Z2-9]{5})-?([A-HJ-NP-Z2-9]{5})/.exec(s);if(!mm)return null;const c=mm[1]+'-'+mm[2];return (db.membres||[]).find(x=>x&&x.bdg===c)||null}

/* ---------- Scanner (caméra + BarcodeDetector, repli : saisie du code) ---------- */
let camStream=null,camLoop=0;
function stopCam(){try{camLoop++;if(camStream)camStream.getTracks().forEach(t=>t.stop())}catch(e){}camStream=null}
window.v50ScanStart=async function(){const box=G('v50sv');if(!box)return;if(!('BarcodeDetector' in window)){G('v50sm').textContent='Ce navigateur ne lit pas les QR nativement : saisissez le code affiché sous le badge, ou utilisez Chrome / Edge sur Android.';return}
  try{const det=new BarcodeDetector({formats:['qr_code']});camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const v=document.createElement('video');v.className='v50vid';v.playsInline=true;v.muted=true;v.srcObject=camStream;box.innerHTML='';box.appendChild(v);await v.play();
    const my=++camLoop;const seen={};const tick=async()=>{if(my!==camLoop||!v.isConnected)return stopCam();try{const r=await det.detect(v);if(r&&r[0]){const t=r[0].rawValue;if(!seen[t]||Date.now()-seen[t]>3000){seen[t]=Date.now();window.__v50onScan&&window.__v50onScan(t)}}}catch(e){}setTimeout(tick,250)};tick()}
  catch(e){G('v50sm').textContent='Caméra indisponible ou refusée. Saisissez le code du badge.'}};
window.v50ScanImg=async function(inp){const f=inp.files&&inp.files[0];inp.value='';if(!f)return;if(!('BarcodeDetector' in window))return TOAST('ℹ️','Lecture QR indisponible','Saisissez le code.');try{const bm=await createImageBitmap(f);const r=await new BarcodeDetector({formats:['qr_code']}).detect(bm);if(r&&r[0])window.__v50onScan&&window.__v50onScan(r[0].rawValue);else TOAST('⚠️','Aucun QR détecté','Reprenez la photo plus nettement.')}catch(e){TOAST('⚠️','Image illisible','')}};
function beep(ok){safe(()=>{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=new A(),o=c.createOscillator(),g=c.createGain();o.frequency.value=ok?880:220;g.gain.value=.08;o.connect(g);g.connect(c.destination);o.start();setTimeout(()=>{o.stop();c.close()},ok?140:320)},'beep');try{navigator.vibrate&&navigator.vibrate(ok?60:[60,60,60])}catch(e){}}

/* =====================================================================
   2a. ÉVÉNEMENTS & MOBILISATION
   ===================================================================== */
const ETYPES=['Campagne d’évangélisation','Séminaire','Élection','Assemblée générale','Culte spécial','Formation','Activité de département','Autre'];
const ESTAT=['Planifié','En cours','Terminé','Annulé'];
const EVTAL={'Campagne d’évangélisation':['Prédicateur','Musicien','Chantre','Technicien son','Technicien vidéo / projection','Secouriste','Accueil / protocole','Photographe'],'Séminaire':['Enseignant / formateur','Technicien son','Accueil / protocole','Secrétariat'],'Élection':['Secrétariat','Accueil / protocole','Informatique'],'Assemblée générale':['Secrétariat','Accueil / protocole','Technicien son'],'Culte spécial':['Musicien','Chantre','Technicien son','Décoration','Accueil / protocole']};
const evAll=()=>(db.ev50||[]).filter(mineE);
function upcoming(days){const t=T0(),lim=new Date(Date.now()+days*864e5).toISOString().slice(0,10);return evAll().filter(e=>e.st!=='Annulé'&&(e.fin||e.date)>=t&&e.date<=lim).sort((a,b)=>(a.date+a.h).localeCompare(b.date+b.h))}
function evMemberCard(){const L=upcoming(30);if(!L.length)return '';return `<div class=card id=v50evm><h3 style="margin:0 0 6px">📅 Prochains événements</h3>${L.slice(0,6).map(e=>`<div class=v49r><b>${E(e.titre)}</b> <span class=v50tag>${E(e.type)}</span><br><small>${E(frd(e.date))}${e.h?' · '+E(e.h):''}${e.lieu?' · '+E(e.lieu):''}</small> <button type=button style="float:right" onclick="v50Ics('${E(e.id)}')">📅 Agenda</button></div>`).join('')}<p class=mut><small>Présentez votre badge virtuel à l’entrée pour enregistrer votre présence.</small></p></div>`}
V.events=function(){if(!CAN('events'))return '<div class=card><p>Accès non autorisé.</p></div>';const q=window.__v50evq||'',fs=window.__v50evs||'';
  const L=evAll().filter(e=>(!fs||e.st===fs)&&(!q||N(e.titre+' '+e.type+' '+e.lieu).includes(N(q)))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const up=upcoming(30);
  const nm=MEMB().length;
  return `<div class=card><div class=row><h2 style="margin:0">📅 Événements & mobilisation</h2><span>${ACT('events','add')?`<button class=pri type=button onclick="v50EvForm()">＋ Nouvel événement</button>`:''}</span></div>
  <p class=mut><small>Campagnes d’évangélisation, séminaires, élections : planification, équipes, présences par badge QR, quorum et rappels.</small></p>
  <div class=v50kp><div><small>À venir (30 j)</small><b>${up.length}</b></div><div><small>Total événements</small><b>${evAll().length}</b></div><div><small>Présences enregistrées</small><b>${evAll().reduce((a,e)=>a+(e.pres||[]).length,0)}</b></div><div><small>Membres de l’église</small><b>${nm}</b></div></div>
  <div class=row><input placeholder="🔎 Rechercher…" value="${E(q)}" oninput="window.__v50evq=this.value;clearTimeout(window.__v50evt);window.__v50evt=setTimeout(()=>{go('events');const i=document.querySelector('#main input');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},350)" style="max-width:280px">
  <select onchange="window.__v50evs=this.value;go('events')"><option value="">Tous les statuts</option>${ESTAT.map(s=>`<option${s===fs?' selected':''}>${s}</option>`).join('')}</select></div></div>
  ${L.length?L.map(e=>{const p=(e.pres||[]).length,obj=+e.obj||0,pc=obj?Math.round(p*100/obj):0;const quo=e.type==='Élection'&&+e.quorum?Math.ceil(nm*(+e.quorum)/100):0;
    return `<div class=card><div class=row><div><b style="font-size:1.05em">${E(e.titre)}</b> <span class=v50tag>${E(e.type)}</span> <span class="v50st ${e.st==='Terminé'?'t':e.st==='Annulé'?'x':e.st==='En cours'?'c':'n'}">${E(e.st||'Planifié')}</span><br>
    <small>📆 ${E(frd(e.date))}${e.fin&&e.fin!==e.date?' → '+E(frd(e.fin)):''}${e.h?' · '+E(e.h):''}${e.lieu?' · 📍 '+E(e.lieu):''}${e.resp?' · 👤 '+E(e.resp):''}</small></div>
    <div><button type=button onclick="v50EvPres('${E(e.id)}')">✅ Présences (${p})</button> <button type=button onclick="v50EvShare('${E(e.id)}')">📲 Rappel</button> <button type=button onclick="v50Ics('${E(e.id)}')">📅 .ics</button>
    ${ACT('events','edit')?`<button type=button onclick="v50EvForm('${E(e.id)}')">✎ Modifier</button>`:''} ${ACT('events','delete')?`<button type=button onclick="v50EvDel('${E(e.id)}')">🗑</button>`:''}</div></div>
    ${obj?`<div class=v49bar><i style="width:${Math.min(100,pc)}%"></i></div><small>${p} / ${obj} participants attendus (${pc} %)</small>`:''}${quo?`<br><small>Quorum : ${p>=quo?'✅ atteint':'⏳ non atteint'} (${p} / ${quo} requis, ${E(e.quorum)} % de ${nm} membres)</small>`:''}
    ${e.desc?`<p style="margin:6px 0 0;white-space:pre-wrap">${E(e.desc)}</p>`:''}${e.equipes?`<p style="margin:4px 0 0;white-space:pre-wrap"><small><b>Équipes :</b> ${E(e.equipes)}</small></p>`:''}${talSuggest(e)}</div>`}).join(''):'<div class=card><p class=mut>Aucun événement.</p></div>'}`};
function talSuggest(e){const need=EVTAL[e.type];if(!need||!(db.tal50||[]).length)return '';const T=(db.tal50||[]).filter(t=>mineE(t)&&t.st!=='À valider');const hits=need.map(n=>[n,T.filter(t=>(t.tal||[]).includes(n))]).filter(x=>x[1].length);
  if(!hits.length)return '';return `<details style="margin-top:6px"><summary><small>🎯 Volontaires suggérés (répertoire des talents)</small></summary>${hits.map(([n,l])=>`<div><small><b>${E(n)}</b> : ${l.slice(0,8).map(t=>E(t.nom)).join(', ')}</small></div>`).join('')}</details>`}
window.v50EvForm=function(id){const e=id?(db.ev50||[]).find(x=>x.id===id):null;if(!ACT('events',e?'edit':'add'))return TOAST('⛔','Action non autorisée','');const v=k=>E(e&&e[k]!=null?e[k]:'');
  ov('v50ef',`${X('v50ef')}<h3>${e?'✎ Modifier':'＋ Nouvel'} événement</h3><div class=v50f><label>Titre *</label><input id=v50e_titre maxlength=120 value="${v('titre')}">
  <div class=two><div><label>Type</label><select id=v50e_type>${ETYPES.map(t=>`<option${e&&e.type===t?' selected':''}>${E(t)}</option>`).join('')}</select></div><div><label>Statut</label><select id=v50e_st>${ESTAT.map(t=>`<option${e&&e.st===t?' selected':''}>${t}</option>`).join('')}</select></div></div>
  <div class=two><div><label>Date de début *</label><input type=date id=v50e_date value="${v('date')}"></div><div><label>Date de fin</label><input type=date id=v50e_fin value="${v('fin')}"></div></div>
  <div class=two><div><label>Heure</label><input type=time id=v50e_h value="${v('h')}"></div><div><label>Lieu</label><input id=v50e_lieu maxlength=120 value="${v('lieu')}"></div></div>
  <div class=two><div><label>Responsable</label><input id=v50e_resp maxlength=80 value="${v('resp')}"></div><div><label>Participants attendus</label><input type=number min=0 max=100000 id=v50e_obj value="${v('obj')}"></div></div>
  <div class=two><div><label>Rappel automatique</label><select id=v50e_rap>${[['0','Aucun'],['1','1 jour avant'],['3','3 jours avant'],['7','1 semaine avant']].map(([a,b])=>`<option value=${a}${e&&String(e.rap)===a?' selected':''}>${b}</option>`).join('')}</select></div><div><label>Quorum (élections, %)</label><input type=number min=0 max=100 id=v50e_quorum value="${v('quorum')}"></div></div>
  <label>Équipes / tâches de mobilisation</label><textarea id=v50e_equipes rows=2 maxlength=1500 placeholder="Accueil : …  Son : …  Prière : …">${v('equipes')}</textarea>
  <label>Description / objectifs</label><textarea id=v50e_desc rows=3 maxlength=3000>${v('desc')}</textarea>
  <p class=v49err id=v50e_err></p><p><button class=pri type=button onclick="v50EvSave('${e?E(e.id):''}')">💾 Enregistrer</button></p></div>`)};
window.v50EvSave=function(id){const e0=id?(db.ev50||[]).find(x=>x.id===id):null;if(!ACT('events',e0?'edit':'add'))return;const g=k=>(G('v50e_'+k).value||'').trim();const er=t=>{G('v50e_err').textContent=t};
  const o={titre:clip(g('titre'),120),type:ETYPES.includes(g('type'))?g('type'):'Autre',st:ESTAT.includes(g('st'))?g('st'):'Planifié',date:g('date'),fin:g('fin'),h:/^\d\d:\d\d$/.test(g('h'))?g('h'):'',lieu:clip(g('lieu'),120),resp:clip(g('resp'),80),obj:Math.max(0,Math.min(100000,parseInt(g('obj'))||0))||'',rap:['0','1','3','7'].includes(g('rap'))?+g('rap'):0,quorum:Math.max(0,Math.min(100,parseInt(g('quorum'))||0))||'',equipes:clip(g('equipes'),1500),desc:clip(g('desc'),3000)};
  if(o.titre.length<3)return er('Titre trop court.');if(!/^\d{4}-\d\d-\d\d$/.test(o.date))return er('Date de début obligatoire.');if(o.fin&&o.fin<o.date)return er('La date de fin précède la date de début.');
  if(e0)Object.assign(e0,o);else ARR('ev50').push(Object.assign({id:nid(),egl:EG(),pres:[],cree:T0(),par:(ME()||{}).nom||''},o));LOG('Événement '+(e0?'modifié':'créé')+' : '+o.titre);SAVE();close('v50ef');go('events')};
window.v50EvDel=function(id){if(!ACT('events','delete'))return;const a=db.ev50||[];const i=a.findIndex(x=>x.id===id);if(i<0||!confirm('Supprimer « '+a[i].titre+' » et ses présences ?'))return;
  try{(db.trash=db.trash||[]).push({t:'Événement',d:a[i],ts:Date.now(),by:(ME()||{}).nom})}catch(e){}LOG('Événement supprimé : '+a[i].titre);a.splice(i,1);SAVE();go('events')};
window.v50EvPres=function(id){const e=(db.ev50||[]).find(x=>x.id===id);if(!e)return;window.__v50curEv=id;e.pres=e.pres||[];const canA=ACT('events','add'),canD=ACT('events','delete');
  const list=()=>e.pres.slice().reverse().map(p=>`<tr><td>${E(p.nom)}</td><td>${E(new Date(p.ts).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))}</td><td>${E(p.how)}</td><td>${canD?`<button type=button onclick="v50PresDel('${E(e.id)}','${E(p.mid)}')">🗑</button>`:''}</td></tr>`).join('');
  ov('v50scan',`${X('v50scan')}<h3>✅ Présences — ${E(e.titre)}</h3><p class=mut><small>${E(frd(e.date))} · <b id=v50pc>${e.pres.length}</b> présent(s)${e.obj?' / '+E(e.obj)+' attendus':''}</small></p>
  ${canA?`<div id=v50sv></div><p id=v50sm class=mut></p><p class=v50ptb><button class=pri type=button onclick="v50ScanStart()">📷 Scanner les badges</button><label class=btn>🖼 Photo du QR<input class=vh type=file accept="image/*" capture=environment onchange="v50ScanImg(this)"></label></p>
  <div class=v50f><div class=two><div><label>Code du badge</label><input id=v50pcode placeholder="XXXXX-XXXXX" autocapitalize=characters onkeydown="if(event.key==='Enter')v50PresCode()"></div><div><label>ou nom du membre</label><input id=v50pnom list=v50ml placeholder="Rechercher…" onkeydown="if(event.key==='Enter')v50PresNom()"></div></div>
  <datalist id=v50ml>${MEMB().slice(0,3000).map(m=>`<option value="${E(m.nom)}">`).join('')}</datalist><p><button type=button onclick="v50PresCode()">Valider le code</button> <button type=button onclick="v50PresNom()">Ajouter par nom</button></p></div>`:'<p class=mut>Lecture seule : droit « Créer » requis pour enregistrer des présences.</p>'}
  <p><button type=button onclick="v50PresCsv('${E(e.id)}')">⬇ Exporter CSV</button> <button type=button onclick="v50PresPrint('${E(e.id)}')">🖨 Imprimer la liste</button></p>
  <div class=v50wrap><table class=v50t><thead><tr><th>Membre</th><th>Heure</th><th>Mode</th><th></th></tr></thead><tbody id=v50pl>${list()}</tbody></table></div>`,true);
  window.__v50onScan=t=>{const m=memberByBadge(t);if(!m){beep(false);G('v50sm').textContent='⚠️ Badge non reconnu (ou ancien code régénéré).';return}markPres(e,m,'Badge QR')};
  window.__v50presRefresh=()=>{const b=G('v50pl');if(b)b.innerHTML=list();const c=G('v50pc');if(c)c.textContent=e.pres.length}};
function markPres(e,m,how){if(!ACT('events','add'))return;if(e.pres.some(p=>p.mid===m.id)){beep(false);const s=G('v50sm');if(s)s.textContent='ℹ️ '+m.nom+' est déjà enregistré(e).';return}
  e.pres.push({mid:m.id,nom:m.nom,ts:Date.now(),how,by:(ME()||{}).nom||''});SAVE();beep(true);const s=G('v50sm');if(s)s.textContent='✅ '+m.nom+' — présence enregistrée.';window.__v50presRefresh&&window.__v50presRefresh()}
window.v50PresCode=function(){const i=G('v50pcode');const m=memberByBadge(i.value);const e=evCurOpen();if(!e)return;if(!m){beep(false);G('v50sm').textContent='⚠️ Code inconnu.';return}markPres(e,m,'Code badge');i.value=''};
window.v50PresNom=function(){const i=G('v50pnom');const m=MEMB().find(x=>N(x.nom)===N(i.value));const e=evCurOpen();if(!e)return;if(!m){G('v50sm').textContent='⚠️ Membre introuvable : choisissez un nom dans la liste.';return}markPres(e,m,'Manuel');i.value=''};
function evCurOpen(){if(!G('v50scan'))return null;return (db.ev50||[]).find(e=>e.id===window.__v50curEv)||null}
window.v50PresDel=function(eid,mid){if(!ACT('events','delete'))return;const e=(db.ev50||[]).find(x=>x.id===eid);if(!e)return;const i=e.pres.findIndex(p=>p.mid===mid);if(i<0)return;if(!confirm('Retirer '+e.pres[i].nom+' de la liste ?'))return;e.pres.splice(i,1);SAVE();window.__v50presRefresh&&window.__v50presRefresh()};
window.v50PresCsv=function(id){const e=(db.ev50||[]).find(x=>x.id===id);if(!e)return;dl('presences_'+(e.date||'')+'.csv',csv([['Événement','Date','Membre','Heure','Mode','Saisi par'],...(e.pres||[]).map(p=>[e.titre,e.date,p.nom,new Date(p.ts).toLocaleString('fr-FR'),p.how,p.by])]),'text/csv;charset=utf-8');v50AuditNote('export','Export des présences : '+e.titre,'ev50')};
window.v50PresPrint=function(id){const e=(db.ev50||[]).find(x=>x.id===id);if(!e)return;printDoc(`<h2>Liste de présence — ${E(e.titre)}</h2><p>${E(e.type)} · ${E(frd(e.date))}${e.lieu?' · '+E(e.lieu):''} · ${(e.pres||[]).length} présent(s)</p><table border=1 cellspacing=0 cellpadding=5 style="border-collapse:collapse;width:100%"><tr><th>#</th><th>Membre</th><th>Heure</th><th>Mode</th></tr>${(e.pres||[]).map((p,i)=>`<tr><td>${i+1}</td><td>${E(p.nom)}</td><td>${E(new Date(p.ts).toLocaleTimeString('fr-FR'))}</td><td>${E(p.how)}</td></tr>`).join('')}</table>`)};
window.v50EvShare=function(id){const e=(db.ev50||[]).find(x=>x.id===id);if(!e)return;const t=`📅 ${e.titre}\n${e.type}\n🗓 ${frd(e.date)}${e.h?' à '+e.h:''}${e.lieu?'\n📍 '+e.lieu:''}${e.desc?'\n\n'+clip(e.desc,400):''}\n\n— Église Locale de ${e.egl||EG()}`;window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank')};
function icsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\r?\n/g,'\\n')}
function icsDT(d,h){return String(d).replace(/-/g,'')+'T'+(h||'09:00').replace(':','')+'00'}
window.v50Ics=function(id){const e=(db.ev50||[]).find(x=>x.id===id);if(!e)return;const lead=(remGet().lead||30);
  const s=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GEGISS//V1.50//FR','BEGIN:VEVENT','UID:'+e.id+'@gegiss','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+icsDT(e.date,e.h),'SUMMARY:'+icsEsc(e.titre),'LOCATION:'+icsEsc(e.lieu),'DESCRIPTION:'+icsEsc(e.type+(e.desc?' — '+e.desc:'')),
   'BEGIN:VALARM','TRIGGER:-PT'+lead+'M','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(e.titre),'END:VALARM',...(e.rap?['BEGIN:VALARM','TRIGGER:-P'+e.rap+'D','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(e.titre),'END:VALARM']:[]),'END:VEVENT','END:VCALENDAR'].join('\r\n');dl('evenement.ics',s,'text/calendar;charset=utf-8')};
/* rappels d'événements à l'ouverture */
function evReminders(){const u=ME();if(!u&&!MEMID())return;const t=T0();let F={};try{F=JSON.parse(localStorage.getItem('gg50evr')||'{}')}catch(e){}let ch=false;
  evAll().forEach(e=>{if(!e.rap||e.st==='Annulé'||e.date<t)return;const d=Math.round((new Date(e.date)-new Date(t))/864e5);if(d>e.rap)return;const k=e.id+'|'+t;if(F[k])return;F[k]=1;ch=true;
    notify('📅 Rappel : '+e.titre,(d===0?'Aujourd’hui':d===1?'Demain':'Dans '+d+' jours')+(e.h?' à '+e.h:'')+(e.lieu?' — '+e.lieu:''))});
  if(ch){try{const keep={};Object.keys(F).filter(k=>k.split('|')[1]>=t).forEach(k=>keep[k]=1);localStorage.setItem('gg50evr',JSON.stringify(keep))}catch(e){}}}
function notify(t,b){TOAST('🔔',t,b);try{if('Notification' in window&&Notification.permission==='granted')new Notification(t,{body:b,tag:'gegiss-'+fnv(t+b)})}catch(e){}try{navigator.vibrate&&navigator.vibrate([120,80,120])}catch(e){}}

/* =====================================================================
   2b. SUIVI DES MEMBRES & VISITES (+ demandes d'assistance)
   ===================================================================== */
const ETAPES=['Premier contact','Étude biblique commencée','Étude biblique terminée','Préparation au baptême','Baptême','Profession de foi','Transfert entrant','Transfert sortant','Engagement dans un département','Responsabilité confiée','Réintégration','Autre'];
const VTYPES=['Visite à domicile','Visite à l’hôpital','Deuil / consolation','Encouragement','Réconciliation','Nouveau membre','Membre absent','Autre'];
const pasOnly=()=>{const u=ME();return u&&(u.role==='admin'||u.role==='pasteur')};
V.suivi=function(){if(!CAN('suivi'))return '<div class=card><p>Accès non autorisé.</p></div>';const tab=window.__v50tab||'parc';const nN=pastoralNew().length;
  const tb=[['parc','🧬 Parcours des membres'],['vis','🏠 Visites pastorales'],['dem','🆘 Demandes d’assistance'+(nN?' ('+nN+')':'')],['bil','📊 Bilan']];
  return `<div class=card><h2 style="margin:0 0 4px">🧭 Suivi des membres & visites</h2><div class=v50tabs>${tb.map(([k,l])=>`<button type=button class="${k===tab?'on':''}" onclick="window.__v50tab='${k}';go('suivi')">${l}</button>`).join('')}</div></div>${tab==='vis'?visHTML():tab==='dem'?demHTML():tab==='bil'?bilHTML():parcHTML()}`};
function parcHTML(){const mid=window.__v50pm||'';const m=mid&&(db.membres||[]).find(x=>x.id===mid);
  let h=`<div class=card><div class=v50f><label>Choisir un membre</label><input list=v50ml2 placeholder="Nom du membre…" value="${E(m?m.nom:'')}" onchange="const x=(db.membres||[]).find(y=>(y.nom||'').trim().toLowerCase()===this.value.trim().toLowerCase());window.__v50pm=x?x.id:'';go('suivi')"><datalist id=v50ml2>${MEMB().map(x=>`<option value="${E(x.nom)}">`).join('')}</datalist></div></div>`;
  if(!m)return h+`<div class=card><p class=mut>Sélectionnez un membre pour voir son parcours : baptême, étude biblique, transferts, visites, engagements et historique des modifications de sa fiche.</p></div>`;
  const ev=[];const nm=N(m.nom);
  if(m.dateBapt||m.bapt)ev.push({d:m.dateBapt||m.bapt,t:'Baptême',n:'Fiche membre'});if(m.dateAdh||m.adhesion)ev.push({d:m.dateAdh||m.adhesion,t:'Adhésion',n:'Fiche membre'});
  (db.bapteme||[]).filter(b=>N(b.nom||b.pers)===nm).forEach(b=>ev.push({d:b.date||'',t:'Baptême',n:'Registre des baptêmes'+(b.lieu?' · '+b.lieu:'')}));
  (db.transferts||[]).filter(t=>N(t.nom||t.pers||t.membre)===nm).forEach(t=>ev.push({d:t.date||'',t:'Transfert'+(t.dir?' ('+t.dir+')':''),n:(t.de||t.from||'')+(t.vers||t.to?' → '+(t.vers||t.to):'')+(t.st?' · '+t.st:'')}));
  (db.parc50||[]).filter(p=>p.mid===m.id).forEach(p=>ev.push({d:p.date,t:p.etape,n:p.note,id:p.id}));
  (db.vis50||[]).filter(v=>v.mid===m.id&&(!v.conf||pasOnly()||v.par===(ME()||{}).nom)).forEach(v=>ev.push({d:v.date,t:'🏠 '+v.type,n:(v.motif||'')+(v.vis?' — par '+v.vis:'')}));
  (db.tal50||[]).filter(t=>t.mid===m.id).forEach(t=>ev.push({d:t.date||'',t:'🎯 Talents déclarés',n:(t.tal||[]).join(', ')}));
  (db.ev50||[]).forEach(e=>{if((e.pres||[]).some(p=>p.mid===m.id))ev.push({d:e.date,t:'✅ Présent : '+e.titre,n:e.type})});
  ev.sort((a,b)=>String(b.d).localeCompare(String(a.d)));
  const au=CAN('audit')||isAdm()?(db.audit50||[]).filter(a=>a.col==='membres'&&a.rid===m.id).slice(-15).reverse():[];
  return h+`<div class=card><div class=row><h3 style="margin:0">🧬 ${E(m.nom)}</h3>${ACT('suivi','add')?`<span><button class=pri type=button onclick="v50ParcForm('${E(m.id)}')">＋ Ajouter une étape</button> <button type=button onclick="v50VisForm('','${E(m.id)}')">＋ Visite</button></span>`:''}</div>
  <small class=mut>${E(m.statut||'')}${m.tel?' · '+E(m.tel):''}${m.dept?' · '+E(m.dept):''}</small>
  <div class=v50tl style="margin-top:10px">${ev.length?ev.map(x=>`<div><b>${E(x.t)}</b> <small class=mut>${E(frd(x.d))}</small>${x.n?`<br><small>${E(x.n)}</small>`:''}${x.id&&ACT('suivi','delete')?` <button type=button onclick="v50ParcDel('${E(x.id)}')" title="Supprimer">🗑</button>`:''}</div>`).join(''):'<div class=mut>Aucune étape enregistrée.</div>'}</div></div>
  ${au.length?`<div class=card><h4 style="margin:0 0 6px">🧾 Historique des modifications de la fiche</h4>${au.map(a=>`<div class=v49r><small>${E(new Date(a.ts).toLocaleString('fr-FR'))} · <b>${E(a.by)}</b> (${E(a.role)}) · ${E({create:'création',update:'modification',delete:'suppression'}[a.act]||a.act)}${a.f&&a.f.length?' : '+a.f.map(f=>E(f.k)).join(', '):''}</small></div>`).join('')}</div>`:''}`}
window.v50ParcForm=function(mid){if(!ACT('suivi','add'))return;ov('v50pf',`${X('v50pf')}<h3>＋ Étape du parcours</h3><div class=v50f><label>Étape</label><select id=v50p_e>${ETAPES.map(t=>`<option>${E(t)}</option>`).join('')}</select><label>Date</label><input type=date id=v50p_d value="${T0()}"><label>Note</label><textarea id=v50p_n rows=3 maxlength=800></textarea><p><button class=pri type=button onclick="v50ParcSave('${E(mid)}')">💾 Enregistrer</button></p></div>`)};
window.v50ParcSave=function(mid){if(!ACT('suivi','add'))return;const e=G('v50p_e').value,d=G('v50p_d').value;if(!ETAPES.includes(e)||!/^\d{4}-\d\d-\d\d$/.test(d))return TOAST('⚠️','Date invalide','');ARR('parc50').push({id:nid(),egl:EG(),mid,etape:e,date:d,note:clip(G('v50p_n').value.trim(),800),par:(ME()||{}).nom||''});SAVE();close('v50pf');go('suivi')};
window.v50ParcDel=function(id){if(!ACT('suivi','delete'))return;const a=db.parc50||[];const i=a.findIndex(x=>x.id===id);if(i<0||!confirm('Supprimer cette étape ?'))return;a.splice(i,1);SAVE();go('suivi')};
function visHTML(){const L=(db.vis50||[]).filter(v=>mineE(v)&&(!v.conf||pasOnly()||v.par===(ME()||{}).nom)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));const t=T0();
  const lastV={};(db.vis50||[]).forEach(v=>{if(v.mid&&(!lastV[v.mid]||v.date>lastV[v.mid]))lastV[v.mid]=v.date});const six=new Date(Date.now()-182*864e5).toISOString().slice(0,10);
  const nv=MEMB().filter(m=>!lastV[m.id]||lastV[m.id]<six);const prog=L.filter(v=>v.next&&v.next>=t).sort((a,b)=>a.next.localeCompare(b.next));
  return `<div class=card><div class=row><h3 style="margin:0">🏠 Registre des visites pastorales</h3>${ACT('suivi','add')?`<button class=pri type=button onclick="v50VisForm()">＋ Nouvelle visite</button>`:''}</div>
  <div class=v50kp><div><small>Visites enregistrées</small><b>${L.length}</b></div><div><small>Ce mois-ci</small><b>${L.filter(v=>String(v.date).slice(0,7)===t.slice(0,7)).length}</b></div><div><small>Prochaines visites prévues</small><b>${prog.length}</b></div><div><small>Membres non visités depuis 6 mois</small><b>${nv.length}</b></div></div>
  ${prog.length?`<p><b>📌 Visites prévues :</b> ${prog.slice(0,8).map(v=>E(frd(v.next))+' — '+E(v.nom)).join(' · ')}</p>`:''}
  ${nv.length?`<details><summary>👥 Membres à visiter en priorité (${nv.length})</summary><p>${nv.slice(0,60).map(m=>`<span class=v50chip${ACT('suivi','add')?` onclick="v50VisForm('','${E(m.id)}')"`:''}>${E(m.nom)}</span>`).join('')}</p></details>`:''}</div>
  <div class=card><div class=v50wrap><table class=v50t><thead><tr><th>Date</th><th>Membre</th><th>Type</th><th>Visiteur(s)</th><th>Motif / compte rendu</th><th>Suite</th><th></th></tr></thead><tbody>${L.map(v=>`<tr><td>${E(frd(v.date))}</td><td>${E(v.nom)}${v.conf?' 🔒':''}</td><td>${E(v.type)}</td><td>${E(v.vis)}</td><td>${E(v.motif)}${v.cr?`<br><small>${E(clip(v.cr,200))}</small>`:''}</td><td>${E(v.suite||'')}${v.next?`<br><small>→ ${E(frd(v.next))}</small>`:''}</td><td>${ACT('suivi','edit')?`<button type=button onclick="v50VisForm('${E(v.id)}')">✎</button>`:''}${ACT('suivi','delete')?`<button type=button onclick="v50VisDel('${E(v.id)}')">🗑</button>`:''}</td></tr>`).join('')||'<tr><td colspan=7 class=mut>Aucune visite.</td></tr>'}</tbody></table></div></div>`}
window.v50VisForm=function(id,mid,dem){const v=id?(db.vis50||[]).find(x=>x.id===id):null;if(!ACT('suivi',v?'edit':'add'))return TOAST('⛔','Action non autorisée','');const m=mid&&(db.membres||[]).find(x=>x.id===mid);const d=dem&&(db.pastoral50||[]).find(x=>x.id===dem);const g=k=>E(v&&v[k]!=null?v[k]:'');
  ov('v50vf',`${X('v50vf')}<h3>${v?'✎ Modifier la':'＋ Nouvelle'} visite pastorale</h3><div class=v50f><label>Membre visité *</label><input id=v50v_nom list=v50ml3 maxlength=80 value="${v?g('nom'):E(m?m.nom:(d?(d.pour||d.nom):''))}"><datalist id=v50ml3>${MEMB().map(x=>`<option value="${E(x.nom)}">`).join('')}</datalist>
  <div class=two><div><label>Date *</label><input type=date id=v50v_date value="${v?g('date'):T0()}"></div><div><label>Type</label><select id=v50v_type>${VTYPES.map(t=>`<option${(v&&v.type===t)||(!v&&d&&/deuil/i.test(d.type)&&/Deuil/.test(t))||(!v&&d&&/maladie|hospital/i.test(d.type)&&/hôpital/.test(t))?' selected':''}>${E(t)}</option>`).join('')}</select></div></div>
  <label>Visiteur(s)</label><input id=v50v_vis maxlength=120 value="${v?g('vis'):E((ME()||{}).nom||'')}"><label>Motif</label><input id=v50v_motif maxlength=200 value="${v?g('motif'):E(d?d.type+(d.msg?' — '+clip(d.msg,120):''):'')}">
  <label>Compte rendu</label><textarea id=v50v_cr rows=3 maxlength=3000>${g('cr')}</textarea>
  <div class=two><div><label>Suite à donner</label><input id=v50v_suite maxlength=200 value="${g('suite')}"></div><div><label>Prochaine visite</label><input type=date id=v50v_next value="${g('next')}"></div></div>
  <label style="font-weight:400"><input type=checkbox id=v50v_conf style="width:auto"${v&&v.conf?' checked':''}> 🔒 Confidentiel (visible uniquement par le pasteur, l’administrateur et l’auteur)</label>
  <p class=v49err id=v50v_err></p><p><button class=pri type=button onclick="v50VisSave('${v?E(v.id):''}','${E(dem||'')}')">💾 Enregistrer</button></p></div>`)};
window.v50VisSave=function(id,dem){const v0=id?(db.vis50||[]).find(x=>x.id===id):null;if(!ACT('suivi',v0?'edit':'add'))return;const g=k=>(G('v50v_'+k).value||'').trim();const er=t=>{G('v50v_err').textContent=t};
  const nom=clip(g('nom'),80);if(nom.length<2)return er('Indiquez le membre visité.');if(!/^\d{4}-\d\d-\d\d$/.test(g('date')))return er('Date invalide.');const m=MEMB().find(x=>N(x.nom)===N(nom));
  const o={nom,mid:m?m.id:'',date:g('date'),type:VTYPES.includes(g('type'))?g('type'):'Autre',vis:clip(g('vis'),120),motif:clip(g('motif'),200),cr:clip(g('cr'),3000),suite:clip(g('suite'),200),next:/^\d{4}-\d\d-\d\d$/.test(g('next'))?g('next'):'',conf:G('v50v_conf').checked};
  if(v0)Object.assign(v0,o);else ARR('vis50').push(Object.assign({id:nid(),egl:EG(),par:(ME()||{}).nom||'',dem:dem||''},o));
  if(dem){const d=(db.pastoral50||[]).find(x=>x.id===dem);if(d){d.st='En cours';(d.hist=d.hist||[]).push({ts:Date.now(),by:(ME()||{}).nom,t:'Visite planifiée le '+frd(o.date)})}}
  LOG('Visite pastorale '+(v0?'modifiée':'enregistrée')+' : '+nom);SAVE();close('v50vf');go('suivi')};
window.v50VisDel=function(id){if(!ACT('suivi','delete'))return;const a=db.vis50||[];const i=a.findIndex(x=>x.id===id);if(i<0||!confirm('Supprimer cette visite ?'))return;a.splice(i,1);SAVE();go('suivi')};
function demHTML(){const fs=window.__v50ds||'';const L=(db.pastoral50||[]).filter(r=>mineE(r)&&(!fs||r.st===fs)).sort((a,b)=>(a.st==='Traitée')-(b.st==='Traitée')||b.ts-a.ts);
  return `<div class=card><div class=row><h3 style="margin:0">🆘 Demandes d’assistance pastorale</h3><select onchange="window.__v50ds=this.value;go('suivi')"><option value="">Toutes</option>${['Nouvelle','En cours','Traitée'].map(s=>`<option${s===fs?' selected':''}>${s}</option>`).join('')}</select></div><p class=mut><small>Demandes envoyées depuis l’accueil, l’espace membre ou la page publique (bouton 🆘).</small></p></div>
  ${L.map(r=>`<div class=card style="border-left:4px solid ${r.st==='Nouvelle'?'#b3372f':r.st==='En cours'?'#c8962e':'#1e7d3a'}"><div class=row><div><b>${E(r.type)}</b> <span class="v50st ${r.st==='Nouvelle'?'n':r.st==='En cours'?'c':'t'}">${E(r.st)}</span> <span class=v50tag>${E(r.urg)}</span><br>
  <small>${E(new Date(r.ts).toLocaleString('fr-FR'))} · de <b>${E(r.nom)}</b>${r.tel?` · <a href="tel:${E(String(r.tel).replace(/[^\d+]/g,''))}">📞 ${E(r.tel)}</a>`:''}${r.pour?' · pour '+E(r.pour):''}${r.lieu?' · 📍 '+E(r.lieu):''} · ${E(r.byRole||'')}</small></div>
  <div>${ACT('suivi','edit')?`${r.st!=='En cours'&&r.st!=='Traitée'?`<button type=button onclick="v50DemSt('${E(r.id)}','En cours')">▶ Prendre en charge</button>`:''} ${r.st!=='Traitée'?`<button type=button onclick="v50DemSt('${E(r.id)}','Traitée')">✔ Traitée</button>`:''}`:''} ${ACT('suivi','add')?`<button type=button onclick="v50VisForm('','${E(r.mid||'')}','${E(r.id)}')">🏠 Planifier une visite</button>`:''}</div></div>
  ${r.msg?`<p style="white-space:pre-wrap;margin:6px 0">${E(r.msg)}</p>`:''}${(r.hist||[]).length?`<small class=mut>${r.hist.map(h=>E(new Date(h.ts).toLocaleString('fr-FR'))+' · '+E(h.by)+' : '+E(h.t)).join('<br>')}</small>`:''}</div>`).join('')||'<div class=card><p class=mut>Aucune demande.</p></div>'}`}
window.v50DemSt=function(id,st){if(!ACT('suivi','edit'))return;const r=(db.pastoral50||[]).find(x=>x.id===id);if(!r)return;const note=st==='Traitée'?prompt('Note de clôture (facultatif) :',''):'';r.st=st;r.resp=(ME()||{}).nom;(r.hist=r.hist||[]).push({ts:Date.now(),by:(ME()||{}).nom,t:st+(note?' — '+clip(note,300):'')});SAVE();go('suivi')};
function bilHTML(){const P=(db.parc50||[]).filter(mineE);const cnt=ETAPES.map(e=>[e,new Set(P.filter(p=>p.etape===e).map(p=>p.mid)).size]).filter(x=>x[1]);const D=(db.pastoral50||[]).filter(mineE);const V0=(db.vis50||[]).filter(mineE);
  const byM={};V0.forEach(v=>{const k=String(v.date).slice(0,7);byM[k]=(byM[k]||0)+1});const months=Object.keys(byM).sort().slice(-12);const mx=Math.max(1,...months.map(k=>byM[k]));
  return `<div class=card><h3 style="margin:0 0 6px">📊 Bilan du suivi</h3><div class=v50kp><div><small>Demandes reçues</small><b>${D.length}</b></div><div><small>Demandes non traitées</small><b>${D.filter(d=>d.st!=='Traitée').length}</b></div><div><small>Visites (12 mois)</small><b>${months.reduce((a,k)=>a+byM[k],0)}</b></div><div><small>Membres suivis</small><b>${new Set(P.map(p=>p.mid)).size}</b></div></div>
  <h4>Parcours (membres par étape)</h4>${cnt.length?cnt.map(([e,n])=>`<div><small>${E(e)} — <b>${n}</b></small><div class="v49bar b"><i style="width:${Math.round(n*100/Math.max(...cnt.map(x=>x[1])))}%"></i></div></div>`).join(''):'<p class=mut>Aucune étape saisie.</p>'}
  <h4>Visites par mois</h4>${months.map(k=>`<div><small>${E(k)} — ${byM[k]}</small><div class=v49bar><i style="width:${Math.round(byM[k]*100/mx)}%"></i></div></div>`).join('')||'<p class=mut>—</p>'}</div>`}

/* =====================================================================
   2c. TALENTS & MINISTÈRES
   ===================================================================== */
const TALS=['Prédicateur','Enseignant / formateur','Musicien','Chantre','Chef de chœur','Technicien son','Technicien vidéo / projection','Photographe','Informatique','Secrétariat','Comptabilité','Secouriste','Infirmier / santé','Accueil / protocole','Décoration','Cuisine','Couture','Chauffeur','Traducteur / interprète','Moniteur d’enfants','Conseil / écoute','Bricolage / bâtiment','Évangélisation porte-à-porte','Autre'];
const NIV=['Débutant','Intermédiaire','Confirmé','Expert'];const DISPO=['Sabbat','Semaine','Soirées','Ponctuel'];
const deptNames=()=>{const s=new Set();(db.depts||[]).forEach(d=>{const n=d&&(d.nom||d.name||d);if(n&&typeof n==='string'&&mineE(d))s.add(n)});return [...s].sort()};
V.talents=function(){if(!CAN('talents'))return '<div class=card><p>Accès non autorisé.</p></div>';const f=window.__v50tf||'',q=window.__v50tq||'',dp=window.__v50td||'';
  const T=(db.tal50||[]).filter(mineE);const L=T.filter(t=>(!f||(t.tal||[]).includes(f))&&(!dp||(t.depts||[]).includes(dp))&&(!q||N(t.nom+' '+(t.tal||[]).join(' ')+' '+(t.note||'')).includes(N(q))));const pend=T.filter(t=>t.st==='À valider');
  const cnt={};T.forEach(t=>(t.tal||[]).forEach(x=>cnt[x]=(cnt[x]||0)+1));
  return `<div class=card><div class=row><h2 style="margin:0">🎯 Talents & ministères</h2><span>${ACT('talents','add')?`<button class=pri type=button onclick="v50TalForm()">＋ Ajouter un talent</button>`:''} <button type=button onclick="v50TalCsv()">⬇ CSV</button> <button type=button onclick="v50TalPrint()">🖨</button></span></div>
  <p class=mut><small>Répertoire des compétences des membres pour faciliter les affectations dans les départements et la mobilisation des événements.</small></p>
  <div class=v50kp><div><small>Membres répertoriés</small><b>${T.length}</b></div><div><small>Compétences distinctes</small><b>${Object.keys(cnt).length}</b></div><div><small>Déclarations à valider</small><b>${pend.length}</b></div><div><small>Sans affectation</small><b>${T.filter(t=>!(t.depts||[]).length).length}</b></div></div>
  <p>${Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).map(k=>`<span class="v50chip${k===f?' on':''}" data-t="${E(k)}" onclick="window.__v50tf=(window.__v50tf===this.dataset.t?'':this.dataset.t);go('talents')">${E(k)} · ${cnt[k]}</span>`).join('')}</p>
  <div class=row><input placeholder="🔎 Rechercher…" value="${E(q)}" onchange="window.__v50tq=this.value;go('talents')" style="max-width:260px"><select onchange="window.__v50td=this.value;go('talents')"><option value="">Tous les départements</option>${deptNames().map(d=>`<option${d===dp?' selected':''}>${E(d)}</option>`).join('')}</select></div></div>
  <div class=card><div class=v50wrap><table class=v50t><thead><tr><th>Membre</th><th>Talents</th><th>Niveau</th><th>Disponibilité</th><th>Affectations</th><th>Statut</th><th></th></tr></thead><tbody>${L.map(t=>`<tr><td><b>${E(t.nom)}</b>${t.tel?`<br><small>${E(t.tel)}</small>`:''}</td><td>${(t.tal||[]).map(x=>`<span class=v50chip>${E(x)}</span>`).join('')}${t.note?`<br><small class=mut>${E(t.note)}</small>`:''}</td><td>${E(t.niv||'')}</td><td>${E((t.dispo||[]).join(', '))}</td><td>${E((t.depts||[]).join(', '))||'<span class=mut>—</span>'}</td><td>${t.st==='À valider'?'<span class="v50st c">À valider</span>':'<span class="v50st t">Validé</span>'}</td>
  <td>${ACT('talents','edit')?`<button type=button onclick="v50TalForm('${E(t.id)}')">✎</button>${t.st==='À valider'?`<button type=button onclick="v50TalOk('${E(t.id)}')" title="Valider">✔</button>`:''}`:''}${ACT('talents','delete')?`<button type=button onclick="v50TalDel('${E(t.id)}')">🗑</button>`:''}</td></tr>`).join('')||'<tr><td colspan=7 class=mut>Aucun talent répertorié.</td></tr>'}</tbody></table></div></div>`};
function talFormHTML(t,self,m){const has=x=>t&&(t.tal||[]).includes(x);const hd=x=>t&&(t.dispo||[]).includes(x);const hp=x=>t&&(t.depts||[]).includes(x);
  return `<div class=v50f>${self?`<p><b>${E(m.nom)}</b></p>`:`<label>Membre *</label><input id=v50t_nom list=v50ml4 maxlength=80 value="${E(t?t.nom:'')}"><datalist id=v50ml4>${MEMB().map(x=>`<option value="${E(x.nom)}">`).join('')}</datalist>`}
  <label>Talents / compétences *</label><div>${TALS.map(x=>`<label style="display:inline-block;font-weight:400;margin:2px 10px 2px 0"><input type=checkbox class=v50tc value="${E(x)}" style="width:auto"${has(x)?' checked':''}> ${E(x)}</label>`).join('')}</div>
  <div class=two><div><label>Niveau</label><select id=v50t_niv>${NIV.map(x=>`<option${t&&t.niv===x?' selected':''}>${x}</option>`).join('')}</select></div><div><label>Disponibilité</label><div>${DISPO.map(x=>`<label style="display:inline-block;font-weight:400;margin-right:8px"><input type=checkbox class=v50td value="${x}" style="width:auto"${hd(x)?' checked':''}> ${x}</label>`).join('')}</div></div></div>
  ${self?'':`<label>Affectation(s) aux départements</label><div>${deptNames().map(x=>`<label style="display:inline-block;font-weight:400;margin:2px 10px 2px 0"><input type=checkbox class=v50tp value="${E(x)}" style="width:auto"${hp(x)?' checked':''}> ${E(x)}</label>`).join('')||'<small class=mut>Aucun département enregistré.</small>'}</div>`}
  <label>Précisions (instrument, diplôme, expérience…)</label><input id=v50t_note maxlength=300 value="${E(t?t.note||'':'')}"><p class=v49err id=v50t_err></p></div>`}
window.v50TalForm=function(id){const t=id?(db.tal50||[]).find(x=>x.id===id):null;if(!ACT('talents',t?'edit':'add'))return TOAST('⛔','Action non autorisée','');
  ov('v50tf',`${X('v50tf')}<h3>${t?'✎ Modifier':'＋ Ajouter'} un talent</h3>${talFormHTML(t,false)}<p><button class=pri type=button onclick="v50TalSave('${t?E(t.id):''}')">💾 Enregistrer</button></p>`)};
function readTal(){const c=s=>[...document.querySelectorAll('#v50tf '+s+':checked,#v50mt '+s+':checked')].map(x=>x.value);return {tal:c('.v50tc').filter(x=>TALS.includes(x)),dispo:c('.v50td').filter(x=>DISPO.includes(x)),depts:c('.v50tp'),niv:NIV.includes((G('v50t_niv')||{}).value)?G('v50t_niv').value:'',note:clip(((G('v50t_note')||{}).value||'').trim(),300)}}
window.v50TalSave=function(id){const t0=id?(db.tal50||[]).find(x=>x.id===id):null;if(!ACT('talents',t0?'edit':'add'))return;const er=x=>{G('v50t_err').textContent=x};const o=readTal();const nom=clip(G('v50t_nom').value.trim(),80);
  const m=MEMB().find(x=>N(x.nom)===N(nom));if(!m)return er('Choisissez un membre existant dans la liste.');if(!o.tal.length)return er('Cochez au moins un talent.');
  const ex=(db.tal50||[]).find(x=>x.mid===m.id&&x!==t0);if(ex&&!t0)return er('Ce membre est déjà répertorié : modifiez sa fiche.');
  Object.assign(o,{nom:m.nom,mid:m.id,tel:m.tel||''});if(t0)Object.assign(t0,o,{st:'Validé'});else ARR('tal50').push(Object.assign({id:nid(),egl:EG(),date:T0(),st:'Validé',par:(ME()||{}).nom||''},o));SAVE();close('v50tf');go('talents')};
window.v50TalOk=function(id){if(!ACT('talents','edit'))return;const t=(db.tal50||[]).find(x=>x.id===id);if(!t)return;t.st='Validé';t.valPar=(ME()||{}).nom;SAVE();go('talents')};
window.v50TalDel=function(id){if(!ACT('talents','delete'))return;const a=db.tal50||[];const i=a.findIndex(x=>x.id===id);if(i<0||!confirm('Retirer '+a[i].nom+' du répertoire ?'))return;a.splice(i,1);SAVE();go('talents')};
window.v50MyTal=function(){const m=curMember();if(!m)return TOAST('ℹ️','Aucune fiche membre liée','');const t=(db.tal50||[]).find(x=>x.mid===m.id);
  ov('v50mt',`${X('v50mt')}<h3>🎯 Mes talents</h3><p class=mut><small>Indiquez comment vous aimeriez servir. Votre déclaration sera validée par un responsable.</small></p>${talFormHTML(t,true,m)}<p><button class=pri type=button onclick="v50MyTalSave()">📨 Envoyer</button></p>`)};
window.v50MyTalSave=function(){const m=curMember();if(!m)return;const o=readTal();if(!o.tal.length){G('v50t_err').textContent='Cochez au moins un talent.';return}const t=(db.tal50||[]).find(x=>x.mid===m.id);
  if(t){Object.assign(t,{tal:o.tal,dispo:o.dispo,niv:o.niv,note:o.note,st:'À valider',date:T0()})}else ARR('tal50').push({id:nid(),egl:m.egl||EG(),mid:m.id,nom:m.nom,tel:m.tel||'',tal:o.tal,dispo:o.dispo,niv:o.niv,note:o.note,depts:[],date:T0(),st:'À valider',par:m.nom});
  LOG('Déclaration de talents : '+m.nom,m.nom,'Membre');SAVE();close('v50mt');TOAST('✅','Merci','Votre déclaration a été transmise aux responsables.')};
window.v50TalCsv=function(){if(!CAN('talents'))return;const T=(db.tal50||[]).filter(mineE);dl('talents.csv',csv([['Membre','Téléphone','Talents','Niveau','Disponibilité','Affectations','Statut'],...T.map(t=>[t.nom,t.tel,(t.tal||[]).join(', '),t.niv,(t.dispo||[]).join(', '),(t.depts||[]).join(', '),t.st])]),'text/csv;charset=utf-8');v50AuditNote('export','Export du répertoire des talents','tal50')};
window.v50TalPrint=function(){const T=(db.tal50||[]).filter(mineE);printDoc(`<h2>Répertoire des talents & ministères — ${E(EG())}</h2><table border=1 cellspacing=0 cellpadding=5 style="border-collapse:collapse;width:100%"><tr><th>Membre</th><th>Talents</th><th>Niveau</th><th>Disponibilité</th><th>Affectations</th></tr>${T.map(t=>`<tr><td>${E(t.nom)}</td><td>${E((t.tal||[]).join(', '))}</td><td>${E(t.niv)}</td><td>${E((t.dispo||[]).join(', '))}</td><td>${E((t.depts||[]).join(', '))}</td></tr>`).join('')}</table>`)};

/* =====================================================================
   2d. TRÉSORERIE & DÎMES — espace restreint (ré-authentification)
   ===================================================================== */
let tUnlock=0,tFails=0,tUser='';const TLOCK=10*60000;
const tOpen=()=>{const u=ME();if(!u||u.id!==tUser){tUnlock=0;return false}return !!tUnlock&&Date.now()<tUnlock};
document.addEventListener('pointerdown',()=>{if(tUnlock&&CUR()==='tresor'&&Date.now()<tUnlock)tUnlock=Date.now()+TLOCK},true);
setInterval(()=>{if(tUnlock&&Date.now()>tUnlock){tUnlock=0;if(CUR()==='tresor'&&ME()){try{go('tresor')}catch(e){}}}},15000);
window.v50TUnlock=function(){const u=ME();if(!u)return;const pw=(G('v50tpw')||{}).value||'';let ok=false;try{ok=!!pwOK(u,pw)}catch(e){ok=false}
  if(!ok){tFails++;LOG('Trésorerie restreinte : mot de passe incorrect ('+tFails+'/5)');v50AuditNote('access','Échec d’accès à la Trésorerie restreinte ('+tFails+'/5)','tresor');if(tFails>=5){tFails=0;SAVE();TOAST('⛔','Trop d’essais','Vous êtes déconnecté par sécurité.');try{out()}catch(e){}return}G('v50terr').textContent='Mot de passe incorrect ('+tFails+'/5).';return}
  tFails=0;tUnlock=Date.now()+TLOCK;tUser=ME().id;v50AuditNote('access','Ouverture de la Trésorerie restreinte','tresor');go('tresor')};
window.v50TLock=function(){tUnlock=0;go('tresor')};
function finRows(){const own0=a=>{try{return own(a||[])}catch(e){return (a||[]).filter(mineE)}};
  const E1=own0(db.entrees).map(e=>({d:String(e.date||''),dev:e.dev||'USD',v:+e.montant||0,t:['Dîme','Offrande'].includes(e.type)?e.type:'Autre',p:e.pers||''}));
  const C1=own0(db.camp).map(e=>({d:String(e.date||''),dev:e.dev||'USD',v:+e.montant||0,t:'Camp meeting',p:e.pers||''}));
  const S1=own0(db.sorties).filter(o=>o.st==='Archivée').map(o=>({d:String(o.dp||o.date||''),dev:o.dev||'USD',v:+o.montant||0,t:o.motif||o.cat||'Dépense'}));return {ent:[...E1,...C1].filter(x=>x.v>0),sor:S1.filter(x=>x.v>0)}}
V.tresor=function(){if(!CAN('tresor'))return '<div class=card><p>Accès non autorisé.</p></div>';
  if(!tOpen())return `<div class=card><div class=v50lock><div>🔐</div><h2>Trésorerie & dîmes — espace restreint</h2><p class=mut>Confirmez votre identité pour accéder aux contributions. Verrouillage automatique après 10 minutes d’inactivité. Chaque accès est inscrit au journal d’audit.</p>
  <div class=v50f style="max-width:320px;margin:0 auto"><input type=password id=v50tpw autocomplete=current-password placeholder="Votre mot de passe" onkeydown="if(event.key==='Enter')v50TUnlock()"><p class=v49err id=v50terr></p><button class=pri type=button onclick="v50TUnlock()">Déverrouiller</button></div></div></div>`;
  const y=window.__v50ty||String(new Date().getFullYear()),mo=window.__v50tm||'',dev=window.__v50tdv||'USD';const R=finRows();const inP=x=>x.d.slice(0,4)===y&&(!mo||x.d.slice(5,7)===mo)&&x.dev===dev;
  const ent=R.ent.filter(inP),sor=R.sor.filter(inP);const sum=(a,f)=>a.filter(f||(()=>1)).reduce((s,x)=>s+x.v,0);
  const py=String(+y-1),inPP=x=>x.d.slice(0,4)===py&&(!mo||x.d.slice(5,7)===mo)&&x.dev===dev;const dPrev=sum(R.ent.filter(inPP),x=>x.t==='Dîme');
  const dim=sum(ent,x=>x.t==='Dîme'),off=sum(ent,x=>x.t==='Offrande'),aut=sum(ent,x=>x.t==='Autre'),cmp=sum(ent,x=>x.t==='Camp meeting'),te=sum(ent),ts=sum(sor);
  const contrib={};ent.forEach(x=>{if(x.p)contrib[x.p]=(contrib[x.p]||0)+x.v});const CL=Object.entries(contrib).sort((a,b)=>b[1]-a[1]);const names=ACT('tresor','edit');
  const months=[...Array(12)].map((_,i)=>String(i+1).padStart(2,'0'));const MN=['Janv.','Févr.','Mars','Avr.','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
  const yrs=[...new Set([...R.ent,...R.sor].map(x=>x.d.slice(0,4)).filter(x=>/^\d{4}$/.test(x)).concat([String(new Date().getFullYear())]))].sort().reverse();
  const mrow=k=>{const f=x=>x.d.slice(0,4)===y&&x.d.slice(5,7)===k&&x.dev===dev;const a=R.ent.filter(f),s=R.sor.filter(f);return [sum(a,x=>x.t==='Dîme'),sum(a,x=>x.t==='Offrande'),sum(a,x=>x.t==='Autre'||x.t==='Camp meeting'),sum(s)]};
  window.__v50trep={y,mo,dev,dim,off,aut,cmp,te,ts,n:CL.length,months:months.map(k=>[k,...mrow(k)]),dPrev};
  return `<div class=card><div class=row><h2 style="margin:0">🔐 Trésorerie & dîmes</h2><span><button type=button onclick="v50TRep()">🖨 Rapport pour le comité</button> ${names?`<button type=button onclick="v50TCsv()">⬇ CSV</button>`:''} <button type=button onclick="v50TLock()">🔒 Verrouiller</button></span></div>
  <div class=row style="margin-top:6px"><select onchange="window.__v50ty=this.value;go('tresor')">${yrs.map(x=>`<option${x===y?' selected':''}>${x}</option>`).join('')}</select><select onchange="window.__v50tm=this.value;go('tresor')"><option value="">Toute l’année</option>${months.map((k,i)=>`<option value=${k}${k===mo?' selected':''}>${MN[i]}</option>`).join('')}</select><select onchange="window.__v50tdv=this.value;go('tresor')">${(typeof DEV!=='undefined'?DEV:['USD','CDF','EUR']).map(d=>`<option${d===dev?' selected':''}>${d}</option>`).join('')}</select></div>
  <div class=v50kp><div><small>Dîmes</small><b>${fmtN(dim)} ${dev}</b>${dPrev?`<br><small class="${dim>=dPrev?'v49up':'v49dn'}">${dim>=dPrev?'▲':'▼'} ${Math.round((dim-dPrev)*100/dPrev)} % vs ${py}</small>`:''}</div><div><small>Offrandes</small><b>${fmtN(off)} ${dev}</b></div><div><small>Autres + camp meeting</small><b>${fmtN(aut+cmp)} ${dev}</b></div><div><small>Total entrées</small><b>${fmtN(te)} ${dev}</b></div><div><small>Dépenses payées</small><b>${fmtN(ts)} ${dev}</b></div><div><small>Solde de la période</small><b class="${te-ts>=0?'v49up':'v49dn'}">${fmtN(te-ts)} ${dev}</b></div><div><small>Contributeurs</small><b>${CL.length}</b></div></div></div>
  ${mo?'':`<div class=card><h3 style="margin:0 0 6px">📆 Évolution mensuelle ${E(y)} (${E(dev)})</h3><div class=v50wrap><table class=v50t><thead><tr><th>Mois</th><th>Dîmes</th><th>Offrandes</th><th>Autres</th><th>Dépenses</th><th>Solde</th></tr></thead><tbody>${months.map((k,i)=>{const r=mrow(k);const s=r[0]+r[1]+r[2]-r[3];return `<tr><td>${MN[i]}</td><td>${fmtN(r[0])}</td><td>${fmtN(r[1])}</td><td>${fmtN(r[2])}</td><td>${fmtN(r[3])}</td><td class="${s>=0?'':'v49dn'}">${fmtN(s)}</td></tr>`}).join('')}</tbody></table></div></div>`}
  <div class=card><h3 style="margin:0 0 6px">👥 Contributions ${names?'par membre':'(anonymisées)'}</h3>${names?'':'<p class=mut><small>Les noms sont masqués : seul le droit « Modifier » sur ce module permet de les voir (trésorier).</small></p>'}
  <div class=v50wrap><table class=v50t><thead><tr><th>#</th><th>Contributeur</th><th>Total ${E(dev)}</th><th>Part</th></tr></thead><tbody>${CL.slice(0,300).map(([p,v],i)=>`<tr><td>${i+1}</td><td>${names?E(p):'Contributeur n° '+(i+1)}</td><td>${fmtN(v)}</td><td>${te?Math.round(v*1000/te)/10:0} %</td></tr>`).join('')||'<tr><td colspan=4 class=mut>Aucune contribution sur la période.</td></tr>'}</tbody></table></div></div>`};
window.v50TRep=function(){if(!CAN('tresor')||!tOpen())return;const r=window.__v50trep;if(!r)return;const MN=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  v50AuditNote('export','Rapport financier comité imprimé ('+r.y+(r.mo?'-'+r.mo:'')+' '+r.dev+')','tresor');
  printDoc(`<div style="font-family:Georgia,serif"><p style="text-align:center;margin:0">Mission Évangélique des Adventistes du 7ème Jour</p><h2 style="text-align:center;margin:4px 0">Église Locale de ${E(EG())}</h2><h3 style="text-align:center">Rapport financier pour le comité de gestion — ${r.mo?E(MN[+r.mo-1])+' ':''}${E(r.y)} (${E(r.dev)})</h3>
  <table border=1 cellspacing=0 cellpadding=6 style="border-collapse:collapse;width:100%"><tr><th align=left>Rubrique</th><th align=right>Montant</th></tr><tr><td>Dîmes</td><td align=right>${fmtN(r.dim)}</td></tr><tr><td>Offrandes</td><td align=right>${fmtN(r.off)}</td></tr><tr><td>Autres entrées</td><td align=right>${fmtN(r.aut)}</td></tr><tr><td>Camp meeting</td><td align=right>${fmtN(r.cmp)}</td></tr><tr><th align=left>Total des entrées</th><th align=right>${fmtN(r.te)}</th></tr><tr><td>Dépenses payées (archivées)</td><td align=right>${fmtN(r.ts)}</td></tr><tr><th align=left>Solde de la période</th><th align=right>${fmtN(r.te-r.ts)}</th></tr><tr><td>Nombre de contributeurs</td><td align=right>${r.n}</td></tr></table>
  ${r.mo?'':`<h4>Détail mensuel</h4><table border=1 cellspacing=0 cellpadding=5 style="border-collapse:collapse;width:100%"><tr><th>Mois</th><th>Dîmes</th><th>Offrandes</th><th>Autres</th><th>Dépenses</th></tr>${r.months.map((m,i)=>`<tr><td>${MN[i]}</td><td align=right>${fmtN(m[1])}</td><td align=right>${fmtN(m[2])}</td><td align=right>${fmtN(m[3])}</td><td align=right>${fmtN(m[4])}</td></tr>`).join('')}</table>`}
  <p style="font-size:.85em">Rapport anonymisé (aucun nom de contributeur) généré le ${E(new Date().toLocaleString('fr-FR'))} par ${E((ME()||{}).nom||'')} — source : registre des entrées et sorties de GEGISS.</p>
  <table style="width:100%;margin-top:40px"><tr><td align=center>Le Trésorier<br><br>__________________</td><td align=center>Le Pasteur<br><br>__________________</td><td align=center>Le Président du comité<br><br>__________________</td></tr></table></div>`)};
window.v50TCsv=function(){if(!ACT('tresor','edit')||!tOpen())return;const R=finRows();dl('contributions.csv',csv([['Date','Type','Contributeur','Montant','Devise'],...R.ent.map(x=>[x.d,x.t,x.p,x.v,x.dev])]),'text/csv;charset=utf-8');v50AuditNote('export','Export CSV des contributions nominatives','tresor')};

/* =====================================================================
   3. PROGRAMME HEBDOMADAIRE : image Story, PDF parchemin, hors-ligne, rappels
   ===================================================================== */
function progOf(eg){eg=eg||EG()||(curMember()||{}).egl||'';let p=null;try{p=db.progSem&&db.progSem[eg]}catch(e){}
  if(!p){try{const k=Object.keys(db.progSem||{}).find(x=>N(x)===N(eg));if(k)p=db.progSem[k]}catch(e){}}
  if(p&&p.contenu){try{const c=JSON.parse(localStorage.getItem('gg50prog')||'{}');if(!c[eg]||c[eg].contenu!==p.contenu||c[eg].maj!==p.maj){c[eg]={contenu:p.contenu,maj:p.maj||'',par:p.par||'',saved:Date.now()};localStorage.setItem('gg50prog',JSON.stringify(c))}}catch(e){}return Object.assign({eg,off:false},p)}
  try{const c=JSON.parse(localStorage.getItem('gg50prog')||'{}');const k=Object.keys(c).find(x=>N(x)===N(eg));if(k)return Object.assign({eg,off:true},c[k])}catch(e){}return null}
function offInfo(eg){try{const c=JSON.parse(localStorage.getItem('gg50prog')||'{}');const k=Object.keys(c).find(x=>N(x)===N(eg));if(k)return 'Disponible hors-ligne · enregistré sur cet appareil le '+new Date(c[k].saved).toLocaleString('fr-FR')}catch(e){}return ''}
const ptb=eg=>`<div class=v50ptb data-v49free=1 data-eg="${E(eg)}"><button type=button onclick="v50Story(this.parentNode.dataset.eg)">🖼 Image Story</button><button type=button onclick="v50ProgPdf(this.parentNode.dataset.eg)">📄 PDF parchemin</button><button type=button onclick="v50Rem()">🔔 Rappels</button></div><div class=v50off>📶 ${E(offInfo(eg)||'Sera disponible hors-ligne après la première consultation')}</div>`;
window.v50ProgView=function(eg){const p=progOf(eg);eg=(p&&p.eg)||eg||EG();
  ov('v50pv',`${X('v50pv')}<div class=v49book><div class=card><h3 style="margin:0 0 6px">🗓️ Programme de la semaine</h3><small class=mut>Église Locale de ${E(eg)}</small>
  ${p?`<div class=v50pr style="margin-top:8px">${E(p.contenu)}</div><p class=mut><small>Mis à jour le ${E(frd(p.maj))}${p.par?' par '+E(p.par):''}${p.off?' · copie hors-ligne':''}</small></p>`:'<p class=mut>Aucun programme publié pour le moment.</p>'}</div></div>${p?ptb(eg):''}`)};
function injectProg(){if(CUR()!=='calendrier')return;const main=G('main');if(!main||G('v50ptbx'))return;const h=[...main.querySelectorAll('h2,h3')].find(x=>/Programme de la semaine/.test(x.textContent));if(!h)return;const card=h.closest('.card');if(!card)return;
  const p=progOf(EG());if(!p)return;const d=document.createElement('div');d.id='v50ptbx';d.innerHTML=ptb(EG());card.appendChild(d)}
function wrapLines(ctx,text,maxW){const out=[];String(text).split(/\r?\n/).forEach(par=>{if(!par.trim()){out.push('');return}let line='';par.split(/\s+/).forEach(w=>{const t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});out.push(line)});return out}
window.v50Story=async function(eg){const p=progOf(eg);if(!p)return TOAST('ℹ️','Aucun programme','');const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#f6ecd2');g.addColorStop(.55,'#efe0bb');g.addColorStop(1,'#e2cc98');x.fillStyle=g;x.fillRect(0,0,W,H);
  const rg=x.createRadialGradient(W/2,H/2,H*.2,W/2,H/2,H*.75);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(110,70,20,.28)');x.fillStyle=rg;x.fillRect(0,0,W,H);
  x.fillStyle='#1e3a5f';x.fillRect(0,0,W,250);x.fillStyle='#c8962e';x.fillRect(0,250,W,8);
  x.fillStyle='#fff';x.textAlign='center';x.font='600 34px Georgia, serif';x.fillText('Mission Évangélique des Adventistes du 7ème Jour',W/2,92);x.font='bold 50px Georgia, serif';x.fillText(clip('Église Locale de '+p.eg,40),W/2,168);x.font='30px sans-serif';x.fillText('Programme de la semaine',W/2,220);
  x.strokeStyle='rgba(179,55,47,.55)';x.lineWidth=3;x.beginPath();x.moveTo(140,300);x.lineTo(140,H-170);x.stroke();
  let fs=46;let lines;x.textAlign='left';for(;fs>=26;fs-=2){x.font=fs+'px "Segoe UI", Roboto, sans-serif';lines=wrapLines(x,p.contenu,W-140-110);if(lines.length*fs*1.6<H-300-230)break}
  const lh=Math.round(fs*1.6);x.strokeStyle='rgba(120,90,40,.22)';x.lineWidth=2;for(let yy=330+lh;yy<H-180;yy+=lh){x.beginPath();x.moveTo(60,yy+10);x.lineTo(W-60,yy+10);x.stroke()}
  x.fillStyle='#2b2118';lines.forEach((l,i)=>{x.fillText(l,170,330+lh*(i+1))});
  x.textAlign='center';x.fillStyle='#5a4630';x.font='28px sans-serif';x.fillText('Mis à jour le '+frd(p.maj)+' · GEGISS',W/2,H-90);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)return;const file=new File([blob],'programme_semaine.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Programme de la semaine'});return}}catch(e){if(e&&e.name==='AbortError')return}
  dl('programme_semaine.png',blob);TOAST('🖼','Image prête','Image 1080×1920 téléchargée : partagez-la en Story WhatsApp / Facebook.')};
window.v50ProgPdf=function(eg){const p=progOf(eg);if(!p)return;printDoc(`<style>@page{margin:14mm}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style><div style="background:#f4e9cf;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 29px,rgba(120,90,40,.2) 29px,rgba(120,90,40,.2) 30px);border:1px solid #c9b07a;border-radius:10px;padding:26px 30px 26px 70px;position:relative;font-family:'Segoe UI',Roboto,sans-serif;color:#2b2118;min-height:240mm;box-shadow:inset 0 0 60px rgba(110,70,20,.25)">
  <div style="position:absolute;left:50px;top:0;bottom:0;border-left:2px solid rgba(179,55,47,.5)"></div><p style="text-align:center;margin:0;font-family:Georgia,serif">Mission Évangélique des Adventistes du 7ème Jour</p><h2 style="text-align:center;margin:4px 0 2px;font-family:Georgia,serif;color:#1e3a5f">Église Locale de ${E(p.eg)}</h2><h3 style="text-align:center;margin:0 0 18px;font-family:Georgia,serif">Programme de la semaine</h3>
  <div style="white-space:pre-wrap;line-height:30px;font-size:15px">${E(p.contenu)}</div><p style="margin-top:30px;font-size:12px;opacity:.75">Mis à jour le ${E(frd(p.maj))}${p.par?' par '+E(p.par):''}</p></div>`)};

/* ---------- Rappels (par appareil) ---------- */
const RDEF0={dev:{on:false,h:'05:30',l:'Dévotion Matinale',d:'*'},sab:{on:false,h:'09:00',l:'Culte du Sabbat',d:6},pri:{on:false,h:'17:30',l:'Réunion de prière',d:3},lead:30,ev:true};
function remGet(){let r={};try{r=JSON.parse(localStorage.getItem('gg50rem')||'{}')}catch(e){}const o=JSON.parse(JSON.stringify(RDEF0));['dev','sab','pri'].forEach(k=>{if(r[k])Object.assign(o[k],r[k])});if(r.lead)o.lead=r.lead;if(r.ev===false)o.ev=false;return o}
window.v50Rem=function(){const r=remGet();const perm='Notification' in window?Notification.permission:'unsupported';const DN=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Sabbat'];
  const row=k=>`<div class=v49r><label style="font-weight:600"><input type=checkbox id=v50r_${k} style="width:auto"${r[k].on?' checked':''}> ${E(r[k].l)}</label> <small class=mut>${r[k].d==='*'?'chaque jour':'chaque '+DN[r[k].d]}</small> à <input type=time id=v50r_${k}h value="${E(r[k].h)}" style="width:auto"></div>`;
  ov('v50rm',`${X('v50rm')}<h3>🔔 Mes rappels</h3><p class=mut><small>Réglages propres à cet appareil. Les notifications s’affichent quand GEGISS est ouvert ; pour être averti même application fermée, ajoutez les rappels à l’agenda du téléphone (.ics).</small></p>
  <div class=v50f>${row('dev')}${row('sab')}${row('pri')}<label style="font-weight:400"><input type=checkbox id=v50r_ev style="width:auto"${r.ev?' checked':''}> Rappels des événements de l’église</label>
  <label>M’avertir</label><select id=v50r_lead>${[10,15,30,45,60,120].map(n=>`<option value=${n}${n===+r.lead?' selected':''}>${n} minutes avant</option>`).join('')}</select>
  <p>${perm==='granted'?'✅ Notifications autorisées':perm==='denied'?'⛔ Notifications bloquées dans le navigateur (paramètres du site)':perm==='unsupported'?'ℹ️ Notifications non prises en charge : rappel par message dans l’application':`<button type=button onclick="Notification.requestPermission().then(()=>v50Rem())">Autoriser les notifications</button>`}</p>
  <p><button class=pri type=button onclick="v50RemSave()">💾 Enregistrer</button> <button type=button onclick="v50RemIcs()">📅 Ajouter à mon agenda (.ics)</button> <button type=button onclick="v50RemTest()">Tester</button></p></div>`)};
window.v50RemSave=function(){const r=remGet();['dev','sab','pri'].forEach(k=>{r[k].on=G('v50r_'+k).checked;const h=G('v50r_'+k+'h').value;if(/^\d\d:\d\d$/.test(h))r[k].h=h});r.ev=G('v50r_ev').checked;r.lead=+G('v50r_lead').value||30;
  try{localStorage.setItem('gg50rem',JSON.stringify(r))}catch(e){}close('v50rm');TOAST('✅','Rappels enregistrés',['dev','sab','pri'].filter(k=>r[k].on).map(k=>r[k].l+' '+r[k].h).join(' · ')||'Aucun rappel actif')};
window.v50RemTest=function(){notify('🔔 Test de rappel','Les rappels fonctionnent sur cet appareil.')};
window.v50RemIcs=function(){const r=remGet();const BD=['SU','MO','TU','WE','TH','FR','SA'];const t=new Date();const ds=t.getFullYear()+String(t.getMonth()+1).padStart(2,'0')+String(t.getDate()).padStart(2,'0');const ev=[];
  ['dev','sab','pri'].forEach(k=>{const x=r[k];if(!x.on)return;ev.push('BEGIN:VEVENT','UID:gegiss-'+k+'@gegiss','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+ds+'T'+x.h.replace(':','')+'00','DURATION:PT1H','RRULE:'+(x.d==='*'?'FREQ=DAILY':'FREQ=WEEKLY;BYDAY='+BD[x.d]),'SUMMARY:'+icsEsc(x.l),'BEGIN:VALARM','TRIGGER:-PT'+r.lead+'M','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(x.l),'END:VALARM','END:VEVENT')});
  if(!ev.length)return TOAST('ℹ️','Aucun rappel coché','Cochez au moins un rappel puis enregistrez.');dl('rappels_gegiss.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GEGISS//V1.50//FR',...ev,'END:VCALENDAR'].join('\r\n'),'text/calendar;charset=utf-8')};
function remTick(){const r=remGet();const now=new Date();let F={};try{F=JSON.parse(localStorage.getItem('gg50remf')||'{}')}catch(e){}const day=T0();let ch=false;
  ['dev','sab','pri'].forEach(k=>{const x=r[k];if(!x.on)return;if(x.d!=='*'&&now.getDay()!==x.d)return;const [hh,mm]=x.h.split(':').map(Number);const t=new Date(now);t.setHours(hh,mm,0,0);const d=t-now;
    if(d<=r.lead*60000&&d>-60000&&!F[k+day]){F[k+day]=1;ch=true;notify('🔔 '+x.l,d>60000?'Commence dans '+Math.round(d/60000)+' minutes ('+x.h+')':'Commence maintenant ('+x.h+')')}});
  if(ch){Object.keys(F).forEach(k=>{if(k.slice(-10)<day)delete F[k]});try{localStorage.setItem('gg50remf',JSON.stringify(F))}catch(e){}}
  if(r.ev)safe(evReminders,'evr')}
setInterval(()=>safe(remTick,'rem'),20000);setTimeout(()=>safe(remTick,'rem0'),3000);

/* =====================================================================
   4a. MATRICE D'AUTORISATION (Voir / Créer / Modifier / Supprimer)
   ===================================================================== */
const ACTS=[['view','Voir','Lecture seule'],['add','Créer','Ajouter un enregistrement'],['edit','Modifier','Mettre à jour'],['delete','Supprimer','Droits restreints']];
const MXSKIP=['superadmin','annFed','fedView'];
function mxMods(){const seen=new Set(),out=[];GR.forEach(g=>{const L=g[1].filter(k=>ALL.includes(k)&&!MXSKIP.includes(k)&&!seen.has(k));L.forEach(k=>seen.add(k));if(L.length)out.push([g[0],L])});
  const rest=ALL.filter(k=>!seen.has(k)&&!MXSKIP.includes(k));if(rest.length)out.push(['Autres modules',rest]);return out}
const mxCanEdit=t=>{const u=ME();if(!u||!t)return false;if(t.role==='admin'||t.id===u.id)return false;return u.role==='admin'||ACT('matrix','edit')};
const mxCanGrant=(k,a)=>{const u=ME();return u&&(u.role==='admin'||ACT(k,a))};
const lb=k=>{try{return (IC[k]||'')+' '+lab(k)}catch(e){return k}};
V.matrix=function(){if(!CAN('matrix'))return '<div class=card><p>Accès non autorisé.</p></div>';const us=(db.users||[]).filter(u=>u&&!u.archived&&(isAdm()||mineE({egl:u.eglise})));const sel=window.__v50mu&&us.find(u=>u.id===window.__v50mu)||us.find(u=>u.role!=='admin')||us[0];
  if(!sel)return '<div class=card><p class=mut>Aucun utilisateur.</p></div>';try{initActions(sel)}catch(e){}const ed=mxCanEdit(sel);const A=sel.actions||{};
  const tot=a=>ALL.filter(k=>!MXSKIP.includes(k)&&(sel.role==='admin'||(A[k]&&A[k][a]))).length;
  return `<div class=card><h2 style="margin:0 0 4px">🧮 Matrice d’autorisation</h2><p class=mut><small>Cochez pour accorder, décochez pour retirer : l’effet est immédiat (menu, boutons et écrans de l’utilisateur). « Créer », « Modifier » et « Supprimer » activent automatiquement « Voir » ; retirer « Voir » retire tout. Chaque changement est inscrit au journal d’audit.</small></p>
  <div class=row><label style="margin:0">Utilisateur</label><select onchange="window.__v50mu=this.value;go('matrix')">${us.map(u=>`<option value="${E(u.id)}"${u===sel?' selected':''}>${E(u.nom||u.login)} — ${E((()=>{try{return roleLabel(u.role)}catch(e){return u.role}})())}${u.eglise?' · '+E(u.eglise):''}</option>`).join('')}</select>
  ${ed?`<select onchange="if(this.value)v50MxCopy(this.value);this.value=''"><option value="">Copier les droits de…</option>${us.filter(u=>u!==sel&&u.role!=='admin').map(u=>`<option value="${E(u.id)}">${E(u.nom||u.login)}</option>`).join('')}</select><button type=button onclick="v50MxRole()">↺ Modèle du rôle</button><button type=button onclick="v50MxAll(false)">✖ Tout retirer</button>`:''}</div>
  <div class=v50kp>${ACTS.map(([a,l])=>`<div><small>${l}</small><b>${tot(a)}</b> <small>modules</small></div>`).join('')}</div>
  ${sel.role==='admin'?'<p><b>👑 Administrateur : accès total à tous les modules (non modifiable).</b></p>':sel.id===(ME()||{}).id?'<p class=mut>Vous ne pouvez pas modifier vos propres droits.</p>':!ed?'<p class=mut>Lecture seule : droit « Modifier » requis sur ce module.</p>':''}</div>
  <div class=card><div class=v50wrap><table class="v50t v50mx"><thead><tr><th>Module</th>${ACTS.map(([a,l,t])=>`<th class=c title="${t}">${l}<br><small style="font-weight:400">${t}</small></th>`).join('')}<th class=c>Tout</th></tr></thead><tbody>
  ${mxMods().map(([g,L])=>`<tr class=g><td>${E(g)}</td>${ACTS.map(([a])=>`<td class=c>${ed?`<input type=checkbox title="Tout le groupe" ${L.every(k=>A[k]&&A[k][a])?'checked':''} data-g="${E(g)}" onchange="v50MxGrp(this.dataset.g,'${a}',this.checked)">`:''}</td>`).join('')}<td></td></tr>
  ${L.map(k=>`<tr><td>${E(lb(k))}</td>${ACTS.map(([a])=>{const on=sel.role==='admin'||!!(A[k]&&A[k][a]);return `<td class=c><input type=checkbox data-k="${E(k)}" data-a="${a}" ${on?'checked':''} ${ed&&mxCanGrant(k,a)?'':'disabled'} onchange="v50MxSet('${E(k)}','${a}',this.checked)"></td>`}).join('')}<td class=c>${ed?`<input type=checkbox ${ACTS.every(([a])=>A[k]&&A[k][a])?'checked':''} onchange="v50MxRow('${E(k)}',this.checked)">`:''}</td></tr>`).join('')}`).join('')}</tbody></table></div></div>`};
function mxTarget(){const us=db.users||[];return us.find(u=>u.id===window.__v50mu)||us.find(u=>u.role!=='admin')}
function mxApply(t,k,a,v){if(!mxCanEdit(t)||!ALL.includes(k)||MXSKIP.includes(k))return false;if(v&&!mxCanGrant(k,a))return false;t.actions=t.actions||{};const o=t.actions[k]=t.actions[k]||{view:false,add:false,edit:false,delete:false};
  if(a==='view'&&!v){o.view=o.add=o.edit=o.delete=false}else{o[a]=!!v;if(v)o.view=true}t.perms=Array.isArray(t.perms)?t.perms:[];const i=t.perms.indexOf(k);if(o.view&&i<0)t.perms.push(k);if(!o.view&&i>=0)t.perms.splice(i,1);return true}
function mxDone(t,txt){LOG('Droits modifiés ('+t.nom+') : '+txt);safe(()=>push({act:'update',col:'users',rid:t.id,lab:(t.nom||t.login||'')+' — droits',f:[{k:'droits',a:'',b:clip(txt,90)}]}),'mxa');SAVE();go('matrix');TOAST('✅','Droits appliqués',t.nom+' — '+txt)}
window.v50MxSet=function(k,a,v){const t=mxTarget();if(!mxApply(t,k,a,v)){TOAST('⛔','Modification refusée','Vous ne pouvez accorder que des droits que vous possédez.');return go('matrix')}mxDone(t,lab(k)+' · '+ACTS.find(x=>x[0]===a)[1]+' : '+(v?'accordé':'retiré'))};
window.v50MxRow=function(k,v){const t=mxTarget();if(!mxCanEdit(t))return;if(v)ACTS.forEach(([a])=>mxApply(t,k,a,true));else mxApply(t,k,'view',false);mxDone(t,lab(k)+' : '+(v?'tous les droits':'aucun droit'))};
window.v50MxGrp=function(g,a,v){const t=mxTarget();if(!mxCanEdit(t))return;const grp=mxMods().find(x=>x[0]===g);if(!grp)return;grp[1].forEach(k=>mxApply(t,k,a,v));mxDone(t,'groupe '+g+' · '+ACTS.find(x=>x[0]===a)[1]+' : '+(v?'accordé':'retiré'))};
window.v50MxAll=function(){const t=mxTarget();if(!mxCanEdit(t)||!confirm('Retirer tous les droits de '+t.nom+' ? (l’accueil reste accessible)'))return;ALL.forEach(k=>{if(k!=='accueil')mxApply(t,k,'view',false)});mxDone(t,'tous les droits retirés')};
window.v50MxRole=function(){const t=mxTarget();if(!mxCanEdit(t))return;let P=[];try{P=roleDefPerms(t.role)||[]}catch(e){P=(DEF[t.role]||[])}if(!confirm('Réappliquer le modèle du rôle à '+t.nom+' ? Les droits actuels seront remplacés.'))return;
  ALL.forEach(k=>{if(MXSKIP.includes(k))return;const on=P.includes(k);if(on)ACTS.forEach(([a])=>mxApply(t,k,a,true));else mxApply(t,k,'view',false)});mxDone(t,'modèle du rôle réappliqué')};
window.v50MxCopy=function(src){const t=mxTarget(),s=(db.users||[]).find(u=>u.id===src);if(!mxCanEdit(t)||!s)return;try{initActions(s)}catch(e){}if(!confirm('Copier les droits de '+s.nom+' vers '+t.nom+' ?'))return;
  ALL.forEach(k=>{if(MXSKIP.includes(k))return;const o=(s.actions||{})[k]||{};mxApply(t,k,'view',false);ACTS.forEach(([a])=>{if(o[a])mxApply(t,k,a,true)})});mxDone(t,'droits copiés depuis '+s.nom)};

/* =====================================================================
   4b. JOURNAL D'AUDIT — consultation
   ===================================================================== */
const ACTL={create:'Création',update:'Modification',delete:'Suppression',access:'Accès',export:'Export'};
V.audit=function(){if(!CAN('audit'))return '<div class=card><p>Accès non autorisé.</p></div>';safe(auditDiff,'diffV');const f=window.__v50af||{};const A=(db.audit50||[]).filter(a=>isAdm()||mineE(a));
  const L=A.filter(a=>(!f.u||a.by===f.u)&&(!f.c||a.col===f.c)&&(!f.a||a.act===f.a)&&(!f.d1||new Date(a.ts).toISOString().slice(0,10)>=f.d1)&&(!f.d2||new Date(a.ts).toISOString().slice(0,10)<=f.d2)&&(!f.q||N(a.lab+' '+a.by+' '+(a.f||[]).map(x=>x.k).join(' ')).includes(N(f.q)))).slice().reverse();
  const users=[...new Set(A.map(a=>a.by))].sort(),cols=[...new Set(A.map(a=>a.col).filter(Boolean))].sort();window.__v50aL=L;
  const so=(k,v)=>`onchange="window.__v50af=Object.assign(window.__v50af||{},{${k}:this.value});go('audit')"`;
  return `<div class=card><div class=row><h2 style="margin:0">🧾 Journal d’audit</h2><span><button type=button onclick="v50AuVerify()">🛡 Vérifier l’intégrité</button> <button type=button onclick="v50AuCsv()">⬇ CSV</button> <button type=button onclick="v50AuPrint()">🖨</button></span></div>
  <p class=mut><small>Enregistrement automatique de chaque création, modification et suppression (fiches membres, finances, documents, utilisateurs, droits…), avec l’auteur, son rôle et les champs modifiés. Les entrées sont chaînées : toute altération est détectée.</small></p>
  <div class=row><input placeholder="🔎 Rechercher…" value="${E(f.q||'')}" ${so('q')} style="max-width:200px"><select ${so('u')}><option value="">Tous les auteurs</option>${users.map(x=>`<option${x===f.u?' selected':''}>${E(x)}</option>`).join('')}</select>
  <select ${so('c')}><option value="">Tous les éléments</option>${cols.map(x=>`<option value="${E(x)}"${x===f.c?' selected':''}>${E(ACL[x]||x)}</option>`).join('')}</select><select ${so('a')}><option value="">Toutes les actions</option>${Object.keys(ACTL).map(x=>`<option value=${x}${x===f.a?' selected':''}>${ACTL[x]}</option>`).join('')}</select>
  <input type=date value="${E(f.d1||'')}" ${so('d1')} title="Du"><input type=date value="${E(f.d2||'')}" ${so('d2')} title="Au"><button type=button onclick="window.__v50af={};go('audit')">Réinitialiser</button></div>
  <div class=v50kp><div><small>Entrées (filtre)</small><b>${L.length}</b></div><div><small>Aujourd’hui</small><b>${A.filter(a=>new Date(a.ts).toISOString().slice(0,10)===new Date().toISOString().slice(0,10)).length}</b></div><div><small>Modifications de fiches membres</small><b>${A.filter(a=>a.col==='membres'&&a.act==='update').length}</b></div><div><small>Archivées (anciennes)</small><b>${(db.audit50arch&&db.audit50arch.n)||0}</b></div></div></div>
  <div class=card><div class=v50wrap><table class=v50t><thead><tr><th>Date</th><th>Auteur</th><th>Action</th><th>Élément</th><th>Champs</th></tr></thead><tbody>${L.slice(0,400).map((a,i)=>`<tr style="cursor:pointer" onclick="v50AuDet(${i})"><td>${E(new Date(a.ts).toLocaleString('fr-FR'))}</td><td><b>${E(a.by)}</b><br><small>${E(a.role)}</small></td><td><span class="v50st ${a.act==='delete'?'n':a.act==='update'?'c':a.act==='create'?'t':'x'}">${E(ACTL[a.act]||a.act)}</span></td><td>${E(ACL[a.col]||a.col||'')}<br><small>${E(a.lab)}</small></td><td><small>${(a.f||[]).slice(0,6).map(x=>E(x.k)).join(', ')}${(a.f||[]).length>6?'…':''}</small></td></tr>`).join('')||'<tr><td colspan=5 class=mut>Aucune entrée.</td></tr>'}</tbody></table></div>${L.length>400?'<p class=mut><small>400 premières entrées affichées : affinez le filtre ou exportez en CSV.</small></p>':''}</div>`};
window.v50AuDet=function(i){const a=(window.__v50aL||[])[i];if(!a)return;ov('v50ad',`${X('v50ad')}<h3>🧾 ${E(ACTL[a.act]||a.act)} — ${E(ACL[a.col]||a.col||'')}</h3><div class=v49id><b>Date</b><span>${E(new Date(a.ts).toLocaleString('fr-FR'))}</span><b>Auteur</b><span>${E(a.by)} (${E(a.role)})</span><b>Élément</b><span>${E(a.lab)} <small class=mut>${E(a.rid)}</small></span><b>Église</b><span>${E(a.egl)}</span><b>Empreinte</b><span><code>${E(a.h)}</code></span></div>
  ${(a.f||[]).length?`<table class=v50t style="margin-top:10px"><thead><tr><th>Champ</th><th>Avant</th><th>Après</th></tr></thead><tbody>${a.f.map(x=>`<tr><td>${E(x.k)}</td><td>${E(x.a)}</td><td>${E(x.b)}</td></tr>`).join('')}</tbody></table>`:''}`)};
window.v50AuVerify=function(){const r=verifyChain();if(r.ok)TOAST('🛡','Journal intègre',r.n+' entrée(s) vérifiée(s), aucune altération détectée.');else{TOAST('⚠️','Altération détectée','Entrée n° '+(r.i+1)+' du '+new Date(r.e.ts).toLocaleString('fr-FR')+' modifiée ou supprimée.');LOG('Sécurité : altération du journal d’audit détectée')}};
window.v50AuCsv=function(){if(!CAN('audit'))return;const L=window.__v50aL||[];dl('journal_audit.csv',csv([['Date','Auteur','Rôle','Action','Élément','Libellé','Champs modifiés','Empreinte'],...L.map(a=>[new Date(a.ts).toLocaleString('fr-FR'),a.by,a.role,ACTL[a.act]||a.act,ACL[a.col]||a.col,a.lab,(a.f||[]).map(x=>x.k+': '+x.a+' → '+x.b).join(' | '),a.h])]),'text/csv;charset=utf-8')};
window.v50AuPrint=function(){const L=(window.__v50aL||[]).slice(0,500);printDoc(`<h2>Journal d’audit — ${E(EG())}</h2><table border=1 cellspacing=0 cellpadding=4 style="border-collapse:collapse;width:100%;font-size:11px"><tr><th>Date</th><th>Auteur</th><th>Action</th><th>Élément</th><th>Champs</th></tr>${L.map(a=>`<tr><td>${E(new Date(a.ts).toLocaleString('fr-FR'))}</td><td>${E(a.by)} (${E(a.role)})</td><td>${E(ACTL[a.act]||a.act)}</td><td>${E(ACL[a.col]||a.col)} — ${E(a.lab)}</td><td>${E((a.f||[]).map(x=>x.k).join(', '))}</td></tr>`).join('')}</table>`)};

safe(()=>{const o=window.svU;if(typeof o!=='function'||o.__v50)return;const w=function(){window.__v50usr=Date.now();return o.apply(this,arguments)};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v50=1;window.svU=w},'svU');
/* accès direct à la matrice depuis « Utilisateurs » */
safe(()=>{const o=V.users;if(typeof o!=='function'||o.__v50)return;const w=function(){const h=o.apply(this,arguments);try{return typeof h==='string'&&CAN('matrix')?`<div class=card data-v49free=1><div class=row><b>🧮 Matrice d’autorisation — Voir / Créer / Modifier / Supprimer</b><button class=pri type=button onclick="go('matrix')">Ouvrir la matrice</button></div></div>`+h:h}catch(e){return h}};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v50=1;V.users=w},'users');
/* =============================== BOUCLE =============================== */
setInterval(()=>{safe(injectHome,'home');safe(ctxHide,'ctx');safe(injectProg,'prog')},800);
})();

