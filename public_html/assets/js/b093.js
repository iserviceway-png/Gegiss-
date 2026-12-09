
/* ===== V1.61 — Session unique Fédération/Union ↔ Circuit de courrier, formulaire unique, scanner membre ===== */
(function(){
 const LSA='egl_api',SST='egl_fedtok';
 function cfg(){let o={};try{o=JSON.parse(localStorage.getItem(LSA)||'{}')}catch(e){}let base=String(o.base||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base.replace(/\/?$/,'/'),token:String(o.token||''),use:o.use!==false}}
 function haveTok(){try{const o=JSON.parse(sessionStorage.getItem(SST)||'null');return !!(o&&o.exp>Date.now())}catch(e){return false}}
 /* Ouvre la session serveur avec LE MÊME identifiant / mot de passe (aucun second formulaire, aucun compte dupliqué). */
 async function srvAuth(login,pw){const c=cfg();if(!c.token||!c.base||!login||!pw)return null;
  try{const r=await fetch(c.base+'fed_auth.php',{method:'POST',headers:{'Authorization':'Bearer '+c.token,'Content-Type':'application/json'},body:JSON.stringify({login:login,password:pw}),credentials:'omit'});
   const j=await r.json().catch(()=>({}));if(!r.ok||!j.token)return null;
   sessionStorage.setItem(SST,JSON.stringify({token:j.token,exp:Date.now()+(j.expires_in-60)*1000,who:(j.account.nom||'')+' — '+(j.account.role||'')}));return j.account}catch(e){return null}}
 window.gSrvAuth=srvAuth;
 /* 1) Connexion principale : compte local → comportement inchangé ; identifiant absent en local mais connu du serveur (réceptionniste, archiviste, secrétaire de direction…) → circuit directement */
 const L0=window.login;
 if(typeof L0==='function'&&!L0.__v161){
  const W=function(){try{reload()}catch(e){}const le=document.getElementById('lg'),pe=document.getElementById('pw'),l=le?le.value.trim():'',pw=pe?pe.value:'';
   const u=(db.users||[]).find(x=>x.login&&x.login.toLowerCase()===l.toLowerCase());
   if(!u&&l&&pw&&cfg().token){const er=document.getElementById('le');if(er)er.textContent='Vérification…';
    return srvAuth(l,pw).then(a=>{if(!a){if(er)er.textContent='Identifiant inconnu ou mot de passe incorrect.';return}
      window._srvOnly=a;document.getElementById('le')&&(document.getElementById('le').textContent='');if(window.crc)window.crc.open()});}
   return L0.apply(this,arguments)};
  W.__v161=1;window.login=W;try{login=W}catch(e){}
 }
 /* 2) Espace Fédération / Union : même identifiant → session serveur silencieuse */
 const FA=window.fedAdminLogin;
 document.addEventListener('click',function(ev){const b=ev.target.closest&&ev.target.closest('button');if(!b)return;const n=document.getElementById('fa_nom'),p=document.getElementById('fa_pw');if(n&&p&&n.value&&p.value){window._lastFedCred={l:n.value.trim(),p:p.value,t:Date.now()}}},true);
 document.addEventListener('input',function(ev){const n=document.getElementById('fa_nom'),p=document.getElementById('fa_pw');if(n&&p&&ev.target&&(ev.target===n||ev.target===p)&&n.value&&p.value)window._lastFedCred={l:n.value.trim(),p:p.value,t:Date.now()}},true);
 document.addEventListener('keydown',function(ev){if(ev.key!=='Enter')return;const n=document.getElementById('fa_nom'),p=document.getElementById('fa_pw');if(n&&p&&n.value&&p.value)window._lastFedCred={l:n.value.trim(),p:p.value,t:Date.now()}},true);
 setInterval(()=>{const c=window._lastFedCred;if(c&&window._fedSession&&!haveTok()){window._lastFedCred=null;srvAuth(c.l,c.p).then(a=>{if(!a){const f=window.fedRespFind&&window.fedRespFind(c.l);if(f&&f.login&&f.login!==c.l)srvAuth(f.login,c.p)}})}else if(c&&Date.now()-c.t>120000)window._lastFedCred=null},400);
 /* 3) Bouton « Circuit de courrier » : réutilise la session ; jamais de second formulaire sauf expiration */
 const CO=window.crc&&window.crc.open;
 if(CO&&!CO.__v161){window.crc.open=function(){return CO.apply(this,arguments)};window.crc.open.__v161=1}
 /* Sortie de l'accès « circuit seul » : retour à l'écran de connexion et fin de session serveur */
 document.addEventListener('click',function(ev){const b=ev.target.closest&&ev.target.closest('#crcCl');if(b&&window._srvOnly){window._srvOnly=null;try{sessionStorage.removeItem(SST)}catch(e){}setTimeout(()=>{try{loginUI()}catch(e){}},50)}},true);
})();
