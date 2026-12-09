
/* =====================================================================
   GEGISS V1.54 — Musique : plannings des chorales et plan annuel unique
   - Chaque chorale tient son propre tableau de planning (prestations, chants).
   - Le Directeur du Département de Musique dispose du bouton
     « 📥 Recevoir les plannings des chorales » : collecte automatique de tous
     les plannings envoyés (y compris les plannings trimestriels V1.47) dans un
     plan annuel unique, modifiable.
   - Bouton « 📢 Publier le planning & calendrier des prestations » : le
     calendrier (avec les chants) devient visible par toutes les chorales,
     le Pasteur, le Secrétariat et l'Ancien superviseur.
   ===================================================================== */
(function(){'use strict';
if(window.__v54m)return;window.__v54m=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,n)=>{try{return f()}catch(e){try{console.warn('V1.54 musique',n,e)}catch(x){}}};
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const DB=()=>{try{return typeof db!=='undefined'?db:null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){}};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){}};
const ROLE=()=>{const u=ME();return u?u.role:''};
const ADM=()=>{const u=ME();return !!(u&&(u.role==='admin'||u.sup))};
const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ID=p=>(p||'x')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const AR=k=>{const d=DB();if(!d)return [];if(!Array.isArray(d[k]))d[k]=[];return d[k]};
const FR=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:'—'};
const DT=ts=>{if(!ts)return '—';const d=new Date(+ts);return d.toLocaleDateString('fr-FR')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const WD=d=>{try{return new Date(d+'T00:00').toLocaleDateString('fr-FR',{weekday:'short'})}catch(e){return ''}};
const ASK=async q=>{try{if(typeof ensAsk==='function')return await ensAsk(q)}catch(e){}return confirm(q)};
const sameE=(a,b)=>N(a)===N(b);
const jsq=v=>E(JSON.stringify(String(v==null?'':v)));

const TYPES=['Culte du Sabbat','Culte dominical','Culte de jeunesse','Semaine de prière','Concert','Évangélisation','Cérémonie (mariage, funérailles…)','Échange / visite inter-chorales','Répétition générale','Autre'];
const CHOR_R=['president_chorale','secretaire_chorale','tresorier_chorale'];
const isMus=n=>/musi/i.test(String(n||''));
const isDirU=u=>!!u&&u.role==='departement'&&isMus(u.dept);
const isChorU=u=>!!u&&CHOR_R.includes(u.role);
const actOK=(u,m,a)=>!!(u&&u.actions&&u.actions[m]&&u.actions[m][a]);
/* droits */
const isDir=()=>{const u=ME();return ADM()||isDirU(u)||actOK(u,'calmusique','edit')};
const myChor=()=>{const u=ME();return u&&isChorU(u)?String(u.dept||'').trim():''};
const canEditChor=ch=>{const u=ME();if(!u)return false;if(ADM())return true;return ['president_chorale','secretaire_chorale'].includes(u.role)&&sameE(u.dept,ch)};
const canViewChor=ch=>ADM()||isDir()||sameE(myChor(),ch)||['pasteur','secretaire','ancien_sup'].includes(ROLE());
const canConsult=()=>!!ME();

/* styles */
safe(()=>{const s=document.createElement('style');s.textContent=`
.v54m-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:8px 0}
.v54m-k div{border:1px solid var(--line,#dfe5ea);border-radius:10px;padding:8px 10px;background:var(--card,#fff)}
.v54m-k b{display:block;font-size:20px}.v54m-k small{color:#6b7b85}
.v54m-bar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.v54m-bar .big{font-size:15px;padding:9px 14px}
.v54m-t{width:100%;border-collapse:collapse}.v54m-t th,.v54m-t td{border-bottom:1px solid var(--line,#e3e8ec);padding:6px;text-align:left;font-size:13px;vertical-align:top}
.v54m-m{margin:12px 0 4px;font-weight:700;border-bottom:2px solid #b49a55;padding-bottom:2px}
.v54m-s{display:inline-block;padding:2px 8px;border-radius:10px;font-size:12px;font-weight:700;background:#eef0f2;color:#555}
.v54m-s.env{background:#fff4dc;color:#8a5a00}.v54m-s.rec{background:#e3f4ea;color:#1e6b40}.v54m-s.pub{background:#e7eefc;color:#2b4c9b}
.v54m-c{color:#a1322a;font-weight:700}
.v54m-ch{white-space:pre-line}
.v54m-ov{position:fixed;inset:0;z-index:99991;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:10px}
.v54m-ov>.card{width:min(640px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)}
.v54m-ov label{display:block;margin-top:8px;font-weight:600;font-size:13px}.v54m-ov input,.v54m-ov select,.v54m-ov textarea{width:100%}
`;document.head.appendChild(s)},'css');

/* ---------- données ---------- */
const ST=window.__v54ms=window.__v54ms||{an:+T0().slice(0,4),ch:''};
function chorList(){const s=new Map(),add=n=>{n=String(n||'').trim();if(n&&!s.has(N(n)))s.set(N(n),n)},eg=EG(),d=DB()||{};
  safe(()=>((d.chorale&&d.chorale.list)||[]).forEach(c=>{if(c&&(!c.egl||sameE(c.egl,eg)))add(c.nom)}),'c1');
  safe(()=>(d.chor||[]).forEach(c=>{if(c&&(!c.egl||sameE(c.egl,eg)))add(c.nom)}),'c2');
  safe(()=>((d.chorale&&d.chorale.choristes)||[]).forEach(c=>{if(c&&(!c.egl||sameE(c.egl,eg)))add(c.chorale)}),'c3');
  safe(()=>(d.users||[]).forEach(u=>{if(u&&isChorU(u)&&sameE(u.eglise,eg))add(u.dept)}),'c4');
  safe(()=>AR('chorPlan54').forEach(r=>{if(sameE(r.egl,eg))add(r.chor)}),'c5');
  return [...s.values()].sort((a,b)=>a.localeCompare(b,'fr'))}
const rowsChor=(ch,an)=>AR('chorPlan54').filter(r=>sameE(r.egl,EG())&&sameE(r.chor,ch)&&(!an||String(r.date||'').slice(0,4)===String(an))).sort((a,b)=>(a.date+(a.hr||'')).localeCompare(b.date+(b.hr||'')));
function planOf(an,create){let p=AR('planMus54').find(x=>sameE(x.egl,EG())&&+x.an===+an);
  if(!p&&create){p={id:ID('pm'),egl:EG(),an:+an,items:[],ver:0,pub:null,recv:[],hist:[],upd:Date.now()};AR('planMus54').push(p)}return p}
const hist=(p,txt)=>{p.hist=Array.isArray(p.hist)?p.hist:[];p.hist.push({ts:Date.now(),by:(ME()||{}).nom||'',txt});p.upd=Date.now()};
const sortI=L=>(L||[]).slice().sort((a,b)=>(a.date+(a.hr||'')).localeCompare(b.date+(b.hr||'')));
/* plannings trimestriels V1.47 (calmusique) : soumis ou validés */
const legacyPlans=an=>(Array.isArray((DB()||{}).musCal)?DB().musCal:[]).filter(x=>x&&x.t==='plan'&&sameE(x.egl,EG())&&+x.an===+an&&['soumis','valide','ajuste'].includes(x.statut));
function pending(an){const P=planOf(an,false),have=new Set(((P&&P.items)||[]).map(i=>i.src).filter(Boolean));
  const c=AR('chorPlan54').filter(r=>sameE(r.egl,EG())&&r.st==='Envoyé'&&String(r.date||'').slice(0,4)===String(an));
  const q=[];legacyPlans(an).forEach(p=>(p.items||[]).forEach(i=>{if(!have.has('q:'+i.id))q.push({p,i})}));
  return {c,q,n:c.length+q.length,chors:[...new Set([...c.map(r=>r.chor),...q.map(x=>x.p.chor)])]}}
function conflicts(L){const out=new Set(),S=sortI(L);
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j];if(a.date!==b.date)break;
    const sameChor=N(a.chor)&&N(a.chor)===N(b.chor),slot=a.hr&&a.hr===b.hr;
    if((sameChor&&(!a.hr||!b.hr||slot))||(slot&&N(a.lieu)&&N(a.lieu)===N(b.lieu))){out.add(a.id);out.add(b.id)}}return out}

