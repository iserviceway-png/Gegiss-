// V1.92 — Verrouillage financier côté serveur au serveur (compte global → église de l'écriture ; compte rattaché → son église ; droits entrées/sorties distincts ; montants exacts).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM department_finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM development_activities WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM development_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM sabbath_contributions WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM sabbath_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM finance_openings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM finance_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM fiscal_closings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM treasury_archives WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%'); DELETE FROM finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'l92_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'l92_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'l92_%'; DELETE FROM users WHERE login LIKE 'l92_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'L92 fed','L92F','l92fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'L92 district','l92dist' FROM federations WHERE legacy_id='l92fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Alpha','egl:l92a' FROM districts WHERE legacy_id='l92dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Beta','egl:l92b' FROM districts WHERE legacy_id='l92dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:l92a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:l92b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('l92_super','${hash(PW)}','Super l92',${role},NULL,true,false),('l92_alpha','${hash(PW)}','Alpha l92',${role},${A},false,false),('l92_norights','${hash(PW)}','SansDroit l92',${role},${A},false,false)`);
for(const l of ['l92_super','l92_alpha'])for(const m of ['finance','camp','developpement','ecole','sorties','depts','biens','chorale','musique','secretariat','besoins','archives','membres','transferts','clerpay','budget','rapport'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('l92_ecole','${hash(PW)}','Ecole l92',${role},${A},false,false)`);psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',true,true,false,false FROM users WHERE login='l92_ecole'`);
for(const m of ['camp','developpement','ecole','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='l92_norights'`);
for(const m of ['finance','camp','developpement','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='l92_ecole'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'finance',false,false,false,false FROM users WHERE login='l92_norights'`);

execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT (SELECT count(*) FROM finance_transfers WHERE church_id=${c})+(SELECT count(*) FROM fiscal_closings WHERE church_id=${c})+(SELECT count(*) FROM treasury_archives WHERE church_id=${c})`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body,file='tresorerie',method='POST')=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/'+file+'.php?a='+act,method==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token}}:{method,headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
const sol=async(login,ch)=>(await api(login,'soldes&church_id='+ch,null,'tresorerie','GET'));
(async()=>{
const A_=l=>l;
const put=async(l,file,rec,coll)=>api(l,'save',Object.assign({record:rec},coll?{coll}:{}),file);
const FIN=rec=>put('l92_alpha','finances',rec);
const E=(id,x={})=>({__k:'E',id,date:'2026-10-01',type:'Dîme',pers:'X',montant:10,dev:'USD',...x});
const S=(id,x={})=>({__k:'S',id,date:'2026-10-01',benef:'Y',motif:'Achat',montant:1,dev:'USD',...x});
// rôles réels : tresorier / pasteur / secretaire
const rid=c=>psql(`SELECT id FROM roles WHERE code='${c}'`);
for(const c of ['tresorier','pasteur','secretaire'])if(!rid(c))psql(`INSERT INTO roles (code,name,level) VALUES ('${c}','${c}',50)`);
const mkU=(l,role)=>{psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('${l}','${hash(PW)}','${l}',(SELECT id FROM roles WHERE code='${role}'),${A},false,false)`);for(const m of ['finance','sorties','budget','biens'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='${l}'`)};
mkU('l92_tres','tresorier');mkU('l92_past','pasteur');mkU('l92_sec','secretaire');
// 1. sans configuration : aucune restriction (comportement antérieur)
let r=await FIN(E('e1'));ok(r.s===201,'sans configuration serveur : saisie libre (comportement inchangé)');
// 2. configuration : verrou actif, ré-authentification 2 min
r=await put('l92_alpha','donnees',{data:{on:true,reauth:true,idle:2,roles:{finance:{tresorier:'full',pasteur:'view'},sorties:{tresorier:'full',pasteur:'valid'},budget:{tresorier:'full',pasteur:'valid'},statsFin:{}}}},'finlock');ok(r.s===201,'configuration enregistrée par l\'administrateur (alpha = rôle admin)');
// admin : verrouillé tant qu'il n'a pas confirmé son mot de passe
r=await FIN(E('e2'));ok(r.s===423&&/verrouill/i.test(r.j.error||''),'admin non déverrouillé : saisie refusée (423)');
r=await api('l92_alpha','list&church_id='+A,null,'finances','GET');ok(r.s===423,'admin non déverrouillé : lecture refusée (423)');
r=await api('l92_alpha','unlock',{password:'faux'},'finlock');ok(r.s===403,'mauvais mot de passe refusé');
r=await api('l92_alpha','status',null,'finlock','GET');ok(r.s===200&&r.j.unlocked===false&&r.j.config.reauth===true&&r.j.niveaux.finance==='full','état : verrouillé, niveau lu par le serveur');
// session unique pour un login : api() ouvre une session par appel ⇒ on garde le jeton
const tok=async l=>(await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:l,password:PW})})).json()).token;
const call=async(t,file,act,body,m='POST')=>{const r=await fetch(BASE+'api/'+file+'.php?a='+act,m==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':t}}:{method:m,headers:{'Authorization':'Bearer '+API,'X-User-Token':t,'Content-Type':'application/json'},body:JSON.stringify(body)});let j={};try{j=await r.json()}catch(e){}return {s:r.status,j}};
const tA=await tok('l92_alpha');
r=await call(tA,'finlock','unlock',{password:PW});ok(r.s===200,'bon mot de passe : session déverrouillée');
r=await call(tA,'finances','save',{record:E('e3')});ok(r.s===201,'admin déverrouillé : saisie acceptée');
r=await call(tA,'finances','list&church_id='+A,null,'GET');ok(r.s===200,'admin déverrouillé : lecture acceptée');
r=await call(tA,'finlock','lock',{});r=await call(tA,'finances','save',{record:E('e4')});ok(r.s===423,'après « verrouiller maintenant » : refusé');
// expiration
await call(tA,'finlock','unlock',{password:PW});psql(`UPDATE user_sessions SET fin_unlocked_at = now() - interval '3 minutes' WHERE user_id=(SELECT id FROM users WHERE login='l92_alpha')`);
r=await call(tA,'finances','save',{record:E('e5')});ok(r.s===423,'délai d\'inactivité dépassé (3 min > 2 min) : verrouillé');
// blocage après 5 échecs
const tT=await tok('l92_tres');for(let i=0;i<5;i++)r=await call(tT,'finlock','unlock',{password:'x'+i});
ok(r.s===403&&/bloqu/i.test(r.j.error||''),'5 échecs : session bloquée');
r=await call(tT,'finlock','unlock',{password:PW});ok(r.s===429,'session bloquée : même le bon mot de passe est refusé pendant 5 min');
psql(`UPDATE user_sessions SET fin_block_until=NULL WHERE user_id=(SELECT id FROM users WHERE login='l92_tres')`);
// niveaux par rôle
const tP=await tok('l92_past');await call(tP,'finlock','unlock',{password:PW});
r=await call(tP,'finances','list&church_id='+A,null,'GET');ok(r.s===200,'pasteur déverrouillé : lecture des finances permise');
r=await call(tP,'finances','save',{record:E('e6')});ok(r.s===403,'pasteur (finance = lecture) : entrée refusée (403) même avec le droit « finance »');
r=await call(tP,'finances','save',{record:S('s1')});ok(r.s===403,'pasteur (sorties = validation) : ajout refusé');
r=await call(tA,'finlock','unlock',{password:PW});await call(tA,'finances','save',{record:S('s_s2')});
r=await call(tP,'finances','save',{record:S('s_s2',{motif:'Validée'})});ok(r.s===200,'pasteur (validation) : modification d\'une sortie permise');
r=await call(tP,'finances','delete',{id:'s_s2'});ok(r.s===403,'pasteur (validation) : suppression refusée');
const tS=await tok('l92_sec');await call(tS,'finlock','unlock',{password:PW});
r=await call(tS,'finances','list&church_id='+A,null,'GET');ok(r.s===403,'secrétaire (aucun niveau) : lecture refusée malgré le droit « finance »');
r=await call(tS,'tresorerie','save',{record:{__k:'T',id:'t_9',date:'2026-10-01',montant:5,dev:'USD',type:'ravB',lb:'x'}});ok(r.s===403,'secrétaire : trésorerie (transferts) refusée aussi');
r=await call(tS,'donnees','save',{coll:'budget',record:{data:{cfg:{}}}});ok(r.s===403,'secrétaire : budget refusé');
r=await call(tS,'donnees','save',{coll:'biens',record:{id:'bx',nom:'Piano'}});ok(r.s===201,'secrétaire : modules non financiers (biens) non touchés');
// trésorier : full
await call(tT,'finlock','unlock',{password:PW});
r=await call(tT,'finances','save',{record:E('e7')});ok(r.s===201,'trésorier (full) : saisie permise');
r=await call(tT,'tresorerie','list&church_id='+A,null,'GET');ok(r.s===200,'trésorier : trésorerie lisible');
// budget : lecture filtrée quand verrouillé
r=await call(tA,'finlock','lock',{});r=await call(tA,'donnees','list_all&church_id='+A,null,'GET');ok(r.s===200&&!r.j.enregistrements.some(x=>x.coll==='budget'),'verrouillé : le budget n\'est pas renvoyé par la lecture générale');
// verrou désactivé : plus de restriction
await call(tA,'finlock','unlock',{password:PW});r=await call(tA,'donnees','save',{coll:'finlock',record:{data:{on:false,reauth:true,idle:2,roles:{}}}});await call(tA,'finlock','lock',{});
r=await call(tA,'finances','save',{record:E('e8')});ok(r.s===201,'verrou désactivé (on=false) : plus aucune restriction');
// super : non concerné
r=await api('l92_super','list&church_id='+A,null,'finances','GET');ok(r.s===200,'compte global : non concerné');

// ---------- navigateur (mode serveur)
psql(`DELETE FROM app_records WHERE church_id=${A} AND coll='finlock'`);psql(`DELETE FROM finance_entries WHERE church_id=${A}`);psql(`UPDATE user_sessions SET fin_unlocked_at=NULL`);
const br=await chromium.launch();const errs=[];
const c=await br.newContext();const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));const dl=[];pg.on('dialog',d=>{dl.push(d.message());d.accept()});
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await pg.goto(BASE);await pg.waitForTimeout(900);await pg.evaluate(()=>loginUI());await pg.fill('#lg','l92_alpha');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(2500);await pg.reload();await pg.waitForTimeout(3500);
await pg.evaluate(()=>{db.set=db.set||{};db.set.v51fin={srv:1,on:true,reauth:true,idle:5,roles:{finance:{tresorier:'full',pasteur:'view'},sorties:{tresorier:'full'},budget:{tresorier:'full'},statsFin:{}}};save()});
ok(await until(()=>psql(`SELECT data->>'idle' FROM app_records WHERE church_id=${A} AND coll='finlock'`)==='5',30000),'navigateur : la configuration du verrouillage est enregistrée sur le serveur');
await pg.evaluate(()=>{db.entrees=db.entrees||[];db.entrees.push({id:'be1',date:'2026-10-02',type:'Dîme',pers:'Navigateur',montant:7,dev:'USD'});save()});
await pg.waitForTimeout(12000);
ok(+psql(`SELECT count(*) FROM finance_entries WHERE church_id=${A} AND legacy_id='e_be1'`)===0,'serveur verrouillé : l\'entrée du navigateur n\'est pas acceptée (en attente)');
ok(!dl.some(m=>/refus/i.test(m)),'aucune alerte d\'erreur affichée à l\'utilisateur pendant le verrouillage ('+dl.join('|').slice(0,100)+')');
await pg.evaluate(()=>{window.__r=null;GS.srvApi('finlock','unlock',{password:'mauvais'}).then(()=>window.__r='ok').catch(e=>window.__r=String(e.message||e))});await pg.waitForTimeout(1200);
ok(/incorrect/i.test(await pg.evaluate(()=>window.__r)||''),'navigateur : mauvais mot de passe refusé par le serveur');
await pg.evaluate(()=>{go('finance')});await pg.waitForTimeout(800);
await pg.fill('#v51pw',PW);await pg.evaluate(()=>v51FinUnlock('finance'));
await pg.waitForTimeout(2500);ok(psql(`SELECT fin_unlocked_at IS NOT NULL FROM user_sessions WHERE user_id=(SELECT id FROM users WHERE login='l92_alpha') ORDER BY id DESC LIMIT 1`)==='t','navigateur : déverrouillage par mot de passe (vérifié par le serveur) → écran ouvert');
ok(await until(()=>+psql(`SELECT count(*) FROM finance_entries WHERE church_id=${A} AND legacy_id='e_be1'`)===1,30000),'après déverrouillage : l\'entrée en attente est envoyée');
await pg.evaluate(()=>v51FinLock());await pg.waitForTimeout(800);
ok(psql(`SELECT fin_unlocked_at IS NULL FROM user_sessions WHERE user_id=(SELECT id FROM users WHERE login='l92_alpha') ORDER BY id DESC LIMIT 1`)==='t','« Verrouiller maintenant » : le serveur est reverrouillé aussi');
// second appareil non administrateur : configuration reçue du serveur
const c2=await br.newContext();const p2=await c2.newPage();p2.on('pageerror',e=>errs.push(e.message));p2.on('dialog',d=>d.accept());
await c2.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p2.goto(BASE);await p2.waitForTimeout(900);await p2.evaluate(()=>loginUI());await p2.fill('#lg','l92_past');await p2.fill('#pw',PW);await p2.evaluate(()=>login());await p2.waitForTimeout(2500);await p2.reload();await p2.waitForTimeout(6000);
ok(await p2.evaluate(()=>!!(db.set&&db.set.v51fin&&db.set.v51fin.idle===5&&db.set.v51fin.roles.finance.pasteur==='view')),'compte non administrateur : configuration du verrou reçue du serveur');
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();
clean();psql(`DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%')`);psql(`DELETE FROM finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:l92%')`);psql(`DELETE FROM churches WHERE legacy_id IN ('egl:l92a','egl:l92b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
