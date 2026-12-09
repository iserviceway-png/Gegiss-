
/* ===== Correctif : « nz is not defined » (bouton Enregistrer des Activités et autres formulaires) ===== */
if(typeof window.nz!=='function')window.nz=function(t){return String(t==null?'':t).replace(/[’‘`´]/g,"'").normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()};

