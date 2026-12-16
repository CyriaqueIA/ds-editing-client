// ============================================================
// DS Editing — Portfolio privé : grilles de prix (€ et $) et packs, À PART de portfolio.js (16/12/2026).
// Décision de Cyriaque : les prix ne sont dans la page QUE si le visiteur a donné son numéro.
// Chargé par client/portfolio.html seulement quand des prix doivent s'afficher :
//   - portfolio normal : après la saisie du numéro (parcours cadeau), ou d'emblée si ce navigateur l'a déjà fait (ds_gift) ;
//   - liens « prix directs » : ?prices=1 (sans r= ni p=) et entrées referrals marquées prices: true (Mumbo, Le Podcast Studio, InMotion…).
// Jamais chargé sur un lien ?r= sans prices (recommandés, parrains « tarifs » comme video-agency-os) ni sur ?p= : les tarifs y partent par e-mail, à la main.
// Après un changement ici : monter prix.js?v=N dans client/portfolio.html.
// ============================================================
window.DS_PORTFOLIO = Object.assign(window.DS_PORTFOLIO || {}, {
  // Prix par type et par formule, affichés dans le portfolio PRIVÉ seulement (maquette validée par Cyriaque le 01/10/2026 : prix du marché quantifié).
  // TTC (prix clients, décision du 11/11/2026), par vidéo livrée. Écrire le texte tel qu'il doit apparaître ; vide = « Sur devis ».
  // `unique` = une seule formule pour ce type (un seul onglet « Formule unique », toutes ses vidéos ensemble).
  // Jamais de prix dans la colonne de gauche (demande de Cyriaque).
  // 07/11/2026 : Cyriaque choisit la grille My Studio (= grille v2 de la plateforme du 07/10, Vault « Offre et tarifs »)
  // pour les prix barrés du parcours cadeau. Pas de palier Signature dans cette grille → « Sur devis ».
  // VSL : la grille a Standard 59 € / Premium 179 € ; le portfolio n'a qu'une formule VSL → prix Standard affiché.
  // YouTube & Docu : absent de la grille → « Sur devis ». Anciens prix (maquette 01/10) : 119/199/279, reels 19/29/45, VSL 49, trailers 49, miniatures 25, YouTube 99/169/239.
  prices: {
    "podcast-interview": { standard: "129 €", premium: "209 €", signature: "" },
    "vsl": { unique: "59 €" },
    "reels-shorts": { standard: "14,90 €", premium: "24,90 €", signature: "" },
    "trailers": { unique: "34 €" },
    "miniatures": { unique: "12 €" },
    "youtube-docu": { standard: "", premium: "", signature: "" },
    "ia": { standard: "", premium: "", signature: "" },
  },

  // Prix affichés quand la page est en anglais (24/11/2026, demande de Cyriaque) : même grille que `prices`, en dollars
  // (Vault « Offre et tarifs », 1 € = 1,163 $). Absent = la page anglaise affiche `prices`.
  pricesEn: {
    "podcast-interview": { standard: "$150", premium: "$243", signature: "" },
    "vsl": { unique: "From $69" }, // il existe aussi un VSL Premium ($208) : « From », choix de Cyriaque le 24/11
    "reels-shorts": { standard: "$17.50", premium: "$29", signature: "" },
    "trailers": { unique: "$39.50" },
    "miniatures": { unique: "$14" },
    "youtube-docu": { standard: "", premium: "", signature: "" },
    "ia": { standard: "", premium: "", signature: "" },
  },
  // Pack épisode + 3 reels, rappelé sous la formule Podcast avec un lien « prix directs » (?prices=1, voir portfolio.html).
  bundles: {
    fr: { standard: "149 €", premium: "229 €" },
    en: { standard: "$173", premium: "$266" },
  },
});
