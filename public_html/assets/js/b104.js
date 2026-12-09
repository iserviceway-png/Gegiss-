
/* Administrateur de plusieurs églises : choix de l'église de travail ; superadmin : attribution des églises (enregistrée sur le serveur) */
(function(){'use strict';
const srv=()=>{try{return typeof window.__srvMode==='function'&&!!window.__srvMode()&&!!window.GS&&!!GS.srvApi}catch(e){return false}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const who=()=>{try{return typeof me!=='undefined'&&me&&sessionStorage.getItem('egl_utok')?me:null}catch(e){return null}};
setInterval(()=>{try{const u=who(),L=(u&&u.srvEglises)||[];let box=document.getElementById('geglBox');
 if(!srv()||!u||L.length<2){if(box)box.remove();return}
 const sig=u.login+'|'+u.eglise+'|'+L.join('|');if(box&&box.dataset.sig===sig)return;if(box)box.remove();
 box=document.createElement('div');box.id='geglBox';box.dataset.sig=sig;box.style.cssText='position:fixed;right:10px;bottom:64px;z-index:90000;background:#0f2a44;color:#fff;border-radius:10px;padding:6px 10px;box-shadow:0 3px 12px #0006;max-width:80vw;font-size:14px';
 box.innerHTML='⛪ Église : <select id=geglSel style="max-width:200px;padding:4px">'+L.map(n=>'<option'+(n===u.eglise?' selected':'')+'>'+E(n)+'</option>').join('')+'</select>';
 document.body.appendChild(box);
 box.querySelector('select').onchange=function(){const v=this.value;try{localStorage.setItem('egl_sel_'+String(u.login).toLowerCase(),v)}catch(e){}u.eglise=v;const r=(db.users||[]).find(x=>String(x.login||'').toLowerCase()===String(u.login).toLowerCase());if(r)r.eglise=v;try{save()}catch(e){}setTimeout(()=>location.reload(),400)}}catch(e){}},1500);
let busy=false;
let aT=0,aU='';
setInterval(()=>{if(!document.body||document.getElementById('gmaj'))return;const d=document.createElement('div');d.id='gmaj';d.textContent='MAJ 08/12-L';d.style.cssText='position:fixed;left:4px;bottom:2px;z-index:2147483600;pointer-events:none;font:10px sans-serif;background:#0f7a3c;color:#fff;border-radius:6px;padding:1px 6px;opacity:.85';document.body.appendChild(d)},1000);
async function annu(){try{if(!srv()||typeof me==='undefined'||!me||!window.__srv||!sessionStorage.getItem('egl_utok'))return;if(me.id===aU&&Date.now()-aT<60000)return;if(me.id!==aU)window.__annu=[];aU=me.id;aT=Date.now();
 const r=await __srv.req('users.php','a=annuaire');if(!(r.s===200&&r.j&&r.j.annuaire)){aT=Date.now()-50000;return}const mine=(typeof curEgl==='function'&&curEgl())||me.eglise||'';
 window.__annu=r.j.annuaire.map(a=>({id:a.local||('srv'+a.id),srvId:a.id,nom:a.nom,role:a.super?'admin':(a.role==='admin'?'admin_limite':a.role),sup:!!a.super,dept:a.service||'',eglise:a.super?mine:(a.eglise||''),perms:[],pw:'x',login:'',annu:1,blocked:false}));
 if(window.__gchat)__gchat.paint()}catch(e){}}
setInterval(annu,3000);
async function fill(){const b=document.getElementById('gchBox');if(!b||b.dataset.ok||busy)return;busy=true;
 try{const [U,C]=await Promise.all([GS.srvApi('users','list'),GS.srvApi('eglises','list')]);const ad=(U.users||[]).filter(x=>x.role==='admin'&&!x.super),ch=C.eglises||[];b.dataset.ok=1;
  b.innerHTML=ad.length?ad.map(a=>{const has=new Set((a.eglises_confiees||[]).concat(a.church_id?[a.church_id]:[]));return '<div data-adm="'+a.id+'" style="border-top:1px solid #d8e0ea;padding:8px 0"><b>'+E(a.nom)+'</b> <small class=mut>· '+E(a.login)+'</small><div class=perm>'+ch.map(c=>'<label class=ck><input type=checkbox value="'+c.id+'"'+(has.has(c.id)?' checked':'')+'> '+E(c.nom)+'</label>').join('')+'</div><button type=button class=pri onclick="gchSave('+a.id+',this)">💾 Enregistrer ses églises</button> <span class=mut></span></div>'}).join(''):'<p class=mut>Aucun compte Administrateur sur le serveur. Créez-le dans « Utilisateurs », puis revenez ici.</p>'}
 catch(e){b.dataset.ok=1;b.innerHTML='<p class=err>'+E(e.message||e)+'</p>'}finally{busy=false}}
window.gchSave=async function(id,btn){const d=btn.parentNode,msg=btn.nextElementSibling,ids=[...d.querySelectorAll('input:checked')].map(x=>+x.value);if(!ids.length)return alert('Choisissez au moins une église.');btn.disabled=true;msg.textContent='Enregistrement…';
 try{await GS.srvApi('users','set_churches',{id,church_ids:ids});msg.textContent='✅ '+ids.length+' église(s) enregistrée(s). L’administrateur doit se reconnecter.'}catch(e){msg.textContent='⚠ '+(e.message||e)}btn.disabled=false};
const card=()=>'<div class=card id=gchCard><h3>🏛️ Églises confiées aux administrateurs (serveur)</h3><p class=mut>Cochez une ou plusieurs églises pour chaque administrateur. Réservé au Superadmin.</p><div id=gchBox><p class=mut>Chargement…</p></div></div>';
['superadmin','users'].forEach(k=>{const o=V[k];if(typeof o!=='function')return;V[k]=function(){const h=o.apply(this,arguments);return typeof h==='string'&&srv()&&me&&me.sup?card()+h:h}});
setInterval(fill,800);
const s0=window.supSave;if(typeof s0==='function')window.supSave=function(){if(srv())return alert('Utilisez la carte « Églises confiées aux administrateurs (serveur) » en haut de cette page.');return s0.apply(this,arguments)};
})();
