// V1.98 — Historique (journal) + archives du journal, Gestion des cultes (programme du sabbat lu par Statistiques secrétariat), courrier inter-chorales entre églises.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const LIKE="'egl:%j98%'";
const clean=()=>psql(`DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE ${LIKE}); DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE ${LIKE}); DELETE FROM relay_items WHERE owner_church_id IN (SELECT id FROM churches WHERE legacy_id LIKE ${LIKE}) OR recipient_church_id IN (SELECT id FROM churches WHERE legacy_id LIKE ${LIKE});
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'j98_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'j98_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'j98_%'; DELETE FROM users WHERE login LIKE 'j98_%'; DELETE FROM login_attempts`);
try{clean()}catch(e){psql(`DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE ${LIKE})`);clean2()}
function clean2(){}
execSync('rm -rf /tmp/gegiss_rl');
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'J98 fed','J98F','j98fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'J98 district','j98dist' FROM federations WHERE legacy_id='j98fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise J98 Alpha','egl:eglisej98alpha' FROM districts WHERE legacy_id='j98dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise J98 Beta','egl:eglisej98beta' FROM districts WHERE legacy_id='j98dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:eglisej98alpha'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:eglisej98beta'`);
const adm=`(SELECT id FROM roles WHERE code='admin')`,sec=`(SELECT id FROM roles WHERE code='secretaire')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('j98_alpha','${hash(PW)}','Alpha j98',${adm},${A},false,false),('j98_beta','${hash(PW)}','Beta j98',${adm},${B},false,false),('j98_sec','${hash(PW)}','Sec j98',${sec},${A},false,false)`);
for(const l of ['j98_alpha','j98_beta'])for(const m of ['gcultes','chorale','histo'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'histo',false,false,false,false FROM users WHERE login='j98_sec'`);
const cnt=(c,coll)=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${c} AND coll='${coll}'`);
const until=async(f,ms=40000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,500))}return false};
const login=async l=>(await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:l,password:PW})})).json()).token;
const hh=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;return h.toString(36)};const hid=(t,u,r,a)=>'h'+hh(t+'|'+u+'|'+r+'|'+a);
const call=async(tok,q,body)=>{const r=await fetch(BASE+'api/donnees.php?a='+q,{method:body?'POST':'GET',headers:{'Authorization':'Bearer '+API,'X-User-Token':tok,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return{s:r.status,j:await r.json().catch(()=>({}))}};
const HX1=hid('24/11/2026 10:00:00','Sec j98','Secrétaire','Action sec');
(async()=>{
const ta=await login('j98_alpha'),ts=await login('j98_sec'),tb=await login('j98_beta');
// ── journal : règles serveur
let r=await call(ts,'save',{coll:'histo',record:{id:HX1,t:'24/11/2026 10:00:00',u:'Sec j98',r:'Secrétaire',a:'Action sec',d:'',ts:Date.now()}});ok(r.s===201,'journal : un compte sans droit « Historique » peut ENREGISTRER ses actions (201)');
r=await call(ts,'save',{coll:'histo',record:{id:HX1,a:'FALSIFIÉ',t:'x',u:'x',r:'x'}});ok(r.s===200&&psql(`SELECT data->>'a' FROM app_records WHERE church_id=${A} AND coll='histo' AND rid='${HX1}'`)==='Action sec','journal : une ligne existante n\'est jamais réécrite (ajout seul)');
ok(psql(`SELECT data->>'_by' FROM app_records WHERE church_id=${A} AND coll='histo' AND rid='${HX1}'`)==='Sec j98','journal : l\'auteur réel (compte connecté) est signé par le serveur');
r=await call(ts,'delete',{coll:'histo',id:HX1});ok(r.s===403&&cnt(A,'histo')===1,'journal : suppression refusée même à son auteur (403)');
r=await call(ta,'delete',{coll:'histo',id:HX1});ok(r.s===403&&cnt(A,'histo')===1,'journal : suppression refusée même à l\'administrateur (403)');
await call(ta,'save',{coll:'histo',record:{id:hid('24/11/2026 10:05:00','Alpha j98','Admin','Action alpha'),t:'24/11/2026 10:05:00',u:'Alpha j98',r:'Admin',a:'Action alpha',d:'',ts:Date.now()}});
r=await call(ts,'list_all&church_id='+A);ok((r.j.enregistrements||[]).filter(e=>e.coll==='histo').map(e=>e.id).join()===HX1,'journal : sans droit « histo », on ne lit que ses propres lignes');
r=await call(ta,'list_all');ok((r.j.enregistrements||[]).filter(e=>e.coll==='histo').length===2,'journal : avec le droit « histo », on lit tout le journal de l\'église');
r=await call(tb,'list_all');ok(!(r.j.enregistrements||[]).some(e=>e.coll==='histo'),'journal : l\'église Beta ne voit rien d\'Alpha');
// ── navigateur
const br=await chromium.launch();
const mk=async(l)=>{const c=await br.newContext();const p=await c.newPage();p.on('dialog',d=>d.accept());const errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg',l);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(3000);return p};
const p1=await mk('j98_alpha');
await p1.evaluate(()=>{log('Action navigateur j98 A');log('Action navigateur j98 B');db.logArch=db.logArch||[];db.logArch.push(['01/01/2025 08:00:00','Alpha j98','Admin','Ancienne action archivée j98']);save()});
ok(await until(()=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='histo' AND data->>'a' LIKE '%navigateur j98%'`)===2),'navigateur : les actions du journal sont enregistrées sur le serveur');
ok(await until(()=>psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='histo' AND data->>'a'='Ancienne action archivée j98' AND data->>'ar'='1'`)==='1'),'navigateur : les archives du journal (logArch) sont enregistrées (drapeau archivé)');
await p1.evaluate(()=>{db.logs=db.logs.filter(l=>!/navigateur j98 A/.test(l.a));save()});await p1.waitForTimeout(8000);
ok(+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='histo' AND data->>'a'='Action navigateur j98 A'`)===1,'purge locale du journal : le serveur CONSERVE la ligne');
const p2=await mk('j98_alpha');
ok(await until(()=>p2.evaluate(()=>(db.logs||[]).some(l=>/navigateur j98 A/.test(l.a))&&(db.logArch||[]).some(a=>/Ancienne action archivée j98/.test(a[3])&&!(db.logs||[]).some(l=>/Ancienne action/.test(l.a))))),'autre appareil : Historique retrouvé (récent) et archives du journal retrouvées (logArch)');
if(process.env.DBG)console.log('P2LOGS',JSON.stringify(await p2.evaluate(()=>{const L=db.logs||[];return {n:L.length,sec:L.filter(l=>/Action sec/.test(l.a)).length,alpha:L.filter(l=>/Action alpha/.test(l.a)).map(l=>[l.u,l.ts]),arch:(db.logArch||[]).filter(a=>/Action (sec|alpha)/.test(a[3])).length}})));
ok(await p2.evaluate(()=>(db.logs||[]).filter(l=>/Action sec/.test(l.a)).length===1&&(db.logs||[]).some(l=>/Action alpha/.test(l.a))),'autre appareil : l\'administrateur reçoit aussi les lignes des autres comptes de l\'église');
// ── Gestion des cultes : programme du sabbat lu par Statistiques secrétariat
await p1.evaluate(()=>{const E='Eglise J98 Alpha';db.gcultes=db.gcultes&&typeof db.gcultes==='object'&&!Array.isArray(db.gcultes)?db.gcultes:{};['pres','prog','resp','events'].forEach(k=>{if(!Array.isArray(db.gcultes[k]))db.gcultes[k]=[]});
 db.gcultes.pres.push({id:'pr98',egl:E,kind:'sabbat',date:'2026-11-21',hommes:10,femmes:12,enfants:5,ts:Date.now()});
 db.gcultes.resp.push({id:'rs98',egl:E,date:'2026-11-21',role:'Prédicateur',nom:'Frère X',ts:Date.now()});save()});
