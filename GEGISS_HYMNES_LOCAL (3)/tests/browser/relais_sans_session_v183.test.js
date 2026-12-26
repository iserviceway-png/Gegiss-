// V1.83 — mode serveur : avant la connexion, aucun appel relay.php (plus de 401 « relay_no_session » en boucle) ; après connexion, le relais reste actif.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=process.env.GEGISS_ENV_FILE||require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/'+(process.env.PAGE||''),API='testtoken1234567890testtoken1234567890',PW='Util#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c83r_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'c83r_%'; DELETE FROM users WHERE login LIKE 'c83r_%'; DELETE FROM login_attempts WHERE login LIKE 'c83r_%'`);
clean();psql(`INSERT INTO users (login,password_hash,full_name,role_id,is_super,must_change_pw) VALUES ('c83r_u','${hash(PW)}','U c83r',(SELECT id FROM roles WHERE code='admin'),true,false)`);
(async()=>{execSync('rm -rf /tmp/gegiss_rl');const br=await chromium.launch();const ctx=await br.newContext();
await ctx.addInitScript(([a])=>{window.alert=()=>{};try{localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}catch(e){}},[API]);
const pg=await ctx.newPage();const reqs=[];pg.on('response',r=>{if(/relay\.php/.test(r.url()))reqs.push(r.status())});pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
await pg.goto(URL_);await pg.waitForTimeout(14000);
ok(reqs.length===0,'avant connexion : aucun appel relay.php en 14 s ('+reqs.length+' appel(s), statuts '+reqs.slice(0,3)+')');
await pg.evaluate(()=>loginUI());await pg.fill('#lg','c83r_u');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(3000);
ok(await pg.evaluate(()=>!!window.__srv.user),'connexion serveur réussie');
await pg.waitForTimeout(9000);ok(reqs.length>0&&reqs.every(s=>s===200),'après connexion : le relais fonctionne ('+reqs.length+' appel(s), statuts '+[...new Set(reqs)]+')');
ok(pg.errs.length===0,'aucune erreur JS '+pg.errs.join('|'));
await br.close();clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
