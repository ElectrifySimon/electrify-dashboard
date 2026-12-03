/* Derived views. Every series here is computed from the published workbook data:
   no number in this file is typed by hand except axis labels. */
(function () {
  var D = window.PLA_DATA || {};
  var ACC = '#0073a7', ACC2 = '#f3913a', INK = '#0f172a', MUTED = '#64748b',
      GRID = '#eef2f7', LINE = '#dfe6ef';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var instances = {};

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function r1(v) { return Math.round(v * 10) / 10; }

  function base(extra) {
    var o = {
      animationDuration: 420,
      textStyle: { fontFamily: 'Figtree, sans-serif', color: INK },
      grid: { left: 46, right: 18, top: 18, bottom: 40, containLabel: false },
      tooltip: { trigger: 'axis', backgroundColor: '#0f172a', borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 11.5 }, padding: [7, 10] },
      xAxis: { type: 'category', axisLine: { lineStyle: { color: '#cbd5e1', width: 1 } },
        axisTick: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5, showMaxLabel: true } },
      yAxis: { type: 'value', splitLine: { show: false }, axisLine: { show: false },
        axisTick: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5 } }
    };
    return Object.assign(o, extra || {});
  }
  function lineSeries(name, data, color, opts) {
    return Object.assign({
      name: name, type: 'line', data: data, symbol: 'none', smooth: 0.18,
      lineStyle: { width: 2, color: color }, itemStyle: { color: color }
    }, opts || {});
  }

  /* ------------------------------------------------------------ fig1 views */
  function fig1PeakDay() {
    var rows = D.fig1.rows, byDay = {}, sums = {}, counts = {}, peak = -1, peakDay = null;
    rows.forEach(function (r) {
      var d = r[0].slice(0, 10), h = parseInt(r[0].slice(11, 13), 10), v = r[1];
      if (!isNum(v)) return;
      (byDay[d] = byDay[d] || new Array(24).fill(null))[h] = v;
      sums[h] = (sums[h] || 0) + v; counts[h] = (counts[h] || 0) + 1;
      if (v > peak) { peak = v; peakDay = d; }
    });
    var avg = [];
    for (var h = 0; h < 24; h++) avg.push(sums[h] / counts[h]);
    var hours = [];
    for (var i = 0; i < 24; i++) hours.push(i + ':00');
    return base({
      xAxis: Object.assign(base().xAxis, { data: hours }),
      yAxis: Object.assign(base().yAxis, { min: 30, max: 85, name: '', nameTextStyle: { color: MUTED } }),
      series: [
        lineSeries('Busiest day of the year', byDay[peakDay], ACC, { areaStyle: { color: 'rgba(0,115,167,.10)' } }),
        lineSeries('Average day', avg, '#94a3b8', { lineStyle: { width: 1.6, type: 'dashed', color: '#94a3b8' } })
      ],
      legend: { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 14,
        textStyle: { color: MUTED, fontSize: 10.5 } }
    });
  }

  function fig1Heat() {
    var rows = D.fig1.rows, acc = {}, cnt = {}, max = 0;
    rows.forEach(function (r) {
      var m = parseInt(r[0].slice(5, 7), 10) - 1, h = parseInt(r[0].slice(11, 13), 10), v = r[1];
      if (!isNum(v)) return;
      var k = m + ':' + h;
      acc[k] = (acc[k] || 0) + v; cnt[k] = (cnt[k] || 0) + 1;
    });
    var data = [];
    for (var m = 0; m < 12; m++) for (var h = 0; h < 24; h++) {
      var k = m + ':' + h, v = acc[k] / cnt[k];
      if (v > max) max = v;
      data.push([h, m, r1(v)]);
    }
    return {
      animationDuration: 420,
      textStyle: { fontFamily: 'Figtree, sans-serif' },
      grid: { left: 46, right: 76, top: 10, bottom: 34 },
      tooltip: { backgroundColor: '#0f172a', borderWidth: 0, textStyle: { color: '#fff', fontSize: 11.5 },
        formatter: function (p) { return MON[p.value[1]] + ', ' + p.value[0] + ':00<br>' + p.value[2] + ' GW'; } },
      xAxis: { type: 'category', data: (function () { var a = []; for (var i = 0; i < 24; i++) a.push(i); return a; })(),
        splitArea: { show: false }, axisTick: { show: false },
        axisLine: { lineStyle: { color: '#cbd5e1' } }, axisLabel: { color: MUTED, fontSize: 10, interval: 3 } },
      yAxis: { type: 'category', data: MON, axisTick: { show: false },
        axisLine: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5 } },
      visualMap: { min: 45, max: 70, calculable: false, orient: 'vertical', right: 4, top: 'center',
        itemWidth: 10, itemHeight: 120, textStyle: { color: MUTED, fontSize: 10 },
        inRange: { color: ['#eaf3fa', '#b6d7ea', '#67a9cd', '#0073a7'] } },
      series: [{ type: 'heatmap', data: data, itemStyle: { borderColor: '#fff', borderWidth: 1 },
        emphasis: { itemStyle: { borderColor: INK, borderWidth: 1 } } }]
    };
  }

  function fig1Weekend() {
    var rows = D.fig1.rows, we = {}, wd = {}, last = 0;
    rows.forEach(function (r) {
      var d = new Date(r[0].replace(' ', 'T')), h = d.getHours(), v = r[1];
      if (!isNum(v)) return;
      var bucket = (d.getDay() === 0 || d.getDay() === 6) ? we : wd;
      bucket[h] = bucket[h] || []; bucket[h].push(v); last = Math.max(last, v);
    });
    var a = [], b = [], hours = [];
    for (var h = 0; h < 24; h++) {
      hours.push(h + ':00');
      a.push(r1(mean(wd[h] || []) || 0)); b.push(r1(mean(we[h] || []) || 0));
    }
    return base({
      xAxis: Object.assign(base().xAxis, { data: hours, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3 } }),
      yAxis: Object.assign(base().yAxis, { min: 35 }),
      series: [
        lineSeries('Monday to Friday', a, ACC),
        lineSeries('Saturday and Sunday', b, ACC2, { areaStyle: { color: 'rgba(243,145,58,.08)' } })
      ],
      legend: { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 14,
        textStyle: { color: MUTED, fontSize: 10.5 } }
    });
  }

  /* ------------------------------------------------------------ fig4 ramp */
  function fig4Ramp() {
    var rows = D.fig4.rows, data = [], cats = [], prev = null;
    rows.forEach(function (r) {
      var res = r[11];
      cats.push(r[0] + ':00');
      if (prev === null || !isNum(res)) { data.push(null); }
      else { data.push(r1(res - prev)); }
      prev = res;
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3 } }),
      yAxis: Object.assign(base().yAxis, {}),
      series: [{
        name: 'Hour-on-hour change', type: 'bar', data: data, barWidth: '62%',
        itemStyle: { color: function (p) { return p.value >= 0 ? ACC : ACC2; }, borderRadius: [2, 2, 0, 0] }
      }],
      tooltip: { trigger: 'axis', backgroundColor: '#0f172a', borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 11.5 },
        formatter: function (p) { return p[0].axisValue + '<br>' + (p[0].value >= 0 ? '+' : '') + p[0].value + ' GW'; } }
    });
  }

  /* ------------------------------------------------------------ fig14 season */
  function fig14Season() {
    var rows = D.fig14.rows, seasons = {}, order = [];
    rows.forEach(function (r) {
      var s = r[0];
      if (order.indexOf(s) < 0) order.push(s);
      if (!isNum(r[3])) return;
      (seasons[s] = seasons[s] || {})[r[2]] = seasons[s][r[2]] || [];
      seasons[s][r[2]].push(r[3]);
    });
    var hours = [];
    for (var h = 0; h < 24; h++) hours.push(h + ':00');
    var colors = { Winter: ACC, Summer: ACC2, Spring: '#90d7c8', Autumn: '#d35079' };
    var series = order.map(function (s) {
      var arr = [];
      for (var h = 0; h < 24; h++) arr.push(Math.round(mean((seasons[s] || {})[h] || []) || 0));
      return lineSeries(s, arr, colors[s] || '#94a3b8');
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: hours, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3 } }),
      series: series,
      legend: { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 14,
        textStyle: { color: MUTED, fontSize: 10.5 } }
    });
  }

  /* ------------------------------------------------------------ fig18 shift */
  function fig18Shift() {
    var rows = D.fig18.rows, cats = [], baseA = [], biz = [], per = [];
    rows.forEach(function (r) {
      cats.push(r[0] + ':00');
      baseA.push(r1(r[1] * 100)); biz.push(r1(r[4] * 100)); per.push(r1(r[5] * 100));
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3 } }),
      series: [
        lineSeries('Baseline', baseA, '#94a3b8', { lineStyle: { width: 1.6, type: 'dashed', color: '#94a3b8' } }),
        lineSeries('Business use, load shifted', biz, ACC),
        lineSeries('Personal use, load shifted', per, ACC2)
      ],
      legend: { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 14,
        textStyle: { color: MUTED, fontSize: 10.5 } }
    });
  }

  /* ---------------------------------------------------------- fig23 normal */
  function fig23Normal() {
    var cols = ['Iron and steel', 'Chemicals', 'Cement', 'Paper', 'Aluminium', 'Other industry'];
    var rows = D.fig23.rows, cats = [], series = cols.map(function (c, i) { return { name: c, idx: i + 1, vals: [] }; });
    rows.forEach(function (r) {
      cats.push(r[0] + ':00');
      series.forEach(function (s) { s.vals.push(isNum(r[s.idx]) ? r[s.idx] : null); });
    });
    var colors = [ACC, ACC2, '#95c11f', '#d35079', '#90d7c8', '#94a3b8'];
    var out = series.map(function (s, i) {
      var mx = Math.max.apply(null, s.vals.filter(isNum));
      return lineSeries(s.name, s.vals.map(function (v) { return isNum(v) ? r1(v / mx * 100) : null; }), colors[i],
        { lineStyle: { width: i === 0 ? 2.2 : 1.5, color: colors[i] } });
    });
    return base({
      xAxis: Object.assign(base().xAxis, { data: cats, axisLabel: { color: MUTED, fontSize: 10.5, interval: 3 } }),
      yAxis: Object.assign(base().yAxis, { max: 100 }),
      series: out,
      legend: { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 12,
        textStyle: { color: MUTED, fontSize: 10.5 } }
    });
  }

  /* ------------------------------------------------------------ fig13 AC */
  function fig13ACYear() {
    var rows = D.fig13.rows, byMonth = {}, tot = 0, ac = 0;
    rows.forEach(function (r) {
      var m = Math.min(11, Math.floor(r[0] / 30.4));
      byMonth[m] = byMonth[m] || { ac: 0, tot: 0 };
      if (isNum(r[1]) && isNum(r[2])) { byMonth[m].ac += r[2]; byMonth[m].tot += r[1]; tot += r[1]; ac += r[2]; }
    });
    var share = [], abs = [];
    for (var m = 0; m < 12; m++) {
      var b = byMonth[m] || { ac: 0, tot: 0 };
      share.push(b.tot ? r1(b.ac / b.tot * 100) : 0);
      abs.push(r1(b.ac));
    }
    return base({
      xAxis: Object.assign(base().xAxis, { data: MON }),
      yAxis: [Object.assign(base().yAxis, { name: '%', nameTextStyle: { color: MUTED, fontSize: 10, padding: [0, 0, 4, 0] }, axisLabel: { color: MUTED, fontSize: 10 } }),
              Object.assign(base().yAxis, { name: 'TWh', position: 'right', splitLine: { show: false }, nameTextStyle: { color: MUTED, fontSize: 10, padding: [0, 0, 4, 0] }, axisLabel: { color: MUTED, fontSize: 10 } })],
      series: [
        { name: 'AC share of demand (%)', type: 'bar', data: share, barWidth: '52%',
          itemStyle: { color: 'rgba(0,115,167,.55)', borderRadius: [3, 3, 0, 0] } },
        { name: 'AC demand (TWh)', type: 'line', yAxisIndex: 1, data: abs, symbol: 'none', smooth: .2,
          lineStyle: { width: 2, color: ACC2 }, itemStyle: { color: ACC2 } }
      ],
      legend: { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 14,
        textStyle: { color: MUTED, fontSize: 10.5 } }
    });
  }

  function fig13ACTemp() {
    var rows = D.fig13.rows, data = [];
    rows.forEach(function (r) {
      if (isNum(r[4]) && isNum(r[2])) data.push([r1(r[4]), r1(r[2])]);
    });
    return {
      animationDuration: 420,
      textStyle: { fontFamily: 'Figtree, sans-serif' },
      grid: { left: 46, right: 18, top: 16, bottom: 42 },
      tooltip: { backgroundColor: '#0f172a', borderWidth: 0, textStyle: { color: '#fff', fontSize: 11.5 },
        formatter: function (p) { return p.value[0] + ' °C<br>' + p.value[1] + ' TWh'; } },
      xAxis: { type: 'value', splitLine: { show: false }, axisLine: { lineStyle: { color: '#cbd5e1' } },
        axisTick: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5, showMaxLabel: true } },
      yAxis: { type: 'value', splitLine: { show: false }, axisLine: { show: false },
        axisTick: { show: false }, axisLabel: { color: MUTED, fontSize: 10.5, showMaxLabel: true } },
      series: [{ type: 'scatter', data: data, symbolSize: 3.4,
        itemStyle: { color: 'rgba(0,115,167,.35)' } }]
    };
  }

  /* ---------------------------------------------------------------- mount */
  var CHARTS = {
    'chart-peakday': { el: 'chart-peakday', opt: fig1PeakDay },
    'chart-heat': { el: 'chart-heat', opt: fig1Heat },
    'chart-weekend': { el: 'chart-weekend', opt: fig1Weekend },
    'chart-ramp': { el: 'chart-ramp', opt: fig4Ramp },
    'chart-hpseason': { el: 'chart-hpseason', opt: fig14Season },
    'chart-dcshift': { el: 'chart-dcshift', opt: fig18Shift },
    'chart-indnorm': { el: 'chart-indnorm', opt: fig23Normal },
    'chart-acyear': { el: 'chart-acyear', opt: fig13ACYear },
    'chart-actemp': { el: 'chart-actemp', opt: fig13ACTemp }
  };

  function mountAll() {
    Object.keys(CHARTS).forEach(function (id) {
      var node = document.getElementById(id);
      if (!node || !window.echarts) return;
      if (!instances[id] && node.clientWidth > 0) {
        instances[id] = window.echarts.init(node, null, { renderer: 'canvas' });
        instances[id].setOption(CHARTS[id].opt());
      }
    });
  }
  function resizeAll() {
    Object.keys(instances).forEach(function (id) { instances[id].resize(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(mountAll, 120);
    document.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(function () { mountAll(); resizeAll(); }, 60); });
    });
    window.addEventListener('resize', function () { setTimeout(resizeAll, 80); });
  });
})();
