/* GEGISS · Espace membre — couche serveur commune aux deux pages (espace-membre-pro.html et espace-membre-v3.html).
   Aucune donnée n'est inventée ni modifiable ici : tout vient du serveur de l'église (api/espace_membre.php, membre_chat.php, paiements.php).
   Sections : connexion membre · notifications + demandes au secrétariat · reçus Dîmes et Offrandes · assistance pastorale · rappels · attributions. */
(function(){
'use strict';
if(window.GMSRV)return;
var G=window.GMSRV={D:{},ev:{}},MT=null,ready=false;
function lg(k){try{return localStorage.getItem(k)}catch(e){return null}}
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){}return null}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function $(i){return document.getElementById(i)}
G.esc=E;
G.msgOff='Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système.';
MT=ss('gmx_tok');
/* dans l'application : réutilise la session du membre déjà connecté (pas de second login) */
if(!MT){try{if(window.parent&&window.parent!==window&&window.parent.__mbTok){var pt=window.parent.__mbTok();if(pt){MT=pt;ss('gmx_tok',pt)}}}catch(e){}}

/* ── configuration identique à l'application (b095) ── */
function cfg(){var o={};try{o=JSON.parse(lg('egl_api')||'{}')}catch(e){}var C=window.GEGISS_CFG||{},base=String(o.base||C.apiBase||'').trim();
  if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}
  return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
G.req=function(file,act,o){o=o||{};var c=cfg();if(!c.base)return Promise.resolve({s:0,j:{error:'Serveur non configuré.'}});
  var h={'Authorization':'Bearer '+c.token};if(MT)h['X-Member-Token']=MT;
  var q={method:o.body?'POST':'GET',headers:h};if(o.body){h['Content-Type']='application/json';q.body=JSON.stringify(o.body)}
  return fetch(c.base+file+'?a='+act+(o.qs?'&'+o.qs:''),q).then(function(r){return r.json().catch(function(){return{}}).then(function(j){
      if(r.status===401&&MT&&act!=='login'&&act!=='me'&&/session/i.test(String((j&&j.error)||''))){var tk=MT;G.req('espace_membre.php','me').then(function(q){if(q.s===401&&MT===tk){MT=null;ss('gmx_tok',null);ready=false;gate()}})}
      return{s:r.status,j:j||{}}})}).catch(function(){return{s:0,j:{error:'Serveur injoignable.'}}})};
function em(act,o){return G.req('espace_membre.php',act,o)}
G.on=function(n,f){(G.ev[n]=G.ev[n]||[]).push(f)};
function fire(n,a){(G.ev[n]||[]).forEach(function(f){try{f(a)}catch(e){}})}

/* ── messages non bloquants ── */
G.toast=function(t){var x=document.createElement('div');x.className='gmx-toast gmx';x.textContent=t;document.body.appendChild(x);setTimeout(function(){x.remove()},3600)};
function toast(t){try{G.toast(t)}catch(e){}}
function err(r,def){return (r&&r.j&&r.j.error)||def||'Opération refusée par le serveur.'}

/* ── fenêtres ── */
function modal(html,cls){var o=document.createElement('div');o.className='gmx-ov gmx';o.innerHTML='<div class="gmx-box '+(cls||'')+'">'+html+'</div>';
  o.addEventListener('mousedown',function(e){if(e.target===o)close()});function close(){o.remove();document.body.classList.remove('gmx-printing')}o._close=close;document.body.appendChild(o);return o}
G.modal=modal;

