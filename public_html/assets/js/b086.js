
/* ===== Rapport financier et statistique multi-devises (12 sections) ===== */
/* GEGISS V1.59+ — Rapport financier et statistique complet (multi-devise, comparatif N / N-1 / N-2, tendances, Top 3 donateurs).
   Les calculs sont dérivés des enregistrements existants (entrées, sorties, camp, École du Sabbat, transferts) :
   aucune donnée n'est dupliquée ni modifiée. Les devises ne sont JAMAIS additionnées entre elles. */
(function(){'use strict';
if(window.finRpt)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Nz=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,'').toLowerCase();
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const fmt=n=>Number(n||0).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtI=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:0});
const todayISO=()=>{try{if(typeof today==='function')return today()}catch(e){}return new Date().toLocaleDateString('en-CA')};
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const CORE=['USD','CDF','EUR'];
const ACCT=[['caisse','Caisse'],['banque','Banque'],['camp','Camp Meeting'],['ecole','École du Sabbat'],['developpement','Développement']];

/* ───────── Dates ───────── */
function shiftYears(iso,k){const y=+iso.slice(0,4)+k,m=+iso.slice(5,7),d=+iso.slice(8,10);const last=new Date(Date.UTC(y,m,0)).getUTCDate();return String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(Math.min(d,last)).padStart(2,'0')}
const frDate=iso=>isDate(iso)?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'—';
function winLabel(from,to){const a=from.slice(0,4),b=to.slice(0,4);return a===b?a:a+'-'+b.slice(2)}

/* ───────── Périmètre ───────── */
function curChurch(){try{return (typeof curEgl==='function'?curEgl():'')||''}catch(e){return ''}}
function scopeCurrent(){const ce=curChurch();return{set:ce?new Set([Nz(ce)]):null,noEgl:true,opening:true,label:ce||'Église',names:ce?[ce]:[]}}
function scopeAll(){return{set:null,noEgl:true,opening:true,label:'Toutes les églises de cet appareil',names:[]}}
function scopeChurch(name){const ce=curChurch(),cur=!ce||Nz(name)===Nz(ce);return{set:new Set([Nz(name)]),noEgl:cur,opening:cur,label:name,names:[name]}}
function scopeNames(names,label){return{set:new Set(names.map(Nz)),noEgl:false,opening:false,label,names}}
const inS=(sc,egl)=>!sc.set||(egl?sc.set.has(Nz(egl)):sc.noEgl);

/* ───────── Journal comptable (reproduit exactement accountBal() de l'application, mais borné par date et par périmètre) ───────── */
function buildLedger(sc){
  const A=k=>Array.isArray(db&&db[k])?db[k]:[];
  const L=[],eng=[];
  const d0=v=>isDate(v)?String(v):todayISO();
  const dv=x=>String(x.dev||x.devise||'USD').toUpperCase();
  const add=o=>{if(o.delta)L.push(o)};
  A('entrees').filter(e=>inS(sc,e.egl)).forEach(e=>{const t=String(e.type||'');
    const f=/d[iî]me/i.test(t)?'dime':/offrande/i.test(t)?'offrande':/^(don|lib[eé]ralit)/i.test(t)?'don':'autre';
    add({d:d0(e.date),dev:dv(e),acct:String(e.src||'Caisse').toLowerCase(),delta:num(e.montant),k:'in',f,who:e.pers||'',egl:e.egl||''})});
  A('camp').filter(e=>inS(sc,e.egl)).forEach(e=>add({d:d0(e.date),dev:dv(e),acct:'camp',delta:num(e.montant),k:'in',f:'camp',who:e.pers||'',egl:e.egl||''}));
  const dd=db.developpement||{};
  (Array.isArray(dd.activites)?dd.activites:[]).filter(e=>inS(sc,e.egl)).forEach(e=>add({d:d0(e.date),dev:dv(e),acct:'developpement',delta:num(e.montant),k:'in',f:'dev',who:'',egl:e.egl||''}));
  (Array.isArray(dd.transferts)?dd.transferts:[]).filter(e=>inS(sc,e.egl)&&e.src&&e.dst).forEach(e=>{const d=d0(e.date),m=num(e.montant),v=dv(e);
    add({d,dev:v,acct:String(e.src),delta:-m,k:'x'});if(e.st==='Reçu')add({d,dev:v,acct:String(e.dst),delta:m,k:'x'})});
  const ec=db.ecole||{};
  (Array.isArray(ec.contributions)?ec.contributions:[]).filter(e=>inS(sc,e.egl)).forEach(e=>add({d:d0(e.date),dev:dv(e),acct:'ecole',delta:num(e.montant),k:'in',f:'ecole',who:e.member||'',egl:e.egl||''}));
  A('sorties').filter(e=>inS(sc,e.egl)).forEach(e=>{
    if(e.st==='Archivée')add({d:d0(e.dp||e.date),dev:dv(e),acct:String(e.src||'Caisse').toLowerCase(),delta:-num(e.montant),k:'out',rub:e.cat==='Camp meeting'?'Camp Meeting':'Trésorerie',motif:String(e.motif||'').trim()});
    else if(e.st==='Validée')eng.push({dev:dv(e),m:num(e.montant)})});
  A('transferts').filter(e=>inS(sc,e.egl)&&e.src&&e.dst&&e.type!=='developpement').forEach(e=>{const d=d0(e.date),m=num(e.montant),v=dv(e);
    add({d,dev:v,acct:String(e.src),delta:-m,k:'x'});add({d,dev:v,acct:String(e.dst),delta:m,k:'x'})});
  (Array.isArray(ec.transferts)?ec.transferts:[]).filter(e=>inS(sc,e.egl)&&e.src&&e.dst).forEach(e=>{const d=d0(e.date),m=num(e.montant),v=dv(e);
    add({d,dev:v,acct:String(e.src),delta:-m,k:'x'});add({d,dev:v,acct:String(e.dst),delta:m,k:'x'})});
  const dc=db.depCompte||{};
  (Array.isArray(dc.transferts)?dc.transferts:[]).filter(e=>inS(sc,e.egl)&&e.st==='Reçu').forEach(e=>{
    const d=e.receivedAt?new Date(e.receivedAt).toLocaleDateString('en-CA'):d0(e.date);
    add({d:isDate(d)?d:todayISO(),dev:dv(e),acct:'caisse',delta:num(e.montant),k:'in',f:'dept',who:'',egl:e.egl||''})});
  return{L,eng,sc};
}
function opening(sc,dev,acct){if(!sc.opening)return 0;return acct==='camp'?num(db.rc&&db.rc[dev]):acct==='caisse'?num(db.ro&&db.ro[dev]):0}
function balance(G,dev,acct,asOf,strict){let n=opening(G.sc,dev,acct);G.L.forEach(x=>{if(x.dev===dev&&x.acct===acct&&(strict?x.d<asOf:x.d<=asOf))n+=x.delta});return r2(n)}
function devList(G){const s=new Set(CORE);G.L.forEach(x=>{if(x.dev)s.add(x.dev)});G.eng.forEach(x=>s.add(x.dev));return [...s]}

