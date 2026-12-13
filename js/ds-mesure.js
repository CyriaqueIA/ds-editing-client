/* ============================================================
   DS Editing — Google Tag Manager : Google Ads + Google Analytics 4 (12/12/2026)

   Remplace lp/ds-gads.js (tag Google Ads codé en dur dans les pages lp/*).
   Chargé sur toutes les pages publiques par js/ds-track.js, et directement par /confirmation/.
   Les balises elles-mêmes (Google Ads, conversion, GA4) se règlent dans Tag Manager, pas ici.

   Vie privée : mode de consentement v2, branché sur la bannière cookies maison (localStorage ds_consent, js/ds-track.js).
   Toujours, avant Tag Manager : « default » = tout refusé. Accord déjà donné → « update » accordé tout de suite ;
   « Accepter » / « Refuser » dans la bannière → « update » (js/ds-track.js appelle dsGtm.consent).

   Pas chargé : pour l'équipe (localStorage ds_team, comme les visites) ni en aperçu local (127.0.0.1, localhost).
   Exception : ?gtm_debug=… dans l'adresse (mode Aperçu de Tag Manager) le charge quand même.

   Demande de montage offert (js/ds-essai.js) :
   - dsGtm.hold(info) : garde la demande quelques minutes (sessionStorage ds_lead) avant d'ouvrir /confirmation/ ;
   - dsGtm.release() : sur /confirmation/, envoie l'événement une seule fois (un rechargement ou une visite directe ne compte rien) ;
   - dsGtm.lead(info) : envoie tout de suite (vidéo encore en cours d'envoi : la personne reste sur la page).
   Événement dataLayer : { event: 'ds_lead', ds_page, ds_lang, ds_em, ds_ph } → déclencheur « ds_lead » dans Tag Manager.
   ds_em et ds_ph (conversions avancées, hachés par Google avant l'envoi) seulement si la bannière a été acceptée.
   ============================================================ */
(function () {
  'use strict';
  if (window.dsGtm) return;
  var GTM = 'GTM-TBBDF93Z';   /* conteneur « ds-editing.com » (compte Tag Manager « DS Editing », 12/12/2026) ; vide = rien n'est chargé */
  var TTL = 15 * 60 * 1000;   /* une demande gardée plus de 15 min n'est plus comptée */

  var get = function (s, k) { try { return window[s].getItem(k); } catch (e) { return null; } };
  var put = function (s, k, v) { try { if (v == null) window[s].removeItem(k); else window[s].setItem(k, v); } catch (e) {} };

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  var consent = function () { return get('localStorage', 'ds_consent') === 'yes'; };
  function signals(granted) {
    var v = granted ? 'granted' : 'denied';
    /* ad_personalization toujours refusé : pas de reciblage publicitaire (la page Confidentialité n'en parle pas) */
    return { ad_storage: v, ad_user_data: v, ad_personalization: 'denied', analytics_storage: v };
  }
  function setConsent(granted) { gtag('consent', 'update', signals(granted)); }

  /* 1. avant tout : tout refusé ; 2. accord déjà donné : « update » accordé, avant le chargement de Tag Manager */
  var d = signals(false); d.wait_for_update = 500;
  gtag('consent', 'default', d);
  if (consent()) setConsent(true);

  var TEAM = get('localStorage', 'ds_team') === '1';
  var LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
  var DEBUG = /[?&]gtm_debug=/.test(location.search);
  var ON = !!GTM && (DEBUG || (!TEAM && !LOCAL));
  if (ON) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM);
    document.head.appendChild(s);
  }

  /* e-mail et téléphone normalisés (Google les hache avant l'envoi), seulement avec l'accord de la bannière */
  function userData(info) {
    var o = {};
    if (!consent() || !info) return o;
    var em = String(info.email || '').trim().toLowerCase(), ph = String(info.phone || '').replace(/[\s().-]/g, '');
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) o.em = em;
    if (/^\+[1-9][0-9]{7,14}$/.test(ph)) o.ph = ph;   // format E.164 seulement (sinon Google l'ignore)
    return o;
  }
  function lead(info) {
    info = info || {};
    var u = info.em || info.ph ? { em: info.em, ph: info.ph } : userData(info);
    window.dataLayer.push({ event: 'ds_lead', ds_page: String(info.page || '').slice(0, 60), ds_lang: info.lang || '', ds_em: u.em, ds_ph: u.ph });
    window.dataLayer.push({ ds_em: undefined, ds_ph: undefined });   // l'e-mail ne reste pas dans le dataLayer
  }
  function hold(info) {
    info = info || {};
    var u = userData(info);
    put('sessionStorage', 'ds_lead', JSON.stringify({ page: info.page || '', path: info.path || '', lang: info.lang || '', at: Date.now(), em: u.em, ph: u.ph }));
  }
  function release() {
    var raw = get('sessionStorage', 'ds_lead'); put('sessionStorage', 'ds_lead', null);
    var l = null; try { l = JSON.parse(raw || 'null'); } catch (e) { l = null; }
    if (!l || !l.at || Date.now() - l.at > TTL) return null;
    lead(l);
    return l;
  }

  window.dsGtm = { on: ON, consent: setConsent, lead: lead, hold: hold, release: release };
  /* ancien nom (js/ds-page.js, lp/ds-lp.js) */
  window.dsGads = { ready: ON, consent: setConsent, lead: function (x) { lead({ page: x && x.page, email: x && x.email, phone: x && x.phone }); } };
})();
