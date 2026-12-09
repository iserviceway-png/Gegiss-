
/* GEGISS V1.46 — Module « Gestion & Calendrier du Département de Musique » (ajout, aucune fonction existante retirée).
   A. Calendrier trimestriel des prestations : saisie / ajustement par le Directeur du Département de Musique, publication,
      visibilité immédiate pour les Chorales, le Secrétaire de chorale, l'Ancien superviseur et le Départementaire fédéral.
   B. Espace d'échange direct Secrétariat des chorales ↔ Directeur (remarques, demandes de modification, confirmations),
      avec historique complet et accusés de lecture.
   C. Soumission des plannings de chorale par le Secrétaire → notification au Directeur → Valider / Ajuster / Renvoyer
      pour correction ; les plannings validés alimentent automatiquement le brouillon du calendrier trimestriel.
   Matrice des droits (cahier des charges) :
      Préparer / proposer un planning ........ Secrétaire de chorale
      Valider & publier le calendrier ......... Directeur de Département
      Espace d'échange direct ................ Directeur, Secrétaire de chorale
      Consulter le calendrier publié ......... Directeur, Secrétaire, Chorales, Ancien superviseur, Départementaire fédéral
   L'administrateur garde un contrôle total ; chaque droit reste réglable dans Rôles & Actions (module « calmusique »). */
