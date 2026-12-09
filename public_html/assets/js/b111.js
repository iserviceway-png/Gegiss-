
/* ================= MAJ 04/12-J (suite) : alerte secrétariat — visiteur à sa 3e visite ================= */
(function(){
if(window.__px16)return;window.__px16=1;
var nzs=function(s){return String(s==null?'':s).trim().toLowerCase()};
var nbV=function(v){return (v.visits||[]).filter(function(x,i,a){return a.indexOf(x)===i}).length};
window.visAlerte3=function(){try{return own(db.visiteurs||[]).filter(function(v){return !v.converti&&!v.invite3&&nbV(v)>=3&&!v.alerte3vu})}catch(e){return []}};
function scan(){
  try{
    if(typeof me==='undefined'||!me||typeof db==='undefined'||!db||!Array.isArray(db.visiteurs))return;
    var ch=false;
    db.visiteurs.forEach(function(v){
      if(!v||v.converti||v.alerte3||nbV(v)<3)return;
      v.alerte3=today();ch=true;
      var egl=v.egl||(db.eg&&db.eg.nom)||'';
      var msg='🔔 Le visiteur « '+v.nom+' » a participé à '+nbV(v)+' cultes chez nous. Pourriez-vous lui proposer de devenir membre de notre communauté adventiste de '+egl+' ?';
      var S=(db.users||[]).filter(function(u){return u.role==='secretaire'&&(!egl||!u.eglise||nzs(u.eglise)===nzs(egl))});
      db.chat=db.chat||[];var ts=Date.now();
      S.forEach(function(u,i){db.chat.push({id:'vis'+ts+'_'+i+'_'+(u.id||i),ts:ts+i,date:today(),r:0,egl:egl,from:'u:sys',to:'u:'+u.id,by:'Gegiss',txt:msg})});
      try{log('Alerte secrétariat : '+v.nom+' — '+nbV(v)+' visites')}catch(e){}
      try{if(typeof window.__srvMode==='function'&&window.__srvMode()&&window.GS&&GS.srvApi)GS.srvApi('auth','visitor_alert',{nom:v.nom,nb:nbV(v)}).catch(function(){})}catch(e){}
      if(me.role==='secretaire'&&(!egl||nzs(me.eglise||(db.eg&&db.eg.nom))===nzs(egl))){try{toast('🔔','Visiteur à inviter',msg,function(){go('visiteurs')})}catch(e){}}
    });
    if(ch){try{window.__gchat&&__gchat.persist&&__gchat.persist()}catch(e){}try{save()}catch(e){}}
  }catch(e){try{console.warn('px16',e)}catch(x){}}
}
window.pxVisScan=scan;
setInterval(scan,20000);setTimeout(scan,4000);
try{var a=window.visAddVisit;if(typeof a==='function'&&!a.__pxk){var w=function(){var r=a.apply(this,arguments);setTimeout(scan,150);return r};w.__pxk=1;window.visAddVisit=w}}catch(e){}
try{var o=V.visiteurs;if(typeof o==='function'&&!o.__pxk){var w2=function(){var h=o.apply(this,arguments);try{if(me&&me.role==='secretaire'){var ch=false;visAlerte3().forEach(function(v){v.alerte3vu=today();ch=true});if(ch)save()}}catch(e){}return h};w2.__pxk=1;V.visiteurs=w2}}catch(e){}
})();
