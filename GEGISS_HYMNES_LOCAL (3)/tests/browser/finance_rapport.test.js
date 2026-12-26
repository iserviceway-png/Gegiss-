// V1.76 — Finance : semestre, donateurs distincts H/F/E, présences (« Donnée absente »), rapport A4 5 sections, exports, comparaison, rapports conservés.
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1300,height:900},acceptDownloads:true});const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
const ev=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
await pg.goto(URL_);await W(800);
await ev(()=>loginUI());await pg.fill('#lg','admin');await pg.fill('#pw','admin123');await ev(()=>login());await W(900);
await ev(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m));window.__pr=[];window.printDoc=h=>window.__pr.push(h);
 const T=today(),pm=(()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);d.setDate(5);return d.toISOString().slice(0,10)})();
 db.eg.nom='Eglise A';db.eglises=[{id:'e1',nom:'Eglise A',federation:'MIKIN',district:'District Test'}];
 db.membres=[{id:'m1',egl:'Eglise A',nom:'Alice',sexe:'F',categorie:'Femmes',statut:'Membre'},{id:'m2',egl:'Eglise A',nom:'Bob',sexe:'M',categorie:'Hommes',statut:'Membre'},{id:'m3',egl:'Eglise A',nom:'Cléo',sexe:'F',categorie:'Enfants',statut:'Membre'}];
 db.entrees=[];db.sorties=[];db.ro={USD:0,CDF:0,EUR:0};
 const E=(p,t,m,d)=>db.entrees.push({id:uid(),egl:'Eglise A',pers:p,type:t,montant:m,dev:'USD',src:'Caisse',date:d||T});
 E('Alice','Dîme',10);E('Alice','Offrande',5);E('Bob','Dîme',20);E('Cléo','Offrande',2);E('Alice','Dîme',10);E('Inconnu','Autre',7);E('','Dîme',3);
 E('Bob','Dîme',50,pm);
 db.sorties.push({id:uid(),egl:'Eglise A',montant:30,dev:'USD',st:'Archivée',date:T,dp:T,motif:'Achat',dept:'Trésorerie',benef:'X',compte:'caisse'});
 db.gcultes=db.gcultes||{};db.gcultes.pres=[{id:'p1',egl:'Eglise A',kind:'sabbat',date:T,es:{m:10,v:2,e:3},cd:{h:5,f:6,e:2,v:1},nomES:[],nomCD:['m1','m2']},{id:'p2',egl:'Eglise A',kind:'sabbat',date:T,es:{},cd:{h:0,f:0,e:0,v:0},nomES:[],nomCD:[]}];
 db.budget=db.budget||{};db.budget.cfg={base:'USD',taux:{USD:1,CDF:2800,EUR:0.92},warn:80,crit:100};save();go('statsFin')});
