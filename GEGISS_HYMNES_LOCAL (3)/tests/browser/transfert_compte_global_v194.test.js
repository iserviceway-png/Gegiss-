// V1.94 — Transfert de membre avec un compte GLOBAL (super, sans église) : l'église d'origine de la fiche est envoyée (plus de refus « church_id »).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM member_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:t94%'); DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:t94%'); DELETE FROM members WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:t94%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 't94_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 't94_%'); UPDATE users SET created_by=NULL WHERE login LIKE 't94_%'; DELETE FROM users WHERE login LIKE 't94_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'T94 fed','T94F','t94fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'T94 district','t94dist' FROM federations WHERE legacy_id='t94fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise T94 Alpha','egl:t94a' FROM districts WHERE legacy_id='t94dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise T94 Beta','egl:egliset94beta' FROM districts WHERE legacy_id='t94dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:t94a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:egliset94beta'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('t94_super','${hash(PW)}','Super t94',(SELECT id FROM roles WHERE code='admin'),NULL,true,false)`);
for(const m of ['membres','finance'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='t94_super'`);
execSync('rm -rf /tmp/gegiss_rl');
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
(async()=>{
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
const st422=[];p.on('response',r=>{if(/paiements\.php/.test(r.url())&&r.status()===422)st422.push(r.url())});
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(URL_);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','t94_super');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m));window.ensAsk=async()=>true});
ok(await p.evaluate(()=>!!window.__srv.user&&window.__srv.user.super&&!window.__srv.user.eglise),'compte global (sans église) connecté');
await p.evaluate(()=>{db.membres.push({id:'t94m1',egl:'Eglise T94 Alpha',nom:'T94 Alpha',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:'x',ts:Date.now()})});
await p.evaluate(()=>save());
const cnt=()=>+psql(`SELECT count(*) FROM member_transfers WHERE church_id=${A}`);
ok(await until(()=>psql(`SELECT count(*) FROM members WHERE legacy_id='t94m1' AND church_id=${A}`)==='1'),'membre synchronisé dans l\'église Alpha');
await p.evaluate(()=>{db.docs.push({id:'d94',ref:'DOC-d94',egl:'Eglise T94 Alpha',type:'Lettre de transfert',sens:'Sortant',objet:'Transfert T94',contenu:'x',mb:'T94 Alpha',destE:'Eglise T94 Beta',att:['p'],date:today(),st:'Validé',approved:true,sec:'x',mode:'Directe',approvalRequired:true,h:[],trf:{mid:'t94m1',mb:'T94 Alpha',dest:'Eglise T94 Beta'}});save()});
await p.evaluate(()=>{window.__al=[];for(let i=0;i<3;i++)trfActivate(db.docs.find(x=>x.id==='d94'))});
await until(()=>cnt()===1);await p.waitForTimeout(2500);
ok(cnt()===1,'compte global : transfert exécuté UNE fois ('+cnt()+')');
ok(!(await p.evaluate(()=>window.__al)).some(m=>/NON exécuté|church_id/.test(m)),'aucune alerte « church_id / NON exécuté »');
ok(psql(`SELECT status FROM members WHERE legacy_id='t94m1' AND church_id=${A}`)==='Transféré','membre « Transféré » côté serveur');
ok(psql(`SELECT to_church_id FROM member_transfers WHERE church_id=${A} LIMIT 1`)===String(B),'église de destination = Beta');
// sans church_id : toujours refusé par le serveur
const rr=await p.evaluate(async()=>{const o=JSON.parse(sessionStorage.getItem('egl_utok')||sessionStorage.getItem(Object.keys(sessionStorage).find(k=>/utok|ut$/i.test(k))||'x')||'null');const c=JSON.parse(localStorage.getItem('egl_api'));const r=await fetch(c.base+'membres.php?a=transfer',{method:'POST',headers:{'Authorization':'Bearer '+c.token,'X-User-Token':o&&o.t,'Content-Type':'application/json'},body:JSON.stringify({a:'transfer',id:'t94m1',to_church_name:'Eglise T94 Beta',idem:'T94:raw'})});return r.status});
ok(rr===422,'sans church_id, le serveur refuse toujours (422) — jamais deviné');
// paiements staff : plus de 422 pour le compte global
await p.waitForTimeout(6000);
ok(st422.length===0,'paiements.php staff_* : aucune réponse 422 pour le compte global ('+st422.length+')');
ok(!errs.some(e=>/recursion|call stack/i.test(e)),'aucune erreur JS ('+errs.length+')');
clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
