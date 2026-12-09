
(function(){
var SEL='#gp img[data-gpimg]';
function ok(i){return i&&i.matches&&i.matches(SEL)&&!i.closest('a,button,.gp-slide,.gp-brand,.gp-brand2,header,footer')}
function mark(){document.querySelectorAll(SEL).forEach(function(i){if(ok(i)){i.classList.add('gp-zoomable');i.setAttribute('loading','eager')}})}
function close(){var b=document.querySelector('.gp-lb');if(!b)return;b.classList.remove('on');setTimeout(function(){b.remove()},300);document.removeEventListener('keydown',key)}
function key(e){if(e.key==='Escape')close()}
function open(img){
  close();
  var b=document.createElement('div');b.className='gp-lb';b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label','Photo agrandie');
  var im=document.createElement('img');im.src=img.currentSrc||img.src;im.alt=img.alt||'';
  var c=document.createElement('p');c.textContent=img.alt||'';
  var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Fermer');x.innerHTML='&times;';
  b.appendChild(x);b.appendChild(im);if(img.alt)b.appendChild(c);
  b.addEventListener('click',function(e){if(e.target!==im)close()});
  document.body.appendChild(b);
  requestAnimationFrame(function(){requestAnimationFrame(function(){b.classList.add('on')})});
  document.addEventListener('keydown',key);
}
document.addEventListener('click',function(e){
  var i=e.target;if(!ok(i))return;
  i.classList.remove('gp-pop');void i.offsetWidth;i.classList.add('gp-pop');
  setTimeout(function(){i.classList.remove('gp-pop')},380);
  open(i);
});
new MutationObserver(function(){mark()}).observe(document.documentElement,{childList:true,subtree:true});
mark();
})();
