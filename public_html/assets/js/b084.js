
/* GEGISS V1.59 — Automatisation GCV, comparaison annuelle du rapport fédéral et listes fédérales dynamiques.
   Les calculs sont dérivés des enregistrements existants ; aucune donnée financière n'est dupliquée. */
(function(){'use strict';
 if(window.__v159)return;window.__v159=1;
 const $=id=>document.getElementById(id);
 const N=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fedList=()=>{let a=[];try{a=(window.gFeds?gFeds():[]).slice()}catch(e){};try{(db.entites||[]).forEach(x=>{if(x&&x.nom)a.push(x.nom)})}catch(e){};try{(db.fedResp||[]).forEach(x=>{if(x&&x.fed)a.push(x.fed)})}catch(e){};let seen=new Set();return a.map(x=>String(x||'').trim()).filter(x=>{let k=N(x);if(!k||k==='federation'||seen.has(k))return false;try{if(window.entGone&&entGone(x))return false}catch(e){}seen.add(k);return true})};
 // Toutes les listes de fédération existantes utilisent les entités enregistrées dans Paramètres.
 const FED_IDS=['pfed','fr_fed','bAudFed','af_fed','depFedPick','cmDest'];
 const FED_LBL=/^\s*(f[eé]d[eé]ration|union|entit[eé])/i;
 const isFedCtl=el=>{if(el.closest&&el.closest('#soCard,#frpBox'))return false;if(FED_IDS.includes(el.id))return true;if(el.dataset&&el.dataset.nofed)return false;const l=((el.previousElementSibling&&el.previousElementSibling.tagName==='LABEL'&&el.previousElementSibling.textContent)||el.getAttribute('aria-label')||'');return FED_LBL.test(l)&&!/(type|graph|tri|p[eé]riode)/i.test(l+el.id)};
 function refreshFedSelect(sel){if(!sel||sel.tagName!=='SELECT'||!isFedCtl(sel))return;
   let list=fedList();const lb=((sel.previousElementSibling&&sel.previousElementSibling.tagName==='LABEL'&&sel.previousElementSibling.textContent)||'');
   /* « Union » → unions seulement ; « Fédération » seule → fédérations seulement ; sinon fédérations + unions (relation conservée) */
   try{if(!FED_IDS.includes(sel.id)){if(/^\s*union/i.test(lb)&&window.unionNames)list=unionNames().filter(x=>N(x)!=='uco'||true);else if(/^\s*f[eé]d[eé]ration\s*\*?\s*$/i.test(lb)&&window.fedNames)list=fedNames()}}catch(e){}
   const fs=window._fedSession;if(fs&&fs.user&&fs.fed!=='UCO'&&fs.fed!=='ALL'){list=fs.fed==='ACOMIKIN'?list.filter(x=>['aco','mikin'].includes(N(x))):list.filter(x=>N(x)===N(fs.fed))}
   if(!list.length)return;const old=sel.value;
   const lead=[...sel.options].filter(o=>['','__all__','ALL','all'].includes(o.value)&&!list.some(x=>N(x)===N(o.textContent)));
   const nh=lead.map(o=>`<option value="${E(o.value)}">${E(o.textContent)}</option>`).join('')+list.map(f=>`<option value="${E(f)}">${E(f)}</option>`).join('');
   if(sel.__fedHtml===nh&&sel.options.length===list.length+lead.length)return; /* anti-boucle MutationObserver */
   sel.innerHTML=nh;sel.__fedHtml=nh;
   if(lead.some(o=>o.value===old)||list.includes(old))sel.value=old;else if(lead.length&&old==='')sel.value='';else{const sf=window._fedSession&&window._fedSession.fed;sel.value=list.includes(sf)?sf:(lead.length?lead[0].value:list[0])}
 }
 /* champs texte « Fédération / Union » → liste déroulante alimentée par Paramètres */
 function upgradeFedInput(inp){if(!inp||inp.tagName!=='INPUT'||inp.type!=='text'||inp.readOnly||inp.__fedUp)return;
   const l=(inp.previousElementSibling&&inp.previousElementSibling.tagName==='LABEL'&&inp.previousElementSibling.textContent)||'';
   if(!(FED_LBL.test(l)||inp.id==='ad_fed')||/(r[oô]le|responsable)/i.test(l+inp.id)||inp.id==='ad_rf')return;
   const sel=document.createElement('select');sel.id=inp.id;sel.className=inp.className;if(inp.getAttribute('style'))sel.setAttribute('style',inp.getAttribute('style'));
   const v=inp.value;inp.__fedUp=1;sel.innerHTML='<option value="">— choisir —</option>'+(v?`<option value="${E(v)}">${E(v)}</option>`:'');
   inp.replaceWith(sel);sel.value=v;refreshFedSelect(sel);if(v&&![...sel.options].some(o=>o.value===v)){sel.insertAdjacentHTML('beforeend',`<option value="${E(v)}">${E(v)}</option>`)}sel.value=v}
 function refreshAllFedSelects(root){const r=root||document;r.querySelectorAll('input[type=text],input:not([type])').forEach(upgradeFedInput);r.querySelectorAll('select').forEach(refreshFedSelect)}
 window.refreshFedUnionLists=()=>refreshAllFedSelects(document);
 let __moBusy=0;const mo=new MutationObserver(()=>{if(__moBusy)return;__moBusy=1;try{refreshAllFedSelects(document)}catch(e){}try{mo.takeRecords()}catch(e){}__moBusy=0});
 function start(){refreshAllFedSelects(document);try{mo.observe(document.body,{childList:true,subtree:true})}catch(e){}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
 // Espace d'interrogation fédéral : remplacer ACO/MIKIN statiques par les entrées Paramètres.
 const oldAdmin=window.adminQueryUI;
 if(typeof oldAdmin==='function'&&!oldAdmin.__v159){const w=function(){const r=oldAdmin.apply(this,arguments);try{refreshAllFedSelects($('root')||document)}catch(e){}return r};w.__v159=1;window.adminQueryUI=w}
 // Rapport fédéral : la comparaison N vs N-1 est ajoutée au résultat généré, dans la zone du rapport imprimable.
 const oldFedReport=window.fedQueryReport;
 if(typeof oldFedReport==='function'&&!oldFedReport.__v159){const w=function(){const ret=oldFedReport.apply(this,arguments);try{const out=$('fedOut'),qf=$('qfed'),a=$('qfrom')?.value,b=$('qto')?.value;if(!out||!a||!b||!/^\d{4}-\d\d-\d\d$/.test(a)||!/^\d{4}-\d\d-\d\d$/.test(b))return ret;
   const f=qf?.value||window._fedSession?.fed||'';const selected=f==='ALL'?fedList():[f];const prevA=String(+a.slice(0,4)-1)+a.slice(4),prevB=String(+b.slice(0,4)-1)+b.slice(4);
   const churchesFor=code=>{try{return window.v26Scope?window.v26Scope(code):(window.fedChurches?fedChurches(code):[])}catch(e){return []}};
   const belongs=(x,cs)=>cs.some(c=>N(c)===N(x.egl||x.eglise||x.nomEglise));
   const amount=(xs,fn)=>xs.filter(fn).reduce((n,x)=>n+(+x.montant||0),0);
   const money=(x)=>String(x.dev||x.devise||'USD').toUpperCase();
   const rows=[];
   selected.forEach(code=>{const cs=churchesFor(code);const inRange=x=>belongs(x,cs)&&String(x.date||'')>=a&&String(x.date||'')<=b;const inPrev=x=>belongs(x,cs)&&String(x.date||'')>=prevA&&String(x.date||'')<=prevB;
     const ent=db.entrees||[],sort=db.sorties||[],camp=db.camp||[];
     const metrics=[
       ['Dîmes',x=>/d[iî]me/i.test(String(x.type||x.cat||''))],['Offrandes',x=>/offrande/i.test(String(x.type||x.cat||''))],['Dons',x=>/don|lib[eé]ralit[eé]/i.test(String(x.type||x.cat||''))],
       ['Entrées',x=>true]
     ];
     metrics.forEach(([name,fn])=>{const src=name==='Entrées'?ent:ent;['USD','CDF','EUR'].forEach(dev=>{const cur=amount(src.filter(inRange),x=>money(x)===dev&&fn(x)),prev=amount(src.filter(inPrev),x=>money(x)===dev&&fn(x));rows.push({fed:code,name:name+' ('+dev+')',cur,prev})})});
     ['USD','CDF','EUR'].forEach(dev=>{const cur=amount(sort.filter(inRange),x=>money(x)===dev&&(!x.st||['Archivée','Validée'].includes(x.st))),prev=amount(sort.filter(inPrev),x=>money(x)===dev&&(!x.st||['Archivée','Validée'].includes(x.st)));rows.push({fed:code,name:'Sorties ('+dev+')',cur,prev});
       const ce=amount(ent.filter(inRange),x=>money(x)===dev&&/banque/i.test(String(x.src||x.source||''))),pe=amount(ent.filter(inPrev),x=>money(x)===dev&&/banque/i.test(String(x.src||x.source||'')));rows.push({fed:code,name:'Banque — entrées ('+dev+')',cur:ce,prev:pe});
       const cc=amount(ent.filter(inRange),x=>money(x)===dev&&!/banque/i.test(String(x.src||x.source||''))),pc=amount(ent.filter(inPrev),x=>money(x)===dev&&!/banque/i.test(String(x.src||x.source||'')));rows.push({fed:code,name:'Trésorerie — entrées ('+dev+')',cur:cc,prev:pc});
     });
     const campCur=amount(camp.filter(inRange),()=>true),campPrev=amount(camp.filter(inPrev),()=>true);rows.push({fed:code,name:'Camp Meeting — contributions',cur:campCur,prev:campPrev});
   });
   const fnum=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
   const variation=r=>{const d=r.cur-r.prev,p=r.prev?d/Math.abs(r.prev)*100:(r.cur?null:0),color=d>0?'#16803c':d<0?'#c62828':'#777',txt=p===null?'Nouveau':p.toLocaleString('fr-FR',{maximumFractionDigits:2})+' %';return `<span style="color:${color};font-weight:700">${d>0?'+':''}${fnum(d)} · ${txt}</span>`};
   const section=`<div class="card" id="fedAnnualCompare"><h3>📊 Comparaison annuelle — période ${E(a)} à ${E(b)} vs ${E(prevA)} à ${E(prevB)}</h3><p class=mut>Comparaison calculée à partir des opérations enregistrées pour les fédérations sélectionnées. La variation en pourcentage est non calculable lorsqu'il n'existe aucune valeur de référence en N−1.</p><div class=tw><table><thead><tr><th>Fédération</th><th>Indicateur</th><th>Année N−1</th><th>Année N</th><th>Variation en valeur</th><th>Variation %</th></tr></thead><tbody>${rows.map(r=>{const d=r.cur-r.prev,p=r.prev?d/Math.abs(r.prev)*100:null,c=d>0?'#16803c':d<0?'#c62828':'#777';return `<tr><td>${E(r.fed)}</td><td>${E(r.name)}</td><td>${fnum(r.prev)}</td><td>${fnum(r.cur)}</td><td style="color:${c};font-weight:700">${d>0?'+':''}${fnum(d)}</td><td style="color:${c};font-weight:700">${p===null?(r.cur?'Nouveau':'0,00 %'):p.toLocaleString('fr-FR',{maximumFractionDigits:2})+' %'}</td></tr>`}).join('')}</tbody></table></div></div>`;
   const target=out.querySelector('#fedPrint')||out.firstElementChild;if(target&&!$('fedAnnualCompare'))target.insertAdjacentHTML('beforeend',section);
  }catch(e){console.warn('Comparaison annuelle fédérale V1.59',e)}return ret};w.__v159=1;window.fedQueryReport=w;}
 // GCV fiche mensuelle : état des cases calculé depuis les contributions réelles par membre, date et nature.
 function sabbatDates(month,year){const out=[];const d=new Date(year,month-1,1);while(d.getMonth()===month-1){if(d.getDay()===6)out.push(new Date((d).getTime()-(d).getTimezoneOffset()*6e4).toISOString().slice(0,10));d.setDate(d.getDate()+1)}return out.slice(0,5)}
 function fdoAuto(mid,si,col){try{const st=window.__fdo||{},ds=sabbatDates(+st.m,+st.y),sat=ds[si];if(!sat)return false;const sd=new Date(sat+'T00:00:00');const start=new Date(sd);start.setDate(start.getDate()-6);const from=new Date((start).getTime()-(start).getTimezoneOffset()*6e4).toISOString().slice(0,10),to=sat;const mb=(db.membres||[]).find(x=>String(x.id)===String(mid));if(!mb)return false;const target=N(mb.nom);return (db.entrees||[]).some(x=>{const member=N(x.pers||x.membre||x.nom||x.memberName||'');if(member!==target)return false;if(N(x.egl||'')&&N(x.egl)!==N(mb.egl||''))return false;const date=String(x.date||'');if(date<from||date>to)return false;const type=N(x.type||x.cat||'');return col==='d'?type.includes('dime'):type.includes('offrande')})}catch(e){return false}}
 function autoTable(html){return String(html).replace(/<span class=fdoc onclick="fdoToggle\('([^']+)','(\d+)','([do])'\)">([✔–])<\/span>/g,(m,mid,si,col)=>`<span class="fdoc" title="Calculé automatiquement depuis Finance" style="cursor:default;color:${fdoAuto(mid,+si,col)?'#16803c':'#888'};font-weight:700">${fdoAuto(mid,+si,col)?'✔':'–'}</span>`)}
 const oldGcv=(typeof V!=='undefined'&&V&&V.gcv)||null;
 if(typeof oldGcv==='function'&&!oldGcv.__v159){const w=function(){return oldGcv.apply(this,arguments)};w.__v159=1;V.gcv=w}
 if(typeof window.fdoToggle==='function'&&!window.fdoToggle.__v159){const old=window.fdoToggle;const w=function(){alert('Les cases Dîme et Offrande sont calculées automatiquement à partir des contributions enregistrées dans Finance.');};w.__v159=1;window.fdoToggle=w}
 // Les opérations CRUD reviennent déjà au module après sauvegarde ; l'affichage sera donc recalculé sans conserver de coche orpheline.
})();
