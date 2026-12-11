
/* ===== V1.71 — GEGISS PAY : paiements Mobile Money (M-Pesa, Orange Money, Airtel Money) — interfaces membre, trésorier et administration =====
   Additif et encapsulé : aucune rubrique, aucun menu, aucune donnée existante n'est modifiée. Dépend du serveur (api/paiements.php) ; sans mode serveur ou module
   désactivé (MOMO_MODE=off), rien ne s'affiche. Aucun code PIN Mobile Money n'est jamais saisi ni stocké ici : le PIN se tape dans le système de l'opérateur. */
(function(){'use strict';
if(window.GPAY)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lg=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
function cfg(){let o={};try{o=JSON.parse(lg('egl_api')||'{}')}catch(e){}const G=window.GEGISS_CFG||{};let base=String(o.base||G.apiBase||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
const utok=()=>{try{const o=JSON.parse(sessionStorage.getItem('egl_utok')||'null');if(o&&o.exp>Date.now())return o.t}catch(e){}return null};
async function pq(a,o){o=o||{};const c=cfg();if(!c.base)return{s:0,j:{error:'Serveur non configuré.'}};const h={'Authorization':'Bearer '+c.token};
  if(o.member)h['X-Member-Token']=o.member;else{const t=utok();if(t)h['X-User-Token']=t}
  const q={method:o.body?'POST':'GET',headers:h};if(o.body){h['Content-Type']='application/json';q.body=JSON.stringify(o.body)}
  try{const r=await fetch(c.base+'paiements.php?a='+a+(o.qs?'&'+o.qs:''),q);let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}}catch(e){return{s:0,j:{error:'Serveur injoignable.'}}}}
const msg=m=>{try{uiMsg(m)}catch(e){alert(m)}};
const fm=(a,c)=>{const n=Number(a);return (isFinite(n)?n.toLocaleString('fr-FR',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}):E(a))+' '+E(c||'')};
const dt=s=>{if(!s)return '—';let t=String(s).replace(' ','T');if(/[+-]\d\d$/.test(t))t+=':00';const d=new Date(t+(/[zZ]|[+-]\d\d(:?\d\d)?$/.test(t)?'':'Z'));return isNaN(d)?E(s):d.toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})};
const ST={INITIATED:['⏳','Initiée','#b26a00'],PENDING:['⏳','En attente de votre validation','#b26a00'],PAID:['✅','Confirmée par l’opérateur','#2e7d4f'],ACKNOWLEDGED:['📝','Réception accusée — déclaration à compléter','#1565c0'],COMPLETED:['✔️','Terminée','#2e7d4f'],FAILED:['❌','Échouée','#c62828'],EXPIRED:['⌛','Expirée','#757575'],CANCELLED:['🚫','Annulée','#757575'],REVIEW:['🔎','À vérifier','#b26a00']};
const stl=(s,staff)=>{const x=ST[s]||['•',s,'#555'];let t=x[1];if(staff&&s==='PAID')t='Confirmée — à accuser';if(staff&&s==='PENDING')t='En attente chez l’opérateur';return `<span style="color:${x[2]};font-weight:700;white-space:nowrap">${x[0]} ${E(t)}</span>`};
(function css(){if($('gpay_css'))return;const s=document.createElement('style');s.id='gpay_css';s.textContent=`
.gpay h3{margin:0 0 6px}.gpay .gp-sim{background:#fff3cd;border:1px solid #e0a800;border-radius:8px;padding:8px 10px;margin:6px 0;font-weight:600}
.gpay .gp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}.gpay .gp-row>*{flex:1 1 140px;min-width:0}
.gpay .gp-w{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0;border-top:1px solid #e3e8ec;flex-wrap:wrap}
.gpay .gp-w button,.gpay .gp-btn{width:auto;padding:6px 10px}.gpay .gp-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.gpay .gp-tabs button{width:auto;padding:6px 12px}.gpay .gp-tabs button.on{background:#1565c0;color:#fff}
.gpay .gp-box{border:1px solid #d5dde3;border-radius:10px;padding:10px;margin:8px 0;background:#fafcfd}.gpay .gp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.gpay .gp-kpi div{border:1px solid #d5dde3;border-radius:10px;padding:8px;background:#fff}
.gpay .gp-kpi b{display:block;font-size:18px}.gpay table{width:100%}.gpay .tw{overflow-x:auto}
#gpay_ov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99990;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px}
#gpay_ov .gp-m{background:#fff;color:#1b2a33;border-radius:12px;max-width:560px;width:100%;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.4)}
#gpay_ov .gp-m label{display:block;margin-top:8px;font-weight:600}#gpay_ov .gp-m input,#gpay_ov .gp-m select,#gpay_ov .gp-m textarea{width:100%;box-sizing:border-box}
#gpay_toast{position:fixed;right:12px;bottom:12px;z-index:99995;max-width:340px;background:#1b5e20;color:#fff;border-radius:10px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.35);cursor:pointer}
@media print{body>*:not(#gpay_ov){display:none!important}#gpay_ov{position:static;background:none;padding:0}#gpay_ov .gp-m{box-shadow:none;max-width:none}#gpay_ov .gp-noprint{display:none!important}}`;document.head.appendChild(s)})();
function overlay(html){close();const o=document.createElement('div');o.id='gpay_ov';o.innerHTML=`<div class=gp-m role=dialog aria-modal=true>${html}</div>`;document.body.appendChild(o);return o}
function close(){const o=$('gpay_ov');if(o)o.remove()}
/* ── reçu : consulter, imprimer, télécharger ── */
function receiptHtml(r){const parts=(r.parts||[]).map(p=>`<tr><td>${E(p.label)}</td><td style="text-align:right">${fm(p.amount,r.currency)}</td></tr>`).join('');
 return `<div style="text-align:center"><h2 style="margin:0">${E(r.church)}</h2><div style="letter-spacing:2px;font-weight:700">REÇU DE PAIEMENT MOBILE MONEY</div><div style="color:#555">GEGISS PAY${r.sandbox?' — <b style="color:#c62828">SIMULATION : aucun argent réel</b>':''}</div></div>
 <table style="margin-top:12px;width:100%;border-collapse:collapse" border=1 cellpadding=6><tr><td>N° de reçu</td><td><b>${E(r.receipt_no)}</b></td></tr><tr><td>Membre</td><td>${E(r.member)}${r.member_no?' (n° '+E(r.member_no)+')':''}</td></tr>${parts}
 <tr><td><b>Total payé</b></td><td style="text-align:right"><b>${fm(r.amount,r.currency)}</b></td></tr>${Number(r.fee)>0?`<tr><td>Frais de transaction</td><td style="text-align:right">${fm(r.fee,r.currency)}</td></tr>`:''}
 <tr><td>Opérateur / numéro</td><td>${E(r.operator)} — ${E(r.phone)}</td></tr><tr><td>Référence GEGISS</td><td>${E(r.reference)}</td></tr>${r.operator_reference?`<tr><td>Référence opérateur</td><td>${E(r.operator_reference)}</td></tr>`:''}
 <tr><td>Date et heure</td><td>${dt(r.paid_at)}</td></tr><tr><td>Statut</td><td><b>${E(r.status)}</b></td></tr></table>`}
function showReceipt(r){const h=receiptHtml(r);overlay(h+`<p class=gp-noprint style="margin-top:12px"><button class=pri onclick="window.print()">🖨️ Imprimer / PDF</button> <button id=gp_dl>⬇️ Télécharger</button> <button onclick="GPAY.close()">Fermer</button></p>`);
 const b=$('gp_dl');if(b)b.onclick=()=>{const f='<!doctype html><meta charset=utf-8><title>Reçu '+E(r.receipt_no)+'</title><body style="font-family:sans-serif;max-width:600px;margin:20px auto">'+h+'</body>';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([f],{type:'text/html'}));a.download='recu-'+String(r.receipt_no).replace(/[^\w-]/g,'')+'.html';document.body.appendChild(a);a.click();a.remove()}}

/* ═════════════ MEMBRE ═════════════ */
let MT=null,CFG=null,pollT=null,seenAck={},curId=null;
const mq=(a,o)=>pq(a,Object.assign({member:MT},o||{}));
const OPS=()=>Object.entries((CFG&&CFG.operators)||{});
const kid=()=>'gp'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
let pendingKey=null;
function box(){return $('gpay_mb')}
function memberShell(){let b=box();if(b)return b;const root=$('root');if(!root)return null;const cards=[...root.querySelectorAll('.card')];const at=cards.find(c=>/Mon état financier/.test(c.textContent))||cards[cards.length-1];
  b=document.createElement('div');b.id='gpay_mb';b.className='card gpay';b.style.cssText='max-width:none;text-align:left;padding:18px';if(at&&at.parentNode)at.parentNode.insertBefore(b,at.nextSibling);else root.appendChild(b);return b}
async function memberMount(tok){if(window.GPAY_OFF){const x=document.getElementById('gpay_mb');if(x)x.remove();return}MT=tok;if(!MT)return;if(pollT){clearInterval(pollT);pollT=null}const b=memberShell();if(!b)return;
  const r=await mq('config');if(r.s===401)return;
  if(r.s!==200){b.remove();return}                      // module indisponible : aucune carte
  CFG=r.j;if(CFG.mode==='off'){b.remove();return}
  await memberRender();pollT=setInterval(()=>{if(!$('gpay_mb')){clearInterval(pollT);pollT=null;return}memberRefresh()},8000)}
