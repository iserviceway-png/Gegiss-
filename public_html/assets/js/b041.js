
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const st=window._mf=window._mf||{q:'',st:'',dept:'',cat:'',sort:'nom'};
const STAT=['Membre','Inactif','Transfert demandé','Transféré','Censuré','Radié','Témoignage'],CAT=['Hommes','Femmes','Enfants'];
const SEL='padding:7px;border:1px solid var(--bd);border-radius:8px;background:inherit;color:inherit;max-width:100%';
const SORTS=[['nom','Nom A → Z'],['nomd','Nom Z → A'],['aged','Âge (plus âgés)'],['agea','Âge (plus jeunes)'],['adh','Adhésion récente'],['bapt','Baptême récent']];
function depts(){let a=[];try{a=db.depts||[];if(typeof own==='function')a=own(a)}catch(e){}let m=[];try{m=db.membres||[];if(typeof own==='function')m=own(m)}catch(e){}
return [...new Set([...a.map(x=>x&&x.nom),...m.map(x=>x&&x.dept)].filter(Boolean))].sort((x,y)=>x.localeCompare(y,'fr'))}
const opt=(L,v,all)=>`<option value="">${all}</option>`+L.map(x=>`<option${x===v?' selected':''}>${E(x)}</option>`).join('');
const bar=()=>`<div id=mfbar style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><input id=mfq value="${E(st.q)}" placeholder="🔍 Nom, téléphone…" oninput="mfSet('q',this.value)" style="${SEL};flex:1 1 140px"><select style="${SEL}" onchange="mfSet('st',this.value)">${opt(STAT,st.st,'Tous les statuts')}</select><select style="${SEL}" onchange="mfSet('dept',this.value)">${opt(depts(),st.dept,'Tous les départements (chorale, J.A…)')}</select><select style="${SEL}" onchange="mfSet('cat',this.value)">${opt(CAT,st.cat,'Toutes catégories')}</select><select style="${SEL}" onchange="mfSet('sort',this.value)">${SORTS.map(o=>`<option value=${o[0]}${o[0]===st.sort?' selected':''}>${o[1]}</option>`).join('')}</select><button onclick="mfReset()">↺</button><small id=mfcnt class=mut style="width:100%"></small></div>`;
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function apply(){const tb=document.querySelector('#main table tbody');if(!tb||!document.getElementById('mfbar'))return;const rows=[...tb.querySelectorAll('tr')],head=rows.shift();if(!head)return;
const ix=t=>[...head.children].findIndex(c=>c.textContent.trim()===t),I={nom:ix('Nom complet'),sexe:ix('Sexe'),bapt:ix('Date baptême'),cat:ix('Catégorie'),age:ix('Âge'),dept:ix('Département'),st:ix('Statut'),adh:ix('Date d’adhésion')};
const tx=(r,i)=>i<0?'':(r.children[i]?r.children[i].textContent.trim():''),num=(r,i)=>{const v=parseFloat(tx(r,i));return isNaN(v)?-1:v},dt=(r,i)=>{const v=tx(r,i);return /^\d{4}/.test(v)?v:''};
const q=nz(st.q);let n=0;
rows.forEach(r=>{const ok=(!q||nz(r.textContent).includes(q))&&(!st.st||tx(r,I.st)===st.st)&&(!st.dept||tx(r,I.dept)===st.dept)&&(!st.cat||tx(r,I.cat)===st.cat);r.style.display=ok?'':'none';if(ok)n++});
const S={nom:(a,b)=>tx(a,I.nom).localeCompare(tx(b,I.nom),'fr'),nomd:(a,b)=>tx(b,I.nom).localeCompare(tx(a,I.nom),'fr'),aged:(a,b)=>num(b,I.age)-num(a,b.age===0?0:I.age)||0,agea:(a,b)=>num(a,I.age)-num(b,I.age),adh:(a,b)=>dt(b,I.adh).localeCompare(dt(a,I.adh)),bapt:(a,b)=>dt(b,I.bapt).localeCompare(dt(a,I.bapt))};
S.aged=(a,b)=>num(b,I.age)-num(a,I.age);
rows.sort(S[st.sort]||S.nom).forEach(r=>tb.appendChild(r));
const c=document.getElementById('mfcnt');if(c)c.textContent=n+' membre'+(n>1?'s':'')+' affiché'+(n>1?'s':'')+' sur '+rows.length}
window.mfSet=function(k,v){st[k]=v;apply()};
window.mfReset=function(){Object.assign(st,{q:'',st:'',dept:'',cat:'',sort:'nom'});const b=document.getElementById('mfbar');if(b)b.outerHTML=bar();apply()};
const _vm=V.membres;if(typeof _vm==='function')V.membres=function(){let h=_vm.apply(this,arguments);try{if(typeof h==='string'&&h.includes('<div class="tw">')){h=h.replace('<div class="tw">',bar()+'<div class="tw">')}else if(typeof h==='string'&&h.includes('<div class=tw>')){h=h.replace('<div class=tw>',bar()+'<div class=tw>')}setTimeout(apply,30)}catch(e){}return h};
})();

