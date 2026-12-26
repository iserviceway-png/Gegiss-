// V1.105 — Tableau de bord en direct, « connecté en tant que », consultation d'église sans y entrer, église/membre actif-inactif.
const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const B='http://127.0.0.1:'+(process.env.PORT||8099)+'/api/',API='testtoken1234567890testtoken1234567890';
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'sv5_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'sv5_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'sv5_%'; DELETE FROM users WHERE login LIKE 'sv5_%'; DELETE FROM login_attempts WHERE login LIKE 'sv5_%';
 DELETE FROM member_access WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'sv5%'); DELETE FROM members WHERE legacy_id LIKE 'sv5m%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'SV5 fed','SV5F','sv5fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'SV5 district','sv5dist' FROM federations WHERE legacy_id='sv5fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise SV5 Lemba','sv5A' FROM districts WHERE legacy_id='sv5dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise SV5 Ngaliema','sv5B' FROM districts WHERE legacy_id='sv5dist' ON CONFLICT DO NOTHING;
 UPDATE churches SET is_active=true WHERE legacy_id LIKE 'sv5%'`);
const cid=l=>+psql(`SELECT id FROM churches WHERE legacy_id='${l}'`),A=cid('sv5A'),Bc=cid('sv5B'),PW='Admin#Test2026x',H=hash(PW);
const mk=(login,role,church,sup=false)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('${login}','${H}','Nom ${login}',(SELECT id FROM roles WHERE code='${role}'),${church===null?'NULL':church},${sup},false)`);
mk('sv5_sup','admin',null,true);mk('sv5_sup2','admin',null,true);mk('sv5_adm','admin',A,false);mk('sv5_sec','secretaire',A,false);mk('sv5_secB','secretaire',Bc,false);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'secretariat',true,true,true,true FROM users WHERE login='sv5_sec'`);
psql(`INSERT INTO members (church_id,full_name,legacy_id,status) VALUES (${A},'Membre Test SV5','sv5m1','Membre')`);
execSync('rm -rf /tmp/gegiss_rl');
const H0={'Authorization':'Bearer '+API,'Content-Type':'application/json'};
const call=async(file,act,tok,body,ua)=>{const r=await fetch(B+file+'?a='+act+(body&&body._qs?'&'+body._qs:''),{method:body&&!body._qs?'POST':(body?'POST':'GET'),headers:{...H0,...(tok?{'X-User-Token':tok}:{}),...(ua?{'User-Agent':ua}:{})},body:body&&!body._qs?JSON.stringify(body):undefined});return {s:r.status,j:await r.json().catch(()=>({}))}};
const get=async(file,qs,tok)=>{const r=await fetch(B+file+'?'+qs,{headers:{...H0,'X-User-Token':tok}});return {s:r.status,j:await r.json().catch(()=>({}))}};
const login=async(l,ua)=>(await call('auth.php','login',null,{login:l,password:PW},ua)).j.token;
(async()=>{
const UAW='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',UAM='Mozilla/5.0 (Linux; Android 13; SM-A52) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
let tS=await login('sv5_sup'),tA=await login('sv5_adm',UAW),tSec=await login('sv5_sec',UAM),tSecB=await login('sv5_secB',UAW);
// présence + activité
await call('auth.php','beat',tSec,{view:'membres'},UAM);await call('auth.php','beat',tSec,{view:'finance'},UAM);
await call('donnees.php','save',tSec,{church_id:A,coll:'docs',record:{id:'sv5_c1',titre:'Doc test'}},UAM);
await call('donnees.php','save',tSec,{church_id:A,coll:'docs',record:{id:'sv5_c1',titre:'Doc modifié'}},UAM);
await call('donnees.php','delete',tSec,{church_id:A,coll:'docs',id:'sv5_c1'},UAM);
let r=await get('tableau.php','a=overview',tS);
ok(r.s===200&&r.j.kpi.connectes>=3,'super : tableau de bord — '+r.j.kpi.connectes+' connectés');
const sec=(r.j.en_ligne||[]).find(x=>x.login==='sv5_sec');
ok(sec&&sec.role==='secretaire'&&/Lemba/.test(sec.eglise),'le secrétaire est listé avec son rôle et son église (Lemba)');
ok(sec&&/Android/.test(sec.appareil)&&/mobile/.test(sec.appareil),'appareil détecté : '+(sec&&sec.appareil));
ok(sec&&sec.ecran==='finance',"écran en cours : finance");
ok(sec&&sec.derniere_operation&&sec.derniere_operation.genre==='suppression','dernière opération du secrétaire : suppression');
const feed=r.j.activite||[];const mine=feed.filter(x=>x.qui==='Nom sv5_sec');
ok(['ajout','modification','suppression','consultation'].every(k=>mine.some(x=>x.genre===k)),'journal : ajout, modification, suppression et consultation du secrétaire visibles ('+[...new Set(mine.map(x=>x.genre))].join(',')+')');
ok((r.j.eglises_en_ligne||[]).some(e=>/Lemba/.test(e.nom))&&(r.j.eglises_en_ligne||[]).some(e=>/Ngaliema/.test(e.nom)),'églises en ligne : Lemba et Ngaliema');
ok(r.j.kpi.eglises_en_ligne>=2&&Array.isArray(r.j.series)&&r.j.series.length===7,'KPI églises en ligne + série de 7 jours');
// admin : périmètre limité
r=await get('tableau.php','a=overview',tA);ok(r.s===200&&r.j.portee==='eglise'&&(r.j.en_ligne||[]).every(x=>/Lemba/.test(x.eglise)),"admin : ne voit que son église");
r=await get('tableau.php','a=overview',tSec);ok(r.s===403,'secrétaire : tableau de bord refusé (403)');
r=await get('tableau.php','a=comptes&q=sv5',tS);ok(r.s===200&&r.j.utilisateurs.length>=4&&r.j.membres.some(m=>m.nom==='Membre Test SV5'),'comptes : super trouve utilisateurs et membres');
r=await get('tableau.php','a=comptes&q=sv5',tA);ok(r.s===200&&r.j.utilisateurs.every(u=>/Lemba/.test(u.eglise)),'comptes : admin limité à son église');
r=await get('tableau.php','a=comptes&q=%25',tS);ok(r.s===200&&r.j.utilisateurs.length===0,'comptes : le caractère % est cherché littéralement');
// église
r=await get('eglises.php','a=consult&id='+A,tS);
ok(r.s===200&&r.j.lecture_seule===true&&r.j.membres>=1&&(r.j.utilisateurs||[]).some(u=>u.login==='sv5_sec'),'super : consultation de l\'église Lemba en lecture seule');
r=await get('eglises.php','a=consult&id='+A,tA);ok(r.s===403,'admin : consultation inter-églises refusée (403)');
r=await call('eglises.php','set_active',tA,{id:A,active:false});ok(r.s===403,'admin : désactiver une église refusé (403)');
r=await call('eglises.php','set_active',tS,{id:A,active:false});ok(r.s===200&&r.j.actif===false,'super : désactive l\'église Lemba');
r=await get('auth.php','a=me',tSec);ok(r.s===401||r.s===403,'ses utilisateurs sont déconnectés ('+r.s+')');
r=await call('auth.php','login',null,{login:'sv5_sec',password:PW});ok(r.s===403&&/désactivée/.test(r.j.error||''),'et ne peuvent plus se connecter : '+(r.j.error||''));
r=await call('eglises.php','set_active',tS,{id:A,active:true});ok(r.s===200&&r.j.actif===true,'super : réactive l\'église');
ok((await call('auth.php','login',null,{login:'sv5_sec',password:PW})).s===200,'ses utilisateurs se reconnectent');tA=await login('sv5_adm',UAW);
// « connecté en tant que »
const sid=+psql(`SELECT id FROM users WHERE login='sv5_sec'`),sid2=+psql(`SELECT id FROM users WHERE login='sv5_sup2'`),aid=+psql(`SELECT id FROM users WHERE login='sv5_adm'`);
r=await call('auth.php','impersonate',tA,{user_id:sid});ok(r.s===403,'admin : « connecté en tant que » refusé (403)');
r=await call('auth.php','impersonate',tS,{user_id:sid2});ok(r.s===403,'super : jamais vers un autre super administrateur (403)');
r=await call('auth.php','impersonate',tS,{user_id:sid,motif:'Assistance Lemba'});
ok(r.s===200&&r.j.user.login==='sv5_sec'&&r.j.user.imitation==='sv5_sup'&&r.j.exp-Date.now()/1000<=3601,'super : session ouverte sous le secrétaire (60 min max), marquée « imitation »');
const tI=r.j.token;
r=await get('auth.php','a=me',tI);ok(r.s===200&&r.j.user.login==='sv5_sec'&&r.j.user.imitation==='sv5_sup','la session fonctionne et reste marquée');
r=await call('auth.php','change_password',tI,{old_password:PW,new_password:'Autre#Pass2027x'});ok(r.s===403,'pendant ce mode : changement de mot de passe interdit');
r=await call('users.php','update',tI,{id:aid,full_name:'X'});ok(r.s===403,'pendant ce mode : modification de comptes interdite');
r=await call('auth.php','impersonate',tI,{user_id:aid});ok(r.s===403,'pas d\'enchaînement de « connecté en tant que »');
const au=psql(`SELECT count(*) FROM audit_logs WHERE action='impersonation_start' AND entity_id='${sid}' AND actor='sv5_sup'`);ok(+au>=1,'« impersonation_start » journalisé au nom du super administrateur');
await call('donnees.php','save',tI,{church_id:A,coll:'docs',record:{id:'sv5_c2',titre:'Doc test 2'}});
ok(+psql(`SELECT count(*) FROM audit_logs WHERE action IN ('donnees_save','donnees_created') AND detail::text LIKE '%par_super_admin_id%' AND user_id=${sid}`)>=1,'les actions faites en mode « connecté en tant que » portent la mention du super administrateur');
r=await call('auth.php','impersonate_end',tI,{});ok(r.s===200,'fin du mode : session révoquée');
r=await get('auth.php','a=me',tI);ok(r.s===401,'le jeton « connecté en tant que » ne marche plus');
r=await get('auth.php','a=me',tS);ok(r.s===200&&r.j.user.login==='sv5_sup','le super administrateur garde sa propre session');
// utilisateur actif / inactif
r=await call('users.php','update',tS,{id:sid,is_active:false});ok(r.s===200,'super : désactive un utilisateur');
r=await call('auth.php','login',null,{login:'sv5_sec',password:PW});ok(r.s===403,'utilisateur désactivé : connexion refusée');
await call('users.php','update',tS,{id:sid,is_active:true});
// membre actif / inactif
const mid=+psql(`SELECT id FROM members WHERE legacy_id='sv5m1'`);
r=await call('tableau.php','member_active',tSecB,{member_id:mid,active:false});ok(r.s===403,'secrétaire : refusé (403)');
r=await call('tableau.php','member_active',tS,{member_id:mid,active:false});ok(r.s===200&&r.j.actif===false,'super : désactive un membre');
ok(psql(`SELECT is_active FROM member_access WHERE member_id=${mid}`)==='f','état enregistré côté serveur');
r=await call('tableau.php','member_active',tS,{member_id:mid,active:true});ok(r.s===200&&r.j.actif===true,'super : réactive le membre');
console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0)})().catch(e=>{console.log(e.stack);process.exit(1)});
