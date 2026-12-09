
(function(){
const ME=()=>{try{return typeof me!=='undefined'?me:null}catch(e){return null}};
const lg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},ls=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const ago=t=>{const m=Math.floor((Date.now()-t)/6e4);return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.floor(m/60)+' h':'il y a '+Math.floor(m/1440)+' j'};
window._gls=window._gls||0;
const _s=window.save;if(typeof _s==='function')window.save=function(){const r=_s.apply(this,arguments);window._gls=Date.now();return r};
const _e=window.exp;if(typeof _e==='function')window.exp=function(){const r=_e.apply(this,arguments);ls('g_lastexp',Date.now());try{const c=document.getElementById('gbk');if(c)c.outerHTML=card()}catch(e){}return r};
const lastSave=()=>{const e=document.getElementById('svState'),m=e&&e.textContent.match(/(\d{1,2}):(\d{2})/);if(!m)return window._gls||0;const d=new Date();d.setHours(+m[1],+m[2],0,0);if(d>Date.now())d.setDate(d.getDate()-1);return +d};const line=()=>{const t=lastSave();return t?'💾 Dernière sauvegarde automatique : '+ago(t):'💾 Enregistrement automatique actif.'};
function card(){const t=+lg('g_lastexp')||0,old=!t||Date.now()-t>7*864e5;
return `<div class=card id=gbk style="${old?'border-left:4px solid #b3372f':'border-left:4px solid #2e7d32'}"><b>Sauvegarde des données</b><div id=gsv style="margin:4px 0">${line()}</div><div style="margin-bottom:8px">${t?'📤 Dernier export : '+ago(t):'📤 Aucun export enregistré sur cet appareil.'}</div>${old?'<div style="color:#b3372f;margin-bottom:8px">⚠️ Pensez à exporter une sauvegarde cette semaine : elle protège vos données si le téléphone est perdu ou réinitialisé.</div>':''}<button class=pri onclick="exp()">📤 Exporter maintenant</button></div>`}
const _va=V.accueil;V.accueil=function(){let h=_va.apply(this,arguments);try{const m=ME();if(m&&m.role==='admin'){h=card()+h;setTimeout(()=>{try{const e=document.getElementById('gsv');if(e&&e.textContent!==line())e.textContent=line()}catch(x){}},2600)}}catch(e){}return h};
setInterval(()=>{try{const e=document.getElementById('gsv');if(e){const t=line();if(e.textContent!==t)e.textContent=t}}catch(x){}},60000);
})();

