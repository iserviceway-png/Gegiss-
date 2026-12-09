
/* =====================================================================
   GEGISS V1.31 — Appels vocaux et vidéo dans la Messagerie (WebRTC, style WhatsApp)
   + notification du Superadmin qui peut suivre l'appel (visible par les deux participants)
   Signalisation : db.calls (synchronisé par le relais GEGISS si configuré) + copie locale 'gegiss_calls'
   ===================================================================== */
(function(){'use strict';
if(window.__v31)return;window.__v31=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const warn=(a,e)=>{try{console.warn('V1.31',a,e)}catch(x){}};
const ME=()=>{try{return me}catch(e){return null}};
const MEM=()=>{try{if(!ME()&&window._gMember){const m=(db.membres||[]).find(x=>x.id===window._gMember);if(m)return m}}catch(e){}return null};
const KEY=()=>{const m=ME();if(m)return 'u:'+m.id;const mb=MEM();return mb?'m:'+mb.id:''};
/* V1.52 : toutes les identités réseau de la personne connectée (compte + fiche membre liée) */
const MINE=k=>{if(!k)return false;if(k===KEY())return true;try{return !!(window.gNet&&window.gNet.mine(k))}catch(e){return false}};
const MYNAME=()=>{const m=ME();if(m)return m.nom;const mb=MEM();return mb?mb.nom:'Membre'};
const isSup=()=>{const m=ME();return !!(m&&m.sup)};
const uname=k=>{if(/^m:/.test(k||'')){const mb=(db.membres||[]).find(x=>'m:'+x.id===k);return mb?mb.nom:'?'}const u=(db.users||[]).find(x=>'u:'+x.id===k);return u?u.nom:'?'};
const NID=()=>'call_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const css=document.createElement('style');css.textContent=`
#v31ov{position:fixed;inset:0;z-index:100000;background:linear-gradient(160deg,#0f2a3d,#16465f);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:28px 16px;text-align:center}
#v31ov .nm{font-size:24px;font-weight:700;margin-top:8px}#v31ov .st{opacity:.85;margin-top:4px}
#v31ov video#v31rv{width:100%;max-width:640px;max-height:55vh;border-radius:14px;background:#000}
#v31ov video#v31lv{position:absolute;right:14px;top:14px;width:96px;border-radius:10px;background:#000;border:2px solid #fff}
#v31ov .bt{display:flex;gap:16px;justify-content:center;flex-wrap:wrap}
#v31ov .bt button{width:62px;height:62px;border-radius:50%;border:0;font-size:24px;cursor:pointer;background:#ffffff26;color:#fff}
#v31ov .bt button.off{background:#fff;color:#333}#v31ov .bt button.red{background:#d93025}#v31ov .bt button.grn{background:#1e9d4a}
#v31ov .av{width:96px;height:96px;border-radius:50%;background:#ffffff2b;display:flex;align-items:center;justify-content:center;font-size:42px;margin:14px auto 0}
#v31sup{position:fixed;left:8px;right:8px;top:8px;z-index:99998;background:#16465f;color:#fff;border-radius:12px;padding:10px 12px;box-shadow:0 6px 20px #0006}
.v31b{width:auto!important;padding:4px 10px!important;margin-left:6px}
`;document.head.appendChild(css);

/* ---------- stockage de signalisation ---------- */
const LSK='gegiss_calls';
const lsRead=()=>{try{return JSON.parse(localStorage.getItem(LSK)||'[]')}catch(e){return []}};
const lsWrite=a=>{try{localStorage.setItem(LSK,JSON.stringify(a.slice(-40)))}catch(e){}};
function calls(){db.calls=Array.isArray(db.calls)?db.calls:[];return db.calls}
function pull(){const mem=calls(),loc=lsRead();let ch=false;
  loc.forEach(r=>{const i=mem.findIndex(x=>x.id===r.id);if(i<0){mem.push(r);ch=true}else if((r.v||0)>(mem[i].v||0)){mem[i]=r;ch=true}});
  const loc2=lsRead();mem.forEach(r=>{const l=loc2.find(x=>x.id===r.id);if(!l||(r.v||0)>(l.v||0)){const a=lsRead();const j=a.findIndex(x=>x.id===r.id);j<0?a.push(r):a[j]=r;lsWrite(a)}});return ch}
function commit(r){r.v=(r.v||0)+1;const mem=calls();const i=mem.findIndex(x=>x.id===r.id);if(i<0)mem.push(r);else mem[i]=r;
  const a=lsRead();const j=a.findIndex(x=>x.id===r.id);j<0?a.push(r):a[j]=r;lsWrite(a);
  try{if(window.GS&&GS.cfgOn&&GS.cfgOn())GS.now()}catch(e){}}
const byId=id=>calls().find(x=>x.id===id);
function endRec(r,st){r.st=st;r.end=Date.now();if(r.links)Object.values(r.links).forEach(l=>{delete l.offer;delete l.answer});commit(r);try{save()}catch(e){}}

/* ---------- WebRTC ---------- */
const ST={cur:null,pcs:{},local:null,tone:null,tmr:null,t0:0,mute:false,cam:true};
function ice(){let s=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];try{const c=window.__callIce;if(c&&c.exp>Date.now()&&Array.isArray(c.servers)&&c.servers.length)s=c.servers.slice()}catch(e){}try{const t=db.set&&db.set.turn;if(t&&t.url)s.push({urls:t.url,username:t.user||'',credential:t.cred||''})}catch(e){}return {iceServers:s}}
const waitIce=pc=>new Promise(res=>{if(pc.iceGatheringState==='complete')return res();const t=setTimeout(res,3500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);res()}})});
async function media(video){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('Micro/caméra indisponibles sur cet appareil ou ce navigateur.');
  return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:video?{facingMode:'user'}:false})}
function mkPc(lid){const pc=new RTCPeerConnection(ice());ST.pcs[lid]=pc;
  pc.ontrack=e=>{const st=e.streams[0]||new MediaStream([e.track]);attachRemote(st,lid)};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='connected'&&lid==='p')connected();if(pc.connectionState==='connected'&&(lid==='o1'||lid==='o2'))setStatus('👁️ Vous suivez l’appel (écoute)');if((pc.connectionState==='failed')&&lid==='p')setStatus('Connexion impossible (réseau). Un serveur TURN peut être nécessaire.')};return pc}
function attachRemote(st,lid){const r=G('v31ra'),v=G('v31rv');if(lid==='p'||lid==='o1'||lid==='o2'){if(r){r.srcObject=r.srcObject&&lid!=='p'?mix(r.srcObject,st):st;r.play&&r.play().catch(()=>{})}if(v&&st.getVideoTracks().length){v.srcObject=st;v.style.display='block'}}}
function mix(a,b){const m=new MediaStream();[a,b].forEach(s=>s.getTracks().forEach(t=>m.addTrack(t)));return m}
function tone(on){try{if(!on){if(ST.tone){clearInterval(ST.tone.i);ST.tone.c.close();ST.tone=null}return}if(ST.tone)return;const c=new (window.AudioContext||window.webkitAudioContext)();
  const beep=()=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=440;g.gain.value=.08;o.connect(g);g.connect(c.destination);o.start();setTimeout(()=>{try{o.stop()}catch(e){}},700)};beep();ST.tone={c,i:setInterval(beep,2200)}}catch(e){}}

/* ---------- interface ---------- */
function setStatus(t){const s=G('v31st');if(s)s.textContent=t}
function overlay(name,kind,mode){const o=G('v31ov');if(o)o.remove();const d=document.createElement('div');d.id='v31ov';
  d.innerHTML=`${kind==='video'?'<video id=v31lv autoplay playsinline muted></video>':''}<div style="width:100%"><div class=av>${kind==='video'?'📹':'📞'}</div><div class=nm>${E(name)}</div><div class=st id=v31st>${mode==='in'?'Appel entrant…':'Appel en cours…'}</div><div class=st id=v31ob style="display:none">👁️ Le Superadmin suit cet appel</div><video id=v31rv autoplay playsinline style="display:none;margin:12px auto 0"></video><audio id=v31ra autoplay></audio></div>
  <div class=bt>${mode==='in'?`<button class=grn onclick="v31Accept()" title="Répondre">📞</button><button class=red onclick="v31Decline()" title="Refuser">📵</button>`:`<button id=v31mu onclick="v31Mute()" title="Micro">🎤</button>${kind==='video'?'<button id=v31cm onclick="v31Cam()" title="Caméra">📷</button>':''}<button class=red onclick="v31Hang()" title="Raccrocher">📵</button>`}</div>`;
  document.body.appendChild(d)}
function connected(){tone(false);ST.t0=ST.t0||Date.now();setStatus('En communication');clearInterval(ST.tmr);ST.tmr=setInterval(()=>{const s=Math.floor((Date.now()-ST.t0)/1000);setStatus('En communication — '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'))},1000)}
function cleanup(){tone(false);clearInterval(ST.tmr);Object.values(ST.pcs).forEach(p=>{try{p.close()}catch(e){}});ST.pcs={};if(ST.local){ST.local.getTracks().forEach(t=>t.stop());ST.local=null}const o=G('v31ov');if(o)o.remove();ST.cur=null;ST.t0=0;ST.mute=false;ST.cam=true;ST.obsFor=null}
window.v31Mute=function(){ST.mute=!ST.mute;if(ST.local)ST.local.getAudioTracks().forEach(t=>t.enabled=!ST.mute);const b=G('v31mu');if(b)b.classList.toggle('off',ST.mute)};
window.v31Cam=function(){ST.cam=!ST.cam;if(ST.local)ST.local.getVideoTracks().forEach(t=>t.enabled=ST.cam);const b=G('v31cm');if(b)b.classList.toggle('off',!ST.cam)};

/* ---------- appelant ---------- */
window.v31Call=async function(to,kind){
  try{if(!KEY())return;if(ST.cur)return alert('Un appel est déjà en cours.');
    if(!/^[um]:/.test(to||''))return alert('Ce contact ne peut pas recevoir d’appel sur le réseau GEGISS.');if(MINE(to))return alert('Vous ne pouvez pas vous appeler vous-même.');
    if(typeof window.v53Online==='function'&&!window.v53Online(to)){try{window.v53Unavailable(to,kind)}catch(e){}return}/* V1.53 : destinataire hors ligne */
    if(typeof RTCPeerConnection==='undefined')return alert('Ce navigateur ne permet pas les appels.');
    const rec={id:NID(),from:KEY(),fromName:MYNAME(),to,toName:uname(to),gnTo:(()=>{try{return window.gNet?window.gNet.numOfKey(to):''}catch(e){return ''}})(),gnFrom:(()=>{try{return window.gNet?window.gNet.numOfKey(KEY()):''}catch(e){return ''}})(),egl:(()=>{try{return curEgl()||''}catch(e){return ''}})(),kind,st:'ringing',ts:Date.now(),v:0,links:{}};
    ST.cur={id:rec.id,role:'caller',kind};overlay(rec.toName,kind,'out');
    try{ST.local=await media(kind==='video')}catch(e){cleanup();return alert('Micro'+(kind==='video'?' / caméra':'')+' inaccessible : '+(e.message||e))}
    if(ST.local&&G('v31lv'))G('v31lv').srcObject=ST.local;
    const pc=mkPc('p');ST.local.getTracks().forEach(t=>pc.addTrack(t,ST.local));
    await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);
    rec.links.p={a:KEY(),b:to,offer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}};
    if(!ST.cur||ST.cur.id!==rec.id){try{pc.close()}catch(e){}return}
    rec.sentAt=Date.now();commit(rec);ST.cur.sent=true;tone(true);try{log('Appel '+(kind==='video'?'vidéo':'vocal')+' : '+rec.fromName+' → '+rec.toName)}catch(e){}try{save()}catch(e){}
  }catch(e){warn('call',e);cleanup();alert('Impossible de lancer l’appel : '+(e.message||e))}};
/* ---------- appelé ---------- */
function showIncoming(r){if(ST.cur)return;ST.cur={id:r.id,role:'callee',kind:r.kind};overlay(r.fromName,r.kind,'in');tone(true);try{toast('📞','Appel entrant',r.fromName,()=>{})}catch(e){}}
window.v31Accept=async function(){const r=ST.cur&&byId(ST.cur.id);if(!r)return cleanup();
  try{tone(false);setStatus('Connexion…');overlay(r.fromName,r.kind,'out');
    ST.local=await media(r.kind==='video');if(G('v31lv'))G('v31lv').srcObject=ST.local;
    const pc=mkPc('p');await pc.setRemoteDescription(r.links.p.offer);ST.local.getTracks().forEach(t=>pc.addTrack(t,ST.local));
    await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);
    r.links.p.answer={type:pc.localDescription.type,sdp:pc.localDescription.sdp};r.st='active';r.start=Date.now();commit(r);setStatus('Connexion…')}
  catch(e){warn('accept',e);alert('Impossible de répondre : '+(e.message||e));const rr=byId(ST.cur&&ST.cur.id);if(rr)endRec(rr,'failed');cleanup()}};
window.v31Decline=function(){const r=ST.cur&&byId(ST.cur.id);if(r)endRec(r,'declined');cleanup()};
window.v31Hang=function(){const r=ST.cur&&byId(ST.cur.id);if(r&&r.st!=='ended')endRec(r,'ended');cleanup()};

/* ---------- Superadmin : notification + suivi visible ---------- */
function supBanner(r){let b=G('v31sup');if(!r){if(b)b.remove();return}if(b&&b.dataset.id===r.id)return;if(b)b.remove();
  b=document.createElement('div');b.id='v31sup';b.dataset.id=r.id;b.innerHTML=`<b>📞 Appel ${r.kind==='video'?'vidéo':'vocal'}</b> : ${E(r.fromName)} → ${E(r.toName)}<div style="margin-top:6px;display:flex;gap:8px"><button class=pri style="width:auto" onclick="v31Follow('${E(r.id)}')">👁️ Suivre cet appel</button><button style="width:auto" onclick="v31Ignore('${E(r.id)}')">Ne pas suivre</button></div><small>Les deux participants seront informés que le Superadmin suit l’appel.</small>`;document.body.appendChild(b)}
window.v31Ignore=function(id){const r=byId(id);if(r){r.supSeen=r.supSeen||{};r.supSeen[KEY()]='ignore';commit(r)}supBanner(null)};
window.v31Follow=async function(id){const r=byId(id);supBanner(null);if(!r||ST.cur)return;
  try{ST.cur={id,role:'obs',kind:r.kind};overlay(r.fromName+' ↔ '+r.toName,'audio','out');setStatus('Connexion à l’appel…');
    r.supSeen=r.supSeen||{};r.supSeen[KEY()]='follow';r.obs={key:KEY(),name:ME().nom,ts:Date.now()};
    for(const [lid,peer] of [['o1',r.from],['o2',r.to]]){const pc=mkPc(lid);pc.addTransceiver('audio',{direction:'recvonly'});if(r.kind==='video')pc.addTransceiver('video',{direction:'recvonly'});
      await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);r.links[lid]={a:KEY(),b:peer,offer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}}}
    commit(r);try{log('Le Superadmin suit un appel : '+r.fromName+' ↔ '+r.toName)}catch(e){}}
  catch(e){warn('follow',e);alert('Impossible de suivre l’appel : '+(e.message||e));cleanup()}};

/* ---------- boucle de suivi ---------- */
let busy=false;
async function poll(){if(busy||!KEY()||typeof db==='undefined')return;busy=true;try{
  pull();const me0=KEY(),now=Date.now();const L=calls().filter(r=>now-r.ts<10*60*1000);
  /* appel entrant */
  const inc=L.find(r=>MINE(r.to)&&r.from!==me0&&r.st==='ringing'&&now-r.ts<45000);if(inc&&!inc.ack){inc.ack=Date.now();inc.ackBy=me0;commit(inc)}/* V1.53 : accusé de sonnerie */if(inc&&!ST.cur)showIncoming(inc);
  /* état de l'appel courant */
  if(ST.cur){const r=byId(ST.cur.id);
    if(!r){if(!(ST.cur.role==='caller'&&!ST.cur.sent))cleanup()} /* V1.52 : l'appelant prépare encore l'offre */
    else if(['ended','declined','failed','missed'].includes(r.st)){const msg={declined:'Appel refusé',missed:'Sans réponse',failed:'Appel échoué',ended:'Appel terminé'}[r.st];if(ST.cur.role==='caller'&&r.st!=='ended')try{toast('📞',msg,r.toName,()=>{})}catch(e){}cleanup()}
    /* V1.52 : appel décroché sur un autre appareil de la même personne */
    else if(ST.cur.role==='callee'&&r.st==='active'&&!ST.pcs.p){cleanup()}
    else{
      if(ST.cur.role==='caller'){const pc=ST.pcs.p,l=r.links.p;if(pc&&l&&l.answer&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(l.answer);r.st=r.st==='ringing'?'active':r.st}
        if(r.st==='ringing'&&!r.ack&&ST.cur.sent&&now-(r.sentAt||r.ts)>20000){r.reason='unreachable';endRec(r,'missed');cleanup();try{window.v53Unavailable&&window.v53Unavailable(r.to,r.kind,r)}catch(e){}}/* V1.53 : aucun appareil n'a sonné */
        else if(r.st==='ringing'&&r.ack)setStatus('Appel en cours… ça sonne chez le destinataire');
        if(r.st==='ringing'&&now-r.ts>45000){endRec(r,'missed');cleanup()}}
      if(ST.cur.role==='obs'){for(const lid of ['o1','o2']){const pc=ST.pcs[lid],l=r.links[lid];if(pc&&l&&l.answer&&pc.signalingState==='have-local-offer')await pc.setRemoteDescription(l.answer)}}
      /* participants : répondre automatiquement au Superadmin qui suit l'appel */
      if(ST.cur.role==='caller'||ST.cur.role==='callee'){
        ['o1','o2'].forEach(async lid=>{const l=r.links[lid];if(l&&MINE(l.b)&&l.offer&&!l.answer&&!ST.pcs[lid]&&ST.local){try{const pc=mkPc(lid);await pc.setRemoteDescription(l.offer);ST.local.getTracks().forEach(t=>pc.addTrack(t,ST.local));await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);l.answer={type:pc.localDescription.type,sdp:pc.localDescription.sdp};commit(r)}catch(e){warn('obs-answer',e)}}});
        const ob=G('v31ob');if(ob&&r.obs)ob.style.display='block'}}
  }
  /* Superadmin : notification d'un appel en cours (hors participants) */
  if(isSup()&&!ST.cur){const c=L.find(r=>['ringing','active'].includes(r.st)&&!MINE(r.from)&&!MINE(r.to)&&!(r.supSeen&&r.supSeen[me0])&&now-r.ts<120000);supBanner(c||null)}else if(G('v31sup')&&ST.cur)supBanner(null);
}catch(e){warn('poll',e)}busy=false}
setInterval(poll,1000);
window.addEventListener('storage',e=>{if(e.key===LSK)poll()});

/* ---------- boutons dans la Messagerie ---------- */
function addButtons(){return;/* V1.53 : anciens boutons supprimés */try{const k=window._chatSel;if(!k||!ME())return;const h=document.querySelector('#chatHost .cth');if(!h||h.querySelector('.v31b')&&h.dataset.k===k)return;
  h.querySelectorAll('.v31b').forEach(x=>x.remove());h.dataset.k=k;
  const mk=(t,fn,title)=>{const b=document.createElement('button');b.type='button';b.className='v31b';b.textContent=t;b.title=title;b.onclick=fn;return b};
  const w=document.createElement('span');w.style.cssText='margin-left:auto;display:flex';w.appendChild(mk('📞',()=>v31Call(k,'audio'),'Appel vocal'));w.appendChild(mk('📹',()=>v31Call(k,'video'),'Appel vidéo'));w.className='v31b';h.appendChild(w)}catch(e){}}
setInterval(addButtons,500);

/* ---------- journal des appels dans la Messagerie ---------- */
(function(){const o=V.contact;if(typeof o!=='function')return;
  V.contact=function(){const r=o.apply(this,arguments);try{if(typeof r!=='string'||!ME())return r;const k=KEY();
    const L=calls().filter(c=>c.from===k||c.to===k).sort((a,b)=>b.ts-a.ts).slice(0,8);if(!L.length)return r;
    const lab=c=>{const out=c.from===k;const who=out?c.toName:c.fromName;const s={ended:'terminé',declined:'refusé',missed:'sans réponse',failed:'échoué',active:'en cours',ringing:'sonnerie'}[c.st]||c.st;const dur=c.start&&c.end?Math.round((c.end-c.start)/1000):0;
      return `<div class=ev>${c.kind==='video'?'📹':'📞'} ${out?'Appel sortant':'Appel entrant'} — <b>${E(who)}</b> <small class=mut>${new Date(c.ts).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})} · ${s}${dur?' · '+Math.floor(dur/60)+' min '+dur%60+' s':''}</small></div>`};
    return r+`<div class=card><h3>📞 Journal des appels</h3>${L.map(lab).join('')}</div>`}catch(e){warn('journal',e)}return r}})();

/* ---------- Paramètres : serveur TURN (appels à travers certains réseaux) ---------- */
(function(){const o=V.params;if(typeof o!=='function')return;
  V.params=function(){const r=o.apply(this,arguments);try{const m=ME();if(typeof r!=='string'||!m||m.role!=='admin')return r;const t=(db.set&&db.set.turn)||{};
    return r+`<div class=card id=v31turn><h3>📞 Appels — serveur de relais (TURN)</h3><p class=mut>Facultatif. Les appels fonctionnent directement entre deux appareils sur la plupart des réseaux. Pour les réseaux mobiles stricts, renseignez un serveur TURN.</p><div id=v31srv class=mut style="margin:6px 0"></div><label>Adresse (ex. turn:exemple.org:3478)</label><input id=v31tu value="${E(t.url||'')}"><label>Utilisateur</label><input id=v31tn value="${E(t.user||'')}"><label>Mot de passe</label><input id=v31tc type=password value="${E(t.cred||'')}"><div class=row style="margin-top:8px"><button class=pri type=button onclick="v31TurnSave()">Enregistrer</button></div></div>`}catch(e){warn('turn',e)}return r}})();
window.v31TurnSave=function(){const m=ME();if(!m||m.role!=='admin')return;const u=(G('v31tu').value||'').trim();if(u&&!/^(turns?|stuns?):[\w.\-:\[\]]+(\?transport=(udp|tcp))?$/i.test(u))return alert('Adresse invalide (turn:hôte:port).');
  db.set=db.set||{};db.set.turn=u?{url:u,user:G('v31tn').value.trim().slice(0,80),cred:G('v31tc').value.slice(0,120)}:null;save();alert('✅ Enregistré.')};
window.GEGISS_V31=1;
})();

