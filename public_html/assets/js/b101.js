
/* =====================================================================
   GEGISS V1.61 — PORTAIL PUBLIC (page d'accueil officielle)
   ---------------------------------------------------------------------
   Couche ajoutée APRÈS tous les modules existants. Elle ne remplace aucun
   système d'authentification : elle s'appuie sur les comptes, rôles,
   codes membres et responsables fédéraux déjà enregistrés dans GEGISS.
   - landing()  (« Connecte-moi à ») est enveloppée : sans mode choisi,
     on affiche le portail public ; avec un mode, on affiche la page
     existante filtrée selon le niveau d'accès.
   - Visiteur : Espace Admin et liens du personnel retirés.
   - Membre   : code membre vérifié (pinH) + nom + téléphone, mêmes
     verrous anti-essais que l'espace membre existant.
   - Responsable fédéral : identifiants vérifiés sur db.fedResp / comptes
     administrateurs ; l'Espace Admin s'ouvre ensuite par la procédure
     existante (fedAdminLogin, vérification faciale UCO incluse).
   Photos : Pexels (licence Pexels, usage libre) — crédits dans PHOTOS.
   ===================================================================== */
(function(){'use strict';
if(window.__gp161)return;window.__gp161=1;
const VERSION='1.70';
/* GP_CFG.mode : 'merged' (page web + app dans un seul fichier), 'site' (page web seule), 'app' (application seule) */
const CFG=Object.assign({mode:'merged',appUrl:'gegiss-app.html',siteUrl:'index.html'},window.GP_CFG||{});
const SITE=CFG.mode==='site',APPO=CFG.mode==='app';
const goApp=(acc,extra)=>{location.href=CFG.appUrl+'#acces='+encodeURIComponent(acc)+(extra||'')};
const goSite=()=>{location.href=CFG.siteUrl+'#/'};
const G=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const DB=()=>{try{return db}catch(e){return null}};
const ME=()=>{try{return (typeof me!=='undefined'&&me&&!me.blocked)?me:null}catch(e){return null}};
const LOGO=()=>{try{return INTRO_LOGO}catch(e){return ''}};
const lsg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const NOW=()=>Date.now();
const UID=()=>{try{return uid()}catch(e){return NOW().toString(36)+Math.random().toString(36).slice(2,8)}};
const TODAY=()=>new Date().toISOString().slice(0,10);
const LOG=(a,u,r)=>{try{log(a,u,r);save()}catch(e){}};
const safe=(f,d)=>{try{return f()}catch(e){try{console.warn('[portail]',e)}catch(_){}return d}};
/* URL sûre pour une image (fichier local du site, data:image, https) */
const IMG=v=>{v=String(v||'').trim();if(!v)return '';if(/^assets\/[\w\-./]+\.(webp|jpe?g|png)$/i.test(v))return v;if(SITE&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v))return v;try{return window.SU?SU(v):''}catch(e){return ''}};

/* ---------------- photos (Pexels, licence Pexels) ---------------- */
const PH=(f)=>{const e=window.GP_IMG&&window.GP_IMG[f];return e?{src:e,srcm:''}:{src:'assets/photos/'+f+'.webp',srcm:'assets/photos/'+f+'-m.webp'}};
const PHOTOS={
  louange:{...PH('louange'),alt:'Assemblée africaine en louange, mains levées vers Dieu',by:'Speak Media Uganda',url:'https://www.pexels.com/photo/vibrant-outdoor-group-prayer-gathering-37826398/'},
  chorale:{...PH('chorale'),alt:'Chorale gospel africaine chantant avec joie',by:'Megwara Favour',url:'https://www.pexels.com/photo/energetic-church-choir-singing-in-lagos-30550589/'},
  priere:{...PH('priere'),alt:'Femme africaine en prière, mains jointes, à la lumière des bougies',by:'Tosin Superson',url:'https://www.pexels.com/photo/prayer-and-devotion-in-a-nigerian-church-30356537/'},
  culte:{...PH('culte-sabbat'),alt:'Deux responsables de l’Église assis parmi les fidèles pendant le culte',by:'Bobby Dimas',url:'https://www.pexels.com/photo/vibrant-sunday-service-in-ornate-church-interior-38232286/'},
  bible:{...PH('bible'),alt:'Bible ouverte sous une lumière douce',by:'Nicole Finkel',url:'https://www.pexels.com/photo/close-up-of-open-bible-on-table-11696719/'},
  enfant:{...PH('enfant-espoir'),own:1,alt:'Enfants éclaireurs en uniforme, souriants',by:'GEGISS',url:''},
  sabbat:{...PH('sabbat'),alt:'Assemblée en prière et en adoration pendant le culte du Sabbat',by:'MBARAGA BERNARD',url:'https://www.pexels.com/photo/joyful-celebration-in-a-vibrant-church-setting-35388499/'},
  service:{...PH('carte-service'),alt:'Bénévoles distribuant des vêtements à la communauté',by:'Speak Media Uganda',url:'https://www.pexels.com/photo/community-food-distribution-event-34455714/'},
  encourage:{...PH('encouragement'),own:1,alt:'Une femme assise face à la mer au coucher du soleil',by:'GEGISS',url:''},
  campTentes1:{...PH('campTentes1'),own:1,alt:'Camp meeting : tentes vertes dans la forêt et repas partagé',by:'GEGISS',url:''},
  campTentes2:{...PH('campTentes2'),own:1,alt:'Grande tente bleue et blanche du camp meeting, assemblée sous la tente',by:'GEGISS',url:''},
  choraleBleue:{...PH('choraleBleue'),own:1,alt:'Chorale en robes bleues et étoles dorées pendant un chant',by:'GEGISS',url:''},
  priereA:{...PH('priereA'),own:1,alt:'Fidèles en prière, mains ouvertes, en noir et blanc',by:'GEGISS',url:''},
  priereB:{...PH('priereB'),own:1,alt:'Femme en prière, les yeux fermés, au milieu de l’assemblée',by:'GEGISS',url:''},
  priereC:{...PH('priereC'),own:1,alt:'Foule en prière, mains levées vers le ciel',by:'GEGISS',url:''},
  evenements:{...PH('evenements'),own:1,alt:'Camp meeting : tentes dressées sous les palmiers',by:'GEGISS',url:''},
  choraleDos:{...PH('chorale-dos'),own:1,alt:'Chorale en robes colorées pendant un chant',by:'GEGISS',url:''},
  blog:{...PH('blog'),own:1,alt:'Femmes réunies en adoration',by:'GEGISS',url:''},
  chant:{...PH('louange-nb'),own:1,alt:'Mains levées en louange pendant le culte',by:'GEGISS',url:''},
  pasteur:{...PH('pasteur'),own:1,alt:'Pasteur les bras ouverts devant l’assemblée',by:'GEGISS',url:''},
  medPriere:{...PH('med-priere'),own:1,alt:'Homme en prière, mains jointes devant une Bible',by:'GEGISS',url:''},
  medBible:{...PH('med-bible'),own:1,alt:'Bible ouverte sous une lumière douce',by:'GEGISS',url:''},
  medRecueil:{...PH('med-recueil'),own:1,alt:'Femme recueillie en prière à la lumière des bougies',by:'GEGISS',url:''},
  ensEtude:{...PH('ens-etude'),own:1,alt:'Étude biblique en groupe',by:'GEGISS',url:''},
  ensPred:{...PH('ens-predication'),own:1,alt:'Prédicateur présentant un enseignement devant l’assemblée',by:'GEGISS',url:''},
  ensGroupe:{...PH('ens-groupe'),own:1,alt:'Membres réunis et souriants pendant le culte',by:'GEGISS',url:''},
  vieCulte:{...PH('vie-culte'),own:1,alt:'Fidèle en prière à genoux pendant le culte',by:'GEGISS',url:''},
  vieService:{...PH('vie-service'),alt:'Bénévoles apportant de l’aide à une personne en fauteuil roulant',by:'RDNE Stock project',url:'https://www.pexels.com/photo/love-people-africa-travel-6646878/'},
  vieCommunion:{...PH('vie-communion'),own:1,alt:'Membres réunis dans la communion fraternelle',by:'GEGISS',url:''},
  /* photographies fournies par GEGISS (own:1 = hors crédits Pexels) */
  jeunesse:{...PH('jeunesse'),own:1,alt:'Responsables de la jeunesse adventiste en tenue officielle verte, foulard jaune au cou, pouces levés sur une pelouse',by:'GEGISS',url:''},
  mifem:{...PH('mifem'),own:1,alt:'Deux femmes du département MIFEM, souriantes, en tenues bleues « Femmes pour Christ — J’irai atteindre mon monde »',by:'GEGISS',url:''},
  sabbatPsaume:{...PH('sabbatPsaume'),own:1,alt:'Fidèles montant vers l’église au coucher du soleil',by:'GEGISS',url:''},
  proverbes:{...PH('proverbes'),own:1,alt:'Une femme assise sur un rocher face à la mer au coucher du soleil, Proverbes 3:5-6',by:'GEGISS',url:''},
  priereFemme:{...PH('priereFemme'),own:1,alt:'Femme africaine en prière, mains jointes, à la lumière des bougies',by:'GEGISS',url:''},
  egliseSoir:{...PH('egliseSoir'),own:1,alt:'Fidèles montant vers une église au coucher du soleil, entre les palmiers',by:'GEGISS',url:''},
  adminUnion:{...PH('adminUnion'),own:1,alt:'Administrateurs de l’Union assis parmi les fidèles pendant le culte, Bible sur les genoux',by:'GEGISS',url:''},
  adminPres:{...PH('adminPres'),own:1,alt:'Administrateurs de l’Union et de la Division accueillis lors d’un culte d’ensemble en présence du Président de la République',by:'GEGISS',url:''},
  choraleGospel:{...PH('choraleGospel'),own:1,alt:'Chorale gospel en robes rouges, mains levées',by:'GEGISS',url:''},
  mamans:{...PH('mamans'),own:1,alt:'Groupe de mamans du département MIFEM réunies en plein air, tee-shirts « Voix de la femme »',by:'GEGISS',url:''},
  tem1:{...PH('tem1'),own:1,alt:'Une main tendue vers la lumière : témoignage de foi',by:'GEGISS',url:''},
  tem2:{...PH('tem2'),own:1,alt:'Un avocat plaidant devant un tribunal : témoignage de justice et de foi',by:'GEGISS',url:''},
  tem3:{...PH('tem3'),own:1,alt:'Un orateur à la tribune devant l’assemblée : témoignage',by:'GEGISS',url:''},
  vc1:{...PH('vc1'),own:1,alt:'Un homme en prière, la tête baissée, dans le recueillement',by:'GEGISS',url:''},
  vc2:{...PH('vc2'),own:1,alt:'Une femme à genoux en prière',by:'GEGISS',url:''},
  vc3:{...PH('vc3'),own:1,alt:'Une femme au tribunal : vie chrétienne et intégrité',by:'GEGISS',url:''},
  chor7:{...PH('chor7'),own:1,alt:'Chorale en tenues colorées chantant à l’église',by:'GEGISS',url:''},
  chor8:{...PH('chor8'),own:1,alt:'Chorale en tenues rouges chantant pour le Seigneur',by:'GEGISS',url:''},
  chor9:{...PH('chor9'),own:1,alt:'Foule de fidèles rassemblée dans l’adoration',by:'GEGISS',url:''},
  pas1:{...PH('pas1'),own:1,alt:'Un pasteur à la tribune devant l’assemblée',by:'GEGISS',url:''},
  pas2:{...PH('pas2'),own:1,alt:'Un pasteur, les bras levés, bénissant l’assemblée',by:'GEGISS',url:''},
  pas3:{...PH('pas3'),own:1,alt:'Un pasteur et la bannière « Faith Forward »',by:'GEGISS',url:''},
  jeunEcl:{...PH('jeunEcl'),own:1,alt:'Les éclaireurs de la jeunesse adventiste, en uniforme',by:'GEGISS',url:''},
  ferv1:{...PH('ferv1'),own:1,alt:'Des fidèles applaudissant dans la ferveur et la louange',by:'GEGISS',url:''},
  ferv2:{...PH('ferv2'),own:1,alt:'Une femme en prière à la lumière des bougies',by:'GEGISS',url:''},
  logoAdv2:{...PH('logoAdv2'),own:1,alt:'Logo de l’Église adventiste du septième jour',by:'GEGISS',url:''},
  jeunesse2:{...PH('jeunesse2'),own:1,alt:'Cérémonie de la jeunesse adventiste : responsables en uniforme vert, foulard jaune',by:'GEGISS',url:''},
  mifem3:{...PH('mifem3'),own:1,alt:'Femmes MIFEM en prière, mains dans les mains, sous la tente',by:'GEGISS',url:''},
  mifem4:{...PH('mifem4'),own:1,alt:'Une responsable MIFEM s’adresse à l’assemblée, drapeau « Une Voix » à la main',by:'GEGISS',url:''},
  mifem5:{...PH('mifem5'),own:1,alt:'Les femmes MIFEM chantent ensemble « Souviens-toi » à l’église de Barumbu',by:'GEGISS',url:''},
  mifem6:{...PH('mifem6'),own:1,alt:'Une responsable MIFEM s’exprime avec enthousiasme lors du camp meeting 2026',by:'GEGISS',url:''},
  mifem7:{...PH('mifem7'),own:1,alt:'Une responsable MIFEM salue l’assemblée lors du camp meeting',by:'GEGISS',url:''},
  presRep:{...PH('presRep'),own:1,alt:'Le Président de la République, mains jointes, accueilli sur le tapis rouge',by:'GEGISS',url:''},
  camp:{...PH('camp'),own:1,alt:'Camp de tentes colorées sur une pelouse, familles et jeunes rassemblés',by:'GEGISS',url:''},
  bibleSoleil:{...PH('bibleSoleil'),own:1,alt:'Bible ouverte sur une table en bois, éclairée par le soleil du matin',by:'GEGISS',url:''},
  sabbat2:{...PH('sabbat2'),own:1,alt:'Assemblée en louange, mains levées, dans une grande église',by:'GEGISS',url:''},
  service2:{...PH('service2'),own:1,alt:'Bénévoles réunis pour un service à la communauté',by:'GEGISS',url:''},
  jeunesse3:{...PH('jeunesse3'),own:1,alt:'Responsables de la jeunesse adventiste en uniforme, foulard jaune, au premier plan',by:'GEGISS',url:''},
  mifem8:{...PH('mifem8'),own:1,alt:'Rencontre : photo de groupe de responsables en chemises blanches dans les jardins',by:'GEGISS',url:''},
  mifem9:{...PH('mifem9'),own:1,alt:'Camp meeting 2026, Ministère des Possibilités : une responsable MIFEM salue l’assemblée',by:'GEGISS',url:''},
  seConfier:{...PH('seConfier'),own:1,alt:'Étude biblique en groupe : se confier à Dieu en lisant sa Parole',by:'GEGISS',url:''}
};
/* ---------------- V1.80 — gestion centrale des images (SUPERADMIN) ----------------
   Couche de surcharge : db.visuels = {slots:{clé:{src,titre,desc,actif}}, orders:{carrousel:[clés]}}.
   Sans donnée, rien ne change. Les emplacements restent ceux de PHOTOS (aucun nouvel emplacement). */
const VISD=()=>{const d=DB();return d&&d.visuels&&typeof d.visuels==='object'?d.visuels:{}};
const visSlot=k=>{const s=(VISD().slots||{})[k];return s&&typeof s==='object'?s:null};
const visOn=k=>{const s=visSlot(k);return !(s&&s.actif===false)};
const VIS_OK=/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const visOrder=(cid,keys)=>{const o=(VISD().orders||{})[cid];if(!Array.isArray(o))return keys.slice();const ix=k=>{const i=o.indexOf(k);return i<0?1e6+keys.indexOf(k):i};return keys.slice().sort((a,b)=>ix(a)-ix(b))};
const visExtras=cid=>{const a=((VISD().extras||{})[cid]||[]).filter(e=>e&&/^[\w]{3,30}$/.test(e.id||'')&&VIS_OK.test(e.src||''));return a.map(e=>{const key='x_'+e.id;PHOTOS[key]={src:e.src,srcm:'',alt:(visSlot(key)||{}).titre||'Image GEGISS',by:'GEGISS',own:1,url:''};return {key,id:e.id}})};
/* rubriques avec carrousel d'images (5 s) */
const RUB={
 meditation:{cat:'Méditation',t:'Méditation',p:'Prendre le temps de prier, de lire la Parole et de se recueillir devant Dieu.',v:'Reçois favorablement les paroles de ma bouche et les sentiments de mon cœur, ô Éternel, mon rocher et mon libérateur !',ref:'Psaume 19:15',
  imgs:[['medPriere','Un cœur à cœur avec Dieu dans la prière','center 40%'],['medBible','Méditer la Parole de Dieu chaque jour','center 35%'],['medRecueil','Un moment de recueillement spirituel','center 30%'],['priereFemme','Prier, les mains jointes, dans le calme','center 42%'],['seConfier','Se confier à Dieu, ensemble, dans l’étude de la Parole','center 40%'],['priereA','Prier ensemble, les mains ouvertes','center 35%'],['priereB','Prier les yeux fermés, dans la confiance','center 30%'],['priereC','Une assemblée en prière, les mains levées','center 40%']],
  empty:['Les premières méditations arrivent bientôt.','Les responsables de l’église publieront ici des méditations pour nourrir votre vie de prière.']},
 enseignement:{cat:'Enseignement',t:'Enseignement',p:'Étudier ensemble la Parole de Dieu pour grandir dans la foi et dans la connaissance des Écritures.',v:'Toute Écriture est inspirée de Dieu, et utile pour enseigner, pour convaincre, pour corriger, pour instruire dans la justice.',ref:'2 Timothée 3:16',
  imgs:[['ensEtude','Étudier la Bible ensemble','center'],['ensPred','L’enseignement de la Parole','center'],['ensGroupe','Une étude biblique en groupe','center 55%'],['bibleSoleil','La Parole de Dieu, lumière de chaque jour','center 55%']],
  empty:['Les enseignements arrivent bientôt.','Les études bibliques et séries d’enseignement publiées par les responsables apparaîtront ici.']},
 'vie-chretienne':{cat:'Vie chrétienne',t:'Vie chrétienne',p:'Culte, service et communion fraternelle : une foi qui se vit chaque jour, ensemble.',v:'Ils persévéraient dans l’enseignement des apôtres, dans la communion fraternelle, dans la fraction du pain, et dans les prières.',ref:'Actes 2:42',
  imgs:[['vieCulte','Réunis pour le culte et la prière','center'],['vieService','Solidarité, entraide et service communautaire','center'],['vieCommunion','Communion fraternelle et partage biblique','center'],['bibleSoleil','Partager la Parole de Dieu au quotidien','center 55%'],['vc1','Un moment de prière et de recueillement','center 30%'],['vc2','À genoux devant Dieu','center 25%'],['vc3','Une vie chrétienne d’intégrité','center 30%']],
  empty:['Les premiers articles arrivent bientôt.','Les récits de vie chrétienne publiés par les responsables apparaîtront ici.']}
};
const SOON_CATS=['Témoignage','Encouragement'];
const RUB_CARDS=[['#/meditation','Méditation','medPriere','Prière, lecture de la Parole et recueillement.'],['#/enseignement','Enseignement','ensEtude','L’étude de la Parole de Dieu, ensemble.'],['#/actualites','Actualité','culte','Les communications officielles de GEGISS.'],['#/vie-chretienne','Vie chrétienne','vieCommunion','Culte, service et communion fraternelle.'],['soon','Témoignage','blog','Des récits de foi partagés par nos membres.'],['soon','Encouragement','encourage','Des paroles d’espérance pour chaque jour.']];
const CAT_ROUTE={'Méditation':'meditation','Enseignement':'enseignement','Actualité':'actualites','Vie chrétienne':'vie-chretienne'};
const SLIDES=[
  {p:'chorale',t:'Célébrons Dieu par nos chants et nos louanges.'},
  {p:'priere',t:'La prière nous rapproche de Dieu.'},
  {p:'culte',t:'Un moment de communion, de foi et de bénédiction.'},
  {p:'bible',t:'« Ta parole est une lampe à mes pieds et une lumière sur mon sentier. »',ref:'Psaume 119:105'},
  {p:'louange',t:'Ensemble dans la louange, unis dans l’adoration.'},
  {p:'enfant',t:'Avec Dieu, chaque avenir porte une espérance.'}
];
const BLOG_CATS=['Méditation','Enseignement','Témoignage','Actualité','Encouragement','Vie chrétienne'];
const BLOG_IMG={'Méditation':'bible','Enseignement':'pasteur','Témoignage':'blog','Actualité':'culte','Encouragement':'encourage','Vie chrétienne':'chant'};
const EV_TYPES=['Camp Meeting','Conférence','Retraite','Journée de prière','Baptême','Activité communautaire','Programme spécial'];
const EV_IMG={'Camp Meeting':'camp','Conférence':'pasteur','Retraite':'encourage','Journée de prière':'priere','Baptême':'culte','Activité communautaire':'service','Programme spécial':'choraleDos'};
const EV_ST=[['Programmé','st-a'],['À programmer','st-b'],['En cours','st-b'],['Terminé','st-c'],['Reporté','st-b'],['Annulé','st-d']];
const PR_SUJ=['Santé','Famille','Travail et finances','Études','Vie spirituelle','Deuil et consolation','Remerciement','Autre'];
const DEF_ENC={id:'_defaut',texte:'Chaque jour est une nouvelle occasion de marcher avec Dieu. Peu importe les difficultés que tu traverses, garde la foi, car Dieu renouvelle les forces de ceux qui espèrent en lui.',verset:'Ceux qui se confient en l’Éternel renouvellent leur force.',ref:'Ésaïe 40:31',date:''};
/* coordonnées : seules les valeurs déjà présentes dans GEGISS (pied de page existant) servent de valeur initiale */
const DEF_SET={gmapsKey:'',ticker:'',presNom:'Pasteur Grégoire Mbaya Mbaya',presFonction:'Président de l’Union du Congo Ouest',presPhoto:'',nom:'GEGISS – Église',presentation:'',adresse:'',tel:'+243 814 157 638',email:'gegiss@gmail.com',horaires:'Culte du Sabbat : samedi, de 08h30 à 12h30',facebook:'',youtube:'',whatsapp:'',instagram:'',emailPriere:'',mentions:'',confidentialite:''};
const MOTTO='Faire de GEGISS un outil de gouvernance, de contrôle, de transparence et de modernisation de l\'administration ecclésiastique.';
const PILLARS=[['Gouvernance','Une administration structurée, de l’église locale à la fédération.','gouvernance'],['Transparence','Des données claires, tracées et consultables par les responsables.','transparence'],['Contrôle','Des accès vérifiés et des rôles respectés à chaque niveau.','controle'],['Modernisation','Des outils numériques au service de l’administration ecclésiastique.','modernisation']];
const PIL_DET=[
 {k:'gouvernance',t:'Gouvernance',plan:'Plan administratif et organisationnel',d:[
  ['Structure hiérarchique unifiée','GEGISS permet de connecter harmonieusement l’Église locale aux instances supérieures de l’organisation ecclésiastique : Association, Mission, Fédération et Union.'],
  ['Gestion centralisée des départements','Chaque département de l’Église dispose de son espace de gestion et de fonctionnement : Jeunesse, Diaconat, École du sabbat, Chorale, MIFEM et les autres départements.'],
  ['Administration harmonieuse et collaboration','GEGISS favorise une administration harmonieuse et une collaboration entre les différentes instances de l’organisation adventiste, depuis l’Église locale jusqu’aux instances supérieures : Union, Division et Conférence générale.']]},
 {k:'transparence',t:'Transparence',plan:'Plan de la confiance et de la redevabilité',d:[
  ['Rapports clairs et consultables','Les données financières et administratives sont tracées et consultables par les responsables autorisés, ce qui renforce la confiance des fidèles et des donateurs dans la gestion des fonds de l’œuvre.'],
  ['Lutte contre l’opacité','La visibilité instantanée sur les budgets alloués aux différentes activités des départements évite les quiproquos et garantit une gestion éthique des ressources de l’église.']]},
 {k:'controle',t:'Contrôle',plan:'Plan financier et sécuritaire',d:[
  ['Sécurisation des accès et rôles stricts','Attribution de rôles bien définis (administrateur, trésorier, responsable de département, auditeur) afin que chaque utilisateur n’ait accès qu’aux fonctionnalités et données correspondant à son niveau de responsabilité.'],
  ['Suivi rigoureux des transactions financières','Enregistrement en temps réel de toutes les entrées et sorties (dîmes, offrandes, dons, projets, dépenses opérationnelles) pour éliminer les zones d’ombre.'],
  ['Audit et conformité facilités','Mise à disposition de journaux d’activité (logs) et de rapports financiers détaillés permettant aux auditeurs internes et externes de vérifier l’intégrité des comptes en toute simplicité.']]},
 {k:'modernisation',t:'Modernisation',plan:'Plan technologique et efficacité opérationnelle',d:[
  ['Outils numériques au service de l’église','Remplacement des registres papiers et des processus manuels obsolètes par une solution web/mobile moderne, rapide et adaptée aux réalités technologiques actuelles.'],
  ['Gain de temps et automatisation','Réduction du temps consacré aux tâches administratives répétitives (génération de rapports, reçus, plannings d’activités), permettant aux serviteurs et aux administrateurs de se concentrer davantage sur l’édification spirituelle et l’accompagnement des fidèles.']]}
];
function pagePiliers(id){
 const nav=`<nav class="gp-pilnav" aria-label="Les quatre piliers">${PIL_DET.map((p,i)=>`<a class="gp-pill" href="#/piliers/${p.k}"><span>0${i+1}</span>${E(p.t)}</a>`).join('')}</nav>`;
 const blocks=PIL_DET.map((p,i)=>`<section class="gp-sec gp-pilp${i%2?' alt':''}" id="gpPil_${p.k}" aria-labelledby="gpPilT_${p.k}"><div class="gp-wrap"><div class="gp-pilg">
  <div class="gp-pilh" data-rv><span class="gp-pilbig" aria-hidden="true">0${i+1}</span><span class="gp-kick">${E(p.plan)}</span><h2 id="gpPilT_${p.k}" class="gp-fxt">${E(p.t)}</h2></div>
  <div data-rv="2"><ul class="gp-depl">${p.d.map(([t,x],j)=>`<li style="--i:${j}"><span class="gp-depn">${j+1}</span><div><b>${E(t)}</b><small>${E(x)}</small></div></li>`).join('')}</ul></div></div></div></section>`).join('');
 return pageHead('Notre vision','Gouvernance, transparence, contrôle et modernisation','Quatre piliers pour une administration ecclésiastique structurée, claire, sécurisée et moderne.')+`<section class="gp-sec" style="padding-bottom:0"><div class="gp-wrap">${nav}</div></section>`+blocks}
const SOON_MSG='Cette fonctionnalité n’est pas encore disponible. Elle sera prochainement accessible.';

/* ---------------- données du portail ---------------- */
function P(write){const d=DB();if(!d)return {settings:{},blog:[],events:[],enc:[],news:[],del:[]};
  if(!d.portail||typeof d.portail!=='object'){if(!write)return {settings:{},blog:[],events:[],enc:[],news:[],del:[]};d.portail={}}
  const p=d.portail;['blog','events','enc','news','del'].forEach(k=>{if(!Array.isArray(p[k]))p[k]=[]});if(!p.settings||typeof p.settings!=='object')p.settings={};return p}
let REMOTE=null;
if(SITE){try{const j=JSON.parse(lsg('gg_portail_pub')||'null');if(j&&j.format==='gegiss-portail')REMOTE=j}catch(e){}}
function loadRemote(){try{if(!/^https?:$/.test(location.protocol))return;fetch('portail-public.json',{cache:'no-cache',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.format==='gegiss-portail'&&typeof j==='object'){if(REMOTE&&REMOTE.generated&&(!j.generated||String(REMOTE.generated)>=String(j.generated)))return;REMOTE=j;if(G('gp')&&!ME()){if(route().page==='eglises'){if(GEO.st!=='asking'&&GEO.st!=='searching'&&!(document.activeElement&&document.activeElement.id==='gpFq')){render();if(GEO.pos&&(GEO.st==='done'||GEO.st==='empty'))geoRun()}}else softRender(1)}}}).catch(()=>{})}catch(e){}}
function items(kind){const del=new Set(P().del||[]),map=new Map();
  const add=x=>{if(!x||typeof x!=='object'||!x.id||del.has(x.id))return;const o=map.get(x.id);if(!o||(+x.u||0)>(+o.u||0))map.set(x.id,x)};
  (REMOTE&&Array.isArray(REMOTE[kind])?REMOTE[kind]:[]).forEach(add);(P()[kind]||[]).forEach(add);
  return [...map.values()].filter(x=>x.pub!==false)}
function S(){const r=REMOTE&&REMOTE.settings&&typeof REMOTE.settings==='object'?REMOTE.settings:{},l=P().settings||{},o={...DEF_SET};
  Object.keys(DEF_SET).forEach(k=>{if(typeof r[k]==='string'&&r[k].trim())o[k]=r[k].trim();if(typeof l[k]==='string'&&(l[k].trim()||l['_set_'+k]))o[k]=l[k].trim()});
  if(String(o.email||'').trim().toLowerCase()==='issacano@gmail.com')o.email='gegiss@gmail.com';return o}
function blogList(){return items('blog').sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(+b.u||0)-(+a.u||0))}
function evList(){return items('events').sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')))}
function newsList(){const a=items('news').concat((window.__gActus||[]).filter(g=>g&&g.id&&!(P().del||[]).includes(g.id)&&!items('news').some(y=>y.id===g.id))).map(x=>({...x,_k:'n'})),b=items('blog').filter(x=>x.cat==='Actualité').map(x=>({...x,_k:'b'}));
  const k=x=>String(x.pubAt||x.date||'');return [...a,...b].sort((x,y)=>k(y).localeCompare(k(x))||(+y.u||0)-(+x.u||0))}
function encList(){return items('enc').sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(+b.u||0)-(+a.u||0))}
/* églises : uniquement celles enregistrées dans GEGISS (db.eglises, église courante, comptes) ou dans l'export public */
function churches(){const d=DB(),map=new Map();const F=['nom','adresse','ville','commune','quartier','pays','repere','reference','tel','email','culte','langues','federation','union','district','lat','lng','placeId','pasteur','secretaire','secTel','secEmail','secPub','respNom','respTel','respEmail','respPub','infos','gid'];
  const put=(e,src)=>{if(!e||!e.nom)return;const k=N(e.nom);const o=map.get(k)||{nom:String(e.nom).trim()};F.forEach(f=>{const v=e[f];if(v!=null&&String(v).trim()&&!o[f])o[f]=String(v).trim()});map.set(k,o)};
  safe(()=>{(d&&d.eglises||[]).forEach(e=>put(e))});safe(()=>{if(d&&d.eg&&d.eg.nom)put(d.eg)});
  safe(()=>{(typeof knownEglises==='function'?knownEglises():[]).forEach(n=>put({nom:n}))});
  safe(()=>{(REMOTE&&Array.isArray(REMOTE.eglises)?REMOTE.eglises:[]).forEach(e=>put(e))});
  safe(()=>{(window.__srvEglises||[]).forEach(e=>put(e))});
  const gc=geoCacheGet();const all=[...map.values()];
  all.forEach(c=>{if(!fin(c.lat)||!fin(c.lng)){const g=gc[N(c.nom)];if(g&&fin(g.lat)&&fin(g.lng)){c.lat=String(g.lat);c.lng=String(g.lng);c.approx='1'}}});
  /* synchronisation : une même église (identifiant, lieu Google ou même nom au même endroit) n'apparaît qu'une fois */
  const out=[];all.forEach(c=>{const m=out.find(x=>(c.gid&&x.gid===c.gid)||(c.placeId&&x.placeId===c.placeId)||(fin(c.lat)&&fin(c.lng)&&fin(x.lat)&&fin(x.lng)&&hav(+c.lat,+c.lng,+x.lat,+x.lng)<.06&&nameMatch(c.nom,x.nom)));
   if(m)F.forEach(f=>{if(!m[f]&&c[f])m[f]=c[f]});else out.push(c)});
  out.forEach(c=>{if(!c.district)safe(()=>{const x=window.GData&&GData.districtOf&&GData.districtOf(c.nom);if(x&&!/absente|inconnu/i.test(x))c.district=String(x)})});
  return out.sort((a,b)=>a.nom.localeCompare(b.nom,'fr'))}

/* ---------------- mode d'accès (session navigateur) ---------------- */
const MK='gg_portal_mode',IDLE=20*60e3;
const MEM={member:null,fed:null,pw:null,pwT:0};
function rawMode(){try{const o=JSON.parse(sessionStorage.getItem(MK)||'null');if(!o||!o.m)return null;if(NOW()-(+o.t||0)>IDLE){sessionStorage.removeItem(MK);MEM.member=MEM.fed=MEM.pw=null;return null}return o.m}catch(e){return null}}
function setMode(m){try{sessionStorage.setItem(MK,JSON.stringify({m,t:NOW()}))}catch(e){}}
function touch(){const m=rawMode();if(m)setMode(m)}
function clearMode(){try{sessionStorage.removeItem(MK)}catch(e){}MEM.member=null;MEM.fed=null;wipePw();try{if(window._gMember&&!ME())window._gMember=null}catch(e){}}
function wipePw(){MEM.pw=null;MEM.pwT=0}
function memberRec(){const d=DB();if(!MEM.member||!d)return null;return (d.membres||[]).find(x=>x.id===MEM.member)||null}
/* revérifie à chaque usage que le compte fédéral existe toujours, n'est pas bloqué et garde son rôle */
function fedRec(){const d=DB(),f=MEM.fed;if(!f||!d)return null;
  if(f.kind==='fed'){const r=(d.fedResp||[]).find(x=>x.id===f.id);return r&&!r.blocked?r:null}
  const u=(d.users||[]).find(x=>x.id===f.id);return u&&!u.blocked&&u.role==='admin'?u:null}
