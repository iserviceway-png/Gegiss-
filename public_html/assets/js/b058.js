
/* GEGISS V1.34 — départements : responsable lié par identifiant du membre ; bouton d'appel dans Contacts ;
   messages vocaux dans la messagerie instantanée */
(function(){'use strict';
if(window.__v34)return;window.__v34=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v34 '+l,e)}catch(x){}}};
const css=document.createElement('style');css.textContent=`
.v34mic.rec{background:#c0392b;color:#fff}.v34pv{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 8px;background:rgba(0,0,0,.06);border-radius:10px;margin:4px 0}
.v34pv audio{max-width:100%;height:36px}.bb audio{max-width:220px;height:36px;display:block;margin-top:6px}`;
document.head.appendChild(css);

/* ================= 1. DÉPARTEMENTS : responsable lié par identifiant ================= */
function findMember(d){
  const L=db.membres||[];if(d.respId){const m=L.find(x=>x.id===d.respId);if(m)return m}
  const n=nz(d.resp);if(!n)return null;
  const c=L.filter(x=>nz(x.nom)===n);if(!c.length)return null;
  return c.find(x=>nz(x.egl)===nz(d.egl))||c[0]}
function depLink(){
  if(!db||!Array.isArray(db.depts))return false;let ch=false;
  /* doublons exacts (même nom + même église) : on garde celui qui a un responsable */
  const seen=new Map();
  db.depts=db.depts.filter(d=>{if(!d||!String(d.nom||'').trim())return true;const k=nz(d.nom)+'|'+nz(d.egl);const p=seen.get(k);
    if(!p){seen.set(k,d);return true}
    const has=x=>!!(String(x.resp||'').trim()||x.respId);
    if(has(d)&&!has(p)){Object.assign(p,{resp:d.resp,respId:d.respId});ch=true}
    ch=true;return false});
  db.depts.forEach(d=>{if(!d)return;const m=findMember(d);
    if(m){if(d.respId!==m.id){d.respId=m.id;ch=true}if(d.resp!==m.nom){d.resp=m.nom;ch=true}}
    else if(d.respId&&!(db.membres||[]).some(x=>x.id===d.respId)){/* membre supprimé : on garde le nom, on retire le lien mort */delete d.respId;ch=true}});
  return ch}
window.v34DepLink=function(){if(safe(depLink,'link')){safe(()=>save())}};
const osv=window.sv;
if(typeof osv==='function'&&!osv.__v34)window.sv=function(m,id){
  let pick=null;
  if(m==='depts'){safe(()=>{const f=G('f_resp');if(f){const n=f.value.trim();const eg=typeof curEgl==='function'?curEgl():'';
    const c=(db.membres||[]).filter(x=>x.nom===n);pick=(c.find(x=>nz(x.egl)===nz(eg))||c[0]||{}).id||null}},'pick')}
  const r=osv.apply(this,arguments);
  if(m==='depts')safe(()=>{
    const eg=typeof curEgl==='function'?curEgl():'';
    const d=id?db.depts.find(x=>x.id===id):[...db.depts].reverse().find(x=>nz(x.egl)===nz(eg));
    if(d){if(String(d.resp||'').trim()&&pick)d.respId=pick;else if(!String(d.resp||'').trim())delete d.respId}
    depLink();save()},'post');
  return r};
if(typeof window.sv==='function')window.sv.__v34=1;
setTimeout(()=>safe(()=>window.v34DepLink(),'init'),900);
/* un membre renommé : le nom du département suit */
setInterval(()=>safe(()=>window.v34DepLink(),'tick'),4000);

/* ================= 2. CONTACTS : bouton d'appel vers la messagerie ================= */
function userOfMember(m){const L=db.users||[];
  return L.find(u=>u.mid===m.id)||L.find(u=>nz(u.nom)===nz(m.nom)&&!u.blocked)||null}
window.v34Call=function(cid){
  const c=(db.numeros||[]).find(x=>x.id===cid);const m=c&&(db.membres||[]).find(x=>x.id===c.mid);if(!m)return alert('Membre introuvable.');
  const u=userOfMember(m);
  if(u&&me&&u.id===me.id)return alert('C’est votre propre numéro.');
  const key=u?'u:'+u.id:'m:'+m.id;
  go('contact');
  setTimeout(()=>{safe(()=>{if(typeof chatOpen==='function')chatOpen(key)},'open');
    if(u){setTimeout(()=>{if(typeof v31Call==='function')v31Call(key,'audio')},350)}
    else setTimeout(()=>alert('« '+m.nom+' » n’a pas de compte utilisateur : l’appel vocal n’est possible qu’avec un compte. Vous pouvez lui écrire ou lui envoyer un message vocal.'),400)},350)};
const oN=V.numeros;
if(typeof oN==='function')V.numeros=function(){let h=oN.apply(this,arguments);
  try{if(typeof h!=='string')return h;
    h=h.replace(/<button type=button onclick="v30NumDel\('([^']+)'\)">/g,(a,id)=>`<button type=button class=pri title="Appeler via la messagerie" onclick="v34Call('${id}')">📞 Appeler</button> `+a)}catch(e){}
  return h};

/* ================= 3. MESSAGES VOCAUX (messagerie instantanée) ================= */
let rec=null;
function ctx(){ /* contexte de la conversation courante : expéditeur, destinataire */
  const box=G('chatMsgs');if(!box)return null;
  if(box.dataset.mid)return{from:'m:'+box.dataset.mid,to:box.dataset.to||window._chatTo,by:((db.membres||[]).find(x=>x.id===box.dataset.mid)||{}).nom||'Membre',egl:((db.membres||[]).find(x=>x.id===box.dataset.mid)||{}).egl||''};
  if(typeof me!=='undefined'&&me&&window._chatSel)return{from:'u:'+me.id,to:window._chatSel,by:me.nom,egl:(typeof curEgl==='function'?curEgl():'')||''};
  return null}
function setBtn(on,txt){const b=document.querySelector('.v34mic');if(b){b.classList.toggle('rec',!!on);b.textContent=txt||'🎤'}}
function clearPv(){const p=G('v34pv');if(p)p.remove()}
window.v34Mic=async function(){
  if(rec){rec.mr.stop();return}
  const c=ctx();if(!c||!c.to)return alert('Choisissez d’abord un destinataire.');
  if(!window.MediaRecorder||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return alert('Message vocal non disponible sur ce navigateur. Utilisez Google Chrome.');
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return alert('Micro inaccessible : autorisez l’accès au micro dans le navigateur (icône 🔒 de la barre d’adresse), puis réessayez.')}
  const types=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'],mt=types.find(t=>MediaRecorder.isTypeSupported(t))||'';
  let mr;try{mr=new MediaRecorder(st,Object.assign({audioBitsPerSecond:24000},mt?{mimeType:mt}:{}))}catch(e){st.getTracks().forEach(t=>t.stop());return alert('Enregistrement impossible sur ce navigateur.')}
  const ch=[],t0=Date.now();clearPv();
  rec={mr,st,t0};
  mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  mr.onstop=()=>{clearInterval(rec&&rec.tm);const dur=Math.round((Date.now()-t0)/1000);st.getTracks().forEach(t=>t.stop());const drop=rec&&rec.drop;rec=null;setBtn(false);
    if(drop)return;const bl=new Blob(ch,{type:mr.mimeType||mt||'audio/webm'});
    if(bl.size<800)return alert('Enregistrement trop court.');
    if(bl.size>600000)return alert('Message vocal trop long (maximum environ 1 minute).');
    const fr=new FileReader();fr.onload=()=>preview(fr.result,bl.type,dur,c);fr.readAsDataURL(bl)};
  mr.start(1000);setBtn(true,'⏹ 0 s');
  rec.tm=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);setBtn(true,'⏹ '+s+' s');if(s>=60&&rec)rec.mr.stop()},500)};
