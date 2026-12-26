/* GEGISS — Régie des annonces : tableau de bord · préparation · projection · effets lumineux.
   Module autonome : aucune route, aucun identifiant ni aucune donnée de GEGISS n'est modifié. */
(function(){'use strict';
var root=document.getElementById('gannonces');if(!root||root.__ga)return;root.__ga=1;
var KEY='gegiss_annonces_v1';
var INAPP=root.getAttribute('data-inapp')==='1';
var STAGE_CSS=".gp{--bg1:#0b1b3a;--bg2:#1a3f86;--fg:#f4f7ff;--acc:#ffc857;--accrgb:255,200,87;--dim:rgba(255,255,255,.55);--scrim:rgba(0,0,0,.34);--shade:rgba(0,0,0,.52);--tsh:0 .06em .5em rgba(0,0,0,.55);--ad:.8s;--u:7px;position:relative;width:100%;aspect-ratio:16/9;max-height:80vh;background:radial-gradient(120% 120% at 15% 0%,var(--bg2),var(--bg1));color:var(--fg);font-family:system-ui,\"Segoe UI\",Roboto,Arial,sans-serif;overflow:hidden;border-radius:14px;box-sizing:border-box;display:flex;flex-direction:column;user-select:none}\n.gp.gp-full,.gp:fullscreen{aspect-ratio:auto;max-height:none;height:100vh;border-radius:0}\n.gp:-webkit-full-screen{aspect-ratio:auto;max-height:none;height:100vh;width:100vw;border-radius:0}\n.gp>*{position:absolute}\n.gp-bgimg{inset:0;background-size:cover;background-position:center;display:none}\n.gp-bgshade{inset:0;background:var(--shade);display:none}\n.gp-fx{inset:0;width:100%;height:100%;display:none;pointer-events:none}\n.gp-halo{left:50%;top:46%;width:62%;height:56%;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(var(--accrgb),.34),rgba(var(--accrgb),.1) 55%,transparent);pointer-events:none;animation:gphalo 6s ease-in-out infinite;display:none}\n@keyframes gphalo{0%,100%{opacity:.7;transform:translate(-50%,-50%) scale(.96)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}\n.gp-scrim{inset:0;background:radial-gradient(75% 65% at 50% 50%,var(--scrim),transparent 85%);pointer-events:none}\n.gp-burst{inset:0;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.55),transparent 60%);opacity:0;pointer-events:none}\n.gp-burst.go{animation:gpburst 1.1s ease-out}\n@keyframes gpburst{0%{opacity:.7}100%{opacity:0}}\n.gp-flora{inset:0;pointer-events:none;display:none}\n.gp-flora .fl{position:absolute;width:calc(var(--u)*17);height:calc(var(--u)*17);opacity:.88;transform-origin:50% 50%;animation:gpsway 7s ease-in-out infinite}\n.gp-flora .fl svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.gp-flora .fl svg:first-child{transform:translate(35%,25%) rotate(-30deg) scale(.8);opacity:.9}\n.gp-flora .a{left:calc(var(--u)*-4);top:calc(var(--u)*-4)}\n.gp-flora .b{right:calc(var(--u)*-4);top:calc(var(--u)*-4);animation-delay:-2s}\n.gp-flora .c{left:calc(var(--u)*-4);bottom:calc(var(--u)*-4);animation-delay:-4s}\n.gp-flora .d{right:calc(var(--u)*-4);bottom:calc(var(--u)*-4);animation-delay:-1s}\n@keyframes gpsway{0%,100%{transform:rotate(-4deg) scale(1)}50%{transform:rotate(5deg) scale(1.05)}}\n.gp-bar{left:0;right:0;top:0;height:calc(var(--u)*.9);min-height:4px;background:rgba(127,127,127,.25)}\n.gp-bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .45s ease}\n.gp-count{z-index:3;right:calc(var(--u)*3);top:calc(var(--u)*2.4);font-size:calc(var(--u)*2.1);color:var(--dim);font-weight:600;text-shadow:var(--tsh)}\n.gp-logo{z-index:3;left:calc(var(--u)*3);top:calc(var(--u)*2.4);height:calc(var(--u)*9);max-width:calc(var(--u)*24);object-fit:contain}\n.gp-logo[hidden]{display:none}\n.gp-stage{inset:0;display:flex;flex-direction:column;justify-content:center;padding:calc(var(--u)*12) calc(var(--u)*8) calc(var(--u)*13);min-height:0;text-shadow:var(--tsh)}\n.gp[data-va=top] .gp-stage{justify-content:flex-start}\n.gp[data-al=center] .gp-stage{align-items:center;text-align:center}\n.gp-meta{display:flex;flex-wrap:wrap;gap:calc(var(--u)*1.2);margin-bottom:calc(var(--u)*2);min-height:calc(var(--u)*3)}\n.gp[data-al=center] .gp-meta{justify-content:center}\n.gp-meta .chip{font-size:calc(var(--u)*2.7);font-weight:700;letter-spacing:.04em;padding:calc(var(--u)*.6) calc(var(--u)*1.8);border-radius:999px;border:calc(var(--u)*.25) solid rgba(var(--accrgb),.75);background:rgba(0,0,0,.18);color:var(--fg)}\n.gp-meta .chip.dp{background:var(--acc);color:#111;border-color:var(--acc);text-transform:uppercase;letter-spacing:.1em;text-shadow:none}\n.gp[data-look=ensemble] .gp-meta .chip.tm,.gp[data-look=ensemble] .gp-meta .chip.pl,.gp[data-look=convention] .gp-meta .chip.dt{font-size:calc(var(--u)*3.3)}\n.gp-title{margin:0 0 calc(var(--u)*2);font-size:calc(var(--u)*8);line-height:1.08;font-weight:800;letter-spacing:-.01em;color:var(--fg)}\n.gp[data-look=mariage] .gp-title{font-weight:400;font-size:calc(var(--u)*9.5)}\n.gp-sub{font-size:calc(var(--u)*3);font-weight:600;color:var(--acc);margin-bottom:calc(var(--u)*1.2);min-height:0}\n.gp-sub:empty,.gp-desc:empty{display:none}\n.gp-desc{font-size:calc(var(--u)*2.8);color:var(--fg);opacity:.85;font-style:italic;margin-bottom:calc(var(--u)*2.4);max-width:85%}\n.gp-pts{list-style:none;margin:0;padding:0;display:grid;gap:calc(var(--u)*1.6);max-width:100%}\n.gp-pts li{display:grid;grid-template-columns:calc(var(--u)*6) 1fr;gap:calc(var(--u)*1.6);align-items:start;line-height:1.25;font-size:calc(var(--u)*5);text-align:left}\n.gp-pts.gp-nm li{font-size:calc(var(--u)*4)}.gp-pts.gp-ns li{font-size:calc(var(--u)*3.1)}\n.gp-pts .no{display:flex;align-items:center;justify-content:center;width:1.2em;height:1.2em;border-radius:50%;border:.07em solid var(--acc);color:var(--acc);font-weight:800;font-size:.8em;text-shadow:none}\n.gp-pts li.old{opacity:.68}.gp-pts li.cur{opacity:1}\n.gp-ctl{left:0;right:0;bottom:0;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;padding:10px;background:linear-gradient(transparent,rgba(0,0,0,.62));transition:opacity .35s;z-index:5;text-shadow:none}\n.gp.gp-idle .gp-ctl{opacity:0;pointer-events:none}.gp.gp-idle{cursor:none}\n.gp-ctl button,.gp-ctl select{font:inherit;font-size:14px;font-weight:600;color:#fff;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);border-radius:9px;padding:6px 11px;cursor:pointer}\n.gp-ctl button:hover{background:rgba(255,255,255,.3)}.gp-ctl select option{color:#000}\n.gp-ctl button.on{background:var(--acc);color:#111;border-color:var(--acc)}\n/* transitions */\n.gp .re,.gp-pts li.in{animation:var(--tr,gpfondu) var(--ad) cubic-bezier(.2,.7,.2,1) both}\n.gp-tr-fondu{--tr:gpfondu}.gp-tr-glisse{--tr:gpglisse}.gp-tr-zoom{--tr:gpzoom}.gp-tr-flou{--tr:gpflou}\n.gp-tr-aucune .re,.gp-tr-aucune .gp-pts li.in{animation:none}\n@keyframes gpfondu{from{opacity:0;transform:translateY(calc(var(--u)*2))}to{opacity:1;transform:none}}\n@keyframes gpglisse{from{opacity:0;transform:translateX(calc(var(--u)*-8))}to{opacity:1;transform:none}}\n@keyframes gpzoom{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}\n@keyframes gpflou{from{opacity:0;filter:blur(calc(var(--u)*1.4))}to{opacity:1;filter:none}}\n/* titre cin\u00e9matographique (niveau spectaculaire) */\n.gp-cine .gp-title.re{animation:gpcine calc(var(--ad)*1.8) cubic-bezier(.2,.7,.2,1) both}\n@keyframes gpcine{0%{opacity:0;letter-spacing:.35em;filter:blur(calc(var(--u)*1.2))}60%{opacity:1;filter:none}100%{letter-spacing:-.01em;opacity:1;filter:none;text-shadow:0 0 .5em rgba(var(--accrgb),.65)}}\n.gp-safe *,.gp-safe .re,.gp-safe .gp-pts li.in{animation:none!important;transition:none!important}\n.gp-safe .gp-halo,.gp-safe .gp-fx,.gp-safe .gp-flora,.gp-safe .gp-burst{display:none!important}\n@media (prefers-reduced-motion:reduce){.gp *{animation:none!important;transition:none!important}.gp-halo,.gp-flora{display:none!important}}\n.gp-ctl select{width:auto;max-width:200px}\n.gp-ctl button{width:auto}\n@media (max-width:700px){\n.gp:not(.gp-full):not(:fullscreen){aspect-ratio:3/4;max-height:none}\n.gp:not(.gp-full):not(:fullscreen) .gp-stage{padding:calc(var(--u)*9) calc(var(--u)*5) calc(var(--u)*26)}\n.gp-ctl{gap:4px;padding:6px}\n.gp-ctl button,.gp-ctl select{font-size:12px;padding:5px 7px}\n.gp-ctl select{max-width:46vw}\n}\n";
/* ───────────── Lecteur de projection + moteur d'effets lumineux (autonome : recopié tel quel dans le diaporama exporté) ───────────── */
function GPlayer(root,items,opts){
  opts=opts||{};
  var cust=opts.cust||{},autoSec=+opts.auto||8,steps=[],idx=0,timer=null,idleT=null,dead=false,palOv='auto',intOv='auto',lastA=-1;
  var P={nuit:['#01030c','#0c1638','#ffffff','#ffd27a'],aube:['#fff8ea','#ffe2ad','#2b2113','#c2410c'],foret:['#06221a','#17583e','#effaf3','#9be37a'],pourpre:['#1c0b34','#4a1d84','#f6efff','#d8c2ff'],royal:['#071a45','#1d44a0','#ffffff','#ffe08a'],bordeaux:['#2a0c1a','#6a1f45','#fff4f6','#f7d9a0'],scene:['#0b0318','#3b0f58','#ffffff','#ffd24d'],ardoise:['#0f2133','#1f4b73','#f3f8ff','#8fd0ff']};
  var FONTS={moderne:'system-ui,"Segoe UI",Roboto,Arial,sans-serif',classique:'Georgia,"Times New Roman",serif',elegante:'"Palatino Linotype",Palatino,"Book Antiqua",serif',humaniste:'"Trebuchet MS",Verdana,sans-serif'};
  var SCRIPT='"Segoe Script","Brush Script MT","Lucida Handwriting",cursive';
  var FX={
    veillee:{beams:{n:5,cols:['255,236,180','255,255,255'],a:.17,w:.2,spread:.55,sway:.22,sp:.35,fan:0},part:[{k:'dust',cols:['255,225,150','255,255,255'],n:[0,40,120]}],halo:1},
    mariage:{beams:null,part:[{k:'petal',cols:['255,205,222','255,242,246'],n:[0,24,56]},{k:'spark',cols:['255,226,165','255,255,255'],n:[0,40,100]}],halo:1.25,flora:1},
    ensemble:{beams:{n:4,cols:['255,250,226','255,216,122'],a:.15,w:.24,spread:.4,sway:.16,sp:.3,fan:0},part:[{k:'dust',cols:['255,255,255','255,226,150'],n:[0,30,90]}],halo:1},
    special:{beams:{n:7,cols:['214,196,255','255,255,255'],a:.14,w:.11,spread:.75,sway:.1,sp:.25,fan:1},part:[{k:'orb',cols:['200,180,255','255,255,255'],n:[0,18,46]},{k:'dust',cols:['230,220,255'],n:[0,24,60]}],halo:1},
    convention:{beams:{n:6,cols:['255,212,92','255,90,205','96,206,255'],a:.21,w:.13,spread:.95,sway:.75,sp:.9,fan:0},part:[{k:'spark',cols:['255,216,100','255,120,215','120,215,255','255,255,255'],n:[0,56,150]}],halo:1},
    sobre:{beams:{n:1,cols:['180,215,255'],a:.08,w:.42,spread:.2,sway:.06,sp:.2,fan:0},part:[],halo:.6}
  };
  items=(items||[]).filter(Boolean);
  items.forEach(function(it,a){var n=(it.points||[]).length;for(var k=0;k<=n;k++)steps.push([a,k]);});
  var reduce=false;try{reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var safe=!!cust.safe||reduce;
  root.innerHTML='';
  var el=document.createElement('div');
  el.innerHTML='<div class="gp-bgimg"></div><div class="gp-bgshade"></div><canvas class="gp-fx"></canvas><div class="gp-halo"></div><div class="gp-flora"></div><div class="gp-scrim"></div><div class="gp-burst"></div><div class="gp-bar"><i></i></div><div class="gp-count"></div><img class="gp-logo" alt="" hidden><div class="gp-stage"><div class="gp-meta"></div><h1 class="gp-title"></h1><div class="gp-sub"></div><div class="gp-desc"></div><ol class="gp-pts"></ol></div>'+
   '<div class="gp-ctl"><button type="button" data-a="first" title="Début (Début)">⏮</button><button type="button" data-a="prev" title="Précédent (←)">◀ Précédent</button><button type="button" data-a="next" title="Suivant (→ ou Espace)">Suivant ▶</button><button type="button" data-a="last" title="Fin (Fin)">⏭</button>'+
   '<button type="button" data-a="auto" title="Lecture automatique (A)">▶ Auto</button>'+
   '<select data-a="theme" aria-label="Thème"><option value="auto">Thème : auto</option><option value="nuit">Nuit &amp; or</option><option value="aube">Aube</option><option value="foret">Forêt</option><option value="pourpre">Pourpre</option><option value="royal">Bleu royal</option><option value="bordeaux">Bordeaux &amp; or</option><option value="scene">Scène</option><option value="ardoise">Ardoise</option></select>'+
   '<select data-a="int" aria-label="Intensité"><option value="auto">Intensité : auto</option><option value="0">Standard</option><option value="1">Élégant</option><option value="2">Spectaculaire</option></select>'+
   '<button type="button" data-a="fs" title="Plein écran (F)">⛶ Plein écran</button>'+(opts.onExit?'<button type="button" data-a="exit">✕ Fermer</button>':'')+'</div>';
  el.className='gp'+(opts.full?' gp-full':'');
  root.appendChild(el);
  var $=function(s){return el.querySelector(s)};
  var bar=$('.gp-bar i'),count=$('.gp-count'),meta=$('.gp-meta'),title=$('.gp-title'),sub=$('.gp-sub'),desc=$('.gp-desc'),ul=$('.gp-pts'),selT=$('select[data-a=theme]'),selI=$('select[data-a=int]'),btnAuto=$('button[data-a=auto]');
  var cv=$('.gp-fx'),ctx=null,halo=$('.gp-halo'),flora=$('.gp-flora'),burst=$('.gp-burst'),logo=$('.gp-logo'),bgimg=$('.gp-bgimg'),bgshade=$('.gp-bgshade');
  try{ctx=cv.getContext('2d')}catch(e){ctx=null}
  if(cust.logo){logo.src=cust.logo;logo.hidden=false}
  if(cust.bg){bgimg.style.backgroundImage='url("'+cust.bg+'")';bgimg.style.display='block';bgshade.style.display='block'}
  function hex2rgb(h){h=String(h||'').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];var n=parseInt(h,16);return isNaN(n)?[255,210,122]:[(n>>16)&255,(n>>8)&255,n&255]}
  function mix(h,w,t){var a=hex2rgb(h),b=hex2rgb(w);return 'rgb('+a.map(function(v,i){return Math.round(v+(b[i]-v)*t)}).join(',')+')'}
  function fmtDate(d){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');if(!m)return d||'';try{return new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(e){return d}}
  function fit(){var h=el.clientHeight||360,w=el.clientWidth||640;el.style.setProperty('--u',(h/100)+'px');resizeCv(w,h)}

  /* —— style résolu de l'annonce courante —— */
  var cur=null,fxCfg=null,parts=[],tt=0,raf=0,lastTs=0,slow=0,frames=0,scale=1,fxOn=false;
  function styleOf(it){
    var st=it.st||{},look=FX[st.look]?st.look:'sobre',pal=palOv!=='auto'?palOv:(P[st.pal]?st.pal:'ardoise'),inten=intOv!=='auto'?+intOv:(+st.int||0);
    return{look:look,pal:pal,int:inten,trans:st.trans||'fondu',dur:+st.dur||.8};
  }
  function applyStyle(it){
    var s=styleOf(it),c=P[s.pal].slice();
    if(cust.accent)c[3]=cust.accent;
    if(cust.bgcol){c[0]=cust.bgcol;c[1]=mix(cust.bgcol,'#ffffff',.22)}
    var light=s.pal==='aube'&&!cust.bgcol,rgb=hex2rgb(c[3]);
    el.style.setProperty('--bg1',c[0]);el.style.setProperty('--bg2',c[1]);el.style.setProperty('--fg',c[2]);el.style.setProperty('--acc',c[3]);el.style.setProperty('--accrgb',rgb.join(','));
    el.style.setProperty('--dim',light?'rgba(43,33,19,.5)':'rgba(255,255,255,.55)');
    el.style.setProperty('--scrim',light?'rgba(255,255,255,.4)':'rgba(0,0,0,.34)');
    el.style.setProperty('--shade',light?'rgba(255,255,255,.5)':'rgba(0,0,0,.52)');
    el.style.setProperty('--tsh',light?'0 .05em .4em rgba(255,255,255,.7)':'0 .06em .5em rgba(0,0,0,.55)');
    el.style.setProperty('--ad',(safe?0:s.dur)+'s');
    var f=cust.font||'auto',body=FONTS.moderne,tfont=null;
    if(f==='auto'){if(s.look==='mariage')tfont=SCRIPT}else if(f==='calligraphique'){tfont=SCRIPT;body=FONTS.classique}else if(FONTS[f])body=FONTS[f];
    el.style.fontFamily=body;title.style.fontFamily=tfont||'';
    el.setAttribute('data-look',s.look);el.setAttribute('data-int',String(s.int));
    el.setAttribute('data-al',cust.align==='left'?'left':'center');el.setAttribute('data-va',cust.valign==='top'?'top':'center');
    el.classList.toggle('gp-safe',safe);el.classList.toggle('gp-light',light);
    halo.style.display=(s.int>=1||s.look!=='sobre')&&!safe?'block':'none';
    halo.style.animationDuration=(s.int>=2?3.6:6)+'s';
    var h=FX[s.look].halo||1;halo.style.width=(62*h)+'%';halo.style.height=(56*h)+'%';halo.style.opacity=s.int>=1?'1':'.55';
    el.className=el.className.replace(/\bgp-tr-\w+/g,'').replace(/\s+/g,' ');el.classList.add('gp-tr-'+s.trans);
    el.classList.toggle('gp-cine',s.int>=2&&!safe);
    return s;
  }
  function floraHTML(){
    function fl(c,s){var p='';for(var i=0;i<5;i++)p+='<ellipse cx="0" cy="-24" rx="14" ry="23" transform="rotate('+(i*72)+')" fill="'+c+'"/>';return '<svg viewBox="-50 -50 100 100" width="'+s+'" height="'+s+'" aria-hidden="true"><g>'+p+'<circle r="9" fill="#f3c969"/></g></svg>'}
    var lf='<svg viewBox="-50 -50 100 100" aria-hidden="true"><ellipse cx="0" cy="0" rx="12" ry="34" fill="#5b9d6b" opacity=".85"/></svg>';
    return '<i class="fl a">'+lf+fl('#f9cfe0',100)+'</i><i class="fl b">'+lf+fl('#ffffff',100)+'</i><i class="fl c">'+lf+fl('#f4b6cf',100)+'</i><i class="fl d">'+lf+fl('#fff2f6',100)+'</i>';
  }
  function resizeCv(w,h){
    if(!cv)return;var dpr=Math.min(window.devicePixelRatio||1,2),sc=Math.min(dpr,Math.sqrt(4.2e6/Math.max(1,w*h)));scale=Math.max(.5,sc);
    var W=Math.round(w*scale),H=Math.round(h*scale);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  }
  function mk(k,cols){
    var p={k:k,c:cols[(Math.random()*cols.length)|0],x:Math.random(),y:Math.random(),ph:Math.random()*6.283,r:1,vx:0,vy:0,rot:Math.random()*6.283,vr:(Math.random()-.5)*1.5};
    if(k==='dust'){p.r=.7+Math.random()*1.9;p.vy=-(.03+Math.random()*.06);p.vx=(Math.random()-.5)*.012}
    else if(k==='spark'){p.r=1+Math.random()*2.2;p.vy=-.004*Math.random();p.vx=0}
    else if(k==='petal'){p.r=5+Math.random()*6;p.vy=.05+Math.random()*.06;p.vx=(Math.random()-.5)*.012}
    else if(k==='orb'){p.r=10+Math.random()*24;p.vy=-(.012+Math.random()*.03);p.vx=(Math.random()-.5)*.01}
    return p;
  }
  function buildFx(s){
    parts=[];fxCfg=null;stopFx();
    var on=!safe&&ctx&&s.int>=1;
    flora.innerHTML='';flora.style.display='none';
    if(!on&&!(FX[s.look].flora&&!safe&&s.int>=1)){ctx&&ctx.clearRect(0,0,cv.width,cv.height);cv.style.display='none';return}
    fxCfg=FX[s.look];fxCfg._deg=0;cv.style.display='block';
    var f=s.int>=2?1:.55;
    (fxCfg.part||[]).forEach(function(pc){var n=Math.round(pc.n[s.int]*(slow?.5:1));for(var i=0;i<n;i++)parts.push(mk(pc.k,pc.cols))});
    if(fxCfg.flora){flora.innerHTML=floraHTML();flora.style.display='block'}
    fxCfg._f=f;fxCfg._i=s.int;
    startFx();
  }
  function startFx(){if(fxOn||!fxCfg||!ctx||safe)return;fxOn=true;lastTs=0;raf=requestAnimationFrame(frame)}
  function stopFx(){fxOn=false;if(raf)cancelAnimationFrame(raf);raf=0}
  function frame(ts){
    if(!fxOn||dead)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden){lastTs=0;return}
    var dt=lastTs?Math.min(60,ts-lastTs):16;lastTs=ts;dt/=1000;tt+=dt;frames++;
    if(dt>.045){slow++}else if(slow>0&&frames%30===0){slow--}
    if(slow>90&&!fxCfg._deg){fxCfg._deg=1;parts.length=Math.floor(parts.length/2);slow=0}
    else if(slow>90&&fxCfg._deg){stopFx();ctx.clearRect(0,0,cv.width,cv.height);return}
    var W=cv.width,H=cv.height,u=H/1080;
    ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    var b=fxCfg.beams,f=fxCfg._f;
    if(b){
      for(var i=0;i<b.n;i++){
        var fr=b.n>1?i/(b.n-1):.5,base=b.fan?(-b.spread/2+b.spread*fr):((fr-.5)*b.spread*.55),ang=base+Math.sin(tt*b.sp+i*1.9)*b.sway,ox=b.fan?W*.5:W*(.1+.8*fr);
        var col=b.cols[i%b.cols.length],al=b.a*f*(.72+.28*Math.sin(tt*.9+i*1.3)),len=H*1.6,wd=W*b.w*.5;
        ctx.save();ctx.translate(ox,-H*.06);ctx.rotate(ang);
        var g=ctx.createLinearGradient(0,0,0,len);g.addColorStop(0,'rgba('+col+','+al.toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-wd*.06,0);ctx.lineTo(wd*.06,0);ctx.lineTo(wd,len);ctx.lineTo(-wd,len);ctx.closePath();ctx.fill();ctx.restore();
      }
    }
    for(var j=0;j<parts.length;j++){
      var p=parts[j],rr=p.r*u*scale*1.2;
      p.y+=p.vy*dt;p.x+=p.vx*dt+(p.k==='petal'?Math.sin(tt*.9+p.ph)*.0016:0);p.rot+=p.vr*dt;
      if(p.y<-.05){p.y=1.05;p.x=Math.random()}else if(p.y>1.05){p.y=-.05;p.x=Math.random()}
      if(p.x<-.05)p.x=1.05;else if(p.x>1.05)p.x=-.05;
      var x=p.x*W,y=p.y*H,a;
      if(p.k==='dust'){a=(.5+.5*Math.sin(tt*1.4+p.ph))*.7+.15;var g2=ctx.createRadialGradient(x,y,0,x,y,rr*4);g2.addColorStop(0,'rgba('+p.c+','+a.toFixed(2)+')');g2.addColorStop(1,'rgba('+p.c+',0)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(x,y,rr*4,0,6.283);ctx.fill()}
      else if(p.k==='spark'){a=Math.max(0,Math.sin(tt*2.6+p.ph))*.9;if(a<.04)continue;var s3=rr*(1+a);ctx.fillStyle='rgba('+p.c+','+a.toFixed(2)+')';ctx.beginPath();ctx.moveTo(x,y-s3*3);ctx.lineTo(x+s3*.5,y-s3*.5);ctx.lineTo(x+s3*3,y);ctx.lineTo(x+s3*.5,y+s3*.5);ctx.lineTo(x,y+s3*3);ctx.lineTo(x-s3*.5,y+s3*.5);ctx.lineTo(x-s3*3,y);ctx.lineTo(x-s3*.5,y-s3*.5);ctx.closePath();ctx.fill()}
      else if(p.k==='petal'){ctx.save();ctx.translate(x,y);ctx.rotate(p.rot);ctx.fillStyle='rgba('+p.c+',.62)';ctx.beginPath();ctx.ellipse(0,0,rr,rr*.55*(.6+.4*Math.abs(Math.sin(tt+p.ph))),0,0,6.283);ctx.fill();ctx.restore()}
      else if(p.k==='orb'){a=.1+.07*Math.sin(tt*.6+p.ph);var g3=ctx.createRadialGradient(x,y,0,x,y,rr*3);g3.addColorStop(0,'rgba('+p.c+','+a.toFixed(3)+')');g3.addColorStop(1,'rgba('+p.c+',0)');ctx.fillStyle=g3;ctx.beginPath();ctx.arc(x,y,rr*3,0,6.283);ctx.fill()}
    }
    ctx.globalCompositeOperation='source-over';
  }

  /* —— affichage —— */
  function chip(txt,cls){var s=document.createElement('span');s.className='chip '+cls;s.textContent=txt;return s}
  function replay(node,cls){node.classList.remove('re');void node.offsetWidth;node.classList.add('re')}
  function render(){
    var s=steps[idx];
    if(!s){title.textContent='Aucune annonce à projeter';meta.textContent='';sub.textContent='';desc.textContent='';ul.innerHTML='';count.textContent='';bar.style.width='0';applyStyle({st:{look:'sobre',pal:'ardoise'}});buildFx(styleOf({st:{look:'sobre',pal:'ardoise'}}));fit();return}
    var it=items[s[0]],k=s[1],pts=it.points||[],newA=(lastA!==s[0]);
    if(newA){cur=it;var st=applyStyle(it);buildFx(st);lastA=s[0];if(st.int>=2&&!safe){burst.classList.remove('go');void burst.offsetWidth;burst.classList.add('go')}}
    if(newA){
      meta.innerHTML='';
      if(it.dept)meta.appendChild(chip(it.dept,'dp'));
      var d=fmtDate(it.date);if(d)meta.appendChild(chip('📅 '+d,'dt'));
      if(it.time)meta.appendChild(chip('🕘 '+it.time,'tm'));
      if(it.place)meta.appendChild(chip('📍 '+it.place,'pl'));
      title.textContent=it.title||'Annonce';
      sub.textContent=it.speaker?('Intervenant : '+it.speaker):'';
      desc.textContent=it.desc||'';
      replay(title);replay(meta);replay(sub);replay(desc);
    }
    ul.innerHTML='';ul.className='gp-pts '+(pts.length<=4?'gp-nl':pts.length<=7?'gp-nm':'gp-ns');
    for(var i=0;i<k;i++){var li=document.createElement('li');li.className=(i===k-1?'cur in':'old');var n=document.createElement('span');n.className='no';n.textContent=String(i+1);var t=document.createElement('span');t.textContent=pts[i];li.appendChild(n);li.appendChild(t);ul.appendChild(li)}
    count.textContent=(k===0?'Introduction':'Point '+k+' / '+pts.length)+'  —  Annonce '+(s[0]+1)+' / '+items.length;
    bar.style.width=((idx+1)/steps.length*100)+'%';
    if(k===pts.length&&opts.onDone)opts.onDone(it.id);
    fit();
  }
  function go(i){idx=Math.max(0,Math.min(steps.length-1,i));render()}
  function next(){if(idx<steps.length-1)go(idx+1);else stopAuto()}
  function prev(){go(idx-1)}
  function stopAuto(){if(timer){clearInterval(timer);timer=null}btnAuto.textContent='▶ Auto';btnAuto.classList.remove('on')}
  function startAuto(){stopAuto();if(idx>=steps.length-1)go(0);timer=setInterval(next,Math.max(2,autoSec)*1000);btnAuto.textContent='⏸ Pause';btnAuto.classList.add('on')}
  function toggleAuto(){timer?stopAuto():startAuto()}
  function isFs(){return document.fullscreenElement===el||document.webkitFullscreenElement===el}
  function fs(){
    if(isFs()){var x=document.exitFullscreen||document.webkitExitFullscreen;if(x){var p=x.call(document);if(p&&p.catch)p.catch(function(){})}return}
    var r=el.requestFullscreen||el.webkitRequestFullscreen;if(r){var q=r.call(el);if(q&&q.catch)q.catch(function(){})}
  }
  function wake(){el.classList.remove('gp-idle');clearTimeout(idleT);if(isFs()||opts.full)idleT=setTimeout(function(){el.classList.add('gp-idle')},2600)}
  function onFs(){fit();wake()}
  function onVis(){if(!document.hidden&&fxCfg&&!fxOn)startFx()}
  function key(e){
    if(dead||e.ctrlKey||e.metaKey||e.altKey)return;
    var tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||tg==='BUTTON')return;
    var k=e.key;
    if(k==='ArrowRight'||k==='PageDown'||k===' '){e.preventDefault();next();wake()}
    else if(k==='ArrowLeft'||k==='PageUp'){e.preventDefault();prev();wake()}
    else if(k==='Home'){e.preventDefault();go(0)}
    else if(k==='End'){e.preventDefault();go(steps.length-1)}
    else if(k==='f'||k==='F'){e.preventDefault();fs()}
    else if(k==='a'||k==='A'){e.preventDefault();toggleAuto()}
  }
  function redo(){lastA=-1;render()}
  el.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button[data-a]');if(!b)return;
    var a=b.getAttribute('data-a');b.blur();
    if(a==='first')go(0);else if(a==='prev')prev();else if(a==='next')next();else if(a==='last')go(steps.length-1);
    else if(a==='auto')toggleAuto();else if(a==='fs')fs();else if(a==='exit'&&opts.onExit)opts.onExit();
  });
  selT.addEventListener('change',function(){palOv=selT.value;redo()});
  selI.addEventListener('change',function(){intOv=selI.value;redo()});
  el.addEventListener('mousemove',wake);el.addEventListener('touchstart',wake,{passive:true});
  document.addEventListener('keydown',key);window.addEventListener('resize',fit);
  document.addEventListener('fullscreenchange',onFs);document.addEventListener('webkitfullscreenchange',onFs);document.addEventListener('visibilitychange',onVis);
  render();wake();
  return{
    go:go,next:next,prev:prev,toggleAuto:toggleAuto,fs:fs,
    setInt:function(v){intOv=String(v);selI.value=intOv;redo()},
    setAuto:function(s){autoSec=+s||8;if(timer)startAuto()},
    index:function(){return idx},total:function(){return steps.length},fxActive:function(){return fxOn},partCount:function(){return parts.length},
    destroy:function(){dead=true;stopAuto();stopFx();clearTimeout(idleT);document.removeEventListener('keydown',key);window.removeEventListener('resize',fit);document.removeEventListener('fullscreenchange',onFs);document.removeEventListener('webkitfullscreenchange',onFs);document.removeEventListener('visibilitychange',onVis);if(isFs()){var x=document.exitFullscreen||document.webkitExitFullscreen;if(x){var p=x.call(document);if(p&&p.catch)p.catch(function(){})}}root.innerHTML=''}
  };
}

/* ───────────── Données ───────────── */
var DEPTS=['Église entière','Diaconat','Jeunesse (JA)','Ministère de la Famille','Ministère des Femmes','Ministère des Enfants','École du Sabbat','Chorale','Intendance','Gestion chrétienne de la vie','Secrétariat','Trésorerie'];
var LOOKS=[['sobre','Sobre (communiqué)'],['veillee','Grande veillée'],['mariage','Mariage'],['ensemble','Culte d’ensemble'],['special','Culte spécial'],['convention','Convention / rassemblement'],['aucun','Aucun effet']];
var LOOK_PAL={sobre:'ardoise',veillee:'nuit',mariage:'bordeaux',ensemble:'royal',special:'pourpre',convention:'scene'};
var PALS=[['nuit','Nuit & or'],['aube','Aube'],['foret','Forêt'],['pourpre','Pourpre'],['royal','Bleu royal'],['bordeaux','Bordeaux & or'],['scene','Scène'],['ardoise','Ardoise']];
var INTS=[['std','Standard'],['ele','Élégant'],['spe','Spectaculaire']];
var TRANS=[['fondu','Fondu'],['glisse','Glissement'],['zoom','Zoom'],['flou','Flou lumineux'],['aucune','Aucune']];
var DURS=[['0.4','Rapide (0,4 s)'],['0.8','Normale (0,8 s)'],['1.4','Lente (1,4 s)'],['2.2','Très lente (2,2 s)']];
var FAM={spe:'Spectaculaire',ele:'Élégant',spi:'Spirituel',pro:'Professionnel'};
/* look · intensité par défaut · transition par défaut · famille d’ambiance */
var TYPES={
 culte:{label:'Culte & prière',look:'special',int:'ele',trans:'fondu',fam:'spi',title:'Culte & Prière',dept:'Église entière',points:['Culte divin : chaque sabbat à [heure], lieu : [lieu]','Réunion de prière : [jour] à [heure]','Sujets de prière : les malades, les familles et les projets de l’église','Venez avec votre Bible et invitez vos proches']},
 reunion:{label:'Réunion départementale',look:'sobre',int:'std',trans:'fondu',fam:'pro',title:'Réunion du département',dept:'',points:['Ordre du jour : [sujet principal]','Participants : tous les membres du département','Apporter vos rapports et vos propositions','Date, heure et lieu à confirmer auprès du secrétariat']},
 celebration:{label:'Célébration',look:'ensemble',int:'ele',trans:'fondu',fam:'ele',title:'Grande célébration',dept:'Église entière',points:['Programme de la célébration : [nom de l’événement]','Chants, louanges et témoignages','Message principal : [orateur]','Repas fraternel après le culte','Invitation ouverte à tous']},
 communique:{label:'Communiqué',look:'sobre',int:'std',trans:'fondu',fam:'pro',title:'Communiqué officiel',dept:'Secrétariat',points:['Communiqué de : [département ou responsable]','Objet : [objet du communiqué]','Date d’effet : [date]','Pour toute information, contacter : [nom / téléphone]']},
 veillee:{label:'Grande veillée',look:'veillee',int:'spe',trans:'flou',fam:'spe',title:'Grande veillée de prière',dept:'Église entière',points:['Thème : [thème de la veillée]','Début : [heure] — fin : [heure]','Prédicateur invité : [nom]','Louange, intercession et témoignages','Venez en famille, avec foi et expectative']},
 mariage:{label:'Mariage',look:'mariage',int:'ele',trans:'fondu',fam:'ele',title:'Mariage de [Époux] & [Épouse]',dept:'Église entière',points:['Bénédiction nuptiale : [date] à [heure]','Lieu de la cérémonie : [lieu]','Réception : [lieu de la réception]','Toute l’église est invitée à partager cette joie']},
 ensemble:{label:'Culte d’ensemble',look:'ensemble',int:'ele',trans:'fondu',fam:'spe',title:'Culte d’ensemble',dept:'Église entière',points:['Thème du jour : [thème]','Toutes les églises du district réunies en un seul culte','Horaire : [heure] — Lieu : [lieu]','Venez nombreux, dans l’unité et la louange']},
 special:{label:'Culte spécial',look:'special',int:'ele',trans:'fondu',fam:'spi',title:'Culte spécial',dept:'Église entière',points:['Thème : [thème du culte]','Orateur : [nom]','Chants spéciaux et recueillement','Soyez à l’heure : [heure]']},
 convention:{label:'Convention et rassemblement',look:'convention',int:'spe',trans:'zoom',fam:'spe',title:'Grande convention',dept:'Église entière',points:['Thème de la convention : [thème]','Dates : du [date] au [date]','Lieu : [lieu]','Orateurs invités : [noms]','Inscriptions auprès du secrétariat']},
 campagne:{label:'Campagne d’évangélisation',look:'convention',int:'spe',trans:'zoom',fam:'spe',title:'Campagne d’évangélisation',dept:'Ministère personnel',points:['Thème de la campagne : [thème]','Du [date] au [date], chaque soir à [heure]','Lieu : [lieu]','Invitez vos voisins, vos amis et votre famille']}
};
var TYPE_ORDER=['culte','reunion','celebration','communique','veillee','mariage','ensemble','special','convention','campagne'];
var S={items:[],sel:'',tab:'dash',cfg:{sec:20,auto:8,proj:'all',grp:'dept',cust:{logo:'',bg:'',accent:'',bgcol:'',font:'auto',align:'center',valign:'center',safe:false}}};
var mem=null,player=null,saveT=null,savedAt='',saveErr=false,modal=null;
function load(){
  var raw=null;try{raw=localStorage.getItem(KEY)}catch(e){raw=mem}
  if(!raw)return;
  try{var d=JSON.parse(raw);if(d&&Array.isArray(d.items)){S.items=d.items.map(norm);var c=d.cfg||{};S.cfg=Object.assign(S.cfg,c);S.cfg.cust=Object.assign({logo:'',bg:'',accent:'',bgcol:'',font:'auto',align:'center',valign:'center',safe:false},c.cust||{});S.sel=d.sel||''}}catch(e){}
}
function persist(){
  var s=JSON.stringify({items:S.items,cfg:S.cfg,sel:S.sel,v:2});
  saveErr=false;try{localStorage.setItem(KEY,s)}catch(e){mem=s;saveErr=true}
  savedAt=new Date().toLocaleTimeString('fr-FR');paintSave();
}
function paintSave(){var o=document.getElementById('ga-save');if(!o)return;o.style.color=saveErr?'var(--ga-bad)':'';o.textContent=saveErr?'⚠ Espace du navigateur plein : faites une sauvegarde JSON et retirez les grandes images.':'✓ Enregistré automatiquement à '+savedAt}
function save(){clearTimeout(saveT);saveT=setTimeout(persist,250)}
function uid(){return 'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function norm(a){a=a||{};return{id:String(a.id||uid()),type:TYPES[a.type]?a.type:'communique',title:String(a.title||''),dept:String(a.dept||''),date:String(a.date||''),time:String(a.time||''),place:String(a.place||''),speaker:String(a.speaker||''),desc:String(a.desc||''),
  theme:String(a.theme||'auto'),effect:String(a.effect||'auto'),intens:String(a.intens||'auto'),trans:String(a.trans||'auto'),dur:String(a.dur||''),done:!!a.done,points:Array.isArray(a.points)?a.points.map(String):[]}}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function byId(id){for(var i=0;i<S.items.length;i++)if(S.items[i].id===id)return S.items[i];return null}
