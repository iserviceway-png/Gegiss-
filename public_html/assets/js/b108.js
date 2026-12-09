
/* ================= MAJ 02/12-H : espaces Chorale (bouton du milieu) et École du Sabbat (bouton Apple) + gestion des codes par le superadmin + messagerie ================= */
(function(){'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
function cfg(){let o={};try{o=JSON.parse(localStorage.getItem('egl_api')||'{}')}catch(e){}const G=window.GEGISS_CFG||{};let base=String(o.base||G.apiBase||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base?base.replace(/\/?$/,'/'):'',token:String(o.token||'')}}
async function api(a,o){o=o||{};const c=cfg();if(!c.base)return{s:0,j:{error:'Serveur non configuré.'}};
  const h={'Authorization':'Bearer '+c.token};if(o.tok)h['X-Space-Token']=o.tok;
  const q={method:o.body?'POST':'GET',headers:h};if(o.body){h['Content-Type']='application/json';q.body=JSON.stringify(o.body)}
  try{const r=await fetch(c.base+'espaces.php?a='+a+(o.qs?'&'+o.qs:''),q);let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}}catch(e){return{s:0,j:{error:'Serveur injoignable. Vérifiez que le serveur GEGISS est démarré.'}}}}
const er=(r,d)=>(r.j&&(r.j.error||r.j.err))||d;
if(!$('pxspCss')){const st=document.createElement('style');st.id='pxspCss';st.textContent=`#pxsp{position:fixed;inset:0;z-index:2147483000;background:rgba(10,24,38,.72);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 12px;font-family:inherit}
#pxsp .pxs-c{position:relative;background:#fff;color:#12324a;border-radius:16px;max-width:760px;width:100%;padding:22px 20px 20px;box-shadow:0 20px 60px rgba(0,0,0,.4)}
#pxsp h2{margin:0 0 4px;font-size:20px}#pxsp .pxs-s{margin:0 0 14px;color:#5b6b78;font-size:14px}
#pxsp .pxs-x{position:absolute;top:8px;right:10px;border:0;background:none;font-size:28px;line-height:1;cursor:pointer;color:#5b6b78}
#pxsp label{display:block;font-weight:600;font-size:13px;margin:10px 0 4px}
#pxsp select,#pxsp input{width:100%;box-sizing:border-box;border:1px solid #c4cfd8;border-radius:10px;padding:11px 12px;font-size:15px;background:#fff;color:#12324a}
#pxsp button.pxs-b{margin-top:14px;width:100%;border:0;border-radius:10px;padding:12px;font-size:15px;font-weight:700;background:#12324a;color:#fff;cursor:pointer}
#pxsp button.pxs-b:disabled{opacity:.6}#pxsp .pxs-m{margin:10px 0 0;font-size:14px;color:#b3261e;min-height:18px}#pxsp .pxs-m.ok{color:#146c2e}
#pxsp .pxs-t{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}#pxsp .pxs-t button{border:1px solid #c4cfd8;background:#fff;color:#12324a;border-radius:18px;padding:7px 13px;font-weight:600;cursor:pointer}#pxsp .pxs-t button.on{background:#12324a;color:#fff}
#pxsp table{width:100%;border-collapse:collapse;font-size:14px}#pxsp th,#pxsp td{border-bottom:1px solid #e3e9ee;padding:7px 6px;text-align:left;vertical-align:top}#pxsp th{background:#f1f5f8}
#pxsp .pxs-k{display:inline-block;background:#eaf3fb;border-radius:12px;padding:3px 10px;font-size:13px;margin:2px 4px 2px 0}#pxsp .pxs-out{margin-top:12px;background:none;border:1px solid #c4cfd8;color:#12324a;width:auto;padding:9px 16px}
.pxe-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-items:end}.pxe-f select,.pxe-f input{width:100%;box-sizing:border-box;border:1px solid #c4cfd8;border-radius:8px;padding:9px}
.pxe-t{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}.pxe-t th,.pxe-t td{border-bottom:1px solid #e3e9ee;padding:6px;text-align:left}`;document.head.appendChild(st)}
let TOK=null;
function box(){let o=$('pxsp');if(!o){o=document.createElement('div');o.id='pxsp';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');document.body.appendChild(o)}return o}
function close(){TOK=null;const o=$('pxsp');if(o)o.remove()}
function shell(t,s,inner){const o=box();o.innerHTML='<div class="pxs-c"><button type="button" class="pxs-x" id="pxsX" aria-label="Fermer">×</button><h2>'+t+'</h2>'+(s?'<p class="pxs-s">'+s+'</p>':'')+inner+'</div>';$('pxsX').onclick=close;o.onkeydown=e=>{if(e.key==='Escape')close()};return o}
const setM=(t,ok)=>{const m=$('pxsM');if(m){m.textContent=t;m.className='pxs-m'+(ok?' ok':'')}};
async function open(kind){
  if(kind==='chorale')return openChorale();return openEcole()}
async function openChorale(){
  shell('🎧 Espace chorale','Choisissez votre chorale puis saisissez votre code PIN (Président, Trésorier ou Secrétaire de la chorale).','<p class="pxs-m" id="pxsM">Chargement des chorales…</p>');
  const r=await api('liste',{qs:'kind=chorale'});
  if(r.s!==200)return setM(er(r,'Impossible de charger les chorales.'));
  const it=r.j.items||[];if(!it.length)return setM('Aucune chorale n’est encore enregistrée sur le serveur.');
  shell('🎧 Espace chorale','Choisissez votre chorale puis saisissez votre code PIN (Président, Trésorier ou Secrétaire de la chorale).','<form id="pxsF" autocomplete="off"><label for="pxsA">Chorale</label><select id="pxsA">'+it.map(x=>'<option value="'+x.id+'">'+E(x.nom)+' — '+E(x.eglise)+'</option>').join('')+'</select><label for="pxsP">Code PIN</label><input id="pxsP" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Code PIN"><button class="pxs-b" type="submit">Se connecter à ma chorale</button><p class="pxs-m" id="pxsM" role="alert"></p></form>');
  $('pxsF').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;setM('Vérification…',1);
    const x=await api('login',{body:{kind:'chorale',ref_id:+$('pxsA').value,pin:$('pxsP').value}});b.disabled=false;
    if(x.s!==200)return setM(er(x,'Connexion refusée.'));TOK=x.j.token;show()};
  $('pxsP').focus()}
async function openEcole(){
  const T='📖 École du Sabbat — moniteurs et secrétaires';
  shell(T,'Choisissez votre église, votre identifiant et saisissez votre code.','<p class="pxs-m" id="pxsM">Chargement des églises…</p>');
  const r=await api('liste',{qs:'kind=ecole'});
  if(r.s!==200)return setM(er(r,'Impossible de charger les églises.'));
  const eg=r.j.eglises||[];if(!eg.length)return setM('Aucun accès École du Sabbat n’est encore enregistré par le superadmin.');
  shell(T,'Choisissez votre église, votre identifiant et saisissez votre code.','<form id="pxsF" autocomplete="off"><label for="pxsE">Nom de l’église</label><select id="pxsE">'+eg.map(x=>'<option value="'+x.id+'">'+E(x.nom)+'</option>').join('')+'</select><label for="pxsA">Nom identifiant</label><select id="pxsA"></select><label for="pxsP">Code</label><input id="pxsP" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Code"><button class="pxs-b" type="submit">Se connecter</button><p class="pxs-m" id="pxsM" role="alert"></p></form>');
  const load=async()=>{const a=$('pxsA');a.innerHTML='<option>Chargement…</option>';const x=await api('liste',{qs:'kind=ecole&church_id='+$('pxsE').value});
    if(x.s!==200){a.innerHTML='';return setM(er(x,'Identifiants indisponibles.'))}setM('');a.innerHTML=(x.j.items||[]).map(i=>'<option value="'+i.id+'">'+E(i.label)+'</option>').join('')};
  $('pxsE').onchange=load;load();
  $('pxsF').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;setM('Vérification…',1);
    const x=await api('login',{body:{kind:'ecole',acces_id:+$('pxsA').value,pin:$('pxsP').value}});b.disabled=false;
    if(x.s!==200)return setM(er(x,'Connexion refusée.'));TOK=x.j.token;show()};
  $('pxsP').focus()}
const fr=d=>{const m=String(d||'').match(/^(\d{4})-(\d\d)-(\d\d)/);return m?m[3]+'/'+m[2]+'/'+m[1]:E(d||'')};
const tb=(cols,rows)=>rows.length?'<div style="overflow:auto"><table><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table></div>':'<p class="pxs-s">Aucune donnée pour le moment.</p>';
const mny=(v,d)=>E((Math.round(v*100)/100).toLocaleString('fr-FR'))+' '+E(d||'');
const inp=(l,n,t,x)=>'<label>'+l+'</label><input name="'+n+'" type="'+(t||'text')+'" '+(x||'')+'>';
function formAdd(d){const today=new Date().toISOString().slice(0,10);let h='';
  if(d.kind==='chorale'){
    h+='<form data-f="pv" autocomplete="off"><h3 style="font-size:15px">Nouveau procès-verbal</h3>'+inp('Date','date','date','value="'+today+'"')+inp('Ordre du jour','ordre')+'<label>Délibérations</label><textarea name="delib" rows="3" style="width:100%;box-sizing:border-box;border:1px solid #c4cfd8;border-radius:10px;padding:10px"></textarea><label>Décisions</label><textarea name="decis" rows="3" style="width:100%;box-sizing:border-box;border:1px solid #c4cfd8;border-radius:10px;padding:10px"></textarea><button class="pxs-b" type="submit">Enregistrer le procès-verbal</button></form>';
    h+='<form data-f="choriste" autocomplete="off" style="margin-top:22px;border-top:1px solid #e3e9ee;padding-top:8px"><h3 style="font-size:15px">Nouveau choriste</h3>'+inp('Nom complet','nom','text','required')+'<label>Voix</label><select name="voix"><option>Soprano</option><option>Alto</option><option>Ténor</option><option>Basse</option></select><button class="pxs-b" type="submit">Ajouter le choriste</button></form>';
  }else{
    h+='<form data-f="rapport" autocomplete="off"><h3 style="font-size:15px">Nouveau rapport de ma classe</h3>'+inp('Date','date','date','value="'+today+'"')+inp('Nombre de présents','presents','number','min="0" max="999"')+'<label>Rapport</label><textarea name="note" rows="4" required style="width:100%;box-sizing:border-box;border:1px solid #c4cfd8;border-radius:10px;padding:10px"></textarea><button class="pxs-b" type="submit">Enregistrer le rapport</button></form>';
  }
  return h+'<p class="pxs-m" id="pxsM" role="alert"></p>'}
async function show(){
  const r=await api('data',{tok:TOK});
  if(r.s!==200){TOK=null;shell('Session terminée',E(er(r,'Reconnectez-vous.')),'<button class="pxs-b" type="button" id="pxsOk">Fermer</button>');$('pxsOk').onclick=close;return}
  const d=r.j,P={};
  if(d.kind==='chorale'){
    P.choristes=tb(['Nom','Voix','Statut'],(d.choristes||[]).map(x=>[E(x.nom),E(x.voix||''),E(x.statut||'')]));
    P.presences=tb(['Répétition','Présents','Total'],(d.presences||[]).map(x=>[fr(x.date),x.presents,x.total]));
    P.pv=(d.pv||[]).length?(d.pv||[]).map(x=>'<div style="border-bottom:1px solid #e3e9ee;padding:8px 0"><b>'+fr(x.date)+'</b> · '+E(x.auteur||'')+'<div style="white-space:pre-wrap;margin-top:4px">'+E(x.texte||'')+'</div></div>').join(''):'<p class="pxs-s">Aucun procès-verbal.</p>';
    P.finances=(d.solde||[]).map(x=>'<span class="pxs-k">Solde '+E(x.devise)+' : <b>'+mny(x.total,'')+'</b></span>').join('')+tb(['Date','Libellé','Montant'],(d.contributions||[]).map(x=>[fr(x.date),E(x.libelle||''),mny(x.montant,x.devise)]));
  }else{
    const c=d.classe||{};
    P.classe='<p>'+(c.date?'Date : <b>'+fr(c.date)+'</b> · ':'')+(c.usd!=null?'<span class="pxs-k">Cotisation de la classe : '+mny(c.usd,'USD')+'</span>':'')+(c.cdf!=null?'<span class="pxs-k">'+mny(c.cdf,'CDF')+'</span>':'')+'</p>'+(c.remarques?'<p style="white-space:pre-wrap">'+E(c.remarques)+'</p>':'')+'<h3 style="font-size:15px">Membres de la classe</h3>'+((d.membres||[]).length?'<ul style="columns:2;margin:0;padding-left:18px">'+d.membres.map(n=>'<li>'+E(n)+'</li>').join('')+'</ul>':'<p class="pxs-s">Aucun membre rattaché.</p>');
    P.rapports=(d.rapports||[]).length?d.rapports.map(x=>'<div style="border-bottom:1px solid #e3e9ee;padding:8px 0"><b>'+fr(x.date)+'</b><div style="font-size:13px;margin-top:4px">'+Object.keys(x.contenu||{}).filter(k=>typeof x.contenu[k]!=='object').map(k=>'<span class="pxs-k">'+E(k)+' : '+E(x.contenu[k])+'</span>').join('')+'</div></div>').join(''):'<p class="pxs-s">Aucun rapport.</p>';
  }
  const LBL0={choristes:'Choristes',presences:'Présences',pv:'Procès-verbaux',finances:'Finances',classe:'Ma classe',rapports:'Rapports'};
  const LBL=Object.assign({},LBL0);const tabs=(d.tabs||[]).slice();
  if((d.kind==='chorale'&&(d.role==='president'||d.role==='secretaire'))||d.kind==='ecole'){tabs.push('ajout');LBL.ajout='➕ Ajouter';P.ajout=formAdd(d)}
  shell((d.kind==='chorale'?'🎧 ':'📖 ')+E(d.nom),E(d.eglise)+' · <b>'+E(d.role_label)+'</b> — vous ne voyez que ce qui concerne '+(d.kind==='chorale'?'votre chorale':'votre classe')+'.','<div class="pxs-t" id="pxsT">'+tabs.map((t,i)=>'<button type="button" data-t="'+t+'" class="'+(i?'':'on')+'">'+LBL[t]+'</button>').join('')+'</div><div id="pxsB"></div><button class="pxs-b pxs-out" type="button" id="pxsLo">Se déconnecter</button>');
  const go=t=>{$('pxsB').innerHTML=P[t]||'';[...$('pxsT').children].forEach(b=>b.classList.toggle('on',b.dataset.t===t))};
  $('pxsT').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.t)};go(tabs[0]);
  $('pxsB').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');const body={type:f.dataset.f};new FormData(f).forEach((v,k)=>{body[k]=v});b.disabled=true;setM('Enregistrement…',1);
    const x=await api('add',{tok:TOK,body});b.disabled=false;if(x.s!==200)return setM(er(x,'Enregistrement refusé.'));f.reset();setM('✅ Enregistré. Le secrétariat le retrouvera dans l’application.',1)};$('pxsLo').onclick=close}
