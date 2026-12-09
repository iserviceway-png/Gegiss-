
/* =====================================================================
   GEGISS V1.52 — bloc ajouté après la V1.51
   1. Réseau GEGISS : numéro unique de 12 chiffres (préfixe configurable par le Super Admin),
      affiché dans la Messagerie avec appel direct (vocal / vidéo) entre membres et comptes.
   2. (source) Module « Message d'accueil » supprimé.
   3. Fiche membre : bouton « Capturer la photo » (caméra de l'appareil) en plus de « Choisir ».
   4. Doublons de membres : blocage strict (formulaire, conversions, garde de données à l'enregistrement).
   5. Secrétariat et Finance : départements à part entière (registre, menu, droits par département).
   6. Droits (RBAC) : l'attribution de l'administrateur fait foi, s'applique immédiatement au menu
      et protège l'accès aux modules (routeur + actions), y compris entre onglets / appareils.
   ===================================================================== */
(function(){'use strict';
if(window.__v52)return;window.__v52=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const warn=(a,e)=>{try{console.warn('V1.52',a,e)}catch(x){}};
const safe=(f,n)=>{try{return f()}catch(e){warn(n,e)}};
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const DB=()=>{try{return typeof db!=='undefined'?db:null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
let saving=false;
const SAVE=()=>{if(saving)return;saving=true;try{save()}catch(e){warn('save',e)}finally{saving=false}};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){}};
const isAdm=u=>!!(u&&(u.role==='admin'||u.sup));
const memberMode=()=>{try{if(ME())return null;if(window._gMember){const d=DB();return (d&&d.membres||[]).find(x=>x.id===window._gMember)||null}}catch(e){}return null};

const css=document.createElement('style');css.textContent=`
.v52gn{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;margin-top:2px}
.v52gn .num{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;letter-spacing:.5px;background:var(--bg2,#eef3f7);color:inherit;border:1px solid var(--bd,#d7dee5);border-radius:999px;padding:2px 9px;cursor:pointer}
.v52call{display:flex;gap:6px;margin-left:auto;align-items:center}
.v52call button{width:auto!important;padding:5px 11px!important;border-radius:999px!important;margin:0!important}
.v52call button.go{background:#1e9d4a!important;color:#fff!important;border-color:#1e9d4a!important}
#v52dial{margin-bottom:12px}#v52dial .row{gap:8px;align-items:center;flex-wrap:wrap}
#v52dial input{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:16px;letter-spacing:1px;max-width:260px}
#v52dial .res{margin-top:8px;min-height:20px}
.v52ov{position:fixed;inset:0;z-index:100001;background:#0009;display:flex;align-items:center;justify-content:center;padding:14px}
.v52box{background:var(--card,#fff);color:inherit;border-radius:14px;max-width:560px;width:100%;padding:18px;box-shadow:0 12px 40px #0007}
.v52box h3{margin:0 0 8px}.v52box .bt{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}.v52box .bt button{width:auto}
.v52cam video,.v52cam canvas{width:100%;max-height:60vh;border-radius:10px;background:#000;display:block}
.v52dupw{border:1px solid #d93025;background:#fdecea;color:#7a1c14;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:13px}
.v52blocked{opacity:.55;pointer-events:none}
.v52gnf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 0}
.cth .v52call button{display:inline-flex!important;align-items:center;gap:4px;background:#ffffff1f!important;color:#fff!important;border:1px solid #ffffff66!important}
.cth .v52call button.go{background:#1e9d4a!important;border-color:#1e9d4a!important}
.cth .v52gn .num{background:#ffffff1f;border-color:#ffffff55;color:#fff}
.cth .v52call small.mut{color:#ffffffb3}
@media(max-width:700px){.cth .v52call .v52gn{display:none}.cth .v52call button{padding:5px 9px!important}}
`;document.head.appendChild(css);

/* ======================================================================
   1. RÉSEAU GEGISS — NUMÉROTATION
   Format : <préfixe> + 12 chiffres = FFF EEE SSSSS K
     FFF = code fédération / union (000 si non renseignée), EEE = code église (unique dans le réseau),
     SSSSS = séquence du membre dans l'église, K = clé de contrôle (Luhn).
   Seuls les 12 chiffres sont stockés (m.gnum) : changer le préfixe ne modifie pas l'identité.
   ====================================================================== */
const GCFG=()=>{const d=DB();d.set=d.set||{};const g=d.set.gnet=d.set.gnet||{};if(!g.prefix)g.prefix='+2';g.fed=g.fed||{};g.egl=g.egl||{};return g};
function luhn(s){let sum=0,dbl=true;for(let i=s.length-1;i>=0;i--){let x=+s[i];if(dbl){x*=2;if(x>9)x-=9}sum+=x;dbl=!dbl}return String((10-sum%10)%10)}
const validBody=b=>/^\d{12}$/.test(b||'')&&luhn(b.slice(0,11))===b[11];
const fmt=b=>validBody(b)?GCFG().prefix+' '+b.match(/.{3}/g).join(' '):'';
const fedOf=eg=>{try{if(typeof fedOfChurch==='function'){const f=fedOfChurch(eg);if(f)return f}}catch(e){}const e=(DB().eglises||[]).find(x=>N(x.nom)===N(eg));return e?(e.federation||e.union||''):''};
function codeFor(map,key){const k=N(key);if(!k)return '000';if(map[k])return map[k];const used=Object.values(map).map(Number);let n=used.length?Math.max(...used)+1:1;if(n>999)n=999;map[k]=String(n).padStart(3,'0');return map[k]}
const statutOut=m=>/^(Transféré)$/i.test(m&&m.statut||'');
function nextSeq(pre){let mx=0;(DB().membres||[]).forEach(m=>{if(m&&validBody(m.gnum)&&m.gnum.slice(0,6)===pre){const s=+m.gnum.slice(6,11);if(s>mx)mx=s}});const g=GCFG();g.seq=g.seq||{};const st=+(g.seq[pre]||0);const n=Math.max(mx,st)+1;g.seq[pre]=n;return n}
function assignOne(m){if(!m||!m.egl||validBody(m.gnum))return false;const d=DB();
  /* membre transféré : il garde son identifiant réseau */
  if(m.transfertDe){const src=(d.membres||[]).find(x=>x!==m&&validBody(x.gnum)&&N(x.egl)===N(m.transfertDe)&&nameKey(x.nom)===nameKey(m.nom));
    if(src&&!(d.membres||[]).some(x=>x!==src&&x!==m&&x.gnum===src.gnum&&!statutOut(x))){m.gnum=src.gnum;m.gnumHerite=src.egl;return true}}
  const g=GCFG(),F=codeFor(g.fed,fedOf(m.egl)||'—'),C=codeFor(g.egl,m.egl),pre=F+C;const s=nextSeq(pre);if(s>99999)return false;
  const b11=pre+String(s).padStart(5,'0');m.gnum=b11+luhn(b11);m.gnumTs=Date.now();return true}
/* unicité : deux fiches actives ne peuvent pas partager un numéro (fusion de deux appareils hors ligne) */
function repairUnique(){const by={};let ch=0;(DB().membres||[]).forEach(m=>{if(m&&validBody(m.gnum)&&!statutOut(m))(by[m.gnum]=by[m.gnum]||[]).push(m)});
  Object.values(by).forEach(L=>{if(L.length<2)return;L.sort((a,b)=>(a.gnumTs||a.ts||0)-(b.gnumTs||b.ts||0));L.slice(1).forEach(m=>{if(m.gnumHerite)return;delete m.gnum;delete m.gnumTs;if(assignOne(m))ch++})});return ch}
function assignAll(){let n=0;(DB().membres||[]).forEach(m=>{if(assignOne(m))n++});n+=repairUnique();return n}
const digits=s=>String(s||'').replace(/\D/g,'');
function parseNum(s){const d=digits(s);if(d.length<12)return '';return d.slice(-12)}
function memberByNum(s){const b=parseNum(s);if(!validBody(b))return null;const L=(DB().membres||[]).filter(m=>m&&m.gnum===b);return L.find(m=>!statutOut(m))||L[0]||null}
function linkMid(u){if(!u)return '';const d=DB();if(u.mid&&(d.membres||[]).some(m=>m.id===u.mid))return u.mid;if(u.memberId&&(d.membres||[]).some(m=>m.id===u.memberId))return u.memberId;
  const L=(d.membres||[]).filter(m=>m&&N(m.nom)&&N(m.nom)===N(u.nom)&&(!u.eglise||!m.egl||N(m.egl)===N(u.eglise))&&!statutOut(m));return L.length===1?L[0].id:''}
function linkUid(mid){const u=(DB().users||[]).find(x=>!x.blocked&&linkMid(x)===mid);return u?u.id:''}
function numOfKey(k){const d=DB();if(!k)return '';if(/^m:/.test(k)){const m=(d.membres||[]).find(x=>'m:'+x.id===k);return m&&validBody(m.gnum)?m.gnum:''}
  if(/^u:/.test(k)){const u=(d.users||[]).find(x=>'u:'+x.id===k);const mid=linkMid(u);if(mid){const m=(d.membres||[]).find(x=>x.id===mid);return m&&validBody(m.gnum)?m.gnum:''}}return ''}
function nameOfKey(k){const d=DB();if(/^m:/.test(k||'')){const m=(d.membres||[]).find(x=>'m:'+x.id===k);return m?m.nom:''}if(/^u:/.test(k||'')){const u=(d.users||[]).find(x=>'u:'+x.id===k);return u?u.nom:''}return ''}
function mine(k){if(!k)return false;const u=ME();if(u){if(k==='u:'+u.id)return true;const mid=linkMid(u);return !!mid&&k==='m:'+mid}
  const m=memberMode();if(m){if(k==='m:'+m.id)return true;const uid=linkUid(m.id);return !!uid&&k==='u:'+uid}return false}
window.gNet={fmt,validBody,parse:parseNum,memberByNum,numOfKey,nameOfKey,mine,linkMid,assignAll,cfg:GCFG,
  display:m=>m&&validBody(m.gnum)?fmt(m.gnum):''};

/* ---------- Super Admin : préfixe du réseau ---------- */
function gnCard(){const u=ME();if(!u||!isAdm(u))return '';const g=GCFG(),d=DB();const L=(d.membres||[]).filter(m=>m&&m.egl);const ok=L.filter(m=>validBody(m.gnum)).length;
  const sample=(L.find(m=>validBody(m.gnum))||{}).gnum||'002053980234';const sup=!!u.sup;
  const codes=Object.entries(g.egl).slice(0,40).map(([k,c])=>{const e=(d.eglises||[]).find(x=>N(x.nom)===k);return `<tr><td>${E(e?e.nom:k)}</td><td><code>${E(c)}</code></td></tr>`}).join('');
  return `<div class=card id=v52gncard><h3>📞 Réseau GEGISS — numérotation des membres</h3>
  <p class=mut>Chaque membre rattaché à une église reçoit automatiquement un numéro unique de 12 chiffres précédé du préfixe réseau. Ce numéro identifie le membre et permet de l’appeler depuis la Messagerie.</p>
  <label>Préfixe du réseau</label><div class=row style="gap:8px;align-items:center"><input id=v52pre value="${E(g.prefix)}" ${sup?'':'disabled'} maxlength=5 style="max-width:120px;font-family:monospace">
  ${sup?'<button class=pri onclick="v52gnSave()">💾 Enregistrer le préfixe</button>':'<small class=mut>Seul le Super Admin peut modifier le préfixe.</small>'}</div>
  <p>Exemple : <b style="font-family:monospace">${E(g.prefix+' '+sample.match(/.{3}/g).join(' '))}</b> &nbsp; <small class=mut>(fédération · église · séquence · clé)</small></p>
  <p><b>${ok}</b> / ${L.length} membre(s) numéroté(s). ${ok<L.length?`<button onclick="v52gnAssign()">🔢 Attribuer les numéros manquants</button>`:''}</p>
  ${codes?`<details><summary>Codes église attribués</summary><table><tr><th>Église</th><th>Code</th></tr>${codes}</table></details>`:''}</div>`}
window.v52gnSave=function(){const u=ME();if(!u||!u.sup)return alert('Action réservée au Super Admin.');const v=String((G('v52pre')||{}).value||'').trim().replace(/\s+/g,'');
  if(!/^\+[1-9]\d{0,3}$/.test(v))return alert('Préfixe invalide : il doit commencer par « + » suivi de 1 à 4 chiffres (ex. +2).');const g=GCFG();if(g.prefix===v)return;
  const old=g.prefix;g.prefix=v;g.prefixMaj={par:u.nom,ts:Date.now(),ancien:old};LOG('Réseau GEGISS : préfixe modifié '+old+' → '+v);SAVE();TOAST('📞','Préfixe enregistré','Les numéros s’affichent désormais avec '+v);try{go(CUR())}catch(e){}};
window.v52gnAssign=function(){const n=assignAll();SAVE();TOAST('🔢','Numérotation',n+' numéro(s) attribué(s)');try{go(CUR())}catch(e){}};
['superadmin','params'].forEach(k=>{const o=V[k];if(typeof o!=='function'||o.__v52)return;const w=function(){let h=o.apply(this,arguments);try{if(typeof h==='string')h+=gnCard()}catch(e){}return h};w.__v52=1;V[k]=w});

/* ======================================================================
   4. DOUBLONS — TOLÉRANCE ZÉRO
   ====================================================================== */
function nameKey(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).sort().join(' ')}
const tel9=s=>{const d=digits(s);return d.length>=8?d.slice(-9):''};
function findDup(o,exceptId){const d=DB();if(!o||!nameKey(o.nom))return null;const k=nameKey(o.nom),eg=N(o.egl),t=tel9(o.tel),nai=String(o.naiss||'').trim();
  for(const m of (d.membres||[])){if(!m||m.id===exceptId||statutOut(m))continue;const same=nameKey(m.nom)===k,sameEg=!eg||!m.egl||N(m.egl)===eg;
    if(same&&sameEg)return {m,why:'même nom dans la même église'};
    if(same&&nai&&m.naiss&&String(m.naiss)===nai)return {m,why:'même nom et même date de naissance (autre église du réseau)'};
    if(sameEg&&t&&nai&&tel9(m.tel)===t&&String(m.naiss||'')===nai)return {m,why:'même téléphone et même date de naissance'};}
  return null}
window.gegissFindDup=findDup;
function dupBox(r,ctx){const m=r.m;const ov=document.createElement('div');ov.className='v52ov';ov.id='v52dup';
  const canOpen=(()=>{try{return canAct('membres','edit')&&N(m.egl)===N(EG())}catch(e){return false}})();
  ov.innerHTML=`<div class=v52box role=alertdialog aria-labelledby=v52dupt><h3 id=v52dupt>⛔ Doublon détecté — enregistrement bloqué</h3>
  <p>${E(ctx||'Ce membre')} existe déjà dans GEGISS (${E(r.why)}). Un même membre ne peut pas être enregistré deux fois.</p>
  <div class=card style="margin:0"><b>${E(m.nom)}</b><br><small class=mut>Église : ${E(m.egl||'—')} · Statut : ${E(m.statut||'—')}${m.tel?' · Tél. '+E(m.tel):''}${m.naiss?' · Né(e) le '+E(m.naiss):''}</small>${validBody(m.gnum)?`<br><small>N° GEGISS : <b style="font-family:monospace">${E(fmt(m.gnum))}</b></small>`:''}</div>
  <p class=mut><small>Mettez à jour la fiche existante${N(m.egl)!==N(EG())?' ou utilisez la procédure de transfert entre églises':''}.</small></p>
  <div class=bt>${canOpen?`<button onclick="document.getElementById('v52dup').remove();frm('membres','${E(m.id)}')">📝 Ouvrir la fiche existante</button>`:''}<button class=pri onclick="document.getElementById('v52dup').remove()">Compris</button></div></div>`;
  const old=G('v52dup');if(old)old.remove();document.body.appendChild(ov)}
function formVals(){const v=k=>((G('f_'+k)||{}).value||'').trim();return {nom:v('nom'),naiss:v('naiss'),tel:v('tel')}}
function formEditId(){const b=[...document.querySelectorAll('#main button[onclick*="sv(\'membres\'"]')][0];if(!b)return '';const m=/sv\('membres'\s*,\s*'([^']+)'/.exec(b.getAttribute('onclick')||'');return m?m[1]:''}
function formEgl(id){if(id){const m=(DB().membres||[]).find(x=>x.id===id);if(m&&m.egl)return m.egl}return EG()}
function wrapSv(){const o=window.sv;if(typeof o!=='function'||o.__v52)return;const w=function(m,id){
  if(m==='membres'){try{const o2=formVals();o2.egl=formEgl(id);const r=findDup(o2,id||'');if(r){LOG('Doublon bloqué : tentative d’enregistrement de « '+o2.nom+' »');dupBox(r,'« '+o2.nom+' »');return}}catch(e){warn('dup',e)}}
  return o.apply(this,arguments)};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v52=1;window.sv=w}
wrapSv();setInterval(()=>safe(wrapSv,'sv'),2000);
/* contrôle en direct dans le formulaire */
function liveDup(){const n=G('f_nom');if(!n||!document.querySelector('#main button[onclick*="sv(\'membres\'"]'))return;const id=formEditId();const o=formVals();o.egl=formEgl(id);const r=o.nom.length>=3?findDup(o,id):null;
  let w=G('v52dupw');const btns=[...document.querySelectorAll('#main button[onclick*="sv(\'membres\'"]')];
  if(r){if(!w){w=document.createElement('div');w.id='v52dupw';w.className='v52dupw';n.insertAdjacentElement('afterend',w)}w.innerHTML=`⛔ <b>Doublon :</b> « ${E(r.m.nom)} » existe déjà (${E(r.why)}${r.m.egl?', '+E(r.m.egl):''}). L’enregistrement est bloqué.`;btns.forEach(b=>{b.classList.add('v52blocked');b.setAttribute('aria-disabled','true');b.title='Doublon détecté : enregistrement impossible'})}
  else{if(w)w.remove();btns.forEach(b=>{b.classList.remove('v52blocked');b.removeAttribute('aria-disabled');if(b.title==='Doublon détecté : enregistrement impossible')b.title=''})}}
document.addEventListener('input',e=>{if(e.target&&/^f_(nom|naiss|tel)$/.test(e.target.id||''))safe(liveDup,'live')},true);
document.addEventListener('change',e=>{if(e.target&&/^f_(nom|naiss|tel)$/.test(e.target.id||''))safe(liveDup,'live')},true);
/* visiteur → membre */
safe(()=>{const o=window.visConvert;if(typeof o!=='function'||o.__v52)return;const w=async function(id){try{const v=(DB().visiteurs||[]).find(x=>x.id===id);if(v){const r=findDup({nom:v.nom,tel:v.tel,egl:v.egl||EG()},'');if(r){dupBox(r,'« '+v.nom+' »');return}}}catch(e){}return o.apply(this,arguments)};w.__v52=1;window.visConvert=w},'visConvert');
/* garde de données : tout membre créé localement depuis le dernier contrôle est vérifié avant l'écriture */
let KNOWN=new Set();const refreshKnown=()=>{try{KNOWN=new Set((DB().membres||[]).map(m=>m&&m.id))}catch(e){}};
function guardMembers(){const d=DB();if(!d||!Array.isArray(d.membres))return;const fresh=d.membres.filter(m=>m&&!KNOWN.has(m.id)&&!validBody(m.gnum));let rm=0;
  fresh.forEach(m=>{const r=findDup({nom:m.nom,naiss:m.naiss,tel:m.tel,egl:m.egl},m.id);if(r&&KNOWN.has(r.m.id)||r&&d.membres.indexOf(r.m)<d.membres.indexOf(m)){const i=d.membres.indexOf(m);if(i>=0){d.membres.splice(i,1);rm++;LOG('Doublon bloqué à l’enregistrement : « '+m.nom+' » existe déjà ('+(r.m.egl||'')+')');setTimeout(()=>dupBox(r,'« '+m.nom+' »'),30)}}});
  assignAll();refreshKnown();return rm}

/* ======================================================================
   6. DROITS (RBAC) — l'attribution de l'administrateur fait foi
   ====================================================================== */
const ALWAYS=['accueil'];
const RIGHTS_VIEWS=['users','archusers','affectation','roles','deptRights','matrix','superadmin','finlock','passation','eglises'];
const ACT=['view','add','edit','delete'];
const cl=o=>JSON.parse(JSON.stringify(o||{}));
const ALLK=()=>{try{return ALL}catch(e){return []}};
const sig=a=>{const o={};Object.keys(a||{}).sort().forEach(k=>{const x=a[k]||{};o[k]=ACT.map(t=>x[t]?1:0).join('')});return JSON.stringify(o)};
let innerCan=null,innerCanAct=null;
/* droits effectifs avant V1.52, calculés pour un compte donné (utilisés une seule fois pour la reprise) */
function effectiveBefore(u){const keep=ME(),out={};try{me=u;ALLK().forEach(k=>{let v=false;try{v=!!(innerCan||window.can)(k)}catch(e){}out[k]=v})}finally{try{me=keep}catch(e){}}return out}
/* modèles de rôle : les accès qui étaient accordés « en dur » deviennent des cases visibles et modifiables */
safe(()=>{if(typeof DEF!=='object')return;const keep=ME();Object.keys(DEF).forEach(r=>{const a=DEF[r];if(!Array.isArray(a)||a===ALL||r==='admin')return;const t={id:'__v52tpl_'+r,nom:'modèle',role:r,perms:a.slice(),v49seen:1,v51bs:1};try{initActions(t)}catch(e){}
  const eff=effectiveBefore(t);Object.keys(eff).forEach(k=>{if(eff[k]&&!a.includes(k))a.push(k)})});try{me=keep}catch(e){}},'DEF');
function snapshot(u,by){try{initActions(u)}catch(e){}const A=cl(u.actions);ALLK().forEach(k=>{if(!A[k])A[k]={view:false,add:false,edit:false,delete:false}});u.actions=cl(A);u.rbac={v:1,ts:Date.now(),by:by||'',role:u.role,actions:A};u.v49seen=1;u.v51bs=1;syncPerms(u)}
function syncPerms(u){const p=new Set(Array.isArray(u.perms)?u.perms:[]);ALLK().forEach(k=>{const a=u.actions&&u.actions[k];if(a&&a.view)p.add(k);else p.delete(k)});u.perms=[...p]}
/* reprise unique : chaque compte garde exactement l'accès effectif qu'il avait (aucune régression), puis l'administrateur décide */
function migrateUser(u){if(!u||u.rbac||isAdm(u))return false;try{initActions(u)}catch(e){}const eff=effectiveBefore(u);
  ALLK().forEach(k=>{const a=u.actions[k]=u.actions[k]||{view:false,add:false,edit:false,delete:false};if(eff[k]&&!a.view)a.view=true;if(!a.view){a.add=a.edit=a.delete=false}});snapshot(u,'Reprise V1.52');return true}
/* restaure l'attribution de l'administrateur si une migration automatique l'a modifiée */
function enforce(u){if(!u||!u.rbac||isAdm(u))return false;let ch=false;u.actions=u.actions||{};const R=u.rbac.actions=u.rbac.actions||{};
  ALLK().forEach(k=>{if(!R[k]){try{initActions(u)}catch(e){}R[k]=cl(u.actions[k]||{view:false,add:false,edit:false,delete:false});return}
    const a=u.actions[k]||{};if(ACT.some(t=>!!a[t]!==!!R[k][t])){u.actions[k]=cl(R[k]);ch=true}});
  if(!u.v49seen)u.v49seen=1;if(!u.v51bs)u.v51bs=1;if(ch)syncPerms(u);return ch}
/* l'administrateur (ou un compte autorisé) modifie les droits : la nouvelle attribution est enregistrée comme référence */
function editorMode(){const u=ME();if(!u)return false;const c=CUR();if(!RIGHTS_VIEWS.includes(c))return false;if(isAdm(u))return true;try{return !!(innerCan||window.can)(c)&&(innerCanAct?innerCanAct(c,'edit'):true)}catch(e){return false}}
function freeze(u){const R=u.rbac.actions=u.rbac.actions||{};ALLK().forEach(k=>{if(!R[k])R[k]=cl((u.actions||{})[k]||{view:false,add:false,edit:false,delete:false})})}
/* Adoption explicite : seules les modifications faites par un geste de l'administrateur (clic, case, enregistrement)
   deviennent la référence. Les migrations automatiques des anciennes versions, qui tournent en arrière-plan, sont ignorées puis annulées par enforce(). */
let PRE=null,preT=0;
function stateOf(){const o={};(DB().users||[]).forEach(u=>{if(u&&u.id)o[u.id]={role:u.role,actions:cl(u.actions)}});return o}
let GEN=0;
function capture(){if(!editorMode())return;if(!PRE){PRE=stateOf();preT=Date.now()}const g=GEN;clearTimeout(capture._t);capture._t=setTimeout(()=>safe(()=>{if(g!==GEN)return;if(adoptDiff())SAVE();PRE=null},'adopt'),1200);setTimeout(()=>safe(()=>{if(g!==GEN)return;if(adoptDiff())SAVE()},'adopt'),350)}
function adoptDiff(){if(!PRE||!editorMode())return 0;const u0=ME();let n=0;
  (DB().users||[]).forEach(u=>{if(!u||isAdm(u))return;const P=PRE[u.id];
    if(!P){if(!u.rbac){snapshot(u,u0.nom);n++;PRE[u.id]={role:u.role,actions:cl(u.actions)};LOG('Droits attribués à '+u.nom+' par '+u0.nom)}return}
    if(!u.rbac){migrateUser(u);n++}
    try{initActions(u)}catch(e){}freeze(u);const R=u.rbac.actions;let ch=false;
    ALLK().forEach(k=>{const a=u.actions[k]||{},b=(P.actions||{})[k]||{};if(ACT.some(t=>!!a[t]!==!!b[t])){R[k]=cl(a);ch=true}});
    if(u.role!==P.role){u.rbac.role=u.role;ch=true}
    if(ch){u.rbac.ts=Date.now();u.rbac.by=u0.nom;syncPerms(u);P.role=u.role;P.actions=cl(u.actions);n++;LOG('Droits mis à jour pour '+u.nom+' par '+u0.nom)}});
  return n}
document.addEventListener('pointerdown',()=>safe(capture,'cap'),true);
document.addEventListener('keydown',()=>safe(capture,'cap'),true);
document.addEventListener('click',()=>safe(capture,'cap'),true);
document.addEventListener('change',()=>safe(capture,'cap'),true);
/* enregistrements explicites : adoption immédiate, avant toute migration automatique */
function wrapSavers(){['svU','v45drSave','v50MxSet','v50MxRow','v50MxGrp','v50MxAll','v50MxRole','v50MxCopy','svRole','roleSave'].forEach(f=>{const o=window[f];if(typeof o!=='function'||o.__v52a)return;
  const w=function(){if(editorMode()&&!PRE){PRE=stateOf();preT=Date.now()}const r=o.apply(this,arguments);safe(()=>{if(adoptDiff())SAVE()},'adopt '+f);GEN++;clearTimeout(capture._t);PRE=null;return r};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v52a=1;window[f]=w})}
wrapSavers();setInterval(()=>safe(wrapSavers,'savers'),3000);
/* fusion entre onglets / appareils : la dernière attribution de l'administrateur gagne */
function storedUsers(){try{const x=JSON.parse(localStorage.getItem('egl_v2')||'null');return x&&Array.isArray(x.users)?x.users:[]}catch(e){return []}}
function pullRights(list){let ch=false;const d=DB();if(!d)return false;(list||storedUsers()).forEach(s=>{if(!s||!s.rbac)return;const l=(d.users||[]).find(u=>u.id===s.id);if(!l)return;
  if(!l.rbac||(+s.rbac.ts||0)>(+l.rbac.ts||0)){l.rbac=cl(s.rbac);l.actions=cl(s.rbac.actions);if(s.rbac.role)l.role=s.rbac.role;if(s.blocked!==undefined)l.blocked=s.blocked;syncPerms(l);ch=true}});
  const u=ME();if(u){const l=(d.users||[]).find(x=>x.id===u.id);if(l&&l!==u&&l.rbac&&(!u.rbac||(+l.rbac.ts||0)>(+u.rbac.ts||0))){u.rbac=cl(l.rbac);u.actions=cl(l.rbac.actions);u.role=l.role;u.perms=(l.perms||[]).slice();u.blocked=l.blocked;ch=true}}return ch}
/* can / canAct : l'interface et le routeur n'accordent jamais plus que ce que l'administrateur a coché */
function wrapCan(){const c=window.can;if(typeof c!=='function'||c.__v52)return;innerCan=c;
  const w=function(k){const u=ME();if(u&&!isAdm(u)&&ALWAYS.includes(k))return true;const r=c.apply(this,arguments);if(!u||isAdm(u)||!ALLK().includes(k))return r;
    if(!r)return false;try{initActions(u)}catch(e){}return !!(u.actions&&u.actions[k]&&u.actions[k].view)};
  Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});w.__v52=1;w.__v49=1;window.can=w}
