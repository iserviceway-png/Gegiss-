
(function(){
const PEND='À valider par le Pasteur';
const nz=s=>{try{return ensNorm(s)}catch(e){return String(s||'').toLowerCase()}};
const mine=()=>{try{return curEgl()}catch(e){return ''}};
const canVal=()=>{try{return isP()||(me&&(me.role==='admin'||GL(['secretariat'],'edit')))}catch(e){return false}};
const _vc=V.correspondance;
if(typeof _vc==='function')V.correspondance=function(){const full=db.corr,my=nz(mine());
 try{db.corr=full.filter(x=>!(x.st===PEND&&nz(x.a)===my&&nz(x.de)!==my))}catch(e){}
 let h;try{h=_vc.apply(this,arguments)}finally{db.corr=full}
 try{full.filter(x=>x.st===PEND&&nz(x.de)===my).forEach(x=>{const k='<b>'+x.ref+' : '+esc(x.objet)+'</b><span class=tag>'+PEND+'</span>';
  const add=canVal()?`<span><button class=ok onclick="corrOk('${x.id}')">✅ Valider et envoyer</button> <button class=ko onclick="corrRef('${x.id}')">❌ Refuser</button></span>`:'<small class=mut>⏳ En attente de la validation du Pasteur avant envoi</small>';
  h=h.replace(k,k+add)});
  full.filter(x=>x.st==='Refusé'&&x.note&&nz(x.de)===my).forEach(x=>{const k='<b>'+x.ref+' : '+esc(x.objet)+'</b><span class=tag>Refusé</span>';h=h.replace(k,k+'<small class=mut>Motif : '+esc(x.note)+'</small>')})}catch(e){}
 return h};
window.corrOk=function(id){const x=(db.corr||[]).find(c=>c.id===id);if(!x||!canVal())return alert('Seul le Pasteur peut valider ce courrier.');
 askInput('Validation pastorale','Saisissez votre nom pour valider et envoyer ce courrier à '+x.a+'.',me.nom,sg=>{if(!sg)return;x.st='Envoyé';x.approved=true;x.approvedBy=me.nom;x.sig=sg;x.approvedAt=Date.now();x.ts=Date.now();try{log('Courrier inter-églises validé et envoyé à '+x.a+' : '+x.ref)}catch(e){}save();go('correspondance');window.gToast&&gToast('✅ Courrier envoyé à '+x.a)})};
window.corrRef=function(id){const x=(db.corr||[]).find(c=>c.id===id);if(!x||!canVal())return alert('Seul le Pasteur peut refuser ce courrier.');
 askInput('Motif du refus','Expliquez pourquoi ce courrier n’est pas envoyé.','',n=>{if(!n)return;x.st='Refusé';x.note=n;x.approved=false;try{log('Courrier inter-églises refusé : '+x.ref)}catch(e){}save();go('correspondance')})};
})();
