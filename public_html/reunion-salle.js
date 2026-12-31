(function(){
'use strict';
var API='api/reunion.php', $=function(i){return document.getElementById(i)};
var S={token:'',me:null,ice:[],mic:false,hand:false,stream:null,track:null,people:[],pcs:{},timer:null,mod:false,seenHands:{},muted:false,busy:false};
window.__ru=S;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function toast(t,ms){var e=$('toast');e.textContent=t;e.classList.remove('hidden');clearTimeout(toast._t);toast._t=setTimeout(function(){e.classList.add('hidden')},ms||3500)}
function api(a,body){return fetch(API+'?a='+a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{}),cache:'no-store'}).then(function(r){return r.json().catch(function(){return {ok:false,error:'Réponse invalide du serveur.'}})}).catch(function(){return {ok:false,error:'Réseau indisponible.',net:true}})}
function beep(){try{var C=window.AudioContext||window.webkitAudioContext,c=new C(),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(c.destination);o.start();setTimeout(function(){o.stop();c.close()},220)}catch(e){}}

/* ── Entrée par code ── */
var qc=(new URLSearchParams(location.search).get('code')||'').toUpperCase();if(qc)$('code').value=qc;
$('code').addEventListener('input',function(){var v=this.value.toUpperCase().replace(/[^A-Z0-9-]/g,'');this.value=v});
$('code').addEventListener('keydown',function(e){if(e.key==='Enter')join()});
$('bJoin').addEventListener('click',join);
function join(){
  var code=$('code').value.trim().toUpperCase();$('eJoin').textContent='';
  if(!/^REU-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)){$('eJoin').textContent='Code Erronée, Contactez Le secrétariat de votre Église.';return}
  $('bJoin').disabled=true;
  api('join',{code:code}).then(function(r){
    $('bJoin').disabled=false;
    if(!r.ok){$('eJoin').textContent=r.net?'Réseau indisponible. Réessayez.':(r.error||'Code Erronée, Contactez Le secrétariat de votre Église.');return}
    S.token=r.token;S.me=r.me;S.ice=r.ice||[];S.mod=r.me.role==='moderateur';S.sec=r.me.role==='secretaire';
    $('vJoin').classList.add('hidden');$('vRoom').classList.remove('hidden');
    $('rTitle').textContent=r.session.titre;$('sub').textContent=(r.session.date?'Séance du '+r.session.date+' · ':'')+'Vous êtes identifié(e) dans la salle.';
    $('rMe').textContent=r.me.nom+(r.me.poste?' — '+r.me.poste:'');
    if(S.mod)$('modBox').classList.remove('hidden');
    try{history.replaceState(null,'',location.pathname)}catch(e){}
    getMic().then(function(){poll();S.timer=setInterval(poll,1300)});
  });
}
function getMic(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('rHint').textContent='Micro indisponible sur cet appareil : vous pouvez écouter et demander la parole.';$('bMic').disabled=true;return Promise.resolve()}
  return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(function(st){S.stream=st;S.track=st.getAudioTracks()[0];S.track.enabled=false;$('rHint').textContent='Votre micro est coupé. Appuyez sur « Micro » pour parler.'}).catch(function(){$('rHint').textContent='Micro non autorisé : vous pouvez écouter et demander la parole. Autorisez le micro dans le navigateur pour parler.';$('bMic').disabled=true})
}

