
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FEDSF=()=>window.gFeds?window.gFeds():['UCO','ACO','MIKIN'];
const FM=()=>{try{return window.fedMe&&fedMe()}catch(e){return null}},isAdm=()=>{try{return !!(me&&me.role==='admin'&&me.sup)}catch(e){return false}};const myFed=()=>{const f=FM();if(f)return f.fed||'';try{return (me.role==='federation'?(me.federation||me.fed):'')||''}catch(e){return ''}};
const churchFed=()=>{try{return (typeof fedOfChurch==='function'?fedOfChurch(curEgl()):'')||''}catch(e){return ''}};
const canPub=()=>{try{return !!(FM()||(me&&((me.role==='admin'||GL(['annFed'],'add'))||me.role==='federation')))}catch(e){return false}};const ucoMe=()=>{const f=FM();return !!(f&&f.fed==='UCO')};const AN=()=>{const f=FM();if(f)return f.nom;try{return me.nom}catch(e){return ''}};
const list=()=>{db.annFed=Array.isArray(db.annFed)?db.annFed:[];return db.annFed};
/* droit d'accès au module pour admin et responsables fédéraux */
const _can=window.can;window.can=function(m){try{if(m==='annFed')return canPub()}catch(e){}return _can.apply(this,arguments)};
try{if(!MODS.some(x=>x[0]==='annFed'))MODS.push(['annFed','Annonces fédération'])}catch(e){}
try{IC.annFed='📢'}catch(e){}
const card=a=>`<div class=ev style="border-left:4px solid ${a.type==='Communiqué'?'#b3372f':'var(--acc)'};padding-left:10px;margin:8px 0"><b>${a.type==='Communiqué'?'📜':'📢'} ${E(a.titre)}</b> <span class=tag>${E(a.fed)}</span><div style="white-space:pre-wrap;margin:4px 0">${E(a.texte)}</div><small class=mut>${E(a.date)} · ${E(a.par)}</small>`;
window.annFedPub=function(){const f=document.getElementById('af_fed'),fed=f?f.value:myFed(),t=document.getElementById('af_t').value.trim(),x=document.getElementById('af_x').value.trim(),ty=document.getElementById('af_ty').value;
if(!canPub())return;if(fed!=='__all__'&&!FEDSF().includes(fed))return alert('Choisissez la fédération.');if(!t||!x)return alert('Renseignez le titre et le texte.');
(fed==='__all__'?FEDSF():[fed]).forEach(ff=>list().unshift({id:uid(),fed:ff,type:ty,titre:t,texte:x,par:AN(),date:today(),ts:Date.now()}));try{log(ty+' fédération publié : '+t)}catch(e){}save();FM()?annFedUI():go('annFed');setTimeout(()=>window.gToast&&gToast('✅ '+ty+' publié'),200)};
window.annFedDel=function(id){if(!canPub()||!confirm('Supprimer cette publication ?'))return;const i=list().findIndex(a=>a.id===id);if(i<0)return;const a=list()[i];if(!isAdm()&&!ucoMe()&&a.fed!==myFed())return;list().splice(i,1);save();FM()?annFedUI():go('annFed')};
V.annFed=function(){if(!canPub())return '<div class=card><p>Accès réservé aux responsables fédéraux.</p></div>';
const mine=(isAdm()||ucoMe())?list():list().filter(a=>a.fed===myFed());
const sel=(isAdm()||ucoMe())?`<label>Fédération</label><select id=af_fed><option value="">— choisir —</option><option value="__all__">🌐 Tous (toutes les fédérations)</option>${FEDSF().map(f=>`<option>${E(f)}</option>`).join('')}</select>`:`<p class=mut>Fédération : <b>${E(myFed())}</b></p>`;
return `<div class=card><h3>📢 Publier une annonce ou un communiqué</h3><p class=mut>Visible sur la page d’accueil des églises de la fédération.</p>${sel}<label>Type</label><select id=af_ty><option>Annonce</option><option>Communiqué</option></select><label>Titre</label><input id=af_t maxlength=120><label>Texte</label><textarea id=af_x rows=5></textarea><div class=row><button class=pri onclick="annFedPub()">📢 Publier</button></div></div><div class=card><h3>Déjà publiés</h3>${mine.length?mine.map(a=>card(a)+`<button class=ko onclick="annFedDel('${a.id}')">🗑️ Supprimer</button></div>`).join(''):'<p class=mut>Aucune publication pour le moment.</p>'}</div>`};
/* affichage sur la page d'accueil */
const _va=V.accueil;V.accueil=function(){let h=_va.apply(this,arguments);try{
const fed=(me.role==='admin'&&me.sup)?'':(churchFed()||myFed());
const L=list().filter(a=>(me.role==='admin'&&me.sup)||a.fed==='UCO'||(fed&&a.fed===fed)).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,5);
if(L.length)h=`<div class=card id=annFedBox><h3 style="margin:0 0 4px">📢 Annonces et communiqués${fed?' — '+E(fed):''}</h3>${L.map(a=>card(a)+'</div>').join('')}</div>`+h}catch(e){}return h};
})();
