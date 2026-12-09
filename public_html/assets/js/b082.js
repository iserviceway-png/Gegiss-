
/* =====================================================================
   GEGISS V1.56 — Ancien Superviseur : consultation complète de son (ses) département(s), en lecture seule
   - module « Supervision du département » : toutes les données rattachées au département
     (fiche, membres, activités, plan d'action, recettes, dépenses, budget, besoins, biens, documents, etc.)
   - aucune action d'ajout / modification / suppression pour l'Ancien Superviseur dans l'application
     (seule la décision sur les demandes de besoin, prévue par le circuit, reste possible)
   - données exclues : comptes et mots de passe, messageries privées, journaux, notes pastorales confidentielles,
     ClerPay (subsides des serviteurs — confidentialité individuelle)
   ===================================================================== */
(function(){'use strict';if(window.__v56sd)return;window.__v56sd=1;
const MOD='supdept';
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('V1.56 supdept '+l,e)}catch(x){}}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const DB=()=>{try{return (typeof db!=='undefined'&&db)||null}catch(e){return null}};
const CUR=()=>{try{return cur}catch(e){return ''}};
const EG=()=>{try{return curEgl()||''}catch(e){return ''}};
const isAdm=()=>{const m=ME();return !!m&&(m.role==='admin'||!!m.sup)};
const frd=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||''));return m?m[3]+'/'+m[2]+'/'+m[1]:String(d==null?'':d)};
/* départements supervisés : rôle « Ancien Superviseur » (champ Département(s)) + fiche Anciennat portant le même nom */
function supOf(u){u=u||ME();if(!u)return[];const L=[];const add=d=>{d=String(d||'').trim();if(d&&!L.some(x=>nz(x)===nz(d)))L.push(d)};
  if(u.role==='ancien_sup')String(u.dept||'').split(',').forEach(add);
  const d=DB();if(d&&Array.isArray(d.anciens))d.anciens.forEach(a=>{if(a&&a.dept&&nz(a.nom)===nz(u.nom)&&(!a.egl||!EG()||nz(a.egl)===nz(EG())))add(a.dept)});
  return L}
window.v56SupDepts=supOf;
const isSupU=()=>{const u=ME();return !!u&&!isAdm()&&supOf(u).length>0};
const okMod=()=>!!ME()&&(isAdm()||isSupU());
/* ---------- inscription du module et règle d'accès (la plus externe) ---------- */
function reg(){safe(()=>{if(!MODS.some(m=>m[0]===MOD))MODS.push([MOD,'Supervision du département']);if(Array.isArray(ALL)&&!ALL.includes(MOD))ALL.push(MOD);IC[MOD]='👁️';
  const g=GR.find(x=>/D[ée]partement|[ÉE]glise/.test(x[0]))||GR[1];if(g&&!GR.some(x=>x[1].includes(MOD)))g[1].push(MOD)},'reg')}
