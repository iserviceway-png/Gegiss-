// V1.90 — Comptes départements/biens, caisses de chorales, contrôle de découvert au serveur (compte global → église de l'écriture ; compte rattaché → son église ; droits entrées/sorties distincts ; montants exacts).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM department_finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM development_activities WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM development_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM sabbath_contributions WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM sabbath_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM finance_openings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM finance_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM fiscal_closings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM treasury_archives WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%'); DELETE FROM finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:d90%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'd90_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'd90_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'd90_%'; DELETE FROM users WHERE login LIKE 'd90_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'D90 fed','D90F','d90fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'D90 district','d90dist' FROM federations WHERE legacy_id='d90fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Alpha','egl:d90a' FROM districts WHERE legacy_id='d90dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Beta','egl:d90b' FROM districts WHERE legacy_id='d90dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:d90a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:d90b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('d90_super','${hash(PW)}','Super d90',${role},NULL,true,false),('d90_alpha','${hash(PW)}','Alpha d90',${role},${A},false,false),('d90_norights','${hash(PW)}','SansDroit d90',${role},${A},false,false)`);
for(const l of ['d90_super','d90_alpha'])for(const m of ['finance','camp','developpement','ecole','sorties','depts','biens','chorale','musique'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('d90_ecole','${hash(PW)}','Ecole d90',${role},${A},false,false)`);psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',true,true,false,false FROM users WHERE login='d90_ecole'`);
for(const m of ['camp','developpement','ecole','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='d90_norights'`);
for(const m of ['finance','camp','developpement','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='d90_ecole'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'finance',false,false,false,false FROM users WHERE login='d90_norights'`);

execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT (SELECT count(*) FROM finance_transfers WHERE church_id=${c})+(SELECT count(*) FROM fiscal_closings WHERE church_id=${c})+(SELECT count(*) FROM treasury_archives WHERE church_id=${c})`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body,file='tresorerie',method='POST')=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/'+file+'.php?a='+act,method==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token}}:{method,headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
const sol=async(login,ch)=>(await api(login,'soldes&church_id='+ch,null,'tresorerie','GET'));
(async()=>{
const R=(a,b)=>Math.abs(a-b)<0.005;
for(const [l,m,v,a] of [['d90_ecole','depts',true,true],['d90_ecole','biens',false,false],['d90_ecole','chorale',false,false],['d90_ecole','musique',false,false],['d90_norights','depts',false,false],['d90_norights','biens',false,false],['d90_norights','chorale',false,false],['d90_norights','musique',false,false]])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',${v},${a},false,false FROM users WHERE login='${l}'`);
const put=(l,rec,file='tresorerie',ch)=>api(l,'save',Object.assign({record:rec},ch?{church_id:ch}:{}),file);
const cntD=()=>+psql(`SELECT count(*) FROM department_finance_entries WHERE church_id=${A}`);
const soldes=async l=>(await api(l,'soldes&church_id='+A,null,'tresorerie','GET'));
const P=(id,dep,m,x={})=>({__k:'P',id,dep,libelle:'Activité',responsable:'Resp',montant:m,dev:'USD',date:'2026-09-01',...x});
const Q=(id,dep,m,x={})=>({__k:'Q',id,dep,motif:'Remise',responsable:'Resp',montant:m,dev:'USD',date:'2026-09-02',st:'Envoyé',...x});
// --- comptes des départements
let r=await put('d90_alpha',P('p_1','jeunesse',100));ok(r.s===201,'entrée de département enregistrée');
r=await put('d90_alpha',Q('q_1','jeunesse',30));ok(r.s===201,'transfert de département enregistré');
let S=(await soldes('d90_alpha')).j;ok(R(S.departements.jeunesse.USD,70),'compte Jeunesse = 100 − 30 = 70 (calculé par le serveur) : '+JSON.stringify(S.departements.jeunesse));
r=await put('d90_alpha',Q('q_2','jeunesse',500));ok(r.s===409&&/Solde insuffisant/.test(r.j.error||'')&&r.j.code==='solde_insuffisant'&&psql(`SELECT count(*) FROM department_finance_entries WHERE legacy_id='q_2'`)==='0','transfert de 500 sur un compte de 70 : REFUSÉ (découvert), rien enregistré');
r=await put('d90_alpha',Q('q_3','jeunesse',70));ok(r.s===201,'transfert du solde exact (70) accepté');
r=await put('d90_alpha',Q('q_4','jeunesse',0.01));ok(r.s===409,'compte à zéro : aucun débit supplémentaire (0,01 refusé)');
r=await put('d90_alpha',P('p_2','jeunesse',20));ok(r.s===201,'un crédit n\'est jamais bloqué');
r=await put('d90_alpha',Q('q_1','jeunesse',30,{motif:'Remise corrigée'}));ok(r.s===200,'modification d\'un transfert sans effet sur le solde acceptée');
r=await put('d90_alpha',Q('q_1','jeunesse',90));ok(r.s===409,'augmenter un transfert au-delà du solde : refusé');
// biens / droits
r=await put('d90_alpha',P('p_b1','biens',50));ok(r.s===201,'entrée du compte « biens » enregistrée');
r=await put('d90_ecole',P('p_b2','biens',10));ok(r.s===403,'compte sans droit « biens » : écriture refusée (403)');
r=await put('d90_ecole',P('p_3','sono',10));ok(r.s===201,'compte avec droit « depts » : écriture département acceptée');
S=(await soldes('d90_ecole')).j;ok(S.departements&&S.departements.jeunesse&&!S.departements.biens&&!S.chorales.hasOwnProperty('chorale alpha'),'compte « depts » : voit les départements, pas « biens » ni les chorales');
r=await api('d90_ecole','list&church_id='+A,null,'tresorerie','GET');ok(r.s===200&&!r.j.enregistrements.some(x=>x.data&&x.data.dep==='biens')&&r.j.enregistrements.some(x=>x.data&&x.data.dep==='jeunesse'),'liste : lignes « biens » masquées sans droit');
r=await api('d90_norights','soldes&church_id='+A,null,'tresorerie','GET');ok(r.s===403,'compte sans aucun droit : soldes refusés');
// --- caisse du département (mouvements E/S)
const W=(id,dep,sg,m,x={})=>({__k:'W',id,dep,s:sg,libelle:'Mouvement',montant:m,dev:'USD',date:'2026-09-20',...x});
r=await put('d90_alpha',W('w_1','louange','E',200));ok(r.s===201,'mouvement d\'entrée de département enregistré');
r=await put('d90_alpha',W('w_2','louange','S',150));ok(r.s===201,'sortie de département enregistrée');
S=(await soldes('d90_alpha')).j;ok(S.caisses_dep&&R(S.caisses_dep.louange.USD,50),'caisse du département Louange = 200 − 150 = 50 : '+JSON.stringify(S.caisses_dep));
r=await put('d90_alpha',W('w_3','louange','S',60));ok(r.s===409&&/département/.test(r.j.error),'sortie de 60 sur 50 : refusée (découvert)');
r=await put('d90_alpha',W('w_4','louange','S',500,{st:'En attente'}));ok(r.s===201,'sortie non payée : acceptée, ne compte pas');
r=await put('d90_ecole',W('w_5','biens','E',10));ok(r.s===403,'caisse « biens » sans droit : refusée');
r=await api('d90_alpha','delete',{id:'w_1'});ok(r.s===409&&/Suppression refusée/.test(r.j.error||''),'supprimer une entrée dont dépend le solde (200 → −150) : refusé ('+r.s+')');
// --- caisse de chorale
const CH='Chorale Alpha';
r=await put('d90_alpha',{__k:'G',id:'g_1',chorale:CH,montant:40,dev:'USD',date:'2026-09-03',pers:'M'});ok(r.s===201,'contribution de chorale enregistrée '+r.s+JSON.stringify(r.j).slice(0,160));
r=await put('d90_alpha',{__k:'F',id:'f_1',__chor:CH,chor:'c1',s:'E',type:'Répétition',montant:10,dev:'USD',date:'2026-09-04'});ok(r.s===201,'entrée de séance enregistrée');
r=await put('d90_alpha',{__k:'F',id:'f_2',__chor:CH,chor:'c1',s:'S',montant:20,dev:'USD',date:'2026-09-05',st:'Payée'});ok(r.s===201,'sortie payée de chorale enregistrée');
r=await put('d90_alpha',{__k:'F',id:'f_3',__chor:CH,chor:'c1',s:'S',montant:5,dev:'USD',date:'2026-09-05',st:'En attente'});ok(r.s===201,'sortie en attente enregistrée (ne compte pas)');
r=await put('d90_alpha',{__k:'E',id:'e_c1',type:'Recette',pers:'X',montant:5,dev:'USD',src:'Caisse',dept:CH,date:'2026-09-06'},'finances');ok(r.s===201,'recette de finance rattachée à la chorale');
r=await put('d90_alpha',{__k:'S',id:'s_c1',benef:'B',motif:'M',cat:'Chorale',montant:8,dev:'USD',src:'Caisse',dept:CH,date:'2026-09-07',st:'Validée'},'finances');ok(r.s===201,'sortie de finance rattachée à la chorale (non archivée)');
r=await put('d90_alpha',{__k:'H',id:'h_1',chorale:CH,dep:'jeunesse',montant:10,dev:'USD',date:'2026-09-08',motif:'Transfert'});ok(r.s===201,'transfert de chorale enregistré');
S=(await soldes('d90_alpha')).j;ok(R((S.chorales['chorale alpha']||{}).USD,40+10-20+5-8-10),'caisse de la chorale = 40 + 10 − 20 + 5 − 8 − 10 = 17 : '+JSON.stringify(S.chorales));
r=await put('d90_alpha',{__k:'F',id:'f_4',__chor:CH,chor:'c1',s:'S',montant:500,dev:'USD',date:'2026-09-09',st:'Payée'});ok(r.s===409,'sortie payée de 500 sur une caisse de 17 : refusée');
r=await put('d90_alpha',{__k:'H',id:'h_2',chorale:CH,dep:'jeunesse',montant:500,dev:'USD',date:'2026-09-09'});ok(r.s===409,'transfert de chorale de 500 : refusé');
r=await put('d90_alpha',{__k:'F',id:'f_5',__chor:CH,chor:'c1',s:'S',montant:500,dev:'USD',date:'2026-09-09',st:'Validée'});ok(r.s===201,'sortie non payée de 500 : acceptée (aucun débit tant qu\'elle n\'est pas payée)');
r=await put('d90_alpha',{__k:'F',id:'f_5',__chor:CH,chor:'c1',s:'S',montant:500,dev:'USD',date:'2026-09-09',st:'Payée'});ok(r.s===409,'passage à « Payée » d\'une sortie de 500 : refusé (découvert)');
// --- caisse / banque
r=await put('d90_alpha',{__k:'O',id:'ouverture',ro:{USD:100},rc:{}});
r=await put('d90_alpha',{__k:'T',id:'t_d1',type:'ravB',src:'caisse',dst:'banque',montant:150,dev:'USD',date:'2026-09-10'});ok(r.s===409,'transfert caisse → banque de 150 avec 105 en caisse : refusé');
const cs=(await soldes('d90_alpha')).j.soldes.USD.caisse;
r=await put('d90_alpha',{__k:'T',id:'t_d2',type:'ravB',src:'caisse',dst:'banque',montant:cs,dev:'USD',date:'2026-09-10'});ok(r.s===201,'transfert du solde exact de la caisse accepté ('+cs+')');
r=await put('d90_alpha',{__k:'S',id:'s_d1',benef:'B',motif:'M',cat:'Trésorerie',montant:1,dev:'USD',src:'Caisse',date:'2026-09-11',st:'Archivée'},'finances');ok(r.s===409&&r.j.code==='solde_insuffisant','sortie archivée sur caisse vide : refusée par finances (409)');
r=await put('d90_alpha',{__k:'E',id:'e_d1',type:'Dîme',pers:'M',montant:50,dev:'USD',src:'Caisse',date:'2026-09-12'},'finances');
r=await put('d90_alpha',{__k:'S',id:'s_d2',benef:'B',motif:'M',cat:'Trésorerie',montant:30,dev:'USD',src:'Caisse',date:'2026-09-13',st:'Archivée'},'finances');ok(r.s===201,'sortie archivée de 30 sur 50 : acceptée');
r=await put('d90_alpha',{__k:'S',id:'s_d2',benef:'B',motif:'M',cat:'Trésorerie',montant:60,dev:'USD',src:'Caisse',date:'2026-09-13',st:'Archivée'},'finances');ok(r.s===409,'augmenter cette sortie à 60 : refusé');
r=await put('d90_alpha',{__k:'S',id:'s_d3',benef:'B',motif:'M',cat:'Trésorerie',montant:999,dev:'USD',src:'Caisse',date:'2026-09-13',st:'Validée'},'finances');ok(r.s===201,'sortie non archivée de 999 : acceptée (ne débite pas)');
r=await put('d90_alpha',{__k:'V',id:'v_d1',src:'developpement',dst:'caisse',montant:5,dev:'USD',st:'Envoyé',date:'2026-09-14'});ok(r.s===409,'transfert Développement → caisse sans fonds : refusé');
r=await put('d90_alpha',{__k:'Y',id:'y_d1',src:'ecole',dst:'caisse',montant:5,dev:'USD',date:'2026-09-14'});ok(r.s===409,'transfert École → caisse sans fonds : refusé');
r=await put('d90_alpha',{__k:'X',id:'x_d1',montant:5,dev:'USD',date:'2026-09-14'});ok(r.s===201,'cotisation École (crédit) acceptée');
// import par lots : les refus sont ligne par ligne
r=await api('d90_alpha','import',{records:[P('p_i1','sono',10),Q('q_i2','sono',9999),P('p_i3','sono',5)]});
ok(r.s===200&&r.j.crees===2&&r.j.refuses===1&&r.j.resultats[1].status===409&&/Solde insuffisant/.test(r.j.resultats[1].error),'import par lots : le débit en découvert est refusé, les autres passent');
// suppression
r=await api('d90_alpha','delete',{id:'p_i1'});ok(r.s===200&&psql(`SELECT count(*) FROM data_trash WHERE entity='tresorerie' AND entity_id='p_i1'`)==='1','suppression d\'une entrée de département : copie en corbeille');
r=await api('d90_alpha','delete',{id:'q_1'});ok(r.s===422,'suppression d\'un transfert de département refusée');
// --- navigateur
const br=await chromium.launch();const errs=[];
const mkctx=async()=>{const c=await br.newContext();const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
  await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','d90_alpha');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);await p.reload();await p.waitForTimeout(3500);return p};
const p=await mkctx();const ev=(f,a)=>p.evaluate(f,a);await ev(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
await p.waitForTimeout(6500);
const rd=await ev(()=>({p:(db.depCompte&&db.depCompte.entrees||[]).map(x=>x.id),q:(db.depCompte&&db.depCompte.transferts||[]).map(x=>x.id),g:(db.chorale&&db.chorale.contributions||[]).length,f:(db.chorFin||[]).length,h:(db.chorCaisse&&db.chorCaisse.transferts||[]).length}));
ok(rd.p.includes('1')&&rd.p.includes('b1')&&rd.q.includes('1')&&rd.q.includes('3'),'relecture : entrées et transferts de départements revenus du serveur '+JSON.stringify(rd));
ok(rd.g===1&&rd.f>=3&&rd.h===1,'relecture : contributions, séances et transferts de chorale revenus du serveur '+JSON.stringify(rd));
await ev(()=>{db.chor=db.chor||[];if(!db.chor.find(x=>x.id==='c1'))db.chor.push({id:'c1',nom:'Chorale Alpha'});save()});
await p.waitForTimeout(6500);
const sv=await ev(()=>({dep:window.__srvDep('jeunesse','USD'),bal:dcBal('jeunesse','USD'),bi:dcBal('biens','USD'),ch:window.__srvChor('chorale alpha','USD'),chb:window.v57Bal('Chorale Alpha','USD')}));
ok(sv.dep!==null&&R(sv.dep,20)&&R(sv.bal,20),'écran : solde du département Jeunesse = solde du serveur (20) : '+JSON.stringify(sv));
ok(R(sv.bi,50),'écran : solde « biens » du serveur (50)');
ok(sv.ch!==null&&R(sv.ch,17)&&R(sv.chb,17),'écran : caisse de chorale = solde du serveur (17)');
// découvert côté écran : le serveur refuse, l'écran ne marque pas « refusé définitivement » et prévient
await ev(()=>{db.depCompte.transferts.push({id:'zz1',egl:'',dep:'jeunesse',motif:'Trop grand',responsable:'R',montant:9999,dev:'USD',date:'2026-11-01',st:'Envoyé',ts:Date.now()});save()});
await p.waitForTimeout(7000);
const od=await ev(()=>({msgs:window.__msgs.slice(),refus:window.__srv.trQ.refus.size,hold:window.__srv.trQ.hold.size}));
ok(od.msgs.some(m=>/Solde insuffisant/.test(m)),'écran : message « Solde insuffisant » affiché ('+JSON.stringify(od.msgs).slice(0,160)+')');
ok(od.refus===0&&od.hold===1,'écran : transfert bloqué mis en attente (pas refusé définitivement)');
ok(psql(`SELECT count(*) FROM department_finance_entries WHERE legacy_id='q_zz1'`)==='0','le transfert en découvert n\'est PAS dans la base');
const sv2=await ev(()=>window.__srvDep('jeunesse','USD'));ok(sv2!==null&&R(sv2,20),'écran : le solde affiché reste celui du serveur (20), pas faussé par le transfert bloqué : '+sv2);
// --- baptêmes : relecture complète (fiche modifiée ailleurs) sans écraser une fiche en échec d'envoi
r=await api('d90_alpha','save',{record:{id:'b901',nom:'Nom serveur initial',date:'2026-10-05'}},'baptemes');
r=await api('d90_alpha','save',{record:{id:'b902',nom:'Autre serveur',date:'2026-10-06'}},'baptemes');
await ev(()=>{db.bapteme=db.bapteme||[];db.bapteme=db.bapteme.filter(x=>x.id!=='b901'&&x.id!=='b902');db.bapteme.push({id:'b901',nom:'Ancien nom local',date:'2026-10-05',srvAt:Date.now()-60000,certDoc:'DOC'},{id:'b902',nom:'Local non envoyé',date:'2026-10-06',srvAt:Date.now()-60000,srvErr:'échec'});save()});
await p.waitForTimeout(1500);
r=await api('d90_alpha','save',{record:{id:'b901',nom:'Nom serveur modifié ailleurs',date:'2026-10-05'}},'baptemes');
r=await api('d90_alpha','save',{record:{id:'b902',nom:'Autre serveur modifié',date:'2026-10-06'}},'baptemes');
await ev(()=>window.__srv.trPull());
const bb=await ev(()=>({a:db.bapteme.find(x=>x.id==='b901'),b:db.bapteme.find(x=>x.id==='b902')}));
ok(bb.a.nom==='Nom serveur modifié ailleurs'&&bb.a.certDoc==='DOC','baptême modifié sur le serveur : relu (nom mis à jour), certificat local conservé');
ok(bb.b.nom==='Local non envoyé','baptême en échec d\'envoi : la version locale n\'est pas écrasée');
const p2=await mkctx();await p2.waitForTimeout(6000);
const rd2=await p2.evaluate(()=>({p:(db.depCompte&&db.depCompte.entrees||[]).length,b:dcBal('biens','USD')}));
ok(rd2.p>=3,'autre navigateur vide : comptes de départements rechargés depuis le serveur ('+rd2.p+')');
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:d90a','egl:d90b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
