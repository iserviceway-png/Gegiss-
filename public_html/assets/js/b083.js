
/* =====================================================================
   GEGISS V1.57 — Musique / Chorale : Caisse Chorale unifiée & transfert vers la Caisse du Département
   1. Toutes les recettes et contributions (cotisations, dons, quêtes, recettes d'événements, uniformes,
      projets, contributions de répétition, recettes saisies en Finances…) sont comptabilisées dans la
      Caisse Chorale, ventilées par devise (USD, CDF, EUR + devises supplémentaires définies par l'admin).
   2. Bouton « Transférer vers le Département » : débit immédiat de la Caisse Chorale, crédit immédiat
      de la Caisse du Département (compte du département, ex. Musique) dans la même devise, avec journal
      (date, auteur, montant, devise, caisse source, caisse destination, référence, soldes avant/après).
   ===================================================================== */
(function(){'use strict';if(window.__v57cc)return;window.__v57cc=1;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('V1.57 caisse '+l,e)}catch(x){}}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const DB=()=>{try{return (typeof db!=='undefined'&&db)||null}catch(e){return null}};
const CUR=()=>{try{return cur}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const mine=r=>{const e=r&&(r.egl||r.eglise);return !e||!EG()||nz(e)===nz(EG())};
const r2=n=>Math.round((+n||0)*100)/100;
const fm=n=>r2(n).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}).replace(/\u202f|\u00a0/g,' ');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const frd=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||''));return m?m[3]+'/'+m[2]+'/'+m[1]:String(d||'')};
const G=i=>document.getElementById(i);
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){}};
/* ---------- devises : USD, CDF, EUR + devises supplémentaires (Paramètres de la caisse) ---------- */
function devApply(){const d=DB();try{if(typeof DEV==='undefined'||!Array.isArray(DEV))return;['USD','CDF','EUR'].forEach(x=>{if(!DEV.includes(x))DEV.push(x)});const X=(d&&d.set&&Array.isArray(d.set.devExtra))?d.set.devExtra:[];X.forEach(x=>{x=String(x||'').toUpperCase().trim();if(/^[A-Z]{3}$/.test(x)&&!DEV.includes(x))DEV.push(x)})}catch(e){}}
devApply();setInterval(()=>safe(devApply,'dev'),4000);
const DEVS=()=>{devApply();try{if(typeof DEV!=='undefined'&&Array.isArray(DEV)&&DEV.length)return DEV.slice()}catch(e){}return ['USD','CDF','EUR']};
const DEVN={USD:'Dollar américain',CDF:'Franc congolais',EUR:'Euro',XAF:'Franc CFA (BEAC)',ZAR:'Rand',GBP:'Livre sterling',AOA:'Kwanza',RWF:'Franc rwandais',UGX:'Shilling ougandais',TZS:'Shilling tanzanien',ZMW:'Kwacha',BIF:'Franc burundais'};
/* ---------- données ---------- */
const CC=()=>{const d=DB();d.chorCaisse=d.chorCaisse||{};if(!Array.isArray(d.chorCaisse.transferts))d.chorCaisse.transferts=[];return d.chorCaisse};
const DCx=()=>{const d=DB();d.depCompte=d.depCompte||{};['entrees','transferts','archives'].forEach(k=>{if(!Array.isArray(d.depCompte[k]))d.depCompte[k]=[]});return d.depCompte};
const DEPS=()=>{const L=(window.DEPS_CAT||[]).map(x=>[x[0],x[2],x[1]]);if(!L.some(x=>x[0]==='musique'))L.unshift(['musique','Musique','🎵']);return L};
const depName=k=>{const x=DEPS().find(y=>y[0]===k);return x?x[1]:k};
const depBal=(k,dev)=>{try{if(typeof window.dcBal==='function')return r2(window.dcBal(k,dev))}catch(e){}const C=DCx();return r2(C.entrees.filter(x=>mine(x)&&x.dep===k&&x.dev===dev).reduce((a,x)=>a+(+x.montant||0),0)-C.transferts.filter(x=>mine(x)&&x.dep===k&&x.dev===dev).reduce((a,x)=>a+(+x.montant||0),0))};
const chorIds=n=>((DB()||{}).chor||[]).filter(c=>c&&mine(c)&&nz(c.nom)===nz(n)).map(c=>c.id);
/* journal unifié de la Caisse Chorale */
function ops(n){const d=DB();if(!d||!n)return [];const N=nz(n),O=[];
  const ch=(d.chorale&&Array.isArray(d.chorale.choristes))?d.chorale.choristes:[];
  ((d.chorale&&d.chorale.contributions)||[]).forEach(x=>{if(!x||!mine(x)||nz(x.chorale)!==N)return;const c=ch.find(y=>y.id===x.choristeId);O.push({k:'rec',src:'Contribution',cat:x.cat||'Cotisation',lib:(c?c.nom:(x.pers||''))||'—',montant:+x.montant||0,dev:x.dev||'USD',date:x.date||'',ts:x.ts||0,par:x.par||'',id:x.id})});
  (d.entrees||[]).forEach(x=>{if(!x||!mine(x)||nz(x.dept||x.departement||'')!==N)return;O.push({k:'rec',src:'Recette',cat:x.type||'Recette',lib:x.pers||x.motif||x.type||'Recette',montant:+x.montant||0,dev:x.dev||'USD',date:x.date||'',ts:x.ts||0,par:x.par||'',id:x.id})});
  const ids=chorIds(n);
  (d.chorFin||[]).forEach(x=>{if(!x||!mine(x)||!ids.includes(x.chor))return;
    if(x.s==='E')O.push({k:'rec',src:'Séance (Musique)',cat:x.type==='Répétition'?'Contribution de répétition':(x.type||'Contribution'),lib:x.pers||x.libelle||'',montant:+x.montant||0,dev:x.dev||'USD',date:x.date||'',ts:x.ts||0,par:x.par||'',id:x.id});
    else if(x.s==='S'&&x.st==='Payée')O.push({k:'dep',src:'Sortie (Musique)',cat:'Dépense',lib:x.libelle||x.motif||'',montant:+x.montant||0,dev:x.dev||'USD',date:(x.pay&&x.pay.date)||x.date||'',ts:x.ts||0,par:x.par||'',id:x.id})});
  (d.sorties||[]).forEach(x=>{if(!x||!mine(x)||nz(x.dept||x.bdept||'')!==N)return;if(/rejet|refus|annul/i.test(x.st||''))return;O.push({k:'dep',src:'Dépense',cat:'Dépense',lib:x.motif||x.benef||'',montant:+x.montant||0,dev:x.dev||'USD',date:x.date||'',ts:x.ts||0,par:x.par||'',id:x.id})});
  CC().transferts.forEach(t=>{if(!t||!mine(t)||nz(t.chorale)!==N||t.annule)return;O.push({k:'trf',src:'Transfert',cat:'Transfert vers '+(t.depNom||depName(t.dep)),lib:(t.motif||'')+(t.ref?' — '+t.ref:''),montant:+t.montant||0,dev:t.dev,date:t.date,ts:t.ts||0,par:t.par||'',id:t.id})});
  return O.sort((a,b)=>(b.ts||0)-(a.ts||0)||String(b.date).localeCompare(String(a.date)))}
