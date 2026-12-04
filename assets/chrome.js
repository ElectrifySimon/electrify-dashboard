/* Shell chrome: contour field, KPI strip, theme, data download. */
(function () {
  var D = window.PLA_DATA || {};

  /* ------------------------------------------------------------ contour */
  function contourField() {
    var cv = document.getElementById('bgfx');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, t = 0, last = 0, raf = null, on = true, rgb = [0, 115, 167], tick = 0, N = 40;

    function hexToRgb(hex) {
      var h = (hex || '').trim().replace('#', '');
      if (h.length < 6) return [0, 115, 167];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    function accent() {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--accent');
      rgb = hexToRgb(v);
    }
    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw() {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      var step = Math.max(2, W / 190), r = rgb[0], g = rgb[1], b = rgb[2];
      for (var i = 0; i < N; i++) {
        var base = (i + 0.5) / N * H;
        var amp = 16 + 30 * Math.abs(Math.sin(i * 0.63 + 1.1));
        var alpha = 0.042 + 0.068 * (0.5 + 0.5 * Math.sin(i * 0.87 + 0.4));
        ctx.beginPath();
        for (var x = 0; x <= W; x += step) {
          var u = x / W;
          var y = base
            + Math.sin(u * 4.2 + t * 0.52 + i * 0.31) * amp * 0.52
            + Math.sin(u * 9.4 - t * 0.34 + i * 0.17) * amp * 0.29
            + Math.sin(u * 1.7 + t * 0.21 + i * 0.06) * amp * 0.19;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    function loop(ts) {
      if (!on) return;
      if (ts - last > 33) {
        t = ts / 1000;
        if (tick++ % 30 === 0) accent();
        draw();
        last = ts;
      }
      raf = requestAnimationFrame(loop);
    }
    size(); accent(); draw();
    if (!reduced) raf = requestAnimationFrame(loop);
    window.addEventListener('resize', function () { size(); accent(); draw(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { on = false; cancelAnimationFrame(raf); }
      else if (!reduced) { on = true; last = 0; raf = requestAnimationFrame(loop); }
    });
    window.__contour = { redraw: function () { accent(); draw(); } };
  }

  /* ---------------------------------------------------------------- kpis */
  function col(key, i, filter) {
    var c = D[key];
    if (!c) return [];
    var out = [];
    c.rows.forEach(function (r) {
      var v = r[i];
      if (typeof v === 'number' && isFinite(v)) out.push(v);
    });
    return out;
  }
  function fmt(v, d) {
    var s = (+v).toFixed(d == null ? 0 : d);
    var p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.');
  }

  function kpis() {
    var host = document.getElementById('kpis');
    if (!host) return;
    var de = col('fig1', 1);
    var peak = de.length ? Math.max.apply(null, de) : null;
    var w2 = col('fig2', 1);
    var range2 = w2.length ? Math.max.apply(null, w2) - Math.min.apply(null, w2) : null;
    var EXTRA = window.AVRIL_EXTRA || {};
    var cem = (EXTRA.fig23 && EXTRA.fig23.rows) || [];
    var cemVals = cem.map(function (r) { return r[3]; }).filter(function (v) { return typeof v === 'number' && v > 0; });
    var cementRatio = cemVals.length ? Math.max.apply(null, cemVals) / Math.min.apply(null, cemVals) : null;
    var low = de.length ? Math.min.apply(null, de) : null;

    var flex = D.fig5 ? D.fig5.rows : [];
    var totalRow = null;
    flex.forEach(function (r) { if (String(r[0]).trim().toLowerCase() === 'total') totalRow = r; });
    var up = totalRow ? totalRow[1] : flex.reduce(function (a, r) { return a + (r[1] || 0); }, 0);

    var ldc = D.fig3ldc ? D.fig3ldc.rows : [];
    var res = ldc.map(function (r) { return r[3]; }).filter(function (v) { return typeof v === 'number'; });
    var peakRes = res.length ? Math.max.apply(null, res) : null;
    var lowHours = res.length
      ? Math.round(100 * res.filter(function (v) { return v <= 10; }).length / res.length) : null;

    var in13 = D.fig13 ? D.fig13.rows : [];
    var acShare = null, best = null;
    in13.forEach(function (r) {
      if (typeof r[1] === 'number' && typeof r[2] === 'number' && r[1] > 0) {
        var s = r[2] / r[1];
        if (best === null || s > best) best = s;
      }
    });
    if (best !== null) acShare = best * 100;

    var items = [
      { t: 'Peak demand, Germany 2024', v: peak ? fmt(peak, 1) : '81.5', u: 'GW',
        d: 'A July afternoon sets the record, and February sets the average.',
        go: 'overview', label: 'Overview', ico: 'i-chart-column' },
      { t: 'Range in one June week', v: range2 ? fmt(range2, 0) : '36', u: 'GW',
        d: 'The annual average hides a range this wide.',
        go: 'profiles', label: 'Profiles', ico: 'i-activity' },
      { t: 'Evening load, 2050', v: '\u221246', u: '%',
        d: 'Against 2019 at the same hour, almost all from lighting.',
        go: 'buildings', label: 'Buildings', ico: 'i-layers' },
      { t: 'Car charging at the peak', v: '43', u: '%',
        d: 'Two- and three-wheelers put 17% there instead.',
        go: 'transport', label: 'Transport', ico: 'i-plug-zap' },
      { t: 'Cement load, one day', v: cementRatio ? fmt(cementRatio, 1) : '1.0', u: '\u00d7',
        d: 'Flat around the clock, so it suits always-on supply.',
        go: 'industry', label: 'Industry', ico: 'i-cpu' },
      { t: 'Flexible capacity, EU-27', v: up ? fmt(up / 1000, 0) : '164', u: 'GW',
        d: '2030, upward response, 22% of peak demand.',
        go: 'planning', label: 'Planning', ico: 'i-gauge' },
    ];

    host.innerHTML = items.map(function (k) {
      return '<button class="kpi" type="button" data-go="' + k.go + '">' +
        '<div class="t"><svg class="ic" aria-hidden="true"><use href="#' + k.ico + '"></use></svg><span>' + k.t + '</span></div>' +
        '<div class="v">' + k.v + ' <em>' + k.u + '</em></div>' +
        '<div class="d">' + k.d + '</div>' +
        '<div class="go">' + k.label + ' \u2192</div></button>';
    }).join('');

    host.querySelectorAll('.kpi').forEach(function (b) {
      b.addEventListener('click', function () {
        var tab = document.getElementById('tab-' + b.dataset.go);
        if (tab) { tab.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      });
    });
  }

  /* ------------------------------------------------------------ download */
  function theme() {
    var btn = document.getElementById('theme');
    var ico = document.getElementById('theme-i');
    var txt = document.getElementById('theme-t');
    var MOON = '<svg class="ic"><use href="#i-moon"></use></svg>';
    var SUN = '<svg class="ic"><use href="#i-sun"></use></svg>';
    function apply(mode) {
      document.documentElement.setAttribute('data-theme', mode);
      var dark = mode === 'dark';
      if (ico) ico.innerHTML = dark ? SUN : MOON;
      if (txt) txt.textContent = dark ? 'Light' : 'Dark';
      if (btn) btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      if (window.__contour) window.__contour.redraw();
      try { localStorage.setItem('pla-theme', mode); } catch (e) {}
      window.dispatchEvent(new CustomEvent('themechange', { detail: mode }));
      window.dispatchEvent(new Event('resize'));
    }
    var saved = null;
    try { saved = localStorage.getItem('pla-theme'); } catch (e) {}
    apply(saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    if (btn) btn.addEventListener('click', function () {
      apply(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ------------------------------------------------------------ download */
  function download() {
    var btn = document.getElementById('dl');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(D)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'irena-2026-demand-profiles.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  }

  /* ---------------------------------------------------------------- tabs */
  function tabs() {
    var list = document.querySelectorAll('.tab');
    function sync() {
      list.forEach(function (b) {
        var on = b.classList.contains('is-active');
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) b.setAttribute('tabindex', '0'); else b.setAttribute('tabindex', '-1');
      });
    }
    list.forEach(function (b) { b.addEventListener('click', function () { setTimeout(sync, 0); }); });
    sync();
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* contour field removed: static background only */
    kpis();
    theme();
    download();
    tabs();
  });
})();
