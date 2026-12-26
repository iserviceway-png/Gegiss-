/* ================= MAJ 04/12-K (DOSSIER 2) : tableau de bord financier, apparences superadmin / admin, Centre de commande du secrétaire ================= */
(function(){
if(window.__px13)return;window.__px13=1;
var Eh=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})};
var sf=function(f,d){try{return f()}catch(e){try{console.warn('px13',e)}catch(x){}return d}};
var A=function(k){return sf(function(){var v=(typeof own==='function'?own(db[k]):db[k])||[];return Array.isArray(v)?v:[]},[])};
var num=function(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:0};
var nf=function(v){return Math.round(v).toLocaleString('fr-FR')};
var iso=function(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};
var pd=function(s){if(!s)return null;s=String(s);var m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(+m[1],+m[2]-1,+m[3]);m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],+m[2]-1,+m[1]);return null};
var monday=function(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
var isSupU=function(){return !!(typeof me!=='undefined'&&me&&me.sup)};
var isAdmU=function(){return !!(typeof me!=='undefined'&&me&&me.role==='admin')};
var loginKey=function(){return (typeof me!=='undefined'&&me)?String(me.login||me.nom||'x'):''};

/* ---------- 1. TABLEAU DE BORD FINANCIER ---------- */
var FD={dev:''};
function fdData(){
  var en=A('entrees'),so=A('sorties');
  var devs={};en.concat(so).forEach(function(o){var d=o.dev||'USD';devs[d]=(devs[d]||0)+1});
  var dl=Object.keys(devs).sort(function(a,b){return devs[b]-devs[a]});
  var dev=FD.dev&&dl.indexOf(FD.dev)>=0?FD.dev:(dl[0]||'USD');
  var m0=monday(new Date()),m1=new Date(m0);m1.setDate(m1.getDate()-7);
  var W=[0,1].map(function(){return {rec:[0,0,0,0,0,0,0],dep:[0,0,0,0,0,0,0],dime:0,off:0,aut:0,n:0}});
  var topSrc={},topDep={};
  en.forEach(function(o){if((o.dev||'USD')!==dev)return;var d=pd(o.date);if(!d)return;var k=-1,i=-1;for(var w=0;w<2;w++){var s=w?m1:m0;var diff=Math.round((d-s)/864e5);if(diff>=0&&diff<7){k=w;i=diff}}if(k<0)return;var v=num(o.montant);W[k].rec[i]+=v;W[k].n++;var t=String(o.type||'Autre');if(/d[iî]me/i.test(t))W[k].dime+=v;else if(/offrande/i.test(t))W[k].off+=v;else W[k].aut+=v;if(!k){topSrc[t]=(topSrc[t]||0)+v}});
  so.forEach(function(o){if((o.dev||'USD')!==dev)return;var d=pd(o.date||o.ts&&new Date(o.ts));if(!d)return;var k=-1,i=-1;for(var w=0;w<2;w++){var s=w?m1:m0;var diff=Math.round((d-s)/864e5);if(diff>=0&&diff<7){k=w;i=diff}}if(k<0)return;var v=num(o.montant);W[k].dep[i]+=v;W[k].n++;if(!k){var b=String(o.benef||o.motif||'Dépense');topDep[b]=(topDep[b]||0)+v}});
  var sum=function(a){return a.reduce(function(x,y){return x+y},0)};
  return {dev:dev,dl:dl,W:W,m0:m0,topSrc:topSrc,topDep:topDep,sum:sum,so:so,en:en};
}
function chip(v,goodUp){if(v===null)return '<span class=pxch style="background:#8a98a3">—</span>';var up=v>=0,good=goodUp?up:!up;return '<span class=pxch style="background:'+(Math.abs(v)<1?'#e0a030':good?'#1aa6a6':'#d9534f')+'">'+(up?'▲ ':'▼ ')+Math.abs(Math.round(v))+' %</span>'}
function pct(a,b){return b?((a-b)/b*100):(a?100:null)}
window.PXFD={dev:function(v){FD.dev=v;go('findash')},
html:function(){
 var d=fdData(),s=d.sum,T=d.W[0],L=d.W[1];
 var rT=s(T.rec),rL=s(L.rec),dT=s(T.dep),dL=s(L.dep),nT=rT-dT,nL=rL-dL;
 var rows=[['Recettes totales',rT,rL,true],['Dîmes',T.dime,L.dime,true],['Offrandes',T.off,L.off,true],['Autres entrées',T.aut,L.aut,true],['Dépenses',dT,dL,false],['Solde net',nT,nL,true]];
 var tb='<table class=pxkt><tr><th>Indicateur</th><th>Cette semaine</th><th>Semaine dernière</th><th>Variation</th></tr>'+rows.map(function(r){return '<tr><td><b>'+r[0]+'</b></td><td>'+nf(r[1])+' '+Eh(d.dev)+'</td><td>'+nf(r[2])+' '+Eh(d.dev)+'</td><td>'+chip(pct(r[1],r[2]),r[3])+'</td></tr>'}).join('')+'</table>';
 /* graphique */
 var days=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],mx=1;for(var i=0;i<7;i++){mx=Math.max(mx,T.rec[i]+T.dep[i],L.rec[i]+L.dep[i])}
 var W=640,H=240,pl=44,pb=28,pt=10,bw=14,gw=(W-pl-8)/7,ch=H-pb-pt,svg='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role=img aria-label="Recettes et dépenses, cette semaine et la semaine dernière">';
 for(var g=0;g<=4;g++){var yy=pt+ch-ch*g/4;svg+='<line x1='+pl+' x2='+(W-4)+' y1='+yy+' y2='+yy+' stroke="#d5dde3" stroke-width=1 /><text x='+(pl-6)+' y='+(yy+4)+' font-size=10 text-anchor=end fill="#5d6d78">'+nf(mx*g/4)+'</text>'}
 for(i=0;i<7;i++){[[L,0,.45],[T,1,1]].forEach(function(p){var X=pl+i*gw+gw/2-bw-1+p[1]*(bw+2),hr=ch*p[0].rec[i]/mx,hd=ch*p[0].dep[i]/mx;svg+='<rect x='+X+' y='+(pt+ch-hr)+' width='+bw+' height='+hr+' fill="#1aa6a6" opacity='+p[2]+' rx=2 /><rect x='+X+' y='+(pt+ch-hr-hd)+' width='+bw+' height='+hd+' fill="#d9534f" opacity='+p[2]+' rx=2 />'});svg+='<text x='+(pl+i*gw+gw/2)+' y='+(H-10)+' font-size=11 text-anchor=middle fill="#16252f">'+days[i]+'</text>'}
 svg+='</svg><div class=pxleg><span><i style="background:#1aa6a6"></i>Recettes</span><span><i style="background:#d9534f"></i>Dépenses</span><span>Barre pâle de gauche = semaine dernière · barre pleine = cette semaine</span></div>';
 /* faits marquants */
 var best=-1,bi=-1;for(i=0;i<7;i++){if(T.rec[i]>best){best=T.rec[i];bi=i}}
 var ts=Object.keys(d.topSrc).sort(function(a,b){return d.topSrc[b]-d.topSrc[a]})[0],td=Object.keys(d.topDep).sort(function(a,b){return d.topDep[b]-d.topDep[a]})[0];
 var circ=[['Recettes',rT,'#1aa6a6'],['Dépenses',dT,'#d9534f'],['Solde',nT,nT>=0?'#2e7d4f':'#b3372f'],['Opérations',T.n,'#12324a']];
 var hl='<div class=pxcirc>'+circ.map(function(c){return '<div><span style="background:'+c[2]+'">'+nf(c[1])+'</span><small>'+c[0]+'</small></div>'}).join('')+'</div><ul class=pxul>'+
  (best>0?'<li>Meilleur jour : <b>'+days[bi]+'</b> ('+nf(best)+' '+Eh(d.dev)+')</li>':'<li>Aucune recette enregistrée cette semaine.</li>')+
  (ts?'<li>Première source de recettes : <b>'+Eh(ts)+'</b> ('+nf(d.topSrc[ts])+' '+Eh(d.dev)+')</li>':'')+
  (td?'<li>Plus grosse dépense : <b>'+Eh(td)+'</b> ('+nf(d.topDep[td])+' '+Eh(d.dev)+')</li>':'')+
  '<li>Variation des recettes : '+chip(pct(rT,rL),true)+' par rapport à la semaine dernière</li></ul>';
 /* défis */
 var ch2=[],pend=d.so.filter(function(o){return /cr[ée]{1,2}e|attente|soumis|demand/i.test(String(o.st||''))}).length;
 if(pend)ch2.push(pend+' dépense(s) en attente de validation ou de paiement.');
 var bes=sf(function(){return A('besoins').filter(function(b){return /attente|soumis|demande|nouvel/i.test(String(b.statut||b.st||''))}).length},0);
 if(bes)ch2.push(bes+' demande(s) de besoin en attente de traitement.');
 if(dT>rT&&dT>0)ch2.push('Les dépenses de la semaine dépassent les recettes ('+nf(dT-rT)+' '+Eh(d.dev)+').');
 var p=pct(rT,rL);if(p!==null&&p<=-20&&rL>0)ch2.push('Recettes en baisse de '+Math.abs(Math.round(p))+' % par rapport à la semaine dernière.');
 if(!T.n)ch2.push('Aucune opération datée de cette semaine : vérifiez que les entrées et sorties sont bien saisies.');
 var chl=ch2.length?'<ul class=pxul>'+ch2.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>':'<p class=mut>✅ Aucun défi détecté cette semaine.</p>';
 var ws=iso(d.m0),we=new Date(d.m0);we.setDate(we.getDate()+6);
 var sel=d.dl.length>1?'<select onchange="PXFD.dev(this.value)" style="width:auto;display:inline-block">'+d.dl.map(function(x){return '<option'+(x===d.dev?' selected':'')+'>'+Eh(x)+'</option>'}).join('')+'</select>':'<span class=tag>'+Eh(d.dev)+'</span>';
 return '<div class="card pxfd"><div class=row><h3 style="margin:0">📊 Rapport financier hebdomadaire</h3>'+sel+'<button onclick="window.print()">🖨️ Imprimer</button></div><p class=mut style="margin:4px 0 0">Semaine du '+ws.split('-').reverse().join('/')+' au '+iso(we).split('-').reverse().join('/')+' · chiffres issus des entrées et sorties enregistrées</p></div>'+
  '<div class="card pxfd"><h3>Synthèse des indicateurs clés</h3><div class=tw>'+tb+'</div></div>'+
  '<div class="card pxfd"><h3>Cette semaine / semaine dernière</h3>'+svg+'</div>'+
  '<div class=pxfd2><div class="card pxfd"><h3>Faits marquants</h3>'+hl+'</div><div class="card pxfd"><h3>Défis</h3>'+chl+'</div></div>'}};
