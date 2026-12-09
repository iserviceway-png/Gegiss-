
/* ===== GEGISS V1.3 — correctifs demandés : audit admin, séparation par église, remise à zéro des comptes fédéraux ===== */
(function(){
 try{
  if(typeof db==='undefined'||!db)return;
  if(!db.fedAccountsReset){
   const oldIds=(db.fedResp||[]).map(x=>String(x.id||''));
   db.fedResp=[];
   db.fedRespSeeded=1;db.fedPwFixed2=1;db.fedDeptHeadsV1=1;db.fedAccountsReset=1;
   // Retirer les anciens comptes fédéraux des groupes, sans supprimer les groupes ni leur structure.
   (db.fedGroups||[]).forEach(g=>{if(Array.isArray(g.members))g.members=g.members.filter(id=>!oldIds.includes(String(id))&&!/^fp_|^fb_/.test(String(id)));});
   save();
  }
 }catch(e){console.error('Réinitialisation des anciens comptes fédéraux :',e)}
})();