function idxOf(id){for(var i=0;i<S.items.length;i++)if(S.items[i].id===id)return i;return -1}
function fmtD(d){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');if(!m)return d||'';return m[3]+'/'+m[2]+'/'+m[1]}
function dur(sec){sec=Math.round(sec);var m=Math.floor(sec/60),s=sec%60;return m?m+' min'+(s?' '+(s<10?'0':'')+s+' s':''):s+' s'}
function annSec(a){return 15+(a.points.length*(+S.cfg.sec||20))}
function toast(t){var x=document.createElement('div');x.className='ga-toast';x.textContent=t;x.setAttribute('role','status');document.body.appendChild(x);setTimeout(function(){x.remove()},2800)}
function opt(list,cur,auto){return (auto?'<option value="auto"'+(cur==='auto'?' selected':'')+'>'+E(auto)+'</option>':'')+list.map(function(o){return '<option value="'+E(o[0])+'"'+(String(cur)===o[0]?' selected':'')+'>'+E(o[1])+'</option>'}).join('')}

/* Résout l'ambiance d'une annonce : choix explicites, sinon recommandation selon le type d'événement */
function resolve(a){
  var T=TYPES[a.type]||TYPES.communique,look=a.effect!=='auto'?a.effect:T.look,inten=a.intens!=='auto'?a.intens:T.int;
  if(look==='aucun'){look='sobre';inten='std'}
  var pal=a.theme!=='auto'?a.theme:(LOOK_PAL[look]||'ardoise'),tr=a.trans!=='auto'?a.trans:T.trans;
  var ii=inten==='spe'?2:inten==='ele'?1:0;
  return{look:look,pal:pal,int:ii,trans:tr,dur:+(a.dur||[.5,.9,1.3][ii])};
}
function playItem(a){return{id:a.id,title:a.title,dept:a.dept,date:a.date,time:a.time,place:a.place,speaker:a.speaker,desc:a.desc,points:a.points,st:resolve(a)}}
function custom(){var c=S.cfg.cust;return{logo:c.logo,bg:c.bg,accent:c.accent,bgcol:c.bgcol,font:c.font,align:c.align,valign:c.valign,safe:c.safe}}

/* ───────────── Découpage d'un texte collé ───────────── */
function parseText(t){
  var L=String(t).replace(/\r/g,'').split('\n').map(function(x){return x.trim()}).filter(Boolean);
  var o={title:'',place:'',time:'',date:'',speaker:'',points:[]},rest=[],m;
  L.forEach(function(l){
    if((m=/^titre\s*[:\-–]\s*(.+)$/i.exec(l))){o.title=m[1];return}
    if((m=/^(lieu|endroit|salle)\s*[:\-–]\s*(.+)$/i.exec(l))){o.place=m[2];return}
    if((m=/^(heure|horaire)\s*[:\-–]\s*(.+)$/i.exec(l))){o.time=m[2];return}
    if((m=/^(intervenant|orateur|pr[ée]dicateur)\s*[:\-–]\s*(.+)$/i.exec(l))){o.speaker=m[2];return}
    if((m=/^date\s*[:\-–]\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\s*$/i.exec(l))){o.date=m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);return}
    rest.push(l);
  });
  if(!o.title&&rest.length>1&&rest[0].length<=90&&!/^([-–•*▪●]|\d+[.)])\s+/.test(rest[0])&&!/[.;]$/.test(rest[0]))o.title=rest.shift();
  rest=rest.map(function(l){return l.replace(/^([-–•*▪●]|\d+[.)])\s+/,'')});
  if(rest.length===1&&rest[0].length>140){var ss=rest[0].match(/[^.!?]+[.!?]*/g)||[rest[0]];rest=ss.map(function(x){return x.trim()}).filter(Boolean)}
  o.points=rest;return o;
}

