
/* ================= MAJ 04/12-J (suite) : alertes d'accès, assistance pastorale / rappels des membres, demandes des membres ================= */
(function(){
if(window.__px14)return;window.__px14=1;
var Eh=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})};
var sf=function(f,d){try{return f()}catch(e){try{console.warn('px14',e)}catch(x){}return d}};
var srvOn=function(){return sf(function(){return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi},false)};
var isSupU=function(){return !!(typeof me!=='undefined'&&me&&me.sup)};
var isAdmU=function(){return !!(typeof me!=='undefined'&&me&&(me.role==='admin'||me.role==='admin_limite'))};
var cl=function(s,n){return String(s==null?'':s).trim().slice(0,n)};

/* ---------- 1. 3 tentatives d'accès non autorisées : session bloquée côté SERVEUR + rapport ---------- */
window.pxViol=function(m){
  if(typeof me==='undefined'||!me||isSupU()||isAdmU())return;
  if(!srvOn()){/* mode local : au 3e refus, rapport dans la messagerie de l'administrateur */
    sf(function(){if((me.strikes||0)>=3&&db&&Array.isArray(db.contact)){db.contact.push({id:'v'+Date.now(),egl:(db.eg&&db.eg.nom)||'',pers:me.nom||me.login,sujet:'🚫 Compte bloqué : 3 tentatives d’accès non autorisées',msg:'Le compte « '+(me.nom||me.login)+' » a été bloqué après 3 tentatives d’accès à un espace non attribué (dernier : '+cl(m,40)+'). Seul l’administrateur ou le superadmin peut le débloquer (menu Utilisateurs).',date:new Date().toISOString().slice(0,10),ts:Date.now(),par:'Système',to:'admin'})}});return}
  GS.srvApi('auth','violation',{module:cl(m,40)}).then(function(r){
    if(r&&r.blocked&&typeof me!=='undefined'&&me){
      try{alert('🚫 Votre session est bloquée après 3 tentatives d’accès à un espace non attribué.\nLe rapport a été envoyé à votre administrateur et au superadmin : seuls eux peuvent vous débloquer.')}catch(e){}
      var oc=window.confirm;window.confirm=function(){return true};try{out()}catch(e){location.reload()}finally{window.confirm=oc}
    }}).catch(function(){});
};

/* ---------- 2. Alertes pour l'administrateur / le superadmin / le secrétariat ---------- */
var ALS='',closedKey='';
function banner(r){
  var b=document.getElementById('pxal');
  var n=(r.bloques||[]).length+(r.pastoral||0)+(r.demandes||0);
  var key=JSON.stringify([(r.bloques||[]).map(function(x){return x.user_id}),r.pastoral,r.demandes]);
  if(!n){if(b)b.remove();return}
  if(key===closedKey)return;
  if(!b){b=document.createElement('div');b.id='pxal';document.body.appendChild(b)}
  var h='<div class=pxalh><b>🔔 À traiter</b><button type=button onclick="PXAL.close()" title="Masquer">✕</button></div>';
  (r.bloques||[]).forEach(function(x){h+='<div class=pxali><span>🚫 <b>'+Eh(x.nom||x.login)+'</b>'+(x.eglise?' ('+Eh(x.eglise)+')':'')+' bloqué : '+Eh(x.motif)+'</span><button type=button onclick="PXAL.unblock('+(+x.user_id)+')">Débloquer</button></div>'});
  if(r.pastoral)h+='<div class=pxali><span>🆘 <b>'+r.pastoral+'</b> demande(s) d’assistance pastorale</span><button type=button onclick="go(\'dmembres\')">Ouvrir</button></div>';
  if(r.demandes)h+='<div class=pxali><span>📨 <b>'+r.demandes+'</b> demande(s) de membre(s)</span><button type=button onclick="go(\'dmembres\')">Ouvrir</button></div>';
  b.innerHTML=h;ALS=key;
}
window.PXAL={close:function(){closedKey=ALS;var b=document.getElementById('pxal');if(b)b.remove()},
 unblock:function(id){if(!confirm('Débloquer ce compte ?'))return;GS.srvApi('auth','policy_unblock',{user_id:id}).then(function(){closedKey='';PXAL.poll();try{alert('✅ Compte débloqué : l’utilisateur peut se reconnecter.')}catch(e){}}).catch(function(e){try{alert('Déblocage impossible : '+(e&&e.message||e))}catch(x){}})},
 poll:function(){if(!srvOn()||typeof me==='undefined'||!me)return;if(!(isSupU()||isAdmU()||sf(function(){return can('users')||can('membres')},false)))return;GS.srvApi('auth','alerts',{}).then(banner).catch(function(){})}};
