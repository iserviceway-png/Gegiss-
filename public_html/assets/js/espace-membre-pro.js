/* GEGISS — Espace membre (disposition mobile) : toutes les données viennent du serveur de l'église (lecture seule). */
(function(){'use strict';
var G=window.GMSRV,gm=document.getElementById('gm');if(!gm)return;
if(!G){gm.innerHTML='<div class="em-c"><h3>Espace membre</h3><p class="em-mut">Module de connexion introuvable (gm-serveur.js).</p></div>';return}
var E=G.esc,D=null,tab='statut',thr=[],act=null,lastId=0,poll=0,cd=null;
function $(i){return document.getElementById(i)}
function fd(s){s=String(s||'').slice(0,10);var a=s.split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:s}
function money(o){var k=Object.keys(o||{});if(!k.length)return'';return k.map(function(d){return Number(o[d]).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+d}).join(' + ')}
function ini(n){return String(n||'?').trim().split(/\s+/).map(function(w){return w[0]}).slice(0,2).join('').toUpperCase()}
function toast(t){G.toast(t)}
function qrSvg(code,sz){try{var Q=window.gQR||(window.parent&&window.parent.gQR);if(Q&&Q.svg)return Q.svg(code,sz)}catch(e){}return''}
function scrollTo(id){var e=$(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})}
function quit(){try{if(window.parent&&window.parent!==window&&window.parent.ggEmQuit){window.parent.ggEmQuit();return}}catch(e){}G.logout()}
function classify(n){n=String(n||'');if(/d[iî]me/i.test(n))return'dime';if(/camp/i.test(n))return'camp';if(/sabbat|[ée]cole/i.test(n))return'sabbat';if(/chorale|chant|r[ée]p[ée]tition/i.test(n))return'chorale';if(/offrande/i.test(n))return'off';return'autre'}
function rows(){return(((D.me||{}).finances||{}).lignes||[]).map(function(x){return{n:x.n,c:classify(x.n),dev:x.dev||'USD',v:+x.v||0,d:String(x.d||'').slice(0,10)}})}
function agg(list){var o={},last='';list.forEach(function(r){o[r.dev]=(o[r.dev]||0)+r.v;if(r.d>last)last=r.d});return{tot:o,last:last,n:list.length}}

/* ── affichage ── */
function view(){
  var m=D.me.membre||{},pre=(m.nom||'').trim().split(/\s+/)[0]||'',nb=(D.notifs&&D.notifs.non_lues)||0;
  gm.innerHTML=
  '<header class="em-hd"><div class="em-av" aria-hidden="true">'+E(ini(pre||m.nom))+'</div><h1>Bonjour '+E(pre||m.nom||'')+'</h1><div class="em-hb"><button type="button" data-a="chat">💬 Messagerie</button><button type="button" data-a="quit">Quitter</button></div><div class="em-bn">🙏 Que Dieu vous bénisse</div></header>'+
  '<section class="em-c" id="em-q"><h3>⚡ Actions rapides</h3><div class="em-g">'+
    tile('assist','🆘','Assistance pastorale','Prière urgente, visite, maladie, deuil','urg')+
    tile('badge','🪪','Mon badge virtuel','QR de présence')+
    tile('notif','🔔','Mes notifications','Messages de l’église',nb?'<em>'+nb+'</em>':'')+
    tile('rap','⏰','Mes rappels','Dévotion, culte, événements')+
    tile('week','📖','Programme','Hors-ligne, image, PDF')+
    tile('tal','🎯','Mes talents','Me proposer pour servir')+
  '</div></section>'+
  '<section class="em-c" id="em-per"><h3>📌 Mon espace personnel</h3><div class="em-tabs" role="tablist">'+[['statut','📋 Mon statut'],['vie','🙏 Ma vie'],['recus','🧾 Reçus de dons'],['resp','👥 Responsables']].map(function(t){return'<button type="button" role="tab" data-t="'+t[0]+'" class="'+(tab===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div><div class="em-in" id="em-tab"></div></section>'+
  '<section class="em-c" id="em-msg"><h3>📩 Mes messages</h3><div data-gmx="notifs"></div><button type="button" class="em-b" data-a="compte">📒 Toutes mes contributions (détail complet)</button></section>'+
  '<section class="em-c"><button type="button" class="em-b pri" data-a="chat" style="margin:0">💬 Écrire (comité, administrateur, autre église)</button></section>'+
  '<section class="em-c" id="em-card"><h3 style="text-align:left">🪪 Ma carte de membre</h3>'+card(m)+'</section>'+
  '<section class="em-c" id="em-week"><h3 style="text-align:left">📅 Cette semaine</h3><div id="em-wk" class="em-mut">Chargement…</div><button type="button" class="em-b" data-a="share">📲 Partager</button></section>'+
  '<section class="em-c" id="em-fin"><h3 style="text-align:left">💰 Mon état financier</h3><div id="em-ft"></div><div class="em-row"><select id="em-yr" class="em-sel" aria-label="Année"></select><button type="button" class="em-b pri" data-a="rc" style="width:auto;margin:0;padding:14px 20px">🧾 Mon reçu de dons</button></div></section>'+
  '<section class="em-c" id="em-compte"><h3 style="text-align:left">🧾 Mon compte</h3><p class="em-mut" style="margin-top:0">Vos contributions enregistrées par l’église : camp meeting, École du Sabbat et chorale.</p><div id="em-cc"></div></section>'+
  '<section class="em-c" id="em-chat"><h3 style="text-align:left">💬 Messagerie</h3><p class="em-mut" style="margin-top:0">Écrivez au secrétariat, à l’administrateur ou aux responsables de votre église : les réponses apparaissent ici.</p><div class="em-f"><label for="em-th">Écrire à</label><select id="em-th"><option>Chargement…</option></select></div><div class="em-chat" id="em-msgs" aria-live="polite"><span class="em-ph0">Aucun message. Écrivez le premier.</span></div><div class="em-w"><button type="button" id="em-emo" aria-label="Emoji">😊</button><input id="em-in" maxlength="1000" placeholder="Votre message" aria-label="Votre message"><button type="button" class="go" id="em-send" aria-label="Envoyer">➤</button></div></section>'+
  '<section class="em-c" id="em-dem"><h3 style="text-align:left">📄 Demande officielle (transfert, document)</h3><p class="em-mut" style="margin-top:0">Votre message sera transmis directement au secrétariat de votre église.</p><div data-gmx="demande"></div></section>'+
  '<section class="em-c" id="em-rap"><h3 style="text-align:left">🔔 Mes rappels</h3><div data-gmx="rappels"></div></section>'+
  '<section class="em-c" id="em-pay"><h3 style="text-align:left">💳 Gegiss Pay — Faire un don</h3><div id="payBox" class="em-mut">Chargement…</div></section>'+
  '<section class="em-c" id="em-pin"><h3 style="text-align:left">🔑 Changer mon code</h3><div class="em-f"><label for="em-a">Code actuel</label><input id="em-a" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><label for="em-b">Nouveau code (6 chiffres)</label><input id="em-b" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div><button type="button" class="em-b" data-a="pin">Changer mon code</button><div class="em-err" id="em-pe" role="alert"></div></section>'+
  '<footer class="em-foot">Données synchronisées depuis le serveur de votre église · © 2026 Gegiss<br><button type="button" class="em-b" data-a="quit" style="max-width:260px;margin:10px auto 0">Se déconnecter</button></footer>';
  G.mountAll(gm);drawTab();drawFin();drawCompte();loadWeek();loadThreads();payInit()}
var tile;tile=function(a,i,t,s,c){var cls=(c==='urg')?' urg':'',x=(c&&c!=='urg')?c:'';return'<button type="button" class="em-q'+cls+'" data-a="'+a+'"><i aria-hidden="true">'+i+'</i><span><b>'+t+'</b><small>'+s+'</small></span>'+x+'</button>'};
function card(m){var q=D.me.qr||{},eg=m.eglise||'',dep=(D.taches&&D.taches[0]&&D.taches[0].dep)||'';
  var qr=(q.actif&&q.code)?(qrSvg(q.code,92)||'')+'<div>'+E(q.code)+'</div>':'';
  return'<p class="em-mut" style="margin-top:0">Le QR de cette carte vous permet de vous connecter si vous n’avez pas votre code.'+((q.actif&&q.code)?'':' <b>Votre carte QR n’est pas encore activée : demandez son activation au secrétariat.</b>')+'</p>'+
  '<div class="em-card"><div class="em-ch"><div><small>Mission Évangélique des Adventistes du 7ème Jour</small><b>Église Locale de '+E(eg)+'</b></div></div><div class="em-cb"><div class="em-ph">'+E(ini(m.nom).slice(0,1))+'</div><div class="em-cn"><b>'+E(m.nom||'')+'</b><div><b style="font-size:.95rem;color:#12324b">'+E(dep)+'</b></div></div>'+(qr?'<div class="em-qr">'+qr+'</div>':'')+'</div><div class="em-cf"><span>N° <b>'+E(m.numero||'—')+'</b></span><span>'+E(m.statut||'')+'</span></div></div>'}

function drawTab(){var el=$('em-tab');if(!el)return;var m=D.me.membre||{};
  if(tab==='statut'){var st=String(m.statut||'Membre'),act_=/inactif|censur|t[ée]moignage/i.test(st)?0:1;
    el.innerHTML='<h3>📋 Mon statut dans l’église</h3><div class="em-ok"><b>'+(act_?'✅ Membre inscrit — actif':'ℹ️ '+E(st))+'</b><span>'+(act_?'Vous êtes inscrit(e) et actif(ve) dans votre église.':'Contactez le secrétariat pour plus d’informations.')+'</span></div><table class="em-t"><tr><td>Église</td><td>'+E(m.eglise||'—')+'</td></tr><tr><td>Département</td><td>'+E((D.taches&&D.taches[0]&&D.taches[0].dep)||'—')+'</td></tr><tr><td>Inscrit depuis</td><td>'+E(m.depuis?fd(m.depuis):(m.date_inscription?fd(m.date_inscription):'—'))+'</td></tr></table>'}
  else if(tab==='vie'){el.innerHTML='<h3>🙏 Ma vie dans l’église</h3><div data-gmx="taches"></div>';G.mountAll(el)}
  else if(tab==='recus'){el.innerHTML='<h3>🧾 Reçus de dons</h3><div data-gmx="recus"></div>';G.mountAll(el)}
  else{el.innerHTML='<h3>👥 Responsables</h3>'+(thr.length?thr.map(function(t){return'<div class="em-s"><h4>'+E(t.nom)+'</h4><p>'+E(t.type==='staff'?'Personnel de l’église':t.type==='group'?'Groupe':'Membre')+'</p><button type="button" class="em-b" data-th="'+E(t.thread)+'">💬 Écrire</button></div>'}).join(''):'<p class="em-mut">Aucun responsable disponible pour le moment.</p>')}}
function drawFin(){var R=rows(),yrs={},cy=String(new Date().getFullYear());R.forEach(function(r){if(r.d)yrs[r.d.slice(0,4)]=1});yrs[cy]=1;var Y=Object.keys(yrs).sort().reverse(),sel=$('em-yr');
  if(sel&&!sel.options.length){sel.innerHTML=Y.map(function(y){return'<option>'+y+'</option>'}).join('');sel.onchange=drawFin}
  var y=sel?sel.value:cy,L=R.filter(function(r){return r.d.slice(0,4)===y});
  function line(lbl,f){var a=agg(L.filter(f));return'<tr><td>'+lbl+'</td><td>'+(a.n?'<span class="em-good">✅ '+E(money(a.tot))+'</span>':'<span class="em-bad">❌ Aucun enregistrement</span>')+'</td><td>'+(a.last?fd(a.last):'—')+'</td></tr>'}
  var t=$('em-ft');if(!t)return;
  t.innerHTML='<table class="em-t"><tr><th>Contribution</th><th>Situation</th><th>Dernier don</th></tr>'+line('Dîmes',function(r){return r.c==='dime'})+line('Offrandes',function(r){return r.c==='off'})+line('École du Sabbat',function(r){return r.c==='sabbat'})+line('Dons et autres contributions',function(r){return r.c==='autre'})+line('Camp meeting',function(r){return r.c==='camp'})+'</table>'+(L.length?'':'<p class="em-mut">Aucune dîme, offrande, don ni autre contribution n’est enregistré à votre nom pour le moment.</p>')}
function drawCompte(){var R=rows();function blk(ic,t,d,c){var a=agg(R.filter(function(r){return r.c===c}));return'<div class="em-s"><h4>'+ic+' '+t+'</h4><p>'+d+'</p>'+(a.n?'<p class="em-good">✅ '+E(money(a.tot))+' · dernier : '+fd(a.last)+' ('+a.n+')</p>':'<p class="em-bad">❌ Aucune contribution enregistrée</p>')+'</div>'}
  var sab=agg(R.filter(function(r){return r.c==='sabbat'}));
  var el=$('em-cc');if(el)el.innerHTML=blk('⛺','Camp meeting','Contributions au camp meeting de l’église.','camp')+'<div class="em-s"><h4>📖 École du Sabbat</h4>'+(sab.n?'<p class="em-good">✅ '+E(money(sab.tot))+' · dernier : '+fd(sab.last)+'</p>':'<p>Vous n’êtes inscrit(e) dans aucune classe pour le moment. Contactez le secrétariat.</p>')+'</div>'+blk('🎵','Chorale','Contributions de répétition et de chorale.','chorale')}
function loadWeek(){G.req('espace_membre.php','programme').then(function(r){var el=$('em-wk');if(!el)return;cd=r.j||{};if(r.s!==200){el.textContent='Le programme de la semaine n’est pas encore publié.';return}
  var p=(r.j.programme||{}).contenu||'',ev=r.j.evenements||[];
  el.innerHTML=(p?'<div style="white-space:pre-wrap;color:var(--ink)">'+E(p)+'</div>':'')+(ev.length?ev.map(function(e){return'<div class="em-s"><h4>'+E(e.titre)+'</h4><p>'+fd(e.date)+(e.heure?' · '+E(e.heure):'')+(e.lieu?' · '+E(e.lieu):'')+'</p></div>'}).join(''):'')+((p||ev.length)?'':'Le programme de la semaine n’est pas encore publié.')})}
function shareProg(){var p=(cd&&cd.programme&&cd.programme.contenu)||'',ev=(cd&&cd.evenements)||[],t='Programme de la semaine\n'+p+(ev.length?'\n'+ev.map(function(e){return'• '+fd(e.date)+' '+(e.heure||'')+' '+e.titre}).join('\n'):'');
  if(navigator.share){navigator.share({title:'Programme de la semaine',text:t}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(t).then(function(){toast('Programme copié.')},function(){toast('Copie impossible.')})}else toast('Partage indisponible sur cet appareil.')}

/* ── messagerie (serveur) ── */
function loadThreads(){G.req('membre_chat.php','threads').then(function(r){var s=$('em-th');if(!s)return;if(r.s!==200){s.innerHTML='<option value="">Indisponible</option>';$('em-msgs').innerHTML='<span class="em-ph0">'+E(G.msgOff)+'</span>';return}
  thr=r.j.fils||[];s.innerHTML=thr.length?thr.map(function(t){return'<option value="'+E(t.thread)+'">'+E(t.nom)+(t.non_lus?' ('+t.non_lus+')':'')+'</option>'}).join(''):'<option value="">Aucun interlocuteur</option>';
  s.onchange=function(){open(s.value)};if(tab==='resp')drawTab();if(thr.length)open(act&&thr.some(function(t){return t.thread===act})?act:thr[0].thread)})}
function open(t){act=t;lastId=0;var b=$('em-msgs');if(b)b.innerHTML='<span class="em-ph0">Aucun message. Écrivez le premier.</span>';var s=$('em-th');if(s)s.value=t;pull();clearInterval(poll);poll=setInterval(function(){if(!document.hidden)pull()},8000)}
function pull(){if(!act)return;var t=act;G.req('membre_chat.php','msgs',{qs:'thread='+encodeURIComponent(t)+'&after='+lastId}).then(function(r){if(t!==act||r.s!==200)return;var me=r.j.moi,b=$('em-msgs'),L=r.j.messages||[];if(!b||!L.length)return;
  if(!lastId)b.innerHTML='';L.forEach(function(x){lastId=Math.max(lastId,+x.id||0);var d=document.createElement('div');d.className='em-m'+(String(x.de)===String(me)?' me':'');d.innerHTML=(String(x.de)===String(me)?'':'<b>'+E(x.nom||'')+'</b><br>')+E(x.texte||'')+'<small>'+E(String(x.date||'').slice(11,16))+'</small>';b.appendChild(d)});b.scrollTop=b.scrollHeight})}
function send(){var i=$('em-in'),v=i.value.trim();if(!v||!act)return;i.value='';G.req('membre_chat.php','send',{body:{thread:act,type:'text',text:v}}).then(function(r){if(r.s===201||r.s===200)pull();else{toast((r.j&&r.j.error)||G.msgOff);i.value=v}})}

/* ── Gegiss Pay ── */
function payInit(){var box=$('payBox');if(!box)return;G.req('paiements.php','config').then(function(r){
  if(r.s!==200||!r.j.ok){box.innerHTML='<p class="em-mut">'+E(G.msgOff)+'</p>';return}
  var c=r.j,ops=(c.operators||[]).map(function(o){return typeof o==='string'?{id:o,n:o}:{id:o.id||o.code||o.key||o.name,n:o.label||o.nom||o.name||o.id||o.code}}),cu=(c.currencies||['USD','CDF']).map(function(x){return typeof x==='string'?x:(x.code||x.id)});
  var w=((c.wallets||[]).filter(function(x){return x.primary||x.is_primary})[0])||(c.wallets||[])[0]||{};
  box.className='em-f';box.innerHTML='<form id="gpForm"><label>Devise</label><select id="gpCur">'+cu.map(function(x){return'<option>'+E(x)+'</option>'}).join('')+'</select><label>Dîme</label><input id="gpDime" type="number" min="0" step="0.01"><label>Offrande</label><input id="gpOff" type="number" min="0" step="0.01"><label>Autre (projet…)</label><input id="gpAut" type="number" min="0" step="0.01"><label>Opérateur Mobile Money</label><select id="gpOp">'+ops.map(function(o){return'<option value="'+E(o.id)+'"'+(o.id===(w.operator||w.op)?' selected':'')+'>'+E(o.n)+'</option>'}).join('')+'</select><label>Numéro</label><input id="gpTel" type="tel" value="'+E(w.phone||w.tel||'')+'"><label>Note (optionnel)</label><input id="gpNote" maxlength="120"><button type="submit" class="em-b pri">Valider via Gegiss Pay</button></form><div id="gpSt" class="em-mut" style="margin-top:10px"></div>'+(c.sandbox?'<p class="em-mut">Mode essai : aucun argent réel.</p>':'');
  $('gpForm').addEventListener('submit',function(e){e.preventDefault();var d=+$('gpDime').value||0,o=+$('gpOff').value||0,a=+$('gpAut').value||0,tel=$('gpTel').value.trim();
    if(d+o+a<=0){toast('Saisissez un montant.');return}if(tel.length<6){toast('Saisissez votre numéro Mobile Money.');return}
    var btn=e.target.querySelector('button[type=submit]');btn.disabled=true;
    G.req('paiements.php','initiate',{body:{operator:$('gpOp').value,phone:tel,currency:$('gpCur').value,dime:d,offrande:o,other:a,label:$('gpNote').value.trim(),idempotency_key:'gm'+Date.now()+Math.random().toString(36).slice(2,8)}}).then(function(x){
      btn.disabled=false;if(x.s!==200||!x.j.ok){toast((x.j&&x.j.error)||G.msgOff);return}
      var id=(x.j.payment||{}).id;$('gpSt').textContent='⏳ Validez le paiement sur votre téléphone…';var n=0,iv=setInterval(function(){
        if(++n>45){clearInterval(iv);$('gpSt').textContent='Délai dépassé : vérifiez votre historique.';return}
        G.req('paiements.php','status',{qs:'id='+encodeURIComponent(id)}).then(function(s){var st=String((s.j.payment||{}).status||'').toUpperCase();
          if(/SUCCESS|PAID|COMPLET|ACKNOW|CONFIRM/.test(st)){clearInterval(iv);$('gpSt').textContent='✅ Paiement reçu. La trésorerie va le valider et vous recevrez votre reçu.';G.refresh()}
          else if(/FAIL|CANCEL|EXPIR|REJECT|DECLIN/.test(st)){clearInterval(iv);$('gpSt').textContent='❌ Paiement non abouti ('+st+').'}})},4000)})})})}

/* ── actions ── */
function modal(h){var o=G.modal(h);try{G.mountAll(o)}catch(e){}return o}
function act_(a,el){
  if(a==='quit')return quit();
  if(a==='chat')return scrollTo('em-chat');
  if(a==='notif')return scrollTo('em-msg');
  if(a==='rap')return scrollTo('em-rap');
  if(a==='week')return scrollTo('em-week');
  if(a==='compte')return scrollTo('em-compte');
  if(a==='share')return shareProg();
  if(a==='assist')return modal('<div data-gmx="assist"></div>');
  if(a==='rc')return modal('<h3>🧾 Reçus de dons</h3><div data-gmx="recus"></div>');
  if(a==='badge'){var q=D.me.qr||{},m=D.me.membre||{};return modal('<h3>🪪 Mon badge virtuel</h3>'+((q.actif&&q.code)?'<div style="text-align:center">'+(qrSvg(q.code,230)||'')+'<p style="font:700 1rem ui-monospace,monospace">'+E(q.code)+'</p><p class="em-mut">Présentez ce QR à l’entrée. Gardez-le privé.</p></div>':'<p>Votre carte QR n’est pas encore activée. Demandez son activation au secrétariat de votre église.</p>')+'<p class="em-mut" style="text-align:center">'+E(m.nom||'')+'</p>')}
  if(a==='tal'){var o=modal('<h3>🎯 Mes talents</h3><p class="em-mut">Dites-nous comment vous souhaitez servir (chant, accueil, technique, enseignement…). Le message est transmis au secrétariat.</p><div class="em-f"><textarea id="tlM" rows="4" maxlength="1500" placeholder="Mes talents et disponibilités…"></textarea></div><button type="button" class="em-b pri" id="tlS">Envoyer</button><div class="em-err" id="tlE"></div>');
    o.querySelector('#tlS').onclick=function(){var v=o.querySelector('#tlM').value.trim();if(v.length<5){o.querySelector('#tlE').textContent='Décrivez vos talents.';return}G.req('espace_membre.php','request',{body:{kind:'autre',subject:'Mes talents — proposition de service',message:v}}).then(function(r){if(r.s===201){toast('✅ Transmis au secrétariat.');o._close();G.refresh()}else o.querySelector('#tlE').textContent=(r.j&&r.j.error)||'Envoi impossible.'})};return}
  if(a==='pin'){var e=$('em-pe'),oc=$('em-a').value.trim(),nc=$('em-b').value.trim();e.textContent='';if(!/^\d{6}$/.test(oc)||!/^\d{6}$/.test(nc)){e.textContent='Les deux codes doivent avoir 6 chiffres.';return}
    G.req('espace_membre.php','change_code',{body:{old_code:oc,new_code:nc}}).then(function(r){if(r.s===200){toast('✅ Code changé. Reconnectez-vous avec le nouveau code.');setTimeout(quit,900)}else e.textContent=(r.j&&r.j.error)||'Changement impossible.'})}}
gm.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-a],[data-t],[data-th]');if(!t||!gm.contains(t))return;
  if(t.hasAttribute('data-a'))return act_(t.getAttribute('data-a'),t);
  if(t.hasAttribute('data-t')){tab=t.getAttribute('data-t');[].forEach.call(gm.querySelectorAll('.em-tabs button'),function(b){b.classList.toggle('on',b===t)});return drawTab()}
  if(t.hasAttribute('data-th')){open(t.getAttribute('data-th'));scrollTo('em-chat')}});
gm.addEventListener('click',function(e){var t=e.target;if(t.id==='em-send')send();if(t.id==='em-emo'){var i=$('em-in'),L=['🙏','😊','❤️','🙌','✝️','👍'];i.value+=L[Math.floor(Math.random()*L.length)];i.focus()}});
gm.addEventListener('keydown',function(e){if(e.target.id==='em-in'&&e.key==='Enter'){e.preventDefault();send()}});
G.on('ready',function(d){D=d;if(!D.me)return;view()});
G.on('data',function(d){D=d;if(D.me){drawFin();drawCompte();var b=gm.querySelector('.em-q em');if(b)b.textContent=(D.notifs&&D.notifs.non_lues)||''}});
G.on('badge',function(n){var b=gm.querySelector('[data-a=notif] em');if(b)b.textContent=n||'';else if(n){var q=gm.querySelector('[data-a=notif]');if(q)q.insertAdjacentHTML('beforeend','<em>'+n+'</em>')}});
G.start();
})();