/* ───────────── Rendu ───────────── */
function totals(){var p=0,s=0,d={},dn=0,done=0;S.items.forEach(function(a){p+=a.points.length;s+=annSec(a);if(a.dept&&!d[a.dept]){d[a.dept]=1;dn++}if(a.done)done++});return{n:S.items.length,p:p,s:s,d:dn,done:done,left:S.items.length-done}}
function tplButtons(){return '<div class="ga-tpl">'+TYPE_ORDER.map(function(k){return '<button type="button" class="ga-btn" data-act="tpl" data-k="'+k+'" title="Ambiance : '+E(FAM[TYPES[k].fam])+'">'+E(TYPES[k].label)+'</button>'}).join('')+'<button type="button" class="ga-btn" data-act="new">＋ Annonce vide</button></div>'}

function vDash(){
  var T=totals(),h='';
  h+='<div class="ga-kpis"><div class="ga-kpi"><b>'+T.n+'</b><span>annonce'+(T.n>1?'s':'')+'</span></div><div class="ga-kpi"><b>'+T.p+'</b><span>point'+(T.p>1?'s':'')+' clé'+(T.p>1?'s':'')+'</span></div><div class="ga-kpi"><b>'+(T.n?dur(T.s):'0 s')+'</b><span>durée estimée du programme</span></div><div class="ga-kpi"><b>'+T.d+'</b><span>département'+(T.d>1?'s':'')+' participant'+(T.d>1?'s':'')+'</span></div><div class="ga-kpi"><b>'+T.done+'</b><span>déjà projetée'+(T.done>1?'s':'')+'</span></div><div class="ga-kpi"><b>'+T.left+'</b><span>restante'+(T.left>1?'s':'')+'</span></div></div>';
  h+='<div class="ga-card"><div class="ga-row"><h3 style="margin:0">Ordre de passage</h3><span class="ga-sp"></span><label class="ga-hint" for="ga-sec">Temps par point (s)</label><input id="ga-sec" type="number" min="5" max="180" step="5" value="'+E(S.cfg.sec)+'" style="width:84px"><button type="button" class="ga-btn" data-act="resetdone"'+(T.done?'':' disabled')+'>↺ Remettre à zéro les statuts</button><button type="button" class="ga-btn pri" data-act="projall"'+(T.n?'':' disabled')+'>📺 Projeter tout</button></div>';
  if(!T.n){h+='<div class="ga-empty">Aucune annonce pour le moment.<br>Démarrez avec un modèle :'+tplButtons()+'</div></div>'}
  else{
    h+='<div class="ga-tw"><table class="ga-t"><thead><tr><th>#</th><th>Annonce</th><th>Département</th><th>Horaire</th><th>Durée</th><th>Statut</th><th></th></tr></thead><tbody>';
    S.items.forEach(function(a,i){
      h+='<tr data-id="'+E(a.id)+'"><td class="n">'+(i+1)+'</td><td><b>'+E(a.title||'(sans titre)')+'</b><br><span class="ga-hint">'+E(TYPES[a.type].label)+' · '+a.points.length+' pt</span></td><td>'+E(a.dept||'—')+'</td><td>'+E([fmtD(a.date),a.time].filter(Boolean).join(' · ')||'—')+'</td><td>'+dur(annSec(a))+'</td>'+
      '<td><button type="button" class="ga-chip '+(a.done?'ok':'')+'" data-act="toggledone" title="Cliquer pour changer">'+(a.done?'✓ Projetée':'À projeter')+'</button></td>'+
      '<td class="act"><button type="button" class="ga-btn sm" data-act="up" aria-label="Monter"'+(i?'':' disabled')+'>▲</button> <button type="button" class="ga-btn sm" data-act="down" aria-label="Descendre"'+(i<S.items.length-1?'':' disabled')+'>▼</button> <button type="button" class="ga-btn sm" data-act="edit">✍️ Éditer</button> <button type="button" class="ga-btn sm pri" data-act="proj">📺 Projeter</button></td></tr>';
    });
    h+='</tbody></table></div></div>';
    var g={},order=[],byT=S.cfg.grp==='type';
    S.items.forEach(function(a){var k=byT?TYPES[a.type].label:(a.dept||'Sans département');if(!g[k]){g[k]={n:0,p:0};order.push(k)}g[k].n++;g[k].p+=a.points.length});
    var mx=Math.max.apply(null,order.map(function(k){return g[k].n}));
    h+='<div class="ga-card"><div class="ga-row" style="margin-bottom:10px"><h3 style="margin:0">Répartition</h3><span class="ga-sp"></span><button type="button" class="ga-btn sm'+(byT?'':' pri')+'" data-act="grp" data-g="dept">Par département</button><button type="button" class="ga-btn sm'+(byT?' pri':'')+'" data-act="grp" data-g="type">Par type d’événement</button></div><div class="ga-bars">'+order.map(function(k){return '<div class="ga-bar"><span>'+E(k)+'</span><div><i style="width:'+Math.max(6,Math.round(g[k].n/mx*100))+'%"></i></div><em>'+g[k].n+' annonce'+(g[k].n>1?'s':'')+' · '+g[k].p+' pt</em></div>'}).join('')+'</div></div>';
  }
  h+='<div class="ga-card"><h3>Sauvegarde</h3><div class="ga-row"><button type="button" class="ga-btn" data-act="expjson">⬇ Sauvegarder (JSON)</button><label class="ga-btn" style="cursor:pointer">⬆ Restaurer<input type="file" id="ga-imp" accept=".json,application/json" class="ga-sr"></label><span class="ga-hint">Les annonces sont gardées dans ce navigateur. Faites une sauvegarde avant de changer d’ordinateur.</span></div></div>';
  return h;
}