function mode(){const m=rawMode();if(m==='member')return memberRec()?'member':null;if(m==='federal')return fedRec()?'federal':null;return m==='visitor'?'visitor':null}
['click','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{if(touch.t&&NOW()-touch.t<15000)return;touch.t=NOW();touch()},{passive:true,capture:true}));
setInterval(()=>safe(()=>{if(MEM.pw&&NOW()-MEM.pwT>5*60e3)wipePw();
  const had=(MEM.member||MEM.fed);if(had&&!rawMode()){MEM.member=null;MEM.fed=null;wipePw();if(!ME()&&!G('gp')&&!document.querySelector('header.admh')){render();toast('Session fermée après 20 minutes d’inactivité.')}}}),30000);

/* ---------------- vérifications d'identité (sans rien créer ni modifier) ---------------- */
function pwCheck(rec,pw){if(!rec||typeof rec.pw!=='string'||typeof pw!=='string'||!pw)return false;
  try{if(rec.pw.indexOf('p2$')===0)return !!(window.pwOK&&window.pwOK({id:rec.id,login:rec.login,pw:rec.pw},pw));
    return rec.pw===h('egl|'+pw)||(pw.trim()!==pw&&rec.pw===h('egl|'+pw.trim()))}catch(e){return false}}
function lockLeft(k){const t=+lsg(k)||0;return t>NOW()?Math.ceil((t-NOW())/60000):0}
function fedVerify(id,pw,nc){const d=DB();if(!d)return {err:'Base GEGISS indisponible.'};safe(()=>{window.fedRespInit&&window.fedRespInit()});
  const n=N(id),key='gg_ff_'+(typeof h==='function'?h('f|'+n):n);
  const lg=nc?0:(lockLeft('gg_fl_all')||lockLeft(key.replace('gg_ff_','gg_fl_')));if(lg)return {err:'Trop de tentatives. Réessayez dans '+lg+' minute(s).'};
  const fail=(msg,who)=>{if(nc)return {err:msg};const f=(+lsg(key)||0)+1,ga=(+lsg('gg_ff_all')||0)+1;lss('gg_ff_all',String(ga));
    if(f>=5){lss(key.replace('gg_ff_','gg_fl_'),String(NOW()+10*60e3));lss(key,'0');LOG('Portail : 5 échecs de connexion responsable fédéral — accès bloqué 10 min',who||id||'—','Portail public');return {err:'Identifiants incorrects. Accès bloqué 10 minutes.'}}
    if(ga>=12){lss('gg_fl_all',String(NOW()+10*60e3));lss('gg_ff_all','0')}
    lss(key,String(f));LOG('Portail : échec de connexion responsable fédéral ('+f+'/5)',who||id||'—','Portail public');return {err:msg+' Il vous reste '+(5-f)+' essai(s).'}};
  if(!n||!pw)return {err:'Saisissez votre identifiant et votre mot de passe professionnel.'};
  const fr=(d.fedResp||[]).find(x=>N(x.nom)===n||N(x.login)===n);
  if(fr){if(fr.blocked){LOG('Portail : connexion refusée, compte fédéral bloqué',fr.nom,'Portail public');return {err:'Ce compte est bloqué. Contactez l’administrateur.'}}
    if(pwCheck(fr,pw)){lss(key,'0');lss('gg_ff_all','0');return {ok:1,kind:'fed',id:fr.id,nom:fr.nom,fed:fr.fed||'',role:(fr.fedRole||'Responsable fédéral')+(fr.fed?' — '+fr.fed:'')}}
    return fail('Identifiant ou mot de passe incorrect.',fr.nom)}
  const u=(d.users||[]).find(x=>N(x.login)===n||N(x.nom)===n);
  if(u&&pwCheck(u,pw)){if(u.blocked)return {err:'Ce compte est bloqué. Contactez l’administrateur.'};
    if(u.role==='admin'){lss(key,'0');lss('gg_ff_all','0');return {ok:1,kind:'user',id:u.id,nom:u.nom||u.login,fed:'',role:'Administrateur'}}
    LOG('Portail : compte du personnel sans droit Espace Admin ('+u.role+')',u.nom,'Portail public');
    return {err:'Ce compte du personnel n’a pas accès à l’Espace Admin. Utilisez « Personnel d’église » pour ouvrir votre espace habituel.',staff:1}}
  if(/^\d{4}$/.test(pw))return fail('Le code membre ne remplace pas le mot de passe professionnel.');
  return fail('Identifiant ou mot de passe incorrect.')}
/* membre : même règle que l'espace membre existant (memberCheck) — nom + téléphone + code à 4 chiffres généré par le secrétariat */
function memberVerify(code,nom,tel,eg){const d=DB();if(!d)return {err:'Base GEGISS indisponible.'};safe(()=>{typeof reload==='function'&&reload()});
  const db2=DB();code=String(code||'').trim();
  if(!/^\d{4,6}$/.test(code))return {err:'Veuillez saisir votre code membre (6 chiffres).'};
  if(!String(nom||'').trim()||!String(tel||'').trim())return {err:'Indiquez aussi votre nom complet et votre téléphone tels qu’enregistrés par le secrétariat.'};
  const lk=+lsg('egl_mlock')||0;if(NOW()<lk)return {err:'Trop de tentatives. Réessayez dans '+Math.ceil((lk-NOW())/60000)+' minute(s).'};
  const nt=x=>String(x||'').replace(/[\s.\-()]/g,'').replace(/^00/,'+').toLowerCase();
  const m=(db2.membres||[]).find(x=>N(x.nom)===N(nom)&&nt(x.tel)&&nt(x.tel)===nt(tel)&&(!eg||!x.egl||N(x.egl)===N(eg)));
  if(!m){const f=(+lsg('egl_mfail')||0)+1;if(f>=5){lss('egl_mlock',String(NOW()+5*60e3));lss('egl_mfail','0')}else lss('egl_mfail',String(f));LOG('Portail : échec connexion membre (membre non reconnu)',String(nom).slice(0,60),'Membre');return {err:'Aucun membre ne correspond à ces informations. Vérifiez l’orthographe, ou contactez le secrétariat.'}}
  if(!m.pinh)return {err:'Vous êtes bien enregistré(e), mais aucun code membre ne vous a encore été attribué. Demandez-le au secrétariat de votre église.'};
  const lkM=+lsg('egl_mpl_'+m.id)||0;if(NOW()<lkM)return {err:'Trop d’essais incorrects. Réessayez dans '+Math.ceil((lkM-NOW())/60000)+' minute(s).'};
  let ok=false;try{ok=m.pinh===pinH(m.id,code)}catch(e){ok=false}
  if(!ok){const f=(+lsg('egl_mpf_'+m.id)||0)+1;if(f>=5){lss('egl_mpl_'+m.id,String(NOW()+10*60e3));lss('egl_mpf_'+m.id,'0');LOG('Portail : code membre, 5 essais incorrects',m.nom,'Membre');return {err:'Code incorrect. Accès bloqué 10 minutes.'}}
    lss('egl_mpf_'+m.id,String(f));LOG('Portail : code membre incorrect ('+f+'/5)',m.nom,'Membre');return {err:'Code membre incorrect. Il vous reste '+(5-f)+' essai(s).'}}
  lss('egl_mfail','0');lss('egl_mpf_'+m.id,'0');LOG('Portail : connexion membre réussie',m.nom,'Membre');return {ok:1,id:m.id,nom:m.nom}}


/* ================= MAJ 04/12-J : accès par le serveur (membre 6 chiffres, e-mail, responsable fédéral sécurisé) ================= */
const PTS=(a,b)=>{try{if(!window.GS||!GS.srvApi)return Promise.resolve(null);return GS.srvApi('portail',a,b).catch(e=>{if(e instanceof TypeError||/Serveur non configuré/.test(String(e&&e.message)))return null;return {ok:false,err:String((e&&e.message)||'Erreur serveur.')}})}catch(e){return Promise.resolve(null)}};
const ptDev=()=>{const n=navigator,s=screen;return {ua:n.userAgent,plateforme:(n.userAgentData&&n.userAgentData.platform)||n.platform||'',langue:n.language||'',ecran:s.width+'x'+s.height+' @'+(window.devicePixelRatio||1),fuseau:(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return ''}})(),tactile:String(n.maxTouchPoints||0),cpu:String(n.hardwareConcurrency||'')}};
const ptMail=x=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(x||'').trim());
function ptMemberLocal(sid,nom){const d=DB();if(!d)return null;const L=d.membres||[];return L.find(x=>String(x.id)===String(sid))||L.find(x=>N(x.nom)===N(nom))||null}
async function memberLoginX(nom,tel,code){if(window.GMEMBER_OFF)return {err:window.GMEMBER_OFF_MSG};code=String(code||'').trim();
  if(!/^\d{6}$/.test(code))return {err:'Saisissez votre code membre à 6 chiffres.'};
  if(!String(nom||'').trim()||!String(tel||'').trim())return {err:'Indiquez votre nom complet et votre téléphone GEGISS.'};
  const r=await PTS('membre_login',{nom:String(nom).trim(),tel:String(tel).trim(),code});
  if(r&&r.ok&&r.accepte){const m=ptMemberLocal(r.membre.id,r.membre.nom);LOG('Portail : connexion membre réussie (serveur)',r.membre.nom,'Membre');return {ok:1,id:m?m.id:r.membre.id,nom:r.membre.nom,church_id:r.membre.church_id,tel:r.membre.tel||tel,srv:1}}
  if(r&&r.ok&&!r.accepte)return {err:r.message||'Informations ou code incorrects.',bad:1,verrou:!!r.verrou};
  if(r&&r.ok===false)return {err:r.err};
  const l=memberVerify(code,nom,tel,'');if(l.ok)return l;return {err:l.err,bad:/incorrect|Aucun membre/.test(l.err||'')}}
async function memberEmailLoginX(email,code){if(window.GMEMBER_OFF)return {err:window.GMEMBER_OFF_MSG};email=String(email||'').trim().toLowerCase();code=String(code||'').trim();
  if(!ptMail(email))return {err:'Saisissez une adresse e-mail valide.'};
  if(!/^\d{6}$/.test(code))return {err:'Saisissez votre code membre à 6 chiffres.'};
  const r=await PTS('membre_email_login',{email,code});
  if(r&&r.ok&&r.accepte){const m=ptMemberLocal(r.membre.id,r.membre.nom);LOG('Portail : connexion membre par e-mail (serveur)',r.membre.nom,'Membre');return {ok:1,id:m?m.id:r.membre.id,nom:r.membre.nom,church_id:r.membre.church_id,tel:r.membre.tel||'',srv:1}}
  if(r&&r.ok&&!r.accepte)return {err:r.message||'E-mail ou code incorrect.',bad:1,verrou:!!r.verrou};
  if(r&&r.ok===false)return {err:r.err};
  const d=DB(),m=d&&(d.membres||[]).find(x=>String(x.email||'').trim().toLowerCase()===email&&x.pinh);
  if(m){let ok=false;try{ok=m.pinh===pinH(m.id,code)}catch(e){}if(ok){LOG('Portail : connexion membre par e-mail (local)',m.nom,'Membre');return {ok:1,id:m.id,nom:m.nom}}}
  return {err:'E-mail ou code incorrect.',bad:1}}
async function memberResetX(nom,email,tel){if(window.GMEMBER_OFF)return {err:window.GMEMBER_OFF_MSG};
  if(!String(nom||'').trim())return {err:'Saisissez votre nom complet.'};
  if(!ptMail(email))return {err:'Saisissez une adresse e-mail valide.'};
  if(String(tel||'').replace(/\D/g,'').length<6)return {err:'Saisissez votre numéro de téléphone GEGISS.'};
  const r=await PTS('membre_reset',{nom:String(nom).trim(),email:String(email).trim().toLowerCase(),tel:String(tel).trim()});
  if(!r)return {err:'Le serveur GEGISS est injoignable : la réinitialisation exige une connexion. Réessayez plus tard ou contactez le secrétariat.'};
  if(r.ok===false)return {err:r.err};
  LOG('Portail : demande de réinitialisation du code membre',String(nom).slice(0,60),'Membre');return {ok:1,msg:r.message}}
/* responsable fédéral : état partagé avec le serveur (secours local si injoignable) */
const FSK='gg_fs_';
function fedLocalState(n){try{return Object.assign({fails:0,stage:0,until:0,blocked:false},JSON.parse(lsg(FSK+n)||'null')||{})}catch(e){return {fails:0,stage:0,until:0,blocked:false}}}
function fedLocalSet(n,o){try{lss(FSK+n,JSON.stringify(o))}catch(e){}}
async function fedState(id){const n=N(id);if(!n)return {bloque:false,minutes:0,etape:0,restants:3};const r=await PTS('fed_state',{login:n});
  if(r&&r.ok)return r;const l=fedLocalState(n);return {bloque:!!l.blocked,minutes:l.until>NOW()?Math.ceil((l.until-NOW())/60000):0,etape:l.stage,restants:Math.max(0,3-l.fails),local:1}}
function fedEmailOf(r){const d=DB();if(!d||!r)return '';const x=r.kind==='fed'?(d.fedResp||[]).find(y=>y.id===r.id):(d.users||[]).find(y=>y.id===r.id);return String((x&&(x.email||x.mail))||'').trim().toLowerCase()}
async function fedVerifyX(id,pw,email){const n=N(id);email=String(email||'').trim().toLowerCase();
  if(!n||!pw)return {err:'Saisissez votre identifiant et votre mot de passe professionnel.'};
  const st=await fedState(id);
  if(st.bloque)return {err:'Accès fédéral bloqué pour des raisons de sécurité. Seul le super administrateur peut le rétablir.',hard:1,kick:1};
  if(st.minutes>0)return {err:'Trop de tentatives. Accès suspendu : réessayez dans '+st.minutes+' minute(s).',kick:1};
  if(st.etape>=1&&!ptMail(email))return {need_email:1,err:'Par sécurité, renseignez aussi l’adresse e-mail du compte.'};
  const r=fedVerify(id,pw,true);
  if(r.staff)return r;
  let good=!!r.ok;if(good&&st.etape>=1){const e0=fedEmailOf(r);good=!!e0&&e0===email}
  if(good){PTS('fed_ok',{login:n,email,device:ptDev()});fedLocalSet(n,{fails:0,stage:0,until:0,blocked:false});return r}
  let f=await PTS('fed_fail',{login:n,email,device:ptDev()});
  if(!f||!f.ok){const l=fedLocalState(n);if(st.etape>=1){l.blocked=true;fedLocalSet(n,l);f={bloque:true,minutes:0,etape:st.etape}}
    else{l.fails++;if(l.fails>=3){l.fails=0;l.stage=1;l.until=NOW()+600000;fedLocalSet(n,l);f={bloque:false,minutes:10,etape:1}}else{fedLocalSet(n,l);f={bloque:false,minutes:0,etape:0,restants:3-l.fails}}}}
  LOG('Portail : échec de connexion responsable fédéral'+(f.bloque?' — accès BLOQUÉ':f.minutes>0?' — accès suspendu 10 min':''),id,'Portail public');
  if(f.bloque)return {err:'Vérification échouée : accès fédéral bloqué. Contactez le super administrateur.',hard:1,kick:1};
  if(f.minutes>0)return {err:'Identifiants incorrects. Accès suspendu pendant 10 minutes ; le super administrateur est averti.',kick:1};
  if(st.etape>=1)return {err:'Vérification échouée.',kick:1};
  return {err:(r.err||'Identifiant ou mot de passe incorrect.').replace(/\s*Il vous reste[^.]*\./,'')+' Il vous reste '+(f.restants!=null?f.restants:2)+' essai(s).'}}
/* petit dialogue de secours pour la réinitialisation (utilisé hors de la page « GEGISS Connexion ») */
function memberResetDlg(pre){pre=pre||{};const ov=modal(`<h2 id="gpDlgT">Réinitialiser mon code membre</h2><p class="gp-sub">Renseignez les informations enregistrées par le secrétariat : un nouveau code à 6 chiffres sera envoyé à votre adresse e-mail.</p>
 <form id="gpRf" novalidate><label for="gpRn">Nom complet</label><input id="gpRn" autocomplete="name" maxlength="150" value="${E(pre.nom||'')}"><label for="gpRe">Adresse e-mail</label><input id="gpRe" type="email" autocomplete="email" maxlength="150">
 <label for="gpRt">Numéro de téléphone GEGISS</label><input id="gpRt" type="tel" autocomplete="tel" maxlength="30" value="${E(pre.tel||'')}"><p class="gp-err" id="gpRerr" role="alert"></p>
 <div class="gp-act"><button class="gp-btn gp-btn-line" type="button" data-back>Retour</button><button class="gp-btn gp-btn-navy" type="submit">Envoyer mon nouveau code</button></div></form>`);
 ov.querySelector('[data-back]').addEventListener('click',()=>memberDlg());
 G('gpRf').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('[type=submit]');b.disabled=true;const r=await memberResetX(G('gpRn').value,G('gpRe').value,G('gpRt').value);b.disabled=false;
  if(!r.ok){G('gpRerr').textContent=r.err;return}G('gpRn').value=G('gpRe').value=G('gpRt').value='';toast(r.msg);memberDlg()})}

/* ---------------- droits de gestion (rôles existants) ---------------- */
const fedSess=()=>safe(()=>{const s=window._fedSession;return s&&s.user&&s.fed?s:null},null);
/* V1.81 : la gestion du portail public (actualités, blog, événements, encouragements, coordonnées, publication, images) est réservée au SUPER ADMINISTRATEUR ; les demandes de prière gardent leurs responsables (canPrayers/canConf) */
function isSup(){const u=ME();return !!(u&&u.sup&&!u.blocked)}
function canManage(){return isSup()}
/* actualités officielles : administrateur GEGISS ou responsable fédéral authentifié dans l'Espace Admin */
function canNews(){return isSup()}
function canPrayers(){const u=ME();return !!(u&&['admin','pasteur','ancien'].includes(u.role))}
function canConf(){const u=ME();return !!(u&&['admin','pasteur'].includes(u.role))}
function who(){const u=ME();if(u)return u.nom||u.login;const s=fedSess();return s?(window._fedWho||'Responsable fédéral'):'—'}

/* ---------------- icônes ---------------- */
const IC={
 menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
 close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
 next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
 arrow:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
 eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 id:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/></svg>',
 shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
 pin:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-12a7 7 0 0114 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
 cal:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
 clock:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 fb:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.2H8v3.6h2.6V22H14V12.1h2.7l.4-3.6z"/></svg>',
 yt:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 8.2c-.2-1.6-1-2.7-2.6-2.9C17 5 12 5 12 5s-5 0-7.4.3C3 5.5 2.2 6.6 2 8.2 1.8 9.6 1.8 12 1.8 12s0 2.4.2 3.8c.2 1.6 1 2.7 2.6 2.9C7 19 12 19 12 19s5 0 7.4-.3c1.6-.2 2.4-1.3 2.6-2.9.2-1.4.2-3.8.2-3.8s0-2.4-.2-3.8zM10 15V9l5.2 3z"/></svg>',
 wa:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
 ig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>'
};

/* ---------------- utilitaires d'affichage ---------------- */
const MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
function fdate(d,long){if(!d||!/^\d{4}-\d{2}-\d{2}/.test(d))return '';const [y,m,j]=d.slice(0,10).split('-').map(Number);
  if(long)return new Date(y,m-1,j).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return j+' '+MOIS[m-1]+' '+y}
function picture(ph,cls,eager,sizes){let p=typeof ph==='string'?PHOTOS[ph]:ph;if(!p)return '';
  if(typeof ph==='string'){const v=visSlot(ph);if(v){if(v.actif===false)return '';if(v.src&&VIS_OK.test(v.src))p=Object.assign({},p,{src:v.src,srcm:''});if(v.titre||v.desc)p=Object.assign({},p,{alt:[v.titre,v.desc].filter(Boolean).join(' — ')})}}
  return `<img class="${cls||''}" src="${E(p.src)}" ${p.srcm?`srcset="${E(p.srcm)} 900w, ${E(p.src)} 1920w" sizes="${E(sizes||'100vw')}"`:''} alt="${E(p.alt)}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async" data-gpimg>`}
function itemImg(x,fallback,sizes){const s=IMG(x.img);if(s)return `<img src="${E(s)}" alt="${E(x.titre||'')}" loading="lazy" decoding="async" data-gpimg>`;return picture(fallback,'',false,sizes||'(max-width:760px) 100vw, 33vw')}
function evStatus(x){let s=x.statut||'Programmé';if(s==='Programmé'){const t=TODAY(),a=x.date||'',b=x.dateFin||x.date||'';if(a&&b&&b<t)s='Terminé';else if(a&&a<=t&&b>=t)s='En cours'}
  const c=(EV_ST.find(e=>e[0]===s)||['','st-a'])[1];return {s:s==='Programmé'?'À venir':s,c}}
