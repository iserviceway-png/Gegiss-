// V1.103 — Diagnostic de synchronisation : bandeau visible quand l'envoi échoue, détail par module, contrôle des migrations manquantes.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'a1103_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'a1103_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'a1103_%'; DELETE FROM users WHERE login LIKE 'a1103_%'; DELETE FROM login_attempts WHERE login LIKE 'a1103_%';
 DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='egl:a1103alpha')`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'A1103 fed','A1103F','a1103fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'A1103 district','a1103dist' FROM federations WHERE legacy_id='a1103fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise A1103 Alpha','egl:a1103alpha' FROM districts WHERE legacy_id='a1103dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:a1103alpha'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('a1103_adm','${hash(PW)}','a1103_adm',(SELECT id FROM roles WHERE code='admin'),${A},false,false)`);
execSync('rm -rf /tmp/gegiss_rl');
const until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const H={'Authorization':'Bearer '+API};
const schema=async()=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify({login:'a1103_adm',password:PW})})).json();
  const r=await fetch(BASE+'api/health.php?schema=1',{headers:{...H,'X-User-Token':l.token}});return {s:r.status,j:await r.json()}};
const cnt=()=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='cultes'`);
(async()=>{
const anon=await fetch(BASE+'api/health.php?schema=1',{headers:H});ok(anon.status===401||anon.status===403,'contrôle de schéma refusé sans connexion ('+anon.status+')');
let r=await schema();ok(r.s===200&&r.j.complet===true&&r.j.manquant.length===0,'base de test complète : aucune migration manquante');
psql('ALTER TABLE app_global_records RENAME TO app_global_records_x');
try{r=await schema();ok(r.j.complet===false&&r.j.manquant.some(x=>x.migration===26&&/app_global_records/.test(x.table)),'table de la migration 26 absente → signalée avec son numéro')}finally{psql('ALTER TABLE app_global_records_x RENAME TO app_global_records')}
r=await schema();ok(r.j.complet===true,'après remise en place : de nouveau complet');
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();p.on('dialog',d=>d.accept());const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','a1103_adm');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(5000);
ok(await p.locator('#syncWarn').count()===0,'serveur sain : aucun bandeau d\'alerte');
psql('ALTER TABLE app_records RENAME TO app_records_x');
let restored=false;
try{
 await p.evaluate(()=>{db.cultes.push({id:'cu_a1103',egl:curEgl(),date:'2026-11-26',type:'Culte',ts:Date.now()});save()});
 ok(await until(async()=>(await p.locator('#syncWarn').count())===1,90000),'table du serveur absente → bandeau « ⚠ Synchronisation serveur » affiché');
 await p.evaluate(()=>{const t=document.getElementById('v17tour');if(t)t.remove()});await p.click('#syncWarn');await p.waitForSelector('#syncPanel');
 const t=await p.locator('#syncPanel').innerText();ok(/Registre des cultes/.test(t)||/magasin de données/.test(t),'le panneau nomme le module / la cause');
 ok(/restent enregistrées sur cet appareil/.test(t),'le panneau précise que rien n\'est perdu');
 await p.click('#syncChk');ok(await until(()=>p.locator('#syncS').innerText().then(x=>/migration 23/.test(x)&&/app_records/.test(x)),15000),'« Vérifier » indique la migration 23 manquante');
 await p.click('#syncClose');
}finally{psql('ALTER TABLE app_records_x RENAME TO app_records');restored=true}
ok(await until(()=>cnt()===1,60000),'après réparation : la fiche en attente part automatiquement au serveur');
ok(await until(async()=>(await p.locator('#syncWarn').count())===0,150000),'après réparation : le bandeau disparaît');
ok(errs.length===0,'aucune erreur JavaScript ('+errs.join(' | ')+')');
await br.close();console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0)})().catch(e=>{console.log(e.stack);try{psql("DO $$ BEGIN IF to_regclass('app_records_x') IS NOT NULL THEN ALTER TABLE app_records_x RENAME TO app_records; END IF; END $$")}catch(x){}process.exit(1)});
