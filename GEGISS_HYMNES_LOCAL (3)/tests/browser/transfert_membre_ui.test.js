// V1.75 — Transfert de membre côté navigateur (mode serveur) : double clic, actualisation, échec puis nouvelle tentative.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_transfers WHERE full_name LIKE 'B75 %'; DELETE FROM members WHERE legacy_id LIKE 'b75%';
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b75_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b75_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b75_%'; DELETE FROM users WHERE login LIKE 'b75_%'; DELETE FROM login_attempts WHERE login LIKE 'b75_%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B75 fed','B75F','b75fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B75 district','b75dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B75 A','egl:egliseb75a' FROM districts WHERE legacy_id='b75dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B75 B','egl:egliseb75b' FROM districts WHERE legacy_id='b75dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:egliseb75a'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b75_admin','${hash(PW)}','Admin B75',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'membres',true,true,true,true FROM users WHERE login='b75_admin'`);
execSync('rm -rf /tmp/gegiss_rl');
const cnt=m=>+psql(`SELECT COUNT(*) FROM member_transfers WHERE member_id=(SELECT id FROM members WHERE legacy_id='${m}' AND church_id=${A})`);
(async()=>{
const br=await chromium.launch();const ctx=await br.newContext();const pg=await ctx.newPage();const errs=[],dlg=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{dlg.push(d.message());d.accept()});
await ctx.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
const W=ms=>pg.waitForTimeout(ms);
const hook=()=>pg.evaluate(()=>{window.__al=window.__al||[];window.alert=m=>window.__al.push(String(m));window.ensAsk=async()=>true});
const doLogin=async()=>{await pg.goto(URL_);await W(900);await pg.evaluate(()=>loginUI());await pg.fill('#lg','b75_admin');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await W(2500);await hook()};
await doLogin();
ok(await pg.evaluate(()=>!!me),'connexion serveur ouverte');
await pg.evaluate(()=>{db.membres.push({id:'b75m1',egl:me.eglise||'',nom:'B75 Alpha',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:Date.now()},{id:'b75m2',egl:me.eglise||'',nom:'B75 Beta',sexe:'F',statut:'Membre',categorie:'Femmes',date:'2026-01-01',par:me.nom,ts:Date.now()});save()});await W(1500);
ok(psql(`SELECT count(*) FROM members WHERE legacy_id IN ('b75m1','b75m2')`)==='2','2 membres de test synchronisés sur le serveur');
const mkDoc=(id,mb,dest)=>pg.evaluate(([id,mb,dest])=>{db.docs.push({id,ref:'DOC-'+id,egl:curEgl(),type:'Lettre de transfert',sens:'Sortant',objet:'Transfert '+mb,contenu:'x',mb,destE:dest,att:['p'],date:today(),st:'Validé',approved:true,sec:me.nom,mode:'Directe',approvalRequired:true,h:[],trf:{mid:db.membres.find(x=>x.nom===mb).id,mb,dest}});save()},[id,mb,dest]);
await pg.evaluate(()=>{window.__al=[]});
// 1. double clic (5 appels immédiats)
await mkDoc('d75a','B75 Alpha','Eglise B75 B');
await pg.evaluate(()=>{for(let i=0;i<5;i++)trfActivate(db.docs.find(x=>x.id==='d75a'))});await W(6000);
ok(cnt('b75m1')===1,'5 appels immédiats → 1 seul transfert en base ('+cnt('b75m1')+')');
ok(await pg.evaluate(()=>db.docs.find(d=>d.id==='d75a').st)==='Archivé','document archivé une seule fois');
ok((await pg.evaluate(()=>window.__al)).filter(m=>/Transfert terminé/.test(m)).length===1,'une seule confirmation « Transfert terminé »');
ok(psql(`SELECT status FROM members WHERE legacy_id='b75m1' AND church_id=${A}`)==='Transféré','membre « Transféré » côté serveur');
// 2. répétition après archivage
await pg.evaluate(()=>{window.__al=[]});await pg.evaluate(()=>trfActivate(db.docs.find(x=>x.id==='d75a')));await W(1200);
ok(cnt('b75m1')===1&&!(await pg.evaluate(()=>window.__al)).some(m=>/NON exécuté|non confirmé/.test(m)),'nouvelle tentative après archivage : aucun transfert, aucune alerte d\'erreur');
// 3. actualisation de la page puis nouvelle tentative
await doLogin();
await pg.evaluate(()=>{const d=db.docs.find(x=>x.id==='d75a');if(d){d.st='Validé';d.archive=null;if(d.trf)d.trf.activatedAt=0}save()});
await pg.evaluate(()=>{window.__al=[]});await pg.evaluate(()=>trfActivate(db.docs.find(x=>x.id==='d75a')));await W(2500);
ok(cnt('b75m1')===1&&(await pg.evaluate(()=>window.__al)).some(m=>/déjà été exécuté|aucun doublon/.test(m)),'après actualisation + document rouvert : le serveur répond « rejeu », toujours 1 transfert');
// 4. échec réel (église inconnue) puis nouvelle tentative contrôlée
await mkDoc('d75b','B75 Beta','Église inexistante B75');
await pg.evaluate(()=>{window.__al=[]});await pg.evaluate(()=>trfActivate(db.docs.find(x=>x.id==='d75b')));await W(2000);
ok(cnt('b75m2')===0&&await pg.evaluate(()=>db.docs.find(d=>d.id==='d75b').st)==='Validé'&&(await pg.evaluate(()=>window.__al)).some(m=>/NON exécuté/.test(m)),'échec : message clair, document non archivé, rien en base');
ok(await pg.evaluate(()=>db.membres.find(m=>m.id==='b75m2').statut)==='Membre','membre inchangé localement après échec');
await pg.evaluate(()=>{const x=db.docs.find(d=>d.id==='d75b');x.destE='Eglise B75 B';x.trf.dest='Eglise B75 B';save()});
await pg.evaluate(()=>{window.__al=[]});await pg.evaluate(()=>{trfActivate(db.docs.find(x=>x.id==='d75b'));trfActivate(db.docs.find(x=>x.id==='d75b'))});await W(2500);
ok(cnt('b75m2')===1&&await pg.evaluate(()=>db.docs.find(d=>d.id==='d75b').st)==='Archivé','nouvelle tentative contrôlée : exécutée une seule fois');
ok(!errs.some(e=>/recursion|call stack/i.test(e)),'aucune récursion / erreur JS ('+errs.length+')');
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
