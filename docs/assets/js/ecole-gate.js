/* École de la Bourse : BRVM Essentiel est gratuit avec un compte BRVMexa ; BRVM Masterclass est disponible.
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

  // ───────── Paiement des formations (fonction « saspay » côté serveur) ─────────
  window.BxPay = {
    call: function (body) {
      var M = window.BxMember, sb = M && M.client && M.client(), cfg = window.BRVMEXA || {};
      if (!sb || !cfg.supabaseUrl) return Promise.reject(new Error('Le paiement est momentanément indisponible.'));
      return sb.auth.getSession().then(function (r) {
        var ss = r.data && r.data.session;
        if (!ss) { var e0 = new Error('Connectez-vous pour continuer.'); e0.status = 401; throw e0; }
        return fetch(cfg.supabaseUrl + '/functions/v1/saspay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ss.access_token, apikey: cfg.supabaseKey },
          body: JSON.stringify(body)
        }).then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (j) {
            if (!res.ok) { var e = new Error(j.error || 'Le paiement est momentanément indisponible. Réessayez dans un instant.'); e.status = res.status; e.owned = !!j.owned; throw e; }
            return j;
          });
        });
      });
    },
    owned: function () {
      var M = window.BxMember;
      if (!M || !M.ready) return Promise.resolve([]);
      return M.ready().then(function (st) {
        var sb = M.client && M.client();
        if (!st || !st.user || !sb) return [];
        return sb.from('course_purchases').select('course').then(function (r) { return (r.data || []).map(function (x) { return x.course; }); }, function () { return []; });
      });
    },
    checkout: function (course) {
      return this.call({ action: 'checkout', course: course }).then(function (r) { if (r && r.url) location.href = r.url; return r; });
    },
    // Retour de la page de paiement SasPay : ?commande=… → vérification auprès de SasPay (jamais sur la seule parole du navigateur)
    pending: function () { var m = /[?&]commande=([0-9a-f-]{36})/i.exec(location.search); return m ? m[1] : ''; },
    verify: function (order, cb) {
      var tries = 0, self = this;
      var tick = function () {
        tries++;
        self.call({ action: 'verify', order: order }).then(function (r) {
          if (r.status === 'paid') return cb('paid', r);
          if (/failed|cancel|expired|mismatch/.test(r.status)) return cb('failed', r);
          if (tries >= 20) return cb('slow', r);
          setTimeout(tick, 3000);
        }, function (e) { if (tries >= 3) cb('error', e); else setTimeout(tick, 3000); });
      };
      tick();
    },
    clean: function () { if (history.replaceState) history.replaceState(null, '', location.pathname + location.hash); }
  };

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
    // Fenêtre d'inscription commune (même structure que Le Mag)
    var J = window.BxMember && window.BxMember.join;
    if (J) {
      var dest = back || '/apprendre/' + kind + '/';
      J({ product: kind, back: dest, locked: locked,
        prepare: function () { setBack(dest); },
        done: function () { location.href = dest; if (dest.split('#')[0] === location.pathname) location.reload(); } });
      return;
    }
    var pro = kind === 'masterclass', inv = kind === 'investisseur';
    var title = pro ? 'Inscrivez-vous pour suivre la Masterclass' : 'Inscrivez-vous pour suivre ce cours';
    if (inv) {
      title = 'Inscrivez-vous pour suivre cette leçon';
    }
    var lead = pro
      ? 'BRVM Masterclass est disponible au prix de <b>22 000 F CFA</b>. Pour y accéder, <b>créez d’abord votre compte BRVMexa</b> : le <b>module 1 est offert</b> avec votre compte, puis vous pourrez acheter la formation complète depuis votre compte.'
      : 'Les cours <b>BRVM Essentiel</b> sont <b>100 % gratuits</b>, mais réservés aux membres. <b>Avant de suivre le cours, créez votre compte BRVMexa</b> : c’est gratuit, sans engagement, et cela prend 30 secondes.';
    if (inv) lead = 'Cette leçon fait partie de la formation <b>BRVM Investisseur</b> (15 000 F CFA). <b>Créez d’abord votre compte BRVMexa</b> : le module 1 est offert, puis vous pourrez acheter la formation complète depuis votre compte.';
    var feats = inv ? ['3 modules, 10 leçons et 10 cours vidéo', 'Module 1 offert avec votre compte', 'Bonus : 1 mois de suivi offert', 'Formation complète : 15 000 F CFA'] : pro
      ? ['26 cours vidéo en 7 modules', 'Module 1 offert avec votre compte', 'Bonus : 1 mois de suivi offert', 'Livre « Investir à la BRVM grâce à l’IA » offert (version numérique)', 'Achat unique : 22 000 F CFA']
      : ['3 modules, 10 leçons et 10 cours vidéo', 'Un test de validation à la fin de chaque module', 'Votre progression sauvegardée dans votre compte'];
    modal = document.createElement('div');
    modal.className = 'ep-modal' + (pro ? ' ep-modal--pro' : '');
    if (locked) modal.setAttribute('data-locked', '');
    modal.innerHTML = '<div class="ep-dlg" role="dialog" aria-modal="true" aria-labelledby="ep-dlg-t" tabindex="-1">' +
      (locked ? '' : '<button type="button" class="ep-x" aria-label="Fermer">×</button>') +
      '<div class="ep-dlg-ico">' + I.lock + '</div>' +
      '<p class="ep-dlg-k">' + (pro ? 'BRVM Masterclass · formation avancée' : inv ? 'BRVM Investisseur · formation intermédiaire' : 'BRVM Essentiel · cours gratuit') + '</p>' +
      '<h2 id="ep-dlg-t">' + title + '</h2>' +
      '<p class="ep-dlg-l">' + lead + '</p>' +
      '<ol class="ep-dlg-steps"><li><span>1</span>Créez votre compte</li><li><span>2</span>' + (pro ? 'Suivez le module 1 offert' : inv ? 'Suivez le module 1 offert' : 'Accédez au cours') + '</li><li><span>3</span>' + (pro ? 'Achetez et suivez la Masterclass' : inv ? 'Débloquez la formation complète' : 'Apprenez à votre rythme') + '</li></ol>' +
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

  // Fenêtre d’achat (membre connecté) : achat BRVM Masterclass
  function buyModal(course) {
    if (modal) modal.remove();
    lastFocus = document.activeElement;
    modal = document.createElement('div');
    modal.className = 'ep-modal ep-modal--pro';
    modal.innerHTML = '<div class="ep-dlg" role="dialog" aria-modal="true" aria-labelledby="ep-dlg-t" tabindex="-1">' +
      '<button type="button" class="ep-x" aria-label="Fermer">×</button>' +
      '<div class="ep-dlg-ico">' + I.lock + '</div>' +
      '<p class="ep-dlg-k">BRVM Masterclass · formation avancée</p>' +
      '<h2 id="ep-dlg-t">Accédez à toute la Masterclass</h2>' +
      '<p class="ep-dlg-l">Paiement unique de <b>22 000 F CFA</b>. Vos bonus arrivent <b>tout de suite par e-mail</b> : le livre numérique et votre accès au suivi WhatsApp. Les 26 cours vidéo sont accessibles tout de suite sur votre compte.</p>' +
      '<ul class="ep-dlg-f ep-dlg-f--top"><li>' + I.chk + '26 cours vidéo en 7 modules, accessibles tout de suite</li><li>' + I.chk + 'Bonus : 1 mois de suivi offert sur WhatsApp</li><li>' + I.chk + 'Livre « Investir à la BRVM grâce à l’IA » offert, en PDF</li></ul>' +
      '<button type="button" class="btn ep-cta--gold ep-dlg-cta" data-ep-checkout="' + course + '">' + I.lock + '<span>Acheter · 22 000 F CFA</span></button>' +
      '<p class="ep-dlg-msg" data-ep-msg role="status" aria-live="polite"></p>' +
      '<p class="ep-dlg-s">Paiement sécurisé par SasPay : Mobile Money ou carte bancaire.</p>' +
      '</div>';
    document.body.appendChild(modal);
    document.documentElement.classList.add('ep-modal-open');
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('.ep-x')) close();
      var b = e.target.closest('[data-ep-checkout]');
      if (b) {
        var msg = modal.querySelector('[data-ep-msg]');
        b.disabled = true; b.querySelector('span').textContent = 'Ouverture du paiement sécurisé…'; msg.textContent = '';
        window.BxPay.checkout(b.getAttribute('data-ep-checkout')).catch(function (err) {
          b.disabled = false; b.querySelector('span').textContent = 'Acheter · 22 000 F CFA';
          msg.textContent = err.message;
          if (err.owned) { close(); markOwned(['masterclass']); }
        });
      }
    });
    setTimeout(function () { modal.querySelector('.ep-dlg').focus(); }, 30);
  }
  function note(title, text, ok) {
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.className = 'ep-modal' + (ok ? '' : ' ep-modal--pro');
    modal.innerHTML = '<div class="ep-dlg" role="dialog" aria-modal="true" tabindex="-1"><button type="button" class="ep-x" aria-label="Fermer">×</button>' +
      '<div class="ep-dlg-ico">' + (ok ? I.chk : I.lock) + '</div><h2>' + title + '</h2><p class="ep-dlg-l">' + text + '</p>' +
      '<button type="button" class="btn btn--primary ep-dlg-cta ep-x2">Continuer</button></div>';
    document.body.appendChild(modal);
    document.documentElement.classList.add('ep-modal-open');
    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.ep-x, .ep-x2')) close(); });
  }
  // Fenêtre « Coaching personnalisé » : avantages + discussion WhatsApp
  var WA = 'https://wa.me/message/SEN6NVDIAREEM1';
  var WAICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a9.4 9.4 0 0 0-8.1 14.2L2.6 21.5l4.9-1.3A9.4 9.4 0 1 0 12 2.5zm0 17.1c-1.5 0-3-.4-4.2-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A7.7 7.7 0 1 1 12 19.6zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1l-.4-.3z"/></svg>';
  function coachModal() {
    if (modal) modal.remove();
    lastFocus = document.activeElement;
    var adv = [
      ['Un bilan complet de votre situation', 'Vos objectifs, votre budget, votre horizon et votre tolérance au risque, analysés ensemble.'],
      ['Un plan d’investissement sur mesure', 'Une stratégie claire et chiffrée, construite pour vous : combien investir, comment et à quel rythme.'],
      ['Des séances individuelles', 'Des rendez-vous en tête-à-tête, en appel ou en visio, à votre rythme et selon vos disponibilités.'],
      ['Vos premiers pas accompagnés', 'Choix d’une SGI, ouverture du compte-titres, premiers ordres : on avance avec vous, étape par étape.'],
      ['La revue de votre portefeuille', 'Analyse de vos lignes, de votre diversification et des points à améliorer, avec un plan d’action.'],
      ['Un suivi sur WhatsApp', 'Vos questions entre deux séances, des réponses rapides et un suivi régulier de vos progrès.']
    ];
    modal = document.createElement('div');
    modal.className = 'ep-modal ep-modal--coach';
    modal.innerHTML = '<div class="ep-dlg ep-dlg--coach" role="dialog" aria-modal="true" aria-labelledby="ep-dlg-t" tabindex="-1">' +
      '<button type="button" class="ep-x" aria-label="Fermer">×</button>' +
      '<p class="ep-dlg-k">Coaching personnalisé · accompagnement 1 à 1</p>' +
      '<h2 id="ep-dlg-t">Investissez avec un coach à vos côtés</h2>' +
      '<p class="ep-dlg-l">Un accompagnement <b>100 % sur mesure</b>, adapté à vos objectifs, à votre budget et à votre niveau. Que vous débutiez ou que vous ayez déjà un portefeuille, nous construisons ensemble votre stratégie à la BRVM.</p>' +
      '<ul class="ep-coach-adv">' + adv.map(function (a) { return '<li><span>' + I.chk + '</span><div><b>' + a[0] + '</b><p>' + a[1] + '</p></div></li>'; }).join('') + '</ul>' +
      '<ol class="ep-dlg-steps"><li><span>1</span>Écrivez-nous sur WhatsApp</li><li><span>2</span>Premier échange pour cerner vos besoins</li><li><span>3</span>Une offre adaptée à votre profil</li></ol>' +
      '<div class="ep-coach-price"><b>Sur devis</b><span>Tarif adapté à chaque profil, communiqué après le premier échange.</span></div>' +
      '<p class="ep-dlg-s">Accompagnement pédagogique : vos décisions d’investissement restent les vôtres. Investir comporte un risque de perte en capital.</p>' +
      '<div class="ep-coach-foot"><a class="ep-wa" href="' + WA + '" target="_blank" rel="noopener">' + WAICON + '<span>Discuter sur WhatsApp</span></a></div>' +
      '</div>';
    document.body.appendChild(modal);
    document.documentElement.classList.add('ep-modal-open');
    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.ep-x')) close(); });
    setTimeout(function () { modal.querySelector('.ep-dlg').focus(); }, 30);
  }
  var ownedList = [];
  function markOwned(list) {
    ownedList = list;
    if (list.indexOf('masterclass') > -1) document.querySelectorAll('[data-ep-pro]').forEach(function (b) {
      b.innerHTML = I.chk + '<span>Ma formation</span>';
    });
    if (list.indexOf('investisseur') > -1) document.querySelectorAll('.lc-go--inv').forEach(function (b) {
      b.innerHTML = I.chk + '<span>Ma formation</span>';
    });
  }

  function hub() {
    document.documentElement.classList.toggle('ep-member', logged);
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ep-open]');
      if (!t) return;
      var kind = t.getAttribute('data-ep-open');
      if (kind === 'coaching') { e.preventDefault(); coachModal(); return; }
      if (kind === 'essentiel' || kind === 'investisseur' || kind === 'masterclass') {
        var dest = '/apprendre/' + kind + '/' + (t.getAttribute('data-ec-item') ? '#' + t.getAttribute('data-ec-item') : t.getAttribute('data-ep-test') ? '#test-' + t.getAttribute('data-ep-test') : '');
        e.preventDefault();
        location.href = dest;
        return;
      }
      e.preventDefault();
      if (!logged) open('masterclass', '/apprendre/#masterclass');
      else if (ownedList.indexOf('masterclass') < 0) buyModal('masterclass');
    });
    // Lien direct depuis une autre page (ex. « Nos offres ») : /apprendre/#coaching ouvre la demande de devis
    if (location.hash === '#coaching') setTimeout(coachModal, 400);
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
      window.BxPay.owned().then(markOwned);
      var order = window.BxPay.pending();
      if (order) {
        note('Vérification de votre paiement…', 'Ne fermez pas cette page, cela prend quelques secondes.', true);
        window.BxPay.verify(order, function (st, r) {
          window.BxPay.clean();
          if (st === 'paid') { note('Paiement confirmé !', 'Merci ! Votre formation <b>BRVM Masterclass</b> est débloquée. Un e-mail vient de vous être envoyé avec votre livre numérique et votre accès au suivi WhatsApp.', true); window.BxPay.owned().then(markOwned); }
          else if (st === 'failed') note('Le paiement n’a pas abouti', 'Aucun montant n’a été validé. Vous pouvez réessayer quand vous voulez.', false);
          else note('Paiement en cours de confirmation', 'L’opérateur n’a pas encore confirmé votre paiement. Votre accès s’activera automatiquement : revenez sur cette page dans quelques minutes.', false);
        });
      }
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
