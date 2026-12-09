
/* ═══ V1.80 — GESTION CENTRALE DES IMAGES (SUPERADMIN exclusif) ═══
   Inventaire : tous les emplacements visuels du portail (PHOTOS) regroupés par département / rubrique.
   Aucun nouvel emplacement n'est créé ; l'ajout se fait dans un carrousel existant.
   Données : db.visuels = {slots, orders, extras, log}. Les originaux ne sont jamais supprimés : « retirer » = désactiver (réversible). */
(function(){if(window.GVIS)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const OK=/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const isSup=()=>{try{return !!(me&&me.sup&&!me.blocked)}catch(e){return false}};
const V0=()=>{if(!db.visuels||typeof db.visuels!=='object')db.visuels={};const v=db.visuels;['slots','orders','extras'].forEach(k=>{if(!v[k]||typeof v[k]!=='object')v[k]={}});if(!Array.isArray(v.log))v.log=[];return v};
const deny=()=>{if(!isSup()){try{alert('⛔ La gestion des images est réservée au SUPERADMIN.')}catch(e){}return false}return true};
const stamp=a=>{const v=V0();v.log.push({t:Date.now(),by:me.nom||me.login||'',a});if(v.log.length>200)v.log=v.log.slice(-200);try{log('Images : '+a)}catch(e){}};
const GROUPS=[
 ['En-tête du portail (logo de l’Église, haut à droite)',['logoEglise']],
 ['Accueil — carrousel principal',['louange','chorale','priere','culte','bible','enfant','president'],'hero'],
 ['Rubrique Méditation',['medPriere','medBible','medRecueil','priereFemme'],'rub:meditation'],
 ['Rubrique Enseignement',['ensEtude','ensPred','ensGroupe','bibleSoleil'],'rub:enseignement'],
 ['Rubrique Vie chrétienne',['vieCulte','vieService','vieCommunion'],'rub:vie-chretienne'],
 ['Département MIFEM',['mifem','mifem3','mifem4','mifem5','mamans','mifem6','mifem7']],
 ['Département Jeunesse Adventiste (J.A.)',['jeunesse','jeunesse2']],
 ['Musique et chorales',['choraleDos','chant','choraleGospel']],
 ['Camp Meeting',['camp']],
 ['École du Sabbat et culte',['sabbat','sabbatPsaume']],
 ['Annonces et événements',['evenements','blog','encourage']]
];
function registry(){const P=(window.gpVis&&gpVis.photos())||[],used=new Set();const g=GROUPS.map(([t,ks,c])=>{ks=ks.filter(k=>P.includes(k));ks.forEach(k=>used.add(k));return {t,keys:ks,car:c||''}});
 const rest=P.filter(k=>!used.has(k));if(rest.length)g.push({t:'Autres emplacements (présidence, services, galerie)',keys:rest,car:''});return g}
const slot=k=>V0().slots[k]||{};
function setSlot(k,patch){const v=V0();v.slots[k]=Object.assign({},v.slots[k]||{},patch);return v.slots[k]}
const done=()=>{if(save()===false)return false;try{if(window.gpPortal&&gpPortal.render&&document.getElementById('gpRoot'))gpPortal.render()}catch(e){}go('superadmin');return true};
function fit(file,cb){const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const m=1600,s=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*s));c.height=Math.max(1,Math.round(i.height*s));c.getContext('2d').drawImage(i,0,0,c.width,c.height);let u=c.toDataURL('image/webp',.82);if(!/^data:image\/webp/.test(u))u=c.toDataURL('image/jpeg',.82);cb(u)};i.onerror=()=>alert('Image illisible : '+file.name);i.src=r.result};r.readAsDataURL(file)}
const pick=(cb)=>{const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=()=>{const x=f.files&&f.files[0];if(x)fit(x,cb)};f.click()};
const GV={
 registry,
 replace(k){if(!deny())return;pick(u=>GV.setSrc(k,u))},
 setSrc(k,u){if(!deny())return false;if(!OK.test(u||''))return alert('Image non valide (WebP, JPEG ou PNG).');if(u.length>1.6e6)return alert('Image trop lourde après compression.');setSlot(k,{src:u,ts:Date.now()});stamp('image remplacée : '+k);return done()},
 restore(k){if(!deny())return;const s=slot(k);delete s.src;V0().slots[k]=s;stamp('image d’origine rétablie : '+k);return done()},
 toggle(k){if(!deny())return;const s=slot(k);setSlot(k,{actif:s.actif===false});stamp((s.actif===false?'image activée : ':'image désactivée : ')+k);return done()},
 meta(k){if(!deny())return;const t=(document.getElementById('vt_'+k)||{}).value||'',d=(document.getElementById('vd_'+k)||{}).value||'';setSlot(k,{titre:t.trim().slice(0,120),desc:d.trim().slice(0,300)});stamp('titre/description : '+k);return done()},
 move(cid,k,dir){if(!deny())return;const all=(window.gpVis&&gpVis.carousels()[cid])||[];const v=V0();let o=Array.isArray(v.orders[cid])?v.orders[cid].filter(x=>all.includes(x)):[];all.forEach(x=>{if(!o.includes(x))o.push(x)});const i=o.indexOf(k),j=i+dir;if(i<0||j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];v.orders[cid]=o;stamp('ordre '+cid);return done()},
 addTo(cid){if(!deny())return;pick(u=>GV.addSrc(cid,u))},
 addSrc(cid,u){if(!deny())return false;if(!OK.test(u||''))return alert('Image non valide.');if(!(window.gpVis&&gpVis.carousels()[cid]))return alert('Carrousel inconnu.');const v=V0(),id='v'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);(v.extras[cid]=v.extras[cid]||[]).push({id,src:u,ts:Date.now()});stamp('image ajoutée à '+cid);return done()},
 remove(k){if(!deny())return;if(/^x_/.test(k)){const id=k.slice(2),v=V0();Object.keys(v.extras).forEach(c=>{v.extras[c]=(v.extras[c]||[]).filter(e=>e.id!==id)});delete v.slots[k];Object.keys(v.orders).forEach(c=>{v.orders[c]=(v.orders[c]||[]).filter(x=>x!==k)});stamp('image supprimée : '+k);return done()}
  const s=slot(k);delete s.src;s.actif=false;V0().slots[k]=s;stamp('image retirée (désactivée) : '+k);return done()}
};
window.GVIS=GV;
const card=(k)=>{const s=slot(k),on=s.actif!==false,cur=(window.gpVis&&gpVis.current(k))||'',extra=/^x_/.test(k);
 const th=(OK.test(cur)||/^assets\//.test(cur))?`<img src="${esc(cur)}" alt="" style="width:92px;height:62px;object-fit:cover;border-radius:6px;${on?'':'opacity:.35;filter:grayscale(1)'}" loading="lazy">`:'<span class=mut>—</span>';
 return `<div class=card data-vk="${esc(k)}" style="padding:10px"><div class=row style="gap:10px;align-items:flex-start;flex-wrap:wrap">${th}<div style="flex:1;min-width:200px"><b>${esc(extra?'Image ajoutée':(window.gpVis?gpVis.alt(k):k))}</b> <span class=tag${on?'':' style="background:#b3372f;color:#fff"'}>${on?'Active':'Désactivée'}</span>${s.src&&!extra?' <span class=tag>Remplacée</span>':''}
 <div class=row style="gap:6px;margin-top:6px;flex-wrap:wrap"><input id="vt_${esc(k)}" placeholder="Titre" value="${esc(s.titre||'')}" style="flex:1;min-width:140px"><input id="vd_${esc(k)}" placeholder="Description" value="${esc(s.desc||'')}" style="flex:2;min-width:180px"><button onclick="GVIS.meta('${esc(k)}')">💾 Titre/description</button></div>
 <div class=row style="gap:6px;margin-top:6px;flex-wrap:wrap">${extra?'':`<button data-vact="replace" onclick="GVIS.replace('${esc(k)}')">🔄 Remplacer</button>`}${!extra&&s.src?`<button onclick="GVIS.restore('${esc(k)}')">↩️ Image d’origine</button>`:''}<button data-vact="toggle" onclick="GVIS.toggle('${esc(k)}')">${on?'🚫 Désactiver':'✅ Activer'}</button><button class=ko data-vact="remove" onclick="if(confirm('${extra?'Supprimer cette image ?':'Retirer cette image (désactivation réversible) ?'}'))GVIS.remove('${esc(k)}')">🗑 ${extra?'Supprimer':'Retirer'}</button></div></div></div></div>`};
function ui(){if(!isSup())return '';const car=(window.gpVis&&gpVis.carousels())||{},v=V0();
 const blocks=registry().map(g=>{let ks=g.keys.slice();if(g.car){const all=car[g.car]||ks;const o=Array.isArray(v.orders[g.car])?v.orders[g.car]:[];const ix=k=>{const i=o.indexOf(k);return i<0?1e6+all.indexOf(k):i};ks=all.slice().sort((a,b)=>ix(a)-ix(b))}
  const body=ks.map((k,i)=>`<div style="display:flex;gap:6px;align-items:stretch">${g.car?`<div style="display:flex;flex-direction:column;gap:2px;justify-content:center"><button title="Monter" onclick="GVIS.move('${g.car}','${esc(k)}',-1)"${i?'':' disabled'}>▲</button><button title="Descendre" onclick="GVIS.move('${g.car}','${esc(k)}',1)"${i<ks.length-1?'':' disabled'}>▼</button></div>`:''}<div style="flex:1">${card(k)}</div></div>`).join('');
  return `<details class=card data-vg="${esc(g.t)}" style="padding:8px"><summary><b>${esc(g.t)}</b> <small class=mut>· ${ks.length} emplacement(s)${g.car?' · carrousel (défilement automatique, ordre ci-dessous)':''}</small></summary>${body}${g.car?`<div class=row style="margin-top:6px"><button class=pri onclick="GVIS.addTo('${g.car}')">➕ Ajouter une image au carrousel</button></div>`:''}</details>`}).join('');
 const lg=v.log.slice(-5).reverse().map(l=>`<li><small>${new Date(l.t).toLocaleString('fr-FR')} · ${esc(l.by)} · ${esc(l.a)}</small></li>`).join('');
 return `<div class=card id="visCard" style="border-left:5px solid #b49a55"><h2>🖼️ Gestion centrale des images</h2><p class=mut>Réservée au SUPERADMIN. Chaque emplacement visuel existant du portail (départements, rubriques, carrousel d’accueil…) se gère ici : remplacer, activer/désactiver, retirer, titre et description, ordre des carrousels. Une image désactivée n’est plus affichée ; une image remplacée se met à jour immédiatement à son emplacement.</p></div>${blocks}${lg?`<div class=card><h3>Dernières opérations</h3><ul>${lg}</ul></div>`:''}`}
GV.ui=ui;
const wrap=()=>{const o=window.V&&V.superadmin;if(typeof o!=='function'||o.__v180)return;const w=function(){const r=o.apply(this,arguments);try{return typeof r==='string'?r+ui():r}catch(e){return r}};w.__v180=1;V.superadmin=w};
wrap();
})();