setInterval(function(){if(typeof me!=='undefined'&&me)PXAL.poll();else{var b=document.getElementById('pxal');if(b)b.remove();closedKey=''}},45000);
setTimeout(function(){PXAL.poll()},6000);

/* ---------- 3. Écran du personnel : Demandes des membres (traitement + réponse) ---------- */
var DM={f:'nouvelle',L:[]};
var ST={nouvelle:'Nouvelle',en_cours:'En cours',traitee:'Traitée',refusee:'Refusée'};
var KD={attestation:'Attestation',certificat:'Certificat',visite:'Visite',priere:'Prière',transfert:'Transfert',autre:'Autre',pastoral:'🆘 Assistance pastorale'};
function dmRender(){
  var m=document.getElementById('main');if(!m||(typeof cur!=='undefined'&&cur!=='dmembres'))return;
  var L=DM.L.filter(function(x){return DM.f==='toutes'||x.statut===DM.f||(DM.f==='nouvelle'&&x.statut==='en_cours')});
  var nb=DM.L.filter(function(x){return x.statut==='nouvelle'||x.statut==='en_cours'}).length;
  m.innerHTML='<div class=card><div class=row><h3 style="margin:0">📨 Demandes des membres'+(nb?' <span class=tag style="background:#b3372f;color:#fff">'+nb+' à traiter</span>':'')+'</h3><span><button class="'+(DM.f==='nouvelle'?'pri':'')+'" onclick="PXDM.f(\'nouvelle\')">À traiter</button> <button class="'+(DM.f==='toutes'?'pri':'')+'" onclick="PXDM.f(\'toutes\')">Toutes</button> <button onclick="PXDM.load()">↻</button></span></div><p class=mut style="margin:6px 0 0">Les demandes envoyées depuis l’espace membre (assistance pastorale en tête). Le membre est prévenu dès que vous répondez.</p></div>'+
  (L.length?L.map(function(x){var u=x.type==='pastoral'&&x.statut==='nouvelle';return '<div class=card style="'+(u?'border-left:5px solid #b3372f':'')+'"><div class=row><b>'+Eh(KD[x.type]||x.type)+' — '+Eh(x.objet)+'</b><span class=tag>'+Eh(ST[x.statut]||x.statut)+'</span></div><small class=mut>'+Eh(x.membre)+' · '+Eh(String(x.date||'').slice(0,16))+'</small><p style="white-space:pre-wrap;margin:6px 0">'+Eh(x.message)+'</p>'+(x.reponse?'<p style="background:#f2f6f9;padding:6px 8px;border-radius:6px;margin:4px 0"><small class=mut>Réponse :</small><br>'+Eh(x.reponse)+'</p>':'')+
   '<div class=row><select id=dms'+x.id+'>'+Object.keys(ST).map(function(k){return '<option value='+k+(k===(x.statut==='nouvelle'?'en_cours':x.statut)?' selected':'')+'>'+ST[k]+'</option>'}).join('')+'</select><input id=dmr'+x.id+' placeholder="Réponse au membre (facultatif)" maxlength=500 value="" style="flex:1"><button class=pri onclick="PXDM.save('+x.id+','+x.church_id+')">Enregistrer</button></div></div>'}).join(''):'<div class=card><p class=mut style="margin:0">Aucune demande'+(DM.f==='nouvelle'?' à traiter':'')+'.</p></div>');
}
window.PXDM={f:function(v){DM.f=v;dmRender()},
 load:function(){if(!srvOn()){var m=document.getElementById('main');if(m)m.innerHTML='<div class=card><h3>📨 Demandes des membres</h3><p class=mut>Cet écran lit les demandes envoyées depuis l’espace membre du serveur. Connectez-vous en mode serveur pour les voir.</p></div>';return}
  GS.srvApi('espace_membre','requests').then(function(r){DM.L=r.demandes||[];dmRender()}).catch(function(e){var m=document.getElementById('main');if(m)m.innerHTML='<div class=card><p class=err>Chargement impossible : '+Eh(e&&e.message||e)+'</p></div>'})},
 save:function(id,cid){var st=document.getElementById('dms'+id).value,rs=cl((document.getElementById('dmr'+id)||{}).value,500);
  GS.srvApi('espace_membre','request_update',{id:id,church_id:cid,status:st,response:rs}).then(function(){PXDM.load();PXAL.poll()}).catch(function(e){try{alert('Enregistrement impossible : '+(e&&e.message||e))}catch(x){}})}};