await W(400);if(await pg.$('#v51pw')){await pg.fill('#v51pw','admin123');await ev(()=>[...document.querySelectorAll('#main button')].find(x=>/Déverrouiller/.test(x.textContent)).click());await W(500)}
const cash0=await ev(()=>JSON.stringify(['USD','CDF','EUR'].map(d=>accountBal(d,'caisse'))));const cnt0=await ev(()=>[db.entrees.length,db.sorties.length].join());
// Semestre
ok(await ev(()=>/Ce semestre/.test(document.getElementById('gf_card').textContent)),'filtre « Ce semestre » présent');
await ev(()=>GFED.per('semestre'));await W(150);const r=await ev(()=>GFED.range());const y=new Date().getFullYear(),h2=new Date().getMonth()>=6;
ok(r[0]===(h2?y+'-07-01':y+'-01-01')&&r[1]===(h2?y+'-12-31':y+'-06-30'),'semestre en cours = '+r.join(' → '));
await ev(()=>GFED.per('mois'));await W(150);
// Donateurs distincts
const d=await ev(()=>{const x=__gr.donStats(...GFED.range());return{dime:x.dime,off:x.off,autre:x.autre,all:x.all,multi:x.multi,tx:x.tx,txTot:x.txTot,hf:x.horsFiche}});
ok(d.dime.tot===2&&d.dime.H===1&&d.dime.F===1&&d.tx.dime===4,'dîme : 2 personnes distinctes (H1 F1) pour 4 transactions (dont 1 anonyme)');
ok(d.off.tot===2&&d.off.F===1&&d.off.E===1&&d.off.H===0,'offrande : 2 personnes (F1, E1)');
ok(d.autre.tot===1&&d.autre.N===1,'autres : 1 personne non classée (sans fiche membre)');
ok(d.all.tot===4&&d.all.H===1&&d.all.F===1&&d.all.E===1&&d.all.N===1,'TOTAL distinct = 4 (Alice comptée UNE fois malgré dîme + offrande + 2 dîmes)');
ok(d.multi.tot===1&&d.txTot===7&&d.hf===1,'1 personne multi-catégories ; 7 transactions ≠ 4 personnes ; 1 nom sans fiche');
// Présences
const p=await ev(()=>{const x=__gr.presStats(...GFED.range());return{n:x.n,es:x.es,cd:x.cd,uCD:x.uCD.size,nomES:x.nomES}});
ok(p.n===2&&p.es.k===1&&p.es.m+p.es.v+p.es.e===15,'École du sabbat : 1 sabbat mesuré, total cumulé 15 (le sabbat vide n\'est PAS compté comme 0)');
ok(p.cd.k===2&&p.cd.h===5&&p.cd.f===6&&p.cd.e===2&&p.cd.v===1,'culte divin : 2 mesures (la seconde est un vrai 0), H5 F6 E2 V1');
ok(p.uCD===2&&p.nomES===0,'personnes uniques : 2 (pointage nominatif) ; ÉS sans pointage → absent');
// Rapport A4
const H=await ev(()=>__gr.reportHTML(...GFED.range()));
ok([1,2,3,4,5].every(i=>H.includes('SECTION '+i+' —')),'rapport : 5 sections');
ok(['Trésorier','Secrétaire','Pasteur ou responsable','Président ou représentant habilité'].every(t=>H.includes(t)),'rapport : 4 espaces de signature');
ok(/Mission Évangélique des Adventistes du 7ème Jours/.test(H)&&/District Test/.test(H)&&/MIKIN/.test(H)&&/Eglise A/.test(H),'identification : organisation, église, district, fédération');
ok(/Donnée absente/.test(H),'« Donnée absente » affichée (H/F de l\'École du sabbat, 2e service, personnes uniques ÉS)');
ok(/@page\{size:A4/.test(H),'format A4');
const ex=await ev(()=>{const t=document.getElementById('main').textContent;return t.includes('RAPPORT FINANCIER GÉNÉRAL (A4)')});ok(ex,'bloc rapport visible dans Finance → Statistiques');
// dépenses (hors transferts)
ok(/Dépenses \(hors transferts[^<]*<\/td><td[^>]*>30<\/td>/.test(H),'dépenses de la période : 30 USD');
// aperçu, impression, excel
await ev(()=>GFED.prev());ok(await ev(()=>document.getElementById('gr_prev').textContent.includes('SECTION 5')),'aperçu affiché');
await ev(()=>GFED.print());ok(await ev(()=>window.__pr.length===1&&window.__pr[0].includes('RAPPORT FINANCIER GÉNÉRAL')),'impression / PDF : document transmis à l\'impression');
const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:5000}),ev(()=>GFED.xls())]);ok(/^Rapport_financier_.*\.xls$/.test(dl.suggestedFilename()),'export Excel : '+dl.suggestedFilename());
// comparaison
await ev(()=>GFED.cmp());const cm=await ev(()=>document.getElementById('gr_prev').textContent);
ok(/COMPARAISON DE PÉRIODES/.test(cm)&&/Période précédente/.test(cm),'comparaison de périodes affichée');
const kp=await ev(()=>{const[f,t]=GFED.range();const pr=__gr.prevRange(f,t);return{cur:__gr.keyFigures(f,t)[0][1],prev:__gr.keyFigures(pr[0],pr[1])[0][1]}});
ok(kp.cur===43&&kp.prev===50,'dîmes : période actuelle 43 (10+20+10+3 anonyme) contre 50 le mois précédent');
// conservation
await ev(()=>GFED.save());ok(await ev(()=>db.rapportsFin.length===1&&/^RF-/.test(db.rapportsFin[0].ref)),'rapport conservé dans la base');
await ev(()=>GFED.per('mois'));ok(await ev(()=>document.getElementById('gf_card').textContent.includes('RAPPORTS CONSERVÉS')&&document.getElementById('gf_card').textContent.includes('RF-')),'liste des rapports conservés');
await ev(()=>GFED.open(db.rapportsFin[0].id));ok(await ev(()=>document.getElementById('gr_prev').textContent.includes('SECTION 3')),'rapport conservé réouvert');
await ev(()=>GFED.printSaved(db.rapportsFin[0].id));ok(await ev(()=>window.__pr.length===2),'rapport conservé réimprimé');
// aucun effet sur la trésorerie
ok(await ev(()=>JSON.stringify(['USD','CDF','EUR'].map(d=>accountBal(d,'caisse'))))===cash0&&await ev(()=>[db.entrees.length,db.sorties.length].join())===cnt0,'aucune écriture sur les entrées / sorties / caisse (rapports en lecture seule)');
ok(!errs.length,'aucune erreur JS ('+errs.slice(0,2).join(' | ')+')');
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
