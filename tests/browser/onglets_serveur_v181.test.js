// V1.81 — Mode serveur, DEUX ONGLETS ouverts : l'enregistrement d'un onglet ne doit ni vider la liste des membres de l'autre,
// ni faire apparaître « fiches membres supprimées », ni vider le menu, ni supprimer quoi que ce soit sur le serveur.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Util#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM members WHERE legacy_id LIKE 'c81t%';DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c81t_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c81t_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'c81t_%'; DELETE FROM users WHERE login LIKE 'c81t_%'; DELETE FROM login_attempts WHERE login LIKE 'c81t_%'`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'C81 fed','C81F','c81fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'C81 district','c81dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise C81','egl:egliset81c' FROM districts WHERE legacy_id='c81dist' ON CONFLICT DO NOTHING`);
const CH=+psql(`SELECT id FROM churches WHERE legacy_id='egl:egliset81c'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('c81t_admin','${hash(PW)}','Admin c81t',(SELECT id FROM roles WHERE code='admin'),${CH},false)`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'membres',true,true,true,true FROM users WHERE login='c81t_admin'`);
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1300,height:900}});
await ctx.addInitScript(([a])=>{window.alert=m=>{(window.__als=window.__als||[]).push(String(m).slice(0,200))};try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
const mk=async()=>{const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));await pg.goto(URL_);await pg.waitForTimeout(900);await pg.evaluate(()=>loginUI());await pg.fill('#lg','c81t_admin');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(3000);return pg};
const st=p=>p.evaluate(()=>({nm:db.membres.length,snap:__srv.snap.size,secs:document.querySelectorAll('nav#nav .v55sec').length,als:(window.__als||[]).slice(),mem:can('membres'),pw:!!(db.users.find(u=>u.login==='c81t_admin')||{}).pw}));
const A=await mk();
await A.evaluate(()=>{for(let i=0;i<7;i++)db.membres.push({id:'c81t'+i,nom:'Nom81 '+i,prenom:'Pre'+i,statut:'Membre',sexe:'M',eglise:db.eg.nom||''});save()});await A.waitForTimeout(2500);
const s0=await st(A);ok(s0.snap>=7&&+psql(`SELECT count(*) FROM members WHERE legacy_id LIKE 'c81t%'`)===7,'onglet A : 7 membres enregistrés sur le serveur');
const B=await mk();const sb=await st(B);ok(sb.nm>=7,'onglet B (même navigateur) : membres chargés depuis le serveur ('+sb.nm+')');
for(let r=0;r<3;r++){await B.evaluate(()=>{db.set.c81b=(db.set.c81b||0)+1;save()});await B.waitForTimeout(1200);await A.evaluate(()=>{db.set.c81a=(db.set.c81a||0)+1;save()});await A.waitForTimeout(1200)}
await B.evaluate(()=>{db.set.c81b=(db.set.c81b||0)+1;save()});await B.waitForTimeout(2000);
const sa=await st(A),sbb=await st(B);
ok(sa.nm===s0.nm,'onglet A : la liste des membres n’est PAS vidée par l’enregistrement de l’onglet B ('+s0.nm+' → '+sa.nm+')');
ok(sbb.nm>=7,'onglet B : liste intacte ('+sbb.nm+')');
ok(sa.secs===s0.secs&&sa.secs>=8&&sa.mem,'onglet A : le menu garde ses '+sa.secs+' sections et le module Membres reste autorisé');
ok(sa.pw,'onglet A : le compte garde son empreinte de mot de passe en mémoire');
// une modification dans A part au serveur sans message ni suppression
await A.evaluate(()=>{const m=db.membres.find(x=>x.id==='c81t3');m.nom='Nom81 modifie';save()});await A.waitForTimeout(2500);
const nm3=psql(`SELECT full_name FROM members WHERE legacy_id='c81t3'`);console.log('   valeur serveur :',nm3);
ok(/modifie/.test(nm3),'une modification faite dans A est bien enregistrée sur le serveur');
ok(+psql(`SELECT count(*) FROM members WHERE legacy_id LIKE 'c81t%'`)===7,'serveur : toujours 7 membres, AUCUNE suppression');
const fa=await st(A),fb=await st(B);
ok(![...fa.als,...fb.als].some(m=>/supprimées|n’a pas pu aboutir|Sauvegarde refusée/.test(m)),'aucun message d’erreur ni « fiches supprimées » dans les deux onglets '+JSON.stringify([...fa.als,...fb.als]).slice(0,200));
ok(A.errs.length===0&&B.errs.length===0,'aucune erreur JavaScript '+[...A.errs,...B.errs].join('|'));
await br.close();clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
