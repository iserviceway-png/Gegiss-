
(function(){
const add=(g,k)=>{try{const G=GR.find(x=>x[0]===g);if(G&&!G[1].includes(k))G[1].push(k)}catch(e){}};
['qrCards'].forEach(k=>add('Église',k));
add('Secrétariat','cgroups');
['annFed','fedView'].forEach(k=>add('Administration',k));
})();

