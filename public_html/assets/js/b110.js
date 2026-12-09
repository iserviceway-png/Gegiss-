
/* ================= MAJ 07/12-N : alerte pastorale (Pasteur seul / Toute l'église), alerte sonore, « vu par », message au pasteur ================= */
(function(){
if(window.__pxpa)return;window.__pxpa=1;
var Eh=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})};
var sf=function(f,d){try{return f()}catch(e){return d}};
var cl=function(s,n){return String(s==null?'':s).trim().slice(0,n)};
var srvOn=function(){return sf(function(){return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi},false)};
var ICO={Hospitalisé:'🏥',Agression:'⚠️',Deuil:'🕊️'};
var fd=function(d){return String(d||'').replace('T',' ').slice(0,16)};
var P=window.PXPA2={ctx:null,nodes:[],shown:{},mine:[],tot:0,S:null,tM:0,tS:0,
 unlock:function(){try{if(!P.ctx){var A=window.AudioContext||window.webkitAudioContext;if(A)P.ctx=new A()}if(P.ctx&&P.ctx.state==='suspended')P.ctx.resume()}catch(e){}},
 stop:function(){P.nodes.forEach(function(o){try{o.stop()}catch(e){}});P.nodes=[]},
 siren:function(){P.stop();P.unlock();if(!P.ctx)return;try{var c=P.ctx,t=c.currentTime;for(var i=0;i<26;i++){var o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=i%2?660:880;g.gain.value=.16;o.connect(g);g.connect(c.destination);o.start(t+i*.45);o.stop(t+i*.45+.38);P.nodes.push(o)}}catch(e){}
  sf(function(){if(navigator.vibrate)navigator.vibrate([400,200,400,200,400,200,400])})},
 call:function(who,act,body){if(who==='m')return window.pxMbApi?window.pxMbApi(act,body):Promise.resolve({s:0,j:{}});
  return GS.srvApi('espace_membre',act,body).then(function(j){return {s:200,j:j}},function(e){return {s:0,j:{error:e&&e.message}}})},
 ring:function(a,who){var old=document.getElementById('pxpaRing');if(old)old.remove();
  var o=document.createElement('div');o.id='pxpaRing';o.className='pxsk';o.style.zIndex=100001;
  o.innerHTML='<div style="background:#fff;color:#16252f;max-width:460px;width:100%;border-radius:14px;padding:18px;border:4px solid #b3372f;text-align:center"><div style="font-size:44px">'+(ICO[a.motif]||'🆘')+'</div><h2 style="margin:4px 0;color:#b3372f">ALERTE — '+Eh(a.motif)+'</h2><p style="font-size:17px;margin:6px 0"><b>'+Eh(a.nom)+'</b> a besoin de nous.<br><small>'+(a.cible==='pasteur'?'Alerte adressée au pasteur':'Alerte envoyée à toute l’église')+' · '+Eh(fd(a.date))+'</small></p>'+
  (a.lieu?'<p style="margin:4px 0">📍 '+Eh(a.lieu)+'</p>':'')+(a.message?'<p style="white-space:pre-wrap;margin:6px 0;background:#f6f1f0;padding:8px;border-radius:8px;text-align:left">'+Eh(a.message)+'</p>':'')+
  (a.tel?'<p style="margin:6px 0"><a href="tel:'+Eh(String(a.tel).replace(/[^\d+]/g,''))+'" style="font-weight:700">📞 Appeler '+Eh(a.tel)+'</a></p>':'')+
  '<p style="margin:12px 0 0"><button class=pri style="font-size:16px;padding:10px 16px" onclick="PXPA2.ack('+(+a.id)+',\''+who+'\')">✅ J’ai vu l’alerte</button> <button onclick="PXPA2.stop()">🔇 Couper le son</button></p><small style="color:#5b6b77">En touchant « J’ai vu », l’expéditeur sait que vous êtes prévenu(e). Priez pour cette personne.</small></div>';
  document.body.appendChild(o);P.siren();
  sf(function(){if(window.Notification&&Notification.permission==='granted')new Notification('🆘 Alerte — '+a.motif,{body:a.nom+(a.lieu?' · '+a.lieu:'')})})},
 ack:function(id,who){P.stop();var o=document.getElementById('pxpaRing');if(o)o.remove();P.call(who,who==='m'?'alert_seen':'alert_staff_seen',{id:id}).then(function(){P[who==='m'?'pollM':'pollS']()})},
 pollM:function(){if(!window.pxMbApi)return;window.pxMbApi('alert_poll').then(function(r){if(r.s===401||r.s===403){P.endM();return}if(r.s!==200)return;P.mine=r.j.mes||[];P.tot=r.j.membres||0;
  (r.j.alertes||[]).forEach(function(a){if(!a.vu&&!P.shown['m'+a.id]){P.shown['m'+a.id]=1;P.ring(a,'m')}});P.paintMine()})},
 startM:function(){if(P.tM)return;P.unlock();document.addEventListener('pointerdown',P.unlock,{once:true});P.tM=setInterval(P.pollM,20000);setTimeout(P.pollM,1500);
  sf(function(){if(window.Notification&&Notification.permission==='default')Notification.requestPermission()})},
 endM:function(){clearInterval(P.tM);P.tM=0},
 pollS:function(){if(!srvOn()||typeof me==='undefined'||!me)return;GS.srvApi('espace_membre','alert_list').then(function(r){P.S=r.alertes||[];
  P.S.forEach(function(a){if(!a.vu&&!a.ferme&&!P.shown['u'+a.id]){P.shown['u'+a.id]=1;P.ring(a,'u')}});P.paintStaff()}).catch(function(){})},
 vus:function(a){var v=a.vus||[];return v.length?'👁 Vu par <b>'+v.length+'</b> : '+v.map(function(x){return Eh(x.nom)+' <small>('+Eh(fd(x.date).slice(11))+')</small>'}).join(', '):'<span style="color:#8a5a00">Personne n’a encore vu l’alerte.</span>'},
 card:function(a,mine){return '<div style="border:1px solid #e0c9c5;border-left:5px solid '+(a.ferme?'#8a9aa5':'#b3372f')+';border-radius:8px;padding:8px 10px;margin:8px 0;background:#fff"><b>'+(ICO[a.motif]||'🆘')+' '+Eh(a.motif)+'</b> · <small>'+(a.cible==='pasteur'?'Pasteur seul':'Toute l’église')+' · '+Eh(fd(a.date))+(a.ferme?' · clôturée':'')+'</small>'+(mine?'':'<br><b>'+Eh(a.nom)+'</b>')+
  (a.lieu?'<br>📍 '+Eh(a.lieu):'')+(a.tel?'<br>📞 <a href="tel:'+Eh(String(a.tel).replace(/[^\d+]/g,''))+'">'+Eh(a.tel)+'</a>':'')+(a.message?'<p style="white-space:pre-wrap;margin:4px 0">'+Eh(a.message)+'</p>':'')+'<div style="margin:4px 0">'+P.vus(a)+'</div>'},
 paintMine:function(){var d=document.getElementById('pxpaMine');if(!d)return;
  d.innerHTML=P.mine.length?P.mine.map(function(a){return P.card(a,1)+(a.ferme?'':'<div class=row style="gap:6px"><input id="pxpam'+a.id+'" maxlength=300 placeholder="Message au pasteur…" style="flex:1"><button onclick="PXPA2.msg('+a.id+')">✉️ Envoyer</button><button onclick="PXPA2.close('+a.id+')">Situation réglée</button></div>')+'</div>'}).join(''):'<p class=mut>Aucune alerte envoyée récemment.</p>'},
 msg:function(id){var i=document.getElementById('pxpam'+id),t=cl(i&&i.value,1500);if(!t)return;window.pxMbApi('alert_msg',{id:id,message:t}).then(function(r){if(r.s===201){i.value='';i.placeholder='✅ Message envoyé au pasteur';}else{try{alert((r.j&&r.j.error)||'Envoi impossible.')}catch(e){}}})},
 close:function(id){if(!confirm('Marquer cette situation comme réglée ? L’alerte ne sonnera plus.'))return;window.pxMbApi('alert_close',{id:id}).then(function(){P.pollM()})},
 open:function(){P.startM();var o=document.createElement('div');o.className='pxsk';o.id='pxasov';
  o.innerHTML='<div style="background:#fff;color:#16252f;max-width:540px;width:100%;border-radius:12px;padding:16px;max-height:92vh;overflow:auto"><div class=row><h3 style="margin:0">🆘 Assistance pastorale</h3><button onclick="this.closest(\'.pxsk\').remove()">✕</button></div>'+
  '<p class=mut style="margin:4px 0 8px">En cas de difficulté ou de danger, prévenez le pasteur seul ou toute votre église : l’alerte sonne sur le téléphone des membres en ligne.</p>'+
  '<label>À qui envoyer l’alerte ?</label><div class=row style="gap:14px"><label style="display:flex;gap:6px;align-items:center"><input type=radio name=pxpac value=pasteur checked> Pasteur seul</label><label style="display:flex;gap:6px;align-items:center"><input type=radio name=pxpac value=tous> Tous (toute l’église)</label></div>'+
  '<label>Motif</label><select id=pxpam0>'+['Hospitalisé','Agression','Deuil'].map(function(m){return '<option>'+m+'</option>'}).join('')+'</select>'+
  '<label>Lieu / adresse / hôpital</label><input id=pxpal maxlength=160><label>Téléphone pour être rappelé</label><input id=pxpat maxlength=40 inputmode=tel>'+
  '<label>Message (facultatif)</label><textarea id=pxpax rows=3 maxlength=1500 placeholder="Décrivez brièvement la situation…"></textarea>'+
  '<p class=err id=pxpae></p><p><button class=pri onclick="PXPA2.send()">🚨 Envoyer l’alerte</button></p><h4 style="margin:12px 0 0">Mes alertes — qui les a vues</h4><div id=pxpaMine><p class=mut>Chargement…</p></div></div>';
  document.body.appendChild(o);P.paintMine();P.pollM()},
 send:function(){var g=function(i){return document.getElementById(i)},er=function(t){g('pxpae').textContent=t},c=document.querySelector('input[name=pxpac]:checked');
  var tel=cl(g('pxpat').value,40),msg=cl(g('pxpax').value,1500);if(!c)return er('Choisissez : Pasteur seul ou Tous.');if(tel&&!/^[+\d][\d\s().-]{5,}$/.test(tel))return er('Numéro de téléphone invalide.');
  if(c.value==='tous'&&!confirm('Envoyer l’alerte à TOUTE l’église ? Elle sonnera sur le téléphone des membres en ligne.'))return;
  window.pxMbApi('alert_send',{cible:c.value,motif:g('pxpam0').value,lieu:cl(g('pxpal').value,160),tel:tel,message:msg}).then(function(r){
   if(r.s===201){g('pxpae').style.color='#1b5e20';g('pxpae').textContent='✅ Alerte envoyée. Vous verrez ici qui l’a vue.';g('pxpax').value='';P.pollM()}else er((r.j&&r.j.error)||'Envoi impossible : réessayez ou appelez directement le pasteur.')})},
 paintStaff:function(){if(typeof cur==='undefined'||cur!=='dmembres')return;var m=document.getElementById('main');if(!m)return;var b=document.getElementById('pxpaS');
  if(!b){b=document.createElement('div');b.id='pxpaS';m.insertBefore(b,m.firstChild)}var L=P.S||[];
  b.innerHTML='<div class=card style="border-left:5px solid #b3372f"><div class=row><h3 style="margin:0">🆘 Alertes pastorales</h3><button onclick="PXPA2.pollS()">↻</button></div>'+(L.length?L.map(function(a){return P.card(a,0)+'<div class=row style="gap:6px">'+(a.vu?'<small class=mut>Vous l’avez vue</small>':'<button class=pri onclick="PXPA2.ack('+a.id+',\'u\')">✅ J’ai vu</button>')+(a.ferme?'':'<button onclick="PXPA2.sclose('+a.id+')">Clôturer</button>')+'</div></div>'}).join(''):'<p class=mut>Aucune alerte récente.</p>')+'</div>'},
 sclose:function(id){if(!confirm('Clôturer cette alerte pour toute l’église ?'))return;P.call('u','alert_staff_close',{id:id}).then(function(){P.pollS()})}};