function route(){const h=String(location.hash||'').replace(/^#\/?/,'');const [a,b]=h.split('/');return {page:a||'',id:b?decodeURIComponent(b):''}}
const ROUTES={'':'Accueil',actualites:'Actualités',meditation:'Méditation',enseignement:'Enseignement','vie-chretienne':'Vie chrétienne',blog:'Blog',evenements:'Événements',priere:'Prière',eglises:'Trouver une église',encouragements:'Encouragements',cultes:'Nos cultes',departements:'Départements',piliers:'Gouvernance, transparence, contrôle et modernisation',actions:'Service communautaire',mentions:'Mentions légales',confidentialite:'Confidentialité'};
const NAV=[['','Accueil'],['actualites','Actualités'],['blog','Blog'],['evenements','Événements'],['priere','Prière'],['eglises','Trouver une église']];

/* ---------------- bande défilante & présidence (V1.64) ---------------- */
const DEF_TICK=['Culte du Sabbat : de 08h30 à 12h30','Mission Évangélique des Adventistes du 7ème Jour'];
const VALUES=['Spiritualité','Foi','Fraternité','Discipline','Sagesse','Excellence','Unité','Professionnalisme'];
function tickItems(){const t=String(S().ticker||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).slice(0,30);return (t.length?t:DEF_TICK).map(x=>({b:/^\*/.test(x),t:x.replace(/^\*\s*/,'').slice(0,90)})).filter(x=>x.t)}
const SEP='<i class="gp-tsep" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M6 0l1.6 4.4L12 6 7.6 7.6 6 12 4.4 7.6 0 6l4.4-1.6z"/></svg></i>';
function ticker(){const L=tickItems();if(!L.length)return '';let RL=L.slice();const cl=A=>A.reduce((a,x)=>a+x.t.length+4,0);while(cl(RL)<200)RL=RL.concat(L);const one=RL.map(x=>`<span class="gp-ti${x.b?' b':''}">${E(x.t)}</span>${SEP}`).join('');const n=cl(RL);
 return `<div class="gp-tick" id="gpTick" role="region" aria-label="Bande d’information"><p class="gp-sr">${L.map(x=>E(x.t)).join(' · ')}</p><div class="gp-tickv" aria-hidden="true"><div class="gp-tickt" style="--gp-tdur:${Math.max(32,Math.round(n*.26))}s"><div class="gp-tickg">${one}</div><div class="gp-tickg">${one}</div></div></div><button class="gp-tickp" type="button" data-act="tick" aria-pressed="false" aria-label="Mettre en pause la bande défilante"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg></button></div>`}
function presSrc(){const vs=visSlot('president');if(vs&&vs.src&&VIS_OK.test(vs.src))return vs.src;const v=String(S().presPhoto||'').trim();if(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v))return v;const i=IMG(v);if(i)return i;return (window.GP_IMG&&window.GP_IMG.president)||(SITE?'assets/photos/president.webp':'')}
function heroList(){const ALL=SLIDES.concat(visExtras('hero').map(e=>({p:e.key,t:'GEGISS'})));let L=ALL.filter(x=>visOn(x.p));L=visOrder('hero',L.map(x=>x.p)).map(k=>ALL.find(x=>x.p===k)).map(x=>{const v=visSlot(x.p);return v&&v.titre?Object.assign({},x,{t:v.titre}):x});const ps=visOn('president')?presSrc():'';if(ps)L.unshift({pres:1,src:ps});if(!L.length)L=[SLIDES[0]];return L}

/* ---------------- gabarit commun ---------------- */
/* emplacement réservé : logo de l'Église en haut à droite (remplaçable par le super administrateur : « En-tête du portail ») */
function hdChurchLogo(lg){const v=visSlot('logoEglise');if(v&&v.actif===false)return '';const s=(v&&v.src&&VIS_OK.test(v.src))?v.src:((window.GP_IMG&&GP_IMG.logoAdv)||lg||'');return s?`<img src="${E(s)}" alt="Logo de l’Église adventiste du septième jour" data-gpchlogo>`:''}
function header(cur){const lg=LOGO();const nav=NAV.map(([k,l])=>`<a href="#/${k}" ${cur===k?'aria-current="page"':''}>${l}</a>`).join('');const md=mode(),lb=(md==='member'||md==='federal')?'Mon espace':'Se connecter',la=(md==='member'||md==='federal')?'myspace':'login';
  return `<a class="gp-skip" href="#gpMain" data-skip>Aller au contenu</a><div class="gp-hd" id="gpHd" role="banner"><div class="gp-wrap gp-hdi">
  ${true?`<a class="gp-brand2" href="#/" aria-label="GEGISS — Gestion et Administration de l’Église"><img src="assets/photos/maj/logoGeg.png" alt="Logo GEGISS" class="gp-lgadv gp-lggeg"><span class="gp-brand2t"><b>GEGISS</b><small>Gestion et Administration de l’Église</small></span></a>`:`<a class="gp-brand gp-brand-adv" href="#/" aria-label="Accueil"><span><b>Église adventiste</b><small>du 7e jour</small></span></a>`}
  <div class="gp-nav" role="navigation" aria-label="Navigation principale">${nav}</div>
  <button class="gp-btn gp-btn-navy gp-btn-sm gp-login" type="button" data-act="${la}">${lb}</button>
  <a class="gp-brand gp-brand-adv gp-brand-r" id="gpChLogo" href="#/" aria-label="GEGISS — Accueil"><span><b>GEGISS</b></span>${hdChurchLogo(lg)}</a>
  <button class="gp-burger" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="gpDrawer" data-act="menu">${IC.menu}</button></div>
  <div class="gp-drawer" id="gpDrawer"><div role="navigation" aria-label="Menu mobile">${nav}</div><button class="gp-btn gp-btn-navy" type="button" data-act="${la}">${lb}</button></div></div>`}
function footer(){const s=S(),lg=LOGO();const soc=[['facebook','Facebook',IC.fb],['youtube','YouTube',IC.yt],['whatsapp','WhatsApp',IC.wa],['instagram','Instagram',IC.ig]].filter(([k])=>s[k]).map(([k,l,i])=>{let u=s[k];if(k==='whatsapp'&&/^\+?[\d\s]+$/.test(u))u='https://wa.me/'+u.replace(/[^\d]/g,'');u=IMG(u)?u:(window.SU?SU(u):'');return u?`<a href="${E(u)}" target="_blank" rel="noopener" aria-label="${l}">${i}</a>`:''}).join('');
  const tel=s.tel?`<li><a href="tel:${E(s.tel.replace(/[^\d+]/g,''))}">${E(s.tel)}</a></li>`:'',mail=s.email?`<li><a href="mailto:${E(s.email)}">${E(s.email)}</a></li>`:'';
  return `<div class="gp-ft" role="contentinfo"><div class="gp-wrap"><div class="gp-ftg">
  <div><a class="gp-brand gp-brand-adv" href="#/">${window.GP_IMG&&GP_IMG.logoAdv?`<img src="${E(GP_IMG.logoAdv)}" alt="Logo de l’Église adventiste du septième jour">`:''}<span><b>Église adventiste</b><small>du 7e jour</small></span></a>
   ${window.GP_IMG&&GP_IMG.logoGeg?`<a class="gp-brand gp-brand-g" href="#/"><img src="${E(GP_IMG.logoGeg)}" alt="Logo GEGISS"><span><b>GEGISS</b></span></a>`:''}
   ${s.presentation?`<p>${E(s.presentation)}</p>`:''}<p class="gp-motto">${E(MOTTO)}</p>${soc?`<div class="gp-soc">${soc}</div>`:''}</div>
  <div><h4>Nous joindre</h4><ul>${s.adresse?`<li>${E(s.adresse)}</li>`:''}${tel}${mail}</ul></div>
  <div><h4>Horaires</h4><ul>${s.horaires.split(/\n+/).filter(Boolean).map(l=>`<li>${E(l)}</li>`).join('')}</ul></div>
  <div><h4>Liens utiles</h4><ul><li><a href="#/blog">Blog</a></li><li><a href="#/evenements">Événements</a></li><li><a href="#/departements">Départements</a></li><li><a href="#/piliers">Gouvernance et transparence</a></li><li><a href="#/priere">Demande de prière</a></li><li><a href="#/eglises">Trouver une église</a></li><li><a href="#/actualites">Actualités</a></li></ul></div>
  </div><div class="gp-ftb"><span>© ${new Date().getFullYear()} ${E(s.nom)} · Tous droits réservés.</span><div class="gp-ftn" role="navigation" aria-label="Informations"><a href="#/mentions">Mentions légales</a><a href="#/confidentialite">Confidentialité</a><a href="#/mentions" data-credits>Crédits photos</a></div></div></div></div>`}
const empty=(t,p)=>`<div class="gp-empty"><b>${E(t)}</b>${E(p)}</div>`;
const sh=(k,t,p,more)=>`<div class="gp-sh" data-rv><div><span class="gp-kick">${E(k)}</span><h2>${E(t)}</h2>${p?`<p>${E(p)}</p>`:''}</div>${more||''}</div>`;
const pageHead=(k,t,p)=>`<section class="gp-ph"><div class="gp-wrap"><div class="gp-crumb"><a href="#/">Accueil</a> · ${E(t)}</div><span class="gp-kick">${E(k)}</span><h1>${E(t)}</h1>${p?`<p>${E(p)}</p>`:''}</div></section>`;

/* ---------------- cartes ---------------- */
function blogCard(x,i){return `<article class="gp-card" data-rv="${(i%3)+1}"><a class="gp-media" href="#/blog/${encodeURIComponent(x.id)}" tabindex="-1" aria-hidden="true">${itemImg(x,BLOG_IMG[x.cat]||'blog')}<span class="gp-tag">${E(x.cat||'Article')}</span></a>
 <div class="gp-cb"><div class="gp-meta">${x.date?`<span>${IC.cal}${E(fdate(x.date))}</span>`:''}</div><h3>${E(x.titre)}</h3><p>${E(x.resume||'')}</p><a class="gp-link" href="#/blog/${encodeURIComponent(x.id)}">Lire la suite ${IC.arrow}</a></div></article>`}
function evCard(x,big){const st=evStatus(x),d=x.date&&/^\d{4}-\d{2}-\d{2}/.test(x.date)?x.date.split('-'):null;
  return `<article class="gp-ev" data-rv>${d?`<div class="gp-date"><b>${+d[2]}</b><small>${MOIS[+d[1]-1]}</small></div>`:'<div class="gp-date"><b>—</b><small>date</small></div>'}
  <div><div class="gp-chips"><span class="gp-tag ${st.c}">${E(st.s)}</span><span class="gp-chip">${E(x.type||'Événement')}</span></div><h3>${E(x.titre)}</h3>
  <div class="gp-meta">${x.date?`<span>${IC.cal}${E(fdate(x.date))}${x.dateFin&&x.dateFin!==x.date?' au '+E(fdate(x.dateFin)):''}</span>`:''}${x.heure?`<span>${IC.clock}${E(x.heure)}</span>`:''}${x.lieu?`<span>${IC.pin}${E(x.lieu)}</span>`:''}</div>
  ${x.desc?`<p>${E(big?x.desc:String(x.desc).slice(0,220)+(String(x.desc).length>220?'…':''))}</p>`:''}</div>
  ${big?`<div class="gp-evimg">${itemImg(x,EV_IMG[x.type]||'evenements','(max-width:760px) 100vw, 760px')}</div>`:''}</article>`}

/* ---------------- pages ---------------- */
function pageHome(){const enc=encList()[0]||DEF_ENC,b=blogList().filter(x=>!SOON_CATS.includes(x.cat)&&x.cat!=='Actualité').slice(0,3),nw=newsList().slice(0,3),up=evList().filter(x=>evStatus(x).s!=='Terminé'&&evStatus(x).s!=='Annulé').slice(0,3),s=S();
 const HL=heroList(),pn=S().presNom,pf=S().presFonction;
 const slides=HL.map((x,i)=>{const lab=`role="group" aria-roledescription="diapositive" aria-label="${i+1} sur ${HL.length}" ${i?'aria-hidden="true"':''}`;
  if(x.pres)return `<figure class="gp-slide gp-spres${i===0?' on':''}" ${lab}><img class="gp-presbg" src="${E(x.src)}" alt="" aria-hidden="true" ${i===0?'':'loading="lazy"'} decoding="async">${window.GP_IMG&&GP_IMG.toge?`<img class="gp-togefull" src="${E(GP_IMG.toge)}" alt="Pasteur Grégoire Mbaya Mbaya en toge académique" aria-hidden="true" decoding="async">`:''}<div class="gp-presw gp-wrap"><figcaption class="gp-prescap"><span class="gp-eyebrow">Leadership de l’Église</span><h2>${E(pn)}</h2>${pf?`<p class="gp-presf">${E(pf)}</p>`:''}<span class="gp-presr" aria-hidden="true"></span></figcaption><div class="gp-presfr"><img src="${E(x.src)}" alt="Portrait officiel — ${E(pn)}${pf?', '+E(pf):''}" ${i===0?'fetchpriority="high"':'loading="lazy"'} decoding="async" data-gpimg></div></div></figure>`;
  const p=PHOTOS[x.p];return `<figure class="gp-slide${i===0?' on':''}" ${lab}>${picture(p,'',i===0||(i===1&&HL[0].pres))}
  <figcaption class="gp-cap"><div class="gp-wrap"><div><span class="gp-eyebrow">GEGISS · Église</span>${i===0?'<h1>':'<h2>'}${E(x.t)}${i===0?'</h1>':'</h2>'}${x.ref?`<span class="gp-ref">${E(x.ref)}</span>`:''}</div></div></figcaption></figure>`}).join('');
 return `<section class="gp-hero" id="gpHero" aria-roledescription="carrousel" aria-label="Moments de vie de l’Église GEGISS" style="--gp-dur:6.5s">${HL[0].pres?'<h1 class="gp-sr">GEGISS – Église : Mission Évangélique des Adventistes du 7ème Jour</h1>':''}${slides}
  <div class="gp-heroui"><div class="gp-wrap"><div class="gp-cta"><a class="gp-btn gp-btn-gold" href="#/eglises">Trouver une église</a><a class="gp-btn gp-btn-ghost" href="#/priere">Nous prions avec vous</a></div>
  <div class="gp-ctrl"><button class="gp-arr" type="button" data-act="prev" aria-label="Photo précédente">${IC.prev}</button><div class="gp-dots" role="group" aria-label="Choisir une photo">${HL.map((x,i)=>`<button class="gp-dot" type="button" data-go="${i}" aria-label="${x.pres?'Portrait du président':'Photo '+(i+1)}" ${i===0?'aria-current="true"':''}><i></i></button>`).join('')}</div><button class="gp-arr" type="button" data-act="next" aria-label="Photo suivante">${IC.next}</button><button class="gp-arr" type="button" data-act="pause" aria-label="Mettre en pause le défilement" aria-pressed="false"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg></button></div></div></div></section>
 <nav class="gp-quick" id="gpQuick" aria-label="Accès rapide"><div class="gp-wrap"><div class="gp-qg">
  <a class="gp-qi" href="#/cultes"><span class="gp-qic">${IC.clock}</span><span><small>Culte du Sabbat</small><b>Samedi · 08h30 – 12h30</b></span></a>
  <a class="gp-qi" href="${nw[0]?'#/actualites/'+encodeURIComponent(nw[0].id):'#/actualites'}"><span class="gp-qic">${IC.cal}</span><span><small>${nw[0]?'Dernière actualité':'Actualités'}</small><b>${E(nw[0]?String(nw[0].titre).slice(0,70):'Communications officielles')}</b></span></a>
  <a class="gp-qi" href="#/evenements"><span class="gp-qic">${IC.pin}</span><span><small>${up[0]?'Prochain événement':'Agenda'}</small><b>${E(up[0]?String(up[0].titre).slice(0,60)+(up[0].date?' · '+fdate(up[0].date):''):'Camp Meeting et conférences')}</b></span></a>
 </div></div></nav>
 <section class="gp-vision" aria-labelledby="gpVisT"><div class="gp-wrap"><div class="gp-visg"><div class="gp-vist" data-rv><span class="gp-kick">Notre vision</span><p class="gp-visq" id="gpVisT">${E(MOTTO)}</p></div>
  <ul class="gp-pil">${PILLARS.map(([t,d,k],i)=>`<li data-rv="${(i%3)+1}"><span class="gp-piln">0${i+1}</span><b><a class="gp-pila" href="#/piliers/${k}">${E(t)}</a></b><small>${E(d)}</small><span class="gp-pilm" aria-hidden="true">En savoir plus ${IC.arrow}</span></li>`).join('')}</ul></div>
  <div class="gp-vals gp-vals2" data-rv><span class="gp-valt">Nos valeurs</span><div class="gp-vtabs" id="gpVtabs" role="group" aria-label="Nos valeurs : touchez une valeur pour lire sa définition">${VALUES_DET.map(([t],i)=>`<button type="button" class="gp-vt${i===VAL.i?' sel':''}" data-val="${i}" aria-pressed="${i===VAL.i}" aria-controls="gpVp"><span class="gp-vtx"><i>0${i+1}</i>${E(t)}</span></button>`).join('')}</div><div class="gp-vp gp-vpa" id="gpVp" aria-live="polite">${valPanel(VAL.i)}</div></div></div></section>
 ${homeAdmin()}
 <section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap">${sh('Bienvenue','Venez tels que vous êtes','Une famille spirituelle qui adore, prie et sert ensemble.')}
  <div class="gp-grid2">
   <article class="gp-card gp-feature" data-rv="1"><div class="gp-media">${multi([['sabbat','center 60%'],['sabbat2','center 35%'],['egliseSoir','center 55%']],'(max-width:760px) 100vw, 50vw')}</div><div class="gp-cb"><h3>CULTE DU SABBAT</h3><span class="gp-hours">${IC.clock} Samedi · 08h30 – 12h30</span><p>Joignez-vous à nous ce samedi pour un culte de louange et d’adoration de 08h30 à 12h30. Venez partager un moment de communion fraternelle, de prière et de bénédiction dans la présence de Dieu.</p><a class="gp-btn gp-btn-navy" href="#/cultes">Découvrir nos cultes ${IC.arrow}</a></div></article>
   <article class="gp-card gp-feature" data-rv="2"><div class="gp-media">${multi([['service','center 40%'],['service2','center 40%'],['vieService','center 40%']],'(max-width:760px) 100vw, 50vw')}</div><div class="gp-cb"><h3>SERVICE COMMUNAUTAIRE</h3><span class="gp-hours">Solidarité · Entraide · Service</span><p>Partagez la joie dans votre communauté. Ensemble, manifestons l’amour du prochain à travers des actions de solidarité, d’entraide et de service.</p><a class="gp-btn gp-btn-navy" href="#/actions">Découvrir nos actions ${IC.arrow}</a></div></article>
  </div></div></section>
 <section class="gp-enc" aria-labelledby="gpEncT">${picture('encourage','',false)}<div class="gp-wrap" data-rv><span class="gp-kick">Parole d’espérance</span><h2 id="gpEncT">Une parole pour aujourd’hui</h2><p class="gp-msg">${E(enc.texte)}</p>${enc.verset?`<blockquote>« ${E(enc.verset)} »${enc.ref?`<cite>${E(enc.ref)}</cite>`:''}</blockquote>`:''}</div></section>
 ${homeMsgs()}
 <section class="gp-sec alt" id="gpNews" aria-labelledby="gpNewsT"><div class="gp-wrap"><div class="gp-sh" data-rv><div><span class="gp-kick">Actualité</span><h2 id="gpNewsT">Les actualités de GEGISS</h2><p>Le canal officiel de communication de GEGISS, alimenté par l’administration.</p></div><a class="gp-btn gp-btn-line gp-btn-sm" href="#/actualites">Toutes les actualités</a></div>
  ${nw.length?`<div class="gp-grid3">${nw.map(newsCard).join('')}</div>`:empty('Aucune actualité publiée pour le moment.','Les communications officielles publiées par l’administration GEGISS apparaîtront ici automatiquement.')}</div></section>
 <section class="gp-sec" aria-labelledby="gpRubT"><div class="gp-wrap"><div class="gp-sh" data-rv><div><span class="gp-kick">Nos rubriques</span><h2 id="gpRubT">Nourrir la foi au quotidien</h2><p>Méditations, enseignements, actualités et vie chrétienne.</p></div><a class="gp-btn gp-btn-line gp-btn-sm" href="#/blog">Tout le blog</a></div>
  <div class="gp-rgrid">${RUB_CARDS.map(rubCard).join('')}</div>
  ${b.length?`<h3 class="gp-subh">Derniers articles</h3><div class="gp-grid3">${b.map(blogCard).join('')}</div>`:''}</div></section>
 <section class="gp-sec gp-galsec" aria-labelledby="gpGalT"><div class="gp-wrap"><div class="gp-sh" data-rv><div><span class="gp-kick">En images</span><h2 id="gpGalT">La vie de nos églises</h2><p>Louange, prière, chorales et communion fraternelle.</p></div></div>
  <div class="gp-gal">${[['evenements','Ferveur dans la prière'],['chorale-dos','Nos chorales'],['blog','Adoration'],['louange-nb','Chants de louange'],['pasteur','Le ministère pastoral']].map(([k,t],i)=>{const key={'chorale-dos':'choraleDos','louange-nb':'chant'}[k]||k;const GALX={evenements:[['ferv1','center 40%'],['ferv2','center 25%'],['evenements','center'],['priereA','center 35%'],['priereB','center 30%'],['priereC','center 40%']],choraleDos:[['chor7','center 40%'],['chor8','center 35%'],['choraleDos','center'],['choraleGospel','center'],['choraleBleue','center 40%']],blog:[['chor9','center 40%'],['blog','center']],pasteur:[['pas1','center 30%'],['pas2','center 30%'],['pas3','center 35%'],['pasteur','center']]};return `<figure class="gp-gi gp-gi${i+1}${key==='choraleDos'?' gp-xfd':''}" data-rv="${(i%3)+1}">${GALX[key]?multi(GALX[key],i===0?'(max-width:760px) 100vw, 50vw':'(max-width:760px) 50vw, 25vw'):picture(key,'',false,i===0?'(max-width:760px) 100vw, 50vw':'(max-width:760px) 50vw, 25vw')}<figcaption>${E(t)}</figcaption></figure>`}).join('')}</div></div></section>
 ${homeDept()}
 <section class="gp-sec alt"><div class="gp-wrap">${sh('Agenda','Événements à venir','Camp Meeting, conférences, retraites, journées de prière, baptêmes et activités communautaires.','<a class="gp-btn gp-btn-line gp-btn-sm" href="#/evenements">Tous les événements</a>')}
  ${up.length?`<div class="gp-list">${up.map(x=>evCard(x)).join('')}</div>`:empty('Aucun événement annoncé pour le moment.','Le programme sera publié ici dès qu’il sera validé par les responsables.')}</div></section>
 <section class="gp-sec"><div class="gp-wrap"><div class="gp-pray" data-rv><div class="gp-pm">${picture('priere','',false,'(max-width:820px) 100vw, 50vw')}</div><div class="gp-pb"><span class="gp-kick">Nous prions avec vous</span><h2>Confiez-nous votre sujet de prière</h2><p>Vous pouvez rester anonyme. Une demande confidentielle n’est lue que par le pasteur et n’est jamais affichée publiquement.</p><div><a class="gp-btn gp-btn-gold" href="#/priere">Envoyer une demande de prière ${IC.arrow}</a></div></div></div></div></section>
 <section class="gp-sec alt"><div class="gp-wrap">${fxBan()}<div class="gp-find" data-rv><div class="gp-findt"><span class="gp-kick">Trouver une église</span><h2>Une église près de chez vous</h2><p>Localisez-vous : GEGISS affiche les églises adventistes enregistrées autour de vous, de 20, 40 ou 50 km, avec la distance, la fiche détaillée et l’itinéraire.</p><a class="gp-btn gp-btn-gold" href="#/eglises">Rechercher une église ${IC.arrow}</a></div>
  <ul class="gp-findl"><li><span>${IC.pin}</span><div><b>Votre position GPS</b><small>Autorisez la localisation, rien n’est conservé.</small></div></li><li><span>${IC.clock}</span><div><b>Rayon de 20, 40 ou 50 km</b><small>Les églises les plus proches, classées par distance.</small></div></li><li><span>${IC.arrow}</span><div><b>Itinéraire Google Maps</b><small>Ouvrez le trajet en un geste.</small></div></li></ul></div></div></section>`}


/* =====================================================================
   V1.65 — départements, activités à programmer, effets visuels, fiches églises
   ===================================================================== */
const DEPTS=[
 {k:'jeunesse',ph:'jeunesse',pos:'center 30%',kick:'Département de la Jeunesse',t:'JEUNESSE ADVENTISTE — UNE GÉNÉRATION ENGAGÉE POUR LE CHRIST',cap:'Responsables de la jeunesse adventiste en tenue officielle',
  lead:'S’engager dans la jeunesse adventiste, c’est grandir dans la foi, apprendre à servir et trouver sa place dans une famille spirituelle. Chaque jeune y est invité à devenir, dès aujourd’hui, un témoin de Jésus-Christ.',
  pts:[['Éducation spirituelle et morale','Étude de la Bible, valeurs, intégrité et discipline de vie : la jeunesse forme le caractère autant que la foi.'],
   ['Fraternité et solidarité','Les jeunes avancent ensemble, s’entraident et se soutiennent dans les joies comme dans les épreuves.'],
   ['Participation aux activités de l’Église','Cultes, programmes, chants, rassemblements : chacun apporte sa part à la vie de l’assemblée.'],
   ['Talents et responsabilités','Diriger, organiser, enseigner, servir : la jeunesse offre un terrain d’apprentissage et de confiance.'],
   ['Engagement missionnaire et communautaire','Visites, évangélisation et actions sociales : une foi qui se vit auprès de la communauté.']],ev:'_ev_jeunesse'},
 {k:'mifem',ph:'mifem',pos:'center 38%',kick:'Département MIFEM',t:'MIFEM — DES FEMMES UNIES DANS LA PRIÈRE ET LA MISSION',cap:'Des mamans du département MIFEM, unies dans la prière et la mission',
  lead:'Le département MIFEM rassemble les femmes de l’église pour prier, se former, témoigner et s’encourager. Unies dans la foi, elles portent la mission de l’Église dans leurs familles et dans leur communauté.',
  pts:[['Séances de prière','Des temps réguliers pour présenter à Dieu les familles, l’Église et la communauté.'],
   ['Congrès et rencontres spirituelles','Des rassemblements pour se ressourcer dans la Parole et fortifier la communion.'],
   ['Partage et témoignage','Chacune peut raconter ce que Dieu fait dans sa vie et encourager les autres.'],
   ['Encouragement mutuel','Une présence fraternelle auprès des femmes éprouvées, isolées ou en deuil.'],
   ['Activités missionnaires','Visites, accompagnement et actions de service pour atteindre la communauté.'],
   ['Vie familiale et spirituelle','Un soutien concret pour édifier le foyer et nourrir la vie de foi.']],ev:'_ev_mifem'}
];
/* activités types : aucune date ni aucun lieu inventé — à programmer par les responsables */
const DEPT_EV=[
 {id:'_ev_jeunesse',dept:'jeunesse',titre:'JEUNESSE ADVENTISTE — UNE GÉNÉRATION ENGAGÉE POUR LE CHRIST',type:'Programme spécial',statut:'À programmer',ph:'jeunesse',pos:'center 30%',
  desc:'Présentation du département de la Jeunesse adventiste : formation spirituelle, fraternité, service et mission. Les programmes, dates et lieux seront annoncés par les responsables de la jeunesse.'},
 {id:'_ev_mifem',dept:'mifem',titre:'RENCONTRE SPIRITUELLE ET PRIÈRE DES FEMMES MIFEM',type:'Journée de prière',statut:'À programmer',ph:'mifem',pos:'center 38%',
  desc:'Activité type du département MIFEM : une rencontre qui réunit les femmes de l’église autour de la prière, de la Parole, des témoignages et de l’encouragement mutuel. La date et le lieu seront communiqués par les responsables du département.'}
];
DEPT_EV.push({id:'_ev_camp',href:'#/evenements',titre:'CAMP — VIVRE LA FOI ET LA FRATERNITÉ SOUS LES TENTES',type:'Camp Meeting',statut:'À programmer',ph:'camp',phs:[['campTentes1','center 55%'],['campTentes2','center 60%'],['camp','center 60%']],pos:'center 60%',
  desc:'Activité type : un camp où familles et jeunes se retrouvent pour prier, étudier la Parole de Dieu et partager la vie fraternelle sous les tentes. La date et le lieu seront communiqués par les responsables.'});
/* moments forts déjà vécus : aucune date inventée */
const MOMENTS=[{id:'_ev_admin',href:'#/evenements',titre:'CULTE D’ENSEMBLE AVEC LES ADMINISTRATEURS DE L’UNION ET DE LA DIVISION',type:'Programme spécial',statut:'Terminé',dateTxt:'Date : non renseignée',lieuTxt:'Lieu : non renseigné',ph:'adminPres',pos:'center 30%',
  desc:'Les administrateurs de l’Union et de la Division ont partagé un culte d’ensemble, en présence du Président de la République, venu se joindre à la célébration. Un moment d’unité, de prière et de reconnaissance.'}];
const phPos=(ph,cls,eager,sizes,pos)=>picture(ph,cls,eager,sizes).replace('<img ',`<img style="object-position:${E(pos||'center')}" `);
function multi(L,sizes){return `<span class="gp-xf">${L.map((x,i)=>{const k=Array.isArray(x)?x[0]:x,p=Array.isArray(x)?x[1]:'center';return `<span class="gp-xfi${i?'':' on'}">${phPos(k,'',i===0,sizes,p)}</span>`}).join('')}</span>`}
function evFx(x){const st=evStatus(x);
 return `<article class="gp-fxcard gp-fxev" data-rv><a class="gp-fxm gp-fx" href="${E(x.href||'#/departements/'+x.dept)}" tabindex="-1" aria-hidden="true">${x.phs?multi(x.phs,'(max-width:760px) 100vw, 40vw'):phPos(x.ph,'',false,'(max-width:760px) 100vw, 40vw',x.pos)}</a>
 <div class="gp-fxb"><div class="gp-chips"><span class="gp-tag ${st.c} gp-pulse">${E(st.s)}</span><span class="gp-chip">${E(x.type)}</span></div><h3 class="gp-fxt">${E(x.titre)}</h3>
 <div class="gp-meta"><span>${IC.cal}${E(x.dateTxt||'Date : à communiquer')}</span><span>${IC.pin}${E(x.lieuTxt||'Lieu : à communiquer')}</span></div><p>${E(x.desc)}</p>
 ${x.dept?`<a class="gp-link" href="#/departements/${E(x.dept)}">Découvrir le département ${IC.arrow}</a>`:''}</div></article>`}
function pageDepartements(id){
 const blocks=DEPTS.map((d,i)=>{const ev=DEPT_EV.find(e=>e.id===d.ev);
  return `<section class="gp-sec gp-dep${i%2?' alt':''}" id="gpDep_${d.k}" aria-labelledby="gpDepT_${d.k}"><div class="gp-wrap"><div class="gp-depg${i%2?' rev':''}">
  <figure class="gp-depf" data-rv>${d.k==='mifem'?`<div class="gp-gal5"><div class="gp-fx g-w">${phPos('mifem','',false,'(max-width:900px) 100vw, 560px','center 35%')}</div><div class="gp-fx g-h">${phPos('mifem3','',false,'(max-width:900px) 50vw, 280px','center 40%')}</div><div class="gp-fx g-p">${phPos('mifem4','',false,'(max-width:900px) 50vw, 280px','center 22%')}</div><div class="gp-fx g-h">${phPos('mifem5','',false,'(max-width:900px) 50vw, 280px','center 55%')}</div><div class="gp-fx g-p">${phPos('mifem6','',false,'(max-width:900px) 50vw, 280px','center 30%')}</div><div class="gp-fx g-h">${phPos('mifem7','',false,'(max-width:900px) 50vw, 280px','center 40%')}</div><div class="gp-fx g-h">${phPos('mifem8','',false,'(max-width:900px) 50vw, 280px','center 55%')}</div><div class="gp-fx g-h">${phPos('mamans','',false,'(max-width:900px) 50vw, 280px','center 55%')}</div><div class="gp-fx g-h">${phPos('mifem9','',false,'(max-width:900px) 50vw, 280px','center 40%')}</div></div>`:d.k==='jeunesse'?`<div class="gp-duo"><div class="gp-fx gp-duoA">${phPos('jeunesse','',i===0,'(max-width:900px) 100vw, 520px','center 40%')}</div><div class="gp-fx gp-duoB">${multi([['jeunesse2','center 30%'],['jeunesse3','center 30%'],['jeunEcl','center 35%']],'(max-width:900px) 70vw, 340px')}</div></div>`:`<div class="gp-fx gp-fxframe">${phPos(d.ph,'',i===0,'(max-width:900px) 100vw, 520px',d.pos)}</div>`}<figcaption>${E(d.cap)}</figcaption></figure>
  <div class="gp-dept" data-rv="2"><span class="gp-kick">${E(d.kick)}</span><h2 id="gpDepT_${d.k}" class="gp-fxt">${E(d.t)}</h2><p class="gp-deplead">${E(d.lead)}</p>
  <ul class="gp-depl">${d.pts.map(([t,x],j)=>`<li style="--i:${j}"><span class="gp-depn">${j+1}</span><div><b>${E(t)}</b><small>${E(x)}</small></div></li>`).join('')}</ul></div></div>
  <div class="gp-depev"><span class="gp-kick">Activité à programmer</span>${evFx(ev)}</div></div></section>`}).join('');
 return pageHead('Vie de l’Église','Nos départements','Jeunesse adventiste et MIFEM : deux départements qui rassemblent, forment et envoient pour servir Dieu et la communauté.')+blocks+
 `<section class="gp-sec"><div class="gp-wrap" style="text-align:center" data-rv><p style="max-width:56ch;margin:0 auto 20px;color:var(--gp-mut)">Pour rejoindre un département, rapprochez-vous de l’église la plus proche de chez vous.</p><a class="gp-btn gp-btn-gold" href="#/eglises">TROUVER TON ÉGLISE ${IC.arrow}</a> <a class="gp-btn gp-btn-line" href="#/evenements">Voir les événements</a></div></section>`}
const VALUES_DET=[
 ['Spiritualité','Placer Dieu au cœur de chaque outil numérique et de chaque processus administratif pour que la gestion serve véritablement l’édification du Corps du Christ. Chez GEGISS, la technologie s’efface devant la mission spirituelle, transformant la rigueur administrative en un acte de consécration et d’intendance fidèle.'],
 ['Foi','Croire fermement qu’une organisation ecclésiastique bien structurée libère tout le potentiel de la vision divine confiée aux serviteurs de Dieu. Par la foi, GEGISS bâtit des ponts entre l’inspiration spirituelle et l’efficacité moderne, avec l’assurance que chaque ressource bien gérée porte du fruit pour l’éternité.'],
 ['Fraternité','Fluidifier la communication et le partage d’informations entre les départements et les membres afin de renforcer les liens fraternels au sein de l’assemblée. Notre plateforme brise l’isolement administratif pour favoriser une collaboration bienveillante, transparente et centrée sur l’amour du prochain.'],
 ['Discipline','Instaurer une gouvernance saine, transparente et ordonnée dans le suivi des finances, des archives et des activités de l’Église. La discipline administrative portée par GEGISS honore le principe biblique selon lequel tout doit se faire avec bienséance et avec ordre, libérant ainsi les leaders pour le ministère.'],
 ['Sagesse','Offrir aux responsables ecclésiastiques une vision claire et des données fiables pour prendre des décisions éclairées et prudentes dans la gestion de la maison de Dieu. GEGISS incarne l’alliance de la sagesse spirituelle et de l’intelligence organisationnelle pour anticiper les besoins et préserver l’équilibre de l’œuvre.'],
 ['Excellence','Refléter la grandeur et la perfection de Dieu à travers une gestion administrative irréprochable, moderne et performante. En dotant l’Église d’outils de haute qualité, GEGISS encourage chaque serviteur à offrir le meilleur de ses compétences pour la gloire du Royaume.'],
 ['Unité','Harmoniser les méthodes de travail et centraliser les informations pour que toute l’Église avance d’un même cœur et dans une même vision. GEGISS consolide la cohésion entre le leadership et les différents ministères, assurant une synergie parfaite entre l’élan spirituel et la coordination administrative.'],
 ['Professionnalisme','Apporter la rigueur, la sécurité et l’éthique des meilleures pratiques de gestion au service des institutions religieuses. Avec sagesse et intégrité, GEGISS garantit la confidentialité des données et la fiabilité des opérations pour bâtir une Église crédible, pérenne et exemplaire.']
];
const VAL={i:0,spot:0,t:0};
function valPanel(i){const [t,x]=VALUES_DET[i];return `<h3>${E(t)}</h3><p>${E(x)}</p>`}
function spotSet(i){const g=G('gpVtabs');if(!g)return;[...g.children].forEach((b,k)=>b.classList.toggle('on',k===i))}
function startVals(){clearInterval(VAL.t);const g=G('gpVtabs');if(!g)return;VAL.spot=VAL.i;spotSet(VAL.spot);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 VAL.t=setInterval(()=>{if(!G('gpVtabs'))return clearInterval(VAL.t);if(document.hidden)return;VAL.spot=(VAL.spot+1)%VALUES_DET.length;spotSet(VAL.spot)},4000)}
function showVal(i){if(!VALUES_DET[i])return;VAL.i=i;const g=G('gpVtabs');if(!g)return;
 [...g.children].forEach((b,k)=>{b.classList.toggle('sel',k===i);b.setAttribute('aria-pressed',String(k===i))});
 const p=G('gpVp');if(p){p.innerHTML=valPanel(i);p.classList.remove('gp-vpa');void p.offsetWidth;p.classList.add('gp-vpa')}
 startVals()}
function homeAdmin(){
 const A=[['adminUnion','center 35%','Les administrateurs de l’Union au service de la communauté','Trois administrateurs de l’Union, assis parmi les fidèles, la Bible à portée de main. Leur présence au culte rappelle que gouverner l’Église, c’est d’abord servir : écouter la Parole, prier avec l’assemblée et veiller sur la mission.'],
  ['adminPres','center 30%','Un culte d’ensemble : unité, prière et reconnaissance','Les administrateurs de l’Union et de la Division partagent un culte d’ensemble, en présence du Président de la République, venu célébrer avec eux. Un moment d’unité qui témoigne de la place de l’Église dans la vie de la nation : prière, paix et service.']];
 return `<section class="gp-sec gp-adm" aria-labelledby="gpAdmT"><div class="gp-wrap">${sh('Gouvernance','Nos administrateurs, Union et Division','Ceux qui conduisent l’Église dans la prière, la transparence et le service.')}
 <div class="gp-grid2">${A.map(([ph,pos,t,x],i)=>`<figure class="gp-fxcard gp-admc" data-rv="${i+1}">${ph==='adminPres'?`<span class="gp-fxm gp-dual"><span class="gp-dh gp-fx">${phPos(ph,'',false,'(max-width:760px) 60vw, 28vw',pos)}</span><span class="gp-dh gp-fx">${phPos('presRep','',false,'(max-width:760px) 45vw, 22vw','45% 30%')}</span></span>`:`<span class="gp-fxm gp-fx">${phPos(ph,'',false,'(max-width:760px) 100vw, 50vw',pos)}</span>`}<figcaption class="gp-fxb"><b class="gp-fxt">${E(t)}</b><small>${E(x)}</small></figcaption></figure>`).join('')}</div></div></section>`}
function homeDept(){
 return `<section class="gp-sec gp-homedep"><div class="gp-wrap">${sh('Départements','Une Église vivante, des départements engagés','Jeunesse adventiste et MIFEM : formation, prière, fraternité et mission.','<a class="gp-btn gp-btn-line gp-btn-sm" href="#/departements">Tous les départements</a>')}
 <div class="gp-grid2">${DEPTS.map((d,i)=>`<a class="gp-fxcard gp-hdc" href="#/departements/${d.k}" data-rv="${i+1}"><span class="gp-fxm gp-fx">${phPos(d.ph,'',false,'(max-width:760px) 100vw, 50vw',d.pos)}</span><span class="gp-fxb"><span class="gp-kick">${E(d.kick)}</span><b class="gp-fxt">${E(d.t)}</b><small>${E(d.lead.split('. ')[0])}.</small><span class="gp-rca">Découvrir ${IC.arrow}</span></span></a>`).join('')}</div></div></section>`}
function fxBan(){return `<div class="gp-fxban gp-fx" data-rv>${picture('egliseSoir','',false,'100vw')}<div class="gp-fxbc"><span class="gp-eyebrow">Trouver ton église</span><h3>Une porte ouverte, près de chez toi</h3><p>Chaque Sabbat, des familles se rassemblent pour louer Dieu. Découvre l’église adventiste la plus proche de toi.</p></div></div>`}
function cultesExtra(s){
 return `<section class="gp-sec alt"><div class="gp-wrap"><article class="gp-sabduo" data-rv>
 <div class="gp-sdimgs"><div class="gp-fx gp-sdA">${picture('sabbatPsaume','',false,'(max-width:900px) 100vw, 420px')}</div><div class="gp-fx gp-sdB">${picture('egliseSoir','',false,'(max-width:900px) 100vw, 420px')}</div></div>
 <div class="gp-sdt"><span class="gp-kick">Sabbat</span><h2 class="gp-fxt">PRÊT POUR LE CULTE DU SABBAT</h2><span class="gp-hours">${IC.clock} ${E(String(s.horaires||'').split(/\n/)[0])}</span>
 <p>Le Sabbat est un jour de repos, d’adoration et de confiance. Le Psaume 31:14-15 nous rappelle que notre avenir repose entre les mains du Seigneur : nous pouvons avancer sans crainte en nous confiant en lui.</p>
 <p>Préparez votre cœur, rassemblez votre famille et rejoignez l’église la plus proche de chez vous pour la louange, la prière et l’étude de la Parole.</p>
 <p style="margin-top:20px"><a class="gp-btn gp-btn-gold" href="#/eglises">TROUVER TON ÉGLISE ${IC.arrow}</a> <a class="gp-btn gp-btn-line" href="#/priere">Nous prions avec vous</a></p></div></article></div></section>`}
function homeMsgs(){
 const C=[['#/cultes','egliseSoir','center 60%','PRÊT POUR LE CULTE DU SABBAT','Le Sabbat nous invite au repos, à la louange et à la confiance : notre avenir est entre les mains du Seigneur. Préparez votre cœur et rejoignez l’église la plus proche.','Psaume 31:14-15','sabbatPsaume'],
  ['#/meditation','proverbes','center','SE CONFIER EN DIEU DE TOUT SON CŒUR','Déposez vos questions et vos inquiétudes devant Dieu : il aplanit nos sentiers quand nous le reconnaissons dans toutes nos voies.','Proverbes 3:5-6',''],
  ['#/priere','priereFemme','center 40%','LA PRIÈRE, UN CŒUR À CŒUR AVEC DIEU','Dans le calme, déposez vos fardeaux et vos remerciements. Vous n’êtes pas seul : nous prions avec vous.','Prière',''] ];
 return `<section class="gp-sec gp-msgs" aria-labelledby="gpMsgT"><div class="gp-wrap">${sh('Un message pour vous','Une parole pour chaque jour','Foi, confiance et prière : trois messages pour nourrir votre semaine.')}
 <div class="gp-grid3">${C.map(([h,ph,pos,t,x,ref,ins],i)=>`<a class="gp-fxcard gp-hdc" href="${h}" data-rv="${i+1}"><span class="gp-fxm gp-fx">${phPos(ph,'',false,'(max-width:760px) 100vw, 33vw',pos)}${ins?`<span class="gp-inset gp-fx">${picture(ins,'',false,'160px')}</span>`:''}</span><span class="gp-fxb"><span class="gp-kick">${E(ref)}</span><b class="gp-fxt">${E(t)}</b><small>${E(x)}</small><span class="gp-rca">Découvrir ${IC.arrow}</span></span></a>`).join('')}</div></div></section>`}
function verseCard(){
 return `<section class="gp-sec alt gp-verse"><div class="gp-wrap"><div class="gp-versg"><figure class="gp-versf" data-rv><div class="gp-fx">${picture('proverbes','',false,'(max-width:900px) 100vw, 480px')}</div></figure>
 <div data-rv="2"><span class="gp-kick">Verset à méditer</span><h2 class="gp-fxt">Se confier en Dieu de tout son cœur</h2><blockquote class="gp-vq">« Confie-toi en l’Éternel de tout ton cœur, et ne t’appuie pas sur ta sagesse ; reconnais-le dans toutes tes voies, et il aplanira tes sentiers. »<cite>Proverbes 3:5-6 — Louis Segond</cite></blockquote>
 <p>Se confier en Dieu, c’est lui remettre ses projets et ses inquiétudes, sans s’appuyer uniquement sur sa propre compréhension. Prenez quelques minutes pour prier ce verset et le relire pas à pas.</p><p style="margin-top:18px"><a class="gp-btn gp-btn-gold" href="#/priere">Confier un sujet de prière ${IC.arrow}</a></p></div></div></div></section>`}

/* ---- fiche détaillée d'une église (données GEGISS publiées uniquement) ---- */
function ficheEglise(nom){const c=churches().find(x=>N(x.nom)===N(nom));if(!c)return toast('Fiche introuvable pour cette église.');
 const lat=fin(c.lat)?+c.lat:null,lng=fin(c.lng)?+c.lng:null,has=lat!=null&&lng!=null;
 const ok=v=>/^(1|true|oui|yes)$/i.test(String(v||'').trim());
 const rue=[c.adresse,c.quartier].filter(Boolean).join(', '),loc=[c.commune,c.ville,c.pays].filter(Boolean).join(' · ');
 const addr=[c.adresse,c.quartier,c.commune,c.ville,c.pays].filter(Boolean).join(', ');
 const dist=GEO.pos&&has?fdist(hav(GEO.pos.lat,GEO.pos.lng,lat,lng)):'';
 const tel=v=>v?`<a href="tel:${E(String(v).replace(/[^\d+]/g,''))}">${E(v)}</a>`:'',mail=v=>v?`<a href="mailto:${E(v)}">${E(v)}</a>`:'';
 const row=(l,v)=>v?`<div class="gp-fr"><dt>${l}</dt><dd>${v}</dd></div>`:'';
 const sec=c.secretaire?E(c.secretaire)+(ok(c.secPub)&&(c.secTel||c.secEmail)?'<br>'+[tel(c.secTel),mail(c.secEmail)].filter(Boolean).join(' · '):''):'';
 const resp=ok(c.respPub)&&(c.respNom||c.respTel||c.respEmail)?[c.respNom&&E(c.respNom),[tel(c.respTel),mail(c.respEmail)].filter(Boolean).join(' · ')].filter(Boolean).join('<br>'):'';
 const rows=[row('Adresse',E(rue)),row('Ville et commune',E(loc)),row('Fédération',E(c.federation)),row('Union',E(c.union)),row('District',E(c.district)),row('Distance',E(dist)),row('Pasteur responsable',E(c.pasteur)),row('Secrétaire',sec),row('Responsable administratif',resp),row('Contact officiel',[tel(c.tel),mail(c.email)].filter(Boolean).join(' · ')),row('Horaires des cultes',E(c.culte)),row('Langues',E(c.langues)),row('Infos pour les visiteurs',E(c.infos))].join('');
 const dir=has?dirUrl(GEO.pos,{lat,lng,placeId:c.placeId}):(addr?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(addr)+'&travelmode=driving':'');
 const nav2=has?`geo:${lat.toFixed(6)},${lng.toFixed(6)}?q=${lat.toFixed(6)},${lng.toFixed(6)}(${encodeURIComponent(c.nom)})`:'';
 const map=has?`<div class="gp-fmap"><iframe title="Localisation — ${E(c.nom)}" src="${E(embUrl(null,{lat,lng}))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>${c.approx?'<p class="gp-note">Position estimée à partir de l’adresse : elle sera confirmée par les administrateurs.</p>':''}`:'<p class="gp-note">La position GPS de cette église n’est pas encore enregistrée. Les administrateurs autorisés peuvent la compléter dans GEGISS.</p>';
 const chips=[c.federation&&`<span class="gp-chip">${E(c.federation)}</span>`,c.union&&`<span class="gp-chip n">${E(c.union)}</span>`].filter(Boolean).join('');
 const ov=modal(`<span class="gp-kick" style="font-size:12.5px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;color:var(--gp-gold-d)">Fiche de l’église</span><h2 id="gpDlgT">${E(c.nom)}</h2>${chips?`<div class="gp-chips" style="margin-top:10px">${chips}</div>`:''}
  ${map}<dl class="gp-fl">${rows||'<p class="gp-na">Aucune information détaillée n’est encore renseignée par cette église.</p>'}</dl>
  <div class="gp-fact">${dir?`<a class="gp-btn gp-btn-gold" href="${E(dir)}" target="_blank" rel="noopener">${IC.pin} ITINÉRAIRE VERS CETTE ÉGLISE</a>`:'<button class="gp-btn gp-btn-gold" type="button" disabled>ITINÉRAIRE INDISPONIBLE</button>'}
  ${c.tel||c.email?'<button class="gp-btn gp-btn-navy" type="button" data-fc="contact" aria-expanded="false" aria-controls="gpFc">CONTACTER L’ÉGLISE</button>':'<button class="gp-btn gp-btn-navy" type="button" disabled>CONTACT NON RENSEIGNÉ</button>'}</div>
  <div class="gp-fcp" id="gpFc" hidden>${c.tel?`<a class="gp-btn gp-btn-line gp-btn-sm" href="tel:${E(String(c.tel).replace(/[^\d+]/g,''))}">Appeler ${E(c.tel)}</a>`:''}${c.email?`<a class="gp-btn gp-btn-line gp-btn-sm" href="mailto:${E(c.email)}">Écrire un e-mail</a>`:''}</div>
  ${nav2?`<p class="gp-fnav"><a class="gp-link" href="${E(nav2)}">Ouvrir dans une autre application de navigation</a></p>`:''}
  <p class="gp-fnav"><button class="gp-link" type="button" data-church="${E(c.nom)}">Ouvrir la page de l’église dans l’application ${IC.arrow}</button></p>`,{cls:'gp-dlg-f'});
 ov.addEventListener('click',e=>{const b=e.target.closest('[data-fc],[data-church]');if(!b)return;
  if(b.dataset.fc==='contact'){const p=ov.querySelector('#gpFc');if(p){p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden))}return}
  if(b.dataset.church){const n=b.dataset.church;closeModal();if(SITE)return goApp('visiteur','&eglise='+encodeURIComponent(n));setMode('visitor');safe(()=>window.pubHub(n))}})}

