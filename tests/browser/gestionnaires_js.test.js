const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const h=fs.readFileSync(require('path').resolve(__dirname,'../../public_html/index.html'),'utf8');
const names=new Set();for(const m of h.matchAll(/\bon(?:click|change|input|submit|keydown|keyup|blur|focus)=\\?["']?\s*(?:return\s+)?(?:event\.\w+\(\);?\s*)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/g))names.add(m[1]);
const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://127.0.0.1:8099/index.html');await p.waitForTimeout(2500);
const miss=await p.evaluate(ns=>ns.filter(n=>{if(['alert','confirm','prompt','this','event','if','return','setTimeout','history','window','document','location','Math','JSON','localStorage','sessionStorage','console','navigator','print','open','close'].includes(n.split('.')[0]))return false;try{return typeof eval(n)!=='function'}catch(e){return true}}),[...names]);
console.log('handlers inline distincts:',names.size);console.log('NON DÉFINIS:',miss);console.log('erreurs de page au chargement:',errs);
// éléments id dupliqués
const dup=await p.evaluate(()=>{const c={};document.querySelectorAll('[id]').forEach(e=>c[e.id]=(c[e.id]||0)+1);return Object.entries(c).filter(([k,v])=>v>1)});console.log('id dupliqués (page de connexion):',dup);
await b.close()})();
