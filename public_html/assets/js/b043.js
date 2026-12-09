
(function(){
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const lg=()=>{try{return localStorage.getItem('g_lang')||'fr'}catch(e){return 'fr'}};
/* V1.52 : module « Message d’accueil » supprimé (saisie, droits, menu). */
/* espace membre */
/* V1.52 : carte « Bienvenue » de l’espace membre supprimée */
window.mhShare=function(eg){const p=db.progSem&&db.progSem[eg];if(!p||!p.contenu)return;window.open('https://wa.me/?text='+encodeURIComponent('⛪ '+eg+'\n📅 Programme de la semaine'+(p.maj?' (mis à jour le '+p.maj+')':'')+'\n\n'+p.contenu),'_blank')};
const today=()=>new Date().toISOString().slice(0,10);
const when=d=>{const n=Math.round((new Date(d)-new Date(today()))/864e5);return n===0?'aujourd’hui':n===1?'demain':'dans '+n+' j'};
function cards(m){let h='';
try{if(window.gVerse)h+=window.gVerse()}catch(e){}
const p=db.progSem&&db.progSem[m.egl];if(p&&p.contenu)h+=`<div class=card id=gmp><h3 style="margin:0 0 4px">📅 Programme du Sabbat</h3><div style="white-space:pre-wrap">${E(p.contenu)}</div><small class=mut>Mis à jour le ${E(p.maj||'')}</small><div style="margin-top:8px"><button onclick="mhShare('${E(m.egl).replace(/'/g,'’')}')">📲 Partager par WhatsApp</button></div></div>`;
if(m.dept){const A=(db.acts||[]).filter(a=>a&&norm(a.egl||m.egl)===norm(m.egl)&&norm(a.dept)===norm(m.dept)&&a.date&&a.date>=today()&&!/Réalisée/.test(a.etat||'')).sort((x,y)=>x.date.localeCompare(y.date)).slice(0,5);
h+=`<div class=card id=gmd><h3 style="margin:0 0 4px">📅 Activités de mon département — ${E(m.dept)}</h3>${A.length?A.map(a=>`<div style="padding:5px 0;border-bottom:1px solid var(--bd)"><b>${E(a.nom)}</b> <small class=mut>(${when(a.date)})</small><br><small class=mut>${E(a.date)}${a.lieu?' · '+E(a.lieu):''}</small></div>`).join(''):'<p class=mut style="margin:0">Aucune activité prévue pour le moment.</p>'}</div>`}
return h}
const _mh=window.memberHome;if(_mh)window.memberHome=function(mid){_mh.apply(this,arguments);try{const m=(db.membres||[]).find(x=>x.id===mid),r=$('root');if(!m||!r||$('gmd'))return;const c=r.querySelector('.card');if(c&&!r.querySelector('#gmp,#gmd'))c.insertAdjacentHTML('afterend',cards(m))}catch(e){}};
})();