/* ---- géocodage prudent des églises sans coordonnées (à partir de l'adresse enregistrée, jamais inventé) ---- */
const GCK='gg_gp_geocache';
function geoCacheGet(){try{const o=JSON.parse(lsg(GCK)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return {}}}
function geoCacheSet(k,v){const o=geoCacheGet();o[k]=v;lss(GCK,JSON.stringify(o))}
let GCBUSY=0;
async function geocodeMissing(){if(GCBUSY)return 0;GCBUSY=1;let n=0;
 try{const gc=geoCacheGet();const todo=churches().filter(c=>(!fin(c.lat)||!fin(c.lng))&&!gc[N(c.nom)]&&(c.adresse||c.ville||c.commune)).slice(0,8);
  for(let i=0;i<todo.length;i++){const c=todo[i],q=[c.adresse,c.quartier,c.commune,c.ville,c.pays].filter(Boolean).join(', ');
   try{const p=await nomGeocode(q);geoCacheSet(N(c.nom),p?{lat:p.lat,lng:p.lng,t:NOW()}:{none:1,t:NOW()});if(p)n++}catch(e){break}
   if(i<todo.length-1)await new Promise(r=>setTimeout(r,1100))}}finally{GCBUSY=0}return n}

function pageBlog(id){const L=blogList();
 if(id){const x=L.find(a=>a.id===id);if(!x)return pageHead('Blog','Article introuvable','Cet article n’existe pas ou n’est plus publié.')+`<section class="gp-sec"><div class="gp-wrap"><a class="gp-btn gp-btn-navy" href="#/blog">Retour au blog</a></div></section>`;
  return `<section class="gp-ph"><div class="gp-wrap"><div class="gp-crumb"><a href="#/">Accueil</a> · <a href="#/blog">Blog</a></div><span class="gp-kick">${E(x.cat||'Article')}</span><h1>${E(x.titre)}</h1><p>${x.date?E(fdate(x.date,1)):''}${x.auteur?' · '+E(x.auteur):''}</p></div></section>
  <section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><article class="gp-article"><div class="gp-media">${itemImg(x,BLOG_IMG[x.cat]||'blog','(max-width:800px) 100vw, 760px')}</div>${x.resume?`<p class="gp-lead">${E(x.resume)}</p>`:''}<div class="gp-body">${E(x.contenu||'')}</div><p style="margin-top:36px"><a class="gp-btn gp-btn-line" href="#/blog">← Tous les articles</a></p></article></div></section>`}
 const cat=pageBlog.cat||'',q=pageBlog.q||'';const F=L.filter(x=>!SOON_CATS.includes(x.cat)&&(!cat||x.cat===cat)&&(!q||N(x.titre+' '+x.resume+' '+x.contenu).includes(N(q))));
 return pageHead('Blog','Méditations, enseignements et vie chrétienne','Choisissez une rubrique : méditation, enseignement, actualité ou vie chrétienne.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><div class="gp-pills" role="group" aria-label="Rubriques"><button class="gp-pill" type="button" data-cat="" aria-pressed="${!cat}">Tout</button>${BLOG_CATS.map(c=>SOON_CATS.includes(c)?`<button class="gp-pill is-soon" type="button" data-soon="${E(c)}">${E(c)}<span class="gp-soonb">Bientôt</span></button>`:`<a class="gp-pill" href="#/${CAT_ROUTE[c]}">${E(c)}</a>`).join('')}</div>
 <div style="max-width:420px;margin-bottom:26px"><label for="gpBq">Rechercher un article</label><input id="gpBq" type="search" value="${E(q)}" placeholder="Mot-clé…"></div>
 ${F.length?`<div class="gp-grid3">${F.map(blogCard).join('')}</div>`:empty(L.length?'Aucun article ne correspond.':'Aucun article publié pour le moment.',L.length?'Essayez une autre catégorie ou un autre mot-clé.':'Les responsables publieront bientôt les premiers articles.')}</div></section>`}

function pageEvents(){const L=evList(),f=pageEvents.f||'up';const isUp=x=>{const s=evStatus(x).s;return s!=='Terminé'};
 const F=L.filter(x=>f==='all'||(f==='up'?isUp(x):!isUp(x)));if(f==='past')F.reverse();
 const D=f==='past'?'':`<div class="gp-fxhd" data-rv><span class="gp-kick">À programmer</span><h2>Activités des départements</h2><p>Ces activités ne sont pas encore programmées : la date et le lieu seront communiqués par les responsables.</p></div><div class="gp-list gp-fxlist">${DEPT_EV.map(evFx).join('')}</div>${F.length?'<h2 class="gp-fxsub">Événements publiés</h2>':''}`;
 const M=f==='up'?'':`<div class="gp-fxhd" data-rv style="margin-top:${D?'44px':'6px'}"><span class="gp-kick">Moments forts</span><h2>Déjà vécu ensemble</h2><p>Des rassemblements qui ont marqué la vie de l’Église.</p></div><div class="gp-list gp-fxlist">${MOMENTS.map(evFx).join('')}</div>`;
 return pageHead('Agenda','Événements','Camp Meeting, conférences, retraites, journées de prière, baptêmes, activités communautaires et programmes spéciaux.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap" style="max-width:860px"><div class="gp-pills" role="group" aria-label="Période">${[['up','À venir'],['past','Passés'],['all','Tous']].map(([k,l])=>`<button class="gp-pill" type="button" data-evf="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div>
 ${D}${M}${F.length?`<div class="gp-list">${F.map(x=>evCard(x,1)).join('')}</div>`:(D||M?'':empty('Aucun événement dans cette liste.','Les événements validés par les responsables apparaîtront ici avec leur date, leur lieu et leur statut.'))}</div></section>`}

function pageEnc(){const L=encList();const A=L.length?L:[DEF_ENC];
 return pageHead('Encouragement spirituel','Encouragements','Des paroles d’espérance pour fortifier votre foi, chaque jour.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><div class="gp-encl">${A.map(x=>`<article data-rv>${x.date?`<div class="gp-meta"><span>${IC.cal}${E(fdate(x.date))}</span></div>`:''}<p style="font-size:1.1rem;margin-top:8px">${E(x.texte)}</p>${x.verset?`<blockquote>« ${E(x.verset)} »${x.ref?`<cite>${E(x.ref)}</cite>`:''}</blockquote>`:''}</article>`).join('')}</div></div></section>`}

function pageCultes(){const s=S(),C=churches().filter(c=>c.culte);
 return pageHead('Nos cultes','Culte du Sabbat','Chaque samedi, de 08h30 à 12h30 : louange, adoration, prière, étude de la Parole et communion fraternelle.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><div class="gp-grid2"><article class="gp-card gp-feature" data-rv><div class="gp-media">${picture('culte','',false,'(max-width:760px) 100vw, 50vw')}</div><div class="gp-cb"><h3>Le déroulement</h3><p>Joignez-vous à nous ce samedi pour un culte de louange et d’adoration de 08h30 à 12h30. Venez partager un moment de communion fraternelle, de prière et de bénédiction dans la présence de Dieu.</p><span class="gp-hours">${IC.clock} ${E(s.horaires.split(/\n/)[0])}</span></div></article>
 <article class="gp-card gp-feature" data-rv="2"><div class="gp-media">${picture('chorale','',false,'(max-width:760px) 100vw, 50vw')}</div><div class="gp-cb"><h3>Horaires par église</h3>${C.length?`<ul style="margin:0;padding-left:18px;color:var(--gp-mut)">${C.slice(0,12).map(c=>`<li><b style="color:var(--gp-navy)">${E(c.nom)}</b> : ${E(c.culte)}</li>`).join('')}</ul>`:'<p>Les horaires propres à chaque église s’affichent ici lorsqu’ils sont renseignés dans GEGISS.</p>'}<a class="gp-btn gp-btn-navy" href="#/eglises">Trouver une église ${IC.arrow}</a></div></article></div></div></section>`+cultesExtra(s)}

function pageActions(){const E1=evList().filter(x=>x.type==='Activité communautaire'),B=blogList().filter(x=>/service|solidarit|entraide|communaut/i.test((x.titre||'')+' '+(x.resume||'')));
 return pageHead('Service communautaire','Nos actions','Ensemble, manifestons l’amour du prochain à travers des actions de solidarité, d’entraide et de service.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><div class="gp-grid2" style="margin-bottom:48px"><div class="gp-card gp-feature" data-rv><div class="gp-media">${multi([['service','center 40%'],['service2','center 40%'],['vieService','center 40%']],'(max-width:760px) 100vw, 50vw')}</div></div><div data-rv="2" style="align-self:center"><span class="gp-kick">Partagez la joie</span><h2 style="font-size:clamp(1.6rem,1.2rem + 1.4vw,2.3rem);color:var(--gp-navy)">L’amour du prochain, en actes</h2><p style="color:var(--gp-mut);margin-top:12px">Partagez la joie dans votre communauté. Les activités de solidarité, d’entraide et de service organisées par les églises GEGISS sont annoncées ci-dessous dès leur validation.</p></div></div>
 ${sh('Agenda','Activités communautaires','')}${E1.length?`<div class="gp-list">${E1.map(x=>evCard(x,1)).join('')}</div>`:empty('Aucune activité communautaire annoncée pour le moment.','Les prochaines actions seront publiées ici par les responsables.')}
 ${B.length?`<div style="margin-top:48px">${sh('Blog','Récits de service','')}<div class="gp-grid3">${B.map(blogCard).join('')}</div></div>`:''}</div></section>`}

function pagePriere(){const C=churches();const done=pagePriere.done;
 return pageHead('Nous prions avec vous','Demande de prière','Confiez-nous votre sujet de prière. Les responsables de l’église prieront avec vous.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap">${done?`<div class="gp-ok" role="status" style="max-width:760px"><h3>Votre demande a bien été reçue.</h3><p>Nous prions avec vous. ${done.conf?'Votre demande est confidentielle : seul le pasteur peut la lire.':'Elle sera lue par l’équipe pastorale autorisée.'} Référence : <b>${E(done.ref)}</b>.</p>${done.mail?`<p style="margin-top:12px">${done.mail}</p>`:''}<p style="margin-top:16px"><button class="gp-btn gp-btn-navy" type="button" data-act="prayagain">Envoyer une autre demande</button></p></div>`:
 `<form class="gp-form" id="gpPf" novalidate><h2 style="font-size:1.6rem;color:var(--gp-navy)">Votre sujet de prière</h2><p style="color:var(--gp-mut);margin-top:6px">Les demandes ne sont jamais affichées publiquement.</p>
  <div class="gp-two"><div id="gpPnW"><label for="gpPn">Votre nom</label><input id="gpPn" autocomplete="name" maxlength="80"></div><div><label for="gpPc">Téléphone ou e-mail <span style="color:var(--gp-faint);font-weight:400">(facultatif)</span></label><input id="gpPc" autocomplete="tel" maxlength="80"></div></div>
  <div class="gp-two"><div><label for="gpPs">Sujet</label><select id="gpPs">${PR_SUJ.map(x=>`<option>${E(x)}</option>`).join('')}</select></div><div><label for="gpPe">Église <span style="color:var(--gp-faint);font-weight:400">(facultatif)</span></label><select id="gpPe"><option value="">— Je ne sais pas —</option>${C.map(c=>`<option>${E(c.nom)}</option>`).join('')}</select></div></div>
  <label for="gpPt">Votre demande</label><textarea id="gpPt" maxlength="1500" required placeholder="Écrivez ici ce que vous souhaitez confier à la prière…"></textarea><p class="gp-hint"><span id="gpPk">0</span> / 1500 caractères</p>
  <input class="gp-hp" id="gpPh" tabindex="-1" autocomplete="off" aria-hidden="true">
  <label class="gp-check"><input type="checkbox" id="gpPa"><span><b>Rester anonyme</b><small>Votre nom et vos coordonnées ne seront pas enregistrés.</small></span></label>
  <label class="gp-check"><input type="checkbox" id="gpPx"><span><b>Demande confidentielle</b><small>Lue uniquement par le pasteur. Jamais affichée publiquement.</small></span></label>
  <p class="gp-err" id="gpPerr" role="alert"></p><p style="margin-top:8px"><button class="gp-btn gp-btn-gold" type="submit">Envoyer ma demande</button></p></form>`}</div></section>`}

function pageEglises(){const C=churches(),f=pageEglises.f||{fed:'',uni:'',dis:'',q:''};
 const opt=(k)=>[...new Set(C.map(c=>c[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
 const sel=(id,lab,k,v)=>{const o=opt(k);return `<div><label for="${id}">${lab}</label><select id="${id}" data-f="${k}" ${o.length?'':'disabled'}><option value="">${o.length?'Toutes':'Non renseigné'}</option>${o.map(x=>`<option ${x===v?'selected':''}>${E(x)}</option>`).join('')}</select></div>`};
 const R=C.filter(c=>(!f.fed||c.federation===f.fed)&&(!f.uni||c.union===f.uni)&&(!f.dis||c.district===f.dis)&&(!f.q||N(c.nom+' '+(c.ville||'')).includes(N(f.q))));
 const row=(l,v)=>v?`<dt>${l}</dt><dd>${v}</dd>`:'';
 return pageHead('Trouver une église','Trouver une église','Localisez-vous pour voir les églises adventistes enregistrées autour de vous, ou consultez la liste des églises inscrites dans GEGISS.')+
 `<section class="gp-sec gp-nearban"><div class="gp-wrap">${fxBan()}</div></section><section class="gp-near" id="gpNear" aria-labelledby="gpNearT"></section>
 <section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><div class="gp-sh"><div><span class="gp-kick">Annuaire GEGISS</span><h2>Les églises inscrites dans GEGISS</h2><p>Recherchez par fédération, union, district, nom ou ville.</p></div></div><div class="gp-filters" role="search">${sel('gpFf','Fédération','federation',f.fed)}${sel('gpFu','Union','union',f.uni)}${sel('gpFd','District','district',f.dis)}<div><label for="gpFq">Nom de l’église ou ville</label><input id="gpFq" type="search" value="${E(f.q)}" placeholder="Rechercher…"></div></div>
 <p class="gp-count" aria-live="polite">${C.length?`${R.length} église${R.length>1?'s':''} trouvée${R.length>1?'s':''} sur ${C.length}`:''}</p>
 ${C.length?(R.length?`<div class="gp-grid3">${R.map(c=>`<article class="gp-church"><div class="gp-chips">${c.federation?`<span class="gp-chip">${E(c.federation)}</span>`:''}${c.union?`<span class="gp-chip n">${E(c.union)}</span>`:''}${c.district?`<span class="gp-chip n">District : ${E(c.district)}</span>`:''}</div><h3>${E(c.nom)}</h3>
  <dl>${row('Adresse',E([c.adresse,c.ville,c.pays].filter(Boolean).join(', ')))}${row('Téléphone',c.tel?`<a href="tel:${E(c.tel.replace(/[^\d+]/g,''))}">${E(c.tel)}</a>`:'')}${row('E-mail',c.email?`<a href="mailto:${E(c.email)}">${E(c.email)}</a>`:'')}${row('Culte',E(c.culte))}${row('Langues',E(c.langues))}</dl>
  ${!c.adresse&&!c.tel&&!c.email&&!c.culte?'<p class="gp-na">Coordonnées non encore renseignées par l’église.</p>':''}<div class="gp-cact"><button class="gp-btn gp-btn-navy gp-btn-sm" type="button" data-fiche="${E(c.nom)}">Fiche détaillée</button><button class="gp-link" type="button" data-church="${E(c.nom)}">Page de l’église</button></div></article>`).join('')}</div>`:empty('Aucune église ne correspond à ces critères.','Modifiez la fédération, l’union, le district ou le nom recherché.'))
 :empty('Aucune église n’est encore publiée.','La liste provient des églises enregistrées dans GEGISS. Elle s’affichera ici dès que les responsables auront publié les informations du portail.')}</div></section>`}

function pageLegal(k){const s=S(),cr=Object.values(PHOTOS).filter(p=>!p.own).map(p=>`<li>${E(p.alt)} — photo de <a href="${E(p.url)}" target="_blank" rel="noopener">${E(p.by)}</a> (Pexels)</li>`).join('');
 if(k==='confidentialite')return pageHead('Informations','Politique de confidentialité','')+`<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap gp-prose">${s.confidentialite?`<p style="white-space:pre-line">${E(s.confidentialite)}</p>`:`
  <h2>Données recueillies</h2><p>Ce site ne dépose aucun cookie publicitaire et n’utilise aucun outil de suivi. Les seules données recueillies sont celles que vous saisissez vous-même : demande de prière (avec ou sans nom), connexion membre ou responsable.</p>
  <h2>Demandes de prière</h2><p>Une demande de prière n’est jamais affichée publiquement. Une demande marquée « confidentielle » n’est accessible qu’au pasteur et à l’administrateur de l’église. Une demande anonyme est enregistrée sans nom ni coordonnées.</p>
  <h2>Connexion</h2><p>La connexion utilise les comptes déjà enregistrés dans GEGISS. Les mots de passe ne sont jamais affichés ni transmis en clair ; ils sont conservés sous forme chiffrée (empreinte). Les tentatives répétées sont bloquées temporairement.</p>
  <h2>Vos droits</h2><p>Pour consulter, corriger ou supprimer vos informations, contactez l’église${s.email?` à l’adresse <a href="mailto:${E(s.email)}">${E(s.email)}</a>`:''}.</p>`}</div></section>`;
 return pageHead('Informations','Mentions légales','')+`<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap gp-prose">${s.mentions?`<p style="white-space:pre-line">${E(s.mentions)}</p>`:`<h2>Éditeur du site</h2><p>${E(s.nom)}${s.adresse?' — '+E(s.adresse):''}.</p><p>Contact : ${[s.tel&&E(s.tel),s.email&&`<a href="mailto:${E(s.email)}">${E(s.email)}</a>`].filter(Boolean).join(' · ')||'à renseigner dans les paramètres du portail.'}</p>`}
  <h2>Application</h2><p>Site et application de gestion GEGISS — Gestion et Administration de l’Église, version ${VERSION}.</p>
  <h2 id="credits">Crédits photographiques</h2><p>Photos authentiques issues de Pexels, utilisées selon la <a href="https://www.pexels.com/license/" target="_blank" rel="noopener">licence Pexels</a> (utilisation libre, attribution non obligatoire mais faite ici par respect pour les auteurs).</p><ul>${cr}</ul><p>Les photographies des départements (Jeunesse adventiste, MIFEM), des administrateurs, de la chorale, du camp, du Sabbat, du verset de confiance, de la prière, de la Bible et de l’église au coucher du soleil ont été fournies par GEGISS. Certaines portent la mention de leurs auteurs (HopeChannel, Omkson Studio).</p></div></section>`}

/* ---------------- rubriques, actualités ---------------- */
const RCX={blog:[['tem1','center 35%'],['tem2','center 40%'],['tem3','center 30%']],vieCommunion:[['vc1','center 30%'],['vc2','center 25%'],['vc3','center 30%'],['vieCommunion','center']]};
function rubCard(c,i){const [h,t,ph,d]=c;const soon=h==='soon';
 const pos=(Object.values(RUB).flatMap(r=>r.imgs).find(i=>i[0]===ph)||[])[2];const inner=`<span class="gp-rcm">${RCX[ph]?multi(RCX[ph],'(max-width:760px) 100vw, 33vw'):picture(ph,'',false,'(max-width:760px) 100vw, 33vw').replace('<img ',pos?`<img style="object-position:${E(pos)}" `:'<img ')}</span><span class="gp-rcb"><b>${E(t)}</b><small>${E(d)}</small>${soon?'<span class="gp-soonb">Bientôt disponible</span>':`<span class="gp-rca">Découvrir ${IC.arrow}</span>`}</span>`;
 return soon?`<button type="button" class="gp-rcard is-soon" data-soon="${E(t)}" data-rv="${(i%3)+1}">${inner}</button>`:`<a class="gp-rcard" href="${h}" data-rv="${(i%3)+1}">${inner}</a>`}
function newsHref(x){return x._k==='b'?'#/blog/'+encodeURIComponent(x.id):'#/actualites/'+encodeURIComponent(x.id)}
function newsDate(x){return String(x.pubAt||x.date||'').slice(0,10)}
function newsPrev(x){const t=String(x.resume||x.contenu||'').replace(/\s+/g,' ').trim();return t.length>190?t.slice(0,187).replace(/\s+\S*$/,'')+'…':t}
function newsCard(x,i){return `<article class="gp-card gp-news" data-rv="${(i%3)+1}"><a class="gp-media" href="${newsHref(x)}" tabindex="-1" aria-hidden="true">${itemImg(x,'culte')}<span class="gp-tag">${E(x.org?((x.orgType?x.orgType+' · ':'')+x.org):'Actualité')}</span></a>
 <div class="gp-cb"><div class="gp-meta">${newsDate(x)?`<span>${IC.cal}Publié le ${E(fdate(newsDate(x)))}</span>`:''}</div><h3>${E(x.titre)}</h3><p>${E(newsPrev(x))}</p><a class="gp-link" href="${newsHref(x)}">Lire l’actualité ${IC.arrow}</a></div></article>`}
function pageNews(id){const L=newsList();
 if(id){const x=L.find(a=>a.id===id&&a._k==='n');if(!x)return pageHead('Actualité','Actualité introuvable','Cette actualité n’existe pas ou n’est plus publiée.')+`<section class="gp-sec"><div class="gp-wrap"><a class="gp-btn gp-btn-navy" href="#/actualites">Toutes les actualités</a></div></section>`;
  return `<section class="gp-ph"><div class="gp-wrap"><div class="gp-crumb"><a href="#/">Accueil</a> · <a href="#/actualites">Actualités</a></div><span class="gp-kick">${E(x.org?((x.orgType?x.orgType+' · ':'')+x.org):'Actualité officielle')}</span><h1>${E(x.titre)}</h1><p>${newsDate(x)?'Publié le '+E(fdate(newsDate(x),1)):''}</p></div></section>
  <section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap"><article class="gp-article"><div class="gp-media">${itemImg(x,'culte','(max-width:800px) 100vw, 760px')}</div><div class="gp-body">${E(x.contenu||'')}</div>${x.lien&&/^https?:\/\//i.test(x.lien)?`<p style="margin-top:18px"><a class="gp-btn gp-btn-gold" href="${E(x.lien)}" target="_blank" rel="noopener noreferrer">Lien officiel ↗</a></p>`:''}<p style="margin-top:36px"><a class="gp-btn gp-btn-line" href="#/actualites">← Toutes les actualités</a></p></article></div></section>`}
 return pageHead('Actualité','Actualités','Les communications officielles de GEGISS, publiées par l’administration. Les plus récentes apparaissent en premier.')+
 `<section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap">${L.length?`<div class="gp-grid3">${L.map(newsCard).join('')}</div>`:empty('Aucune actualité publiée pour le moment.','Dès qu’un administrateur publie une actualité, elle apparaît ici automatiquement.')}</div></section>`}
const rubImgs=key=>{const base=RUB[key].imgs.concat(visExtras('rub:'+key).map(e=>[e.key,'','center']));const on=base.filter(i=>visOn(i[0]));return visOrder('rub:'+key,on.map(i=>i[0])).map(k=>{const i=on.find(x=>x[0]===k),v=visSlot(k);return v&&v.titre?[i[0],v.titre,i[2]]:i})};
function rubCar(key){const R=Object.assign({},RUB[key],{imgs:rubImgs(key)});if(!R.imgs.length)return '';
 return `<div class="gp-rc" data-rc aria-roledescription="carrousel" aria-label="Images — ${E(R.t)}">${R.imgs.map(([p,c,pos],i)=>`<figure class="gp-rcs${i?'':' on'}" ${i?'aria-hidden="true"':''}>${picture(p,'',i===0,'(max-width:900px) 100vw, 560px').replace('<img ',`<img style="object-position:${E(pos||'center')}" `)}<figcaption>${E(c)}</figcaption></figure>`).join('')}
 <div class="gp-rcd" role="group" aria-label="Choisir une image">${R.imgs.map((x,i)=>`<button type="button" data-rcgo="${i}" aria-label="Image ${i+1} sur ${R.imgs.length}" ${i?'':'aria-current="true"'}><i></i></button>`).join('')}</div></div>`}
function pageRub(key){const R=RUB[key],L=blogList().filter(x=>x.cat===R.cat);
 return `<section class="gp-rub"><div class="gp-wrap gp-rubg"><div class="gp-rubt"><div class="gp-crumb"><a href="#/">Accueil</a> · <a href="#/blog">Blog</a> · ${E(R.t)}</div><span class="gp-kick">Rubrique</span><h1>${E(R.t)}</h1><p>${E(R.p)}</p><blockquote>« ${E(R.v)} »<cite>${E(R.ref)}</cite></blockquote>
  ${key==='enseignement'?`<p class="gp-rubx"><button class="gp-btn gp-btn-gold" type="button" data-act="ensapp">Écouter les enseignements des églises ${IC.arrow}</button></p>`:''}</div>${rubCar(key)}</div></section>${key==='meditation'?verseCard():''}
 <section class="gp-sec" id="gpMain" tabindex="-1"><div class="gp-wrap">${sh(R.t,key==='enseignement'?'Études et enseignements publiés':'Articles publiés','')}
 ${L.length?`<div class="gp-grid3">${L.map(blogCard).join('')}</div>`:empty(R.empty[0],R.empty[1])}
 <p style="margin-top:32px"><a class="gp-btn gp-btn-line" href="#/blog">← Toutes les rubriques</a></p></div></section>`}
function soon(name){modal(`<div class="gp-soon"><span class="gp-soonic" aria-hidden="true">${IC.clock}</span><h2 id="gpDlgT">${E(name||'Bientôt disponible')}</h2><p class="gp-sub" data-soonmsg>${E(SOON_MSG)}</p><div class="gp-act"><button class="gp-btn gp-btn-navy" type="button" data-x>J’ai compris</button></div></div>`,{cls:'gp-dlg-s'})}
/* carrousels des rubriques : une image à la fois, toutes les 5 s, en boucle */
let RCS=[];
function startRC(root){stopRC();root.querySelectorAll('[data-rc]').forEach(el=>{const sl=[...el.querySelectorAll('.gp-rcs')],dots=[...el.querySelectorAll('[data-rcgo]')];if(sl.length<2)return;
 const c={i:0,hover:false,t:null,el};
 c.go=n=>{n=(n+sl.length)%sl.length;sl[c.i].classList.remove('on');sl[c.i].setAttribute('aria-hidden','true');dots[c.i].removeAttribute('aria-current');c.i=n;sl[n].classList.add('on');sl[n].removeAttribute('aria-hidden');void dots[n].offsetWidth;dots[n].setAttribute('aria-current','true');el.dataset.idx=n;c.sync()};
 c.sync=()=>{clearTimeout(c.t);const p=c.hover||document.hidden;el.classList.toggle('paused',p);if(!p)c.t=setTimeout(()=>c.go(c.i+1),5000)};
 el.addEventListener('mouseenter',()=>{c.hover=true;c.sync()});el.addEventListener('mouseleave',()=>{c.hover=false;c.sync()});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-rcgo]');if(b)c.go(+b.dataset.rcgo)});
 let x0=null;el.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});el.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>45)c.go(c.i+(dx<0?1:-1));x0=null},{passive:true});
 sl.slice(1).forEach(s=>{const im=s.querySelector('img');if(im)setTimeout(()=>{im.loading='eager'},1500)});
 el.dataset.idx=0;RCS.push(c);c.sync()})}
function stopRC(){RCS.forEach(c=>clearTimeout(c.t));RCS=[]}
document.addEventListener('visibilitychange',()=>RCS.forEach(c=>c.sync()));
/* actualisation automatique après une publication (autre onglet, application ou serveur) */
function sigNews(){return newsList().map(x=>x.id+':'+(x.u||'')).join('|')}
function softRender(force){const pg=route().page;if(!G('gp')||ME()||document.querySelector('#gpLayer .gp-ov'))return;if(!force&&!['','actualites','blog','meditation','enseignement','vie-chretienne'].includes(pg))return;if(pg==='priere'||pg==='eglises')return;
 const before=softRender.sig;const now=sigNews();softRender.sig=now;const y=window.scrollY;render();window.scrollTo(0,y);if(before!=null&&before!==now&&now.length>=String(before).length)toast('Une nouvelle actualité vient d’être publiée.')}
function pullLocal(){if(!SITE)return;try{const j=JSON.parse(lsg('gg_portail_pub')||'null');if(j&&j.format==='gegiss-portail'&&(!REMOTE||String(j.generated||'')!==String(REMOTE.generated||''))){if(REMOTE&&REMOTE.generated&&j.generated&&String(j.generated)<String(REMOTE.generated))return;REMOTE=j;softRender()}}catch(e){}}
window.addEventListener('storage',e=>{safe(()=>{if(SITE){if(e.key==='gg_portail_pub')pullLocal();return}
 if(!G('gp')||ME())return;let k='';try{k=K}catch(_){k='adm_egl'}if(e.key===k){safe(()=>{typeof reload==='function'&&reload()});softRender()}})});
if(SITE){setInterval(pullLocal,20000);setInterval(()=>safe(loadRemote),60000)}

/* =====================================================================
   GÉOLOCALISATION — « Trouver une église » et première configuration
   - Position GPS demandée au navigateur (autorisation de l'utilisateur).
   - Recherche des églises dans un rayon de 10 à 20 km :
       * avec une clé Google Maps (GP_CFG.gmapsKey ou Paramètres du portail) :
         Google Places (Place.searchNearby + searchByText) et carte Google interactive ;
       * sans clé : lieux de culte chrétiens d'OpenStreetMap (Overpass) avec
         adresses complètes (Nominatim), affichés sur une carte Google intégrée.
   - Itinéraire : Google Maps (application sur téléphone, site sur ordinateur).
   - Les églises inscrites dans GEGISS sont signalées ; la présence d'un lieu
     sur la carte ne vaut jamais inscription dans GEGISS.
   ===================================================================== */
const GEO={st:'idle',pos:null,label:'',r:20,items:[],src:'',msg:'',sel:'',widened:0,gmErr:0,tok:0,scope:'all',fb:null};
/* V1.81 : rayon de recherche de 20 à 40 km (par défaut 20 km) ; seules les églises adventistes du 7e jour sont retenues */
/* V07/12-N — fiche de l'église sélectionnée (style « course » : appeler, adresse, commune, référence, minutes) */
const minTo=k=>{const route=k*1.35,m=Math.round(route/22*60);return Math.max(2,m)};
const fmin=m=>m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+' min';
function telClean(v){return String(v||'').replace(/[^\d+]/g,'')}
function geoDet(x){const c=x.geg?churches().find(z=>N(z.nom)===N(x.geg)):null;const tel=(c&&c.tel)||x.tel||'';
 return {tel,off:!!(c&&c.tel),commune:(c&&(c.commune||c.quartier))||x.commune||x.ville||'',adresse:(c&&c.adresse)||x.adresse||'',ref:(c&&(c.repere||c.reference))||x.repere||'',culte:(c&&c.culte)||'',pasteur:(c&&c.pasteur)||''}}
function geoSheet(){const x=GEO.items.find(i=>i.id===GEO.sel);if(!x)return GEO.items.length?'<p class="gp-sh0">Touchez une église dans la liste pour voir ses informations, l’appeler et lancer l’itinéraire.</p>':'';
 const d=geoDet(x),mn=minTo(x.dist),tl=telClean(d.tel);
 const row=(l,v)=>`<div class="gp-shr"><span>${l}</span><b>${v}</b></div>`;
 return `<div class="gp-sheet" role="region" aria-label="Informations sur ${E(x.nom)}"><h3>${E(x.nom)}</h3>
  <div class="gp-shk"><span class="gp-shm">≈ ${E(fmin(mn))}<small>en voiture (estimation)</small></span><span class="gp-shm">${E(fdist(x.dist).replace(/^à /,''))}<small>à vol d’oiseau</small></span></div>
  ${tl?`<a class="gp-btn gp-btn-gold gp-shcall" href="tel:${E(tl)}">📞 Appeler l’église · ${E(d.tel)}</a><p class="gp-shn">${d.off?'Numéro officiel enregistré par l’église dans GEGISS.':'Numéro issu de la carte publique (non vérifié par GEGISS).'}</p>`:`<p class="gp-shn gp-shw">Numéro de téléphone non renseigné pour cette église. Son responsable peut l’ajouter dans son profil GEGISS.</p>`}
  <div class="gp-shg">${row('Téléphone',tl?E(d.tel):'—')}${row('Adresse physique',d.adresse?E(d.adresse):'Non renseignée')}${row('Commune',d.commune?E(d.commune):'Non renseignée')}${row('Référence',d.ref?E(d.ref):'Non renseignée')}${d.culte?row('Culte',E(d.culte)):''}${d.pasteur?row('Pasteur',E(d.pasteur)):''}</div>
  <div class="gp-shb"><a class="gp-btn gp-btn-navy" href="${E(dirUrl(GEO.pos,x))}" target="_blank" rel="noopener">Itinéraire</a></div></div>`}
const RADII=[20,40,50],rlab=r=>r>0?r+' km':'Toute la zone';
const nextR=r=>{const i=RADII.indexOf(r);return i>=0&&i<RADII.length-1?RADII[i+1]:null};
const fdistS=k=>k<10?k.toFixed(1).replace('.',',')+' km':Math.round(k)+' km';
const gmKey=()=>String(CFG.gmapsKey||S().gmapsKey||'').trim();
let GM_BAD=0,GMP=null;
function hav(a,b,c,d){const t=x=>x*Math.PI/180,dl=t(c-a),dn=t(d-b),h=Math.sin(dl/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(dn/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))}
const fdist=k=>k<1?'à '+Math.max(10,Math.round(k*100)*10)+' m':'à '+(k<10?k.toFixed(1).replace('.',','):String(Math.round(k)))+' km';
const fin=v=>v!=null&&v!==''&&isFinite(+v);
async function fj(url,opt,ms){const c=window.AbortController?new AbortController():null;const t=setTimeout(()=>{try{c&&c.abort()}catch(e){}},ms||15000);
 try{const r=await fetch(url,Object.assign({signal:c?c.signal:undefined,credentials:'omit'},opt||{}));if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
function getPos(){return new Promise((ok,ko)=>{if(!('geolocation' in navigator))return ko({code:'nosupport'});if(window.isSecureContext===false)return ko({code:'insecure'});
 navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy}),e=>ko({code:e&&e.code}),{enableHighAccuracy:true,timeout:15000,maximumAge:120000})})}
const GEO_ERR={1:'Vous avez refusé l’accès à votre position. Autorisez la localisation dans les réglages de votre navigateur, ou saisissez votre quartier, votre commune ou votre ville ci-dessous.',
 2:'Votre position est introuvable pour le moment (GPS ou réseau indisponible). Réessayez, ou saisissez votre quartier ou votre ville.',
 3:'La localisation a pris trop de temps. Réessayez, ou saisissez votre quartier ou votre ville.',
 nosupport:'Votre navigateur ne permet pas la géolocalisation. Saisissez votre quartier, votre commune ou votre ville.',
 insecure:'La localisation GPS exige une connexion sécurisée (adresse en https://). Saisissez votre quartier ou votre ville.',
 net:'La liste automatique n’est pas disponible pour le moment (connexion Internet ou accès restreint dans cette application). La recherche Google Maps ci-dessous prend le relais.',
 offline:'Vous êtes hors connexion. La recherche sur la carte nécessite une connexion Internet.',
 noplace:'Nous n’avons pas pu situer ce lieu automatiquement. La recherche Google Maps ci-dessous prend le relais.'};
/* ---- Google Maps (si une clé est configurée) ---- */
function loadGM(key){if(window.google&&google.maps&&google.maps.importLibrary)return Promise.resolve(google.maps);if(GMP)return GMP;
 GMP=new Promise((ok,ko)=>{const cb='__gpGm'+NOW();window[cb]=()=>ok(google.maps);window.gm_authFailure=()=>{GM_BAD=1;ko(new Error('auth'))};
  const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(key)+'&v=weekly&language=fr&libraries=places&loading=async&callback='+cb;s.async=true;s.onerror=()=>ko(new Error('load'));document.head.appendChild(s);setTimeout(()=>ko(new Error('timeout')),15000)});
 GMP.catch(()=>{GMP=null});return GMP}
function gmComp(comp,type){const c=(comp||[]).find(x=>(x.types||[]).includes(type));return c?(c.longText||c.long_name||''):''}
async function gmNearby(lat,lng,r){const gm=await loadGM(gmKey());const lib=await gm.importLibrary('places'),Place=lib.Place;
 const fields=['id','displayName','formattedAddress','location','googleMapsURI','addressComponents'],center={lat,lng},rad=Math.min(50000,r*1000),out=new Map();
 const add=L=>(L||[]).forEach(p=>{if(!p||!p.location)return;out.set(p.id,{id:'g:'+p.id,placeId:p.id,nom:String(p.displayName||''),adresse:String(p.formattedAddress||''),lat:p.location.lat(),lng:p.location.lng(),url:p.googleMapsURI||'',
  ville:gmComp(p.addressComponents,'locality')||gmComp(p.addressComponents,'administrative_area_level_2'),pays:gmComp(p.addressComponents,'country')})});
 const rk=lib.SearchNearbyRankPreference&&lib.SearchNearbyRankPreference.DISTANCE;
 const res=await Promise.allSettled([Place.searchNearby(Object.assign({fields,locationRestriction:{center,radius:rad},includedPrimaryTypes:['church'],maxResultCount:20,language:'fr'},rk?{rankPreference:rk}:{})),
  Place.searchByText({textQuery:'église adventiste du septième jour',fields,locationBias:{center,radius:rad},maxResultCount:20,language:'fr'})]);
 res.forEach(x=>{if(x.status==='fulfilled')add(x.value&&x.value.places)});if(res.every(x=>x.status==='rejected'))throw res[0].reason;return [...out.values()]}
async function gmGeocode(q){const gm=await loadGM(gmKey());const lib=await gm.importLibrary('geocoding');const g=new lib.Geocoder();const r=await g.geocode({address:q,language:'fr'});const x=r&&r.results&&r.results[0];if(!x)return null;return {lat:x.geometry.location.lat(),lng:x.geometry.location.lng(),label:x.formatted_address}}
/* ---- OpenStreetMap (sans clé) ---- */
const OVP=['https://overpass-api.de/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
const NOM='https://nominatim.openstreetmap.org/';
function osmAddr(t){const st=t['addr:street']?((t['addr:housenumber']?t['addr:housenumber']+', ':'')+t['addr:street']):'';return [st,t['addr:quarter']||t['addr:suburb']||t['addr:neighbourhood'],t['addr:district'],t['addr:city'],t['addr:country']].filter(Boolean).join(', ')}
function nomAddr(o,nom){let d=String(o.display_name||'');const f=d.split(',')[0].trim();if(nom&&N(f)===N(nom))d=d.slice(d.indexOf(',')+1).trim();return d}
async function osmNearby(lat,lng,r){const ar=`(around:${Math.round(r*1000)},${lat.toFixed(6)},${lng.toFixed(6)})`,q=`[out:json][timeout:25];(nwr["amenity"="place_of_worship"]["denomination"~"advent|seventh",i]["name"]${ar};nwr["amenity"="place_of_worship"]["operator"~"advent|seventh",i]["name"]${ar};nwr["amenity"="place_of_worship"]["name"~"advent|sda|septi.me jour|7 ?(e|è|eme|ème)? ?jour",i]${ar};);out center tags 250;`;let j=null;
 for(const u of OVP){try{j=await fj(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}},22000);if(j&&Array.isArray(j.elements))break;j=null}catch(e){j=null}}
 let L;
 if(j)L=j.elements.map(e=>{const t=e.tags||{},la=e.lat!=null?e.lat:e.center&&e.center.lat,ln=e.lon!=null?e.lon:e.center&&e.center.lon;if(la==null||!t.name)return null;
   return {id:'o:'+e.type[0]+e.id,osm:e.type[0].toUpperCase()+e.id,nom:String(t.name),tel:String(t.phone||t['contact:phone']||t['contact:mobile']||''),repere:String(t['addr:place']||t.description||''),commune:String(t['addr:suburb']||t['addr:district']||''),adresse:osmAddr(t),lat:+la,lng:+ln,ville:t['addr:city']||'',pays:t['addr:country']||'',advTag:/advent|seventh/i.test([t.denomination,t.operator,t.brand,t['denomination:fr']].filter(Boolean).join(' '))?1:0}}).filter(Boolean);
 else L=await nomSearch(lat,lng,r);
 L.forEach(x=>x.dist=hav(lat,lng,x.lat,x.lng));L.sort((a,b)=>a.dist-b.dist);L=L.filter(x=>x.dist<=r+0.05).slice(0,60);
 const need=L.filter(x=>x.osm).slice(0,50);
 if(need.length)try{const R=await fj(NOM+'lookup?format=jsonv2&addressdetails=1&accept-language=fr&osm_ids='+need.map(x=>x.osm).join(','),{},15000);
  (R||[]).forEach(o=>{const k=String(o.osm_type||'')[0].toUpperCase()+o.osm_id,x=need.find(z=>z.osm===k);if(!x)return;const a=o.address||{};x.adresse=nomAddr(o,x.nom)||x.adresse;x.ville=x.ville||a.city||a.town||a.village||a.county||'';x.pays=x.pays||a.country||''})}catch(e){}
 return L}
async function nomSearch(lat,lng,r){const dy=r/111,dx=r/(111*Math.max(.2,Math.cos(lat*Math.PI/180))),vb=[lng-dx,lat+dy,lng+dx,lat-dy].map(v=>v.toFixed(5)).join(',');const out=new Map();let ok=0;
 for(const q of ['église adventiste','adventist church','église']){try{const R=await fj(NOM+'search?format=jsonv2&addressdetails=1&accept-language=fr&bounded=1&limit=40&viewbox='+vb+'&q='+encodeURIComponent(q),{},15000);ok=1;
  (R||[]).forEach(o=>{if(!o.name||o.type!=='place_of_worship')return;const a=o.address||{};out.set(o.osm_type+o.osm_id,{id:'o:'+String(o.osm_type)[0]+o.osm_id,nom:o.name,adresse:nomAddr(o,o.name),lat:+o.lat,lng:+o.lon,ville:a.city||a.town||a.village||'',pays:a.country||''})})}catch(e){}}
 if(!ok)throw new Error('net');return [...out.values()]}
async function nomGeocode(q){const R=await fj(NOM+'search?format=jsonv2&limit=1&accept-language=fr&q='+encodeURIComponent(q),{},15000);const o=R&&R[0];return o?{lat:+o.lat,lng:+o.lon,label:o.display_name}:null}
/* ---- correspondance avec les églises inscrites dans GEGISS ---- */
const STOPW=new Set(['eglise','eglises','adventiste','adventistes','du','de','des','la','le','les','l','d','et','septieme','7eme','7e','jour','sda','ead','seventh','day','adventist','church','communaute','paroisse','temple','chapelle','centre','assemblee']);
const CORE=s=>N(s).replace(/[^a-z0-9 ]/g,' ').split(' ').filter(w=>w&&!STOPW.has(w)).join(' ');
function nameMatch(a,b){const x=CORE(a),y=CORE(b);if(!x||!y)return N(a)===N(b)&&!!N(a);return x===y||(x.length>=5&&y.length>=5&&(x.includes(y)||y.includes(x)))}
function sameChurch(a,b,strict){if(a.placeId&&b.placeId&&a.placeId===b.placeId)return true;const g=fin(a.lat)&&fin(b.lat)&&fin(a.lng)&&fin(b.lng),d=g?hav(+a.lat,+a.lng,+b.lat,+b.lng):null;
 if(nameMatch(a.nom,b.nom))return d==null||d<3;if(!strict&&d!=null&&d<0.08)return true;return false}
function pendingDemands(){return safe(()=>(typeof dm==='function'?dm():[]).filter(d=>d&&d.eg&&d.eg.nom&&(d.st==='Code émis'||d.st==='Connecté')).map(d=>({nom:d.eg.nom,lat:d.eg.geo&&d.eg.geo.lat,lng:d.eg.geo&&d.eg.geo.lng,placeId:d.eg.geo&&d.eg.geo.placeId,pending:1})),[])}
function regList(withPending){const L=churches().map(c=>({nom:c.nom,lat:fin(c.lat)?+c.lat:null,lng:fin(c.lng)?+c.lng:null,placeId:c.placeId||'',approx:c.approx||'',adresse:[c.adresse,c.quartier,c.commune,c.ville,c.pays].filter(Boolean).join(', ')}));return withPending?L.concat(pendingDemands()):L}
function findDup(c,excl){const ex=excl?N(excl):'';return regList(true).find(x=>(!ex||N(x.nom)!==ex)&&sameChurch(x,c,false))||null}
/* ---- moteur commun ---- */
let SRVE=null;
function srvEglises(){if(SRVE&&Date.now()-SRVE.t<300000)return SRVE.p;
 const P={t:Date.now()};P.p=fj('api/eglises_publiques.php',{},12000).then(j=>{if(j&&Array.isArray(j.eglises)){window.__srvEglises=j.eglises}return true}).catch(()=>false);SRVE=P;return P.p}
async function nearby(pos,r,withPending,onlyReg){
 await Promise.race([srvEglises(),new Promise(ok=>setTimeout(ok,6000))]);
 try{await Promise.race([geocodeMissing(),new Promise(ok=>setTimeout(ok,10000))])}catch(e){}let L=null;GEO.gmErr=0;const rx=r>0?r:50,lim=r>0?r:Infinity;
 if(onlyReg){L=[];L.src='geg'}else{
  if(gmKey()&&!GM_BAD){try{L=await gmNearby(pos.lat,pos.lng,rx);L.src='google'}catch(e){GEO.gmErr=1;L=null}}
  if(!L){L=await osmNearby(pos.lat,pos.lng,rx);L.src='osm'}}
 const src=L.src;
 const reg=regList(withPending);L.forEach(x=>{x.dist=hav(pos.lat,pos.lng,x.lat,x.lng);const m=reg.find(c=>sameChurch(c,x,true));if(m){x.geg=m.nom;if(m.pending)x.pending=1}});
 reg.filter(c=>fin(c.lat)&&!c.pending).forEach(c=>{const d=hav(pos.lat,pos.lng,c.lat,c.lng);if(d>lim||L.some(x=>x.geg&&N(x.geg)===N(c.nom)))return;L.push({id:'e:'+N(c.nom),nom:c.nom,adresse:c.adresse,lat:c.lat,lng:c.lng,placeId:c.placeId,geg:c.nom,dist:d,approx:c.approx})});
 L.forEach(x=>{if(x.advTag||/advent|\bsda\b|\bead\b|7\s*(e|è|ème|eme)\s*jour|sept(i|iè|ie)me\s*jour/i.test(String(x.nom)))x.adv=1});
 /* V1.81 : uniquement les églises adventistes du 7e jour (inscrites dans GEGISS, ou reconnues comme adventistes par la carte) */
 L=L.filter(x=>(x.geg||x.adv)&&x.dist<=lim+0.05).sort((a,b)=>a.dist-b.dist);L.src=src;return L}
const dirUrl=(pos,x)=>'https://www.google.com/maps/dir/?api=1'+(pos?'&origin='+pos.lat.toFixed(6)+','+pos.lng.toFixed(6):'')+'&destination='+(+x.lat).toFixed(6)+','+(+x.lng).toFixed(6)+(x.placeId?'&destination_place_id='+encodeURIComponent(x.placeId):'')+'&travelmode=driving';
const embUrl=(pos,x,r)=>x?'https://maps.google.com/maps?q='+(+x.lat).toFixed(6)+','+(+x.lng).toFixed(6)+'&z=16&hl=fr&output=embed':'https://maps.google.com/maps?q='+encodeURIComponent('église')+'&ll='+pos.lat.toFixed(6)+','+pos.lng.toFixed(6)+'&z='+(r<=10?13:12)+'&hl=fr&output=embed';
const gmSearchUrl=pos=>'https://www.google.com/maps/search/'+encodeURIComponent('église adventiste du 7e jour')+'/@'+pos.lat.toFixed(6)+','+pos.lng.toFixed(6)+',13z';
const ADV_Q='église adventiste du 7e jour';
const fbEmb=fb=>fb.pos?'https://maps.google.com/maps?q='+encodeURIComponent(ADV_Q)+'&ll='+fb.pos.lat.toFixed(6)+','+fb.pos.lng.toFixed(6)+'&z=13&hl=fr&output=embed':'https://maps.google.com/maps?q='+encodeURIComponent(ADV_Q+', '+fb.q)+'&hl=fr&output=embed';
const fbLink=fb=>fb.pos?gmSearchUrl(fb.pos):'https://www.google.com/maps/search/'+encodeURIComponent(ADV_Q+', '+fb.q);
function geoFb(){const fb=GEO.fb;if(!fb)return '';
 return `<div class="gp-fb"><div class="gp-fbh"><b>Églises adventistes du 7e jour sur Google Maps</b><a class="gp-btn gp-btn-gold gp-btn-sm" href="${E(fbLink(fb))}" target="_blank" rel="noopener">${IC.pin} Ouvrir dans Google Maps</a></div><iframe title="Google Maps — églises adventistes du 7e jour" src="${E(fbEmb(fb))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe><p class="gp-fbn">Cette carte est fournie par Google Maps. Si elle ne s’affiche pas dans cette application, utilisez le bouton « Ouvrir dans Google Maps » ou ouvrez ce site dans Chrome.</p></div>`}

