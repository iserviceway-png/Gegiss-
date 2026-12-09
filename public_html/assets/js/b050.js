
(function(){
const $=id=>document.getElementById(id);
const st=document.createElement('style');st.textContent='#gmt .gmp>.card,#gmt .gmp>#v15mi>.card,#gmt .gmp>#v15mi{margin:0!important;box-shadow:none!important}#gmt .gmt_t{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#gmt .gmt_t button{font-size:13px;padding:6px 10px}';document.head.appendChild(st);
function parts(root){const cards=[...root.querySelectorAll('.card')],byH=re=>cards.find(c=>{const h=c.querySelector('h3,h4');return h&&re.test(h.textContent)&&!c.closest('#gmt')});
return [['statut','📋 Mon statut',byH(/Mon statut dans l/)],['vie','🙏 Ma vie',root.querySelector('#v15mi')||byH(/Ma vie dans l/)],['dem','🗂️ Mes demandes',byH(/Mes demandes/)],['recus','🧾 Reçus de dons',root.querySelector('#grc')],['resp','👥 Responsables',root.querySelector('#gaf')]].filter(x=>x[2])}
window.mtShow=function(k){window._mtab=k;document.querySelectorAll('#gmt .gmp').forEach(p=>p.style.display=p.dataset.k===k?'':'none');document.querySelectorAll('#gmt .gmt_t button').forEach(b=>b.className=b.dataset.k===k?'pri':'')};
function group(){const root=$('root');if(!root||$('gmt'))return;const P=parts(root);if(P.length<2)return;
const first=P.map(x=>x[2]).sort((a,b)=>(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)?-1:1)[0];
const host=document.createElement('div');host.className='card';host.id='gmt';
host.innerHTML='<h3 style="margin:0">📌 Mon espace personnel</h3><div class=gmt_t>'+P.map(x=>`<button data-k="${x[0]}" onclick="mtShow('${x[0]}')">${x[1]}</button>`).join('')+'</div><div class=gmt_b></div>';
first.before(host);const body=host.querySelector('.gmt_b');
P.forEach(x=>{const d=document.createElement('div');d.className='gmp';d.dataset.k=x[0];d.style.display='none';d.appendChild(x[2]);body.appendChild(d)});
mtShow(P.some(x=>x[0]===window._mtab)?window._mtab:P[0][0])}
const _mh=window.memberHome;if(_mh)window.memberHome=function(mid){window._mtab=window._mtab||'statut';_mh.apply(this,arguments);try{group();setTimeout(()=>{try{group()}catch(e){}},500)}catch(e){}};
})();

