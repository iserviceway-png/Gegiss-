/* GEGISS — Espace Membre : contributions, Gegiss Pay, demandes suivies, messagerie, activités.
   APERÇU AUTONOME : données de démonstration. Aucune route, aucun identifiant ni aucune donnée de GEGISS n'est lue ou modifiée.
   La couche « DATA » ci-dessous est la seule à remplacer pour brancher les vraies données du serveur. */
(function(){'use strict';
var root=document.getElementById('gm');if(!root||root.__gm)return;root.__gm=1;
var CFG={demo:true,rate:2800,payMsg:'Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système.'};
function lsg(k){try{return localStorage.getItem(k)}catch(e){return null}}function lss(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function p2(n){return (n<10?'0':'')+n}
function ymd(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function pd(s){var a=s.split('-');return new Date(+a[0],+a[1]-1,+a[2])}
var MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
function fd(s){var d=pd(s);return d.getDate()+' '+MOIS[d.getMonth()]+' '+d.getFullYear()}
function fdt(ts){var d=new Date(ts);return p2(d.getHours())+':'+p2(d.getMinutes())}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var NOW=new Date(),TODAY=ymd(NOW);
/* ── MAJ 19/12 : mode serveur (aucune donnée de démonstration), titres Fr/Sr sans doublon ── */
var SRV=!!window.GMSRV;
var TRX=/^\s*((?:fr|sr|frère|frere|soeur|sœur)\.?\s+)+/i;
function titleOf(n){var m=String(n||'').match(/^\s*(fr|sr|frère|frere|soeur|sœur)\.?\s+/i);if(!m)return '';return /^s/i.test(m[1])?'Sr':'Fr'}
function bare(n){var b=String(n||'').replace(TRX,'').trim();return b||String(n||'').trim()}
function civ(n){var t=titleOf(n);return t?t+' '+bare(n):String(n||'')}
var NKEYS={nom:1,name:1,who:1,de:1,membre:1,full_name:1};
function fixNames(o,d){d=d||0;if(!o||typeof o!=='object'||d>6)return;if(Array.isArray(o)){o.forEach(function(x){fixNames(x,d+1)});return}
  Object.keys(o).forEach(function(k){var v=o[k];if(typeof v==='string'){if(NKEYS[k]&&TRX.test(v))o[k]=civ(v)}else if(v&&typeof v==='object')fixNames(v,d+1)})}
function addDays(n){var d=new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()+n);return ymd(d)}

/* ───────────── DATA (démonstration) ───────────── */
var ME={nom:'Jean-Pierre Mukendi',ini:'JP',eglise:'Église Gloire — Kinshasa',depuis:'2016',tel:'+243 81 000 00 00',
  choriste:true,club:'Club des Éclaireurs (J.A.)',dept:'Département Jeunesse',deptRole:'Secrétaire adjoint'};
var CATS=[
 {id:'dime',label:'Dîme',ic:'🙏',col:'#0f766e'},
 {id:'offrande',label:'Offrandes',ic:'🎁',col:'#d98e04'},
 {id:'ecole',label:'École du sabbat',ic:'📖',col:'#3b6fd4'},
 {id:'chorale',label:'Chorale',ic:'🎵',col:'#9b51e0',need:'choriste'},
 {id:'ja',label:'J.A. (club)',ic:'⛺',col:'#e0573d',need:'club'},
 {id:'dev',label:'Développement',ic:'🏗️',col:'#2f9e44'},
 {id:'autre',label:'Autres',ic:'✨',col:'#6b7280'}];
var OPS=[{id:'mpesa',n:'M-Pesa',c:'#d3202b',s:'MP'},{id:'orange',n:'Orange Money',c:'#ff7900',s:'OM'},{id:'airtel',n:'Airtel Money',c:'#e4002b',s:'AM'},{id:'afri',n:'Afrimoney',c:'#6f2da8',s:'AF'}];
function myCats(){return CATS.filter(function(c){return !c.need||ME[c.need]})}
function catOf(id){for(var i=0;i<CATS.length;i++)if(CATS[i].id===id)return CATS[i];return CATS[6]}
function genTx(){
  var r=rng(20260),tx=[],vias=['M-Pesa','Orange Money','Airtel Money','Afrimoney','Espèces (église)','Espèces (église)'],n=1;
  function add(d,cat,amt){if(d>TODAY)return;tx.push({id:'T'+(n++),d:d,cat:cat,amt:Math.round(amt*100)/100,via:vias[(r()*vias.length)|0],ref:'GP-'+(100000+((r()*899999)|0)),st:'Reçu'})}
  for(var m=13;m>=0;m--){
    var b=new Date(NOW.getFullYear(),NOW.getMonth()-m,1),y=b.getFullYear(),mo=b.getMonth()+1,k=function(d){return y+'-'+p2(mo)+'-'+p2(d)};
    add(k(3+((r()*5)|0)),'dime',30+r()*22);
    add(k(7),'offrande',5+r()*8);add(k(21),'offrande',5+r()*10);
    add(k(14),'ecole',3+r()*5);
    if(ME.choriste)add(k(10),'chorale',5);
    if(ME.club)add(k(17),'ja',4+r()*6);
    if(m%2===0)add(k(24),'dev',20+r()*40);
    if(m%3===0)add(k(27),'autre',5+r()*20);
  }
  return tx.sort(function(a,b){return a.d<b.d?1:-1});
}
var CONTACTS=[
 {id:'pasteur',name:'Pasteur Samuel K.',role:'Pasteur de mon église',em:'✝️',col:'#0f766e',kind:'staff',on:true},
 {id:'secret',name:'Secrétariat',role:'Secrétariat de l’église',em:'📋',col:'#3b6fd4',kind:'staff',on:true},
 {id:'finance',name:'Finance (Trésorerie)',role:'Questions sur mes contributions',em:'💰',col:'#c98a05',kind:'staff',on:false},
 {id:'g_eglise',name:'Membres de mon église',role:'Groupe',em:'⛪',col:'#9b51e0',kind:'group',on:false}];
var MEMBERS_LOCAL=[['Ruth Kabongo','RK','#e0573d'],['Daniel Mbuyi','DM','#2f9e44'],['Esther Lumbu','EL','#d98e04'],['Joël Ilunga','JI','#3b6fd4'],['Marie Tshala','MT','#9b51e0'],['Patrick Kasongo','PK','#0f766e']];
var MEMBERS_CENTRAL=[['Aimé Mulumba','Église Béthel — Lubumbashi'],['Sarah Nkulu','Église Sion — Goma'],['Gédéon Banza','Église Horeb — Kinshasa'],['Léa Kitenge','Église Gloire — Matadi'],['Moïse Tshibangu','Église Béthel — Lubumbashi']];
var ACTS=[
 {t:'Camp des jeunes',a:addDays(-45),b:addDays(-42),lieu:'Camping de Maluku',rol:'Coordinateur logistique'},
 {t:'Soirée de louange',a:addDays(-14),b:addDays(-14),lieu:'Église Gloire',rol:'Chef de chœur invité'},
 {t:'Campagne de collecte pour le temple',a:addDays(-3),b:addDays(4),lieu:'Quartiers de la commune',rol:'Responsable d’équipe'},
 {t:'Journée missionnaire',a:addDays(9),b:addDays(9),lieu:'Église Gloire',rol:'Animateur'},
 {t:'Concert de fin d’année',a:addDays(30),b:addDays(30),lieu:'Salle des fêtes',rol:'Organisation'}];
/* Connecté à un serveur : aucune valeur d'exemple ne doit subsister (tout est remplacé par les données réelles du membre). */
if(window.GMSRV){ME.nom='';ME.ini='?';ME.eglise='';ME.depuis='';ME.tel='';ME.choriste=false;ME.club='';ME.dept='';ME.deptRole='';ACTS.length=0;MEMBERS_LOCAL.length=0;MEMBERS_CENTRAL.length=0;CONTACTS[0].name='Pasteur de mon église'}
var REQ_KINDS=[
 {id:'transfert',l:'Demande de transfert',ic:'🔁',to:'Pasteur + Secrétariat',steps:['Envoyée','Reçue par le secrétariat','Avis du pasteur','Décision de la commission','Lettre prête']},
 {id:'deplacement',l:'Information de déplacement',ic:'🧳',to:'Pasteur + Secrétariat',steps:['Envoyée','Reçue','Enregistrée au dossier']},
 {id:'dispo',l:'Mise à disponibilité',ic:'🕊️',to:'Pasteur + Secrétariat',steps:['Envoyée','Reçue par le secrétariat','Avis du pasteur','Décision','Notifiée']},
 {id:'document',l:'Lettre / document administratif',ic:'📄',to:'Secrétariat',steps:['Envoyée','Reçue','En préparation','Document prêt']},
 {id:'finance',l:'Question sur ma contribution',ic:'🧾',to:'Finance',steps:['Envoyée','Reçue par la finance','Vérification','Réponse envoyée']},
 {id:'fonds',l:'Demande de fonds (département)',ic:'💼',to:'Finance',steps:['Envoyée','Reçue par la finance','Étude du budget','Décision','Fonds remis'],dept:true},
 {id:'autre',l:'Autre demande',ic:'✉️',to:'Secrétariat',steps:['Envoyée','Reçue','En traitement','Traitée']}];
function kindOf(id){for(var i=0;i<REQ_KINDS.length;i++)if(REQ_KINDS[i].id===id)return REQ_KINDS[i];return REQ_KINDS[6]}

/* ───────────── État ───────────── */
var S={tab:'home',theme:lsg('gm_theme')==='nuit'?'nuit':'aurore',cur:lsg('gm_cur')==='CDF'?'CDF':'USD',per:'annee',from:'',to:'',catF:'all',tx:(window.GMSRV?[]:genTx()),reqs:[],pays:[],notes:[],seg:'req',actSeg:'now',
  pay:{cat:'dime',amt:'',cur:'USD',op:'mpesa',tel:ME.tel},open:{},convs:{},chat:null,msgFilter:''};
function applyTheme(){document.documentElement.setAttribute('data-theme',S.theme);var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',S.theme==='nuit'?'#0a111f':'#0f766e')}
function toast(t){var x=document.createElement('div');x.className='gm-toast';x.textContent=t;x.setAttribute('role','status');document.body.appendChild(x);setTimeout(function(){x.remove()},3200)}
function fm(usd,cur){cur=cur||S.cur;if(cur==='CDF')return Math.round(usd*CFG.rate).toLocaleString('fr-FR')+' FC';return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'USD'}).format(usd)}
function perRange(){
  var d=NOW,y=d.getFullYear(),m=d.getMonth();
  if(S.per==='mois')return[ymd(new Date(y,m,1)),TODAY];
  if(S.per==='trim')return[ymd(new Date(y,m-2,1)),TODAY];
  if(S.per==='annee')return[y+'-01-01',TODAY];
  if(S.per==='perso')return[S.from||'0000-01-01',S.to||TODAY];
  return['0000-01-01',TODAY];
}
function perLabel(){return{mois:'ce mois',trim:'les 3 derniers mois',annee:'cette année',tout:'depuis le début',perso:'la période choisie'}[S.per]}
function inRange(t,r){return t.d>=r[0]&&t.d<=r[1]}
function sums(r){var o={},tot=0,n=0;myCats().forEach(function(c){o[c.id]=0});S.tx.forEach(function(t){if(!inRange(t,r)||!(t.cat in o))return;o[t.cat]+=t.amt;tot+=t.amt;n++});return{by:o,tot:tot,n:n}}
function monthsBars(k){
  var out=[];for(var i=k-1;i>=0;i--){var b=new Date(NOW.getFullYear(),NOW.getMonth()-i,1),a=ymd(b),e=ymd(new Date(b.getFullYear(),b.getMonth()+1,0)),s=0;
    S.tx.forEach(function(t){if(t.d>=a&&t.d<=e)s+=t.amt});out.push({l:MOIS[b.getMonth()].replace('.',''),v:s})}
  return out;
}
function barsHTML(k){var a=monthsBars(k),mx=Math.max.apply(null,a.map(function(x){return x.v}))||1;return '<div class="gm-bars">'+a.map(function(x){return '<div title="'+E(fm(x.v))+'"><span>'+Math.round(x.v)+'</span><i style="height:'+Math.max(3,Math.round(x.v/mx*78))+'px"></i><span>'+E(x.l)+'</span></div>'}).join('')+'</div>'}
function donutHTML(su){
  var C=2*Math.PI*52,off=0,segs='';
  myCats().forEach(function(c){var v=su.by[c.id];if(v<=0||su.tot<=0)return;var len=v/su.tot*C;segs+='<circle r="52" cx="70" cy="70" fill="none" stroke="'+c.col+'" stroke-width="22" stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)"/>';off+=len});
  if(!segs)segs='<circle r="52" cx="70" cy="70" fill="none" stroke="var(--bd)" stroke-width="22"/>';
  return '<svg viewBox="0 0 140 140" role="img" aria-label="Répartition des contributions">'+segs+'<text x="70" y="66" text-anchor="middle" font-size="11" fill="var(--mut)">Total</text><text x="70" y="84" text-anchor="middle" font-size="15" font-weight="800" fill="var(--ink)">'+E(fm(su.tot))+'</text></svg>';
}
function legHTML(su){return '<div class="gm-leg">'+myCats().map(function(c){return '<div><i style="background:'+c.col+'"></i>'+c.ic+' '+E(c.label)+'<b>'+E(fm(su.by[c.id]))+'</b></div>'}).join('')+'</div>'}
function pill(t,k){return '<span class="gm-pill '+(k||'')+'">'+E(t)+'</span>'}
function curSeg(){return '<div class="gm-seg" style="max-width:170px"><button data-act="cur" data-v="USD" aria-pressed="'+(S.cur==='USD')+'">USD $</button><button data-act="cur" data-v="CDF" aria-pressed="'+(S.cur==='CDF')+'">FC</button></div>'}
function tlHTML(steps,step){return '<ul class="gm-tl">'+steps.map(function(s,i){return '<li class="'+(i<step?'done':i===step?'now':'')+'"><i></i>'+E(s)+'</li>'}).join('')+'</ul>'}
function pendingCount(){var n=0;S.reqs.forEach(function(r){if(r.step<kindOf(r.kind).steps.length-1)n++});S.pays.forEach(function(p){if(p.step<p.steps.length-1)n++});return n}
function unreadAll(){var n=0;Object.keys(S.convs).forEach(function(k){n+=S.convs[k].unread||0});return n}
function note(t){S.notes.unshift({t:t,at:Date.now(),seen:false})}

/* ───────────── Vues ───────────── */
var TITLES={home:'',contrib:'Mes contributions',pay:'Gegiss Pay',msg:'Messages',dos:'Mon dossier',srv:'Mes services'};
function hero(){
  var home=S.tab==='home',n=S.notes.filter(function(x){return !x.seen}).length;
  var h='<div class="gm-hero'+(home?'':' s')+'"><div class="gm-top"><div class="gm-av">'+E(ME.ini)+'</div><div class="t"><b>'+(home?'Bonjour, '+E(ME.nom.split(' ')[0])+' 👋':E(TITLES[S.tab]))+'</b><span>'+(CFG.live?E((ME.titre?ME.titre+' ':'')+ME.nom)+' · ':'')+E(ME.eglise)+'</span></div>'+
  '<button class="gm-ib" data-act="theme" aria-label="Changer de thème" title="Thème">'+(S.theme==='nuit'?'☀️':'🌙')+'</button><button class="gm-ib" data-act="notes" aria-label="Notifications">🔔'+(n?'<span class="gm-badge">'+n+'</span>':'')+'</button></div>';
  if(home){h+='<div class="gm-chips"><span class="gm-chip">Membre depuis '+E(ME.depuis)+'</span>'+(ME.bapteme?'<span class="gm-chip">✝️ Baptisé(e) le '+E(fd(ME.bapteme))+'</span>':'')+(CFG.live?'<span class="gm-chip">⛪ '+E(ME.eglise)+'</span>':'')+(ME.choriste?'<span class="gm-chip">🎵 Choriste</span>':'')+(ME.club?'<span class="gm-chip">⛺ '+E(ME.club)+'</span>':'')+(ME.dept?'<span class="gm-chip">👥 '+E(ME.dept)+'</span>':'')+'</div>'}
  return h+'</div>';
}
function vHome(){
  var rm=[ymd(new Date(NOW.getFullYear(),NOW.getMonth(),1)),TODAY],ry=[NOW.getFullYear()+'-01-01',TODAY],sm=sums(rm),sy=sums(ry),h=annivHTML();
  h+='<div class="gm-card"><h3>💰 Mes contributions <span class="sp"></span>'+curSeg()+'</h3><div class="gm-kp"><div class="gm-k"><b>'+E(fm(sm.tot))+'</b><span>Ce mois · '+sm.n+' versement'+(sm.n>1?'s':'')+'</span></div><div class="gm-k"><b>'+E(fm(sy.tot))+'</b><span>Cette année · '+sy.n+' versements</span></div></div>'+barsHTML(6)+'<div class="gm-row" style="margin-top:8px"><span class="gm-mut">6 derniers mois</span><span class="gm-sp"></span><button class="gm-btn sec" data-act="tab" data-v="contrib">Voir le détail</button></div></div>';
  h+='<div class="gm-card"><h3>⚡ Actions rapides</h3><div class="gm-qa"><button class="gm-q" data-act="tab" data-v="pay"><i>💳</i>Payer</button><button class="gm-q" data-act="chat" data-v="pasteur"><i>✝️</i>Pasteur</button><button class="gm-q" data-act="newreq"><i>📋</i>Demande</button><button class="gm-q" data-act="chat" data-v="finance"><i>💰</i>Finance</button><button class="gm-q" data-act="hym"><i>🎶</i>Hymnes</button></div></div>';
  if(CFG.live)h+=cardBlock(false)+'<div style="text-align:center;margin:-4px 0 12px"><button class="gm-btn sec" data-act="card">🪪 Agrandir ma carte</button></div>';
  var pend=[];S.reqs.forEach(function(r){var k=kindOf(r.kind);pend.push({ic:k.ic,t:k.l,s:k.steps[r.step],fin:r.step>=k.steps.length-1,d:r.d})});S.pays.forEach(function(p){pend.push({ic:'💳',t:'Paiement '+catOf(p.cat).label,s:p.steps[p.step],fin:p.step>=p.steps.length-1,d:p.d})});
  pend.sort(function(a,b){return (a.fin?1:0)-(b.fin?1:0)});
  h+='<div class="gm-card"><h3>📍 Suivi de mes demandes <span class="sp"></span><button class="gm-btn sec" data-act="tab" data-v="dos">Tout voir</button></h3>'+(pend.length?pend.slice(0,3).map(function(p){return '<div class="gm-li"><div class="gm-ic">'+p.ic+'</div><div class="m"><b>'+E(p.t)+'</b><span>'+E(p.s)+'</span></div>'+pill(p.fin?'Terminé':'En cours',p.fin?'ok':'w')+'</div>'}).join(''):'<div class="gm-empty">Aucune demande en cours.</div>')+'</div>';
  if(ME.dept){var up=ACTS.filter(function(a){return a.b>=TODAY}).sort(function(a,b){return a.a<b.a?-1:1})[0];
    if(up)h+='<div class="gm-card"><h3>📅 Prochaine activité · '+E(ME.dept)+'</h3><div class="gm-li"><div class="gm-ic">🎯</div><div class="m"><b>'+E(up.t)+'</b><span>'+E(fd(up.a))+(up.b!==up.a?' → '+E(fd(up.b)):'')+' · '+E(up.lieu)+'</span></div>'+pill(up.a<=TODAY?'En cours':'À venir',up.a<=TODAY?'w':'')+'</div></div>'}
  h+='<div class="gm-card" style="background:var(--soft)"><div class="gm-mut" style="font-style:italic">« Apportez à la maison du trésor toute la dîme… » — Malachie 3:10</div></div>';
  return h;
}
function vContrib(){
  var r=perRange(),su=sums(r),h='';
  h+='<div class="gm-card"><div class="gm-seg">'+[['mois','Mois'],['trim','3 mois'],['annee','Année'],['tout','Tout'],['perso','Période']].map(function(x){return '<button data-act="per" data-v="'+x[0]+'" aria-pressed="'+(S.per===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  if(S.per==='perso')h+='<div class="gm-row" style="margin-bottom:10px"><label class="gm-fld" style="flex:1;margin:0">Du<input type="date" data-in="from" value="'+E(S.from)+'"></label><label class="gm-fld" style="flex:1;margin:0">Au<input type="date" data-in="to" value="'+E(S.to)+'"></label></div>';
  h+='<div class="gm-row" style="margin-bottom:8px"><span class="gm-mut">Votre contribution pour '+E(perLabel())+'</span><span class="gm-sp"></span>'+curSeg()+'</div><div class="gm-donut">'+donutHTML(su)+legHTML(su)+'</div></div>';
  h+='<div class="gm-card"><h3>📊 Évolution mensuelle</h3>'+barsHTML(8)+'</div>';
  var list=S.tx.filter(function(t){return inRange(t,r)&&(S.catF==='all'||t.cat===S.catF)&&(!catOf(t.cat).need||ME[catOf(t.cat).need])});
  h+='<div class="gm-card"><h3>🧾 Détail des versements <span class="sp"></span><span class="gm-mut">'+list.length+'</span></h3><div class="gm-cats" style="margin-bottom:8px"><button class="gm-cat" data-act="catf" data-v="all" aria-pressed="'+(S.catF==='all')+'">Tous</button>'+myCats().map(function(c){return '<button class="gm-cat" data-act="catf" data-v="'+c.id+'" aria-pressed="'+(S.catF===c.id)+'">'+c.ic+' '+E(c.label)+'</button>'}).join('')+'</div>'+
   (list.length?list.slice(0,40).map(function(t){var c=catOf(t.cat);return '<div class="gm-li"><div class="gm-ic" style="background:'+c.col+'22">'+c.ic+'</div><div class="m"><b>'+E(c.label)+'</b><span>'+E(fd(t.d))+' · '+E(t.via)+' · '+E(t.ref)+'</span></div><div class="a">'+E(fm(t.amt))+'<small>'+E(t.st)+'</small><button class="gm-btn sec" style="padding:2px 9px;font-size:12px;margin-top:4px" data-act="rcp" data-v="'+E(t.id)+'">🧾 Reçu</button></div></div>'}).join('')+(list.length>40?'<div class="gm-empty">… et '+(list.length-40)+' autres versements</div>':''):'<div class="gm-empty">Aucun versement pour cette période.</div>')+'</div>';
  h+='<div class="gm-mut" style="text-align:center;margin:6px 0 16px">Un doute sur un montant ? <button class="gm-btn sec" data-act="chat" data-v="finance">💬 Écrire à la finance</button></div>';
  return h;
}
function vPay(){
  var P=S.pay,h='';
  h+='<div class="gm-card"><h3>💳 Payer avec Gegiss Pay</h3><div class="gm-fld">Que souhaitez-vous donner ?<div class="gm-cats">'+myCats().map(function(c){return '<button class="gm-cat" data-act="pcat" data-v="'+c.id+'" aria-pressed="'+(P.cat===c.id)+'">'+c.ic+' '+E(c.label)+'</button>'}).join('')+'</div></div>'+
   '<div class="gm-fld">Montant<div class="gm-row"><input type="number" inputmode="decimal" min="0" step="any" placeholder="0" data-in="pamt" value="'+E(P.amt)+'" style="flex:1"><div class="gm-seg" style="margin:0"><button data-act="pcur" data-v="USD" aria-pressed="'+(P.cur==='USD')+'">$</button><button data-act="pcur" data-v="CDF" aria-pressed="'+(P.cur==='CDF')+'">FC</button></div></div><div class="gm-amts">'+(P.cur==='USD'?[5,10,20,50,100]:[5000,10000,20000,50000,100000]).map(function(a){return '<button data-act="pq" data-v="'+a+'">'+a.toLocaleString('fr-FR')+'</button>'}).join('')+'</div></div>'+
   '<div class="gm-fld">Moyen de paiement mobile<div class="gm-ops">'+OPS.map(function(o){return '<button class="gm-op" data-act="pop" data-v="'+o.id+'" aria-pressed="'+(P.op===o.id)+'"><b style="background:'+o.c+'">'+o.s+'</b>'+E(o.n)+'</button>'}).join('')+'</div></div>'+
   '<label class="gm-fld">Numéro à débiter<input type="tel" inputmode="tel" data-in="ptel" value="'+E(P.tel)+'" placeholder="+243 …"></label>'+
   '<button class="gm-btn blk" data-act="paygo">Continuer →</button><div class="gm-mut" style="margin-top:8px;text-align:center">🔒 Vous validez le paiement sur votre téléphone avec votre code secret.</div></div>';
  h+='<div class="gm-sec">Suivi de mes paiements</div>';
  h+=S.pays.length?S.pays.map(function(p){var c=catOf(p.cat),op=OPS.filter(function(o){return o.id===p.op})[0],open=S.open['p'+p.id]!==false&&p.step<p.steps.length-1||S.open['p'+p.id];
    return '<div class="gm-card"><div class="gm-li" style="border:0;padding:0"><div class="gm-ic">'+c.ic+'</div><div class="m"><b>'+E(c.label)+' · '+E(fm(p.usd,p.cur))+'</b><span>'+E(op.n)+' · '+E(fd(p.d))+'</span></div>'+pill(p.step>=p.steps.length-1?'Terminé':'En cours',p.step>=p.steps.length-1?'ok':'w')+'</div>'+tlHTML(p.steps,p.step>=p.steps.length-1?p.steps.length:p.step)+'</div>'}).join(''):'<div class="gm-card gm-empty">Vos paiements effectués avec Gegiss Pay apparaîtront ici, étape par étape, jusqu’au reçu.</div>';
  return h;
}
function vDos(){
  var h='<div class="gm-seg"><button data-act="seg" data-v="req" aria-pressed="'+(S.seg==='req')+'">📋 Mes demandes</button>'+(ME.dept?'<button data-act="seg" data-v="act" aria-pressed="'+(S.seg==='act')+'">📅 Activités</button>':'')+'</div>';
  if(S.seg==='act'&&ME.dept){
    h+='<div class="gm-card"><h3>👥 '+E(ME.dept)+'</h3><div class="gm-mut">Mon rôle : '+E(ME.deptRole)+'</div></div><div class="gm-seg">'+[['now','En cours'],['next','À venir'],['past','Passées']].map(function(x){return '<button data-act="aseg" data-v="'+x[0]+'" aria-pressed="'+(S.actSeg===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
    var L=ACTS.filter(function(a){return S.actSeg==='now'?(a.a<=TODAY&&a.b>=TODAY):S.actSeg==='next'?a.a>TODAY:a.b<TODAY}).sort(function(a,b){return S.actSeg==='past'?(a.a<b.a?1:-1):(a.a<b.a?-1:1)});
    h+=L.length?L.map(function(a){return '<div class="gm-card"><div class="gm-li" style="border:0;padding:0"><div class="gm-ic">🎯</div><div class="m"><b>'+E(a.t)+'</b><span>'+E(fd(a.a))+(a.b!==a.a?' → '+E(fd(a.b)):'')+' · '+E(a.lieu)+'</span><span>Mon rôle : '+E(a.rol)+'</span></div></div></div>'}).join(''):'<div class="gm-card gm-empty">Aucune activité dans cette catégorie.</div>';
    var r=perRange(),su=sums(r);
    h+='<div class="gm-card"><h3>💝 Ma contribution · '+E(perLabel())+'</h3><div class="gm-seg">'+[['mois','Mois'],['trim','3 mois'],['annee','Année']].map(function(x){return '<button data-act="per" data-v="'+x[0]+'" aria-pressed="'+(S.per===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+myCats().map(function(c){return '<div class="gm-li"><div class="gm-ic">'+c.ic+'</div><div class="m"><b>'+E(c.label)+'</b></div><div class="a">'+E(fm(su.by[c.id]))+'</div></div>'}).join('')+'<div class="gm-li"><div class="m"><b>Total</b></div><div class="a" style="color:var(--acc)">'+E(fm(su.tot))+'</div></div></div>';
    return h;
  }
  h+='<button class="gm-btn blk" data-act="newreq" style="margin-bottom:12px">＋ Nouvelle demande</button>';
  h+=S.reqs.length?S.reqs.slice().sort(function(a,b){return b.at-a.at}).map(function(r){var k=kindOf(r.kind),fin=r.step>=k.steps.length-1,open=!!S.open['r'+r.id];
    return '<div class="gm-card"><button class="gm-li" style="border:0;padding:0;width:100%;background:none;text-align:left" data-act="tog" data-v="r'+r.id+'"><div class="gm-ic">'+k.ic+'</div><div class="m"><b>'+E(r.subject||k.l)+'</b><span>'+E(k.l)+' · '+E(k.to)+' · '+E(fd(r.d))+'</span></div>'+pill(fin?'Terminé':k.steps[r.step],fin?'ok':'w')+'</button>'+(open?tlHTML(k.steps,fin?k.steps.length:r.step)+(r.msg?'<div class="gm-mut" style="margin-top:4px">« '+E(r.msg)+' »</div>':''):'')+'</div>'}).join(''):'<div class="gm-card gm-empty">Aucune demande pour le moment.<br>Transfert, déplacement, mise à disposition, document… tout se suit ici, jusqu’à la réponse.</div>';
  return h;
}
function vMsg(){
  var ids=Object.keys(S.convs).sort(function(a,b){var A=S.convs[a],B=S.convs[b],ta=A.msgs.length?A.msgs[A.msgs.length-1].t:0,tb=B.msgs.length?B.msgs[B.msgs.length-1].t:0;return tb-ta});
  var f=S.msgFilter.toLowerCase();
  var h='<div class="gm-card" style="padding:8px"><div class="gm-fld" style="margin:0"><input type="search" placeholder="🔍 Rechercher une discussion…" data-in="mf" value="'+E(S.msgFilter)+'"></div></div><div class="gm-card" style="padding:4px 12px">';
  var any=false;
  ids.forEach(function(id){var c=S.convs[id];if(f&&c.name.toLowerCase().indexOf(f)<0)return;any=true;var l=c.msgs[c.msgs.length-1];
    h+='<button class="gm-cv" data-act="chat" data-v="'+E(id)+'"><div class="gm-cav" style="background:'+c.col+'">'+c.em+'</div><div class="m"><b>'+E(c.name)+'<em>'+(l?E(fdt(l.t)):'')+'</em></b><span>'+(l?E(l.me?'Vous : ':'')+E(prev(l)):E(c.role))+'</span></div>'+(c.unread?'<span class="gm-un">'+c.unread+'</span>':'')+'</button>'});
  h+=(any?'':'<div class="gm-empty">Aucune discussion trouvée.</div>')+'</div>';
  if(SRV){var mm=(S.mem&&S.mem.list)||[],fm2=mm.filter(function(x){return !f||x.nom.toLowerCase().indexOf(f)>=0}),lim=f?100:40;
    h+='<div class="gm-sec" style="margin:12px 4px 4px">Membres de mon église'+(mm.length?' ('+mm.length+')':'')+'</div><div class="gm-card" style="padding:4px 12px">'+
      (S.mem&&S.mem.ok?(fm2.length?fm2.slice(0,lim).map(function(x){return '<button class="gm-cv" data-act="mem" data-v="'+x.id+'"><div class="gm-cav" style="background:#475569">'+E(ini2(x.nom))+'</div><div class="m"><b>'+E(x.nom)+'</b><span>Membre de mon église · toucher pour écrire</span></div></button>'}).join('')+(fm2.length>lim?'<div class="gm-empty">'+(fm2.length-lim)+' autres : utilisez la recherche ci-dessus.</div>':''):'<div class="gm-empty">Aucun membre trouvé.</div>'):'<div class="gm-empty">Chargement des membres…</div>')+'</div>'}
  h+='<button class="gm-fab" data-act="find" aria-label="Nouvelle discussion">✏️</button>';
  return h;
}
function prev(m){return m.type==='sticker'?'🏷️ Sticker : '+(m.s?m.s[1]:''):m.type==='voice'?'🎤 Message vocal':m.type==='image'?'📷 Photo':m.text}
function loadingHTML(){return '<div style="min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center"><div><div class="gm-spin"></div><div style="font-weight:700;margin-top:14px">Chargement de votre espace…</div><div class="gm-mut" style="margin-top:6px">Vos données réelles se chargent, un instant.</div>'+(S.slow?'<div class="gm-mut" style="margin-top:12px">La connexion est lente.</div><button class="gm-btn sec" style="margin-top:8px" onclick="location.reload()">Réessayer</button>':'')+'</div></div>'}
function render(){
  applyTheme();
  if(SRV&&!CFG.live){root.innerHTML=loadingHTML();return}
  var v=S.tab==='home'?vHome():S.tab==='contrib'?vContrib():S.tab==='pay'?vPay():S.tab==='msg'?vMsg():S.tab==='srv'?vSrv():vDos();
  var nav=[['home','🏠','Accueil'],['contrib','💰','Contributions'],['pay','💳','Payer'],['msg','💬','Messages'],['dos','📁','Dossier'],['srv','🧰','Services']];
  var ur=unreadAll();
  root.innerHTML=(CFG.live?'<div class="gm-demo">CONNECTÉ · données réelles de votre église</div>':(CFG.demo?'<div class="gm-demo">APERÇU · données de démonstration · aucun argent réel</div>':''))+hero()+'<main class="gm-main">'+v+'</main><div class="gm-nav"><div>'+nav.map(function(n){return '<button class="gm-nb" data-act="tab" data-v="'+n[0]+'" aria-current="'+(S.tab===n[0])+'"><i>'+n[1]+'</i>'+n[2]+(n[0]==='msg'&&ur?'<span class="gm-badge" style="top:0;right:calc(50% - 22px)">'+ur+'</span>':'')+'</button>'}).join('')+'</div></div>';
  if(S.tab==='srv'&&window.GMSRV)GMSRV.mountAll(root);
}

/* ───────────── Fenêtres (feuilles) ───────────── */
var sheetEl=null,sheetFn=null;
function closeSheet(){if(sheetEl){sheetEl.remove();sheetEl=null;sheetFn=null}}
function openSheet(title,fn){closeSheet();var o=document.createElement('div');o.className='gm-ov';o.innerHTML='<div class="gm-sheet" role="dialog" aria-label="'+E(title)+'"><h2>'+E(title)+'<button class="gm-x" data-act="close" aria-label="Fermer">✕</button></h2><div class="gm-sb"></div></div>';document.body.appendChild(o);sheetEl=o;sheetFn=fn;fn(o.querySelector('.gm-sb'));o.addEventListener('click',function(e){if(e.target===o)closeSheet()})}
function refreshSheet(){if(sheetEl&&sheetFn)sheetFn(sheetEl.querySelector('.gm-sb'))}
function uid(){return Math.random().toString(36).slice(2,9)}

function sheetNotes(){
  S.notes.forEach(function(n){n.seen=true});render();if(LV)G.req('espace_membre.php','notif_read',{body:{all:true}}).then(function(){G.refresh()});
  openSheet('🔔 Notifications',function(b){b.innerHTML=S.notes.length?S.notes.map(function(n){return '<div class="gm-li"><div class="gm-ic">🔔</div><div class="m"><b>'+E(n.t)+'</b><span>'+E(fdt(n.at))+'</span></div></div>'}).join(''):'<div class="gm-empty">Aucune notification.</div>'});
}
function sheetNewReq(){
  var kinds=REQ_KINDS.filter(function(k){return !k.dept||ME.dept});
  openSheet('📋 Nouvelle demande',function(b){
    b.innerHTML='<label class="gm-fld">Type de demande<select data-in="rk">'+kinds.map(function(k){return '<option value="'+k.id+'">'+k.ic+' '+E(k.l)+'</option>'}).join('')+'</select></label><div class="gm-mut" id="gm-rto" style="margin:-6px 0 12px"></div><label class="gm-fld">Objet<input type="text" data-in="rs" maxlength="120" placeholder="Ex. : Transfert vers Lubumbashi"></label><div id="gm-rx"></div><label class="gm-fld">Message<textarea rows="4" data-in="rm" maxlength="800" placeholder="Expliquez votre demande…"></textarea></label><button class="gm-btn blk" data-act="reqsend">Envoyer la demande</button>';
    reqKindChange();
  });
}
function reqKindChange(){
  var s=document.querySelector('[data-in=rk]');if(!s)return;var k=kindOf(s.value),t=document.getElementById('gm-rto'),x=document.getElementById('gm-rx');
  if(t)t.textContent='Sera envoyée à : '+k.to;
  if(x)x.innerHTML=k.id==='fonds'?'<label class="gm-fld">Montant demandé (USD)<input type="number" inputmode="decimal" min="0" data-in="ra" placeholder="0"></label><label class="gm-fld">Activité concernée<select data-in="rc">'+ACTS.filter(function(a){return a.b>=TODAY}).map(function(a){return '<option>'+E(a.t)+'</option>'}).join('')+'</select></label>':'';
}
function sendReq(){
  if(LV){sendReqLive();return}
  var k=kindOf(document.querySelector('[data-in=rk]').value),subj=(document.querySelector('[data-in=rs]').value||'').trim(),msg=(document.querySelector('[data-in=rm]').value||'').trim();
  if(!msg){toast('Écrivez un message pour votre demande.');return}
  var extra='';if(k.id==='fonds'){var a=+(document.querySelector('[data-in=ra]')||{}).value;if(!(a>0)){toast('Indiquez le montant demandé.');return}extra=' — '+a+' USD pour « '+document.querySelector('[data-in=rc]').value+' »'}
  var r={id:uid(),kind:k.id,subject:(subj||k.l)+extra,msg:msg,d:TODAY,at:Date.now(),step:0};S.reqs.push(r);S.open['r'+r.id]=true;S.seg='req';
  note('Demande envoyée : '+k.l);closeSheet();S.tab='dos';render();toast('Demande envoyée à : '+k.to);
  var iv=setInterval(function(){if(r.step>=k.steps.length-1){clearInterval(iv);return}r.step++;note(k.l+' : '+k.steps[r.step]);if(S.tab==='dos'||S.tab==='home')render();else render()},7000);
}

/* ───────────── Gegiss Pay (simulation) ───────────── */
function sheetPayConfirm(){
  var P=S.pay,amt=+P.amt,c=catOf(P.cat),o=OPS.filter(function(x){return x.id===P.op})[0],digits=String(P.tel).replace(/\D/g,'');
  if(!(amt>0)){toast('Indiquez le montant à payer.');return}
  if(digits.length<9){toast('Numéro de téléphone incomplet.');return}
  var usd=P.cur==='USD'?amt:amt/CFG.rate;
  openSheet('Confirmer le paiement',function(b){
    b.innerHTML='<div class="gm-card"><div class="gm-li"><div class="gm-ic">'+c.ic+'</div><div class="m"><b>'+E(c.label)+'</b><span>Église : '+E(ME.eglise)+'</span></div><div class="a">'+E(fm(usd,P.cur))+'</div></div><div class="gm-li"><div class="gm-ic" style="background:'+o.c+';color:#fff;font-size:12px;font-weight:800">'+o.s+'</div><div class="m"><b>'+E(o.n)+'</b><span>'+E(P.tel)+'</span></div></div></div>'+(CFG.demo?'<div class="gm-mut" style="margin-bottom:10px">Simulation : aucun argent réel n’est débité.</div>':'')+'<button class="gm-btn blk" data-act="payok">✅ Confirmer et payer</button>';
  });
}
function startPay(){
  if(LV){startPayLive();return}
  var P=S.pay,o=OPS.filter(function(x){return x.id===P.op})[0],usd=P.cur==='USD'?+P.amt:+P.amt/CFG.rate;
  var p={id:uid(),cat:P.cat,op:P.op,tel:P.tel,cur:P.cur,usd:usd,d:TODAY,at:Date.now(),step:0,steps:['Demande créée','Envoyée à '+o.n,'Validation sur votre téléphone (code secret)','Paiement confirmé','Reçu par la finance','Reçu émis']};
  S.pays.unshift(p);S.pay.amt='';
  openSheet('Paiement en cours',function(b){b.innerHTML='<div class="gm-card"><div class="gm-li" style="border:0;padding:0"><div class="gm-ic">'+catOf(p.cat).ic+'</div><div class="m"><b>'+E(catOf(p.cat).label)+' · '+E(fm(p.usd,p.cur))+'</b><span>'+E(o.n)+'</span></div>'+pill(p.step>=p.steps.length-1?'Terminé':'En cours',p.step>=p.steps.length-1?'ok':'w')+'</div>'+tlHTML(p.steps,p.step>=p.steps.length-1?p.steps.length:p.step)+'</div>'+(p.step>=p.steps.length-1?'<button class="gm-btn blk" data-act="close">Fermer</button>':'<div class="gm-mut" style="text-align:center">Vous pouvez fermer : le suivi continue dans « Payer ».</div>')});
  render();
  var iv=setInterval(function(){p.step++;
    if(p.step>=p.steps.length-1){clearInterval(iv);S.tx.unshift({id:'T'+uid(),d:TODAY,cat:p.cat,amt:Math.round(p.usd*100)/100,via:o.n,ref:'GP-'+(100000+((Math.random()*899999)|0)),st:'Reçu'});note('Paiement reçu : '+catOf(p.cat).label+' · '+fm(p.usd,p.cur)+' — merci !');toast('Paiement reçu. Merci ! 🙏')}
    refreshSheet();render()},1800);
}

/* ───────────── Messagerie ───────────── */
var EMO={'😀':['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','😉','😍','🥰','😘','😋','😎','🤗','🤔','😐','😴','😢','😭','😮','😱','😡','🥳','🤩','😌','🙃','😏','🤭'],
 '👍':['👍','👎','👏','🙌','🙏','🤝','💪','✌️','🤞','👌','👋','🤲','🫶','☝️','👆','👇','👉','👈','✋','🖐️','✊','👊','🤙','🫡'],
 '❤️':['❤️','🧡','💛','💚','💙','💜','🖤','🤍','💖','💗','💓','💞','💕','💝','🔥','✨','🌟','⭐','🎉','🎊','🎁','🌹','🌷','🌸'],
 '⛪':['⛪','✝️','🕊️','📖','🎶','🎵','🙏','🛐','🕯️','🌅','🌈','☀️','🌙','⭐','🍞','🍇','🕍','🏠','🎤','🎸','🥁','🎹','👑','📿']};
var STK=[['🙏','Amen !','#0f766e,#14b8a6'],['🙌','Alléluia','#c98a05,#f2c45a'],['❤️','Merci','#d6336c,#f783ac'],['✝️','Dieu vous bénisse','#3b6fd4,#74a7ff'],['🕊️','Paix du Seigneur','#2f9e44,#69db7c'],['🎶','Bon sabbat !','#9b51e0,#c084fc'],['🤝','Bien reçu','#e0573d,#ff8a65'],['😊','À bientôt','#0b7285,#3bc9db'],['💪','Courage','#5f3dc4,#9775fa'],['🌅','Bonjour','#e8590c,#ffa94d'],['😴','Bonne nuit','#1c3d5a,#4a7fb0'],['👏','Bravo','#c92a2a,#ff6b6b']];
function stkHTML(s){return '<div class="gm-st" style="background:linear-gradient(135deg,'+s[2]+')"><i>'+s[0]+'</i><span>'+E(s[1])+'</span></div>'}
var CALL_MSG='Ce service n’est pas encore configuré, merci d’entrer en contact avec l’administrateur système.';
var REPL={pasteur:['Paix du Seigneur. Je prends note de votre message.','Merci de m’avoir écrit. Passez me voir après le culte si possible.','Je prie pour vous et votre famille. 🙏'],secret:['Bien reçu. Nous traitons votre demande et vous répondons sous 48 h.','Merci. Pouvez-vous préciser la date concernée ?'],finance:['Bonjour, je vérifie votre contribution et je reviens vers vous.','Votre relevé est à jour : vous pouvez le consulter dans « Contributions ».'],def:['Amen ! 🙏','Merci, Dieu te bénisse.','D’accord, à dimanche !','😊']};
function initConvs(){
  var h=3600000,n=Date.now();
  if(SRV)return;
  CONTACTS.forEach(function(c){S.convs[c.id]={id:c.id,name:c.name,role:c.role,em:c.em,col:c.col,kind:c.kind,msgs:[],unread:0}});
  S.convs.pasteur.msgs=[{id:uid(),me:false,type:'text',text:'Paix du Seigneur frère Jean-Pierre. Comment puis-je vous aider ?',t:n-26*h}];
  S.convs.secret.msgs=[{id:uid(),me:false,type:'text',text:'Bonjour, votre attestation de membre est prête au secrétariat.',t:n-5*h}];S.convs.secret.unread=1;
  S.convs.finance.msgs=[{id:uid(),me:false,type:'text',text:'Votre dîme du mois dernier est bien enregistrée. Merci !',t:n-50*h}];
  S.convs.g_eglise.msgs=[{id:uid(),me:false,type:'text',text:'Ruth : Répétition de la chorale samedi à 15h 🎵',t:n-3*h},{id:uid(),me:false,type:'sticker',s:STK[1],t:n-2*h}];S.convs.g_eglise.unread=2;
}
function chatGo(id){if(S.convs[id]){openChat(id);return}if(!SRV)return;toast('Connexion à la messagerie…');
  loadThreads().then(function(ok){if(ok&&S.convs[id]){LV=true;openChat(id)}else toast('Messagerie indisponible pour le moment. Réessayez dans un instant.')})}
function ensureConv(id,name,role,em,col){if(!S.convs[id])S.convs[id]={id:id,name:name,role:role,em:em,col:col,kind:'member',msgs:[],unread:0};return S.convs[id]}
function tickHTML(m){if(!m.me)return '';return '<span class="tk'+(m.st==='read'?' rd':'')+'">'+(m.st==='sent'?'✓':'✓✓')+'</span>'}
function msgHTML(m){
  var meta='<div class="mt">'+E(fdt(m.t))+tickHTML(m)+'</div>',cls=m.me?'me':'th';
  if(m.type==='sticker')return '<div class="gm-b st '+cls+'">'+stkHTML(m.s)+'</div>';
  var body='';
  if(m.type==='text')body=E(m.text).replace(/\n/g,'<br>');
  else if(m.type==='image')body='<img src="'+E(m.url)+'" alt="Photo envoyée">';
  else{var bars='';for(var i=0;i<28;i++){var hh=6+Math.abs(Math.sin(i*1.7+m.id.length*3))*18;bars+='<i style="height:'+hh.toFixed(0)+'px"></i>'}body='<div class="gm-vn"><button data-ch="play" data-id="'+E(m.id)+'" aria-label="Écouter">▶</button><div class="gm-wv" id="wv-'+E(m.id)+'">'+bars+'</div><span class="gm-mut">'+E(String(Math.floor(m.dur/60))+':'+p2(Math.round(m.dur%60)))+'</span></div>'}
  return '<div class="gm-b '+cls+'">'+body+meta+'</div>';
}
function paintMsgs(typing){
  var c=S.convs[S.chat],box=document.querySelector('#gm-chat .gm-msgs');if(!c||!box)return;
  var h='',last='';c.msgs.forEach(function(m){var d=ymd(new Date(m.t));if(d!==last){last=d;h+='<div class="gm-day">'+(d===TODAY?'Aujourd’hui':fd(d))+'</div>'}h+=msgHTML(m)});
  if(typing)h+='<div class="gm-typ">écrit…</div>';
  box.innerHTML=h;box.scrollTop=box.scrollHeight;
  var st=document.querySelector('#gm-chat .gm-ch .t span');if(st)st.textContent=typing?'écrit…':(c.kind==='staff'?'en ligne':c.kind==='group'?'Groupe · membres de mon église':c.role);
}
var rec=null,pk=null,audio=null;
function openChat(id){
  var c=S.convs[id];if(!c)return;S.chat=id;c.unread=0;closeSheet();
  var el=document.getElementById('gm-chat');if(el)el.remove();
  el=document.createElement('div');el.id='gm-chat';el.className='gm-chat';
  el.innerHTML='<div class="gm-ch"><button data-ch="back" aria-label="Retour">←</button><div class="gm-cav" style="background:'+c.col+'">'+c.em+'</div><div class="t"><b>'+E(c.name)+'</b><span></span></div><button data-ch="call" aria-label="Appeler" title="Appeler">📞</button></div><div class="gm-msgs"></div><div id="gm-pk"></div><div class="gm-comp" id="gm-comp"></div>';
  document.body.appendChild(el);composer();paintMsgs(false);if(LV&&c.th)liveOpen(c);
  render();
}
function composer(){
  var cp=document.getElementById('gm-comp');if(!cp)return;
  if(rec){cp.innerHTML='<button class="gm-snd" style="background:#6b7280" data-ch="reccancel" aria-label="Annuler">🗑️</button><div class="gm-recbar"><i></i><span id="gm-rt">0:00</span><span class="gm-mut">Enregistrement…</span></div><button class="gm-snd" data-ch="recsend" aria-label="Envoyer">➤</button>';return}
  cp.innerHTML='<div class="gm-in"><button data-ch="emoji" aria-label="Emojis et stickers">😊</button><textarea rows="1" placeholder="Message" data-in="ct"></textarea><button data-ch="attach" aria-label="Joindre une photo">📎</button></div><button class="gm-snd" data-ch="send" id="gm-sb" aria-label="Envoyer">🎤</button><input type="file" accept="image/*" id="gm-file" style="display:none">';
}
function closeChat(){clearInterval(lvIv);var el=document.getElementById('gm-chat');if(el)el.remove();S.chat=null;pk=null;if(rec)cancelRec();if(audio){audio.pause();audio=null};render()}
function pushMsg(c,m){if(LV&&c.th){liveSend(c,m);return}if(SRV){toast('Messagerie indisponible pour le moment : message non envoyé. Réessayez.');return}m.id=uid();m.t=Date.now();c.msgs.push(m);if(m.me){m.st='sent';setTimeout(function(){m.st='delivered';if(S.chat===c.id)paintMsgs(false)},700);setTimeout(function(){m.st='read';if(S.chat===c.id)paintMsgs(false)},1700)}paintMsgs(false);scheduleReply(c)}
var replyT=null;
function scheduleReply(c){
  clearTimeout(replyT);
  replyT=setTimeout(function(){
    if(S.chat===c.id)paintMsgs(true);
    setTimeout(function(){var pool=REPL[c.id]||REPL.def,t=pool[(Math.random()*pool.length)|0];c.msgs.push({id:uid(),me:false,type:'text',text:(c.kind==='group'?'Daniel : ':'')+t,t:Date.now()});if(S.chat===c.id)paintMsgs(false);else{c.unread=(c.unread||0)+1;render()}},1600);
  },800);
}
function sendText(){
  var ta=document.querySelector('#gm-comp textarea');if(!ta)return;var t=ta.value.trim();if(!t)return;
  ta.value='';ta.style.height='';syncSend();pushMsg(S.convs[S.chat],{me:true,type:'text',text:t});
}
function syncSend(){var ta=document.querySelector('#gm-comp textarea'),b=document.getElementById('gm-sb');if(!ta||!b)return;b.textContent=ta.value.trim()?'➤':'🎤'}
function showPicker(tab){
  var box=document.getElementById('gm-pk');if(!box)return;
  if(!tab){pk=null;box.innerHTML='';return}
  pk=tab;var keys=Object.keys(EMO),isS=tab==='stk';
  box.innerHTML='<div class="gm-pick"><div class="tb">'+keys.map(function(k){return '<button data-ch="pk" data-v="'+k+'" aria-pressed="'+(tab===k)+'">'+k+'</button>'}).join('')+'<button data-ch="pk" data-v="stk" aria-pressed="'+isS+'" aria-label="Stickers">🏷️</button></div><div class="gr'+(isS?' stk':'')+'">'+(isS?STK.map(function(s,i){return '<button data-ch="stk" data-v="'+i+'">'+stkHTML(s)+'</button>'}).join(''):EMO[tab].map(function(e){return '<button data-ch="emo" data-v="'+e+'">'+e+'</button>'}).join(''))+'</div></div>';
}
function startRec(){
  var t0=Date.now(),r={t0:t0,rec:null,chunks:[],stream:null,sim:false,iv:null};rec=r;composer();
  r.iv=setInterval(function(){var s=Math.floor((Date.now()-t0)/1000),el=document.getElementById('gm-rt');if(el)el.textContent=Math.floor(s/60)+':'+p2(s%60)},300);
  if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder){
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){if(rec!==r){st.getTracks().forEach(function(x){x.stop()});return}r.stream=st;r.rec=new MediaRecorder(st);r.rec.ondataavailable=function(e){if(e.data&&e.data.size)r.chunks.push(e.data)};r.rec.start()}).catch(function(){r.sim=true;toast('Micro non autorisé : note vocale simulée.')});
  }else{r.sim=true;toast('Micro indisponible sur cette page : note vocale simulée.')}
}
function stopRecTracks(r){clearInterval(r.iv);if(r.stream)r.stream.getTracks().forEach(function(x){x.stop()})}
function cancelRec(){if(!rec)return;var r=rec;rec=null;try{if(r.rec&&r.rec.state!=='inactive')r.rec.stop()}catch(e){}stopRecTracks(r);composer()}
function sendRec(){
  if(!rec)return;var r=rec,dur=Math.max(1,(Date.now()-r.t0)/1000),c=S.convs[S.chat];rec=null;stopRecTracks(r);composer();
  if(r.rec&&r.rec.state!=='inactive'){r.rec.onstop=function(){var b=new Blob(r.chunks,{type:r.rec.mimeType||'audio/webm'});pushMsg(c,{me:true,type:'voice',dur:dur,url:URL.createObjectURL(b)})};r.rec.stop()}
  else pushMsg(c,{me:true,type:'voice',dur:dur,url:''});
}
function playVoice(id){
  var c=S.convs[S.chat],m=null;c.msgs.forEach(function(x){if(x.id===id)m=x});if(!m)return;
  var bars=document.querySelectorAll('#wv-'+id+' i'),btn=document.querySelector('[data-ch=play][data-id="'+id+'"]');
  if(audio&&audio.__id===id){audio.pause();audio=null;if(btn)btn.textContent='▶';return}
  if(audio){audio.pause();audio=null}
  function paint(f){bars.forEach(function(b,i){b.className=i/bars.length<=f?'on':''})}
  if(m.url){audio=new Audio(m.url);audio.__id=id;if(btn)btn.textContent='⏸';audio.ontimeupdate=function(){paint(audio.currentTime/(audio.duration||m.dur))};audio.onended=function(){audio=null;paint(0);if(btn)btn.textContent='▶'};audio.play().catch(function(){});}
  else{var t0=Date.now(),iv=setInterval(function(){var f=(Date.now()-t0)/1000/m.dur;paint(f);if(f>=1){clearInterval(iv);paint(0);if(btn)btn.textContent='▶'}},150);if(btn)btn.textContent='⏸';toast('Note vocale simulée (aucun son enregistré).')}
}
function openCall(){if(LV){liveCall();return}openCall0()}
function openCall0(){
  var c=S.convs[S.chat];if(!c)return;var o=document.createElement('div');o.className='gm-call';o.id='gm-call';
  o.innerHTML='<div class="gm-cav" style="background:'+c.col+'">'+c.em+'</div><h2>'+E(c.name)+'</h2><div id="gm-cs">Appel en cours…</div><button class="end" data-ch="endcall" aria-label="Raccrocher">📞</button>';
  document.body.appendChild(o);
  setTimeout(function(){var s=document.getElementById('gm-cs');if(s){s.innerHTML='<p>'+E(CALL_MSG)+'</p>'}var a=o.querySelector('.gm-cav');if(a)a.style.animation='none'},2600);
}
function sheetFind(){
  if(LV){liveFind();return}
  openSheet('✏️ Nouvelle discussion',function(b){
    var q=(S.find&&S.find.q)||'',all=!!(S.find&&S.find.all),f=q.toLowerCase();
    b.innerHTML='<label class="gm-fld">Rechercher un membre<input type="search" data-in="fq" value="'+E(q)+'" placeholder="Nom du membre…"></label><label class="gm-row" style="margin-bottom:10px;font-size:13px"><input type="checkbox" data-in="fall" '+(all?'checked':'')+'> Chercher aussi dans toutes les églises (serveur central)</label><div class="gm-find">'+
    '<div class="gm-sec" style="margin:4px 0">Mon église</div>'+MEMBERS_LOCAL.filter(function(m){return !f||m[0].toLowerCase().indexOf(f)>=0}).map(function(m){return '<div class="gm-sr"><div class="gm-cav" style="background:'+m[2]+';width:40px;height:40px;font-size:15px">'+m[1]+'</div><div class="m"><b>'+E(m[0])+'</b><span>'+E(ME.eglise)+'</span></div><button class="gm-btn sec" data-act="startm" data-v="'+E(m[0])+'|'+m[1]+'|'+m[2]+'|'+E(ME.eglise)+'">Écrire</button></div>'}).join('')+
    (all?'<div class="gm-sec" style="margin:10px 0 4px">Autres églises (serveur central)</div>'+(f.length>=2?MEMBERS_CENTRAL.filter(function(m){return m[0].toLowerCase().indexOf(f)>=0}).map(function(m){var ini=m[0].split(' ').map(function(x){return x[0]}).join('');return '<div class="gm-sr"><div class="gm-cav" style="background:#475569;width:40px;height:40px;font-size:15px">'+ini+'</div><div class="m"><b>'+E(m[0])+'</b><span>'+E(m[1])+'</span></div><button class="gm-btn sec" data-act="startm" data-v="'+E(m[0])+'|'+ini+'|#475569|'+E(m[1])+'">Écrire</button></div>'}).join('')||'<div class="gm-empty">Aucun membre trouvé.</div>':'<div class="gm-empty">Tapez au moins 2 lettres.</div>')+'<div class="gm-mut">Pour la confidentialité, seuls le nom et l’église sont visibles.</div>':'')+'</div>';
  });
}

/* ───────────── Événements ───────────── */
document.addEventListener('click',function(e){
  var ch=e.target.closest('[data-ch]');
  if(ch){var a=ch.getAttribute('data-ch'),v=ch.getAttribute('data-v');
    if(a==='back')closeChat();else if(a==='call')openCall();else if(a==='endcall'){liveEnd()}else if(a==='callok'){answerCall()}
    else if(a==='emoji')showPicker(pk?null:'😀');
    else if(a==='pk')showPicker(v);
    else if(a==='emo'){var ta=document.querySelector('#gm-comp textarea');if(ta){ta.value+=v;syncSend();ta.focus()}}
    else if(a==='stk'){pushMsg(S.convs[S.chat],{me:true,type:'sticker',s:STK[+v]});showPicker(null)}
    else if(a==='attach'){var f=document.getElementById('gm-file');if(f)f.click()}
    else if(a==='send'){var t=document.querySelector('#gm-comp textarea');if(t&&t.value.trim())sendText();else startRec()}
    else if(a==='reccancel')cancelRec();else if(a==='recsend')sendRec();
    else if(a==='play')playVoice(ch.getAttribute('data-id'));
    return}
  var b=e.target.closest('[data-act]');if(!b)return;var act=b.getAttribute('data-act'),v2=b.getAttribute('data-v');
  switch(act){
    case 'gmxout':if(window.GMSRV)GMSRV.logout();break;
    case 'tab':closeSheet();S.tab=v2;if(v2==='msg'&&SRV&&!(S.mem&&S.mem.ok))loadMembers();if(v2!=='msg')S.msgFilter='';render();window.scrollTo(0,0);break;
    case 'theme':S.theme=S.theme==='nuit'?'aurore':'nuit';lss('gm_theme',S.theme);render();break;
    case 'cur':S.cur=v2;lss('gm_cur',v2);render();break;
    case 'notes':sheetNotes();break;
    case 'close':closeSheet();break;
    case 'per':S.per=v2;render();break;
    case 'catf':S.catF=v2;render();break;
    case 'pcat':S.pay.cat=v2;render();break;
    case 'pcur':S.pay.cur=v2;S.pay.amt='';render();break;
    case 'pq':S.pay.amt=v2;render();break;
    case 'pop':S.pay.op=v2;render();break;
    case 'paygo':sheetPayConfirm();break;
    case 'payok':startPay();break;
    case 'seg':S.seg=v2;render();break;
    case 'aseg':S.actSeg=v2;render();break;
    case 'tog':S.open[v2]=!S.open[v2];render();break;
    case 'newreq':sheetNewReq();break;
    case 'reqsend':sendReq();break;
    case 'chat':chatGo(v2);break;
    case 'mem':memOpen(+v2);break;
    case 'hym':sheetHym();break;
    case 'rcp':sheetReceipt(v2);break;
    case 'rcpclose':closeRcp();break;
    case 'hymclose':closeHym();break;
    case 'hymtab':hymTab(v2);break;
    case 'find':S.find={q:'',all:false};sheetFind();break;
    case 'lfind':liveStart(+v2);break;
    case 'felic':felicite(+v2);break;
    case 'card':sheetCard();break;
    case 'startm':var p=v2.split('|'),id='m_'+p[0].replace(/\W/g,'');ensureConv(id,p[0],p[3],p[1],p[2]);openChat(id);break;
  }
});
document.addEventListener('input',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-in');if(!k)return;
  if(k==='pamt')S.pay.amt=t.value;else if(k==='ptel'){S.pay.tel=t.value;S.pay.telEdit=1}
  else if(k==='mf'){S.msgFilter=t.value;var n=t.value.length;render();var i=root.querySelector('[data-in=mf]');if(i){i.focus();i.setSelectionRange(n,n)}}
  else if(k==='ct'){syncSend();t.style.height='auto';t.style.height=Math.min(110,t.scrollHeight)+'px'}
  else if(k==='fq'){S.find.q=t.value;var n2=t.value.length;sheetFind();var q=document.querySelector('[data-in=fq]');if(q){q.focus();q.setSelectionRange(n2,n2)}if(LV)liveSearch()}
});
document.addEventListener('change',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-in');
  if(k==='from'){S.from=t.value;render()}else if(k==='to'){S.to=t.value;render()}
  else if(k==='rk')reqKindChange();
  else if(k==='fall'){S.find.all=t.checked;sheetFind()}
  else if(t.id==='gm-file'&&t.files&&t.files[0]){var fr=new FileReader();fr.onload=function(){pushMsg(S.convs[S.chat],{me:true,type:'image',url:String(fr.result)})};fr.readAsDataURL(t.files[0]);t.value=''}
});
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&!e.shiftKey&&e.target.getAttribute&&e.target.getAttribute('data-in')==='ct'&&window.innerWidth>700){e.preventDefault();sendText()}
  if(e.key==='Escape'){if(document.getElementById('gm-hym'))closeHym();else if(document.getElementById('gm-call'))document.getElementById('gm-call').remove();else if(sheetEl)closeSheet();else if(S.chat)closeChat()}
});

/* ───────────── Couche SERVEUR (messagerie, appels, carte membre, anniversaires de baptême) ─────────────
   Active uniquement quand le membre est connecté (GMSRV). Sans serveur, la page reste l'aperçu d'origine. */
var LV=false,LVME='',lvIv=null,lvAfter=0,lvStarted=false,CALL=null,INC=null,callOn=null;
function ini2(n){return String(bare(n)||'?').split(/\s+/).map(function(w){return w[0]}).slice(0,2).join('').toUpperCase()}
var lvInit=false;
function liveData(D,first){
  first=first&&!lvInit;if(first)lvInit=true;
  var m=(D.me&&D.me.membre)||{};
  if(m.nom){ME.nom=bare(m.nom);ME.ini=ini2(m.nom);ME.eglise=m.eglise||ME.eglise}
  var L=(D.me&&D.me.finances&&D.me.finances.lignes)||null;
  ME.depuisD=m.depuis||'';ME.depuis=m.depuis?fd(m.depuis):'—';ME.bapteme=m.bapteme||'';ME.naissance=m.naissance||'';ME.sexe=m.sexe||'';
  ME.titre=titleOf(m.nom)||(/^[mh]/i.test(ME.sexe)?'Fr':(/^f/i.test(ME.sexe)?'Sr':''));ME.photo=m.photo||'';ME.fonction=m.fonction||'';ME.qrk=m.qrk||'';ME.cardIssued=m.cardIssued||'';ME.numero=m.numero||'';ME.statut=m.statut||'';ME.tel=m.tel||'';if(!S.pay.telEdit)S.pay.tel=ME.tel;ME.categorie=m.categorie||'';ME.qr=(D.me&&D.me.qr)||null;ME.id=m.id;
  ME.choriste=false;ME.club='';ME.dept=m.departement||'';ME.deptRole=m.fonction||'';
  if(L){S.tx=L.map(function(x,i){var nm=String(x.n||''),c='autre';
    if(/d[iî]me/i.test(nm))c='dime';else if(/offrande/i.test(nm))c='offrande';else if(/[ée]cole|sabbat/i.test(nm))c='ecole';else if(/chorale|chœur|choeur/i.test(nm))c='chorale';else if(/\bJ\.?A\.?\b|club|aventurier/i.test(nm))c='ja';else if(/camp|d[ée]veloppement|construction|temple/i.test(nm))c='dev';
    var v=+x.v||0;if(String(x.dev||'USD').toUpperCase()==='CDF'||String(x.dev).toUpperCase()==='FC')v=v/CFG.rate;
    if(c==='chorale')ME.choriste=true;if(c==='ja')ME.club='Club (J.A.)';
    return{id:'R'+i,d:String(x.d||TODAY).slice(0,10),cat:c,amt:Math.round(v*100)/100,via:nm,ref:'',st:'Reçu'}}).filter(function(t){return t.d<=TODAY}).sort(function(a,b){return a.d<b.d?1:-1})}
  /* demandes réelles (à la place des exemples) */
  var ST={nouvelle:0,en_cours:1};
  S.reqs=((D.me&&D.me.demandes)||[]).map(function(r){var k=({transfert:'transfert',attestation:'document',certificat:'document',visite:'autre',priere:'autre',pastoral:'autre',autre:'autre'})[r.type]||'autre',kk=kindOf(k),fin=/trait|refus/i.test(r.statut||''),st=fin?kk.steps.length-1:Math.min(ST[r.statut]||0,kk.steps.length-2);
    return{id:'d'+r.id,kind:k,subject:r.objet,msg:r.message,d:String(r.date||TODAY).slice(0,10),at:Date.parse(String(r.date||'').replace(' ','T'))||Date.now(),step:st}});
  var dp=m.departements||[],rr=dp.filter(function(x){return x.role==='Responsable'})[0];
  ME.dirs=dp.filter(function(x){return x.role==='Responsable'}).map(function(x){return x.nom});ME.dept=dp.map(function(x){return x.nom}).join(' · ');ME.deptRole=rr?'Responsable':(dp.length?'Membre':'');
  ACTS.length=0;(m.activites||[]).forEach(function(a){ACTS.push({t:a.titre,a:a.date,b:a.fin||a.date,lieu:a.lieu||a.dept||'',rol:a.role||''})});
  S.notes=((D.notifs&&D.notifs.notifications)||[]).slice(0,60).map(function(n){return{t:(n.titre||'Notification')+(n.message?' — '+n.message:''),at:Date.parse(String(n.date||'')+'T08:00:00')||Date.now(),seen:n.lu!==false}});
  S.pays=[];CFG.live=true;CFG.demo=false;LVME='m:'+ME.id;
  if(first)loadMembers();
  if(first){loadThreads().then(function(ok){if(ok){LV=true;if(!lvStarted){lvStarted=true;setInterval(function(){var ae=document.activeElement,typing=ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName);loadThreads().then(function(){if(!S.chat&&!typing&&!document.getElementById('gm-call')&&S.tab==='msg')render()})},15000);
      callEnabled().then(function(on){if(on)setInterval(incPoll,5000)})}}render()});
    G.req('espace_membre.php','anniv').then(function(r){if(r.s!==200)return;S.anniv=r.j;
      if(r.j.moi||(r.j.autres||[]).length)G.refresh();render()})}
  render();
}
var G=window.GMSRV;
if(G&&G.req&&!G.__fx){var _rq=G.req;G.req=function(){return _rq.apply(G,arguments).then(function(r){try{if(r&&r.j)fixNames(r.j)}catch(e){}return r})};G.__fx=1}
function annivHTML(){var a=S.anniv;if(!a||!CFG.live)return '';var h='';
  if(a.moi)h+='<div class="gm-card" style="background:linear-gradient(135deg,#c98a05,#f2c45a);color:#1c2b33;border:0"><h3>🎂 Joyeux anniversaire de baptême !</h3><div style="font-size:16px;font-weight:800">'+E(a.moi.nom)+'</div><div style="margin:4px 0">Aujourd’hui, vous célébrez <b>'+a.moi.ans+' an'+(a.moi.ans>1?'s':'')+'</b> de baptême.</div><div>🎉 Bonheurs ! Que Dieu vous garde et fortifie votre marche avec Lui. 🙏</div></div>';
  if(a.autres&&a.autres.length)h+='<div class="gm-card"><h3>🎉 Anniversaires de baptême aujourd’hui</h3>'+a.autres.map(function(x,i){return '<div class="gm-li"><div class="gm-ic">🎂</div><div class="m"><b>'+E(x.nom)+'</b><span>'+x.ans+' an'+(x.ans>1?'s':'')+' de baptême</span></div><button class="gm-btn sec" data-act="felic" data-v="'+i+'">💬 Féliciter</button></div>'}).join('')+'</div>';
  return h}
function fdn(s){var m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:'—'}
function cardCat(){var out=[],f=String(ME.fonction||'').trim(),F=/^f/i.test(ME.sexe||'');
  if(f&&!/^(membre|directeur de département)$/i.test(f))out.push(f);
  if(ME.dirs&&ME.dirs.length)out.push((F?'Directrice':'Directeur')+' — '+ME.dirs.join(', '));
  if(!out.length)out.push(/enfant/i.test(ME.categorie||'')?'Enfant':'Membre');return out.slice(0,3).join(' · ')}
function addYr(s){var d=pd(s);d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-1);return ymd(d)}
function cardDates(){var from=(ME.cardIssued&&/^\d{4}-\d{2}-\d{2}/.test(ME.cardIssued)?ME.cardIssued.slice(0,10):(ME.depuisD||TODAY));return {from:from,to:addYr(from)}}
var SDA_URL='https://cdn.adventist.org/adventist-logo/2/symbol/adventist-symbol--black.svg';
function cardHTML(big){
  var code=ME.qr&&ME.qr.actif&&ME.qr.code,g=window.gQR||(window.parent&&window.parent!==window&&window.parent.gQR),q='';
  if(code&&g&&g.svg){try{q=g.svg(code,96)}catch(e){}}
  var dt=cardDates(),no=ME.numero?String(ME.numero):'M-'+String(ME.id||'').replace(/[^a-z0-9]/gi,'').slice(-6).toUpperCase();
  var eg=String(ME.eglise||'').replace(/^[eé]glise\s+(locale\s+)?(de\s+)?/i,'')||'—';
  var lg=(window.SDA_LOGO)||(window.parent&&window.parent!==window&&window.parent.SDA_LOGO)||SDA_URL;
  var ph=ME.photo?'<img src="'+E(ME.photo)+'" alt="">':'<span>'+E(ME.ini||'?')+'</span>';
  return '<div class="c85w'+(big?' big':'')+'"><div class="c85"><div class="c85h"><div class="c85t v49t"><small>Mission Évangélique des Adventistes du 7ème Jour</small><b>Église Locale de '+E(eg)+'</b></div><span class="c85l"><img src="'+E(lg)+'" alt=""></span></div>'+
   '<div class="c85b"><div class="c85p">'+ph+'</div><div class="c85i"><b class="c85n">'+E(ME.nom)+'</b><div class="c85c">'+E(cardCat())+'</div><div class="c85s">Membre depuis <b>'+E(ME.depuisD?fdn(ME.depuisD):'—')+'</b></div><div class="c85s">Baptisé(e) le <b>'+E(ME.bapteme?fdn(ME.bapteme):'—')+'</b></div></div>'+
   '<div class="c85q">'+(q||'<div class="c85nq">QR non activé</div>')+(ME.qrk?'<div class="c85k">'+E(ME.qrk)+'</div>':'')+'</div></div>'+
   '<div class="c85f"><span>N° <b>'+E(no)+'</b></span><span>Valable du <b>'+E(fdn(dt.from))+'</b> au <b>'+E(fdn(dt.to))+'</b></span></div></div></div>'}
function cardBlock(big){var dt=cardDates();return '<div class="gm-card" style="padding:14px"><h3 style="margin:0 0 4px;font-family:Georgia,\'Noto Serif\',serif">🪪 Ma carte de membre</h3><p class="gm-mut" style="margin:0 0 8px;font-size:13px">Valable 1 an (jusqu’au '+E(fdn(dt.to))+'). Le QR de cette carte vous permet de vous connecter si vous n’avez pas votre code.</p>'+cardHTML(big)+(!(ME.qr&&ME.qr.actif)?'<div class="gm-mut" style="font-size:12px;margin-top:8px">QR non activé : demandez son activation au secrétariat.</div>':'')+'</div>'}
var HYM={fr:'gegiss-hymnes.html?v=2',ts:'gegiss-hymnes-tshiluba.html?v=1'};
function sheetHym(){closeHym();var o=document.createElement('div');o.id='gm-hym';o.className='gm-hym';
  o.innerHTML='<div class="gm-hh"><button data-act="hymclose" aria-label="Retour">←</button><b>🎶 Hymnes</b><div class="gm-seg"><button data-act="hymtab" data-v="fr" aria-pressed="true">Français</button><button data-act="hymtab" data-v="ts" aria-pressed="false">Tshiluba</button></div></div><iframe id="gm-hf" title="Hymnes" src="'+HYM.fr+'" allow="autoplay; fullscreen" allowfullscreen></iframe>';document.body.appendChild(o)}
function closeHym(){var o=document.getElementById('gm-hym');if(o)o.remove()}
function hymTab(k){var f=document.getElementById('gm-hf');if(!f||!HYM[k])return;f.src=HYM[k];[].forEach.call(document.querySelectorAll('#gm-hym .gm-seg button'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-v')===k))})}
function closeRcp(){var o=document.getElementById('gm-rcp');if(o)o.remove();document.body.classList.remove('gm-printing-rcp')}
function sheetReceipt(id){var t=null;S.tx.forEach(function(x){if(x.id===id)t=x});if(!t)return;closeRcp();var c=catOf(t.cat),no='GM-'+String(ME.id||'0').replace(/[^a-z0-9]/gi,'').slice(-4).toUpperCase()+'-'+t.d.replace(/-/g,'')+'-'+(String(t.ref||t.id).replace(/[^a-z0-9]/gi,'').slice(-5).toUpperCase()||'0');
  var eg=String(ME.eglise||'').replace(/^[eé]glise\s+(locale\s+)?(de\s+)?/i,'')||'—';
  var o=document.createElement('div');o.id='gm-rcp';o.className='gm-rcp';
  o.innerHTML='<div class="gm-rcp-in"><div class="gm-rcp-bar"><button class="gm-btn" onclick="window.print()">🖨️ Imprimer / Enregistrer en PDF</button><button class="gm-btn sec" data-act="rcpclose">Fermer</button></div>'+
   '<div class="gm-rcp-page"><div class="gm-rcp-h"><b>Mission Évangélique des Adventistes du 7ème Jour</b><span>Église Locale de '+E(eg)+'</span></div><h2>REÇU DE CONTRIBUTION</h2><div class="gm-rcp-no">N° '+E(no)+'</div>'+
   '<table><tr><td>Reçu de</td><td><b>'+E((ME.titre?ME.titre+' ':'')+ME.nom)+'</b></td></tr><tr><td>Date</td><td>'+E(fdn(t.d))+'</td></tr><tr><td>Nature</td><td>'+E(c.label)+'</td></tr>'+((t.via&&String(t.via).toLowerCase()!==String(c.label).toLowerCase())?'<tr><td>Moyen de paiement</td><td>'+E(t.via)+'</td></tr>':'')+(t.ref?'<tr><td>Référence</td><td>'+E(t.ref)+'</td></tr>':'')+
   '<tr><td>Montant</td><td class="big">'+E(fm(t.amt,'USD'))+' <small>('+E(fm(t.amt,'CDF'))+' au taux de '+CFG.rate+')</small></td></tr></table>'+
   '<p class="gm-rcp-f">Écriture validée par la trésorerie de l’église et inscrite au journal des entrées.<br>Document généré par GEGISS le '+E(fdn(TODAY))+'. Que Dieu vous bénisse.</p></div></div>';
  document.body.appendChild(o);document.body.classList.add('gm-printing-rcp')}
function sheetCard(){openSheet('🪪 Ma carte de membre',function(b){b.innerHTML=cardBlock(true)+'<button class="gm-btn blk" onclick="window.print()">🖨️ Imprimer</button>'})}
/* messagerie */
function cv(x){var m={id:'s'+x.id,sid:x.id,me:x.de===LVME,who:x.nom,type:x.type,text:x.texte||'',t:Date.parse(String(x.date).replace(' ','T')+(/Z|[+-]\d\d:?\d\d$/.test(String(x.date))?'':'Z'))||Date.now(),st:'read'};
  if(x.type==='sticker'){try{m.s=JSON.parse(x.texte)}catch(e){m.s=['🙏','','#0f766e,#14b8a6']}}
  if(x.type==='voice'){m.dur=+x.texte||1;m.url=x.media||''}
  if(x.type==='image'){m.url=x.media||''}
  return m}
function loadThreads(){return G.req('membre_chat.php','threads').then(function(r){if(r.s!==200||!r.j.fils)return false;
  var keep={},META={pasteur:['pasteur','✝️','#0f766e','Pasteur de mon église'],secretariat:['secret','📋','#3b6fd4','Secrétariat de l’église'],finance:['finance','💰','#c98a05','Questions sur mes contributions']};
  r.j.fils.forEach(function(f){var id,em,col,role,kind;
    if(f.type==='staff'){var mt=META[f.canal]||['t_'+f.thread,'💬','#475569',''];id=mt[0];em=mt[1];col=mt[2];role=mt[3];kind='staff'}
    else if(f.type==='group'){id='g_eglise';em='⛪';col='#9b51e0';role='Groupe';kind='group'}
    else{id='t_'+f.thread;em=ini2(f.nom);col='#475569';role=f.eglise||'';kind='member'}
    var c=(S.convs[id]&&S.convs[id].th===f.thread)?S.convs[id]:{id:id,msgs:[],unread:0};
    c.th=f.thread;c.name=f.nom;c.kind=kind;c.role=role;c.em=em;c.col=col;
    if(!c.loaded&&f.dernier){c.msgs=[cv(f.dernier)]}
    if(S.chat!==id)c.unread=f.non_lus||0;keep[id]=c});
  Object.keys(S.convs).forEach(function(k){if(!keep[k]&&S.convs[k].th&&S.convs[k].keepLocal)keep[k]=S.convs[k]});
  S.convs=keep;return true})}
function loadMembers(){if(!SRV||!G)return;G.req('membre_chat.php','members').then(function(r){if(r.s===200&&r.j&&r.j.membres){S.mem={list:r.j.membres,ok:true};if(S.tab==='msg'&&!S.chat)render()}})}
function memName(id){var l=(S.mem&&S.mem.list)||[];for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i].nom;return 'Membre'}
function memOpen(id){openWith(id,memName(id),'')}
function liveOpen(c){c.msgs=[];c.loaded=true;lvAfter=0;liveFetch(c,true);clearInterval(lvIv);lvIv=setInterval(function(){if(S.chat===c.id)liveFetch(c)},4000)}
function liveFetch(c,first){return G.req('membre_chat.php','msgs',{qs:'thread='+encodeURIComponent(c.th)+'&after='+lvAfter}).then(function(r){
  if(r.s!==200||S.chat!==c.id)return;if(r.j.moi)LVME=r.j.moi;var Lm=r.j.messages||[];if(!Lm.length&&!first)return;
  Lm.forEach(function(x){if(x.id>lvAfter)lvAfter=x.id;if(c.msgs.some(function(m){return m.sid===x.id}))return;var m=cv(x);if(c.kind==='group'&&!m.me&&m.type==='text')m.text=(m.who?m.who+' : ':'')+m.text;c.msgs.push(m)});
  c.msgs=c.msgs.filter(function(m){return !m.tmp||m.tmpKeep});paintMsgs(false)})}
function blobData(b){return new Promise(function(ok){var f=new FileReader();f.onload=function(){ok(String(f.result))};f.onerror=function(){ok('')};f.readAsDataURL(b)})}
function shrink(url,cb){var im=new Image();im.onload=function(){var w=im.width,h=im.height,mx=900,k=Math.min(1,mx/Math.max(w,h)),q=.72,d='';var cn=document.createElement('canvas');cn.width=Math.round(w*k);cn.height=Math.round(h*k);cn.getContext('2d').drawImage(im,0,0,cn.width,cn.height);
  for(var i=0;i<5;i++){d=cn.toDataURL('image/jpeg',q);if(d.length<=440000)break;q-=.12}cb(d.length<=440000?d:'')};im.onerror=function(){cb('')};im.src=url}
function liveSend(c,m){var body={thread:c.th,type:m.type};
  function go(){var tmp={id:uid(),me:true,type:m.type,text:m.text,s:m.s,url:m.url,dur:m.dur,t:Date.now(),st:'sent',tmp:true};c.msgs.push(tmp);paintMsgs(false);
    G.req('membre_chat.php','send',{body:body}).then(function(r){c.msgs=c.msgs.filter(function(x){return x!==tmp});if(r.s!==201&&r.s!==200){toast((r.j&&r.j.error)||'Message non envoyé.');paintMsgs(false);return}liveFetch(c)})}
  if(m.type==='text'){body.text=m.text;go()}
  else if(m.type==='sticker'){body.text=JSON.stringify(m.s);go()}
  else if(m.type==='voice'){if(!m.url){toast('Micro indisponible : note vocale non envoyée.');return}fetch(m.url).then(function(r){return r.blob()}).then(blobData).then(function(d){if(!d||d.length>450000){toast('Note vocale trop longue (environ 50 secondes maximum).');return}body.payload=d;body.text=String(Math.round(m.dur));go()})}
  else if(m.type==='image'){shrink(m.url,function(d){if(!d){toast('Image trop lourde ou illisible.');return}body.payload=d;go()})}}
/* nouvelle discussion (recherche sur le serveur) / félicitations */
function liveFind(){openSheet('✏️ Nouvelle discussion',function(b){var q=(S.find&&S.find.q)||'',Lr=(S.find&&S.find.res)||[];
  b.innerHTML='<label class="gm-fld">Rechercher un membre<input type="search" data-in="fq" value="'+E(q)+'" placeholder="Nom du membre (3 lettres minimum)…"></label><div class="gm-find">'+(q.length<3?'<div class="gm-empty">Tapez au moins 3 lettres.</div>':(S.find&&S.find.busy)?'<div class="gm-empty">Recherche…</div>':Lr.length?Lr.map(function(x,i){return '<div class="gm-sr"><div class="gm-cav" style="background:#475569;width:40px;height:40px;font-size:15px">'+E(ini2(x.nom))+'</div><div class="m"><b>'+E(x.nom)+'</b><span>'+E(x.eglise||'')+(x.meme_eglise?' · mon église':'')+'</span></div><button class="gm-btn sec" data-act="lfind" data-v="'+i+'">Écrire</button></div>'}).join(''):'<div class="gm-empty">Aucun membre trouvé.</div>')+'</div><div class="gm-mut" style="margin-top:8px">Pour la confidentialité, seuls le nom et l’église sont visibles.</div>'})}
var srT=null;
function liveSearch(){clearTimeout(srT);var q=(S.find.q||'').trim();if(q.length<3){S.find.res=[];return}S.find.busy=true;
  srT=setTimeout(function(){G.req('membre_chat.php','search',{qs:'q='+encodeURIComponent(q)}).then(function(r){S.find.busy=false;S.find.res=(r.s===200&&r.j.membres)||[];if(r.s!==200)toast((r.j&&r.j.error)||'Recherche impossible.');
    var ae=document.activeElement,pos=ae&&ae.selectionStart;liveFind();var i=document.querySelector('[data-in=fq]');if(i){i.focus();try{i.setSelectionRange(pos,pos)}catch(e){}}})},350)}
function openWith(peer,name,pre){return G.req('membre_chat.php','open',{body:{member:peer}}).then(function(r){if(r.s!==200||!r.j.thread){toast((r.j&&r.j.error)||'Discussion impossible.');return}
  var id='t_'+r.j.thread,c=S.convs[id]||ensureConv(id,name,'','','#475569');c.th=r.j.thread;c.kind='member';c.em=ini2(name);c.keepLocal=true;c.name=name;
  closeSheet();S.tab='msg';openChat(id);if(pre){var ta=document.querySelector('#gm-comp textarea');if(ta){ta.value=pre;syncSend();ta.focus()}}})}
function liveStart(i){var x=(S.find.res||[])[i];if(x)openWith(x.id,x.nom,'')}
function felicite(i){var x=((S.anniv&&S.anniv.autres)||[])[i];if(!x||!x.id)return;openWith(x.id,x.nom,'Bonheurs '+x.nom+' ! Joyeux anniversaire de baptême 🎉🙏 Que Dieu vous bénisse.')}
/* demandes réelles */
function sendReqLive(){
  var k=kindOf(document.querySelector('[data-in=rk]').value),subj=(document.querySelector('[data-in=rs]').value||'').trim(),msg=(document.querySelector('[data-in=rm]').value||'').trim();
  if(!msg){toast('Écrivez un message pour votre demande.');return}
  var map={transfert:'transfert',document:'attestation',finance:'autre',deplacement:'autre',dispo:'autre',fonds:'autre',autre:'autre'};
  G.req('espace_membre.php','request',{body:{kind:map[k.id]||'autre',subject:(subj||k.l),message:msg}}).then(function(r){
    if(r.s===201||r.s===200){closeSheet();toast('Demande envoyée à : '+k.to);G.refresh().then(function(){S.tab='dos';S.seg='req';render()})}else toast((r.j&&r.j.error)||'Demande non envoyée.')})}
/* paiement réel (Gegiss Pay) */
function startPayLive(){var P=S.pay,amt=+P.amt;
  G.req('paiements.php','config').then(function(r){
    if(r.s!==200||!r.j.ok){closeSheet();toast(CFG.payMsg);return}
    var key={mpesa:/m-?pesa/i,orange:/orange/i,airtel:/airtel/i,afri:/afri/i}[P.op],ops=(r.j.operators||[]).map(function(o){return typeof o==='string'?{id:o,n:o}:{id:o.id||o.code||o.key||o.name,n:o.label||o.nom||o.name||o.id||o.code||''}}),op=ops.filter(function(o){return key&&(key.test(o.id)||key.test(o.n))})[0];
    if(!op){closeSheet();toast('Cet opérateur n’est pas disponible pour votre église.');return}
    var body={operator:op.id,phone:String(P.tel).trim(),currency:P.cur,dime:0,offrande:0,other:0,label:catOf(P.cat).label,idempotency_key:'gm'+Date.now()+Math.random().toString(36).slice(2,8)};
    if(P.cat==='dime')body.dime=amt;else if(P.cat==='offrande')body.offrande=amt;else body.other=amt;
    openSheet('Paiement en cours',function(b){b.innerHTML='<div class="gm-card"><div class="gm-li" style="border:0;padding:0"><div class="gm-ic">'+catOf(P.cat).ic+'</div><div class="m"><b>'+E(catOf(P.cat).label)+' · '+E(fm(P.cur==='USD'?amt:amt/CFG.rate,P.cur))+'</b><span>'+E(op.n)+'</span></div></div><div class="gm-mut" id="gm-pst" style="margin-top:8px">Envoi de la demande…</div></div>'});
    G.req('paiements.php','initiate',{body:body}).then(function(x){var st=document.getElementById('gm-pst');
      if(x.s!==200||!x.j.ok){if(st)st.textContent=(x.j&&x.j.error)||CFG.payMsg;return}
      var id=(x.j.payment||{}).id,n=0;if(st)st.textContent='⏳ Validez le paiement sur votre téléphone (code secret)…';
      var iv=setInterval(function(){if(++n>45){clearInterval(iv);var s0=document.getElementById('gm-pst');if(s0)s0.textContent='Délai dépassé : vérifiez votre historique.';return}
        G.req('paiements.php','status',{qs:'id='+encodeURIComponent(id)}).then(function(s){var t=String((s.j.payment||{}).status||'').toUpperCase(),s1=document.getElementById('gm-pst');
          if(/SUCCESS|PAID|COMPLET|ACKNOW|CONFIRM/.test(t)){clearInterval(iv);if(s1)s1.textContent='✅ Paiement reçu. La trésorerie va le valider et vous recevrez votre reçu.';note('Paiement reçu : '+catOf(P.cat).label);S.pay.amt='';G.refresh()}
          else if(/FAIL|CANCEL|EXPIR|REJECT|DECLIN/.test(t)){clearInterval(iv);if(s1)s1.textContent='❌ Paiement non abouti ('+t+').'}})},4000)})})}
/* appels vocaux entre membres (WebRTC ; actifs si CALLS_ENABLED=1 + relais configuré) */
function callEnabled(){if(callOn!==null)return Promise.resolve(callOn);return G.req('membre_chat.php','call_status').then(function(r){callOn=!!(r.s===200&&r.j.actif);return callOn})}
function showCall(c,state,inc){var o=document.getElementById('gm-call');if(o)o.remove();o=document.createElement('div');o.className='gm-call';o.id='gm-call';
  o.innerHTML='<div class="gm-cav" style="background:'+c.col+'">'+c.em+'</div><h2>'+E(c.name)+'</h2><div id="gm-cs">'+E(state)+'</div>'+(inc?'<div class="gm-row" style="gap:48px;justify-content:center;margin-top:20px"><button class="end" style="margin:0" data-ch="endcall" aria-label="Refuser">📞</button><button class="end" style="margin:0;background:#1b8a4c" data-ch="callok" aria-label="Répondre">📞</button></div>':'<button class="end" data-ch="endcall" aria-label="Raccrocher">📞</button>');document.body.appendChild(o)}
function setCallState(t){var s=document.getElementById('gm-cs');if(s)s.textContent=t}
function liveCall(){var c=S.convs[S.chat];if(!c)return;
  if(c.kind!=='member'){toast('Les appels se font avec un membre : ouvrez une discussion directe (✏️).');return}
  callEnabled().then(function(on){if(!on){openCall0();return}beginCall(c,true,null,0)})}
function csig(k,d){if(!CALL)return;return G.req('membre_chat.php','call_sig',{body:{thread:CALL.th,kind:k,data:d||''}})}
function beginCall(c,caller,offer,offerId){
  if(CALL||!window.RTCPeerConnection||!navigator.mediaDevices){toast(CALL?'Un appel est déjà en cours.':'Ce navigateur ne permet pas les appels.');return}
  CALL={c:c,th:c.th,after:offerId||0,pc:null,stream:null,queue:[],remote:false,iv:null,answered:false};showCall(c,caller?'Appel en cours…':'Connexion…',false);
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){CALL.stream=st;return G.req('membre_chat.php','call_ice')}).then(function(r){
    var pc=new RTCPeerConnection({iceServers:(r.j&&r.j.iceServers)||[]});CALL.pc=pc;
    CALL.stream.getTracks().forEach(function(t){pc.addTrack(t,CALL.stream)});
    pc.onicecandidate=function(e){if(e.candidate)csig('ice',JSON.stringify(e.candidate))};
    pc.ontrack=function(e){var a=document.getElementById('gm-ca');if(!a){a=document.createElement('audio');a.id='gm-ca';a.autoplay=true;document.body.appendChild(a)}a.srcObject=e.streams[0]};
    pc.onconnectionstatechange=function(){if(!CALL)return;if(pc.connectionState==='connected')setCallState('En communication');else if(pc.connectionState==='failed')endCall(true,'Connexion perdue.')};
    if(caller)return pc.createOffer().then(function(o){return pc.setLocalDescription(o)}).then(function(){return csig('offer',JSON.stringify(pc.localDescription))});
    return pc.setRemoteDescription(JSON.parse(offer)).then(function(){CALL.remote=true;return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)}).then(function(){CALL.answered=true;return csig('answer',JSON.stringify(pc.localDescription))})
  }).then(function(){if(!CALL)return;CALL.iv=setInterval(callPoll,1000);if(caller)CALL.to=setTimeout(function(){if(CALL&&!CALL.answered)endCall(true,'Pas de réponse.')},40000)}).catch(function(){endCall(true,'Micro non autorisé ou appel impossible.')})}
