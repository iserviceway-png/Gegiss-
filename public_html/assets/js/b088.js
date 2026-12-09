
/* ===== Rapports fédération / Union : Trésorier, Secrétaire, Président, UCO (cahier des charges modules 1-13) ===== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Z=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const CURS=['USD','CDF','EUR'];
const fmt=n=>(Math.round((+n||0)*100)/100).toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:2});
const cur=x=>{try{return window.v25Cur?v25Cur(x):String(x.dev||'').toUpperCase()}catch(e){return ''}};
const T={tres:'rap_tresorier',sec:'rap_secretaire',compile:'rap_compiler',gen:'rap_generer',don:'rap_donateurs',bap:'rap_baptises',cmp:'rap_comparaison',pres:'rap_presidents',exp:'rap_export',hist:'rap_historique'};

/* ---------- 1. Contexte et permissions (contrôlés aussi dans compute, pas seulement dans les boutons) ---------- */
function isAdminSession(){try{return typeof me!=='undefined'&&me&&me.role==='admin'&&!(window._fedSession&&window._fedSession.user)}catch(e){return false}}
function fedSess(){return window._fedSession&&window._fedSession.user?window._fedSession:null}
function who(){const fs=fedSess();if(fs){let r=null;try{r=window.fedRespById(fs.user)}catch(e){}return{kind:'fed',fed:fs.fed,nom:(r&&r.nom)||window._fedWho||'',role:(r&&r.fedRole)||'Responsable fédéral',blocked:!!(r&&r.blocked)}}
 if(isAdminSession())return{kind:'admin',fed:'UCO',nom:me.nom||'Administrateur',role:'Administrateur'};return null}
function can(task){const w=who();if(!w||w.blocked)return false;if(w.kind==='admin')return true;try{return !!window.fedCan(task,'view',fedSess())}catch(e){return false}}
function roleLabel(){const w=who();return w?w.role:''}
function isUco(){const w=who();return !!w&&(w.kind==='admin'||w.fed==='UCO')}

/* ---------- 2. Périmètre ---------- */
function eglInfo(n){const e=(db.eglises||[]).find(x=>Z(x.nom)===Z(n))||{};return{nom:n,fed:e.federation||'',union:e.union||'',district:String(e.district||'').trim()||'(sans district)',pasteur:e.pasteur||'—'}}
function allowedChurches(){const w=who();if(!w)return[];let names=[];try{names=window.fedChurches(w.kind==='admin'?'UCO':w.fed)||[]}catch(e){}const all=w.kind==='admin'||w.fed==='UCO';(db.eglises||[]).forEach(e=>{if(e&&e.nom&&(all||Z(e.federation)===Z(w.fed)||Z(e.union)===Z(w.fed)))names.push(e.nom)});return Array.from(new Set(names.map(x=>String(x).trim()).filter(Boolean)))}
const ST={f:{fed:'',union:'',dist:'',egl:'',cur:'',type:'',pt:'year',year:new Date().getFullYear(),q:1,month:new Date().toISOString().slice(0,7),from:'',to:''}};
function period(){const f=ST.f;let a,b,y=+f.year||new Date().getFullYear();
 if(f.pt==='quarter'){const m=(+f.q-1)*3;a=new Date(Date.UTC(y,m,1));b=new Date(Date.UTC(y,m+3,0))}
 else if(f.pt==='month'){const [yy,mm]=String(f.month||'').split('-').map(Number);a=new Date(Date.UTC(yy||y,(mm||1)-1,1));b=new Date(Date.UTC(yy||y,(mm||1),0))}
 else if(f.pt==='range'){return[f.from||(y+'-01-01'),f.to||(y+'-12-31')]}
 else{a=new Date(Date.UTC(y,0,1));b=new Date(Date.UTC(y,11,31))}
 return[new Date((a).getTime()-(a).getTimezoneOffset()*6e4).toISOString().slice(0,10),new Date((b).getTime()-(b).getTimezoneOffset()*6e4).toISOString().slice(0,10)]}
const shiftY=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCFullYear(x.getUTCFullYear()+n);return x.toISOString().slice(0,10)};
function scoped(){let L=allowedChurches();const f=ST.f;
 if(f.fed&&isUco()&&f.fed!=='UCO')L=L.filter(n=>{const i=eglInfo(n);return Z(i.fed)===Z(f.fed)||Z(i.union)===Z(f.fed)});
 if(f.union&&isUco())L=L.filter(n=>Z(eglInfo(n).union)===Z(f.union));
 if(f.dist)L=L.filter(n=>Z(eglInfo(n).district)===Z(f.dist));
 if(f.egl)L=L.filter(n=>Z(n)===Z(f.egl));
 return L}

/* ---------- 3. Compilation ---------- */
const ev=(a,b)=>(a==null||b==null)?null:(a===0?(b===0?0:null):((b-a)/a*100));
const evTxt=(a,b)=>{const p=ev(a,b);return p==null?(a==null||b==null?'Donnée absente':'Base nulle : évolution non calculable'):(p>0?'+':'')+p.toFixed(1).replace('.',',')+' %'};
function win(churches,from,to){const set=new Set(churches.map(Z)),inS=n=>set.has(Z(n));const seen=new Set(),issues=[];
 const ent=[];(db.entrees||[]).forEach(e=>{if(!inS(e.egl))return;if(!e.date||e.date<from||e.date>to)return;const d=cur(e),m=+e.montant;
  if(!d)issues.push('Entrée sans devise ('+(e.pers||'—')+', '+e.date+')');if(!(m>=0)||isNaN(m)){issues.push('Montant invalide : '+(e.pers||'—')+' '+e.date);return}
  const k=e.id||[e.egl,e.pers,e.type,e.date,e.montant,d].join('|');if(seen.has('E'+k)){issues.push('Doublon ignoré : '+(e.pers||'—')+' '+e.date);return}seen.add('E'+k);ent.push({...e,_d:d,_m:m})});
 const out=[],pend=[];(db.sorties||[]).forEach(e=>{if(!inS(e.egl))return;if(!e.date||e.date<from||e.date>to)return;const d=cur(e),m=+e.montant;if(!d||isNaN(m))return;const k='S'+(e.id||[e.egl,e.date,e.montant,d].join('|'));if(seen.has(k))return;seen.add(k);(e.st==='Archivée'?out:pend).push({...e,_d:d,_m:m})});
 return{ent,out,pend,issues}}
