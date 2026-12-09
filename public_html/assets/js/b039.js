
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const staff=()=>{const m=ME();try{return !!(m&&(m.role==='admin'||can('membres')))}catch(e){return false}};
const VS=[['Psaume 23:1','L’Éternel est mon berger : je ne manquerai de rien.'],['Jean 3:16','Car Dieu a tant aimé le monde qu’il a donné son Fils unique, afin que quiconque croit en lui ne périsse point, mais qu’il ait la vie éternelle.'],['Philippiens 4:13','Je puis tout par celui qui me fortifie.'],['Matthieu 11:28','Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.'],['Proverbes 3:5','Confie-toi en l’Éternel de tout ton cœur, et ne t’appuie pas sur ta sagesse.'],['Psaume 46:2','Dieu est pour nous un refuge et un appui, un secours qui ne manque jamais dans la détresse.'],['Ésaïe 41:10','Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu ; je te fortifie, je viens à ton secours, je te soutiens de ma droite triomphante.']];
const verse=()=>{const t=new Date(),d=Math.floor((t-new Date(t.getFullYear(),0,0))/864e5),v=VS[d%VS.length];return `<div class=card id=gverse style="border-left:4px solid var(--acc)"><small class=mut>📖 Verset du jour</small><div style="margin:4px 0;font-style:italic">« ${E(v[1])} »</div><small class=mut>${E(v[0])} (Louis Segond)</small></div>`};
const days=d=>{const t=new Date();t.setHours(0,0,0,0);return Math.round((d-t)/864e5)};
const when=n=>n===0?'aujourd’hui':n===1?'demain':n<0?'il y a '+(-n)+' j':'dans '+n+' j';
function rappels(){if(!staff())return '';let a=[];try{a=db.membres||[];if(typeof own==='function')a=own(a)}catch(e){}
const t=new Date();t.setHours(0,0,0,0);const B=[],C=[];
a.forEach(m=>{if(!m)return;const b=String(m.bapt||'').match(/^(\d{4})-(\d{2})-(\d{2})/);if(b&&m.statut!=='Radié'&&m.statut!=='Transféré'){let d=new Date(t.getFullYear(),+b[2]-1,+b[3]);if(d<t)d.setFullYear(d.getFullYear()+1);const n=days(d),y=d.getFullYear()-(+b[1]);if(n<=7&&y>0)B.push([n,m.nom,y])}
if(m.statut==='Censuré'&&m.censFin){const d=new Date(m.censFin);if(!isNaN(d)){const n=days(d);if(n<=30&&n>=-7)C.push([n,m.nom,m.censFin])}}});
B.sort((x,y)=>x[0]-y[0]);C.sort((x,y)=>x[0]-y[0]);
const li=(L,f)=>L.slice(0,8).map(x=>`<div style="padding:4px 0;border-bottom:1px solid var(--bd)">${f(x)}</div>`).join('');
if(!B.length&&!C.length)return `<div class=card id=grap><b>🔔 Rappels de la semaine</b><p class=mut style="margin:4px 0 0">Aucun anniversaire de baptême ni fin de censure à signaler.</p></div>`;
return `<div class=card id=grap><b>🔔 Rappels de la semaine</b>${B.length?`<h4 style="margin:8px 0 2px">🎂 Anniversaires de baptême</h4>${li(B,x=>`${E(x[1])} — ${x[2]} an${x[2]>1?'s':''} <small class=mut>(${when(x[0])})</small>`)}`:''}${C.length?`<h4 style="margin:8px 0 2px">⏳ Fin de censure</h4>${li(C,x=>`${E(x[1])} — ${E(x[2])} <small class=mut>(${when(x[0])})</small>`)}`:''}</div>`}
const prog=()=>{try{return db.progSem&&db.progSem[curEgl()]}catch(e){return null}};
window.gShareWA=function(){const p=prog();if(!p||!p.contenu)return alert('Aucun programme publié pour cette semaine.');let eg='';try{eg=curEgl()}catch(e){}
const t='⛪ '+eg+'\n📅 Programme de la semaine'+(p.maj?' (mis à jour le '+p.maj+')':'')+'\n\n'+p.contenu;window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank')};
const share=()=>{const p=prog();return p&&p.contenu?`<div class=card id=gwa><button class=pri onclick="gShareWA()">📲 Partager le programme par WhatsApp</button></div>`:''};
window.gVerse=verse;const _va=V.accueil;V.accueil=function(){let h=_va.apply(this,arguments);try{h=verse()+rappels()+share()+h}catch(e){}return h};
if(V.calendrier){const _vc=V.calendrier;V.calendrier=function(){let h=_vc.apply(this,arguments);try{h=share()+h}catch(e){}return h}}
})();

