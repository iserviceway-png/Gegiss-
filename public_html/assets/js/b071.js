
/* GEGISS V1.49 — bloc ajouté après la V1.48 (aucune fonction existante supprimée : les éléments retirés de l'écran
   sont masqués / redirigés, les données restent intactes).
   1. Accueil & navigation : module « Message d'accueil » retiré, tableau de bord épuré, « Mon espace personnel »
      déplacé dans un accès secondaire (bouton « 👤 Mon espace » de l'en-tête), bouton « Espace Admin » retiré de
      l'environnement connecté (il reste uniquement sur l'écran « Connecte-moi à »).
   2. Carte membre : en-tête « Mission Évangélique des Adventistes du 7ème Jour » / « Église Locale de … ».
   3. Gestion des biens : déplacée du menu Secrétariat vers le menu Départements.
   4. Droits : tout module du Menu général est géré dans Rôles & Actions ; Consulter / Ajouter / Modifier /
      Supprimer s'appliquent immédiatement (menu, boutons, clics, re-rendu automatique).
   5. Analyse comparative des cultes : anciens vs nouveaux côte à côte, points forts, évolutions, tendances,
      recommandations concrètes.
   6. Programme de la semaine : présentation « cahier / livre ancien ».
   7. Enseignements : formulaire « Vos impressions » vers l'administration, « Dévotion Matinale »,
      import & publication PDF / Image / PowerPoint dans Hymnes, Prédications, Séminaires, Élections,
      Histoire de l'Église Adventiste, Santé. */
(function(){'use strict';
if(window.__v49)return;window.__v49=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v49 '+l,e)}catch(x){}}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const CUR=()=>{try{return typeof cur!=='undefined'?cur:''}catch(e){return ''}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{return save()}catch(e){return false}};
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const EG=()=>{try{return curEgl()||''}catch(e){return (db.eg&&db.eg.nom)||''}};
const isAdm=()=>{const u=ME();return !!(u&&u.role==='admin')};
const T0=()=>new Date().toISOString().slice(0,10);
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const TOAST=(i,t,b)=>{try{toast(i,t,b||'',()=>{})}catch(e){try{alert(t+(b?'\n'+b:''))}catch(x){}}};
const nid=()=>{try{return uid()}catch(e){return 'v49'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}};

/* =============================== STYLE =============================== */
safe(()=>{if(G('v49css'))return;const s=document.createElement('style');s.id='v49css';s.textContent=`
#root>header:not(.admh) [onclick^="adminSpaceUI"],#nav [onclick^="adminSpaceUI"],#main [onclick^="adminSpaceUI"]{display:none!important}
#main #v26me,#main #v24new,#main .v49hid{display:none!important}
#main #v21trk>p,#main .v21trk>p{display:none}
#main .v21trk .v49mini{display:flex;flex-wrap:wrap;gap:6px}
#v49pbtn{white-space:nowrap}
.v49ov{position:fixed;inset:0;background:rgba(10,20,30,.55);z-index:9998;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 10px}
.v49ov>.v49box{background:var(--card,#fff);color:inherit;border-radius:14px;max-width:640px;width:100%;padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3)}
.v49box h3{margin:0 0 6px}.v49box h4{margin:12px 0 4px}
.v49r{padding:5px 0;border-bottom:1px solid rgba(0,0,0,.07);font-size:.93em}
.v49id{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:.95em}
.v49id b{opacity:.75;font-weight:600}
.v49err{color:#b3372f;font-size:.9em;min-height:1em}
.c85t.v49t small{text-transform:none!important;letter-spacing:.01em!important;font-size:6.1pt!important;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c85t.v49t b{font-size:9pt!important}
#gcard .v49gh{font-weight:700;line-height:1.25}#gcard .v49gh small{display:block;font-weight:600;font-size:12px;opacity:.85}
/* ---- 5. analyse ---- */
.v49ana table{width:100%;border-collapse:collapse}.v49ana th,.v49ana td{border-bottom:1px solid rgba(0,0,0,.08);padding:6px 7px;text-align:left;vertical-align:top}
.v49ana th{background:rgba(30,58,95,.07)}.v49up{color:#1e7d3a;font-weight:700}.v49dn{color:#b3372f;font-weight:700}.v49eq{opacity:.7}
.v49cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}
.v49col{border:1px solid rgba(0,0,0,.1);border-radius:10px;padding:8px 10px}
.v49bar{height:7px;border-radius:4px;background:rgba(0,0,0,.08);overflow:hidden;margin-top:3px}.v49bar i{display:block;height:100%;background:var(--acc,#c8962e)}
.v49bar.b i{background:var(--pri,#1e3a5f)}
.v49reco li{margin:4px 0}.v49tag{display:inline-block;font-size:.78em;padding:1px 7px;border-radius:9px;background:rgba(30,58,95,.1);margin-left:4px}
/* ---- 6. cahier / livre ancien ---- */
.v49book .card,#pcBox{position:relative;background-color:#f4e9cf;
 background-image:radial-gradient(ellipse at 15% 10%,rgba(255,255,255,.55),transparent 55%),radial-gradient(ellipse at 85% 90%,rgba(150,110,50,.16),transparent 60%),repeating-linear-gradient(to bottom,transparent 0,transparent 27px,rgba(120,90,40,.17) 27px,rgba(120,90,40,.17) 28px);
 border:1px solid #d6c08f;box-shadow:inset 0 0 36px rgba(140,100,40,.18),0 3px 12px rgba(80,55,20,.15);color:#33281a;padding-left:58px!important;border-radius:6px 12px 12px 6px}
.v49book .card::before,#pcBox::before{content:"";position:absolute;top:0;bottom:0;left:40px;border-left:2px solid rgba(178,60,50,.45)}
.v49book .card::after{content:"";position:absolute;top:0;bottom:0;left:0;width:14px;background:linear-gradient(to right,rgba(90,60,25,.22),transparent);border-radius:6px 0 0 6px}
.v49book .card h3,#pcBox h3,#pcBox h4{font-family:"Segoe UI",Inter,system-ui,-apple-system,Roboto,Arial,sans-serif;font-weight:700;letter-spacing:.02em;color:#4a3412;border-bottom:1px solid rgba(120,90,40,.35);padding-bottom:4px}
.v49book .card p,#pcBox p,#pcBox div{font-family:"Segoe UI",Inter,system-ui,-apple-system,Roboto,Arial,sans-serif;line-height:28px;font-size:15px}
.v49book .card .mut,.v49book .card small{color:#6d5a3a!important}
.v49book .card button{background:#fffaf0;border-color:#c9b07a;color:#4a3412}
.v49book .card button.pri{background:#5b4218;color:#fff8e6;border-color:#5b4218}
html.dark .v49book .card,body.dark .v49book .card{color:#33281a}
/* ---- 7. médias ---- */
.v49pf{margin-top:8px;border-top:1px dashed rgba(0,0,0,.18);padding-top:6px}
.v49pf .v49fl{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}
.v49pf .v49fi{border:1px solid rgba(0,0,0,.12);border-radius:10px;padding:6px 8px;background:rgba(255,255,255,.65);max-width:230px;font-size:.88em}
.v49pf .v49fi img{max-width:210px;max-height:140px;display:block;border-radius:6px;margin-bottom:4px;cursor:zoom-in}
.v49pf .v49fi b{display:block;word-break:break-word}
.v49imp textarea{width:100%;box-sizing:border-box}
.v49imp{grid-column:1/-1;width:auto;max-width:none;text-align:left;display:block}.v49imp h3{text-align:left}
.v49hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}`;document.head.appendChild(s)},'css');

/* ================== 1. ACCUEIL & NAVIGATION ================== */
/* 1a. (V1.52) Le module « Message d’accueil » est supprimé du code source. */
function wrapCan(){const c=window.can;if(typeof c!=='function'||c.__v49)return;
  const w=function(k){return v49can.call(this,c,k,arguments)};
  Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});w.__v49=1;window.can=w}

