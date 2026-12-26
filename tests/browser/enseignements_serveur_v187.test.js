// V1.87 — Écouter les enseignements : publication réservée admin/superadmin, écoute publique, téléchargement seulement si autorisé, avis du public.
const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:e87%'); DELETE FROM teachings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:e87%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'e87_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'e87_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'e87_%'; DELETE FROM users WHERE login LIKE 'e87_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'E87 fed','E87F','e87fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'E87 district','e87dist' FROM federations WHERE legacy_id='e87fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Ens Alpha','egl:e87a' FROM districts WHERE legacy_id='e87dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise Ens Beta','egl:e87b' FROM districts WHERE legacy_id='e87dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:e87a'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:e87b'`);
const adm=`(SELECT id FROM roles WHERE code='admin')`,sec=`(SELECT id FROM roles WHERE code='secretaire')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('e87_super','${hash(PW)}','Super e87',${adm},NULL,true,false),('e87_alpha','${hash(PW)}','Admin Alpha e87',${adm},${A},false,false),('e87_secret','${hash(PW)}','Secretaire e87',${sec},${A},false,false)`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'enseign',true,true,true,true FROM users WHERE login IN ('e87_super','e87_alpha','e87_secret')`);
execSync('rm -rf /tmp/gegiss_rl');
const H=(tok)=>Object.assign({'Authorization':'Bearer '+API},tok?{'X-User-Token':tok}:{});
const login=async l=>(await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:l,password:PW})})).json()).token;
const J=async(act,body,tok,q='')=>{const r=await fetch(BASE+'api/enseignements.php?a='+act+q,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H(tok)),body:JSON.stringify(body)});return{s:r.status,j:await r.json().catch(()=>({}))}};
const UP=async(tok,q,buf)=>{const r=await fetch(BASE+'api/enseignements.php?a=upload'+q,{method:'POST',headers:Object.assign({'Content-Type':'application/octet-stream'},H(tok)),body:buf});return{s:r.status,j:await r.json().catch(()=>({}))}};
const LIST=async(q='')=>{const r=await fetch(BASE+'api/enseignements.php?a=list'+q,{headers:H()});return{s:r.status,j:await r.json().catch(()=>({}))}};
const FILE=async(pid,q='',h={})=>fetch(BASE+'api/enseignements.php?a=file&pid='+pid+q,{headers:h});   // SANS aucun jeton : lecture publique
(async()=>{
const tS=await login('e87_super'),tA=await login('e87_alpha'),tX=await login('e87_secret');
const rec=(id,extra={})=>({id,egl:'Eglise Ens Alpha',cat:'predication',titre:'La foi qui sauve',anim:'Past. Test',date:'2026-10-11',dlOk:false,par:'Admin',...extra});
// --- droits de publication
let r=await J('save',{record:rec('t1')},tX);ok(r.s===403,'compte NON administrateur (secrétaire, même avec droit) : publication refusée (403)');
r=await J('save',{record:rec('t1')});ok(r.s===401,'sans session utilisateur : publication refusée (401)');
r=await J('save',{record:rec('t1')},tA);ok(r.s===201,'administrateur de l\'église : enseignement créé');
r=await J('save',{record:rec('t9'),church_id:B},tA);ok(r.s===403,'administrateur rattaché demandant une autre église : refusé');
r=await J('save',{record:rec('t2'),church_id:B},tS);ok(r.s===201,'superadmin : enseignement créé dans l\'église Beta (église indiquée)');
r=await J('save',{record:rec('t3')},tS);ok(r.s===422,'superadmin sans église indiquée : refusé, rien deviné');
// --- fichiers
const mp3=Buffer.concat([Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00'),Buffer.alloc(3000,7)]);
r=await UP(tA,'&tid=t1&name='+encodeURIComponent('Prédication 1.mp3'),mp3);ok(r.s===201&&r.j.kind==='audio','audio mp3 accepté');const pAud=r.j.pid;
r=await UP(tA,'&tid=t1&name=livret.pdf',Buffer.concat([Buffer.from('%PDF-1.4\n'),Buffer.alloc(500,65)]));ok(r.s===201&&r.j.kind==='pdf','PDF accepté');const pPdf=r.j.pid;
r=await UP(tA,'&tid=t1&name=page.html',Buffer.from('<html><body><h1>Etude</h1><script>alert(1)</script></body></html>'));ok(r.s===201&&r.j.kind==='html','page HTML acceptée');const pHtml=r.j.pid;
r=await UP(tA,'&tid=t1&name=app.apk',Buffer.concat([Buffer.from("PK\x03\x04"),Buffer.alloc(200,1),Buffer.from('AndroidManifest.xml'),Buffer.alloc(50)]));ok(r.s===201&&r.j.kind==='apk','APK accepté');const pApk=r.j.pid;
r=await UP(tA,'&tid=t1&name=virus.mp3',Buffer.concat([Buffer.from('MZ'),Buffer.alloc(100)]));ok(r.s===415,'exécutable déguisé en .mp3 : refusé (415)');
r=await UP(tA,'&tid=t1&name=faux.pdf',Buffer.from('ceci n\'est pas un pdf'));ok(r.s===415,'faux PDF refusé (415)');
r=await UP(tA,'&tid=t1&name=faux.apk',Buffer.concat([Buffer.from("PK\x03\x04"),Buffer.alloc(100)]));ok(r.s===415,'zip sans AndroidManifest déguisé en APK : refusé (415)');
r=await UP(tA,'&tid=t1&name=tool.exe',Buffer.alloc(100,1));ok(r.s===415,'extension .exe refusée (415)');
r=await UP(tA,'&tid=t1&name=vide.mp3',Buffer.alloc(0));ok(r.s===422,'fichier vide refusé');
r=await UP(tX,'&tid=t1&name=a.mp3',mp3);ok(r.s===403,'non administrateur : envoi de fichier refusé (403)');
r=await UP(tA,'&tid=t2&church_id='+B+'&name=a.mp3',mp3);ok(r.s===403,'administrateur Alpha : envoi vers l\'église Beta refusé');
// gros fichier (limite 100 Mo) : 95 Mo accepté ; 101 Mo refusé
const big=Buffer.concat([Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00'),Buffer.alloc(95*1048576,9)]);
r=await UP(tA,'&tid=t1&name=long.mp3',big);ok(r.s===201&&r.j.size===big.length,'audio de 95 Mo accepté (limite 100 Mo)');const pBig=r.j.pid;
r=await UP(tA,'&tid=t1&name=trop.mp3',Buffer.concat([Buffer.from('ID3\x03'),Buffer.alloc(101*1048576,9)]));ok(r.s===413,'fichier de 101 Mo refusé (413)');
// --- lecture publique (aucun jeton)
let L=await LIST();const t1=(L.j.enseignements||[]).find(x=>x.id==='t1'&&x.egl==='Eglise Ens Alpha');
ok(L.s===200&&t1&&t1.files.length===5,'liste publique : l\'enseignement et ses 5 fichiers visibles');
ok(!JSON.stringify(L.j).includes('storage')&&!/\/storage\/|\.part|C:\\|\/home\//.test(JSON.stringify(L.j)),'la liste ne révèle aucun chemin de stockage');
let f=await FILE(pAud);ok(f.status===200&&/audio\/mpeg/.test(f.headers.get('content-type'))&&/inline/.test(f.headers.get('content-disposition')),'écoute publique d\'un audio SANS connexion (inline)');
f=await FILE(pAud,'',{Range:'bytes=0-9'});ok(f.status===206&&(await f.arrayBuffer()).byteLength===10,'lecture par morceaux (Range) : 206, 10 octets');
f=await FILE(pPdf);ok(f.status===200&&/application\/pdf/.test(f.headers.get('content-type')),'PDF lisible en ligne');
f=await FILE(pHtml);const csp=f.headers.get('content-security-policy')||'';ok(f.status===200&&/sandbox/.test(csp)&&/default-src 'none'/.test(csp),'HTML servi isolé (CSP sandbox, scripts bloqués)');
f=await FILE('0123456789abcdef0123456789abcdef');ok(f.status===404,'identifiant inconnu : 404');
f=await FILE('../../etc/passwd');ok(f.status===404,'identifiant piégé : 404');
// --- téléchargement : seulement si autorisé
f=await FILE(pAud,'&dl=1');ok(f.status===403,'téléchargement refusé tant que l\'administrateur ne l\'autorise pas (403)');
f=await FILE(pApk);ok(f.status===403,'APK : refusé tant que le téléchargement n\'est pas autorisé');
r=await J('save',{record:rec('t1',{dlOk:true})},tA);ok(r.s===200,'administrateur autorise le téléchargement');
f=await FILE(pAud,'&dl=1');ok(f.status===200&&/attachment/.test(f.headers.get('content-disposition')),'téléchargement autorisé : fichier remis en pièce jointe');
await (await FILE(pApk)).arrayBuffer();f=await FILE(pApk);ok(f.status===200&&/attachment/.test(f.headers.get('content-disposition'))&&/android/.test(f.headers.get('content-type')),'APK téléchargeable une fois autorisé');
ok(+psql(`SELECT downloads FROM teaching_documents WHERE legacy_id='${pAud}'`)===1,'compteur de téléchargements tenu côté serveur');
// --- avis du public
const V=(b)=>J('vote',b);
r=await V({sid:t1.sid,voter:'v_visiteur1',name:'Visiteur A',kind:'joie',comment:'Merci pour ce message <b>béni</b>'});ok(r.s===200,'visiteur (sans compte) : impression + avis enregistrés');
r=await V({sid:t1.sid,voter:'v_visiteur2',name:'Visiteur B',kind:'bon',comment:''});
r=await V({sid:t1.sid,voter:'v_visiteur1',name:'Visiteur A',kind:'emotion',comment:'Merci'});ok(r.s===200,'le même visiteur change son impression : pas de doublon');
L=await LIST('&voter=v_visiteur1');const t1b=L.j.enseignements.find(x=>x.id==='t1'&&x.egl==='Eglise Ens Alpha');
ok(t1b.votes.emotion===1&&t1b.votes.bon===1&&t1b.votes.joie===0&&t1b.mine&&t1b.mine.k==='emotion','compteurs exacts (1 émotion, 1 bon) et vote du visiteur retrouvé');
ok(t1b.avis.length===1&&!/<b>/.test(JSON.stringify(t1b.avis)),'avis affiché, balises HTML retirées');
r=await V({sid:t1.sid,voter:'v_visiteur1',kind:'inconnue'});ok(r.s===422,'impression inconnue refusée');
r=await V({sid:999999,voter:'v_x',kind:'bon'});ok(r.s===404,'enseignement inexistant : 404');
const avisId=t1b.avis[0].id;
r=await J('delvote',{id:avisId},tX);ok(r.s===403,'modération d\'un avis par un non-administrateur : refusée');
r=await J('delvote',{id:avisId},tA);L=await LIST();ok(r.s===200&&L.j.enseignements.find(x=>x.id==='t1'&&x.egl==='Eglise Ens Alpha').avis.length===0,'l\'administrateur supprime un avis');
// --- suppression : fichiers conservés en corbeille
const sp=psql(`SELECT storage_path FROM teaching_documents WHERE legacy_id='${pPdf}'`);
r=await J('delete',{id:'t1'},tX);ok(r.s===403,'suppression par un non-administrateur refusée');
r=await J('delete',{id:'t1'},tA);L=await LIST();
ok(r.s===200&&!L.j.enseignements.some(x=>x.id==='t1'&&x.egl==='Eglise Ens Alpha'),'enseignement supprimé de la liste publique');
ok(require('fs').existsSync(require('path').dirname(sp)+'/_corbeille/'+require('path').basename(sp))&&!require('fs').existsSync(sp),'fichiers déplacés en corbeille (non détruits)');
f=await FILE(pAud);ok(f.status===404,'fichier supprimé : plus accessible');
require('child_process').execSync("rm -rf "+require('path').resolve(__dirname,'../../storage/enseignements/'+A)+" "+require('path').resolve(__dirname,'../../storage/enseignements/'+B));
clean();psql(`DELETE FROM churches WHERE legacy_id IN ('egl:e87a','egl:e87b')`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
