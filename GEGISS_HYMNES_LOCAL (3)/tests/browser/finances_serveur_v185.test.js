// V1.85 — Finance : entrées et sorties envoyées au serveur (compte global → église de l'écriture ; compte rattaché → son église ; droits entrées/sorties distincts ; montants exacts).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:f85%'); DELETE FROM finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:f85%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'f85_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'f85_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'f85_%'; DELETE FROM users WHERE login LIKE 'f85_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'F85 fed','F85F','f85fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'F85 district','f85dist' FROM federations WHERE legacy_id='f85fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Fin Alpha','egl:f85a' FROM districts WHERE legacy_id='f85dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Fin Beta','egl:f85b' FROM districts WHERE legacy_id='f85dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:f85a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:f85b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('f85_super','${hash(PW)}','Super f85',${role},NULL,true,false),('f85_alpha','${hash(PW)}','Alpha f85',${role},${A},false,false),('f85_norights','${hash(PW)}','SansDroit f85',${role},${A},false,false)`);
for(const l of ['f85_super','f85_alpha'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'finance',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'finance',false,false,false,false FROM users WHERE login='f85_norights'`);
for(const l of ['f85_norights','f85_alpha'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'sorties',false,false,false,false FROM users WHERE login='${l}'`);
execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT count(*) FROM finance_entries WHERE church_id=${c}`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body)=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/finances.php?a='+act,{method:'POST',headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
(async()=>{
const E=(id,egl,m,extra={})=>({__k:'E',id,egl,pers:'Membre Test',type:'Dîme',montant:m,dev:'USD',src:'Caisse',date:'2026-10-04',...extra});
// --- API : droits et cloisonnement
let r=await api('f85_norights','save',{record:E('e_x1','Eglise Fin Alpha',10)});ok(r.s===403,'compte sans droit finance : refusé (403)');
r=await api('f85_alpha','save',{record:E('e_x2','Eglise Fin Alpha',25.5)});ok(r.s===201&&cnt(A)===1,'compte rattaché (droit entrées) : entrée créée dans SON église');
r=await api('f85_alpha','save',{record:{__k:'S',id:'s_x3',benef:'B',motif:'M',cat:'Trésorerie',montant:5,dev:'USD',date:'2026-10-05',st:'Créée'}});ok(r.s===403&&cnt(A)===1,'même compte SANS droit « sorties » : sortie refusée (403)');
r=await api('f85_alpha','save',{record:E('e_x4','x',5),church_id:B});ok(r.s===403&&cnt(B)===0,'compte rattaché demandant une autre église : refusé');
r=await api('f85_alpha','save',{record:E('e_x5','x',5,{dev:'XXX'})});ok(r.s===422,'devise inconnue refusée');
r=await api('f85_alpha','save',{record:E('e_x6','x','12abc')});ok(r.s===422,'montant invalide refusé');
r=await api('f85_alpha','save',{record:E('e_x7','x',-5)});ok(r.s===422&&cnt(A)===1,'montant négatif refusé, rien écrit');
r=await api('f85_alpha','save',{record:E('e_x2','Eglise Fin Alpha',30)});ok(r.s===200&&cnt(A)===1&&psql(`SELECT amount FROM finance_entries WHERE legacy_id='e_x2'`)==='30.00','modification d\'une écriture existante : sans doublon, montant mis à jour');
// --- navigateur : compte global
const br=await chromium.launch();const c=await br.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','f85_super');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
const ev=(f,a)=>p.evaluate(f,a);const yes=async()=>{await p.waitForTimeout(150);await ev(()=>{const e=document.querySelector('#ensYes');if(e)e.click()});await p.waitForTimeout(150)};
ok(await ev(()=>!!window.__srv.user&&window.__srv.user.super&&!window.__srv.user.eglise),'compte global (sans église) connecté');
await p.reload();await p.waitForTimeout(3500);await ev(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
await ev(()=>{db.entrees=db.entrees||[];db.sorties=db.sorties||[];
 db.entrees.push({id:'n1',egl:'Eglise Fin Alpha',pers:'Mavungu',type:'Offrande',montant:100,dev:'USD',src:'Caisse',date:'2026-10-11'},{id:'n2',egl:'Eglise Fin Beta',pers:'Nsimba',type:'Dîme',montant:'2500.50',dev:'CDF',src:'Banque',date:'2026-10-12'});
 db.sorties.push({id:'t1',ref:'SRT-0001',egl:'Eglise Fin Beta',benef:'Fournisseur',motif:'Sono',montant:40,dev:'USD',cat:'Trésorerie',src:'Caisse',date:'2026-10-13',st:'Payée',att:[{n:'piece.jpg',d:'data:image/jpeg;base64,AAAA'}],h:[{s:'Créée',par:'x',d:'d'}]});
 save();window.__srv.finE.tick();window.__srv.finS.tick()});
await until(()=>cnt(B)===2&&cnt(A)===2);
ok(cnt(A)===2&&cnt(B)===2,'compte global : chaque écriture dans SON église (Alpha 2 entrées, Beta 1 entrée + 1 sortie)');
ok(psql(`SELECT entry_type||'|'||amount||'|'||currency||'|'||entry_date||'|'||category FROM finance_entries WHERE legacy_id='e_n2' AND church_id=${B}`)==='ENTREE|2500.50|CDF|2026-10-12|Dîme','montant, devise, date et nature exacts (2500.50 CDF)');
ok(psql(`SELECT entry_type||'|'||amount||'|'||status||'|'||reference FROM finance_entries WHERE legacy_id='s_t1' AND church_id=${B}`)==='SORTIE|40.00|PAYÉE|SRT-0001','sortie : sens, montant, statut et référence exacts');
ok(!/base64|AAAA/.test(psql(`SELECT extra FROM finance_entries WHERE legacy_id='s_t1'`)),'pièce jointe NON envoyée au serveur');
// --- modification de montant : sans doublon
await ev(()=>{db.entrees.find(x=>x.id==='n1').montant=120;save();window.__srv.finE.tick()});
await until(()=>psql(`SELECT amount FROM finance_entries WHERE legacy_id='e_n1'`)==='120.00');
ok(psql(`SELECT amount FROM finance_entries WHERE legacy_id='e_n1'`)==='120.00'&&cnt(A)===2,'montant modifié (100 → 120) sans doublon');
// --- suppression via l'écran : bonne église, copie en corbeille
await ev(()=>{del('entrees','n2')});await yes();await p.waitForTimeout(400);await yes();await until(()=>cnt(B)===1);
ok(cnt(B)===1&&cnt(A)===2,'suppression d\'une entrée : seule l\'église Beta est touchée (la sortie reste)');
ok(+psql(`SELECT count(*) FROM data_trash WHERE entity='finance' AND entity_id='e_n2'`)===1,'copie conservée en corbeille');
const msgs=await ev(()=>window.__msgs.slice());
ok(!msgs.some(m=>/Entrées de finance|Sorties de finance|church_id|Enregistrement refusé/i.test(m)),'aucun message de refus '+JSON.stringify(msgs).slice(0,200));
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:f85a','egl:f85b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
