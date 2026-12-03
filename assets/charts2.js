/* Charts built from the workbook sheets added after the first build. */
(function () {
  var X = window.AVRIL_EXTRA || {};
  var ACC = '#0073a7', ACC2 = '#f3913a', ACC3 = '#95c11f', INK = '#0f172a', MUTED = '#64748b';
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var instances = {};

  function n(v) { return typeof v === 'number' && isFinite(v); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function base(extra) {
    var o = {
      animationDuration: 420,
      textStyle: { fontFamily: 'Figtree, sans-serif', color: INK },
      grid: { left: 46, right: 18, top: 18, bottom: 44 },
      tooltip: { trigger: 'axis', backgroundColor: '#0f172a', borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 11.5 }, padding: [7, 10] },
      xAxis: { type: 'category', axisLine: { lineStyle: { color: '#cbd5e1', width: 1 } },
        axisTick: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5, showMaxLabel: true } },
      yAxis: { type: 'value', splitLine: { show: false }, axisLine: { show: false },
        axisTick: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5 } }
    };
    return Object.assign(o, extra || {});
  }
  function ln(name, data, color, opts) {
    return Object.assign({ name: name, type: 'line', data: data, symbol: 'none', smooth: 0.16,
      lineStyle: { width: 2, color: color }, itemStyle: { color: color } }, opts || {});
  }
  function legend() {
    return { bottom: 0, type: 'scroll', icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 13,
      textStyle: { color: MUTED, fontSize: 10.5 } };
  }

  function fig7() {
    var rows = X.fig7.rows, cats = [], load = [], wind = [], solar = [];
    rows.forEach(function (r, i) {
      cats.push(DAYS[Math.floor(i / 24)] + ' ' + (i % 24) + 'h');
      load.push(r[1]); wind.push(r[2]); solar.push(r[3]);
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats,
        axisLabel: { color: MUTED, fontSize: 10.5, interval: function (i) { return i % 24 === 0; },
          formatter: function (v, i) { return DAYS[i / 24] || ''; }, showMaxLabel: false } }),
      yAxis: Object.assign(base().yAxis, { name: 'GW', nameTextStyle: { color: MUTED, fontSize: 10 } }),
      series: [
        ln('Demand', load, ACC),
        ln('Wind', wind, ACC3),
        ln('Solar', solar, ACC2, { areaStyle: { color: 'rgba(243,145,58,.10)' } })
      ],
      legend: legend()
    });
  }

  function fig8() {
    var rows = X.fig8.rows, cats = [], steel = [], agri = [], other = [], total = [];
    rows.forEach(function (r) {
      var h = r[0];
      cats.push((n(h) ? h : 0) + ':00');
      steel.push(r[1]); agri.push(r[2]); other.push(r[3]);
      total.push(r1((r[1] || 0) + (r[2] || 0) + (r[3] || 0)));
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3, showMaxLabel: true } }),
      yAxis: Object.assign(base().yAxis, { name: 'MW', nameTextStyle: { color: MUTED, fontSize: 10 } }),
      series: [
        { name: 'Steelmaking', type: 'line', stack: 'load', data: steel, symbol: 'none', smooth: .15,
          lineStyle: { width: 1, color: ACC }, areaStyle: { color: 'rgba(0,115,167,.55)' } },
        { name: 'Agriculture', type: 'line', stack: 'load', data: agri, symbol: 'none', smooth: .15,
          lineStyle: { width: 1, color: ACC2 }, areaStyle: { color: 'rgba(243,145,58,.55)' } },
        { name: 'Other industry', type: 'line', stack: 'load', data: other, symbol: 'none', smooth: .15,
          lineStyle: { width: 1, color: '#90d7c8' }, areaStyle: { color: 'rgba(144,215,200,.6)' } },
        ln('Total', total, INK, { lineStyle: { width: 1.8, color: INK, type: 'dashed' } })
      ],
      legend: legend()
    });
  }

  function fig12() {
    var rows = X.fig12.rows, cats = [], cols = X.fig12.columns.slice(1), data = cols.map(function () { return []; });
    rows.forEach(function (r, i) {
      cats.push((i + 1) + 'h');
      for (var c = 0; c < cols.length; c++) data[c].push(r[c + 1]);
    });
    var colors = [ACC, ACC2, ACC3, '#d35079', '#90d7c8', '#94a3b8'];
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3, showMaxLabel: true } }),
      yAxis: Object.assign(base().yAxis, { min: 0.3, max: 1 }),
      series: cols.map(function (c, i) { return ln(c, data[i], colors[i], { lineStyle: { width: 1.6, color: colors[i] } }); }),
      legend: legend()
    });
  }

  function fig16() {
    var rows = X.fig16.rows, cats = [], res = [], com = [];
    rows.forEach(function (r, i) {
      cats.push((n(r[0]) ? r[0] : i) + ':00');
      res.push(r[1]); com.push(r[2]);
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3, showMaxLabel: true } }),
      yAxis: Object.assign(base().yAxis, { name: 'per unit', nameTextStyle: { color: MUTED, fontSize: 10 } }),
      series: [
        ln('Residential building', res, ACC, { areaStyle: { color: 'rgba(0,115,167,.10)' } }),
        ln('Commercial building', com, ACC2)
      ],
      legend: legend()
    });
  }

  function fig22() {
    var rows = X.fig22.rows, cats = [], fuels = ['Coal', 'Natural gas', 'Oil', 'Biomass', 'Other renewables', 'Electricity', 'Heat'];
    var series = fuels.map(function (f, i) { return { name: f, idx: i + 1, vals: [] }; });
    var rate = [];
    rows.forEach(function (r) {
      var name = String(r[0] || '').trim().replace(/\s+/g, ' ');
      cats.push(name.length > 22 ? name.slice(0, 21) + '…' : name);
      series.forEach(function (s) { s.vals.push(n(r[s.idx]) ? r[s.idx] : 0); });
      rate.push(n(r[8]) ? r1(r[8] * 100) : null);
    });
    var colors = ['#5b6b80', '#f3913a', '#d35079', '#95c11f', '#c9a227', '#0073a7', '#90d7c8'];
    var bars = series.map(function (s, i) {
      return { name: s.name, type: 'bar', stack: 'fuel', data: s.vals,
        itemStyle: { color: colors[i], borderWidth: 0 } };
    });
    bars.push({ name: 'Electrification rate (%)', type: 'line', yAxisIndex: 1, data: rate, symbol: 'circle',
      symbolSize: 5, lineStyle: { width: 0, color: INK }, itemStyle: { color: INK } });
    return {
      animationDuration: 420,
      textStyle: { fontFamily: 'Figtree, sans-serif' },
      grid: { left: 132, right: 44, top: 16, bottom: 44 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#0f172a',
        borderWidth: 0, textStyle: { color: '#fff', fontSize: 11 } },
      xAxis: { type: 'value', splitLine: { show: false }, axisLine: { show: false },
        axisLabel: { color: MUTED, fontSize: 10.5 } },
      yAxis: [
        { type: 'category', data: cats, axisTick: { show: false }, axisLine: { show: false },
          axisLabel: { color: MUTED, fontSize: 10.5 } },
        { type: 'value', position: 'top', min: 0, max: 100, splitLine: { show: false },
          axisLine: { show: false }, axisLabel: { color: MUTED, fontSize: 10, formatter: '{value}%' } }
      ],
      series: bars,
      legend: legend()
    };
  }

  function fig24() {
    var rows = X.fig24.rows, cats = [], vals = [];
    rows.forEach(function (r, i) {
      var mins = i * 45, hh = Math.floor(mins / 60) % 24, mm = mins % 60;
      cats.push((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm);
      vals.push(n(r[1]) ? r[1] / 1000 : null);
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10, interval: 3, showMaxLabel: true } }),
      yAxis: Object.assign(base().yAxis, { name: 'GW', nameTextStyle: { color: MUTED, fontSize: 10 } }),
      series: [ln('Plant load', vals, ACC, { areaStyle: { color: 'rgba(0,115,167,.12)' } })],
      legend: { show: false }
    });
  }


  function fig15() {
    var rows = X.fig15.rows, cats = [], a = [], b = [], la = [], lb = [];
    rows.forEach(function (r, i) {
      cats.push(i + ':00');
      var s19 = 0, s50 = 0;
      for (var k = 1; k <= 8; k++) s19 += (r[k] || 0);
      for (var k2 = 9; k2 <= 16; k2++) s50 += (r[k2] || 0);
      a.push(r1(s19)); b.push(r1(s50));
      la.push(r1((r[7] || 0) * 100)); lb.push(r1((r[15] || 0) * 100));
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3, showMaxLabel: true } }),
      yAxis: Object.assign(base().yAxis, { name: 'index', nameTextStyle: { color: MUTED, fontSize: 10 } }),
      series: [
        ln('All appliances, 2019', a, ACC, { areaStyle: { color: 'rgba(0,115,167,.12)' } }),
        ln('All appliances, 2050', b, ACC2, { areaStyle: { color: 'rgba(243,145,58,.10)' } }),
        ln('Lighting, 2019', la, '#94a3b8', { lineStyle: { width: 1.4, type: 'dashed', color: '#94a3b8' } }),
        ln('Lighting, 2050', lb, '#cbd5e1', { lineStyle: { width: 1.4, type: 'dashed', color: '#cbd5e1' } })
      ],
      legend: legend()
    });
  }

  function evPeak() {
    var rows = D19(), cols = rows.columns.slice(1), cats = [], share = [];
    cols.forEach(function (c, ci) {
      var total = 0, evening = 0;
      rows.rows.forEach(function (r) {
        var v = r[ci + 1];
        if (!n(v)) return;
        total += v;
        var h = parseInt(String(r[0]).slice(0, 2), 10);
        if (h >= 17 && h <= 21) evening += v;
      });
      cats.push(c);
      share.push(total ? r1(evening / total * 100) : 0);
    });
    return {
      animationDuration: 420,
      textStyle: { fontFamily: 'Figtree, sans-serif' },
      grid: { left: 120, right: 34, top: 12, bottom: 34 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#0f172a',
        borderWidth: 0, textStyle: { color: '#fff', fontSize: 11.5 },
        formatter: function (p) { return p[0].name + ': ' + p[0].value + '% of daily charging between 17:00 and 21:00'; } },
      xAxis: { type: 'value', max: 100, splitLine: { show: false }, axisLine: { show: false },
        axisLabel: { color: MUTED, fontSize: 10.5, formatter: '{value}%' } },
      yAxis: { type: 'category', data: cats, axisTick: { show: false }, axisLine: { show: false },
        axisLabel: { color: MUTED, fontSize: 10.5 } },
      series: [{ type: 'bar', data: share, barWidth: '55%',
        itemStyle: { color: ACC, borderRadius: [0, 3, 3, 0] },
        label: { show: true, position: 'right', color: MUTED, fontSize: 10.5, formatter: '{c}%' } }]
    };
  }

  function evTotal() {
    var rows = D19(), cols = rows.columns.slice(1), cats = [], data = cols.map(function () { return []; });
    rows.rows.forEach(function (r, i) {
      cats.push(String(r[0]).slice(0, 5));
      for (var c = 0; c < cols.length; c++) data[c].push(r[c + 1]);
    });
    var colors = [ACC, ACC2, ACC3, '#d35079', '#90d7c8'];
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3, showMaxLabel: true } }),
      yAxis: Object.assign(base().yAxis, { name: 'index', nameTextStyle: { color: MUTED, fontSize: 10 } }),
      series: cols.map(function (c, i) {
        return { name: c, type: 'line', stack: 'charge', data: data[i], symbol: 'none', smooth: .18,
          lineStyle: { width: 1, color: colors[i] }, areaStyle: { color: colors[i], opacity: .55 } };
      }),
      legend: legend()
    });
  }

  function D19() { return window.PLA_DATA.fig19; }

  var CHARTS = {
    'chart-fig7': fig7, 'chart-fig8': fig8, 'chart-fig12': fig12,
    'chart-fig16': fig16, 'chart-fig22': fig22, 'chart-fig24': fig24,
    'chart-fig15': fig15, 'chart-evpeak': evPeak, 'chart-evtotal': evTotal
  };

  function mountAll() {
    Object.keys(CHARTS).forEach(function (id) {
      var node = document.getElementById(id);
      if (!node || !window.echarts) return;
      if (!instances[id] && node.clientWidth > 0) {
        instances[id] = window.echarts.init(node, null, { renderer: 'canvas' });
        instances[id].setOption(CHARTS[id]());
      }
    });
  }
  function resizeAll() { Object.keys(instances).forEach(function (id) { instances[id].resize(); }); }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(mountAll, 160);
    document.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(function () { mountAll(); resizeAll(); }, 70); });
    });
    window.addEventListener('resize', function () { setTimeout(resizeAll, 90); });
  });
})();