/* 1b. Tableau de bord épuré */
function tidyHome(){if(CUR()!=='accueil')return;const m=G('main');if(!m)return;
  m.querySelectorAll(':scope > .card').forEach(c=>{if(c.dataset.v49)return;c.dataset.v49=1;const h=(c.querySelector('h3,h4,b')||{}).textContent||'';
    if(/Connectés maintenant/i.test(h)||/^\s*Connectés maintenant/i.test(c.textContent||''))c.classList.add('v49hid')});
  const t=m.querySelector('.v21trk');if(t&&!t.dataset.v49){t.dataset.v49=1}}
/* 1c. « Mon espace personnel » → accès secondaire « 👤 Mon espace » dans l'en-tête */
function headerBtn(){const h=document.querySelector('#root>header:not(.admh)');if(!h||!ME()||G('v49pbtn'))return;
  const out=[...h.querySelectorAll('button')].find(b=>/out\(\)/.test(b.getAttribute('onclick')||''));
  const b=document.createElement('button');b.id='v49pbtn';b.type='button';b.title='Mon espace personnel (profil, notifications, historique, mot de passe)';b.innerHTML='👤<span class=lt> Mon espace</span>';b.onclick=()=>window.v49Profile();
  if(out)out.insertAdjacentElement('beforebegin',b);else h.appendChild(b)}
function closeOv(id){const o=G(id);if(o)o.remove()}
window.v49Close=closeOv;
function ov(id,html){closeOv(id);const d=document.createElement('div');d.className='v49ov';d.id=id;d.innerHTML=`<div class=v49box>${html}</div>`;
  d.addEventListener('click',e=>{if(e.target===d)d.remove()});document.body.appendChild(d);return d}
let pwFails=0;
window.v49Profile=function(){const u=ME();if(!u)return;
  let rl=u.role;try{rl=roleLabel(u.role)}catch(e){}
  const logs=(db.logs||[]).filter(l=>l&&l.u===u.nom).slice(-8).reverse();
  let acts=[];try{acts=(typeof own==='function'?own(db.acts||[]):(db.acts||[])).filter(a=>String(a.date||'')>=T0()).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,5)}catch(e){}
  let un=0;try{un=typeof unreadN==='function'?unreadN():0}catch(e){}
  ov('v49prof',`<div class=row style="justify-content:space-between;align-items:center"><h3>👤 Mon espace personnel</h3><button type=button onclick="v49Close('v49prof')">✕</button></div>
   <div class=v49id><b>Nom</b><span>${E(u.nom)}</span><b>Rôle</b><span>${E(rl)}</span><b>Église</b><span>${E(u.eglise||EG()||'—')}</span>${u.dept?`<b>Département</b><span>${E(u.dept)}</span>`:''}<b>Identifiant</b><span>${E(u.login||'—')}</span></div>
   <h4>🔔 Mes notifications</h4><div class=v49r>${un?`💬 ${un} message(s) non lu(s) — <a style="cursor:pointer;text-decoration:underline" onclick="v49Close('v49prof');go('contact')">ouvrir la messagerie</a>`:'Aucune notification personnelle.'}</div>
   <button type=button style="margin-top:6px" onclick="v49Close('v49prof');try{bellOpen()}catch(e){}">🔔 Ouvrir mes notifications</button>
   <h4>⚡ Mes prochaines activités</h4>${acts.length?acts.map(a=>`<div class=v49r>📅 ${E(frd(a.date))} — ${E(a.titre||a.nom||a.type||'Activité')}</div>`).join(''):'<div class=v49r>Aucune activité à venir.</div>'}
   <h4>🕘 Mon historique</h4>${logs.length?logs.map(l=>`<div class=v49r><small class=mut>${E(l.t||'')}</small><br>${E(l.a||'')}</div>`).join(''):'<div class=v49r>Aucune action enregistrée.</div>'}
   <h4>🔐 Changer mon mot de passe</h4>
   <label>Mot de passe actuel</label><input id=v49p0 type=password autocomplete=current-password maxlength=128>
   <label>Nouveau mot de passe (10 caractères minimum, avec majuscule, minuscule et chiffre)</label><input id=v49p1 type=password autocomplete=new-password maxlength=128>
   <label>Confirmer</label><input id=v49p2 type=password autocomplete=new-password maxlength=128>
   <div id=v49perr class=v49err></div><div class=row><button class=pri type=button onclick="v49PwSave()">Enregistrer le mot de passe</button></div>`)};
window.v49PwSave=function(){const u=ME();if(!u)return;const ref=(db.users||[]).find(x=>x.id===u.id)||u;
  const a=(G('v49p0')||{}).value||'',b=(G('v49p1')||{}).value||'',c=(G('v49p2')||{}).value||'',err=t=>{const e=G('v49perr');if(e)e.textContent=t};
  if(!a||!b)return err('Renseignez le mot de passe actuel et le nouveau.');
  let ok=false;try{ok=!!pwOK(ref,a)}catch(e){}
  if(!ok){pwFails++;LOG('Sécurité : échec de vérification du mot de passe actuel (Mon espace) '+pwFails+'/5');
    if(pwFails>=5){LOG('Sécurité : session fermée après 5 échecs de mot de passe (Mon espace)');SAVE();closeOv('v49prof');try{out()}catch(e){}return}
    return err('Mot de passe actuel incorrect ('+pwFails+'/5).')}
  if(b.length<10||!/[A-Z]/.test(b)||!/[a-z]/.test(b)||!/\d/.test(b))return err('Le nouveau mot de passe doit contenir au moins 10 caractères, une majuscule, une minuscule et un chiffre.');
  if(b!==c)return err('Les deux nouveaux mots de passe ne correspondent pas.');
  if(b===a)return err('Le nouveau mot de passe doit être différent de l’actuel.');
  if(N(b).includes(N(ref.login||'§§'))||(ref.nom&&N(b).includes(N(String(ref.nom).split(' ')[0]))))return err('Le mot de passe ne doit pas contenir votre identifiant ni votre nom.');
  if(['admin123','Super@2026','Password123','Azerty12345'].includes(b))return err('Mot de passe trop courant.');
  try{ref.pw=pwNew(ref,b)}catch(e){return err('Échec du hachage.')}delete ref.mustChange;if(u!==ref){u.pw=ref.pw;delete u.mustChange}
  pwFails=0;LOG('Mot de passe modifié par l’utilisateur (Mon espace)');SAVE();closeOv('v49prof');TOAST('✅','Mot de passe enregistré','Haché (PBKDF2 salé) et enregistré.')};

/* ================== 2. CARTE MEMBRE : en-tête ================== */
const CARD_L1='Mission Évangélique des Adventistes du 7ème Jour';
function cardFix(html){return String(html||'').replace(/<div class=c85t><small>Carte de membre<\/small><b>([\s\S]*?)<\/b><\/div>/g,(m,b)=>{const n=(!b||b==='Église')?E((db.eg&&db.eg.nom)||''):b;
  return `<div class="c85t v49t"><small>${CARD_L1}</small><b>Église Locale de ${n}</b></div>`})}