function totals(n,L){L=L||ops(n);const T={};const z=dv=>T[dv]=T[dv]||{rec:0,dep:0,trf:0,sol:0};DEVS().forEach(z);
  L.forEach(o=>{const t=z(o.dev);t[o.k]+=o.montant});Object.entries(T).forEach(([dv,t])=>{t.rec=r2(t.rec);t.dep=r2(t.dep);t.trf=r2(t.trf);const sv=window.__srvChor&&window.__srvChor(n,dv);t.sol=sv!=null?r2(sv):r2(t.rec-t.dep-t.trf)});return T}
const bal=(n,dev)=>{const sv=window.__srvChor&&window.__srvChor(n,dev);if(sv!=null)return sv;const t=totals(n)[dev];return t?t.sol:0};
window.v57Bal=bal;window.v57Totals=totals;window.v57Ops=ops;
/* éléments complémentaires pour l'onglet Finances (contributions + séances + transferts) */
window.v57Extra=function(n){const L=ops(n);return {rec:L.filter(o=>o.k==='rec'&&o.src!=='Recette').map(o=>({type:o.cat,pers:o.lib,montant:o.montant,dev:o.dev,date:o.date,ts:o.ts})),
  out:L.filter(o=>(o.k==='dep'&&o.src!=='Dépense')||o.k==='trf').map(o=>({motif:o.k==='trf'?o.cat+' ('+o.lib.replace(/^ — /,'')+')':o.lib,montant:o.montant,dev:o.dev,date:o.date,ts:o.ts}))}};