/* ---------- utilisateurs à notifier ---------- */
const egUsers=()=>((DB()||{}).users||[]).filter(u=>u&&!u.blocked&&sameE(u.eglise,EG()));
const dirs=()=>egUsers().filter(isDirU);
const chorUsers=ch=>egUsers().filter(u=>isChorU(u)&&(!ch||sameE(u.dept,ch)));
const audience=()=>egUsers().filter(u=>isChorU(u)||isDirU(u)||['pasteur','secretaire','ancien_sup'].includes(u.role));
function notify(L,txt){safe(()=>{const u0=ME(),ts=Date.now(),seen=new Set();const C=AR('chat');
  (L||[]).forEach((u,i)=>{if(!u||seen.has(u.id)||(u0&&u.id===u0.id))return;seen.add(u.id);C.push({id:ID('ch'),ts:ts+i,date:T0(),r:0,egl:EG(),from:'u:'+(u0?u0.id:'sys'),to:'u:'+u.id,by:(u0&&u0.nom)||'Gegiss',txt,sys54:1})});
  if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'notify')}

/* ---------- rendu commun ---------- */
const stTag=r=>r.st==='Intégré'||r.st==='Reçu'?'<span class="v54m-s rec">✅ Reçu par le Directeur</span>':r.st==='Envoyé'?'<span class="v54m-s env">📤 Envoyé au Directeur</span>':'<span class=v54m-s>Brouillon</span>';
const yearSel=(fn)=>{const y=+T0().slice(0,4);return `<select onchange="${fn}(+this.value)">${[y-1,y,y+1].map(a=>`<option${a===+ST.an?' selected':''}>${a}</option>`).join('')}</select>`};
function byMonth(L,rowFn,cols){if(!L.length)return '';const g={};sortI(L).forEach(i=>{const k=String(i.date||'').slice(0,7);(g[k]=g[k]||[]).push(i)});
  return Object.keys(g).sort().map(k=>{let t=k;try{t=new Date(k+'-01T00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}catch(e){}
    return `<div class=v54m-m>${E(t.charAt(0).toUpperCase()+t.slice(1))}</div><div class=tw><table class=v54m-t><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>${g[k].map(rowFn).join('')}</table></div>`}).join('')}
function rr(){const c=CUR();safe(()=>{if(window._dep&&/^dep_/.test(c)&&typeof window.depRender==='function')window.depRender();else go(c)},'rr')}
window.v54mYear=a=>{ST.an=+a;rr()};
window.v54mChor=c=>{ST.ch=c;rr()};
const close=()=>{const o=G('v54mov');if(o)o.remove()};window.v54mClose=close;
function modal(html){close();const b=document.createElement('div');b.id='v54mov';b.className='v54m-ov';b.innerHTML=`<div class=card>${html}</div>`;b.addEventListener('click',e=>{if(e.target===b)close()});document.body.appendChild(b);return b}
function itemForm(title,it,withChor,onSave){const chs=chorList();
  modal(`<div class=row><h3 style="margin:0">${E(title)}</h3><button type=button onclick=v54mClose()>✕</button></div>
  <div class=g2><div><label>Date</label><input type=date id=v54m_d value="${E(it.date||T0())}"></div><div><label>Heure</label><input type=time id=v54m_h value="${E(it.hr||'')}"></div></div>
  ${withChor?`<label>Chorale</label><select id=v54m_c>${chs.map(c=>`<option${sameE(c,it.chor)?' selected':''}>${E(c)}</option>`).join('')}<option value="Toutes les chorales"${it.chor==='Toutes les chorales'?' selected':''}>Toutes les chorales (prestation commune)</option></select>`:''}
  <label>Type de prestation</label><select id=v54m_t>${TYPES.map(t=>`<option${t===it.type?' selected':''}>${E(t)}</option>`).join('')}</select>
  <label>Lieu</label><input id=v54m_l maxlength=120 value="${E(it.lieu||'')}" placeholder="Temple, salle, église invitante…">
  <label>Chants à exécuter (un par ligne)</label><textarea id=v54m_s rows=4 placeholder="Ex. : Hymne 104 — Dieu tout-puissant&#10;Chant spécial : …">${E(it.chants||'')}</textarea>
  <label>Observation</label><input id=v54m_n maxlength=200 value="${E(it.note||'')}">
  <p class=err id=v54m_e></p><div class=row style="gap:6px;justify-content:flex-end"><button type=button onclick=v54mClose()>Annuler</button><button type=button class=pri id=v54m_ok>💾 Enregistrer</button></div>`);
  G('v54m_ok').onclick=()=>{const v={date:G('v54m_d').value,hr:G('v54m_h').value,type:G('v54m_t').value,lieu:G('v54m_l').value.trim(),chants:G('v54m_s').value.trim(),note:G('v54m_n').value.trim()};
    if(withChor)v.chor=G('v54m_c').value;if(!v.date){G('v54m_e').textContent='Indiquez la date de la prestation.';return}if(onSave(v)!==false){close();SAVE();rr()}}}
function printHTML(title,body){const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pour imprimer.');
  w.document.write(`<html><head><meta charset=utf-8><title>${E(title)}</title><style>body{font-family:system-ui,sans-serif;padding:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px;font-size:13px;text-align:left;vertical-align:top}.v54m-m{margin:14px 0 4px;font-weight:700}.v54m-ch{white-space:pre-line}button{display:none}</style></head><body><h2>${E(EG())}</h2><h3>${E(title)}</h3>${body}<p style="font-size:11px;color:#666">Imprimé le ${E(DT(Date.now()))} — GEGISS</p></body></html>`);w.document.close();setTimeout(()=>{try{w.print()}catch(e){}},300)}

/* =====================================================================
   A. TABLEAU DE PLANNING DE CHAQUE CHORALE
   ===================================================================== */
function chorCard(ch,opts){opts=opts||{};if(!ch)return '';const an=ST.an,ed=canEditChor(ch),L=rowsChor(ch,an),br=L.filter(r=>r.st==='Brouillon').length;
  const P=planOf(an,false),pub=P&&P.pub?(P.pub.items||[]).filter(i=>sameE(i.chor,ch)||i.chor==='Toutes les chorales'):[];
  const sel=opts.pick?`<select onchange="v54mChor(this.value)">${chorList().map(c=>`<option${sameE(c,ch)?' selected':''}>${E(c)}</option>`).join('')}</select>`:'';
  return `<div class=card id=v54mchor><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">🗓️ Planning de la chorale « ${E(ch)} »</h3><div class=row style="gap:6px">${sel} Année ${yearSel('v54mYear')}</div></div>
  <p class=mut style="font-size:13px">La chorale prépare ici ses prestations de l’année (date, type, lieu, chants), puis les envoie au Directeur du Département de Musique, qui les intègre dans le plan annuel unique.</p>
  <div class=v54m-bar>${ed?`<button type=button class=pri onclick="v54mCAdd(${jsq(ch)})">＋ Ajouter une prestation</button>${br?`<button type=button class="pri big" onclick="v54mCSend(${jsq(ch)})">📤 Envoyer au Directeur de Musique (${br})</button>`:''}`:''}<button type=button onclick="v54mCPrint(${jsq(ch)})">🖨️ Imprimer</button></div>
  ${byMonth(L,r=>`<tr><td>${E(WD(r.date))} ${E(FR(r.date))}${r.hr?'<br><small>'+E(r.hr)+'</small>':''}</td><td>${E(r.type)}</td><td>${E(r.lieu||'—')}</td><td class=v54m-ch>${E(r.chants||'—')}</td><td>${E(r.note||'')}</td><td>${stTag(r)}</td><td style="white-space:nowrap">${ed&&r.st!=='Reçu'&&r.st!=='Intégré'?`<button type=button title=Modifier onclick="v54mCEdit('${E(r.id)}')">✏️</button> <button type=button class=ko title=Supprimer onclick="v54mCDel('${E(r.id)}')">🗑</button>`:''}</td></tr>`,['Date','Type','Lieu','Chants','Observation','Statut',''])||`<p class=mut>Aucune prestation planifiée pour ${an}.${ed?' Cliquez sur « ＋ Ajouter une prestation ».':''}</p>`}
  <h4 style="margin:14px 0 4px">📢 Calendrier publié par le Directeur — prestations de la chorale</h4>
  ${P&&P.pub?`<p class=mut style="font-size:13px">Version ${P.pub.ver} publiée le ${E(DT(P.pub.at))} par ${E(P.pub.by)}.</p>`+(byMonth(pub,i=>`<tr><td>${E(WD(i.date))} ${E(FR(i.date))}${i.hr?' — '+E(i.hr):''}</td><td>${E(i.type)}${i.chor==='Toutes les chorales'?' <small>(commune)</small>':''}</td><td>${E(i.lieu||'—')}</td><td class=v54m-ch>${E(i.chants||'—')}</td></tr>`,['Date','Type','Lieu','Chants'])||'<p class=mut>Aucune prestation de la chorale dans le calendrier publié.</p>'):'<p class=mut>Le calendrier de l’année n’est pas encore publié.</p>'}
  </div>`}
window.v54mCAdd=ch=>{if(!canEditChor(ch))return alert('⛔ Seuls le Président et le Secrétaire de la chorale peuvent modifier son planning.');
  itemForm('＋ Prestation — '+ch,{},false,v=>{AR('chorPlan54').push(Object.assign({id:ID('cp'),egl:EG(),chor:ch,st:'Brouillon',par:(ME()||{}).nom||'',ts:Date.now()},v));LOG('Planning chorale '+ch+' : prestation ajoutée ('+v.date+')')})};
window.v54mCEdit=id=>{const r=AR('chorPlan54').find(x=>x.id===id);if(!r||!canEditChor(r.chor))return;
  itemForm('✏️ Modifier la prestation — '+r.chor,r,false,v=>{if(r.st==='Reçu'||r.st==='Intégré'){alert('Prestation déjà reçue par le Directeur : modification impossible.');return false}Object.assign(r,v,{maj:Date.now(),st:'Brouillon'})})};
window.v54mCDel=async id=>{const L=AR('chorPlan54'),i=L.findIndex(x=>x.id===id);if(i<0||!canEditChor(L[i].chor))return;if(L[i].st==='Reçu'||L[i].st==='Intégré')return alert('Prestation déjà reçue par le Directeur.');
  if(!(await ASK('Supprimer la prestation du '+FR(L[i].date)+' ?')))return;L.splice(i,1);SAVE();rr()};
window.v54mCSend=async ch=>{if(!canEditChor(ch))return;const D=rowsChor(ch,ST.an).filter(r=>r.st==='Brouillon');if(!D.length)return alert('Aucune prestation en brouillon.');
  if(!(await ASK('Envoyer '+D.length+' prestation(s) de « '+ch+' » au Directeur du Département de Musique ?')))return;const ts=Date.now(),by=(ME()||{}).nom||'';
  D.forEach(r=>{r.st='Envoyé';r.sent={ts,par:by}});notify(dirs(),'🎼 Planning de la chorale « '+ch+' » envoyé : '+D.length+' prestation(s) pour '+ST.an+'. Utilisez « 📥 Recevoir les plannings des chorales » dans Musique → Planning.');
  LOG('Planning chorale '+ch+' envoyé au Directeur ('+D.length+')');SAVE();TOAST('📤','Planning envoyé au Directeur de Musique',D.length+' prestation(s)');rr()};
window.v54mCPrint=ch=>printHTML('Planning de la chorale « '+ch+' » — '+ST.an,byMonth(rowsChor(ch,ST.an),r=>`<tr><td>${E(FR(r.date))} ${E(r.hr||'')}</td><td>${E(r.type)}</td><td>${E(r.lieu||'')}</td><td class=v54m-ch>${E(r.chants||'')}</td><td>${E(r.note||'')}</td></tr>`,['Date','Type','Lieu','Chants','Observation']));

/* =====================================================================
   B. DIRECTEUR : RÉCEPTION, PLAN ANNUEL UNIQUE, PUBLICATION
   ===================================================================== */
function dirCard(){const an=ST.an,P=planOf(an,false),items=(P&&P.items)||[],pd=pending(an),cf=conflicts(items),dir=isDir();
  const chs=chorList(),sent=new Set([...AR('chorPlan54').filter(r=>sameE(r.egl,EG())&&r.st!=='Brouillon'&&String(r.date||'').slice(0,4)===String(an)).map(r=>N(r.chor)),...legacyPlans(an).map(p=>N(p.chor))]);
  const pubN=P&&P.pub?(P.pub.items||[]).length:0;
  return `<div class=card id=v54mdir><div class=row style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">🎼 Plan annuel unique des prestations des chorales</h3><div>Année ${yearSel('v54mYear')}</div></div>
  <p class=mut style="font-size:13px">Les plannings envoyés par les chorales sont collectés automatiquement en un seul plan pour toute l’année. Le Directeur l’ajuste puis le publie avec les chants.</p>
  <div class=v54m-k><div><b>${pd.n}</b><small>Prestation(s) en attente de réception</small></div><div><b>${sent.size}/${chs.length}</b><small>Chorales ayant envoyé</small></div><div><b>${items.length}</b><small>Prestations au plan ${an}</small></div><div><b>${P&&P.pub?'v'+P.pub.ver:'—'}</b><small>${P&&P.pub?'Publié le '+E(DT(P.pub.at).slice(0,10)):'Non publié'}</small></div></div>
  ${dir?`<div class=v54m-bar><button type=button class="pri big" onclick="v54mRecv()">📥 Recevoir les plannings des chorales${pd.n?' ('+pd.n+')':''}</button>
  <button type=button class="pri big" onclick="v54mPub()" ${items.length?'':'disabled'}>📢 ${P&&P.pub?'Publier la mise à jour du':'Publier le'} planning & calendrier des prestations</button>
  <button type=button onclick="v54mAdd()">＋ Ajouter une prestation</button><button type=button onclick="v54mPrint()">🖨️ Imprimer</button></div>`:`<div class=v54m-bar><button type=button onclick="v54mPrint()">🖨️ Imprimer le calendrier publié</button></div>`}
  ${pd.n&&dir?`<p>📥 En attente : ${pd.chors.map(c=>'<b>'+E(c)+'</b>').join(', ')}.</p>`:''}
  ${chs.length?`<p style="font-size:13px">${chs.map(c=>`<span class="v54m-s ${sent.has(N(c))?'rec':''}" style="margin:2px">${sent.has(N(c))?'✅':'⏳'} ${E(c)}</span>`).join(' ')}</p>`:''}
  ${P&&P.pub&&P.upd>P.pub.at+1500&&dir?'<p class=v54m-c>⚠ Le plan a été modifié depuis la dernière publication : pensez à publier la mise à jour.</p>':''}
  ${cf.size?`<p class=v54m-c>⚠ ${cf.size} prestation(s) en conflit possible (même chorale le même jour, ou même heure et même lieu).</p>`:''}
  ${dir?(byMonth(items,i=>`<tr${cf.has(i.id)?' style="background:#fff3f2"':''}><td>${E(WD(i.date))} ${E(FR(i.date))}${i.hr?'<br><small>'+E(i.hr)+'</small>':''}</td><td><b>${E(i.chor||'—')}</b></td><td>${E(i.type)}</td><td>${E(i.lieu||'—')}</td><td class=v54m-ch>${E(i.chants||'—')}</td><td><small>${i.src?'Reçu de la chorale':'Ajout du Directeur'}</small></td><td style="white-space:nowrap"><button type=button title=Modifier onclick="v54mEdit('${E(i.id)}')">✏️</button> <button type=button class=ko title=Retirer onclick="v54mDel('${E(i.id)}')">🗑</button></td></tr>`,['Date','Chorale','Type','Lieu','Chants','Origine',''])||'<p class=mut>Aucune prestation : cliquez sur « 📥 Recevoir les plannings des chorales ».</p>'):pubView(P)}
  ${dir&&P&&(P.hist||[]).length?`<details style="margin-top:8px"><summary>🕘 Historique (${P.hist.length})</summary><ul>${P.hist.slice().reverse().map(h=>`<li>${E(DT(h.ts))} — ${E(h.txt)} <small class=mut>(${E(h.by)})</small></li>`).join('')}</ul></details>`:''}
  </div>`}
function pubView(P){if(!P||!P.pub)return '<p class=mut>Le calendrier de l’année n’est pas encore publié.</p>';
  return `<p class=mut style="font-size:13px">Version ${P.pub.ver} publiée le ${E(DT(P.pub.at))} par ${E(P.pub.by)} · ${(P.pub.items||[]).length} prestation(s).</p>`+byMonth(P.pub.items||[],i=>`<tr><td>${E(WD(i.date))} ${E(FR(i.date))}${i.hr?' — '+E(i.hr):''}</td><td><b>${E(i.chor)}</b></td><td>${E(i.type)}</td><td>${E(i.lieu||'—')}</td><td class=v54m-ch>${E(i.chants||'—')}</td></tr>`,['Date','Chorale','Type','Lieu','Chants'])}
const needDir=()=>{if(isDir())return true;alert('⛔ Réservé au Directeur du Département de Musique.');return false};
window.v54mRecv=function(){if(!needDir())return;const an=ST.an,P=planOf(an,true),pd=pending(an),ts=Date.now(),by=(ME()||{}).nom||'',per={};
  if(!pd.n){alert('Aucun nouveau planning de chorale à recevoir pour '+an+'.\n\nLes chorales doivent d’abord cliquer sur « 📤 Envoyer au Directeur de Musique » dans leur tableau de planning.');return}
  pd.c.forEach(r=>{P.items.push({id:ID('mi'),date:r.date,hr:r.hr||'',chor:r.chor,type:r.type,lieu:r.lieu||'',chants:r.chants||'',note:r.note||'',src:'c:'+r.id});r.st='Reçu';r.recu={ts,par:by};per[r.chor]=(per[r.chor]||0)+1});
  pd.q.forEach(({p,i})=>{P.items.push({id:ID('mi'),date:i.date,hr:i.hr||'',chor:i.chor||p.chor,type:i.type||'Autre',lieu:i.lieu||'',chants:i.theme||'',note:i.note||'',src:'q:'+i.id});per[p.chor]=(per[p.chor]||0)+1});
  const sum=Object.keys(per).map(c=>c+' : '+per[c]).join(' · ');P.recv=Array.isArray(P.recv)?P.recv:[];P.recv.push({ts,by,n:pd.n,per});hist(P,'Réception automatique des plannings ('+pd.n+' prestation(s)) — '+sum);
  Object.keys(per).forEach(c=>notify(chorUsers(c),'✅ Le Directeur de Musique a reçu le planning de « '+c+' » ('+per[c]+' prestation(s)) et l’a intégré au plan annuel '+an+'.'));
  LOG('Musique : réception des plannings des chorales ('+pd.n+')');SAVE();TOAST('📥','Plannings reçus',pd.n+' prestation(s) — '+sum);rr()};
window.v54mAdd=()=>{if(!needDir())return;itemForm('＋ Prestation au plan annuel '+ST.an,{},true,v=>{const P=planOf(ST.an,true);P.items.push(Object.assign({id:ID('mi')},v));hist(P,'Ajout : '+v.type+' — '+v.chor+' ('+FR(v.date)+')')})};
window.v54mEdit=id=>{if(!needDir())return;const P=planOf(ST.an,false),i=P&&P.items.find(x=>x.id===id);if(!i)return;itemForm('✏️ Modifier la prestation',i,true,v=>{Object.assign(i,v);hist(P,'Modification : '+i.type+' — '+i.chor+' ('+FR(i.date)+')')})};
window.v54mDel=async id=>{if(!needDir())return;const P=planOf(ST.an,false);if(!P)return;const k=P.items.findIndex(x=>x.id===id);if(k<0)return;const i=P.items[k];
  if(!(await ASK('Retirer du plan la prestation du '+FR(i.date)+' ('+i.chor+') ?')))return;P.items.splice(k,1);hist(P,'Retrait : '+i.type+' — '+i.chor+' ('+FR(i.date)+')');SAVE();rr()};
window.v54mPub=async function(){if(!needDir())return;const an=ST.an,P=planOf(an,false);if(!P||!P.items.length)return alert('Le plan est vide.');const cf=conflicts(P.items);
  const sansChant=P.items.filter(i=>!String(i.chants||'').trim()).length;
  if(!(await ASK((cf.size?'Attention : '+cf.size+' prestation(s) en conflit possible.\n':'')+(sansChant?sansChant+' prestation(s) sans chants indiqués.\n':'')+'Publier le planning & calendrier des prestations '+an+' ('+P.items.length+' prestation(s)) ? Il sera visible par toutes les chorales, le Pasteur, le Secrétariat et l’Ancien superviseur.')))return;
  const first=!P.pub;P.ver=(+P.ver||0)+1;P.pub={ver:P.ver,at:Date.now(),by:(ME()||{}).nom||'',items:JSON.parse(JSON.stringify(sortI(P.items)))};hist(P,(first?'Publication':'Publication de la mise à jour')+' — version '+P.ver+' ('+P.items.length+' prestations)');
  /* le calendrier publié alimente aussi le planning du Département de Musique (transmis au Secrétariat) */
  let nmu=0;safe(()=>{const L=AR('plan53');P.items.forEach(i=>{if(L.some(r=>r.src54===i.id))return;L.push({id:ID('pl'),egl:EG(),dept:'musique',tbl:'mu',st:'Brouillon',date:i.date,chorale:i.chor,motif:i.type+(i.lieu?' — '+i.lieu:''),mois:String(i.date||'').slice(0,7),src54:i.id,par:(ME()||{}).nom||'',ts:Date.now()});nmu++})},'mu');
  notify(audience(),'📢 '+(first?'Planning & calendrier des prestations publié':'Calendrier des prestations mis à jour')+' — année '+an+' (version '+P.ver+', '+P.items.length+' prestation(s), avec les chants). Consultez-le dans « 🎼 Plannings des chorales ».');
  LOG('Musique : calendrier annuel '+an+' publié (v'+P.ver+')');SAVE();TOAST('📢','Calendrier des prestations publié','Version '+P.ver+(nmu?' · '+nmu+' ligne(s) ajoutée(s) au planning du Département':''));rr()};
window.v54mPrint=()=>{const P=planOf(ST.an,false);const dir=isDir();const L=dir?((P&&P.items)||[]):((P&&P.pub&&P.pub.items)||[]);
  printHTML((dir&&!(P&&P.pub&&P.upd<=P.pub.at+1500)?'BROUILLON — ':'')+'Planning & calendrier des prestations des chorales — '+ST.an,byMonth(L,i=>`<tr><td>${E(FR(i.date))} ${E(i.hr||'')}</td><td>${E(i.chor)}</td><td>${E(i.type)}</td><td>${E(i.lieu||'')}</td><td class=v54m-ch>${E(i.chants||'')}</td></tr>`,['Date','Chorale','Type','Lieu','Chants'])||'<p>Aucune prestation.</p>')};

/* =====================================================================
   C. MODULE, RACCOURCIS ET INTÉGRATIONS
   ===================================================================== */
const MOD='planchor54';
function pageHTML(){const u=ME();if(!u)return '';const mc=myChor();let h=`<div class=card><h2>🎼 Plannings & calendrier des chorales</h2><p class=mut>${isDir()?'Directeur : recevez les plannings des chorales, composez le plan annuel unique et publiez-le.':mc?'Préparez le planning de votre chorale et consultez le calendrier publié.':'Consultation du calendrier publié des prestations.'}</p></div>`;
  if(isDir()){h+=dirCard();const chs=chorList();if(chs.length){if(!ST.ch||!chs.some(c=>sameE(c,ST.ch)))ST.ch=chs[0];h+=chorCard(ST.ch,{pick:1})}}
  else if(mc)h+=chorCard(mc);
  else h+=dirCard();
  return h}
function reg(){safe(()=>{if(!MODS.some(m=>m[0]===MOD))MODS.push([MOD,'Plannings des chorales']);if(Array.isArray(ALL)&&!ALL.includes(MOD))ALL.push(MOD);IC[MOD]='🎼';
  const g=GR.find(x=>x[0]==='Départements');if(g&&!g[1].includes(MOD)){const i=g[1].indexOf('calmusique');g[1].splice(i>=0?i:g[1].length,0,MOD)}},'reg')}
reg();setInterval(()=>safe(reg,'regT'),5000);
V[MOD]=function(){return `<div data-v49free>${pageHTML()}</div>`};
const okMod=()=>{const u=ME();return !!u&&(ADM()||isDir()||isChorU(u)||['pasteur','secretaire','ancien_sup'].includes(u.role)||actOK(u,'calmusique','view'))};
function installCan(){const c=window.can;if(typeof c!=='function'||c.__v54m)return;const w=function(m){if(m===MOD)return okMod();return c.apply(this,arguments)};Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});w.__v54m=1;window.can=w}
installCan();setInterval(()=>safe(installCan,'can'),3000);
/* droits par défaut du module (RBAC dynamique V1.52 : un droit « voir » explicite est requis ; réglable ensuite dans Rôles & Actions) */
function seedRights_planchor54(){const d=DB();if(!d||!Array.isArray(d.users))return;let ch=false;const L=d.users.slice();try{if(typeof me!=='undefined'&&me&&!L.includes(me))L.push(me)}catch(e){}
  L.forEach(u=>{if(!u||u.role==='admin')return;try{if(typeof initActions==='function')initActions(u)}catch(e){}u.actions=u.actions||{};u.seed54=u.seed54||{};if(u.seed54.planchor54)return;u.seed54.planchor54=1;ch=true;if(u.actions.planchor54&&(u.actions.planchor54.view||u.actions.planchor54.add||u.actions.planchor54.edit))return;
    const r=(u=>{if(isDirU(u))return {view:true,add:true,edit:true};if(['president_chorale','secretaire_chorale'].includes(u.role))return {view:true,add:true,edit:true};if(u.role==='tresorier_chorale'||['pasteur','secretaire','ancien_sup'].includes(u.role))return {view:true};const c=(u.actions&&u.actions.calmusique)||{};return c.view?{view:true,edit:!!c.edit}:null})(u);if(!r)return;u.actions.planchor54=Object.assign({view:false,add:false,edit:false,delete:false},r);u.perms=Array.isArray(u.perms)?u.perms:[];if(r.view&&!u.perms.includes('planchor54'))u.perms.push('planchor54');ch=true});
  if(ch)SAVE()}
setTimeout(()=>safe(seedRights_planchor54,'seed'),700);setInterval(()=>safe(seedRights_planchor54,'seedT'),5000);

/* chorales : la vue « Chorale » des utilisateurs de chorale et la vue « Mon département » */
function wrapV(k,fn){const o=V[k];if(typeof o!=='function'||o.__v54m)return;const w=function(){const r=o.apply(this,arguments);if(typeof r!=='string')return r;let c='';safe(()=>{c=fn()||''},'card '+k);return c?c+r:r};w.__v54m=1;V[k]=w}
const shortcut=()=>{const pd=isDir()?pending(ST.an).n:0;return `<div class=card style="padding:10px 14px" id=v54msc><div class=row style="gap:8px;flex-wrap:wrap;align-items:center"><b>🎼 Plannings des chorales ${ST.an}</b>
  ${isDir()?`<button type=button class=pri onclick="go('${MOD}');setTimeout(()=>v54mRecv(),50)">📥 Recevoir les plannings des chorales${pd?' ('+pd+')':''}</button><button type=button class=pri onclick="go('${MOD}')">📢 Publier le planning & calendrier</button>`:''}
  <button type=button onclick="go('${MOD}')">Ouvrir</button></div></div>`};
safe(()=>{wrapV('mondept',()=>{const mc=myChor();return mc?chorCard(mc):''});wrapV('chorale',()=>{const mc=myChor();if(mc)return chorCard(mc);return okMod()?shortcut():''});wrapV('calmusique',()=>okMod()?shortcut():'')},'wraps');
/* Département de Musique : les boutons dans « 📋 Aperçu » et le plan complet dans « 🗓️ Planning » */
function depPost(){const st=window._dep;if(!st||st.k!=='musique'||!/^dep_/.test(CUR()))return;const main=G('main');if(!main||G('v54mdir')||G('v54msc'))return;
  const hd=main.querySelector('#v45bcard')||[...main.querySelectorAll('.card')].find(c=>c.querySelector('h2'));const d=document.createElement('div');
  if(st.tab==='ev'){d.innerHTML=dirCard();const mu=G('v53t_mu');const n=d.firstElementChild;if(mu)mu.before(n);else if(hd)hd.after(n);else main.prepend(n)}
  else{d.innerHTML=shortcut();const n=d.firstElementChild;if(hd)hd.after(n);else main.prepend(n)}}
safe(()=>{const o=window.depRender;if(typeof o!=='function'||o.__v54m)return;const w=function(){const r=o.apply(this,arguments);safe(depPost,'depPost');return r};Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v54m=1;window.depRender=w},'wrap depRender');
setInterval(()=>safe(depPost,'depPostT'),900);
})();