reg();setInterval(()=>safe(reg,'regT'),5000);
let myCan=null;
function installCan(){const c=window.can;if(typeof c!=='function'||c===myCan)return;const w=function(m){if(m===MOD)return okMod();return c.apply(this,arguments)};Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});myCan=w;window.can=w}
installCan();setInterval(()=>safe(installCan,'can'),1000);
/* ---------- recherche des données du département ---------- */
const EXCL=/^(users|archusers|chat|privatechat|fchat|fedgroupmsgs|logs|logarch|audit|trash|jatrash|cardauth|qrkey|ucodevices|pastoral|calls|mbnotif|roles|deptrights|clerpay|set|ro|rc|eg|rev|secalerts|ancmsgs|affect|statutdemandes)$/;
const FKEYS=['dept','departement','bdept','dep','deptNom','department','dpt'];
const SENS=/(^|_)(pw|pwd|pass|password|mdp|hash|salt|pin|token|otp|secret|sig|signature|photo|img|image|avatar|file|data|b64|blob|qr)($|_)|password|motdepasse/i;
const LAB={membres:'Membres',acts:'Activités',entrees:'Recettes',sorties:'Dépenses',besoins:'Demandes de besoin',biens:'Biens & inventaire',archivesBiens:'Archives des biens',docs:'Documents',budget:'Budget',plansFed:'Plans d’action (fédération)',planFed:'Plan d’action',camp:'Campagnes',depCompte:'Compte du département',ev:'Événements',events:'Événements',corr:'Correspondance',courrier:'Courrier',chorale:'Chorale',chorFin:'Finances de chorale',jaClubs:'Clubs J.A.',gcultes:'Cultes',cultes:'Cultes',gcv:'Groupes de croissance',minperso:'Ministère personnel',tal:'Talents',comite:'Comité',transferts:'Transferts',bapteme:'Baptêmes',visiteurs:'Visiteurs',vis:'Visites',numeros:'Annuaire',contact:'Contacts',musCal:'Calendrier musique',progSem:'Programme',anciens:'Anciennat','ecole.classes':'Classes EDS','ecole.contributions':'Contributions EDS','ecole.visiteurs':'Visiteurs EDS','ecole.rapportsClasses':'Rapports de classes EDS','developpement.activites':'Activités de développement','developpement.archives':'Archives développement'};
const PREF=['nom','titre','libelle','objet','motif','ref','date','dateDebut','debut','fin','lieu','montant','devise','statut','st','type','resp','tel','sexe','fonction','qte','etat','valeur','categorie','description','desc','note','par'];
const FL={nom:'Nom',titre:'Titre',libelle:'Libellé',objet:'Objet',motif:'Motif',ref:'Référence',date:'Date',dateDebut:'Début',debut:'Début',fin:'Fin',lieu:'Lieu',montant:'Montant',devise:'Devise',statut:'Statut',st:'Statut',type:'Type',resp:'Responsable',tel:'Téléphone',sexe:'Sexe',fonction:'Fonction',qte:'Quantité',etat:'État',valeur:'Valeur',categorie:'Catégorie',description:'Description',desc:'Description',note:'Note',par:'Par',egl:'Église',dept:'Département',bdept:'Département',departement:'Département'};
const mine=r=>{const e=r&&(r.egl||r.eglise);return !e||!EG()||nz(e)===nz(EG())};
function hit(r,D){if(!r||typeof r!=='object')return false;const dn=nz(D);
  for(const k of FKEYS){const v=r[k];if(typeof v==='string'&&v&&v.split(',').some(x=>nz(x)===dn))return true}
  for(const k of ['depts','departements']){const v=r[k];if(Array.isArray(v)&&v.some(x=>nz(typeof x==='string'?x:(x&&(x.nom||x.dept)))===dn))return true}
  return false}
function collect(D){const d=DB();const out=[];if(!d)return out;
  const scan=(path,arr)=>{if(!Array.isArray(arr)||!arr.length)return;const L=arr.filter(r=>r&&typeof r==='object'&&!Array.isArray(r)&&mine(r)&&hit(r,D));if(L.length)out.push({path,label:LAB[path]||path.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()),rows:L})};
  Object.keys(d).forEach(k=>{if(EXCL.test(nz(k))||/clerpay|^v\d|^_/i.test(k))return;const v=d[k];
    if(k==='depts')return;
    if(Array.isArray(v))scan(k,v);else if(v&&typeof v==='object')Object.keys(v).forEach(s=>{if(Array.isArray(v[s])&&!EXCL.test(nz(s)))scan(k+'.'+s,v[s])})});
  const ord=['membres','acts','planFed','plansFed','entrees','sorties','budget','depCompte','besoins','biens','docs'];
  out.sort((a,b)=>{const x=ord.indexOf(a.path),y=ord.indexOf(b.path);return (x<0?99:x)-(y<0?99:y)||a.label.localeCompare(b.label)});return out}
