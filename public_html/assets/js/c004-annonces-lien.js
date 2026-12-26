/* GEGISS — petit lien d'accès « Annonces » : ouvre la Régie des annonces (annonces.html) dans un nouvel onglet.
   Ajout purement visuel : aucun module, identifiant ni route de GEGISS n'est modifié.
   Désactivation : window.GANNONCES_LINK_OFF=true avant ce fichier, ou retirer sa ligne de index.html. */
(function(){'use strict';
if(window.__gaLink||window.GANNONCES_LINK_OFF)return;window.__gaLink=1;
var st=document.createElement('style');
st.textContent='#ga_lnk{position:fixed;left:12px;bottom:12px;z-index:40;display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;background:#1f5fbf;color:#fff;font:600 13px/1 system-ui,Segoe UI,Arial,sans-serif;text-decoration:none;box-shadow:0 3px 12px rgba(0,0,0,.28);opacity:.92}'+
'#ga_lnk:hover,#ga_lnk:focus-visible{opacity:1;background:#0f3d8a;outline:2px solid #fff;outline-offset:1px}@media print{#ga_lnk{display:none}}';
document.head.appendChild(st);
function loggedIn(){var n=document.getElementById('nav');if(!n)return false;try{var c=getComputedStyle(n);return c.display!=='none'&&c.visibility!=='hidden'}catch(e){return false}}
function tick(){
  var a=document.getElementById('ga_lnk'),ok=loggedIn();
  if(ok&&!a){a=document.createElement('a');a.id='ga_lnk';a.href='annonces.html';a.target='_blank';a.rel='noopener';a.title='Régie des annonces : préparer et projeter';a.textContent='📢 Annonces';document.body.appendChild(a)}
  else if(!ok&&a){a.remove()}
}
tick();setInterval(tick,1500);
})();
