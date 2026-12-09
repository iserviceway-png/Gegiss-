
/* ===== V1.16 : correctifs de stabilité (données auto-réparées, écrans protégés, anti double-envoi, brouillon de formulaire) + formulaires et espace membre embellis. Rien n'est retiré : tout s'ajoute par-dessus V1.15. ===== */
(function(){
'use strict';
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const eg=()=>{try{return curEgl()}catch(e){return ''}};
const warn=(t,e)=>{try{console.warn('V1.16 '+t,e)}catch(_){}};

/* ---------- 0. Styles ---------- */
if(!G('v16css')){const s=document.createElement('style');s.id='v16css';s.textContent=`
/* Formulaire : en-tête */
.v16form{padding:0!important;overflow:hidden;border-radius:20px!important;border-top:0!important;box-shadow:0 10px 34px #12324a26!important}
.v16form>h3{padding:16px 20px 0;margin:0!important}
.v16hero{display:flex;align-items:center;gap:14px;margin:12px 0 0;padding:16px 20px 14px;background:linear-gradient(135deg,#12324a,#1f5a7f 62%,#c8962e);color:#fff}
.v16av{flex:0 0 58px;height:58px;border-radius:50%;display:grid;place-items:center;font:700 22px/1 Georgia,serif;background:#ffffff26;border:2px solid #ffffff88;letter-spacing:.02em;text-transform:uppercase}
.v16ht{font:700 18px/1.25 Georgia,serif}.v16hs{font-size:12.5px;opacity:.88;margin-top:2px}
.v16prog{height:6px;background:#e8edf1;margin:0}.v16prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2e9d68,#7dffb0);transition:width .3s}
.v16pt{font-size:12px;color:#5d6d78;padding:6px 20px 0;text-align:right}
.v16body{padding:6px 18px 4px}
.v16sec{margin:14px 0;border:1px solid #dfe6eb;border-radius:16px;background:#fff;overflow:hidden}
.v16sec>header{display:flex;align-items:center;gap:8px;padding:10px 14px;background:linear-gradient(90deg,#f6f1e3,#fbfaf6);border-bottom:1px solid #eadfc2;font:700 14px/1.2 Georgia,serif;color:#12324a}
.v16sec>.v16g{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px 16px;padding:14px}
.v16g .fgrp{display:flex;flex-direction:column;gap:5px;min-width:0}.v16g .fgrp.wide{grid-column:1/-1}
.v16form label{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#5d6d78;margin:0}
.v16form label.v16req:after{content:" *";color:#b3372f}
.v16form input,.v16form select,.v16form textarea{width:100%;min-height:46px;border:1.5px solid #d5dde3;border-radius:12px;padding:11px 13px;background:#fbfcfd;transition:border-color .15s,box-shadow .15s,background .15s}
.v16form input:hover,.v16form select:hover,.v16form textarea:hover{border-color:#b8c6d0}
.v16form input:focus,.v16form select:focus,.v16form textarea:focus{outline:0;border-color:#c8962e;background:#fff;box-shadow:0 0 0 4px #c8962e2e}
.v16form input.v16bad,.v16form select.v16bad{border-color:#b3372f;background:#fff6f5}
.v16form input.v16ok{border-color:#2e9d68}
.v16form input[readonly]{background:#eef2f5;color:#5d6d78}
.v16hint{font-size:11.5px;color:#b3372f;min-height:0;margin:0}
.v16hid{position:absolute!important;opacity:0!important;pointer-events:none!important;height:0!important;min-height:0!important;width:0!important;padding:0!important;border:0!important}
.v16seg.v16bad{outline:2px solid #b3372f;outline-offset:3px;border-radius:12px}
.v16seg{display:flex;gap:6px;flex-wrap:wrap}
.v16seg button{flex:1 1 0;min-width:70px;min-height:44px;border-radius:12px;border:1.5px solid #d5dde3;background:#fbfcfd;font-weight:700;color:#35495a;cursor:pointer}
.v16seg button.on{background:linear-gradient(135deg,#12324a,#1f5a7f);border-color:#12324a;color:#fff;box-shadow:0 3px 10px #12324a40}
.v16seg button.on.no{background:linear-gradient(135deg,#7a2c26,#b3372f);border-color:#7a2c26}
.v16form>.row:last-child{position:sticky;bottom:0;z-index:5;margin:0!important;padding:12px 18px!important;background:#fffffff2;backdrop-filter:blur(6px);border-top:1px solid #e3e8ec;display:flex;gap:10px;flex-wrap:wrap}
.v16form>.row:last-child button{flex:1 1 140px;min-height:48px;border-radius:13px;font-weight:700}
.v16form>.row:last-child .pri:before{content:"💾 "}
.v16draft{margin:10px 18px 0;padding:9px 12px;border-radius:12px;background:#fff8e6;border:1px solid #ecd9a0;font-size:13px;display:flex;gap:10px;align-items:center;justify-content:space-between}
.v16draft button{width:auto;min-height:34px;padding:0 12px}
#censBox{grid-column:1/-1;border:1px dashed #b3372f;border-radius:12px;padding:12px;background:#fff6f5}
/* Espace membre */
.v16mb .login{background-attachment:fixed}
.v16mb .card{border-radius:20px!important;box-shadow:0 10px 30px #0000002b!important}
.v16mb input,.v16mb select,.v16mb textarea{min-height:48px;border:1.5px solid #d5dde3;border-radius:12px;padding:11px 13px;background:#fbfcfd;font-size:16px;transition:border-color .15s,box-shadow .15s}
.v16mb input:focus,.v16mb select:focus,.v16mb textarea:focus{outline:0;border-color:#c8962e;box-shadow:0 0 0 4px #c8962e2e;background:#fff}
.v16mb label{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#5d6d78}
.v16mb button.pri{min-height:50px;border-radius:14px;font-weight:700;box-shadow:0 6px 16px #12324a40}
.v16mb #f_mpin{font-size:28px;letter-spacing:.7em;text-align:center;font-weight:700;padding-left:.7em}
.v16badge{width:74px;height:74px;margin:0 auto 6px;border-radius:50%;display:grid;place-items:center;font-size:34px;background:linear-gradient(135deg,#12324a,#1f5a7f 65%,#c8962e);box-shadow:0 8px 22px #12324a55}
.v16mb .v16hero2{background:linear-gradient(135deg,#12324a,#1f5a7f 62%,#c8962e)!important;color:#fff}
.v16mb .v16hero2 h2{color:#fff;display:flex;align-items:center;gap:12px}
.v16mb .v16hero2 .v16av{flex:0 0 52px;height:52px;font-size:20px}
.v16mb .v16hero2 .row{flex-wrap:nowrap;align-items:center}.v16mb .v16hero2 button{width:auto;white-space:nowrap;background:#ffffff22;color:#fff;border-color:#ffffff66}
.v16mb .v15info>div{position:relative;padding:14px 14px 14px 52px;border-radius:14px}
.v16mb .v15info>div:before{position:absolute;left:12px;top:12px;font-size:24px}
.v16mb .v15info>div:nth-child(1):before{content:"💰"}.v16mb .v15info>div:nth-child(2):before{content:"📖"}
.v16mb .v15info>div:nth-child(3):before{content:"🎵"}.v16mb .v15info>div:nth-child(4):before{content:"🏛️"}
.v16err{border-left:5px solid #b3372f}
@media(max-width:520px){.v16sec>.v16g{grid-template-columns:1fr}.v16hero{padding:14px 16px}.v16body{padding:4px 12px}}
`;document.head.appendChild(s)}

/* ---------- 1. Données auto-réparées (évite les écrans qui plantent) ---------- */
function heal(){
  try{
    if(typeof db==='undefined'||!db)return;
    if(!db.ecole||typeof db.ecole!=='object')db.ecole={};
    ['classes','contributions','visiteurs','rapportsClasses','transferts'].forEach(k=>{if(!Array.isArray(db.ecole[k]))db.ecole[k]=[]});
    db.ecole.classes=db.ecole.classes.filter(c=>c&&typeof c==='object');
    db.ecole.classes.forEach(c=>{
      if(!c.id)c.id=uid();
      if(!Array.isArray(c.memberIds))c.memberIds=Array.isArray(c.membres)?c.membres.filter(x=>typeof x==='string'):[];
      c.usd=+c.usd||0;c.cdf=+c.cdf||0;
    });
    ['membres','depts','docs','corr','entrees','sorties','camp','biens','archivesMembres','jaClubs','jaClubDefs','chor','logs','transferts','ens','contact','acts','cultes','bapteme'].forEach(k=>{if(!Array.isArray(db[k]))db[k]=[]});
    db.membres.forEach(m=>{if(m&&typeof m==='object'){if(!m.id)m.id=uid();if(m.nom==null)m.nom=''}});
    db.docs.forEach(d=>{if(d&&typeof d==='object'){if(!Array.isArray(d.att))d.att=[];if(!Array.isArray(d.trace))d.trace=[]}});
    db.corr.forEach(c=>{if(c&&typeof c==='object'){if(!Array.isArray(c.att))c.att=[];if(!Array.isArray(c.trace))c.trace=[]}});
  }catch(e){warn('heal',e)}
}
heal();
const _rl=window.reload;
if(typeof _rl==='function'&&!_rl.__v16){const r=function(){const x=_rl.apply(this,arguments);heal();return x};r.__v16=1;window.reload=r}

/* ---------- 2. Écrans protégés : une erreur dans un module n'abîme plus l'application ---------- */
try{
  if(typeof V==='object'&&V){
    Object.keys(V).forEach(k=>{
      const f=V[k];if(typeof f!=='function'||f.__v16)return;
      const w=function(){
        try{return f.apply(this,arguments)}
        catch(e){
          console.error('Module '+k,e);heal();
          try{return f.apply(this,arguments)}catch(e2){
            return '<div class="card v16err"><h3>⚠️ Cet écran n’a pas pu s’afficher</h3><p class=mut>Vos données sont conservées. Détail : '+E(String(e2&&e2.message||e2).slice(0,120))+'</p><div class=row><button class=pri onclick="go(\''+k+'\')">↻ Réessayer</button><button onclick="go(\'accueil\')">🏠 Accueil</button></div></div>';
          }
        }
      };
      w.__v16=1;V[k]=w;
    });
  }
}catch(e){warn('V',e)}
window.addEventListener('error',e=>{try{console.warn('V1.16 erreur interceptée :',e.message)}catch(_){}});
window.addEventListener('unhandledrejection',e=>{try{console.warn('V1.16 promesse rejetée :',e.reason);e.preventDefault()}catch(_){}});
const _go=window.go;
if(typeof _go==='function'&&!_go.__v16){const g=function(){heal();return _go.apply(this,arguments)};g.__v16=1;Object.keys(_go).forEach(k=>{try{g[k]=_go[k]}catch(_){}});window.go=g}

/* ---------- 3. Enregistrement fiable : anti double envoi + doublon de membre ---------- */
let svLock=null;
const _sv=window.sv;
if(typeof _sv==='function'&&!_sv.__v16){
  const s=function(m,id){
    const k=m+'|'+(id||''),n=Date.now();
    if(svLock&&svLock.k===k&&n-svLock.t<1200)return;
    svLock={k,t:n};
    const run=()=>{const r=_sv.call(this,m,id);try{[120,700,1800].forEach(t=>setTimeout(()=>{if(!document.querySelector('#main .v16form')||!G('f_'+(S[m].f[0][0])))clearDraft()},t))}catch(e){}return r};
    try{
      if(m==='membres'){
        let first=null;
        ['nom','sexe','categorie','tel','adr','statut','date'].forEach(k=>{const x=G('f_'+k);if(!x)return;const bad=!String(x.value||'').trim(),t=x.nextElementSibling&&x.nextElementSibling.classList.contains('v16seg')?x.nextElementSibling:x;t.classList.toggle('v16bad',bad);if(bad&&!first)first=t});
        if(first){try{first.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}}
      }
      if(m==='membres'&&!id&&typeof ensAsk==='function'){
        const nom=((G('f_nom')||{}).value||'').trim(),dup=nom&&(db.membres||[]).find(x=>Z(x.nom)===Z(nom)&&(!x.egl||Z(x.egl)===Z(eg()))&&!['Transféré','Radié'].includes(x.statut));
        if(dup){svLock=null;alert('⛔ Enregistrement bloqué : un membre nommé « '+dup.nom+' » existe déjà dans cette église. Les doublons ne sont pas autorisés.');return}
      }
    }catch(e){warn('dup',e)}
    return run();
  };
  s.__v16=1;window.sv=s;
}

/* ---------- 4. Brouillon : ce qui est saisi n'est pas perdu si l'écran se rafraîchit ---------- */
let draft=null,curForm=null;
const DK='egl_v16_draft';
function clearDraft(){draft=null;try{sessionStorage.removeItem(DK)}catch(e){}}
let restoring=false;
function saveDraft(){
  try{
    if(restoring||!curForm||curForm.id)return;const c=document.querySelector('#main .v16form');if(!c)return;
    const v={};c.querySelectorAll('[id^="f_"]').forEach(x=>{if(!x.readOnly)v[x.id]=x.value});
    draft={m:curForm.m,t:Date.now(),v};try{sessionStorage.setItem(DK,JSON.stringify(draft))}catch(e){}
  }catch(e){}
}
try{const x=JSON.parse(sessionStorage.getItem(DK)||'null');if(x&&Date.now()-x.t<10*60*1000)draft=x}catch(e){}
document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('.v16form'))saveDraft()},true);
document.addEventListener('change',e=>{if(e.target&&e.target.closest&&e.target.closest('.v16form'))saveDraft()},true);
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.v16form>.row:last-child button');if(b&&/Annuler/i.test(b.textContent||''))clearDraft()},true);