function vEdit(){
  var h='<div class="ga-card"><h3>Créer à partir d’un modèle</h3>'+tplButtons()+'<p class="ga-hint" style="margin:8px 0 0">Ambiances recommandées : Spectaculaire (veillées, conventions, rassemblements) · Élégant (mariages, célébrations) · Spirituel (cultes spéciaux, prières) · Professionnel (communiqués, annonces ordinaires).</p></div><div class="ga-ed"><div><div class="ga-list" id="ga-list">';
  if(!S.items.length)h+='<div class="ga-empty">Aucune annonce.</div>';
  S.items.forEach(function(a,i){h+='<button type="button" class="ga-li'+(a.id===S.sel?' on':'')+'" data-act="pick" data-id="'+E(a.id)+'"><b>'+(i+1)+'. '+E(a.title||'(sans titre)')+'</b><span>'+E(TYPES[a.type].label)+' · '+a.points.length+' point'+(a.points.length>1?'s':'')+'</span></button>'});
  h+='</div></div><div id="ga-form">'+formHTML()+'</div></div>';return h;
}
function formHTML(){
  var a=byId(S.sel);if(!a)return '<div class="ga-card ga-empty">Choisissez une annonce à gauche, ou créez-en une avec un modèle.</div>';
  var T=TYPES[a.type],r=resolve(a);
  var h='<div class="ga-card"><div class="ga-f"><label>Type d’événement<select data-f="type">'+opt(TYPE_ORDER.map(function(k){return[k,TYPES[k].label]}),a.type)+'</select></label><label class="w">Titre<input type="text" data-f="title" value="'+E(a.title)+'" maxlength="140"></label>'+
  '<label>Département / organisateur<input type="text" data-f="dept" list="ga-dl" value="'+E(a.dept)+'" maxlength="80"><datalist id="ga-dl">'+DEPTS.map(function(d){return '<option value="'+E(d)+'">'}).join('')+'</datalist></label>'+
  '<label>Intervenant<input type="text" data-f="speaker" value="'+E(a.speaker)+'" maxlength="100"></label>'+
  '<label>Date<input type="date" data-f="date" value="'+E(a.date)+'"></label><label>Horaire<input type="text" data-f="time" value="'+E(a.time)+'" maxlength="40" placeholder="ex. 9h00 – 12h00"></label><label>Lieu<input type="text" data-f="place" value="'+E(a.place)+'" maxlength="100"></label>'+
  '<label class="w">Description<textarea data-f="desc" rows="2" maxlength="400" style="min-height:56px">'+E(a.desc)+'</textarea></label></div>'+
  '<div class="ga-row" style="margin-bottom:8px"><h3 style="margin:0">Points clés</h3><span class="ga-sp"></span><button type="button" class="ga-btn sm" data-act="addpt">＋ Ajouter un point</button></div><div id="ga-pts">'+ptsHTML(a)+'</div></div>'+
  '<div class="ga-card"><h3>Ambiance &amp; effets lumineux</h3><p class="ga-hint" id="ga-reco" style="margin:0 0 10px">'+recoText(a,T,r)+'</p><div class="ga-f">'+
  '<label>Effet lumineux<select data-f="effect">'+opt(LOOKS,a.effect,'Automatique (selon le type)')+'</select></label>'+
  '<label>Niveau d’intensité<select data-f="intens">'+opt(INTS,a.intens,'Automatique (selon le type)')+'</select></label>'+
  '<label>Thème graphique<select data-f="theme">'+opt(PALS,a.theme,'Automatique (selon l’effet)')+'</select></label>'+
  '<label>Transition<select data-f="trans">'+opt(TRANS,a.trans,'Automatique')+'</select></label>'+
  '<label>Durée de l’animation<select data-f="dur"><option value=""'+(a.dur===''?' selected':'')+'>Automatique</option>'+opt(DURS,a.dur)+'</select></label></div>'+
  '<div class="ga-row"><button type="button" class="ga-btn pri" data-act="preview">👁 Prévisualiser l’ambiance</button><span class="ga-hint">Le texte reste toujours prioritaire : les effets ne le masquent jamais.</span></div></div>'+
  '<div class="ga-card"><h3>Découper un texte collé</h3><textarea id="ga-paste" placeholder="Collez ici votre texte. La première ligne courte devient le titre, chaque ligne ou puce devient un point. Les lignes « Lieu : … », « Heure : … », « Orateur : … », « Date : 12/05/2026 » remplissent les champs."></textarea><div class="ga-row" style="margin-top:8px"><button type="button" class="ga-btn pri" data-act="split">✂ Découper en points</button><label class="ga-hint"><input type="checkbox" id="ga-repl"> Remplacer les points actuels</label></div></div>'+
  '<div class="ga-row ga-act"><button type="button" class="ga-btn pri" data-act="projone">📺 Projeter cette annonce</button><button type="button" class="ga-btn" data-act="dup">⧉ Dupliquer</button><button type="button" class="ga-btn dgr" data-act="del">🗑 Supprimer</button><span class="ga-save" id="ga-save">'+(savedAt?'✓ Enregistré automatiquement à '+E(savedAt):'')+'</span></div>';
  return h;
}
function recoText(a,T,r){var L={};LOOKS.forEach(function(x){L[x[0]]=x[1]});return 'Ambiance recommandée pour « '+E(T.label)+' » : <b>'+E(FAM[T.fam])+'</b> — effet « '+E(L[T.look])+' », intensité '+E(INTS.filter(function(x){return x[0]===T.int})[0][1])+'. Actuellement appliqué : effet « '+E(L[r.look==='sobre'&&a.effect==='aucun'?'aucun':r.look])+' », intensité '+E(INTS[r.int][1])+'.'}
function ptsHTML(a){
  if(!a.points.length)return '<div class="ga-hint">Aucun point. Ajoutez-en un ou collez un texte.</div>';
  return a.points.map(function(p,i){return '<div class="ga-pt" data-i="'+i+'"><span class="no">'+(i+1)+'</span><input type="text" data-p="'+i+'" value="'+E(p)+'" aria-label="Point '+(i+1)+'"><span class="bt"><button type="button" class="ga-btn sm" data-act="pup" aria-label="Monter"'+(i?'':' disabled')+'>▲</button><button type="button" class="ga-btn sm" data-act="pdown" aria-label="Descendre"'+(i<a.points.length-1?'':' disabled')+'>▼</button><button type="button" class="ga-btn sm dgr" data-act="pdel" aria-label="Supprimer">✕</button></span></div>'}).join('');
}