function wrapCanAct(){const c=window.canAct;if(typeof c!=='function'||c.__v52)return;innerCanAct=c;
  const w=function(m,a){const r=c.apply(this,arguments);const u=ME();if(!u||isAdm(u)||!ALLK().includes(m)||!ACT.includes(a))return r;if(!r)return false;try{initActions(u)}catch(e){}const x=u.actions&&u.actions[m];return !!(x&&x.view&&x[a])};
  Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});w.__v52=1;window.canAct=w}
/* menu dynamique */
function navSync(){const nav=G('nav');const u=ME();if(!nav||!u)return;const cn=k=>{try{return typeof canNav==='function'?!!canNav(k):!!can(k)}catch(e){return false}};
  GR.forEach(g=>{let det=[...nav.querySelectorAll(':scope > details')].find(d=>((d.querySelector('summary')||{}).textContent||'').trim()===g[0]);
    g[1].forEach(k=>{let a=G('n_'+k);const ok=cn(k);
      if(ok&&!a){if(!det){det=document.createElement('details');det.open=true;det.innerHTML=`<summary>${E(g[0])}</summary>`;const last=nav.querySelector(':scope > a[onclick^="out"]');if(last)last.insertAdjacentElement('beforebegin',det);else nav.appendChild(det)}
        a=document.createElement('a');a.id='n_'+k;a.setAttribute('onclick',`go('${k}')`);let ic='',lb=k;try{ic=IC[k]||'';lb=lab(k)}catch(e){}a.textContent=ic+' '+lb;
        const nxt=g[1].slice(g[1].indexOf(k)+1).map(x=>G('n_'+x)).find(x=>x&&x.parentNode===det);if(nxt)det.insertBefore(a,nxt);else det.appendChild(a)}
      else if(a&&det&&a.parentNode!==det&&a.parentNode&&a.parentNode.tagName==='DETAILS'){det.appendChild(a)}
      if(a)a.style.display=ok?'':'none'});
    if(det)det.style.display=[...det.querySelectorAll('a')].some(a=>a.style.display!=='none')?'':'none'});
  /* liens hors groupes (ex. raccourcis) vers des modules non autorisés */
  nav.querySelectorAll('a[id^="n_"]').forEach(a=>{const k=a.id.slice(2);if(ALLK().includes(k)&&!cn(k))a.style.display='none'})}
