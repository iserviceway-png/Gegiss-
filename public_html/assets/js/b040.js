
(function(){
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const isAdm=()=>{const m=ME();return !!(m&&m.role==='admin')};
const norm=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
/* V1.40 : module « Affectations » (doublon) supprimé — ne reste que « Affectation » (module v23).
   Les fonctions de publication ci-dessous (listes de responsables, annonces récentes) restent actives
   mais lisent désormais l'historique du module « Affectation » unique (db.affect) au lieu de l'ancien
   magasin db.affectations, afin de ne perdre aucune fonctionnalité visible par les membres. */
const AF=()=>{const L=Array.isArray(db.affect)?db.affect:[];return L.map(a=>({id:a.id,date:a.date,ts:a.ts,type:a.level,struct:a.structure,egl:a.level==='eglise'?a.structure:'',fed:a.fed||'',sortant:(a.out&&a.out.nom)||'—',entrant:(a.in&&a.in.nom)||'',remplacant:!!a.remplacant,par:a.by}))};
const FEDSF=()=>window.gFeds?window.gFeds():['UCO','ACO','MIKIN'];
const isFedAdm=r=>!r.blocked&&!r.union&&!r.poste&&!String(r.fedDept||'').trim();
/* publication : listes de responsables et annonces */
const tag=x=>x.remplacant?' <span class=tag>remplaçant</span>':'';
function officials(eg){const P=(db.users||[]).filter(u=>u.role==='pasteur'&&!u.blocked&&(!eg||norm(u.eglise)===norm(eg)));return{P,F:FEDSF().map(f=>[f,(db.fedResp||[]).filter(r=>isFedAdm(r)&&r.fed===f)]),U:(db.users||[]).filter(u=>u.role==='admin'&&!u.blocked)}}
function offCard(eg,title){const o=officials(eg),row=(a,b)=>`<div style="padding:5px 0;border-bottom:1px solid var(--bd)"><b>${a}</b><br><small class=mut>${b}</small></div>`;
return `<div class=card id=gaf><h3 style="margin:0 0 6px">${title}</h3>${o.P.map(p=>row(E(p.nom)+tag(p),'Pasteur · '+E(p.eglise||'—'))).join('')||'<p class=mut>Aucun pasteur enregistré.</p>'}${o.F.map(([f,l])=>l.map(r=>row(E(r.nom)+tag(r),'Administrateur fédéral · '+f)).join('')).join('')}${o.U.map(r=>row(E(r.nom)+tag(r),'Administrateur union')).join('')}</div>`}
const ann=(eg,days,max)=>{const lim=Date.now()-days*864e5;return AF().filter(a=>a.ts>=lim&&(!eg||a.type!=='eglise'||norm(a.egl)===norm(eg))).slice(0,max).map(a=>`<div style="border-left:4px solid var(--acc);padding:4px 10px;margin:6px 0">📢 <b>${E(a.entrant)}</b>${a.remplacant?' <span class=tag>remplaçant</span>':''} est affecté(e) comme ${a.type==='eglise'?'pasteur de l’église <b>'+E(a.struct)+'</b>':a.type==='federation'?'administrateur de la fédération <b>'+E(a.struct)+'</b>':'administrateur de l’Union'}${a.sortant&&a.sortant!=='—'?' <small class=mut>(succède à '+E(a.sortant)+')</small>':''}.<br><small class=mut>${E(a.date)}</small></div>`).join('')};
const _mh=window.memberHome;if(_mh)window.memberHome=function(mid){_mh.apply(this,arguments);try{const m=db.membres.find(x=>x.id===mid),r=$('root'),c=r&&r.querySelector('.card');if(!m||!c||$('gaf'))return;const a=ann(m.egl,120,3);c.insertAdjacentHTML('afterend',(a?`<div class=card id=gafa><h3 style="margin:0 0 4px">📢 Annonce officielle</h3>${a}</div>`:'')+offCard(m.egl,'👥 Responsables'))}catch(e){}};
if(V.enseign){const _ve=V.enseign;V.enseign=function(){let h=_ve.apply(this,arguments);try{const a=ann('',365,5);h=(a?`<div class=card><h3 style="margin:0 0 4px">📢 Affectations validées</h3>${a}</div>`:'')+offCard('','👔 Pasteurs et administrateurs')+h}catch(e){}return h}}
const _va=V.accueil;V.accueil=function(){let h=_va.apply(this,arguments);try{const m=ME(),a=ann(isAdm()?'':(typeof curEgl==='function'?curEgl():''),60,3);if(a)h=`<div class=card id=gaa><h3 style="margin:0 0 4px">📢 Affectations récentes</h3>${a}</div>`+h}catch(e){}return h};
/* ancien module d'administration « Affectations » (afSet/afGo/V.affect, menu « affect ») entièrement retiré :
   la gestion des affectations se fait uniquement via le module « Affectation » (menu Administration). */
window.go=(function(g){if(g.__v40aff)return g;const w=function(m){if(m==='affect')return g('affectation');return g.apply(this,arguments)};w.__v40aff=1;return w})(window.go);
})();