/* ── connexion du membre ── */
var gateEl=null;
function gate(msg){
  if(gateEl){var e=gateEl.querySelector('.gmx-err');if(e&&msg){e.textContent=msg;e.style.display='block'}return}
  gateEl=document.createElement('div');gateEl.className='gmx-gate gmx';
  gateEl.innerHTML='<div class="gmx-box"><h3 style="font-size:1.25rem">⛪ Espace membre</h3><p class="gmx-sub">Connectez-vous avec votre téléphone et votre code personnel à 6 chiffres (remis par le secrétariat). Vos informations viennent du serveur de votre église.</p>'+
    '<div class="gmx-form"><div><label>Votre église</label><select id="gmxCh"><option value="">Chargement…</option></select></div>'+
    '<div><label>Téléphone</label><input id="gmxTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="+243 8X XXX XXXX"></div>'+
    '<div><label>Code personnel (6 chiffres)</label><input id="gmxCode" type="password" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••"></div>'+
    '<button class="gmx-btn blk" id="gmxGo" type="button">Se connecter</button><div class="gmx-err" style="display:'+(msg?'block':'none')+'">'+E(msg||'')+'</div></div></div>';
  document.body.appendChild(gateEl);
  var sel=$('gmxCh');
  em('churches').then(function(r){var L=(r.j&&r.j.eglises)||[];if(r.s!==200||!L.length){sel.innerHTML='<option value="">'+E(r.s===0?'Serveur injoignable':'Aucune église disponible')+'</option>';return}
    sel.innerHTML=L.length>1?'<option value="">— Choisissez —</option>':'';sel.innerHTML+=L.map(function(c){return'<option value="'+E(c.id)+'">'+E(c.nom)+'</option>'}).join('');var p=lg('gmx_ch');if(p)sel.value=p});
  function go(){var ch=sel.value,tel=$('gmxTel').value.trim(),code=$('gmxCode').value.trim(),eb=gateEl.querySelector('.gmx-err');
    if(!ch||tel.length<6||!/^\d{6}$/.test(code)){eb.textContent='Choisissez votre église, saisissez votre téléphone et le code à 6 chiffres.';eb.style.display='block';return}
    $('gmxGo').disabled=true;eb.style.display='none';
    em('login',{body:{church_id:+ch,tel:tel,code:code}}).then(function(r){$('gmxGo').disabled=false;
      if(r.s===200&&r.j.token){MT=r.j.token;ss('gmx_tok',MT);try{localStorage.setItem('gmx_ch',ch)}catch(e){}gateEl.remove();gateEl=null;startData()}
      else{eb.textContent=err(r,'Connexion impossible.');eb.style.display='block'}})}
  $('gmxGo').onclick=go;$('gmxCode').onkeydown=function(e){if(e.key==='Enter')go()};
}
G.logout=function(){try{if(window.parent&&window.parent!==window&&typeof window.parent.ggEmQuit==='function'){MT=null;ss('gmx_tok',null);window.parent.ggEmQuit();return}}catch(e){}MT=null;ss('gmx_tok',null);ready=false;G.D={};location.reload()};

/* ── données ── */
function startData(){
  return Promise.all([em('me'),em('notifs'),em('taches')]).then(function(a){
    var me=a[0];
    if(me.s!==200){if(me.s===401||me.s===403){MT=null;ss('gmx_tok',null);gate(me.s===403?err(me,'Compte désactivé.'):'')}else toast(err(me,'Impossible de charger votre espace.'));return}
    G.D.me=me.j;G.D.notifs=a[1].s===200?a[1].j:{notifications:[],non_lues:0};G.D.taches=a[2].s===200?(a[2].j.taches||[]):[];
    ready=true;fire('ready',G.D);fire('badge',G.D.notifs.non_lues||0);timers()})}
G.start=function(cb){if(cb)G.on('ready',cb);if(MT)startData();else gate()};
G.refresh=function(){return startData().then(function(){fire('data',G.D)})};
var tm=0;function timers(){if(tm)return;tm=setInterval(function(){if(document.hidden||!ready)return;em('notifs').then(function(r){if(r.s===200){var o=(G.D.notifs&&G.D.notifs.non_lues)||0;G.D.notifs=r.j;fire('badge',r.j.non_lues||0);if((r.j.non_lues||0)>o)toast('🔔 Nouvelle notification');fire('notifs',r.j)}})},45000);
  setInterval(remCheck,60000);setTimeout(remCheck,4000)}