let lastSig='',lastUid='';
function rightsTick(force){const u=ME();if(!u){lastSig='';lastUid='';return}
  wrapCan();wrapCanAct();const d=DB();
  if(!editorMode()){let n=0;(d.users||[]).forEach(x=>{if(migrateUser(x))n++});if(n){LOG('Droits : reprise V1.52 de '+n+' compte(s) (accès conservés)');SAVE()}}
  let ch=pullRights(null)||false;
  if(PRE&&adoptDiff())SAVE();
  (d.users||[]).forEach(x=>{if(enforce(x))ch=true});if(u.rbac&&enforce(u))ch=true;
  if(ch)SAVE();
  if(u.blocked&&!isAdm(u)){try{alert('Votre compte a été bloqué par l’administrateur.');out()}catch(e){}return}
  const s=u.id+'|'+u.role+'|'+sig(u.actions);
  if(s!==lastSig||force){const first=!lastSig||lastUid!==u.id;lastSig=s;lastUid=u.id;safe(navSync,'nav');
    const c=CUR();let ok=true;try{ok=!c||!ALLK().includes(c)||can(c)}catch(e){}
    if(!ok){try{go('accueil')}catch(e){}TOAST('🔒','Droits mis à jour','L’accès à « '+(()=>{try{return lab(c)}catch(e){return c}})()+' » vous a été retiré.')}
    else if(!first&&!isAdm(u))TOAST('🔑','Droits mis à jour','Votre menu a été actualisé selon vos nouvelles autorisations.')}}
