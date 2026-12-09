
/* ================= MAJ 06/12 : modules ministères/départements reliés à leurs tables · réparation automatique à l'ouverture · adaptation écrans ================= */
(function(){
if(window.__px22)return;window.__px22=1;
var E=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
/* ---- 1. Réparation douce des données (n'efface jamais une donnée valide) : appelée si l'ouverture d'un module échoue ---- */
window.__pxHeal=function(err){
  var ch=0;try{
    var D=(typeof dflt==='function')?dflt():{};
    Object.keys(D).forEach(function(k){var d=D[k],v=db[k];
      if(Array.isArray(d)){if(!Array.isArray(v)){if(v==null||typeof v!=='object'){db[k]=[];ch++}}else{var n=v.filter(function(x){return x!==null&&x!==undefined});if(n.length!==v.length){db[k]=n;ch++}}}
      else if(d&&typeof d==='object'){if(v==null||typeof v!=='object'||Array.isArray(v)){db[k]=JSON.parse(JSON.stringify(d));ch++}else Object.keys(d).forEach(function(s){if(v[s]==null){v[s]=JSON.parse(JSON.stringify(d[s]));ch++}})}});
    if(db.developpement&&typeof db.developpement==='object'){['act','arch','transf'].forEach(function(s){if(!Array.isArray(db.developpement[s])){db.developpement[s]=[];ch++}})}
    ['depEv','deptSup','deptCustom','entSup','entites','minperso','plan53'].forEach(function(k){if(!Array.isArray(db[k])){db[k]=[];ch++}else{var n=db[k].filter(function(x){return x!==null&&x!==undefined});if(n.length!==db[k].length){db[k]=n;ch++}}});
    if(ch){try{console.warn('Réparation douce des données : '+ch+' point(s) corrigé(s)',err)}catch(e){}try{save()}catch(e){}}
  }catch(e){try{console.warn('heal',e)}catch(x){}}
  return ch>0};
/* ---- 2. Adaptation à tous les écrans (PC, tablette, téléphone) : règles additives, rien n'est retiré ---- */
(function(){if(document.getElementById('px22_css'))return;var s=document.createElement('style');s.id='px22_css';s.textContent=
'#main,#main .card{overflow-wrap:anywhere}#main img,#main video,#main canvas{max-width:100%;height:auto}#main .card table{max-width:100%}'+
'@media(max-width:820px){#main .card{max-width:100%}#main .card:has(>table),#main .card:has(>div>table){overflow-x:auto;-webkit-overflow-scrolling:touch}#main .row,#main .g2,#main .g3{flex-wrap:wrap}}'+
'@media(max-width:700px){#main input:not([type=checkbox]):not([type=radio]),#main select,#main textarea{font-size:16px;max-width:100%}#main .card{padding-left:12px;padding-right:12px}}'+
'@media(pointer:coarse){#main button,#main .btn,nav a{min-height:40px}}'+
'@supports(padding:max(0px)){body{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}}'+
'@media(min-width:1800px){#main{max-width:1680px;margin-left:auto;margin-right:auto}}';
document.head.appendChild(s)})();
/* ---- 3. Écran « Modules ↔ tables » (Administration) ---- */
var T={d:null,sample:null,msg:'',busy:false};
function srvOk(){try{return !!window.GS&&!!GS.srvApi&&typeof window.__srvMode==='function'&&!!window.__srvMode()}catch(e){return false}}
function root(){return document.getElementById('mt_root')}
async function load(){
  var r=root();if(!r)return;
  if(!srvOk()){T.d=null;draw();return}
  try{T.d=await GS.srvApi('modules_dep','catalog');T.err=''}catch(e){T.d=null;T.err=(e&&e.message)||'Réponse du serveur indisponible.'}
  draw()}
function draw(){
  var r=root();if(!r)return;
  var h='<h3>🗄️ Modules ↔ tables de la base</h3><p class=mut>Chaque ministère/département a sa propre table dans la base GEGISS. Les données saisies dans l’application y sont recopiées automatiquement (activités, événements, plannings, programmes). Rien n’est supprimé.</p>';
  if(!srvOk())h+='<div class=warn>Mode local : les tables de la base ne sont utilisées qu’en mode serveur (PostgreSQL). Les modules fonctionnent normalement avec les données de cet appareil.</div>';
  else if(!T.d)h+='<div class=warn>'+E(T.err||'Chargement…')+'</div>';
  else{
    h+='<div style="overflow-x:auto"><table class=tb><tr><th>Module</th><th>Table</th><th>Lien</th><th>Lignes</th><th>Détail</th><th>Dernière mise à jour</th><th></th></tr>'+T.d.modules.map(function(m){
      var det=Object.keys(m.types||{}).map(function(k){return E(k)+' : '+m.types[k]}).join(' · ')||'—';
      return '<tr><td>'+E(m.icon||'')+' <b>'+E(m.label)+'</b></td><td><code>'+E(m.table)+'</code></td><td>'+(m.table_ok?(m.departement_lie?'✅ relié':'⚠️ département à créer'):'❌ table absente')+'</td><td>'+m.lignes+'</td><td><small>'+det+'</small></td><td><small>'+E(m.maj?String(m.maj).slice(0,16):'—')+'</small></td><td><button onclick="PXMT.view(\''+E(m.code)+'\')">Voir</button></td></tr>'}).join('')+'</table></div>';
    if(me&&me.sup)h+='<p><button class=pri onclick="PXMT.sync()"'+(T.busy?' disabled':'')+'>🔄 Resynchroniser toutes les données existantes</button> <small class=mut>Recopie les données déjà enregistrées vers les tables des modules (sans rien supprimer).</small></p>';
    h+=T.msg?'<div class=ok style="margin:8px 0">'+E(T.msg)+'</div>':'';
    if(T.sample){h+='<h4>'+E(T.sample.table)+' — 25 dernières lignes</h4><div style="overflow-x:auto"><table class=tb><tr><th>Type</th><th>Titre</th><th>Date</th><th>Lieu</th><th>Responsable</th><th>Montant</th><th>État</th></tr>'+(T.sample.lignes.length?T.sample.lignes.map(function(l){return '<tr><td>'+E(l.kind)+'</td><td>'+E(l.title)+'</td><td>'+E(l.event_date||'')+'</td><td>'+E(l.place||'')+'</td><td>'+E(l.responsible||'')+'</td><td>'+E(l.amount)+'</td><td>'+E(l.status||'')+'</td></tr>'}).join(''):'<tr><td colspan=7 class=mut>Aucune ligne pour le moment : elles apparaissent dès qu’une activité, un événement ou un planning est enregistré dans ce module.</td></tr>')+'</table></div>'}}
  r.innerHTML=h}
window.PXMT={view:async function(c){try{T.sample=await GS.srvApi('modules_dep','sample',undefined,'code='+encodeURIComponent(c))}catch(e){T.msg='Lecture impossible : '+((e&&e.message)||'')}draw()},
 sync:async function(){if(!confirm('Recopier toutes les données existantes vers les tables des modules ? Aucune donnée ne sera supprimée.'))return;T.busy=true;draw();try{var r=await GS.srvApi('modules_dep','resync',{});T.msg='Synchronisation terminée : '+r.lignes+' ligne(s) traitée(s).'}catch(e){T.msg='Échec : '+((e&&e.message)||'')}T.busy=false;await load()}};
function reg(){
  if(!MODS.some(function(m){return m[0]==='modtables'})){MODS.push(['modtables','Modules ↔ tables de la base']);if(Array.isArray(ALL)&&ALL.indexOf('modtables')<0)ALL.push('modtables');var gp=GR.find(function(x){return x[0]==='Administration'})||GR[GR.length-1];if(gp&&gp[1].indexOf('modtables')<0)gp[1].push('modtables');IC.modtables='🗄️'}
  var c0=window.can;if(typeof c0==='function'&&!c0.__pxmt){var w0=function(m){if(m==='modtables'){try{return !!(me&&(me.sup||me.role==='admin'))}catch(e){return false}}return c0.apply(this,arguments)};w0.__pxmt=1;Object.keys(c0).forEach(function(x){try{w0[x]=c0[x]}catch(e){}});window.can=w0}
  (window.__pxMENU||[]).forEach(function(s){if(s.id!=='administration')return;var g0=s.groups&&s.groups[0];if(g0&&g0.ls&&!g0.ls.some(function(l){return l.m==='modtables'}))g0.ls.push({id:'modtables',t:'Modules ↔ tables de la base',i:'🗄️',m:'modtables'})});
  V.modtables=function(){T.d=null;T.sample=null;T.msg='';setTimeout(load,0);return '<div class="card" id=mt_root><h3>🗄️ Modules ↔ tables de la base</h3><p class=mut>Chargement…</p></div>'}}
setTimeout(reg,1300);setTimeout(reg,4200);
})();
