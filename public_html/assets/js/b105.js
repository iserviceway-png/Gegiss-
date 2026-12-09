
/* Superadmin : supprimer un utilisateur ou un administrateur, restaurer un compte ou ses droits (tout est contrôlé par le serveur) */
(function(){'use strict';
const srv=()=>{try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi&&typeof me!=='undefined'&&!!me&&!!me.sup}catch(e){return false}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const low=s=>String(s||'').toLowerCase();let L=[],D=[],busy=false;
const same=(u,s)=>low(u.login)===low(s.login)||(s.legacy_id&&s.legacy_id==='local:'+String(u.id).replace(/[^A-Za-z0-9_.-]/g,''));
function localOut(s){try{db.trash=db.trash||[];for(let i=(db.users||[]).length-1;i>=0;i--){const u=db.users[i];if(u&&u.id!==me.id&&same(u,s))db.trash.push({c:'users',r:db.users.splice(i,1)[0],t:new Date().toLocaleString('fr-FR')})}save()}catch(e){console.warn('compte local',e)}}
function localBack(login){try{const i=(db.trash||[]).findIndex(x=>x&&x.c==='users'&&x.r&&low(x.r.login)===low(login));if(i>=0&&!db.users.some(u=>low(u.login)===low(login))){const u=db.trash.splice(i,1)[0].r;u.blocked=false;db.users.push(u);save()}}catch(e){console.warn('compte local',e)}}
async function fill(force){const b=document.getElementById('gcptBox');if(!b||busy||(b.dataset.ok&&!force))return;busy=true;
 try{const [A,B]=await Promise.all([GS.srvApi('users','list'),GS.srvApi('users','supprimes')]);L=(A.users||[]).filter(x=>!x.super);D=B.supprimes||[];b.dataset.ok=1;draw(b)}
 catch(e){b.dataset.ok=1;b.innerHTML='<p class=err>'+E(e.message||e)+'</p>'}finally{busy=false}}
function draw(b){const q=low(b.dataset.q||'');const f=x=>!q||low(x.nom+' '+x.login+' '+x.role).includes(q);
 b.innerHTML='<input id=gcptQ placeholder="🔎 Chercher un nom ou un identifiant" value="'+E(b.dataset.q||'')+'"><div class=tw><table><tr><th>Nom</th><th>Identifiant</th><th>Rôle</th><th>État</th><th>Actions</th></tr>'+
 L.filter(f).map(u=>'<tr><td>'+E(u.nom)+'</td><td>'+E(u.login)+'</td><td>'+E(u.role==='admin'?'Administrateur':u.role)+'</td><td>'+(u.actif?'actif':'<b>désactivé</b>')+'</td><td><button type=button data-g="prec" data-i="'+u.id+'">↩ Droits précédents</button> '+(u.role==='admin'?'':'<button type=button data-g="role" data-i="'+u.id+'">♻ Droits du rôle</button> ')+'<button type=button data-g="del" data-i="'+u.id+'" style="color:#b3372f">🗑 Supprimer</button></td></tr>').join('')+'</table></div>'+
 '<h4>Comptes supprimés ('+D.length+')</h4>'+(D.length?'<div class=tw><table><tr><th>Nom</th><th>Identifiant</th><th>Rôle</th><th></th></tr>'+D.map(u=>'<tr><td>'+E(u.nom)+'</td><td>'+E(u.login)+'</td><td>'+E(u.role)+'</td><td><button type=button data-g="back" data-i="'+u.id+'">✅ Restaurer</button></td></tr>').join('')+'</table></div>':'<p class=mut>Aucun.</p>')+'<p id=gcptM class=mut>'+E(b.dataset.msg||'')+'</p>';
 const i=b.querySelector('#gcptQ');i.oninput=()=>{b.dataset.q=i.value;const p=i.selectionStart;draw(b);const n=b.querySelector('#gcptQ');n.focus();n.setSelectionRange(p,p)};
 b.querySelectorAll('button[data-g]').forEach(x=>x.onclick=()=>act(b,x.dataset.g,+x.dataset.i,x))}
async function act(b,g,id,btn){const u=(g==='back'?D:L).find(x=>x.id===id);if(!u)return;
 const Q={del:'Supprimer le compte de « '+u.nom+' » ('+u.login+') ?\n\nIl sera déconnecté et ne pourra plus se connecter. Ses saisies et l’historique sont conservés. Vous pourrez le restaurer.',back:'Restaurer le compte « '+u.login+' » ?',prec:'Rendre à « '+u.nom+' » les droits qu’il avait avant le dernier changement ?',role:'Remettre « '+u.nom+' » aux droits normaux de son rôle ? Les droits ajoutés à la main sont retirés.'};
 if(!confirm(Q[g]))return;btn.disabled=true;
 try{if(g==='del'){await GS.srvApi('users','delete',{id});localOut(u);b.dataset.msg='✅ Compte « '+u.login+' » supprimé.'}
  else if(g==='back'){await GS.srvApi('users','restore',{id});localBack(u.login);b.dataset.msg='✅ Compte « '+u.login+' » restauré (même mot de passe).'}
  else{await GS.srvApi('users','restore_rights',{id,mode:g==='role'?'role':'precedent'});b.dataset.msg='✅ Droits de « '+u.login+' » restaurés. La personne doit se reconnecter.'}}
 catch(e){b.dataset.msg='⚠ '+(e.message||e)}await fill(true)}
const card=()=>'<div class=card id=gcptCard><h3>🧑‍💼 Comptes : supprimer et restaurer (Superadmin)</h3><p class=mut>Utilisateurs et administrateurs enregistrés sur le serveur.</p><div id=gcptBox><p class=mut>Chargement…</p></div></div>';
['superadmin','users'].forEach(k=>{const o=V[k];if(typeof o!=='function')return;V[k]=function(){const h=o.apply(this,arguments);return typeof h==='string'&&srv()?h+card():h}});
setInterval(()=>{try{if(srv())fill()}catch(e){}},800);
/* bouton « supprimer » de la liste habituelle : pour le Superadmin, le compte est aussi retiré du serveur */
const d0=window.del;if(typeof d0==='function')window.del=async function(c,id){const u=c==='users'&&srv()?(db.users||[]).find(x=>x.id===id):null,copy=u&&{id:u.id,login:u.login};const r=await d0.apply(this,arguments);
 try{if(copy&&!db.users.some(x=>x.id===id)){const A=await GS.srvApi('users','list');const s=(A.users||[]).find(x=>!x.super&&same(copy,x));if(s)await GS.srvApi('users','delete',{id:s.id});fill(true)}}catch(e){alert('⚠ Compte retiré de cet appareil, mais le serveur a répondu : '+(e.message||e))}return r};
})();
