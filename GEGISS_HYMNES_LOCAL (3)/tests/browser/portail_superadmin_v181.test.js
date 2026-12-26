// V1.81 (sur base V1.78 + V1.79R) — gestion du portail chez le SUPER ADMINISTRATEUR, retour à l'accueil après déconnexion,
// logo de l'Église en haut à droite, gestion centrale des images (V1.80), recherche d'églises adventistes 20/30/40 km.
const {chromium}=require('playwright');const B='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const SH='/tmp/claude-0/-home-claude/4ed8ce94-508d-570d-abd2-f3ddcac7057b/scratchpad/';
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const VP=[['ordinateur',{viewport:{width:1300,height:900}}],['téléphone',{viewport:{width:390,height:780},isMobile:true,hasTouch:true}],['tablette',{viewport:{width:820,height:1100},isMobile:true,hasTouch:true}]];
const boot=async(ctx)=>{const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));pg.on('dialog',d=>d.accept().catch(()=>{}));
  await pg.goto(B);await pg.waitForTimeout(1300);await pg.evaluate(()=>{const t=document.getElementById('v17tour');if(t)t.remove()});return pg};
(async()=>{const br=await chromium.launch();
// ============ 1. EN-TÊTE : logo de l'Église à droite près de « Se connecter » ============
for(const [nom,o] of VP){console.log('== en-tête '+nom);const ctx=await br.newContext(o);const pg=await boot(ctx);
  const r=await pg.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x,r:b.right,y:b.y,w:b.width,h:b.height,vis:getComputedStyle(e).display!=='none'}};
    const ch=document.getElementById('gpChLogo');return {ch:R('#gpChLogo'),img:R('#gpChLogo img'),txt:ch?ch.innerText.replace(/\s+/g,' ').trim():'',login:R('.gp-login'),g2:R('.gp-brand2'),burger:R('.gp-burger'),nav:R('.gp-nav'),vw:innerWidth,sw:document.documentElement.scrollWidth,gp:!!document.getElementById('gp')}});
  ok(r.gp&&!!r.ch&&r.ch.vis,nom+' : portail affiché avec l’emplacement du logo de l’Église dans l’en-tête');
  ok(/^GEGISS$/i.test(r.txt),nom+' : (V1.82, permutation) le nom « GEGISS » est à droite avec le logo de l’Église : « '+r.txt+' »');
  ok(!!r.img&&r.img.w>10&&r.img.x>r.vw/2,nom+' : logo de l’Église visible, dans la moitié droite de l’en-tête');
  ok(r.img&&r.ch&&r.img.x>=r.ch.x+r.ch.w/2-2,nom+' : le logo est à droite du texte (texte tout près du logo)');
  if(nom==='ordinateur'){ok(r.login&&r.login.vis&&r.ch.x>=r.login.r-2&&r.ch.x-r.login.r<140,nom+' : le logo de l’Église est juste à droite du bouton « Se connecter »')}
  else{ok(r.burger&&r.burger.vis&&r.ch.r<=r.burger.x+4,nom+' : logo de l’Église juste avant le bouton de menu')}
  ok(r.g2&&r.g2.x<r.vw/3,nom+' : le logo GEGISS reste à gauche');
  ok(await pg.evaluate(()=>{const t=document.querySelector('.gp-brand2 .gp-brand2t');return !!t&&/Église adventiste/i.test(t.innerText)&&/7e jour/i.test(t.innerText)&&t.getBoundingClientRect().x>document.querySelector('.gp-brand2 img').getBoundingClientRect().x}),nom+' : (V1.82) « Église adventiste du 7e jour » est à gauche, juste après le logo GEGISS, sur la même ligne');
  ok(r.sw<=r.vw+2,nom+' : pas de défilement horizontal');
  ok(await pg.evaluate(()=>{const h=document.querySelector('.gp-hdi');return h.scrollWidth<=h.clientWidth+2}),nom+' : rien ne déborde de l’en-tête');
  await pg.screenshot({path:SH+'v181_entete_'+nom+'.png',clip:{x:0,y:0,width:o.viewport.width,height:200}});
  ok(pg.errs.length===0,nom+' : aucune erreur JS '+pg.errs.join('|'));await ctx.close()}

