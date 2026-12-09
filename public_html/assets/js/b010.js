
/* ===== GEGISS · Correctifs départements enregistrés et responsables départementaires fédéraux ===== */
(function(){
 try{
  if(typeof db==='undefined')return;
  const save=window.save||function(){},today=window.today||(()=>new Date().toISOString().slice(0,10));
  // Clean only untouched defaults inserted by the former automatic seed; keep user-entered records.
  if(Array.isArray(db.depts)){const n=db.depts.length;db.depts=db.depts.filter(d=>!(d&&d.std&&!String(d.resp||'').trim()));if(db.depts.length!==n)save();}
  // Catalogue officiel des départements fédéraux : libellés sans le préfixe « Dir. ».
  const posts=[
   ['dir_musique','Musique'],['dir_mifem','Mifem'],['dir_dorcas','Dorcas'],
   ['coord_missionnaire','Coordinateur missionnaire'],['dir_publication','Ministère de publication'],
   ['dir_ja','Jeunesse Adventiste (J.A)'],['dir_enfants','Ministère des enfants'],
   ['dir_communication','Communication'],['dir_education','Éducation'],
   ['dir_vie_familles','Vie et familles'],['dir_ecole_sabbat','École du sabbat'],
   ['dir_developpement','Développement'],['dir_gcv','G.C.V']
  ];
  db.fedResp=Array.isArray(db.fedResp)?db.fedResp:[];db.fedGroups=Array.isArray(db.fedGroups)?db.fedGroups:[];
  // Supporte ACO, MIKIN, UCO et toute autre fédération connue de l'application.
  const fedNames=Array.from(new Set([...(window.entMerge?entMerge():['ACO','MIKIN','UCO']),...(db.fedResp||[]).map(x=>x.fed),...(db.eglises||[]).map(x=>x.federation||x.fed),...(db.users||[]).map(x=>x.federation||x.fed),...(db.eg?[db.eg.federation||db.eg.fed]:[])].map(x=>String(x||'').trim()).filter(x=>x&&!(window.entGone&&entGone(x)))));
  const hash=window.h||((x)=>x);
  const tasks=()=>{const o={};(window.FED_TASKS||[]).forEach(([k])=>o[k]={view:false,add:false,edit:false,delete:false});return o};
  let created=[];
  if(!db.fedAccountsReset)fedNames.forEach(fed=>posts.forEach(([code,label])=>{
    const login=fed.toLowerCase()+'.'+code;
    let r=db.fedResp.find(x=>String(x.login||'').toLowerCase()===login);
    if(!r){const pass=fed+'@'+code.replace(/_/g,'-')+'2026';r={id:'fp_'+login.replace(/[^a-z0-9_-]/gi,'_'),fed,poste:code,nom:label+' '+fed,login,pw:hash('egl|'+pass),created:today(),fedRole:label,departmentHead:true,fedTasks:tasks(),blocked:false};db.fedResp.push(r);created.push({fed,login,pass,label});}
    else {r.fedRole=label;r.departmentHead=true;r.poste=code;}
  }));
  // Add newly created heads to their matching internal group only; preserve later admin membership changes.
  const groups={ACO:'ACO_INTERNAL',MIKIN:'MIKIN_INTERNAL',UCO:'UCO_INTERNAL'};
  if(!db.fedDeptHeadsGroupsSeeded){Object.entries(groups).forEach(([fed,gid])=>{const g=db.fedGroups.find(x=>x.id===gid);if(g){g.members=Array.isArray(g.members)?g.members:[];db.fedResp.filter(u=>u.fed===fed&&u.departmentHead&&!u.blocked).forEach(u=>{if(!g.members.includes(u.id))g.members.push(u.id)});}});db.fedDeptHeadsGroupsSeeded=1;}
  if(created.length||!db.fedDeptHeadsV1){db.fedDeptHeadsV1=1;save();}
  // Expose credentials to the admin as a one-time notice, without showing them to ordinary users.
  if(created.length&&typeof window.me!=='undefined'&&window.me&&window.me.role==='admin'){
    window._fedNewDeptHeadCredentials=created;
    console.info('Nouveaux comptes de responsables départementaires fédéraux créés. Identifiants et mots de passe initiaux disponibles dans window._fedNewDeptHeadCredentials.');
  }
 }catch(e){console.warn('Correctifs départements/responsables fédéraux:',e)}
})();