function callPoll(){if(!CALL)return;var K=CALL;G.req('membre_chat.php','call_poll',{qs:'thread='+encodeURIComponent(K.th)+'&after='+K.after}).then(function(r){if(CALL!==K||r.s!==200)return;
  (r.j.signaux||[]).forEach(function(x){if(x.id>K.after)K.after=x.id;
    if(x.kind==='hangup'){endCall(false,'Appel terminé.');return}
    if(!K.pc)return;
    if(x.kind==='answer'&&!K.remote){K.answered=true;K.remote=true;K.pc.setRemoteDescription(JSON.parse(x.data)).then(function(){K.queue.forEach(function(c){K.pc.addIceCandidate(c).catch(function(){})});K.queue=[]}).catch(function(){})}
    else if(x.kind==='ice'){var cd;try{cd=JSON.parse(x.data)}catch(e){return}if(K.remote)K.pc.addIceCandidate(cd).catch(function(){});else K.queue.push(cd)}})})}
function endCall(send,msg){var K=CALL;if(!K)return;if(send)csig('hangup','');CALL=null;clearInterval(K.iv);clearTimeout(K.to);
  try{if(K.stream)K.stream.getTracks().forEach(function(t){t.stop()})}catch(e){}try{if(K.pc)K.pc.close()}catch(e){}var a=document.getElementById('gm-ca');if(a)a.remove();
  setCallState(msg||'Appel terminé.');setTimeout(function(){var o=document.getElementById('gm-call');if(o&&!CALL&&!INC)o.remove()},1500)}
