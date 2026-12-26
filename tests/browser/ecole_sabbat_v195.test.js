// V1.95 — École du Sabbat : classes, visiteurs et suivi quotidien enregistrés sur le serveur (magasin de données), relus sur un autre appareil.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:e95%'); DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:e95%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'e95_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'e95_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'e95_%'; DELETE FROM users WHERE login LIKE 'e95_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'E95 fed','E95F','e95fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'E95 district','e95dist' FROM federations WHERE legacy_id='e95fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise E95 Alpha','egl:e95a' FROM districts WHERE legacy_id='e95dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise E95 Beta','egl:e95b' FROM districts WHERE legacy_id='e95dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:e95a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:e95b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('e95_alpha','${hash(PW)}','Alpha e95',${role},${A},false,false),('e95_beta','${hash(PW)}','Beta e95',${role},${B},false,false),('e95_norights','${hash(PW)}','SansDroit e95',${role},${A},false,false),('e95_lect','${hash(PW)}','Lecteur e95',${role},${A},false,false)`);
for(const l of ['e95_alpha','e95_beta'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',false,false,false,false FROM users WHERE login='e95_norights'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',true,false,false,false FROM users WHERE login='e95_lect'`);
execSync('rm -rf /tmp/gegiss_rl');
const until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body,method='POST')=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/donnees.php?a='+act,method==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token}}:{method,headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
const cnt=(c,coll)=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${c} AND coll='${coll}'`);
(async()=>{
// ── serveur : droits et cloisonnement
let r=await api('e95_alpha','save',{coll:'ecoClasses',record:{id:'c1',nom:'Adultes'}});ok(r.s===201,'serveur : classe enregistrée (201)');
r=await api('e95_norights','save',{coll:'ecoClasses',record:{id:'c2',nom:'X'}});ok(r.s===403&&cnt(A,'ecoClasses')===1,'serveur : compte sans droit « ecole » refusé (403)');
r=await api('e95_lect','save',{coll:'ecoVisiteurs',record:{id:'v0',nom:'X'}});ok(r.s===403,'serveur : lecteur sans droit d\'ajout refusé (403)');
r=await api('e95_beta','list_all',null,'GET');ok(r.s===200&&!(r.j.enregistrements||[]).some(e=>e.coll==='ecoClasses'),'serveur : l\'église Beta ne voit pas les classes d\'Alpha');
r=await api('e95_lect','list_all',null,'GET');ok((r.j.enregistrements||[]).some(e=>e.coll==='ecoClasses'),'serveur : lecteur voit les classes de son église');
// ── navigateur : appareil 1
const br=await chromium.launch();
const mk=async(login)=>{const c=await br.newContext();const p=await c.newPage();p.on('dialog',d=>d.accept());
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg',login);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(3000);return p};
const p1=await mk('e95_alpha');
await p1.evaluate(()=>{const E='Eglise E95 Alpha';db.ecole=db.ecole||{};['classes','contributions','visiteurs','rapportsClasses','transferts'].forEach(k=>{if(!Array.isArray(db.ecole[k]))db.ecole[k]=[]});
 db.ecole.classes.push({id:'cl95',egl:E,nom:'Jeunes e95',secretaire:'x',memberIds:[],ts:Date.now()});
 db.ecole.visiteurs.push({id:'vi95',egl:E,nom:'Visiteur e95',classId:'cl95',date:today(),lesson:'L1',participant:true,obs:'',ts:Date.now()});
 db.ecole.rapportsClasses.push({id:'ra95',egl:E,classId:'cl95',date:today(),etude:5,vetements:1,livres:2,aides:0,heures:'09:00',participants:12,dev:'USD',offrande:3,priere:'',par:'t',ts:Date.now()});save()});
ok(await until(()=>cnt(A,'ecoClasses')===2&&cnt(A,'ecoVisiteurs')===1&&cnt(A,'ecoRapports')===1),'navigateur : classe, visiteur et suivi quotidien enregistrés sur le serveur');
ok(psql(`SELECT data->>'nom' FROM app_records WHERE church_id=${A} AND coll='ecoClasses' AND rid='cl95'`)==='Jeunes e95','contenu de la classe conservé');
// modification
await p1.evaluate(()=>{db.ecole.classes.find(c=>c.id==='cl95').nom='Jeunes e95 modifiée';save()});
ok(await until(()=>psql(`SELECT data->>'nom' FROM app_records WHERE church_id=${A} AND coll='ecoClasses' AND rid='cl95'`)==='Jeunes e95 modifiée')&&cnt(A,'ecoClasses')===2,'modification enregistrée, sans doublon');
// ── appareil 2 (navigateur vierge) : tout revient
const p2=await mk('e95_alpha');
ok(await until(async()=>true)&&(await (async()=>{for(let i=0;i<40;i++){const v=await p2.evaluate(()=>({c:(db.ecole.classes||[]).some(x=>x.id==='cl95'&&x.nom==='Jeunes e95 modifiée'),v:(db.ecole.visiteurs||[]).some(x=>x.id==='vi95'),r:(db.ecole.rapportsClasses||[]).some(x=>x.id==='ra95')}));if(v.c&&v.v&&v.r)return true;await p2.waitForTimeout(1000)}return false})()),'autre appareil vierge : classe, visiteur et suivi retrouvés');
// ── suppression
await p1.evaluate(()=>{db.ecole.rapportsClasses=db.ecole.rapportsClasses.filter(x=>x.id!=='ra95');save()});
ok(await until(()=>cnt(A,'ecoRapports')===0),'suppression d\'un suivi quotidien : retirée du serveur');
ok(+psql(`SELECT count(*) FROM data_trash WHERE church_id=${A} AND entity='donnees:ecoRapports'`)>=1,'copie conservée en corbeille serveur');
// ── Beta ne reçoit rien d'Alpha
const p3=await mk('e95_beta');await p3.waitForTimeout(6000);
ok(await p3.evaluate(()=>!(db.ecole.classes||[]).some(x=>x.id==='cl95')),'église Beta : aucune classe d\'Alpha reçue');
// ── cotisations/transferts toujours côté trésorerie (non doublés dans le magasin)
ok(cnt(A,'ecoContributions')===0&&cnt(A,'ecoTransferts')===0,'argent : non dupliqué dans le magasin de données');
clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
