// V1.64 — navigateur réel : mode serveur, membres, droits, absence de données sensibles dans le stockage local.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM data_trash WHERE entity='membres'; DELETE FROM members WHERE legacy_id LIKE 'b64%' OR church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'b64%' OR nom='Eglise B64 mig');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b64_%' OR login LIKE 'loc_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'b64_%' OR login LIKE 'loc_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'b64_%' OR login LIKE 'loc_%'; DELETE FROM users WHERE login LIKE 'b64_%' OR login LIKE 'loc_%'; DELETE FROM login_attempts;`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'B64 fed','B64F','b64fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'B64 district','b64dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise B64','b64A' FROM districts WHERE legacy_id='b64dist' ON CONFLICT DO NOTHING;`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='b64A'`);
const mk=(l,role,must)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('${l}','${hash(PW)}','Nom ${l}',(SELECT id FROM roles WHERE code='${role}'),${A},${!!must})`);
mk('b64_admin','admin');mk('b64_lect','secretaire');
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'membres',true,false,false,false FROM users WHERE login='b64_lect'`);
execSync('rm -rf /tmp/gegiss_rl');
(async()=>{
const br=await chromium.launch();const ctx=await br.newContext();const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
pg.on('dialog',d=>{errs.push('DIALOG:'+d.message());d.accept()});
await ctx.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
const doLogin=async(l,p,via)=>{await pg.goto(URL_);await pg.waitForTimeout(900);
  if(via==='rl'){await pg.evaluate(()=>memberUI());await pg.fill('#rl_l',l);await pg.fill('#rl_p',p);await pg.evaluate(()=>rlLogin())}
  else{await pg.evaluate(()=>loginUI());await pg.fill('#lg',l);await pg.fill('#pw',p);await pg.evaluate(()=>login())}
  await pg.waitForTimeout(2500)};
// 1. connexion locale par défaut inopérante
await doLogin('admin','admin123');
ok(await pg.evaluate(()=>typeof me==='undefined'||!me),'admin/admin123 local refusé en mode serveur');
// 2. connexion serveur admin
await doLogin('b64_admin',PW);
ok(await pg.evaluate(()=>!!me&&me.login==='b64_admin'||(me&&me.nom)),'connexion serveur : session ouverte');
ok(await pg.evaluate(()=>!!sessionStorage.getItem('egl_utok')),'jeton utilisateur en sessionStorage');
// 3. ajout d'un membre via db + save()
await pg.evaluate(()=>{db.membres.push({id:'b64m1',egl:me.eglise||'',nom:'Test Browser Un',tel:'0812345678',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:Date.now()});save()});
await pg.waitForTimeout(1200);
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='b64m1'`)==='1','membre ajouté arrive sur le serveur');
// 4. aucune donnée membre dans le stockage navigateur
const ls=await pg.evaluate(()=>JSON.stringify(Object.assign({},localStorage))+JSON.stringify(Object.assign({},sessionStorage)));
console.log(await pg.evaluate(()=>{const r=[];for(const s of[localStorage,sessionStorage])for(const k in s){if(typeof s[k]!=='string')continue;const i=s[k].search(/Test Browser Un|0812345678/);if(i>=0)r.push(k+':'+s[k].slice(Math.max(0,i-80),i+50))}return r}));ok(!ls.includes('Test Browser Un')&&!ls.includes('0812345678'),'aucun nom/téléphone de membre dans localStorage/sessionStorage');
// 5. modification
await pg.evaluate(()=>{db.membres.find(m=>m.id==='b64m1').tel='0899999999';save()});await pg.waitForTimeout(1200);
ok(psql(`SELECT phone FROM members WHERE legacy_id='b64m1'`)==='0899999999','modification enregistrée');
// 6. rechargement : données relues du serveur
await pg.reload();await pg.waitForTimeout(2000);
ok(await pg.evaluate(()=>db.membres.some(m=>m.id==='b64m1'&&m.tel==='0899999999')),'après rechargement : membre relu depuis le serveur');
// 7. suppression par le VRAI chemin de l'interface (del) — la fiche complète ne doit pas être recopiée dans le navigateur
await pg.evaluate(()=>{window.ensAsk=async()=>true});
await pg.evaluate(()=>{db.membres.push({id:'b64m5',egl:me.eglise||'',nom:'Zacharie Supprimable',tel:'0877665544',sexe:'M',statut:'Membre',ts:Date.now()});save()});await pg.waitForTimeout(1200);
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='b64m5'`)==='1','fiche de test créée sur le serveur');
await pg.evaluate(()=>del('membres','b64m5'));await pg.waitForTimeout(1500);
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='b64m5'`)==='0'&&psql(`SELECT count(*) FROM data_trash WHERE entity_id='b64m5'`)==='1','suppression par l\'interface : retirée du serveur + copie restaurable en corbeille serveur');
const ls2=await pg.evaluate(()=>{let t='';for(const s of[localStorage,sessionStorage])for(let i=0;i<s.length;i++){const k=s.key(i);t+=k+'='+s.getItem(k)+'\n'}return t});
ok(!/Zacharie Supprimable|0877665544/.test(ls2),'suppression par l\'interface : AUCUN nom/téléphone du membre supprimé dans localStorage/sessionStorage');
ok(await pg.evaluate(()=>(db.trash||[]).some(x=>x.c==='membres'&&x.r&&x.r.id==='b64m5')),'la corbeille de l\'écran (mémoire) contient la fiche : la restauration reste possible');
await pg.evaluate(()=>{const e=db.trash.find(x=>x.c==='membres'&&x.r.id==='b64m5');db.membres.push(e.r);db.trash.splice(db.trash.indexOf(e),1);save()});await pg.waitForTimeout(1500);
ok(psql(`SELECT count(*) FROM members WHERE legacy_id='b64m5'`)==='1'&&psql(`SELECT count(*) FROM data_trash WHERE entity_id='b64m5'`)==='0','restauration depuis la corbeille de l\'écran : fiche de nouveau sur le serveur, copie de corbeille retirée');
await pg.evaluate(()=>{db.membres.splice(db.membres.findIndex(m=>m.id==='b64m5'),1);save()});await pg.waitForTimeout(1200);
// 7b. empreintes de mots de passe : aucune dans le stockage persistant
const pw=await pg.evaluate(()=>{const r={};for(const k of['egl_v2','egl_v2_backup']){const s=localStorage.getItem(k);if(!s){r[k]=null;continue}try{const o=JSON.parse(s);r[k]=(o.users||[]).filter(u=>u.pw!==undefined).length}catch(e){r[k]='?'}}return r});
ok(pw.egl_v2===0&&(pw.egl_v2_backup===0||pw.egl_v2_backup===null),'aucune empreinte de mot de passe dans egl_v2 ni egl_v2_backup (mode serveur)  '+JSON.stringify(pw));
ok(await pg.evaluate(async(p)=>{const u=db.users.find(x=>x.login==='b64_admin');return !!u&&pwOK(u,p)},PW),'les flux locaux (ré-authentification) fonctionnent encore : empreinte gardée en mémoire seulement');
await pg.reload();await pg.waitForTimeout(2200);
ok(await pg.evaluate(async(p)=>{const u=db.users.find(x=>x.login==='b64_admin');return !!u&&pwOK(u,p)}, PW),'après rechargement de la page : ré-authentification locale toujours possible (session)');
const idb=await pg.evaluate(async()=>{try{const dbs=await indexedDB.databases();let hit=false;for(const d of dbs){await new Promise(res=>{const q=indexedDB.open(d.name);q.onsuccess=()=>{const db=q.result;const names=[...db.objectStoreNames];if(!names.length){db.close();return res()}const tx=db.transaction(names,'readonly');let pend=names.length;names.forEach(n=>{const g=tx.objectStore(n).getAll();g.onsuccess=()=>{const t=JSON.stringify(g.result);if(/Test Browser|Zacharie|0877665544/.test(t))hit=true;if(--pend===0){db.close();res()}};g.onerror=()=>{if(--pend===0){db.close();res()}}})};q.onerror=()=>res()})}return hit}catch(e){return 'n/a'}});
ok(idb===false||idb==='n/a','IndexedDB : aucune fiche de membre supprimée/testée ('+idb+')');
// 8. lecteur : écriture refusée et rétablie
await pg.evaluate(()=>{sessionStorage.clear();localStorage.removeItem('egl_s')});
await pg.evaluate(()=>{try{out()}catch(e){}});
psql(`INSERT INTO members (church_id,full_name,legacy_id,extra) VALUES (${A},'Fiche Protegee','b64m2','{"id":"b64m2","nom":"Fiche Protegee"}')`);
await doLogin('b64_lect',PW,'rl');
ok(await pg.evaluate(()=>db.membres.some(m=>m.id==='b64m2')),'lecteur : voit les membres de son église');
await pg.evaluate(()=>{db.membres.find(m=>m.id==='b64m2').nom='Pirate';db.membres.push({id:'b64m3',nom:'Intrus Zed',egl:''});save()});await pg.waitForTimeout(1500);
ok(psql(`SELECT full_name FROM members WHERE legacy_id='b64m2'`)==='Fiche Protegee'&&psql(`SELECT count(*) FROM members WHERE legacy_id='b64m3'`)==='0','lecteur : modification et ajout refusés par le serveur');
ok(await pg.evaluate(()=>db.membres.find(m=>m.id==='b64m2').nom==='Fiche Protegee'&&!db.membres.some(m=>m.id==='b64m3')),'lecteur : fiches rétablies à l\'état serveur');
console.log('erreurs page :',errs.filter(e=>!e.startsWith('DIALOG')).slice(0,5));
console.log('dialogues :',errs.filter(e=>e.startsWith('DIALOG')).slice(0,5));
await br.close();console.log(`\n${n-fail}/${n}`);process.exit(fail?1:0)})();
