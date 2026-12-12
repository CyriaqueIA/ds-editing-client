/* =========================================================================
   DS Editing — bloc « Montage offert : déposez votre vidéo ».
   Remplace le formulaire js-lp-form sur les pages que les sales envoient.

   Utilisation :  <div data-ds-essai data-page="lp-creators"></div>
                  <script src="/js/ds-essai.js" defer></script>
   data-skin="page" : le bloc prend les classes des pages (cf-in, mono, btn btn-ac) et cache son propre titre,
   parce que la colonne de gauche de la section #brief porte déjà le titre.
   Aperçu local (127.0.0.1 ou localhost, sans window.DS_ESSAI_API) : MODE DÉMO, aucun appel réseau, envoi simulé,
   pas de conversion Google Ads. Rien n'arrive dans le CRM, la base ou Telegram.
   Langue : <html lang="fr|en">. Le prénom du sales vient de ?s=<prénom> (gardé dans sessionStorage « ds_essai_s »).

   Règles (décisions du 10/12/2026) :
   - la vidéo est facultative : sans fichier, la demande part quand même (avec ou sans lien) ;
   - 3 fichiers de 20 Go au plus, glisser-déposer ; l'envoi (reprenable, par morceaux de 6 Mo) COMMENCE dès le dépôt ;
   - 3 champs obligatoires (nom, e-mail, société ou chaîne) ; format, note, téléphone sont sous « Facultatif » ;
   - on peut valider PENDANT l'envoi ; avertissement si l'onglet se ferme avant la fin ;
   - 3 liens au plus (WeTransfer, Drive, Dropbox, SwissTransfer) : mêmes règles que /client/links.js.
   Base : essai_ticket_new() puis essai_submit(p) (supabase/essai_offert_v1.sql du dépôt ds-editing-os), clé publique seulement.
   Test local : window.DS_ESSAI_API = "http://localhost:…" avant le chargement redirige tout (jamais en production).
   ========================================================================= */
