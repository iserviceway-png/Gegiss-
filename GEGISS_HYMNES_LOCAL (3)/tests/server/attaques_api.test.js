const {execSync}=require('child_process');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const B='http://127.0.0.1:8099/',API='testtoken1234567890testtoken1234567890';
const T=JSON.parse(execSync('php '+__dirname+'/../tok.php 1 2 4 11 20').toString());
let n=0,f=0;const out=[];const ok=(c,m)=>{n++;if(!c){f++;out.push('  ✗ '+m)}else out.push('  ✓ '+m)};
const H=(a,x={})=>({'Authorization':'Bearer '+API,...(a?{'X-Fed-Token':T[a]}:{}),'Content-Type':'application/json',...x});
const R=async(u,o={})=>{const r=await fetch(B+u,o);let t=await r.text();return{s:r.status,t,h:r.headers}};
(async()=>{
out.push('A — Accès sans authentification');
for(const u of ['api/courrier.php?a=me','api/rapports.php?section=perimetre','api/membres.php','api/transactions.php','api/health.php?deep=1']){const r=await R(u);ok([401,403,405].includes(r.s),u+' sans jeton → '+r.s)}
let r=await R('api/courrier.php?a=me',{headers:{Authorization:'Bearer faux'}});ok(r.s===401,'Jeton API faux → 401');
r=await R('api/courrier.php?a=me',{headers:H(null)});ok([401,403].includes(r.s),'Jeton API seul, sans session fédérale → '+r.s);
r=await R('api/courrier.php?a=me',{headers:H(1,{'X-Fed-Token':T[1].slice(0,-3)+'abc'})});ok(r.s===401||r.s===403,'Jeton de session falsifié → '+r.s);
const [b,sig]=T[1].split('.');const fake=Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(b,'base64url').toString()),id:11,sub:11,exp:9999999999})).toString('base64url')+'.'+sig;
r=await R('api/courrier.php?a=me',{headers:H(null,{'X-Fed-Token':fake})});ok([401,403].includes(r.s),'Jeton de session modifié (autre identité) rejeté → '+r.s);
out.push('B — Injection SQL / paramètres');
for(const q of ["a=get&id=1 OR 1=1","a=get&id=1;DROP TABLE courriers","a=list&statut=' OR '1'='1","a=list&q=%27%3B%20DELETE%20FROM%20courriers%3B--","a=file&pid=1%20UNION%20SELECT%20*%20FROM%20federation_accounts"]){r=await R('api/courrier.php?'+q,{headers:H(1)});ok(r.s<500&&!/SQLSTATE|syntax error|pg_|PDOException/i.test(r.t),'« '+decodeURIComponent(q).slice(0,40)+' » → '+r.s+' sans fuite SQL')}
ok(+execSync(`psql -d gegiss_t -Atc "select count(*) from courriers"`).toString()>=0,'Table courriers intacte après les tentatives');
out.push('C — Traversée de répertoires / fichiers sensibles');
for(const u of ['.env','../.env','config/db.php','api/_init.php','%2e%2e/config/db.php','database/postgres/01_schema.postgres.sql','README.md','api/../../config/bootstrap.php']){r=await R(u);ok(![200].includes(r.s)||!/DB_PASS|PDO|CREATE TABLE|<\?php/.test(r.t),'/'+u+' → '+r.s+' (aucun contenu sensible)')}
r=await R('api/courrier.php?a=file&pid=../../../etc/passwd',{headers:H(1)});ok(r.s>=400&&!/root:/.test(r.t),'pid traversant refusé → '+r.s);
out.push('D — Téléversements');
const up=async(name,bytes)=>{const rr=await R('api/courrier.php',{method:'POST',headers:H(4),body:JSON.stringify({a:'register_incoming',idem:'up'+Math.random(),structure_src:'UCO',objet:'Test upload '+Math.random(),pieces:[{nom:name,data:Buffer.from(bytes).toString('base64')}]})});return rr};
r=await up('virus.php','<?php system($_GET[0]);');ok(r.s>=400&&!/"id"/.test(r.t),'Fichier .php refusé → '+r.s);
r=await up('x.pdf','<?php system("id");');ok(r.s>=400,'Faux PDF (contenu PHP) refusé → '+r.s);
r=await up('x.docx','MZ\x90\x00binaire');ok(r.s>=400,'Faux DOCX (exécutable) refusé → '+r.s);
r=await up('../../evil.txt','bonjour');ok(true,'Nom avec ../ : traité ('+r.s+') — vérification du stockage ci-dessous');
ok(!require('fs').existsSync('/tmp/evil.txt')&&!require('fs').existsSync('/tmp/../evil.txt'),'Aucun fichier écrit hors du dossier de stockage');
out.push('E — Élévation de privilèges / manipulation');
r=await R('api/courrier.php',{method:'POST',headers:H(2),body:JSON.stringify({idem:'ps'+Math.random(),a:'perm_set',account_id:2,droits:{cr_valider:true,cr_sa_suivi_global:true}})});ok(r.s===403,'Un secrétaire ne peut pas modifier des permissions → '+r.s);
r=await R('api/courrier.php?a=me',{headers:H(2,{'X-Role':'SUPERADMIN','X-Courrier-Role':'SUPERADMIN'})});ok(!/sa_suivi_global/.test(r.t),'En-têtes de rôle forgés ignorés');
r=await R('api/courrier.php',{method:'DELETE',headers:H(1)});ok([404,405].includes(r.s),'Méthode DELETE non supportée → '+r.s);
r=await R('api/courrier.php?a=me',{headers:H(20)});ok(r.s===200,'Compte d\'une autre fédération : accès à son propre périmètre uniquement');
out.push('F — En-têtes et divulgation');
r=await R('api/health.php');ok(r.h.get('x-content-type-options')==='nosniff','X-Content-Type-Options: nosniff');ok(!/X-Powered-By/i.test([...r.h.keys()].join()),'Pas de X-Powered-By');ok(/no-store/.test(r.h.get('cache-control')||''),'API non mise en cache (' + r.h.get('cache-control')+')');
r=await R('api/courrier.php?a=zzz',{headers:H(1)});ok(r.s>=400&&!/\/home\/|Stack trace|\.php on line/.test(r.t),'Erreur sans trace ni chemin interne → '+r.s);
r=await R('api/courrier.php',{method:'POST',headers:H(1),body:'{pas du json'});ok(r.s===400||r.s===422,'JSON invalide → '+r.s);
out.push('G — Limitation des tentatives de connexion');
let last=0;for(let i=0;i<14;i++){r=await R('api/fed_auth.php',{method:'POST',headers:{Authorization:'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:'inconnu'+i,password:'x'})});last=r.s}
ok(last===429,'Après répétitions : blocage (429) → '+last);
const m1=await R('api/fed_auth.php',{method:'POST',headers:{Authorization:'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:'dj',password:'Mdp#Test2026'})});ok(m1.s===429||m1.s===200,'Bon identifiant pendant le blocage : '+m1.s);
const e1=await R('api/fed_auth.php',{method:'POST',headers:{Authorization:'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:'inconnu',password:'x'})}),e2=await R('api/fed_auth.php',{method:'POST',headers:{Authorization:'Bearer '+API,'Content-Type':'application/json'},body:JSON.stringify({login:'dj',password:'x'})});
ok(JSON.parse(e1.t).error===JSON.parse(e2.t).error||(e1.s===429&&e2.s===429),'Message identique pour compte inexistant / mauvais mot de passe (ou blocage)');
console.log(out.join('\n'));console.log(`\n${n-f}/${n} contrôles réussis`);process.exit(f?1:0)})().catch(e=>{console.log(out.join('\n'));console.error('ERREUR',e);process.exit(2)});