/* ---- page « Trouver une église » ---- */
function geoStatus(){const r=GEO.r,sc=GEO.scope==='geg'?' GEGISS':'',zone=r>0?'dans un rayon de '+r+' km':'dans toute la zone',
 ar=GEO.label&&GEO.label!=='votre position'?'autour de '+E(GEO.label):'autour de votre position';switch(GEO.st){
 case 'asking':return 'Autorisation de localisation demandée… Acceptez le partage de votre position dans la fenêtre du navigateur.';
 case 'searching':return 'Recherche des églises'+sc+' '+zone+(GEO.label&&GEO.label!=='votre position'?' autour de '+E(GEO.label):'')+'…';
 case 'done':{const n=GEO.items.length;return `<b>${n} église${n>1?'s':''}</b> trouvée${n>1?'s':''} ${zone} ${ar}, de la plus proche à la plus éloignée.`}
 case 'empty':{const nx=nextR(r),noGeo=GEO.scope==='geg'&&!regList().some(c=>fin(c.lat)&&fin(c.lng));
  return `Aucune église${sc} trouvée ${zone} ${ar}.${noGeo?' Aucune église enregistrée dans GEGISS n’a encore de position GPS : les administrateurs autorisés doivent compléter les coordonnées.':''} <span class="gp-gact">${nx!=null?`<button type="button" class="gp-link" data-act="geowiden">Élargir la recherche à ${E(rlab(nx).toLowerCase())}</button>`:''}${GEO.scope==='geg'?'<button type="button" class="gp-link" data-act="geoall">Afficher aussi les églises adventistes des cartes publiques</button>':''}<a class="gp-link" href="${E(gmSearchUrl(GEO.pos))}" target="_blank" rel="noopener">Ouvrir Google Maps</a></span>`}
 case 'error':return E(GEO.msg)+(GEO.pos&&!GEO.fb?` <a class="gp-link" href="${E(gmSearchUrl(GEO.pos))}" target="_blank" rel="noopener">Ouvrir Google Maps</a>`:'');
 default:return 'Appuyez sur « Me localiser » pour afficher les églises proches de vous.'}}
function geoList(){if(!GEO.items.length)return GEO.st==='searching'||GEO.st==='asking'?'<div class="gp-nsk"><i></i><i></i><i></i></div>':'';
 const lim=GEO.more?GEO.items.length:12,rest=GEO.items.length-lim;return `<ol class="gp-nl">${GEO.items.slice(0,lim).map((x,i)=>`<li class="gp-ni${GEO.sel===x.id?' on':''}" data-gid="${E(x.id)}"><span class="gp-nin">${i+1}</span><div class="gp-nib"><h3>${E(x.nom)}</h3><p>${x.adresse?E(x.adresse):'<span class="gp-na">Adresse non renseignée sur la carte</span>'}</p>
  <div class="gp-nim"><span class="gp-dist">${IC.pin}${E(fdist(x.dist))} · ≈ ${E(fmin(minTo(x.dist)))}</span>${x.geg?'<span class="gp-tag st-a">Inscrite dans GEGISS</span>':(x.adv?`<span class="gp-tag st-b">${x.advTag?'Adventiste du 7e jour (d’après la carte)':'Adventiste (d’après le nom)'}</span>`:'')}${x.approx?'<span class="gp-tag st-b" title="Position estimée à partir de l’adresse">Position estimée</span>':''}</div>
  ${(()=>{const d=geoDet(x),t=telClean(d.tel);return t?`<p class="gp-ntel"><a href="tel:${E(t)}">📞 ${E(d.tel)}</a></p>`:'<p class="gp-ntel gp-na">📞 Numéro non renseigné</p>'})()}<div class="gp-nia"><button class="gp-link" type="button" data-geosel="${E(x.id)}">Voir sur la carte</button><a class="gp-btn gp-btn-navy gp-btn-sm" href="${E(dirUrl(GEO.pos,x))}" target="_blank" rel="noopener">Itinéraire</a>${x.geg?`<button class="gp-link" type="button" data-fiche="${E(x.geg)}">Fiche détaillée</button>`:''}</div></div></li>`).join('')}</ol>${rest>0?`<button type="button" class="gp-nmore" data-act="geomore">Afficher les ${rest} autres églises</button>`:''}`}
function bearing(a,b,c,d){const t=x=>x*Math.PI/180;return Math.atan2((d-b)*Math.cos(t((a+c)/2)),(c-a))}
function radar(){const it=GEO.items.slice(0,40);if(!GEO.pos||!it.length)return '';
 const mx=GEO.r>0?GEO.r:Math.max(1,...it.map(x=>x.dist))*1.08,R=128,C=150;
 const rings=[1/3,2/3,1].map(f=>`<circle cx="${C}" cy="${C}" r="${(R*f).toFixed(1)}" class="gp-rd-r"/><text x="${C+4}" y="${(C-R*f+11).toFixed(1)}" class="gp-rd-t">${E(fdistS(mx*f))}</text>`).join('');
 const pts=it.map((x,i)=>{const th=bearing(GEO.pos.lat,GEO.pos.lng,+x.lat,+x.lng),d=Math.min(1,x.dist/mx)*R,px=C+d*Math.sin(th),py=C-d*Math.cos(th),on=GEO.sel===x.id;
  return `<g class="gp-rd-p${on?' on':''}" data-geosel="${E(x.id)}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><title>${E(x.nom)} — ${E(fdist(x.dist))}</title><circle r="${on?13:10}"/><text y="3.8">${i+1}</text></g>`}).join('');
 /* style « course » : onde de recherche + trajet animé de votre position jusqu'à l'église choisie */
 const sx=it.find(x=>x.id===GEO.sel);let route='';
 if(sx){const th=bearing(GEO.pos.lat,GEO.pos.lng,+sx.lat,+sx.lng),d=Math.min(1,sx.dist/mx)*R,ex=C+d*Math.sin(th),ey=C-d*Math.cos(th),mxp=(C+ex)/2+(ey-C)*.18,myp=(C+ey)/2-(ex-C)*.18,pth=`M${C} ${C} Q${mxp.toFixed(1)} ${myp.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  route=`<path d="${pth}" fill="none" stroke="#1d4e89" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 6" opacity=".85"/><circle r="6" fill="#c9a24a" stroke="#fff" stroke-width="2"><animateMotion dur="3.2s" repeatCount="indefinite" path="${pth}"/></circle>`}
 const sweep=`<circle cx="${C}" cy="${C}" r="8" fill="none" stroke="#1d4e89" stroke-width="2"><animate attributeName="r" from="8" to="${R}" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" from=".6" to="0" dur="2.6s" repeatCount="indefinite"/></circle><circle cx="${C}" cy="${C}" r="7" fill="#1d4e89" stroke="#fff" stroke-width="2.5"/>`;
 return `<svg class="gp-radar" viewBox="0 0 300 300" role="img" aria-label="Carte schématique : ${it.length} église${it.length>1?'s':''} autour de votre position, rayon ${E(rlab(GEO.r).toLowerCase())}">${rings}<line x1="${C}" y1="${C-R}" x2="${C}" y2="${C+R}" class="gp-rd-ax"/><line x1="${C-R}" y1="${C}" x2="${C+R}" y2="${C}" class="gp-rd-ax"/><text x="${C}" y="11" class="gp-rd-n">N</text><circle cx="${C}" cy="${C}" r="6" class="gp-rd-me"><title>Vous êtes ici</title></circle>${sweep}${route}${pts}</svg>`}
function geoMap(){if(!GEO.pos)return `<div class="gp-map0">${IC.pin}<b>La carte s’affiche ici</b><small>après votre localisation</small></div>`;
 if(GEO.src==='google'&&!GM_BAD)return '<div class="gp-gmap" id="gpGmap" role="region" aria-label="Carte Google Maps des églises"></div>';
 const x=GEO.items.find(i=>i.id===GEO.sel),rd=radar(),fr=(x||GEO.scope!=='geg')?`<iframe title="Carte Google Maps${x?' — '+E(x.nom):' des églises autour de vous'}" src="${E(embUrl(GEO.pos,x,GEO.r>0?GEO.r:20))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`:'';
 return (rd+fr)||`<div class="gp-map0">${IC.pin}<b>Aucune église à afficher</b><small>Élargissez le rayon de recherche</small></div>`}
function geoInner(){return `<div class="gp-nearh"><div><span class="gp-kick">Autour de moi</span><h2 id="gpNearT">Les églises près de vous</h2><p>GEGISS utilise votre position GPS pour afficher les églises adventistes enregistrées dans sa base, de la plus proche à la plus éloignée, avec la distance, la fiche détaillée et l’itinéraire. Votre position n’est pas enregistrée par GEGISS.</p></div>
 <div class="gp-nearc"><div><label for="gpGr">Rayon</label><select id="gpGr">${RADII.map(k=>`<option value="${k}" ${GEO.r===k?'selected':''}>${k?k+' km':'Toute la zone'}</option>`).join('')}</select></div><button class="gp-btn gp-btn-gold" type="button" data-act="geoloc" ${GEO.st==='asking'||GEO.st==='searching'?'disabled':''}>${IC.pin} ${GEO.pos&&GEO.label==='votre position'?'Actualiser ma position':'Me localiser'}</button></div></div>
 <form class="gp-nearq" id="gpGq" role="search"><label for="gpGqi">Ou cherchez autour d’un lieu</label><div><input id="gpGqi" type="search" maxlength="120" placeholder="Quartier, commune ou ville (ex. Matete, Kinshasa)" value="${E(GEO.q||'')}"><button class="gp-btn gp-btn-navy gp-btn-sm" type="submit">Rechercher</button></div></form>
 <label class="gp-check gp-gscope"><input type="checkbox" id="gpGall" ${GEO.scope==='geg'?'checked':''}><span><b>Afficher seulement les églises inscrites dans GEGISS</b><small>Décochée : GEGISS affiche aussi les églises adventistes du 7e jour proches issues de cartes publiques (OpenStreetMap / Google), dans un rayon de 20, 40 ou 50 km. Les autres confessions ne sont jamais affichées.</small></span></label>
 <p class="gp-gst ${E(GEO.st)}" id="gpGst" role="status" aria-live="polite">${geoStatus()}</p>${geoFb()}<div id="gpSheet">${geoSheet()}</div>
 <div class="gp-nearg"><div class="gp-nearl" id="gpGl">${geoList()}</div><div class="gp-map${GEO.pos&&!(GEO.src==='google'&&!GM_BAD)?' gp-map2':''}" id="gpMap">${geoMap()}</div></div>
 ${GEO.items.length||GEO.st==='empty'?`<p class="gp-attr">${GEO.src==='geg'?'Églises enregistrées dans GEGISS. Distances à vol d’oiseau, calculées à partir de votre position. Carte : Google Maps.':GEO.src==='google'?'Résultats et carte : Google Maps.':'Liste des lieux : © contributeurs OpenStreetMap (ODbL), adresses Nominatim · Carte : Google Maps.'}${GEO.gmErr?' La clé Google Maps a été refusée : la liste provient d’OpenStreetMap.':''}${GEO.src==='geg'?'':' Un lieu affiché sur la carte n’est pas forcément inscrit dans GEGISS.'}</p>`:''}`}
let GMAP=null;
function geoPaint(){const s=G('gpNear');if(!s)return;s.innerHTML='<div class="gp-wrap">'+geoInner()+'</div>';geoBind(s);geoMapInit()}
function geoBind(s){const f=s.querySelector('#gpGq');if(f)f.addEventListener('submit',e=>{e.preventDefault();geoQuery(s.querySelector('#gpGqi').value)});
 const r=s.querySelector('#gpGr');if(r)r.addEventListener('change',()=>{const v=parseInt(r.value,10);GEO.r=RADII.includes(v)?v:20;GEO.widened=0;if(GEO.pos)geoRun();else geoPaint()});
 const sc=s.querySelector('#gpGall');if(sc)sc.addEventListener('change',()=>{GEO.scope=sc.checked?'geg':'all';if(GEO.pos)geoRun();else geoPaint()})}
async function geoMapInit(){GMAP=null;const el=G('gpGmap');if(!el||!GEO.pos)return;try{const gm=await loadGM(gmKey());if(!G('gpGmap'))return;
 const m=new gm.Map(el,{center:GEO.pos,zoom:GEO.r<=10?13:12,mapTypeControl:false,streetViewControl:false,fullscreenControl:true,gestureHandling:'cooperative'});
 new gm.Marker({position:GEO.pos,map:m,title:'Vous êtes ici',zIndex:999,icon:{path:gm.SymbolPath.CIRCLE,scale:8,fillColor:'#1a73e8',fillOpacity:1,strokeColor:'#fff',strokeWeight:3}});
 const circ=new gm.Circle({map:m,center:GEO.pos,radius:GEO.r*1000,strokeColor:'#c8962e',strokeOpacity:.7,strokeWeight:1.5,fillColor:'#c8962e',fillOpacity:.05,clickable:false});
 const iw=new gm.InfoWindow();const mk={};
 GEO.items.forEach((x,i)=>{const k=new gm.Marker({position:{lat:+x.lat,lng:+x.lng},map:m,title:x.nom,label:{text:String(i+1),color:'#fff',fontSize:'11px',fontWeight:'700'}});mk[x.id]=k;
  k.addListener('click',()=>{geoSelect(x.id,1)})});
 m.fitBounds(circ.getBounds());GMAP={m,mk,iw};
 if(GEO.sel)geoSelect(GEO.sel,0,1)}catch(e){GM_BAD=1;geoPaint()}}
function geoSelect(id,fromMap,noScroll){GEO.sel=id;const x=GEO.items.find(i=>i.id===id);if(!x)return;
 document.querySelectorAll('#gpGl .gp-ni').forEach(li=>li.classList.toggle('on',li.dataset.gid===id));
 if(GMAP){GMAP.m.panTo({lat:+x.lat,lng:+x.lng});GMAP.m.setZoom(16);GMAP.iw.setContent(`<div style="font:14px/1.4 system-ui;max-width:240px"><b>${E(x.nom)}</b><br>${E(x.adresse||'')}<br><a href="${E(dirUrl(GEO.pos,x))}" target="_blank" rel="noopener">Itinéraire</a></div>`);GMAP.iw.open({map:GMAP.m,anchor:GMAP.mk[id]})}
 else{const mp=G('gpMap');if(mp)mp.innerHTML=geoMap()}
 const sh=G('gpSheet');if(sh){sh.innerHTML=geoSheet();if(!fromMap&&!noScroll)sh.scrollIntoView({block:'nearest',behavior:'smooth'})}
 if(fromMap){const li=document.querySelector(`#gpGl .gp-ni[data-gid="${CSS&&CSS.escape?CSS.escape(id):id}"]`);if(li)li.scrollIntoView({block:'nearest',behavior:'smooth'})}
 else if(!noScroll&&matchMedia('(max-width:900px)').matches){const mp=G('gpMap');if(mp)mp.scrollIntoView({block:'center',behavior:'smooth'})}}
async function geoLocate(){if(navigator.onLine===false){GEO.st='error';GEO.msg=GEO_ERR.offline;return geoPaint()}
 const tok=++GEO.tok;GEO.fb=null;GEO.st='asking';GEO.items=[];GEO.sel='';geoPaint();
 try{const p=await getPos();if(tok!==GEO.tok)return;GEO.pos=p;GEO.label='votre position';GEO.q=''}catch(e){if(tok!==GEO.tok)return;GEO.st='error';GEO.msg=GEO_ERR[e&&e.code]||GEO_ERR[2];return geoPaint()}
 return geoRun()}
async function geoQuery(q){q=String(q||'').trim();GEO.q=q;if(q.length<2){GEO.st='error';GEO.msg=GEO_ERR.noplace;return geoPaint()}if(navigator.onLine===false){GEO.st='error';GEO.msg=GEO_ERR.offline;return geoPaint()}
 const tok=++GEO.tok;GEO.fb=null;GEO.st='searching';GEO.label=q;GEO.items=[];GEO.sel='';geoPaint();
 let p=null;try{if(gmKey()&&!GM_BAD){try{p=await gmGeocode(q)}catch(e){p=null}}if(!p)p=await nomGeocode(q)}catch(e){if(tok!==GEO.tok)return;GEO.st='error';GEO.msg=GEO_ERR.net;GEO.fb={q};return geoPaint()}
 if(tok!==GEO.tok)return;if(!p){GEO.st='error';GEO.msg=GEO_ERR.noplace;GEO.fb={q};return geoPaint()}GEO.pos={lat:p.lat,lng:p.lng};return geoRun()}
async function geoRun(){const tok=++GEO.tok;GEO.fb=null;GEO.more=0;GEO.st='searching';GEO.items=[];GEO.sel='';GEO.widened=0;geoPaint();
 try{if(GEO.scope==='geg'){try{await geocodeMissing()}catch(e){}if(tok!==GEO.tok)return}else{geocodeMissing().catch(()=>{})}
  const L=await nearby(GEO.pos,GEO.r,false,GEO.scope==='geg');
  if(tok!==GEO.tok)return;GEO.items=L;GEO.src=L.src;GEO.st=L.length?'done':'empty';if(!L.length&&GEO.scope==='all')GEO.fb={pos:GEO.pos};if(L.length&&GEO.scope==='geg')GEO.sel=L[0].id}
 catch(e){if(tok!==GEO.tok)return;GEO.st='error';GEO.msg=GEO_ERR.net;GEO.fb={pos:GEO.pos}}geoPaint()}

/* ---- première configuration d'une église / ajout d'une fiche église (application) ---- */
let PEND=null;const SU2={pos:null,items:[],st:'idle',r:20,tok:0};
function suInner(mo){const busy=SU2.st==='asking'||SU2.st==='searching';
 const st={idle:'Lancez la recherche pour retrouver votre établissement sur la carte.',asking:'Autorisation de localisation demandée…',searching:'Recherche des églises autour de vous ('+SU2.r+' km)…',done:SU2.items.length+' établissement(s) trouvé(s). Sélectionnez votre église, ou créez une nouvelle fiche.',empty:'Aucun établissement trouvé dans la zone. Vous pouvez créer une nouvelle fiche.',error:E(SU2.msg||'')}[SU2.st]||'';
 return `<div class="gp-gsuh"><b>📍 Retrouver votre église sur Google Maps</b><small>GEGISS recherche les établissements autour de vous et vérifie s’ils sont déjà inscrits, pour éviter les doublons.</small></div>
 <div class="gp-gsur"><button type="button" class="pri" data-su="loc" ${busy?'disabled':''}>Rechercher autour de moi</button><select data-su="r" aria-label="Rayon de recherche">${[10,15,20].map(k=>`<option value="${k}" ${SU2.r===k?'selected':''}>${k} km</option>`).join('')}</select></div>
 <div class="gp-gsur"><input data-su="q" placeholder="Ou un lieu : quartier, commune, ville" maxlength="120" aria-label="Lieu de recherche"><button type="button" data-su="go" ${busy?'disabled':''}>Chercher</button></div>
 <p class="gp-gsus ${E(SU2.st)}" role="status" aria-live="polite">${st}</p>
 ${SU2.items.length?`<ul class="gp-gsul">${SU2.items.slice(0,25).map(x=>`<li class="${PEND&&PEND.id===x.id?'on':''}"><div><b>${E(x.nom)}</b><small>${E(x.adresse||'Adresse non renseignée')} · ${E(fdist(x.dist))}</small>${x.geg?`<em>${x.pending?'Demande d’inscription déjà en cours':'Déjà inscrite dans GEGISS'} : « ${E(x.geg)} »</em>`:''}</div>${x.geg?'<button type="button" disabled>Déjà inscrite</button>':`<button type="button" class="pri" data-su="pick" data-id="${E(x.id)}">${PEND&&PEND.id===x.id?'✓ Sélectionnée':'C’est mon église'}</button>`}</li>`).join('')}</ul>`:''}
 <div class="gp-gsuf"><button type="button" data-su="new">Mon église n’apparaît pas : créer une nouvelle fiche</button>${PEND?`<span>${PEND.manual?'Nouvelle fiche : renseignez les informations ci-dessous.':'Établissement sélectionné : <b>'+E(PEND.nom)+'</b> (modifiable ci-dessous)'}</span>`:''}</div>
 ${mo==='new'?'<p class="gp-gsun">Une église déjà inscrite (ou en cours d’inscription) ne peut pas être créée une seconde fois. Chaque demande reste soumise à la validation de l’administrateur GEGISS.</p>':''}`}
function suPaint(box,mo){box.innerHTML=suInner(mo)}
async function suRun(box,mo,pos){const tok=++SU2.tok;SU2.pos=pos;SU2.st='searching';SU2.items=[];suPaint(box,mo);
 try{const L=await nearby(pos,SU2.r,true);if(tok!==SU2.tok)return;SU2.items=L;SU2.st=L.length?'done':'empty'}catch(e){if(tok!==SU2.tok)return;SU2.st='error';SU2.msg=GEO_ERR.net}if(document.contains(box))suPaint(box,mo)}
async function suLoc(box,mo){if(navigator.onLine===false){SU2.st='error';SU2.msg=GEO_ERR.offline;return suPaint(box,mo)}SU2.st='asking';suPaint(box,mo);
 try{const p=await getPos();return suRun(box,mo,p)}catch(e){SU2.st='error';SU2.msg=GEO_ERR[e&&e.code]||GEO_ERR[2];suPaint(box,mo)}}
function suFill(x){const set=(k,v)=>{const el=G('f_'+k);if(el&&v!=null&&String(v).trim()){el.value=String(v).trim();el.dispatchEvent(new Event('input',{bubbles:true}))}};set('nom',x.nom);set('adresse',x.adresse);set('ville',x.ville);set('pays',x.pays)}
function setupMount(mo,auto){const card=document.querySelector('#root .login .card, #root main .card');if(!card||card.querySelector('.gp-gsu'))return;
 PEND=null;SU2.items=[];SU2.st='idle';SU2.pos=null;
 const box=document.createElement('div');box.className='gp-gsu';const after=card.querySelector('p.mut')||card.querySelector('h3,h2');(after?after.insertAdjacentElement('afterend',box):card.insertBefore(box,card.firstChild));suPaint(box,mo);
 if(mo==='new'){const le=G('le');if(le&&!G('gpAtt'))le.insertAdjacentHTML('beforebegin','<label class="ck gp-att"><input type="checkbox" id="gpAtt"> Je certifie être pasteur ou responsable habilité(e) de cette église. Une fausse déclaration entraîne le refus et le blocage de la demande.</label>')}
 box.addEventListener('click',e=>{const b=e.target.closest('[data-su]');if(!b||b.tagName==='SELECT'||b.tagName==='INPUT')return;const a=b.dataset.su;
  if(a==='loc')return suLoc(box,mo);
  if(a==='go'){const q=box.querySelector('[data-su="q"]').value.trim();if(q.length<2){SU2.st='error';SU2.msg=GEO_ERR.noplace;return suPaint(box,mo)}SU2.st='searching';suPaint(box,mo);
   (async()=>{let p=null;try{if(gmKey()&&!GM_BAD){try{p=await gmGeocode(q)}catch(_){p=null}}if(!p)p=await nomGeocode(q)}catch(_){p=null;SU2.msg=GEO_ERR.net}if(!p){SU2.st='error';SU2.msg=SU2.msg||GEO_ERR.noplace;return suPaint(box,mo)}suRun(box,mo,{lat:p.lat,lng:p.lng})})();return}
  if(a==='pick'){const x=SU2.items.find(i=>i.id===b.dataset.id);if(!x||x.geg)return;PEND={id:x.id,nom:x.nom,adresse:x.adresse||'',lat:+x.lat,lng:+x.lng,placeId:x.placeId||'',src:x.placeId?'google':'osm',at:new Date().toISOString()};suFill(x);suPaint(box,mo);const n=G('f_nom');if(n)n.focus();return}
  if(a==='new'){PEND={manual:1,lat:SU2.pos?SU2.pos.lat:null,lng:SU2.pos?SU2.pos.lng:null,src:'position',at:new Date().toISOString()};suPaint(box,mo);const n=G('f_nom');if(n){n.focus();n.select&&n.select()}}});
 box.addEventListener('change',e=>{if(e.target.dataset.su==='r'){SU2.r=+e.target.value||10;if(SU2.pos)suRun(box,mo,SU2.pos)}});
 box.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.su==='q'){e.preventDefault();const g=box.querySelector('[data-su="go"]');if(g)g.click()}});
 if(auto)setTimeout(()=>{if(document.contains(box))suLoc(box,mo)},300)}
const geoOf=()=>PEND&&fin(PEND.lat)?{lat:+PEND.lat,lng:+PEND.lng,placeId:PEND.placeId||'',src:PEND.manual?'position déclarée':PEND.src,adresse:PEND.adresse||'',at:PEND.at}:null;
const dupCand=nom=>Object.assign({nom},PEND&&!PEND.manual?{lat:PEND.lat,lng:PEND.lng,placeId:PEND.placeId}:{});
function attachGeo(nom,g,id){if(!g)return;const d=DB();if(!d)return;const x=(d.eglises||[]).find(z=>id?z.id===id:z.nom===nom);if(x){x.lat=g.lat;x.lng=g.lng;if(g.placeId)x.placeId=g.placeId;x.geoSrc=g.src;if(g.adresse)x.adresseCarte=g.adresse}
 if(d.eg&&d.eg.nom===nom){d.eg.lat=g.lat;d.eg.lng=g.lng;if(g.placeId)d.eg.placeId=g.placeId}}
safe(()=>{const o=window.egUI;if(typeof o!=='function'||o.__gp)return;const w=function(mo){const r=o.apply(this,arguments);safe(()=>setupMount(mo,mo==='new'||!(DB()&&DB().eg&&DB().eg.nom)));return r};w.__gp=1;window.egUI=w});
safe(()=>{const o=window.svEg;if(typeof o!=='function'||o.__gp)return;const w=function(mo){const nom=String((G('f_nom')||{}).value||'').trim(),le=G('le');
  if(mo==='new'&&nom){const at=G('gpAtt');if(at&&!at.checked){if(le)le.textContent='Cochez la case de certification : seul un responsable habilité peut inscrire une église.';return}
   const dup=findDup(dupCand(nom),null);if(dup){if(le)le.textContent=(dup.pending?'Une demande d’inscription est déjà en cours pour cette église (« '+dup.nom+' »).':'Cette église semble déjà inscrite dans GEGISS (« '+dup.nom+' »).')+' Pour éviter les doublons et les usurpations, la création est bloquée. Demandez un accès à l’administrateur de cette église ou à l’administrateur GEGISS.';LOG('Configuration : création d’église bloquée (doublon avec « '+dup.nom+' »)',nom,'Première connexion');return}}
  if(mo==='adm'&&nom){const cur=safe(()=>DB().eg.nom,'');const dup=findDup(dupCand(nom),cur);if(dup&&N(nom)!==N(cur)&&!confirm('Une église correspondante existe déjà dans GEGISS : « '+dup.nom+' ».\nEnregistrer quand même ce profil ?'))return}
  const g=geoOf(),before=new Set(safe(()=>dm().map(d=>d.id),[]));const r=o.apply(this,arguments);
  safe(()=>{if(mo==='new'){const l=dm(),d=l.find(x=>!before.has(x.id));if(d){if(g)d.eg.geo=g;d.verif=PEND&&!PEND.manual?'Établissement sélectionné sur la carte':'Nouvelle fiche (aucune correspondance sur la carte)';sdm(l);LOG('Demande d’inscription de l’église « '+d.eg.nom+' » — '+d.verif+' — en attente de validation par l’administrateur',d.cn||'—','Première connexion')}}
   else if(mo==='adm'&&g){attachGeo(nom,g);save()}PEND=null});return r};w.__gp=1;window.svEg=w});
safe(()=>{const o=window.registerEglise;if(typeof o!=='function'||o.__gp)return;const w=function(e){const r=o.apply(this,arguments);safe(()=>{if(e&&e.geo&&fin(e.geo.lat))attachGeo(e.nom,e.geo)});return r};w.__gp=1;window.registerEglise=w});
safe(()=>{const o=window.frmEg2;if(typeof o!=='function'||o.__gp)return;const w=function(id){const r=o.apply(this,arguments);safe(()=>setupMount(id?'edit':'add',!id));return r};w.__gp=1;window.frmEg2=w});
safe(()=>{const o=window.svEgl;if(typeof o!=='function'||o.__gp)return;const w=function(id){const nom=String((G('f_nom')||{}).value||'').trim();
  if(nom){const ex=id?safe(()=>DB().eglises.find(x=>x.id===id).nom,''):'';const dup=findDup(dupCand(nom),ex||null);
   if(dup&&!(ex&&N(dup.nom)===N(ex))&&!confirm('Une église correspondante existe déjà dans GEGISS : « '+dup.nom+' ».'+(id?'':'\nPour éviter un doublon, ouvrez plutôt sa fiche.')+'\nEnregistrer quand même ?'))return}
  const g=geoOf();const r=o.apply(this,arguments);safe(()=>{if(g){attachGeo(nom,g,id||null);save()}PEND=null});return r};w.__gp=1;window.svEgl=w});

/* ---------------- rendu ---------------- */
let CAR=null;
function render(){if(ME())return;if(APPO){closeModal();const b=G('gpBar');if(b)b.remove();return goSite()}const r=route();const root=G('root');if(!root)return;stopCar();
 let main='';const pg=ROUTES.hasOwnProperty(r.page)?r.page:'';
 if(pg!==r.page&&r.page){try{history.replaceState(null,'',location.pathname+location.search+'#/')}catch(e){}}
 switch(pg){case 'blog':main=pageBlog(r.id);break;case 'evenements':main=pageEvents();break;case 'priere':main=pagePriere();break;case 'eglises':main=pageEglises();break;case 'encouragements':main=pageHome();setTimeout(()=>soon('Encouragement'),60);try{history.replaceState(null,'',location.pathname+location.search+'#/')}catch(e){}break;case 'actualites':main=pageNews(r.id);break;case 'meditation':case 'enseignement':case 'vie-chretienne':main=pageRub(pg);break;case 'cultes':main=pageCultes();break;case 'departements':main=pageDepartements(r.id);break;case 'piliers':main=pagePiliers(r.id);break;case 'actions':main=pageActions();break;case 'mentions':case 'confidentialite':main=pageLegal(pg);break;default:main=pageHome()}
 const bar=G('gpBar');if(bar)bar.remove();
 stopRC();root.innerHTML=`<div id="gp">${header(pg)}${ticker()}<div role="main" class="gp-main">${main}</div>${footer()}</div>`;
 document.title=(pg?ROUTES[pg]+' — ':'')+'GEGISS – Église | Gouvernance, contrôle, transparence et modernisation';
 bind(pg);if(softRender.sig==null)softRender.sig=sigNews()}
function bind(pg){const gp=G('gp');if(!gp)return;
 gp.querySelectorAll('img[data-gpimg]').forEach(im=>{const kill=()=>{const p=im.parentElement;im.remove();if(p)p.classList.add('gp-noimg')};if(im.complete&&im.naturalWidth===0&&im.currentSrc)kill();im.addEventListener('error',kill,{once:true})});
 const hd=G('gpHd');const onS=()=>{if(hd)hd.classList.toggle('sc',scrollY>8)};onS();window.removeEventListener('scroll',bind.s||(()=>{}));bind.s=onS;window.addEventListener('scroll',onS,{passive:true});
 gp.addEventListener('click',onClick);tickBind(gp);
 gp.querySelectorAll('[data-scroll]').forEach(a=>a.addEventListener('click',e=>{const t=document.querySelector(a.getAttribute('href'));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}));
 const sk=gp.querySelector('[data-skip]');if(sk)sk.addEventListener('click',e=>{e.preventDefault();const m=G('gpMain');if(m)m.focus()});
 reveal(gp);if(pg===''){startCar();startVals()}startRC(gp);
 if(pg==='piliers'){const id=route().id,t=id&&G('gpPil_'+id);if(t)setTimeout(()=>t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}),160)}
 if(pg==='departements'){const id=route().id,t=id&&G('gpDep_'+id);if(t)setTimeout(()=>t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}),160)}
 if(pg==='eglises'){geoPaint();if(!GEO.auto&&GEO.st==='idle'){GEO.auto=1;setTimeout(()=>{if(G('gpNear')&&GEO.st==='idle')geoLocate()},400)}}
 if(pg==='priere')bindPrayer();
 if(pg==='eglises'){const up=()=>{pageEglises.f={fed:(G('gpFf')||{}).value||'',uni:(G('gpFu')||{}).value||'',dis:(G('gpFd')||{}).value||'',q:(G('gpFq')||{}).value||''};const pos=G('gpFq')&&document.activeElement===G('gpFq');render();window.scrollTo(0,0);const m=G('gpMain');if(m)m.scrollIntoView();if(pos){const q=G('gpFq');q.focus();q.setSelectionRange(q.value.length,q.value.length)}};
  ['gpFf','gpFu','gpFd'].forEach(i=>{const s=G(i);if(s)s.addEventListener('change',up)});const q=G('gpFq');if(q)q.addEventListener('input',deb(up,350))}
 if(pg==='blog'){const q=G('gpBq');if(q)q.addEventListener('input',deb(()=>{pageBlog.q=q.value;render();const m=G('gpMain');if(m)m.scrollIntoView();const n=G('gpBq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},350))}}
function tickBind(gp){const tk=gp.querySelector('#gpTick');if(!tk)return;const b=tk.querySelector('.gp-tickp');
 if(b)b.addEventListener('click',e=>{e.stopPropagation();const on=tk.classList.toggle('stop');b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',on?'Reprendre le défilement de la bande':'Mettre en pause la bande défilante');b.innerHTML=on?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg>'});
 if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(x=>tk.classList.toggle('off',!x.isIntersecting)));io.observe(tk)}}
function deb(f,ms){let t;return function(){clearTimeout(t);t=setTimeout(f,ms)}}
function reveal(root){const els=root.querySelectorAll('[data-rv]');if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){els.forEach(e=>e.classList.add('in'));return}
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px',threshold:.08});els.forEach(e=>io.observe(e));setTimeout(()=>els.forEach(e=>e.classList.add('in')),2500)}
function onClick(e){const t=e.target.closest('[data-act],[data-go],[data-cat],[data-evf],[data-church],[data-fiche],[data-val],[data-soon],[data-geosel],.gp-drawer a,.gp-nav a');if(!t)return;
 if(t.dataset.soon!=null){e.preventDefault();return soon(t.dataset.soon)}
 if(t.dataset.geosel){return geoSelect(t.dataset.geosel)}
 if(t.matches('.gp-drawer a,.gp-nav a')){closeMenu();if(t.getAttribute('href')===location.hash||(t.getAttribute('href')==='#/'&&!location.hash)){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'})}return}
 if(t.dataset.val!=null&&t.dataset.val!=='')return showVal(+t.dataset.val);
 if(t.dataset.fiche)return ficheEglise(t.dataset.fiche);
 const a=t.dataset.act;
 if(a==='menu'){const d=G('gpDrawer'),o=!d.classList.contains('open');d.classList.toggle('open',o);t.setAttribute('aria-expanded',String(o));t.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu');t.innerHTML=o?IC.close:IC.menu;return}
 if(a==='login'){closeMenu();return chooser()}
 if(a==='myspace'){closeMenu();if(mode()&&!SITE)return openCM();return chooser()}
 if(a==='prev')return CAR&&CAR.go(CAR.i-1,1);if(a==='next')return CAR&&CAR.go(CAR.i+1,1);
 if(a==='pause'&&CAR){CAR.user=!CAR.user;t.setAttribute('aria-pressed',String(CAR.user));t.setAttribute('aria-label',CAR.user?'Reprendre le défilement':'Mettre en pause le défilement');t.innerHTML=CAR.user?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg>';CAR.sync();return}
 if(t.dataset.go!=null&&CAR)return CAR.go(+t.dataset.go,1);
 if(t.dataset.cat!=null){pageBlog.cat=t.dataset.cat;render();return}
 if(t.dataset.evf){pageEvents.f=t.dataset.evf;render();return}
 if(a==='geoloc')return geoLocate();
 if(a==='geowiden'){const n=nextR(GEO.r);if(n!=null){GEO.r=n;if(GEO.pos)return geoRun();geoPaint()}return}
 if(a==='geoall'){GEO.scope='all';if(GEO.pos)return geoRun();geoPaint();return}
 if(a==='geomore'){GEO.more=1;const l=G('gpGl');if(l)l.innerHTML=geoList();return}
 if(a==='ensapp'){if(SITE)return goApp('visiteur');setMode('visitor');return safe(()=>openCM())}
 if(a==='prayagain'){pagePriere.done=null;render();return}
 if(t.dataset.church){const n=t.dataset.church;if(SITE)return goApp('visiteur','&eglise='+encodeURIComponent(n));setMode('visitor');safe(()=>window.pubHub(n))}}
function closeMenu(){const d=G('gpDrawer'),b=document.querySelector('#gp .gp-burger');if(d&&d.classList.contains('open')){d.classList.remove('open');if(b){b.setAttribute('aria-expanded','false');b.innerHTML=IC.menu}}}
window.addEventListener('hashchange',()=>{if(ME())return;if(G('gp')){pageBlog.q='';safe(()=>{if(document.querySelector('#gpLayer .gp-dlg-s'))closeModal()});render();window.scrollTo(0,0);const m=G('gpMain');if(m&&location.hash.length>2)m.focus({preventScroll:true})}});

/* carrousel : défilement auto, pause au survol/au focus/onglet caché, flèches, points, clavier, glisser */
function startCar(){const hero=G('gpHero');if(!hero)return;const sl=[...hero.querySelectorAll('.gp-slide')],dots=[...hero.querySelectorAll('.gp-dot')];const DUR=6500,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const c={i:0,user:rm,hover:false,t:null};
 c.go=(n,manual)=>{n=(n+sl.length)%sl.length;if(n===c.i&&!manual)return;sl[c.i].classList.remove('on');sl[c.i].setAttribute('aria-hidden','true');dots[c.i].removeAttribute('aria-current');c.i=n;sl[n].classList.add('on');sl[n].removeAttribute('aria-hidden');void dots[n].offsetWidth;dots[n].setAttribute('aria-current','true');
  sl[(n+1)%sl.length].querySelectorAll('img').forEach(nx=>{if(nx.loading==='lazy')nx.loading='eager'});c.sync()};
 c.sync=()=>{clearTimeout(c.t);const p=c.user||c.hover||document.hidden;hero.classList.toggle('paused',p);if(!p)c.t=setTimeout(()=>c.go(c.i+1),DUR)};
 c.stop=()=>{clearTimeout(c.t)};
 hero.addEventListener('mouseenter',()=>{c.hover=true;c.sync()});hero.addEventListener('mouseleave',()=>{c.hover=false;c.sync()});
 hero.addEventListener('focusin',()=>{c.hover=true;c.sync()});hero.addEventListener('focusout',()=>{c.hover=false;c.sync()});
 hero.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){c.go(c.i-1,1)}else if(e.key==='ArrowRight'){c.go(c.i+1,1)}});
 let x0=null,y0=0;hero.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});hero.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))c.go(c.i+(dx<0?1:-1),1);x0=null},{passive:true});
 sl.slice(1).forEach(s=>{const im=s.querySelector('img');if(im)im.loading='lazy'});
 setTimeout(()=>{const im=sl[1]&&sl[1].querySelector('img');if(im)im.loading='eager'},1200);
 CAR=c;c.sync()}
