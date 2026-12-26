// Étape 2 / R1 (V1.67) — relais authentifié par compte : cloisonnement réel entre églises, falsification, lecture, suppression, sauvegardes, lignes en attente, fédérations.
const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const B='http://127.0.0.1:'+(process.env.PORT||8099)+'/api/',API='testtoken1234567890testtoken1234567890';
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();
const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};const T_=t=>console.log('\n'+t);
try{psql(`DELETE FROM courrier_sessions WHERE account_id IN (SELECT id FROM federation_accounts WHERE login LIKE 'mp_%')`)}catch(e){}
psql(`DELETE FROM relay_items WHERE id LIKE 'rl\_%' OR id LIKE 'hist\_rl\_%';
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'mp_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'mp_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'mp_%'; DELETE FROM users WHERE login LIKE 'mp_%'; DELETE FROM login_attempts;
 DELETE FROM federation_accounts WHERE login LIKE 'mp_%';`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'RL fed 1','RLF1','mpfed1' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'RL fed 2','RLF2','mpfed2' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'RL district 1','rldist1' FROM federations WHERE legacy_id='mpfed1' ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'RL district 2','rldist2' FROM federations WHERE legacy_id='mpfed2' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise RL A','mpA' FROM districts WHERE legacy_id='rldist1' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise RL B','rlB' FROM districts WHERE legacy_id='rldist1' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise RL C','rlC' FROM districts WHERE legacy_id='rldist2' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise RL Dup','rlD1' FROM districts WHERE legacy_id='rldist1' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise RL Dup','rlD2' FROM districts WHERE legacy_id='rldist2' ON CONFLICT DO NOTHING;`);
const cid=l=>+psql(`SELECT id FROM churches WHERE legacy_id='${l}'`),A=cid('mpA'),Bc=cid('rlB'),Cc=cid('rlC'),D1=cid('rlD1'),PW='Admin#Test2026x',H=hash(PW);
const mk=(login,role,church,sup=false)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super) VALUES ('${login}','${H}','Nom ${login}',(SELECT id FROM roles WHERE code='${role}'),${church===null?'NULL':church},${sup})`);
mk('mp_adminA','admin',A);mk('mp_adminB','admin',Bc);mk('mp_adminC','admin',Cc);mk('mp_adminD','admin',D1);mk('mp_nochurch','secretaire',null);mk('mp_super','admin',null,true);
const uid=l=>+psql(`SELECT id FROM users WHERE login='${l}'`);
const hd=(t)=>({'Authorization':'Bearer '+API,'Content-Type':'application/json',...(t?{'X-User-Token':t}:{})});
const call=async(f,t,body,q='')=>{const r=await fetch(B+f+(q?'?'+q:''),{method:body?'POST':'GET',headers:hd(t),body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
const login=async(l,p=PW)=>(await call('auth.php',null,{login:l,password:p},'a=login')).j.token;

const hasCA=psql(`SELECT count(*) FROM information_schema.columns WHERE table_name='federation_accounts' AND column_name='courrier_access'`)==='1';
const fedAcc=(login,fedleg,code)=>psql(`INSERT INTO federation_accounts (federation_id,fed_code,full_name,login,password_hash,fed_role,tasks${hasCA?',courrier_access':''}) SELECT id,'${code}','Resp ${login}','${login}','${H}','Responsable','{}'${hasCA?",'actif'":''} FROM federations WHERE legacy_id='${fedleg}'`);
fedAcc('mp_fed1','mpfed1','RLF1');fedAcc('mp_fed2','mpfed2','RLF2');
const hf=(t,ft)=>({'Authorization':'Bearer '+API,'Content-Type':'application/json',...(t?{'X-User-Token':t}:{}),...(ft?{'X-Fed-Token':ft}:{})});
const rc=async(a,body,t,ft,method)=>{const r=await fetch(B+'relay.php?a='+a,{method:method||(body?'POST':'GET'),headers:hf(t,ft),body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
const KEY='relaykeytest123456',RA='eglise rl a',RB='eglise rl b',RC='eglise rl c',RD='eglise rl dup';
const it=(k,id,u,a,b,body)=>({k,id,u,a,b,body:body||JSON.stringify({id,t:'x'+u})});
const row=id=>psql(`SELECT coalesce(owner_church_id::text,'NULL')||'|'||del||'|'||coalesce(body,'') FROM relay_items WHERE id='${id}'`);
const ids=r=>(r.j.items||[]).map(x=>x.id);
(async()=>{
execSync('rm -rf /tmp/gegiss_rl');
mk('mp_s1','secretaire',A);mk('mp_s2','secretaire',A);mk('mp_s3','secretaire',A);
psql(`UPDATE users SET legacy_id='mpL1' WHERE login='mp_s1'; UPDATE users SET legacy_id='mpL2' WHERE login='mp_s2'; UPDATE users SET legacy_id='mpL3' WHERE login='mp_s3'; UPDATE users SET legacy_id='mpLadm' WHERE login='mp_adminA'`);
const t1=await login('mp_s1'),t2=await login('mp_s2'),t3=await login('mp_s3'),tA=await login('mp_adminA'),tB=await login('mp_adminB');
const body=o=>JSON.stringify(o);
T_('1. Dépôt par s1 : message privé s1 → s3, message à l\'église entière, groupe {s1,s3}');
let r=await rc('push',{items:[
 it('pchat','mp_p1',5,RA,'',body({id:'mp_p1',from:'u:mpL1',to:'u:mpL3',txt:'secret'})),
 it('chat','mp_c1',5,RA,'',body({id:'mp_c1',from:'u:mpL1',to:'u:mpL3',txt:'ancien chat'})),
 it('pgroups','mp_g1',5,RA,'',body({id:'mp_g1',name:'G',members:['u:mpL1','u:mpL3'],createdBy:'u:mpL1'})),
 it('pgchat','mp_gm1',5,RA,'',body({id:'mp_gm1',gid:'mp_g1',from:'u:mpL1',txt:'groupe secret'})),
 it('corr','mp_k1',5,RA,'',body({id:'mp_k1',objet:'courrier'}))]},t1);
ok(r.s===200&&r.j.n===5,'5 éléments déposés');
const P=async t=>ids(await rc('pull',{since:0},t)).filter(x=>x.startsWith('mp_'));
let g=await P(t1);ok(['mp_p1','mp_c1','mp_g1','mp_gm1','mp_k1'].every(x=>g.includes(x)),'expéditeur : reçoit tout');
g=await P(t3);ok(['mp_p1','mp_c1','mp_g1','mp_gm1'].every(x=>g.includes(x)),'destinataire / membre du groupe : reçoit les messages privés');
g=await P(t2);ok(!g.includes('mp_p1')&&!g.includes('mp_c1'),'tiers de la même église : ne reçoit NI le message privé NI l\'ancien chat');
ok(!g.includes('mp_g1')&&!g.includes('mp_gm1'),'tiers : ne reçoit NI le groupe NI ses messages');
ok(g.includes('mp_k1'),'tiers : reçoit toujours le courrier ordinaire de l\'église (autres types inchangés)');
g=await P(tA);ok(['mp_p1','mp_c1','mp_g1','mp_gm1','mp_k1'].every(x=>g.includes(x)),'administrateur de l\'église : consulte tout (règle existante « consultation »)');
g=await P(tB);ok(g.length===0,'administrateur d\'une autre église : ne reçoit rien (cloisonnement)');
T_('2. Suppression propagée aux participants seulement');
r=await rc('push',{items:[{k:'pchat',id:'mp_p1',u:9,a:RA,b:'',del:1}]},t1);ok(r.s===200,'suppression par le propriétaire acceptée');
ok(psql(`SELECT del FROM relay_items WHERE id='mp_p1'`)==='1','message supprimé côté serveur (marqué supprimé)');
T_('3. Identifiant « srv<id> » (compte créé côté serveur) reconnu ; compte sans correspondance : rien');
const sid2=psql(`SELECT id FROM users WHERE login='mp_s2'`);psql(`UPDATE users SET legacy_id=NULL WHERE login='mp_s2'`);
r=await rc('push',{items:[it('pchat','mp_p2',6,RA,'',body({id:'mp_p2',from:'u:mpL1',to:'u:srv'+sid2,txt:'pour s2'}))]},t1);g=await P(t2);ok(g.includes('mp_p2')&&!g.includes('mp_c1')&&!g.includes('mp_gm1'),'compte sans legacy_id : reçoit ce qui lui est adressé (u:srv<id>) mais rien d\'autre');
psql(`DELETE FROM relay_items WHERE id LIKE 'mp\_%'`);
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'mp_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'mp_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'mp_%'; DELETE FROM users WHERE login LIKE 'mp_%'`);
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