function liveEnd(){if(CALL){endCall(true,'Appel terminé.');return}
  if(INC){var I=INC;INC=null;G.req('membre_chat.php','call_sig',{body:{thread:I.thread,kind:'hangup',data:''}})}
  var o=document.getElementById('gm-call');if(o)o.remove()}
function incPoll(){if(!LV||CALL||INC)return;G.req('membre_chat.php','call_incoming').then(function(r){if(r.s!==200||!r.j.appel||CALL||INC)return;var a=r.j.appel;INC=a;
  var c=null;Object.keys(S.convs).forEach(function(k){if(S.convs[k].th===a.thread)c=S.convs[k]});if(!c){c=ensureConv('t_'+a.thread,a.de,'',ini2(a.de),'#475569');c.th=a.thread;c.kind='member';c.keepLocal=true}
  showCall(c,'Appel entrant…',true);ring();setTimeout(function(){if(INC&&INC.offre===a.offre&&!CALL){liveEnd()}},35000)})}
var ringIv=null;
function ring(){clearInterval(ringIv);ringIv=setInterval(function(){if(!INC||CALL||!document.getElementById('gm-call')){clearInterval(ringIv);return}
  try{var A=window.AudioContext||window.webkitAudioContext,x=ring.x||(ring.x=new A()),o=x.createOscillator(),g=x.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(x.destination);o.start();o.stop(x.currentTime+.35)}catch(e){}
  try{if(navigator.vibrate)navigator.vibrate([300,150,300])}catch(e){}},1500)}
