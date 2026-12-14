
/* GEGISS V1.66 · ÉTAPE 1 — Espace membre autonome (mode serveur uniquement).
   Le code personnel, la session du membre, la carte QR et le scan sont gérés par le SERVEUR (api/espace_membre.php).
   Hors mode serveur, l'espace membre et les cartes QR fonctionnent exactement comme avant. */
(function(){'use strict';
window.GMEMBER_OFF=false;window.GMEMBER_OFF_MSG='Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système.'; /* connexion + réinitialisation membre DÉSACTIVÉES : mettre false pour réactiver (et MEMBER_LOGIN_ENABLED=1 côté serveur) */
const mode=()=>typeof window.__srvMode==='function'&&window.__srvMode();
const lg=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
function cfg(){let o={};try{o=JSON.parse(lg('egl_api')||'{}')}catch(e){}const G=window.GEGISS_CFG||{};let base=String(o.base||G.apiBase||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
const utok=()=>{try{const o=JSON.parse(sessionStorage.getItem('egl_utok')||'null');if(o&&o.exp>Date.now())return o.t}catch(e){}return null};
/* V07/12-M — Une fiche présente dans l'appareil mais absente du serveur (jamais envoyée, envoi refusé, supprimée côté serveur, église non reconnue…) est envoyée explicitement dans l'église de l'opération, puis l'opération est rejouée : plus de « Membre introuvable » pour un membre qui existe. */
async function healM(b){try{if(!b||b.member==null||!b.church_id||!window.__srv||!window.__srv.req)return false;const m=(db.membres||[]).find(x=>x&&String(x.id)===String(b.member));if(!m)return false;
  const r=await window.__srv.req('membres.php','',{a:'batch',church_id:b.church_id,ops:[{op:'save',record:m}]});const x=r&&r.j&&r.j.results&&r.j.results[0];
  if(r&&r.s===200&&x&&(x.status===200||x.status===201)){try{window.__srv.snap.set(String(m.id),JSON.stringify(m));if(x.v)window.__srv.ver.set(String(m.id),x.v)}catch(e){}try{console.info('Fiche rattrapée sur le serveur :',m.nom)}catch(e){}return true}return false}catch(e){return false}}
async function rq(a,o){o=o||{};if(o.body&&o.body.member!=null&&!o.__r){try{const m=(db.membres||[]).find(x=>x&&String(x.id)===String(o.body.member));if(m){const b=Object.assign({},o.body);if(!b.nom&&m.nom)b.nom=String(m.nom);o=Object.assign({},o,{body:b})}}catch(e){}
  const r1=await rq1(a,o);if(r1.s===404&&/introuvable/i.test(String((r1.j&&r1.j.error)||''))){try{if(window.__srv&&window.__srv.flushNow)await window.__srv.flushNow()}catch(e){}const r2=await rq1(a,Object.assign({},o,{__r:1}));if(r2.s===404&&/introuvable/i.test(String((r2.j&&r2.j.error)||''))&&await healM(o.body))return rq1(a,Object.assign({},o,{__r:1}));return r2}return r1}
  return rq1(a,o)}
async function rq1(a,o){o=o||{};const c=cfg();if(!c.base)return{s:0,j:{error:'Serveur non configuré.'}};const h={'Authorization':'Bearer '+c.token};
  if(o.member)h['X-Member-Token']=o.member;else{const t=utok();if(t)h['X-User-Token']=t}
  const u=c.base+'espace_membre.php?a='+a+(o.qs?'&'+o.qs:'');const q={method:o.body?'POST':'GET',headers:h};if(o.body){h['Content-Type']='application/json';q.body=JSON.stringify(o.body)}
  try{const r=await fetch(u,q);let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}}catch(e){return{s:0,j:{error:'Serveur injoignable.'}}}}
const msg=m=>{try{uiMsg(m)}catch(e){alert(m)}};
let CH=null;async function churches(){if(CH)return CH;const r=await rq('churches');CH=(r.j&&r.j.eglises)||[];return CH}
async function cid(){const u=(window.__srv||{}).user;if(u&&u.eglise&&u.eglise.id)return u.eglise.id;const n=nz(typeof curEgl==='function'?curEgl():'');const c=(await churches()).find(x=>nz(x.nom)===n);return c?c.id:null}

/* ── personnel : cartes QR (serveur) ── */
window.__srvQr=async function(id,op){const c=await cid();if(!c){msg('Église introuvable côté serveur.');return false}
  const r=op?await rq('qr',{body:{member:id,op:op,church_id:c}}):await rq('card',{body:{member:id,church_id:c}});
  if(r.s!==200){msg(r.j.error||'Opération refusée par le serveur.');return false}
  window.__qrS[id]={on:!!r.j.qr_actif,ver:r.j.qr_version,code:r.j.code};return true};
window.__srvQrStatus=async function(){const c=await cid();if(!c)return;const r=await rq('status',{qs:'church_id='+c});if(r.s!==200)return;
  Object.keys(r.j.acces||{}).forEach(k=>{const a=r.j.acces[k],o=window.__qrS[k]||{};window.__qrS[k]={on:!!a.qr_actif,ver:a.qr_version,code:o.code}})};
window.__srvScan=async function(code){const r=await rq('scan',{body:{code:code}});
  if(r.s===403)return{err:'⛔ Scan refusé : votre compte n’a pas l’autorisation de scanner les cartes de membre.'};
  if(r.s!==200)return{err:r.j.error||'Vérification impossible (serveur).'};
  const x=r.j.resultat;
  if(x==='valide')return{m:r.j.membre};
  return{err:({invalide:'❌ QR non valide : il n’a pas été généré par le système.',autre_eglise:'Ce membre n’appartient pas à votre église.',desactive:'QR inactif : cette carte n’a pas encore été activée par un administrateur habilité.',remplace:'Cette carte a été remplacée. Demandez la nouvelle carte à l’église.',inactif_statut:'Le compte de ce membre n’est pas actif.'})[x]||'Carte refusée.'}};

/* ── personnel : codes personnels (serveur) ── */
const P0=window.pinReset,B0=window.pinBulk,S0=window.pinShow,K0=window.pinBlock;
if(typeof P0==='function')window.pinReset=async function(id){if(!mode())return P0.apply(this,arguments);if(!pinOK())return;const m=db.membres.find(x=>x.id===id);if(!m)return;
  if(!(await ensAsk('Générer un nouveau code pour '+m.nom+' ? L’ancien code (s’il existe) ne fonctionnera plus.')))return;
  const c=await cid();if(!c)return msg('Église introuvable côté serveur.');const r=await rq('set_code',{body:{member:id,church_id:c}});
  if(r.s!==200)return msg(r.j.error||'Le serveur a refusé la génération du code.');S0([{nom:r.j.membre,tel:r.j.tel,pin:r.j.code}],'Code de '+m.nom)};
if(typeof B0==='function')window.pinBulk=async function(){if(!mode())return B0.apply(this,arguments);if(!pinOK())return;
  if(!(await ensAsk('Générer un code personnel pour tous les membres de l’église qui n’en ont pas encore ?')))return;
  const c=await cid();if(!c)return msg('Église introuvable côté serveur.');const r=await rq('bulk_codes',{body:{church_id:c}});
  if(r.s!==200)return msg(r.j.error||'Le serveur a refusé la génération.');if(!r.j.codes.length)return msg('Tous les membres ont déjà un code. Pour en refaire un, utilisez le bouton 🔑 sur la ligne du membre.');
  S0(r.j.codes.map(x=>({nom:x.membre,tel:x.tel,pin:x.code})),'Codes générés ('+r.j.codes.length+')')};
if(typeof S0==='function')window.pinShow=function(L,title){if(mode()&&/nouveau membre/i.test(title||'')){msg('Membre enregistré. Pour lui remettre un code personnel, utilisez le bouton 🔑 sur sa ligne (le code est généré par le serveur).');return}return S0.apply(this,arguments)};
if(typeof K0==='function')window.pinBlock=function(r){if(!mode())return K0.apply(this,arguments);return `<div class=card style="margin:10px 0;background:#f7f9fb"><b>🔑 Code personnel du membre</b><p class=mut style="margin:4px 0">Le code est généré et vérifié par le serveur ; il n’est jamais affichable après sa remise. Générez-en un nouveau si le membre l’a perdu.</p><button type=button onclick="pinReset('${E(r.id)}')">🔑 Générer / réinitialiser le code</button></div>`};

/* ── membre : connexion et espace (serveur) ── */
let MT=null;window.__mbTok=()=>MT;
window.__mbLogin=async function(ch,tel,code){if(window.GMEMBER_OFF)return {err:window.GMEMBER_OFF_MSG};try{const r=await rq('login',{body:{church_id:+ch,tel:String(tel||''),code:String(code||'')}});if(r.s===200){MT=r.j.token;await home();return {ok:1}}return {err:(r.j&&r.j.error)||'Connexion impossible.'}}catch(e){return {err:'Serveur injoignable.'}}};
const U0=window.memberUI,C0=window.memberCheck;
function patchLogin(){const n=$('f_mnom');if(n){const l=n.previousElementSibling;if(l&&l.tagName==='LABEL')l.style.display='none';n.style.display='none'}
  const t=$('f_mtel');if(t){const l=t.previousElementSibling;if(l&&l.tagName==='LABEL')l.textContent='Téléphone (tel qu’enregistré)'}
  let p=$('f_mpin');if(p){const cl=p.cloneNode(true);p.replaceWith(cl);p=cl;cl.addEventListener('input',e=>{cl.value=cl.value.replace(/\D/g,'').slice(0,6);e.stopImmediatePropagation()});p.maxLength=6;p.placeholder='••••••';const l=p.previousElementSibling;if(l&&l.tagName==='LABEL')l.textContent='Code personnel (6 chiffres)'}
  let sel=$('f_meg');if(!sel&&t){sel=document.createElement('select');sel.id='f_meg';const lb=document.createElement('label');lb.textContent='Mon église';lb.id='srv_lbl_eg';const a=t.previousElementSibling&&t.previousElementSibling.tagName==='LABEL'?t.previousElementSibling:t;a.parentNode.insertBefore(lb,a);a.parentNode.insertBefore(sel,a)}
  if(sel){sel.innerHTML='<option value="">Chargement…</option>';churches().then(L=>{sel.innerHTML=L.length?L.map(x=>`<option value="${x.id}">${E(x.nom)}</option>`).join(''):'<option value="">Aucune église disponible</option>'})}}
if(typeof U0==='function')window.memberUI=function(){const r=U0.apply(this,arguments);
  /* ancien formulaire « Mon espace membre » masqué : la connexion membre se fait par le portail (Connexion / Réinitialisation) */
  try{const rl=$('rlBox');if(rl&&rl.parentNode){const par=rl.parentNode;[...par.children].forEach(c=>{if(c!==rl&&c.tagName!=='H2'||(c.tagName==='H2'))if(c!==rl)c.style.display='none'});
    const b=document.createElement('p');b.innerHTML='<button class=pri type=button id=mbPortalBtn>Accéder à mon espace membre</button>';par.insertBefore(b,rl);
    const bt=b.firstChild;bt.onclick=()=>{if(typeof window.__gcx2Open==='function')window.__gcx2Open()}}}catch(e){}
  return r};
if(typeof C0==='function')window.memberCheck=async function(){if(window.GMEMBER_OFF){const e0=$('le');if(e0)e0.textContent=window.GMEMBER_OFF_MSG;return}if(!mode())return C0.apply(this,arguments);
  const err=t=>{const e=$('le');if(e)e.textContent=t},tel=($('f_mtel')||{}).value||'',pin=(($('f_mpin')||{}).value||'').trim(),ch=+(($('f_meg')||{}).value||0);
  if(!ch)return err('Choisissez votre église.');if(!tel.trim())return err('Indiquez votre téléphone.');if(!/^\d{6}$/.test(pin))return err('Entrez votre code personnel à 6 chiffres.');
  const r=await rq('login',{body:{church_id:ch,tel:tel,code:pin}});
  if(r.s===200){MT=r.j.token;return home()}
  err(r.s===423?'Accès temporairement verrouillé après plusieurs erreurs. Réessayez dans 15 minutes.':r.s===429?'Trop de tentatives. Réessayez plus tard.':r.s===401?'Téléphone ou code incorrect. Si vous n’avez pas encore de code, demandez-le au secrétariat de votre église.':(r.j.error||'Connexion impossible.'))};
const ST={Membre:'Membre actif',Inactif:'Membre inactif',Censuré:'Membre censuré',Témoignage:'Membre en témoignage'};
const KINDS=[['attestation','Attestation de membre'],['certificat','Certificat'],['visite','Demande de visite'],['priere','Sujet de prière'],['transfert','Demande de transfert'],['autre','Autre demande']];
const stt={nouvelle:'📨 Envoyée',en_cours:'⏳ En cours',traitee:'✅ Traitée',refusee:'❌ Refusée'};
async function home(note){const r=await rq('me',{member:MT});const nr=r.s===200?await rq('notifs',{member:MT}):{s:0,j:{}};const NL=(nr.s===200&&nr.j.notifications)||[],NU=(nr.s===200&&nr.j.non_lues)||0;
  if(r.s===401){MT=null;window.memberUI();const e=$('le');if(e)e.textContent='Votre session a expiré : reconnectez-vous.';return}
  if(r.s!==200)return msg(r.j.error||'Chargement impossible.');
  const d=r.j,m=d.membre,q=d.qr||{};let qrc='';
  if(q.actif&&q.code&&window.gQR)qrc=`<div style="text-align:center">${window.gQR.svg(q.code,230)}<p class=mut style="font-size:12px">Présentez ce QR au secrétariat. Gardez-le privé.</p></div>`;
  else qrc='<p class=mut>Votre carte QR n’est pas encore activée. Demandez son activation au secrétariat de votre église.</p>';
  const reqs=(d.demandes||[]).map(x=>`<tr><td style="white-space:nowrap">${E(String(x.date||'').slice(0,10))}</td><td>${E(x.objet)}</td><td>${E(stt[x.statut]||x.statut)}${x.reponse?'<br><small class=mut>'+E(x.reponse)+'</small>':''}</td></tr>`).join('');
  $('root').innerHTML=mbWrap(
   mbCard(`<div class=row><h2 style="margin:0">Bonjour ${E(m.nom)}</h2><button style="width:auto" onclick="srvMbOut()">Quitter</button></div>`)+
   mbCard(`<h3 style="margin:0 0 8px">📋 Mon statut dans l’église</h3><div style="border-left:5px solid #2e7d4f;padding:8px 12px;background:#f7f9fb;border-radius:8px"><div style="font-size:19px;font-weight:700">${E(ST[m.statut]||m.statut||'Membre')}</div></div><table style="margin-top:10px"><tr><td class=mut>Église</td><td>${E(m.eglise||'—')}</td></tr><tr><td class=mut>N° de membre</td><td>${E(m.numero||'—')}</td></tr></table>`)+
   mbCard(`<div class=row><h3 style="margin:0 0 6px">📩 Mes notifications ${NU?'<span class=tag style="background:#b3372f;color:#fff">'+NU+' nouvelle(s)</span>':''}</h3>${NU?'<button style="width:auto" onclick="srvMbNotifRead()">Tout marquer comme lu</button>':''}</div>${NL.length?NL.slice(0,15).map(n=>`<div style="padding:8px 0;border-top:1px solid #e3e8ec${n.lu?'':';background:#fff8e6'}"><small class=mut>${E(String(n.date||'').slice(0,10))}${n.type?' — '+E(n.type):''}</small>${n.titre?'<br><b>'+E(n.titre)+'</b>':''}<p style="white-space:pre-wrap;margin:4px 0">${E(n.message)}</p>${n.lu?'':'<button style="width:auto" onclick="srvMbNotifRead('+n.id+')">Marquer comme lu</button>'}</div>`).join(''):'<p class=mut style="margin:0">Aucune notification pour le moment.</p>'}`)+
   mbCard(`<h3 style="margin:0 0 8px">🔳 Ma carte de membre</h3>${qrc}`)+
   (d.finances&&d.finances.lignes?mbFinCardL(d.finances.lignes.map(x=>({d:String(x.d||'').slice(0,10),dev:x.dev||'USD',v:+x.v,n:x.n})),{nocamp:true}):mbCard(`<h3 style="margin:0 0 6px">💰 Mon état financier</h3><p class=mut>Votre état financier n’est pas disponible pour le moment. Réessayez plus tard ou contactez le secrétariat de votre église.</p>`))+(window.RD?RD.memCardSrv(d.recus||[]):'')+
   (window.pxMbExtra?window.pxMbExtra(d):'')+
   mbCard(`<h3 style="margin:0 0 6px">✉️ Écrire au secrétariat</h3><label>Type de démarche</label><select id=srv_k>${KINDS.map(k=>`<option value=${k[0]}>${E(k[1])}</option>`).join('')}</select><label>Objet</label><input id=srv_s maxlength=150><label>Votre message</label><textarea id=srv_m rows=4 maxlength=2000></textarea><p><button class=pri onclick="srvMbSend()">Envoyer au secrétariat</button></p><p id=srv_e class=err>${E(note||'')}</p>${reqs?`<h4>Mes demandes</h4><div class=tw><table><tr><th>Date</th><th>Objet</th><th>Suite</th></tr>${reqs}</table></div>`:''}`)+
   mbCard(`<h3 style="margin:0 0 6px">🔑 Changer mon code</h3><label>Code actuel</label><input id=srv_a type=password inputmode=numeric maxlength=6 autocomplete=off><label>Nouveau code (6 chiffres)</label><input id=srv_b type=password inputmode=numeric maxlength=6 autocomplete=off><p><button onclick="srvMbPin()">Changer mon code</button></p><p id=srv_p class=err></p>`));try{if(window.GPAY&&window.GPAY.member)window.GPAY.member(MT)}catch(e){console.warn('GEGISS PAY',e)}}
window.srvMbNotifRead=async function(id){await rq('notif_read',{member:MT,body:id?{id:id}:{all:1}});home()};
window.pxMbApi=function(act,body){return body===undefined?rq(act,{member:MT}):rq(act,{member:MT,body:body})};window.pxMbHome=function(n){return home(n)};
window.srvMbOut=function(){MT=null;try{loginUI()}catch(e){location.reload()}};
window.srvMbSend=async function(){const e=$('srv_e'),r=await rq('request',{member:MT,body:{kind:$('srv_k').value,subject:$('srv_s').value.trim(),message:$('srv_m').value.trim()}});
  if(r.s===201)return home('✅ Votre demande a été transmise au secrétariat.');if(r.s===401){MT=null;return home()}e.textContent=r.j.error||'Envoi impossible.'};
window.srvMbPin=async function(){const e=$('srv_p'),r=await rq('change_code',{member:MT,body:{old_code:$('srv_a').value.trim(),new_code:$('srv_b').value.trim()}});
  if(r.s===200){MT=null;window.memberUI();const x=$('le');if(x){x.style.color='#2e7d4f';x.textContent='✅ Code changé. Reconnectez-vous avec votre nouveau code.'}return}e.textContent=r.j.error||'Changement impossible.'};
})();
