/* École de la Bourse : les cours BRVM Essentiel sont gratuits, avec un compte BRVMexa.
   Contrôle léger côté navigateur : une session Supabase présente sur cet appareil suffit. */
(function () {
  'use strict';
  var KEY = 'sb-xavaqpwjphdeaejiyqwv-auth-token';
  var logged = false;
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var t = JSON.parse(raw); logged = !!(t && (t.refresh_token || (t.currentSession && t.currentSession.refresh_token) || t.access_token)); }
  } catch (e) { logged = false; }
  var member = function (back, login) {
    return '/membre/?retour=' + encodeURIComponent(back) + (login ? '&mode=login' : '') + '#compte';
  };
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  var CHK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function hub() {
    var free = member('/apprendre/#essentiel');
    document.querySelectorAll('[data-ep-free],[data-ep-start]').forEach(function (a) {
      if (!logged) a.setAttribute('href', free);
    });
    document.querySelectorAll('[data-ep-free-note]').forEach(function (n) {
      n.textContent = logged ? 'Vous êtes connecté : tous les cours vous sont ouverts.' : 'Création de compte gratuite en 30 secondes.';
    });
    var g = document.querySelector('[data-ep-gate-note]');
    if (g) g.hidden = logged;
    document.querySelectorAll('[data-ep-pro]').forEach(function (a) {
      if (logged) {
        a.innerHTML = CHK + '<span>Vous serez prévenu du lancement</span>';
        a.classList.add('is-done'); a.setAttribute('href', '#masterclass'); a.setAttribute('aria-disabled', 'true');
        a.addEventListener('click', function (e) { e.preventDefault(); });
      } else a.setAttribute('href', member('/apprendre/#masterclass'));
    });
    document.querySelectorAll('[data-ep-pro-note]').forEach(function (n) {
      if (logged) n.textContent = 'Votre compte est prêt : nous vous écrirons dès l’ouverture, l’achat se fera depuis votre Espace membre.';
    });
    if (!logged) document.querySelectorAll('.ec-item').forEach(function (a) { a.classList.add('is-locked'); });
  }

  function lesson() {
    if (logged) return;
    var entry = document.querySelector('.entry');
    var lead = entry && entry.querySelector('.gd-lead');
    if (!entry || !lead) return;
    var back = location.pathname;
    var wall = document.createElement('section');
    wall.className = 'ep-wall';
    wall.setAttribute('aria-labelledby', 'ep-wall-t');
    wall.innerHTML = '<div class="ep-wall-ico">' + LOCK + '</div>' +
      '<p class="ep-wall-k">BRVM Essentiel · cours gratuit</p>' +
      '<h2 id="ep-wall-t">Créez votre compte gratuit pour lire la suite</h2>' +
      '<p class="ep-wall-l">Les 10 leçons de l’École de la Bourse sont <b>100 % gratuites</b>. Il vous suffit d’un compte BRVMexa, le même que dans l’application.</p>' +
      '<ul class="ep-feats"><li>' + CHK + '10 leçons, de zéro à votre stratégie</li><li>' + CHK + 'Les cours en vidéo et les quiz</li><li>' + CHK + 'Votre progression mémorisée</li></ul>' +
      '<div class="ep-wall-a"><a class="btn btn--primary" rel="nofollow" href="' + member(back) + '">Créer mon compte gratuit</a>' +
      '<a class="btn btn--ghost" rel="nofollow" href="' + member(back, true) + '">J’ai déjà un compte</a></div>' +
      '<p class="ep-wall-f">Inscription en 30 secondes avec Google ou votre e-mail. Aucun paiement demandé.</p>';
    var after = [], n = lead.nextElementSibling;
    while (n) { after.push(n); n = n.nextElementSibling; }
    lead.insertAdjacentElement('afterend', wall);
    after.forEach(function (el, i) {
      if (el.classList.contains('fx-disclaimer')) return;
      el.classList.add(i < 1 ? 'ep-blur' : 'ep-hide');
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('inert', '');
    });
    document.documentElement.classList.add('ep-locked');
  }

  var go = function () { if (document.querySelector('.ep-programs')) hub(); else if (document.querySelector('.ec-bar')) lesson(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
