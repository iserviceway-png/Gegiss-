// V1.102 — Administration reliée au serveur : rôles personnalisés (users.php), églises (eglises.php), journal d'audit serveur (audit.php).
const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const B='http://127.0.0.1:'+(process.env.PORT||8099)+'/api/',API='testtoken1234567890testtoken1234567890';
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();
const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
let n=0,fail=0;const out=[];const ok=(c,m)=>{n++;if(!c){fail++;out.push('  ✗ '+m)}else out.push('  ✓ '+m)};const T_=t=>out.push('\n'+t);
// fixtures idempotentes
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 't102_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 't102_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 't102_%'; DELETE FROM users WHERE login LIKE 't102_%'; DELETE FROM login_attempts WHERE login LIKE 't102_%';
 DELETE FROM users WHERE role_id IN (SELECT id FROM roles WHERE code LIKE 't102%'); DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE code LIKE 't102%'); DELETE FROM roles WHERE code LIKE 't102%';
 DELETE FROM churches WHERE legacy_id LIKE 'egl:t102%' OR legacy_id LIKE 't102%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'T102 fed','T102F','t102fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'T102 district','t102dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise T102 A','t102A' FROM districts WHERE legacy_id='t102dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise T102 B','t102B' FROM districts WHERE legacy_id='t102dist' ON CONFLICT DO NOTHING;`);
const cid=l=>+psql(`SELECT id FROM churches WHERE legacy_id='${l}'`),A=cid('t102A'),Bc=cid('t102B');
const PW='Admin#Test2026x';const EV='t102_evt_'+Date.now();
const mk=(login,role,church,sup=false)=>psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('${login}','${hash(PW)}','Nom ${login}',(SELECT id FROM roles WHERE code='${role}'),${church===null?'NULL':church},${sup},false)`);
mk('t102_adminA','admin',A);mk('t102_secA','secretaire',A);mk('t102_super','admin',null,true);mk('t102_adminB','admin',Bc);mk('t102_dir','directeur_club',A);
const hd=(t)=>({'Authorization':'Bearer '+API,'Content-Type':'application/json',...(t?{'X-User-Token':t}:{})});
const call=async(f,t,body,q='')=>{const r=await fetch(B+f+(q?'?'+q:''),{method:body?'POST':'GET',headers:hd(t),body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
const login=async l=>(await call('auth.php',null,{login:l,password:PW},'a=login')).j.token;
(async()=>{
execSync('rm -rf /tmp/gegiss_rl');
const tS=await login('t102_super'),tA=await login('t102_adminA'),tSec=await login('t102_secA'),tB=await login('t102_adminB');
// droits de lecture du journal pour adminA/adminB (admin de base : droits du rôle)
let r;
T_('A — Rôles personnalisés (superadmin seul, moindre privilège)');
r=await call('users.php',tA,{code:'t102adj',label:'Adjoint T102',modules:['membres','calendrier']},'a=role_save');ok(r.s===403,'Admin d\'église : création de rôle refusée (403)');
r=await call('users.php',tSec,{code:'t102adj',label:'Adjoint T102',modules:['membres']},'a=role_save');ok(r.s===403,'Secrétaire : refusé (403)');
r=await call('users.php',tS,{code:'t102adj',label:'Adjoint T102',modules:['membres','calendrier','a b']},'a=role_save');ok(r.s===200&&r.j.code==='t102adj','Superadmin : rôle créé');
ok(psql(`SELECT level FROM roles WHERE code='t102adj'`)==='eglise','Niveau « eglise » (jamais plus haut)');
ok(psql(`SELECT string_agg(p.code,',' ORDER BY p.code) FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id JOIN roles r ON r.id=rp.role_id WHERE r.code='t102adj'`)==='calendrier.view,membres.view','Droits du rôle = « voir » seulement, modules valides seulement');
r=await call('users.php',tS,{code:'t102adj',label:'Adjoint renommé',modules:['membres']},'a=role_save');ok(r.s===200&&psql(`SELECT label FROM roles WHERE code='t102adj'`)==='Adjoint renommé'&&psql(`SELECT count(*) FROM role_permissions rp JOIN roles r ON r.id=rp.role_id WHERE r.code='t102adj'`)==='1','Mise à jour : libellé et droits remplacés, sans doublon');
r=await call('users.php',tS,{code:'admin',label:'Pirate',modules:['users']},'a=role_save');ok(r.s===409&&psql(`SELECT label FROM roles WHERE code='admin'`)!=='Pirate','Rôle de base « admin » : non modifiable');
r=await call('users.php',tS,{code:'admin'},'a=role_delete');ok(r.s===409,'Rôle de base : non supprimable');
// compte rattaché à ce rôle
r=await call('users.php',tA,{login:'t102_adj1',full_name:'Adjoint Un',role:'t102adj',password:'Adjoint#Test2026'},'a=create');ok(r.s===201||r.s===403,'Création d\'un compte avec ce rôle : traitée par les règles de délégation ('+r.s+')');
if(r.s!==201){r=await call('users.php',tS,{login:'t102_adj1',full_name:'Adjoint Un',role:'t102adj',church_id:A,password:'Adjoint#Test2026'},'a=create');ok(r.s===201,'Superadmin crée le compte avec ce rôle')}
r=await call('users.php',tS,{code:'t102adj'},'a=role_delete');ok(r.s===409,'Rôle encore utilisé : suppression refusée');
psql(`UPDATE users SET role_id=(SELECT id FROM roles WHERE code='secretaire') WHERE login='t102_adj1'`);
r=await call('users.php',tA,{code:'t102adj'},'a=role_delete');ok(r.s===403,'Admin d\'église ne supprime pas un rôle');
r=await call('users.php',tS,{code:'t102adj'},'a=role_delete');ok(r.s===200&&psql(`SELECT count(*) FROM roles WHERE code='t102adj'`)==='0','Superadmin supprime le rôle libre');
r=await call('users.php',tS,{code:'t102adj'},'a=role_delete');ok(r.s===200&&r.j.absent,'Suppression répétée : idempotente');
ok(+psql(`SELECT count(*) FROM audit_logs WHERE action IN ('role_saved','role_deleted') AND entity_id='t102adj'`)>=3,'Créations/suppressions de rôle journalisées');

T_('B — Églises côté serveur');
r=await call('eglises.php',tA,{nom:'Eglise T102 Nouvelle'},'a=create');ok(r.s===403,'Admin d\'église : ajout d\'église refusé (403)');
r=await call('eglises.php',tS,{nom:'Eglise T102 Nouvelle',ville:'Kinshasa',pays:'RDC'},'a=create');ok(r.s===201&&r.j.id>0&&!r.j.deja,'Superadmin : église créée');const N=r.j.id;
ok(psql(`SELECT ville||'/'||pays FROM churches WHERE id=${N}`)==='Kinshasa/RDC','Champs enregistrés');
r=await call('eglises.php',tS,{nom:'  EGLISE  t102 nouvelle ',ville:'Lubumbashi'},'a=create');ok(r.s===200&&r.j.deja&&r.j.id===N&&psql(`SELECT count(*) FROM churches WHERE legacy_id LIKE 'egl:t102nouvelle'`)==='0'||r.j.id===N,'Même nom (casse/espaces) : pas de doublon, fiche existante');
ok(psql(`SELECT count(*) FROM churches WHERE id=${N}`)==='1'&&psql(`SELECT ville FROM churches WHERE id=${N}`)==='Lubumbashi','Fiche mise à jour, une seule ligne');
r=await call('eglises.php',tA,null,'a=list');ok(r.s===200&&r.j.eglises.length===1&&r.j.eglises[0].id===A,'Compte rattaché : ne voit QUE son église');
r=await call('eglises.php',tS,null,'a=list');ok(r.j.eglises.length>=3&&r.j.eglises.some(e=>e.id===N),'Superadmin : voit toutes les églises');
r=await call('eglises.php',tA,{id:A,telephone:'+243 810'},'a=update');ok(r.s===200||r.s===403,'Admin de l\'église : modification selon son droit « eglises » ('+r.s+')');
r=await call('eglises.php',tA,{id:Bc,telephone:'+243 999'},'a=update');ok(r.s===404&&psql(`SELECT coalesce(telephone,'') FROM churches WHERE id=${Bc}`)==='','Admin A ne peut pas modifier l\'église B (404)');
r=await call('eglises.php',tSec,{id:A,telephone:'1'},'a=update');ok(r.s===403,'Secrétaire sans droit « eglises » : refusé');
r=await call('eglises.php',tA,{id:A},'a=delete');ok(r.s===403,'Admin d\'église ne supprime pas');
// église avec données → désactivation, rien d'effacé
psql(`INSERT INTO app_records (church_id,coll,rid,data) VALUES (${N},'biens','t102r1','{}')`);
r=await call('eglises.php',tS,{id:N},'a=delete');ok(r.s===409,'Église avec données : suppression refusée sans confirmation');
r=await call('eglises.php',tS,{id:N,purge:true},'a=delete');ok(r.s===200&&r.j.mode==='desactivee'&&psql(`SELECT is_active FROM churches WHERE id=${N}`)==='f'&&psql(`SELECT count(*) FROM app_records WHERE church_id=${N}`)==='1','Confirmée : église DÉSACTIVÉE, données conservées');
r=await call('eglises.php',tS,{nom:'Eglise T102 Nouvelle'},'a=create');ok(r.s===200&&r.j.deja&&psql(`SELECT is_active FROM churches WHERE id=${N}`)==='t','Recréer le même nom : réactivation');
psql(`DELETE FROM app_records WHERE church_id=${N}`);
r=await call('eglises.php',tS,{id:N},'a=delete');ok(r.s===200&&r.j.mode==='supprimee'&&psql(`SELECT count(*) FROM churches WHERE id=${N}`)==='0','Église vide : supprimée');
r=await call('eglises.php',tS,{id:N},'a=delete');ok(r.s===200&&r.j.absent,'Suppression répétée : idempotente');

T_('C — Journal d\'audit du serveur (lecture seule)');
r=await call('audit.php',tSec,null,'a=list');ok(r.s===403,'Sans droit « audit » : refusé');
psql(`INSERT INTO audit_logs (actor,church_id,action,entity,entity_id,detail) VALUES ('t102_x',${A},'${EV}','tests','a','{"k":1}'),('${EV}_y',${Bc},'${EV}','tests','b','{}')`);
r=await call('audit.php',tS,null,`a=list&action=${EV}`);ok(r.s===200&&r.j.total===2&&r.j.items.length===2&&r.j.items[0].detail&&typeof r.j.items[0].detail==='object','Superadmin : voit les entrées de toutes les églises (détail décodé)');
r=await call('audit.php',tS,null,`a=list&action=${EV}&church_id=`+A);ok(r.j.total===1&&r.j.items[0].actor==='t102_x','Filtre par église');
r=await call('audit.php',tA,null,`a=list&action=${EV}`);ok(r.s===200&&r.j.total===1&&r.j.items[0].church_id===A,'Admin d\'église : voit SEULEMENT son église (cloisonnement)');
r=await call('audit.php',tB,null,`a=list&action=${EV}&church_id=`+A);ok(r.j.total===1&&r.j.items[0].church_id===Bc,'Admin B ne peut pas viser l\'église A (paramètre ignoré)');
r=await call('audit.php',tS,null,'a=list&q='+EV+'_y');ok(r.j.total===1,'Recherche texte');
r=await call('audit.php',tS,null,'a=list&from=2999-01-01');ok(r.s===200&&r.j.total===0,'Filtre de date (futur → 0)');
r=await call('audit.php',tS,null,'a=list&from=hier');ok(r.s===422,'Date invalide refusée');
r=await call('audit.php',tS,{x:1},'a=delete');ok(r.s>=400&&r.s!==500,'Aucune écriture/suppression possible sur le journal ('+r.s+')');
r=await call('audit.php',tS,null,"a=list&q=%27%3B%20DROP%20TABLE%20audit_logs%3B--");ok(r.s===200&&+psql('SELECT count(*) FROM audit_logs')>0,'Injection SQL sans effet');

T_('Règle « seuls admin et superadmin créent un club » — côté SERVEUR');
const tD=await login('t102_dir');
const dn=async(t,b,a='save')=>{const r=await fetch(B+'donnees.php?a='+a,{method:'POST',headers:hd(t),body:JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
r=await dn(tA,{coll:'jaClubDefs',church_id:A,record:{id:'cT102',data:{id:'cT102',nom:'Club T102'}}});ok(r.s===201,'Administrateur : crée un club (201)');
r=await dn(tD,{coll:'jaClubDefs',church_id:A,record:{id:'cT102bis',data:{id:'cT102bis',nom:'Club pirate'}}});ok(r.s===403,'Directeur de club : création d\'un club refusée par le serveur (403)');
ok(psql(`SELECT count(*) FROM app_records WHERE church_id=${A} AND coll='jaClubDefs' AND rid='cT102bis'`)==='0','aucun club créé par le directeur');
psql(`DELETE FROM app_records WHERE church_id=${A} AND coll='jaClubDefs' AND rid LIKE 'cT102%'`);
console.log(out.join('\n'));console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log(e.stack);process.exit(1)});
