// V1.97 — « Nos Hymnes » sur le serveur : envoi, lecture publique, autre appareil, remplacement, retrait, droits, contenu refusé.
const {execSync}=require('child_process');const fs=require('fs');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
const STORE='/tmp/gegiss_test_hymnes';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM hymn_packages WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:%h97%'); DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:%h97%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'h97_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'h97_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'h97_%'; DELETE FROM users WHERE login LIKE 'h97_%'; DELETE FROM login_attempts`);
clean();execSync('rm -rf '+STORE+' /tmp/gegiss_rl');
// fichiers d'essai
fs.mkdirSync('/tmp/h97',{recursive:true});
execSync(`cd /tmp/h97 && rm -f *.apk *.html *.exe && echo '<manifest/>' > AndroidManifest.xml && echo x > classes.dex && python3 -c "
import zipfile
z=zipfile.ZipFile('hymnes1.apk','w');z.write('classes.dex');z.write('AndroidManifest.xml');z.close()
z=zipfile.ZipFile('faux.apk','w');z.write('classes.dex');z.close()" && echo '<html><body><h1>Hymnes V1</h1><script>1</script></body></html>' > hymnes.html && printf 'MZ\\x00\\x00bad' > mal.exe`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'H97 fed','H97F','h97fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'H97 district','h97dist' FROM federations WHERE legacy_id='h97fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise H97 Alpha','egl:egliseh97alpha' FROM districts WHERE legacy_id='h97dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise H97 Beta','egl:egliseh97beta' FROM districts WHERE legacy_id='h97dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:egliseh97alpha'`),B=+psql(`SELECT id FROM churches WHERE legacy_id='egl:egliseh97beta'`);
const adm=`(SELECT id FROM roles WHERE code='admin')`,sec=`(SELECT id FROM roles WHERE code='secretaire')`;
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('h97_alpha','${hash(PW)}','Alpha h97',${adm},${A},false,false),('h97_beta','${hash(PW)}','Beta h97',${adm},${B},false,false),('h97_sec','${hash(PW)}','Sec h97',${sec},${A},false,false)`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'pubcontent',false,false,false,false FROM users WHERE login='h97_sec'`);
const cnt=c=>+psql(`SELECT count(*) FROM hymn_packages WHERE church_id=${c}`);
const until=async(f,ms=25000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,400))}return false};
const login=async l=>(await (await fetch(BASE+'api/auth.php?a=login',{method:'POST',headers:{'Authorization':'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:l,password:PW})})).json()).token;
const call=async(tok,path,opt={})=>{const r=await fetch(BASE+'api/hymnes.php?'+path,{...opt,headers:{'Authorization':'Bearer '+API,...(tok?{'X-User-Token':tok}:{}),...(opt.headers||{})}});const b=await r.arrayBuffer();let j={};try{j=JSON.parse(Buffer.from(b).toString())}catch(e){}return{s:r.status,j,b:Buffer.from(b),h:r.headers}};
(async()=>{
const ta=await login('h97_alpha'),tb=await login('h97_beta'),ts=await login('h97_sec');
// ── serveur
let r=await call(ts,'a=upload&name=h.html&church_id='+A,{method:'POST',body:fs.readFileSync('/tmp/h97/hymnes.html')});ok(r.s===403&&cnt(A)===0,'serveur : compte sans droit « pubcontent » refusé (403)');
r=await call(ta,'a=upload&name=mal.apk&church_id='+A,{method:'POST',body:fs.readFileSync('/tmp/h97/faux.apk')});ok(r.s===415&&cnt(A)===0,'serveur : faux APK (sans AndroidManifest) refusé (415)');
r=await call(ta,'a=upload&name=mal.exe&church_id='+A,{method:'POST',body:fs.readFileSync('/tmp/h97/mal.exe')});ok(r.s===415,'serveur : type .exe refusé (415)');
r=await call(ta,'a=upload&name=nul.html&church_id='+A,{method:'POST',body:Buffer.from('<html>\0\0</html>')});ok(r.s===415,'serveur : « HTML » binaire refusé (415)');
r=await call(tb,'a=upload&name=h.html&church_id='+A,{method:'POST',body:fs.readFileSync('/tmp/h97/hymnes.html')});ok(r.s===403&&cnt(A)===0,'serveur : l\'administrateur d\'une autre église ne peut pas écrire chez Alpha (403)');
r=await call(ta,'a=upload&name=hymnes.html',{method:'POST',body:fs.readFileSync('/tmp/h97/hymnes.html')});ok(r.s===201&&cnt(A)===1,'serveur : HTML envoyé (201)');
const pid1=r.j.fichier&&r.j.fichier.pid;
r=await call(null,'a=file&pid='+pid1);ok(r.s===200&&/Hymnes V1/.test(r.b.toString())&&/sandbox/.test(r.h.get('content-security-policy')||''),'public : lecture du fichier sans connexion, isolée (sandbox)');
r=await call(null,'a=file&pid=00000000000000000000000000000000');ok(r.s===404,'public : identifiant inconnu → 404');
r=await call(ta,'a=info&egl='+encodeURIComponent('Eglise H97 Alpha'));ok(r.s===200&&r.j.fichier&&r.j.fichier.pid===pid1&&r.j.fichier.kind==='html','info publique par nom d\'église');
r=await call(ta,'a=info&egl='+encodeURIComponent('Eglise H97 Beta'));ok(r.j.fichier===null,'info : l\'église Beta n\'a aucun fichier');
r=await call(ta,'a=upload&name=hymnes1.apk',{method:'POST',body:fs.readFileSync('/tmp/h97/hymnes1.apk')});ok(r.s===200&&cnt(A)===1&&r.j.fichier.kind==='apk','serveur : remplacement par un APK valide (un seul fichier par église)');
ok(fs.existsSync(STORE+'/'+A+'/_corbeille')&&fs.readdirSync(STORE+'/'+A+'/_corbeille').length===1,'ancien fichier conservé dans la corbeille serveur');
r=await call(tb,'a=delete&church_id='+A,{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}});ok((r.s===403||r.s===404)&&cnt(A)===1,'serveur : suppression par une autre église sans effet sur Alpha ('+r.s+')');
r=await call(ts,'a=delete',{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}});ok(r.s===403&&cnt(A)===1,'serveur : suppression sans droit refusée (403)');
r=await call(ta,'a=delete',{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}});ok(r.s===200&&cnt(A)===0,'serveur : suppression par l\'administrateur (200)');
ok(+psql(`SELECT count(*) FROM data_trash WHERE church_id=${A} AND entity='hymnes'`)===1,'copie de la fiche en corbeille serveur (data_trash)');
// ── navigateur
const br=await chromium.launch();
const mk=async(l)=>{const c=await br.newContext();const p=await c.newPage();p.on('dialog',d=>d.accept());const errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(BASE);await p.waitForTimeout(900);if(l){await p.evaluate(()=>loginUI());await p.fill('#lg',l);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(3000)}return p};
const p1=await mk('h97_alpha');
const fc=p1.waitForEvent('filechooser');await p1.evaluate(()=>hymnImport());(await fc).setFiles('/tmp/h97/hymnes.html');
ok(await until(()=>cnt(A)===1),'navigateur : « Importer un APK / HTML » → fichier enregistré sur le serveur');
ok(await p1.evaluate(()=>{const m=Object.values(db.hymnFiles||{})[0];return !!(m&&m.pid&&m.srv)}),'la fiche locale reçoit l\'identifiant serveur (le cache local est conservé)');
const p2=await mk('h97_alpha');
ok(await until(()=>p2.evaluate(()=>{const m=Object.values(db.hymnFiles||{})[0];return !!(m&&m.pid)}),30000),'autre appareil vierge : la fiche « Nos Hymnes » est retrouvée');
const op=await p2.evaluate(async()=>{const ok=await hymnOpen(curEgl());const has=!!(await ensGet('hy:'+Object.keys(db.hymnFiles)[0]));const f=document.getElementById('hyFrame');return {ok,has,doc:f?f.srcdoc:''}});
ok(op.ok&&op.has&&/Hymnes V1/.test(op.doc),'autre appareil : le fichier est lu depuis le serveur et s\'ouvre');
const p3=await mk(null);
const pub=await p3.evaluate(async(eg)=>{const ok=await hymnOpen(eg);const f=document.getElementById('hyFrame');return {ok,doc:f?f.srcdoc:''}},'Eglise H97 Alpha');
ok(pub.ok&&/Hymnes V1/.test(pub.doc),'site public (sans connexion) : « Nos Hymnes » s\'ouvre depuis le serveur');
await p1.evaluate(()=>hymnDel());
ok(await until(()=>cnt(A)===0),'navigateur : « Retirer » supprime aussi le fichier du serveur');
ok(await until(()=>p2.evaluate(()=>Object.keys(db.hymnFiles||{}).length===0)),'autre appareil : la fiche disparaît après la synchronisation');
ok(![p1,p2,p3].some(p=>p.errs.some(e=>/recursion|call stack|is not defined/i.test(e))),'aucune erreur JS');
clean();execSync('rm -rf '+STORE);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.stack||e.message);process.exit(2)});
