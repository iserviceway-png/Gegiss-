
/* GEGISS V1.33 — connexion par scan de la carte (QR authentifié), messagerie interne de l'espace membre,
   tableau de bord du trésorier (soldes USD/CDF/EUR, éléments non cochés masqués, sans « Membres ») */
(function(){'use strict';
if(window.__v33)return;window.__v33=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v33 '+l,e)}catch(x){}}};
const css=document.createElement('style');css.textContent=`
#v33sc,#v33m{position:fixed;inset:0;background:#000c;z-index:60;overflow:auto;padding:14px;display:flex;align-items:flex-start;justify-content:center}
#v33sc>div,#v33m>div{background:var(--card,#fff);color:inherit;border-radius:14px;padding:16px;width:100%;max-width:460px;box-sizing:border-box}
#v33sc video{width:100%;border-radius:10px;background:#10171d;display:block;max-height:50vh}
.v33ok{color:#2e7d32;font-weight:700}.v33ko{color:#b3372f;font-weight:700}
.v33g{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.v33g button{flex:0 1 auto}
#v33sd small{opacity:.8}.v33h{display:none!important}`;
document.head.appendChild(css);

/* ================= 1. SCANNER MA CARTE (connexion espace membre) ================= */
let stream=null,tm=null,busy=false;
function stopCam(){clearInterval(tm);tm=null;if(stream){try{stream.getTracks().forEach(t=>t.stop())}catch(e){}stream=null}}
window.v33ScanClose=function(){stopCam();busy=false;const d=G('v33sc');if(d)d.remove()};
const QRX=/[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}|\b[A-HJ-NP-Z2-9]{10}\b/g;
function expired(m){if(!m.cardIssued)return false;const d=new Date(m.cardIssued+'T12:00:00');if(isNaN(d))return false;d.setFullYear(d.getFullYear()+1);return d.toISOString().slice(0,10)<new Date().toISOString().slice(0,10)}
function setMsg(h,ok){const e=G('v33smsg');if(e){e.className=ok?'v33ok':'v33ko';e.innerHTML=h}}
function fail(raw,why){
  const f=(+(safe(()=>ls('egl_qfail'))||0))+1;
  if(f>=5){safe(()=>{lset('egl_qlock',String(Date.now()+10*60000));lset('egl_qfail','0')});why='Trop d’essais refusés. Accès bloqué 10 minutes.'}else safe(()=>lset('egl_qfail',String(f)));
  safe(()=>{log('Accès refusé : QR de carte non authentique','—','Membre');save()});
  setMsg('⛔ Accès refusé — '+E(why),false);busy=false;
}
function handle(raw){
  if(busy)return;busy=true;raw=String(raw||'').trim();
  const lk=+(safe(()=>ls('egl_qlock'))||0);if(Date.now()<lk){setMsg('⛔ Trop d’essais. Réessayez dans '+Math.ceil((lk-Date.now())/60000)+' minute(s).',false);busy=false;return}
  safe(()=>reload());
  let m=null;
  if(/^GEG1\|/.test(raw)){
    if(typeof window.gqVerify!=='function'){return fail(raw,'Vérification indisponible.')}
    const r=window.gqVerify(raw);if(r.err)return fail(raw,r.err.replace(/^❌\s*/,''));m=r.m;
  }else{
    const t=raw.toUpperCase().match(QRX);
    if(!t)return fail(raw,'Ce QR n’a pas été généré par le système Gegiss.');
    let c=t[t.length-1];if(c.indexOf('-')<0)c=c.slice(0,5)+'-'+c.slice(5);
    m=(db.membres||[]).find(x=>x.qrk&&x.qrk===c);
    if(!m)return fail(raw,'Carte non reconnue : ce QR n’a pas été généré par le système Gegiss.');
    if(m.qrOn!==true)return fail(raw,'QR inactif : cette carte n’a pas encore été activée par un administrateur habilité.');
  }
  if(expired(m)){setMsg('⛔ Accès refusé — carte expirée (validité 1 an). Demandez son renouvellement au secrétariat.',false);busy=false;return}
  safe(()=>lset('egl_qfail','0'));safe(()=>{log('Connexion espace membre (scan de la carte)',m.nom,'Membre');save()});
  setMsg('✅ Carte authentique — ouverture de votre espace…',true);
  stopCam();setTimeout(()=>{window.v33ScanClose();memberHome(m.id)},350);
}
window.v33Scan=function(){
  window.v33ScanClose();
  const d=document.createElement('div');d.id='v33sc';
  d.innerHTML=`<div><h3 style="margin:0 0 6px">📷 Scanner ma carte</h3><p class=mut style="margin:0 0 8px;font-size:13px">Placez le QR de votre carte de membre devant la caméra. L’accès à votre espace n’est accordé que si le QR a été généré par le système Gegiss.</p>
  <div id=v33cam></div><p id=v33smsg class=mut style="min-height:20px"></p>
  <label class=btn style="display:inline-block;margin:4px 0">🖼️ Choisir une photo du QR<input type=file accept="image/*" style="display:none" id=v33img></label>
  <details style="margin:6px 0"><summary>Saisir le code à la main</summary><input id=v33txt placeholder="Code de la carte" autocomplete=off spellcheck=false style="width:100%;margin:6px 0"><button type=button class=pri id=v33go>Vérifier</button></details>
  <div style="display:flex;gap:8px;margin-top:8px"><button type=button id=v33ag>Scanner à nouveau</button><button type=button onclick="v33ScanClose()">Fermer</button></div></div>`;
  document.body.appendChild(d);
  G('v33go').onclick=()=>{busy=false;handle(G('v33txt').value)};
  G('v33ag').onclick=()=>{busy=false;window.v33Scan()};
  G('v33img').onchange=async function(){const f=this.files&&this.files[0];this.value='';if(!f)return;busy=false;
    if(!('BarcodeDetector' in window))return setMsg('Ce navigateur ne sait pas lire un QR : utilisez Google Chrome ou saisissez le code.',false);
    try{const r=await new BarcodeDetector({formats:['qr_code']}).detect(await createImageBitmap(f));if(r&&r[0])handle(r[0].rawValue);else setMsg('Aucun QR lisible sur cette photo.',false)}catch(e){setMsg('Image illisible.',false)}};
  if(!('BarcodeDetector' in window)){setMsg('Le scan par caméra n’est pas disponible sur ce navigateur. Ouvrez l’application avec Google Chrome, ou saisissez le code.',false);return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){setMsg('Caméra indisponible sur cet appareil.',false);return}
  const det=new BarcodeDetector({formats:['qr_code']});
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(s=>{
    if(!G('v33sc')){s.getTracks().forEach(t=>t.stop());return}
    stream=s;const v=document.createElement('video');v.playsInline=true;v.muted=true;v.autoplay=true;v.srcObject=s;G('v33cam').appendChild(v);
    tm=setInterval(async()=>{if(busy||!G('v33sc'))return;try{const r=await det.detect(v);if(r&&r[0]&&r[0].rawValue)handle(r[0].rawValue)}catch(e){}},300);
  }).catch(()=>setMsg('Caméra inaccessible : autorisez l’accès à la caméra, ou saisissez le code.',false));
};
window.v21QrCam=window.v33Scan; /* l'ancien bouton « Scanner avec la caméra » utilise le même contrôle d'authenticité */
function addScanBtn(){const r=G('root');if(!r||G('v33scb'))return;
  const t=r.textContent||'';const bs=[...r.querySelectorAll('button')];
  const ref=bs.find(b=>/Je suis membre|Mon espace membre/.test(b.textContent))||null;
  let anchor=null;
  if(/Mon espace membre/.test(t)&&r.querySelector('#f_mnom'))anchor=r.querySelector('.card h2')||null;
  if(!anchor)return;
  const p=document.createElement('p');p.id='v33scb';p.innerHTML='<button type=button class=pri onclick="v33Scan()">📷 Scanner ma carte</button>';
  if(anchor.tagName==='H2'){const n=anchor.nextElementSibling;(n||anchor).insertAdjacentElement(n?'afterend':'afterend',p)}else anchor.insertAdjacentElement('afterend',p)}

/* ================= 2. MESSAGERIE INTERNE de l'espace membre ================= */
const peers=mid=>{db.mbPeers=db.mbPeers||{};return (db.mbPeers[mid]=db.mbPeers[mid]||[])};
function addPeer(a,b){const x=peers(a),y=peers(b);if(!x.includes('m:'+b))x.push('m:'+b);if(!y.includes('m:'+a))y.push('m:'+a)}
const oc=window.memberContacts;
if(typeof oc==='function')window.memberContacts=function(m){let L=[];try{L=oc.apply(this,arguments)||[]}catch(e){L=[]}
  safe(()=>{const eg=nz(m.egl||'');
    (db.comite||[]).filter(c=>c.mid&&c.mid!==m.id&&(!eg||nz(c.egl)===eg)&&(c.fin||'9999')>=new Date().toISOString().slice(0,10)).forEach(c=>{if(!L.includes('m:'+c.mid))L.push('m:'+c.mid)});
    peers(m.id).forEach(k=>{if(!L.includes(k))L.push(k)});
  },'contacts');return L};
function ov(h){let d=G('v33m');if(!d){d=document.createElement('div');d.id='v33m';d.addEventListener('click',e=>{if(e.target.id==='v33m')d.remove()});document.body.appendChild(d)}d.innerHTML='<div>'+h+'</div>'}
window.v33MsgClose=function(){const d=G('v33m');if(d)d.remove()};
function openChat(mid,key){window.__v33to=key;window._chatTo=key;window.v33MsgClose();memberHome(mid);
  setTimeout(()=>{const b=G('chatMsgs');if(b){b.scrollIntoView({block:'center'});const t=G('chatTxt');if(t)t.focus()}},250)}
window.v33MsgMenu=function(mid){const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;
  const eg=nz(m.egl||''),today=new Date().toISOString().slice(0,10);
  const com=(db.comite||[]).filter(c=>c.mid&&c.mid!==mid&&(!eg||nz(c.egl)===eg)&&(c.fin||'9999')>=today);
  const adm=(db.users||[]).filter(u=>!u.blocked&&u.role==='admin');
  ov(`<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">💬 Messagerie</h3><button type=button onclick="v33MsgClose()">Fermer ✕</button></div>
  <p class=mut style="font-size:13px">Écrire à l’intérieur de Gegiss (aucune application externe).</p>
  <h4 style="margin:8px 0 2px">🗳️ Membres du comité de mon église</h4><div class=v33g>${com.map(c=>`<button type=button onclick="v33Pick('${E(mid)}','m:${E(c.mid)}')">${E(c.nom)} <small>(${E(c.poste||'')})</small></button>`).join('')||'<span class=mut>Aucun membre du comité enregistré.</span>'}</div>
  <h4 style="margin:8px 0 2px">🛡️ Administrateur</h4><div class=v33g>${adm.map(u=>`<button type=button onclick="v33Pick('${E(mid)}','u:${E(u.id)}')">${E(u.nom)}</button>`).join('')||'<span class=mut>Aucun administrateur.</span>'}</div>
  <h4 style="margin:8px 0 2px">⛪ Membre d’une autre église</h4>
  <input id=v33q placeholder="🔍 Nom complet (3 lettres minimum)…" oninput="v33Find('${E(mid)}')" style="width:100%"><div id=v33r class=v33g></div>`)};
window.v33Pick=function(mid,key){if(key[0]==='m')addPeer(mid,key.slice(2));safe(()=>save());openChat(mid,key)};
window.v33Find=function(mid){const q=nz((G('v33q')||{}).value),R=G('v33r');if(!R)return;if(q.length<3){R.innerHTML='';return}
  const L=(db.membres||[]).filter(x=>x.id!==mid&&nz(x.nom).includes(q)&&!['Radié','Transféré'].includes(x.statut)).slice(0,12);
  R.innerHTML=L.map(x=>`<button type=button onclick="v33Pick('${E(mid)}','m:${E(x.id)}')">${E(x.nom)} <small>${E(x.egl||'')}</small></button>`).join('')||'<span class=mut>Aucun membre trouvé.</span>'};
window.v30MemMsg=window.v33MsgMenu; /* l'ancien bouton « Écrire à un membre d'une autre église » ouvre la messagerie interne */
const omh=window.memberHome;
if(typeof omh==='function'&&!omh.__v33){const w=function(mid){const r=omh.apply(this,arguments);
  safe(()=>{const root=G('root');if(!root||!(db.membres||[]).some(x=>x.id===mid))return;
    if(!G('v33mi')){const q=[...root.querySelectorAll('button')].find(b=>/Quitter/.test(b.textContent));
      if(q){const b=document.createElement('button');b.id='v33mi';b.type='button';b.title='Messagerie';b.textContent='💬 Messagerie';b.setAttribute('onclick',"v33MsgMenu('"+E(mid)+"')");q.insertAdjacentElement('beforebegin',b)}}
    const sel=G('chatTo'),m0=(db.membres||[]).find(x=>x.id===mid);
    if(sel&&m0){const want=window.__v33to;const have=new Set([...sel.options].map(o=>o.value));
      const ex=[];(db.comite||[]).forEach(c=>{if(c.mid&&c.mid!==mid&&nz(c.egl)===nz(m0.egl||''))ex.push('m:'+c.mid)});peers(mid).forEach(k=>ex.push(k));
      ex.forEach(k=>{if(have.has(k))return;have.add(k);const x=(db.membres||[]).find(y=>y.id===k.slice(2));if(!x)return;
        const o=document.createElement('option');o.value=k;const cm=(db.comite||[]).find(c=>c.mid===x.id);o.textContent=x.nom+(cm?' — '+(cm.poste||'Comité'):' — '+(x.egl||'Membre'));sel.appendChild(o)});
      if(want&&have.has(want)){sel.value=want;window.chatMemberTo(want)}window.__v33to=null}
    const o=G('v30mmb');if(o){const bt=o.querySelector('button');if(bt){bt.textContent='💬 Écrire (comité, administrateur, autre église)';bt.setAttribute('onclick',"v33MsgMenu('"+E(mid)+"')")}}
  },'mi');return r};w.__v33=1;window.memberHome=w}

/* ================= 3. TABLEAU DE BORD (trésorier et éléments non cochés) ================= */
const DWDEF=['k_membres','k_depts','k_acts','k_treso','todo','alerts','sign','events'];
const pref=id=>{const p=typeof me!=='undefined'&&me&&me.dashPrefs;return p&&Object.prototype.hasOwnProperty.call(p,id)?!!p[id]:DWDEF.includes(id)};
const isTre=()=>typeof me!=='undefined'&&me&&me.role==='tresorier';
const hide=(el,on)=>{if(!el)return;if(el.classList.contains('v33h')!==!!on)el.classList.toggle('v33h',!!on)};
function dashFix(){
  if(typeof cur==='undefined'||cur!=='accueil')return;const main=G('main');if(!main||!main.querySelector('.hero'))return;
  const tre=isTre();
  /* cartes Membres / Départements du résumé */
  main.querySelectorAll('#v15dash .v15k').forEach(k=>{const s=(k.querySelector('small')||{}).textContent||'';
    if(/^Membres/i.test(s))hide(k,tre||!pref('k_membres'));
    else if(/^Départements/i.test(s))hide(k,!pref('k_depts'))});
  const ch=main.querySelector('.v15chart');if(ch)hide(ch,tre||!pref('k_depts'));
  /* cartes d'origine */
  main.querySelectorAll('.grid > .kpi').forEach(k=>{const s=((k.querySelector('small')||{}).textContent||'').trim();
    if(/^Membres/i.test(s))hide(k,tre||!pref('k_membres'));
    else if(/^Départements/i.test(s))hide(k,!pref('k_depts'));
    else if(/^Activités à venir/i.test(s))hide(k,!pref('k_acts'))});
  main.querySelectorAll('.card').forEach(c=>{const h=((c.querySelector('h4')||{}).textContent||'').trim();
    if(/^Répartition des membres|^Membres par/i.test(h))hide(c,tre);
    if(/^Prochaines activités/.test(h))hide(c,!pref('events'))});
  /* soldes USD / CDF / EUR : une seule ligne ; masqués si décochés */
  const can_=typeof can==='function'&&can('finance');hide(G('v39tr'),!(can_&&pref('k_treso')));
  /* nom de l'entité : « Église locale de … » ou « Groupe de … » */
  const lab=window.v39Label&&window.v39Label();const hs=main.querySelector('.hero small:last-of-type, .hero > div small');
  const small=[...main.querySelectorAll('.hero > div:first-child small')].pop();
  if(lab&&small&&small.textContent!==lab)small.textContent=lab;
}
let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>{safe(dashFix,'dash');safe(addScanBtn,'scanbtn')},120)}).observe(document.documentElement,{childList:true,subtree:true});
setInterval(()=>{safe(dashFix,'dash');safe(addScanBtn,'scanbtn')},1500);
})();