function sumBy(l,f){const o={};l.forEach(x=>{if(f&&!f(x))return;o[x._d]=(o[x._d]||0)+x._m});return o}
function compute(kind){const w=who();if(!w)throw new Error('Accès refusé');
 const needF=['tres','gen'].includes(kind),needA=['sec','gen'].includes(kind);
 const okF=can(T.tres),okA=can(T.sec);
 if(kind==='tres'&&!okF)throw new Error('Droit « Rapport du Trésorier » non accordé.');
 if(kind==='sec'&&!okA)throw new Error('Droit « Rapport du Secrétaire » non accordé.');
 if(kind==='gen'&&!okF&&!okA)throw new Error('Aucun droit de rapport accordé.');
 const [from,to]=period(),pf=shiftY(from,-1),pt=shiftY(to,-1);
 const churches=scoped(),W=win(churches,from,to),P=win(churches,pf,pt);
 const f=ST.f,tf=x=>(!f.type||x.type===f.type)&&(!f.cur||x._d===f.cur);
 const curList=f.cur?[f.cur]:CURS.filter(c=>W.ent.concat(W.out,P.ent,P.out).some(x=>x._d===c));
 const fin=okF&&(kind==='tres'||kind==='gen'),adm=okA&&(kind==='sec'||kind==='gen');
 const R={kind,who:w,from,to,pf,pt,churches,curList,fin,adm,W,P,issues:W.issues,at:new Date().toISOString()};
 const perChurch=churches.map(n=>{const i=eglInfo(n);const mem=(db.membres||[]).filter(m=>Z(m.egl)===Z(n)&&(!m.date||m.date<=to));const e=W.ent.filter(x=>Z(x.egl)===Z(n)),o=W.out.filter(x=>Z(x.egl)===Z(n));
  const transmitted=e.length>0||o.length>0||mem.length>0;
  return{...i,members:transmitted?mem.length:null,transmitted,dime:sumBy(e,x=>x.type==='Dîme'&&tf(x)),off:sumBy(e,x=>x.type==='Offrande'&&tf(x)),autre:sumBy(e,x=>x.type!=='Dîme'&&x.type!=='Offrande'&&tf(x)),sort:sumBy(o,tf),
   donDime:new Set(e.filter(x=>x.type==='Dîme'&&x.pers).map(x=>Z(x.pers))).size,donOff:new Set(e.filter(x=>x.type==='Offrande'&&x.pers).map(x=>Z(x.pers))).size,
   hommes:mem.filter(m=>m.categorie==='Hommes'||(!m.categorie&&m.sexe==='M')).length,femmes:mem.filter(m=>m.categorie==='Femmes'||(!m.categorie&&m.sexe==='F')).length,enfants:mem.filter(m=>m.categorie==='Enfants').length}});
 R.perChurch=perChurch;
 const dist={};perChurch.forEach(c=>{const d=dist[c.district]=dist[c.district]||{nom:c.district,eglises:0,members:0,dime:{},off:{},autre:{},sort:{}};d.eglises++;d.members+=c.members||0;['dime','off','autre','sort'].forEach(k=>Object.entries(c[k]).forEach(([cu,v])=>d[k][cu]=(d[k][cu]||0)+v))});R.districts=Object.values(dist);
 R.nbEgl=churches.length;R.nbDist=R.districts.length;R.transmis=perChurch.filter(c=>c.transmitted);R.nonTransmis=perChurch.filter(c=>!c.transmitted);
 const members=(db.membres||[]).filter(m=>churches.some(c=>Z(c)===Z(m.egl))&&(!m.date||m.date<=to));R.members=members;
 R.tot={dime:sumBy(W.ent,x=>x.type==='Dîme'&&tf(x)),off:sumBy(W.ent,x=>x.type==='Offrande'&&tf(x)),autre:sumBy(W.ent,x=>x.type!=='Dîme'&&x.type!=='Offrande'&&tf(x)),sort:sumBy(W.out,tf)};
 R.totP={dime:sumBy(P.ent,x=>x.type==='Dîme'&&tf(x)),off:sumBy(P.ent,x=>x.type==='Offrande'&&tf(x)),autre:sumBy(P.ent,x=>x.type!=='Dîme'&&x.type!=='Offrande'&&tf(x)),sort:sumBy(P.out,tf)};
 R.pendSort=sumBy(W.pend,tf);
 const dn=(l,t)=>new Set(l.filter(x=>x.type===t&&x.pers&&tf(x)).map(x=>Z(x.pers)+'@'+Z(x.egl))).size;
 R.donors={dime:dn(W.ent,'Dîme'),off:dn(W.ent,'Offrande'),dimeP:dn(P.ent,'Dîme'),offP:dn(P.ent,'Offrande')};
 R.eglCont=new Set(W.ent.map(x=>Z(x.egl))).size;
 /* donateurs (par membre + devise) */
 const dm={};W.ent.filter(x=>x.pers&&tf(x)&&(x.type==='Dîme'||x.type==='Offrande')).forEach(x=>{const k=Z(x.pers)+'@'+Z(x.egl)+'@'+x._d;const o=dm[k]=dm[k]||{nom:x.pers,egl:x.egl,dist:eglInfo(x.egl).district,dev:x._d,dime:0,off:0};if(x.type==='Dîme')o.dime+=x._m;else o.off+=x._m});R.donorList=Object.values(dm);
 /* administration */
 R.adm_={adm:members.filter(m=>m.date&&m.date>=from&&m.date<=to).length,transf:members.filter(m=>m.statut==='Transféré'||m.statut==='Transfert demandé').length,depart:members.filter(m=>['Radié','Inactif','Censuré'].includes(m.statut)).length,gcv:(db.gcv||[]).filter(x=>churches.some(c=>Z(c)===Z(x.egl))&&(!x.date||(x.date>=from&&x.date<=to))).length};
 R.effP=(db.membres||[]).filter(m=>churches.some(c=>Z(c)===Z(m.egl))&&(!m.date||m.date<=pt)).length;
 /* baptisés : une seule fois par personne (clé = nom normalisé) ; église = lieu du baptême */
 const bp=new Map();(db.bapteme||[]).forEach(b=>{const e=b.egl||b.eglise;if(!b.nom||!churches.some(c=>Z(c)===Z(e)))return;if(b.date&&b.date>to)return;const k=Z(b.nom);const o=bp.get(k);if(!o||(b.date&&(!o.date||b.date<o.date)))bp.set(k,{nom:b.nom,egl:e,date:b.date||''})});
 R.bap=[...bp.values()];const inP=b=>b.date&&b.date>=from&&b.date<=to,inPP=b=>b.date&&b.date>=pf&&b.date<=pt;
 R.bapNew=R.bap.filter(inP);R.bapHist=R.bap.filter(b=>!inP(b));
 const bp2=new Map();(db.bapteme||[]).forEach(b=>{if(!b.nom||!b.date||!churches.some(c=>Z(c)===Z(b.egl||b.eglise)))return;bp2.set(Z(b.nom),b)});
 R.bapPrev=[...bp2.values()].filter(inPP).length;
 R.bapByChurch=churches.map(n=>{const i=eglInfo(n),l=R.bap.filter(b=>Z(b.egl)===Z(n)),mem=(perChurch.find(c=>Z(c.nom)===Z(n))||{}).members;return{...i,members:mem,total:l.length,nouveaux:l.filter(inP).length,pct:mem?l.length/mem*100:null}});
 R.bapByDist={};R.bapByChurch.forEach(c=>{const d=R.bapByDist[c.district]=R.bapByDist[c.district]||{nom:c.district,total:0,nouveaux:0,members:0};d.total+=c.total;d.nouveaux+=c.nouveaux;d.members+=c.members||0});
 R.bapByFed={};R.bapByChurch.forEach(c=>{const k=c.fed||'(sans fédération)';const d=R.bapByFed[k]=R.bapByFed[k]||{nom:k,total:0,nouveaux:0};d.total+=c.total;d.nouveaux+=c.nouveaux});
 R.sane=!R.issues.length;return R}

