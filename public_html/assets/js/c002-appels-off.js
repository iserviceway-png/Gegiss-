/* GEGISS — Appels Gegiss (audio / vidéo internet) DÉSACTIVÉS et masqués.
   La messagerie (messages, pièces jointes, messages vocaux, groupes) n'est PAS touchée.
   Pour réactiver : GCALL_OFF=false ci-dessous, retirer ce fichier de index.html et définir CALLS_ENABLED=1 côté serveur. */
(function(){'use strict';
if(window.__gcallOff)return;window.__gcallOff=1;
window.GCALL_OFF=true;
var MSG='Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système.';
/* masque tous les boutons d'appel Gegiss (audio, vidéo, « Appeler » des contacts) ; le code d'origine reste en place */
var st=document.createElement('style');
st.textContent='[onclick*="v31Call("],[onclick*="v52Call("],[onclick*="v34Call("],.v31b{display:none!important}';
document.head.appendChild(st);
/* message non bloquant (aucune fenêtre modale qui empêche de continuer) */
function toast(){try{var t=document.getElementById('gcall_toast');if(!t){t=document.createElement('div');t.id='gcall_toast';t.setAttribute('role','status');
  t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:92vw;z-index:100000;background:#16465f;color:#fff;padding:12px 16px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.35);font-size:14px';document.body.appendChild(t)}
  t.textContent=MSG;t.style.display='block';clearTimeout(t._h);t._h=setTimeout(function(){t.style.display='none'},5000)}catch(e){}}
['v31Call','v34Call','v52Call'].forEach(function(n){window[n]=function(){toast();return false}});
window.GCALL_NOTICE=toast;
})();