/* ---------- droits ---------- */
const role=()=>(ME()||{}).role||'';
const isAdm=()=>{const m=ME();return !!m&&(m.role==='admin'||!!m.sup)};
function canTrf(n){const m=ME();if(!m)return false;if(isAdm()||m.role==='tresorier')return true;if(['tresorier_chorale','president_chorale'].includes(m.role)&&nz(m.dept)===nz(n))return true;return false}
/* ---------- vues ---------- */
const st=window.__v57st=window.__v57st||{per:'',dev:'',k:''};
const usedDevs=T=>DEVS().filter(d=>['USD','CDF','EUR'].includes(d)||(T[d]&&(T[d].rec||T[d].dep||T[d].trf)));
function soldeCards(n,T){return `<div class=v57g>${usedDevs(T).map(d=>{const t=T[d]||{rec:0,dep:0,trf:0,sol:0};return `<div class="v57c ${t.sol<0?'neg':''}"><small>Solde ${E(d)}${DEVN[d]?' · '+E(DEVN[d]):''}</small><b>${fm(t.sol)} ${E(d)}</b><span>Recettes ${fm(t.rec)} · Dépenses ${fm(t.dep)} · Transferts ${fm(t.trf)}</span></div>`}).join('')}</div>`}
window.v57CaisseMini=function(n){return safe(()=>{if(!n)return '';const T=totals(n);let open='';try{open=(typeof can==='function'&&can('chorale'))?`<button type=button onclick="v57Open('${E(n).replace(/'/g,'&#39;')}')">📒 Journal de la caisse</button>`:''}catch(e){}
  return `<div class="card v57box"><div class=row style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h3 style="margin:0">🏦 Caisse Chorale — ${E(n)}</h3><div class=row style="gap:6px;flex-wrap:wrap">${canTrf(n)?`<button type=button class=pri data-v56ok=1 onclick="v57TrfForm(this.dataset.n)" data-n="${E(n)}">📤 Transférer vers le Département</button>`:''}${open}</div></div>
  <p class=mut style="margin:4px 0 8px"><small>Toutes les recettes et contributions de la chorale sont comptabilisées ici, par devise. Soldes recalculés automatiquement.</small></p>${soldeCards(n,T)}</div>`},'mini')||''};