sf(function(){
 var acc=function(){return isSupU()||sf(function(){return can('finance')||can('rapport')||can('tresor')},false)};
 if(!MODS.some(function(m){return m[0]==='findash'})){MODS.push(['findash','Tableau de bord financier']);if(Array.isArray(ALL)&&ALL.indexOf('findash')<0)ALL.push('findash');var g=GR.find(function(x){return x[0]==='Finance'})||GR[1];if(g&&g[1].indexOf('findash')<0)g[1].push('findash');IC.findash='📊'}
 var c0=window.can;if(typeof c0==='function'&&!c0.__pxfd){var w0=function(m){if(m==='findash'){try{return !!(me&&acc())}catch(e){return false}}return c0.apply(this,arguments)};w0.__pxfd=1;Object.keys(c0).forEach(function(x){try{w0[x]=c0[x]}catch(e){}});window.can=w0}
 V.findash=function(){return window.PXFD.html()};
 (window.__pxMENU||[]).forEach(function(s){if(s.id!=='finances')return;var g=s.groups.find(function(x){return x.id==='operations'});if(g&&!g.ls.some(function(l){return l.m==='findash'}))g.ls.unshift({id:'findash',t:'Tableau de bord financier',i:'📊',m:'findash'})});
},0);

/* ---------- 2. APPARENCES (superadmin / admin) ---------- */
var SK={master:{n:'Master Control',d:'Sombre : console de supervision',who:'sup'},cyber:{n:'Secure Ops',d:'Cyber : néons sur fond noir',who:'sup'},office:{n:'Bureau de supervision',d:'Clair : journal de sécurité',who:'adm'}};
var tmr=null,applied='';
function can2(k){return SK[k].who==='adm'?(isSupU()||isAdmU()):isSupU()}
function setSkin(k){applied=k||'';var r=document.documentElement;if(k)r.setAttribute('data-pxskin',k);else r.removeAttribute('data-pxskin');bar()}
function saved(){return sf(function(){return localStorage.getItem('pxskin:'+loginKey())||''},'')}
function save2(k){sf(function(){if(k)localStorage.setItem('pxskin:'+loginKey(),k);else localStorage.removeItem('pxskin:'+loginKey())})}
function stats(){return {u:sf(function(){return (db.users||[]).length},0),e:sf(function(){return (db.eglises||[]).length},0),l:sf(function(){return (db.logs||[]).slice(-3).reverse().map(function(x){return typeof x==='string'?x:(x.t||x.m||x.txt||x.msg||x.a||JSON.stringify(x))})},[]),b:sf(function(){return (db.users||[]).filter(function(u){return u.blocked}).length},0)}}
function bar(){var k=applied,b=document.getElementById('pxbar');if(!k||!(typeof me!=='undefined'&&me)){if(b)b.remove();return}
 var m=document.querySelector('main');if(!m)return;if(!b){b=document.createElement('div');b.id='pxbar';m.parentNode.insertBefore(b,m)}
 var st=stats(),t=({master:'SUPERADMIN MASTER CONTROL',cyber:'SUPERADMIN SECURE OPS',office:'SUPERADMIN · JOURNAL DE SÉCURITÉ'})[k];
 if(k==='office'&&!isSupU())t='ADMINISTRATION · JOURNAL DE SÉCURITÉ';
 b.innerHTML='<b>'+t+'</b><span>👥 '+st.u+' comptes</span><span>⛪ '+st.e+' églises</span><span>🔒 '+st.b+' bloqués</span>'+(k==='office'?'<em>'+st.l.map(Eh).join(' · ')+'</em>':'')+(window.__pxTest?'<button onclick="PXSK.revert()">↩ Revenir à l’apparence principale</button>':'')+'<button onclick="PXSK.open()">🎭 Apparence</button>'}
var CSS='<style id=pxskcss>'+
'#pxbar{display:none}html[data-pxskin] #pxbar{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;padding:8px 16px;font-size:13px}html[data-pxskin] #pxbar b{letter-spacing:.08em}html[data-pxskin] #pxbar em{font-style:normal;opacity:.8;font-size:12px;flex:1 1 100%}html[data-pxskin] #pxbar button{padding:3px 10px}'+
'html[data-pxskin=master]{--bg:#0b1220;--ink:#e6edf7;--mut:#93a4bd;--pri:#16223b;--acc:#ff9f1c;--bd:#24334f}html[data-pxskin=master] body,html[data-pxskin=master] main{background:#0b1220;color:#e6edf7}html[data-pxskin=master] .card{background:#111b30;border-color:#24334f;color:#e6edf7}html[data-pxskin=master] header{background:linear-gradient(110deg,#070d1a,#16223b)!important;border-bottom:3px solid #ff9f1c!important}html[data-pxskin=master] nav#nav{background:#070d1a!important}html[data-pxskin=master] #pxbar{background:#16223b;color:#ff9f1c;border-bottom:1px solid #24334f}'+
'html[data-pxskin=cyber]{--bg:#050a0f;--ink:#c8ffe9;--mut:#6fb89c;--pri:#07141c;--acc:#00ffa3;--bd:#0d4a3a}html[data-pxskin=cyber] body,html[data-pxskin=cyber] main{background:#050a0f;color:#c8ffe9}html[data-pxskin=cyber] .card{background:#071318;border:1px solid #0d4a3a;box-shadow:0 0 10px #00ffa322;color:#c8ffe9}html[data-pxskin=cyber] h3,html[data-pxskin=cyber] h4,html[data-pxskin=cyber] #pxbar{font-family:ui-monospace,Consolas,monospace;text-shadow:0 0 6px #00ffa355}html[data-pxskin=cyber] header{background:linear-gradient(110deg,#02070b,#07241e)!important;border-bottom:2px solid #00ffa3!important}html[data-pxskin=cyber] nav#nav{background:#02070b!important}html[data-pxskin=cyber] #pxbar{background:#02070b;color:#00ffa3;border-bottom:1px solid #0d4a3a}'+
'html[data-pxskin=office]{--bg:#e9eef3;--pri:#1e3a5f;--acc:#2f80c8}html[data-pxskin=office] body,html[data-pxskin=office] main{background:#e9eef3}html[data-pxskin=office] .card{border-left:5px solid #2f80c8;border-radius:4px}html[data-pxskin=office] header{background:linear-gradient(110deg,#142b47,#1e3a5f)!important;border-bottom:3px solid #2f80c8!important}html[data-pxskin=office] #pxbar{background:#1e3a5f;color:#dbe9f8}'+
'html[data-pxskin=master] h2,html[data-pxskin=cyber] h2,html[data-pxskin=master] h3,html[data-pxskin=master] h4,html[data-pxskin=cyber] h3,html[data-pxskin=cyber] h4{color:var(--acc)!important}html[data-pxskin=master] .mut,html[data-pxskin=cyber] .mut,html[data-pxskin=master] small,html[data-pxskin=cyber] small{color:var(--mut)!important}html[data-pxskin=master] button,html[data-pxskin=cyber] button{background:#16223b;color:inherit;border-color:#24334f}@media(min-width:800px){body.v55 #pxbar{margin-left:var(--v55w)}}'+
'html[data-pxskin=master] input,html[data-pxskin=master] select,html[data-pxskin=master] textarea,html[data-pxskin=cyber] input,html[data-pxskin=cyber] select,html[data-pxskin=cyber] textarea{background:#0b1220;color:inherit;border-color:#24334f}html[data-pxskin=master] table th,html[data-pxskin=cyber] table th{background:#16223b;color:inherit}html[data-pxskin=master] td,html[data-pxskin=cyber] td{border-color:#24334f}'+
'.pxsk{position:fixed;inset:0;background:#000a;z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px}.pxsk>div{background:#fff;color:#16252f;max-width:760px;width:100%;border-radius:12px;padding:18px;max-height:92vh;overflow:auto}.pxskg{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:12px 0}.pxskt{border:2px solid #d5dde3;border-radius:10px;padding:10px;cursor:pointer}.pxskt.on{border-color:#c8962e;box-shadow:0 0 0 2px #c8962e55}.pxskt i{display:block;height:54px;border-radius:6px;margin-bottom:8px}.pxskt small{color:#5d6d78}'+
'.pxch{color:#fff;border-radius:10px;padding:2px 8px;font-size:12px;white-space:nowrap}.pxkt{width:100%;border-collapse:collapse}.pxkt th{background:linear-gradient(90deg,#d9534f,#1aa6a6);color:#fff;padding:8px;text-align:left}.pxkt td{padding:8px;border-bottom:1px solid #d5dde3}.pxleg{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:#5d6d78}.pxleg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}.pxfd2{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.pxfd2 .card{margin:0}.pxcirc{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:8px}.pxcirc div{text-align:center}.pxcirc span{display:flex;align-items:center;justify-content:center;width:78px;height:78px;border-radius:50%;color:#fff;font-weight:700;font-size:14px;margin:auto}.pxul{padding-left:18px;margin:6px 0}.pxul li{margin:4px 0}'+
'.pxcc{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}.pxcc .card{margin:0}.pxcch{background:linear-gradient(110deg,#0e2a40,#1d4a6b);color:#fff;border-radius:12px;padding:14px;margin-bottom:12px}.pxcch h3{margin:0;color:#fff}.pxcnt{display:inline-block;min-width:26px;text-align:center;background:#c8962e;color:#fff;border-radius:12px;padding:1px 8px;font-size:12px;margin-left:6px}.pxli{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #eef2f5;font-size:13px}.pxli:last-child{border:0}@media print{#pxbar,header,nav#nav,.pxsk{display:none!important}}'+
'</style>';
window.PXSK={
 open:function(){if(!(isSupU()||isAdmU()))return;var cur=applied,ov=document.createElement('div');ov.className='pxsk';ov.id='pxskov';
  var ks=Object.keys(SK).filter(can2),bg={master:'linear-gradient(110deg,#070d1a,#16223b)',cyber:'linear-gradient(110deg,#02070b,#00ffa3)',office:'linear-gradient(110deg,#1e3a5f,#2f80c8)'};
  var tile=function(k,n,d,b){return '<div class="pxskt'+(cur===k?' on':'')+'" onclick="PXSK.keep(\''+k+'\')"><i style="background:'+b+'"></i><b>'+n+'</b><br><small>'+d+'</small>'+(k&&!isSupU()?'<br><button onclick="event.stopPropagation();PXSK.test(\''+k+'\')">🧪 Tester 60 s</button>':'')+'</div>'};
  ov.innerHTML='<div><div class=row><h3 style="margin:0">🎭 Apparence de mon espace</h3><button onclick="document.getElementById(\'pxskov\').remove()">✕</button></div><p style="color:#5d6d78;margin:6px 0">Choisissez une apparence : seule l’affichage change, aucune donnée ni fonction n’est touchée. L’apparence principale reste disponible à tout moment.'+(isSupU()?'':' En tant qu’administrateur, vous pouvez la tester 60 secondes avant de la garder.')+'</p><div class=pxskg>'+tile('','Principale','Apparence habituelle de GEGISS','linear-gradient(110deg,#0e2a40,#1d4a6b)')+ks.map(function(k){return tile(k,SK[k].n,SK[k].d,bg[k])}).join('')+'</div></div>';
  document.body.appendChild(ov);ov.onclick=function(e){if(e.target===ov)ov.remove()}},
 keep:function(k){window.__pxTest=0;clearTimeout(tmr);save2(k);setSkin(k);var o=document.getElementById('pxskov');if(o)o.remove()},
 test:function(k){window.__pxTest=1;clearTimeout(tmr);setSkin(k);var o=document.getElementById('pxskov');if(o)o.remove();tmr=setTimeout(function(){PXSK.revert()},60000)},
 revert:function(){window.__pxTest=0;clearTimeout(tmr);setSkin(saved())}};