/* ---------- 5. Formulaires embellis (Membres et tous les formulaires de fiche) ---------- */
const TITLES={membres:['Fiche du membre','Renseignez l’identité, les coordonnées et la vie dans l’église.']};
const ICON={'👤 Identité':'👤','📞 Coordonnées':'📞'};
function initials(n){const p=String(n||'').trim().split(/\s+/).filter(Boolean);return p.length?(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase():'👤'}
function hue(n){let a=0;for(const c of String(n||''))a=(a*31+c.charCodeAt(0))%360;return a}
function segment(sel){
  if(sel.dataset.v16seg||sel.id==='f_statut')return;
  const opts=[...sel.options].map(o=>o.value).filter(Boolean);
  const k=opts.join('|');
  if(k!=='Oui|Non'&&k!=='M|F')return;
  sel.dataset.v16seg=1;
  const lab={M:'👨 Homme',F:'👩 Femme',Oui:'✅ Oui',Non:'✖ Non'};
  const box=document.createElement('div');box.className='v16seg';
  opts.forEach(v=>{const b=document.createElement('button');b.type='button';b.dataset.v=v;b.textContent=lab[v]||v;if(v==='Non')b.classList.add('no');box.appendChild(b)});
  const paint=()=>box.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===sel.value));
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sel.value=sel.value===b.dataset.v?'':b.dataset.v;sel.dispatchEvent(new Event('change',{bubbles:true}));paint()});
  sel.addEventListener('change',paint);
  sel.classList.add('v16hid');sel.insertAdjacentElement('afterend',box);paint();
}
function enhance(m,id){
  const main=G('main');if(!main)return;
  const c=main.querySelector(':scope>.card');
  if(!c||c.dataset.v16||!c.querySelector('select,input,textarea'))return;
  const grid=c.querySelector(':scope>.v15grid');if(!grid)return;
  c.dataset.v16=1;c.classList.add('v16form');
  const t=TITLES[m]||[ (S[m]&&S[m].t)||'Fiche','Remplissez les informations puis enregistrez.' ];
  const nom=(G('f_nom')||{}).value||'';
  const hero=document.createElement('div');hero.className='v16hero';
  hero.innerHTML='<div class=v16av id=v16av>'+E(initials(nom))+'</div><div><div class=v16ht>'+E(id?'Modifier la fiche':'Nouvelle fiche')+' — '+E(t[0])+'</div><div class=v16hs>'+E(eg()||'')+(eg()?' · ':'')+E(t[1])+'</div></div>';
  const prog=document.createElement('div');prog.className='v16prog';prog.innerHTML='<i id=v16pb></i>';
  const pt=document.createElement('div');pt.className='v16pt';pt.id='v16pt';
  grid.insertAdjacentElement('beforebegin',hero);hero.insertAdjacentElement('afterend',prog);prog.insertAdjacentElement('afterend',pt);
  /* sections */
  const body=document.createElement('div');body.className='v16body';
  let cur=null;
  const open=(title)=>{const s=document.createElement('section');s.className='v16sec';if(title){const h=document.createElement('header');h.textContent=title;s.appendChild(h)}const g=document.createElement('div');g.className='v16g';s.appendChild(g);body.appendChild(s);cur=g};
  [...grid.children].forEach(k=>{
    if(k.classList.contains('v15sec')){open(k.textContent);return}
    if(!cur)open('');
    cur.appendChild(k);
  });
  grid.replaceWith(body);
  /* champs spéciaux : contrôles à deux choix, saisie guidée */
  c.querySelectorAll('select').forEach(segment);
  if(m==='membres')['nom','sexe','categorie','tel','adr','statut','date'].forEach(k=>{const x=G('f_'+k),l=x&&x.closest('.fgrp')&&x.closest('.fgrp').querySelector('label');if(l)l.classList.add('v16req')});
  const nm=G('f_nom');if(nm){nm.placeholder='Ex. Marie Kanku';nm.setAttribute('autocapitalize','words');nm.autocomplete='off';const l=nm.closest('.fgrp')&&nm.closest('.fgrp').querySelector('label');if(l)l.classList.add('v16req')}
  const tl=G('f_tel');if(tl){tl.type='tel';tl.inputMode='tel';tl.placeholder='Ex. 0812345678';tl.autocomplete='off'}
  const ad=G('f_adr');if(ad){ad.placeholder='Quartier, avenue, numéro'}
  /* le bloc de censure suit le statut */
  const cb=c.querySelector('#censBox');if(cb&&cb.parentElement!==c.querySelector('.v16sec:last-child .v16g')){const lg=body.querySelector('.v16sec:last-child .v16g');if(lg)lg.appendChild(cb)}
  /* indicateur de remplissage */
  const fields=()=>[...body.querySelectorAll('input:not([type=hidden]):not([readonly]),select,textarea')].filter(x=>!x.closest('#censBox')&&!x.closest('.pinbox'));
  const upd=()=>{
    const F=fields(),n=F.filter(x=>String(x.value||'').trim()).length;
    G('v16pb')&&(G('v16pb').style.width=(F.length?Math.round(n*100/F.length):0)+'%');
    G('v16pt')&&(G('v16pt').textContent=n+' / '+F.length+' champs renseignés');
    const n2=(G('f_nom')||{}).value||'';const av=G('v16av');if(av){av.textContent=initials(n2);av.style.background=n2?'hsl('+hue(n2)+' 45% 38% / .85)':''}
  };
  c.addEventListener('input',upd);c.addEventListener('change',upd);upd();
  /* validation douce */
  const hint=(el,msg)=>{let h=el.parentElement.querySelector('.v16hint');if(!h){h=document.createElement('p');h.className='v16hint';el.insertAdjacentElement('afterend',h)}h.textContent=msg||'';el.classList.toggle('v16bad',!!msg);el.classList.toggle('v16ok',!msg&&!!el.value.trim())};
  if(nm)nm.addEventListener('blur',()=>hint(nm,nm.value.trim()?'':'Le nom complet est obligatoire.'));
  if(tl)tl.addEventListener('blur',()=>{const d=tl.value.replace(/[^\d]/g,'');hint(tl,tl.value.trim()&&(d.length<6||d.length>15||!/^[\d+\s().-]+$/.test(tl.value))?'Numéro de téléphone inhabituel — vérifiez-le.':'')});
  /* brouillon restauré */
  curForm={m,id:id||''};
  try{
    if(!id&&draft&&draft.m===m&&Date.now()-draft.t<10*60*1000&&Object.keys(draft.v||{}).some(k=>String(draft.v[k]||'').trim())){
      const d=document.createElement('div');d.className='v16draft';d.innerHTML='<span>📝 Brouillon retrouvé : vos dernières saisies ont été remises.</span><button type=button>Effacer</button>';
      hero.insertAdjacentElement('beforebegin',d);
      restoring=true;const dv=Object.assign({},draft.v);
      try{Object.keys(dv).forEach(k=>{const x=G(k);if(x&&!x.readOnly&&x.value!==dv[k]){x.value=dv[k];x.dispatchEvent(new Event('change',{bubbles:true}))}})}finally{restoring=false}
      d.querySelector('button').onclick=()=>{clearDraft();enhanceReset(m,id)};
      upd();
    }
  }catch(e){warn('draft',e)}
}
function enhanceReset(m,id){try{window.frm(m,id||'')}catch(e){}}
const _frm=window.frm;
if(typeof _frm==='function'&&!_frm.__v16){
  const f=function(m,id){
    const r=_frm.apply(this,arguments);
    try{enhance(m,id)}catch(e){warn('enhance',e);try{curForm={m,id:id||''}}catch(_){}}
    return r;
  };
  f.__v16=1;window.frm=f;
}

