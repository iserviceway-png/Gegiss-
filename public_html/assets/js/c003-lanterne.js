/* GEGISS — Lanterne du menu : une lampe suspendue à une corde suit le curseur (ou le doigt) le long de la liste des
   modules et vient éclairer celui qui est le plus proche. Ajout purement visuel : aucun module, identifiant ni route n'est modifié.
   Désactivation : window.GLANTERNE_OFF=true avant ce fichier, ou retirer sa ligne de index.html. */
(function(){'use strict';
if(window.__glLamp||window.GLANTERNE_OFF)return;window.__glLamp=1;
var reduce=false;try{reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
var st=document.createElement('style');
st.textContent=
'#gl_rope,#gl_lamp{position:fixed;pointer-events:none;z-index:6;display:none}'+
'#gl_rope{width:2px;margin-left:-1px;background:linear-gradient(#7d868d,#4d565c);border-radius:1px}'+
'#gl_lamp{width:30px;height:50px;margin-left:-15px;transform-origin:50% 0}'+
'#gl_halo{position:absolute;left:-45px;top:-18px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(255,200,100,.55),rgba(255,170,60,.18) 45%,transparent 70%);animation:glflick 2.4s ease-in-out infinite}'+
'#gl_lamp svg{position:absolute;left:0;top:0;overflow:visible}'+
'.gl_flame{transform-origin:50% 100%;animation:glflame 1.3s ease-in-out infinite}'+
'@keyframes glflick{0%,100%{opacity:.85}45%{opacity:1}70%{opacity:.7}}'+
'@keyframes glflame{0%,100%{transform:scale(1,1)}50%{transform:scale(.92,1.08)}}'+
'#nav a.gl-lit,#nav button.gl-lit{background-image:radial-gradient(ellipse 190px 80px at calc(100% - 22px) 50%,rgba(255,196,96,.50),rgba(255,196,96,.14) 58%,transparent 78%)!important;text-shadow:0 0 12px rgba(255,170,50,.7);transition:text-shadow .25s}'+
'@media (prefers-reduced-motion:reduce){#gl_halo,.gl_flame{animation:none}}';
document.head.appendChild(st);

var rope,lamp,cur=null,curId='',curSec='',y=0,ty=0,vy=0,ang=0,raf=0,shown=false;
function mk(){
  if(lamp)return;
  rope=document.createElement('div');rope.id='gl_rope';
  lamp=document.createElement('div');lamp.id='gl_lamp';lamp.setAttribute('aria-hidden','true');
  lamp.innerHTML='<div id="gl_halo"></div>'+
   '<svg width="30" height="50" viewBox="0 0 30 50"><defs><linearGradient id="gl_gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset="1" stop-color="#ffb347"/></linearGradient></defs>'+
   '<circle cx="15" cy="3" r="2.6" fill="none" stroke="#3b4248" stroke-width="1.6"/>'+
   '<path d="M7 12 L15 6 L23 12 Z" fill="#2b3237"/><rect x="6" y="11.5" width="18" height="2.4" rx="1" fill="#3b4248"/>'+
   '<path d="M8 14 H22 L24 40 H6 Z" fill="url(#gl_gl)" opacity=".92"/>'+
   '<path d="M8 14 L6 40 M22 14 L24 40 M15 14 V40" stroke="#2b3237" stroke-width="1.2" fill="none"/>'+
   '<path class="gl_flame" d="M15 22 C19 27 18 33 15 36 C12 33 11 27 15 22 Z" fill="#fff6d6"/>'+
   '<rect x="5" y="40" width="20" height="4.5" rx="1.4" fill="#2b3237"/><rect x="9" y="44.5" width="12" height="2.5" rx="1" fill="#3b4248"/></svg>';
  document.body.appendChild(rope);document.body.appendChild(lamp);
}
function navEl(){var n=document.getElementById('nav');if(!n)return null;var r=n.getBoundingClientRect();var cs=getComputedStyle(n);return r.right>40&&r.width>60&&cs.display!=='none'&&cs.visibility!=='hidden'?{n:n,r:r}:null}
function lit(a){
  var old=document.querySelectorAll('#nav .gl-lit');for(var i=0;i<old.length;i++)if(old[i]!==a)old[i].classList.remove('gl-lit');
  if(a){a.classList.add('gl-lit');curId=a.id||'';curSec=a.getAttribute('data-sec')||'';cur=a}
}
function centerY(a){var r=a.getBoundingClientRect();return r.top+r.height/2}
function frame(){
  raf=0;var N=navEl();if(!N){hide();return}
  if(cur&&!cur.isConnected){cur=curId?document.getElementById(curId):(curSec?document.querySelector('#nav [data-sec="'+curSec+'"]'):null);if(cur)cur.classList.add('gl-lit')}
  if(cur){var nr=N.r,cr=cur.getBoundingClientRect();
    /* la lampe reste dans la zone visible de la liste */
    ty=Math.max(nr.top+34,Math.min(nr.bottom-26,cr.top+cr.height/2-22))}
  var k=reduce?1:0.16,d=ty-y;vy=d*k;y+=vy;
  ang+=((-vy*1.6)-ang)*.25;if(reduce)ang=0;ang=Math.max(-14,Math.min(14,ang));
  var x=N.r.right-34;
  rope.style.left=x+'px';rope.style.top=N.r.top+'px';rope.style.height=Math.max(0,y-N.r.top)+'px';
  lamp.style.left=x+'px';lamp.style.top=y+'px';lamp.style.transform='rotate('+ang.toFixed(2)+'deg)';
  if(!shown){rope.style.display=lamp.style.display='block';shown=true}
  if(Math.abs(ty-y)>.4||Math.abs(ang)>.2)raf=requestAnimationFrame(frame);
}
function kick(){if(!raf)raf=requestAnimationFrame(frame)}
function hide(){if(!lamp)return;rope.style.display=lamp.style.display='none';shown=false;var o=document.querySelectorAll('#nav .gl-lit');for(var i=0;i<o.length;i++)o[i].classList.remove('gl-lit')}
/* lien le plus proche du pointeur dans la liste (distance verticale au centre de chaque module) */
function nearest(N,py){
  var L=N.n.querySelectorAll('a,button.v55sb'),best=null,bd=1e9;
  for(var i=0;i<L.length;i++){var a=L[i];var r=a.getBoundingClientRect();if(r.height<4||r.width<4)continue;var d=Math.abs(py-(r.top+r.height/2));if(d<bd){bd=d;best=a}}
  return best}
function move(ev){
  var N=navEl();if(!N){if(shown)hide();return}
  var t=ev.touches&&ev.touches[0]?ev.touches[0]:ev,px=t.clientX,py=t.clientY;
  var inside=px>=N.r.left-6&&px<=N.r.right+30&&py>=N.r.top&&py<=N.r.bottom;
  if(!inside){return}                       /* hors liste : la lampe reste auprès du dernier module éclairé */
  mk();var a=nearest(N,py);if(!a)return;
  if(!shown){y=Math.max(N.r.top+34,Math.min(N.r.bottom-26,centerY(a)-22));ty=y}
  lit(a);kick()}
document.addEventListener('mousemove',move,{passive:true});
document.addEventListener('touchstart',move,{passive:true});
document.addEventListener('touchmove',move,{passive:true});
document.addEventListener('focusin',function(e){var a=e.target&&e.target.closest?e.target.closest('#nav a,#nav button.v55sb'):null;if(!a)return;var N=navEl();if(!N)return;mk();if(!shown){y=ty=Math.max(N.r.top+34,Math.min(N.r.bottom-26,centerY(a)-22))}lit(a);kick()});
document.addEventListener('scroll',function(e){if(shown&&e.target&&e.target.id==='nav')kick()},true);
window.addEventListener('resize',function(){if(shown)kick()});
/* le menu se referme (glissement hors écran) : on range la lampe */
setInterval(function(){if(shown&&!navEl())hide()},700);
})();