const scal=v=>v!=null&&typeof v!=='object'&&typeof v!=='function';
const show=(k,v)=>{if(typeof v==='boolean')return v?'Oui':'Non';let s=String(v);if(/date|debut|fin|^d$/i.test(k)&&/^\d{4}-\d{2}-\d{2}/.test(s))s=frd(s);if(/montant|valeur|prix|total/i.test(k)&&!isNaN(+v)&&s!=='')s=Number(+v).toLocaleString('fr-FR',{maximumFractionDigits:2});return s.length>140?s.slice(0,140)+'…':s};
function cols(rows){const cnt={};rows.forEach(r=>Object.keys(r).forEach(k=>{if(scal(r[k])&&String(r[k]).length&&!SENS.test(k)&&!/^(id|egl|eglise|ts|uid|_.*)$/.test(k)&&!FKEYS.includes(k))cnt[k]=(cnt[k]||0)+1}));
  const ks=Object.keys(cnt).sort((a,b)=>{const x=PREF.indexOf(a),y=PREF.indexOf(b);return (x<0?99:x)-(y<0?99:y)||cnt[b]-cnt[a]});return ks.slice(0,6)}
const lab=k=>FL[k]||k.replace(/([A-Z])/g,' $1').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
/* ---------- page ---------- */
const ST=window.__v56sdst=window.__v56sdst||{d:'',q:'',sec:''};
function deptList(){const u=ME();if(isAdm()){const d=DB();const L=[];((d&&d.depts)||[]).filter(mine).forEach(x=>{if(x&&x.nom&&!L.some(y=>nz(y)===nz(x.nom)))L.push(x.nom)});(window.DEPS_CAT||[]).forEach(x=>{const n=x&&x[2];if(n&&!L.some(y=>nz(y)===nz(n)))L.push(n)});return L.sort((a,b)=>a.localeCompare(b))}return supOf(u)}
function page(){const DL=deptList();
  if(!DL.length)return `<div class=card><h3>👁️ Supervision du département</h3><p class=mut>Aucun département ne vous est assigné en supervision. L’administrateur l’indique dans votre compte (rôle « Ancien Superviseur », champ Département(s) supervisé(s)) ou dans l’Anciennat.</p></div>`;
  if(!DL.some(x=>x===ST.d))ST.d=DL[0];const D=ST.d;const d=DB();
  const rec=((d&&d.depts)||[]).find(x=>x&&mine(x)&&nz(x.nom)===nz(D));
  const C=collect(D);const q=nz(ST.q);
  const tot=C.reduce((a,c)=>a+c.rows.length,0);
  const fin=k=>{const c=C.find(x=>x.path===k);if(!c)return {};const S={};c.rows.forEach(r=>{const dv=r.devise||r.dev||'';S[dv]=(S[dv]||0)+(+r.montant||0)});return S};
  const ft=S=>Object.keys(S).length?Object.keys(S).map(k=>Number(S[k]).toLocaleString('fr-FR',{maximumFractionDigits:2})+(k?' '+E(k):'')).join(' · '):'0';
  const kp=(t,v)=>`<div class=v56k><small>${t}</small><b>${v}</b></div>`;
  const nOf=k=>{const c=C.find(x=>x.path===k);return c?c.rows.length:0};
  const secs=C.map(c=>{let rows=c.rows;if(q)rows=rows.filter(r=>nz(Object.keys(r).filter(k=>scal(r[k])&&!SENS.test(k)).map(k=>r[k]).join(' ')).includes(q));
    if(ST.sec&&ST.sec!==c.path)return '';const K=cols(c.rows);
    return `<div class=card><h4 style="margin:0 0 6px">${E(c.label)} <small class=mut>(${rows.length}${q?' / '+c.rows.length:''})</small></h4>${rows.length?`<div class=tw style="overflow:auto"><table class=v56t><tr>${K.map(k=>`<th>${E(lab(k))}</th>`).join('')}<th></th></tr>${rows.slice(0,300).map(r=>`<tr>${K.map(k=>`<td>${E(scal(r[k])?show(k,r[k]):'')}</td>`).join('')}<td><button type=button class=v56ro data-v56ok=1 onclick="v56SdView('${E(c.path)}','${E(String(r.id||c.rows.indexOf(r)))}')">Détails</button></td></tr>`).join('')}</table></div>${rows.length>300?'<p class=mut><small>300 premières lignes affichées — affinez la recherche.</small></p>':''}`:'<p class=mut style="margin:0">Aucun élément correspondant.</p>'}</div>`}).join('');
  return `<div data-v49free=1><div class=card><div class=row style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">👁️ Supervision du département — ${E(D)}</h3><span class=tag style="background:#2a6fb0;color:#fff">🔒 Lecture seule</span></div>
  <p class=mut style="margin:6px 0">Toutes les données rattachées au département ${isAdm()?'(aperçu administrateur)':'que vous supervisez'} : consultation uniquement, aucune modification possible. Les subsides des serviteurs (ClerPay), les comptes utilisateurs, les messageries privées et les notes pastorales confidentielles ne sont jamais affichés.</p>
  <div class=v30r style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">
  ${DL.length>1?`<div style="flex:1 1 180px"><label>Département</label><select data-v56ok=1 onchange="v56SdSet('d',this.value)">${DL.map(x=>`<option ${x===D?'selected':''}>${E(x)}</option>`).join('')}</select></div>`:''}
  <div style="flex:1 1 180px"><label>Rubrique</label><select data-v56ok=1 onchange="v56SdSet('sec',this.value)"><option value="">Toutes (${C.length})</option>${C.map(c=>`<option value="${E(c.path)}" ${ST.sec===c.path?'selected':''}>${E(c.label)} (${c.rows.length})</option>`).join('')}</select></div>
  <div style="flex:2 1 220px"><label>Rechercher</label><input id=v56sdq data-v56ok=1 type=search value="${E(ST.q)}" placeholder="Nom, motif, référence…" onkeydown="if(event.key==='Enter')v56SdSet('q',this.value)"></div>
  <div><button type=button data-v56ok=1 onclick="v56SdSet('q',(document.getElementById('v56sdq')||{}).value||'')">🔍 Filtrer</button> <button type=button data-v56ok=1 onclick="v56SdPrint()">🖨️ Imprimer</button></div></div></div>
  <div class=card><h4 style="margin:0 0 6px">🏛️ Fiche du département</h4><p style="margin:0">Responsable : <b>${E((rec&&rec.resp)||'non désigné')}</b>${rec&&rec.adj?' · Adjoint : <b>'+E(rec.adj)+'</b>':''}${rec&&rec.desc?'<br><small class=mut>'+E(rec.desc)+'</small>':''}</p>
  <div class=v56kg>${kp('Membres',nOf('membres'))}${kp('Activités',nOf('acts'))}${kp('Recettes',ft(fin('entrees')))}${kp('Dépenses',ft(fin('sorties')))}${kp('Demandes de besoin',nOf('besoins'))}${kp('Éléments au total',tot)}</div></div>
  ${secs||'<div class=card><p class=mut>Aucune donnée rattachée à ce département pour le moment.</p></div>'}</div>`}