function vProj(){
  return '<div class="ga-proj-bar"><label>Annonce à projeter<select id="ga-pa"><option value="all">Toutes — dans l’ordre de passage</option>'+S.items.map(function(a,i){return '<option value="'+E(a.id)+'"'+(S.cfg.proj===a.id?' selected':'')+'>'+(i+1)+'. '+E(a.title||'(sans titre)')+'</option>'}).join('')+'</select></label>'+
  '<label>Lecture auto (secondes)<input type="number" id="ga-as" min="2" max="60" value="'+E(S.cfg.auto)+'" style="width:110px"></label><span class="ga-sp"></span><button type="button" class="ga-btn pri" data-act="launch"'+(S.items.length?'':' disabled')+'>▶ Lancer en plein écran</button><button type="button" class="ga-btn" data-act="expshow"'+(S.items.length?'':' disabled')+'>⬇ Exporter le diaporama autonome</button></div>'+
  '<div id="ga-stage"></div><p class="ga-hint">Prévisualisation en direct : ce que vous voyez ici est ce qui sera projeté. Raccourcis : → ou Espace = suivant · ← = précédent · A = lecture automatique · F = plein écran · Début/Fin = premier/dernier point. Les annonces vues jusqu’au dernier point passent au statut « Projetée ».</p>';
}
function vPerso(){
  var c=S.cfg.cust;
  return '<div class="ga-card"><h3>Identité de l’église</h3><div class="ga-f"><div><div class="ga-hint" style="margin-bottom:6px;font-weight:600">Logo</div>'+(c.logo?'<img src="'+E(c.logo)+'" alt="Logo" style="max-height:64px;max-width:200px;display:block;margin-bottom:6px;background:#8884;border-radius:8px;padding:4px">':'')+'<label class="ga-btn" style="cursor:pointer">⬆ Importer un logo<input type="file" class="ga-sr" id="ga-logo" accept="image/*"></label> '+(c.logo?'<button type="button" class="ga-btn sm dgr" data-act="rmlogo">Retirer</button>':'')+'</div>'+
  '<div><div class="ga-hint" style="margin-bottom:6px;font-weight:600">Image de fond</div>'+(c.bg?'<img src="'+E(c.bg)+'" alt="Fond" style="max-height:64px;max-width:200px;display:block;margin-bottom:6px;border-radius:8px">':'')+'<label class="ga-btn" style="cursor:pointer">⬆ Importer une image<input type="file" class="ga-sr" id="ga-bg" accept="image/*"></label> '+(c.bg?'<button type="button" class="ga-btn sm dgr" data-act="rmbg">Retirer</button>':'')+'</div></div></div>'+
  '<div class="ga-card"><h3>Couleurs, police et position du texte</h3><div class="ga-f">'+
  '<label>Couleur d’accent<span class="ga-row"><input type="color" id="ga-acc" value="'+E(c.accent||'#ffc857')+'" style="width:64px;padding:2px;height:36px"><button type="button" class="ga-btn sm" data-act="rmacc">Couleur du thème</button></span></label>'+
  '<label>Couleur de fond<span class="ga-row"><input type="color" id="ga-bgc" value="'+E(c.bgcol||'#0b1b3a')+'" style="width:64px;padding:2px;height:36px"><button type="button" class="ga-btn sm" data-act="rmbgc">Couleur du thème</button></span></label>'+
  '<label>Police<select data-c="font">'+opt([['moderne','Moderne'],['classique','Classique (serif)'],['elegante','Élégante'],['humaniste','Humaniste'],['calligraphique','Titres calligraphiques']],c.font,'Automatique (selon l’effet)')+'</select></label>'+
  '<label>Alignement du texte<select data-c="align">'+opt([['center','Centré'],['left','À gauche']],c.align)+'</select></label>'+
  '<label>Position verticale<select data-c="valign">'+opt([['center','Au centre'],['top','En haut']],c.valign)+'</select></label></div></div>'+
  '<div class="ga-card"><h3>Performance</h3><label class="ga-row" style="cursor:pointer"><input type="checkbox" id="ga-safe"'+(c.safe?' checked':'')+'> <b>Mode de secours : désactiver toutes les animations</b></label><p class="ga-hint">Pour les ordinateurs peu puissants. Ce mode est aussi activé automatiquement si votre système demande de réduire les animations ; la projection allège d’elle-même ses effets si elle ralentit.</p></div>'+
  '<div class="ga-card"><h3>Aperçu</h3><div id="ga-pvbox"></div></div>';
}

