/* GEGISS — clé d'application automatique : sur un nouvel appareil, le site récupère lui-même sa clé (si CLEF_AUTO=1 côté serveur).
   Rien à saisir ; si le serveur ne l'a pas activée, ce script ne fait rien. */
(function(){'use strict';
function lire(){try{return JSON.parse(localStorage.getItem('egl_api')||'{}')}catch(e){return{}}}
var c=lire();if(c&&c.token&&String(c.token).length>=32)return;
if(!/^https?:$/.test(location.protocol))return;
fetch('api/clef.php',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){
  if(!j||!j.ok||!j.token)return;
  try{localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:j.token}))}catch(e){return}
  try{if(!sessionStorage.getItem('egl_clef_rl')){sessionStorage.setItem('egl_clef_rl','1');location.reload()}}catch(e){}
}).catch(function(){});
})();