(function(){'use strict';
if(window.__v47)return;window.__v47=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v47 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const sameE=(a,b)=>nz(a)===nz(b);
const NID=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const frdt=ts=>{try{const d=new Date(ts);return d.toLocaleDateString('fr-FR')+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){}};
const FULL={view:true,add:true,edit:true,delete:true},VIEW={view:true,add:false,edit:false,delete:false},VAE={view:true,add:true,edit:true,delete:false};
const MOD='calmusique';
function act(u,m,a){if(!u)return false;if(u.role==='admin')return true;try{initActions(u)}catch(e){}return !!(u.actions&&u.actions[m]&&u.actions[m][a])}
function setAct(u,m,o){try{initActions(u)}catch(e){}u.actions=u.actions||{};
  const r=Object.assign({view:false,add:false,edit:false,delete:false},u.actions[m]||{},o||{});
  if(r.add||r.edit||r.delete)r.view=true;u.actions[m]=r;u.perms=Array.isArray(u.perms)?u.perms:[];
  if(r.view&&!u.perms.includes(m))u.perms.push(m);if(!r.view)u.perms=u.perms.filter(x=>x!==m)}
function notify(L,msg,egl){safe(()=>{const u0=ME();db.chat=db.chat||[];const ts=Date.now();const seen=new Set();
  (L||[]).forEach((u,i)=>{if(!u||seen.has(u.id)||(u0&&u.id===u0.id))return;seen.add(u.id);db.chat.push({id:(typeof uid==='function'?uid():NID('ch')),ts:ts+i,date:T0(),r:0,egl:egl||u.eglise||eg(),from:'u:'+(u0?u0.id:'sys'),to:'u:'+u.id,by:(u0&&u0.nom)||'Gegiss',txt:msg})});
  if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}
function printIt(title,html){try{if(typeof printDoc==='function')return printDoc(`<h2>${E(title)}</h2>`+html)}catch(e){}window.print()}
function modal(id,html,w){const o=G(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.className='v46ov v47ov';
  b.innerHTML=`<div class=card style="width:min(${w||720}px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)">${html}</div>`;
  b.addEventListener('click',e=>{if(e.target===b)b.remove()});document.body.appendChild(b);return b}
window.v47Close=id=>{const x=G(id);if(x)x.remove()};
const jsq=v=>E(JSON.stringify(String(v==null?'':v)));
const ask=async m=>{try{if(typeof ensAsk==='function')return await ensAsk(m)}catch(e){}return confirm(m)};

if(!G('v47css')){const s=document.createElement('style');s.id='v47css';s.textContent=`
.v46ov{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:10px}
.v47tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.v47st{display:inline-block;padding:2px 9px;border-radius:10px;font-size:12px;font-weight:700;background:#eef3f6;color:#24414f}
.v47st.pub,.v47st.valide{background:#e3f4ea;color:#1e6b40}.v47st.soumis{background:#fff4dc;color:#8a5a00}
.v47st.renvoye{background:#fde8e6;color:#a1322a}.v47st.ajuste{background:#e7eefc;color:#2b4c9b}.v47st.brouillon{background:#eef0f2;color:#555}
.v47thread{display:flex;flex-direction:column;gap:6px;max-height:420px;overflow:auto;padding:6px;border:1px solid #e1e7eb;border-radius:10px;background:#fafcfd}
.v47msg{max-width:82%;padding:7px 10px;border-radius:10px;background:#fff;border:1px solid #e1e7eb}
.v47msg.me{align-self:flex-end;background:#e9f3ee;border-color:#cfe5d8}
.v47msg small{display:block;color:#6b7b85;font-size:11px;margin-top:3px}
.v47cat{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.3px;color:#8a6d1f}
.v47conf{color:#a1322a;font-weight:700}
.v47badge{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:#c0392b;color:#fff;font-size:11px;text-align:center;margin-left:4px}
.v47mx td,.v47mx th{text-align:center}.v47mx td:first-child,.v47mx th:first-child{text-align:left}
.v47month{margin:10px 0 4px;font-weight:700;color:#24414f;border-bottom:2px solid #b49a55;padding-bottom:2px}
.v47ed input,.v47ed select{min-width:90px}
`;document.head.appendChild(s)}

/* ---------- données (tableau unique, synchronisable) ---------- */
const MC=()=>{if(!Array.isArray(db.musCal))db.musCal=[];return db.musCal};
const touch=x=>{x.rev=(+x.rev||0)+1;x.upd=Date.now();return x};
const TYPES=['Culte du Sabbat','Culte dominical','Culte de jeunesse','Semaine de prière','Concert','Évangélisation','Cérémonie (mariage, funérailles…)','Échange / visite inter-chorales','Répétition générale','Autre'];
const TRIL=['1er trimestre (janv.–mars)','2e trimestre (avr.–juin)','3e trimestre (juil.–sept.)','4e trimestre (oct.–déc.)'];
const triOf=d=>{const m=+(String(d||T0()).slice(5,7))||1;return Math.floor((m-1)/3)+1};
const triRange=(an,t)=>{const m1=(t-1)*3+1,m3=m1+2;const last=new Date(an,m3,0).getDate();return [an+'-'+String(m1).padStart(2,'0')+'-01',an+'-'+String(m3).padStart(2,'0')+'-'+String(last).padStart(2,'0')]};
const inTri=(d,an,t)=>{const r=triRange(an,t);return d>=r[0]&&d<=r[1]};
const ST=()=>{window.__v47s=window.__v47s||{};const s=window.__v47s;if(!s.an){s.an=+T0().slice(0,4);s.tri=triOf(T0())}return s};
const fedOf=e=>{try{return typeof fedOfChurch==='function'?(fedOfChurch(e)||''):''}catch(x){return ''}};

/* ---------- acteurs ---------- */
const CHOR_R=['president_chorale','secretaire_chorale','tresorier_chorale'];
const isMus=n=>/musi/i.test(String(n||''));
const isDirU=u=>!!u&&u.role==='departement'&&isMus(u.dept);
const isSecU=u=>!!u&&u.role==='secretaire_chorale';
const isChorU=u=>!!u&&CHOR_R.includes(u.role);
const isSupU=u=>!!u&&u.role==='ancien_sup'&&(!u.dept||isMus(u.dept));
const isAdm=()=>{const u=ME();return !!u&&u.role==='admin'};
const egUsers=()=>(db.users||[]).filter(u=>u&&!u.blocked&&u.role!=='admin'&&sameE(u.eglise,eg()));
function chorList(){const s=new Map();const add=n=>{n=String(n||'').trim();if(n&&!s.has(nz(n)))s.set(nz(n),n)};
  safe(()=>((db.chorale&&db.chorale.list)||[]).forEach(c=>{if(c&&sameE(c.egl||eg(),eg()))add(c.nom)}),'cl1');
  egUsers().forEach(u=>{if(isChorU(u))add(u.dept)});
  safe(()=>((db.chorale&&db.chorale.choristes)||[]).forEach(c=>{if(c&&(!c.egl||sameE(c.egl,eg())))add(c.chorale)}),'cl2');
  return [...s.values()].sort((a,b)=>a.localeCompare(b,'fr'))}
const myChor=()=>{const u=ME();return u&&isChorU(u)?String(u.dept||'').trim():''};
/* droits effectifs = matrice du cahier des charges ∩ réglages Rôles & Actions */
const R={
  consult:()=>{const u=ME();return !!u&&(u.role==='admin'||act(u,MOD,'view'))},
  propose:()=>{const u=ME();return !!u&&(u.role==='admin'||(isSecU(u)&&act(u,MOD,'add')))},
  publish:()=>{const u=ME();return !!u&&(u.role==='admin'||(isDirU(u)&&act(u,MOD,'edit')))},
  exchange:()=>{const u=ME();return !!u&&(u.role==='admin'||((isDirU(u)||isSecU(u))&&act(u,MOD,'view')))}
};
const dirs=()=>egUsers().filter(isDirU);
const secsOf=ch=>egUsers().filter(u=>isSecU(u)&&nz(u.dept)===nz(ch));
const presOf=ch=>egUsers().filter(u=>u.role==='president_chorale'&&nz(u.dept)===nz(ch));
const audience=()=>egUsers().filter(u=>isChorU(u)||isSupU(u)||isDirU(u)||['pasteur','secretaire'].includes(u.role));

/* ---------- module, droits, migration ---------- */
function regMod(){safe(()=>{if(!MODS.some(m=>m[0]===MOD))MODS.push([MOD,'Calendrier & planning Musique']);if(Array.isArray(ALL)&&!ALL.includes(MOD))ALL.push(MOD);IC[MOD]='🗓️';
  let g=GR.find(x=>x[0]==='Départements');if(!g){const i=GR.findIndex(x=>x[0]==='Église');g=['Départements',[]];GR.splice(i>=0?i+1:1,0,g)}
  GR.forEach(x=>{if(x!==g){const i=x[1].indexOf(MOD);if(i>=0)x[1].splice(i,1)}});if(!g[1].includes(MOD))g[1].push(MOD)},'reg')}
regMod();setTimeout(()=>safe(regMod,'reg0'),900);setInterval(()=>safe(regMod,'regT'),5000);
function legacy(u){return null; /* aucun droit hérité du rôle */ if(isDirU(u))return FULL;if(isSecU(u))return VAE;if(isChorU(u)||isSupU(u)||['pasteur','secretaire'].includes(u.role))return VIEW;return null}
function seedDefaults(){safe(()=>{const RD={secretaire_chorale:1,president_chorale:1,tresorier_chorale:1,pasteur:1,secretaire:1};
  (db.roles||[]).forEach(r=>{if(r&&RD[r.key]&&Array.isArray(r.perms)&&!r.__v47){r.__v47=1;if(!r.perms.includes(MOD))r.perms.push(MOD)}})},'def')}
function migrate(){if(typeof db==='undefined'||!db||!Array.isArray(db.users))return;let ch=false;seedDefaults();
  db.users.forEach(u=>{if(!u||u.role==='admin')return;const sig=u.role+'|'+nz(u.dept);if(u.v47seen===sig)return;
    const r=legacy(u);if(r&&!act(u,MOD,'view')){setAct(u,MOD,r);ch=true}
    else if(r&&r===FULL&&!act(u,MOD,'edit')&&!u.v47seen){setAct(u,MOD,r);ch=true}
    u.v47seen=sig;ch=true});
  if(ch)SAVE()}
window.v47Migrate=migrate;setTimeout(()=>safe(migrate,'mig0'),1100);setInterval(()=>safe(migrate,'migT'),6000);
function installCan(){const c=window.can;if(typeof c!=='function'||c.__v47)return;
  const w=function(m){const u=ME();if(u&&m===MOD)return u.role==='admin'||act(u,MOD,'view');return c.apply(this,arguments)};
  Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});w.__v47=1;window.can=w}
installCan();setInterval(()=>safe(installCan,'can'),3000);

/* ---------- accès aux enregistrements ---------- */
function calOf(an,tri,create){const e=eg();let c=MC().find(x=>x.t==='cal'&&sameE(x.egl,e)&&+x.an===+an&&+x.tri===+tri);
  if(!c&&create){c=touch({id:NID('mcal'),t:'cal',egl:e,fed:fedOf(e),an:+an,tri:+tri,items:[],pub:null,ver:0,hist:[]});MC().push(c)}return c}
const plansOf=(an,tri)=>MC().filter(x=>x.t==='plan'&&sameE(x.egl,eg())&&+x.an===+an&&+x.tri===+tri);
function planOf(ch,an,tri,create){let p=plansOf(an,tri).find(x=>nz(x.chor)===nz(ch));
  if(!p&&create){p=touch({id:NID('mpl'),t:'plan',egl:eg(),chor:ch,an:+an,tri:+tri,statut:'brouillon',items:[],v:1,hist:[]});MC().push(p)}return p}
const msgsOf=ch=>MC().filter(x=>x.t==='msg'&&sameE(x.egl,eg())&&(!ch||nz(x.chor)===nz(ch))).sort((a,b)=>a.ts-b.ts);
const side=()=>{const u=ME();return u&&isSecU(u)?'sec':'dir'};
const unread=ch=>msgsOf(ch).filter(m=>m.from!==side()&&!(m.lu&&m.lu[side()])).length;
const hist=(x,txt)=>{x.hist=Array.isArray(x.hist)?x.hist:[];const u=ME();x.hist.push({ts:Date.now(),by:(u&&u.nom)||'',txt})};
const STL={brouillon:'Brouillon',soumis:'Soumis — en attente',valide:'Validé',ajuste:'Validé avec ajustements',renvoye:'Renvoyé pour correction'};
const stBadge=s=>`<span class="v47st ${E(s)}">${E(STL[s]||s)}</span>`;
const sortItems=L=>(L||[]).slice().sort((a,b)=>(a.date+(a.hr||'')).localeCompare(b.date+(b.hr||'')));
function conflicts(L){const out=new Set();const S=sortItems(L);
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j];if(a.date!==b.date)break;
    const sameSlot=(a.hr||'')&&a.hr===b.hr;const sameChor=nz(a.chor)&&nz(a.chor)===nz(b.chor);
    if((sameSlot&&nz(a.lieu)===nz(b.lieu)&&!sameChor)||(sameChor&&(!a.hr||!b.hr||a.hr===b.hr))){out.add(a.id);out.add(b.id)}}
  return out}

/* =====================================================================
   VUE PRINCIPALE
   ===================================================================== */
function tabsFor(){const t=[];if(R.publish())t.push(['cal','🗓️ Calendrier trimestriel'],['recus','📥 Plannings reçus']);
  if(R.propose())t.push(['plan','📋 Planning de ma chorale']);if(R.exchange())t.push(['ech','💬 Échanges Secrétariat ↔ Directeur']);
  if(R.consult())t.push(['pub','👁️ Calendrier publié']);t.push(['mx','🔐 Qui fait quoi']);return t}
function profil(){const u=ME();if(!u)return '';if(u.role==='admin')return 'Administrateur (contrôle total)';if(isDirU(u))return 'Directeur du Département de Musique';
  if(isSecU(u))return 'Secrétaire de chorale — '+(u.dept||'');if(isChorU(u))return (u.role==='president_chorale'?'Président':'Trésorier')+' de chorale — '+(u.dept||'');
  if(isSupU(u))return 'Ancien superviseur (Musique)';return u.role==='pasteur'?'Pasteur (consultation)':u.role==='secretaire'?'Secrétariat de l’église (consultation)':'Consultation'}
window.v47Tab=t=>{ST().tab=t;go(MOD)};
window.v47Tri=(d)=>{const s=ST();let t=s.tri+d,a=s.an;if(t<1){t=4;a--}if(t>4){t=1;a++}s.tri=t;s.an=a;go(MOD)};
window.v47TriSet=()=>{const s=ST();s.an=+G('v47an').value||s.an;s.tri=+G('v47tr').value||s.tri;go(MOD)};
V[MOD]=function(){
  if(!R.consult())return `<div class=card><h2>🗓️ Calendrier & planning Musique</h2><p class=mut>Accès non autorisé.</p></div>`;
  const s=ST(),T=tabsFor();if(!s.tab||!T.some(x=>x[0]===s.tab))s.tab=T[0][0];
  const nPend=R.publish()?plansOf(s.an,s.tri).filter(p=>p.statut==='soumis').length:0;
  const nUn=R.exchange()?(side()==='sec'?unread(myChor()):chorList().reduce((a,c)=>a+unread(c),0)):0;
  const yrs=[];for(let y=s.an-2;y<=s.an+2;y++)yrs.push(y);
  let h=`<div class=card><h2>🗓️ Gestion & calendrier — Département de Musique</h2>
  <p class=mut>Planification et validation des prestations chorales : les secrétaires de chorale proposent, le Directeur valide et publie, tous les acteurs concernés consultent le calendrier publié dès sa publication.</p>
  <p style="margin:4px 0"><span class=v47st>${E(profil())}</span> · Église : <b>${E(eg()||'—')}</b></p>
  <div class=row style="gap:6px;flex-wrap:wrap;align-items:center"><button onclick="v47Tri(-1)">◀</button>
   <select id=v47tr onchange="v47TriSet()" style="width:auto">${TRIL.map((l,i)=>`<option value=${i+1}${s.tri===i+1?' selected':''}>${l}</option>`).join('')}</select>
   <select id=v47an onchange="v47TriSet()" style="width:auto">${yrs.map(y=>`<option${y===s.an?' selected':''}>${y}</option>`).join('')}</select>
   <button onclick="v47Tri(1)">▶</button></div>
  <div class=v47tabs>${T.map(([k,l])=>`<button class="${s.tab===k?'pri':''}" onclick="v47Tab('${k}')">${l}${k==='recus'&&nPend?`<span class=v47badge>${nPend}</span>`:''}${k==='ech'&&nUn?`<span class=v47badge>${nUn}</span>`:''}</button>`).join('')}</div></div>`;
  h+=safe(()=>({cal:tabCal,recus:tabRecus,plan:tabPlan,ech:tabEch,pub:tabPub,mx:tabMx}[s.tab]||tabPub)(),'tab '+s.tab)||'<div class=card><p class=mut>Affichage indisponible.</p></div>';
  window.__v47sig=sigNow();return h};

/* ---------- tableau des prestations ---------- */
const WD=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short'})}catch(e){return ''}};
function itemsTable(L,o){o=o||{};const cf=o.pub?new Set():conflicts(o.conf||L);const S=sortItems(L);
  if(!S.length)return `<p class=mut>${E(o.empty||'Aucune prestation.')}</p>`;
  return `<div class=tw><table><tr><th>Date</th><th>Heure</th>${o.noChor?'':'<th>Chorale</th>'}<th>Type</th><th>Lieu</th><th>Programme / thème</th><th>Observations</th>${o.src?'<th>Origine</th>':''}${o.acts?'<th></th>':''}</tr>
  ${S.map(i=>`<tr${o.mine&&nz(i.chor)===nz(o.mine)?' style="background:#f2f9f5"':''}><td>${E(WD(i.date))} ${E(frd(i.date))}${cf.has(i.id)?' <span class=v47conf title="Conflit possible : même chorale ou même créneau et même lieu">⚠</span>':''}</td><td>${E(i.hr||'—')}</td>${o.noChor?'':`<td>${E(i.chor||'—')}</td>`}<td>${E(i.type||'—')}</td><td>${E(i.lieu||'—')}</td><td>${E(i.theme||'')}</td><td>${E(i.obs||'')}${i.adj&&!o.pub?' <span class=v47st title="Ajusté par le Directeur">ajusté</span>':''}</td>
  ${o.src?`<td><small>${i.src?'Planning '+E(i.chor||''):'Directeur'}</small></td>`:''}${o.acts?`<td style="white-space:nowrap">${o.acts(i)}</td>`:''}</tr>`).join('')}</table></div>`}

/* ---------- formulaire de prestation (calendrier ou planning) ---------- */
window.v47ItemForm=function(kind,rid,iid){const s=ST();const rec=MC().find(x=>x.id===rid);
  if(kind==='cal'&&!R.publish())return;if(kind==='plan'&&!canEditPlan(rec))return alert('Ce planning ne peut pas être modifié dans son état actuel.');
  const it=(rec&&iid&&(rec.items||[]).find(x=>x.id===iid))||{};const rg=triRange(s.an,s.tri);
  const chorSel=kind==='cal'?`<label>Chorale</label><select id=v47i_chor>${chorList().map(c=>`<option${nz(c)===nz(it.chor)?' selected':''}>${E(c)}</option>`).join('')}<option value="Toutes les chorales"${it.chor==='Toutes les chorales'?' selected':''}>Toutes les chorales (prestation commune)</option></select>`:`<p class=mut>Chorale : <b>${E(rec?rec.chor:'')}</b></p>`;
  modal('v47if',`<h3>${iid?'✎ Modifier':'＋ Ajouter'} une prestation</h3><p class=mut>${E(TRIL[s.tri-1])} ${s.an} — dates du ${frd(rg[0])} au ${frd(rg[1])}</p>
   <div class=v46grid2 style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">
   <div><label>Date</label><input id=v47i_date type=date min="${rg[0]}" max="${rg[1]}" value="${E(it.date||rg[0])}"></div>
   <div><label>Heure</label><input id=v47i_hr type=time value="${E(it.hr||'')}"></div>
   <div><label>Type de prestation</label><select id=v47i_type>${TYPES.map(t=>`<option${t===it.type?' selected':''}>${E(t)}</option>`).join('')}</select></div>
   <div><label>Lieu</label><input id=v47i_lieu value="${E(it.lieu||eg())}"></div></div>
   ${chorSel}<label>Programme / thème / chants</label><input id=v47i_theme value="${E(it.theme||'')}">
   <label>Observations</label><textarea id=v47i_obs rows=2>${E(it.obs||'')}</textarea>
   <div class=row style="margin-top:8px"><button class=pri onclick="v47ItemSave('${kind}','${rid||''}','${iid||''}')">💾 Enregistrer</button><button onclick="v47Close('v47if')">Annuler</button></div>`,620)};
window.v47ItemSave=function(kind,rid,iid){const s=ST();let rec=rid?MC().find(x=>x.id===rid):null;
  if(kind==='cal'){if(!R.publish())return;rec=rec||calOf(s.an,s.tri,true)}else{if(!rec||!canEditPlan(rec))return}
  const date=G('v47i_date').value;if(!date)return alert('Indiquez la date de la prestation.');
  if(!inTri(date,rec.an,rec.tri))return alert('La date doit se situer dans le '+TRIL[rec.tri-1]+' '+rec.an+'.');
  const o={date,hr:G('v47i_hr').value||'',type:G('v47i_type').value,lieu:G('v47i_lieu').value.trim(),theme:G('v47i_theme').value.trim(),obs:G('v47i_obs').value.trim(),chor:kind==='cal'?G('v47i_chor').value:rec.chor};
  rec.items=Array.isArray(rec.items)?rec.items:[];const u=ME();const dirAdj=kind==='plan'&&rec.statut==='soumis'&&R.publish();
  if(iid){const it=rec.items.find(x=>x.id===iid);if(it){Object.assign(it,o);if(dirAdj)it.adj=true}}else rec.items.push(Object.assign({id:NID('mi')},o,dirAdj?{adj:true}:{}));
  if(dirAdj)rec.adjusted=true;hist(rec,(iid?'Modification':'Ajout')+' : '+o.type+' du '+frd(date)+(dirAdj?' (ajustement du Directeur)':''));touch(rec);SAVE();v47Close('v47if');
  if(dirAdj)return v47PlanView(rec.id);go(MOD)};
window.v47ItemDel=async function(kind,rid,iid){const rec=MC().find(x=>x.id===rid);if(!rec)return;
  if(kind==='cal'&&!R.publish())return;if(kind==='plan'&&!canEditPlan(rec))return;
  const it=(rec.items||[]).find(x=>x.id===iid);if(!it||!(await ask('Retirer la prestation du '+frd(it.date)+' ('+it.type+') ?')))return;
  rec.items=rec.items.filter(x=>x.id!==iid);const dirAdj=kind==='plan'&&rec.statut==='soumis'&&R.publish();if(dirAdj)rec.adjusted=true;
  hist(rec,'Retrait : '+it.type+' du '+frd(it.date)+(dirAdj?' (ajustement du Directeur)':''));touch(rec);SAVE();if(dirAdj)return v47PlanView(rec.id);go(MOD)};

/* ---------- A. Calendrier trimestriel (Directeur) ---------- */
function tabCal(){const s=ST();const c=calOf(s.an,s.tri,false);const L=(c&&c.items)||[];
  const dirty=c&&JSON.stringify(sortItems(L).map(x=>[x.date,x.hr,x.chor,x.type,x.lieu,x.theme,x.obs]))!==JSON.stringify(sortItems((c.pub&&c.pub.items)||[]).map(x=>[x.date,x.hr,x.chor,x.type,x.lieu,x.theme,x.obs]));
  const cf=conflicts(L);const pend=plansOf(s.an,s.tri).filter(p=>p.statut==='soumis').length;
  let h=`<div class=card><h3>🗓️ Calendrier des prestations — ${E(TRIL[s.tri-1])} ${s.an}</h3>
  <p>${c&&c.pub?`<span class="v47st pub">Publié — version ${c.ver}</span> le ${E(frdt(c.pub.at))} par ${E(c.pub.by)}`:'<span class="v47st brouillon">Non publié</span>'}${dirty&&c&&c.ver?' · <span class=v47conf>Modifications non encore publiées</span>':''}</p>
  ${pend?`<div class=v46warn style="border-left:5px solid #c0392b;background:#fdf2f1;padding:8px 12px;border-radius:6px;margin:6px 0">📥 ${pend} planning(s) de chorale en attente d’examen. <button onclick="v47Tab('recus')">Examiner</button></div>`:''}
  ${cf.size?`<p class=v47conf>⚠ ${cf.size} prestation(s) en conflit possible (même chorale à la même date, ou même créneau et même lieu). Vérifiez avant de publier.</p>`:''}
  <div class=row style="gap:6px;flex-wrap:wrap"><button class=pri onclick="v47ItemForm('cal','${c?c.id:''}','')">＋ Ajouter une prestation</button>
  <button class=pri onclick="v47Publish()" ${L.length?'':'disabled'}>📢 ${c&&c.ver?'Publier la mise à jour':'Publier le calendrier'}</button>
  <button onclick="v47PrintCal('draft')">🖨️ Imprimer le brouillon</button></div>
  ${itemsTable(L,{src:1,empty:'Aucune prestation : ajoutez-en ou validez les plannings envoyés par les chorales.',acts:i=>`<button class=v46cb onclick="v47ItemForm('cal','${c.id}','${i.id}')">✎</button><button class=v46cb onclick="v47ItemDel('cal','${c.id}','${i.id}')">🗑</button>`})}</div>`;
  if(c&&(c.hist||[]).length)h+=`<div class=card><h3>📜 Historique du calendrier</h3><div class=tw><table><tr><th>Date</th><th>Par</th><th>Action</th></tr>${c.hist.slice().reverse().slice(0,40).map(x=>`<tr><td>${E(frdt(x.ts))}</td><td>${E(x.by)}</td><td>${E(x.txt)}</td></tr>`).join('')}</table></div></div>`;
  return h}
window.v47Publish=async function(){if(!R.publish())return alert('Seul le Directeur du Département de Musique peut publier le calendrier.');const s=ST();const c=calOf(s.an,s.tri,false);
  if(!c||!(c.items||[]).length)return alert('Le calendrier est vide.');const cf=conflicts(c.items);
  if(!(await ask((cf.size?'Attention : '+cf.size+' prestation(s) en conflit possible.\n':'')+'Publier le calendrier du '+TRIL[s.tri-1]+' '+s.an+' ('+c.items.length+' prestation(s)) ? Il sera immédiatement visible par les chorales, les secrétaires, l’Ancien superviseur et le Départementaire fédéral.')))return;
  const u=ME();const first=!c.ver;c.ver=(+c.ver||0)+1;c.fed=c.fed||fedOf(c.egl);c.pub={at:Date.now(),by:(u&&u.nom)||'',ver:c.ver,items:JSON.parse(JSON.stringify(sortItems(c.items)))};
  hist(c,(first?'Publication':'Publication de la mise à jour')+' — version '+c.ver+' ('+c.items.length+' prestations)');touch(c);
  notify(audience(),'🗓️ '+(first?'Calendrier des prestations publié':'Calendrier des prestations mis à jour')+' — '+TRIL[s.tri-1]+' '+s.an+' (version '+c.ver+'). Consultez-le dans « Calendrier & planning Musique ».');
  LOG('Calendrier Musique publié : T'+s.tri+' '+s.an+' v'+c.ver);SAVE();alert('✅ Calendrier publié (version '+c.ver+').');ST().tab='pub';go(MOD)};

/* ---------- C. Plannings reçus (Directeur) ---------- */
function tabRecus(){const s=ST();const P=plansOf(s.an,s.tri);const ch=chorList();
  const rows=ch.map(n=>{const p=P.find(x=>nz(x.chor)===nz(n));return {n,p}});P.forEach(p=>{if(!rows.some(r=>r.p===p))rows.push({n:p.chor,p})});
  return `<div class=card><h3>📥 Plannings des chorales — ${E(TRIL[s.tri-1])} ${s.an}</h3><p class=mut>Examinez chaque planning soumis : validez-le, ajustez-le ou renvoyez-le pour correction. Les plannings validés sont intégrés automatiquement au brouillon du calendrier trimestriel.</p>
  <div class=tw><table><tr><th>Chorale</th><th>État</th><th>Prestations</th><th>Soumis le</th><th>Décision</th><th></th></tr>
  ${rows.map(({n,p})=>`<tr><td><b>${E(n)}</b></td><td>${p&&p.statut!=='brouillon'?stBadge(p.statut):'<span class="v47st brouillon">Non reçu</span>'}</td><td>${p&&p.statut!=='brouillon'?(p.items||[]).length:'—'}</td><td>${p&&p.subAt?E(frdt(p.subAt)):'—'}</td><td>${p&&p.decAt?E(frdt(p.decAt))+(p.decNote?'<br><small>'+E(p.decNote)+'</small>':''):'—'}</td>
  <td style="white-space:nowrap">${p&&p.statut!=='brouillon'?`<button class="${p.statut==='soumis'?'pri':''}" onclick="v47PlanView('${p.id}')">${p.statut==='soumis'?'Examiner':'Voir'}</button>`:`<button onclick="v47Remind(${jsq(n)})">🔔 Relancer</button>`}</td></tr>`).join('')||'<tr><td colspan=6 class=mut>Aucune chorale enregistrée pour cette église.</td></tr>'}</table></div></div>`}
window.v47Remind=function(ch){if(!R.publish())return;const s=ST();postMsg(ch,'dir','Demande de modification','Merci de soumettre le planning de la chorale « '+ch+' » pour le '+TRIL[s.tri-1]+' '+s.an+'.','Relance planning');SAVE();alert('🔔 Relance envoyée au secrétariat de la chorale « '+ch+' ».');go(MOD)};
window.v47PlanView=function(id){const p=MC().find(x=>x.id===id);if(!p)return;const isD=R.publish()&&p.statut==='soumis';
  const c=calOf(p.an,p.tri,false);const others=((c&&c.items)||[]).filter(i=>i.src!==p.id);
  modal('v47pv',`<div class=row><h3>📋 Planning — ${E(p.chor)}</h3><button onclick="v47Close('v47pv')">✕</button></div>
  <p>${stBadge(p.statut)} · ${E(TRIL[p.tri-1])} ${p.an} · version ${p.v||1}${p.subAt?' · soumis le '+E(frdt(p.subAt))+' par '+E(p.secNom||''):''}</p>
  ${p.note?`<div style="border-left:4px solid #b49a55;background:#fbf8f0;padding:6px 10px;border-radius:6px"><b>Message du secrétaire :</b> ${E(p.note)}</div>`:''}
  ${p.decNote?`<p><b>Décision du Directeur :</b> ${E(p.decNote)}</p>`:''}
  ${itemsTable(p.items||[],{noChor:1,conf:[...others,...(p.items||[])],acts:isD?(i=>`<button class=v46cb onclick="v47ItemForm('plan','${p.id}','${i.id}')">✎</button><button class=v46cb onclick="v47ItemDel('plan','${p.id}','${i.id}')">🗑</button>`):null})}
  ${isD?`<div class=row style="gap:6px;flex-wrap:wrap;margin:6px 0"><button onclick="v47ItemForm('plan','${p.id}','')">＋ Ajouter une prestation</button></div>
  <label>Observation au secrétaire (obligatoire pour un renvoi)</label><textarea id=v47dec rows=2></textarea>
  <div class=row style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class=pri onclick="v47Decide('${p.id}','valide')">✅ ${p.adjusted?'Valider avec ajustements':'Valider'}</button><button onclick="v47Decide('${p.id}','renvoye')">↩️ Renvoyer pour correction</button></div>
  ${p.adjusted?'<p class=mut>Vous avez ajusté ce planning : la chorale sera informée des ajustements.</p>':''}`:''}
  <div class=row style="gap:6px;margin-top:8px"><button onclick="v47PrintPlan('${p.id}')">🖨️ Imprimer</button></div>
  ${(p.hist||[]).length?`<details style="margin-top:8px"><summary>📜 Historique du planning</summary><ul>${p.hist.slice().reverse().map(x=>`<li>${E(frdt(x.ts))} — ${E(x.by)} : ${E(x.txt)}</li>`).join('')}</ul></details>`:''}`,860)};
window.v47Decide=async function(id,dec){if(!R.publish())return;const p=MC().find(x=>x.id===id);if(!p||p.statut!=='soumis')return;
  const note=(G('v47dec')||{}).value?G('v47dec').value.trim():'';
  if(dec==='renvoye'&&!note)return alert('Indiquez le motif du renvoi pour que le secrétaire puisse corriger le planning.');
  const final=dec==='valide'?(p.adjusted?'ajuste':'valide'):'renvoye';
  if(!(await ask(final==='renvoye'?'Renvoyer ce planning pour correction ?':'Valider ce planning et l’intégrer au calendrier du trimestre ?')))return;
  const u=ME();p.statut=final;p.decAt=Date.now();p.decBy=(u&&u.nom)||'';p.decNote=note;hist(p,STL[final]+(note?' — '+note:''));
  if(final!=='renvoye'){const c=calOf(p.an,p.tri,true);c.items=(c.items||[]).filter(i=>i.src!==p.id);
    (p.items||[]).forEach(i=>c.items.push(Object.assign({},i,{id:NID('mi'),src:p.id,chor:p.chor})));hist(c,'Intégration du planning de « '+p.chor+' » ('+(p.items||[]).length+' prestations)');touch(c)}
  p.adjusted=false;touch(p);
  const txt=final==='renvoye'?'Planning renvoyé pour correction. Motif : '+note:final==='ajuste'?'Planning validé avec ajustements et intégré au calendrier du trimestre.'+(note?' Observation : '+note:''):'Planning validé et intégré au calendrier du trimestre.'+(note?' Observation : '+note:'');
  postMsg(p.chor,'dir',final==='renvoye'?'Demande de modification':'Confirmation administrative',txt,'Décision sur le planning');
  notify([...secsOf(p.chor),...presOf(p.chor)],(final==='renvoye'?'↩️ ':'✅ ')+'Planning de la chorale « '+p.chor+' » ('+TRIL[p.tri-1]+' '+p.an+') : '+STL[final]+'.'+(note?' '+note:''));
  LOG('Planning chorale '+p.chor+' : '+STL[final]);SAVE();v47Close('v47pv');go(MOD)};

/* ---------- C. Planning de la chorale (Secrétaire) ---------- */
function canEditPlan(p){if(!p)return false;if(R.publish()&&p.statut==='soumis')return true;
  return R.propose()&&['brouillon','renvoye'].includes(p.statut)&&(isAdm()||nz(p.chor)===nz(myChor()))}
const planChor=()=>{if(!isAdm())return myChor();const L=chorList();const s=ST();if(!s.pch||!L.some(c=>nz(c)===nz(s.pch)))s.pch=L[0]||'';return s.pch};
window.v47PChor=v=>{ST().pch=v;go(MOD)};
function tabPlan(){const s=ST();const ch=planChor();
  if(!ch)return `<div class=card><p class=mut>${isAdm()?'Aucune chorale enregistrée pour cette église.':'Votre compte n’est rattaché à aucune chorale. Demandez à l’administrateur de renseigner votre chorale dans le champ Département.'}</p></div>`;
  const p=planOf(ch,s.an,s.tri,false);const st=p?p.statut:'brouillon';const ed=!p||canEditPlan(p);
  return `<div class=card><h3>📋 Planning de la chorale « ${E(ch)} » — ${E(TRIL[s.tri-1])} ${s.an}</h3>
  ${isAdm()?`<p><label>Chorale</label><select onchange="v47PChor(this.value)" style="width:auto">${chorList().map(c=>`<option${nz(c)===nz(ch)?' selected':''}>${E(c)}</option>`).join('')}</select></p>`:''}
  <p>${stBadge(st)}${p&&p.subAt?' · soumis le '+E(frdt(p.subAt)):''}${p&&p.decAt?' · décision le '+E(frdt(p.decAt))+' par '+E(p.decBy):''}</p>
  ${p&&p.statut==='renvoye'?`<div style="border-left:5px solid #c0392b;background:#fdf2f1;padding:8px 12px;border-radius:6px">↩️ <b>Renvoyé pour correction</b> : ${E(p.decNote||'')}</div>`:''}
  ${p&&['valide','ajuste'].includes(p.statut)?`<div style="border-left:5px solid #2e7d4f;background:#f2f9f5;padding:8px 12px;border-radius:6px">✅ ${E(STL[p.statut])}${p.decNote?' — '+E(p.decNote):''}</div>`:''}
  ${p&&p.statut==='soumis'?'<p class=mut>Le planning est en cours d’examen par le Directeur : il ne peut plus être modifié, sauf si vous retirez la soumission.</p>':''}
  ${itemsTable((p&&p.items)||[],{noChor:1,empty:'Aucune prestation proposée pour ce trimestre.',acts:ed&&p?(i=>`<button class=v46cb onclick="v47ItemForm('plan','${p.id}','${i.id}')">✎</button><button class=v46cb onclick="v47ItemDel('plan','${p.id}','${i.id}')">🗑</button>`):null})}
  ${ed?`<label>Message d’accompagnement au Directeur</label><textarea id=v47pnote rows=2>${E((p&&p.note)||'')}</textarea>`:''}
  <div class=row style="gap:6px;flex-wrap:wrap;margin-top:8px">
  ${ed?`<button onclick="v47PlanAdd(${jsq(ch)})">＋ Ajouter une prestation</button><button onclick="v47PlanNote(${jsq(ch)})">💾 Enregistrer le brouillon</button><button class=pri onclick="v47PlanSubmit(${jsq(ch)})">📤 Soumettre au Directeur</button>`:''}
  ${p&&p.statut==='soumis'&&R.propose()?`<button onclick="v47PlanWithdraw('${p.id}')">↩️ Retirer la soumission</button>`:''}
  ${p&&['valide','ajuste'].includes(p.statut)&&R.propose()?`<button onclick="v47PlanReopen('${p.id}')">✎ Proposer une modification</button>`:''}
  ${p&&(p.items||[]).length?`<button onclick="v47PrintPlan('${p.id}')">🖨️ Imprimer</button>`:''}</div></div>
  ${p&&(p.hist||[]).length?`<div class=card><h3>📜 Historique</h3><ul>${p.hist.slice().reverse().slice(0,30).map(x=>`<li>${E(frdt(x.ts))} — ${E(x.by)} : ${E(x.txt)}</li>`).join('')}</ul></div>`:''}`}
window.v47PlanAdd=function(ch){if(!R.propose())return;const s=ST();const p=planOf(ch,s.an,s.tri,true);if(!canEditPlan(p))return;keepNote(p);SAVE();v47ItemForm('plan',p.id,'')};
const keepNote=p=>{const n=G('v47pnote');if(n&&p)p.note=n.value.trim()};
window.v47PlanNote=function(ch){if(!R.propose())return;const s=ST();const p=planOf(ch,s.an,s.tri,true);if(!canEditPlan(p))return;keepNote(p);touch(p);SAVE();alert('💾 Brouillon enregistré.');go(MOD)};
window.v47PlanSubmit=async function(ch){if(!R.propose())return alert('Seul le Secrétaire de chorale peut proposer un planning.');const s=ST();const p=planOf(ch,s.an,s.tri,true);if(!canEditPlan(p))return;keepNote(p);
  if(!(p.items||[]).length)return alert('Ajoutez au moins une prestation avant de soumettre le planning.');
  if(!(await ask('Soumettre le planning de « '+ch+' » ('+p.items.length+' prestation(s)) au Directeur du Département de Musique ?')))return;
  const u=ME();const re=p.statut==='renvoye';p.statut='soumis';p.subAt=Date.now();p.secNom=(u&&u.nom)||'';p.secId=u&&u.id;p.decAt=null;p.decNote='';p.adjusted=false;
  hist(p,(re?'Nouvelle soumission après correction':'Soumission au Directeur')+' ('+p.items.length+' prestations)');touch(p);
  postMsg(ch,'sec','Information',(re?'Planning corrigé et soumis à nouveau':'Planning soumis')+' pour le '+TRIL[p.tri-1]+' '+p.an+' ('+p.items.length+' prestation(s)).'+(p.note?' Message : '+p.note:''),'Soumission du planning');
  notify(dirs(),'📋 '+(re?'Planning corrigé':'Nouveau planning')+' soumis par la chorale « '+ch+' » pour le '+TRIL[p.tri-1]+' '+p.an+'. À examiner dans « Calendrier & planning Musique ».');
  LOG('Planning chorale soumis : '+ch+' T'+p.tri+' '+p.an);SAVE();alert('📤 Planning soumis au Directeur. Vous serez notifié de sa décision.');go(MOD)};
window.v47PlanWithdraw=async function(id){const p=MC().find(x=>x.id===id);if(!p||p.statut!=='soumis'||!R.propose())return;if(!isAdm()&&nz(p.chor)!==nz(myChor()))return;
  if(!(await ask('Retirer la soumission ? Le planning redevient un brouillon modifiable.')))return;p.statut='brouillon';hist(p,'Soumission retirée par le secrétaire');touch(p);
  postMsg(p.chor,'sec','Information','Soumission du planning retirée pour correction.','Planning');SAVE();go(MOD)};
window.v47PlanReopen=async function(id){const p=MC().find(x=>x.id===id);if(!p||!R.propose())return;if(!isAdm()&&nz(p.chor)!==nz(myChor()))return;
  if(!(await ask('Préparer une nouvelle version de ce planning ? Le calendrier actuel reste en vigueur jusqu’à la prochaine validation.')))return;
  p.statut='brouillon';p.v=(+p.v||1)+1;hist(p,'Nouvelle version '+p.v+' en préparation');touch(p);SAVE();go(MOD)};

/* =====================================================================
   B. ESPACE D'ÉCHANGE DIRECT  Secrétariat des chorales ↔ Directeur
   ===================================================================== */
const CATS=['Remarque','Demande de modification','Confirmation administrative','Information'];
function postMsg(ch,from,cat,txt,objet){const u=ME();const m=touch({id:NID('mmsg'),t:'msg',egl:eg(),chor:ch,from,cat,objet:objet||'',txt,by:(u&&u.nom)||'',byId:u&&u.id,ts:Date.now(),lu:{[from]:true}});MC().push(m);return m}
const echChor=()=>{if(side()==='sec'&&!isAdm())return myChor();const L=chorList();const s=ST();if(!s.ech||!L.some(c=>nz(c)===nz(s.ech)))s.ech=L[0]||'';return s.ech};
window.v47EchSel=v=>{ST().ech=v;go(MOD)};
function tabEch(){const ch=echChor();if(!ch)return `<div class=card><p class=mut>Aucune chorale disponible pour l’échange.</p></div>`;
  const sd=side();let changed=false;const L=msgsOf(ch);L.forEach(m=>{if(m.from!==sd&&!(m.lu&&m.lu[sd])){m.lu=Object.assign({},m.lu,{[sd]:true});touch(m);changed=true}});if(changed)setTimeout(SAVE,0);
  const list=sd==='dir'||isAdm()?`<div class=row style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${chorList().map(c=>{const n=unread(c);return `<button class="${nz(c)===nz(ch)?'pri':''}" onclick="v47EchSel(${jsq(c)})">🎼 ${E(c)}${n?`<span class=v47badge>${n}</span>`:''}</button>`}).join('')}</div>`:'';
  return `<div class=card><h3>💬 Échanges officiels — ${sd==='sec'&&!isAdm()?'Secrétariat de « '+E(ch)+' » ↔ Directeur du Département':'Directeur ↔ Secrétariat de « '+E(ch)+' »'}</h3>
  <p class=mut>Canal réservé aux échanges officiels : remarques, demandes de modification, confirmations administratives. Tout l’historique est conservé et imprimable.</p>${list}
  <div class=v47thread id=v47th>${L.length?L.map(m=>`<div class="v47msg${m.from===sd?' me':''}"><div class=v47cat>${E(m.cat||'Message')}${m.objet?' · '+E(m.objet):''}</div>${E(m.txt).replace(/\n/g,'<br>')}<small>${E(m.by||'')} (${m.from==='dir'?'Directeur':'Secrétariat'}) · ${E(frdt(m.ts))}${m.from===sd?(m.lu&&m.lu[m.from==='dir'?'sec':'dir']?' · ✓✓ lu':' · ✓ envoyé'):''}</small></div>`).join(''):'<p class=mut>Aucun échange pour le moment.</p>'}</div>
  <div style="display:grid;grid-template-columns:minmax(160px,220px) 1fr;gap:8px;margin-top:8px"><div><label>Nature</label><select id=v47mc>${CATS.map(c=>`<option>${c}</option>`).join('')}</select></div><div><label>Objet (facultatif)</label><input id=v47mo placeholder="ex. Prestation du 12/04"></div></div>
  <label>Message</label><textarea id=v47mt rows=3 placeholder="Votre message officiel…"></textarea>
  <div class=row style="gap:6px;margin-top:6px"><button class=pri onclick="v47Send(${jsq(ch)})">📨 Envoyer</button><button onclick="v47PrintEch(${jsq(ch)})">🖨️ Imprimer l’historique</button></div></div>`}
window.v47Send=function(ch){if(!R.exchange())return alert('Cet espace est réservé au Directeur et au Secrétaire de chorale.');
  if(side()==='sec'&&!isAdm()&&nz(ch)!==nz(myChor()))return;const t=(G('v47mt').value||'').trim();if(!t)return alert('Écrivez votre message.');
  const sd=isAdm()&&!isDirU(ME())?'dir':side();const m=postMsg(ch,sd,G('v47mc').value,t,(G('v47mo').value||'').trim());
  notify(sd==='dir'?[...secsOf(ch)]:dirs(),'💬 '+m.cat+' — '+(sd==='dir'?'Directeur du Département de Musique':'Secrétariat de « '+ch+' »')+(m.objet?' ('+m.objet+')':'')+' : '+t.slice(0,160));
  LOG('Échange Musique ('+ch+') : '+m.cat);SAVE();go(MOD);setTimeout(()=>{const th=G('v47th');if(th)th.scrollTop=th.scrollHeight},50)};
window.v47PrintEch=function(ch){const L=msgsOf(ch);printIt('Échanges officiels — Chorale « '+ch+' » ↔ Directeur du Département de Musique',`<p>Église : ${E(eg())} · Édité le ${E(frdt(Date.now()))}</p><table><tr><th>Date</th><th>De</th><th>Nature</th><th>Objet</th><th>Message</th></tr>${L.map(m=>`<tr><td>${E(frdt(m.ts))}</td><td>${E(m.by)} (${m.from==='dir'?'Directeur':'Secrétariat'})</td><td>${E(m.cat)}</td><td>${E(m.objet||'')}</td><td>${E(m.txt)}</td></tr>`).join('')}</table>`)};

/* =====================================================================
   CONSULTATION DU CALENDRIER PUBLIÉ
   ===================================================================== */
window.v47PubF=v=>{ST().pf=v;go(MOD)};
function pubBlock(c,filt,mine){if(!c||!c.pub)return '';const L=sortItems(c.pub.items||[]).filter(i=>!filt||nz(i.chor)===nz(filt)||i.chor==='Toutes les chorales');
  const byM={};L.forEach(i=>{const k=i.date.slice(0,7);(byM[k]=byM[k]||[]).push(i)});
  return Object.keys(byM).sort().map(k=>{let t='';try{t=new Date(k+'-15T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}catch(e){t=k}
    return `<div class=v47month>${E(t.charAt(0).toUpperCase()+t.slice(1))}</div>`+itemsTable(byM[k],{mine,pub:1})}).join('')||'<p class=mut>Aucune prestation pour ce filtre.</p>'}
function tabPub(){const s=ST();const c=calOf(s.an,s.tri,false);const mc=myChor();
  if(!c||!c.pub)return `<div class=card><h3>👁️ Calendrier publié — ${E(TRIL[s.tri-1])} ${s.an}</h3><p class=mut>Le calendrier de ce trimestre n’a pas encore été publié par le Directeur du Département de Musique. Il apparaîtra ici automatiquement dès sa publication.</p></div>`;
  if(s.pf===undefined)s.pf=mc||'';const f=s.pf;
  return `<div class=card><h3>👁️ Calendrier des prestations — ${E(TRIL[s.tri-1])} ${s.an}</h3>
  <p><span class="v47st pub">Version ${c.ver}</span> publiée le ${E(frdt(c.pub.at))} par ${E(c.pub.by)} · ${(c.pub.items||[]).length} prestation(s)</p>
  <div class=row style="gap:6px;flex-wrap:wrap;align-items:center"><label style="margin:0">Chorale</label><select onchange="v47PubF(this.value)" style="width:auto"><option value="">Toutes les chorales</option>${chorList().map(n=>`<option${nz(n)===nz(f)?' selected':''}>${E(n)}</option>`).join('')}</select>
  <button onclick="v47PrintCal('pub')">🖨️ Imprimer / PDF</button><button onclick="v47Ics()">📆 Ajouter à mon agenda (.ics)</button></div>
  ${pubBlock(c,f,mc)}</div>`}
function calHTML(items,title,meta){const byM={};sortItems(items).forEach(i=>{const k=i.date.slice(0,7);(byM[k]=byM[k]||[]).push(i)});
  return `<p>${meta}</p>`+Object.keys(byM).sort().map(k=>{let t=k;try{t=new Date(k+'-15T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}catch(e){}
    return `<h4 style="margin:12px 0 4px;text-transform:capitalize">${E(t)}</h4><table><tr><th>Date</th><th>Heure</th><th>Chorale</th><th>Type</th><th>Lieu</th><th>Programme</th><th>Observations</th></tr>${byM[k].map(i=>`<tr><td>${E(WD(i.date))} ${E(frd(i.date))}</td><td>${E(i.hr||'')}</td><td>${E(i.chor||'')}</td><td>${E(i.type||'')}</td><td>${E(i.lieu||'')}</td><td>${E(i.theme||'')}</td><td>${E(i.obs||'')}</td></tr>`).join('')}</table>`}).join('')}
window.v47PrintCal=function(kind){const s=ST();const c=calOf(s.an,s.tri,false);if(!c)return alert('Aucun calendrier pour ce trimestre.');
  if(kind==='draft'&&!R.publish())return;const pub=kind!=='draft';if(pub&&!c.pub)return alert('Calendrier non publié.');
  let items=pub?c.pub.items:c.items;const f=pub?ST().pf:'';if(f)items=items.filter(i=>nz(i.chor)===nz(f)||i.chor==='Toutes les chorales');
  printIt((pub?'Calendrier des prestations':'BROUILLON — Calendrier des prestations')+' — '+TRIL[s.tri-1]+' '+s.an,calHTML(items,'',`Église : <b>${E(c.egl)}</b>${c.fed?' · Fédération : '+E(c.fed):''}${f?' · Chorale : <b>'+E(f)+'</b>':''} · ${pub?'Version '+c.ver+' publiée le '+E(frdt(c.pub.at))+' par '+E(c.pub.by):'Document de travail non publié'}`)+
  `<table style="margin-top:30px"><tr><td style="height:60px;width:50%">Le Directeur du Département de Musique</td><td>Visa de l’Ancien superviseur</td></tr></table>`)};
window.v47PrintPlan=function(id){const p=MC().find(x=>x.id===id);if(!p)return;
  printIt('Planning de la chorale « '+p.chor+' » — '+TRIL[p.tri-1]+' '+p.an,calHTML(p.items||[],'',`Église : <b>${E(p.egl)}</b> · État : <b>${E(STL[p.statut]||p.statut)}</b> · Version ${p.v||1}${p.secNom?' · Soumis par '+E(p.secNom):''}${p.decNote?'<br>Décision : '+E(p.decNote):''}`)+
  `<table style="margin-top:30px"><tr><td style="height:60px;width:50%">Le Secrétaire de la chorale</td><td>Le Directeur du Département de Musique</td></tr></table>`)};
window.v47Ics=function(){const s=ST();const c=calOf(s.an,s.tri,false);if(!c||!c.pub)return;const f=ST().pf;
  const L=(c.pub.items||[]).filter(i=>!f||nz(i.chor)===nz(f)||i.chor==='Toutes les chorales');
  const esc2=t=>String(t||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
  const ev=L.map(i=>{const d=i.date.replace(/-/g,'');let st,en;if(i.hr){const hh=i.hr.replace(':','');st='DTSTART:'+d+'T'+hh+'00';const x=new Date(i.date+'T'+i.hr+':00');x.setHours(x.getHours()+2);en='DTEND:'+x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0')+'T'+String(x.getHours()).padStart(2,'0')+String(x.getMinutes()).padStart(2,'0')+'00'}
    else{st='DTSTART;VALUE=DATE:'+d;const x=new Date(i.date+'T12:00:00');x.setDate(x.getDate()+1);en='DTEND;VALUE=DATE:'+x.toISOString().slice(0,10).replace(/-/g,'')}
    return ['BEGIN:VEVENT','UID:'+i.id+'@gegiss','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',st,en,'SUMMARY:'+esc2((i.type||'Prestation')+' — '+(i.chor||'')),'LOCATION:'+esc2(i.lieu||''),'DESCRIPTION:'+esc2([i.theme,i.obs].filter(Boolean).join(' — ')),'END:VEVENT'].join('\r\n')}).join('\r\n');
  const ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//GEGISS//Calendrier Musique//FR\r\nCALSCALE:GREGORIAN\r\n'+ev+'\r\nEND:VCALENDAR\r\n';
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));a.download='Calendrier_Musique_T'+s.tri+'_'+s.an+(f?'_'+nz(f):'')+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}catch(e){alert('Export impossible sur cet appareil.')}};

/* ---------- matrice des droits ---------- */
function tabMx(){const u=ME();const Y='✅ Oui',N='— Non';
  const rows=[['Directeur de Département',isDirU(u),[N,Y,Y,Y]],['Secrétaire de Chorale',isSecU(u),[Y,N,Y,Y]],['Chorales (membres / chefs)',isChorU(u)&&!isSecU(u),[N,N,N,Y]],['Ancien Superviseur',isSupU(u),[N,N,N,Y]],['Départementaire Fédéral',false,[N,N,N,Y]]];
  return `<div class=card><h3>🔐 Répartition des rôles — Département de Musique</h3><div class=tw><table class=v47mx><tr><th>Rôle</th><th>Préparer / proposer un planning</th><th>Valider & publier le calendrier trimestriel</th><th>Espace d’échange direct</th><th>Consulter le calendrier publié</th></tr>
  ${rows.map(r=>`<tr${r[1]?' style="background:#f2f9f5;font-weight:700"':''}><td>${r[0]}${r[1]?' (vous)':''}</td>${r[2].map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>
  <p class=mut>Le Directeur est l’utilisateur de rôle « Départementaire » rattaché au département Musique ; le Secrétaire de chorale est le compte « Secrétaire de Chorale » (personnel ou compte de fonction Espace Chorale). Le Départementaire fédéral consulte depuis son espace fédéral. L’administrateur peut restreindre chaque personne dans Rôles & Actions (module « Calendrier & planning Musique » : Consulter, Ajouter = proposer, Modifier = valider et publier).</p></div>`}

/* =====================================================================
   DÉPARTEMENTAIRE FÉDÉRAL : consultation depuis l'espace fédéral
   ===================================================================== */
function fedChurchList(fed){let L=[];try{L=typeof fedChurches==='function'?fedChurches(fed):[]}catch(e){}
  MC().forEach(x=>{if(x.t==='cal'&&x.pub&&(nz(x.fed)===nz(fed)||nz(fed)==='uco')&&!L.some(n=>sameE(n,x.egl)))L.push(x.egl)});return L}
window.v47FedRender=function(){const box=G('v47fed');if(!box)return;const r=window.fedMe&&window.fedMe();if(!r)return;const s=ST();
  const ch=fedChurchList(r.fed);const cals=MC().filter(x=>x.t==='cal'&&x.pub&&+x.an===+s.an&&+x.tri===+s.tri&&ch.some(n=>sameE(n,x.egl)));const yrs=[];for(let y=s.an-1;y<=s.an+1;y++)yrs.push(y);
  box.innerHTML=`<h3>🗓️ Calendriers des prestations publiés — Musique (${E(r.fed)})</h3><p class=mut>Consultation en lecture seule des calendriers trimestriels publiés par les Directeurs de Musique des églises de la fédération.</p>
  <div class=row style="gap:6px;flex-wrap:wrap"><select id=v47ftr style="width:auto" onchange="__v47s.tri=+this.value;v47FedRender()">${TRIL.map((l,i)=>`<option value=${i+1}${s.tri===i+1?' selected':''}>${l}</option>`).join('')}</select><select style="width:auto" onchange="__v47s.an=+this.value;v47FedRender()">${yrs.map(y=>`<option${y===s.an?' selected':''}>${y}</option>`).join('')}</select>${cals.length?'<button onclick="v47FedPrint()">🖨️ Imprimer / PDF</button>':''}</div>
  ${cals.length?cals.map(c=>`<h4 style="margin-top:10px">⛪ ${E(c.egl)} — version ${c.ver} du ${E(frdt(c.pub.at))}</h4>${itemsTable(c.pub.items||[],{pub:1})}`).join(''):'<p class=mut>Aucun calendrier publié pour ce trimestre dans les églises de la fédération.</p>'}`};
window.v47FedPrint=function(){const r=window.fedMe&&window.fedMe();if(!r)return;const s=ST();const ch=fedChurchList(r.fed);
  const cals=MC().filter(x=>x.t==='cal'&&x.pub&&+x.an===+s.an&&+x.tri===+s.tri&&ch.some(n=>sameE(n,x.egl)));
  printIt('Calendriers des prestations — Musique — '+r.fed+' — '+TRIL[s.tri-1]+' '+s.an,cals.map(c=>`<h3>${E(c.egl)}</h3>`+calHTML(c.pub.items||[],'',`Version ${c.ver} publiée le ${E(frdt(c.pub.at))} par ${E(c.pub.by)}`)).join(''))};
function installFed(){const f=window.fedDeptDashboard;if(typeof f!=='function'||f.__v47)return;
  const w=function(){const r0=f.apply(this,arguments);safe(()=>{const r=window.fedMe&&window.fedMe();if(!r||!isMus(r.fedDept))return;ST();
    const root=G('root');const host=root&&root.querySelector('.admc');if(!host||G('v47fed'))return;const d=document.createElement('div');d.className='card';d.id='v47fed';d.style.marginTop='10px';host.insertAdjacentElement('afterend',d);v47FedRender()},'fed card');return r0};
  Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});w.__v47=1;window.fedDeptDashboard=w}
installFed();setInterval(()=>safe(installFed,'fedT'),3000);

/* =====================================================================
   RACCOURCIS : accueil, Chorale, Département Musique
   ===================================================================== */
function homeCard(){if(!R.consult())return '';const u=ME();if(!u||!(isDirU(u)||isChorU(u)||isSupU(u)||u.role==='admin'))return '';
  const t=T0(),lim=new Date(Date.now()+21*864e5).toISOString().slice(0,10),mc=myChor();
  const up=[];MC().forEach(c=>{if(c.t==='cal'&&c.pub&&sameE(c.egl,eg()))(c.pub.items||[]).forEach(i=>{if(i.date>=t&&i.date<=lim&&(!mc||nz(i.chor)===nz(mc)||i.chor==='Toutes les chorales'))up.push(i)})});
  const pend=R.publish()?MC().filter(x=>x.t==='plan'&&sameE(x.egl,eg())&&x.statut==='soumis').length:0;
  const un=R.exchange()?(side()==='sec'?unread(mc):chorList().reduce((a,c)=>a+unread(c),0)):0;
  if(!up.length&&!pend&&!un)return '';
  return `<div class=card><h3>🗓️ Département de Musique</h3>${pend?`<p>📥 <b>${pend}</b> planning(s) de chorale à examiner.</p>`:''}${un?`<p>💬 <b>${un}</b> message(s) non lu(s) dans l’espace d’échange.</p>`:''}
  ${up.length?`<p><b>Prochaines prestations (3 semaines)</b></p><ul>${sortItems(up).slice(0,6).map(i=>`<li>${E(WD(i.date))} ${E(frd(i.date))}${i.hr?' à '+E(i.hr):''} — ${E(i.type)} — ${E(i.chor)}${i.lieu?' ('+E(i.lieu)+')':''}</li>`).join('')}</ul>`:''}
  <button class=pri onclick="go('${MOD}')">Ouvrir « Calendrier & planning Musique »</button></div>`}
function wrapV(k,fn,pos){const o=V[k];const W47=window.__v47w=window.__v47w||{};if(typeof o!=='function'||o.__v47||W47[k])return;W47[k]=1;const w=function(){const h=o.apply(this,arguments);let c='';safe(()=>{c=fn()||''},'card '+k);if(typeof h!=='string')return h;return pos==='top'?c+h:h+c};w.__v47=1;V[k]=w}
const shortcut=()=>R.consult()?`<div class=card style="padding:10px 14px"><div class=row style="gap:8px;flex-wrap:wrap;align-items:center"><span>🗓️ Calendrier trimestriel des prestations, plannings des chorales et échanges avec le Directeur.</span><button onclick="go('${MOD}')">Ouvrir</button></div></div>`:'';
function installViews(){safe(()=>wrapV('accueil',homeCard,'bottom'),'acc');safe(()=>wrapV('chorale',shortcut,'top'),'cho');safe(()=>wrapV('dep_musique',shortcut,'top'),'dmu')}
installViews();setTimeout(()=>safe(installViews,'v0'),1500);setInterval(()=>safe(installViews,'vT'),5000);

/* =====================================================================
   ACTUALISATION EN TEMPS RÉEL (autres onglets / synchronisation Gegiss)
   ===================================================================== */
function sigNow(){try{const e=nz(eg());let n=0,m=0;MC().forEach(x=>{if(nz(x.egl)===e){n++;m=Math.max(m,+x.upd||0)}});return n+':'+m}catch(x){return ''}}
setInterval(()=>safe(()=>{if(typeof cur==='undefined'||cur!==MOD||!ME())return;if(document.querySelector('.v47ov'))return;
  const ae=document.activeElement,main=G('main');if(!main)return;if(ae&&main.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return;
  if((G('v47mt')&&G('v47mt').value)||(G('v47pnote')&&document.activeElement===G('v47pnote')))return;
  const s=sigNow();if(s&&s!==window.__v47sig){window.__v47sig=s;const y=window.scrollY;main.innerHTML=V[MOD]();window.scrollTo(0,y)}},'live'),4000);
setInterval(()=>safe(()=>{if(G('v47fed'))v47FedRender()},'fedlive'),15000);
})();

