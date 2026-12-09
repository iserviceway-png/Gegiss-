
/* ===== V1.9 : circuit de validation des biens, audit fédéral, verrouillage du statut des membres ===== */
(function(){
try{
const E=window.esc||(x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const nz=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const nowS=()=>new Date().toLocaleString('fr-FR');
const iso=()=>new Date().toISOString().slice(0,10);
const mine=x=>!!me&&((me.role==='admin'&&me.sup)||!x.egl||nz(x.egl)===nz(curEgl()));
const isPas=()=>!!me&&((['admin','pasteur'].includes(me.role)||GL(['biens'],'edit'))||!!me.canValidate);
const isResp=x=>{if(!me||me.sup)return false;const ch=(x&&x.egl)||curEgl();return !!(me.respBiens||/bien/i.test(me.dept||''))&&(!me.eglise||nz(me.eglise)===nz(ch))};
window.bienIsResp=isResp;const respNames=x=>{const ch=(x&&x.egl)||curEgl();return db.users.filter(u=>!u.sup&&(u.respBiens||/bien/i.test(u.dept||''))&&(!u.eglise||nz(u.eglise)===nz(ch))).map(u=>u.nom)};
const ETQ={Pasteur:'⏳ En attente de vérification du Pasteur',Responsable:'⏳ En attente de validation finale du Responsable',Validé:'✅ Validé — à archiver par le Responsable',Archivé:'🗄️ Archivé',Rejeté:'❌ Rejeté par le Pasteur'};
const STEPS=['Enregistrement','Vérification Pasteur','Validation Responsable','Archivage'];
const cur=x=>{const e=x.etape||(x.archive?'Archivé':'');return {Pasteur:1,Rejeté:1,Responsable:2,Validé:3,Archivé:4}[e]??0};
const fedOf=x=>x.federation||(typeof fedOfChurch==='function'?fedOfChurch(x.egl):'')||'';

/* --- traces d'audit --- */
window.bienHist=(x,s,note)=>{x.hist=x.hist||[];x.hist.push({s,par:me?me.nom:'',role:me?(RL[me.role]||me.role):'',d:nowS(),ts:Date.now(),note:note||''})};
window.bienCircuitSubmit=(b,isNew,prev)=>{if(isNew){bienHist(b,'Enregistrement du bien');bienHist(b,'Transmis automatiquement au Pasteur pour vérification');toast('🏠','Bien transmis au Pasteur',b.nom+' — en attente de vérification',()=>{})}
 else if(prev==='Rejeté'){bienHist(b,'Fiche corrigée et renvoyée au Pasteur');toast('🏠','Bien renvoyé au Pasteur',b.nom,()=>{})}
 else bienHist(b,'Fiche modifiée')};

/* --- affichage du circuit dans chaque bien --- */
window.bienCircuitHTML=function(x){const c=cur(x),e=x.etape||(x.archive?'Archivé':'');
 const bar=STEPS.map((t,i)=>{const done=c>i+1||(c===4&&true)||(i===0&&c>=1),now=(i+1===c&&c<4);return `<span style="display:inline-block;margin:2px 6px 2px 0;padding:2px 8px;border-radius:10px;font-size:12px;background:${done?'#dff3e4':now?'#fff3cd':'#eee'}">${done?'✅':now?'⏳':'○'} ${t}</span>`}).join('→ ');
 let act='';
 if(e==='Pasteur'&&isPas())act=`<button class=ok onclick="bienPas('${x.id}',true)">✅ Valider (Pasteur)</button> <button class=ko onclick="bienPas('${x.id}',false)">❌ Rejeter</button>`;
 else if(e==='Responsable'&&isResp(x))act=`<button class=ok onclick="bienResp('${x.id}')">✅ Validation finale</button>`;
 else if(e==='Validé'&&isResp(x))act=`<button class=pri onclick="bienArchive('${x.id}')">🗄️ Archiver le bien</button>`;
 else if((e==='Responsable'||e==='Validé')&&!isResp(x)){const R=respNames(x);act=`<small class=mut>${R.length?'⏳ En attente du Responsable de la Gestion des Biens : <b>'+E(R.join(', '))+'</b>':'⚠️ Aucun Responsable de la Gestion des Biens n’est désigné : le Pasteur ou l’administrateur doit le désigner (carte « Responsable de la Gestion des Biens »).'}</small>`}
 else if(e==='Rejeté'&&((me.role==='admin'||GL(['biens'],'edit'))||x.regPar===me.nom))act=`<button class=pri onclick="bienForm('${x.id}')">✏️ Corriger et renvoyer au Pasteur</button>`;
 else if(e==='Archivé')act=`<button onclick="bienArchView('${x.id}')">👁 Consulter le dossier d’archive</button>`;
 else if(!x.etape&&!x.archive)act=`<button class=pri onclick="bienSubmit('${x.id}')">📤 Soumettre au Pasteur</button>`;
 const H=(x.hist||[]).slice().reverse();
 return `<div style="margin:6px 0;padding:8px;border:1px dashed #b8c4ce;border-radius:10px"><div>${bar}</div><p style="margin:6px 0"><b>${E(ETQ[e]||'Hors circuit (ancienne fiche)')}</b>${x.motifRejet&&e==='Rejeté'?`<br><small>Motif : ${E(x.motifRejet)}</small>`:''}</p><p class=mut style="margin:4px 0"><small>Fédération liée à l’audit : <b>${E(fedOf(x)||'non renseignée')}</b></small></p>${act?`<div class=row style="justify-content:flex-start;gap:6px">${act}</div>`:''}${H.length?`<details style="margin-top:6px"><summary>🧾 Historique de validation (audit) — ${H.length}</summary><ul style="margin:4px 0;padding-left:18px">${H.map(h=>`<li><small><b>${E(h.s)}</b> — ${E(h.par)}${h.role?' ('+E(h.role)+')':''}, ${E(h.d)}${h.note?' — '+E(h.note):''}</small></li>`).join('')}</ul></details>`:''}</div>`};

/* --- actions du circuit --- */
window.bienPas=function(id,ok){const x=db.biens.find(b=>b.id===id);if(!x||x.etape!=='Pasteur')return;if(!isPas())return alert('⛔ Étape réservée au Pasteur.');
 if(ok){bienHist(x,'Vérification Pasteur : validé');x.etape='Responsable';x.pasVal={par:me.nom,d:iso()};log('Biens : « '+x.nom+' » validé par le Pasteur → renvoyé au Responsable');toast('✅','Bien validé',x.nom+' — renvoyé au Responsable de la Gestion des Biens',()=>{})}
 else{const m=prompt('Motif du rejet (obligatoire) :');if(!m||!m.trim())return;bienHist(x,'Vérification Pasteur : rejeté',m.trim());x.etape='Rejeté';x.motifRejet=m.trim();log('Biens : « '+x.nom+' » rejeté par le Pasteur — '+m.trim())}
 save();go('biens')};
window.bienResp=function(id){const x=db.biens.find(b=>b.id===id);if(!x||x.etape!=='Responsable')return;if(!isResp(x))return alert('⛔ Étape réservée au Responsable de la Gestion des Biens.');
 bienHist(x,'Validation finale du Responsable de la Gestion des Biens');x.etape='Validé';x.respVal={par:me.nom,d:iso()};log('Biens : « '+x.nom+' » validé définitivement par le Responsable');save();go('biens')};
window.bienArchive=function(id){const x=db.biens.find(b=>b.id===id);if(!x)return;if(x.etape!=='Validé')return alert('Le bien doit d’abord être vérifié par le Pasteur puis validé par le Responsable.');if(!isResp(x))return alert('⛔ Seul le Responsable de la Gestion des Biens peut archiver.');
 x.archive=true;x.archiveDate=iso();x.etape='Archivé';bienHist(x,'Archivé dans la Gestion des Biens');db.archivesBiens=db.archivesBiens||[];const cp=JSON.parse(JSON.stringify(x));const i=db.archivesBiens.findIndex(a=>a.id===x.id);if(i>=0)db.archivesBiens[i]=cp;else db.archivesBiens.push(cp);
 log('Bien archivé : '+x.nom+' (visible par la fédération liée à l’audit)');save();go('biens')};
window.bienSubmit=function(id){const x=db.biens.find(b=>b.id===id);if(!x||x.etape||x.archive)return;x.etape='Pasteur';x.federation=fedOf(x);bienHist(x,'Fiche existante soumise au circuit de validation');bienHist(x,'Transmis au Pasteur pour vérification');log('Biens : « '+x.nom+' » soumis au circuit');save();go('biens')};
const _bf=window.bienForm;if(typeof _bf==='function')window.bienForm=function(id){if(id){const x=db.biens.find(b=>b.id===id);if(x&&x.etape&&!['Pasteur','Rejeté'].includes(x.etape))return alert('Ce bien est déjà dans le circuit de validation ou archivé : sa fiche ne peut plus être modifiée.')}return _bf.apply(this,arguments)};

/* --- file d'attente + désignation du Responsable --- */
window.bienQueueHTML=function(){if(!me)return '';const L=(db.biens||[]).filter(mine),p=isPas()?L.filter(x=>x.etape==='Pasteur').length:0,r=L.filter(x=>isResp(x)&&['Responsable','Validé'].includes(x.etape)).length,rj=L.filter(x=>x.etape==='Rejeté'&&((me.role==='admin'||GL(['biens'],'edit'))||x.regPar===me.nom)).length;
 if(!p&&!r&&!rj)return '';return `<div class=card style="border-left:5px solid #c8962e"><h3>📥 En attente de votre action</h3>${p?`<p>🔎 <b>${p}</b> bien(s) à vérifier (Pasteur)</p>`:''}${r?`<p>✅ <b>${r}</b> bien(s) à valider ou archiver (Responsable)</p>`:''}${rj?`<p>❌ <b>${rj}</b> bien(s) rejeté(s) à corriger</p>`:''}</div>`};
window.bienRespCard=function(){if(!me||!(['admin','pasteur'].includes(me.role)||GL(['biens'],'edit')))return '';const U=db.users.filter(u=>!u.sup&&!(['admin','pasteur'].includes(u.role)||GL(['biens'],'edit'))&&(!u.eglise||nz(u.eglise)===nz(curEgl())));
 return `<div class=card><h3>👤 Responsable de la Gestion des Biens</h3><p class=mut><small>Seul le Responsable désigné ici reçoit les biens validés par le Pasteur, fait la validation finale et archive. Tant qu’aucun Responsable n’est désigné, personne ne peut faire la validation finale ni l’archivage.</small></p>${U.length?U.map(u=>`<label class=ck><input type=checkbox ${u.respBiens?'checked':''} onchange="bienRespSet('${u.id}',this.checked)"> ${E(u.nom)} <small class=mut>(${E(RL[u.role]||u.role)})</small></label>`).join(''):'<p class=mut>Aucun utilisateur disponible.</p>'}</div>`};
window.bienRespSet=function(id,v){if(!me||!(['admin','pasteur'].includes(me.role)||GL(['biens'],'edit')))return;const u=db.users.find(x=>x.id===id);if(!u)return;u.respBiens=!!v;log('Responsable Gestion des Biens : '+u.nom+(v?' désigné':' retiré'));save()};
window.__liveExtra=function(){const R=[];try{if(!me)return R;const L=(db.biens||[]).filter(mine),p=isPas()?L.filter(x=>x.etape==='Pasteur').length:0,r=L.filter(x=>isResp(x)&&['Responsable','Validé'].includes(x.etape)).length,rj=L.filter(x=>x.etape==='Rejeté'&&x.regPar===me.nom).length;
 if(p)R.push(['🏠',p+' bien(s) à vérifier (Pasteur)','biens']);if(r)R.push(['🏠',r+' bien(s) à valider / archiver','biens']);if(rj)R.push(['🏠',rj+' bien(s) rejeté(s) à corriger','biens'])}catch(e){}return R};

/* --- Audit fédéral : lecture seule des biens enregistrés et archivés --- */
window.fedBiensAudit=function(filter){const ses=window._fedSession||{};let r=null;try{r=fedRespById(ses.user)}catch(e){}
 if(r&&!fedCan('biens_audit','view')&&!/bien|audit/i.test(String(r.fedDept||'')))return alert('Le droit « Audit des biens » n’est pas autorisé par l’Admin.');
 filter=typeof filter==='string'?filter:'tous';const code=ses.fed||'ACO';let ch=[];try{ch=fedChurches(code)||[]}catch(e){}
 const all=(db.biens||[]).filter(x=>{const f=fedOf(x);return(f&&nz(f)===nz(code))||ch.some(c=>nz(c)===nz(x.egl))});
 const L=all.filter(x=>filter==='tous'||(filter==='archives'?(x.archive||x.etape==='Archivé'):!(x.archive||x.etape==='Archivé'))).sort((a,b)=>(b.ts||0)-(a.ts||0));
 const box=document.getElementById('fedOut')||document.getElementById('main');if(!box)return;
 box.innerHTML=`<div class=card><h3>🏠 Audit des biens — ${E(code)} <span class=tag>lecture seule</span></h3><p class=mut>Biens enregistrés et archivés des églises liées à cette fédération. ${all.length} bien(s) au total.</p><div class=row style="justify-content:flex-start;gap:6px">${[['tous','Tous'],['circuit','En circuit'],['archives','Archivés']].map(([k,l])=>`<button class="${filter===k?'pri':''}" onclick="fedBiensAudit('${k}')">${l}</button>`).join('')}</div></div>`+(L.length?L.map(x=>{const e=x.etape||(x.archive?'Archivé':'');return `<div class=card><div class=row><b>${E(x.nom||'Bien')}</b><span class=tag>${E((ETQ[e]||'Hors circuit').replace(/^\S+\s/,''))}</span></div><p>Église : <b>${E(x.egl||'—')}</b> · Diacre : ${E(x.diacre||'—')} · ${E(x.etat||'—')} · Établi le ${E(x.date||'—')}${x.archiveDate?` · Archivé le ${E(x.archiveDate)}`:''}</p><p>Observations : ${E(x.obs||'—')}</p>${(x.files||[]).map(f=>`<p>📎 ${E(f.name)} ${f.data?`<a href="${SU(f.data)}" download="${E(f.name)}">Télécharger</a>`:''}</p>`).join('')}${(x.hist||[]).length?`<details><summary>🧾 Historique de validation (${x.hist.length})</summary><ul style="padding-left:18px">${x.hist.slice().reverse().map(h=>`<li><small><b>${E(h.s)}</b> — ${E(h.par)}${h.role?' ('+E(h.role)+')':''}, ${E(h.d)}${h.note?' — '+E(h.note):''}</small></li>`).join('')}</ul></details>`:''}</div>`}).join(''):'<div class=card><p class=mut>Aucun bien pour ce filtre.</p></div>')};

/* --- Fédération bénéficiaire (liste au choix) --- */
window.FEDBEN=function(){const seen=new Set(),out=[];[...(window.FEDDEST||[]),'ACO','MIKIN','Mission de Bandundu','Mission de Kongo Central','Mission de Mai-Ndombe','Association du Kasai Centre','Association de l’Équateur'].forEach(n=>{const k=nz(n);if(k&&k!=='federation'&&!seen.has(k)){seen.add(k);out.push(n)}});return out};

/* --- Statut des membres : « Membre » verrouillé --- */
const FORB=['Inactif','Transféré'];let _lt=0;
window.memberGuard=function(){try{if(!db||!Array.isArray(db.membres))return;db.statutDemandes=db.statutDemandes||[];let back=false;
 db.membres.forEach(m=>{if(m.statut==='Membre'&&!m.lockStatut){m.lockStatut=true;m.lockDate=m.lockDate||iso()}
  else if(m.lockStatut&&FORB.includes(m.statut)){if(!db.statutDemandes.some(d=>d.mid===m.id&&d.demande===m.statut)){db.statutDemandes.push({id:uid(),mid:m.id,nom:m.nom,egl:m.egl||'',demande:m.statut,date:iso(),par:(me&&me.nom)||'Système',ts:Date.now()});try{log('Statut verrouillé : passage de « '+m.nom+' » à « '+m.statut+' » refusé — validation exceptionnelle requise')}catch(e){}}
   m.statut='Membre';m.active=true;back=true}});
 if(back&&me&&Date.now()-_lt>4000){_lt=Date.now();try{toast('🔒','Statut verrouillé','Le statut « Membre » ne peut être changé que par validation exceptionnelle du super administrateur.',()=>{})}catch(e){}}}catch(e){console.warn('memberGuard',e)}};
try{const dv=window.DataVault;if(dv&&typeof dv.beforeSave==='function'){const o=dv.beforeSave;dv.beforeSave=function(){window.memberGuard();return o.apply(this,arguments)}}}catch(e){}
window.memExc=function(mid,st,motif){if(!(me&&me.sup))return alert('⛔ Réservé au super administrateur.');const m=db.membres.find(x=>x.id===mid);if(!m)return alert('Membre introuvable.');if(!motif||!String(motif).trim())return alert('Le motif de la validation exceptionnelle est obligatoire.');
 const old=m.statut;m.statut=st;m.lockStatut=false;m.active=!['Transfert demandé','Transféré','Radié'].includes(st);(m.statutHist=m.statutHist||[]).push({de:old,vers:st,par:me.nom,motif:String(motif).trim(),d:nowS()});
 db.statutDemandes=(db.statutDemandes||[]).filter(d=>!(d.mid===mid&&d.demande===st));log('Validation exceptionnelle : « '+m.nom+' » '+old+' → '+st+' ('+String(motif).trim()+')');save();go('superadmin')};
window.memExcReq=function(id,ok){if(!(me&&me.sup))return;const d=(db.statutDemandes||[]).find(x=>x.id===id);if(!d)return;if(ok){const mo=prompt('Motif de la validation exceptionnelle (obligatoire) :');if(!mo)return;window.memExc(d.mid,d.demande,mo)}else{db.statutDemandes=db.statutDemandes.filter(x=>x.id!==id);log('Demande de changement de statut rejetée : '+d.nom);save();go('superadmin')}};
window.memExcForm=function(){const g=i=>((document.getElementById(i)||{}).value||'').trim();window.memExc(g('me_id'),g('me_s'),g('me_m'))};
const _vs=V.superadmin;if(typeof _vs==='function')V.superadmin=function(){const h=_vs.apply(this,arguments);if(!(me&&me.sup))return h;const P=db.statutDemandes||[],M=(db.membres||[]).filter(m=>m.statut==='Membre'&&m.lockStatut);
 return h+`<div class=card><h3>🔒 Statut des membres — validation exceptionnelle</h3><p class=mut>Un membre enregistré avec le statut « Membre » est verrouillé : ni le système, ni les administrateurs, ni les autres utilisateurs ne peuvent le passer à « Inactif » ou « Transféré ». Seule votre validation exceptionnelle le permet, avec un motif conservé dans l’historique.</p>
 ${P.length?`<h4>Demandes en attente (${P.length})</h4>`+P.map(d=>`<div class=row style="border-bottom:1px solid #eee;padding:6px 0"><span><b>${E(d.nom)}</b> <small class=mut>${E(d.egl)} → ${E(d.demande)} (${E(d.date)}, ${E(d.par)})</small></span><span><button class=ok onclick="memExcReq('${d.id}',true)">✅ Approuver</button> <button class=ko onclick="memExcReq('${d.id}',false)">✖</button></span></div>`).join(''):'<p class=mut>Aucune demande en attente.</p>'}
 <h4>Changer un statut verrouillé</h4><label>Membre</label><select id=me_id>${M.map(m=>`<option value="${m.id}">${E(m.nom)} — ${E(m.egl||'')}</option>`).join('')||'<option value="">Aucun membre verrouillé</option>'}</select><label>Nouveau statut</label><select id=me_s>${['Inactif','Transféré','Transfert demandé','Censuré','Radié','Témoignage'].map(s=>`<option>${s}</option>`).join('')}</select><label>Motif (obligatoire)</label><input id=me_m autocomplete=off><button class=pri onclick="memExcForm()">Valider exceptionnellement</button></div>`};
window.memberGuard();
}catch(e){console.error('V1.9 :',e)}
})();
