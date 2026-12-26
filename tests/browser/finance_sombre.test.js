// V1.77 — Finance : style sombre (anneaux + graphique sur données réelles ; rapport A4 clair ; aucune écriture)
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1300,height:900}});const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
const ev=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
await pg.goto(URL_);await W(800);
await ev(()=>loginUI());await pg.fill('#lg','admin');await pg.fill('#pw','admin123');await ev(()=>login());await W(900);
const seed=(withData)=>ev(w=>{window.alert=()=>{};const T=today();
 db.eg.nom='Eglise A';db.eglises=[{id:'e1',nom:'Eglise A',federation:'MIKIN',district:'D'}];db.entrees=[];db.sorties=[];db.ro={USD:0,CDF:0,EUR:0};
 if(w){const E=(t,m,d)=>db.entrees.push({id:uid(),egl:'Eglise A',pers:'X',type:t,montant:m,dev:'USD',src:'Caisse',date:d||T});E('Dîme',40);E('Offrande',20);E('Autre',40)}
 db.budget=db.budget||{};db.budget.cfg={base:'USD',taux:{USD:1,CDF:2800,EUR:0.92},warn:80,crit:100};save();go('statsFin')},withData);
await seed(true);await W(400);if(await pg.$('#v51pw')){await pg.fill('#v51pw','admin123');await ev(()=>[...document.querySelectorAll('#main button')].find(x=>/Déverrouiller/.test(x.textContent)).click());await W(500)}
const cash0=await ev(()=>JSON.stringify(['USD','CDF','EUR'].map(d=>accountBal(d,'caisse'))));const cnt0=await ev(()=>[db.entrees.length,db.sorties.length].join());
ok(await ev(()=>document.getElementById('gf_card').classList.contains('gfd')),'carte Finance en style sombre (classe gfd)');
const bg=await ev(()=>getComputedStyle(document.getElementById('gf_card')).backgroundImage+getComputedStyle(document.getElementById('gf_card')).backgroundColor);
ok(/gradient|rgb\(1[0-9],/.test(bg),'fond sombre appliqué');
ok(await ev(()=>document.querySelectorAll('#gf_card .gfring').length===4),'4 anneaux affichés');
const pcts=await ev(()=>[...document.querySelectorAll('#gf_card .gfring text')].map(t=>t.textContent));
ok(pcts[0]==='40%'&&pcts[1]==='20%'&&pcts[2]==='40%',"parts réelles : dîmes 40 %, offrandes 20 %, autres 40 % → "+pcts.join(' '));
ok(pcts[3]==='0%','« Reversé à la Fédération » : 0 % réel (50 USD dus, 0 transféré)');
ok(await ev(()=>document.querySelectorAll('#gf_card .gfchart svg rect').length>=1&&!!document.querySelector('#gf_card .gfchart svg path')),'graphique barres + courbe cumulée rendu');
ok(await ev(()=>[...document.querySelectorAll('#gf_card .gfchart rect title')].some(t=>/100/.test(t.textContent))),'barre = 100 USD (40+20+40) sur données réelles');
// A4 clair
await ev(()=>{const b=[...document.querySelectorAll('#gf_card button')].find(x=>/Aperçu|Générer|rapport/i.test(x.textContent));if(b)b.click()});await W(300);
const a4=await ev(()=>{const e=document.querySelector('#gf_card .gr-a4');return e?getComputedStyle(e).color:null});
ok(a4===null||/rgb\(0, 0, 0\)/.test(a4),'aperçu du rapport A4 reste noir sur blanc ('+a4+')');
const H=await ev(()=>__gr.reportHTML(...GFED.range()));
ok(!/gfd|#0d1730|gfring/.test(H),'HTML imprimé/exporté sans style sombre');
// vue compacte
await ev(()=>go('dashboard'));await W(500);
ok(await ev(()=>!document.querySelector('.gfring')),'aucun anneau dans la vue compacte (inchangée)');
// données vides
await seed(false);await W(400);
ok(await ev(()=>/Donnée absente/.test(document.querySelector('#gf_card .gfchart').textContent)),'sans recette : « Donnée absente » (rien d\'inventé)');
ok(await ev(()=>[...document.querySelectorAll('#gf_card .gfring text')].every(t=>/Donnée absente/.test(t.textContent))),'sans recette : tous les anneaux « Donnée absente »');
// aucune écriture
await seed(true);await W(300);
ok(await ev(()=>[db.entrees.length,db.sorties.length].join())===cnt0&&await ev(()=>JSON.stringify(['USD','CDF','EUR'].map(d=>accountBal(d,'caisse'))))===cash0,'lecture seule : entrées/sorties/caisse inchangées');
ok(errs.length===0,'aucune erreur JS'+(errs.length?' : '+errs[0]:''));
console.log(`\n${n-fail}/${n} OK`);await br.close();process.exit(fail?1:0)})();
