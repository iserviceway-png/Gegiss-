/* GEGISS — c016 : boîte de réception « Messages des membres » dans Finance et Trésorerie.
   Les membres qui cliquent « Écrire à la finance » dans leur espace membre arrivent ici ; le trésorier répond, le membre est notifié.
   Additif : s'ajoute en fin de la vue Finance existante, ne remplace rien. Aucune boîte de dialogue bloquante. */
(function(){'use strict';
if(window.__c016)return;window.__c016=1;
var ST={th:null,list:[],msgs:[],busy:false,err:'',last:-1,open:false};
function $(i){return document.getElementById(i)}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function srvOn(){try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi}catch(e){return false}}
function can(){try{return typeof canAct==='function'&&!!canAct('finance','view')}catch(e){return false}}
async function church(){var u=(window.__srv||{}).user,ch=u&&u.eglise&&u.eglise.id;
  if(!ch){try{var X=await window.__srv.chCtx();if(X&&!X.plain&&!X.err&&X.def)ch=X.def}catch(e){}}return ch}
async function api(act,body,qs){var ch=await church();if(!ch)throw new Error('Église non déterminée : connectez-vous avec le compte de votre église.');
  return GS.srvApi('membre_chat',act,body,'church_id='+ch+(qs?'&'+qs:''))}
function dd(n){return String(n||'').replace(/^((?:fr|sr)\.?\s+)(?:(?:fr|sr)\.?\s+)+/i,'$1')}
function fdt(s){var d=new Date(String(s||'').replace(' ','T')+'Z');if(isNaN(d))return '';var p=function(n){return (n<10?'0':'')+n};return p(d.getDate())+'/'+p(d.getMonth()+1)+' '+p(d.getHours())+':'+p(d.getMinutes())}
async function loadList(){try{var r=await api('staff_threads');ST.list=r.fils||[];ST.err=''}catch(e){ST.err=e.message||'Boîte indisponible.'}
  var n=ST.list.filter(function(x){return x.attend_reponse}).length;
  if(ST.last>=0&&n>ST.last&&typeof window.toast==='function'){try{window.toast('💬','Nouveau message d\u2019un membre','Ouvrez Finance → Messages des membres pour répondre.',function(){})}catch(e){}}
  ST.last=n;return n}
function paint(){var h=$('gm_inbox');if(!h)return;var n=ST.list.filter(function(x){return x.attend_reponse}).length;
  var head='<h3 style="margin:0 0 4px">💬 Messages des membres'+(n?' <span style="background:#c0392b;color:#fff;border-radius:99px;padding:1px 8px;font-size:12px">'+n+'</span>':'')+'</h3><p class="mut" style="margin:0 0 8px"><small>Questions envoyées par les membres depuis leur espace (« Écrire à la finance »). Votre réponse apparaît dans leur messagerie.</small></p>';
  if(ST.th){var t=ST.list.filter(function(x){return x.thread===ST.th})[0]||{};
    h.innerHTML=head+'<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><button class="btn" id="gmi_back">← Retour</button><b>'+E(dd(t.membre)||'Membre')+'</b><small class="mut">'+E(t.canal_nom||'')+'</small></div><div id="gmi_msgs" style="max-height:320px;overflow:auto;border:1px solid #d5dce1;border-radius:10px;padding:8px;background:#fafcfd">'+
      (ST.msgs.length?ST.msgs.map(function(m){var mine=String(m.de).charAt(0)==='u';return '<div style="margin:4px 0;text-align:'+(mine?'right':'left')+'"><span style="display:inline-block;max-width:80%;padding:6px 10px;border-radius:10px;background:'+(mine?'#d7f0e6':'#e9eef3')+'">'+(m.type==='text'?E(m.texte).replace(/\n/g,'<br>'):'['+E(m.type)+']')+'<br><small class="mut">'+E(m.nom||'')+' · '+E(fdt(m.date))+'</small></span></div>'}).join(''):'<small class="mut">Aucun message.</small>')+'</div>'+
      '<div style="display:flex;gap:6px;margin-top:8px"><textarea id="gmi_txt" rows="2" style="flex:1" placeholder="Votre réponse au membre…"></textarea><button class="btn pri" id="gmi_send">Envoyer</button></div><div id="gmi_st" class="mut" style="min-height:18px"><small>'+E(ST.err)+'</small></div>';
    var b=$('gmi_back');if(b)b.onclick=function(){ST.th=null;ST.err='';loadList().then(paint);paint()};
    var s=$('gmi_send');if(s)s.onclick=send;var bx=$('gmi_msgs');if(bx)bx.scrollTop=bx.scrollHeight;return}
  h.innerHTML=head+(ST.err?'<div class="mut"><small>'+E(ST.err)+'</small></div>':'')+(ST.list.length?ST.list.map(function(x,i){var l=x.dernier||{};
    return '<button class="btn" data-gmi="'+i+'" style="display:flex;width:100%;text-align:left;gap:8px;align-items:center;margin:4px 0;justify-content:space-between"><span><b>'+E(dd(x.membre)||'Membre')+'</b> <small class="mut">· '+E(x.canal_nom||'')+'</small><br><small class="mut">'+E((l.texte||'').slice(0,70))+'</small></span><span style="text-align:right"><small class="mut">'+E(fdt(l.date))+'</small>'+(x.attend_reponse?'<br><small style="color:#c0392b;font-weight:700">à répondre</small>':'')+'</span></button>'}).join(''):'<small class="mut">Aucun message de membre pour le moment.</small>');
  [].forEach.call(h.querySelectorAll('[data-gmi]'),function(b){b.onclick=function(){openTh(ST.list[+b.getAttribute('data-gmi')].thread)}})}
async function openTh(th){ST.th=th;ST.msgs=[];ST.err='';paint();try{var r=await api('staff_msgs',undefined,'thread='+encodeURIComponent(th));ST.msgs=r.messages||[]}catch(e){ST.err=e.message}paint()}
async function send(){var t=$('gmi_txt');if(!t||ST.busy)return;var v=t.value.trim();if(!v)return;ST.busy=true;var st=$('gmi_st');if(st)st.innerHTML='<small>Envoi…</small>';
  try{await api('staff_send',{thread:ST.th,text:v});var r=await api('staff_msgs',undefined,'thread='+encodeURIComponent(ST.th));ST.msgs=r.messages||[];ST.err='';await loadList()}catch(e){ST.err=e.message||'Envoi impossible.'}
  ST.busy=false;paint()}
async function mount(){if(!$('gm_inbox')||!srvOn()||!can())return;var h=$('gm_inbox');h.className='card';h.style.cssText='margin-top:12px;padding:14px';h.innerHTML='<small class="mut">Chargement des messages…</small>';await loadList();paint()}
try{if(typeof V==='object'&&typeof V.finance==='function'&&!V.finance.__c016){var _v=V.finance;var w=function(){var h=_v.apply(this,arguments);try{if(typeof h==='string'&&srvOn()&&can()){h+='<div id="gm_inbox"></div>';setTimeout(mount,0)}}catch(e){}return h};w.__c016=1;V.finance=w}}catch(e){console.warn('c016',e)}
/* veille discrète : prévient le trésorier d'un nouveau message, où qu'il se trouve dans l'application */
setInterval(function(){if(!srvOn()||!can()||document.hidden)return;loadList().then(function(){if($('gm_inbox')&&!ST.th)paint()})},45000);
setTimeout(function(){if(srvOn()&&can())loadList()},6000);
})();
