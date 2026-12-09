
/* =====================================================================
   GEGISS V1.21
   1. Tableau de bord : suivi des demandes (transfert, témoignage, censure, radiation)
   2. Espace membre : connexion par le QR de la carte, photo identique à la carte, carte consultable
   3. Carte de membre : (voir v17_c.js) église, logo, catégorie, depuis, baptême, validité 1 an
   4. Espace membre : suivi du circuit de chaque demande
   5. Pièce jointe : bouton fiabilisé partout
   ===================================================================== */
(function(){
'use strict';
if(window.__v21)return;window.__v21=1;
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const warn=(w,e)=>{try{console.warn('V1.21',w,e)}catch(x){}};
const tst=(m,t)=>{try{(window.v17Toast||window.alert)(m,t)}catch(e){}};
const isIn=()=>{try{return !!me}catch(e){return false}};
const ownL=a=>{try{return own(a)||[]}catch(e){return a||[]}};
const frd=d=>{if(!d)return '—';const p=String(d).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d)};
const hue=n=>{let a=0;for(const c of String(n||''))a=(a*31+c.charCodeAt(0))%360;return a};
const initials=n=>{const p=String(n||'').trim().split(/\s+/).filter(Boolean);return p.length?(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase():'👤'};
const addYear=(d,n)=>{const x=new Date((d||today())+'T00:00:00');x.setFullYear(x.getFullYear()+(n||1));return x.toISOString().slice(0,10)};

/* ---------- CSS ---------- */
if(!G('v21css')){const s=document.createElement('style');s.id='v21css';s.textContent=`
.v21trk h4{margin:0 0 4px}
.v21g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:8px}
.v21t{border:1px solid #dfe6ea;border-radius:14px;padding:12px;background:#fff;cursor:pointer;transition:transform .15s,box-shadow .15s}
.v21t:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(18,50,74,.12)}
.v21t i{font-style:normal;font-size:22px}
.v21t b{display:block;margin:2px 0 8px}
.v21r{display:flex;gap:8px}
.v21r span{flex:1;border-radius:10px;padding:6px 8px;text-align:center;font-size:12px;line-height:1.25}
.v21r em{display:block;font-style:normal;font-size:24px;font-weight:800}
.v21p{background:#fff6e0;color:#8a5a00}
.v21d{background:#e6f4ec;color:#1f6b40}
.v21r em.bump{animation:v21b .9s ease}
@keyframes v21b{0%{transform:scale(1)}40%{transform:scale(1.45)}100%{transform:scale(1)}}
.v21av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;color:#fff;font:700 28px Georgia,serif;border:3px solid var(--acc,#c8962e);box-shadow:0 4px 12px rgba(0,0,0,.18)}
.v21av img{width:100%;height:100%;object-fit:cover;display:block}
.v16av.v21ph{padding:0!important;overflow:hidden;background:#fff!important}.v16av.v21ph img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
.v21cardwrap{overflow-x:auto;padding:4px 0;text-align:center}
.v21cardwrap .c85{margin:2mm auto}
.v21req{padding:10px 0;border-top:1px solid #e3e8ec}
.v21st{display:flex;align-items:flex-start;margin:10px 0 6px}
.v21s{flex:1;text-align:center;position:relative;font-size:11px;line-height:1.2;color:#6a7b86}
.v21s:before{content:"";position:absolute;top:11px;left:-50%;width:100%;height:3px;background:#d8e0e5;z-index:0}
.v21s:first-child:before{display:none}
.v21s u{position:relative;z-index:1;display:grid;place-items:center;width:24px;height:24px;margin:0 auto 4px;border-radius:50%;background:#d8e0e5;color:#fff;text-decoration:none;font-size:13px;font-weight:700}
.v21s.ok u{background:#2e7d4f}.v21s.ok:before{background:#2e7d4f}
.v21s.cur u{background:#c8962e;box-shadow:0 0 0 4px rgba(200,150,46,.25)}.v21s.cur:before{background:#2e7d4f}.v21s.cur{color:#16252f;font-weight:700}
.v21s.ko u{background:#b3372f}.v21s.ko:before{background:#2e7d4f}.v21s.ko{color:#b3372f;font-weight:700}
.v21qrv video{width:100%;border-radius:12px;background:#000}
html[data-mode=dark] .v21av,html[data-mode=dark] .c85{filter:invert(1) hue-rotate(180deg)}
`;document.head.appendChild(s)}

/* ---------- Types de dossier censure / radiation (circuit Secrétariat → Pasteur) ---------- */
try{['Demande de censure','Demande de radiation'].forEach(t=>{if(typeof DT!=='undefined'&&Array.isArray(DT)&&!DT.includes(t))DT.push(t)})}catch(e){warn('DT',e)}
/* Fonction dans l'église (affichée sur la carte de membre) */
try{
  if(typeof S!=='undefined'&&S.membres&&Array.isArray(S.membres.f)&&!S.membres.f.some(x=>x[0]==='fonction')){
    const f=S.membres.f,i=f.findIndex(x=>x[0]==='statut');
    f.splice(i>=0?i+1:f.length,0,['fonction','Fonction dans l’église (carte de membre)',['Membre','Ancien','Diacre','Diaconesse','Chantre','Directeur de département','Pasteur','Autre']]);
  }
}catch(e){warn('fonction',e)}

/* Après validation du Pasteur puis archivage par le Secrétariat : le statut du membre suit le dossier */
const _dc=window.dc;
if(typeof _dc==='function'&&!_dc.__v21){
  const w=function(id,a){
    const d=(db.docs||[]).find(x=>x.id===id),was=d&&d.st;
    const r=_dc.apply(this,arguments);
    try{
      if(d&&a==='arc'&&was==='Validé'&&d.st==='Archivé'&&d.mb){
        const cens=/censure/i.test(d.type||''),rad=/radiation/i.test(d.type||'');
        if(cens||rad){
          const m=(db.membres||[]).find(x=>Z(x.nom)===Z(d.mb)&&(!x.egl||!d.egl||Z(x.egl)===Z(d.egl)));
          if(m){
            const old=m.statut;m.statut=cens?'Censuré':'Radié';
            if(cens)m.censDebut=m.censDebut||today();else m.active=false;
            (m.statutHist=m.statutHist||[]).push({de:old,vers:m.statut,par:(me&&me.nom)||'',motif:'Dossier '+d.ref+' validé par le Pasteur',d:today()});
            try{log((cens?'Censure':'Radiation')+' appliquée : '+m.nom+' ('+d.ref+')')}catch(e){}
            save();
          }
        }
      }
    }catch(e){warn('dc',e)}
    return r;
  };
  w.__v21=1;window.dc=w;
}

/* =====================================================================
   1. TABLEAU DE BORD : suivi des demandes
   ===================================================================== */
function trackStats(){
  const M=ownL(db.membres||[]),D=ownL(db.docs||[]);
  const circ=d=>['Créé','Envoyé au Pasteur','Amendement','Validé'].includes(d.st)&&!(d.archive&&/refus/i.test(d.archive.categorie||''));
  const cnt=s=>M.filter(m=>m.statut===s).length;
  const dd=re=>D.filter(d=>re.test(d.type||'')&&circ(d)).length;
  return [
    {k:'trf',ic:'🔄',t:'Transferts',p:cnt('Transfert demandé'),d:cnt('Transféré'),dl:'Transférés'},
    {k:'cen',ic:'⛔',t:'Censures',p:dd(/censure/i),d:cnt('Censuré'),dl:'Censurés'},
    {k:'rad',ic:'🚫',t:'Radiations',p:dd(/radiation/i),d:cnt('Radié'),dl:'Radiés'},
    {k:'tem',ic:'📜',t:'Lettres de témoignage',p:dd(/t[ée]moignage/i),d:cnt('Témoignage'),dl:'Avec lettre'}
  ];
}
const last={};
function trackInner(){
  const L=trackStats();
  return `<h4>📬 Suivi des demandes</h4><p class=mut style="margin:0"><small>Une demande en attente passe automatiquement dans la case finale dès que le Secrétariat l’active.</small></p><div class=v21g>`+L.map(x=>{
    const bp=last[x.k+'p']!==undefined&&last[x.k+'p']!==x.p,bd=last[x.k+'d']!==undefined&&last[x.k+'d']!==x.d;
    last[x.k+'p']=x.p;last[x.k+'d']=x.d;
    return `<div class=v21t onclick="go('${x.k==='trf'||x.k==='tem'?'secretariat':'membres'}')"><i>${x.ic}</i><b>${E(x.t)}</b><div class=v21r><span class=v21p><em class="${bp?'bump':''}">${x.p}</em>⏳ En attente</span><span class=v21d><em class="${bd?'bump':''}">${x.d}</em>✅ ${E(x.dl)}</span></div></div>`}).join('')+`</div>`;
}
function injectTrack(){
  const dash=G('v15dash');
  if(!dash||!isIn())return;
  let c=G('v21trk');
  const v56f=el=>{try{const u=me;if(!u||u.role==='admin')return;el.querySelectorAll('[onclick*="go("]').forEach(t=>{const m=/go\(\s*['"](\w+)['"]/.exec(t.getAttribute('onclick')||'');if(m&&m[1]!=='accueil'){let ok=true;try{ok=can(m[1])}catch(e){}if(!ok){t.style.display='none';t.dataset.v50h=1}}})}catch(e){}};
  if(!c){c=document.createElement('div');c.id='v21trk';c.className='card v21trk';const h0=trackInner();c._sig=h0.replace(/ class="(bump)?"/g,'');c.innerHTML=h0;v56f(c);dash.insertAdjacentElement('afterend',c)}
  if(!window._v21t)window._v21t=setInterval(()=>{
    const c2=G('v21trk');if(!c2){clearInterval(window._v21t);window._v21t=null;return}
    try{const h=trackInner(),sg=h.replace(/ class="(bump)?"/g,'');if(c2._sig!==sg){c2._sig=sg;c2.innerHTML=h;v56f(c2)}}catch(e){}
  },2500);
}

/* =====================================================================
   2. ESPACE MEMBRE
   ===================================================================== */
function avatar(m,sz){
  return m&&m.photo?`<span class=v21av style="width:${sz}px;height:${sz}px"><img alt="" src="${E(m.photo)}"></span>`:`<span class=v21av style="width:${sz}px;height:${sz}px;background:hsl(${hue(m&&m.nom)} 45% 38%)">${E(initials(m&&m.nom))}</span>`;
}
function circuitInfo(d){
  const t=d.type||'',isT=/transfert/i.test(t)||!!d.trf,isW=/t[ée]moignage/i.test(t);
  const fin=isT?'Transféré':isW?'Lettre remise':'Terminé';
  const names=['Secrétariat','Pasteur','Validation',fin];
  const refused=d.st==='Refusé'||(d.archive&&/refus/i.test(d.archive.categorie||''));
  let cur=0,bad=-1,lab='';
  if(refused){cur=2;bad=2;lab='❌ Demande refusée'+(d.note?' — '+d.note:'')}
  else switch(d.st){
    case 'Envoyé au Pasteur':cur=1;lab='⏳ En attente de la validation du Pasteur';break;
    case 'Amendement':cur=0;lab='✏️ Complément demandé : le secrétariat reprend votre dossier';break;
    case 'Validé':cur=3;lab='✅ Validée par le Pasteur — finalisation par le secrétariat';break;
    case 'Archivé':cur=4;lab=isT?'✅ Transfert effectué':isW?'✅ Lettre de témoignage délivrée':'✅ Demande traitée';break;
    default:cur=0;lab='📨 Reçue par le secrétariat';
  }
  return {names,cur,bad,lab};
}
function stepperHTML(d){
  const c=circuitInfo(d);
  return `<div class=v21st>`+c.names.map((n,i)=>{
    const s=c.bad===i?'ko':i<c.cur?'ok':i===c.cur?'cur':'';
    return `<div class="v21s ${s}"><u>${s==='ok'?'✓':s==='ko'?'✕':i+1}</u>${E(n)}</div>`}).join('')+`</div><div><b>${E(c.lab)}</b></div>`;
}
window.mbReqCard=function(m){
  const same=d=>!d.egl||!m.egl||Z(d.egl)===Z(m.egl);
  const seen=new Set(),L=[];
  (db.docs||[]).forEach(d=>{
    if(!same(d)||seen.has(d.id))return;
    const mine=(d.dep&&d.dep===m.nom)||(d.mb&&Z(d.mb)===Z(m.nom)&&/transfert|t[ée]moignage/i.test(d.type||''));
    if(mine){seen.add(d.id);L.push(d)}
  });
  if(!L.length)return '';
  L.sort((a,b)=>(b.ts||0)-(a.ts||0)||String(b.date||'').localeCompare(String(a.date||'')));
  const body=L.slice(0,10).map(d=>{
    const tr=(d.trace||[]).slice(-5).map(t=>`<div><small>${E(frd(t.date))}${t.time?' '+E(t.time):''} — ${E(t.action||'')}</small></div>`).join('');
    return `<div class=v21req><small class=mut>${E(frd(d.date))} · ${E(d.type||'')}</small><br><b>${E(d.objet||d.type||'Demande')}</b>${stepperHTML(d)}${d.rep?`<div style="margin-top:6px;padding:8px;background:#f3f8f3;border-left:4px solid #2e7d4f;border-radius:6px"><small><b>Réponse du secrétariat (${E(frd(d.rep.date))}) :</b></small><br>${E(d.rep.txt)}</div>`:''}${tr?`<details style="margin-top:6px"><summary><small>Voir le détail des étapes</small></summary>${tr}</details>`:''}</div>`}).join('');
  return mbCard(`<h3 style="margin:0 0 4px">🗂️ Mes demandes</h3><p class=mut style="margin:0"><small>Suivez où en est chaque démarche : Secrétariat → Pasteur → Validation → Statut final.</small></p>${body}`);
};
function decorPortal21(mid){
  const root=G('root');if(!root||G('v21av'))return;
  const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;
  const hello=[...root.querySelectorAll('.card')].find(c=>c.classList.contains('v16hero2')||/Bonjour/.test((c.querySelector('h2')||{}).textContent||''));
  if(hello){
    const h=hello.querySelector('h2');let av=hello.querySelector('.v16av');
    if(!av&&h){av=document.createElement('span');av.className='v16av';av.style.background='hsl('+hue(m.nom)+' 45% 38%)';av.textContent=initials(m.nom);h.insertAdjacentElement('afterbegin',av)}
    if(av){av.id='v21av';if(m.photo){av.classList.add('v21ph');av.innerHTML='<img alt="" src="'+E(m.photo)+'">'}}
  }
  if(window.v17CardHTML&&!G('v21card')){
    const c=document.createElement('div');c.id='v21card';c.className='card';c.style.cssText='border-radius:20px;padding:18px;text-align:left';
    let html='';try{html=window.v17CardHTML(m)}catch(e){warn('card',e)}
    const iss=m.cardIssued?addYear(m.cardIssued,1):'';
    c.innerHTML=`<h3 style="margin:0 0 4px">🪪 Ma carte de membre</h3><p class=mut style="margin:0 0 6px"><small>Valable 1 an${iss?' (jusqu’au '+E(frd(iss))+')':''}. Le QR de cette carte vous permet de vous connecter si vous n’avez pas votre code.</small></p><div class=v21cardwrap>${html}</div>`;
    const anchor=G('v15mi')||[...root.querySelectorAll('.card')].find(x=>/Mon statut dans l/.test(x.textContent));
    if(anchor)anchor.insertAdjacentElement('afterend',c);else if(hello)hello.insertAdjacentElement('afterend',c)
  }
}
(function(){
  const f=window.memberHome;
  if(typeof f==='function'&&!f.__v21){
    const w=function(mid){const r=f.apply(this,arguments);try{decorPortal21(mid)}catch(e){warn('portail',e)}return r};
    w.__v21=1;window.memberHome=w;
  }
})();

/* ---------- Connexion par le QR de la carte ---------- */
const QRX=/[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}|\b[A-HJ-NP-Z2-9]{10}\b/g;
function parseCode(txt){
  const m=String(txt||'').toUpperCase().match(QRX);if(!m)return '';
  let c=m[m.length-1];if(c.indexOf('-')<0)c=c.slice(0,5)+'-'+c.slice(5);return c;
}
function qerr(t){const e=G('v21err');if(e)e.textContent=t||''}
function qrLogin(txt){
  return qerr('La connexion par QR n’est plus disponible : le scanner est réservé au personnel autorisé.');
  try{reload()}catch(e){}
  const lk=+ls('egl_qlock')||0;if(Date.now()<lk)return qerr('Trop d’essais. Réessayez dans '+Math.ceil((lk-Date.now())/60000)+' minute(s).');
  const code=parseCode(txt);if(!code)return qerr('Code illisible. Saisissez le code imprimé sous le QR (ex. ABCDE-FGHJK).');
  const m=(db.membres||[]).find(x=>x.qrk&&x.qrk===code);
  if(!m){
    const f=(+ls('egl_qfail')||0)+1;
    if(f>=5){lset('egl_qlock',String(Date.now()+10*60000));lset('egl_qfail','0');qerr('Trop d’essais. Accès bloqué 10 minutes.')}
    else{lset('egl_qfail',String(f));qerr('Carte non reconnue ('+f+'/5). Vérifiez le code ou demandez une carte au secrétariat.')}
    try{log('Échec connexion espace membre : QR de carte non reconnu','—','Membre');save()}catch(e){}
    return;
  }
  if(m.cardIssued&&addYear(m.cardIssued,1)<today())return qerr('Votre carte a expiré (validité 1 an). Demandez son renouvellement au secrétariat.');
  lset('egl_qfail','0');
  try{log('Connexion espace membre (QR de la carte)',m.nom,'Membre');save()}catch(e){}
  window.v21QrStop();memberHome(m.id);
}
let stream=null,timer=null;
window.v21QrStop=function(){clearInterval(timer);timer=null;if(stream){try{stream.getTracks().forEach(t=>t.stop())}catch(e){}stream=null}};
const noBD='Ce navigateur ne sait pas lire un QR : scannez-le avec l’appareil photo du téléphone, ou saisissez le code imprimé sous le QR de la carte.';
window.v21QrUI=function(){
  window.v21QrStop();
  $('root').innerHTML=mbWrap(mbCard(`<div style="font-size:44px;text-align:center">🪪</div><h2 style="text-align:center">Connexion avec ma carte</h2><p class=mut>Scannez le QR code de votre carte de membre, ou saisissez le code imprimé sous le QR. Il remplace votre code personnel.</p>
<div id=v21vid class=v21qrv style="display:none"><video id=v21v playsinline muted></video></div>
<p><button class=pri onclick=v21QrCam()>📷 Scanner avec la caméra</button></p>
<p><label class=btn>🖼️ Choisir une photo du QR<input class=vh type=file accept="image/*" onchange=v21QrImg(this)></label></p>
<label>Code de la carte</label><input id=v21code placeholder="XXXXX-XXXXX" autocapitalize=characters autocomplete=off spellcheck=false onkeydown="if(event.key==='Enter')v21QrGo()">
<p><button class=pri onclick=v21QrGo()>Se connecter</button></p><p id=v21err class=err></p><p><button onclick="v21QrStop();memberUI()">Retour</button></p>`));
};
window.v21QrGo=function(){qrLogin((G('v21code')||{}).value||'')};
window.v21QrCam=async function(){
  if(!('BarcodeDetector' in window))return qerr(noBD);
  try{
    const det=new BarcodeDetector({formats:['qr_code']});
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const v=G('v21v');G('v21vid').style.display='block';v.srcObject=stream;await v.play();
    timer=setInterval(async()=>{try{const r=await det.detect(v);if(r&&r[0]&&r[0].rawValue){const c=parseCode(r[0].rawValue);if(c){window.v21QrStop();const i=G('v21code');if(i)i.value=c;qrLogin(c)}}}catch(e){}},300);
  }catch(e){qerr('Caméra indisponible. Autorisez-la, ou saisissez le code imprimé sous le QR.')}
};
window.v21QrImg=async function(el){
  const f=el.files&&el.files[0];el.value='';if(!f)return;
  if(!('BarcodeDetector' in window))return qerr(noBD);
  try{
    const bmp=await createImageBitmap(f),r=await new BarcodeDetector({formats:['qr_code']}).detect(bmp);
    const c=r&&r[0]?parseCode(r[0].rawValue):'';
    if(!c)return qerr('Aucun QR lisible sur cette photo. Essayez de plus près ou saisissez le code.');
    const i=G('v21code');if(i)i.value=c;qrLogin(c);
  }catch(e){qerr('Image illisible. Saisissez le code imprimé sous le QR.')}
};
function addQrBtn(){
  return; /* connexion par QR par le membre : désactivée (scanner réservé au personnel autorisé) */
  if(G('v21qrb'))return;
  const root=G('root');if(!root)return;
  const btns=[...root.querySelectorAll('button')];
  let ref=btns.find(b=>/pas encore de code/.test(b.textContent));
  let before=false;
  if(!ref){ref=btns.find(b=>/Écrire au secrétariat/.test(b.textContent));before=!!ref}
  if(!ref||!/Mon espace membre|Code non attribu|Code non attribué/.test(root.textContent))return;
  const p=ref.closest('p')||ref.parentElement;
  const n=document.createElement('p');n.id='v21qrb';n.innerHTML='<button class=pri onclick="v21QrUI()">🪪 Me connecter avec le QR de ma carte</button>';
  if(before)p.insertAdjacentElement('beforebegin',n);else p.insertAdjacentElement('afterend',n);
}

/* =====================================================================
   5. PIÈCE JOINTE : fiabilisation de « Joindre un fichier / Prendre une photo »
   ===================================================================== */
/* Un clic sur le <input> remonte jusqu'au bouton qui relance input.click() : on coupe ce double déclenchement */
document.addEventListener('click',e=>{
  const t=e.target;
  if(t&&t.tagName==='INPUT'&&t.type==='file'&&t.closest('.btn[onclick]'))e.stopPropagation();
},true);
const MAXDOC=2*1024*1024;
function rAtt2(host){
  let box=G('al');
  if(!box){
    box=document.createElement('div');box.id='al';
    const b=host&&host.closest('.btn');(b||host||G('main')||G('root')).insertAdjacentElement('afterend',box);
  }
  try{box.innerHTML=att.map((a,i)=>`<span class=chip>${E(a.n)} <b onclick="att.splice(${i},1);v21RAtt()">×</b></span>`).join('')}catch(e){warn('rAtt',e)}
}
window.v21RAtt=()=>rAtt2(null);
const _addF=window.addF;
window.addF=function(el){
  try{
    if(typeof att==='undefined'||!Array.isArray(att))att=[];
  }catch(e){}
  const files=[...((el&&el.files)||[])];
  const host=el;
  files.forEach(f=>{
    const nm=f.name||'fichier';
    const add=d=>{att.push({n:nm,d});rAtt2(host);tst('📎 '+nm+' ajouté')};
    const raw=()=>{
      if(f.size>MAXDOC){tst('« '+nm+' » est trop lourd ('+(f.size/1048576).toFixed(1)+' Mo). Maximum 2 Mo par document.','warn');return}
      const r=new FileReader();r.onload=()=>add(r.result);r.onerror=()=>tst('Lecture impossible : '+nm,'warn');r.readAsDataURL(f);
    };
    const isImg=/^image\//.test(f.type||'')||/\.(jpe?g|png|gif|webp|bmp)$/i.test(nm);
    if(isImg){
      const r=new FileReader();
      r.onerror=()=>tst('Lecture impossible : '+nm,'warn');
      r.onload=()=>{const i=new Image();
        i.onload=()=>{try{const s=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*s));c.height=Math.max(1,Math.round(i.height*s));c.getContext('2d').drawImage(i,0,0,c.width,c.height);add(c.toDataURL('image/jpeg',.6))}catch(e){raw()}};
        i.onerror=raw;i.src=r.result};
      r.readAsDataURL(f);
    }else raw();
  });
  try{el.value=''}catch(e){}
};
window.addF.__v21=1;
/* Bouton natif <label> : l'ouverture du sélecteur ne dépend plus d'un script (fiable sur téléphone) */
function fixAttachButtons(){
  document.querySelectorAll('span.btn[onclick*="querySelector(\'input\').click()"]').forEach(sp=>{
    if(!sp.querySelector('input[type=file]'))return;
    const l=document.createElement('label');l.className=sp.className;const st=sp.getAttribute('style');if(st)l.setAttribute('style',st);
    while(sp.firstChild)l.appendChild(sp.firstChild);sp.replaceWith(l);
  });
  document.querySelectorAll('input[type=file][accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"]').forEach(i=>{i.setAttribute('accept','image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.odt,.csv')});
}

/* ---------- Orchestration ---------- */
let busy=false,tmr=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(decorate,90)});
function observe(){if(document.body)obs.observe(document.body,{childList:true,subtree:true})}
function decorate(){
  if(busy)return;busy=true;obs.disconnect();
  try{[fixAttachButtons,injectTrack,addQrBtn].forEach(f=>{try{f()}catch(e){warn(f.name,e)}})}
  finally{observe();busy=false}
}
observe();setTimeout(decorate,300);
})();

