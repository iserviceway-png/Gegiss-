
/* V1.59 complément : déclenchement après le clic effectif « Générer le rapport » (la fonction d'origine est fermée dans son module). */
(function(){
 const N=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function addCompare(){try{const out=document.getElementById('fedOut'),a=document.getElementById('qfrom')?.value,b=document.getElementById('qto')?.value,q=document.getElementById('qfed');if(!out||!a||!b||!q||!out.querySelector('#fedPrint')||out.querySelector('#fedAnnualCompare'))return;
  const f=q.value,selected=f==='ALL'?(window.gFeds?gFeds():[]):[f],pa=(+a.slice(0,4)-1)+a.slice(4),pb=(+b.slice(0,4)-1)+b.slice(4);
  const scope=code=>{try{return window.v26Scope?window.v26Scope(code):(window.fedChurches?fedChurches(code):[])}catch(e){return []}};
  const belongs=(x,c)=>c.some(v=>N(v)===N(x.egl||x.eglise||x.nomEglise));const sum=(arr,fn)=>arr.filter(fn).reduce((n,x)=>n+(+x.montant||0),0);const dev=x=>String(x.dev||x.devise||'USD').toUpperCase();let rows=[];
  selected.forEach(code=>{const c=scope(code),cur=x=>belongs(x,c)&&String(x.date||'')>=a&&String(x.date||'')<=b,prev=x=>belongs(x,c)&&String(x.date||'')>=pa&&String(x.date||'')<=pb,ent=db.entrees||[],outgo=db.sorties||[],camp=db.camp||[];
   const metrics=[['Dîmes',x=>/d[iî]me/i.test(String(x.type||x.cat||''))],['Offrandes',x=>/offrande/i.test(String(x.type||x.cat||''))],['Dons',x=>/don|lib[eé]ralit[eé]/i.test(String(x.type||x.cat||''))],['Entrées',x=>true]];
   ['USD','CDF','EUR'].forEach(d=>{metrics.forEach(([name,fn])=>rows.push({f:code,n:name+' ('+d+')',p:sum(ent,x=>prev(x)&&dev(x)===d&&fn(x)),v:sum(ent,x=>cur(x)&&dev(x)===d&&fn(x))}));
    const en=sum(ent,x=>cur(x)&&dev(x)===d),ep=sum(ent,x=>prev(x)&&dev(x)===d),sn=sum(outgo,x=>cur(x)&&dev(x)===d&&['Archivée','Validée'].includes(x.st)),sp=sum(outgo,x=>prev(x)&&dev(x)===d&&['Archivée','Validée'].includes(x.st));
    rows.push({f:code,n:'Sorties ('+d+')',p:sp,v:sn},{f:code,n:'Solde calculé ('+d+')',p:ep-sp,v:en-sn});
    rows.push({f:code,n:'Banque — entrées ('+d+')',p:sum(ent,x=>prev(x)&&dev(x)===d&&/banque/i.test(x.src||x.source||'')),v:sum(ent,x=>cur(x)&&dev(x)===d&&/banque/i.test(x.src||x.source||''))});
    rows.push({f:code,n:'Trésorerie — entrées ('+d+')',p:sum(ent,x=>prev(x)&&dev(x)===d&&!/banque/i.test(x.src||x.source||'')),v:sum(ent,x=>cur(x)&&dev(x)===d&&!/banque/i.test(x.src||x.source||''))});
   });rows.push({f:code,n:'Camp Meeting — contributions',p:sum(camp,prev),v:sum(camp,cur)});
  });
  const fmt=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
  const html=`<div class="card" id="fedAnnualCompare"><h3>📊 Comparaison annuelle — période ${E(a)} à ${E(b)} comparée à ${E(pa)} à ${E(pb)}</h3><p class=mut>Les variations sont calculées automatiquement à partir des opérations enregistrées. Vert : augmentation · Rouge : diminution · Gris : stabilité. « Nouveau » signifie qu’aucune valeur de référence N−1 n’existe.</p><div class=tw><table><thead><tr><th>Fédération</th><th>Indicateur</th><th>Montant N−1</th><th>Montant N</th><th>Variation en valeur</th><th>Variation en %</th></tr></thead><tbody>${rows.map(r=>{const d=r.v-r.p,p=r.p?d/Math.abs(r.p)*100:null,c=d>0?'#16803c':d<0?'#c62828':'#777';return `<tr><td>${E(r.f)}</td><td>${E(r.n)}</td><td>${fmt(r.p)}</td><td>${fmt(r.v)}</td><td style="color:${c};font-weight:700">${d>0?'+':''}${fmt(d)}</td><td style="color:${c};font-weight:700">${p===null?(r.v?'Nouveau':'0,00 %'):p.toLocaleString('fr-FR',{maximumFractionDigits:2})+' %'}</td></tr>`}).join('')}</tbody></table></div></div>`;
  const target=out.querySelector('#fedPrint');target.insertAdjacentHTML('beforeend',html);
 }catch(e){console.warn('Comparaison annuelle après génération',e)}}
 document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('#fedReportBtn');if(b)setTimeout(addCompare,0)},true);
 const mo=new MutationObserver(()=>{if(document.getElementById('fedPrint'))setTimeout(addCompare,0)});const start=()=>{const o=document.getElementById('fedOut');if(o)mo.observe(o,{childList:true,subtree:true})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
