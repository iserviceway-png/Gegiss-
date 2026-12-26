// V1.97 — Mouvements internes : le nom du mouvement indique la provenance (École du Sabbat, Développement, don d'une personne) et « Par » = responsable du transfert.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'v97_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'v97_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'v97_%'; DELETE FROM users WHERE login LIKE 'v97_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'V97 fed','V97F','v97fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'V97 district','v97dist' FROM federations WHERE legacy_id='v97fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise V97 Alpha','egl:v97a' FROM districts WHERE legacy_id='v97dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:v97a'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('v97_admin','${hash(PW)}','Admin V97',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','v97_admin');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
let html=await p.evaluate(()=>{const E=curEgl();db.transferts=db.transferts||[];
 db.transferts.push({id:'t1',egl:E,src:'ecole',dst:'caisse',dev:'USD',montant:50,date:'2026-11-20',motif:'Offrande classe',par:'Sec Ecole',ts:1,type:'ecole'},
  {id:'t2',egl:E,src:'developpement',dst:'caisse',dev:'USD',montant:70,date:'2026-11-21',motif:'Fonds projet',responsable:'Resp Dev',par:'Admin V97',ts:2,type:'developpement'},
  {id:'t3',egl:E,src:'banque',dst:'caisse',dev:'USD',montant:20,date:'2026-11-22',motif:'Don reçu',donateur:'Jean Mukendi',par:'Tresorier',ts:3,type:'double'},
  {id:'t4',egl:E,src:'caisse',dst:'banque',dev:'USD',montant:10,date:'2026-11-23',motif:'Equilibre',par:'Tresorier',ts:4,type:'double'});
 return [trBox(),window.trBox()]});
const h2=html[1];html=html[0];
if(process.env.DBG)console.log(String(html).slice(0,700));ok(/<th>Mouvement</.test(html),'colonne « Mouvement » présente');
ok(/provenant de École du Sabbat : École du Sabbat → Caisse/.test(html),'provenance École du Sabbat mentionnée');
ok(/provenant de Développement : Développement → Caisse/.test(html),'provenance Développement mentionnée');
ok(/Don de Jean Mukendi/.test(html),'don d\'une personne : le nom du donateur est mentionné');
ok(/Transfert interne : Caisse → Banque/.test(html),'transfert interne ordinaire conservé');
ok(/<td>Resp Dev</.test(html)&&/<td>Sec Ecole</.test(html)&&!/<td>Admin V97</.test(html),'« Par » = responsable qui a fait le transfert');
ok(/Source<\/th><th>Destination<\/th><th>Montant<\/th><th>Motif/.test(h2)&&/Mouvement<\/th>/.test(h2)&&/provenant de Développement/.test(h2)&&/<td>Resp Dev<\/td>/.test(h2),'tableau « Mouvements internes » : colonnes d\'origine conservées + Mouvement + Par');
ok(errs.length===0,'aucune erreur JS ('+errs.length+')');
clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
