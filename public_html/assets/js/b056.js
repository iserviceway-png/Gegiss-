
/* GEGISS V1.32 — listes de départements rétractables + Anciennat : tous les départements répertoriés */
(function(){'use strict';
if(window.__v32)return;window.__v32=1;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const css=document.createElement('style');css.textContent=`
.v32h{display:flex;align-items:center;gap:8px;cursor:pointer;user-select:none}
.v32h .v32c{margin-left:auto;font-size:18px;transition:transform .15s}.v32h.cl .v32c{transform:rotate(-90deg)}
.v32h small{opacity:.7}.v32q{margin:6px 0;width:100%}
.v32x{display:none!important}`;document.head.appendChild(css);
const KEY=t=>'v32_'+nz(t);
const st=(t,def)=>{try{const v=sessionStorage.getItem(KEY(t));return v===null?def:v==='1'}catch(e){return def}};
const setSt=(t,o)=>{try{sessionStorage.setItem(KEY(t),o?'1':'0')}catch(e){}};
const MATCH=/(Espaces des départements|^\W*Départements\W*$|Départements — nombre|Départements du système)/i;
function head(card){return [...card.children].find(c=>/^H[2-4]$/.test(c.tagName))||[...card.children].find(c=>c.querySelector&&c.querySelector(':scope > h2,:scope > h3,:scope > h4'))}
function collapsify(card){
  if(card.dataset.v32)return;const hd=head(card);if(!hd)return;
  const h=/^H[2-4]$/.test(hd.tagName)?hd:hd.querySelector(':scope > h2,:scope > h3,:scope > h4');const title=(h.textContent||'').trim();if(!MATCH.test(title))return;
  const body=[...card.children].filter(c=>c!==hd&&!c.classList.contains('v32q'));if(!body.length)return;
  card.dataset.v32='1';
  const cnt=card.querySelectorAll('button,tbody tr,li,.ev').length;
  const open0=st(title,(typeof cur!=='undefined'&&cur==='depts'));
  const wrap=document.createElement('div');wrap.className='v32b';body.forEach(b=>wrap.appendChild(b));card.appendChild(wrap);
  h.classList.add('v32h');h.insertAdjacentHTML('beforeend','<small>('+Math.max(0,cnt)+')</small><span class=v32c>▾</span>');
  h.setAttribute('role','button');h.tabIndex=0;
  const apply=o=>{h.classList.toggle('cl',!o);h.setAttribute('aria-expanded',o?'true':'false');wrap.style.display=o?'':'none';setSt(title,o)};
  h.addEventListener('click',()=>apply(wrap.style.display==='none'));h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();apply(wrap.style.display==='none')}});
  /* recherche dynamique dans la liste */
  const items=[...wrap.querySelectorAll('button,tbody tr,li')].filter(x=>!x.closest('.v32q'));
  if(items.length>6){const q=document.createElement('input');q.type='search';q.className='v32q';q.placeholder='🔍 Rechercher un département…';
    q.addEventListener('input',()=>{const v=nz(q.value);items.forEach(x=>{x.classList.toggle('v32x',!!v&&!nz(x.textContent).includes(v))})});wrap.insertBefore(q,wrap.firstChild)}
  apply(open0);
}
function scan(){try{document.querySelectorAll('#main .card, #main .v15chart').forEach(collapsify)}catch(e){}}
let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(scan,120)}).observe(document.documentElement,{childList:true,subtree:true});
setInterval(scan,1500);

/* Anciennat : tous les départements répertoriés (catalogue, spécialisés, créés dans l'église) */
function allDepts(){const o=[],s=new Set(),add=n=>{n=String(n||'').trim();const k=nz(n);if(n&&k&&!s.has(k)){s.add(k);o.push(n)}};
  (window.DEPS_CAT||[]).forEach(d=>add(d[2]));['École du sabbat','Développement','G.C.V','Ministère personnel','Gestion des biens','Anciennat'].forEach(n=>{if(n!=='Anciennat')add(n)});
  (db.depts||[]).forEach(d=>add(d.nom));return o}
function fixAnc(){try{const s=document.getElementById('an_d');if(!s||s.dataset.v32)return;s.dataset.v32='1';const cur=s.value;
  s.innerHTML='<option value="">— aucun —</option>'+allDepts().map(d=>`<option>${E(d)}</option>`).join('');s.value=cur}catch(e){}}
setInterval(fixAnc,500);
window.GEGISS_V32=1;
})();

