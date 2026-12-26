// V1.79 (sur base V1.78) — générique → fusionner → Se connecter → choix du profil → GEGISS Connexion → parcours Membre / Responsable fédéral / Visiteur
const {chromium}=require('playwright');const B='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
const VP=[['ordinateur',{viewport:{width:1300,height:900}}],['téléphone',{viewport:{width:390,height:780},isMobile:true,hasTouch:true}],['tablette',{viewport:{width:820,height:1100},isMobile:true,hasTouch:true}]];
(async()=>{const br=await chromium.launch();
// ---- 1. générique puis fusionner (webdriver masqué pour voir l'animation) ----
{const ctx=await br.newContext({viewport:{width:1300,height:900}});await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false})});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(B);await pg.waitForTimeout(400);
 const intro=await pg.evaluate(()=>!!document.getElementById('intro'));ok(intro,'générique du logo affiché au démarrage');
 let t0=Date.now();await pg.waitForFunction(()=>!document.getElementById('intro'),null,{timeout:30000});
 await pg.waitForTimeout(600);
 ok(await pg.evaluate(()=>!!document.getElementById('gp')&&/Se connecter/.test(document.body.innerText)),'fusionner (portail GEGISS) affiché juste après le générique, avec le bouton « Se connecter »');
 await pg.evaluate(()=>{document.querySelector('[data-act="login"]').click()});await pg.waitForTimeout(500);
 const t=await pg.evaluate(()=>document.body.innerText);
 ok(/Visiteur/.test(t)&&/Membre/.test(t)&&/Responsable fédéral/.test(t),'« Se connecter » affiche le choix des profils (Visiteur / Membre / Responsable fédéral)');
 ok(errs.length===0,'aucune erreur JS '+errs.join('|'));await ctx.close()}
