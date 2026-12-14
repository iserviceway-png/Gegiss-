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
var F0=window.fetch;
if(typeof F0==='function')window.fetch=function(u,o){
  var url=String(u&&u.url||u||''),m=String((o&&o.method)||(u&&u.method)||'GET').toUpperCase();
  var p=F0.apply(this,arguments);
  if(m==='POST'&&RE.test(url)){p.then(function(r){try{if(r&&r.ok)wipeAfterSave()}catch(x){}},function(){})}
  return p};
/* les mots de passe et codes ne restent jamais dans un champ après envoi, succès ou non */
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('button');if(!b)return;
  setTimeout(function(){document.querySelectorAll('input[type=password]').forEach(function(i){if(!i.getAttribute('data-keepval'))i.value=''})},1500)},true);
['pagehide','beforeunload'].forEach(function(ev){window.addEventListener(ev,function(){wipe(document)})});
window.addEventListener('pageshow',function(){wipe(document);noAuto(document)});
document.addEventListener('DOMContentLoaded',function(){noAuto(document)});
var t=null;try{new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){noAuto(document)},120)}).observe(document.documentElement,{childList:true,subtree:true})}catch(x){}
noAuto(document);
})();