function stopCar(){if(CAR){CAR.stop();CAR=null}}
document.addEventListener('visibilitychange',()=>{if(CAR)CAR.sync()});

/* ---------------- formulaire de prière ---------------- */
function relayOn(){if(SITE)return false;try{const o=JSON.parse(lsg('egl_relay')||'{}');return !!(String(o.url||'').trim()||(typeof RELAY_URL!=='undefined'&&RELAY_URL))}catch(e){return false}}
function bindPrayer(){const f=G('gpPf');if(!f)return;const t=G('gpPt'),k=G('gpPk'),an=G('gpPa');
 t.addEventListener('input',()=>{k.textContent=t.value.length});an.addEventListener('change',()=>{G('gpPnW').style.opacity=an.checked?.45:1;G('gpPn').disabled=an.checked;G('gpPc').disabled=an.checked});
 f.addEventListener('submit',e=>{e.preventDefault();const er=G('gpPerr');er.textContent='';
  if(G('gpPh').value)return;/* robot */
  const txt=t.value.trim();if(txt.length<5)return er.textContent='Écrivez votre demande de prière (au moins quelques mots).';
  const rec=JSON.parse(lsg('gg_prt')||'[]').filter(x=>NOW()-x<10*60e3);if(rec.length>=3)return er.textContent='Vous avez déjà envoyé plusieurs demandes. Merci de patienter quelques minutes.';
  const d=DB();if(!d)return er.textContent='Enregistrement impossible pour le moment.';
  const anon=an.checked,conf=G('gpPx').checked,ref='PR-'+new Date().toISOString().slice(2,10).replace(/-/g,'')+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
  const x={id:UID(),ref,egl:G('gpPe').value||'',sujet:G('gpPs').value,texte:txt,anonyme:anon,confidentiel:conf,nom:anon?'':G('gpPn').value.trim().slice(0,80),contact:anon?'':G('gpPc').value.trim().slice(0,80),date:TODAY(),ts:NOW(),u:NOW(),statut:'Nouvelle',source:'portail'};
  if(!Array.isArray(d.prieres))d.prieres=[];d.prieres.unshift(x);
  let ok=true;try{const r=save();if(r===false)ok=false}catch(e){ok=false}
  if(!ok){d.prieres=d.prieres.filter(p=>p.id!==x.id);return er.textContent='Enregistrement impossible (stockage du navigateur plein).'}
  try{log('Portail : nouvelle demande de prière '+ref+(conf?' (confidentielle)':''),anon?'Anonyme':(x.nom||'Visiteur'),'Portail public');save()}catch(e){}
  rec.push(NOW());lss('gg_prt',JSON.stringify(rec));
  const s=S(),to=s.emailPriere||'';let mail='';
  if(!relayOn()&&to){const body=encodeURIComponent('Référence : '+ref+'\nSujet : '+x.sujet+(x.egl?'\nÉglise : '+x.egl:'')+(conf?'\n[CONFIDENTIEL — réservé au pasteur]':'')+(anon?'\n(Demande anonyme)':'\nNom : '+(x.nom||'—')+'\nContact : '+(x.contact||'—'))+'\n\n'+txt);
   mail=`Pour être sûr que l’équipe pastorale la reçoive, vous pouvez aussi <a class="gp-link" href="mailto:${E(to)}?subject=${encodeURIComponent('Demande de prière '+ref)}&body=${body}">l’envoyer par e-mail</a>.`}
  pagePriere.done={ref,conf,mail};render();const m=G('gpMain');if(m)m.scrollIntoView()})}

/* ---------------- fenêtres (choix de connexion, membre, fédéral) ---------------- */
function layer(){let l=G('gpLayer');if(!l){l=document.createElement('div');l.id='gpLayer';document.body.appendChild(l)}return l}
function modal(html,opt){opt=opt||{};closeModal();const ov=document.createElement('div');ov.className='gp-ov';ov.innerHTML=`<div class="gp-dlg ${opt.cls||''}" role="dialog" aria-modal="true" aria-labelledby="gpDlgT">${opt.noX?'':`<button class="gp-x" type="button" aria-label="Fermer" data-x>${IC.close}</button>`}${html}</div>`;
 layer().appendChild(ov);modal.prev=document.activeElement;requestAnimationFrame(()=>ov.classList.add('in'));
 ov.addEventListener('click',e=>{if(e.target===ov&&!opt.sticky||e.target.closest('[data-x]'))closeModal()});
 ov.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal()}else if(e.key==='Tab'){const f=[...ov.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
 setTimeout(()=>{const f=ov.querySelector('[autofocus]')||ov.querySelector('input,button:not([data-x])');if(f)f.focus()},60);return ov}
function closeModal(){const l=G('gpLayer');if(!l)return;l.querySelectorAll('.gp-ov').forEach(o=>o.remove());try{if(modal.prev&&modal.prev.focus&&document.contains(modal.prev))modal.prev.focus()}catch(e){}}
function toast(t){const l=layer();const d=document.createElement('div');d.className='gp-toast';d.setAttribute('role','status');d.textContent=t;l.appendChild(d);requestAnimationFrame(()=>d.classList.add('in'));setTimeout(()=>{d.classList.remove('in');setTimeout(()=>d.remove(),400)},3800)}

/* =====================================================================
   V1.70 — GEGISS Accès (fusion de gegiss-acces.html) : s'ouvre au clic sur « Se connecter »
   Vérification : serveur (CFG.accesApi) si configuré, sinon mode démonstration.
   ===================================================================== */
const ACC={API_BASE:String((CFG&&CFG.accesApi)||''),MAX_TRIES:3,LOCK:'gegiss_lock_',MOCK:{code:'7305',tel:'0821234567',last4:'4821'}};
ACC.DEMO=!ACC.API_BASE;
async function accApi(route,data){
 if(ACC.DEMO){await new Promise(r=>setTimeout(r,450));
  if(route==='/membre/verifier-code')return {ok:data.code===ACC.MOCK.code};
  if(route==='/membre/verifier-tel')return {ok:String(data.telephone).replace(/\D/g,'')===ACC.MOCK.tel};
  if(route==='/federal/verifier')return {ok:data.last4===ACC.MOCK.last4};
  return {ok:false}}
 try{const r=await fetch(ACC.API_BASE+route,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(data)});return await r.json()}catch(e){return {ok:false,error:true}}}
function openAcces(){
 if(G('gpAcces'))return;
 const prev=document.activeElement,root=document.createElement('div');root.id='gpAcces';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Connexion GEGISS');
 const lg=(window.GP_IMG&&(GP_IMG.logoGeg=GP_IMG.logoGeg||'assets/photos/maj/logoGeg.png'))?`<img class="ga-logo" src="${E(GP_IMG.logoGeg)}" alt="Logo GEGISS">`:'';
 root.innerHTML=`<button type="button" class="ga-x" aria-label="Fermer la connexion" data-ga-x>${IC.close}</button>
 <main class="screen on" id="ga-role"><div class="card">${lg}
  <h1>Connexion GEGISS</h1><p class="sub">Qui êtes-vous ?</p>
  <button class="role" type="button" data-role="membre">Membre<small>Code à 6 chiffres remis par le secrétariat</small></button>
  <button class="role" type="button" data-role="federal">Responsable fédéral<small>4 derniers chiffres de votre mot de passe</small></button>
  <button class="role" type="button" data-role="visiteur">Visiteur<small>Accéder sans compte</small></button>
  <p class="ga-staff">Pasteur, secrétariat, trésorerie ou autre personnel d’église ? <button class="link" type="button" data-role="personnel">Connexion du personnel</button></p>
 </div></main>
 <main class="screen" id="ga-otp"><div class="card">
  <h1 id="ga-otp-title"></h1><p class="sub" id="ga-otp-sub"></p>
  <div class="hasp" id="ga-hasp"><svg class="shackle" viewBox="0 0 120 80" aria-hidden="true"><path d="M14 80V44a46 46 0 0 1 92 0v36"/></svg>
   <div class="body" id="ga-body"><div class="cell"></div><div class="cell"></div><div class="cell"></div><div class="cell"></div>
    <input class="input" id="ga-otpi" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="one-time-code" aria-label="Code à 4 chiffres"></div></div>
  <div class="status" id="ga-otp-status" aria-live="polite"></div>
  <button class="link" type="button" id="ga-otp-back">Changer de profil</button>
  <div class="demo" id="ga-demo-otp"></div>
 </div></main>
 <main class="screen" id="ga-phone"><div class="card">
  <h1>Accès verrouillé</h1><p class="sub">3 codes incorrects. Saisissez le numéro de téléphone enregistré dans votre fiche membre pour recevoir un nouveau code.</p>
  <input class="tel" id="ga-tel" type="tel" inputmode="tel" placeholder="Votre numéro" autocomplete="tel" aria-label="Numéro de téléphone">
  <div class="status" id="ga-tel-status" aria-live="polite"></div>
  <button class="btn" type="button" id="ga-tel-go">Recevoir un nouveau code</button>
  <p><button class="link" type="button" id="ga-phone-back">Changer de profil</button></p>
 </div></main>
 <main class="screen" id="ga-done"><div class="card"><h1>Accès accordé</h1><p class="sub">Redirection vers votre espace GEGISS…</p></div></main>`;
 document.body.appendChild(root);const root0=document.documentElement,ov0=root0.style.overflow;root0.style.overflow='hidden';
 requestAnimationFrame(()=>root.classList.add('in'));
 const $=id=>root.querySelector('#ga-'+id),otp=$('otpi'),hasp=$('hasp'),cells=[...root.querySelectorAll('.cell')];
 let role=null,tries=0,busy=false,closed=false;
 const close=()=>{if(closed)return;closed=true;document.removeEventListener('keydown',onKey,true);root.remove();root0.style.overflow=ov0;try{if(prev&&prev.focus&&document.contains(prev))prev.focus()}catch(e){}};
 const onKey=e=>{if(!document.contains(root))return;if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='Tab'){const f=[...root.querySelectorAll('button,input,a[href]')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}};
 document.addEventListener('keydown',onKey,true);
 const show=id=>root.querySelectorAll('.screen').forEach(x=>x.classList.toggle('on',x.id==='ga-'+id));
 const render=()=>{const v=otp.value;cells.forEach((c,i)=>{c.textContent=v[i]?'•':'–';c.classList.toggle('has',!!v[i]);c.classList.toggle('cur',!busy&&i===Math.min(v.length,3))})};
 const setStatus=(el,msg,cls)=>{el.textContent=msg;el.className='status '+(cls||'')};
 const isLocked=r=>{try{return localStorage.getItem(ACC.LOCK+r)==='1'}catch(e){return false}};
 const setLock=(r,v)=>{try{v?localStorage.setItem(ACC.LOCK+r,'1'):localStorage.removeItem(ACC.LOCK+r)}catch(e){}};
 const finish=acc=>{show('done');setTimeout(()=>{close();goApp(acc)},700)};
 function openOtp(r){role=r;tries=0;busy=false;otp.value='';otp.disabled=false;hasp.className='hasp';
  if(r==='membre'){$('otp-title').textContent='Espace membre';$('otp-sub').textContent='Saisissez le code à 4 chiffres reçu lors de votre inscription.'}
  else{$('otp-title').textContent='Responsable fédéral';$('otp-sub').textContent='Saisissez les 4 derniers chiffres de votre mot de passe.'}
  const d=$('demo-otp');d.textContent='';
  if(ACC.DEMO){d.appendChild(document.createTextNode('Mode démonstration : le serveur de vérification n’est pas encore relié. '));const b=document.createElement('button');b.type='button';b.className='link';b.style.marginTop='0';b.textContent='Continuer vers l’application';b.addEventListener('click',()=>finish(r));d.appendChild(b)}
  setStatus($('otp-status'),'');show('otp');render();if(isLocked(r))return lock();otp.focus()}
 function lock(){hasp.classList.add('locked');otp.disabled=true;
  if(role==='membre'){$('tel').value='';setStatus($('tel-status'),'');show('phone');$('tel').focus()}
  else setStatus($('otp-status'),'Accès verrouillé. Contactez le secrétariat.','err')}
 async function check(){busy=true;otp.blur();render();
  const res=role==='membre'?await accApi('/membre/verifier-code',{code:otp.value}):await accApi('/federal/verifier',{last4:otp.value});
  if(closed)return;
  if(res.ok){hasp.classList.add('success');setStatus($('otp-status'),'Code correct','ok');otp.disabled=true;setLock(role,false);setTimeout(()=>{if(!closed)finish(role==='membre'?'membre':'federal')},900)}
  else{tries++;hasp.classList.add('error');const left=ACC.MAX_TRIES-tries;
   if(left<=0){setLock(role,true);setStatus($('otp-status'),'Trop d’essais.','err');setTimeout(()=>{if(!closed)lock()},900);return}
   setStatus($('otp-status'),res.error?'Serveur injoignable. Réessayez.':`Code incorrect. ${left} essai${left>1?'s':''} restant${left>1?'s':''}.`,'err');
   setTimeout(()=>{if(closed)return;hasp.classList.remove('error');otp.value='';busy=false;render();otp.focus()},800)}}
 otp.addEventListener('input',()=>{otp.value=otp.value.replace(/\D/g,'').slice(0,4);render();if(otp.value.length===4&&!busy)check()});
 $('body').addEventListener('click',()=>{if(!busy&&!otp.disabled)otp.focus()});
 $('otp-back').addEventListener('click',()=>show('role'));$('phone-back').addEventListener('click',()=>show('role'));
 root.addEventListener('click',e=>{if(e.target.closest('[data-ga-x]'))return close();const b=e.target.closest('[data-role]');if(!b)return;const r=b.dataset.role;
  if(r==='visiteur')return finish('visiteur');if(r==='personnel')return finish('personnel');openOtp(r)});
 $('tel-go').addEventListener('click',async()=>{const t=$('tel').value.trim();
  if(t.replace(/\D/g,'').length<8)return setStatus($('tel-status'),'Saisissez un numéro valide.','err');
  $('tel-go').disabled=true;setStatus($('tel-status'),'Vérification…');const res=await accApi('/membre/verifier-tel',{telephone:t});if(closed)return;$('tel-go').disabled=false;
  if(res.ok){setLock('membre',false);openOtp('membre');setStatus($('otp-status'),'Un nouveau code vient de vous être envoyé par SMS.','ok')}
  else setStatus($('tel-status'),res.error?'Serveur injoignable. Réessayez.':'Ce numéro ne correspond à aucun membre.','err')});
 setTimeout(()=>{const f=root.querySelector('.role');if(f)f.focus({preventScroll:true})},80)}

function chooser(){if(SITE)return openAcces();const ov=modal(`<h2 id="gpDlgT">Se connecter</h2><p class="gp-sub">Choisissez votre profil pour accéder à l’espace GEGISS qui vous correspond.</p>
 <div class="gp-choices gp-choices2">
  <button class="gp-choice gp-ch-v" type="button" data-c="visitor"><span class="gp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></span><span class="gp-cbody"><b>Visiteur</b><small>Découvrir les églises, écouter les enseignements, écrire à une église.</small><i class="gp-tag">Sans compte · accès libre</i></span><span class="gp-go" aria-hidden="true">›</span></button>
  <button class="gp-choice gp-ch-m" type="button" data-c="member"><span class="gp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.6"/><path d="M2.5 20c0-3.6 3-5.8 6.5-5.8s6.5 2.2 6.5 5.8"/><path d="M16.5 7.5l2 2 3.5-3.8"/></svg></span><span class="gp-cbody"><b>Membre</b><small>Avec le code membre remis par le secrétariat de votre église.</small><i class="gp-tag">Nom · téléphone · code à 6 chiffres</i></span><span class="gp-go" aria-hidden="true">›</span></button>
  <button class="gp-choice gp-ch-f" type="button" data-c="federal"><span class="gp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.8 3 2.8 15.4 0 18.4M12 2.8c-2.8 3-2.8 15.4 0 18.4"/></svg></span><span class="gp-cbody"><b>Responsable fédéral</b><small>Identifiants professionnels GEGISS. Accès à l’Espace Admin selon vos droits.</small><i class="gp-tag">Mission · Fédération · accès protégé</i></span><span class="gp-go" aria-hidden="true">›</span></button>
 </div><p class="gp-staff">Pasteur, secrétariat, trésorerie ou autre personnel d’église ? <button type="button" data-c="staff">Connexion du personnel</button></p>`);
 ov.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c;
  if(SITE){closeModal();return goApp({visitor:'visiteur',member:'membre',federal:'federal',staff:'personnel'}[c]||'visiteur')}
  if(c==='visitor'){closeModal();clearMode();setMode('visitor');openCM()}
  else if(c==='member')gcxOn()?gcx2Open():memberDlg();else if(c==='federal')gcxOn()?gcxOpen():fedDlg();
  else if(c==='staff'){closeModal();clearMode();safe(()=>loginUI0())}})}

function memberDlg(){const C=churches();const ov=modal(`<h2 id="gpDlgT">Connexion membre</h2><p class="gp-sub">Veuillez saisir votre code membre.</p>
 <form id="gpMf" novalidate><label for="gpMc">Code membre</label><input id="gpMc" class="gp-pin" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••" autofocus>
 <div class="gp-note">Pour protéger votre compte, le code est vérifié avec votre nom et votre téléphone tels qu’enregistrés par le secrétariat de votre église.</div>
 ${C.length>1?`<label for="gpMe">Mon église</label><select id="gpMe"><option value="">— Choisir —</option>${C.map(c=>`<option>${E(c.nom)}</option>`).join('')}</select>`:''}
 <label for="gpMn">Nom complet</label><input id="gpMn" autocomplete="name" maxlength="80"><label for="gpMt">Téléphone GEGISS</label><input id="gpMt" type="tel" autocomplete="tel" maxlength="30">
 <p class="gp-err" id="gpMerr" role="alert"></p><div class="gp-act"><button class="gp-btn gp-btn-line" type="button" data-back>Retour</button><button class="gp-btn gp-btn-navy" type="submit">Vérifier mon code</button></div></form>`);
 ov.querySelector('[data-back]').addEventListener('click',chooser);
 G('gpMc').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)});let mfails=0;
 G('gpMf').addEventListener('submit',async e=>{e.preventDefault();const nm=G('gpMn').value,tl=G('gpMt').value,r=await memberLoginX(nm,tl,G('gpMc').value);
  if(!r.ok){G('gpMc').value='';if(r.bad||r.verrou){mfails++;if(mfails>=3||r.verrou)return memberResetDlg({nom:nm,tel:tl})}G('gpMerr').textContent=r.err+(r.bad?' Il vous reste '+Math.max(0,3-mfails)+' essai(s).':'');G('gpMc').focus();return}
  MEM.fed=null;wipePw();MEM.member=r.id;setMode('member');closeModal();openCM();toast('Bienvenue, '+String(r.nom).split(' ')[0]+'. Votre code membre est vérifié.')})}

function fedDlg(pre){const ov=modal(`<h2 id="gpDlgT">Responsable fédéral</h2><p class="gp-sub">Connectez-vous avec vos identifiants professionnels GEGISS, les mêmes que pour l’Espace Admin.</p>
 <form id="gpFfm" novalidate><label for="gpFi">Identifiant ou nom du responsable</label><input id="gpFi" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="80" value="${E(pre||'')}" ${pre?'':'autofocus'}>
 <div id="gpFeW" style="display:none"><label for="gpFe">Adresse e-mail du compte</label><input id="gpFe" type="email" autocomplete="off" autocapitalize="off" maxlength="150"></div>
 <label for="gpFp">Mot de passe professionnel</label><input id="gpFp" type="password" autocomplete="current-password" maxlength="120" ${pre?'autofocus':''}>
 <div class="gp-note">Le code membre n’est pas accepté ici. Aucun nouveau compte n’est créé : seuls les responsables déjà enregistrés dans GEGISS peuvent se connecter.</div>
 <p class="gp-err" id="gpFerr" role="alert"></p><div class="gp-act"><button class="gp-btn gp-btn-line" type="button" data-back>Retour</button><button class="gp-btn gp-btn-navy" type="submit">Se connecter</button></div></form>`);
 ov.querySelector('[data-back]').addEventListener('click',chooser);
 G('gpFfm').addEventListener('submit',async e=>{e.preventDefault();const pw=G('gpFp').value,li=G('gpFi').value,r=await fedVerifyX(li,pw,G('gpFe').value);
  if(r.need_email){G('gpFeW').style.display='block';G('gpFp').value='';G('gpFerr').textContent=r.err;G('gpFe').focus();return}
  if(!r.ok){G('gpFerr').textContent=r.err;G('gpFp').value='';if(r.kick){G('gpFe').value='';setTimeout(()=>{closeModal();clearMode();render();window.scrollTo(0,0);toast(r.err)},2600);return}G('gpFp').focus();return}
  MEM.member=null;MEM.fed={kind:r.kind,id:r.id,nom:r.nom,fed:r.fed,role:r.role,login:li.trim()};MEM.pw=pw;MEM.pwT=NOW();setMode('federal');
  LOG('Portail : connexion responsable fédéral vérifiée',r.nom,r.role);G('gpFp').value='';G('gpFi').value='';G('gpFe').value='';closeModal();openCM();toast('Identité vérifiée : '+r.role+'.')})}

/* ---------------- « Connecte-moi à » filtrée selon le niveau d'accès ---------------- */
const _landing=window.landing;
function openCM(){window.landing()}
window.landing=function(){const m=mode();if(ME())return _landing.apply(this,arguments);if(!m){closeModal();if(APPO)return _landing.apply(this,arguments);return render()}
 const r=_landing.apply(this,arguments);safe(()=>decorate(m));return r};
function bar(m){let b=G('gpBar');if(!b){b=document.createElement('div');b.id='gpBar';document.body.appendChild(b)}
 const lab=m==='visitor'?'Visiteur':m==='member'?'Membre':'Responsable fédéral';let i='';
 if(m==='member'){const x=memberRec();i=x?E(x.nom):''}else if(m==='federal'){const f=MEM.fed;i=f?E(f.role):''}
 b.innerHTML=`<button class="gp-bk" type="button" data-b="home">← Accueil GEGISS</button><span class="gp-who">${lab}${i?` <i>· ${i}</i>`:''}</span>${m==='visitor'?`<button class="gp-out" type="button" data-b="switch">Changer de profil</button>`:`<button class="gp-out" type="button" data-b="out">Se déconnecter</button>`}`;
 b.onclick=e=>{const t=e.target.closest('[data-b]');if(!t)return;const k=t.dataset.b;if(k==='home'){if(location.hash&&location.hash!=='#/')location.hash='#/';clearModeIfVisitor();render();window.scrollTo(0,0)}else if(k==='switch'){clearMode();render();chooser()}else if(k==='out')logout()}}
function clearModeIfVisitor(){/* l'accueil public reste accessible ; un membre / responsable reste vérifié pendant la session */const m=rawMode();if(m==='visitor')clearMode();else if(m){try{sessionStorage.setItem(MK,JSON.stringify({m,t:NOW(),home:1}))}catch(e){}}}
function logout(){const m=rawMode(),f=MEM.fed,x=memberRec();LOG('Portail : déconnexion '+(m==='member'?'membre':m==='federal'?'responsable fédéral':'visiteur'),(f&&f.nom)||(x&&x.nom)||'—','Portail public');
 clearMode();try{window._fedSession=null;window._fedPending=null;window._fedWho=null}catch(e){}const b=G('gpBar');if(b)b.remove();render();window.scrollTo(0,0);toast('Vous êtes déconnecté.')}
function strip(root){root.querySelectorAll('[onclick*="adminSpaceUI"],a[onclick*="loginUI"]').forEach(el=>{if(el.closest('#gpLayer'))return;const p=el.closest('p');(p&&p.children.length===1?p:el).remove()})}
function decorate(m){const lo=document.querySelector('#root .login');if(!lo)return;lo.classList.add('gp-cm');bar(m);const card=lo.querySelector('.card');if(!card)return;
 const adm=card.querySelector('[onclick*="adminSpaceUI"]');const staff=[...card.querySelectorAll('a[onclick*="loginUI"]')];
 staff.forEach(a=>{const p=a.closest('p');(p||a).remove()});
 if(m==='federal'&&fedRec()){if(adm){adm.removeAttribute('onclick');adm.addEventListener('click',openAdmin);adm.dataset.gpadm='1'}
  const h=card.querySelector('h2');const f=MEM.fed;if(h&&f)h.insertAdjacentHTML('afterend',`<div class="gp-mb"><b>Identité vérifiée</b>${E(f.nom)} · ${E(f.role)}. L’Espace Admin est disponible selon vos autorisations.</div>`)}
 else if(adm){const p=adm.closest('p');(p||adm).remove()}
 if(m==='member'){const x=memberRec(),h=card.querySelector('h2');if(x&&h){h.insertAdjacentHTML('afterend',`<div class="gp-mb"><b>Code membre vérifié</b>Bonjour ${E(x.nom)}. Accédez à votre espace ou choisissez une église ci-dessous.</div><p><button class="ok" type="button" data-gpkeep id="gpMyM">📨 Mon espace membre</button></p>`);G('gpMyM').addEventListener('click',()=>{const b=G('gpBar');if(b)b.remove();safe(()=>window.memberHome(x.id))})}}}
/* Espace Admin : uniquement pour un responsable vérifié ; la procédure existante refait sa propre vérification */
function openAdmin(e){if(e)e.preventDefault();const r=fedRec(),f=MEM.fed;if(!r||!f||mode()!=='federal'){LOG('Portail : tentative d’ouverture de l’Espace Admin sans autorisation',who(),'Portail public');toast('Accès refusé : identité non vérifiée.');clearMode();return render()}
 if(!MEM.pw||NOW()-MEM.pwT>5*60e3){wipePw();return fedDlg(f.login||f.nom)}
 const pw=MEM.pw;wipePw();const b=G('gpBar');if(b)b.remove();
 const pre=f.kind==='fed'?(r.fed==='UCO'?'UCO':(['ACO','MIKIN'].includes(r.fed)?r.fed:'ACO')):'ACO';
 _asu.call(window,pre);
 safe(()=>{const n=G('fa_nom'),p=G('fa_pw');if(n)n.value=f.login||f.nom;if(p)p.value=pw;
  if(f.kind==='fed'){const ff=G('fa_fed');if(ff)ff.value=pre;window.fedAdminLogin()}else if(p){const er=G('fa_err');if(er)er.textContent='Identité vérifiée. Choisissez l’espace (fédération ou UCO) puis validez.'}})}

/* ---------------- V1.79 — page « GEGISS Connexion » (GEGISS_connexion_1.html) intégrée au parcours de choix du profil ----------------
   Intégrée en calque dans l'application (aucune deuxième application, aucun nouveau système d'authentification).
   • Membre : code à 4 chiffres vérifié par memberVerify (empreinte, limitation des tentatives) puis formulaire « Je suis membre ».
   • Responsable fédéral : les 4 chiffres ne servent qu'à l'ORIENTATION vers le formulaire Espace Admin ; ils ne sont ni stockés,
     ni transmis, ni comparés à un mot de passe. L'authentification réelle reste celle de l'Espace Admin (fed_auth, droits relus côté serveur). */
const gcxOn=()=>!SITE&&CFG.connexionPage!==false;
const GCX_CSS=`#gcx{
  --bg1:#d7dce4; --bg2:#eceff4;
  --surface:#e3e7ee;
  --shadow-d:#b9c0cc; --shadow-l:#ffffff;
  --txt:#3b3f4a; --muted:#8b93a1;
  --blue:#3e8fd6; --red:#c8283e; --green:#3aa76d; --pink:#d8607f;
}
#gcx *{box-sizing:border-box;margin:0;padding:0}
#gcx{
  position:fixed;inset:0;z-index:100000;overflow:auto;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:clamp(20px,5vh,46px);padding:24px 16px;
  font-family:"Segoe UI",system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif;
  background:linear-gradient(160deg,var(--bg1),var(--bg2) 55%,#dfe3ea);color:var(--txt);
}
#gcx .page-title{
  font-size:clamp(1.5rem,1rem + 3.2vw,2.6rem);font-weight:800;letter-spacing:.01em;
  color:var(--red);text-align:center;line-height:1.15;
  text-shadow:1px 1px 0 rgba(255,255,255,.7);
}
#gcx .page-title small{display:block;margin-top:6px;font-size:.38em;font-weight:600;color:var(--muted);letter-spacing:.14em;text-transform:uppercase;text-shadow:none}
#gcx .login-circle{
  position:relative;width:min(86vw,440px);aspect-ratio:1/1;border-radius:50%;
  background:radial-gradient(circle at 32% 28%,#f4f6f9,var(--surface) 62%,#d8dde5);
  box-shadow:22px 22px 55px rgba(163,173,190,.65),-22px -22px 55px rgba(255,255,255,.95),
             inset 0 0 0 1px rgba(255,255,255,.5);
  display:flex;align-items:center;justify-content:center;overflow:hidden;
}
#gcx .login-circle::before{ 
  content:"";position:absolute;inset:5%;border-radius:50%;pointer-events:none;
  box-shadow:inset 10px 10px 24px rgba(180,188,202,.35),inset -10px -10px 24px rgba(255,255,255,.85);
}
#gcx .form-content,#gcx .success-msg{position:relative;width:62%;text-align:center;transition:opacity .45s ease,transform .5s cubic-bezier(.2,.8,.2,1)}
#gcx .form-content h2{font-size:clamp(1.15rem,3.6vw,1.6rem);font-weight:800;letter-spacing:.06em;color:#444955;margin-bottom:4px}
#gcx .hint{min-height:1.2em;font-size:.78rem;color:var(--pink);margin-bottom:10px;font-weight:600}
#gcx .input-group{margin-bottom:clamp(10px,2.4vw,16px);position:relative}
#gcx .input-group input{
  width:100%;height:clamp(40px,10vw,50px);border:0;outline:0;border-radius:999px;padding:0 20px;
  font-weight:500;font-size:clamp(.9rem,2.8vw,1rem);font-family:inherit;color:#555b68;
  background:linear-gradient(180deg,#d8dde5,#e9edf2);
  box-shadow:inset 5px 6px 12px rgba(160,170,188,.55),inset -5px -5px 10px rgba(255,255,255,.9);
  transition:box-shadow .3s ease,color .3s ease;
}
#gcx .input-group input::placeholder{color:#8f97a5}
#gcx .input-group input:focus,#gcx .input-group input:not(:placeholder-shown){
  color:#b3325a;
  box-shadow:inset 5px 6px 12px rgba(176,150,168,.55),inset -4px -4px 10px rgba(255,255,255,.9),
             0 0 0 2px rgba(224,112,140,.45),0 6px 16px -6px rgba(224,100,130,.5);
}
#gcx .input-group.error input{animation:gcxShake .4s;box-shadow:inset 5px 6px 12px rgba(176,150,168,.5),0 0 0 2px rgba(200,40,62,.7)}
@keyframes gcxShake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
#gcx .toggle-pw{
  position:absolute;right:12px;top:50%;transform:translateY(-50%);width:30px;height:30px;border:0;border-radius:50%;
  background:transparent;color:#8f97a5;cursor:pointer;font-size:15px;line-height:1;
}
#gcx .toggle-pw:hover{color:var(--blue)}
#gcx .btn-submit{
  width:100%;height:clamp(42px,10.5vw,52px);margin-top:clamp(6px,2vw,12px);border:0;border-radius:999px;cursor:pointer;
  font-weight:800;font-size:clamp(.95rem,3vw,1.1rem);font-family:inherit;letter-spacing:.02em;color:var(--blue);
  background:linear-gradient(180deg,#f1f3f7,#dde2ea);
  box-shadow:7px 9px 16px rgba(163,173,190,.7),-6px -6px 14px rgba(255,255,255,.95);
  transition:box-shadow .2s ease,transform .2s ease,color .2s;
}
#gcx .btn-submit:hover{color:#2677bd;transform:translateY(-1px)}
#gcx .btn-submit:active{transform:translateY(1px);box-shadow:inset 5px 6px 12px rgba(163,173,190,.7),inset -5px -5px 10px rgba(255,255,255,.95)}
#gcx .btn-submit[disabled]{cursor:progress;opacity:.8}
#gcx .links{margin-top:12px;font-size:.74rem;color:var(--muted)}
#gcx .links a{color:var(--blue);text-decoration:none;font-weight:600}
#gcx .links a:hover{text-decoration:underline}
#gcx .success-msg{position:absolute;inset:0;margin:auto;height:max-content;opacity:0;pointer-events:none;transform:scale(.9)}
#gcx .check-circle{
  width:clamp(54px,16vw,76px);aspect-ratio:1;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;
  font-size:clamp(1.6rem,6vw,2.3rem);color:var(--green);font-weight:900;
  background:linear-gradient(145deg,#f1f4f8,#d9dee6);
  box-shadow:6px 6px 14px rgba(163,173,190,.7),-6px -6px 14px rgba(255,255,255,.95);
}
#gcx .success-msg h2{font-size:clamp(1.3rem,5vw,1.9rem);font-weight:800;color:#454a57;margin-bottom:6px}
#gcx .success-msg p{font-size:clamp(.9rem,3vw,1.05rem);color:#5b6170}
#gcx .login-circle.done .form-content{opacity:0;transform:scale(.88);pointer-events:none}
#gcx .login-circle.done .success-msg{opacity:1;transform:scale(1);pointer-events:auto}
#gcx .login-circle.done .check-circle{animation:gcxPop .6s cubic-bezier(.2,1.4,.4,1)}
@keyframes gcxPop{0%{transform:scale(.3)}100%{transform:scale(1)}}
#gcx .reset{margin-top:14px;border:0;background:none;color:var(--blue);font-weight:600;font-size:.8rem;font-family:inherit;cursor:pointer;text-decoration:underline}
#gcx .foot{font-size:.74rem;color:var(--muted);text-align:center;letter-spacing:.04em}
@media (prefers-reduced-motion:reduce){#gcx *{animation:none!important;transition:none!important}}


#gcx h1,#gcx h2,#gcx p,#gcx small,#gcx input,#gcx button,#gcx a{font-family:inherit}#gcx{justify-content:flex-start}#gcx>:first-child{margin-top:auto}#gcx>:last-child{margin-bottom:auto}`;
/* Responsable fédéral : identifiant + mot de passe réellement vérifiés (fedVerify : empreinte, blocage après 5 essais) ;
   le mot de passe reconnu ouvre directement l'environnement correspondant (Espace Admin selon le compte, ou espace du personnel selon le rôle). */
function gcxOpen(){closeModal();const old=G('gcx');if(old)old.remove();
 if(!G('gcxCss')){const st=document.createElement('style');st.id='gcxCss';st.textContent=GCX_CSS;document.head.appendChild(st)}
 const o=document.createElement('div');o.id='gcx';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Connexion GEGISS');
 o.innerHTML=`<h1 class="page-title">Connexion GEGISS<small>Église adventiste du 7ᵉ jour</small></h1>
 <div class="login-circle" id="gcxBox">
  <div class="success-msg" id="gcxOk" aria-live="polite"><div class="check-circle">✓</div><h2 id="gcxOkT"></h2><p id="gcxOkP"></p></div>
  <form class="form-content" id="gcxForm" novalidate autocomplete="off">
   <h2>RESPONSABLE FÉDÉRAL</h2>
   <p class="hint" id="gcxHint" role="alert">Identifiant et mot de passe professionnels.</p>
   <div class="input-group" id="gcxG1"><input type="text" id="gcxU" placeholder="Identifiant" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="80"></div>
   <div class="input-group" id="gcxGe" style="display:none"><input type="email" id="gcxE" placeholder="Adresse e-mail du compte" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="150"></div>
   <div class="input-group" id="gcxGc"><input type="password" id="gcxC" placeholder="Mot de passe" autocomplete="current-password" maxlength="120"><button type="button" class="toggle-pw" id="gcxEye" aria-label="Afficher le mot de passe" title="Afficher / masquer">👁</button></div>
   <button type="submit" class="btn-submit" id="gcxBtn">Se connecter</button>
   <p class="links"><a href="#" data-gcx="back">← Changer de profil</a> · <a href="#" data-gcx="home">Accueil</a></p>
  </form></div>
 <p class="foot">GEGISS · Gouvernance, transparence, contrôle et modernisation</p>`;
 document.body.appendChild(o);const ro=document.documentElement,ov0=ro.style.overflow;ro.style.overflow='hidden';
 const $=id=>G(id);let busy=false;
 const close=()=>{o.remove();ro.style.overflow=ov0;document.removeEventListener('keydown',onKey,true)};
 const onKey=e=>{if(!document.contains(o))return;if(e.key==='Escape'){e.preventDefault();close();chooser()}};document.addEventListener('keydown',onKey,true);
 const hint=t=>{$('gcxHint').textContent=t||''};
 const flag=id=>{const g=$(id);if(!g)return;g.classList.remove('error');void g.offsetWidth;g.classList.add('error');setTimeout(()=>g.classList.remove('error'),600)};
 const ok=(t,p,next)=>{$('gcxOkT').textContent=t;$('gcxOkP').textContent=p;$('gcxBox').classList.add('done');setTimeout(()=>{close();next()},1100)};
 o.querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>hint('')));
 $('gcxEye').addEventListener('click',()=>{const c=$('gcxC'),s=c.type==='password';c.type=s?'text':'password';c.focus()});
 o.addEventListener('click',e=>{const a=e.target.closest('[data-gcx]');if(!a)return;e.preventDefault();close();if(a.dataset.gcx==='back')chooser();else{clearModeIfVisitor();render();window.scrollTo(0,0)}});
 const needMail=m=>{$('gcxGe').style.display='block';if(m)hint(m)};
 const kick=m=>{busy=true;$('gcxBtn').disabled=true;hint(m);setTimeout(()=>{close();clearMode();render();window.scrollTo(0,0);toast(m)},2600)};
 $('gcxU').addEventListener('change',async()=>{const v=$('gcxU').value.trim();if(!v)return;const st=await fedState(v);if(st.bloque)return kick('Accès fédéral bloqué pour des raisons de sécurité. Seul le super administrateur peut le rétablir.');if(st.minutes>0)return kick('Accès suspendu : réessayez dans '+st.minutes+' minute(s).');if(st.etape>=1)needMail('Par sécurité, renseignez aussi l’adresse e-mail du compte.')});
 $('gcxForm').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const id=$('gcxU').value.trim(),pw=$('gcxC').value,em=$('gcxE').value.trim();
  if(!id){flag('gcxG1');hint('Saisissez votre identifiant.');$('gcxU').focus();return}
  if(!pw){flag('gcxGc');hint('Saisissez votre mot de passe.');$('gcxC').focus();return}
  if($('gcxGe').style.display!=='none'&&!ptMail(em)){flag('gcxGe');hint('Saisissez l’adresse e-mail du compte.');$('gcxE').focus();return}
  busy=true;$('gcxBtn').disabled=true;const r=await fedVerifyX(id,pw,em);busy=false;$('gcxBtn').disabled=false;
  if(r.need_email){$('gcxC').value='';needMail(r.err);$('gcxE').focus();return}
  if(r.ok){busy=true;$('gcxBtn').disabled=true;$('gcxC').value='';$('gcxU').value='';$('gcxE').value='';
   MEM.member=null;MEM.fed={kind:r.kind,id:r.id,nom:r.nom,fed:r.fed,role:r.role,login:id};MEM.pw=pw;MEM.pwT=NOW();setMode('federal');
   LOG('Portail : connexion responsable fédéral vérifiée (page GEGISS Connexion)',r.nom,r.role);
   return ok('Mot de passe reconnu','Ouverture de votre environnement : '+r.role+'…',()=>{const x=G('gpBar');if(x)x.remove();openAdmin()})}
  if(r.staff){/* compte du personnel d'église (mot de passe juste) : connexion habituelle, environnement selon le rôle */
   busy=true;$('gcxBtn').disabled=true;$('gcxC').value='';$('gcxU').value='';$('gcxE').value='';
   LOG('Portail : compte du personnel reconnu depuis la page GEGISS Connexion',id,'Portail public');
   return ok('Mot de passe reconnu','Ouverture de votre espace…',()=>{clearMode();const x=G('gpBar');if(x)x.remove();safe(()=>loginUI0());setTimeout(()=>{const l=G('lg'),p=G('pw');if(l&&p){l.value=id;p.value=pw;safe(()=>window.login())}},60)})}
  $('gcxC').value='';flag('gcxGc');hint(r.err);if(r.kick){$('gcxE').value='';kick(r.err)}});
 setTimeout(()=>{const f=$('gcxU');if(f&&window.innerWidth>760)f.focus({preventScroll:true})},120)}

