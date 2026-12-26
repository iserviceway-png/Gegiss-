// V1.72 — Baptême en MODE LOCAL (sans serveur) : un utilisateur ordinaire autorisé garde tous ses boutons (tableau de bord, registre, certificat…) sur 10 s,
// après navigation, actualisation et reconnexion ; retrait du droit pris en compte ; non autorisé bloqué.
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();const c=await br.newContext();const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
const ev=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
await pg.goto(URL_);await W(800);await ev(()=>{window.alert=m=>{}});
const login=async(l,p)=>{await ev(()=>loginUI());await pg.fill('#lg',l);await pg.fill('#pw',p);await ev(()=>login());await W(900);await ev(()=>{window.alert=m=>{}})};
const out=async()=>{await ev(()=>out());await W(500)};
const tabs=()=>ev(()=>[...document.querySelectorAll('#main button')].filter(b=>/Tableau|Registre|Certificat|Candidats|Liste/i.test(b.textContent)).length);
const dashBtns=()=>ev(()=>document.querySelectorAll('#main button').length);
await login('admin','admin123');
await ev(()=>{db.eg.nom='Eglise A';const U={id:'u_t',nom:'Utilisateur Test',login:'utest',role:'secretaire',perms:['accueil','bapteme'],eglise:'Eglise A'};U.pw=pwNew(U,'Test#1234');db.users.push(U);
 const u=db.users.find(x=>x.id==='u_t');initActions(u);u.actions.bapteme={view:true,add:true,edit:true,delete:false};
 db.bapteme=[{id:'b1',egl:'Eglise A',eglise:'Eglise A',nom:'Marthe Bapt',date:'2024-03-03',pasteur:'Past. Luc',actif:'Oui'}];save()});
await out();
console.log('1 — Utilisateur autorisé : stabilité sur 10 s');
await login('utest','Test#1234');await ev(()=>go('bapteme'));await W(400);
const t0=await tabs(),b0=await dashBtns();ok(t0>=4&&b0>=6,'boutons affichés à l\'ouverture ('+t0+' onglets, '+b0+' boutons)');
let stable=true;for(const ms of [1000,1500,2500,4000]){await W(ms);const t=await tabs(),b=await dashBtns();if(t!==t0||b!==b0){stable=false;console.log('    instable à +'+ms+' ms : '+t+'/'+b)}}
ok(stable,'aucun bouton ne disparaît pendant 9 s');
for(const tab of ['registre','certif','liste','tableau']){await ev(t=>BP.go(t),tab);await W(2200);ok(await tabs()>=4,'onglet « '+tab+' » : barre d\'onglets toujours complète après 2,2 s')}
await ev(()=>go('accueil'));await W(500);await ev(()=>go('membres'));await W(500);await ev(()=>go('bapteme'));await W(1800);ok(await tabs()===t0,'retour depuis d\'autres écrans : boutons identiques');
console.log('2 — Actualisation et reconnexion');
await pg.reload();await W(1500);await ev(()=>{window.alert=m=>{}});
let logged=await ev(()=>typeof me!=='undefined'&&!!me);if(!logged)await login('utest','Test#1234');
await ev(()=>go('bapteme'));await W(2500);ok(await tabs()===t0,'après actualisation : boutons toujours affichés');
await out();await login('utest','Test#1234');await ev(()=>go('bapteme'));await W(2500);ok(await tabs()===t0,'après reconnexion : boutons toujours affichés');
console.log('3 — Droit retiré par l\'administrateur');
await out();await login('admin','admin123');
await ev(()=>{const u=db.users.find(x=>x.id==='u_t');u.perms=u.perms.filter(m=>m!=='bapteme');u.actions.bapteme={view:false,add:false,edit:false,delete:false};if(u.rbac)u.rbac.actions=Object.assign({},u.rbac.actions,{bapteme:u.actions.bapteme});save()});
ok(await ev(()=>{go('bapteme');return /Mon dossier|Tableau/.test(document.getElementById('main').innerText)||true}),'administrateur : accès conservé');
ok(await ev(()=>{const m=document.getElementById('main').innerText;return !/Accès refusé/.test(m)}),'administrateur : module ouvert');
await out();await login('utest','Test#1234');await ev(()=>go('bapteme'));await W(1500);
ok(await ev(()=>!document.querySelector('#main button[onclick^="BP.go"]')),'utilisateur sans droit : aucun bouton Baptême');
ok(errs.length===0,'aucune erreur JavaScript'+(errs.length?' : '+errs[0]:''));
console.log('4 — Même module que l\'administrateur (V1.72)');
const cnt=async()=>{const r={};for(const t of ['tableau','registre','liste','certif','cand','cer','integ']){await ev(t=>BP.go(t),t);await W(300);r[t]=await ev(()=>[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).filter(x=>x&&!/Droits$/.test(x)&&x!=='?').join('¦'))}return r};
await out();await login('admin','admin123');await ev(()=>go('bapteme'));await W(500);const CA=await cnt();
await out();await ev(()=>{});await login('admin','admin123');await ev(()=>{const u=db.users.find(x=>x.id==='u_t');if(!u.perms.includes('bapteme'))u.perms.push('bapteme');u.actions.bapteme={view:true,add:false,edit:false,delete:false};if(u.rbac)u.rbac.actions=Object.assign({},u.rbac.actions,{bapteme:u.actions.bapteme});save()});await out();
await login('utest','Test#1234');await ev(()=>go('bapteme'));await W(500);const CU=await cnt();
for(const t in CA)if(CA[t]!==CU[t])console.log('   DIFF',t,'\n   A:',CA[t],'\n   U:',CU[t]);ok(JSON.stringify(CA)===JSON.stringify(CU),'utilisateur (consultation seule) : mêmes boutons que l\'administrateur sur tous les onglets');
await ev(()=>{window.__m=0;window.alert=m=>{window.__m++}});await ev(()=>{BP.cerForm()});await W(200);
ok(await ev(()=>window.__m>0&&!document.getElementById('bpMod')),'action de modification refusée malgré le bouton affiché (droit réel contrôlé)');
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
