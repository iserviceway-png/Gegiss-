// V1.99 — J.A. : un directeur / secrétaire de club ne voit et ne modifie que SON club (serveur, API seule).
const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:a99%'); DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:a99%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'a99_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'a99_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'a99_%'; DELETE FROM users WHERE login LIKE 'a99_%'`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'A99 fed','A99F','a99fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'A99 district','a99dist' FROM federations WHERE legacy_id='a99fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise A99','egl:a99a' FROM districts WHERE legacy_id='a99dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:a99a'`);
const mku=(login,role,dept)=>{psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,department,is_super,must_change_pw) VALUES ('${login}','${hash(PW)}','${login}',(SELECT id FROM roles WHERE code='${role}'),${A},${dept?`'${dept}'`:'NULL'},false,false)`);
 psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'clubsja',true,true,true,true FROM users WHERE login='${login}'`)};
mku('a99_admin','admin',null);mku('a99_dirA','directeur_club','Éclaireurs');mku('a99_secA','secretaire_club','Eclaireurs');mku('a99_dirNo','directeur_club',null);
execSync('rm -rf /tmp/gegiss_rl');
const api=async(login,act,body,method='POST')=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/donnees.php?a='+act,method==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token}}:{method,headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});let j={};try{j=await r.json()}catch(e){}return {s:r.status,j}};
const ids=(r,c)=>(r.j.enregistrements||[]).filter(e=>e.coll===c).map(e=>e.id).sort().join(',');
(async()=>{
const S=(l,coll,rec)=>api(l,'save',{coll,church_id:A,record:rec});
let r=await S('a99_admin','jaClubDefs',{id:'cA',nom:'Eclaireurs'});ok(r.s===201,'admin crée le club « Éclaireurs »');
r=await S('a99_admin','jaClubDefs',{id:'cB',nom:'Ambassadeurs'});ok(r.s===201,'admin crée le club « Ambassadeurs »');
r=await S('a99_admin','jaMembres',{id:'mA',clubId:'cA',nom:'Paul'});ok(r.s===201,'admin ajoute une fiche dans Éclaireurs');
r=await S('a99_admin','jaMembres',{id:'mB',clubId:'cB',nom:'Marc'});ok(r.s===201,'admin ajoute une fiche dans Ambassadeurs');
r=await S('a99_admin','jaLog',{id:'lB',clubId:'cB',txt:'x'});ok(r.s===201,'admin ajoute une ligne de journal Ambassadeurs');
r=await S('a99_admin','jaTrash',{id:'tB',t:'membre',clubId:'cB',nom:'Luc'});ok(r.s===201,'admin met une fiche Ambassadeurs en corbeille');
r=await api('a99_admin','list_all&colls=jaMembres,jaClubDefs,jaLog,jaTrash&church_id='+A,null,'GET');
ok(ids(r,'jaMembres')==='mA,mB'&&ids(r,'jaClubDefs')==='cA,cB','admin lit tous les clubs');
for(const u of ['a99_dirA','a99_secA']){
 r=await api(u,'list_all&colls=jaMembres,jaClubDefs,jaLog,jaTrash&church_id='+A,null,'GET');
 ok(r.s===200&&ids(r,'jaMembres')==='mA'&&ids(r,'jaClubDefs')==='cA'&&ids(r,'jaLog')===''&&ids(r,'jaTrash')==='',u+' ne reçoit que SON club');
 r=await S(u,'jaMembres',{id:'mB',clubId:'cB',nom:'Piraté'});ok(r.s===403,u+' ne peut pas modifier une fiche d\'un autre club (403)');
 r=await S(u,'jaMembres',{id:'mZ',clubId:'cB',nom:'Z'});ok(r.s===403,u+' ne peut pas créer une fiche dans un autre club (403)');
 r=await api(u,'delete',{coll:'jaMembres',church_id:A,id:'mB'});ok(r.s===403,u+' ne peut pas supprimer une fiche d\'un autre club (403)');
}
r=await S('a99_dirA','jaClubDefs',{id:'cN',nom:'Eclaireurs'});ok(r.s===403,'directeur : ne peut PAS créer un club (même à son nom)');
r=await S('a99_secA','jaClubDefs',{id:'cN2',nom:'Nouveau'});ok(r.s===403,'secrétaire : ne peut PAS créer un club');
r=await S('a99_dirA','jaClubDefs',{id:'cA',nom:'Eclaireurs',dir:'Chef'});ok(r.s===200,'directeur : peut modifier la fiche de son club (inchangé)');
r=await S('a99_admin','jaClubDefs',{id:'cC',nom:'Pionniers'});ok(r.s===201,'admin : peut toujours créer un club');
r=await S('a99_dirA','jaMembres',{id:'mA2',clubId:'cA',nom:'Jean'});ok(r.s===201,'directeur : ajoute une fiche dans son club');
r=await S('a99_dirA','jaMembres',{id:'mA',clubId:'cA',nom:'Paul M.'});ok(r.s===200,'directeur : modifie une fiche de son club');
r=await S('a99_secA','jaMembres',{id:'mA',clubId:'cB',nom:'Paul'});ok(r.s===403,'secrétaire : ne peut pas déplacer une fiche vers un autre club');
r=await api('a99_dirA','delete',{coll:'jaMembres',church_id:A,id:'mA2'});ok(r.s===200,'directeur : supprime une fiche de son club');
r=await api('a99_dirNo','list_all&colls=jaMembres,jaClubDefs&church_id='+A,null,'GET');ok(ids(r,'jaMembres')===''&&ids(r,'jaClubDefs')==='','directeur sans service : ne voit aucun club (refus par défaut)');
ok(+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='jaMembres' AND rid='mB' AND data->>'nom'='Marc'`)===1,'fiche Ambassadeurs intacte sur le serveur');
clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.stack||e.message);process.exit(2)});
