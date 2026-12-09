
/* GEGISS V1.28 — fusion : suppression des doublons visuels entre les deux lignées (aucune donnée supprimée) */
(function(){'use strict';
const css=document.createElement('style');css.id='v28css';
css.textContent=[
 '#v17bn{display:none!important}',            /* barre du bas : on garde #gbn */
 '#v17mf{display:none!important}',            /* filtre Membres : on garde le filtre complet (catégorie, âge, adhésion) */
 '#v17dsh{display:none!important}',           /* verset + rappels en double : on garde #gverse / #grap */
 '#v17bk{display:none!important}'             /* alerte sauvegarde en double : on garde #gbk */
].join('\n');
document.head.appendChild(css);
window.GEGISS_FUSION='V1.28';
})();

