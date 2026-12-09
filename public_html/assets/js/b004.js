
/* GEGISS V1.25 — préambule : église gérée propre à chaque onglet + devises normalisées */
(function(){
'use strict';
if(window.__v25pre)return;window.__v25pre=1;
var K='adm_egl',TK='adm_egl_tab';
var g=Storage.prototype.getItem,s=Storage.prototype.setItem,r=Storage.prototype.removeItem;
function isLS(o){try{return o===window.localStorage}catch(e){return false}}
Storage.prototype.getItem=function(k){
  if(k===K&&isLS(this)){var v=null;try{v=sessionStorage.getItem(TK)}catch(e){}
    if(typeof window.__admForce==='function'){try{var f=window.__admForce(v);if(f!==undefined)return f}catch(e){}}
    return v}
  return g.apply(this,arguments)};
Storage.prototype.setItem=function(k,v){
  if(k===K&&isLS(this)){try{sessionStorage.setItem(TK,String(v))}catch(e){}return}
  return s.apply(this,arguments)};
Storage.prototype.removeItem=function(k){
  if(k===K&&isLS(this)){try{sessionStorage.removeItem(TK)}catch(e){}return}
  return r.apply(this,arguments)};
/* ancienne valeur partagée : on la retire pour qu'elle ne soit plus lue par un autre onglet */
try{r.call(window.localStorage,K)}catch(e){}
window.v25Cur=function(x){
  var d=String((x&&(x.dev||x.devise||x.monnaie))||'').trim().toUpperCase();
  if(!d)return '';
  if(d==='$'||d==='US$'||d==='USD'||/DOLLAR/.test(d))return 'USD';
  if(d==='€'||d==='EUR'||/EURO/.test(d))return 'EUR';
  if(d==='FC'||d==='CDF'||/FRANC/.test(d))return 'CDF';
  return d};
})();