function answerCall(){var a=INC;if(!a)return;INC=null;var c=null;Object.keys(S.convs).forEach(function(k){if(S.convs[k].th===a.thread)c=S.convs[k]});if(!c)return;
  G.req('membre_chat.php','call_poll',{qs:'thread='+encodeURIComponent(a.thread)+'&after=0'}).then(function(r){var o=((r.j&&r.j.signaux)||[]).filter(function(x){return x.id===a.offre})[0];
    if(!o){toast('L’appel n’est plus disponible.');var e=document.getElementById('gm-call');if(e)e.remove();return}beginCall(c,false,o.data,a.offre)})}

/* ───────────── Démarrage ───────────── */
/* Services réels : notifications, demande au secrétariat, reçus Dîmes et Offrandes, assistance pastorale, rappels, attributions (lecture seule) */
/* Activités de mes départements et activités dont je suis responsable (lues dans la base, lecture seule) */
function actsCard(){
  var L=(ACTS||[]).slice().sort(function(a,b){return a.a<b.a?-1:1}),up=L.filter(function(x){return (x.b||x.a)>=TODAY}),pa=L.filter(function(x){return (x.b||x.a)<TODAY}).reverse().slice(0,6);
  function li(x){var d=x.a&&x.a!==x.b&&x.b?fd(x.a)+' → '+fd(x.b):(x.a?fd(x.a):'');return '<div class="gm-li"><div class="gm-ic">📅</div><div class="m"><b>'+E(x.t)+'</b><span>'+E(d)+(x.lieu?' · '+E(x.lieu):'')+(x.rol?' · '+E(x.rol):'')+'</span></div></div>'}
  var h='<div class="gm-card"><h3>📅 Activités</h3>';
  if(!L.length)return h+'<p class="gm-mut" style="margin:0">Aucune activité enregistrée pour vos départements pour le moment.</p></div>';
  if(up.length)h+='<div class="gm-mut" style="font-size:12px;margin:4px 0">À venir</div>'+up.map(li).join('');
  if(pa.length)h+='<div class="gm-mut" style="font-size:12px;margin:8px 0 4px">Récentes</div>'+pa.map(li).join('');
  return h+'</div>'}