/* Membre : page « GEGISS CONNEXION » (GEGISS_connexion_2.html, lampe et onglets) intégrée en calque ; code à 4 chiffres vérifié par memberVerify */
const GCX2_CSS=`#gcx2{
  --bg:#07080b; --card:#171a22; --field:#20242f; --line:#2b303d;
  --txt:#eceef3; --muted:#8a90a0; --gold:#d9a94f; --gold2:#f0c878; --warm:255,200,110;
}
#gcx2 *{box-sizing:border-box;margin:0;padding:0}
#gcx2{position:fixed;inset:0;z-index:100000;overflow:auto;
  min-height:100%;overflow-x:hidden;background:var(--bg);color:var(--txt);
  font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;align-items:center;justify-content:center;
}
#gcx2 .ambient-glow{
  position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity 1.2s ease;
  background:radial-gradient(ellipse 60% 55% at 28% 48%,rgba(var(--warm),.22),transparent 70%),
             radial-gradient(ellipse 50% 50% at 72% 50%,rgba(var(--warm),.07),transparent 70%);
}
#gcx2.on .ambient-glow{opacity:1}
#gcx2 #g2_dust{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:.35;transition:opacity 1.2s}
#gcx2.on #g2_dust{opacity:1}
#gcx2 .stage{
  position:relative;z-index:2;width:min(1000px,100%);min-height:100vh;padding:24px 20px;
  display:grid;grid-template-columns:1fr minmax(300px,380px);align-items:center;gap:clamp(20px,5vw,70px);
}
#gcx2 .lamp-wrap{position:relative;display:flex;justify-content:center;align-items:center;min-height:440px}
#gcx2 .lamp{width:min(100%,320px);height:auto;overflow:visible;user-select:none;-webkit-user-select:none}
#gcx2 .lamp .cone{opacity:0;transition:opacity .9s ease}
#gcx2.on .lamp .cone{opacity:1}
#gcx2 .lamp .bulb{fill:#4a4338;transition:fill .5s,filter .5s}
#gcx2.on .lamp .bulb{fill:#ffe2a0;filter:drop-shadow(0 0 14px rgba(255,205,120,.95))}
#gcx2 .lamp .rim{stroke:#7d6a3f;transition:stroke .5s,filter .5s}
#gcx2.on .lamp .rim{stroke:#ffd48a;filter:drop-shadow(0 0 6px rgba(255,200,110,.9))}
#gcx2 .lamp .shade{fill:url(#g2_shadeG)}
#gcx2 .string-knob{cursor:grab;touch-action:none}
#gcx2 .string-knob:active{cursor:grabbing}
#gcx2 .string-knob .halo{fill:rgba(255,80,70,.0);transition:fill .3s}
#gcx2 .string-knob:hover .halo{fill:rgba(255,80,70,.22)}
#gcx2 .lamp-wrap{flex-direction:column;gap:10px}
#gcx2 .lamp-hint{
  position:static;
  font-size:.62rem;letter-spacing:.04em;color:#c9cdd8;background:rgba(255,255,255,.06);
  border:1px solid rgba(255,255,255,.1);padding:4px 10px;border-radius:6px;white-space:nowrap;pointer-events:none;
}
#gcx2 .card{
  position:relative;background:linear-gradient(180deg,#1b1e27,var(--card));border:1px solid var(--line);
  border-radius:20px;padding:30px 26px 24px;box-shadow:0 30px 70px -20px rgba(0,0,0,.8);
  opacity:.0;transform:translateY(14px) scale(.98);filter:blur(6px);pointer-events:none;
  transition:opacity .9s ease .25s,transform .9s cubic-bezier(.2,.8,.2,1) .25s,filter .9s ease .25s;
}
#gcx2.on .card{opacity:1;transform:none;filter:none;pointer-events:auto}
#gcx2 .card h1{font-size:1.45rem;font-weight:800;letter-spacing:-.01em}
#gcx2 .card .sub{font-size:.78rem;color:var(--muted);margin:4px 0 20px}
#gcx2 .tabs{display:grid;grid-template-columns:1fr 1fr;background:#12141b;border-radius:10px;padding:3px;margin-bottom:20px;position:relative}
#gcx2 .tabs button{position:relative;z-index:1;border:0;background:none;color:var(--muted);font-weight:600;font-size:.76rem;font-family:inherit;padding:9px 0;border-radius:8px;cursor:pointer;transition:color .25s}
#gcx2 .tabs button.sel{color:#fff}
#gcx2 .tabs .pill{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);background:#2a2f3c;border-radius:8px;transition:transform .3s cubic-bezier(.2,.8,.2,1)}
#gcx2 .tabs.signup .pill{transform:translateX(100%)}
#gcx2 .pane{display:none}
#gcx2 .pane.show{display:block;animation:g2fade .35s ease}
@keyframes g2fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
#gcx2 label{display:flex;justify-content:space-between;align-items:center;font-size:.7rem;font-weight:600;color:#c4c8d3;margin:0 0 6px}
#gcx2 label a{color:var(--gold);text-decoration:none;font-weight:600}
#gcx2 label a:hover{text-decoration:underline}
#gcx2 .field{position:relative;margin-bottom:14px}
#gcx2 .field .ic{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;color:#6f7686;pointer-events:none}
#gcx2 .field input{
  width:100%;height:42px;border:1px solid transparent;border-radius:9px;background:var(--field);color:var(--txt);
  font-weight:500;font-size:.8rem;font-family:inherit;padding:0 38px 0 36px;outline:0;transition:border-color .2s,box-shadow .2s;
}
#gcx2 .field input::placeholder{color:#5f6676}
#gcx2 .field input:focus{border-color:rgba(217,169,79,.75);box-shadow:0 0 0 3px rgba(217,169,79,.15)}
#gcx2 .field.err input{border-color:#d8564f;box-shadow:0 0 0 3px rgba(216,86,79,.15)}
#gcx2 .eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:28px;height:28px;border:0;background:none;color:#6f7686;cursor:pointer;display:grid;place-items:center;border-radius:6px}
#gcx2 .eye:hover{color:var(--gold2)}
#gcx2 .eye svg{width:16px;height:16px}
#gcx2 .remember{display:flex;justify-content:flex-start!important;align-items:center;gap:8px;font-size:.72rem;color:#c4c8d3;margin:2px 0 16px;cursor:pointer;user-select:none}
#gcx2 .remember input{position:absolute;opacity:0;pointer-events:none}
#gcx2 .remember .box{width:16px;height:16px;border-radius:4px;border:1.5px solid #4a5060;display:grid;place-items:center;transition:all .2s}
#gcx2 .remember input:checked+.box{background:var(--gold);border-color:var(--gold)}
#gcx2 .remember .box::after{content:"";width:8px;height:4px;border:2px solid #1b1608;border-top:0;border-right:0;transform:rotate(-45deg) scale(0);margin-top:-2px;transition:transform .2s}
#gcx2 .remember input:checked+.box::after{transform:rotate(-45deg) scale(1)}
#gcx2 .remember input:focus-visible+.box{box-shadow:0 0 0 3px rgba(217,169,79,.3)}
#gcx2 .msg{min-height:1.1em;font-size:.72rem;color:#ee7d76;margin:-4px 0 10px;font-weight:600}
#gcx2 .msg.ok{color:#7bd49b}
#gcx2 .btn{
  width:100%;height:44px;border:0;border-radius:10px;cursor:pointer;
  background:linear-gradient(180deg,var(--gold2),var(--gold));color:#231a06;
  font-weight:800;font-size:.85rem;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:8px;
  box-shadow:0 10px 24px -10px rgba(217,169,79,.7);transition:transform .2s,box-shadow .2s,filter .2s;
}
#gcx2 .btn:hover{transform:translateY(-1px);filter:brightness(1.05)}
#gcx2 .btn:active{transform:translateY(1px)}
#gcx2 .btn[disabled]{opacity:.75;cursor:progress}
#gcx2 .or{margin:18px 0 12px;text-align:center;font-size:.6rem;letter-spacing:.16em;color:#667;position:relative}
#gcx2 .or span{background:var(--card);padding:0 10px;position:relative;z-index:1}
#gcx2 .or::before{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:var(--line)}
#gcx2 .social{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#gcx2 .social button{height:40px;border-radius:9px;border:1px solid var(--line);background:#1d212b;color:#cfd3de;cursor:pointer;display:grid;place-items:center;transition:background .2s,border-color .2s,transform .2s}
#gcx2 .social button:hover{background:#262b37;border-color:#3a4050;transform:translateY(-1px)}
#gcx2 .social svg{width:18px;height:18px}
#gcx2 .done{display:none;text-align:center;padding:30px 0 10px}
#gcx2 .card.ok .tabs,#gcx2 .card.ok .pane,#gcx2 .card.ok .or,#gcx2 .card.ok .social,#gcx2 .card.ok h1,#gcx2 .card.ok .sub{display:none}
#gcx2 .card.ok .done{display:block;animation:g2fade .5s ease}
#gcx2 .done .chk{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:rgba(123,212,155,.12);border:1.5px solid #7bd49b;color:#7bd49b;font-size:1.8rem;animation:g2pop .6s cubic-bezier(.2,1.4,.4,1)}
@keyframes g2pop{from{transform:scale(.3)}to{transform:scale(1)}}
#gcx2 .done h2{font-size:1.3rem;margin-bottom:4px}
#gcx2 .done p{font-size:.8rem;color:var(--muted)}
#gcx2 .done button{margin-top:18px;border:1px solid var(--line);background:#1d212b;color:#cfd3de;padding:9px 18px;border-radius:9px;font-weight:600;font-size:.75rem;font-family:inherit;cursor:pointer}
#gcx2 .brand{position:fixed;left:18px;top:14px;z-index:3;font-size:.7rem;font-weight:700;letter-spacing:.16em;color:#9aa0ae}
#gcx2 .brand b{color:var(--gold)}
@media (max-width:760px){#gcx2 .stage{grid-template-columns:1fr;gap:0;padding-top:56px}#gcx2 .lamp-wrap{min-height:300px}#gcx2 .lamp{width:min(60%,210px)}#gcx2 .card{width:min(100%,400px);margin:0 auto 24px}}
@media (prefers-reduced-motion:reduce){#gcx2 *{transition:none!important;animation:none!important}}

#gcx2 .g2links{text-align:center;margin:14px 0 0;font-size:13px}#gcx2 .g2links a{color:inherit;opacity:.85;text-decoration:underline}#gcx2 .card.ok .g2links{display:none}#gcx2 h1,#gcx2 h2,#gcx2 p,#gcx2 input,#gcx2 button,#gcx2 label,#gcx2 a{font-family:inherit}#gcx2 canvas{position:fixed;inset:0;pointer-events:none}
`;
const GCX2_HTML=`
<div class="ambient-glow"></div>
<canvas id="g2_dust"></canvas>
<div class="brand">GEGISS <b>·</b> CONNEXION</div>

<main class="stage">

  <!-- LAMPE -->
  <section class="lamp-wrap" aria-label="Lampe interactive">
    <svg class="lamp" id="g2_lamp" viewBox="0 0 260 430" role="img" aria-label="Lampe de bureau : tirez la cordelette pour l’allumer">
      <defs>
        <linearGradient id="g2_shadeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b3f4a"/><stop offset="1" stop-color="#15171d"/></linearGradient>
        <linearGradient id="g2_armG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4f5c"/><stop offset="1" stop-color="#22252d"/></linearGradient>
        <radialGradient id="g2_baseG" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#2b2e37"/><stop offset="1" stop-color="#0f1015"/></radialGradient>
        <linearGradient id="g2_coneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
        <radialGradient id="g2_jointG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe3a6"/><stop offset="1" stop-color="#a97a22"/></radialGradient>
      </defs>
      <!-- faisceau -->
      <polygon class="cone" points="62,176 148,150 258,430 -20,430" fill="url(#g2_coneG)"/>
      <!-- base -->
      <ellipse cx="120" cy="408" rx="62" ry="12" fill="url(#g2_baseG)"/>
      <ellipse cx="120" cy="403" rx="46" ry="8" fill="#1a1c23"/>
      <!-- bras -->
      <path d="M118 400 L64 300" stroke="url(#g2_armG)" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M64 300 L112 196" stroke="url(#g2_armG)" stroke-width="6" stroke-linecap="round" fill="none"/>
      <circle cx="118" cy="400" r="9" fill="url(#g2_jointG)"/>
      <circle cx="64" cy="300" r="9" fill="url(#g2_jointG)"/>
      <!-- abat-jour -->
      <g transform="rotate(-12 105 150)">
        <ellipse class="bulb" cx="105" cy="168" rx="12" ry="10"/>
        <path class="shade" d="M52 176 C52 108 78 82 112 82 C146 82 160 120 162 176 Z"/>
        <path d="M58 150 C66 112 86 92 112 90" stroke="rgba(255,255,255,.08)" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse class="rim" cx="107" cy="176" rx="55" ry="7" fill="#0c0d11" stroke-width="2"/>
      </g>
      <circle cx="112" cy="196" r="8" fill="url(#g2_jointG)"/>
      <!-- cordelette -->
      <line id="g2_stringLine" x1="150" y1="170" x2="150" y2="240" stroke="#d9a94f" stroke-width="1.6"/>
      <g class="string-knob" id="g2_knob" tabindex="0" role="button" aria-label="Tirer la cordelette">
        <circle class="halo" cx="150" cy="240" r="20"/>
        <circle id="g2_knobDot" cx="150" cy="240" r="8" fill="#0f1015" stroke="#e5483c" stroke-width="3"/>
      </g>
    </svg>
    <div class="lamp-hint" id="g2_lampHint">Tirez la cordelette pour allumer</div>
  </section>

  <!-- CARTE -->
  <section class="card" id="g2_card" aria-live="polite">
    <h1>Bienvenue</h1>
    <p class="sub">Espace membre : saisissez votre code à 6 chiffres</p>

    <div class="tabs" id="g2_tabs" role="tablist">
      <span class="pill"></span>
      <button type="button" class="sel" data-tab="in" role="tab" aria-selected="true">Connexion</button>
      <button type="button" data-tab="up" role="tab" aria-selected="false">Réinitialisation</button>
    </div>

    <!-- Connexion -->
    <form class="pane show" id="g2_paneIn" novalidate>
      <label for="g2_u">Nom complet</label>
      <div class="field" id="g2_fU">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>
        <input id="g2_u" type="text" placeholder="Votre nom complet" autocomplete="name" maxlength="80">
      </div>
      <label for="g2_t">Téléphone GEGISS</label>
      <div class="field" id="g2_fT">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>
        <input id="g2_t" type="tel" placeholder="Votre téléphone GEGISS" autocomplete="tel" maxlength="30">
      </div>
      <label for="g2_p">Code membre <a href="#" id="g2_forgot">Oublié ?</a></label>
      <div class="field" id="g2_fP">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
        <input id="g2_p" type="password" placeholder="Code à 6 chiffres" autocomplete="one-time-code" inputmode="numeric" maxlength="6">
        <button type="button" class="eye" data-eye="g2_p" aria-label="Afficher le mot de passe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
      </div>
      <p class="msg" id="g2_msgIn" role="alert"></p>
      <button class="btn" type="submit" id="g2_btnIn">Se connecter <span aria-hidden="true">→</span></button>
      <button class="btn" type="button" id="g2_btnScan" style="margin-top:8px;background:transparent;border:1px solid currentColor">📷 Scanner ma carte</button>
    </form>

    <!-- Réinitialisation -->
    <form class="pane" id="g2_paneUp" novalidate>
      <label for="g2_n">Nom complet</label>
      <div class="field" id="g2_fN">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>
        <input id="g2_n" type="text" placeholder="Votre nom complet" autocomplete="name" maxlength="150">
      </div>
      <label for="g2_e">Adresse e-mail</label>
      <div class="field" id="g2_fE">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
        <input id="g2_e" type="email" placeholder="nom@exemple.com" autocomplete="email" maxlength="150">
      </div>
      <label for="g2_tr">Numéro de téléphone GEGISS</label>
      <div class="field" id="g2_fTr">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>
        <input id="g2_tr" type="tel" placeholder="Votre téléphone GEGISS" autocomplete="tel" maxlength="30">
      </div>
      <p class="msg" id="g2_msgUp" role="alert"></p>
      <button class="btn" type="submit" id="g2_btnUp">Recevoir mon nouveau code <span aria-hidden="true">→</span></button>
    </form>

    <!-- Petit formulaire « Google » : e-mail + code à 6 chiffres -->
    <form class="pane" id="g2_paneG" novalidate>
      <label for="g2_ge">Adresse e-mail</label>
      <div class="field" id="g2_fGe">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
        <input id="g2_ge" type="email" placeholder="nom@exemple.com" autocomplete="email" maxlength="150">
      </div>
      <label for="g2_gp">Code membre (6 chiffres)</label>
      <div class="field" id="g2_fGp">
        <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
        <input id="g2_gp" type="password" placeholder="Code à 6 chiffres" autocomplete="one-time-code" inputmode="numeric" maxlength="6">
      </div>
      <p class="msg" id="g2_msgG" role="alert"></p>
      <button class="btn" type="submit" id="g2_btnG">Valider <span aria-hidden="true">→</span></button>
      <p class="g2links"><a href="#" id="g2_gcancel">← Retour à la connexion</a></p>
    </form>

    <div class="or"><span>OU CONTINUER AVEC</span></div>
    <div class="social">
      <button type="button" data-soc="Google" aria-label="Google"><svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8a6 6 0 010-12c1.9 0 3.1.8 3.8 1.5l2.6-2.5A9.6 9.6 0 0012 2.4a9.6 9.6 0 100 19.2c5.5 0 9.2-3.9 9.2-9.3 0-.6-.1-1.1-.2-1.6z"/></svg></button>
      <button type="button" data-soc="GitHub" aria-label="Espace chorale" title="Espace chorale"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.22.66-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02A9.58 9.58 0 0 1 12 6.8c.85 0 1.7.11 2.5.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.58.67.5A10 10 0 0 0 22 12 10 10 0 0 0 12 2z"/></svg></button>
      <button type="button" data-soc="Apple" aria-label="Espace École du Sabbat" title="Espace École du Sabbat"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.400 2-3.500 2.100-3.600-1.200-1.700-3-1.900-3.600-1.900-1.500-.2-3 .9-3.800.9s-2-.9-3.300-.9c-1.700 0-3.300 1-4.200 2.500-1.800 3.100-.5 7.700 1.300 10.200.9 1.200 1.900 2.600 3.200 2.500 1.300-.1 1.800-.8 3.300-.8s2 .8 3.300.8c1.400 0 2.300-1.200 3.100-2.500 1-1.400 1.400-2.800 1.400-2.900-.1 0-2.800-1.100-2.800-4.300zM14 5.500c.7-.8 1.200-2 1-3.200-1 0-2.300.7-3 1.500-.7.700-1.200 1.900-1.100 3 1.200.1 2.400-.6 3.100-1.300z"/></svg></button>
    </div>

    <p class="g2links"><a href="#" data-g2="back">← Changer de profil</a> · <a href="#" data-g2="home">Accueil</a></p>
    <div class="done" id="g2_done">
      <div class="chk">✓</div>
      <h2 id="g2_doneT">Bienvenue !</h2>
      <p id="g2_doneP">Code correct</p>
      
    </div>
  </section>
</main>

`;
function gcx2Run(root,api){
(function(){
  "use strict";
  
  var $ = function(id){return root.querySelector("#"+id)};
  var body=root;

  /* ---------- lampe ---------- */
  var knob=$("g2_knob"), line=$("g2_stringLine"), dot=$("g2_knobDot"), halo=knob.querySelector(".halo"), hint=$("g2_lampHint");
  var restY=240, dy=0, drag=false, startY=0, moved=0;
  function setPull(v){
    dy=v; line.setAttribute("y2",restY+v); dot.setAttribute("cy",restY+v); halo.setAttribute("cy",restY+v);
  }
  function toggle(){
    body.classList.toggle("on");
    var on=body.classList.contains("on");
    hint.textContent = on ? "Tirez pour éteindre" : "Tirez la cordelette pour allumer";
    if(on) setTimeout(function(){var i=$("g2_u"); if(i && window.innerWidth>760) i.focus({preventScroll:true})},1100);
  }
  function release(){
    var v=dy; var t0=performance.now();
    (function bounce(t){
      var k=Math.min(1,(t-t0)/380), e=1-Math.pow(1-k,3);
      setPull(v*(1-e)-Math.sin(k*Math.PI*2)*6*(1-k));
      if(k<1) requestAnimationFrame(bounce); else setPull(0);
    })(t0);
  }
  knob.addEventListener("pointerdown",function(e){drag=true;startY=e.clientY;moved=0;knob.setPointerCapture(e.pointerId);e.preventDefault()});
  knob.addEventListener("pointermove",function(e){
    if(!drag)return; var d=Math.max(0,Math.min(46,(e.clientY-startY)*0.9)); moved=Math.max(moved,d); setPull(d);
  });
  function up(){ if(!drag)return; drag=false; if(moved>16||moved<3) toggle(); release(); }
  knob.addEventListener("pointerup",up); knob.addEventListener("pointercancel",function(){drag=false;release()});
  knob.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){e.preventDefault();setPull(30);toggle();setTimeout(release,120)} });

  /* ---------- poussière lumineuse ---------- */
  var cv=$("g2_dust"), cx=cv.getContext("2d"), W=0,H=0, P=[];
  function size(){ var r=window.devicePixelRatio||1; W=cv.width=innerWidth*r; H=cv.height=innerHeight*r; }
  size(); window.addEventListener("resize",size);
  for(var i=0;i<60;i++)P.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.4,vx:(Math.random()-.5)*.00008,vy:-Math.random()*.00012-.00003,a:Math.random()*.6+.2,t:Math.random()*6});
  var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame(){
    if(!root.isConnected){window.removeEventListener("resize",size);return}
    cx.clearRect(0,0,W,H);
    for(var i=0;i<P.length;i++){
      var p=P[i]; p.t+=.015; if(!reduce){p.x+=p.vx+Math.sin(p.t)*.00006; p.y+=p.vy}
      if(p.y<-.02)p.y=1.02; if(p.x<-.02)p.x=1.02; if(p.x>1.02)p.x=-.02;
      cx.beginPath(); cx.fillStyle="rgba(255,214,150,"+(p.a*(.5+.5*Math.sin(p.t*2)))+")";
      cx.arc(p.x*W,p.y*H,p.r*(window.devicePixelRatio||1),0,6.283); cx.fill();
    }
    requestAnimationFrame(frame);
  }
  frame();

  /* ---------- onglets : Connexion / Réinitialisation / petit formulaire Google ---------- */
  var tabs=$("g2_tabs"), fails=0, gfails=0;
  function pane(name){
    tabs.classList.toggle("signup",name==="up");
    [].forEach.call(tabs.querySelectorAll("button"),function(x){var s=(name==="in"&&x.dataset.tab==="in")||(name==="up"&&x.dataset.tab==="up");x.classList.toggle("sel",s);x.setAttribute("aria-selected",String(s))});
    $("g2_paneIn").classList.toggle("show",name==="in"); $("g2_paneUp").classList.toggle("show",name==="up"); $("g2_paneG").classList.toggle("show",name==="g");
  }
  tabs.addEventListener("click",function(e){var b=e.target.closest("button[data-tab]"); if(!b)return; pane(b.dataset.tab)});

  /* ---------- œil ---------- */
  root.addEventListener("click",function(e){
    var b=e.target.closest(".eye"); if(!b)return;
    var i=$(b.dataset.eye); i.type=i.type==="password"?"text":"password";
    b.style.color=i.type==="text"?"var(--gold2)":""; i.focus();
  });

  /* ---------- utilitaires ---------- */
  function err(id,on){var f=$(id); if(f)f.classList.toggle("err",!!on)}
  function msg(id,t,ok){var m=$(id); m.textContent=t||""; m.classList.toggle("ok",!!ok)}
  function success(title,sub){$("g2_doneT").textContent=title;$("g2_doneP").textContent=sub;$("g2_card").classList.add("ok")}
  function clearAll(){["g2_u","g2_t","g2_p","g2_n","g2_e","g2_tr","g2_ge","g2_gp"].forEach(function(i){var x=$(i);if(x)x.value=""});["g2_msgIn","g2_msgUp","g2_msgG"].forEach(function(i){msg(i,"")});fails=0;gfails=0}
  function toReset(m){fails=0;gfails=0;msg("g2_msgIn","");msg("g2_msgG","");$("g2_n").value=$("g2_n").value||$("g2_u").value;$("g2_tr").value=$("g2_tr").value||$("g2_t").value;["g2_p","g2_gp"].forEach(function(i){$(i).value=""});$("g2_btnIn").disabled=false;$("g2_btnG").disabled=false;pane("up");msg("g2_msgUp",m,false);$("g2_e").focus()}
  var RS="Trois essais incorrects. Réinitialisez votre code : renseignez les informations ci-dessous, un nouveau code à 6 chiffres sera envoyé à votre adresse e-mail.";
  [["g2_u","g2_fU"],["g2_t","g2_fT"],["g2_p","g2_fP"],["g2_n","g2_fN"],["g2_e","g2_fE"],["g2_tr","g2_fTr"],["g2_ge","g2_fGe"],["g2_gp","g2_fGp"]].forEach(function(a){
    $(a[0]).addEventListener("input",function(){err(a[1],false);msg("g2_msgIn","");msg("g2_msgUp","");msg("g2_msgG","")});
  });
  ["g2_p","g2_gp"].forEach(function(i){$(i).addEventListener("input",function(e){e.target.value=e.target.value.replace(/\D/g,"").slice(0,6)})});

  /* ---------- connexion membre : vérification par le serveur (3 essais, puis réinitialisation) ---------- */
  function fin(r,box,btn,idf,cnt){
    if(r&&r.ok){clearAll();success("Code correct","Ouverture de votre page membre…");setTimeout(api.next,1200);return}
    btn.disabled=false;err(idf,true);
    if(r&&(r.verrou||r.bad)){var n=cnt();if(n>=3||r.verrou){toReset(RS);return}msg(box,((r&&r.err)||"Erreur. Réessayez.")+" Il vous reste "+(3-n)+" essai(s).");return}
    msg(box,(r&&r.err)||"Erreur. Réessayez.");
  }
  $("g2_paneIn").addEventListener("submit",function(e){
    e.preventDefault();
    var u=$("g2_u").value.trim(), t=$("g2_t").value.trim(), p=$("g2_p").value;
    err("g2_fU",!u); err("g2_fT",!t);
    if(!u||!t){ msg("g2_msgIn","Renseignez votre nom complet et votre téléphone GEGISS."); return }
    if(!/^\d{6}$/.test(p)){ err("g2_fP",true); msg("g2_msgIn","Saisissez votre code membre (6 chiffres)."); return }
    var b=$("g2_btnIn"); b.disabled=true; msg("g2_msgIn","Vérification…",true);
    Promise.resolve(api.verify(u,t,p)).then(function(r){ $("g2_p").value=""; fin(r,"g2_msgIn",b,"g2_fP",function(){return ++fails}) });
  });
  $("g2_paneUp").addEventListener("submit",function(e){
    e.preventDefault();
    var n=$("g2_n").value.trim(), m=$("g2_e").value.trim(), t=$("g2_tr").value.trim();
    err("g2_fN",!n); err("g2_fE",!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)); err("g2_fTr",t.replace(/\D/g,"").length<6);
    if(!n||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)||t.replace(/\D/g,"").length<6){ msg("g2_msgUp","Renseignez votre nom complet, une adresse e-mail valide et votre téléphone GEGISS."); return }
    var b=$("g2_btnUp"); b.disabled=true; msg("g2_msgUp","Vérification…",true);
    Promise.resolve(api.reset(n,m,t)).then(function(r){ b.disabled=false;
      if(r&&r.ok){ var txt=r.msg; ["g2_n","g2_e","g2_tr"].forEach(function(i){$(i).value=""}); pane("in"); msg("g2_msgIn",txt,true) }
      else msg("g2_msgUp",(r&&r.err)||"Erreur. Réessayez.");
    });
  });
  $("g2_paneG").addEventListener("submit",function(e){
    e.preventDefault();
    var m=$("g2_ge").value.trim(), p=$("g2_gp").value;
    err("g2_fGe",!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m));
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)){ msg("g2_msgG","Saisissez une adresse e-mail valide."); return }
    if(!/^\d{6}$/.test(p)){ err("g2_fGp",true); msg("g2_msgG","Saisissez votre code membre (6 chiffres)."); return }
    var b=$("g2_btnG"); b.disabled=true; msg("g2_msgG","Vérification…",true);
    Promise.resolve(api.verifyEmail(m,p)).then(function(r){ $("g2_gp").value=""; fin(r,"g2_msgG",b,"g2_fGp",function(){return ++gfails}) });
  });
  root.addEventListener("click",function(e){var a=e.target.closest("[data-g2]");if(!a)return;e.preventDefault();api[a.dataset.g2==="back"?"back":"home"]()});
  root.addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();api.back()}});
  $("g2_forgot").addEventListener("click",function(e){e.preventDefault();pane("up")});
  $("g2_gcancel").addEventListener("click",function(e){e.preventDefault();pane("in")});
  root.querySelectorAll("[data-soc]").forEach(function(b){
    b.addEventListener("click",function(){
      if(b.dataset.soc==="Google"){pane("g");$("g2_ge").focus();return}
      if(b.dataset.soc==="GitHub"&&window.PXSP){window.PXSP.open("chorale");return}
      if(b.dataset.soc==="Apple"&&window.PXSP){window.PXSP.open("ecole");return}
      var m=$("g2_paneUp").classList.contains("show")?"g2_msgUp":"g2_msgIn";
      msg(m,"Connexion via "+b.dataset.soc+" non disponible pour le moment.") });
  });
})();
}
window.__gcx2Open=function(){gcx2Open()};
function gcx2Open(){closeModal();const old=G('gcx2');if(old)old.remove();
 if(!G('gcx2Css')){const st=document.createElement('style');st.id='gcx2Css';st.textContent=GCX2_CSS;document.head.appendChild(st)}
 if(!G('gcx2Fonts')){const l=document.createElement('link');l.id='gcx2Fonts';l.rel='stylesheet';l.href='assets/fonts/plus-jakarta-sans.css';document.head.appendChild(l)}
 const root=document.createElement('div');root.id='gcx2';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','GEGISS Connexion');root.innerHTML=GCX2_HTML;
 document.body.appendChild(root);const ro=document.documentElement,ov0=ro.style.overflow;ro.style.overflow='hidden';
 const close=()=>{root.remove();ro.style.overflow=ov0};
 const api={
  verify:async(nom,tel,code)=>{const r=await memberLoginX(nom,tel,code);if(!r.ok)return {err:r.err,bad:r.bad,verrou:r.verrou};MEM.fed=null;wipePw();MEM.member=r.id;setMode('member');window.__mbOpened=false;if(r.srv&&window.__mbLogin){const o=await window.__mbLogin(r.church_id,r.tel||tel,code);window.__mbOpened=!!(o&&o.ok)}return {ok:1}},
  verifyEmail:async(email,code)=>{const r=await memberEmailLoginX(email,code);if(!r.ok)return {err:r.err,bad:r.bad,verrou:r.verrou};MEM.fed=null;wipePw();MEM.member=r.id;setMode('member');window.__mbOpened=false;if(r.srv&&window.__mbLogin){const o=await window.__mbLogin(r.church_id,r.tel||'',code);window.__mbOpened=!!(o&&o.ok)}return {ok:1}},
  reset:(n,e,t)=>memberResetX(n,e,t),
  next:()=>{close();safe(()=>{const x=G('gpBar');if(x)x.remove()});if(window.__mbOpened){window.__mbOpened=false}else safe(()=>window.memberUI());safe(()=>bar('member'))},
  back:()=>{close();chooser()},
  home:()=>{close();clearModeIfVisitor();render();window.scrollTo(0,0)}};
 gcx2Run(root,api)}

/* ---------------- gardes sur les points d'entrée existants ---------------- */
const _asu0=window.adminSpaceUI;const _asu=function(){return _asu0.apply(this,arguments)};
if(typeof _asu0==='function'){const w=function(){const m=rawMode();if(!ME()&&(m==='visitor'||m==='member')){LOG('Portail : accès Espace Admin refusé ('+(m==='member'?'membre':'visiteur')+')',who(),'Portail public');toast('L’Espace Admin est réservé aux responsables autorisés.');return window.landing()}
  if(!ME()&&m==='federal'&&!fedRec()){clearMode();return render()}return _asu0.apply(this,arguments)};Object.keys(_asu0).forEach(k=>{try{w[k]=_asu0[k]}catch(e){}});w.__gp=1;window.adminSpaceUI=w}
const _aq=window.adminQueryUI;if(typeof _aq==='function'){const w=function(){const m=rawMode();if(!ME()&&!fedSess()&&(m==='visitor'||m==='member')){toast('Accès refusé.');return window.landing()}const r=_aq.apply(this,arguments);safe(()=>admEntry());return r};Object.keys(_aq).forEach(k=>{try{w[k]=_aq[k]}catch(e){}});w.__gp=1;window.adminQueryUI=w}
const _lu=window.loginUI;function loginUI0(){return _lu.apply(window,arguments)}
if(typeof _lu==='function'){const w=function(){const m=rawMode();/* V1.81 : après la fermeture de session (générique de fermeture), on revient à la page d'ACCUEIL du portail, pas à la page de connexion */if(window._gpHomeAfterOut&&!ME()){window._gpHomeAfterOut=0;clearMode();try{if(location.hash&&location.hash!=='#/')location.hash='#/'}catch(e){}window.scrollTo(0,0);return render()}if(!ME()&&m)return window.landing();return _lu.apply(this,arguments)};Object.keys(_lu).forEach(k=>{try{w[k]=_lu[k]}catch(e){}});w.__gp=1;window.loginUI=w}
const _ae=window.admExit;if(typeof _ae==='function'){const w=function(){const was=rawMode()==='federal';if(was){LOG('Portail : sortie de l’Espace Admin et déconnexion',(MEM.fed&&MEM.fed.nom)||'—','Portail public');clearMode()}const r=_ae.apply(this,arguments);if(was)safe(()=>{toast('Vous êtes déconnecté.')});return r};Object.keys(_ae).forEach(k=>{try{w[k]=_ae[k]}catch(e){}});window.admExit=w}
const _ph=window.pubHub;if(typeof _ph==='function'){const w=function(){const r=_ph.apply(this,arguments);safe(()=>{const m=mode();if(!ME()&&m){const lo=document.querySelector('#root .login');if(lo){lo.classList.add('gp-cm');bar(m);if(m!=='federal')strip(lo)}}});return r};Object.keys(_ph).forEach(k=>{try{w[k]=_ph[k]}catch(e){}});window.pubHub=w}
/* filet de sécurité : en mode visiteur / membre, aucun lien vers l'Espace Admin ou la connexion du personnel ne reste affiché */
safe(()=>{const mo=new MutationObserver(()=>{if(mo.busy)return;const m=rawMode();if(ME()||!(m==='visitor'||m==='member'))return;const r=G('root');if(!r||G('gp'))return;mo.busy=1;try{strip(r)}catch(e){}mo.takeRecords();mo.busy=0});mo.observe(document.getElementById('root')||document.body,{childList:true,subtree:true})});
/* sortie de l'application du personnel : retour à l'accueil public */
safe(()=>{const o=window.out;if(typeof o==='function'&&!o.__gp){const w=function(){const was=!!ME();clearMode();if(was){window._gpHomeAfterOut=1;setTimeout(()=>{window._gpHomeAfterOut=0},9000)}return o.apply(this,arguments)};w.__gp=1;window.out=w}});