function itemsForProj(){
  var sel=S.cfg.proj;if(sel&&sel!=='all'){var a=byId(sel);if(a)return[a]}
  return S.items.slice();
}
function onDone(id){var a=byId(id);if(a&&!a.done){a.done=true;save()}}
function mountPlayer(){
  var st=document.getElementById('ga-stage');if(!st)return;
  if(player){player.destroy();player=null}
  if(!S.items.length){st.innerHTML='<div class="ga-card ga-empty">Aucune annonce à projeter. Créez-en une dans « Préparer &amp; Éditer ».</div>';return}
  player=GPlayer(st,itemsForProj().map(playItem),{auto:S.cfg.auto,cust:custom(),onDone:onDone});
}
function mountPerso(){
  var box=document.getElementById('ga-pvbox');if(!box)return;
  var a=S.items[0]?playItem(S.items[0]):{id:'x',title:'Aperçu de votre identité',dept:'Église entière',time:'9h00',place:'Salle principale',points:['Logo, fond, couleurs et police appliqués','Le texte reste toujours lisible'],st:{look:'ensemble',pal:'royal',int:1,trans:'fondu',dur:.8}};
  if(player){player.destroy();player=null}
  player=GPlayer(box,[a],{auto:S.cfg.auto,cust:custom()});player.go(2);
}
function draw(){
  if(player){player.destroy();player=null}
  var body=document.getElementById('ga-body');
  body.innerHTML=S.tab==='dash'?vDash():S.tab==='edit'?vEdit():S.tab==='proj'?vProj():vPerso();
  Array.prototype.forEach.call(root.querySelectorAll('.ga-tab'),function(b){b.setAttribute('aria-selected',b.getAttribute('data-tab')===S.tab?'true':'false')});
  if(S.tab==='proj')mountPlayer();else if(S.tab==='perso')mountPerso();
}
function setTab(t){S.tab=t;draw()}

