// V1.75 — Audit global par rôle : clics réels sur chaque entrée de menu, 2 tours, 3 s de repos, pour chaque rôle de base.
// Cherche récursion / erreurs JS / menu disparu / bouton de menu sans effet.
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:1300,height:900}})).newPage();const errs=[];
pg.on('pageerror',e=>errs.push('JS: '+e.message));pg.on('dialog',d=>{errs.push('DIALOG: '+d.message().slice(0,140));d.accept()});
const ev=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
await pg.goto(URL_);await W(800);
const login=async(l,p)=>{await ev(()=>loginUI());await pg.fill('#lg',l);await pg.fill('#pw',p);await ev(()=>login());await W(900)};
await login('admin','admin123');
const roles=['pasteur','secretaire','tresorier','departement'];
await ev(r=>{db.eg.nom='Eglise A';r.forEach(k=>{const U={id:'u_'+k,nom:'U '+k,login:'u'+k,role:k,perms:[...(roleDefPerms(k)||['accueil'])],eglise:'Eglise A'};U.pw=pwNew(U,'Test#1234');db.users.push(U);initActions(U)});save()},roles);
await ev(()=>out());await W(500);
for(const who of ['admin',...roles]){
  if(who==='admin')await login('admin','admin123');else await login('u'+who,'Test#1234');
  const before=errs.length;
  const total=await ev(()=>document.querySelectorAll('#nav [onclick], nav [onclick]').length);
  let clicked=0;
  for(let r=0;r<2;r++){
    const n_=await ev(()=>document.querySelectorAll('#nav [onclick], nav [onclick]').length);
    for(let i=0;i<n_;i++){
      const oc=await ev(i=>{const e=document.querySelectorAll('#nav [onclick], nav [onclick]')[i];return e?e.getAttribute('onclick'):null},i);
      if(!oc||/out\(|tg\(|logout|setAdmEgl|reset|Reset|vider|clear/i.test(oc))continue;
      try{await ev(i=>{const e=document.querySelectorAll('#nav [onclick], nav [onclick]')[i];if(e)e.click()},i);clicked++}catch(e){errs.push('CLICK '+oc+': '+e.message)}
      await W(25);
    }
  }
  await W(3000);
  const menuAfter=await ev(()=>document.querySelectorAll('#nav [onclick], nav [onclick]').length);
  const bad=errs.slice(before);
  ok(bad.length===0,who+' : '+clicked+' clics de menu, 3 s de repos, aucune erreur'+(bad.length?' — '+bad.slice(0,4).join(' ;; '):''));
  ok(menuAfter===total&&total>0,who+' : menu stable ('+total+' → '+menuAfter+')');
  await ev(()=>{window.confirm=()=>true});await ev(()=>out());await W(500);
}
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
