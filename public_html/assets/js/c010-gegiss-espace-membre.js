/* GEGISS - l'ancien espace membre ouvre maintenant la nouvelle page. */
(function(){'use strict';var U='espace-membre-pro-v2.html';window.__ggEmTarget=U;
function go(e){var b=e.target&&e.target.closest&&e.target.closest('#mbPortalBtn');if(!b)return;e.preventDefault();e.stopPropagation();if(window.ggEspaceMembre)window.ggEspaceMembre(U);else location.href=U}
document.addEventListener('click',go,true);
function ouvre(){try{if(/[?&]espace=membre/.test(location.search)||location.hash==='#espace-membre'){setTimeout(function(){if(window.ggEspaceMembre)window.ggEspaceMembre(U);else location.href=U},600)}}catch(e){}}
ouvre();window.addEventListener('hashchange',ouvre);
})();
