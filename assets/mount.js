/* One mounting path for every chart on the page.
   Builders register themselves in window.__PLOT_BUILDERS. This file creates each
   instance as soon as the panel exists, then resizes on layout change and on tab
   switch, so a chart drawn in a hidden tab appears when its tab opens. */
(function () {
  var BUILDS = window.__PLOT_BUILDERS || {};
  var instances = {};
  var swept = false;

  function init(id) {
    var el = document.getElementById(id);
    if (!el || !window.echarts) return;
    // A chart built inside a hidden screen lays out its legend against zero width and
    // never recovers. Build it when its screen is first shown instead.
    if (!el.offsetParent) return;
    if (!instances[id]) {
      instances[id] = window.echarts.init(el, null, { renderer: 'canvas' });
      instances[id].setOption(BUILDS[id]());
    }
  }

  function mountAll() {
    Object.keys(BUILDS).forEach(init);
  }

  var lastNarrow = window.innerWidth < 760;

  function rebuildAll() {
    Object.keys(instances).forEach(function (id) {
      if (instances[id] && !instances[id].isDisposed() && BUILDS[id]) {
        instances[id].setOption(BUILDS[id](), true);
      }
    });
  }

  function resizeAll() {
    Object.keys(instances).forEach(function (id) {
      if (instances[id] && !instances[id].isDisposed()) instances[id].resize();
    });
    // charts owned by app.js
    if (window.echarts) {
      document.querySelectorAll('.plot').forEach(function (el) {
        var inst = window.echarts.getInstanceByDom(el);
        if (inst && !inst.isDisposed()) inst.resize();
      });
    }
  }

  function watch() {
    if (swept || typeof ResizeObserver === 'undefined') return;
    swept = true;
    document.querySelectorAll('.plot').forEach(function (el) {
      var ro = new ResizeObserver(function () {
        var inst = window.echarts && window.echarts.getInstanceByDom(el);
        if (inst && !inst.isDisposed()) inst.resize();
      });
      ro.observe(el);
    });
  }

  function boot() {
    watch();
    mountAll();
    resizeAll();
    // second pass once fonts and images have settled, and one more when idle
    setTimeout(function () { mountAll(); resizeAll(); }, 240);
    setTimeout(function () { mountAll(); resizeAll(); }, 900);
    document.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { mountAll(); resizeAll(); });
        });
        setTimeout(function () { mountAll(); resizeAll(); }, 260);
      });
    });
    window.addEventListener('resize', function () {
      setTimeout(function () {
        var now = window.innerWidth < 760;
        if (now !== lastNarrow) { lastNarrow = now; rebuildAll(); }
        resizeAll();
      }, 80);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
