
/* ================= MAJ 04/12-J : Reçus Dîmes et Offrandes (6 par feuille A4) — numérotation serveur, code QR, envoi, natures ================= */
(function(){
 if(window.RD)return;
 const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const N=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const fm=n=>(Math.round(n*100)/100).toLocaleString('fr-FR');
 const fr=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:(d||'')};
 const td=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const monthStart=()=>td().slice(0,8)+'01';
 const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
 /* ---------- montant en lettres (français) ---------- */
 const U=['','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize'],T=['','','vingt','trente','quarante','cinquante','soixante'];
 function b100(n){if(n<17)return U[n];if(n<20)return 'dix-'+U[n-10];if(n<70){const t=Math.floor(n/10),u=n%10;return T[t]+(u===1?' et un':u?'-'+U[u]:'')}if(n<80){const u=n-60;return 'soixante'+(u===11?' et onze':'-'+b100(u))}const u=n-80;return 'quatre-vingt'+(u?'-'+b100(u):'s')}
 function b1000(n){const c=Math.floor(n/100),r=n%100;if(!c)return b100(r);if(c===1)return 'cent'+(r?' '+b100(r):'');return U[c]+' cent'+(r?' '+b100(r):'s')}
 function conv(n){if(n===0)return 'zéro';const o=[],m=Math.floor(n/1e9),a=Math.floor(n%1e9/1e6),k=Math.floor(n%1e6/1e3),r=n%1e3;
  if(m)o.push(conv(m)+' milliard'+(m>1?'s':''));if(a)o.push(b1000(a)+' million'+(a>1?'s':''));if(k)o.push(k===1?'mille':b1000(k).replace(/(vingt|cent)s$/,'$1')+' mille');if(r)o.push(b1000(r));return o.join(' ')}
 const DEVN={FC:'francs congolais',CDF:'francs congolais',USD:'dollars américains',EUR:'euros',$:'dollars américains'};
 function lettres(n,dev){n=Math.round(n*100)/100;const e=Math.floor(n),c=Math.round((n-e)*100);let s=conv(e)+' '+(DEVN[dev]||dev||'');if(e===1&&DEVN[dev])s=s.replace(/s$/,'').replace('américains','américain');if(c)s+=' et '+conv(c)+' centimes';return s.trim()}
 /* ---------- regroupement des contributions : Dîme | Offrandes combinées | Autres ---------- */
 const CAT=n=>n==='Dîme'?'dime':(n==='Offrande'||n==='École du Sabbat')?'off':'aut';
 function build(L,base){const by={};L.forEach(e=>{const d=e.dev||'USD',o=by[d]||(by[d]={dime:0,off:0,aut:0});o[CAT(e.n)]+=+e.v||0});return Object.assign({by,tot:Object.keys(by).length?Object.keys(by).reduce((a,d)=>{a[d]=by[d].dime+by[d].off+by[d].aut;return a},{}):{}},base)}
 const sumS=(r,k)=>{const o=Object.keys(r.by).filter(d=>r.by[d][k]>0).map(d=>fm(r.by[d][k])+' '+d);return o.join(' + ')};
 const totS=r=>Object.keys(r.tot).map(d=>fm(r.tot[d])+' '+d).join(' + ');
 const letS=r=>Object.keys(r.tot).map(d=>lettres(r.tot[d],d)).join(' + ');
 /* ---------- réglages & registre ---------- */
 const R0=()=>{db.recusDons=db.recusDons||{};const x=db.recusDons;if(!Array.isArray(x.list))x.list=[];x.set=x.set||{};if(x.set.union==null)x.set.union='Union du Congo-Ouest';if(x.set.asso==null)x.set.asso='';if(!x.set.debut)x.set.debut=1;return x};
 const nextNo=()=>{const x=R0();return Math.max(+x.set.debut||1,x.list.reduce((a,r)=>Math.max(a,+r.no||0),0)+1)};
 const pad=n=>String(n).padStart(6,'0');
 const key=r=>N(r.nom)+'|'+r.from+'|'+r.to+'|'+(r.natures||'tout');
 const chId=async n=>{const v=window.__srv;return v&&v.churchFor?await v.churchFor(n):0};
 const srvOn=()=>{try{return !!(window.GS&&GS.cfgOn&&GS.cfgOn()&&GS.srvApi)}catch(e){return false}};
 const fc=c=>String(c||'').replace(/(.{5})(?=.)/,'$1-');
 const vurl=r=>location.origin+location.pathname+'?recu='+r.church_id+'-'+r.no+'-'+r.code;
 const NATL={tout:'',dime:' — Dîmes seulement',off:' — Offrandes seulement',aut:' — Autres contributions'};
 /* ---------- un reçu (cellule) ---------- */
 function cell(r){const S=R0().set;const l=(a,b)=>`<div class=l><span>${a}</span><b>${b||''}</b></div>`;
  return `<div class=rc><div class=bx><div class=h>Église Adventiste du septième jour<br><b>${E(S.union)}</b><br>Association de <u>${E(S.asso)}</u> / Église ou groupe <u>${E(r.egl)}</u></div><div class=t>Reçu Dîmes et Offrandes N° <i>${r.no?pad(r.no):'………'}</i></div>${l('Nom',E(r.nom))}${l('Adresse',E(r.adr))}${l('Dîme',E(sumS(r,'dime')))}${l('Offrandes combinées',E(sumS(r,'off')))}${l('Autres contributions',E(sumS(r,'aut')))}${l('Total',E(totS(r)))}${l('Montant en lettres',E(letS(r)))}<div class=m>Période : ${fr(r.from)} au ${fr(r.to)} — Reçu avec remerciements</div><div class=f><span>Date : ${fr(r.date||td())}</span><span>Signature du Trésorier : ______________</span></div>${r.code?`<div class=q><span>Code de vérification : <b>${fc(r.code)}</b><br>Scannez pour vérifier l’authenticité</span>${window.gQR?gQR.svg(vurl(r),44):''}</div>`:''}</div></div>`}
 const CSS=`@page{size:A4;margin:7mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#222}.sheet{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);height:283mm;page-break-after:always}.sheet:last-child{page-break-after:auto}.rc{padding:3mm;border-right:1px dashed #999;border-bottom:1px dashed #999;display:flex}.rc:nth-child(2n){border-right:0}.bx{flex:1;border:1.5px solid #c0392b;padding:2mm 3mm;font-size:9.5px;color:#7a1f16;display:flex;flex-direction:column;justify-content:space-between}.h{font-size:9px;text-align:left;line-height:1.35}.t{font-weight:700;font-size:11px}.t i{font-style:normal;color:#c0392b;font-size:15px;margin-left:4px}.l{display:flex;gap:6px;border-bottom:1px solid #d9a9a3;padding:1px 0;min-height:15px}.l span{white-space:nowrap}.l b{color:#111;font-weight:600;word-break:break-word}.m{font-size:8.5px}.f{display:flex;justify-content:space-between;font-size:9px;gap:4px}.q{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:8px;border-top:1px dotted #d9a9a3;padding-top:2px}.q svg{width:44px;height:44px;flex:none}.noprint{margin:8px}@media print{.noprint{display:none}}`;
 function sheets(L){let o='';for(let i=0;i<L.length;i+=6){o+='<div class=sheet>'+L.slice(i,i+6).map(cell).join('')+'</div>'}return o}
 const doc=L=>`<!doctype html><html lang=fr><head><meta charset=utf-8><title>Reçus Dîmes et Offrandes</title><style>${CSS}</style></head><body>${sheets(L)}</body></html>`;
 function printDoc(h){const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';document.body.appendChild(f);f.contentDocument.open();f.contentDocument.write(h);f.contentDocument.close();setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),5000)},400)}
 function dl(h,name){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([h],{type:'text/html'}));a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},1500)}
 /* ---------- contributions d'un membre ---------- */
 const inP=(L,f,t)=>L.filter(e=>String(e.d||'').slice(0,10)>=f&&String(e.d||'').slice(0,10)<=t);
 const membres=()=>{const c=eg();return(db.membres||[]).filter(m=>m&&m.nom&&(!c||!m.egl||N(m.egl)===N(c)))};
 function lot(f,t,who,nat){nat=nat||'tout';const out=[],M=membres(),seen={};
  const mk=(nom,L,m)=>{L=inP(L,f,t);if(nat!=='tout')L=L.filter(e=>CAT(e.n)===nat);if(!L.length)return;out.push(build(L,{nom,adr:(m&&m.adr)||'',egl:(m&&m.egl)||eg(),from:f,to:t,date:td(),mid:m?m.id:null,natures:nat}))};
  if(who&&who.length){who.forEach(m=>mk(m.nom,mbFin(m),m));return out}
  M.forEach(m=>{seen[N(m.nom)]=1;mk(m.nom,mbFin(m),m)});
  const c=eg(),X={};(db.entrees||[]).forEach(e=>{if(!e||!e.pers||seen[N(e.pers)]||!(+e.montant>0))return;if(c&&e.egl&&N(e.egl)!==N(c))return;(X[e.pers]=X[e.pers]||[]).push({d:e.date||'',dev:e.dev||'USD',v:+e.montant,n:['Dîme','Offrande'].includes(e.type)?e.type:'Autre'})});
  Object.keys(X).forEach(n=>mk(n,X[n],null));return out}
 const S={mode:'un',lot:[],sel:null};
 function assign(L){const x=R0();let n=nextNo();return L.map(r=>{const ex=x.list.find(y=>key(y)===key(r));return Object.assign({},r,{no:ex?ex.no:n++})})}
 function paint(){const o=document.getElementById('rdOut');if(!o)return;const L=S.lot;
  if(!L.length){o.innerHTML='<p class=mut>Aucune contribution trouvée pour cette période.</p>';return}
  const P=assign(L);S.prev=P;
  o.innerHTML=`<p><b>${P.length}</b> reçu(s) — <b>${Math.ceil(P.length/6)}</b> feuille(s) A4 (6 reçus par feuille). Les numéros (000001, 000002…) sont attribués automatiquement à l’émission.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class=pri onclick="RD.emit('print')">🖨️ Émettre et imprimer</button><button onclick="RD.emit('dl')">⬇️ Émettre et télécharger</button><button onclick="RD.emit('send')">📤 Émettre et envoyer aux membres</button><button onclick="RD.emit('mail')">✉️ Émettre et envoyer par e-mail</button><button onclick="RD.emit('wa')">💬 Émettre et envoyer par WhatsApp</button></div><style>${CSS.replace(/@page\{[^}]*\}/,'').replace('body{','.rdp{')}.sheet{height:auto;min-height:0;border:1px solid #ccc;margin:10px 0;background:#fff}.rc{min-height:150px}</style><div class=rdp>${sheets(P)}</div>`}
 function reg(){const x=R0();return x.list.slice().sort((a,b)=>b.no-a.no)}
 function regHtml(){const L=reg();if(!L.length)return '<p class=mut>Aucun reçu émis pour le moment.</p>';
  return `<div class=tw><table><tr><th>N°</th><th>Nom</th><th>Période</th><th>Total</th><th>Envoyé</th><th></th></tr>${L.slice(0,200).map(r=>`<tr><td>${pad(r.no)}</td><td>${E(r.nom)}${NATL[r.natures||'tout']}</td><td>${fr(r.from)} → ${fr(r.to)}</td><td>${E(totS(r))}</td><td>${r.envoye?'✅ '+fr(typeof r.envoye==='number'?new Date(r.envoye).toISOString():r.envoye):'—'}</td><td style="white-space:nowrap"><button onclick="RD.one(${r.no},'print')">🖨️</button> ${['app:📤:Envoyer dans l’espace du membre','mail:✉️:Envoyer par e-mail','wa:💬:Envoyer par WhatsApp'].map(z=>{z=z.split(':');return `<button onclick="RD.send(${r.no},'${z[0]}')" title="${z[2]}" ${r.mid?'':'disabled'}>${z[1]}</button>`}).join(' ')}</td></tr>`).join('')}</table></div>`}
 const RD=window.RD={cell,lettres,build,doc,
  go(){const f=document.getElementById('rdF').value,t=document.getElementById('rdT').value,q=(document.getElementById('rdQ').value||'').trim(),mode=document.getElementById('rdMode').value;
   if(!f||!t||f>t)return alert('Choisissez une période valide (du … au …).');
   const x=R0();x.set.union=document.getElementById('rdU').value.trim();x.set.asso=document.getElementById('rdA').value.trim();try{save()}catch(e){}const nat=document.getElementById('rdN').value;
   if(mode==='un'){if(!q)return alert('Tapez le nom du membre.');const m=membres().filter(m=>N(m.nom).includes(N(q)));if(!m.length){S.lot=[];return paint(),alert('Aucun membre ne correspond à « '+q+' ».')}S.lot=lot(f,t,m,nat)}else S.lot=lot(f,t,null,nat);paint()},
  async emit(how){const P0=S.prev||[];if(!P0.length)return;const x=R0();let P=P0,note='';
   if(srvOn()){let cid=0;try{cid=await chId(eg()||(P0[0]&&P0[0].egl)||'')}catch(e){return alert(e.message||e)}try{const body={recus:P0.map(r=>({nom:r.nom,mid:r.mid,adr:r.adr,egl:r.egl,from:r.from,to:r.to,natures:r.natures||'tout',by:r.by}))};if(cid)body.church_id=cid;
     const j=await GS.srvApi('recus','emit',body);P=P0.map((r,i)=>{const z=j.recus[i]||{};return Object.assign({},r,{no:z.no,code:z.code,church_id:z.church_id,srv:1,date:z.date||r.date})})}
    catch(e){if(!(e instanceof TypeError)){return alert('Émission refusée par le serveur : '+(e.message||e))}note=' (serveur injoignable : numérotation locale provisoire)';P=P0}}
   P.forEach(r=>{const i=x.list.findIndex(y=>key(y)===key(r));const rec=Object.assign({},r,{id:'rd'+r.no,ts:Date.now()});if(i>=0){rec.envoye=x.list[i].envoye;x.list[i]=rec}else x.list.push(rec)});
   try{save()}catch(e){}try{LOG('Reçus Dîmes et Offrandes émis ('+P.length+')'+note,'','Finance')}catch(e){}
   const h=doc(P);if(how==='print')printDoc(h);else if(how==='dl')dl(h,'Recus_Dimes_Offrandes_'+td()+'.html');
   else{let ok=0;const ko=[];for(const r of P){if(r.mid==null&&!r.srv){ko.push(r.nom+' (non membre)');continue}const e=await RD.send(r.no,how==='mail'?'mail':how==='wa'?'wa':'app',1);if(e===true)ok++;else ko.push(r.nom+' ('+e+')')}
    const msg='✅ '+ok+' reçu(s) envoyé(s)'+(ko.length?' — ❌ '+ko.length+' non envoyé(s) : '+ko.slice(0,5).join(', ')+(ko.length>5?'…':''):'')+note;if(ko.length)alert(msg);else if(window.gToast)gToast(msg)}
   const o=document.getElementById('rdReg');if(o)o.innerHTML=regHtml();S.prev=null;const q=document.getElementById('rdOut');if(q)q.innerHTML='<p class=mut>Reçus émis : voir le registre ci-dessous.</p>'},
  one(no,how){const r=R0().list.find(y=>+y.no===+no);if(!r)return;const h=doc([r]);how==='dl'?dl(h,'Recu_'+pad(no)+'.html'):printDoc(h)},
  txt(r){const l=['REÇU DÎMES ET OFFRANDES N° '+pad(r.no),r.egl||'','Nom : '+r.nom,'Période : '+fr(r.from)+' au '+fr(r.to)];Object.keys(r.by).forEach(d=>{const v=r.by[d];l.push('['+d+'] Dîme : '+fm(v.dime)+' | Offrandes combinées : '+fm(v.off)+' | Autres : '+fm(v.aut)+' | Total : '+fm(r.tot[d]))});if(r.code)l.push('Code de vérification : '+fc(r.code),'Vérifier : '+vurl(r));l.push('Reçu avec remerciements.');return l.join('\n')},
  async send(no,canal,quiet){canal=canal||'app';const r=R0().list.find(y=>+y.no===+no);if(!r)return;const mem=(db.membres||[]).find(m=>m.id===r.mid||N(m.nom)===N(r.nom));
   if(srvOn()&&r.srv){try{const cid=r.church_id||await chId(eg());const j=await GS.srvApi('recus','send',{no:r.no,canal:canal==='wa'?'whatsapp':canal,church_id:cid||undefined});
     if(canal==='wa'&&j.tel)window.open('https://wa.me/'+j.tel+'?text='+encodeURIComponent(j.texte),'_blank');r.envoye=td()}catch(e){if(!quiet)alert(e.message||e);return String(e.message||e)}}
   else{if(canal==='mail'){if(!mem||!mem.email){if(!quiet)alert('Ce membre n’a pas d’adresse e-mail dans sa fiche.');return 'pas d’e-mail'}location.href='mailto:'+mem.email+'?subject='+encodeURIComponent('Votre reçu Dîmes et Offrandes n° '+pad(r.no))+'&body='+encodeURIComponent(RD.txt(r))}
    else if(canal==='wa'){const t=String((mem&&(mem.tel||mem.phone))||'').replace(/\D/g,'');if(t.length<8){if(!quiet)alert('Ce membre n’a pas de numéro de téléphone valide.');return 'pas de téléphone'}window.open('https://wa.me/'+t+'?text='+encodeURIComponent(RD.txt(r)),'_blank')}
    r.envoye=td()}
   try{save()}catch(e){}if(!quiet&&window.gToast)gToast('✅ Reçu '+pad(r.no)+' envoyé à '+r.nom);const o=document.getElementById('rdReg');if(o)o.innerHTML=regHtml();return true},
  async sync(){if(!srvOn())return;try{const cid=await chId(eg());const j=await GS.srvApi('recus','list',undefined,cid?'church_id='+cid:'');if(!j||!Array.isArray(j.recus))return;const x=R0();
    j.recus.forEach(z=>{const nm=N(z.nom),i=x.list.findIndex(y=>(y.srv&&+y.no===+z.no&&(!y.church_id||y.church_id===z.church_id))||(!y.srv&&key(y)===nm+'|'+z.from+'|'+z.to+'|'+(z.natures||'tout')));const old=i>=0?x.list[i]:{};const mem=(db.membres||[]).find(m=>N(m.nom)===nm);const rec=Object.assign({},old,z,{srv:1,mid:old.mid!=null&&!/^\d+$/.test(String(old.mid))?old.mid:(mem?mem.id:z.mid),id:'rd'+z.no});if(i>=0)x.list[i]=rec;else x.list.push(rec)});
    try{save()}catch(e){}const o=document.getElementById('rdReg');if(o)o.innerHTML=regHtml()}catch(e){}},
  mode(){const u=document.getElementById('rdMode').value==='un';document.getElementById('rdQw').style.display=u?'':'none'},
  /* espace membre (local ou serveur) : le membre génère son propre reçu sur une période */
  mine(){const f=document.getElementById('mbRdF').value,t=document.getElementById('mbRdT').value;if(!f||!t||f>t)return alert('Choisissez une période valide.');
   const L=inP(window.__mbLst||[],f,t);if(!L.length)return alert('Aucune contribution enregistrée sur cette période.');
   printDoc(doc([build(L,{nom:window.__mbNmRaw||window.__mbNm||'Membre',adr:'',egl:window.__mbEgl||'',from:f,to:t,date:td(),no:0})]))},
  open(no){RD.one(no,'print')},
  memCardSrv(L){window.__mbRecus=L;return `<div class=card id=grd style="margin-top:12px"><h3 style="margin:0 0 4px">🧾 Mes reçus Dîmes et Offrandes</h3>${L.length?`<div class=tw><table><tr><th>N°</th><th>Période</th><th>Total</th><th></th></tr>${L.map((r,i)=>`<tr><td>${pad(r.no)}</td><td>${fr(r.from)} → ${fr(r.to)}</td><td>${E(totS(r))}</td><td><button onclick="RD.openSrv(${i})">🖨️ Imprimer</button></td></tr>`).join('')}</table></div>`:'<p class=mut style="margin:0">Aucun reçu envoyé par le trésorier pour le moment.</p>'}</div>`},
  openSrv(i){const r=(window.__mbRecus||[])[i];if(r)printDoc(doc([r]))},
  async verify(q){const p=String(q).split('-');if(p.length!==3)return;let m='';
   try{const j=await GS.srvApi('recus','verifier',{church_id:+p[0],no:+p[1],code:p[2]});m=j.valide?`<div style="font-size:42px">✅</div><h3>Reçu authentique</h3><p>N° <b>${pad(j.no)}</b><br>${E(j.nom)} — ${E(j.egl)}<br>Période : ${fr(j.from)} au ${fr(j.to)}<br>Total : <b>${E(Object.keys(j.tot).map(d=>fm(j.tot[d])+' '+d).join(' + '))}</b><br>Émis le ${fr(j.date)}</p>`:`<div style="font-size:42px">❌</div><h3>Reçu non reconnu</h3><p>Ce code ne correspond à aucun reçu émis. Méfiez-vous.</p>`}catch(e){m='<h3>Vérification impossible</h3><p>'+E(e.message||'Serveur injoignable.')+'</p>'}
   const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';d.innerHTML=`<div style="background:#fff;color:#222;border-radius:14px;padding:22px;max-width:420px;text-align:center">${m}<button onclick="this.closest('div[style*=fixed]').remove()" style="margin-top:8px;padding:8px 18px">Fermer</button></div>`;document.body.appendChild(d)},
  memCard(m){const L=R0().list.filter(r=>r.envoye&&(r.mid===m.id||N(r.nom)===N(m.nom))).sort((a,b)=>b.no-a.no);
   return `<div class=card id=grd><h3 style="margin:0 0 4px">🧾 Mes reçus Dîmes et Offrandes</h3>${L.length?`<div class=tw><table><tr><th>N°</th><th>Période</th><th>Total</th><th></th></tr>${L.map(r=>`<tr><td>${pad(r.no)}</td><td>${fr(r.from)} → ${fr(r.to)}</td><td>${E(totS(r))}</td><td><button onclick="RD.one(${r.no},'print')">🖨️ Imprimer</button> <button onclick="RD.one(${r.no},'dl')">⬇️</button></td></tr>`).join('')}</table></div>`:'<p class=mut style="margin:0">Aucun reçu envoyé par le trésorier pour le moment.</p>'}</div>`}};
 /* ---------- page Finance ---------- */
 function page(){const x=R0(),S0=x.set;const dl=membres().map(m=>`<option value="${E(m.nom)}">`).join('');
  return `<div class=card><h2>🧾 Reçus Dîmes et Offrandes</h2><p class=mut>Tapez le nom d’un membre : son reçu apparaît avec toutes ses contributions de la période (dîme, offrandes combinées, autres). Un membre qui a donné plusieurs natures reçoit <b>un seul reçu</b>. Les reçus s’impriment <b>6 par feuille A4</b>.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-items:end">
  <label>Mode<select id=rdMode onchange="RD.mode()"><option value=un>Un membre (par nom)</option><option value=tous>Tous les contributeurs de la période</option></select></label>
  <label id=rdQw>Nom du membre<input id=rdQ list=rdDl placeholder="Tapez le nom…" autocomplete=off><datalist id=rdDl>${dl}</datalist></label>
  <label>Du<input type=date id=rdF value="${monthStart()}"></label><label>Au<input type=date id=rdT value="${td()}"></label>
  <label>Union<input id=rdU value="${E(S0.union)}"></label><label>Association<input id=rdA value="${E(S0.asso)}"></label>
  <label>Natures à inclure<select id=rdN><option value=tout>Tout (dîme, offrandes, autres)</option><option value=dime>Dîmes seulement</option><option value=off>Offrandes seulement</option><option value=aut>Autres contributions seulement</option></select></label>
  <button class=pri onclick="RD.go()">🔎 Afficher le reçu</button></div><div id=rdOut style="margin-top:12px"></div></div>
  <div class=card><h3>📒 Reçus émis</h3><div id=rdReg>${regHtml()}</div></div>`}
 function reg54(){try{
  if(!MODS.some(m=>m[0]==='recusdons')){MODS.push(['recusdons','Reçus Dîmes et Offrandes']);if(Array.isArray(ALL)&&!ALL.includes('recusdons'))ALL.push('recusdons');const g=GR.find(x=>x[0]==='Finance')||GR[1];if(g&&!g[1].includes('recusdons'))g[1].push('recusdons');IC.recusdons='🧾'}
  const c=window.can;if(typeof c==='function'&&!c.__rd){const w=function(m){if(m==='recusdons'){try{return !!(c.call(this,'finance')||c.call(this,'tresor'))}catch(e){return false}}return c.apply(this,arguments)};w.__rd=1;Object.keys(c).forEach(x=>{try{w[x]=c[x]}catch(e){}});window.can=w}
  V.recusdons=function(){setTimeout(()=>RD.sync(),80);return page()}}catch(e){console.warn('recusdons',e)}}
 reg54();
 try{const q=new URLSearchParams(location.search).get('recu');if(q)setTimeout(()=>RD.verify(q),1200)}catch(e){}
 const _mh=window.memberHome;if(_mh&&!_mh.__rd){const w=function(mid){_mh.apply(this,arguments);try{const m=(db.membres||[]).find(x=>x.id===mid),r=document.getElementById('root');if(!m||!r||document.getElementById('grd'))return;window.__mbEgl=m.egl||'';window.__mbNmRaw=m.nom;const a=r.querySelector('#grc')||r.querySelector('.card');if(a)a.insertAdjacentHTML('afterend',RD.memCard(m))}catch(e){}};w.__rd=1;window.memberHome=w}
})();