/* ───────── Agrégats d'une fenêtre [from,to] ───────── */
const F_IN=['dime','offrande','don','autre','camp','ecole','dev','dept'];
const F_LAB={dime:'Dîmes',offrande:'Offrandes',don:'Dons',autre:'Autres entrées de trésorerie',camp:'Camp Meeting',ecole:'École du Sabbat',dev:'Développement',dept:'Fonds reçus des départements'};
function flows(G,from,to){const R={};
  devList(G).forEach(d=>{R[d]={in:Object.fromEntries(F_IN.map(f=>[f,0])),nIn:0,totIn:0,out:{tres:0,camp:0},nOut:0,totOut:0,motifs:new Map()}});
  G.L.forEach(x=>{if(x.d<from||x.d>to||!R[x.dev])return;const r=R[x.dev];
    if(x.k==='in'){r.in[x.f]+=x.delta;r.totIn+=x.delta;r.nIn++}
    else if(x.k==='out'){const m=-x.delta;if(x.rub==='Camp Meeting')r.out.camp+=m;else r.out.tres+=m;r.totOut+=m;r.nOut++;
      const key=(x.motif||'(sans motif)').slice(0,48),k2=Nz(key),o=r.motifs.get(k2)||{lab:key,m:0,n:0};o.m+=m;o.n++;r.motifs.set(k2,o)}});
  devList(G).forEach(d=>{const r=R[d];r.totIn=r2(r.totIn);r.totOut=r2(r.totOut);r.net=r2(r.totIn-r.totOut);Object.keys(r.in).forEach(k=>r.in[k]=r2(r.in[k]))});
  return R}
function acctMove(G,dev,accts,from,to){let open=0,close=0,i=0,o=0,xi=0,xo=0;
  accts.forEach(a=>{open+=balance(G,dev,a,from,true);close+=balance(G,dev,a,to,false)});
  G.L.forEach(x=>{if(x.dev!==dev||!accts.includes(x.acct)||x.d<from||x.d>to)return;
    if(x.k==='x'){if(x.delta>0)xi+=x.delta;else xo+=-x.delta}else if(x.delta>0)i+=x.delta;else o+=-x.delta});
  return{open:r2(open),in:r2(i),out:r2(o),xin:r2(xi),xout:r2(xo),close:r2(close)}}

/* ───────── Donateurs ───────── */
function topDonors(G,from,to){const members=Array.isArray(db&&db.membres)?db.membres:[],byDev={};
  const church=(who,egl)=>{const nw=Nz(who),ne=Nz(egl);const m=members.find(x=>Nz(x.nom)===nw&&(!ne||!x.egl||Nz(x.egl)===ne))||members.find(x=>Nz(x.nom)===nw);return(m&&m.egl)||egl||G.sc.label};
  G.L.forEach(x=>{if(x.k!=='in'||!x.who||!['dime','offrande','don','autre','camp','ecole'].includes(x.f)||x.d<from||x.d>to||x.delta<=0)return;
    const eg=church(x.who,x.egl),key=Nz(x.who)+'|'+Nz(eg);const M=byDev[x.dev]=byDev[x.dev]||new Map();
    const o=M.get(key)||{nom:String(x.who).trim(),egl:eg,n:0};o.n++;M.set(key,o);(o.by=o.by||{})[x.dev]=0});
  /* second passage : montants par devise pour chaque donateur (colonnes séparées) */
  const amt=new Map();
  G.L.forEach(x=>{if(x.k!=='in'||!x.who||!['dime','offrande','don','autre','camp','ecole'].includes(x.f)||x.d<from||x.d>to||x.delta<=0)return;
    const eg=church(x.who,x.egl),key=Nz(x.who)+'|'+Nz(eg),a=amt.get(key)||{};a[x.dev]=(a[x.dev]||0)+x.delta;amt.set(key,a)});
  const out={};
  Object.keys(byDev).forEach(d=>{const rows=[...byDev[d].entries()].map(([k,o])=>({nom:o.nom,egl:o.egl,n:o.n,by:Object.fromEntries(Object.entries(amt.get(k)||{}).map(([a,b])=>[a,r2(b)])),v:r2((amt.get(k)||{})[d]||0)}));
    rows.sort((a,b)=>b.v-a.v||a.nom.localeCompare(b.nom,'fr'));
    const total=r2(rows.reduce((n,x)=>n+x.v,0));out[d]={top:rows.slice(0,3),total,count:rows.length}});
  return out}