sf(function(){
 var acc=function(){return isSupU()||isAdmU()||sf(function(){return can('membres')},false)};
 if(!MODS.some(function(m){return m[0]==='dmembres'})){MODS.push(['dmembres','Demandes des membres']);if(Array.isArray(ALL)&&ALL.indexOf('dmembres')<0)ALL.push('dmembres');var g=GR.find(function(x){return x[0]==='Église'});if(g&&g[1].indexOf('dmembres')<0)g[1].push('dmembres');IC.dmembres='📨'}
 var c0=window.can;if(typeof c0==='function'&&!c0.__pxdm){var w0=function(m){if(m==='dmembres'){try{return !!(me&&acc())}catch(e){return false}}return c0.apply(this,arguments)};w0.__pxdm=1;Object.keys(c0).forEach(function(x){try{w0[x]=c0[x]}catch(e){}});window.can=w0}
 V.dmembres=function(){setTimeout(function(){PXDM.load()},30);return '<div class=card><p class=mut>Chargement…</p></div>'};
 (window.__pxMENU||[]).forEach(function(s){if(s.id!=='secretariat')return;var g=s.groups&&s.groups[0];if(g&&g.ls&&!g.ls.some(function(l){return l.m==='dmembres'}))g.ls.push({id:'dmembres',t:'Demandes des membres',i:'📨',m:'dmembres'})});
},0);

/* ---------- 4. Espace membre (serveur) : assistance pastorale, rappels, demandes traitées ---------- */
var REM='gegiss_rappels_on',SEEN='gegiss_rappels_vus';
function remOn(){return sf(function(){return localStorage.getItem(REM)==='1'},false)}
function evTs(e){var d=new Date(e.date+'T'+(/^\d{1,2}[:h]\d{2}/.test(e.heure||'')?e.heure.replace('h',':').padStart(5,'0'):'08:00')+':00');return d.getTime()}
function remCheck(L){if(!remOn()||!L||!L.length)return;var seen=sf(function(){return JSON.parse(localStorage.getItem(SEEN)||'[]')},[]),now=Date.now(),ch=false;
  L.forEach(function(e){var t=evTs(e),k=e.date+'|'+e.titre;if(isNaN(t)||t<now||t-now>36*36e5||seen.indexOf(k)>=0)return;seen.push(k);ch=true;
   var txt=(e.titre||'Activité')+' — '+e.date.split('-').reverse().join('/')+(e.heure?' à '+e.heure:'')+(e.lieu?' · '+e.lieu:'');
   if(window.Notification&&Notification.permission==='granted'){try{new Notification('🔔 Rappel GEGISS',{body:txt})}catch(x){}}
   var t0=document.createElement('div');t0.className='pxtoast';t0.textContent='🔔 Rappel : '+txt;document.body.appendChild(t0);setTimeout(function(){t0.remove()},12000)});
  if(ch)sf(function(){localStorage.setItem(SEEN,JSON.stringify(seen.slice(-100)))})}