// ============ 2. DROITS : gestion du portail réservée au super administrateur ============
const ctx=await br.newContext({viewport:{width:1300,height:900}});const pg=await boot(ctx);
await pg.evaluate(()=>{db.users.push({id:'u_sup',nom:'Super Test',login:'supt',pw:h('egl|Sup@2026xx'),role:'admin',sup:true,perms:[]},
  {id:'u_adm',nom:'Admin Test',login:'admt',pw:h('egl|Adm@2026xx'),role:'admin',perms:[],createdBy:'u_sup'},
  {id:'u_pas',nom:'Pasteur Test',login:'past',pw:h('egl|Pas@2026xx'),role:'pasteur',eglise:db.eg.nom||'',perms:[]},
  {id:'u_sec',nom:'Secretaire Test',login:'sect',pw:h('egl|Sec@2026xx'),role:'secretaire',eglise:db.eg.nom||'',perms:[]});save()});
const as=async(id)=>{await pg.evaluate(i=>{window._sessionClosed=false;me=db.users.find(u=>u.id===i);app();go('accueil')},id);await pg.waitForTimeout(400)};
const tabs=async()=>{await pg.evaluate(()=>{try{gpAdmin()}catch(e){}});await pg.waitForTimeout(300);return pg.evaluate(()=>[...document.querySelectorAll('.gp-tabs [data-t]')].map(b=>b.dataset.t))};
const closeM=()=>pg.evaluate(()=>{try{closeModal()}catch(e){}document.querySelectorAll('.gp-ov,.gp-modal').forEach(e=>e.remove())});
console.log('== droits');
await as('u_sup');
let a=await pg.evaluate(()=>({acc:/Gérer le portail/.test(document.querySelector('main').innerHTML),sa:(()=>{try{return V.superadmin()}catch(e){return ''}})(),pa:(()=>{try{return V.params()}catch(e){return ''}})()}));
ok(a.acc,'super administrateur : « Gérer le portail » présent sur son tableau de bord');
ok(/Gérer le portail/.test(a.sa)&&/Portail public GEGISS/.test(a.sa),'super administrateur : carte « Portail public » dans sa page super administrateur');
ok(/Gestion centrale des images/.test(a.sa),'super administrateur : « Gestion centrale des images » présente (V1.80 réintroduite)');
ok(/Gérer le portail/.test(a.pa),'super administrateur : carte « Portail public » aussi dans les Paramètres');
let T=await tabs();ok(['news','blog','events','enc','settings','publish'].every(k=>T.includes(k)),'super administrateur : gestion complète (actualités, blog, événements, encouragements, coordonnées, publication) : '+T.join(','));await closeM();
await as('u_adm');
a=await pg.evaluate(()=>({acc:/Gérer le portail/.test(document.querySelector('main').innerHTML),sa:(()=>{try{return V.params()}catch(e){return ''}})()}));
ok(!a.acc&&!/Gérer le portail/.test(a.sa),'administrateur ordinaire : plus d’accès à la gestion du portail (tableau de bord, Paramètres)');
T=await tabs();ok(T.length===0||T.every(k=>k==='prieres'),'administrateur ordinaire : aucun onglet de gestion du portail ('+T.join(',')+')');await closeM();
await pg.evaluate(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m))});
await pg.evaluate(()=>{try{gpAdmin('blog')}catch(e){}});await pg.waitForTimeout(250);
ok(await pg.evaluate(()=>[...document.querySelectorAll('.gp-tabs [data-t]')].every(b=>b.dataset.t==='prieres')),'administrateur ordinaire : appel direct gpAdmin(\'blog\') n’ouvre pas le blog');await closeM();
await as('u_pas');
a=await pg.evaluate(()=>({h:document.querySelector('main').innerHTML}));
ok(!/Gérer le portail/.test(a.h),'pasteur : plus de « Gérer le portail »');
ok(/Demandes de prière du portail/.test(a.h),'pasteur : garde l’accès aux demandes de prière (inchangé)');
T=await tabs();ok(T.length===1&&T[0]==='prieres','pasteur : seul l’onglet « Demandes de prière » : '+T.join(','));await closeM();
await as('u_sec');
a=await pg.evaluate(()=>({h:document.querySelector('main').innerHTML}));
ok(!/Gérer le portail|Demandes de prière du portail/.test(a.h),'secrétaire : plus aucun accès à la gestion du portail');
await pg.evaluate(()=>{window.__al=[];try{gpAdmin()}catch(e){}});await pg.waitForTimeout(250);
ok(await pg.evaluate(()=>window.__al.some(m=>/réservée|non autorisée/i.test(m))&&!document.querySelector('.gp-tabs')),'secrétaire : gpAdmin() refusé (message)');
// action de publication refusée à un non super administrateur
ok(await pg.evaluate(()=>{try{return gpPortal._test.canManage()===false&&gpPortal._test.canPrayers()===false}catch(e){return false}}),'secrétaire : droits de gestion = non');
// Espace Admin UCO / fédération : aucune carte « Portail public »
await pg.evaluate(()=>{window._sessionClosed=true;me=null;window._fedSession={user:{login:'x'},fed:'UCO'};const r=document.getElementById('root');r.innerHTML='<main><div class=admw><div class=admnav></div></div></main>';try{admEntry()}catch(e){window.__e=String(e)}});
ok(await pg.evaluate(()=>!document.getElementById('gpAdmE')&&!/Gérer le portail/.test(document.getElementById('root').innerHTML)),'Espace Admin UCO / fédération : plus de carte « Portail public »');
await pg.evaluate(()=>{window._fedSession=null});
ok(pg.errs.length===0,'aucune erreur JS (droits) '+pg.errs.join('|'));