V[MOD]=function(){if(!okMod())return '<div class=card><p>Accès réservé à l’Ancien Superviseur du département.</p></div>';return safe(page,'page')||'<div class=card><p class=mut>Erreur d’affichage.</p></div>'};
window.v56SdSet=(k,v)=>{ST[k]=v;if(k==='d'){ST.sec='';ST.q=''}go(MOD)};
window.v56SdView=function(path,id){if(!okMod())return;const DL=deptList();if(!DL.some(x=>x===ST.d))return;const c=collect(ST.d).find(x=>x.path===path);if(!c)return;const r=c.rows.find(x=>String(x.id)===id)||c.rows[+id];if(!r)return;
  const rows=Object.keys(r).filter(k=>scal(r[k])&&String(r[k]).length&&!SENS.test(k)&&!/^(id|uid|ts|_.*)$/.test(k)).map(k=>`<tr><th style="text-align:left;width:38%">${E(lab(k))}</th><td>${E(show(k,r[k]))}</td></tr>`).join('');
  const sub=Object.keys(r).filter(k=>Array.isArray(r[k])&&r[k].length&&!SENS.test(k)).map(k=>`<tr><th style="text-align:left">${E(lab(k))}</th><td>${r[k].length} élément(s)</td></tr>`).join('');
  const o=G('v56sdm');if(o)o.remove();const b=document.createElement('div');b.id='v56sdm';b.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';
  b.innerHTML=`<div class=card style="width:min(560px,100%);max-height:90vh;overflow:auto;background:var(--card,#fff);color:var(--ink,#16252f)"><div class=row style="justify-content:space-between"><h3 style="margin:0">${E(c.label)} — détails</h3><button type=button data-v56ok=1 onclick="document.getElementById('v56sdm').remove()">Fermer ✕</button></div><p class=mut style="margin:4px 0 8px"><small>🔒 Lecture seule</small></p><table class=v56t>${rows}${sub}</table></div>`;
  b.addEventListener('click',e=>{if(e.target===b)b.remove()});document.body.appendChild(b)};
