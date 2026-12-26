// V1.75 — Audit global : navigation répétée de tous les écrans (admin puis utilisateur Membres+Baptême), à la recherche de
// récursions, erreurs JS, menus disparus. Aucune erreur tolérée.
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext()).newPage();const errs=[];
pg.on('pageerror',e=>errs.push('JS: '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE: '+m.text())});
pg.on('dialog',d=>{errs.push('DIALOG: '+d.message().slice(0,160));d.accept()});
const ev=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
await pg.goto(URL_);await W(800);
const login=async(l,p)=>{await ev(()=>loginUI());await pg.fill('#lg',l);await pg.fill('#pw',p);await ev(()=>login());await W(900)};
const sig=()=>ev(()=>[document.querySelectorAll('#nav [onclick], nav [onclick]').length,[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).join('|')].join('#'));
const settle=async()=>{let p='',k=0;for(let i=0;i<30&&k<4;i++){const c=await sig();k=c===p?k+1:0;p=c;await W(300)}return p};
const menuCount=()=>ev(()=>document.querySelectorAll('#nav button, #nav a, nav button, nav a, .nav button, .nav a, aside button, aside a, #menu button, #menu a').length);
async function tour(label,rounds){
  const views=await ev(()=>Object.keys(V).filter(v=>can(v)));const bad=[];await settle();const m0=await menuCount();
  let mR1=m0;
  for(let r=0;r<rounds;r++){if(r===1)mR1=await menuCount();for(const v of views){const before=errs.length;
    try{await ev(x=>go(x),v)}catch(e){errs.push('EVAL '+v+': '+e.message)}
    await W(30);if(errs.length>before)bad.push(v+' → '+errs.slice(before).join(' | ').slice(0,200));
    // fermer d'éventuels verrous/fenêtres sans les contourner
  }}
  const m1=await menuCount();
  ok(bad.length===0,label+' : '+views.length+' écrans × '+rounds+' tours sans erreur'+(bad.length?' — '+bad.slice(0,8).join(' ;; '):''));
  ok(m0>0&&m1>=m0&&m1===mR1,label+' : menu stable et jamais réduit ('+m0+' à la connexion → '+mR1+' après 1 tour → '+m1+' après le dernier)');
  ok(!errs.some(e=>/recursion|call stack|RangeError/i.test(e)),label+' : aucune récursion');
}
await login('admin','admin123');
await tour('Administrateur',3);
// opérations répétées puis menu
await ev(()=>{for(let i=0;i<30;i++){save();go('membres');go('accueil')}});await W(300);
ok(await menuCount()>0,'Administrateur : menu présent après 30 opérations enchaînées');
ok(!errs.some(e=>/recursion|call stack/i.test(e)),'Administrateur : aucune récursion après opérations enchaînées');
await ev(()=>{db.eg.nom='Eglise A';const U={id:'u_g',nom:'Utilisateur G',login:'ug',role:'secretaire',perms:['accueil','membres','bapteme'],eglise:'Eglise A'};U.pw=pwNew(U,'Test#1234');db.users.push(U);initActions(U);U.actions.membres={view:true,add:true,edit:true,delete:false};U.actions.bapteme={view:true,add:true,edit:true,delete:false};save()});
await ev(()=>out());await W(500);
await login('ug','Test#1234');
await tour('Utilisateur Membres+Baptême',2);
await ev(()=>go('membres'));await settle();
const b1=await ev(()=>[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).join('|'));
await ev(()=>go('accueil'));await ev(()=>go('membres'));await settle();
const b2=await ev(()=>[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).join('|'));
ok(b1===b2&&b1.length>0,'Membres (utilisateur) : boutons identiques après changement de page');
await pg.reload();await W(1500);if(!(await ev(()=>typeof me!=='undefined'&&!!me)))await login('ug','Test#1234');
await ev(()=>go('membres'));await settle();
const b3=await ev(()=>[...document.querySelectorAll('#main button')].map(b=>b.textContent.trim()).join('|'));
ok(b3===b1,'Membres (utilisateur) : boutons identiques après actualisation');
// Garde-fou : une boucle de rendu artificielle (go → rendu → go) est confinée, menu intact, pas de dépassement de pile.
await ev(()=>out());await W(400);await login('admin','admin123');
const e1=errs.length;
await ev(()=>{window.__oM=V.membres;V.membres=function(){go('membres');return window.__oM.apply(this,arguments)};go('membres')});await W(400);
const loops=await ev(()=>window.__goLoops.length);
await ev(()=>{V.membres=window.__oM});
ok(loops>=1,'boucle de rendu artificielle détectée et interrompue (diagnostic go : '+loops+' trace)');
ok(!errs.slice(e1).some(e=>/recursion|call stack|Maximum/i.test(e)),'aucun dépassement de pile malgré la boucle artificielle');
await ev(()=>go('accueil'));await W(300);ok(await menuCount()>0,'menu intact après la boucle artificielle');
if(errs.length)console.log(errs.slice(0,15).join('\n'));
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
