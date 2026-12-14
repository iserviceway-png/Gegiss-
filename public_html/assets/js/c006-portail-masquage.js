/* GEGISS — ajustements d'écran de connexion (rien n'est supprimé : les éléments sont seulement masqués, la structure reste intacte).
   • masque « Connexion des responsables » (ancien formulaire membre), « Espace Chorale — connexion par code de fonction »
     et « Demander la création d'une nouvelle église » ;
   • masque l'ancien bouton « Scanner ma carte » : il est désormais dans le formulaire de connexion membre. */
(function(){'use strict';
function hide(el){if(el&&el.style&&el.style.display!=='none')el.style.display='none'}
function apply(){try{
  hide(document.getElementById('rlBox'));
  ['ggeLk','v46chl'].forEach(function(id){var b=document.getElementById(id);if(b){hide(b);if(b.parentNode&&b.parentNode.tagName==='P'&&b.parentNode.children.length===1)hide(b.parentNode)}});
  hide(document.getElementById('v33scb'));
}catch(e){}}
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('#g2_btnScan');if(!b)return;
  e.preventDefault();
  try{var r=document.getElementById('gcx2');if(r){r.remove();document.documentElement.style.overflow=''}}catch(x){}
  if(typeof window.v33Scan==='function')window.v33Scan()},true);
var t=null;try{new MutationObserver(function(){clearTimeout(t);t=setTimeout(apply,60)}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
apply();
})();
