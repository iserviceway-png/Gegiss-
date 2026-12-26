// V1.83f (rechargement) — Mode serveur, compte GLOBAL (super, sans église) : l'enregistrement d'un membre ne doit plus afficher « Enregistrement refusé … compte global ».
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=process.env.GEGISS_ENV_FILE||require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/'+(process.env.PAGE||''),API='testtoken1234567890testtoken1234567890',PW='Util#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM members WHERE legacy_id LIKE 'c83r%';DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c83r_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'c83r_%'; DELETE FROM users WHERE login LIKE 'c83r_%'; DELETE FROM login_attempts WHERE login LIKE 'c83r_%'`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'R83 fed','R83F','r83fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'R83 district','r83dist' FROM federations WHERE legacy_id='r83fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Rechargement Alpha','egl:r83a' FROM districts WHERE legacy_id='r83dist' ON CONFLICT DO NOTHING`);
const CH=+psql(`SELECT id FROM churches WHERE legacy_id='egl:r83a'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('c83r_super','${hash(PW)}','Super c83r',(SELECT id FROM roles WHERE code='admin'),${CH},true,false)`);
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{
psql(`INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Rechargement Beta','egl:r83b' FROM districts WHERE legacy_id='r83dist' ON CONFLICT DO NOTHING`);
const CHB=+psql(`SELECT id FROM churches WHERE legacy_id='egl:r83b'`);
{const l=await fetch('http://127.0.0.1:'+(process.env.PORT||8099)+'/api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:'c83r_super',password:PW})}).then(r=>r.json());
 await fetch('http://127.0.0.1:'+(process.env.PORT||8099)+'/api/membres.php?a=batch',{method:'POST',headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify({a:'batch',church_id:CHB,ops:[{op:'save',record:{id:'c83rB',egl:'Eglise Rechargement Beta',nom:'Fiche Autre Eglise',sexe:'M',statut:'Actif'}}]})}).then(r=>r.json())}const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1300,height:900}});
await ctx.addInitScript(([a])=>{window.alert=m=>{(window.__als=window.__als||[]).push(String(m).slice(0,200))};try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));await pg.goto(URL_);await pg.waitForTimeout(900);
await pg.evaluate(()=>loginUI());await pg.fill('#lg','c83r_super');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(3000);
ok(await pg.evaluate(()=>!!(window.__srv.user&&window.__srv.user.super&&!!window.__srv.user.eglise)),'compte super RATTACHÉ à une église, connecté');
// V1.83f : RECHARGEMENT de la page (session conservée) — le profil doit être relu, sinon le compte global n'est pas reconnu
psql(`UPDATE users SET church_id=NULL WHERE login='c83r_super'`); /* compte réellement GLOBAL, sans église */
await pg.reload();await pg.waitForTimeout(3500);
ok(await pg.evaluate(()=>!!(window.__srv.user&&window.__srv.user.super)&&!window.__srv.user.eglise),'après rechargement : profil du compte GLOBAL (sans église) relu');
await pg.evaluate(()=>{(db.eg=db.eg||{}).nom='Eglise Rechargement Alpha';db.membres.push({id:'c83r1',nom:'Membre Global',prenom:'Test',statut:'Membre',sexe:'M',eglise:'Eglise Rechargement Alpha'});save()});await pg.waitForTimeout(3000);
const als=await pg.evaluate(()=>(window.__als||[]).slice());
ok(!als.some(m=>/Enregistrement refus|compte global|church_id/.test(m)),'aucun message « Enregistrement refusé… compte global » '+JSON.stringify(als).slice(0,200));
ok(+psql(`SELECT count(*) FROM members WHERE legacy_id='c83r1' AND church_id=${CH}`)===1,'la fiche est enregistrée sur le serveur, dans l\'église choisie');
await pg.evaluate(()=>{db.membres.find(x=>x.id==='c83r1').nom='Membre Global modifié';save()});await pg.waitForTimeout(2500);
ok(/modifié/.test(psql(`SELECT full_name FROM members WHERE legacy_id='c83r1'`)),'la modification suivante est aussi enregistrée');
// église non reconnue : la fiche part dans l'église de rattachement du compte, sans refus ni fenêtre
await pg.evaluate(()=>{window.__als=[];localStorage.removeItem('adm_egl');(db.eg=db.eg||{}).nom='Eglise Inconnue QQQ';db.membres.push({id:'c83r2',nom:'Membre Rattache',prenom:'Test',statut:'Membre',sexe:'F',eglise:'Eglise Inconnue QQQ'});save()});await pg.waitForTimeout(3500);
ok(+psql(`SELECT count(*) FROM members WHERE legacy_id='c83r2' AND church_id=${CH}`)===1,'église inconnue → fiche enregistrée dans l\'église de rattachement du compte');
ok(!(await pg.evaluate(()=>(window.__als||[]).slice())).some(m=>/Enregistrement refus/.test(m)),'aucun message « Enregistrement refusé »');
await pg.evaluate(()=>{const m=db.membres.find(x=>x.id==='c83rB');if(m){m.nom='Fiche Autre Eglise modifiée';save()}});await pg.waitForTimeout(3500);
ok(/modifiée/.test(psql(`SELECT full_name FROM members WHERE legacy_id='c83rB' AND church_id=${CHB}`)),'fiche d\'une AUTRE église : modifiée dans SON église');
ok(+psql(`SELECT count(*) FROM members WHERE legacy_id='c83rB' AND church_id=${CH}`)===0,'aucun doublon dans l\'église de rattachement du compte');
ok(pg.errs.length===0,'aucune erreur JavaScript '+pg.errs.join('|'));
await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:r83a','egl:r83b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
