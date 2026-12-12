(function(){'use strict';var t=document.getElementById('t'),m=document.getElementById('m');
document.getElementById('go').addEventListener('click',function(){var v=(t.value||'').replace(/\s+/g,'');
if(v.length<32){m.textContent='Jeton trop court (32 caractères minimum). Recopiez-le en entier.';return}
try{localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:v}));t.value='';m.textContent='✅ Enregistré. Retour à la connexion…';setTimeout(function(){location.href='./'},900)}catch(e){m.textContent='Impossible d’enregistrer (navigation privée ?).'}})})();
