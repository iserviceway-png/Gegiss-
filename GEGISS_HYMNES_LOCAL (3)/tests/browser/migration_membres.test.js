// V1.64 — assistant de migration : données locales → serveur, sans perte ni doublon.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b64A'`);
psql(`DELETE FROM data_trash WHERE entity='membres'; DELETE FROM members WHERE church_id=${A};
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'loc_%' OR login='b64_admin'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'loc_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'loc_%'; DELETE FROM users WHERE login LIKE 'loc_%'; DELETE FROM login_attempts`);
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{
const br=await chromium.launch();const ctx=await br.newContext({acceptDownloads:true});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await ctx.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api'))localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}))}catch(e){}},[API]);
await pg.goto(URL_);await pg.waitForTimeout(1000);
await pg.evaluate(()=>{db.membres=[
 {id:'old1',egl:'Eglise B64',nom:'Marie Kalala',tel:'0811111111',sexe:'F',statut:'Membre',date:'2020-01-01'},
 {id:'old2',egl:'Eglise B64',nom:'Jean Mutombo',tel:'0822222222',sexe:'M',statut:'Membre',bapt:'2019-05-05'},
 {id:'old3',egl:'Eglise B64',nom:'Paul Ilunga',tel:'',sexe:'M',statut:'Membre'},
 {id:'old4',egl:'Eglise B64',nom:'MARIE KALALA',tel:'081 111 1111',sexe:'F',statut:'Membre'},
 {id:'old5',egl:'Autre Eglise',nom:'Etranger Zed',tel:'',statut:'Membre'}];
 db.users=db.users||[];db.users.push({id:'ul1',nom:'Local Sec',login:'loc_sec',pw:'x',role:'secretaire',perms:['membres'],actions:{membres:{view:true,add:true,edit:false,delete:false}},eglise:'Eglise B64'});save()});
await pg.evaluate(()=>srvWizard());
await pg.fill('#srvWl','b64_admin');await pg.fill('#srvWp',PW);await pg.click('#srvWgo');await pg.waitForSelector('#srvWc',{timeout:15000});
const txt=await pg.innerText('#srvW2');console.log(txt.replace(/\n+/g,' | '));
ok(/à migrer pour votre église : 3/.test(txt)&&/d'une autre église/.test(txt),'analyse : 3 fiches de l\'église ; la fiche d\'une autre église est écartée');
ok(/Comptes locaux à créer sur le serveur : 1 /.test(txt),'analyse : 1 compte local à créer (le compte par défaut admin/admin123 n\'est pas migré)');
ok(psql(`SELECT count(*) FROM members WHERE church_id=${A}`)==='0','analyse : rien n\'a été écrit');
await pg.check('#srvWc');const dl=pg.waitForEvent('download');await pg.click('#srvWdo');await dl;
await pg.waitForSelector('#srvEnd',{timeout:20000});
ok(psql(`SELECT count(*) FROM members WHERE church_id=${A}`)==='3','migration : 3 membres créés (doublon non importé)');
ok(psql(`SELECT string_agg(legacy_id,',' ORDER BY legacy_id) FROM members WHERE church_id=${A}`)==='old1,old2,old3','identifiants d\'origine conservés');
ok(psql(`SELECT count(*) FROM users WHERE login='loc_sec' AND must_change_pw`)==='1','compte local créé côté serveur (mot de passe provisoire à changer)');
ok(await pg.evaluate(()=>!!localStorage.getItem('egl_members_premigration')&&localStorage.getItem('egl_srvmode')==='1'),'copie de sécurité conservée + mode serveur activé');
await pg.click('#srvEnd');await pg.waitForTimeout(1500);
const ls=await pg.evaluate(()=>localStorage.getItem('egl_v2')||'');ok(!/Kalala|Mutombo|Ilunga/.test(ls),'après migration : aucun nom de membre dans egl_v2');
// ré-exécution : aucun doublon
await pg.evaluate(()=>{localStorage.removeItem('egl_members_premigration')});
const r=await pg.evaluate(async(a)=>{const t=JSON.parse(sessionStorage.getItem('egl_utok')).t;const x=await fetch('/api/membres.php?a=import',{method:'POST',headers:{Authorization:'Bearer '+a,'X-User-Token':t,'Content-Type':'application/json'},body:JSON.stringify({records:[{id:'old1',nom:'Marie Kalala',tel:'0811111111'}]})});return x.json()},API);
ok(r.crees===0&&r.deja_presents===1&&psql(`SELECT count(*) FROM members WHERE church_id=${A}`)==='3','réimport : 0 création, aucun doublon');
console.log('erreurs page :',errs.slice(0,3));await br.close();console.log(`\n${n-fail}/${n}`);process.exit(fail?1:0)})();
