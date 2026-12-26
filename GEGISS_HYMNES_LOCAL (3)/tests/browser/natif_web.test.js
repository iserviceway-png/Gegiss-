// V1.73 — Pont natif (Capacitor/Electron simulés) + adaptation aux écrans téléphone / tablette / ordinateur.
// Les plugins Capacitor sont SIMULÉS : ce test ne prouve pas le fonctionnement sur un vrai appareil Android.
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();
console.log('1 — Navigateur ordinaire : pont inactif');
let c=await br.newContext(),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(URL_);await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.GEGISS_NATIVE===''&&/native code/.test(Function.prototype.toString.call(window.Notification))),'GEGISS_NATIVE vide et Notification du navigateur intacte');await c.close();
console.log('2 — Android (Capacitor simulé)');
c=await br.newContext();p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.addInitScript(()=>{window.__calls=[];const rec=(k)=>(o)=>{window.__calls.push([k,o]);return Promise.resolve(k==='write'?{uri:'file:///doc/x'}:{display:'granted'})};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{LocalNotifications:{schedule:rec('sched'),requestPermissions:rec('perm'),checkPermissions:rec('chk')},Filesystem:{writeFile:rec('write')},Share:{share:rec('share')}}}});
await p.goto(URL_);await p.waitForTimeout(700);
ok(await p.evaluate(()=>window.GEGISS_NATIVE==='android'),'plateforme « android » détectée');
ok(await p.evaluate(async()=>{const r=await Notification.requestPermission();return r==='granted'&&Notification.permission==='granted'}),'permission de notification relayée au plugin');
await p.evaluate(()=>{new Notification('Fonds reçus',{body:'10 USD'})});await p.waitForTimeout(100);
ok(await p.evaluate(()=>{const s=window.__calls.find(x=>x[0]==='sched');return !!s&&s[1].notifications[0].title==='Fonds reçus'&&s[1].notifications[0].body==='10 USD'}),'new Notification → notification locale Android');
await p.evaluate(()=>{const b=new Blob(['CERTIFICAT'],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='certi/ficat:1.txt';document.body.appendChild(a);a.click()});await p.waitForTimeout(500);
ok(await p.evaluate(()=>{const w=window.__calls.find(x=>x[0]==='write'),s=window.__calls.find(x=>x[0]==='share');return !!w&&w[1].directory==='DOCUMENTS'&&atob(w[1].data)==='CERTIFICAT'&&!/[\/:]/.test(w[1].path)&&!!s}),'téléchargement blob → fichier enregistré (nom assaini) puis partage');
await c.close();
console.log('3 — Windows (Electron simulé)');
c=await br.newContext();p=await c.newPage();await p.addInitScript(()=>{window.gegissNative={platform:'windows'}});await p.goto(URL_);await p.waitForTimeout(500);
ok(await p.evaluate(()=>window.GEGISS_NATIVE==='desktop'&&/native code/.test(Function.prototype.toString.call(window.Notification))),'plateforme « desktop » détectée, API navigateur conservée');await c.close();
console.log('4 — Adaptation aux écrans (aucun débordement horizontal)');
for(const [nm,w,h] of [['téléphone',390,844],['petit téléphone',360,640],['tablette',820,1180],['ordinateur',1366,768]]){
  c=await br.newContext({viewport:{width:w,height:h}});p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(URL_);await p.waitForTimeout(700);
  const ov=async()=>p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  let bad=[];if(await ov()>2)bad.push('connexion');
  await p.evaluate(()=>{window.alert=()=>{};loginUI()});await p.fill('#lg','admin');await p.fill('#pw','admin123');await p.evaluate(()=>login());await p.waitForTimeout(900);
  for(const v of ['accueil','membres','finance','bapteme','cultes','rapports']){try{await p.evaluate(v=>go(v),v);await p.waitForTimeout(450);if(await ov()>2)bad.push(v)}catch(e){bad.push(v+'!')}}
  ok(bad.length===0,nm+' '+w+'×'+h+' : pas de défilement horizontal'+(bad.length?' ('+bad.join(', ')+')':''));await c.close();
}
ok(errs.length===0,'aucune erreur JavaScript'+(errs.length?' : '+errs[0]:''));
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
