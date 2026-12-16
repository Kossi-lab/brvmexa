/* Sécurité : empêche un autre site d'afficher BRVMexa dans un cadre caché (clickjacking). */
if (window.top !== window.self) { try { window.top.location.replace(window.location.href); } catch (e) { document.documentElement.style.display = 'none'; } }

/* BRVMexa — interactions du site : en-tête, menu mobile, apparitions au défilement. */
(function () {
  'use strict';

  var header = document.querySelector('[data-bx-header]');
  var onScroll = function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var toggle = document.querySelector('[data-bx-menu]');
  var nav = document.querySelector('[data-bx-nav]');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }


  // Thème clair / sombre (comme sur Binance) : la lune = thème sombre (par défaut), le soleil = thème clair.
  var themeBtns = document.querySelectorAll('[data-bx-theme]');
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var syncTheme = function () {
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    themeBtns.forEach(function (b) {
      b.setAttribute('aria-label', light ? 'Passer au thème sombre' : 'Passer au thème clair');
      b.setAttribute('aria-pressed', light ? 'true' : 'false');
    });
    if (metaTheme) metaTheme.setAttribute('content', light ? '#FFFFFF' : '#0A0F1A');
    return light;
  };
  syncTheme();
  themeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var light = document.documentElement.getAttribute('data-theme') !== 'light';
      document.documentElement.classList.add('theme-anim');
      if (light) document.documentElement.setAttribute('data-theme', 'light'); else document.documentElement.removeAttribute('data-theme');
      try { localStorage.setItem('bx-theme', light ? 'light' : 'dark'); } catch (e) {}
      syncTheme();
      b.classList.remove('is-spin'); void b.offsetWidth; b.classList.add('is-spin');
      setTimeout(function () { document.documentElement.classList.remove('theme-anim'); }, 450);
      try { window.dispatchEvent(new CustomEvent('bx:theme', { detail: { light: light } })); } catch (e) {}
    });
  });


  // Visite guidée de l'accueil : le téléphone de droite affiche l'écran du chapitre lu
  var steps = document.querySelectorAll('[data-tour-step]');
  if (steps.length) {
    var shots = document.querySelectorAll('[data-tour-shot]');
    var links = document.querySelectorAll('[data-tour-link]');
    var count = document.querySelector('[data-tour-count]');
    var setActive = function (i) {
      steps.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-tour-step') === String(i)); });
      shots.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-tour-shot') === String(i)); });
      links.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('data-tour-link') === String(i)); });
      if (count) count.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
    };
    setActive(0);
    if ('IntersectionObserver' in window) {
      var tio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(Number(entry.target.getAttribute('data-tour-step')));
        });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      steps.forEach(function (s) { tio.observe(s); });
    }
  }

  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();

/* Détection des erreurs (Sentry, offre gratuite, données en Europe).
   Chargé après la page pour ne pas la ralentir. Aucune donnée personnelle : pas d'IP, pas de cookies,
   adresses nettoyées (ni paramètres, ni jetons de connexion). Uniquement sur le site en ligne. */
(function () {
  'use strict';
  if (!/^(www\.)?brvmexa\.com$/.test(location.hostname)) return;
  var DSN = 'https://87bdf823a169408f380f468add3d75ba@o4512505521766401.ingest.de.sentry.io/4512505529761872';
  var me = document.currentScript;
  var src = ((me && me.src) || '/assets/js/site.js').replace(/site\.js(\?.*)?$/, 'vendor/sentry.min.js');
  var attente = [];
  /* « Script error. » sans détail = script d'un autre site (navigateur, publicité, extension) :
     le navigateur masque tout, ce n'est pas une erreur de BRVMexa. On ne garde que les vraies erreurs. */
  var garde = function (e) {
    var err = e && (e.error || e.reason);
    if (!err) return;
    attente.push(err);
  };
  window.addEventListener('error', garde);
  window.addEventListener('unhandledrejection', garde);
  var propre = function (u) { return typeof u === 'string' ? u.split(/[?#]/)[0] : u; };
  function charger() {
    var s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = function () {
      var S = window.BrvSentry; if (!S) return;
      window.removeEventListener('error', garde);
      window.removeEventListener('unhandledrejection', garde);
      S.init({
        dsn: DSN,
        environment: 'production',
        tracesSampleRate: 0,
        sendDefaultPii: false,
        maxBreadcrumbs: 30,
        ignoreErrors: [/^Script error\.?$/, 'ResizeObserver loop', 'Non-Error promise rejection', 'NetworkError', 'Failed to fetch', 'Load failed', 'AbortError', 'The operation was aborted'],
        denyUrls: [/extensions?\//i, /^(chrome|moz|safari)-?extension:/i, /googletagmanager/i, /gtag/i],
        beforeSend: function (ev) {
          if (ev.request) { ev.request.url = propre(ev.request.url); delete ev.request.query_string; delete ev.request.cookies; }
          ev.user = { ip_address: null };
          return ev;
        },
        beforeBreadcrumb: function (b) {
          if (b.data) ['url', 'from', 'to'].forEach(function (k) { if (b.data[k]) b.data[k] = propre(b.data[k]); });
          return b;
        }
      });
      attente.forEach(function (e) { try { S.captureException(e); } catch (x) { /* rien */ } });
      attente = [];
    };
    document.head.appendChild(s);
  }
  if (document.readyState === 'complete') setTimeout(charger, 1500);
  else window.addEventListener('load', function () { setTimeout(charger, 1500); });
})();