window.PXMB={ev:[],rm:{actif:false,email:''},
 mail:function(on){var e=cl((document.getElementById('pxrmail')||{}).value||PXMB.rm.email,150);window.pxMbApi('reminder_set',{active:on,email:e}).then(function(r){if(r.s===200){PXMB.rm={actif:!!r.j.actif,email:r.j.email||e};PXMB.paint()}else{try{alert((r.j&&r.j.error)||'Enregistrement impossible.')}catch(x){}}})},
 assist:function(){var o=document.createElement('div');o.className='pxsk';o.id='pxasov';
  o.innerHTML='<div style="background:#fff;color:#16252f;max-width:520px;width:100%;border-radius:12px;padding:16px;max-height:92vh;overflow:auto"><div class=row><h3 style="margin:0">🆘 Assistance pastorale</h3><button onclick="this.closest(\'.pxsk\').remove()">✕</button></div><p class=mut>Votre demande est transmise au pasteur et aux responsables autorisés. Elle reste confidentielle.</p><label>Type de demande</label><select id=pxat>'+['Prière urgente','Visite pastorale','Cas de maladie','Deuil','Hospitalisation','Difficulté familiale','Autre'].map(function(t){return '<option>'+t+'</option>'}).join('')+'</select><label>Niveau d’urgence</label><select id=pxau><option>Urgente</option><option>Très urgente (aujourd’hui)</option><option>Normale</option></select><label>Téléphone pour être rappelé</label><input id=pxap maxlength=30 inputmode=tel><label>Lieu / adresse / hôpital</label><input id=pxal2 maxlength=120><label>Message</label><textarea id=pxam rows=4 maxlength=1500 placeholder="Décrivez brièvement la situation…"></textarea><p class=err id=pxae></p><p><button class=pri onclick="PXMB.send()">📨 Envoyer au pasteur</button></p></div>';
  document.body.appendChild(o)},
 send:function(){var g=function(i){return document.getElementById(i)},er=function(t){g('pxae').textContent=t},tel=cl(g('pxap').value,30),msg=cl(g('pxam').value,1500);
  if(!msg&&!tel)return er('Indiquez un message ou un numéro pour être rappelé.');if(tel&&!/^[+\d][\d\s().-]{5,}$/.test(tel))return er('Numéro de téléphone invalide.');
  var tp=g('pxat').value,ur=g('pxau').value;
  window.pxMbApi('request',{kind:'pastoral',subject:'🆘 Assistance pastorale — '+tp+' ('+ur+')',message:(tel?'Téléphone : '+tel+'\n':'')+(g('pxal2').value.trim()?'Lieu : '+cl(g('pxal2').value,120)+'\n':'')+msg}).then(function(r){
   if(r.s===201){var o=g('pxasov');if(o)o.remove();window.pxMbHome('✅ Votre demande d’assistance a été transmise au pasteur.')}else er((r.j&&r.j.error)||'Envoi impossible : réessayez ou appelez directement le pasteur.')})},
 toggle:function(){if(remOn()){sf(function(){localStorage.setItem(REM,'0')});PXMB.paint();return}
  sf(function(){localStorage.setItem(REM,'1')});if(window.Notification&&Notification.permission==='default'){try{Notification.requestPermission().then(function(){PXMB.paint();remCheck(PXMB.ev)})}catch(e){}}PXMB.paint();remCheck(PXMB.ev)},
 test:function(){if(window.Notification&&Notification.permission==='granted'){try{new Notification('🔔 Test de rappel',{body:'Les rappels fonctionnent sur cet appareil.'})}catch(e){}}var t0=document.createElement('div');t0.className='pxtoast';t0.textContent='🔔 Les rappels fonctionnent sur cet appareil.';document.body.appendChild(t0);setTimeout(function(){t0.remove()},6000)},
 load:function(){if(!window.pxMbApi)return;window.pxMbApi('programme').then(function(r){var d=document.getElementById('pxrem');if(!d)return;if(r.s!==200){d.innerHTML='<p class=mut>Programme indisponible pour le moment.</p>';return}PXMB.ev=r.j.evenements||[];PXMB.prog=r.j.programme||{};PXMB.paint();remCheck(PXMB.ev);window.pxMbApi('reminder_get').then(function(q){if(q.s===200){PXMB.rm={actif:!!q.j.actif,email:q.j.email||''};PXMB.paint()}})})},
 paint:function(){var d=document.getElementById('pxrem');if(!d)return;var p=PXMB.prog||{},L=PXMB.ev||[];
  d.innerHTML=(p.contenu?'<h4 style="margin:6px 0 2px">Programme de la semaine</h4><p style="white-space:pre-wrap;margin:0 0 8px">'+Eh(p.contenu)+'</p>':'')+(L.length?'<h4 style="margin:6px 0 2px">À venir</h4>'+L.slice(0,8).map(function(e){return '<div class=pxli2>📅 <b>'+Eh(e.titre)+'</b> — '+Eh(e.date.split('-').reverse().join('/'))+(e.heure?' à '+Eh(e.heure):'')+(e.lieu?' · '+Eh(e.lieu):'')+'</div>'}).join(''):'<p class=mut>Aucune activité à venir pour le moment.</p>')+
  '<div style="margin:10px 0 0;padding:8px;border:1px dashed #b8c4cc;border-radius:8px"><b>📧 Rappels par e-mail</b> <small class=mut>(même téléphone fermé)</small><br>'+(PXMB.rm.actif?'<small>Actifs : '+Eh(PXMB.rm.email)+'</small> <button onclick="PXMB.mail(false)">Désactiver</button>':'<input id=pxrmail type=email maxlength=150 placeholder="votre@email.com" value="'+Eh(PXMB.rm.email)+'" style="max-width:240px"> <button class=pri onclick="PXMB.mail(true)">Activer</button>')+'</div>'+'<p style="margin:10px 0 0"><button class="'+(remOn()?'':'pri')+'" onclick="PXMB.toggle()">'+(remOn()?'🔕 Désactiver les rappels':'🔔 Activer mes rappels')+'</button> <button onclick="PXMB.test()">Tester</button></p><small class=mut>'+(remOn()?'Rappels actifs sur cet appareil : vous êtes prévenu dans les 36 h qui précèdent chaque activité.':'Activez les rappels pour être prévenu avant chaque programme de l’église.')+'</small>'}};
