// V1.92 — Radiation, censure, témoignage, PV et transferts de membres : enregistrés sur le serveur et relus par un autre appareil.
const {execSync}=require('child_process');const {chromium}=require('playwright');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const sh=(c,i)=>execSync(c,{input:i,encoding:'utf8'}).trim();const psql=q=>sh('psql -d '+(process.env.TEST_DB||'gegiss_t')+' -At',q+';');
const hash=pw=>sh(`php -r 'echo password_hash($argv[1],PASSWORD_BCRYPT);' '${pw}'`);
const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/',API='testtoken1234567890testtoken1234567890',PW='Admin#Test2026x';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
psql(`DELETE FROM member_transfers WHERE full_name LIKE 'S92 %'; DELETE FROM app_records WHERE church_id IN (SELECT id FROM churches WHERE legacy_id LIKE 'egl:eglises92%' OR legacy_id LIKE 'egl:eglises92%'); DELETE FROM members WHERE legacy_id LIKE 's92%';
 DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 's92_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 's92_%');
 UPDATE users SET created_by=NULL WHERE login LIKE 's92_%'; DELETE FROM users WHERE login LIKE 's92_%'; DELETE FROM login_attempts WHERE login LIKE 's92_%'`);
psql(`INSERT INTO federations (union_id,nom,code,legacy_id) SELECT id,'S92 fed','S92F','s92fed' FROM unions ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO districts (federation_id,nom,legacy_id) SELECT id,'S92 district','s92dist' FROM federations ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise S92 A','egl:eglises92a' FROM districts WHERE legacy_id='s92dist' ON CONFLICT DO NOTHING;
 INSERT INTO churches (district_id,nom,legacy_id) SELECT id,'Eglise S92 B','egl:eglises92b' FROM districts WHERE legacy_id='s92dist' ON CONFLICT DO NOTHING`);
const A=+psql(`SELECT id FROM churches WHERE legacy_id='egl:eglises92a'`);
psql(`INSERT INTO users (login,password_hash,full_name,role_id,church_id,must_change_pw) VALUES ('s92_admin','${hash(PW)}','Admin S92',(SELECT id FROM roles WHERE code='admin'),${A},false)`);
psql(`INSERT INTO user_module_rights (user_id,module,can_view,can_add,can_edit,can_delete) SELECT id,m,true,true,true,true FROM users, unnest(ARRAY['membres','secretariat','transferts']) m WHERE login='s92_admin'`);
execSync('rm -rf /tmp/gegiss_rl');
const cnt=m=>+psql(`SELECT COUNT(*) FROM member_transfers WHERE member_id=(SELECT id FROM members WHERE legacy_id='${m}' AND church_id=${A})`);
(async()=>{
const br=await chromium.launch();const errs=[],dlg=[];
const mkctx=async()=>{const ctx=await br.newContext();const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{dlg.push(d.message());d.accept()});
 await ctx.addInitScript(([a])=>{try{if(!localStorage.getItem('egl_api')){localStorage.setItem('egl_api',JSON.stringify({base:location.origin+'/api/',token:a}));localStorage.setItem('egl_srvmode','1')}}catch(e){}},[API]);
 await pg.goto(URL_);await pg.waitForTimeout(900);await pg.evaluate(()=>loginUI());await pg.fill('#lg','s92_admin');await pg.fill('#pw',PW);await pg.evaluate(()=>login());await pg.waitForTimeout(2500);await pg.reload();await pg.waitForTimeout(3500);return pg};
const pg=await mkctx();const W=ms=>pg.waitForTimeout(ms);
const until=async(f,ms=30000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await new Promise(r=>setTimeout(r,400))}return false};
await pg.evaluate(()=>{const e=me.eglise||'';const T=Date.now();
 db.membres.push({id:'s92r',egl:e,nom:'S92 Radie',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:T},{id:'s92c',egl:e,nom:'S92 Censure',sexe:'F',statut:'Membre',categorie:'Femmes',date:'2026-01-01',par:me.nom,ts:T},{id:'s92t',egl:e,nom:'S92 Temoin',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:T},{id:'s92x',egl:e,nom:'S92 Sortant',sexe:'M',statut:'Membre',categorie:'Hommes',date:'2026-01-01',par:me.nom,ts:T});save()});
ok(await until(()=>psql(`SELECT count(*) FROM members WHERE legacy_id LIKE 's92%'`)==='4'),'4 membres synchronisés sur le serveur');
// radiation / censure / témoignage avec historique, motif et PV
await pg.evaluate(()=>{const g=id=>db.membres.find(m=>m.id===id);const e=me.eglise||'';
 let m=g('s92r');m.statut='Radié';m.active=false;m.motifStatut='Absence prolongée';m.dateStatut='2026-10-10';(m.statutHist=m.statutHist||[]).push({de:'Membre',vers:'Radié',par:me.nom,motif:'Absence prolongée',date:'2026-10-10'});
 m=g('s92c');m.statut='Censuré';m.motifStatut='Discipline';m.censureFin='2027-01-10';(m.statutHist=m.statutHist||[]).push({de:'Membre',vers:'Censuré',par:me.nom,motif:'Discipline'});
 m=g('s92t');m.statut='Témoignage';m.motifStatut='Départ sans lettre';
 db.docs.push({id:'s92pv',ref:'PV-S92',egl:e,type:'PV',sens:'Sortant',objet:'PV du conseil — radiation S92 Radie',contenu:'Décision du conseil',date:'2026-10-10',st:'Validé',sec:me.nom,att:[]});
 db.statutDemandes=db.statutDemandes||[];db.statutDemandes.push({id:'s92d',mid:'s92c',demande:'Censuré',egl:e,par:me.nom});save()});
