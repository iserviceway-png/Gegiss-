/* GEGISS — pont « application native » (V1.73). Additif : totalement inactif dans un navigateur ordinaire.
   • Android (Capacitor) : l'API Notification du WebView n'existe pas → relais vers @capacitor/local-notifications ;
     les téléchargements « blob: » (certificats, reçus, exports) sont enregistrés via @capacitor/filesystem puis proposés via @capacitor/share.
   • Windows (Electron) : détecte window.gegissNative (preload) ; les notifications et téléchargements natifs du navigateur intégré suffisent.
   Aucune clé, aucun secret : ce fichier ne contient aucune configuration serveur. */
(function(){
  'use strict';
  var C=window.Capacitor,P=C&&C.Plugins,native=!!(C&&typeof C.isNativePlatform==='function'&&C.isNativePlatform());
  window.GEGISS_NATIVE=native?'android':(window.gegissNative?'desktop':'');
  if(!native||!P)return;
  var LN=P.LocalNotifications,FS=P.Filesystem,SH=P.Share,perm='default',nid=1;
  /* ── Notifications ── */
  if(LN){
    var Shim=function(title,o){o=o||{};try{LN.schedule({notifications:[{id:(nid=(nid%2147483000)+1),title:String(title||'GEGISS'),body:String(o.body||''),schedule:{at:new Date(Date.now()+250)}}]})}catch(e){}};
    Shim.requestPermission=function(cb){var p=LN.requestPermissions().then(function(r){perm=(r&&r.display==='granted')?'granted':'denied';if(cb)cb(perm);return perm}).catch(function(){perm='denied';return perm});return p};
    Object.defineProperty(Shim,'permission',{get:function(){return perm}});
    try{window.Notification=Shim}catch(e){}
    try{LN.checkPermissions().then(function(r){if(r&&r.display==='granted')perm='granted'})}catch(e){}
  }
  /* ── Téléchargements de fichiers (blob:/data:) ── */
  function b64(blob){return new Promise(function(ok,ko){var r=new FileReader();r.onload=function(){ok(String(r.result).split(',')[1]||'')};r.onerror=ko;r.readAsDataURL(blob)})}
  function safeName(n){return String(n||'gegiss-document').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,120)||'gegiss-document'}
  document.addEventListener('click',function(ev){
    if(!FS)return;var a=ev.target&&ev.target.closest&&ev.target.closest('a[download]');if(!a)return;
    var h=a.getAttribute('href')||'';if(!/^(blob:|data:)/i.test(h))return;
    ev.preventDefault();ev.stopPropagation();
    fetch(h).then(function(r){return r.blob()}).then(b64).then(function(data){
      var name=safeName(a.getAttribute('download'));
      return FS.writeFile({path:name,data:data,directory:'DOCUMENTS',recursive:true}).then(function(r){
        var done=function(){try{window.toast17&&window.toast17('📁 '+name+' enregistré dans Documents','ok')}catch(e){}};
        if(SH&&r&&r.uri)return SH.share({title:name,url:r.uri,dialogTitle:'Ouvrir ou partager'}).then(done,done);done()})
    }).catch(function(){alert('Impossible d’enregistrer le fichier sur cet appareil.')});
  },true);
})();
