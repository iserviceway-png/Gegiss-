
/* ================= MAJ 04/12-J (suite) : invitation visiteur (WhatsApp / SMS / marquer invité) ================= */
(function(){
if(window.__px17)return;window.__px17=1;
var Eh=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})};
var CC={congo:'243',rdc:'243',kinshasa:'243',rwanda:'250',burundi:'257',kenya:'254',ouganda:'256',uganda:'256',tanzanie:'255',cameroun:'237',gabon:'241',angola:'244',zambie:'260',france:'33',belgique:'32',suisse:'41',canada:'1'};
function num(t){var s=String(t||'').replace(/[^\d+]/g,'');if(s.charAt(0)==='+')return s.slice(1);if(s.indexOf('00')===0)return s.slice(2);var p=String((db.eg&&db.eg.pays)||'').toLowerCase(),c='243';Object.keys(CC).forEach(function(k){if(p.indexOf(k)>=0)c=CC[k]});return s.charAt(0)==='0'?c+s.slice(1):(s.length<=9?c+s:s)}
window.visInvite=function(id,canal){var v=(db.visiteurs||[]).find(function(x){return x.id===id});if(!v||!v.tel)return;
  var egl=v.egl||(db.eg&&db.eg.nom)||'notre église',n=(v.visits||[]).length;
  var def='Bonjour '+v.nom+', nous sommes heureux de vous avoir accueilli(e) '+n+' fois à '+egl+'. Nous serions ravis que vous deveniez membre de notre communauté adventiste de '+egl+'. Que Dieu vous bénisse ! — '+(me&&me.nom||'');
  var m=prompt('Message d’invitation (vous pouvez le modifier) :',def);if(!m)return;
  var n2=num(v.tel);window.open(canal==='wa'?'https://wa.me/'+n2+'?text='+encodeURIComponent(m):'sms:+'+n2+'?body='+encodeURIComponent(m),'_blank');
  try{log('Invitation envoyée à '+v.nom+' ('+(canal==='wa'?'WhatsApp':'SMS')+')')}catch(e){}};
window.visInvited=function(id){var v=(db.visiteurs||[]).find(function(x){return x.id===id});if(!v)return;v.invite3=today();v.alerte3vu=today();try{log('Visiteur invité à devenir membre : '+v.nom)}catch(e){}save();go('visiteurs')};
})();