window.PXSP={open,close};

/* ── superadmin : codes des chorales / classes + messagerie ── */
const GSA=(f,a,b,q)=>GS.srvApi(f,a,b,q);
let AD=null;
async function cardEsp(){const c=$('pxEspCard');if(!c||c.dataset.ld==='1')return;c.dataset.ld='1';
  try{AD=await GSA('espaces','admin');draw(c)}catch(e){c.innerHTML='<h3>🎧 Accès Chorale et École du Sabbat</h3><p style="color:#b3261e">'+E((e&&e.message)||e)+'</p>'}}
function localMissing(){const out=[];window.__pxMiss=[];try{const sv=(AD.chorales||[]).map(x=>nz(x.eglise)+'|'+nz(x.nom));const L=[].concat(db.chor||[],(db.chorale&&db.chorale.list)||[]);const seen={};L.forEach(x=>{if(!x||!x.nom)return;const k=nz(x.egl||'')+'|'+nz(x.nom);if(seen[k])return;seen[k]=1;if(!sv.includes(k)){out.push(String(x.nom)+(x.egl?' ('+x.egl+')':''));window.__pxMiss.push(x)}})}catch(e){}return out}
function draw(c){const A=AD,gen=()=>String(Math.floor(100000+Math.random()*900000));
  c.innerHTML='<h3>🎧 Accès Chorale et École du Sabbat</h3><p style="color:#5b6b78;margin-top:0">Les codes sont enregistrés ici (chiffrés sur le serveur) : le Président, le Trésorier et le Secrétaire d’une chorale — ou le Moniteur et le Secrétaire d’une classe — se connectent depuis la page de connexion et ne voient que leur espace.</p>'
   +'<div class="pxe-f"><div><label>Type</label><select id="pxeK"><option value="chorale">Chorale</option><option value="ecole">Classe École du Sabbat</option></select></div><div><label>Chorale / classe</label><select id="pxeR"></select></div><div><label>Fonction</label><select id="pxeF"></select></div><div><label>Code (4 à 8 chiffres)</label><input id="pxeP" inputmode="numeric" maxlength="8" placeholder="ex. 482917"></div><div><label>E-mail du titulaire (facultatif)</label><input id="pxeE" type="email" placeholder="envoyer le code par e-mail"></div><div><button type="button" class="btn" id="pxeG">🎲 Générer</button> <button type="button" class="btn" id="pxeS">Enregistrer</button></div></div>'
   +'<div id="pxeL"></div>';
  const R={chorale:[['president','Président'],['tresorier','Trésorier'],['secretaire','Secrétaire']],ecole:[['moniteur','Moniteur'],['secretaire','Secrétaire']]};
  const fill=()=>{const k=$('pxeK').value;const L=k==='chorale'?A.chorales:A.classes;$('pxeR').innerHTML=L.length?L.map(x=>'<option value="'+x.id+'">'+E(x.nom)+' — '+E(x.eglise)+'</option>').join(''):'<option value="">(aucune sur le serveur)</option>';$('pxeF').innerHTML=R[k].map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('')};
  $('pxeK').onchange=fill;fill();$('pxeG').onclick=()=>{$('pxeP').value=gen()};
  $('pxeS').onclick=async()=>{const k=$('pxeK').value,ref=+$('pxeR').value,role=$('pxeF').value,pin=$('pxeP').value.trim();if(!ref)return alert('Aucune chorale ou classe sur le serveur pour ce type.');if(!/^\d{4,8}$/.test(pin))return alert('Le code doit comporter 4 à 8 chiffres.');
    try{await GSA('espaces','acces_set',{kind:k,ref_id:ref,role:role,pin:pin});let mm2='';const em=($('pxeE').value||'').trim();if(em){try{await GSA('espaces','acces_mail',{kind:k,ref_id:ref,role:role,pin:pin,email:em});mm2='\n\n✉️ Code envoyé par e-mail à '+em+'.'}catch(e2){mm2='\n\n⚠ E-mail non envoyé : '+((e2&&e2.message)||e2)}}
    alert('✅ Code enregistré : '+pin+'\n\nNotez-le et transmettez-le à la personne concernée. Il ne sera plus affichable (il est chiffré sur le serveur).'+mm2);try{LOG('Accès '+(k==='chorale'?'chorale':'École du Sabbat')+' : code enregistré par le superadmin',role,'Sécurité')}catch(e){}c.dataset.ld='';cardEsp()}catch(e){alert('⚠ '+((e&&e.message)||e))}};
  const mm=localMissing();
  $('pxeL').innerHTML=(mm.length?'<p style="margin:10px 0;color:#8a5a00;background:#fff6e0;border-radius:8px;padding:8px">⚠ Chorale(s) présente(s) dans l’application mais pas encore enregistrée(s) sur le serveur : <b>'+mm.map(E).join(', ')+'</b>. <button type="button" class="btn" id="pxeUp">⬆ Envoyer au serveur</button></p>':'')
   +(A.acces.length?'<table class="pxe-t"><tr><th>Type</th><th>Église</th><th>Chorale / classe</th><th>Fonction</th><th>État</th><th>Dernière connexion</th><th></th></tr>'+A.acces.map(a=>'<tr><td>'+(a.kind==='chorale'?'Chorale':'École du Sabbat')+'</td><td>'+E(a.eglise)+'</td><td>'+E(a.ref_name)+'</td><td>'+E(a.role_label)+'</td><td>'+(a.actif?'Actif':'Désactivé')+'</td><td>'+(a.dernier?E(String(a.dernier).slice(0,16).replace('T',' ')):'—')+'</td><td><button type="button" class="btn" data-pxa="'+a.id+'" data-op="'+(a.actif?'off':'on')+'">'+(a.actif?'Désactiver':'Activer')+'</button> <button type="button" class="btn" data-pxa="'+a.id+'" data-op="del">Supprimer</button></td></tr>').join('')+'</table>':'<p style="color:#5b6b78">Aucun code enregistré pour le moment.</p>');
  const up=$('pxeUp');if(up)up.onclick=async()=>{up.disabled=true;up.textContent='Envoi…';try{(window.__pxMiss||[]).forEach(x=>{x.ts=Date.now()});try{save()}catch(e){}try{if(window.__srv&&window.__srv.flushNow)await window.__srv.flushNow()}catch(e){}await new Promise(r=>setTimeout(r,2500));c.dataset.ld='';cardEsp()}catch(e){alert('⚠ '+((e&&e.message)||e));up.disabled=false}};
  $('pxeL').onclick=async e=>{const b=e.target.closest('[data-pxa]');if(!b)return;const id=+b.dataset.pxa,op=b.dataset.op;
    try{if(op==='del'){if(!confirm('Supprimer ce code d’accès ? La personne ne pourra plus se connecter.'))return;await GSA('espaces','acces_del',{id})}else await GSA('espaces','acces_actif',{id,actif:op==='on'});c.dataset.ld='';cardEsp()}catch(x){alert('⚠ '+((x&&x.message)||x))}}}