/* ── Boutons ── */
$('bMic').addEventListener('click',function(){
  if(S.muted){toast('Le modérateur a coupé les micros. Demandez la parole.');return}
  setMic(!S.mic);
});
function setMic(on){S.mic=!!on&&!!S.track;if(S.track)S.track.enabled=S.mic;$('bMic').textContent='🎙️ Micro : '+(S.mic?'ouvert':'coupé');$('bMic').className='btn'+(S.mic?' ok':'')}
$('bHand').addEventListener('click',function(){S.hand=!S.hand;$('bHand').textContent=S.hand?'✋ Baisser la main':'✋ Demander la parole';api('hand',{token:S.token,on:S.hand}).then(function(r){if(r.ok&&S.hand)toast('Le modérateur a été prévenu.')})});
$('bLeave').addEventListener('click',leave);
function leave(){clearInterval(S.timer);Object.keys(S.pcs).forEach(closePc);if(S.stream)S.stream.getTracks().forEach(function(t){t.stop()});api('leave',{token:S.token}).then(function(){location.reload()})}
window.addEventListener('pagehide',function(){if(S.token&&navigator.sendBeacon){try{navigator.sendBeacon(API+'?a=leave',new Blob([JSON.stringify({token:S.token})],{type:'application/json'}))}catch(e){}}});
$('bMuteAll').addEventListener('click',function(){api('mod',{token:S.token,op:'muteall'})});
$('bUnmuteAll').addEventListener('click',function(){api('mod',{token:S.token,op:'unmuteall'})});
$('bEnd').addEventListener('click',function(){if(this.dataset.s==='1'){api('mod',{token:S.token,op:'end'});return}this.dataset.s='1';this.textContent='Confirmer la fin de la réunion';var b=this;setTimeout(function(){b.dataset.s='';b.textContent='Terminer la réunion'},5000)});
$('bRep').addEventListener('click',function(){
  var b=$('repBox');if(!b.classList.contains('hidden')){b.classList.add('hidden');return}
  api('report',{token:S.token}).then(function(r){
    if(!r.ok){toast(r.error||'Indisponible');return}
    b.classList.remove('hidden');
    $('repRead').innerHTML='<b>Compte rendu</b><pre class="rep">'+esc(r.report||'Pas encore rédigé.')+'</pre><p></p><b>Communiqué</b><pre class="rep">'+esc(r.communique||'Aucun communiqué pour le moment.')+'</pre>';
    if(r.editable){$('repEdit').classList.remove('hidden');$('repT').value=r.report||'';$('comT').value=r.communique||''}
  });
});
$('bRepSave').addEventListener('click',function(){api('report_set_mod',{token:S.token,report:$('repT').value,communique:$('comT').value}).then(function(r){toast(r.ok?'Enregistré.':(r.error||'Échec'));if(r.ok)$('bRep').click(),$('bRep').click()})});

/* ── Interrogation régulière (présence, mains levées, signaux) ── */
function poll(){
  if(S.busy)return;S.busy=true;
  api('poll',{token:S.token,mic:S.mic}).then(function(r){
    S.busy=false;
    if(!r.ok){
      if(r.net){$('rNet').textContent='Reconnexion…';return}
      clearInterval(S.timer);toast(r.error||'Connexion perdue.',8000);setTimeout(function(){location.reload()},4000);return
    }
    $('rNet').textContent='En ligne';
    if(r.ended){clearInterval(S.timer);Object.keys(S.pcs).forEach(closePc);toast('La réunion est terminée.',8000);$('bMic').disabled=true;$('bHand').disabled=true;return}
    S.people=r.people;$('rCount').textContent=r.online;
    var me=r.me||{};
    if(me.muted&&!S.muted){S.muted=true;setMic(false);toast('Le modérateur a coupé votre micro.')}
    if(!me.muted&&S.muted){S.muted=false;toast('Vous pouvez ouvrir votre micro.')}
    if(me.floor&&!S.floorShown){S.floorShown=true;toast('Vous avez la parole.')}if(!me.floor)S.floorShown=false;
    if(S.hand&&!me.hand){S.hand=false;$('bHand').textContent='✋ Demander la parole'}
    render();
    if(S.mod)notifyHands();
    handleSignals(r.signals||[]);syncPeers();
  });
}
function notifyHands(){
  var cur={};S.people.forEach(function(p){if(p.hand){cur[p.id]=1;if(!S.seenHands[p.id]){toast('✋ '+p.nom+' demande la parole',5000);beep()}}});S.seenHands=cur;
  var hs=S.people.filter(function(p){return p.hand}).sort(function(a,b){return a.hand_at-b.hand_at});
  $('hands').innerHTML=hs.length?hs.map(function(p,i){return '<div class="pp"><div class="n"><b>'+(i+1)+'. '+esc(p.nom)+'</b><small>'+esc(p.poste)+'</small></div><button class="btn sm gold" data-op="floor" data-id="'+p.id+'">Donner la parole</button><button class="btn sm line" data-op="lower" data-id="'+p.id+'">Refuser</button></div>'}).join(''):'Aucune demande de parole.';
}
$('hands').addEventListener('click',function(e){var b=e.target.closest('button[data-op]');if(b)api('mod',{token:S.token,op:b.dataset.op,target:+b.dataset.id}).then(poll)});
$('list').addEventListener('click',function(e){var b=e.target.closest('button[data-op]');if(b)api('mod',{token:S.token,op:b.dataset.op,target:+b.dataset.id}).then(poll)});
function render(){
  var arr=S.people.slice().sort(function(a,b){return (b.online-a.online)||((a.role==='moderateur'?0:1)-(b.role==='moderateur'?0:1))||a.nom.localeCompare(b.nom)});
  $('list').innerHTML=arr.map(function(p){
    var t='';if(p.role==='moderateur')t+='<span class="tag mod">Modérateur</span> ';if(p.role==='secretaire')t+='<span class="tag mod" style="background:#6b4e12">Secrétaire de séance</span> ';if(p.floor)t+='<span class="tag floor">Parole</span> ';if(p.hand)t+='<span class="tag hand">✋ Main levée</span> ';if(p.online&&p.mic)t+='<span class="tag mic">🎙️ Micro</span> ';if(p.muted&&p.online)t+='<span class="tag mute">Coupé</span> ';
    var m=S.mod&&p.role!=='moderateur'&&p.online?'<button class="btn sm line" data-op="'+(p.muted?'unmute':'mute')+'" data-id="'+p.id+'">'+(p.muted?'Autoriser':'Couper')+'</button>':'';
    return '<div class="pp'+(p.online?'':' off')+'"><span class="dot'+(p.online?' on':'')+'"></span><div class="n"><b>'+esc(p.nom)+(p.id===S.me.id?' (vous)':'')+'</b><small>'+esc(p.poste)+(p.online?'':' · absent(e)')+'</small></div><div>'+t+'</div>'+m+'</div>'
  }).join('')||'<span class="note">Personne pour le moment.</span>';
}

