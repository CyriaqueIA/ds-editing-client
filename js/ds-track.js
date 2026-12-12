/* ============================================================
   DS Editing — suivi des visites du site public + bannière cookies (01/10/2026)
   - Bannière en bas de page (4 langues) : Accepter / Refuser, choix gardé dans localStorage ds_consent.
   - Après 20 s de présence : la visite est enregistrée (Supabase, site_visit_start) → alerte Telegram.
     Sans consentement : pays, sections vues, durée, provenance. Avec : + IP, clics, vidéo PostHog.
   - Mise à jour toutes les 15 s et quand l'onglet est quitté (site_visit_update).
   - window.dsTrack.lead(kind, data) : formulaire de contact / portfolio (site_lead_add) ; dsTrack.booked(email) : appel réservé.
   - Pages suivies (09/11/2026) : accueil, services/*.html, client/portfolio.html (bannière après le pop-up cadeau).
   - Équipe exclue : ?team=1 (ou une connexion au CRM) pose localStorage ds_team ; ?team=0 l'enlève.
   - PostHog : window.DS_POSTHOG.key dans index.html (vide = pas de vidéo).
   Lecture : ds-editing.com/crm/ → onglet « Visits » (Cyriaque, Sajid).
   - Parcours Google Ads (11/12/2026, base : parcours_google_ads_v1.sql) :
     · TOUJOURS (fait partie de la provenance) : clic pub (gclid / gbraid / wbraid / utm_medium=cpc) → la visite est enregistrée dès 5 s
       (l'alerte Telegram attend 20 s, en base) ; paramètres du clic (mot-clé kw, correspondance mt, appareil dev, réseau net, emplacement plc, utm_*)
       gardés dans sessionStorage ds_click (même clé et même contenu que lp/ds-lp.js) et envoyés avec la visite et avec la demande ;
     · SEULEMENT APRÈS « Accepter » (choix de Cyriaque du 11/12, refusé aussi par la base) : frise de la session (sessionStorage ds_events) :
       pages, vidéos lancées, formulaire commencé, dépôt de fichier, demande envoyée, abandon ; défilement maximal (%) ; durée cumulée
       sur toutes les pages (ds_t0, ds_dur, ds_scroll). Sans consentement, aucune de ces clés n'est posée dans le navigateur.
       Pas de texte saisi, pas de nom de fichier : seulement des étiquettes (chemin de page, titre de vidéo, nom du champ) ;
     · dsTrack.event(k, l) et dsTrack.sync() (promesse : la visite est à jour en base avant l'envoi d'une demande, js/ds-essai.js).
   ============================================================ */
