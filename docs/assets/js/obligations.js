/* Marché obligataire : les lignes du Bulletin Officiel de la Cote (BRVM), dans l'ordre exact du bulletin, page par page. */
(function () {
  'use strict';
  var root = document.querySelector('[data-bonds]');
  if (!root) return;
  var cfg = window.BRVMEXA || {};
  var base = (cfg.dataUrl || '/data').replace(/\/$/, '');
  var PER_PAGE = 30;

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var num = function (s) { var v = parseFloat(String(s || '').replace(/\s/g, '').replace(',', '.')); return isNaN(v) ? null : v; };
  var PER = { A: 'Annuel', S: 'Semestriel', T: 'Trimestriel' };
  var AMORT = { IF: 'In fine : tout le capital est remboursé à l’échéance', AC: 'Amortissement constant : une part égale du capital chaque année', AD: 'Amortissement dégressif', ACD: 'Amortissement constant différé : remboursements égaux après une période de grâce' };
  var MOIS = { 'janv.': 'janv.', 'févr.': 'févr.', mars: 'mars', 'avr.': 'avr.', mai: 'mai', juin: 'juin', 'juil.': 'juil.', 'août': 'août', 'sept.': 'sept.', 'oct.': 'oct.', 'nov.': 'nov.', 'déc.': 'déc.' };
  var ech = function (s) { var m = /^(\d{1,2})-([^-]+)-(\d{2})$/.exec(s || ''); return m ? m[1] + ' ' + (MOIS[m[2]] || m[2]) + ' 20' + m[3] : esc(s); };
  var dash = '<span class="bd-nil">—</span>';

  var data, flat = [], state = { page: 1, q: '', traded: false };

  function build() {
    flat = [];
    data.cats.forEach(function (c, ci) {
      flat.push({ t: 'cat', c: c, ci: ci });
      c.subs.forEach(function (s) {
        if (s.name) flat.push({ t: 'sub', c: c, s: s, ci: ci });
        if (!s.rows.length) flat.push({ t: 'empty', c: c, s: s, ci: ci });
        s.rows.forEach(function (r) { flat.push({ t: 'row', c: c, s: s, r: r, ci: ci }); });
        flat.push({ t: 'tot', c: c, s: s, ci: ci });
      });
      flat.push({ t: 'ctot', c: c, ci: ci });
    });
  }

  function visible() {
    var q = norm(state.q).trim();
    if (!q && !state.traded) return flat;
    var keep = flat.filter(function (it) {
      if (it.t !== 'row') return false;
      if (state.traded && !num(it.r.volume)) return false;
      return !q || norm(it.r.symbole + ' ' + it.r.titre).indexOf(q) >= 0;
    });
    // On remet les en-têtes de catégorie et de rubrique devant les lignes trouvées
    var out = [], lc = null, ls = null;
    keep.forEach(function (it) {
      if (it.c !== lc) { out.push({ t: 'cat', c: it.c, ci: it.ci }); lc = it.c; ls = null; }
      if (it.s !== ls && it.s.name) { out.push({ t: 'sub', c: it.c, s: it.s, ci: it.ci }); }
      ls = it.s;
      out.push(it);
    });
    return out;
  }

  // Pages : 30 lignes d'obligations au plus ; chaque page rappelle sa catégorie et sa rubrique
  function paginate(items) {
    var pages = [], cur = [], rows = 0, lastCat = null, lastSub = null;
    items.forEach(function (it) {
      if (it.t === 'row' && rows >= PER_PAGE) {
        pages.push(cur); cur = []; rows = 0;
        cur.push({ t: 'cat', c: lastCat.c, ci: lastCat.ci, cont: true });
        if (lastSub && lastSub.s.name) cur.push({ t: 'sub', c: lastSub.c, s: lastSub.s, cont: true });
      }
      if (it.t === 'cat') lastCat = it;
      if (it.t === 'sub') lastSub = it;
      if (it.t === 'cat') lastSub = null;
      if (it.t === 'row' || it.t === 'empty') { if (it.s && (!lastSub || lastSub.s !== it.s)) lastSub = { t: 'sub', c: it.c, s: it.s }; rows++; }
      cur.push(it);
    });
    if (cur.length) pages.push(cur);
    return pages;
  }

  function rowHtml(r) {
    var prec = num(r.prec), jour = r.jour === 'NC' ? null : num(r.jour);
    var cls = '', jourTxt;
    if (r.jour === 'NC') jourTxt = '<span class="bd-nc" title="Non coté : aucune transaction ce jour">NC</span>';
    else if (jour != null) {
      cls = prec != null ? (jour > prec ? 'up' : jour < prec ? 'down' : 'flat') : 'flat';
      jourTxt = '<b class="bd-' + cls + '">' + esc(r.jour) + '</b>';
    } else jourTxt = dash;
    var traded = !!num(r.volume);
    return '<tr class="bd-row' + (traded ? ' is-traded' : '') + '">' +
      '<td class="bd-sym"><span class="bd-code">' + esc(r.symbole) + '</span>' + (traded ? '<i class="bd-dot" title="Échangée ce jour"></i>' : '') + '</td>' +
      '<td class="bd-title">' + esc(r.titre) + '</td>' +
      '<td class="r num">' + (esc(r.nominale) || dash) + '</td>' +
      '<td class="r num">' + (esc(r.prec) || dash) + '</td>' +
      '<td class="r num">' + jourTxt + '</td>' +
      '<td class="r num">' + (esc(r.ref) || dash) + '</td>' +
      '<td class="r num">' + (r.volume ? '<b>' + esc(r.volume) + '</b>' : dash) + '</td>' +
      '<td class="r num">' + (r.valeur ? '<b>' + esc(r.valeur) + '</b>' : dash) + '</td>' +
      '<td class="r num">' + (esc(r.couru) || dash) + '</td>' +
      '<td class="c"><span class="bd-per bd-per-' + esc(r.periode) + '" title="' + esc(PER[r.periode] || '') + '">' + esc(r.periode) + '</span></td>' +
      '<td class="r num bd-net">' + (esc(r.net) || dash) + '</td>' +
      '<td class="r bd-ech">' + ech(r.echeance) + '</td>' +
      '<td class="c"><span class="bd-am" title="' + esc(AMORT[r.amort] || r.amort) + '">' + esc(r.amort) + '</span></td></tr>';
  }

  function itemHtml(it) {
    if (it.t === 'cat') return '<tr class="bd-cat bd-c' + it.ci + '"><td colspan="13"><span class="bd-cat-n">' + esc(it.c.name.split('.')[0]) + '</span>' + esc(it.c.name.replace(/^\d+\.\s*/, '')) + (it.cont ? ' <em>(suite)</em>' : '') + '</td></tr>';
    if (it.t === 'sub') return '<tr class="bd-sub"><td colspan="13">' + esc(it.s.name) + (it.cont ? ' <em>(suite)</em>' : '') + '</td></tr>';
    if (it.t === 'empty') return '<tr class="bd-empty"><td colspan="13">Aucune ligne cotée dans cette rubrique</td></tr>';
    if (it.t === 'row') return rowHtml(it.r);
    if (it.t === 'tot') return '<tr class="bd-tot"><td colspan="6">Total' + (it.s.name ? ' · ' + esc(it.s.name.toLowerCase().replace(/^./, function (c) { return c.toUpperCase(); })) : '') + '</td><td class="r num">' + (esc(it.s.total.volume) || dash) + '</td><td class="r num">' + (esc(it.s.total.valeur) || dash) + '</td><td colspan="5"></td></tr>';
    if (it.t === 'ctot') return '<tr class="bd-ctot"><td colspan="6">Total · ' + esc(it.c.name.replace(/^\d+\.\s*/, '').toLowerCase().replace(/^./, function (c) { return c.toUpperCase(); })) + '</td><td class="r num">' + (esc(it.c.total.volume) || dash) + '</td><td class="r num">' + (esc(it.c.total.valeur) || dash) + '</td><td colspan="5"></td></tr>';
    return '';
  }

  function pagerHtml(n) {
    if (n <= 1) return '';
    var p = state.page, b = [];
    var btn = function (i, label, extra) { return '<button type="button" class="bd-pg' + (i === p ? ' is-on' : '') + (extra || '') + '" data-pg="' + i + '"' + (i === p ? ' aria-current="page"' : '') + '>' + label + '</button>'; };
    b.push('<button type="button" class="bd-pg bd-nav" data-pg="' + (p - 1) + '"' + (p <= 1 ? ' disabled' : '') + '>← Précédente</button>');
    for (var i = 1; i <= n; i++) {
      if (i === 1 || i === n || Math.abs(i - p) <= 1) b.push(btn(i, String(i)));
      else if (b[b.length - 1].indexOf('bd-gap') < 0) b.push('<span class="bd-gap">…</span>');
    }
    b.push('<button type="button" class="bd-pg bd-nav" data-pg="' + (p + 1) + '"' + (p >= n ? ' disabled' : '') + '>Suivante →</button>');
    return b.join('');
  }

  function draw(scroll) {
    var items = visible(), pages = paginate(items), n = pages.length || 1;
    if (state.page > n) state.page = n;
    if (state.page < 1) state.page = 1;
    var page = pages[state.page - 1] || [];
    var body = root.querySelector('[data-bd-body]');
    body.innerHTML = page.length ? page.map(itemHtml).join('') : '<tr class="bd-empty"><td colspan="13">Aucune obligation ne correspond à votre recherche.</td></tr>';
    var rowsAll = items.filter(function (it) { return it.t === 'row'; }).length;
    var before = 0;
    for (var k = 0; k < state.page - 1; k++) before += pages[k].filter(function (it) { return it.t === 'row'; }).length;
    var onPage = page.filter(function (it) { return it.t === 'row'; }).length;
    var info = rowsAll ? 'Lignes ' + (onPage ? before + 1 : before) + ' à ' + (before + onPage) + ' sur ' + rowsAll + ' · page ' + state.page + ' sur ' + n : '0 ligne';
    root.querySelectorAll('[data-bd-info]').forEach(function (el) { el.textContent = info; });
    root.querySelectorAll('[data-bd-pager]').forEach(function (el) { el.innerHTML = pagerHtml(n); });
    // Catégorie affichée : pastille active
    var curCat = page.length ? page[0].ci : -1;
    root.querySelectorAll('[data-bd-cat]').forEach(function (el) { el.classList.toggle('is-on', Number(el.getAttribute('data-bd-cat')) === curCat); });
    try { history.replaceState(null, '', state.page > 1 ? '#page-' + state.page : location.pathname); } catch (e) { /* sans importance */ }
    if (scroll) { var top = root.querySelector('.bd-toolbar'); if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  function chips() {
    var wrap = root.querySelector('[data-bd-cats]');
    wrap.innerHTML = data.cats.map(function (c, i) {
      var n = c.subs.reduce(function (a, s) { return a + s.rows.length; }, 0);
      return '<button type="button" class="bd-chip bd-c' + i + '" data-bd-cat="' + i + '"' + (n ? '' : ' disabled') + '><span class="bd-chip-n">' + (i + 1) + '</span>' + esc(c.short) + ' <em>' + n + '</em></button>';
    }).join('');
  }

  function stats() {
    var m = data.marche, el = root.querySelector('[data-bd-kpis]');
    var tone = function (v) { return /^-/.test(v) ? 'down' : 'up'; };
    var cap = num(m.capitalisation);
    var bn = cap ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(cap / 1e9).replace(/[\u202f\u00a0]/g, ' ') : m.capitalisation;
    var vM = num(m.valeur) ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(num(m.valeur) / 1e6).replace(/[\u202f\u00a0]/g, ' ') : m.valeur;
    el.innerHTML =
      '<div class="bd-kpi"><span>Capitalisation obligataire</span><b>' + bn + ' <small>milliards FCFA</small></b><em class="' + tone(m.capVar) + '">' + esc(m.capVar) + ' sur la séance</em></div>' +
      '<div class="bd-kpi"><span>Valeur échangée</span><b>' + vM + ' <small>millions FCFA</small></b><em class="' + tone(m.valeurVar) + '">' + esc(m.valeurVar) + ' sur la séance</em></div>' +
      '<div class="bd-kpi"><span>Titres échangés</span><b>' + esc(m.volume) + '</b><em class="' + tone(m.volumeVar) + '">' + esc(m.volumeVar) + ' sur la séance</em></div>' +
      '<div class="bd-kpi"><span>Lignes transigées</span><b>' + m.transiges + ' <small>sur ' + m.lignes + '</small></b><em class="flat">' + m.hausse + ' en hausse · ' + m.baisse + ' en baisse · ' + m.inchanges + ' inchangées</em></div>';
    document.querySelectorAll('[data-bd-date]').forEach(function (e) { e.textContent = 'Bulletin officiel n° ' + data.numero + ' · ' + data.dateLabel; });
  }

  function bind() {
    root.addEventListener('click', function (e) {
      var pg = e.target.closest('[data-pg]');
      if (pg && !pg.disabled) { state.page = Number(pg.getAttribute('data-pg')); draw(true); return; }
      var ch = e.target.closest('[data-bd-cat]');
      if (ch && !ch.disabled) {
        state.q = ''; state.traded = false;
        var s = root.querySelector('[data-bd-q]'); if (s) s.value = '';
        var t = root.querySelector('[data-bd-traded]'); if (t) t.checked = false;
        var ci = Number(ch.getAttribute('data-bd-cat')), pages = paginate(flat);
        for (var i = 0; i < pages.length; i++) if (pages[i].some(function (it) { return it.t === 'cat' && it.ci === ci && !it.cont; })) { state.page = i + 1; break; }
        draw(true);
      }
    });
    var q = root.querySelector('[data-bd-q]'), timer;
    if (q) q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { state.q = q.value; state.page = 1; draw(false); }, 150); });
    var tr = root.querySelector('[data-bd-traded]');
    if (tr) tr.addEventListener('change', function () { state.traded = tr.checked; state.page = 1; draw(false); });
  }

  fetch(base + '/obligations.json?t=' + Math.floor(Date.now() / 3600000)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    data = d; build(); chips(); stats(); bind();
    var m = /^#page-(\d+)$/.exec(location.hash || ''); if (m) state.page = Number(m[1]);
    draw(false);
  }).catch(function () {
    var body = root.querySelector('[data-bd-body]');
    if (body) body.innerHTML = '<tr class="bd-empty"><td colspan="13">Les obligations sont momentanément indisponibles. Réessayez dans un instant.</td></tr>';
  });
})();
