
/* =====================================================================
   GEGISS V1.24 — numéro de version visible + guide « Nouveautés : où les trouver »
   ===================================================================== */
(function(){
'use strict';
if(window.__v24)return;window.__v24=1;
const VER='V1.59';
window.GEGISS_VERSION=VER;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isIn=()=>{try{return !!me}catch(e){return false}};
const isAdmin=()=>{try{return isIn()&&String(me.role||'').toLowerCase()==='admin'}catch(e){return false}};
const KEY='egl_v24_new';
const get=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}};
const set=v=>{try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(e){}};
if(!G('v24css')){const s=document.createElement('style');s.id='v24css';s.textContent=`
.v24ver{display:block;margin-top:4px;font-size:11px;opacity:.75}
.v24new{border-left:5px solid #2e7d4f}
.v24new h3{margin:0 0 4px}
.v24new .v24r{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid #e3e8ec}
.v24new .v24r:first-of-type{border-top:0}
.v24new .v24r i{font-style:normal;font-size:22px;line-height:1.2}
.v24new .v24r div{flex:1;min-width:0}
.v24new .v24r small{display:block;color:#5d6d78}
`;document.head.appendChild(s)}
const canGo=k=>{try{return typeof can==='function'&&can(k)}catch(e){return false}};
function items(){
  const L=[];
  if(isAdmin())L.push(['🧑‍💼','Affectation des responsables (Pasteurs, Administrateurs fédéraux et union)','Menu ☰ → Administration → « Affectation » (administrateur uniquement).','affectation']);
  L.push(['📬','Suivi des demandes : transferts, censures, radiations, témoignages','Ici même, sur l’Accueil, sous les cartes Membres / Départements.',null]);
  L.push(['📢','Annonces et communiqués des fédérations','Affichés sur l’Accueil, l’espace membre et le site public. Publiés par le bureau fédéral : Espace Admin → « 📢 Annonces & communiqués ».',null]);
  L.push(['🤝','Écrire au directeur fédéral','Bas de chaque département, G.C.V, Développement, Ministère personnel, École du sabbat et Gestion des biens.','depts']);
  L.push(['🪪','Carte de membre (photo, QR, validité 1 an)','Membres → modifier une fiche → bouton « 🪪 Carte ».','membres']);
  L.push(['🔐','Connexion par le QR de la carte','Écran de connexion → « Je suis membre » → « Me connecter avec le QR de ma carte ».',null]);
  L.push(['📎','Pièces jointes','Boutons « Joindre un fichier » / « Prendre une photo » dans les formulaires.',null]);
  L.push(['🏆','Classements de la fédération','Espace Admin → « Interroger la BDD » (Président, Secrétaire, Trésorier fédéral).',null]);
  return L;
}
function card(){
  const c=document.createElement('div');c.id='v24new';c.className='card v24new';
  c.innerHTML=`<div class=row><h3>🆕 Nouveautés ${VER} — où les trouver</h3><button onclick="v24Hide()">Masquer</button></div><p class=mut style="margin:0"><small>Vous utilisez la version <b>${VER}</b> de Gegiss.</small></p>`+items().map(([ic,t,w,go])=>`<div class=v24r><i>${ic}</i><div><b>${E(t)}</b><small>${E(w)}</small></div>${go&&canGo(go)?`<button onclick="go('${go}')">Ouvrir</button>`:''}</div>`).join('');
  return c;
}
window.v24Hide=function(){set('hide');const c=G('v24new');if(c)c.remove()};
window.v24Show=function(){set('');try{go('accueil')}catch(e){}};
function inject(){
  const dash=G('v15dash');
  if(dash&&isIn()&&!G('v24new')&&get()!=='hide')dash.insertAdjacentElement('beforebegin',card());
  document.querySelectorAll('footer,.lfoot').forEach(f=>{
    if(true)return; /* pied de page unique : aucune ligne supplémentaire */
    if(f.querySelector('.v24ver'))return;
    const s=document.createElement('small');s.className='v24ver';
    s.innerHTML='Gegiss '+VER+(isIn()?' · <a style="cursor:pointer;text-decoration:underline" onclick="v24Show()">🆕 Nouveautés</a>':'');
    f.appendChild(s);
  });
  /* le lien « Nouveautés » apparaît après connexion */
  document.querySelectorAll('footer .v24ver').forEach(s=>{if(false&&isIn()&&!s.querySelector('a')){s.innerHTML='Gegiss '+VER+' · <a style="cursor:pointer;text-decoration:underline" onclick="v24Show()">🆕 Nouveautés</a>'}});
}
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(dec,120)});
function observe(){if(document.body)obs.observe(document.body,{childList:true,subtree:true})}
function dec(){if(busy)return;busy=true;obs.disconnect();try{inject()}catch(e){try{console.warn('V1.24',e)}catch(x){}}finally{observe();busy=false}}
observe();setTimeout(dec,300);
})();

