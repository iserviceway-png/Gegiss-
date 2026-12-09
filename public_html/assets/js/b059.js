
/* GEGISS V1.35 — Espace Fédération / UCO : Consultation, Annonces et Vue fédérale de nouveau accessibles ;
   Diffusion Secrétariat → Comité */
(function(){'use strict';
if(window.__v35)return;window.__v35=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v35 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);

/* ================= 1. ESPACE FÉDÉRATION / UCO : outils visibles ================= */
const fedSess=()=>window._fedSession&&window._fedSession.user?window._fedSession:null;
const isAdmin=()=>{try{return !!(me&&String(me.role||'').toLowerCase()==='admin')}catch(e){return false}};
function backFix(){const r=G('root');if(!r)return;r.querySelectorAll('[onclick]').forEach(b=>{const o=b.getAttribute('onclick')||'';if(/^fedChatUI\(\)$/.test(o)||/^adminSpaceUI\(\)$/.test(o)&&fedSess()&&!isAdmin())b.setAttribute('onclick','adminQueryUI()')})}
window.v35Open=function(which){
  safe(()=>{
    if(which==='cons'){const c=G('v26cons');if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.classList.add('v35fl');setTimeout(()=>c.classList.remove('v35fl'),2200)}else alert('Le module Consultation s’affiche sous le choix de la fédération. Rouvrez « Interroger la BDD ».');return}
    if(fedSess()&&!isAdmin()){
      if(which==='annFed'&&typeof window.annFedUI==='function')window.annFedUI();
      else if(typeof window.fedOverviewUI==='function')window.fedOverviewUI();
      setTimeout(backFix,50);return}
    if(typeof window.v29FedOpen==='function')window.v29FedOpen(which)},'open')};
const css=document.createElement('style');css.textContent='.v35fl{outline:3px solid var(--acc,#2a8fe0);transition:outline .3s}.v35ba{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}';document.head.appendChild(css);
const oq=window.adminQueryUI;
if(typeof oq==='function'&&!oq.__v35){const w=function(){const r=oq.apply(this,arguments);
  safe(()=>{const root=G('root');if(!root||G('v35ft'))return;const anchor=root.querySelector('.card.admc')||root.querySelector('.card');if(!anchor)return;
    const d=document.createElement('div');d.id='v35ft';d.className='card';
    d.innerHTML='<b>Outils de l’Espace '+(fedSess()&&fedSess().fed==='UCO'?'UCO':'Fédération')+'</b><div class=v35ba><button type=button class=pri onclick="v35Open(\'cons\')">🔎 Consultation</button><button type=button class=pri onclick="v35Open(\'annFed\')">📢 Annonces fédération</button><button type=button class=pri onclick="v35Open(\'fedView\')">🏛️ Vue fédération</button></div>';
    anchor.insertAdjacentElement('afterend',d)},'tools');return r};w.__v35=1;window.adminQueryUI=w}
/* les boutons internes d'Annonces / Vue fédération rappellent go('annFed'|'fedView') : on les garde dans l'Espace Fédération */
(function(){const g=window.go;if(typeof g!=='function'||g.__v35)return;
  const w=function(m){if((m==='annFed'||m==='fedView')&&!G('main')&&fedSess()&&!isAdmin()){window.v35Open(m);return}return g.apply(this,arguments)};w.__v35=1;window.go=w})();
/* Vue fédération : accessible au responsable de fédération (et non plus seulement à l'administrateur) */
const ofv=V.fedView;
if(typeof ofv==='function')V.fedView=function(){const h=ofv.apply(this,arguments);
  if(typeof h==='string'&&/Accès réservé/.test(h)&&fedSess()&&typeof window.fedOverviewUI==='function'){setTimeout(()=>window.fedOverviewUI(),0);return '<div class=card><p>Ouverture de la vue fédération…</p></div>'}
  return h};

/* ================= 2. DIFFUSION SECRÉTARIAT → COMITÉ ================= */
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
function committee(){const t=T0(),e=nz(eg());
  const seen=new Set(),out=[];
  (db.comite||[]).filter(c=>c&&c.mid&&nz(c.egl)===e&&(c.fin||'9999')>=t).forEach(c=>{if(seen.has(c.mid))return;seen.add(c.mid);
    const m=(db.membres||[]).find(x=>x.id===c.mid);out.push({mid:c.mid,nom:c.nom||(m&&m.nom)||'',poste:c.poste||'',m:m||null})});
  return out}