const V49CARD='.c85t.v49t small{display:block;text-transform:none;letter-spacing:.01em;font-size:6.1pt;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.95}.c85t.v49t b{display:block;font:700 9pt Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';
safe(()=>{const o=window.v17CardHTML;if(typeof o!=='function'||o.__v49)return;const w=function(){return cardFix(o.apply(this,arguments))};w.__v49=1;window.v17CardHTML=w},'cardHTML');
function cardPrint(html,title){const base=((G('v21cardcss')||{}).textContent||'');const w=window.open('','_blank');
  if(!w){alert('Le navigateur a bloqué l’ouverture de la fenêtre d’impression. Autorisez les fenêtres pop-up pour ce site puis réessayez.');return false}
  w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>'+E(title||'GEGISS')+'</title><style>*{box-sizing:border-box}body{margin:0;padding:16px;font:14px/1.45 system-ui,Arial,sans-serif;color:#16252f;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:10mm}'+base+V49CARD+'</style></head><body>'+html+'</body></html>');
  w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},450);return true}
safe(()=>{const o=window.v17Card;if(typeof o!=='function'||o.__v49)return;
  const w=function(id){const m=(db.membres||[]).find(x=>x.id===id);if(!m||typeof window.v17CardHTML!=='function')return o.apply(this,arguments);
    if(cardPrint(window.v17CardHTML(m),'Carte de membre — '+m.nom))LOG('Impression : carte de membre '+m.nom)};w.__v49=1;window.v17Card=w},'v17Card');
safe(()=>{const o=window.v17CardsAll;if(typeof o!=='function'||o.__v49)return;
  const w=function(){const ids=[...document.querySelectorAll('#main tr[data-v17id]')].filter(r=>r.style.display!=='none').map(r=>r.dataset.v17id).slice(0,80);
    const L=ids.map(i=>(db.membres||[]).find(x=>x.id===i)).filter(Boolean);if(!L.length||typeof window.v17CardHTML!=='function')return o.apply(this,arguments);
    if(cardPrint(L.map(m=>window.v17CardHTML(m)).join(''),'Cartes de membre'))LOG('Impression : '+L.length+' carte(s) de membre')};w.__v49=1;window.v17CardsAll=w},'v17CardsAll');
safe(()=>{const o=window.gqCard;if(typeof o!=='function'||o.__v49)return;
  const w=function(id){const r=o.apply(this,arguments);safe(()=>{const g=G('gcard');if(!g)return;const h=g.firstElementChild;if(!h||h.classList.contains('v49gh'))return;
    const m=(db.membres||[]).find(x=>x.id===id)||{};h.className='v49gh';h.innerHTML=`<small>${CARD_L1}</small>Église Locale de ${E(m.egl||(db.eg&&db.eg.nom)||'')}`},'gq');return r};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;window.gqCard=w},'gqCard');
function fixCardsInDom(){document.querySelectorAll('.c85t:not(.v49t)').forEach(t=>{const s=t.querySelector('small'),b=t.querySelector('b');if(!s||!b||!/Carte de membre/i.test(s.textContent))return;
  t.classList.add('v49t');s.textContent=CARD_L1;const n=b.textContent&&b.textContent!=='Église'?b.textContent:((db.eg&&db.eg.nom)||'');b.textContent='Église Locale de '+n})}

/* ================== 3. GESTION DES BIENS → Départements ================== */
function moveBiens(){const s=GR.find(g=>g[0]==='Secrétariat'),d=GR.find(g=>g[0]==='Départements');if(!d)return;
  GR.forEach(g=>{if(g!==d){const i=g[1].indexOf('biens');if(i>=0)g[1].splice(i,1)}});if(!d[1].includes('biens'))d[1].push('biens');void s}
safe(moveBiens,'biens');

/* ================== 4. DROITS : couverture complète + effet immédiat ================== */
const NEWK=['qrCards','cgroups','deptRights','apropos'];
let prevCan=null;
safe(()=>{prevCan=window.can;
  /* droits par défaut pour les rôles (nouveaux comptes) : messagerie de groupe et À propos pour tous, cartes QR pour qui gère les membres */
  Object.keys(DEF||{}).forEach(r=>{const a=DEF[r];if(!Array.isArray(a)||a===ALL)return;['cgroups','apropos'].forEach(k=>{if(!a.includes(k))a.push(k)});if(a.includes('membres')&&!a.includes('qrCards'))a.push('qrCards')});
  /* migration sans perte : chaque compte existant garde exactement l'accès qu'il avait */
  const keep=(typeof me!=='undefined')?me:null;
  (db.users||[]).forEach(u=>{if(!u||u.v49seen||u.role==='admin')return;u.actions=u.actions||{};
    NEWK.forEach(k=>{if(u.actions[k]&&u.v49seen)return;let v=false;v=false;u.actions[k]={view:v,add:v,edit:v,delete:v}});u.v49seen=1});
  try{me=keep}catch(e){}
  NEWK.forEach(k=>{if(!ALL.includes(k))ALL.push(k)});SAVE()},'rights migrate');
function lazyMigrate(u){if(!u||u.v49seen||u.role==='admin'||!prevCan)return;u.actions=u.actions||{};const keep=me;
  NEWK.forEach(k=>{let v=false;try{me=u;v=!!prevCan(k)}catch(e){}u.actions[k]={view:v,add:v,edit:v,delete:v}});try{me=keep}catch(e){}u.v49seen=1}
function actOf(u,m,a){if(!u)return false;if(u.role==='admin')return true;try{initActions(u)}catch(e){}return !!(u.actions&&u.actions[m]&&u.actions[m][a])}
function v49can(c,k,args){const u=ME();if(!u)return c.apply(this,args);
  if(NEWK.includes(k)){if(u.role==='admin')return c.apply(this,args);lazyMigrate(u);return actOf(u,k,'view')}
  return c.apply(this,args)}