setInterval(()=>safe(rightsTick,'rights'),1500);
window.addEventListener('storage',e=>{if(e.key==='egl_v2')setTimeout(()=>safe(()=>{refreshKnown();if(pullRights(null))safe(navSync,'nav');rightsTick()},'st'),60)});
/* routeur : le contrôle d'accès du routeur (go) utilise la fonction can() ci-dessus ; « Accueil » reste toujours accessible */
/* formulaire Utilisateurs : la case du module et la case « Voir » restent cohérentes */
document.addEventListener('change',e=>{const t=e.target;if(!t||t.type!=='checkbox')return;
  const pm=t.closest('label')&&t.name==='pm'?t:null;
  if(t.classList&&[...t.classList].some(c=>/^act_(view|add|edit|delete)$/.test(c))){const m=t.dataset.mod,a=(/act_(\w+)/.exec(t.className)||[])[1];if(!m)return;
    const q=x=>document.querySelector(`.act_${x}[data-mod="${m}"]`);if(t.checked&&a!=='view'&&q('view'))q('view').checked=true;if(!t.checked&&a==='view')['add','edit','delete'].forEach(x=>{if(q(x))q(x).checked=false});
    const p=document.querySelector(`input[name=pm][value="${m}"]`);if(p)p.checked=!!(q('view')&&q('view').checked)}
  else if(pm){const m=pm.value,v=document.querySelector(`.act_view[data-mod="${m}"]`);if(v){v.checked=pm.checked;if(!pm.checked)['add','edit','delete'].forEach(x=>{const c=document.querySelector(`.act_${x}[data-mod="${m}"]`);if(c)c.checked=false})}}},true);

