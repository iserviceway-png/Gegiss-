
/* ================= MAJ 06/12-B : « Écouter les enseignements » → onglet 🎬 Vidéos (import, lecture façon YouTube, reprise de lecture) ================= */
(function(){
if(window.__px23)return;window.__px23=1;
var E=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MAXMB=500,EXT=/\.(mp4|m4v|mov|webm|ogv|3gp)$/i;
var X={view:'grid',items:[],cur:null,q:'',busy:false,err:'',local:false,urls:[]};
var I=function(s){return document.getElementById(s)};
function pubMode(){try{return !me&&!!X.pubEg}catch(e){return !!X.pubEg}}
function srv(){try{return typeof window.__srvMode==='function'&&window.__srvMode()&&window.GS&&GS.srvApi&&GS.srvUpload}catch(e){return false}}
function canAdd(){try{return !!me&&canAct('enseign','add')}catch(e){return false}}
function canDel(){try{return !!me&&canAct('enseign','delete')}catch(e){return false}}
function canEdit(){try{return !!me&&canAct('enseign','edit')}catch(e){return false}}
function nz(s){try{return ensNorm(s)}catch(e){return String(s||'').toLowerCase()}}
function myE(){try{return myEgl()}catch(e){return ''}}
function fmt(d){return d?String(d).slice(0,10).split('-').reverse().join('/'):''}
function ytId(u){var m=String(u||'').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);return m?m[1]:''}
function pos(k,v){try{if(v===undefined)return parseFloat(localStorage.getItem('pxv_pos_'+k)||'0')||0;localStorage.setItem('pxv_pos_'+k,String(v))}catch(e){return 0}}
/* ---------- stockage local (mode sans serveur) : IndexedDB ---------- */
function idb(){return new Promise(function(ok,ko){try{var r=indexedDB.open('gegiss_videos',1);r.onupgradeneeded=function(){r.result.createObjectStore('v',{keyPath:'id'})};r.onsuccess=function(){ok(r.result)};r.onerror=function(){ko(r.error)}}catch(e){ko(e)}})}
function idbAll(){return idb().then(function(d){return new Promise(function(ok,ko){var q=d.transaction('v').objectStore('v').getAll();q.onsuccess=function(){ok(q.result||[])};q.onerror=function(){ko(q.error)}})})}
function idbPut(o){return idb().then(function(d){return new Promise(function(ok,ko){var t=d.transaction('v','readwrite');t.objectStore('v').put(o);t.oncomplete=ok;t.onerror=function(){ko(t.error)}})})}
function idbDel(id){return idb().then(function(d){return new Promise(function(ok,ko){var t=d.transaction('v','readwrite');t.objectStore('v').delete(id);t.oncomplete=ok;t.onerror=function(){ko(t.error)}})})}
async function cid(){try{var r=await GS.srvApi('eglises','list'),L=r.eglises||[],n=nz(myE()),f=L.find(function(e){return nz(e.nom)===n});if(!f&&L.length===1)f=L[0];return f?f.id:''}catch(e){return ''}}
/* ---------- chargement ---------- */
function load(){
  X.busy=true;X.err='';
  X.urls.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});X.urls=[];
  var p;
  if(srv()){X.local=false;
    p=GS.srvApi('enseignements','list',undefined,'voter=').then(function(r){
      var me_=nz(pubMode()?X.pubEg:myE());
      return (r.enseignements||[]).filter(function(o){return /^vid_/.test(o.id)&&(!me_||nz(o.egl)===me_)}).map(function(o){
        var f=(o.files||[]).find(function(x){return x.kind==='video'});
        return{id:o.id,sid:o.sid,cid:o.church_id,egl:o.egl,titre:o.titre,anim:o.anim,date:o.date,desc:o.nom||'',yt:o.yt||'',dlOk:o.dlOk,pid:f?f.pid:'',size:f?f.size:0,src:f?GS.srvUrl('enseignements','file','pid='+f.pid):'',dlSrc:f?GS.srvUrl('enseignements','file','pid='+f.pid+'&dl=1'):''}})})
  }else{X.local=true;
    p=idbAll().then(function(L){return L.filter(function(o){return !nz(myE())||!o.egl||nz(o.egl)===nz(myE())}).map(function(o){var u=URL.createObjectURL(o.blob);X.urls.push(u);return{id:o.id,egl:o.egl,titre:o.titre,anim:o.anim,date:o.date,desc:o.desc,yt:o.yt||'',dlOk:true,pid:o.id,size:o.blob.size,src:u,dlSrc:u,local:1}})})
  }
  return p.then(function(L){X.items=L.sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))})}).catch(function(e){X.err=String(e&&e.message||e)}).then(function(){X.busy=false})}
