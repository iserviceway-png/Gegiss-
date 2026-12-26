// V1.84 — Baptêmes avec un compte GLOBAL (super, sans église) : chaque dossier part dans SON église (plus de refus « church_id »).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';

let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:g84%'); DELETE FROM baptisms WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:g84%'); DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:g84%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'g84_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'g84_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'g84_%'; DELETE FROM users WHERE login LIKE 'g84_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'G84 fed','G84F','g84fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'G84 district','g84dist' FROM federations WHERE legacy_id='g84fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Bapt Alpha','egl:g84a' FROM districts WHERE legacy_id='g84dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Bapt Beta','egl:g84b' FROM districts WHERE legacy_id='g84dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:g84a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:g84b'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('g84_super','${hash(PW)}','Super g84',(SELECT id FROM roles WHERE code='admin'),NULL,true,false)`);
for(const m of ['bapteme','membres'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='g84_super'`);
execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT count(*) FROM baptisms WHERE church_id=${c}`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept(d.type()==='prompt'?'x':undefined));
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','g84_super');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
const ev=(f,a)=>p.evaluate(f,a);const yes=async()=>{await p.waitForTimeout(150);await ev(()=>{const e=document.querySelector('#ensYes');if(e)e.click()});await p.waitForTimeout(150)};
ok(await ev(()=>!!window.__srv.user&&window.__srv.user.super&&!window.__srv.user.eglise),'compte global (sans église) connecté');
// la page recharge : le profil doit être relu avant l'envoi
await p.reload();await p.waitForTimeout(3500);
await ev(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))};go('bapteme')});
const cand=(id,egl,nom)=>({id,egl,nom,postnom:'',prenom:'Test',sexe:'F',tel:'0833333333',eglise:egl,etape:'celebre',lecons:[],hist:[],prepa:{debut:'2026-01-01'},celeb:{date:'2026-10-11',officiant:'Past. S',lieu:'Rivière',type:'Immersion'}});
// 1. dossier de l'église Alpha → Alpha
await ev(([x])=>{db.baptCand=[x];save()},[cand('g1','Eglise Bapt Alpha','Mbuyi')]);
await ev(()=>{BP.finalize('g1')});await yes();await until(()=>cnt(A)===1);
ok(cnt(A)===1&&cnt(B)===0,'dossier de l\'église Alpha enregistré dans Alpha (compte global, après rechargement)');
// 2. dossier de l'église Beta → Beta (pas dans Alpha)
await ev(([x])=>{db.baptCand.push(x)},[cand('g2','Eglise Bapt Beta','Kabeya')]);
await ev(()=>{BP.finalize('g2')});await yes();await until(()=>cnt(B)===1);
ok(cnt(B)===1&&cnt(A)===1,'dossier de l\'église Beta enregistré dans Beta, sans doublon dans Alpha');
// 3. reprise (import) mixte : deux églises, indices de résultats corrects, sans doublon
const imp=await ev(async()=>{const mk=(id,egl,nom)=>({id,egl,nom,sexe:'M',date:'2026-09-01',pasteur:'P',lieu:'L',ref:'BAP-2026-9'+id.slice(-2)});
  const R=[mk('i01','Eglise Bapt Alpha','Un'),mk('i02','Eglise Bapt Beta','Deux'),mk('i03','Eglise Bapt Alpha','Trois')];
  const r=await GS.srvApi('baptemes','import',{records:R,dry_run:false});return{r}});
ok(imp.r&&imp.r.crees===3&&imp.r.refuses===0&&(imp.r.resultats||[]).map(x=>x.i).sort().join()==='0,1,2','import mixte : 3 créés, indices de résultats d\'origine conservés '+JSON.stringify(imp.r).slice(0,200));
ok(cnt(A)===3&&cnt(B)===2,'chaque dossier importé est dans son église (Alpha 3, Beta 2)');
const imp2=await ev(async()=>{const r=await GS.srvApi('baptemes','import',{records:[{id:'i01',egl:'Eglise Bapt Alpha',nom:'Un',sexe:'M',date:'2026-09-01',pasteur:'P',lieu:'L'}],dry_run:false});return r});
ok(cnt(A)===3&&imp2.crees===0,'rejeu de l\'import : aucun doublon');
// 4. suppression : dans la bonne église seulement
await ev(()=>{const b=db.bapteme.find(x=>x.candId==='g2');del('bapteme',b.id)});await yes();await p.waitForTimeout(400);await yes();await until(()=>cnt(B)===1);
ok(cnt(B)===1&&cnt(A)===3,'suppression du dossier Beta : seule l\'église Beta est touchée');
const msgs=await ev(()=>window.__msgs.slice());
ok(!msgs.some(m=>/church_id|Choisissez d.abord|Enregistrement refusé|Baptême.*refus/i.test(m)),'aucun message de refus '+JSON.stringify(msgs).slice(0,200));
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
// V1.86 : si le serveur refuse, l'échec n'est PLUS silencieux (message exact affiché) ; la fiche reste dans le navigateur
await p.route('**/api/baptemes.php*',r=>r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({ok:false,error:'Service temporairement indisponible (essai)'})}));
await ev(()=>{window.__msgs=[];go('bapteme')});await p.waitForTimeout(500);await ev(()=>{frm('bapteme')});await p.waitForTimeout(400);
await p.fill('#f_nom','Essai Refus Serveur');await p.fill('#f_date','2026-10-11');await p.fill('#f_pasteur','P');await p.fill('#f_eglise','Eglise Bapt Alpha');await ev(()=>{sv('bapteme')});
await until(()=>true,100);await p.waitForTimeout(3000);
const m2=await ev(()=>window.__msgs.slice());
ok(m2.some(m=>/PAS dans la base de donn/.test(m)&&/indisponible/.test(m)),'serveur en panne : message clair affiché (pas de silence) '+JSON.stringify(m2).slice(0,160));
ok(await ev(()=>db.bapteme.some(b=>b.nom==='Essai Refus Serveur')),'la fiche reste conservée dans le navigateur (rien perdu)');

await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:g84a','egl:g84b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
