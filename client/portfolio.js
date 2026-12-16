// ============================================================
// DS Editing — Portfolio : UNE seule liste de vidéos pour tout le site.
// Utilisé par : les landings de services, le showreel, le portfolio privé,
// la section « Ils nous font confiance » et les aperçus de l'espace de dépôt.
//
// Pour ajouter une vidéo : une ligne dans `items`.
//   cat      : podcast-interview | vsl | reels-shorts | ads | youtube-docu | ia | miniatures | trailers
//   tier     : standard | premium
//   src      : fichier mp4 hébergé par nous (recommandé, lecture dans la grille)   ex. "videos/recordia-ep12.mp4"
//   poster   : image d'attente du mp4                                             ex. "videos/recordia-ep12.jpg"
//   url      : sinon, YouTube non répertorié ou Vimeo (lecteur externe)
//   studio   : nom exact d'un studio de `studios` (affiché seulement si `ok`)
//   best     : true = dans le showreel
// ============================================================
window.DS_PORTFOLIO = {
  items: [
    // { cat: "podcast-interview", tier: "premium", title: "Épisode 12 — Dr Weber", studio: "Recordia", src: "videos/recordia-ep12.mp4", poster: "videos/recordia-ep12.jpg", best: true },
  ],

  // Types de contenu (colonne de gauche du portfolio privé, onglets du showreel)
  types: [
    { slug: "podcast-interview", ratio: "16/9", fr: ["Podcast & Interview", "Multicam · Talk"], en: ["Podcast & Interview", "Multicam · Talk"] },
    // Ads et VSL = un seul type (décision du 30/09) : `also` rattache les vidéos rangées en cat "ads" au type "vsl".
    { slug: "vsl", also: ["ads"], ratio: "16/9", fr: ["Ads / VSL", "Vidéos de vente · Meta · TikTok · YouTube"], en: ["Ads / VSL", "Sales videos · Meta · TikTok · YouTube"] },
    { slug: "reels-shorts", ratio: "9/16", fr: ["Reels & Shorts", "TikTok · Instagram · Shorts"], en: ["Reels & Shorts", "TikTok · Instagram · Shorts"] },
    // 14/11/2026 : les vidéos pour YouTubeurs (réactions, face cam, extrait d'épisode) vont ici (Drive « Youtube & docu »).
    { slug: "youtube-docu", ratio: "16/9", fr: ["YouTube & Docu", "Réactions · Face cam · Long format"], en: ["YouTube & Docu", "Reactions · Face cam · Long-form"] },
    { slug: "ia", ratio: "16/9", fr: ["Vidéos IA", "Générées · Montées"], en: ["AI videos", "Generated · Edited"] },
    { slug: "miniatures", ratio: "16/9", fr: ["Miniatures", "Visuels de couverture"], en: ["Thumbnails", "Cover visuals"] },
    { slug: "trailers", ratio: "16/9", fr: ["Trailers", "60–90 s pour les réseaux"], en: ["Trailers", "60–90 s for socials"] },
  ],

  // Formules : mêmes noms partout (dépôt, portfolio privé, showreel)
  tiers: [
    { slug: "standard", fr: ["Standard", "Montage propre et rythmé, habillage simple, son mixé, intro simple."], en: ["Standard", "Clean, paced edit, simple graphics, mixed sound, simple intro."] },
    { slug: "premium", fr: ["Premium", "Standard + ouverture percutante de 45 s, titres animés, sound design."], en: ["Premium", "Standard + a punchy 45 s cold open, motion titles, sound design."] },
    { slug: "signature", fr: ["Signature", "Premium + intro façon « Diary of a CEO », b-roll premium, livraison prioritaire."], en: ["Signature", "Premium + a “Diary of a CEO”-style intro, premium b-roll, priority delivery."] },
  ],

  // Formules à masquer par type dans le portfolio privé, ex. { "vsl": ["signature"] }. Vide = les trois formules partout
  // (décision du 30/09 : Standard, Premium et Signature restent affichées sur Podcast et VSL).
  hiddenTiers: {},

  // Ouverture du portfolio privé sans ?type= dans le lien : ce type et cette formule.
  // 07/11/2026 : Podcast Premium (avant : Signature, demande du 03/10), car Signature n'a pas de prix barré (« Sur devis »).
  landing: { type: "podcast-interview", tier: "premium" },

  // true = aucun prix affiché dans le portfolio privé (demande de Cyriaque du 03/10). Repasser à false pour les réafficher.
  hidePrices: true,

  // Parcours d'ouverture du portfolio privé (cadrage Waalaxy du 07/11/2026) :
  // 1) pop-up témoignage vidéo, 2) « Voir les tarifs », 3) « On a un cadeau pour vous » (numéro + nom du podcast),
  // 4) révélation « premier montage offert » + prix barrés (la grille `prices` ci-dessous, même si hidePrices = true).
  // Le cadeau n'est jamais nommé avant la saisie du numéro. `gift: null` = parcours coupé, page comme avant.
  // `src` / `poster` : mp4 hébergé sur le site (cadrage 9:16 propre), par langue ; une langue absente reprend la version FR.
  // `video` : lecteur Drive, utilisé seulement si `src` est vide.
  gift: {
    studio: "Mediacast",
    // en : doublage ElevenLabs (voix d'Aurianne clonée) + lip-sync Sync 3, 09/11/2026, accord d'Aurianne transmis par Cyriaque. Sans mention IA (choix de Cyriaque).
    src: { fr: "../videos/apercus/temoignage-mediacast-fr.mp4", en: "../videos/apercus/temoignage-mediacast-en.mp4" },
    poster: { fr: "../videos/apercus/temoignage-mediacast-fr.jpg", en: "../videos/apercus/temoignage-mediacast-en.jpg" },
    video: "https://drive.google.com/file/d/1GNgz84s2gym0Z1EFUfLEHcrZMXZmk4Bw/preview", // témoignage vertical, 61 s (Drive, lecture seule)
    // Autres témoignages (03/12/2026), tournés par Emma à Paris le 19/11 : Théo (Studio SBM) et Yanis (Blue Room), 39 s chacun.
    // Droit à l'image validé d'après Cyriaque. La pop-up les propose sous la vidéo (un bouton par studio).
    // Page anglaise : seuls les témoignages qui ont une version `en` sont proposés (pas de français sur la page US).
    // en : doublage ElevenLabs (leur voix, clonée) + lip-sync Sync 3, 03/12/2026, accord de Théo et de Yanis transmis par Cyriaque.
    // Sans mention IA, comme pour Mediacast.
    more: [
      { studio: "Studio SBM", src: { fr: "../videos/apercus/temoignage-sbm-fr.mp4", en: "../videos/apercus/temoignage-sbm-en.mp4" }, poster: { fr: "../videos/apercus/temoignage-sbm-fr.jpg", en: "../videos/apercus/temoignage-sbm-en.jpg" } },
      { studio: "Blue Room", src: { fr: "../videos/apercus/temoignage-blue-room-fr.mp4", en: "../videos/apercus/temoignage-blue-room-en.mp4" }, poster: { fr: "../videos/apercus/temoignage-blue-room-fr.jpg", en: "../videos/apercus/temoignage-blue-room-en.jpg" } },
    ],
  },

  // Portfolios « recommandés » (14/11/2026) : lien ?k=CLÉ&r=<slug>. Pour les contacts qu'un client nous amène.
  // Aucun prix (même après le cadeau), sauf `prices: true` sur l'entrée. Cadeau = téléphone + e-mail, puis « 1er montage offert ».
  // `by` : nom affiché (« Recommandé par … ») · `lang` : langue d'ouverture (le bouton FR/EN reste là).
  // Studio appelé (16/11/2026), même mode : `label` { fr, en } remplace « Recommandé par … », `gift` { fr, en } = son cadeau (g3Title, g3Text).
  //   Lien : ?k=CLÉ&r=<slug>&ref=<slug> (`ref` = source de la visite dans l'alerte Telegram).
  // Parrain revendeur (16/12/2026) : `ask: "tarifs"` = jamais de prix ni de cadeau ; « Recevoir nos tarifs » demande WhatsApp + e-mail,
  //   la demande va au CRM (« Demandes du site », pastille PARRAIN) avec l'alerte Telegram. Aucun e-mail de prix automatique : on répond à la main.
  referrals: {
    // 16/12/2026 : Video Agency OS (Germen, Australie), partenaire qui coache des agences vidéo et nous les envoie (call de Sajid du 16/12).
    // Il envoie ce lien à ses agences. Anglais, aucun prix (Sajid les fixe agence par agence), étiquette sans prénom.
    // Le suivi par parrain (CRM « Liens parrains ») sert à prouver ses apports pour sa commission.
    "video-agency-os": { by: "Video Agency OS", lang: "en", ask: "tarifs" },
    "april-jackson": { by: "April Jackson", lang: "en" },
    "panache-stories": { by: "Panache Stories", lang: "fr",
      label: { fr: "Préparé pour Pauline · Panache Stories", en: "Prepared for Pauline · Panache Stories" },
      gift: {
        fr: { g3Title: "Votre semaine de montage est offerte.", g3Text: "On vous appelle au {phone} pour lancer votre semaine de montage.", free: "Semaine de montage offerte" },
        en: { g3Title: "Your week of editing is on us.", g3Text: "We'll call you at {phone} to start your week of editing.", free: "Week of editing on us" },
      } },
    // 16/11/2026 : Cem (Le Podcast Studio, Bruxelles), relance par e-mail. Il ne veut plus d'appels : g3Text sans « on vous appelle ».
    // 02/12/2026 : il demande les tarifs sur WhatsApp (1h, 3 caméras, 2 micros) → `prices: true`, prix visibles tout de suite, sans formulaire.
    "le-podcast-studio": { by: "Le Podcast Studio", lang: "fr", prices: true,
      label: { fr: "Préparé pour Cem · Le Podcast Studio", en: "Prepared for Cem · Le Podcast Studio" },
      gift: {
        fr: { g3Title: "Votre semaine de montage est offerte.", g3Text: "Sans engagement. On vous écrit pour lancer votre semaine de montage.", free: "Semaine de montage offerte" },
        en: { g3Title: "Your week of editing is on us.", g3Text: "No commitment. We'll email you to start your week of editing.", free: "Week of editing on us" },
      } },
    // 27/11/2026 : Amir (Mumbo Studio, Paris), mail après l'appel avec Victoria. Demande de Cyriaque : les prix tout de suite, sans formulaire.
    // `prices: true` = mode « prix directs » (comme ?prices=1) sur ce lien : témoignage, puis tarifs et pack épisode + 3 reels, avec « 1er montage offert ».
    "mumbo-studio": { by: "Mumbo Studio", lang: "fr", prices: true,
      label: { fr: "Préparé pour Amir · Mumbo Studio", en: "Prepared for Amir · Mumbo Studio" } },
    // 30/11/2026 : InMotion Social (Sydney, AU) — agence de production contenu réseaux sociaux, inbound.
    "inmotion-social": { by: "InMotion Social", lang: "en", prices: true,
      label: { fr: "Préparé pour Muhib · InMotion Social", en: "Prepared for Muhib · InMotion Social" } },
    // 03/12/2026 : Clara (WTF Media Studios, New York + Los Angeles), relance d'Arvada après la visio du 25/11 avec Sajid.
    // Demande de Cyriaque le 03/12 : pas de prénom dans l'étiquette, et aucun prix (mode recommandé classique : cadeau contre téléphone + e-mail).
    "wtf-media-studios": { by: "WTF Media Studios", lang: "en",
      label: { fr: "Préparé pour WTF Media Studios", en: "Prepared for WTF Media Studios" } },
  },

  // Upsell sous la grille de tous les portfolios (14/11/2026) : « Un épisode, cinq contenus » (épisode + 2 reels + miniature + trailer).
  // Jamais de prix. false = bloc masqué.
  upsell: true,
  // Vignettes de l'upsell (début de l'id Drive, voir client/previews.js). Vide = la première vidéo du type.
  upsellPicks: { episode: "1oDMpQ", trailer: "1Bx_vj", thumbnail: "" },

  // Types sans exemple qui affichent la scène animée « bientôt » (orbe + « Premier montage offert ») au lieu des cases vides.
  // La scène disparaît d'elle-même dès qu'une vidéo du type arrive du Drive.
  soon: ["ia", "youtube-docu"],

  // Prix par type et par formule, affichés dans le portfolio PRIVÉ seulement (maquette validée par Cyriaque le 01/10/2026 : prix du marché quantifié).
  // Hors taxes, par vidéo livrée. Écrire le texte tel qu'il doit apparaître ; vide = « Sur devis ».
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

  // Studios et créateurs qui nous confient leurs montages (section « Ils nous font confiance »).
  // `ok: true` = affiché. Logo dans assets/clients/. Cliquer sur un studio ouvre ses vidéos (items dont studio = name).
  // Aussi la bande défilante en haut du portfolio privé (logo, sinon initiales).
  studios: [
    { name: "The Move Miami", sub: "", url: "https://www.themovemiami.com", logo: "assets/clients/the-move-miami.png", ok: true },
    { name: "Mediacast", sub: "", url: "", logo: "assets/clients/mediacast.png", ok: true },
    { name: "A Life Elsewhere", sub: "Influencer · Content creator", url: "https://www.youtube.com/@ALifeElsewhere", logo: "assets/clients/a-life-elsewhere.png", ok: true },
    { name: "My Studio", sub: "", url: "", logo: "assets/clients/my-studio.png", ok: true },
    { name: "Prémices Studio", sub: "", url: "https://www.premicesstudio.com", logo: "assets/clients/premices-studio.png", ok: true },
    { name: "Recordia", sub: "", url: "", logo: "assets/clients/recordia.png", ok: true },
    { name: "DotCom", sub: "", url: "", logo: "assets/clients/dotcom.png", ok: true },
    { name: "Sept-Up", sub: "", url: "https://septup.io", logo: "assets/clients/sept-up.png", ok: true },
    { name: "Prime Studio", sub: "", url: "", logo: "assets/clients/prime-studio.png", ok: true },
    // 14/11/2026 : ajoutés à la bande défilante sur demande de Cyriaque. Logos pris sur leurs sites (blueroomstudio.fr, podblend.fr,
    // thepodhouse.fr, topovideo.com). April Jackson : aucun logo trouvé → initiales.
    { name: "Blue Room", sub: "Podcast studio", url: "https://blueroomstudio.fr", logo: "assets/clients/blue-room.png", ok: true },
    { name: "Podblend", sub: "Podcast studio", url: "https://podblend.fr", logo: "assets/clients/podblend.png", ok: true },
    { name: "The Pod House", sub: "Podcast studio", url: "https://thepodhouse.fr", logo: "assets/clients/the-pod-house.png", ok: true },
    { name: "Topo Video", sub: "", url: "https://www.topovideo.com", logo: "assets/clients/topo-video.png", ok: true },
    { name: "April Jackson", sub: "", url: "", logo: "", ok: true },
    // 15/11/2026 : ajoutés sur demande de Cyriaque (message « Ajouter Brooklyn House of Content, Republichild, Michel Khoury »).
    // Logos : site brooklyncontenthouse.com, avatars YouTube @republichild et @iam_michelkhoury.
    { name: "The Brooklyn Content House", sub: "Podcast studio", url: "https://www.brooklyncontenthouse.com", logo: "assets/clients/brooklyn-content-house.png", ok: true },
    { name: "Republichild", sub: "Content creator", url: "https://www.youtube.com/@republichild", logo: "assets/clients/republichild.png", ok: true },
    { name: "Michel Khoury", sub: "Podcast", url: "https://www.youtube.com/@iam_michelkhoury", logo: "assets/clients/michel-khoury.png", ok: true },
  ],

  // Studio de chaque vidéo du Drive : { "<id Drive de la vidéo>": "Nom exact d'un studio ci-dessus" }.
  // Les ids sont dans client/previews.js (items[].id). Rempli par Cyriaque ; vide = la vidéo n'est rattachée à aucun studio.
  // 15/11/2026 : rattachements vérifiés (chaînes YouTube, Vault) ; Elevéte → The Move Miami et Confessions Nocturnes → Prime Studio (réponse de Cyriaque).
  // Un clic sur un studio de la bande défilante ouvre toutes ses vidéos.
  videoStudios: {
    // 03/12/2026 : l'extrait podcast de Hannah (id 1f_J_-…) est retiré de Podcast Premium à la demande de Cyriaque
    // (fichier gardé dans le Drive, dossier « Retirés du portfolio (archives) »). Son reel IN IT le remplace côté Reels Premium.
    "1xaBUnQsS67MxAvgaiWtCYp-FezuG4yUU": "The Move Miami", // Hannah IN IT · Stop Keeping Your Dreams To Yourself (reel)
    "1ia8YtxhGMepr49X4Mi-y3vLvcmnMtajV": "The Move Miami", // CV Studio Miami · 2
    "1lbWrUp4jGpwnH38HCs9LqOG0EM6cKim9": "The Move Miami", // CV Studio Miami · 5
    "1eKPTAC37BuDmq3wq-TAmLzksJy1F1Axa": "The Move Miami", // Elevate · Intro ép. 1
    "1wyl7MzSfbkSST_friOOq5kTZjYQn7jWs": "The Move Miami", // Elevate · Intro ép. 2
    "1Bx_vj9K-icym2lo9Nqt6JfQ5lzb9j86a": "The Move Miami", // Elevate · Trailer
    "1GpUlBRqN4MYmbA4-PjMnKH4YnG3AxA0C": "The Move Miami", // Elevate Pod · Ép. 1
    "1Hhp3QD_4Qk3KyGtFAwLKlIcAKvvG6b0Q": "The Move Miami", // Elevate · Trailer vertical
    "1hIvkk9431OmmQM6usDhbXG3eydu11pOn": "A Life Elsewhere", // A Black Woman in Asia · Best of
    "146h9bG0lgmIXeHNP3yt-KZ6NsDBWUJxl": "A Life Elsewhere", // miniature 7 Kids in Jamaica
    "1HU0wT3VhG9k7x0FTNN7NTQo16zC-cy0e": "A Life Elsewhere", // miniature I Couldn't Have Kids
    "1GcXWVCtbrnLeLEVqgtI4QKgkVYG14dcM": "A Life Elsewhere", // miniature Police in Africa
    "1Eoj9L5vk7p1rvXk8Qr3uurR4MSGJS_B4": "A Life Elsewhere", // miniature She Planned South America
    "1yMlP5CZiMRX0DehPgIdiPckXW4QBc078": "Republichild", // Face cam · 5 questions avant de gronder
    "1sPc2MSZ-TFuidpTFyqDRREZNxyBgpGyE": "Republichild", // Face cam · Quatre ans de thérapie en une minute
    "1m48K23ucswdDvCV_NFQm8o6NVfAWzcUh": "Republichild", // Face cam · Ta colère cache autre chose
    "1wQdNbard2nbSwnVHaiisf8xG33Iyvpwe": "Republichild", // Réaction reportage · Plaquée pour une orange
    "1zXw93BnEDrJYwZFyAMpsqZm9ytlj0ACH": "Republichild", // Réaction reportage · Ses vêtements par la fenêtre
    "1J9dRVR-7GZoTAyd7vVn5dNpYfdCNl0fx": "Republichild", // Réaction Super Nanny · C'était mieux sans vous
    "1VCtvLyQceRz8bIklaOGO0V99n1g5mSip": "Republichild", // Réaction Super Nanny · Tu veux que je te fasse pareil
    "1VKIFBNjLidFQL_a8RUmzSVictXBFxufm": "Republichild", // Trend · La trend Jessica
    // Lot du 15/11 (liens YouTube et Frame.io envoyés par Cyriaque)
    "17zWejEslQvx6jTLM9TN2TGr6NoHlZ0gg": "A Life Elsewhere", // Ex-military cop, found God in Bali (YouTube, extrait 4 min)
    "1ImYdE9qz0uc9zpnUOoW4piZMWg6PC7-R": "A Life Elsewhere", // A Japanese woman in Cambodia (YouTube, extrait 4 min)
    "17sSZiXWxC9hxIol1Fu597F2AXSxHTzjK": "The Move Miami", // Elevéte with Andrea · Dance conventions (YouTube, extrait 4 min)
    "1GIIaeJ9UmqHbrXKLedqonTeCLWiaNpTK": "Michel Khoury", // Avocate, emprise et couple toxique (YouTube, extrait 4 min)
    "1Sr9R7fMh9vvocbLHd0QKgXztDXQo2ffK": "The Move Miami", // IN IT · VSL Barefaced pour les auditeurs (Frame.io)
    "1_SGIX3EOlhkTFdzw1zlJsredHSGqbtBU": "The Move Miami", // IN IT · VSL Barefaced Holiday Sale (Frame.io)
    "1GKB2yKG3EEl2w3PBF411yJelPpAcRH7M": "The Move Miami", // CV Studio Miami · Los 5 principios de la nutrición (YouTube, extrait 4 min)
    "1J0n19Z3xd3nKCJZMlvSUZAojTiv5ruXG": "The Move Miami", // CV Studio Miami · Kyle's coaching story (YouTube, extrait 4 min)
    "1UaasCSgfpaGecfNBLLAf4Qeq6lNn5Pfe": "The Move Miami", // IN IT Podcast · The Motherload of the Mental Load (YouTube, extrait 4 min)
    "1QhuZers9XpAWekoe1Ph8q65NdeCOHsw4": "Prime Studio", // Confessions Nocturnes · Aïna (YouTube, extrait 4 min) — rattachement donné par Cyriaque
  },

  contactEmail: "cyriaque.gely@ds-editing.com",
  contactPhone: "",  // numéro pro à ajouter plus tard
  trustpilot: "https://www.trustpilot.com/review/ds-editing.com",
};

