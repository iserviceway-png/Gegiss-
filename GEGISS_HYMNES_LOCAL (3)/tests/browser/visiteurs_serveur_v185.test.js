// V1.85 — Visiteurs : fiches envoyées au serveur (compte global → église de la fiche ; compte rattaché → son église ; droits et cloisonnement).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:v85%'); DELETE FROM visitors WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:v85%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'v85_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'v85_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'v85_%'; DELETE FROM users WHERE login LIKE 'v85_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'V85 fed','V85F','v85fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'V85 district','v85dist' FROM federations WHERE legacy_id='v85fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Visit Alpha','egl:v85a' FROM districts WHERE legacy_id='v85dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Visit Beta','egl:v85b' FROM districts WHERE legacy_id='v85dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:v85a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:v85b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('v85_super','${hash(PW)}','Super v85',${role},NULL,true,false),('v85_alpha','${hash(PW)}','Alpha v85',${role},${A},false,false),('v85_norights','${hash(PW)}','SansDroit v85',${role},${A},false,false)`);
for(const l of ['v85_super','v85_alpha'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'visiteurs',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'visiteurs',false,false,false,false FROM users WHERE login='v85_norights'`);
execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT count(*) FROM visitors WHERE church_id=${c}`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body)=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/visiteurs.php?a='+act,{method:'POST',headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
(async()=>{
// --- API : droits et cloisonnement (sans navigateur)
const rec=(id,nom)=>({id,nom,tel:'0811',visits:['2026-10-01'],egl:'Eglise Visit Alpha'});
let r=await api('v85_norights','save',{record:rec('x1','Sans Droit')});ok(r.s===403,'compte sans droit « visiteurs » : refusé (403)');
r=await api('v85_alpha','save',{record:rec('x2','Dans Alpha')});ok(r.s===201&&cnt(A)===1,'compte rattaché : fiche créée dans SON église');
r=await api('v85_alpha','save',{record:rec('x3','Vers Beta'),church_id:B});ok(r.s===403&&cnt(B)===0,'compte rattaché demandant une autre église : refusé, rien écrit');
r=await api('v85_alpha','save',{record:{id:'bad id',nom:'Z'}});ok(r.s===422,'fiche invalide refusée (422)');
// --- navigateur : compte global
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','v85_super');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
const ev=(f,a)=>p.evaluate(f,a);const yes=async()=>{await p.waitForTimeout(150);await ev(()=>{const e=document.querySelector('#ensYes');if(e)e.click()});await p.waitForTimeout(150)};
ok(await ev(()=>!!window.__srv.user&&window.__srv.user.super&&!window.__srv.user.eglise),'compte global (sans église) connecté');
await p.reload();await p.waitForTimeout(3500);await ev(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
await ev(()=>{db.visiteurs=db.visiteurs||[];db.visiteurs.push({id:'v1',egl:'Eglise Visit Alpha',nom:'Mavungu Paul',tel:'0822',adresse:'Av 1',sexe:'M',invite:'Jean',note:'n',visits:['2026-10-04'],created:'2026-10-04',par:'t',ts:1},{id:'v2',egl:'Eglise Visit Beta',nom:'Nsimba Rose',tel:'0833',sexe:'F',visits:['2026-10-05'],created:'2026-10-05',par:'t',ts:2});save();window.__srv.vis.tick()});
await until(()=>cnt(B)===1&&cnt(A)===2);
ok(cnt(A)===2&&cnt(B)===1,'compte global : chaque fiche dans SON église (Alpha 2 dont 1 déjà créée, Beta 1)');
ok(psql(`SELECT full_name||'|'||phone||'|'||invited_by||'|'||first_visit_on FROM visitors WHERE legacy_id='v1' AND church_id=${A}`)==='Mavungu Paul|0822|Jean|2026-10-04','colonnes remplies (nom, téléphone, invité par, première visite)');
ok(/"visits": ?\["2026-10-04"\]/.test(psql(`SELECT extra FROM visitors WHERE legacy_id='v1'`)),'fiche complète conservée (extra : visites)');
// --- modification : 2e visite, sans doublon
await ev(()=>{db.visiteurs.find(x=>x.id==='v1').visits=['2026-10-04','2026-10-11'];save();window.__srv.vis.tick()});
await until(()=>/10-11/.test(psql(`SELECT extra FROM visitors WHERE legacy_id='v1'`)));
ok(/10-11/.test(psql(`SELECT extra FROM visitors WHERE legacy_id='v1'`))&&cnt(A)===2,'2e visite enregistrée sans doublon');
// --- suppression via l'écran : bonne église seulement, copie en corbeille
await ev(()=>{visDel('v2')});await yes();await until(()=>cnt(B)===0);
ok(cnt(B)===0&&cnt(A)===2,'suppression : seule l\'église Beta est touchée');
ok(+psql(`SELECT count(*) FROM data_trash WHERE entity='visiteur' AND entity_id='v2'`)===1,'copie conservée en corbeille');
ok(await ev(()=>db.visiteurs.some(x=>x.id==='v1')&&!db.visiteurs.some(x=>x.id==='v2')),'fiches locales cohérentes');
const msgs=await ev(()=>window.__msgs.slice());
ok(!msgs.some(m=>/Visiteurs :|church_id|Enregistrement refusé/i.test(m)),'aucun message de refus '+JSON.stringify(msgs).slice(0,200));
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:v85a','egl:v85b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
