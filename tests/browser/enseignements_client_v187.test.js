// V1.87 — Écouter les enseignements : publication depuis le navigateur (audio + PDF), lecture par un visiteur anonyme, téléchargement, avis.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const clean=()=>psql(`DELETE FROM data_trash WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:e87c%'); DELETE FROM teachings WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:e87c%');
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'e87c_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'e87c_%'); UPDATE users SET created_by=NULL WHERE login LIKE 'e87c_%'; DELETE FROM users WHERE login LIKE 'e87c_%'; DELETE FROM login_attempts`);
clean();
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'E87c fed','E87CF','e87cfed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'E87c district','e87cdist' FROM federations WHERE legacy_id='e87cfed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise EnsC Alpha','egl:e87ca' FROM districts WHERE legacy_id='e87cdist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:e87ca'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('e87c_alpha','${hash(PW)}','Alpha e87c',(SELECT id FROM roles WHERE code='admin'),${A},false,false)`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,'enseign',true,true,true,true FROM users WHERE login='e87c_alpha'`);
execSync('rm -rf /tmp/gegiss_rl');
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,300))}return false};
const cfg=([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}};
(async()=>{
const br=await chromium.launch();const errs=[];
const c1=await br.newContext();const p=await c1.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await c1.addInitScript(cfg,[API]);
await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg','e87c_alpha');await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__msgs=[];window.alert=m=>{window.__msgs.push(String(m))}});
// publication via le formulaire : audio (octets MP3 factices avec en-tête ID3) + PDF
await p.evaluate(()=>{cur='enseign';go&&go('enseign')}).catch(()=>{});await p.waitForTimeout(800);
await p.evaluate(()=>{ensForm()});await p.waitForTimeout(400);
const hasDoc=await p.evaluate(()=>!!document.querySelector('#f_doc'));ok(hasDoc,'le formulaire propose de joindre un PDF / HTML / APK');
await p.evaluate(()=>{const mp3=new Uint8Array(3000);mp3.set([0x49,0x44,0x33,3,0,0,0,0,0,0]);ensD={blob:new Blob([mp3],{type:'audio/mpeg'}),nom:'sermon.mp3'};
 const pdf=new Blob(['%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'],{type:'application/pdf'});window._ensDoc={blob:pdf,name:'plan.pdf'};
 $('f_et').value='Thème test client';$('f_ea').value='Pasteur X'});
await p.evaluate(()=>ensSave());
ok(await until(()=>+psql(`SELECT count(*) FROM teachings WHERE church_id=${A}`)===1),'fiche enregistrée dans la base (teachings)');
ok(await until(()=>+psql(`SELECT count(*) FROM teaching_documents tf JOIN teachings t ON t.id=tf.teaching_id WHERE t.church_id=${A}`)===2).catch(()=>false),'2 fichiers (audio + PDF) enregistrés côté serveur');
const msgs=await p.evaluate(()=>window.__msgs.slice());ok(!msgs.some(m=>/PAS .*serveur/.test(m)),'aucune alerte d’échec '+JSON.stringify(msgs).slice(0,200));
// visiteur anonyme, autre appareil
const c2=await br.newContext();const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await c2.addInitScript(cfg,[API]);
await q.goto(BASE);await q.waitForTimeout(1200);
const list=await q.evaluate(async()=>{const c=JSON.parse(localStorage.getItem('egl_api'));const r=await fetch(c.base+'enseignements.php?a=list&voter=zz',{headers:{Authorization:'Bearer '+c.token}});return r.json()});
const it=(list.enseignements||[])[0];ok(!!it&&it.titre==='Thème test client'&&it.files.length===2,'autre appareil (sans connexion) : la liste contient l’enseignement et ses 2 fichiers');
ok(it&&it.dlOk===true,'téléchargement autorisé par défaut');
const pdf=it&&it.files.find(f=>f.kind==='pdf'),au=it&&it.files.find(f=>f.kind==='audio');
const g=async(pid,dl)=>q.evaluate(async([a,pid,dl])=>{const c=JSON.parse(localStorage.getItem('egl_api'));const r=await fetch(c.base+'enseignements.php?a=file&pid='+pid+(dl?'&dl=1':''));return{s:r.status,t:r.headers.get('content-type'),d:r.headers.get('content-disposition')||'',l:(await r.arrayBuffer()).byteLength}},[API,pid,dl]);
let r=await g(au.pid,0);ok(r.s===200&&r.l===3000,'écoute publique du fichier audio (3000 octets)');
r=await g(pdf.pid,1);ok(r.s===200&&/attachment/i.test(r.d),'PDF téléchargeable');
// avis par le visiteur (via l’interface publique : la fonction ensAvis passe par sendVote)
const vote=await q.evaluate(async([sid])=>{const c=JSON.parse(localStorage.getItem('egl_api'));const r=await fetch(c.base+'enseignements.php?a=vote',{method:'POST',headers:{Authorization:'Bearer '+c.token,'Content-Type':'application/json'},body:JSON.stringify({a:'vote',sid,voter:'zz',name:'Marie',kind:'joie',comment:'Merci pour ce message'})});return r.status},[it.sid]);
ok(vote===200&&+psql(`SELECT count(*) FROM teaching_votes`)>=1,'avis du visiteur enregistré');
// l’admin reçoit l’avis dans son navigateur
await p.evaluate(()=>window.__srv.ensFetch(true));
ok(await until(()=>p.evaluate(()=>db.ens.some(e=>(e.avis||[]).some(a=>/Merci pour ce message/.test(a.txt))))),'l’administrateur voit l’avis dans son écran');
// l’administrateur interdit le téléchargement
await p.evaluate(()=>{const e=db.ens.find(x=>x.titre==='Thème test client');ensDlToggle(e.id)});
ok(await until(()=>psql(`SELECT download_allowed FROM teachings WHERE church_id=${A}`).trim()==='f'),'interdiction de téléchargement enregistrée dans la base');
await new Promise(z=>setTimeout(z,1500));console.log('DB dl='+psql(`SELECT d.legacy_id,t.download_allowed,t.id FROM teaching_documents d JOIN teachings t ON t.id=d.teaching_id WHERE t.church_id=${A}`),pdf.pid);r=await g(pdf.pid,1);ok(r.s===403,'téléchargement refusé au public (403) '+JSON.stringify(r));
r=await g(au.pid,0);ok(r.s===200,'écoute toujours permise');
// suppression
await p.evaluate(()=>{const e=db.ens.find(x=>x.titre==='Thème test client');ensDel(e.id)});await p.waitForTimeout(300);await p.evaluate(()=>{const e=document.querySelector('#ensYes');if(e)e.click()});
ok(await until(()=>+psql(`SELECT count(*) FROM teachings WHERE church_id=${A}`)===0),'suppression : retirée de la base');
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();clean();psql(`DELETE FROM churches WHERE legacy_id='egl:e87ca'`);console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
