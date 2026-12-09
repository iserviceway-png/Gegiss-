
/* ===== V1.12 : département fédéral « Gestion des biens » — lecture seule des biens enregistrés et archivés ===== */
(function(){
try{
const isBiensDept=r=>!!r&&/bien|audit/i.test(String(r.fedDept||''));
const _d=window.fedDeptDashboard;
window.fedDeptDashboard=function(){const r=window.fedMe&&fedMe();
 if(!isBiensDept(r))return _d.apply(this,arguments);
 if(window.fedCan&&!fedCan('biens_audit','view'))return alert('Le droit « Audit des biens » n’est pas autorisé par l’Admin.');
 const hasPlan=!!(window.fedCan&&(fedCan('plan_action','view')||fedCan('plan_action_print','view')));
 if(hasPlan){_d.apply(this,arguments)}
 else if(typeof admShell==='function'){const E=window.esc||(x=>x);$('root').innerHTML=admShell(`<div class="card admc"><div class=admhd><div><h2>🏠 ${E(r.fedDept)}</h2><p class=mut>Responsable fédéral : ${E(r.nom)} · Fédération : ${E(r.fed)}</p></div></div><div id=fedBiensHost></div><div class=row><button onclick="fedChatUI()">💬 Messagerie</button><button onclick="adminSpaceUI()">← Retour</button><button class=ko onclick="admExit()">🚪 Sortir</button></div></div>`,`<span class=cn>Connecté comme : ${E(r.fedRole||('Directeur '+r.fedDept))} — ${E(r.fed)}</span>`,true,'adminSpaceUI()')}
 else return alert('Affichage indisponible.');
 let host=document.getElementById('fedBiensHost');if(!host){const card=document.querySelector('#root .admc')||document.getElementById('root');host=document.createElement('div');host.id='fedBiensHost';const rows=card.querySelectorAll(':scope > .row');if(rows.length)card.insertBefore(host,rows[rows.length-1]);else card.appendChild(host)}
 host.innerHTML='<div id=fedOut></div>';window.fedBiensAudit('tous')};
}catch(e){console.error('V1.12 :',e)}
})();