/* ---------- 6. Espace membre : connexion et fiche plus soignées ---------- */
const mbOn=()=>document.body.classList.add('v16mb');
const mbOff=()=>document.body.classList.remove('v16mb');
['memberUI','memberNoCode','memberNone','memberNoCodeFor','memberHome','memberForm'].forEach(n=>{
  const f=window[n];if(typeof f!=='function'||f.__v16)return;
  const w=function(){
    mbOn();
    const r=f.apply(this,arguments);
    try{polishMember(n,arguments[0])}catch(e){warn('portail '+n,e)}
    return r;
  };
  w.__v16=1;window[n]=w;
});
['loginUI','landing','app'].forEach(n=>{const f=window[n];if(typeof f!=='function'||f.__v16)return;const w=function(){mbOff();return f.apply(this,arguments)};w.__v16=1;window[n]=w});
function polishMember(n,arg){
  const root=G('root');if(!root)return;
  if(n==='memberUI'){
    const card=root.querySelector('.card');if(!card||card.dataset.v16)return;card.dataset.v16=1;
    const h=card.querySelector('h2');if(h){h.insertAdjacentHTML('beforebegin','<div class=v16badge>🙏</div>');h.style.textAlign='center'}
    const nm=G('f_mnom');if(nm){nm.placeholder='Ex. Marie Kanku';nm.autocomplete='name';nm.setAttribute('autocapitalize','words')}
    const tl=G('f_mtel');if(tl){tl.type='tel';tl.inputMode='tel';tl.placeholder='Ex. 0812345678';tl.autocomplete='tel'}
    const pin=G('f_mpin');if(pin){pin.inputMode='numeric';pin.pattern='[0-9]*';pin.addEventListener('input',()=>{pin.value=pin.value.replace(/\D/g,'').slice(0,4);if(pin.value.length===4&&/^\d{4}$/.test(pin.value)&&G('f_mnom').value.trim()&&G('f_mtel').value.trim()){/* le membre valide lui-même avec « Continuer » */}})}
  }else if(n==='memberHome'){
    const cards=[...root.querySelectorAll('.card')];
    const hero=cards.find(c=>/Bonjour/.test(c.querySelector('h2')?c.querySelector('h2').textContent:''));
    if(hero&&!hero.dataset.v16){
      hero.dataset.v16=1;hero.classList.add('v16hero2');
      const h=hero.querySelector('h2'),m=(db.membres||[]).find(x=>x.id===arg);
      if(h&&m){const a=document.createElement('span');a.className='v16av';a.textContent=initials(m.nom);a.style.background='hsl('+hue(m.nom)+' 45% 38% / .85)';h.insertAdjacentElement('afterbegin',a)}
    }
  }
}

/* ---------- 7. Vérification de santé au démarrage ---------- */
try{if(window.v15Catchup)setTimeout(()=>{try{heal()}catch(e){}},0)}catch(e){}
})();