async function memberRender(){const b=memberShell();if(!b||!CFG)return;const [h,n]=await Promise.all([mq('mine'),mq('notifs')]);const P=(h.j.payments||[]),N=(n.j.notifications||[]);
  const ws=CFG.wallets||[];const cur=CFG.currencies||['USD','CDF'];
  const wOpts=ws.map(w=>`<option value="w${w.id}">${E(w.operator_label)} — ${E(w.phone)}${w.primary?' ★':''}${w.verified?' ✔':''}</option>`).join('');
  const tot=h.j.totals_confirmed||{};const totTxt=Object.keys(tot).map(k=>fm(tot[k],k)).join(' · ');
  const unread=N.filter(x=>!x.read);
  b.innerHTML=`<h3>💳 Payer par Mobile Money <small class=mut>(GEGISS PAY)</small></h3>
  ${CFG.sandbox?'<div class=gp-sim>🧪 MODE SIMULATION : aucun argent réel n’est débité. Les confirmations sont simulées.</div>':''}
  <p class=mut style="margin:0 0 6px">Payez votre dîme, offrande ou don depuis votre téléphone : l’opérateur vous demandera votre code PIN sur son propre écran — Gegiss ne le voit jamais.</p>
  ${unread.length?`<div class=gp-box style="border-color:#1565c0"><b>🔔 Notifications</b>${unread.map(x=>`<div style="margin-top:6px"><b>${E(x.title)}</b><br><small>${E(x.message)}</small></div>`).join('')}<p><button class=gp-btn onclick="GPAY.readN()">Marquer comme lues</button></p></div>`:''}
  <div id=gp_cur></div>
  <div class=gp-box><b>📱 Mes numéros Mobile Money</b>${ws.length?ws.map(w=>`<div class=gp-w><span>${E(w.operator_label)} — <b>${E(w.phone)}</b> ${w.primary?'<small>(principal)</small>':''} ${w.verified?'<small style="color:#2e7d4f">✔ vérifié par un paiement</small>':'<small class=mut>non vérifié (le sera au 1er paiement confirmé)</small>'}</span><span>${w.primary?'':`<button class=gp-btn onclick="GPAY.wPrimary(${w.id})">Principal</button> `}<button class="gp-btn ko" onclick="GPAY.wDel(${w.id})">Retirer</button></span></div>`).join(''):'<p class=mut>Aucun numéro enregistré.</p>'}
   <div class=gp-row style="margin-top:8px"><div><label>Opérateur</label><select id=gp_wo>${OPS().map(([c,l])=>`<option value=${c}>${E(l)}</option>`).join('')}</select></div><div><label>Numéro (ex. ${E((CFG.country&&CFG.country.phone_example)||'0812345678')})</label><input id=gp_wp inputmode=tel maxlength=20 autocomplete=off></div><div><button class=gp-btn onclick="GPAY.wAdd()">Ajouter</button></div></div><p id=gp_we class=err></p></div>
  <div class=gp-box><b>💰 Nouveau paiement</b>
   <div class=gp-row><div><label>Numéro à débiter</label><select id=gp_w onchange="GPAY.wSel()">${wOpts}<option value=new>Autre numéro…</option></select></div><div id=gp_nw style="display:none"><label>Opérateur · numéro</label><div class=gp-row><select id=gp_no>${OPS().map(([c,l])=>`<option value=${c}>${E(l)}</option>`).join('')}</select><input id=gp_np inputmode=tel maxlength=20 placeholder="${E((CFG.country&&CFG.country.phone_example)||'0812345678')}"></div></div><div><label>Devise</label><select id=gp_c>${cur.map(c=>`<option>${E(c)}</option>`).join('')}</select></div></div>
   <div class=gp-row><div><label>Dîme</label><input id=gp_d type=number min=0 step=any inputmode=decimal></div><div><label>Offrande</label><input id=gp_o type=number min=0 step=any inputmode=decimal></div></div>
   <div class=gp-row><div><label>Autre paiement</label><select id=gp_oc><option value="">— aucun —</option>${(CFG.categories||[]).map(c=>`<option value="${E(c.code)}">${E(c.label)}</option>`).join('')}</select></div><div><label>Montant</label><input id=gp_ov type=number min=0 step=any inputmode=decimal></div></div>
   <label>Libellé (facultatif)</label><input id=gp_l maxlength=120 placeholder="Ex. Dîme du mois">
   ${CFG.country?`<p class=mut style="margin:4px 0">🌍 ${E(CFG.country.name)} — ${CFG.country.inactive?'GEGISS PAY n’est pas encore activé dans votre pays.':'devise : '+E(CFG.country.currency)+'. '+E(CFG.country.instructions||'')}</p>`:''}
   <p><b>Total : <span id=gp_t>0</span></b> <small class=mut>(plafond ${fm(CFG.max_amount,'')} par paiement)</small></p>
   <p><button class=pri id=gp_go onclick="GPAY.pay()">Payer maintenant</button></p><p id=gp_e class=err></p></div>
  <div class=gp-box><b>🧾 Mon historique GEGISS PAY</b> ${totTxt?`<small class=mut>— contributions confirmées : ${totTxt}</small>`:''}${P.length?`<div class=tw><table><tr><th>Date</th><th>Montant</th><th>Opérateur</th><th>Statut</th><th></th></tr>${P.map(p=>`<tr><td>${dt(p.created_at)}</td><td>${fm(p.amount,p.currency)}${p.other_category?'<br><small class=mut>'+E(p.label||'')+'</small>':''}</td><td>${E(p.operator_label)}<br><small class=mut>${E(p.phone)}</small></td><td>${stl(p.status)}${p.failure_reason&&['FAILED','EXPIRED','CANCELLED','REVIEW'].includes(p.status)?'<br><small class=mut>'+E(p.failure_reason)+'</small>':''}</td><td style="white-space:nowrap">${p.status==='ACKNOWLEDGED'?`<button class="gp-btn pri" onclick="GPAY.form(${p.id})">Compléter</button> `:''}${['PAID','ACKNOWLEDGED','COMPLETED'].includes(p.status)?`<button class=gp-btn onclick="GPAY.rcp(${p.id})">Reçu</button>`:''}${['INITIATED','PENDING'].includes(p.status)?`<button class=gp-btn onclick="GPAY.track(${p.id})">Suivre</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun paiement pour le moment.</p>'}</div>`;
  ['gp_d','gp_o','gp_ov','gp_c'].forEach(i=>{const e=$(i);if(e)e.oninput=e.onchange=tot_});wSel();tot_();
  if(curId){const c=P.find(p=>p.id===curId);if(c&&['INITIATED','PENDING'].includes(c.status))showCur(c)}
  P.filter(p=>p.status==='ACKNOWLEDGED'&&!seenAck[p.id]).forEach(p=>{seenAck[p.id]=1;openForm(p.id)})}
async function memberRefresh(){if(!MT||!$('gpay_mb'))return;if($('gpay_ov'))return;
  const dirty=['gp_d','gp_o','gp_ov','gp_l','gp_wp','gp_np'].some(i=>$(i)&&$(i).value);
  if(dirty||(document.activeElement&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)&&$('gpay_mb').contains(document.activeElement))){      // ne jamais effacer une saisie en cours : on guette seulement l'accusé du trésorier
    const h=await mq('mine');(h.j.payments||[]).filter(p=>p.status==='ACKNOWLEDGED'&&!seenAck[p.id]).forEach(p=>{seenAck[p.id]=1;openForm(p.id)});return}
  const w=await mq('config');if(w.s===200)CFG=w.j;await memberRender()}
function tot_(){const c=$('gp_c')?$('gp_c').value:'';const v=['gp_d','gp_o','gp_ov'].reduce((s,i)=>s+(parseFloat($(i)&&$(i).value)||0),0);if($('gp_t'))$('gp_t').textContent=fm(v,c)}
function wSel(){const s=$('gp_w');if($('gp_nw'))$('gp_nw').style.display=(!s||s.value==='new')?'block':'none'}
function showCur(p){const c=$('gp_cur');if(!c)return;const sim=CFG&&CFG.sandbox;
  c.innerHTML=`<div class=gp-box style="border-color:#b26a00;background:#fff8e6"><b>⏳ Paiement en cours — ${fm(p.amount,p.currency)} via ${E(p.operator_label)}</b><p>Une demande a été envoyée sur le téléphone <b>${E(p.phone)}</b>. Validez-la avec votre code PIN <u>sur l’écran de l’opérateur</u>. Cette page se met à jour automatiquement.</p>
  <p><button class="gp-btn ko" onclick="GPAY.cancel(${p.id})">Annuler la demande</button>${sim?` <button class=gp-btn onclick="GPAY.sim(${p.id},'success')">🧪 Simuler : paiement accepté</button> <button class=gp-btn onclick="GPAY.sim(${p.id},'failed')">🧪 Simuler : refusé</button>`:''}</p></div>`}
async function pay(){const e=$('gp_e');e.textContent='';const w=$('gp_w').value;
  const body={currency:$('gp_c').value,dime:$('gp_d').value||0,offrande:$('gp_o').value||0,other:$('gp_ov').value||0,other_category:$('gp_oc').value,label:$('gp_l').value.trim(),idempotency_key:pendingKey||(pendingKey=kid())};
  if(w==='new'){body.operator=$('gp_no').value;body.phone=$('gp_np').value.trim();if(!body.phone){e.textContent='Saisissez le numéro à débiter.';return}}else body.wallet_id=+w.slice(1);
  if(!(+body.dime||+body.offrande||+body.other)){e.textContent='Indiquez au moins un montant.';return}
  if(+body.other>0&&!body.other_category){e.textContent='Choisissez la catégorie de l’autre paiement.';return}
  const btn=$('gp_go');btn.disabled=true;const r=await mq('initiate',{body});btn.disabled=false;
  if(r.s!==200){e.textContent=r.j.error||'Paiement impossible.';if(r.s>=400&&r.s<500)pendingKey=null;return}
  pendingKey=null;curId=r.j.payment.id;await memberRender();showCur(r.j.payment);track(curId)}
async function track(id){curId=id;showCur((await mq('status',{qs:'id='+id})).j.payment||{});
  const t=setInterval(async()=>{if(!$('gpay_mb')||curId!==id){clearInterval(t);return}const r=await mq('status',{qs:'id='+id});const p=r.j.payment;if(!p)return;
    if(!['INITIATED','PENDING'].includes(p.status)){clearInterval(t);curId=null;await memberRender();
      if(p.status==='PAID')msg('✅ Paiement confirmé : le trésorier va en accuser réception.');else if(p.status==='FAILED'||p.status==='EXPIRED')msg('❌ '+(p.failure_reason||'Paiement non abouti.'))}},3000)}
async function openForm(id){const r=await mq('declaration_form',{qs:'id='+id});if(r.s!==200)return;const f=r.j.form,cats=r.j.categories||[];
  overlay(`<h3 style="margin:0">📝 Déclaration de ${E(f.operator)} — réception confirmée</h3><p class=mut>Le trésorier a accusé réception de votre paiement. Vérifiez et validez votre déclaration : elle sera inscrite au grand livre de l’église.</p>
  <label>Nom complet</label><input value="${E(f.full_name)}" readonly><label>Église</label><input value="${E(f.church)}" readonly>
  <div class=gp-row><div><label>Devise</label><input value="${E(f.currency)}" readonly></div><div><label>Total payé</label><input value="${E(fm(f.amount,f.currency))}" readonly></div></div>
  <label>Libellé initial</label><input value="${E(f.label||'')}" readonly>
  <div class=gp-row><div><label>Dîme</label><input id=gd_d type=number step=any min=0 value="${E(f.dime)}"></div><div><label>Offrande</label><input id=gd_o type=number step=any min=0 value="${E(f.offrande)}"></div><div><label>${E(f.other_category||'Autre')}</label><input id=gd_x type=number step=any min=0 value="${E(f.other)}" ${Number(f.other)>0?'':'readonly'}></div></div>
  <p class=mut><small>La répartition doit totaliser exactement ${E(fm(f.amount,f.currency))}.</small></p>
  <label>Note (facultatif)</label><textarea id=gd_n rows=2 maxlength=500></textarea>
  <label style="font-weight:400"><input type=checkbox id=gd_c style="width:auto"> Je certifie que cette déclaration est exacte.</label>
  <p><button class=pri onclick="GPAY.declare(${id})">Valider ma déclaration</button> <button onclick="GPAY.close()">Plus tard</button></p><p id=gd_e class=err></p>`)}
async function declare(id){const e=$('gd_e');const r=await mq('declare',{body:{id,dime:$('gd_d').value||0,offrande:$('gd_o').value||0,other:$('gd_x').value||0,note:$('gd_n').value,certify:$('gd_c').checked}});
  if(r.s!==200){e.textContent=r.j.error||'Validation impossible.';return}close();msg('🙏 Merci ! Votre contribution est enregistrée dans les comptes de l’église.');await memberRender()}
window.GPAY={close,member:memberMount,
 wAdd:async()=>{const r=await mq('wallet_add',{body:{operator:$('gp_wo').value,phone:$('gp_wp').value.trim()}});if(r.s!==200){$('gp_we').textContent=r.j.error||'Ajout impossible.';return}CFG.wallets=r.j.wallets;await memberRender()},
 wPrimary:async id=>{const r=await mq('wallet_primary',{body:{id}});if(r.s===200){CFG.wallets=r.j.wallets;await memberRender()}},
 wDel:async id=>{if(!(await (typeof ensAsk==='function'?ensAsk('Retirer ce numéro de votre profil ? Vos paiements passés sont conservés.'):Promise.resolve(confirm('Retirer ce numéro ?')))))return;const r=await mq('wallet_remove',{body:{id}});if(r.s===200){CFG.wallets=r.j.wallets;await memberRender()}},
 wSel,pay,track,declare,form:openForm,
 rcp:async id=>{const r=await mq('receipt',{qs:'id='+id});r.s===200?showReceipt(r.j.receipt):msg(r.j.error||'Reçu indisponible.')},
 cancel:async id=>{const r=await mq('cancel',{body:{id}});if(r.s===200){curId=null;msg('Demande annulée.');await memberRender()}else msg(r.j.error||'Annulation impossible.')},
 sim:async(id,o)=>{const r=await mq('sandbox_complete',{body:{id,outcome:o}});if(r.s!==200)msg(r.j.error||'Simulation impossible.')},
 readN:async()=>{await mq('notifs_read',{body:{}});await memberRender()}};

/* ═════════════ TRÉSORERIE / ADMINISTRATION ═════════════ */
let ST_TAB='due',LASTID=0,pollS=null,SCFG=null;
const sq=async(a,o)=>{o=o||{};const u=(window.__srv||{}).user;let ch=u&&u.eglise&&u.eglise.id;
  /* V1.94 : compte GLOBAL → église par défaut connue (jamais devinée, aucune boîte de dialogue en tâche de fond) */
  if(!ch){try{const X=await window.__srv.chCtx();if(X&&!X.plain&&!X.err&&X.def)ch=X.def}catch(e){}}
  if(ch)o.qs=(o.qs?o.qs+'&':'')+'church_id='+ch;return pq(a,o)};
const srvOn=()=>typeof window.__srvMode==='function'&&window.__srvMode()&&!!utok();
const canView=()=>{try{return typeof canAct==='function'&&canAct('finance','view')}catch(e){return false}};
const canAdd=()=>{try{return typeof canAct==='function'&&canAct('finance','add')}catch(e){return false}};
async function staffMount(){const h=$('gpay_tr');if(!h||!srvOn()||!canView())return;const o=await sq('staff_overview');if(o.s!==200||o.j.overview.mode==='off'){h.innerHTML='';return}SCFG=o.j;h.className='card gpay';await staffRender();mirror()}
async function staffRender(){const h=$('gpay_tr');if(!h)return;
  const tabs=[['due','🔔 À accuser'],['hist','🧾 Transactions'],['dash','📊 Tableau de bord'],['rec','⚖️ Rapprochement'],['cfg','⚙️ Connexions']];
  h.innerHTML=`<h3>💳 GEGISS PAY — Paiements Mobile Money</h3>${SCFG.overview.sandbox?'<div class=gp-sim>🧪 MODE SIMULATION : paiements fictifs, aucun argent réel.</div>':''}<div class=gp-tabs>${tabs.map(t=>`<button class="${ST_TAB===t[0]?'on':''}" onclick="GPAY.tab('${t[0]}')">${t[1]}</button>`).join('')}</div><div id=gpt_b>Chargement…</div>`;
  const b=$('gpt_b');
  if(ST_TAB==='due'){const r=await sq('staff_alerts');const L=r.j.pending||[];b.innerHTML=L.length?`<div class=tw><table><tr><th>Date</th><th>Membre</th><th>Montant</th><th>Libellé</th><th>Opérateur</th><th>Statut</th><th></th></tr>${L.map(p=>`<tr><td>${dt(p.paid_at||p.created_at)}</td><td><b>${E(p.member)}</b></td><td>${fm(p.amount,p.currency)}</td><td>${E(p.label||'')}</td><td>${E(p.operator_label)}<br><small class=mut>${E(p.phone)}</small></td><td>${stl(p.status,1)}${p.status==='REVIEW'?'<br><small>'+E(p.failure_reason||'')+'</small>':''}</td><td>${canAdd()?(p.status==='PAID'?`<button class="pri gp-btn" onclick="GPAY.ack(${p.id})">✅ Accuser réception</button>`:`<button class="gp-btn ko" onclick="GPAY.close_(${p.id})">Clôturer</button>`):''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun paiement à accuser. Les fonds confirmés par l’opérateur apparaîtront ici en temps réel.</p>';
    (r.j.pending||[]).forEach(p=>{if(p.id>LASTID&&p.status==='PAID')LASTID=p.id})}
  else if(ST_TAB==='hist'){b.innerHTML=`<div class=gp-row><div><label>Recherche (membre, référence, reçu, n°)</label><input id=gh_q></div><div><label>Statut</label><select id=gh_s><option value="">Tous</option>${Object.keys(ST).map(k=>`<option value=${k}>${E(ST[k][1])}</option>`).join('')}</select></div><div><label>Opérateur</label><select id=gh_o><option value="">Tous</option>${SCFG.overview.operators.map(o=>`<option value=${o.operator}>${E(o.label)}</option>`).join('')}</select></div><div><label>Du</label><input id=gh_f type=date></div><div><label>Au</label><input id=gh_t type=date></div><div><button class=gp-btn onclick="GPAY.search()">Rechercher</button></div></div><div id=gh_r></div>`;search()}
  else if(ST_TAB==='dash'){b.innerHTML=`<div class=gp-row><div><label>Du</label><input id=gs_f type=date></div><div><label>Au</label><input id=gs_t type=date></div><div><button class=gp-btn onclick="GPAY.stats()">Afficher</button></div></div><div id=gs_r></div>`;stats()}
  else if(ST_TAB==='rec'){const r=await sq('staff_reconcile');const R=r.j.rows||[];b.innerHTML=`<p class=mut>Compare, par opérateur et devise, ce que Gegiss a enregistré (confirmé − frais) avec les règlements réellement reçus sur le compte marchand de l’église.</p>${R.length?`<div class=tw><table><tr><th>Opérateur</th><th>Devise</th><th>Paiements</th><th>Confirmé</th><th>Frais</th><th>Attendu</th><th>Réglé</th><th>Écart</th></tr>${R.map(x=>`<tr><td>${E(x.label)}</td><td>${E(x.currency)}</td><td>${x.confirmed_count}</td><td>${fm(x.confirmed,'')}</td><td>${fm(x.fees,'')}</td><td>${fm(x.expected,'')}</td><td>${fm(x.settled,'')}</td><td style="color:${x.gap===0?'#2e7d4f':'#c62828'};font-weight:700">${fm(x.gap,'')}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun paiement confirmé.</p>'}
    ${canAdd()?`<div class=gp-box><b>Enregistrer un règlement reçu</b><div class=gp-row><div><label>Opérateur</label><select id=gr_o>${SCFG.overview.operators.map(o=>`<option value=${o.operator}>${E(o.label)}</option>`).join('')}</select></div><div><label>Devise</label><select id=gr_c>${SCFG.currencies.map(c=>`<option>${E(c)}</option>`).join('')}</select></div><div><label>Montant reçu</label><input id=gr_a type=number step=any min=0></div><div><label>Référence (relevé)</label><input id=gr_r maxlength=100></div></div><p><button class=gp-btn onclick="GPAY.settle()">Enregistrer</button></p><p id=gr_e class=err></p></div>`:''}
    ${(r.j.settlements||[]).length?`<div class=tw><table><tr><th>Date</th><th>Opérateur</th><th>Montant</th><th>Référence</th></tr>${r.j.settlements.map(s=>`<tr><td>${dt(s.created_at)}</td><td>${E(s.operator)}</td><td>${fm(s.amount,String(s.currency).trim())}</td><td>${E(s.reference)}</td></tr>`).join('')}</table></div>`:''}`}
  else{const o=SCFG.overview;b.innerHTML=`<p><b>État des connexions</b> — mode : <b>${E(o.mode)}</b></p><div class=tw><table><tr><th>Opérateur</th><th>Activé</th><th>Configuré</th><th>Secret webhook</th><th>URL de rappel à communiquer</th></tr>${o.operators.map(x=>`<tr><td>${E(x.label)}</td><td>${x.enabled?'✅':'—'}</td><td>${x.configured?'✅':'⚠️ non'}</td><td>${x.webhook_secret?'✅':'⚠️ absent'}</td><td><small>${E(x.webhook_url||'MOMO_PUBLIC_BASE non défini')}</small></td></tr>`).join('')}</table></div><p class=mut><small>Les identifiants marchands se règlent dans le fichier .env du serveur (jamais dans cette page).</small></p>
    <div class=gp-box><b>Catégories de paiement</b> ${SCFG.categories.map(c=>`<div class=gp-w><span>${E(c.label)} <small class=mut>(${E(c.code)})</small> ${c.active?'':'<small>— désactivée</small>'}</span>${canAdd()?`<button class=gp-btn onclick="GPAY.cat('${E(c.code)}',${c.active?0:1})">${c.active?'Désactiver':'Réactiver'}</button>`:''}</div>`).join('')}${canAdd()?`<div class=gp-row style="margin-top:8px"><div><label>Code</label><input id=gc_c maxlength=40></div><div><label>Libellé</label><input id=gc_l maxlength=60></div><div><button class=gp-btn onclick="GPAY.cat2()">Ajouter</button></div></div>`:''}</div>`}}
async function search(){const q=['q:gh_q','status:gh_s','operator:gh_o','from:gh_f','to:gh_t'].map(x=>{const[k,i]=x.split(':');const v=$(i)&&$(i).value;return v?k+'='+encodeURIComponent(v):''}).filter(Boolean).join('&');
  const r=await sq('staff_list',{qs:q});const L=r.j.payments||[];$('gh_r').innerHTML=L.length?`<div class=tw><table><tr><th>Date</th><th>Membre</th><th>Montant</th><th>Opérateur</th><th>Réf.</th><th>Statut</th><th></th></tr>${L.map(p=>`<tr><td>${dt(p.created_at)}</td><td>${E(p.member)}</td><td>${fm(p.amount,p.currency)}${Number(p.fee)>0?'<br><small class=mut>frais '+fm(p.fee,p.currency)+'</small>':''}</td><td>${E(p.operator_label)}<br><small class=mut>${E(p.phone)}</small></td><td><small>${E(p.reference)}${p.receipt_no?'<br>'+E(p.receipt_no):''}${p.provider==='sandbox'?'<br><b>SIMULATION</b>':''}</small></td><td>${stl(p.status,1)}</td><td>${p.receipt_no?`<button class=gp-btn onclick="GPAY.srcp(${p.id})">Reçu</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune transaction.</p>'}
async function stats(){const q=['from:gs_f','to:gs_t'].map(x=>{const[k,i]=x.split(':');const v=$(i)&&$(i).value;return v?k+'='+v:''}).filter(Boolean).join('&');
  const S=(await sq('staff_stats',{qs:q})).j.stats;if(!S)return;const cs=o=>Object.keys(o||{}).length?Object.keys(o).map(k=>fm(o[k],k)).join('<br>'):'—';
  $('gs_r').innerHTML=`<div class=gp-kpi><div><small>Transactions</small><b>${S.total}</b></div><div><small>Confirmées</small><b>${S.confirmed_count}</b>${cs(S.confirmed)}</div><div><small>En attente</small><b>${cs(S.pending)}</b></div><div><small>Échouées / expirées / annulées</small><b>${S.failed}</b></div><div><small>À vérifier</small><b>${S.review}</b></div><div><small>Frais opérateurs</small><b>${cs(S.fees)}</b></div></div>
  <h4>Répartition par opérateur</h4>${Object.keys(S.by_operator).length?`<table>${Object.keys(S.by_operator).map(k=>`<tr><td>${E(k)}</td><td>${cs(S.by_operator[k])}</td></tr>`).join('')}</table>`:'<p class=mut>—</p>'}<h4>Répartition par catégorie</h4>${Object.keys(S.by_category).length?`<table>${Object.keys(S.by_category).map(k=>`<tr><td>${E(k)}</td><td>${cs(S.by_category[k])}</td></tr>`).join('')}</table>`:'<p class=mut>—</p>'}`}
/* Finance → Entrées : chaque paiement TERMINÉ est reflété (une fois, par identifiant « momoRef ») dans les Entrées du module Finance du trésorier, avec « GEGISS PAY » comme auteur.
   Compte de destination : « Banque » (fonds reçus sur le compte marchand de l'église). Les écritures serveur (finance_entries) restent la référence côté base. */
async function mirror(){try{if(!srvOn()||!canAdd()||typeof db==='undefined')return;const r=await sq('staff_list',{qs:'status=COMPLETED'});const L=r.j.payments||[];if(!L.length)return;
  db.entrees=Array.isArray(db.entrees)?db.entrees:[];let n=0;const egl=typeof curEgl==='function'?curEgl():'';
  L.forEach(p=>{[['Dîme',p.amount_dime],['Offrande',p.amount_offrande],[p.other_category||'Autre',p.amount_other]].forEach(([t,a],i)=>{if(!(+a>0))return;const k='momo'+p.id+'_'+i;if(db.entrees.some(x=>x.momoRef===k))return;
    db.entrees.push({id:typeof uid==='function'?uid():k,momoRef:k,egl,pers:p.member,type:t,montant:+a,dev:p.currency,src:'Banque',date:String(p.completed_at||p.paid_at||'').slice(0,10)||(typeof today==='function'?today():''),par:'GEGISS PAY ('+p.operator_label+')',ts:Date.now(),ref:p.reference,lib:'Mobile Money '+p.operator_label+(p.label?' — '+p.label:'')});n++})});
  if(n){save();if(typeof cur!=='undefined'&&cur==='finance')go('finance')}}catch(e){console.warn('GEGISS PAY miroir Finance',e)}}
let tickN=0;
/* alertes temps réel (sondage toutes les 15 s tant que l'utilisateur est connecté avec le droit finance) */
async function alertTick(){if(!srvOn()||!canView())return;if(tickN++%4===0)mirror();const r=await sq('staff_alerts',{qs:'after='+LASTID});if(r.s!==200)return;
  const news=(r.j.new||[]);if(LASTID===0&&!window.__gpayInit){window.__gpayInit=1;LASTID=Math.max(0,...(r.j.pending||[]).map(p=>p.id));if(news.length)toast(news)}
  else if(news.length){LASTID=Math.max(LASTID,...news.map(p=>p.id));toast(news)}
  if($('gpay_tr')&&ST_TAB==='due'&&news.length)staffRender()}
function toast(L){const p=L[0];let t=$('gpay_toast');if(t)t.remove();t=document.createElement('div');t.id='gpay_toast';t.innerHTML=`<b>💰 Fonds reçus</b><br>${E(p.member)} — ${fm(p.amount,p.currency)}<br><small>${E(p.label||'Paiement')} · via ${E(p.operator_label)}${L.length>1?' (+'+(L.length-1)+' autre(s))':''}</small><br><small>Cliquez pour accuser réception</small>`;
  t.onclick=()=>{t.remove();ST_TAB='due';try{go('finance')}catch(e){}};document.body.appendChild(t);setTimeout(()=>t.remove(),20000)}
Object.assign(window.GPAY,{
 tab:t=>{ST_TAB=t;staffRender()},search,stats,
 ack:async id=>{const r=await sq('staff_ack',{body:{id}});if(r.s!==200)return msg(r.j.error||'Accusé impossible.');msg('✅ Réception accusée : le membre est notifié et son formulaire est prérempli.');staffRender()},
 close_:async id=>{const n=prompt('Raison de la clôture (vérification faite auprès de l’opérateur) :');if(!n)return;const r=await sq('staff_review_close',{body:{id,note:n}});r.s===200?staffRender():msg(r.j.error||'Clôture impossible.')},
 srcp:async id=>{const r=await sq('staff_receipt',{qs:'id='+id});r.s===200?showReceipt(r.j.receipt):msg(r.j.error||'Reçu indisponible.')},
 settle:async()=>{const r=await sq('staff_settlement',{body:{operator:$('gr_o').value,currency:$('gr_c').value,amount:$('gr_a').value,reference:$('gr_r').value}});if(r.s!==200){$('gr_e').textContent=r.j.error||'Enregistrement impossible.';return}staffRender()},
 cat:async(code,a)=>{const r=await sq('staff_category',{body:{code,active:!!a}});if(r.s===200){SCFG.categories=r.j.categories;staffRender()}},
 cat2:async()=>{const r=await sq('staff_category',{body:{code:$('gc_c').value,label:$('gc_l').value,active:true}});if(r.s===200){SCFG.categories=r.j.categories;staffRender()}else msg(r.j.error||'Ajout impossible.')},
 staff:staffMount});
/* branchement sur la vue Finance existante (ajout en fin de page, rien n'est remplacé) */
try{if(typeof V==='object'&&typeof V.finance==='function'){const _v=V.finance;const w=function(){let h=_v.apply(this,arguments);try{if(typeof h==='string'&&srvOn()&&canView()){h+='<div id=gpay_tr></div>';setTimeout(staffMount,0)}}catch(e){}return h};V.finance=w}}catch(e){console.warn('GEGISS PAY finance',e)}
if(!pollS)pollS=setInterval(alertTick,15000);setTimeout(alertTick,2500);
/* ═════════════ V1.72 — GEGISS PAY VISIBLE POUR TOUS (bouton permanent, écran de paiement, connexion membre) ═════════════ */
let OV_TOK=null;
window.GPAY_OFF=true;const PAY_OFF=true; /* GEGISS Pay désactivé : mettre false (et GEGISS_PAY_ENABLED=1 côté serveur) pour réactiver */
async function eq(a,o){o=o||{};const c=cfg();if(!c.base)return{s:0,j:{error:'Serveur non configuré.'}};const h={'Authorization':'Bearer '+c.token};const q={method:o.body?'POST':'GET',headers:h};if(o.body){h['Content-Type']='application/json';q.body=JSON.stringify(o.body)}
  try{const r=await fetch(c.base+'espace_membre.php?a='+a,q);let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}}catch(e){return{s:0,j:{error:'Serveur injoignable.'}}}}
async function openPay(){
  if(PAY_OFF){overlay(`<div class=gp-noprint style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3 style="margin:0">💳 GEGISS PAY</h3><button style="width:auto" onclick="GPAY.close()">✖ Fermer</button></div><div class=gp-box><b>Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système.</b></div>`);return}
  const ex=$('gpay_mb');if(ex&&!$('gpay_ov')){try{ex.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}return}
  const tok=(typeof window.__mbTok==='function'&&window.__mbTok())||OV_TOK;
  overlay(`<div class=gp-noprint style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3 style="margin:0">💳 GEGISS PAY</h3><button style="width:auto" onclick="GPAY.close()">✖ Fermer</button></div><p class=mut style="margin:4px 0 8px">Payez votre dîme, vos offrandes et autres contributions par Mobile Money (M-Pesa, Orange Money, Airtel Money). Le code secret se tape chez votre opérateur : GEGISS ne le voit jamais.</p><div id=gpay_ovm></div><div id=gpay_mb class=gpay style="max-width:none;padding:0"></div>`);
  const M=$('gpay_ovm');
  if(!cfg().base){M.innerHTML='<div class=gp-box><b>Serveur GEGISS non connecté sur cet appareil.</b><p class=mut>Le paiement Mobile Money passe par le serveur (comptabilité sécurisée, reçus, alertes du trésorier). Demandez à l’administrateur d’activer le mode serveur, puis rouvrez GEGISS PAY.</p></div>';$('gpay_mb').remove();return}
  if(tok){await mountOv(tok);return}
  $('gpay_mb').remove();
  M.innerHTML=`<div class=gp-box><b>Identifiez-vous comme membre</b><p class=mut>Le paiement est enregistré à votre nom de membre. Utilisez le téléphone enregistré à l’église et votre code personnel à 6 chiffres (remis par le secrétariat).</p>
   <label>Mon église</label><select id=gpl_c><option value="">Chargement…</option></select><label>Téléphone (tel qu’enregistré)</label><input id=gpl_t inputmode=tel autocomplete=tel><label>Code personnel (6 chiffres)</label><input id=gpl_p type=password inputmode=numeric maxlength=6 autocomplete=off placeholder="••••••">
   <p><button class=pri onclick="GPAY.ovLogin()">Continuer</button></p><p id=gpl_e class=err></p></div>`;
  const r=await eq('churches');const L=(r.j&&r.j.eglises)||[];const sel=$('gpl_c');if(!sel)return;
  sel.innerHTML=L.length?L.map(x=>`<option value="${x.id}">${E(x.nom)}</option>`).join(''):'<option value="">Aucune église disponible</option>';
  try{const u=(window.__srv||{}).user;if(u&&u.eglise&&u.eglise.id)sel.value=String(u.eglise.id)}catch(e){}}
async function mountOv(tok){const M=$('gpay_ovm');if(M)M.innerHTML='';await memberMount(tok);
  if(!$('gpay_mb')&&M)M.innerHTML='<div class=gp-box><b>Le paiement Mobile Money n’est pas activé sur ce serveur.</b><p class=mut>Contactez l’administrateur : GEGISS PAY doit être activé dans la configuration du serveur.</p></div>'}
async function ovLogin(){const e=$('gpl_e');const ch=+($('gpl_c')||{}).value||0,tel=(($('gpl_t')||{}).value||'').trim(),pin=(($('gpl_p')||{}).value||'').trim();
  if(!ch)return e.textContent='Choisissez votre église.';if(!tel)return e.textContent='Indiquez votre téléphone.';if(!/^\d{6}$/.test(pin))return e.textContent='Entrez votre code personnel à 6 chiffres.';
  const r=await eq('login',{body:{church_id:ch,tel,code:pin}});
  if(r.s!==200)return e.textContent=r.s===423?'Accès temporairement verrouillé après plusieurs erreurs. Réessayez dans 15 minutes.':r.s===429?'Trop de tentatives. Réessayez plus tard.':r.s===401?'Téléphone ou code incorrect. Si vous n’avez pas de code, demandez-le au secrétariat de votre église.':(r.j.error||'Connexion impossible.');
  OV_TOK=r.j.token;const b=document.createElement('div');b.id='gpay_mb';b.className='gpay';b.style.cssText='max-width:none;padding:0';$('gpay_ovm').after(b);await mountOv(OV_TOK)}
Object.assign(window.GPAY,{open:openPay,ovLogin});
function fab(){if($('gpay_fab')||!document.body)return;const b=document.createElement('button');b.id='gpay_fab';b.type='button';b.textContent='💳 GEGISS Pay';b.title='Payer dîme, offrande… par Mobile Money';
  b.style.cssText='position:fixed;right:14px;bottom:78px;z-index:99980;width:auto;background:#1b5e20;color:#fff;border:0;border-radius:26px;padding:11px 16px;font-weight:700;font-size:15px;box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer';
  b.onclick=()=>openPay();document.body.appendChild(b)}
const fabCss=document.createElement('style');fabCss.textContent='@media print{#gpay_fab{display:none!important}}';document.head.appendChild(fabCss);
fab();setInterval(fab,2000);
})();
/* ═════════════ V1.74 — FINANCE : RÉCAPITULATIF DES RECETTES, CONVERSION USD, RÉPARTITION ÉGLISE / FÉDÉRATION, TRANSFERTS ═════════════
   Réutilise : db.entrees / db.camp (recettes), db.sorties (circuit de sortie existant : Créée → Envoyée → Validée → Payée = « Archivée »),
   accountBal (caisse/banque), conversion et taux du budget (window.gegConv), log() (journal d'audit).
   AUCUN second système de caisse : la déduction reste celle de la sortie « payée » (so(id,'pay')), appliquée une seule fois. */
(function(){
'use strict';
if(window.GFED)return;
const DV=['USD','CDF','EUR'],pad=n=>String(n).padStart(2,'0');
const E=s=>esc(String(s==null?'':s));
const nzz=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const rnd=n=>Math.round((+n||0)*100)/100;
const fm=n=>rnd(n).toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:2});
const $$=id=>document.getElementById(id);
const eglName=()=>{try{return curEgl()}catch(e){return(db.eg&&db.eg.nom)||''}};
const mine=x=>!x||!x.egl||norm(x.egl)===norm(eglName());
const conv=(m,f,t)=>typeof window.gegConv==='function'?window.gegConv(m,f,t||'USD'):(+m||0);
const rate=d=>d==='USD'?1:conv(1,'USD',d);                 /* unités de la devise pour 1 USD (taux du budget) */
const toUSD=(m,d)=>rnd(conv(m,d,'USD'));
const P={per:'mois',from:'',to:''};
const iso=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
function range(){
  const n=new Date(),t=iso(n);
  if(P.per==='jour')return[t,t];
  if(P.per==='semaine'){const d=new Date(n);const k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);const e=new Date(d);e.setDate(e.getDate()+6);return[iso(d),iso(e)]}
  if(P.per==='mois')return[iso(new Date(n.getFullYear(),n.getMonth(),1)),iso(new Date(n.getFullYear(),n.getMonth()+1,0))];
  if(P.per==='trimestre'){const q=Math.floor(n.getMonth()/3);return[iso(new Date(n.getFullYear(),q*3,1)),iso(new Date(n.getFullYear(),q*3+3,0))]}
  if(P.per==='semestre'){const h=n.getMonth()<6?0:6;return[iso(new Date(n.getFullYear(),h,1)),iso(new Date(n.getFullYear(),h+6,0))]}
  if(P.per==='annee')return[n.getFullYear()+'-01-01',n.getFullYear()+'-12-31'];
  return[P.from||'0000-01-01',P.to||'9999-12-31'];
}
const ALL=['0000-01-01','9999-12-31'];
/* ── fédération de l'Église (enregistrée dans l'Église) ── */
function fedOf(){const n=eglName();const e=(db.eglises||[]).find(x=>norm(x.nom)===norm(n));
  return String((e&&e.federation)||(db.eg&&db.eg.federation)||(typeof me!=='undefined'&&me&&me.federation)||'').trim()}
/* ── recettes réellement enregistrées, par catégorie et par devise (montants d'origine, jamais remplacés) ── */
function recettes(from,to){
  const R={dime:{},off:{},autre:{}};Object.keys(R).forEach(k=>DV.forEach(d=>R[k][d]=0));
  const add=(c,d,m)=>{if(R[c]&&d in R[c])R[c][d]+=m};
  (db.entrees||[]).filter(mine).forEach(e=>{const dt=String(e.date||'');if(dt<from||dt>to)return;const t=nzz(e.type);add(t==='dime'?'dime':t.startsWith('offrande')?'off':'autre',e.dev||'USD',+e.montant||0)});
  (db.camp||[]).filter(mine).forEach(e=>{const dt=String(e.date||'');if(dt<from||dt>to)return;add('autre',e.dev||'USD',+e.montant||0)});
  return R;
}
/* ── transferts : ce sont des sorties du circuit existant marquées destFonds='Fédération' ── */
const isFed=o=>!!o&&o.destFonds==='Fédération';
function stat(o){const s=String(o.st||'');if(s==='Archivée')return'Transférée';if(s==='Validée')return'Validée';if(s==='Refusée')return'Rejetée';if(s==='Annulée')return'Annulée';return'En attente'}
const usdOf=o=>o.usd>0?+o.usd:toUSD(o.montant,o.dev||'USD');
const tdate=o=>String(o.dp||o.date||'');
function transferts(){return(db.sorties||[]).filter(o=>isFed(o)&&mine(o))}
function transferred(type,from,to,excl){let t=0;transferts().forEach(o=>{if(o===excl||stat(o)!=='Transférée'||o.typeRec!==type)return;const d=tdate(o);if(d<from||d>to)return;t+=usdOf(o)});return rnd(t)}
function enCours(type,excl){let t=0;transferts().forEach(o=>{if(o===excl||o.typeRec!==type)return;const s=stat(o);if(s==='En attente'||s==='Validée')t+=usdOf(o)});return rnd(t)}
/* ── calcul complet (USD converti selon les taux du budget) ── */
function calc(from,to){
  const R=recettes(from,to),L={};
  ['dime','off','autre'].forEach(c=>{L[c]={};DV.forEach(d=>L[c][d]=toUSD(R[c][d],d))});
  const cu=c=>rnd(DV.reduce((a,d)=>a+L[c][d],0));
  const D=cu('dime'),O=cu('off'),A=cu('autre');
  const fedDime=D,fedOff=rnd(O*0.5),egOff=rnd(O-fedOff),due=rnd(fedDime+fedOff);
  const td=transferred('Dîme',from,to),to_=transferred('Offrande',from,to),tr=rnd(td+to_);
  return{R,L,D,O,A,fedDime,fedOff,egOff,due,td,to:to_,tr,reste:rnd(due-tr),resteD:rnd(fedDime-td),resteO:rnd(fedOff-to_),
    tot:{USD:0,CDF:0,EUR:0}};
}
function totals(c){DV.forEach(d=>c.tot[d]=c.R.dime[d]+c.R.off[d]+c.R.autre[d]);c.totUSD=rnd(c.D+c.O+c.A);return c}
/* reste dû CUMULÉ (toutes périodes) par type : base du plafond des transferts */
function resteCumul(type,excl){const c=calc(ALL[0],ALL[1]);const due=type==='Dîme'?c.fedDime:c.fedOff;
  return rnd(due-transferred(type,ALL[0],ALL[1],excl))}
function soldeReel(){const o={};DV.forEach(d=>{let n=0;try{n=(+accountBal(d,'caisse')||0)+(+accountBal(d,'banque')||0)}catch(e){}o[d]=n});return o}
/* ── affichage ── */
const money=(m,d)=>fm(m)+' '+d;
function perBar(){
  const B=[['jour','Aujourd’hui'],['semaine','Cette semaine'],['mois','Ce mois'],['trimestre','Ce trimestre'],['semestre','Ce semestre'],['annee','Cette année'],['perso','Période personnalisée']];
  return`<div class=row style="gap:6px;flex-wrap:wrap">${B.map(b=>`<button type=button class="${P.per===b[0]?'pri':''}" onclick="GFED.per('${b[0]}')">${b[1]}</button>`).join('')}</div>`+
   (P.per==='perso'?`<div class=row style="margin-top:6px"><label>Du</label><input type=date id=gf_f value="${E(P.from)}" onchange="GFED.cust()"><label>Au</label><input type=date id=gf_t value="${E(P.to)}" onchange="GFED.cust()"></div>`:'');
}
function indicators(c,soldes){
  const par=m=>DV.map(d=>fm(m[d])+' '+d).join(' · ');
  const I=[['Total des dîmes collectées',c.D,par(c.R.dime)],['Total des offrandes collectées',c.O,par(c.R.off)],['Total des autres recettes',c.A,par(c.R.autre)],
   ['Total général collecté (USD · CDF · EUR)',c.totUSD,par(c.tot)],['Total général converti en USD',c.totUSD,''],
   ['Part des dîmes destinée à la Fédération',c.fedDime,'100 %'],['Part des offrandes destinée à la Fédération',c.fedOff,'50 %'],['Part des offrandes conservée par l’Église',c.egOff,'50 %'],
   ['Total global dû à la Fédération',c.due,''],['Total déjà transféré',c.tr,'transferts payés'],['Solde restant à reverser',c.reste,''],
   ['Solde réel de la caisse et de la trésorerie',DV.reduce((a,d)=>a+toUSD(soldes[d],d),0),par(soldes)+' (solde actuel, hors période)']];
  return`<div class=grid>${I.map((x,i)=>`<div class=card style="padding:10px"><small class=mut>${i+1}. ${E(x[0])}</small><div class=big style="font-size:20px">${fm(x[1])} USD</div>${x[2]?`<small class=mut>${E(x[2])}</small>`:''}</div>`).join('')}</div>`;
}
function tbl(h,rows,foot){return`<div class=tw><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map((x,i)=>`<td${i?' style="text-align:right"':''}>${x}</td>`).join('')}</tr>`).join('')}${foot||''}</table></div>`}
function render(compact){
  const[from,to]=range(),c=totals(calc(from,to)),so=soldeReel(),fed=fedOf();
  let h=`<div class="card gfd" id=gf_card><h3>🏛️ Recettes, répartition et transferts à la Fédération</h3><p class=mut style="margin:2px 0 8px">Église : <b>${E(eglName()||'—')}</b> · Fédération enregistrée : <b>${E(fed||'non renseignée')}</b> · Période : ${E(from.startsWith('0000')?'toutes':from)} → ${E(to.startsWith('9999')?'—':to)}</p>${perBar()}<h4 style="margin:12px 0 6px">Indicateurs</h4>${indicators(c,so)}${compact?'':visuals(c,from,to)}`;
  if(compact)return h+`<p class=mut style="margin-top:6px"><small>Détails, conversion, répartition et transferts : <a href="#" onclick="go('statsFin');return false">Statistiques financières</a>.</small></p></div>`;
  const r1=[['Dîmes','dime'],['Offrandes','off'],['Autres recettes','autre']].map(x=>[x[0],...DV.map(d=>fm(c.R[x[1]][d]))]);
  h+=`<h4 style="margin:14px 0 6px">RÉCAPITULATIF GLOBAL DES RECETTES COLLECTÉES</h4>${tbl(['Catégories','USD','CDF','EUR'],r1,`<tr><td><b>TOTAL GÉNÉRAL COLLECTÉ</b></td>${DV.map(d=>`<td style="text-align:right"><b>${fm(c.tot[d])}</b></td>`).join('')}</tr>`)}<p class=mut><small>Montants réellement enregistrés (Entrées et Camp meeting), par devise d’origine, avant toute répartition. « Autres recettes » regroupe toutes les entrées autres que dîmes et offrandes.</small></p>`;
  const eq=DV.map(d=>[`Total recettes ${d}`,fm(c.tot[d])+' '+d,fm(d==='USD'?c.tot.USD:toUSD(c.tot[d],d))+' USD']);
  h+=`<h4 style="margin:14px 0 6px">CONVERSION EN USD</h4>${tbl(['Désignation','Montant d’origine','Équivalent USD'],eq,`<tr><td><b>TOTAL GLOBAL EN USD</b></td><td></td><td style="text-align:right"><b>${fm(c.totUSD)} USD</b></td></tr>`)}<p class=mut><small>Taux appliqués (module Budget) : 1 USD = ${fm(rate('CDF'))} CDF · 1 USD = ${fm(rate('EUR'))} EUR. Les montants d’origine ne sont jamais modifiés ; la conversion est calculée par devise puis additionnée.</small></p>`;
  const r3=[['Total général des dîmes',fm(c.D),'100 %'],['Total général des offrandes',fm(c.O),'100 %'],['Dîmes destinées à la Fédération',fm(c.fedDime),'100 %'],['Offrandes destinées à la Fédération',fm(c.fedOff),'50 %'],['Offrandes conservées par l’Église',fm(c.egOff),'50 %'],['Autres recettes conservées selon leur traitement actuel',fm(c.A),'Selon règles existantes']];
  h+=`<h4 style="margin:14px 0 6px">RÉPARTITION DES RECETTES ENTRE L’ÉGLISE ET LA FÉDÉRATION</h4>${tbl(['Désignation','Montant USD','Pourcentage'],r3,`<tr><td><b>TOTAL À REVERSER À LA FÉDÉRATION</b></td><td style="text-align:right"><b>${fm(c.due)}</b></td><td></td></tr><tr><td>Déjà transféré (transferts payés)</td><td style="text-align:right">${fm(c.tr)}</td><td></td></tr><tr><td><b>RESTE À REVERSER</b></td><td style="text-align:right"><b>${fm(c.reste)}</b></td><td></td></tr>`)}<p class=mut><small>TOTAL FÉDÉRATION = 100 % des dîmes + 50 % des offrandes. Ce calcul n’est pas une sortie de caisse : seule une sortie payée diminue la trésorerie. La part de 50 % des offrandes de l’Église reste dans sa trésorerie.</small></p>`;
  const T=transferts().filter(o=>String(o.date||'')>=from&&String(o.date||'')<=to).slice().reverse();
  h+=`<h4 style="margin:14px 0 6px">SUIVI DES TRANSFERTS À LA FÉDÉRATION</h4>${T.length?`<div class=tw><table><tr><th>Identifiant</th><th>Église</th><th>Fédération</th><th>Trésorier</th><th>Date / heure</th><th>Type</th><th>Montant</th><th>Devise</th><th>Éq. USD</th><th>Taux</th><th>Mode</th><th>Référence</th><th>Justificatif</th><th>Statut</th></tr>${T.map(o=>`<tr><td>${E(o.ref)}</td><td>${E(o.egl||eglName())}</td><td>${E(o.fedNom||o.benef)}</td><td>${E(o.tres||'')}</td><td>${E(((o.h&&o.h[0]&&o.h[0].d)||o.date||''))}</td><td>${E(o.typeRec||'')}</td><td style="text-align:right">${fm(o.montant)}</td><td>${E(o.dev)}</td><td style="text-align:right">${fm(usdOf(o))}</td><td>${o.taux?fm(o.taux):'—'}</td><td>${E(o.modePay||'')}</td><td>${E(o.refTrans||'')}</td><td>${(o.att&&o.att.length)?'✔':'—'}</td><td><b>${stat(o)}</b></td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun transfert à la Fédération sur la période.</p>'}<p class=mut><small>« En attente » et « Validée » ne sont pas des transferts effectués : seul « Transférée » (sortie payée) réduit le reste dû. Rejetée / Annulée : aucun effet sur les droits.</small></p>`;
  return h+rapportBlock()+'</div>';
}

/* ═══ V1.76 — DONATEURS DISTINCTS, PRÉSENCES, RAPPORT FINANCIER GÉNÉRAL A4, EXPORTS, COMPARAISON, RAPPORTS CONSERVÉS ═══ */
const ABS='<i class=mut>Donnée absente</i>';
const has=x=>x!==undefined&&x!==null&&x!==''&&!isNaN(+x);
function fedPaid(from,to){const o={};DV.forEach(d=>o[d]=0);transferts().forEach(x=>{if(stat(x)!=='Transférée')return;const d=tdate(x);if(d<from||d>to)return;const dv=x.dev||'USD';if(dv in o)o[dv]+=+x.montant||0});return o}
function depenses(from,to){const o={};DV.forEach(d=>o[d]=0);(db.sorties||[]).filter(x=>mine(x)&&!isFed(x)&&x.st==='Archivée').forEach(x=>{const d=tdate(x);if(d<from||d>to)return;const dv=x.dev||'USD';if(dv in o)o[dv]+=+x.montant||0});return o}
/* donateurs : PERSONNES distinctes (jamais le nombre de transactions), classées H / F / E d'après la fiche membre */
function donStats(from,to){
  const byN=new Map();(db.membres||[]).filter(mine).forEach(m=>byN.set(norm(m.nom),m));
  const grp=m=>!m?'N':(m.categorie==='Enfants'?'E':(m.sexe==='M'?'H':(m.sexe==='F'?'F':'N')));
  const cats={dime:new Map(),off:new Map(),autre:new Map()},tx={dime:0,off:0,autre:0};
  const put=(c,pers)=>{tx[c]++;const n=norm(pers||'');if(!n)return;cats[c].set(n,(cats[c].get(n)||0)+1)};
  (db.entrees||[]).filter(mine).forEach(e=>{const dt=String(e.date||'');if(dt<from||dt>to)return;const t=nzz(e.type);put(t==='dime'?'dime':t.startsWith('offrande')?'off':'autre',e.pers)});
  (db.camp||[]).filter(mine).forEach(e=>{const dt=String(e.date||'');if(dt<from||dt>to)return;put('autre',e.pers)});
  const all=new Map();Object.keys(cats).forEach(c=>cats[c].forEach((v,k)=>all.set(k,(all.get(k)||0)+1)));
  const cnt=keys=>{const r={H:0,F:0,E:0,N:0,tot:0};keys.forEach(k=>{r[grp(byN.get(k))]++;r.tot++});return r};
  const multi=[...all.entries()].filter(x=>x[1]>=2).map(x=>x[0]);
  return{dime:cnt(cats.dime.keys()),off:cnt(cats.off.keys()),autre:cnt(cats.autre.keys()),all:cnt(all.keys()),multi:cnt(multi),tx,txTot:tx.dime+tx.off+tx.autre,
    horsFiche:[...all.keys()].filter(k=>!byN.has(k)).length};
}
/* présences : « Donnée absente » ≠ 0 (0 = mesure faite, personne présente) */
function presStats(from,to){
  const L=((db.gcultes&&db.gcultes.pres)||[]).filter(p=>mine(p)&&p.kind==='sabbat'&&String(p.date||'')>=from&&String(p.date||'')<=to);
  const S={n:L.length,es:{m:0,v:0,e:0,k:0},cd:{h:0,f:0,e:0,v:0,k:0},uES:new Set(),uCD:new Set(),nomES:0,nomCD:0};
  L.forEach(p=>{const es=p.es||{},cd=p.cd||{};
    if(has(es.m)||has(es.v)||has(es.e)){S.es.k++;S.es.m+=+es.m||0;S.es.v+=+es.v||0;S.es.e+=+es.e||0}
    if(has(cd.h)||has(cd.f)||has(cd.e)||has(cd.v)){S.cd.k++;S.cd.h+=+cd.h||0;S.cd.f+=+cd.f||0;S.cd.e+=+cd.e||0;S.cd.v+=+cd.v||0}
    if((p.nomES||[]).length){S.nomES++;p.nomES.forEach(i=>S.uES.add(i))}if((p.nomCD||[]).length){S.nomCD++;p.nomCD.forEach(i=>S.uCD.add(i))}});
  return S;
}
function prevRange(from,to){
  const a=new Date(from+'T00:00:00'),b=new Date(to+'T00:00:00');
  if(P.per==='mois')return[iso(new Date(a.getFullYear(),a.getMonth()-1,1)),iso(new Date(a.getFullYear(),a.getMonth(),0))];
  if(P.per==='trimestre')return[iso(new Date(a.getFullYear(),a.getMonth()-3,1)),iso(new Date(a.getFullYear(),a.getMonth(),0))];
  if(P.per==='semestre')return[iso(new Date(a.getFullYear(),a.getMonth()-6,1)),iso(new Date(a.getFullYear(),a.getMonth(),0))];
  if(P.per==='annee')return[(a.getFullYear()-1)+'-01-01',(a.getFullYear()-1)+'-12-31'];
  const days=Math.round((b-a)/864e5)+1;const e=new Date(a);e.setDate(e.getDate()-1);const s=new Date(e);s.setDate(s.getDate()-days+1);return[iso(s),iso(e)];
}
const frd=d=>String(d).split('-').reverse().join('/');
const evo=(a,b)=>b===0?(a===0?'0 %':'Base nulle'):((a-b)/b*100>0?'+':'')+((a-b)/b*100).toFixed(1).replace('.',',')+' %';
function keyFigures(from,to){const c=totals(calc(from,to)),d=donStats(from,to),dp=depenses(from,to);
  return[['Dîmes (USD)',c.D],['Offrandes (USD)',c.O],['Autres recettes (USD)',c.A],['Recettes totales (USD)',c.totUSD],['Part Fédération (USD)',c.due],['Part Église (USD)',rnd(c.totUSD-c.due)],['Transférés (USD)',c.tr],['Dépenses hors transferts (USD)',rnd(DV.reduce((a,x)=>a+toUSD(dp[x],x),0))],['Donateurs distincts',d.all.tot]]}
/* rapport financier général : 5 sections, format A4 */
function reportHTML(from,to){
  const c=totals(calc(from,to)),dn=donStats(from,to),pr=presStats(from,to),dp=depenses(from,to),fp=fedPaid(from,to),so=soldeReel(),fed=fedOf();
  const er=(db.eglises||[]).find(x=>norm(x.nom)===norm(eglName()))||{};
  const sec=(n,t,b)=>`<h2 style="font-size:14px;margin:16px 0 6px;border-bottom:2px solid #1f4e79;color:#1f4e79">SECTION ${n} — ${t}</h2>${b}`;
  const cat=[['Dîmes','dime'],['Offrandes','off'],['Autres contributions','autre']];
  const s2=tbl(['Catégorie','USD','CDF','EUR'],cat.map(x=>[x[0],...DV.map(d=>fm(c.R[x[1]][d]))]),`<tr><td><b>Recettes totales par devise</b></td>${DV.map(d=>`<td style="text-align:right"><b>${fm(c.tot[d])}</b></td>`).join('')}</tr>`)+
   tbl(['Rubrique','USD (converti)'],[['Part Fédération (100 % dîmes + 50 % offrandes)',fm(c.due)],['Part Église (50 % offrandes + autres recettes)',fm(rnd(c.totUSD-c.due))],['Transferts effectués à la Fédération (validés et payés)',fm(c.tr)],['Reste à transférer (période)',fm(c.reste)]])+
   tbl(['Mouvements par devise','USD','CDF','EUR'],[['Dépenses (hors transferts à la Fédération)',...DV.map(d=>fm(dp[d]))],['Transferts à la Fédération payés (montants d’origine)',...DV.map(d=>fm(fp[d]))],['Solde actuel caisse + banque (hors période)',...DV.map(d=>fm(so[d]))]]);
  const dr=(l,r)=>[l,r.H,r.F,r.E,r.N,r.tot];
  const s3=tbl(['Donateurs (personnes distinctes)','H','F','E','Non classé','Total'],[dr('Dîme',dn.dime),dr('Offrande',dn.off),dr('Autres contributions',dn.autre),dr('Ayant donné à plusieurs catégories',dn.multi)],`<tr><td><b>TOTAL des personnes distinctes</b></td><td style="text-align:right"><b>${dn.all.H}</b></td><td style="text-align:right"><b>${dn.all.F}</b></td><td style="text-align:right"><b>${dn.all.E}</b></td><td style="text-align:right"><b>${dn.all.N}</b></td><td style="text-align:right"><b>${dn.all.tot}</b></td></tr>`)+
   `<p class=mut><small>Transactions : dîme ${dn.tx.dime} · offrande ${dn.tx.off} · autres ${dn.tx.autre} (total ${dn.txTot}). Les statistiques comptent les <b>personnes</b>, pas les transactions ; une personne ayant donné la dîme et l’offrande est comptée une seule fois dans le total. H/F/E d’après la fiche membre (sexe, catégorie « Enfants »). « Non classé » : sexe non renseigné ou nom sans fiche membre (${dn.horsFiche} sans fiche).</small></p>`;
  const A_=(k,v)=>k?v:ABS;
  const s4=pr.n?tbl(['Rassemblement','Hommes','Femmes','Enfants','Autres','Total cumulé','Personnes uniques (pointage)'],[
    ['École du sabbat ('+pr.es.k+' sabbat(s) mesuré(s))',ABS+' <small>(non saisi par sexe)</small>',ABS+' <small>(non saisi par sexe)</small>',A_(pr.es.k,pr.es.e),A_(pr.es.k,'Membres '+pr.es.m+' · Visiteurs '+pr.es.v),A_(pr.es.k,pr.es.m+pr.es.v+pr.es.e),pr.nomES?pr.uES.size:ABS],
    ['Premier service — Culte divin ('+pr.cd.k+' mesuré(s))',A_(pr.cd.k,pr.cd.h),A_(pr.cd.k,pr.cd.f),A_(pr.cd.k,pr.cd.e),A_(pr.cd.k,'Visiteurs '+pr.cd.v),A_(pr.cd.k,pr.cd.h+pr.cd.f+pr.cd.e+pr.cd.v),pr.nomCD?pr.uCD.size:ABS],
    ['Deuxième service',ABS,ABS,ABS,ABS,ABS,ABS]])+`<p class=mut><small>${pr.n} sabbat(s) enregistré(s) sur la période. « Donnée absente » = information non enregistrée (différent de 0). L’application enregistre un seul culte divin : le deuxième service n’est pas saisi.</small></p>`
    :`<p>${ABS} — aucune présence enregistrée sur la période.</p>`;
  const sg=['Trésorier','Secrétaire','Pasteur ou responsable','Président ou représentant habilité'].map(t=>`<td style="width:25%;height:90px;vertical-align:bottom;text-align:center;border:1px solid #999"><small>${t}<br>Nom, date et signature</small></td>`).join('');
  const s5=`<p>Recettes totales : <b>${fm(c.totUSD)} USD</b> · dû à la Fédération : <b>${fm(c.due)} USD</b> · transféré : <b>${fm(c.tr)} USD</b> · reste : <b>${fm(c.reste)} USD</b> · donateurs distincts : <b>${dn.all.tot}</b>.</p><table style="width:100%;border-collapse:collapse"><tr>${sg}</tr></table>`;
  return`<div class=gr-a4 style="font-family:Arial,sans-serif;font-size:12px;max-width:190mm;margin:auto"><style>.gr-a4 table{width:100%;border-collapse:collapse;margin:6px 0}.gr-a4 th,.gr-a4 td{border:1px solid #999;padding:4px 6px;font-size:11px}.gr-a4 th{background:#e8eef5}@page{size:A4;margin:12mm}</style>
   <h1 style="text-align:center;font-size:17px;margin:0">RAPPORT FINANCIER GÉNÉRAL</h1>
   ${sec(1,'IDENTIFICATION',tbl(['Rubrique','Valeur'],[['Organisation','Mission Évangélique des Adventistes du 7ème Jours'],['Église locale',E(eglName()||'—')],['District',E(er.district||'non renseigné')],['Fédération ou Mission',E(fed||'non renseignée')],['Période du rapport',frd(from)+' au '+frd(to)],['Date de génération',frd(iso(new Date()))]]))}
   ${sec(2,'SITUATION FINANCIÈRE',s2)}${sec(3,'DONATEURS',s3)}${sec(4,'PRÉSENCE AUX CULTES',s4)}${sec(5,'SYNTHÈSE ET VALIDATION',s5)}</div>`;
}
function xlsDoc(html,name){const h='<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>'+html+'</body></html>';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+h],{type:'application/vnd.ms-excel'}));a.download=name+'.xls';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function cmpHTML(from,to){const[pf,pt]=prevRange(from,to),A_=keyFigures(from,to),B_=keyFigures(pf,pt);
  return`<h4 style="margin:12px 0 6px">COMPARAISON DE PÉRIODES</h4><p class=mut><small>Période actuelle : ${frd(from)} au ${frd(to)} · période précédente : ${frd(pf)} au ${frd(pt)}.</small></p>`+tbl(['Indicateur','Période précédente','Période actuelle','Évolution'],A_.map((x,i)=>[E(x[0]),fm(B_[i][1]),fm(x[1]),evo(x[1],B_[i][1])]))}
function savedList(){const L=(db.rapportsFin||[]).filter(mine).slice().reverse();
  return`<h4 style="margin:12px 0 6px">RAPPORTS CONSERVÉS</h4>`+(L.length?tbl(['Référence','Période','Généré le','Par','Actions'],L.map(r=>[E(r.ref),frd(r.from)+' → '+frd(r.to),E(r.gen),E(r.par),`<button type=button onclick="GFED.open('${E(r.id)}')">👁️ Ouvrir</button> <button type=button onclick="GFED.printSaved('${E(r.id)}')">🖨️</button>`])):'<p class=mut>Aucun rapport conservé.</p>')}
function rapportBlock(){
  return`<h4 style="margin:18px 0 6px">RAPPORT FINANCIER GÉNÉRAL (A4)</h4><div class=row style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><button type=button onclick="GFED.prev()">👁️ Aperçu</button><button type=button onclick="GFED.print()">🖨️ Imprimer / PDF</button><button type=button onclick="GFED.xls()">📗 Excel</button><button type=button onclick="GFED.save()">💾 Conserver ce rapport</button><button type=button onclick="GFED.cmp()">📊 Comparer à la période précédente</button></div><div id=gr_prev></div>`+savedList();
}
window.__gr={reportHTML,cmpHTML,donStats,presStats,keyFigures,prevRange};
/* ═══ V1.77 — STYLE SOMBRE DU MODULE FINANCE (portée : #gf_card uniquement ; le rapport A4, l'impression et les autres modules restent inchangés) ═══ */
(function(){if(document.getElementById('gfd_css'))return;const st=document.createElement('style');st.id='gfd_css';st.textContent=`
#gf_card.gfd{background:linear-gradient(160deg,#0d1730 0%,#14234a 55%,#1a2b57 100%);color:#dce7ff;border:1px solid #2b3f73;border-radius:16px;box-shadow:0 8px 28px rgba(5,10,30,.45)}
#gf_card.gfd h3{color:#fff;letter-spacing:.3px}
#gf_card.gfd h4{color:#fff;font-size:13px;letter-spacing:.6px;border-left:4px solid #27d3f5;padding-left:8px;margin-top:18px}
#gf_card.gfd .mut,#gf_card.gfd small,#gf_card.gfd label{color:#9db3e0}
#gf_card.gfd b,#gf_card.gfd td,#gf_card.gfd th{color:#e9f0ff}
#gf_card.gfd .grid{gap:10px}
#gf_card.gfd .grid>.card{background:linear-gradient(180deg,#16275a,#122049);border:1px solid #2c4a8f;border-top:3px solid #27d3f5;border-radius:12px;box-shadow:none}
#gf_card.gfd .grid>.card:nth-child(4n+2){border-top-color:#a78bfa}#gf_card.gfd .grid>.card:nth-child(4n+3){border-top-color:#f7b955}#gf_card.gfd .grid>.card:nth-child(4n){border-top-color:#34d399}
#gf_card.gfd .grid>.card .big{color:#fff;font-weight:700}
#gf_card.gfd .tw{border-radius:10px;overflow:auto}
#gf_card.gfd table{background:transparent;border-collapse:collapse}
#gf_card.gfd th{background:#1c2f62;color:#8fd8ff;border:1px solid #2b3f73;font-size:11px;text-transform:uppercase;letter-spacing:.4px}
#gf_card.gfd td{border:1px solid #263a6c;background:rgba(255,255,255,.015)}
#gf_card.gfd tr:nth-child(even) td{background:rgba(120,150,255,.06)}
#gf_card.gfd button{background:#1a2c5a;color:#cfe0ff;border:1px solid #3a5bb5;border-radius:999px;padding:6px 14px;cursor:pointer}
#gf_card.gfd button:hover{background:#25408a}
#gf_card.gfd button.pri{background:linear-gradient(90deg,#27d3f5,#4f7cff);color:#04122e;border-color:transparent;font-weight:700}
#gf_card.gfd input,#gf_card.gfd select,#gf_card.gfd textarea{background:#0f1b3b;color:#e9f0ff;border:1px solid #34509a;border-radius:8px}
#gf_card.gfd a{color:#7fdcff}
#gf_card.gfd .gfv{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;margin:6px 0}
#gf_card.gfd .gfring{width:118px;text-align:center}#gf_card.gfd .gfring small{display:block;line-height:1.2;margin-top:2px}
#gf_card.gfd .gfchart{flex:1 1 340px;min-width:280px;background:rgba(10,20,50,.55);border:1px solid #263a6c;border-radius:12px;padding:8px}
#gf_card.gfd #gr_prev .card{background:#fff;color:#000;border:0}
#gf_card.gfd .gr-a4,#gf_card.gfd .gr-a4 *{color:#000}
#gf_card.gfd .gr-a4 th{background:#e8eef5;border:1px solid #999}#gf_card.gfd .gr-a4 td{background:#fff;border:1px solid #999}#gf_card.gfd .gr-a4 tr:nth-child(even) td{background:#fff}
#gf_card.gfd .gr-a4 .mut,#gf_card.gfd .gr-a4 small{color:#555}
@media (max-width:600px){#gf_card.gfd .gfring{width:46%}}
`;document.head.appendChild(st)})();
/* anneaux : part des dîmes / offrandes / autres dans les recettes, et part reversée de ce qui est dû à la Fédération */
function ring(pct,lab,col,sub){const ok_=pct!=null&&isFinite(pct),v=ok_?Math.max(0,Math.min(100,pct)):0,C=2*Math.PI*40;
  return`<div class=gfring><svg viewBox="0 0 100 100" width=100 height=100 role=img aria-label="${E(lab)} : ${ok_?Math.round(v)+' %':'donnée absente'}"><circle cx=50 cy=50 r=40 fill=none stroke="#22345f" stroke-width=9 /><circle cx=50 cy=50 r=40 fill=none stroke="${col}" stroke-width=9 stroke-linecap=round stroke-dasharray="${(C*v/100).toFixed(1)} ${(C).toFixed(1)}" transform="rotate(-90 50 50)"/><text x=50 y=${ok_?56:54} text-anchor=middle fill="#fff" font-size="${ok_?20:11}" font-weight=700>${ok_?Math.round(v)+'%':'Donnée absente'}</text></svg><small><b>${E(lab)}</b></small>${sub?`<small>${E(sub)}</small>`:''}</div>`}
/* évolution des recettes (USD converti) : barres par jour (≤ 62 jours) ou par mois, courbe = cumul — données réelles uniquement */
function seriesRec(from,to){
  const rows=[];const add=(d,m,dv)=>{const dt=String(d||'');if(dt<from||dt>to)return;rows.push([dt,toUSD(+m||0,dv||'USD')])};
  (db.entrees||[]).filter(mine).forEach(e=>add(e.date,e.montant,e.dev));(db.camp||[]).filter(mine).forEach(e=>add(e.date,e.montant,e.dev));
  if(!rows.length)return null;rows.sort((a,b)=>a[0]<b[0]?-1:1);
  let a=from.startsWith('0000')?rows[0][0]:from,b=to.startsWith('9999')?rows[rows.length-1][0]:to;
  const days=Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5)+1,byDay=days<=62,B=new Map();
  if(byDay){const d=new Date(a+'T00:00:00');for(let i=0;i<days;i++){B.set(iso(d),0);d.setDate(d.getDate()+1)}}
  else{const d=new Date(a.slice(0,7)+'-01T00:00:00'),e=new Date(b.slice(0,7)+'-01T00:00:00');while(d<=e&&B.size<60){B.set(iso(d).slice(0,7),0);d.setMonth(d.getMonth()+1)}}
  rows.forEach(r=>{const k=byDay?r[0]:r[0].slice(0,7);if(B.has(k))B.set(k,rnd(B.get(k)+r[1]))});
  return{byDay,pts:[...B.entries()]};
}
function chart(from,to){
  const S=seriesRec(from,to);if(!S)return`<div class=gfchart><b>Évolution des recettes</b><p class=mut><i>Donnée absente</i> — aucune recette sur la période.</p></div>`;
  const W=640,H=230,L=48,R=52,T=16,Bm=34,n=S.pts.length,max=Math.max(1,...S.pts.map(p=>p[1])),cum=[];let t=0;S.pts.forEach(p=>{t+=p[1];cum.push(t)});const cmax=Math.max(1,t);
  const bw=(W-L-R)/n,x=i=>L+i*bw,y=v=>T+(H-T-Bm)*(1-v/max),yc=v=>T+(H-T-Bm)*(1-v/cmax);
  const grid=[0,.25,.5,.75,1].map(f=>{const yy=T+(H-T-Bm)*(1-f);return`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="#263a6c" stroke-width="1"/><text x="${L-6}" y="${yy+3}" text-anchor="end" fill="#8fa6d6" font-size="9">${fm(max*f)}</text><text x="${W-R+6}" y="${yy+3}" fill="#6fe3ff" font-size="9">${fm(cmax*f)}</text>`}).join('');
  const bars=S.pts.map((p,i)=>`<rect x="${(x(i)+bw*.15).toFixed(1)}" y="${y(p[1]).toFixed(1)}" width="${Math.max(1,bw*.7).toFixed(1)}" height="${Math.max(0,H-Bm-y(p[1])).toFixed(1)}" rx="2" fill="url(#gfb)"><title>${E(S.byDay?p[0].slice(8)+'/'+p[0].slice(5,7)+'/'+p[0].slice(0,4):p[0])} : ${fm(p[1])} USD</title></rect>`).join('');
  const line=cum.map((v,i)=>`${i?'L':'M'}${(x(i)+bw/2).toFixed(1)},${yc(v).toFixed(1)}`).join(' ');
  const dots=n<=40?cum.map((v,i)=>`<circle cx="${(x(i)+bw/2).toFixed(1)}" cy="${yc(v).toFixed(1)}" r="3" fill="#0d1730" stroke="#27d3f5" stroke-width="2"/>`).join(''):'';
  const step=Math.ceil(n/8),lab=S.pts.map((p,i)=>i%step?'':`<text x="${(x(i)+bw/2).toFixed(1)}" y="${H-Bm+14}" text-anchor="middle" fill="#8fa6d6" font-size="9">${E(S.byDay?p[0].slice(8)+'/'+p[0].slice(5,7):p[0].slice(5)+'/'+p[0].slice(2,4))}</text>`).join('');
  return`<div class=gfchart><b>Évolution des recettes (USD converti) — ${S.byDay?'par jour':'par mois'}</b> <small>barres : recettes de la période · courbe : cumul (axe de droite)</small><svg viewBox="0 0 ${W} ${H}" width="100%" role=img aria-label="Évolution des recettes en USD"><defs><linearGradient id="gfb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#4f46e5" stop-opacity=".55"/></linearGradient></defs>${grid}${bars}<path d="${line}" fill="none" stroke="#27d3f5" stroke-width="2.5" stroke-linejoin="round"/>${dots}${lab}</svg></div>`;
}
function visuals(c,from,to){
  const t=c.totUSD,p=x=>t>0?x/t*100:null;
  return`<div class=gfv>${ring(p(c.D),'Dîmes','#27d3f5','sur les recettes')}${ring(p(c.O),'Offrandes','#a78bfa','sur les recettes')}${ring(p(c.A),'Autres recettes','#f7b955','sur les recettes')}${ring(c.due>0?c.tr/c.due*100:null,'Reversé à la Fédération','#34d399','du montant dû')}${chart(from,to)}</div>`}
function refresh(){const el=$$('gf_card');if(!el)return;const compact=!!el.dataset.compact;const t=document.createElement('div');t.innerHTML=render(compact);const n=t.firstChild;if(compact)n.dataset.compact='1';el.replaceWith(n)}
/* ── intégration : Statistiques financières (tableaux complets) et Finance (indicateurs) ── */
function hook(name,compact,before){
  const o=V[name];if(typeof o!=='function'||o.__gfed)return;
  const w=function(){const h=o.apply(this,arguments);if(typeof h!=='string')return h;if(/v51lock/.test(h))return h; /* zone financière verrouillée / accès réservé : aucune donnée affichée */
    let card='';try{card=render(compact);if(compact)card=card.replace('<div class="card gfd" id=gf_card>','<div class="card gfd" id=gf_card data-compact="1">')}catch(e){console.error('GFED',e)}return before?card+h:h+card};
  w.__gfed=1;V[name]=w;
}
hook('statsFin',false,true);hook('finance',true,false);
/* ── formulaire de sortie : DESTINATION DES FONDS ── */
const SRC=()=>String((($$('f_src')||{}).value)||'Caisse').toLowerCase();
function proposed(){
  const t=($$('gfd_t')||{}).value,d=($$('f_dev')||{}).value||'USD';if(!t)return null;
  const reste=rnd(resteCumul(t)-enCours(t));const rs=Math.max(0,reste);
  let m=rnd(conv(rs,'USD',d));let disp=0;try{disp=Math.max(0,+accountBal(d,SRC())||0)}catch(e){}
  return{reste:rs,montant:Math.min(m,rnd(disp)),dispo:disp,dev:d,limite:disp<m,t};
}
function panel(){
  const box=$$('gf_pan');if(!box)return;const sel=($$('f_destfonds')||{}).value;
  if(sel!=='Fédération'){box.innerHTML='';return}
  const fed=fedOf();
  if(!fed){box.innerHTML='<p class=err>Aucune Fédération n’est enregistrée pour cette Église (Paramètres → Église). Impossible de préparer un transfert.</p>';return}
  const all=totals(calc(ALL[0],ALL[1])),t=($$('gfd_t')||{}).value||'';
  const row=(a,b)=>`<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`;
  const ld=resteCumul('Dîme'),lo=resteCumul('Offrande');
  box.innerHTML=`<div style="border:1px solid var(--bd,#ccd);border-radius:8px;padding:10px;margin:6px 0"><b>Fédération bénéficiaire : ${E(fed)}</b>
   <div class=tw><table>${row('Total des dîmes collectées',fm(all.D)+' USD')}${row('Total des offrandes collectées',fm(all.O)+' USD')}${row('Part de la Fédération sur les dîmes (100 %)',fm(all.fedDime)+' USD')}${row('Part de la Fédération sur les offrandes (50 %)',fm(all.fedOff)+' USD')}${row('Part conservée par l’Église (50 % des offrandes)',fm(all.egOff)+' USD')}${row('Total déjà transféré (dîmes / offrandes)',fm(transferred('Dîme',ALL[0],ALL[1]))+' / '+fm(transferred('Offrande',ALL[0],ALL[1]))+' USD')}${row('Montant restant à reverser (dîmes / offrandes)','<b>'+fm(ld)+' / '+fm(lo)+' USD</b>')}</table></div>
   <label>Type de recette concernée *</label><select id=gfd_t onchange="GFED.upd()"><option value="">— Choisir —</option><option${t==='Dîme'?' selected':''}>Dîme</option><option${t==='Offrande'?' selected':''}>Offrande</option></select>
   <div id=gfd_prop></div>
   <label>Mode de paiement *</label><select id=gfd_m><option value="">— Choisir —</option>${['Espèces','Virement bancaire','Mobile Money','Chèque','Autre'].map(x=>`<option>${x}</option>`).join('')}</select>
   <label>Référence de transaction</label><input id=gfd_r placeholder="N° de virement, de reçu ou de transaction"></div>`;
  upd();
}
function upd(){
  const z=$$('gfd_prop');if(!z)return;const p=proposed();
  if(!p){z.innerHTML='<p class=mut>Choisissez le type de recette pour voir le montant restant à reverser.</p>';return}
  z.innerHTML=`<p>Reste dû pour « ${E(p.t)} » : <b>${fm(p.reste)} USD</b> · Montant proposé : <b>${fm(p.montant)} ${E(p.dev)}</b>${p.limite?` <small class=mut>(limité au solde disponible : ${fm(p.dispo)} ${E(p.dev)})</small>`:''}</p>
  <p><button type=button onclick="GFED.apply()">Appliquer le montant proposé</button> <small class=mut>Vous pouvez saisir un montant inférieur (transfert partiel). Un montant supérieur au dû ou au disponible est refusé.</small></p>`;
}
function apply(){
  const p=proposed();if(!p)return;const fed=fedOf();
  if(!(window.FEDDEST||[]).includes(fed)){try{window.FEDDEST=[...(window.FEDDEST||[]),fed]}catch(e){}}
  const set=(id,v)=>{const e=$$(id);if(e){e.value=v}};
  const dpt=$$('f_dept');if(dpt){if(![...dpt.options].some(o=>o.value===fed||o.text===fed)){const op=document.createElement('option');op.textContent=fed;dpt.appendChild(op)}dpt.value=fed;dpt.dispatchEvent(new Event('change'))}
  setTimeout(()=>{const b=$$('f_benef');if(b){if(b.tagName==='SELECT'&&![...b.options].some(o=>o.value===fed||o.text===fed)){const op=document.createElement('option');op.textContent=fed;b.appendChild(op)}b.value=fed}
    set('f_cat','Trésorerie');if(!($$('f_motif')||{}).value)set('f_motif','Reversement des '+(p.t==='Dîme'?'dîmes':'offrandes')+' à la Fédération '+fed);set('f_montant',p.montant);},0);
}
function injectForm(){
  const main=$$('main');if(!main||!$$('f_benef')||$$('f_destfonds'))return;
  const h3=main.querySelector('.card h3');if(!h3)return;
  const d=document.createElement('div');d.id='gf_blk';
  d.innerHTML=`<label>DESTINATION DES FONDS *</label><select id=f_destfonds onchange="GFED.dest()"><option value="">— Choisir —</option><option>Fédération</option><option>Autre dépense</option></select><div id=gf_pan></div>`;
  h3.after(d);
  ['f_dev','f_src'].forEach(id=>{const e=$$(id);if(e)e.addEventListener('change',()=>{if(($$('f_destfonds')||{}).value==='Fédération')upd()})});
}
const ofrm=window.frmS;
if(typeof ofrm==='function'&&!ofrm.__gfed){const w=function(){const r=ofrm.apply(this,arguments);try{injectForm()}catch(e){console.error('GFED form',e)}return r};w.__gfed=1;window.frmS=w}
/* ── enregistrement : contrôles Fédération, puis mécanisme de sortie EXISTANT (inchangé) ── */
const osv=window.svS;
if(typeof osv==='function'&&!osv.__gfed){
  const w=function(){
    const sel=$$('f_destfonds');if(!sel)return osv.apply(this,arguments);
    if(!sel.value)return alert('Choisissez la DESTINATION DES FONDS : Fédération ou Autre dépense.');
    const n0=(db.sorties||[]).length;
    if(sel.value==='Autre dépense'){const r=osv.apply(this,arguments);if((db.sorties||[]).length>n0){db.sorties[db.sorties.length-1].destFonds='Autre dépense';save()}return r}
    /* Fédération */
    if(window.__gfBusy)return;
    const fed=fedOf();if(!fed)return alert('Aucune Fédération n’est enregistrée pour cette Église.');
    const t=($$('gfd_t')||{}).value,mode=($$('gfd_m')||{}).value,ref=(($$('gfd_r')||{}).value||'').trim();
    const mt=+(($$('f_montant')||{}).value)||0,dev=($$('f_dev')||{}).value||'USD',date=($$('f_date')||{}).value||today();
    if(!t)return alert('Choisissez le type de recette concernée (Dîme ou Offrande).');
    if(!mode)return alert('Choisissez le mode de paiement.');
    if(!(mt>0))return alert('Saisissez un montant supérieur à 0.');
    const usd=toUSD(mt,dev),reste=rnd(resteCumul(t)-enCours(t));
    if(usd>reste+0.005){try{log('Transfert Fédération refusé (dépasse le dû) : '+mt+' '+dev+' ('+usd+' USD) > '+reste+' USD')}catch(e){}return alert('Montant refusé : '+fm(usd)+' USD dépasse le reste dû à la Fédération pour « '+t+' » ('+fm(Math.max(0,reste))+' USD, transferts en cours inclus).')}
    const dup=transferts().find(o=>{const s=stat(o);return s!=='Rejetée'&&s!=='Annulée'&&((ref&&nzz(o.refTrans)===nzz(ref))||(o.typeRec===t&&+o.montant===mt&&o.dev===dev&&String(o.date)===String(date)&&(Date.now()-(o.ts||0)<600000)))});
    if(dup)return alert('Doublon refusé : un transfert identique existe déjà ('+dup.ref+(ref?', même référence de transaction':'')+').');
    const dpt=$$('f_dept');if(dpt&&dpt.value!==fed){if(![...dpt.options].some(o=>o.value===fed)){const op=document.createElement('option');op.textContent=fed;dpt.appendChild(op)}dpt.value=fed;dpt.dispatchEvent(new Event('change'))}
    if(!(window.FEDDEST||[]).includes(fed))window.FEDDEST=[...(window.FEDDEST||[]),fed];
    const b=$$('f_benef');if(b&&b.value!==fed){if(b.tagName==='SELECT'&&![...b.options].some(o=>o.value===fed)){const op=document.createElement('option');op.textContent=fed;b.appendChild(op)}b.value=fed}
    const c=$$('f_cat');if(c)c.value='Trésorerie';
    const mo=$$('f_motif');if(mo&&!mo.value.trim())mo.value='Reversement des '+(t==='Dîme'?'dîmes':'offrandes')+' à la Fédération '+fed;
    window.__gfBusy=1;let r;try{r=osv.apply(this,arguments)}finally{setTimeout(()=>{window.__gfBusy=0},800)}
    if((db.sorties||[]).length>n0){const o=db.sorties[db.sorties.length-1];
      Object.assign(o,{destFonds:'Fédération',fedNom:fed,typeRec:t,modePay:mode,refTrans:ref,usd,taux:rate(dev),ts:Date.now()});
      try{log('Transfert Fédération créé : '+o.ref+' — '+t+' '+mt+' '+dev+' (≈ '+usd+' USD) vers '+fed)}catch(e){}save();go('sorties')}
    return r;
  };
  w.__gfed=1;window.svS=w;
}
/* ── paiement (déduction de caisse EXISTANTE) : re-contrôle du plafond juste avant, pour empêcher tout double transfert ── */
const oso=window.so;
if(typeof oso==='function'&&!oso.__gfed){
  const w=function(id,a){
    const o=(db.sorties||[]).find(x=>x.id===id);
    if(o&&isFed(o)&&a==='pay'){
      if(o.st==='Archivée')return alert('Cette opération est déjà transférée (déduite une seule fois de la caisse).');
      const usd=usdOf(o),dispo=rnd(resteCumul(o.typeRec,o));
      if(usd>dispo+0.005)return alert('Paiement refusé : le reste dû à la Fédération pour « '+o.typeRec+' » n’est plus que '+fm(Math.max(0,dispo))+' USD.');
    }
    return oso.apply(this,arguments);
  };
  w.__gfed=1;window.so=w;
}
/* ── annulation tracée + protection des opérations validées/payées ── */
function cancel(id){
  const o=(db.sorties||[]).find(x=>x.id===id);if(!o||!isFed(o)||!(['admin','tresorier'].includes(me.role)||GL(['sorties', 'finance'],'edit')))return;
  const s=stat(o);if(s!=='En attente'&&s!=='Validée')return alert('Seules les opérations en attente ou validées non payées peuvent être annulées.');
  askInput('Annuler le transfert','Indiquez le motif de l’annulation (conservé dans le journal d’audit).','',m=>{
    if(!String(m||'').trim())return alert('Le motif est obligatoire.');
    o.st='Annulée';o.motifAnnul=m;o.annulePar=me.nom;o.dAnnul=today();o.h=o.h||[];o.h.push({s:'Annulée',par:me.nom,d:new Date().toLocaleString('fr-FR')});
    try{log('Transfert Fédération annulé : '+o.ref+' — '+m)}catch(e){}save();go('sorties')});
}
const ocard=window.sortieCard131;
if(typeof ocard==='function'&&!ocard.__gfed){
  const w=function(o){let h=ocard.apply(this,arguments);
    if(isFed(o)){const s=stat(o);const info=`<p class=mut><small>🏛️ <b>Transfert à la Fédération ${E(o.fedNom||o.benef)}</b> · ${E(o.typeRec||'')} · éq. ${fm(usdOf(o))} USD (taux ${o.taux?fm(o.taux):'—'}) · ${E(o.modePay||'')} ${o.refTrans?'· réf. '+E(o.refTrans):''} · Statut : <b>${s}</b>${o.motifAnnul?' · motif : '+E(o.motifAnnul):''}</small></p>`;
      const btn=((['admin','tresorier'].includes(me.role)||GL(['sorties', 'finance'],'edit'))&&(s==='En attente'||s==='Validée'))?`<button onclick="GFED.cancel('${o.id}')">Annuler le transfert</button>`:'';
      h=h.replace(/<\/div>\s*$/,info+btn+'</div>')}
    return h};
  w.__gfed=1;window.sortieCard131=w;
}
const odel=window.del;
if(typeof odel==='function'&&!odel.__gfed){
  const w=function(c,id){
    if(c==='sorties'){const o=(db.sorties||[]).find(x=>x.id===id);
      if(o&&isFed(o)&&['Validée','Archivée'].includes(o.st)){try{log('Suppression refusée (transfert Fédération '+o.st+') : '+o.ref)}catch(e){}return alert('Opération protégée : un transfert à la Fédération validé ou payé ne peut pas être supprimé. Utilisez l’annulation tracée (avant paiement).')}}
    return odel.apply(this,arguments)};
  w.__gfed=1;window.del=w;
}
window.GFED={per:p=>{P.per=p;if(p==='perso'&&!P.from){const n=new Date();P.from=iso(new Date(n.getFullYear(),n.getMonth(),1));P.to=iso(n)}refresh()},cust:()=>{P.from=($$('gf_f')||{}).value||'';P.to=($$('gf_t')||{}).value||'';refresh()},
  dest:panel,upd,apply,cancel,render,calc:(f,t)=>totals(calc(f||ALL[0],t||ALL[1])),resteCumul,stat,range};
/* V1.76 : actions du rapport financier général (lecture seule des données ; seul « Conserver » écrit, dans db.rapportsFin) */
Object.assign(window.GFED,{
  prev:()=>{const[f,t]=range();const b=$$('gr_prev');if(b)b.innerHTML='<div class=card style="background:#fff;color:#000">'+reportHTML(f,t)+'</div>'},
  print:()=>{const[f,t]=range();printDoc(reportHTML(f,t))},
  xls:()=>{const[f,t]=range();xlsDoc(reportHTML(f,t),'Rapport_financier_'+f+'_'+t)},
  cmp:()=>{const[f,t]=range();const b=$$('gr_prev');if(b)b.innerHTML='<div class=card>'+cmpHTML(f,t)+'</div>'},
  save:()=>{const[f,t]=range();if(!Array.isArray(db.rapportsFin))db.rapportsFin=[];
    const r={id:'rf'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ref:'RF-'+f.replace(/-/g,'')+'-'+t.replace(/-/g,'')+'-'+(db.rapportsFin.length+1),egl:eglName(),from:f,to:t,gen:new Date().toLocaleString('fr-FR'),par:(typeof me!=='undefined'&&me&&me.nom)||'',html:reportHTML(f,t)};
    db.rapportsFin.push(r);try{log('Rapport financier conservé : '+r.ref)}catch(e){}save();refresh();alert('Rapport conservé : '+r.ref)},
  open:id=>{const r=(db.rapportsFin||[]).find(x=>x.id===id&&mine(x));const b=$$('gr_prev');if(r&&b)b.innerHTML='<div class=card style="background:#fff;color:#000">'+r.html+'</div>'},
  printSaved:id=>{const r=(db.rapportsFin||[]).find(x=>x.id===id&&mine(x));if(r)printDoc(r.html)}
});
})();

/* ═════════════ V1.75 — TRANSFERT DE MEMBRE : UNE SEULE EXÉCUTION ═════════════
   Couches : (1) verrou d'opération dès le 1er clic (déjà présent hors serveur : « busy » + « activatedAt » — conservé) ; (2) clé d'opération stable « TRM:<id du dossier> » (survit à l'actualisation) ;
   (3) serveur : membres.php?a=transfer (idempotence, verrou de ligne, transaction) ; (4) base : index UNIQUE idem_key + open_key.
   En mode serveur le dossier n'est activé / le membre n'est marqué « Transféré » qu'APRÈS la réponse du serveur ; en cas d'échec réel la même clé permet une nouvelle tentative sans doublon.
   Hors mode serveur : comportement inchangé. Aucune fonctionnalité existante modifiée (le flux d'origine est exécuté tel quel après la confirmation du serveur). */
(function(){'use strict';
if(window.__gtrf)return;window.__gtrf=1;
const _ta=window.trfActivate;if(typeof _ta!=='function')return;
const busy=new Set();
const srvOn=()=>{try{return !!(window.__srv&&window.__srv.on&&window.__srv.on())}catch(e){return false}};
const Zn=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const mOf=d=>{if(d.trf&&d.trf.mid){const m=(db.membres||[]).find(x=>x.id===d.trf.mid);if(m)return m}return d.mb?(db.membres||[]).find(x=>Zn(x.nom)===Zn(d.mb)&&(!d.egl||!x.egl||Zn(x.egl)===Zn(d.egl)))||null:null};
function lockBtns(on){try{document.querySelectorAll('#main button').forEach(b=>{if(/Activer|Archiver/i.test(b.textContent)){b.disabled=on;b.style.opacity=on?'.5':''}})}catch(e){}}
window.trfActivate=async function(d){
  if(!d)return;
  if((d.trf&&d.trf.activatedAt)||d.st==='Archivé'||d.st!=='Validé')return _ta.apply(this,arguments);   // messages d'origine
  if(busy.has(d.id))return;                                                                           // double clic / opération en cours
  if(!srvOn()){busy.add(d.id);try{return await _ta.apply(this,arguments)}finally{busy.delete(d.id)}}
  const m=mOf(d),dest=(d.trf&&d.trf.dest)||d.destE||'';
  if(!m)return alert('Membre introuvable dans la base : activation impossible.');
  if(!dest)return alert('Église d’accueil non renseignée : transfert impossible.');
  busy.add(d.id);lockBtns(true);
  try{
    if(typeof ensAsk==='function'&&!(await ensAsk('Activer le transfert de « '+m.nom+' » vers « '+dest+' » ? Son statut passera à « Transféré » et son compte sera désactivé.')))return;
    let r;try{r=await window.__srv.transfer(m.id,dest,'TRM:'+d.id,d.objet||'')}catch(e){return alert('Transfert non confirmé : '+(e&&e.message||'serveur injoignable')+'\nRéessayez : la même clé d’opération empêche tout doublon.')}
    if(!(r&&(r.s===200||r.s===201)&&r.j&&r.j.ok))return alert('Transfert NON exécuté : '+((r&&r.j&&r.j.error)||'réponse invalide du serveur')+'\nVous pouvez réessayer : aucune opération n’a été enregistrée en double.');
    const old=m.statut;
    try{if(window.__srv.reload)await window.__srv.reload()}catch(e){}
    const m2=(db.membres||[]).find(x=>x.id===m.id);if(m2)m2.statut=old;               // le flux d'origine consigne lui-même « ancien statut → Transféré »
    const oa=window.ensAsk;window.ensAsk=async()=>true;                                  // la confirmation a déjà été donnée ci-dessus
    try{await _ta.call(this,d)}finally{window.ensAsk=oa}
    try{log('Transfert exécuté (serveur) : '+m.nom+' — '+r.j.ref+(r.j.replay?' [rejeu : aucun doublon]':''))}catch(e){}
    alert(r.j.replay?'Ce transfert avait déjà été exécuté ('+r.j.ref+') : aucun doublon créé.':'✅ Transfert terminé : '+m.nom+' ('+r.j.ref+').');
  }finally{busy.delete(d.id);lockBtns(false)}
};
window.GTRF={busy,key:id=>'TRM:'+id};
})();
/* ═════════════ V1.75 — CONFINEMENT DES BOUCLES DE RENDU (go → rendu → go …) ═════════════
   Aucune boucle n'a pu être reproduite sur 79 écrans × 5 rôles (local) et en mode serveur (voir docs/RAPPORT_AUDIT_V1.75.md).
   Garde-fou DIAGNOSTIC : si go() s'appelle lui-même en cascade au-delà de 25 niveaux (un usage normal n'en dépasse pas 4), la cascade est interrompue AVANT le débordement de pile,
   la chaîne de vues est tracée dans la console (console.error « V1.75 boucle de rendu ») et le menu reste intact. Le message d'erreur n'est PAS masqué : la cause reste identifiable. */
(function(){'use strict';
if(window.__goGuard)return;window.__goGuard=1;
const _go=window.go;if(typeof _go!=='function')return;
let depth=0,chain=[];window.__goLoops=[];
window.go=function(m){
  if(depth>=25){const c=chain.slice(-8).concat(String(m));window.__goLoops.push({t:Date.now(),chain:c});if(window.__goLoops.length>20)window.__goLoops.shift();
    console.error('V1.75 boucle de rendu interrompue (profondeur '+depth+') : '+c.join(' → '));return}
  depth++;chain.push(String(m));if(chain.length>40)chain.shift();
  try{return _go.apply(this,arguments)}finally{depth--;if(depth===0)chain=[]}
};
})();

/* ═════════════ V1.77 — COURRIER EXTERNE : CONTACTS EXTERNES, BORDEREAUX D'EXPÉDITION, REGISTRE, TABLEAU DE BORD ET DÉLAIS MOYENS ═════════════
   Module ADDITIF rattaché au Secrétariat : n'altère ni db.docs ni leur circuit existant (lus seulement pour les compteurs, les délais, les bordereaux et le registre).
   Données : db.contactsExt, db.courrierExt, db.bordereaux (navigateur, comme le reste du Secrétariat). Aucune donnée fictive. */
(function(){'use strict';
if(window.__gcex)return;window.__gcex=1;
const $_=id=>document.getElementById(id);
const Es=s=>esc(String(s==null?'':s));
const fd=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'—';
const isW=()=>{try{return me&&((me.role==='admin'||GL(['secretariat'],'edit'))||isS())}catch(e){return !!(me&&((me.role==='admin'||GL(['secretariat'],'edit'))||me.role==='secretaire'))}};
const isV=()=>{try{return me&&((me.role==='admin'||GL(['secretariat'],'edit'))||isP())}catch(e){return !!(me&&((me.role==='admin'||GL(['secretariat'],'edit'))||me.role==='pasteur'))}};
const mine=x=>{try{return !x||!x.egl||String(x.egl).toLowerCase()===String(curEgl()).toLowerCase()}catch(e){return true}};
const arr=k=>{if(!Array.isArray(db[k]))db[k]=[];return db[k]};
const ST={panel:null,id:null,f:{sens:'',st:'',pri:'',from:'',to:''}};
const CATS=['Institution publique','Organisation religieuse','Partenaire / ONG','Fournisseur / prestataire','Banque / finance','Autre'];
const FUNC=['Président','Directeur','Trésorier','Secrétaire','Département concerné','Autre'];
const TERMINAL=['Archivé','Rejeté'];
const hist=(o,s,note)=>{o.h=(o.h||[]).concat({s,par:(me&&me.nom)||'',d:today(),t:new Date().toLocaleTimeString('fr-FR'),note:note||''});o.st=s};
const L={contacts:()=>arr('contactsExt').filter(mine),cx:()=>arr('courrierExt').filter(mine),bd:()=>arr('bordereaux').filter(mine)};
const dayDiff=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const firstDate=(o,s)=>{const x=(o.h||[]).find(e=>e.s===s);return x?x.d:''};
/* ── tableau de bord et délais moyens (uniquement à partir des dates réellement enregistrées) ── */
function stats(){
  const cx=L.cx(),docs=(db.docs||[]).filter(mine),inb=cx.filter(x=>x.sens==='Entrant'),out=cx.filter(x=>x.sens==='Sortant');
  const open=x=>!TERMINAL.includes(x.st);
  const dl=(list,from,to)=>{const v=[];list.forEach(o=>{const a=from(o),b=to(o);if(a&&b&&b>=a)v.push(dayDiff(a,b))});return v.length?{n:v.length,avg:Math.round(v.reduce((s,x)=>s+x,0)/v.length*10)/10}:null};
  const outDocs=docs.filter(d=>d.sens==='Sortant');
  return{entrants:inb.length,sortants:out.length+outDocs.length,internes:docs.filter(d=>d.sens==='Interne').length,externes:cx.length,
    attente:cx.filter(x=>open(x)&&!['Traité','Expédié'].includes(x.st)).length+docs.filter(d=>!['Archivé','Refusé'].includes(d.st)).length,
    urgents:cx.filter(x=>open(x)&&x.pri==='Urgente').length,traites:cx.filter(x=>['Traité','Expédié','Archivé'].includes(x.st)).length,archives:cx.filter(x=>x.st==='Archivé').length+docs.filter(d=>d.st==='Archivé').length,
    dEnt:dl(inb,o=>firstDate(o,'Reçu'),o=>firstDate(o,'Traité')),dSort:dl(out,o=>firstDate(o,'Brouillon'),o=>firstDate(o,'Expédié')),dDoc:dl(outDocs,d=>d.date,d=>d.da||(d.archive&&d.archive.date))};
}
const dlTxt=x=>x?`<b>${String(x.avg).replace('.',',')} jour(s)</b> <small class=mut>(sur ${x.n} courrier(s) dont les deux dates sont enregistrées)</small>`:'<i class=mut>Donnée absente</i>';
function dash(){const s=stats();
  const T=[['Entrants',s.entrants],['Sortants',s.sortants],['Internes',s.internes],['Externes',s.externes],['En attente',s.attente],['Urgents',s.urgents],['Traités',s.traites],['Archivés',s.archives]];
  return`<div class=grid>${T.map(x=>`<div class=card style="padding:8px"><small class=mut>${x[0]}</small><div class=big style="font-size:20px">${x[1]}</div></div>`).join('')}</div>
  <table><tr><th>Délai moyen de traitement</th><th>Valeur</th></tr><tr><td>Courrier externe entrant : réception → traité</td><td>${dlTxt(s.dEnt)}</td></tr><tr><td>Courrier externe sortant : rédaction → expédition</td><td>${dlTxt(s.dSort)}</td></tr><tr><td>Documents sortants du Secrétariat : création → archivage</td><td>${dlTxt(s.dDoc)}</td></tr></table>`;
}
/* ── annuaire des contacts externes ── */
function contactForm(){const c=ST.id?L.contacts().find(x=>x.id===ST.id):{};if(ST.id&&!c)return'';
  const f=(id,l,v,t)=>`<label>${l}</label><input id=cx_${id} value="${Es(v)}" ${t||''}>`;
  return`<div class=card style="border:1px dashed #888"><h4>${ST.id?'Modifier le contact':'Nouveau contact externe'}</h4>${f('inst','Nom de l’institution *',c.institution)}${f('nom','Nom du correspondant *',c.nom)}${f('fn','Fonction',c.fonction)}${f('adr','Adresse',c.adresse)}${f('tel','Téléphone',c.tel,'type=tel')}${f('mail','Adresse électronique',c.email,'type=email')}${f('pays','Pays',c.pays||'RD Congo')}
  <label>Catégorie</label><select id=cx_cat>${CATS.map(x=>`<option ${c.categorie===x?'selected':''}>${x}</option>`).join('')}</select><label>Observations</label><textarea id=cx_obs rows=2>${Es(c.obs)}</textarea>
  <div class=row><button class=pri onclick="GCEX.saveContact()">💾 Enregistrer</button><button onclick="GCEX.close()">Annuler</button></div></div>`}
function contactsCard(){
  return`<h4 style="margin:14px 0 6px">📇 Annuaire des contacts externes</h4>${isW()?'<button onclick="GCEX.open(\'contact\')">+ Nouveau contact</button>':''}${ST.panel==='contact'?contactForm():''}`+
  (L.contacts().length?`<div class=tw><table><tr><th>Institution</th><th>Correspondant</th><th>Fonction</th><th>Téléphone</th><th>E-mail</th><th>Pays</th><th>Catégorie</th><th></th></tr>${L.contacts().map(c=>`<tr${c.inactif?' style="opacity:.5"':''}><td>${Es(c.institution)}</td><td>${Es(c.nom)}</td><td>${Es(c.fonction)}</td><td>${Es(c.tel)}</td><td>${Es(c.email)}</td><td>${Es(c.pays)}</td><td>${Es(c.categorie)}${c.inactif?' (désactivé)':''}</td><td>${isW()?`<button onclick="GCEX.open('contact','${Es(c.id)}')">✏️</button> <button onclick="GCEX.delContact('${Es(c.id)}')">🗑️</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun contact externe enregistré.</p>');
}
/* ── courrier externe : formulaire, circuit, liste ── */
function courrierForm(){
  const cs=L.contacts().filter(c=>!c.inactif);
  return`<div class=card style="border:1px dashed #888"><h4>Enregistrer un courrier externe</h4>
  <label>Type</label><select id=cx_sens><option>Entrant</option><option>Sortant</option></select>
  <label>Contact externe (annuaire) *</label><select id=cx_ct><option value="">— Choisir —</option>${cs.map(c=>`<option value="${Es(c.id)}">${Es(c.institution)} — ${Es(c.nom)}${c.fonction?' ('+Es(c.fonction)+')':''}</option>`).join('')}</select>
  ${cs.length?'':'<p class=err>Ajoutez d’abord un contact dans l’annuaire externe.</p>'}
  <label>Référence (laisser vide pour numérotation automatique)</label><input id=cx_ref><label>Date du courrier *</label><input id=cx_date type=date value="${today()}">
  <label>Objet *</label><input id=cx_obj><label>Priorité</label><select id=cx_pri><option>Normale</option><option>Urgente</option></select>
  <label>Niveau de confidentialité</label><select id=cx_conf><option>Normal</option><option>Confidentiel</option></select>
  <label>Observations</label><textarea id=cx_obs rows=2></textarea><label>Pièces jointes (numérisation)</label>${attUI()}
  <div class=row><button class=pri onclick="GCEX.saveCourrier()">💾 Enregistrer</button><button onclick="GCEX.close()">Annuler</button></div></div>`}
function actions(o){const b=(a,l)=>`<button onclick="GCEX.act('${Es(o.id)}','${a}')">${l}</button>`;const w=isW(),v=isV();let r='';
  if(o.sens==='Sortant'){
    if(o.st==='Brouillon'){r+=(v?b('valider','✅ Valider')+b('rejeter','⛔ Rejeter'):'<small class=mut>En attente de validation</small>')}
    if(o.st==='Validé'&&w)r+=b('expedier','📤 Enregistrer l’expédition');
    if(o.st==='Expédié'&&w)r+=b('archiver','🗄️ Archiver');
  }else{
    if(o.st==='Reçu'&&w)r+=b('orienter','🧭 Orienter')+b('accuse','🧾 Accusé de réception');
    if(o.st==='Transmis'&&w)r+=b('traitement','▶️ Prendre en charge');
    if(o.st==='En traitement'&&w)r+=b('traite','✔️ Marquer traité');
    if(o.st==='Traité'&&w)r+=b('archiver','🗄️ Archiver');
    if(o.st!=='Reçu'&&w)r+=b('accuse','🧾 Accusé');
  }return r}
const pjx=a=>(a||[]).map(x=>`<a class=chip download="${Es(x.n)}" href="${SU(x.d)}">📎 ${Es(x.n)}</a>`).join('');
function filtered(){const f=ST.f;return L.cx().filter(x=>(!f.sens||x.sens===f.sens)&&(!f.st||x.st===f.st)&&(!f.pri||x.pri===f.pri)&&(!f.from||x.date>=f.from)&&(!f.to||x.date<=f.to)).slice().reverse()}
function listCard(){const R=filtered(),f=ST.f,sel=(id,v,opts)=>`<select id=cx_f${id} onchange="GCEX.filter()"><option value="">${id==='sens'?'Tous types':id==='st'?'Tous statuts':'Toutes priorités'}</option>${opts.map(x=>`<option ${v===x?'selected':''}>${x}</option>`).join('')}</select>`;
  const sts=['Brouillon','Validé','Expédié','Reçu','Transmis','En traitement','Traité','Archivé','Rejeté'];
  return`<h4 style="margin:14px 0 6px">📨 Courrier externe (entrant / sortant)</h4><div class=row style="flex-wrap:wrap;gap:6px">${isW()?'<button class=pri onclick="GCEX.open(\'courrier\')">+ Enregistrer un courrier externe</button>':''}<button onclick="GCEX.register()">🖨️ Registre du courrier</button></div>
  <div class=row style="flex-wrap:wrap;gap:6px;margin:6px 0">${sel('sens',f.sens,['Entrant','Sortant'])}${sel('st',f.st,sts)}${sel('pri',f.pri,['Normale','Urgente'])}<label>Du</label><input type=date id=cx_ffrom value="${f.from}" onchange="GCEX.filter()"><label>Au</label><input type=date id=cx_fto value="${f.to}" onchange="GCEX.filter()"></div>
  ${ST.panel==='courrier'?courrierForm():''}
  ${R.length?`<div class=tw><table><tr><th>Réf.</th><th>Type</th><th>Date</th><th>Contact</th><th>Objet</th><th>Priorité</th><th>Statut</th><th>Actions</th></tr>${R.map(o=>`<tr><td>${Es(o.ref)}</td><td>${Es(o.sens)}</td><td>${fd(o.date)}</td><td>${Es((o.ci||{}).institution)}<br><small>${Es((o.ci||{}).nom)}</small></td><td>${Es(o.objet)}${o.conf==='Confidentiel'?' 🔒':''}<br>${pjx(o.att)}${o.orient?'<br><small class=mut>Orienté vers : '+Es(o.orient)+'</small>':''}</td><td>${o.pri==='Urgente'?'<b style="color:#c0392b">Urgente</b>':'Normale'}</td><td><b>${Es(o.st)}</b><details><summary><small>historique</small></summary>${(o.h||[]).map(e=>`<small>${fd(e.d)} ${Es(e.t||'')} — ${Es(e.s)} (${Es(e.par)})${e.note?' : '+Es(e.note):''}</small>`).join('<br>')}</details></td><td>${actions(o)}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun courrier externe pour ces filtres.</p>'}`;
}
/* ── bordereaux d'expédition ── */
function inBd(src,id){return L.bd().some(b=>b.st!=='Annulé'&&b.items.some(i=>i.src===src&&i.id===id))}
function eligible(){const a=L.cx().filter(o=>o.sens==='Sortant'&&['Expédié','Archivé'].includes(o.st)&&!inBd('ext',o.id)).map(o=>({src:'ext',id:o.id,ref:o.ref,objet:o.objet,dest:((o.ci||{}).institution||'')+' — '+((o.ci||{}).nom||''),date:o.dateOp||o.date}));
  const b=(db.docs||[]).filter(d=>mine(d)&&d.sens==='Sortant'&&d.st==='Archivé'&&!inBd('doc',d.id)).map(d=>({src:'doc',id:d.id,ref:d.ref,objet:d.objet,dest:d.destE||d.mb||'',date:d.da||(d.archive&&d.archive.date)||d.date}));return a.concat(b)}
function bdForm(){const E_=eligible();return`<div class=card style="border:1px dashed #888"><h4>Nouveau bordereau d’expédition</h4>${E_.length?`<p class=mut>Cochez les courriers sortants expédiés à inclure (un courrier ne peut figurer que sur un seul bordereau).</p>${E_.map((i,k)=>`<label class=ck><input type=checkbox class=cx_bi value="${k}"> ${Es(i.ref)} — ${Es(i.objet)} → ${Es(i.dest)} (${fd(i.date)})</label>`).join('<br>')}<label>Remis à / transporteur</label><input id=cx_bdw><label>Observations</label><input id=cx_bdn><div class=row><button class=pri onclick="GCEX.saveBd()">📦 Créer le bordereau</button><button onclick="GCEX.close()">Annuler</button></div>`:'<p class=mut>Aucun courrier sortant expédié en attente de bordereau.</p><button onclick="GCEX.close()">Fermer</button>'}</div>`}
function bdCard(){const B=L.bd().slice().reverse();
  return`<h4 style="margin:14px 0 6px">📦 Bordereaux d’expédition</h4>${isW()?'<button onclick="GCEX.open(\'bordereau\')">+ Nouveau bordereau</button>':''}${ST.panel==='bordereau'?bdForm():''}`+
  (B.length?`<div class=tw><table><tr><th>N°</th><th>Date</th><th>Courriers</th><th>Remis à</th><th>Statut</th><th></th></tr>${B.map(b=>`<tr><td>${Es(b.num)}</td><td>${fd(b.date)}</td><td>${(b.items||[]).length}</td><td>${Es(b.remis)}</td><td>${Es(b.st)}${b.motif?' — '+Es(b.motif):''}</td><td><button onclick="GCEX.printBd('${Es(b.id)}')">🖨️</button>${isW()&&b.st!=='Annulé'?` <button onclick="GCEX.cancelBd('${Es(b.id)}')">Annuler</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun bordereau.</p>');
}
function card(){return`<div class=card id=cex_card><h3>📬 Courrier externe, contacts, bordereaux et délais</h3><p class=mut style="margin:2px 0 8px">Église : <b>${Es(curEgl())}</b> — module additionnel du Secrétariat ; le circuit des documents existants n’est pas modifié.</p><h4 style="margin:6px 0">📊 Tableau de bord du courrier</h4>${dash()}${listCard()}${contactsCard()}${bdCard()}</div>`}
const rerender=()=>{try{go('secretariat')}catch(e){}};
const need=(c,m)=>{if(!c){alert(m||'⛔ Action non autorisée.');return false}return true};
const printHead=t=>`<div style="text-align:center"><b>Mission Évangélique des Adventistes du 7ème Jours</b><br>Église Locale de ${Es(curEgl())}<h2 style="margin:8px 0">${t}</h2></div>`;
const tbl2=(h,rows)=>`<table style="width:100%;border-collapse:collapse"><tr>${h.map(x=>`<th style="border:1px solid #888;padding:4px;background:#eee">${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td style="border:1px solid #888;padding:4px">${x}</td>`).join('')}</tr>`).join('')}</table>`;
window.GCEX={
  open:(p,id)=>{if(!need(isW(),'⛔ Réservé au secrétariat.'))return;ST.panel=p;ST.id=id||null;if(p==='courrier')att=[];rerender()},
  close:()=>{ST.panel=null;ST.id=null;rerender()},
  filter:()=>{ST.f={sens:($_('cx_fsens')||{}).value||'',st:($_('cx_fst')||{}).value||'',pri:($_('cx_fpri')||{}).value||'',from:($_('cx_ffrom')||{}).value||'',to:($_('cx_fto')||{}).value||''};rerender()},
  saveContact:()=>{if(!need(isW()))return;const g=k=>(($_('cx_'+k)||{}).value||'').trim();const o={institution:g('inst'),nom:g('nom'),fonction:g('fn'),adresse:g('adr'),tel:g('tel'),email:g('mail'),pays:g('pays'),categorie:g('cat'),obs:g('obs')};
    if(!o.institution||!o.nom)return alert('Le nom de l’institution et celui du correspondant sont obligatoires.');
    if(o.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email))return alert('Adresse électronique invalide.');
    const ex=ST.id?arr('contactsExt').find(x=>x.id===ST.id):null;
    if(!ex&&L.contacts().some(c=>c.institution.toLowerCase()===o.institution.toLowerCase()&&c.nom.toLowerCase()===o.nom.toLowerCase()))return alert('Ce contact existe déjà dans l’annuaire.');
    if(ex)Object.assign(ex,o,{maj:today()});else arr('contactsExt').push(Object.assign({id:uid(),egl:curEgl(),ts:Date.now(),par:me.nom},o));
    log((ex?'Contact externe modifié : ':'Contact externe créé : ')+o.institution+' — '+o.nom);save();ST.panel=null;ST.id=null;rerender()},
  delContact:id=>{if(!need(isW()))return;const c=arr('contactsExt').find(x=>x.id===id);if(!c)return;
    if(arr('courrierExt').some(x=>x.contact===id)){if(!confirm('Ce contact est utilisé par des courriers : il sera DÉSACTIVÉ (conservé pour l’historique). Continuer ?'))return;c.inactif=true;log('Contact externe désactivé : '+c.institution)}
    else{if(!confirm('Supprimer définitivement ce contact ?'))return;db.contactsExt=db.contactsExt.filter(x=>x.id!==id);log('Contact externe supprimé : '+c.institution)}save();rerender()},
  saveCourrier:()=>{if(!need(isW()))return;if(window.__cexBusy)return;const g=k=>(($_('cx_'+k)||{}).value||'').trim();
    const c=arr('contactsExt').find(x=>x.id===g('ct')&&mine(x)&&!x.inactif);if(!c)return alert('Choisissez un contact dans l’annuaire externe.');if(!g('obj'))return alert('L’objet est obligatoire.');if(!g('date'))return alert('La date du courrier est obligatoire.');
    const sens=g('sens'),ref=g('ref')||nref(sens==='Entrant'?'CEE':'CES',arr('courrierExt'));
    if(arr('courrierExt').some(x=>mine(x)&&x.ref===ref))return alert('Cette référence existe déjà.');
    window.__cexBusy=1;try{const o={id:uid(),ref,egl:curEgl(),sens,contact:c.id,ci:{institution:c.institution,nom:c.nom,fonction:c.fonction},objet:g('obj'),date:g('date'),pri:g('pri'),conf:g('conf'),obs:g('obs'),att:[...att],ts:Date.now(),par:me.nom,h:[]};
      hist(o,sens==='Entrant'?'Reçu':'Brouillon');if(sens==='Entrant')o.dateOp=g('date');arr('courrierExt').push(o);log('Courrier externe '+sens.toLowerCase()+' enregistré : '+ref+' — '+o.objet);save()}finally{setTimeout(()=>{window.__cexBusy=0},600)}
    att=[];ST.panel=null;rerender()},
  act:(id,a)=>{const o=arr('courrierExt').find(x=>x.id===id&&mine(x));if(!o)return;
    const ok_=()=>{save();rerender()};
    if(a==='valider'){if(!need(isV(),'⛔ Seul le pasteur / validateur peut valider.')||o.st!=='Brouillon')return;hist(o,'Validé');o.pas=me.nom;log('Courrier externe validé : '+o.ref);return ok_()}
    if(a==='rejeter'){if(!need(isV(),'⛔ Seul le pasteur / validateur peut rejeter.')||o.st!=='Brouillon')return;askInput('Motif du rejet','Observation obligatoire','',n=>{if(!n)return alert('Motif obligatoire.');hist(o,'Rejeté',n);log('Courrier externe rejeté : '+o.ref);ok_()});return}
    if(!need(isW(),'⛔ Réservé au secrétariat.'))return;
    if(a==='expedier'){if(o.st!=='Validé')return;askInput('Preuve d’expédition','Mode et référence de preuve (ex. remise en mains propres, n° de suivi, accusé signé)','',n=>{if(!n)return alert('La preuve ou le mode d’expédition est obligatoire.');o.dateOp=today();o.preuve=n;hist(o,'Expédié',n);log('Courrier externe expédié : '+o.ref);ok_()});return}
    if(a==='orienter'){if(o.st!=='Reçu')return;askInput('Orienter le courrier','Fonction destinataire : '+FUNC.join(', '),'Président',n=>{if(!FUNC.some(x=>x.toLowerCase()===String(n).trim().toLowerCase()))return alert('Choisissez parmi : '+FUNC.join(', '));o.orient=FUNC.find(x=>x.toLowerCase()===String(n).trim().toLowerCase());hist(o,'Transmis','vers '+o.orient);log('Courrier externe orienté ('+o.orient+') : '+o.ref);ok_()});return}
    if(a==='traitement'){if(o.st!=='Transmis')return;hist(o,'En traitement');return ok_()}
    if(a==='traite'){if(o.st!=='En traitement')return;askInput('Clôture du traitement','Résultat / observation','',n=>{hist(o,'Traité',n||'');log('Courrier externe traité : '+o.ref);ok_()});return}
    if(a==='archiver'){if(!['Traité','Expédié'].includes(o.st))return;hist(o,'Archivé');log('Courrier externe archivé : '+o.ref);return ok_()}
    if(a==='accuse'){const c=o;printDoc(printHead('ACCUSÉ DE RÉCEPTION')+`<p>Nous accusons réception de votre courrier :</p>${tbl2(['Référence','Date du courrier','Expéditeur','Objet','Reçu le'],[[Es(c.ref),fd(c.date),Es((c.ci||{}).institution)+' — '+Es((c.ci||{}).nom),Es(c.objet),fd(firstDate(c,'Reçu')||c.date)]])}<p style="margin-top:40px">Fait à ${Es(curEgl())}, le ${fd(today())}<br>Le secrétariat : ${Es(me.nom)}<br><br>Signature : ______________________</p>`);log('Accusé de réception imprimé : '+o.ref)}
  },
  register:()=>{const R=filtered();const docs=(db.docs||[]).filter(mine);
    printDoc(printHead('REGISTRE DU COURRIER')+`<p>Édité le ${fd(today())} par ${Es(me.nom)} — ${R.length} courrier(s) externe(s) selon les filtres affichés ; ${docs.length} document(s) du Secrétariat.</p><h3>Courrier externe</h3>`+tbl2(['Réf.','Type','Date','Contact','Objet','Priorité','Statut'],R.map(o=>[Es(o.ref),Es(o.sens),fd(o.date),Es((o.ci||{}).institution),Es(o.objet),Es(o.pri),Es(o.st)]))+'<h3>Documents du Secrétariat</h3>'+tbl2(['Réf.','Type','Sens','Date','Objet','Statut'],docs.map(d=>[Es(d.ref),Es(d.type),Es(d.sens),fd(d.date),Es(d.objet),Es(d.st)])));log('Registre du courrier imprimé')},
  saveBd:()=>{if(!need(isW()))return;if(window.__cexBusy)return;const E_=eligible();const ch=[...document.querySelectorAll('.cx_bi:checked')].map(x=>E_[+x.value]).filter(Boolean);if(!ch.length)return alert('Cochez au moins un courrier.');
    window.__cexBusy=1;try{const num=nref('BE',arr('bordereaux'));const b={id:uid(),num,egl:curEgl(),date:today(),par:me.nom,remis:(($_('cx_bdw')||{}).value||'').trim(),note:(($_('cx_bdn')||{}).value||'').trim(),st:'Émis',items:ch.map(i=>({src:i.src,id:i.id,ref:i.ref,objet:i.objet,dest:i.dest}))};arr('bordereaux').push(b);log('Bordereau d’expédition créé : '+num+' ('+b.items.length+' courrier(s))');save();ST.panel=null;rerender()}finally{setTimeout(()=>{window.__cexBusy=0},600)}},
  cancelBd:id=>{if(!need(isW()))return;const b=arr('bordereaux').find(x=>x.id===id&&mine(x));if(!b||b.st==='Annulé')return;askInput('Annulation du bordereau','Motif obligatoire (les courriers redeviennent disponibles)','',n=>{if(!n)return alert('Motif obligatoire.');b.st='Annulé';b.motif=n;b.annulePar=me.nom;b.annuleLe=today();log('Bordereau annulé : '+b.num+' — '+n);save();rerender()})},
  printBd:id=>{const b=arr('bordereaux').find(x=>x.id===id&&mine(x));if(!b)return;
    printDoc(printHead('BORDEREAU D’EXPÉDITION N° '+Es(b.num))+`<p>Date : <b>${fd(b.date)}</b> · Établi par : ${Es(b.par)} · Remis à : <b>${Es(b.remis||'—')}</b>${b.st==='Annulé'?' · <b style="color:#c00">ANNULÉ — '+Es(b.motif)+'</b>':''}</p>`+tbl2(['N°','Référence','Objet','Destinataire','Observation'],b.items.map((i,k)=>[k+1,Es(i.ref),Es(i.objet),Es(i.dest),'']))+`<p>${Es(b.note)}</p><table style="width:100%;margin-top:40px"><tr><td style="width:33%;border:1px solid #888;height:90px;vertical-align:bottom;text-align:center"><small>Expéditeur (secrétariat)<br>Nom et signature</small></td><td style="width:33%;border:1px solid #888;vertical-align:bottom;text-align:center"><small>Transporteur / remettant<br>Nom et signature</small></td><td style="width:33%;border:1px solid #888;vertical-align:bottom;text-align:center"><small>Réception (destinataire)<br>Nom, date et signature</small></td></tr></table>`);log('Bordereau imprimé : '+b.num)},
  stats,card
};
const _vs=V.secretariat;
if(typeof _vs==='function'&&!_vs.__gcex){const w=function(){const r=_vs.apply(this,arguments);return typeof r==='string'?r+card():r};w.__gcex=1;w.__v53=_vs.__v53;V.secretariat=w}
})();