/* ---------- affichage ---------- */
function css(){if(I('pxv_css'))return;var s=document.createElement('style');s.id='pxv_css';s.textContent=
'.pxv-tabs{display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap}.pxv-tabs button{border-radius:999px;padding:8px 16px;font-weight:600}.pxv-tabs button.on{background:var(--acc,#2563eb);color:#fff;border-color:transparent}'+
'.pxv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}.pxv-c{cursor:pointer;border-radius:12px;overflow:hidden;background:rgba(127,127,127,.08);transition:transform .15s}.pxv-c:hover{transform:translateY(-2px)}'+
'.pxv-th{position:relative;aspect-ratio:16/9;background:linear-gradient(135deg,#1e293b,#334155);display:flex;align-items:center;justify-content:center;color:#fff;font-size:38px;overflow:hidden}.pxv-th video,.pxv-th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.pxv-th i{position:relative;font-style:normal;text-shadow:0 2px 8px rgba(0,0,0,.6)}'+
'.pxv-m{padding:10px 12px}.pxv-m b{display:block;line-height:1.25;margin-bottom:3px}.pxv-m small{opacity:.7}'+
'.pxv-pl{display:block}.pxv-pl video,.pxv-pl iframe{width:100%;aspect-ratio:16/9;max-height:84vh;background:#000;border-radius:12px;display:block;border:0;object-fit:contain}.pxv-pl .pxv-side{margin-top:18px}.pxv-pl .pxv-side>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:4px 16px}body.pxv-cine nav,body.pxv-cine .admnav{display:none!important}body.pxv-cine main,body.pxv-cine.mo main,body.pxv-cine.v55 main,body.pxv-cine.v55.mo main{margin:0 auto!important;max-width:100%!important;padding-left:12px;padding-right:12px}body.pxv-cine .pxv-pl video,body.pxv-cine .pxv-pl iframe{max-height:90vh}'+
'.pxv-side .pxv-r{display:flex;gap:10px;cursor:pointer;margin-bottom:10px}.pxv-side .pxv-th{width:140px;flex:none;border-radius:8px;font-size:22px}.pxv-bar{height:8px;background:rgba(127,127,127,.25);border-radius:6px;overflow:hidden}.pxv-bar>div{height:100%;width:0;background:var(--acc,#2563eb);transition:width .2s}'+
'@media(max-width:900px){.pxv-pl{grid-template-columns:1fr}.pxv-grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}}';document.head.appendChild(s)}
function tabs(on){if(pubMode())return '<div class="pxv-tabs"><button type=button onclick="PXV.hub()">← Retour</button><button type=button class="on">🎬 Enseignements vidéo</button></div>';return '<div class="pxv-tabs"><button type=button class="'+(on==='a'?'on':'')+'" onclick="PXV.audio()">🎧 Audio</button><button type=button class="'+(on==='v'?'on':'')+'" onclick="PXV.open()">🎬 Vidéos</button></div>'}
function thumb(v){var y=ytId(v.yt);return '<div class=pxv-th>'+(v.src?'<video src="'+E(v.src)+'#t=1" preload=metadata muted playsinline tabindex=-1></video>':(y?'<img loading=lazy alt="" src="https://i.ytimg.com/vi/'+y+'/hqdefault.jpg">':''))+'<i>▶</i></div>'}
function card(v){return '<div class=pxv-c onclick="PXV.play(\''+E(v.id)+'\')">'+thumb(v)+'<div class=pxv-m><b>'+E(v.titre)+'</b><small>'+E(v.anim||'')+(v.anim&&v.date?' · ':'')+fmt(v.date)+'</small></div></div>'}
function gridHTML(){
  var q=nz(X.q),L=X.items.filter(function(v){return !q||nz(v.titre+' '+v.anim+' '+v.desc).indexOf(q)>=0});
  return tabs('v')+'<div class=card><div class=row style="gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">🎬 Vidéos des enseignements</h3>'+
   '<input id=pxvq placeholder="🔍 Rechercher un thème, un prédicateur…" value="'+E(X.q)+'" oninput="PXV.search(this.value)" style="min-width:200px;flex:1;max-width:340px">'+
   (canAdd()?'<button class=pri type=button onclick="PXV.form()">➕ Ajouter une vidéo</button>':'')+'</div>'+
   (X.local?'<p class=mut style="margin:8px 0 0"><small>Mode sans serveur : les vidéos sont gardées dans CE navigateur. Reliez le serveur pour les suivre partout.</small></p>':'')+
   (X.err?'<p class=err>'+E(X.err)+' <button type=button onclick="PXV.open()">↻ Réessayer</button></p>':'')+'</div>'+
   (X.busy?'<div class=card>Chargement…</div>':(L.length?'<div class=pxv-grid>'+L.map(card).join('')+'</div>':'<div class=card><p class=mut>'+(X.items.length?'Aucun résultat.':'Aucune vidéo publiée pour le moment.')+'</p></div>'))}
