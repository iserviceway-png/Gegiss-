
/* ===== Extensions V1.4 : clubs J.A, super admin, église active/inactive, sons, alertes, documents, hymnes ===== */
(function(){
try{
const E=window.esc||(x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const N=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const same=(a,b)=>!a||!b||N(a)===N(b);
const dec=t=>{const x=document.createElement('textarea');x.innerHTML=t;return x.value};
const nid=()=>(typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,6));
const curE=()=>{try{return curEgl()||''}catch(e){return ''}};
const isAdm=()=>!!(me&&(me.role==='admin'||me.role==='admin_limite'));
const mkModal=(id,html)=>{const o=document.getElementById(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px';b.innerHTML=html;document.body.appendChild(b);return b};

/* ---------- 1. J.A : Clubs (âge et statut automatiques) ---------- */
const AGE=dn=>{if(!dn)return null;const d=new Date(dn);if(isNaN(d))return null;const t=new Date();let a=t.getFullYear()-d.getFullYear();const m=t.getMonth()-d.getMonth();if(m<0||(m===0&&t.getDate()<d.getDate()))a--;return a<0?null:a};
const STAT={4:'Petit Agneau',5:'Castor Curieux',6:'Abeille Diligent',7:'Rayon de Soleil',8:'Bâtisseur / Constructeur',9:'Main Secourable',10:'Ami',11:'Compagnons',12:'Explorateur',13:'Pionnier',14:'Voyageur',15:'Guide'};
const statut=a=>a===null?'—':a<4?'Moins de 4 ans (pas encore en club)':STAT[a]?STAT[a]:(a>=16&&a<=21)?'Ambassadeur':a>=22?'Jeune Adulte':'—';
const GROUPS=[['🐑 Club des Aventuriers (4 – 9 ans)',a=>a>=4&&a<=9],['🧭 Club des Explorateurs (10 – 15 ans)',a=>a>=10&&a<=15],['🌟 Club des Ambassadeurs (16 – 21 ans)',a=>a>=16&&a<=21],['🤝 Jeunes Adultes (22 ans et plus)',a=>a>=22]];
const OBS='Observation : chaque classe permet à l’enfant de valider des insignes et des spécialités adaptées à son âge avant de recevoir son insigne d’investiture en fin d’année.';
const CL=()=>db.jaClubs||(db.jaClubs=[]);
const canJaDel=()=>!!me&&(['admin','pasteur','secretaire'].includes(me.role)||GL(['clubsja'],'delete'));
const DEFS=()=>db.jaClubDefs||(db.jaClubDefs=[]);
const defOf=id=>DEFS().find(c=>c.id===id);
const TR=()=>db.jaTrash||(db.jaTrash=[]);
const JK='egl_jaclubs_v1';
const gid=i=>document.getElementById(i);
const gv=i=>((gid(i)||{}).value||'').trim();
const jaMirror=()=>{try{localStorage.setItem(JK,JSON.stringify({c:CL(),t:TR(),d:DEFS()}))}catch(e){}};
const jaRestoreMirror=()=>{try{const m=JSON.parse(localStorage.getItem(JK)||'null');if(!m)return;let ch=false;const ids=new Set([...CL(),...TR(),...DEFS()].map(x=>x.id));[['c',CL()],['t',TR()],['d',DEFS()]].forEach(([k,arr])=>(m[k]||[]).forEach(x=>{if(x&&x.id&&!ids.has(x.id)){arr.push(x);ids.add(x.id);ch=true}}));if(ch)save()}catch(e){}};
jaRestoreMirror();
const showAge=(dn,id)=>{const a=AGE(dn),e=gid(id);if(e)e.value=a===null?'':a+' ans';return a};
/* --- 1) Créer un club (= une classe) : nom du club, directeur, sexe, date, âge --- */
window.jaCalcC=function(){showAge(gv('jc_dn'),'jc_age')};
window.jaClubForm=function(){if(me&&['directeur_club','secretaire_club'].includes(me.role)){alert('Seuls l’administrateur et le superadmin peuvent créer un club.');return}mkModal('jaClubModal',`<div class=card style="width:min(520px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)"><div class=row><h3 style="margin:0">🏕️ Créer un club</h3><button onclick="document.getElementById('jaClubModal').remove()">Fermer ✕</button></div>
<label>Nom du club</label><input id=jc_nom autocomplete=off placeholder="Ex. : Club des Aventuriers">
<label>Nom du directeur</label><input id=jc_dir autocomplete=off placeholder="Nom complet du directeur">
<label>Sexe</label><select id=jc_sx><option value="">— Choisir —</option><option>Masculin</option><option>Féminin</option></select>
<label>Date de naissance</label><input id=jc_dn type=date max="${new Date().toISOString().slice(0,10)}" oninput="jaCalcC()" onchange="jaCalcC()">
<label>Âge (calculé automatiquement)</label><input id=jc_age readonly placeholder="Calculé à partir de la date">
<div class=row><button class=pri onclick="jaClubSave()">Enregistrer le club</button><button onclick="document.getElementById('jaClubModal').remove()">Annuler</button></div></div>`)};
window.jaClubSave=function(){const nom=gv('jc_nom'),dir=gv('jc_dir'),sx=gv('jc_sx'),dn=gv('jc_dn');
 if(!nom)return alert('Saisissez le nom du club.');if(!dir)return alert('Saisissez le nom du directeur.');if(!sx)return alert('Choisissez le sexe.');if(!dn||AGE(dn)===null)return alert('Saisissez une date valide.');
 const _nc={id:nid(),egl:curE(),nom,dir,sexe:sx,dn,ts:Date.now(),by:me&&me.nom||''};DEFS().push(_nc);window._newClub=_nc.id;try{log('Club J.A créé : '+nom)}catch(e){}
 if(save()===false)return;jaMirror();const m=gid('jaClubModal');if(m)m.remove();if(window._dep){window._dep.tab='classe';window._dep.cls=window._newClub}window.depRender()};
/* --- 2) Dans la classe (club) : ajouter un J.A --- */
window.jaCalcM=function(){const a=showAge(gv('jm_dn'),'jm_age'),st=gid('jm_st'),ob=gid('jm_obs');if(st)st.value=a===null?'':statut(a);if(ob)ob.style.display=(a!==null&&a>=4&&a<=9)?'block':'none'};
window.jaMemForm=function(cid){const c=defOf(cid);if(!c)return;window._jaCid=cid;mkModal('jaMemModal',`<div class=card style="width:min(520px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)"><div class=row><h3 style="margin:0">➕ Ajouter un J.A</h3><button onclick="document.getElementById('jaMemModal').remove()">Fermer ✕</button></div>
<label>Nom du club (automatique)</label><input readonly value="${E(c.nom)}">
<label>Nom du directeur (automatique)</label><input readonly value="${E(c.dir)}">
<label>Nom du J.A</label><input id=jm_nom autocomplete=off placeholder="Nom complet">
<label>Sexe</label><select id=jm_sx><option value="">— Choisir —</option><option>Masculin</option><option>Féminin</option></select>
<label>Date de naissance</label><input id=jm_dn type=date max="${new Date().toISOString().slice(0,10)}" oninput="jaCalcM()" onchange="jaCalcM()">
<label>Âge (automatique)</label><input id=jm_age readonly placeholder="Calculé à partir de la date">
<label>Statut (automatique selon l’âge)</label><input id=jm_st readonly placeholder="Selon l’âge">
<p id=jm_obs class=mut style="display:none"><small>${E(OBS)}</small></p>
<div class=row><button class=pri onclick="jaMemSave()">Enregistrer</button><button onclick="document.getElementById('jaMemModal').remove()">Annuler</button></div></div>`)};
window.jaMemSave=function(){const c=defOf(window._jaCid);if(!c)return;const nom=gv('jm_nom'),sx=gv('jm_sx'),dn=gv('jm_dn'),a=AGE(dn);
 if(!nom)return alert('Saisissez le nom du J.A.');if(!sx)return alert('Choisissez le sexe.');if(!dn||a===null)return alert('Saisissez une date de naissance valide.');
 CL().push({id:nid(),clubId:c.id,egl:c.egl||curE(),nom,sexe:sx,dn,ts:Date.now(),by:me&&me.name||(me&&me.nom)||''});try{log('J.A ajouté : '+nom+' ('+statut(a)+') — '+c.nom)}catch(e){}
 if(save()===false)return;jaMirror();const m=gid('jaMemModal');if(m)m.remove();window.depRender()};
/* --- suppression / corbeille / restauration --- */
window.jaClubDel=function(id){if(!canJaDel())return alert('⛔ Suppression non autorisée.');const x=CL().find(y=>y.id===id);if(!x||!confirm('Supprimer cette fiche ? Elle ira dans la corbeille et pourra être restaurée.'))return;db.jaClubs=CL().filter(y=>y.id!==id);TR().push({...x,del:Date.now()});save();jaMirror();window.depRender()};
window.jaDefDel=function(id){if(!canJaDel())return alert('⛔ Suppression non autorisée.');const c=defOf(id);if(!c||!confirm('Supprimer le club « '+c.nom+' » et ses J.A ? Ils iront dans la corbeille et pourront être restaurés.'))return;const mem=CL().filter(y=>y.clubId===id);db.jaClubs=CL().filter(y=>y.clubId!==id);db.jaClubDefs=DEFS().filter(y=>y.id!==id);TR().push({id:'t_'+id,t:'club',club:c,members:mem,nom:c.nom,egl:c.egl,del:Date.now()});save();jaMirror();window.depRender()};
const restoreOne=x=>{if(x.t==='club'){if(!defOf(x.club.id))DEFS().push(x.club);(x.members||[]).forEach(m=>{if(!CL().some(y=>y.id===m.id))CL().push(m)})}else{delete x.del;CL().push(x)}};
window.jaClubRestore=function(id){const x=TR().find(y=>y.id===id);if(!x)return;restoreOne(x);db.jaTrash=TR().filter(y=>y.id!==id);save();jaMirror();window.depRender()};
window.jaClubRestoreAll=function(){TR().slice().forEach(restoreOne);db.jaTrash=[];save();jaMirror();window.depRender()};
window.jaClubPurge=function(id){if(!canJaDel())return;if(!confirm('Supprimer définitivement ?'))return;db.jaTrash=TR().filter(y=>y.id!==id);save();jaMirror();window.depRender()};
/* --- affichage --- */
const memTbl=(c,l)=>`<div class=tw><table><tr><th>Nom du club<th>Directeur<th>Nom du J.A<th>Sexe<th>Naissance<th>Âge<th>Statut${canJaDel()?'<th>':''}</tr>${l.map(x=>`<tr><td>${E(c?c.nom:'—')}<td>${E(c?c.dir:'—')}<td>${E(x.nom)}<td>${E(x.sexe)}<td>${E(x.dn)}<td>${x.age===null?'—':x.age+' ans'}<td><b>${E(statut(x.age))}</b>${canJaDel()?`<td><button class=ko onclick="jaClubDel('${x.id}')">🗑</button>`:''}`).join('')}</table></div>`;
window.jaClubsHTML=function(){const eg=curE(),defs=DEFS().filter(c=>same(c.egl,eg)),mem=CL().filter(x=>same(x.egl,eg)).map(x=>({...x,age:AGE(x.dn)})).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));
 const cards=defs.map(c=>{const l=mem.filter(x=>x.clubId===c.id);return `<div class=card><div class=row><h3 style="margin:0">🏕️ ${E(c.nom)} <span class=tag>${l.length}</span></h3><span><button class=pri onclick="jaClassOpen('${c.id}')">🎓 Ouvrir la classe</button>${canJaDel()?` <button class=ko onclick="jaDefDel('${c.id}')">🗑</button>`:''}</span></div>
 <p class=mut>Directeur : <b>${E(c.dir)}</b> · ${E(c.sexe)} · ${AGE(c.dn)===null?'—':AGE(c.dn)+' ans'}<br>Classe : ${l.length} J.A inscrit(s)</p></div>`}).join('');
 const orph=mem.filter(x=>!x.clubId||!defOf(x.clubId)),trash=TR().filter(x=>same(x.egl,eg));
 return `<div class=card><div class=row><h3 style="margin:0">🏕️ Clubs J.A — ${E(eg)}</h3><button class=pri onclick="jaClubForm()">➕ Créer un club</button></div><p class=mut>Un club = une classe. Créez d’abord le club (nom, directeur, sexe, date), puis touchez « 🎓 Ouvrir la classe » pour y ajouter les J.A : l’âge et le statut sont calculés automatiquement.</p></div>`
 +(cards||'<div class=card><p class=mut>Aucun club pour le moment. Touchez « Créer un club ».</p></div>')
 +(orph.length?`<div class=card><h3>Fiches sans club (anciennes) <span class=tag>${orph.length}</span></h3>${memTbl(null,orph)}</div>`:'')
 +`<div class=card><h4 style="margin:0 0 6px">Statuts selon l’âge</h4><p class=mut><small>4 ans Petit Agneau · 5 Castor Curieux · 6 Abeille Diligent · 7 Rayon de Soleil · 8 Bâtisseur / Constructeur · 9 Main Secourable · 10 Ami · 11 Compagnons · 12 Explorateur · 13 Pionnier · 14 Voyageur · 15 Guide · 16 à 21 Ambassadeur · 22 et + Jeune Adulte.<br>${E(OBS)}</small></p></div>`
 +(trash.length?`<div class=card><div class=row><h3 style="margin:0">♻️ Corbeille J.A (${trash.length})</h3>${canJaDel()?'<button class=pri onclick="jaClubRestoreAll()">Tout restaurer</button>':''}</div>${trash.map(x=>`<div class=row style="border-bottom:1px solid var(--line,#eee);padding:6px 0"><span>${x.t==='club'?'🏕️ Club ':''}${E(x.nom)} <small class=mut>${x.t==='club'?'· '+(x.members||[]).length+' J.A':'· '+E(statut(AGE(x.dn)))}</small></span>${canJaDel()?`<span><button class=ok onclick="jaClubRestore('${x.id}')">♻️ Restaurer</button> <button class=ko onclick="jaClubPurge('${x.id}')">✕</button></span>`:''}</div>`).join('')}</div>`:'')};
window.jaClassOpen=function(id){if(window._dep){window._dep.tab='classe';window._dep.cls=id||null}window.depRender()};
window.jaClasseHTML=function(){const eg=curE(),fid=window._dep&&window._dep.cls||null;let defs=DEFS().filter(c=>same(c.egl,eg));const all=defs.length;if(fid)defs=defs.filter(c=>c.id===fid);
 const mem=CL().filter(x=>same(x.egl,eg)).map(x=>({...x,age:AGE(x.dn)})).sort((a,b)=>String(a.nom).localeCompare(String(b.nom)));
 const head=`<div class=card><div class=row><h3 style="margin:0">🎓 Classe — ${E(eg)}</h3>${fid&&all>1?'<button onclick="jaClassOpen(null)">Voir toutes les classes</button>':''}<button class=pri onclick="jaClubForm()">➕ Créer un club</button></div><p class=mut>Chaque classe porte le nom de son club. Le nom du club et celui du directeur s’écrivent automatiquement ; l’âge et le statut aussi, d’après la date de naissance.</p></div>`;
 const cards=defs.map(c=>{const l=mem.filter(x=>x.clubId===c.id);return `<div class=card><div class=row><h3 style="margin:0">🎓 Classe : ${E(c.nom)} <span class=tag>${l.length}</span></h3><button class=pri onclick="jaMemForm('${c.id}')">➕ Ajouter un J.A</button></div>
 <p class=mut>Nom du club : <b>${E(c.nom)}</b><br>Nom du directeur : <b>${E(c.dir)}</b></p>${l.length?memTbl(c,l):'<p class=mut>Aucun J.A dans cette classe. Touchez « Ajouter un J.A ».</p>'}</div>`}).join('');
 const orph=fid?[]:mem.filter(x=>!x.clubId||!defOf(x.clubId));
 return head+(cards||'<div class=card><p class=mut>Aucune classe : créez d’abord un club (nom du club, directeur, sexe, date).</p></div>')+(orph.length?`<div class=card><h3>Fiches sans classe (anciennes) <span class=tag>${orph.length}</span></h3>${memTbl(null,orph)}</div>`:'')};
const _dr=window.depRender;
window.depRender=function(){const st=window._dep;if(!st||st.k!=='ja')return _dr.apply(this,arguments);const real=st.tab;if(real==='clubs'||real==='classe')st.tab='apercu';
 try{_dr.apply(this,arguments)}finally{st.tab=real}
 const main=document.getElementById('main');if(!main)return;const cards=[...main.children];const row=cards[1]&&cards[1].querySelector('.row');
 if(row){row.innerHTML=[['apercu','📋 Aperçu'],['ev','🎒 Sorties et formations'],['fin','💰 Finances'],['clubs','🏕️ Clubs'],['classe','🎓 Classe']].map(t=>`<button class="${real===t[0]?'pri':''}" onclick="depTab('${t[0]}')">${t[1]}</button>`).join('');
  row.insertAdjacentHTML('afterend','<div class=row style="margin-top:8px"><button class=pri onclick="jaClubForm()">➕ Créer un club</button></div>')}
 if(real==='clubs'||real==='classe'){cards.slice(2,-1).forEach(c=>c.remove());main.lastElementChild.insertAdjacentHTML('beforebegin',real==='clubs'?window.jaClubsHTML():window.jaClasseHTML())}};

/* ---------- 2. GCV / Développement / Ministère personnel : écrire au fédéral ---------- */
const SPEC={gcv:'G.C.V',developpement:'Développement',minperso:'Ministère personnel'};
Object.keys(SPEC).forEach(k=>{const v=V[k];if(typeof v==='function')V[k]=function(){return v.apply(this,arguments)+`<div class=card><h3>🤝 Collaboration avec la fédération</h3><p class=mut>Le responsable de ce département dans l’église peut écrire directement au directeur fédéral du même département. Les réponses restent accessibles dans cette conversation.</p><button class=pri onclick="depFedChat('${k}')">💬 Écrire au directeur fédéral de ${E(SPEC[k])}</button></div>`}});

/* ---------- 3. Super administrateur ---------- */
const ensureSuper=()=>{try{if(!db||!Array.isArray(db.users)||db.users.some(u=>u.sup))return false;const lg=db.users.some(u=>N(u.login)==='superadmin')?'super.admin':'superadmin';
 db.users.push({id:'sup_'+Date.now().toString(36),nom:'Super administrateur',login:lg,pw:h('egl|Super@2026'),role:'admin',sup:true,perms:ALL,dept:'',mustChange:true});save();return true}catch(e){console.warn('Super admin',e);return false}};
const _lg=window.login;if(typeof _lg==='function')window.login=function(){try{const l=((document.getElementById('lg')||{}).value||'').trim().toLowerCase(),pw=(document.getElementById('pw')||{}).value||'';const u=(db.users||[]).find(x=>String(x.login||'').toLowerCase()===l);if(u&&u.role!=='admin'&&window.churchOff&&churchOff(u.eglise)&&pwOK(u,pw)){try{log('Connexion refusée (église désactivée)',u.nom);save()}catch(e){}const le=document.getElementById('le');if(le)le.textContent='Cette église est désactivée. Contactez l’administrateur.';return}}catch(e){}return _lg.apply(this,arguments)};
const asg=()=>(me&&(me.role==='admin'||me.role==='admin_limite')&&!me.sup&&Array.isArray(me.egAssigned)&&me.egAssigned.length)?new Set(me.egAssigned.map(N)):null;
const _ke=window.knownEglises;window.__keAll=_ke;
window.knownEglises=function(){const l=_ke.apply(this,arguments);const S=asg();return S?l.filter(e=>S.has(N(e))):l};
const restrict=fn=>function(){if(!isAdm())return fn.apply(this,arguments);const ru=db.users,re=db.eglises,S=asg();
 try{if(!me.sup)db.users=ru.filter(u=>!u.sup&&((u.role!=='admin'&&u.role!=='admin_limite')||u.id===me.id)&&(!S||!u.eglise||S.has(N(u.eglise))));if(S&&re)db.eglises=re.filter(e=>S.has(N(e.nom)));return fn.apply(this,arguments)}finally{db.users=ru;db.eglises=re}};
if(typeof V.users==='function')V.users=restrict(V.users);
const _svU=window.svU;if(typeof _svU==='function')window.svU=function(){const r=(document.getElementById('f_role')||{}).value;if(r==='admin'&&!(me&&me.sup))return alert('Seul le super administrateur peut créer ou modifier un compte administrateur.');return _svU.apply(this,arguments)};
IC.superadmin='👑';
const supPwBox=()=>{if(document.getElementById('supPwBox'))return;mkModal('supPwBox',`<div class=card style="width:min(420px,100%);background:var(--card,#fff)"><h3>🔐 Choisissez votre mot de passe</h3><p class=mut>Pour votre sécurité, remplacez le mot de passe provisoire avant de continuer.</p><label>Nouveau mot de passe (8 caractères minimum)</label><input id=sp1 type=password autocomplete=new-password><label>Confirmer</label><input id=sp2 type=password autocomplete=new-password><div class=row><button class=pri onclick="supPwSave()">Enregistrer</button></div></div>`)};
window.supPwSave=function(){const a=(document.getElementById('sp1')||{}).value||'',b=(document.getElementById('sp2')||{}).value||'';if(a.length<8)return alert('Au moins 8 caractères.');if(a!==b)return alert('Les deux mots de passe ne correspondent pas.');if(a==='Super@2026'||a==='admin123')return alert('Choisissez un mot de passe différent du mot de passe provisoire.');
 const u=db.users.find(x=>x.id===me.id);if(!u)return;u.pw=pwNew(u,a);delete u.mustChange;me.pw=u.pw;delete me.mustChange;try{log('Mot de passe modifié')}catch(e){}save();const m=document.getElementById('supPwBox');if(m)m.remove();alert('✅ Mot de passe enregistré.')};
const allCh=()=>(window.__keAll||_ke)().slice();
V.superadmin=function(){if(!(me&&me.sup))return '<div class=card><p class=err>⛔ Accès réservé au super administrateur.</p></div>';
 const admins=db.users.filter(u=>(u.role==='admin'||u.role==='admin_limite')&&!u.sup),ch=allCh();window._supCh=ch;
 const cards=admins.map(u=>{const S=Array.isArray(u.egAssigned)?new Set(u.egAssigned.map(N)):null;return `<div class=card><div class=row><div><b>${E(u.nom)}</b> <small class=mut>· ${E(u.login)}</small></div><span class=tag${u.blocked?' style="background:#b3372f;color:#fff"':''}>${u.blocked?'Bloqué':'Actif'}</span></div>
 <p class=mut><small>${S&&S.size?'Églises attribuées : '+S.size:'Aucune attribution : cet administrateur voit toutes les églises (ancien compte).'}</small></p>
 <div class=perm>${ch.map((e,i)=>`<label class=ck><input type=checkbox class="sg_${u.id}" value="${i}"${S&&S.has(N(e))?' checked':''}> ${E(e)}</label>`).join('')||'<p class=mut>Aucune église connue.</p>'}</div>
 <div class=row><button class=pri onclick="supSave('${u.id}')">💾 Enregistrer les églises</button><button onclick="supBlock('${u.id}')">${u.blocked?'✅ Débloquer':'⛔ Bloquer'}</button><button onclick="supReset('${u.id}')">🔑 Nouveau mot de passe</button><button class=ko onclick="supDel('${u.id}')">🗑 Supprimer</button></div></div>`}).join('');
 return `<div class=card><h2>👑 Super administrateur</h2><p class=mut>Vous êtes au-dessus de tous les administrateurs. Vous gérez l’application et les administrateurs ; chaque administrateur gère uniquement les églises que vous lui attribuez.</p><div class=row><button onclick="go('params')">⚙️ Paramètres</button><button onclick="go('histo')">🕘 Historique</button><button onclick="go('eglises')">🏛️ Églises</button><button onclick="go('users')">🔑 Utilisateurs</button><button onclick="supMyPw()">🔐 Mon mot de passe</button></div></div>
 <div class=card><h3>➕ Créer un administrateur</h3><label>Nom complet</label><input id=sa_n><label>Identifiant</label><input id=sa_l autocomplete=off><label>Mot de passe provisoire (8 caractères minimum)</label><input id=sa_p type=password autocomplete=new-password><button class=pri onclick="supAdd()">Créer l’administrateur</button></div>
 <h3 style="margin:14px 4px 6px">Administrateurs (${admins.length})</h3>${cards||'<div class=card><p class=mut>Aucun administrateur.</p></div>'}`};
const supOnly=()=>{if(!(me&&me.sup)){alert('⛔ Réservé au super administrateur.');return false}return true};
window.supAdd=function(){if(!supOnly())return;const g=i=>((document.getElementById(i)||{}).value||'').trim(),n=g('sa_n'),l=g('sa_l'),p=(document.getElementById('sa_p')||{}).value||'';if(!n||!l)return alert('Nom et identifiant obligatoires.');if(p.length<8)return alert('Mot de passe : 8 caractères minimum.');if(db.users.some(u=>N(u.login)===N(l)))return alert('Cet identifiant existe déjà.');
 db.users.push({id:nid(),nom:n,login:l,pw:h('egl|'+p),role:'admin',perms:ALL,dept:'',egAssigned:[],createdBy:me.id});try{log('Administrateur créé : '+n)}catch(e){}if(save()!==false)go('superadmin')};
window.supSave=function(id){if(!supOnly())return;const u=db.users.find(x=>x.id===id);if(!u)return;u.egAssigned=[...document.querySelectorAll('.sg_'+id+':checked')].map(c=>window._supCh[+c.value]).filter(Boolean);try{log('Églises attribuées à '+u.nom+' : '+u.egAssigned.length)}catch(e){}if(save()!==false){alert('✅ Attribution enregistrée.');go('superadmin')}};
window.supBlock=function(id){if(!supOnly())return;const u=db.users.find(x=>x.id===id);if(!u)return;u.blocked=!u.blocked;save();go('superadmin')};
window.supReset=function(id){if(!supOnly())return;const u=db.users.find(x=>x.id===id);if(!u)return;const p=prompt('Nouveau mot de passe pour '+u.nom+' (8 caractères minimum) :');if(!p)return;if(p.length<8)return alert('8 caractères minimum.');u.pw=pwNew(u,p);save();alert('✅ Mot de passe modifié.')};
window.supDel=function(id){if(!supOnly())return;const u=db.users.find(x=>x.id===id);if(!u)return;if(!confirm('Supprimer l’administrateur « '+u.nom+' » ?'))return;db.users=db.users.filter(x=>x.id!==id);save();go('superadmin')};
window.supMyPw=function(){supPwBox()};


/* ---------- Super admin : repères visibles ---------- */
const _va=V.accueil;
if(typeof _va==='function')V.accueil=function(){let h=_va.apply(this,arguments);if(me&&me.sup){h=h.replace(/Administrateur(?=<)/,'Super administrateur');h=`<div class=card style="border-left:5px solid #b49a55"><h3 style="margin:0 0 6px">👑 Configuration Super administrateur</h3><p class=mut>Gérez ici les administrateurs, leurs églises, l’application et vos paramètres.</p><div class=row><button class=pri onclick="go('superadmin')">👑 Ouvrir la configuration</button><button onclick="go('params')">⚙️ Paramètres</button><button onclick="supMyPw()">🔐 Mon mot de passe</button></div></div>`+h}return h};

/* ---------- Configuration du super administrateur (Paramètres, propriétaire seulement) ---------- */
const isOwner=()=>!!(me&&me.role==='admin'&&!me.sup&&!me.createdBy);
const supCard=()=>{const s=db.users.find(u=>u.sup);return `<div class=card id=supCfg style="border-left:5px solid #b49a55"><h3>👑 Super administrateur</h3><p class=mut>Réservé au propriétaire de l’application. Le super administrateur est au-dessus de tous les administrateurs : il gère l’application et les administrateurs, et attribue les églises que chaque administrateur peut gérer.</p>
${s?`<p>Compte actuel : <b>${E(s.nom)}</b> · identifiant <b>${E(s.login)}</b> · <span class=tag${s.blocked?' style="background:#b3372f;color:#fff"':''}>${s.blocked?'Bloqué':'Actif'}</span></p>${s.mustChange?'<p class=err>⚠️ Ce compte utilise encore un mot de passe provisoire connu. Définissez un nouveau mot de passe ci-dessous.</p>':''}`:'<p class=mut>Aucun super administrateur n’est configuré pour le moment.</p>'}
<label>Nom complet</label><input id=sc_n autocomplete=off value="${E(s?s.nom:'')}">
<label>Identifiant de connexion</label><input id=sc_l autocomplete=off value="${E(s?s.login:'')}">
<label>${s?'Nouveau mot de passe (laisser vide pour ne pas le changer)':'Mot de passe (8 caractères minimum)'}</label><input id=sc_p type=password autocomplete=new-password>
<label>Confirmer le mot de passe</label><input id=sc_p2 type=password autocomplete=new-password>
<div class=row><button class=pri onclick="supCfgSave()">${s?'💾 Enregistrer':'➕ Créer le super administrateur'}</button>${s?`<button onclick="supCfgBlock()">${s.blocked?'✅ Débloquer':'⛔ Bloquer'}</button><button class=ko onclick="supCfgDel()">🗑 Supprimer</button>`:''}</div></div>`};
const _vp3=V.params;V.params=function(){const h=_vp3.apply(this,arguments);return isOwner()?h+supCard():h};
window.supCfgSave=function(){if(!isOwner())return alert('⛔ Réservé au propriétaire de l’application.');const nom=gv('sc_n'),lg=gv('sc_l'),p=(gid('sc_p')||{}).value||'',p2=(gid('sc_p2')||{}).value||'';let s=db.users.find(u=>u.sup);
 if(!nom||!lg)return alert('Saisissez le nom et l’identifiant.');if(db.users.some(u=>u!==s&&N(u.login)===N(lg)))return alert('Cet identifiant est déjà utilisé.');
 if(!s||p){if(p.length<8)return alert('Mot de passe : 8 caractères minimum.');if(p!==p2)return alert('Les deux mots de passe ne correspondent pas.');if(p==='Super@2026'||p==='admin123')return alert('Choisissez un autre mot de passe.')}
 if(!s){s={id:'sup_'+Date.now().toString(36),nom,login:lg,pw:h('egl|'+p),role:'admin',sup:true,perms:ALL,dept:''};db.users.push(s)}else{s.nom=nom;s.login=lg;if(p){s.pw=pwNew(s,p);delete s.mustChange}}
 try{log('Super administrateur configuré : '+lg)}catch(e){}if(save()!==false){alert('✅ Super administrateur enregistré.');go('params')}};
window.supCfgBlock=function(){if(!isOwner())return;const s=db.users.find(u=>u.sup);if(!s)return;s.blocked=!s.blocked;save();go('params')};
window.supCfgDel=function(){if(!isOwner())return;const s=db.users.find(u=>u.sup);if(!s||!confirm('Supprimer le compte super administrateur « '+s.nom+' » ?'))return;db.users=db.users.filter(u=>!u.sup);save();go('params')};
/* ---------- 4. Églises : activer / désactiver ---------- */
window.churchOff=n=>!!(db&&db.eglOff&&db.eglOff[N(n)]);
window.egToggle=function(i){const n=(window._egT||[])[i];if(!n||!isAdm())return;const off=churchOff(n);if(!confirm((off?'Activer':'Désactiver')+' l’église « '+n+' » ?'+(off?'':'\nSes utilisateurs ne pourront plus se connecter.')))return;db.eglOff=db.eglOff||{};if(off)delete db.eglOff[N(n)];else db.eglOff[N(n)]=1;try{log('Église '+(off?'activée':'désactivée')+' : '+n)}catch(e){}save();go('eglises')};
const _ve=V.eglises;
if(typeof _ve==='function')V.eglises=restrict(function(){let html=_ve.apply(this,arguments);window._egT=[];
 return html.replace(/<div class=card><h3>([^<]*)<\/h3>/g,(m,t)=>{if(/Églises enregistrées/.test(t))return m;const name=dec(t),i=window._egT.push(name)-1,off=churchOff(name);
  return `<div class=card style="${off?'opacity:.8;border-left:4px solid #b3372f':''}"><h3>${t} ${off?'<span class=tag style="background:#b3372f;color:#fff">⛔ Désactivée</span>':'<span class=tag style="background:#2e7d32;color:#fff">✅ Active</span>'}</h3><div class=row style="margin:4px 0"><button class="${off?'ok':'ko'}" onclick="egToggle(${i})">${off?'✅ Activer cette église':'⛔ Désactiver cette église'}</button></div>`})});

/* ---------- 5. Paramètres : son d’ouverture / de fermeture ---------- */
const sndInfo=k=>{const d=(db.set||{})['snd'+k],n=(db.set||{})['snd'+k+'Nom'];return d?`<small class=mut>✅ ${E(n||'Son personnalisé')}</small>`:'<small class=mut>Aucun son importé</small>'};
const sndBlock=(k,t)=>`<div style="margin:8px 0"><b>${t}</b><br>${sndInfo(k)}<div class=row style="margin-top:6px"><span class=btn onclick="this.querySelector('input').click()">📥 Importer un son<input class=vh type=file accept="audio/*" onchange="sndImport('${k}',this)"></span><button onclick="sndPlay('${k}',1)">▶️ Écouter</button><button class=ko onclick="sndDel('${k}')">🗑 Retirer</button></div></div>`;
const _vp=V.params;V.params=function(){return _vp.apply(this,arguments)+`<div class=card><h3>🔔 Sons Gegiss</h3><p class=mut>Importez un son joué à l’ouverture et un son joué à la fermeture de l’application (MP3, WAV, OGG… 1,5 Mo maximum).</p>${sndBlock('Open','🎵 Son d’ouverture')}${sndBlock('Close','🎵 Son de fermeture')}</div>`};
window.sndImport=function(k,el){const f=el.files&&el.files[0];el.value='';if(!f)return;if(!/^audio\//.test(f.type)&&!/\.(mp3|wav|ogg|m4a|aac|opus)$/i.test(f.name))return alert('Choisissez un fichier audio.');if(f.size>1.5*1024*1024)return alert('Fichier trop lourd (1,5 Mo maximum).');
 const r=new FileReader();r.onload=()=>{const old=[db.set['snd'+k],db.set['snd'+k+'Nom']];db.set['snd'+k]=r.result;db.set['snd'+k+'Nom']=f.name;if(save()===false){db.set['snd'+k]=old[0];db.set['snd'+k+'Nom']=old[1];return}go('params')};r.readAsDataURL(f)};
window.sndDel=function(k){delete db.set['snd'+k];delete db.set['snd'+k+'Nom'];save();go('params')};
let _sndPend=null,_sndLast=0;
window.sndPlay=function(k,force){const d=(db.set||{})['snd'+k];if(!d)return;if(!force&&Date.now()-_sndLast<2500)return;_sndLast=Date.now();try{const a=new Audio(d);const p=a.play();if(p&&p.catch)p.catch(()=>{_sndPend=k})}catch(e){}};
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>{if(_sndPend){const k=_sndPend;_sndPend=null;window.sndPlay(k,1)}},{passive:true}));
setTimeout(()=>window.sndPlay('Open'),400);
const _out=window.out;if(typeof _out==='function')window.out=function(){window.sndPlay('Close');return _out.apply(this,arguments)};
addEventListener('pagehide',()=>{try{window.sndPlay('Close')}catch(e){}});

/* ---------- 6. Écouter les enseignements : PDF / images ---------- */
const DOCS=()=>db.ensDocs||(db.ensDocs=[]);
const sz=b=>b<1024?b+' o':b<1048576?Math.round(b/1024)+' Ko':(b/1048576).toFixed(1)+' Mo';
const isPdf=(n,t)=>/pdf/i.test(t||'')||/\.pdf$/i.test(n||'');
const docsList=(pub)=>{const eg=pub?window._pc&&window._pc.eg:curE();const L=DOCS().filter(d=>same(d.egl,eg)).sort((a,b)=>(b.ts||0)-(a.ts||0));if(!L.length)return pub?'':'<p class=mut>Aucun document importé.</p>';
 return L.map(d=>`<div class=row style="align-items:center;border-bottom:1px solid var(--line,#eee);padding:6px 0"><div style="min-width:0"><b>${isPdf(d.nom,d.type)?'📄':'🖼️'} ${E(d.nom)}</b><br><small class=mut>${sz(d.size||0)} · ${E(d.date||'')}</small></div><div><button class=pri onclick="ensDocOpen('${d.id}')">👁 Ouvrir</button> <button onclick="ensDocDl('${d.id}')">⬇</button>${!pub&&me&&canAct('enseign','delete')?` <button class=ko onclick="ensDocDel('${d.id}')">🗑</button>`:''}</div></div>`).join('')};
window.ensDocImport=function(){if(!(me&&canAct('enseign','add')))return alert('⛔ Action non autorisée.');const i=document.createElement('input');i.type='file';i.accept='application/pdf,.pdf,image/*';i.multiple=true;
 i.onchange=async()=>{let n=0,bad=0;for(const f of [...i.files]){if(!(isPdf(f.name,f.type)||/^image\//.test(f.type))||f.size>25*1048576){bad++;continue}try{const id=nid();await ensPut('doc:'+id,f);DOCS().push({id,egl:curE(),nom:f.name,type:f.type||(isPdf(f.name)?'application/pdf':''),size:f.size,date:new Date().toLocaleDateString('fr-FR'),ts:Date.now(),by:me.nom});n++}catch(e){bad++}}
  if(n){try{log('Documents importés (enseignements) : '+n)}catch(e){}save()}if(bad)alert(bad+' fichier(s) refusé(s) : seuls les PDF et images (25 Mo max) sont acceptés.');if(typeof ensRe==='function')ensRe()};i.click()};
const docBlob=async d=>{const b=await ensGet('doc:'+d.id);if(!b)return null;const t=isPdf(d.nom,d.type)?'application/pdf':(b.type||d.type||'application/octet-stream');return new Blob([b],{type:t})};
window.ensDocOpen=async function(id){const d=DOCS().find(x=>x.id===id);if(!d)return;const b=await docBlob(d);if(!b)return alert('Fichier introuvable sur cet appareil (importé depuis un autre appareil ?).');const u=URL.createObjectURL(b);
 const inner=isPdf(d.nom,d.type)?`<iframe src="${SU(u)}" style="flex:1;border:0;width:100%;background:#fff"></iframe><p style="margin:6px;text-align:center"><a href="${SU(u)}" download="${E(d.nom)}" style="color:#fff">Si le PDF ne s’affiche pas : télécharger</a></p>`:`<div style="flex:1;overflow:auto;display:flex;align-items:center;justify-content:center"><img src="${SU(u)}" style="max-width:100%;max-height:100%"></div>`;
 const m=mkModal('ensDocView',`<div style="width:100%;height:100%;display:flex;flex-direction:column;background:#111"><div class=row style="padding:8px;color:#fff"><b style="color:#fff">${E(d.nom)}</b><button onclick="document.getElementById('ensDocView').remove()">Fermer ✕</button></div>${inner}</div>`);m.style.padding='0'};
window.ensDocDl=async function(id){const d=DOCS().find(x=>x.id===id);if(!d)return;const b=await docBlob(d);if(!b)return alert('Fichier introuvable sur cet appareil.');const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=d.nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};
window.ensDocDel=async function(id){if(!(me&&canAct('enseign','delete')))return alert('⛔ Action non autorisée.');if(!confirm('Supprimer ce document ?'))return;try{await ensDelA('doc:'+id)}catch(e){}db.ensDocs=DOCS().filter(x=>x.id!==id);save();if(typeof ensRe==='function')ensRe()};
const _ev=window.ensView;
if(typeof _ev==='function')window.ensView=function(){let h=_ev.apply(this,arguments);const btn='<button onclick="ensDocImport()">📄 Importer PDF / image</button> <button onclick="hymnImport(\'ens\')">🌐 Importer le fichier HTML</button> ';
 if(me&&canAct('enseign','add')){h=h.includes('<button onclick="ensDiag()">')?h.replace('<button onclick="ensDiag()">',btn+'<button onclick="ensDiag()">'):h}
 return h+`<div class=card><div class=row><h3 style="margin:0">📄 Documents (PDF et images)</h3>${me&&canAct('enseign','add')?'<span><button class=pri onclick="ensDocImport()">📄 Importer PDF / image</button> <button class=pri onclick="hymnImport(\'ens\')">🌐 Importer le fichier HTML</button></span>':''}</div>${docsList(false)}</div>`};

/* ---------- 7. Nos Hymnes : fichier APK ou HTML ---------- */
const HY=()=>db.hymnFiles||(db.hymnFiles={});
const hyKey=eg=>N(eg||(db.eg&&db.eg.nom)||'');
window.hymnOpen=async function(eg){const m=HY()[hyKey(eg)];if(!m)return false;let b;try{b=await ensGet('hy:'+hyKey(eg))}catch(e){}
 if(!b){alert('Le fichier « Nos Hymnes » n’est pas disponible sur cet appareil.');return false}
 const back=()=>{const o=document.getElementById('hyView');if(o)o.remove();try{pubHub(eg)}catch(e){}};window._hyBack=back;
 if(m.kind==='html'){const txt=await b.text();const m2=mkModal('hyView',`<div style="width:100%;height:100%;display:flex;flex-direction:column;background:#fff"><div class=row style="padding:6px 10px;background:#123;color:#fff"><b style="color:#fff">🎵 Nos Hymnes</b><button onclick="_hyBack()">← Retour</button></div><iframe id=hyFrame style="flex:1;border:0;width:100%" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"></iframe></div>`);m2.style.padding='0';{const fr=document.getElementById('hyFrame');fr.onload=()=>{try{fr.contentWindow.postMessage({t:'gegiss-hymne',html:txt},'*')}catch(e){}};fr.src='hymne-viewer.html'}}
 else{const u=URL.createObjectURL(new Blob([b],{type:'application/vnd.android.package-archive'}));mkModal('hyView',`<div class=card style="width:min(420px,100%);text-align:center;background:var(--card,#fff)"><h3>🎵 Nos Hymnes</h3><p class=mut>Application d’hymnes (fichier APK). Touchez le bouton pour l’ouvrir ou l’installer sur votre téléphone Android, puis choisissez le fichier d’hymnes à lire.</p><p><a class="btn pri" href="${SU(u)}" download="${E(m.nom)}" style="display:inline-block;padding:12px 18px">📲 Ouvrir / installer l’application</a></p><button onclick="_hyBack()">← Retour</button></div>`)}
 return true};
const _pc=window.pubCat;
if(typeof _pc==='function')window.pubCat=function(eg,k){if(k==='hymnes'&&HY()[hyKey(eg)]){window._pc={eg,k};window.hymnOpen(eg).then(ok=>{if(!ok)_pc.call(window,eg,k)});return}
 const r=_pc.apply(this,arguments);if(k==='all'){const h=docsList(true);if(h){const c=document.querySelector('#root .card');if(c)c.insertAdjacentHTML('beforeend','<h3>📄 Documents (PDF et images)</h3>'+h)}}return r};
window.hymnImport=function(back){if(!isAdm()&&!(me&&canAct('pubcontent','add')))return alert('⛔ Action non autorisée.');const i=document.createElement('input');i.type='file';i.accept='.apk,.html,.htm,application/vnd.android.package-archive,text/html';
 i.onchange=async()=>{const f=i.files[0];if(!f)return;const kind=/\.apk$/i.test(f.name)?'apk':/\.html?$/i.test(f.name)?'html':'';if(!kind)return alert('Choisissez un fichier .apk ou .html.');if(f.size>80*1048576)return alert('Fichier trop lourd (80 Mo maximum).');
  try{await ensPut('hy:'+hyKey(curE()),f)}catch(e){return alert('Impossible d’enregistrer le fichier sur cet appareil.')}HY()[hyKey(curE())]={nom:f.name,kind,size:f.size,date:new Date().toLocaleDateString('fr-FR')};try{log('Nos Hymnes : fichier '+kind.toUpperCase()+' importé')}catch(e){}save();if(back==='ens'&&typeof ensRe==='function'){toast('✅','Fichier HTML publié','Il s’ouvre depuis « Nos Hymnes » sur le site public',()=>{});ensRe()}else go('pubcontent')};i.click()};
window.hymnDel=async function(){if(!confirm('Retirer le fichier « Nos Hymnes » ?'))return;try{await ensDelA('hy:'+hyKey(curE()))}catch(e){}delete HY()[hyKey(curE())];save();go('pubcontent')};
window.pubFilesPack=async function(){const out=[],eg=me?curE():'';try{const hy=HY();for(const k of Object.keys(hy)){if(eg&&k!==hyKey(eg))continue;const m=hy[k];let b=null;try{b=await ensGet('hy:'+k)}catch(e){}if(b&&b.size<=26214400)out.push({t:'hymn',k,nom:m.nom,kind:m.kind,date:m.date,size:b.size,data:await ensDU(b)})}
 for(const d of DOCS()){if(eg&&!same(d.egl,eg))continue;let b=null;try{b=await ensGet('doc:'+d.id)}catch(e){}if(b&&b.size<=26214400)out.push({t:'doc',id:d.id,egl:d.egl,nom:d.nom,type:d.type,date:d.date,ts:d.ts,size:d.size,data:await ensDU(b)})}}catch(e){console.warn(e)}return out};
window.pubFilesUnpack=async function(files){let n=0;for(const f of files||[]){try{if(f.t==='hymn'){await ensPut('hy:'+f.k,ensDU2Blob(f.data));HY()[f.k]={nom:f.nom,kind:f.kind,size:f.size,date:f.date};n++}else if(f.t==='doc'&&!DOCS().some(d=>d.id===f.id)){await ensPut('doc:'+f.id,ensDU2Blob(f.data));DOCS().push({id:f.id,egl:f.egl,nom:f.nom,type:f.type,size:f.size,date:f.date,ts:f.ts,by:''});n++}}catch(e){}}if(n)save();return n};
const _ei=window.ensImport;
if(typeof _ei==='function')window.ensImport=async function(el){const f=el&&el.files&&el.files[0];if(f&&!/\.json$/i.test(f.name)){const hy=/\.(html?|apk)$/i.test(f.name),doc=isPdf(f.name,f.type)||/^image\//.test(f.type);
  if(hy||doc){el.value='';if(!(me&&(isAdm()||canAct('pubcontent','add'))))return alert('⛔ Réservé aux personnes autorisées à publier.');
   if(hy){try{await ensPut('hy:'+hyKey(curE()),f)}catch(e){return alert('Impossible d’enregistrer le fichier.')}HY()[hyKey(curE())]={nom:f.name,kind:/\.apk$/i.test(f.name)?'apk':'html',size:f.size,date:new Date().toLocaleDateString('fr-FR')};save();toast('✅','Nos Hymnes publié',f.name+' — visible sur le site public',()=>{})}
   else{const id=nid();await ensPut('doc:'+id,f);DOCS().push({id,egl:curE(),nom:f.name,type:f.type,size:f.size,date:new Date().toLocaleDateString('fr-FR'),ts:Date.now(),by:me.nom});save();toast('✅','Document publié',f.name,()=>{})}
   if(typeof ensRe==='function')ensRe();return}}
 return _ei.apply(this,arguments)};
const _vpc=V.pubcontent;
if(typeof _vpc==='function')V.pubcontent=function(){const m=HY()[hyKey(curE())];return _vpc.apply(this,arguments)+`<div class=card><h3>🎵 Nos Hymnes — fichier à ouvrir</h3><p class=mut>Importez un fichier <b>APK</b> ou <b>HTML</b>. Il est <b>publié automatiquement</b> sur le site public de l’église : quand un visiteur touche « Nos Hymnes », le fichier s’ouvre directement pour lui permettre de choisir et lire le fichier d’hymnes. Pour le publier sur un autre appareil, utilisez « 🔄 Échanger avec un autre appareil → Exporter les enseignements » : ce fichier est inclus avec les autres fichiers publiés.</p>${m?`<p>✅ <b>${E(m.nom)}</b> (${m.kind.toUpperCase()}, ${sz(m.size)}) — ✅ Publié le ${E(m.date)}</p>`:'<p class=mut>Aucun fichier importé.</p>'}<div class=row><button class=pri onclick="hymnImport()">📥 Importer un APK / HTML</button>${m?`<button onclick="hymnOpen(curEgl())">▶️ Tester</button><button class=ko onclick="hymnDel()">🗑 Retirer</button>`:''}</div></div>`};


/* ---------- 9. Messagerie : pièces jointes (PDF, TXT, images) et autocollants ---------- */
window._ggAtt=window._ggAtt||{};
const fsz=b=>b<1024?b+' o':b<1048576?Math.round(b/1024)+' Ko':(b/1048576).toFixed(1)+' Mo';
window.gAtt=function(x){const f=x&&x.file;if(!f||!f.data)return '';const n=E(f.name||'fichier'),isImg=/^image\//.test(f.type||'')||/^data:image\//.test(f.data),pdf=/pdf/i.test(f.type||'')||/\.pdf$/i.test(f.name||'');
 if(isImg)return `<div style="margin-top:6px"><img class=gg-img alt="${n}" src="${SU(f.data)}" style="max-width:220px;max-height:200px;border-radius:8px;display:block;cursor:pointer"><a href="${SU(f.data)}" download="${n}" style="font-size:12px">⬇ ${n}</a></div>`;
 return `<div style="margin-top:6px;padding:6px 8px;background:rgba(0,0,0,.07);border-radius:8px">${pdf?'📄':'📝'} <b>${n}</b> <small>(${fsz(f.size||0)})</small><br><a href="${SU(f.data)}" class=gg-open data-kind="${pdf?'pdf':'txt'}" data-name="${n}">👁 Ouvrir</a> · <a href="${SU(f.data)}" download="${n}">⬇ Télécharger</a></div>`};
document.addEventListener('click',async e=>{const a=e.target.closest&&e.target.closest('.gg-open,.gg-img');if(!a)return;e.preventDefault();const img=a.classList.contains('gg-img'),url=img?a.src:a.getAttribute('href'),nm=img?a.alt:a.dataset.name;
 try{const bl=await (await fetch(url)).blob();let inner;if(img)inner=`<div style="flex:1;overflow:auto;display:flex;align-items:center;justify-content:center"><img src="${SU(url)}" style="max-width:100%;max-height:100%"></div>`;
  else if(a.dataset.kind==='pdf'){const u=URL.createObjectURL(new Blob([bl],{type:'application/pdf'}));inner=`<iframe src="${SU(u)}" style="flex:1;border:0;width:100%;background:#fff"></iframe><p style="margin:6px;text-align:center"><a href="${SU(u)}" download="${nm}" style="color:#fff">Si le PDF ne s’affiche pas : télécharger</a></p>`}
  else{const t=await bl.text();inner=`<pre style="flex:1;overflow:auto;margin:0;padding:12px;background:#fff;color:#111;white-space:pre-wrap;word-break:break-word">${E(t)}</pre>`}
  const m=mkModal('ggView',`<div style="width:100%;height:100%;display:flex;flex-direction:column;background:#111"><div class=row style="padding:8px"><b style="color:#fff">${nm}</b><button onclick="document.getElementById('ggView').remove()">Fermer ✕</button></div>${inner}</div>`);m.style.padding='0'}catch(err){alert('Impossible d’ouvrir ce fichier.')}},true);
const chipRender=id=>{const ta=gid(id);if(!ta)return;const row=ta.closest('.ctc')||ta.parentElement;let c=row.querySelector('[data-gg-chip="'+id+'"]');const a=window._ggAtt[id];if(!a){if(c)c.remove();return}
 if(!c){c=document.createElement('span');c.dataset.ggChip=id;c.style.cssText='display:inline-flex;align-items:center;gap:4px;background:#e8f0f6;border-radius:12px;padding:3px 8px;font-size:12px;max-width:140px;flex-shrink:0;overflow:hidden';ta.parentElement.insertBefore(c,ta)}
 c.innerHTML=`📎 <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(a.name)}</span> <b style="cursor:pointer" data-gg-x="${id}">✕</b>`;c.querySelector('[data-gg-x]').onclick=()=>{delete window._ggAtt[id];chipRender(id)}};
const pickFile=id=>{const i=document.createElement('input');i.type='file';i.accept='application/pdf,.pdf,text/plain,.txt,image/*';i.onchange=()=>{const f=i.files[0];if(!f)return;const isImg=/^image\//.test(f.type),isPdf2=/pdf/i.test(f.type)||/\.pdf$/i.test(f.name),isTxt=/^text\/plain/.test(f.type)||/\.txt$/i.test(f.name);
  if(!isImg&&!isPdf2&&!isTxt)return alert('Formats acceptés : PDF, TXT et images.');
  if(isImg&&typeof comp==='function'){comp(f,1280,d=>{window._ggAtt[id]={name:f.name,type:'image/jpeg',size:Math.round(String(d).length*.75),data:d};chipRender(id)});return}
  if(f.size>700*1024)return alert('Pièce jointe trop lourde (700 Ko maximum pour PDF et TXT).');
  const r=new FileReader();r.onload=()=>{window._ggAtt[id]={name:f.name,type:isPdf2?'application/pdf':'text/plain',size:f.size,data:r.result};chipRender(id)};r.readAsDataURL(f)};i.click()};
const wrapSend=(fn,id,arr)=>{const o=window[fn];if(typeof o!=='function')return;window[fn]=function(){const att=window._ggAtt[id];if(!att)return o.apply(this,arguments);const ta=gid(id),A=arr(),before=A.length;if(ta&&!ta.value.trim())ta.value='📎 '+att.name;
  const r=o.apply(this,arguments);const A2=arr();for(let k=before;k<A2.length;k++){if(A2[k]&&!A2[k].file)A2[k].file=att}
  if(A2.length>before){delete window._ggAtt[id];chipRender(id);try{save()}catch(e){}try{const mb=gid('chatMsgs');if(mb){mb.dataset.sig='';if(mb.dataset.mid){if(window.chatMemberTo)chatMemberTo(window._chatTo)}else if(window._chatSel&&window.chatOpen)chatOpen(window._chatSel)}}catch(e){}try{if(window.fcPaint)fcPaint(1)}catch(e){}}return r}};
wrapSend('chatSend','chatTxt',()=>db.chat||[]);wrapSend('chatMemberSend','chatTxt',()=>db.chat||[]);wrapSend('fcSend','fcTxt',()=>db.fchat||[]);
const EMO=[['Visages','😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😎 🤗 🤔 😴 😢 😭 😮 😱 😡 🥳 🤩 😌 🙃 😬'],['Gestes','👍 👎 👏 🙌 🙏 🤝 💪 👋 ✌️ 🤞 👌 🫶 🤲 ☝️ 👆 ✍️ 🤙 🫡'],['Cœurs','❤️ 🧡 💛 💚 💙 💜 🤍 💖 💗 💞 💕 ♥️'],['Foi','✝️ ⛪ 📖 🕊️ 🙏 ✨ 🌟 🕯️ 🎵 🎶 🕎 🌈 ⭐ 🔔 🛐'],['Fête','🎉 🎊 🎂 🎁 🥂 🏆 🎈 🌹 🌷 💐 🌻 🍰'],['Nature','☀️ 🌞 🌙 ⭐ 🌤️ 🌧️ 🌳 🌿 🍀 🌸 🌺 🦋'],['Divers','✅ ❌ ⚠️ ❓ ❗ 💯 🔥 📌 📎 📅 📞 💬 🏠 🚗 🚶 ⏰']];
const STK=[['🙏','Amen','#e8f5e9'],['🙌','Alléluia','#fff8e1'],['✝️','Dieu est bon','#e3f2fd'],['💐','Merci','#fce4ec'],['👏','Bravo','#f3e5f5'],['🎉','Félicitations','#fff3e0'],['🎂','Bon anniversaire','#fce4ec'],['🕊️','Joyeux Sabbat','#e8eaf6'],['🌟','Que Dieu vous bénisse','#fffde7'],['🤲','Prions ensemble','#e0f2f1'],['💪','Courage','#ffebee'],['🌙','Bonne nuit','#ede7f6'],['☀️','Bonjour','#fff9c4'],['👍','D’accord','#e8f5e9'],['📩','Bien reçu','#e1f5fe'],['❤️','Je prie pour vous','#fce4ec'],['🛡️','Dieu vous garde','#e8eaf6'],['🤗','Bienvenue','#fff3e0'],['⛪','Gloire à Dieu','#e3f2fd'],['🎶','Chantons','#f3e5f5'],['📖','Étudions la Bible','#efebe9'],['🚶','Je suis en route','#e0f7fa'],['⏰','Je suis en retard','#fff8e1'],['😊','Avec plaisir','#f1f8e9']];
const decorate2=()=>{['chatTxt','fcTxt','fgTxt','pcTxt'].forEach(id=>{const ta=gid(id);if(!ta||!ta.parentElement)return;const row=ta.closest('.ctc')||ta.parentElement;if(row.querySelector('[data-gg-bar="'+id+'"]'))return;
  row.querySelectorAll('[data-gegiss-sticker="'+id+'"]').forEach(x=>x.remove());
  const wrap=document.createElement('span');wrap.dataset.ggBar=id;wrap.dataset.gegissSticker=id;wrap.style.cssText='position:relative;display:inline-flex;align-items:center;gap:2px;flex-shrink:0';
  const mk=(t,ti)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.title=ti;b.setAttribute('aria-label',ti);b.style.cssText='padding:7px 9px;font-size:20px;line-height:1';return b};
  const bs=mk('😊','Autocollants et émojis'),ba=(id==='chatTxt'||id==='fcTxt')?mk('📎','Joindre un fichier (PDF, TXT, image)'):null;
  const panel=document.createElement('div');panel.hidden=true;panel.dataset.gegissStickerPanel='1';panel.style.cssText='position:absolute;bottom:calc(100% + 6px);left:0;z-index:9999;width:min(330px,92vw);max-height:300px;overflow:auto;background:#fff;color:#111;border:1px solid #ccd5dc;border-radius:12px;box-shadow:0 4px 18px #0003;padding:8px;display:none';
  const close=()=>{panel.hidden=true;panel.style.display='none'};
  const send=()=>{const b=row.querySelector('button.pri');if(b)b.click()};
  const body=document.createElement('div');
  const show=tab=>{body.innerHTML='';if(tab==='e'){EMO.forEach(([t,l])=>{const h=document.createElement('div');h.textContent=t;h.style.cssText='font-size:11px;color:#667;margin:6px 2px 2px';body.appendChild(h);const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:3px';l.split(' ').forEach(em=>{const b=document.createElement('button');b.type='button';b.textContent=em;b.style.cssText='padding:5px 0;font-size:22px;border:0;background:#f5f7f9;border-radius:6px';b.onclick=()=>{const s=ta.selectionStart??ta.value.length,e2=ta.selectionEnd??ta.value.length;ta.value=ta.value.slice(0,s)+em+ta.value.slice(e2);ta.focus();try{ta.setSelectionRange(s+em.length,s+em.length)}catch(x){}ta.dispatchEvent(new Event('input',{bubbles:true}))};g.appendChild(b)});body.appendChild(g)})}
   else{const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:6px';STK.forEach(([em,t,c])=>{const b=document.createElement('button');b.type='button';b.style.cssText='border:0;border-radius:12px;padding:8px 2px;background:'+c+';display:flex;flex-direction:column;align-items:center;gap:2px';b.innerHTML='<span style="font-size:30px;line-height:1.1">'+em+'</span><span style="font-size:11px;font-weight:600;color:#223">'+E(t)+'</span>';b.onclick=()=>{const old=ta.value;ta.value='⟦'+em+' '+t+'⟧';close();send();if(old.trim())setTimeout(()=>{ta.value=old},80)};g.appendChild(b)});body.appendChild(g)}};
  const tabs=document.createElement('div');tabs.style.cssText='display:flex;gap:6px;margin-bottom:6px;position:sticky;top:0;background:#fff';[['e','😊 Émojis'],['s','🏷️ Autocollants']].forEach(([k,l])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.style.cssText='flex:1;padding:6px;font-size:13px';b.onclick=()=>{show(k)};tabs.appendChild(b)});
  panel.append(tabs,body);show('s');
  bs.onclick=()=>{const sh=panel.hidden;document.querySelectorAll('[data-gegiss-sticker-panel="1"]').forEach(p=>{p.hidden=true;p.style.display='none'});panel.hidden=!sh;panel.style.display=sh?'block':'none'};
  wrap.append(bs);if(ba){ba.onclick=()=>pickFile(id);wrap.append(ba)}wrap.append(panel);row.insertBefore(wrap,ta);if(window._ggAtt[id])chipRender(id)})};
const EMJ=/^[\p{Extended_Pictographic}\u200d\ufe0f\s]{1,12}$/u;
const paintStk=()=>{document.querySelectorAll('.bb:not([data-gg])').forEach(b=>{b.setAttribute('data-gg','1');const mt=b.querySelector('.mt');const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);const hits=[];let n;while(n=w.nextNode()){if(/⟦[^⟧]+⟧/.test(n.textContent))hits.push(n)}
 hits.forEach(t=>{const sp=document.createElement('span');sp.innerHTML=E(t.textContent).replace(/⟦(\S+)\s+([^⟧]+)⟧/g,(m,em,lb)=>{const c=STK.find(s=>s[1]===lb.trim());return `<span style="display:inline-block;background:${c?c[2]:'#eef'};color:#223;border-radius:14px;padding:8px 14px;text-align:center;min-width:104px"><span style="display:block;font-size:46px;line-height:1.15">${em}</span><b style="font-size:13px">${lb}</b></span>`});t.replaceWith(sp)});
 if(hits.length){let rest='';[...b.childNodes].forEach(x=>{if(x!==mt&&!(x.querySelector&&x.querySelector('span span')))rest+=x.textContent});if(!rest.trim()){b.style.background='transparent';b.style.boxShadow='none'}}
 else{let tx='';[...b.childNodes].forEach(x=>{if(x!==mt&&x.nodeType===3)tx+=x.textContent});if(tx.trim()&&EMJ.test(tx.trim())&&[...b.childNodes].every(x=>x===mt||x.nodeType===3))b.style.fontSize='34px'}})};
let _raf=0;const kick=()=>{if(_raf)return;_raf=requestAnimationFrame(()=>{_raf=0;try{decorate2();paintStk()}catch(e){}})};
try{new MutationObserver(kick).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}setInterval(kick,900);kick();
/* ---------- 8. Alertes et notifications (messages manqués) ---------- */
const who=()=>{const f=window.fedMe&&window.fedMe();return f?'f:'+f.id:(me?'u:'+me.id:'')};
const aKey=()=>'egl_alerts_v1_'+who();
const aLoad=()=>{try{return JSON.parse(localStorage.getItem(aKey())||'[]')}catch(e){return[]}};
const aSave=l=>{try{localStorage.setItem(aKey(),JSON.stringify(l.slice(-60)))}catch(e){}};
const ACTS={biens:()=>go('biens'),contact:()=>go('contact'),corr:()=>go('correspondance'),sec:()=>go('secretariat'),fed:()=>window.fedChatUI&&fedChatUI(),groups:()=>window.fedGroupsUI&&fedGroupsUI(),priv:()=>window.privateChatUI&&privateChatUI(),acc:()=>go('accueil')};
const pickAct=(i,t)=>{const x=i+' '+t;return /groupe/i.test(x)?'groups':/priv/i.test(x)?'priv':/fédér|directeur|responsable/i.test(x)?'fed':/📮|courrier/i.test(x)?'corr':/📨|document/i.test(x)?'sec':'contact'};
const KEEP=i=>['💬','📮','📨','✉️','📩','🔔','📣','📢','🔒','👥'].includes(i);
const _toast=window.toast;
if(typeof _toast==='function')window.toast=function(icon,title,sub,fn){try{if(who()&&KEEP(icon)){const l=aLoad(),t=String(title||''),s=String(sub||'');if(!l.some(a=>a.t===t&&a.s===s&&Date.now()-a.ts<60000)){l.push({id:nid(),i:icon,t,s,ts:Date.now(),r:0,a:pickAct(icon,t+' '+s)});aSave(l)}}}catch(e){}return _toast.apply(this,arguments)};
const privId=()=>{const f=window.fedMe&&window.fedMe();if(f)return 'f:'+f.id;if(me&&me.role!=='admin')return 'u:'+me.id;return ''};
const live=()=>{const R=(window.__liveExtra?window.__liveExtra():[]);
 try{if(me&&typeof unreadN==='function'){const n=unreadN();if(n)R.push(['💬',n+' message(s) non lu(s) — messagerie de l’église','contact'])}}catch(e){}
 try{if(window.fedMe&&fedMe()&&window.fcUnread){const n=fcUnread();if(n)R.push(['💬',n+' message(s) fédéral(aux) non lu(s)','fed'])}}catch(e){}
 try{if(me){const p='churchdept:'+me.id+':';const n=(db.fchat||[]).filter(m=>String(m.to||'').startsWith(p)&&!m.r).length;if(n)R.push(['💬',n+' réponse(s) du fédéral non lue(s)','contact'])}}catch(e){}
 try{const id=privId();if(id){const n=(db.privateChat||[]).filter(m=>m.to===id&&!(m.readBy||[]).includes(id)).length;if(n)R.push(['🔒',n+' message(s) privé(s) non lu(s)','priv'])}}catch(e){}
 try{if(window.__fgUnread){const n=__fgUnread();if(n)R.push(['👥',n+' message(s) de groupe non lu(s)','groups'])}}catch(e){}
 return R};
const total=()=>live().reduce((n,x)=>n+(parseInt(x[1])||0),0)+aLoad().filter(a=>!a.r).length;
const bellEl=()=>{let b=document.getElementById('gBell');if(!b){b=document.createElement('button');b.id='gBell';b.type='button';b.setAttribute('aria-label','Notifications');b.style.cssText='position:fixed;right:14px;bottom:84px;z-index:9000;width:48px;height:48px;border-radius:50%;border:0;background:#123d2b;color:#fff;font-size:22px;box-shadow:0 3px 12px rgba(0,0,0,.35);cursor:pointer;padding:0';b.onclick=window.bellOpen;document.body.appendChild(b)}return b};
window.bellOpen=function(){const o=document.getElementById('gBellPanel');if(o){o.remove();return}try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}
 const lv=live(),al=aLoad().slice().reverse();
 const rows=lv.map(x=>`<div onclick="bellGo('${x[2]}')" style="cursor:pointer;padding:8px 0;border-bottom:1px solid var(--line,#eee)"><b>${x[0]} ${E(x[1])}</b><br><small class=mut>En direct — touchez pour ouvrir</small></div>`).join('')+al.map(a=>`<div onclick="bellGo('${a.a}','${a.id}')" style="cursor:pointer;padding:8px 0;border-bottom:1px solid var(--line,#eee);${a.r?'opacity:.6':''}"><b>${a.i} ${E(a.t)}</b>${a.r?'':' <span class=tag style="background:#b3372f;color:#fff">Nouveau</span>'}<br><small>${E(a.s)}</small><br><small class=mut>${new Date(a.ts).toLocaleString('fr-FR')}</small></div>`).join('');
 const p=document.createElement('div');p.id='gBellPanel';p.style.cssText='position:fixed;right:10px;bottom:140px;z-index:9001;width:min(340px,92vw);max-height:60vh;overflow:auto;background:var(--card,#fff);color:inherit;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.35);padding:12px';
 p.innerHTML=`<div class=row><h3 style="margin:0">🔔 Notifications</h3><button onclick="document.getElementById('gBellPanel').remove()">✕</button></div>${rows||'<p class=mut>Aucune notification.</p>'}<div class=row style="margin-top:8px"><button onclick="bellRead()">Tout marquer comme lu</button></div>`;document.body.appendChild(p)};
window.bellGo=function(a,id){if(id){const l=aLoad();const x=l.find(y=>y.id===id);if(x){x.r=1;aSave(l)}}const p=document.getElementById('gBellPanel');if(p)p.remove();try{(ACTS[a]||ACTS.contact)()}catch(e){}};
window.bellRead=function(){aSave(aLoad().map(a=>({...a,r:1})));const p=document.getElementById('gBellPanel');if(p)p.remove();window.bellOpen()};
const base=document.title;let lastN=0,welcomed='';
const tick=()=>{try{
 if(me&&me.mustChange)supPwBox();
 if(me&&me.role!=='admin'&&me.eglise&&churchOff(me.eglise)){alert('Cette église a été désactivée par l’administrateur.');return window.out&&out()}
 const S=asg();if(S&&me&&localStorage.getItem('adm_egl')&&!S.has(N(localStorage.getItem('adm_egl')))){const f=me.egAssigned[0];if(f&&window.setAdmEgl)setAdmEgl(f)}
 const w=who(),b=bellEl();if(!w){b.style.display='none';document.title=base;return}
 const n=total();b.style.display='block';b.innerHTML='🔔'+(n?`<span style="position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#d32f2f;color:#fff;font-size:12px;line-height:20px;text-align:center;padding:0 4px">${n>99?'99+':n}</span>`:'');
 document.title=(n?'('+n+') ':'')+base;
 if(n>lastN){try{navigator.vibrate&&navigator.vibrate(150)}catch(e){}if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){try{new Notification('GEGISS',{body:'Vous avez '+n+' notification(s) non lue(s).'})}catch(e){}}}
 lastN=n;
 if(welcomed!==w&&me){welcomed=w;if(n&&typeof _toast==='function')_toast('🔔','Vous avez '+n+' notification(s) non lue(s)','Touchez la cloche 🔔 pour les consulter',()=>window.bellOpen())}
}catch(e){}};
setInterval(tick,2000);setTimeout(tick,800);
}catch(e){console.error('Extensions V1.4 :',e)}
})();
