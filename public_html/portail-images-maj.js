/* GEGISS MAJ 07/12 - photos du portail public (chargé après portail-images.js).
   Chaque photo est rattachée à son emplacement ; les fichiers sont dans assets/photos/maj/. */
(function(){
var P='assets/photos/maj/',G=window.GP_IMG=window.GP_IMG||{};
var M={
 /* carrousel d'accueil : 1 toge (+ portrait superposé), 2 chorale, 3 prière, 4 culte, 5 Bible */
 toge:'toge', president:'president', logoAdv:'logoAdv', chorale:'chorale', priere:'priere', priereFemme:'priere',
 'culte-sabbat':'culte', bible:'bible', bibleSoleil:'bible', louange:'louange',
 /* culte du Sabbat (3 photos en alternance) */
 sabbat:'sabbat', sabbat2:'louange', egliseSoir:'egliseSoir',
 /* service communautaire (3 photos en alternance) */
 'carte-service':'service', service2:'service2', 'vie-service':'vieService',
 /* administrateurs et président */
 adminUnion:'adminUnion', adminPres:'adminPres', presRep:'presRep',
 /* 09/12 — photos manquantes remplacées par des photos existantes de même thème */
 'enfant-espoir':'jeunEcl', 'encouragement':'proverbes', 'evenements':'camp', 'chorale-dos':'chor7', 'choraleGospel':'chor8', 'blog':'mifem3', 'louange-nb':'tem1', 'pasteur':'pas1', 'med-priere':'vc1', 'med-bible':'bible', 'med-recueil':'ferv2', 'ens-etude':'seConfier', 'ens-predication':'pas2', 'ens-groupe':'ferv1', 'vie-culte':'vc2', 'vie-communion':'service2', 'sabbatPsaume':'egliseSoir',
 /* 10/12 — photos fournies : camp meeting, chorale, prières */
 campTentes1:'campTentes1', campTentes2:'campTentes2', choraleBleue:'choraleBleue', priereA:'priereA', priereB:'priereB', priereC:'priereC',
 /* divers */
 proverbes:'proverbes', camp:'camp', seConfier:'seConfier',
 /* jeunesse adventiste */
 jeunesse:'jeunesse', jeunesse2:'jeunesse2', jeunesse3:'jeunesse3',
 /* dossier MIFEM */
 /* 07/12-N */ tem1:'tem1', tem2:'tem2', tem3:'tem3', vc1:'vc1', vc2:'vc2', vc3:'vc3', chor7:'chor7', chor8:'chor8', chor9:'chor9', pas1:'pas1', pas2:'pas2', pas3:'pas3', jeunEcl:'jeunEcl', ferv1:'ferv1', ferv2:'ferv2', logoAdv2:'logoAdv2',
 mifem:'mifem', mifem3:'mifem3', mifem4:'mifem4', mifem5:'mifem5', mifem6:'mifem6', mifem7:'mifem7', mifem8:'mifem8', mifem9:'mifem9', mamans:'mamans'
};
for(var k in M){G[k]=P+M[k]+'.webp'}
})();
