
/* En-tête avec logo de l’Église Adventiste en haut à gauche des rapports et statistiques (écran) */
(function(){
 const RX=/^\W*(Rapports?|Statistiques|État financier|Etat financier)/i;
 function decorate(){try{
  if(typeof cur!=='undefined'&&cur==='accueil')return;
  document.querySelectorAll('main .card h2, main .card h3, #fedOut .card h3').forEach(h=>{
   if(h.closest('.nd,#intro,.spl'))return;
   if(!RX.test((h.textContent||'').trim()))return;
   const card=h.closest('.card');if(!card||card.querySelector('.rh'))return;
   if(card.closest('.grid,.g2,.cw-kpis'))return;
   const outer=card.parentElement&&card.parentElement.closest('.card');
   if(outer&&outer.querySelector(':scope > .rh'))return;
   card.insertAdjacentHTML('afterbegin',window.rptHead());
  });
 }catch(e){console.warn('En-tête rapport',e)}}
 let t=0;const mo=new MutationObserver(()=>{if(t)return;t=requestAnimationFrame(()=>{t=0;decorate()})});
 function start(){mo.observe(document.body,{childList:true,subtree:true});decorate()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