function playHTML(v){
  var y=ytId(v.yt),h=tabs('v')+'<div class=pxv-pl><div>';
  h+=v.src?'<video id=pxvp src="'+E(v.src)+'" controls playsinline preload=metadata></video>':(y?'<iframe src="https://www.youtube-nocookie.com/embed/'+y+'" allow="accelerometer;encrypted-media;picture-in-picture" allowfullscreen></iframe>':'<div class=card>Aucun fichier vidéo.</div>');
  h+='<h2 style="margin:12px 0 4px;font-size:20px">'+E(v.titre)+'</h2><div class=mut>'+E(v.anim||'')+(v.anim&&v.date?' · ':'')+fmt(v.date)+(v.egl?' · '+E(v.egl):'')+'</div>';
  if(v.desc)h+='<p style="white-space:pre-wrap">'+E(v.desc)+'</p>';
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">';
  if(v.src)h+='<select style="width:auto" onchange="PXV.rate(this.value)" title="Vitesse"><option value=0.75>0,75×</option><option value=1 selected>Vitesse 1×</option><option value=1.25>1,25×</option><option value=1.5>1,5×</option><option value=2>2×</option></select><button type=button onclick="PXV.fs()">⛶ Plein écran</button><button type=button onclick="PXV.cine()">↔ Réduire / élargir</button>';
  if(v.src&&v.dlOk!==false)h+='<a class=chip href="'+E(v.dlSrc)+'" download>⬇ Télécharger</a>';
  if(v.yt&&/^https?:/.test(v.yt))h+='<a class=chip href="'+E(v.yt)+'" target=_blank rel=noopener>▶ Voir sur YouTube</a>';
  if(!v.local)h+='<button type=button onclick="PXV.share(\''+E(v.id)+'\')">🔗 Copier le lien</button>';
  if(canEdit())h+='<button type=button onclick="PXV.form(\''+E(v.id)+'\')">✏️ Modifier</button>';
  if(canDel())h+='<button type=button class=ko onclick="PXV.del(\''+E(v.id)+'\')">🗑 Supprimer</button>';
  h+='</div></div><div class=pxv-side><b>À suivre</b><div style="margin-top:8px">'+X.items.filter(function(o){return o.id!==v.id}).slice(0,12).map(function(o){return '<div class=pxv-r onclick="PXV.play(\''+E(o.id)+'\')">'+thumb(o)+'<div><b style="font-size:14px">'+E(o.titre)+'</b><br><small class=mut>'+E(o.anim||'')+'</small></div></div>'}).join('')+'</div></div></div>';
  return h}