ok(await until(()=>psql(`SELECT string_agg(status,',' ORDER BY legacy_id) FROM members WHERE legacy_id IN ('s92r','s92c','s92t')`)==='Censuré,Radié,Témoignage'),'serveur : statuts Radié, Censuré, Témoignage enregistrés');
ok(psql(`SELECT extra->'statutHist'->0->>'motif' FROM members WHERE legacy_id='s92r'`)==='Absence prolongée'&&psql(`SELECT extra->>'censureFin' FROM members WHERE legacy_id='s92c'`)==='2027-01-10','serveur : motif, historique du statut et date de fin de censure conservés');
ok(await until(()=>+psql(`SELECT count(*) FROM app_records WHERE coll='docs' AND rid='s92pv'`)===1&&+psql(`SELECT count(*) FROM app_records WHERE coll='statutDemandes' AND rid='s92d'`)===1),'serveur : PV du conseil et demande de statut enregistrés');
// transfert sortant (serveur)
await pg.evaluate(()=>{db.docs.push({id:'s92dt',ref:'DOC-s92dt',egl:curEgl(),type:'Lettre de transfert',sens:'Sortant',objet:'Transfert S92 Sortant',contenu:'x',mb:'S92 Sortant',destE:'Eglise S92 B',att:['p'],date:today(),st:'Validé',approved:true,sec:me.nom,mode:'Directe',approvalRequired:true,h:[],trf:{mid:'s92x',mb:'S92 Sortant',dest:'Eglise S92 B'}});save()});await W(2500);await pg.evaluate(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m));window.ensAsk=async()=>true;trfActivate(db.docs.find(x=>x.id==='s92dt'))});await W(5000);
ok(await until(()=>psql(`SELECT status FROM members WHERE legacy_id='s92x'`)==='Transféré'),'transfert sortant : membre « Transféré » sur le serveur');
ok(+psql(`SELECT count(*) FROM member_transfers WHERE member_id=(SELECT id FROM members WHERE legacy_id='s92x' AND church_id=${A})`)===1,'transfert sortant : une ligne member_transfers');
ok(await until(()=>+psql(`SELECT count(*) FROM app_records WHERE coll='transfertsMembres' AND church_id=${A}`)>=1),'registre local des transferts de membres enregistré sur le serveur');
ok(await until(()=>psql(`SELECT data->>'st' FROM app_records WHERE coll='docs' AND rid='s92dt'`)==='Archivé'),'lettre de transfert archivée : copie serveur à jour');
// second appareil
const p2=await mkctx();await p2.waitForTimeout(8000);
const rd=await p2.evaluate(()=>{const g=id=>db.membres.find(m=>m.id===id)||{};return {r:g('s92r').statut,c:g('s92c').statut,t:g('s92t').statut,x:g('s92x').statut,h:(g('s92r').statutHist||[]).length,mo:g('s92r').motifStatut,cf:g('s92c').censureFin,pv:!!(db.docs||[]).find(d=>d.id==='s92pv'),dm:(db.statutDemandes||[]).length,tr:(db.transferts||[]).some(t=>t.memberId==='s92x')}});
ok(rd.r==='Radié'&&rd.c==='Censuré'&&rd.t==='Témoignage'&&rd.x==='Transféré','autre appareil : statuts Radié / Censuré / Témoignage / Transféré relus ('+JSON.stringify([rd.r,rd.c,rd.t,rd.x])+')');
ok(rd.h===1&&rd.mo==='Absence prolongée'&&rd.cf==='2027-01-10','autre appareil : historique, motif et fin de censure relus');
ok(rd.pv&&rd.dm>=1&&rd.tr,'autre appareil : PV, demande de statut et registre des transferts relus');
// réadmission côté serveur (autre poste) puis relecture
psql(`UPDATE members SET status='Membre', extra = jsonb_set(extra,'{statut}','"Membre"') WHERE legacy_id='s92r' AND church_id=${A}`);
await p2.evaluate(()=>window.__srv&&window.__srv.trPull&&window.__srv.trPull());
await p2.waitForTimeout(1000);
ok(errs.length===0,'aucune erreur JavaScript '+errs.join('|'));
await br.close();
psql(`DELETE FROM app_records WHERE church_id=${A}`);psql(`DELETE FROM member_transfers WHERE full_name LIKE 'S92 %'`);psql(`DELETE FROM members WHERE legacy_id LIKE 's92%'`);
psql(`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE login LIKE 's92_%'); DELETE FROM user_module_rights WHERE user_id IN (SELECT id FROM users WHERE login LIKE 's92_%'); UPDATE users SET created_by=NULL WHERE login LIKE 's92_%'; DELETE FROM users WHERE login LIKE 's92_%'`);
psql(`DELETE FROM churches WHERE legacy_id IN ('egl:eglises92a','egl:eglises92b')`);
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
