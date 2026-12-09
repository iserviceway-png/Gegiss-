
/* Espace « Gérer mes églises » (Administrateur / Superadmin), droits des administrateurs, demandes de nouvelle église. Tout est contrôlé par le serveur. */
(function(){'use strict';
const srv=()=>{try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi}catch(e){return false}};
const who=()=>{try{return typeof me!=='undefined'&&me&&sessionStorage.getItem('egl_utok')?me:null}catch(e){return null}};
const boss=()=>{const u=who();return u&&(u.sup||u.role==='admin_limite')?u:null};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const low=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const lab=m=>{try{const x=MODS.find(a=>a[0]===m);return x?x[1]:m}catch(e){return m}};
const heure=s=>{if(!s)return '—';const t=String(s).replace(' ','T');const d=new Date(/[zZ]|[+-]\d\d(:?\d\d)?$/.test(t)?t.replace(/([+-]\d\d)$/,'$1:00'):t+'Z');return isNaN(d)?E(s):d.toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
const RL={admin:'Administrateur',pasteur:'Pasteur',secretaire:'Secrétaire',tresorier:'Trésorier',ancien:'Ancien',ancien_sup:'Premier ancien',diacre:'Diacre',diaconesse:'Diaconesse',departement:'Département'};
const ROLE=r=>{try{const x=(db.roles||[]).find(a=>a.key===r);if(x&&x.label)return x.label}catch(e){}return RL[r]||String(r||'').replace(/_/g,' ')};
const SUR={users:'Comptes',members:'Membres',churches:'Églises',app_records:'Données',app_global_records:'Demandes',finance_entries:'Finance',finance_transfers:'Trésorerie',visitors:'Visiteurs',baptisms:'Baptêmes',user_module_rights:'Droits',user_churches:'Églises confiées'};
const ACT={donnees_created:'a ajouté une fiche',donnees_save:'a modifié une fiche',donnees_import:'a enregistré des fiches',user_activated:'a activé un compte',user_deactivated:'a désactivé un compte',member_activated:'a activé un membre',member_deactivated:'a désactivé un membre',church_activated:'a activé une église',church_deactivated:'a désactivé une église',church_created:'a créé une église',user_created:'a créé un compte',user_updated:'a modifié un compte',rights_set:'a modifié des droits',insert:'a ajouté',update:'a modifié',delete:'a supprimé',login:'s’est connecté',church_request_approuvee:'a approuvé une nouvelle église',church_request_refusee:'a refusé une demande d’église',user_churches_set:'a attribué des églises',tresorerie_import:'a enregistré en trésorerie',finances_import:'a enregistré en finance',donnees_delete:'a supprimé une fiche',password_reset:'a réinitialisé un mot de passe',sessions_revoked:'a déconnecté un compte',user_deleted:'a supprimé un compte',user_restored:'a restauré un compte',rights_restored:'a restauré des droits'};
const API=(a,b,q)=>GS.srvApi('gestion',a,b,q);

{const st=document.createElement('style');st.textContent='#geglBox{bottom:132px!important}';document.head.appendChild(st)}
/* ───────── panneau ───────── */
let D=null,tab='connectes',q='',timer=null,pending=0,msg='';
function bouton(){const u=srv()&&boss();let b=document.getElementById('ggeBtn');
 if(!u){if(b)b.remove();const p=document.getElementById('ggePan');if(p)fermer();D=null;return}
 if(!b){b=document.createElement('button');b.id='ggeBtn';b.type='button';b.style.cssText='position:fixed;right:10px;bottom:204px;z-index:90001;background:#0b5ed7;color:#fff;border:0;border-radius:22px;padding:10px 16px;box-shadow:0 3px 12px #0006;font-size:14px;font-weight:700;cursor:pointer';b.onclick=ouvrir;document.body.appendChild(b)}
 const t=(u.sup?'⛪ Églises et demandes':'⛪ Gérer mes églises')+(pending?' ('+pending+' demande'+(pending>1?'s':'')+')':'');if(b.textContent!==t)b.textContent=t}
async function charger(){try{D=await API('apercu',undefined,q?'q='+encodeURIComponent(q):'');pending=(D.demandes||[]).filter(x=>x.statut==='attente').length;return true}catch(e){msg='⚠ '+(e.message||e);return false}}
function fermer(){clearInterval(timer);timer=null;const p=document.getElementById('ggePan');if(p)p.remove()}
async function ouvrir(){fermer();msg='';const p=document.createElement('div');p.id='ggePan';p.style.cssText='position:fixed;inset:0;background:#0008;z-index:2147482000;display:flex;align-items:flex-start;justify-content:center;padding:10px;overflow:auto';
 p.innerHTML='<div class=card style="max-width:1000px;width:100%;text-align:left;margin:0"><div class=row><h2 style="margin:0">⛪ Gérer mes églises</h2><button type=button id=ggeX>✖ Fermer</button></div><div id=ggeTabs style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0"></div><p id=ggeMsg></p><div id=ggeSearch hidden><input id=ggeQ placeholder="🔎 Chercher un nom"></div><div id=ggeBody><p class=mut>Chargement…</p></div></div>';
 document.body.appendChild(p);p.querySelector('#ggeX').onclick=fermer;
 let tq=null;p.querySelector('#ggeQ').oninput=function(){const v=this.value;clearTimeout(tq);if(tab==='membres')tq=setTimeout(async()=>{q=v.trim();await charger();dessiner()},400);else dessiner()};
 await charger();dessiner();timer=setInterval(async()=>{if(!boss())return fermer();if(await charger())dessiner()},10000)}
const btn=(g,id,on,bloque,droit)=>bloque?'<small class=mut>Désactivé par le Superadmin</small>':!droit?'<small class=mut>Droit non accordé</small>':'<button type=button data-g="'+g+'" data-i="'+E(id)+'" data-v="'+(on?0:1)+'">'+(on?'⛔ Désactiver':'✅ Activer')+'</button>';
const table=(h,L)=>L.length?'<div class=tw><table><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+L.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table></div>':'<p class=mut>Aucun élément.</p>';
const etat=a=>a?'<span style="color:#137333">● actif</span>':'<b style="color:#b00020">● désactivé</b>';
function dessiner(){const p=document.getElementById('ggePan');if(!p||!D)return;const m=D.droits||{};
 const T=[['connectes','🟢 Connectés ('+D.connectes.length+')'],['activites','📜 Activités'],['eglises','⛪ Églises ('+D.eglises.length+')'],['utilisateurs','👥 Utilisateurs ('+D.utilisateurs.length+')'],['membres','🪪 Membres'],['demandes','📨 Nouvelles églises'+(pending?' ('+pending+')':'')]];
 p.querySelector('#ggeTabs').innerHTML=T.map(t=>'<button type=button data-t="'+t[0]+'"'+(t[0]===tab?' class=pri':'')+'>'+t[1]+'</button>').join('');
 p.querySelector('#ggeMsg').innerHTML=(msg?E(msg):'')+(!D.super&&!D.modules_accordes?'<br><b>Aucun module ne vous est encore accordé :</b> demandez au Superadmin (carte « Droits des administrateurs »).':'');
 const s=p.querySelector('#ggeSearch');s.hidden=!(tab==='utilisateurs'||tab==='membres');const f=low(p.querySelector('#ggeQ').value);
 let h='';
 if(tab==='connectes')h='<p class=mut>Personnes de vos églises actives dans les 5 dernières minutes. Actualisation automatique.</p>'+table(['Nom','Rôle','Église','Écran ouvert','Vu à'],D.connectes.map(x=>[E(x.nom),E(ROLE(x.role)),E(x.eglise),E(x.ecran?lab(x.ecran):'—'),heure(x.vu)]));
 else if(tab==='activites')h='<p class=mut>Opérations des 7 derniers jours dans vos églises.</p>'+table(['Quand','Qui','Église','Opération','Sur'],D.activites.map(x=>[heure(x.quand),E(x.qui),E(x.eglise),E(ACT[x.action]||String(x.action).replace(/_/g,' ')),E(SUR[x.sur]||x.sur)+(x.sur==='app_records'&&x.ref?' · '+E(x.ref):'')]));
 else if(tab==='eglises')h=table(['Église','Ville','Connectés','État',''],D.eglises.map(x=>[E(x.nom),E(x.ville||'—'),x.connectes,etat(x.actif),btn('eglise',x.id,x.actif,x.bloquee_superadmin,m.eglise)]));
 else if(tab==='utilisateurs')h=table(['Nom','Identifiant','Rôle','Église','Présence','État',''],D.utilisateurs.filter(x=>!f||low(x.nom+' '+x.login+' '+x.eglise).includes(f)).map(x=>[E(x.nom),E(x.login),E(ROLE(x.role)),E(x.eglise),x.connecte?'🟢 en ligne':heure(x.derniere_connexion),etat(x.actif),x.protege?'<small class=mut>—</small>':btn('utilisateur',x.id,x.actif,x.bloque_superadmin,m.utilisateur)]));
 else if(tab==='membres')h='<p class=mut>60 résultats au maximum : précisez le nom.</p>'+table(['Membre','Église','Compte membre',''],D.membres.map(x=>[E(x.nom),E(x.eglise),etat(x.actif),btn('membre',x.id,x.actif,x.bloque_superadmin,m.membre)]));
 else h=!m.demandes?'<p class=mut>Le droit « Églises → Ajouter » ne vous est pas accordé : le Superadmin peut vous le donner.</p>':table(['Église demandée','Demandeur','Reçue','État',''],D.demandes.map(x=>['<b>'+E(x.nom)+'</b><br><small>'+E([x.adresse,x.ville,x.pays].filter(Boolean).join(', '))+'<br>'+E([x.telephone,x.email,x.pasteur_principal&&'Pasteur : '+x.pasteur_principal].filter(Boolean).join(' · '))+'</small>',E(x.contact_nom)+'<br><small>'+E([x.contact_fonction,x.contact_tel].filter(Boolean).join(' · '))+'</small>',heure(x.recue_le),x.statut==='attente'?'⏳ en attente':(x.statut==='approuvee'?'✅ approuvée':'✖ refusée')+'<br><small>'+E(x.decidee_par||'')+'</small>',x.statut==='attente'?'<button type=button class=pri data-g="approuver" data-i="'+E(x.id)+'">✅ Approuver et activer</button> <button type=button data-g="refuser" data-i="'+E(x.id)+'">✖ Refuser</button>':'']));
 const b=p.querySelector('#ggeBody');if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}
 p.querySelectorAll('button[data-t]').forEach(x=>x.onclick=()=>{tab=x.dataset.t;msg='';p.querySelector('#ggeQ').value='';if(q){q='';charger().then(dessiner)}dessiner()});
 b.querySelectorAll('button[data-g]').forEach(x=>x.onclick=()=>agir(x))}
async function agir(x){const g=x.dataset.g,id=x.dataset.i,on=x.dataset.v==='1';
 const nom=((g==='eglise'?D.eglises:g==='utilisateur'?D.utilisateurs:g==='membre'?D.membres:D.demandes).find(a=>String(a.id)===id)||{}).nom||'';
 const dem=g==='approuver'||g==='refuser';
 const Q=dem?(g==='approuver'?'Approuver la demande et activer l’église « '+nom+' » ?':'Refuser la demande « '+nom+' » ?'):(on?'Activer':'Désactiver')+' « '+nom+' » ?'+(!on&&g==='eglise'?'\n\nLes comptes de cette église seront déconnectés. Aucune donnée n’est supprimée.':'');
 if(!confirm(Q))return;x.disabled=true;
 try{if(dem)await API('decider',{a:'decider',id,decision:g});else await API(g,{a:g,id:+id,active:on});
  msg='✅ '+(dem?(g==='approuver'?'Église « '+nom+' » créée et activée.':'Demande refusée.'):'« '+nom+' » '+(on?'activé(e).':'désactivé(e).'));
  if((g==='approuver'||g==='eglise')&&window.__refreshRights)window.__refreshRights(true)}
 catch(e){msg='⚠ '+(e.message||e)}await charger();dessiner()}
setInterval(()=>{try{bouton()}catch(e){console.warn('gestion',e)}},1000);
setInterval(()=>{if(srv()&&boss()&&!timer)charger()},45000);
let first=null;setInterval(()=>{const u=srv()&&boss();if(u&&first!==u.login){first=u.login;charger()}if(!u)first=null},3000);

/* ───────── Superadmin : droits des administrateurs ───────── */
const SYS=['superadmin'];const AC=['view','add','edit','delete'],AL=['Voir','Ajouter','Modifier','Supprimer'];
const mods=()=>{try{return [...new Set(ALL)].filter(m=>!SYS.includes(m)&&/^[a-zA-Z0-9_]{1,40}$/.test(m))}catch(e){return []}};
let ADM=null,sel=0,mat={},busy=false,note='';
const copie=a=>{const o={};Object.keys(a||{}).forEach(m=>o[m]=Object.assign({},a[m]));return o};
async function remplir(force){const b=document.getElementById('gdaBox');if(!b||busy||(b.dataset.ok&&!force))return;busy=true;
 try{const r=await GS.srvApi('users','list');ADM=(r.users||[]).filter(x=>x.role==='admin'&&!x.super);if(!ADM.some(a=>a.id===sel))sel=ADM.length?ADM[0].id:0;const a=ADM.find(x=>x.id===sel);mat=copie(a&&a.droits_explicites);b.dataset.ok=1;peindre(b)}
 catch(e){b.dataset.ok=1;b.innerHTML='<p class=err>'+E(e.message||e)+'</p>'}finally{busy=false}}
function peindre(b){if(!ADM||!ADM.length){b.innerHTML='<p class=mut>Aucun compte Administrateur sur le serveur.</p>';return}
 const n=Object.keys(mat).filter(m=>mat[m].view).length;
 b.innerHTML='<label>Administrateur</label><select id=gdaSel>'+ADM.map(a=>'<option value="'+a.id+'"'+(a.id===sel?' selected':'')+'>'+E(a.nom)+' ('+E(a.login)+')</option>').join('')+'</select><p><b>'+n+'</b> module(s) visible(s) par cet administrateur.</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button type=button data-p="gest">⛪ Cocher : gestion de ses églises</button><button type=button data-p="tout">☑ Tout cocher</button><button type=button data-p="rien">☐ Tout décocher</button></div><div class=tw style="max-height:360px;overflow:auto;margin-top:8px"><table><tr><th>Module</th>'+AL.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+mods().map(m=>'<tr><td>'+E(lab(m))+'</td>'+AC.map(a=>'<td><input type=checkbox data-m="'+m+'" data-a="'+a+'"'+(mat[m]&&mat[m][a]?' checked':'')+'></td>').join('')+'</tr>').join('')+'</table></div><p><button type=button class=pri id=gdaOk>💾 Enregistrer les droits</button> <span id=gdaN>'+E(note)+'</span></p>';
 b.querySelector('#gdaSel').onchange=function(){sel=+this.value;note='';mat=copie((ADM.find(x=>x.id===sel)||{}).droits_explicites);peindre(b)};
 b.querySelectorAll('input[data-m]').forEach(c=>c.onchange=()=>{const r=mat[c.dataset.m]=mat[c.dataset.m]||{};r[c.dataset.a]=c.checked;if(c.checked&&c.dataset.a!=='view'&&!r.view){r.view=true;peindre(b)}});
 b.querySelectorAll('button[data-p]').forEach(x=>x.onclick=()=>{const p=x.dataset.p;if(p==='rien')mat={};else if(p==='tout')mods().forEach(m=>mat[m]={view:true,add:true,edit:true,delete:true});else{mat.accueil=Object.assign({},mat.accueil,{view:true});mat.eglises={view:true,add:true,edit:true,delete:false};mat.users={view:true,add:true,edit:true,delete:false};mat.membres={view:true,add:true,edit:true,delete:false}}note='Cochez puis cliquez « Enregistrer ».';peindre(b)});
 b.querySelector('#gdaOk').onclick=async function(){this.disabled=true;const R={};Object.keys(mat).forEach(m=>{if(AC.some(a=>mat[m][a]))R[m]=Object.assign({},mat[m])});
  try{await GS.srvApi('users','set_rights',{id:sel,rights:R});note='✅ Droits enregistrés. L’administrateur les reçoit à sa prochaine connexion (ou dans la minute).';await remplir(true)}catch(e){note='⚠ '+(e.message||e);peindre(b)}}}
const carte=()=>'<div class=card id=gdaCard><h3>🔑 Droits des administrateurs (serveur)</h3><p class=mut>Un administrateur ne voit que les modules cochés ici, et seulement pour les églises qui lui sont confiées.</p><div id=gdaBox><p class=mut>Chargement…</p></div></div>';
['superadmin','users'].forEach(k=>{const o=V[k];if(typeof o!=='function')return;V[k]=function(){const h=o.apply(this,arguments);return typeof h==='string'&&srv()&&me&&me.sup?carte()+h:h}});
setInterval(()=>{try{if(srv()&&who()&&me.sup)remplir()}catch(e){}},800);

/* ───────── demande de nouvelle église (sans compte) ───────── */
function cfg(){let o={};try{o=JSON.parse(localStorage.getItem('egl_api')||'{}')}catch(e){}let base=String(o.base||(window.GEGISS_CFG||{}).apiBase||'').trim();if(!base&&/^https?:/.test(location.protocol))base=new URL('api/',location.href).href;return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
async function envoyer(d){const c=cfg();if(!c.base)throw new Error('Serveur non configuré sur cet appareil.');let r;try{r=await fetch(c.base+'gestion.php?a=demande',{method:'POST',headers:{'Authorization':'Bearer '+c.token,'Content-Type':'application/json'},body:JSON.stringify(d)})}catch(e){throw new Error('Serveur injoignable.')}let j={};try{j=await r.json()}catch(e){}if(r.status===401)throw new Error('Cet appareil n’est pas relié au serveur : demandez à l’administrateur de le configurer.');if(r.status>=300)throw new Error(j.error||('Erreur '+r.status));return j}
const CH=[['nom','Nom de l’église *'],['adresse','Adresse *'],['ville','Ville'],['pays','Pays'],['telephone','Téléphone de l’église'],['email','E-mail de l’église'],['pasteur_principal','Pasteur principal'],['contact_nom','Votre nom complet *'],['contact_fonction','Votre fonction'],['contact_tel','Votre téléphone']];
window.ggeDemande=function(){const old=document.getElementById('ggeDem');if(old)old.remove();const d=document.createElement('div');d.id='ggeDem';d.style.cssText='position:fixed;inset:0;background:#0008;z-index:2147482500;display:flex;align-items:flex-start;justify-content:center;padding:10px;overflow:auto';
 d.innerHTML='<div class=card style="max-width:520px;width:100%;text-align:left;margin:0"><h3>⛪ Demander la création d’une nouvelle église</h3><p class=mut>L’administrateur examinera votre demande, puis activera l’église.</p>'+CH.map(c=>'<label>'+c[1]+'</label><input data-k="'+c[0]+'">').join('')+'<p id=ggeDm></p><p><button type=button class=pri id=ggeDs>Envoyer la demande</button> <button type=button id=ggeDx>Fermer</button></p></div>';
 document.body.appendChild(d);d.querySelector('#ggeDx').onclick=()=>d.remove();
 d.querySelector('#ggeDs').onclick=async function(){const o={};d.querySelectorAll('input[data-k]').forEach(i=>o[i.dataset.k]=i.value.trim());const m=d.querySelector('#ggeDm');if(!o.nom||!o.adresse||!o.contact_nom){m.textContent='Remplissez les champs marqués *.';return}this.disabled=true;m.textContent='Envoi…';
  try{const r=await envoyer(o);m.textContent=r.deja?'ℹ️ Une demande pour cette église est déjà en attente.':'✅ Demande envoyée. L’administrateur va l’examiner.'}catch(e){m.textContent='⚠ '+(e.message||e);this.disabled=false}}};
setInterval(()=>{try{if(!srv()||who()||document.getElementById('ggeLk'))return;const le=document.getElementById('le'),lg=document.getElementById('lg');if(!le||!lg)return;const p=document.createElement('p');p.innerHTML='<button type=button id=ggeLk onclick="ggeDemande()">⛪ Demander la création d’une nouvelle église</button>';le.parentNode.insertBefore(p,le)}catch(e){}},700);
})();
