// V1.77 — Courrier externe : annuaire de contacts, circuit entrant/sortant, bordereaux, registre, accusé, tableau de bord, délais moyens.
const {chromium}=require('playwright');const URL_='http://127.0.0.1:'+(process.env.PORT||8099)+'/index.html';
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c)fail++;console.log((c?'  ✓ ':'  ✗ ')+m)};
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:1300,height:900}})).newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
const ev=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
await pg.goto(URL_);await W(800);
await ev(()=>loginUI());await pg.fill('#lg','admin');await pg.fill('#pw','admin123');await ev(()=>login());await W(900);
const setv=(id,v)=>ev(([id,v])=>{document.getElementById(id).value=v},[id,v]);
const iso=k=>ev(k=>{const d=new Date();d.setDate(d.getDate()-k);return d.toISOString().slice(0,10)},k);
await ev(()=>{window.__al=[];window.alert=m=>window.__al.push(String(m));window.__pr=[];window.printDoc=h=>window.__pr.push(h);window.askInput=(t,h,d,cb)=>cb(window.__ans!==undefined?window.__ans:(d||'ok'));
 db.eg.nom='Eglise A';db.contactsExt=[];db.courrierExt=[];db.bordereaux=[];save();go('secretariat')});await W(300);
ok(await ev(()=>!!document.getElementById('cex_card')),'carte « Courrier externe » visible dans le Secrétariat');
ok(await ev(()=>/Donnée absente/.test(document.getElementById('cex_card').textContent)),'délais moyens : « Donnée absente » tant qu\'aucune date n\'existe');
// Annuaire
await ev(()=>GCEX.open('contact'));await W(150);
await ev(()=>GCEX.saveContact());ok(await ev(()=>window.__al.pop().includes('obligatoires')&&db.contactsExt.length===0),'contact : institution et correspondant obligatoires');
await setv('cx_inst','Banque Test');await setv('cx_nom','M. Kabila');await setv('cx_mail','pas-un-mail');await ev(()=>GCEX.saveContact());
ok(await ev(()=>/invalide/.test(window.__al.pop())&&db.contactsExt.length===0),'contact : e-mail invalide refusé');
await setv('cx_mail','k@banque.cd');await setv('cx_fn','Directeur');await setv('cx_tel','+243 800');await ev(()=>GCEX.saveContact());await W(200);
ok(await ev(()=>db.contactsExt.length===1&&db.contactsExt[0].egl==='Eglise A'),'contact créé');
await ev(()=>GCEX.open('contact'));await setv('cx_inst','banque test');await setv('cx_nom','m. kabila');await ev(()=>GCEX.saveContact());
ok(await ev(()=>/existe déjà/.test(window.__al.pop())&&db.contactsExt.length===1),'doublon de contact refusé');
await ev(()=>GCEX.close());
await ev(()=>GCEX.open('contact'));await setv('cx_inst','ONG Test');await setv('cx_nom','Mme Lumu');await ev(()=>GCEX.saveContact());await W(150);
ok(await ev(()=>db.contactsExt.length===2),'second contact');
// Courrier entrant
const cid=await ev(()=>db.contactsExt[0].id);const cid2=await ev(()=>db.contactsExt[1].id);
await ev(()=>GCEX.open('courrier'));await W(150);
await setv('cx_sens','Entrant');await setv('cx_ct',cid);await setv('cx_obj','Demande de partenariat');await setv('cx_pri','Urgente');await setv('cx_conf','Confidentiel');
await ev(()=>{GCEX.saveCourrier();GCEX.saveCourrier()});await W(200);
const c1=await ev(()=>({n:db.courrierExt.length,o:db.courrierExt[0]}));
ok(c1.n===1&&c1.o.st==='Reçu'&&/^CEE-\d{4}-001$/.test(c1.o.ref),'courrier entrant : 1 seul enregistrement malgré 2 appels rapides, statut « Reçu », réf. '+c1.o.ref);
ok(c1.o.ci.institution==='Banque Test'&&c1.o.pri==='Urgente'&&c1.o.conf==='Confidentiel','contact, priorité et confidentialité enregistrés');
// circuit entrant
const id1=c1.o.id;await ev(()=>{window.__ans='Président'});
await ev(i=>GCEX.act(i,'traitement'),id1);ok(await ev(()=>db.courrierExt[0].st==='Reçu'),'transition interdite (Reçu → En traitement) refusée');
await ev(i=>GCEX.act(i,'orienter'),id1);ok(await ev(()=>db.courrierExt[0].st==='Transmis'&&db.courrierExt[0].orient==='Président'),'orientation vers le Président → « Transmis »');
await ev(i=>GCEX.act(i,'traitement'),id1);await ev(i=>GCEX.act(i,'traite'),id1);
ok(await ev(()=>db.courrierExt[0].st==='Traité'),'prise en charge puis traité');
await ev(i=>GCEX.act(i,'accuse'),id1);ok(await ev(()=>window.__pr.pop().includes('ACCUSÉ DE RÉCEPTION')),'accusé de réception imprimable');
await ev(i=>GCEX.act(i,'archiver'),id1);ok(await ev(()=>db.courrierExt[0].st==='Archivé'&&db.courrierExt[0].h.length===5),'archivé ; historique complet (5 étapes)');
// courrier sortant
await W(700);
await ev(()=>GCEX.open('courrier'));await setv('cx_sens','Sortant');await setv('cx_ct',cid2);await setv('cx_obj','Lettre de remerciement');await ev(()=>GCEX.saveCourrier());await W(700);
const id2=await ev(()=>db.courrierExt[1].id);ok(await ev(()=>db.courrierExt[1].st==='Brouillon'&&/^CES-/.test(db.courrierExt[1].ref)),'courrier sortant créé en « Brouillon » (CES-…)');
await ev(i=>GCEX.act(i,'expedier'),id2);ok(await ev(()=>db.courrierExt[1].st==='Brouillon'),'expédition impossible avant validation');
await ev(i=>GCEX.act(i,'valider'),id2);await ev(()=>{window.__ans='Remise en mains propres, accusé signé'});await ev(i=>GCEX.act(i,'expedier'),id2);
ok(await ev(()=>db.courrierExt[1].st==='Expédié'&&/mains propres/.test(db.courrierExt[1].preuve)&&db.courrierExt[1].dateOp),'validé puis expédié avec preuve d\'expédition');
// délais moyens à partir de dates réelles
const d3=await iso(3),d2=await iso(2),d4=await iso(4);
await ev(([a,b,c])=>{const E=db.courrierExt;E[0].h.find(h=>h.s==='Reçu').d=a;E[0].h.find(h=>h.s==='Traité').d=today();E[1].h.find(h=>h.s==='Brouillon').d=b;db.docs.push({id:'dx1',ref:'DOC-X-001',egl:'Eglise A',type:'Lettre officielle',sens:'Sortant',objet:'Doc sortant archivé',destE:'Eglise B',date:c,da:today(),st:'Archivé',archive:{date:today()}});save()},[d3,d2,d4]);
const S=await ev(()=>GCEX.stats());
ok(S.dEnt&&S.dEnt.avg===3&&S.dEnt.n===1,'délai moyen entrant = 3 jours (réception → traité)');
ok(S.dSort&&S.dSort.avg===2,'délai moyen sortant = 2 jours (rédaction → expédition)');
ok(S.dDoc&&S.dDoc.avg===4,'délai moyen des documents sortants du Secrétariat = 4 jours');
ok(S.entrants===1&&S.sortants===2&&S.externes===2&&S.urgents===0&&S.archives===2,'tableau de bord : entrants 1, sortants 2 (1 externe + 1 document), externes 2, archivés 2');
// bordereau
await ev(()=>GCEX.open('bordereau'));await W(150);
ok(await ev(()=>document.querySelectorAll('.cx_bi').length===2),'bordereau : 2 courriers sortants éligibles (externe expédié + document archivé)');
await ev(()=>{GCEX.saveBd()});ok(await ev(()=>/au moins/.test(window.__al.pop())),'bordereau sans sélection refusé');
await ev(()=>{document.querySelectorAll('.cx_bi').forEach(c=>c.checked=true);document.getElementById('cx_bdw').value='Coursier DHL';GCEX.saveBd();GCEX.saveBd()});await W(200);
const B=await ev(()=>db.bordereaux);ok(B.length===1&&/^BE-\d{4}-001$/.test(B[0].num)&&B[0].items.length===2,'bordereau '+B[0].num+' créé (2 courriers) — un seul malgré 2 appels rapides');
await ev(()=>GCEX.open('bordereau'));ok(await ev(()=>/Aucun courrier sortant/.test(document.getElementById('cex_card').textContent)),'anti-doublon : les courriers déjà bordereautés ne sont plus proposés');await ev(()=>GCEX.close());
await ev(i=>GCEX.printBd(i),B[0].id);const ph=await ev(()=>window.__pr.pop());
ok(/BORDEREAU D’EXPÉDITION/.test(ph)&&/Coursier DHL/.test(ph)&&/Réception \(destinataire\)/.test(ph)&&/Lettre de remerciement/.test(ph)&&/Doc sortant archivé/.test(ph),'bordereau imprimable : contenu, remis à, 3 espaces de signature');
await ev(()=>{window.__ans=''});await ev(i=>GCEX.cancelBd(i),B[0].id);ok(await ev(()=>db.bordereaux[0].st==='Émis'),'annulation sans motif refusée');
await ev(()=>{window.__ans='Erreur de saisie'});await ev(i=>GCEX.cancelBd(i),B[0].id);ok(await ev(()=>db.bordereaux[0].st==='Annulé'&&db.bordereaux[0].motif==='Erreur de saisie'),'annulation motivée conservée (aucune suppression)');
await ev(()=>GCEX.open('bordereau'));ok(await ev(()=>document.querySelectorAll('.cx_bi').length===2),'courriers de nouveau disponibles après annulation');await ev(()=>GCEX.close());
// registre
await ev(()=>GCEX.register());ok(await ev(()=>{const h=window.__pr.pop();return /REGISTRE DU COURRIER/.test(h)&&/CEE-/.test(h)&&/DOC-X-001/.test(h)}),'registre du courrier imprimable (courrier externe + documents)');
// filtres
await ev(()=>{ST_=1});await setv('cx_fsens','Sortant');await ev(()=>GCEX.filter());ok(await ev(()=>!/CEE-/.test(document.getElementById('cex_card').textContent.split('Courrier externe (entrant')[1].split('Annuaire')[0])),'filtre par type : entrants masqués');await setv('cx_fsens','');await ev(()=>GCEX.filter());
// contacts : suppression / désactivation
await ev(i=>GCEX.delContact(i),cid);ok(await ev(()=>db.contactsExt.length===2&&db.contactsExt[0].inactif===true),'contact utilisé : désactivé, pas supprimé (historique conservé)');
await ev(()=>{db.contactsExt.push({id:'cz',egl:'Eglise A',institution:'Libre',nom:'Z'});GCEX.delContact('cz')});ok(await ev(()=>!db.contactsExt.some(c=>c.id==='cz')),'contact jamais utilisé : supprimable');
// autorisations
const before=await ev(()=>JSON.stringify([db.contactsExt,db.courrierExt,db.bordereaux]));
await ev(()=>{window.__me=me.role;me.role='tresorier';window.__al=[]});
await ev(()=>{GCEX.open('contact');GCEX.saveContact();GCEX.act(db.courrierExt[1].id,'archiver');GCEX.saveBd()});
ok(await ev(()=>JSON.stringify([db.contactsExt,db.courrierExt,db.bordereaux]))===before&&await ev(()=>window.__al.length>0),'rôle sans droit secrétariat : toutes les écritures refusées avec message');
await ev(()=>{me.role='admin'});
ok(await ev(()=>db.docs.find(d=>d.id==='dx1').st==='Archivé'&&db.docs.length===1),'documents existants du Secrétariat non modifiés');
ok(!errs.length,'aucune erreur JS ('+errs.slice(0,2).join(' | ')+')');
console.log('\n'+(n-fail)+'/'+n+' contrôles réussis');await br.close();process.exit(fail?1:0)})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
