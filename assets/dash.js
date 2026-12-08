/* Report-flow views. Charts mount when their view opens, whichever builder owns them. */
(function () {
  var MAP = {
    'chart-fig1': 'fig1', 'chart-fig2': 'fig2', 'chart-fig3ldc': 'fig3ldc',
    'chart-fig4': 'fig4', 'chart-fig5': 'fig5', 'chart-fig7': 'fig7',
    'chart-fig8': 'fig8', 'chart-fig13': 'fig13', 'chart-fig14': 'fig14',
    'chart-fig16': 'fig16', 'chart-fig17': 'fig17', 'chart-fig18': 'fig18',
    'chart-fig19': 'fig19', 'chart-fig22': 'fig22', 'chart-fig23': 'fig23',
    'chart-fig24': 'fig24'
  };

  function mountOne(el) {
    if (!el || !window.echarts) return;
    if (echarts.getInstanceByDom(el)) return;
    var build = (window.__PLOT_BUILDERS || {})[el.id];
    if (build) {
      try { echarts.init(el, null, { renderer: 'canvas' }).setOption(build(), true); return; } catch (e) {}
    }
    var key = MAP[el.id];
    if (key && window.__DASH_MOUNT) { try { window.__DASH_MOUNT(el.id, key); } catch (e) {} }
  }

  function mountView(view) {
    if (window.__DASH_FILL) { try { window.__DASH_FILL(); } catch (e) {} }
    view.querySelectorAll('.plot').forEach(mountOne);
    requestAnimationFrame(function () {
      view.querySelectorAll('.plot').forEach(function (el) {
        var inst = echarts.getInstanceByDom(el);
        if (inst && !inst.isDisposed()) inst.resize();
      });
    });
  }

  function show(id) {
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('on', v.id === id); });
    document.querySelectorAll('.drail .tab').forEach(function (b) {
      var on = b.dataset.view === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var view = document.getElementById(id);
    if (view) mountView(view);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var tabs = [].slice.call(document.querySelectorAll('.drail .tab'));
    tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.view); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var i = tabs.findIndex(function (t) { return t.classList.contains('on'); });
      var next = tabs[Math.min(tabs.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (next) { e.preventDefault(); show(next.dataset.view); }
    });
    var first = document.querySelector('.view.on') || document.querySelector('.view');
    if (first) show(first.id);
    setTimeout(function () { if (first) show(first.id); }, 700);
  });
})();