(function () {
  'use strict';
  var API = window.DS_ESSAI_API || 'https://xkanmjlpysxpohsuqvwg.supabase.co';
  var DEMO = !window.DS_ESSAI_API && /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
  // Copie de chaque demande par mail à contact@ (choix « 1B » du 10/12) : même relais FormSubmit que l'ancien formulaire.
  // Jamais en aperçu local ni sur le banc de test (DS_ESSAI_API) ; window.DS_ESSAI_MAIL la remplace pour un test.
  var MAIL = window.DS_ESSAI_MAIL !== undefined ? window.DS_ESSAI_MAIL : (window.DS_ESSAI_API ? null : 'https://formsubmit.co/ajax/contact@ds-editing.com');
  var KEY = 'sb_publishable_lIZtV_WtN5NcGSb0dnfaiQ_AgKYBIVa';   // clé publique (la même que client/depot.html)
  var MAX_FILES = 3, MAX_LINKS = 3, MAX_BYTES = 20 * 1024 * 1024 * 1024;
  var EXT = /\.(mp4|mov|m4v|mkv|avi|mxf|mts|m2ts|mpg|mpeg|webm|wmv|flv|insv|braw|r3d|wav|aif|aiff|mp3|m4a|aac|flac|ogg|opus)$/i;
  var LANG = (document.documentElement.lang || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en';

  var T = {
    fr: {
      demo: 'Aperçu local : rien n’est envoyé (ni fichier, ni demande).',
      kick: 'Montage offert', title: 'Déposez votre vidéo.', sub: 'Un épisode ou une vidéo, montés gratuitement. Pas de carte, aucun engagement.',
      drop: 'Glissez votre vidéo ici', or: 'ou', choose: 'choisir un fichier', hint: '3 fichiers au plus, 20 Go chacun. L’envoi commence tout de suite.',
      optVideo: 'La vidéo est facultative : vous pouvez demander votre montage sans fichier.',
      linkTog: 'J’ai un lien à la place (WeTransfer, Drive, Dropbox, SwissTransfer)', linkPh: 'https://…', linkAdd: 'Ajouter un lien',
      name: 'Nom', email: 'E-mail', company: 'Société ou chaîne', companyPh: 'Nom de votre studio, podcast ou chaîne',
      more: 'Facultatif', format: 'Format voulu', fmt: ['Je ne sais pas encore', 'Reels / Shorts', 'Épisode complet', 'Épisode + extraits', 'YouTube long'],
      note: 'Une consigne ?', notePh: 'Style, sous-titres, durée souhaitée…', phone: 'Téléphone ou WhatsApp',
      submit: 'Demander mon montage offert', submitWait: 'Envoi de la demande…',
      noFile: 'Sans vidéo, on vous répond sous 24 h pour la récupérer.',
      sending: 'Envoi de la vidéo…', waiting: 'En attente…', done: 'Envoyé', cancel: 'Retirer', retry: 'Réessayer', paused: 'Connexion perdue, reprise automatique…',
      okTitle: 'Merci, c’est reçu.', okBody: 'Un membre de l’équipe vous répond sous 24 h, du lundi au dimanche.',
      okKeep: 'Gardez cet onglet ouvert jusqu’à la fin de l’envoi de la vidéo.', okAllSent: 'Votre vidéo est bien arrivée.',
      okFail: 'Un fichier n’a pas pu être envoyé en entier. Répondez simplement à notre e-mail avec un lien de téléchargement, inutile de tout recommencer.',
      leave: 'Votre vidéo est encore en cours d’envoi. Si vous quittez la page, elle sera interrompue.',
      e: { name: 'Indiquez votre nom.', email: 'Indiquez une adresse e-mail valide.', company: 'Indiquez votre société ou votre chaîne.',
           ext: 'Ce fichier n’est pas une vidéo ou un audio reconnu (mp4, mov, mkv, wav, mp3…).', big: 'Ce fichier dépasse 20 Go. Collez plutôt un lien.',
           max: '3 fichiers au plus.', dup: 'Ce fichier est déjà dans la liste.', empty: 'Ce fichier est vide.',
           link: 'Ce lien ne peut pas être une vidéo : collez un lien de partage (WeTransfer, Drive, Dropbox, SwissTransfer).', linkBad: 'Ce lien n’est pas valide.', linkMax: '3 liens au plus.',
           ticket: 'Impossible de démarrer l’envoi pour le moment. Collez un lien ou réessayez dans un instant.', limit: 'Trop d’envois depuis votre connexion. Collez un lien ou réessayez plus tard.',
           rate: 'Trop de demandes pour cette adresse. Réessayez dans une heure ou écrivez à contact@ds-editing.com.', busy: 'Nous sommes très demandés. Écrivez à contact@ds-editing.com.',
           files: 'Un des fichiers n’est pas accepté. Retirez-le et réessayez, ou collez un lien.', net: 'Connexion impossible. Vérifiez votre réseau, ou écrivez à contact@ds-editing.com.',
           generic: 'Une erreur est survenue. Écrivez à contact@ds-editing.com.' }
    },
    en: {
      demo: 'Local preview: nothing is sent (no file, no request).',
      kick: 'Free edit', title: 'Drop your video.', sub: 'One episode or one video, edited for free. No card, no commitment.',
      drop: 'Drag your video here', or: 'or', choose: 'choose a file', hint: 'Up to 3 files, 20 GB each. The upload starts right away.',
      optVideo: 'The video is optional: you can request your edit without a file.',
      linkTog: 'I have a link instead (WeTransfer, Drive, Dropbox, SwissTransfer)', linkPh: 'https://…', linkAdd: 'Add a link',
      name: 'Name', email: 'Email', company: 'Company or channel', companyPh: 'Your studio, podcast or channel name',
      more: 'Optional', format: 'Format you want', fmt: ['Not sure yet', 'Reels / Shorts', 'Full episode', 'Episode + clips', 'Long YouTube'],
      note: 'Any instructions?', notePh: 'Style, captions, target length…', phone: 'Phone or WhatsApp',
      submit: 'Request my free edit', submitWait: 'Sending your request…',
      noFile: 'With no video, we reply within 24 hours to get it from you.',
      sending: 'Uploading your video…', waiting: 'Waiting…', done: 'Uploaded', cancel: 'Remove', retry: 'Retry', paused: 'Connection lost, resuming automatically…',
      okTitle: 'Thanks, we got it.', okBody: 'A member of the team will get back to you within 24 hours, 7 days a week.',
      okKeep: 'Keep this tab open until your video has finished uploading.', okAllSent: 'Your video has arrived.',
      okFail: 'A file could not be fully uploaded. Just reply to our email with a download link, no need to start over.',
      leave: 'Your video is still uploading. If you leave this page, it will be interrupted.',
      e: { name: 'Enter your name.', email: 'Enter a valid email address.', company: 'Enter your company or channel.',
           ext: 'This file is not a recognised video or audio format (mp4, mov, mkv, wav, mp3…).', big: 'This file is over 20 GB. Paste a link instead.',
           max: 'Up to 3 files.', dup: 'This file is already in the list.', empty: 'This file is empty.',
           link: 'This link cannot be a video: paste a share link (WeTransfer, Drive, Dropbox, SwissTransfer).', linkBad: 'This link is not valid.', linkMax: 'Up to 3 links.',
           ticket: 'We cannot start the upload right now. Paste a link or try again in a moment.', limit: 'Too many uploads from your connection. Paste a link or try again later.',
           rate: 'Too many requests for this address. Try again in an hour or write to contact@ds-editing.com.', busy: 'We are very busy. Write to contact@ds-editing.com.',
           files: 'One of the files is not accepted. Remove it and try again, or paste a link.', net: 'Cannot connect. Check your network, or write to contact@ds-editing.com.',
           generic: 'Something went wrong. Write to contact@ds-editing.com.' }
    }
  }[LANG];

  var CSS = '.dse{--c:#F5F5F1;--m:#A6A6A6;--l:rgba(255,255,255,.14);color:var(--c);font-family:inherit;max-width:640px;width:100%;margin:0 auto;text-align:left}' +
    '.dse *{box-sizing:border-box}.dse[hidden],.dse [hidden]{display:none!important}' +
    '.dse-k{display:inline-block;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--m)}' +
    '.dse h3{font-size:clamp(30px,6vw,44px);line-height:1.02;letter-spacing:-.02em;margin:8px 0 8px;font-weight:800}' +
    '.dse-sub{color:var(--m);font-size:16px;margin:0 0 20px}' +
    '.dse-zone{border:1.5px dashed rgba(255,255,255,.32);border-radius:22px;padding:30px 18px;text-align:center;background:rgba(255,255,255,.03);transition:border-color .15s,background .15s;cursor:pointer}' +
    '.dse-zone.on{border-color:#fff;background:rgba(255,255,255,.09)}.dse-zone b{display:block;font-size:19px;margin-bottom:6px}' +
    '.dse-zone u{text-underline-offset:3px}.dse-zone small{display:block;color:var(--m);font-size:13px;margin-top:8px}' +
    '.dse-files{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:10px}' +
    '.dse-f{border:1px solid var(--l);border-radius:16px;padding:12px 14px;background:rgba(255,255,255,.04)}' +
    '.dse-fr{display:flex;gap:10px;align-items:center;justify-content:space-between}.dse-fn{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}' +
    '.dse-fs{font-size:12px;color:var(--m);white-space:nowrap}.dse-x{font-size:13px;color:var(--m);text-decoration:underline;min-height:32px;padding:0 4px}' +
    '.dse-bar{height:6px;border-radius:6px;background:rgba(255,255,255,.12);margin-top:9px;overflow:hidden}.dse-bar i{display:block;height:100%;width:0;background:#fff;transition:width .25s}' +
    '.dse-f.ok .dse-bar i{background:#00B67A}.dse-f.err .dse-bar i{background:#E3122B}.dse-st{font-size:12px;color:var(--m);margin-top:6px}.dse-f.err .dse-st{color:#ff8b8b}' +
    '.dse-lt{margin-top:14px;font-size:14px;color:var(--m);text-decoration:underline;text-underline-offset:3px;min-height:36px;text-align:left;background:none;border:0;padding:0;font-family:inherit;cursor:pointer}' +
    '.dse-files:empty{margin:0}.dse-ef:empty{margin:0}' +
    '.dse-lk{display:flex;gap:8px;margin-top:8px}.dse-lk input{flex:1;min-width:0}' +
    '.dse-ll{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px;font-size:14px}.dse-ll li{display:flex;justify-content:space-between;gap:8px;border:1px solid var(--l);border-radius:12px;padding:8px 12px}.dse-ll span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.dse label{display:block;margin-top:14px}.dse:not(.dse-page) label>span{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;color:var(--m);margin-bottom:6px}' +
    '.dse:not(.dse-page) input,.dse:not(.dse-page) select,.dse:not(.dse-page) textarea{width:100%;min-height:50px;border-radius:14px;border:1px solid var(--l);background:rgba(255,255,255,.05);color:var(--c);font:inherit;font-size:16px;padding:12px 16px}' +
    '.dse:not(.dse-page) textarea{min-height:84px;resize:vertical}.dse:not(.dse-page) input:focus,.dse:not(.dse-page) select:focus,.dse:not(.dse-page) textarea:focus{outline:2px solid #fff;outline-offset:1px}' +
    '.dse-page{max-width:none;margin:0}.dse-page>form,.dse-page>.dse-ok{padding:clamp(22px,3vw,36px);background:var(--bg2,rgba(255,255,255,.035));border:1px solid var(--line,rgba(255,255,255,.09));border-radius:10px}' +
    '.dse-page label>span.mono{display:block;margin-bottom:8px}.dse-page .cf-in{font-size:16px}.dse-page textarea.cf-in{min-height:96px}.dse-page .dse-zone{border-radius:14px}' +
    '.dse-page .dse-sb{width:100%;margin-top:22px;display:inline-flex;align-items:center;justify-content:center;gap:10px}.dse-page .dse-sb svg{width:18px;height:18px}.dse-page .dse-sb:disabled{opacity:.6}' +
    '.dse-page .dse-note{text-align:left}.dse-page .dse-zone b{font-size:18px}' +
    '.dse-demo{margin:0 0 16px;padding:7px 12px;border:1px dashed rgba(255,255,255,.28);border-radius:8px;font:500 11px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--m);text-align:center}' +
    '.dse select option{color:#000}.dse details{margin-top:14px}.dse summary:before{content:"+";margin-right:8px}.dse summary{cursor:pointer;font-size:14px;color:var(--m);min-height:36px;display:flex;align-items:center}' +
    '.dse-go{margin-top:20px;width:100%;min-height:56px;border-radius:999px;background:linear-gradient(180deg,#fff,#C9D0D7);color:#0A0B0D;font-weight:700;font-size:17px;border:0;cursor:pointer}' +
    '.dse-go:disabled{opacity:.6;cursor:default}.dse-note{font-size:13px;color:var(--m);margin:10px 0 0;text-align:center}' +
    '.dse-er{color:#ff8b8b;font-size:14px;margin-top:10px}.dse-ef{color:#ff8b8b;font-size:13px;margin-top:6px}' +
    '.dse-ok{border:1px solid var(--l);border-radius:22px;padding:26px;background:rgba(255,255,255,.04)}.dse-ok h3{margin-top:0}.dse-ok p{margin:8px 0 0;font-size:16px}.dse-ok .keep{color:#fff;font-weight:600}' +
    '.dse-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}' +
    '@media(max-width:420px){.dse-zone{padding:22px 12px}.dse-lk{flex-direction:column}}';

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fmtSize(n) { if (n >= 1073741824) return (n / 1073741824).toFixed(1) + ' GB'; if (n >= 1048576) return Math.round(n / 1048576) + ' MB'; return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  // parcours (js/ds-track.js) : étapes du dépôt ; jamais en aperçu local
  function trk(k, l) { if (DEMO) return; try { if (window.dsTrack && window.dsTrack.event) window.dsTrack.event(k, l); } catch (e) {} }
  // clic publicitaire gardé par ds-track.js / lp/ds-lp.js (sessionStorage ds_click) : mot-clé, correspondance, campagne, groupe, appareil, gclid
  var CLICK_KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'kw', 'mt', 'net', 'dev', 'plc', 'landed_at', 'landing'];
  function clickData() {
    var c = {}, o = {}; try { c = JSON.parse(sget('ds_click') || '{}') || {}; } catch (e) { c = {}; }
    CLICK_KEYS.forEach(function (k) { if (c[k]) o[k] = String(c[k]).slice(0, 200); });
    return Object.keys(o).length ? o : null;
  }
  function clickSummary(c) {
    if (!c) return 'direct / organique (aucun clic publicitaire)';
    var L = [];
    if (c.kw) L.push('mot-clé « ' + c.kw + ' »'); if (c.mt) L.push('correspondance ' + ({ e: 'exacte', p: 'expression', b: 'large' }[c.mt] || c.mt));
    if (c.utm_campaign) L.push('campagne ' + c.utm_campaign); if (c.utm_content) L.push('groupe ' + c.utm_content);
    if (c.dev) L.push('appareil ' + ({ m: 'mobile', c: 'ordinateur', t: 'tablette' }[c.dev] || c.dev));
    if (c.gclid) L.push('gclid ' + c.gclid); if (!L.length && c.utm_source) L.push(c.utm_source + (c.utm_medium ? ' / ' + c.utm_medium : ''));
    return L.join(' · ');
  }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function rpc(fn, body) {
    if (DEMO) return new Promise(function (ok) {
      setTimeout(function () { ok(fn === 'essai_ticket_new' ? { ok: true, ticket: 'demo' + Date.now().toString(16) } : { ok: true, demo: true }); }, 500);
    });
    return fetch(API + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().then(function (j) { return j; }, function () { return null; }); });
  }
  function loadTus() {
    if (window.tus) return Promise.resolve();
    return new Promise(function (ok, ko) {
      var me = document.querySelector('script[src*="ds-essai.js"]'), base = me ? me.src.replace(/ds-essai\.js.*$/, '') : '/js/';
      var s = document.createElement('script'); s.src = base + 'vendor/tus.min.js'; s.onload = function () { window.tus ? ok() : ko(); }; s.onerror = ko; document.head.appendChild(s);
    });
  }

  var linksP = null;
  function loadLinks() {
    if (window.DS_LINKS) return Promise.resolve();
    if (!linksP) linksP = new Promise(function (ok) {
      var me = document.querySelector('script[src*="ds-essai.js"]'), base = me ? me.src.replace(/js\/ds-essai\.js.*$/, '') : '/';
      var s = document.createElement('script'); s.src = base + 'client/links.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s);
    });
    return linksP;
  }

  // « s » = le prénom du sales qui a envoyé la page ; on le garde pour toute la visite (comme ds_click)
  var q = new URLSearchParams(location.search);
  var S = (q.get('s') || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 40);
  if (S) sset('ds_essai_s', S); else S = sget('ds_essai_s') || '';
  var REF = (q.get('r') || q.get('ref') || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 60);

  function mount(root) {
    if (root.__dse) return; root.__dse = true;
    if (!document.getElementById('dse-css')) { var st = el('style'); st.id = 'dse-css'; st.textContent = CSS; document.head.appendChild(st); }
    var page = root.getAttribute('data-page') || location.pathname.replace(/^\/|\/$/g, '') || 'home';
    var skin = root.getAttribute('data-skin') === 'page';
    var box = el('div', 'dse' + (skin ? ' dse-page' : '')); root.appendChild(box);
    var state = { files: [], links: [], ticket: null, ticketP: null, sent: false, busy: false };

    box.innerHTML = '<form novalidate>' +
      '<span class="dse-k"></span><h3></h3><p class="dse-sub"></p>' +
      '<div class="dse-zone" role="button" tabindex="0"><b class="z-drop"></b><span class="z-or"></span> <u class="z-ch"></u><small class="z-hint"></small></div>' +
      '<input type="file" class="dse-hp-file" multiple hidden accept="video/*,audio/*,.mxf,.mts,.m2ts,.braw,.r3d,.insv,.mkv">' +
      '<ul class="dse-files"></ul><div class="dse-ef dse-fe" role="alert"></div>' +
      '<button type="button" class="dse-lt"></button>' +
      '<div class="dse-lw" hidden><div class="dse-lk"><input type="url" class="dse-li" inputmode="url" autocomplete="off"><button type="button" class="dse-go dse-la" style="margin:0;width:auto;padding:0 22px;min-height:50px;font-size:15px"></button></div><div class="dse-ef dse-le" role="alert"></div><ul class="dse-ll"></ul></div>' +
      '<label><span class="l-name"></span><input name="name" autocomplete="name" required></label>' +
      '<label><span class="l-email"></span><input name="email" type="email" autocomplete="email" inputmode="email" required></label>' +
      '<label><span class="l-company"></span><input name="company" autocomplete="organization" required></label>' +
      '<details><summary class="l-more"></summary>' +
      '<label><span class="l-format"></span><select name="format"></select></label>' +
      '<label><span class="l-note"></span><textarea name="note" rows="3" maxlength="2000"></textarea></label>' +
      '<label><span class="l-phone"></span><input name="phone" type="tel" autocomplete="tel" inputmode="tel"></label></details>' +
      '<div class="dse-hp" aria-hidden="true"><label><span>Website</span><input name="hp" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="dse-er" role="alert"></div>' +
      '<button type="submit" class="dse-go"></button><p class="dse-note"></p></form><div class="dse-ok" hidden></div>';

    var $ = function (s) { return box.querySelector(s); };
    var form = $('form'), zone = $('.dse-zone'), fin = $('.dse-hp-file'), list = $('.dse-files'), fe = $('.dse-fe'), er = $('.dse-er'), go = $('.dse-go[type=submit]'), noteEl = $('.dse-note');
    $('.dse-k').textContent = T.kick; $('h3').textContent = T.title; $('.dse-sub').textContent = T.sub;
    $('.z-drop').textContent = T.drop; $('.z-or').textContent = T.or; $('.z-ch').textContent = T.choose; $('.z-hint').textContent = T.hint;
    $('.dse-lt').textContent = T.linkTog; $('.dse-li').placeholder = T.linkPh; $('.dse-la').textContent = T.linkAdd;
    $('.l-name').textContent = T.name; $('.l-email').textContent = T.email; $('.l-company').textContent = T.company; form.company.placeholder = T.companyPh;
    $('.l-more').textContent = T.more; $('.l-format').textContent = T.format; $('.l-note').textContent = T.note; form.note.placeholder = T.notePh; $('.l-phone').textContent = T.phone;
    var fmtVals = ['', 'reels', 'episode', 'episode_clips', 'youtube'];
    T.fmt.forEach(function (t, i) { var o = el('option', '', t); o.value = fmtVals[i]; form.format.appendChild(o); });
    noteEl.textContent = T.optVideo;
    function setGo(txt) { var s = go.querySelector('.js-l'); if (s) s.textContent = txt; else go.textContent = txt; }
    if (DEMO) { var dm = el('p', 'dse-demo', T.demo); form.insertBefore(dm, form.firstChild); }
    if (skin) {
      // la colonne de gauche de #brief porte déjà le titre : on cache celui du bloc et on prend les classes de la page
      [$('.dse-k'), $('h3'), $('.dse-sub')].forEach(function (n) { n.hidden = true; });
      Array.prototype.forEach.call(box.querySelectorAll('input:not([type=file]):not([name=hp]),select,textarea'), function (n) { n.classList.add('cf-in'); });
      Array.prototype.forEach.call(box.querySelectorAll('label>span'), function (n) { n.classList.add('mono'); });
      var sw = el('span', 'cf-sel'); form.format.parentNode.insertBefore(sw, form.format); sw.appendChild(form.format);
      go.className = 'btn btn-ac cf-submit dse-sb';
      go.innerHTML = '<span class="js-l"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';
      noteEl.classList.add('cf-note');
    }
    setGo(T.submit);

    function setErr(node, msg) { node.textContent = msg || ''; }
    function uploading() { return state.files.some(function (f) { return f.status === 'up' || f.status === 'wait'; }); }
    function refreshNote() { noteEl.textContent = state.files.length || state.links.length ? '' : T.optVideo; }

    // ---- ticket : pris au premier fichier déposé (24 h de validité côté base)
    function getTicket() {
      if (state.ticket) return Promise.resolve(state.ticket);
      if (!state.ticketP) state.ticketP = rpc('essai_ticket_new').then(function (r) {
        if (r && r.ok && r.ticket) { state.ticket = r.ticket; return r.ticket; }
        state.ticketP = null; var e = new Error((r && r.error) || 'ticket'); e.code = (r && r.error) || 'ticket'; throw e;
      }, function () { state.ticketP = null; var e = new Error('net'); e.code = 'net'; throw e; });
      return state.ticketP;
    }

    // ---- fichiers
    function addFiles(fl) {
      setErr(fe, '');
      Array.prototype.forEach.call(fl, function (file) {
        if (state.files.length >= MAX_FILES) { setErr(fe, T.e.max); return; }
        if (!EXT.test(file.name) || /[\/\\\x00-\x1f]/.test(file.name) || file.name.length > 150) { setErr(fe, T.e.ext); return; }
        if (file.size > MAX_BYTES) { setErr(fe, T.e.big); return; }
        if (file.size < 1) { setErr(fe, T.e.empty); return; }
        if (state.files.some(function (f) { return f.file.name === file.name; })) { setErr(fe, T.e.dup); return; }
        var f = { file: file, status: 'wait', pct: 0, up: null };
        state.files.push(f); drawFile(f); refreshNote(); start(f);
        trk('upload', fmtSize(file.size));
      });
    }
    function drawFile(f) {
      if (!f.li) {
        f.li = el('li', 'dse-f'); f.li.innerHTML = '<div class="dse-fr"><span class="dse-fn"></span><span class="dse-fs"></span><button type="button" class="dse-x"></button></div><div class="dse-bar"><i></i></div><div class="dse-st"></div>';
        f.li.querySelector('.dse-fn').textContent = f.file.name; f.li.querySelector('.dse-fs').textContent = fmtSize(f.file.size);
        f.li.querySelector('.dse-x').onclick = function () { remove(f); };
        list.appendChild(f.li);
      }
      f.li.className = 'dse-f ' + (f.status === 'done' ? 'ok' : f.status === 'err' ? 'err' : '');
      f.li.querySelector('.dse-bar i').style.width = f.pct + '%';
      var x = f.li.querySelector('.dse-x'); x.textContent = f.status === 'err' ? T.retry : T.cancel;
      x.onclick = f.status === 'err' ? function () { setErr(fe, ''); start(f); } : function () { remove(f); };
      x.hidden = state.sent;
      f.li.querySelector('.dse-st').textContent = f.status === 'done' ? T.done : f.status === 'err' ? (f.msg || T.e.generic) : f.status === 'pause' ? T.paused : f.status === 'wait' ? T.waiting : T.sending + ' ' + Math.round(f.pct) + ' %';
    }
    function remove(f) {
      if (f.up) { try { f.up.abort(true).catch(function () {}); } catch (e) {} }
      state.files = state.files.filter(function (x) { return x !== f; }); if (f.li) f.li.remove(); refreshNote();
    }
    function start(f) {
      f.status = 'wait'; f.pct = 0; f.msg = ''; drawFile(f);
      if (DEMO) {
        getTicket().then(function () {
          f.status = 'up'; drawFile(f);
          f.up = { t: setInterval(function () {
            f.pct = Math.min(100, f.pct + 7); drawFile(f);
            if (f.pct >= 100) { clearInterval(f.up.t); f.status = 'done'; drawFile(f); afterTransfer(); }
          }, 250), abort: function () { clearInterval(this.t); return Promise.resolve(); } };
        });
        return;
      }
      Promise.all([getTicket(), loadTus()]).then(function (r) {
        var ticket = r[0];
        f.status = 'up'; drawFile(f);
        f.up = new window.tus.Upload(f.file, {
          endpoint: API + '/storage/v1/upload/resumable',
          retryDelays: [0, 3000, 5000, 10000, 20000, 30000, 60000],
          headers: { authorization: 'Bearer ' + KEY, apikey: KEY, 'x-upsert': 'false' },
          uploadDataDuringCreation: true, removeFingerprintOnSuccess: true, chunkSize: 6 * 1024 * 1024,
          metadata: { bucketName: 'essais', objectName: ticket + '/' + f.file.name, contentType: f.file.type || 'application/octet-stream', cacheControl: '3600' },
          onShouldRetry: function () { f.status = 'pause'; drawFile(f); return true; },
          onProgress: function (a, b) { f.pct = b ? a / b * 100 : 0; if (f.status === 'pause') f.status = 'up'; drawFile(f); },
          onSuccess: function () { f.status = 'done'; f.pct = 100; drawFile(f); trk('upload_ok', fmtSize(f.file.size)); afterTransfer(); },
          onError: function () { f.status = 'err'; f.msg = T.e.generic; drawFile(f); trk('upload_err', fmtSize(f.file.size)); afterTransfer(); }
        });
        f.up.start();
      }, function (err) { f.status = 'err'; f.msg = T.e[(err && err.code) || 'ticket'] || T.e.ticket; drawFile(f); });
    }
    function afterTransfer() {
      if (!state.sent || uploading()) return;
      var bad = state.files.filter(function (f) { return f.status === 'err'; }).length;
      var keep = $('.dse-ok .keep'); if (keep) keep.textContent = bad ? T.okFail : T.okAllSent;
    }

    zone.onclick = function () { fin.click(); };
    zone.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fin.click(); } };
    fin.onchange = function () { addFiles(fin.files); fin.value = ''; };
    ['dragenter', 'dragover'].forEach(function (n) { zone.addEventListener(n, function (ev) { ev.preventDefault(); zone.classList.add('on'); }); });
    ['dragleave', 'drop'].forEach(function (n) { zone.addEventListener(n, function (ev) { ev.preventDefault(); zone.classList.remove('on'); }); });
    zone.addEventListener('drop', function (ev) { if (ev.dataTransfer && ev.dataTransfer.files) addFiles(ev.dataTransfer.files); });

    // ---- liens
    var lw = $('.dse-lw'), li = $('.dse-li'), le = $('.dse-le'), ll = $('.dse-ll');
    $('.dse-lt').onclick = function () { lw.hidden = !lw.hidden; if (!lw.hidden) { loadLinks(); li.focus(); } };
    // renvoie une promesse : true si le lien est ajouté (ou si le champ est vide)
    function addLink() {
      setErr(le, ''); var v = li.value.trim(); if (!v) return Promise.resolve(true);
      if (state.links.length >= MAX_LINKS) { setErr(le, T.e.linkMax); return Promise.resolve(false); }
      if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(v) || v.length < 12 || v.length > 500) { setErr(le, T.e.linkBad); return Promise.resolve(false); }
      return loadLinks().then(function () {
        var c = window.DS_LINKS ? window.DS_LINKS.classifyField(v) : { status: 'ok' };
        if (c.status === 'block') { setErr(le, T.e.link); return false; }
        if (state.links.indexOf(v) < 0) { state.links.push(v); trk('link', (v.match(/^https?:\/\/([^\/]+)/i) || [])[1] || 'lien'); }
        li.value = ''; drawLinks(); refreshNote(); return true;
      });
    }
    function drawLinks() {
      ll.innerHTML = '';
      state.links.forEach(function (u, i) {
        var n = el('li'), s = el('span', '', u), b = el('button', 'dse-x', T.cancel); b.type = 'button';
        b.onclick = function () { state.links.splice(i, 1); drawLinks(); refreshNote(); };
        n.appendChild(s); n.appendChild(b); ll.appendChild(n);
      });
    }
    $('.dse-la').onclick = addLink;
    li.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addLink(); } };

    // ---- envoi (possible pendant le transfert)
    form.onsubmit = function (ev) {
      ev.preventDefault(); if (state.busy) return; setErr(er, '');
      if (li.value.trim()) { addLink().then(function (ok) { if (ok) form.onsubmit({ preventDefault: function () {} }); else lw.hidden = false; }); return; }
      var name = form.name.value.trim(), email = form.email.value.trim(), company = form.company.value.trim();
      if (name.length < 2) { setErr(er, T.e.name); form.name.focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setErr(er, T.e.email); form.email.focus(); return; }
      if (!company) { setErr(er, T.e.company); form.company.focus(); return; }
      var files = state.files.filter(function (f) { return f.status !== 'err'; });
      // un fichier en erreur n'est pas annoncé ; il reste affiché pour un nouvel essai
      state.busy = true; go.disabled = true; setGo(T.submitWait);
      var p = {
        name: name, email: email, company: company, format: form.format.value, note: form.note.value.trim(), phone: form.phone.value.trim(),
        links: state.links.slice(), files: files.map(function (f) { return { name: f.file.name, size: f.file.size }; }),
        ticket: files.length ? state.ticket : null, lang: LANG, s: S, ref: REF, page: page, hp: form.hp.value,
        visit_token: sget('ds_visit') || null, click: clickData()
      };
      // la visite (et sa frise jusqu'au clic sur « Envoyer ») est en base avant la demande : la fiche CRM reçoit le parcours complet
      trk('submit', page);
      var synced = (!DEMO && window.dsTrack && window.dsTrack.sync) ? window.dsTrack.sync() : Promise.resolve(null);
      synced.then(function (tok) { if (tok) p.visit_token = tok; return rpc('essai_submit', { p: p }); }, function () { return rpc('essai_submit', { p: p }); }).then(function (r) {
        if (r && r.ok) { trk('sent', page); mailCopy(p, r); success(files.length > 0, p); return; }
        state.busy = false; go.disabled = false; setGo(T.submit);
        var code = r && r.error; setErr(er, T.e[code] || T.e.generic);
      }, function () { state.busy = false; go.disabled = false; setGo(T.submit); setErr(er, T.e.net); });
    };

    function mailCopy(p, r) {
      if (DEMO || !MAIL || p.hp) return;
      var gb = function (n) { return n >= 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1048576)) + ' MB'; };
      try {
        fetch(MAIL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, keepalive: true,
          body: JSON.stringify({
            _subject: 'MONTAGE OFFERT — ' + p.page + ' — ' + p.company + (p.s ? ' — sales ' + p.s : ''),
            name: p.name, email: p.email, company: p.company, phone: p.phone || '', format: p.format || '', message: p.note || '',
            videos: p.files.length ? p.files.map(function (f) { return f.name + ' (' + gb(f.size) + ')'; }).join(', ') : 'aucune',
            links: p.links.join(' , ') || 'aucun', sales: p.s || '', langue: p.lang, page: location.href,
            reference: (r && r.ref) || '', source: clickSummary(p.click),
            suite: 'Fiche CRM créée (avec le parcours du visiteur) et alerte Telegram (sujet Sales) ; un doublon de société y est signalé'
          }) }).catch(function () {});
      } catch (e) {}
    }

    function success(hasFiles, p) {
      state.sent = true;
      // Mesure (12/12/2026, js/ds-mesure.js → Tag Manager : conversion Google Ads, Google Analytics) :
      // rien en cours d'envoi → page /confirmation/ (adresse à part), la conversion y part une seule fois ;
      // vidéo encore en cours d'envoi → on reste ici (quitter la page couperait l'envoi) et la conversion part tout de suite.
      var info = { page: page, path: location.pathname, lang: LANG, email: p && p.email, phone: p && p.phone };
      if (!uploading()) {
        if (!DEMO) { try { if (window.dsGtm) window.dsGtm.hold(info); } catch (e) {} }
        location.href = '/confirmation/?from=' + encodeURIComponent(page) + '&lang=' + LANG;
        return;
      }
      if (!DEMO) { try { if (window.dsGtm) window.dsGtm.lead(info); } catch (e) {} }
      form.hidden = true; var ok = $('.dse-ok'); ok.hidden = false; ok.innerHTML = '';
      ok.appendChild(el('h3', '', T.okTitle)); ok.appendChild(el('p', '', T.okBody));
      if (hasFiles) {
        var keep = el('p', 'keep', uploading() ? T.okKeep : T.okAllSent); ok.appendChild(keep);
        var wrap = el('div'); wrap.style.marginTop = '14px'; wrap.appendChild(list); ok.appendChild(wrap);
        state.files.forEach(function (f) { drawFile(f); });
        afterTransfer();
      }
      try { ok.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    }

    window.addEventListener('beforeunload', function (ev) {
      if (!uploading()) return; ev.preventDefault(); ev.returnValue = T.leave; return T.leave;
    });
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-ds-essai]'), mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
