// V1.68 (étape 3, R5) — navigateur réel : écran « Éléments en attente » du Super Administrateur.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_requests WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A'); DELETE FROM member_access WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A');
 DELETE FROM data_trash WHERE entity='membres'; DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b69_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b69_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b69_%'; DELETE FROM users WHERE login LIKE 'b69_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B69 fed','B69F','b69fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B69 district','b69dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B69','b69A' FROM districts WHERE legacy_id='b69dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b69A'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b69_admin','${hash(PW)}','Admin B69',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
execSync('rm -rf /tmp/gegiss_rl');

psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('b69_super','${hash(PW)}','Super B69',(SELECT id FROM roles WHERE code='admin'),${A},true,false)`);

(async()=>{
const br=await chromium.launch();
const mkp=async(login)=>{const c=await br.newContext();const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.dialogs=[];p.on('dialog',d=>{p.dialogs.push(d.type()+':'+d.message().slice(0,60));d.accept()});
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg',login);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);return p};
psql(`DELETE FROM relay_items WHERE id LIKE 'b69h%'`);
psql(`INSERT INTO relay_items (k,id,u,srv,a,b,body) VALUES ('chat','b69h1',1,1,'Eglise B69','','{"id":"b69h1","t":"<img src=x onerror=window.__xss=1>"}'),('chat','b69h2',2,2,'eglise inconnue','','{"id":"b69h2","t":"deux"}')`);
const ps=await mkp('b69_super');
ok(await ps.evaluate(()=>!!document.getElementById('srvHeldBtn')),'le Super Administrateur voit le lien « En attente »');
await ps.evaluate(()=>document.getElementById('srvHeldBtn').click());await ps.waitForSelector('#srvHeldW table',{timeout:10000});
const txt=await ps.evaluate(()=>document.getElementById('srvHeldW').innerText);
console.log('TXT',JSON.stringify(txt.split('\n').filter(l=>/chat/.test(l))));ok(/chat/.test(txt)&&/eglise inconnue/i.test(txt),'la liste affiche les éléments en attente');
ok(await ps.evaluate(()=>window.__xss!==1&&!document.querySelector('#srvHeldW img')),'contenu affiché échappé (aucune injection HTML)');
ok(await ps.evaluate(()=>[...document.querySelectorAll('#srvHeldW a[data-p]')].length>=1),'une proposition est affichée pour l\'élément dont l\'église est connue');
// rattache h1 (proposition) 
await ps.evaluate(()=>{document.querySelector('#srvHeldW a[data-p]').click();const tr=[...document.querySelectorAll('#srvHeldW tr')].find(t=>t.innerText.includes('b69h1')||t.innerText.includes('Eglise B69'));tr.querySelector('input').checked=true;document.getElementById('shGo').click()});
await ps.waitForTimeout(2500);
ok(psql(`SELECT owner_church_id FROM relay_items WHERE id='b69h1'`)===String(A),'rattachement par l\'écran : propriétaire = église choisie');
ok(psql(`SELECT owner_church_id FROM relay_items WHERE id='b69h2'`)==='','l\'autre élément reste en attente');
ok(ps.dialogs.some(d=>/^confirm:Rattacher/.test(d)),'confirmation demandée avant rattachement');
ok(+psql(`SELECT count(*) FROM audit_logs WHERE action='relay_item_adopted' AND entity_id='chat/b69h1'`)>=1,'rattachement journalisé');
// non super
const pa=await mkp('b69_admin');
ok(await pa.evaluate(()=>!document.getElementById('srvHeldBtn')),'un administrateur d\'église ne voit pas le lien');
ok(psql(`SELECT count(*) FROM relay_items WHERE id LIKE 'b69h%'`)==='2','aucune ligne supprimée');
ok(ps.errs.length===0&&pa.errs.length===0,'aucune erreur JavaScript');
psql(`DELETE FROM relay_items WHERE id LIKE 'b69h%'`);
await br.close();console.log(`\n${n-fail}/${n} réussis`);process.exit(fail?1:0)})();