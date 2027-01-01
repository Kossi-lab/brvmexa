/* BRVMexa — Lecteur de cours de l’École de la Bourse (BRVM Essentiel, BRVM Investisseur).
   Modules, leçons vidéo et texte, test facultatif de 10 questions par module (2 points par bonne réponse, 16/20 pour valider le module, sans bloquer la suite),
   progression sauvegardée sur l’appareil et dans le compte, commentaires des membres. */
(function () {
  'use strict';
  var C = window.BX_COURS;
  var guest = (function () {
    try {
      var t = JSON.parse(localStorage.getItem('sb-xavaqpwjphdeaejiyqwv-auth-token') || 'null');
      return !(t && (t.refresh_token || t.access_token || (t.currentSession && t.currentSession.refresh_token)));
    } catch (e) { return true; }
  })();
  var app = document.querySelector('[data-px]');
  if (!C || !app) return;

  // ───────── Icônes ─────────
  var P = {
    chk: '<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke="currentColor" stroke-width="2"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 12h5M10 16h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    quiz: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.8" r="1.1" fill="currentColor"/>',
    left: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    right: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    side: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 4.5v15" stroke="currentColor" stroke-width="2"/>',
    clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    target: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    redo: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6.5H4.5a3 3 0 0 0 3.5 4M16 6.5h3.5a3 3 0 0 1-3.5 4M12 13.5v3M8.5 19.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    msg: '<path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    share: '<path d="M10 14l4-4M8.5 11.5L6.4 13.6a3 3 0 0 0 4.2 4.2l2.1-2.1M15.5 12.5l2.1-2.1a3 3 0 0 0-4.2-4.2l-2.1 2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    shield: '<path d="M12 3.5l7 3v5.2c0 4.2-3 7.6-7 8.8-4-1.2-7-4.6-7-8.8V6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12l2.2 2.2L15.5 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    grid: '<path d="M4 6.5h16M4 12h16M4 17.5h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  };
  var ic = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ───────── Progression ─────────
  var LK = 'bx-ecole-lus', TK = 'bx-ecole-tests';
  var lget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var lset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } };
  var lus = lget(LK, []); if (!Array.isArray(lus)) lus = [];
  var tests = lget(TK, {}); if (!tests || typeof tests !== 'object') tests = {};
  var mig = function (t) { ['0', '1', '2'].forEach(function (i) { if (t[i]) { var k = 'm' + (+i + 1); if (!t[k] || (t[i].best || 0) > (t[k].best || 0)) t[k] = t[i]; delete t[i]; } }); return t; };
  tests = mig(tests);
  var PASS = C.pass || 16, QN = 10;
  var mods = C.modules;
  var all = [];
  mods.forEach(function (m, k) { m.k = k; m.lessons.forEach(function (l) { l.m = k; all.push(l); }); });
  var tmods = mods.filter(function (m) { return !m.notest; });
  var TOTAL = all.length + tmods.length;
  var hasV = function (l) { return !!(l && (l.video || l.pvideo || l.vid || l.mp4)); };
  var closed = !!C.closed;
  var NOMIN = C.id === 'masterclass';
  var mn = function (l) { return NOMIN ? '' : ' · ' + l.min + ' min'; };
  var hasFree = mods.some(function (m) { return m.free; });
  var paidLabel = function () {
    var pm = mods.filter(function (m) { return !m.free; }).map(function (m) { return m.k + 1; });
    return pm.length === mods.length ? 'les ' + pm.length + ' modules' : pm.length === 1 ? 'le module ' + pm[0] : 'les modules ' + pm.slice(0, -1).join(', ') + ' et ' + pm[pm.length - 1];
  };
  var nVid = all.filter(hasV).length;

  var done = function (slug) { return lus.indexOf(slug) > -1; };
  var tk = function (k) { return mods[k].key; };
  var best = function (k) { var t = tests[tk(k)]; return (t && t.best) || 0; };
  var passed = function (k) { return !mods[k].notest && best(k) >= PASS; };
  var owned = false; // achat de la formation : branché au paiement SasPay lors de l’ouverture des ventes
  var paidLock = function (k) { return !!(C.paid && !mods[k].free && !owned); };
  var modOpen = function (k) { return !paidLock(k); }; // tests facultatifs : tous les modules achetés sont ouverts
  var testOpen = function (k) { return modOpen(k); };
  var count = function () { var n = all.filter(function (l) { return done(l.slug); }).length; tmods.forEach(function (m) { if (passed(m.k)) n++; }); return n; };

  var sb = null, user = null, syncT = null;
  function save() {
    lset(LK, lus); lset(TK, tests);
    if (!sb || !user) return;
    clearTimeout(syncT);
    syncT = setTimeout(function () {
      var e = {}; var meta = (user.user_metadata && user.user_metadata.ecole) || {};
      Object.keys(meta).forEach(function (k) { e[k] = meta[k]; });
      e.cours = { lus: lus, tests: tests, at: new Date().toISOString() }; delete e.essentiel;
      sb.auth.updateUser({ data: { ecole: e } }).then(function (r) { if (r && r.data && r.data.user) user = r.data.user; }, function () { /* hors ligne : réessai au prochain changement */ });
    }, 800);
  }
  function merge(remote) {
    if (!remote) return false;
    var ch = false;
    (remote.lus || []).forEach(function (s) { if (lus.indexOf(s) < 0) { lus.push(s); ch = true; } });
    var rt = mig(JSON.parse(JSON.stringify(remote.tests || {})));
    Object.keys(rt).forEach(function (k) {
      var r = rt[k];
      if (r && r.best > ((tests[k] && tests[k].best) || 0)) { tests[k] = r; ch = true; }
    });
    return ch;
  }

  // ───────── Structure de la page ─────────
  app.innerHTML =
    '<div class="px-top">' +
      '<div class="lc-tabs px-tabs" role="tablist"><a class="is-on" role="tab" aria-selected="true" href="/apprendre/">' + ic('play') + 'Formations <em>4</em></a><a role="tab" aria-selected="false" href="/lexique/">' + ic('doc') + 'Lexique <em>69</em></a></div>' +
      '<div class="px-crumb"><a class="px-backl" href="/apprendre/">' + ic('back') + '<span>Toutes les formations</span></a><i class="px-dotsep"></i><b>' + esc(C.title) + '</b><span class="lc-price px-free' + (C.paid ? ' px-paid px-paid--' + C.id : '') + '">' + (C.paid ? ic('lock') : '') + esc(C.priceLabel) + '</span>' +
      '<button type="button" class="px-share" data-px-share>' + ic('share') + '<span>Partager</span></button></div>' +
    '</div>' +
    '<div class="px-bar">' +
      '<button type="button" class="px-ib" data-px-side aria-label="Afficher le sommaire">' + ic('side') + '</button>' +
      '<div class="px-bar-t"><b>' + esc(C.title) + '</b><span data-px-now></span></div>' +
      '<div class="px-bar-a"><button type="button" class="px-ib" data-px-prev aria-label="Leçon précédente">' + ic('left') + '</button>' +
      '<button type="button" class="px-ib" data-px-next aria-label="Leçon suivante">' + ic('right') + '</button>' +
      '<button type="button" class="btn btn--primary btn--sm px-done" data-px-done></button></div>' +
    '</div>' +
    '<div class="px-body"><aside class="px-side" data-px-nav aria-label="Sommaire du cours"></aside><div class="px-veil" data-px-veil></div>' +
    '<section class="px-main" data-px-main tabindex="-1"></section></div>';
  var nav = app.querySelector('[data-px-nav]'), main = app.querySelector('[data-px-main]');
  var bDone = app.querySelector('[data-px-done]'), bPrev = app.querySelector('[data-px-prev]'), bNext = app.querySelector('[data-px-next]');

  // Ordre de parcours : leçons du module puis son test
  var seq = [];
  mods.forEach(function (m) { m.lessons.forEach(function (l) { seq.push({ t: 'l', l: l }); }); if (!m.notest) seq.push({ t: 't', k: m.k }); });
  var idOf = function (it) { return it.t === 'l' ? it.l.slug : 'test-' + (it.k + 1); };
  var itMod = function (it) { return it.t === 'l' ? it.l.m : it.k; };
  var openIt = function (it) { return guest || paidLock(itMod(it)) ? true : it.t === 'l' ? modOpen(it.l.m) : testOpen(it.k); };
  var cur = null;

  function tile(l) {
    return '<span class="px-tile' + (hasV(l) ? '' : l.vsoon ? ' px-tile--g' : ' px-tile--t') + '"><i class="px-tile-bar"></i><b>' + esc(l.tile).replace('|', '<br>') + '</b>' + (hasV(l) ? '<em>' + ic('play') + '</em>' : '') + '</span>';
  }
  function modLab(m) { return m.label || ('Module ' + (m.k + 1)); }
  function modSub(m) { var n = m.lessons.length; return n + ' leçon' + (n > 1 ? 's' : '') + (m.notest ? '' : ' · 1 test'); }
  function renderNav() {
    var n = count(), pct = Math.round(n / TOTAL * 100);
    if (guest) {
      var h0 = '<div class="px-ghead"><b>' + esc(C.title) + '</b><span>' + all.length + ' leçons · ' + tmods.length + ' test' + (tmods.length > 1 ? 's' : '') + '</span></div>' +
        '<button type="button" class="px-lockbar" data-px-signup>' + ic('lock') + '<span>' + (C.paid ? (hasFree ? 'Inscrivez-vous pour commencer le module 1 offert' : closed ? 'Bientôt disponible : inscrivez-vous pour être prévenu' : 'Inscrivez-vous puis achetez la formation pour la débloquer') : 'Inscrivez-vous gratuitement pour débloquer le cours') + '</span></button>';
      mods.forEach(function (m) {
        h0 += '<div class="px-mod is-guest"><div class="px-mod-h"><small>' + modLab(m) + '</small><b>' + esc(m.title) + '</b><span>' + modSub(m) + '</span></div>';
        m.lessons.forEach(function (l) {
          h0 += '<a class="px-row' + (cur && cur.t === 'l' && cur.l === l ? ' is-cur' : '') + '" href="#' + l.slug + '">' + tile(l) + '<span class="px-row-t"><b>' + l.n + '. ' + esc(l.title) + '</b><em>' + ic('lock') + (hasV(l) ? 'Vidéo' : 'Leçon') + mn(l) + '</em></span></a>';
        });
        if (!m.notest) h0 += '<a class="px-row px-row--test' + (cur && cur.t === 't' && cur.k === m.k ? ' is-cur' : '') + '" href="#test-' + (m.k + 1) + '"><span class="px-tile px-tile--q"><i class="px-tile-bar"></i><b>Test<br>module ' + (m.k + 1) + '</b><em>' + ic('quiz') + '</em></span><span class="px-row-t"><b>Test du module ' + (m.k + 1) + '</b><em>' + ic('lock') + '10 questions · facultatif</em></span></a></div>';
      });
      nav.innerHTML = h0;
      return;
    }
    var h = '<div class="px-prog"><a class="px-ib" href="/apprendre/" aria-label="Retour à l’École de la Bourse">' + ic('back') + '</a>' +
      '<div><p><span><b>' + n + '</b> sur ' + TOTAL + ' étapes terminées</span><b>' + pct + ' %</b></p><i><s style="width:' + pct + '%"></s></i></div></div>' +
      (C.paid && !owned ? '<button type="button" class="px-lockbar" data-px-buyopen>' + ic('lock') + '<span>' + (closed ? 'Bientôt disponible : les inscriptions ouvrent prochainement' : 'Achetez la formation pour débloquer ' + paidLabel()) + '</span></button>' : '');
    mods.forEach(function (m) {
      var open = modOpen(m.k), pl = paidLock(m.k);
      h += '<div class="px-mod' + (open ? '' : ' is-locked') + (pl ? ' is-paid' : '') + '"><div class="px-mod-h"><small>' + modLab(m) + (passed(m.k) ? ' · validé' : m.free && C.paid ? ' · offert' : pl ? ' · inclus dans la formation' : '') + '</small><b>' + esc(m.title) + '</b><span>' + modSub(m) + '</span>' + (open ? (passed(m.k) ? '<i class="px-mod-ok">' + ic('chk') + '</i>' : '') : '<i class="px-mod-lock">' + ic('lock') + '</i>') + '</div>';
      m.lessons.forEach(function (l) {
        var st = done(l.slug) && !pl ? '<em class="is-ok">' + ic('chk') + 'Terminée</em>' : pl ? '<em class="is-paid">' + ic('lock') + (hasV(l) ? 'Vidéo' : 'Leçon') + mn(l) + '</em>' : open ? '<em>' + (hasV(l) ? 'Vidéo' : 'Leçon') + mn(l) + '</em>' : '<em>' + ic('lock') + 'Verrouillée</em>';
        h += '<a class="px-row' + (cur && cur.t === 'l' && cur.l === l ? ' is-cur' : '') + (open || pl ? '' : ' is-locked') + '" href="#' + l.slug + '">' + tile(l) + '<span class="px-row-t"><b>' + l.n + '. ' + esc(l.title) + '</b>' + st + '</span></a>';
      });
      var to = testOpen(m.k), bs = best(m.k);
      var tst = pl ? '<em class="is-paid">' + ic('lock') + '10 questions · facultatif</em>' : passed(m.k) ? '<em class="is-ok">' + ic('chk') + 'Réussi · ' + bs + '/20</em>' : to ? '<em class="is-todo">' + (bs ? 'Meilleur score ' + bs + '/20 · ' : '') + 'Facultatif</em>' : '<em>' + ic('lock') + 'Terminez les leçons</em>';
      if (!m.notest) h += '<a class="px-row px-row--test' + (cur && cur.t === 't' && cur.k === m.k ? ' is-cur' : '') + (to || pl ? '' : ' is-locked') + '" href="#test-' + (m.k + 1) + '"><span class="px-tile px-tile--q"><i class="px-tile-bar"></i><b>Test<br>module ' + (m.k + 1) + '</b><em>' + ic('quiz') + '</em></span><span class="px-row-t"><b>Test du module ' + (m.k + 1) + '</b>' + tst + '</span></a></div>';
    });
    nav.innerHTML = h;
    var c = nav.querySelector('.is-cur'); if (c && c.scrollIntoView && window.innerWidth > 900) c.scrollIntoView({ block: 'nearest' });
  }

  function bar() {
    var i = seq.indexOf(cur);
    bPrev.disabled = i <= 0;
    bNext.disabled = i >= seq.length - 1 || !openIt(seq[i + 1]);
    app.querySelector('[data-px-now]').textContent = cur.t === 'l' ? 'Leçon ' + cur.l.n + ' · ' + cur.l.title : 'Test du module ' + (cur.k + 1);
    if (guest) { bDone.hidden = false; bDone.classList.remove('is-ok'); bDone.innerHTML = '<span>' + (C.paid ? 'Créer mon compte' : 'S’inscrire gratuitement') + '</span>'; bPrev.disabled = true; bNext.disabled = true; return; }
    if (paidLock(itMod(cur))) { bDone.hidden = false; bDone.classList.remove('is-ok'); bDone.innerHTML = closed ? ic('clock') + '<span>Bientôt disponible</span>' : ic('lock') + '<span>Acheter · ' + esc(C.priceLabel) + '</span>'; return; }
    if (cur.t === 'l') {
      var ok = done(cur.l.slug);
      bDone.hidden = false; bDone.classList.toggle('is-ok', ok);
      bDone.innerHTML = ok ? ic('chk') + '<span>Leçon terminée</span>' : '<span>Terminer la leçon</span>';
    } else bDone.hidden = true;
  }

  var WA = 'https://wa.me/message/SEN6NVDIAREEM1';
  function waBtn() { return '<a class="px-gate-wa" href="' + WA + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg><span>Discuter sur WhatsApp</span></a>'; }
  // ───────── Visiteur sans compte : aperçu verrouillé ─────────
  var memberUrl = function (login) { return '/membre/?retour=' + encodeURIComponent(location.pathname + location.hash) + (login ? '&mode=login' : '') + '#compte'; };
  var setBack = function () { try { localStorage.setItem('bx-ecole-back', Date.now() + '|' + location.pathname + location.hash); } catch (e) { /* stockage indisponible */ } };
  function guestView(it) {
    var l = it.t === 'l' ? it.l : null, m = mods[l ? l.m : it.k];
    var bg = l && l.pvideo ? l.pvideo.poster : l && l.mp4 ? l.mp4.poster : l && l.video ? 'https://i.ytimg.com/vi/' + l.video + '/hqdefault.jpg' : '/assets/img/ecole/essentiel.jpg';
    var kick = l ? 'Module ' + (m.k + 1) + ' · Leçon ' + l.n : 'Module ' + (m.k + 1) + ' · Test de validation';
    var title = l ? l.title : 'Test du module ' + (m.k + 1) + ' : ' + m.title;
    main.innerHTML = '<div class="px-stage px-gate"><img class="px-gate-bg" src="' + esc(bg) + '" alt="">' +
      '<div class="px-gate-in" data-px-gate tabindex="-1">' +
        '<span class="px-gate-ic">' + ic('lock') + '</span>' +
        '<p class="px-gate-k">' + esc(kick) + '</p>' +
        '<h2>' + (closed ? esc(C.title) + ' : bientôt disponible' : 'Contenu réservé aux membres') + '</h2>' +
        (C.paid
          ? '<p class="px-gate-l">' + (hasFree ? 'Inscrivez-vous d’abord pour suivre ce cours. Avec votre compte gratuit, le <b>module 1 est offert</b> ; ' + paidLabel() + ' sont inclus dans la formation ' + esc(C.title) + '.' : closed ? '<b>' + esc(C.title) + '</b> ouvre très bientôt : ' + paidLabel() + ', <b>' + nVid + ' cours vidéo</b>, ' + all.length + ' leçons et ' + mods.length + ' tests de validation. Créez votre compte BRVMexa pour être prévenu en priorité de l’ouverture.' : 'Inscrivez-vous d’abord, puis achetez la formation <b>' + esc(C.title) + '</b> pour accéder à ' + paidLabel() + ', ' + all.length + ' leçons et ' + mods.length + ' tests de validation.') + '</p><div class="px-gate-p"><b>' + esc(C.priceLabel) + '</b><span>· ' + (closed ? 'bientôt disponible' : 'paiement unique') + '</span></div>' + bonus()
          : '<p class="px-gate-l">Inscrivez-vous d’abord pour suivre ce cours. Créez votre compte BRVMexa et débloquez les <b>' + all.length + ' leçons</b>, les <b>' + nVid + ' cours vidéo</b> et le <b>test de validation</b> de ' + esc(C.title) + '.</p><div class="px-gate-p"><b>Gratuit</b><span>· avec un compte BRVMexa</span></div>') +
        '<button type="button" class="px-gate-g" data-px-google><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span>Continuer avec Google</span></button>' +
        '<a class="px-gate-e" rel="nofollow" href="' + esc(memberUrl()) + '" data-px-back>' + ic('mail') + '<span>Créer mon compte avec mon e-mail</span></a>' +
        '<p class="px-gate-s">' + ic('shield') + 'Inscription gratuite en 30 secondes' + (C.paid ? '' : ' · aucun paiement demandé') + '</p>' +
        '<p class="px-gate-in2">Déjà inscrit ? <a rel="nofollow" href="' + esc(memberUrl(true)) + '" data-px-back>Se connecter</a></p>' + waBtn() +
      '</div>' +
      '<div class="px-gate-ctl" aria-hidden="true"><i>' + ic('play') + '</i><s><u></u></s><small>00:00 / ' + (l && l.pvideo ? '0' + l.pvideo.dur : l && l.mp4 ? '0' + l.mp4.dur : l && l.video ? '03:30' : '04:00') + '</small></div>' +
    '</div>' +
    '<article class="px-doc">' +
      '<p class="px-k">' + esc(kick) + ' · ' + esc(m.title) + '</p>' +
      '<h1>' + (l ? l.n + '. ' : '') + esc(title) + '</h1>' +
      (l ? '<ul class="px-chips"><li>' + ic(hasV(l) ? 'play' : 'doc') + (hasV(l) ? 'Cours vidéo + leçon écrite' : 'Leçon écrite illustrée') + '</li>' + (NOMIN ? '' : '<li>' + ic('clock') + l.min + ' min</li>') + '<li>' + ic('target') + 'Leçon ' + l.n + ' sur ' + all.length + '</li>' + (l.vsoon ? '<li class="px-chip-soon">' + ic('play') + 'Vidéo bientôt disponible</li>' : '') + '</ul>' +
        '<p class="px-lead">' + l.lead + '</p>' +
        '<div class="px-obj"><b>Dans cette leçon, vous allez apprendre</b><ul>' + l.obj.map(function (o) { return '<li>' + ic('chk') + '<span>' + o + '</span></li>'; }).join('') + '</ul></div>'
        : '<p class="px-lead">10 questions, 2 points par bonne réponse, pour valider vos acquis. Il est facultatif : il ne bloque pas la suite du parcours.</p>') +
      '<div class="px-teaser"><div class="px-teaser-t" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="px-teaser-c">' + ic('lock') + '<b>La suite de cette leçon est réservée aux membres</b><p>Le cours complet, la vidéo, le test et les commentaires s’affichent dès que vous êtes inscrit.</p><button type="button" class="btn btn--primary" data-px-signup>S’inscrire gratuitement</button></div></div>' +
    '</article>';
  }

  // ───────── Formation payante non achetée ─────────
  var GIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 12.5v8h14v-8M12 8.5v12M12 8.5C10.5 5 7 4.5 7 6.8 7 8.5 12 8.5 12 8.5zM12 8.5c1.5-3.5 5-4 5-1.7 0 1.7-5 1.7-5 1.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  function bonus() { return (C.bonus || []).length ? '<p class="px-gate-bonus">' + C.bonus.map(function (b) { return '<span>' + GIFT + '<b>Bonus :</b> ' + esc(b) + '</span>'; }).join('') + '</p>' : ''; }
  function buyView(it) {
    var l = it.t === 'l' ? it.l : null, m = mods[itMod(it)];
    var paidMods = mods.filter(function (x) { return !x.free; });
    var nl = 0, nv = 0; paidMods.forEach(function (x) { nl += x.lessons.length; x.lessons.forEach(function (y) { if (hasV(y)) nv++; }); });
    var bg = l && l.pvideo ? l.pvideo.poster : l && l.mp4 ? l.mp4.poster : l && l.video ? 'https://i.ytimg.com/vi/' + l.video + '/hqdefault.jpg' : '/assets/img/ecole/' + C.id + '.jpg';
    var kick = l ? 'Module ' + (m.k + 1) + ' · Leçon ' + l.n : 'Module ' + (m.k + 1) + ' · Test de validation';
    var free = mods.filter(function (x) { return x.free; })[0];
    main.innerHTML = '<div class="px-stage px-gate px-gate--buy"><img class="px-gate-bg" src="' + esc(bg) + '" alt="">' +
      '<div class="px-gate-in" data-px-gate tabindex="-1">' +
        '<span class="px-gate-ic">' + ic('lock') + '</span>' +
        '<p class="px-gate-k">' + esc(kick) + '</p>' +
        '<h2>' + (closed ? esc(C.title) + ' : bientôt disponible' : 'Contenu de la formation ' + esc(C.title)) + '</h2>' +
        '<p class="px-gate-l">' + (closed ? 'Les inscriptions ouvrent très bientôt. La formation comprend <b>' + paidLabel() + '</b> :' : 'Achetez la formation pour débloquer <b>' + paidLabel() + '</b> :') + ' <b>' + nl + ' leçons</b>' + (nv ? ', <b>' + nv + ' vidéo' + (nv > 1 ? 's' : '') + '</b>' : '') + ' et <b>' + paidMods.length + ' tests</b> de validation.</p>' +
        '<div class="px-gate-p"><b>' + esc(C.priceLabel) + '</b><span>· ' + (closed ? 'à l’ouverture' : 'paiement unique') + '</span></div>' + bonus() +
        (closed ? '<button type="button" class="px-gate-g px-gate-buy px-gate-buy--' + C.id + ' is-soon" data-px-buy>' + ic('clock') + '<span>Bientôt disponible</span></button>'
          : '<button type="button" class="px-gate-g px-gate-buy px-gate-buy--' + C.id + '" data-px-buy>' + ic('lock') + '<span>Acheter la formation · ' + esc(C.priceLabel) + '</span></button>') +
        (free ? '<a class="px-gate-e" href="#' + free.lessons[0].slug + '">' + ic('play') + '<span>Commencer le module 1 offert</span></a>' : '') +
        '<p class="px-gate-s">' + ic('shield') + (closed ? 'Vous serez prévenu par e-mail dès l’ouverture des inscriptions' : 'Paiement Mobile Money ou carte · accès débloqué sur votre compte') + '</p>' + waBtn() +
      '</div>' +
      '<div class="px-gate-ctl" aria-hidden="true"><i>' + ic('play') + '</i><s><u></u></s><small>00:00 / 04:00</small></div>' +
    '</div>' +
    '<article class="px-doc"><p class="px-k">' + esc(kick) + ' · ' + esc(m.title) + '</p><h1>' + (l ? l.n + '. ' + esc(l.title) : 'Test du module ' + (m.k + 1) + ' : ' + esc(m.title)) + '</h1>' +
      (l ? '<p class="px-lead">' + l.lead + '</p><div class="px-obj"><b>Dans cette leçon, vous allez apprendre</b><ul>' + l.obj.map(function (o) { return '<li>' + ic('chk') + '<span>' + o + '</span></li>'; }).join('') + '</ul></div>' : '<p class="px-lead">10 questions, 2 points par bonne réponse : test facultatif pour vérifier vos acquis.</p>') +
    '</article>';
  }
  var buying = false;
  function buy() {
    if (guest) { focusGate(); return; }
    if (closed) { toast(C.title + ' sera bientôt disponible : vous serez prévenu par e-mail dès l’ouverture des inscriptions.'); return; }
    if (buying) return;
    var P = window.BxPay;
    if (!P) { toast('Le paiement est momentanément indisponible. Réessayez dans un instant.'); return; }
    buying = true;
    var b = main.querySelector('[data-px-buy] span'); if (b) b.textContent = 'Ouverture du paiement sécurisé…';
    P.checkout(C.id).catch(function (e) {
      buying = false;
      if (b) b.textContent = 'Acheter la formation · ' + C.priceLabel;
      if (e.owned) { owned = true; route(); toast('Vous avez déjà cette formation : elle est débloquée.'); return; }
      toast(e.message || 'Le paiement est momentanément indisponible.');
    });
  }
  function payCheck() {
    var P = window.BxPay, order = P && P.pending();
    if (!order) return;
    main.innerHTML = '<div class="px-quiz"><div class="px-q-hero"><span class="px-q-badge">' + ic('shield') + 'Paiement sécurisé</span><h1>Vérification de votre paiement…</h1><p>Ne fermez pas cette page : nous confirmons votre paiement auprès de l’opérateur. Cela prend quelques secondes.</p><div class="px-spin" aria-hidden="true"></div></div></div>';
    P.verify(order, function (st) {
      P.clean();
      if (st === 'paid') {
        owned = true; loadRemote();
        var first = seq.filter(function (x) { return !mods[itMod(x)].free; })[0];
        if (first) location.hash = idOf(first); else route();
        route();
        toast('Paiement confirmé ! ' + C.title + ' est débloquée. Votre accès au suivi WhatsApp vient de vous être envoyé par e-mail.');
      } else {
        route();
        toast(st === 'failed' ? 'Le paiement n’a pas abouti : aucun montant n’a été validé. Vous pouvez réessayer.' : 'Votre paiement est en cours de confirmation : la formation se débloquera automatiquement. Revenez dans quelques minutes.');
      }
    });
  }

  // ───────── Leçon ─────────
  function lessonView(l) {
    var m = mods[l.m];
    var media = l.pvideo
      ? '<div class="px-video px-video--own"><video data-px-pv controls playsinline preload="metadata" controlsList="nodownload noplaybackrate" disablePictureInPicture poster="' + esc(l.pvideo.poster) + '"></video><p class="px-pv-msg" data-px-pvmsg>' + ic('lock') + 'Chargement de la vidéo réservée aux membres de la formation…</p></div>'
      : l.mp4
      ? '<div class="px-video px-video--own"><video controls playsinline preload="metadata" poster="' + esc(l.mp4.poster) + '" src="' + esc(l.mp4.src) + '"></video></div>'
      : l.video
      ? '<div class="px-video"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(l.video) + '?rel=0&amp;modestbranding=1" title="' + esc(l.title) + ' : le cours en vidéo" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
      : '<div class="px-cover"><div class="px-cover-in"><span class="px-cover-n">' + (l.n < 10 ? '0' : '') + l.n + '</span><p>Module ' + (m.k + 1) + ' · ' + esc(m.title) + '</p><h2>' + esc(l.title) + '</h2><span class="px-cover-m">' + ic('doc') + 'Leçon illustrée' + (NOMIN ? '' : ' · ' + l.min + ' min de lecture') + '</span>' + (l.vsoon ? '<span class="px-cover-m px-cover-soon">' + ic('play') + 'Vidéo bientôt disponible</span>' : '') + '</div></div>';
    var i = seq.indexOf(cur), nx = seq[i + 1];
    var nxt = nx ? (nx.t === 'l' ? 'Leçon ' + nx.l.n + ' : ' + nx.l.title : 'Test du module ' + (nx.k + 1)) : '';
    main.innerHTML = '<div class="px-stage">' + media + '</div>' +
      '<article class="px-doc">' +
        '<p class="px-k">' + (m.label ? esc(m.label) : 'Module ' + (m.k + 1) + ' · ' + esc(m.title)) + '</p>' +
        '<h1>' + l.n + '. ' + esc(l.title) + '</h1>' +
        '<ul class="px-chips"><li>' + ic(hasV(l) ? 'play' : 'doc') + (hasV(l) ? 'Cours vidéo + leçon écrite' : 'Leçon écrite illustrée') + '</li>' + (NOMIN ? '' : '<li>' + ic('clock') + l.min + ' min</li>') + '<li>' + ic('target') + 'Leçon ' + l.n + ' sur ' + all.length + '</li>' + (l.vsoon ? '<li class="px-chip-soon">' + ic('play') + 'Vidéo bientôt disponible</li>' : '') + '</ul>' +
        '<p class="px-lead">' + l.lead + '</p>' +
        '<div class="px-obj"><b>Dans cette leçon, vous allez apprendre</b><ul>' + l.obj.map(function (o) { return '<li>' + ic('chk') + '<span>' + o + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="entry px-text">' + (l.html || '<p class="px-loading"><span class="px-spin" aria-hidden="true"></span>Chargement de la leçon…</p>') + '</div>' +
        '<div class="px-end" data-px-end></div>' +
        '<section class="px-com" data-px-com aria-labelledby="px-com-t"></section>' +
      '</article>';
    paintEnd(nxt);
    comments(l);
    if (l.pvideo) privateVideo(l);
  }
  function paintEnd(nxt) {
    var box = main.querySelector('[data-px-end]'); if (!box) return;
    var ok = done(cur.l.slug);
    box.innerHTML = ok
      ? '<div class="px-end-in is-ok"><span class="px-end-ic">' + ic('chk') + '</span><div><b>Leçon terminée</b><p>' + (nxt ? 'À suivre : ' + esc(nxt) : 'Vous êtes allé au bout du parcours. Bravo !') + '</p></div>' + (nxt ? '<button type="button" class="btn btn--primary" data-px-go-next>Continuer ' + ic('right') + '</button>' : '') + '</div>'
      : '<div class="px-end-in"><span class="px-end-ic">' + ic('target') + '</span><div><b>Vous avez lu et compris cette leçon ?</b><p>' + (mods[cur.l.m].notest ? 'Marquez-la comme terminée pour suivre votre progression.' : 'Marquez-la comme terminée pour avancer vers le test du module.') + '</p></div><button type="button" class="btn btn--primary" data-px-mark>Terminer la leçon</button></div>';
  }
  function markDone() {
    if (!cur || cur.t !== 'l' || done(cur.l.slug)) return;
    lus.push(cur.l.slug); save();
    var i = seq.indexOf(cur), nx = seq[i + 1];
    renderNav(); bar(); paintEnd(nx ? (nx.t === 'l' ? 'Leçon ' + nx.l.n + ' : ' + nx.l.title : 'Test du module ' + (nx.k + 1)) : '');
    if (nx && nx.t === 't' && testOpen(nx.k)) toast('Toutes les leçons du module sont terminées : testez vos acquis (facultatif) !');
  }

  // ───────── Test du module ─────────
  var quiz = null;
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  function testView(k) {
    var m = mods[k], bs = best(k);
    quiz = null;
    main.innerHTML = '<div class="px-quiz"><div class="px-q-hero">' +
      '<span class="px-q-badge">' + ic('quiz') + 'Test facultatif</span>' +
      '<h1>Test du module ' + (k + 1) + ' : ' + esc(m.title) + '</h1>' +
      '<p>10 questions, <b>2 points</b> par bonne réponse. Votre score s’affiche en direct ; visez au moins <b>' + PASS + '/20</b> pour valider le module. Ce test est facultatif : vous pouvez continuer le parcours sans le passer.</p>' +
      '<ul class="px-q-facts"><li><b>10</b>questions</li><li><b>2 pts</b>par bonne réponse</li><li><b>' + PASS + '/20</b>pour valider</li><li><b>∞</b>tentatives</li></ul>' +
      (bs ? '<p class="px-q-best' + (passed(k) ? ' is-ok' : '') + '">' + (passed(k) ? ic('trophy') + 'Module validé · meilleur score ' + bs + '/20' : 'Meilleur score : ' + bs + '/20. Encore un effort !') + '</p>' : '') +
      '<button type="button" class="btn btn--primary px-q-start" data-px-start>' + (bs ? 'Repasser le test' : 'Commencer le test') + '</button>' +
      '<p class="px-q-tip">Conseil : relisez les points « À retenir » de chaque leçon avant de commencer.</p></div></div>';
  }
  function startQuiz(k) {
    if (!mods[k].test || !mods[k].test.length) { toast('Le test se charge, réessayez dans un instant.'); loadRemote(); return; }
    var qs = shuffle(mods[k].test).slice(0, QN).map(function (q) {
      var o = q.o.map(function (t, i) { return { t: t, ok: i === 0 }; });
      return { q: q.q, o: shuffle(o), e: q.e, pick: -1 };
    });
    quiz = { k: k, qs: qs, i: 0, score: 0 };
    question();
  }
  function question(pop) {
    var z = quiz, q = z.qs[z.i], n = z.qs.length, done = q.pick > -1, good = done && q.o[q.pick].ok;
    main.innerHTML = '<div class="px-quiz"><div class="px-q-card' + (done ? (good ? ' is-good' : ' is-bad') : '') + '">' +
      '<div class="px-q-top"><span>Test du module ' + (z.k + 1) + ' · Question ' + (z.i + 1) + ' / ' + n + '</span>' +
        '<b class="px-q-score' + (pop ? ' is-pop' : '') + '"><small>Score</small>' + z.score + '<i>/20</i>' + (pop ? '<em>+2</em>' : '') + '</b></div>' +
      '<i class="px-q-prog"><s style="width:' + Math.round((z.i + (done ? 1 : 0)) / n * 100) + '%"></s></i>' +
      '<h2 class="px-q-q">' + esc(q.q) + '</h2>' +
      '<div class="px-q-opts" role="radiogroup" aria-label="Réponses">' + q.o.map(function (o, i) {
        var c = !done ? '' : i === q.pick ? (o.ok ? ' is-right' : ' is-wrong') : (o.ok ? ' is-answer' : ' is-dim');
        var mark = !done ? 'ABCD'.charAt(i) : i === q.pick ? ic(o.ok ? 'chk' : 'x') : o.ok ? ic('chk') : 'ABCD'.charAt(i);
        return '<button type="button" role="radio" aria-checked="' + (q.pick === i) + '" class="px-q-o' + c + '" data-px-pick="' + i + '"' + (done ? ' disabled' : '') + '><span>' + mark + '</span>' + esc(o.t) + '</button>';
      }).join('') + '</div>' +
      (done ? '<div class="px-q-fb ' + (good ? 'is-good' : 'is-bad') + '" role="status"><b>' + (good ? ic('chk') + 'Bonne réponse · +2 points' : ic('x') + 'Mauvaise réponse · 0 point') + '</b><p>' + esc(q.e) + '</p></div>' : '<p class="px-q-hint">Choisissez une réponse : elle sera corrigée immédiatement.</p>') +
      '<div class="px-q-nav"><span class="px-q-left">' + (n - z.i - 1) + ' question' + (n - z.i - 1 > 1 ? 's' : '') + ' restante' + (n - z.i - 1 > 1 ? 's' : '') + '</span>' +
      '<button type="button" class="btn btn--primary" data-px-qnext' + (done ? '' : ' disabled') + '>' + (z.i === n - 1 ? 'Voir mon score final' : 'Question suivante') + ic('right') + '</button></div>' +
      '</div></div>';
    main.focus({ preventScroll: true });
  }
  function pick(k) {
    var z = quiz, q = z.qs[z.i];
    if (!z || q.pick > -1 || k < 0 || k >= q.o.length) return;
    q.pick = k;
    var ok = q.o[k].ok;
    if (ok) z.score += 2;
    question(ok);
  }
  function result() {
    var z = quiz, k = z.k;
    var score = z.score;
    var was = passed(k);
    var key = tk(k);
    if (!tests[key]) tests[key] = { best: 0 };
    if (score > best(k)) { tests[key].best = score; tests[key].at = new Date().toISOString(); }
    tests[key].last = score; save();
    var ok = score >= PASS, last = !mods.slice(k + 1).some(function (m) { return !m.notest; }) && !(mods[k + 1] && mods[k + 1].notest);
    var deg = Math.round(score / 20 * 360);
    main.innerHTML = '<div class="px-quiz"><div class="px-q-res ' + (ok ? 'is-ok' : 'is-ko') + '">' +
      '<div class="px-ring" style="--d:' + deg + 'deg"><div><b>' + score + '</b><span>/20</span></div></div>' +
      '<h1>' + (ok ? (last ? 'Félicitations, parcours terminé !' : 'Bravo, module ' + (k + 1) + ' validé !') : 'Pas encore validé : visez ' + PASS + '/20') + '</h1>' +
      '<p>' + (ok ? (last ? 'Vous avez validé ' + (tmods.length > 1 ? 'les ' + tmods.length + ' modules' : 'le module') + ' de ' + esc(C.title) + '. ' + esc(C.next.text) : (paidLock(k + 1) ? 'Le module ' + (k + 2) + ' « ' + esc(mods[k + 1].title) + ' » est inclus dans la formation complète : achetez-la pour continuer.' : (mods[k + 1].notest ? 'Découvrez maintenant « ' + esc(mods[k + 1].lessons[0].title) + ' » pour choisir votre prochaine formation.' : 'Le module ' + (k + 2) + ' « ' + esc(mods[k + 1].title) + ' » vous attend.'))) : 'Votre score final est de ' + score + '/20 (' + (score / 2) + ' bonne' + (score > 2 ? 's' : '') + ' réponse' + (score > 2 ? 's' : '') + ' sur ' + z.qs.length + '). Visez ' + PASS + '/20 pour valider le module : revoyez les corrections ci-dessous. Vous pouvez reprendre le test ou continuer le parcours.') + '</p>' +
      '<div class="px-q-act">' + (ok ? (last ? '<a class="btn ep-cta--gold" href="' + esc(C.next.url) + '">Découvrir ' + esc(C.next.title) + '</a>' : (paidLock(k + 1) ? '<a class="btn ep-cta--gold" href="#' + mods[k + 1].lessons[0].slug + '">' + ic('lock') + 'Débloquer le module ' + (k + 2) + '</a>' : '<a class="btn btn--primary" href="#' + mods[k + 1].lessons[0].slug + '">' + (mods[k + 1].notest ? esc(mods[k + 1].lessons[0].title) : 'Commencer le module ' + (k + 2)) + ic('right') + '</a>')) + '<button type="button" class="btn btn--ghost" data-px-start>' + ic('redo') + 'Repasser le test</button>' : '<button type="button" class="btn btn--primary" data-px-start>' + ic('redo') + 'Reprendre le test</button><a class="btn btn--ghost" href="#' + mods[k].lessons[0].slug + '">Revoir les leçons</a>' + (k < mods.length - 1 && !paidLock(k + 1) ? '<a class="btn btn--ghost" href="#' + mods[k + 1].lessons[0].slug + '">Continuer au module ' + (k + 2) + ic('right') + '</a>' : '')) + '</div>' +
      '</div><h2 class="px-q-ch">Corrigé détaillé</h2><ol class="px-q-corr">' + z.qs.map(function (q) {
        var good = q.pick > -1 && q.o[q.pick].ok, right = q.o.filter(function (o) { return o.ok; })[0].t;
        return '<li class="' + (good ? 'is-ok' : 'is-ko') + '"><span class="px-q-mark">' + ic(good ? 'chk' : 'x') + '</span><div><b>' + esc(q.q) + '</b>' +
          (good ? '' : '<p class="px-q-your">Votre réponse : ' + esc(q.pick > -1 ? q.o[q.pick].t : '—') + '</p>') +
          '<p class="px-q-right">Bonne réponse : <b>' + esc(right) + '</b></p><p class="px-q-exp">' + esc(q.e) + '</p></div></li>';
      }).join('') + '</ol></div>';
    renderNav(); bar();
    if (ok && !was) toast(last ? 'Parcours ' + C.title + ' terminé !' : paidLock(k + 1) ? 'Module ' + (k + 1) + ' validé !' : 'Module ' + (k + 1) + ' validé !');
    main.scrollTop = 0; window.scrollTo({ top: app.offsetTop - 70, behavior: 'smooth' });
  }

  // ───────── Contenu privé de la formation (Supabase Storage, lisible seulement par les acheteurs) ─────────
  var remoteState = C.remote ? 'idle' : 'done';
  function loadRemote() {
    if (remoteState !== 'idle' || !owned || !sb) return;
    remoteState = 'loading';
    sb.storage.from('formation-' + C.id).download('contenu.json').then(function (r) {
      if (r.error || !r.data) throw new Error('indisponible');
      return r.data.text();
    }).then(function (txt) {
      var d = JSON.parse(txt);
      mods.forEach(function (m) {
        if (d['test-' + m.key]) m.test = d['test-' + m.key];
        m.lessons.forEach(function (l) { if (d[l.slug] && d[l.slug].html) l.html = d[l.slug].html; });
      });
      remoteState = 'done';
      if (!quiz) route();
    }).catch(function () {
      remoteState = 'idle';
      var box = main.querySelector('.px-loading');
      if (box) box.innerHTML = 'Le contenu de la formation est momentanément indisponible. Rechargez la page dans un instant.';
    });
  }

  // ───────── Vidéo privée (Supabase Storage : lisible seulement par les acheteurs) ─────────
  function privateVideo(l) {
    var v = main.querySelector('[data-px-pv]'), msg = main.querySelector('[data-px-pvmsg]');
    if (!v) return;
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var fail = function (t) { if (msg) { msg.innerHTML = ic('lock') + '<span>' + t + '</span>'; msg.classList.add('is-err'); } };
    var M = window.BxMember;
    if (!M || !M.ready) return fail('La vidéo est momentanément indisponible. Rechargez la page.');
    M.ready().then(function () {
      var cli = M.client && M.client();
      if (!cli) return fail('La vidéo est momentanément indisponible. Rechargez la page.');
      return cli.storage.from(l.pvideo.bucket).createSignedUrl(l.pvideo.path, 4 * 3600).then(function (r) {
        if (!main.contains(v)) return;
        if (r.error || !r.data || !r.data.signedUrl) return fail('Cette vidéo est réservée aux membres ayant acheté la formation ' + esc(C.title) + '.');
        v.src = r.data.signedUrl;
        if (msg) msg.remove();
      });
    }).catch(function () { fail('La vidéo est momentanément indisponible. Rechargez la page.'); });
  }

  // ───────── Commentaires ─────────
  var TABLE = 'ecole_comments';
  var ago = function (d) {
    var s = (Date.now() - new Date(d).getTime()) / 1000;
    if (s < 60) return 'à l’instant';
    if (s < 3600) return 'il y a ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'il y a ' + Math.floor(s / 3600) + ' h';
    if (s < 86400 * 30) return 'il y a ' + Math.floor(s / 86400) + ' j';
    return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  var initials = function (n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?'; };
  function myName() {
    var md = (user && user.user_metadata) || {};
    return md.full_name || md.name || (user && user.email ? user.email.split('@')[0] : 'Membre');
  }
  function comments(l) {
    var box = main.querySelector('[data-px-com]'); if (!box) return;
    var key = 'ecole/' + l.slug;
    box.innerHTML = '<div class="px-com-h"><h2 id="px-com-t">' + ic('msg') + 'Commentaires <span data-px-cn></span></h2><p>Une question sur la leçon ? Posez-la ici : les membres et l’équipe BRVMexa vous répondent.</p></div>' +
      '<form class="px-com-f" data-px-cf><span class="px-av">' + esc(initials(myName())) + '</span><div><textarea name="body" rows="3" maxlength="1500" required placeholder="Écrivez votre question ou votre commentaire…"></textarea><div class="px-com-fa"><small>Restez courtois. Pas de conseil d’achat ou de vente.</small><button class="btn btn--primary btn--sm" type="submit">Publier</button></div></div></form>' +
      '<p class="px-com-msg" data-px-cm role="status" aria-live="polite"></p><ul class="px-com-l" data-px-cl><li class="px-com-load">Chargement des commentaires…</li></ul>';
    var list = box.querySelector('[data-px-cl]'), msg = box.querySelector('[data-px-cm]'), form = box.querySelector('[data-px-cf]');
    var off = function (t) { form.hidden = true; list.innerHTML = '<li class="px-com-empty">' + t + '</li>'; };
    if (!sb) { off('Les commentaires sont momentanément indisponibles.'); return; }
    var load = function () {
      sb.from(TABLE).select('id, author, body, created_at, user_id').eq('lesson', key).order('created_at', { ascending: false }).limit(100).then(function (r) {
        if (r.error) { off(/does not exist|schema cache|PGRST205|42P01/i.test((r.error.code || '') + ' ' + r.error.message) ? 'Les commentaires ouvrent très bientôt sur cette leçon.' : 'Impossible de charger les commentaires pour le moment.'); return; }
        var rows = r.data || [];
        box.querySelector('[data-px-cn]').textContent = rows.length ? '(' + rows.length + ')' : '';
        if (!rows.length) { list.innerHTML = '<li class="px-com-empty">Soyez le premier à poser une question sur cette leçon.</li>'; return; }
        list.innerHTML = '';
        rows.forEach(function (c) {
          var li = document.createElement('li'); li.className = 'px-com-i';
          li.innerHTML = '<span class="px-av"></span><div><p class="px-com-m"><b></b><time></time></p><p class="px-com-b"></p></div>';
          li.querySelector('.px-av').textContent = initials(c.author);
          li.querySelector('b').textContent = c.author || 'Membre';
          li.querySelector('time').textContent = ago(c.created_at);
          li.querySelector('time').setAttribute('datetime', c.created_at);
          li.querySelector('.px-com-b').textContent = c.body;
          if (user && c.user_id === user.id) {
            var del = document.createElement('button'); del.type = 'button'; del.className = 'px-com-del'; del.textContent = 'Supprimer';
            del.addEventListener('click', function () {
              del.disabled = true;
              sb.from(TABLE).delete().eq('id', c.id).then(function (x) { if (x.error) { del.disabled = false; msg.textContent = 'Suppression impossible.'; } else load(); });
            });
            li.querySelector('.px-com-m').appendChild(del);
          }
          list.appendChild(li);
        });
      });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ta = form.querySelector('textarea'), body = ta.value.trim();
      if (body.length < 2) { msg.textContent = 'Votre commentaire est trop court.'; return; }
      if (!user) { msg.textContent = 'Connectez-vous pour commenter.'; return; }
      var b = form.querySelector('button'); b.disabled = true; msg.textContent = 'Publication…';
      sb.from(TABLE).insert({ lesson: key, body: body, author: myName().slice(0, 60) }).then(function (r) {
        b.disabled = false;
        if (r.error) { msg.textContent = 'Publication impossible pour le moment. Réessayez plus tard.'; return; }
        ta.value = ''; msg.textContent = 'Commentaire publié. Merci !'; load();
      });
    });
    load();
  }

  // ───────── Navigation ─────────
  var tt = null;
  function toast(t) {
    var el = document.createElement('div'); el.className = 'px-toast'; el.innerHTML = ic('trophy') + '<span></span>';
    el.querySelector('span').textContent = t; document.body.appendChild(el);
    clearTimeout(tt); setTimeout(function () { el.classList.add('is-in'); }, 20);
    tt = setTimeout(function () { el.classList.remove('is-in'); setTimeout(function () { el.remove(); }, 400); }, t.length > 80 ? 7500 : 4200);
  }
  function firstTodo() {
    for (var i = 0; i < seq.length; i++) {
      var it = seq[i];
      if (!openIt(it)) continue;
      if (it.t === 'l' && !done(it.l.slug)) return it;
    }
    return seq[0];
  }
  function route() {
    var id = decodeURIComponent(location.hash.replace(/^#/, ''));
    var it = null;
    for (var i = 0; i < seq.length; i++) if (idOf(seq[i]) === id) it = seq[i];
    var blocked = it && !openIt(it);
    if (!it || blocked) {
      var to = firstTodo();
      if (blocked) setTimeout(function () { toast(it.t === 't' ? 'Terminez d’abord toutes les leçons du module.' : 'Validez le test du module précédent (' + PASS + '/20) pour débloquer cette leçon.'); }, 50);
      if (history.replaceState) history.replaceState(null, '', '#' + idOf(to));
      it = to;
    }
    cur = it;
    if (guest) guestView(it); else if (paidLock(itMod(it))) buyView(it); else if (it.t === 'l') lessonView(it.l); else testView(it.k);
    renderNav(); bar();
    app.classList.remove('is-side');
    if (window.scrollY > app.offsetTop) window.scrollTo({ top: app.offsetTop - 70 });
  }
  window.addEventListener('hashchange', route);
  var step = function (d) { var i = seq.indexOf(cur) + d; if (seq[i] && openIt(seq[i])) location.hash = idOf(seq[i]); };
  bPrev.addEventListener('click', function () { step(-1); });
  bNext.addEventListener('click', function () { step(1); });
  bDone.addEventListener('click', function () { if (guest) focusGate(); else if (cur && paidLock(itMod(cur))) buy(); else markDone(); });
  // Fenêtre d'inscription commune (même structure que Le Mag) : on revient ensuite sur cette leçon
  function joinOpen(mode) {
    var J = window.BxMember && window.BxMember.join;
    if (!J || closed) return false;
    J({ product: C.id, mode: mode, back: location.pathname + location.hash, prepare: setBack,
      done: function () { location.reload(); } });
    return true;
  }
  function focusGate() { var g = main.querySelector('[data-px-gate]'); if (g) { window.scrollTo({ top: app.offsetTop - 70, behavior: 'smooth' }); g.classList.remove('is-pulse'); void g.offsetWidth; g.classList.add('is-pulse'); } }
  app.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-px-side]')) app.classList.toggle(window.innerWidth > 900 ? 'is-collapsed' : 'is-side');
    if (t.closest('[data-px-veil]')) app.classList.remove('is-side');
    if (t.closest('[data-px-mark]')) markDone();
    var su = t.closest('[data-px-signup], a[data-px-back]');
    if (su && guest && joinOpen(/mode=login/.test(su.getAttribute('href') || '') ? 'login' : 'signup')) { e.preventDefault(); app.classList.remove('is-side'); return; }
    if (t.closest('[data-px-signup]')) { focusGate(); app.classList.remove('is-side'); }
    if (t.closest('[data-px-buy]')) buy();
    if (t.closest('[data-px-buyopen]')) { var fp = seq.filter(function (x) { return paidLock(itMod(x)); })[0]; if (fp) location.hash = idOf(fp); }
    if (t.closest('[data-px-back]')) setBack();
    var gg = t.closest('[data-px-google]');
    if (gg) {
      setBack();
      var MM = window.BxMember;
      if (MM && MM.google && MM.client && MM.client()) {
        gg.disabled = true; gg.querySelector('span').textContent = 'Redirection vers Google…';
        MM.google(location.origin + '/membre/').then(function (r) { if (r && r.error) location.href = memberUrl(); }, function () { location.href = memberUrl(); });
      } else location.href = memberUrl();
    }
    if (t.closest('[data-px-share]')) {
      var url = location.origin + C.url;
      if (navigator.share) navigator.share({ title: C.title + ' · École de la Bourse BRVMexa', text: C.paid ? 'La formation pour passer à l’action à la BRVM' : 'Le cours gratuit pour apprendre à investir à la BRVM', url: url }).catch(function () { /* partage annulé */ });
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast('Lien du cours copié !'); });
    }
    if (t.closest('[data-px-go-next]')) step(1);
    if (t.closest('[data-px-start]') && cur.t === 't') startQuiz(cur.k);
    var lock = t.closest('.px-row.is-locked');
    if (lock) { e.preventDefault(); toast(lock.classList.contains('px-row--test') ? 'Terminez d’abord toutes les leçons du module.' : 'Validez le test du module précédent (' + PASS + '/20) pour débloquer ce module.'); }
    var pk = t.closest('[data-px-pick]');
    if (pk && quiz) pick(+pk.getAttribute('data-px-pick'));
    if (t.closest('[data-px-qnext]') && quiz) { if (quiz.i < quiz.qs.length - 1) { quiz.i++; question(); } else result(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!quiz || !main.querySelector('.px-q-card')) return;
    var k = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 }[String(e.key).toLowerCase()];
    if (k != null && !/input|textarea/i.test(e.target.tagName)) pick(k);
    if (e.key === 'Enter' && quiz.qs[quiz.i].pick > -1 && !/input|textarea|button/i.test(e.target.tagName)) { if (quiz.i < quiz.qs.length - 1) { quiz.i++; question(); } else result(); }
  });

  route();

  // Compte : progression synchronisée entre appareils, et nom de l’auteur des commentaires
  var M = window.BxMember;
  if (M && M.ready && !guest) M.ready().then(function (st) {
    sb = M.client && M.client(); user = st && st.user;
    if (!user) return;
    var ue = (user.user_metadata && user.user_metadata.ecole) || {};
    var remote = ue.cours || ue.essentiel;
    var ch = merge(remote);
    lset(LK, lus); lset(TK, tests);
    var local = JSON.stringify({ l: lus.slice().sort(), t: tests }), rem = remote ? JSON.stringify({ l: (remote.lus || []).slice().sort(), t: remote.tests || {} }) : '';
    if (local !== rem) save();
    if (ch && !quiz) route(); else if (cur && cur.t === 'l' && !paidLock(itMod(cur))) comments(cur.l);
    if (C.paid && window.BxPay) {
      window.BxPay.owned().then(function (list) {
        if (list.indexOf(C.id) > -1 && !owned) { owned = true; if (!quiz) route(); }
        if (owned) loadRemote();
        payCheck();
      });
    }
  });
})();
