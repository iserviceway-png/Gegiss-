// V1.67 (étape 2, R2) — navigateur réel : sauvegarde chiffrée serveur + restauration en deux temps depuis l'interface.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_requests WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b67A'); DELETE FROM member_access WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b67A');
 DELETE FROM data_trash WHERE entity='membres'; DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b67A');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b67_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b67_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b67_%'; DELETE FROM users WHERE login LIKE 'b67_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B67 fed','B67F','b67fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B67 district','b67dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B67','b67A' FROM districts WHERE legacy_id='b67dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b67A'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b67_admin','${hash(PW)}','Admin B67',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
execSync('rm -rf /tmp/gegiss_rl');

(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const dl=[];p.on('dialog',d=>{dl.push(d.type()+':'+d.message().slice(0,80));d.type()==='prompt'?d.accept('1'):d.accept()});
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','b67_admin');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
ok(await p.evaluate(()=>!!me),'connexion serveur');
await p.evaluate(()=>{db.membres.push({id:'b67m1',egl:me.eglise||'Eglise B67',nom:'Zacharie Sauvegarde',tel:'0899990001',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:Date.now()});db.set=db.set||{};db.set.marq67='AVANT';save()});await p.waitForTimeout(1500);
await p.evaluate(()=>DataVault.srvBackup());await p.waitForTimeout(2500);
ok(+psql(`SELECT count(*) FROM server_backups WHERE church_id=${A} AND kind='client' AND status='ok'`)>=1,'sauvegarde « client » enregistrée sur le serveur (église de l\'utilisateur)');
ok(psql(`SELECT count(*) FROM server_backups WHERE church_id=${A} AND sha256 ~ '^[0-9a-f]{64}$' AND verified_at IS NOT NULL`)!=='0','empreinte SHA-256 et vérification immédiate enregistrées');
ok(+psql(`SELECT count(*) FROM relay_items WHERE k='bk' AND owner_church_id=${A}`)===0,'aucune sauvegarde envoyée par l\'ancien chemin du relais');
const dir=require('child_process').execSync("grep -h '^SERVER_BACKUP_DIR' "+process.env.GEGISS_ENV_FILE+" | cut -d= -f2",{encoding:'utf8'}).trim();
const files=dir?require('child_process').execSync(`find ${dir} -type f 2>/dev/null | head -50`,{encoding:'utf8'}).trim().split('\n').filter(Boolean):[];
ok(files.length>0&&!files.some(f=>require('fs').readFileSync(f).includes('Zacharie Sauvegarde')),'fichiers chiffrés sur disque : aucun nom de membre lisible ('+files.length+' fichier(s))');
// modification locale puis restauration
await p.evaluate(()=>{db.set.marq67='APRES';save()});await p.waitForTimeout(800);
const nbSec=+psql(`SELECT count(*) FROM server_backups WHERE church_id=${A} AND kind='securite'`);
await p.evaluate(()=>{const f=DataVault.importObj;DataVault.importObj=function(o){window.__imp=[(o.db.membres||[]).length,(o.db.users||[]).length,(db.membres||[]).length];return f.apply(this,arguments)};DataVault.srvRestore()});await p.waitForSelector('#vi_r',{timeout:15000}).catch(e=>{console.log('DIALOGS',dl);throw e});
ok(dl.some(x=>/^confirm:Vérification à blanc/.test(x)),'rapport de vérification à blanc affiché avant toute écriture');
ok(+psql(`SELECT count(*) FROM server_backups WHERE church_id=${A} AND kind='securite'`)===nbSec+1,'sauvegarde de sécurité créée automatiquement avant la restauration');
await p.click('#vi_r');await p.waitForTimeout(2500);
ok(await p.evaluate(()=>(db.set&&db.set.marq67)==='AVANT'),'données du navigateur restaurées (valeur d\'avant)');
ok(await p.evaluate(()=>db.users.some(u=>u.login==='b67_admin')&&(db.membres||[]).some(m=>m.id==='b67m1')),'comptes et fiches membres actuels conservés');
ok(psql(`SELECT count(*) FROM users WHERE login='b67_admin'`)==='1','compte serveur intact');
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='b67m1' AND church_id=${A}`)==='1','la fiche membre du serveur n\'a PAS été supprimée par la restauration (régression corrigée : copie du tableau membres)');
ok(errs.length===0,'aucune erreur JavaScript'+(errs.length?' : '+errs[0]:''));
await br.close();console.log(`\n${n-fail}/${n} réussis`);process.exit(fail?1:0)})();