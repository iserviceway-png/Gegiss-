
/* ================= MAJ 05/12 : mesures disciplinaires — aucune charge pour un membre censuré ou radié ================= */
(function(){
if(window.__px18)return;window.__px18=1;
var nz=function(s){return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
var KEY=/^(resp|responsable|chef|dirigeant|dirige|moniteur|directeur|directrice|monitrice|president|vice|secretaire|tresorier|diacre|diaconesse|ancien|predicateur|orateur|officiant|animateur|titulaire|chantre|musicien|pianiste|organiste|chorist|charge|fonction|assure|lecteur|interprete|presentateur|intervenant|leader|coordinat|conducteur|choeur)[a-z0-9]*$/;
var X1=['nom','membre','personne'],X2=['nom','membre','choriste'];
var ROOTS=[['depts'],['acts'],['minperso'],['depEv'],['devAct'],['anciens',X1],['comite',X1],['affect',X1],['chor'],['visitesPast'],['passations',X1],['users',['nom']],
 ['ecole','classes'],['chorale','choristes',X2],['chorale','list'],['gcultes','events'],['gcultes','prog'],['gcultes','resp',X1],['gcultes','esMon',X1],['gcultes','pres',X1],['gcultes','musique',X1],['gcultes','groupes'],['gcultes','repet'],['gcultes','logist'],['gcultes','suivi']];
var LAB={depts:'Département',acts:'Activité',minperso:'Ministère',depEv:'Département',devAct:'Développement',anciens:'Anciennat',comite:'Comité d’église',affect:'Affectation',chor:'Chorale',visitesPast:'Visites pastorales',passations:'Passation de service',users:'Compte de gestion','ecole.classes':'École du Sabbat','chorale.choristes':'Chorale (choriste)','chorale.list':'Chorale','gcultes.events':'Service du culte','gcultes.prog':'Programme du culte','gcultes.resp':'Responsables du culte','gcultes.esMon':'École du Sabbat (culte)','gcultes.pres':'Culte','gcultes.musique':'Musique du culte','gcultes.groupes':'Groupe du culte','gcultes.repet':'Répétition','gcultes.logist':'Logistique du culte','gcultes.suivi':'Suivi du culte'};
var SEEN={},VAL={},IDS={},ready=false,lastAct=0,busy=false;
var SPL=/[,;\/\n]+|\s+et\s+/;
function sanc(){var o={};try{own(db.membres||[]).forEach(function(m){if(!m||!m.nom)return;var z=nz(m.statut||'');var s=/^cens/.test(z)?'Censuré':/^radi/.test(z)?'Radié':'';if(s){var k=nz(m.nom);if(k)o[k]={nom:m.nom,statut:s}}})}catch(e){}return o}
function srvOn(){try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi}catch(e){return false}}
function nodeOf(p){var n=db;for(var i=0;i<p.length&&n;i++)n=n[p[i]];return(n&&typeof n==='object')?n:null}
/* parcours : cb(valeur, parent, clé, ctx) pour chaque texte placé dans un champ de fonction */
function walk(v,par,k,c,cb){
  if(v==null)return;
  if(typeof v==='string'){if(c.inC)cb(v,par,k,c);return}
  if(typeof v!=='object'||c.d>7)return;
  var arr=Array.isArray(v),rid=c.rid;
  if(!arr&&rid==null&&v.id!=null)rid=String(v.id);
  var ks=arr?v:Object.keys(v);
  for(var i=0;i<ks.length;i++){
    var key=arr?i:ks[i],val=arr?v[i]:v[ks[i]];
    var c2={root:c.root,rid:rid,path:c.path,inC:c.inC,extra:c.extra,d:c.d+1,arr:c.arr,rec:c.rec};
    if(arr){c2.arr=v;c2.rec=val}
    else{var kn=nz(ks[i]).replace(/ /g,'');if(KEY.test(kn)||c.extra.indexOf(ks[i])>=0)c2.inC=true;c2.path=c.path+'.'+ks[i];if(!arr&&c.rec==null)c2.rec=v}
    walk(val,v,key,c2,cb)}
}
function each(cb){
  ROOTS.forEach(function(r){var root=r[0]===undefined?'':null;var p=[],ex=[];r.forEach(function(x){if(Array.isArray(x))ex=x;else p.push(x)});var n=nodeOf(p);if(!n)return;
    walk(n,null,'',{root:p.join('.'),rid:null,path:'',inC:false,extra:ex,d:0,arr:null,rec:null},cb)})}
function sigOf(c,part){return c.root+'|'+(c.rid||'')+'|'+c.path+'|'+nz(part)}
function absorb(){
  try{
    each(function(v,par,k,c){v.split(SPL).forEach(function(p){if(nz(p))SEEN[sigOf(c,p)]=1});VAL[c.root+'|'+(c.rid||'')+'|'+c.path]=v});
    ROOTS.forEach(function(r){var p=r.filter(function(x){return !Array.isArray(x)}),n=nodeOf(p);if(n&&Array.isArray(n))n.forEach(function(x){if(x&&x.id!=null)IDS[p.join('.')+'|'+x.id]=1})});
    ready=true}catch(e){try{console.warn('px18 absorb',e)}catch(x){}}}
function chargeTxt(c,par){var lab=LAB[c.root]||c.root,rec=c.rec||{},nm=rec.nom||rec.titre||rec.theme||rec.intitule||'';var f=c.path.split('.').pop();return lab+(nm&&nm!==f?' « '+String(nm).slice(0,40)+' »':'')+' — '+f}
/* hits : charges confiées à un nom sous sanction */
function hits(onlyNew){
  var S=sanc(),H=[];if(!Object.keys(S).length)return H;
  each(function(v,par,k,c){
    v.split(SPL).forEach(function(p){var n=nz(p),s=S[n];if(!s)return;var sg=sigOf(c,p);if(onlyNew&&SEEN[sg])return;
      H.push({n:n,nom:s.nom,statut:s.statut,part:p,val:v,par:par,key:k,c:c,sig:sg,charge:chargeTxt(c,par),root:c.root,fresh:!(c.rid&&IDS[c.root+'|'+c.rid])})})});
  return H}
function revert(h){
  try{
    var c=h.c,rec=c.rec,arr=c.arr;
    var ident=(c.extra.indexOf(String(h.key))>=0);
    if(ident&&h.fresh&&arr&&rec&&arr.indexOf(rec)>=0){arr.splice(arr.indexOf(rec),1);return}
    if(Array.isArray(h.par)){if(h.fresh||true){var i=h.par.indexOf(h.val);if(i>=0)h.par.splice(i,1)}return}
    var old=VAL[c.root+'|'+(c.rid||'')+'|'+c.path];
    var rest=h.val.split(SPL).filter(function(p){return nz(p)&&nz(p)!==h.n});
    if(rest.length===h.val.split(SPL).filter(function(p){return nz(p)}).length)return;
    var nv=rest.join(', ');
    if(!nv&&old&&nz(old)!==h.n)nv=old;
    h.par[h.key]=nv}catch(e){try{console.warn('px18 revert',e)}catch(x){}}}
function who(){return(me&&(me.nom||me.login))||'un utilisateur'}
function eg(){return(db.eg&&db.eg.nom)||(me&&me.eglise)||''}
function report(h,insist){
  var T=['🚫 Rapport de sécurité — charge refusée à un membre sous mesure disciplinaire',
   '« '+who()+' »'+(me&&me.role?' ('+me.role+')':'')+' a '+(insist?'insisté pour':'tenté de')+' confier la charge « '+h.charge+' » à « '+h.nom+' », '+(h.statut==='Radié'?'radié(e)':'censuré(e)')+' de l’église'+(eg()?' '+eg():'')+'.',
   'Un membre sous censure ou radiation n’a droit à aucune fonction ni charge : l’enregistrement a été REFUSÉ'+(me&&!me.sup&&me.role!=='admin'&&me.role!=='admin_limite'?' et le compte « '+who()+' » a été BLOQUÉ. Seul l’administrateur ou le superadmin peut le débloquer (menu Utilisateurs).':'.')];
  var msg=T[1]+'\n'+T[2];
  try{
    var ts=Date.now();db.contact=db.contact||[];
    db.contact.push({id:'sx'+ts,egl:eg(),pers:who(),sujet:T[0],msg:msg,date:today(),ts:ts,par:'Système',to:'admin'});
    db.chat=db.chat||[];
    (db.users||[]).filter(function(u){return u&&(u.role==='secretaire'||u.role==='admin'||u.role==='admin_limite'||u.sup)&&(!eg()||!u.eglise||nz(u.eglise)===nz(eg())||u.sup)}).forEach(function(u,i){
      db.chat.push({id:'sx'+ts+'_'+i+'_'+(u.id||i),ts:ts+i,date:today(),r:0,egl:eg(),from:'u:sys',to:'u:'+u.id,by:'Gegiss',txt:'🚫 '+T[0].replace('🚫 ','')+'\n'+msg})})
  }catch(e){}
  try{log('Charge refusée (sanction disciplinaire) : '+h.nom+' — '+h.charge+(insist?' — insistance, compte bloqué':''))}catch(e){}}
function srvTry(h,insist){
  if(!srvOn())return null;
  return GS.srvApi('auth','sanction_attempt',{name:h.nom,statut:h.statut,charge:String(h.charge).slice(0,150),module:h.root,insist:!!insist}).catch(function(){return null})}
function block(h){
  if(typeof me==='undefined'||!me)return;
  var admin=!!(me&&(me.sup||me.role==='admin'||me.role==='admin_limite'));
  if(admin){try{alert('ℹ️ Rapport envoyé. En tant qu’administrateur vous n’êtes pas bloqué(e), mais l’attribution reste interdite.')}catch(e){}return}
  if(srvOn()){var p=srvTry(h,true);
    try{alert('🚫 Votre compte est bloqué : vous avez insisté pour confier une charge à un membre sous mesure disciplinaire.\nUn rapport a été envoyé à l’administrateur, au superadmin et au secrétariat de l’église.')}catch(e){}
    if(p&&p.then)p.then(function(){var oc=window.confirm;window.confirm=function(){return true};try{out()}catch(e){location.reload()}finally{window.confirm=oc}});
    else{try{out()}catch(e){location.reload()}}
    return}
  me.blocked=true;try{save()}catch(e){}
  try{alert('🚫 Votre compte est bloqué : vous avez insisté pour confier une charge à un membre sous mesure disciplinaire.\nUn rapport a été envoyé à l’administrateur, au superadmin et au secrétariat de l’église.')}catch(e){}
  try{out()}catch(e){location.reload()}}
window.__pxSancTry=window.__pxSancTry||{};
function process(){
  if(busy||typeof me==='undefined'||!me||typeof db==='undefined'||!db||!ready)return;
  var H=hits(true);if(!H.length){absorb();return}
  busy=true;
  try{
    var seen={},stop=null;
    H.forEach(function(h){revert(h)});
    H.forEach(function(h){
      var t=window.__pxSancTry,n=h.n;if(seen[n])return;seen[n]=1;
      t[n]=(t[n]||0)+1;
      var insist=t[n]>=2,st=h.statut==='Radié'?'radiation':'censure';
      var base='⛔ « '+h.nom+' » est sous '+st+' : il/elle n’a droit à AUCUNE fonction ni charge.\nCharge demandée : '+h.charge+'.\nL’attribution a été ANNULÉE.';
      if(!insist){srvTry(h,false);try{insist=confirm(base+'\n\nVoulez-vous quand même l’enregistrer ?\n(OK = insister : votre compte sera bloqué et un rapport partira à l’administrateur, au superadmin et au secrétariat.  Annuler = renoncer.)')}catch(e){}}
      else{try{alert(base+'\n\nVous avez déjà été averti(e) pour ce nom.')}catch(e){}}
      if(insist){report(h,true);stop=h}else{try{log('Charge refusée (sanction disciplinaire) : '+h.nom+' — '+h.charge)}catch(e){}}
    });
    absorb();
    if(stop)setTimeout(function(){block(stop)},50);
  }finally{busy=false}}
window.pxSancCheck=process;window.__px18s=function(){return{ready:ready,busy:busy,seen:Object.keys(SEEN).length,last:Date.now()-lastAct}};
window.pxSancExist=function(){try{var o=[];hits(false).forEach(function(h){o.push({nom:h.nom,statut:h.statut,charge:h.charge})});return o}catch(e){return[]}};
window.pxSancIs=function(nom){try{return sanc()[nz(nom)]||null}catch(e){return null}};
/* gestes de l'utilisateur : seuls ses enregistrements sont contrôlés (les données reçues d'un autre appareil sont simplement mémorisées) */
['click','keydown','change','submit','touchstart'].forEach(function(ev){document.addEventListener(ev,function(){lastAct=Date.now()},true)});
function hook(){try{var dv=window.DataVault;if(dv&&typeof dv.beforeSave==='function'&&!dv.beforeSave.__px18){var o=dv.beforeSave;var w=function(){try{if(Date.now()-lastAct<2500)process();else if(ready){absorb()}}catch(e){}return o.apply(this,arguments)};w.__px18=1;dv.beforeSave=w}}catch(e){}}
hook();setTimeout(hook,1500);setTimeout(hook,5000);
setInterval(function(){try{if(typeof me!=='undefined'&&me&&typeof db!=='undefined'&&db&&Date.now()-lastAct>3000)absorb()}catch(e){}},4000);
setTimeout(function(){try{if(typeof me!=='undefined'&&me&&typeof db!=='undefined'&&db)absorb()}catch(e){}},2500);
var __px18w=setInterval(function(){try{if(ready){clearInterval(__px18w);return}if(typeof me!=='undefined'&&me&&typeof db!=='undefined'&&db&&db.membres)absorb()}catch(e){}},400);
/* interpellation dès le choix du nom dans un champ de fonction */
document.addEventListener('change',function(e){
  try{var el=e.target;if(!el||!/^(SELECT|INPUT)$/.test(el.tagName))return;var id=nz((el.id||el.name||'').replace(/^f_/,'')).replace(/ /g,'');if(!KEY.test(id)&&!/^(nom|membre|personne|choriste)$/.test(id))return;
    if(/^(nom|membre|personne|choriste)$/.test(id)&&!/^(f_)?(nom|membre|personne|choriste)$/.test(el.id||''))return;
    var s=sanc()[nz(el.value)];if(!s)return;
    var st=s.statut==='Radié'?'radiation':'censure';
    toast('⛔','Mesure disciplinaire','« '+s.nom+' » est sous '+st+' : aucune fonction ni charge ne peut lui être confiée.')}catch(x){}},true);
})();
