
/* ===== Circuit officiel du courrier Fédération ↔ Union (écrans reliés à api/courrier.php) =====
   Tous les droits sont décidés par le serveur ; cette interface ne fait que présenter ce que le serveur autorise. */
(function(){
'use strict';
const LSA='egl_api',SST='egl_fedtok',TXT=s=>String(s==null?'':s);
const E=s=>(typeof esc==='function'?esc(TXT(s)):TXT(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const $q=id=>document.getElementById(id);
function cfg(){let o={};try{o=JSON.parse(localStorage.getItem(LSA)||'{}')}catch(e){}let base=String(o.base||'').trim();if(!base&&/^https?:/.test(location.protocol)){try{base=new URL('api/',location.href).href}catch(e){}}return{base:base.replace(/\/?$/,'/'),token:String(o.token||'')}}
function tok(){try{const o=JSON.parse(sessionStorage.getItem(SST)||'null');if(o&&o.exp>Date.now())return o}catch(e){}return null}
const uid=()=>'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const STAT={BROUILLON:'Brouillon',ENREGISTRE:'Enregistré',RECU:'Reçu et numéroté',TRANSMIS:'Transmis au responsable',EN_PREPARATION:'En préparation',A_VALIDER:'À valider',CORRECTION_DEMANDEE:'Amendement demandé',VALIDE:'Validé',PRET_A_ENVOYER:'Signé — prêt à expédier',ENVOYE:'Expédié','ACCUSÉ_RECEPTION':'Réception destinataire confirmée',ARCHIVE:'Archivé',QUARANTAINE:'En quarantaine'};
const ROLE={REC_ENTRANT:'Réceptionniste (entrées)',REC_SORTANT:'Réceptionniste (sorties)',PRESIDENT:'Président',SECRETAIRE:'Secrétaire',TRESORIER:'Trésorier',ASSISTANT:'Collaborateur',ARCHIVISTE:'Archiviste',SUPERADMIN:'Super Administrateur'};
const st=s=>STAT[s]||s||'—';
const dt=x=>{if(!x)return '—';const d=new Date(String(x).replace(' ','T')+(/[zZ+]/.test(String(x))?'':'Z'));return isNaN(d)?E(x):d.toLocaleString('fr-FR')};
let ME=null,D={},TAB='mine',CAT=null,BUSY=false;

async function api(path,body,extra){
 const c=cfg(),t=tok();if(!c.token||!t)throw new Error('Non connecté au serveur : cliquez sur « Connexion serveur ».');
 const h={'Authorization':'Bearer '+c.token,'X-Fed-Token':t.token};if(extra)Object.assign(h,extra);
 let opt={method:'GET',headers:h,credentials:'omit'};
 if(body){h['Content-Type']='application/json';opt={method:'POST',headers:h,body:JSON.stringify(body),credentials:'omit'}}
 const r=await fetch(c.base+'courrier.php'+(path?('?'+path):''),opt);let j={};try{j=await r.json()}catch(e){}
 if(r.status===401){try{sessionStorage.removeItem(SST)}catch(e){}}
 if(r.status===401||(r.status===403&&/Accès (suspendu|désactivé)/.test(j.error||''))){const msg=r.status===401?'Votre session n\'est plus valide (expirée, déconnectée ou révoquée par l\'administration). Reconnectez-vous.':(j.error||'Accès suspendu.');ME=null;setTimeout(()=>{const rt=$q('crcRoot');if(rt)frame('',msg)},0);throw new Error(msg)}
 if(!r.ok||j.ok===false)throw new Error(j.error||j.err||('Erreur serveur '+r.status));return j}
const post=(b,x)=>api('',b,x);

/* ---------- fenêtre principale ---------- */
function shell(){let r=$q('crcRoot');if(r)return r;r=document.createElement('div');r.id='crcRoot';r.setAttribute('role','dialog');r.setAttribute('aria-label','Circuit officiel du courrier');document.body.appendChild(r);css();return r}
function css(){if($q('crcCss'))return;const s=document.createElement('style');s.id='crcCss';s.textContent=`
#crcRoot{position:fixed;inset:0;z-index:9000;background:var(--bg,#f2f5f8);overflow:auto;-webkit-overflow-scrolling:touch}
#crcRoot .crc-top{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;background:linear-gradient(135deg,#12324f,#1d4f7a);color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.18)}
#crcRoot .crc-top h2{margin:0;font-size:17px;flex:1;min-width:180px;color:#fff}
#crcRoot .crc-top button{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:9px;padding:7px 11px;cursor:pointer;font:inherit;font-size:13px}
#crcRoot .crc-top button:hover{background:rgba(255,255,255,.26)}
#crcRoot .crc-w{max-width:1100px;margin:0 auto;padding:14px}
#crcRoot .crc-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
#crcRoot .crc-tabs button{border:1px solid var(--bd,#d5dde5);background:#fff;border-radius:999px;padding:7px 13px;cursor:pointer;font:inherit;font-size:13px;color:#1b3a5c}
#crcRoot .crc-tabs button.on{background:#1d4f7a;color:#fff;border-color:#1d4f7a}
#crcRoot .crc-card{background:#fff;border:1px solid var(--bd,#d5dde5);border-radius:14px;padding:14px;margin:0 0 12px;box-shadow:0 1px 3px rgba(20,40,60,.06)}
#crcRoot .crc-card h3{margin:0 0 8px;font-size:15px;color:#12324f}
#crcRoot .crc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
#crcRoot .crc-k{background:#f6f9fc;border:1px solid #e1e8ef;border-radius:10px;padding:9px}
#crcRoot .crc-k small{display:block;color:#5b6b7b}
#crcRoot .crc-pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;background:#e8f0f8;color:#1d4f7a;white-space:nowrap}
#crcRoot .crc-pill.late{background:#fde8e6;color:#a32818}#crcRoot .crc-pill.ok{background:#e6f5ea;color:#1c6b36}#crcRoot .crc-pill.warn{background:#fff3d9;color:#8a5a00}
#crcRoot .crc-act{display:flex;flex-wrap:wrap;gap:8px}
#crcRoot .crc-act button,#crcRoot .crc-bar button{border-radius:9px;padding:8px 12px;cursor:pointer;font:inherit;font-size:13px;border:1px solid #1d4f7a;background:#fff;color:#1d4f7a}
#crcRoot .crc-act button.pri,#crcRoot .crc-bar button.pri{background:#1d4f7a;color:#fff}
#crcRoot .crc-act button.ok{background:#1c7a43;color:#fff;border-color:#1c7a43}#crcRoot .crc-act button.ko{background:#b23a2a;color:#fff;border-color:#b23a2a}
#crcRoot .crc-act button:disabled{opacity:.55;cursor:wait}
#crcRoot .crc-tl{border-left:3px solid #c9d6e2;margin:0 0 0 6px;padding:0 0 0 12px}#crcRoot .crc-tl>div{margin:0 0 9px;font-size:13px}
#crcRoot table{width:100%}#crcRoot .tw{overflow-x:auto}
#crcRoot .crc-m{color:#5b6b7b;font-size:13px}#crcRoot .crc-err{color:#a32818;font-weight:600}
.crc-mod{position:fixed;inset:0;z-index:9100;background:rgba(10,25,40,.5);display:flex;align-items:center;justify-content:center;padding:12px}
.crc-mod>div{background:#fff;border-radius:14px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.3)}
.crc-mod label{display:block;margin:9px 0 3px;font-weight:600;font-size:13px}.crc-mod input,.crc-mod select,.crc-mod textarea{width:100%;box-sizing:border-box}
@media(max-width:600px){#crcRoot .crc-w{padding:10px}#crcRoot .crc-top h2{font-size:15px}}`;document.head.appendChild(s)}

function topbar(){const t=tok();return `<div class=crc-top><h2>🔐 Circuit officiel du courrier · Fédération ↔ Union</h2>
 <span id=crcWho class=crc-m style="color:#d7e6f4">${t&&ME?'🟢 Utilisateur connecté : <b>'+E(ME.compte.nom)+'</b> — '+E(ME.compte.fonction||ROLE[ME.compte.role]||ME.compte.role)+' — '+E(ME.compte.service||ME.compte.direction||ME.compte.structure)+' — '+E(ME.compte.statut||'Connecté'):t?'🟢 '+E(t.who||'connecté'):'🟠 non connecté'}</span>
 <button type=button id=crcDl>🤝 Délégations</button>
 <button type=button id=crcCx>🔌 Connexion serveur</button><button type=button id=crcRf>↻ Actualiser</button><button type=button id=crcCl>✕ Fermer</button></div>`}
function delegUI(){
 api('a=delegation_list').then(j=>{const m=document.createElement('div');m.className='crc-mod';const isDir=ME&&['PRESIDENT','SECRETAIRE','TRESORIER','SUPERADMIN'].includes(ME.compte.role);
  const rows=(j.delegations||[]).map(d=>{const act=!d.revoked_at&&new Date(String(d.expires_at).replace(' ','T')+'Z')>new Date();return `<tr><td>${E(d.secretaire)}</td><td>${E(d.permission)}</td><td>${E(dt(d.expires_at))}</td><td>${d.revoked_at?'révoquée':act?'active':'expirée'}</td><td>${isDir&&act?`<button type=button data-rv="${d.id}">Révoquer</button>`:''}</td></tr>`}).join('')||'<tr><td colspan=5>Aucune délégation.</td></tr>';
  m.innerHTML=`<div role=dialog aria-label="Délégations"><h3 style="margin:0 0 6px">🤝 Délégations explicites</h3><p class=crc-m>Un secrétaire de direction n’a jamais les pouvoirs de son directeur. Seule une délégation écrite, limitée dans le temps et révocable, lui ouvre un droit de décision. Chaque acte est journalisé avec le secrétaire réel, le directeur et la délégation utilisée.</p>
  <table class=crc-t style="width:100%"><thead><tr><th>Secrétaire</th><th>Droit</th><th>Expire</th><th>État</th><th></th></tr></thead><tbody>${rows}</tbody></table>
  ${isDir?`<h4>Nouvelle délégation</h4><label>N° de compte du secrétaire</label><input id=dgS type=number><label>Droit</label><select id=dgP>${(j.delegables||[]).map(x=>`<option>${E(x)}</option>`).join('')}</select><label>Durée (jours, 90 max)</label><input id=dgJ type=number value=7 min=1 max=90><label>Motif</label><input id=dgM><p><button type=button class=pri id=dgGo>Accorder</button></p>`:''}
  <p id=dgE class=crc-err></p><p><button type=button id=dgX>Fermer</button></p></div>`;document.body.appendChild(m);
  m.querySelector('#dgX').onclick=()=>m.remove();
  m.querySelectorAll('[data-rv]').forEach(b=>b.onclick=async()=>{try{await post({a:'delegation_revoke',id:+b.dataset.rv});m.remove();delegUI()}catch(e){m.querySelector('#dgE').textContent=e.message}});
  const g=m.querySelector('#dgGo');if(g)g.onclick=async()=>{try{await post({a:'delegation_grant',secretary_id:+m.querySelector('#dgS').value,permission:m.querySelector('#dgP').value,jours:+m.querySelector('#dgJ').value,motif:m.querySelector('#dgM').value});m.remove();delegUI()}catch(e){m.querySelector('#dgE').textContent=e.message}};
 }).catch(e=>alert(e.message))}
function bindTop(){const dl=$q('crcDl');if(dl)dl.onclick=delegUI;const a=$q('crcCx');if(a)a.onclick=()=>{try{window.fedRap.srvUI()}catch(e){alert('Connexion serveur indisponible.')}};
 const r=$q('crcRf');if(r)r.onclick=()=>main(true);const c=$q('crcCl');if(c)c.onclick=close}
function close(){const r=$q('crcRoot');if(r)r.remove();document.querySelectorAll('.crc-mod').forEach(x=>x.remove())}
function frame(body,err){const r=shell();r.innerHTML=topbar()+`<div class=crc-w>${err?`<div class=crc-card><p class=crc-err>⚠️ ${E(err)}</p></div>`:''}${body}</div>`;bindTop()}

/* ---------- formulaire modal (clé d'idempotence stable : un double clic ne crée jamais de doublon) ---------- */
function form(title,fields,onOk,opt){opt=opt||{};const key=uid();const m=document.createElement('div');m.className='crc-mod';
 m.innerHTML=`<div role=dialog aria-label="${E(title)}"><h3 style="margin:0 0 6px">${E(title)}</h3>${opt.note?`<p class=crc-m>${opt.note}</p>`:''}<form novalidate>${fields.map((f,i)=>{const id='crf'+i;let h='';
  if(f.t==='textarea')h=`<textarea id=${id} rows=${f.rows||4} maxlength=${f.max||4000}>${E(f.v||'')}</textarea>`;
  else if(f.t==='select')h=`<select id=${id}>${(f.o||[]).map(o=>`<option value="${E(o[0])}"${String(o[0])===String(f.v)?' selected':''}>${E(o[1])}</option>`).join('')}</select>`;
  else if(f.t==='file')h=`<input id=${id} type=file multiple>`;
  else if(f.t==='checkbox')return `<label style="display:flex;gap:7px;align-items:center;font-weight:500"><input id=${id} type=checkbox ${f.v?'checked':''} style="width:auto"> ${E(f.l)}</label>`;
  else h=`<input id=${id} type=${f.t||'text'} value="${E(f.v||'')}" ${f.min!=null?`min=${f.min}`:''} autocomplete=off>`;
  return `<label for=${id}>${E(f.l)}${f.r?' *':''}</label>${h}`}).join('')}
  <p id=crfM class=crc-err></p><div class=crc-act style="margin-top:10px"><button type=submit class=pri id=crfOk>${E(opt.ok||'Valider')}</button><button type=button id=crfNo>Annuler</button></div></form></div>`;
 document.body.appendChild(m);const msg=$q('crfM');
 $q('crfNo').onclick=()=>m.remove();
 m.querySelector('form').onsubmit=async ev=>{ev.preventDefault();if(BUSY)return;const ok=$q('crfOk');const v={};
  for(let i=0;i<fields.length;i++){const f=fields[i],el=$q('crf'+i);
   if(f.t==='file'){v[f.k]=await Promise.all([...el.files].map(readFile))}
   else if(f.t==='checkbox')v[f.k]=el.checked;else{v[f.k]=el.value.trim();if(f.r&&!v[f.k]){msg.textContent='« '+f.l+' » est obligatoire.';el.focus();return}}}
  BUSY=true;ok.disabled=true;msg.textContent='';
  try{await onOk(v,key);m.remove()}catch(e){msg.textContent=e.message||String(e)}finally{BUSY=false;ok.disabled=false}};
 const f0=m.querySelector('input,select,textarea');if(f0)f0.focus();return m}
function readFile(f){return new Promise((ok,ko)=>{if(f.size>8*1024*1024)return ko(new Error('Fichier « '+f.name+' » trop volumineux (8 Mo maximum).'));const r=new FileReader();r.onload=()=>ok({name:f.name,data:String(r.result).split(',')[1]||''});r.onerror=()=>ko(new Error('Lecture impossible : '+f.name));r.readAsDataURL(f)})}
const pw=()=>({f:{k:'__pw',l:'Votre mot de passe (confirmation renforcée)',t:'password',r:true}});
const withPw=(v)=>({'X-Confirm-Password':v.__pw});

/* ---------- accueil / onglets ---------- */
async function main(force){
 const t=tok();
 if(!t||!cfg().token){frame(`<div class=crc-card><h3>Connexion requise</h3><p>Ce circuit est contrôlé par le serveur : chaque action est vérifiée côté serveur selon vos droits.</p><p class=crc-m>Cliquez sur « Connexion serveur » (adresse de l'API, jeton API, identifiant et mot de passe du compte fédéral).</p></div>`);return}
 try{ME=await api('a=me');D={};(ME.droits||[]).forEach(k=>D[k]=1)}catch(e){frame('',e.message);return}
 const tabs=[['mine','📥 Mes dossiers'],['all','📚 Tous les dossiers visibles'],['notif','🔔 Alertes']];
 if(D.voir_missions_collaborateurs)tabs.push(['sup','👥 Mes collaborateurs']);
 if(D.consulter_archives||D.archiver)tabs.push(['arch','🗄️ Archives']);
 if(D.consulter_statistiques)tabs.push(['stat','📊 Statistiques']);
 if(D.sa_suivi_global)tabs.push(['sa','🛡️ Suivi global']);
 if(D.sa_gerer_permissions)tabs.push(['perm','🔑 Permissions']);
 if(D.gerer_fonctions||ME.compte.role==='SUPERADMIN')tabs.push(['fonc','🧩 Fonctions']);
 if(D.sa_gerer_utilisateurs)tabs.push(['supv','📡 Supervision']);
 if(['REC_ENTRANT','REC_SORTANT','ARCHIVISTE'].includes(ME.compte.role)&&!window.__crcTab){TAB=ME.compte.role==='ARCHIVISTE'&&D.consulter_archives?'arch':'all';window.__crcTab=1}
 if(!tabs.some(x=>x[0]===TAB))TAB='mine';
 const bar=`<div class=crc-bar style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px">${D.enregistrer_entrant?'<button class=pri id=crcNe>＋ Enregistrer un courrier reçu</button>':''}${D.rediger?'<button class=pri id=crcNs>✍️ Rédiger un courrier</button>':''}</div>`;
 frame(`<div class=crc-tabs>${tabs.map(x=>`<button type=button data-t="${x[0]}" class="${x[0]===TAB?'on':''}">${x[1]}</button>`).join('')}</div>${bar}<div id=crcBody><p class=crc-m>Chargement…</p></div>`);
 document.querySelectorAll('#crcRoot .crc-tabs button').forEach(b=>b.onclick=()=>{TAB=b.dataset.t;main()});
 if($q('crcNe'))$q('crcNe').onclick=formIncoming;if($q('crcNs'))$q('crcNs').onclick=formOutgoing;
 await tabBody()}
async function tabBody(){const b=$q('crcBody');if(!b)return;
 try{
  if(TAB==='mine'||TAB==='all'||TAB==='arch'){let L=(await api('a=list'+(TAB==='mine'?'&mine=1':''))).courriers;if(TAB==='arch')L=L.filter(c=>c.archived_at||c.statut==='ARCHIVE');b.innerHTML=listHtml(L,TAB);bindOpen()}
  else if(TAB==='notif'){const n=(await api('a=notifications')).notifications;b.innerHTML=`<div class=crc-card><h3>🔔 Alertes</h3>${n.length?n.map(x=>`<div style="padding:7px 0;border-bottom:1px solid #eef2f6"><b>${E(x.titre)}</b> <span class=crc-pill>${E(x.type_alerte||'')}</span><br><span class=crc-m>${E(x.message)} · ${dt(x.created_at)}</span> ${x.courrier_id?`<button type=button data-o="${x.courrier_id}">Ouvrir</button>`:''}</div>`).join(''):'<p class=crc-m>Aucune alerte.</p>'}</div>`;bindOpen()}
  else if(TAB==='sup'){const m=(await api('a=supervision')).missions;b.innerHTML=`<div class=crc-card><h3>👥 Missions de mes collaborateurs</h3>${m.length?`<div class=tw><table><tr><th>Dossier</th><th>Collaborateur</th><th>Échéance</th><th>Reste</th><th>État</th><th></th></tr>${m.map(x=>`<tr><td><b>${E(x.reference)}</b><br><small>${E(x.objet)}</small></td><td>${E(x.collaborateur)}</td><td>${x.date_limite?dt(x.date_limite):'—'}</td><td>${delayPill(x)}</td><td>${E(x.statut)}</td><td><button type=button data-o="${x.courrier_id||''}">Ouvrir</button></td></tr>`).join('')}</table></div>`:'<p class=crc-m>Aucune mission en cours.</p>'}<p class=crc-m>Vous ne voyez que les collaborateurs placés sous votre autorité.</p></div>`;bindOpen()}
  else if(TAB==='stat'){const L=(await api('a=list')).courriers,by=f=>L.filter(f).length;b.innerHTML=`<div class=crc-card><h3>📊 Statistiques du circuit</h3><div class=crc-g>${[['Courriers visibles',L.length],['Entrants',by(c=>c.flux==='ENTRANT')],['Sortants',by(c=>c.flux==='SORTANT')],['À valider',by(c=>c.statut==='A_VALIDER')],['Expédiés',by(c=>c.statut==='ENVOYE'||c.statut==='ACCUSÉ_RECEPTION')],['Archivés',by(c=>c.statut==='ARCHIVE')]].map(x=>`<div class=crc-k><small>${x[0]}</small><b style="font-size:22px">${x[1]}</b></div>`).join('')}</div></div>`}
  else if(TAB==='sa'){const d=(await api('a=sa_overview')).dossiers;b.innerHTML=`<div class=crc-card><h3>🛡️ Suivi global — position exacte de chaque dossier</h3><div class=tw><table><tr><th>Référence</th><th>Structure</th><th>Objet</th><th>État</th><th>Détenteur</th><th>Échéance</th><th></th></tr>${d.map(x=>`<tr><td><b>${E(x.reference)}</b><br><small>${E(x.flux)}</small></td><td>${E(x.structure_proprietaire)}</td><td>${E(x.objet)}</td><td>${E(st(x.statut))}<br><small>${E(x.phase||'')}</small></td><td>${E(x.detenteur||'—')}</td><td>${x.date_limite?dt(x.date_limite):'—'}</td><td><button type=button data-o="${x.id}">Ouvrir</button></td></tr>`).join('')||'<tr><td colspan=7 class=crc-m>Aucun dossier.</td></tr>'}</table></div></div>`;bindOpen()}
  else if(TAB==='perm')await permUI(b);
  else if(TAB==='fonc')await foncUI(b);
  else if(TAB==='supv')await supvUI(b);
 }catch(e){b.innerHTML=`<div class=crc-card><p class=crc-err>⚠️ ${E(e.message)}</p></div>`}}
function bindOpen(){document.querySelectorAll('#crcRoot [data-o]').forEach(b=>{if(b.dataset.o)b.onclick=()=>openDoss(+b.dataset.o);else b.style.display='none'})}
function listHtml(L,tab){return `<div class=crc-card><h3>${tab==='mine'?'📥 Dossiers qui vous sont confiés':tab==='arch'?'🗄️ Archives (lecture seule)':'📚 Dossiers visibles'}</h3>${L.length?`<div class=tw><table><tr><th>Référence</th><th>Sens</th><th>N° entrée / départ</th><th>De → Vers</th><th>Objet</th><th>État</th><th></th></tr>${L.map(c=>`<tr><td><b>${E(c.reference)}</b></td><td>${c.flux==='ENTRANT'?'📥 Entrant':'📤 Sortant'}</td><td>${E(c.numero_entree||'')}${c.numero_entree&&c.numero_depart?'<br>':''}${E(c.numero_depart||'')}${!c.numero_entree&&!c.numero_depart?'—':''}</td><td>${E(c.structure_src||'')} → ${E(c.structure_dst||'')}</td><td>${c.objet?E(c.objet):'<span class=crc-m>(contenu non accessible)</span>'}</td><td>${c.niveau==='PROOF'?'<span class="crc-pill">Transmis</span>':'<span class=crc-pill>'+E(st(c.statut))+'</span>'}</td><td><button type=button data-o="${c.id}">Ouvrir</button></td></tr>`).join('')}</table></div>`:'<p class=crc-m>Aucun dossier.</p>'}</div>`}
function delayPill(m){if(m.temps_restant_h==null)return '<span class=crc-pill>—</span>';if(m.en_retard)return `<span class="crc-pill late">En retard de ${Math.abs(m.temps_restant_h)} h</span>`;return `<span class="crc-pill ${m.temps_restant_h<6?'warn':'ok'}">${m.temps_restant_h} h restantes</span>`}

/* ---------- saisies ---------- */
function formIncoming(){form('Enregistrer un courrier reçu',[
 {k:'structure_src',l:'Structure expéditrice (code)',r:true,v:''},{k:'objet',l:'Objet',r:true},{k:'date_reception',l:'Date de réception',t:'date',v:new Date().toISOString().slice(0,10)},
 {k:'numero_depart_expediteur',l:'Numéro de départ attribué par l\'expéditeur'},
 {k:'destinataire_role',l:'Destinataire institutionnel',t:'select',o:[['PRESIDENT','Président'],['SECRETAIRE','Secrétaire'],['TRESORIER','Trésorier']],v:'PRESIDENT'},
 {k:'description',l:'Description',t:'textarea',rows:3},{k:'pieces',l:'Document numérisé et annexes',t:'file'},
 {k:'accuser_reception',l:'Accuser officiellement réception (génère le numéro d\'entrée)',t:'checkbox',v:true}],
 async(v,key)=>{const r=await post({a:'register_incoming',idem:key,...v});TAB='all';await main();if(r.id)openDoss(r.id)},{ok:'Enregistrer'})}
function formOutgoing(parent){form('Rédiger un courrier',[
 {k:'structure_dst',l:'Structure destinataire (code)',r:true},{k:'objet',l:'Objet',r:true},{k:'contenu',l:'Contenu',t:'textarea',rows:6},{k:'pieces',l:'Pièces jointes',t:'file'}],
 async(v,key)=>{const r=await post({a:'compose_outgoing',idem:key,...v,...(parent?{parent_id:parent}:{})});main();if(r.id)openDoss(r.id)},{ok:'Créer le brouillon'})}

/* ---------- dossier ---------- */
async function openDoss(id){
 let d;try{d=await api('a=get&id='+id)}catch(e){frame('',e.message);return}
 const c=d.courrier,me=ME.compte.id,act=d.acteurs||{},nm=i=>act[i]?act[i].nom+' ('+(ROLE[act[i].role]||act[i].role)+')':(i?'#'+i:'—');
 let h=`<div class=crc-bar style="margin:0 0 10px"><button type=button id=crcBk>← Retour à la liste</button></div>`;
 if(c.niveau==='PROOF'){h+=`<div class=crc-card><h3>📎 ${E(c.reference)}</h3><p>${E(c.preuve||'')}</p><p class=crc-m>Vous conservez la preuve de votre propre transmission. Le suivi détaillé du circuit n'est plus accessible.</p>${(d.preuve_transmission||[]).map(e=>`<div class=crc-m>${dt(e.created_at)} — ${E(e.action)} : ${E(e.description||'')}</div>`).join('')}</div>`;frame(h);$q('crcBk').onclick=()=>main();return}
 h+=`<div class=crc-card><h3>${c.flux==='ENTRANT'?'📥':'📤'} ${E(c.reference)} — ${E(c.objet)}</h3><p><span class=crc-pill>${E(st(c.statut))}</span> ${c.cycle>1?`<span class="crc-pill warn">Phase de préparation n°${c.cycle}</span>`:''}</p>
 <div class=crc-g><div class=crc-k><small>De → Vers</small><b>${E(c.structure_src||'')} → ${E(c.structure_dst||'')}</b></div><div class=crc-k><small>N° d'entrée</small><b>${E(c.numero_entree||'—')}</b></div><div class=crc-k><small>N° de départ</small><b>${E(c.numero_depart||'—')}</b></div><div class=crc-k><small>Détenteur actuel</small><b>${E(d.acteurs?nm(c.holder_account_id):'—')}</b></div></div>${c.description?`<p style="margin-top:8px">${E(c.description)}</p>`:''}</div>`;
 if((d.pieces||[]).length)h+=`<div class=crc-card><h3>📎 Pièces</h3>${d.pieces.map(p=>`<div style="padding:4px 0">${E(p.nom_fichier)} <span class=crc-m>· ${Math.round((p.taille||0)/1024)} Ko · SHA-256 ${E(String(p.sha256||'').slice(0,12))}…</span> <button type=button data-p="${p.id}" data-n="${E(p.nom_fichier)}">⬇ Télécharger</button></div>`).join('')}</div>`;
 const ms=d.missions||[];
 if(ms.length)h+=`<div class=crc-card><h3>⏱️ Missions et délais</h3><div class=tw><table><tr><th>De</th><th>Confié à</th><th>Instruction</th><th>Délai</th><th>Date limite</th><th>Écoulé</th><th>Reste</th><th>État</th></tr>${ms.map(m=>`<tr><td>${E(nm(m.de))}</td><td>${E(nm(m.vers))}</td><td>${E(m.instruction||'')}</td><td>${m.delai_heures} h</td><td>${dt(m.date_limite)}</td><td>${m.temps_ecoule_h} h</td><td>${delayPill(m)}</td><td>${E(m.statut)}${m.prolongation?`<br><small>Prolongation ${E(m.prolongation.decision||'demandée')} : ${E(m.prolongation.motif||'')} (+${m.prolongation.heures} h)</small>`:''}</td></tr>`).join('')}</table></div></div>`;
 if((d.reponses||[]).length)h+=`<div class=crc-card><h3>✍️ Versions successives (aucune n'est jamais supprimée)</h3>${d.reponses.map(r=>`<div class=crc-k style="margin:6px 0"><b>Version ${r.version}</b> · cycle ${r.cycle} · ${E(r.statut)} · ${dt(r.date_soumission)}<p style="white-space:pre-wrap;margin:5px 0 0">${E(r.contenu||'')}</p></div>`).join('')}${(d.corrections||[]).map(x=>`<div class=crc-m style="margin:5px 0">↩ <b>${E(x.type_decision)}</b> : ${E(x.commentaire)} · ${dt(x.date_demande)}</div>`).join('')}</div>`;
 if((d.envois||[]).length)h+=`<div class=crc-card><h3>🚚 Expédition</h3>${d.envois.map(e=>`<div class=crc-k style="margin:6px 0"><b>${e.mode_envoi==='MAIN_PROPRE'?'Remise en main propre':'Envoi par e-mail'}</b> → ${E(e.destinataire)}${e.adresse?' ('+E(e.adresse)+')':''}<br>Expédié : ${dt(e.date_envoi)}${e.remis_par?` · remis par ${E(e.remis_par)}`:''}${e.recu_par?` · reçu par ${E(e.recu_par)}`:''}<br>Sortie confirmée : ${e.sortie_confirmee_at?dt(e.sortie_confirmee_at):'<span class="crc-pill warn">non confirmée</span>'} · Réception par le destinataire : ${e.reception_destinataire_at?dt(e.reception_destinataire_at):'<span class="crc-pill warn">non confirmée</span>'}</div>`).join('')}<p class=crc-m>L'envoi d'un courrier et sa réception par le destinataire sont deux événements distincts.</p></div>`;
 /* actions */
 const A=[],s=c.statut,mine=ms.filter(m=>m.vers===me&&['ACTIVE','AMENDEE'].includes(m.statut)),given=ms.filter(m=>m.de===me&&['ACTIVE','AMENDEE','SUSPENDUE'].includes(m.statut));
 const resp=c.responsable_account_id===me||ME.compte.role==='SUPERADMIN'||false,hold=c.holder_account_id===me;
 const add=(t,cls,fn)=>A.push([t,cls,fn]);
 if(c.flux==='ENTRANT'&&s==='RECU'&&c.phase==='RECEPTION'&&D.orienter)add('➡️ Orienter vers le responsable','pri',()=>formOrient(id));
 if(D.confier_traitement&&(hold||resp)&&['TRANSMIS','EN_PREPARATION','BROUILLON','CORRECTION_DEMANDEE'].includes(s)&&!ms.some(m=>['ACTIVE','AMENDEE'].includes(m.statut)&&m.de===me))add('📌 Confier à un collaborateur','pri',()=>formAssign(id));
 if(mine.length&&D.soumettre_approbation)add('📨 Soumettre pour approbation','ok',()=>form('Soumettre pour approbation',[{k:'contenu',l:'Travail réalisé',t:'textarea',rows:8,r:true},{k:'pieces',l:'Pièces',t:'file'}],async(v,k)=>{await post({a:'submit',id,idem:k,...v});openDoss(id)},{ok:'Soumettre'}));
 if(mine.length)add('⏳ Demander une prolongation','',()=>form('Demande de prolongation',[{k:'motif',l:'Motif',t:'textarea',r:true},{k:'heures',l:'Heures supplémentaires',t:'number',v:24,min:1,r:true}],async(v,k)=>{await post({a:'extension_request',id,idem:k,motif:v.motif,heures:+v.heures});openDoss(id)},{ok:'Envoyer la demande'}));
 if(D.autoriser_prolongation&&given.some(m=>m.prolongation&&!m.prolongation.decision)){add('✅ Accorder la prolongation','ok',()=>post({a:'extension_decide',id,idem:uid(),accorder:true}).then(()=>openDoss(id)).catch(er=>alert(er.message)));add('🚫 Refuser la prolongation','ko',()=>post({a:'extension_decide',id,idem:uid(),accorder:false}).then(()=>openDoss(id)).catch(er=>alert(er.message)))}
 if(s==='A_VALIDER'&&resp){if(D.valider)add('✅ VALIDER','ok',()=>form('Valider le travail',[{k:'commentaire',l:'Commentaire (facultatif)',t:'textarea',rows:3}],async(v,k)=>{await post({a:'decide',id,idem:k,decision:'VALIDER',commentaire:v.commentaire});openDoss(id)},{ok:'Valider'}));
  if(D.amender)add('✏️ AMENDER','',()=>form('Amender — modifications demandées',[{k:'commentaire',l:'Indiquez précisément les modifications',t:'textarea',rows:5,r:true},{k:'delai',l:'Nouveau délai',t:'select',o:[['24h','24 heures'],['48h','48 heures'],['72h','72 heures']],v:'24h'}],async(v,k)=>{await post({a:'decide',id,idem:k,decision:'AMENDER',commentaire:v.commentaire,delai:v.delai});openDoss(id)},{ok:'Renvoyer au collaborateur'}));
  if(D.refuser)add('❌ REFUSER / REPRENDRE','ko',()=>form('Refuser — reprise complète du travail',[{k:'motif',l:'Motif du refus (obligatoire)',t:'textarea',rows:4,r:true},{k:'delai',l:'Nouveau délai',t:'select',o:[['24h','24 heures'],['48h','48 heures'],['72h','72 heures']],v:'48h'}],async(v,k)=>{await post({a:'decide',id,idem:k,decision:'REFUSER',motif:v.motif,delai:v.delai});openDoss(id)},{ok:'Refuser'}))}
 if(given.length&&(D.reprendre||D.reprendre_mission||D.reaffecter||D.reaffecter_mission))add('🔄 Reprendre / réaffecter la mission','',()=>formReassign(id));
 if(s==='VALIDE'&&D.signer)add('🖋️ Signer (attribue le numéro de départ)','pri',()=>post({a:'sign',id,idem:uid()}).then(()=>openDoss(id)).catch(er=>alert(er.message)));
 if(s==='PRET_A_ENVOYER'){if(D.remise_main_propre)add('🤝 Remise en main propre','pri',()=>form('Remise en main propre',[{k:'destinataire',l:'Destinataire',r:true},{k:'remis_par',l:'Remise effectuée par',r:true},{k:'recu_par',l:'Reçu par (nom de la personne)',r:true},{k:'date_remise',l:'Date de remise',t:'date',v:new Date().toISOString().slice(0,10)},{k:'preuve',l:'Preuve de remise (facultatif)',t:'file'}],async(v,k)=>{await post({a:'ship_hand',id,idem:k,...v});openDoss(id)},{ok:'Confirmer la remise'}));
  if(D.envoyer_email)add('✉️ Envoyer par e-mail','pri',()=>form('Envoi par courrier électronique',[{k:'destinataire',l:'Destinataire',r:true},{k:'email',l:'Adresse e-mail',t:'email',r:true}],async(v,k)=>{await post({a:'ship_email',id,idem:k,...v});openDoss(id)},{ok:'Envoyer',note:'Une copie officielle est conservée automatiquement dans les archives.'}))}
 if(s==='ENVOYE'){if(D.accuser_sortie)add('☑️ Confirmer la sortie','ok',()=>post({a:'confirm_exit',id,idem:uid()}).then(()=>openDoss(id)).catch(er=>alert(er.message)));
  add('📬 Enregistrer l\'accusé du destinataire','',()=>post({a:'dest_receipt',id,idem:uid()}).then(()=>openDoss(id)).catch(er=>alert(er.message)))}
 if(D.archiver&&['ENVOYE','ACCUSÉ_RECEPTION'].includes(s))add('🗄️ Archiver','',()=>post({a:'archive',id,idem:uid()}).then(()=>openDoss(id)).catch(er=>alert(er.message)));
 if(c.flux==='ENTRANT'&&D.rediger&&['TRANSMIS','EN_PREPARATION','A_VALIDER','VALIDE'].includes(s)&&resp)add('↩ Rédiger la réponse','',()=>formOutgoing(id));
 if(D.sa_gerer_affectations)add('🛡️ Intervention Super Admin','ko',()=>formSA(id));
 if(D.sa_suppression_controlee)add('📦 Mise en quarantaine','',()=>form('Mise en quarantaine (aucune suppression physique)',[{k:'motif',l:'Motif obligatoire',t:'textarea',r:true},{k:'confirm_phrase',l:'Tapez : QUARANTAINE '+c.reference,r:true},pw().f],async(v,k)=>{await post({a:'sa_quarantine',id,idem:k,motif:v.motif,confirm_phrase:v.confirm_phrase},withPw(v));main()},{ok:'Mettre en quarantaine'}));
 h+=`<div class=crc-card><h3>⚙️ Actions disponibles</h3><div class=crc-act id=crcAct>${A.length?'':'<span class=crc-m>Aucune action pour votre rôle et l\'état actuel du dossier. Les droits sont vérifiés par le serveur.</span>'}</div></div>`;
 h+=`<div class=crc-card><h3>🕘 Historique (limité à ce que vos autorisations permettent)</h3><div class=crc-tl>${(d.historique||[]).map(e=>`<div><b>${E(e.action)}</b> — ${dt(e.created_at)} · ${E(e.acteur_nom||'')}<br><span class=crc-m>${E(e.description||'')}${e.description_privee?' · <i>'+E(e.description_privee)+'</i>':''}${e.nouveau_statut?' → '+E(st(e.nouveau_statut)):''}</span></div>`).join('')||'<span class=crc-m>Aucun événement visible.</span>'}</div></div>`;
 frame(h);$q('crcBk').onclick=()=>main();
 const box=$q('crcAct');A.forEach(a=>{const b=document.createElement('button');b.type='button';b.textContent=a[0];if(a[1])b.className=a[1];b.onclick=()=>{try{a[2]()}catch(e){alert(e.message)}};box.appendChild(b)});
 document.querySelectorAll('#crcRoot [data-p]').forEach(b=>b.onclick=()=>dl(+b.dataset.p,b.dataset.n))}
async function dl(pid,name){try{const c=cfg(),t=tok();const r=await fetch(c.base+'courrier.php?a=file&pid='+pid,{headers:{'Authorization':'Bearer '+c.token,'X-Fed-Token':t.token},credentials:'omit'});if(!r.ok){let j={};try{j=await r.json()}catch(e){}throw new Error(j.error||'Téléchargement refusé')}
 const u=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=u;a.download=name||'piece';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}catch(e){alert(e.message)}}
async function collabs(){return (await api('a=collaborateurs')).collaborateurs||[]}
async function formOrient(id){form('Orienter le courrier',[{k:'destinataire_role',l:'Autorité destinataire',t:'select',o:[['PRESIDENT','Président'],['SECRETAIRE','Secrétaire'],['TRESORIER','Trésorier']],v:'PRESIDENT'}],async(v,k)=>{await post({a:'orient',id,idem:k,...v});main()},{ok:'Transmettre',note:'Après transmission, vous ne conservez que la preuve de réception : le contenu et la suite du circuit ne vous sont plus accessibles.'})}
const destLbl=x=>x.nom+' — '+x.fonction+(x.service?' — '+x.service:'')+(x.direction?' (direction : '+x.direction+')':'');
async function destinataires(q){return (await api('a=destinataires'+(q?'&q='+encodeURIComponent(q):''))).destinataires||[]}
function destSearch(m,L){const s=m.querySelector('#crf0'),lab=s.previousElementSibling;const inp=document.createElement('input');inp.type='search';inp.placeholder='🔍 Rechercher (nom, fonction, service, direction)…';inp.setAttribute('aria-label','Rechercher un destinataire');inp.style.marginBottom='6px';lab.after(inp);
 const fill=l=>{s.innerHTML=l.length?l.map(x=>`<option value="${x.id}">${E(destLbl(x))}</option>`).join(''):'<option value="">Aucun destinataire</option>'};fill(L);let tm;
 inp.oninput=()=>{clearTimeout(tm);tm=setTimeout(async()=>{try{fill(await destinataires(inp.value.trim()))}catch(e){}},250)}}
async function formAssign(id){let L=[];try{L=await destinataires()}catch(e){return alert(e.message)}
 if(!L.length)return alert('Aucun destinataire disponible pour votre fonction.');
 const mm=form('Confier le traitement',[{k:'to_account_id',l:'Destinataire (utilisateur enregistré)',t:'select',o:L.map(x=>[x.id,destLbl(x)])},{k:'instruction',l:'Instructions',t:'textarea',rows:4,r:true},{k:'delai',l:'Délai',t:'select',o:[['24h','24 heures'],['48h','48 heures'],['72h','72 heures'],['perso','Personnalisé']],v:'48h'},{k:'delai_heures',l:'Heures (si personnalisé)',t:'number',min:1},{k:'priorite',l:'Priorité',t:'select',o:[['NORMALE','Normale'],['HAUTE','Haute'],['URGENTE','Urgente'],['BASSE','Basse']],v:'NORMALE'}],
  async(v,k)=>{if(!v.to_account_id)throw new Error('Choisissez un destinataire.');const b={a:'assign',id,idem:k,to_account_id:+v.to_account_id,instruction:v.instruction,delai:v.delai,priorite:v.priorite};if(v.delai==='perso')b.delai_heures=+v.delai_heures;await post(b);openDoss(id)},{ok:'Confier'});destSearch(mm,L)}
async function formReassign(id){let L=[];try{L=await destinataires()}catch(e){return alert(e.message)}
 const mm=form('Reprendre ou réaffecter la mission',[{k:'to_account_id',l:'Nouveau destinataire (utilisateur enregistré)',t:'select',o:L.map(x=>[x.id,destLbl(x)])},{k:'motif',l:'Motif (obligatoire — l\'ancienne affectation reste dans l\'historique)',t:'textarea',r:true},{k:'delai',l:'Nouveau délai',t:'select',o:[['24h','24 heures'],['48h','48 heures'],['72h','72 heures']],v:'48h'}],
  async(v,k)=>{if(!v.to_account_id)throw new Error('Choisissez un destinataire.');await post({a:'reassign',id,idem:k,to_account_id:+v.to_account_id,motif:v.motif,delai:v.delai,cause:'NOUVELLE_ORIENTATION'});openDoss(id)},{ok:'Réaffecter'});destSearch(mm,L)}
function formSA(id){form('Intervention Super Administrateur (journalisée)',[{k:'op',l:'Opération',t:'select',o:[['reassign','Réaffecter'],['suspend','Suspendre l\'affectation'],['unblock','Débloquer le circuit'],['new_deadline','Réattribuer un délai']]},{k:'to_account_id',l:'Identifiant du collaborateur (réaffectation)',t:'number'},{k:'delai',l:'Délai',t:'select',o:[['24h','24 heures'],['48h','48 heures'],['72h','72 heures']],v:'48h'},{k:'motif',l:'Motif obligatoire',t:'textarea',r:true},pw().f],
  async(v,k)=>{const b={a:'sa_intervene',id,idem:k,op:v.op,motif:v.motif,delai:v.delai};if(v.to_account_id)b.to_account_id=+v.to_account_id;await post(b,withPw(v));openDoss(id)},{ok:'Exécuter'})}

/* ---------- permissions individuelles (Super Administrateur) ---------- */
async function permUI(b){
 const [cat,pl]=await Promise.all([api('a=catalogue'),api('a=perm_list')]);CAT=cat.catalogue;const comptes=pl.comptes;
 b.innerHTML=`<div class=crc-card><h3>🔑 Droits du circuit courrier, utilisateur par utilisateur</h3><p class=crc-m>Cochez ou décochez chaque autorisation. Un droit accordé ne dépasse jamais le périmètre hiérarchique de la personne : le serveur contrôle chaque action. Les droits « Super Administrateur » ne peuvent pas être donnés à un autre rôle.</p>
 <label>Utilisateur</label><select id=pmU>${comptes.map(c=>`<option value="${c.id}">${E(c.full_name)} — ${E(ROLE[c.courrier_role]||c.courrier_role||'sans rôle')} (${E(c.structure_code||c.fed_code||'')})</option>`).join('')}</select><div id=pmB></div></div>`;
 const draw=()=>{const c=comptes.find(x=>x.id==$q('pmU').value);if(!c)return;const eff=c.effectifs||{};const cats={};CAT.forEach(p=>(cats[p.categorie]=cats[p.categorie]||[]).push(p));
  $q('pmB').innerHTML=`<div class=crc-g style="margin:10px 0"><div><label>Rôle dans le circuit</label><select id=pmR>${['']. concat(Object.keys(ROLE)).map(r=>`<option value="${r}"${r===(c.courrier_role||'')?' selected':''}>${r?E(ROLE[r]):'— aucun —'}</option>`).join('')}</select></div><div><label>Supérieur hiérarchique</label><select id=pmS><option value="">— aucun —</option>${comptes.filter(x=>x.id!=c.id).map(x=>`<option value="${x.id}"${x.id==c.superior_id?' selected':''}>${E(x.full_name)}</option>`).join('')}</select></div></div>`+
  Object.keys(cats).map(k=>`<details ${/Super/.test(k)?'':'open'} style="margin:6px 0"><summary><b>${E(k)}</b></summary>${cats[k].map(p=>`<label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:5px 0"><input type=checkbox data-c="${p.code}" ${eff[p.code]?'checked':''} ${p.super_admin&&c.courrier_role!=='SUPERADMIN'?'disabled':''} style="width:auto;margin-top:3px"><span>${E(p.nom)}<br><small class=crc-m>${E(p.description)} · périmètre : ${E(p.perimetre)}</small></span></label>`).join('')}</details>`).join('')+
  `<div class=crc-act style="margin-top:10px"><button type=button class=pri id=pmSv>💾 Enregistrer les droits</button></div><p id=pmM class=crc-m></p>`;
  $q('pmSv').onclick=()=>form('Confirmer la modification des droits',[{k:'motif',l:'Motif (obligatoire, journalisé)',t:'textarea',rows:2,r:true},pw().f],async(v,k)=>{const droits={};document.querySelectorAll('#pmB [data-c]:not(:disabled)').forEach(i=>droits[i.dataset.c]=i.checked);
   await post({a:'perm_set',account_id:c.id,idem:k,motif:v.motif,droits,courrier_role:$q('pmR').value,superior_id:$q('pmS').value||null},withPw(v));Object.assign(c,{courrier_role:$q('pmR').value,superior_id:$q('pmS').value||null,effectifs:{...eff,...droits}});$q('pmM').textContent='✅ Droits enregistrés (opération auditée).'},{ok:'Confirmer'})};
 $q('pmU').onchange=draw;draw()}

/* ---------- fonctions dynamiques (administration) ---------- */
async function foncUI(b){
 const j=await api('a=fonction_list');const F=j.fonctions||[],C=j.comptes||[];
 b.innerHTML=`<div class=crc-card><h3>🧩 Fonctions du circuit courrier (${E(j.structure)})</h3><p class=crc-m>Une fonction est un intitulé rattaché à un utilisateur déjà enregistré : elle n'accorde <b>aucun droit</b> par elle-même. Les droits restent accordés explicitement, utilisateur par utilisateur. Désactiver une fonction n'efface jamais l'historique.</p>
 <div class=crc-act><button type=button class=pri id=fnNew>＋ Nouvelle fonction</button></div></div>
 ${F.map(f=>`<div class=crc-card><h3>${E(f.intitule)} <span class="crc-pill ${f.actif?'ok':'warn'}">${f.actif?'active':'désactivée'}</span></h3><p class=crc-m>${E(f.description||'')}</p>
  <p><b>Utilisateurs :</b> ${f.utilisateurs.length?f.utilisateurs.map(u=>`${E(u.nom)} <button type=button data-fr="${f.id}:${u.account_id}" title="Retirer">✕</button>`).join(' · '):'<span class=crc-m>aucun</span>'}</p>
  <div class=crc-act><button type=button data-fe="${f.id}">✏️ Modifier</button><button type=button data-ft="${f.id}:${f.actif?0:1}">${f.actif?'⏸ Désactiver':'▶ Réactiver'}</button>${f.actif?`<button type=button data-fa="${f.id}">👤 Attribuer à un utilisateur</button>`:''}</div></div>`).join('')||'<div class=crc-card><p class=crc-m>Aucune fonction définie.</p></div>'}`;
 const done=()=>foncUI(b).catch(e=>alert(e.message));
 $q('fnNew').onclick=()=>form('Nouvelle fonction',[{k:'intitule',l:'Intitulé',r:true},{k:'description',l:'Description',t:'textarea',rows:2}],async(v,k)=>{await post({a:'fonction_save',idem:k,...v});done()},{ok:'Créer'});
 b.querySelectorAll('[data-fe]').forEach(x=>x.onclick=()=>{const f=F.find(y=>y.id==x.dataset.fe);form('Modifier la fonction',[{k:'intitule',l:'Intitulé',r:true,v:f.intitule},{k:'description',l:'Description',t:'textarea',rows:2,v:f.description||''}],async(v,k)=>{await post({a:'fonction_save',idem:k,id:f.id,...v});done()},{ok:'Enregistrer'})});
 b.querySelectorAll('[data-ft]').forEach(x=>x.onclick=async()=>{const [i,a]=x.dataset.ft.split(':');try{await post({a:'fonction_toggle',id:+i,actif:a==='1'});done()}catch(e){alert(e.message)}});
 b.querySelectorAll('[data-fa]').forEach(x=>x.onclick=()=>form('Attribuer la fonction',[{k:'account_id',l:'Utilisateur existant',t:'select',o:C.map(c=>[c.id,c.full_name])},{k:'motif',l:'Motif'}],async(v,k)=>{await post({a:'fonction_assign',idem:k,fonction_id:+x.dataset.fa,account_id:+v.account_id,motif:v.motif});done()},{ok:'Attribuer',note:'Aucun nouveau compte n\'est créé et aucun droit n\'est ajouté.'}));
 b.querySelectorAll('[data-fr]').forEach(x=>x.onclick=()=>{const [f,a]=x.dataset.fr.split(':');form('Retirer la fonction',[{k:'motif',l:'Motif',r:true}],async(v,k)=>{await post({a:'fonction_assign',idem:k,fonction_id:+f,account_id:+a,retirer:true,motif:v.motif});done()},{ok:'Retirer'})})}

/* ---------- supervision en temps réel (Super Administrateur) ---------- */
let SUPV=null;
const SUPV_LBL={actif:['ok','Actif'],inactif:['warn','Inactif'],suspendu:['late','Suspendu'],deconnecte:['','Déconnecté']};
async function supvUI(b){
 if(SUPV){clearInterval(SUPV);SUPV=null}
 const draw=async()=>{if(!$q('crcSv')||TAB!=='supv'){clearInterval(SUPV);SUPV=null;return}
  try{const [s,l]=await Promise.all([api('a=sa_sessions'),api('a=sa_supervision_log')]);
   const live=s.sessions.filter(x=>x.statut!=='deconnecte');
   $q('crcSv').innerHTML=`<p class=crc-m>Actualisation automatique toutes les 15 s · heure serveur ${E(dt(s.serveur))}. <b>Session ouverte</b> = jeton valide ; <b>présence récente</b> = appel serveur &lt; 2 min ; <b>activité confirmée</b> = opération métier &lt; 15 min.</p>
   <div class=tw><table><tr><th>Utilisateur</th><th>Fonction · service</th><th>Connecté depuis</th><th>Dernière présence</th><th>Durée</th><th>Statut</th><th>Dernière opération</th><th>Actions</th></tr>
   ${s.sessions.map(x=>{const L=SUPV_LBL[x.statut]||['',x.statut];return `<tr><td><b>${E(x.nom)}</b><br><small>${E(x.structure)}</small></td><td>${E(x.fonction||'—')}${x.service?'<br><small>'+E(x.service)+'</small>':''}</td><td>${dt(x.connecte_depuis)}</td><td>${dt(x.derniere_presence)}${x.presence_recente?' <span class="crc-pill ok">présent</span>':''}</td><td>${x.duree_session_min} min</td><td><span class="crc-pill ${L[0]}">${L[1]}</span>${x.activite_confirmee?'<br><small>activité confirmée</small>':''}</td><td>${E(x.derniere_operation||'—')}</td>
   <td>${x.statut!=='deconnecte'?`<button type=button data-lo="${x.account_id}">Déconnecter</button> `:''}${x.acces==='actif'?`<button type=button data-ac="${x.account_id}:suspendu">Suspendre</button> <button type=button data-ac="${x.account_id}:desactive">Désactiver</button>`:`<span class="crc-pill late">${E(x.acces)}</span> <button type=button data-ac="${x.account_id}:actif">Réactiver</button>`}</td></tr>`}).join('')||'<tr><td colspan=8 class=crc-m>Aucune session récente.</td></tr>'}</table></div>
   <p class=crc-m>${live.length} session(s) ouverte(s).</p>
   <h3 style="margin-top:14px">📜 Journal des interventions (inaltérable)</h3><div class=tw><table><tr><th>Date</th><th>Acteur</th><th>Cible</th><th>Action</th><th>Permission</th><th>Ancien → nouveau</th><th>Motif</th><th>Résultat</th></tr>${l.journal.map(x=>`<tr><td>${dt(x.created_at)}</td><td>${E(x.acteur)}<br><small>${E(x.actor_fonction||'')}</small></td><td>${E(x.cible||'—')}</td><td>${E(x.action)}</td><td>${E(x.permission||'—')}</td><td>${E(x.old_value||'—')} → ${E(x.new_value||'—')}</td><td>${E(x.motif||'')}</td><td>${E(x.resultat)}</td></tr>`).join('')||'<tr><td colspan=8 class=crc-m>Aucune intervention.</td></tr>'}</table></div>`;
   const act=()=>{clearInterval(SUPV);SUPV=null};
   $q('crcSv').querySelectorAll('[data-lo]').forEach(x=>x.onclick=()=>{act();form('Déconnexion forcée',[{k:'motif',l:'Motif (obligatoire)',r:true},pw().f],async(v,k)=>{await post({a:'sa_force_logout',idem:k,account_id:+x.dataset.lo,motif:v.motif},withPw(v));supvUI(b)},{ok:'Déconnecter',note:'Toutes les sessions de cet utilisateur sont invalidées immédiatement côté serveur.'}).querySelector('#crfNo').addEventListener('click',()=>supvUI(b))});
   $q('crcSv').querySelectorAll('[data-ac]').forEach(x=>x.onclick=()=>{const [i,a]=x.dataset.ac.split(':');act();form('Accès : '+a,[{k:'motif',l:'Motif (obligatoire)',r:true},pw().f],async(v,k)=>{await post({a:'sa_access_set',idem:k,account_id:+i,acces:a,motif:v.motif},withPw(v));supvUI(b)},{ok:'Appliquer',note:'Suspension ou désactivation : les sessions en cours sont coupées immédiatement.'}).querySelector('#crfNo').addEventListener('click',()=>supvUI(b))})
  }catch(e){const el=$q('crcSv');if(el)el.innerHTML=`<p class=crc-err>⚠️ ${E(e.message)}</p>`}};
 b.innerHTML='<div class=crc-card><h3>📡 Supervision des utilisateurs connectés</h3><div id=crcSv><p class=crc-m>Chargement…</p></div></div>';
 await draw();SUPV=setInterval(draw,15000)}

window.crc={open(){if(!(typeof me!=='undefined'&&me)&&!window._fedSession&&!tok()){/* ouverture permise : l'accès réel dépend du compte serveur */}shell();main()},close,_api:api,_busy:()=>BUSY};
})();

