// V1.68 (étape 3, R4) — navigateur réel : un élément refusé par le serveur n'est PAS marqué « envoyé ».
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_requests WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b68A'); DELETE FROM member_access WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b68A');
 DELETE FROM data_trash WHERE entity='membres'; DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b68A');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b68_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b68_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b68_%'; DELETE FROM users WHERE login LIKE 'b68_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B68 fed','B68F','b68fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B68 district','b68dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B68','b68A' FROM districts WHERE legacy_id='b68dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b68A'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b68_admin','${hash(PW)}','Admin B68',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
execSync('rm -rf /tmp/gegiss_rl');


(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','b68_admin');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
ok(await p.evaluate(()=>!!me),'connexion serveur');
const other=+psql(`SELECT id FROM churches WHERE id<>${A} ORDER BY id LIMIT 1`);
psql(`DELETE FROM relay_items WHERE id IN ('r4sq','r4ok')`);
psql(`INSERT INTO relay_items (k,id,u,srv,a,b,del,body,owner_church_id) VALUES ('besoins','r4sq',5,5,'autre eglise','',0,'{"id":"r4sq","t":"AUTRE"}',${other})`);
const egl=await p.evaluate(()=>me.eglise||db.eg.nom);
await p.evaluate(e=>{db.besoins=db.besoins||[];const u=Date.now();db.besoins.push({id:'r4sq',egl:e,t:'MIEN',u},{id:'r4ok',egl:e,t:'OK',u});save()},egl);
await p.waitForTimeout(1500);await p.evaluate(()=>GS.now());await p.waitForTimeout(2500);
const st=await p.evaluate(()=>({items:db.besoins.filter(x=>/^r4/.test(x.id)).map(x=>({id:x.id,su:x._su||0,rej:x._rej||0,u:x.u}))}));
const sq=st.items.find(x=>x.id==='r4sq'),okk=st.items.find(x=>x.id==='r4ok');
ok(psql(`SELECT count(*) FROM relay_items WHERE id='r4ok' AND owner_church_id=${A}`)==='1'&&okk.su===okk.u,'élément accepté : marqué envoyé');
ok(psql(`SELECT body FROM relay_items WHERE id='r4sq'`).includes('AUTRE'),"élément refusé : la ligne de l'autre église est intacte");
ok(sq.su!==sq.u&&sq.rej===sq.u,'élément refusé : PAS marqué envoyé, marqué « refusé »');
await p.evaluate(()=>GS.now());await p.waitForTimeout(2000);
ok(await p.evaluate(()=>GS.status().pend)===0,"pas de renvoi en boucle : plus rien en attente d'envoi");
await p.evaluate(()=>{const x=db.besoins.find(x=>x.id==='r4sq');x.t='MODIFIE';save()});
ok(errs.length===0,'aucune erreur JavaScript'+(errs.length?' : '+errs[0]:''));
psql(`DELETE FROM relay_items WHERE id IN ('r4sq','r4ok')`);
await br.close();console.log(`\n${n-fail}/${n} réussis`);process.exit(fail?1:0)})();