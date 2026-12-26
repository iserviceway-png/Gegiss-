// Génère les aperçus PNG (3 modèles × noms d'église court / long) et un PDF A4 paysage par cas ; vérifie 1 page et l'absence de débordement. Usage : node apercu_certificats.js <préfixe> [port]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const PRE=process.argv[2]||'apres',PORT=process.argv[3]||process.env.PORT||8099,OUT=path.resolve(__dirname,'../../docs/preuves/certificats');fs.mkdirSync(OUT,{recursive:true});
const NOMS={court:'Eglise A',moyen:'Église Adventiste de Kinshasa-Lingwala',long:'Église Adventiste du Septième Jour de Kinshasa-Lingwala Centre Communautaire Saint-Joseph et Annexes'};
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({deviceScaleFactor:1.5})).newPage();pg.on('dialog',d=>d.accept());await pg.goto('http://127.0.0.1:'+PORT+'/index.html');await pg.waitForTimeout(800);
await pg.evaluate(()=>{window.alert=()=>{}});await pg.evaluate(()=>loginUI());await pg.fill('#lg','admin');await pg.fill('#pw','admin123');await pg.evaluate(()=>login());await pg.waitForTimeout(600);await pg.evaluate(()=>{window.alert=()=>{}});
const res=[];
for(const [k,nom] of Object.entries(NOMS)){
 await pg.evaluate(([nom,k])=>{db.eg.nom=nom;db.eglises=[{id:'e1',nom,adresse:k==='court'?'':'Avenue de la Paix n° 12, Q/Lingwala',ville:k==='court'?'':'Kinshasa',pays:k==='court'?'':'RD Congo',denom:k==='long'?'Communauté de Lingwala-Centre':''}];
  db.bapteme=[{id:'b1',egl:nom,eglise:nom,nom:'Marthe Mukendi Bapt',date:'2024-03-03',pasteur:'Past. Luc Kabongo',ref:'BAP-2024-001',certNo:'CB-2024-0001',actif:'Oui'}];save()},[nom,k]);
 for(const m of [1,2,3]){
  await pg.evaluate(m=>{BP.go('certif');BP.certModel(m)},m);await pg.waitForTimeout(250);
  await pg.selectOption('#bp_cs','b1');await pg.waitForTimeout(250);
  await pg.evaluate(()=>{BP.certFit&&BP.certFit()});await pg.waitForTimeout(150);
  const el=await pg.$('#bp_cert .bpcert');const model=await el.getAttribute('data-model');
  await pg.evaluate(()=>{const c=document.querySelector('#bp_cert .bpcert');c.style.zoom=1});
  const chk=await pg.evaluate(()=>{const c=document.querySelector('#bp_cert .bpcert'),r=c.getBoundingClientRect(),bad=[];
   const hd=c.querySelector('[data-hd]');const imgs=[...c.querySelectorAll('img')].map(i=>i.getBoundingClientRect());const hr=hd?hd.getBoundingClientRect():null;
   let overlap=false;if(hr)imgs.forEach(i=>{if(i.width&&!(hr.right<=i.left||hr.left>=i.right||hr.bottom<=i.top||hr.top>=i.bottom))overlap=true});
   const inner=hd&&hd.firstElementChild;const clipped=hd?(hd.scrollWidth>hd.clientWidth+1||hd.scrollHeight>hd.clientHeight+1):false;
   const tt=c.querySelector('[data-tt]').getBoundingClientRect(),bd=c.querySelector('[data-bd]').getBoundingClientRect();
   return{w:Math.round(r.width),h:Math.round(r.height),overlap,clipped,hdBottom:hr?Math.round(hr.bottom-r.top):0,ttTop:Math.round(tt.top-r.top),bdBottom:Math.round(bd.bottom-r.top),
    txt:c.innerText.replace(/\s+/g,' ').slice(0,200),zoom:inner?inner.style.zoom||'':''}});
  const f=`${PRE}_modele${model}_${k}`;
  const html=await pg.evaluate(()=>{const c=document.querySelector('#bp_cert .bpcert').cloneNode(true);c.style.zoom=1;return c.outerHTML});
  const p2=await (await br.newContext({deviceScaleFactor:1.5})).newPage();await p2.setContent('<!doctype html><html><head><meta charset=utf-8><style>@page{size:A4 landscape;margin:12mm}body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>'+html+'</body></html>');
  await p2.setViewportSize({width:1000,height:720});await p2.waitForTimeout(300);await (await p2.$('.bpcert')).screenshot({path:path.join(OUT,f+'.png')});const pdf=await p2.pdf({format:'A4',landscape:true,printBackground:true,preferCSSPageSize:true});fs.writeFileSync(path.join(OUT,f+'.pdf'),pdf);
  const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;await p2.close();
  res.push({f,pages,...chk});}}
console.log(JSON.stringify(res.map(r=>({f:r.f,pages:r.pages,overlap:r.overlap,clipped:r.clipped,hdBottom:r.hdBottom,ttTop:r.ttTop,bdBottom:r.bdBottom,zoom:r.zoom})),null,0).replace(/\},/g,'},\n'));
fs.writeFileSync(path.join(OUT,PRE+'_controles.json'),JSON.stringify(res,null,1));await br.close()})();
