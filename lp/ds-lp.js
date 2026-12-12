/* ============================================================
   DS Editing — moteur des pages d'atterrissage Google Ads (lp/*)
   Autonome : ne dépend pas de js/ds-app.js (nav, panneaux, langues).
   1. Révélation au scroll (.rv-in → .in)
   2. Accordéon FAQ (.fq)
   3. Mémoire du clic publicitaire (gclid + utm) sur toute la session
   4. Formulaire → FormSubmit (contact@) + CRM interne (dsTrack.lead) + conversion Google Ads
   Mesure Google Ads et Google Analytics : Tag Manager, voir js/ds-mesure.js (12/12/2026).
   ============================================================ */
(function () {
  'use strict';

  /* Langue de la page (<html lang>) : les messages du formulaire et les nombres suivent. Anglais par défaut. */
  var FR = (document.documentElement.lang || '').toLowerCase().indexOf('fr') === 0;
  var TXT = FR ? {
    fill: 'Merci d\u2019indiquer votre nom, votre e-mail et quelques mots sur vos vidéos.',
    sending: 'Envoi…',
    fail: 'Un problème est survenu. Écrivez-nous à contact@ds-editing.com.',
    sent: 'Envoyé. On vous répond sous 24 h.'
  } : {
    fill: 'Please fill in your name, email and a short brief.',
    sending: 'Sending…',
    fail: 'Something went wrong. Email us at contact@ds-editing.com.',
    sent: 'Sent. We reply within 24 hours.'
  };

  /* ---------- 1. révélation au scroll ---------- */
  document.documentElement.classList.add('js');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rv-in').forEach(function (el) { io.observe(el); });
    /* .h2 : la feuille du site (ds-motion.css) masque les titres de section tant qu'ils n'ont pas .in ;
       sur le site c'est js/ds-app.js qui le pose, ici c'est ce fichier. Sans ça, aucun titre ne s'affiche.
       Seuil 0, comme sur le site : un titre entièrement masqué a une surface visible nulle,
       donc un seuil de 12 % ne se déclenche jamais. */
    var ioH = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ioH.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.h2').forEach(function (el) { ioH.observe(el); });
  } else {
    document.querySelectorAll('.rv-in,.h2').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 1 bis. preuve vidéo : survol = aperçu muet, clic = lecture avec le son ---------- */
  function wireVideos() {
    function pauseOthers(self) {
      document.querySelectorAll('.vcard video').forEach(function (o) { if (o !== self && !o.paused && !o.muted) o.pause(); });
    }
    document.querySelectorAll('.vcard[data-video]').forEach(function (card) {
      var src = card.getAttribute('data-video'), v = null, opened = false;

      function make(muted) {
        if (v) return v;
        v = document.createElement('video');
        v.src = src; v.playsInline = true; v.loop = !opened; v.muted = muted;
        v.preload = 'none'; v.setAttribute('tabindex', '-1');
        /* une seule vidéo avec le son à la fois : en relancer une (bouton lecture du lecteur) met les autres en pause.
           L'événement arrive après coup : si la vidéo a été mise en pause entre-temps, elle ne coupe personne. */
        v.addEventListener('play', function () {
          if (v.paused || v.muted) return;
          pauseOthers(v);
        });
        card.appendChild(v);
        return v;
      }
      /* aperçu au survol, seulement sur un vrai pointeur (pas sur mobile)
         et jamais sur un fichier lourd (data-nohover) : on ne télécharge pas 19 Mo pour un survol */
      if (!card.hasAttribute('data-nohover') && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
        card.addEventListener('mouseenter', function () {
          if (opened) return;
          make(true).play().catch(function () {});
        });
        card.addEventListener('mouseleave', function () {
          if (opened || !v) return;
          v.pause(); try { v.currentTime = 0; } catch (e) {}
        });
      }
      /* clic : lecture avec le son et les contrôles */
      card.addEventListener('click', function () {
        if (opened) return;
        opened = true;
        card.classList.add('playing');
        var el = make(false);
        el.muted = false; el.loop = false; el.controls = true;
        el.removeAttribute('tabindex');
        pauseOthers(el);
        /* son refusé par le navigateur : on relance en muet. Mise en pause par une autre vidéo (AbortError) : on ne relance rien. */
        el.play().catch(function (err) { if (err && err.name === 'AbortError') return; el.muted = true; el.play().catch(function () {}); });
      });
    });
  }
  wireVideos();

  /* ---------- 1 ter. compteurs qui montent, quand ils entrent à l'écran ---------- */
  (function counters() {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
      els.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
      return;
    }
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io2.unobserve(e.target);
        var el = e.target, to = parseFloat(el.getAttribute('data-count')) || 0, t0 = 0, D = 1100;
        function run(t) {
          if (!t0) t0 = t;
          var p = Math.min(1, (t - t0) / D), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(to * eased).toLocaleString(FR ? 'fr-FR' : 'en-US');
          if (p < 1) requestAnimationFrame(run);
        }
        requestAnimationFrame(run);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { el.textContent = '0'; io2.observe(el); });
  })();

  /* ---------- 2. FAQ ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('.fq > button'); if (!b) return;
    var fq = b.parentNode, open = fq.classList.contains('open');
    fq.parentNode.querySelectorAll('.fq.open').forEach(function (o) {
      o.classList.remove('open');
      var oa = o.querySelector('.a'); if (oa) oa.style.maxHeight = '0';
    });
    if (!open) {
      fq.classList.add('open');
      /* la feuille du site ferme la réponse avec max-height:0 : on l'ouvre à sa hauteur réelle */
      var a = fq.querySelector('.a'); if (a) a.style.maxHeight = a.scrollHeight + 'px';
    }
  });

  /* ---------- 3. mémoire du clic publicitaire ---------- */
  var KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'kw', 'mt', 'net', 'dev', 'plc'];
  function readClick() {
    var saved = {};
    try { saved = JSON.parse(sessionStorage.getItem('ds_click') || '{}'); } catch (e) {}
    var q = new URLSearchParams(location.search), fresh = false;
    KEYS.forEach(function (k) { var v = q.get(k); if (v) { saved[k] = v.slice(0, 200); fresh = true; } });
    if (fresh) { saved.landed_at = new Date().toISOString(); saved.landing = location.pathname; try { sessionStorage.setItem('ds_click', JSON.stringify(saved)); } catch (e) {} }
    return saved;
  }
  var CLICK = readClick();
  window.dsClick = CLICK;

  /* Résumé lisible, ajouté au mail du lead : Cyriaque voit la requête tapée sans ouvrir Google Ads. */
  function clickSummary() {
    if (!Object.keys(CLICK).length) return 'Source : direct / organique (aucun clic publicitaire)';
    var L = [];
    if (CLICK.kw) L.push('Mot-clé : ' + CLICK.kw);
    if (CLICK.mt) L.push('Correspondance : ' + CLICK.mt);
    if (CLICK.utm_campaign) L.push('Campagne : ' + CLICK.utm_campaign);
    if (CLICK.utm_content) L.push('Groupe / annonce : ' + CLICK.utm_content);
    if (CLICK.dev) L.push('Appareil : ' + CLICK.dev);
    if (CLICK.net) L.push('Réseau : ' + CLICK.net);
    if (CLICK.gclid) L.push('GCLID : ' + CLICK.gclid);
    if (CLICK.landed_at) L.push('Arrivée : ' + CLICK.landed_at);
    return L.join('\n');
  }

  /* ---------- 4. formulaire ---------- */
  var ENDPOINT = 'https://formsubmit.co/ajax/contact@ds-editing.com';

  function toast(msg, type) {
    var root = document.getElementById('toast-root');
    if (!root) { root = document.createElement('div'); root.id = 'toast-root'; document.body.appendChild(root); }
    var t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg; root.appendChild(t);
    setTimeout(function () { t.remove(); }, 5000);
  }

  document.addEventListener('submit', function (ev) {
    var form = ev.target.closest('.js-lp-form'); if (!form) return;
    ev.preventDefault();
    var d = Object.fromEntries(new FormData(form).entries());
    if (d._honey) return;
    if (!(d.name || '').trim() || !(d.email || '').trim() || !(d.message || '').trim()) {
      toast(TXT.fill, 'error'); return;
    }
    var btn = form.querySelector('button[type="submit"]'), label = btn.querySelector('.js-submit-label');
    var original = label ? label.textContent : '';
    btn.disabled = true; if (label) label.textContent = TXT.sending;

    var lp = form.getAttribute('data-lp') || 'lp';
    /* origine du contact : « GOOGLE ADS » sur les pages d'arrivée, « SITE » sur les pages du site (data-origin) */
    var origin = form.getAttribute('data-origin') || 'GOOGLE ADS';
    var body = {
      name: d.name, email: d.email, studio: d.studio || '', phone: d.phone || '',
      project_type: d.project_type || '', volume: d.volume || '', message: d.message,
      _subject: 'LEAD ' + origin + ' — ' + lp + ' — ' + (d.studio || d.name),
      page: location.href,
      attribution: clickSummary()
    };

    /* Deux chemins indépendants : la base du CRM (alerte Telegram) et le mail (FormSubmit).
       Un seul des deux suffit pour confirmer au visiteur : une panne de FormSubmit ne fait plus perdre la demande. */
    var crm = Promise.resolve(false);
    try {
      if (window.dsTrack && window.dsTrack.lead) {
        /* la base n'accepte que contact / portfolio / gift (site_lead_add) : l'origine, le volume et le clic vont dans le message */
        var sent = window.dsTrack.lead('contact', {
          name: d.name, email: d.email, phone: d.phone || '', studio: d.studio || '',
          project_type: d.project_type || lp,
          message: d.message + '\n\n--- ' + origin + ' · ' + lp + ' ---\n' +
            (d.phone ? 'Phone: ' + d.phone + '\n' : '') + (d.volume ? 'Volume: ' + d.volume + '\n' : '') + clickSummary()
        });
        if (sent && typeof sent.then === 'function') crm = sent.then(function (ok) { return !!ok; }, function () { return false; });
      }
    } catch (e) {}

    /* FormSubmit répond HTTP 200 même quand il n'envoie rien (formulaire à activer) : on lit « success » */
    var mail = fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) return false;
      return r.json().then(function (j) { return String(j && j.success) === 'true'; }, function () { return true; });
    }).catch(function () { return false; });

    Promise.all([crm, mail]).then(function (res) {
      if (!res[0] && !res[1]) {
        toast(TXT.fail, 'error');
        btn.disabled = false; if (label) label.textContent = original;
        return;
      }
      /* conversion Google Ads (ne part que si le tag est configuré) */
      try { if (window.dsGads && window.dsGads.lead) window.dsGads.lead({ page: lp }); } catch (e) {}

      form.querySelectorAll('.cf-in').forEach(function (i) { i.disabled = true; });
      var done = form.querySelector('.js-lp-done');
      if (done) { done.hidden = false; done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      btn.hidden = true;
      toast(TXT.sent, 'success');
    });
  });
})();
