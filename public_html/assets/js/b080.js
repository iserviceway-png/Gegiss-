
/* =====================================================================
   GEGISS V1.56 — Module ClerPay : Gestion des subsides pastoraux
   (Rémunération et validation du personnel consacré). Ajout pur : aucune fonction existante retirée.
   Circuit : 1) Génération automatique de la liste (Brouillon) par le service financier
             2) Soumission au Pasteur responsable / Conseil de validation (cocher / geler des profils)
             3) Approbation finale = ordre de décaissement (empreinte d'intégrité de la liste)
             4) Exécution du paiement : chaque ligne traitée isolément (référence propre), écriture
                globale anonymisée dans « Dépenses / Sorties », notification strictement personnelle.
   Rôles : Administrateur / Financier (prépare, paie) · Validateur (Pasteur responsable, Conseil)
           · Bénéficiaire (« Mes subsides » : uniquement ses propres paiements).
   Données : db.clerpay = {serv, grades, cycles, audit, set}
   ===================================================================== */
(function(){'use strict';
if(window.__v56cp)return;window.__v56cp=1;
const MOD='clerpay',MODB='mapaie';
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,n,d)=>{try{return f()}catch(e){try{console.warn('V1.56 ClerPay',n,e)}catch(x){}return d}};
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const DB=()=>{try{return typeof db!=='undefined'?db:null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){}};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){}};
const ASK=async q=>{try{if(typeof ensAsk==='function')return await ensAsk(q)}catch(e){}return confirm(q)};
const ADM=()=>{const u=ME();return !!(u&&(u.role==='admin'||u.sup))};
const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ID=p=>(p||'x')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const FR=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:'—'};
const DT=ts=>{if(!ts)return '—';const d=new Date(+ts);return d.toLocaleDateString('fr-FR')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const PER=p=>{try{const t=new Date(p+'-01T00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1)}catch(e){return p}};
const sameE=(a,b)=>N(a)===N(b);
const jsq=v=>E(JSON.stringify(String(v==null?'':v)));
const r2=n=>Math.round((+n||0)*100)/100;
const M=(n,d)=>(+n||0).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+(d?' '+d:'');
const DEVS=['USD','CDF','EUR'];
const FONCTIONS=['Pasteur de district','Pasteur associé','Pasteur stagiaire','Évangéliste','Ancien consacré','Missionnaire','Aumônier','Personnel d’appui','Autre'];
const CONTRATS=['Permanent','Contractuel','Stagiaire','Bénévole indemnisé'];
const MODES=['Banque','Mobile money','Caisse'];

/* ---------- styles (mêmes jetons que l'application) ---------- */
safe(()=>{const s=document.createElement('style');s.id='v56cpcss';s.textContent=`
.cp-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}
.cp-k div{border:1px solid var(--line,#dfe5ea);border-radius:10px;padding:8px 10px;background:var(--card,#fff)}
.cp-k b{display:block;font-size:19px}.cp-k small{color:#6b7b85}
.cp-bar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}
.cp-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.cp-tabs button[aria-pressed=true]{background:var(--acc,#c8962e);color:#2a1c00;font-weight:700;border-color:transparent}
.cp-t{width:100%;border-collapse:collapse}.cp-t th,.cp-t td{border-bottom:1px solid var(--line,#e3e8ec);padding:6px;text-align:left;font-size:13px;vertical-align:top}
.cp-t td.n,.cp-t th.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.cp-t tr.gel td{opacity:.62;background:#fff6f0}.cp-t tfoot td{font-weight:700;border-top:2px solid #b49a55}
.cp-s{display:inline-block;padding:2px 8px;border-radius:10px;font-size:12px;font-weight:700;background:#eef0f2;color:#555;white-space:nowrap}
.cp-s.sou{background:#fff4dc;color:#8a5a00}.cp-s.val{background:#e7eefc;color:#2b4c9b}.cp-s.pay{background:#e3f4ea;color:#1e6b40}.cp-s.gel{background:#fde8e6;color:#a1322a}.cp-s.rej{background:#fde8e6;color:#a1322a}
.cp-step{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0 10px}.cp-step span{font-size:12px;padding:4px 10px;border-radius:14px;background:#eef0f2;color:#5b6b77}
.cp-step span.on{background:#12324a;color:#fff}.cp-step span.ok{background:#e3f4ea;color:#1e6b40}
.cp-mask .cp-a{filter:blur(6px);user-select:none}
.cp-warn{border-left:4px solid #c8962e;background:#fff8e8;padding:8px 10px;border-radius:8px;margin:8px 0;font-size:13px;color:#5a4300}
.cp-lock{border-left:4px solid #12324a;background:#eef3f7;padding:8px 10px;border-radius:8px;margin:8px 0;font-size:13px;color:#12324a}
.cp-ov{position:fixed;inset:0;z-index:99991;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:10px}
.cp-ov>.card{width:min(680px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)}
.cp-ov label{display:block;margin-top:8px;font-weight:600;font-size:13px}.cp-ov input:not([type=checkbox]):not([type=radio]),.cp-ov select,.cp-ov textarea{width:100%;box-sizing:border-box}
.cp-ov .cp-ck label{display:inline-flex;gap:6px;align-items:center;font-weight:400;margin-right:12px}
.cp-ck input{width:auto}
.cp-chk{width:20px;height:20px;cursor:pointer}
.gdark .cp-warn{background:#3a3220;color:#f1dfb0}.gdark .cp-lock{background:#1d2b36;color:#cfe0ec}.gdark .cp-t tr.gel td{background:#3a2622}
`;document.head.appendChild(s)},'css');

/* ---------- données ---------- */
function S(){const d=DB();if(!d)return {serv:[],grades:[],cycles:[],audit:[],adv:[],set:{}};const c=d.clerpay=d.clerpay||{};
  ['serv','grades','cycles','audit','adv','docs'].forEach(k=>{if(!Array.isArray(c[k]))c[k]=[]});
  c.set=Object.assign({val:[],quorum:1,sep:true,coi:true,dev:'USD',sortie:true,solde:true,showMotif:false,mask:true,src:'Banque',advCap:33,advMax:3,advMaxN:12,advReq:true},c.set||{});
  if(!Array.isArray(c.set.val))c.set.val=[];return c}
const inEg=r=>!EG()||!r||!r.egl||sameE(r.egl,EG())||(!!ME()&&Array.isArray(r.valIds)&&r.valIds.includes(ME().id));
const users=()=>((DB()||{}).users||[]).filter(u=>u&&!u.blocked);
const uById=id=>((DB()||{}).users||[]).find(u=>u&&u.id===id);
const audit=(act,cyc)=>{const u=ME()||{};S().audit.push({ts:Date.now(),by:u.nom||'',byId:u.id||'',act,cyc:cyc||'',egl:EG()});if(S().audit.length>3000)S().audit.splice(0,S().audit.length-3000)};
/* le journal général de l'application ne contient jamais de montant individuel */
const jlog=t=>LOG('ClerPay : '+t);

/* ---------- rôles ---------- */
const actOK=(u,a)=>!!(u&&u.actions&&u.actions[MOD]&&u.actions[MOD][a]);
const isFin=()=>{const u=ME();return !!u&&(ADM()||actOK(u,'add')||actOK(u,'edit'))};
const canDel=()=>{const u=ME();return !!u&&(ADM()||actOK(u,'delete'))};
function valUsers(){const s=S().set;let L=users().filter(u=>s.val.includes(u.id));
  if(!L.length){const P=users().filter(u=>u.role!=='admin'&&(u.role==='pasteur'||u.canValidate));L=P.filter(u=>!EG()||!u.eglise||sameE(u.eglise,EG()));if(!L.length)L=P}return L}
/* l'administrateur ne valide qu'en suppléance : aucun validateur désigné, ou un seul (seconde approbation exigée en cas de conflit d'intérêt) */
const isVal=()=>{const u=ME();if(!u)return false;const V=valUsers();if(V.some(x=>x.id===u.id))return true;
  /* V1.58 : le validateur désigné au moment de l'envoi garde l'accès à la liste (même si l'église ou la désignation diffère ensuite) */
  if(S().cycles.some(c=>c.st==='Soumis'&&Array.isArray(c.valIds)&&c.valIds.includes(u.id))||S().adv.some(a=>a.st==='Demandée'&&Array.isArray(a.valIds)&&a.valIds.includes(u.id)))return true;return ADM()&&V.length<2};
const subAdm=()=>{const u=ME();return !!u&&ADM()&&!valUsers().some(x=>x.id===u.id)};
/* suppléance de l'administrateur : seulement sans validateur, ou pour la seconde approbation exigée par un conflit d'intérêt */
const canAppr=c=>isVal()&&(!subAdm()||!valUsers().length||((c.vals||[]).length>=1&&quorum(c)>(c.vals||[]).length));
const canTog=()=>isVal()&&(!subAdm()||!valUsers().length);
const mySids=()=>{const u=ME();return u?S().serv.filter(s=>s.uid===u.id).map(s=>s.id):[]};
const isBen=()=>mySids().length>0;
const roleTxt=()=>[ADM()?'Administrateur':'',isFin()&&!ADM()?'Service financier':'',isVal()?'Validateur':'',isBen()?'Bénéficiaire':''].filter(Boolean).join(' · ');

/* ---------- calcul individuel (barème du grade + éléments propres au serviteur) ---------- */
function parseEl(txt,k){return String(txt||'').split(/\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[=:;]\s*(-?[\d\s.,]+)\s*(%?)\s*$/);if(!m)return null;
  return {lib:m[1].trim()||(k==='p'?'Prime':'Retenue'),v:+m[2].replace(/\s/g,'').replace(',','.'),t:m[3]?'pct':'fixe',k}}).filter(x=>x&&isFinite(x.v))}
const elTxt=L=>(L||[]).map(x=>x.lib+' = '+x.v+(x.t==='pct'?'%':'')).join('\n');
const gradeOf=s=>S().grades.find(g=>g.id===s.grade);
function calc(s,adj){const g=gradeOf(s)||{};const ov=s.base!==''&&s.base!=null&&+s.base>0;const base=r2(ov?+s.base:(+g.base||0));const dev=s.dev||g.dev||S().set.dev||'USD';
  const items=[];const add=(x,src)=>{const mt=x.t==='pct'?r2(base*(+x.v||0)/100):r2(+x.v||0);if(mt)items.push({lib:x.lib+(x.t==='pct'?' ('+x.v+' %)':''),mt,k:x.k,src})};
  (g.el||[]).forEach(x=>add(x,'Barème'));(s.el||[]).forEach(x=>add(x,'Contrat'));(adj||[]).forEach(x=>add(x,'Ajustement du cycle'));
  const pr=r2(items.filter(i=>i.k==='p').reduce((a,i)=>a+i.mt,0)),ret=r2(items.filter(i=>i.k==='r').reduce((a,i)=>a+i.mt,0)),brut=r2(base+pr);
  return {base,items,brut,ret,net:r2(Math.max(0,brut-ret)),dev,neg:brut-ret<0}}
const totals=(L,f)=>{const t={};(L||[]).filter(f||(()=>true)).forEach(l=>{t[l.dev]=r2((t[l.dev]||0)+(+l.net||0))});return t};
const totTxt=t=>Object.keys(t).length?Object.keys(t).map(d=>M(t[d],d)).join(' · '):'0';
/* empreinte d'intégrité de la liste approuvée : toute modification ultérieure bloque le paiement */
function fp(c){const s=JSON.stringify([c.id,c.egl,c.per,(c.lines||[]).map(l=>[l.id,l.sid,r2(l.net),l.dev,!!l.inc])]);let a=0x811c9dc5,b=0x01000193^s.length;
  for(let i=0;i<s.length;i++){const x=s.charCodeAt(i);a=Math.imul(a^x,16777619)>>>0;b=Math.imul(b^x,2246822519)>>>0}return (a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')).toUpperCase()}

/* ---------- état d'écran ---------- */
const ST=window.__v56cps=window.__v56cps||{tab:'cyc',cid:'',show:false};
function rr(){safe(()=>go(CUR()===MODB?MODB:MOD),'rr')}
window.cpTab=t=>{ST.tab=t;ST.cid='';rr()};window.cpOpen=id=>{ST.cid=id;ST.tab='cyc';rr()};
window.cpShow=()=>{ST.show=!ST.show;rr()};
const close=()=>{const o=G('cpov');if(o)o.remove()};window.cpClose=close;
function modal(html){close();const b=document.createElement('div');b.id='cpov';b.className='cp-ov';b.innerHTML=`<div class=card>${html}</div>`;b.addEventListener('click',e=>{if(e.target===b)close()});document.body.appendChild(b);return b}
const deny=t=>{alert('⛔ '+t);return false};
const cycOf=id=>S().cycles.find(c=>c.id===id);
const cycles=()=>S().cycles.filter(inEg).sort((a,b)=>(b.per+b.ts).localeCompare(a.per+a.ts));
const servs=()=>S().serv.filter(inEg).sort((a,b)=>String(a.nom).localeCompare(String(b.nom),'fr'));
const stTag=st=>({Brouillon:'<span class=cp-s>📝 Brouillon</span>',Soumis:'<span class="cp-s sou">⏳ En validation</span>',Validé:'<span class="cp-s val">✅ Validé — ordre de paiement</span>',Payé:'<span class="cp-s pay">💳 Payé</span>'}[st]||`<span class=cp-s>${E(st)}</span>`);
const lTag=l=>l.st==='Payé'?'<span class="cp-s pay">Payé</span>':l.st==='Reporté'?'<span class="cp-s gel">⏸ Reporté</span>':l.st==='Suspendu'?'<span class="cp-s gel">⛔ Suspendu</span>':!l.inc?'<span class="cp-s gel">❄ Gelé</span>':'<span class=cp-s>Inclus</span>';
const steps=c=>{const o=['Brouillon','Soumis','Validé','Payé'],i=o.indexOf(c.st),lb=['1. Liste générée','2. Validation du responsable','3. Ordre de décaissement','4. Paiement & notifications'];
  return `<div class=cp-step>${lb.map((t,k)=>`<span class="${k<i?'ok':k===i?'on':''}">${k<i?'✓ ':''}${t}</span>`).join('')}</div>`};
function notify(L,txt){safe(()=>{const u0=ME(),ts=Date.now(),seen=new Set();const d=DB();if(!Array.isArray(d.chat))d.chat=[];
  (L||[]).forEach((u,i)=>{if(!u||seen.has(u.id)||(u0&&u.id===u0.id))return;seen.add(u.id);d.chat.push({id:ID('ch'),ts:ts+i,date:T0(),r:0,egl:EG(),from:'u:'+(u0?u0.id:'sys'),to:'u:'+u.id,by:(u0&&u0.nom)||'Gegiss',txt,sys56:1})});
  if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}
const finUsers=()=>users().filter(u=>(u.role==='admin'||u.sup||actOK(u,'add')||actOK(u,'edit'))&&(!EG()||!u.eglise||sameE(u.eglise,EG())));
function printHTML(title,body){const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pour imprimer.');
  w.document.write(`<html><head><meta charset=utf-8><title>${E(title)}</title><style>body{font-family:system-ui,sans-serif;padding:16px;color:#16252f}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px;font-size:12.5px;text-align:left;vertical-align:top}td.n,th.n{text-align:right;white-space:nowrap}.conf{border:2px solid #a1322a;color:#a1322a;display:inline-block;padding:2px 10px;font-weight:700;letter-spacing:.08em}.sig{display:flex;gap:40px;margin-top:40px}.sig div{flex:1;border-top:1px solid #333;padding-top:4px;font-size:12px}</style></head><body><h2 style="margin:0">${E(EG()||'GEGISS')}</h2><p class=conf>CONFIDENTIEL</p><h3>${E(title)}</h3>${body}<p style="font-size:11px;color:#666;margin-top:24px">Imprimé le ${E(DT(Date.now()))} par ${E((ME()||{}).nom||'')} — GEGISS · ClerPay</p></body></html>`);w.document.close();setTimeout(()=>{try{w.print()}catch(e){}},300)}

/* =====================================================================
   A. REGISTRE DU PERSONNEL CONSACRÉ ET BARÈME
   ===================================================================== */
const maskAcc=s=>{s=String(s||'');return s.length>4?'•••• '+s.slice(-4):s||'—'};
function servTab(){const L=servs(),fin=isFin();
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">👥 Registre du personnel consacré</h3>${fin?`<button type=button class=pri onclick="cpSEdit('')">＋ Ajouter un serviteur</button>`:''}</div>
  <p class=mut style="font-size:13px">Base de données du personnel actif utilisée pour générer automatiquement la liste de chaque période. Liez le serviteur à son compte utilisateur pour qu’il reçoive ses notifications et consulte « Mes subsides ».</p>
  ${L.length?`<div class=tw><table class=cp-t><tr><th>Serviteur</th><th>Fonction / grade</th><th>Contrat</th><th class=n>Net estimé</th><th>Paiement</th><th>Compte lié</th><th>Statut</th><th></th></tr>${L.map(s=>{const c=calc(s),g=gradeOf(s),u=uById(s.uid);
    return `<tr><td><b>${E(s.nom)}</b></td><td>${E(s.fonction||'—')}<br><small class=mut>${E(g?g.nom:'Sans grade')}</small></td><td>${E(s.contrat||'—')}</td><td class="n cp-a">${M(c.net,c.dev)}</td><td>${E(s.mode||'—')}<br><small class=mut>${E(maskAcc(s.compte))}</small></td><td>${u?'🔗 '+E(u.nom):'<small class=mut>Aucun</small>'}</td><td>${s.actif?'<span class="cp-s pay">Actif</span>':'<span class=cp-s>Inactif</span>'}</td><td style="white-space:nowrap">${fin?`<button type=button title=Modifier onclick="cpSEdit('${E(s.id)}')">✏️</button>`:''}${canDel()?` <button type=button class=ko title=Supprimer onclick="cpSDel('${E(s.id)}')">🗑</button>`:''}</td></tr>`}).join('')}</table></div>`:'<p class=mut>Aucun serviteur enregistré. Cliquez sur « ＋ Ajouter un serviteur ».</p>'}
  </div>${gradeCard()}`}
function gradeCard(){const L=S().grades,fin=isFin();
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">🎚️ Barème par grade</h3>${fin?`<button type=button onclick="cpGEdit('')">＋ Ajouter un grade</button>`:''}</div>
  <p class=mut style="font-size:13px">Chaque grade définit un subside de base et des éléments communs (indemnités, retenues fixes ou en %). Les éléments propres au contrat d’un serviteur s’y ajoutent.</p>
  ${L.length?`<div class=tw><table class=cp-t><tr><th>Grade</th><th class=n>Base</th><th>Éléments du barème</th><th>Serviteurs</th><th></th></tr>${L.map(g=>`<tr><td><b>${E(g.nom)}</b></td><td class="n cp-a">${M(g.base,g.dev)}</td><td><small>${(g.el||[]).map(x=>(x.k==='p'?'＋ ':'－ ')+E(x.lib)+' : '+E(x.v)+(x.t==='pct'?' %':'')).join('<br>')||'—'}</small></td><td>${S().serv.filter(s=>s.grade===g.id).length}</td><td>${fin?`<button type=button onclick="cpGEdit('${E(g.id)}')">✏️</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun grade défini (facultatif : un salaire de base peut être saisi directement sur la fiche du serviteur).</p>'}</div>`}
window.cpGEdit=id=>{if(!isFin())return deny('Réservé au service financier.');const g=S().grades.find(x=>x.id===id)||{dev:S().set.dev,el:[]};
  modal(`<div class=row><h3 style="margin:0">🎚️ ${id?'Modifier':'Nouveau'} grade</h3><button type=button onclick=cpClose()>✕</button></div>
  <label>Nom du grade</label><input id=cpg_n maxlength=80 value="${E(g.nom||'')}" placeholder="Ex. : Pasteur consacré — échelon 2">
  <div class=g2><div><label>Subside de base</label><input id=cpg_b type=number min=0 step=0.01 value="${E(g.base||'')}"></div><div><label>Devise</label><select id=cpg_d>${DEVS.map(d=>`<option${d===g.dev?' selected':''}>${d}</option>`).join('')}</select></div></div>
  <label>Primes & indemnités (une par ligne : « Libellé = montant » ou « Libellé = 10% »)</label><textarea id=cpg_p rows=3 placeholder="Indemnité de logement = 80&#10;Transport = 25">${E(elTxt((g.el||[]).filter(x=>x.k==='p')))}</textarea>
  <label>Retenues (une par ligne)</label><textarea id=cpg_r rows=2 placeholder="Caisse de retraite = 5%">${E(elTxt((g.el||[]).filter(x=>x.k==='r')))}</textarea>
  <p class=err id=cpg_e></p><div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpg_ok>💾 Enregistrer</button></div>`);
  G('cpg_ok').onclick=()=>{const nom=G('cpg_n').value.trim();if(!nom){G('cpg_e').textContent='Indiquez le nom du grade.';return}
    const o={nom,base:r2(G('cpg_b').value),dev:G('cpg_d').value,el:parseEl(G('cpg_p').value,'p').concat(parseEl(G('cpg_r').value,'r'))};
    if(id)Object.assign(S().grades.find(x=>x.id===id),o);else S().grades.push(Object.assign({id:ID('cg')},o));audit((id?'Modification':'Création')+' du grade « '+nom+' »');jlog('barème — grade « '+nom+' » enregistré');SAVE();close();rr()}};
window.cpSEdit=id=>{if(!isFin())return deny('Réservé au service financier.');const s=S().serv.find(x=>x.id===id)||{actif:true,dev:S().set.dev,mode:'Banque',canaux:{chat:true,sms:true,wa:false,email:false},el:[],egl:EG()};const d=DB()||{};
  const mem=(d.membres||[]).filter(m=>m&&(!EG()||!m.egl||sameE(m.egl,EG()))).map(m=>m.nom).filter(Boolean).slice(0,3000);
  const us=users().filter(u=>!EG()||!u.eglise||sameE(u.eglise,EG()));const ch=s.canaux||{};
  modal(`<div class=row><h3 style="margin:0">👤 ${id?'Modifier la fiche':'Nouveau serviteur'}</h3><button type=button onclick=cpClose()>✕</button></div>
  <label>Nom complet</label><input id=cps_n list=cps_ml maxlength=120 value="${E(s.nom||'')}" placeholder="Choisir dans les membres ou saisir"><datalist id=cps_ml>${mem.map(n=>`<option value="${E(n)}">`).join('')}</datalist>
  <label>Compte utilisateur lié (portail « Mes subsides » et notifications)</label><select id=cps_u><option value="">— Aucun compte —</option>${us.map(u=>`<option value="${E(u.id)}"${u.id===s.uid?' selected':''}>${E(u.nom)} (${E((()=>{try{return roleLabel(u.role)}catch(e){return u.role}})())})</option>`).join('')}</select>
  <div class=g2><div><label>Fonction</label><select id=cps_f>${FONCTIONS.map(f=>`<option${f===s.fonction?' selected':''}>${E(f)}</option>`).join('')}</select></div><div><label>Contrat</label><select id=cps_c>${CONTRATS.map(f=>`<option${f===s.contrat?' selected':''}>${E(f)}</option>`).join('')}</select></div></div>
  <div class=g2><div><label>Grade (barème)</label><select id=cps_g><option value="">— Aucun —</option>${S().grades.map(g=>`<option value="${E(g.id)}"${g.id===s.grade?' selected':''}>${E(g.nom)}</option>`).join('')}</select></div><div><label>Base propre (vide = barème du grade)</label><input id=cps_b type=number min=0 step=0.01 value="${E(s.base||'')}"></div></div>
  <label>Devise de paiement</label><select id=cps_d>${DEVS.map(x=>`<option${x===s.dev?' selected':''}>${x}</option>`).join('')}</select>
  <label>Primes & indemnités propres au contrat (« Libellé = montant » ou « = 10% »)</label><textarea id=cps_p rows=2 placeholder="Indemnité de district = 40">${E(elTxt((s.el||[]).filter(x=>x.k==='p')))}</textarea>
  <label>Retenues propres (prêt, avance, cotisation…)</label><textarea id=cps_r rows=2 placeholder="Remboursement avance = 30">${E(elTxt((s.el||[]).filter(x=>x.k==='r')))}</textarea>
  <div class=g2><div><label>Mode de paiement</label><select id=cps_m>${MODES.map(x=>`<option${x===s.mode?' selected':''}>${x}</option>`).join('')}</select></div><div><label>N° de compte / Mobile money</label><input id=cps_a maxlength=60 value="${E(s.compte||'')}"></div></div>
  <div class=g2><div><label>Téléphone (SMS / WhatsApp)</label><input id=cps_t maxlength=30 value="${E(s.tel||'')}" placeholder="+243…"></div><div><label>E-mail</label><input id=cps_e type=email maxlength=120 value="${E(s.email||'')}"></div></div>
  <label>Canaux de notification</label><div class=cp-ck><label><input type=checkbox id=cpc_chat${ch.chat!==false?' checked':''}> Portail / messagerie GEGISS</label><label><input type=checkbox id=cpc_sms${ch.sms?' checked':''}> SMS</label><label><input type=checkbox id=cpc_wa${ch.wa?' checked':''}> WhatsApp</label><label><input type=checkbox id=cpc_email${ch.email?' checked':''}> E-mail</label></div>
  <div class=g2><div><label>Début du service</label><input id=cps_db type=date value="${E(s.debut||'')}"></div><div><label>Fin (vide = en cours)</label><input id=cps_df type=date value="${E(s.fin||'')}"></div></div>
  <div class=cp-ck style="margin-top:8px"><label><input type=checkbox id=cps_ac${s.actif?' checked':''}> Serviteur actif (éligible à la paie)</label></div>
  <p class=err id=cps_e2></p><div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cps_ok>💾 Enregistrer</button></div>`);
  G('cps_ok').onclick=()=>{const nom=G('cps_n').value.trim();if(!nom){G('cps_e2').textContent='Indiquez le nom du serviteur.';return}
    const uid=G('cps_u').value;if(uid&&S().serv.some(x=>x.uid===uid&&x.id!==id)){G('cps_e2').textContent='Ce compte utilisateur est déjà lié à une autre fiche.';return}
    const m=(DB().membres||[]).find(x=>x&&sameE(x.nom,nom));
    const o={nom,uid,mid:m?m.id:'',fonction:G('cps_f').value,contrat:G('cps_c').value,grade:G('cps_g').value,base:G('cps_b').value===''?'':r2(G('cps_b').value),dev:G('cps_d').value,
      el:parseEl(G('cps_p').value,'p').concat(parseEl(G('cps_r').value,'r')),mode:G('cps_m').value,compte:G('cps_a').value.trim(),tel:G('cps_t').value.trim(),email:G('cps_e').value.trim(),
      canaux:{chat:G('cpc_chat').checked,sms:G('cpc_sms').checked,wa:G('cpc_wa').checked,email:G('cpc_email').checked},debut:G('cps_db').value,fin:G('cps_df').value,actif:G('cps_ac').checked,maj:Date.now()};
    if(!o.base&&!o.grade){G('cps_e2').textContent='Choisissez un grade du barème ou saisissez une base propre.';return}
    if(id)Object.assign(S().serv.find(x=>x.id===id),o);else S().serv.push(Object.assign({id:ID('cs'),egl:EG(),ts:Date.now(),by:(ME()||{}).nom||''},o));
    audit((id?'Mise à jour':'Ajout')+' de la fiche de « '+nom+' »');jlog('registre — fiche « '+nom+' » enregistrée');SAVE();close();rr()}};
window.cpSDel=async id=>{if(!canDel())return deny('Suppression non autorisée.');const L=S().serv,i=L.findIndex(x=>x.id===id);if(i<0)return;
  if(S().cycles.some(c=>(c.lines||[]).some(l=>l.sid===id)))return alert('Ce serviteur figure dans des listes de paie : désactivez sa fiche (« Serviteur actif ») au lieu de la supprimer, pour conserver l’historique.');
  if(!(await ASK('Supprimer la fiche de « '+L[i].nom+' » ?')))return;audit('Suppression de la fiche de « '+L[i].nom+' »');L.splice(i,1);SAVE();rr()};

/* =====================================================================
   B. CYCLES DE PAIE : GÉNÉRATION, VALIDATION, PAIEMENT
   ===================================================================== */
const eligible=(s,per)=>s.actif&&inEg(s)&&(!s.debut||s.debut.slice(0,7)<=per)&&(!s.fin||s.fin.slice(0,7)>=per);
function mkLine(s,adj,per,exLine){const c=calc(s,adj);const g=gradeOf(s);return withAdv(s,{id:ID('cl'),sid:s.id,nom:s.nom,fonction:s.fonction||'',grade:g?g.nom:'',mode:s.mode||'',dev:c.dev,base:c.base,items:c.items,brut:c.brut,ret:c.ret,net:c.net,neg:c.neg,adj:adj||[],inc:true,gel:null,st:'En attente'},per||T0().slice(0,7),exLine)}
function carry(per,cid){/* paiements reportés lors des cycles précédents → lignes de rattrapage */
  const out=[];S().cycles.filter(c=>inEg(c)&&c.st==='Payé'&&c.per<per).forEach(c=>(c.lines||[]).forEach(l=>{if(l.st==='Reporté'&&!l.repTo){const s=S().serv.find(x=>x.id===l.sid);if(s&&s.actif===false)return;
    out.push(stripAdv(Object.assign({},l,{id:ID('cl'),inc:true,gel:null,st:'En attente',ref:'',paidAt:0,notif:{},ack:0,rat:{from:c.id,line:l.id,per:c.per}})));l.repTo=cid}}));return out}
function cycTab(){const L=cycles(),fin=isFin();if(ST.cid&&cycOf(ST.cid))return cycView(cycOf(ST.cid));
  const pend=L.filter(c=>c.st==='Soumis'),todo=L.filter(c=>c.st==='Validé');const now=T0().slice(0,7);
  return `${fin?`<div class=card><h3 style="margin:0 0 4px">⚙️ Générer la liste de paie</h3><p class=mut style="font-size:13px">Le système compose automatiquement la liste collective des serviteurs actifs et éligibles pour la période (et ajoute les paiements reportés lors des cycles précédents).</p>
   <div class=cp-bar><label style="font-weight:600">Période <input type=month id=cp_per value="${E(now)}"></label><button type=button class="pri" onclick="cpGen()">⚙️ Générer la liste (brouillon)</button><small class=mut>${servs().filter(s=>eligible(s,now)).length} serviteur(s) éligible(s) ce mois</small></div></div>`:''}
  ${isVal()&&pend.filter(canAppr).length?`<div class=cp-warn>⏳ <b>${pend.length} liste(s) attendent votre validation.</b> Ouvrez-la pour cocher / geler les profils puis approuver.</div>`:''}
  ${fin&&todo.length?`<div class=cp-lock>✅ <b>${todo.length} liste(s) validée(s)</b> : l’ordre de décaissement est donné, le paiement peut être exécuté.</div>`:''}
  ${anaCard()}<div class=card><h3 style="margin:0 0 6px">📋 Cycles de paie</h3>${L.length?`<div class=tw><table class=cp-t><tr><th>Période</th><th>Statut</th><th>Bénéficiaires</th><th class=n>Total à payer</th><th>Préparé par</th><th>Validation</th><th></th></tr>${L.map(c=>{const inc=c.lines.filter(l=>l.inc);
    return `<tr><td><b>${E(PER(c.per))}</b><br><small class=mut>${E(c.ref||'')}</small></td><td>${stTag(c.st)}${c.rej&&c.st==='Brouillon'?'<br><small class=v54m-c style="color:#a1322a">↩ Renvoyée : '+E(c.rej.m)+'</small>':''}</td><td>${inc.length}/${c.lines.length}${c.lines.length-inc.length?' <small class=mut>('+(c.lines.length-inc.length)+' gelé(s))</small>':''}</td><td class="n cp-a">${E(totTxt(totals(inc)))}</td><td>${E(c.by||'')}<br><small class=mut>${E(DT(c.ts))}</small></td><td><small>${(c.vals||[]).map(v=>'✔ '+E(v.nom)).join('<br>')||'—'}</small></td><td><button type=button class=pri onclick="cpOpen('${E(c.id)}')">Ouvrir</button></td></tr>`}).join('')}</table></div>`:'<p class=mut>Aucun cycle de paie pour le moment.</p>'}</div>`}
window.cpGen=async()=>{if(!isFin())return deny('Seul le service financier prépare la liste.');const per=(G('cp_per')||{}).value||T0().slice(0,7);
  if(!EG()&&((DB().eglises||[]).length>1))return alert('Sélectionnez d’abord une église (sélecteur en haut de page) : chaque liste de paie est propre à une église.');
  const ex=S().cycles.find(c=>inEg(c)&&c.per===per);if(ex){alert('Une liste existe déjà pour '+PER(per)+' ('+ex.st+'). Elle va être ouverte.');return cpOpen(ex.id)}
  const el=servs().filter(s=>eligible(s,per));const id=ID('cy');const rat=carry(per,id);
  if(!el.length&&!rat.length)return alert('Aucun serviteur actif éligible pour '+PER(per)+'. Complétez d’abord le registre du personnel consacré.');
  const lines=el.map(s=>mkLine(s,[],per)).concat(rat);const u=ME()||{};const n=S().cycles.filter(c=>c.per.slice(0,4)===per.slice(0,4)).length+1;
  const c={id,egl:EG(),per,ref:'CLP-'+per.replace('-','')+'-'+String(n).padStart(2,'0'),st:'Brouillon',lines,ts:Date.now(),by:u.nom||'',byId:u.id||'',vals:[],hist:[]};
  c.hist.push({ts:Date.now(),by:u.nom||'',txt:'Liste générée automatiquement : '+el.length+' serviteur(s)'+(rat.length?' + '+rat.length+' rattrapage(s)':'')});
  S().cycles.push(c);audit('Génération de la liste '+PER(per),c.id);jlog('liste '+PER(per)+' générée ('+lines.length+' ligne(s))');SAVE();TOAST('⚙️','Liste de paie générée',PER(per)+' · '+lines.length+' ligne(s)');cpOpen(c.id)};

function lineRows(c,mode){/* mode : 'fin' (brouillon), 'val' (validation), 'ro' */
  const me0=ME()||{},mine=new Set(mySids());
  return c.lines.map(l=>{const own=mine.has(l.sid);const chk=mode==='val'?`<td><input type=checkbox class=cp-chk ${l.inc?'checked':''} ${own&&S().set.coi?'disabled title="Conflit d’intérêt : vous ne pouvez pas modifier votre propre ligne"':''} onchange="cpTog('${E(c.id)}','${E(l.id)}',this.checked)" aria-label="Inclure ${E(l.nom)}"></td>`:'';
    const gm=l.gel?`<br><small style="color:#a1322a">${l.gel.rep?'⏸ Reporté au prochain cycle':'⛔ Suspendu pour ce cycle'} — ${E(l.gel.m)} <span class=mut>(${E(l.gel.by)})</span></small>`:'';
    return `<tr class="${l.inc?'':'gel'}">${chk}<td><b>${E(l.nom)}</b>${own?' <small class=mut>(vous)</small>':''}${l.rat?`<br><small class=mut>↪ Rattrapage de ${E(PER(l.rat.per))}</small>`:''}${gm}</td><td>${E(l.fonction)}<br><small class=mut>${E(l.grade||'')}</small></td><td class="n cp-a">${M(l.brut,l.dev)}</td><td class="n cp-a">${l.ret?'− '+M(l.ret,l.dev):'—'}</td><td class="n cp-a"><b>${M(l.net,l.dev)}</b>${l.neg?'<br><small style="color:#a1322a">⚠ retenues > brut</small>':''}</td><td>${lTag(l)}${l.ref?'<br><small class=mut>'+E(l.ref)+'</small>':''}</td>
    <td style="white-space:nowrap"><button type=button title="Détail du calcul individuel" onclick="cpLine('${E(c.id)}','${E(l.id)}')">🔍</button>${mode==='fin'?` <button type=button title="Ajuster (prime / retenue du cycle)" onclick="cpAdj('${E(c.id)}','${E(l.id)}')">✏️</button> <button type=button class=ko title="Retirer de la liste" onclick="cpRm('${E(c.id)}','${E(l.id)}')">✕</button>`:''}${c.st==='Payé'&&l.st==='Payé'&&isFin()?` <button type=button title="Bulletin individuel" onclick="cpSlip('${E(c.id)}','${E(l.id)}')">🖨</button>`:''}</td></tr>`}).join('')}
function cycView(c){const fin=isFin(),val=isVal(),u=ME()||{};const inc=c.lines.filter(l=>l.inc),gel=c.lines.length-inc.length;const T=totals(inc);
  const mode=c.st==='Brouillon'&&fin?'fin':c.st==='Soumis'&&canTog()?'val':'ro';const need=quorum(c);
  const self=c.byId===u.id&&S().set.sep&&!ADM();const already=(c.vals||[]).some(v=>v.id===u.id);
  let act='';
  if(c.st==='Brouillon'&&fin)act=`<button type=button onclick="cpRefresh('${E(c.id)}')">🔄 Actualiser depuis le registre</button><button type=button class="pri" onclick="cpSubmit('${E(c.id)}')">📤 Soumettre pour validation</button>${canDel()||c.byId===u.id?`<button type=button class=ko onclick="cpDelC('${E(c.id)}')">🗑 Supprimer le brouillon</button>`:''}`;
  if(c.st==='Soumis'&&val&&!canAppr(c))act=`<span class=cp-lock style="margin:0">Liste en attente de l’approbation du Pasteur responsable / Conseil (${E(valUsers().map(x=>x.nom).join(', '))}). L’administrateur n’intervient qu’en suppléance.</span>`;
  else if(c.st==='Soumis'&&val)act=self?`<span class=cp-warn style="margin:0">Séparation des tâches : vous avez préparé cette liste, un autre validateur doit l’approuver.</span>`:already?`<span class=cp-lock style="margin:0">✔ Vous avez approuvé. En attente de ${need-(c.vals||[]).length} autre(s) validation(s).</span>`:`<button type=button class="pri" onclick="cpApprove('${E(c.id)}')">✅ Approuver la liste & ordonner le paiement</button><button type=button class=ko onclick="cpReject('${E(c.id)}')">↩️ Renvoyer au service financier</button>`;
  if(c.st==='Validé'&&fin)act=`<button type=button class="pri" onclick="cpPay('${E(c.id)}')">💳 Exécuter le paiement & notifier</button>`;
  if(c.st==='Payé'&&fin)act=`<button type=button class="pri" onclick="cpOut('${E(c.id)}')">📨 Notifications SMS / WhatsApp / e-mail</button>`;
  const tools=`${fin||val?`<button type=button onclick="cpPrint('${E(c.id)}')">🖨 État collectif</button>`:''}${fin&&['Validé','Payé'].includes(c.st)?`<button type=button onclick="cpCsv('${E(c.id)}')">⬇ Export CSV (banque)</button>`:''}<button type=button onclick="cpShow()">${ST.show?'🙈 Masquer':'👁 Afficher'} les montants</button>`;
  const integ=c.fp?(fp(c)===c.fp?`<small class=mut>🔒 Empreinte d’intégrité ${E(c.fp)} — conforme</small>`:`<p class=cp-warn style="border-color:#a1322a">⚠ La liste a été modifiée après son approbation (empreinte non conforme). Paiement bloqué : renvoyez-la en validation.</p>`):'';
  const coi=c.st==='Soumis'&&val&&c.lines.some(l=>mySids().includes(l.sid))?`<div class=cp-warn>⚖️ Vous figurez dans cette liste : votre propre ligne est verrouillée${S().set.coi?' et l’approbation d’un autre validateur est requise':''}.</div>`:'';
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">📋 Liste de paie — ${E(PER(c.per))} <small class=mut>${E(c.ref)}</small></h3><button type=button onclick="cpTab('cyc')">← Tous les cycles</button></div>
  ${steps(c)}
  <div class=cp-k><div><b class=cp-a>${E(totTxt(T))}</b><small>Total à décaisser</small></div><div><b>${inc.length}</b><small>Bénéficiaire(s) retenu(s)</small></div><div><b>${gel}</b><small>Profil(s) gelé(s)</small></div><div><b>${(c.vals||[]).length}/${need}</b><small>Validation(s) — ${E(valUsers().map(x=>x.nom).join(', ')||'Administrateur')}</small></div></div>
  ${c.rej&&c.st==='Brouillon'?`<div class=cp-warn>↩️ Renvoyée par ${E(c.rej.by)} le ${E(DT(c.rej.ts))} : « ${E(c.rej.m)} »</div>`:''}
  ${mode==='val'?'<div class=cp-lock>Cochez les profils à payer. <b>Décochez</b> pour geler un paiement (report au prochain cycle ou suspension) : un motif est demandé. Les totaux se mettent à jour.</div>':''}${coi}
  ${integ}
  <div class=cp-bar>${act}</div><div class=cp-bar>${tools}</div>
  <div class="tw ${ST.show||!S().set.mask?'':'cp-mask'}"><table class=cp-t><tr>${mode==='val'?'<th>Payer</th>':''}<th>Serviteur</th><th>Fonction / grade</th><th class=n>Brut</th><th class=n>Retenues</th><th class=n>Net</th><th>État</th><th></th></tr>${lineRows(c,mode)}
  <tfoot><tr>${mode==='val'?'<td></td>':''}<td colspan=4>Total retenu (${inc.length} bénéficiaire(s))</td><td class="n cp-a">${E(totTxt(T))}</td><td colspan=2></td></tr></tfoot></table></div>
  ${(c.hist||[]).length?`<details style="margin-top:8px"><summary>🕘 Historique du cycle (${c.hist.length})</summary><ul>${c.hist.slice().reverse().map(h=>`<li>${E(DT(h.ts))} — ${E(h.txt)} <small class=mut>(${E(h.by)})</small></li>`).join('')}</ul></details>`:''}
  </div>`}
const quorum=c=>{const q=Math.max(1,+S().set.quorum||1);const isB=id=>{const s=S().serv.find(x=>x.uid===id);return !!s&&c.lines.some(l=>l.sid===s.id)};const ben=(c.vals||[]).some(v=>isB(v.id))||valUsers().some(v=>isB(v.id));return S().set.coi&&ben?Math.max(q,2):q};
const hist=(c,t)=>{c.hist=c.hist||[];c.hist.push({ts:Date.now(),by:(ME()||{}).nom||'',txt:t})};
const getL=(cid,lid)=>{const c=cycOf(cid);return c?[c,c.lines.find(l=>l.id===lid)]:[null,null]};
window.cpLine=(cid,lid)=>{const [c,l]=getL(cid,lid);if(!l)return;if(!(isFin()||isVal()||mySids().includes(l.sid)))return;
  modal(`<div class=row><h3 style="margin:0">🔍 Calcul individuel — ${E(l.nom)}</h3><button type=button onclick=cpClose()>✕</button></div><p class=mut>${E(PER(c.per))} · ${E(l.fonction)} ${l.grade?'· '+E(l.grade):''}</p>${slipTable(l)}`)};
function slipTable(l){return `<table class=cp-t><tr><th>Élément</th><th>Origine</th><th class=n>Montant</th></tr><tr><td>Subside de base</td><td>${l.grade?'Barème':'Contrat'}</td><td class=n>${M(l.base,l.dev)}</td></tr>
  ${l.items.map(i=>`<tr><td>${i.k==='p'?'＋':'－'} ${E(i.lib)}</td><td><small>${E(i.src||'')}</small></td><td class=n>${i.k==='r'?'− ':''}${M(i.mt,l.dev)}</td></tr>`).join('')}
  <tr><td colspan=2>Brut</td><td class=n>${M(l.brut,l.dev)}</td></tr><tr><td colspan=2>Total des retenues</td><td class=n>− ${M(l.ret,l.dev)}</td></tr><tr><td colspan=2><b>Net à payer</b></td><td class=n><b>${M(l.net,l.dev)}</b></td></tr>${(l.advs||[]).filter(x=>x.after!=null).map(x=>`<tr><td colspan=2><small>Reste dû sur l’avance ${E(x.ref)} après cette retenue</small></td><td class=n><small>${M(x.after,l.dev)}</small></td></tr>`).join('')}</table>`}
window.cpAdj=(cid,lid)=>{const [c,l]=getL(cid,lid);if(!l||c.st!=='Brouillon'||!isFin())return;
  modal(`<div class=row><h3 style="margin:0">✏️ Ajustements du cycle — ${E(l.nom)}</h3><button type=button onclick=cpClose()>✕</button></div><p class=mut style="font-size:13px">Éléments ponctuels propres à ce serviteur et à cette période uniquement (le contrat n’est pas modifié).</p>
  <label>Primes exceptionnelles (« Libellé = montant »)</label><textarea id=cpa_p rows=2 placeholder="Prime de fin d’année = 50">${E(elTxt(l.adj.filter(x=>x.k==='p')))}</textarea>
  <label>Retenues ponctuelles</label><textarea id=cpa_r rows=2 placeholder="Avance sur subside = 40">${E(elTxt(l.adj.filter(x=>x.k==='r')))}</textarea>
  <div class=row style="gap:6px;justify-content:flex-end;margin-top:10px"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpa_ok>💾 Recalculer</button></div>`);
  G('cpa_ok').onclick=()=>{const adj=parseEl(G('cpa_p').value,'p').concat(parseEl(G('cpa_r').value,'r'));const s=S().serv.find(x=>x.id===l.sid);
    if(s&&!l.rat){const n=mkLine(s,adj,c.per,l.id);Object.assign(l,{base:n.base,items:n.items,brut:n.brut,ret:n.ret,net:n.net,neg:n.neg,adj,dev:n.dev,advs:n.advs})}else{l.adj=adj}
    hist(c,'Ajustement individuel de la ligne de '+l.nom);audit('Ajustement de la ligne de « '+l.nom+' »',c.id);SAVE();close();rr()}};
window.cpRm=async(cid,lid)=>{const [c,l]=getL(cid,lid);if(!l||c.st!=='Brouillon'||!isFin())return;if(!(await ASK('Retirer « '+l.nom+' » de cette liste ?')))return;
  if(l.rat){const pc=cycOf(l.rat.from);const pl=pc&&pc.lines.find(x=>x.id===l.rat.line);if(pl)pl.repTo=''}
  c.lines=c.lines.filter(x=>x.id!==lid);hist(c,'Ligne retirée : '+l.nom);audit('Retrait de « '+l.nom+' » de la liste',c.id);SAVE();rr()};
window.cpRefresh=async cid=>{const c=cycOf(cid);if(!c||c.st!=='Brouillon'||!isFin())return;if(!(await ASK('Recalculer la liste depuis le registre et le barème actuels ? Les ajustements du cycle sont conservés.')))return;
  const keep=new Map(c.lines.filter(l=>!l.rat).map(l=>[l.sid,l]));const el=servs().filter(s=>eligible(s,c.per));
  const old=c.lines;c.lines=old.filter(l=>l.rat);const nl=el.map(s=>{const o=keep.get(s.id);return mkLine(s,o?o.adj:[],c.per)}).concat(old.filter(l=>l.rat));c.lines=nl;hist(c,'Liste actualisée depuis le registre ('+nl.length+' ligne(s))');audit('Actualisation de la liste',c.id);SAVE();rr()};
window.cpDelC=async cid=>{const c=cycOf(cid);if(!c||c.st!=='Brouillon')return;if(!(canDel()||c.byId===(ME()||{}).id))return deny('Suppression non autorisée.');if(!(await ASK('Supprimer le brouillon de '+PER(c.per)+' ?')))return;
  c.lines.forEach(l=>{if(l.rat){const pc=cycOf(l.rat.from);const pl=pc&&pc.lines.find(x=>x.id===l.rat.line);if(pl)pl.repTo=''}});
  S().cycles=S().cycles.filter(x=>x.id!==cid);audit('Suppression du brouillon '+PER(c.per));jlog('brouillon '+PER(c.per)+' supprimé');SAVE();ST.cid='';rr()};
window.cpSubmit=async cid=>{const c=cycOf(cid);if(!c||c.st!=='Brouillon'||!isFin())return;if(!c.lines.length)return alert('La liste est vide.');
  const V=valUsers();if(!V.length&&!ADM())return alert('Aucun validateur désigné : demandez à l’administrateur de choisir le Pasteur responsable / Conseil dans ClerPay → Paramètres.');
  if(!(await ASK('Soumettre la liste de '+PER(c.per)+' ('+c.lines.length+' ligne(s)) pour validation à : '+(V.map(x=>x.nom).join(', ')||'Administrateur')+' ?')))return;
  c.st='Soumis';c.sub=Date.now();c.vals=[];c.rej=null;c.fp='';c.valIds=V.map(x=>x.id);if(!c.egl&&EG())c.egl=EG();hist(c,'Soumise pour validation');audit('Soumission pour validation',c.id);
  notify(V,'🕊️ ClerPay : la liste de paie du personnel consacré — '+PER(c.per)+' ('+c.ref+') attend votre validation. Ouvrez Finances → ClerPay.');jlog('liste '+PER(c.per)+' soumise pour validation');SAVE();TOAST('📤','Liste soumise pour validation',PER(c.per));rr()};
window.cpTog=(cid,lid,on)=>{const [c,l]=getL(cid,lid);if(!l||c.st!=='Soumis'||!canTog())return rr();
  if(S().set.coi&&mySids().includes(l.sid)){alert('Conflit d’intérêt : vous ne pouvez pas modifier votre propre ligne.');return rr()}
  const reset=()=>{if((c.vals||[]).length){c.vals=[];hist(c,'Validations précédentes annulées (liste modifiée)')}};
  if(on){l.inc=true;l.gel=null;hist(c,'Profil réintégré : '+l.nom);audit('Réintégration de « '+l.nom+' »',c.id);reset();SAVE();return rr()}
  modal(`<div class=row><h3 style="margin:0">❄ Geler le paiement — ${E(l.nom)}</h3><button type=button onclick="cpClose();cpOpen('${E(cid)}')">✕</button></div>
  <label>Décision</label><div class=cp-ck><label><input type=radio name=cpgr value=1 checked> Reporter au prochain cycle (rattrapage automatique)</label><label><input type=radio name=cpgr value=0> Suspendre pour ce cycle (pas de rattrapage)</label></div>
  <label>Motif (confidentiel, non communiqué aux autres serviteurs)</label><textarea id=cpg_m rows=3 maxlength=300></textarea><p class=err id=cpg_e></p>
  <div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick="cpClose();cpOpen('${E(cid)}')">Annuler</button><button type=button class=pri id=cpg_ok>❄ Geler ce paiement</button></div>`);
  G('cpg_ok').onclick=()=>{const m=G('cpg_m').value.trim();if(!m){G('cpg_e').textContent='Le motif est obligatoire.';return}const rep=(document.querySelector('input[name=cpgr]:checked')||{}).value==='1';
    l.inc=false;l.gel={m,rep,by:(ME()||{}).nom||'',ts:Date.now()};hist(c,'Paiement gelé ('+(rep?'reporté':'suspendu')+') : '+l.nom);audit('Gel du paiement de « '+l.nom+' »',c.id);reset();SAVE();close();rr()}};
window.cpApprove=async cid=>{const c=cycOf(cid),u=ME()||{};if(!c||c.st!=='Soumis'||!canAppr(c))return;
  if(c.byId===u.id&&S().set.sep&&!ADM())return deny('Séparation des tâches : la personne qui a préparé la liste ne peut pas l’approuver.');
  if((c.vals||[]).some(v=>v.id===u.id))return alert('Vous avez déjà approuvé cette liste.');const inc=c.lines.filter(l=>l.inc);if(!inc.length)return alert('Aucun profil coché : rien à payer.');
  const T=totTxt(totals(inc));if(!(await ASK('Approuver la liste de '+PER(c.per)+' : '+inc.length+' bénéficiaire(s), total '+T+' ?\nCette approbation vaut ordre de décaissement.')))return;
  let sg='';try{if(typeof askInput==='function'){sg=await new Promise(ok=>askInput('Signature électronique','Tapez votre nom pour signer l’approbation.',u.nom||'',v=>ok(v)))}else sg=u.nom}catch(e){sg=u.nom}if(!sg)return;
  c.vals=c.vals||[];c.vals.push({id:u.id,nom:u.nom||'',sig:sg,ts:Date.now()});hist(c,'Approbation signée par '+(u.nom||'')+' ('+c.vals.length+'/'+quorum(c)+')');audit('Approbation de la liste',c.id);
  if(c.vals.length>=quorum(c)){c.st='Validé';c.valAt=Date.now();c.fp=fp(c);hist(c,'Liste validée — ordre de décaissement émis (empreinte '+c.fp+')');
    notify(finUsers(),'✅ ClerPay : la liste de paie '+PER(c.per)+' ('+c.ref+') est validée. L’ordre de décaissement est donné : exécutez le paiement dans Finances → ClerPay.');jlog('liste '+PER(c.per)+' validée (ordre de décaissement)');TOAST('✅','Liste validée','Ordre de décaissement émis')}
  else TOAST('✔','Approbation enregistrée','En attente d’une autre validation');SAVE();rr()};
window.cpReject=cid=>{const c=cycOf(cid);if(!c||c.st!=='Soumis'||!canAppr(c))return;const go2=m=>{if(!m)return;c.st='Brouillon';c.vals=[];c.rej={m,by:(ME()||{}).nom||'',ts:Date.now()};hist(c,'Renvoyée au service financier : '+m);audit('Renvoi de la liste pour correction',c.id);
    const p=uById(c.byId);notify(p?[p]:finUsers(),'↩️ ClerPay : la liste '+PER(c.per)+' ('+c.ref+') vous est renvoyée pour correction : « '+m+' ».');jlog('liste '+PER(c.per)+' renvoyée pour correction');SAVE();rr()};
  try{askInput('Renvoyer la liste','Indiquez ce qui doit être corrigé.','',go2)}catch(e){go2(prompt('Motif du renvoi'))}};
/* --- exécution : chaque ligne est traitée isolément --- */
window.cpPay=cid=>{const c=cycOf(cid);if(!c||c.st!=='Validé'||!isFin())return;if(c.fp&&fp(c)!==c.fp)return alert('⚠ Empreinte non conforme : la liste a été modifiée après approbation. Paiement bloqué.');
  const inc=c.lines.filter(l=>l.inc),T=totals(inc);
  modal(`<div class=row><h3 style="margin:0">💳 Exécuter le paiement — ${E(PER(c.per))}</h3><button type=button onclick=cpClose()>✕</button></div>
  <div class=cp-k>${Object.keys(T).map(d=>`<div><b>${M(T[d],d)}</b><small>Total ${d}</small></div>`).join('')}<div><b>${inc.length}</b><small>Paiement(s) individuel(s)</small></div></div>
  <div class=g2><div><label>Source des fonds</label><select id=cpp_s>${['Banque','Caisse'].map(x=>`<option${x===S().set.src?' selected':''}>${x}</option>`).join('')}</select></div><div><label>Date de paiement</label><input type=date id=cpp_d value="${T0()}"></div></div>
  <p class=mut style="font-size:13px">Chaque bénéficiaire reçoit une référence propre et une notification strictement personnelle. ${S().set.sortie?'Une écriture globale (sans aucun nom) est enregistrée dans « Dépenses / Sorties » par devise.':''}</p>
  <p class=err id=cpp_e></p><div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpp_ok>💳 Confirmer le paiement</button></div>`);
  G('cpp_ok').onclick=()=>{const src=G('cpp_s').value,date=G('cpp_d').value||T0(),u=ME()||{};
    if(S().set.solde&&typeof bal==='function'){for(const d of Object.keys(T)){let disp=null;try{disp=bal(d,0)}catch(e){}if(disp!=null&&isFinite(disp)&&T[d]>disp){G('cpp_e').textContent='Solde insuffisant en '+d+' : disponible '+M(disp,d)+', à payer '+M(T[d],d)+'. Paiement non exécuté.';return}}}
    /* les retenues d'avance doivent toujours correspondre à l'encours réel */
    const badA=inc.find(l=>(l.advs||[]).some(x=>{const a=S().adv.find(y=>y.id===x.aid);return !a||a.st!=='Versée'||x.mt>a.rest+0.004}));
    if(badA){G('cpp_e').textContent='La retenue d’avance de « '+badA.nom+' » ne correspond plus à l’encours (avance soldée ou modifiée entre-temps). Renvoyez la liste en brouillon et actualisez-la.';return}
    const now=Date.now();let k=0;
    c.lines.forEach(l=>{if(l.inc){k++;l.st='Payé';l.ref=c.ref+'-'+String(k).padStart(3,'0');l.paidAt=now;l.date=date;l.src=src;l.notif={}}else{l.st=l.gel&&l.gel.rep?'Reporté':'Suspendu'}});
    /* écriture comptable anonymisée (une par devise) */
    c.sorties=[];if(S().set.sortie)safe(()=>{const d=DB();if(!Array.isArray(d.sorties))d.sorties=[];Object.keys(T).forEach(dev=>{const n=inc.filter(l=>l.dev===dev).length;const ref=(typeof nref==='function')?nref('SRT',d.sorties):'SRT-'+c.ref;const sig=(c.vals||[]).map(v=>v.sig||v.nom).join(', ');const nowS=new Date().toLocaleString('fr-FR');
      const o={id:(typeof uid==='function'?uid():ID('so')),ref,egl:c.egl,benef:'Personnel consacré (liste confidentielle ClerPay)',dept:'',motif:'Subsides pastoraux — '+PER(c.per)+' — '+n+' bénéficiaire(s) — réf. '+c.ref,montant:String(T[dev]),dev,cat:'Trésorerie',src,date,att:[],st:'Archivée',tres:u.nom||'',pas:sig,sig,dv:date,payeur:u.nom||'',dp:date,clerpay:c.id,
        h:[{s:'Créée (ClerPay)',par:c.by,d:new Date(c.ts).toLocaleString('fr-FR')},{s:'Validée',par:sig,d:new Date(c.valAt||now).toLocaleString('fr-FR')},{s:'Payée',par:u.nom||'',d:nowS}]};d.sorties.push(o);c.sorties.push(o.id)})},'sortie');
    c.st='Payé';c.paidAt=now;c.payBy=u.nom||'';safe(()=>applyAdv(c,now),'applyAdv');hist(c,'Paiement exécuté ('+k+' paiement(s) individuel(s), source : '+src+')');audit('Exécution du paiement',c.id);
    /* notifications individuelles : chaque message ne contient que les données du bénéficiaire */
    let nn=0;c.lines.filter(l=>l.st==='Payé').forEach(l=>{const s=S().serv.find(x=>x.id===l.sid);const acc=s&&s.uid&&uById(s.uid);if(acc&&(!s.canaux||s.canaux.chat!==false)){notify([acc],msgOf(c,l,s));l.notif.chat=now;nn++}});
    jlog('paiement '+PER(c.per)+' exécuté ('+k+' bénéficiaire(s)), '+nn+' notification(s) personnelle(s)');SAVE();close();TOAST('💳','Paiement exécuté',k+' paiement(s) · '+nn+' notification(s) personnelle(s)');rr();
    if(c.lines.some(l=>l.st==='Payé'&&outOf(l).length))setTimeout(()=>cpOut(c.id),250)}};
function msgOf(c,l,s){const egl=c.egl||EG()||'';return 'GEGISS · ClerPay'+(egl?' — '+egl:'')+'\nBonjour '+l.nom+', votre subside de '+PER(c.per)+' a été payé : '+M(l.net,l.dev)+'.\nRéférence : '+l.ref+' · Mode : '+((s&&s.mode)||l.mode||'—')+' · Date : '+FR(l.date)+'.'+((l.advs||[]).length?'\n'+l.advs.map(x=>'Remboursement avance '+x.ref+' retenu : '+M(x.mt,l.dev)+(x.after!=null?' · reste dû : '+M(x.after,l.dev):'')).join('\n'):'')+'\nMessage strictement personnel et confidentiel.'}
function outOf(l){const s=S().serv.find(x=>x.id===l.sid);if(!s||!s.canaux)return [];const o=[];if(s.canaux.sms&&s.tel)o.push('sms');if(s.canaux.wa&&s.tel)o.push('wa');if(s.canaux.email&&s.email)o.push('email');return o}
window.cpOut=cid=>{const c=cycOf(cid);if(!c||c.st!=='Payé'||!isFin())return;const L=c.lines.filter(l=>l.st==='Payé');
  const btn=(l,ch)=>{const s=S().serv.find(x=>x.id===l.sid)||{};const done=l.notif&&l.notif[ch];const lb={sms:'📱 SMS',wa:'🟢 WhatsApp',email:'✉️ E-mail'}[ch];
    return `<button type=button ${done?'class=ok title="Envoyé le '+E(DT(done))+'"':''} onclick="cpSend('${E(c.id)}','${E(l.id)}','${ch}')">${done?'✔ ':''}${lb}</button>`};
  modal(`<div class=row><h3 style="margin:0">📨 Notifications individuelles — ${E(PER(c.per))}</h3><button type=button onclick=cpClose()>✕</button></div>
  <p class=mut style="font-size:13px">Chaque bouton ouvre un message prérempli adressé à <b>un seul</b> bénéficiaire, contenant uniquement son montant, sa période et sa référence (aucun envoi groupé, aucun destinataire en copie). Les notifications du portail GEGISS ont été envoyées automatiquement.</p>
  <table class=cp-t><tr><th>Bénéficiaire</th><th>Portail</th><th>Canaux externes</th></tr>${L.map(l=>`<tr><td><b>${E(l.nom)}</b><br><small class=mut>${E(l.ref)}</small></td><td>${l.notif&&l.notif.chat?'✔ '+E(DT(l.notif.chat)):'<small class=mut>Pas de compte lié</small>'}</td><td><div class=cp-bar style="margin:0">${outOf(l).map(ch=>btn(l,ch)).join('')||'<small class=mut>Aucun canal configuré</small>'}</div></td></tr>`).join('')}</table>`)};
window.cpSend=(cid,lid,ch)=>{const [c,l]=getL(cid,lid);if(!l||!isFin())return;const s=S().serv.find(x=>x.id===l.sid);if(!s)return;const t=msgOf(c,l,s);const tel=String(s.tel||'').replace(/[^\d+]/g,'');
  const url=ch==='sms'?'sms:'+tel+'?body='+encodeURIComponent(t):ch==='wa'?'https://wa.me/'+tel.replace(/\D/g,'')+'?text='+encodeURIComponent(t):'mailto:'+encodeURIComponent(s.email)+'?subject='+encodeURIComponent('Paiement de votre subside — '+PER(c.per))+'&body='+encodeURIComponent(t);
  try{window.open(url,'_blank')}catch(e){location.href=url}l.notif=l.notif||{};l.notif[ch]=Date.now();audit('Notification '+ch+' envoyée à « '+l.nom+' »',c.id);SAVE();cpOut(cid)};
window.cpSlip=(cid,lid)=>{const [c,l]=getL(cid,lid);if(!l)return;if(!(isFin()||mySids().includes(l.sid)))return deny('Bulletin strictement personnel.');
  printHTML('Bulletin de subside — '+PER(c.per),`<p><b>Bénéficiaire :</b> ${E(l.nom)}<br><b>Fonction :</b> ${E(l.fonction)} ${l.grade?'— '+E(l.grade):''}<br><b>Référence :</b> ${E(l.ref||'—')}<br><b>Date de paiement :</b> ${E(FR(l.date))} · <b>Mode :</b> ${E(l.mode||'—')}</p>${slipTable(l)}<div class=sig><div>Le service financier</div><div>Le bénéficiaire</div></div>${vcode(docReg('Bulletin de subside',l.nom+' — '+PER(c.per)+' ('+(l.ref||'')+')',l.sid,[l.id,r2(l.net),l.dev,c.fp]))}`)};
window.cpPrint=cid=>{const c=cycOf(cid);if(!c||!(isFin()||isVal()))return;const inc=c.lines.filter(l=>l.inc);
  printHTML('État collectif de paie — '+PER(c.per)+' ('+c.ref+') — '+c.st,`<table><tr><th>#</th><th>Serviteur</th><th>Fonction</th><th class=n>Brut</th><th class=n>Retenues</th><th class=n>Net</th><th>État</th></tr>${c.lines.map((l,i)=>`<tr><td>${i+1}</td><td>${E(l.nom)}</td><td>${E(l.fonction)}</td><td class=n>${M(l.brut,l.dev)}</td><td class=n>${M(l.ret,l.dev)}</td><td class=n><b>${M(l.net,l.dev)}</b></td><td>${l.inc?(l.ref?E(l.ref):'Inclus'):'Gelé'}</td></tr>`).join('')}<tr><td colspan=5><b>Total retenu (${inc.length})</b></td><td class=n colspan=2><b>${E(totTxt(totals(inc)))}</b></td></tr></table>
  <p style="font-size:12px">Préparé par ${E(c.by)} le ${E(DT(c.ts))}. ${(c.vals||[]).map(v=>'Approuvé par '+E(v.nom)+' le '+E(DT(v.ts))).join(' · ')}${c.fp?' · Empreinte '+E(c.fp):''}</p><div class=sig><div>Le service financier</div><div>Le Pasteur responsable / Conseil</div></div>`)};
window.cpCsv=cid=>{const c=cycOf(cid);if(!c||!isFin())return;const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const rows=[['Référence','Bénéficiaire','Mode','Compte','Net','Devise','Période']].concat(c.lines.filter(l=>l.inc).map(l=>{const s=S().serv.find(x=>x.id===l.sid)||{};return [l.ref||'',l.nom,s.mode||'',s.compte||'',String(l.net).replace('.',','),l.dev,c.per]}));
  const b=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ClerPay_'+c.ref+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);audit('Export CSV de la liste',c.id)};

/* =====================================================================
   C. PARAMÈTRES ET JOURNAL
   ===================================================================== */
function setTab(){const s=S().set,adm=ADM();const us=users().filter(u=>u.role!=='admin'&&(!EG()||!u.eglise||sameE(u.eglise,EG())));
  return `<div class=card><h3 style="margin:0 0 6px">⚙️ Paramètres ClerPay</h3>${adm?'':'<p class=mut>Seul l’administrateur peut modifier ces paramètres.</p>'}
  <label style="font-weight:600">Validateurs (Pasteur responsable / Conseil de validation)</label><p class=mut style="font-size:13px">Sans choix explicite, les comptes « Pasteur » de l’église valident.</p>
  <div class=cp-ck style="max-height:200px;overflow:auto;border:1px solid var(--line,#dfe5ea);border-radius:8px;padding:6px">${us.map(u=>`<label style="display:flex"><input type=checkbox class=cpv value="${E(u.id)}"${s.val.includes(u.id)?' checked':''}${adm?'':' disabled'}> ${E(u.nom)} <small class=mut>(${E((()=>{try{return roleLabel(u.role)}catch(e){return u.role}})())})</small></label>`).join('')||'<small class=mut>Aucun compte.</small>'}</div>
  <div class=g2><div><label style="font-weight:600">Nombre d’approbations requises</label><select id=cpq${adm?'':' disabled'}>${[1,2,3].map(n=>`<option${+s.quorum===n?' selected':''} value=${n}>${n}${n>1?' (Conseil)':''}</option>`).join('')}</select></div><div><label style="font-weight:600">Devise par défaut</label><select id=cpdv${adm?'':' disabled'}>${DEVS.map(d=>`<option${d===s.dev?' selected':''}>${d}</option>`).join('')}</select></div></div>
  <div class=cp-ck style="margin-top:10px;display:grid;gap:4px">
   <label><input type=checkbox id=cpsep${s.sep?' checked':''}${adm?'':' disabled'}> Séparation des tâches : celui qui prépare la liste ne peut pas l’approuver</label>
   <label><input type=checkbox id=cpcoi${s.coi?' checked':''}${adm?'':' disabled'}> Conflit d’intérêt : un validateur ne modifie pas sa propre ligne ; s’il est bénéficiaire, une seconde approbation est exigée</label>
   <label><input type=checkbox id=cpso${s.sortie?' checked':''}${adm?'':' disabled'}> Enregistrer l’écriture globale anonymisée dans « Dépenses / Sorties »</label>
   <label><input type=checkbox id=cpsl${s.solde?' checked':''}${adm?'':' disabled'}> Bloquer le paiement si le solde de trésorerie est insuffisant</label>
   <label><input type=checkbox id=cpmk${s.mask?' checked':''}${adm?'':' disabled'}> Masquer les montants à l’écran par défaut (protection contre les regards indiscrets)</label>
   <label><input type=checkbox id=cparq${s.advReq?' checked':''}${adm?'':' disabled'}> Les serviteurs peuvent demander eux-mêmes une avance depuis « Mes subsides »</label></div>
  <h4 style="margin:12px 0 4px">💵 Avances sur subside</h4><div class=g2><div><label style="font-weight:600">Plafond de retenue mensuelle (% du net)</label><input id=cpacap type=number min=5 max=100 value="${E(s.advCap)}"${adm?'':' disabled'}></div><div><label style="font-weight:600">Montant maximal (× le net mensuel)</label><input id=cpamax type=number min=0.5 max=24 step=0.5 value="${E(s.advMax)}"${adm?'':' disabled'}></div></div>
  <label style="font-weight:600">Durée maximale de remboursement (mois)</label><input id=cpamn type=number min=1 max=60 value="${E(s.advMaxN)}"${adm?'':' disabled'} style="max-width:160px">
  ${adm?`<div class=row style="justify-content:flex-end;margin-top:10px"><button type=button class=pri onclick="cpSet()">💾 Enregistrer les paramètres</button></div>`:''}</div>
  <div class=card><h3 style="margin:0 0 6px">🔐 Confidentialité appliquée</h3><ul style="font-size:13px;margin:0;padding-left:18px">
  <li>Un bénéficiaire ne voit que ses propres paiements (« Mes subsides ») ; aucune liste collective ne lui est accessible.</li>
  <li>La vue collective est réservée au service financier, aux validateurs désignés et à l’administrateur.</li>
  <li>Chaque notification est adressée à une seule personne et ne mentionne jamais les autres membres de la liste.</li>
  <li>L’écriture comptable dans « Dépenses / Sorties » est globale, sans aucun nom ; le journal général ne contient aucun montant individuel.</li>
  <li>L’empreinte d’intégrité bloque tout paiement d’une liste modifiée après son approbation.</li></ul></div>`}
window.cpSet=()=>{if(!ADM())return deny('Réservé à l’administrateur.');const s=S().set;s.val=[...document.querySelectorAll('.cpv:checked')].map(x=>x.value);s.quorum=+G('cpq').value||1;s.dev=G('cpdv').value;
  s.sep=G('cpsep').checked;s.coi=G('cpcoi').checked;s.sortie=G('cpso').checked;s.solde=G('cpsl').checked;s.mask=G('cpmk').checked;s.advReq=G('cparq').checked;s.advCap=Math.min(100,Math.max(5,+G('cpacap').value||33));s.advMax=Math.max(0.5,+G('cpamax').value||3);s.advMaxN=Math.max(1,Math.round(+G('cpamn').value||12));audit('Paramètres ClerPay modifiés');jlog('paramètres modifiés');SAVE();TOAST('💾','Paramètres enregistrés','');rr()};
function audTab(){const L=S().audit.filter(a=>!EG()||!a.egl||sameE(a.egl,EG())).slice(-400).reverse();
  return `<div class=card><h3 style="margin:0 0 6px">🧾 Journal ClerPay</h3><p class=mut style="font-size:13px">Traçabilité des actions (sans montants).</p>${L.length?`<div class=tw><table class=cp-t><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Cycle</th></tr>${L.map(a=>{const c=cycOf(a.cyc);return `<tr><td>${E(DT(a.ts))}</td><td>${E(a.by)}</td><td>${E(a.act)}</td><td>${c?E(c.ref):''}</td></tr>`}).join('')}</table></div>`:'<p class=mut>Aucune action enregistrée.</p>'}</div>`}

/* =====================================================================
   D. PORTAIL BÉNÉFICIAIRE « MES SUBSIDES » (isolation stricte)
   ===================================================================== */
function myLines(){const ids=new Set(mySids());const out=[];S().cycles.forEach(c=>{if(c.st!=='Payé')return;(c.lines||[]).forEach(l=>{if(ids.has(l.sid)&&['Payé','Reporté','Suspendu'].includes(l.st))out.push({c,l})})});
  return out.sort((a,b)=>(b.c.per+(b.l.paidAt||0)).localeCompare(a.c.per+(a.l.paidAt||0)))}
function benPage(){const L=myLines(),paid=L.filter(x=>x.l.st==='Payé');const last=paid[0];const y=T0().slice(0,4);const T=totals(paid.filter(x=>x.c.per.slice(0,4)===y).map(x=>x.l));
  if(!isBen())return `<div class=card><h2>🧾 Mes subsides</h2><p class=mut>Votre compte n’est lié à aucune fiche du personnel consacré. Contactez le service financier.</p></div>`;
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h2 style="margin:0">🧾 Mes subsides</h2><span style="display:flex;gap:6px;flex-wrap:wrap">${[+y,+y-1].map(v=>`<button type=button onclick="cpAnnual('',${v})">📄 Relevé annuel ${v}</button>`).join('')}</span></div><p class=mut>Espace strictement personnel : vous seul voyez ces informations.</p>
  <div class=cp-k><div><b>${last?M(last.l.net,last.l.dev):'—'}</b><small>Dernier paiement${last?' — '+E(PER(last.c.per)):''}</small></div><div><b>${E(totTxt(T))}</b><small>Cumul ${y}</small></div><div><b>${paid.length}</b><small>Paiement(s) reçu(s)</small></div></div></div>
  <div class=card><h3 style="margin:0 0 6px">Historique de mes paiements</h3>${L.length?`<div class=tw><table class=cp-t><tr><th>Période</th><th class=n>Net</th><th>Référence</th><th>Date</th><th>État</th><th></th></tr>${L.map(({c,l})=>`<tr><td><b>${E(PER(c.per))}</b>${l.rat?'<br><small class=mut>Rattrapage de '+E(PER(l.rat.per))+'</small>':''}</td><td class=n>${l.st==='Payé'?M(l.net,l.dev):'—'}</td><td>${E(l.ref||'—')}</td><td>${l.st==='Payé'?E(FR(l.date)):'—'}</td><td>${l.st==='Payé'?'<span class="cp-s pay">Payé</span>':l.st==='Reporté'?'<span class="cp-s gel">Reporté au cycle suivant</span>':'<span class="cp-s gel">Non versé ce mois</span>'}${l.ack?'<br><small class=mut>✔ Reçu confirmé le '+E(DT(l.ack))+'</small>':''}</td>
   <td style="white-space:nowrap">${l.st==='Payé'?`<button type=button onclick="cpLine('${E(c.id)}','${E(l.id)}')">🔍 Détail</button> <button type=button onclick="cpSlip('${E(c.id)}','${E(l.id)}')">🖨 Bulletin</button>${l.ack?'':` <button type=button class=pri onclick="cpAck('${E(c.id)}','${E(l.id)}')">✔ Confirmer la réception</button>`}`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucun paiement enregistré pour le moment.</p>'}</div>`+benAdv()}
window.cpAck=(cid,lid)=>{const [c,l]=getL(cid,lid);if(!l||!mySids().includes(l.sid))return;l.ack=Date.now();audit('Accusé de réception de « '+l.nom+' »',cid);SAVE();TOAST('✔','Réception confirmée',l.ref);rr()};

/* =====================================================================
   F. AVANCES SUR SUBSIDE ET REMBOURSEMENTS MENSUELS (V1.56)
   Circuit : Demande (service financier ou serviteur) → Approbation (validateur) → Versement (service financier)
             → retenue mensuelle automatique dans la paie → Soldée.
   - Mensualité retenue seulement quand la ligne de paie est réellement payée (un paiement gelé ne retient rien).
   - Plafond de retenue (% du net avant remboursement) pour protéger le serviteur ; le solde est reporté.
   - Suspension d'une échéance, rééchelonnement, remboursement direct (caisse / banque), annulation avant versement.
   - Écritures comptables anonymisées ; le serviteur ne voit que ses propres avances.
   ===================================================================== */
const AST={Demandée:'<span class="cp-s sou">⏳ Demandée</span>',Approuvée:'<span class="cp-s val">✅ Approuvée — à verser</span>',Versée:'<span class="cp-s pay">💵 En remboursement</span>',Soldée:'<span class=cp-s>✔ Soldée</span>',Refusée:'<span class="cp-s rej">✕ Refusée</span>',Annulée:'<span class=cp-s>Annulée</span>'};
const advL=()=>S().adv.filter(inEg);
const advOf=sid=>S().adv.filter(a=>a.sid===sid&&a.st==='Versée'&&a.rest>0.004);
const nextPer=p=>{const d=new Date(p+'-01T00:00');d.setMonth(d.getMonth()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
/* montants déjà réservés pour une avance dans des listes non encore payées (évite une double retenue) */
function reserved(aid,exLine){let t=0;S().cycles.forEach(c=>{if(c.st==='Payé')return;(c.lines||[]).forEach(l=>{if(l.id===exLine)return;(l.advs||[]).forEach(x=>{if(x.aid===aid)t+=+x.mt||0})})});return r2(t)}
const nPaid=a=>(a.rb||[]).filter(x=>x.t==='paie').length;
function advDeduct(s,per,net,exLine){const cap=r2(net*Math.min(100,Math.max(1,+S().set.advCap||100))/100);let room=cap;const out=[];
  advOf(s.id).filter(a=>a.debut<=per&&!(a.susp||[]).includes(per)).sort((a,b)=>String(a.debut+a.ts).localeCompare(String(b.debut+b.ts))).forEach(a=>{
    const avail=r2(a.rest-reserved(a.id,exLine));if(avail<=0.004)return;let mt=r2(Math.min(+a.mens||avail,avail)),capd=false;
    if(mt>room){mt=r2(Math.max(0,room));capd=true}if(mt<=0.004)return;room=r2(room-mt);
    const k=nPaid(a)+1,n=Math.max(k,Math.ceil(r2(a.rest)/(+a.mens||a.rest))+nPaid(a));
    out.push({aid:a.id,ref:a.ref,mt,capd,lib:'Remboursement avance '+a.ref+' (échéance '+k+'/'+n+')'+(capd?' — plafonnée':'')})});return out}
function withAdv(s,n,per,exLine){const ad=advDeduct(s,per,n.net,exLine);if(!ad.length){n.advs=[];return n}const sum=r2(ad.reduce((t,x)=>t+x.mt,0));
  n.items=n.items.concat(ad.map(x=>({lib:x.lib,mt:x.mt,k:'r',src:'Avance'})));n.ret=r2(n.ret+sum);n.net=r2(Math.max(0,n.net-sum));n.advs=ad;return n}
/* rattrapage d'un mois reporté : l'échéance non retenue est simplement décalée (pas de double retenue) */
function stripAdv(l){const sum=r2((l.advs||[]).reduce((t,x)=>t+(+x.mt||0),0));if(!sum)return l;l.items=(l.items||[]).filter(i=>i.src!=='Avance');l.ret=r2(l.ret-sum);l.net=r2(l.net+sum);l.advs=[];return l}
/* application après paiement effectif de la paie */
function applyAdv(c,now){(c.lines||[]).filter(l=>l.st==='Payé').forEach(l=>(l.advs||[]).forEach(x=>{const a=S().adv.find(y=>y.id===x.aid);if(!a||a.st!=='Versée')return;
  a.rb=a.rb||[];if(a.rb.some(r=>r.lid===l.id))return;const mt=r2(Math.min(x.mt,a.rest));a.rb.push({t:'paie',per:c.per,cid:c.id,lid:l.id,ref:l.ref,mt,ts:now});a.rest=r2(a.rest-mt);x.after=a.rest;
  ahist(a,'Échéance retenue sur la paie de '+PER(c.per)+' (réf. '+l.ref+')');
  if(a.rest<=0.004){a.rest=0;a.st='Soldée';a.sold=now;ahist(a,'Avance soldée');const s=S().serv.find(z=>z.id===a.sid);const acc=s&&s.uid&&uById(s.uid);
    if(acc)notify([acc],'✅ GEGISS · ClerPay — Bonjour '+a.nom+', votre avance '+a.ref+' est entièrement remboursée. Vous pouvez imprimer votre attestation de solde depuis « Mes subsides ». Message strictement personnel.')}
  else if(a.rest<=(+a.mens||0)+0.004){const s=S().serv.find(z=>z.id===a.sid);const acc=s&&s.uid&&uById(s.uid);if(acc)notify([acc],'GEGISS · ClerPay — Bonjour '+a.nom+', la prochaine retenue de '+M(a.rest,a.dev)+' soldera votre avance '+a.ref+'. Message strictement personnel.')}}))}
const ahist=(a,t)=>{a.hist=a.hist||[];a.hist.push({ts:Date.now(),by:(ME()||{}).nom||'',txt:t})};
const estNet=s=>calc(s).net;
function schedule(a){/* échéancier prévisionnel */const out=[];const v=a.st==='Versée';let rest=r2(v?a.rest:a.mt),p=a.debut;
  if(v){const T=T0().slice(0,7);if(p<T)p=T;const last=(a.rb||[]).filter(x=>x.t==='paie').map(x=>x.per).sort().pop();if(last&&p<=last)p=nextPer(last)}
  while(rest>0.004&&out.length<120){if(!(a.susp||[]).includes(p)){const m=r2(Math.min(+a.mens||rest,rest));out.push({per:p,mt:m,after:r2(rest-m)});rest=r2(rest-m)}else out.push({per:p,mt:0,after:rest,susp:1});p=nextPer(p)}return out}
const progress=a=>{const p=a.mt?Math.round((1-(a.rest/a.mt))*100):0;return `<div style="background:#eef0f2;border-radius:6px;height:8px;min-width:80px;overflow:hidden" title="${p} % remboursé"><div style="width:${Math.max(0,Math.min(100,p))}%;height:100%;background:#1e6b40"></div></div><small class=mut>${p} %</small>`};
function advTab(){const L=advL().sort((a,b)=>(b.ts||0)-(a.ts||0)),fin=isFin(),u=ME()||{};const act=L.filter(a=>a.st==='Versée'),enc={};act.forEach(a=>{enc[a.dev]=r2((enc[a.dev]||0)+a.rest)});
  const per=T0().slice(0,7),ech={};act.forEach(a=>{if(a.debut<=per&&!(a.susp||[]).includes(per)){ech[a.dev]=r2((ech[a.dev]||0)+Math.min(a.mens,a.rest))}});
  const btn=(a)=>{const b=[];const mine=mySids().includes(a.sid);
    b.push(`<button type=button title="Échéancier et historique" onclick="cpAdvView('${E(a.id)}')">🔍</button>`);
    if(a.st==='Demandée'&&isVal()&&!mine&&!(a.byId===u.id&&S().set.sep&&!ADM()))b.push(`<button type=button class=pri onclick="cpAdvAppr('${E(a.id)}')">✅ Approuver</button><button type=button class=ko onclick="cpAdvRef('${E(a.id)}')">✕ Refuser</button>`);
    if(a.st==='Approuvée'&&fin)b.push(`<button type=button class=pri onclick="cpAdvPay('${E(a.id)}')">💵 Verser</button>`);
    if(['Demandée','Approuvée'].includes(a.st)&&(fin||a.byId===u.id))b.push(`<button type=button onclick="cpAdvCancel('${E(a.id)}')">Annuler</button>`);
    if(a.st==='Soldée')b.push(`<button type=button title="Attestation de solde" onclick="cpAdvCert('${E(a.id)}')">📜</button>`);
    if(a.st==='Versée'&&fin)b.push(`<button type=button title="Remboursement direct" onclick="cpAdvDirect('${E(a.id)}')">💰</button><button type=button title="Suspendre une échéance" onclick="cpAdvSusp('${E(a.id)}')">⏸</button><button type=button title="Rééchelonner" onclick="cpAdvResch('${E(a.id)}')">🔁</button>`);
    return b.join(' ')};
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">💵 Avances sur subside & remboursements mensuels</h3><span style="display:flex;gap:6px;flex-wrap:wrap"><button type=button onclick="cpAdvReport('')">📊 Rapport mensuel</button>${fin?`<button type=button class=pri onclick="cpAdvNew('')">＋ Nouvelle avance</button>`:''}</span></div>
  <p class=mut style="font-size:13px">Une avance approuvée et versée est remboursée automatiquement par une retenue mensuelle sur la liste de paie. La retenue n’a lieu que si la paie du mois est effectivement payée ; elle est plafonnée à ${E(S().set.advCap)} % du net du mois.</p>
  <div class=cp-k><div><b class=cp-a>${E(totTxt(enc))}</b><small>Encours restant dû</small></div><div><b>${act.length}</b><small>Avance(s) en remboursement</small></div><div><b class=cp-a>${E(totTxt(ech))}</b><small>Échéances de ${E(PER(per))}</small></div><div><b>${L.filter(a=>a.st==='Demandée').length} / ${L.filter(a=>a.st==='Approuvée').length}</b><small>À approuver / à verser</small></div></div>
  ${L.length?`<div class=tw><table class=cp-t><tr><th>Serviteur</th><th>Référence</th><th class=n>Montant</th><th class=n>Mensualité</th><th class=n>Reste dû</th><th>Progression</th><th>Début des retenues</th><th>Statut</th><th></th></tr>${L.map(a=>`<tr><td><b>${E(a.nom)}</b><br><small class=mut>${E(a.motif||'')}</small></td><td>${E(a.ref)}<br><small class=mut>${E(FR(a.date))}${a.src==='ben'?' · demandée par le serviteur':''}</small></td><td class="n cp-a">${M(a.mt,a.dev)}</td><td class="n cp-a">${M(a.mens,a.dev)}<br><small class=mut>${E(a.n)} mois</small></td><td class="n cp-a"><b>${M(a.rest,a.dev)}</b></td><td>${['Versée','Soldée'].includes(a.st)?progress(a):'—'}</td><td>${E(PER(a.debut))}${(a.susp||[]).length?'<br><small class=mut>⏸ '+a.susp.map(PER).map(E).join(', ')+'</small>':''}</td><td>${AST[a.st]||E(a.st)}</td><td style="white-space:nowrap">${btn(a)}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune avance enregistrée.</p>'}</div>`}
/* --- rapport mensuel des avances et remboursements --- */
const prevPer=p=>{const d=new Date(p+'-01T00:00');d.setMonth(d.getMonth()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const moOf=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const evMo=(a,r)=>r.t==='paie'?r.per:moOf(r.ts);
const paidMo=a=>a.paid?String(a.paid.date||'').slice(0,7)||moOf(a.paid.ts):'';
function advReport(M,sid){const pool=advL().filter(a=>!sid||a.sid===sid),pid=new Set(pool.map(a=>a.id));const rows=[],tot={},add=(d,k,v)=>{tot[d]=tot[d]||{ouv:0,ver:0,paie:0,dir:0,clo:0,prev:0,n:0};tot[d][k]=r2(tot[d][k]+v)};
  pool.forEach(a=>{const pm=paidMo(a);if(!pm||pm>M)return;const rb=a.rb||[];
    const sumB=f=>r2(rb.filter(f).reduce((s,r)=>s+(+r.mt||0),0));
    const ouv=pm<M?r2(a.mt-sumB(r=>evMo(a,r)<M)):0,ver=pm===M?r2(a.mt):0;
    const paie=sumB(r=>r.t==='paie'&&evMo(a,r)===M),dir=sumB(r=>r.t==='direct'&&evMo(a,r)===M),clo=r2(ouv+ver-paie-dir);
    if(ouv<=0.004&&ver<=0.004&&paie<=0&&dir<=0)return;
    const susp=(a.susp||[]).includes(M),due=a.debut<=M&&!susp&&(ouv+ver)>0.004;const prev=due?r2(Math.min(+a.mens||0,ouv+ver)):0;
    const cyc=S().cycles.find(c=>c.per===M&&c.st==='Payé'&&inEg(c));let note='';
    if(susp)note='⏸ Échéance suspendue';else if(a.debut>M)note='Retenues à partir de '+PER(a.debut);
    else if(prev>0&&paie<=0&&!cyc)note='Paie du mois non encore payée';else if(prev>0&&paie<=0)note='Aucune retenue (serviteur gelé ou absent de la liste)';
    else if(paie+0.004<prev)note='Retenue plafonnée à '+S().set.advCap+' % du net';
    if(clo<=0.004)note=(note?note+' · ':'')+'✅ Soldée';
    rows.push({a,ouv,ver,paie,dir,clo,prev,note});const d=a.dev;add(d,'ouv',ouv);add(d,'ver',ver);add(d,'paie',paie);add(d,'dir',dir);add(d,'clo',clo);add(d,'prev',prev);tot[d].n++});
  rows.sort((x,y)=>String(x.a.nom).localeCompare(y.a.nom));
  const dem=pool.filter(a=>moOf(a.ts)===M),cnt=st=>dem.filter(a=>st.includes(a.st)).length;
  /* rapprochement avec la comptabilité générale (sorties / entrées anonymisées) */
  const d=DB()||{},sorM={},entM={};(d.sorties||[]).filter(s=>s.clerpayAdv&&String(s.date||'').slice(0,7)===M&&pid.has(s.clerpayAdv)).forEach(s=>{sorM[s.dev]=r2((sorM[s.dev]||0)+(+s.montant||0))});
  (d.entrees||[]).filter(e=>e.clerpayAdv&&String(e.date||'').slice(0,7)===M&&pid.has(e.clerpayAdv)).forEach(e=>{entM[e.dev]=r2((entM[e.dev]||0)+(+e.montant||0))});
  return {M,sid:sid||'',rows,tot,dem:{n:dem.length,att:cnt(['Demandée','Approuvée']),ok:cnt(['Versée','Soldée']),ko:cnt(['Refusée','Annulée'])},sorM,entM}}
const T=(R,k)=>{const o={};Object.keys(R.tot).forEach(d=>o[d]=R.tot[d][k]);return o};
function repBody(R,print){const m=(v,d)=>v?M(v,d):'—';const cls=print?'':' cp-a';
  const devs=Object.keys(R.tot);const rec=devs.map(d=>{const okS=Math.abs((R.sorM[d]||0)-R.tot[d].ver)<0.01,okE=Math.abs((R.entM[d]||0)-R.tot[d].dir)<0.01;
    return `<tr><td>${E(d)}</td><td class=n>${M(R.tot[d].ver,d)}</td><td class=n>${M(R.sorM[d]||0,d)}</td><td>${okS?'✅':'⚠ écart'}</td><td class=n>${M(R.tot[d].dir,d)}</td><td class=n>${M(R.entM[d]||0,d)}</td><td>${okE?'✅':'⚠ écart'}</td></tr>`}).join('');
  return `<div class=cp-k><div><b class="${cls}">${E(totTxt(T(R,'ouv')))}</b><small>Encours au 1er du mois</small></div><div><b class="${cls}">${E(totTxt(T(R,'ver')))}</b><small>Avances versées</small></div><div><b class="${cls}">${E(totTxt(T(R,'paie')))}</b><small>Retenues sur la paie</small></div><div><b class="${cls}">${E(totTxt(T(R,'dir')))}</b><small>Remboursements directs</small></div><div><b class="${cls}">${E(totTxt(T(R,'clo')))}</b><small>Encours en fin de mois</small></div><div><b>${R.dem.n}</b><small>Demande(s) du mois · ${R.dem.ok} versée(s), ${R.dem.att} en cours, ${R.dem.ko} refusée(s)/annulée(s)</small></div></div>
  ${R.rows.length?`<div class=tw><table class=cp-t><tr><th>Serviteur</th><th>Avance</th><th class=n>Encours début</th><th class=n>Versé</th><th class=n>Échéance prévue</th><th class=n>Retenu sur paie</th><th class=n>Remb. direct</th><th class=n>Encours fin</th><th>Observation</th></tr>
  ${R.rows.map(x=>`<tr><td><b>${E(x.a.nom)}</b></td><td>${E(x.a.ref)}<br><small class=mut>${M(x.a.mt,x.a.dev)} · ${E(x.a.n)} mois</small></td><td class="n${cls}">${m(x.ouv,x.a.dev)}</td><td class="n${cls}">${m(x.ver,x.a.dev)}</td><td class="n${cls}">${m(x.prev,x.a.dev)}</td><td class="n${cls}">${m(x.paie,x.a.dev)}</td><td class="n${cls}">${m(x.dir,x.a.dev)}</td><td class="n${cls}"><b>${M(x.clo,x.a.dev)}</b></td><td><small>${E(x.note)}</small></td></tr>`).join('')}
  ${devs.map(d=>{const t=R.tot[d];return `<tr><td colspan=2><b>Total ${E(d)} (${t.n})</b></td><td class="n${cls}"><b>${M(t.ouv,d)}</b></td><td class="n${cls}"><b>${M(t.ver,d)}</b></td><td class="n${cls}"><b>${M(t.prev,d)}</b></td><td class="n${cls}"><b>${M(t.paie,d)}</b></td><td class="n${cls}"><b>${M(t.dir,d)}</b></td><td class="n${cls}"><b>${M(t.clo,d)}</b></td><td><small>${t.prev>t.paie+0.004?'Écart prévu / retenu : '+M(r2(t.prev-t.paie),d):''}</small></td></tr>`}).join('')}</table></div>
  <h4 style="margin:12px 0 4px">Rapprochement avec la comptabilité générale</h4><div class=tw><table class=cp-t><tr><th>Devise</th><th class=n>Avances versées</th><th class=n>Sorties ClerPay</th><th></th><th class=n>Remb. directs</th><th class=n>Entrées ClerPay</th><th></th></tr>${rec}</table></div>
  <p class=mut style="font-size:12px">Contrôle : encours début + versé − retenu − remboursé = encours fin. Les retenues sur paie sont rattachées au mois de la paie ; les versements et remboursements directs à leur date.</p>`
  :'<p class=mut>Aucun mouvement d’avance pour ce mois.</p>'}`}
const repSid=()=>{const v=ST.repSid||'';return v&&S().adv.some(a=>a.sid===v&&inEg(a))?v:''};
const repWho=sid=>sid?((S().serv.find(x=>x.id===sid)||{}).nom||'—'):'Tous les serviteurs';
window.cpAdvRepSid=v=>{ST.repSid=v||'';cpAdvReport((G('cprp_m')||{}).value||T0().slice(0,7))};
window.cpAdvReport=M=>{if(!(isFin()||isVal()))return deny('Accès réservé au service financier et aux validateurs.');M=M||T0().slice(0,7);const sid=repSid(),R=advReport(M,sid);
  const opts=[...new Map(advL().filter(a=>a.st!=='Annulée').map(a=>[a.sid,a.nom])).entries()].sort((x,y)=>String(x[1]).localeCompare(String(y[1]),'fr'));
  modal(`<div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">📊 Rapport mensuel des avances — ${E(PER(M))}</h3><button type=button onclick=cpClose()>✕</button></div>
  <div class=row style="gap:6px;flex-wrap:wrap;justify-content:flex-start;margin:6px 0"><button type=button onclick="cpAdvReport('${E(prevPer(M))}')">◀</button><input type=month id=cprp_m value="${E(M)}" onchange="cpAdvReport(this.value)" style="max-width:170px"><button type=button onclick="cpAdvReport('${E(nextPer(M))}')">▶</button><select id=cprp_s onchange="cpAdvRepSid(this.value)" style="max-width:240px" aria-label="Filtrer par serviteur"><option value="">👥 Tous les serviteurs</option>${opts.map(([k,n])=>`<option value="${E(k)}"${k===sid?' selected':''}>${E(n)}</option>`).join('')}</select>
  <button type=button onclick="cpAdvRepPrint('${E(M)}')">🖨 Imprimer</button><button type=button onclick="cpAdvYear('${E(M.slice(0,4))}')">📅 Synthèse annuelle ${E(M.slice(0,4))}</button><button type=button class=pri onclick="cpAdvRepPdf('${E(M)}')">📄 Export PDF</button>${isFin()?`<button type=button onclick="cpAdvRepCsv('${E(M)}')">⬇ Export CSV</button>`:''}</div>${sid?`<p class=cp-warn style="font-size:12.5px;margin:4px 0">Filtre actif : <b>${E(repWho(sid))}</b> — <a href="#" onclick="cpAdvRepSid('');return false">afficher tous les serviteurs</a></p>`:''}
  <p class=cp-lock style="font-size:12px">🔒 Document confidentiel : réservé au service financier et aux validateurs. Ne pas diffuser aux serviteurs.</p>${repBody(R,false)}`).firstChild.style.width='min(1150px,100%)';audit('Consultation du rapport des avances '+M+(sid?' — '+repWho(sid):''))};
window.cpAdvRepPrint=M=>{if(!(isFin()||isVal()))return;const sid=repSid(),R=advReport(M,sid);
  printHTML('Rapport mensuel des avances et remboursements — '+PER(M)+(sid?' — '+repWho(sid):''),`<style>.cp-k{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.cp-k div{border:1px solid #999;padding:6px}.cp-k b{display:block;font-size:15px}.cp-k small{font-size:11px}h4{margin:14px 0 4px}</style><p style="font-size:12px">Usage interne du service financier et des validateurs.</p>${repBody(R,true)}<p style="font-size:12px">Édité par ${E((ME()||{}).nom||'')} le ${E(DT(Date.now()))}.</p><div class=sig><div>Le service financier</div><div>Le Pasteur responsable / Conseil</div></div>`);audit('Impression du rapport des avances '+M)};
window.cpAdvRepCsv=M=>{if(!isFin())return;const sid=repSid(),R=advReport(M,sid),q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',n=v=>String(r2(v)).replace('.',',');
  const rows=[['Période','Serviteur','Référence','Devise','Montant avance','Encours début','Versé','Échéance prévue','Retenu sur paie','Remboursement direct','Encours fin','Observation']].concat(R.rows.map(x=>[M,x.a.nom,x.a.ref,x.a.dev,n(x.a.mt),n(x.ouv),n(x.ver),n(x.prev),n(x.paie),n(x.dir),n(x.clo),x.note]))
    .concat(Object.keys(R.tot).map(d=>{const t=R.tot[d];return [M,'TOTAL','',d,'',n(t.ouv),n(t.ver),n(t.prev),n(t.paie),n(t.dir),n(t.clo),'']}));
  const b=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ClerPay_Avances_'+M+(sid?'_'+fnSafe(repWho(sid)):'')+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);audit('Export CSV du rapport des avances '+M)};
/* --- export PDF natif (sans bibliothèque externe, fonctionne hors ligne) --- */
const fnSafe=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40);
const PDFW=(()=>{
  /* largeurs Helvetica (1/1000 em) pour les caractères 32 à 126 */
  const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const SP={'€':0x80,'‚':0x82,'„':0x84,'…':0x85,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'™':0x99,'œ':0x9C,'Œ':0x8C,'\u202f':0x20,'\u00a0':0x20,'\u2009':0x20,'⚠':0x21,'−':0x2D,'→':0x3E,'×':0xD7};
  const enc=t=>{let o='';for(const ch of String(t==null?'':t)){const c=ch.codePointAt(0);if(c>=32&&c<127)o+=ch;else if(SP[ch]!=null)o+=String.fromCharCode(SP[ch]);else if(c>=0xA0&&c<=0xFF)o+=ch}return o.replace(/\s{2,}/g,' ')};
  const cw=c=>{if(c>=32&&c<127)return HW[c-32];if(c===0x97||c===0x85)return 1000;if(c===0x92||c===0x91)return 222;if(c===0x95)return 350;if(c===0xE7)return 500;if(c>=0xEC&&c<=0xEF)return 278;if(c>=0xC0&&c<=0xC5)return 667;if(c===0xC7)return 722;if(c>=0xC8&&c<=0xCB)return 667;if(c>=0xCC&&c<=0xCF)return 278;if(c>=0xD2&&c<=0xD6)return 778;if(c>=0xD9&&c<=0xDC)return 722;if(c===0xB0)return 400;return 556};
  const tw=(t,sz,b)=>{const e=enc(t);let w=0;for(let i=0;i<e.length;i++)w+=cw(e.charCodeAt(i));return w*sz/1000*(b?1.07:1)};
  const wrap=(t,w,sz,b,max)=>{const words=enc(t).split(' ');const L=[];let cur='';words.forEach(x=>{const n=cur?cur+' '+x:x;if(tw(n,sz,b)<=w||!cur)cur=n;else{L.push(cur);cur=x}});if(cur)L.push(cur);
    if(max&&L.length>max){L.length=max;let l=L[max-1];while(l&&tw(l+'…',sz,b)>w)l=l.slice(0,-1);L[max-1]=l+'…'}
    return L.map(l=>{if(tw(l,sz,b)<=w)return l;while(l&&tw(l+'…',sz,b)>w)l=l.slice(0,-1);return l+'…'})};
  const esc=t=>t.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const f=n=>(Math.round(n*100)/100).toString();
  const col=c=>(c||[0,0,0]).map(v=>f(v/255)).join(' ');
  function doc(PW,PH){const pages=[];let S=null;
    const api={PW,PH,pages,
      add(){S=[];pages.push(S);return api},
      text(x,y,t,o){o=o||{};const sz=o.sz||9,b=!!o.b,e=enc(t);let xx=x;if(o.al==='r')xx=x-tw(t,sz,b);else if(o.al==='c')xx=x-tw(t,sz,b)/2;
        S.push('BT /'+(b?'F2':'F1')+' '+f(sz)+' Tf '+col(o.c)+' rg '+f(xx)+' '+f(PH-y)+' Td ('+esc(e)+') Tj ET');return api},
      rect(x,y,w,h,o){o=o||{};const op=o.fill&&o.stroke?'B':o.fill?'f':'S';S.push((o.fill?col(o.fill)+' rg ':'')+(o.stroke?col(o.stroke)+' RG ':'')+f(o.lw||0.6)+' w '+f(x)+' '+f(PH-y-h)+' '+f(w)+' '+f(h)+' re '+op);return api},
      line(x1,y1,x2,y2,o){o=o||{};S.push(col(o.c||[120,120,120])+' RG '+f(o.lw||0.6)+' w '+f(x1)+' '+f(PH-y1)+' m '+f(x2)+' '+f(PH-y2)+' l S');return api},
      bytes(){const objs=[];const kids=[];const n0=5;
        objs[1]='<< /Type /Catalog /Pages 2 0 R >>';
        objs[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        objs[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        pages.forEach((st,i)=>{const po=n0+i*2,co=po+1;kids.push(po+' 0 R');const body=st.join('\n');
          objs[po]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+co+' 0 R >>';
          objs[co]='<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream'});
        objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>';
        let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const off=[];for(let i=1;i<objs.length;i++){off[i]=out.length;out+=i+' 0 obj\n'+objs[i]+'\nendobj\n'}
        const xr=out.length;out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n';for(let i=1;i<objs.length;i++)out+=String(off[i]).padStart(10,'0')+' 00000 n \n';
        out+='trailer\n<< /Size '+objs.length+' /Root 1 0 R /Info << /Producer (GEGISS ClerPay) /Title ('+esc(enc(api.title||'Rapport'))+') >> >>\nstartxref\n'+xr+'\n%%EOF';
        const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return u}};
    return api}
  return {doc,tw,wrap,enc}})();
function dlBytes(u,name,type){const b=new Blob([u],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}

window.cpAdvRepPdf=MO=>{if(!(isFin()||isVal()))return deny('Accès réservé au service financier et aux validateurs.');MO=MO||T0().slice(0,7);const sid=repSid(),R=advReport(MO,sid),who=repWho(sid),u=ME()||{};
  const code=docReg('Rapport mensuel des avances (PDF)',PER(MO)+' — '+who,sid,[MO,sid,Object.keys(R.tot).map(d=>[d,R.tot[d].ver,R.tot[d].paie,R.tot[d].dir,R.tot[d].clo])]);
  const P=PDFW.doc(842,595);P.title='Rapport mensuel des avances - '+PER(MO);const X0=36,X1=806,BOT=548;
  const INK=[22,37,47],GR=[107,123,133],LN=[200,208,214],HD=[231,237,241],TT=[244,246,248],RED=[161,50,42],ACC=[47,111,143];
  const egl=EG()||((DB()||{}).eg||{}).nom||'GEGISS';let y=0;
  const head=first=>{P.add();P.rect(0,0,842,6,{fill:ACC});
    P.text(X0,30,egl,{sz:first?13:10,b:1,c:INK});P.rect(X1-92,18,92,17,{stroke:RED,lw:1.2});P.text(X1-46,30,'CONFIDENTIEL',{sz:9,b:1,c:RED,al:'c'});
    if(first){P.text(X0,52,'Rapport mensuel des avances et remboursements — '+PER(MO),{sz:14,b:1,c:INK});
      P.text(X0,67,'Serviteur : '+who+'   ·   Édité par '+(u.nom||'—')+' le '+DT(Date.now())+'   ·   Usage interne du service financier et des validateurs',{sz:8.5,c:GR});y=80}
    else{P.text(X0,46,'Rapport mensuel des avances — '+PER(MO)+' — '+who+' (suite)',{sz:9.5,b:1,c:GR});y=58}};
  head(true);
  /* indicateurs */
  const kp=[[totTxt(T(R,'ouv')),'Encours au 1er du mois'],[totTxt(T(R,'ver')),'Avances versées'],[totTxt(T(R,'paie')),'Retenues sur la paie'],[totTxt(T(R,'dir')),'Remboursements directs'],[totTxt(T(R,'clo')),'Encours en fin de mois'],[String(R.dem.n),'Demande(s) du mois : '+R.dem.ok+' versée(s), '+R.dem.att+' en cours, '+R.dem.ko+' refusée(s)/annulée(s)']];
  const kw=(X1-X0-5*8)/6;kp.forEach(([v,l],i)=>{const x=X0+i*(kw+8);P.rect(x,y,kw,46,{fill:[250,251,252],stroke:LN});const vl=PDFW.wrap(v,kw-12,10.5,1,2);vl.forEach((t,j)=>P.text(x+6,y+15+j*11,t,{sz:10.5,b:1,c:INK}));PDFW.wrap(l,kw-12,7,0,2).forEach((t,j)=>P.text(x+6,y+(vl.length>1?37:31)+j*8,t,{sz:7,c:GR}))});y+=60;
  /* tableau détaillé */
  const C=[['Serviteur',128,'l'],['Avance',96,'l'],['Encours début',70,'r'],['Versé',66,'r'],['Échéance prévue',70,'r'],['Retenu sur paie',70,'r'],['Remb. direct',66,'r'],['Encours fin',72,'r'],['Observation',X1-X0-638,'l']];
  const thead=()=>{P.rect(X0,y,X1-X0,24,{fill:HD});let x=X0;C.forEach(([t,w,al])=>{const L=PDFW.wrap(t,w-8,7.8,1,2);L.forEach((l,j)=>P.text(al==='r'?x+w-4:x+4,y+(L.length>1?10:15)+j*9,l,{sz:7.8,b:1,c:INK,al}));x+=w});y+=24};
  const need=(h,th=true)=>{if(y+h>BOT){head(false);if(th)thead()}};
  const m=(v,d)=>v?M(v,d):'—';
  if(!R.rows.length){P.text(X0,y+12,'Aucun mouvement d’avance pour ce mois'+(sid?' et ce serviteur':'')+'.',{sz:10,c:GR});y+=30}
  else{thead();R.rows.forEach((x,i)=>{const a=x.a,d=a.dev;const nm=PDFW.wrap(a.nom,C[0][1]-8,8.5,1,2),ob=PDFW.wrap(x.note||'',C[8][1]-8,7.5,0,3);
      const h=Math.max(nm.length*10,22,ob.length*9)+8;need(h);if(i%2)P.rect(X0,y,X1-X0,h,{fill:[251,252,253]});
      let cx=X0;nm.forEach((t,j)=>P.text(cx+4,y+12+j*10,t,{sz:8.5,b:1,c:INK}));cx+=C[0][1];
      P.text(cx+4,y+12,a.ref,{sz:8.5,c:INK});P.text(cx+4,y+22,M(a.mt,d)+' · '+a.n+' mois',{sz:7,c:GR});cx+=C[1][1];
      [[x.ouv],[x.ver],[x.prev],[x.paie],[x.dir]].forEach(([v],k)=>{P.text(cx+C[2+k][1]-4,y+12,m(v,d),{sz:8.5,c:INK,al:'r'});cx+=C[2+k][1]});
      P.text(cx+C[7][1]-4,y+12,M(x.clo,d),{sz:8.5,b:1,c:INK,al:'r'});cx+=C[7][1];
      ob.forEach((t,j)=>P.text(cx+4,y+12+j*9,t,{sz:7.5,c:/plafonn|aucune|non encore/i.test(x.note)?RED:GR}));
      y+=h;P.line(X0,y,X1,y,{c:LN})});
    Object.keys(R.tot).forEach(d=>{const t=R.tot[d];need(20);P.rect(X0,y,X1-X0,20,{fill:TT});let cx=X0;P.text(cx+4,y+13,'Total '+d+' ('+t.n+' dossier'+(t.n>1?'s':'')+')',{sz:8.5,b:1,c:INK});cx+=C[0][1]+C[1][1];
      [t.ouv,t.ver,t.prev,t.paie,t.dir,t.clo].forEach((v,k)=>{P.text(cx+C[2+k][1]-4,y+13,M(v,d),{sz:8.5,b:1,c:INK,al:'r'});cx+=C[2+k][1]});
      if(t.prev>t.paie+0.004)P.text(cx+4,y+13,'Écart prévu / retenu : '+M(r2(t.prev-t.paie),d),{sz:7.5,c:RED});y+=20});
    y+=16;
    /* rapprochement */
    need(70,false);P.text(X0,y+4,'Rapprochement avec la comptabilité générale',{sz:10.5,b:1,c:INK});y+=12;
    const RC=[['Devise',70,'l'],['Avances versées',120,'r'],['Sorties ClerPay',120,'r'],['Contrôle',80,'c'],['Remb. directs',120,'r'],['Entrées ClerPay',120,'r'],['Contrôle',80,'c']];
    let cx=X0;P.rect(X0,y,710,18,{fill:HD});RC.forEach(([t,w,al])=>{P.text(al==='r'?cx+w-4:al==='c'?cx+w/2:cx+4,y+12,t,{sz:7.8,b:1,c:INK,al});cx+=w});y+=18;
    Object.keys(R.tot).forEach(d=>{const t=R.tot[d],s1=R.sorM[d]||0,e1=R.entM[d]||0,ok1=Math.abs(s1-t.ver)<0.01,ok2=Math.abs(e1-t.dir)<0.01;cx=X0;
      const v=[[d,'l'],[M(t.ver,d),'r'],[M(s1,d),'r'],[ok1?'Concordant':'ÉCART','c',ok1],[M(t.dir,d),'r'],[M(e1,d),'r'],[ok2?'Concordant':'ÉCART','c',ok2]];
      v.forEach(([tx,al,ok],k)=>{const w=RC[k][1];P.text(al==='r'?cx+w-4:al==='c'?cx+w/2:cx+4,y+12,tx,{sz:8.5,b:ok===false,c:ok===true?[30,110,60]:ok===false?RED:INK,al});cx+=w});y+=18;P.line(X0,y,X0+710,y,{c:LN})});
    y+=10;PDFW.wrap('Contrôle : encours début + versé − retenu − remboursé = encours fin. Les retenues sur paie sont rattachées au mois de la paie ; les versements et remboursements directs à leur date. Retenue plafonnée à '+S().set.advCap+' % du net du mois.',X1-X0,7.5,0).forEach(t=>{need(10,false);P.text(X0,y+6,t,{sz:7.5,c:GR});y+=10})}
  /* signatures */
  if(y+60>BOT){head(false)}y=Math.max(y+20,BOT-42);[[X0,'Le service financier'],[X0+420,'Le Pasteur responsable / Conseil']].forEach(([x,t])=>{P.line(x,y,x+330,y,{c:[60,60,60]});P.text(x,y+11,t,{sz:8.5,c:INK})});
  /* pied de page sur chaque page */
  const N=P.pages.length;
  P.pages.forEach((st,i)=>{const tmp=PDFW.doc(842,595);tmp.add();tmp.line(X0,568,X1,568,{c:LN}).text(X0,580,'GEGISS · ClerPay — Rapport mensuel des avances — '+PER(MO)+' — '+who+' · Document confidentiel',{sz:7,c:GR})
    .text(X0+470,580,'Code de vérification : '+code,{sz:7,b:1,c:INK}).text(X1,580,'Page '+(i+1)+' / '+N,{sz:7,c:GR,al:'r'});st.push(...tmp.pages[0])});
  dlBytes(P.bytes(),'ClerPay_Avances_'+MO+(sid?'_'+fnSafe(who):'')+'.pdf','application/pdf');
  audit('Export PDF du rapport des avances '+MO+(sid?' — '+who:''));TOAST('📄','Rapport PDF généré','Code '+code)};
/* --- formulaire (service financier ou serviteur pour lui-même) --- */
window.cpAdvNew=(sidFix)=>{const fin=isFin(),own=!fin;if(own&&!isBen())return;const L=own?S().serv.filter(s=>mySids().includes(s.id)):servs().filter(s=>s.actif);if(!L.length)return alert('Aucun serviteur actif.');
  const s0=L.find(s=>s.id===sidFix)||L[0];const per0=nextPer(T0().slice(0,7));
  modal(`<div class=row><h3 style="margin:0">💵 ${own?'Demander une avance sur subside':'Nouvelle avance sur subside'}</h3><button type=button onclick=cpClose()>✕</button></div>
  ${own?'':`<label>Serviteur</label><select id=cpv_s>${L.map(s=>`<option value="${E(s.id)}"${s.id===s0.id?' selected':''}>${E(s.nom)}</option>`).join('')}</select>`}
  <div class=g2><div><label>Montant de l’avance</label><input id=cpv_m type=number min=1 step=0.01></div><div><label>Nombre de mensualités</label><input id=cpv_n type=number min=1 max=${+S().set.advMaxN||24} step=1 value=3></div></div>
  <div class=g2><div><label>Première retenue (mois)</label><input id=cpv_p type=month value="${E(per0)}"></div><div><label>Devise</label><input id=cpv_d disabled></div></div>
  <label>Motif ${own?'(confidentiel : visible seulement du service financier et des validateurs)':''}</label><input id=cpv_o maxlength=160 placeholder="Santé, scolarité, urgence familiale…">
  <p id=cpv_i class=cp-lock style="margin-top:10px"></p><p class=err id=cpv_e></p>
  <div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpv_ok>${own?'📤 Envoyer la demande':'💾 Enregistrer la demande'}</button></div>`);
  const cur=()=>own?s0:(L.find(s=>s.id===G('cpv_s').value)||s0);
  const upd=()=>{const s=cur(),net=estNet(s),dev=calc(s).dev,m=+G('cpv_m').value||0,n=Math.max(1,Math.round(+G('cpv_n').value||1));G('cpv_d').value=dev;
    const mens=r2(m/n),cap=r2(net*(+S().set.advCap||100)/100),max=r2(net*(+S().set.advMax||3)),enc=r2(advOf(s.id).reduce((t,a)=>t+a.rest,0)),encM=r2(advOf(s.id).reduce((t,a)=>t+Math.min(a.mens,a.rest),0));
    G('cpv_i').innerHTML=`Mensualité : <b>${M(mens,dev)}</b> pendant ${n} mois. Net mensuel estimé : ${M(net,dev)} · plafond de retenue : ${M(cap,dev)} · montant maximal : ${M(max,dev)}${enc?` · encours actuel : ${M(enc,dev)}`:''}${mens+encM>cap?'<br><b style="color:#a1322a">⚠ Les retenues dépasseraient le plafond : le remboursement durera plus longtemps.</b>':''}`};
  ['cpv_m','cpv_n'].forEach(i=>G(i).addEventListener('input',upd));if(G('cpv_s'))G('cpv_s').onchange=upd;upd();
  G('cpv_ok').onclick=()=>{const s=cur(),m=r2(G('cpv_m').value),n=Math.max(1,Math.round(+G('cpv_n').value||1)),debut=G('cpv_p').value,motif=G('cpv_o').value.trim(),dev=calc(s).dev,net=estNet(s),u=ME()||{};
    if(!(m>0))return G('cpv_e').textContent='Indiquez le montant.';if(!debut)return G('cpv_e').textContent='Indiquez le mois de la première retenue.';
    if(debut<T0().slice(0,7))return G('cpv_e').textContent='La première retenue ne peut pas être dans un mois passé.';
    if(n>(+S().set.advMaxN||24))return G('cpv_e').textContent='Durée maximale : '+(S().set.advMaxN||24)+' mois.';
    if(net>0&&m>r2(net*(+S().set.advMax||3)))return G('cpv_e').textContent='Montant supérieur au maximal autorisé ('+(S().set.advMax||3)+' × le net mensuel, soit '+M(net*(+S().set.advMax||3),dev)+').';
    if(S().adv.some(a=>a.sid===s.id&&['Demandée','Approuvée'].includes(a.st)))return G('cpv_e').textContent='Une demande est déjà en cours pour ce serviteur.';
    if(!motif&&!own)return G('cpv_e').textContent='Indiquez le motif.';
    const y=T0().slice(0,4),k=S().adv.filter(a=>String(a.ref||'').includes('-'+y+'-')).length+1;
    const a={id:ID('av'),ref:'AV-'+y+'-'+String(k).padStart(3,'0'),egl:s.egl||EG(),sid:s.id,nom:s.nom,mt:m,dev,n,mens:r2(m/n),debut,motif,st:'Demandée',rest:m,rb:[],susp:[],ts:Date.now(),date:T0(),by:u.nom||'',byId:u.id||'',src:own?'ben':'fin',hist:[]};
    ahist(a,own?'Demande envoyée par le serviteur':'Demande enregistrée par le service financier');a.valIds=valUsers().filter(v=>v.id!==s.uid).map(v=>v.id);S().adv.push(a);audit('Demande d’avance '+a.ref+' pour « '+s.nom+' »');jlog('avance '+a.ref+' demandée');
    notify(valUsers().filter(v=>v.id!==s.uid),'💵 ClerPay : une demande d’avance sur subside ('+a.ref+') attend votre approbation. Ouvrez Finances → ClerPay → Avances.');
    SAVE();close();TOAST('💵',own?'Demande d’avance envoyée':'Demande enregistrée',a.ref);rr()}};
const getA=id=>S().adv.find(a=>a.id===id);
const selfBen=a=>{const u=ME();const s=S().serv.find(x=>x.id===a.sid);return !!(u&&s&&s.uid===u.id)};
window.cpAdvAppr=async id=>{const a=getA(id),u=ME()||{};if(!a||a.st!=='Demandée'||!isVal())return;if(selfBen(a))return deny('Conflit d’intérêt : vous ne pouvez pas approuver votre propre avance.');
  if(a.byId===u.id&&S().set.sep&&!ADM())return deny('Séparation des tâches : la personne qui a saisi la demande ne peut pas l’approuver.');
  if(!(await ASK('Approuver l’avance '+a.ref+' de '+M(a.mt,a.dev)+' pour '+a.nom+' ('+a.n+' mensualité(s) de '+M(a.mens,a.dev)+' à partir de '+PER(a.debut)+') ?')))return;
  a.st='Approuvée';a.appr={id:u.id,nom:u.nom||'',ts:Date.now()};ahist(a,'Approuvée');audit('Approbation de l’avance '+a.ref);jlog('avance '+a.ref+' approuvée');
  notify(finUsers(),'✅ ClerPay : l’avance '+a.ref+' est approuvée. Versez-la dans Finances → ClerPay → Avances.');SAVE();rr()};
window.cpAdvRef=id=>{const a=getA(id);if(!a||a.st!=='Demandée'||!isVal())return;if(selfBen(a))return deny('Conflit d’intérêt.');
  const done=m=>{if(!m)return;a.st='Refusée';a.rej={m,by:(ME()||{}).nom||'',ts:Date.now()};ahist(a,'Refusée : '+m);audit('Refus de l’avance '+a.ref);
    const s=S().serv.find(x=>x.id===a.sid),acc=s&&s.uid&&uById(s.uid);if(acc)notify([acc],'GEGISS · ClerPay — Bonjour '+a.nom+', votre demande d’avance '+a.ref+' n’a pas été retenue. Rapprochez-vous du service financier. Message strictement personnel.');SAVE();rr()};
  try{askInput('Refuser l’avance','Motif (communiqué au service financier).','',done)}catch(e){done(prompt('Motif'))}};
window.cpAdvCancel=async id=>{const a=getA(id);if(!a||!['Demandée','Approuvée'].includes(a.st))return;if(!(isFin()||a.byId===(ME()||{}).id))return;if(!(await ASK('Annuler l’avance '+a.ref+' ?')))return;
  a.st='Annulée';ahist(a,'Annulée');audit('Annulation de l’avance '+a.ref);SAVE();rr()};
window.cpAdvPay=id=>{const a=getA(id);if(!a||a.st!=='Approuvée'||!isFin())return;
  modal(`<div class=row><h3 style="margin:0">💵 Verser l’avance ${E(a.ref)}</h3><button type=button onclick=cpClose()>✕</button></div><p><b>${E(a.nom)}</b> — ${M(a.mt,a.dev)} · ${E(a.n)} mensualité(s) de ${M(a.mens,a.dev)} à partir de ${E(PER(a.debut))}</p>
  <div class=g2><div><label>Source des fonds</label><select id=cpw_s>${['Banque','Caisse'].map(x=>`<option${x===S().set.src?' selected':''}>${x}</option>`).join('')}</select></div><div><label>Date du versement</label><input type=date id=cpw_d value="${T0()}"></div></div>
  <p class=err id=cpw_e></p><div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpw_ok>💵 Confirmer le versement</button></div>`);
  G('cpw_ok').onclick=()=>{const src=G('cpw_s').value,date=G('cpw_d').value||T0(),u=ME()||{};
    if(S().set.solde&&typeof bal==='function'){let disp=null;try{disp=bal(a.dev,0)}catch(e){}if(disp!=null&&isFinite(disp)&&a.mt>disp){G('cpw_e').textContent='Solde insuffisant : disponible '+M(disp,a.dev)+'. Versement non exécuté.';return}}
    a.st='Versée';a.paid={ts:Date.now(),date,src,by:u.nom||''};a.rest=r2(a.mt);ahist(a,'Versée ('+src+')');
    if(S().set.sortie)safe(()=>{const d=DB();if(!Array.isArray(d.sorties))d.sorties=[];const nowS=new Date().toLocaleString('fr-FR');const ref=(typeof nref==='function')?nref('SRT',d.sorties):'SRT-'+a.ref;
      const o={id:(typeof uid==='function'?uid():ID('so')),ref,egl:a.egl,benef:'Personnel consacré (avance confidentielle ClerPay)',dept:'',motif:'Avance sur subside — réf. '+a.ref,montant:String(a.mt),dev:a.dev,cat:'Trésorerie',src,date,att:[],st:'Archivée',tres:u.nom||'',pas:(a.appr||{}).nom||'',sig:(a.appr||{}).nom||'',dv:date,payeur:u.nom||'',dp:date,clerpayAdv:a.id,
        h:[{s:'Créée (ClerPay)',par:a.by,d:new Date(a.ts).toLocaleString('fr-FR')},{s:'Validée',par:(a.appr||{}).nom||'',d:new Date((a.appr||{}).ts||Date.now()).toLocaleString('fr-FR')},{s:'Payée',par:u.nom||'',d:nowS}]};d.sorties.push(o);a.sortie=o.id},'advSortie');
    const s=S().serv.find(x=>x.id===a.sid),acc=s&&s.uid&&uById(s.uid);
    if(acc)notify([acc],'GEGISS · ClerPay — Bonjour '+a.nom+', votre avance '+a.ref+' de '+M(a.mt,a.dev)+' a été versée le '+FR(date)+'. Remboursement : '+a.n+' mensualité(s) de '+M(a.mens,a.dev)+' retenue(s) sur votre subside à partir de '+PER(a.debut)+'. Message strictement personnel.');
    audit('Versement de l’avance '+a.ref);jlog('avance '+a.ref+' versée');SAVE();close();TOAST('💵','Avance versée',a.ref);rr()}};
window.cpAdvDirect=id=>{const a=getA(id);if(!a||a.st!=='Versée'||!isFin())return;
  modal(`<div class=row><h3 style="margin:0">💰 Remboursement direct — ${E(a.ref)}</h3><button type=button onclick=cpClose()>✕</button></div><p>${E(a.nom)} · reste dû <b>${M(a.rest,a.dev)}</b></p>
  <div class=g2><div><label>Montant reçu</label><input id=cpr_m type=number min=0.01 step=0.01 max="${a.rest}" value="${a.rest}"></div><div><label>Reçu en</label><select id=cpr_s><option>Caisse</option><option>Banque</option></select></div></div>
  <p class=err id=cpr_e></p><div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpr_ok>💾 Enregistrer</button></div>`);
  G('cpr_ok').onclick=()=>{const m=r2(G('cpr_m').value),src=G('cpr_s').value,u=ME()||{};const res=reserved(a.id);if(!(m>0))return G('cpr_e').textContent='Montant invalide.';
    if(m>r2(a.rest-res)+0.004)return G('cpr_e').textContent='Montant supérieur au reste dû'+(res?' (dont '+M(res,a.dev)+' déjà réservés sur une liste de paie non payée : actualisez-la d’abord)':'')+'.';
    a.rb.push({t:'direct',mt:m,src,ts:Date.now(),by:u.nom||''});a.rest=r2(a.rest-m);ahist(a,'Remboursement direct ('+src+')');
    safe(()=>{const d=DB();if(!Array.isArray(d.entrees))d.entrees=[];d.entrees.push({id:(typeof uid==='function'?uid():ID('en')),egl:a.egl,pers:'Personnel consacré (remboursement confidentiel ClerPay)',type:'Remboursement d’avance',montant:m,dev:a.dev,src,date:T0(),par:u.nom||'',ts:Date.now(),lib:'Remboursement avance '+a.ref,clerpayAdv:a.id})},'advEntree');
    if(a.rest<=0.004){a.rest=0;a.st='Soldée';a.sold=Date.now();ahist(a,'Avance soldée')}
    const s=S().serv.find(x=>x.id===a.sid),acc=s&&s.uid&&uById(s.uid);if(acc)notify([acc],'GEGISS · ClerPay — Bonjour '+a.nom+', remboursement de '+M(m,a.dev)+' reçu pour l’avance '+a.ref+'. Reste dû : '+M(a.rest,a.dev)+'. Message strictement personnel.');
    audit('Remboursement direct de l’avance '+a.ref);SAVE();close();rr()}};
window.cpAdvSusp=id=>{const a=getA(id);if(!a||a.st!=='Versée'||!isFin())return;const p0=T0().slice(0,7)<a.debut?a.debut:T0().slice(0,7);
  modal(`<div class=row><h3 style="margin:0">⏸ Suspendre une échéance — ${E(a.ref)}</h3><button type=button onclick=cpClose()>✕</button></div><p class=mut style="font-size:13px">Aucune retenue ne sera faite ce mois-là ; la durée du remboursement est prolongée d’un mois.</p>
  <label>Mois</label><input id=cpu_p type=month value="${E(p0)}"><label>Motif</label><input id=cpu_m maxlength=160><p class=err id=cpu_e></p>
  ${(a.susp||[]).length?`<p><small>Déjà suspendus : ${a.susp.map(p=>`${E(PER(p))} <button type=button onclick="cpAdvUnsusp('${E(a.id)}','${E(p)}')">annuler</button>`).join(' · ')}</small></p>`:''}
  <div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Fermer</button><button type=button class=pri id=cpu_ok>⏸ Suspendre</button></div>`);
  G('cpu_ok').onclick=()=>{const p=G('cpu_p').value,m=G('cpu_m').value.trim();if(!p||!m)return G('cpu_e').textContent='Mois et motif obligatoires.';
    if(S().cycles.some(c=>c.st==='Payé'&&c.per===p&&inEg(c)))return G('cpu_e').textContent='La paie de ce mois est déjà payée.';
    a.susp=a.susp||[];if(!a.susp.includes(p))a.susp.push(p);ahist(a,'Échéance de '+PER(p)+' suspendue : '+m);audit('Suspension d’échéance '+a.ref);
    const open=S().cycles.find(c=>c.per===p&&c.st!=='Payé'&&inEg(c)&&(c.lines||[]).some(l=>(l.advs||[]).some(x=>x.aid===a.id)));SAVE();close();
    if(open)alert('La liste de '+PER(p)+' contient déjà cette retenue : '+(open.st==='Brouillon'?'cliquez sur « 🔄 Actualiser depuis le registre ».':'renvoyez-la en brouillon pour l’actualiser.'));rr()}};
window.cpAdvUnsusp=(id,p)=>{const a=getA(id);if(!a||!isFin())return;a.susp=(a.susp||[]).filter(x=>x!==p);ahist(a,'Suspension de '+PER(p)+' annulée');SAVE();close();rr()};
window.cpAdvResch=id=>{const a=getA(id);if(!a||a.st!=='Versée'||!isFin())return;const left=Math.max(1,Math.ceil(a.rest/(a.mens||a.rest)));
  modal(`<div class=row><h3 style="margin:0">🔁 Rééchelonner — ${E(a.ref)}</h3><button type=button onclick=cpClose()>✕</button></div><p>Reste dû : <b>${M(a.rest,a.dev)}</b> · mensualité actuelle ${M(a.mens,a.dev)}</p>
  <label>Nombre de mensualités restantes</label><input id=cpz_n type=number min=1 max=${+S().set.advMaxN||24} value=${left}><p id=cpz_i class=mut></p><label>Motif</label><input id=cpz_m maxlength=160><p class=err id=cpz_e></p>
  <div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri id=cpz_ok>🔁 Appliquer</button></div>`);
  const up=()=>{const n=Math.max(1,Math.round(+G('cpz_n').value||1));G('cpz_i').textContent='Nouvelle mensualité : '+M(r2(a.rest/n),a.dev)};G('cpz_n').addEventListener('input',up);up();
  G('cpz_ok').onclick=()=>{const n=Math.max(1,Math.round(+G('cpz_n').value||1)),m=G('cpz_m').value.trim();if(!m)return G('cpz_e').textContent='Motif obligatoire.';
    a.mens=r2(a.rest/n);a.n=nPaid(a)+n;ahist(a,'Rééchelonnement : '+n+' mensualité(s) de '+M(a.mens,a.dev)+' — '+m);audit('Rééchelonnement de l’avance '+a.ref);
    const s=S().serv.find(x=>x.id===a.sid),acc=s&&s.uid&&uById(s.uid);if(acc)notify([acc],'GEGISS · ClerPay — Bonjour '+a.nom+', le remboursement de votre avance '+a.ref+' est rééchelonné : '+n+' mensualité(s) de '+M(a.mens,a.dev)+'. Message strictement personnel.');
    SAVE();close();rr()}};
function advDetail(a,own){const sc=a.st==='Versée'||a.st==='Approuvée'||a.st==='Demandée'?schedule(a):[];
  return `<p>${AST[a.st]||''} · <b>${M(a.mt,a.dev)}</b> · ${E(a.n)} mensualité(s) de ${M(a.mens,a.dev)} · reste dû <b>${M(a.rest,a.dev)}</b>${!own&&a.motif?'<br><small class=mut>Motif : '+E(a.motif)+'</small>':''}</p>
  ${(a.rb||[]).length?`<h4 style="margin:10px 0 4px">Remboursements effectués</h4><table class=cp-t><tr><th>Date</th><th>Nature</th><th class=n>Montant</th></tr>${a.rb.map(r=>`<tr><td>${E(DT(r.ts))}</td><td>${r.t==='paie'?'Retenue sur la paie de '+E(PER(r.per))+' <small class=mut>'+E(r.ref||'')+'</small>':'Remboursement direct ('+E(r.src||'')+')'}</td><td class=n>${M(r.mt,a.dev)}</td></tr>`).join('')}</table>`:''}
  ${sc.length?`<h4 style="margin:10px 0 4px">Échéancier prévisionnel</h4><table class=cp-t><tr><th>Mois</th><th class=n>Retenue</th><th class=n>Reste après</th></tr>${sc.map(x=>`<tr><td>${E(PER(x.per))}</td><td class=n>${x.susp?'⏸ suspendue':M(x.mt,a.dev)}</td><td class=n>${M(x.after,a.dev)}</td></tr>`).join('')}</table><p class=mut style="font-size:12px">Prévision indicative : une paie gelée ou un plafonnement décale les échéances.</p>`:''}
  ${!own&&(a.hist||[]).length?`<details><summary>🕘 Historique (${a.hist.length})</summary><ul>${a.hist.slice().reverse().map(h=>`<li>${E(DT(h.ts))} — ${E(h.txt)} <small class=mut>(${E(h.by)})</small></li>`).join('')}</ul></details>`:''}`}
window.cpAdvView=id=>{const a=getA(id);if(!a)return;const own=mySids().includes(a.sid)&&!isFin()&&!isVal();if(!(isFin()||isVal()||mySids().includes(a.sid)))return;
  modal(`<div class=row><h3 style="margin:0">💵 Avance ${E(a.ref)} — ${E(a.nom)}</h3><button type=button onclick=cpClose()>✕</button></div>${advDetail(a,own)}`)};
/* portail du serviteur : ses seules avances */
function benAdv(){const ids=new Set(mySids());const L=S().adv.filter(a=>ids.has(a.sid)&&a.st!=='Annulée').sort((a,b)=>(b.ts||0)-(a.ts||0));const act=L.filter(a=>a.st==='Versée');
  const pend=L.some(a=>['Demandée','Approuvée'].includes(a.st));
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">💵 Mes avances sur subside</h3>${S().set.advReq&&!pend?`<button type=button class=pri onclick="cpAdvNew('')">＋ Demander une avance</button>`:''}</div>
  ${act.length?`<div class=cp-k>${act.map(a=>`<div><b>${M(a.rest,a.dev)}</b><small>Reste dû — ${E(a.ref)} · ${M(a.mens,a.dev)}/mois</small></div>`).join('')}</div>`:''}
  ${L.length?`<div class=tw><table class=cp-t><tr><th>Référence</th><th class=n>Montant</th><th class=n>Mensualité</th><th class=n>Reste dû</th><th>Progression</th><th>État</th><th></th></tr>${L.map(a=>`<tr><td>${E(a.ref)}<br><small class=mut>${E(FR(a.date))}</small></td><td class=n>${M(a.mt,a.dev)}</td><td class=n>${M(a.mens,a.dev)}</td><td class=n><b>${M(a.rest,a.dev)}</b></td><td>${['Versée','Soldée'].includes(a.st)?progress(a):'—'}</td><td>${a.st==='Demandée'?'<span class="cp-s sou">⏳ En étude</span>':a.st==='Approuvée'?'<span class="cp-s val">✅ Accordée — versement en cours</span>':AST[a.st]||E(a.st)}</td><td style="white-space:nowrap"><button type=button onclick="cpAdvView('${E(a.id)}')">🔍 Échéancier</button>${a.st==='Soldée'?` <button type=button onclick="cpAdvCert('${E(a.id)}')">📜 Attestation de solde</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut>Aucune avance.</p>'}</div>`}

/* =====================================================================
   G. OUTILS PROFESSIONNELS : codes de vérification, relevé annuel,
      attestation de solde, analyse 12 mois, synthèse annuelle des avances
   ===================================================================== */
const hx=v=>{const s=typeof v==='string'?v:JSON.stringify(v);let a=0x811c9dc5,b=0x01000193^s.length;for(let i=0;i<s.length;i++){const x=s.charCodeAt(i);a=Math.imul(a^x,16777619)>>>0;b=Math.imul(b^x,2246822519)>>>0}
  const h=(a.toString(36)+b.toString(36)).toUpperCase().replace(/[^A-Z0-9]/g,'').padEnd(12,'7').slice(0,12);return h.slice(0,4)+'-'+h.slice(4,8)+'-'+h.slice(8,12)};
/* registre des documents émis : permet de vérifier l'authenticité d'un document papier */
function docReg(type,label,sid,payload){const S0=S();if(!Array.isArray(S0.docs))S0.docs=[];const code=hx([type,label,sid,payload,EG()]);
  if(!S0.docs.some(d=>d.code===code)){S0.docs.push({code,type,label,sid,egl:EG(),ts:Date.now(),by:(ME()||{}).nom||''});if(S0.docs.length>3000)S0.docs.splice(0,S0.docs.length-3000);SAVE()}return code}
const vcode=c=>`<p style="font-size:11.5px;margin-top:14px;border:1px dashed #888;padding:6px 8px">Code de vérification : <b style="font-family:monospace;font-size:13px;letter-spacing:.06em">${E(c)}</b> — l’authenticité de ce document peut être contrôlée par le service financier (ClerPay → Vérifier un document).</p>`;
window.cpVerify=()=>{if(!(isFin()||isVal()))return deny('Réservé au service financier et aux validateurs.');
  modal(`<div class=row><h3 style="margin:0">🔎 Vérifier un document</h3><button type=button onclick=cpClose()>✕</button></div><p class=mut style="font-size:13px">Saisissez le code imprimé en bas d’un bulletin, d’un relevé annuel ou d’une attestation.</p>
  <input id=cpvf_c placeholder="XXXX-XXXX-XXXX" maxlength=16 style="font-family:monospace;text-transform:uppercase"><div id=cpvf_r style="margin-top:10px"></div>
  <div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=cpClose()>Fermer</button><button type=button class=pri id=cpvf_ok>Vérifier</button></div>`);
  G('cpvf_ok').onclick=()=>{const c=G('cpvf_c').value.trim().toUpperCase().replace(/\s/g,'');const d=(S().docs||[]).find(x=>x.code===c&&inEg(x));
    G('cpvf_r').innerHTML=d?`<div class=cp-lock>✅ <b>Document authentique</b><br>${E(d.type)} — ${E(d.label)}<br><small>Émis le ${E(DT(d.ts))} par ${E(d.by)}</small></div>`:`<div class=cp-warn>⛔ <b>Code inconnu.</b> Ce document n’a pas été émis par ClerPay dans cette église, ou le code est mal saisi.</div>`;audit('Vérification de document '+c+(d?' (authentique)':' (inconnu)'))}};

/* --- relevé annuel des subsides (attestation de revenus) --- */
function annualData(sid,y){const out=[];S().cycles.filter(c=>c.st==='Payé'&&c.per.slice(0,4)===y&&inEg(c)).sort((a,b)=>a.per.localeCompare(b.per)).forEach(c=>(c.lines||[]).forEach(l=>{if(l.sid===sid&&l.st==='Payé')out.push({c,l})}));
  const adv=S().adv.filter(a=>a.sid===sid),rec={},rep={};adv.forEach(a=>{if(a.paid&&paidMo(a).slice(0,4)===y)rec[a.dev]=r2((rec[a.dev]||0)+a.mt);(a.rb||[]).forEach(r=>{if(evMo(a,r).slice(0,4)===y)rep[a.dev]=r2((rep[a.dev]||0)+(+r.mt||0))})});
  const enc={};adv.filter(a=>a.st==='Versée').forEach(a=>enc[a.dev]=r2((enc[a.dev]||0)+a.rest));return {out,rec,rep,enc}}
window.cpAnnual=(sid,y)=>{y=String(y||T0().slice(0,4));const own=mySids();sid=sid||own[0];if(!sid)return;if(!(isFin()||own.includes(sid)))return deny('Relevé strictement personnel.');
  const s=S().serv.find(x=>x.id===sid);if(!s)return;const D=annualData(sid,y),sum=k=>{const t={};D.out.forEach(({l})=>t[l.dev]=r2((t[l.dev]||0)+(+l[k]||0)));return t};
  const code=docReg('Relevé annuel des subsides',s.nom+' — '+y,sid,[y,D.out.map(x=>[x.l.id,x.l.net])]);
  printHTML('Relevé annuel des subsides — '+y,`<p><b>Bénéficiaire :</b> ${E(s.nom)}<br><b>Fonction :</b> ${E(s.fonction||'—')} · <b>Contrat :</b> ${E(s.contrat||'—')}<br><b>Période :</b> 1er janvier au 31 décembre ${E(y)}</p>
  ${D.out.length?`<table><tr><th>Période</th><th>Référence</th><th>Date de paiement</th><th class=n>Brut</th><th class=n>Retenues</th><th class=n>Net versé</th></tr>${D.out.map(({c,l})=>`<tr><td>${E(PER(c.per))}${l.rat?' <small>(rattrapage '+E(PER(l.rat.per))+')</small>':''}</td><td>${E(l.ref||'—')}</td><td>${E(FR(l.date))}</td><td class=n>${M(l.brut,l.dev)}</td><td class=n>${M(l.ret,l.dev)}</td><td class=n><b>${M(l.net,l.dev)}</b></td></tr>`).join('')}
  <tr><td colspan=3><b>Totaux ${E(y)} (${D.out.length} paiement(s))</b></td><td class=n><b>${E(totTxt(sum('brut')))}</b></td><td class=n><b>${E(totTxt(sum('ret')))}</b></td><td class=n><b>${E(totTxt(sum('net')))}</b></td></tr></table>`:'<p>Aucun paiement enregistré pour cette année.</p>'}
  <p style="font-size:12.5px"><b>Avances sur subside :</b> reçues en ${E(y)} : ${E(totTxt(D.rec))} · remboursées en ${E(y)} : ${E(totTxt(D.rep))} · reste dû à ce jour : ${E(totTxt(D.enc))}.</p>
  <p style="font-size:12px">Le service financier certifie l’exactitude des montants ci-dessus, extraits des listes de paie approuvées et payées. Document personnel et confidentiel.</p>
  <div class=sig><div>Le service financier</div><div>Le Pasteur responsable</div></div>${vcode(code)}`);audit('Relevé annuel '+y+' émis pour « '+s.nom+' »')};

/* --- attestation de solde d'avance --- */
window.cpAdvCert=id=>{const a=getA(id);if(!a||a.st!=='Soldée')return;if(!(isFin()||mySids().includes(a.sid)))return deny('Document strictement personnel.');
  const last=(a.rb||[]).slice(-1)[0];const code=docReg('Attestation de solde d’avance',a.nom+' — '+a.ref,a.sid,[a.id,a.mt,a.sold]);
  printHTML('Attestation de solde — avance '+a.ref,`<p style="font-size:14px;line-height:1.7">Le service financier atteste que <b>${E(a.nom)}</b> a entièrement remboursé l’avance sur subside <b>${E(a.ref)}</b> d’un montant de <b>${M(a.mt,a.dev)}</b>, versée le ${E(FR((a.paid||{}).date))}.</p>
  <table><tr><th>Mode</th><th class=n>Montant</th><th>Détail</th></tr><tr><td>Retenues sur la paie</td><td class=n>${M(r2((a.rb||[]).filter(r=>r.t==='paie').reduce((s,r)=>s+(+r.mt||0),0)),a.dev)}</td><td>${(a.rb||[]).filter(r=>r.t==='paie').map(r=>E(PER(r.per))).join(', ')||'—'}</td></tr>
  <tr><td>Remboursements directs</td><td class=n>${M(r2((a.rb||[]).filter(r=>r.t==='direct').reduce((s,r)=>s+(+r.mt||0),0)),a.dev)}</td><td>${(a.rb||[]).filter(r=>r.t==='direct').map(r=>E(FR(new Date(r.ts).toISOString().slice(0,10)))).join(', ')||'—'}</td></tr></table>
  <p style="font-size:14px">Solde restant dû : <b>${M(0,a.dev)}</b>. Avance soldée le ${E(DT(a.sold||(last||{}).ts))}. L’intéressé(e) est libéré(e) de toute obligation au titre de cette avance.</p>
  <div class=sig><div>Le service financier</div><div>Le Pasteur responsable</div></div>${vcode(code)}`);audit('Attestation de solde émise pour '+a.ref)};

/* --- analyse sur 12 mois (service financier et validateurs) --- */
function lastPers(n){const o=[];let p=T0().slice(0,7);for(let i=0;i<n;i++){o.unshift(p);p=prevPer(p)}return o}
function anaCard(){if(!(isFin()||isVal()))return '';const P=lastPers(12),paid=S().cycles.filter(c=>c.st==='Payé'&&inEg(c));
  const cnt={};paid.forEach(c=>c.lines.forEach(l=>{if(l.st==='Payé')cnt[l.dev]=(cnt[l.dev]||0)+1}));const dv=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  if(!dv)return '';const net=P.map(p=>r2(paid.filter(c=>c.per===p).reduce((s,c)=>s+c.lines.filter(l=>l.st==='Payé'&&l.dev===dv).reduce((x,l)=>x+(+l.net||0),0),0)));
  const ret=P.map(p=>r2(S().adv.filter(a=>inEg(a)&&a.dev===dv).reduce((s,a)=>s+(a.rb||[]).filter(r=>r.t==='paie'&&r.per===p).reduce((x,r)=>x+(+r.mt||0),0),0)));
  const tot=r2(net.reduce((a,b)=>a+b,0)),nz=net.filter(x=>x>0),avg=nz.length?r2(tot/nz.length):0,i=P.length-1;let lp=i;while(lp>0&&!net[lp])lp--;let pp=lp-1;while(pp>=0&&!net[pp])pp--;
  const vr=pp>=0&&net[pp]?Math.round((net[lp]-net[pp])/net[pp]*1000)/10:null;
  const L=paid.flatMap(c=>c.lines.filter(l=>l.st==='Payé'&&(Date.now()-(l.paidAt||c.paidAt||0))<366*864e5)),ack=L.length?Math.round(L.filter(l=>l.ack).length/L.length*100):0;
  const mx=Math.max(1,...net),W=36,H=120;
  const bars=P.map((p,k)=>{const h=Math.round(net[k]/mx*H),hr=Math.round(ret[k]/mx*H);return `<g><rect x="${k*W+6}" y="${H-h+8}" width="${W-12}" height="${h}" rx="3" fill="#2f6f8f"><title>${E(PER(p))} — net payé ${M(net[k],dv)}${ret[k]?' · dont retenues d’avance '+M(ret[k],dv):''}</title></rect>${hr?`<rect x="${k*W+6}" y="${H-hr+8}" width="${W-12}" height="${hr}" rx="2" fill="#c98b2b"><title>Retenues d’avance ${M(ret[k],dv)}</title></rect>`:''}</g>`}).join('');
  const labs=P.map((p,k)=>`<text x="${k*W+W/2}" y="12" font-size="10" text-anchor="middle" fill="currentColor">${['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'][+p.slice(5)-1]}${p.slice(5)==='01'||k===0?' '+E(p.slice(2,4)):''}</text>`).join('');
  return `<div class=card><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">📈 Analyse sur 12 mois</h3><span style="display:flex;gap:6px;flex-wrap:wrap"><button type=button onclick="cpVerify()">🔎 Vérifier un document</button>${isFin()?`<button type=button onclick="cpAnnualPick()">📄 Relevé annuel d’un serviteur</button>`:''}</span></div>
  <div class=cp-k><div><b class=cp-a>${M(tot,dv)}</b><small>Masse nette payée (12 mois)</small></div><div><b class=cp-a>${M(avg,dv)}</b><small>Moyenne par mois payé</small></div><div><b>${vr==null?'—':(vr>0?'+':'')+vr+' %'}</b><small>Variation du dernier mois payé</small></div><div><b>${ack} %</b><small>Réceptions confirmées par les bénéficiaires</small></div></div>
  <div style="max-width:640px"><div class=cp-a><svg viewBox="0 0 ${P.length*W} ${H+10}" style="width:100%;height:auto;display:block" role="img" aria-label="Masse nette payée par mois">${bars}<line x1="0" y1="${H+8.5}" x2="${P.length*W}" y2="${H+8.5}" stroke="currentColor" stroke-opacity=".25"/></svg></div><svg viewBox="0 0 ${P.length*W} 16" style="width:100%;height:auto;display:block" aria-hidden="true">${labs}</svg></div>
  <p class=mut style="font-size:12px"><span style="color:#2f6f8f">■</span> Net payé (${E(dv)}) &nbsp; <span style="color:#c98b2b">■</span> dont retenues d’avance. Survolez une barre pour le détail.</p></div>`}
window.cpAnnualPick=()=>{if(!isFin())return;const L=servs();const y=+T0().slice(0,4);
  modal(`<div class=row><h3 style="margin:0">📄 Relevé annuel des subsides</h3><button type=button onclick=cpClose()>✕</button></div><label>Serviteur</label><select id=cpan_s>${L.map(s=>`<option value="${E(s.id)}">${E(s.nom)}</option>`).join('')}</select>
  <label>Année</label><select id=cpan_y>${[y,y-1,y-2].map(v=>`<option>${v}</option>`).join('')}</select><div class=row style="gap:6px;justify-content:flex-end;margin-top:10px"><button type=button onclick=cpClose()>Annuler</button><button type=button class=pri onclick="cpAnnual(G('cpan_s').value,G('cpan_y').value)">🖨 Émettre le relevé</button></div>`)};

/* --- synthèse annuelle des avances --- */
window.cpAdvYear=y=>{if(!(isFin()||isVal()))return;y=String(y||T0().slice(0,4));const P=Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0'));const sid=repSid(),R=P.filter(p=>p<=T0().slice(0,7)).map(p=>advReport(p,sid));const devs=[...new Set(R.flatMap(r=>Object.keys(r.tot)))];
  const row=(r,d)=>{const t=r.tot[d]||{ouv:0,ver:0,paie:0,dir:0,clo:0,n:0};return `<tr><td>${E(PER(r.M))}</td><td>${E(d)}</td><td class=n>${M(t.ouv,d)}</td><td class=n>${M(t.ver,d)}</td><td class=n>${M(t.paie,d)}</td><td class=n>${M(t.dir,d)}</td><td class=n><b>${M(t.clo,d)}</b></td><td class=n>${t.n||0}</td></tr>`};
  const sm=(d,k)=>r2(R.reduce((s,r)=>s+((r.tot[d]||{})[k]||0),0));
  const code=docReg('Synthèse annuelle des avances','Année '+y+(sid?' — '+repWho(sid):''),sid,[y,devs.map(d=>[d,sm(d,'ver'),sm(d,'paie'),sm(d,'dir')])]);
  printHTML('Synthèse annuelle des avances et remboursements — '+y+(sid?' — '+repWho(sid):''),devs.length?`<table><tr><th>Mois</th><th>Devise</th><th class=n>Encours début</th><th class=n>Versé</th><th class=n>Retenu sur paie</th><th class=n>Remb. direct</th><th class=n>Encours fin</th><th class=n>Dossiers</th></tr>${devs.map(d=>R.filter(r=>r.tot[d]).map(r=>row(r,d)).join('')+`<tr><td colspan=3><b>Total ${E(y)} — ${E(d)}</b></td><td class=n><b>${M(sm(d,'ver'),d)}</b></td><td class=n><b>${M(sm(d,'paie'),d)}</b></td><td class=n><b>${M(sm(d,'dir'),d)}</b></td><td colspan=2></td></tr>`).join('')}</table>
  <p style="font-size:12px">Taux de recouvrement de l’année : ${devs.map(d=>{const v=sm(d,'ver')+((R[0].tot[d]||{}).ouv||0);return E(d)+' '+(v?Math.round((sm(d,'paie')+sm(d,'dir'))/v*100):0)+' %'}).join(' · ')} (remboursements ÷ encours de début d’année + versements).</p><div class=sig><div>Le service financier</div><div>Le Pasteur responsable / Conseil</div></div>${vcode(code)}`:'<p>Aucun mouvement d’avance sur cette année.</p>');audit('Synthèse annuelle des avances '+y)};

/* =====================================================================
   E. PAGE, ENREGISTREMENT DU MODULE, DROITS
   ===================================================================== */
function pageHTML(){const u=ME();if(!u)return '';const fin=isFin(),val=isVal();if(!fin&&!val)return benPage();
  const tabs=[['cyc','📋 Cycles de paie',1],['serv','👥 Personnel & barème',fin],['adv','💵 Avances',fin||val],['set','⚙️ Paramètres',ADM()||fin],['aud','🧾 Journal',ADM()||fin]].filter(t=>t[2]);if(!tabs.some(t=>t[0]===ST.tab))ST.tab='cyc';
  const body=ST.tab==='adv'?advTab():ST.tab==='serv'?servTab():ST.tab==='set'?setTab():ST.tab==='aud'?audTab():cycTab();
  return `<div class=card><h2 style="margin:0">🕊️ ClerPay — Gestion des subsides pastoraux</h2><p class=mut style="margin:4px 0 8px">Rémunération et validation du personnel consacré · Votre rôle : <b>${E(roleTxt())}</b>${EG()?' · '+E(EG()):''}</p>
  <div class=cp-tabs>${tabs.map(t=>`<button type=button aria-pressed="${ST.tab===t[0]}" onclick="cpTab('${t[0]}')">${t[1]}</button>`).join('')}${isBen()?`<button type=button onclick="go('${MODB}')">🧾 Mes subsides</button>`:''}</div></div>
  <div class="${ST.show||!S().set.mask?'':'cp-mask'}">${body}</div>`}
function reg(){safe(()=>{if(!MODS.some(m=>m[0]===MOD))MODS.push([MOD,'ClerPay — Subsides pastoraux']);if(!MODS.some(m=>m[0]===MODB))MODS.push([MODB,'Mes subsides']);
  if(Array.isArray(ALL)){if(!ALL.includes(MOD))ALL.push(MOD);if(!ALL.includes(MODB))ALL.push(MODB)}IC[MOD]='🕊️';IC[MODB]='🧾';
  const g=GR.find(x=>x[0]==='Finance');if(g){if(!g[1].includes(MOD))g[1].push(MOD);if(!g[1].includes(MODB))g[1].push(MODB)}},'reg')}
reg();setInterval(()=>safe(reg,'regT'),5000);
V[MOD]=function(){return `<div data-v49free>${pageHTML()}</div>`};
V[MODB]=function(){return `<div data-v49free>${benPage()}</div>`};
const okMod=()=>!!ME()&&(isFin()||isVal());
/* la règle d'accès ClerPay reste la plus externe : d'autres versions ré-enveloppent can() périodiquement */
let myCan=null;
function installCan(){const c=window.can;if(typeof c!=='function'||c===myCan)return;const w=function(m){if(m===MOD)return okMod();if(m===MODB)return !!ME()&&isBen();return c.apply(this,arguments)};Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});w.__v56cp=1;myCan=w;window.can=w}
installCan();setInterval(()=>safe(installCan,'can'),1000);
/* droits par défaut (RBAC V1.52) : Trésorier = service financier ; réglable ensuite dans Rôles & Actions */
function seedRights(){const d=DB();if(!d||!Array.isArray(d.users))return;let ch=false;const L=d.users.slice();try{if(typeof me!=='undefined'&&me&&!L.includes(me))L.push(me)}catch(e){}
  L.forEach(u=>{if(!u||u.role==='admin')return;try{if(typeof initActions==='function')initActions(u)}catch(e){}u.actions=u.actions||{};u.seed54=u.seed54||{};if(u.seed54.clerpay56)return;u.seed54.clerpay56=1;ch=true;
    if(u.actions[MOD]&&(u.actions[MOD].view||u.actions[MOD].add||u.actions[MOD].edit))return;
    const r=u.role==='tresorier'?{view:true,add:true,edit:true}:u.role==='pasteur'?{view:true}:null;if(!r)return;
    u.actions[MOD]=Object.assign({view:false,add:false,edit:false,delete:false},r);u.perms=Array.isArray(u.perms)?u.perms:[];if(!u.perms.includes(MOD))u.perms.push(MOD);
    /* l'attribution par défaut devient la référence RBAC V1.52 (sinon elle serait annulée) ; l'administrateur peut la modifier ensuite */
    if(u.rbac&&u.rbac.actions)u.rbac.actions[MOD]=JSON.parse(JSON.stringify(u.actions[MOD]))});
  if(ch)SAVE()}
setTimeout(()=>safe(seedRights,'seed'),800);setInterval(()=>safe(seedRights,'seedT'),5000);
/* rappels sur le tableau de bord (chacun ne voit que ce qui le concerne) */
function dashCard(){const u=ME();if(!u)return '';let h='';
  if(isVal()){const n=cycles().filter(c=>c.st==='Soumis'&&canAppr(c)&&!(c.vals||[]).some(v=>v.id===u.id)).length;if(n)h+=`<div class=cp-warn>🕊️ <b>ClerPay :</b> ${n} liste(s) de paie attendent votre validation. <button type=button class=pri onclick="go('${MOD}')">Valider</button></div>`}
  if(isFin()){const n=cycles().filter(c=>c.st==='Validé').length;if(n)h+=`<div class=cp-lock>🕊️ <b>ClerPay :</b> ${n} liste(s) validée(s) prête(s) au paiement. <button type=button class=pri onclick="go('${MOD}')">Payer</button></div>`}
  if(isVal()){const n=advL().filter(a=>a.st==='Demandée'&&!selfBen(a)).length;if(n)h+=`<div class=cp-warn>💵 <b>ClerPay :</b> ${n} demande(s) d’avance attendent votre approbation. <button type=button class=pri onclick="go('${MOD}');cpTab('adv')">Examiner</button></div>`}
  if(isFin()){const n=advL().filter(a=>a.st==='Approuvée').length;if(n)h+=`<div class=cp-lock>💵 <b>ClerPay :</b> ${n} avance(s) approuvée(s) à verser. <button type=button class=pri onclick="go('${MOD}');cpTab('adv')">Verser</button></div>`}
  if(isBen()){const x=myLines().find(o=>o.l.st==='Payé'&&!o.l.ack);if(x)h+=`<div class=cp-lock>🧾 Votre subside de <b>${E(PER(x.c.per))}</b> a été payé (réf. ${E(x.l.ref)}). <button type=button onclick="go('${MODB}')">Voir mes subsides</button></div>`}
  return h}
safe(()=>{const o=V.accueil;if(typeof o!=='function'||o.__v56cp)return;const w=function(){const r=o.apply(this,arguments);if(typeof r!=='string')return r;let c='';safe(()=>{c=dashCard()},'dash');return c?c+r:r};w.__v56cp=1;V.accueil=w},'wrap accueil');
window.ClerPay={S,calc,fp,schedule,advDeduct,advReport,hx};
})();
