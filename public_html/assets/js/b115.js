
/* ================= MAJ 05/12 : Secrétariat résistant aux données incomplètes ================= */
(function(){
if(window.__px20)return;window.__px20=1;
var Eh=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})};
function cnt(k){try{var v=(typeof own==='function'?own(db[k]):db[k])||[];return Array.isArray(v)?v.length:0}catch(e){return 0}}
function fallback(e){
  try{console.error('Secrétariat : section en erreur',e)}catch(x){}
  var docs=[];try{docs=((typeof own==='function'?own(db.docs):db.docs)||[]).slice(-12).reverse()}catch(x){}
  return '<div class=card><h2>Secrétariat</h2><p class=mut>Une section de cette page n’a pas pu s’afficher (une fiche semble incomplète). <b>Vos données ne sont pas supprimées.</b> Voici l’essentiel du secrétariat ; les autres modules restent accessibles normalement.</p>'+
   '<p><b>'+cnt('membres')+'</b> membre(s) · <b>'+cnt('docs')+'</b> document(s) · <b>'+cnt('corr')+'</b> courrier(s) inter église</p>'+
   '<div class=row style="gap:6px;flex-wrap:wrap"><button class=pri onclick="go(\'membres\')">👥 Membres</button><button onclick="go(\'transferts\')">🔄 Transferts</button><button onclick="go(\'archives\')">📁 Archives</button><button onclick="go(\'accueil\')">🏠 Accueil</button></div></div>'+
   '<div class=card><h3>📄 Derniers documents</h3>'+(docs.length?'<div class=tw><table><tr><th>Réf.</th><th>Type</th><th>Objet</th><th>Date</th><th>Statut</th></tr>'+docs.map(function(d){return '<tr><td>'+Eh(d.ref)+'</td><td>'+Eh(d.type)+'</td><td>'+Eh(d.objet)+'</td><td>'+Eh(d.date)+'</td><td>'+Eh(d.st)+'</td></tr>'}).join('')+'</table></div>':'<p class=mut>Aucun document.</p>')+'</div>'}
function wrap(){
  try{var o=V.secretariat;if(typeof o==='function'&&!o.__px20){var w=function(){try{return o.apply(this,arguments)}catch(e){return fallback(e)}};w.__px20=1;Object.keys(o).forEach(function(k){try{w[k]=o[k]}catch(x){}});V.secretariat=w}}catch(e){}
  try{if(typeof P==='object'&&P&&typeof P.secretariat==='function'&&!P.secretariat.__px20){var p0=P.secretariat;var pw=function(){try{return p0.apply(this,arguments)}catch(e){try{console.warn('Secrétariat (post-affichage)',e)}catch(x){}}};pw.__px20=1;P.secretariat=pw}}catch(e){}}
wrap();setTimeout(wrap,1500);setTimeout(wrap,4000);setTimeout(wrap,9000);
})();
