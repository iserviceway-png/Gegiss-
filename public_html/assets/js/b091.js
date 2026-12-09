
/* ===== Espaces Fédération / UCO : navigation par menu déroulant + zone de travail unique =====
   Réorganisation de l'interface uniquement : tous les blocs, boutons, calculs et droits existants sont conservés ;
   chaque entrée du menu affiche (ou déclenche) la fonctionnalité d'origine. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={cur:null,open:null,mob:false};
const sess=()=>window._fedSession&&window._fedSession.user?window._fedSession:null;
const isUco=()=>{const s=sess();return !!(s&&s.fed==='UCO')};
function css(){if($('fsnCss'))return;const s=document.createElement('style');s.id='fsnCss';s.textContent=`
.admw.fsn>.admnav,.admw.fsn>#v41ft,.admw.fsn>#v35ft,.admw.fsn>p.row{display:none!important}
.admw.fsn .fsn-pane{display:none!important}.admw.fsn .fsn-pane.fsn-on{display:block!important;animation:fsnIn .22s ease both}
.admw.fsn #fedOut{display:none}.admw.fsn #fedOut.fsn-on{display:block;animation:fsnIn .22s ease both}
.admw.fsn .fsn-dup{display:none!important}
@keyframes fsnIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.fsn-nav{position:relative;z-index:30;margin:0 0 12px;background:#fff;border:1px solid var(--bd,#d8dee6);border-radius:12px;box-shadow:0 1px 3px rgba(20,40,70,.06)}
.fsn-bar{display:flex;align-items:center;gap:4px;padding:6px}
.fsn-burger{display:none}
.fsn-groups{display:flex;gap:2px;flex-wrap:wrap;flex:1}
.fsn-g{position:relative}
.fsn-gb{display:flex;align-items:center;gap:7px;padding:9px 13px;border:0;background:transparent;border-radius:9px;font-weight:600;font-size:14px;line-height:1.2;font-family:inherit;color:var(--pri,#1b3a5c);cursor:pointer;white-space:nowrap}
.fsn-gb:hover,.fsn-g.open>.fsn-gb{background:#eef3f8}
.fsn-gb .ch{font-size:10px;opacity:.6;transition:transform .18s}.fsn-g.open>.fsn-gb .ch{transform:rotate(180deg)}
.fsn-g.has>.fsn-gb{box-shadow:inset 0 -3px var(--acc,#c8962a)}
.fsn-sub{display:none;position:absolute;left:0;top:calc(100% + 6px);min-width:250px;max-width:92vw;background:#fff;border:1px solid var(--bd,#d8dee6);border-radius:12px;box-shadow:0 10px 28px rgba(20,40,70,.16);padding:6px;animation:fsnIn .16s ease both}
.fsn-g.open>.fsn-sub{display:block}
.fsn-it{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:9px 11px;border:0;background:transparent;border-radius:8px;font-weight:500;font-size:14px;line-height:1.25;font-family:inherit;color:#243447;cursor:pointer}
.fsn-it .ic{width:22px;text-align:center;flex:none}
.fsn-it:hover{background:#f1f5f9}.fsn-it.on{background:#fff8e8;color:var(--pri,#1b3a5c);font-weight:700;box-shadow:inset 3px 0 var(--acc,#c8962a)}
.fsn-gb:focus-visible,.fsn-it:focus-visible,.fsn-burger:focus-visible,.fsn-x:focus-visible{outline:2px solid var(--acc,#c8962a);outline-offset:2px}
.fsn-hero{text-align:center;padding:44px 16px 52px;color:var(--mut,#6b7a86)}
.fsn-hero .big{font-size:42px;line-height:1}.fsn-hero h2{margin:10px 0 4px;color:var(--pri,#1b3a5c);font:600 22px Georgia,serif}
.fsn-hero p{margin:0 auto;max-width:460px;font-size:14px}
.fsn-ctx{display:flex;align-items:center;gap:8px;margin:0 0 10px;color:var(--mut,#6b7a86);font-size:13px}
.fsn-ctx b{color:var(--pri,#1b3a5c);font-size:15px}
.fsn-x{margin-left:auto;border:1px solid var(--bd,#d8dee6);background:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;font-size:13px}
@media(max-width:760px){
 .fsn-burger{display:flex;align-items:center;gap:8px;padding:10px 12px;border:0;background:transparent;font-weight:600;font-size:15px;font-family:inherit;color:var(--pri,#1b3a5c);width:100%;cursor:pointer}
 .fsn-bar{flex-direction:column;align-items:stretch}
 .fsn-groups{display:none;flex-direction:column;flex-wrap:nowrap}.fsn-nav.mob .fsn-groups{display:flex}
 .fsn-gb{width:100%;justify-content:space-between}
 .fsn-sub{position:static;box-shadow:none;border:0;border-left:2px solid #e4eaf1;border-radius:0;margin:2px 0 6px 14px;min-width:0;max-width:none;padding:2px 0 2px 4px}
 .fsn-hero{padding:28px 8px 34px}
}
.fsn-gb span:nth-child(2){flex:1;text-align:left}#soBody .tw{overflow-x:auto!important;max-width:100%}@media print{#soBody .tw{overflow:visible!important}}
@media(prefers-reduced-motion:reduce){.admw.fsn *{animation:none!important;transition:none!important}.fsn-sub{animation:none}}`;
 document.head.appendChild(s)}
const stOk=k=>{try{return window.statOff?statOff.rights()[k]:true}catch(e){return true}};
const btnOk=id=>{const b=$(id);return !!b&&b.style.display!=='none'&&!b.hidden};
const clickBtn=(id,out)=>()=>{const b=$(id);if(b&&!b.disabled)b.click()};
function menu(){
 const so=(sec,k)=>({pane:'soCard',so:sec,out:false,ok:()=>stOk(k)});
 return [
 {t:'Administration',i:'🏛️',items:[
  {t:'Annonces fédération',i:'📢',run:()=>window.v35Open&&v35Open('annFed'),ok:()=>typeof window.v35Open==='function'},
  {t:'Plan d’action fédéral',i:'🗓️',run:()=>window.go&&go('planFed'),ok:()=>typeof window.go==='function'},
  {t:'Mon département d’église',i:'🤝',run:clickBtn('btnFedDeptLink'),ok:()=>btnOk('btnFedDeptLink')},
  {t:'Vue fédération',i:'🏢',run:()=>window.v35Open&&v35Open('fedView'),ok:()=>typeof window.v35Open==='function'},
  Object.assign({t:'Structures (églises, districts, unions)',i:'🧭'},so('struct','adm'),{ok:()=>true})]},
 {t:'Membres et églises',i:'👥',items:[
  {t:'Consultation',i:'🔎',pane:'v26cons',ctx:true,ok:()=>!!$('v26cons')},
  {t:'Membres par église',i:'👥',pane:'v30mb',ok:()=>!!$('v30mb')},
  Object.assign({t:'Effectif des membres',i:'🧑‍🤝‍🧑'},so('membres','adm')),
  Object.assign({t:'Transferts, radiés, censurés',i:'🗂️'},so('statuts','adm')),
  Object.assign({t:'Baptisés',i:'✝️'},so('bapt','adm')),
  {t:'Biens (audit)',i:'🏠',run:clickBtn('btnFedBiens'),out:true,ok:()=>btnOk('btnFedBiens')}]},
 {t:'Finances',i:'💰',items:[
  Object.assign({t:'Suivi financier par devise',i:'💱'},so('fin','fin')),
  Object.assign({t:'Recettes par libellé et origine',i:'🧾'},so('orig','fin')),
  Object.assign({t:'Top 3 Camp Meeting',i:'🏕️'},so('camp','fin')),
  Object.assign({t:'Top 3 fonds de la Fédération',i:'🏛️'},so('fond','fin')),
  {t:'Rapport financier complet',i:'📑',run:clickBtn('frFedBtn'),out:true,ok:()=>btnOk('frFedBtn')}]},
 {t:'Statistiques et analyses',i:'📈',items:[
  {t:'Statistiques fédérales',i:'📊',run:()=>window.v41FedStats&&v41FedStats(),out:true,ctx:true,ok:()=>typeof window.v41FedStats==='function'},
  {t:'Gestion des cultes',i:'⛪',pane:'gcFed',ok:()=>!!$('gcFed')},
  {t:'Graphiques et diagrammes',i:'📉',run:clickBtn('fedChartsOn'),out:true,ctx:true,ok:()=>btnOk('fedChartsOn')}]},
 {t:'Rapports',i:'📋',items:[
  {t:'Rapport fédéral',i:'☑️',pane:'rap',out:true,ctx:true,ok:()=>!!rapPane()},
  {t:'Rapports fédéraux',i:'📄',run:()=>window.v41FedReports&&v41FedReports(),out:true,ctx:true,ok:()=>typeof window.v41FedReports==='function'},
  {t:'Rapports de la fédération (Trésorier, Secrétaire…)',i:'🗃️',pane:'frpBox',ok:()=>!!$('frpBox')}]},
 {t:'Contrôle et suivi',i:'🛡️',items:[
  {t:'Messagerie',i:'💬',run:clickBtn('btnFedChat'),ok:()=>btnOk('btnFedChat')},
  {t:'Circuit courrier',i:'🔄',run:clickBtn('btnCircuitCourrier'),ok:()=>btnOk('btnCircuitCourrier')},
  {t:'Circuit officiel Fédération ↔ Union',i:'🔐',run:()=>window.crc&&crc.open(),out:true,ok:()=>!!window.crc},
  {t:'Historique des rapports',i:'🕘',pane:'frpBox',hist:true,ok:()=>!!$('frpBox')}]}
 ]}
const rapPane=()=>{const b=$('fedReportBtn');return b?b.closest('.card'):null};
const paneEl=k=>k==='rap'?rapPane():$(k);
const ALLP=['v26cons','v30mb','frpBox','soCard','gcFed','rap'];
function ctxCard(w){return [...w.children].find(c=>c.classList&&c.classList.contains('admc')&&c.classList.contains('card'))}
function find(it){return it}
function apply(){const w=document.querySelector('.admw');if(!w||!$('frpBox')&&!$('fedReportBtn'))return;
 css();w.classList.add('fsn');
 ['btnFedDeptLink','btnFedBiens','btnFedChat','btnCircuitCourrier','frFedBtn'].forEach(id=>{const b=$(id);if(b)b.classList.add('fsn-dup')});
 const rp=rapPane();if(rp)rp.classList.add('fsn-pane');
 ['v26cons','v30mb','frpBox','soCard','gcFed'].forEach(k=>{const e=$(k);if(e)e.classList.add('fsn-pane')});
 const cx=ctxCard(w);if(cx)cx.classList.add('fsn-pane');
 const cur=S.cur;
 ALLP.forEach(k=>{const e=paneEl(k);if(e)e.classList.toggle('fsn-on',!!cur&&cur.pane===k)});
 if(cx)cx.classList.toggle('fsn-on',!!cur&&!!cur.ctx);
 const fo=$('fedOut');if(fo)fo.classList.toggle('fsn-on',!!cur&&!!cur.out);
 let hero=$('fsnHero');
 if(!cur){if(!hero){hero=document.createElement('div');hero.id='fsnHero';hero.className='card fsn-hero';w.appendChild(hero)}
  {const hh=`<div class=big>${isUco()?'🏢':'🏛️'}</div><h2>${isUco()?'Espace UCO':'Espace Fédération'}${sess()&&sess().fed&&!isUco()?' — '+E(sess().fed):''}</h2><p>Choisissez une fonctionnalité dans le menu ci-dessus : seul son contenu s’affiche ici.</p>`;if(hero.__h!==hh){hero.__h=hh;hero.innerHTML=hh}}hero.style.display=''}
 else if(hero)hero.style.display='none';
 let cb=$('fsnCtx');if(cur){if(!cb){cb=document.createElement('div');cb.id='fsnCtx';cb.className='fsn-ctx';const n=$('fsnNav');n.insertAdjacentElement('afterend',cb)}
  {const ch=`<span>${cur.g}</span><span>›</span><b>${cur.i} ${E(cur.t)}</b><button type=button class=fsn-x onclick="fsnNav.home()">✕ Fermer</button>`;if(cb.__h!==ch){cb.__h=ch;cb.innerHTML=ch}};cb.style.display=''}else if(cb)cb.style.display='none';
 if(cur&&cur.pane==='soCard'&&window.statOff&&$('soBody')&&statOff._SO.sec!==cur.so)statOff.view(cur.so);
}
function buildNav(){const w=document.querySelector('.admw');if(!w)return;let n=$('fsnNav');
 const M=menu(),vis=M.map(g=>Object.assign({},g,{items:g.items.filter(x=>{try{return x.ok?x.ok():true}catch(e){return false}})})).filter(g=>g.items.length);
 const sig=vis.map(g=>g.t+':'+g.items.map(x=>x.t).join(',')).join('|')+'#'+(S.cur?S.cur.t:'')+(isUco()?'U':'F');
 if(n&&n.__sig===sig)return;
 if(!n){n=document.createElement('div');n.setAttribute('role','navigation');n.id='fsnNav';n.className='fsn-nav';n.setAttribute('aria-label','Menu de l’espace');const hd=w.querySelector('.admnav');(hd||w.firstChild).insertAdjacentElement('afterend',n)}
 n.__sig=sig;S.map={};
 n.innerHTML=`<div class=fsn-bar><button type=button class=fsn-burger aria-expanded=false onclick="fsnNav.burger()">☰ Menu</button><div class=fsn-groups>${vis.map((g,gi)=>`<div class="fsn-g${S.open===gi?' open':''}${S.cur&&S.cur.g===g.t?' has':''}"><button type=button class=fsn-gb aria-haspopup=true aria-expanded=${S.open===gi} onclick="fsnNav.toggle(${gi})"><span>${g.i}</span><span>${E(g.t)}</span><span class=ch>▼</span></button><div class=fsn-sub role=menu>${g.items.map((it,ii)=>{S.map[gi+'.'+ii]=Object.assign({g:g.t},it);return `<button type=button role=menuitem class="fsn-it${S.cur&&S.cur.t===it.t&&S.cur.g===g.t?' on':''}" onclick="fsnNav.go(${gi},${ii})"><span class=ic>${it.i}</span><span>${E(it.t)}</span></button>`}).join('')}</div></div>`).join('')}</div></div>`;
 n.classList.toggle('mob',S.mob)}
function tick(){try{buildNav();apply()}catch(e){console.warn('fsn',e)}}
window.fsnNav={
 toggle(gi){S.open=S.open===gi?null:gi;const n=$('fsnNav');n.__sig='';tick()},
 burger(){S.mob=!S.mob;const n=$('fsnNav');if(n){n.classList.toggle('mob',S.mob);const b=n.querySelector('.fsn-burger');if(b)b.setAttribute('aria-expanded',String(S.mob))}},
 go(gi,ii){const it=S.map&&S.map[gi+'.'+ii];if(!it)return;S.open=null;S.mob=false;
  const same=!!(S.cur&&S.cur.t===it.t&&S.cur.g===it.g);
  if(it.run&&!it.pane){S.cur=it.out?it:null;if(!it.out)S.cur=null;const n=$('fsnNav');n.__sig='';tick();try{it.run()}catch(e){console.warn(e)}return}
  S.cur=it;const n=$('fsnNav');n.__sig='';tick();
  if(it.pane==='soCard'&&window.statOff)statOff.view(it.so);
  if(it.hist&&window.fedRap&&fedRap.run){try{fedRap.run('hist')}catch(e){}}
  if(!same){const t=document.getElementById('fsnCtx');if(t)t.scrollIntoView({behavior:'smooth',block:'nearest'})}},
 home(){S.cur=null;S.open=null;const n=$('fsnNav');if(n)n.__sig='';tick()},
 _S:S};
/* le menu et les blocs sont (ré)appliqués à chaque nouvel affichage de l'espace */
let busy=0;const mo=new MutationObserver(()=>{if(busy)return;busy=1;try{const w=document.querySelector('.admw');
  if(w&&!w.__fsn&&($('frpBox')||$('fedReportBtn'))){w.__fsn=1;S.cur=null;S.open=null;S.mob=false}
  if(w&&w.__fsn)tick()}catch(e){}try{mo.takeRecords()}catch(e){}busy=0});
mo.observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{if(S.open!==null&&!(e.target.closest&&e.target.closest('.fsn-g'))){S.open=null;const n=$('fsnNav');if(n){n.__sig='';tick()}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.open!==null){S.open=null;const n=$('fsnNav');if(n){n.__sig='';tick()}}});
})();
