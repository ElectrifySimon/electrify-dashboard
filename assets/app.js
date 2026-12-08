/* Dashboard: rail routing, sector filter, ECharts panels, exports. */
(function () {
  var D = window.PLA_DATA || {};
  var PALETTE = ['#0073AB', '#EE8700', '#F4B700', '#009870', '#B03218', '#86BC25',
                 '#976e46', '#64748b', '#0ea5e9', '#8b5cf6', '#ef4444', '#14b8a6'];
  var INK = '#0f172a', MUTED = '#64748b', LINE = '#e2e8f0', AXIS = '#cbd5e1';
  function readTokens() {
    var cs = getComputedStyle(document.documentElement);
    function t(n, fb) { var v = (cs.getPropertyValue(n) || '').trim(); return v || fb; }
    INK = t('--ink', INK); MUTED = t('--muted', MUTED); LINE = t('--line', LINE); AXIS = t('--line', AXIS);
  }
  readTokens();
  var CITATION = 'IRENA (2026), Planning for electrification with renewables: The evolving role of electricity demand profiles, International Renewable Energy Agency, Abu Dhabi';

  var META = {
    fig1: {
      head: 'Hourly demand profile for Germany across 2024, with the seasonal swing and the summer peak both visible.',
      unit: 'Hourly electricity demand (GW), Germany, 2024.', fig: 'Figure 1'
    },
    fig2: {
      head: 'Demand profile for a representative summer week in June 2024 in Germany.',
      unit: 'Hourly electricity demand (GW), one week in June 2024.', fig: 'Figure 2'
    },
    fig3ldc: {
      head: 'Load duration curve and residual load duration curve for Germany in 2024.',
      unit: 'Load and residual load duration curves (GW), Germany, 2024, hours sorted by rarity.', fig: 'Figure 3'
    },
    fig4: {
      head: 'Residual demand in California on 21 June 2024, the duck curve of solar PV integration.',
      unit: 'Generation by source and residual demand (GW), California, 21 June 2024.', fig: 'Figure 4'
    },
    fig5: {
      head: 'Available upward and downward flexibility by technology, EU-27, 2030.',
      unit: 'Flexible power by technology (GW), EU-27, 2030.', fig: 'Figure 5'
    },
    fig13: {
      head: 'Air conditioning carries 43% of demand on the hottest day in India, so cooling sets the summer peak.',
      unit: 'Daily electricity demand and air conditioning demand (TWh per day), India, 2050s, high-emissions case.', fig: 'Figure 13'
    },
    fig14: {
      head: 'A heat pump household draws 1.06 kW at five in the morning in winter, nearly five times its summer level, so heating sets the morning peak.',
      unit: 'Mean household electrical input (W) by hour, heat pump households, Lower Saxony, 2018 to 2020.', fig: 'Figure 14'
    },
    fig17: {
      head: 'Danish households put 6% of their daily electricity into the six o\'clock hour, and that evening peak has barely moved in three years.',
      unit: 'Share of daily consumption per hour (%), household sector, Denmark, 2021 to 2023.', fig: 'Figure 17'
    },
    fig18: {
      head: 'Data centre load stays inside a 5% band all day, so what the servers do decides its shape.',
      unit: 'Normalised demand by hour (share of daily total), five operating cases.', fig: 'Figure 18'
    },
    fig19: {
      head: 'Cars put 43% of their charging inside the evening peak while two- and three-wheelers charge after midnight, so each fleet loads the grid at a different hour.',
      unit: 'Normalised charging profile by vehicle class (index, 1 = each class peak), 24 hours.', fig: 'Figure 19'
    },
    fig23: {
      head: 'Cement holds a flat load around the clock while chemicals double and other industry moves by a factor of three across the day.',
      unit: 'Illustrative hourly load by industry sub-sector (index, 1 = annual average).', fig: 'Figure 23'
    }
  };

  var SECTORS = {
    buildings: { key: 'fig17', label: 'Buildings' },
    transport: { key: 'fig19', label: 'Transport' },
    industry: { key: 'fig23', label: 'Industry' },
    digital: { key: 'fig18', label: 'Data centres' },
    all: { key: 'fig17', label: 'All sectors' }
  };

  function narrow() { return window.innerWidth < 760; }

  function axisCommon(extra) {
    var a = {
      axisLine: { lineStyle: { color: AXIS } },
      axisTick: { show: false },
      axisLabel: { color: MUTED, fontSize: 11, fontFamily: 'Figtree' },
      splitLine: { show: true, lineStyle: { color: LINE } }
    };
    return Object.assign(a, extra || {});
  }

  function base() {
    return {
      color: PALETTE,
      textStyle: { fontFamily: 'Figtree, Helvetica Neue, Arial, sans-serif', color: INK },
      animationDuration: 420,
      grid: { left: 14, right: 20, top: 18, bottom: 64, containLabel: true },
      tooltip: {
        trigger: 'axis', backgroundColor: '#fff', borderColor: LINE, borderWidth: 1,
        padding: [9, 11], textStyle: { color: INK, fontSize: 12 },
        axisPointer: { type: 'line', lineStyle: { color: AXIS, width: 1 } },
        extraCssText: 'box-shadow:0 8px 24px -12px rgba(15,23,42,.3);border-radius:8px;'
      },
      legend: (function () {
        var phone = window.innerWidth < 760;
        return phone
          ? { bottom: 0, left: 'center', icon: 'roundRect', itemWidth: 8, itemHeight: 8, itemGap: 8,
              type: 'plain', textStyle: { color: '#475569', fontSize: 9.5 } }
          : { bottom: 0, left: 'center', icon: 'roundRect', itemWidth: 9, itemHeight: 9, itemGap: 13,
              type: 'scroll', pageIconSize: 8, textStyle: { color: '#475569', fontSize: 11.5 } };
      })()
    };
  }

  function line(name, data, i, opts) {
    var col = (opts && opts.color) || PALETTE[i % PALETTE.length];
    var o = {
      name: name, type: 'line', showSymbol: false, symbol: 'none',
      color: col, itemStyle: { color: col }, lineStyle: { width: 2, color: col },
      emphasis: { focus: 'series' }, data: data
    };
    if (/^(demand|load|all appliances)/i.test(name) && !(opts && opts.areaStyle)) {
      o.areaStyle = { color: col.replace('rgb(', 'rgba(').replace(')', ',.10)') };
    }
    return Object.assign(o, opts || {});
  }

  function build(key) {
    var c = D[key];
    if (!c) return null;
    var o = base();
    var rows = c.rows;

    if (key === 'fig1') {
      var byDay = {}, order = [];
      rows.forEach(function (r) {
        var v = r[1];
        if (typeof v !== 'number') return;
        var d = String(r[0]).slice(0, 10);
        if (!byDay[d]) { byDay[d] = { mn: v, mx: v, sum: 0, n: 0 }; order.push(d); }
        var g = byDay[d];
        if (v < g.mn) g.mn = v;
        if (v > g.mx) g.mx = v;
        g.sum += v; g.n += 1;
      });
      var dd = order, lo = [], span = [], av = [];
      order.forEach(function (d) {
        var g = byDay[d];
        lo.push(+g.mn.toFixed(1));
        span.push(+(g.mx - g.mn).toFixed(1));
        av.push(+(g.sum / g.n).toFixed(1));
      });
      var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false, data: dd,
        axisLabel: { color: MUTED, fontSize: 11, hideOverlap: false,
          interval: function (i) { return dd[i].slice(8, 10) === '01'; },
          formatter: function (v) { var m = parseInt(v.slice(5, 7), 10) - 1; return MON[m]; } },
        splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true });
      var roll = av.map(function (_, i, arr) {
        var a = Math.max(0, i - 3), b = Math.min(arr.length, i + 4), sl = arr.slice(a, b);
        return +(sl.reduce(function (x, y) { return x + y; }, 0) / sl.length).toFixed(1);
      });
      o.series = [
        { name: 'Daily low', type: 'line', stack: 'band', data: lo, symbol: 'none',
          lineStyle: { opacity: 0 }, areaStyle: { opacity: 0 }, silent: true, legendHoverLink: false },
        { name: 'Daily high minus low', type: 'line', stack: 'band', data: span, symbol: 'none',
          lineStyle: { opacity: 0 }, areaStyle: { color: 'rgba(0,115,167,.07)' }, silent: true, legendHoverLink: false },
        line('Seven-day mean', roll, 0, { lineStyle: { width: 3, color: PALETTE[0] }, symbol: 'none' })
      ];
      o.legend.show = false;
      o.grid.bottom = 30;
    }

    if (key === 'fig2') {
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: rows.map(function (r) { return r[0]; }),
        axisLabel: { color: MUTED, fontSize: 11, hideOverlap: true, formatter: function (v) { return v.slice(0, 6); } },
        splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true });
      o.series = [line('Demand', rows.map(function (r) { return r[1]; }), 0,
        { lineStyle: { width: 2, color: PALETTE[0] }, areaStyle: { color: 'rgba(0,115,167,.10)' } })];
      o.legend.show = false;
      o.grid.bottom = 30;
    }

    if (key === 'fig3ldc') {
      var stride = narrow() ? 24 : 8, sample = [];
      for (var s = 0; s < rows.length; s += stride) sample.push(rows[s]);
      if (rows.length && sample[sample.length - 1] !== rows[rows.length - 1]) sample.push(rows[rows.length - 1]);
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: sample.map(function (r) { return Math.round(r[0]); }),
        axisLabel: { color: MUTED, fontSize: 11, hideOverlap: true,
          formatter: function (v) { return v === '0' ? '0 h' : v + ' h'; } },
        splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true });
      o.series = [
        line('Load duration', sample.map(function (r) { return r[4]; }), 7,
          { color: '#94a3b8', lineStyle: { width: 1.8, type: 'dashed', color: '#94a3b8' } }),
        line('Residual load duration', sample.map(function (r) { return r[3]; }), 0,
          { color: PALETTE[0], lineStyle: { width: 2.6, color: PALETTE[0] } })
      ];
      o.legend.show = true;
    }

    if (key === 'fig4') {
      var cols = c.columns;
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: rows.map(function (r) { return r[0] + ':00'; }), splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value' });
      var totals = [];
      for (var ci = 1; ci <= 9; ci++) {
        var t = 0;
        rows.forEach(function (r) { if (typeof r[ci] === 'number') t += r[ci]; });
        totals.push([ci, t]);
      }
      totals.sort(function (a, b) { return b[1] - a[1]; });
      var keep = totals.slice(0, 5).map(function (x) { return x[0]; });
      var rest = totals.slice(5).map(function (x) { return x[0]; });
      var series = keep.map(function (ci) {
        return {
          name: cols[ci], type: 'line', stack: 'supply', showSymbol: false, symbol: 'none',
          lineStyle: { width: 0.8 }, areaStyle: { opacity: 0.9 }, emphasis: { focus: 'series' },
          data: rows.map(function (r) { return r[ci]; })
        };
      });
      if (rest.length) {
        series.push({ name: 'Other', type: 'line', stack: 'supply', showSymbol: false, symbol: 'none',
          lineStyle: { width: 0.8 }, areaStyle: { opacity: 0.6 },
          data: rows.map(function (r) {
            var v = 0;
            rest.forEach(function (ci) { if (typeof r[ci] === 'number') v += r[ci]; });
            return +v.toFixed(2);
          }) });
      }
      series.push(line('Demand', rows.map(function (r) { return r[10]; }), 10,
        { color: '#0f172a', lineStyle: { width: 2, type: 'dashed', color: '#0f172a' } }));
      series.push(line('Residual demand', rows.map(function (r) { return r[11]; }), 11,
        { color: '#B03218', lineStyle: { width: 2.4, color: '#B03218' } }));
      o.series = series;
      o.legend = o.legend || {};
      o.legend.show = true;
      o.legend.orient = 'horizontal';
      o.legend.bottom = 0;
      o.legend.itemGap = 11;
      o.legend.itemWidth = 9;
      o.legend.itemHeight = 9;
      o.legend.textStyle = { color: '#3E3D34', fontSize: 9.5 };
      o.grid.right = 18;
      o.grid.bottom = 52;
    }

    if (key === 'fig5') {
      var rr = rows.slice().sort(function (a, b) { return (a[1] || 0) - (b[1] || 0); });
      o.grid = { left: 10, right: 30, top: 12, bottom: 52, containLabel: true };
      o.xAxis = axisCommon({ type: 'value',
        axisLabel: { color: MUTED, fontSize: 11, formatter: function (v) { return Math.abs(v).toLocaleString(); } } });
      o.yAxis = axisCommon({ type: 'category', data: rr.map(function (r) { return r[0]; }),
        axisLabel: { color: '#334155', fontSize: 11.5, width: 170, overflow: 'truncate' },
        splitLine: { show: false } });
      o.series = [
        { name: 'Upward', type: 'bar', barWidth: 8, itemStyle: { color: PALETTE[0], borderRadius: [0, 3, 3, 0] },
          data: rr.map(function (r) { return r[1]; }) },
        { name: 'Downward', type: 'bar', barWidth: 8, itemStyle: { color: PALETTE[1], borderRadius: [3, 0, 0, 3] },
          data: rr.map(function (r) { return r[2]; }) }
      ];
      o.legend.show = true;
    }

    if (key === 'fig13') {
      var r13 = rows.filter(function (r) { return r[1] != null; });
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: r13.map(function (r) { return Math.round(r[0]); }),
        axisLabel: { color: MUTED, fontSize: 11, hideOverlap: true, interval: narrow() ? 120 : 60 },
        splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true });
      o.series = [
        line('Total demand, 2050', r13.map(function (r) { return r[1]; }), 7,
          { color: PALETTE[7], lineStyle: { width: 1.6, type: 'dashed', color: PALETTE[7] } }),
        line('Air conditioning, mean', r13.map(function (r) { return r[2]; }), 0,
          { color: PALETTE[0], lineStyle: { width: 2.4, color: PALETTE[0] }, areaStyle: { color: 'rgba(0,115,167,.12)' } })
      ];
      o.legend.show = true;
    }

    if (key === 'fig14') {
      var agg = {}, cnt = {};
      rows.forEach(function (r) {
        var h = Math.round(parseFloat(r[2]));
        if (isNaN(h)) return;
        agg[h] = agg[h] || [0, 0]; cnt[h] = (cnt[h] || 0) + 1;
        agg[h][0] += (r[3] || 0); agg[h][1] += (r[4] || 0);
      });
      var hrs = Object.keys(agg).map(Number).sort(function (a, b) { return a - b; });
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: hrs.map(function (h) { return (h < 10 ? '0' : '') + h + ':00'; }), splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true });
      o.series = [
        line('Heat pumps, measured', hrs.map(function (h) { return +(agg[h][1] / cnt[h]).toFixed(1); }), 0,
          { color: PALETTE[0], smooth: true, lineStyle: { width: 2.4, color: PALETTE[0] } }),
        line('Standard load profile', hrs.map(function (h) { return +(agg[h][0] / cnt[h]).toFixed(1); }), 4,
          { color: PALETTE[4], smooth: true, lineStyle: { width: 2, type: 'dashed', color: PALETTE[4] } })
      ];
      o.legend.show = true;
    }

    if (key === 'fig17' || key === 'fig19') {
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: rows.map(function (r) { return key === 'fig17' ? (r[0] < 10 ? '0' : '') + r[0] + ':00' : String(r[0]).slice(0, 5); }),
        splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: key === 'fig19' });
      o.series = [1, 2, 3].map(function (i) {
        return line(c.columns[i], rows.map(function (r) { return r[i]; }), i - 1,
          { smooth: true, lineStyle: { width: 2 } });
      }).concat(key === 'fig19' ? [4, 5].map(function (i) {
        return line(c.columns[i], rows.map(function (r) { return r[i]; }), i - 1,
          { smooth: true, lineStyle: { width: 2 } });
      }) : []);
      o.legend.show = true;
    }

    if (key === 'fig18') {
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: rows.map(function (r) { return (r[0] < 10 ? '0' : '') + r[0] + ':00'; }), splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true,
        axisLabel: { color: MUTED, fontSize: 11, formatter: function (v) { return (v * 100).toFixed(1) + '%'; } } });
      o.series = [1, 2, 3, 4, 5].map(function (i) {
        return line(c.columns[i], rows.map(function (r) { return r[i]; }), i - 1,
          { smooth: true, lineStyle: { width: 1.8 } });
      });
      o.legend.show = true;
    }

    if (key === 'fig23') {
      o.xAxis = axisCommon({ type: 'category', boundaryGap: false,
        data: rows.map(function (r) { return (r[0] < 10 ? '0' : '') + r[0] + ':00'; }), splitLine: { show: false } });
      o.yAxis = axisCommon({ type: 'value', scale: true });
      o.series = [1, 2, 3, 4, 5, 6].map(function (i) {
        return line(c.columns[i], rows.map(function (r) { return r[i]; }), i - 1,
          { smooth: true, lineStyle: { width: 1.9 } });
      });
      o.legend.show = true;
    }

    return o;
  }

  var instances = {};
  var keysById = {};
  var lastNarrow = narrow();

  function mount(id, key) {
    var el = document.getElementById(id);
    if (!el || !window.echarts) return null;
    keysById[id] = key;
    if (instances[id]) { instances[id].resize(); return instances[id]; }
    var inst = echarts.init(el, null, { renderer: 'canvas' });
    var opt = build(key);
    if (opt) inst.setOption(opt, true);
    instances[id] = inst;
    return inst;
  }

  function fillMeta() {
    document.querySelectorAll('[data-head]').forEach(function (el) {
      var k = el.getAttribute('data-head');
      el.textContent = (META[k] || {}).head || '';
    });
    document.querySelectorAll('[data-unit]').forEach(function (el) {
      var k = el.getAttribute('data-unit');
      el.textContent = (META[k] || {}).unit || '';
    });
    document.querySelectorAll('[data-source]').forEach(function (el) {
      var k = el.getAttribute('data-source');
      el.textContent = headerSource(k);
    });
  }

  function headerSource(key) {
    return 'Source: ' + CITATION + ', ' + (META[key] || {}).fig + '.';
  }

  function mountScreen(name) {
    var map = {
      overview: [['chart-fig1', 'fig1'], ['chart-fig4', 'fig4'], ['chart-fig5', 'fig5']],
      profiles: [['chart-fig2', 'fig2'], ['chart-fig17', 'fig17']],
      buildings: [['chart-fig14', 'fig14'], ['chart-fig16', 'fig16'], ['chart-fig13', 'fig13'], ['chart-fig18', 'fig18']],
      transport: [['chart-fig19', 'fig19']],
      industry: [['chart-fig23', 'fig23']],
      planning: [['chart-fig3ldc', 'fig3ldc'], ['chart-fig17', 'fig17']],
      method: []
    }[name] || [];
    map.forEach(function (pair) {
      if (pair[1]) mount(pair[0], pair[1]);
      else if (pair[0] === 'chart-profile') setSector(currentSector, true);
    });
    Object.keys(instances).forEach(function (id) { instances[id].resize(); });
  }

  var currentSector = 'all';

  function setSector(sector, quiet) {
    currentSector = sector;
    var key = (SECTORS[sector] || SECTORS.all).key;
    document.querySelectorAll('#sectorFilter .filter').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-sector') === sector);
    });
    var h = document.getElementById('profilesHead');
    var u = document.getElementById('profilesUnit');
    var s = document.getElementById('profilesSource');
    if (h) h.textContent = META[key].head;
    if (u) u.textContent = META[key].unit;
    if (s) s.textContent = headerSource(key);
    var inst = mount('chart-profile', key);
    if (inst) {
      var opt = build(key);
      if (opt) inst.setOption(opt, true);
    }
    history.replaceState(null, '', '#view=profiles&sector=' + sector);
  }

  function csvFor(key) {
    var c = D[key];
    if (!c) return '';
    var cols = c.columns || ['series', 'value'];
    var lines = [cols.join(',')];
    c.rows.forEach(function (r) { lines.push(r.join(',')); });
    return lines.join('\n');
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  document.addEventListener('DOMContentLoaded', function () {
    fillMeta();

    var screens = document.querySelectorAll('.screen');
    var items = document.querySelectorAll('.rail-item');

    function show(name) {
      screens.forEach(function (s) { s.classList.toggle('is-active', s.id === 'screen-' + name); });
      var strip = document.getElementById('kpis');
      if (strip) strip.style.display = (name === 'overview') ? '' : 'none';
      items.forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-screen') === name); });
      mountScreen(name);
      history.replaceState(null, '', '#view=' + name + (name === 'profiles' ? '&sector=' + currentSector : ''));
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    items.forEach(function (b) {
      b.addEventListener('click', function () { show(b.getAttribute('data-screen')); });
    });

    document.querySelectorAll('#sectorFilter .filter').forEach(function (b) {
      b.addEventListener('click', function () { setSector(b.getAttribute('data-sector')); });
    });

    document.querySelectorAll('[data-export-png]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-export-png');
        var inst = instances['chart-' + key];
        if (!inst) return;
        download('irena-2026-' + key + '.png', inst.getDataURL({ pixelRatio: 2, backgroundColor: '#fff' }), 'image/png');
      });
    });

    document.querySelectorAll('[data-export-csv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-export-csv');
        download('irena-2026-' + key + '.csv', csvFor(key), 'text/csv');
      });
    });

    var pp = document.getElementById('profilePng');
    if (pp) pp.addEventListener('click', function () {
      var inst = instances['chart-profile'];
      if (inst) download('irena-2026-profile.png', inst.getDataURL({ pixelRatio: 2, backgroundColor: '#fff' }), 'image/png');
    });
    var pc = document.getElementById('profileCsv');
    if (pc) pc.addEventListener('click', function () {
      download('irena-2026-profile.csv', csvFor((SECTORS[currentSector] || SECTORS.all).key), 'text/csv');
    });

    var hash = (location.hash || '').replace('#', '');
    var params = {};
    hash.split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) params[p[0]] = p[1]; });
    var start = params.view && document.getElementById('screen-' + params.view) ? params.view : 'overview';
    if (params.sector && SECTORS[params.sector]) currentSector = params.sector;
    show(start);

    window.addEventListener('themechange', function () {
      readTokens();
      Object.keys(instances).forEach(function (id) {
        var o = build(keysById[id]);
        if (o) instances[id].setOption(o, true);
      });
    });
    window.addEventListener('resize', function () {
      Object.keys(instances).forEach(function (id) { instances[id].resize(); });
      if (narrow() !== lastNarrow) {
        lastNarrow = narrow();
        Object.keys(instances).forEach(function (id) {
          var o = build(keysById[id]);
          if (o) instances[id].setOption(o, true);
        });
      }
    });
  });
  window.__DASH_MOUNT = mount;
  window.__DASH_FILL = fillMeta;
})();