// Vignette d'une vidéo : poster, thumb, sinon celle de YouTube.
window.dsThumb = function (item) {
  if (item.poster) return item.poster;
  if (item.thumb) return item.thumb;
  const yt = (item.url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/);
  return yt ? `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg` : "";
};
// Lien d'intégration (fenêtre) : YouTube et Vimeo, sinon null (nouvel onglet).
window.dsEmbed = function (url) {
  const yt = (url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`;
  const vm = (url || "").match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`;
  return null;
};

// Traductions NL / DA (accueil). Le français et l'anglais restent au-dessus.
(function () {
  var X = {"nl": {"types": {"podcast-interview": ["Podcast & Interview", "Multicam · Talk"], "vsl": ["Ads / VSL", "Salesvideo’s · Meta · TikTok · YouTube"], "reels-shorts": ["Reels & Shorts", "TikTok · Instagram · Shorts"], "youtube-docu": ["YouTube & Docu", "Reacties · Face cam · Long-form"], "ia": ["AI-video’s", "Gegenereerd · Gemonteerd"], "miniatures": ["Thumbnails", "Covervisuals"], "trailers": ["Trailers", "60–90 s voor socials"]}, "tiers": {"standard": ["Standard", "Strakke, goed getimede montage, eenvoudige graphics, gemixt geluid, eenvoudige intro."], "premium": ["Premium", "Standard + een pakkende cold open van 45 s, motion titles, sound design."], "signature": ["Signature", "Premium + een intro in “Diary of a CEO”-stijl, premium B-roll, prioritaire levering."]}}, "da": {"types": {"podcast-interview": ["Podcast & Interview", "Multicam · Talk"], "vsl": ["Ads / VSL", "Salgsvideoer · Meta · TikTok · YouTube"], "reels-shorts": ["Reels & Shorts", "TikTok · Instagram · Shorts"], "youtube-docu": ["YouTube & Docu", "Reaktioner · Face cam · Long-form"], "ia": ["AI-videoer", "Genereret · Klippet"], "miniatures": ["Thumbnails", "Covervisuals"], "trailers": ["Trailere", "60–90 s til sociale medier"]}, "tiers": {"standard": ["Standard", "Rent klip med tempo, enkel grafik, mixet lyd, enkel intro."], "premium": ["Premium", "Standard + en slagkraftig cold open på 45 s, animerede titler, sounddesign."], "signature": ["Signature", "Premium + en intro i “Diary of a CEO”-stil, premium b-roll, prioriteret levering."]}}}, P = window.DS_PORTFOLIO;
  Object.keys(X).forEach(function (l) { ["types", "tiers"].forEach(function (k) { (P[k] || []).forEach(function (o) { if (X[l][k][o.slug]) o[l] = X[l][k][o.slug]; }); }); });
})();
