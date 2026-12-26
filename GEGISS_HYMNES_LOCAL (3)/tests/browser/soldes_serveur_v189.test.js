// V1.89 — Soldes calculés par le serveur, relecture au démarrage, camp/Développement/École/ouverture envoyés au serveur (compte global → église de l'écriture ; compte rattaché → son église ; droits entrées/sorties distincts ; montants exacts).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM development_activities WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM development_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM sabbath_contributions WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM sabbath_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM finance_openings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM finance_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM fiscal_closings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM treasury_archives WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%'); DELETE FROM finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:s89%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 's89_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 's89_%'); UPDATE users SET created_by=NULL WHERE login LIKE 's89_%'; DELETE FROM users WHERE login LIKE 's89_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'S89 fed','S89F','s89fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'S89 district','s89dist' FROM federations WHERE legacy_id='s89fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Alpha','egl:s89a' FROM districts WHERE legacy_id='s89dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Beta','egl:s89b' FROM districts WHERE legacy_id='s89dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:s89a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:s89b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('s89_super','${hash(PW)}','Super s89',${role},NULL,true,false),('s89_alpha','${hash(PW)}','Alpha s89',${role},${A},false,false),('s89_norights','${hash(PW)}','SansDroit s89',${role},${A},false,false)`);
for(const l of ['s89_super','s89_alpha'])for(const m of ['finance','camp','developpement','ecole','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('s89_ecole','${hash(PW)}','Ecole s89',${role},${A},false,false)`);psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',true,true,false,false FROM users WHERE login='s89_ecole'`);
for(const m of ['camp','developpement','ecole','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='s89_norights'`);
for(const m of ['finance','camp','developpement','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='s89_ecole'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'finance',false,false,false,false FROM users WHERE login='s89_norights'`);

execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT (SELECT count(*) FROM finance_transfers WHERE church_id=${c})+(SELECT count(*) FROM fiscal_closings WHERE church_id=${c})+(SELECT count(*) FROM treasury_archives WHERE church_id=${c})`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body,file='tresorerie',method='POST')=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/'+file+'.php?a='+act,method==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token}}:{method,headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
const sol=async(login,ch)=>(await api(login,'soldes&church_id='+ch,null,'tresorerie','GET'));
(async()=>{
const R=(a,b)=>Math.abs(a-b)<0.005;
const put=(l,rec,ch)=>api(l,'save',Object.assign({record:rec},ch?{church_id:ch}:{}));
// --- soldes calculés par le serveur (Alpha) : chaque chiffre est vérifié à la main
let r=await put('s89_alpha',{__k:'O',id:'ouverture',ro:{USD:1000},rc:{USD:200}});ok(r.s===200,'soldes d\'ouverture (caisse 1000, camp 200) enregistrés '+r.s+JSON.stringify(r.j).slice(0,150));
r=await put('s89_alpha',{__k:'K',id:'k_1',pers:'Camp',montant:100,dev:'USD',date:'2026-05-01'});ok(r.s===201,'cotisation camp meeting enregistrée');
r=await put('s89_alpha',{__k:'D',id:'d_1',libelle:'Projet',montant:500,dev:'USD',egl:'x'});ok(r.s===201,'activité Développement enregistrée');
r=await put('s89_alpha',{__k:'V',id:'v_1',src:'developpement',dst:'caisse',montant:200,dev:'USD',st:'Envoyé',motif:'Virement',date:'2026-05-02'});ok(r.s===201,'transfert Développement → caisse (envoyé) enregistré');
r=await put('s89_alpha',{__k:'X',id:'x_1',montant:50,dev:'USD',date:'2026-05-03'});ok(r.s===201,'cotisation École enregistrée');
r=await put('s89_alpha',{__k:'Y',id:'y_1',src:'ecole',dst:'caisse',montant:20,dev:'USD',date:'2026-05-04'});ok(r.s===201,'transfert École → caisse enregistré');
r=await put('s89_alpha',{__k:'T',id:'t_m1',type:'ecole',src:'ecole',dst:'caisse',montant:20,dev:'USD',date:'2026-05-04'});ok(r.s===201,'copie miroir École (type ecole) enregistrée');
r=await put('s89_alpha',{__k:'T',id:'t_1',type:'ravB',src:'caisse',dst:'banque',montant:30,dev:'USD',date:'2026-05-05',lb:'Dépôt'});ok(r.s===201,'transfert caisse → banque enregistré');
const apiF=(l,rec)=>api(l,'save',{record:rec},'finances');
r=await apiF('s89_alpha',{__k:'E',id:'e_1',type:'Dîme',pers:'M',montant:40,dev:'USD',src:'Banque',date:'2026-06-01'});ok(r.s===201,'entrée de finance (Banque) enregistrée');
r=await apiF('s89_alpha',{__k:'E',id:'e_2',type:'Dîme',pers:'M',montant:60,dev:'USD',src:'Caisse',date:'2026-06-02'});ok(r.s===201,'entrée de finance (Caisse) enregistrée');
r=await apiF('s89_alpha',{__k:'S',id:'s_1',benef:'B',motif:'M',cat:'Trésorerie',montant:10,dev:'USD',src:'Caisse',date:'2026-06-03',st:'Archivée'});ok(r.s===201,'sortie archivée (Caisse) enregistrée');
r=await apiF('s89_alpha',{__k:'S',id:'s_2',benef:'B',motif:'M',cat:'Trésorerie',montant:999,dev:'USD',src:'Caisse',date:'2026-06-03',st:'Validée'});ok(r.s===201,'sortie NON archivée enregistrée (ne doit pas compter)');
r=await sol('s89_alpha',A);const S0=r.j.soldes||{};
// caisse = 1000 + 60 + 20(V) +20(Y) − 10 − 30 = 1060 ; banque = 40 + 30 = 70 ; camp = 200 + 100 = 300 ; dev = 500 − 200 = 300 (V envoyé, pas reçu) ; ecole = 50 − 20 = 30
ok(r.s===200&&r.j.calcule_par==='serveur','les soldes viennent du serveur');
ok(R(S0.USD.caisse,1000+60-10-30+20),'caisse USD = 1040 (entrées, sortie archivée, transfert caisse→banque, école→caisse sans double comptage) : '+S0.USD.caisse);
ok(R(S0.USD.banque,70),'banque USD = 70 : '+S0.USD.banque);
ok(R(S0.USD.camp,300),'camp meeting USD = 300 : '+S0.USD.camp);
ok(R(S0.USD.developpement,300),'Développement USD = 300 (transfert envoyé, pas encore reçu) : '+S0.USD.developpement);
ok(R(S0.USD.ecole,30),'École USD = 30 : '+S0.USD.ecole);
ok(R(S0.CDF.caisse,0)&&R(S0.EUR.banque,0),'autres devises à zéro');
r=await put('s89_alpha',{__k:'V',id:'v_1',src:'developpement',dst:'caisse',montant:200,dev:'USD',st:'Reçu',motif:'Virement',date:'2026-05-02'});
r=await sol('s89_alpha',A);ok(R(r.j.soldes.USD.caisse,1240)&&R(r.j.soldes.USD.developpement,300),'transfert reçu : la caisse reçoit 200 (1240) : '+r.j.soldes.USD.caisse+' / dev '+r.j.soldes.USD.developpement);
// --- clôture : les écritures datées d'avant la clôture sont déjà dans le solde d'ouverture
r=await put('s89_alpha',{__k:'C',id:'c_2026',an:2026,date:'2027-01-05',par:'Admin'});
r=await put('s89_alpha',{__k:'O',id:'ouverture',ro:{USD:2000},rc:{USD:500}});
r=await sol('s89_alpha',A);ok(R(r.j.soldes.USD.camp,500)&&R(r.j.soldes.USD.banque,30),'après clôture 2026 : camp = ouverture 500 ; banque = transferts seuls (30) : '+r.j.soldes.USD.camp+' / '+r.j.soldes.USD.banque);
// --- droits et cloisonnement
r=await sol('s89_norights',A);ok(r.s===403,'compte sans droit : soldes refusés (403)');
r=await sol('s89_ecole',A);ok(r.s===200&&r.j.soldes.USD.ecole!==undefined&&r.j.soldes.USD.caisse===undefined&&r.j.soldes.USD.banque===undefined,'compte « École » : voit seulement le compte École');
r=await put('s89_ecole',{__k:'X',id:'x_9',montant:5,dev:'USD'});ok(r.s===201,'compte École peut ajouter une cotisation');
r=await put('s89_ecole',{__k:'T',id:'t_9',montant:5,dev:'USD'});ok(r.s===403,'compte École ne peut PAS écrire un transfert de trésorerie');
r=await sol('s89_alpha',B);ok(r.s===403||r.s===422,'compte rattaché : soldes d\'une autre église refusés');
r=await api('s89_alpha','list&church_id='+A,null,'tresorerie','GET');ok(r.s===200&&r.j.enregistrements.some(x=>x.k==='O')&&r.j.enregistrements.some(x=>x.k==='K')&&r.j.enregistrements.some(x=>x.k==='V'&&x.data.st==='Reçu'),'liste : relecture de tous les types (ouverture, camp, Développement…)');
// --- suppression
r=await api('s89_alpha','delete',{id:'k_1'});ok(r.s===200&&psql(`SELECT count(*) FROM data_trash WHERE entity='tresorerie' AND entity_id='k_1'`)==='1','suppression d\'une cotisation camp : copie en corbeille');
r=await api('s89_alpha','delete',{id:'t_1'});ok(r.s===422,'suppression d\'un transfert refusée (écriture comptable)');
r=await api('s89_alpha','delete',{id:'c_2026'});ok(r.s===422,'suppression d\'une clôture refusée');
r=await sol('s89_alpha',A);ok(R(r.j.soldes.USD.camp,500),'camp inchangé après suppression d\'une écriture clôturée (500) : '+r.j.soldes.USD.camp);
r=await api('s89_alpha','save',{record:{id:'v89',nom:'Visiteur Relu',date:'2026-10-01',tel:'0810000000'}},'visiteurs');ok(r.s===201,'visiteur enregistré côté serveur ('+r.s+')');
r=await api('s89_alpha','save',{record:{id:'b89',nom:'Candidat Relu',date:'2026-10-05'}},'baptemes');ok(r.s===201||r.s===200,'baptême enregistré côté serveur ('+r.s+JSON.stringify(r.j).slice(0,100)+')');
// --- navigateur : relecture au démarrage et soldes du serveur
const br=await chromium.launch();const errs=[];
const mkctx=async()=>{const c=await br.newContext();const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
  await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','s89_alpha');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);await p.reload();await p.waitForTimeout(3500);return p};
const p=await mkctx();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
await p.waitForTimeout(6000);
const rd=await ev(()=>({t:(db.transferts||[]).map(x=>x.id),k:(db.camp||[]).length,d:(db.developpement&&db.developpement.activites||[]).map(x=>x.id),v:(db.developpement&&db.developpement.transferts||[]).map(x=>x.st),x:(db.ecole&&db.ecole.contributions||[]).length,c:(db.clot||[]).map(x=>x.an),ro:db.ro,rc:db.rc,e:(db.entrees||[]).length,s:(db.sorties||[]).length}));
ok(rd.t.includes('1')&&rd.t.includes('m1'),'relecture : transferts revenus du serveur '+JSON.stringify(rd.t));
ok(rd.d.length===1&&rd.v[0]==='Reçu'&&rd.x===2&&rd.c.includes(2026),'relecture : Développement, École, clôture revenus du serveur');
ok(rd.ro.USD===2000&&rd.rc.USD===500,'relecture : soldes d\'ouverture revenus du serveur');
ok(rd.e===2&&rd.s===2,'relecture : entrées et sorties de finance revenues du serveur ('+rd.e+'/'+rd.s+')');
await p.waitForTimeout(4000);
const sv=await ev(()=>({caisse:window.__srvSolde('USD','caisse'),banque:window.__srvSolde('USD','banque'),camp:window.__srvSolde('USD','camp'),eco:window.__srvSolde('USD','ecole'),acc:accountBal('USD','banque'),bal:bal('USD',1)}));
ok(sv.banque!==null&&R(sv.banque,30)&&R(sv.camp,500),'écran : soldes servis par le serveur (banque 30, camp 500) : '+JSON.stringify(sv));
ok(R(sv.acc,30)&&R(sv.bal,500),'écran : accountBal() et bal() renvoient les soldes du serveur');
// nouvelle opération : provisoire localement puis confirmée par le serveur
await ev(()=>{db.transferts.push({id:'z1',egl:db.eg.nom||'',date:'2026-11-01',dev:'USD',montant:10,type:'ravB',src:'caisse',dst:'banque',lb:'Dépôt',par:'A'});save()});
const prov=await ev(()=>({srv:window.__srvSolde('USD','banque'),loc:accountBal('USD','banque')}));
ok(prov.srv===null,'pendant l\'envoi, l\'écran ne prétend pas avoir le solde du serveur');
await until(()=>psql(`SELECT count(*) FROM finance_transfers WHERE legacy_id='t_z1'`)==='1');await p.waitForTimeout(6500);
const after=await ev(()=>window.__srvSolde('USD','banque'));ok(after!==null&&R(after,40),'après envoi : solde banque du serveur = 40 : '+after);
// autre appareil : base locale vide
const p2=await mkctx();await p2.waitForTimeout(6000);
const rd2=await p2.evaluate(()=>({t:(db.transferts||[]).length,b:window.__srvSolde&&window.__srvSolde('USD','banque')}));
ok(rd2.t>=3,'autre navigateur (aucune donnée locale) : transferts rechargés depuis le serveur ('+rd2.t+')');
const rd3=await p2.evaluate(()=>({v:(db.visiteurs||[]).map(x=>x.nom),b:(db.bapteme||[]).map(x=>x.nom)}));
ok(rd3.v.includes('Visiteur Relu'),'autre navigateur : visiteur relu depuis le serveur '+JSON.stringify(rd3.v));
ok(rd3.b.includes('Candidat Relu'),'autre navigateur : baptême relu depuis le serveur '+JSON.stringify(rd3.b));
const msgs=await ev(()=>window.__msgs.slice());ok(!msgs.some(m=>/refus|church_id|Transferts de trésorerie|Camp meeting|Développement|École du Sabbat|Soldes/i.test(m)),'aucun message de refus '+JSON.stringify(msgs).slice(0,200));
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:s89a','egl:s89b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
