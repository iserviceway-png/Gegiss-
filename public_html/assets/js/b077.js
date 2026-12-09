
/* =====================================================================
   GEGISS V1.54 — bloc ajouté après la V1.53
   1. Transfert de membre entre églises : circuit V1.52 rétabli et complété
      (église d'origine / d'accueil, lettre générée, dossier complet du membre,
      décision de l'église d'accueil : Accepter / Mettre en attente / Refuser,
      effectifs mis à jour, notifications aux deux églises, archivage scellé SHA-256,
      registre des transferts avec filtres, statistiques au tableau de bord).
   2. Menu Finance regroupé (Budget, Département Finance, Dépenses, Archives,
      Demandes de besoin, Trésorerie & dîmes, Rapports financiers, Statistiques).
   3. Ergonomie : sous-menus uniformes (barre d'onglets Finance / Secrétariat),
      icônes cohérentes, recherche rapide dans la correspondance inter-églises.
   ===================================================================== */
(function(){'use strict';
if(window.__v54)return;window.__v54=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const warn=(a,e)=>{try{console.warn('V1.54',a,e)}catch(x){}};
const safe=(f,n)=>{try{return f()}catch(e){warn(n,e)}};
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const DB=()=>{try{return typeof db!=='undefined'?db:null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){warn('save',e)}};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){}};
const ROLE=()=>{const u=ME();return u?u.role:''};
const SUP=()=>{const u=ME();return !!(u&&u.sup)};
const ADM=()=>{const u=ME();return !!(u&&(u.role==='admin'||u.sup))};
const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const HM=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const ID=p=>(p||'x')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const AR=k=>{const d=DB();if(!d)return [];if(!Array.isArray(d[k]))d[k]=[];return d[k]};
const FR=d=>{if(!d)return '—';const m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(d)};
const DT=ts=>{if(!ts)return '—';const d=new Date(+ts);return FR(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const ASK=async q=>{try{if(typeof ensAsk==='function')return await ensAsk(q)}catch(e){}return confirm(q)};
const OUTST=['Transféré','Radié','Décédé','Transfert demandé'];
const actifs=eg=>(DB().membres||[]).filter(m=>N(m.egl)===N(eg)&&m.statut==='Membre'&&m.active!==false&&!m.archived).length;
const STAFF=()=>(['admin','secretaire','pasteur'].includes(ROLE())||GL(['membres'],'edit'))||SUP();

/* ---------- styles ---------- */
safe(()=>{const s=document.createElement('style');s.textContent=`
.v54nav{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;padding:8px;border-radius:12px;background:var(--card,#fff);box-shadow:0 1px 4px rgba(0,0,0,.08)}
.v54nav b{align-self:center;margin-right:4px;font-size:13px}
.v54nav button{padding:6px 10px;border-radius:18px;font-size:13px;border:1px solid var(--line,#d9dee5);background:transparent;color:inherit;cursor:pointer}
.v54nav button.on{background:#123d5c;color:#fff;border-color:#123d5c}
.v54k{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:8px 0}
.v54k div{border:1px solid var(--line,#e3e7ec);border-radius:10px;padding:8px 10px}
.v54k b{display:block;font-size:22px}.v54k small{color:var(--mut,#667)}
.v54f{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;align-items:end;margin:6px 0 10px}
.v54f label{font-size:12px;margin:0}
.v54t{width:100%;border-collapse:collapse;font-size:13px}.v54t th,.v54t td{border-bottom:1px solid var(--line,#e5e8ec);padding:6px 5px;text-align:left;vertical-align:top}
.v54t th{font-size:12px;color:var(--mut,#556)}
.v54s{display:inline-block;padding:2px 8px;border-radius:12px;font-size:12px;font-weight:600;background:#e8edf3;color:#223;white-space:nowrap}
.v54s.ok{background:#d9f2df;color:#145a26}.v54s.ko{background:#fbdcdc;color:#8a1c1c}.v54s.wait{background:#fff0c7;color:#6b4e00}.v54s.go{background:#dbe9fb;color:#0e3d73}
.v54ov{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:30px 10px}
.v54ov>.card{width:min(820px,100%);max-height:none}
.v54tl{border-left:3px solid #123d5c;margin:6px 0 6px 6px;padding-left:12px}.v54tl div{margin:0 0 8px}.v54tl small{color:var(--mut,#667)}
.v54d h4{margin:12px 0 4px}.v54d table{width:100%;border-collapse:collapse;font-size:13px}.v54d td{border-bottom:1px solid var(--line,#eee);padding:3px 4px}
.v54srch{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px}.v54srch input{flex:1 1 220px}
.v54n{padding:6px 8px;border-radius:8px;margin:4px 0;background:rgba(18,61,92,.06)}.v54n.new{border-left:4px solid #b3372f}
`;document.head.appendChild(s)},'css');

/* =====================================================================
   1. TRANSFERTS
   ===================================================================== */
/* ---------- notifications (synchronisées par église) ---------- */
const RK=()=>{const u=ME();return 'g54_read_'+(u?u.id:'x')};
const readSet=()=>{try{return new Set(JSON.parse(localStorage.getItem(RK())||'[]'))}catch(e){return new Set()}};
const readSave=s=>{try{localStorage.setItem(RK(),JSON.stringify([...s].slice(-400)))}catch(e){}};
function notify(egl,txt,ref,i){if(!egl)return;AR('notif54').push({id:ID('nt'),egl,txt,ref:ref||'',i:i||'📮',ts:Date.now(),par:(ME()||{}).nom||''})}
const myNotifs=()=>STAFF()?AR('notif54').filter(n=>SUP()&&ROLE()!=='admin'?true:N(n.egl)===N(EG())).sort((a,b)=>b.ts-a.ts):[];
const unread=()=>{const r=readSet();return myNotifs().filter(n=>!r.has(n.id))};
window.v54ReadAll=function(){const r=readSet();myNotifs().forEach(n=>r.add(n.id));readSave(r);safe(renderReg,'rr')};
safe(()=>{const prev=window.__liveExtra;window.__liveExtra=function(){let R=[];try{R=prev?prev():[]}catch(e){}try{if(ME()){const n=unread().length;if(n)R.push(['📮',n+' notification(s) de transfert de membre','sec'])}}catch(e){}return R}},'live');
setInterval(()=>safe(()=>{if(!ME())return;const k='g54_toast_'+ME().id;let seen;try{seen=new Set(JSON.parse(localStorage.getItem(k)||'[]'))}catch(e){seen=new Set()}
  const L=unread().filter(n=>!seen.has(n.id)&&Date.now()-n.ts<7*864e5);if(!L.length)return;L.slice(0,3).forEach(n=>TOAST('📮','Transfert de membre',n.txt));L.forEach(n=>seen.add(n.id));
  try{localStorage.setItem(k,JSON.stringify([...seen].slice(-400)))}catch(e){}},'ntoast'),6000);

/* ---------- dossier complet du membre ---------- */
const SKIP=['pinh','pin','pwd','pw','_su','_eg','u'];
function sumBy(L){const t={};L.forEach(x=>{const d=x.dev||x.devise||'USD';t[d]=(t[d]||0)+(Number(x.montant||x.mt||0)||0)});return t}
function buildDossier(m,orig){const d=DB();const nm=N(m.nom);const byName=x=>N(x)===nm;
  const ident={};Object.keys(m).forEach(k=>{if(!SKIP.includes(k))ident[k]=m[k]});
  const bapt=Object.assign({date:m.bapt||''},...Object.keys(m).filter(k=>/bapt/i.test(k)).map(k=>({[k]:m[k]})));
  const baptRec=(d.bapteme||[]).filter(b=>byName(b.nom)&&(!b.egl||N(b.egl)===N(orig)));
  const chor=safe(()=>((d.chorale&&d.chorale.choristes)||[]).filter(c=>(c.mid===m.id||byName(c.nom))&&(!c.egl||N(c.egl)===N(orig))).map(c=>({chorale:c.chorale,voix:c.voix||'',fonction:c.fonction||'',statut:c.statut||''})),'chor')||[];
  const comite=(d.comite||[]).filter(c=>(c.mid===m.id||byName(c.nom))).map(c=>({poste:c.poste||c.fonction||'',annee:c.annee||c.date||''}));
  const minp=(d.minperso||[]).filter(x=>byName(x.personne)).map(x=>({type:x.type,titre:x.titre,date:x.date}));
  const resp=(d.depts||[]).filter(x=>byName(x.resp)&&(!x.egl||N(x.egl)===N(orig))).map(x=>x.nom);
  const tal=(d.talents||[]).filter(x=>x&&(x.mid===m.id||byName(x.nom||x.membre))).map(x=>x.talent||x.nomTalent||x.type||'');
  let cls=[];safe(()=>{cls=((d.ecole&&d.ecole.classes)||[]).filter(c=>(c.memberIds||[]).includes(m.id)).map(c=>c.nom)},'cls');
  const fin=[...(d.entrees||[]),...(d.camp||[])].filter(e=>(e.mid===m.id||byName(e.pers))&&(!e.egl||N(e.egl)===N(orig)));
  const prom=fin.filter(e=>/promesse|engagement|v[oœ]eu/i.test((e.type||'')+' '+(e.cat||'')+' '+(e.motif||'')));
  const contrib=safe(()=>((d.ecole&&d.ecole.contributions)||[]).filter(x=>x.memberId===m.id),'ctb')||[];
  const docs=(d.docs||[]).filter(x=>(x.mb&&byName(x.mb))||(x.trf&&x.trf.mid===m.id)).map(x=>({ref:x.ref,type:x.type,objet:x.objet,date:x.date,st:x.st,pieces:(x.att||[]).map(a=>a&&(a.name||a.nom)||'pièce')}));
  const sd=(d.statutDemandes||[]).filter(x=>x.mid===m.id||byName(x.nom)).map(x=>({type:x.type||x.statut,date:x.date,st:x.st}));
  const disc={statuts:(m.statutHist||[]).map(h=>({de:h.de,vers:h.vers,motif:h.motif,date:h.d,par:h.par})),
    censure:m.censDebut?{du:m.censDebut,au:m.censFin||'',duree:m.censDuree||'',motif:m.censMotif||''}:null,
    chorale:safe(()=>((d.chorale&&d.chorale.discipline)||[]).filter(x=>byName(x.nom)||x.mid===m.id).map(x=>({type:x.type,date:x.date,motif:x.motif||''})),'cd')||[]};
  return {v:1,genere:Date.now(),origine:orig,mid:m.id,identite:ident,bapteme:{fiche:bapt,registre:baptRec},
    ministeres:{chorales:chor,comite,ministerePersonnel:minp,talents:tal.filter(Boolean),ja:m.ja||'',choriste:m.choriste||''},
    departements:{principal:m.dept||'',responsableDe:resp,classesEcole:cls},
    finances:{operations:fin.map(e=>({date:e.date,type:e.type||e.cat||'',montant:e.montant||e.mt||0,dev:e.dev||e.devise||'USD'})),totaux:sumBy(fin),promesses:prom.map(e=>({date:e.date,type:e.type||'',montant:e.montant||0,dev:e.dev||'USD'})),totauxPromesses:sumBy(prom),ecole:contrib.map(c=>({date:c.date,montant:c.montant,dev:c.dev||'USD'}))},
    discipline:disc,documents:{courriers:docs,demandesStatut:sd,photo:!!m.photo}};
}
async function seal(o){try{const txt=JSON.stringify(o);const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return ''}}
const sealBody=c=>({ref:c.ref,de:c.de,a:c.a,contenu:c.contenu,dossier:c.dossier54||null});
async function sealCorr(c){const h=await seal(sealBody(c));if(h){c.seal54={alg:'SHA-256',h,ts:Date.now()};const ar=(DB().archivesMembres||[]).find(a=>a.corrRef===c.ref);if(ar)ar.seal54=c.seal54;SAVE()}}
window.v54Verify=async function(id){const c=AR('corr').find(x=>x.id===id);if(!c||!c.seal54)return alert('Aucun sceau pour ce courrier.');const h=await seal(sealBody(c));
  alert(h===c.seal54.h?'✅ Archive intègre : l’empreinte SHA-256 correspond ('+c.seal54.h.slice(0,16)+'…).':'⚠ Attention : le contenu ne correspond plus à l’empreinte scellée le '+DT(c.seal54.ts)+'.')};

function hist(c,st,txt,motif){c.hist54=c.hist54||[];c.hist54.push({st,txt,motif:motif||'',par:(ME()||{}).nom||'—',role:ROLE(),egl:EG(),date:T0(),time:HM(),ts:Date.now()})}

/* ---------- enrichissement à l'envoi de la lettre (après activation) ---------- */
function enrich(d){const c=AR('corr').find(x=>x.id===(d.trf&&d.trf.corrId)||x.docId===d.id);if(!c||c.dossier54)return false;
  const m=(DB().membres||[]).find(x=>x.id===(d.trf&&d.trf.mid));if(!m)return false;
  c.mid54=m.id;c.dossier54=buildDossier(m,d.egl||c.de);c.st54=c.st54||'Envoyé';
  hist(c,'Envoyé','Lettre de transfert et dossier complet transmis à l’église « '+c.a+' »');
  const ar=(DB().archivesMembres||[]).find(a=>a.corrRef===c.ref);if(ar){ar.dossier54=c.dossier54;ar.lock54=true}
  notify(c.de,'Transfert de '+m.nom+' envoyé à « '+c.a+' » ('+c.ref+'). Effectif actif : '+actifs(c.de)+'.',c.ref,'📤');
  notify(c.a,'Nouveau transfert reçu : '+m.nom+' en provenance de « '+c.de+' » ('+c.ref+'). Décision attendue.',c.ref,'📥');
  LOG('Audit transfert : dossier complet de '+m.nom+' transmis à « '+c.a+' » ('+c.ref+')');
  SAVE();sealCorr(c);return true}
safe(()=>{const o=window.trfActivate;if(typeof o!=='function'||o.__v54)return;const w=async function(d){const r=await o.apply(this,arguments);safe(()=>{if(d&&d.trf&&d.trf.sent15)enrich(d)},'enrich');return r};w.__v54=1;window.trfActivate=w},'wrap act');
setInterval(()=>safe(()=>{if(!ME())return;(DB().docs||[]).forEach(d=>{if(d&&d.trf&&d.trf.sent15)enrich(d)})},'catchup'),8000);

/* ---------- formulaire de demande : église d'origine + d'accueil, aperçu du dossier ---------- */
safe(()=>{const o=window.trfForm;if(typeof o!=='function'||o.__v54)return;
  const w=function(preId,dest){const r=o.call(this,preId);safe(()=>{const sel=G('f_tm');if(!sel)return;const card=sel.closest('.card');
    const h=card.querySelector('h3');if(h)h.textContent='🔄 Transfert de membre — nouvelle demande';
    const eg=EG();let opts=[eg];safe(()=>{opts=(typeof knownEglises==='function'?knownEglises():[eg])},'ke');if(!opts.some(x=>N(x)===N(eg)))opts.unshift(eg);
    const lab=[...card.querySelectorAll('label')].find(l=>/Membre à transférer/.test(l.textContent));
    const box=document.createElement('div');box.innerHTML=`<label>Église d’origine</label><select id=f_torig ${ADM()?'':'disabled'}>${opts.map(x=>`<option${N(x)===N(eg)?' selected':''}>${E(x)}</option>`).join('')}</select>${ADM()?'':'<small class=mut>Votre église (fixée par votre compte).</small>'}`;
    if(lab)lab.parentNode.insertBefore(box,lab);
    G('f_torig').onchange=e=>{try{lset('adm_egl',e.target.value)}catch(x){}window.trfForm(null,(G('f_te')||{}).value)};
    if(dest){const te=G('f_te');if(te){const op=[...te.options].find(x=>N(x.value)===N(dest));if(op)te.value=op.value;else if(dest&&dest!=='__autre'){te.value='__autre';G('teA').style.display='block';G('f_teA').value=dest}}}
    const pv=document.createElement('div');pv.id='v54pv';pv.className='card';pv.style.margin='8px 0';sel.insertAdjacentElement('afterend',pv);
    const upd=()=>{const m=(DB().membres||[]).find(x=>x.id===sel.value);if(!m){pv.innerHTML='<small class=mut>Choisissez un membre : son dossier complet (identité, baptême, ministères, départements, dons et promesses de foi, historique disciplinaire, documents) sera transmis avec la lettre.</small>';return}
      const D=buildDossier(m,eg);pv.innerHTML=`<b>📁 Dossier qui sera transmis</b><div class=v54k><div><b>${m.bapt?'✔':'—'}</b><small>Baptême</small></div><div><b>${D.ministeres.chorales.length+D.ministeres.comite.length+D.ministeres.ministerePersonnel.length}</b><small>Ministères</small></div><div><b>${(D.departements.principal?1:0)+D.departements.responsableDe.length}</b><small>Départements</small></div><div><b>${D.finances.operations.length}</b><small>Dons / promesses</small></div><div><b>${D.discipline.statuts.length+(D.discipline.censure?1:0)}</b><small>Discipline</small></div><div><b>${D.documents.courriers.length}</b><small>Documents</small></div></div>`};
    sel.addEventListener('change',upd);upd();
    const p=card.querySelector('p.mut');if(p)p.innerHTML='Circuit : <b>Secrétariat</b> (demande) → <b>Pasteur</b> (validation) → <b>Secrétariat</b> (activation, lettre générée automatiquement) → <b>Église d’accueil</b> (Accepter / Mettre en attente / Refuser). Chaque étape est horodatée et tracée.'},'trfForm+');return r};
  w.__v54=1;window.trfForm=w},'wrap trfForm');

/* Nouveau document inter-église : l'option « Transfert de membre » ouvre directement le formulaire de transfert */
function hookCorrType(){const t=G('f_ctype');if(!t||t.__v54)return;t.__v54=1;
  if(![...t.options].some(o=>/transfert/i.test(o.value))){const op=document.createElement('option');op.textContent='Transfert de membre';t.insertBefore(op,t.firstChild)}
  [...t.options].forEach(o=>{if(o.value==='Lettre de transfert'){o.value='Transfert de membre';o.textContent='Transfert de membre'}});
  t.addEventListener('change',()=>{if(/transfert/i.test(t.value)){const dst=(G('f_ca')||{}).value;window.trfForm(null,dst==='__autre'?((G('f_caTxt')||{}).value||''):dst)}})}
safe(()=>{const o=window.frmCorr;if(typeof o!=='function'||o.__v54)return;const w=function(){const r=o.apply(this,arguments);safe(hookCorrType,'hookCT');return r};w.__v54=1;window.frmCorr=w},'wrap frmCorr');

/* ---------- décision de l'église d'accueil ---------- */
const isTrfCorr=c=>!!(c&&c.membre&&/transfert/i.test(c.type||''));
const canDecide=c=>!!(c&&ME()&&(SUP()||(N(c.a)===N(EG())&&(['admin','secretaire','pasteur'].includes(ROLE())||GL(['membres'],'edit')))));
function closeOv(){const o=G('v54ov');if(o)o.remove()}
window.v54Close=closeOv;
function ov(html){closeOv();const o=document.createElement('div');o.id='v54ov';o.className='v54ov';o.setAttribute('data-v49free','1');o.innerHTML=`<div class="card v54d">${html}</div>`;o.addEventListener('click',e=>{if(e.target===o)closeOv()});document.body.appendChild(o);return o}
function dossierHTML(c){const D=c.dossier54;const s=c.membre||{};
  if(!D)return `<p class=mut>Dossier transmis (format V1.52) : ${E(s.nom)} — tél. ${E(s.tel||'—')}, adresse ${E(s.adr||'—')}, département ${E(s.dept||'—')}, baptême ${E(FR(s.bapt))}, choriste ${E(s.choriste||'—')}, J.A ${E(s.ja||'—')}.</p>`;
  const I=D.identite||{};const tot=o=>Object.keys(o||{}).map(k=>Number(o[k]).toLocaleString('fr-FR')+' '+k).join(' · ')||'—';
  const row=(a,b)=>`<tr><td style="width:38%"><b>${E(a)}</b></td><td>${b}</td></tr>`;
  return `<h4>🪪 Identité</h4><table>${row('Nom',E(I.nom))}${row('Sexe',E(I.sexe||'—'))}${row('Date de naissance / âge',E(I.dateNaissance||I.naissance||I.age||'—'))}${row('Téléphone',E(I.tel||'—'))}${row('Adresse',E(I.adr||'—'))}${row('N° GEGISS',E(I.gnum||'—'))}${row('Membre depuis',E(FR(I.date)))}${row('Statut avant transfert',E((c.membre||{}).statutAvant||'Membre'))}</table>
  <h4>💧 Baptême</h4><table>${row('Date',E(FR(D.bapteme.fiche.date)))}${D.bapteme.registre.map(b=>row('Registre',E(FR(b.date))+' '+E(b.lieu||b.par||''))).join('')}</table>
  <h4>🙌 Ministères</h4><table>${row('Chorales',E(D.ministeres.chorales.map(x=>x.chorale+(x.voix?' ('+x.voix+')':'')).join(', ')||'—'))}${row('Comité',E(D.ministeres.comite.map(x=>x.poste).join(', ')||'—'))}${row('Ministère personnel',E(D.ministeres.ministerePersonnel.map(x=>x.titre||x.type).join(', ')||'—'))}${row('Talents',E(D.ministeres.talents.join(', ')||'—'))}${row('J.A / Choriste',E((D.ministeres.ja||'—')+' / '+(D.ministeres.choriste||'—')))}</table>
  <h4>🏛️ Départements</h4><table>${row('Département principal',E(D.departements.principal||'—'))}${row('Responsable de',E(D.departements.responsableDe.join(', ')||'—'))}${row('Classes École du Sabbat',E(D.departements.classesEcole.join(', ')||'—'))}</table>
  <h4>💰 Dons et promesses de foi</h4><table>${row('Opérations',D.finances.operations.length+' — '+E(tot(D.finances.totaux)))}${row('Promesses de foi',D.finances.promesses.length+' — '+E(tot(D.finances.totauxPromesses)))}${row('Contributions École du Sabbat',String(D.finances.ecole.length))}</table>
  <h4>⚖️ Historique disciplinaire</h4><table>${D.discipline.censure?row('Censure',E(FR(D.discipline.censure.du))+' → '+E(FR(D.discipline.censure.au))+' '+E(D.discipline.censure.motif||'')):''}${D.discipline.statuts.map(h=>row(FR(h.date),E((h.de||'')+' → '+(h.vers||''))+' <small class=mut>'+E(h.motif||'')+'</small>')).join('')||row('—','Aucun événement')}${D.discipline.chorale.map(x=>row(FR(x.date),'Chorale : '+E(x.type)+' '+E(x.motif))).join('')}</table>
  <h4>📎 Documents associés</h4><table>${D.documents.courriers.map(x=>row(x.ref||'—',E((x.type||'')+' — '+(x.objet||''))+' <small class=mut>'+E(FR(x.date))+(x.pieces.length?' · '+x.pieces.length+' pièce(s)':'')+'</small>')).join('')||row('—','Aucun document')}${(c.att||[]).length?row('Pièces jointes à la lettre',(c.att||[]).length+' fichier(s)'):''}</table>`}
window.v54Decide=function(id){const c=AR('corr').find(x=>x.id===id);if(!c)return alert('Courrier introuvable.');
  if(!canDecide(c))return alert('Seuls le Secrétariat, le Pasteur ou l’Administrateur de l’église d’accueil « '+c.a+' » peuvent statuer sur ce transfert.');
  const st=statusOfCorr(c);if(st==='Accepté'||st==='Refusé par l’église d’accueil')return v54Detail('c:'+c.id);
  ov(`<div class=row><h3>📥 Transfert reçu — ${E((c.membre||{}).nom)}</h3><button onclick=v54Close()>✕</button></div>
  <p>De <b>${E(c.de)}</b> vers <b>${E(c.a)}</b> · Réf. ${E(c.ref)} · reçu le ${E(FR(c.date))} · statut : ${badge(st)}</p>${dossierHTML(c)}
  <label>Motif / observation (obligatoire pour refuser ou mettre en attente)</label><textarea id=v54mot rows=3></textarea>
  <div class=row style="margin-top:8px"><button class=ok onclick="v54Accept('${E(c.id)}')">✅ Accepter et inscrire</button><button onclick="v54Hold('${E(c.id)}')">⏸ Mettre en attente</button><button class=danger style="background:#b3372f;color:#fff" onclick="v54Refuse('${E(c.id)}')">❌ Refuser</button><button onclick="v54Letter('${E(c.id)}')">🖨️ Lettre</button></div>`)};
window.v54Hold=function(id){const c=AR('corr').find(x=>x.id===id);if(!canDecide(c))return;const mo=((G('v54mot')||{}).value||'').trim();if(!mo)return alert('Indiquez le motif de la mise en attente.');
  c.dec54={st:'attente',motif:mo,par:ME().nom,ts:Date.now()};c.st54='En attente';c.st='En attente';hist(c,'En attente','Transfert mis en attente par l’église d’accueil',mo);
  notify(c.de,'Transfert de '+c.membre.nom+' mis en attente par « '+c.a+' » : '+mo,c.ref,'⏸');notify(c.a,'Transfert de '+c.membre.nom+' mis en attente ('+c.ref+').',c.ref,'⏸');
  LOG('Audit transfert : '+c.membre.nom+' mis en attente ('+c.ref+') — '+mo);SAVE();sealCorr(c);closeOv();TOAST('⏸','Transfert mis en attente',c.membre.nom);rerender()};
window.v54Refuse=async function(id){const c=AR('corr').find(x=>x.id===id);if(!canDecide(c))return;const mo=((G('v54mot')||{}).value||'').trim();if(!mo)return alert('Le motif du refus est obligatoire.');
  if(!(await ASK('Refuser le transfert de « '+c.membre.nom+' » ? Le membre sera rétabli dans son église d’origine « '+c.de+' ».')))return;
  c.dec54={st:'refus',motif:mo,par:ME().nom,ts:Date.now()};c.st54='Refusé par l’église d’accueil';c.st='Refusé';hist(c,'Refusé','Transfert refusé par l’église d’accueil',mo);
  notify(c.de,'Transfert de '+c.membre.nom+' REFUSÉ par « '+c.a+' » : '+mo+'. Le membre est rétabli dans votre église.',c.ref,'❌');notify(c.a,'Transfert de '+c.membre.nom+' refusé ('+c.ref+').',c.ref,'❌');
  LOG('Audit transfert : refus de '+c.membre.nom+' par « '+c.a+' » ('+c.ref+') — '+mo);safe(()=>restoreOrigin(c),'restore');SAVE();sealCorr(c);closeOv();rerender()};
/* une seule église active à la fois */
function activeElsewhere(c,dest){const s=c.membre||{},I=(c.dossier54&&c.dossier54.identite)||{};const key=N(s.nom);
  return (DB().membres||[]).find(m=>m&&m.id!==c.mid54&&N(m.egl)!==N(dest)&&!OUTST.includes(m.statut)&&!m.archived&&m.active!==false&&
    ((I.gnum&&m.gnum&&m.gnum===I.gnum)||(N(m.nom)===key&&(!I.dateNaissance||!m.dateNaissance||I.dateNaissance===m.dateNaissance)&&N(m.egl)!==N(c.de))))}
window.v54Accept=async function(id){const c=AR('corr').find(x=>x.id===id);if(!canDecide(c))return;const s=c.membre||{},my=c.a;
  const ex=(DB().membres||[]).find(m=>N(m.egl)===N(my)&&N(m.nom)===N(s.nom)&&!['Transféré','Radié'].includes(m.statut));if(ex)return alert('« '+s.nom+' » est déjà inscrit(e) dans « '+my+' ».');
  const el=activeElsewhere(c,my);if(el)return alert('Règle : un membre ne peut appartenir qu’à une seule église active. « '+s.nom+' » est encore membre actif de « '+el.egl+' ». Le transfert doit d’abord y être activé.');
  const orgM=(DB().membres||[]).find(m=>m.id===c.mid54);if(orgM&&!['Transféré'].includes(orgM.statut)&&!orgM.archived)return alert('« '+s.nom+' » est encore actif dans l’église d’origine : acceptation impossible.');
  if(!(await ASK('Accepter le transfert et inscrire « '+s.nom+' » comme membre actif de « '+my+' » ?')))return;
  const before=actifs(my),I=Object.assign({},(c.dossier54&&c.dossier54.identite)||{});
  ['id','egl','statut','active','archived','archiveId','transferredAt','transferVers','lockStatut','statutHist','ts','par','date','u','_su','_eg','gnum','gnumTs','gnumHerite','dept'].forEach(k=>delete I[k]);
  const dptOK=(DB().depts||[]).some(d=>N(d.egl||my)===N(my)&&N(d.nom)===N(s.dept));
  const m=Object.assign({},I,{id:(typeof uid==='function'?uid():ID('m')),egl:my,nom:s.nom,sexe:s.sexe||I.sexe||'',tel:s.tel||I.tel||'',adr:s.adr||I.adr||'',dept:dptOK?s.dept:'',bapt:s.bapt||I.bapt||'',
    categorie:s.categorie||I.categorie||'',age:s.age||I.age||'',statut:'Membre',active:true,date:T0(),choriste:s.choriste||'',ja:s.ja||'',dep:s.dep||'',
    transfertDe:s.origine||c.de,transfertRef:c.ref,par:ME().nom,ts:Date.now(),dossierTransfert54:{ref:c.ref,de:c.de,recuLe:Date.now(),dossier:c.dossier54||null,deptOrigine:s.dept||''}});
  const og=I&&c.dossier54&&c.dossier54.identite&&c.dossier54.identite.gnum;
  if(og&&!(DB().membres||[]).some(x=>x.gnum===og&&!['Transféré'].includes(x.statut)&&x.id!==c.mid54)){m.gnum=og;m.gnumHerite=c.de;m.gnumTs=Date.now()}
  m.statutHist=[...((c.dossier54&&c.dossier54.discipline&&c.dossier54.discipline.statuts)||[]).map(h=>({de:h.de,vers:h.vers,motif:'['+c.de+'] '+(h.motif||''),par:h.par,d:h.date})),
    {de:'Transfert reçu',vers:'Membre',par:ME().nom,motif:'Inscription du membre transféré depuis « '+c.de+' » ('+c.ref+')',d:T0()}];
  DB().membres.push(m);
  c.st='Traité';c.st54='Accepté';c.trPar=ME().nom;c.trDate=T0();c.trTs=Date.now();c.inscrit={mid:m.id,par:ME().nom,date:T0()};c.dec54={st:'accepte',par:ME().nom,ts:Date.now()};
  const after=actifs(my);c.eff54={dest:{avant:before,apres:after}};
  hist(c,'Accepté','Transfert accepté : membre inscrit comme actif dans « '+my+' » (effectif actif '+before+' → '+after+')');
  try{(c.trace=c.trace||[]).push({action:'Membre transféré inscrit comme membre actif dans « '+my+' »',par:ME().nom,date:T0(),time:HM(),ts:Date.now(),note:''})}catch(e){}
  notify(c.de,'Transfert de '+s.nom+' ACCEPTÉ par « '+my+' » ('+c.ref+'). Le membre est désormais rattaché à cette église.',c.ref,'✅');
  notify(my,'Transfert de '+s.nom+' accepté : effectif actif '+before+' → '+after+' ('+c.ref+').',c.ref,'✅');
  LOG('Audit transfert : '+s.nom+' accepté et inscrit dans « '+my+' » ('+c.ref+')');safe(()=>originSync(),'os');SAVE();sealCorr(c);closeOv();TOAST('✅','Transfert accepté',s.nom+' inscrit(e) dans '+my);rerender()};
/* rétablissement à l'église d'origine après refus (sur l'appareil de l'église d'origine) */
function restoreOrigin(c){if(c.rest54)return;const m=(DB().membres||[]).find(x=>x.id===c.mid54);if(!m)return;
  const prev=(c.membre&&c.membre.statutAvant)||'Membre';const old=m.statut;m.statut=prev==='Transfert demandé'?'Membre':prev;m.active=true;m.archived=false;delete m.transferVers;delete m.transferredAt;
  (m.statutHist=m.statutHist||[]).push({de:old,vers:m.statut,par:(ME()||{}).nom||'Système',motif:'Transfert refusé par « '+c.a+' » ('+c.ref+') : '+((c.dec54||{}).motif||''),d:T0()});
  (DB().users||[]).forEach(u=>{if(u&&u.trfHold&&(u.mid===m.id||u.memberId===m.id||(N(u.nom)===N(m.nom)&&N(u.eglise)===N(m.egl)))){u.blocked=!!u.trfHoldPrev;delete u.trfHold;delete u.trfHoldPrev;u.memberDisabled=false;delete u.memberStatus;delete u.blockReason}});
  const ar=(DB().archivesMembres||[]).find(a=>a.corrRef===c.ref);if(ar)ar.refused54=Date.now();
  const d=(DB().docs||[]).find(x=>x.id===c.docId);if(d){(d.trace=d.trace||[]).push({st:'Archivé',action:'Transfert refusé par l’église d’accueil — membre rétabli au statut « '+m.statut+' »',par:(ME()||{}).nom||'—',date:T0(),time:HM(),ts:Date.now(),note:(c.dec54||{}).motif||''})}
  c.rest54={ts:Date.now(),par:(ME()||{}).nom||'Système'};c.eff54=Object.assign(c.eff54||{},{origine:{apres:actifs(m.egl)}});
  LOG('Audit transfert : '+m.nom+' rétabli dans « '+m.egl+' » après refus ('+c.ref+')')}
function originSync(){let ch=false;AR('corr').forEach(c=>{if(!isTrfCorr(c)||!c.mid54)return;const m=(DB().membres||[]).find(x=>x.id===c.mid54);if(!m)return;
  if(c.st54==='Refusé par l’église d’accueil'&&!c.rest54){restoreOrigin(c);ch=true}
  if(c.st54==='Accepté'&&!c.acc54o){c.acc54o=Date.now();const d=(DB().docs||[]).find(x=>x.id===c.docId);if(d){(d.trace=d.trace||[]).push({st:'Archivé',action:'Transfert accepté par « '+c.a+' » : membre inscrit comme actif',par:(c.inscrit||{}).par||'—',date:T0(),time:HM(),ts:Date.now(),note:''});if(d.trf&&!d.trf.traite)d.trf.traite={at:Date.now(),date:T0(),par:(c.inscrit||{}).par||'',egl:c.a}}
    const ar=(DB().archivesMembres||[]).find(a=>a.corrRef===c.ref);if(ar)ar.accepted54=Date.now();ch=true}});if(ch)SAVE()}
setInterval(()=>safe(()=>{if(ME())originSync()},'osync'),5000);
/* les anciens boutons « Inscrire / Enregistrer ce membre » passent par la décision */
safe(()=>{['v15Inscrire','accueilMembre'].forEach(k=>{const o=window[k];if(typeof o!=='function'||o.__v54)return;const w=function(id){const c=AR('corr').find(x=>x.id===id);if(isTrfCorr(c))return window.v54Decide(id);return o.apply(this,arguments)};w.__v54=1;window[k]=w})},'wrap inscr');

/* ---------- lettre de transfert imprimable ---------- */
window.v54Letter=function(id){const c=AR('corr').find(x=>x.id===id);if(!c)return;const s=c.membre||{};const logo=safe(()=>DB().set.logo,'logo')||'';
  const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres surgissantes pour imprimer la lettre.');
  const H=(c.hist54||[]).map(h=>`<li>${E(h.date?FR(h.date):'')} ${E(h.time||'')} — ${E(h.txt)} <i>(${E(h.par)})</i>${h.motif?' : '+E(h.motif):''}</li>`).join('');
  w.document.write(`<!doctype html><html lang=fr><head><meta charset=utf-8><title>${E(c.ref)} — Lettre de transfert</title><style>body{font-family:Georgia,serif;max-width:720px;margin:30px auto;color:#111;line-height:1.5}h1{font-size:20px;text-align:center;margin:4px 0}.hd{text-align:center;border-bottom:2px solid #b08a2e;padding-bottom:8px}.sig{display:flex;justify-content:space-between;margin-top:50px}.sig div{width:45%;border-top:1px solid #333;padding-top:4px;text-align:center}small{color:#555}pre{white-space:pre-wrap;font-family:inherit}</style></head><body>
  <div class=hd>${logo?`<img src="${logo}" style="height:70px">`:''}<div>MISSION ÉVANGÉLIQUE DES ADVENTISTES DU 7ÈME JOUR</div><b>Église « ${E(c.de)} »</b></div>
  <p style="text-align:right">Réf. ${E(c.ref)}<br>Le ${E(FR(c.date))}</p><p>À l’attention du Secrétariat de l’église « <b>${E(c.a)}</b> »</p><h1>LETTRE DE TRANSFERT DE MEMBRE</h1>
  <pre>${E(c.contenu||'')}</pre><p><b>Membre :</b> ${E(s.nom)} · <b>Baptême :</b> ${E(FR(s.bapt))} · <b>Département :</b> ${E(s.dept||'—')}${c.dossier54&&c.dossier54.identite.gnum?' · <b>N° GEGISS :</b> '+E(c.dossier54.identite.gnum):''}</p>
  ${H?`<h3 style="font-size:15px">Étapes du transfert</h3><ol>${H}</ol>`:''}
  <div class=sig><div>Le Secrétaire</div><div>Le Pasteur</div></div>
  ${c.seal54?`<p><small>Archive scellée — empreinte SHA-256 : ${E(c.seal54.h)}</small></p>`:''}</body></html>`);w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},300)};

