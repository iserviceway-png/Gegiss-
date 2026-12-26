/* GEGISS c021 — Secrétariat ↔ Procès-verbaux, Valider censure ↔ Membres, N° de vote (censure / radiation) lié au membre.
   Ajout seulement : rien n'est retiré ; si un élément manque, l'ancien comportement reste. */
(function(){'use strict';
if(window.__ggLienSec)return;window.__ggLienSec=1;
var KEY='pvgouv';
function T(i,t,s){try{toast(i,t,s)}catch(e){}}
function ok(){try{return typeof V!=='undefined'&&typeof V[KEY]==='function'&&(typeof can!=='function'||can(KEY)!==false)}catch(e){return false}}

/* 1) « Rédiger PV » → module Procès-verbaux, formulaire de nouvelle séance */
window.__ggPvOpen=function(){
  if(!ok())return false;
  try{go(KEY)}catch(e){return false}
  var n=0,t=setInterval(function(){
    try{
      var f=document.querySelector('#main iframe'),d=f&&f.contentDocument,b=d&&d.querySelector('[data-action="new-meeting"]');
      if(b){clearInterval(t);b.click();T('📝','Procès-verbaux','Rédigez le PV dans le module.')}
    }catch(e){}
    if(++n>40)clearInterval(t);
  },250);
  return true;
};

/* 2) N° de vote : colonne dans la table Membres + champ du formulaire (visible si Censuré / Radié) */
function prep(){
  try{
    if(typeof S==='undefined'||!S.membres||S.membres.__vote)return;
    var f=S.membres.f,c=S.membres.cols;S.membres.__vote=1;
    if(!f.some(function(x){return x[0]==='voteNo'})){var i=f.findIndex(function(x){return x[0]==='statut'});f.splice(i<0?f.length:i+1,0,['voteNo','N° de vote (censure / radiation)'])}
    if(c.indexOf('voteNo')<0){var j=c.indexOf('statut');c.splice(j<0?c.length:j+1,0,'voteNo')}
  }catch(e){}
}
function needVote(){var s=document.getElementById('f_statut');return !!s&&(s.value==='Censuré'||s.value==='Radié')}
function showVote(){
  var el=document.getElementById('f_voteNo');if(!el)return;
  var on=needVote(),g=el.closest&&el.closest('.fgrp');
  if(g)g.style.display=on?'':'none';
  else{el.style.display=on?'':'none';var l=el.previousElementSibling;if(l&&l.tagName==='LABEL')l.style.display=on?'':'none'}
  if(!on)return;
  var l2=g&&g.querySelector('label');if(l2)l2.textContent='N° de vote (censure / radiation)';
}
function wrapFrm(){
  if(typeof window.frm!=='function'||window.frm.__lsec)return;
  var o=window.frm;
  window.frm=function(m,id){
    prep();
    var r=o.apply(this,arguments);
    if(m==='membres'){
      try{
        var s=document.getElementById('f_statut');
        if(window.__ggCensPick&&id&&s){
          window.__ggCensPick=0;s.value='Censuré';
          try{toggleCens()}catch(e){}try{censCalc()}catch(e){}
          T('⚖️','Censure','Statut « Censuré » présélectionné : indiquez la durée et le N° de vote.');
        }
        if(s){s.addEventListener('change',showVote);showVote();
          var v=document.getElementById('f_voteNo');if(v&&needVote()&&window.__ggCensFocus){v.focus();window.__ggCensFocus=0}}
      }catch(e){}
    }
    return r;
  };
  window.frm.__lsec=1;
}
function wrapSv(){
  if(typeof window.sv!=='function'||window.sv.__lsec)return;
  var o=window.sv;
  window.sv=function(m,id){
    if(m==='membres'){
      try{var v=document.getElementById('f_voteNo');if(v){if(!needVote())v.value='';else if(!v.value.trim())T('⚠️','N° de vote manquant','Pensez à renseigner le N° de vote de la censure / radiation.')}}catch(e){}
    }
    return o.apply(this,arguments);
  };
  window.sv.__lsec=1;
}

/* 3) « Valider censure » → base Membres, pour choisir le membre à censurer */
window.__ggCensStart=function(){
  prep();wrapFrm();wrapSv();
  window.__ggCensPick=1;window.__ggCensFocus=1;
  try{go('membres')}catch(e){return false}
  try{
    var m=document.getElementById('main');
    if(m&&!document.getElementById('ggCensBan'))m.insertAdjacentHTML('afterbegin','<div id=ggCensBan class=card style="border-left:5px solid #b3372f;padding:10px 14px"><b>⚖️ Censure / radiation</b> — cherchez le membre concerné puis cliquez sur « Modifier » : le statut <b>Censuré</b> est présélectionné (vous pouvez choisir <b>Radié</b>), avec la case <b>N° de vote</b>. <button type=button onclick="window.__ggCensPick=0;var b=document.getElementById(\'ggCensBan\');if(b)b.remove()">Annuler</button></div>');
  }catch(e){}
  T('⚖️','Censure','Choisissez le membre dans la base des membres.');
  return true;
};

var n=0,t=setInterval(function(){try{prep();wrapFrm();wrapSv()}catch(e){}if(++n>60)clearInterval(t)},500);
try{prep();wrapFrm();wrapSv()}catch(e){}
})();
