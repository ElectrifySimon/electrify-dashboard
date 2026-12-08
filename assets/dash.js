/* View switching for the dashboard. Charts mount when their view first opens. */
(function () {
  var MAP = {
    'chart-fig1': 'fig1', 'chart-fig2': 'fig2', 'chart-fig3ldc': 'fig3ldc',
    'chart-fig4': 'fig4', 'chart-fig5': 'fig5', 'chart-fig8': 'fig8',
    'chart-fig13': 'fig13', 'chart-fig14': 'fig14', 'chart-fig16': 'fig16',
    'chart-fig17': 'fig17', 'chart-fig18': 'fig18', 'chart-fig19': 'fig19',
    'chart-fig22': 'fig22', 'chart-fig23': 'fig23', 'chart-fig24': 'fig24'
  };

  function mountView(view) {
    if (!window.__DASH_MOUNT) return;
    if (window.__DASH_FILL) { try { window.__DASH_FILL(); } catch (e) {} }
    view.querySelectorAll('.plot').forEach(function (el) {
      var key = MAP[el.id];
      if (!key) return;
      if (window.echarts && window.echarts.getInstanceByDom(el)) return;
      try { window.__DASH_MOUNT(el.id, key); } catch (e) {}
    });
  }

  function show(id) {
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('on', v.id === id); });
    document.querySelectorAll('.drail .tab').forEach(function (b) { var on = b.dataset.view === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var view = document.getElementById(id);
    if (view) {
      mountView(view);
      requestAnimationFrame(function () {
        view.querySelectorAll('.plot').forEach(function (el) {
          var inst = window.echarts && window.echarts.getInstanceByDom(el);
          if (inst && !inst.isDisposed()) inst.resize();
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.drail .tab').forEach(function (b) {
      b.addEventListener('click', function () { show(b.dataset.view); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var tabs = [].slice.call(document.querySelectorAll('.drail .tab'));
      var i = tabs.findIndex(function (t) { return t.classList.contains('on'); });
      var next = tabs[Math.min(tabs.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (next) { e.preventDefault(); show(next.dataset.view); }
    });
    setTimeout(function () { show('v2'); }, 120);
    setTimeout(function () { show('v2'); }, 900);
  });
})();
