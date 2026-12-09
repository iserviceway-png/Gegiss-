
/* ================= MAJ 04/12-J : tableau de bord en direct animé (graphique, anneau, barres, compteurs) ================= */
(function(){
 if(window.__dz)return;window.__dz=1;
 const RM=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})();
 const st=document.createElement('style');st.id='dzCss';
 st.textContent=`
@keyframes dzDraw{from{stroke-dashoffset:var(--L)}to{stroke-dashoffset:0}}
@keyframes dzFade{from{opacity:0}to{opacity:.22}}
@keyframes dzBreath{0%,100%{opacity:.18}50%{opacity:.38}}
@keyframes dzGlow{0%,100%{filter:drop-shadow(0 0 1px #2dd4bf)}50%{filter:drop-shadow(0 0 8px #2dd4bf)}}
@keyframes dzFlow{to{stroke-dashoffset:-14}}
@keyframes dzPt{0%,100%{transform:scale(1)}50%{transform:scale(1.9)}}
@keyframes dzRing{0%{r:3;opacity:.9}100%{r:16;opacity:0}}
@keyframes dzSpin{to{transform:rotate(360deg)}}
@keyframes dzPop{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:scale(1)}}
@keyframes dzGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes dzShine{to{transform:translateX(100%)}}
@keyframes dzSweep{0%{transform:translateX(-100%)}60%,100%{transform:translateX(100%)}}
@keyframes dzBlink{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes dzUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes dzFlash{0%{box-shadow:0 0 0 0 rgba(45,212,191,.8)}100%{box-shadow:0 0 0 14px rgba(45,212,191,0)}}
@keyframes dzNew{0%{background:rgba(45,212,191,.35)}100%{background:transparent}}
@keyframes dzProg{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes dzFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes dzBar{from{transform:scaleY(0)}to{transform:scaleY(1)}}
#v105 .dz-line{stroke-dasharray:var(--L);animation:dzGlow 3s ease-in-out infinite}
#v105.dz-first .dz-line{animation:dzDraw 1.7s ease-out both,dzGlow 3s ease-in-out 1.7s infinite}
#v105 .dz-area{animation:dzBreath 4.5s ease-in-out infinite}
#v105.dz-first .dz-area{animation:dzFade 1.6s ease both,dzBreath 4.5s ease-in-out 1.6s infinite}
#v105 .dz-cons{animation:dzFlow 1.1s linear infinite}
#v105 .dz-pt{transform-box:fill-box;transform-origin:center;animation:dzPt 2.8s ease-in-out infinite;animation-delay:calc(var(--i)*.22s);cursor:pointer}
#v105 .dz-rg{animation:dzRing 2.2s ease-out infinite}
#v105 .dz-tr{filter:drop-shadow(0 0 6px #fff) drop-shadow(0 0 12px #2dd4bf)}
#v105 .dz-ring{transform-box:view-box;transform-origin:70px 70px;animation:dzSpin 45s linear infinite}
#v105 .dz-ring:hover{animation-play-state:paused}
#v105 .dz-seg{transform-box:view-box;transform-origin:70px 70px;transition:filter .2s,transform .2s;cursor:pointer}
#v105 .dz-seg:hover{filter:brightness(1.3) drop-shadow(0 0 5px currentColor);transform:scale(1.07)}
#v105.dz-first .dz-seg{animation:dzPop .8s cubic-bezier(.2,.9,.3,1.2) both;animation-delay:calc(var(--i)*.12s)}
#v105 .bar i{position:relative;overflow:hidden;transform-origin:left}
#v105 .bar i::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translateX(-100%);animation:dzShine 2.4s ease-in-out infinite}
#v105.dz-first .bar i{animation:dzGrow 1.2s cubic-bezier(.2,.8,.2,1) both}
#v105 .kp .c{position:relative;overflow:hidden;transition:transform .25s,box-shadow .25s}
#v105 .kp .c:hover{transform:translateY(-4px);box-shadow:0 8px 22px rgba(45,212,191,.25)}
#v105 .kp .c::before{content:'';position:absolute;left:0;top:0;height:2px;width:100%;background:linear-gradient(90deg,transparent,#2dd4bf,#60a5fa,transparent);transform:translateX(-100%);animation:dzSweep 4s ease-in-out infinite}
#v105 .kp .c:nth-child(2)::before{animation-delay:.6s}#v105 .kp .c:nth-child(3)::before{animation-delay:1.2s}#v105 .kp .c:nth-child(4)::before{animation-delay:1.8s}
#v105 .kp .c .kv{animation:dzFloat 4s ease-in-out infinite}
#v105 .kp .c:nth-child(2) .kv{animation-delay:.5s}#v105 .kp .c:nth-child(3) .kv{animation-delay:1s}#v105 .kp .c:nth-child(4) .kv{animation-delay:1.5s}
#v105.dz-first .kp .c,#v105.dz-first .g2>.c,#v105.dz-first .g3>.c{animation:dzUp .7s cubic-bezier(.2,.8,.2,1) both}
#v105.dz-first .kp .c:nth-child(2){animation-delay:.08s}#v105.dz-first .kp .c:nth-child(3){animation-delay:.16s}#v105.dz-first .kp .c:nth-child(4){animation-delay:.24s}
#v105.dz-first .g2>.c:nth-child(1){animation-delay:.3s}#v105.dz-first .g2>.c:nth-child(2){animation-delay:.4s}#v105.dz-first .g3>.c:nth-child(1){animation-delay:.5s}#v105.dz-first .g3>.c:nth-child(2){animation-delay:.6s}#v105.dz-first .g3>.c:nth-child(3){animation-delay:.7s}
#v105 .kp .c.dz-fl{animation:dzFlash 1.1s ease-out}
#v105 .on{animation:dzBlink 1.7s ease-in-out infinite}
#v105 .fd>div.dz-new{animation:dzNew 2.5s ease-out}
#v105 .fd>div{transition:background .2s,padding-left .2s}#v105 .fd>div:hover{background:rgba(45,212,191,.08);padding-left:6px}
#v105 .dz-live{display:inline-block;margin-left:10px;font:700 11px system-ui;letter-spacing:.08em;color:#fff;background:#dc2626;border-radius:10px;padding:2px 8px;vertical-align:middle;animation:dzBlink 1.4s ease-in-out infinite}
#v105 .dz-prog{height:3px;background:rgba(255,255,255,.08);border-radius:3px;overflow:hidden;margin:2px 0 10px}
#v105 .dz-prog i{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,#2dd4bf,#60a5fa);animation:dzProg 15s linear both}
#v105 tr{transition:background .2s}#v105 tr:hover td{background:rgba(45,212,191,.07)}
.v15k{transition:transform .25s,box-shadow .25s}.v15k:hover{transform:translateY(-4px) scale(1.02)}
.v15k i{display:inline-block;animation:dzFloat 3.2s ease-in-out infinite}
.v15bar1 b{transform-origin:left;animation:dzGrow 1.1s cubic-bezier(.2,.8,.2,1) both}
.mbch{display:flex;align-items:flex-end;gap:5px;height:96px;margin:10px 0 4px;padding:6px 4px 0;border-bottom:1px solid #d6dde4}
.mbch .mbc{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}
.mbch .mbc i{display:block;width:100%;height:var(--h);min-height:2px;border-radius:5px 5px 0 0;background:linear-gradient(180deg,#34d399,#2e7d4f);transform-origin:bottom;animation:dzBar .9s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d);transition:filter .2s}
.mbch .mbc:hover i{filter:brightness(1.2)}
.mbch .mbc span{font-size:10px;color:#5b6b78;margin-top:3px;white-space:nowrap}
@media (prefers-reduced-motion:reduce){#v105 *,#v105 *::before,#v105 *::after,.v15k,.v15k i,.v15bar1 b,.mbch .mbc i{animation:none!important;transition:none!important}}`;
 document.head.appendChild(st);
 const PREV={};let lastTab='',seenFeed={};
 const easeOut=t=>1-Math.pow(1-t,3);
 function countTo(node,from,to,ms){if(RM||from===to){node.data=String(to);return}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);node.data=String(Math.round(from+(to-from)*easeOut(k)));if(k<1)requestAnimationFrame(f)})(t0)}
 function firstNum(el){for(const n of el.childNodes){if(n.nodeType===3&&/^\s*\d+\s*$/.test(n.data))return n}return null}
 function count(el,key){const n=firstNum(el);if(!n)return false;const to=parseInt(n.data,10),has=Object.prototype.hasOwnProperty.call(PREV,key),from=has?PREV[key]:0;PREV[key]=to;if(has&&from===to)return false;n.data=String(from);countTo(n,from,to,has?700:1300);return has}
 const NS='http://www.w3.org/2000/svg';
 function line(svg){if(svg.dataset.dz)return;svg.dataset.dz='1';const ps=svg.querySelectorAll('path');if(ps.length<2)return;const W=520,H=150;
  ps[0].classList.add('dz-area');const p1=ps[1];let L=800;try{L=Math.ceil(p1.getTotalLength())+4}catch(e){}p1.classList.add('dz-line');p1.style.setProperty('--L',L);if(ps[2])ps[2].classList.add('dz-cons');
  const cs=[...svg.querySelectorAll('circle')];cs.forEach((c,i)=>{c.classList.add('dz-pt');c.style.setProperty('--i',i)});
  const last=cs[cs.length-1];
  if(last)svg.insertAdjacentHTML('beforeend',`<circle class="dz-rg" cx="${last.getAttribute('cx')}" cy="${last.getAttribute('cy')}" r="3" fill="none" stroke="#2dd4bf" stroke-width="1.6"/>`);
  if(!RM){svg.insertAdjacentHTML('beforeend',`<defs><linearGradient id="dzSwG" x1="0" x2="1"><stop offset="0" stop-color="#2dd4bf" stop-opacity="0"/><stop offset=".5" stop-color="#9ff7ec" stop-opacity=".28"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></linearGradient></defs><rect x="-70" y="0" width="70" height="${H-24}" fill="url(#dzSwG)" pointer-events="none"><animate attributeName="x" from="-70" to="${W}" dur="5.5s" repeatCount="indefinite"/></rect><circle class="dz-tr" r="4.2" fill="#fff" pointer-events="none"><animateMotion dur="8s" repeatCount="indefinite" rotate="auto" path="${p1.getAttribute('d')}"/></circle>`)}}
 function donut(svg){if(svg.dataset.dz)return;svg.dataset.dz='1';const sh=[...svg.children].filter(x=>/^(path|circle)$/i.test(x.tagName));if(!sh.length)return;
  const g=document.createElementNS(NS,'g');g.setAttribute('class','dz-ring');svg.insertBefore(g,sh[0]);sh.forEach((s,i)=>{s.classList.add('dz-seg');s.style.setProperty('--i',i);g.appendChild(s)});
  const t=svg.querySelector('text');if(t){const n=firstNum(t);if(n){const to=parseInt(n.data,10),has=Object.prototype.hasOwnProperty.call(PREV,'donut'),from=has?PREV.donut:0;PREV.donut=to;if(!has||from!==to){n.data=String(from);countTo(n,from,to,1200)}}}}
 function enhance(){const el=document.getElementById('v105');if(!el)return;
  const tab=(el.querySelector('.tabs .on')||{}).textContent||'';if(tab!==lastTab){lastTab=tab;el.classList.add('dz-first');clearTimeout(el._dzT);el._dzT=setTimeout(()=>el.classList.remove('dz-first'),2600)}
  const h3=el.querySelector('.hd h3');if(h3&&!h3.querySelector('.dz-live'))h3.insertAdjacentHTML('beforeend','<span class="dz-live">● LIVE</span>');
  const hd=el.querySelector('.hd');if(hd&&!(hd.nextElementSibling&&hd.nextElementSibling.classList.contains('dz-prog')))hd.insertAdjacentHTML('afterend','<div class="dz-prog" aria-hidden="true"><i></i></div>');
  el.querySelectorAll('.kp .c').forEach(c=>{const h=(c.querySelector('h4')||{}).textContent||'',kv=c.querySelector('.kv');if(kv&&count(kv,'kp:'+h)){c.classList.remove('dz-fl');void c.offsetWidth;c.classList.add('dz-fl')}});
  el.querySelectorAll('.g2 > .c:nth-child(2) b').forEach((b,i)=>count(b,'bar:'+i));
  el.querySelectorAll('svg[aria-label^="Opérations"]').forEach(line);
  el.querySelectorAll('svg[aria-label^="Répartition"]').forEach(donut);
  const fd=[...el.querySelectorAll('.fd>div')];if(fd.length){const cur={};fd.forEach(d=>{const k=d.textContent.trim().slice(0,90);cur[k]=1;if(Object.keys(seenFeed).length&&!seenFeed[k])d.classList.add('dz-new')});seenFeed=cur}}
 function dash(){document.querySelectorAll('#v15dash .n').forEach(n=>{if(n.dataset.dz)return;count(n,'v15:'+n.id);n.dataset.dz='1'})}
 let tm=0;const run=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{enhance();dash()}catch(e){}},60)};
 new MutationObserver(run).observe(document.body,{childList:true,subtree:true});run();
})();
