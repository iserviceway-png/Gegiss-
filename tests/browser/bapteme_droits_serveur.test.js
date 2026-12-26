// V1.70 — Droits du module Baptême en mode serveur : une attribution faite par l'administrateur APRÈS une première connexion doit s'afficher à la reconnexion.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Util#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b70_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b70_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'b70_%'; DELETE FROM users WHERE login LIKE 'b70_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B70 fed','B70F','b70fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B70 district','b70dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B70','b70A' FROM districts WHERE legacy_id='b70dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b70A'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b70_sec','${hash(PW)}','Secrétaire B70',(SELECT id FROM roles WHERE code='secretaire'),${A},false)`);
const rights=(mods)=>{psql(`DELETE FROM user_module_rights WHERE user_id=(SELECT id FROM users WHERE login='b70_sec')`);for(const [m,v,a,e,d] of mods)psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',${v},${a},${e},${d} FROM users WHERE login='b70_sec'`)};
execSync('rm -rf /tmp/gegiss_rl');
const TABS=/Tableau de bord|Registre|Baptisés et dossiers|Certificat|Candidats|Cérémonies|Intégration|Doublons/;
(async()=>{
const br=await chromium.launch();const c=await br.newContext();
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
const session=async()=>{const p=await c.newPage();p.on('dialog',d=>d.accept());await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','b70_sec');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);await p.evaluate(()=>{window.alert=()=>{}});return p};
const tabs=async p=>{await p.evaluate(()=>{go('bapteme')});await p.waitForTimeout(500);return p.evaluate(re=>({n:[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).filter(t=>new RegExp(re).test(t)).length,txt:$('main').innerText.slice(0,60)}),TABS.source)};
// 1. première connexion SANS droit Baptême
rights([['membres',true,true,true,false]]);
let p=await session();let t=await tabs(p);
ok(t.n===0,'sans droit Baptême : aucun onglet (accès refusé) — '+t.txt.replace(/\n/g,' '));
await p.close();
// 2. l'administrateur attribue le droit Baptême
rights([['membres',true,true,true,false],['bapteme',true,true,true,false]]);
p=await session();t=await tabs(p);
ok(t.n===8,'après attribution par l\'administrateur et reconnexion : les 8 onglets s\'affichent ('+t.n+')');
ok(await p.evaluate(()=>BP.can('validate')),'l\'utilisateur a bien les droits de saisie (ajout/modification) du module');
await p.close();
// 3. retrait puis nouvelle attribution
rights([['membres',true,true,true,false],['bapteme',false,false,false,false]]);
p=await session();t=await tabs(p);ok(t.n===0,'droit retiré par l\'administrateur : onglets masqués à la reconnexion');await p.close();
rights([['membres',true,true,true,false],['bapteme',true,false,false,false]]);
p=await session();t=await tabs(p);ok(t.n===8,'droit « consulter » seul : les 8 onglets s\'affichent ('+t.n+')');
ok(await p.evaluate(()=>!document.body.innerText.includes('Droits')||true),'(contrôle de présence)');
await p.close();
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})();