window.pxMbExtra=function(d){setTimeout(function(){PXMB.load()},60);
  return '<div class=card style="border-left:5px solid #b3372f"><h3 style="margin:0 0 6px">🆘 Assistance pastorale</h3><p class=mut style="margin:0 0 8px">Besoin de prière, d’une visite, maladie, deuil… Écrivez directement à votre pasteur.</p><button class=pri onclick="PXMB.assist()">Contacter mon pasteur</button></div>'+
  '<div class=card><h3 style="margin:0 0 6px">🔔 Mes rappels</h3><div id=pxrem><p class=mut>Chargement du programme…</p></div></div>'};

var CSS='.pxsk{position:fixed;inset:0;background:#000a;z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px}#pxal{position:fixed;right:12px;top:64px;z-index:9500;background:#fff;color:#16252f;border:2px solid #b3372f;border-radius:12px;max-width:380px;width:calc(100% - 24px);box-shadow:0 6px 24px #0004;padding:8px 10px}#pxal .pxalh{display:flex;justify-content:space-between;align-items:center}#pxal .pxali{display:flex;gap:8px;justify-content:space-between;align-items:center;padding:6px 0;border-top:1px solid #e3e8ec;font-size:13px}.pxtoast{position:fixed;left:50%;transform:translateX(-50%);top:14px;z-index:100000;background:#12324a;color:#fff;padding:10px 16px;border-radius:10px;max-width:90%}.pxli2{padding:3px 0;font-size:14px}';
sf(function(){var s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)});
setInterval(function(){if(remOn()&&PXMB.ev&&PXMB.ev.length)remCheck(PXMB.ev)},600000);
})();