/* ---------- registre unifié ---------- */
const ST_ALL=['Brouillon','En validation (Pasteur)','Amendement demandé','Validé — à activer','Refusé par le Pasteur','Envoyé à l’église d’accueil','En attente','Accepté','Refusé par l’église d’accueil'];
function statusOfCorr(c){if(c.st54==='Accepté'||c.st==='Traité'||c.inscrit)return 'Accepté';const d=(c.dec54||{}).st;if(d==='refus')return 'Refusé par l’église d’accueil';if(d==='attente')return 'En attente';return 'Envoyé à l’église d’accueil'}
function statusOfDoc(d,c){if(c)return statusOfCorr(c);if(d.trf&&d.trf.activatedAt)return 'Envoyé à l’église d’accueil';
  return {'Créé':'Brouillon','Envoyé au Pasteur':'En validation (Pasteur)','Validé':'Validé — à activer','Amendement':'Amendement demandé','Refusé':'Refusé par le Pasteur'}[d.st]||((d.archive&&/refus/i.test(d.archive.categorie||''))?'Refusé par le Pasteur':'Brouillon')}
function badge(st){const k=/Accepté/.test(st)?'ok':/Refus/.test(st)?'ko':/attente|Amendement/i.test(st)?'wait':'go';return `<span class="v54s ${k}">${E(st)}</span>`}
function steps(d,c){const L=[];(d&&d.trace||[]).forEach(t=>L.push({ts:t.ts||0,date:t.date,time:t.time,txt:t.action||t.st,par:t.par,note:t.note}));
  (c&&c.trace||[]).forEach(t=>L.push({ts:t.ts||0,date:t.date,time:t.time,txt:t.action,par:t.par,note:t.note}));
  (c&&c.hist54||[]).forEach(t=>L.push({ts:t.ts||0,date:t.date,time:t.time,txt:t.txt,par:t.par+(t.role?' ('+t.role+')':''),note:t.motif}));
  const seen=new Set();return L.filter(x=>{const k=x.txt+'|'+Math.round((x.ts||0)/2000);if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>(a.ts||0)-(b.ts||0))}
function rows(){const my=EG(),all=SUP()||ROLE()==='admin';const R=[],used=new Set();
  (DB().docs||[]).forEach(d=>{if(!d||!d.trf)return;const c=AR('corr').find(x=>x.id===d.trf.corrId||(x.docId&&x.docId===d.id));if(c)used.add(c.id);
    const o=d.egl||'',de=d.trf.dest||d.destE||'';if(!all&&N(o)!==N(my)&&N(de)!==N(my))return;
    const st=statusOfDoc(d,c),S=steps(d,c);R.push({key:'d:'+d.id,ref:d.ref,cref:c?c.ref:'',date:d.date||'',nom:d.trf.mb||d.mb||'',orig:o,dest:de,st,last:S[S.length-1],n:S.length,c,d,motif:d.trf.motif||''})});
  AR('corr').forEach(c=>{if(!isTrfCorr(c)||used.has(c.id))return;if(!all&&N(c.de)!==N(my)&&N(c.a)!==N(my))return;const S=steps(null,c);
    R.push({key:'c:'+c.id,ref:c.trfRef||c.ref,cref:c.ref,date:c.date||'',nom:c.membre.nom,orig:c.de,dest:c.a,st:statusOfCorr(c),last:S[S.length-1],n:S.length,c,d:null,motif:''})});
  return R.sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
const sensOf=r=>N(r.orig)===N(EG())?'Sortant':N(r.dest)===N(EG())?'Entrant':'Autre';
function stats(R){const y=String(new Date().getFullYear()),mo=T0().slice(0,7);const cnt=f=>R.filter(f).length;
  return {total:R.length,cours:cnt(r=>!/Accepté|Refus/.test(r.st)),acc:cnt(r=>r.st==='Accepté'),ref:cnt(r=>/Refus/.test(r.st)),att:cnt(r=>r.st==='En attente'),
    ent:cnt(r=>sensOf(r)==='Entrant'),sor:cnt(r=>sensOf(r)==='Sortant'),an:cnt(r=>String(r.date).startsWith(y)),mois:cnt(r=>String(r.date).startsWith(mo)),
    decide:cnt(r=>r.c&&canDecide(r.c)&&/Envoyé|attente/.test(r.st))}}
function kpiHTML(s){return `<div class=v54k><div><b>${s.total}</b><small>Transferts (total)</small></div><div><b>${s.cours}</b><small>En cours</small></div><div><b>${s.att}</b><small>En attente</small></div><div><b>${s.acc}</b><small>Acceptés</small></div><div><b>${s.ref}</b><small>Refusés</small></div><div><b>${s.ent}</b><small>Entrants</small></div><div><b>${s.sor}</b><small>Sortants</small></div><div><b>${s.mois}</b><small>Ce mois-ci</small></div></div>`}
window._f54=window._f54||{du:'',au:'',mb:'',eg:'',st:'',sens:'',q:''};
function filtered(){const f=window._f54;return rows().filter(r=>{if(f.du&&String(r.date)<f.du)return false;if(f.au&&String(r.date)>f.au)return false;if(f.mb&&!N(r.nom).includes(N(f.mb)))return false;
  if(f.eg&&N(r.orig)!==N(f.eg)&&N(r.dest)!==N(f.eg))return false;if(f.st&&r.st!==f.st)return false;if(f.sens&&sensOf(r)!==f.sens)return false;
  if(f.q&&!N([r.ref,r.cref,r.nom,r.orig,r.dest,r.st,r.motif].join(' ')).includes(N(f.q)))return false;return true})}
window.v54F=function(k,v){window._f54[k]=v;renderReg()};
window.v54FReset=function(){window._f54={du:'',au:'',mb:'',eg:'',st:'',sens:'',q:''};const m=G('main');if(m)m.querySelectorAll('.v54f input,.v54f select').forEach(x=>{x.value=''});renderReg();safe(()=>go('transferts'),'reset')};
function tableHTML(R){if(!R.length)return '<p class=mut>Aucun transfert ne correspond aux filtres.</p>';
  return `<div style="overflow:auto"><table class=v54t><thead><tr><th>Réf.</th><th>Date</th><th>Membre</th><th>Origine → Accueil</th><th>Sens</th><th>Statut</th><th>Dernière étape (horodatée)</th><th></th></tr></thead><tbody>${R.map(r=>`<tr>
  <td>${E(r.ref)}${r.cref&&r.cref!==r.ref?'<br><small class=mut>'+E(r.cref)+'</small>':''}</td><td>${E(FR(r.date))}</td><td><b>${E(r.nom)}</b></td><td>${E(r.orig)} → ${E(r.dest)}</td><td>${E(sensOf(r))}</td><td>${badge(r.st)}</td>
  <td>${r.last?`<small>${E(r.last.date?FR(r.last.date):DT(r.last.ts))} ${E(r.last.time||'')}</small><br>${E(String(r.last.txt||'').slice(0,90))}`:'—'}</td>
  <td style="white-space:nowrap"><button type=button onclick="v54Detail('${E(r.key)}')">🔍 Détail</button>${r.c&&canDecide(r.c)&&/Envoyé|attente/.test(r.st)?` <button type=button class=pri onclick="v54Decide('${E(r.c.id)}')">⚖️ Statuer</button>`:''}${r.c?` <button type=button onclick="v54Letter('${E(r.c.id)}')">🖨️</button>`:''}</td></tr>`).join('')}</tbody></table></div>`}
function renderReg(){const t=G('v54tb');if(!t)return;const R=filtered();t.innerHTML=tableHTML(R);const k=G('v54kp');if(k)k.innerHTML=kpiHTML(stats(R));const n=G('v54nt');if(n)n.innerHTML=notifHTML()}
function notifHTML(){const L=myNotifs().slice(0,8),r=readSet();if(!L.length)return '<p class=mut>Aucune notification.</p>';
  return L.map(x=>`<div class="v54n ${r.has(x.id)?'':'new'}">${E(x.i)} ${E(x.txt)} <small class=mut>· ${E(DT(x.ts))}${SUP()&&ROLE()!=='admin'?' · '+E(x.egl):''}</small></div>`).join('')+`<button type=button onclick=v54ReadAll()>Tout marquer comme lu</button>`}
window.v54Detail=function(key){const R=rows().find(r=>r.key===key);if(!R)return alert('Transfert introuvable.');const S=steps(R.d,R.c);
  ov(`<div class=row><h3>🔄 Transfert — ${E(R.nom)}</h3><button onclick=v54Close()>✕</button></div>
  <p>${E(R.orig)} → <b>${E(R.dest)}</b> · Réf. ${E(R.ref)}${R.cref?' / '+E(R.cref):''} · ${badge(R.st)}${R.motif?'<br><small>Motif : '+E(R.motif)+'</small>':''}</p>
  ${R.c&&R.c.eff54?`<p><small>Effectifs actifs : ${R.c.eff54.dest?'accueil '+R.c.eff54.dest.avant+' → '+R.c.eff54.dest.apres:''}${R.c.eff54.origine?' · origine '+R.c.eff54.origine.apres:''}</small></p>`:''}
  <h4>🕘 Historique complet (horodaté)</h4><div class=v54tl>${S.map(s=>`<div><small>${E(s.date?FR(s.date):DT(s.ts))} ${E(s.time||'')}</small><br>${E(s.txt)} <small>— ${E(s.par||'')}</small>${s.note?'<br><small>'+E(s.note)+'</small>':''}</div>`).join('')||'<p class=mut>Aucune étape.</p>'}</div>
  ${R.c?dossierHTML(R.c):'<p class=mut>Le dossier complet sera constitué et transmis à l’activation du transfert.</p>'}
  <div class=row style="margin-top:10px">${R.c&&canDecide(R.c)&&/Envoyé|attente/.test(R.st)?`<button class=pri onclick="v54Decide('${E(R.c.id)}')">⚖️ Statuer</button>`:''}${R.c?`<button onclick="v54Letter('${E(R.c.id)}')">🖨️ Lettre de transfert</button>`:''}${R.c&&R.c.seal54?`<button onclick="v54Verify('${E(R.c.id)}')">🔏 Vérifier l’archive</button>`:''}${R.d&&R.d.st==='Validé'&&(['admin','secretaire'].includes(ROLE())||GL(['secretariat'],'edit'))?`<button class=ok onclick="v54Close();go('secretariat')">▶ Activer depuis le Secrétariat</button>`:''}<button onclick=v54Close()>Fermer</button></div>`)};
window.v54CSV=function(){const R=filtered();const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const L=[['Référence','Courrier','Date','Membre','Église d’origine','Église d’accueil','Sens','Statut','Dernière étape','Horodatage']].concat(R.map(r=>[r.ref,r.cref,r.date,r.nom,r.orig,r.dest,sensOf(r),r.st,r.last?r.last.txt:'',r.last?DT(r.last.ts):'']));
  const b=new Blob(['\ufeff'+L.map(x=>x.map(q).join(';')).join('\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='GEGISS_transferts_'+T0()+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)};
function egOptions(){const s=new Set();rows().forEach(r=>{if(r.orig)s.add(r.orig);if(r.dest)s.add(r.dest)});safe(()=>{(typeof knownEglises==='function'?knownEglises():[]).forEach(e=>s.add(e))},'ke2');return [...s].sort()}
function regMod54(k,label,icon,grp,access){safe(()=>{if(!MODS.some(m=>m[0]===k)){MODS.push([k,label]);if(Array.isArray(ALL)&&!ALL.includes(k))ALL.push(k);const g=GR.find(x=>x[0]===grp)||GR[1];if(g&&!g[1].includes(k))g[1].push(k);IC[k]=icon}},'reg '+k);
  const c=window.can;if(typeof c==='function'&&!c['__v54'+k]){const w=function(m){if(m===k){try{return !!(ME()&&access())}catch(e){return false}}return c.apply(this,arguments)};w['__v54'+k]=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}}
const canReg=()=>SUP()||(['admin','secretaire','pasteur'].includes(ROLE())||GL(['membres'],'edit'))||safe(()=>{const u=ME();return !!(u&&u.actions&&u.actions.secretariat&&u.actions.secretariat.view)},'cr');
regMod54('transferts','Transferts de membres','🔄','Secrétariat',canReg);
/* droits par défaut du module (RBAC dynamique V1.52 : un droit « voir » explicite est requis ; réglable ensuite dans Rôles & Actions) */
function seedRights_transferts(){const d=DB();if(!d||!Array.isArray(d.users))return;let ch=false;const L=d.users.slice();try{if(typeof me!=='undefined'&&me&&!L.includes(me))L.push(me)}catch(e){}
  L.forEach(u=>{if(!u||u.role==='admin')return;try{if(typeof initActions==='function')initActions(u)}catch(e){}u.actions=u.actions||{};u.seed54=u.seed54||{};if(u.seed54.transferts)return;u.seed54.transferts=1;ch=true;if(u.actions.transferts&&(u.actions.transferts.view||u.actions.transferts.add||u.actions.transferts.edit))return;
    const r=(u=>{const s=(u.actions&&u.actions.secretariat)||{};if(u.role==='secretaire')return {view:true,add:true,edit:true};if(u.role==='pasteur')return {view:true,edit:true};if(s.view)return {view:true,add:!!s.add,edit:!!s.edit};return null})(u);if(!r)return;u.actions.transferts=Object.assign({view:false,add:false,edit:false,delete:false},r);u.perms=Array.isArray(u.perms)?u.perms:[];if(r.view&&!u.perms.includes('transferts'))u.perms.push('transferts');ch=true});
  if(ch)SAVE()}
setTimeout(()=>safe(seedRights_transferts,'seed'),700);setInterval(()=>safe(seedRights_transferts,'seedT'),5000);

safe(()=>{const g=GR.find(x=>x[0]==='Secrétariat');if(g){const i=g[1].indexOf('transferts');if(i>0){g[1].splice(i,1);g[1].unshift('transferts')}}},'ord');
V.transferts=function(){const f=window._f54,eg=egOptions();const R=filtered();
  return `<div data-v49free=1><div class=card><div class=row><h3>🔄 Transferts de membres entre églises</h3><div>${(['admin','secretaire'].includes(ROLE())||GL(['membres'],'edit'))||SUP()?'<button class=pri type=button onclick="trfForm()">➕ Nouvelle demande de transfert</button> ':''}<button type=button onclick=v54CSV()>⬇️ Export CSV</button> <button type=button onclick=print()>🖨️ Imprimer</button></div></div>
  <p class=mut>Circuit : Secrétariat (demande) → Pasteur (validation) → Secrétariat (activation, lettre et dossier envoyés) → Église d’accueil (Accepter / Mettre en attente / Refuser). Les effectifs des deux églises sont mis à jour automatiquement.</p>
  <div id=v54kp>${kpiHTML(stats(R))}</div>
  <div class=v54f><div><label>Du</label><input type=date value="${E(f.du)}" onchange="v54F('du',this.value)"></div><div><label>Au</label><input type=date value="${E(f.au)}" onchange="v54F('au',this.value)"></div>
  <div><label>Membre</label><input placeholder="Nom du membre" value="${E(f.mb)}" oninput="v54F('mb',this.value)"></div>
  <div><label>Église</label><select onchange="v54F('eg',this.value)"><option value="">Toutes</option>${eg.map(e=>`<option${N(e)===N(f.eg)?' selected':''}>${E(e)}</option>`).join('')}</select></div>
  <div><label>Statut</label><select onchange="v54F('st',this.value)"><option value="">Tous</option>${ST_ALL.map(s=>`<option${s===f.st?' selected':''}>${E(s)}</option>`).join('')}</select></div>
  <div><label>Sens</label><select onchange="v54F('sens',this.value)"><option value="">Entrants et sortants</option>${['Entrant','Sortant'].map(s=>`<option${s===f.sens?' selected':''}>${s}</option>`).join('')}</select></div>
  <div><label>Recherche</label><input placeholder="Réf., église, motif…" value="${E(f.q)}" oninput="v54F('q',this.value)"></div><div><button type=button onclick=v54FReset()>↺ Réinitialiser</button></div></div>
  <div id=v54tb>${tableHTML(R)}</div></div>
  <div class=card><h3>🔔 Notifications de transfert</h3><div id=v54nt>${notifHTML()}</div></div></div>`};
function rerender(){safe(()=>{const c=CUR();if(c==='transferts')go('transferts');else if(c==='secretariat')go('secretariat')},'rr')}

/* ---------- indicateurs au tableau de bord du Secrétariat ---------- */
safe(()=>{const o=V.secretariat;if(typeof o!=='function'||o.__v54)return;const w=function(){let h=o.apply(this,arguments);if(typeof h!=='string')return h;
  return safe(()=>{const R=rows(),s=stats(R);const an=R.filter(r=>String(r.date).startsWith(String(new Date().getFullYear())));
    return `<div class=card id=v54st data-v49free=1><div class=row><h3>🔄 Transferts de membres — indicateurs</h3><div><button type=button class=pri onclick="go('transferts')">📋 Registre des transferts</button>${(['admin','secretaire'].includes(ROLE())||GL(['membres'],'edit'))||SUP()?' <button type=button onclick="trfForm()">➕ Nouveau transfert</button>':''}</div></div>
    ${kpiHTML(s)}${s.decide?`<p><b>⚖️ ${s.decide} transfert(s) reçu(s) attendent votre décision.</b> <button type=button class=pri onclick="go('transferts')">Statuer</button></p>`:''}<small class=mut>${an.length} transfert(s) cette année · Effectif actif de l’église : ${actifs(EG())}</small></div>`+h},'st')||h};
  w.__v54=1;V.secretariat=w},'wrap Vsec');

/* ---------- recherche rapide dans la correspondance inter-églises ---------- */
function corrSearch(){const main=G('main');if(!main)return;const card=[...main.querySelectorAll('.card')].find(c=>{const h=c.querySelector(':scope>.row>h3,:scope>h3');return h&&/Correspondance inter/i.test(h.textContent)});if(!card||card.querySelector('.v54srch'))return;
  const items=()=>[...card.querySelectorAll(':scope>.card')];const types=new Set();items().forEach(x=>{const s=x.querySelector('small');if(s){const t=s.textContent.split(' — ')[0].trim();if(t)types.add(t)}});
  const bar=document.createElement('div');bar.className='v54srch';bar.setAttribute('data-v49free','1');
  bar.innerHTML=`<input id=v54cq placeholder="🔎 Rechercher : référence, objet, église, membre…"><select id=v54ct><option value="">Tous les types</option>${[...types].sort().map(t=>`<option>${E(t)}</option>`).join('')}</select><select id=v54cs><option value="">Reçus et envoyés</option><option value=r>📥 Reçus</option><option value=e>📤 Envoyés</option></select><small class=mut id=v54cn></small>`;
  const anchor=card.querySelector(':scope>p.mut')||card.querySelector(':scope>.row');anchor.insertAdjacentElement('afterend',bar);
  const run=()=>{const q=N(G('v54cq').value),t=G('v54ct').value,s=G('v54cs').value;let sec='';let n=0;
    [...card.children].forEach(el=>{if(el.tagName==='H4'){sec=/Reçu/.test(el.textContent)?'r':'e';el.style.display=s&&s!==sec?'none':'';return}
      if(!el.classList.contains('card'))return;const tx=N(el.textContent),ty=((el.querySelector('small')||{}).textContent||'').split(' — ')[0].trim();
      const ok=(!q||tx.includes(q))&&(!t||ty===t)&&(!s||s===sec);el.style.display=ok?'':'none';if(ok)n++});G('v54cn').textContent=n+' document(s)'};
  ['input','change'].forEach(e=>bar.addEventListener(e,run));run()}
setInterval(()=>safe(()=>{if(['secretariat','correspondance'].includes(CUR()))corrSearch();hookCorrType()},'csrch'),800);

/* =====================================================================
   2. MENU FINANCE REGROUPÉ
   ===================================================================== */
const FIN=[['budget','💼','Budget & suivi financier'],['finance','💰','Département Finance'],['sorties','💸','Dépenses / Sorties'],['archT','🗄️','Archives trésorerie'],['besoins','🧾','Demandes de besoin'],['tresor','🔐','Trésorerie & dîmes (espace restreint)'],['rapport','📊','Rapports financiers'],['statsFin','📈','Statistiques financières'],['mondeptfin','💶','Finances de mon département']];
const stripIc=s=>String(s||'').replace(/^[^\p{L}\p{N}]+/u,'').trim();
function finGR(){safe(()=>{if(typeof GR==='undefined'||typeof MODS==='undefined')return;let g=GR.find(x=>x[0]==='Finance');if(!g){const i=GR.findIndex(x=>x[0]==='Départements');g=['Finance',[]];GR.splice(i>=0?i+1:2,0,g)}
  const keys=FIN.map(f=>f[0]).filter(k=>MODS.some(m=>m[0]===k));GR.forEach(x=>{if(x!==g)x[1]=x[1].filter(k=>!keys.includes(k))});
  g[1]=[...keys,...g[1].filter(k=>!keys.includes(k))];FIN.forEach(([k,ic,lb])=>{const m=MODS.find(x=>x[0]===k);if(m){m[1]=lb;IC[k]=ic}});
  GR.forEach(x=>{if(x[1].length===0&&x!==g){}})},'finGR')}
finGR();
function finDOM(){const nav=G('nav');if(!nav)return;const det=[...nav.querySelectorAll(':scope > details')].find(d=>((d.querySelector('summary')||{}).textContent||'').trim()==='Finance');if(!det)return;
  let prev=det.querySelector('summary');FIN.forEach(([k,ic,lb])=>{const a=G('n_'+k);if(!a)return;const t=ic+' '+lb;if(a.textContent!==t)a.textContent=t;if(a.parentNode!==det||a.previousElementSibling!==prev)prev.insertAdjacentElement('afterend',a);prev=a});
  [...nav.querySelectorAll(':scope > details')].forEach(d=>{if(d===det)return;const as=[...d.querySelectorAll('a')];if(!as.length)return;d.style.display=as.some(a=>a.style.display!=='none')?'':'none'});
  safe(()=>{const s=G('n_secretariat');if(s&&!s.__v54){s.__v54=1}},'x')}
setInterval(()=>safe(finDOM,'finDOM'),1000);

/* =====================================================================
   3. SOUS-MENUS UNIFORMES (barre d'onglets en tête de page)
   ===================================================================== */
const SUB={Finance:FIN.map(f=>f[0]),Secrétariat:['secretariat','transferts','archives','statsSec','pubcontent']};
const SUBLB={secretariat:['🗂️','Tableau de bord'],transferts:['🔄','Transferts'],archives:['📁','Archives'],statsSec:['📈','Statistiques'],pubcontent:['📣','Site public']};
function cn(k){try{return typeof canNav==='function'?!!canNav(k):!!can(k)}catch(e){return false}}
function subnav(){const k=CUR(),main=G('main');if(!main||!ME())return;const grp=Object.keys(SUB).find(g=>SUB[g].includes(k));const ex=G('v54sub');
  if(!grp){if(ex)ex.remove();return}if(ex&&ex.dataset.k===k&&main.firstElementChild===ex)return;if(ex)ex.remove();
  const L=SUB[grp].filter(x=>(typeof MODS!=='undefined'&&MODS.some(m=>m[0]===x))&&cn(x));if(L.length<2)return;
  const lb=x=>{const f=FIN.find(y=>y[0]===x);if(f)return f[1]+' '+f[2];const s=SUBLB[x];if(s)return s[0]+' '+s[1];return (IC[x]||'')+' '+stripIc(typeof lab==='function'?lab(x):x)};
  const d=document.createElement('div');d.id='v54sub';d.className='v54nav';d.dataset.k=k;d.setAttribute('data-v49free','1');
  d.innerHTML=`<b>${grp==='Finance'?'💰 Finance':'🗂️ Secrétariat'}</b>`+L.map(x=>`<button type=button class="${x===k?'on':''}" onclick="go('${x}')">${E(lb(x))}</button>`).join('');main.insertBefore(d,main.firstChild)}
setInterval(()=>safe(subnav,'subnav'),600);
})();

