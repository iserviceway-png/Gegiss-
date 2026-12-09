
/* ===== V1.11 : dossier d'archivage des biens, copie trésorerie, historique intégral ===== */
(function(){
try{
const E=window.esc||(x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const nz=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const iso=()=>new Date().toISOString().slice(0,10);
const nowS=()=>new Date().toLocaleString('fr-FR');
const mk=(id,html)=>{const o=document.getElementById(id);if(o)o.remove();const b=document.createElement('div');b.id=id;b.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px';b.innerHTML=html;document.body.appendChild(b);return b};
const nextRef=(arr,prefix,field)=>{const y=new Date().getFullYear(),re=new RegExp('^'+prefix+'-'+y+'-(\\d+)$');let mx=0;(arr||[]).forEach(a=>{const m=re.exec((a&&a[field])||'');if(m)mx=Math.max(mx,+m[1])});return prefix+'-'+y+'-'+String(mx+1).padStart(4,'0')};
const fedOf=x=>x.federation||(typeof fedOfChurch==='function'?fedOfChurch(x.egl):'')||'';

/* ---------- 1. Archivage d'un bien : signature manuscrite du responsable + dossier complet ---------- */
window.bienArchive=function(id){const x=(db.biens||[]).find(b=>b.id===id);if(!x)return;
 if(x.etape!=='Validé')return alert('Le bien doit d’abord être vérifié par le Pasteur puis validé par le Responsable.');
 if(!(window.bienIsResp&&bienIsResp(x)))return alert('⛔ Seul le Responsable de la Gestion des Biens peut archiver.');
 window._sigDrawn=false;
 mk('bienSigBox',`<div class=card style="width:min(420px,100%);background:var(--card,#fff)"><h3>✍️ Signature du Responsable</h3><p class=mut>Signez avec le doigt ou la souris pour archiver « ${E(x.nom)} ». La signature est conservée dans le dossier d’archive.</p><canvas id=bienSigPad width=360 height=150 style="width:100%;border:1px solid #888;background:#fff;touch-action:none;border-radius:8px"></canvas><div class=row><button onclick="bienSigClear()">Effacer</button><button onclick="document.getElementById('bienSigBox').remove()">Annuler</button><button class=pri onclick="bienSigOk('${id}')">🗄️ Archiver</button></div></div>`);
 const c=document.getElementById('bienSigPad'),g=c.getContext('2d');g.lineWidth=2.2;g.lineCap='round';g.strokeStyle='#111';let on=false;
 const pt=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.addEventListener('pointerdown',e=>{on=true;const [a,b]=pt(e);g.beginPath();g.moveTo(a,b);g.lineTo(a+.1,b+.1);g.stroke();window._sigDrawn=true;try{c.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
 c.addEventListener('pointermove',e=>{if(!on)return;const [a,b]=pt(e);g.lineTo(a,b);g.stroke();e.preventDefault()});
 ['pointerup','pointercancel','pointerleave'].forEach(t=>c.addEventListener(t,()=>{on=false}))};
window.bienSigClear=function(){const c=document.getElementById('bienSigPad');if(!c)return;c.getContext('2d').clearRect(0,0,c.width,c.height);window._sigDrawn=false};
window.bienSigOk=function(id){const c=document.getElementById('bienSigPad');if(!c||!window._sigDrawn)return alert('Veuillez signer avant d’archiver.');const png=c.toDataURL('image/png');document.getElementById('bienSigBox').remove();window.bienArchiveDo(id,png)};
window.bienArchiveDo=function(id,sig){const x=(db.biens||[]).find(b=>b.id===id);if(!x||x.etape!=='Validé'||!(window.bienIsResp&&bienIsResp(x)))return;if(!/^data:image\/png/.test(String(sig||'')))return alert('Signature manuscrite obligatoire.');
 const ref=nextRef(db.archivesBiens,'ARC-BIEN','ref'),trf=nextRef(db.archTreso,'TRF-TRES','refTransfert');
 x.archive=true;x.archiveDate=iso();x.etape='Archivé';x.archiveRef=ref;x.refTransfert=trf;x.respSig={png:sig,par:me.nom,date:nowS()};
 if(window.bienHist)bienHist(x,'Archivé dans la Gestion des Biens — réf. '+ref+' · transfert trésorerie '+trf);
 const rec=JSON.parse(JSON.stringify(x));Object.assign(rec,{ref,refTransfert:trf,bienId:x.id,bienEnregistre:x.nom,diacre:x.diacre,etat:x.etat,pieces:(x.files||[]).map(f=>({name:f.name,data:f.data})),dateOperation:x.date||new Date(x.ts||Date.now()).toLocaleDateString('fr-FR'),archiveDate:iso(),signatureResponsable:{png:sig,par:me.nom,date:nowS()},approbationPasteur:{par:(x.pasVal&&x.pasVal.par)||'—',date:(x.pasVal&&x.pasVal.d)||'—',mention:'Approuvé'},federation:fedOf(x)});
 db.archivesBiens=db.archivesBiens||[];const i=db.archivesBiens.findIndex(a=>a.id===x.id||a.bienId===x.id);if(i>=0)db.archivesBiens[i]=rec;else db.archivesBiens.push(rec);
 db.archTreso=db.archTreso||[];db.archTreso.push({id:'at_'+Date.now().toString(36),type:'Copie d’archive — Gestion des Biens',refTransfert:trf,refArchive:ref,bienId:x.id,nom:x.nom,diacre:x.diacre,etat:x.etat,dateOperation:rec.dateOperation,dateArchivage:rec.archiveDate,responsable:me.nom,pasteur:rec.approbationPasteur.par,egl:x.egl||'',federation:rec.federation,nbPieces:rec.pieces.length,date:nowS(),par:me.nom});
 log('Bien archivé : '+x.nom+' — réf. '+ref+' — copie trésorerie '+trf+' (visible par la fédération liée à l’audit)');
 if(save()!==false){toast('🗄️','Bien archivé','Réf. '+ref+' · copie trésorerie '+trf,()=>{});go('biens')}};

/* ---------- consultation du dossier d'archive ---------- */
const recOf=k=>{const A=db.archivesBiens||[];return A.find(a=>a.bienId===k||a.id===k||a.ref===k)||null};
window.bienArchView=function(k){let r=recOf(k);if(!r){const x=(db.biens||[]).find(b=>b.id===k);if(!x)return alert('Dossier introuvable.');r={...x,bienId:x.id,bienEnregistre:x.nom,pieces:x.files||[],dateOperation:x.date,approbationPasteur:x.pasVal?{par:x.pasVal.par,date:x.pasVal.d,mention:'Approuvé'}:null,signatureResponsable:x.respSig||null,ref:x.archiveRef,refTransfert:x.refTransfert}}
 const P=(r.pieces||r.files||[]).map(f=>{const n=E(f.name||f.n||'fichier'),d=f.data||f.d||'';return /^data:image\//.test(d)?`<div style="margin:4px 0"><img src="${SU(d)}" class=gg-img alt="${n}" style="max-width:100%;max-height:220px;border-radius:8px;cursor:pointer"><br><a href="${SU(d)}" download="${n}">⬇ ${n}</a></div>`:`<p style="margin:4px 0">📎 ${n} ${d?`<a href="${SU(d)}" download="${n}">⬇ Télécharger</a>`:''}</p>`}).join('')||'<span class=mut>Aucune pièce jointe</span>';
 const sg=r.signatureResponsable;const ap=r.approbationPasteur;
 const row=(a,b)=>`<tr><th style="text-align:left;width:42%;vertical-align:top">${a}</th><td>${b}</td></tr>`;
 const H=(r.hist||[]).slice().reverse().map(h=>`<li><small><b>${E(h.s)}</b> — ${E(h.par)}${h.role?' ('+E(h.role)+')':''}, ${E(h.d)}${h.note?' — '+E(h.note):''}</small></li>`).join('');
 const m=mk('bienArchBox',`<div class=card style="width:min(560px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff)"><div class=row><h3 style="margin:0">🗄️ Dossier d’archive</h3><button onclick="document.getElementById('bienArchBox').remove()">Fermer ✕</button></div><div class=tw><table style="width:100%">
 ${row('Numéro de référence',`<b>${E(r.ref||'— (archive ancienne)')}</b>`)}${row('Référence de transfert (trésorerie)',E(r.refTransfert||'—'))}${row('Bien enregistré',E(r.bienEnregistre||r.nom||'—'))}${row('Nom du diacre',E(r.diacre||'—'))}${row('État du bien',E(r.etat||'—'))}${row('Date de l’opération',E(r.dateOperation||'—'))}${row('Date de l’archivage',E(r.archiveDate||'—'))}${row('Pièces jointes',P)}
 ${row('Signature manuscrite du responsable',sg&&sg.png?`<img src="${SU(sg.png)}" alt="Signature" style="max-width:100%;max-height:110px;background:#fff;border:1px solid #ccc;border-radius:6px"><br><small>${E(sg.par||'')} — ${E(sg.date||'')}</small>`:'<span class=mut>—</span>')}
 ${row('Approbation du Pasteur',ap?`✅ ${E(ap.mention||'Approuvé')} par <b>${E(ap.par)}</b> le ${E(ap.date)}`:'<span class=mut>—</span>')}${row('Fédération liée à l’audit',E(r.federation||fedOf(r)||'—'))}</table></div>${H?`<details><summary>🧾 Historique de validation (audit)</summary><ul style="padding-left:18px">${H}</ul></details>`:''}</div>`)};
const scope=a=>!me||(me.role==='admin'&&me.sup)||!a.egl||nz(a.egl)===nz(curEgl());
window.bienArchCard=function(treso){const L=(treso?(db.archTreso||[]):(db.archivesBiens||[]).filter(a=>a.ref)).filter(scope).slice().reverse();
 return `<div class=card><h3>${treso?'🏠 Copies d’archives des biens (transfert trésorerie)':'🗂️ Dossiers d’archive des biens'}</h3>${L.length?`<div class=tw><table><tr><th>${treso?'Réf. transfert':'Réf. archive'}<th>Bien<th>Diacre<th>État<th>Opération<th>Archivage${treso?'<th>Réf. archive':'<th>Réf. transfert'}<th></tr>${L.map(a=>`<tr><td><b>${E(treso?a.refTransfert:a.ref)}</b><td>${E(a.nom||a.bienEnregistre||'—')}<td>${E(a.diacre||'—')}<td>${E(a.etat||'—')}<td>${E(a.dateOperation||'—')}<td>${E(a.dateArchivage||a.archiveDate||'—')}<td>${E(treso?a.refArchive:a.refTransfert)||'—'}<td><button onclick="bienArchView('${E(a.bienId||a.id)}')">👁 Consulter</button>`).join('')}</table></div>`:'<p class=mut>Aucun dossier archivé.</p>'}</div>`};
const _at=V.archT;if(typeof _at==='function')V.archT=function(){return _at.apply(this,arguments)+bienArchCard(true)};

/* ---------- 2. Historique : tout tracer, filtrer par utilisateur ---------- */
window._hf=window._hf||{u:'',q:'',from:'',to:'',arch:false,max:300};
const pT=t=>{const m=String(t||'').match(/(\d+)\/(\d+)\/(\d+)/);return m?new Date(+m[3],+m[2]-1,+m[1]).getTime():0};
const _vh=V.histo;
if(typeof _vh==='function')V.histo=function(){const o=_vh.apply(this,arguments),i=o.indexOf('<div class=card><h4>Historique archivé'),tail=i>=0?o.slice(i):'',f=window._hf;
 const names=[...new Set([...(db.users||[]).map(u=>u.nom),...(db.logs||[]).map(l=>l.u),...(db.logArch||[]).map(a=>a[1])].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 let rows=(db.logs||[]).map(l=>({ts:l.ts||pT(l.t),t:l.t,u:l.u,r:l.r,a:l.a,d:l.d}));if(f.arch)rows=rows.concat((db.logArch||[]).map(a=>({ts:pT(a[0]),t:a[0],u:a[1],r:a[2],a:a[3],d:''})));
 const fr=f.from?new Date(f.from).getTime():0,to=f.to?new Date(f.to).getTime()+86399999:0,q=nz(f.q);
 rows=rows.filter(r=>(!f.u||r.u===f.u)&&(!fr||r.ts>=fr)&&(!to||r.ts<=to)&&(!q||nz(r.a+' '+r.u).includes(q)));
 const cnt={};rows.forEach(r=>{cnt[r.u]=(cnt[r.u]||0)+1});const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>E(k)+' : <b>'+v+'</b>').join(' · ');
 const shown=rows.slice(0,f.max);
 return `<div class=card><h3>Historique des actions</h3><p class=mut>Tous les mouvements sont tracés : connexions, consultations de modules, clics sur les boutons et chaque création, modification ou suppression de données.</p>
 <label>Utilisateur</label><select onchange="histoSet('u',this.value)"><option value="">Tous les utilisateurs</option>${names.map(n=>`<option${f.u===n?' selected':''}>${E(n)}</option>`).join('')}</select>
 <label>Recherche</label><input value="${E(f.q)}" placeholder="Mot-clé dans l’action…" onchange="histoSet('q',this.value)">
 <div class=grid style="grid-template-columns:1fr 1fr;gap:8px"><div><label>Du</label><input type=date value="${E(f.from)}" onchange="histoSet('from',this.value)"></div><div><label>Au</label><input type=date value="${E(f.to)}" onchange="histoSet('to',this.value)"></div></div>
 <label class=ck><input type=checkbox ${f.arch?'checked':''} onchange="histoSet('arch',this.checked)"> Inclure l’historique archivé</label>
 <p><b>${rows.length}</b> mouvement(s)${f.u?' de <b>'+E(f.u)+'</b>':''}.${top&&!f.u?'<br><small class=mut>'+top+'</small>':''}</p>
 ${shown.length?`<div class=tw><table><tr><th>Date<th>Utilisateur<th>Rôle<th>Action<th>Appareil</tr>${shown.map(l=>`<tr><td>${E(l.t)}<td>${E(l.u)}<td>${E(l.r)}<td>${E(l.a)}<td>${E(l.d||'—')}`).join('')}</table></div>${rows.length>shown.length?`<button onclick="histoSet('max',${f.max+300})">Afficher plus (${rows.length-shown.length} restants)</button>`:''}`:'<p class=mut>Aucun mouvement pour ce filtre.</p>'}</div>`+tail};
window.histoSet=function(k,v){window._hf[k]=v;if(k!=='max'&&k!=='arch')window._hf.max=300;const m=document.getElementById('main');if(m)m.innerHTML=V.histo()};

/* navigation + clics + changements de données */
let lastUI=0,saveT=0,lastMsg='',lastMsgT=0;
const note=a=>{if(!me)return;const t=Date.now();if(a===lastMsg&&t-lastMsgT<700)return;lastMsg=a;lastMsgT=t;try{log(a)}catch(e){return}};
const _go=window.go;if(typeof _go==='function')window.go=function(m){try{if(me&&can(m))note('Consultation du module : '+(typeof lab==='function'?lab(m):m))}catch(e){}return _go.apply(this,arguments)};
['pointerdown','keydown','change','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{lastUI=Date.now()},true));
document.addEventListener('click',e=>{lastUI=Date.now();if(!me)return;const el=e.target.closest&&e.target.closest('[onclick],button,a[href],summary,.btn');if(!el||el.id==='gBell')return;
 const h=(el.getAttribute('onclick')||'').replace(/\s+/g,' ').trim();if(/^go\(/.test(h))return;const t=(el.innerText||el.value||el.title||el.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,50);
 note('Action : '+(t||'clic')+(h?' ['+h.slice(0,70)+']':''))},true);
const SK=new Set(['logs','logArch','chat','fchat','trash']),SKF=new Set(['last','lastSeen','hb','ping','online','seen']);
const fp=r=>{try{return JSON.stringify(r,(k,v)=>SKF.has(k)?undefined:(typeof v==='string'&&v.length>300?'#'+v.length+':'+v.slice(0,24):v))}catch(e){return ''}};
const nm=r=>r&&typeof r==='object'?String(r.nom||r.titre||r.ref||r.motif||r.objet||r.libelle||r.name||r.id||'').slice(0,60):String(r);
const snap=()=>{const S={};Object.keys(db||{}).forEach(k=>{if(SK.has(k))return;const v=db[k];if(Array.isArray(v)){const m=new Map(),n=new Map();v.forEach((r,i)=>{const id=(r&&typeof r==='object'&&r.id!=null)?String(r.id):'#'+i;m.set(id,fp(r));n.set(id,nm(r))});S[k]={a:1,m,n}}else if(v&&typeof v==='object')S[k]={a:0,f:fp(v)}});return S};
let SNAP=snap();
window.auditDiff=function(){try{const N=snap(),out=[];Object.keys(N).forEach(k=>{const n=N[k],o=SNAP[k];if(!o||!!o.a!==!!n.a)return;if(n.a){n.m.forEach((f,id)=>{if(!o.m.has(id))out.push('Création dans « '+k+' » : '+(n.n.get(id)||id));else if(o.m.get(id)!==f)out.push('Modification dans « '+k+' » : '+(n.n.get(id)||id))});o.m.forEach((f,id)=>{if(!n.m.has(id))out.push('Suppression dans « '+k+' » : '+(o.n.get(id)||id))})}else if(o.f!==n.f)out.push('Modification de « '+k+' »')});
 SNAP=N;if(!me||Date.now()-lastUI>8000)return;out.slice(0,40).forEach(a=>{try{log(a)}catch(e){}});if(out.length>40)try{log('… et '+(out.length-40)+' autre(s) modification(s) de données')}catch(e){}}catch(e){console.warn('auditDiff',e)}};
try{const dv=window.DataVault;if(dv&&typeof dv.beforeSave==='function'){const o=dv.beforeSave;dv.beforeSave=function(){window.auditDiff();return o.apply(this,arguments)}}}catch(e){}
}catch(e){console.error('V1.11 :',e)}
})();
