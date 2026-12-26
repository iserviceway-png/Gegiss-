// V1.102 — Administration reliée au serveur (navigateur, mode serveur réel) : Matrice, Utilisateurs, Rôles, Églises, Journal du serveur.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'a1102_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'a1102_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'a1102_%'; DELETE FROM users WHERE login LIKE 'a1102_%'; DELETE FROM login_attempts WHERE login LIKE 'a1102_%';
 DELETE FROM users WHERE role_id IN (SELECT id FROM roles WHERE code='a1102role'); DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE code='a1102role'); DELETE FROM roles WHERE code='a1102role';
 DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:a1102%'); DELETE FROM churches WHERE legacy_id LIKE 'egl:a1102%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'A1102 fed','A1102F','a1102fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'A1102 district','a1102dist' FROM federations WHERE legacy_id='a1102fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise A1102 Alpha','egl:a1102alpha' FROM districts WHERE legacy_id='a1102dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:a1102alpha'`);
const mku=(login,role,ch,sup)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('${login}','${hash(PW)}','${login}',(SELECT id FROM roles WHERE code='${role}'),${ch},${sup},false)`);
mku('a1102_sup','admin',A,true);mku('a1102_emp','secretaire',A,false);mku('a1102_adm','admin',A,false);
execSync('rm -rf /tmp/gegiss_rl');
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const rg=(l,m)=>psql(`SELECT can_view::int::text||can_add::int::text||can_edit::int::text||can_delete::int::text FROM user_module_rights WHERE module='${m}' AND user_id=(SELECT id FROM users WHERE login='${l}')`);
(async()=>{
const br=await chromium.launch();
const mk=async(login,sup)=>{const c=await br.newContext();const p=await c.newPage();p.on('dialog',d=>d.accept());const errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg',login);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(3500);if(sup)await p.evaluate(()=>{me.sup=true});return p};
const p=await mk('a1102_sup',true);
ok(await p.evaluate(()=>typeof window.__srvUser==='function'&&!!window.__srvUser()),'connecté en mode serveur (superadmin)');
// ---- A1 Matrice
await p.evaluate(()=>{db.users.push({id:'u_a1102e',nom:'Emp A1102',login:'a1102_emp',role:'secretaire',eglise:'Eglise A1102 Alpha',perms:['accueil'],actions:{}});db.users.push({id:'u_a1102n',nom:'Sans serveur',login:'a1102_absent',role:'secretaire',eglise:'Eglise A1102 Alpha',perms:['accueil'],actions:{}});window.__v50mu='u_a1102e'});
await p.evaluate(()=>{go('matrix')});await p.waitForTimeout(500);
await p.evaluate(()=>v50MxSet('membres','view',true));
ok(await until(()=>rg('a1102_emp','membres')==='1000'),'Matrice : « voir » coché → enregistré sur le serveur (1000)');
await p.evaluate(()=>v50MxSet('membres','edit',true));
ok(await until(()=>rg('a1102_emp','membres')==='1010'),'Matrice : « modifier » ajouté → serveur 1010 (voir activé automatiquement)');
ok(rg('a1102_emp','finance')==='0000','Matrice : un module sans droit est enregistré « refusé » (0000), pas laissé au hasard');
await p.evaluate(()=>v50MxSet('membres','view',false));
ok(await until(()=>rg('a1102_emp','membres')==='0000'),'Matrice : retirer « voir » retire tout sur le serveur');
await p.evaluate(()=>{window.__v50mu='u_a1102n';v50MxSet('membres','view',true)});
ok(await until(()=>/n.existe pas encore sur le serveur/.test((window.__admSrv||{}).err||'')===false&&false)||await p.evaluate(()=>new Promise(r=>setTimeout(()=>r(/existe pas encore sur le serveur/.test((window.__admSrv||{}).err||'')),2500))),'Matrice : compte absent du serveur → message clair, rien n\'est inventé');
ok(psql(`SELECT count(*) FROM users WHERE login='a1102_absent'`)==='0','aucun compte créé en silence');
// ---- A2 Utilisateurs (création puis blocage)
await p.evaluate(()=>{frmU()});await p.waitForTimeout(400);
await p.fill('#f_nom','Nouveau A1102');await p.fill('#f_login','a1102_new');await p.selectOption('#f_role','secretaire');await p.fill('#f_eglise','Eglise A1102 Alpha');await p.fill('#f_pw','Nouveau#Test2026');
await p.evaluate(()=>svU());
ok(await until(()=>psql(`SELECT r.code||'|'||u.church_id FROM users u JOIN roles r ON r.id=u.role_id WHERE u.login='a1102_new'`)==='secretaire|'+A),'Utilisateurs : nouveau compte créé aussi sur le serveur (rôle + église)');
const lr=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:'a1102_new',password:'Nouveau#Test2026'})})).json();
ok(!!lr.token||lr.user&&lr.user.must_change_pw!==undefined,'le mot de passe saisi est celui du compte serveur (connexion possible)');
const uid=await p.evaluate(()=>db.users.find(u=>u.login==='a1102_new').id);
await p.evaluate(id=>{frmU(id)},uid);await p.waitForTimeout(400);await p.evaluate(()=>{document.getElementById('f_bl').checked=true});await p.evaluate(id=>svU(id),uid);
ok(await until(()=>psql(`SELECT is_active FROM users WHERE login='a1102_new'`)==='f'),'Utilisateurs : blocage local → compte serveur désactivé');
// ---- A3 Rôles
await p.evaluate(()=>{frmRole()});await p.waitForTimeout(300);
await p.fill('#f_key','a1102role');await p.fill('#f_label','Role A1102');await p.evaluate(()=>{document.querySelectorAll('.rp').forEach((x,i)=>{x.checked=(x.value==='membres'||x.value==='accueil')})});
await p.evaluate(()=>svRole());
ok(await until(()=>psql(`SELECT label FROM roles WHERE code='a1102role'`)==='Role A1102'),'Rôles : rôle personnalisé enregistré sur le serveur par le superadmin');
ok(psql(`SELECT string_agg(p.code,',' ORDER BY p.code) FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id JOIN roles r ON r.id=rp.role_id WHERE r.code='a1102role'`)==='accueil.view,membres.view','Rôles : modules cochés = droit « voir » sur le serveur');
await p.evaluate(()=>{delRole('a1102role')});await p.waitForSelector('#ensYes',{timeout:5000});await p.click('#ensYes');
ok(await until(()=>psql(`SELECT count(*) FROM roles WHERE code='a1102role'`)==='0'),'Rôles : suppression locale → retiré du serveur');
// ---- B Églises
await p.evaluate(()=>{go('eglises')});await p.waitForTimeout(500);
ok(await p.evaluate(()=>/Envoyer les églises au serveur/.test(document.getElementById('main').innerHTML)),'Églises : carte « Envoyer les églises au serveur » visible au superadmin');
await p.evaluate(()=>{frmEg2()});await p.waitForTimeout(300);
await p.fill('#f_nom','Eglise A1102 Gamma');await p.fill('#f_ville','Kinshasa');await p.evaluate(()=>svEgl());
ok(await until(()=>psql(`SELECT ville FROM churches WHERE legacy_id='egl:egliseA1102gamma'`.replace('egliseA','egliseA').toLowerCase().replace("egl:","egl:"))==='Kinshasa'||psql(`SELECT ville FROM churches WHERE nom='Eglise A1102 Gamma'`)==='Kinshasa'),'Églises : nouvelle église enregistrée sur le serveur');
await p.evaluate(()=>{go('eglises')});await p.waitForTimeout(400);await p.evaluate(()=>admSrvEglises());
ok(await until(()=>p.evaluate(()=>/église\(s\) créée/.test((document.getElementById('admEgOut')||{}).textContent||''))),'Églises : « Envoyer au serveur » répond (idempotent)');
ok(psql(`SELECT count(*) FROM churches WHERE nom='Eglise A1102 Gamma'`)==='1','aucun doublon après envoi répété');
// ---- C Journal du serveur
await p.evaluate(()=>{go('audit')});await p.waitForTimeout(500);
ok(await p.evaluate(()=>!!document.getElementById('admAudCard')),'Journal : carte « Journal du serveur » présente');
await p.evaluate(()=>{document.getElementById('admAf_action').value='church_created'});await p.evaluate(()=>admAudLoad(0));
ok(await until(()=>p.evaluate(()=>/church_created/.test((document.getElementById('admAudOut')||{}).innerHTML||''))),'Journal : les actions serveur s\'affichent (église créée)');
ok(await p.evaluate(()=>!/<script/i.test(document.getElementById('admAudOut').innerHTML)),'Journal : contenu échappé');
ok((await p.evaluate(()=>window.__srvUser().super===true||window.__srvUser().is_super===true)),'session serveur superadmin');
// ---- non-superadmin
const q=await mk('a1102_adm',false);
await q.evaluate(()=>{go('eglises')});await q.waitForTimeout(500);
ok(await q.evaluate(()=>!/Envoyer les églises au serveur/.test(document.getElementById('main').innerHTML)),'Admin d\'église : pas de bouton d\'envoi des églises (réservé superadmin)');
await q.evaluate(()=>{go('audit')});await q.waitForTimeout(400);
ok(p.errs.length===0&&q.errs.length===0,'aucune erreur JavaScript ('+[...p.errs,...q.errs].join(' | ')+')');
await br.close();
console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0);
})().catch(e=>{console.log(e.stack);process.exit(1)});