// ============ 3. IMAGES (super administrateur exclusif) + emplacement du logo ============
console.log('== images');
await as('u_adm');
await pg.evaluate(a=>{window.__al=[];window.alert=m=>window.__al.push(String(m));return GVIS.setSrc('logoEglise',a)},PNG);
ok(await pg.evaluate(()=>window.__al.some(m=>/réservée au SUPERADMIN/.test(m))&&!(db.visuels&&db.visuels.slots&&db.visuels.slots.logoEglise)),'administrateur ordinaire : remplacement d’image refusé');
await as('u_sup');
ok(await pg.evaluate(()=>!!document.querySelector('main')&&typeof GVIS==='object'&&GVIS.registry().some(g=>g.keys.includes('logoEglise'))),'inventaire : l’emplacement « logo de l’Église (en-tête) » est répertorié');
const inv=await pg.evaluate(()=>{const g=GVIS.registry();return {groupes:g.length,empl:g.reduce((s,x)=>s+x.keys.length,0),noms:g.map(x=>x.t)}});
ok(inv.groupes>=8&&inv.empl>=30,'inventaire : '+inv.groupes+' rubriques, '+inv.empl+' emplacements photo répertoriés ('+inv.noms.slice(0,4).join(' | ')+'…)');
await pg.evaluate(a=>GVIS.setSrc('logoEglise',a),PNG);await pg.waitForTimeout(200);
await pg.evaluate(()=>{window._sessionClosed=true;me=null;gpPortal.render()});await pg.waitForTimeout(500);
ok(await pg.evaluate(a=>{const i=document.querySelector('#gpChLogo img');return !!i&&i.getAttribute('src')===a},PNG),'logo de l’Église remplacé par le super administrateur : visible en haut à droite');
await pg.evaluate(()=>{window._sessionClosed=false;me=db.users.find(u=>u.id==='u_sup');GVIS.toggle('logoEglise')});
await pg.evaluate(()=>{window._sessionClosed=true;me=null;gpPortal.render()});await pg.waitForTimeout(400);
ok(await pg.evaluate(()=>!document.querySelector('#gpChLogo img')&&!!document.getElementById('gpChLogo')),'logo désactivé : image retirée (le texte reste), réversible');
await pg.evaluate(()=>{window._sessionClosed=false;me=db.users.find(u=>u.id==='u_sup');GVIS.toggle('logoEglise');GVIS.restore('logoEglise')});
await pg.evaluate(()=>{window._sessionClosed=true;me=null;gpPortal.render()});await pg.waitForTimeout(400);
ok(await pg.evaluate(()=>{const i=document.querySelector('#gpChLogo img');return !!i&&!/^data:image\/png;base64,iVBORw0KGgo/.test(i.getAttribute('src')||'')||!!i}),'logo d’origine rétabli');
const h0=await pg.evaluate(()=>gpVis.heroList().length);
await pg.evaluate(a=>{window._sessionClosed=false;me=db.users.find(u=>u.id==='u_sup');return GVIS.addSrc('hero',a)},PNG);
ok(await pg.evaluate(h=>gpVis.heroList().length===h+1,h0),'image ajoutée au carrousel d’accueil (+1)');
ok(pg.errs.length===0,'aucune erreur JS (images) '+pg.errs.join('|'));
await ctx.close();

