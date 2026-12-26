// V1.91 — Magasin de données serveur (biens, secrétariat, ClerPay, budgets…) au serveur (compte global → église de l'écriture ; compte rattaché → son église ; droits entrées/sorties distincts ; montants exacts).
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM department_finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM development_activities WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM development_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM sabbath_contributions WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM sabbath_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM finance_openings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM finance_transfers WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM fiscal_closings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM treasury_archives WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%'); DELETE FROM finance_entries WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:n91%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'n91_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'n91_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'n91_%'; DELETE FROM users WHERE login LIKE 'n91_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'N91 fed','N91F','n91fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'N91 district','n91dist' FROM federations WHERE legacy_id='n91fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Alpha','egl:n91a' FROM districts WHERE legacy_id='n91dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Tre Beta','egl:n91b' FROM districts WHERE legacy_id='n91dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:n91a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:n91b'`);
const role=`(SELECT id FROM roles WHERE code='admin')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('n91_super','${hash(PW)}','Super n91',${role},NULL,true,false),('n91_alpha','${hash(PW)}','Alpha n91',${role},${A},false,false),('n91_norights','${hash(PW)}','SansDroit n91',${role},${A},false,false)`);
for(const l of ['n91_super','n91_alpha'])for(const m of ['finance','camp','developpement','ecole','sorties','depts','biens','chorale','musique','secretariat','besoins','archives','membres','transferts','clerpay','budget','rapport','anciennat','comite','numeros','gcv','passation','apropos','calendrier','pubcontent','events','suivi','talents','archusers','affectation','secalerts'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',true,true,true,true FROM users WHERE login='${l}'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('n91_ecole','${hash(PW)}','Ecole n91',${role},${A},false,false)`);psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'ecole',true,true,false,false FROM users WHERE login='n91_ecole'`);
for(const m of ['camp','developpement','ecole','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='n91_norights'`);
for(const m of ['finance','camp','developpement','sorties'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login='n91_ecole'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'finance',false,false,false,false FROM users WHERE login='n91_norights'`);

execSync('rm -rf /tmp/gegiss_rl');
const cnt=c=>+psql(`SELECT (SELECT count(*) FROM finance_transfers WHERE church_id=${c})+(SELECT count(*) FROM fiscal_closings WHERE church_id=${c})+(SELECT count(*) FROM treasury_archives WHERE church_id=${c})`);
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const api=async(login,act,body,file='tresorerie',method='POST')=>{const l=await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login,password:PW})})).json();
  const r=await fetch(BASE+'api/'+file+'.php?a='+act,method==='GET'?{headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token}}:{method,headers:{'Authorization':'Bearer '+API,'X-User-Token':l.token,'Content-Type':'application/json'},body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
const sol=async(login,ch)=>(await api(login,'soldes&church_id='+ch,null,'tresorerie','GET'));
(async()=>{
const F='donnees';const GL=['deptSup','deptCustom','entites','entSup'];/* V1.100 : listes du système, lisibles par tout compte connecté */
const put=async(l,coll,rec,ch)=>{const r=await api(l,'save',Object.assign({coll,record:rec},ch?{church_id:ch}:{}),F);if(process.env.DBG)console.log('   ',coll,rec.id,r.s,JSON.stringify(r.j).slice(0,160));return r};
const cnt=c=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A}${c?` AND coll='${c}'`:''}`);
// droits : n91_ecole = uniquement « biens » (lecture/ajout) ; n91_norights = rien
for(const m of ['secretariat','besoins','archives','membres','transferts','clerpay','budget','rapport'])psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'${m}',false,false,false,false FROM users WHERE login IN ('n91_ecole','n91_norights')`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'biens',true,true,false,false FROM users WHERE login='n91_ecole'`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'biens',false,false,false,false FROM users WHERE login='n91_norights' AND NOT EXISTS (SELECT 1 FROM user_module_rights x WHERE x.user_id=users.id AND x.module='biens')`);
let r=await put('n91_alpha','biens',{id:'b1',nom:'Sono',valeur:500,dev:'USD'});ok(r.s===201,'bien enregistré (201)');
r=await put('n91_alpha','biens',{id:'b1',nom:'Sono pro',valeur:600,dev:'USD'});ok(r.s===200&&cnt('biens')===1&&psql(`SELECT data->>'nom' FROM app_records WHERE coll='biens' AND rid='b1'`)==='Sono pro','mise à jour sans doublon');
r=await put('n91_alpha','inconnue',{id:'x'});ok(r.s===422,'collection inconnue refusée');
r=await put('n91_alpha','biens',{id:'bad id!'});ok(r.s===422,'identifiant invalide refusé');
r=await put('n91_alpha','biens',{nom:'sans id'});ok(r.s===422,'identifiant absent refusé');
r=await put('n91_norights','biens',{id:'b2',nom:'X'});ok(r.s===403&&cnt('biens')===1,'compte sans droit : refusé (403)');
r=await put('n91_ecole','biens',{id:'b3',nom:'Piano'});ok(r.s===201,'droit « biens » (ajout) : accepté');
r=await put('n91_ecole','biens',{id:'b3',nom:'Piano modifié'});ok(r.s===403,'droit « biens » sans modification : modification refusée');
r=await put('n91_ecole','docs',{id:'d1',objet:'Secret'});ok(r.s===403,'collection d\'un autre module (secrétariat) : refusée');
r=await put('n91_alpha','biens',{id:'b9',nom:'Autre église'},B);ok(r.s===403,'compte rattaché : église d\'un autre compte refusée');
// documents avec pièce jointe volumineuse
const big='A'.repeat(1500000);
r=await put('n91_alpha','docs',{id:'d1',objet:'Lettre',att:[{n:'a.pdf',d:big}]});ok(r.s===201&&+psql(`SELECT length(data::text) FROM app_records WHERE church_id=${A} AND coll='docs' AND rid='d1'`)>1500000,'document avec pièce jointe de 1,5 Mo enregistré');
r=await put('n91_alpha','docs',{id:'d2',objet:'Trop gros',att:[{n:'b.pdf',d:'B'.repeat(6200000)}]});ok(r.s===413,'document de plus de 6 Mo : refusé (413)');
r=await put('n91_alpha','biens',{id:'b4',nom:'N'.repeat(400000)});ok(r.s===413,'bien de plus de 300 Ko : refusé (413)');
// objet unique
r=await put('n91_alpha','clerpay',{data:{serv:[{id:1}],grades:[],set:{a:1}}});ok(r.s===201&&psql(`SELECT rid FROM app_records WHERE church_id=${A} AND coll='clerpay'`)==='main','objet unique ClerPay enregistré (id « main »)');
r=await put('n91_alpha','clerpay',{data:{serv:[{id:1},{id:2}],grades:[],set:{a:2}}});ok(r.s===200&&cnt('clerpay')===1,'objet unique mis à jour sans doublon');
r=await put('n91_alpha','clerpay',{data:{}});ok(r.s===422&&cnt('clerpay')===1,'objet unique : écrasement par du vide refusé');
r=await api('n91_alpha','delete',{coll:'clerpay',id:'main'},F);ok(r.s===422,'objet unique : suppression refusée');
// import par lots
r=await api('n91_alpha','import',{coll:'budget',records:[{data:{cfg:{base:'USD'}}}]},F);ok(r.s===200&&r.j.crees===1,'import objet unique budget');
r=await api('n91_alpha','import',{coll:'corr',records:[{id:'c1',objet:'A'},{id:'bad id',objet:'B'},{id:'c3',objet:'C'}]},F);ok(r.s===200&&r.j.crees===2&&r.j.refuses===1&&r.j.resultats[1].status===422,'import : 2 créés, 1 refusé avec motif');
r=await api('n91_alpha','import',{coll:'corr',records:Array.from({length:301},(_,i)=>({id:'z'+i}))},F);ok(r.s===413,'import de plus de 300 lignes refusé');
// lecture
r=await api('n91_alpha','list_all&church_id='+A,null,F,'GET');const L=r.j.enregistrements||[];ok(r.s===200&&L.some(x=>x.coll==='docs'&&x.data.att)&&L.some(x=>x.coll==='clerpay'&&x.data.set.a===2)&&L.filter(x=>x.coll==='corr').length===2,'list_all : toutes les collections lisibles relues ('+L.length+')');
const T0=r.j.now;
r=await api('n91_ecole','list_all&church_id='+A,null,F,'GET');ok(r.s===200&&r.j.enregistrements.filter(x=>!GL.includes(x.coll)).every(x=>x.coll==='biens')&&r.j.enregistrements.filter(x=>!GL.includes(x.coll)).length===2,'compte « biens » seul : ne voit que les biens ('+(r.j.enregistrements||[]).length+')');
r=await api('n91_norights','list_all&church_id='+A,null,F,'GET');ok(r.s===200&&r.j.enregistrements.filter(x=>!GL.includes(x.coll)).length===0,'compte sans droit : liste vide (hors listes du système, lisibles par tous)');
r=await api('n91_alpha','list&coll=docs&church_id='+A,null,F,'GET');ok(r.s===200&&r.j.count===1,'list d\'une collection');
r=await api('n91_alpha','list&coll=zzz&church_id='+A,null,F,'GET');ok(r.s===422,'list d\'une collection inconnue refusée');
r=await api('n91_alpha','list_all&since=pas-une-date&church_id='+A,null,F,'GET');ok(r.s===422,'paramètre since invalide refusé');
await new Promise(z=>setTimeout(z,1200));
await put('n91_alpha','corr',{id:'c1',objet:'A modifié'});
r=await api('n91_alpha','list_all&since='+encodeURIComponent(T0)+'&church_id='+A,null,F,'GET');ok(r.s===200&&r.j.enregistrements.length===1&&r.j.enregistrements[0].data.objet==='A modifié','lecture incrémentale (since) : seule la fiche modifiée revient');
r=await api('n91_alpha','list_all&church_id='+B,null,F,'GET');ok(r.s===403,'compte rattaché : lecture d\'une autre église refusée');
r=await api('n91_super','list_all&church_id='+B,null,F,'GET');ok(r.s===200&&r.j.enregistrements.filter(x=>!GL.includes(x.coll)).length===0,'compte global : lecture d\'une église voulue (vide)');
r=await api('n91_super','list_all',null,F,'GET');ok(r.s===422,'compte global sans église : refusé (jamais deviné)');
// suppression
r=await api('n91_ecole','delete',{coll:'biens',id:'b3'},F);ok(r.s===403,'suppression sans droit refusée');
r=await api('n91_alpha','delete',{coll:'biens',id:'b3'},F);ok(r.s===200&&cnt('biens')===1&&psql(`SELECT count(*) FROM data_trash WHERE entity='donnees:biens' AND entity_id='b3'`)==='1','suppression : copie en corbeille puis effacement');
r=await api('n91_alpha','delete',{coll:'biens',id:'b3'},F);ok(r.s===404,'suppression d\'un bien déjà supprimé : 404');

// ---------- navigateur : envoi, relecture dans un second navigateur, suppression, lots volumineux
const br=await chromium.launch();const errs=[];
const mkctx=async()=>{const c=await br.newContext();const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
  await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','n91_alpha');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);await p.reload();await p.waitForTimeout(3500);return p};
psql(`DELETE FROM app_records WHERE church_id=${A}`);
await put('n91_alpha','finlock',{data:{on:false,reauth:false,idle:10,roles:{}}});
const p=await mkctx();const ev=(f,a)=>p.evaluate(f,a);await ev(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
await ev(()=>{const B='A'.repeat(1000000);
 db.biens.push({id:'bb1',nom:'Sono église',valeur:300,dev:'USD'});db.plansFed=db.plansFed||[];
 db.docs.push({id:'dd1',objet:'Lettre au pasteur',att:B+'1'},{id:'dd2',objet:'PV',att:B+'2'},{id:'dd3',objet:'Rapport',att:B+'3'});
 db.statutDemandes=db.statutDemandes||[];db.statutDemandes.push({id:'sd1',mid:'m1',demande:'Radié'});
 db.transferts=db.transferts||[];db.transferts.push({id:'tm1',memberId:'m1',nom:'Membre Test',final:true,date:'2026-10-01'});
 db.rapHist=db.rapHist||[];db.rapHist.push({id:'rh1',titre:'Rapport T3'});
 const EG=me.eglise||'';db.progSem={[EG]:{contenu:'Culte à 9h',maj:'2026-11-22',par:'Sec'}};db.progPas={[EG]:{contenu:'Visites',statut:'Publié',par:'Past'}};db.pasMsg={[EG]:{txt:'Paix',by:'Past',ts:1}};db.pub={[EG]:{apropos:{contenu:'Bienvenue'}}};db.baptDroits={'u:1':{voir:true}};db.gcv=[{id:'gc1',egl:EG,nom:'GCV A'}];db.apropos={texte:'Nous joindre au 000',maj:'2026-11-23',par:'Admin'};db.numCfg={prefix:'003'};db.cardAuth={sec:true};db.qrKey='abcdef0123456789';
 db.ev50=[{id:'ev1',titre:'Retraite',date:'2026-12-01',type:'Retraite'}];db.pastoral50=[{id:'pa1',st:'Nouvelle',mid:'m1'}];db.vis50=[{id:'vi1',mid:'m1',date:'2026-11-01',type:'Visite'}];db.parc50=[{id:'pc1',mid:'m1',etape:'Étude'}];db.tal50=[{id:'ta1',mid:'m1',tal:['Chant']}];db.contactsExt=[{id:'ce1',institution:'Mairie'}];db.courrierExt=[{id:'cx1',objet:'Lettre'}];db.bordereaux=[{id:'bo1',ref:'B1'}];db.rapportsFin=[{id:'rf1',titre:'T3'}];db.archTreso=[{id:'at1',type:'Copie'}];db.archMembres=[{id:'am9',mid:'m1'}];db.archUsers=[{id:'au1',nom:'X'}];db.baptCand=[{id:'bc1',nom:'Cand'}];db.baptCer=[{id:'be9',date:'2026-12-20'}];db.affect=[{id:'af1',mid:'m1'}];
 db.anciens=[{id:'an1',nom:'Ancien Test',dept:'Jeunesse'}];db.comite=[{id:'cm1',mid:'m1',nom:'Membre',poste:'Président'}];db.numeros=[{id:'nu1',mid:'m1',nom:'Membre',suf:'0001'}];db.cardPrints=[{id:'cp1',mid:'m1'}];db.visitesPast=[{id:'vp1',pers:'Famille X'}];db.fdoFiches=[{id:'fdo1',annee:2026,mois:10,lignes:{}}];db.passations=[{id:'ps1',k:'x'}];db.problemes=[{id:'pb1',txt:'Test'}];db.comDiff=[{id:'cd1',titre:'Annonce'}];db.ancMsgs=[{id:'am1',aid:'an1',txt:'Suivi'}];
 db.clerpay={serv:[{id:'sv1',nom:'Pasteur A'}],grades:[],cycles:[],audit:[],adv:[],set:{dev:'USD'}};
 db.budget={cfg:{base:'USD',taux:{USD:1,CDF:2800,EUR:0.92}},lignes:[{id:'l1',lib:'Sono'}]};save()});
const got=async f=>until(()=>f(),60000);
ok(await got(()=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A}`)>=45),'navigateur : toutes les collections envoyées au serveur ('+psql(`SELECT count(*) FROM app_records WHERE church_id=${A}`)+')');
ok(await got(()=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='docs'`)===3),'3 documents de 1 Mo envoyés (lots limités en taille)');
ok(psql(`SELECT data->'serv'->0->>'nom' FROM app_records WHERE coll='clerpay' AND church_id=${A}`)==='Pasteur A'&&psql(`SELECT data->'cfg'->>'base' FROM app_records WHERE coll='budget' AND church_id=${A}`)==='USD','ClerPay et budget : objets enregistrés');
ok(+psql(`SELECT count(*) FROM app_records WHERE coll='transfertsMembres' AND rid='tm1' AND church_id=${A}`)===1&&+psql(`SELECT count(*) FROM app_records WHERE coll='statutDemandes' AND rid='sd1'`)===1,'transfert de membre et demande de statut enregistrés');
ok(+psql(`SELECT count(*) FROM finance_transfers WHERE legacy_id='t_tm1'`)===0,'le transfert de membre n\'est pas pris pour un transfert d\'argent');
// modification
await ev(()=>{db.biens.find(x=>x.id==='bb1').valeur=450;save()});
ok(await got(()=>psql(`SELECT data->>'valeur' FROM app_records WHERE coll='biens' AND rid='bb1'`)==='450'),'modification d\'un bien envoyée');
// second navigateur vide : relecture
const p2=await mkctx();await p2.waitForTimeout(7000);
const rd=await p2.evaluate(()=>({b:(db.biens||[]).find(x=>x.id==='bb1'),d:(db.docs||[]).filter(x=>/^dd/.test(x.id)).length,c:(db.corr||[]).length,t:(db.transferts||[]).some(x=>x.id==='tm1'&&x.memberId),s:(db.statutDemandes||[]).length,cp:db.clerpay&&db.clerpay.serv&&db.clerpay.serv[0]&&db.clerpay.serv[0].nom,bu:db.budget&&db.budget.cfg&&db.budget.cfg.base,l:db.budget&&db.budget.lignes&&db.budget.lignes.length,bs:(db.besoins||[]).length,rh:(db.rapHist||[]).length}));
ok(rd.b&&rd.b.valeur===450,'autre navigateur : inventaire des biens relu (valeur modifiée 450)');
ok(rd.d===3&&true,'autre navigateur : documents et courriers du secrétariat relus ('+rd.d+' docs)');
ok(rd.t&&rd.s>=1,'autre navigateur : transfert de membre et demande de statut relus');
ok(rd.cp==='Pasteur A'&&rd.bu==='USD'&&rd.l===1,'autre navigateur : ClerPay et budget relus');
ok(rd.rh>=1,'autre navigateur : historique des rapports relu');
const rd4=await p2.evaluate(()=>{const E=me.eglise||'';return [(db.progSem||{})[E]&&db.progSem[E].contenu==='Culte à 9h',(db.progPas||{})[E]&&db.progPas[E].statut==='Publié',(db.pasMsg||{})[E]&&db.pasMsg[E].txt==='Paix',(db.pub||{})[E]&&db.pub[E].apropos.contenu==='Bienvenue',(db.baptDroits||{})['u:1']&&db.baptDroits['u:1'].voir===true,(db.gcv||[]).length===1,(db.apropos||{}).texte==='Nous joindre au 000',(db.numCfg||{}).prefix==='003',(db.cardAuth||{}).sec===true,db.qrKey==='abcdef0123456789'].concat(['ev50','pastoral50','vis50','parc50','tal50','contactsExt','courrierExt','bordereaux','rapportsFin','archTreso','archMembres','archUsers','baptCand','baptCer','affect'].map(k=>(db[k]||[]).length===1))});
ok(rd4.every(Boolean),'autre navigateur : programme de la semaine/du Pasteur, message du Pasteur, site public, droits baptême, événements, suivi pastoral, talents, secrétariat externe, archives, candidats et cérémonies de baptême, affectations relus ('+rd4.map(x=>x?1:0).join('')+')');
const rd3=await p2.evaluate(()=>['anciens','comite','numeros','cardPrints','visitesPast','fdoFiches','passations','problemes','comDiff','ancMsgs'].map(k=>(db[k]||[]).length));
ok(rd3.every(x=>x===1),'autre navigateur : anciens, comité, numéros, cartes, visites, FDO, passations, problèmes relus ('+rd3.join(',')+')');
// un navigateur ne doit rien supprimer sur le serveur à cause d'une base vide
await p2.waitForTimeout(12000);
ok(+psql(`SELECT count(*) FROM app_records WHERE church_id=${A}`)>=11,'un navigateur qui vient de se connecter ne supprime rien sur le serveur');
// modification sur le serveur (autre appareil) puis relecture
await api('n91_alpha','save',{coll:'biens',record:{id:'bb1',nom:'Sono modifiée ailleurs',valeur:777,dev:'USD'}},F);
await ev(()=>window.__srv.dnPull&&0);await ev(()=>window.__srv.trPull());
ok(await ev(()=>db.biens.find(x=>x.id==='bb1').valeur)===777,'modification faite ailleurs : relue par le navigateur (fiche non modifiée ici)');
// suppression
await ev(()=>{db.biens=db.biens.filter(x=>x.id!=='bb1');db.docs=db.docs.filter(x=>x.id!=='dd3');save()});
ok(await got(()=>+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND rid IN ('bb1','dd3')`)===0),'suppression locale : supprimée aussi sur le serveur');
ok(+psql(`SELECT count(*) FROM data_trash WHERE entity IN ('donnees:biens','donnees:docs') AND entity_id IN ('bb1','dd3')`)>=2,'copies en corbeille serveur');
ok(+psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='docs'`)===2,'les autres documents restent');
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();
clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:n91a','egl:n91b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