/* ======================================================================
   5. SECRÉTARIAT & FINANCE — départements à part entière
   (le bloc V1.45 les déclare comme départements spécialisés ; ici : registre des départements de chaque église)
   ====================================================================== */
const SYSDEPS=['Secrétariat','Finance'];
function seedDepts(){const d=DB();if(!d)return 0;d.depts=Array.isArray(d.depts)?d.depts:[];let n=0;const ch=new Set();
  try{(typeof knownEglises==='function'?knownEglises():[]).forEach(x=>{if(x)ch.add(String(x))})}catch(e){}(d.eglises||[]).forEach(e=>{if(e&&e.nom)ch.add(e.nom)});
  ch.forEach(eg=>{SYSDEPS.forEach(nom=>{if(!d.depts.some(x=>x&&N(x.egl)===N(eg)&&N(x.nom)===N(nom))){d.depts.push({id:'dep_v52_'+N(nom)+'_'+N(eg).slice(0,40),egl:eg,nom,resp:'',sys:'v52',cree:new Date().toISOString().slice(0,10)});n++}})});return n}
safe(()=>{const o=window.del;if(typeof o!=='function'||o.__v52)return;const w=function(c,id){if(c==='depts'){const x=(DB().depts||[]).find(z=>z.id===id);if(x&&(x.sys==='v52'||SYSDEPS.some(n=>N(n)===N(x.nom))))return alert('« '+x.nom+' » est un département permanent de l’église : il ne peut pas être supprimé.')}return o.apply(this,arguments)};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v52=1;window.del=w},'del');