function paint(h){if(pubMode()){var r=I('root');if(r){r.innerHTML='<div class="login"><div class="card" style="max-width:1500px;width:100%;text-align:left">'+h+'</div></div>';try{scrollTo(0,0)}catch(e){}}return}var m=I('main');if(m){document.body.classList.toggle('pxv-cine',String(h).indexOf('pxv-pl')>=0&&!X.nar);m.innerHTML=h;try{scrollTo(0,0)}catch(e){}}}
function bindPlayer(v){var p=I('pxvp');if(!p)return;var last=0,k=v.pid||v.id,s=pos(k);
  p.addEventListener('loadedmetadata',function(){if(s>5&&s<p.duration-5){p.currentTime=s;try{toast('⏯','Reprise à '+Math.floor(s/60)+':'+('0'+Math.floor(s%60)).slice(-2),v.titre,function(){})}catch(e){}}});
  p.addEventListener('timeupdate',function(){var t=Math.floor(p.currentTime);if(t-last>=5||t<last){last=t;pos(k,t)}});
  p.addEventListener('ended',function(){pos(k,0)})}
/* ---------- formulaire d'ajout / modification ---------- */
function formHTML(v){v=v||{};var ed=!!v.id;
  return '<div style="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px" id=pxvf><div style="background:var(--card,#fff);color:inherit;border-radius:14px;padding:18px;max-width:480px;width:100%;max-height:92vh;overflow:auto"><h3 style="margin:0 0 10px">'+(ed?'✏️ Modifier la vidéo':'➕ Ajouter une vidéo')+'</h3>'+
  '<label>Thème *</label><input id=pxv_t maxlength=200 style="width:100%" value="'+E(v.titre||'')+'">'+
  '<label>Prédicateur / animateur</label><input id=pxv_a maxlength=150 style="width:100%" value="'+E(v.anim||'')+'">'+
  '<label>Date</label><input id=pxv_d type=date style="width:100%" value="'+E(String(v.date||new Date().toISOString()).slice(0,10))+'">'+
  '<label>Description (verset, résumé…)</label><textarea id=pxv_s rows=3 maxlength=250 style="width:100%">'+E(v.desc||'')+'</textarea>'+
  '<label>Lien YouTube (facultatif)</label><input id=pxv_y type=url style="width:100%" placeholder="https://youtu.be/…" value="'+E(v.yt||'')+'">'+
  (ed?'':'<label>Fichier vidéo (MP4, WebM, MOV — '+MAXMB+' Mo max)</label><input id=pxv_f type=file accept="video/*,.mp4,.m4v,.mov,.webm,.ogv,.3gp" style="width:100%">')+
  '<label style="display:block;margin:8px 0"><input id=pxv_dl type=checkbox'+(v.dlOk===false?'':' checked')+'> Autoriser le téléchargement</label>'+
  '<div class=pxv-bar id=pxvbar style="display:none"><div></div></div><p id=pxvm class=mut style="margin:6px 0;min-height:1.2em"></p>'+
  '<div style="display:flex;gap:8px;justify-content:flex-end"><button type=button onclick="PXV.close()" id=pxvno>Annuler</button><button class=pri type=button id=pxvok onclick="PXV.save('+(ed?'\''+E(v.id)+'\'':'')+')">'+(ed?'Enregistrer':'Publier')+'</button></div></div></div>'}
