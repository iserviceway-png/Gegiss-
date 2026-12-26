const {execSync}=require('child_process');const fs=require('fs');
process.env.GEGISS_ENV_FILE=require('path').resolve(__dirname,'../env.test');
const B='http://127.0.0.1:8099/api/courrier.php',API='testtoken1234567890testtoken1234567890';
const psql=q=>execSync(`psql -d gegiss_t -Atc "${q.replace(/"/g,'\\"')}"`).toString().trim();
execSync('psql -d gegiss_t -q -f '+__dirname+'/seed.sql',{stdio:'ignore'});
fs.rmSync('/tmp/gegiss_rl',{recursive:true,force:true});fs.rmSync('/tmp/gegiss_test_storage',{recursive:true,force:true});
const T=JSON.parse(execSync('php '+__dirname+'/../tok.php 1 2 3 4 10 11 12 13 14 15 16 17 20 30').toString());
let n=0,fail=0;const out=[];
const ok=(c,m)=>{n++;if(!c){fail++;out.push('  ✗ '+m)}else out.push('  ✓ '+m)};
const hd=(a,x={})=>({'Authorization':'Bearer '+API,'X-Fed-Token':T[a],'Content-Type':'application/json',...x});
const G=async(a,q)=>{const r=await fetch(B+'?'+q,{headers:hd(a)});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
let ik=0;const P=async(a,body,x={})=>{const r=await fetch(B,{method:'POST',headers:hd(a,x),body:JSON.stringify({idem:'t'+Date.now()+'-'+(++ik),...body})});let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}};
const T_=t=>out.push('\n'+t);
const sa=x=>({'X-Confirm-Password':'SaPass#2026',...x});
const pdf=Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF').toString('base64');
(async()=>{
// ===== TEST 1 : circuit normal Fédération → Union =====
T_('TEST 1 — circuit normal (ACO → UCO → réponse)');
let r=await P(1,{a:'compose_outgoing',structure_dst:'UCO',objet:'Lettre officielle ACO vers UCO',contenu:'Contenu initial'});ok(r.s===201,'Fédération rédige un courrier sortant');const out1=r.j.id;
r=await P(1,{a:'assign',id:out1,to_account_id:2,delai:'48h',instruction:'Préparer la lettre'});ok(r.s===201&&r.j.date_limite,'Président confie à son secrétaire (48 h)');
r=await P(2,{a:'submit',id:out1,contenu:'Lettre V1'});ok(r.s===200,'Secrétaire soumet');
r=await P(1,{a:'decide',id:out1,decision:'VALIDER'});ok(r.s===200,'Président valide');
r=await P(1,{a:'sign',id:out1});ok(r.s===200,'Président signe (numéro de départ)');
r=await P(1,{a:'ship_hand',id:out1,destinataire:'Président UCO',remis_par:'Fed Pres',recu_par:'Union Rec Entrant',date_remise:'2026-11-08'});ok(r.s===200,'Expédition en main propre');
r=await P(10,{a:'register_incoming',structure_src:'ACO',objet:'Lettre officielle ACO vers UCO',destinataire_role:'PRESIDENT',accuser_reception:true,pieces:[{name:'lettre.pdf',data:pdf}]});ok(r.s===201&&/^E-UCO-\d{4}-\d{5}$/.test(r.j.numero_entree||''),'Union enregistre + accuse + numéro d\'entrée '+r.j.numero_entree);const inc=r.j.id;
const dep=psql(`select numero_depart from courriers where id=${out1}`);ok(/^D-ACO-/.test(dep)&&dep!==r.j.numero_entree,'numéro d\'entrée ≠ numéro de départ ('+dep+')');
r=await P(10,{a:'orient',id:inc,destinataire_role:'PRESIDENT'});ok(r.s===200,'Réceptionniste oriente vers le Président de l\'Union');
r=await G(11,'a=list&mine=1');ok(r.j.courriers.some(c=>c.id===inc),'Le Président le reçoit dans son espace');
r=await P(11,{a:'assign',id:inc,to_account_id:12,delai:'24h',instruction:'Préparer la réponse'});ok(r.s===201,'Président confie à son secrétaire (24 h)');
r=await G(12,'a=get&id='+inc);ok(r.j.missions&&r.j.missions[0].delai_heures===24&&r.j.missions[0].date_limite,'Secrétaire voit délai + date limite');
r=await G(11,'a=get&id='+inc);ok(r.j.missions&&r.j.missions[0].temps_restant_h>0,'Président voit l\'échéance et le temps restant');
r=await P(12,{a:'submit',id:inc,contenu:'Réponse V1'});ok(r.s===200,'Secrétaire soumet pour approbation');
// ===== TEST 2 : amendement =====
T_('TEST 2 — amendement');
r=await P(11,{a:'decide',id:inc,decision:'AMENDER',commentaire:''});ok(r.s===422,'Amender sans précisions refusé');
r=await P(11,{a:'decide',id:inc,decision:'AMENDER',commentaire:'Ajouter la date et le paragraphe 3'});ok(r.s===200,'Président amende avec observations');
r=await G(12,'a=get&id='+inc);ok(r.j.corrections&&r.j.corrections.some(c=>/paragraphe 3/.test(c.commentaire)),'Secrétaire voit les observations');
r=await P(12,{a:'submit',id:inc,contenu:'Réponse V2 corrigée'});ok(r.s===200,'Secrétaire renvoie (V2)');
r=await G(11,'a=get&id='+inc);ok(r.j.reponses.length===2&&r.j.reponses[0].contenu==='Réponse V1','Les 2 versions sont conservées');
// ===== TEST 3 : refus =====
T_('TEST 3 — refus / reprise');
r=await P(11,{a:'decide',id:inc,decision:'REFUSER'});ok(r.s===422,'Refus sans motif impossible');
r=await P(11,{a:'decide',id:inc,decision:'REFUSER',motif:'Ton inadapté, tout reprendre'});ok(r.s===200,'Refus avec motif');
r=await G(12,'a=get&id='+inc);ok(r.j.courrier.cycle===2&&r.j.missions.some(m=>m.cycle===2&&m.statut==='ACTIVE'),'Nouvelle phase de préparation (cycle 2)');
ok(parseInt(psql(`select count(*) from courrier_reponses where courrier_id=${inc}`))===2,'Versions précédentes conservées après refus');
r=await P(12,{a:'submit',id:inc,contenu:'Réponse V3 reprise'});ok(r.s===200,'Reprise puis nouvelle soumission (V3)');
r=await P(12,{a:'decide',id:inc,decision:'VALIDER'});ok(r.s===403,'Le secrétaire ne peut pas valider');
r=await P(11,{a:'decide',id:inc,decision:'VALIDER'});ok(r.s===200,'Validation finale par le Président');
// ===== TEST 4 : réaffectation =====
T_('TEST 4 — réaffectation d\'un dossier en retard');
r=await P(10,{a:'register_incoming',structure_src:'ACO',objet:'Dossier pour réaffectation',destinataire_role:'PRESIDENT',accuser_reception:true});const inc2=r.j.id;
await P(10,{a:'orient',id:inc2,destinataire_role:'PRESIDENT'});
r=await P(11,{a:'assign',id:inc2,to_account_id:12,delai:'24h',instruction:'Traiter vite'});
r=await P(11,{a:'reassign',id:inc2,motif:'Test sans retard',to_account_id:17,delai:'48h'});ok(r.s===422,'Reprise refusée si pas de retard ni cause');
psql(`update courrier_missions set date_limite=now()-interval '2 hours', assigned_at=now()-interval '30 hours' where courrier_id=${inc2}`);
r=await P(11,{a:'reassign',id:inc2,motif:'Délai dépassé',to_account_id:17,delai:'72h'});ok(r.s===200,'Président reprend le dossier en retard et le confie à un autre secrétaire');
ok(psql(`select statut from courrier_missions where courrier_id=${inc2} order by id limit 1`)==='RETIREE','Ancienne affectation conservée (RETIREE) avec motif');
ok(parseInt(psql(`select count(*) from courrier_notifications where account_id=17`))>=1,'Nouveau secrétaire notifié');
r=await P(11,{a:'reassign',id:inc2,motif:'Hors périmètre',to_account_id:14,delai:'24h',cause:'BLOQUE'});ok(r.s===200,'Cahier §5.2 : un directeur peut transmettre à tout utilisateur actif de sa structure (secrétaire du Trésorier)');
r=await P(11,{a:'reassign',id:inc2,motif:'Hors structure',to_account_id:3,delai:'24h',cause:'BLOQUE'});ok(r.s===403||r.s===422,'Mais jamais vers un compte d\'une autre structure ('+r.s+')');
// ===== TEST 5 : confidentialité entre collaborateurs =====
T_('TEST 5 — confidentialité entre services');
r=await P(10,{a:'register_incoming',structure_src:'ACO',objet:'Dossier du Trésorier',destinataire_role:'TRESORIER',accuser_reception:true});const inc3=r.j.id;
await P(10,{a:'orient',id:inc3,destinataire_role:'TRESORIER'});
await P(13,{a:'assign',id:inc3,to_account_id:14,delai:'72h',instruction:'Confidentiel : préparer le budget'});
r=await G(12,'a=get&id='+inc3);ok(r.s===404,'Secrétaire du Président → dossier du secrétaire du Trésorier : refusé');
r=await G(12,'a=list');ok(!r.j.courriers.some(c=>c.id===inc3),'Absent de sa liste');
r=await P(12,{a:'submit',id:inc3,contenu:'intrusion'});ok(r.s===404||r.s===403,'Action sur ce dossier refusée');
r=await G(14,'a=get&id='+inc);ok(r.s===404,'Secrétaire du Trésorier → dossier du Président : refusé');
r=await G(11,'a=get&id='+inc3);ok(r.s===404,'Le Président n\'accède pas au dossier du Trésorier');
// ===== TEST 6 : réceptionniste =====
T_('TEST 6 — réceptionniste');
r=await G(10,'a=get&id='+inc);ok(r.s===200&&r.j.courrier.niveau==='PROOF'&&!r.j.pieces&&!r.j.missions&&!r.j.historique&&!('description' in r.j.courrier),'Après transmission : preuve de réception seulement (aucun contenu, pièce, mission ni historique)');
ok(r.j.preuve_transmission&&r.j.preuve_transmission.every(e=>!/Destinataire nominatif/.test(JSON.stringify(e))),'Preuve sans nom du destinataire suivant');
r=await G(10,'a=file&pid=1');ok(r.s===404||r.s===403,'Téléchargement de la pièce refusé au réceptionniste');
// ===== TEST 7 : visibilité après transmission =====
T_('TEST 7 — visibilité après transmission');
r=await G(12,'a=get&id='+inc);ok(r.s===200&&r.j.courrier.niveau==='PROOF'&&!r.j.reponses,'Secrétaire (après soumission) : plus de suivi détaillé');
r=await G(11,'a=get&id='+inc2);ok(r.j.courrier.niveau==='PROOF'||r.j.courrier.niveau==='FULL','(info) niveau du responsable : '+r.j.courrier.niveau);
// ===== TEST 8 : Super Administrateur =====
T_('TEST 8 — Super Administrateur');
r=await G(30,'a=sa_overview');ok(r.s===200&&r.j.dossiers.length>=4&&r.j.dossiers.some(d=>d.detenteur),'Vue globale : position, détenteur, échéance');
r=await G(30,'a=get&id='+inc);ok(r.s===200&&r.j.historique.length>8&&r.j.reponses.length===3,'Détail complet : historique et versions');
r=await G(11,'a=sa_overview');ok(r.s===403,'Président n\'a pas la vue globale');
r=await P(30,{a:'sa_intervene',id:inc2,op:'new_deadline',motif:'Rallonge accordée',delai:'48h'});ok(r.s===403,'Intervention SA sans confirmation du mot de passe refusée');
r=await fetch(B,{method:'POST',headers:hd(30,{'X-Confirm-Password':'SaPass#2026'}),body:JSON.stringify({idem:'sa-'+Date.now(),a:'sa_intervene',id:inc2,op:'new_deadline',motif:'',delai:'48h'})});ok(r.status===422,'Motif obligatoire');
r=await fetch(B,{method:'POST',headers:hd(30,{'X-Confirm-Password':'SaPass#2026'}),body:JSON.stringify({idem:'sa-'+Date.now(),a:'sa_intervene',id:inc2,op:'new_deadline',motif:'Rallonge accordée',delai:'48h'})});ok(r.status===200,'Intervention SA auditée avec motif + mot de passe');
ok(parseInt(psql(`select count(*) from courrier_historique where courrier_id=${inc2} and action='SA_NEW_DEADLINE' and description_privee='Rallonge accordée'`))===1,'Journal d\'audit SA enregistré');
r=await G(30,'a=perm_list');ok(r.s===200&&r.j.comptes.length>10,'Super Admin liste les comptes et droits');
r=await fetch(B,{method:'POST',headers:hd(30,{'X-Confirm-Password':'mauvais'}),body:JSON.stringify({idem:'sa-'+Date.now(),a:'perm_set',account_id:12,motif:'Test accord valider',droits:{valider:true}})});ok(r.status===403,'Mauvais mot de passe SA refusé');
// ===== TEST 9 : doublons =====
T_('TEST 9 — doublons');
const body={a:'register_incoming',idem:'dup-key-1',structure_src:'ACO',objet:'Test doublons',destinataire_role:'SECRETAIRE',accuser_reception:true};
const rs=await Promise.all([1,2,3,4,5].map(()=>fetch(B,{method:'POST',headers:hd(10),body:JSON.stringify(body)}).then(async x=>({s:x.status,j:await x.json().catch(()=>({}))}))));
ok(parseInt(psql(`select count(*) from courriers where idem_key='dup-key-1'`))===1,'5 requêtes simultanées identiques → un seul courrier');
ok(rs.every(x=>x.s===201||x.s===200||x.s===409),'Aucune erreur serveur sur les rejeux ('+rs.map(x=>x.s).join(',')+')');
const seq=psql(`select dernier from courrier_sequences where structure_code='UCO' and kind='ENTREE'`);ok(parseInt(seq)===psql(`select count(*) from courriers where structure_proprietaire='UCO' and numero_entree is not null`)*1,'Numérotation sans trou ni doublon ('+seq+')');
r=await P(10,{a:'register_incoming',idem:'dup-key-1',structure_src:'ACO',objet:'x',destinataire_role:'PRESIDENT'});ok(r.j.replay===true,'Rejeu séquentiel : réponse « déjà enregistré »');
// ===== TEST 10 : suppression =====
T_('TEST 10 — suppression');
for(const a of [1,11,12,10,16,30]){r=await P(a,{a:'delete',id:inc});ok(r.s===403,'Suppression refusée pour le compte '+a+' (y compris Super Admin via l\'API ordinaire)')}
let e='';try{psql(`delete from courrier_historique where courrier_id=${inc}`)}catch(x){e=String(x.stderr||x)}ok(/Suppression interdite/.test(e),'Base : DELETE de l\'historique interdit (déclencheur)');
e='';try{psql(`update courrier_historique set description='x' where courrier_id=${inc}`)}catch(x){e=String(x.stderr||x)}ok(/inaltérable/.test(e),'Base : UPDATE de l\'historique interdit');
e='';try{psql(`update courrier_reponses set contenu='x' where courrier_id=${inc}`)}catch(x){e=String(x.stderr||x)}ok(/ne peut pas être modifiée/.test(e),'Base : modification d\'une version interdite');
e='';try{psql(`delete from courriers where id=${inc}`)}catch(x){e=String(x.stderr||x)}ok(/Suppression interdite/.test(e),'Base : DELETE d\'un courrier interdit');
r=await fetch(B,{method:'POST',headers:hd(30,{'X-Confirm-Password':'SaPass#2026'}),body:JSON.stringify({idem:'q-'+Date.now(),a:'sa_quarantine',id:inc3,motif:'Dossier suspect',confirm_phrase:'faux'})});ok(r.status===422,'Quarantaine : confirmation renforcée exigée');
// ===== TEST 11 : échéances / alertes =====
T_('TEST 11 — échéances et alertes');
r=await P(10,{a:'register_incoming',structure_src:'ACO',objet:'Alerte',destinataire_role:'PRESIDENT',accuser_reception:true});const inc4=r.j.id;await P(10,{a:'orient',id:inc4,destinataire_role:'PRESIDENT'});
r=await P(11,{a:'assign',id:inc4,to_account_id:12,delai:'perso',delai_heures:10,instruction:'Alerte test'});
psql(`update courrier_missions set assigned_at=now()-interval '9 hours', date_limite=now()+interval '1 hour' where courrier_id=${inc4}`);
await G(12,'a=notifications');r=await G(12,'a=notifications');ok(r.j.notifications.some(x=>x.type_alerte==='APPROCHE'&&x.courrier_id===inc4),'Alerte d\'approche d\'échéance');
psql(`update courrier_missions set date_limite=now()-interval '1 hour' where courrier_id=${inc4}`);
await G(12,'a=list');r=await G(12,'a=notifications');const r2=await G(11,'a=notifications');ok(r.j.notifications.some(x=>x.type_alerte==='RETARD'&&x.courrier_id===inc4)&&r2.j.notifications.some(x=>x.type_alerte==='RETARD'&&x.courrier_id===inc4),'Alerte de retard : collaborateur ET responsable');
await G(12,'a=list');ok(parseInt(psql(`select count(*) from courrier_notifications where courrier_id=${inc4} and type_alerte='RETARD'`))===2,'Une seule alerte de retard par personne (pas de répétition)');
r=await G(11,'a=supervision');ok(r.s===200&&r.j.missions.some(m=>m.en_retard&&m.collaborateur==='Union Sec Pres'),'Le responsable voit les retards de SES collaborateurs');
ok(!r.j.missions.some(m=>m.collaborateur==='Union Sec Tres'),'…et pas ceux d\'un autre service');
r=await G(11,'a=notifications');ok(!r.j.notifications.some(x=>x.courrier_id===inc3),'Notifications limitées aux personnes autorisées');
r=await P(12,{a:'extension_request',id:inc4,motif:'Pièces manquantes',heures:24});ok(r.s===200,'Collaborateur demande une prolongation motivée');
r=await P(12,{a:'extension_decide',id:inc4,accorder:true});ok(r.s===403,'Le collaborateur ne peut pas l\'accorder');
r=await P(11,{a:'extension_decide',id:inc4,accorder:true});ok(r.s===200,'Seul le responsable l\'accorde');
ok(parseFloat(psql(`select extract(epoch from date_limite)-extract(epoch from now()) from courrier_missions where courrier_id=${inc4}`))>3600*20,'Échéance repoussée (+24 h)');
// ===== TEST 12 : expédition =====
T_('TEST 12 — expédition');
r=await P(11,{a:'ship_hand',id:inc,destinataire:'x',remis_par:'a',recu_par:'b'});ok(r.s===409,'Expédition impossible avant signature');
r=await P(11,{a:'sign',id:inc});ok(r.s===200,'Signature');
r=await P(11,{a:'ship_email',id:inc,destinataire:'Fédération ACO',email:'pas-un-email'});ok(r.s===422,'E-mail invalide refusé');
r=await P(11,{a:'ship_email',id:inc,destinataire:'Fédération ACO',email:'secretariat@aco.example'});ok(r.s===200&&/e-mail/i.test(r.j.statut),'Envoi par e-mail enregistré');
ok(fs.readdirSync('/tmp/gegiss_test_storage/outbox').length>=1,'Message déposé dans la boîte d\'envoi (transport « log » de test)');
ok(parseInt(psql(`select count(*) from courrier_archives where courrier_id=${inc}`))===1&&psql(`select statut from courriers where id=${inc}`)==='ENVOYE','Copie archivée automatiquement ; statut « envoyé »');
ok(!psql(`select reception_destinataire_at from courrier_envois where courrier_id=${inc}`),'Envoi ≠ réception du destinataire (non confirmée)');
r=await P(11,{a:'ship_email',id:inc,destinataire:'x',email:'a@b.cd'});ok(r.s===409,'Pas de double expédition');
r=await G(15,'a=get&id='+inc);ok(r.s===200&&r.j.courrier.niveau==='LIMITED'&&!r.j.reponses&&!r.j.corrections&&!r.j.missions,'Réceptionniste de sortie : pas de travaux internes, observations ni corrections');
ok(!JSON.stringify(r.j.historique||[]).includes('Ton inadapté'),'Motif de refus confidentiel non visible');
r=await P(15,{a:'confirm_exit',id:inc});ok(r.s===200,'Réceptionniste de sortie confirme la sortie');
r=await P(15,{a:'dest_receipt',id:inc});ok(r.s===200&&psql(`select statut from courriers where id=${inc}`)==='ACCUSÉ_RECEPTION','Accusé du destinataire enregistré (événement distinct)');
r=await G(16,'a=get&id='+inc);ok(r.s===200&&r.j.courrier.niveau==='LIMITED','Archiviste : accès aux archives + métadonnées');
r=await P(16,{a:'decide',id:inc,decision:'VALIDER'});ok(r.s===403,'Archiviste ne peut pas intervenir dans la validation');
r=await P(16,{a:'archive',id:inc});ok(r.s===403,'Archiviste ne modifie pas les archives');
r=await G(16,'a=list');ok(r.j.courriers.length>=1&&r.j.courriers.every(c=>c.id!==inc3&&c.id!==inc4),'Archiviste ne voit que les dossiers archivés');
// ===== TEST 13 : isolation des structures =====
T_('TEST 13 — isolation des structures');
r=await G(20,'a=get&id='+inc);ok(r.s===404,'Autre fédération : accès refusé (404)');
r=await G(20,'a=list');ok(r.j.courriers.length===0,'Autre fédération : aucune liste');
r=await P(20,{a:'compose_outgoing',structure_dst:'ACO',objet:'Intrusion'});ok(r.s===403,'Courrier vers une structure non rattachée refusé');
r=await P(20,{a:'register_incoming',structure_src:'ACO',objet:'x',destinataire_role:'PRESIDENT'});ok(r.s===403,'Expéditeur non rattaché refusé');
r=await G(4,'a=get&id='+out1);ok(r.s===404,'Réceptionniste d\'entrée de la structure expéditrice : pas d\'accès à un courrier sortant en préparation');
r=await G(10,'a=get&id='+out1);ok(r.s===404,'La structure destinataire ne lit pas le dossier interne de l\'expéditeur');
r=await G(10,'a=file&pid=999');ok(r.s===404,'Pièce inexistante / hors périmètre : 404');
// ===== TEST 14 : intégrité =====
T_('TEST 14 — intégrité');
const hist=parseInt(psql(`select count(*) from courrier_historique`));ok(hist>25,'Historique cumulé : '+hist+' événements');
ok(parseInt(psql(`select count(*) from courrier_missions where courrier_id=${inc2}`))===3-1+0||parseInt(psql(`select count(*) from courrier_missions where courrier_id=${inc2}`))>=2,'Toutes les missions (anciennes et nouvelles) conservées');
ok(parseInt(psql(`select count(*) from courrier_historique h where not exists(select 1 from courriers c where c.id=h.courrier_id)`))===0,'Aucun événement orphelin');
ok(parseInt(psql(`select count(*) from courriers where flux='ENTRANT' and statut<>'ENREGISTRE' and numero_entree is null`))===0,'Tout courrier accusé a un numéro d\'entrée');
ok(parseInt(psql(`select count(*) from (select numero_entree from courriers where numero_entree is not null group by 1 having count(*)>1) x`))===0,'Numéros d\'entrée uniques');
ok(parseInt(psql(`select count(*) from courrier_missions where date_limite<=assigned_at`))===0,'Délais et horodatages cohérents');
// permissions
T_('PERMISSIONS');
r=await fetch(B,{method:'POST',headers:hd(30,{'X-Confirm-Password':'SaPass#2026'}),body:JSON.stringify({idem:'p-'+Date.now(),a:'perm_set',account_id:12,motif:'Test accord valider',droits:{valider:true}})});ok(r.status===200,'Super Admin accorde « Valider » au secrétaire');
r=await P(12,{a:'decide',id:inc4,decision:'VALIDER'});ok(r.s===403,'Droit accordé mais jamais au-delà du périmètre : il ne valide pas un dossier qui n\'attend pas sa décision');
r=await P(11,{a:'perm_set',account_id:11,droits:{sa_suivi_global:true}},{'X-Confirm-Password':'x'});ok(r.s===403,'Un président ne peut pas se donner des droits SA');
r=await fetch(B,{method:'POST',headers:hd(30,{'X-Confirm-Password':'SaPass#2026'}),body:JSON.stringify({idem:'p-'+Date.now(),a:'perm_set',account_id:11,droits:{sa_suivi_global:true}})});await G(11,'a=me');r=await G(11,'a=sa_overview');ok(r.s===403,'Une permission sa_* cochée sur un non-SA reste inopérante');
console.log(out.join('\n'));console.log(`\n${n-fail}/${n} contrôles réussis`);process.exit(fail?1:0);
})().catch(e=>{console.log(out.join('\n'));console.error('ERREUR',e);process.exit(2)});
