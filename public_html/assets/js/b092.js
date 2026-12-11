
/* ===== GEGISS V1.60 — durcissement : impression des cartes réservée au Super Admin, QR désactivé par défaut,
   scanner réservé, nettoyage des comptes factices du Circuit courrier. Aucune structure modifiée. ===== */
(function(){
 const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
 const isSup=()=>{const m=ME();return !!(m&&m.sup)};
 const denyPrint=()=>{try{log('Impression de carte refusée (réservée au Super Admin)')}catch(e){}alert('⛔ L’impression des cartes de membre est réservée au Super Admin.')};
 /* 1. impression de carte : Super Admin seul (le plus externe) */
 ['v17Card','v17CardsAll'].forEach(k=>{const o=window[k];if(typeof o!=='function'||o.__v60)return;const w=function(){if(!isSup())return denyPrint();return o.apply(this,arguments)};w.__v60=1;window[k]=w});
 const op=window.cardPrint;
 const st=document.createElement('style');st.textContent='body:not(.gsup) [onclick*="v17Card"],body:not(.gsup) #v17cardb,body:not(.gsup) [onclick="print()"]{display:none!important}';document.head.appendChild(st);
 setInterval(()=>{try{document.body.classList.toggle('gsup',isSup())}catch(e){}},400);
 /* 2. scanner du personnel : permission qrScan */
 const hasP=k=>{const m=ME();return !!(m&&(m.role==='admin'||(Array.isArray(m.perms)&&m.perms.includes(k))))};
 const scan=function(){if(!hasP('qrScan')){try{log('QR : ouverture du scanner refusée')}catch(e){}return alert('⛔ Le scanner de cartes est réservé aux utilisateurs autorisés.')}return window.gqScan&&window.gqScan()};
 /* « Scanner ma carte » (membre, sur sa propre carte, QR actif + signature vérifiée) reste celui de V1.33 ; gqScan (personnel) garde la permission qrScan */
 window.v21QrUI=window.v33Scan;
 /* 3. QR inactif par défaut pour tout membre (nouveau ou existant) */
 function qrDefault(){try{let ch=false;(db.membres||[]).forEach(m=>{if(m&&typeof m.qrOn!=='boolean'){m.qrOn=false;ch=true}});if(ch)save()}catch(e){}}
 setTimeout(qrDefault,1200);setInterval(qrDefault,8000);
 /* 4. nettoyage des comptes fictifs / générés pour le Circuit courrier (sauvegardés, restaurables) */
 function purge(){try{
  if(typeof db==='undefined'||!db||!ME()||ME().role!=='admin')return;
  db.set=db.set||{};if(db.set.cwPurge60)return;
  const fr=Array.isArray(db.fedResp)?db.fedResp:[];
  const gone=fr.filter(r=>r&&(String(r.poste||'').startsWith('cw_')||String(r.id||'').startsWith('cw_')||r.cwActor));
  const ids=new Set(gone.map(r=>r.id));
  db.cwPurgeArchive=(db.cwPurgeArchive||[]).concat(gone.map(r=>({...r,pw:undefined,purgeLe:new Date().toISOString()})));
  db.fedResp=fr.filter(r=>!ids.has(r.id));
  const c=db.courrier||{};
  ['courrier_directeurs','courrier_secretaires'].forEach(k=>{if(Array.isArray(c[k]))c[k]=c[k].filter(x=>!(x&&(ids.has(x.user_id)||!x.user_id&&x.created_at&&false)))});
  (db.fedGroups||[]).forEach(g=>{if(Array.isArray(g.members))g.members=g.members.filter(id=>!ids.has(id))});
  db.set.cwPurge60=Date.now();
  try{log('Nettoyage : '+gone.length+' compte(s) fictif(s) du Circuit courrier supprimé(s)')}catch(e){}
  save();
 }catch(e){console.warn('purge courrier',e)}}
 setTimeout(purge,1500);setInterval(purge,10000);

 /* 5. « Nouveau culte / réunion » : formulaire entièrement vide (les deux autres blocs restent intacts) */
 function wrapCulte(){const o=window.gcEvForm;if(typeof o!=='function'||o.__v60)return;
  const w=function(id){const r=o.apply(this,arguments);
   if(!id&&!arguments[1]){try{['ge_date','ge_h','ge_fin','ge_tit','ge_th','ge_lieu','ge_predx','ge_note'].forEach(k=>{const e=document.getElementById(k);if(e)e.value=''});
    ['ge_type','ge_pred','ge_st'].forEach(k=>{const e=document.getElementById(k);if(!e)return;if(![...e.options].some(x=>x.value===''))e.insertBefore(new Option('— Choisir —',''),e.firstChild);e.value=''});
    const er=document.getElementById('gcErr');if(er)er.textContent=''}catch(e){}}
   return r};w.__v60=1;window.gcEvForm=w}
 setTimeout(wrapCulte,800);setInterval(wrapCulte,2000);

 /* 6. pied de page strictement identique sur toutes les pages */
 const FT='© 2026 Ir IssaCanoe, Gegiss tout droits réservés.<br><a href="mailto:Issacano@gmail.com">Issacano@gmail.com</a> | <a href="tel:+243814157638">+243 814 157 638</a><br>Gegiss V1.0.0.1';
 function ensureFoot(){try{const fs=document.querySelectorAll('footer,.lfoot');
  if(fs.length){fs.forEach(f=>{if(f.innerHTML!==FT)f.innerHTML=FT});return}
  const r=document.getElementById('root');if(!r)return;const l=r.querySelector('.login');
  const d=document.createElement('div');d.className='lfoot';d.innerHTML=FT;
  if(l){l.classList.add('hasft');l.appendChild(d)}else r.appendChild(d)}catch(e){}}
 setInterval(ensureFoot,600);setTimeout(ensureFoot,300);
})();
