// V1.82 — enregistrement d'un membre par un compte GLOBAL (super, sans église) : plus de refus « church_id requis ».
// MODE=multi (base de test habituelle, plusieurs églises) ou MODE=single (base avec UNE seule église : repli automatique).
const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=process.env.GEGISS_ENV_FILE||require('path').resolve(__dirname,'../env.test');
const B='http://127.0.0.1:'+(process.env.PORT||8099)+'/api/',API='testtoken1234567890testtoken1234567890';
const MODE=process.env.MODE||'multi',DB=process.env.TEST_DB||'gegiss_t';
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+DB+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
let n=0,fail=0;const out=[];const ok=(c,m)=>{n++;if(!c){fail++;out.push('  ✗ '+m)}else out.push('  ✓ '+m)};
psql(`DELETE FROM members WHERE legacy_id LIKE 't82%'; DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 't82_%'); UPDATE users SET created_by=NULL WHERE login LIKE 't82_%'; DELETE FROM users WHERE login LIKE 't82_%'; DELETE FROM login_attempts WHERE login LIKE 't82_%';`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'T82 fed','T82F','t82fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'T82 district','t82dist' FROM federations WHERE legacy_id='t82fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise T82 A','t82A' FROM districts WHERE legacy_id='t82dist' ON CONFLICT DO NOTHING;`);
if(MODE==='multi')psql(`INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise T82 B','t82B' FROM districts WHERE legacy_id='t82dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='t82A'`);const NCH=+psql(`SELECT count(*) FROM churches`);
const PW='Admin#Test2026x';
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('t82_super','${hash(PW)}','Super T82',(SELECT id FROM roles WHERE code='admin'),NULL,true,false)`);
const call=async(f,t,body,q='')=>{const r=await fetch(B+f+(q?'?'+q:''),{method:body?'POST':'GET',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json',...(t?{'X-User-Token':t}:{})},body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
const rec=(id,nom)=>({id,nom,sexe:'M',statut:'Actif',cat:'Hommes',tel:'0990000000'});
(async()=>{execSync('rm -rf /tmp/gegiss_rl');
const l=await call('auth.php',null,{login:'t82_super',password:PW},'a=login');ok(l.s===200&&!l.j.user.eglise,'compte global connecté, sans église ('+MODE+', '+NCH+' église(s) en base)');const t=l.j.token;
let r=await call('membres.php',t,{a:'batch',ops:[{op:'save',record:rec('t82a','Global Un')}]},'a=batch');
if(MODE==='single'){
  ok(NCH===1,'base à église unique');
  ok(r.s===200&&r.j.results[0].status===201,'une seule église → fiche enregistrée sans église indiquée ('+r.s+')');
  ok(+psql(`SELECT count(*) FROM members WHERE legacy_id='t82a' AND church_id=${A}`)===1,'fiche rattachée à l\'unique église');
}else{
  ok(r.s===422&&/Choisissez d.abord l.église/.test(r.j.error||''),'plusieurs églises, aucune indiquée → refus EXPLICITE (message clair, rien deviné)');
  ok(+psql(`SELECT count(*) FROM members WHERE legacy_id='t82a'`)===0,'rien enregistré dans une église au hasard');
  r=await call('membres.php',t,{a:'batch',church_id:A,ops:[{op:'save',record:rec('t82a','Global Un')}]},'a=batch');
  ok(r.s===200&&r.j.results[0].status===201,'église indiquée par le navigateur → fiche enregistrée');
  ok(+psql(`SELECT count(*) FROM members WHERE legacy_id='t82a' AND church_id=${A}`)===1,'fiche dans l\'église indiquée');
}
r=await call('membres.php',t,{a:'batch',church_id:A,ops:[{op:'save',record:rec('t82a','Global Un modifié'),base_version:undefined}]},'a=batch');
ok(r.s===200,'modification suivante acceptée ('+r.s+', '+JSON.stringify((r.j.results||[{}])[0].status)+')');
psql(`DELETE FROM members WHERE legacy_id LIKE 't82%'`);
console.log(out.join('\n'));console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0)})().catch(e=>{console.log(out.join('\n'));console.log(e.stack);process.exit(1)});
