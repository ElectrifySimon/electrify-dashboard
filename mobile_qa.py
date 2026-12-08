"""Mobile QA for the dashboard: every view, two phone widths."""
from playwright.sync_api import sync_playwright

URL = "https://electrifysimon.github.io/electrify-dashboard/"
PROBE = """() => {
  const v = document.querySelector('.view.on');
  const plots = [...v.querySelectorAll('.plot')].map(p => {
    const b = p.getBoundingClientRect();
    return {id: p.id, w: Math.round(b.width), h: Math.round(b.height),
            mounted: !!(() => { try { return echarts.getInstanceByDom(p) } catch (e) { return null } })()};
  });
  const tabs = [...document.querySelectorAll('.drail .tab')].map(t => {
    const b = t.getBoundingClientRect();
    return {label: t.textContent.trim(), w: Math.round(b.width), h: Math.round(b.height),
            visible: b.width > 0 && b.height > 0};
  });
  const kpi = [...document.querySelectorAll('.kpi')].map(k => Math.round(k.getBoundingClientRect().width));
  const small = [...document.querySelectorAll('h3,.unit,.cite,.flow-claim')]
      .filter(e => parseFloat(getComputedStyle(e).fontSize) < 9).length;
  return {view: v.id, plots, tabs, kpi, smallText: small,
          docW: document.documentElement.scrollWidth, winW: innerWidth,
          bodyH: document.body.scrollHeight, winH: innerHeight,
          viewsScroll: document.querySelector('.views').scrollHeight,
          viewsClient: document.querySelector('.views').clientHeight};
}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome-stable',
                            args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    problems = []
    for w, h, tag in [(390, 844, 'p390'), (360, 800, 'p360')]:
        pg = br.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
        pg.goto(URL, wait_until='load', timeout=60000)
        pg.wait_for_timeout(5000)
        tabs = pg.eval_on_selector_all('.drail .tab', 'els => els.map(e => e.dataset.view)')
        print(f'== {w}x{h}: views {len(tabs)}')
        for tid in tabs:
            pg.click(f'[data-view="{tid}"]')
            pg.wait_for_timeout(1400)
            r = pg.evaluate(PROBE)
            bad = [p for p in r['plots'] if p['w'] < 260 or not p['mounted']]
            overflow = r['docW'] > r['winW'] + 1
            print(f"  {tid} plots={len(r['plots']):2d} mounted={sum(p['mounted'] for p in r['plots']):2d} "
                  f"docW={r['docW']}/{r['winW']} overflow={overflow} "
                  f"pageScrolls={r['bodyH'] > r['winH'] + 1} smallText={r['smallText']} kpiW={r['kpi'][:2]}")
            for b in bad:
                print('    BAD', b); problems.append((w, tid, b))
            if overflow:
                problems.append((w, tid, 'horizontal overflow'))
        tabinfo = r['tabs']
        tiny = [t for t in tabinfo if t['h'] < 36]
        offscreen = [t for t in tabinfo if not t['visible']]
        print(f'  tabs: {len(tabinfo)} minHeight={min(t["h"] for t in tabinfo)} tiny={len(tiny)} hidden={len(offscreen)}')
        if tiny:
            problems.append((w, 'tabs', tiny[:3]))
        if offscreen:
            problems.append((w, 'tabs hidden', offscreen))
        if errs:
            print('  ERRORS', errs[:2]); problems.append((w, 'errors', errs[:2]))
        pg.screenshot(path=f'/home/simon/.hermes/cache/scratch/m_{tag}.png')
        pg.close()
    br.close()

print('PROBLEMS', len(problems))
for p in problems:
    print(' -', p)