function userOf(m){return m?(db.users||[]).find(u=>!u.blocked&&(u.mid===m.id||nz(u.nom)===nz(m.nom))):null}
const canSend=()=>{try{return (['admin','pasteur','secretaire'].includes(me.role)||GL(['secretariat'],'add'))}catch(e){return false}};
function histHTML(){const L=AR('comDiff').filter(x=>nz(x.egl)===nz(eg())).sort((a,b)=>b.ts-a.ts).slice(0,10);
  return L.length?L.map(x=>`<div class=ev><b>${E(x.titre)}</b> <small class=mut>${E(x.date)} · par ${E(x.by)} · ${x.n} destinataire(s)</small><div style="white-space:pre-wrap">${E(x.txt)}</div></div>`).join(''):'<p class=mut>Aucune diffusion pour le moment.</p>'}
function cardHTML(){const C=committee();
  return `<div class=card id=v35dc><h3>📣 Diffusion Comité <small class=mut>(Secrétariat → tous les membres du comité)</small></h3>
  <p class=mut>Le message est transmis aussitôt, dans Gegiss, à ${C.length} membre(s) du comité de ${E(eg()||'l’église')} : notification dans leur espace membre et message dans la messagerie pour ceux qui ont un compte.</p>
  ${canSend()?`<label>Objet</label><input id=v35t maxlength=120 placeholder="Ex. Réunion du comité samedi"><label>Message</label><textarea id=v35x rows=4 maxlength=2000 placeholder="Votre information au comité…"></textarea>
  <div class=row style="margin-top:8px"><button type=button class=pri onclick="v35Send()">📣 Envoyer au Comité</button></div><p id=v35r class=mut></p>`:'<p class=mut>Réservé au Secrétariat, au Pasteur et à l’Administrateur.</p>'}
  <h4 style="margin:10px 0 2px">Dernières diffusions</h4>${histHTML()}</div>`}
window.v35Send=function(){
  if(!canSend())return alert('⛔ Réservé au Secrétariat.');
  const titre=((G('v35t')||{}).value||'').trim(),txt=((G('v35x')||{}).value||'').trim();
  if(!txt)return alert('Écrivez le message à diffuser.');
  const C=committee();if(!C.length)return alert('Aucun membre du comité en mandat : ajoutez-les d’abord ci-dessus.');
  const by=me.nom,ts=Date.now(),date=T0(),subject=titre||'Message du Secrétariat';
  let nAcc=0;const tels=[],mails=[];
  C.forEach(c=>{
    AR('mbNotif').push({id:'mn_'+ts.toString(36)+Math.random().toString(36).slice(2,5),mid:c.mid,egl:(c.m&&c.m.egl)||eg(),eid:'cd'+ts,src:'comite',type:'Message',titre:'📣 Comité — '+subject,msg:'De : '+by+' (Secrétariat)\n\n'+txt,date,ts,lu:false,detail:{date,nature:'Message',montant:'',dev:'',source:by,egl:eg()},from:'u:'+me.id});
    const u=userOf(c.m);
    if(u&&u.id!==me.id){db.chat=db.chat||[];db.chat.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:ts+nAcc,date,r:0,egl:eg(),from:'u:'+me.id,to:'u:'+u.id,by,txt:'📣 Diffusion Comité — '+subject+'\n\n'+txt});nAcc++}
    if(c.m){if(c.m.tel)tels.push(String(c.m.tel).replace(/[^\d+]/g,''));const em=c.m.email||c.m.mail;if(em&&/@/.test(em))mails.push(em)}});
  safe(()=>{if(window.__gchat&&window.__gchat.persist)window.__gchat.persist()},'chat');
  AR('comDiff').push({id:'cd'+ts.toString(36),egl:eg(),titre:subject,txt,by,date,ts,n:C.length});
  safe(()=>log('Diffusion Comité : '+subject+' → '+C.length+' membre(s)'));
  save();
  window.__v35last={subject,txt,tels,mails};
  const r=G('v35r');
  if(r)r.innerHTML=`✅ Envoyé à <b>${C.length}</b> membre(s) du comité (${nAcc} aussi dans la messagerie).
   <div class=v35ba>${mails.length?`<a class=btn href="${'mailto:?bcc='+encodeURIComponent(mails.join(','))+'&subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(txt)}">✉️ Envoyer aussi par e-mail (${mails.length})</a>`:''}${tels.length?`<a class=btn href="${'sms:'+tels.join(',')+'?body='+encodeURIComponent(subject+' — '+txt)}">💬 Envoyer aussi par SMS (${tels.length})</a>`:''}</div>
   <small class=mut>L’e-mail et le SMS s’ouvrent dans l’application de votre téléphone ; Gegiss ne peut pas les expédier lui-même.</small>`;
  const h=G('v35dc');if(h){const hh=h.querySelector('h4');if(hh){let n=hh.nextSibling;while(n){const x=n.nextSibling;n.remove();n=x}hh.insertAdjacentHTML('afterend',histHTML())}}
  if(G('v35t'))G('v35t').value='';if(G('v35x'))G('v35x').value=''};
const oc=V.comite;
if(typeof oc==='function')V.comite=function(){const r=oc.apply(this,arguments);return typeof r==='string'?cardHTML()+r:r};
})();