// ---- 2. visiteur ----
const ctx0=await br.newContext({viewport:{width:1300,height:900}});const pg0=await ctx0.newPage();const W=ms=>pg0.waitForTimeout(ms);
await pg0.goto(B);await W(1200);await pg0.evaluate(()=>{const t=document.getElementById('v17tour');if(t)t.remove()});
await pg0.evaluate(()=>document.querySelector('[data-act="login"]').click());await W(400);
await pg0.evaluate(()=>document.querySelector('[data-c=visitor]').click());await W(900);
const v=await pg0.evaluate(()=>({t:document.body.innerText,adm:!!document.querySelector('[onclick*="adminSpaceUI"]'),lnk:!!document.querySelector('a[onclick*="loginUI"]'),cm:/Connecte-moi à/.test(document.body.innerText)}));
ok(v.cm,'Visiteur : page « Connecte-moi à »');ok(!v.adm,'Visiteur : bouton « Espace Admin » masqué');ok(!/Première connexion/.test(v.t),'Visiteur : « Première connexion » masquée');ok(!/connexion du personnel/i.test(v.t)&&!v.lnk,'Visiteur : « Connexion du personnel » masquée');
// accès admin direct refusé
await pg0.evaluate(()=>window.adminSpaceUI());await W(400);ok(await pg0.evaluate(()=>!document.getElementById('fa_nom')),'Visiteur : l’Espace Admin reste inaccessible même par appel direct');
// ---- 3. préparation d'un membre ----
await pg0.evaluate(()=>{window.__id='m_t179';db.membres=db.membres||[];db.membres.push({id:'m_t179',nom:'Marie Test',tel:'0812345678',egl:db.eg.nom||'',pinh:pinH('m_t179','5937')});save()});
// ---- 4. trois appareils ----
for(const [nom,o] of VP){console.log('== '+nom);const ctx=await br.newContext(o);const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));const W2=ms=>pg.waitForTimeout(ms);
 await pg.goto(B);await W2(1200);
 await pg.evaluate(()=>{const t=document.getElementById('v17tour');if(t)t.remove()});
 const st=await pg0.evaluate(()=>localStorage.getItem(Object.keys(localStorage).find(k=>/egl_db|gegiss/i.test(k)&&localStorage.getItem(k).length>1000)||'')||'');
 await pg.evaluate(()=>{db.membres=db.membres||[];db.membres.push({id:'m_t179',nom:'Marie Test',tel:'0812345678',egl:db.eg.nom||'',pinh:pinH('m_t179','5937')});save()});
 const chooser=async()=>{await pg.evaluate(()=>{const t=document.getElementById('v17tour');if(t)t.remove()});await pg.evaluate(()=>document.querySelector('[data-act="login"]').click());await W2(400)};
 // membre — page GEGISS CONNEXION (lampe)
 await chooser();await pg.evaluate(()=>document.querySelector('[data-c=member]').click());await W2(600);
 ok(await pg.evaluate(()=>!!document.getElementById('g2_knob')&&!!document.getElementById('g2_lamp')&&!document.getElementById('gcx')&&/GEGISS/.test(document.querySelector('#gcx2 .brand').textContent)),nom+' : Membre → page GEGISS CONNEXION fournie (lampe), et non la page ronde');
 ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('g2_card')).pointerEvents==='none'),nom+' : formulaire masqué tant que la lampe est éteinte (comportement d’origine)');
 await pg.focus('#g2_knob');await pg.keyboard.press('Enter');await W2(1500);
 ok(await pg.evaluate(()=>document.getElementById('gcx2').classList.contains('on')&&getComputedStyle(document.getElementById('g2_card')).pointerEvents!=='none'),nom+' : lampe allumée → formulaire affiché');
 ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),nom+' : pas de défilement horizontal');
 await pg.screenshot({path:'/tmp/claude-0/-home-claude/4ed8ce94-508d-570d-abd2-f3ddcac7057b/scratchpad/g2_'+nom+'.png'});
 const sub=async(a,b,c)=>{await pg.fill('#g2_u',a);await pg.fill('#g2_t',b);await pg.fill('#g2_p',c);await pg.click('#g2_btnIn');await W2(500);return pg.evaluate(()=>document.getElementById('g2_msgIn').textContent)};
 ok(/Code membre incorrect\. Veuillez vérifier votre code ou contacter le secrétariat de votre église\./.test(await sub('Marie Test','0812345678','1111')),nom+' : code incorrect → message exigé');
 ok(await pg.evaluate(()=>{try{const m=JSON.parse(sessionStorage.getItem('gg_portal_mode')||'null');return !(m&&m.m==='member')}catch(e){return true}}),nom+' : code incorrect → aucun accès accordé');
 ok(/Saisissez votre code membre/.test(await sub('Marie Test','0812345678','12')),nom+' : code incomplet refusé');
 ok(await pg.evaluate(()=>!document.documentElement.innerHTML.includes('5937')&&!JSON.stringify(sessionStorage).includes('5937')),nom+' : le code n’est jamais affiché ni stocké en clair');
 ok(/incorrect|Aucun membre/.test(await sub('Marie Test','0812345678','7305')),nom+' : une combinaison quelconque n’est pas acceptée');
 ok(await pg.evaluate(()=>!localStorage.getItem('gegiss_user')),nom+' : aucun identifiant mémorisé par la page');
 await pg.click('[data-tab=up]');await pg.fill('#g2_n','X Y');await pg.fill('#g2_e','a@b.cd');await pg.fill('#g2_p2','secret12');await pg.click('#g2_btnUp');await W2(300);
 ok(/codes membres sont remis par le secrétariat/.test(await pg.evaluate(()=>document.getElementById('g2_msgUp').textContent))&&!(await pg.evaluate(()=>document.getElementById('g2_card').classList.contains('ok'))),nom+' : l’onglet Inscription ne crée aucun compte');
 await pg.click('[data-tab=in]');
 await pg.fill('#g2_u','Marie Test');await pg.fill('#g2_t','0812345678');await pg.fill('#g2_p','5937');await pg.click('#g2_btnIn');await W2(2600);
 const m=await pg.evaluate(()=>({t:document.body.innerText,g:!!document.getElementById('gcx2')}));
 ok(!m.g&&/Je suis membre|membre/i.test(m.t),nom+' : code correct → formulaire « Je suis membre — contacter le secrétariat »');
 ok(await pg.evaluate(()=>!document.getElementById('fa_nom')&&!document.querySelector('[onclick*="adminSpaceUI"]')),nom+' : le membre ne voit pas l’Espace Admin');
 await pg.evaluate(()=>window.adminSpaceUI());await W2(400);ok(await pg.evaluate(()=>!document.getElementById('fa_nom')),nom+' : Espace Admin refusé au membre (appel direct)');
 // blocage après 5 essais
 await pg.evaluate(()=>{sessionStorage.clear();localStorage.removeItem('egl_mlock')});await pg.reload();await W2(1200);await chooser();await pg.evaluate(()=>document.querySelector('[data-c=member]').click());await W2(500);await pg.focus('#g2_knob');await pg.keyboard.press('Enter');await W2(1500);
 let last='';for(let i=0;i<6;i++){last=await sub('Marie Test','0812345678','000'+i)}
 ok(/Trop d|bloqué|Réessayez/.test(last),nom+' : limitation des tentatives');
 // retour au choix
 await pg.click('#gcx2 [data-g2=back]');await W2(500);ok(await pg.evaluate(()=>!document.getElementById('gcx2')&&/Choisissez|Se connecter/.test(document.body.innerText)),nom+' : lien « Changer de profil » rouvre le choix');
 // fédéral : mot de passe réel
 await pg.evaluate(()=>{localStorage.removeItem('egl_mlock');localStorage.removeItem('egl_mpl_m_t179');
   db.fedResp=db.fedResp||[];db.fedResp.push({id:'fr_t179',nom:'Resp Test',login:'resptest',pw:h('egl|Fed@2026x'),fed:'ACO',fedRole:'Président',blocked:false});
   db.users.push({id:'u_t179',nom:'Pasteur Test',login:'pastest',pw:h('egl|Pas@2026x'),role:'pasteur',eglise:db.eg.nom||'',plan:'paid',perms:[]});save()});
 await pg.reload();await W2(1200);await chooser();await pg.evaluate(()=>document.querySelector('[data-c=federal]').click());await W2(500);
 ok(await pg.evaluate(()=>!!document.getElementById('gcxU')&&!!document.getElementById('gcxC')&&!document.getElementById('gcx2')),nom+' : Responsable fédéral → page GEGISS_connexion_1 (identifiant + mot de passe)');
 const fs=async(u,p)=>{await pg.fill('#gcxU',u);await pg.fill('#gcxC',p);await pg.click('#gcxBtn');await W2(500);return pg.evaluate(()=>document.getElementById('gcxHint')&&document.getElementById('gcxHint').textContent)};
 ok(/ne remplace pas|incorrect/i.test(await fs('admin','1234')),nom+' : 4 chiffres / faux mot de passe → refusé');
 ok(/incorrect/i.test(await fs('inconnu','Fed@2026x')),nom+' : compte inconnu → refusé');
 ok(/Le code membre ne remplace pas/.test(await fs('admin','5937')),nom+' : un code à 4 chiffres ne remplace pas le mot de passe');
 await pg.fill('#gcxU','resptest');await pg.fill('#gcxC','Fed@2026x');await pg.click('#gcxBtn');await W2(3500);
 const f1=await pg.evaluate(()=>({sess:!!window._fedSession,who:window._fedWho||'',txt:document.body.innerText.slice(0,300),pw:(document.getElementById('fa_pw')||{}).value}));
 ok(f1.sess||/ACO|Fédération|Espace/.test(f1.txt),nom+' : mot de passe responsable reconnu → environnement Fédération (ACO)');
 await pg.evaluate(()=>{try{admExit()}catch(e){}});await pg.reload();await W2(1200);await chooser();await pg.evaluate(()=>document.querySelector('[data-c=federal]').click());await W2(400);
 await pg.fill('#gcxU','pastest');await pg.fill('#gcxC','Pas@2026x');await pg.click('#gcxBtn');await W2(3500);
 ok(await pg.evaluate(()=>!!window.me&&me.role==='pasteur'||(!!document.querySelector('header')&&/Pasteur Test|pasteur/i.test(document.body.innerText))),nom+' : mot de passe du personnel reconnu → environnement du pasteur');
 await pg.evaluate(()=>{try{out()}catch(e){}});await pg.reload();await W2(1200);await chooser();await pg.evaluate(()=>document.querySelector('[data-c=federal]').click());await W2(400);
 await pg.fill('#gcxU','admin');await pg.fill('#gcxC','admin123');await pg.click('#gcxBtn');await W2(3500);
 ok(await pg.evaluate(()=>!!document.getElementById('fa_nom')||!!document.querySelector('header.admh')),nom+' : mot de passe administrateur reconnu → Espace Admin (suite : choix de la structure)');
 ok(errs.length===0,nom+' : aucune erreur JS '+errs.join('|'));await ctx.close()}
console.log(`\n${n-fail}/${n} réussis`);await br.close();process.exit(fail?1:0)})();