/* ───────── Calcul complet ───────── */
function compute(sc,from,to){
  const G=buildLedger(sc),devs=devList(G),yrs=[2,1,0];
  const wins=yrs.map(k=>({k,from:shiftYears(from,-k),to:shiftYears(to,-k)}));
  wins.forEach(w=>{w.lab=winLabel(w.from,w.to);w.F=flows(G,w.from,w.to);w.bal={};devs.forEach(d=>w.bal[d]=balance(G,d,'caisse',w.to)+balance(G,d,'banque',w.to))});
  const cur=wins[2];
  const accts={};devs.forEach(d=>{accts[d]={};ACCT.forEach(([a])=>accts[d][a]=balance(G,d,a,to));
    accts[d].tres=r2(accts[d].caisse+accts[d].banque);accts[d].total=r2(ACCT.reduce((n,[a])=>n+accts[d][a],0))});
  const moves={};devs.forEach(d=>moves[d]={tres:acctMove(G,d,['caisse','banque'],from,to),banque:acctMove(G,d,['banque'],from,to),camp:acctMove(G,d,['camp'],from,to),ecole:acctMove(G,d,['ecole'],from,to),caisse:acctMove(G,d,['caisse'],from,to)});
  const engaged={};devs.forEach(d=>engaged[d]=r2(G.eng.filter(x=>x.dev===d).reduce((n,x)=>n+x.m,0)));
  const donors=topDonors(G,from,to);
  const nOps=G.L.filter(x=>x.k!=='x'&&x.d>=from&&x.d<=to).length;
  return{sc,from,to,devs,wins,cur,accts,moves,engaged,donors,nOps,G}
}

/* ───────── Indicateurs comparés ───────── */
const METR=[['dime','Dîmes','in'],['offrande','Offrandes','in'],['don','Dons','in'],['entrees','Entrées (total)','in'],['sorties','Sorties (total)','out'],['solde','Solde final (Trésorerie)','bal'],['ecole','École du Sabbat','in'],['camp','Camp Meeting','in']];
function metricVal(w,d,k){const F=w.F[d];if(!F)return 0;switch(k){case'dime':case'offrande':case'don':case'ecole':case'camp':return F.in[k];case'entrees':return F.totIn;case'sorties':return F.totOut;case'solde':return w.bal[d]||0}return 0}
function pctChg(a,b){if(!a&&!b)return{p:0,t:'='};if(!a)return{p:null,t:b>0?'+':'-'};const p=(b-a)/Math.abs(a)*100;return{p,t:Math.abs(p)<0.05?'=':p>0?'+':'-'}}
function pctTxt(c){if(c.p===null)return'nouveau';return(c.p>0?'+':'')+c.p.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' %'}
function trendTxt(c,kind){if(c.t==='=')return'<span class=mut>■ Stable</span>';const good=kind==='out'?c.t==='-':c.t==='+';return`<b class="${good?'pos':'warn'}">${c.t==='+'?'▲ Hausse':'▼ Baisse'}</b>`}
function projection(a,b,c){const g=[];if(a>0)g.push((b-a)/a);if(b>0)g.push((c-b)/b);if(!g.length||c<=0&&b<=0)return null;const avg=g.reduce((x,y)=>x+y,0)/g.length,cl=Math.max(-.5,Math.min(1,avg));return{g:avg,v:r2(Math.max(0,c*(1+cl)))}}

