
/* =====================================================================
   GEGISS · SÉCURITÉ (chargé en dernier, au-dessus de tous les modules)
   1. Anti force brute : verrouillage progressif de l'écran de connexion
   2. Déconnexion automatique après inactivité (20 min)
   3. Mots de passe par défaut (admin123, Super@2026) : changement obligatoire
   4. Politique de mot de passe (8 caractères, lettre + chiffre) pour les comptes utilisateurs
   5. Nettoyage des données : neutralise tout balisage actif (<script>, onerror=, javascript:)
   6. Journal des tentatives refusées
   ===================================================================== */
(function(){
'use strict';
if(window.__secPost)return;window.__secPost=1;
const G=i=>document.getElementById(i);
const MEv=()=>{try{return me}catch(e){return null}};
const lsg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},lsd=k=>{try{localStorage.removeItem(k)}catch(e){}};
const warn=(a,e)=>{try{console.warn('Sécurité',a,e)}catch(x){}};

/* ---- 1. anti force brute ---- */
function lockState(){try{return JSON.parse(lsg('egl_lock')||'{}')}catch(e){return {}}}
(function(){const o=window.login;if(typeof o!=='function')return;
  window.login=function(){
    const st=lockState(),now=Date.now();
    if(st.until&&st.until>now){const s=Math.ceil((st.until-now)/1000),le=G('le');const m='Trop de tentatives échouées. Patientez '+(s>90?Math.ceil(s/60)+' min':s+' s')+' avant de réessayer.';if(le)le.textContent=m;return}
    const r=o.apply(this,arguments);
    try{if(MEv()){lsd('egl_lock')}else{const le=G('le');if(le&&le.textContent){const n=(st.n||0)+1,until=n>=5?now+Math.min(30000*Math.pow(2,n-5),900000):0;lss('egl_lock',JSON.stringify({n,until}));
      if(n>=5){try{log('Sécurité : '+n+' échecs de connexion consécutifs, écran verrouillé')}catch(e){}}}}}catch(e){warn('login',e)}
    return r}})();

/* ---- 2. inactivité ---- */
const IDLE=20*60*1000,WARN=IDLE-60*1000;let last=Date.now(),warned=false;window.__ggAct=Date.now();const __ggBump=()=>{window.__ggAct=Date.now()};window.addEventListener('message',__ggBump);setInterval(()=>{document.querySelectorAll('iframe').forEach(f=>{try{const d=f.contentDocument;if(d&&!d.__ggH){d.__ggH=1;['mousemove','mousedown','keydown','touchstart','scroll','click'].forEach(ev=>d.addEventListener(ev,__ggBump,{passive:true,capture:true}))}}catch(e){}})},3000);
['mousemove','mousedown','keydown','touchstart','scroll','click'].forEach(ev=>document.addEventListener(ev,()=>{last=Date.now();warned=false},{passive:true,capture:true}));
setInterval(()=>{try{
  const logged=!!(MEv()||(window._fedSession&&window._fedSession.user));if(!logged){last=Date.now();return}
  const idle=Date.now()-Math.max(last,window.__ggAct||0);
  if(idle>=WARN&&!warned&&idle<IDLE){warned=true;try{toast('🔒','Session bientôt fermée','Sans action, vous serez déconnecté(e) dans 1 minute.',()=>{last=Date.now();warned=false})}catch(e){}}
  if(idle>=IDLE){try{log('Sécurité : session fermée après 20 min d’inactivité')}catch(e){}try{save()}catch(e){}
    if(typeof closeApp==='function')closeApp('Session fermée après 20 minutes d’inactivité.');else location.reload()}
}catch(e){warn('idle',e)}},15000);

/* ---- 3. mots de passe par défaut ---- */
function forceDefaults(){try{
  if(typeof db==='undefined'||!db||!Array.isArray(db.users)||typeof h!=='function')return false;let ch=false;
  const bad=['egl|admin123','egl|Super@2026'].map(h);
  db.users.forEach(u=>{if(bad.includes(u.pw)&&!u.mustChange){u.mustChange=true;ch=true}});
  if(ch){try{log('Sécurité : mot de passe par défaut détecté, changement obligatoire')}catch(e){}save()}return ch}catch(e){warn('defaults',e);return false}}
setTimeout(forceDefaults,1500);setInterval(forceDefaults,120000);

/* ---- 4. politique de mot de passe ---- */
(function(){const o=window.svU;if(typeof o!=='function')return;
  window.svU=function(id){const p=((G('f_pw')||{}).value||'').trim();
    if(p&&(p.length<8||!/[A-Za-z]/.test(p)||!/\d/.test(p)))return alert('Mot de passe trop faible : 8 caractères minimum, avec au moins une lettre et un chiffre.');
    return o.apply(this,arguments)}})();

/* ---- 5. nettoyage du balisage actif dans les données ---- */
const RX=/<\s*\/?\s*(script|iframe|object|embed|link|meta|style|base|form)\b|<[^>]*\bon[a-z]+\s*=|javascript\s*:|<\s*(img|svg|video|audio|body|details|marquee)\b[^>]*>/i;
function clean(v,d){
  if(d>12)return v;
  if(typeof v==='string'){if(v.length>3000&&/^data:/i.test(v))return v;if(/^data:/i.test(v))return v;
    return RX.test(v)?v.replace(/</g,'‹').replace(/>/g,'›').replace(/javascript\s*:/ig,'javascript：').replace(/\bon([a-z]+)\s*=/ig,'on$1＝'):v}
  if(Array.isArray(v)){for(let i=0;i<v.length;i++){const c=clean(v[i],d+1);if(c!==v[i])v[i]=c}return v}
  if(v&&typeof v==='object'){for(const k of Object.keys(v)){if(k==='__proto__'||k==='constructor'||k==='prototype'){delete v[k];continue}const c=clean(v[k],d+1);if(c!==v[k])v[k]=c}return v}
  return v}
window.secClean=function(){try{if(typeof db!=='undefined'&&db)clean(db,0)}catch(e){warn('clean',e)}};
(function(){const o=window.save;if(typeof o!=='function')return;
  let t=0;window.save=function(){const n=Date.now();if(n-t>3000){t=n;window.secClean()}return o.apply(this,arguments)}})();
setTimeout(window.secClean,2000);
})();