sf(function(){var h=document.createElement('div');h.innerHTML=CSS;document.head.appendChild(h.firstChild)});
var last='';
setInterval(function(){sf(function(){var k=loginKey();if(k!==last){last=k;window.__pxTest=0;var s=k?saved():'';if(s&&SK[s]&&!can2(s))s='';setSkin(s)}
 if(!k)return;if(applied&&!document.getElementById('pxbar'))bar();
 if(isSupU()||isAdmU()){var nav=document.getElementById('nav');if(nav&&!document.getElementById('pxskbtn')){var d=document.createElement('div');d.id='pxskbtn';d.innerHTML='<a>🎭 Apparence</a>';d.firstChild.onclick=function(){PXSK.open()};var w=document.getElementById('gnavt');w?w.after(d):nav.prepend(d)}}})},1200);
setInterval(function(){if(applied)sf(bar)},15000);
sf(function(){var o=V.superadmin;if(typeof o==='function'&&!o.__pxk){var w=function(){var h=o.apply(this,arguments);if(!isSupU()||typeof h!=='string')return h;return h+'<div class=card><h3>🎭 Apparence</h3><p class=mut>Deux apparences de réserve (Master Control, Secure Ops) et le Bureau de supervision sont disponibles. Cliquez pour choisir ; l’apparence principale reste toujours accessible.</p><button class=pri onclick="PXSK.open()">Choisir l’apparence</button></div>'};w.__pxk=1;V.superadmin=w}});

