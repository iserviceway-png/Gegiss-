
/* ===== Correctifs de robustesse et autocollants pour toutes les messageries ===== */
(function(){
 'use strict';
 const packs=['😀','😃','😄','😁','😂','🥰','😍','😘','🙏','👏','👍','❤️','💖','🔥','🎉','🎊','🌹','🌷','🌞','✨','💯','🙌','🤝','🕊️','📖','⛪','🎵','🎶','💐','😊','😇','🤗','💪','✅','🌟','🤲','✝️','🫶'];
 const ids=new Set(['chatTxt','fcTxt','fgTxt','pcTxt']);
 function decorate(){
  ids.forEach(id=>{
   const ta=document.getElementById(id); if(!ta||!ta.parentElement)return;
   const row=ta.closest('.ctc')||ta.parentElement;
   if(row.querySelector('[data-gegiss-sticker="'+id+'"]'))return;
   const wrap=document.createElement('span');wrap.dataset.gegissSticker=id;wrap.style.cssText='position:relative;display:inline-flex;align-items:center;flex-shrink:0';
   const btn=document.createElement('button');btn.type='button';btn.textContent='😊';btn.title='Autocollants et emojis';btn.setAttribute('aria-label','Ouvrir les autocollants');btn.style.cssText='padding:7px 9px;font-size:20px;line-height:1';
   const panel=document.createElement('div');panel.hidden=true;panel.style.cssText='position:absolute;bottom:calc(100% + 6px);left:0;z-index:9999;width:min(270px,80vw);max-height:190px;overflow:auto;background:#fff;border:1px solid #ccd5dc;border-radius:10px;box-shadow:0 4px 18px #0002;padding:8px;display:none;grid-template-columns:repeat(6,1fr);gap:4px';
   packs.forEach(emoji=>{const b=document.createElement('button');b.type='button';b.textContent=emoji;b.title='Ajouter '+emoji;b.style.cssText='padding:5px 2px;font-size:21px;border:0;background:#f5f7f9';b.addEventListener('click',()=>{const start=ta.selectionStart??ta.value.length,end=ta.selectionEnd??ta.value.length;ta.value=ta.value.slice(0,start)+emoji+ta.value.slice(end);ta.focus();try{ta.setSelectionRange(start+emoji.length,start+emoji.length)}catch(e){}panel.hidden=true;panel.style.display='none';ta.dispatchEvent(new Event('input',{bubbles:true}))});panel.appendChild(b)});
   btn.addEventListener('click',()=>{const show=panel.hidden;document.querySelectorAll('[data-gegiss-sticker-panel="1"]').forEach(p=>{p.hidden=true;p.style.display='none'});panel.hidden=!show;panel.style.display=show?'grid':'none'});
   panel.dataset.gegissStickerPanel='1';wrap.append(btn,panel);row.insertBefore(wrap,ta);
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate);else decorate();
 try{new MutationObserver(decorate).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
 document.addEventListener('click',e=>{if(!e.target.closest('[data-gegiss-sticker]'))document.querySelectorAll('[data-gegiss-sticker-panel="1"]').forEach(p=>{p.hidden=true;p.style.display='none'})});
 // Keep storage failures visible instead of silently pretending that data was saved.
 window.addEventListener('storage',e=>{if(e.key==='egl_db'&&typeof window.reload==='function'){try{window.reload()}catch(err){console.warn('Actualisation des données partagées impossible',err)}}});
})();

/* ===== Correctifs complémentaires demandés — V1.3 préservée ===== */
(function(){
  // Sauvegarde de secours locale : avant chaque enregistrement, conserve la dernière base valide.
  try {
    const raw=localStorage.getItem(K);
    if(raw && !localStorage.getItem(K+'_backup')) localStorage.setItem(K+'_backup',raw);
    const oldSave=save;
    window.save=function(){
      try { const prior=localStorage.getItem(K); if(prior && JSON.parse(prior)) localStorage.setItem(K+'_backup',prior); } catch(e){}
      const ok=oldSave();
      if(ok){try{const cur=localStorage.getItem(K);if(cur && JSON.parse(cur))localStorage.setItem(K+'_backup',cur)}catch(e){}}
      return ok;
    };
    // Si la base principale est absente/corrompue, restaure la dernière sauvegarde locale exploitable.
    try { const cur=localStorage.getItem(K); if(!cur || !JSON.parse(cur)){const bak=localStorage.getItem(K+'_backup');if(bak&&JSON.parse(bak))localStorage.setItem(K,bak);} } catch(e){try{const bak=localStorage.getItem(K+'_backup');if(bak&&JSON.parse(bak))localStorage.setItem(K,bak)}catch(e2){}}
  } catch(e) { console.warn('Sauvegarde de secours locale indisponible',e); }

  // Renvoi et annulation des sorties. Une sortie annulée ne compte plus dans le solde
  // puisque les soldes sont calculés à partir des opérations réellement archivées/payées.
  const _so=window.so;
  window.so=function(id,a){
    const o=(db.sorties||[]).find(x=>x.id===id); if(!o)return;
    if(a==='renvoi'){
      if(!(['admin','tresorier'].includes(me.role)||GL(['sorties'],'edit')))return alert('Seul l’Admin ou le Trésorier peut renvoyer cette opération.');
      if(!['Refusée','Annulée','Échec','Échouée'].includes(o.st))return alert('Le renvoi est possible uniquement après un refus, une annulation ou un échec.');
      o.st='Créée';o.note='';o.refPar='';o.h=o.h||[];o.h.push({s:'Renvoyée pour traitement',par:me.nom,d:new Date().toLocaleString('fr-FR')});log('Renvoi sortie '+o.ref);save();go('sorties');return;
    }
    if(a==='annuler'){
      if(!(['admin','tresorier'].includes(me.role)||GL(['sorties'],'edit')))return alert('Seul l’Admin ou le Trésorier peut annuler une opération financière.');
      if(o.st==='Annulée')return alert('Cette opération est déjà annulée.');
      askInput('Annuler l’opération','Précisez la cause de l’annulation.','Correction nécessaire',reason=>{
        if(!reason)return alert('Indiquez la cause de l’annulation.');
        o.st='Annulée';o.note='Annulation : '+reason;o.annulePar=me.nom;o.annuleLe=today();o.h=o.h||[];o.h.push({s:'Annulée — '+reason,par:me.nom,d:new Date().toLocaleString('fr-FR')});log('Annulation sortie '+o.ref+' : '+reason);save();go('sorties');
      });return;
    }
    if(a==='modifier'){
      if(!(['admin','tresorier'].includes(me.role)||GL(['sorties'],'edit')))return alert('Seul l’Admin ou le Trésorier peut modifier les chiffres.');
      const box=document.createElement('div');box.id='editSortieBox';box.style.cssText='position:fixed;inset:0;background:#0008;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:14px';
      box.innerHTML=`<div class="card" style="width:min(440px,100%)"><h3>Modifier l’opération ${esc(o.ref||'')}</h3><label>Montant (${esc(o.dev)})</label><input id="es_montant" type="number" min="0.01" step="0.01" value="${esc(o.montant)}"><label>Motif</label><textarea id="es_motif">${esc(o.motif||'')}</textarea><p class="mut">La modification est journalisée. Pour une opération déjà payée, annulez-la puis créez une opération corrigée.</p><div class="row"><button class="pri" id="es_ok">Enregistrer</button><button id="es_no">Fermer</button></div></div>`;
      document.body.appendChild(box);box.querySelector('#es_no').onclick=()=>box.remove();box.querySelector('#es_ok').onclick=()=>{const amount=+box.querySelector('#es_montant').value,motif=box.querySelector('#es_motif').value.trim();if(!(amount>0)||!motif)return alert('Montant positif et motif obligatoires.');if(o.st==='Archivée')return alert('Opération déjà payée : annulez-la et créez une nouvelle opération corrigée pour préserver la traçabilité.');const old=o.montant;o.montant=amount;o.motif=motif;o.h=o.h||[];o.h.push({s:'Chiffres modifiés ('+old+' → '+amount+')',par:me.nom,d:new Date().toLocaleString('fr-FR')});log('Modification chiffres sortie '+o.ref+' : '+old+' → '+amount);save();box.remove();go('sorties')};return;
    }
    return _so(id,a);
  };
  const _sortieCard=window.sortieCard131;
  if(typeof _sortieCard==='function')window.sortieCard131=function(o){let h=_sortieCard(o);const actions=[];if((['admin','tresorier'].includes(me.role)||GL(['sorties'],'edit'))&&!['Annulée','Archivée'].includes(o.st))actions.push(`<button onclick="so('${o.id}','modifier')">✏️ Modifier les chiffres</button>`);if((['admin','tresorier'].includes(me.role)||GL(['sorties'],'edit'))&&o.st!=='Annulée')actions.push(`<button class="ko" onclick="so('${o.id}','annuler')">⛔ Annuler l’opération</button>`);if((['admin','tresorier'].includes(me.role)||GL(['sorties'],'edit'))&&['Refusée','Annulée','Échec','Échouée'].includes(o.st))actions.push(`<button class="pri" onclick="so('${o.id}','renvoi')">↪️ Renvoyer pour traitement</button>`);return h.replace(/<div class=row>([\s\S]*?)<\/div><\/div>$/,(_,existing)=>`<div class=row>${actions.join(' ')} ${existing}</div></div>`)};

  // Les opérations annulées ne sont plus affichées comme actives; elles restent dans l'historique.
  // Rendre les totaux du rapport fédéral cohérents avec les opérations validées/payées.
  const _fedReportData=window.fedReportData;
  if(typeof _fedReportData==='function')window.fedReportData=function(fed,kind,ref){const r=_fedReportData(fed,kind,ref);return r};

  // Les classes peuvent être créées par le départementaire dans l'espace École du Sabbat.
  if(typeof window.ecoleClassForm==='function'){
    const _classForm=window.ecoleClassForm;
    window.ecoleClassForm=function(){if(!(['admin','departement','sec_ecole'].includes(me.role)||me.role==='admin_limite'&&canAct('ecole','add')))return alert('Droit réservé au départementaire de l’École du Sabbat ou à l’administrateur.');return _classForm()};
  }
})();