/* ── Audio en direct (WebRTC, maillage) ── */
function mkPc(pid){
  var pc=new RTCPeerConnection({iceServers:S.ice});S.pcs[pid]={pc:pc,q:[],remote:false};
  if(S.track)pc.addTrack(S.track,S.stream);else try{pc.addTransceiver('audio',{direction:'recvonly'})}catch(e){}
  pc.onicecandidate=function(e){if(e.candidate)api('signal',{token:S.token,to:pid,data:{c:e.candidate}})};
  pc.ontrack=function(e){var a=document.getElementById('au'+pid);if(!a){a=document.createElement('audio');a.id='au'+pid;a.autoplay=true;a.setAttribute('playsinline','');$('audios').appendChild(a)}a.srcObject=e.streams[0]||new MediaStream([e.track]);var p=a.play();if(p&&p.catch)p.catch(function(){toast('Touchez l\'écran pour activer le son.')})};
  pc.onconnectionstatechange=function(){if(pc.connectionState==='failed'){closePc(pid)}};
  return S.pcs[pid];
}
function closePc(pid){var o=S.pcs[pid];if(!o)return;try{o.pc.close()}catch(e){}delete S.pcs[pid];var a=document.getElementById('au'+pid);if(a)a.remove()}
function syncPeers(){
  if(!window.RTCPeerConnection)return;
  var on={};S.people.forEach(function(p){if(p.online&&p.id!==S.me.id){on[p.id]=1;if(S.me.id<p.id){if(S.pcs[p.id]&&S.pcs[p.id].jt!==p.joined)closePc(p.id);if(!S.pcs[p.id])offerTo(p.id,p.joined)}}});
  Object.keys(S.pcs).forEach(function(k){if(!on[k])closePc(k)});
}
function offerTo(pid,jt){
  var o=mkPc(pid);o.jt=jt;
  o.pc.createOffer().then(function(d){return o.pc.setLocalDescription(d)}).then(function(){api('signal',{token:S.token,to:pid,data:{d:o.pc.localDescription}})}).catch(function(){closePc(pid)});
}
function handleSignals(list){
  list.forEach(function(s){
    var pid=s.from,dt=s.data||{};
    if(dt.d&&dt.d.type==='offer'){
      closePc(pid);var o=mkPc(pid);
      o.pc.setRemoteDescription(dt.d).then(function(){o.remote=true;return flush(o)}).then(function(){return o.pc.createAnswer()}).then(function(a){return o.pc.setLocalDescription(a)}).then(function(){api('signal',{token:S.token,to:pid,data:{d:o.pc.localDescription}})}).catch(function(){closePc(pid)});
    }else if(dt.d&&dt.d.type==='answer'){
      var o2=S.pcs[pid];if(o2)o2.pc.setRemoteDescription(dt.d).then(function(){o2.remote=true;return flush(o2)}).catch(function(){});
    }else if(dt.c){
      var o3=S.pcs[pid];if(!o3)return;if(o3.remote)o3.pc.addIceCandidate(dt.c).catch(function(){});else o3.q.push(dt.c)
    }
  });
}
function flush(o){var q=o.q.splice(0);return Promise.all(q.map(function(c){return o.pc.addIceCandidate(c).catch(function(){})}))}
})();