(function () {
  'use strict';
  var RPC = 'https://xkanmjlpysxpohsuqvwg.supabase.co/rest/v1/rpc/';
  var KEY = 'sb_publishable_lIZtV_WtN5NcGSb0dnfaiQ_AgKYBIVa';
  var PH = window.DS_POSTHOG || {};
  var START_AFTER = 20, EVERY = 15;

  var get = function (s, k) { try { return window[s].getItem(k); } catch (e) { return null; } };
  var put = function (s, k, v) { try { if (v == null) window[s].removeItem(k); else window[s].setItem(k, v); } catch (e) {} };
  var rnd = function (n) { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789', a = new Uint8Array(n), o = ''; (window.crypto || window.msCrypto).getRandomValues(a); for (var i = 0; i < n; i++) o += c[a[i] % c.length]; return o; };
  function rpc(fn, body, keepalive) {
    try {
      return fetch(RPC + fn, { method: 'POST', keepalive: !!keepalive, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }
  var lang = function () { var l = document.documentElement.lang; return ['en', 'fr', 'nl', 'da'].indexOf(l) >= 0 ? l : 'en'; };

  /* équipe */
  var qs = location.search;
  if (/[?&]team=1\b/.test(qs)) put('localStorage', 'ds_team', '1');
  if (/[?&]team=0\b/.test(qs)) put('localStorage', 'ds_team', null);
  var TEAM = get('localStorage', 'ds_team') === '1';

  /* consentement */
  var consent = function () { return get('localStorage', 'ds_consent') === 'yes'; };

  /* Google Tag Manager (Google Ads + Google Analytics, mode de consentement) : js/ds-mesure.js, une seule fois par page (12/12/2026) */
  if (!window.dsGtm && !document.querySelector('script[src$="/js/ds-mesure.js"]')) {
    var gtmJs = document.createElement('script'); gtmJs.src = '/js/ds-mesure.js'; document.head.appendChild(gtmJs);
  }

  /* provenance (premier écran de la session) */
  function source() {
    var saved = get('sessionStorage', 'ds_src'); if (saved) { try { return JSON.parse(saved); } catch (e) {} }
    var p = new URLSearchParams(location.search), ref = document.referrer || '', host = '';
    try { host = ref ? new URL(ref).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    if (host === location.hostname.replace(/^www\./, '')) host = '';
    var MAP = [[/linkedin|lnkd\.in/, 'LinkedIn'], [/instagram/, 'Instagram'], [/facebook|fb\.com|fb\.me/, 'Facebook'], [/google\./, 'Google'], [/bing\./, 'Bing'], [/duckduckgo/, 'DuckDuckGo'], [/youtube|youtu\.be/, 'YouTube'], [/t\.co$|twitter|x\.com/, 'X'], [/tiktok/, 'TikTok'], [/trustpilot/, 'Trustpilot'], [/mail\.|outlook|gmail/, 'E-mail'], [/waalaxy/, 'Waalaxy'], [/chatgpt|openai|perplexity|claude\.ai/, 'IA (ChatGPT…)']];
    var named = p.get('utm_source') || p.get('ref') || p.get('src');
    var auto = ''; MAP.forEach(function (m) { if (!auto && host && m[0].test(host)) auto = m[1]; });
    var s = { source: named || auto || host || '', medium: p.get('utm_medium') || '', campaign: p.get('utm_campaign') || '', referrer: ref.slice(0, 300), landing: (location.pathname + location.search + location.hash).slice(0, 300) };
    put('sessionStorage', 'ds_src', JSON.stringify(s));
    return s;
  }
  var SRC = source();

  /* clic publicitaire : mêmes clés et même stockage que lp/ds-lp.js (sessionStorage ds_click), lu ici parce que ce fichier se charge avant */
  var AD_KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'kw', 'mt', 'net', 'dev', 'plc'];
  function adClick() {
    var saved = {};
    try { saved = JSON.parse(get('sessionStorage', 'ds_click') || '{}') || {}; } catch (e) { saved = {}; }
    var q = new URLSearchParams(location.search), fresh = false;
    AD_KEYS.forEach(function (k) { var v = q.get(k); if (v) { saved[k] = v.slice(0, 200); fresh = true; } });
    if (fresh) { saved.landed_at = new Date().toISOString(); saved.landing = location.pathname; put('sessionStorage', 'ds_click', JSON.stringify(saved)); }
    return saved;
  }
  var AD = adClick();
  var IS_AD = !!(AD.gclid || AD.gbraid || AD.wbraid || /^(cpc|ppc|paid)/i.test(AD.utm_medium || ''));
  if (IS_AD) START_AFTER = 5;   // un visiteur payé qui repart vite reste visible (l'alerte Telegram, elle, attend 20 s)

  /* ---------- bannière cookies ---------- */
  var TXT = {
    en: { t: 'We use cookies for visit statistics, session recordings (anything you type is masked) and to measure our ads (Google Ads, Google Analytics).', ok: 'Accept', no: 'Refuse', pol: 'Privacy policy' },
    fr: { t: 'Nous utilisons des cookies pour les statistiques de visite, l’enregistrement des sessions (ce que vous tapez est masqué) et la mesure de nos publicités (Google Ads, Google Analytics).', ok: 'Accepter', no: 'Refuser', pol: 'Politique de confidentialité' },
    nl: { t: 'We gebruiken cookies voor bezoekstatistieken, sessie-opnames (wat je typt wordt afgeschermd) en om onze advertenties te meten (Google Ads, Google Analytics).', ok: 'Accepteren', no: 'Weigeren', pol: 'Privacybeleid' },
    da: { t: 'Vi bruger cookies til besøgsstatistik, optagelse af sessioner (det, du skriver, skjules) og til at måle vores annoncer (Google Ads, Google Analytics).', ok: 'Accepter', no: 'Afvis', pol: 'Privatlivspolitik' }
  };
  var bar = null;
  function paintBar() {
    if (!bar) return; var x = TXT[lang()];
    bar.querySelector('.ck-t').textContent = x.t; bar.querySelector('.ck-ok').textContent = x.ok; bar.querySelector('.ck-no').textContent = x.no;
    var a = bar.querySelector('.ck-pol'); a.textContent = x.pol; a.href = '/privacy.html?lang=' + lang();
  }
  function showBar() {
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'ckbar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Cookies');
      bar.innerHTML = '<p><span class="ck-t"></span> <a class="ck-pol" href="/privacy.html"></a></p><div class="ck-b"><button type="button" class="ck-no"></button><button type="button" class="ck-ok"></button></div>';
      bar.querySelector('.ck-ok').onclick = function () { decide('yes'); };
      bar.querySelector('.ck-no').onclick = function () { decide('no'); };
      document.body.appendChild(bar);
    }
    paintBar(); bar.hidden = false; requestAnimationFrame(function () { bar.classList.add('in'); ckh(); });
  }
  /* hauteur de la bannière → --ckh : le sticky « Réserver un appel » se pose au-dessus au lieu d'être caché (css/ds-consent.css) */
  function ckh() { if (bar && !bar.hidden) document.documentElement.style.setProperty('--ckh', bar.offsetHeight + 'px'); }
  window.addEventListener('resize', ckh);
  function decide(v) {
    put('localStorage', 'ds_consent', v); put('localStorage', 'ds_consent_at', new Date().toISOString());
    try { if (window.dsGtm) window.dsGtm.consent(v === 'yes'); } catch (e) {}   /* Google Ads + Analytics : « update » du mode de consentement */
    if (bar) { bar.classList.remove('in'); setTimeout(function () { bar.hidden = true; }, 300); }
    if (v === 'yes') { loadPosthog(); dirty = true; frise(); }
    else {
      if (window.posthog && posthog.opt_out_capturing) { try { posthog.opt_out_capturing(); } catch (e) {} }
      /* retrait : la frise s'arrête et ses clés quittent le navigateur (la base, elle, n'ajoute plus rien) */
      events = []; scrollMax = 0; ['ds_events', 'ds_t0', 'ds_dur', 'ds_scroll'].forEach(function (k) { put('sessionStorage', k, null); }); dirty = true;
    }
  }
  /* la bannière attend que la langue soit choisie (écran « Choose your language ») */
  function maybeBar() {
    if (get('localStorage', 'ds_consent')) return;
    if (document.getElementById('lgate') && !document.documentElement.classList.contains('lang-ok')) return;
    var g = document.getElementById('gift'); if (g && g.classList.contains('open')) return; /* portfolio : après le pop-up cadeau */
    showBar();
  }
  var giftEl = document.getElementById('gift'); if (giftEl) new MutationObserver(maybeBar).observe(giftEl, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(function () { maybeBar(); paintBar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'lang'] });
  document.addEventListener('click', function (e) { var a = e.target.closest('.js-cookies'); if (!a) return; e.preventDefault(); showBar(); });

  /* ---------- PostHog (vidéo des visites), seulement avec consentement ---------- */
  var phLoaded = false;
  function loadPosthog() {
    if (phLoaded || TEAM || !PH.key || !consent()) return; phLoaded = true;
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister identify alias set_config reset opt_in_capturing opt_out_capturing get_session_id get_distinct_id".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    posthog.init(PH.key, {
      api_host: PH.host || 'https://eu.i.posthog.com', person_profiles: 'identified_only',
      session_recording: { maskAllInputs: true, maskTextSelector: '.ph-mask' },
      loaded: function (ph) { ph.register({ ds_visit: TOKEN, ds_source: SRC.source || 'direct' }); dirty = true; }
    });
  }
  function phSession() { try { return window.posthog && posthog.get_session_id ? posthog.get_session_id() || null : null; } catch (e) { return null; } }

  /* ---------- la visite ---------- */
  var TOKEN = get('sessionStorage', 'ds_visit') || rnd(24); put('sessionStorage', 'ds_visit', TOKEN);
  var started = get('sessionStorage', 'ds_visit_started') === '1';
  var visible = 0, last = Date.now(), sections = [], clicks = [], clickCount = 0, formStarted = false, dirty = false, lastFlush = START_AFTER;
  try { sections = JSON.parse(get('sessionStorage', 'ds_sections') || '[]'); } catch (e) {}
  /* Tout ce bloc (durée cumulée, frise, défilement) : seulement avec consentement. Sans : rien n'est lu ni posé, comme avant le 11/12. */
  var C0 = consent();
  /* durée cumulée des pages précédentes de la session (avant : seule la page la plus longue comptait) */
  var base = C0 ? Math.max(0, parseInt(get('sessionStorage', 'ds_dur') || '0', 10) || 0) : 0;
  var total = function () { return base + visible; };
  /* frise de la session : [{t: secondes depuis l'arrivée, k: type, l: étiquette, d?: secondes regardées}] */
  var T0 = C0 ? parseInt(get('sessionStorage', 'ds_t0') || '', 10) : 0; if (!(T0 > 0)) { T0 = Date.now(); if (C0) put('sessionStorage', 'ds_t0', String(T0)); }
  var events = []; if (C0) { try { events = JSON.parse(get('sessionStorage', 'ds_events') || '[]') || []; } catch (e) { events = []; } }
  var scrollMax = C0 ? Math.max(0, parseInt(get('sessionStorage', 'ds_scroll') || '0', 10) || 0) : 0;
  var EV_KINDS = ['page', 'video', 'form', 'upload', 'upload_ok', 'upload_err', 'link', 'submit', 'sent', 'abandon', 'cta'];
  function ev(k, l, extra) {
    if (!consent() || EV_KINDS.indexOf(k) < 0 || events.length >= 120) return null;
    var e = { t: Math.max(0, Math.round((Date.now() - T0) / 1000)), k: k, l: String(l == null ? '' : l).replace(/\s+/g, ' ').trim().slice(0, 80) };
    if (extra && extra.d != null) e.d = Math.max(0, Math.round(extra.d));
    events.push(e); put('sessionStorage', 'ds_events', JSON.stringify(events)); dirty = true;
    return e;
  }
  function saveEvents() { if (consent()) put('sessionStorage', 'ds_events', JSON.stringify(events)); }
  /* « Accepter » en cours de visite : la frise commence ici, par la page en cours */
  function frise() {
    if (TEAM) return;
    put('sessionStorage', 'ds_t0', String(T0));
    var lp = null; for (var i = events.length - 1; i >= 0; i--) { if (events[i].k === 'page') { lp = events[i].l; break; } }
    if (lp !== location.pathname) ev('page', location.pathname);
  }
  var vid = function () { if (!consent()) return null; var v = get('localStorage', 'ds_vid'); if (!v) { v = rnd(20); put('localStorage', 'ds_vid', v); } return v; };
  var device = function () { var w = Math.min(screen.width, innerWidth); return /Mobi|Android|iPhone/i.test(navigator.userAgent) || w < 700 ? 'mobile' : w < 1100 ? 'tablet' : 'desktop'; };
  var browser = function () { var u = navigator.userAgent; return /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Other'; };
  function tick() { var now = Date.now(); if (document.visibilityState === 'visible') visible += (now - last) / 1000; last = now; }
  function payload() {
    var p = { consent: consent(), lang: lang(), sections: sections.slice(0, 60), duration: Math.round(total()), form_started: formStarted, click_count: clickCount, posthog_session: consent() ? phSession() : null, visitor_id: vid() };
    if (IS_AD) p.ad = AD;
    if (consent()) { p.clicks = clicks.slice(-150); p.events = events.slice(0, 120); p.scroll = scrollMax; }
    return p;
  }
  function start() {
    started = true; put('sessionStorage', 'ds_visit_started', '1');
    var p = payload(); p.tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || ''); p.device = device(); p.browser = browser();
    p.source = SRC.source; p.medium = SRC.medium; p.campaign = SRC.campaign; p.referrer = SRC.referrer; p.landing = SRC.landing;
    dirty = false;
    return rpc('site_visit_start', { p_token: TOKEN, p: p });
  }
  function flush(keep) { if (!started || !dirty) return Promise.resolve(); dirty = false; return rpc('site_visit_update', { p_token: TOKEN, p: payload() }, keep); }
  function keepDur() { if (!consent()) return; put('sessionStorage', 'ds_dur', String(Math.round(total()))); put('sessionStorage', 'ds_scroll', String(scrollMax)); }

  if (!TEAM) {
    setInterval(function () {
      tick();
      if (!started && total() >= START_AFTER) start();
      else if (started && visible - lastFlush >= EVERY) { lastFlush = visible; dirty = true; flush(); }
    }, 1000);
    document.addEventListener('visibilitychange', function () { tick(); if (document.visibilityState === 'hidden') { keepDur(); dirty = true; flush(true); } });
    window.addEventListener('pagehide', function () {
      tick(); keepDur();
      /* formulaire commencé puis page quittée sans demande envoyée */
      if (formStarted && !events.some(function (e) { return e.k === 'sent'; }) && !events.some(function (e) { return e.k === 'abandon' && e.l === location.pathname; })) ev('abandon', location.pathname);
      dirty = true; flush(true);
    });

    /* page vue (une ligne par page, pas de doublon au rechargement) ; avec consentement seulement */
    if (C0) frise();
    /* défilement maximal (en % de la page), avec consentement seulement */
    window.addEventListener('scroll', function () {
      if (!consent()) return;
      var h = document.documentElement.scrollHeight - innerHeight; if (h <= 0) return;
      var pct = Math.min(100, Math.round(scrollY / h * 100)); if (pct > scrollMax) { scrollMax = pct; dirty = true; }
    }, { passive: true });
    /* vidéos regardées : seulement une vraie lecture (avec le son ou avec les contrôles), pas l'aperçu muet au survol ni la vidéo de fond */
    var vEv = typeof WeakMap === 'function' ? new WeakMap() : null;
    function vLabel(v) {
      var c = v.closest && v.closest('.vcard,.vtest,.vt,figure,article,li');
      var lab = c && c.querySelector && c.querySelector('.lab,figcaption,.name,b,h3,h4');
      var img = c && c.querySelector && c.querySelector('img[alt]');
      var src = (v.currentSrc || v.src || '').split('/').pop().replace(/\.[a-z0-9]+(\?.*)?$/i, '');
      return (v.getAttribute('aria-label') || v.title || (lab && lab.textContent) || (img && img.alt) || src || 'video').trim();
    }
    document.addEventListener('play', function (e) {
      var v = e.target; if (!v || v.tagName !== 'VIDEO' || (v.muted && !v.controls)) return;
      if (vEv && vEv.get(v)) return;
      var x = ev('video', vLabel(v)); if (x && vEv) vEv.set(v, x);
    }, true);
    function vStop(e) {
      var v = e.target; if (!v || v.tagName !== 'VIDEO' || !vEv) return;
      var x = vEv.get(v); if (!x) return;
      var d = Math.round(v.currentTime || 0); if (d > (x.d || 0)) { x.d = d; saveEvents(); dirty = true; }
    }
    document.addEventListener('pause', vStop, true); document.addEventListener('ended', vStop, true);

    /* sections vues */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var k = e.target.getAttribute('data-trk'); if (e.isIntersecting && sections.indexOf(k) < 0) { sections.push(k); put('sessionStorage', 'ds_sections', JSON.stringify(sections)); dirty = true; } });
      }, { threshold: 0.35 });
      /* nom d'une section : son id, sinon sa 1re classe (pages services) ; préfixé par la page hors accueil */
      var pg = location.pathname.replace(/\/index\.html$|\/$/, '').split('/').pop().replace(/\.html$/, '');
      document.querySelectorAll('section, footer').forEach(function (s) { var k = s.id || s.classList[0] || s.tagName.toLowerCase(); s.setAttribute('data-trk', pg ? pg + ':' + k : k); io.observe(s); });
    }
    /* clics (le libellé seulement ; jamais le contenu des champs) */
    document.addEventListener('click', function (e) {
      var el = e.target.closest('a,button,[data-video],.ep,.js-client,.js-book,label,summary'); if (!el) return;
      clickCount++; dirty = true;
      /* bouton d'appel à l'action (vers le bloc de demande) : étape du parcours, texte du bouton seulement */
      if (el.matches('a[href*="#brief"],a[href*="#contact"],.btn-ac') && !el.closest('form,.dse')) ev('cta', (el.innerText || el.getAttribute('aria-label') || '').slice(0, 60));
      if (!consent()) return;
      var l = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('href') || el.className || '').replace(/\s+/g, ' ').trim().slice(0, 70);
      tick(); clicks.push({ t: Math.round(visible), l: l || '(sans texte)' });
    }, true);
    /* formulaire commencé */
    document.addEventListener('focusin', function (e) {
      if (!formStarted && e.target.matches && e.target.matches('input,textarea,select') && !e.target.closest('.ckbar')) {
        formStarted = true; dirty = true; ev('form', e.target.name || e.target.type || '');
      }
    });

    loadPosthog();
  }

  maybeBar();

  window.dsTrack = {
    lead: function (kind, d) {
      d = d || {}; if (!TEAM) ev('sent', kind); if (!TEAM && started) { dirty = true; flush(); }
      var sent = rpc('site_lead_add', { p: { kind: kind, name: d.name || '', email: d.email || '', phone: d.phone || '', studio: d.studio || '', project_type: d.project_type || '', message: d.message || '', lang: lang(), visit_token: TEAM ? null : TOKEN } });
      if (!TEAM && consent() && window.posthog && posthog.identify && d.email) { try { posthog.identify(d.email, { name: d.name || '', studio: d.studio || '' }); } catch (e) {} }
      /* promesse : true si la base a bien enregistré la demande (les pages d'arrivée s'en servent pour confirmer au visiteur) */
      return Promise.resolve(sent).then(function (r) {
        if (!r || !r.ok) return false;
        return r.json().then(function (j) { return !!(j && j.ok); }, function () { return true; });
      }).catch(function () { return false; });
    },
    booked: function (email) {
      if (TEAM) return;
      if (!started) start();
      setTimeout(function () { rpc('site_visit_booked', { p_token: TOKEN, p_email: email || null }); }, started ? 0 : 1500);
      if (consent() && window.posthog && posthog.identify && email) { try { posthog.identify(email); } catch (e) {} }
    },
    cookies: showBar,
    /* étape du parcours (js/ds-essai.js : upload, upload_ok, upload_err, link, submit, sent) */
    event: function (k, l, extra) { if (TEAM) return; ev(k, l, extra); },
    /* la visite est créée ou mise à jour en base ; promesse résolue au plus tard après 2,5 s (une demande ne doit jamais attendre plus) */
    sync: function () {
      if (TEAM) return Promise.resolve(null);
      tick(); dirty = true;
      var p = started ? flush() : start();
      return Promise.race([Promise.resolve(p).then(function () { return TOKEN; }, function () { return TOKEN; }),
        new Promise(function (ok) { setTimeout(function () { ok(TOKEN); }, 2500); })]);
    },
    token: function () { return TEAM ? null : TOKEN; },
    click: function () { return AD; }
  };
})();
