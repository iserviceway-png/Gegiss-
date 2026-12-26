// V1.104 — Appels reliés au serveur : configuration ICE/TURN fournie par api/appels.php (identifiants temporaires signés) + appel réel entre 2 utilisateurs via le relais serveur.
const {execSync,spawn}=require('child_process');const crypto=require('crypto');const fs=require('fs');const {chromium}=require('playwright');
const ENV=require('path').resolve(__dirname,'../env.test');process.env.GEGISS_ENV_FILE=ENV;
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const BASE='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const until=async(f,ms=30000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await new Promise(r=>setTimeout(r,400))}return false};
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c1104_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 'c1104_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 'c1104_%'; DELETE FROM users WHERE login LIKE 'c1104_%'; DELETE FROM login_attempts WHERE login LIKE 'c1104_%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'C1104 fed','C1104F','c1104fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'C1104 district','c1104dist' FROM federations WHERE legacy_id='c1104fed' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise C1104 Alpha','egl:c1104alpha' FROM districts WHERE legacy_id='c1104dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:c1104alpha'`);
for(const l of ['c1104_a','c1104_b'])psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,is_super,must_change_pw) VALUES ('${l}','${hash(PW)}','${l}',(SELECT id FROM roles WHERE code='admin'),${A},false,false)`);
execSync('rm -rf /tmp/gegiss_rl');
const H={'Authorization':'Bearer '+API,'Content-Type':'application/json'};
const login=async(b,l)=>{const r=await fetch(b+'api/auth.php?a=login',{method:'POST',headers:H,body:JSON.stringify({login:l,password:PW})});return (await r.json()).token};
(async()=>{
// ---- A. API ICE avec TURN (serveur PHP dédié, secret partagé)
const SECRET='turn-secret-test-0123456789abcdef';const envT='/tmp/env.turn.test';
fs.writeFileSync(envT,fs.readFileSync(ENV,'utf8')+`\nTURN_URLS=turn:turn.exemple.test:3478?transport=udp,turns:turn.exemple.test:5349?transport=tcp,javascript:alert(1)\nTURN_SECRET=${SECRET}\nTURN_TTL=600\n`);
const php=spawn('php',['-S','127.0.0.1:8097','-t',require('path').resolve(__dirname,'../../public_html')],{env:{...process.env,GEGISS_ENV_FILE:envT},stdio:'ignore'});
await new Promise(r=>setTimeout(r,1500));const B2='http://127.0.0.1:8097/';
try{
 const T=await login(B2,'c1104_a');const g=(a,tok)=>fetch(B2+'api/appels.php?a='+a,{headers:{...H,...(tok?{'X-User-Token':tok}:{})}}).then(async r=>({s:r.status,t:await r.text()}));
 let r=await g('ice');ok(r.s===401||r.s===403,'ICE refusé sans compte connecté ('+r.s+')');
 r=await g('ice',T);const j=JSON.parse(r.t);ok(r.s===200&&j.turn===true,'ICE : TURN annoncé');
 const t=(j.iceServers||[]).find(x=>x.username);ok(!!t&&t.urls.length===2&&t.urls.every(u=>/^turns?:/.test(u)),'ICE : 2 URL TURN valides, l\'URL piégée (javascript:) est écartée');
 const exp=+String(t.username).split(':')[0];ok(exp>Date.now()/1000+500&&exp<Date.now()/1000+700,'ICE : identifiant temporaire expirant dans ~600 s');
 ok(t.credential===crypto.createHmac('sha1',SECRET).update(t.username).digest('base64'),'ICE : identifiant signé HMAC-SHA1 (compatible coturn)');
 ok(!r.t.includes(SECRET),'ICE : le secret partagé n\'est jamais renvoyé');
 ok((j.iceServers||[]).some(x=>!x.username&&x.urls.some(u=>/^stun:/.test(u))),'ICE : serveurs STUN présents');
 r=await g('status',T);ok(JSON.parse(r.t).mode==='ephemeral'&&!r.t.includes(SECRET),'état : mode « ephemeral », sans secret');
}finally{php.kill()}
// ---- B. sans TURN sur le serveur de test
const Ta=await login(BASE,'c1104_a');let r0=await fetch(BASE+'api/appels.php?a=ice',{headers:{...H,'X-User-Token':Ta}}).then(r=>r.json());
ok(r0.turn===false&&r0.iceServers.length===1,'sans TURN configuré : STUN seul, aucune erreur');
// ---- C. appel réel entre deux utilisateurs via le relais serveur
const br=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const mk=async(l)=>{const c=await br.newContext({permissions:['microphone','camera']});const p=await c.newPage();p.on('dialog',d=>d.accept());p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await c.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await p.goto(BASE);await p.waitForTimeout(900);await p.evaluate(()=>loginUI());await p.fill('#lg',l);await p.fill('#pw',PW);await p.evaluate(()=>login());await p.waitForTimeout(5000);
 await p.evaluate(()=>document.querySelectorAll('#v17tour').forEach(t=>t.remove()));return p};
const pa=await mk('c1104_a'),pb=await mk('c1104_b');
ok(await until(async()=>(await pa.evaluate(()=>!!(window.__callIce&&window.__callIce.servers.length))),30000),'app : la configuration ICE du serveur est chargée côté appareil');
const ka=await pa.evaluate(()=>'u:'+me.id),kb=await pb.evaluate(()=>'u:'+me.id);
// chaque appareil doit connaître l'autre compte (annuaire local) : ajout local minimal
for(const [p,o] of [[pa,'c1104_b'],[pb,'c1104_a']])await p.evaluate(([l,egl])=>{if(!db.users.some(u=>u.login===l)){db.users.push({id:'t_'+l,nom:l,login:l,role:'admin',eglise:egl,perms:['accueil'],actions:{}});save()}},[o,await p.evaluate(()=>curEgl())]);
const idB=await pa.evaluate(()=>(db.users.find(u=>u.login==='c1104_b')||{}).id);
console.log('   (clé appelant '+ka+', appelé '+kb+', annuaire local de A : '+idB+')');
await pa.evaluate(k=>{try{v31Call(k,'audio')}catch(e){}},kb);
const ring=await until(async()=>await pb.evaluate(()=>!!document.querySelector('#v31ov')),40000);
ok(ring,'appel : l\'écran « Appel entrant » apparaît chez le destinataire (signalisation par le serveur)');
if(ring){await pb.evaluate(()=>v31Accept());
 const ca=await until(async()=>await pa.evaluate(()=>/communication/i.test((document.getElementById('v31st')||{}).textContent||'')),45000);
 const cb=await until(async()=>await pb.evaluate(()=>/communication/i.test((document.getElementById('v31st')||{}).textContent||'')),45000);
 ok(ca&&cb,'appel : les deux appareils sont « En communication » (audio WebRTC établi)');
 await pa.evaluate(()=>v31Hang());
 ok(await until(async()=>!(await pb.evaluate(()=>!!document.querySelector('#v31ov'))),30000),'raccrocher chez l\'appelant ferme l\'appel chez l\'autre');}
ok(pa.errs.length+pb.errs.length===0,'aucune erreur JavaScript ('+[...pa.errs,...pb.errs].join(' | ')+')');
await br.close();console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0)})().catch(e=>{console.log(e.stack);process.exit(1)});