/* ---------- 3. CENTRE DE COMMANDE DU SECRÉTARIAT (style « Executive Secretary Command Center ») ---------- */
(function(){var c=document.createElement('style');c.id='pxsx_css';c.textContent=
'.pxsx{background:radial-gradient(1200px 500px at 20% -10%,#1b2f55 0,#0c1424 60%);color:#dbe6f5;border-radius:16px;padding:14px;margin-bottom:12px}'+
'.pxsx *{box-sizing:border-box}.pxsx h3{margin:0 0 8px;font-size:12px;letter-spacing:.09em;text-transform:uppercase;color:#9db6dc;font-family:inherit}.pxsx h3 b{color:#fff}'+
'.pxsx .pxsh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}.pxsx .pxsh h2{margin:0;font-size:16px;letter-spacing:.1em;text-transform:uppercase;color:#fff}.pxsx .pxsh small{color:#8fa6c8}'+
'.pxsx button{background:#1d2f52;color:#dbe6f5;border:1px solid #30487a;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;font-size:12px;width:auto}.pxsx button:hover{background:#27427a}.pxsx button.pxa{background:#c8962e;color:#1a1204;border-color:#c8962e;font-weight:700}'+
'.pxsx .pxg{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.pxsx .pxp{background:#111c33;border:1px solid #22375f;border-radius:12px;padding:12px;min-width:0}'+
'.pxsx .pxr{display:flex;align-items:center;gap:9px;padding:7px 8px;margin:5px 0;background:#0e1830;border:1px solid #1d3157;border-left:3px solid #2e9e6b;border-radius:9px}.pxsx .pxr.w{border-left-color:#d6a13a}.pxsx .pxr.r{border-left-color:#d4574b}.pxsx .pxr.b{border-left-color:#4a90d9}'+
'.pxsx .pxr .t{flex:1;min-width:0}.pxsx .pxr .t b{display:block;font-size:13px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pxsx .pxr .t small{color:#8fa6c8;font-size:11px}'+
'.pxsx .pxav{width:34px;height:34px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:12px;overflow:hidden}.pxsx .pxav img{width:100%;height:100%;object-fit:cover}'+
'.pxsx .pk{flex:none;font-size:10px;font-weight:700;letter-spacing:.05em;padding:3px 8px;border-radius:6px;white-space:nowrap}.pxsx .pk.g{background:#12452f;color:#7be3ae}.pxsx .pk.o{background:#4d3811;color:#f2c264}.pxsx .pk.b{background:#143a63;color:#8cc4ff}.pxsx .pk.r{background:#55201b;color:#ff9d92}'+
'.pxsx input.pxq{width:100%;background:#0a1226;border:1px solid #22375f;border-radius:8px;color:#dbe6f5;padding:6px 9px;margin:0 0 6px;font:inherit;font-size:12px}'+
'.pxsx .pxk2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.pxsx .pxk2 div{background:#0e1830;border:1px solid #1d3157;border-radius:10px;padding:8px}.pxsx .pxk2 b{display:block;font-size:22px;color:#fff}.pxsx .pxk2 small{color:#8fa6c8;font-size:10px;letter-spacing:.06em;text-transform:uppercase}'+
'.pxsx .pxbar{height:6px;background:#1d3157;border-radius:4px;margin:6px 0 3px;overflow:hidden}.pxsx .pxbar i{display:block;height:100%;background:linear-gradient(90deg,#2e9e6b,#7be3ae)}.pxsx .pxst{display:flex;justify-content:space-between;font-size:10px;color:#8fa6c8}.pxsx .pxst .on{color:#7be3ae;font-weight:700}'+
'.pxsx .pxwk{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:8px}.pxsx .pxwk span{text-align:center;padding:5px 0;border-radius:8px;background:#0e1830;border:1px solid #1d3157;font-size:11px;color:#8fa6c8;position:relative}.pxsx .pxwk span.t{background:#c8962e;color:#1a1204;font-weight:700;border-color:#c8962e}.pxsx .pxwk span.e::after{content:"";position:absolute;bottom:2px;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#7be3ae}'+
'.pxsx .pxal{background:#3a1613;border:1px solid #8a342b;border-radius:9px;padding:8px;margin:5px 0;color:#ffb4aa;font-size:12px}.pxsx .pxal b{color:#ff8a7c}.pxsx .pxbt{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pxsx .pxbt button{padding:10px 6px;font-size:12px;font-weight:600;text-align:center}.pxsx .pxe{color:#7f93b3;font-size:12px;margin:6px 0}'+
'.pxsx table{width:100%;border-collapse:collapse;font-size:12px;background:transparent}.pxsx table th{background:transparent!important;color:#8fa6c8!important;font-weight:600;text-align:left;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:4px;border:0!important}.pxsx table td{background:transparent!important;padding:5px 4px;border:0!important;border-top:1px solid #1d3157!important;color:#dbe6f5!important}';
document.head.appendChild(c)})();
window.PXSEC={shown:false,
 isC:function(){try{return localStorage.getItem('pxsec_classic')==='1'}catch(e){return false}},
 html:function(){
 var M=A('membres'),Dc=A('docs'),C=A('corr'),Ac=A('acts');
 var T0=new Date();T0.setHours(0,0,0,0);var today=iso(T0);
 var sT=function(m){return String(m&&m.statut||'')};
 var ini=function(n){var p=String(n||'?').trim().split(/\s+/);return ((p[0]||'?')[0]+((p[1]||'')[0]||'')).toUpperCase()};
 var hue=function(n){var h=0;String(n||'').split('').forEach(function(c){h=(h*31+c.charCodeAt(0))%360});return h};
 var av=function(m){return '<span class=pxav '+(m.photo?'':'style="background:hsl('+hue(m.nom)+' 45% 38%)"')+'>'+(m.photo?'<img alt="" src="'+Eh(m.photo)+'">':Eh(ini(m.nom)))+'</span>'};
 var dateOf=function(m){return m.date||(m.ts?iso(new Date(+m.ts)):'')};
 var fdate=function(s){var d=pd(s);return d?d.toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}):''};
 var pill=function(c,t){return '<span class="pk '+c+'">'+Eh(t)+'</span>'};
 var mp=function(m){var s=sT(m);if(/radi/i.test(s))return['r','RADIÉ'];if(/cens/i.test(s))return['r','CENSURÉ'];if(/transf[ée]r[ée]/i.test(s)&&!/demand/i.test(s))return['b','TRANSFÉRÉ'];if(/demand|transf/i.test(s))return['o','EN ATTENTE'];if(/inactif/i.test(s))return['o','INACTIF'];
  var d=pd(dateOf(m));var rec=d&&(T0-d)/864e5<=30;if(!m.tel||!m.bapt)return['o','À COMPLÉTER'];return rec?['g','COMPLÉTÉ']:['g','VALIDÉ']};
 /* 1. membres */
 var rec=M.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0)||(String(dateOf(b))<String(dateOf(a))?-1:1)}).slice(0,8);
 var queue=rec.map(function(m){var p=mp(m);return '<div class="pxr '+(p[0]==='g'?'':p[0]==='r'?'r':p[0]==='b'?'b':'w')+'" data-n="'+Eh(String(m.nom||'').toLowerCase())+'">'+av(m)+'<div class=t><b>'+Eh(m.nom||'—')+'</b><small>Enregistré le '+Eh(fdate(dateOf(m))||'—')+'</small></div>'+pill(p[0],p[1])+'</div>'}).join('')||'<p class=pxe>Aucun membre enregistré.</p>';
 var actifs=M.filter(function(m){return !/inactif|cens|radi|transf/i.test(sT(m))}).length;
 var recents=M.filter(function(m){var d=pd(dateOf(m));return d&&(T0-d)/864e5<=30&&(T0-d)>=-864e5}).length;
 /* 2. correspondance & PV */
 var stream=C.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0)}).slice(0,4).map(function(c){var tr=/trait|lu|clos|archiv/i.test(String(c.st||''));return '<div class="pxr '+(tr?'b':'w')+'"><span class=pxav style="background:#2a4170">📁</span><div class=t><b>'+Eh(c.objet||c.type||'Courrier')+'</b><small>'+Eh(c.de||'')+(c.a?' → '+Eh(c.a):'')+(c.date?' · '+Eh(c.date):'')+'</small></div>'+pill(tr?'b':'o',tr?'REÇU':'À TRAITER')+'</div>'}).join('');
 var docsC=Dc.filter(function(d){return /lettre|rapport|autre/i.test(String(d.type||''))&&d.st!=='Archivé'}).slice(-3).reverse().map(function(d){return '<div class="pxr b"><span class=pxav style="background:#2a4170">✉️</span><div class=t><b>'+Eh(d.objet||d.type||'Document')+'</b><small>'+Eh(d.type||'')+' · '+Eh(d.date||'')+'</small></div>'+pill(d.st==='Validé'?'g':'o',d.st==='Validé'?'VALIDÉ':'À TRAITER')+'</div>'}).join('');
 var pvs=Dc.filter(function(d){return /^pv$/i.test(String(d.type||''))||/proc[èe]s/i.test(String(d.objet||''))}).slice(-3).reverse().map(function(d){var ok=/valid|sign|archiv|envoy/i.test(String(d.st||''));return '<div class="pxr '+(ok?'':'w')+'"><span class=pxav style="background:#2a4170">📄</span><div class=t><b>'+Eh(d.objet||'Procès-verbal')+'</b><small>'+Eh(d.ref||'')+' · '+Eh(d.date||'')+'</small></div>'+pill(ok?'g':'o',ok?'SIGNÉ':'EN ATTENTE DE VALIDATION')+'</div>'}).join('')||'<p class=pxe>Aucun procès-verbal enregistré.</p>';
 /* 3. discipline */
 var ds=M.filter(function(m){return /cens|radi/i.test(sT(m))}).map(function(m){return {n:m.nom,t:/radi/i.test(sT(m))?'RADIATION':'CENSURE',s:['r','ACTIF']}});
 Dc.filter(function(d){return /censure|radiation/i.test(String(d.type||''))&&d.st!=='Archivé'}).forEach(function(d){ds.push({n:d.mb||d.nm||d.objet||'—',t:/radi/i.test(d.type)?'RADIATION':'CENSURE',s:d.st==='Validé'?['b','NOTIFIÉ']:['o','EN ATTENTE']})});
 var _s={};ds=ds.filter(function(x){var k=String(x.n).toLowerCase()+x.t;if(_s[k])return false;_s[k]=1;return true});var pend=ds.filter(function(x){return x.s[1]==='EN ATTENTE'}).length;
 var dtab=ds.length?'<table><tr><th>Membre</th><th>Type</th><th>Statut</th></tr>'+ds.slice(0,6).map(function(x){return '<tr><td>'+Eh(x.n)+'</td><td>'+x.t+'</td><td>'+pill(x.s[0],x.s[1])+'</td></tr>'}).join('')+'</table>':'<p class=pxe>Aucune mesure disciplinaire en cours.</p>';
 /* transferts & mutations (membres) */
 var tr=[];M.forEach(function(m){var s=sT(m);if(/transf/i.test(s))tr.push({n:m.nom,st:/demand/i.test(s)?1:2,m:m})});
 Dc.filter(function(d){return /transfert/i.test(String(d.type||''))&&!tr.some(function(x){return x.n===(d.mb||d.nm)})}).slice(-3).forEach(function(d){tr.push({n:d.mb||d.nm||d.objet,st:d.st==='Validé'?2:d.st==='Envoyé au Pasteur'?1:0,m:{nom:d.mb||d.nm}})});
 var trh=tr.slice(0,3).map(function(x){var pc=[33,66,100][x.st];return '<div class=pxr style="display:block;border-left-color:#4a90d9"><div style="display:flex;gap:9px;align-items:center">'+av(x.m)+'<div class=t><b>TRANSFERT — '+Eh(x.n||'Membre')+'</b></div></div><div class=pxbar><i style="width:'+pc+'%"></i></div><div class=pxst><span class="'+(x.st>=0?'on':'')+'">Demande reçue</span><span class="'+(x.st>=1?'on':'')+'">Attente validation</span><span class="'+(x.st>=2?'on':'')+'">Transféré</span></div></div>'}).join('')||'<p class=pxe>Aucun transfert ou mutation en cours.</p>';
 /* 4. calendrier */
 var mon=monday(T0),acts=Ac.filter(function(a){return a.date}).slice();var byDay={};acts.forEach(function(a){byDay[String(a.date).slice(0,10)]=1});
 var wk='';['L','M','M','J','V','S','D'].forEach(function(l,i){var d=new Date(mon);d.setDate(d.getDate()+i);var k=iso(d);wk+='<span class="'+(k===today?'t ':'')+(byDay[k]?'e':'')+'" title="'+k+'">'+l+'<br><b style="font-size:12px">'+d.getDate()+'</b></span>'});
 var up=acts.filter(function(a){return String(a.date).slice(0,10)>=today}).sort(function(a,b){return String(a.date)+(a.h||'')<String(b.date)+(b.h||'')?-1:1}).slice(0,4);
 var ev=up.map(function(a){return '<div class="pxr b"><div class=t><b>'+Eh(a.nom||'Activité')+(a.h?' — '+Eh(a.h):'')+'</b><small>'+Eh(fdate(a.date))+(a.lieu?' · '+Eh(a.lieu):'')+'</small></div></div>'}).join('')||'<p class=pxe>Aucune réunion ou activité à venir.</p>';
 var seen={},conf=[];acts.filter(function(a){return String(a.date).slice(0,10)>=today}).forEach(function(a){var k=String(a.date).slice(0,10)+'|'+(a.h||'')+'|'+(a.lieu||'');(seen[k]=seen[k]||[]).push(a)});
 Object.keys(seen).forEach(function(k){if(seen[k].length>1)conf.push(seen[k])});
 var alerts=conf.slice(0,2).map(function(g){return '<div class=pxal>⚠️ <b>ALERTE CONFLIT</b> — '+g.map(function(a){return Eh(a.nom||'Activité')}).join(' / ')+' le '+Eh(fdate(g[0].date))+(g[0].h?' à '+Eh(g[0].h):'')+(g[0].lieu?' ('+Eh(g[0].lieu)+')':'')+'</div>'}).join('');
 var eg=sf(function(){return db.eg&&db.eg.nom||''},'');
 var tk=function(l,n,m){return '<div class="pxr '+(n?'w':'')+'"><div class=t><b>'+(n?'⏳ ':'✅ ')+Eh(l)+'</b></div><span class="pk '+(n?'o':'g')+'">'+n+'</span></div>'};
 return '<div class=pxsx><div class=pxsh><div><h2>🗂️ Centre de commande du secrétariat</h2><small>'+(eg?Eh(eg)+' · ':'')+new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</small></div><span><button onclick="PXSEC.refresh()">↻ Actualiser</button> <button onclick="PXSEC.toggle()">Vue classique</button></span></div>'+
 '<div class=pxg>'+
 '<div class=pxp><h3>Membres <b>//</b> Gestion &amp; enregistrement</h3><input class=pxq placeholder="🔍 Rechercher un membre…" oninput="PXSEC.flt(this)">'+queue+'<div class=pxk2><div><b>'+actifs+'</b><small>Membres actifs</small></div><div><b>'+recents+'</b><small>Adhésions récentes (30 j)</small></div></div></div>'+
 '<div class=pxp><h3>Correspondance &amp; PV</h3>'+(stream||'')+(docsC||'')+(!stream&&!docsC?'<p class=pxe>Aucun courrier à traiter.</p>':'')+'<h3 style="margin-top:12px">Procès-verbaux</h3>'+pvs+'</div>'+
 '<div class=pxp><h3>Conseil de discipline <b>//</b> Censures &amp; radiations</h3>'+dtab+'<div class=pxk2><div><b>'+ds.length+'</b><small>Cas en cours</small></div><div><b>'+pend+'</b><small>En attente</small></div></div><h3 style="margin-top:12px">Transferts &amp; mutations</h3>'+trh+'</div>'+
 '<div class=pxp><h3>Calendrier &amp; réunions</h3><div class=pxwk>'+wk+'</div>'+ev+alerts+'<h3 style="margin-top:12px">Système &amp; accès <b>//</b> Tâches secrétariat</h3><div class=pxbt><button class=pxa onclick="PXSEC.act(\'mb\')">➕ Enregistrer membre</button><button class=pxa onclick="PXSEC.act(\'pv\')">📝 Rédiger PV</button><button onclick="PXSEC.act(\'cens\')">⚖️ Valider censure</button><button onclick="PXSEC.act(\'trf\')">🔄 Dispatch transfert</button></div></div>'+
 '</div></div>'},
 flt:function(el){var q=String(el.value||'').toLowerCase();var b=el.parentNode.querySelectorAll('.pxr[data-n]');for(var i=0;i<b.length;i++)b[i].style.display=b[i].getAttribute('data-n').indexOf(q)>=0?'':'none'},
 act:function(k){
  var click=function(rx){setTimeout(function(){sf(function(){var m=document.getElementById('main');var bs=[].slice.call(m.querySelectorAll('button'));var b=bs.find(function(x){return rx.test(x.textContent)});if(b)b.click()})},350)};
  if(k==='mb'){go('membres');click(/^\s*\+|nouveau|ajouter/i)}
  else if(k==='pv'){go('secretariat');setTimeout(function(){sf(function(){if(typeof frmD==='function'){frmD();var t=document.getElementById('f_type');if(t){t.value='PV'}}})},400)}
  else if(k==='cens'){go('membres')}
  else{go('transferts')}},
 classic:function(v){try{localStorage.setItem('pxsec_classic',v?'1':'0')}catch(e){}},
 refresh:function(){go('secretariat')},
 toggle:function(){window.PXSEC.classic(!window.PXSEC.isC());go('secretariat')},
 preview:function(){var m=document.getElementById('main');if(m){window.PXSEC.shown=true;m.innerHTML=window.PXSEC.html()}}};
sf(function(){var o=V.secretariat;if(typeof o==='function'&&!o.__pxk){var w=function(){
  if(!window.PXSEC.isC()){window.PXSEC.shown=true;try{return window.PXSEC.html()}catch(e){try{console.error('Centre de commande',e)}catch(x){}}}
  window.PXSEC.shown=false;
  var pre='<div class=card><button onclick="PXSEC.toggle()">🗂️ Revenir au Centre de commande</button></div>';
  var h=o.apply(this,arguments);return typeof h==='string'?pre+h:h};w.__pxk=1;V.secretariat=w}});