/* ───────── Rendu HTML ───────── */
const css=`.fr{background:#fff;color:#1a1a1a;font:13px/1.5 "Segoe UI",system-ui,Arial,sans-serif;padding:14px;border-radius:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.fr h2.fr-t{text-align:center;font:700 20px Georgia,serif;color:#12324a;margin:6px 0 2px}.fr .fr-sub{text-align:center;color:#4b5b66;margin:0 0 10px}
.fr h3.fr-s{background:#12324a;color:#fff;padding:6px 10px;margin:18px 0 8px;font:700 15px Georgia,serif;border-radius:4px;break-after:avoid;page-break-after:avoid}
.fr h4{font:700 13.5px Georgia,serif;color:#12324a;margin:12px 0 4px;padding-left:8px;border-left:4px solid #c8962e;break-after:avoid;page-break-after:avoid}
.fr table{width:100%;border-collapse:collapse;table-layout:auto;margin:6px 0 10px;font-size:12px}
.fr th,.fr td{border:1px solid #cfd8de;padding:5px 7px;text-align:left;vertical-align:top;overflow-wrap:break-word;word-break:normal;background:#fff;color:#1a1a1a}
.fr td.n,.fr th.n{white-space:nowrap}.fr td:first-child{min-width:70px}.fr td:last-child{min-width:48px}
.fr th{background:#e8eef3;color:#12324a;font-weight:700}.fr tr:nth-child(even) td{background:#f6f9fb}
.fr .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.fr th.n{text-align:right}
.fr tr.tot td,.fr tr.tot th{background:#eef3f7;font-weight:700}.fr td.hl,.fr th.hl{background:#fff4dc!important}
.fr .neg{color:#b3372f;font-weight:600}.fr .pos{color:#16803c}.fr .warn{color:#b26a00}.fr .mut{color:#6b7a86}
.fr thead{display:table-header-group}.fr tfoot{display:table-footer-group}.fr tr{break-inside:avoid;page-break-inside:avoid}
.fr .tw{overflow-x:auto}.fr .cmp th,.fr .cmp td{font-size:11.5px}
.fr ul.rec{margin:6px 0 6px 18px;padding:0}.fr ul.rec li{margin:4px 0}.fr .note{font-size:11.5px;color:#4b5b66}
.fr svg{max-width:100%;height:auto}.fr .kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:6px 0}
.fr .kpi{border:1px solid #cfd8de;border-radius:8px;padding:8px 10px;background:#f6f9fb}.fr .kpi small{display:block;color:#4b5b66}.fr .kpi b{font:700 15px system-ui}
.fr-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:8px 0}.fr-ctl label{display:flex;flex-direction:column;font-size:12px;gap:2px}
@media print{.fr{padding:0;border-radius:0}.fr .tw{overflow:visible!important}.fr-noprint{display:none!important}}`;
function injectCss(){
  if(!$('frCss')){const s=document.createElement('style');s.id='frCss';s.textContent=css;document.head.appendChild(s)}
  const r=$('rptCss');if(r&&!/\/\*fr\*\//.test(r.textContent))r.textContent+='\n/*fr*/'+css+'\n.rp .tw{overflow:visible!important}@media print{.tw{overflow:visible!important}}.rp td,.rp th{overflow-wrap:break-word;word-break:normal}.rp table{table-layout:auto}.rp tfoot{display:table-footer-group}';
  /* impression directe (#printBox) : plus de contenu masqué qui réserve des pages vides ni de bloc absolu tronqué */
  if(!$('frPrintFix')){const s=document.createElement('style');s.id='frPrintFix';
    s.textContent='@media print{body>*:not(#printBox){display:none!important}#printBox{position:static!important;display:block!important;width:auto!important;padding:0!important}#printBox .tw,.tw{overflow:visible!important}#printBox table{width:100%!important;table-layout:auto}#printBox td,#printBox th{overflow-wrap:break-word;word-break:normal}#printBox thead{display:table-header-group}#printBox tr{break-inside:avoid;page-break-inside:avoid}}';
    document.head.appendChild(s)}
}
const cls=n=>n<0?'neg':'';
const nCell=(n,extra)=>`<td class="n ${cls(n)} ${extra||''}">${fmt(n)}</td>`;
const hdrDevs=(R,lab)=>`<tr><th>${lab}</th>${R.devs.map(d=>`<th class=n>${E(d)}</th>`).join('')}</tr>`;

function secKpi(R){const F=R.cur.F,P=R.wins[1].F;
  const row=(lab,fn,opt)=>`<tr><td>${lab}</td>${R.devs.map(d=>{const v=fn(d);let extra='';if(opt&&opt.cmp){const c=pctChg(opt.cmp(d),v);extra=`<br><small class="${c.t==='='?'mut':(opt.out?c.t==='-':c.t==='+')?'pos':'warn'}">${c.t==='='?'=':c.t==='+'?'▲':'▼'} ${pctTxt(c)} vs ${E(R.wins[1].lab)}</small>`}
    return `<td class="n ${opt&&opt.fm?'':cls(v)}">${opt&&opt.fm?opt.fm(v):fmt(v)}${extra}</td>`}).join('')}</tr>`;
  return `<div class=tw><table>${hdrDevs(R,'Indicateur de la période')}${
   row('<b>Total des entrées</b>',d=>F[d].totIn,{cmp:d=>P[d].totIn})+
   row('<b>Total des sorties</b>',d=>F[d].totOut,{cmp:d=>P[d].totOut,out:1})+
   row('Résultat de la période (entrées − sorties)',d=>F[d].net)+
   row('Taux de dépense (sorties ÷ entrées)',d=>F[d].totIn?F[d].totOut/F[d].totIn*100:0,{fm:v=>v.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' %'})+
   row('Solde Trésorerie (Caisse + Banque)',d=>R.accts[d].tres)+row('Solde Banque',d=>R.accts[d].banque)+row('Solde Camp Meeting',d=>R.accts[d].camp)+row('Solde École du Sabbat',d=>R.accts[d].ecole)+
   `<tr class=tot><td>Total des avoirs (tous comptes)</td>${R.devs.map(d=>nCell(R.accts[d].total)).join('')}</tr>`+
   row('Sorties validées en attente de paiement',d=>R.engaged[d])}</table></div>
   <p class=note>Opérations enregistrées sur la période : <b>${fmtI(R.nOps)}</b> · Donateurs identifiés : ${R.devs.map(d=>R.donors[d]?`<b>${fmtI(R.donors[d].count)}</b> (${E(d)})`:null).filter(Boolean).join(' · ')||'aucun'}.</p>`}

function secSoldes(R){
  return `<div class=tw><table><thead><tr><th>Devise</th><th class=n>Caisse</th><th class=n>Banque</th><th class="n hl">Trésorerie<br><small>(Caisse + Banque)</small></th><th class=n>Camp Meeting</th><th class=n>École du Sabbat</th><th class=n>Développement</th><th class=n>Total général</th></tr></thead><tbody>${
   R.devs.map(d=>{const a=R.accts[d];return `<tr><th>${E(d)}</th>${nCell(a.caisse)}${nCell(a.banque)}${nCell(a.tres,'hl')}${nCell(a.camp)}${nCell(a.ecole)}${nCell(a.developpement)}${nCell(a.total)}</tr>`}).join('')}</tbody></table></div>
   <p class=note>Soldes arrêtés au <b>${frDate(R.to)}</b>, recalculés à partir de toutes les opérations (entrées, camp, École du Sabbat, sorties payées, transferts entre comptes, fonds de départements réceptionnés)${R.sc.opening?' et des soldes d’ouverture saisis':''}. Chaque devise est présentée séparément.</p>`}

function secMatrix(R,rows,total,title){
  return `<div class=tw><table><thead>${hdrDevs(R,title)}</thead><tbody>${rows.map(r=>`<tr><td>${r.lab}</td>${R.devs.map(d=>nCell(r.v(d))).join('')}</tr>`).join('')}</tbody><tfoot><tr class=tot><td>${total.lab}</td>${R.devs.map(d=>nCell(total.v(d))).join('')}</tr></tfoot></table></div>`}
function secEntrees(R){const F=R.cur.F;
  return secMatrix(R,F_IN.map(f=>({lab:F_LAB[f],v:d=>F[d].in[f]})),{lab:'Total entrées',v:d=>F[d].totIn},'Nature de l’entrée')+
  `<p class=note>Nombre d’opérations : ${R.devs.map(d=>`${E(d)} <b>${fmtI(F[d].nIn)}</b>`).join(' · ')}. Les transferts entre comptes ne sont pas des entrées.</p>`}
function secSorties(R){const F=R.cur.F,ms=new Map();
  R.devs.forEach(d=>F[d].motifs.forEach((o,k)=>{const x=ms.get(k)||{lab:o.lab,n:0,by:{}};x.n+=o.n;x.by[d]=(x.by[d]||0)+o.m;ms.set(k,x)}));
  const list=[...ms.values()].sort((a,b)=>b.n-a.n||a.lab.localeCompare(b.lab,'fr')),top=list.slice(0,12),rest=list.slice(12);
  const rows=[{lab:'<b>Rubrique Trésorerie</b>',v:d=>F[d].out.tres},{lab:'<b>Rubrique Camp Meeting</b>',v:d=>F[d].out.camp}];
  let h=secMatrix(R,rows,{lab:'Total sorties (payées)',v:d=>F[d].totOut},'Sorties par rubrique');
  if(top.length){h+=`<h4>Détail par motif <small class=mut>(les plus fréquents)</small></h4><div class=tw><table><thead>${hdrDevs(R,'Motif')}</thead><tbody>${top.map(x=>`<tr><td>${E(x.lab)} <small class=mut>(${x.n})</small></td>${R.devs.map(d=>nCell(r2(x.by[d]||0))).join('')}</tr>`).join('')}${rest.length?`<tr><td>Autres motifs <small class=mut>(${rest.length})</small></td>${R.devs.map(d=>nCell(r2(rest.reduce((n,x)=>n+(x.by[d]||0),0)))).join('')}</tr>`:''}</tbody></table></div>`}
  h+=`<p class=note>Seules les sorties <b>payées</b> (archivées) sont comptées. Sorties validées en attente de paiement : ${R.devs.map(d=>`${E(d)} <b>${fmt(R.engaged[d])}</b>`).join(' · ')}.</p>`;return h}

function secAccount(R,key,title,subrows){
  return `<div class=tw><table><thead><tr><th>Devise</th>${subrows?'<th>Compte</th>':''}<th class=n>Solde au ${frDate(R.from)}<br><small>(début)</small></th><th class=n>+ Entrées</th><th class=n>− Sorties</th><th class=n>± Transferts</th><th class=n>Solde au ${frDate(R.to)}<br><small>(fin)</small></th></tr></thead><tbody>${
   R.devs.map(d=>{const rows=subrows?subrows.map(([k,lab])=>[lab,R.moves[d][k]]).concat([['<b>Total</b>',R.moves[d][key]]]):[[null,R.moves[d][key]]];
     return rows.map(([lab,m],i)=>`<tr${lab&&lab.startsWith('<b>')?' class=tot':''}>${i===0?`<th rowspan=${rows.length}>${E(d)}</th>`:''}${subrows?`<td>${lab}</td>`:''}${nCell(m.open)}${nCell(m.in)}${nCell(m.out)}${nCell(r2(m.xin-m.xout))}${nCell(m.close,'hl')}</tr>`).join('')}).join('')}</tbody></table></div>
   <p class=note>${title}. Contrôle : solde début + entrées − sorties ± transferts = solde fin.</p>`}

function chartSvg(R,d,projE,projS){
  const W=[R.wins[0],R.wins[1],R.wins[2]],vals=[],labels=[];
  W.forEach(w=>{labels.push(w.lab);vals.push([w.F[d].totIn,w.F[d].totOut,false])});
  if(projE!=null||projS!=null){labels.push('Prév. '+(+R.wins[2].to.slice(0,4)+1));vals.push([projE||0,projS||0,true])}
  const mx=Math.max(1,...vals.map(v=>Math.max(v[0],v[1]))),H=150,gw=480/labels.length;
  let s=`<svg viewBox="0 0 480 200" role="img" aria-label="Entrées et sorties ${E(d)} par année" xmlns="http://www.w3.org/2000/svg"><rect width=480 height=200 fill="#fff"/>`;
  vals.forEach((v,i)=>{const x=i*gw+gw/2,bw=Math.min(34,gw/3);
    [[v[0],'#1d4ed8',-bw-2],[v[1],'#c2410c',2]].forEach(([val,col,dx])=>{const h=val/mx*H;s+=`<rect x="${(x+dx).toFixed(1)}" y="${(170-h).toFixed(1)}" width="${bw}" height="${Math.max(h,0.5).toFixed(1)}" fill="${col}" ${v[2]?'fill-opacity=".45" stroke="'+col+'" stroke-dasharray="3 2"':''}/>`;
      s+=`<text x="${(x+dx+bw/2).toFixed(1)}" y="${(166-h).toFixed(1)}" font-size="9" text-anchor="middle" fill="#333">${E(fmtI(val))}</text>`});
    s+=`<text x="${x.toFixed(1)}" y="188" font-size="11" text-anchor="middle" fill="#12324a">${E(labels[i])}</text>`});
  s+=`<line x1="0" y1="170" x2="480" y2="170" stroke="#9aa7b0"/><rect x="8" y="6" width="10" height="10" fill="#1d4ed8"/><text x="22" y="15" font-size="10" fill="#333">Entrées ${E(d)}</text><rect x="110" y="6" width="10" height="10" fill="#c2410c"/><text x="124" y="15" font-size="10" fill="#333">Sorties ${E(d)}</text></svg>`;return s}

function secCompare(R){const W=R.wins,l=W.map(w=>w.lab);
  return R.devs.map(d=>{const act=W.some(w=>METR.some(([k])=>metricVal(w,d,k)));
    return `<h4>${E(d)}</h4>${act?`<div class="tw cmp"><table><thead><tr><th>Indicateur</th><th class=n>${E(l[0])}</th><th class=n>${E(l[1])}</th><th class=n>${E(l[2])}</th><th class=n>Évolution ${E(l[1])}→${E(l[2])}<br><small>(valeur)</small></th><th class=n>Variation ${E(l[0])}→${E(l[1])}</th><th class=n>Variation ${E(l[1])}→${E(l[2])}</th><th>Tendance</th></tr></thead><tbody>${
      METR.map(([k,lab,kind])=>{const a=metricVal(W[0],d,k),b=metricVal(W[1],d,k),c=metricVal(W[2],d,k),c1=pctChg(a,b),c2=pctChg(b,c),dv=r2(c-b);
        return `<tr><td>${lab}</td>${nCell(a)}${nCell(b)}${nCell(c)}<td class="n ${kind==='out'?(dv>0?'warn':'pos'):(dv<0?'neg':'pos')}">${dv>0?'+':''}${fmt(dv)}</td><td class=n>${pctTxt(c1)}</td><td class=n><b>${pctTxt(c2)}</b></td><td>${trendTxt(c2,kind)}</td></tr>`}).join('')}</tbody></table></div>`:'<p class=mut>Aucune opération en '+E(d)+' sur ces trois périodes.</p>'}`}).join('')+
  `<p class=note>Chaque année est calculée sur la <b>même période</b> (du ${frDate(R.from)} au ${frDate(R.to)}, décalée d’un an puis de deux ans), pour comparer des durées identiques. « Solde final » = solde de la Trésorerie (Caisse + Banque) à la date de fin de chaque période.</p>`}

function analysis(R){const out={};R.devs.forEach(d=>{const W=R.wins,a={};['entrees','sorties','dime','offrande','don','ecole','camp'].forEach(k=>{const v=W.map(w=>metricVal(w,d,k));a[k]={v,c1:pctChg(v[0],v[1]),c2:pctChg(v[1],v[2]),p:projection(v[0],v[1],v[2])}});out[d]=a});return out}
function secTrends(R,AN){const ny=+R.wins[2].to.slice(0,4)+1;
  return R.devs.map(d=>{const a=AN[d];if(![a.entrees,a.sorties].some(x=>x.v.some(Boolean)))return `<h4>${E(d)}</h4><p class=mut>Pas assez de données en ${E(d)}.</p>`;
    const rows=[['Croissance des revenus','entrees','in'],['Évolution des dépenses','sorties','out'],['Progression des dîmes','dime','in'],['Progression des offrandes','offrande','in']];
    return `<h4>${E(d)}</h4><div class=tw><table><thead><tr><th>Tendance</th><th>${E(R.wins[0].lab)}→${E(R.wins[1].lab)}</th><th>${E(R.wins[1].lab)}→${E(R.wins[2].lab)}</th><th>Direction</th><th class=n>Prévision ${ny}<br><small>(même période)</small></th></tr></thead><tbody>${
     rows.map(([lab,k,kind])=>{const x=a[k];return `<tr><td>${lab}</td><td>${pctTxt(x.c1)}</td><td><b>${pctTxt(x.c2)}</b></td><td>${trendTxt(x.c2,kind)}</td>${x.p?`<td class=n>${fmt(x.p.v)} <small class=mut>(${x.p.g>=0?'+':''}${(x.p.g*100).toFixed(1).replace('.',',')} %/an)</small></td>`:'<td class="n mut">historique insuffisant</td>'}</tr>`}).join('')}</tbody></table></div>${chartSvg(R,d,a.entrees.p&&a.entrees.p.v,a.sorties.p&&a.sorties.p.v)}`}).join('')+
  `<p class=note>Prévision indicative : valeur de la dernière période prolongée par la croissance moyenne observée (plafonnée entre −50 % et +100 % par an). Elle ne remplace pas un budget.</p>`}

function secDonors(R){
  const shown=R.devs.filter(d=>R.donors[d]&&R.donors[d].top.length);
  if(!shown.length)return '<p class=mut>Aucun don nominatif (membre identifié) enregistré sur la période.</p>';
  return shown.map(d=>{const D=R.donors[d],cols=R.devs.filter(x=>D.top.some(t=>t.by[x]));const top3=D.top.reduce((n,x)=>n+x.v,0);
    return `<h4>Classement en ${E(d)} <small class=mut>(${fmtI(D.count)} donateur(s))</small></h4><div class=tw><table><thead><tr><th class=n>Rang</th><th>Nom complet du membre</th><th>Église de rattachement</th>${cols.map(x=>`<th class="n ${x===d?'hl':''}">${E(x)}${x===d?' ★':''}</th>`).join('')}<th class=n>Dons</th></tr></thead><tbody>${
      D.top.map((t,i)=>`<tr><td class=n><b>${['🥇','🥈','🥉'][i]||i+1} ${i+1}</b></td><td><b>${E(t.nom)}</b></td><td>${E(t.egl)}</td>${cols.map(x=>`<td class="n ${x===d?'hl':''}">${t.by[x]?fmt(t.by[x]):'—'}</td>`).join('')}<td class=n>${t.n}</td></tr>`).join('')}</tbody></table></div><p class=note>★ = devise du classement. Les 3 premiers représentent ${D.total?(top3/D.total*100).toLocaleString('fr-FR',{maximumFractionDigits:1}):'0'} % des dons nominatifs en ${E(d)}.</p>`}).join('')}

function recs(R,AN){const good=[],watch=[],act=[],ny=+R.wins[2].to.slice(0,4)+1;
  const P=(c)=>c.p===null?'une nouvelle recette':Math.abs(c.p).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %';
  R.devs.forEach(d=>{const a=AN[d],F=R.cur.F[d],A=R.accts[d];if(!a.entrees.v.some(Boolean)&&!a.sorties.v.some(Boolean)&&!A.total)return;
    const e=a.entrees.c2,s=a.sorties.c2;
    if(e.t==='+')good.push(`<b>${d}</b> : les recettes progressent de ${P(e)} par rapport à ${E(R.wins[1].lab)}.`);else if(e.t==='-')watch.push(`<b>${d}</b> : les recettes reculent de ${P(e)} par rapport à ${E(R.wins[1].lab)}.`);
    [['dime','Les dîmes'],['offrande','Les offrandes'],['don','Les dons']].forEach(([k,lab])=>{const c=a[k].c2;if(c.t==='+'&&c.p!==0)good.push(`<b>${d}</b> : ${lab.toLowerCase()} ont augmenté de ${P(c)}.`);else if(c.t==='-'&&a[k].v[1]>0)watch.push(`<b>${d}</b> : ${lab.toLowerCase()} ont baissé de ${P(c)}.`)});
    if(s.t==='+'&&(e.t!=='+'||(s.p===null?true:e.p===null?false:s.p>e.p)))watch.push(`<b>${d}</b> : les dépenses augmentent (${P(s)}) plus vite que les recettes.`);else if(s.t==='-')good.push(`<b>${d}</b> : les dépenses diminuent de ${P(s)}.`);
    const adm=[...F.motifs.values()].filter(o=>/administr|fonctionnement|bureau|secr[eé]tariat/i.test(o.lab));if(adm.length){const tot=adm.reduce((n,o)=>n+o.m,0),pv=R.wins[1].F[d].motifs;let prev=0;pv.forEach(o=>{if(/administr|fonctionnement|bureau|secr[eé]tariat/i.test(o.lab))prev+=o.m});const c=pctChg(prev,tot);if(c.t==='+')watch.push(`<b>${d}</b> : les dépenses administratives sont en hausse (${fmt(tot)} contre ${fmt(prev)}).`)}
    const ec=a.ecole;if(ec.v[0]>0&&ec.v[1]>ec.v[0]&&ec.v[2]>ec.v[1])good.push(`<b>${d}</b> : les recettes de l’École du Sabbat progressent régulièrement (${R.wins.map((w,i)=>E(w.lab)+' : '+fmt(ec.v[i])).join(' → ')}).`);else if(ec.c2.t==='-'&&ec.v[1]>0)watch.push(`<b>${d}</b> : les recettes de l’École du Sabbat baissent de ${P(ec.c2)}.`);
    const ca=a.camp;if(ca.c2.t==='-'&&ca.v[1]>0)watch.push(`<b>${d}</b> : le Camp Meeting affiche une baisse de ${P(ca.c2)} par rapport à ${E(R.wins[1].lab)}.`);else if(ca.c2.t==='+'&&ca.c2.p!==0)good.push(`<b>${d}</b> : le Camp Meeting progresse de ${P(ca.c2)}.`);
    if(F.totIn>0){const tx=F.totOut/F.totIn*100;if(tx>100)act.push(`<b>${d}</b> : déficit sur la période (sorties = ${tx.toFixed(0)} % des entrées) — réduire les dépenses non essentielles ou reporter des engagements.`);else if(tx>=90)watch.push(`<b>${d}</b> : ${tx.toFixed(0)} % des fonds de la période ont déjà été dépensés.`)}
    ['caisse','banque','camp','ecole','developpement'].forEach(k=>{if(A[k]<0)act.push(`<b>${d}</b> : le compte ${E((ACCT.find(x=>x[0]===k)||[k,k])[1])} est négatif (${fmt(A[k])}) — régulariser par un transfert ou vérifier les écritures.`)});
    if(R.engaged[d]>0&&A.tres<R.engaged[d])act.push(`<b>${d}</b> : la trésorerie (${fmt(A.tres)}) ne couvre pas les sorties validées non payées (${fmt(R.engaged[d])}).`);
    const D=R.donors[d];if(D&&D.total>0&&D.count>3&&D.top.reduce((n,x)=>n+x.v,0)/D.total>=.5)watch.push(`<b>${d}</b> : les 3 premiers donateurs représentent plus de la moitié des dons nominatifs — élargir la base des donateurs.`);
    [['entrees','recettes'],['dime','dîmes']].forEach(([k,lab])=>{const p=a[k].p;if(p&&p.v>0&&a[k].v[2]>0)good.length<40&&act.push(`<b>${d}</b> : prévision indicative des ${lab} en ${ny} (même période) : <b>${fmt(p.v)}</b> (${p.g>=0?'+':''}${(p.g*100).toFixed(1).replace('.',',')} %/an).`)})});
  const sec=(t,l,ic)=>l.length?`<h4>${ic} ${t}</h4><ul class=rec>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`:'';
  let h=sec('Points positifs',good,'✅')+sec('Points de vigilance',watch,'⚠️')+sec('Actions recommandées et prévisions',act,'🎯');
  if(!h)h='<p class=mut>Pas assez de données enregistrées pour formuler des observations. Saisissez les opérations des années précédentes pour activer l’analyse.</p>';
  return h+`<p class=note>Observations générées automatiquement à partir des opérations enregistrées ; chaque devise est analysée séparément.</p>`}

function header(R){let head='';try{if(typeof window.rptHead==='function')head=window.rptHead(R.sc.set&&!R.sc.opening?{org:'<b>Mission Évangélique des Adventistes du 7ème Jour</b><br><b>'+E(R.sc.label)+'</b>'}:undefined)}catch(e){}return head}
function body(R){const AN=analysis(R);
  const S=(n,t,h)=>`<section><h3 class=fr-s>${n}. ${t}</h3>${h}</section>`;
  return header(R)+`<h2 class=fr-t>Rapport financier et statistique</h2><p class=fr-sub>${E(R.sc.label)} — période du <b>${frDate(R.from)}</b> au <b>${frDate(R.to)}</b> · comparée à ${E(R.wins[1].lab)} et ${E(R.wins[0].lab)}</p>`+
  S(1,'Tableau récapitulatif général',secKpi(R))+S(2,'Soldes financiers',secSoldes(R))+S(3,'Entrées par devise',secEntrees(R))+S(4,'Sorties par devise',secSorties(R))+
  S(5,'Solde Trésorerie',secAccount(R,'tres','Trésorerie = ensemble des caisses (Caisse + Banque)',[['caisse','Caisse'],['banque','Banque']]))+
  S(6,'Solde Banque',secAccount(R,'banque','Compte bancaire'))+S(7,'Solde Camp Meeting',secAccount(R,'camp','Fonds du Camp Meeting'))+S(8,'Solde École du Sabbat',secAccount(R,'ecole','Fonds de l’École du Sabbat'))+
  S(9,'Comparaison des 3 dernières années',secCompare(R))+S(10,'Analyse des tendances',secTrends(R,AN))+S(11,'Top 3 des donateurs avec leurs églises',secDonors(R))+S(12,'Conclusions et recommandations',recs(R,AN))}

/* ───────── Interface ───────── */
let LAST=null;
function render(target,sc,from,to){
  if(!isDate(from)||!isDate(to)){target.innerHTML='<p class=err>Choisissez une date de début et une date de fin valides.</p>';return null}
  if(from>to){target.innerHTML='<p class=err>La date « Du » doit être antérieure ou égale à la date « Au ».</p>';return null}
  injectCss();
  const R=compute(sc,from,to),html=body(R);LAST={R,html};
  target.innerHTML=`<div class="fr-noprint fr-ctl"><button class=pri type=button onclick="finRpt.print()">🖨 Imprimer / Enregistrer en PDF</button><label>Orientation <select id=frOri><option value=portrait>Portrait</option><option value=landscape>Paysage (grands tableaux)</option></select></label></div><div class=fr id=frDoc>${html}</div>`;
  return R}
function printLast(){if(!LAST)return alert('Générez d’abord le rapport.');injectCss();const ori=($('frOri')||{}).value==='landscape'?'landscape':'portrait';
  const h=`<style>@page{size:A4 ${ori};margin:12mm}</style><div class=fr>${LAST.html}</div>`;
  if(typeof printDoc==='function')return printDoc(h);
  const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres pop-up pour imprimer.');w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Rapport financier</title><style>'+css+'@page{size:A4 '+ori+'}</style></head><body>'+h+'</body></html>');w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},300)}

