// V1.105 — Tableau de bord en direct, « connecté en tant que », consultation, activation, panneau Données (appareil ↔ serveur).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const until=async(f,ms=30000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,400))}return false};
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b5_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b5_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b5_%'; DELETE FROM users WHERE login LIKE 'b5_%'; DELETE FROM login_attempts WHERE login LIKE 'b5_%';
 DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'b5%')`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B5 fed','B5F','b5fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B5 district','b5dist' FROM federations WHERE legacy_id='b5fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B5 Lemba','b5A' FROM districts WHERE legacy_id='b5dist' ON CONFLICT DO NOTHING;
 UPDATE churches SET is_active=true WHERE legacy_id LIKE 'b5%'`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b5A'`),H=hash(PW);
const mk=(l,role,ch,sup=false)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('${l}','${H}','Nom ${l}',(SELECT id FROM roles WHERE code='${role}'),${ch===null?'NULL':ch},${sup},false)`);
mk('b5_sup','admin',null,true);mk('b5_adm','admin',A);mk('b5_sec','secretaire',A);
execSync('rm -rf /tmp/gegiss_rl');
const H0={'Authorization':'Bearer '+API,'Content-Type':'application/json'};
(async()=>{
const br=await chromium.launch();
const mkp=async(login)=>{const c=await br.newContext({viewport:{width:1200,height:1500}});const p=await c.newPage();p.on('dialog',d=>d.accept());p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg',login);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(5000);
 await p.addStyleTag({content:'#v17tour{display:none!important}'});return p};
// 1. données héritées de l'appareil : classe, club J.A., chorale → serveur
const pa=await mkp('b5_adm');
await pa.evaluate(()=>{const E=curEgl();db.ecole=db.ecole||{};db.ecole.classes=db.ecole.classes||[];db.ecole.classes.push({id:'cl_b5',egl:E,nom:'Classe B5',memberIds:[],ts:Date.now()});
 db.jaClubDefs=db.jaClubDefs||[];db.jaClubDefs.push({id:'jc_b5',egl:E,nom:'Club B5',ts:Date.now()});db.chor=db.chor||[];db.chor.push({id:'ch_b5',egl:E,nom:'Chorale B5',ts:Date.now()});save()});
ok(await until(()=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND ((coll='ecoClasses' AND rid='cl_b5') OR (coll='jaClubDefs' AND rid='jc_b5') OR (coll='musChoeurs' AND rid='ch_b5'))`)===3,60000),'classe (École du Sabbat), club J.A. et chorale arrivent dans la base');
ok(+psql(`SELECT count(*) FROM v_ecole_classes WHERE rid='cl_b5' AND nom='Classe B5' AND eglise='Eglise B5 Lemba'`)===1&&+psql(`SELECT count(*) FROM v_ja_clubs WHERE rid='jc_b5' AND nom='Club B5'`)===1&&+psql(`SELECT count(*) FROM v_musique_chorales WHERE rid='ch_b5' AND nom='Chorale B5'`)===1,'vues lisibles (migration 28) : classe, club et chorale consultables comme des tables');
// 2. panneau Données
await pa.evaluate(()=>window.__v105Data());await pa.waitForSelector('#v105x table');
let t=await pa.locator('#v105x').innerText();ok(/École du Sabbat — classes/.test(t)&&/J\.A\. — clubs/.test(t)&&/Musique — chorales/.test(t),'panneau Données : classes, clubs et chorales listés');
ok(/Rien en attente/.test(t),'panneau Données : rien en attente');
await pa.click('#v105send');ok(await until(async()=>(await pa.locator('#v105send').count())===1&&!(await pa.locator('#v105send').isDisabled()),30000),'« Tout envoyer maintenant » termine sans erreur');
await pa.click('#v105cl');
// 3. tableau de bord (admin)
await pa.evaluate(()=>go('accueil'));
ok(await until(()=>pa.locator('#v105 .kv').count().then(c=>c>=4),30000),'admin : tableau de bord en direct affiché sur l\'accueil');
ok(await pa.locator('#v105 [data-tab=egl]').count()===0,'admin : pas d\'onglet « Églises » (réservé au super)');
ok(await pa.locator('#v105 [data-imp]').count()===0,'admin : pas de bouton « Se connecter en tant que »');
// 4. super
const ps=await mkp('b5_sup');const sec=await mkp('b5_sec');await sec.evaluate(()=>go('membres'));await sec.waitForTimeout(1500);
await ps.evaluate(()=>go('accueil'));
ok(await until(()=>ps.locator('#v105 [data-tab=egl]').count().then(c=>c===1),30000),'super : onglets Églises et Comptes disponibles');
ok(await until(async()=>/Secrétaire Nom b5_sec/.test(await ps.locator('#v105').innerText()),30000),'super : « Secrétaire Nom b5_sec · église de B5 Lemba » visible dans les connectés');
const live=await ps.locator('#v105').innerText();ok(/Chrome/.test(live)&&/Mémbres|Membres/i.test(live),'appareil et écran en cours affichés');
await ps.screenshot({path:'/tmp/dash105.png',fullPage:false});
// consulter + désactiver
await ps.click('#v105 [data-tab=egl]');ok(await until(()=>ps.locator('#v105 [data-cons="'+A+'"]').count().then(c=>c===1),60000),'onglet Églises : l\'église est listée');await ps.click('#v105 [data-cons="'+A+'"]');await ps.waitForSelector('#v105x');
ok(await until(async()=>/lecture seule/.test(await ps.locator('#v105x').innerText())),'consultation d\'église en lecture seule, sans y entrer');
await ps.click('#v105x button:has-text("Fermer")');
await ps.click('#v105 [data-act="'+A+'"]');await ps.click('#v105y');
ok(await until(()=>psql(`SELECT is_active FROM churches WHERE id=${A}`)==='f'),'église désactivée par le super');
await ps.click('#v105 [data-act="'+A+'"]');await ps.click('#v105y');
ok(await until(()=>psql(`SELECT is_active FROM churches WHERE id=${A}`)==='t'),'église réactivée');
// se connecter en tant que
await ps.click('#v105 [data-tab=cpt]');await ps.fill('#v105q','b5_sec');await ps.click('#v105s');
ok(await until(()=>ps.locator('#v105 [data-imp]').count().then(c=>c>=1)),'recherche de compte → bouton « Se connecter »');
await ps.click('#v105 [data-imp]');await ps.fill('#v105m','Test');await ps.click('#v105y');
ok(await until(async()=>(await ps.locator('#v105imp').count())===1,30000),'bandeau « Session de supervision » affiché');
ok(await ps.evaluate(()=>me.login)==='b5_sec','la session est celle du secrétaire');
await ps.screenshot({path:'/tmp/imp105.png'});
await ps.evaluate(()=>document.querySelectorAll('#v17tour').forEach(t=>t.remove()));
await ps.click('#v105back');
ok(await until(async()=>(await ps.locator('#v105imp').count())===0&&(await ps.evaluate(()=>me&&me.login).catch(()=>null))==='b5_sup',30000),'« Revenir à mon compte » : retour au super administrateur');
const all=[...pa.errs,...ps.errs,...sec.errs];ok(all.length===0,'aucune erreur JavaScript ('+all.join(' | ')+')');
await br.close();console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0)})().catch(e=>{console.log(String(e.message).split('\n').slice(0,6).join(' / '));process.exit(1)});
