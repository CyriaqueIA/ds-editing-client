/* ============================================================
   DS Editing — tag Google Ads des pages d'atterrissage (lp/*)

   UNE SEULE CHOSE À FAIRE le jour où le compte Google Ads existe :
   remplir les deux valeurs ci-dessous. Rien d'autre à changer dans les pages.

     id    = identifiant du compte, visible en haut à droite de Google Ads,
             au format AW-123456789
     lead  = libellé de l'action de conversion « Lead — formulaire LP »
             (Google Ads > Objectifs > Conversions > l'action > Configurer le tag
              > « Utiliser un extrait de code Google Ads » : il contient
              'send_to': 'AW-123456789/AbC-D_efGhIjK', la partie après le / )

   Tant que id est vide, aucun script Google n'est chargé et aucun cookie
   publicitaire n'est posé : les pages fonctionnent normalement.

   Vie privée : mode de consentement (Consent Mode v2) branché sur la bannière
   cookies maison (localStorage ds_consent, voir js/ds-track.js).
   Toujours, avant le tag : « default » = tout refusé. Puis « update » seulement :
   accord déjà donné (visite précédente) → « update » accordé tout de suite ;
   « Accepter » → « update » accordé ; « Refuser », même après « Accepter » →
   « update » refusé (corrigé le 11/12 : avant, un « default » ignoré par Google). Les conversions refusées sont quand même comptées par Google en
   modélisation, et le mail du lead contient de toute façon le mot-clé.
   ============================================================ */
window.DS_GADS = {
  id: 'AW-18610308835',        /* compte Google Ads 700-020-7900 */
  lead: 'QctzCNPd4MUdEOONi6pF'  /* action de conversion « Lead — formulaire LP » */
};

(function () {
  'use strict';
  var C = window.DS_GADS || {};

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  var consent = function () { try { return localStorage.getItem('ds_consent') === 'yes'; } catch (e) { return false; } };

  function signals(granted) {
    var v = granted ? 'granted' : 'denied';
    return { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
  }
  /* changement de choix : toujours un « update » (un 2e « default » est ignoré par Google) */
  function pushConsent(granted) { gtag('consent', 'update', signals(granted)); }

  if (!C.id) {
    /* Tag non configuré : on expose quand même l'API pour que les pages ne plantent pas. */
    window.dsGads = { ready: false, lead: function () {}, consent: pushConsent };
    return;
  }

  /* 1. avant tout : tout refusé ; 2. accord déjà donné : « update » accordé, avant le chargement du tag et sa configuration */
  var d = signals(false); d.wait_for_update = 500;
  gtag('consent', 'default', d);
  if (consent()) pushConsent(true);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.id);
  document.head.appendChild(s);

  gtag('js', new Date());
  gtag('config', C.id, { allow_enhanced_conversions: true });

  /* La bannière cookies écrit dans localStorage : on relaie le choix au tag. */
  document.addEventListener('click', function (e) {
    if (e.target.closest('.ck-ok')) setTimeout(function () { pushConsent(true); }, 50);
    if (e.target.closest('.ck-no')) setTimeout(function () { pushConsent(false); }, 50);
  }, true);

  window.dsGads = {
    ready: true,
    consent: pushConsent,
    lead: function (extra) {
      if (!C.lead) return;
      /* Conversions avancées (activées dans Google Ads le 05/12) : e-mail et téléphone du formulaire, normalisés ici et hachés
         par le tag Google avant l'envoi. Seulement si la bannière a été acceptée (choix de Cyriaque du 11/12) : sans consentement,
         rien n'est confié au tag, la conversion part seule (modélisée par Google). */
      if (consent()) try {
        var ud = {}, em = extra && String(extra.email || '').trim().toLowerCase(), ph = extra && String(extra.phone || '').replace(/[\s().-]/g, '');
        if (em && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) ud.email = em;
        if (ph && /^\+[1-9][0-9]{7,14}$/.test(ph)) ud.phone_number = ph;   // format E.164 seulement (sinon Google l'ignore)
        if (ud.email || ud.phone_number) gtag('set', 'user_data', ud);
      } catch (e) {}
      var p = { send_to: C.id + '/' + C.lead, value: 1.0, currency: 'EUR' };
      if (extra && extra.page) p.page = extra.page;
      gtag('event', 'conversion', p);
    }
  };
})();