function msg(t,bad){var m=I('pxvm');if(m){m.textContent=t;m.style.color=bad?'#c0392b':''}}
function prog(p){var b=I('pxvbar');if(b){b.style.display='block';b.firstChild.style.width=Math.round(p*100)+'%'}}
/* ---------- API publique ---------- */
window.PXV={
  cine:function(){X.nar=!X.nar;document.body.classList.toggle('pxv-cine',!X.nar)},
  hub:function(){try{pubHub(X.pubEg)}catch(e){}},
  pub:function(eg){if(eg)X.pubEg=eg;X.q='';window.PXV.open()},
  audio:function(){X.view='grid';try{window._ensGo=null}catch(e){}var m=I('main');try{go('enseign')}catch(e){}},
  open:function(){css();X.view='grid';paint(gridHTML());load().then(function(){if(X.view==='grid')paint(gridHTML());var q=I('pxvq');if(q&&X.q){q.focus();try{q.setSelectionRange(q.value.length,q.value.length)}catch(e){}}})},
  search:function(v){X.q=v;paint(gridHTML());var q=I('pxvq');if(q){q.focus();q.setSelectionRange(v.length,v.length)}},
  play:function(id){var v=X.items.find(function(o){return o.id===id});if(!v)return;css();X.view='play';X.cur=v;paint(playHTML(v));bindPlayer(v)},
  rate:function(r){var p=I('pxvp');if(p)p.playbackRate=parseFloat(r)||1},
  fs:function(){var p=I('pxvp');if(!p)return;(p.requestFullscreen||p.webkitRequestFullscreen||p.webkitEnterFullscreen||function(){}).call(p)},
  share:function(id){var v=X.items.find(function(o){return o.id===id});if(!v||!v.src)return;try{navigator.clipboard.writeText(v.src);toast('🔗','Lien copié','Ouvre la vidéo directement',function(){})}catch(e){prompt('Copiez ce lien :',v.src)}},
  form:function(id){css();var v=id?X.items.find(function(o){return o.id===id}):null;var d=document.createElement('div');d.innerHTML=formHTML(v);document.body.appendChild(d.firstChild)},
  close:function(){var f=I('pxvf');if(f)f.remove()},
  save:async function(id){
    var t=(I('pxv_t').value||'').trim();if(!t)return msg('Le thème est obligatoire.',1);
    var rec={titre:t,anim:(I('pxv_a').value||'').trim(),date:I('pxv_d').value||'',nom:(I('pxv_s').value||'').trim().slice(0,250),yt:(I('pxv_y').value||'').trim(),dlOk:!!I('pxv_dl').checked,cat:'Vidéo',par:(me&&me.nom)||''};
    var fi=I('pxv_f'),file=fi&&fi.files&&fi.files[0];
    if(!id&&!file&&!rec.yt)return msg('Choisissez un fichier vidéo ou collez un lien YouTube.',1);
    if(file){if(!EXT.test(file.name))return msg('Format non accepté : utilisez MP4, WebM ou MOV.',1);if(file.size>MAXMB*1048576)return msg('Fichier trop lourd ('+Math.round(file.size/1048576)+' Mo) : '+MAXMB+' Mo maximum.',1)}
    if(rec.yt&&!/^https?:\/\/\S+$/i.test(rec.yt))return msg('Lien YouTube invalide.',1);
    var ok=I('pxvok'),no=I('pxvno');ok.disabled=true;no.disabled=true;msg('Enregistrement…');
    try{
      if(!srv()){
        var old=id?X.items.find(function(o){return o.id===id}):null,rid=id||('vid_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
        var all=await idbAll(),prev=all.find(function(o){return o.id===rid}),blob=file||(prev&&prev.blob)||null;
        if(!blob&&!rec.yt)throw new Error('Aucun fichier.');
        await idbPut({id:rid,titre:rec.titre,anim:rec.anim,date:rec.date,desc:rec.nom,yt:rec.yt,blob:blob||new Blob([]),egl:(prev&&prev.egl)||myE(),ts:Date.now()});
      }else{
        var rid2=id||('vid_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),cur=id?X.items.find(function(o){return o.id===id}):null;
        rec.id=rid2;var body={record:rec},cc=(cur&&cur.cid)||await cid();if(cc)body.church_id=cc;
        var r=await GS.srvApi('enseignements','save',body);
        if(file){
          try{var cid_=cc||'';
            await GS.srvUpload('enseignements','upload','tid='+encodeURIComponent(rid2)+'&kind=video&name='+encodeURIComponent(file.name)+(cid_?'&church_id='+cid_:''),file,function(p){prog(p);msg('Envoi… '+Math.round(p*100)+' %')})
          }catch(e){if(!id){try{await GS.srvApi('enseignements','delete',{id:rid2})}catch(z){}}throw e}
        }
      }
      try{log((id?'Vidéo modifiée : ':'Vidéo publiée : ')+t)}catch(e){}
      window.PXV.close();await load();window.PXV.open();try{toast('🎬',id?'Vidéo modifiée':'Vidéo publiée',t,function(){})}catch(e){}
    }catch(e){ok.disabled=false;no.disabled=false;msg('⚠ '+String(e&&e.message||e).slice(0,300),1)}
  },
  del:async function(id){var v=X.items.find(function(o){return o.id===id});if(!v)return;
    var yes=true;try{yes=await ensAsk('Supprimer cette vidéo ?')}catch(e){yes=confirm('Supprimer cette vidéo ?')}if(!yes)return;
    try{if(v.local||!srv())await idbDel(id);else await GS.srvApi('enseignements','delete',{id:id,church_id:v.cid||undefined});try{log('Vidéo supprimée : '+v.titre)}catch(e){}}catch(e){return toast('⚠️','Suppression impossible',String(e.message||e).slice(0,120),function(){})}
    window.PXV.open()}
};
/* ---------- intégration : onglets dans « Écouter les enseignements », sans toucher à l'audio ---------- */
function wrap(){try{var v=V.enseign;if(typeof v!=='function'||v.__px23)return;var w=function(){var r=v.apply(this,arguments);try{if(typeof r==='string'){css();return tabs('a')+r}}catch(e){}return r};w.__px23=1;V.enseign=w}catch(e){}}
wrap();[800,2500,6000].forEach(function(t){setTimeout(wrap,t)});
/* dossier « Enseignements vidéo » visible des visiteurs, à côté de « Écouter les enseignements » (écran Connecte-moi à → église) */
(function(){var h0=window.pubHub;if(typeof h0!=='function'||h0.__px24)return;
  var h=function(eg){var r=h0.apply(this,arguments);try{css();X.hubEg=eg;var c=document.querySelector('#root .card[onclick^="pubCat("]');
    if(c&&!document.getElementById('pxvhub')){c.insertAdjacentHTML('afterend','<div class=card id=pxvhub onclick="PXV.pub(window.__pxvEg)" style="cursor:pointer;text-align:center;border:2px solid var(--acc);margin-top:10px"><div style="font-size:30px">🎬</div><b>Enseignements vidéo</b><br><small class=mut id=pxvhubn>Regarder les prédications en vidéo</small></div>');window.__pxvEg=eg;
      var sv=false;try{sv=srv()}catch(e){}if(sv)GS.srvApi('enseignements','list',undefined,'voter=').then(function(r2){var q=nz(eg),n=(r2.enseignements||[]).filter(function(o){return /^vid_/.test(o.id)&&nz(o.egl)===q}).length,e=document.getElementById('pxvhubn');if(e&&n)e.textContent=n+' vidéo'+(n>1?'s':'')+' publiée'+(n>1?'s':'')}).catch(function(){})}}catch(e){}return r};
  h.__px24=1;window.pubHub=h})();
/* alternance des photos (Sabbat, service communautaire, jeunesse) toutes les 5 s */
(function(){if(window.__pxXf)return;window.__pxXf=1;setInterval(function(){try{if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('.gp-xf').forEach(function(x){var k=x.children,n=k.length;if(n<2)return;var c=0;for(var i=0;i<n;i++)if(k[i].classList.contains('on'))c=i;k[c].classList.remove('on');k[(c+1)%n].classList.add('on')})}catch(e){}},5000)})();
/* les vidéos (identifiants vid_…) ne s'affichent jamais dans la liste audio */
(function(){var s0=window.ensSync;if(typeof s0!=='function'||s0.__px23)return;var s=function(){var r=s0.apply(this,arguments);try{if(Array.isArray(db.ens))db.ens=db.ens.filter(function(x){return !(x&&x.remote&&/^vid_/.test(String(x.rid||'')))})}catch(e){}return r};s.__px23=1;window.ensSync=s})();
})();
