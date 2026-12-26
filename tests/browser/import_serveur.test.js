// V1.68 (étape 3, B4) — navigateur réel : import de fichier en mode serveur = fusion seulement, sécurisé.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_requests WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b70A'); DELETE FROM member_access WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b70A');
 DELETE FROM data_trash WHERE entity='membres'; DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id='b70A');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b70_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b70_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b70_%'; DELETE FROM users WHERE login LIKE 'b70_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B70 fed','B70F','b70fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B70 district','b70dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B70','b70A' FROM districts WHERE legacy_id='b70dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b70A'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('b70_admin','${hash(PW)}','Admin B70',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
execSync('rm -rf /tmp/gegiss_rl');


const wait=async(f,ms=12000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await new Promise(r=>setTimeout(r,300))}return false};
(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const dl=[];p.on('dialog',d=>{dl.push(d.type()+':'+d.message());d.accept()});
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','b70_admin');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
ok(await p.evaluate(()=>!!me),'connexion serveur');
await p.evaluate(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m))});const AL=()=>p.evaluate(()=>window.__al);
const egl=await p.evaluate(()=>me.eglise||db.eg.nom);
const cnt=()=>+psql(`SELECT count(*) FROM members WHERE church_id=${A}`);
await p.evaluate(e=>{for(let i=1;i<=8;i++)db.membres.push({id:'b70m'+i,egl:e,nom:'Membre Original '+i,tel:'08999900'+i,sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:'t',ts:Date.now()});save()},egl);
ok(await wait(()=>cnt()===8),'8 membres créés sur le serveur ('+cnt()+')');
const nUsers0=+psql(`SELECT count(*) FROM users WHERE church_id=${A}`);const lu0=await p.evaluate(()=>db.users.length);
// --- fichier piégé
const fichier={format:'gegiss-sauvegarde',created:Date.now(),church:egl,db:{users:[{id:'uevil',login:'evil',role:'admin',nom:'Evil',pw:'x',pwd:'x',pinh:'x'}],membres:[
 {id:'b70new',egl:egl,nom:'Nouveau Du Fichier',tel:'0888',sexe:'F',statut:'Membre',categorie:'Femmes',date:'2026-02-02',par:'f',ts:1,pinh:'SECRETHASH',pin:'1234',pwd:'zzz',qrKey:'K'},
 {id:'b70m1',egl:egl,nom:'PIRATE ECRASE',tel:'0',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:'t',ts:1},
 {id:'b70autre',egl:'Autre Eglise Inconnue',nom:'Autre Eglise',tel:'0',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:'t',ts:1}],set:{},entrees:[],sorties:[]}};
require('fs').writeFileSync('/tmp/b70_file.json',JSON.stringify(fichier));
await p.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='b70f';i.onchange=function(){DataVault.importFile(this)};document.body.appendChild(i)});
await p.setInputFiles('#b70f','/tmp/b70_file.json');await p.waitForSelector('#vi_m',{timeout:8000});
ok(await p.evaluate(()=>!document.getElementById('vi_r')),'le bouton « Remplacer » est ABSENT en mode serveur');
ok(/fusion uniquement/i.test(await p.evaluate(()=>document.getElementById('vaultMod').innerText)),'message : fusion uniquement, rien supprimé ni remplacé');
await p.click('#vi_m');await p.waitForTimeout(500);
ok(await wait(()=>cnt()===9),'fusion : le nouveau membre est ajouté sur le serveur ('+cnt()+')');
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='b70autre'`)==='0','membre d\'une autre église (selon le fichier) : non importé');
ok(psql(`SELECT full_name FROM members WHERE legacy_id='b70m1' AND church_id=${A}`).includes('Original 1'),'fiche existante : NON écrasée par le fichier');
const nd=psql(`SELECT extra::text FROM members WHERE legacy_id='b70new' AND church_id=${A}`);
ok(nd!==''&&!/SECRETHASH|pinh|"pin"|zzz|qrKey/.test(nd),'secrets du fichier (pinh/pin/pwd/qrKey) non importés');
ok(+psql(`SELECT count(*) FROM users WHERE church_id=${A}`)===nUsers0&&psql(`SELECT count(*) FROM users WHERE login='evil'`)==='0','aucun compte importé côté serveur');
ok(await p.evaluate(()=>!db.users.some(u=>u.login==='evil')),'aucun compte importé localement');
// --- anciens chemins
await p.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='b70g';i.onchange=function(){imp(this)};document.body.appendChild(i);const j=document.createElement('input');j.type='file';j.id='b70h';j.onchange=function(){imp0(this)};document.body.appendChild(j)});
const before=cnt();dl.length=0;
{const c2=await br.newContext();const p2=await c2.newPage();const dl2=[];p2.on('dialog',d=>{dl2.push(d.message());d.accept()});await c2.addInitScript(([a])=>{try{localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}catch(e){}},[API]);
 await p2.goto(URL_);await p2.waitForTimeout(900);await p2.evaluate(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m));loginUI();const j=document.createElement('input');j.type='file';j.id='b70h';j.onchange=function(){imp0(this)};document.body.appendChild(j)});await p2.setInputFiles('#b70h','/tmp/b70_file.json');await p2.waitForTimeout(800);
 ok((await p2.evaluate(()=>window.__al)).some(x=>/avant connexion est désactivée/.test(x))&&cnt()===before&&!(await p2.evaluate(()=>document.getElementById('vaultMod'))),'import avant connexion (écran de connexion) : refusé');await c2.close()}
await p.setInputFiles('#b70g','/tmp/b70_file.json');await p.waitForSelector('#vi_m',{timeout:8000});
ok(await p.evaluate(()=>!document.getElementById('vi_r')),'ancien import « Paramètres » : redirigé vers la fusion (pas de remplacement)');
await p.click('#vi_c');
// --- fichier invalide
dl.length=0;await p.evaluate(()=>{document.getElementById('b70f').value=''});require('fs').writeFileSync('/tmp/b70_bad.json','{"format":"gegiss-sauvegarde","db":{"membres":[]}}');await p.setInputFiles('#b70f','/tmp/b70_bad.json');await p.waitForTimeout(800);
ok((await AL()).some(x=>/invalide/i.test(x))&&cnt()===before,'fichier invalide : refusé, données conservées');
// --- garde-fou suppression de masse
dl.length=0;await p.evaluate(()=>{db.membres.length=0;save()});
await p.waitForTimeout(3500);
ok(cnt()===before,'suppression de masse simulée : AUCUNE fiche supprimée sur le serveur ('+cnt()+'/'+before+')');
ok((await AL()).some(x=>/rien n.a été supprimé/.test(x)),'avertissement affiché à l\'utilisateur');
ok(await wait(()=>true)&&await p.evaluate(()=>(db.membres||[]).length)>=before,'la liste du serveur est rétablie dans l\'application');
ok(psql(`SELECT count(*) FROM data_trash WHERE entity='membres' AND church_id=${A}`)==='0','rien n\'est parti à la corbeille');
// suppression individuelle légitime toujours possible
await p.evaluate(()=>{const i=db.membres.findIndex(m=>m.id==='b70m8');db.membres.splice(i,1);save()});
ok(await wait(()=>cnt()===before-1),'suppression individuelle légitime : toujours possible ('+cnt()+')');

await br.close();console.log(`\n${n-fail}/${n} réussis`);process.exit(fail?1:0)})();