window.v56SdPrint=function(){if(!okMod())return;const m=G('main');if(!m)return;const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pour imprimer.');
  const h=m.cloneNode(true);h.querySelectorAll('button,select,input,label').forEach(x=>x.remove());
  w.document.write(`<html><head><meta charset=utf-8><title>Supervision — ${E(ST.d)}</title><style>body{font-family:system-ui,sans-serif;padding:16px;color:#16252f}table{border-collapse:collapse;width:100%;margin-bottom:10px}th,td{border:1px solid #999;padding:5px;font-size:12px;text-align:left;vertical-align:top}.card{margin-bottom:12px}.v56kg{display:flex;gap:8px;flex-wrap:wrap}.v56k{border:1px solid #bbb;padding:6px 10px;border-radius:6px}.v56k small{display:block;color:#555}.tag{border:1px solid #2a6fb0;padding:2px 6px;border-radius:4px}</style></head><body>${h.innerHTML}<p style="font-size:11px;color:#555">Imprimé le ${new Date().toLocaleString('fr-FR')} par ${E((ME()||{}).nom||'')} — document en lecture seule.</p></body></html>`);w.document.close();setTimeout(()=>{try{w.print()}catch(e){}},300)};
const css=document.createElement('style');css.textContent=`.v56t{width:100%;border-collapse:collapse}.v56t td,.v56t th{padding:5px 7px;border-bottom:1px solid var(--bd,#e3e8ec);text-align:left;vertical-align:top;font-size:13.5px}
.v56kg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:8px}.v56k{border:1px solid var(--bd,#e3e8ec);border-radius:10px;padding:8px 10px}.v56k small{display:block;color:var(--mut,#6b7a86)}.v56k b{font-size:17px}
#v56robar{background:#eaf2fb;color:#1d4f80;border:1px solid #b9d3ee;border-radius:10px;padding:7px 12px;margin:0 0 10px;font-size:13.5px}
body.v56ro #main [data-v56rh]{display:none!important}`;document.head.appendChild(css);
/* ---------- lecture seule dans toute l'application pour l'Ancien Superviseur ---------- */
const FREE=['accueil','besoins',MOD,'profil','contact','mapaie','numeros','calendrier','enseign'];
const RXT=/(➕|＋|✏️|✎|🗑|❌|💾|Ajouter|Modifier|Supprimer|Enregistrer|Nouveau|Nouvelle|Créer|Importer|Archiver|Clôturer|Effacer|Retirer|Éditer|Publier|Affecter|Transférer|Désigner)/i;
const RXO=/(del|delete|suppr|remove|save|sauv|add|ajout|edit|modif|frm|new|nouv|create|import|archiv|clot|publish)[A-Za-z0-9_]*\s*\(/i;
function roOn(){const u=ME();return !!u&&u.role==='ancien_sup'&&!isAdm()}
function roApply(){const on=roOn();document.body.classList.toggle('v56ro',on);if(!on)return;const c=CUR();const m=G('main');if(!m)return;
  if(FREE.includes(c)){const b=G('v56robar');if(b)b.remove();return}
  m.querySelectorAll('button,a,input[type=button],input[type=submit],[onclick]').forEach(el=>{if(el.dataset.v56rh||el.dataset.v56ok||el.closest('[data-v56ok]'))return;
    const t=(el.textContent||el.value||'')+' '+(el.title||''),o=el.getAttribute('onclick')||'';
    if(/go\(\s*['"]\w+['"]\s*\)\s*;?\s*$/.test(o)&&!RXT.test(t))return;
    if(RXT.test(t)||RXO.test(o))el.dataset.v56rh=1});
  /* tableaux comportant une colonne « Département » : seules les lignes de ses départements restent visibles */
  const mineD=supOf(ME()).map(nz);
  m.querySelectorAll('table').forEach(tb=>{const hr=tb.querySelector('tr');if(!hr)return;const hs=[...hr.children];const ix=hs.findIndex(h=>/^d[ée]partement$/i.test((h.textContent||'').trim()));if(ix<0)return;
    [...tb.querySelectorAll('tr')].slice(1).forEach(tr=>{const c=tr.children[ix];if(!c)return;const v=(c.textContent||'').split(',').map(nz).filter(Boolean);if(!v.some(x=>mineD.includes(x)))tr.dataset.v56rh=1})});
  if(!G('v56robar')){const b=document.createElement('div');b.id='v56robar';b.textContent='🔒 Ancien Superviseur : consultation en lecture seule. Pour la vue complète de votre département, ouvrez « Supervision du département ».';m.prepend(b)}}
let rT=0;new MutationObserver(()=>{if(!roOn())return;clearTimeout(rT);rT=setTimeout(()=>safe(roApply,'ro'),60)}).observe(document.documentElement,{childList:true,subtree:true});
setInterval(()=>safe(roApply,'roT'),1500);
/* double sécurité : un clic sur une commande d'écriture est refusé pour ce rôle (hors pages libres) */
document.addEventListener('click',e=>{if(!roOn()||FREE.includes(CUR()))return;const el=e.target&&e.target.closest&&e.target.closest('#main button,#main a,#main [onclick],#main input[type=button],#main input[type=submit]');if(!el||el.dataset.v56ok||el.closest('[data-v56ok]'))return;
  const t=(el.textContent||el.value||'')+' '+(el.title||''),o=el.getAttribute('onclick')||'';if(/go\(\s*['"]\w+['"]\s*\)\s*;?\s*$/.test(o)&&!RXT.test(t))return;
  if(RXT.test(t)||RXO.test(o)){e.preventDefault();e.stopImmediatePropagation();alert('🔒 Lecture seule : l’Ancien Superviseur peut consulter mais pas modifier.')}},true);
document.addEventListener('submit',e=>{if(roOn()&&!FREE.includes(CUR())&&e.target&&e.target.closest&&e.target.closest('#main')){e.preventDefault();e.stopImmediatePropagation()}},true);
/* lien depuis l'espace Ancien Superviseur de l'accueil */
const va=V.accueil;if(typeof va==='function'&&!va.__v56sd){const w=function(){let h=va.apply(this,arguments);try{if(typeof h==='string'&&isSupU())h=h.replace(/(<div class=card id=v41sup>[\s\S]*?<div class=row style="flex-wrap:wrap;gap:6px">)/,`$1<button type=button class=pri onclick="go('${MOD}')">👁️ Supervision complète (lecture seule)</button>`)}catch(e){}return h};Object.keys(va).forEach(x=>{try{w[x]=va[x]}catch(e){}});w.__v56sd=1;V.accueil=w}
})();