/* ───────────── Prévisualisation avant diffusion (fenêtre intégrée, non bloquante) ───────────── */
function closePreview(){if(!modal)return;if(modal.p)modal.p.destroy();modal.el.remove();document.removeEventListener('keydown',modal.k);modal=null}
function openPreview(a){
  closePreview();
  var m=document.createElement('div');m.className='ga-modal';m.setAttribute('role','dialog');m.setAttribute('aria-label','Prévisualisation');
  m.innerHTML='<div class="ga-mbox"><div class="ga-row" style="margin-bottom:10px"><b>👁 Prévisualisation : '+E(a.title||'annonce')+'</b><span class="ga-sp"></span><span class="ga-hint">Essayez les niveaux :</span><button type="button" class="ga-btn sm" data-lv="0">Standard</button><button type="button" class="ga-btn sm" data-lv="1">Élégant</button><button type="button" class="ga-btn sm" data-lv="2">Spectaculaire</button><button type="button" class="ga-btn sm pri" data-lv="apply">✓ Appliquer ce niveau</button><button type="button" class="ga-btn sm" data-lv="close">✕ Fermer</button></div><div id="ga-pv"></div><p class="ga-hint">Flèches ← → pour avancer dans les points. Échap pour fermer.</p></div>';
  document.body.appendChild(m);
  var level=resolve(a).int,pl=GPlayer(m.querySelector('#ga-pv'),[playItem(a)],{auto:S.cfg.auto,cust:custom()});
  function kd(e){if(e.key==='Escape')closePreview()}
  document.addEventListener('keydown',kd);
  m.addEventListener('click',function(e){
    var b=e.target.closest('[data-lv]');if(!b){if(e.target===m)closePreview();return}
    var v=b.getAttribute('data-lv');
    if(v==='close')closePreview();
    else if(v==='apply'){a.intens=INTS[level][0];persist();closePreview();draw();toast('Niveau « '+INTS[level][1]+' » appliqué à cette annonce.')}
    else{level=+v;pl.setInt(level)}
  });
  modal={el:m,p:pl,k:kd};
}

