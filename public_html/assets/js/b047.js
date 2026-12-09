
(function(){
const _dc=window.dc;
window.dc=function(id,a){
 if(a==='rep'){const d=(db.docs||[]).find(x=>x.id===id);if(!d)return;
  let ok=false;try{ok=isS()||isP()}catch(e){}
  if(!ok)return alert('Seul le secrétariat ou le Pasteur peut répondre au membre.');
  askInput('Réponse au membre','Cette réponse sera visible par le membre dans son espace (« Mes demandes »).',d.rep?d.rep.txt:'',t=>{if(!t)return;d.rep={txt:t,par:me.nom,date:today(),ts:Date.now()};try{log('Réponse au membre : '+(d.mb||d.dep||d.nm||''))}catch(e){}save();go(cur);window.gToast&&gToast('✅ Réponse envoyée au membre')});
  return}
 return _dc.apply(this,arguments)};
})();

