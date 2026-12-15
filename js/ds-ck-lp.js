/* DS Editing — pages d'arrivée Google Ads v2 (lp/*-v2) : la bannière cookies (js/ds-track.js, css/ds-consent.css)
   ne doit jamais cacher le formulaire « Montage offert », qui est à droite sur ordinateur.
   Sur ordinateur (2 colonnes, plus de 980 px), la bannière se pose en bas à gauche, à la largeur du texte de gauche,
   texte au-dessus et boutons dessous (Accepter et Refuser gardent la même taille).
   Sur téléphone et tablette (1 colonne), bannière compacte en bas (même texte). 15/12/2026, compacte le 16/12. */
(function () {
  var st = document.createElement('style');
  st.textContent =
    '.ckbar.ck-left{transform:translateY(16px);flex-direction:column;align-items:stretch;gap:12px;padding:14px 16px}' +
    '.ckbar.ck-left.in{transform:none}' +
    '.ckbar.ck-left .ck-b button{flex:1}' +
    /* le bandeau collant (#sticky) n'est jamais montré sur ces pages, mais css/ds-consent.css le remonte au-dessus de la bannière :
       caché tant qu'il n'a pas la classe show, sinon il dépasse et passe sur le formulaire */
    '.sticky:not(.show){visibility:hidden}' +
    /* tablette et téléphone (1 colonne) : bannière compacte, même texte, Accepter et Refuser toujours de même taille.
       Elle prenait jusqu'à 22 % de la hauteur d'un téléphone et couvrait le bouton d'envoi sur tablette. */
    '@media(max-width:980px){body .ckbar{bottom:6px;width:calc(100% - 12px);gap:10px;padding:8px 10px 8px 14px;border-radius:16px}' +
    'body .ckbar p{font-size:12px;line-height:1.4}' +
    'body .ckbar button{height:34px;min-width:0;padding:0 14px;font-size:13px}}' +
    '@media(max-width:640px){body .ckbar{flex-direction:column;align-items:stretch;gap:8px;padding:10px 12px}body .ckbar .ck-b button{flex:1}}';
  document.head.appendChild(st);

  var mq = window.matchMedia('(min-width:981px)');
  function fit() {
    var b = document.querySelector('.ckbar'), c = document.querySelector('.lph-intro');
    if (!b || !c) return;
    if (!mq.matches) { b.classList.remove('ck-left'); b.style.left = ''; b.style.width = ''; return; }
    var r = c.getBoundingClientRect();
    b.classList.add('ck-left');
    b.style.left = Math.round(r.left) + 'px';
    b.style.width = Math.round(Math.min(r.width, 600)) + 'px';
  }
  /* la bannière est ajoutée au body par js/ds-track.js : on la place dès qu'elle arrive */
  new MutationObserver(fit).observe(document.body, { childList: true });
  window.addEventListener('resize', fit);
  fit();
})();
