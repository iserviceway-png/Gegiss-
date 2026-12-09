
(function(){
const $=id=>document.getElementById(id),Q=window.gQR;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const hasP=k=>{const m=ME();return !!(m&&(m.role==='admin'||(Array.isArray(m.perms)&&m.perms.includes(k))))};
const staff=()=>hasP('qrScan')||hasP('qrCards'); /* aucun droit hérité : permissions cochées explicitement */
const scanOK=()=>hasP('qrScan');
const activOK=()=>hasP('qrActiv');
const isSup=()=>{const m=ME();return !!(m&&m.sup)};
const NOACT=/d[ée]c[ée]d|radi|exclu|suspend|inactif|transf[ée]r|disciplin|perdu de vue|bloqu/i;
const lg=(t)=>{try{log(t)}catch(e){}};
const key=()=>{if(!db.qrKey){const a=new Uint8Array(16);crypto.getRandomValues(a);db.qrKey=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');try{save()}catch(e){}}return db.qrKey};
const sig=(id,v)=>Q.hmac(key(),id+'|'+v).slice(0,16);
const SV=()=>typeof window.__srvMode==='function'&&window.__srvMode();const QS=window.__qrS=window.__qrS||{};const qOn=m=>SV()?!!(QS[m.id]&&QS[m.id].on):m.qrOn===true;
const code=m=>SV()&&QS[m.id]&&QS[m.id].code?QS[m.id].code:'GEG1|'+m.id+'|'+(m.qrv||1)+'|'+sig(m.id,m.qrv||1);
function verify(c){
if(!scanOK()){lg('QR : scan refusé (utilisateur non autorisé)');return{err:'⛔ Scan refusé : votre compte n’a pas l’autorisation de scanner les cartes de membre.'}}
const p=String(c||'').trim().split('|');if(p.length!==4||p[0]!=='GEG1')return{err:'Ce code n’est pas une carte de membre Gegiss.'};
const m=(db.membres||[]).find(x=>x.id===p[1]);if(!m)return{err:'Membre introuvable sur cet appareil : les données de l’église ne sont pas présentes ici.'};
if(!db.qrKey)return{err:'Aucune carte n’a été générée sur cet appareil.'};
if(sig(m.id,p[2])!==p[3]){lg('QR : jeton falsifié ou invalide');return{err:'❌ QR non valide : il n’a pas été généré par le système.'}}
if(String(m.qrv||1)!==p[2])return{err:'Cette carte a été remplacée. Demandez la nouvelle carte à l’église.'};
try{if(typeof own==='function'&&ME().role!=='admin'&&!own([m]).length)return{err:'Ce membre n’appartient pas à votre église.'}}catch(e){}
if(m.qrOn!==true){lg('QR : scan d’une carte non activée — '+m.nom);return{err:'QR inactif : cette carte n’a pas encore été activée par un administrateur habilité.'}}
if(m.blocked||m.archive||NOACT.test(String(m.statut||''))){return{err:'Le compte de ce membre n’est pas actif (statut : '+(m.statut||'bloqué')+').'}}
if(m.qrExp&&m.qrExp<new Date().toISOString().slice(0,10))return{err:'QR expiré le '+m.qrExp+'. Demandez sa réactivation.'};
m.qrScans=(m.qrScans||0)+1;m.qrLast=new Date().toISOString();lg('Scan QR réussi — '+m.nom);try{save()}catch(e){}
return{m}}
window.gqVerify=verify;window.gqToken=code;
/* fenêtre */
function modal(h){let d=$('gqv');if(!d){d=document.createElement('div');d.id='gqv';d.style.cssText='position:fixed;inset:0;background:#000b;z-index:40;overflow:auto;padding:14px';d.addEventListener('click',e=>{if(e.target.id==='gqv')close()});document.body.appendChild(d)}
d.innerHTML=`<div style="max-width:430px;margin:auto;background:#fff;color:#16252f;border-radius:14px;padding:16px">${h}</div>`;d.style.display='block'}
function close(){const d=$('gqv');if(d)d.style.display='none';stop()}
window.gqClose=close;
const FIELDS=[['egl','Église'],['statut','Statut'],['categorie','Catégorie'],['sexe','Sexe'],['dept','Département'],['bapt','Baptisé(e) le'],['age','Âge'],['date','Membre depuis'],['tel','Téléphone'],['adr','Adresse']];
function info(m,own){modal(`<h3 style="margin:0 0 4px">${own?'👤 Mon espace membre':'✅ Accès réussi'}</h3><p style="color:#2e7d32;margin:0 0 8px;font-weight:700">✅ Accès réussi — carte authentique</p>${m.photo?`<img src="${SU(m.photo)}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:50%;border:3px solid var(--acc);display:block;margin:0 0 8px">`:''}<div style="font-size:20px;font-weight:700;margin-bottom:8px">${E(m.nom)}</div>${FIELDS.filter(f=>m[f[0]]).map(f=>`<div style="padding:5px 0;border-bottom:1px solid #e3e8ec"><small style="color:#6b7b86">${f[1]}</small><br>${E(m[f[0]])}</div>`).join('')}
${own?'<p style="font-size:12px;color:#6b7b86;margin-top:10px">Accès en lecture seule à vos informations personnelles. Gardez votre carte privée.</p>':''}
<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${!own&&staff()?`<button class=pri onclick="gqOpen('${m.id}')">📂 Ouvrir dans Membres</button><button onclick="gqCard('${m.id}')">🔳 Voir la carte</button>`:''}<button onclick="gqClose()">Fermer</button></div>`)}
window.gqOpen=function(id){const m=db.membres.find(x=>x.id===id);close();try{go('membres')}catch(e){}setTimeout(()=>{const t=(m.nom||'').toLowerCase(),el=[...document.querySelectorAll('#main tr,#main .card,#main .ev')].reverse().find(n=>n.textContent.toLowerCase().includes(t)&&!n.querySelector('table'));if(el){el.scrollIntoView({block:'center'});el.classList.add('gflash');setTimeout(()=>el.classList.remove('gflash'),2500)}},250)};
/* activation / désactivation (administrateur habilité uniquement) */
window.gqSetActive=function(id,on){const m=(db.membres||[]).find(x=>x.id===id);if(!m)return;
if(!activOK()){lg('QR : tentative d’activation refusée');return alert('⛔ Seul un administrateur habilité peut activer ou désactiver un QR.')}
if(on&&(m.blocked||NOACT.test(String(m.statut||''))))return alert('Ce membre n’est pas actif : le QR ne peut pas être activé.');
if(!confirm((on?'Activer':'Désactiver')+' le QR de '+m.nom+' ?'))return;
if(SV()){window.__srvQr(id,on?'on':'off').then(ok=>{if(!ok)return;if($('gcard'))gqCard(id);else{const r=$('gqrows');if(r)r.innerHTML=rows('')}window.gToast&&gToast(on?'✅ QR activé':'QR désactivé')});return}
const d=new Date().toISOString().slice(0,10);
if(on){m.qrOn=true;m.qrOnBy=ME().nom;m.qrOnAt=d;const e=new Date();e.setFullYear(e.getFullYear()+1);m.qrExp=e.toISOString().slice(0,10)}
else{m.qrOn=false;m.qrOffAt=d;m.qrOffBy=ME().nom}
lg('QR '+(on?'activé':'désactivé')+' — '+m.nom);try{save()}catch(e){}
if($('gcard'))gqCard(id);else{const r=$('gqrows');if(r)r.innerHTML=rows('')}window.gToast&&gToast(on?'✅ QR activé':'QR désactivé')};
/* carte imprimable */
window.gqCard=function(id){const m=db.membres.find(x=>x.id===id);if(!m)return;if(SV()&&!(QS[id]&&QS[id].code)){window.__srvQr(id).then(ok=>{if(ok)gqCard(id)});return}const c=code(m);
modal(`<div id=gcard style="text-align:center"><div style="font-weight:700">⛪ ${E(m.egl||db.eg.nom||'')}</div>${m.photo?`<img src="${SU(m.photo)}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:50%;border:3px solid var(--acc);display:block;margin:8px auto 0">`:''}<div style="font-size:21px;margin:6px 0">${E(m.nom)}</div>${Q.svg(c,230)}<div style="font-size:12px;margin-top:6px">Carte de membre — le QR ne fonctionne qu’une fois activé et scanné par une personne autorisée</div></div>
<p class=gqno style="margin:8px 0;font-weight:700;color:${qOn(m)?'#2e7d32':'#b3372f'}">${qOn(m)?'🟢 QR actif'+(m.qrExp?' jusqu’au '+E(m.qrExp):''):'🔴 QR inactif (aucune action possible au scan)'}</p>
<div class=gqno style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap">${activOK()?(qOn(m)?`<button onclick="gqSetActive('${m.id}',false)">⏸️ Désactiver le QR</button>`:`<button class=pri onclick="gqSetActive('${m.id}',true)">✅ Activer le QR</button>`):''}${isSup()?'<button class=pri onclick="print()">🖨️ Imprimer</button>':''}<label class=btn style="cursor:pointer;padding:6px 10px;border:1px solid var(--bd);border-radius:8px">📷 Photo<input type=file accept="image/*" capture=user hidden onchange="gqPhoto('${m.id}',this)"></label><button onclick="gqRegen('${m.id}')">🔁 Nouvelle carte</button><button onclick="gqClose()">Fermer</button></div><small class=gqno style="color:#6b7b86">« Nouvelle carte » annule l’ancienne (carte perdue ou partagée) ; la nouvelle carte est inactive jusqu’à son activation.</small>`)};
window.gqRegen=function(id){const m=db.membres.find(x=>x.id===id);if(!m||!confirm('Annuler l’ancienne carte de '+m.nom+' et en créer une nouvelle ?'))return;if(!activOK())return alert('⛔ Réservé à un administrateur habilité.');if(SV()){window.__srvQr(id,'regen').then(ok=>{if(ok){gqCard(id);window.gToast&&gToast('✅ Nouvelle carte créée : à activer')}});return}m.qrv=(m.qrv||1)+1;m.qrOn=false;lg('QR régénéré (ancien jeton annulé, QR inactif) — '+m.nom);try{save()}catch(e){}gqCard(id);window.gToast&&gToast('✅ Nouvelle carte créée : à activer')};
window.gqPhoto=function(id,inp){const m=db.membres.find(x=>x.id===id),f=inp.files[0];if(!m||!f)return;const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const S=240,c=document.createElement('canvas');c.width=c.height=S;const k=Math.min(im.width,im.height),sx=(im.width-k)/2,sy=(im.height-k)/2;c.getContext('2d').drawImage(im,sx,sy,k,k,0,0,S,S);URL.revokeObjectURL(u);m.photo=c.toDataURL('image/jpeg',0.72);try{save()}catch(e){}gqCard(id);window.gToast&&gToast('✅ Photo enregistrée')};im.onerror=()=>alert('Image illisible.');im.src=u};
/* scanner */
let stream=null;function stop(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
function result(c){stop();if(SV()&&window.__srvScan){window.__srvScan(c).then(show);return}show(verify(c))}
function show(r){if(r.err){modal(`<h3 style="margin:0 0 8px;color:#b3372f">⛔ Accès refusé</h3><p style="color:#b3372f">${E(r.err)}</p><div style="display:flex;gap:8px"><button class=pri onclick="gqScan()">Scanner à nouveau</button><button onclick="gqClose()">Fermer</button></div>`)}else info(r.m,false)}
window.gqScan=function(){if(!scanOK()){lg('QR : ouverture du scanner refusée');return alert('⛔ Le scanner est réservé aux utilisateurs autorisés.')}modal(`<h3 style="margin:0 0 8px">📷 Scanner une carte de membre</h3><p style="font-size:13px;color:#6b7b86;margin:0 0 8px">Placez le QR de la carte devant la caméra. L’accès est accordé uniquement si la carte a été générée par le système.</p><div id=gqcam style="min-height:160px;background:#10171d;border-radius:10px;overflow:hidden"></div><p id=gqmsg style="font-size:13px;color:#6b7b86"></p><div style="display:flex;gap:8px;margin-top:10px"><button onclick="gqClose()">Fermer</button></div>`);
const det=('BarcodeDetector' in window)?new BarcodeDetector({formats:['qr_code']}):null;
if(!det){$('gqmsg').textContent='Le scan n’est pas disponible sur ce navigateur. Ouvrez l’application avec Google Chrome (Android) pour scanner une carte.';return}
navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(s=>{stream=s;const v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.muted=true;v.style.cssText='width:100%;display:block';$('gqcam').innerHTML='';$('gqcam').appendChild(v);v.srcObject=s;
const loop=async()=>{if(!stream)return;try{const r=await det.detect(v);if(r&&r[0]){result(r[0].rawValue);return}}catch(e){}setTimeout(loop,250)};loop()}).catch(()=>{$('gqmsg').textContent='Caméra inaccessible : autorisez l’accès à la caméra pour scanner.'})};
/* module "Cartes QR" */
const list=q=>{let a=[];try{a=db.membres||[];if(typeof own==='function')a=own(a)}catch(e){}q=(q||'').toLowerCase();return a.filter(m=>m&&(!q||(m.nom||'').toLowerCase().includes(q))).slice(0,60)};
const rows=q=>list(q).map(m=>`<div class=ev style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0"><span><b>${E(m.nom)}</b><br><small class=mut>${E(m.statut||'')} · ${qOn(m)?'🟢 QR actif':'🔴 QR inactif'}</small></span><button onclick="gqCard('${m.id}')">🔳 Carte</button>${activOK()?(qOn(m)?` <button onclick="gqSetActive('${m.id}',false)">⏸️</button>`:` <button class=pri onclick="gqSetActive('${m.id}',true)">✅ Activer</button>`):''} <button onclick="mhReceipt('${m.id}',new Date().getFullYear())" title="Reçu de dons de l’année">🧾</button></div>`).join('')||'<p class=mut>Aucun membre trouvé.</p>';
window.gqFilter=v=>{const r=$('gqrows');if(r)r.innerHTML=rows(v)};
V.qrCards=function(){if(SV()&&!QS.__loaded){QS.__loaded=1;window.__srvQrStatus&&window.__srvQrStatus().then(()=>setTimeout(()=>{try{gqFilter('')}catch(e){}},0))}return `<div class=card><h3>🔳 Cartes QR des membres</h3><p class=mut>Chaque carte contient un QR signé, inactif par défaut. Il ne produit un effet que s’il a été activé par un administrateur habilité et scanné par un utilisateur autorisé.</p><div style="display:flex;gap:8px;margin-bottom:8px">${scanOK()?'<button class=pri onclick="gqScan()">📷 Scanner une carte</button>':''}</div><input placeholder="🔍 Chercher un membre" oninput="gqFilter(this.value)"><div id=gqrows>${rows('')}</div></div>`};
try{[['qrCards','Cartes QR des membres'],['qrScan','Scanner les QR des membres'],['qrActiv','Activer / désactiver les QR des membres']].forEach(x=>{if(!MODS.some(y=>y[0]===x[0]))MODS.push(x)})}catch(e){}try{IC.qrCards='🔳'}catch(e){}
const _c=window.can;window.can=function(m){if(m==='qrCards'){try{return hasP('qrCards')||hasP('qrScan')||hasP('qrActiv')}catch(e){return false}}return _c.apply(this,arguments)};
/* points d'entrée : écran de connexion + en-tête */
setInterval(()=>{try{
const b=document.querySelector('[onclick*="memberUI"]');
const g=$('gtools');if(g&&!$('gqhd')&&scanOK()){const x=document.createElement('button');x.id='gqhd';x.title='Scanner une carte de membre';x.textContent='📷';x.onclick=gqScan;g.appendChild(x)}}catch(e){}},1500);
const st=document.createElement('style');st.textContent='@media print{body>*:not(#gqv){display:none!important}#gqv{position:static!important;background:#fff!important;padding:0!important}#gqv .gqno{display:none!important}}';document.head.appendChild(st);
})();