/* ---------------- accès à la gestion depuis l'application ---------------- */
function entryCard(){if(!(canManage()||canPrayers()))return '';const P0=P(),n=(DB().prieres||[]).filter(x=>x.statut==='Nouvelle'&&prVisible(x)).length;
 if(!canManage())return `<div class="card gp-entryc" data-v49free=1><div class="gp-entry"><div><b>🙏 Demandes de prière du portail</b><br><small class="mut">Demandes reçues depuis le portail public${n?` — <b>${n} nouvelle${n>1?'s':''}</b>`:''}.</small></div><button class="pri" type="button" onclick="gpAdmin('prieres')">Voir les demandes</button></div></div>`;
 return `<div class="card gp-entryc" data-v49free=1><div class="gp-entry"><div><b>🌐 Portail public GEGISS</b><br><small class="mut">${canNews()?'Actualités, ':''}Blog, événements, encouragements, coordonnées${canPrayers()?' et demandes de prière'+(n?` — <b>${n} nouvelle${n>1?'s':''}</b>`:''):''}.</small></div><button class="pri" type="button" onclick="gpAdmin()">Gérer le portail</button></div></div>`}
safe(()=>{const o=V.accueil;if(typeof o==='function'&&!o.__gp){const w=function(){const h=o.apply(this,arguments);return typeof h==='string'?safe(()=>entryCard(),'')+h:h};w.__gp=1;V.accueil=w}});
function admEntry(){/* V1.81 : plus d'entrée « Portail public » dans l'Espace Admin (UCO / fédérations) : gestion réservée au super administrateur */const x=G('gpAdmE');if(x)x.remove()}

/* ---------------- gestion du portail (responsables autorisés) ---------------- */
function prVisible(x){const u=ME();if(!u||!canPrayers())return false;if(x.confidentiel&&!canConf())return false;if(u.role==='admin')return true;const my=N(safe(()=>curEgl(),''));return !x.egl||!my||N(x.egl)===my}
let ADM={tab:'news',edit:null};
function supPortalCard(){if(!isSup())return '';return `<div class="card" id="gpSupCard" style="border-left:5px solid #b49a55"><div class="gp-entry"><div><b>🌐 Portail public GEGISS</b><br><small class="mut">Actualités, blog, événements, encouragements, coordonnées et publication du portail. Réservé au super administrateur. Les images du portail se gèrent plus bas (« Gestion centrale des images »).</small></div><button class="pri" type="button" onclick="gpAdmin()">Gérer le portail</button></div></div>`}
safe(()=>{['superadmin','params'].forEach(k=>{const o=V[k];if(typeof o==='function'&&!o.__gpsup){const w=function(){const h=o.apply(this,arguments);return typeof h==='string'?safe(()=>supPortalCard(),'')+h:h};w.__gpsup=1;Object.keys(o).forEach(x=>{try{w[x]=o[x]}catch(e){}});V[k]=w}})});
window.gpAdmin=function(tab){if(!(canManage()||canPrayers()||canNews())){LOG('Portail : accès à la gestion refusé',who(),'Portail public');return alert('⛔ La gestion du portail est réservée aux responsables autorisés.')}
 if(tab)ADM.tab=tab;if(!canManage()&&ADM.tab!=='prieres'&&!(ADM.tab==='news'&&canNews()))ADM.tab=canNews()?'news':'prieres';if(ADM.tab==='prieres'&&!canPrayers())ADM.tab='blog';ADM.edit=null;admRender()};
function admTabs(){const T=[];if(canNews())T.push(['news','Actualités']);if(canManage())T.push(['blog','Blog'],['events','Événements'],['enc','Encouragements']);if(canPrayers())T.push(['prieres','Demandes de prière']);if(canManage())T.push(['settings','Coordonnées'],['publish','Publication']);return T}
function admRender(){const T=admTabs();if(!T.length)return closeModal();if(!T.some(t=>t[0]===ADM.tab))ADM.tab=T[0][0];
 const ov=modal(`<div class="gp-admh"><h2 id="gpDlgT">🌐 Portail public — gestion</h2><button class="gp-x" type="button" aria-label="Fermer" data-x>${IC.close}</button></div><div class="gp-tabs" role="tablist">${T.map(([k,l])=>`<button type="button" role="tab" data-t="${k}" aria-selected="${ADM.tab===k}">${l}</button>`).join('')}</div><div class="gp-admb" id="gpAdmB">${admBody()}</div>`,{cls:'gp-adm',noX:true,sticky:true});
 ov.addEventListener('click',admClick);ov.addEventListener('change',e=>{if(e.target.id==='gpAimgF')pickImg(e.target);if(e.target.id==='gpSpresF')pickPres(e.target)});
 ov.addEventListener('submit',e=>{e.preventDefault();admSave(e.target.id)})}
function guard(kind){if(kind==='prieres'?!canPrayers():kind==='news'?!canNews():!canManage()){LOG('Portail : action de gestion refusée',who(),'Portail public');alert('⛔ Action non autorisée.');closeModal();return false}return true}
const KL={news:['Actualité','actualités'],blog:['Article','articles'],events:['Événement','événements'],enc:['Encouragement','encouragements']};
function admBody(){const t=ADM.tab,p=P();
 if(t==='settings')return settingsForm();if(t==='publish')return publishView();if(t==='prieres')return prayersView();
 if(ADM.edit)return itemForm(t,ADM.edit==='new'?null:(p[t]||[]).find(x=>x.id===ADM.edit));
 const L=(p[t]||[]).slice().sort((a,b)=>String(b.pubAt||b.date||'').localeCompare(String(a.pubAt||a.date||'')));
 return `<div class="gp-row"><p class="gp-help">${t==='news'?'Actualités officielles de GEGISS. Une fois publiées, elles apparaissent automatiquement sur la page d’accueil, les plus récentes en premier.':t==='blog'?'Articles des rubriques Méditation, Enseignement et Vie chrétienne (les articles « Actualité » apparaissent aussi dans les actualités).':t==='events'?'Camp Meeting, conférences, retraites, journées de prière, baptêmes, activités communautaires, programmes spéciaux.':'Messages affichés dans la section « Encouragement spirituel ». Le plus récent apparaît sur la page d’accueil.'}</p><button class="gp-btn gp-btn-navy gp-btn-sm" type="button" data-a="new">+ ${KL[t][0]}</button></div>
 ${L.length?L.map(x=>`<div class="gp-item">${t!=='enc'?(IMG(x.img)?`<img src="${E(IMG(x.img))}" alt="">`:'<span class="gp-ph0"></span>'):''}<div class="gp-it"><b>${E(x.titre||String(x.texte||'').slice(0,80))}</b><small>${t==='news'?(x.pubAt?'Publiée le '+E(fdate(String(x.pubAt).slice(0,10))):'Non publiée'):E(fdate(x.date)||'Sans date')}${x.cat?' · '+E(x.cat):''}${x.type?' · '+E(x.type):''}${x.statut&&t==='events'?' · '+E(x.statut):''} · ${x.pub===false?'<b style="color:#b3372f">Brouillon</b>':'Publié'}</small></div><div class="gp-ia"><button class="gp-mini" type="button" data-a="edit" data-id="${E(x.id)}">Modifier</button><button class="gp-mini ko" type="button" data-a="del" data-id="${E(x.id)}">Supprimer</button></div></div>`).join(''):`<div class="gp-note" style="margin-top:14px">Aucun ${KL[t][0].toLowerCase()} pour le moment.</div>`}`}
function itemForm(t,x){x=x||{};const ck=`<label class="gp-ck"><input type="checkbox" id="gpApub" ${x.pub===false?'':'checked'}> ${t==='news'?'Valider et publier sur la page d’accueil':'Publier sur le portail'}</label>`;
 const img=t==='enc'?'':`<label for="gpAimgF">Photo (facultatif — sinon une photo du portail est utilisée)</label><input type="file" id="gpAimgF" accept="image/*"><input type="hidden" id="gpAimg" value="${E(x.img||'')}"><div id="gpAimgP" style="margin-top:8px">${IMG(x.img)?`<img src="${E(IMG(x.img))}" alt="" style="max-height:120px;border-radius:8px">`:''}</div>`;
 let f='';
 if(t==='news')f=`<label for="gpAt">Titre de l’actualité</label><input id="gpAt" maxlength="160" value="${E(x.titre||'')}" required><label for="gpAx">Contenu</label><textarea id="gpAx" style="min-height:220px" required>${E(x.contenu||'')}</textarea>${x.pubAt?`<p class="gp-help">Publiée le ${E(fdate(String(x.pubAt).slice(0,10),1))}.</p>`:''}`;
 if(t==='blog')f=`<label for="gpAt">Titre</label><input id="gpAt" maxlength="140" value="${E(x.titre||'')}" required><div class="gp-two"><div><label for="gpAc">Catégorie</label><select id="gpAc">${BLOG_CATS.filter(c=>!SOON_CATS.includes(c)||x.cat===c).map(c=>`<option ${x.cat===c?'selected':''}>${c}</option>`).join('')}</select></div><div><label for="gpAd">Date</label><input id="gpAd" type="date" value="${E(x.date||TODAY())}"></div></div><label for="gpAr">Résumé</label><textarea id="gpAr" maxlength="320" style="min-height:70px">${E(x.resume||'')}</textarea><label for="gpAx">Texte complet</label><textarea id="gpAx" style="min-height:220px">${E(x.contenu||'')}</textarea><label for="gpAa">Auteur (facultatif)</label><input id="gpAa" maxlength="80" value="${E(x.auteur||'')}">`;
 if(t==='events')f=`<label for="gpAt">Titre</label><input id="gpAt" maxlength="140" value="${E(x.titre||'')}" required><div class="gp-two"><div><label for="gpAc">Type</label><select id="gpAc">${EV_TYPES.map(c=>`<option ${x.type===c?'selected':''}>${c}</option>`).join('')}</select></div><div><label for="gpAs">Statut</label><select id="gpAs">${EV_ST.map(([c])=>`<option ${x.statut===c?'selected':''}>${c}</option>`).join('')}</select></div></div><div class="gp-two"><div><label for="gpAd">Date de début</label><input id="gpAd" type="date" value="${E(x.date||'')}"></div><div><label for="gpAf">Date de fin (facultatif)</label><input id="gpAf" type="date" value="${E(x.dateFin||'')}"></div></div><div class="gp-two"><div><label for="gpAh">Heure</label><input id="gpAh" maxlength="40" placeholder="ex. 08h30 – 12h30" value="${E(x.heure||'')}"></div><div><label for="gpAl">Lieu</label><input id="gpAl" maxlength="140" value="${E(x.lieu||'')}"></div></div><label for="gpAx">Descriptif</label><textarea id="gpAx" style="min-height:140px">${E(x.desc||'')}</textarea>`;
 if(t==='enc')f=`<label for="gpAx">Message d’encouragement</label><textarea id="gpAx" style="min-height:140px" required>${E(x.texte||'')}</textarea><div class="gp-two"><div><label for="gpAv">Verset (facultatif)</label><input id="gpAv" maxlength="220" value="${E(x.verset||'')}"></div><div><label for="gpArf">Référence</label><input id="gpArf" maxlength="60" placeholder="ex. Ésaïe 40:31" value="${E(x.ref||'')}"></div></div><label for="gpAd">Date</label><input id="gpAd" type="date" value="${E(x.date||TODAY())}">`;
 return `<form id="gpAf_${t}" data-id="${E(x.id||'')}"><h3 style="color:var(--gp-navy);font-size:1.3rem">${t==='news'?(x.id?'Modifier l’actualité':'Nouvelle actualité'):(x.id?'Modifier':'Nouvel')+' '+KL[t][0].toLowerCase()}</h3>${f}${img}<div style="margin-top:14px">${ck}</div><p class="gp-err" id="gpAerr" role="alert"></p><div class="gp-act"><button class="gp-btn gp-btn-line" type="button" data-a="cancel">Annuler</button><button class="gp-btn gp-btn-navy" type="submit">Enregistrer</button></div></form>`}
function pickImg(inp){const f=inp.files&&inp.files[0];if(!f)return;if(!/^image\//.test(f.type))return alert('Choisissez une image.');const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const W=1400,s=Math.min(1,W/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);let u=c.toDataURL('image/webp',.78);if(!/^data:image\/webp/.test(u))u=c.toDataURL('image/jpeg',.8);G('gpAimg').value=u;G('gpAimgP').innerHTML=`<img src="${u}" alt="" style="max-height:120px;border-radius:8px"> <button class="gp-mini ko" type="button" data-a="noimg">Retirer la photo</button>`};im.onerror=()=>alert('Image illisible.');im.src=rd.result};rd.readAsDataURL(f)}
function admSave(fid){const m=/^gpAf_(news|blog|events|enc)$/.exec(fid);if(fid==='gpSet')return saveSettings();if(!m)return;const t=m[1];if(!guard(t))return;const p=P(true),id=G(fid).dataset.id,v=i=>(G(i)||{}).value!=null?String(G(i).value).trim():'';
 const er=G('gpAerr');let x={};
 if(t==='news'){if(!v('gpAt'))return er.textContent='Le titre est obligatoire.';if(!v('gpAx'))return er.textContent='Le contenu est obligatoire.';x={titre:v('gpAt'),contenu:v('gpAx'),img:v('gpAimg')}}
 if(t==='blog'){if(!v('gpAt'))return er.textContent='Le titre est obligatoire.';x={titre:v('gpAt'),cat:v('gpAc'),date:v('gpAd'),resume:v('gpAr'),contenu:v('gpAx'),auteur:v('gpAa'),img:v('gpAimg')}}
 if(t==='events'){if(!v('gpAt'))return er.textContent='Le titre est obligatoire.';if(!v('gpAd'))return er.textContent='La date de début est obligatoire.';if(v('gpAf')&&v('gpAf')<v('gpAd'))return er.textContent='La date de fin doit suivre la date de début.';x={titre:v('gpAt'),type:v('gpAc'),statut:v('gpAs'),date:v('gpAd'),dateFin:v('gpAf'),heure:v('gpAh'),lieu:v('gpAl'),desc:v('gpAx'),img:v('gpAimg')}}
 if(t==='enc'){if(!v('gpAx'))return er.textContent='Le message est obligatoire.';x={texte:v('gpAx'),verset:v('gpAv'),ref:v('gpArf'),date:v('gpAd')}}
 x.pub=!!(G('gpApub')&&G('gpApub').checked);x.u=NOW();x.by=who();
 const L=p[t];const i=id?L.findIndex(a=>a.id===id):-1;
 if(t==='news'){const o=i>=0?L[i]:{};if(x.pub&&!o.pubAt){x.pubAt=new Date().toISOString();x.date=x.pubAt.slice(0,10)}}
 if(i>=0)L[i]={...L[i],...x};else L.unshift({id:UID(),created:TODAY(),...x});
 p.updated=NOW();let ok=true;try{if(save()===false)ok=false}catch(e){ok=false}if(!ok)return er.textContent='Enregistrement impossible : stockage du navigateur plein (réduisez la taille des photos).';
 LOG('Portail : '+KL[t][0]+(t==='news'?(x.pub?(i>=0?' modifiée':' publiée'):' enregistrée (brouillon)'):(i>=0?' modifié':' ajouté'))+' — '+(x.titre||String(x.texte).slice(0,40)),who(),'Portail public');ADM.edit=null;refreshAdm();safe(pubSnap);toast(t==='news'&&x.pub?'Actualité publiée : elle est visible sur la page d’accueil.':'Enregistré.')}
function refreshAdm(){const b=G('gpAdmB');if(b)b.innerHTML=admBody();const tabs=document.querySelectorAll('#gpLayer .gp-tabs [data-t]');tabs.forEach(x=>x.setAttribute('aria-selected',String(x.dataset.t===ADM.tab)))}
function admClick(e){const tb=e.target.closest('[data-t]');if(tb){ADM.tab=tb.dataset.t;ADM.edit=null;return refreshAdm()}
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,t=ADM.tab;
 if(a==='new'){if(!guard(t))return;ADM.edit='new';return refreshAdm()}if(a==='edit'){if(!guard(t))return;ADM.edit=b.dataset.id;return refreshAdm()}if(a==='cancel'){ADM.edit=null;return refreshAdm()}
 if(a==='nopres'){G('gpS_presPhoto').value='';G('gpSpresP').innerHTML='';return}
 if(a==='noimg'){G('gpAimg').value='';G('gpAimgP').innerHTML='';return}
 if(a==='del'){if(!guard(t))return;if(!confirm('Supprimer définitivement cet élément du portail ?'))return;const p=P(true);const x=(p[t]||[]).find(z=>z.id===b.dataset.id);p[t]=p[t].filter(z=>z.id!==b.dataset.id);p.del.push(b.dataset.id);p.updated=NOW();save();safe(pubSnap);LOG('Portail : '+KL[t][0]+' supprimé — '+((x&&(x.titre||x.texte))||'').slice(0,40),who(),'Portail public');return refreshAdm()}
 if(a==='export')return exportJSON();
 if(a==='prst'){if(!guard('prieres'))return;const x=(DB().prieres||[]).find(z=>z.id===b.dataset.id);if(!x||!prVisible(x))return;x.statut=b.dataset.v;x.par=who();x.u=NOW();save();LOG('Portail : demande de prière '+x.ref+' — '+x.statut,who(),'Portail public');return refreshAdm()}
 if(a==='prf'){ADM.prf=b.dataset.v;return refreshAdm()}}
function prayersView(){if(!canPrayers())return '<div class="gp-note">Accès réservé au pasteur, aux anciens et à l’administrateur.</div>';const f=ADM.prf||'open';
 const L=(DB().prieres||[]).filter(prVisible).filter(x=>f==='all'||(f==='open'?x.statut!=='Exaucée'&&x.statut!=='Clôturée':x.statut==='Exaucée'||x.statut==='Clôturée')).sort((a,b)=>(+b.ts||0)-(+a.ts||0));
 const hidden=(DB().prieres||[]).filter(x=>x.confidentiel&&!canConf()).length;
 return `<div class="gp-row"><p class="gp-help">Les demandes ne sont jamais publiées. ${canConf()?'Vous voyez aussi les demandes confidentielles.':'Les demandes confidentielles sont réservées au pasteur'+(hidden?` (${hidden} masquée${hidden>1?'s':''})`:'')+'.'}${relayOn()?'':' Sans relais de synchronisation, seules les demandes envoyées depuis cet appareil apparaissent ici.'}</p><div class="gp-ia">${[['open','En cours'],['done','Exaucées / closes'],['all','Toutes']].map(([k,l])=>`<button class="gp-mini" type="button" data-a="prf" data-v="${k}" ${f===k?'style="background:#f5e9cc!important"':''}>${l}</button>`).join('')}</div></div>
 ${L.length?L.map(x=>`<div class="gp-pr ${x.confidentiel?'conf':''}"><div>${x.confidentiel?'<span class="gp-badge r">Confidentielle</span>':''}${x.anonyme?'<span class="gp-badge">Anonyme</span>':''}<span class="gp-badge ${x.statut==='Exaucée'?'g':''}">${E(x.statut||'Nouvelle')}</span><b>${E(x.sujet||'')}</b> · <small>${E(fdate(x.date))} · ${E(x.ref||'')}${x.egl?' · '+E(x.egl):''}</small></div>
  ${x.anonyme?'':`<small class="mut">${E(x.nom||'Nom non indiqué')}${x.contact?' · '+E(x.contact):''}</small>`}<p>${E(x.texte)}</p><div class="gp-ia" style="margin-top:10px">${['Prise en charge','Exaucée','Clôturée'].map(s=>`<button class="gp-mini" type="button" data-a="prst" data-id="${E(x.id)}" data-v="${s}">${s}</button>`).join('')}</div></div>`).join(''):'<div class="gp-note" style="margin-top:14px">Aucune demande dans cette liste.</div>'}`}
function presPrev(u){return /^data:image\//.test(u||'')?`<img src="${u}" alt="" style="max-height:140px;border-radius:8px"> <button class="gp-mini ko" type="button" data-a="nopres">Retirer la photo</button>`:''}
function pickPres(inp){const f=inp.files&&inp.files[0];if(!f)return;if(!/^image\//.test(f.type))return alert('Choisissez une image.');const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const W=1200,sc=Math.min(1,W/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);let u=c.toDataURL('image/webp',.86);if(!/^data:image\/webp/.test(u))u=c.toDataURL('image/jpeg',.88);G('gpS_presPhoto').value=u;G('gpSpresP').innerHTML=presPrev(u)};im.onerror=()=>alert('Image illisible.');im.src=rd.result};rd.readAsDataURL(f)}
function settingsForm(){const s=S(),F=[['nom','Nom affiché'],['presentation','Présentation de l’église (pied de page)','ta'],['adresse','Adresse'],['tel','Téléphone'],['email','E-mail de contact'],['emailPriere','E-mail pour les demandes de prière (facultatif)'],['horaires','Horaires (une ligne par horaire)','ta'],['facebook','Page Facebook (lien)'],['youtube','Chaîne YouTube (lien)'],['whatsapp','WhatsApp (numéro ou lien)'],['instagram','Instagram (lien)'],['ticker','Bande défilante — une expression par ligne (commencez une ligne par * pour l’afficher en bronze ; laissez vide pour le texte par défaut)','ta'],['presNom','Président — nom affiché sous la photo'],['presFonction','Président — fonction'],['gmapsKey','Clé API Google Maps (facultatif — active la recherche Google Places et la carte interactive ; restreignez-la à votre domaine)'],['mentions','Mentions légales (texte personnalisé, facultatif)','ta'],['confidentialite','Politique de confidentialité (texte personnalisé, facultatif)','ta']];
 return `<form id="gpSet"><p class="gp-help">Ces coordonnées alimentent le pied de page et les pages d’information. Laissez vide ce qui n’existe pas : rien n’est inventé à l’affichage.</p>${F.map(([k,l,ta])=>`<label for="gpS_${k}">${l}</label>${ta?`<textarea id="gpS_${k}" style="min-height:80px"${k==='ticker'?` placeholder="${E(DEF_TICK.join('\n'))}"`:''}>${E(s[k])}</textarea>`:`<input id="gpS_${k}" value="${E(s[k])}">`}`).join('')}
 <label for="gpSpresF">Photo officielle du président (affichée dans le carrousel d’accueil uniquement si elle est fournie)</label><input type="file" id="gpSpresF" accept="image/*"><input type="hidden" id="gpS_presPhoto" value="${E(s.presPhoto||'')}"><div id="gpSpresP" style="margin-top:8px">${presPrev(s.presPhoto)}</div><p class="gp-help">Utilisez uniquement une photographie authentique et autorisée. Sans photo, la diapositive n’apparaît pas.</p><p class="gp-err" id="gpAerr" role="alert"></p><div class="gp-act"><button class="gp-btn gp-btn-navy" type="submit">Enregistrer les coordonnées</button></div></form>`}
function saveSettings(){if(!guard('settings'))return;const p=P(true);Object.keys(DEF_SET).forEach(k=>{const el=G('gpS_'+k);if(!el)return;let v=String(el.value).trim();v=k==='presPhoto'?(/^data:image\/(webp|jpeg|png);base64,/.test(v)&&v.length<2500000?v:''):v.slice(0,4000);if(['facebook','youtube','instagram'].includes(k)&&v&&!/^https:\/\//i.test(v))v='https://'+v.replace(/^http:\/\//i,'');p.settings[k]=v;p.settings['_set_'+k]=1});p.updated=NOW();save();LOG('Portail : coordonnées mises à jour',who(),'Portail public');toast('Coordonnées enregistrées.');refreshAdm()}
function publicData(){const p=P(),pick=(L)=>(L||[]).filter(x=>x&&x.pub!==false);const s={};Object.keys(DEF_SET).forEach(k=>{s[k]=S()[k]});
 return {format:'gegiss-portail',version:1,generated:new Date().toISOString(),settings:s,blog:pick(p.blog).map(({by,...x})=>x),news:pick(p.news).map(({by,...x})=>x),events:pick(p.events).map(({by,...x})=>x),enc:pick(p.enc).map(({by,...x})=>x),
  eglises:churches().map(c=>({nom:c.nom,adresse:c.adresse||'',ville:c.ville||'',pays:c.pays||'',tel:c.tel||'',email:c.email||'',culte:c.culte||'',langues:c.langues||'',federation:c.federation||'',union:c.union||'',district:c.district||'',lat:fin(c.lat)?+c.lat:null,lng:fin(c.lng)?+c.lng:null,placeId:c.placeId||''}))}}
function exportJSON(){if(!guard('publish'))return;const d=publicData();const b=new Blob([JSON.stringify(d,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='portail-public.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},600);LOG('Portail : export portail-public.json',who(),'Portail public')}
function publishView(){const d=publicData();return `<h3 style="color:var(--gp-navy);font-size:1.3rem">Publier pour tous les visiteurs</h3><p class="gp-help">GEGISS enregistre les données sur l’appareil (et sur le relais de synchronisation s’il est configuré). Pour que <b>tous les visiteurs</b> voient le blog, les événements, les encouragements, les coordonnées et la liste des églises, téléchargez le fichier ci-dessous puis déposez-le sur le serveur, <b>à côté de index.html</b>.</p>
 <div class="gp-note">Contenu public uniquement : ${d.news.length} actualité(s), ${d.blog.length} article(s), ${d.events.length} événement(s), ${d.enc.length} encouragement(s), ${d.eglises.length} église(s), coordonnées. <b>Aucune</b> demande de prière, aucun membre, aucun mot de passe n’est exporté.</div>
 <div class="gp-act"><button class="gp-btn gp-btn-gold" type="button" data-a="export">Télécharger portail-public.json</button></div>
 <p class="gp-help" style="margin-top:16px">Après chaque modification importante, téléchargez à nouveau le fichier et remplacez l’ancien sur le serveur.</p>`}


/* démarrage : un mode membre / fédéral sans vérification en mémoire (rechargement) n'est jamais conservé */
safe(()=>{const m=rawMode();if(m==='member'||m==='federal')clearMode()});
loadRemote();
/* ---------- passerelle page web <-> application (fichiers séparés, même site) ---------- */
function pubSnap(){if(SITE)return;safe(()=>{if(!DB())return;const d=publicData();d.generated=new Date().toISOString();lss('gg_portail_pub',JSON.stringify(d))})}
function importOutbox(){if(SITE)return;safe(()=>{const d=DB();if(!d)return;let L;try{L=JSON.parse(lsg('gg_prieres_out')||'[]')}catch(e){L=[]}if(!Array.isArray(L)||!L.length)return;
  d.prieres=Array.isArray(d.prieres)?d.prieres:[];const ids=new Set(d.prieres.map(x=>x.id)),T=(v,n)=>String(v==null?'':v).slice(0,n);let n=0;
  L.forEach(x=>{if(!x||typeof x!=='object'||!x.id||ids.has(x.id))return;const y={id:T(x.id,40),ref:T(x.ref,40),date:T(x.date,30),sujet:T(x.sujet,60),texte:T(x.texte,1500),egl:T(x.egl,120),anonyme:!!x.anonyme,confidentiel:!!x.confidentiel,statut:'Nouvelle',source:'Page web'};
   if(!y.anonyme){y.nom=T(x.nom,80);y.contact=T(x.contact,80)}Object.keys(x).forEach(k=>{if(!(k in y)&&/^(u|ts|created)$/.test(k))y[k]=x[k]});d.prieres.push(y);ids.add(y.id);n++});
  try{localStorage.removeItem('gg_prieres_out')}catch(e){}if(n){LOG('Portail : '+n+' demande(s) de prière reçue(s) depuis la page web','Page web','Portail public');safe(()=>save())}})}
if(!SITE){setTimeout(()=>{importOutbox();pubSnap()},2500);setInterval(()=>{importOutbox();if(ME())pubSnap()},45000);
  document.addEventListener('submit',()=>setTimeout(pubSnap,300),true);document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#gpLayer'))setTimeout(pubSnap,300)},true)}
if(APPO)safe(()=>{const m=/[#&]acces=([a-z]+)/.exec(location.hash||'');if(!m)return;const acc=m[1],eg=(/[&]eglise=([^&]+)/.exec(location.hash)||[])[1];
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(ME())return;clearMode();if(acc!=='personnel')setMode('visitor');
  let k=0;const t=setInterval(()=>{k++;if(ME()||k>80)return clearInterval(t);const ready=document.querySelector('#root .login')&&!document.getElementById('intro');if(!ready)return;clearInterval(t);
   if(acc==='personnel')return safe(()=>loginUI0());
   if(acc==='membre')return memberDlg();if(acc==='federal')return fedDlg();
   if(eg)safe(()=>window.pubHub(decodeURIComponent(eg)))},150)});
if(SITE)safe(()=>{render()});
window.gpVis={carousels:()=>{const f=(c,a)=>a.concat(visExtras(c).map(e=>e.key));return {hero:f('hero',SLIDES.map(x=>x.p).concat(['president'])),'rub:meditation':f('rub:meditation',RUB.meditation.imgs.map(i=>i[0])),'rub:enseignement':f('rub:enseignement',RUB.enseignement.imgs.map(i=>i[0])),'rub:vie-chretienne':f('rub:vie-chretienne',RUB['vie-chretienne'].imgs.map(i=>i[0]))}},photos:()=>Object.keys(PHOTOS).filter(k=>!/^x_/.test(k)).concat(['president','logoEglise']),alt:k=>k==='president'?'Portrait du président':k==='logoEglise'?'Logo de l’Église (en-tête du portail, en haut à droite)':(PHOTOS[k]||{}).alt||k,current:k=>{if(k==='president')return presSrc();if(k==='logoEglise')return (window.GP_IMG&&GP_IMG.logoAdv)||'';const p=PHOTOS[k];return p?p.src:''},heroList,rubImgs,picture};

/* ================= MAJ 04/12-J : onglet Superadmin organisé en sections + alertes de sécurité du portail ================= */
safe(()=>(function(){
 const TABS=[['admins','👥 Administrateurs'],['droits','🔑 Droits et accès'],['membres','🪪 Membres'],['portail','🌐 Portail et images'],['reglages','⚙️ Réglages'],['securite','🛡️ Sécurité']];
 let cur='admins',SEC={n:0,al:[],lk:[],ok:false,err:''};
 try{const s=sessionStorage.getItem('gg_suptab');if(s&&TABS.some(t=>t[0]===s))cur=s}catch(e){}
 if(!document.getElementById('supCss')){const st=document.createElement('style');st.id='supCss';st.textContent=`.supbar{position:sticky;top:0;z-index:30;display:flex;gap:6px;flex-wrap:wrap;background:var(--bg,#f4f6f8);padding:8px 2px 10px;margin:0 0 8px;border-bottom:1px solid #d6dde4}.supbar button{border:1px solid #c4cfd8;background:#fff;color:#12324a;border-radius:20px;padding:8px 14px;font-weight:600;cursor:pointer;font-size:14px}.supbar button.on{background:#12324a;color:#fff;border-color:#12324a}.supbar button i{font-style:normal;background:#c62828;color:#fff;border-radius:10px;padding:1px 7px;margin-left:6px;font-size:12px}.supbar button b{font-weight:600;opacity:.6;margin-left:6px;font-size:12px}.ptal{border:1px solid #e2d3b0;border-left:5px solid #c62828;background:#fffdf7;border-radius:10px;padding:10px 12px;margin:8px 0}.ptal.seen{border-left-color:#b7791f}.ptal.closed{border-left-color:#8a99a6;opacity:.75}.ptal small{display:block;color:#5b6b78;word-break:break-word}.ptal .row2{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}`;document.head.appendChild(st)}
 const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function key(c){const id=c.id||'',t=(c.textContent||'').trim().slice(0,100);
  if(['gdaCard','gchCard','v53acc','gcptCard'].includes(id))return 'droits';
  if(id==='ptSecCard')return 'securite';
  if(['gpSupCard','visCard'].includes(id)||c.tagName==='DETAILS')return 'portail';
  if(id==='v52gncard'||/Statut des membres/.test(t))return 'membres';
  if(id==='v53adm')return 'reglages';
  if(/^👑|Créer un administrateur|^Administrateurs \(|Aucun administrateur/.test(t))return 'admins';
  return null}
 function org(){const m=document.getElementById('main'),bar=document.getElementById('supBar');if(!m||!bar||bar.parentElement!==m)return;if(m.firstElementChild!==bar)m.insertBefore(bar,m.firstChild);
  let last='admins';const cnt={};
  [...m.children].forEach(c=>{if(c===bar)return;let k=c.dataset.supt;if(!k){k=key(c)||last;c.dataset.supt=k}last=k;cnt[k]=(cnt[k]||0)+1;const show=k===cur;if(show){if(c.style.display==='none'&&c.dataset.supHid){c.style.display=c.dataset.supHid==='-'?'':c.dataset.supHid}}else{if(c.style.display!=='none'){c.dataset.supHid=c.style.display||'-';c.style.display='none'}}});
  const h=TABS.map(t=>`<button type="button" class="${t[0]===cur?'on':''}" data-supt="${t[0]}" role="tab" aria-selected="${t[0]===cur}">${t[1]}${t[0]==='securite'&&SEC.n?`<i>${SEC.n}</i>`:(cnt[t[0]]>1?`<b>${cnt[t[0]]}</b>`:'')}</button>`).join('');
  if(bar.dataset.h!==h){bar.dataset.h=h;bar.innerHTML=h}}
 function secHtml(){if(!SEC.ok)return '<h3>🛡️ Sécurité du portail</h3><p style="color:#5b6b78">'+esc(SEC.err||'Chargement…')+'</p>';
  const lk=SEC.lk.map(x=>{const bl=x.blocked===true||x.blocked==='t'||x.blocked===1||x.blocked==='1';return `<tr><td><b>${esc(x.login_shown||x.login_key)}</b></td><td>${bl?'<b style="color:#c62828">⛔ Bloqué (attend le superadmin)</b>':(x.locked_until&&new Date(String(x.locked_until).replace(' ','T')+(/[zZ+]/.test(String(x.locked_until))?'':'Z'))>new Date()?'⏳ Suspendu 10 min':'Formulaire avec e-mail exigé')}</td><td>${esc(x.last_ip||'')}</td><td><button type="button" class="ko" data-ptun="${esc(x.login_key)}">Débloquer</button></td></tr>`}).join('');
  const al=SEC.al.map(a=>{const d=a.device||{},ua=String(d.ua||d.ua_serveur||'').slice(0,160);const ic=a.kind==='fed_blocked'?'⛔':a.kind==='fed_lock10'?'⏳':a.kind==='fed_email_ok'?'✅':'🔔';
   return `<div class="ptal ${esc(a.status)}"><b>${ic} ${esc(a.message||a.kind)}</b><small>Identifiant tenté : <b>${esc(a.login_tried||'—')}</b>${a.email_tried?' · e-mail saisi : '+esc(a.email_tried):''} · essais : ${esc(a.attempts==null?'—':a.attempts)} · ${esc(new Date(String(a.created_at).replace(' ','T')+(/[zZ+]/.test(String(a.created_at))?'':'Z')).toLocaleString('fr-FR'))}</small><small>Adresse IP : ${esc(a.ip||'—')} · Appareil : ${esc(d.plateforme||'—')} · Écran ${esc(d.ecran||'—')} · Langue ${esc(d.langue||'—')} · Fuseau ${esc(d.fuseau||'—')}</small><small>Navigateur : ${esc(ua||'—')}</small>
   <div class="row2">${a.status==='new'?`<button type="button" data-ptst="seen" data-id="${a.id}">Marquer comme vu</button>`:''}${a.status!=='closed'?`<button type="button" data-ptst="closed" data-id="${a.id}">Clôturer</button>`:`<small>Clôturée${a.handled_by?' par '+esc(a.handled_by):''}</small>`}</div></div>`}).join('');
  return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">🛡️ Sécurité du portail</h3><button type="button" data-ptrf="1">↻ Actualiser</button></div><p style="color:#5b6b78">Tentatives suspectes sur la connexion « Responsable fédéral » (3 essais, suspension de 10 minutes, puis vérification par e-mail, puis blocage jusqu’à votre intervention). Les mots de passe saisis ne sont jamais enregistrés.</p>
  <h4>Comptes fédéraux verrouillés</h4>${lk?`<div class="tw"><table><tr><th>Identifiant</th><th>État</th><th>IP</th><th></th></tr>${lk}</table></div>`:'<p style="color:#5b6b78">Aucun compte verrouillé.</p>'}
  <h4>Alertes (${SEC.al.length})</h4>${al||'<p style="color:#5b6b78">Aucune alerte.</p>'}`}
 function drawSec(){const c=document.getElementById('ptSecCard');if(c){const h=secHtml();if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h}}org()}
 async function load(){try{const r=await GS.srvApi('portail','alertes');SEC={n:r.nouvelles||0,al:r.alertes||[],lk:r.verrous||[],ok:true,err:''}}catch(e){SEC.ok=false;SEC.err=(e&&e.message)||'Serveur injoignable.'}drawSec()}
 document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-supt]');
  if(t&&t.closest('#supBar')){cur=t.dataset.supt;try{sessionStorage.setItem('gg_suptab',cur)}catch(x){}org();if(cur==='securite')load();window.scrollTo(0,0);return}
  const c=document.getElementById('ptSecCard');if(!c||!c.contains(e.target))return;
  const rf=e.target.closest('[data-ptrf]'),st=e.target.closest('[data-ptst]'),un=e.target.closest('[data-ptun]');
  try{if(rf)return load();
   if(st){await GS.srvApi('portail','alerte_statut',{id:+st.dataset.id,status:st.dataset.ptst});return load()}
   if(un){if(!confirm('Débloquer le compte fédéral « '+un.dataset.ptun+' » ? Il pourra de nouveau se connecter avec ses identifiants.'))return;await GS.srvApi('portail','fed_debloquer',{login_key:un.dataset.ptun});LOG('Portail : compte fédéral débloqué par le superadmin',un.dataset.ptun,'Sécurité');toast('Compte débloqué.');return load()}}
  catch(x){alert('⚠ '+((x&&x.message)||x))}});
 const o=V.superadmin;if(typeof o==='function'&&!o.__supt){const w=function(){const h=o.apply(this,arguments);if(!(me&&me.sup))return h;return '<div id="supBar" class="supbar" role="tablist"></div>'+h+'<div class="card" id="ptSecCard"><h3>🛡️ Sécurité du portail</h3><p style="color:#5b6b78">Chargement…</p></div>'};
  Object.keys(o).forEach(k=>{try{w[k]=o[k]}catch(e){}});w.__supt=1;V.superadmin=w}
 setInterval(()=>{try{if(document.getElementById('supBar')){org();if(!SEC.t||Date.now()-SEC.t>30000){SEC.t=Date.now();load()}}else SEC.t=0}catch(e){}},500);
})());
window.gpPortal={render,mode,logout,version:VERSION,_test:{fedVerify,memberVerify,canManage,canPrayers,canConf,prVisible,publicData,churches,MEM}};
})();