/* ---------- 4. Présentation ---------- */
const tbl=(h,rows,cls)=>`<div class=tw><table class="${cls||''}"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||'<tr><td colspan="'+h.length+'" class=mut>Aucune donnée</td></tr>'}</tbody></table></div>`;
const td=(x,c)=>`<td${c?' class='+c:''}>${x}</td>`;
const mon=(o,c)=>o&&o[c]!=null?fmt(o[c]):'0';
function perCur(R,title,get,getP){const rows=R.curList.map(c=>{const a=get[c]||0,b=getP?(getP[c]||0):null;return `<tr>${td('<b>'+c+'</b>')}${td(fmt(a),'n')}${b==null?'':td(fmt(b),'n')+td(evTxt(b,a))}</tr>`});return rows}
function top3(list,keyf,valf,fmtv){return list.map(x=>({k:keyf(x),v:valf(x)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,3)}
function rankTbl(t,fmtv,hd){return tbl(['Rang',hd||'Nom','Valeur'],t.map((x,i)=>`<tr>${td(i+1)}${td(E(x.k))}${td(fmtv?fmtv(x.v):fmt(x.v),'n')}</tr>`))}
function trendTxt(a,b,lab,unit){const p=ev(a,b);if(p==null)return a==null||b==null?lab+' : donnée absente, aucune comparaison.':lab+' : valeur de départ nulle, évolution non calculable ('+fmt(b)+' '+(unit||'')+' cette année).';
 return lab+' : '+(p>0?'progression':p<0?'régression':'stabilité')+' de '+Math.abs(p).toFixed(1).replace('.',',')+' % ('+fmt(a)+' → '+fmt(b)+(unit?' '+unit:'')+').'}
function cmpTable(R){const rows=[];
 if(R.fin)R.curList.forEach(c=>{const e1=(R.totP.dime[c]||0)+(R.totP.off[c]||0)+(R.totP.autre[c]||0),e2=(R.tot.dime[c]||0)+(R.tot.off[c]||0)+(R.tot.autre[c]||0),s1=R.totP.sort[c]||0,s2=R.tot.sort[c]||0;
  [['Entrées '+c,e1,e2],['Dîmes '+c,R.totP.dime[c]||0,R.tot.dime[c]||0],['Offrandes '+c,R.totP.off[c]||0,R.tot.off[c]||0],['Sorties '+c,s1,s2],['Solde '+c,e1-s1,e2-s2]].forEach(r=>rows.push(r));
  rows.push(['Taux sorties/entrées '+c+' (%)',e1?s1/e1*100:null,e2?s2/e2*100:null])});
 if(R.fin){rows.push(['Donateurs de dîmes',R.donors.dimeP,R.donors.dime]);rows.push(['Donateurs d’offrandes',R.donors.offP,R.donors.off])}
 if(R.adm){rows.push(['Effectif des membres',R.effP,R.members.length]);rows.push(['Baptisés de la période',R.bapPrev,R.bapNew.length]);rows.push(['Nombre d’églises','—',R.nbEgl]);rows.push(['Nombre de districts','—',R.nbDist])}
 return rows}
function section(n,t,h){return `<h3 class=frh>${n}. ${t}</h3>${h}`}
function body(R){const P=[];let n=0;const S=(t,h)=>P.push(section(++n,t,h));
 const per=`${E(R.from)} au ${E(R.to)}`,scope=R.churches.length===allowedChurches().length?(isUco()&&(!ST.f.fed||ST.f.fed==='UCO')?'Union UCO':E(who().fed)):'Sélection';
 S('En-tête institutionnel',`<div class=card style="text-align:center"><b>${E((db.set&&db.set.nom)||'Église Adventiste du Septième Jour')}</b><br>${isUco()&&(!ST.f.fed||ST.f.fed==='UCO')?'Union UCO':'Fédération '+E(ST.f.fed||who().fed)}<br><small>Rapport ${R.kind==='tres'?'du Trésorier':R.kind==='sec'?'du Secrétaire':'général'} · ${E(roleLabel())}${Z(roleLabel())===Z(who().nom)?'':' : '+E(who().nom)}</small></div>`);
 S('Période du rapport',`<p>${per}${ST.f.cur?' · devise '+E(ST.f.cur):''}${ST.f.type?' · type '+E(ST.f.type):''}${ST.f.dist?' · district '+E(ST.f.dist):''}${ST.f.egl?' · église '+E(ST.f.egl):''}</p>`);
 const kp=[['Églises',R.nbEgl],['Districts',R.nbDist]];if(R.adm){kp.push(['Membres',R.members.length],['Baptisés (cumul)',R.bap.length])}
 if(R.fin){kp.push(['Donateurs de dîmes',R.donors.dime],['Donateurs d’offrandes',R.donors.off],['Églises contributrices',R.eglCont])}
 const fl=R.curList.map(c=>`${c} : entrées ${fmt((R.tot.dime[c]||0)+(R.tot.off[c]||0)+(R.tot.autre[c]||0))} · sorties ${fmt(R.tot.sort[c]||0)} · solde ${fmt((R.tot.dime[c]||0)+(R.tot.off[c]||0)+(R.tot.autre[c]||0)-(R.tot.sort[c]||0))}`);
 S('Résumé exécutif',`<div class=frk>${kp.map(k=>`<div><b>${k[1]}</b><small>${k[0]}</small></div>`).join('')}</div>${R.fin?'<ul>'+fl.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>':''}<p class=mut><small>Transmission : ${R.transmis.length} église(s) ont transmis des données sur ${R.nbEgl} ; ${R.nonTransmis.length} n’ont rien transmis (affichées « — », jamais 0).</small></p>`);
 if(R.adm)S('Situation administrative',tbl(['Indicateur','Valeur'],[['Nombre total d’églises',R.nbEgl],['Nombre de districts',R.nbDist],['Membres (effectif)',R.members.length],['Admissions sur la période',R.adm_.adm],['Transferts (demandés ou effectués)',R.adm_.transf+' <small class=mut>(cumul, date non enregistrée)</small>'],['Départs (radiés / inactifs / censurés)',R.adm_.depart+' <small class=mut>(cumul)</small>'],['Hommes / Femmes / Enfants',R.perChurch.reduce((a,c)=>a+c.hommes,0)+' / '+R.perChurch.reduce((a,c)=>a+c.femmes,0)+' / '+R.perChurch.reduce((a,c)=>a+c.enfants,0)]].map(r=>`<tr>${td(r[0])}${td(r[1],'n')}</tr>`)));
 if(R.fin)S('Situation financière par devise',R.curList.map(c=>{const ent=(R.tot.dime[c]||0)+(R.tot.off[c]||0)+(R.tot.autre[c]||0);return `<h4>Devise ${c}</h4>`+tbl(['Rubrique','Montant '+c],[['Dîmes',R.tot.dime[c]||0],['Offrandes',R.tot.off[c]||0],['Autres entrées',R.tot.autre[c]||0],['<b>Total entrées</b>',ent],['Sorties (archivées)',R.tot.sort[c]||0],['<b>Solde</b>',ent-(R.tot.sort[c]||0)]].map(r=>`<tr>${td(r[0])}${td(fmt(r[1]),'n')}</tr>`))}).join('')||'<p class=mut>Aucune opération sur la période.</p>');
 if(R.fin)S('Entrées et sorties par devise',tbl(['Devise','Dîmes','Offrandes','Autres','Total entrées','Sorties','Sorties en attente (non comptées)'],R.curList.map(c=>{const e=(R.tot.dime[c]||0)+(R.tot.off[c]||0)+(R.tot.autre[c]||0);return `<tr>${td('<b>'+c+'</b>')}${td(fmt(R.tot.dime[c]||0),'n')}${td(fmt(R.tot.off[c]||0),'n')}${td(fmt(R.tot.autre[c]||0),'n')}${td(fmt(e),'n')}${td(fmt(R.tot.sort[c]||0),'n')}${td(fmt(R.pendSort[c]||0),'n')}`})));
 if(R.adm)S('Situation du GCV',`<p>${R.adm_.gcv} enregistrement(s) G.C.V sur la période dans le périmètre sélectionné.</p>`);
 if(R.adm)S('Statistiques des membres',tbl(['Église','District','Membres','Donateurs dîmes','Donateurs offrandes'],R.perChurch.map(c=>`<tr>${td(E(c.nom))}${td(E(c.district))}${td(c.transmitted?c.members:'—','n')}${td(c.transmitted?c.donDime:'—','n')}${td(c.transmitted?c.donOff:'—','n')}</tr>`)));
 S('Situation des églises et districts',tbl(['District','Églises','Membres'].concat(R.fin?R.curList.map(c=>'Dîmes '+c).concat(R.curList.map(c=>'Offrandes '+c)):[]),R.districts.map(d=>`<tr>${td(E(d.nom))}${td(d.eglises,'n')}${td(d.members,'n')}${R.fin?R.curList.map(c=>td(mon(d.dime,c),'n')).join('')+R.curList.map(c=>td(mon(d.off,c),'n')).join(''):''}</tr>`))+(R.fin?tbl(['Église','District'].concat(R.curList.map(c=>'Dîmes '+c)).concat(R.curList.map(c=>'Offrandes '+c)).concat(R.curList.map(c=>'Sorties '+c)).concat(['Transmis']),R.perChurch.map(c=>`<tr>${td(E(c.nom))}${td(E(c.district))}${R.curList.map(x=>td(c.transmitted?mon(c.dime,x):'—','n')).join('')}${R.curList.map(x=>td(c.transmitted?mon(c.off,x):'—','n')).join('')}${R.curList.map(x=>td(c.transmitted?mon(c.sort,x):'—','n')).join('')}${td(c.transmitted?'✅':'⚠️ non')}</tr>`)):''));
 /* classements */
 let rk='';
 if(R.fin&&can(T.don)){R.curList.forEach(c=>{const L=R.donorList.filter(x=>x.dev===c);rk+=`<h4>Devise ${c}</h4><div class=frg><div><b>Membres — dîmes</b>${rankTbl(top3(L,x=>x.nom+' ('+x.egl+')',x=>x.dime),v=>fmt(v)+' '+c)}</div><div><b>Membres — offrandes</b>${rankTbl(top3(L,x=>x.nom+' ('+x.egl+')',x=>x.off),v=>fmt(v)+' '+c)}</div><div><b>Églises — dîmes</b>${rankTbl(top3(R.perChurch,x=>x.nom,x=>x.dime[c]||0),v=>fmt(v)+' '+c)}</div><div><b>Églises — offrandes</b>${rankTbl(top3(R.perChurch,x=>x.nom,x=>x.off[c]||0),v=>fmt(v)+' '+c)}</div><div><b>Districts — dîmes</b>${rankTbl(top3(R.districts,x=>x.nom,x=>x.dime[c]||0),v=>fmt(v)+' '+c)}</div><div><b>Districts — offrandes</b>${rankTbl(top3(R.districts,x=>x.nom,x=>x.off[c]||0),v=>fmt(v)+' '+c)}</div></div>`})}
 if(R.adm){rk+=`<h4>Administration</h4><div class=frg><div><b>Églises — effectif</b>${rankTbl(top3(R.perChurch,x=>x.nom,x=>x.members||0),v=>v+' membres')}</div>`+(R.fin?R.curList.map(c=>`<div><b>Pasteurs — dîmes (${c})</b>${rankTbl(top3(R.perChurch,x=>x.pasteur+' — '+x.nom,x=>x.dime[c]||0),v=>fmt(v)+' '+c)}</div><div><b>Pasteurs — offrandes (${c})</b>${rankTbl(top3(R.perChurch,x=>x.pasteur+' — '+x.nom,x=>x.off[c]||0),v=>fmt(v)+' '+c)}</div>`).join(''):'')+`<div><b>Églises — baptisés</b>${rankTbl(top3(R.bapByChurch,x=>x.nom,x=>x.total),v=>v)}</div><div><b>Districts — baptisés</b>${rankTbl(top3(Object.values(R.bapByDist),x=>x.nom,x=>x.total),v=>v)}</div>${isUco()?`<div><b>Fédérations — baptisés</b>${rankTbl(top3(Object.values(R.bapByFed),x=>x.nom,x=>x.total),v=>v)}</div>`:''}</div>`}
 S('Classements (Top 3, période et devise sélectionnées)',rk||'<p class=mut>Aucun classement autorisé ou aucune donnée.</p>');
 const cr=cmpTable(R);
 S('Comparaison des deux dernières années',`<p class=mut><small>Année précédente : ${E(R.pf)} au ${E(R.pt)} · Année en cours : ${E(R.from)} au ${E(R.to)}. Évolution (%) = (année 2 − année 1) ÷ année 1 × 100.</small></p>`+tbl(['Indicateur','Année 1','Année 2','Différence','Évolution %','Interprétation'],cr.map(r=>{const a=r[1]==='—'?null:r[1],b=r[2],dif=(a==null||b==null)?'—':fmt(b-a),p=ev(a,b);return `<tr>${td(E(r[0]))}${td(a==null?'—':fmt(a),'n')}${td(b==null?'—':fmt(b),'n')}${td(dif,'n')}${td(p==null?'n/d':(p>0?'+':'')+p.toFixed(1).replace('.',',')+' %','n')}${td(p==null?(a==null||b==null?'Donnée absente':'Base nulle'):p>5?'📈 Progression':p<-5?'📉 Régression':'➖ Stable')}</tr>`})));
 /* graphiques */
 const maxv=Math.max(1,...R.districts.map(d=>Math.max(...R.curList.map(c=>(d.dime[c]||0)+(d.off[c]||0)))));
 S('Graphiques',(R.fin?R.curList.map(c=>`<h4>Dîmes + offrandes par district (${c})</h4>`+R.districts.map(d=>{const v=(d.dime[c]||0)+(d.off[c]||0);return `<div class=frbar><span>${E(d.nom)}</span><i style="width:${Math.max(1,v/maxv*100)}%"></i><b>${fmt(v)}</b></div>`}).join('')).join(''):'')+(R.adm?'<h4>Baptisés par église</h4>'+R.bapByChurch.map(c=>`<div class=frbar><span>${E(c.nom)}</span><i style="width:${Math.max(1,c.total/Math.max(1,...R.bapByChurch.map(x=>x.total))*100)}%"></i><b>${c.total}</b></div>`).join(''):''));
 /* analyse */
 const an=[],dif=[],rec=[];
 if(R.fin)R.curList.forEach(c=>{const e1=(R.totP.dime[c]||0)+(R.totP.off[c]||0)+(R.totP.autre[c]||0),e2=(R.tot.dime[c]||0)+(R.tot.off[c]||0)+(R.tot.autre[c]||0);an.push(trendTxt(e1,e2,'Entrées '+c,c));an.push(trendTxt(R.totP.sort[c]||0,R.tot.sort[c]||0,'Sorties '+c,c));
  const s2=R.tot.sort[c]||0;if(e2)an.push('Taux de sorties '+c+' : '+(s2/e2*100).toFixed(1).replace('.',',')+' % des entrées.');if(e2&&s2>e2)dif.push('Les sorties '+c+' dépassent les entrées de la période.');
  const pd=ev(R.totP.dime[c]||0,R.tot.dime[c]||0);if(pd!=null&&pd<0)rec.push('Dîmes '+c+' en baisse : organiser une sensibilisation à la fidélité dans les églises dont les dîmes reculent.');
  if(R.pendSort[c])dif.push('Des sorties '+c+' sont en attente de validation ('+fmt(R.pendSort[c])+') et ne sont pas encore comptées.')});
 if(R.fin){const pdn=ev(R.donors.dimeP,R.donors.dime);if(pdn!=null)an.push(trendTxt(R.donors.dimeP,R.donors.dime,'Donateurs de dîmes',''))}
 if(R.adm){an.push(trendTxt(R.effP||null,R.members.length||null,'Effectif des membres',''));an.push(trendTxt(R.bapPrev,R.bapNew.length,'Baptisés de la période','baptisé(s)'));
  const prog=R.bapByChurch.filter(c=>c.nouveaux>0).map(c=>c.nom),stag=R.bapByChurch.filter(c=>c.transmitted!==false&&c.nouveaux===0).map(c=>c.nom);
  if(prog.length)an.push('Églises avec nouveaux baptisés : '+prog.slice(0,8).join(', ')+'.');if(stag.length)rec.push('Accompagner les églises sans nouveau baptisé sur la période ('+stag.slice(0,8).join(', ')+') : programmes d’évangélisation et d’études bibliques.');
  rec.push('Suivre et intégrer les nouveaux baptisés (parrainage, affectation à un département, visites pastorales).')}
 if(R.nonTransmis.length)dif.push(R.nonTransmis.length+' église(s) n’ont transmis aucune donnée : '+R.nonTransmis.slice(0,10).map(c=>c.nom).join(', ')+'.');
 R.issues.slice(0,10).forEach(x=>dif.push(x));if(!dif.length)dif.push('Aucune difficulté détectée dans les données compilées.');
 if(R.nonTransmis.length)rec.push('Relancer les églises qui n’ont pas transmis leurs données avant la clôture du rapport.');
 if(R.issues.length)rec.push('Corriger les incohérences signalées (devise ou montant manquant, doublons) puis régénérer le rapport.');
 if(!rec.length)rec.push('Maintenir les efforts actuels et poursuivre le suivi régulier.');
 S('Analyse des résultats','<ul>'+an.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>');
 S('Difficultés identifiées','<ul>'+dif.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>');
 S('Recommandations et perspectives','<ul>'+rec.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>');
 S('Conclusion',`<p>Rapport établi à partir des ${R.transmis.length} église(s) ayant transmis des données (sur ${R.nbEgl}) pour la période ${per}. Les devises ne sont jamais additionnées ; aucune conversion n’est appliquée. Données absentes affichées « — ».</p><p class=mut><small>Généré le ${new Date(R.at).toLocaleString('fr-FR')} par ${E(who().nom)} (${E(roleLabel())}).</small></p>`);
 return P.join('')}
function baptTable(R){return section('B','Statistiques des baptisés',`<div class=frk><div><b>${R.bap.length}</b><small>Total baptisés (cumul)</small></div><div><b>${R.bapNew.length}</b><small>Nouveaux de la période</small></div><div><b>${R.bapHist.length}</b><small>Baptisés historiques</small></div><div><b>${evTxt(R.bapPrev,R.bapNew.length)}</b><small>Évolution vs année précédente (${R.bapPrev} → ${R.bapNew.length})</small></div></div>`+tbl(['Église','District','Membres','Total baptisés','Nouveaux','% baptisés / membres'],R.bapByChurch.map(c=>`<tr>${td(E(c.nom))}${td(E(c.district))}${td(c.members==null?'—':c.members,'n')}${td(c.total,'n')}${td(c.nouveaux,'n')}${td(c.pct==null?'—':c.pct.toFixed(1).replace('.',',')+' %','n')}</tr>`)))}

/* ---------- 5. Interface ---------- */
const CSS=`.frp .frb{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.frp .frb button{padding:9px 12px}.frp .frf{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}.frp .frf label{font-size:12px;display:block}.frk{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:8px 0}.frk div{border:1px solid #dde;border-radius:8px;padding:8px;text-align:center}.frk b{display:block;font-size:20px}.frk small{color:#666}.frg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}.frh{margin:18px 0 6px;border-bottom:2px solid #1b3a5c;padding-bottom:3px}.frbar{display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px}.frbar span{width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.frbar i{display:block;height:12px;background:#1b6ca8;border-radius:3px}.frp td.n{text-align:right;white-space:nowrap}.frp table{width:100%;border-collapse:collapse;font-size:12px}.frp th,.frp td{border:1px solid #ccd;padding:4px 6px}.frp th{background:#eef2f7}.frp thead{display:table-header-group}.frp tr{break-inside:avoid}`;
function ensureCss(){if($('frpCss'))return;const s=document.createElement('style');s.id='frpCss';s.textContent=CSS;document.head.appendChild(s);const r=$('rptCss');if(r)r.textContent+=CSS.replace(/\.frp /g,'')}
function selOpts(a,v){return a.map(x=>`<option value="${E(x[0])}"${String(x[0])===String(v)?' selected':''}>${E(x[1])}</option>`).join('')}
function filtersHtml(){const L=allowedChurches(),f=ST.f;const dist=Array.from(new Set(L.map(n=>eglInfo(n).district))).sort();
 let feds=[];if(isUco()){try{feds=window.fedNames?fedNames():(window.gFeds?gFeds():[]).filter(x=>x!=='UCO')}catch(e){}}
 const yrs=[];for(let y=new Date().getFullYear();y>=new Date().getFullYear()-8;y--)yrs.push([y,y]);
 return `<div class=frf>${isUco()?`<div><label>Fédération</label><select id=frpFed onchange="fedRap.set('fed',this.value)">${selOpts([['','Toutes (périmètre complet)']].concat(feds.map(x=>[x,x])),f.fed)}</select></div><div><label>Union</label><select onchange="fedRap.set('union',this.value)">${selOpts([['','Toutes']].concat((window.unionsOf?unionsOf(f.fed):[]).map(x=>[x,x])),f.union)}</select></div>`:''}<div><label>District</label><select onchange="fedRap.set('dist',this.value)">${selOpts([['','Tous']].concat(dist.map(x=>[x,x])),f.dist)}</select></div><div><label>Église</label><select onchange="fedRap.set('egl',this.value)">${selOpts([['','Toutes']].concat(scopedForSelect().map(x=>[x,x])),f.egl)}</select></div><div><label>Période</label><select onchange="fedRap.set('pt',this.value)">${selOpts([['year','Année'],['quarter','Trimestre'],['month','Mois'],['range','Intervalle de dates']],f.pt)}</select></div>
 ${f.pt==='month'?`<div><label>Mois</label><input type=month value="${E(f.month)}" onchange="fedRap.set('month',this.value)"></div>`:f.pt==='range'?`<div><label>Du</label><input type=date value="${E(f.from)}" onchange="fedRap.set('from',this.value)"></div><div><label>Au</label><input type=date value="${E(f.to)}" onchange="fedRap.set('to',this.value)"></div>`:`<div><label>Année</label><select onchange="fedRap.set('year',this.value)">${selOpts(yrs,f.year)}</select></div>${f.pt==='quarter'?`<div><label>Trimestre</label><select onchange="fedRap.set('q',this.value)">${selOpts([[1,'T1'],[2,'T2'],[3,'T3'],[4,'T4']],f.q)}</select></div>`:''}`}
 <div><label>Devise</label><select onchange="fedRap.set('cur',this.value)">${selOpts([['','Toutes (séparées)']].concat(CURS.map(x=>[x,x])),f.cur)}</select></div><div><label>Type de contribution</label><select onchange="fedRap.set('type',this.value)">${selOpts([['','Tous'],['Dîme','Dîmes'],['Offrande','Offrandes'],['Autre','Autres']],f.type)}</select></div></div>`}
function scopedForSelect(){let L=allowedChurches();const f=ST.f;if(f.union&&isUco())L=L.filter(n=>Z(eglInfo(n).union)===Z(f.union));if(f.fed&&isUco())L=L.filter(n=>{const i=eglInfo(n);return Z(i.fed)===Z(f.fed)||Z(i.union)===Z(f.fed)});if(f.dist)L=L.filter(n=>Z(eglInfo(n).district)===Z(f.dist));return L.sort()}
function panelHtml(){const w=who();if(!w)return '';const B=[];
 if(can(T.tres))B.push(['tres','💰 TRÉSORIER','ok']);if(can(T.sec))B.push(['sec','🗂️ SECRÉTAIRE','ok']);
 if(can(T.compile)||can(T.gen))B.push(['compile','⚙️ COMPILER'+(isUco()?' LES RAPPORTS DES FÉDÉRATIONS':''),'']);
 if(can(T.gen))B.push(['gen','📑 '+(isUco()&&w.kind!=='fed'||isUco()?'GÉNÉRER LE RAPPORT GÉNÉRAL UCO':'GÉNÉRER LE RAPPORT'),'pri']);
 if(can(T.don))B.push(['don','👥 Donateurs','']);if(can(T.bap))B.push(['bap','✝️ Baptisés','']);
 if(isUco()&&can(T.pres))B.push(['pres','🏛️ PRÉSIDENTS DE FÉDÉRATION','']);
 if(can(T.hist))B.push(['hist','🕘 Historique','']);
 if(!B.length)return '<div class="card frp"><b>🔐 Rapports</b><p class=mut>Aucun droit de rapport ne vous a été accordé. Contactez l’administrateur.</p></div>';
 return `<div class="card frp" id=frpBox><h3>📊 Rapports ${isUco()?'Union / fédérations':'de la fédération'}</h3><p class=mut><small>${E(w.role)} — ${E(w.nom)}. Vous ne voyez que votre périmètre et les rapports autorisés.</small></p>${filtersHtml()}${srvBar()}<div class=frb>${B.map(b=>`<button type=button class="${b[2]}" onclick="fedRap.run('${b[0]}')">${b[1]}</button>`).join('')}</div><div id=frpOut></div></div>`}
let last=null;
function out(h){const o=$('frpOut');if(o)o.innerHTML=h}
function quality(R){return `<div class=card style="background:#f7f9fb"><b>⚙️ Compilation terminée</b> — ${new Date(R.at).toLocaleString('fr-FR')}<div class=frk><div><b>${R.nbEgl}</b><small>Églises dans le périmètre</small></div><div><b>${R.transmis.length}</b><small>ont transmis</small></div><div><b>${R.nonTransmis.length}</b><small>n’ont pas transmis</small></div><div><b>${R.issues.length}</b><small>incohérence(s)</small></div><div><b>${R.W.ent.length+R.W.out.length}</b><small>opérations uniques</small></div><div><b>${R.W.pend.length}</b><small>sorties en attente (non comptées)</small></div></div>${R.nonTransmis.length?'<p>⚠️ Non transmises : '+R.nonTransmis.map(c=>E(c.nom)).join(', ')+'</p>':''}${R.issues.length?'<ul>'+R.issues.slice(0,8).map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>':'<p>✅ Aucune incohérence détectée.</p>'}</div>`}
function toolbar(){return `<div class="frb frnp">${can(T.exp)?'<button type=button onclick="fedRap.pdf()">🖨️ PDF / Imprimer</button><button type=button onclick="fedRap.xls()">📗 Excel</button>':''}</div>`}
const hist=()=>db.rapHist=db.rapHist||[];
function signature(R){return JSON.stringify([R.kind,R.from,R.to,R.tot,R.totP,R.members.length,R.bap.length,R.donors,R.nbEgl,R.issues.length])}
function record(R,status){const key=[R.kind,who().fed,R.from,R.to,ST.f.fed,ST.f.dist,ST.f.egl,ST.f.cur,ST.f.type].join('|'),sig=signature(R),L=hist().filter(x=>x.key===key);const lastv=L.sort((a,b)=>b.version-a.version)[0];
 if(lastv&&lastv.sig===sig&&!status)return{rec:lastv,fresh:false};
 if(lastv&&lastv.sig===sig&&status){lastv.status=status;lastv.valBy=who().nom;lastv.valTs=Date.now();try{save()}catch(e){}return{rec:lastv,fresh:false}}
 L.forEach(x=>{if(x.status!=='Validé')x.status='Remplacé'});
 const rec={id:'rp'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),key,sig,kind:R.kind,fed:who().fed,from:R.from,to:R.to,version:(lastv?lastv.version:0)+1,by:who().nom,role:roleLabel(),ts:Date.now(),status:status||'Brouillon',scope:[ST.f.fed,ST.f.dist,ST.f.egl].filter(Boolean).join(' / ')||'Périmètre complet'};hist().push(rec);try{save();log('Rapport '+R.kind+' généré (v'+rec.version+') '+R.from+' → '+R.to)}catch(e){}return{rec,fresh:true}}
function histHtml(){if(!can(T.hist))return '';const w=who(),L=hist().filter(x=>w.kind==='admin'||Z(x.fed)===Z(w.fed)).sort((a,b)=>b.ts-a.ts);
 return tbl(['Date','Type','Période','Périmètre','Version','Auteur','Statut',''],L.map(x=>`<tr>${td(new Date(x.ts).toLocaleString('fr-FR'))}${td({tres:'Trésorier',sec:'Secrétaire',gen:'Général'}[x.kind]||x.kind)}${td(E(x.from)+' → '+E(x.to))}${td(E(x.scope))}${td('v'+x.version,'n')}${td(E(x.by)+'<br><small class=mut>'+E(x.role)+'</small>')}${td(x.status==='Validé'?'✅ Validé':x.status==='Remplacé'?'↪ Remplacé':'📝 '+E(x.status))}${td(x.status==='Brouillon'&&(w.kind==='admin'||/pr[ée]sident/i.test(w.role))?`<button type=button onclick="fedRap.validate('${x.id}')">Valider</button>`:'')}</tr>`))}
const API={
 set(k,v){ST.f[k]=v;if(k==='fed'){ST.f.dist='';ST.f.egl='';if(ST.f.union&&window.unionsOf&&!unionsOf(v).some(u=>Z(u)===Z(ST.f.union)))ST.f.union=''}if(k==='union'){ST.f.dist='';ST.f.egl=''}if(k==='dist')ST.f.egl='';const b=$('frpBox');if(b){const o=$('frpOut').innerHTML;b.outerHTML=panelHtml();$('frpOut').innerHTML=o;if(last&&last.kind){API.run(last.kind,true)}}},
 run(k,silent){try{if(k==='hist')return out('<h4>🕘 Historique des rapports générés</h4>'+histHtml());
  if(k==='pres'){if(!isUco()||!can(T.pres))throw new Error('Droit « Rapports des présidents de fédération » non accordé.');const R=compute(can(T.tres)?'tres':'sec');
   const feds={};R.churches.forEach(n=>{const i=eglInfo(n);const k=i.fed||'(sans fédération)';(feds[k]=feds[k]||[]).push(n)});
   const rows=Object.entries(feds).map(([f,ch])=>{const r=(db.fedResp||[]).filter(x=>Z(x.fed)===Z(f)&&/pr[ée]sident/i.test(x.fedRole||''));const hs=hist().filter(h=>Z(h.fed)===Z(f)&&h.status!=='Remplacé').sort((a,b)=>b.ts-a.ts);return `<tr>${td('<b>'+E(f)+'</b>')}${td(r.map(x=>E(x.nom)).join(', ')||'<span class=mut>non désigné</span>')}${td(ch.length,'n')}${td(hs.length?hs.map(h=>'v'+h.version+' '+E(h.from)+'→'+E(h.to)+' ('+h.status+')').join('<br>'):'<span class=mut>aucun rapport</span>')}</tr>`});
   last={kind:'pres'};return out('<h4>🏛️ Présidents de fédération</h4>'+tbl(['Fédération','Président','Églises','Rapports générés'],rows))}
  if(k==='don'){if(!can(T.don)||!can(T.tres))throw new Error('Droit « Liste des donateurs » non accordé.');const R=compute('tres');last=R;const L=R.donorList.sort((a,b)=>b.dime-a.dime);
   return out(toolbar()+'<div id=frpDoc class=frp>'+'<h4>👥 Liste détaillée des donateurs — '+E(R.from)+' → '+E(R.to)+'</h4>'+tbl(['Membre','Église','District','Dîmes','Offrandes','Période','Devise'],L.map(x=>`<tr>${td(E(x.nom))}${td(E(x.egl))}${td(E(x.dist))}${td(fmt(x.dime),'n')}${td(fmt(x.off),'n')}${td(E(R.from)+' → '+E(R.to))}${td(x.dev)}</tr>`))+'</div>')}
  if(k==='bap'){if(!can(T.bap)||!can(T.sec))throw new Error('Droit « Statistiques des baptisés » non accordé.');const R=compute('sec');last=R;return out(toolbar()+'<div id=frpDoc class=frp>'+baptTable(R)+'</div>')}
  if(k==='compile'){if(!can(T.compile)&&!can(T.gen))throw new Error('Droit « Compiler » non accordé.');const R=compute(can(T.tres)&&can(T.sec)?'gen':can(T.tres)?'tres':'sec');last=R;return out(quality(R)+'<p class=mut>Cliquez sur GÉNÉRER pour produire le rapport.</p>')}
  const kind=k;const R=compute(kind);const rr=silent?null:record(R);last=R;
  out(`<div class=frb frnp><span class=tag>${rr?(rr.fresh?'Nouvelle version v'+rr.rec.version:'Aucun changement depuis la v'+rr.rec.version+' (pas de doublon créé)'):'Mis à jour'}</span></div>`+toolbar()+quality(R)+'<div id=frpDoc class=frp>'+body(R)+(R.adm&&can(T.bap)&&kind!=='tres'?baptTable(R):'')+'</div>')}
 catch(e){out('<div class=card><b>⛔ '+E(e.message)+'</b></div>')}},
 validate(id){const x=hist().find(h=>h.id===id);if(!x)return;const w=who();if(!(w.kind==='admin'||/pr[ée]sident/i.test(w.role)))return alert('⛔ Seul le président valide un rapport.');x.status='Validé';x.valBy=w.nom;x.valTs=Date.now();try{save();log('Rapport validé v'+x.version)}catch(e){}out('<h4>🕘 Historique des rapports générés</h4>'+histHtml())},
 pdf(){if(!can(T.exp))return alert('⛔ Droit d’export non accordé.');const d=$('frpDoc');if(!d)return;const h='<h2>Rapport — '+E(who().fed)+'</h2>'+d.innerHTML;if(typeof printDoc==='function')printDoc(h);else window.print()},
 xls(){if(!can(T.exp))return alert('⛔ Droit d’export non accordé.');const d=$('frpDoc');if(!d)return;const h='<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>'+d.innerHTML.replace(/<div class=frbar>.*?<\/div>/g,'')+'</body></html>';const b=new Blob(['﻿'+h],{type:'application/vnd.ms-excel;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='rapport-'+(last&&last.kind||'fed')+'-'+(last&&last.from||'')+'.xls';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)},
 open(){ensureCss();if(!who())return alert('⛔ Accès réservé.');$('main').innerHTML=panelHtml()},
 compute,can,who,_ST:ST};
/* ---------- 6. Liaison avec l'API serveur (rapports.php / fed_auth.php) ---------- */
const LSA='egl_api',SST='egl_fedtok';
function aCfg(){let o={};try{o=JSON.parse(localStorage.getItem(LSA)||'{}')}catch(e){}let base=String(o.base||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base.replace(/\/?$/,'/'),token:String(o.token||''),use:o.use!==false}}
function aSave(c){try{localStorage.setItem(LSA,JSON.stringify(c))}catch(e){}}
function sTok(){try{const o=JSON.parse(sessionStorage.getItem(SST)||'null');if(o&&o.exp>Date.now())return o}catch(e){}return null}
function useSrv(){const c=aCfg();return !!(c.use&&c.token&&c.base&&sTok())}
async function aFetch(path,opt){const c=aCfg(),t=sTok();const h={'Authorization':'Bearer '+c.token};if(t)h['X-Fed-Token']=t.token;let body;if(opt&&opt.body){h['Content-Type']='application/json';body=JSON.stringify(opt.body)}
 const r=await fetch(c.base+path,{method:opt&&opt.body?'POST':'GET',headers:h,body,credentials:'omit'});let j={};try{j=await r.json()}catch(e){}
 if(r.status===401&&t){try{sessionStorage.removeItem(SST)}catch(e){}}
 if(!r.ok||j.ok===false)throw new Error((j&&(j.error||j.err))||('Erreur serveur '+r.status));return j}
let PER=null;
async function perimetre(force){if(PER&&!force)return PER;PER=await aFetch('rapports.php?section=perimetre');return PER}
function srvBar(){const c=aCfg(),t=sTok(),ok=useSrv();
 return `<div class="card frnp" style="padding:8px 12px;margin:6px 0;background:${ok?'#eef8f1':'#fff8e6'}"><div class=row style="flex-wrap:wrap;gap:8px;align-items:center"><span>${ok?'🟢 <b>Données du serveur</b> — connecté : '+E(t.who||''):(c.token&&t?'⚪ Données locales (serveur désactivé)':'🟠 Données locales — serveur non connecté')}</span><button type=button onclick="fedRap.srvUI()">🔌 ${ok?'Serveur':'Se connecter au serveur'}</button>${c.token&&t?`<label style="font-size:12px"><input type=checkbox ${c.use?'checked':''} onchange="fedRap.srvUse(this.checked)"> utiliser le serveur</label>`:''}</div></div>`}
API.srvUse=function(v){const c=aCfg();c.use=!!v;aSave(c);refreshPanel()};
function refreshPanel(){const b=$('frpBox');if(b){const o=$('frpOut').innerHTML;b.outerHTML=panelHtml();$('frpOut').innerHTML=o}}
API.srvUI=function(){const c=aCfg(),w=who(),admin=w&&w.kind==='admin';const d=document.createElement('div');d.id='frpSrv';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px';
 d.innerHTML=`<div class=card style="max-width:440px;width:100%;text-align:left;max-height:92vh;overflow:auto"><h3>🔌 Connexion au serveur de rapports</h3><p class=mut><small>Les droits sont vérifiés par le serveur à chaque requête. L’adresse et le jeton API sont fournis par l’administrateur (fichier .env du serveur).</small></p>
 <label>Adresse de l’API</label><input id=fsB value="${E(c.base)}" placeholder="https://votre-site.com/api/">
 <label>Jeton API (API_TOKEN)</label><input id=fsT type=password value="${E(c.token)}" autocomplete=off>
 <label>Identifiant du compte fédéral (serveur)</label><input id=fsL autocomplete=username>
 <label>Mot de passe</label><input id=fsP type=password autocomplete=current-password>
 <p id=fsM class=mut></p><div class=row style="gap:8px"><button class=pri type=button id=fsGo>Connecter</button><button type=button id=fsOut>Déconnecter</button><button type=button id=fsX>Fermer</button></div></div>`;
 document.body.appendChild(d);const m=$('fsM');
 $('fsX').onclick=()=>d.remove();
 $('fsOut').onclick=()=>{try{sessionStorage.removeItem(SST)}catch(e){}PER=null;d.remove();refreshPanel()};
 $('fsGo').onclick=async()=>{const base=$('fsB').value.trim(),tok=$('fsT').value.trim();if(!/^https?:\/\//.test(base)||tok.length<16)return m.textContent='❌ Adresse (http/https) et jeton API requis.';
  aSave({base:base.replace(/\/?$/,'/'),token:tok,use:true});m.textContent='Connexion…';
  try{const j=await aFetch('fed_auth.php',{body:{login:$('fsL').value.trim(),password:$('fsP').value}});
   sessionStorage.setItem(SST,JSON.stringify({token:j.token,exp:Date.now()+(j.expires_in-60)*1000,who:(j.account.nom||'')+' — '+(j.account.role||'')}));$('fsP').value='';PER=null;await perimetre(true);d.remove();refreshPanel()}
  catch(e){m.textContent='❌ '+e.message}}};
function qs(){const f=ST.f,[from,to]=period(),q=new URLSearchParams({from,to});
 const P=PER?PER.eglises:[],byName=(a,b)=>Z(a)===Z(b);
 if(f.fed&&isUco()){const r=P.find(x=>byName(x.federation,f.fed));if(!r)throw new Error('Fédération inconnue du serveur : '+f.fed);q.set('federation_id',r.federation_id)}
 if(f.dist){const r=P.find(x=>byName(x.district,f.dist));if(!r)throw new Error('District inconnu du serveur : '+f.dist);q.set('district_id',r.district_id)}
 if(f.egl){const r=P.find(x=>byName(x.nom,f.egl));if(!r)throw new Error('Église inconnue du serveur : '+f.egl);q.set('church_id',r.id)}
 if(f.cur)q.set('currency',f.cur);if(f.type)q.set('category',{'Dîme':'dime','Offrande':'offrande','Autre':'autre'}[f.type]);return q}
const nf=(o,k)=>o&&o[k]!=null?fmt(o[k]):'0';
function srvBody(J,CMP,kind){const P=[];let n=0;const S=(t,h)=>P.push(section(++n,t,h));const f=J.finance,a=J.administration,b=J.baptises;
 const curs=f?Object.keys(f.par_devise).sort():[];
 S('En-tête institutionnel',`<div class=card style="text-align:center"><b>${E((db.set&&db.set.nom)||'Église Adventiste du Septième Jour')}</b><br>${E(isUco()?'Union UCO':'Fédération '+(who().fed||''))}<br><small>Rapport ${kind==='tres'?'du Trésorier':kind==='sec'?'du Secrétaire':'général'} · ${E(J.compte.role)} : ${E(J.compte.nom)} · <i>source : serveur</i></small></div>`);
 S('Période du rapport',`<p>${E(J.periode.from)} au ${E(J.periode.to)}</p>`);
 const kp=[['Églises',J.perimetre.eglises]];if(a){kp.push(['Districts',J.nb_districts],['Membres',a.effectif==null?'—':a.effectif],['Baptisés (cumul)',b.total])}if(f){kp.push(['Donateurs de dîmes',f.donateurs.dime],['Donateurs d’offrandes',f.donateurs.offrande])}
 S('Résumé exécutif',`<div class=frk>${kp.map(k=>`<div><b>${k[1]}</b><small>${k[0]}</small></div>`).join('')}</div>${f?'<ul>'+curs.map(c=>`<li>${c} : entrées ${fmt(f.par_devise[c].entrees)} · sorties ${fmt(f.par_devise[c].sorties||0)} · solde ${fmt(f.par_devise[c].solde)}</li>`).join('')+'</ul>':''}<p class=mut><small>${(J.eglises_sans_donnee||[]).length} église(s) sans donnée financière sur la période (affichées « — », jamais 0).</small></p>`);
 if(a)S('Situation administrative',tbl(['Indicateur','Valeur'],[['Églises',J.perimetre.eglises],['Districts',J.nb_districts],['Membres',a.effectif==null?'—':a.effectif],['Admissions sur la période',a.admissions],['Transferts (cumul)',a.transferts],['Départs (cumul)',a.departs],['Hommes / Femmes / Enfants',a.hommes+' / '+a.femmes+' / '+a.enfants]].map(r=>`<tr>${td(r[0])}${td(r[1],'n')}</tr>`)));
 if(f)S('Situation financière par devise',curs.map(c=>{const v=f.par_devise[c];return `<h4>Devise ${c}</h4>`+tbl(['Rubrique','Montant '+c],[['Dîmes',v.dime||0],['Offrandes',v.offrande||0],['Autres entrées',v.autre||0],['<b>Total entrées</b>',v.entrees],['Sorties validées',v.sorties||0],['<b>Solde</b>',v.solde]].map(r=>`<tr>${td(r[0])}${td(fmt(r[1]),'n')}</tr>`))}).join('')||'<p class=mut>Aucune opération.</p>');
 if(f)S('Entrées et sorties par devise',tbl(['Devise','Dîmes','Offrandes','Autres','Total entrées','Sorties','Sorties en attente (non comptées)'],curs.map(c=>{const v=f.par_devise[c];return `<tr>${td('<b>'+c+'</b>')}${td(nf(v,'dime'),'n')}${td(nf(v,'offrande'),'n')}${td(nf(v,'autre'),'n')}${td(fmt(v.entrees),'n')}${td(nf(v,'sorties'),'n')}${td(fmt((f.sorties_en_attente||{})[c]||0),'n')}</tr>`})));
 if(a)S('Statistiques des membres',tbl(['Église','Membres'],a.par_eglise.map(r=>`<tr>${td(E(r.eglise))}${td(r.membres,'n')}</tr>`)));
 if(f)S('Situation par église',tbl(['Église','District'].concat(curs.map(c=>'Dîmes '+c),curs.map(c=>'Offrandes '+c),curs.map(c=>'Sorties '+c),['Transmis']),f.par_eglise.map(r=>`<tr>${td(E(r.eglise))}${td(E(r.district||''))}${curs.map(c=>td(nf(r.montants[c],'dime'),'n')).join('')}${curs.map(c=>td(nf(r.montants[c],'offrande'),'n')).join('')}${curs.map(c=>td(nf(r.montants[c],'sorties'),'n')).join('')}${td('✅')}</tr>`).concat((J.eglises_sans_donnee||[]).map(nm=>`<tr>${td(E(nm))}${td('—')}${curs.map(()=>td('—','n')).join('')}${curs.map(()=>td('—','n')).join('')}${curs.map(()=>td('—','n')).join('')}${td('⚠️ non')}</tr>`))));
 if(b)S('Statistiques des baptisés',`<div class=frk><div><b>${b.total}</b><small>Total (cumul)</small></div><div><b>${b.nouveaux}</b><small>Nouveaux de la période</small></div><div><b>${evTxt(b.precedent,b.nouveaux)}</b><small>vs année précédente (${b.precedent} → ${b.nouveaux})</small></div></div>`+tbl(['Église','Total baptisés','Nouveaux'],b.par_eglise.map(r=>`<tr>${td(E(r.nom))}${td(r.total,'n')}${td(r.nouveaux,'n')}</tr>`))+tbl(['District','Total','Nouveaux'],b.par_district.map(r=>`<tr>${td(E(r.nom))}${td(r.total,'n')}${td(r.nouveaux,'n')}</tr>`))+(isUco()?tbl(['Fédération','Total','Nouveaux'],b.par_federation.map(r=>`<tr>${td(E(r.nom))}${td(r.total,'n')}${td(r.nouveaux,'n')}</tr>`)):''));
 if(b){const tp=(L,k)=>L.slice().sort((x,y)=>y[k]-x[k]).filter(x=>x[k]>0).slice(0,3);S('Classements (Top 3 baptisés)',`<div class=frg><div><b>Églises</b>${rankTbl(tp(b.par_eglise,'total').map(x=>({k:x.nom,v:x.total})),v=>v)}</div><div><b>Districts</b>${rankTbl(tp(b.par_district,'total').map(x=>({k:x.nom,v:x.total})),v=>v)}</div>${isUco()?`<div><b>Fédérations</b>${rankTbl(tp(b.par_federation,'total').map(x=>({k:x.nom,v:x.total})),v=>v)}</div>`:''}</div>`)}
 if(CMP){const rows=[];const f1=CMP.finance_precedente&&CMP.finance_precedente.par_devise||{},f2=CMP.finance&&CMP.finance.par_devise||{};Object.keys(Object.assign({},f1,f2)).sort().forEach(c=>{[['Entrées','entrees'],['Dîmes','dime'],['Offrandes','offrande'],['Sorties','sorties'],['Solde','solde']].forEach(([l,k])=>rows.push([l+' '+c,(f1[c]||{})[k]||0,(f2[c]||{})[k]||0]))});
  if(CMP.finance_precedente){rows.push(['Donateurs de dîmes',CMP.finance_precedente.donateurs.dime,CMP.finance.donateurs.dime]);rows.push(['Donateurs d’offrandes',CMP.finance_precedente.donateurs.offrande,CMP.finance.donateurs.offrande])}
  if(CMP.baptises_precedent!=null)rows.push(['Baptisés de la période',CMP.baptises_precedent,CMP.baptises.nouveaux]);
  S('Comparaison des deux dernières années',`<p class=mut><small>Année 1 : ${E(CMP.periode_precedente.from)} → ${E(CMP.periode_precedente.to)} · Année 2 : ${E(CMP.periode.from)} → ${E(CMP.periode.to)}. ${E(CMP.formule)}</small></p>`+tbl(['Indicateur','Année 1','Année 2','Différence','Évolution %','Interprétation'],rows.map(r=>{const p=ev(r[1],r[2]);return `<tr>${td(E(r[0]))}${td(fmt(r[1]),'n')}${td(fmt(r[2]),'n')}${td(fmt(r[2]-r[1]),'n')}${td(p==null?'n/d':(p>0?'+':'')+p.toFixed(1).replace('.',',')+' %','n')}${td(p==null?'Base nulle':p>5?'📈 Progression':p<-5?'📉 Régression':'➖ Stable')}</tr>`})))}
 const an=[],dif=[],rec=[];
 if(f)curs.forEach(c=>{const v=f.par_devise[c],pv=((CMP&&CMP.finance_precedente&&CMP.finance_precedente.par_devise)||{})[c];if(pv)an.push(trendTxt(pv.entrees||0,v.entrees||0,'Entrées '+c,c));if(v.entrees)an.push('Taux de sorties '+c+' : '+((v.sorties||0)/v.entrees*100).toFixed(1).replace('.',',')+' % des entrées.');if((v.sorties||0)>v.entrees)dif.push('Les sorties '+c+' dépassent les entrées.');if((f.sorties_en_attente||{})[c])dif.push('Des sorties '+c+' sont en attente de validation ('+fmt(f.sorties_en_attente[c])+') et non comptées.')});
 if(b&&CMP&&CMP.baptises_precedent!=null)an.push(trendTxt(CMP.baptises_precedent,b.nouveaux,'Baptisés de la période','baptisé(s)'));
 if(f&&(J.eglises_sans_donnee||[]).length){dif.push((J.eglises_sans_donnee.length)+' église(s) sans donnée financière : '+J.eglises_sans_donnee.slice(0,10).join(', ')+'.');rec.push('Relancer les églises qui n’ont pas transmis leurs données avant la clôture.')}
 if(b){const z=b.par_eglise.filter(x=>x.nouveaux===0).map(x=>x.nom);if(z.length)rec.push('Accompagner les églises sans nouveau baptisé ('+z.slice(0,8).join(', ')+').');rec.push('Suivre et intégrer les nouveaux baptisés (parrainage, département, visites).')}
 if(!dif.length)dif.push('Aucune difficulté détectée.');if(!rec.length)rec.push('Maintenir le suivi régulier.');if(!an.length)an.push('Pas de donnée comparative disponible.');
 S('Analyse des résultats','<ul>'+an.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>');S('Difficultés identifiées','<ul>'+dif.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>');S('Recommandations et perspectives','<ul>'+rec.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>');
 S('Conclusion',`<p>Rapport calculé par le serveur sous les droits du compte « ${E(J.compte.nom)} ». Devises jamais additionnées ; données absentes affichées « — ».</p>`);return P.join('')}
function srvQuality(J,at){const f=J.finance;return `<div class=card style="background:#f7f9fb"><b>⚙️ Compilation serveur terminée</b> — ${new Date(at).toLocaleString('fr-FR')}<div class=frk><div><b>${J.perimetre.eglises}</b><small>Églises dans le périmètre</small></div><div><b>${f?(f.par_eglise.length):'—'}</b><small>ont transmis</small></div><div><b>${f?J.eglises_sans_donnee.length:'—'}</b><small>n’ont pas transmis</small></div></div>${f&&J.eglises_sans_donnee.length?'<p>⚠️ Non transmises : '+J.eglises_sans_donnee.map(E).join(', ')+'</p>':''}</div>`}
async function srvRun(k){out('<p class=mut>⏳ Interrogation du serveur…</p>');
 try{await perimetre();const q=qs(),S={tres:'tresorier',sec:'secretaire',gen:'general',compile:'general',don:'donateurs',bap:'baptises',pres:'presidents'}[k];
  const J=await aFetch('rapports.php?section='+S+'&'+q.toString());
  if(k==='pres'){last={kind:'pres'};return out('<h4>🏛️ Présidents de fédération (serveur)</h4>'+tbl(['Fédération','Président','Fonction','Statut'],J.presidents.map(r=>`<tr>${td(E(r.federation))}${td(E(r.full_name||'—'))}${td(E(r.fed_role||'—'))}${td(r.full_name==null?'non désigné':(r.is_blocked?'bloqué':'actif'))}</tr>`)))}
  if(k==='don'){last={kind:'don',from:J.periode.from};const L=J.donateurs.slice().sort((a,b)=>b.dimes-a.dimes);const T=J.top3,tt=Object.keys(T||{}).map(m=>Object.entries(T[m]).map(([d,l])=>`<div><b>Top 3 — ${m==='dimes'?'dîmes':'offrandes'} (${d})</b>${rankTbl(l.map(x=>({k:x.membre+' ('+x.eglise+')',v:x.montant})),v=>fmt(v)+' '+d)}</div>`).join('')).join('');
   return out(toolbar()+'<div id=frpDoc class=frp><h4>👥 Liste détaillée des donateurs — '+E(J.periode.from)+' → '+E(J.periode.to)+' (serveur)</h4><div class=frg>'+tt+'</div>'+tbl(['Membre','Église','District','Dîmes','Offrandes','Période','Devise'],L.map(x=>`<tr>${td(E(x.membre))}${td(E(x.eglise))}${td(E(x.district))}${td(fmt(x.dimes),'n')}${td(fmt(x.offrandes),'n')}${td(E(x.periode))}${td(x.devise)}</tr>`))+'</div>')}
  if(k==='compile'){last={kind:'compile'};return out(srvQuality(J,Date.now())+'<p class=mut>Cliquez sur GÉNÉRER pour produire le rapport.</p>')}
  let C=null;if(k!=='bap'&&can(T.cmp)){try{C=await aFetch('rapports.php?section=comparaison&'+q.toString())}catch(e){C=null}}
  const kind=k;const f=J.finance,sig=JSON.stringify([kind,J.periode,f&&f.par_devise,J.administration,J.baptises]);
  const R={kind,from:J.periode.from,to:J.periode.to,tot:f&&f.par_devise,totP:null,members:{length:J.administration?J.administration.effectif||0:0},bap:{length:J.baptises?J.baptises.total:0},donors:f&&f.donateurs,nbEgl:J.perimetre.eglises,issues:[],_sig:sig};
  const rr=recordSrv(R,sig);last=R;
  out(`<div class=frb frnp><span class=tag>${rr.fresh?'Nouvelle version v'+rr.rec.version:'Aucun changement depuis la v'+rr.rec.version+' (pas de doublon créé)'} · source serveur</span></div>`+toolbar()+srvQuality(J,Date.now())+'<div id=frpDoc class=frp>'+srvBody(J,C,kind)+'</div>')}
 catch(e){out('<div class=card><b>⛔ '+E(e.message)+'</b>'+(/expirée|Session/.test(e.message)?'<p><button type=button onclick="fedRap.srvUI()">Se reconnecter</button></p>':'')+'</div>')}}
function recordSrv(R,sig){const w=who(),key=['srv',R.kind,w.fed,R.from,R.to,ST.f.fed,ST.f.dist,ST.f.egl,ST.f.cur,ST.f.type].join('|'),L=hist().filter(x=>x.key===key),lv=L.sort((a,b)=>b.version-a.version)[0];
 if(lv&&lv.sig===sig)return{rec:lv,fresh:false};L.forEach(x=>{if(x.status!=='Validé')x.status='Remplacé'});
 const rec={id:'rp'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),key,sig,kind:R.kind,fed:w.fed,from:R.from,to:R.to,version:(lv?lv.version:0)+1,by:w.nom,role:roleLabel(),ts:Date.now(),status:'Brouillon',source:'serveur',scope:[ST.f.fed,ST.f.dist,ST.f.egl].filter(Boolean).join(' / ')||'Périmètre complet'};hist().push(rec);try{save();log('Rapport serveur '+R.kind+' v'+rec.version)}catch(e){}return{rec,fresh:true}}
const _run=API.run;API.run=function(k,silent){if(k!=='hist'&&useSrv())return srvRun(k);return _run.call(API,k,silent)};

window.fedRap=API;
/* injection dans l'espace fédération (sous le bouton Rapport) et dans Statistiques financières (admin) */
function hook(){try{ensureCss();const rb=$('fedReportBtn');if(rb&&!$('frpBox')&&fedSess()){const host=rb.closest('.card')||rb.parentElement;if(host)host.insertAdjacentHTML('afterend',panelHtml())}}catch(e){}}
try{const mo=new MutationObserver(()=>{if(hook.busy)return;hook.busy=1;try{hook()}catch(e){}try{mo.takeRecords()}catch(e){}hook.busy=0});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}
try{const o=V.statsFin;if(typeof o==='function'&&!o.__frp){const w=function(){const h=o.apply(this,arguments);return (isAdminSession()?`<div class=card style="padding:10px 14px"><div class=row><span>🏛️ Rapports fédérations / Union (Trésorier, Secrétaire, Compiler, Générer, baptisés)</span><button class=pri type=button onclick="fedRap.open()">Ouvrir</button></div></div>`:'')+h};w.__frp=1;V.statsFin=w}}catch(e){}
try{const o=window.permOverview;}catch(e){}
})();