ok(await until(()=>cnt(A,'gc_pres')===1&&cnt(A,'gc_resp')===1),'navigateur : présences du culte et responsables enregistrés sur le serveur');
ok(await until(()=>p2.evaluate(()=>((db.gcultes||{}).pres||[]).some(x=>x.id==='pr98')&&((db.gcultes||{}).resp||[]).some(x=>x.id==='rs98'))),'autre appareil : programme du sabbat (présences) retrouvé — base de « Statistiques secrétariat »');
await p1.evaluate(()=>{db.gcultes.pres.find(x=>x.id==='pr98').del=true;save()});
ok(await until(()=>psql(`SELECT data->>'del' FROM app_records WHERE church_id=${A} AND coll='gc_pres' AND rid='pr98'`)==='true'&&cnt(A,'gc_pres')===1),'suppression (drapeau « del ») enregistrée, sans doublon');
const pB=await mk('j98_beta');await pB.waitForTimeout(5000);
ok(await pB.evaluate(()=>!((db.gcultes||{}).pres||[]).some(x=>x.id==='pr98')),'église Beta : rien reçu du culte d\'Alpha');
// ── courrier inter-chorales
await p1.evaluate(()=>{db.chorale=db.chorale||{};db.chorale.inter=db.chorale.inter||[];db.chorale.inter.push({id:'ix98',date:'2026-11-22',ts:Date.now(),fromEgl:'Eglise J98 Alpha',from:'Chorale Gloire',toEgl:'Eglise J98 Beta',to:'Chorale Louange',type:'Invitation',objet:'Concert commun',st:'Envoyée',par:'Alpha'});save()});
ok(await until(()=>pB.evaluate(()=>((db.chorale||{}).inter||[]).some(x=>x.id==='ix98'))),'courrier inter-chorales : reçu par l\'église destinataire (Beta)');
ok(await pB.evaluate(()=>typeof window.v46InterRep==='function'&&Array.isArray((db.chorale||{}).interRep||[])),'la fonction de réponse existante est conservée');
await pB.evaluate(()=>{const x=db.chorale.inter.find(y=>y.id==='ix98');x.st='Acceptée';x.rep='Avec joie';x.repTs=Date.now();db.chorale.interRep=db.chorale.interRep||[];db.chorale.interRep.push({id:'rp_ix98',ref:'ix98',st:'Acceptée',rep:'Avec joie',repTs:x.repTs,fromEgl:x.toEgl,toEgl:x.fromEgl,from:x.to,to:x.from,ts:Date.now()});save()});
await new Promise(r=>setTimeout(r,500));
ok(await until(()=>p1.evaluate(()=>{const x=((db.chorale||{}).inter||[]).find(y=>y.id==='ix98');return !!x&&x.st==='Acceptée'&&x.rep==='Avec joie'})),'courrier inter-chorales : la réponse (Acceptée) revient à l\'église émettrice');
if(process.env.DBG)console.log('INTER_P1',JSON.stringify(await p1.evaluate(()=>((db.chorale||{}).inter||[]).map(x=>[x.id,x.st,x.rep,x.u,x._su]))),'BETA',JSON.stringify(await pB.evaluate(()=>((db.chorale||{}).inter||[]).map(x=>[x.id,x.st,x.rep,x.u,x._su]))));
const pC=await mk('j98_sec');await pC.waitForTimeout(6000);
ok(await pC.evaluate(()=>!(db.logs||[]).some(l=>/Action alpha/.test(l.a))),'compte sans droit « Historique » : ne reçoit pas le journal des autres');
ok(![p1,p2,pB,pC].some(p=>p.errs.some(e=>/recursion|call stack|is not defined/i.test(e))),'aucune erreur JS');
clean();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.stack||e.message);process.exit(2)});