/* ───────────── Actions ───────────── */
function addFrom(type,o){var T=TYPES[type]||TYPES.communique,a=norm({type:type,title:o.title,dept:o.dept,points:o.points.slice()});S.items.push(a);S.sel=a.id;persist();return a}
function move(arr,i,d){var j=i+d;if(j<0||j>=arr.length)return false;var x=arr[i];arr[i]=arr[j];arr[j]=x;return true}
function download(name,mime,text){var b=new Blob([text],{type:mime}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u)},500)}
function stamp(){var d=new Date();return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)}
function exportShow(){
  var list=itemsForProj();if(!list.length){toast('Aucune annonce à exporter.');return}
  var data=list.map(playItem);
  var js=JSON.stringify(data).replace(/</g,'\\u003c').replace(new RegExp('[\\u2028\\u2029]','g'),function(c){return c===' '?'\\u2028':'\\u2029'});
  var cj=JSON.stringify(custom()).replace(/</g,'\\u003c');
  var html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Annonces GEGISS — diaporama</title><style>'+STAGE_CSS+'html,body{margin:0;height:100%;background:#000}</style></head><body><div id="r"></div><'+'script>var D='+js+',C='+cj+';('+GPlayer.toString()+')(document.getElementById("r"),D,{auto:'+(+S.cfg.auto||8)+',full:true,cust:C});<'+'/script></body></html>';
  download('Annonces_GEGISS_'+stamp()+'.html','text/html;charset=utf-8',html);toast('Diaporama exporté : ouvrez le fichier dans un navigateur.');
}
function readImage(file,max,type,q,cb){
  var fr=new FileReader();fr.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,max/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s)),c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');if(type==='image/jpeg'){x.fillStyle='#000';x.fillRect(0,0,w,h)}x.drawImage(im,0,0,w,h);cb(c.toDataURL(type,q))};im.onerror=function(){toast('Image illisible.')};im.src=String(fr.result)};fr.readAsDataURL(file);
}
function onClick(e){
  var b=e.target.closest('[data-act]');if(!b||!root.contains(b))return;
  var act=b.getAttribute('data-act'),tr=b.closest('tr[data-id]'),id=tr?tr.getAttribute('data-id'):'',a=byId(S.sel),i;
  if(act==='tpl'){var k=b.getAttribute('data-k'),t=TYPES[k];addFrom(k,t);setTab('edit');toast('Annonce créée : modifiez-la à droite.')}
  else if(act==='new'){addFrom('communique',{title:'Nouvelle annonce',dept:'',points:[]});setTab('edit')}
  else if(act==='pick'){S.sel=b.getAttribute('data-id');persist();draw()}
  else if(act==='edit'){S.sel=id;persist();setTab('edit')}
  else if(act==='proj'){S.cfg.proj=id;persist();setTab('proj')}
  else if(act==='projall'){S.cfg.proj='all';persist();setTab('proj')}
  else if(act==='projone'&&a){S.cfg.proj=a.id;persist();setTab('proj')}
  else if(act==='up'||act==='down'){i=idxOf(id);if(move(S.items,i,act==='up'?-1:1)){persist();draw()}}
  else if(act==='toggledone'){var q=byId(id);if(q){q.done=!q.done;persist();draw()}}
  else if(act==='resetdone'){S.items.forEach(function(x){x.done=false});persist();draw();toast('Statuts remis à zéro.')}
  else if(act==='grp'){S.cfg.grp=b.getAttribute('data-g');persist();draw()}
  else if(act==='launch'){if(player)player.fs()}
  else if(act==='preview'&&a)openPreview(a);
  else if(act==='addpt'&&a){a.points.push('');persist();document.getElementById('ga-pts').innerHTML=ptsHTML(a);var ins=document.querySelectorAll('#ga-pts input');if(ins.length)ins[ins.length-1].focus();refreshList()}
  else if(act==='pup'||act==='pdown'||act==='pdel'){
    if(!a)return;i=+b.closest('.ga-pt').getAttribute('data-i');
    if(act==='pdel')a.points.splice(i,1);else move(a.points,i,act==='pup'?-1:1);
    persist();document.getElementById('ga-pts').innerHTML=ptsHTML(a);refreshList();
  }
  else if(act==='split'&&a){
    var tx=document.getElementById('ga-paste').value;if(!tx.trim()){toast('Collez d’abord un texte.');return}
    var o=parseText(tx);if(!o.points.length&&!o.title){toast('Aucun point détecté dans ce texte.');return}
    if(document.getElementById('ga-repl').checked)a.points=o.points;else a.points=a.points.concat(o.points);
    if(o.title&&(!a.title||a.title==='Nouvelle annonce'))a.title=o.title;
    if(o.place)a.place=o.place;if(o.time)a.time=o.time;if(o.date)a.date=o.date;if(o.speaker)a.speaker=o.speaker;
    persist();draw();toast(o.points.length+' point'+(o.points.length>1?'s':'')+' ajouté'+(o.points.length>1?'s':'')+'.');
  }
  else if(act==='dup'&&a){var c=norm(a);c.id=uid();c.done=false;c.title=(a.title||'Annonce')+' (copie)';S.items.splice(idxOf(a.id)+1,0,c);S.sel=c.id;persist();draw();toast('Annonce dupliquée.')}
  else if(act==='del'&&a){
    if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Confirmer la suppression ?';setTimeout(function(){if(b.isConnected){b.classList.remove('arm');b.textContent='🗑 Supprimer'}},3500);return}
    i=idxOf(a.id);S.items.splice(i,1);S.sel=S.items.length?S.items[Math.min(i,S.items.length-1)].id:'';persist();draw();toast('Annonce supprimée.');
  }
  else if(act==='expjson'){download('Annonces_GEGISS_sauvegarde_'+stamp()+'.json','application/json',JSON.stringify({items:S.items,cfg:S.cfg,v:2},null,1));toast('Sauvegarde téléchargée.')}
  else if(act==='expshow')exportShow();
  else if(act==='rmlogo'){S.cfg.cust.logo='';persist();draw()}
  else if(act==='rmbg'){S.cfg.cust.bg='';persist();draw()}
  else if(act==='rmacc'){S.cfg.cust.accent='';persist();draw()}
  else if(act==='rmbgc'){S.cfg.cust.bgcol='';persist();draw()}
}
function refreshList(){
  var l=document.getElementById('ga-list');if(!l)return;
  Array.prototype.forEach.call(l.querySelectorAll('.ga-li'),function(b){var a=byId(b.getAttribute('data-id'));if(!a)return;var k=idxOf(a.id);b.querySelector('b').textContent=(k+1)+'. '+(a.title||'(sans titre)');b.querySelector('span').textContent=TYPES[a.type].label+' · '+a.points.length+' point'+(a.points.length>1?'s':'')});
}
function refreshReco(){var a=byId(S.sel),o=document.getElementById('ga-reco');if(a&&o)o.innerHTML=recoText(a,TYPES[a.type],resolve(a))}
function onInput(e){
  var t=e.target,a=byId(S.sel);
  if(t.hasAttribute('data-f')&&a&&t.tagName!=='SELECT'){a[t.getAttribute('data-f')]=t.value;save();refreshList()}
  else if(t.hasAttribute('data-p')&&a){a.points[+t.getAttribute('data-p')]=t.value;save();refreshList()}
  else if(t.id==='ga-sec'){S.cfg.sec=Math.max(5,Math.min(180,+t.value||20));save()}
  else if(t.id==='ga-as'){var w=Math.max(2,Math.min(60,+t.value||8));S.cfg.auto=w;save();if(player)player.setAuto(w)}
  else if(t.id==='ga-acc'){S.cfg.cust.accent=t.value;save()}
  else if(t.id==='ga-bgc'){S.cfg.cust.bgcol=t.value;save()}
}
function onChange(e){
  var t=e.target,a=byId(S.sel);
  if(t.hasAttribute('data-f')&&a&&t.tagName==='SELECT'){
    a[t.getAttribute('data-f')]=t.value;persist();refreshList();refreshReco();
  }
  else if(t.hasAttribute('data-c')){S.cfg.cust[t.getAttribute('data-c')]=t.value;persist();mountPerso()}
  else if(t.id==='ga-acc'||t.id==='ga-bgc'){persist();mountPerso()}
  else if(t.id==='ga-safe'){S.cfg.cust.safe=t.checked;persist();mountPerso();toast(t.checked?'Mode de secours activé : aucune animation.':'Animations réactivées.')}
  else if(t.id==='ga-sec'){draw()}
  else if(t.id==='ga-pa'){S.cfg.proj=t.value;persist();mountPlayer()}
  else if(t.id==='ga-logo'&&t.files&&t.files[0]){readImage(t.files[0],360,'image/png',1,function(u){S.cfg.cust.logo=u;persist();draw();if(saveErr)toast('Image trop lourde pour le navigateur.')})}
  else if(t.id==='ga-bg'&&t.files&&t.files[0]){readImage(t.files[0],1600,'image/jpeg',.72,function(u){S.cfg.cust.bg=u;persist();draw();if(saveErr)toast('Image trop lourde pour le navigateur.')})}
  else if(t.id==='ga-imp'&&t.files&&t.files[0]){
    var r=new FileReader();r.onload=function(){try{var d=JSON.parse(String(r.result));if(!d||!Array.isArray(d.items))throw 0;S.items=d.items.map(norm);if(d.cfg){S.cfg=Object.assign(S.cfg,d.cfg);S.cfg.cust=Object.assign({logo:'',bg:'',accent:'',bgcol:'',font:'auto',align:'center',valign:'center',safe:false},d.cfg.cust||{})}S.sel=S.items[0]?S.items[0].id:'';persist();draw();toast('Sauvegarde restaurée : '+S.items.length+' annonce(s).')}catch(x){toast('Fichier de sauvegarde non valide.')}};r.readAsText(t.files[0]);
  }
}

/* ───────────── Démarrage ───────────── */
function boot(){
  var st=document.createElement('style');st.textContent=STAGE_CSS;document.head.appendChild(st);
  load();if(S.sel&&!byId(S.sel))S.sel='';if(!S.sel&&S.items[0])S.sel=S.items[0].id;
  root.innerHTML='<div class="ga-top"><div class="ga-brand">📢 Régie des annonces<small>GEGISS — préparer, ordonner et projeter les annonces de l’église</small></div><span class="ga-sp"></span>'+(INAPP?'<a class="ga-btn" href="./">← Retour à GEGISS</a>':'')+'</div>'+
   '<div class="ga-tabs" role="tablist"><button type="button" class="ga-tab" role="tab" data-tab="dash">📊 Tableau de bord</button><button type="button" class="ga-tab" role="tab" data-tab="edit">✍️ Préparer &amp; Éditer</button><button type="button" class="ga-tab" role="tab" data-tab="proj">📺 Régie Projection</button><button type="button" class="ga-tab" role="tab" data-tab="perso">🎨 Personnalisation</button></div><div id="ga-body"></div>';
  root.addEventListener('click',function(e){var tb=e.target.closest('.ga-tab');if(tb){setTab(tb.getAttribute('data-tab'));return}onClick(e)});
  root.addEventListener('input',onInput);root.addEventListener('change',onChange);
  window.addEventListener('beforeunload',function(){clearTimeout(saveT);try{persist()}catch(e){}});
  draw();
}

boot();
})();
