/* BRVMexa — graphique d'analyse technique d'une action (bibliothèque Lightweight Charts™ de TradingView, licence Apache 2.0).
   Périodes, aire / ligne / chandeliers, moyennes mobiles, Bollinger, volume, RSI, MACD, supports et résistances,
   comparaison, échelle logarithmique, tracés, plein écran et capture d'image. */
(function () {
  'use strict';
  var LW = window.LightweightCharts;

  var C = {
    bg: '#0D1422', grid: 'rgba(163,174,194,.07)', text: '#A3AEC2', border: '#1F2A3D',
    up: '#16C47F', down: '#F0526B', flat: '#6B768A', gold: '#F2B33D', blue: '#4C9BFF', violet: '#B07CFF', cyan: '#2EC5CE', white: '#F3F6FB'
  };

  // ───────── Calculs ─────────
  function sma(vals, n) {
    var out = [], s = 0;
    for (var i = 0; i < vals.length; i++) {
      s += vals[i];
      if (i >= n) s -= vals[i - n];
      out.push(i >= n - 1 ? s / n : null);
    }
    return out;
  }
  function ema(vals, n) {
    var k = 2 / (n + 1), out = [], prev = null;
    for (var i = 0; i < vals.length; i++) {
      if (vals[i] == null) { out.push(null); continue; }
      prev = prev == null ? vals[i] : vals[i] * k + prev * (1 - k);
      out.push(i >= n - 1 ? prev : null);
    }
    return out;
  }
  function stdev(vals, n, means) {
    return vals.map(function (_, i) {
      if (means[i] == null) return null;
      var s = 0;
      for (var j = i - n + 1; j <= i; j++) s += Math.pow(vals[j] - means[i], 2);
      return Math.sqrt(s / n);
    });
  }
  function rsi(vals, n) {
    var out = [null], g = 0, l = 0;
    for (var i = 1; i < vals.length; i++) {
      var ch = vals[i] - vals[i - 1], up = Math.max(ch, 0), dn = Math.max(-ch, 0);
      if (i <= n) { g += up / n; l += dn / n; out.push(i === n ? (l === 0 ? 100 : 100 - 100 / (1 + g / l)) : null); continue; }
      g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n;
      out.push(l === 0 ? 100 : 100 - 100 / (1 + g / l));
    }
    return out;
  }
  function macd(vals) {
    var e12 = ema(vals, 12), e26 = ema(vals, 26);
    var line = vals.map(function (_, i) { return e12[i] != null && e26[i] != null ? e12[i] - e26[i] : null; });
    var start = line.findIndex(function (v) { return v != null; });
    var sig = ema(line.slice(start), 9);
    var signal = line.map(function (_, i) { return i < start ? null : sig[i - start]; });
    return { line: line, signal: signal, hist: line.map(function (v, i) { return v != null && signal[i] != null ? v - signal[i] : null; }) };
  }
  /** Supports et résistances : sommets et creux locaux regroupés par zones de prix */
  function levels(pts, look) {
    var piv = [], w = 8;
    var from = Math.max(w, pts.length - look);
    for (var i = from; i < pts.length - w; i++) {
      var c = pts[i].c, hi = true, lo = true;
      for (var j = i - w; j <= i + w; j++) { if (pts[j].c > c) hi = false; if (pts[j].c < c) lo = false; }
      if (hi || lo) piv.push(c);
    }
    piv.sort(function (a, b) { return a - b; });
    var zones = [];
    piv.forEach(function (p) {
      var z = zones[zones.length - 1];
      if (z && p <= z.avg * 1.03) { z.sum += p; z.n++; z.avg = z.sum / z.n; } else zones.push({ sum: p, n: 1, avg: p });
    });
    var last = pts[pts.length - 1].c;
    var sup = zones.filter(function (z) { return z.avg < last * 0.995; }).sort(function (a, b) { return b.avg - a.avg || b.n - a.n; });
    var res = zones.filter(function (z) { return z.avg > last * 1.005; }).sort(function (a, b) { return a.avg - b.avg || b.n - a.n; });
    return { supports: sup.slice(0, 2).map(function (z) { return { p: z.avg, n: z.n }; }), resistances: res.slice(0, 2).map(function (z) { return { p: z.avg, n: z.n }; }) };
  }
  /** Écarte les cours aberrants d'un seul jour (erreur de saisie dans l'historique) */
  function clean(hist) {
    var h = hist.filter(function (p) { return p && p.c > 0 && /^\d{4}-\d{2}-\d{2}$/.test(p.d); });
    return h.filter(function (p, i) {
      if (i === 0 || i === h.length - 1) return true;
      var a = h[i - 1].c, b = h[i + 1].c;
      return !(Math.abs(p.c / a - 1) > 0.4 && Math.abs(p.c / b - 1) > 0.4 && Math.abs(a / b - 1) < 0.1);
    });
  }

  /** Profil de volume (comme le « Visible Range Volume Profile » de TradingView).
   *  Sur les séances i0 → i1 : la plage de prix [plus bas, plus haut] est découpée en `rows` rangées égales.
   *  Le volume de chaque séance est réparti sur les rangées couvertes par sa bougie (du plus bas au plus haut),
   *  au prorata du chevauchement ; une séance sans amplitude va entièrement dans la rangée de sa clôture.
   *  Volume acheteur (vert) = séances qui clôturent au-dessus de l'ouverture (à défaut, de la clôture précédente),
   *  volume vendeur (rouge) = les autres. POC (Point of Control) = rangée au plus fort volume. Zone de valeur (VA) :
   *  on part du POC et on ajoute à chaque pas la rangée voisine (au-dessus ou en dessous) la plus chargée, jusqu'à
   *  réunir `va` (70 %) du volume ; VAH / VAL = bornes haute et basse de cette zone. */
  function vprofile(pts, i0, i1, rows, va) {
    rows = rows || 24; va = va || 0.7;
    i0 = Math.max(0, i0); i1 = Math.min(pts.length - 1, i1);
    if (i1 < i0) return null;
    var bars = [], lo = Infinity, hi = -Infinity;
    for (var i = i0; i <= i1; i++) {
      var p = pts[i], o = p.o > 0 ? p.o : p.c;
      var bh = Math.max(o, p.c, p.h > 0 ? p.h : 0), bl = Math.min(o, p.c, p.l > 0 ? p.l : Infinity);
      lo = Math.min(lo, bl); hi = Math.max(hi, bh);
      var prev = i > 0 ? pts[i - 1].c : p.c;
      var up = p.o > 0 && p.c !== p.o ? p.c > p.o : p.c >= prev;
      if (p.v > 0) bars.push([bl, bh, p.c, p.v, up]);
    }
    if (!isFinite(lo) || !bars.length) return null;
    if (hi - lo < 1e-9) { hi = lo * 1.005; lo = lo * 0.995; }
    var step = (hi - lo) / rows, U = new Array(rows).fill(0), D = new Array(rows).fill(0);
    var rowOf = function (x) { return Math.max(0, Math.min(rows - 1, Math.floor((x - lo) / step))); };
    bars.forEach(function (b) {
      var arr = b[4] ? U : D, span = b[1] - b[0];
      if (span < step * 1e-6) { arr[rowOf(b[2])] += b[3]; return; }
      for (var r = rowOf(b[0]), r1 = rowOf(b[1]); r <= r1; r++) {
        var ov = Math.min(b[1], lo + (r + 1) * step) - Math.max(b[0], lo + r * step);
        if (ov > 0) arr[r] += b[3] * ov / span;
      }
    });
    var T = U.map(function (u, r) { return u + D[r]; }), total = T.reduce(function (a, b) { return a + b; }, 0);
    if (!(total > 0)) return null;
    var poc = 0, mid = (rows - 1) / 2;
    T.forEach(function (v, r) { if (v > T[poc] || (v === T[poc] && Math.abs(r - mid) < Math.abs(poc - mid))) poc = r; });
    var a = poc, b = poc, sum = T[poc], target = total * va;
    while (sum < target && (a > 0 || b < rows - 1)) {
      var vUp = b < rows - 1 ? T[b + 1] : -1, vDn = a > 0 ? T[a - 1] : -1;
      if (vUp >= vDn) { b++; sum += T[b]; } else { a--; sum += T[a]; }
    }
    return {
      lo: lo, hi: hi, step: step, rows: rows, up: U, down: D, tot: T, total: total, max: Math.max.apply(null, T),
      upTot: U.reduce(function (x, y) { return x + y; }, 0), downTot: D.reduce(function (x, y) { return x + y; }, 0),
      poc: poc, pocPrice: lo + (poc + 0.5) * step, vaLo: a, vaHi: b, val: lo + a * step, vah: lo + (b + 1) * step, va: va, sessions: i1 - i0 + 1
    };
  }
  function compute(hist) {
    var pts = clean(hist);
    var c = pts.map(function (p) { return p.c; });
    var m20 = sma(c, 20), sd = stdev(c, 20, m20);
    return {
      pts: pts, closes: c,
      ma20: m20, ma50: sma(c, 50), ma200: sma(c, 200),
      bbU: m20.map(function (m, i) { return m == null ? null : m + 2 * sd[i]; }),
      bbL: m20.map(function (m, i) { return m == null ? null : m - 2 * sd[i]; }),
      rsi: rsi(c, 14), macd: macd(c),
      levels: pts.length > 40 ? levels(pts, 250) : { supports: [], resistances: [] }
    };
  }

  // ───────── Mise en forme ─────────
  var nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var tidy = function (s) { return s.replace(/[  ]/g, ' '); };
  var price = function (v) { return v == null ? '—' : tidy((v >= 100 ? nf0 : nf2).format(v)); };
  var pct = function (v) { return v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + tidy(nf2.format(v)) + ' %'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dateFr = function (d) { var p = String(d).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  var shift = function (d, days) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + days); return t.toISOString().slice(0, 10); };

  var ICON = {
    cross: '<path d="M12 3v18M3 12h18"/>',
    trend: '<path d="M4 19 20 5"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/>',
    hline: '<path d="M3 12h18"/><path d="M7 8h2M15 8h2" opacity=".5"/>',
    erase: '<path d="m7 21 10-10M4 15l6 6h10M14 4l6 6-9 9-6-6z"/>',
    log: '<path d="M4 20c4-1 7-6 9-11s4-5 7-5"/><path d="M4 4v16h16"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    shot: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1"/><circle cx="4" cy="6" r="1.6"/><circle cx="20" cy="18" r="1.6"/>',
    long: '<path d="M4 4v16h16"/><rect x="8" y="5" width="10" height="7" fill="currentColor" opacity=".35" stroke="none"/><rect x="8" y="12" width="10" height="5" fill="currentColor" opacity=".15" stroke="none"/><path d="M8 12h10"/><path d="m11 8 2-2 2 2"/>',
    short: '<path d="M4 4v16h16"/><rect x="8" y="12" width="10" height="7" fill="currentColor" opacity=".35" stroke="none"/><rect x="8" y="7" width="10" height="5" fill="currentColor" opacity=".15" stroke="none"/><path d="M8 12h10"/><path d="m11 16 2 2 2-2"/>',
    fib: '<path d="M3 5h18M3 9.5h18M3 13h18M3 16.5h18M3 20h18" /><path d="M5 20 19 5" opacity=".6"/>',
    measure: '<path d="M4 20 20 4"/><path d="M7 17l-2-2M10 14l-1.5-1.5M13 11l-2-2M16 8l-1.5-1.5"/>',
    brush: '<path d="M14 4l6 6-8.5 8.5a3 3 0 0 1-4.2 0l-1.8-1.8a3 3 0 0 1 0-4.2z"/><path d="M3 21c2.5 0 3.5-1 4-3"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    label: '<path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1.5"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="16" cy="10" r="1.3" fill="currentColor"/><path d="M12 21c-1.5 0-2-1-2-2s1-2 2.5-2H15a3 3 0 0 0 3-3"/>',
    zin: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8M10.5 7.5v6M7.5 10.5h6"/>',
    zout: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8M7.5 10.5h6"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M8 12h8"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 4h4v8a2 2 0 0 0 4 0V4h4"/><path d="M6 8h4M14 8h4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    spark: '<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'
  };
  var icon = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; };

  var TOOLS = [
    ['cross', 'Réticule', 'cross'], ['trend', 'Ligne de tendance', 'trend'], ['hline', 'Ligne horizontale', 'hline'], ['rect', 'Rectangle', 'rect'], '|',
    ['long', 'Position longue (achat)', 'long'], ['fib', 'Retracement de Fibonacci', 'fib'], ['measure', 'Mesure (prix et durée)', 'measure'], '|',
    ['brush', 'Pinceau', 'brush'], ['text', 'Texte', 'text'], ['label', 'Étiquette de prix', 'label']
  ];
  var HINTS = {
    trend: 'Ligne de tendance : cliquez-glissez, ou cliquez sur deux points.', hline: 'Ligne horizontale : cliquez sur le niveau de prix.',
    rect: 'Rectangle : cliquez-glissez pour tracer la zone.', long: 'Position longue : cliquez sur le prix d’achat. Une boîte s’ouvre pour régler le capital, l’objectif et le stop.',
    short: 'Position courte : cliquez sur le prix de vente, puis déplacez l’objectif et le stop.', fib: 'Fibonacci : tracez du plus bas au plus haut (ou l’inverse).',
    measure: 'Mesure : cliquez-glissez pour mesurer la variation et la durée.', brush: 'Pinceau : dessinez librement en maintenant le clic.',
    text: 'Texte : cliquez à l’endroit voulu, écrivez puis appuyez sur Entrée.', label: 'Étiquette de prix : cliquez sur un point du graphique.'
  };
  var PERIODS = [['1M', 31], ['3M', 92], ['6M', 183], ['1A', 365], ['3A', 1096], ['5A', 1827], ['Max', 0]];
  var IND = [
    // Par défaut, seul le volume est affiché ; le visiteur ajoute les autres indicateurs depuis le menu « Indicateurs »
    // et les retire avec la petite croix (comme sur Sikafinance).
    ['vol', 'Volume', true], ['vp', 'Profil de volume (plage visible)', false], ['ma20', 'MM 20', false], ['ma50', 'MM 50', false], ['ma200', 'MM 200', false],
    ['bb', 'Bollinger', false], ['sr', 'Supports / résistances', false], ['hl', 'Plus haut / bas 52 sem.', false],
    ['rsi', 'RSI 14', false], ['macd', 'MACD', false]
  ];

  function mount(root, opts) {
    if (!LW) { root.innerHTML = '<p class="fx-tip">Le graphique ne peut pas s’afficher sur ce navigateur.</p>'; return null; }
    var data = compute(opts.history);
    var pts = data.pts;
    if (pts.length < 10) { root.innerHTML = '<p class="fx-tip">Historique de cours insuffisant pour afficher le graphique.</p>'; return null; }
    var on = {}; IND.forEach(function (x) { on[x[0]] = x[2]; });
    var type = 'area', period = '1A', tool = 'cross', logScale = false, compareSym = '';
    var mobile = window.matchMedia('(max-width: 760px)').matches;

    root.innerHTML =
      '<div class="cx">' +
      '<div class="cx-top"><div><strong>' + esc(opts.name) + '</strong><span>' + esc(opts.sym) + ' · Analyse technique</span></div>' +
        '<button type="button" class="cx-ai" data-act="ai">' + icon('spark') + '<span>Analyser l’action</span></button></div>' +
      '<div class="cx-bar">' +
        '<div class="cx-seg" role="group" aria-label="Période">' + PERIODS.map(function (p) { return '<button type="button" data-period="' + p[0] + '">' + p[0] + '</button>'; }).join('') + '</div>' +
        '<div class="cx-seg" role="group" aria-label="Type de graphique">' +
          '<button type="button" data-type="area" title="Aire">Aire</button><button type="button" data-type="line" title="Ligne">Ligne</button><button type="button" data-type="candle" title="Chandeliers japonais : ouverture, plus haut, plus bas, clôture">Bougies</button><button type="button" data-type="ha" title="Heikin Ashi : chandeliers lissés qui font ressortir la tendance">Heikin Ashi</button></div>' +
        '<details class="cx-menu"><summary>Indicateurs</summary><div class="cx-pop">' +
          IND.map(function (x) { return '<label><input type="checkbox" data-ind="' + x[0] + '"' + (x[2] ? ' checked' : '') + '> ' + esc(x[1]) + '</label>'; }).join('') + '</div></details>' +
        '<label class="cx-cmp"><span class="screen-reader-text">Comparer avec</span><select data-compare><option value="">Comparer…</option>' +
          (opts.symbols || []).filter(function (s) { return s.sym !== opts.sym; }).map(function (s) { return '<option value="' + esc(s.sym) + '">' + esc(s.sym + ' · ' + s.name) + '</option>'; }).join('') + '</select></label>' +
        '<div class="cx-seg cx-tools" role="group" aria-label="Affichage">' +
          '<button type="button" data-act="log" title="Échelle logarithmique">' + icon('log') + '</button>' +
          '<button type="button" data-act="full" title="Plein écran">' + icon('full') + '</button>' +
          '<button type="button" data-act="shot" title="Enregistrer l’image">' + icon('shot') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="cx-legend" data-legend></div>' +
      '<div class="cx-body">' +
        '<div class="cx-side" role="toolbar" aria-label="Outils de dessin">' +
          TOOLS.map(function (t) { return t === '|' ? '<span class="cx-sep"></span>' : '<button type="button" data-tool="' + t[0] + '" title="' + esc(t[1]) + '" aria-label="' + esc(t[1]) + '">' + icon(t[2]) + '</button>'; }).join('') +
          '<span class="cx-sep"></span>' +
          '<div class="cx-palwrap"><button type="button" data-act="palette" title="Couleur et épaisseur" aria-label="Couleur et épaisseur" aria-expanded="false"><span class="cx-swatch" data-swatch></span></button></div>' +
          '<button type="button" data-act="magnet" class="is-on" title="Aimant : accroche les tracés au cours exact des séances" aria-label="Aimant" aria-pressed="true">' + icon('magnet') + '</button>' +
          '<button type="button" data-act="zin" title="Zoomer" aria-label="Zoomer">' + icon('zin') + '</button>' +
          '<button type="button" data-act="zout" title="Dézoomer" aria-label="Dézoomer">' + icon('zout') + '</button>' +
          '<button type="button" data-act="fit" title="Tout afficher" aria-label="Tout afficher">' + icon('fit') + '</button>' +
          '<span class="cx-sep"></span>' +
          '<button type="button" data-act="undo" title="Annuler (Ctrl+Z)" aria-label="Annuler">' + icon('undo') + '</button>' +
          '<button type="button" data-act="hide" title="Masquer / afficher les tracés" aria-label="Masquer les tracés">' + icon('eye') + '</button>' +
          '<button type="button" data-act="del" title="Supprimer le tracé sélectionné (Suppr) ; tout effacer si aucun n’est sélectionné" aria-label="Supprimer">' + icon('trash') + '</button>' +
        '</div>' +
        '<div class="cx-panes">' +
          '<div class="cx-hint" data-hint hidden></div>' +
          '<div class="cx-main" data-main></div>' +
          '<div class="cx-sub" data-rsi><span class="cx-sub-lbl"><button type="button" class="cx-x" data-close="rsi" title="Retirer le RSI" aria-label="Retirer le RSI"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>RSI 14 <b data-rsi-v></b></span></div>' +
          '<div class="cx-sub" data-macd><span class="cx-sub-lbl"><button type="button" class="cx-x" data-close="macd" title="Retirer le MACD" aria-label="Retirer le MACD"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>MACD 12 · 26 · 9 <b data-macd-v></b></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="cx-pal" data-pal hidden role="dialog" aria-label="Couleur et épaisseur"><p>Couleur</p><div class="cx-colors">' +
        (window.BxDraw ? window.BxDraw.COLORS : []).map(function (c) { return '<button type="button" data-color="' + c[0] + '" style="background:' + c[0] + '" title="' + esc(c[1]) + '" aria-label="' + esc(c[1]) + '"></button>'; }).join('') +
        '<label class="cx-custom" title="Autre couleur"><input type="color" data-custom value="#16C47F" aria-label="Autre couleur"><span>+</span></label>' +
      '</div><p>Épaisseur</p><div class="cx-widths">' + [1, 2, 3, 4].map(function (w) { return '<button type="button" data-width="' + w + '" aria-label="Épaisseur ' + w + '"><i style="height:' + w + 'px"></i></button>'; }).join('') + '</div>'  + '</div>' +
      '<div class="cx-foot"><span data-stats></span><span>Cours ajustés des fractionnements · Graphique : <a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView Lightweight Charts™</a></span></div>' +
      '</div>';

    var $ = function (s) { return root.querySelector(s); };
    var mainEl = $('[data-main]'), rsiEl = $('[data-rsi]'), macdEl = $('[data-macd]');
    // Couleurs du graphique selon le thème du site (sombre par défaut, clair au choix du visiteur)
    var isLight = function () { return document.documentElement.getAttribute('data-theme') === 'light'; };
    var TH = function () {
      return isLight()
        ? { bg: '#FFFFFF', grid: 'rgba(30,35,41,.06)', text: '#707A8A', border: '#E6EAF0', cross: 'rgba(30,35,41,.35)', label: '#1E2329' }
        : { bg: C.bg, grid: C.grid, text: C.text, border: C.border, cross: 'rgba(243,246,251,.35)', label: '#182133' };
    };
    var themeOpts = function () {
      var t = TH();
      return {
        layout: { background: { type: 'solid', color: t.bg }, textColor: t.text },
        grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
        rightPriceScale: { borderColor: t.border }, timeScale: { borderColor: t.border },
        crosshair: { vertLine: { color: t.cross, labelBackgroundColor: t.label }, horzLine: { color: t.cross, labelBackgroundColor: t.label } }
      };
    };
    var th0 = TH();
    var base = {
      autoSize: true,
      layout: { background: { type: 'solid', color: th0.bg }, textColor: th0.text, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 11, attributionLogo: false },
      grid: { vertLines: { color: th0.grid }, horzLines: { color: th0.grid } },
      rightPriceScale: { borderColor: th0.border },
      timeScale: { borderColor: th0.border, rightOffset: 4, minBarSpacing: 0.5 },
      crosshair: { mode: 0, vertLine: { color: th0.cross, labelBackgroundColor: th0.label }, horzLine: { color: th0.cross, labelBackgroundColor: th0.label } },
      localization: { locale: 'fr-FR', priceFormatter: price, dateFormat: 'dd/MM/yyyy' },
      handleScale: { axisPressedMouseMove: true }, handleScroll: { vertTouchDrag: false }
    };
    var chart = LW.createChart(mainEl, base);
    var sub = function (el) {
      var c = LW.createChart(el, Object.assign({}, base, {
        layout: Object.assign({}, base.layout, { attributionLogo: false }),
        timeScale: { visible: false, borderColor: C.border }, rightPriceScale: { borderColor: C.border, scaleMargins: { top: 0.12, bottom: 0.08 } }
      }));
      c.addLineSeries({ lastValueVisible: false, priceLineVisible: false }).setData(pts.map(function (p) { return { time: p.d }; }));
      return c;
    };
    var rsiChart = sub(rsiEl), macdChart = sub(macdEl);

    var T = function (i) { return pts[i].d; };
    var line = function (arr, src) { var out = []; arr.forEach(function (v, i) { if (v != null) out.push({ time: (src || pts)[i].d, value: v }); }); return out; };

    // Séries principales
    var S = {};
    S.area = chart.addAreaSeries({ lineColor: C.up, topColor: 'rgba(22,196,127,.32)', bottomColor: 'rgba(22,196,127,0)', lineWidth: 2, priceLineColor: C.up, lastValueVisible: true });
    S.line = chart.addLineSeries({ color: C.up, lineWidth: 2, visible: false });
    // Chandeliers japonais (comme sur TradingView) : le corps va de l'ouverture à la clôture (vert si la clôture est
    // au-dessus de l'ouverture, rouge sinon) ; les mèches vont jusqu'au plus haut et au plus bas de la séance.
    // Séance sans échange : pas d'ouverture, on dessine un simple trait gris au cours de référence (aucun corps inventé).
    S.candle = chart.addCandlestickSeries({
      upColor: C.up, downColor: C.down, borderVisible: true, borderUpColor: C.up, borderDownColor: C.down,
      wickVisible: true, wickUpColor: C.up, wickDownColor: C.down, priceLineVisible: true, visible: false
    });
    var closeData = pts.map(function (p) { return { time: p.d, value: p.c }; });
    S.area.setData(closeData); S.line.setData(closeData);
    var bars = pts.map(function (p) {
      var traded = p.o > 0, o = traded ? p.o : p.c;
      var hi = Math.max(o, p.c, p.h > 0 ? p.h : 0), lo = Math.min(o, p.c, p.l > 0 ? p.l : Infinity);
      return { traded: traded, open: o, high: hi, low: lo, close: p.c };
    });
    S.candle.setData(pts.map(function (p, i) {
      var b = bars[i], row = { time: p.d, open: b.open, high: b.high, low: b.low, close: b.close };
      if (!b.traded) { row.color = C.flat; row.borderColor = C.flat; row.wickColor = C.flat; }
      return row;
    }));
    // Heikin Ashi (« barre moyenne ») : chandeliers lissés, calculés à partir des vraies séances.
    //   clôture HA = (O + H + B + C) / 4 ; ouverture HA = moyenne de l'ouverture et de la clôture HA précédentes
    //   (1re séance : (O + C) / 2) ; plus haut HA = max(H, ouv. HA, clôt. HA) ; plus bas HA = min(B, ouv. HA, clôt. HA).
    // Une séance sans échange compte avec O = H = B = C = cours de référence. Bougie verte si clôt. HA ≥ ouv. HA.
    // Le cours affiché sur l'échelle reste le vrai dernier cours (la clôture HA est une moyenne, pas un prix traité).
    var ha = [];
    bars.forEach(function (b, i) {
      var c = (b.open + b.high + b.low + b.close) / 4;
      var o = i ? (ha[i - 1].open + ha[i - 1].close) / 2 : (b.open + b.close) / 2;
      ha.push({ open: o, close: c, high: Math.max(b.high, o, c), low: Math.min(b.low, o, c), traded: b.traded });
    });
    S.ha = chart.addCandlestickSeries({
      upColor: C.up, downColor: C.down, borderVisible: true, borderUpColor: C.up, borderDownColor: C.down,
      wickVisible: true, wickUpColor: C.up, wickDownColor: C.down, lastValueVisible: false, priceLineVisible: false, visible: false
    });
    S.ha.setData(pts.map(function (p, i) { var h = ha[i]; return { time: p.d, open: h.open, high: h.high, low: h.low, close: h.close }; }));
    if (pts.length) S.ha.createPriceLine({ price: pts[pts.length - 1].c, color: pts.length > 1 && pts[pts.length - 1].c < pts[pts.length - 2].c ? C.down : C.up, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
    S.vol = chart.addHistogramSeries({ priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    // Volume : coloré selon la variation du jour (aire, ligne) ou selon la bougie (chandeliers), comme sur TradingView
    var volData = function (candle) {
      return pts.map(function (p, i) {
        var dn = candle === 'ha' ? ha[i].close < ha[i].open : candle ? bars[i].close < bars[i].open : (i && p.c < pts[i - 1].c);
        return { time: p.d, value: p.v || 0, color: dn ? 'rgba(240,82,107,.38)' : 'rgba(22,196,127,.38)' };
      });
    };
    S.vol.setData(volData(false));
    var mk = function (color, width, style) { return chart.addLineSeries({ color: color, lineWidth: width || 1.5, lineStyle: style || 0, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }); };
    S.ma20 = mk(C.cyan); S.ma20.setData(line(data.ma20));
    S.ma50 = mk(C.gold); S.ma50.setData(line(data.ma50));
    S.ma200 = mk(C.violet, 2); S.ma200.setData(line(data.ma200));
    S.bbU = mk('rgba(76,155,255,.75)', 1); S.bbU.setData(line(data.bbU));
    S.bbL = mk('rgba(76,155,255,.75)', 1); S.bbL.setData(line(data.bbL));
    S.bbM = mk('rgba(76,155,255,.45)', 1, 2); S.bbM.setData(line(data.ma20));

    var rsiS = rsiChart.addLineSeries({ color: C.violet, lineWidth: 1.5, lastValueVisible: true, priceLineVisible: false });
    rsiS.setData(line(data.rsi));
    [[70, C.down], [30, C.up]].forEach(function (l) { rsiS.createPriceLine({ price: l[0], color: l[1], lineStyle: 2, lineWidth: 1, axisLabelVisible: true, title: '' }); });
    var mh = macdChart.addHistogramSeries({ lastValueVisible: false, priceLineVisible: false });
    mh.setData(data.macd.hist.map(function (v, i) { return v == null ? null : { time: T(i), value: v, color: v >= 0 ? 'rgba(22,196,127,.6)' : 'rgba(240,82,107,.6)' }; }).filter(Boolean));
    var ml = macdChart.addLineSeries({ color: C.blue, lineWidth: 1.5, lastValueVisible: false, priceLineVisible: false }); ml.setData(line(data.macd.line));
    var msg = macdChart.addLineSeries({ color: C.gold, lineWidth: 1.5, lastValueVisible: false, priceLineVisible: false }); msg.setData(line(data.macd.signal));

    // Synchronisation des trois graphiques
    var syncing = false;
    var charts = [chart, rsiChart, macdChart];
    var onTheme = function () { var o = themeOpts(); charts.forEach(function (c) { try { c.applyOptions(o); } catch (e) {} }); try { drawLevels(); } catch (e) {} if (typeof draw !== 'undefined' && draw) draw.redraw(); };
    window.addEventListener('bx:theme', onTheme);

    // ── Profil de volume (plage visible) : dessiné dans le graphique, recalculé à chaque zoom / défilement ──
    var vpCache = { key: '', prof: null };
    var vpNow = function () {
      var r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return null;
      var i0 = Math.max(0, Math.ceil(r.from)), i1 = Math.min(pts.length - 1, Math.floor(r.to)), key = i0 + ':' + i1;
      if (key !== vpCache.key) {
        vpCache = { key: key, prof: vprofile(pts, i0, i1, 24, 0.7) };
        var el = root.querySelector('[data-vp-v]'), pr = vpCache.prof;
        if (el) el.innerHTML = pr ? 'POC <em>' + price(pr.pocPrice) + '</em><span class="cx-vpx"> · VAH ' + price(pr.vah) + ' · VAL ' + price(pr.val) + '</span>' : '';
      }
      return vpCache.prof;
    };
    var VPPrim = function (key) { this.key = key; };
    VPPrim.prototype.attached = function (prm) { this.series = prm.series; this.req = prm.requestUpdate; };
    VPPrim.prototype.detached = function () {};
    VPPrim.prototype.updateAllViews = function () {};
    VPPrim.prototype.paneViews = function () {
      var self = this;
      return [{ zOrder: function () { return 'bottom'; }, renderer: function () { return { draw: function (target) {
        if (!on.vp || type !== self.key) return;
        var pr = vpNow(); if (!pr) return;
        var ser = self.series, light = isLight();
        target.useBitmapCoordinateSpace(function (sc) {
          var ctx = sc.context, hr = sc.horizontalPixelRatio, vr = sc.verticalPixelRatio, W = sc.bitmapSize.width;
          var maxW = W * 0.3, x0 = 0;
          var Y = function (pv) { var y = ser.priceToCoordinate(pv); return y == null ? null : y * vr; };
          for (var r = 0; r < pr.rows; r++) {
            if (!pr.tot[r]) continue;
            var yTop = Y(pr.lo + (r + 1) * pr.step), yBot = Y(pr.lo + r * pr.step);
            if (yTop == null || yBot == null) continue;
            var h = Math.max(1, Math.abs(yBot - yTop) - Math.max(1, vr)), y = Math.min(yTop, yBot) + Math.max(1, vr) / 2;
            var inVA = r >= pr.vaLo && r <= pr.vaHi, isPoc = r === pr.poc;
            var aU = isPoc ? 0.75 : inVA ? 0.5 : 0.22, aD = isPoc ? 0.7 : inVA ? 0.45 : 0.2;
            var wU = pr.up[r] / pr.max * maxW, wD = pr.down[r] / pr.max * maxW;
            ctx.fillStyle = 'rgba(22,196,127,' + aU + ')'; ctx.fillRect(x0, y, wU, h);
            ctx.fillStyle = 'rgba(240,82,107,' + aD + ')'; ctx.fillRect(x0 + wU, y, wD, h);
          }
          var lbl = function (txt, yy, col) {
            ctx.font = '700 ' + Math.round(10 * vr) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
            var tw = ctx.measureText(txt).width + 8 * hr, xx = maxW + 6 * hr;
            ctx.fillStyle = col; ctx.fillRect(xx, yy - 7 * vr, tw, 14 * vr);
            ctx.fillStyle = light ? '#FFFFFF' : '#0A0F1A'; ctx.fillText(txt, xx + 4 * hr, yy + 0.5 * vr);
          };
          var yP = Y(pr.pocPrice), yH = Y(pr.vah), yL = Y(pr.val);
          ctx.setLineDash([4 * hr, 4 * hr]); ctx.lineWidth = Math.max(1, hr);
          ctx.strokeStyle = light ? 'rgba(71,77,87,.55)' : 'rgba(163,174,194,.55)';
          [yH, yL].forEach(function (yy) { if (yy == null) return; ctx.beginPath(); ctx.moveTo(x0, Math.round(yy) + 0.5); ctx.lineTo(maxW, Math.round(yy) + 0.5); ctx.stroke(); });
          ctx.setLineDash([]);
          if (yP != null) { ctx.strokeStyle = C.gold; ctx.lineWidth = Math.max(1, 1.6 * hr); ctx.beginPath(); ctx.moveTo(x0, Math.round(yP) + 0.5); ctx.lineTo(W, Math.round(yP) + 0.5); ctx.stroke(); lbl('POC', yP, C.gold); }
          if (yH != null) lbl('VAH', yH, light ? '#707A8A' : '#6B778C');
          if (yL != null) lbl('VAL', yL, light ? '#707A8A' : '#6B778C');
        });
      } }; } }];
    };
    ['area', 'line', 'candle', 'ha'].forEach(function (k) { try { S[k].attachPrimitive(new VPPrim(k)); } catch (e) {} });
    chart.timeScale().subscribeVisibleLogicalRangeChange(function () { if (on.vp) vpNow(); });
    charts.forEach(function (c) {
      c.timeScale().subscribeVisibleLogicalRangeChange(function (r) {
        if (syncing || !r) return;
        syncing = true;
        charts.forEach(function (o) { if (o !== c) o.timeScale().setVisibleLogicalRange(r); });
        syncing = false;
      });
    });

    // Lignes de niveaux (supports, résistances, plus haut / bas, niveaux de l'analyste)
    var priceLines = { sr: [], hl: [], ai: [] };
    var mainSeries = function () { return S[type]; };
    var clearLines = function (k) { priceLines[k].forEach(function (pl) { try { pl.s.removePriceLine(pl.l); } catch (e) {} }); priceLines[k] = []; };
    var addLine = function (k, p, color, title, style) { var s = mainSeries(); priceLines[k].push({ s: s, l: s.createPriceLine({ price: p, color: color, lineWidth: 1, lineStyle: style == null ? 2 : style, axisLabelVisible: true, title: title }) }); };
    var aiLevels = null;
    function year52() {
      var from = shift(pts[pts.length - 1].d, -365), hi = -Infinity, lo = Infinity;
      pts.forEach(function (p, i) { if (p.d >= from) { hi = Math.max(hi, bars[i].high); lo = Math.min(lo, bars[i].low); } });
      return { hi: hi, lo: lo };
    }
    function drawLevels() {
      ['sr', 'hl', 'ai'].forEach(clearLines);
      if (on.sr) {
        data.levels.supports.forEach(function (z, i) { addLine('sr', z.p, C.up, 'Support ' + (i + 1)); });
        data.levels.resistances.forEach(function (z, i) { addLine('sr', z.p, C.down, 'Résistance ' + (i + 1)); });
      }
      if (on.hl) {
        var y = year52();
        addLine('hl', y.hi, isLight() ? '#474D57' : C.white, 'Plus haut 52 s.', 1);
        addLine('hl', y.lo, isLight() ? '#474D57' : C.white, 'Plus bas 52 s.', 1);
      }
      if (aiLevels) aiLevels.forEach(function (l) { addLine('ai', l.p, l.color, l.title, 0); });
    }

    // Comparaison avec une autre action (échelle en %)
    var cmpSeries = null;
    function setCompare(sym) {
      compareSym = sym;
      if (cmpSeries) { chart.removeSeries(cmpSeries); cmpSeries = null; }
      chart.priceScale('right').applyOptions({ mode: sym ? 2 : (logScale ? 1 : 0) });
      if (!sym || !opts.loadHistory) { legend(); return; }
      opts.loadHistory(sym).then(function (h) {
        if (compareSym !== sym) return;
        var cp = clean(h);
        cmpSeries = chart.addLineSeries({ color: C.blue, lineWidth: 2, lastValueVisible: true, priceLineVisible: false, title: sym });
        cmpSeries.setData(cp.map(function (p) { return { time: p.d, value: p.c }; }));
        legend();
      }).catch(function () {});
    }

    var timeStr = function (t) { return typeof t === 'string' ? t : t && t.year ? t.year + '-' + String(t.month).padStart(2, '0') + '-' + String(t.day).padStart(2, '0') : null; };
    // Légende (au survol : cours de la séance pointée)
    var legendEl = $('[data-legend]');
    var byTime = {}; pts.forEach(function (p, i) { byTime[p.d] = i; });
    var visibleChange = function () {
      var r = chart.timeScale().getVisibleRange();
      if (!r) return null;
      var from = timeStr(r.from), to = timeStr(r.to), a = null, b = null;
      for (var i = 0; i < pts.length; i++) { if (pts[i].d >= from && a == null) a = pts[i]; if (pts[i].d <= to) b = pts[i]; }
      return a && b ? (b.c / a.c - 1) * 100 : null;
    };
    // Légende des chandeliers : ouverture, plus haut, plus bas, clôture (couleur de la bougie)
    function ohlc(k) {
      var b = bars[k], cls = !b.traded ? '' : b.close > b.open ? 'up' : b.close < b.open ? 'down' : '';
      if (!b.traded) return '<span><small>Sans échange</small><b class="num">' + price(b.close) + '</b></span>';
      return ['O', b.open, 'H', b.high, 'B', b.low, 'C', b.close].reduce(function (acc, v, j, a) {
        return j % 2 ? acc : acc + '<span title="' + { O: 'Ouverture', H: 'Plus haut', B: 'Plus bas', C: 'Clôture' }[v] + '"><small>' + v + '</small><b class="num ' + cls + '">' + price(a[j + 1]) + '</b></span>';
      }, '');
    }
    // Légende Heikin Ashi : valeurs lissées + vrai cours de clôture de la séance
    function haLeg(k) {
      var h = ha[k], cls = h.close >= h.open ? 'up' : 'down';
      return ['O', h.open, 'H', h.high, 'B', h.low, 'C', h.close].reduce(function (acc, v, j, a) {
        return j % 2 ? acc : acc + '<span title="Heikin Ashi · ' + { O: 'ouverture', H: 'plus haut', B: 'plus bas', C: 'clôture' }[v] + ' lissé(e)"><small>HA ' + v + '</small><b class="num ' + cls + '">' + price(a[j + 1]) + '</b></span>';
      }, '') + '<span title="Vrai cours de clôture de la séance"><small>Cours</small><b class="num">' + price(pts[k].c) + '</b></span>' + (h.traded ? '' : '<span><small>Sans échange</small></span>');
    }
    function legend(i) {
      var k = i == null ? pts.length - 1 : i, p = pts[k], prev = k ? pts[k - 1].c : null;
      var ch = prev ? (p.c / prev - 1) * 100 : null, vc = visibleChange();
      var item = function (l, v, cls) { return '<span><small>' + l + '</small><b class="num ' + (cls || '') + '">' + v + '</b></span>'; };
      var ma = function (key, label, color) { return on[key] && data[key][k] != null ? '<span><small style="color:' + color + '">' + label + '</small><b class="num">' + price(data[key][k]) + '</b></span>' : ''; };
      var rv = root.querySelector('[data-rsi-v]'), mv = root.querySelector('[data-macd-v]');
      if (rv) rv.textContent = data.rsi[k] != null ? tidy(nf0.format(data.rsi[k])) : '';
      if (mv) { var ml0 = data.macd.line[k], ms0 = data.macd.signal[k], mh0 = data.macd.hist[k], f2 = function (v) { return v == null ? '–' : tidy(nf2.format(v)); };
        mv.innerHTML = ml0 == null ? '' : '<em style="color:' + C.blue + '">' + f2(ml0) + '</em> <em style="color:' + C.gold + '">' + f2(ms0) + '</em> <em class="' + (mh0 >= 0 ? 'up' : 'down') + '">' + f2(mh0) + '</em>'; }
      legendEl.innerHTML = '<span class="cx-name">' + esc(opts.name) + ' <em>' + esc(opts.sym) + '</em></span>' +
        item('Séance', dateFr(p.d)) + (type === 'candle' ? ohlc(k) : type === 'ha' ? haLeg(k) : item('Ouv.', price(p.o)) + item('Clôt.', price(p.c))) +
        item('Var.', (ch != null && prev ? (p.c - prev > 0 ? '+' : '') + price(p.c - prev) + ' (' + pct(ch) + ')' : pct(ch)), ch > 0 ? 'up' : ch < 0 ? 'down' : '') +
        item('Volume', tidy(nf0.format(p.v || 0))) +
        item('Sur la période', pct(vc), vc > 0 ? 'up' : vc < 0 ? 'down' : '') +
        ma('ma20', 'MM20', C.cyan) + ma('ma50', 'MM50', C.gold) + ma('ma200', 'MM200', C.violet) +
        (on.rsi && data.rsi[k] != null ? item('RSI', tidy(nf0.format(data.rsi[k]))) : '') +
        (compareSym ? '<span><small style="color:' + C.blue + '">Comparée à</small><b>' + esc(compareSym) + '</b></span>' : '');
    }
    chart.subscribeCrosshairMove(function (param) {
      var i = param && param.time != null ? byTime[timeStr(param.time)] : null;
      legend(i == null ? undefined : i);
    });
    chart.timeScale().subscribeVisibleTimeRangeChange(function () { legend(); });

    // Outils de dessin (moteur BxDraw : tracés ancrés, déplaçables, sauvegardés sur cet appareil)
    var hint = $('[data-hint]');
    var say = function (t) { hint.hidden = !t; hint.textContent = t || ''; };
    var swatch = $('[data-swatch]'), pal = $('[data-pal]');
    var draw = window.BxDraw ? window.BxDraw.create({
      chart: chart, host: mainEl, getSeries: mainSeries, pts: pts, sym: opts.sym,
      onToolDone: function () { setTool('cross'); },
      onChange: function (st) { var d = root.querySelector('[data-act="del"]'); if (d) d.classList.toggle('is-armed', !!st.selected); }
    }) : null;
    var curColor = window.BxDraw ? window.BxDraw.COLORS[3][0] : '#16C47F', curWidth = 2;
    var custom = $('[data-custom]');
    if (custom) custom.addEventListener('input', function () { curColor = custom.value.toUpperCase(); if (draw) draw.setColor(curColor); paintSwatch(); });
    function placePalette(btn) {
      var cx = root.querySelector('.cx').getBoundingClientRect(), r = btn.getBoundingClientRect();
      if (window.matchMedia('(max-width: 760px)').matches) { pal.style.left = ''; pal.style.top = ''; return; }
      pal.style.left = (r.right - cx.left + 8) + 'px';
      pal.style.top = Math.max(8, Math.min(r.top - cx.top - 8, cx.height - 300)) + 'px';
    }
    function paintSwatch() {
      swatch.style.background = curColor;
      root.querySelectorAll('[data-color]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-color') === curColor); });
      root.querySelectorAll('[data-width]').forEach(function (b) { b.classList.toggle('is-on', +b.getAttribute('data-width') === curWidth); });
    }
    function setTool(t) {
      tool = t;
      if (draw) draw.setTool(t);
      root.querySelectorAll('[data-tool]').forEach(function (b) { var on2 = b.getAttribute('data-tool') === t; b.classList.toggle('is-on', on2); b.setAttribute('aria-pressed', on2); });
      say(HINTS[t] || '');
    }
    function zoom(f) {
      var r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      var span = (r.to - r.from) * f, to = r.to;
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(-5, to - span), to: to });
    }

    // Affichage
    function applyType() {
      ['area', 'line', 'candle', 'ha'].forEach(function (k) { S[k].applyOptions({ visible: k === type }); });
      S.vol.setData(volData(type === 'ha' ? 'ha' : type === 'candle'));
      legend();
      if (typeof draw !== 'undefined' && draw) draw.redraw();
      root.querySelectorAll('[data-type]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-type') === type); });
      drawLevels();
    }
    // Indicateurs actifs sur le graphique principal : une étiquette avec une croix pour chacun
    var ovl = document.createElement('div'); ovl.className = 'cx-ovl'; mainEl.appendChild(ovl);
    var OVL_COL = { vol: C.flat, vp: C.gold, ma20: C.cyan, ma50: C.gold, ma200: C.violet, bb: C.blue, sr: C.up, hl: C.flat };
    function paintOvl() {
      ovl.innerHTML = IND.filter(function (x) { return on[x[0]] && x[0] !== 'rsi' && x[0] !== 'macd'; }).map(function (x) {
        if (x[0] === 'vp') return '<span class="cx-chip cx-chip--vp"><button type="button" class="cx-x" data-close="vp" title="Retirer le profil de volume" aria-label="Retirer le profil de volume"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button><i style="background:' + C.gold + '"></i>Profil de volume <small>24 rangées · VA 70 %</small><b data-vp-v></b></span>';
        return '<span class="cx-chip"><button type="button" class="cx-x" data-close="' + x[0] + '" title="Retirer : ' + esc(x[1]) + '" aria-label="Retirer : ' + esc(x[1]) + '"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button><i style="background:' + OVL_COL[x[0]] + '"></i>' + esc(x[1]) + '</span>';
      }).join('');
    }
    function applyInd() {
      paintOvl();
      root.querySelectorAll('[data-ind]').forEach(function (cb) { cb.checked = !!on[cb.getAttribute('data-ind')]; });
      S.vol.applyOptions({ visible: on.vol });
      vpCache.key = ''; if (S[type]) S[type].applyOptions({});
      S.ma20.applyOptions({ visible: on.ma20 }); S.ma50.applyOptions({ visible: on.ma50 }); S.ma200.applyOptions({ visible: on.ma200 });
      [S.bbU, S.bbL, S.bbM].forEach(function (s) { s.applyOptions({ visible: on.bb }); });
      rsiEl.hidden = !on.rsi; macdEl.hidden = !on.macd;
      drawLevels(); legend();
    }
    function applyPeriod() {
      root.querySelectorAll('[data-period]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-period') === period); });
      var days = PERIODS.filter(function (p) { return p[0] === period; })[0][1];
      var last = pts[pts.length - 1].d;
      var from = days ? shift(last, -days) : pts[0].d;
      if (from < pts[0].d) from = pts[0].d;
      var range = { from: from, to: last };
      charts.forEach(function (c) { try { c.timeScale().setVisibleRange(range); } catch (e) {} });
      legend();
    }
    var statsEl = $('[data-stats]');
    (function () {
      var y = year52();
      statsEl.textContent = 'Historique depuis le ' + dateFr(pts[0].d) + ' · ' + pts.length + ' séances · Plus haut 52 s. : ' + price(y.hi) + ' · Plus bas 52 s. : ' + price(y.lo);
    })();

    root.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-period')) { period = b.getAttribute('data-period'); applyPeriod(); }
      else if (b.hasAttribute('data-type')) { type = b.getAttribute('data-type'); applyType(); }
      else if (b.hasAttribute('data-tool')) setTool(b.getAttribute('data-tool') === tool && tool !== 'cross' ? 'cross' : b.getAttribute('data-tool'));
      else {
        var a = b.getAttribute('data-act');
        if (!b.closest('.cx-palwrap, .cx-pal') && pal) pal.hidden = true;
        if (a === 'palette') { placePalette(b); pal.hidden = !pal.hidden; b.setAttribute('aria-expanded', !pal.hidden); }
        else if (a === 'magnet' && draw) { var mg = !b.classList.contains('is-on'); b.classList.toggle('is-on', mg); b.setAttribute('aria-pressed', mg); draw.setMagnet(mg); }
        else if (b.hasAttribute('data-color')) { curColor = b.getAttribute('data-color'); if (draw) draw.setColor(curColor); paintSwatch(); }
        else if (b.hasAttribute('data-width')) { curWidth = +b.getAttribute('data-width'); if (draw) draw.setWidth(curWidth); paintSwatch(); }
        else if (a === 'zin') zoom(0.7);
        else if (a === 'zout') zoom(1.45);
        else if (a === 'fit') chart.timeScale().fitContent();
        else if (a === 'undo' && draw) draw.undo();
        else if (a === 'hide' && draw) b.classList.toggle('is-on', !draw.toggle());
        else if (a === 'del' && draw) { if (b.classList.contains('is-armed')) draw.remove(); else if (draw.count() && window.confirm('Effacer tous les tracés de ce graphique ?')) draw.clear(); }
        else if (a === 'log') {
          logScale = !logScale; b.classList.toggle('is-on', logScale);
          if (!compareSym) chart.priceScale('right').applyOptions({ mode: logScale ? 1 : 0 });
        } else if (a === 'full') {
          var box = root.querySelector('.cx');
          if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen().catch(function () {});
        } else if (a === 'shot') {
          try {
            var cv = chart.takeScreenshot(), overlay = mainEl.querySelector('canvas.cx-draw');
            if (overlay && overlay.width) cv.getContext('2d').drawImage(overlay, 0, 0, cv.width * (overlay.clientWidth / mainEl.clientWidth), overlay.clientHeight * (cv.width / mainEl.clientWidth));
            var link = document.createElement('a');
            link.href = cv.toDataURL('image/png'); link.download = 'BRVMexa-' + opts.sym + '-' + pts[pts.length - 1].d + '.png';
            document.body.appendChild(link); link.click(); link.remove();
          } catch (er) {}
        } else if (a === 'ai' && opts.onAnalyse) opts.onAnalyse();
      }
    });
    root.addEventListener('click', function (e) {
      var x = e.target.closest('[data-close]');
      if (!x || !root.contains(x)) return;
      e.preventDefault(); e.stopPropagation();
      on[x.getAttribute('data-close')] = false; applyInd();
    });
    root.querySelectorAll('[data-ind]').forEach(function (cb) {
      cb.addEventListener('change', function () { on[cb.getAttribute('data-ind')] = cb.checked; applyInd(); });
    });
    $('[data-compare]').addEventListener('change', function (e) { setCompare(e.target.value); if (draw) draw.redraw(); });
    document.addEventListener('click', function (e) { if (pal && !pal.hidden && !e.target.closest('.cx-palwrap, .cx-pal')) pal.hidden = true; });

    if (mobile) { on.macd = false; }
    applyType(); applyInd(); setTool('cross'); paintSwatch();
    requestAnimationFrame(applyPeriod);

    return {
      data: data,
      /** Affiche les niveaux proposés par l'analyste (entrée, stop, objectif) */
      setAnalystLevels: function (lv) { aiLevels = lv; drawLevels(); },
      destroy: function () { window.removeEventListener('bx:theme', onTheme); if (draw) draw.destroy(); charts.forEach(function (c) { try { c.remove(); } catch (e) {} }); }
    };
  }

  window.BxChart = { mount: mount, compute: compute, clean: clean, vprofile: vprofile };
})();