wrapCan();setInterval(()=>safe(wrapCan,'can'),2500);
/* les comptes enregistrés via le formulaire Utilisateurs gardent exactement les cases cochées */
safe(()=>{const o=window.svU;if(typeof o!=='function'||o.__v49)return;const w=function(){const r=o.apply(this,arguments);safe(()=>{(db.users||[]).forEach(u=>{if(u&&!u.v49seen&&u.actions&&NEWK.some(k=>u.actions[k]))u.v49seen=1});SAVE()},'svU mark');return r};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;window.svU=w},'svU');
/* classification des commandes d'écran → action requise */
function modOf(el){const oc=el.getAttribute('onclick')||'';const m=/\b(?:frm|del|sv|go)\(\s*['"](\w+)['"]/.exec(oc);return m&&ALL.includes(m[1])?m[1]:null}
function kindOf(el){const t=String(el.innerText||el.textContent||'').trim(),ti=(el.title||'')+' '+(el.getAttribute('aria-label')||''),oc=el.getAttribute('onclick')||'';
  if(/^go\(/.test(oc.trim()))return null;
  if(/🗑/.test(t)||/^\W{0,3}Supprimer\b/i.test(t)||/^\s*Supprimer/i.test(ti)||/\bdel\s*\(|\w(?:Del|Delete|Suppr\w*)\s*\(/.test(oc))return 'delete';
  if(/^[✎✏]/.test(t)||/^\W{0,3}Modifier\b/i.test(t)||/^\s*Modifier/i.test(ti)||/\bfrm\(\s*['"]\w+['"]\s*,\s*[^)\s]/.test(oc)||/\w(?:Edit)\w*\s*\(/.test(oc))return 'edit';
  if(/^[+＋➕]/.test(t)||/^\W{0,3}(Ajouter|Nouveau|Nouvelle|Créer|Enregistrer un|Enregistrer une|Déclarer|Importer|Publier)\b/i.test(t)||/\bfrm\(\s*['"]\w+['"]\s*\)/.test(oc))return 'add';
  return null}
function needOf(el){const k=kindOf(el);if(!k)return null;const m=modOf(el)||CUR();if(!m||!ALL.includes(m))return null;if(m==='accueil'&&!modOf(el))return null;return [m,k]}
const AL={view:'Consulter',add:'Ajouter',edit:'Modifier',delete:'Supprimer'};
function guardScan(){const u=ME();if(!u||u.role==='admin')return;const main=G('main');if(!main)return;
  main.querySelectorAll('button,a[onclick],label.btn,[onclick]').forEach(el=>{if(el.dataset.v49free||el.closest('[data-v49free]'))return;const n=needOf(el);if(!n)return;
    if(!actOf(u,n[0],n[1])){if(el.style.display!=='none'){el.dataset.v49h=1;el.style.display='none'}}})}
document.addEventListener('click',e=>{const u=ME();if(!u||u.role==='admin')return;const el=e.target&&e.target.closest&&e.target.closest('button,a,label.btn,[onclick]');if(!el)return;
  const main=G('main');if(!main||!main.contains(el)||el.closest('[data-v49free]'))return;const n=needOf(el);if(!n)return;
  if(!actOf(u,n[0],n[1])){e.preventDefault();e.stopImmediatePropagation();LOG('Sécurité : action « '+AL[n[1]]+' » refusée sur le module '+n[0]);TOAST('⛔','Action non autorisée','Droit « '+AL[n[1]]+' » non accordé pour ce module.')}},true);
/* effet immédiat : dès que les droits du compte changent (Admin / synchronisation), menu et écran se mettent à jour */
let lastSig=null,lastId=null;
function sigOf(u){try{return JSON.stringify([u.id,u.role,u.blocked,u.perms||[],u.actions||{}])}catch(e){return ''}}
function navRefresh(){const nav=G('nav');if(!nav)return;let cn=k=>{try{return typeof canNav==='function'?!!canNav(k):!!can(k)}catch(e){return false}};
  GR.forEach(g=>{let det=[...nav.querySelectorAll(':scope > details')].find(d=>((d.querySelector('summary')||{}).textContent||'').trim()===g[0]);
    g[1].forEach(k=>{let a=G('n_'+k);const ok=cn(k);
      if(ok&&!a){if(!det){det=document.createElement('details');det.open=true;det.innerHTML=`<summary>${g[0]}</summary>`;const last=nav.querySelector(':scope > a[onclick^="out"]');if(last)last.insertAdjacentElement('beforebegin',det);else nav.appendChild(det)}
        a=document.createElement('a');a.id='n_'+k;a.setAttribute('onclick',`go('${k}')`);let ic='',lb=k;try{ic=IC[k]||'';lb=lab(k)}catch(e){}a.textContent=ic+' '+lb;
        const nxt=g[1].slice(g[1].indexOf(k)+1).map(x=>G('n_'+x)).find(x=>x&&x.parentNode===det);if(nxt)det.insertBefore(a,nxt);else det.appendChild(a)}
      if(a)a.style.display=ok?'':'none'});
    if(det)det.style.display=[...det.querySelectorAll('a')].some(a=>a.style.display!=='none')?'':'none'})}
function busy(){const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&G('main')&&G('main').contains(a))return true;return !!document.querySelector('.v46ov,.v49ov,#v46cf,#v46cv,.modal-bg,.mbg')}
function rightsWatch(){const u=ME();if(!u){lastSig=null;lastId=null;return}const s=sigOf(u);if(lastSig===null||lastId!==u.id){lastSig=s;lastId=u.id;return}if(s===lastSig)return;lastSig=s;
  safe(navRefresh,'nav');const c=CUR();
  let ok=true;try{ok=!c||can(c)}catch(e){}
  if(!ok){TOAST('🔒','Droits mis à jour','L’accès à ce module vous a été retiré.');try{document.body.dispatchEvent(new Event('click',{bubbles:true}));go('accueil')}catch(e){}return}
  if(!busy()){try{document.body.dispatchEvent(new Event('click',{bubbles:true}));go(c)}catch(e){}}
  TOAST('🔑','Droits mis à jour','Vos autorisations viennent d’être modifiées par l’administrateur.')}

/* ================== 5. ANALYSE COMPARATIVE DES CULTES ================== */
const AMB={Excellent:4,Bon:3,Moyen:2,Insuffisant:1};
const minOf=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const totOf=c=>(+c.h||0)+(+c.f||0)+(+c.e||0)+(+c.v||0);
function money(c,re,key){let v=+c[key]||0;if(v>0)return v;try{(typeof own==='function'?own(db.entrees||[]):(db.entrees||[])).filter(e=>e.date===c.date&&re.test(e.type||'')).forEach(e=>{v+=(+e.montant||0)})}catch(e){}return v}
const PROGK=(window.GEGISS_PROG_CULTE?33:0);
function progPct(c){const p=c.prog;if(!p)return null;const ks=Object.keys(p).filter(k=>k!=='es_type');if(!ks.length)return null;const n=ks.filter(k=>String(p[k]||'').trim()).length;return Math.round(100*n/Math.max(PROGK||ks.length,ks.length))}
function stats(L){const n=L.length,av=f=>{const v=L.map(f).filter(x=>x!=null&&!isNaN(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const T=av(totOf);
  return {n,tot:T,h:av(c=>+c.h||0),f:av(c=>+c.f||0),e:av(c=>+c.e||0),v:av(c=>+c.v||0),
    pe:T?100*av(c=>+c.e||0)/T:null,pv:T?100*av(c=>+c.v||0)/T:null,
    offr:av(c=>money(c,/offrande/i,'offr')),dimes:av(c=>money(c,/d[iî]me/i,'dimes')),decis:av(c=>+c.decis||0),
    retard:av(c=>c.retard===''||c.retard==null?null:+c.retard),
    ponct:(()=>{const v=L.filter(c=>c.retard!==''&&c.retard!=null);return v.length?100*v.filter(c=>+c.retard<=5).length/v.length:null})(),
    dur:av(c=>{const a=minOf(c.hdeb),b=minOf(c.hfin);return a!=null&&b!=null&&b>a?b-a:null}),
    amb:av(c=>AMB[c.ambiance]||null),prog:av(progPct)}}
const IND=[['tot','Fréquentation moyenne',1,0],['h','Hommes (moy.)',1,0],['f','Femmes (moy.)',1,0],['e','Enfants (moy.)',1,0],['v','Visiteurs (moy.)',1,0],
 ['pv','Part des visiteurs (%)',1,1],['pe','Part des enfants (%)',1,1],['offr','Offrandes (moy.)',1,0],['dimes','Dîmes (moy.)',1,0],['decis','Décisions / appels (moy.)',1,1],
 ['retard','Retard au démarrage (min)',-1,1],['ponct','Ponctualité (% ≤ 5 min)',1,0],['dur','Durée du culte (min)',0,0],['amb','Appréciation (sur 4)',1,1],['prog','Programme renseigné (%)',1,0]];
const fmt=(v,d)=>v==null?'—':(Math.round(v*(d?10:1))/(d?10:1)).toLocaleString('fr-FR');
function evo(a,b){if(a==null||b==null)return null;if(b===0)return a===0?0:100;return 100*(a-b)/Math.abs(b)}
function slope(L){const y=L.map(totOf);const n=y.length;if(n<3)return null;const mx=(n-1)/2,my=y.reduce((a,b)=>a+b,0)/n;let num=0,den=0;y.forEach((v,i)=>{num+=(i-mx)*(v-my);den+=(i-mx)*(i-mx)});return {s:den?num/den:0,my}}
function topNames(L){const cnt={};L.forEach(c=>{const p=c.prog||{};Object.keys(p).forEach(k=>{if(/^(es|s2)_(h|type|annonces|verset|theme|louange|doxo|psaume|ch)/.test(k))return;const v=String(p[k]||'').trim();if(v)cnt[v]=(cnt[v]||0)+1})});
  return Object.entries(cnt).filter(([,n])=>n>=3&&n>=L.length*0.6).sort((a,b)=>b[1]-a[1]).slice(0,3)}
function anaData(){const st=window._v49ana||(window._v49ana={n:4,type:''});
  let L=[];try{L=(db.cultes||[]).filter(c=>c&&c.date&&(!c.egl||N(c.egl)===N(EG())))}catch(e){}
  if(st.type)L=L.filter(c=>c.type===st.type);
  L.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  let n=+st.n||4;if(st.n==='half')n=Math.max(1,Math.floor(L.length/2));
  const nouv=L.slice(-n),anc=L.slice(Math.max(0,L.length-2*n),Math.max(0,L.length-n));
  return {st,L,anc,nouv}}
function recos(A,B,L,anc,nouv){const out=[],good=[],warn=[],tr=[];
  IND.forEach(([k,l,dir])=>{const e=evo(B[k],A[k]);if(e==null||!dir)return;if(dir*e>=5)good.push([l,e]);else if(dir*e<=-5)warn.push([l,e])});
  const sl=slope(L.slice(-26));if(sl&&sl.my){const p=100*sl.s/sl.my;tr.push(Math.abs(p)<1?'Fréquentation globalement stable sur les '+Math.min(26,L.length)+' derniers cultes.':(p>0?'Fréquentation en hausse : environ +'+fmt(sl.s,1)+' personne(s) par culte (≈ '+fmt(p,1)+' % / culte).':'Fréquentation en baisse : environ '+fmt(sl.s,1)+' personne(s) par culte (≈ '+fmt(p,1)+' % / culte).'))}
  const e1=evo(B.v,A.v);if(e1!=null)tr.push('Visiteurs : '+(e1>=0?'+':'')+fmt(e1,1)+' % entre les deux périodes.');
  const e2=evo(B.offr,A.offr);if(e2!=null&&(A.offr||B.offr))tr.push('Offrandes moyennes : '+(e2>=0?'+':'')+fmt(e2,1)+' %.');
  const R=(t,p,why)=>out.push({t,p,why});
  const eT=evo(B.tot,A.tot);
  if(eT!=null&&eT<=-5)R('Relancer les membres absents','Haute','fréquentation '+fmt(eT,1)+' %: liste des absents depuis « Membres », appel ou message par la cellule de l’Ancien, visite pastorale des familles, rappel WhatsApp la veille du culte.');
  if(B.pv!=null&&(B.pv<5||(e1!=null&&e1<=-10)))R('Renforcer l’accueil des visiteurs','Haute','part des visiteurs '+fmt(B.pv,1)+' % : équipe d’accueil à l’entrée, fiche visiteur systématique (module Visiteurs), suivi personnalisé sous 7 jours, invitation à une classe d’École du Sabbat.');
  if(B.pe!=null&&B.pe<15)R('Impliquer davantage les enfants','Moyenne','enfants '+fmt(B.pe,1)+' % de l’assistance : histoire des enfants pendant le culte, participation des enfants au programme (lecture, chant), coordination avec le Ministère des enfants.');
  if((B.retard!=null&&B.retard>5)||(B.ponct!=null&&B.ponct<70))R('Débuter les cultes à l’heure','Haute','retard moyen '+fmt(B.retard,1)+' min, ponctualité '+fmt(B.ponct,0)+' % : intervenants présents 20 min avant, chant d’attente dès 08h50 / 11h10, début fixe annoncé, l’Ancien de service valide le top départ.');
  if(B.dur!=null&&B.dur>150)R('Resserrer la durée du programme','Moyenne','durée moyenne '+fmt(B.dur,0)+' min : minutage de chaque partie (Partie 1 → 10h30, 2e Service à 11h20), annonces écrites plutôt que lues, temps défini pour chaque intervenant.');
  if(e2!=null&&e2<=-5)R('Redynamiser la fidélité (offrandes et dîmes)','Moyenne','offrandes '+fmt(e2,1)+' % : moment GCV de 3 minutes, rapport trésorerie transparent chaque mois, rappel des moyens de don, témoignage de fidélité.');
  if(B.decis!=null&&B.decis<0.5)R('Prévoir des appels et un suivi','Moyenne','peu de décisions enregistrées : appel en fin de prédication, carte de décision, transmission des noms au Ministère personnel et à la classe biblique.');
  if(B.amb!=null&&B.amb<3)R('Améliorer la qualité du déroulement','Haute','appréciation moyenne '+fmt(B.amb,1)+'/4 : répétition des chants spéciaux, briefing des intervenants le vendredi, coordination Direction musicale / Organiste du jour.');
  if(B.prog!=null&&B.prog<80)R('Préparer le programme complet à l’avance','Moyenne','programme renseigné à '+fmt(B.prog,0)+' % : désigner tous les intervenants des Parties 1 et 2 dès le lundi et saisir le programme dans « Enregistrer un culte ».');
  topNames(nouv).forEach(([n,c])=>R('Diversifier les intervenants','Basse','« '+n+' » intervient dans '+c+' des '+nouv.length+' derniers cultes : former et faire tourner d’autres membres (jeunes, Dorcas, Mifem).'));
  if(!out.length&&good.length)R('Consolider les acquis','Basse','les indicateurs progressent : documenter ce qui a fonctionné (thèmes, intervenants, horaires) et le reproduire sur le prochain trimestre.');
  if(!out.length)R('Poursuivre la saisie détaillée','Basse','continuer à enregistrer présences, horaires, offrandes et programme à chaque culte pour affiner l’analyse.');
  return {good,warn,tr,out}}
function anaHTML(){const {st,L,anc,nouv}=anaData();let types=[];try{types=[...new Set((db.cultes||[]).map(c=>c&&c.type).filter(Boolean))]}catch(e){}
  const ctl=`<div class=row style="gap:8px;flex-wrap:wrap;align-items:flex-end"><div><label>Comparer</label><select onchange="v49Ana('n',this.value)">${[['4','4 derniers cultes vs 4 précédents'],['8','8 derniers vs 8 précédents'],['12','12 derniers vs 12 précédents'],['half','Seconde moitié vs première moitié']].map(([v,l])=>`<option value="${v}"${String(st.n)===v?' selected':''}>${l}</option>`).join('')}</select></div>
   <div><label>Type de culte</label><select onchange="v49Ana('type',this.value)"><option value="">Tous</option>${types.map(t=>`<option${t===st.type?' selected':''}>${E(t)}</option>`).join('')}</select></div>
   <button type=button data-v49free=1 onclick="v49AnaPrint()">🖨 Imprimer l’analyse</button></div>`;
  if(nouv.length<1||anc.length<1)return `<div class=card id=v49ana><h3>⚖️ Comparaison parallèle — anciens vs nouveaux cultes</h3>${ctl}<p class=mut>Il faut au moins 2 cultes enregistrés (un dans chaque période) pour comparer. Cultes disponibles : ${L.length}.</p></div>`;
  const A=stats(anc),B=stats(nouv),r=recos(A,B,L,anc,nouv);
  const mx=k=>Math.max(A[k]||0,B[k]||0)||1;
  const rows=IND.map(([k,l,dir,d])=>{const e=evo(B[k],A[k]);const cls=e==null||!dir||Math.abs(e)<1?'v49eq':(dir*e>0?'v49up':'v49dn');const ar=e==null?'':(Math.abs(e)<1?'＝':(e>0?'▲':'▼'));
    return `<tr><td>${l}</td><td>${fmt(A[k],d)}<div class="v49bar b"><i style="width:${Math.round(100*(A[k]||0)/mx(k))}%"></i></div></td><td>${fmt(B[k],d)}<div class=v49bar><i style="width:${Math.round(100*(B[k]||0)/mx(k))}%"></i></div></td><td class=${cls}>${ar} ${e==null?'—':(e>0?'+':'')+fmt(e,1)+' %'}</td></tr>`}).join('');
  const lst=(T,X)=>`<div class=v49col><b>${T}</b> <small class=mut>(${X.length} culte${X.length>1?'s':''} · ${E(frd(X[0].date))} → ${E(frd(X[X.length-1].date))})</small>${X.slice().reverse().map(c=>`<div class=v49r>${E(frd(c.date))} · ${E(c.type||'')} · <b>${totOf(c)}</b> présents${c.predic?' · '+E(c.predic):''}${c.theme?'<br><small class=mut>'+E(c.theme)+'</small>':''}</div>`).join('')}</div>`;
  return `<div class="card v49ana" id=v49ana><h3>⚖️ Comparaison parallèle — anciens vs nouveaux cultes</h3>${ctl}
   <div class=tw><table><tr><th>Indicateur</th><th>Anciens cultes</th><th>Nouveaux cultes</th><th>Évolution</th></tr>${rows}</table></div>
   <div class=v49cols style="margin-top:10px">${lst('🕰 Anciens cultes',anc)}${lst('🆕 Nouveaux cultes',nouv)}</div>
   <div class=v49cols style="margin-top:10px"><div class=v49col><b>💪 Points forts et avancées</b>${r.good.length?r.good.map(([l,e])=>`<div class="v49r v49up">▲ ${l} : ${(e>0?'+':'')+fmt(e,1)} %</div>`).join(''):'<div class=v49r>Aucune progression nette (≥ 5 %) sur la période.</div>'}</div>
    <div class=v49col><b>⚠️ Points d’attention</b>${r.warn.length?r.warn.map(([l,e])=>`<div class="v49r v49dn">▼ ${l} : ${(e>0?'+':'')+fmt(e,1)} %</div>`).join(''):'<div class=v49r>Aucun recul net (≥ 5 %).</div>'}</div>
    <div class=v49col><b>📈 Tendances</b>${r.tr.map(t=>`<div class=v49r>${E(t)}</div>`).join('')||'<div class=v49r>Pas assez de données.</div>'}</div></div>
   <h4 style="margin-top:12px">🧭 Recommandations concrètes pour les responsables</h4><ol class=v49reco>${r.out.map(o=>`<li><b>${E(o.t)}</b><span class=v49tag>Priorité ${E(o.p)}</span><br><small>${E(o.why)}</small></li>`).join('')}</ol>
   <p class=mut><small>Calcul automatique à partir du registre des cultes (Gestion du culte et Statistiques secrétariat) de ${E(EG())}. Les montants sont additionnés toutes devises confondues lorsqu’aucune devise n’est précisée.</small></p></div>`}
window.v49Ana=function(k,v){const st=window._v49ana||(window._v49ana={n:4,type:''});st[k]=v;const el=G('v49ana');if(el)el.outerHTML=anaHTML()};
window.v49AnaPrint=function(){const el=G('v49ana');if(!el)return;const c=el.cloneNode(true);c.querySelectorAll('select,button').forEach(x=>x.remove());
  const html=`<h2>${E(EG())} — Analyse comparative des cultes</h2>`+c.innerHTML;LOG('Impression : analyse comparative des cultes');
  try{if(typeof printDoc==='function')return printDoc(html)}catch(e){}const w=window.open('','_blank');if(w){w.document.write('<meta charset=utf-8>'+html);w.document.close();w.print()}};
safe(()=>{const o=V.cultesAna;if(typeof o!=='function'||o.__v49)return;const w=function(){const h=o.apply(this,arguments);try{return typeof h==='string'?h+anaHTML():h}catch(e){return h}};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;V.cultesAna=w},'cultesAna');

/* ================== 6. PROGRAMME DE LA SEMAINE : cahier ancien ================== */
safe(()=>{const o=V.calendrier;if(typeof o!=='function'||o.__v49)return;const w=function(){const h=o.apply(this,arguments);return typeof h==='string'?'<div class=v49book>'+h+'</div>':h};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;V.calendrier=w},'calendrier');

/* ================== 7. ENSEIGNEMENTS, MÉDIAS & RESSOURCES ================== */
/* 7a. « Prière Matinale » → « Dévotion Matinale » */
safe(()=>{const p=PUBCATS.find(x=>x[0]==='priere');if(p){p[2]='Dévotion Matinale';p[1]='🌅'}},'rename');
/* 7b. Fichiers PDF / Image / PowerPoint par rubrique */
const PF_CATS=['hymnes','predication','seminaires','elections','histoire_adv','sante'];
const PF_MAX=25*1024*1024;
const PF=()=>Array.isArray(db.pubFiles)?db.pubFiles:(db.pubFiles=[]);
const catL=k=>{const c=PUBCATS.find(x=>x[0]===k);return c?c[1]+' '+c[2]:k};
const ACC='.pdf,application/pdf,image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp,.ppt,.pptx,.pps,.ppsx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.presentationml.slideshow';
async function sniff(f){const b=new Uint8Array(await f.slice(0,8).arrayBuffer());const hx=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(hx.startsWith('25504446')&&ext==='pdf')return {kind:'pdf',type:'application/pdf'};
  if(hx.startsWith('89504e47')&&ext==='png')return {kind:'img',type:'image/png'};
  if(hx.startsWith('ffd8ff')&&/^jpe?g$/.test(ext))return {kind:'img',type:'image/jpeg'};
  if(hx.startsWith('47494638')&&ext==='gif')return {kind:'img',type:'image/gif'};
  if(hx.startsWith('52494646')&&ext==='webp')return {kind:'img',type:'image/webp'};
  if(hx.startsWith('504b0304')&&/^(pptx|ppsx)$/.test(ext))return {kind:'ppt',type:ext==='pptx'?'application/vnd.openxmlformats-officedocument.presentationml.presentation':'application/vnd.openxmlformats-officedocument.presentationml.slideshow'};
  if(hx.startsWith('d0cf11e0a1b11ae1')&&/^(ppt|pps)$/.test(ext))return {kind:'ppt',type:'application/vnd.ms-powerpoint'};
  return null}
const cleanName=n=>String(n||'fichier').normalize('NFC').replace(/[\u0000-\u001f\u007f<>:"/\\|?*`{}]/g,'_').replace(/\s+/g,' ').trim().slice(0,120)||'fichier';
const cleanTxt=t=>String(t||'').normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g,'').replace(/[<>{}`\\]/g,'').trim();
const canPubF=a=>{const u=ME();if(!u)return false;if(u.role==='admin')return true;return actOf(u,'pubcontent',a)};
window.v49PfImport=async function(cat,inp){const f=inp&&inp.files&&inp.files[0];if(inp)inp.value='';if(!f)return;
  if(!PF_CATS.includes(cat))return;if(!canPubF('add'))return TOAST('⛔','Action non autorisée','Droit « Ajouter / Publier » requis sur « Site public ».');
  if(f.size>PF_MAX)return alert('Fichier trop volumineux (25 Mo maximum).');
  let s=null;try{s=await sniff(f)}catch(e){}
  if(!s)return alert('Format refusé. Formats acceptés : PDF, image (PNG, JPEG, GIF, WEBP) et PowerPoint (PPT, PPTX, PPS, PPSX). Le contenu réel du fichier est vérifié.');
  const ti=cleanTxt(((G('v49pt_'+cat)||{}).value||'')).slice(0,140);
  const id=nid();try{await ensPut('pf:'+id,f)}catch(e){return alert('Impossible d’enregistrer le fichier sur cet appareil (mémoire pleine ?).')}
  PF().push({id,egl:EG(),cat,nom:cleanName(f.name),titre:ti||cleanName(f.name).replace(/\.[^.]+$/,''),kind:s.kind,type:s.type,size:f.size,date:T0(),ts:Date.now(),by:(ME()||{}).nom||''});
  SAVE();LOG('Publication '+s.kind.toUpperCase()+' dans « '+catL(cat)+' » : '+cleanName(f.name));TOAST('✅','Fichier publié',cleanName(f.name)+' — visible sur le site public');
  const box=G('v49pf_'+cat);if(box)box.outerHTML=pfAdmin(cat)};
window.v49PfDel=async function(id){const d=PF().find(x=>x.id===id);if(!d)return;if(!canPubF('delete'))return TOAST('⛔','Action non autorisée','Droit « Supprimer » requis sur « Site public ».');
  if(!confirm('Retirer « '+d.titre+' » de la rubrique ?'))return;try{await ensDelA('pf:'+id)}catch(e){}db.pubFiles=PF().filter(x=>x.id!==id);SAVE();LOG('Fichier retiré de « '+catL(d.cat)+' » : '+d.nom);
  const box=G('v49pf_'+d.cat);if(box)box.outerHTML=pfAdmin(d.cat)};
const urls={};
async function urlOf(id){if(urls[id])return urls[id];let b=null;try{b=await ensGet('pf:'+id)}catch(e){}if(!b)return null;const d=PF().find(x=>x.id===id);
  const bl=d&&b.type!==d.type?new Blob([b],{type:d.type}):b;urls[id]=URL.createObjectURL(bl);return urls[id]}
window.v49PfOpen=async function(id,dl){const d=PF().find(x=>x.id===id);if(!d)return;const u=await urlOf(id);if(!u)return alert('Fichier introuvable sur cet appareil. Utilisez « Échanger avec un autre appareil » pour le transférer.');
  if(dl||d.kind==='ppt'){const a=document.createElement('a');a.href=u;a.download=d.nom;document.body.appendChild(a);a.click();a.remove();return}
  if(d.kind==='img'){ov('v49img',`<div class=row style="justify-content:space-between"><b>${E(d.titre)}</b><button type=button onclick="v49Close('v49img')">✕</button></div><img src="${u}" alt="${E(d.titre)}" style="max-width:100%;border-radius:8px;margin-top:8px">`);return}
  const w=window.open(u,'_blank');if(!w){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click()}};
async function hydrate(){for(const im of document.querySelectorAll('img[data-v49pf]')){if(im.src)continue;const u=await urlOf(im.dataset.v49pf);if(u)im.src=u;else im.replaceWith(Object.assign(document.createElement('div'),{textContent:'🖼 Image (fichier non présent sur cet appareil)'}))}}
const ICK={pdf:'📄 PDF',img:'🖼 Image',ppt:'📊 PowerPoint'};
const szf=b=>b<1024?b+' o':b<1048576?Math.round(b/1024)+' Ko':(b/1048576).toFixed(1)+' Mo';
function item(d,adm){return `<div class=v49fi>${d.kind==='img'?`<img data-v49pf="${E(d.id)}" alt="${E(d.titre)}" onclick="v49PfOpen('${E(d.id)}')">`:''}<b>${ICK[d.kind]||''} · ${E(d.titre)}</b><small class=mut>${E(frd(d.date))} · ${szf(d.size||0)}</small><br>
  <a style="cursor:pointer;text-decoration:underline" onclick="v49PfOpen('${E(d.id)}')">${d.kind==='ppt'?'⬇ Ouvrir / télécharger':'👁 Ouvrir'}</a>${d.kind!=='ppt'?` · <a style="cursor:pointer;text-decoration:underline" onclick="v49PfOpen('${E(d.id)}',1)">⬇ Télécharger</a>`:''}${adm&&canPubF('delete')?` · <a data-v49free=1 style="cursor:pointer;color:#b3372f" onclick="v49PfDel('${E(d.id)}')">🗑 Retirer</a>`:''}</div>`}
const listOf=(eg,cat)=>PF().filter(d=>d.cat===cat&&N(d.egl)===N(eg)).sort((a,b)=>(b.ts||0)-(a.ts||0));
function pfAdmin(cat){const L=listOf(EG(),cat);setTimeout(hydrate,0);
  return `<div class=v49pf id=v49pf_${cat}><b>📎 Fichiers publiés — PDF · Image · PowerPoint</b>${L.length?`<div class=v49fl>${L.map(d=>item(d,1)).join('')}</div>`:'<p class=mut style="margin:4px 0">Aucun fichier publié dans cette rubrique.</p>'}
   ${canPubF('add')?`<div class=row style="gap:6px;flex-wrap:wrap;align-items:center"><input id=v49pt_${cat} maxlength=140 placeholder="Titre (facultatif)" style="flex:1;min-width:160px"><label class=btn data-v49free=1>📥 Importer PDF / Image / PPT<input type=file class=vh accept="${ACC}" onchange="v49PfImport('${cat}',this)"></label></div>`:''}</div>`}
safe(()=>{const o=V.pubcontent;if(typeof o!=='function'||o.__v49)return;const w=function(){const h=o.apply(this,arguments);setTimeout(()=>safe(()=>{PF_CATS.forEach(c=>{const t=G('f_pub_'+c);if(t&&!G('v49pf_'+c))t.insertAdjacentHTML('afterend',pfAdmin(c))});hydrate()},'pf inject'),0);return h};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;V.pubcontent=w},'pubcontent');
function pfPublic(eg,cat){const L=listOf(eg,cat);if(!L.length)return '';setTimeout(hydrate,0);return `<div class=v49pf><h3 style="margin:6px 0">📎 Documents — ${E(catL(cat))}</h3><div class=v49fl>${L.map(d=>item(d,0)).join('')}</div></div>`}
/* 7c. « Vos impressions » : message direct à l'administration */
const IMPK='g_v49imp';
function impForm(eg,k){let L=[];try{L=(db.ens||[]).filter(x=>N(x.egl)===N(eg)&&(!k||k==='all'||x.cat===k)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,60)}catch(e){}
  const u=ME();return `<div class="card v49imp" id=v49imp data-eg="${E(eg)}"><h3>✍️ Vos impressions — écrire à l’administration</h3><p class=mut><small>Partagez ce que vous avez retenu ou ressenti en écoutant un enseignement. Votre message arrive directement dans la Messagerie de l’administration de ${E(eg)}.</small></p>
   ${u?'':`<label>Votre nom</label><input id=v49in maxlength=80 autocomplete=name><label>Téléphone ou e-mail (facultatif)</label><input id=v49ic maxlength=80>`}
   <label>Enseignement concerné</label><select id=v49ie><option value="">— Général / plusieurs enseignements —</option>${L.map(x=>`<option value="${E(x.id)}">${E(frd(x.date))} · ${E(x.titre||x.nom||'Enseignement')}${x.anim?' — '+E(x.anim):''}</option>`).join('')}</select>
   <label>Votre impression</label><textarea id=v49im rows=4 maxlength=1000 placeholder="Ce qui m’a touché, une question, un témoignage…"></textarea>
   <div class=v49hp aria-hidden=true><label>Ne pas remplir</label><input id=v49hp tabindex=-1 autocomplete=off></div>
   <div id=v49ierr class=v49err></div><div class=row><button class=pri type=button data-v49free=1 onclick="v49ImpSend(this)">📨 Envoyer à l’administration</button></div></div>`}
window.v49ImpSend=function(btn){const box0=btn&&btn.closest?btn.closest('#v49imp'):G('v49imp');const eg=box0?box0.dataset.eg:'';if(!eg)return;const err=t=>{const e=G('v49ierr');if(e)e.textContent=t};const u=ME();
  if(((G('v49hp')||{}).value||'').trim())return err('Envoi refusé.');
  const nm=u?u.nom:cleanTxt((G('v49in')||{}).value).slice(0,80),ct=u?'':cleanTxt((G('v49ic')||{}).value).slice(0,80),msg=cleanTxt((G('v49im')||{}).value).slice(0,1000),eid=(G('v49ie')||{}).value||'';
  if(!u&&(!nm||nm.length<2))return err('Indiquez votre nom.');
  if(!u&&!/^[\p{L}\p{M} .'’-]{2,80}$/u.test(nm))return err('Le nom contient des caractères non autorisés.');
  if(ct&&!/^[\p{L}\p{N}@.+_\- ()]{3,80}$/u.test(ct))return err('Téléphone ou e-mail invalide.');
  if(msg.length<5)return err('Écrivez votre impression (5 caractères minimum).');
  if(/(javascript|vbscript)\s*:|\bon\w+\s*=|data\s*:\s*text/i.test(msg))return err('Contenu non autorisé.');
  let hist=[];try{hist=JSON.parse(localStorage.getItem(IMPK)||'[]').filter(t=>Date.now()-t<600000)}catch(e){}
  if(hist.length>=3)return err('Trop de messages envoyés. Réessayez dans quelques minutes.');
  const en=eid?(db.ens||[]).find(x=>x.id===eid):null;const sj='Impression sur un enseignement'+(en?' — '+(en.titre||en.nom||''):'');
  if(!u){try{reload()}catch(e){}}db.contact=db.contact||[];const rec={id:nid(),egl:eg,pers:nm+(ct?' ('+ct+')':''),sujet:sj.slice(0,160),msg:(en?'['+frd(en.date)+' · '+(en.titre||'')+(en.anim?' — '+en.anim:'')+']\n':'')+msg,date:T0(),ts:Date.now(),par:nm,impEns:eid||'',to:'admin'};
  if(!u)rec.pub=1;else{rec.readBy=[u.id];rec.thread=rec.id}
  db.contact.push(rec);if(SAVE()===false){db.contact.pop();return err('Message non enregistré : mémoire de l’appareil pleine.')}
  try{hist.push(Date.now());localStorage.setItem(IMPK,JSON.stringify(hist))}catch(e){}
  LOG('Impression envoyée à l’administration'+(en?' : '+(en.titre||''):''));const b=G('v49imp');if(b)b.innerHTML='<h3>✅ Merci</h3><p>Votre impression a bien été transmise à l’administration.</p>'};
/* insertion côté application (Écouter les enseignements) */
safe(()=>{const o=V.enseign;if(typeof o!=='function'||o.__v49)return;const w=function(){const h=o.apply(this,arguments);try{return typeof h==='string'?h+impForm(EG(),'all'):h}catch(e){return h}};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;V.enseign=w},'enseign');
/* insertion côté site public (rubriques) */
safe(()=>{const o=window.pubCat;if(typeof o!=='function'||o.__v49)return;
  const w=function(eg,k){
    if(k==='hymnes'&&listOf(eg,'hymnes').length){window._pc={eg,k};let back='landing()';try{back=`pubHub(_egn[${egKey(eg)}])`}catch(e){}
      G('root').innerHTML=`<div class=login><div class=card style="max-width:920px;text-align:left"><h2>${E(catL('hymnes'))} — ${E(eg)}</h2><p><button class=pri type=button onclick="window.hymnOpen?hymnOpen(_pc.eg):0">🎵 Ouvrir le fichier d’hymnes</button></p>${pfPublic(eg,'hymnes')}${impForm(eg,'hymnes')}<p><button onclick='${back}'>↩ Retour</button></p></div></div>`;return}
    const r=o.apply(this,arguments);
    safe(()=>{const card=document.querySelector('#root .login > .card');if(!card||G('v49imp'))return;const backBtn=[...card.querySelectorAll(':scope > p')].pop();
      const html=(PF_CATS.includes(k)?pfPublic(eg,k):'')+impForm(eg,k);if(backBtn)backBtn.insertAdjacentHTML('beforebegin',html);else card.insertAdjacentHTML('beforeend',html)},'pubCat inject');
    return r};
  Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});w.__v49=1;window.pubCat=w},'pubCat');
/* échange entre appareils : fichiers des rubriques inclus dans l'export / import existant */
safe(()=>{const p=window.pubFilesPack,u=window.pubFilesUnpack;
  if(typeof p==='function'&&!p.__v49){const w=async function(){const out=await p.apply(this,arguments);try{const eg=ME()?EG():'';for(const d of PF()){if(eg&&N(d.egl)!==N(eg))continue;let b=null;try{b=await ensGet('pf:'+d.id)}catch(e){}if(b&&b.size<=PF_MAX)out.push({t:'pf',meta:d,data:await ensDU(b)})}}catch(e){}return out};w.__v49=1;window.pubFilesPack=w}
  if(typeof u==='function'&&!u.__v49){const w=async function(files){let n=await u.apply(this,arguments)||0;for(const f of files||[]){try{if(f.t==='pf'&&f.meta&&PF_CATS.includes(f.meta.cat)&&!PF().some(d=>d.id===f.meta.id)&&/^(pdf|img|ppt)$/.test(f.meta.kind)){await ensPut('pf:'+f.meta.id,ensDU2Blob(f.data));const m=f.meta;PF().push({id:String(m.id),egl:String(m.egl||''),cat:m.cat,nom:cleanName(m.nom),titre:cleanTxt(m.titre).slice(0,140),kind:m.kind,type:String(m.type||''),size:+m.size||0,date:String(m.date||T0()).slice(0,10),ts:+m.ts||Date.now(),by:cleanTxt(m.by).slice(0,80)});n++}}catch(e){}}if(n)SAVE();return n};w.__v49=1;window.pubFilesUnpack=w}},'pack');

/* ================== BOUCLE LÉGÈRE ================== */
setInterval(()=>{safe(headerBtn,'hdr');safe(tidyHome,'home');safe(fixCardsInDom,'cards');safe(guardScan,'guard');safe(rightsWatch,'rights');safe(moveBiens,'biens2')},700);
})();

