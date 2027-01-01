/* BRVMexa — page « Nos offres » : filtres du catalogue, apparition au défilement et effet 3D au survol */
(function () {
  'use strict';
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.of-card'));
  document.querySelectorAll('.of-filters button').forEach(function (b, _, all) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f');
      Array.prototype.forEach.call(all, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      cards.forEach(function (c) { c.classList.toggle('is-hidden', f !== 'all' && c.getAttribute('data-kind') !== f); });
    });
  });
  // Forfaits Premium : paiement SasPay direct (fenêtre de connexion sur la page si besoin)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="payer=1"]');
    if (!a || !window.BxMember || !window.BxMember.buy) return;
    var m = /offre=(m12|m6|m3|m1)(?![0-9])/.exec(a.getAttribute('href'));
    if (!m) return;
    e.preventDefault();
    window.BxMember.buy(m[1], a);
  });
  var rv = document.querySelectorAll('.of-rv');
  if (calm || !('IntersectionObserver' in window)) { rv.forEach(function (e) { e.classList.add('is-in'); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (e) { io.observe(e); });
  }
  if (calm || !window.matchMedia('(hover: hover)').matches) return;
  cards.forEach(function (c) {
    c.addEventListener('pointermove', function (ev) {
      var r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      c.style.setProperty('--mx', (x * 100) + '%'); c.style.setProperty('--my', (y * 100) + '%');
      c.style.setProperty('--ry', ((x - .5) * 6) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 6) + 'deg');
    });
    c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
})();