/* ── libellés ── */
var KINDS=[['attestation','Attestation de membre'],['certificat','Certificat'],['visite','Demande de visite'],['priere','Demande de prière'],['transfert','Demande de transfert'],['autre','Autre demande']];
function kindL(k){for(var i=0;i<KINDS.length;i++)if(KINDS[i][0]===k)return KINDS[i][1];return k==='pastoral'?'🆘 Assistance pastorale':k||'Demande'}
function stL(s){s=String(s||'').toLowerCase();if(/trait|termin|clos|valid|accept/.test(s))return['Traitée','ok'];if(/refus|rejet/.test(s))return['Refusée','bad'];if(/cours|revue|attente/.test(s))return['En cours','warn'];return['Envoyée','warn']}
function fdt(s){s=String(s||'');if(!s)return'';if(/^\d{4}-\d{2}-\d{2}$/.test(s))return fd(s);var d=new Date(s.replace(' ','T')+(/[zZ]|[+-]\d\d:?\d\d$/.test(s)?'':'Z'));return isNaN(d)?s:d.toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'})+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
function fd(s){s=String(s||'').slice(0,10);var a=s.split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:s}
function money(o){var k=Object.keys(o||{});if(!k.length)return'—';return k.map(function(d){return Number(o[d]).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+d}).join(' · ')}

/* ── panneaux ── */
var P={};
G.mount=function(name,el){if(!el)return;el.classList.add('gmx');el._gmx=name;var f=P[name];if(!f)return;if(!ready){el.innerHTML='<div class="gmx-card"><div class="gmx-empty">Chargement…</div></div>';return}f(el)};
G.mountAll=function(root){(root||document).querySelectorAll('[data-gmx]').forEach(function(el){G.mount(el.getAttribute('data-gmx'),el)})};
G.on('data',function(){G.mountAll()});

/* 1. Notifications + demande au secrétariat */
function nd(el,mode){
  var N=(G.D.notifs&&G.D.notifs.notifications)||[],R=(G.D.me&&G.D.me.demandes)||[],nl=(G.D.notifs&&G.D.notifs.non_lues)||0;
  var h='';if(mode!=='d')h+='<div class="gmx-card"><h3>🔔 Mes notifications <span class="gmx-sp"></span>'+(nl?'<span class="gmx-pill warn">'+nl+' non lue'+(nl>1?'s':'')+'</span> <button class="gmx-btn sec sm" data-g="readall">Tout marquer comme lu</button>':'')+'</h3>';
  if(mode!=='d')h+=N.length?N.slice(0,40).map(function(n){return'<div class="gmx-li'+(n.lu===false?' gmx-unread':'')+'" data-nid="'+E(n.id)+'"><div class="gmx-ic">'+(n.type==='demande'?'📨':'🔔')+'</div><div class="gmx-m"><b>'+E(n.titre||'Notification')+'</b><span>'+E(n.message||'')+'</span><span>'+E(fdt(n.date||n.created_at))+(n.src?' · '+E(n.src):'')+'</span></div></div>'}).join(''):'<div class="gmx-empty">Aucune notification pour le moment.</div>';
  if(mode!=='d')h+='</div>';
  if(mode!=='n')h+='<div class="gmx-card"><h3>✉️ Envoyer une demande au secrétariat de l’église</h3><p class="gmx-sub">Votre demande est transmise au secrétariat de votre église. La réponse apparaît ici et dans vos notifications.</p>'+
    '<div class="gmx-form"><div><label>Type de demande</label><select data-f="kind">'+KINDS.map(function(k){return'<option value="'+k[0]+'">'+E(k[1])+'</option>'}).join('')+'</select></div>'+
    '<div><label>Objet</label><input data-f="subject" maxlength="150" placeholder="Ex. : Attestation de membre pour un dossier"></div>'+
    '<div><label>Détails</label><textarea data-f="message" maxlength="2000" placeholder="Précisez votre demande…"></textarea></div>'+
    '<button class="gmx-btn" data-g="send">Transmettre au secrétariat</button></div></div>';
  if(mode!=='n')h+='<div class="gmx-card"><h3>📍 Suivi de mes demandes</h3>'+(R.length?R.map(function(r){var s=stL(r.statut);return'<div class="gmx-li"><div class="gmx-ic">📄</div><div class="gmx-m"><b>'+E(r.objet||kindL(r.type))+' <span class="gmx-pill '+s[1]+'">'+s[0]+'</span></b><span>'+E(kindL(r.type))+' · '+E(fdt(r.date))+'</span>'+(r.message?'<span>'+E(r.message)+'</span>':'')+(r.reponse?'<span style="color:var(--gmx-ok,#1b6b4a);font-weight:700">Réponse du secrétariat : '+E(r.reponse)+'</span>':'')+'</div></div>'}).join(''):'<div class="gmx-empty">Aucune demande envoyée.</div>')+'</div>';
  el.innerHTML=h;
  el.querySelectorAll('[data-nid]').forEach(function(x){x.style.cursor='pointer';x.onclick=function(){em('notif_read',{body:{id:+x.getAttribute('data-nid')}}).then(function(){G.refresh()})}});
  var ra=el.querySelector('[data-g=readall]');if(ra)ra.onclick=function(){em('notif_read',{body:{all:true}}).then(function(){G.refresh()})};
  var sb=el.querySelector('[data-g=send]');if(sb)sb.onclick=function(){var b=this,k=el.querySelector('[data-f=kind]').value,s=el.querySelector('[data-f=subject]').value.trim(),m=el.querySelector('[data-f=message]').value.trim();
    if(s.length<3){toast('Indiquez l’objet de votre demande (3 lettres minimum).');return}b.disabled=true;
    em('request',{body:{kind:k,subject:s,message:m}}).then(function(r){b.disabled=false;if(r.s===201||r.s===200){toast('✅ Demande transmise au secrétariat de l’église.');G.refresh()}else toast(err(r))})}}
P.notifs=function(el){nd(el,'n')};P.demande=function(el){nd(el,'d')};P.nd=function(el){nd(el,'all')};

/* 2. Reçus Dîmes et Offrandes */
P.recus=function(el){
  var L=(G.D.me&&G.D.me.recus)||[],F=((G.D.me&&G.D.me.finances)||{}).lignes||[];
  var h='<div class="gmx-card"><h3>🧾 Mes reçus Dîmes et Offrandes</h3>';
  h+=L.length?'<div class="gmx-wrap"><table class="gmx-tbl"><tr><th>N°</th><th>Période</th><th>Total</th><th></th></tr>'+L.map(function(r,i){return'<tr><td>'+E(r.no)+'</td><td>'+E(fd(r.from))+' → '+E(fd(r.to))+'</td><td>'+E(money(r.tot))+'</td><td><button class="gmx-btn sec sm" data-rc="'+i+'">Voir / imprimer</button></td></tr>'}).join('')+'</table></div>':'<div class="gmx-empty">Aucun reçu envoyé par le trésorier pour le moment.</div>';
  h+='</div>';
  var by={};F.forEach(function(x){var k=x.dev||'?';by[k]=by[k]||{'Dîme':0,'Offrande':0,'Autre':0,'École du Sabbat':0};by[k][x.n]=(by[k][x.n]||0)+(+x.v||0)});
  var ks=Object.keys(by);
  h+='<div class="gmx-card"><h3>💰 Mes contributions enregistrées <span class="gmx-sp"></span><span class="gmx-pill">26 derniers mois</span></h3>';
  h+=ks.length?'<div class="gmx-tot">'+ks.map(function(d){var o=by[d];return Object.keys(o).filter(function(n){return o[n]>0}).map(function(n){return'<div><b>'+Number(o[n]).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+E(d)+'</b><span>'+E(n)+'</span></div>'}).join('')}).join('')+'</div>'+
    '<div class="gmx-wrap"><table class="gmx-tbl"><tr><th>Date</th><th>Nature</th><th>Montant</th></tr>'+F.slice(0,30).map(function(x){return'<tr><td>'+E(fd(x.d))+'</td><td>'+E(x.n)+'</td><td>'+Number(x.v).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+E(x.dev)+'</td></tr>'}).join('')+'</table></div>':'<div class="gmx-empty">Aucune contribution enregistrée à ce jour.</div>';
  h+='<div class="gmx-note">Données fournies par la trésorerie de votre église : elles ne peuvent pas être modifiées ici.</div></div>';
  el.innerHTML=h;
  el.querySelectorAll('[data-rc]').forEach(function(b){b.onclick=function(){receipt(L[+b.getAttribute('data-rc')])}})};
function receipt(r){if(!r)return;var by=r.by||{};
  var rows=Object.keys(by).map(function(d){var v=by[d];return'<tr><td>'+E(d)+'</td><td>'+Number(v.dime||0).toLocaleString('fr-FR')+'</td><td>'+Number(v.off||0).toLocaleString('fr-FR')+'</td><td>'+Number(v.aut||0).toLocaleString('fr-FR')+'</td><td><b>'+Number((v.dime||0)+(v.off||0)+(v.aut||0)).toLocaleString('fr-FR')+'</b></td></tr>'}).join('');
  var o=modal('<div class="gmx-noprint gmx-row" style="justify-content:space-between;margin-bottom:10px"><b>Reçu officiel</b><span class="gmx-row"><button class="gmx-btn sm" data-g="pr">🖨️ Imprimer</button><button class="gmx-btn sec sm" data-g="cl">Fermer</button></span></div>'+
    '<div class="gmx-rc"><h4>REÇU DE DÎMES ET OFFRANDES N° '+E(r.no)+'</h4><p class="gmx-sub">'+E(r.egl||'Église Adventiste du 7ᵉ Jour')+'</p>'+
    '<p><b>Donateur :</b> '+E(r.nom)+(r.adr?'<br><b>Adresse :</b> '+E(r.adr):'')+'<br><b>Période :</b> du '+E(fd(r.from))+' au '+E(fd(r.to))+'<br><b>Nature :</b> '+E(r.natures||'Dîmes et offrandes')+'</p>'+
    '<table class="gmx-tbl"><tr><th>Devise</th><th>Dîme</th><th>Offrande</th><th>Autres</th><th>Total</th></tr>'+rows+'</table>'+
    '<p class="gmx-note">Émis le '+E(fd(r.date))+(r.code?' · Code de vérification : <b>'+E(r.code)+'</b>':'')+'</p></div>');
  o.querySelector('[data-g=cl]').onclick=o._close;o.querySelector('[data-g=pr]').onclick=function(){document.body.classList.add('gmx-printing');window.print();setTimeout(function(){document.body.classList.remove('gmx-printing')},500)}}

/* 3. Assistance pastorale */
P.assist=function(el){
  var h='<div class="gmx-card" style="border-left:5px solid #b3372f"><h3>🆘 Assistance pastorale</h3><p class="gmx-sub">Besoin de prière, d’une visite, maladie, deuil… Écrivez directement à votre pasteur.</p>'+
    '<button class="gmx-btn blk" data-g="open">Contacter mon pasteur</button><div class="gmx-note">Votre demande est confidentielle : elle est transmise au pasteur et aux responsables autorisés de votre église.</div></div>';
  var R=((G.D.me&&G.D.me.demandes)||[]).filter(function(r){return r.type==='pastoral'});
  if(R.length)h+='<div class="gmx-card"><h3>Mes demandes pastorales</h3>'+R.slice(0,10).map(function(r){var s=stL(r.statut);return'<div class="gmx-li"><div class="gmx-ic">🙏</div><div class="gmx-m"><b>'+E(r.objet)+' <span class="gmx-pill '+s[1]+'">'+s[0]+'</span></b><span>'+E(fdt(r.date))+'</span>'+(r.reponse?'<span style="font-weight:700;color:var(--gmx-ok,#1b6b4a)">Réponse : '+E(r.reponse)+'</span>':'')+'</div></div>'}).join('')+'</div>';
  el.innerHTML=h;
  el.querySelector('[data-g=open]').onclick=function(){
    var o=modal('<h3>🆘 Assistance pastorale</h3><p class="gmx-sub">Votre demande est transmise immédiatement au pasteur et aux responsables autorisés. Elle reste confidentielle.</p><div class="gmx-form">'+
      '<div><label>Motif</label><select data-f="t"><option>Prière urgente</option><option>Visite</option><option>Maladie / hospitalisation</option><option>Deuil</option><option>Autre</option></select></div>'+
      '<div><label>Urgence</label><select data-f="u"><option>Normale</option><option>Urgente</option><option>Très urgente</option></select></div>'+
      '<div><label>Votre téléphone (optionnel)</label><input data-f="tel" type="tel" maxlength="40"></div>'+
      '<div><label>Lieu (optionnel)</label><input data-f="lieu" maxlength="120" placeholder="Maison, hôpital…"></div>'+
      '<div><label>Votre message</label><textarea data-f="m" maxlength="1500" placeholder="Expliquez votre besoin…"></textarea></div>'+
      '<div class="gmx-row"><button class="gmx-btn urg" data-g="go">Envoyer au pasteur</button><button class="gmx-btn sec" data-g="cl">Annuler</button></div></div>');
    var f=function(n){return o.querySelector('[data-f='+n+']').value.trim()};o.querySelector('[data-g=cl]').onclick=o._close;
    o.querySelector('[data-g=go]').onclick=function(){var b=this,m=f('m');if(m.length<3){toast('Écrivez votre message au pasteur.');return}b.disabled=true;
      var msg=(f('tel')?'Téléphone : '+f('tel')+'\n':'')+(f('lieu')?'Lieu : '+f('lieu')+'\n':'')+m;
      em('request',{body:{kind:'pastoral',subject:'🆘 Assistance pastorale — '+f('t')+' ('+f('u')+')',message:msg}}).then(function(r){b.disabled=false;if(r.s===201||r.s===200){o._close();toast('✅ Votre demande a été transmise au pasteur.');G.refresh()}else toast(err(r))})}}};

/* 4. Rappels */
var REMK='gmx_rem_dev';
function remCheck(){try{if(lg(REMK)!=='1'||!G.D.prog)return;var T=new Date(),t0=T.toISOString().slice(0,10),t1=new Date(T.getTime()+864e5).toISOString().slice(0,10);
  (G.D.prog.evenements||[]).forEach(function(e){if(e.date!==t0&&e.date!==t1)return;var k='gmx_rn_'+e.date+'_'+(e.titre||'');if(lg(k))return;try{localStorage.setItem(k,'1')}catch(x){}
    var tx=(e.date===t0?'Aujourd’hui':'Demain')+(e.heure?' à '+e.heure:'')+' — '+(e.titre||'Activité');notify('Rappel GEGISS',tx)})}catch(e){}}
function notify(t,b){try{if('Notification' in window&&Notification.permission==='granted'){new Notification(t,{body:b});return}}catch(e){}toast('🔔 '+b)}
P.rappels=function(el){
  el.innerHTML='<div class="gmx-card"><h3>🔔 Mes rappels</h3><div data-r="prog"><div class="gmx-empty">Chargement du programme…</div></div>'+
    '<div style="border-top:1px dashed var(--gmx-bd);margin-top:10px;padding-top:10px"><label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" data-r="chk"> Rappels par e-mail <span style="font-weight:400;color:var(--gmx-mut)">(même téléphone fermé)</span></label>'+
    '<div class="gmx-form"><input data-r="mail" type="email" placeholder="votre@email.com" maxlength="150"><button class="gmx-btn" data-r="mb">Activer</button><div class="gmx-note" data-r="ms"></div></div></div>'+
    '<div style="border-top:1px dashed var(--gmx-bd);margin-top:10px;padding-top:10px" class="gmx-form"><button class="gmx-btn sec" data-r="dev">🔔 Activer mes rappels sur cet appareil</button><button class="gmx-btn sec sm" data-r="test" style="justify-self:start">Tester</button><div class="gmx-note">Activez les rappels pour être prévenu avant chaque programme de l’église.</div></div></div>';
  var q=function(n){return el.querySelector('[data-r='+n+']')};
  em('programme').then(function(r){var d=q('prog');if(!d)return;if(r.s!==200){d.innerHTML='<div class="gmx-empty">Programme indisponible pour le moment.</div>';return}G.D.prog=r.j;
    var ev=r.j.evenements||[],pr=(r.j.programme||{}).contenu||'';
    d.innerHTML=(pr?'<div class="gmx-li"><div class="gmx-ic">📖</div><div class="gmx-m"><b>Programme de la semaine</b><span style="white-space:pre-line">'+E(pr)+'</span></div></div>':'')+
      (ev.length?ev.slice(0,8).map(function(e){return'<div class="gmx-li"><div class="gmx-ic">📅</div><div class="gmx-m"><b>'+E(e.titre)+'</b><span>'+E(fd(e.date))+(e.heure?' à '+E(e.heure):'')+(e.lieu?' · '+E(e.lieu):'')+'</span></div></div>'}).join(''):(pr?'':'<div class="gmx-empty">Aucune activité à venir pour le moment.</div>'))});
  function paint(o){q('chk').checked=!!o.actif;q('mail').value=o.email||'';q('mb').textContent=o.actif?'Désactiver':'Activer';q('ms').textContent=o.actif?'Rappels par e-mail activés sur '+(o.email||'')+'.':'Rappels par e-mail désactivés.'}
  var cur={actif:false,email:''};
  em('reminder_get').then(function(r){if(r.s===200){cur={actif:!!r.j.actif,email:r.j.email||''};paint(cur)}else q('ms').textContent=G.msgOff});
  function setM(on){var e=q('mail').value.trim();if(on&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){toast('Saisissez une adresse e-mail valide.');return}q('mb').disabled=true;
    em('reminder_set',{body:{active:on,email:e}}).then(function(r){q('mb').disabled=false;if(r.s===200){cur={actif:!!r.j.actif,email:r.j.email||e};paint(cur);toast(on?'✅ Rappels par e-mail activés.':'Rappels par e-mail désactivés.')}else{paint(cur);toast(err(r,G.msgOff))}})}
  q('mb').onclick=function(){setM(!cur.actif)};q('chk').onchange=function(){setM(this.checked)};
  var on=lg(REMK)==='1';q('dev').textContent=on?'🔔 Rappels sur cet appareil : activés (désactiver)':'🔔 Activer mes rappels sur cet appareil';
  q('dev').onclick=function(){var now=lg(REMK)==='1';if(now){try{localStorage.setItem(REMK,'0')}catch(e){}q('dev').textContent='🔔 Activer mes rappels sur cet appareil';toast('Rappels de l’appareil désactivés.');return}
    var done=function(p){if(p==='denied'){toast('Notifications refusées par le navigateur : autorisez-les dans ses réglages.');return}try{localStorage.setItem(REMK,'1')}catch(e){}q('dev').textContent='🔔 Rappels sur cet appareil : activés (désactiver)';toast('✅ Rappels activés : vous serez prévenu la veille et le jour même.');remCheck()};
    try{if('Notification' in window&&Notification.permission==='default'){var pr=Notification.requestPermission(done);if(pr&&pr.then)pr.then(done)}else done(('Notification' in window)?Notification.permission:'granted')}catch(e){done('granted')}};
  q('test').onclick=function(){notify('Rappel GEGISS','Ceci est un test : vos rappels fonctionnent.')}};

/* 5. Tâches et attributions (lecture seule) */
P.taches=function(el){
  var T=G.D.taches||[],f=el._f||'all';
  var vis=T.filter(function(t){return f==='all'||(f==='attr'&&/attribution|appartenance/i.test(t.nature))||(f==='act'&&/activit/i.test(t.nature))});
  el.innerHTML='<div class="gmx-card"><h3>✨ Mes tâches et attributions</h3><p class="gmx-sub">Attributions données par votre église (départements, activités). Lecture seule : elles viennent de la base de données de l’église.</p>'+
    '<div class="gmx-chips">'+[['all','Toutes'],['attr','Attributions'],['act','Activités']].map(function(c){return'<button class="gmx-chip'+(f===c[0]?' on':'')+'" data-f="'+c[0]+'">'+c[1]+'</button>'}).join('')+'</div>'+
    (vis.length?vis.map(function(t){return'<div class="gmx-li"><div class="gmx-ic">'+(/activit/i.test(t.nature)?'📅':'🏛️')+'</div><div class="gmx-m"><b>'+E(t.titre)+(t.fait?' <span class="gmx-pill ok">Terminée</span>':'')+'</b><span>'+E(t.nature)+(t.dept?' · '+E(t.dept):'')+(t.echeance?' · Échéance '+E(fd(t.echeance)):'')+' · Priorité '+E(t.priorite)+'</span></div></div>'}).join(''):'<div class="gmx-empty">Aucune attribution enregistrée pour vous pour le moment.</div>')+'</div>';
  el.querySelectorAll('[data-f]').forEach(function(b){b.onclick=function(){el._f=b.getAttribute('data-f');P.taches(el)}})};

/* 6. Dossier du membre (lecture seule) */
P.dossier=function(el){var m=(G.D.me&&G.D.me.membre)||{};
  el.innerHTML='<div class="gmx-card"><h3>🪪 Mon dossier de membre</h3><p class="gmx-sub">Informations enregistrées par le secrétariat. Pour les corriger, envoyez une demande au secrétariat.</p><div class="gmx-kv"><div><label>Nom complet</label><span>'+E(m.nom||'—')+'</span></div><div><label>Numéro de membre</label><span>'+E(m.numero||'—')+'</span></div><div><label>Église locale</label><span>'+E(m.eglise||'—')+'</span></div><div><label>Statut</label><span>'+E(m.statut||'—')+'</span></div></div></div>'};

G.P=P;
})();
