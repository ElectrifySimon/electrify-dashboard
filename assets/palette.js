(function () {
  var pal = document.getElementById('pal');
  if (!pal) return;
  var q = document.getElementById('pal-q');
  var list = document.getElementById('pal-list');
  var trigger = document.getElementById('cmdk');
  var items = [], shown = [], sel = 0;

  function ico(id) { return '<svg class="ic" aria-hidden="true"><use href="#' + id + '"></use></svg>'; }

  function build() {
    items = [];
    var seen = {};
    document.querySelectorAll('.tab').forEach(function (b) {
      var sc = b.getAttribute('data-screen');
      if (seen[sc]) return;
      seen[sc] = 1;
      items.push({
        label: b.textContent.trim(),
        kind: 'view',
        icon: (b.querySelector('use') && b.querySelector('use').getAttribute('href')) || '#i-chart-column',
        run: function () { b.click(); }
      });
    });
    items.push({ label: 'Switch theme', kind: 'action', icon: '#i-moon', run: function () { var t = document.getElementById('theme'); if (t) t.click(); } });
    items.push({ label: 'Download every series as JSON', kind: 'action', icon: '#i-download', run: function () { var d = document.getElementById('dl'); if (d) d.click(); } });
    items.push({ label: 'Back to the report', kind: 'action', icon: '#i-arrow-left', run: function () { window.location.href = 'https://electrifysimon.github.io/electrify-planning/'; } });
  }

  function render() {
    var term = (q.value || '').toLowerCase().trim();
    shown = items.filter(function (it) { return !term || it.label.toLowerCase().indexOf(term) > -1 || it.kind.indexOf(term) > -1; });
    if (sel >= shown.length) sel = Math.max(0, shown.length - 1);
    list.innerHTML = shown.map(function (it, i) {
      return '<li role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '">' +
        ico((it.icon || '').replace('#', '')) + '<span>' + it.label + '</span>' +
        '<span class="pal-kind">' + it.kind + '</span></li>';
    }).join('');
  }

  function open() {
    build(); sel = 0; q.value = ''; render();
    pal.hidden = false; q.focus();
  }
  function close() { pal.hidden = true; if (trigger) trigger.focus(); }
  function go(i) {
    var it = shown[i];
    if (!it) return;
    close();
    it.run();
  }

  if (trigger) trigger.addEventListener('click', open);
  var dl2 = document.getElementById('dl2');
  if (dl2) dl2.addEventListener('click', function () { var d = document.getElementById('dl'); if (d) d.click(); });

  pal.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) close();
  });
  list.addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (li) go(parseInt(li.getAttribute('data-i'), 10));
  });
  q.addEventListener('input', function () { sel = 0; render(); });
  document.addEventListener('keydown', function (e) {
    var key = e.key;
    if ((e.metaKey || e.ctrlKey) && (key === 'k' || key === 'K')) { e.preventDefault(); pal.hidden ? open() : close(); return; }
    if (pal.hidden) return;
    if (key === 'Escape') { e.preventDefault(); close(); }
    else if (key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); render(); }
    else if (key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); }
    else if (key === 'Enter') { e.preventDefault(); go(sel); }
  });
})();
