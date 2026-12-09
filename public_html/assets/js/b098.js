
/* ═══ V1.78 — IDENTITÉ DE L'ESPACE (Union / Fédération) + registre Fédérations/Unions alimenté par la base ═══
   Union  : tous les en-têtes/rapports/impressions affichent « UNION DU CONGO OUEST (U.C.O.) », sans mention « Fédération ».
   Fédération : identité fédérale inchangée. L'espace est déduit de la session administrative (window._fedSession). */
(function(){if(window.GID)return;
const Z=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const UNION='UNION DU CONGO OUEST (U.C.O.)',RESP='Responsable de l’Union',RAPG='Rapport Général du Responsable de l’Union';
function kindOf(n){try{if(window.fedKind)return fedKind(n)}catch(e){}return Z(n)==='uco'?'union':'fed'}
function space(){const s=window._fedSession;if(!s||!s.fed)return null;return(Z(s.fed)==='uco'||kindOf(s.fed)==='union')?'union':'federation'}
function unionName(){const s=window._fedSession;return s&&Z(s.fed)!=='uco'&&s.fed?String(s.fed).toUpperCase():UNION}
/* texte d'un document/écran affiché à l'Union : intitulés réservés à la Fédération remplacés */
function uText(t){return String(t).replace(/Rapport G[ée]n[ée]ral\s+Responsable f[ée]d[ée]ral/gi,RAPG).replace(/Rapport f[ée]d[ée]ral/gi,RAPG).replace(/Responsable f[ée]d[ée]ral/gi,RESP).replace(/F[ée]d[ée]ration\s*:\s*UCO/g,'Union : U.C.O.')}
function uHead(h){return String(h).replace(/(<div class=["']?rh-org["']?>)[\s\S]*?(<\/div><div class=["']?rh-sp)/,'$1<b>'+unionName()+'</b>$2')}
const _rp=window.rptPrepare;
if(typeof _rp==='function'){window.rptPrepare=function(){let r=_rp.apply(this,arguments);try{if(space()==='union'&&typeof r==='string')r=uText(uHead(r))}catch(e){}return r}}
const _rh=window.rptHead;
if(typeof _rh==='function'){window.rptHead=function(o){try{if(space()==='union')o=Object.assign({},o||{},{org:'<b>'+unionName()+'</b>'})}catch(e){}return _rh.call(this,o)}}
/* écrans : badge « Connecté comme », titres de rapport… (texte seulement, jamais les champs de saisie ni les données) */
let busy=false,tm=0;
function fixDom(){if(busy||space()!=='union')return;busy=true;try{const r=document.getElementById('root');if(!r)return;const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|INPUT)$/.test(p.nodeName))return NodeFilter.FILTER_REJECT;return/f[ée]d[ée]ral|F[ée]d[ée]ration\s*:\s*UCO/i.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});const L=[];while(w.nextNode())L.push(w.currentNode);L.forEach(n=>{const v=uText(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v})}catch(e){}finally{busy=false}}
try{new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(fixDom,60)}).observe(document.documentElement,{childList:true,subtree:true,characterData:false})}catch(e){}
window.GID={space,unionName,UNION,uText,fix:fixDom};
/* registre : les fédérations officielles ACO et MIKIN sont inscrites une seule fois dans la base (db.entites) ; ensuite toutes les listes lisent la base */
function seed(){try{if(typeof db==='undefined'||!db||!me||me.role!=='admin')return;db.entites=Array.isArray(db.entites)?db.entites:[];db.entSup=Array.isArray(db.entSup)?db.entSup:[];let ch=0;
 ['ACO','MIKIN'].forEach(n=>{if(db.entSup.some(x=>Z(x)===Z(n))||db.entites.some(e=>e&&Z(e.nom)===Z(n)))return;db.entites.push({id:'en_seed_'+Z(n),type:'fed',nom:n,date:new Date().toISOString().slice(0,10),seed:1});ch++});
 if(ch){try{log('Registre des fédérations : '+ch+' entité(s) officielle(s) inscrite(s) dans la base')}catch(e){}save();try{window.refreshFedUnionLists&&refreshFedUnionLists()}catch(e){}}}catch(e){}}
setInterval(seed,5000);setTimeout(seed,1500);
/* anti-doublon : « Union du Congo Ouest » = l'Union UCO déjà existante */
const _ea=window.entAdd;
if(typeof _ea==='function'){window.entAdd=function(){try{const n=(document.getElementById('v29en')||{}).value;if(Z(n)==='uniondecongoouest'||Z(n)==='uniondukongoouest'||Z(n)==='uniondecongoouest'||Z(n)==='uniondu'+'congoouest')return alert('Cette Union existe déjà : UNION DU CONGO OUEST (U.C.O.).')}catch(e){}return _ea.apply(this,arguments)}}
})();