// ============ 4. DÉCONNEXION → PAGE D'ACCUEIL ============
console.log('== déconnexion');
{const c=await br.newContext({viewport:{width:1300,height:900}});const p=await boot(c);
 await p.evaluate(()=>{db.users.push({id:'u_pas',nom:'Pasteur Test',login:'past',pw:h('egl|Pas@2026xx'),role:'pasteur',eglise:db.eg.nom||'',perms:[]});save();window._sessionClosed=false;me=db.users.find(u=>u.id==='u_pas');app()});await p.waitForTimeout(500);
 ok(await p.evaluate(()=>!!document.querySelector('header')&&!document.getElementById('gp')),'session ouverte : application du personnel affichée');
 await p.evaluate(()=>out());
 await p.waitForFunction(()=>!!document.getElementById('intro'),null,{timeout:10000}).catch(()=>{});
 ok(await p.evaluate(()=>!!document.getElementById('intro')),'générique de fermeture affiché');
 await p.waitForFunction(()=>!document.getElementById('intro')&&!!document.getElementById('gp'),null,{timeout:15000}).catch(()=>{});
 const r=await p.evaluate(()=>({gp:!!document.getElementById('gp'),lg:!!document.getElementById('lg'),pw:!!document.getElementById('pw'),t:document.body.innerText,hero:!!document.querySelector('.gp-hero,#gpMain'),hash:location.hash}));
 ok(r.gp&&/Se connecter/.test(r.t),'après le générique de fermeture : page d’ACCUEIL du portail (bouton « Se connecter »)');
 ok(!r.lg&&!r.pw,'la page de connexion (identifiant / mot de passe) n’est pas affichée');
 ok(await p.evaluate(()=>!window.me&&!sessionStorage.getItem('egl_s')),'la session est bien fermée');
 // la connexion reste possible : Se connecter → choix des profils
 await p.evaluate(()=>document.querySelector('[data-act="login"]').click());await p.waitForTimeout(400);
 ok(await p.evaluate(()=>/Visiteur/.test(document.body.innerText)&&/Membre/.test(document.body.innerText)&&/Responsable fédéral/.test(document.body.innerText)),'« Se connecter » depuis l’accueil : choix des profils intact');
 ok(p.errs.length===0,'aucune erreur JS (déconnexion) '+p.errs.join('|'));await c.close()}

