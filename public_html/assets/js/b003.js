
/* GEGISS · sécurité des mots de passe : PBKDF2 salé par compte + migration automatique de l'ancien hachage */
(function(){'use strict';
const DEF=['admin123','Super@2026'];
window.pwOK=function(u,pw){
  try{
    if(!u||typeof u.pw!=='string'||typeof pw!=='string')return false;
    const cands=[pw];if(pw.trim()!==pw)cands.push(pw.trim());
    const salts=[];if(u.id)salts.push('s2|'+String(u.id).toLowerCase()+'|');if(u.login)salts.push('s2|'+String(u.login).toLowerCase()+'|');
    const salt=salts[0]||'s2||';
    if(u.pw.indexOf('p2$')===0){for(const sl of salts)for(const c of cands){if(window.__gstrong(sl+c)===u.pw)return true}return false}
    for(const c of cands){if(u.pw===h('egl|'+c)){
      /* succès avec l'ancien hachage : on le remplace par un hachage fort (sauf mot de passe par défaut, à changer) */
      if(DEF.indexOf(c)>=0)u.mustChange=true;
      u.pw=window.__gstrong(salt+c);try{if(typeof save==='function')setTimeout(save,0)}catch(e){}
      return true}}
    return false}catch(e){return false}};
/* nouveau mot de passe : haché fort dès sa création (si l'identifiant est connu) */
window.pwNew=function(u,pw){try{if(u&&(u.id||u.login))return window.__gstrong('s2|'+String(u.id||u.login).toLowerCase()+'|'+pw)}catch(e){}return h('egl|'+pw)};
/* SU : n'accepte dans src/href que des schémas sûrs et neutralise guillemets / chevrons (anti-injection d'attribut) */
window.SU=function(v){try{v=String(v==null?'':v).trim();
  if(!/^(https?:\/\/|mailto:|tel:|blob:|#|data:(image\/(png|jpe?g|gif|webp|bmp|x-icon)|application\/pdf|audio\/[\w.+-]+|video\/[\w.+-]+)[;,])/i.test(v)&&v!=='')return '';
  return v.replace(/[\u0000-\u001f"'<>`\\]/g,function(c){return '%'+('0'+c.charCodeAt(0).toString(16)).slice(-2)})}catch(e){return ''}};
/* une session déjà ouverte garde me.pw synchronisé */
})();

