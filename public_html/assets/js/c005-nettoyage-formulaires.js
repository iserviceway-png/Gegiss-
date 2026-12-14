/* GEGISS — confidentialité des formulaires : aucune information de membre ou d'utilisateur ne reste dans le navigateur.
   1) autocomplete désactivé sur tous les champs (le navigateur ne mémorise ni nom, ni téléphone, ni code, ni e-mail) ;
   2) après un envoi réussi (membre, utilisateur, connexion, réinitialisation) tous les champs saisis sont vidés ;
   3) à la fermeture/retour de page, les champs de connexion sont vidés. Rien n'est supprimé de la base ni du serveur. */
(function(){'use strict';
var SKIP=/^(hidden|checkbox|radio|button|submit|reset|file|range|color|image)$/i;
function noAuto(root){try{(root||document).querySelectorAll('input,textarea,select,form').forEach(function(e){
  if(e.tagName==='FORM'){e.setAttribute('autocomplete','off');return}
  if(e.getAttribute('data-keepauto'))return;
  var t=(e.type||'').toLowerCase();
  e.setAttribute('autocomplete',t==='password'?'new-password':'off');
  if(t==='text'||t==='tel'||t==='email'||t==='search'){e.setAttribute('autocapitalize',e.getAttribute('autocapitalize')||'off');e.setAttribute('spellcheck','false')}})}catch(x){}}
function wipe(root){try{(root||document).querySelectorAll('input,textarea').forEach(function(e){
  var t=(e.type||'').toLowerCase();if(SKIP.test(t)||e.readOnly||e.disabled||e.getAttribute('data-keepval'))return;
  if(e.closest&&e.closest('#gg_errtoast'))return;
  e.value='';try{e.defaultValue=''}catch(x){}})}catch(x){}}
function wipeAfterSave(){setTimeout(function(){
  var zones=document.querySelectorAll('#gcx2,.modal,[role=dialog],dialog,#root form,#main form,.card form');
  if(zones.length)zones.forEach(wipe);
  /* champs hors <form> des fenêtres de saisie (l'application utilise des champs libres) : on vide ceux des fenêtres ouvertes */
  document.querySelectorAll('.modal input,.modal textarea,[role=dialog] input,[role=dialog] textarea').forEach(function(e){wipe(e.parentNode)});
},450)}
var RE=/\/api\/(membres|users|espace_membre|portail|auth)\.php/i;
/* Nettoyage UNIQUEMENT après réponse favorable du serveur : accès autorisé (connexion), code envoyé (réinitialisation) ou enregistrement accepté.
   Un refus (code faux, informations incorrectes, erreur serveur) ne vide rien : la personne corrige sa saisie. */
function succes(url,j){
  if(!j||typeof j!=='object'||j.ok===false||j.error)return false;
  if(/portail\.php/i.test(url))return j.accepte===true||j.envoye===true;
  if(/auth\.php/i.test(url)&&/[?&]a=login/i.test(url))return !!(j.token||j.user);
  if(/espace_membre\.php/i.test(url)&&/[?&]a=login/i.test(url))return !!j.token;
  if(/auth\.php|portail\.php/i.test(url))return false;
  return true}
var F0=window.fetch;
if(typeof F0==='function')window.fetch=function(u,o){
  var url=String(u&&u.url||u||''),m=String((o&&o.method)||(u&&u.method)||'GET').toUpperCase();
  var p=F0.apply(this,arguments);
  if(m==='POST'&&RE.test(url)){p.then(function(r){try{if(r&&r.ok)r.clone().json().then(function(j){if(succes(url,j))wipeAfterSave()}).catch(function(){})}catch(x){}},function(){})}
  return p};
['pagehide','beforeunload'].forEach(function(ev){window.addEventListener(ev,function(){wipe(document)})});
window.addEventListener('pageshow',function(){wipe(document);noAuto(document)});
document.addEventListener('DOMContentLoaded',function(){noAuto(document)});
var t=null;try{new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){noAuto(document)},120)}).observe(document.documentElement,{childList:true,subtree:true})}catch(x){}
noAuto(document);
})();
