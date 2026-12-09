
(function(){window.gFeds=function(){const out=['UCO'],seen=new Set(['uco']);const nk=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const add=n=>{n=String(n||'').trim();const k=nk(n);if(!n||!k||k==='federation'||seen.has(k))return;seen.add(k);out.push(n)};
['ACO','MIKIN'].forEach(add);try{(window.FEDDEST||[]).forEach(add)}catch(e){}
['Mission de Bandundu','Mission de Kongo Central','Mission de Mai-Ndombe','Association du Kasaï Centre','Association de l’Équateur','Association du Kasaï','Association du Bas Congo','Association du Bandundu'].forEach(add);
try{(db.fedResp||[]).forEach(r=>add(r.fed));(db.eglises||[]).forEach(e=>add(e.federation||e.fed));if(db.eg)add(db.eg.federation||db.eg.fed)}catch(e){}
return out}})();
