const {chromium}=require('playwright');
const URL='http://127.0.0.1:8099/index.html';
let ok=0,ko=0;const T=(n,c,x)=>{if(c){ok++;console.log('OK  ',n)}else{ko++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>d.accept());
const calls=[];p.on('request',r=>{if(/\/api\//.test(r.url()))calls.push(r.method()+' '+r.url().split('/api/')[1].split('?')[0]+' '+(r.postData()||'').replace(/"password":"[^"]*"/,'"password":"***"'))});
await p.goto(URL);await p.waitForTimeout(1500);
await p.evaluate(()=>{localStorage.setItem('egl_api',JSON.stringify({base:'http://127.0.0.1:8099/api/',token:'testtoken1234567890testtoken1234567890',use:true}));
 for(const [i,r] of [['c','president_chorale'],['s','secretaire'],['m','moniteur_classe'],['t','tresorier']])db.users.push({id:'x'+i,nom:'U '+r,login:(i==='s'?'fsec':'u_'+i),pw:h('egl|Mdp#Test2026'),role:r,perms:['accueil'],actions:{},eglise:db.eg.nom});save()});
const form=async(l,pw)=>{await p.evaluate(()=>{sessionStorage.clear();me=null;memberUI()});await p.waitForTimeout(300);
 await p.evaluate(([l,pw])=>{document.getElementById('rl_l').value=l;document.getElementById('rl_p').value=pw;rlLogin()},[l,pw]);await p.waitForTimeout(900);
 return p.evaluate(()=>({role:typeof me!=='undefined'&&me?me.role:null,err:(document.getElementById('le')||{}).innerText||''}))};
for(const [l,r] of [['u_c','president_chorale'],['fsec','secretaire'],['u_m','moniteur_classe']]){const x=await form(l,'Mdp#Test2026');T('2.2 formulaire unique : '+r+' reconnu automatiquement',x.role===r,x)}
let x=await form('u_t','Mdp#Test2026');T('2.2 compte d\'une autre catégorie (trésorier) refusé par ce formulaire',x.role===null&&/incorrect/.test(x.err),x);
x=await form('u_c','mauvais');T('2.2 mauvais mot de passe refusé',x.role===null,x);
// Espace Fédération : même identifiant -> session serveur silencieuse
await p.evaluate(()=>{sessionStorage.clear();me=null;db.fedResp=db.fedResp||[];db.fedResp.push({id:'f1',fed:'ACO',nom:'Fed Pres',login:'fpres',pw:h('egl|Mdp#Test2026'),fedRole:'Président',fedDept:'',fedTasks:{}});save();window.adminSpaceUI&&0});
const fnames=await p.evaluate(()=>typeof adminSpaceUI);
await p.evaluate(()=>{db.fedResp=db.fedResp||[];db.fedResp.push({id:'f1',fed:'ACO',nom:'Fed Pres',login:'fpres',pw:h('egl|Mdp#Test2026'),fedRole:'Président',fedDept:'',fedTasks:{}});save();me=null;adminSpaceUI('ACO')});await p.waitForTimeout(400);
await p.evaluate(()=>{document.getElementById('fa_nom').value='fpres';document.getElementById('fa_pw').value='Mdp#Test2026';document.getElementById('fa_fed').value='ACO'});await p.evaluate(()=>{const t=document.getElementById('v17tour');if(t)t.remove()});await p.click('button:has-text("Se connecter")');await p.waitForTimeout(2500);
T('3 connexion réelle à l\'Espace Fédération terminée (aucun gel de l\'interface)',await p.evaluate(()=>!!window._fedSession));
T('3 session serveur ouverte silencieusement avec le même identifiant/mot de passe (Espace Fédération)',await p.evaluate(()=>!!sessionStorage.getItem('egl_fedtok')),calls);
T('3 appel fed_auth avec le même identifiant',calls.some(c=>/fed_auth/.test(c)&&/fpres/.test(c)));
T('3 aucun appel serveur pour un compte local de chorale/moniteur (pas de gaspillage des essais)',!calls.some(c=>/u_c|u_m/.test(c)));
await p.evaluate(()=>{window.crc.open()});await p.waitForTimeout(900);
T('3 « Circuit de courrier » ouvert sans 2e authentification',await p.evaluate(()=>!!document.getElementById('crcRoot')&&!document.getElementById('frpSrv')&&!/non connecté/.test(document.getElementById('crcRoot').innerText)),await p.evaluate(()=>document.getElementById('crcRoot')&&document.getElementById('crcRoot').innerText.slice(0,160)));
T('3 fonction reconnue par le serveur affichée',await p.evaluate(()=>/Directeur général/.test(document.getElementById('crcRoot').innerText)),await p.evaluate(()=>document.getElementById('crcRoot').innerText.slice(0,200)));
await p.evaluate(()=>window.crc.close());
// compte uniquement serveur (réceptionniste) via la connexion habituelle -> circuit directement
await p.evaluate(()=>{sessionStorage.clear();me=null;loginUI()});await p.waitForTimeout(400);
await p.evaluate(()=>{document.getElementById('lg').value='farc';document.getElementById('pw').value='Mdp#Test2026';login()});await p.waitForTimeout(1200);
T('4 réceptionniste (compte serveur) : arrive directement dans le circuit',await p.evaluate(()=>!!document.getElementById('crcRoot')),calls.slice(-3));
T('4 aucun tableau de bord / module général affiché au réceptionniste',await p.evaluate(()=>!document.querySelector('#main')&&!document.querySelector('.admw')));
await p.evaluate(()=>{window.crc.close();sessionStorage.clear();me=null;loginUI()});await p.waitForTimeout(300);
await p.evaluate(()=>{document.getElementById('lg').value='inconnu';document.getElementById('pw').value='x';login()});await p.waitForTimeout(900);
T('4 identifiant inconnu partout : refusé, pas de circuit',await p.evaluate(()=>!document.getElementById('crcRoot')&&/inconnu|incorrect/i.test(document.getElementById('le').innerText)),await p.evaluate(()=>document.getElementById('le').innerText));
await b.close();console.log(ok+' OK / '+ko+' KO','erreurs page:',errs.length?errs:'aucune');process.exit(ko?1:0)})();