sf(function(){if(typeof P==='object'&&P&&typeof P.secretariat==='function'&&!P.secretariat.__pxk){var p0=P.secretariat;var pw=function(){if(window.PXSEC.shown)return;try{return p0.apply(this,arguments)}catch(e){try{console.warn(e)}catch(x){}}};pw.__pxk=1;P.secretariat=pw}});
/* ---------- 4. TABLEAU DE BORD SUPERADMIN n°2 : MASTER CONTROL (animé, style cybersécurité) ---------- */
var MC_MASK=["000000000000000000000000000000000000000000011111111000000000000000000000000000000000000000000000000000000000000000000000", "000000000000000000000000000000001111011111111111111110000000000000000000000000000000000000000000000000000000000000000000", "000000000000000000000000000000111100011111111111111111000000000000000000000000000000000000001100000000000000000000000000", "000000000000000000000000000111100000000011111111111111000000000000000000000000000000000111111111111000000000000000000000", "000000011110000000001111110000001111100000111111111110000000000000001100000000000001111111111111111111111111111000000000", "000001111111111111111111111111110111111000111111100000000000000001111111111111111111111111111111111111111111111111111111", "000011111111111111111111111111100000111000011111000011100000000111101111111111111111111111111111111111111111111111111110", "000001111111111111111111111110000000000000001110000000000000001111011111111111111111111111111111111111111111111111111000", "000000011000001111111111111110000011111000000000000000000000000011001111111111111111111111111111111111111110000011000000", "000000000000000011111111111111000011111100000000000000000010000000011111111111111111111111111111111111111100000011000000", "000000000000000001111111111111100111111110000000000000000101011111111111111111111111111111111111111111111110000010000000", "000000000000000000111111111111111111111110000000000000000001111111111111111111111111111111111111111111111110000000000000", "000000000000000000011111111111111111111000000000000000000001111111111111111111111111111111111111111111111100000000000000", "000000000000000000011111111111111111100000000000000000000001110100111000011100111111111111111111111111111001000000000000", "000000000000000000011111111111111111000000000000000000000111000001011111111100111111111111111111111111100000000000000000", "000000000000000000011111111111111110000000000000000000000111000000010111111110111111111111111111111100100010000000000000", "000000000000000000001111111111111100000000000000000000000011111100000000111111111111111111111111111100001100000000000000", "000000000000000000000111111111111000000000000000000000000111111111011000111111111111111111111111111100000000000000000000", "000000000000000000000001111100001000000000000000000000000111111111111111111101111111111111111111111110000000000000000000", "000000000000000000000000111100000000000000000000000000011111111111111110111110001111111111111111111100000000000000000000", "000000000000000000000000011100001100000000000000000000011111111111111111011111110001111111111111110000000000000000000000", "000000000000000000000000011100100001100000000000000000111111111111111111111111100000111100011110000000000000000000000000", "000000000000000000000000000111100000000000000000000000011111111111111111101111000000111000011111000010000000000000000000", "000000000000000000000000000000110000000000000000000000111111111111111111111000000000011000000111000010000000000000000000", "000000000000000000000000000000000001110000000000000000011111111111111111111110000000011000000011000000000000000000000000", "000000000000000000000000000000000011111110000000000000001111111111111111111100000000000000000100000001000000000000000000", "000000000000000000000000000000000011111111100000000000000000000111111111111100000000000000000100001100000000000000000000", "000000000000000000000000000000000011111111100000000000000000000111111111111000000000000000001000011000000000000000000000", "000000000000000000000000000000000111111111111000000000000000000111111111110000000000000000000100111000001000000000000000", "000000000000000000000000000000000111111111111110000000000000000011111111100000000000000000000010000010000111000000000000", "000000000000000000000000000000000111111111111111000000000000000011111111100000000000000000000001110000000011100000000000", "000000000000000000000000000000000011111111111111000000000000000011111111100000000000000000000000000000000000000000000000", "000000000000000000000000000000000001111111111110000000000000000011111111100000000000000000000000000000111001000000000000", "000000000000000000000000000000000000111111111110000000000000000011111111100110000000000000000000000001111101000000000000", "000000000000000000000000000000000000011111111110000000000000000011111111000100000000000000000000000011111111100000000000", "000000000000000000000000000000000000111111111100000000000000000001111111000100000000000000000000001111111111110000000000", "000000000000000000000000000000000000111111110000000000000000000001111110000000000000000000000000001111111111110000000000", "000000000000000000000000000000000000111111110000000000000000000001111100000000000000000000000000001111111111111000000000", "000000000000000000000000000000000000111111100000000000000000000000111100000000000000000000000000001111111111111000000000", "000000000000000000000000000000000000111111000000000000000000000000000000000000000000000000000000000100000111110000000000", "000000000000000000000000000000000000111110000000000000000000000000000000000000000000000000000000000000000001110000000110", "000000000000000000000000000000000001111100000000000000000000000000000000000000000000000000000000000000000000000000000110", "000000000000000000000000000000000001111000000000000000000000000000000000000000000000000000000000000000000000000000001100", "000000000000000000000000000000000001110000000000000000000000000000000000000000000000000000000000000000000000000000000000", "000000000000000000000000000000000001100000000000000000000000000000000000000000000000000000000000000000000000000000000000", "000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000000000000000000000000", "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"];
var MC_GEO={cd:[15.3,-4.3,'rdc|congo kinshasa|republique democratique|rd congo|kinshasa'],cg:[15.3,-4.3,'brazzaville|congo brazza|republique du congo'],cm:[11.5,3.9,'cameroun|yaounde|douala'],ga:[9.4,0.4,'gabon|libreville'],ao:[13.2,-8.8,'angola|luanda'],zm:[28.3,-15.4,'zambie|lusaka'],tz:[39.2,-6.8,'tanzanie|dar es'],ke:[36.8,-1.3,'kenya|nairobi'],ug:[32.6,0.3,'ouganda|kampala'],rw:[30.1,-1.9,'rwanda|kigali'],bi:[29.4,-3.4,'burundi|bujumbura'],za:[28.0,-26.2,'afrique du sud|johannesburg|le cap'],ng:[3.4,6.5,'nigeria|lagos'],gh:[-0.2,5.6,'ghana|accra'],ci:[-4.0,5.3,'cote d ivoire|abidjan'],sn:[-17.4,14.7,'senegal|dakar'],ml:[-8.0,12.6,'mali|bamako'],bf:[-1.5,12.4,'burkina|ouagadougou'],bj:[2.4,6.4,'benin|cotonou'],tg:[1.2,6.1,'togo|lome'],ma:[-7.6,33.6,'maroc|casablanca'],dz:[3.1,36.7,'algerie|alger'],tn:[10.2,36.8,'tunisie|tunis'],eg:[31.2,30.0,'egypte|caire'],et:[38.7,9.0,'ethiopie|addis'],mg:[47.5,-18.9,'madagascar|antananarivo'],fr:[2.3,48.9,'france|paris'],be:[4.4,50.8,'belgique|bruxelles'],ch:[6.1,46.2,'suisse|geneve'],de:[13.4,52.5,'allemagne|berlin'],gb:[-0.1,51.5,'royaume|angleterre|londres'],ca:[-75.7,45.4,'canada|montreal|ottawa'],us:[-77.0,38.9,'etats unis|usa|washington|new york'],br:[-47.9,-15.8,'bresil|brasilia|sao paulo'],ht:[-72.3,18.5,'haiti|port au prince'],in:[77.2,28.6,'inde|delhi'],cn:[116.4,39.9,'chine|pekin'],jp:[139.7,35.7,'japon|tokyo'],au:[149.1,-35.3,'australie|sydney']};
var MC={}; window.PXMC=MC;
MC.dots=null;
MC.hist=[];MC.ok=0;MC.tot=0;MC.last=0;MC.seen={};MC.q='';MC.items=[];MC.srv=null;
var mcN=function(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
var mcP=function(lon,lat){return [(lon+180)/360*600,(84-lat)/3*5]};
var mcSup=function(){return !!(typeof me!=='undefined'&&me&&me.sup)};
var mcKey=function(){return 'pxmc_view_'+loginKey()};
MC.view=function(){try{return localStorage.getItem(mcKey())==='master'?'master':'std'}catch(e){return 'std'}};
MC.set=function(v){try{localStorage.setItem(mcKey(),v==='master'?'master':'std')}catch(e){}go('accueil')};
MC.bar=function(){var m=MC.view()==='master';return '<div class=card id=pxmcsw style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px"><b style="font-size:13px">🧭 Mon tableau de bord</b><button class="'+(m?'':'pri')+'" onclick="PXMC.set(\'std\')">🖥️ Tableau 1 — Standard</button><button class="'+(m?'pri':'')+'" onclick="PXMC.set(\'master\')">🛡️ Tableau 2 — Master Control</button><small class=mut>Vous pouvez changer à tout moment ; votre choix est mémorisé.</small></div>'};
function mcData(){
 var M=sf(function(){return Array.isArray(db.membres)?db.membres:[]},[]),U=sf(function(){return Array.isArray(db.users)?db.users:[]},[]),E=sf(function(){return Array.isArray(db.eglises)?db.eglises:[]},[]);
 var ch={},add=function(n,o){n=String(n||'').trim();if(!n)return;var k=mcN(n);if(!ch[k])ch[k]={nom:n,n:0,pays:'',ville:'',off:false};if(o){if(o.pays)ch[k].pays=o.pays;if(o.ville)ch[k].ville=o.ville;if(o.actif===false||o.is_active===false||o.blocked)ch[k].off=true}return ch[k]};
 E.forEach(function(e){add(e.nom||e.name,e)});
 M.forEach(function(m){if(!m)return;var c=add(m.egl);if(c&&!/^(transf|radi)/i.test(String(m.statut||'').normalize('NFD').replace(/[̀-ͯ]/g,'')))c.n++});
 U.forEach(function(u){if(u&&u.eglise)add(u.eglise)});
 var cur=sf(function(){return db.eg&&db.eg.nom},'');if(cur)add(cur);
 var L=Object.keys(ch).map(function(k){return ch[k]}).sort(function(a,b){return b.n-a.n});
 var adm=U.filter(function(u){return u&&(u.role==='admin'||u.sup)});
 var blocked=U.filter(function(u){return u&&u.blocked}).length;
 var actifs=M.filter(function(m){return m&&!/^(transf|radi|cens)/i.test(String(m.statut||'').normalize('NFD').replace(/[̀-ͯ]/g,''))}).length;
 var logs=sf(function(){return Array.isArray(db.logs)?db.logs:[]},[]);var d24=Date.now()-864e5;
 var alerts=logs.filter(function(l){return l&&(l.ts||0)>=d24&&/tentative|bloqu|refus|echec|échec|sanction|violation|non autoris/i.test(String(l.a||''))}).length;
 return {L:L,adm:adm,blocked:blocked,users:U.length,actifs:actifs,deps:sf(function(){return (db.depts||[]).length},0),alerts:alerts,logs:logs};
}
function mcLines(D){
 var out=[];D.logs.slice(-60).forEach(function(l){if(!l)return;var ts=l.ts||0,d=new Date(ts||Date.now());out.push({ts:ts,t:('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2),u:String(l.u||'—'),a:String(l.a||''),src:'L'})});
 (MC.srv||[]).forEach(function(r){var s=String(r.created_at||'').replace(' ','T');var d=new Date(/Z$|[+-]\d\d(:?\d\d)?$/.test(s)?(/[+-]\d\d$/.test(s)?s+':00':s):s+'Z');var ts=d.getTime()||0;out.push({ts:ts,t:ts?('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2):'--:--:--',u:String(r.actor||'système'),a:String(r.action||'')+(r.entity?' · '+r.entity:''),src:'S'})});
 out.sort(function(a,b){return a.ts-b.ts});
 var seen={},res=[];out.forEach(function(x){var k=x.ts+'|'+x.u+'|'+x.a;if(seen[k])return;seen[k]=1;var l=res[res.length-1];if(l&&l.u===x.u&&l.a.replace(/\d+/g,'#')===x.a.replace(/\d+/g,'#')&&x.ts-l.ts<60000){l.n=(l.n||1)+1;l.ts=x.ts;l.t=x.t;l.a=x.a;return}res.push(x)});
 return res.slice(-48);
}
function mcSev(a){return /tentative|bloqu|refus|echec|échec|sanction|violation|non autoris|erreur|alerte|invalide/i.test(a)?'w':/connexion|connect|cr[ée]|ajout|enregistr|valid|activ|sauvegard/i.test(a)?'g':'n'}
function mcStream(D){
 var q=MC.q.toLowerCase();var L=mcLines(D).filter(function(x){return !q||(x.u+' '+x.a).toLowerCase().indexOf(q)>=0});
 if(!L.length)return '<div class=mcl><span class=mcc>›</span> <span class=mcd>en attente d’événements…</span><i class=mccur></i></div>';
 return L.map(function(x,i){var k=x.ts+'|'+x.u+'|'+x.a;var nw=!MC.seen[k]&&MC.seen.__init;MC.seen[k]=1;return '<div class="mcl '+mcSev(x.a)+(nw?' nw':'')+'"><span class=mct>'+x.t+'</span><span class=mcd>│</span><span class=mcu>'+Eh(x.u.slice(0,10))+'</span><span class=mcd>│</span><span class=mca>'+Eh(x.a.slice(0,64))+'</span></div>'}).join('')+'<div class=mcl><span class=mcc>›</span><i class=mccur></i></div>';
}
function mcRing(id,p,txt,lbl,col){p=Math.max(0,Math.min(100,p||0));return '<div class=mcr><svg viewBox="0 0 64 64"><circle class=bg cx=32 cy=32 r=26></circle><circle class="fg '+(col||'')+'" data-ring="'+id+'" data-p="'+p+'" cx=32 cy=32 r=26 transform="rotate(-90 32 32)" stroke-dasharray="0 163.4"></circle><text x=32 y=36 text-anchor=middle data-rt="'+id+'">'+Eh(txt)+'</text></svg><small>'+Eh(lbl)+'</small></div>'}
function mcMap(D){
 if(!MC.dots){var d='',S=MC_MASK||[];S.forEach(function(r,y){for(var x=0;x<r.length;x++){if(r.charAt(x)==='1')d+='M'+(x*5+2.5)+' '+(y*5+2.5)+'h.01'}});MC.dots=d}
 var hub=mcP(MC_GEO.cd[0],MC_GEO.cd[1]);var arcs='',pts='',n=D.L.length;
 D.L.slice(0,60).forEach(function(c,i){var k=mcN((c.pays||'')+' '+(c.ville||'')+' '+c.nom),g=null;Object.keys(MC_GEO).some(function(code){return MC_GEO[code][2].split('|').some(function(w){if(k.indexOf(w)>=0){g=MC_GEO[code];return true}})});
  var p=g?mcP(g[0],g[1]):hub;var a=(i*2.399)%6.283,r=g?(i%3)*3:7+(i%5)*3;var x=p[0]+Math.cos(a)*r,y=p[1]+Math.sin(a)*r*.7;
  var cls=c.off?'off':(c.n>0?'':'idle');
  if(Math.abs(x-hub[0])+Math.abs(y-hub[1])>10){var mx=(x+hub[0])/2,my=Math.min(y,hub[1])-Math.abs(x-hub[0])*.28-6;var pth='M'+hub[0].toFixed(1)+' '+hub[1].toFixed(1)+'Q'+mx.toFixed(1)+' '+my.toFixed(1)+' '+x.toFixed(1)+' '+y.toFixed(1);arcs+='<path class=mca2 d="'+pth+'"></path>'+(i<14?'<circle r=1.8 class=mcpl><animateMotion dur="'+(2.6+(i%5)*.5)+'s" begin="'+((i%7)*.4)+'s" repeatCount=indefinite path="'+pth+'"></animateMotion></circle>':'')}
  pts+='<g class="mcpt '+cls+'" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><circle class=pr r=3></circle><circle r=2.2></circle><title>'+Eh(c.nom)+' · '+c.n+' membre(s)'+(c.off?' · désactivée':'')+'</title></g>'});
 return '<svg class=mcmap viewBox="0 0 600 235" preserveAspectRatio="xMidYMid meet"><path class=mcland d="'+MC.dots+'"></path>'+arcs+pts+'<g transform="translate('+hub[0].toFixed(1)+' '+hub[1].toFixed(1)+')"><circle class=mchub r=4></circle><circle class=mchr r=4></circle></g></svg>';
}
MC.html=function(){
 var D=mcData(),on=(MC.tot===0||MC.last>=0);/* statut = resultat reel du dernier ping */
 var st=!on?['HORS LIGNE','r']:(D.alerts>0||D.blocked>0?['SURVEILLÉ','o']:['ACTIF','g']);
 var now=new Date();var hm=('0'+now.getHours()).slice(-2)+':'+('0'+now.getMinutes()).slice(-2);
 var top=D.L.slice(0,14),mx=Math.max.apply(null,top.map(function(c){return c.n}).concat([1]));
 var bars=top.map(function(c,i){return '<i style="height:'+Math.max(6,Math.round(c.n/mx*100))+'%;animation-delay:'+(i*60)+'ms" title="'+Eh(c.nom)+' : '+c.n+'"></i>'}).join('')||'<small class=mcd>Aucune église</small>';
 var legend=[['ÉGLISES',D.L.length,'#2dd4bf'],['MEMBRES ACTIFS',D.actifs,'#38bdf8'],['DÉPARTEMENTS',D.deps,'#6366f1']].map(function(r){return '<div class=mcg><b style="background:'+r[2]+'"></b><span>'+r[0]+':</span><em data-cnt="'+r[1]+'">'+nf(r[1])+'</em></div>'}).join('');
 var q=MC.q.toLowerCase();
 var adm=D.adm.filter(function(u){return !q||(String(u.nom||'')+' '+String(u.login||'')+' '+String(u.eglise||'')).toLowerCase().indexOf(q)>=0}).slice(0,40).map(function(u){var ok=!u.blocked;return '<div class="mcad'+(ok?'':' off')+'"><span>'+Eh(String(u.login||u.nom||'—').toUpperCase().slice(0,16))+'</span><small>'+Eh(String(u.eglise||(u.sup?'Super admin':'Toutes églises')).slice(0,18))+'</small><i class="dt '+(ok?'g':'r')+'"></i><i class="dt '+(u.sup?'g':'b')+'"></i></div>'}).join('')||'<small class=mcd>Aucun administrateur</small>';
 var actAdm=D.adm.filter(function(u){return !u.blocked}).length;
 var safe=D.users?Math.round((D.users-D.blocked)/D.users*100):100;
 var kb=sf(function(){return Math.round(JSON.stringify(db).length/1024)},0);
 return '<div class=pxmc id=pxmc><div class=mcsc></div>'+
 '<div class=mchd><div class=mcck><b id=mcclk>'+hm+'</b><small id=mcsec>:'+('0'+now.getSeconds()).slice(-2)+'</small></div><div><div class=mch>SUPERADMIN MASTER CONTROL</div><div class=mcst>GLOBAL NETWORK STATUS: <b class="'+st[1]+'" id=mcnet>'+st[0]+'</b></div></div>'+
 '<div class=mctl><input id=mcq placeholder="Rechercher…" value="'+Eh(MC.q)+'" oninput="PXMC.find(this.value)"><button class="mcbn" title="Alertes de sécurité" onclick="go(\'superadmin\')">🔔<b id=mcbell>'+(D.alerts+D.blocked)+'</b></button><button class=mcsw onclick="PXMC.set(\'std\')">🖥️ Tableau 1</button><button class="mcsw on">🛡️ Tableau 2</button></div></div>'+
 '<div class=mcgrid>'+
 '<div class="mcc1 mcp"><h3>MULTI-TENANT STRUCTURES <u>···</u></h3><div class=mckl>TOTAL ÉGLISES:</div><div class=mcbig data-cnt="'+D.L.length+'">'+nf(D.L.length)+'</div><div class=mcbars>'+bars+'</div>'+legend+'</div>'+
 '<div class="mcc2 mcp"><h3>ACTIVE ADMINISTRATORS <u>···</u></h3><div class=mckl>ADM ACTIFS: <b class=mcbg data-cnt="'+actAdm+'">'+actAdm+'</b></div><div class=mcal>'+adm+'</div></div>'+
 '<div class="mcc3 mcp"><h3>SYSTEM HEALTH <u>···</u></h3><div class=mcrings>'+mcRing('lat',0,'—','LATENCE API')+mcRing('mem',0,'—','MÉMOIRE')+mcRing('sto',0,'—','STOCKAGE')+mcRing('up',0,'—','DISPONIBILITÉ','ok')+'</div><div class=mcub><div><small>DISPONIBILITÉ:</small><b id=mcupv>—</b></div><div class=mclt><small>LATENCE:</small><b id=mcltv>—</b><div class=mcbar><i id=mclbar style="width:0"></i></div></div></div></div>'+
 '<div class="mcc4 mcp mcaud"><h3>REAL-TIME AUDIT STREAM <u>···</u></h3><div class=mcstream id=mcstream>'+mcStream(D)+'</div></div>'+
 '<div class="mcc5 mcp"><h3>SÉCURITÉ &amp; DONNÉES <u>···</u></h3><div class=mcrow><div><small>COMPTES SAINS:</small><b>'+safe+'%</b></div>'+mcRing('safe',safe,safe+'%','','ok')+'</div><div class=mcrow><div><small>ALERTES 24 H:</small><b data-cnt="'+D.alerts+'">'+D.alerts+'</b></div>'+mcRing('al',Math.min(100,D.alerts*10),String(D.alerts),'',D.alerts?'wa':'ok')+'</div><div class=mcrow><div><small>DONNÉES:</small><b>'+(kb>1024?(kb/1024).toFixed(1)+' Mo':kb+' Ko')+'</b></div>'+mcRing('dat',Math.min(100,Math.round(kb/50)),Math.min(100,Math.round(kb/50))+'%','')+'</div></div>'+
 '<div class="mcc6 mcp"><h3>DATABASE STATUS <u>···</u></h3><div class=mcdb><small>DB_PRIMARY:</small><b id=mcdb>…</b></div><div class=mcdb><small>SYNCHRONISATION:</small><b id=mcsy>…</b></div><div class=mcdb><small>LATENCE:</small><b id=mcdl>—</b></div><div class=mcspark id=mcspark></div></div>'+
 '<div class="mcc7 mcp"><h3>GLOBAL ACCESS CONTROL <u>···</u></h3>'+mcMap(D)+'<div class=mclg><span><i class=a></i>Églises ('+D.L.length+')</span><span><i class=b></i>Administrateurs ('+D.adm.length+')</span><span><i class=c></i>Alertes ('+(D.alerts+D.blocked)+')</span><span><i class=d></i>Désactivées ('+D.L.filter(function(c){return c.off}).length+')</span></div></div>'+
 '</div></div>';
};
MC.find=function(v){MC.q=String(v||'');var D=mcData();var e=document.getElementById('mcstream');if(e)e.innerHTML=mcStream(D);var a=document.querySelector('.mcal');if(a){var h=MC.html();var t=document.createElement('div');t.innerHTML=h;var n=t.querySelector('.mcal');if(n)a.innerHTML=n.innerHTML}};
function mcPing(){
 var t0=performance.now();if(MC.pb&&t0-MC.pb<9000)return;MC.pb=t0;var done=0,tm=setTimeout(function(){fin(false)},8000);
 var fin=function(ok){if(done)return;done=1;clearTimeout(tm);MC.pb=0;MC.tot++;var ms=Math.round(performance.now()-t0);if(ok){MC.ok++;MC.hist.push(ms)}else MC.hist.push(null);if(MC.hist.length>40)MC.hist.shift();MC.last=ok?ms:-1;mcPaint()};
 try{
  if(typeof window.__srvMode==='function'&&window.__srvMode()&&window.GS&&GS.srvApi){GS.srvApi('health','x',undefined).then(function(){fin(true)},function(){fin(false)})}
  else{var b='/api/';try{var c=JSON.parse(localStorage.getItem('egl_api')||'null');if(c&&c.base)b=c.base}catch(e){}fetch(b+'health.php',{cache:'no-store'}).then(function(r){fin(r.ok)},function(){fin(false)})}
 }catch(e){fin(false)}
}
function mcSetRing(id,p,txt){var f=document.querySelector('[data-ring="'+id+'"]');if(!f)return;p=Math.max(0,Math.min(100,p));f.setAttribute('data-p',p);f.setAttribute('stroke-dasharray',(p*1.634).toFixed(1)+' 163.4');var t=document.querySelector('[data-rt="'+id+'"]');if(t)t.textContent=txt}
function mcPaint(){
 if(!document.getElementById('pxmc'))return;
 var ok=MC.tot?MC.ok/MC.tot*100:100,ms=MC.tot?MC.last:-2;
 mcSetRing('lat',ms>=0?Math.min(100,ms/5):0,ms>=0?ms+'ms':(ms===-2?'…':'—'));
 mcSetRing('up',ok,ok.toFixed(ok===100?0:1)+'%');
 var mem=sf(function(){var m=performance.memory;return m?Math.round(m.usedJSHeapSize/m.jsHeapSizeLimit*100):null},null);mcSetRing('mem',mem==null?0:mem,mem==null?'n/d':(mem<1?'<1':mem)+'%');
 var set=function(id,v){var e=document.getElementById(id);if(e)e.textContent=v};
 set('mcupv',ok.toFixed(2)+'%');set('mcltv',ms>=0?ms+' ms':(ms===-2?'…':'hors ligne'));set('mcdl',ms>=0?ms+' ms':(ms===-2?'…':'—'));
 var lb=document.getElementById('mclbar');if(lb)lb.style.width=(ms>=0?Math.max(4,Math.min(100,ms/5)):(ms===-2?4:100))+'%';
 var srv=sf(function(){return typeof window.__srvMode==='function'&&window.__srvMode()},false);
 var d=document.getElementById('mcdb');if(d){d.textContent=ms===-2?'…':(ms<0?'OFFLINE':(srv?'ONLINE':'LOCAL'));d.className=(ms<0&&ms!==-2)?'r':'g'}
 var s=document.getElementById('mcsy');if(s){s.textContent=srv?'ACTIVE':'LOCALE';s.className=srv?'g':'o'}
 var sp=document.getElementById('mcspark');if(sp){var mx=Math.max.apply(null,MC.hist.filter(function(x){return x!=null}).concat([20]));sp.innerHTML=MC.hist.map(function(x){return '<i style="height:'+(x==null?100:Math.max(6,Math.round(x/mx*100)))+'%" class="'+(x==null?'x':'')+'"></i>'}).join('')}
 if(navigator.storage&&navigator.storage.estimate){navigator.storage.estimate().then(function(e){if(e&&e.quota)mcSetRing('sto',e.usage/e.quota*100,(e.usage/e.quota*100<1?'<1':Math.round(e.usage/e.quota*100))+'%')}).catch(function(){})}
}
function mcSrvLog(){
 if(!(typeof window.__srvMode==='function'&&window.__srvMode()&&window.GS&&GS.srvApi))return;
 try{GS.srvApi('audit','list',undefined,'limit=40').then(function(j){if(j&&Array.isArray(j.items)){MC.srv=j.items.slice().reverse();var e=document.getElementById('mcstream');if(e&&!MC.q){e.innerHTML=mcStream(mcData());e.scrollTop=e.scrollHeight}}},function(){})}catch(e){}
}
MC.boot=function(){
 var r=document.getElementById('pxmc');if(!r)return;MC.seen.__init=1;
 requestAnimationFrame(function(){r.classList.add('on');[].forEach.call(r.querySelectorAll('[data-cnt]'),function(el){var to=+el.getAttribute('data-cnt')||0,t0=performance.now();var f=function(t){var k=Math.min(1,(t-t0)/1100);el.textContent=nf(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)});
  [].forEach.call(r.querySelectorAll('[data-ring]'),function(f){var p=+f.getAttribute('data-p')||0;f.setAttribute('stroke-dasharray',(p*1.634).toFixed(1)+' 163.4')});var s=document.getElementById('mcstream');if(s)s.scrollTop=s.scrollHeight});
 mcPing();mcSrvLog();mcPaint();
};
if(!window.__pxmcT){window.__pxmcT=1;var tk=0;setInterval(function(){sf(function(){var r=document.getElementById('pxmc');if(!r)return;tk++;var n=new Date();var c=document.getElementById('mcclk');if(c)c.textContent=('0'+n.getHours()).slice(-2)+':'+('0'+n.getMinutes()).slice(-2);var s=document.getElementById('mcsec');if(s)s.textContent=':'+('0'+n.getSeconds()).slice(-2);
 if(tk%6===0)mcPing();if(tk%8===0){mcSrvLog();var e=document.getElementById('mcstream');if(e&&!MC.q){var near=e.scrollHeight-e.scrollTop-e.clientHeight<40;e.innerHTML=mcStream(mcData());if(near)e.scrollTop=e.scrollHeight}}
 var nt=document.getElementById('mcnet');if(nt&&MC.tot>0&&MC.last<0){nt.textContent='HORS LIGNE';nt.className='r'}else if(nt&&MC.tot>0&&MC.last>=0&&nt.className==='r'){nt.textContent='ACTIF';nt.className='g'}})},1000)}
function mcCss(){if(document.getElementById('pxmc_css'))return;var s=document.createElement('style');s.id='pxmc_css';s.textContent=
'.pxmc{position:relative;overflow:hidden;border-radius:14px;padding:16px;color:#cfeff0;font-family:ui-monospace,Menlo,Consolas,monospace;background:radial-gradient(1200px 500px at 15% -10%,#0d3a46 0,transparent 60%),radial-gradient(900px 500px at 100% 100%,#0a2c3d 0,transparent 55%),#050b12;border:1px solid #14515a;box-shadow:0 0 0 1px #0a2a33 inset,0 10px 40px rgba(0,0,0,.45)}'+
'.pxmc:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(45,212,191,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(45,212,191,.06) 1px,transparent 1px);background-size:34px 34px;pointer-events:none}'+
'.mcsc{position:absolute;left:0;right:0;height:120px;top:-120px;background:linear-gradient(180deg,transparent,rgba(45,212,191,.10),transparent);animation:mcscan 7s linear infinite;pointer-events:none;z-index:3}@keyframes mcscan{to{top:100%}}'+
'.pxmc *{box-sizing:border-box}.mchd{position:relative;z-index:2;display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:14px}.mchd .mch{margin:0;font:700 22px/1.1 "Segoe UI",system-ui,sans-serif;letter-spacing:.14em;color:#e8fffb;text-shadow:0 0 14px rgba(45,212,191,.55)}'+
'.mcck{border:1px solid #1f6f73;border-radius:6px;padding:6px 12px;background:rgba(5,25,32,.8);box-shadow:0 0 14px rgba(45,212,191,.25) inset;display:flex;align-items:baseline;gap:2px}.mcck b{font:600 26px/1 ui-monospace,Consolas,monospace;color:#9ff5e6;text-shadow:0 0 10px #2dd4bf}.mcck small{color:#4fb9aa;font-size:13px}'+
'.mcst{font-size:12px;letter-spacing:.12em;color:#7fb8b4;margin-top:4px}.mcst b{font-size:15px}.pxmc .g{color:#34f5c5;text-shadow:0 0 8px #14b8a6}.pxmc .o{color:#fbbf24}.pxmc .r{color:#ff5d73;text-shadow:0 0 8px #e11d48}'+
'.mctl{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.mctl input{background:rgba(5,25,32,.85);border:1px solid #1f6f73;color:#bff7ee;border-radius:6px;padding:7px 10px;width:170px;font-family:inherit}.mctl button{background:rgba(5,25,32,.85);border:1px solid #1f6f73;color:#9ff5e6;border-radius:6px;padding:7px 10px;cursor:pointer;font-family:inherit}.mctl button.on,.mctl button:hover{background:#0f4a52;box-shadow:0 0 12px rgba(45,212,191,.45)}.mcbn b{margin-left:5px;background:#e11d48;color:#fff;border-radius:9px;padding:0 6px;font-size:11px}'+
'.pxmc .v17q{display:none!important}.mcgrid{position:relative;z-index:2;display:grid;gap:12px;grid-template-columns:1fr 1fr 1.7fr 1.3fr;grid-template-areas:"c1 c2 c3 c4" "c5 c6 c7 c4"}.mcc1{grid-area:c1}.mcc2{grid-area:c2}.mcc3{grid-area:c3}.mcc4{grid-area:c4}.mcc5{grid-area:c5}.mcc6{grid-area:c6}.mcc7{grid-area:c7}'+
'.mcp{position:relative;background:linear-gradient(160deg,rgba(10,38,48,.88),rgba(6,22,31,.92));border:1px solid #14565d;border-radius:8px;padding:12px;min-width:0;box-shadow:0 0 18px rgba(20,184,166,.10) inset;transition:box-shadow .3s,border-color .3s}.mcp:hover{border-color:#2dd4bf;box-shadow:0 0 22px rgba(45,212,191,.28),0 0 18px rgba(20,184,166,.15) inset}'+
'.mcp:before,.mcp:after{content:"";position:absolute;width:10px;height:10px;border:2px solid #2dd4bf;opacity:.8}.mcp:before{left:-1px;top:-1px;border-right:0;border-bottom:0}.mcp:after{right:-1px;bottom:-1px;border-left:0;border-top:0}'+
'.mcp h3{margin:0 0 10px;font:600 12px/1 "Segoe UI",system-ui,sans-serif;letter-spacing:.16em;color:#9fe9df;display:flex;justify-content:space-between}.mcp h3 u{text-decoration:none;color:#3c8c8c}.mckl{font-size:12px;color:#8fc3c0;letter-spacing:.08em}.mcbig{font:700 34px/1.1 "Segoe UI",system-ui,sans-serif;color:#e8fffb;text-shadow:0 0 12px rgba(45,212,191,.5);margin:2px 0 8px}.mcbg{color:#e8fffb;font-size:22px}'+
'.mcbars{height:86px;display:flex;align-items:flex-end;gap:4px;border-bottom:1px solid #14565d;margin-bottom:8px}.mcbars i{flex:1;background:linear-gradient(180deg,#34f5c5,#0e7c86);border-radius:2px 2px 0 0;transform-origin:bottom;transform:scaleY(0);box-shadow:0 0 8px rgba(52,245,197,.4)}.pxmc.on .mcbars i{animation:mcgrow .9s cubic-bezier(.2,.8,.2,1) forwards}@keyframes mcgrow{to{transform:scaleY(1)}}'+
'.mcg{display:flex;align-items:center;gap:7px;font-size:11px;color:#8fc3c0;margin-top:4px}.mcg b{width:10px;height:10px;border-radius:2px;display:inline-block}.mcg em{margin-left:auto;font-style:normal;color:#e8fffb}'+
'.mcal{max-height:218px;overflow:auto;margin-top:8px;display:flex;flex-direction:column;gap:5px;padding-right:2px}.mcad{display:flex;align-items:center;gap:6px;background:rgba(14,60,70,.55);border:1px solid #14565d;border-radius:4px;padding:5px 8px;font-size:11px;color:#bff7ee;animation:mcin .5s both}.mcad span{flex:1;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mcad small{color:#5fa7a4;font-size:10px;max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mcad.off{opacity:.55}'+
'.dt{width:8px;height:8px;border-radius:50%;display:inline-block}.dt.g{background:#34f5c5;box-shadow:0 0 8px #34f5c5;animation:mcpulse 2s infinite}.dt.r{background:#ff5d73;box-shadow:0 0 8px #ff5d73}.dt.b{background:#38bdf8;box-shadow:0 0 8px #38bdf8}@keyframes mcpulse{50%{opacity:.35}}@keyframes mcin{from{opacity:0;transform:translateX(-8px)}}'+
'.mcrings{display:flex;justify-content:space-around;gap:6px;flex-wrap:wrap}.mcr{text-align:center}.mcr svg{width:72px;height:72px;filter:drop-shadow(0 0 6px rgba(45,212,191,.45))}.mcr .bg{fill:none;stroke:#0e3a44;stroke-width:6}.mcr .fg{fill:none;stroke:#2dd4bf;stroke-width:6;stroke-linecap:round;transition:stroke-dasharray 1.4s cubic-bezier(.2,.8,.2,1)}.mcr .fg.ok{stroke:#34f5c5}.mcr .fg.wa{stroke:#fbbf24}.mcr text{fill:#e8fffb;font:700 12px "Segoe UI",system-ui,sans-serif}.mcr small{display:block;color:#8fc3c0;font-size:10px;letter-spacing:.1em;margin-top:2px}'+
'.mcub{display:flex;gap:18px;margin-top:12px;border-top:1px solid #14565d;padding-top:10px;flex-wrap:wrap}.mcub small{display:block;color:#8fc3c0;font-size:10px;letter-spacing:.1em}.mcub b{font:700 20px "Segoe UI",system-ui,sans-serif;color:#9ff5e6}.mclt{flex:1;min-width:140px}.mcbar{height:5px;background:#0e3a44;border-radius:3px;margin-top:6px;overflow:hidden}.mcbar i{display:block;height:100%;background:linear-gradient(90deg,#14b8a6,#34f5c5);box-shadow:0 0 8px #34f5c5;transition:width .8s}'+
'.mcrow{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(20,86,93,.6);padding:4px 0}.mcrow:last-child{border:0}.mcrow small{display:block;color:#8fc3c0;font-size:10px;letter-spacing:.1em}.mcrow b{font:700 24px "Segoe UI",system-ui,sans-serif;color:#9ff5e6;text-shadow:0 0 10px rgba(45,212,191,.4)}.mcrow .mcr svg{width:52px;height:52px}.mcrow .mcr text{font-size:13px}'+
'.mcdb{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}.mcdb small{color:#8fc3c0;font-size:10px;letter-spacing:.1em}.mcdb b{font:700 20px "Segoe UI",system-ui,sans-serif;letter-spacing:.06em}.mcspark{height:46px;display:flex;align-items:flex-end;gap:2px;border-top:1px solid #14565d;padding-top:6px}.mcspark i{flex:1;background:#14b8a6;opacity:.85;border-radius:1px;animation:mcgrow .6s both;transform-origin:bottom}.mcspark i.x{background:#e11d48}'+
'.mcmap{width:100%;height:auto;display:block}.mcland{fill:none;stroke:#2bb5ab;stroke-width:2.5;stroke-linecap:round;opacity:.85;filter:drop-shadow(0 0 2px rgba(45,212,191,.5))}.mca2{fill:none;stroke:#34f5c5;stroke-width:.9;stroke-dasharray:3 4;opacity:.7;animation:mcflow 1.6s linear infinite}@keyframes mcflow{to{stroke-dashoffset:-14}}.mcpl{fill:#e8fffb;filter:drop-shadow(0 0 3px #34f5c5)}'+
'.mcpt circle{fill:#34f5c5;r:2.6px}.mcpt .pr{fill:none;stroke:#34f5c5;stroke-width:.8;animation:mcring 2.4s ease-out infinite;transform-box:fill-box;transform-origin:center}.mcpt.idle circle{fill:#38bdf8}.mcpt.idle .pr{stroke:#38bdf8}.mcpt.off circle{fill:#ff5d73}.mcpt.off .pr{stroke:#ff5d73}@keyframes mcring{from{transform:scale(.6);opacity:1}to{transform:scale(3.2);opacity:0}}.mchub{fill:#fbbf24}.mchr{fill:none;stroke:#fbbf24;stroke-width:1;animation:mcring 2s ease-out infinite;transform-box:fill-box;transform-origin:center}'+
'.mclg{display:flex;gap:14px;flex-wrap:wrap;font-size:10px;color:#8fc3c0;letter-spacing:.08em;margin-top:6px}.mclg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}.mclg .a{background:#34f5c5}.mclg .b{background:#38bdf8}.mclg .c{background:#fbbf24}.mclg .d{background:#ff5d73}'+
'.mcaud{display:flex;flex-direction:column;min-height:420px}.mcstream{flex:1;overflow:auto;font-size:10.5px;line-height:1.55;max-height:640px;background:rgba(2,10,15,.7);border:1px solid #0e3a44;border-radius:4px;padding:8px}.mcl{white-space:normal;word-break:break-word;color:#7fe7c9;padding-left:0;margin-bottom:1px}.mcx{color:#fbbf24}.mcl.n{color:#8fc3c0}.mcl.w{color:#fbbf24}.mcl.nw{animation:mcnew 1.4s ease-out}@keyframes mcnew{from{background:rgba(52,245,197,.35);transform:translateX(10px)}}.mct{color:#38bdf8}.mcd{color:#2c6b70;margin:0 5px}.mcu{color:#9ff5e6}.mcc{color:#34f5c5}.mccur{display:inline-block;width:7px;height:12px;background:#34f5c5;margin-left:3px;vertical-align:-2px;animation:mcblink 1s steps(2) infinite}@keyframes mcblink{50%{opacity:0}}'+
'@media(max-width:1180px){.mcgrid{grid-template-columns:1fr 1fr;grid-template-areas:"c1 c2" "c3 c3" "c5 c6" "c7 c7" "c4 c4"}}@media(max-width:640px){.mcgrid{grid-template-columns:1fr;grid-template-areas:"c1" "c2" "c3" "c5" "c6" "c7" "c4"}.mchd .mch{font-size:17px}.mctl{margin-left:0}}'+
'@media(prefers-reduced-motion:reduce){.pxmc *,.mcsc{animation:none!important}.mcbars i{transform:none}}';
document.head.appendChild(s)}
sf(mcCss);
function mcWrap(){sf(function(){var o=V.accueil;if(typeof o!=='function'||o.__pxmc)return;var w=function(){
  if(!mcSup())return o.apply(this,arguments);
  if(MC.view()==='master'){try{mcCss();var h=MC.html();setTimeout(function(){sf(MC.boot)},40);return h}catch(e){try{console.error('Master Control',e)}catch(x){}}}
  var h2=o.apply(this,arguments);return typeof h2==='string'?MC.bar()+h2:h2};w.__pxmc=1;V.accueil=w})}
mcWrap();[600,1500,4000,9000].forEach(function(t){setTimeout(mcWrap,t)});setInterval(mcWrap,4000);
})();