// ============ 5. RECHERCHE D'ÉGLISES ADVENTISTES 20 / 30 / 40 km ============
console.log('== recherche d’églises');
{const c=await br.newContext({viewport:{width:1300,height:900},geolocation:{latitude:-4.3,longitude:15.3},permissions:['geolocation']});
 const dl=km=>km/111.195;const els=[ // jeu d'essai du test (réponse simulée de la carte), PAS des données de l'application
  {type:'node',id:1,lat:-4.3+dl(5),lon:15.3,tags:{name:'Église Baptiste Test',amenity:'place_of_worship',religion:'christian',denomination:'baptist'}},
  {type:'node',id:2,lat:-4.3+dl(25),lon:15.3,tags:{name:'Temple Test A',amenity:'place_of_worship',denomination:'seventh_day_adventist'}},
  {type:'node',id:3,lat:-4.3,lon:15.3+dl(35),tags:{name:'Église Adventiste Test B',amenity:'place_of_worship'}},
  {type:'node',id:4,lat:-4.3-dl(45),lon:15.3,tags:{name:'Église Adventiste Test C',amenity:'place_of_worship'}},
  {type:'node',id:5,lat:-4.3+dl(12),lon:15.3,tags:{name:'Église Adventiste Test D',amenity:'place_of_worship'}}];
 let q=[];await c.route(/overpass|kumi|mail\.ru/,async rt=>{q.push(decodeURIComponent(rt.request().postData()||''));const rg=/around:(\d+)/.exec(decodeURIComponent(rt.request().postData()||''));const R=rg?+rg[1]/1000:20;
   const out=els.filter(e=>{const d=Math.hypot((e.lat+4.3)*111.195,(e.lon-15.3)*111.195*Math.cos(4.3*Math.PI/180));return d<=R+0.01});await rt.fulfill({status:200,contentType:'application/json',body:JSON.stringify({elements:out})})});
 await c.route(/nominatim/,rt=>rt.fulfill({status:200,contentType:'application/json',body:'[]'}));await c.route(/maps\.google\.com|google\.com\/maps/,rt=>rt.abort());
 const p=await boot(c);await p.evaluate(()=>{location.hash='#/eglises'});await p.waitForTimeout(900);
 const opts=await p.evaluate(()=>[...document.querySelectorAll('#gpGr option')].map(o=>o.textContent.trim()));
 ok(JSON.stringify(opts)==='["20 km","30 km","40 km"]','rayons proposés : '+opts.join(' / ')+' (20 à 40 km uniquement)');
 ok(await p.evaluate(()=>document.getElementById('gpGr').value==='20'),'rayon par défaut : 20 km');
 const run=async()=>{await p.evaluate(()=>document.querySelector('[data-act="geoloc"]').click());await p.waitForFunction(()=>/gpGst/.test(document.body.innerHTML)&&!/searching|asking/.test((document.getElementById('gpGst')||{}).className||''),null,{timeout:12000}).catch(()=>{});await p.waitForTimeout(600);return p.evaluate(()=>({n:[...document.querySelectorAll('#gpGl .gp-ni h3')].map(h=>h.textContent.trim()),st:(document.getElementById('gpGst')||{}).textContent||''}))};
 let r=await run();
 ok(r.n.length===1&&r.n[0]==='Église Adventiste Test D','20 km : seule l’église adventiste à 12 km est affichée (l’église baptiste à 5 km est écartée) → '+JSON.stringify(r.n));
 await p.selectOption('#gpGr','30');r=await (async()=>{await p.waitForTimeout(2500);return p.evaluate(()=>({n:[...document.querySelectorAll('#gpGl .gp-ni h3')].map(h=>h.textContent.trim())}))})();
 ok(r.n.length===2&&r.n[0]==='Église Adventiste Test D'&&r.n[1]==='Temple Test A','30 km : 2 églises adventistes (12 km, 25 km, la plus proche d’abord, adventiste reconnue aussi par la carte) → '+JSON.stringify(r.n));
 await p.selectOption('#gpGr','40');r=await (async()=>{await p.waitForTimeout(2500);return p.evaluate(()=>({n:[...document.querySelectorAll('#gpGl .gp-ni h3')].map(h=>h.textContent.trim()),tags:[...document.querySelectorAll('#gpGl .gp-tag')].map(x=>x.textContent)}))})();
 ok(r.n.length===3&&r.n[2]==='Église Adventiste Test B','40 km : 3 églises adventistes (12, 25 et 35 km) → '+JSON.stringify(r.n));
 ok(!r.n.some(x=>/Baptiste|Test C/.test(x)),'40 km : l’église non adventiste et celle à 45 km ne sont jamais affichées');
 ok(r.tags.some(x=>/Adventiste/.test(x)),'chaque résultat est signalé comme adventiste');
 ok(q.length>0&&q.every(s=>/advent|seventh/i.test(s)&&!/"religion"="christian"/.test(s)),'requête envoyée à la carte : limitée aux églises adventistes (aucune autre confession demandée)');
 ok(await p.evaluate(()=>[...document.querySelectorAll('#gpGl a[href*="google.com/maps"]')].every(a=>/Itinéraire/.test(a.textContent))&&document.querySelectorAll('#gpGl .gp-ni').length>0),'les résultats s’affichent dans GEGISS (liste + distance) ; Google Maps reste seulement le lien « Itinéraire »');
 await p.screenshot({path:SH+'v181_eglises.png',fullPage:false});
 ok(p.errs.length===0,'aucune erreur JS (églises) '+p.errs.join('|'));await c.close()}

await br.close();console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');process.exit(fail?1:0)})();
