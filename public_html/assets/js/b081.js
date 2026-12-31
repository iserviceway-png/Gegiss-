
/* =====================================================================
   GEGISS V1.56 — Stabilité du tableau de bord
   - le tableau de bord s'affiche en une seule fois, une fois toutes les cartes en place
   - aucune animation, aucun clignotement, aucun déplacement des cartes après affichage
   ===================================================================== */
(function(){'use strict';if(window.__v56stab)return;window.__v56stab=1;
const G=i=>document.getElementById(i);const CUR=()=>{try{return cur}catch(e){return ''}};
const css=document.createElement('style');css.textContent=`
body.v56acc #main,body.v56acc #main *:not(.pxmc):not(.pxmc *){animation:none!important;transition:none!important}
body.v56acc #main .card:hover,body.v56acc #main .v21t:hover,body.v56acc #main .kpi:hover{transform:none!important}
#main.v56set>*{visibility:hidden!important}
#main.v56set{position:relative;min-height:60vh}
#main.v56set::before{content:"Chargement du tableau de bord…";position:absolute;top:40px;left:0;right:0;text-align:center;color:var(--mut,#6b7a86);font-size:15px;visibility:visible}
`;document.head.appendChild(css);
const seen=new WeakSet();let qT=0,mT=0,armed=false;
let t0=0;function reveal(force){if(!force&&Date.now()-t0<1400){clearTimeout(qT);qT=setTimeout(reveal,Math.max(10,1400-(Date.now()-t0)));return}try{window.v29DashApply&&window.v29DashApply()}catch(e){}const m=G('main');armed=false;clearTimeout(qT);clearTimeout(mT);if(m)m.classList.remove('v56set')}
function arm(){const m=G('main');if(!m)return;armed=true;t0=Date.now();m.classList.add('v56set');clearTimeout(mT);mT=setTimeout(()=>reveal(1),2600);quiet()}
function quiet(){clearTimeout(qT);qT=setTimeout(reveal,450)}
function tick(){const acc=CUR()==='accueil';document.body.classList.toggle('v56acc',acc);if(!acc&&armed)reveal(1)}
const mo=new MutationObserver(recs=>{tick();if(CUR()!=='accueil')return;const m=G('main');if(!m)return;
  let fresh=false,chg=false;
  for(const r of recs){if(r.target!==m)continue;chg=true;r.addedNodes.forEach(n=>{if(n.nodeType===1&&n.classList.contains('hero')&&!seen.has(n)){seen.add(n);fresh=true}})}
  if(fresh&&!armed)arm();else if(armed&&chg)quiet()});
function start(){const m=G('main');if(!m){setTimeout(start,100);return}
  mo.observe(m,{childList:true});new MutationObserver(tick).observe(document.body,{attributes:false,childList:true});
  const h=m.querySelector(':scope > .hero');if(h&&!seen.has(h)){seen.add(h);if(CUR()==='accueil')arm()}tick()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
setInterval(tick,1000);
let lastU='';
function wrapGo(){const og=window.go;if(typeof og!=='function'||og.__v56s)return;const w=function(m){const prev=CUR();const r=og.apply(this,arguments);
  try{const u=(typeof me!=='undefined'&&me)?me.id:'';if(m==='accueil'&&(prev!=='accueil'||u!==lastU)){lastU=u;const h=G('main')&&G('main').querySelector(':scope > .hero');if(h)seen.add(h);arm()}tick()}catch(e){}return r};
  Object.keys(og).forEach(x=>{try{w[x]=og[x]}catch(e){}});w.__v56s=1;window.go=w}
wrapGo();setTimeout(wrapGo,500);setInterval(wrapGo,3000);
})();