function vSrv(){
  var h='';
  ['notifs','demande','recus','assist','rappels','taches'].forEach(function(k){h+='<div class="gmx" data-gmx="'+k+'"></div>'});
  h+=actsCard();
  h+='<div class="gm-card"><button class="gm-btn sec" data-act="hym">🎶 Hymnes (français · tshiluba)</button></div>';
  return h+'<div class="gm-card"><button class="gm-btn sec" data-act="gmxout">Se déconnecter</button></div>';
}
function boot(){
  initConvs();
  if(!SRV){S.reqs.push({id:'r1',kind:'document',subject:'Attestation de membre',msg:'Pour un dossier de bourse.',d:addDays(-6),at:Date.now()-6*86400000,step:3});
  S.reqs.push({id:'r2',kind:'transfert',subject:'Transfert vers Lubumbashi',msg:'Je change de ville pour mon travail.',d:addDays(-2),at:Date.now()-2*86400000,step:2});
  S.reqs.push({id:'r3',kind:'finance',subject:'Montant de ma dîme de mars',msg:'Je ne comprends pas la différence avec mon reçu.',d:addDays(-12),at:Date.now()-12*86400000,step:3});
  if(!SRV)S.open.r2=true;
  note('Votre attestation de membre est prête au secrétariat.');note('Transfert : avis du pasteur en cours.');}
  if(SRV)setTimeout(function(){if(!CFG.live){S.slow=true;render()}},12000);
  render();
  if(window.GMSRV){
    GMSRV.on('ready',function(D){liveData(D,true)});
    GMSRV.on('data',function(D){liveData(D,false)});
    GMSRV.on('badge',function(){if(S.tab==='srv')return});
    GMSRV.start();
  }
}
boot();
})();
