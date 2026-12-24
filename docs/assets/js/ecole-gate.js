/* École de la Bourse : BRVM Essentiel est gratuit avec un compte BRVMexa ; BRVM Masterclass arrive bientôt.
   Sans compte, un clic sur un cours floute la page et ouvre la fenêtre d’inscription. */
(function () {
  'use strict';
  var KEY = 'sb-xavaqpwjphdeaejiyqwv-auth-token';
  var hasSession = function () {
    try {
      var t = JSON.parse(localStorage.getItem(KEY) || 'null');
      return !!(t && (t.refresh_token || t.access_token || (t.currentSession && t.currentSession.refresh_token)));
    } catch (e) { return false; }
  };
  var logged = hasSession();
  var setBack = function (p) { try { localStorage.setItem('bx-ecole-back', Date.now() + '|' + p); } catch (e) { /* stockage indisponible */ } };
  var member = function (back, login) { return '/membre/?retour=' + encodeURIComponent(back) + (login ? '&mode=login' : '') + '#compte'; };
  var I = {
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    chk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    g: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>'
  };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var modal = null, lastFocus = null;
  function close() {
    if (!modal || modal.hasAttribute('data-locked')) return;
    modal.remove(); modal = null;
    document.documentElement.classList.remove('ep-modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function open(kind, back, locked) {
    if (modal) modal.remove();
    lastFocus = document.activeElement;
    setBack(back);
    var pro = kind === 'masterclass', inv = kind === 'investisseur';
    var title = pro ? 'Inscrivez-vous pour réserver votre place' : 'Inscrivez-vous pour suivre ce cours';
    if (inv) {
      title = 'Inscrivez-vous pour suivre cette leçon';
    }
    var lead = pro
      ? 'BRVM Masterclass sera bientôt disponible au prix de <b>22 000 F CFA</b>. Pour y accéder, il faudra d’abord <b>créer votre compte BRVMexa</b>, puis acheter le programme depuis votre Espace membre. Inscrivez-vous dès maintenant : vous serez prévenu en priorité du lancement.'
      : 'Les cours <b>BRVM Essentiel</b> sont <b>100 % gratuits</b>, mais réservés aux membres. <b>Avant de suivre le cours, créez votre compte BRVMexa</b> : c’est gratuit, sans engagement, et cela prend 30 secondes.';
    if (inv) lead = 'Cette leçon fait partie de la formation <b>BRVM Investisseur</b> (15 000 F CFA). <b>Créez d’abord votre compte BRVMexa</b> : le module 1 est offert, puis vous pourrez acheter la formation complète depuis votre compte.';
    var feats = inv ? ['3 modules, 10 leçons et 5 cours vidéo', 'Module 1 offert avec votre compte', 'Bonus : 1 mois de suivi offert', 'Formation complète : 15 000 F CFA'] : pro
      ? ['24 cours vidéo en 6 modules', 'Bonus : 1 mois de suivi offert', 'Livre « Investir à la BRVM grâce à l’IA » offert (version numérique)', 'Achat unique : 22 000 F CFA']
      : ['3 modules, 10 leçons et 5 cours vidéo', 'Un test de validation à la fin de chaque module', 'Votre progression sauvegardée dans votre compte'];
    modal = document.createElement('div');
    modal.className = 'ep-modal' + (pro ? ' ep-modal--pro' : '');
    if (locked) modal.setAttribute('data-locked', '');
    modal.innerHTML = '<div class="ep-dlg" role="dialog" aria-modal="true" aria-labelledby="ep-dlg-t" tabindex="-1">' +
      (locked ? '' : '<button type="button" class="ep-x" aria-label="Fermer">×</button>') +
      '<div class="ep-dlg-ico">' + I.lock + '</div>' +
      '<p class="ep-dlg-k">' + (pro ? 'BRVM Masterclass · bientôt disponible' : inv ? 'BRVM Investisseur · formation intermédiaire' : 'BRVM Essentiel · cours gratuit') + '</p>' +
      '<h2 id="ep-dlg-t">' + title + '</h2>' +
      '<p class="ep-dlg-l">' + lead + '</p>' +
      '<ol class="ep-dlg-steps"><li><span>1</span>Créez votre compte</li><li><span>2</span>' + (pro ? 'Soyez prévenu du lancement' : inv ? 'Suivez le module 1 offert' : 'Accédez au cours') + '</li><li><span>3</span>' + (pro ? 'Achetez et suivez la Masterclass' : inv ? 'Débloquez la formation complète' : 'Apprenez à votre rythme') + '</li></ol>' +
      '<button type="button" class="ep-google" data-ep-google>' + I.g + '<span>Continuer avec Google</span></button>' +
      '<a class="btn ' + (pro ? 'ep-cta--gold' : 'btn--primary') + ' ep-dlg-cta" rel="nofollow" href="' + esc(member(back)) + '">' + I.mail + '<span>Créer mon compte avec mon e-mail</span></a>' +
      '<ul class="ep-dlg-f">' + feats.map(function (f) { return '<li>' + I.chk + f + '</li>'; }).join('') + '</ul>' +
      '<p class="ep-dlg-in">Déjà inscrit ? <a rel="nofollow" href="' + esc(member(back, true)) + '">Se connecter</a>' + (locked ? ' · <a href="/apprendre/">Retour à l’École</a>' : '') + '</p>' +
      '<p class="ep-dlg-s">Le même compte que l’application BRVMexa. Aucun paiement demandé pour BRVM Essentiel.</p>' +
      '</div>';
    document.body.appendChild(modal);
    document.documentElement.classList.add('ep-modal-open');
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('.ep-x')) close();
      var g = e.target.closest('[data-ep-google]');
      if (g) {
        var M = window.BxMember;
        if (M && M.google && M.client && M.client()) {
          g.disabled = true; g.querySelector('span').textContent = 'Redirection vers Google…';
          M.google(location.origin + '/membre/').then(function (r) { if (r && r.error) location.href = member(back); }, function () { location.href = member(back); });
        } else location.href = member(back);
      }
    });
    var dlg = modal.querySelector('.ep-dlg');
    setTimeout(function () { dlg.focus(); }, 30);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  function hub() {
    document.documentElement.classList.toggle('ep-member', logged);
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ep-open]');
      if (!t) return;
      var kind = t.getAttribute('data-ep-open');
      if (kind === 'essentiel' || kind === 'investisseur') {
        var dest = '/apprendre/' + kind + '/' + (t.getAttribute('data-ec-item') ? '#' + t.getAttribute('data-ec-item') : t.getAttribute('data-ep-test') ? '#test-' + t.getAttribute('data-ep-test') : '');
        e.preventDefault();
        location.href = dest;
        return;
      }
      e.preventDefault();
      if (!logged) open('masterclass', '/apprendre/#masterclass');
    });
    document.addEventListener('keydown', function (e) {
      var t = e.target.closest && e.target.closest('div[data-ep-open]');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); }
    });
    if (logged) {
      var started = (function () { try { return (JSON.parse(localStorage.getItem('bx-ecole-lus') || '[]') || []).length; } catch (e) { return 0; } })();
      document.querySelectorAll('[data-ep-go]').forEach(function (go) {
        if (go.classList.contains('lc-media')) return;
        if (go.classList.contains('lc-go')) go.innerHTML = (started ? 'Reprendre' : 'Commencer') + ' <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        else go.textContent = started ? 'Reprendre le cours' : 'Commencer le cours';
      });
      var fn = document.querySelector('[data-ep-free-note]');
      if (fn) fn.textContent = 'Vous êtes connecté : tout le cours vous est ouvert.';
      document.querySelectorAll('[data-ep-pro]').forEach(function (b) {
        b.innerHTML = I.chk + '<span>' + (b.classList.contains('lc-go') ? 'Réservé' : 'Place réservée') + '</span>'; b.classList.add('is-done'); b.setAttribute('aria-disabled', 'true');
      });
      document.querySelectorAll('[data-ep-pro-note]').forEach(function (n) { n.textContent = 'Vous serez prévenu en priorité du lancement. L’achat se fera depuis votre Espace membre.'; });
    }
  }

  var INV = ['comment-acheter-des-actions-brvm', 'passer-un-ordre-de-bourse', 'dividendes-brvm', 'per-bpa-rendement', 'risque-et-diversification', 'strategie-investissement-long-terme'];
  function lesson() {
    var slug = (document.querySelector('[data-ec-lesson]') || { getAttribute: function () { return ''; } }).getAttribute('data-ec-lesson');
    var course = INV.indexOf(slug) > -1 ? 'investisseur' : 'essentiel', PLAYER = '/apprendre/' + course + '/';
    if (logged) { if (slug) location.replace(PLAYER + '#' + slug); return; }
    var back = slug ? PLAYER + '#' + slug : location.pathname + location.hash;
    document.documentElement.classList.add('ep-locked');
    var main = document.getElementById('contenu');
    if (main) { main.setAttribute('aria-hidden', 'true'); main.setAttribute('inert', ''); }
    open(course, back, true);
  }

  var go = function () { if (document.querySelector('.cz-hub')) hub(); else if (document.querySelector('.ec-bar')) lesson(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