function knownChurches(){let a=[];try{if(typeof knownEglises==='function')a=knownEglises()}catch(e){}const ce=curChurch();if(ce)a.unshift(ce);return[...new Map(a.filter(Boolean).map(x=>[Nz(x),x])).values()]}
function churchCard(){const ms=today0().slice(0,8)+'01',adm=typeof me!=='undefined'&&me&&me.role==='admin',ch=knownChurches();
  return `<div class=card id=frCard><h2>📑 Rapport financier et statistique complet</h2><p class=mut>12 rubriques : synthèse, soldes (Trésorerie, Banque, Camp Meeting, École du Sabbat), entrées et sorties <b>par devise</b>, comparaison N / N-1 / N-2, tendances, Top 3 des donateurs avec leur église, recommandations. Impression sans tableau tronqué.</p>
  <div class=fr-ctl><label>Du<input type=date id=frFrom value="${ms}"></label><label>Au<input type=date id=frTo value="${todayISO()}"></label>${adm&&ch.length>1?`<label>Périmètre<select id=frScope><option value="cur">Église courante</option><option value="all">Toutes les églises de cet appareil</option>${ch.map(c=>`<option value="c:${E(c)}">${E(c)}</option>`).join('')}</select></label>`:''}<button class=pri type=button onclick="finRpt.runChurch()">📊 Générer le rapport</button></div><div id=frOut></div></div>`}
