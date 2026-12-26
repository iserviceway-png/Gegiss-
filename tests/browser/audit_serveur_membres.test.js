// V1.75 — Mode serveur, utilisateur autorisé : boutons du module Membres identiques à ceux de l'administrateur (selon droits), stables (changement de page, actualisation),
// navigation complète sans récursion, et aucune rafale de requêtes au repos.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Util#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM members WHERE legacy_id LIKE 'c75%';DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c75_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c75_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'c75_%'; DELETE FROM users WHERE login LIKE 'c75_%'; DELETE FROM login_attempts WHERE login LIKE 'c75_%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'C75 fed','C75F','c75fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'C75 district','c75dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise C75','egl:egliset75c' FROM districts WHERE legacy_id='c75dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:egliset75c'`);
const mk=(l,role)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('${l}','${hash(PW)}','Nom ${l}',(SELECT id FROM roles WHERE code='${role}'),${A},false)`);
mk('c75_admin','admin');mk('c75_full','secretaire');mk('c75_view','secretaire');
const R=(l,v,a,e,d)=>psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'membres',${v},${a},${e},${d} FROM users WHERE login='${l}'`);
R('c75_admin','true','true','true','true');R('c75_full','true','true','true','true');R('c75_view','true','false','false','false');
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{
const br=await chromium.launch();
async function session(login){const ctx=await br.newContext({viewport:{width:1300,height:900}});const pg=await ctx.newPage();const errs=[],reqs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('request',r=>{if(/\/api\//.test(r.url()))reqs.push(Date.now())});
  await ctx.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
  await pg.goto(URL_);await pg.waitForTimeout(900);await pg.evaluate(()=>loginUI());await pg.fill('#lg',login);await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(2500);
  await pg.evaluate(()=>{window.alert=()=>{}});return{pg,errs,reqs}}
const btns=async pg=>{await pg.evaluate(()=>go('membres'));await pg.waitForTimeout(800);return pg.evaluate(()=>[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).filter(Boolean).sort().join('|'))};
const S={};for(const l of ['c75_admin','c75_full','c75_view'])S[l]=await session(l);
const bA=await btns(S.c75_admin.pg),bF=await btns(S.c75_full.pg),bV=await btns(S.c75_view.pg);
ok(bA.length>0&&bA===bF,'Membres : l\'utilisateur avec tous les droits voit exactement les mêmes boutons que l\'administrateur ('+bA.split('|').length+' boutons)');
const aV=bA.split('|').length,vV=bV.split('|').length;
ok(vV>0&&vV<aV,'Membres : l\'utilisateur en lecture seule voit moins de boutons ('+vV+' < '+aV+') — droits respectés');
ok(!/Ajouter|Nouveau membre/i.test(bV)&&/Ajouter|Nouveau membre|\+ Membre/i.test(bA),'Membres : « Ajouter » absent en lecture seule, présent avec le droit');
// stabilité : changement de page, actualisation
const pg=S.c75_full.pg;
await pg.evaluate(()=>{go('accueil');go('finance')});await pg.waitForTimeout(500);ok(await btns(pg)===bA,'boutons identiques après changement de page');
await pg.evaluate(()=>{for(let i=0;i<20;i++){go('membres');go('accueil')}});ok(await btns(pg)===bA,'boutons identiques après 40 changements de page enchaînés');
await pg.reload();await pg.waitForTimeout(2500);
let after=await pg.evaluate(()=>{try{return !!me}catch(e){return false}});
if(!after){await pg.evaluate(()=>loginUI());await pg.fill('#lg','c75_full');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(2500)}
await pg.evaluate(()=>{window.alert=()=>{}});ok(await btns(pg)===bA,'boutons identiques après actualisation de la page');
// ajout réel + recherche
await pg.evaluate(()=>{db.membres.push({id:'c75m1',egl:me.eglise||'',nom:'C75 Gamma',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:Date.now()});save()});await pg.waitForTimeout(1500);
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='c75m1'`)==='1','ajout par l\'utilisateur autorisé : enregistré sur le serveur');
await S.c75_admin.pg.evaluate(()=>__srv.reload());const refA=await btns(S.c75_admin.pg);
ok(await btns(pg)===refA&&refA.length>bA.length,'boutons identiques à ceux de l\'administrateur après l\'ajout ('+refA.split('|').length+' boutons, fiche incluse)');
// navigation complète, récursion, rafale
const views=await pg.evaluate(()=>Object.keys(V).filter(v=>can(v)));const e0=S.c75_full.errs.length;
for(let r=0;r<2;r++)for(const v of views){await pg.evaluate(x=>go(x),v);await pg.waitForTimeout(20)}
await pg.waitForTimeout(1500);
ok(S.c75_full.errs.length===e0,'navigation complète ('+views.length+' écrans × 2) en mode serveur : aucune erreur JS ('+S.c75_full.errs.slice(e0,e0+2).join(' | ')+')');
ok(!S.c75_full.errs.some(e=>/recursion|call stack/i.test(e)),'aucune récursion (Too much recursion / call stack)');
S.c75_full.reqs.length=0;await pg.waitForTimeout(10000);
ok(S.c75_full.reqs.length<=30,'au repos pendant 10 s : '+S.c75_full.reqs.length+' requêtes (pas de rafale)');
ok(await btns(pg)===refA,'boutons toujours présents et identiques après la navigation et le repos');
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
