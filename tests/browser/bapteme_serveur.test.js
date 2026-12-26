// V1.69 — Module Baptême en mode serveur : envoi des dossiers, lien avec le membre côté serveur, reprise sans doublon, échec réseau.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_requests WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A'); DELETE FROM member_access WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A');
 DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A'); DELETE FROM baptisms WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A'); DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b69A');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b69_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b69_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b69_%'; DELETE FROM users WHERE login LIKE 'b69_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B69 fed','B69F','b69fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B69 district','b69dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B69','b69A' FROM districts WHERE legacy_id='b69dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b69A'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b69_admin','${hash(PW)}','Admin B69',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
for(const m of ['bapteme','membres'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='b69_admin'`);
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept(d.type()==='prompt'?'x':undefined));
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','b69_admin');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
const ev=(f,a)=>p.evaluate(f,a);const yes=async()=>{await p.waitForTimeout(150);await ev(()=>{const e=document.querySelector('#ensYes');if(e)e.click()});await p.waitForTimeout(150)};
ok(await ev(()=>!!me&&!!window.__srvMode&&__srvMode()),'connexion en mode serveur');
await ev(()=>{go('bapteme')});
const cnt=()=>+psql(`SELECT count(*) FROM baptisms WHERE church_id=${A}`);
// 1. dossier définitif → serveur
await ev(()=>{db.baptCand=[{id:'sc1',egl:curEgl(),nom:'Mbuyi',postnom:'Kasongo',prenom:'Ruth',sexe:'F',tel:'0833333333',eglise:curEgl(),etape:'celebre',lecons:[],hist:[],prepa:{debut:'2026-01-01'},celeb:{date:'2026-10-11',officiant:'Past. S',lieu:'Rivière',type:'Immersion'}}];save()});
await ev(()=>{BP.finalize('sc1')});await yes();await p.waitForTimeout(2500);
ok(cnt()===1&&psql(`SELECT full_name||'|'||officiant||'|'||place||'|'||baptism_type FROM baptisms WHERE church_id=${A}`)==='Mbuyi Kasongo Ruth|Past. S|Rivière|Immersion','dossier définitif envoyé au serveur (colonnes remplies, église imposée)');
ok(/^BAP-2026-\d{3}$/.test(psql(`SELECT reference FROM baptisms WHERE church_id=${A}`)),'référence enregistrée côté serveur');
// 2. intégration nouveau membre → lien serveur
const bid=await ev(()=>db.bapteme.find(b=>b.candId==='sc1').id);
await ev(([id])=>{BP.integrate(id)},[bid]);await p.waitForTimeout(250);await ev(()=>document.querySelector('#bp_ok').click());await p.waitForTimeout(6500);
const mid=await ev(([id])=>db.bapteme.find(b=>b.id===id).membreId,[bid]);
ok(psql(`SELECT count(*) FROM members WHERE church_id=${A} AND full_name='Mbuyi Kasongo Ruth'`)==='1','un seul membre créé côté serveur');
ok(psql(`SELECT m.legacy_id FROM baptisms b JOIN members m ON m.id=b.member_id WHERE b.church_id=${A} AND b.reference IS NOT NULL`)===mid,'dossier serveur lié au membre par une vraie relation (member_id) — '+mid);
// 3. rattachement à un membre existant côté serveur
await ev(()=>{db.membres.push({id:'srvm1',egl:curEgl(),nom:'Jean Ilunga',sexe:'M',tel:'0844444444',statut:'Membre',date:'2012-01-01',categorie:'Hommes'});db.baptCand.push({id:'sc2',egl:curEgl(),nom:'Ilunga',postnom:'',prenom:'Jean',sexe:'M',eglise:curEgl(),etape:'celebre',lecons:[],hist:[],prepa:{debut:'2026-01-01'},celeb:{date:'2026-10-12',officiant:'Past. S',lieu:'Rivière'}});save()});
await p.waitForTimeout(5000);
await ev(()=>{BP.finalize('sc2')});await yes();await p.waitForTimeout(2000);
const b2=await ev(()=>db.bapteme.find(b=>b.candId==='sc2').id);
const mCount=psql(`SELECT count(*) FROM members WHERE church_id=${A}`);
await ev(([id])=>{BP.integrate(id)},[b2]);await p.waitForTimeout(250);await ev(()=>{document.querySelector('input[value="m:srvm1"]').checked=true;document.querySelector('#bp_ok').click()});await p.waitForTimeout(6500);
ok(psql(`SELECT count(*) FROM members WHERE church_id=${A}`)===mCount,'rattachement : aucun membre supplémentaire côté serveur');
ok(psql(`SELECT m.legacy_id FROM baptisms b JOIN members m ON m.id=b.member_id WHERE b.church_id=${A} AND b.legacy_id='${b2}'`)==='srvm1','dossier lié à la fiche existante (srvm1)');
ok(psql(`SELECT phone||'|'||status FROM members WHERE church_id=${A} AND legacy_id='srvm1'`)==='0844444444|Membre','fiche membre existante : téléphone et statut inchangés côté serveur');
// 4. échec réseau puis reprise
await ev(()=>{db.baptCand.push({id:'sc3',egl:curEgl(),nom:'Nsimba',postnom:'',prenom:'Paul',sexe:'M',eglise:curEgl(),etape:'celebre',lecons:[],hist:[],prepa:{debut:'2026-01-01'},celeb:{date:'2026-10-13',officiant:'Past. S',lieu:'Rivière'}});save()});
const before=cnt();await c.setOffline(true);
await ev(()=>{BP.finalize('sc3')});await yes();await p.waitForTimeout(1500);
const b3=await ev(()=>db.bapteme.find(b=>b.candId==='sc3'));
ok(!!b3&&cnt()===before&&!!b3.srvErr,'échec réseau : dossier conservé localement, erreur signalée, rien perdu');
await c.setOffline(false);await ev(([id])=>{BP.push(id)},[b3.id]);await p.waitForTimeout(2500);await ev(()=>{const m=window.__msgs;});
ok(cnt()===before+1,'après retour du réseau : dossier envoyé');
await ev(([id])=>{BP.push(id)},[b3.id]);await p.waitForTimeout(1200);await ev(([id])=>{BP.push(id)},[b3.id]);await p.waitForTimeout(1200);
ok(cnt()===before+1,'envois répétés : aucun doublon (idempotent)');
// 5. reprise des dossiers déjà saisis
await ev(()=>{db.bapteme.push({id:'old1',egl:curEgl(),nom:'Ancien Un',date:'2015-05-05',pasteur:'P',eglise:curEgl(),actif:'Oui'},{id:'old2',egl:curEgl(),nom:'Ancien Deux',date:'2016-06-06',pasteur:'P',eglise:curEgl(),actif:'Oui'});save();BP.go('srv')});
const c0=cnt();await ev(()=>{BP.srvImport(true)});await p.waitForTimeout(1500);ok(cnt()===c0,'vérification à blanc : rien n\'est écrit');
await ev(()=>{BP.srvImport(false)});await yes();await p.waitForTimeout(2500);const c1=cnt();ok(c1===c0+2,'reprise : les 2 anciens dossiers sont copiés ('+c0+' → '+c1+')');
await ev(()=>{BP.srvImport(false)});await yes();await p.waitForTimeout(2500);ok(cnt()===c1,'reprise rejouée : aucun doublon');
ok(await ev(()=>db.bapteme.filter(b=>b.id==='old1'||b.id==='old2').every(b=>!b.membreId&&!b.ref)),'les anciens dossiers locaux ne sont pas modifiés par la reprise (copie seulement)');
// 6. suppression : membre conservé
const mc=psql(`SELECT count(*) FROM members WHERE church_id=${A}`);
await ev(()=>{del('bapteme','old1')});await yes();await p.waitForTimeout(2500);
ok(psql(`SELECT count(*) FROM baptisms WHERE church_id=${A} AND legacy_id='old1'`)==='0'&&psql(`SELECT count(*) FROM data_trash WHERE church_id=${A} AND entity_id='old1'`)==='1','suppression : dossier retiré du serveur, copie en corbeille');
ok(psql(`SELECT count(*) FROM members WHERE church_id=${A}`)===mc,'suppression : aucun membre supprimé');
ok(errs.length===0,'aucune erreur JavaScript'+(errs.length?' : '+errs[0]:''));
await br.close();console.log(`\n${n-fail}/${n} réussis`);process.exit(fail?1:0)})();
