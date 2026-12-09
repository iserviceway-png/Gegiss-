
/* =====================================================================
   GEGISS V1.25
   1. Admins : chaque onglet garde sa propre église ; création fédérations/UCO réservée
   2. Rapports Fédération/UCO : entrées USD, CDF, EUR
   3. Dossiers archivés : impression par période / sélection / nom de l'imprimeur
   4-6. Gestion des biens : onglets Audit + Archive Audit fédéral (signatures obligatoires), Consulter, impression
   7. Baptêmes : impression de la liste des baptisés avec en-tête selon la structure
   ===================================================================== */
(function(){
'use strict';
if(window.__v25)return;window.__v25=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const isIn=()=>{try{return !!me}catch(e){return false}};
const MEv=()=>{try{return me}catch(e){return null}};
const fmeOf=()=>{try{return window._fedSession&&window._fedSession.user&&window.fedRespById?fedRespById(window._fedSession.user):null}catch(e){return null}};
const today0=()=>{try{return today()}catch(e){return new Date().toISOString().slice(0,10)}};
const frDate=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(d||'—')};
function printer(){const m=MEv();if(m&&m.nom){let r='';try{r=(typeof RL!=='undefined'&&RL[m.role])||m.role||''}catch(e){r=m.role||''}return m.nom+(r?' ('+r+')':'')}
  const f=fmeOf();if(f)return f.nom+' ('+(f.fedRole||'Responsable fédéral')+' — '+(f.fed||'')+')';return 'Utilisateur non identifié'}
const stamp=()=>new Date().toLocaleDateString('fr-FR')+' à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const printBy=()=>`<p style="margin:6px 0;padding:6px 8px;border:1px solid #999;border-radius:4px"><b>Imprimé par :</b> ${E(printer())} · <b>le</b> ${E(stamp())}</p>`;
const doPrint=h=>{try{printDoc(h)}catch(e){alert('Impression impossible : '+(e&&e.message||e))}};
if(!G('v25css')){const s=document.createElement('style');s.id='v25css';s.textContent=`
.v25bar{border-left:5px solid #2e7d4f}
.v25bar .row{gap:8px;flex-wrap:wrap;justify-content:flex-start}
.v25sg{display:inline-block;margin:6px 10px 6px 0;vertical-align:top}
.v25sg canvas{display:block;border:1px dashed #667;border-radius:6px;background:#fff;touch-action:none;max-width:100%}
.v25sg.ok canvas{border:2px solid #2e7d4f}
.v25ck{margin-right:8px;transform:scale(1.3)}
.v25req{color:#b3372f}
.v25aud label{display:block;margin-top:8px}
.v25tbl{width:100%;border-collapse:collapse}.v25tbl td,.v25tbl th{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}
`;document.head.appendChild(s)}

/* ================= 1. ADMINS : église propre à chaque onglet ================= */
const assigned=()=>{const m=MEv();return(m&&m.role==='admin'&&!m.sup&&Array.isArray(m.egAssigned)&&m.egAssigned.length)?m.egAssigned:null};
const isRestricted=()=>{const m=MEv();return !!(m&&m.role==='admin'&&!m.sup&&(m.createdBy||assigned()||m.eglise))};
window.__admForce=function(v){
  const m=MEv();if(!m||m.role!=='admin'||m.sup)return undefined;
  const A=assigned();
  if(A){if(v&&A.some(e=>N(e)===N(v)))return v;return A[0]}
  if(m.eglise)return m.eglise;
  if(m.createdBy)return '— aucune église attribuée —';
  return undefined};
const canCreateFed=()=>{const m=MEv();return !!(m&&m.role==='admin'&&(m.sup||(!m.createdBy&&!m.eglise)))};
(function(){const o=window.frmFedResp;if(typeof o!=='function')return;
  window.frmFedResp=function(id){if(!canCreateFed()){alert('⛔ Seul le super administrateur (ou, en son absence, l’administrateur par défaut) peut créer ou modifier les fédérations, l’UCO et leurs responsables.');return}
    return o.apply(this,arguments)}})();
(function(){const o=window.app;if(typeof o!=='function')return;
  window.app=function(){const r=o.apply(this,arguments);try{if(isRestricted()){document.querySelectorAll('select[onchange^="setAdmEgl"] option[value=""]').forEach(x=>x.remove())}}catch(e){}return r}})();

/* ================= 2. RAPPORTS FÉDÉRATION : questions EUR ================= */
(function(){const o=window.fedQOk;if(typeof o!=='function')return;
  const w=function(k){if(k==='eur')return o.call(this,'usd');return o.apply(this,arguments)};w.__v22=o.__v22;window.fedQOk=w})();

/* ================= Nom de l'imprimeur dans le pied de page ================= */
(function(){const o=window.rptPrepare;if(typeof o!=='function')return;
  window.rptPrepare=function(h){let r=o.apply(this,arguments);try{if(!/Imprimé le [^<]* par /.test(r)){const p=printer();if(p&&p!=='Utilisateur non identifié')r=r.replace(/(Imprimé le [^<]*?)(<\/span>)/,'$1 par '+E(p)+'$2')}}catch(e){}return r}})();

/* ================= 3. DOSSIERS ARCHIVÉS : impression ================= */
window.__v25sel=false;
const arList=k=>{let L=[];try{L=own(k==='T'?db.sorties:db.docs)}catch(e){L=k==='T'?db.sorties:db.docs}return(L||[]).filter(x=>['Archivée','Archivé'].includes(x.st))};
const arDate=(k,x)=>String((k==='T'?(x.dv||x.date):(x.dv||x.date))||'').slice(0,10);
function decorateAr(k){
  const box=G('al2');if(!box)return;
  box.querySelectorAll('.card').forEach(c=>{
    const b=c.querySelector('button[onclick^="pr("],button[onclick^="prT("]');if(!b)return;
    const m=String(b.getAttribute('onclick')).match(/\('([^']+)'\)/);if(!m)return;
    c.setAttribute('data-aid',m[1]);
    if(window.__v25sel&&!c.querySelector('.v25ck')){const cb=document.createElement('input');cb.type='checkbox';cb.className='v25ck';cb.value=m[1];cb.onchange=cnt;c.insertBefore(cb,c.firstChild)}
  });cnt()}
function cnt(){const n=document.querySelectorAll('#al2 .v25ck:checked').length;const s=G('v25cnt');if(s)s.textContent=n}
(function(){const o=window.ar;if(typeof o!=='function')return;window.ar=function(k){const r=o.apply(this,arguments);try{decorateAr(k)}catch(e){}return r}})();
function arTools(k){return `<div class="card v25bar" id=v25at><h3>🖨 Impression des dossiers archivés</h3>
<div class=row><label>Du <input type=date id=v25pf></label><label>Au <input type=date id=v25pt value="${today0()}"></label><button class=pri onclick="v25ArPrint('${k}','period')">🖨 Imprimer par période</button><button onclick="v25ArSel('${k}')" id=v25selb>☑️ Sélectionner dossiers à imprimer</button></div>
<div class=row id=v25selbar style="display:none;margin-top:8px"><label><input type=checkbox onchange="v25ArAll(this.checked)"> Tout sélectionner</label><button class=pri onclick="v25ArPrint('${k}','sel')">🖨 Imprimer la sélection (<span id=v25cnt>0</span>)</button><button onclick="v25ArSel('${k}')">Annuler la sélection</button></div>
<p class=mut><small>Le nom de la personne qui imprime (${E(printer())}) est inscrit sur chaque impression.</small></p></div>`}
['archives','archT'].forEach(n=>{const o=V[n];if(typeof o!=='function')return;const k=n==='archT'?'T':'D';
  V[n]=function(){window.__v25sel=false;const h=o.apply(this,arguments);return h.replace('<div id=al2></div>',arTools(k)+'<div id=al2></div>')}});
window.v25ArSel=function(k){window.__v25sel=!window.__v25sel;const b=G('v25selbar');if(b)b.style.display=window.__v25sel?'flex':'none';
  if(!window.__v25sel)document.querySelectorAll('#al2 .v25ck').forEach(x=>x.remove());try{window.ar(k)}catch(e){}};
window.v25ArAll=function(on){document.querySelectorAll('#al2 .v25ck').forEach(x=>x.checked=!!on);cnt()};
window.v25ArPrint=function(k,mode){
  let L=arList(k),title,sub;
  if(mode==='sel'){const ids=[...document.querySelectorAll('#al2 .v25ck:checked')].map(x=>x.value);if(!ids.length)return alert('Cochez au moins un dossier à imprimer.');L=L.filter(x=>ids.includes(x.id));sub='Dossiers sélectionnés : '+L.length}
  else{const a=(G('v25pf')||{}).value||'',b=(G('v25pt')||{}).value||'';if(!a||!b)return alert('Choisissez la période : dates « Du » et « Au ».');if(a>b)return alert('La date « Du » doit être antérieure à la date « Au ».');
    L=L.filter(x=>{const d=arDate(k,x);return d&&d>=a&&d<=b});sub='Période : du '+frDate(a)+' au '+frDate(b)+' — '+L.length+' dossier(s)'}
  if(!L.length)return alert('Aucun dossier archivé pour cette sélection / période.');
  title=k==='T'?'Archives trésorerie':'Archives du secrétariat';
  const rows=k==='T'?L.map(o=>`<tr><td>${E(o.ref)}<td>${E(o.benef)}<td>${E(o.dept||'—')}<td>${E(o.montant)} ${E(o.dev)}<td>${E(o.cat||'—')}<td>${E(frDate(arDate(k,o)))}`).join('')
    :L.map(d=>`<tr><td>${E(d.ref)}<td>${E(d.objet)}<td>${E(d.type||'')} ${E(d.sens||'')}<td>${E(d.sec||'—')}<td>${E(d.pas||'—')}<td>${E(d.act||'—')}<td>${E(frDate(d.dv||d.date))}`).join('');
  const head=k==='T'?'<tr><th>Réf.<th>Bénéficiaire<th>Fédération bénéficiaire<th>Montant<th>Rubrique<th>Date':'<tr><th>Réf.<th>Objet<th>Type / sens<th>Secrétaire<th>Pasteur<th>Action du Pasteur<th>Validation';
  let eg='';try{eg=curEgl()||''}catch(e){}
  doPrint(`<h3>${E(title)}${eg?' — '+E(eg):''}</h3><p>${E(sub)}</p>${printBy()}<table class=v25tbl><thead>${head}</thead><tbody>${rows}</tbody></table>`)};

/* ================= 7. BAPTÊMES : liste imprimable ================= */
function orgLines(code,typ,nom){
  const c=String(code||'').trim();const base='Mission Évangélique des Adventistes du Septième Jours';
  let t=typ&&typ!=='auto'?typ:(c==='ACO'||/^association/i.test(c)?'association':(c==='MIKIN'||/^mission/i.test(c)?'mission':'federation'));
  let n=String(nom||'').trim();
  if(t==='association'){return [base,n?(/^association/i.test(n)?n:'Association '+n):(c==='ACO'?'Association du Congo Ouest':(/^association/i.test(c)?c:(c&&c!=='ALL'?'Association '+c:'Association du Congo Ouest')))]}
  if(t==='mission'){const nm=n||(c==='MIKIN'?'Kinshasa':c.replace(/^mission\s*(de\s*)?/i,''));return [base,'Mission de '+nm.replace(/^mission\s*(de\s*)?/i,'')]}
  return [base]}
window.v25OrgLines=orgLines;
function bapList(code,from,to){
  let ch=[];try{ch=(window.v26Scope||window.fedChurches)(code)||[]}catch(e){}
  const has=n=>ch.some(c=>N(c)===N(n));
  return(db.bapteme||[]).filter(b=>has(b.egl||b.eglise)&&(!from||!b.date||b.date>=from)&&(!to||!b.date||b.date<=to)).slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')))}
function bapTable(code,from,to){
  const L=bapList(code,from,to);
  return {L,html:L.length?`<table class=v25tbl><thead><tr><th>N°<th>Nom du baptisé<th>Date de baptême<th>Église<th>Pasteur</tr></thead><tbody>${L.map((b,i)=>`<tr><td>${i+1}<td>${E(b.nom||'—')}<td>${E(frDate(b.date))}<td>${E(b.egl||b.eglise||'—')}<td>${E(b.pasteur||'—')}`).join('')}</tbody></table>`:'<p class=mut>Aucun baptisé pour cette période.</p>'}}
function selFeds(){const v=(G('qfed')||{}).value||(window._fedSession&&window._fedSession.fed)||'ACO';return v==='ACOMIKIN'?['ACO','MIKIN']:v==='ALL'?window.fedAllCodes():[v]}
window.v25BapPreview=function(){
  const codes=selFeds(),from=(G('qfrom')||{}).value||'',to=(G('qto')||{}).value||today0();
  const old=G('v25bap');if(old)old.remove();
  const o=document.createElement('div');o.id='v25bap';o.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';
  o.innerHTML=`<div class=card style="width:min(820px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)"><div class=row><h3 style="margin:0">✝️ Liste des baptisés — aperçu</h3><button onclick="G25('v25bap')">Fermer ✕</button></div>
  <div class=row style="justify-content:flex-start;gap:8px"><label>Du <input type=date id=v25bf value="${E(from)}" onchange="v25BapRender()"></label><label>Au <input type=date id=v25bt value="${E(to)}" onchange="v25BapRender()"></label>
  <label>Structure <select id=v25bty onchange="v25BapRender()"><option value=auto>Automatique</option><option value=federation>Fédération</option><option value=mission>Mission</option><option value=association>Association</option></select></label>
  <label>Nom <input id=v25bnm placeholder="ex. Kinshasa / Kasaï Central" oninput="v25BapRender()"></label></div>
  <div id=v25bbody></div><div class=row><button class=pri onclick="v25BapPrint()">🖨 Imprimer</button></div></div>`;
  document.body.appendChild(o);window.__v25codes=codes;window.v25BapRender()};
window.G25=id=>{const x=G(id);if(x)x.remove()};
function bapDoc(){
  const from=(G('v25bf')||{}).value||'',to=(G('v25bt')||{}).value||'',typ=(G('v25bty')||{}).value||'auto',nm=(G('v25bnm')||{}).value||'';
  let total=0;
  const parts=(window.__v25codes||[]).map((c,i,a)=>{const t=bapTable(c,from,to);total+=t.L.length;
    const org=orgLines(c,typ,a.length>1?'':nm).map(x=>'<b>'+E(x)+'</b>').join('<br>');
    let head='';try{head=window.rptHead({org})}catch(e){head=`<div style="text-align:center">${org}</div>`}
    return `<div style="${i?'page-break-before:always;margin-top:18px':''}">${head}<h3 style="text-align:center">Liste des baptisés${a.length>1?' — '+E(c):''}</h3><p style="text-align:center">Période : du <b>${E(frDate(from))}</b> au <b>${E(frDate(to))}</b> — <b>${t.L.length}</b> baptisé(s)</p>${t.html}</div>`});
  return {html:parts.join(''),total}}
window.v25BapRender=function(){const b=G('v25bbody');if(b)b.innerHTML=bapDoc().html};
window.v25BapPrint=function(){const d=bapDoc();if(!d.total)return alert('Aucun baptisé à imprimer pour cette période.');doPrint(d.html+printBy())};
function injectBap(){
  const t=document.querySelector('.fed-report-tools');
  if(t&&!G('v25bapBtn')){const b=document.createElement('button');b.id='v25bapBtn';b.type='button';b.className='ok';b.textContent='🖨 Imprimer liste des baptisés';b.onclick=window.v25BapPreview;t.appendChild(b)}
  const out=G('fedOut');
  if(out){out.querySelectorAll('h4').forEach(h=>{if(/Baptisés/.test(h.textContent)&&!h.parentNode.querySelector('.v25bapIn')){const b=document.createElement('button');b.type='button';b.className='v25bapIn';b.textContent='🖨 Imprimer liste des baptisés';b.onclick=window.v25BapPreview;h.insertAdjacentElement('afterend',b)}})}
}

/* ================= 4-6. GESTION DES BIENS : AUDIT FÉDÉRAL ================= */
const AUD=()=>{db.auditsFed=Array.isArray(db.auditsFed)?db.auditsFed:[];return db.auditsFed};
const fedOfEgl=n=>{try{return fedOfChurch(n)||''}catch(e){return ''}};
const respBiensOf=egl=>{try{return(db.users||[]).filter(u=>!u.sup&&(u.respBiens||/bien/i.test(u.dept||''))&&(!u.eglise||N(u.eglise)===N(egl))).map(u=>u.nom)}catch(e){return[]}};
const SIGS=[['respFed','Responsable fédéral'],['respBiens','Responsable Gestion des Biens'],['approuve','Approuvé par'],['valide','Validé par']];
function sigPad(id,label){return `<div class=v25sg id="w_${id}"><b>${E(label)} <span class=v25req>*</span></b><canvas id="${id}" class=v25cv width=300 height=110></canvas><button type=button onclick="v25SigClr('${id}')">Effacer</button></div>`}
window.v25SigClr=function(id){const c=G(id);if(!c)return;c.getContext('2d').clearRect(0,0,c.width,c.height);c.dataset.drawn='';const w=G('w_'+id);if(w)w.classList.remove('ok')};
(function(){let cv=null;
  const pos=(e,c)=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  document.addEventListener('pointerdown',e=>{const c=e.target;if(!c||!c.classList||!c.classList.contains('v25cv'))return;e.preventDefault();cv=c;try{c.setPointerCapture(e.pointerId)}catch(x){}
    const x=c.getContext('2d');x.lineWidth=2.2;x.lineCap='round';x.strokeStyle='#111';const p=pos(e,c);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0]+.1,p[1]+.1);x.stroke()});
  document.addEventListener('pointermove',e=>{if(!cv)return;e.preventDefault();const x=cv.getContext('2d'),p=pos(e,cv);x.lineTo(p[0],p[1]);x.stroke();cv.dataset.drawn='1'});
  const end=()=>{if(cv){cv.dataset.drawn='1';const w=G('w_'+cv.id);if(w)w.classList.add('ok')}cv=null};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
function audCtx(){return window._fedSession&&window._fedSession.fed&&!isIn()?'fed':'church'}
function auditForm(ctx){
  const f=fmeOf();let fed='',churches=[],eg='';
  if(ctx==='fed'){fed=(window._fedSession&&window._fedSession.fed)||'';try{churches=fedChurches(fed)||[]}catch(e){}}
  else{try{eg=curEgl()||''}catch(e){}fed=fedOfEgl(eg)}
  const rb=respBiensOf(eg||churches[0]||'')[0]||'';
  return `<div class="card v25aud" id=v25audForm><h3>🔍 Gestion des biens et Audit fédéral</h3><p class=mut>Tous les champs marqués <span class=v25req>*</span> sont obligatoires. <b>Sans les quatre signatures manuscrites, l’opération est impossible.</b> Une fois validé, l’audit est archivé dans « Archive Audit fédéral ».</p>
  <label>Fédération <span class=v25req>*</span></label><input id=ad_fed value="${E(fed)}" ${ctx==='church'&&fed?'readonly':''}>
  <label>Nom du Responsable fédéral <span class=v25req>*</span></label><input id=ad_rf value="${E(ctx==='fed'&&f?f.nom:'')}">
  <label>Noms des accompagnateurs (si plusieurs, séparés par une virgule)</label><textarea id=ad_acc rows=2></textarea>
  <label>Église <span class=v25req>*</span></label>${ctx==='fed'?`<select id=ad_eg onchange="v25AudEg(this.value)"><option value="">-- Choisir --</option>${churches.map(c=>`<option>${E(c)}</option>`).join('')}</select>`:`<input id=ad_eg value="${E(eg)}" readonly>`}
  <label>Responsable du département Gestion des Biens <span class=v25req>*</span></label><input id=ad_rb value="${E(rb)}">
  <div class=row style="justify-content:flex-start;gap:12px"><div><label>Date de l’audit <span class=v25req>*</span></label><input id=ad_date type=date value="${today0()}"></div><div><label>Heure de début <span class=v25req>*</span></label><input id=ad_h1 type=time></div><div><label>Heure de fin <span class=v25req>*</span></label><input id=ad_h2 type=time></div></div>
  <label>Lieu <span class=v25req>*</span></label><input id=ad_lieu value="${E(eg)}">
  <div class=row style="justify-content:flex-start;gap:12px"><div><label>Approuvé par <span class=v25req>*</span></label><input id=ad_app></div><div><label>Validé par <span class=v25req>*</span></label><input id=ad_val></div></div>
  <h4>✍️ Signatures manuscrites (obligatoires)</h4><div>${SIGS.map(([k,l])=>sigPad('sg_'+k,l)).join('')}</div>
  <p id=ad_err class=err></p><div class=row><button class=pri onclick="v25AudSave('${ctx}')">✅ Valider et archiver l’audit</button></div></div>`}
window.v25AudEg=function(v){const i=G('ad_rb');if(i&&!i.value)i.value=respBiensOf(v)[0]||'';const l=G('ad_lieu');if(l&&!l.value)l.value=v};
window.v25AudSave=function(ctx){
  const g=i=>((G(i)||{}).value||'').trim(),er=G('ad_err'),bad=m=>{if(er)er.textContent='⚠ '+m;alert(m)};
  const o={fed:g('ad_fed'),respFed:g('ad_rf'),accomp:g('ad_acc'),egl:g('ad_eg'),respBiens:g('ad_rb'),date:g('ad_date'),hDeb:g('ad_h1'),hFin:g('ad_h2'),lieu:g('ad_lieu'),approuve:g('ad_app'),valide:g('ad_val')};
  const req=[['fed','Fédération'],['respFed','Nom du Responsable fédéral'],['egl','Église'],['respBiens','Responsable du département Gestion des Biens'],['date','Date de l’audit'],['hDeb','Heure de début'],['hFin','Heure de fin'],['lieu','Lieu'],['approuve','Approuvé par'],['valide','Validé par']];
  for(const [k,l] of req){if(!o[k])return bad('Champ obligatoire manquant : '+l+'.')}
  if(o.hFin<=o.hDeb)return bad('L’heure de fin doit être postérieure à l’heure de début.');
  const sigs={};
  for(const [k,l] of SIGS){const c=G('sg_'+k);if(!c||c.dataset.drawn!=='1')return bad('Signature manuscrite obligatoire manquante : '+l+'. Sans signatures, l’audit ne peut pas être validé.');sigs[k]=c.toDataURL('image/png')}
  const m=MEv(),f=fmeOf(),by=m?m.nom:(f?f.nom:'—');
  const yr=new Date().getFullYear(),n=AUD().filter(a=>String(a.ref||'').includes('-'+yr+'-')).length+1;
  const rec={id:(typeof uid==='function'?uid():'a'+Date.now()),ref:'AUD-'+yr+'-'+String(n).padStart(3,'0'),...o,sigs,by,ctx,st:'Archivé',ts:Date.now(),archiveDate:today0(),
    hist:[{s:'Audit saisi et signé (4 signatures manuscrites)',par:by,d:new Date().toLocaleString('fr-FR')},{s:'Validé par '+o.valide+' — approuvé par '+o.approuve,par:by,d:new Date().toLocaleString('fr-FR')},{s:'Archivé dans « Archive Audit fédéral »',par:'Système',d:new Date().toLocaleString('fr-FR')}]};
  AUD().push(rec);
  try{log('Audit fédéral archivé : '+rec.ref+' — '+o.egl)}catch(e){}
  try{if(save()===false){AUD().pop();return bad('Enregistrement impossible.')}}catch(e){}
  try{toast('🗄️','Audit archivé',rec.ref+' est dans « Archive Audit fédéral ».',()=>{})}catch(e){}
  if(ctx==='fed')window.v25FedAudTab('arch');else window.bcTab('audarch')};
function audScope(ctx){
  let L=AUD();
  if(ctx==='fed'){const code=(window._fedSession&&window._fedSession.fed)||'';let ch=[];try{ch=fedChurches(code)||[]}catch(e){}
    L=L.filter(a=>(a.fed&&N(a.fed)===N(code))||ch.some(c=>N(c)===N(a.egl)))}
  else{let eg='';try{eg=curEgl()||''}catch(e){}const m=MEv();if(eg&&!(m&&m.role==='admin'&&!eg))L=L.filter(a=>N(a.egl)===N(eg))}
  return L.slice().sort((a,b)=>(b.ts||0)-(a.ts||0))}
function audArchive(ctx){
  const L=audScope(ctx);
  return `<div class="card v25bar"><h3>🗄️ Archive Audit fédéral</h3><p class=mut>${ctx==='fed'?'Historique complet des audits des églises de votre fédération.':'Audits fédéraux archivés pour cette église.'} ${L.length} audit(s).</p>
  <div class=row><label>Du <input type=date id=v25af></label><label>Au <input type=date id=v25at2 value="${today0()}"></label><button class=pri onclick="v25AudPrint('${ctx}')">🖨 Imprimer par période</button></div></div>
  ${L.length?`<div class=card><div class=tw><table class=v25tbl><tr><th>Réf.<th>Date<th>Église<th>Responsable fédéral<th>Responsable Biens<th>Approuvé / Validé<th></tr>${L.map(a=>`<tr><td><b>${E(a.ref)}</b><td>${E(frDate(a.date))} ${E(a.hDeb)}–${E(a.hFin)}<td>${E(a.egl)}<td>${E(a.respFed)}<td>${E(a.respBiens)}<td>${E(a.approuve)} / ${E(a.valide)}<td><button onclick="v25AudView('${a.id}')">👁 Consulter</button>`).join('')}</table></div></div>`:'<div class=card><p class=mut>Aucun audit archivé.</p></div>'}`}
function audDetail(a,forPrint){
  const r=(l,v)=>`<tr><th style="width:38%">${l}</th><td>${v}</td></tr>`;
  const sg=SIGS.map(([k,l])=>`<div style="display:inline-block;margin:6px 12px 6px 0;text-align:center"><div style="font-size:12px"><b>${E(l)}</b></div>${a.sigs&&a.sigs[k]?`<img src="${a.sigs[k]}" alt="Signature" style="width:150px;height:55px;object-fit:contain;border:1px solid #bbb;background:#fff">`:'—'}</div>`).join('');
  return `<table class=v25tbl>${r('Référence',`<b>${E(a.ref)}</b>`)}${r('Fédération',E(a.fed))}${r('Nom du Responsable fédéral',E(a.respFed))}${r('Accompagnateurs',E(a.accomp||'—'))}${r('Église',E(a.egl))}${r('Responsable du département Gestion des Biens',E(a.respBiens))}${r('Date de l’audit',E(frDate(a.date)))}${r('Heure début / fin',E(a.hDeb)+' → '+E(a.hFin))}${r('Lieu',E(a.lieu))}${r('Approuvé par',E(a.approuve))}${r('Validé par',E(a.valide))}${r('Saisi par',E(a.by||'—'))}${r('Archivé le',E(frDate(a.archiveDate)))}</table><h4>Signatures manuscrites</h4>${sg}${!forPrint&&(a.hist||[]).length?`<details><summary>🧾 Historique</summary><ul>${a.hist.map(h=>`<li><small><b>${E(h.s)}</b> — ${E(h.par)}, ${E(h.d)}</small></li>`).join('')}</ul></details>`:''}`}
window.v25AudView=function(id){const a=AUD().find(x=>x.id===id);if(!a)return alert('Audit introuvable.');
  const old=G('v25aud');if(old)old.remove();const o=document.createElement('div');o.id='v25aud';o.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';
  o.innerHTML=`<div class=card style="width:min(680px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)"><div class=row><h3 style="margin:0">🗄️ Audit fédéral ${E(a.ref)}</h3><button onclick="G25('v25aud')">Fermer ✕</button></div>${audDetail(a)}<div class=row><button class=pri onclick="v25AudPrintOne('${a.id}')">🖨 Imprimer</button></div></div>`;document.body.appendChild(o)};
window.v25AudPrintOne=function(id){const a=AUD().find(x=>x.id===id);if(!a)return;doPrint(`<h3>Audit fédéral de la Gestion des biens — ${E(a.ref)}</h3>${printBy()}${audDetail(a,true)}`)};
window.v25AudPrint=function(ctx){const a=(G('v25af')||{}).value||'',b=(G('v25at2')||{}).value||'';if(!a||!b)return alert('Choisissez la période : dates « Du » et « Au ».');if(a>b)return alert('La date « Du » doit être antérieure à la date « Au ».');
  const L=audScope(ctx).filter(x=>x.date>=a&&x.date<=b).sort((x,y)=>String(x.date).localeCompare(String(y.date)));if(!L.length)return alert('Aucun audit archivé pour cette période.');
  doPrint(`<h3>Archive Audit fédéral</h3><p>Période : du ${E(frDate(a))} au ${E(frDate(b))} — ${L.length} audit(s)</p>${printBy()}<table class=v25tbl><thead><tr><th>Réf.<th>Date<th>Église<th>Resp. fédéral<th>Accompagnateurs<th>Resp. Biens<th>Approuvé<th>Validé</tr></thead><tbody>${L.map(x=>`<tr><td>${E(x.ref)}<td>${E(frDate(x.date))} ${E(x.hDeb)}–${E(x.hFin)}<td>${E(x.egl)}<td>${E(x.respFed)}<td>${E(x.accomp||'—')}<td>${E(x.respBiens)}<td>${E(x.approuve)}<td>${E(x.valide)}`).join('')}</tbody></table>`)};

const msgCard=()=>'<div class=card><h3>✉️ Écrire au directeur fédéral d’audit</h3><label>Objet</label><input id=bauditobj><label>Message</label><textarea id=bauditmsg></textarea><button class=pri onclick="bienAudit()">Envoyer au directeur fédéral d’audit</button></div>';
/* --- onglets du module Gestion des biens (église) --- */
(function(){const o=V.biens;if(typeof o!=='function')return;
  V.biens=function(){const t=window._bcTab||'biens';let h=o.apply(this,arguments);
    const add=`<button class="${t==='audit'?'pri':''}" onclick="bcTab('audit')">🔍 Audit</button><button class="${t==='audarch'?'pri':''}" onclick="bcTab('audarch')">🗄️ Archive Audit fédéral</button>`;
    h=h.replace('</button></div></div>','</button>'+add+'</div></div>');
    const rx=/<div class=card><h3>✉️ Écrire au directeur fédéral d’audit<\/h3>[\s\S]*?Envoyer au directeur fédéral d’audit<\/button><\/div>/;
    const mm=h.match(rx);
    if(mm&&t==='biens')h=h.replace(rx,'<div class=card><h3>🔍 Audit fédéral</h3><p class=mut>Le message au directeur fédéral d’audit et le formulaire d’audit signé sont réunis dans l’onglet « Audit ».</p><button class=pri onclick="bcTab(\'audit\')">Ouvrir l’onglet Audit</button></div>');
    if(t==='audit')return h+auditForm('church')+msgCard();
    if(t==='audarch')return h+audArchive('church');
    if(t==='biens')h+=biensPrintCard('church');
    return h}})();

/* --- impression des biens par période + Consulter (église et fédération) --- */
function biensPrintCard(ctx){return `<div class="card v25bar"><h3>🖨 Imprimer les biens par période</h3><div class=row><label>Du <input type=date id=v25bf2></label><label>Au <input type=date id=v25bt2 value="${today0()}"></label><label>Filtre <select id=v25bfl><option value=tous>Tous</option><option value=archives>Archivés</option><option value=circuit>En circuit</option></select></label><button class=pri onclick="v25BienPrint('${ctx}')">🖨 Imprimer par période</button></div></div>`}
function fedBiens(code){let ch=[];try{ch=fedChurches(code)||[]}catch(e){}return(db.biens||[]).filter(x=>{const f=x.federation||fedOfEgl(x.egl);return(f&&N(f)===N(code))||ch.some(c=>N(c)===N(x.egl))})}
function churchBiens(){let eg='';try{eg=curEgl()||''}catch(e){}const m=MEv();return(db.biens||[]).filter(x=>(m&&m.role==='admin'&&!eg)||!x.egl||N(x.egl)===N(eg))}
window.v25BienPrint=function(ctx){const a=(G('v25bf2')||{}).value||'',b=(G('v25bt2')||{}).value||'',fl=(G('v25bfl')||{}).value||'tous';
  if(!a||!b)return alert('Choisissez la période : dates « Du » et « Au ».');if(a>b)return alert('La date « Du » doit être antérieure à la date « Au ».');
  const code=(window._fedSession&&window._fedSession.fed)||'';let L=(ctx==='fed'?fedBiens(code):churchBiens());
  L=L.filter(x=>{const arch=x.archive||x.etape==='Archivé';if(fl==='archives'&&!arch)return false;if(fl==='circuit'&&arch)return false;const d=String((arch&&x.archiveDate)||x.date||'').slice(0,10);return d>=a&&d<=b}).sort((x,y)=>String(x.date||'').localeCompare(String(y.date||'')));
  if(!L.length)return alert('Aucun bien pour cette période.');
  let org='';if(ctx==='fed'){const lines=orgLines(code);org=lines.map(x=>'<b>'+E(x)+'</b>').join('<br>')}
  let head='';try{head=ctx==='fed'?window.rptHead({org}):''}catch(e){}
  doPrint(`${head}<h3>Liste des biens${ctx==='fed'?' — '+E(code):''}</h3><p>Période : du ${E(frDate(a))} au ${E(frDate(b))} — ${L.length} bien(s)</p>${printBy()}<table class=v25tbl><thead><tr><th>Bien<th>Église<th>Diacre<th>État<th>Établi le<th>Statut<th>Archivé le</tr></thead><tbody>${L.map(x=>`<tr><td>${E(x.nom||'—')}<td>${E(x.egl||'—')}<td>${E(x.diacre||'—')}<td>${E(x.etat||'—')}<td>${E(frDate(x.date))}<td>${E(x.etape||(x.archive?'Archivé':'Hors circuit'))}<td>${E(x.archiveDate?frDate(x.archiveDate):'—')}`).join('')}</tbody></table>`)};

/* --- espace fédéral : audit des biens (lecture seule + Consulter + audits) --- */
window.v25FedAudTab=function(t){const box=G('fedOut')||G('main');if(!box)return;
  const bar=`<div class="card v25bar"><div class=row><button class="${t==='aud'?'pri':''}" onclick="v25FedAudTab('aud')">🔍 Nouvel audit</button><button class="${t==='arch'?'pri':''}" onclick="v25FedAudTab('arch')">🗄️ Archive Audit fédéral</button><button onclick="fedBiensAudit('tous')">← Biens des églises</button></div></div>`;
  box.innerHTML=bar+(t==='aud'?auditForm('fed'):audArchive('fed'))};
(function(){const o=window.fedBiensAudit;if(typeof o!=='function')return;
  window.fedBiensAudit=function(filter){const r=o.apply(this,arguments);try{
    const box=G('fedOut')||G('main');if(!box)return r;const code=(window._fedSession&&window._fedSession.fed)||'ACO';
    filter=typeof filter==='string'?filter:'tous';
    const L=fedBiens(code).filter(x=>filter==='tous'||(filter==='archives'?(x.archive||x.etape==='Archivé'):!(x.archive||x.etape==='Archivé'))).sort((a,b)=>(b.ts||0)-(a.ts||0));
    const cards=[...box.children].filter(c=>c.classList&&c.classList.contains('card'));
    /* cartes de biens = toutes sauf la première (en-tête) */
    cards.slice(1).forEach((c,i)=>{const x=L[i];if(!x||c.querySelector('.v25cons'))return;
      const b=document.createElement('button');b.type='button';b.className='v25cons';b.textContent='👁 Consulter';b.style.marginLeft='8px';b.onclick=()=>window.bienArchView(x.id);
      const row=c.querySelector('.row');if(row)row.appendChild(b);else c.appendChild(b)});
    const first=cards[0];
    if(first&&!first.querySelector('.v25fedtools')){const d=document.createElement('div');d.className='v25fedtools';
      d.innerHTML=`<div class=row style="justify-content:flex-start;gap:6px;margin-top:8px"><button onclick="v25FedAudTab('aud')">🔍 Audit fédéral (nouveau)</button><button onclick="v25FedAudTab('arch')">🗄️ Archive Audit fédéral</button></div>`+biensPrintCard('fed');first.appendChild(d)}
  }catch(e){console.warn('V1.25 biens',e)}return r}})();

/* ================= observer ================= */
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(dec,150)});
function observe(){if(document.body)obs.observe(document.body,{childList:true,subtree:true})}
function dec(){if(busy)return;busy=true;obs.disconnect();try{injectBap()}catch(e){try{console.warn('V1.25',e)}catch(x){}}finally{observe();busy=false}}
observe();setTimeout(dec,300);
})();

