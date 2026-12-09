
/* GEGISS V1.39 — Affichage « Église locale de… » / « Groupe de… » sur le tableau de bord ;
   Fiche mensuelle d'état de Dîme et des Offrandes par membre (Sabbat 1 à 5, cases à cocher) */
(function(){'use strict';
if(window.__v39)return;window.__v39=1;
const G=i=>document.getElementById(i);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const safe=(f,l)=>{try{return f()}catch(e){try{console.warn('v39 '+l,e)}catch(x){}}};
const T0=()=>new Date().toISOString().slice(0,10);
const AR=k=>Array.isArray(db[k])?db[k]:(db[k]=[]);
const NID=p=>(p||'f')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const eg=()=>{try{return curEgl()||''}catch(e){return ''}};
const role=()=>{try{return me.role}catch(e){return ''}};
const canEdit=()=>(['admin','pasteur','secretaire','tresorier'].includes(role())||GL(['secretariat'],'edit'));
const same=x=>!x||!x.egl||nz(x.egl)===nz(eg());

/* ================= 1. Église locale de… / Groupe de… ================= */
window.v39Label=function(){
  try{
    const n=eg();if(!n)return '';
    const e=(db.eglises||[]).find(x=>nz(x.nom)===nz(n))||(db.eg&&nz(db.eg.nom)===nz(n)?db.eg:null);
    const isGroupe=e&&(nz(e.type)==='groupe'||(e.groupe&&nz(e.groupe)===nz(n)));
    return (isGroupe?'Groupe de ':'Église locale de ')+n;
  }catch(err){return ''}
};

/* ================= 2. FICHE MENSUELLE DÎME ET OFFRANDES (par membre, 5 Sabbats) ================= */
const st=window.__fdo=window.__fdo||{m:(new Date().getMonth()+1),y:new Date().getFullYear(),district:''};
const MOIS=['','Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
function sabbats(m,y){ /* les samedis du mois */
  const out=[];const d=new Date(y,m-1,1);while(d.getMonth()===m-1){if(d.getDay()===6)out.push(new Date((d).getTime()-(d).getTimezoneOffset()*6e4).toISOString().slice(0,10));d.setDate(d.getDate()+1)}
  return out.slice(0,5)}
function rowKey(){return nz(eg())+'|'+st.y+'|'+st.m}
function fiche(){let f=AR('fdoFiches').find(x=>nz(x.egl)===nz(eg())&&+x.annee===+st.y&&+x.mois===+st.m);
  if(!f){f={id:NID('fdo'),egl:eg(),district:'',annee:st.y,mois:st.m,noterPasMontants:true,lignes:{},date:T0()};AR('fdoFiches').push(f)}
  return f}
function membresActifs(){return (db.membres||[]).filter(m=>same({egl:m.egl})&&(m.statut||'Membre')==='Membre').sort((a,b)=>(a.nom||'').localeCompare(b.nom||'','fr'))}
const css=document.createElement('style');css.textContent=`
.fdop{max-width:960px;margin:0 auto}.fdoh{text-align:center;margin:4px 0 12px}.fdoh h2{margin:0;letter-spacing:.4px;font-size:1.05rem}
.fdot{width:100%;border-collapse:collapse;font-size:13px}.fdot th,.fdot td{border:1px solid #333;padding:3px 5px;text-align:center}
.fdot td.nm{text-align:left;white-space:nowrap}.fdot th.sab{background:#eef2f5}.fdoc{cursor:pointer;font-size:15px;user-select:none}
.fdon{width:26px;color:#555}@media print{.fdono{display:none!important}.fdot{font-size:11px}}`;document.head.appendChild(css);
function fdoNorm(v){return String(v==null?'':v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function fdoEntryDate(x){const v=x&&(x.date||x.dateOperation||x.date_entree||x.createdAt||x.created_at);if(!v)return '';const z=String(v);const m=z.match(/^(\d{4}-\d{2}-\d{2})/);if(m)return m[1];const d=new Date(v);return isNaN(d.getTime())?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function fdoTypeMatch(x,col){const t=fdoNorm(x.type||x.cat||x.categorie||x.nature||x.src||'');if(col==='d')return t.includes('dime');return t.includes('offrande')}
function fdoEntryValid(x){if(!x||x.deleted||x.supprime||x.annule||x.annulée||x.cancelled||x.cancel||x.statut==='Annulée'||x.statut==='Annulee'||x.statut==='Supprimée'||x.st==='Annulée'||x.st==='Annulee')return false;return true}
function fdoMemberMatch(x,m){
  const ids=[x.memberId,x.member_id,x.membreId,x.membre_id,x.idMembre,x.mid,x.gcMemberId,x.personId,x.membre&&typeof x.membre==='object'?x.membre.id:null].filter(v=>v!=null&&v!=='').map(String);
  if(ids.includes(String(m.id)))return true;
  const names=[x.pers,x.membre,x.nom,x.memberName,x.member_name,x.beneficiaire,x.personne,x.membre&&typeof x.membre==='object'?x.membre.nom:null].filter(v=>typeof v==='string'&&v.trim());
  const target=fdoNorm(m.nom);
  if(!target)return false;
  return names.some(v=>fdoNorm(v)===target);
}
function fdoHasContribution(mid,sat,col){
  const member=(db.membres||[]).find(x=>String(x.id)===String(mid));
  if(!member||!sat)return false;
  const end=new Date(sat+'T12:00:00');if(isNaN(end.getTime()))return false;
  const start=new Date(end);start.setDate(start.getDate()-6);
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const from=iso(start),to=iso(end);
  return (db.entrees||[]).some(x=>{
    if(!fdoEntryValid(x)||!fdoTypeMatch(x,col)||!fdoMemberMatch(x,member))return false;
    if(x.egl&&member.egl&&fdoNorm(x.egl)!==fdoNorm(member.egl))return false;
    const d=fdoEntryDate(x);return !!d&&d>=from&&d<=to;
  });
}
function cellHTML(f,mid,si,col,edit){
  const sat=sabbats(st.m,st.y)[si],v=fdoHasContribution(mid,sat,col);
  return `<span class=fdoc title="${v?'Contribution enregistrée dans Finance':'Aucune contribution correspondante dans Finance'}" style="cursor:default;color:${v?'#16803c':'#888'};font-weight:700">${v?'✔':'–'}</span>`}
function tableHTML(f,edit){const M=membresActifs(),S=sabbats(st.m,st.y);
  return `<table class=fdot><tr><th rowspan=2 class=fdon>N°</th><th rowspan=2 style="text-align:left">Noms</th>${S.map((d,i)=>`<th colspan=2 class=sab>Sabbat ${i+1}<br><small class=mut>${d.slice(8)}/${d.slice(5,7)}</small></th>`).join('')}</tr>
  <tr>${S.map(()=>'<th>Dîme<th>Offr.').join('')}</tr>
  ${M.map((m,i)=>`<tr><td class=fdon>${i+1}.<td class=nm>${E(m.nom)}${S.map((d,si)=>`<td>${cellHTML(f,m.id,si,'d',edit)}<td>${cellHTML(f,m.id,si,'o',edit)}`).join('')}`).join('')||'<tr><td colspan="'+(2+S.length*2)+'" class=mut>Aucun membre actif.</td></tr>'}</table>`}
window.fdoToggle=function(){alert('Cette fiche est synchronisée automatiquement avec Finance. Enregistrez une Dîme ou une Offrande dans Finance pour cocher la case correspondante.');};
window.fdoRefresh=function(){const t=G('fdotab');if(t)t.innerHTML=tableHTML(fiche(),canEdit())};
window.fdoSel=function(){st.m=+G('fdo_m').value;st.y=+G('fdo_y').value;go('gcv')};
window.fdoDistrict=function(){const f=fiche();f.district=(G('fdo_d')||{}).value||'';save()};
function fdoSummary(){
  try{if(typeof window.gcvCalc!=='function')return '';const r=window.gcvCalc(st.m,st.y);
  const pc=v=>v==null?'—':Number(Math.round(v*100)/100).toLocaleString('fr-FR')+' %';
  const n2=v=>Number(Math.round((+v||0)*100)/100).toLocaleString('fr-FR');
  return `<table class=fdot style="margin-top:10px;max-width:520px"><tr><th colspan=2 style="background:#eef2f5;text-align:left">Synthèse du mois (calculée automatiquement, ${E(r.devise)})</th></tr>
   <tr><td style="text-align:left">Membres rendant la dîme</td><td class=v>${n2(r.membres_rendant_dime)}</td></tr>
   <tr><td style="text-align:left">Dîmes réalisées</td><td class=v>${n2(r.dimes_mensuelles_realisees)}</td></tr>
   <tr><td style="text-align:left">% de réalisation des dîmes</td><td class=v>${pc(r.pct_dimes)}</td></tr>
   <tr><td style="text-align:left">Per capita des dîmes</td><td class=v>${r.percap_dimes==null?'—':n2(r.percap_dimes)}</td></tr>
   <tr><td style="text-align:left">Membres donnant des offrandes</td><td class=v>${n2(r.nombre_donnant_offrandes)}</td></tr>
   <tr><td style="text-align:left">Offrandes réalisées</td><td class=v>${n2(r.offrandes_mensuelles_realisees)}</td></tr>
   <tr><td style="text-align:left">% de réalisation des offrandes</td><td class=v>${pc(r.pct_offrandes)}</td></tr>
   <tr><td style="text-align:left">Per capita des offrandes</td><td class=v>${r.percap_offrandes==null?'—':n2(r.percap_offrandes)}</td></tr>
   <tr><td style="text-align:left">Variation des dîmes cumulées (N / N-1)</td><td class=v>${r.var_dimes==null?'—':pc(r.var_dimes)}</td></tr>
   <tr><td style="text-align:left">Variation des offrandes cumulées (N / N-1)</td><td class=v>${r.var_offrandes==null?'—':pc(r.var_offrandes)}</td></tr></table>
   <p class=mut style="margin-top:4px"><small>Détail complet (objectifs, cumuls, écarts) dans le rapport GCV du mois.</small></p>`}catch(e){return ''}
}
window.fdoPrint=function(){if(typeof printDoc!=='function')return;const f=fiche();
  printDoc(`<div class=fdoh><div><b>Mission Évangélique des Adventistes du Septième Jour</b></div><div><b>MINISTÈRES DE LA GESTION CHRÉTIENNE DE LA VIE</b></div><div style="margin:8px 0">District : <b>${E(f.district||'—')}</b> &nbsp; Église/Groupe : <b>${E(eg())}</b></div><h2>FICHE MENSUELLE D’ÉTAT DE DÎME ET DES OFFRANDES — ${E(MOIS[st.m])} ${st.y}</h2></div>
  ${tableHTML(f,false)}<p style="margin-top:10px"><small>N’inscrivez pas les montants, s’il vous plaît cochez seulement.</small></p>${fdoSummary()}
  <p>Fait à ${E((db.eg&&db.eg.ville)||'Kinshasa')}, le ${E(T0().split('-').reverse().join('/'))}</p><div style="display:flex;justify-content:flex-end;margin-top:30px"><div style="border-top:1px solid #333;padding-top:4px;width:220px;text-align:center">Signature du Pasteur</div></div>`)};
function tabFiche(){const f=fiche(),yrs=[...new Set([new Date().getFullYear()+1,new Date().getFullYear(),new Date().getFullYear()-1,st.y])].sort((a,b)=>b-a);
  return `<div class="card fdono"><h4 style="margin:0 0 6px">📋 Fiche mensuelle d’état de Dîme et des Offrandes</h4>
  <p class=mut style="margin:0 0 8px">Reprend le modèle de la Gestion Chrétienne de la Vie : un membre par ligne, une case à cocher par Sabbat (Dîme / Offrande). N’inscrivez pas de montant, cochez seulement — les montants réels sont saisis dans Finance.</p>
  <div class=gcvsel><div><label>Mois</label><select id=fdo_m onchange="fdoSel()">${MOIS.slice(1).map((m,i)=>`<option value=${i+1}${i+1===st.m?' selected':''}>${m}</option>`).join('')}</select></div>
  <div><label>Année</label><select id=fdo_y onchange="fdoSel()">${yrs.map(y=>`<option${y===st.y?' selected':''}>${y}</option>`).join('')}</select></div>
  <div style="flex:1;min-width:160px"><label>District</label><input id=fdo_d value="${E(f.district||'')}" ${canEdit()?'oninput="fdoDistrict()"':'readonly'}></div></div>
  <div class=row style="margin-top:8px"><button type=button onclick="fdoPrint()">🖨 Imprimer la fiche</button></div></div>
  <div class=card style="padding:14px;overflow:auto"><div class=fdoh><div class=mut>Mission Évangélique des Adventistes du Septième Jour — Ministères de la Gestion Chrétienne de la Vie</div><h2>FICHE MENSUELLE D’ÉTAT DE DÎME ET DES OFFRANDES — ${E(MOIS[st.m])} ${st.y}</h2><div>District : <b>${E(f.district||'—')}</b> · Église/Groupe : <b>${E(eg()||'—')}</b></div></div>
  <div id=fdotab>${tableHTML(f,canEdit())}</div><p class=mut style="margin-top:6px"><small>N’inscrivez pas les montants, s’il vous plaît cochez seulement.</small></p></div>
  <div class="card fdono">${fdoSummary()||'<p class=mut>Synthèse indisponible (module Budget non initialisé).</p>'}</div>`}
/* nouvel onglet dans le module GCV */
safe(()=>{const o=window.__gcvTabsAdd;if(typeof o==='function')return},'noop');
(function(){const oV=V.gcv;if(typeof oV!=='function')return;
  const tabKey='fiche';
  V.gcv=function(){ if(window.__gcv&&window.__gcv._fdo)return tabFiche()+`<div class="card fdono"><button type=button onclick="__gcv._fdo=false;go('gcv')">← Retour au rapport GCV</button></div>`;
    const h=oV.apply(this,arguments);
    const btn=`<div class="card fdono"><button type=button class=pri onclick="__gcv._fdo=true;go('gcv')">📋 Fiche mensuelle Dîme et Offrandes (par membre, cases à cocher)</button></div>`;
    return btn+h };
})();
})();