/* le bouton « Contacter mon pasteur » de l'espace membre ouvre désormais l'alerte (l'ancien formulaire reste disponible) */
sf(function(){if(window.PXMB&&!PXMB.assistOld){PXMB.assistOld=PXMB.assist;PXMB.assist=function(){P.open()}}
 var e0=window.pxMbExtra;if(typeof e0==='function'&&!e0.__pa){var w=function(){var h=e0.apply(this,arguments);P.startM();return String(h).replace('Contacter mon pasteur','🚨 Alerte / Contacter mon pasteur')};w.__pa=1;window.pxMbExtra=w}});
setInterval(function(){if(typeof me!=='undefined'&&me)P.pollS();else P.S=null},25000);setTimeout(function(){P.pollS()},7000);
setInterval(function(){if(typeof cur!=='undefined'&&cur==='dmembres'&&P.S&&!document.getElementById('pxpaS'))P.paintStaff()},1200);
/* GEGISS Pay et la cloche de notifications ne se superposent plus */
sf(function(){var s=document.createElement('style');s.textContent='#gpay_fab{bottom:16px!important;right:14px!important}#gBell{bottom:86px!important;right:14px!important}@media (max-width:600px){#gpay_fab{bottom:12px!important;right:10px!important;font-size:14px!important;padding:10px 14px!important}#gBell{bottom:76px!important;right:12px!important}}';document.head.appendChild(s)});
})();
