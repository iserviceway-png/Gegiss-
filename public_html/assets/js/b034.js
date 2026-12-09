
(function(){
const $=id=>document.getElementById(id),H=document.documentElement,lsg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Mode sombre : auto (téléphone) / sombre / clair */
const mq=matchMedia('(prefers-color-scheme: dark)');
function applyDark(){const m=lsg('g_dark')||'auto';H.classList.toggle('gdark',m==='dark'||(m==='auto'&&mq.matches))}
mq.addEventListener&&mq.addEventListener('change',applyDark);applyDark();
function cycleDark(){const o=['auto','dark','light'],m=lsg('g_dark')||'auto',n=o[(o.indexOf(m)+1)%3];lss('g_dark',n);applyDark();toast({auto:'🌗 Mode automatique',dark:'🌙 Mode sombre',light:'☀️ Mode clair'}[n])}
/* Thèmes de couleurs par église */
const ck=()=>{let e='';try{e=ME()&&curEgl()||''}catch(x){}return 'g_col_'+e};
function applyCol(){const c=lsg(ck())||'bleu';if(H.dataset.col!==c)H.dataset.col=c}
function cycleCol(){const o=['bleu','vert','bordeaux'],c=lsg(ck())||'bleu',n=o[(o.indexOf(c)+1)%3];lss(ck(),n);applyCol();toast('🎨 Thème '+n)}
/* Confirmation visible */
window.gToast=toast;function toast(t){let d=$('gtoast');if(!d){d=document.createElement('div');d.id='gtoast';d.style.cssText='position:fixed;left:50%;bottom:76px;transform:translateX(-50%);background:#16252f;color:#fff;padding:10px 16px;border-radius:99px;z-index:30;font-size:14px;transition:opacity .3s';document.body.appendChild(d)}d.textContent=t;d.style.opacity=1;clearTimeout(d._t);d._t=setTimeout(()=>d.style.opacity=0,2200)}
/* Recherche rapide */
const open=()=>{$('gsr').classList.add('on');$('gq').value='';$('gres').innerHTML='';setTimeout(()=>$('gq').focus(),50)},close=()=>$('gsr').classList.remove('on');
$('gsr').addEventListener('click',e=>{if(e.target.id==='gsr')close()});
const SRC=[['👥','membres','membres'],['📅','acts','acts'],['🏠','biens','biens']];
const nm=x=>x.nom||x.titre||x.nm||x.lib||x.design||x.designation||'';
$('gq').addEventListener('input',()=>{const q=$('gq').value.trim().toLowerCase(),r=$('gres');if(q.length<2){r.innerHTML='';return}let h='';
SRC.forEach(([ic,k,mod])=>{let a=[];try{a=db[k]||[];if(typeof own==='function')a=own(a)}catch(e){}
a.filter(x=>x&&nm(x).toLowerCase().includes(q)).slice(0,8).forEach(x=>{h+=`<a class=it data-m="${mod}" data-q="${E(nm(x))}">${ic} <b>${E(nm(x))}</b> <small>${E(x.statut||x.date||'')}</small></a>`})});
r.innerHTML=h||'<p class=mut>Aucun résultat.</p>'});
$('gres').addEventListener('click',e=>{const a=e.target.closest('.it');if(!a)return;close();try{go(a.dataset.m)}catch(x){}
setTimeout(()=>{const t=a.dataset.q.toLowerCase();const el=[...document.querySelectorAll('#main tr,#main .card,#main .ev')].reverse().find(n=>n.textContent.toLowerCase().includes(t)&&!n.querySelector('table'));if(el){el.scrollIntoView({block:'center'});el.classList.add('gflash');setTimeout(()=>el.classList.remove('gflash'),2500)}},250)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&ME()){e.preventDefault();open()}});
/* Menu du bas + boutons d'en-tête */
function can_(k){try{return can(k)}catch(e){return false}}
function bottom(){const m=ME(),nav=$('nav');let b=$('gbn');
if(!m||!nav){b&&b.remove();document.body.classList.remove('gbn');return}
if(!b){b=document.createElement('div');b.id='gbn';const msg=can_('correspondance')?'correspondance':'contact';
const it=[['accueil','🏠','Accueil'],['membres','👥','Membres'],['finance','💰','Finance'],[msg,'✉️','Messages']].filter(x=>can_(x[0]));
b.innerHTML=it.map(x=>`<a data-k="${x[0]}"><b>${x[1]}</b>${x[2]}</a>`).join('')+'<a data-k="plus"><b>☰</b>Plus</a>';
b.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;a.dataset.k==='plus'?tg():go(a.dataset.k)});document.body.appendChild(b)}
document.body.classList.add('gbn');let c='';try{c=cur}catch(e){}
b.querySelectorAll('a').forEach(a=>a.classList.toggle('on',a.dataset.k===c))}
function tools(){const h=document.querySelector('header'),nav=$('nav');if(!ME()||!h)return;
if(!$('gtools')){const d=document.createElement('span');d.id='gtools';d.innerHTML='<button title="Recherche rapide (Ctrl+K)">🔍</button>';d.firstChild.onclick=open;const cn=h.querySelector('.cn');cn?h.insertBefore(d,cn):h.appendChild(d)}
if(nav&&!$('gnavt')){const d=document.createElement('div');d.id='gnavt';d.innerHTML='<a>🎨 Thème d’affichage</a>';d.children[0].onclick=()=>window.v17ThemeSel&&window.v17ThemeSel();const w=nav.querySelector('.who');w?w.after(d):nav.prepend(d)}}
/* Compteurs animés + écrans vides accueillants */
function polish(){let c='';try{c=cur}catch(e){}if(c==='accueil')return;const dn=window._gdone=window._gdone||{};let any=false;
document.querySelectorAll('.grid .big,.kpi .big').forEach(el=>{if(el.dataset.gc)return;el.dataset.gc=1;any=true;if(dn[c])return;const v=el.textContent.trim();if(!/^\d{1,6}$/.test(v)||+v<2)return;const n=+v,t0=performance.now(),tn=el.firstChild;el.style.minWidth=el.offsetWidth+'px';el.style.fontVariantNumeric='tabular-nums';(function f(t){const p=Math.min(1,(t-t0)/600);tn.nodeValue=Math.round(n*p);p<1&&requestAnimationFrame(f)})(t0)});if(any)dn[c]=1;
document.querySelectorAll('#main p,#main .mut').forEach(el=>{if(el.dataset.ge||el.id||el.closest('.gempty')||el.closest('[id^=v15]')||el.children.length||!/^Aucun(e)?\s[^.]{0,45}\.?$/.test(el.textContent.trim()))return;el.dataset.ge=1;
const em={membres:['🌱','Ajouter le premier membre'],acts:['📅','Ajouter la première activité'],biens:['🏠','Ajouter le premier bien'],finance:['💰','Enregistrer la première entrée']}[c]||['📭',''];
const w=document.createElement('div');w.className='gempty';w.innerHTML=`<div class=em>${em[0]}</div><p data-ge=1>${E(el.textContent.trim())}</p>`;
if(em[1]){const bt=document.createElement('button');bt.className='pri';bt.textContent='➕ '+em[1];bt.onclick=()=>{const b=[...document.querySelectorAll('#main button')].find(x=>/ajouter|nouveau|enregistrer/i.test(x.textContent)&&x!==bt);b?b.click():0};w.appendChild(bt)}
el.replaceWith(w)})}
let to;const ob=new MutationObserver(()=>{clearTimeout(to);to=setTimeout(()=>{ob.disconnect();try{polish()}catch(e){}ob.observe(document.body,{childList:true,subtree:true})},400)});ob.observe(document.body,{childList:true,subtree:true});
setInterval(()=>{try{applyCol();tools();bottom()}catch(e){}},1500);
})();