function preview(data,mime,dur,c){clearPv();
  const host=document.querySelector('.ctc');if(!host)return;
  const p=document.createElement('div');p.id='v34pv';p.className='v34pv';
  p.innerHTML=`<span>🎙️ ${dur} s</span><audio controls src="${(typeof SU==='function'?SU(data):data)}"></audio><button type=button class=pri id=v34send>Envoyer</button><button type=button id=v34re>↺ Refaire</button><button type=button id=v34no>✕</button>`;
  host.insertAdjacentElement('beforebegin',p);
  G('v34no').onclick=clearPv;G('v34re').onclick=()=>{clearPv();window.v34Mic()};
  G('v34send').onclick=()=>{const c2=ctx()||c;if(!c2||!c2.to)return;
    safe(()=>{(window.__gchat&&0);db.chat=db.chat||[];
      db.chat.push({id:(typeof uid==='function'?uid():Date.now().toString(36)),ts:Date.now(),date:new Date().toISOString().slice(0,10),r:0,egl:c2.egl,from:c2.from,to:c2.to,by:c2.by,txt:'🎤 Message vocal',voice:{data,mime,dur}});
      if(window.__gchat&&window.__gchat.persist){if(!window.__gchat.persist())alert('Message enregistré, mais la mémoire de l’appareil est presque pleine.')}
      save();clearPv();if(window.__gchat)window.__gchat.paint()},'send')}}
const og=window.gAtt;
window.gAtt=function(x){let h='';try{h=typeof og==='function'?og(x):''}catch(e){}
  if(x&&x.voice&&x.voice.data){const d=typeof SU==='function'?SU(x.voice.data):'';if(d)h+=`<audio controls preload=none src="${d}"></audio>`}
  return h};
function addMic(){document.querySelectorAll('.ctc').forEach(c=>{if(c.querySelector('.v34mic')||!c.querySelector('#chatTxt'))return;
  const b=document.createElement('button');b.type='button';b.className='v34mic';b.title='Message vocal';b.setAttribute('aria-label','Message vocal');b.textContent='🎤';b.onclick=()=>window.v34Mic();
  const send=[...c.querySelectorAll('button')].pop();c.insertBefore(b,send||null)})}
setInterval(()=>safe(addMic,'mic'),600);
})();

