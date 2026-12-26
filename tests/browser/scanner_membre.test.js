const {chromium}=require('playwright');
const URL='http://127.0.0.1:8099/index.html';
let ok=0,ko=0;const T=(n,c,x)=>{if(c){ok++;console.log('OK  ',n)}else{ko++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>d.accept());
const calls=[];
await p.route('http://srv.test/api/**',async r=>{const u=r.request().url(),body=r.request().postData()||'';calls.push(u.split('/api/')[1]+' '+body);
 if(/fed_auth/.test(u)){const j=JSON.parse(body);if(j.login==='recep1'&&j.password==='Mdp1')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,token:'T.T',expires_in:28800,account:{nom:'Récep',role:'Secrétaire',federation:'ACO'}})});
  if(j.login==='sec1'&&j.password==='pw1234')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,token:'T2.T2',expires_in:28800,account:{nom:'Sec',role:'Secrétaire',federation:'ACO'}})});
  return r.fulfill({status:401,contentType:'application/json',body:JSON.stringify({ok:false,error:'Identifiants incorrects.'})})}
 return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,compte:{role:'REC_ENTRANT',fonction:'Réceptionniste',structure:'ACO'},droits:[],courriers:[]})})});
await p.goto(URL);await p.waitForTimeout(1500);
await p.evaluate(()=>{localStorage.setItem('egl_api',JSON.stringify({base:'http://srv.test/api/',token:'testtoken1234567890testtoken1234567890',use:true}));
 db.membres=[{id:'m1',nom:'Jean Test',tel:'0811',egl:db.eg.nom,statut:'Actif',qrk:'ABCDE-FGHJK'}];
 for(const [i,r] of [['c','president_chorale'],['s','secretaire'],['m','moniteur_classe']])db.users.push({id:'x'+i,nom:'U '+r,login:'u_'+i,pw:'x',role:r,perms:['accueil'],actions:{},eglise:db.eg.nom});
 db.users.push({id:'xz',nom:'Trésorier',login:'u_t',pw:'x',role:'tresorier',perms:['accueil'],actions:{},eglise:db.eg.nom});save();
 for(const u of db.users.filter(u=>u.id.startsWith('x')))u.pw=u.pw;});
// mot de passe via pwOK : on utilise setPw si dispo
const setPw=await p.evaluate(()=>{const f=['setPw','pwSet','hashPw','pwH'].find(n=>typeof window[n]==='function');return f||null});
console.log('pw helper',setPw);
await p.evaluate(()=>{me=null;memberUI()});await p.waitForTimeout(300);
T('1 un seul formulaire responsables (pas de 3 blocs)',await p.evaluate(()=>document.querySelectorAll('#rlBox input').length===2&&!document.querySelector('#rlBox details')&&document.querySelectorAll('#rlBox button').length===1));
T('1 bouton « Scanner ma carte » présent dans Mon espace membre',await p.evaluate(()=>/Scanner ma carte/.test(document.getElementById('root').innerText)));
await p.evaluate(()=>{me=null;loginUI()});await p.waitForTimeout(500);
T('1 pas de « Scanner ma carte » sur la page de connexion',await p.evaluate(()=>!/Scanner ma carte/.test(document.getElementById('root').innerText)));
// scanner : ouvre et vérifie
await p.evaluate(()=>{me=null;memberUI()});await p.waitForTimeout(400);
await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/Scanner ma carte/.test(b.textContent)).click());await p.waitForTimeout(300);
T('1 le bouton ouvre réellement le scanner',await p.evaluate(()=>!!document.getElementById('v33sc')&&!!document.getElementById('v33go')));
const sc=async(v)=>{await p.evaluate(v=>{window.v33ScanClose&&0;document.getElementById('v33txt').value=v;document.getElementById('v33go').click()},v);await p.waitForTimeout(700);return p.evaluate(()=>({msg:(document.getElementById('v33smsg')||{}).innerText||'',home:/Jean Test/.test(document.getElementById('root').innerText)&&!document.getElementById('v33sc')}))};
let r=await sc('ABCDE-FGHJK');T('1 carte non activée (QR inactif) : accès refusé',/inactif/i.test(r.msg),r);
await p.evaluate(()=>{db.membres[0].qrOn=true;db.membres[0].qrExp='2099-01-01';save()});
r=await sc('ZZZZZ-ZZZZZ');T('1 carte inconnue : accès refusé',/refus/i.test(r.msg),r);
r=await sc('ABCDE-FGHJK');T('1 carte active et authentique : espace du membre ouvert',r.home,r);
await b.close();console.log(ok+' OK / '+ko+' KO','erreurs page:',errs.length?errs:'aucune');process.exit(ko?1:0)})();
