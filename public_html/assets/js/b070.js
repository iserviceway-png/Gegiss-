
/* GEGISS V1.47 / V1.48 — Programme structuré du formulaire « Enregistrer un culte » (ajout, aucune fonction existante retirée ni réduite).
   Le formulaire V1.45 (date, type, responsable, prédicateur, horaires, présences, offrandes, dîmes, déroulement…) est conservé
   tel quel ; ce bloc lui ajoute le programme détaillé en deux grandes parties :
     Partie 1 : École du Sabbat (09h00 → 10h30)      Partie 2 : 2e Service (11h20)
   Sécurité propre à ce formulaire (en plus du socle existant : CSP, PBKDF2 salé, anti force brute, déconnexion 20 min,
   nettoyage du balisage actif, matrice Rôles & Actions) :
     - contrôle d'accès revérifié à l'ouverture, à l'enregistrement et à l'affichage (droits « Gestion du culte ») ;
     - session revérifiée (compte actif, non bloqué, session non fermée) avant toute écriture ;
     - validation stricte par liste blanche de caractères, longueurs maximales, format horaire HH:MM, cohérence des heures ;
     - refus du balisage HTML/JS, des schémas javascript:/data:, des attributs on…= et des injections de formule (= + @ en tête) ;
     - échappement systématique à l'affichage et à l'impression ; journal d'audit de chaque création / modification ;
     - anti-répétition : 10 enregistrements maximum par minute et par compte. */
