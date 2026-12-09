
/* =====================================================================
   GEGISS V1.27 — Notifications financières : message automatique au membre
   (Dîme, Offrande, Contribution, Don…) + détail complet dans l'espace membre
   ===================================================================== */
(function(){
'use strict';
if(window.__v27)return;window.__v27=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const MEv=()=>{try{return me}catch(e){return null}};
const T0=()=>{try{return today()}catch(e){return new Date().toISOString().slice(0,10)}};
const frd=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(d||'—')};
const fm=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
const warn=(a,e)=>{try{console.warn('V1.27',a,e)}catch(x){}};
if(!G('v27css')){const s=document.createElement('style');s.id='v27css';s.textContent=`
.v27c{border-left:5px solid #b49a55;border-radius:16px}
.v27m{padding:10px 0;border-top:1px solid #e3e8ec}.v27m:first-of-type{border-top:0}
.v27m.nw{background:#fffbe8;border-radius:8px;padding:10px}
.v27tbl{width:100%;border-collapse:collapse}.v27tbl td,.v27tbl th{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}
`;document.head.appendChild(s)}
const mkm=(id,html)=>{const o=G(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';b.innerHTML='<div class=card style="width:min(560px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)">'+html+'</div>';document.body.appendChild(b)};
window.v27Close=id=>{const x=G(id);if(x)x.remove()};

/* natures proposées : Dîme, Offrande, Contribution, Don, Autre */
try{const f=S.finance.f.find(x=>x[0]==='type');if(f&&Array.isArray(f[2])){['Contribution','Don'].forEach(t=>{if(!f[2].includes(t)){const i=f[2].indexOf('Autre');f[2].splice(i>=0?i:f[2].length,0,t)}})}}catch(e){warn('natures',e)}

const greet=m=>m&&m.sexe==='M'?'Cher frère,':(m&&m.sexe==='F'?'Chère sœur,':'Cher frère / chère sœur,');
const MSG=m=>greet(m)+'\n\nVotre contribution a bien été enregistrée dans GEGISS.\n\nVous pouvez consulter tous les détails dans votre espace membre.\n\nQue Dieu vous bénisse abondamment pour votre fidélité et votre soutien à l’œuvre de Dieu.';
const rec=(list)=>list.map(e=>e&&e.id).filter(Boolean);
function notify(kind,e){
  const m=(db.membres||[]).find(x=>N(x.nom)===N(e.pers)&&(!x.egl||!e.egl||N(x.egl)===N(e.egl)));if(!m)return false;
  db.mbNotif=Array.isArray(db.mbNotif)?db.mbNotif:[];
  if(db.mbNotif.some(n=>n.eid===e.id))return false;
  const by=(MEv()||{}).nom||'';
  db.mbNotif.push({id:'mn_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),mid:m.id,egl:m.egl||e.egl||'',eid:e.id,src:kind,type:e.type||(kind==='camp'?'Camp meeting':'Contribution'),titre:'Contribution enregistrée',msg:MSG(m),date:T0(),ts:Date.now(),lu:false,detail:{date:e.date||T0(),nature:e.type||(kind==='camp'?'Camp meeting':'Contribution'),montant:e.montant,dev:e.dev||'',source:e.src||'',egl:e.egl||m.egl||'',par:by,ref:'REC-'+String(e.id||'').slice(-6).toUpperCase()}});
  try{log('Message automatique envoyé à '+m.nom+' : contribution enregistrée')}catch(x){}
  return true}
(function(){const o=window.sv;if(typeof o!=='function')return;
  window.sv=function(m,id){
    if(m!=='finance'&&m!=='camp'||id)return o.apply(this,arguments);
    const k=m==='camp'?'camp':'entrees',before=new Set(rec(db[k]||[]));
    const r=o.apply(this,arguments);
    try{const nw=(db[k]||[]).filter(e=>e&&(!e.id||!before.has(e.id)));let sent=0;
      nw.forEach(e=>{if(!e.id){e.id='en_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)}if(notify(k,e))sent++});
      if(sent){save();try{toast('📩','Message envoyé au membre','Le membre est averti dans son espace personnel.',()=>{})}catch(x){}}}catch(e){warn('sv',e)}
    return r}})();

/* ---------- espace membre : messages + détail complet ---------- */
const mine=m=>(db.mbNotif||[]).filter(n=>n.mid===m.id).sort((a,b)=>b.ts-a.ts);
function allContrib(m){
  const ok=x=>N(x.pers)===N(m.nom)&&(!x.egl||!m.egl||N(x.egl)===N(m.egl));
  const mk=(e,k)=>({id:e.id,date:e.date||'',nature:e.type||(k==='camp'?'Camp meeting':'Contribution'),montant:+e.montant||0,dev:e.dev||e.devise||'',source:e.src||'',egl:e.egl||m.egl||'',ref:'REC-'+String(e.id||'').slice(-6).toUpperCase()});
  return[...(db.entrees||[]).filter(ok).map(e=>mk(e,'entrees')),...(db.camp||[]).filter(ok).map(e=>mk(e,'camp'))].sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
function inbox(m){
  const L=mine(m),nb=L.filter(n=>!n.lu).length;
  return `<div class="card v27c" id=v27box><h3 style="margin:0 0 4px">📩 Mes messages ${nb?`<span class=tag style="background:#b3372f;color:#fff">${nb} nouveau(x)</span>`:''}</h3>
  ${L.length?L.slice(0,5).map(n=>`<div class="v27m ${n.lu?'':'nw'}"><small class=mut>${E(frd(n.date))} — ${E(n.type)}</small><p style="white-space:pre-wrap;margin:4px 0">${E(n.msg)}</p><button class=pri onclick="v27Detail('${n.id}')">🔍 Voir le détail</button></div>`).join(''):'<p class=mut style="margin:0">Aucun message pour le moment.</p>'}
  <p style="margin:8px 0 0"><button onclick="v27All('${m.id}')">📒 Toutes mes contributions (détail complet)</button></p></div>`}
window.v27Detail=function(id){const n=(db.mbNotif||[]).find(x=>x.id===id);if(!n)return;const d=n.detail||{};
  if(!n.lu){n.lu=true;n.luLe=Date.now();try{save()}catch(e){}}
  const r=(a,b)=>`<tr><th style="width:40%">${a}</th><td>${b}</td></tr>`;
  mkm('v27d',`<div class=row><h3 style="margin:0">🧾 Détail de la contribution</h3><button onclick="v27Close('v27d')">Fermer ✕</button></div><table class=v27tbl>${r('Référence',E(d.ref||'—'))}${r('Date',E(frd(d.date)))}${r('Nature',E(d.nature))}${r('Montant','<b>'+E(fm(d.montant))+' '+E(d.dev)+'</b>')}${r('Source / compte',E(d.source||'—'))}${r('Église',E(d.egl||'—'))}${r('Enregistré par',E(d.par||'—'))}${r('Message reçu le',E(frd(n.date)))}</table><p style="white-space:pre-wrap">${E(n.msg)}</p>`);
  const b=G('v27box');if(b){const m=(db.membres||[]).find(x=>x.id===n.mid);if(m)b.outerHTML=inbox(m)}};
window.v27All=function(mid){const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;const L=allContrib(m);
  const tot={};L.forEach(e=>{tot[e.dev]=(tot[e.dev]||0)+e.montant});
  mkm('v27d',`<div class=row><h3 style="margin:0">📒 Mes contributions</h3><button onclick="v27Close('v27d')">Fermer ✕</button></div>${L.length?`<div class=tw><table class=v27tbl><tr><th>Réf.<th>Date<th>Nature<th>Montant<th>Source</tr>${L.map(e=>`<tr><td>${E(e.ref)}<td>${E(frd(e.date))}<td>${E(e.nature)}<td>${E(fm(e.montant))} ${E(e.dev)}<td>${E(e.source||'—')}`).join('')}</table></div><p><b>Totaux :</b> ${Object.keys(tot).map(k=>E(fm(tot[k]))+' '+E(k)).join(' · ')}</p>`:'<p class=mut>Aucune contribution enregistrée.</p>'}`)};
(function(){const o=window.memberHome;if(typeof o!=='function')return;
  window.memberHome=function(mid){const r=o.apply(this,arguments);try{
    const m=(db.membres||[]).find(x=>x.id===mid);if(!m||G('v27box'))return r;
    const d=document.createElement('div');d.innerHTML=inbox(m);
    const hero=document.querySelector('#root .v16hero2')||document.querySelector('#root .card');
    if(hero)hero.insertAdjacentElement('afterend',d.firstElementChild)}catch(e){warn('portail',e)}return r}})();
})();