window.v57Open=function(n){window.__chorSel=n;window.__chorTab='caisse';go('chorale')};
function monthsOf(L){return [...new Set(L.map(o=>String(o.date||'').slice(0,7)).filter(x=>/^\d{4}-\d{2}$/.test(x)))].sort().reverse()}
const MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const mLab=p=>{const m=/^(\d{4})-(\d{2})$/.exec(p||'');return m?MO[+m[2]-1]+' '+m[1]:p};
function filt(L){return L.filter(o=>(!st.per||String(o.date||'').startsWith(st.per))&&(!st.dev||o.dev===st.dev)&&(!st.k||o.k===st.k))}
window.v57Caisse=function(n){return safe(()=>{const L=ops(n),T=totals(n,L),F=filt(L),D=usedDevs(T);
  const cats={};L.filter(o=>o.k==='rec').forEach(o=>{const c=o.cat||'Autre';cats[c]=cats[c]||{};cats[c][o.dev]=r2((cats[c][o.dev]||0)+o.montant)});
  const TR=CC().transferts.filter(t=>t&&mine(t)&&nz(t.chorale)===nz(n)).sort((a,b)=>(b.ts||0)-(a.ts||0));
  const KL={rec:'Recette',dep:'Dépense',trf:'Transfert'};
  const opt=(v,l,s)=>`<option value="${E(v)}" ${s===v?'selected':''}>${E(l)}</option>`;
  return `<div class="card v57box"><div class=row style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h3 style="margin:0">🏦 Caisse Chorale — ${E(n)}</h3><div class=row style="gap:6px;flex-wrap:wrap">${canTrf(n)?`<button type=button class=pri data-n="${E(n)}" onclick="v57TrfForm(this.dataset.n)">📤 Transférer vers le Département</button>`:''}<button type=button data-n="${E(n)}" onclick="v57Csv(this.dataset.n)">⬇️ Export CSV</button><button type=button data-n="${E(n)}" onclick="v57Print(this.dataset.n)">🖨️ Imprimer</button></div></div>
  <p class=mut style="margin:4px 0 8px">Règle de gestion : <b>toutes les contributions financières sans exception</b> (cotisations, dons, quêtes, recettes d’événements, uniformes, projets, contributions de répétition, recettes saisies en Finances) sont comptabilisées dans cette caisse, ventilées par devise. Les dépenses payées et les transferts vers la Caisse du Département sont déduits automatiquement.</p>
  ${soldeCards(n,T)}</div>
  <div class=card><h4 style="margin:0 0 6px">📊 Ventilation des recettes par nature et par devise</h4>${Object.keys(cats).length?`<div class=tw><table class=v57t><tr><th>Nature</th>${D.map(d=>`<th style="text-align:right">${E(d)}</th>`).join('')}</tr>${Object.keys(cats).sort().map(c=>`<tr><td>${E(c)}</td>${D.map(d=>`<td style="text-align:right">${cats[c][d]?fm(cats[c][d]):'—'}</td>`).join('')}</tr>`).join('')}<tr><th>Total des recettes</th>${D.map(d=>`<th style="text-align:right">${fm((T[d]||{}).rec||0)}</th>`).join('')}</tr></table></div>`:'<p class=mut style="margin:0">Aucune recette enregistrée.</p>'}</div>
  <div class=card><h4 style="margin:0 0 6px">🔁 Journal des transferts — Caisse Chorale ➔ Caisse Département</h4>${TR.length?`<div class=tw><table class=v57t><tr><th>Date</th><th>Référence</th><th>Auteur</th><th style="text-align:right">Montant</th><th>Devise</th><th>Caisse source</th><th>Caisse destination</th><th>Statut</th><th></th></tr>${TR.map(t=>`<tr${t.annule?' style="opacity:.6"':''}><td>${E(frd(t.date))}<br><small class=mut>${E(new Date(t.ts||0).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))}</small></td><td>${E(t.ref||'')}</td><td>${E(t.par||'')}</td><td style="text-align:right">${fm(t.montant)}</td><td>${E(t.dev)}</td><td>Caisse Chorale — ${E(t.chorale)}</td><td>Caisse Département — ${E(t.depNom||depName(t.dep))}</td><td>${t.annule?'Annulé le '+E(frd(new Date(t.annule.ts).toISOString().slice(0,10)))+' par '+E(t.annule.par):'✅ Exécuté'}</td><td><button type=button onclick="v57Recu('${E(t.id)}')">🧾 Reçu</button>${!t.annule&&isAdm()?` <button type=button class=ko onclick="v57TrfCancel('${E(t.id)}')">Annuler</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class=mut style="margin:0">Aucun transfert enregistré.</p>'}</div>
  <div class=card><h4 style="margin:0 0 6px">📒 Journal complet de la caisse</h4><div class=row style="gap:8px;flex-wrap:wrap;align-items:flex-end"><div><label>Période</label><select onchange="window.__v57st.per=this.value;go('chorale')">${opt('','Toutes',st.per)}${monthsOf(L).map(p=>opt(p,mLab(p),st.per)).join('')}</select></div><div><label>Devise</label><select onchange="window.__v57st.dev=this.value;go('chorale')">${opt('','Toutes',st.dev)}${D.map(d=>opt(d,d,st.dev)).join('')}</select></div><div><label>Type</label><select onchange="window.__v57st.k=this.value;go('chorale')">${opt('','Tous',st.k)}${opt('rec','Recettes',st.k)}${opt('dep','Dépenses',st.k)}${opt('trf','Transferts',st.k)}</select></div></div>
  ${F.length?`<div class=tw style="margin-top:8px"><table class=v57t><tr><th>Date</th><th>Type</th><th>Nature / origine</th><th>Détail</th><th style="text-align:right">Montant</th><th>Devise</th></tr>${F.slice(0,300).map(o=>`<tr><td>${E(frd(o.date))}</td><td>${KL[o.k]}</td><td>${E(o.cat)}<br><small class=mut>${E(o.src)}</small></td><td>${E(o.lib)}</td><td style="text-align:right;color:${o.k==='rec'?'#1f8a4c':'#b3372f'}">${o.k==='rec'?'+ ':'− '}${fm(o.montant)}</td><td>${E(o.dev)}</td></tr>`).join('')}</table></div>${F.length>300?'<p class=mut><small>300 dernières lignes affichées — utilisez les filtres ou l’export CSV.</small></p>':''}`:'<p class=mut>Aucun mouvement pour ces critères.</p>'}</div>
  ${isAdm()?`<div class=card><h4 style="margin:0 0 6px">⚙️ Devises de la caisse</h4><p class=mut style="margin:0 0 6px">Devises actives : <b>${DEVS().map(E).join(', ')}</b>. Ajoutez une autre devise si nécessaire (code ISO à 3 lettres, ex. XAF, ZAR, GBP) : elle sera disponible dans toute l’application.</p><div class=row style="gap:6px"><input id=v57dev maxlength=3 placeholder="Code" style="max-width:110px;text-transform:uppercase"><button type=button onclick="v57DevAdd()">➕ Ajouter la devise</button></div></div>`:''}`},'caisse')||'<div class=card><p class=mut>Erreur d’affichage de la caisse.</p></div>'};
window.v57DevAdd=function(){if(!isAdm())return;const v=String((G('v57dev')||{}).value||'').toUpperCase().trim();if(!/^[A-Z]{3}$/.test(v))return alert('Indiquez un code de devise à 3 lettres (ex. XAF).');const d=DB();d.set=d.set||{};d.set.devExtra=Array.isArray(d.set.devExtra)?d.set.devExtra:[];if(DEVS().includes(v))return alert('Cette devise existe déjà.');d.set.devExtra.push(v);devApply();LOG('Devise ajoutée : '+v);SAVE();go(CUR()||'chorale')};
/* ---------- transfert ---------- */
function modal(html){const o=G('v57m');if(o)o.remove();const b=document.createElement('div');b.id='v57m';b.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';b.innerHTML=`<div class=card style="width:min(540px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff);color:var(--ink,#16252f)">${html}</div>`;b.addEventListener('click',e=>{if(e.target===b)b.remove()});document.body.appendChild(b);return b}
const close=()=>{const o=G('v57m');if(o)o.remove()};window.v57Close=close;
window.v57TrfForm=function(n){if(!canTrf(n))return alert('⛔ Seuls l’administrateur, le trésorier de l’église et le président ou le trésorier de la chorale peuvent transférer des fonds.');
  const T=totals(n),D=DEVS(),first=D.find(d=>(T[d]||{}).sol>0)||D[0];
  modal(`<div class=row style="justify-content:space-between"><h3 style="margin:0">📤 Transférer vers le Département</h3><button type=button onclick="v57Close()">✕</button></div>
  <p class=mut style="margin:6px 0">Source : <b>Caisse Chorale — ${E(n)}</b>. Le transfert débite immédiatement la caisse de la chorale et crédite immédiatement la caisse du département choisi, dans la même devise.</p>
  <label>Caisse destination (département)</label><select id=v57dep>${DEPS().map(x=>`<option value="${E(x[0])}" ${x[0]==='musique'?'selected':''}>${E((x[2]||'')+' '+x[1])}</option>`).join('')}</select>
  <div class=v30r style="display:flex;gap:8px"><div style="flex:2"><label>Montant</label><input id=v57mt type=number min=0 step=0.01 inputmode=decimal></div><div style="flex:1"><label>Devise</label><select id=v57dv>${D.map(d=>`<option ${d===first?'selected':''}>${E(d)}</option>`).join('')}</select></div></div>
  <div id=v57av class=v57info></div>
  <label>Motif</label><input id=v57mo maxlength=150 value="Versement à la caisse du département">
  <label>Date</label><input id=v57dt type=date value="${today()}" max="${today()}">
  <p id=v57er class=err style="color:#b3372f;min-height:1em;margin:6px 0"></p>
  <div class=row style="gap:8px;justify-content:flex-end"><button type=button onclick="v57Close()">Annuler</button><button type=button class=pri id=v57go data-n="${E(n)}" onclick="v57TrfSave(this.dataset.n)">✅ Valider le transfert</button></div>`);
  const rf=()=>{const dv=G('v57dv').value,dp=G('v57dep').value,m=r2(+G('v57mt').value||0),s=bal(n,dv),ds=depBal(dp,dv);G('v57av').innerHTML=`Solde Caisse Chorale : <b>${fm(s)} ${E(dv)}</b>${m>0?` → après transfert : <b>${fm(s-m)} ${E(dv)}</b>`:''}<br>Solde Caisse ${E(depName(dp))} : <b>${fm(ds)} ${E(dv)}</b>${m>0?` → après transfert : <b>${fm(ds+m)} ${E(dv)}</b>`:''}`;G('v57er').textContent=m>s?'Solde insuffisant dans cette devise.':''};
  ['v57dv','v57dep','v57mt'].forEach(i=>{G(i).addEventListener('input',rf);G(i).addEventListener('change',rf)});rf();setTimeout(()=>{try{G('v57mt').focus()}catch(e){}},50)};
function nextRef(){const p=today().slice(0,7).replace('-','');const L=CC().transferts.filter(t=>mine(t)&&String(t.ref||'').startsWith('TRF-CH-'+p));return 'TRF-CH-'+p+'-'+String(L.length+1).padStart(3,'0')}
let busy=false;
window.v57TrfSave=function(n){if(busy)return;if(!canTrf(n))return;const er=t=>{G('v57er').textContent=t};
  const dp=G('v57dep').value,dv=G('v57dv').value,m=r2(+G('v57mt').value||0),mo=(G('v57mo').value||'').trim()||'Versement à la caisse du département',dt=G('v57dt').value||today();
  if(!(m>0))return er('Indiquez un montant supérieur à 0.');if(!DEVS().includes(dv))return er('Devise invalide.');if(!dp)return er('Choisissez le département destinataire.');
  if(dt>today())return er('La date ne peut pas être dans le futur.');
  const s=bal(n,dv);if(m>s)return er('Solde insuffisant : disponible '+fm(s)+' '+dv+', demandé '+fm(m)+' '+dv+'. Le transfert n’est pas exécuté.');
  busy=true;try{const u=ME(),id='ct'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ref=nextRef(),dn=depName(dp),dA=depBal(dp,dv);
    const dcId='dc'+id;DCx().entrees.unshift({id:dcId,egl:EG(),dep:dp,responsable:u.nom,libelle:'Transfert reçu — Caisse Chorale '+n+' (réf. '+ref+')',montant:m,dev:dv,date:dt,par:u.nom,ts:Date.now(),v57trf:id,src:'chorale:'+n});
    const t={id,ref,egl:EG(),chorale:n,dep:dp,depNom:dn,montant:m,dev:dv,date:dt,motif:mo,par:u.nom,parId:u.id,role:u.role,ts:Date.now(),dcId,soldeAvant:s,soldeApres:r2(s-m),depAvant:dA,depApres:r2(dA+m),src:'Caisse Chorale — '+n,dst:'Caisse Département — '+dn};
    CC().transferts.unshift(t);LOG('Transfert '+ref+' : '+fm(m)+' '+dv+' de la Caisse Chorale « '+n+' » vers la Caisse du Département « '+dn+' » ('+mo+')');SAVE();
    close();rerender();setTimeout(()=>v57Recu(id,true),30)}finally{busy=false}};
function rerender(){try{if(window._dep&&window._dep.ch&&typeof window.depRender==='function'&&!/^chorale$/.test(CUR())){window.depRender();return}}catch(e){}try{go(CUR()||'chorale')}catch(e){}}
window.v57TrfCancel=function(id){if(!isAdm())return alert('Seul l’administrateur peut annuler un transfert.');const t=CC().transferts.find(x=>x.id===id);if(!t||t.annule)return;
  const ds=depBal(t.dep,t.dev);if(ds<t.montant)return alert('Annulation impossible : la Caisse '+(t.depNom||depName(t.dep))+' ne dispose plus que de '+fm(ds)+' '+t.dev+' (montant du transfert '+fm(t.montant)+' '+t.dev+').');
  const why=prompt('Motif de l’annulation du transfert '+t.ref+' :','');if(why===null)return;if(!why.trim())return alert('Le motif est obligatoire.');
  const C=DCx();C.entrees=C.entrees.filter(x=>x.id!==t.dcId&&x.v57trf!==t.id);t.annule={par:(ME()||{}).nom||'',ts:Date.now(),motif:why.trim()};LOG('Annulation du transfert '+t.ref+' ('+fm(t.montant)+' '+t.dev+') — motif : '+why.trim());SAVE();rerender()};
window.v57Recu=function(id,fresh){const t=CC().transferts.find(x=>x.id===id);if(!t)return;
  modal(`<div class=row style="justify-content:space-between"><h3 style="margin:0">🧾 ${fresh?'Transfert effectué':'Reçu de transfert'}</h3><button type=button onclick="v57Close()">✕</button></div>
  ${fresh?'<p style="color:#1f8a4c;margin:6px 0"><b>✅ Soldes mis à jour immédiatement.</b></p>':''}
  <table class=v57t><tr><th>Référence</th><td><b>${E(t.ref)}</b></td></tr><tr><th>Date</th><td>${E(frd(t.date))} · enregistré le ${E(new Date(t.ts).toLocaleString('fr-FR'))}</td></tr><tr><th>Auteur</th><td>${E(t.par)}</td></tr><tr><th>Montant</th><td><b>${fm(t.montant)} ${E(t.dev)}</b></td></tr><tr><th>Caisse source</th><td>Caisse Chorale — ${E(t.chorale)}<br><small class=mut>${fm(t.soldeAvant)} → ${fm(t.soldeApres)} ${E(t.dev)}</small></td></tr><tr><th>Caisse destination</th><td>Caisse Département — ${E(t.depNom)}<br><small class=mut>${fm(t.depAvant)} → ${fm(t.depApres)} ${E(t.dev)}</small></td></tr><tr><th>Motif</th><td>${E(t.motif)}</td></tr>${t.annule?`<tr><th>Statut</th><td style="color:#b3372f">Annulé par ${E(t.annule.par)} — ${E(t.annule.motif)}</td></tr>`:''}</table>
  <div class=row style="gap:8px;justify-content:flex-end;margin-top:10px"><button type=button onclick="v57RecuPrint('${E(t.id)}')">🖨️ Imprimer le reçu</button><button type=button class=pri onclick="v57Close()">Fermer</button></div>`)};
const PCSS='body{font-family:system-ui,Segoe UI,sans-serif;color:#16252f;padding:18px}h1{font-size:18px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #9aa7b1;padding:5px 7px;font-size:12px;text-align:left;vertical-align:top}th{background:#eef2f5}.r{text-align:right}.f{font-size:11px;color:#555;margin-top:14px}';
function pw(title,body){const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pour imprimer.');w.document.write(`<html><head><meta charset=utf-8><title>${E(title)}</title><style>${PCSS}</style></head><body>${body}<p class=f>Édité le ${new Date().toLocaleString('fr-FR')} par ${E((ME()||{}).nom||'')} — ${E(EG()||'Église')}</p></body></html>`);w.document.close();setTimeout(()=>{try{w.print()}catch(e){}},300)}
window.v57RecuPrint=function(id){const t=CC().transferts.find(x=>x.id===id);if(!t)return;pw('Reçu '+t.ref,`<h1>Reçu de transfert — ${E(t.ref)}</h1><table><tr><th>Date</th><td>${E(frd(t.date))}</td></tr><tr><th>Auteur</th><td>${E(t.par)}</td></tr><tr><th>Montant</th><td><b>${fm(t.montant)} ${E(t.dev)}</b></td></tr><tr><th>Caisse source</th><td>Caisse Chorale — ${E(t.chorale)} (solde ${fm(t.soldeAvant)} → ${fm(t.soldeApres)} ${E(t.dev)})</td></tr><tr><th>Caisse destination</th><td>Caisse Département — ${E(t.depNom)} (solde ${fm(t.depAvant)} → ${fm(t.depApres)} ${E(t.dev)})</td></tr><tr><th>Motif</th><td>${E(t.motif)}</td></tr>${t.annule?`<tr><th>Statut</th><td>ANNULÉ par ${E(t.annule.par)} — ${E(t.annule.motif)}</td></tr>`:''}</table><table><tr><td style="height:60px;width:50%">Signature de l’auteur</td><td>Visa du département</td></tr></table>`)};
window.v57Print=function(n){const L=filt(ops(n)),T=totals(n),D=usedDevs(T);pw('Caisse Chorale '+n,`<h1>Caisse Chorale — ${E(n)}</h1><p>${st.per?'Période : '+E(mLab(st.per)):'Toutes périodes'}${st.dev?' · Devise : '+E(st.dev):''}</p><table><tr><th>Devise</th><th class=r>Recettes</th><th class=r>Dépenses</th><th class=r>Transferts</th><th class=r>Solde</th></tr>${D.map(d=>{const t=T[d]||{};return `<tr><td>${E(d)}</td><td class=r>${fm(t.rec||0)}</td><td class=r>${fm(t.dep||0)}</td><td class=r>${fm(t.trf||0)}</td><td class=r><b>${fm(t.sol||0)}</b></td></tr>`}).join('')}</table><table><tr><th>Date</th><th>Type</th><th>Nature</th><th>Détail</th><th class=r>Montant</th><th>Devise</th></tr>${L.map(o=>`<tr><td>${E(frd(o.date))}</td><td>${{rec:'Recette',dep:'Dépense',trf:'Transfert'}[o.k]}</td><td>${E(o.cat)}</td><td>${E(o.lib)}</td><td class=r>${o.k==='rec'?'+':'−'} ${fm(o.montant)}</td><td>${E(o.dev)}</td></tr>`).join('')}</table>`)};
window.v57Csv=function(n){const L=filt(ops(n));const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const rows=[['Date','Type','Nature','Origine','Détail','Montant','Devise','Saisi par'].map(q).join(';')].concat(L.map(o=>[frd(o.date),{rec:'Recette',dep:'Dépense',trf:'Transfert'}[o.k],o.cat,o.src,o.lib,(o.k==='rec'?'':'-')+String(r2(o.montant)).replace('.',','),o.dev,o.par].map(q).join(';')));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='caisse_chorale_'+nz(n)+(st.per?'_'+st.per:'')+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
/* ---------- protections : une entrée de département issue d'un transfert ne se modifie pas à la main ---------- */
function protect(){['dcEntryDel','dcEntryForm'].forEach(k=>{const f=window[k];if(typeof f!=='function'||f.__v57)return;const w=function(a,b){const id=k==='dcEntryDel'?a:b;const d=DB();const x=id&&d&&d.depCompte&&(d.depCompte.entrees||[]).find(y=>y.id===id);if(x&&x.v57trf)return alert('🔒 Cette entrée provient d’un transfert de la Caisse Chorale. Pour la corriger, l’administrateur annule le transfert depuis la Caisse Chorale (onglet « Caisse chorale »).');return f.apply(this,arguments)};w.__v57=1;window[k]=w})}
protect();setInterval(()=>safe(protect,'protect'),3000);
/* ---------- correctif : deux fonctions chorTab coexistaient (espace Musique et module Chorale) ---------- */
function fixTab(){const f=window.chorTab;if(typeof f!=='function'||f.__v57)return;const w=function(t){if(['cont','sort','mvt'].includes(t)&&window._dep&&window._dep.ch&&typeof window.depRender==='function'){window._dep.ch.tab=t;window.depRender();return}return f.apply(this,arguments)};w.__v57=1;window.chorTab=w}
fixTab();setInterval(()=>safe(fixTab,'tab'),3000);
const css=document.createElement('style');css.textContent=`.v57g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.v57c{border:1px solid var(--bd,#dfe6ea);border-left:5px solid #1f8a4c;border-radius:12px;padding:10px 12px;background:var(--card,#fff)}.v57c.neg{border-left-color:#b3372f}
.v57c small{display:block;color:var(--mut,#6b7a86);font-size:12px}.v57c b{display:block;font-size:20px;margin:2px 0}.v57c span{font-size:11.5px;color:var(--mut,#6b7a86)}
.v57t{width:100%;border-collapse:collapse}.v57t th,.v57t td{padding:6px 8px;border-bottom:1px solid var(--bd,#e3e8ec);text-align:left;vertical-align:top;font-size:13.5px}
.v57info{background:#eef6f0;border:1px solid #cfe5d6;color:#1d5b33;border-radius:10px;padding:8px 10px;margin:8px 0;font-size:13.5px}
.v57box{border-top:4px solid var(--acc,#c9a227)}`;document.head.appendChild(css);
})();