/* ======================================================================
   3. PHOTO DU MEMBRE — capture directe par la caméra
   ====================================================================== */
let camStream=null,camFacing='user';
function camStop(){if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null}}
async function camStart(){camStop();const v=G('v52camv');if(!v)return;const st=G('v52camst');
  try{camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:camFacing,width:{ideal:1280},height:{ideal:960}},audio:false});v.srcObject=camStream;await v.play().catch(()=>{});if(st)st.textContent='Cadrez le visage du membre puis appuyez sur « Capturer ».'}
  catch(e){if(st)st.textContent='Caméra inaccessible : '+(e&&e.name==='NotAllowedError'?'autorisation refusée. Autorisez la caméra dans le navigateur.':(e.message||e));const f=G('v52camfb');if(f)f.style.display=''}}
window.v52CamOpen=function(){const ov=document.createElement('div');ov.className='v52ov';ov.id='v52cam';
  ov.innerHTML=`<div class="v52box v52cam"><h3>📸 Capturer la photo du membre</h3><video id=v52camv autoplay playsinline muted></video><canvas id=v52camc style="display:none"></canvas>
  <p class=mut id=v52camst style="margin:8px 0 0">Ouverture de la caméra…</p>
  <div class=bt><button id=v52camsw onclick="v52CamSwitch()">🔄 Changer de caméra</button><button id=v52camfb style="display:none" onclick="v52CamFallback()">📱 Utiliser l’appareil photo</button><button id=v52camre style="display:none" onclick="v52CamRetake()">↩ Reprendre</button><button onclick="v52CamClose()">Annuler</button><button class=pri id=v52camgo onclick="v52CamShot()">📸 Capturer</button><button class=pri id=v52camok style="display:none" onclick="v52CamUse()">✅ Utiliser cette photo</button></div></div>`;
  const o=G('v52cam');if(o)o.remove();document.body.appendChild(ov);
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){G('v52camst').textContent='Ce navigateur ne donne pas accès direct à la caméra.';G('v52camfb').style.display='';G('v52camgo').style.display='none';return}camStart()};
window.v52CamSwitch=function(){camFacing=camFacing==='user'?'environment':'user';camStart()};
window.v52CamClose=function(){camStop();const o=G('v52cam');if(o)o.remove()};
window.v52CamShot=function(){const v=G('v52camv'),c=G('v52camc');if(!v||!c||!v.videoWidth)return;const s=Math.min(1,1024/Math.max(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*s);c.height=Math.round(v.videoHeight*s);
  const x=c.getContext('2d');if(camFacing==='user'){x.translate(c.width,0);x.scale(-1,1)}x.drawImage(v,0,0,c.width,c.height);v.style.display='none';c.style.display='block';
  G('v52camgo').style.display='none';G('v52camok').style.display='';G('v52camre').style.display='';G('v52camsw').style.display='none';G('v52camst').textContent='Vérifiez la photo puis validez.'};
window.v52CamRetake=function(){const v=G('v52camv'),c=G('v52camc');if(v)v.style.display='block';if(c)c.style.display='none';G('v52camgo').style.display='';G('v52camok').style.display='none';G('v52camre').style.display='none';G('v52camsw').style.display=''};
function feed(file){const f=G('v17phf');if(!f)return false;try{const dt=new DataTransfer();dt.items.add(file);f.files=dt.files;f.dispatchEvent(new Event('change',{bubbles:true}));if(typeof f.onchange==='function'&&!f.__v52fed){}return true}catch(e){warn('feed',e);return false}}
window.v52CamUse=function(){const c=G('v52camc');if(!c)return;c.toBlob(b=>{if(!b)return alert('Capture impossible.');const file=new File([b],'photo-membre-'+Date.now()+'.jpg',{type:'image/jpeg'});
  if(!feed(file))alert('Impossible d’insérer la photo dans la fiche.');else TOAST('📸','Photo capturée','Elle sera enregistrée avec la fiche du membre.');v52CamClose()},'image/jpeg',0.9)};
window.v52CamFallback=function(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','user');i.onchange=()=>{const f=i.files&&i.files[0];if(f&&feed(f))v52CamClose()};i.click()};
function photoButtons(){const b=G('v17phb');if(!b||G('v52phc'))return;b.textContent='🖼️ Choisir';b.title='Choisir une photo dans la galerie ou les fichiers';
  const c=document.createElement('button');c.type='button';c.id='v52phc';c.textContent='📸 Capturer la photo';c.title='Prendre la photo directement avec la caméra';c.onclick=()=>v52CamOpen();b.insertAdjacentElement('afterend',c)}

/* ======================================================================
   1b. NUMÉRO GEGISS DANS LA FICHE, L'ESPACE MEMBRE ET LA MESSAGERIE
   ====================================================================== */
window.v52Copy=function(t){try{navigator.clipboard.writeText(t);TOAST('📋','Numéro copié',t)}catch(e){}};
function formNumber(){const ph=G('v17phb');if(!ph||G('v52gnf'))return;const id=formEditId();const m=id&&(DB().membres||[]).find(x=>x.id===id);
  const box=ph.closest('.v17ph')||ph.parentElement;if(!box)return;const d=document.createElement('div');d.id='v52gnf';d.className='v52gnf';
  d.innerHTML=m&&validBody(m.gnum)?`<small>📞 N° GEGISS :</small> <span class=v52gn><span class=num onclick="v52Copy('${E(fmt(m.gnum))}')" title="Copier">${E(fmt(m.gnum))}</span></span>`:`<small class=mut>📞 N° GEGISS attribué automatiquement à l’enregistrement (préfixe ${E(GCFG().prefix)}).</small>`;
  (box.querySelector('.mut')||box).insertAdjacentElement('beforebegin',d)}
function callBar(k,host){const num=numOfKey(k),nm=nameOfKey(k);const own=mine(k);
  const w=document.createElement('div');w.className='v52call';w.dataset.k=k;
  w.innerHTML=`${num?`<span class=v52gn title="Numéro réseau GEGISS"><span class=num onclick="v52Copy('${E(fmt(num))}')">${E(fmt(num))}</span></span>`:`<small class=mut title="Ce contact n’a pas de fiche membre numérotée">N° GEGISS —</small>`}${own?'':`<button type=button class=go title="Appel vocal GEGISS${nm?' : '+E(nm):''}" onclick="v52Call('${E(k)}','audio')">📞 Audio</button><button type=button class=vid title="Appel vidéo GEGISS${nm?' : '+E(nm):''}" onclick="v52Call('${E(k)}','video')">📹 Vidéo</button>`}`;return w}
window.v52Call=function(k,kind){if(typeof window.v31Call!=='function')return alert('Le module d’appel n’est pas disponible.');window.v31Call(k,kind||'audio')};
function otherOfPeer(){const p=window._pcPeer;if(!p||p.group)return '';if(mine(p.a))return p.b;if(mine(p.b))return p.a;
  try{const id=(window.gNetId&&window.gNetId())||'';if(id&&p.a===id)return p.b;if(id&&p.b===id)return p.a}catch(e){}return ''}
function chatHeaders(){
  const h1=document.querySelector('#chatHost .cth');if(h1){const k=window._chatSel||'';const has=h1.querySelector('.v52call');h1.querySelectorAll('.v31b').forEach(x=>x.remove());
    if(k&&(!has||has.dataset.k!==k)){if(has)has.remove();h1.appendChild(callBar(k,'chat'))}else if(!k&&has)has.remove()}
  const h2=document.querySelector('#pcHost .cth');if(h2){const k=otherOfPeer();const has=h2.querySelector('.v52call');
    if(k&&/^[um]:/.test(k)&&(!has||has.dataset.k!==k)){if(has)has.remove();const last=h2.lastElementChild&&h2.lastElementChild.tagName==='BUTTON'?h2.lastElementChild:null;const bar=callBar(k,'pc');if(last)h2.insertBefore(bar,last);else h2.appendChild(bar)}}}
/* composeur de numéro GEGISS */
function dialer(){const host=G('chatHost')||G('pcHost');if(!host||G('v52dial'))return;if(!ME()&&!memberMode())return;
  const my=ME()?numOfKey('u:'+ME().id):(memberMode()&&validBody(memberMode().gnum)?memberMode().gnum:'');
  const d=document.createElement('div');d.className='card';d.id='v52dial';
  d.innerHTML=`<div class=row style="justify-content:space-between"><h3 style="margin:0">🔢 Réseau GEGISS — appeler par numéro</h3>${my?`<small>Mon numéro : <span class=v52gn><span class=num onclick="v52Copy('${E(fmt(my))}')">${E(fmt(my))}</span></span></small>`:''}</div>
  <div class=row style="margin-top:8px"><input id=v52dn inputmode=numeric autocomplete=off placeholder="${E(GCFG().prefix)} 002 053 980 234" oninput="v52DialFind()" onkeydown="if(event.key==='Enter')v52DialGo('audio')"><button class=pri onclick="v52DialGo('audio')">📞 Appeler</button><button onclick="v52DialGo('video')">📹 Vidéo</button><button onclick="v52DialGo('chat')">💬 Écrire</button></div><div class=res id=v52dr></div>`;
  host.insertAdjacentElement('beforebegin',d)}
function dialTarget(){const v=(G('v52dn')||{}).value||'';const m=memberByNum(v);if(!m)return null;const uid=linkUid(m.id);return {m,k:'m:'+m.id,ku:uid?'u:'+uid:''}}
window.v52DialFind=function(){const r=G('v52dr');if(!r)return;const v=(G('v52dn')||{}).value||'';const b=parseNum(v);
  if(digits(v).length<12){r.innerHTML='<small class=mut>Saisissez les 12 chiffres du numéro GEGISS.</small>';return}
  if(!validBody(b)){r.innerHTML='<small class=err>Numéro invalide (clé de contrôle incorrecte).</small>';return}
  const t=dialTarget();r.innerHTML=t?`✅ <b>${E(t.m.nom)}</b> <small class=mut>· ${E(t.m.egl||'')}${mine(t.k)||mine(t.ku)?' · c’est votre numéro':''}</small>`:'<small class=err>Aucun membre ne correspond à ce numéro.</small>'};
window.v52DialGo=function(kind){const t=dialTarget();if(!t){v52DialFind();return}if(mine(t.k)||(t.ku&&mine(t.ku)))return alert('C’est votre propre numéro.');
  const key=G('chatHost')&&t.ku?t.ku:t.k;
  if(kind==='chat'){if(G('pcHost')&&typeof window.pcStart==='function')return window.pcStart(t.ku||t.k);if(typeof window.chatOpen==='function')return window.chatOpen(key);return}
  v52Call(t.ku||t.k,kind)};
/* espace membre : mon numéro */
safe(()=>{const o=window.memberHome;if(typeof o!=='function'||o.__v52)return;const w=function(mid){const r=o.apply(this,arguments);setTimeout(()=>safe(()=>{const m=(DB().membres||[]).find(x=>x.id===mid);const root=G('root');if(!m||!root||G('v52mh'))return;if(!validBody(m.gnum)){assignAll();SAVE()}if(!validBody(m.gnum))return;
  const c=root.querySelector('.card');if(!c)return;const d=document.createElement('div');d.className='card';d.id='v52mh';d.innerHTML=`<h3 style="margin:0 0 4px">📞 Mon numéro GEGISS</h3><div class=v52gn><span class=num style="font-size:16px" onclick="v52Copy('${E(fmt(m.gnum))}')">${E(fmt(m.gnum))}</span></div><p class=mut style="margin:6px 0 0"><small>Les membres du réseau peuvent vous écrire et vous appeler avec ce numéro depuis la Messagerie.</small></p>`;c.insertAdjacentElement('afterend',d)},'mh'),80);return r};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v52=1;window.memberHome=w},'memberHome');
/* identité de la messagerie privée (mode membre) pour savoir quel côté de la conversation est « moi » */
window.gNetId=function(){const u=ME();if(u)return 'u:'+u.id;const m=memberMode();return m?'m:'+m.id:''};

/* ======================================================================
   BRANCHEMENT : garde de données avant chaque écriture + boucle d'interface
   ====================================================================== */
safe(()=>{const dv=window.DataVault;if(!dv||typeof dv.beforeSave!=='function'||dv.beforeSave.__v52)return;const o=dv.beforeSave;
  const w=function(){safe(()=>{pullRights(null)},'pull');safe(()=>{if(PRE)adoptDiff();(DB().users||[]).forEach(enforce)},'rb');safe(guardMembers,'guard');return o.apply(this,arguments)};w.__v52=1;dv.beforeSave=w},'dv');
safe(()=>{const g=window.GS;if(!g||typeof g.afterSave!=='function'||g.afterSave.__v52)return;const o=g.afterSave;const w=function(){const r=o.apply(this,arguments);refreshKnown();return r};w.__v52=1;g.afterSave=w},'gs');
refreshKnown();setInterval(refreshKnown,1000);
function boot(){const d=DB();if(!d)return;let ch=0;ch+=seedDepts();ch+=assignAll();
  /* données de l'ancien module « Message d'accueil » : archivées puis retirées de la base active */
  if(Array.isArray(d.welcomeMsgs)){d.archives52=d.archives52||{};d.archives52.welcomeMsgs=d.welcomeMsgs;delete d.welcomeMsgs;ch++}
  refreshKnown();if(ch)SAVE()}
setTimeout(()=>safe(boot,'boot'),900);setInterval(()=>safe(()=>{if(seedDepts())SAVE()},'seed'),15000);
let uiT=0;function ui(){safe(photoButtons,'ph');safe(formNumber,'fn');safe(liveDup,'live');safe(chatHeaders,'ch');safe(dialer,'dial')}
new MutationObserver(()=>{clearTimeout(uiT);uiT=setTimeout(ui,120)}).observe(document.documentElement,{childList:true,subtree:true});setInterval(ui,1500);
window.GEGISS_V52=1;
})();