function today0(){return todayISO()}
function runChurch(){const out=$('frOut');if(!out)return;const v=($('frScope')||{}).value||'cur';
  const sc=v==='all'?scopeAll():v.startsWith('c:')?scopeChurch(v.slice(2)):scopeCurrent();render(out,sc,$('frFrom').value,$('frTo').value)}
function frOk(){try{const fs=window._fedSession;if(!fs||!fs.user)return true;return !!(window.fedCan&&(fedCan('rap_tresorier','view',fs)||fedCan('rap_generer','view',fs)))}catch(e){return false}}
function runFed(){const out=$('fedOut');if(!out)return;if(!frOk()){out.innerHTML='<div class=card><b>⛔ Accès refusé</b><p class=mut>Votre compte n’a pas le droit « Rapport du Trésorier » ou « Générer le rapport général ». Contactez l’administrateur.</p></div>';return}const a=($('qfrom')||{}).value,b=($('qto')||{}).value,sel=($('qfed')||{}).value||(window._fedSession&&window._fedSession.fed)||'';
  let codes=sel==='ALL'?(typeof window.gFeds==='function'?window.gFeds():['ACO','MIKIN']):[sel];if(!codes.length)codes=['ACO','MIKIN'];
  const names=[];codes.forEach(c=>{let L=[];try{L=window.v26Scope?window.v26Scope(c):(typeof fedChurches==='function'?fedChurches(c):[])}catch(e){}(L||[]).forEach(x=>names.push(x))});
  const uniq=[...new Map(names.map(x=>[Nz(x),x])).values()];
  const wrap=document.createElement('div');wrap.className='card';out.innerHTML='';out.appendChild(wrap);
  if(!uniq.length){wrap.innerHTML='<p class=mut>Aucune église enregistrée pour cette sélection.</p>';return}
  render(wrap,scopeNames(uniq,'Fédération '+(codes.length>1?codes.join(' et '):codes[0])+' ('+uniq.length+' église'+(uniq.length>1?'s':'')+')'),a,b)}

/* Branchements (sans toucher aux fonctions existantes) */
function hookModule(){try{
  if(typeof V!=='undefined'&&V&&typeof V.statsFin==='function'&&!V.statsFin.__fr){const old=V.statsFin;const w=function(){return churchCard()+old.apply(this,arguments)};w.__fr=1;V.statsFin=w}
}catch(e){console.warn('Rapport financier : module Statistiques',e)}}
function hookFed(){const b=$('fedReportBtn');if(!b||$('frFedBtn')||!frOk())return;const n=document.createElement('button');n.type='button';n.id='frFedBtn';n.className='ok';n.textContent='📑 Rapport financier complet';n.onclick=runFed;b.insertAdjacentElement('afterend',n)}
let pend=false;const mo=new MutationObserver(()=>{if(pend)return;pend=true;requestAnimationFrame(()=>{pend=false;try{hookFed()}catch(e){}})});
function start(){injectCss();hookModule();hookFed();try{mo.observe(document.body,{childList:true,subtree:true})}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
window.finRpt={compute,buildLedger,balance,scopeCurrent,scopeAll,scopeChurch,scopeNames,render,print:printLast,runChurch,runFed,topDonors,projection,_body:body};
})();