(function(){'use strict';
if(window.__v48)return;window.__v48=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v48 '+l,e)}catch(x){}}};
const ME=()=>{try{return (typeof me!=='undefined'&&me)||null}catch(e){return null}};
const LOG=t=>{try{log(t)}catch(e){}};
const SAVE=()=>{try{save()}catch(e){}};
const CU=()=>Array.isArray(db.cultes)?db.cultes:(db.cultes=[]);
const frd=d=>{const p=String(d||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:(d||'—')};
const egN=()=>{try{return (db.eg&&db.eg.nom)||curEgl()||''}catch(e){return ''}};

/* ---------- Droits et session ---------- */
function act(m,a){const u=ME();if(!u)return false;if(u.role==='admin')return true;try{initActions(u)}catch(e){}return !!(u.actions&&u.actions[m]&&u.actions[m][a])}
function sessionOK(){const u=ME();if(!u||window._sessionClosed)return false;
  try{const ref=(db.users||[]).find(x=>x.id===u.id);if(!ref||ref.blocked||ref.actif===false)return false}catch(e){return false}return true}
function deny(msg){LOG('Sécurité : accès refusé — '+msg);alert('⛔ '+msg)}

/* ---------- Structure exacte du programme ---------- */
const TYPES2=['Culte divin','Sainte-Cène','Culte de consécration','Culte de baptême','Culte spécial','Culte de jeunesse','Autre'];
const P1=[['es_type','Type','fixe','École du Sabbat'],
 ['es_hdeb','Ouverture du programme','time','09:00'],
 ['es_bienv','Mot et souhait de bienvenue','nom'],
 ['es_chOuv',"Chant d'ouverture",'txt'],
 ['es_prOuv',"Prière d'ouverture",'nom'],
 ['es_cantSp','Cantique spécial','txt'],
 ['es_dirProg','Nom du directeur de programme','nom'],
 ['es_interp','Interprète','nom'],
 ['es_rapport','Lecture du rapport (nom)','nom'],
 ['es_prConsec',"Prière de consécration avant l'étude de la leçon",'nom'],
 ['es_chClo','Chant de clôture (École du Sabbat)','txt'],
 ['es_prClo','Prière de clôture (École du Sabbat)','nom'],
 ['es_hfin','Heure de fin de la leçon','time','10:30'],
 ['es_qhm','Quart d’heure missionnaire','nom'],
 ['es_louange','Louanges et adorations (hymnes)','area']];
const P2=[['s2_hdeb','Heure de début','time','11:20'],
 ['s2_annonces','Annonces','area'],
 ['s2_doxo','Doxologie adventiste','txt'],
 ['s2_psaume','Psaume','txt'],
 ['s2_chEns',"Chant d'ensemble",'txt'],
 ['s2_verset','Verset du jour','area'],
 ['s2_theme','Thème du jour','txt'],
 ['s2_type','Type de culte','liste'],
 ['s2_moder','Modérateur du culte','nom'],
 ['s2_fidel','Service de fidélité','nom'],
 ['s2_interp','Interprète','nom'],
 ['s2_prPast','Prière pastorale','nom'],
 ['s2_prBened','Prière de bénédiction','nom'],
 ['s2_organ','Organiste du jour','nom'],
 ['s2_dirMus','Direction musicale','nom'],
 ['s2_diacon','Service du diaconat','nom'],
 ['s2_chorSF','Chorale S.F','nom'],
 ['s2_chorAvOr','Chorale avant orateur','nom'],
 ['s2_chFinal','Chant final','txt']];
const ALLF=[...P1,...P2];
const KEYS=new Set(ALLF.map(f=>f[0]));
window.GEGISS_PROG_CULTE={partie1:P1.map(f=>f[1]),partie2:P2.map(f=>f[1])};

/* ---------- Validation stricte (liste blanche) ---------- */
const MAX={nom:120,txt:160,area:1500,liste:60,time:5,fixe:30};
const RX_NOM=/^[\p{L}\p{M}0-9 .,'’()\-\/&]*$/u;
const RX_TXT=/^[\p{L}\p{M}\p{N} \n.,;:!?'’"«»()\[\]\-–—\/&+°#%*…]*$/u;
const RX_TIME=/^([01]\d|2[0-3]):[0-5]\d$/;
const BAD=[/<|>/,/javascript\s*:/i,/vbscript\s*:/i,/data\s*:\s*text/i,/\bon\w+\s*=/i,/[{}`\\]/,/__proto__|constructor\s*\[|prototype\s*\[/i];
function clean(v){return String(v==null?'':v).normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'').replace(/\r\n?/g,'\n').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim()}
function check(f,v){const [,l,t]=f;if(t==='fixe')return '';if(v==='')return '';
  if(v.length>(MAX[t]||160))return l+' : '+(MAX[t]||160)+' caractères maximum.';
  if(t==='time')return RX_TIME.test(v)?'':l+' : format attendu HH:MM (ex. 09:00).';
  if(BAD.some(r=>r.test(v)))return l+' : caractères ou contenu interdits (balises, scripts, accolades).';
  if(/^[=+@\-\t]/.test(v)&&!/^-\s?\p{L}/u.test(v))return l+' : ne doit pas commencer par = + @ (protection contre l’injection de formule).';
  if(t==='nom'&&!RX_NOM.test(v))return l+' : seuls les lettres, chiffres, espaces et . , \' - ( ) / & sont acceptés.';
  if((t==='txt'||t==='area'||t==='liste')&&!RX_TXT.test(v))return l+' : contient des caractères non autorisés.';
  if(t==='liste'&&!TYPES2.includes(v))return l+' : valeur hors liste.';
  return ''}
const mn=t=>{const m=RX_TIME.exec(t||'');return m?(+m[1])*60+(+t.slice(3)):null};
function collect(){const vals={},errs=[];let first=null;
  ALLF.forEach(f=>{const el=G('v48_'+f[0]);let v=f[2]==='fixe'?f[3]:clean(el?el.value:'');
    const e=check(f,v);if(el)el.classList.toggle('v48bad',!!e);if(e){errs.push(e);if(!first)first=el}else vals[f[0]]=v});
  const a=mn(vals.es_hdeb),b=mn(vals.es_hfin),c=mn(vals.s2_hdeb);
  if(a!=null&&b!=null&&b<=a){errs.push('Partie 1 : l’heure de fin de la leçon doit être après l’ouverture du programme.');first=first||G('v48_es_hfin');safe(()=>G('v48_es_hfin').classList.add('v48bad'),'m1')}
  if(b!=null&&c!=null&&c<b){errs.push('Partie 2 : le 2e Service doit commencer après la fin de l’École du Sabbat.');first=first||G('v48_s2_hdeb');safe(()=>G('v48_s2_hdeb').classList.add('v48bad'),'m2')}
  return {vals,errs,first}}
/* contrôle complémentaire des champs texte du formulaire V1.45 (sans les modifier) */
const BASE_TXT=[['respo','Ancien / responsable du culte','nom'],['predic','Prédicateur / orateur','nom'],['theme','Thème du message','txt'],['deroul','Déroulement / faits marquants','area']];
function checkBase(){const errs=[];BASE_TXT.forEach(f=>{const el=G('v46c_'+f[0]);if(!el)return;const v=clean(el.value);el.value=v;
  const e=check([f[0],f[1],f[2]],v);el.classList.toggle('v48bad',!!e);if(e)errs.push(e)});return errs}

/* ---------- Anti-répétition ---------- */
const hits=[];function rateOK(){const n=Date.now();while(hits.length&&n-hits[0]>60000)hits.shift();if(hits.length>=10)return false;hits.push(n);return true}

/* ---------- Style ---------- */
safe(()=>{if(G('v48css'))return;const s=document.createElement('style');s.id='v48css';s.textContent=`
.v48prog{margin-top:12px;border-top:2px solid var(--pri,#1e3a5f);padding-top:8px}
.v48prog details{border:1px solid rgba(0,0,0,.12);border-radius:10px;padding:8px 10px;margin:8px 0;background:rgba(30,58,95,.03)}
.v48prog summary{cursor:pointer;font-weight:700;font-size:1.02em;padding:4px 0}
.v48prog summary small{font-weight:400;opacity:.75;margin-left:6px}
.v48prog label{font-size:.88em}
.v48bad{outline:2px solid #c0392b!important;background:#fff3f2!important}
.v48err{color:#c0392b;font-size:.9em;margin:6px 0;white-space:pre-line}
.v48tbl{width:100%;border-collapse:collapse;margin:6px 0}.v48tbl td{border-bottom:1px solid rgba(0,0,0,.08);padding:4px 6px;vertical-align:top}
.v48tbl td:first-child{width:45%;opacity:.85}.v48h{background:rgba(30,58,95,.08);font-weight:700}`;document.head.appendChild(s)},'css');

/* ---------- Rendu des champs ---------- */
function members(){try{return (typeof own==='function'?own(db.membres||[]):(db.membres||[])).filter(m=>m&&m.nom&&!['Radié','Transféré'].includes(m.statut)).map(m=>String(m.nom)).slice(0,2000)}catch(e){return []}}
function field(f,p){const [k,l,t,def]=f;const raw=p[k]!=null?p[k]:(def||'');const v=E(raw);
  const ml=MAX[t]||160;
  if(t==='fixe')return `<div><label>${E(l)}</label><input id=v48_${k} value="${E(def)}" readonly></div>`;
  if(t==='time')return `<div><label>${E(l)}</label><input id=v48_${k} type=time value="${v}"></div>`;
  if(t==='area')return `<div style="grid-column:1/-1"><label>${E(l)}</label><textarea id=v48_${k} rows=2 maxlength=${ml}>${v}</textarea></div>`;
  if(t==='liste')return `<div><label>${E(l)}</label><select id=v48_${k}><option value="">—</option>${TYPES2.map(o=>`<option${o===raw?' selected':''}>${E(o)}</option>`).join('')}</select></div>`;
  return `<div><label>${E(l)}</label><input id=v48_${k} type=text maxlength=${ml} autocomplete=off ${t==='nom'?'list=v48mem':''} value="${v}"></div>`}
function lastProg(){const L=CU().filter(c=>c&&c.prog).sort((a,b)=>String(b.date).localeCompare(String(a.date)));return L[0]?L[0].prog:null}
function block(p){const n=k=>ALLF.filter(f=>f[0].startsWith(k)&&f[2]!=='fixe'&&p[f[0]]).length;
  return `<div class=v48prog id=v48prog><div class=row><h3 style="margin:0">📋 Programme du culte</h3>
   ${lastProg()?`<button type=button onclick="v48CopyLast()" title="Reprendre le programme du dernier culte enregistré">↺ Reprendre le dernier programme</button>`:''}</div>
   <details open><summary>Partie 1 : École du Sabbat <small>09h00 → 10h30 · ${n('es_')}/${P1.length-1} renseignés</small></summary><div class=v46grid2>${P1.map(f=>field(f,p)).join('')}</div></details>
   <details open><summary>Partie 2 : 2e Service <small>11h20 · ${n('s2_')}/${P2.length} renseignés</small></summary><div class=v46grid2>${P2.map(f=>field(f,p)).join('')}</div></details>
   <datalist id=v48mem>${members().map(m=>`<option value="${E(m)}">`).join('')}</datalist>
   <div id=v48err class=v48err></div></div>`}

/* ---------- Extension du formulaire « Enregistrer un culte » ---------- */
const oForm=window.v46CulteForm;
if(typeof oForm==='function'){
  window.v46CulteForm=function(id){
    if(!sessionOK())return deny('Session expirée ou compte inactif : reconnectez-vous.');
    const r=oForm.apply(this,arguments);
    safe(()=>{const m=G('v46cf');if(!m||G('v48prog'))return;const c=id?CU().find(x=>x.id===id):null;
      const grid=m.querySelector('.v46grid2');if(!grid)return;grid.insertAdjacentHTML('afterend',block((c&&c.prog)||{}));
      const th=G('v46c_theme'),t2=G('v48_s2_theme');
      if(th&&t2)t2.addEventListener('input',()=>{if(!th.value.trim()||th.dataset.v48sync){th.value=t2.value;th.dataset.v48sync=1}});
      m.querySelectorAll('[id^=v48_]').forEach(el=>el.addEventListener('input',()=>el.classList.remove('v48bad')))},'form');
    return r};
}
window.v48CopyLast=function(){const p=lastProg();if(!p)return;ALLF.forEach(f=>{if(f[2]==='fixe'||p[f[0]]==null)return;const el=G('v48_'+f[0]);if(!el)return;
    if(f[2]==='time'||!String(el.value).trim())el.value=p[f[0]]});
  const e=G('v48err');if(e)e.textContent='Programme du dernier culte repris dans les champs vides : vérifiez avant d’enregistrer.'};

/* ---------- Extension de l'enregistrement ---------- */
const oSave=window.v46CulteSave;
if(typeof oSave==='function'){
  window.v46CulteSave=function(id){
    if(!G('v48prog'))return oSave.apply(this,arguments);
    const isEd=!!id;
    if(!sessionOK())return deny('Session expirée ou compte inactif : reconnectez-vous.');
    if(!act('gcultes',isEd?'edit':'add'))return deny('Droit « '+(isEd?'Modifier':'Ajouter')+' » non accordé pour la Gestion du culte.');
    const {vals,errs,first}=collect();const eb=checkBase();const all=[...eb,...errs];
    const box=G('v48err');
    if(all.length){if(box)box.textContent='Corrigez avant d’enregistrer :\n• '+all.join('\n• ');try{(first||document.querySelector('.v48bad')).focus()}catch(e){}return}
    if(!rateOK())return deny('Trop d’enregistrements en une minute. Patientez un instant.');
    const before=new Set(CU().map(x=>x.id));const old=isEd?CU().find(x=>x.id===id):null;const ts0=old?old.modTs:null;
    oSave.apply(this,arguments);
    const rec=isEd?CU().find(x=>x.id===id):CU().find(x=>x&&!before.has(x.id));
    if(!rec||(isEd&&rec.modTs===ts0))return;            /* enregistrement refusé par la validation V1.45 : rien n'est écrit */
    const prog={};Object.keys(vals).forEach(k=>{if(KEYS.has(k))prog[k]=vals[k]});
    const prev=rec.prog?JSON.stringify(rec.prog):'';
    rec.prog=prog;rec.progMaj=Date.now();rec.progPar=(ME()||{}).nom||'';rec.upd=Date.now();
    SAVE();LOG('Programme du culte '+(prev?'modifié':'enregistré')+' : '+rec.date+' ('+(rec.type||'')+') — '+Object.keys(prog).length+' champs');
  };
}

/* ---------- Affichage et impression du programme ---------- */
function rows(P,p){return P.filter(f=>p[f[0]]).map(f=>`<tr><td>${E(f[1])}</td><td style="white-space:pre-wrap">${E(f[2]==='time'?String(p[f[0]]).replace(':','h'):p[f[0]])}</td></tr>`).join('')}
function progHTML(c){const p=c.prog||{};const r1=rows(P1,p),r2=rows(P2,p);if(!r1&&!r2)return '';
  return `<table class=v48tbl><tr class=v48h><td colspan=2>Partie 1 : École du Sabbat</td></tr>${r1||'<tr><td colspan=2>—</td></tr>'}<tr class=v48h><td colspan=2>Partie 2 : 2e Service</td></tr>${r2||'<tr><td colspan=2>—</td></tr>'}</table>`}
const oView=window.v46CulteView;
if(typeof oView==='function'){
  window.v46CulteView=function(id){const r=oView.apply(this,arguments);
    safe(()=>{const m=G('v46cv');if(!m||!act('gcultes','view'))return;const c=CU().find(x=>x.id===id);if(!c||!c.prog)return;
      const h=progHTML(c);if(!h)return;const rowsEl=m.querySelectorAll('.row');const last=rowsEl[rowsEl.length-1];
      const html=`<div class=v48prog><div class=row><h3 style="margin:0">📋 Programme du culte</h3><button type=button onclick="v48Print('${E(c.id)}')">🖨 Imprimer le programme</button></div>${h}</div>`;
      if(last&&last!==m.querySelector('.row'))last.insertAdjacentHTML('beforebegin',html);else m.insertAdjacentHTML('beforeend',html)},'view');
    return r};
}
window.v48Print=function(id){if(!act('gcultes','view'))return deny('Consultation non autorisée.');const c=CU().find(x=>x.id===id);if(!c)return;
  const html=`<h2>${E(egN())}</h2><h3>Programme du culte — ${E(frd(c.date))}</h3><p>${E(c.type||'')}${c.predic?' · Orateur : '+E(c.predic):''}${c.theme?' · Thème : '+E(c.theme):''}</p>${progHTML(c)}`;
  LOG('Impression du programme du culte '+c.date);
  try{if(typeof printDoc==='function')return printDoc(html)}catch(e){}const w=window.open('','_blank');if(w){w.document.write('<meta charset=utf-8><title>Programme</title>'+html);w.document.close();w.print()}};

/* ---------- V1.48 : même programme dans « Statistiques secrétariat → Enregistrer un culte » (même registre db.cultes) ---------- */
function checkBaseP(pre){const errs=[];BASE_TXT.forEach(f=>{const el=G(pre+f[0]);if(!el)return;const v=clean(el.value);el.value=v;
  const e=check([f[0],f[1],f[2]],v);el.classList.toggle('v48bad',!!e);if(e)errs.push(e)});return errs}
const oFrm=window.frm;
if(typeof oFrm==='function'&&!oFrm.__v48){
  const w=function(m,id){
    if(m==='statsSec'&&!sessionOK())return deny('Session expirée ou compte inactif : reconnectez-vous.');
    const r=oFrm.apply(this,arguments);
    if(m==='statsSec')safe(()=>{if(G('v48prog'))return;const btn=[...document.querySelectorAll('#main button')].find(b=>/sv\('statsSec'/.test(b.getAttribute('onclick')||''));
      if(!btn)return;const row=btn.closest('.row')||btn;const c=id?CU().find(x=>x.id===id):null;
      row.insertAdjacentHTML('beforebegin',block((c&&c.prog)||{}));
      const th=G('f_theme'),t2=G('v48_s2_theme');
      if(th&&t2)t2.addEventListener('input',()=>{if(!th.value.trim()||th.dataset.v48sync){th.value=t2.value;th.dataset.v48sync=1}});
      document.querySelectorAll('#v48prog [id^=v48_]').forEach(el=>el.addEventListener('input',()=>el.classList.remove('v48bad')))},'frm statsSec');
    return r};
  w.__v48=1;Object.keys(oFrm).forEach(k=>{try{w[k]=oFrm[k]}catch(e){}});window.frm=w;
}
const oSv=window.sv;
if(typeof oSv==='function'&&!oSv.__v48){
  const w=function(m,id){
    if(m!=='statsSec'||!G('v48prog'))return oSv.apply(this,arguments);
    if(!sessionOK())return deny('Session expirée ou compte inactif : reconnectez-vous.');
    if(!act('statsSec',id?'edit':'add')&&!act('gcultes',id?'edit':'add'))return deny('Droit « '+(id?'Modifier':'Ajouter')+' » non accordé pour l’enregistrement des cultes.');
    const {vals,errs,first}=collect();const all=[...checkBaseP('f_'),...errs];const box=G('v48err');
    if(all.length){if(box)box.textContent='Corrigez avant d’enregistrer :\n• '+all.join('\n• ');try{(first||document.querySelector('.v48bad')).focus()}catch(e){}return}
    if(!rateOK())return deny('Trop d’enregistrements en une minute. Patientez un instant.');
    const before=new Set(CU().map(x=>x.id));const progEl=G('v48prog');
    const r=oSv.apply(this,arguments);
    if(progEl&&document.contains(progEl))return r;      /* enregistrement refusé par les contrôles existants : rien n'est écrit */
    const rec=id?CU().find(x=>x.id===id):CU().find(x=>x&&!before.has(x.id));if(!rec)return r;
    const prog={};Object.keys(vals).forEach(k=>{if(KEYS.has(k))prog[k]=vals[k]});const had=!!rec.prog;
    rec.prog=prog;rec.progMaj=Date.now();rec.progPar=(ME()||{}).nom||'';rec.upd=Date.now();
    SAVE();LOG('Programme du culte '+(had?'modifié':'enregistré')+' (Statistiques secrétariat) : '+rec.date+' — '+Object.keys(prog).length+' champs');
    return r};
  w.__v48=1;Object.keys(oSv).forEach(k=>{try{w[k]=oSv[k]}catch(e){}});window.sv=w;
}
})();

