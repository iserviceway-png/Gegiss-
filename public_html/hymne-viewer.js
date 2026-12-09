/* GEGISS — visionneuse d'hymnes HTML. Reçoit le fichier depuis l'application (postMessage du parent uniquement) et l'affiche.
   Chargée dans un <iframe sandbox> (sans allow-same-origin) : le fichier ne peut pas accéder aux données de l'application. */
addEventListener('message',function(e){
  if(e.source!==parent||!e.data||e.data.t!=='gegiss-hymne'||typeof e.data.html!=='string')return;
  document.open();document.write(e.data.html);document.close();
});