async function cardMail(){const c=$('pxMailCard');if(!c||c.dataset.ld==='1')return;c.dataset.ld='1';
  try{const r=await GSA('espaces','mail_etat');
   c.innerHTML='<h3>✉️ Messagerie (codes de réinitialisation, reçus)</h3>'+(r.configure?'<p>✅ Messagerie reliée : <b>'+E(r.transport==='smtp'?'SMTP '+(r.smtp_hote||'')+':'+(r.smtp_port||''):r.transport)+'</b> · expéditeur <b>'+E(r.from||'')+'</b>.</p>':'<p style="color:#b3261e">⚠ Messagerie non reliée : aucun e-mail réel ne peut partir. Lancez <b>CONFIGURER_MESSAGERIE.bat</b> (dans le dossier GEGISS) et renseignez votre serveur SMTP (Gmail, Outlook, hébergeur…).</p>')
    +'<div class="pxe-f"><div><label>Envoyer un e-mail de test à</label><input id="pxmT" type="email" placeholder="votre@email.com"></div><div><button type="button" class="btn" id="pxmB">Envoyer le test</button></div></div><p id="pxmM" style="min-height:18px"></p>';
   $('pxmB').onclick=async()=>{const m=$('pxmM');m.style.color='#5b6b78';m.textContent='Envoi…';try{await GSA('espaces','mail_test',{to:$('pxmT').value.trim()});m.style.color='#146c2e';m.textContent='✅ E-mail de test envoyé : vérifiez la boîte de réception (et les courriers indésirables).'}catch(e){m.style.color='#b3261e';m.textContent='⚠ '+((e&&e.message)||e)}}
  }catch(e){c.innerHTML='<h3>✉️ Messagerie</h3><p style="color:#b3261e">'+E((e&&e.message)||e)+'</p>'}}
const o=V.superadmin;if(typeof o==='function'&&!o.__esp){const w=function(){const h=o.apply(this,arguments);if(!(me&&me.sup))return h;return h+'<div class="card" id="pxEspCard" data-supt="droits"><h3>🎧 Accès Chorale et École du Sabbat</h3><p style="color:#5b6b78">Chargement…</p></div><div class="card" id="pxMailCard" data-supt="reglages"><h3>✉️ Messagerie</h3><p style="color:#5b6b78">Chargement…</p></div>'};
  Object.keys(o).forEach(k=>{try{w[k]=o[k]}catch(e){}});w.__esp=1;V.superadmin=w}
setInterval(()=>{try{if(document.getElementById('supBar')){cardEsp();cardMail()}}catch(e){}},700);
})();
