"""Per-view sweep: every tab, every plot, desktop and phone."""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8100/index.html"
PROBE = """() => {
  const v = document.querySelector('.view.on');
  const rows = [];
  v.querySelectorAll('.plot').forEach(p => {
    const b = p.getBoundingClientRect();
    let inst = null; try { inst = echarts.getInstanceByDom(p) } catch (e) {}
    rows.push({ id: p.id, w: Math.round(b.width), h: Math.round(b.height), mounted: !!inst });
  });
  return { view: v.id, rows,
    docW: document.documentElement.scrollWidth, winW: window.innerWidth,
    bodyH: document.body.scrollHeight, winH: window.innerHeight };
}"""

fails = []
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome-stable', args=['--no-sandbox','--enable-unsafe-swiftshader'])
    for w, h in [(1440, 900), (390, 844)]:
        pg = br.new_page(viewport={"width": w, "height": h})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL, wait_until="load")
        pg.wait_for_timeout(6000)
        tabs = pg.eval_on_selector_all(".drail .tab", "els => els.map(e => e.dataset.view)")
        for tid in tabs:
            pg.click(f'[data-view="{tid}"]')
            pg.wait_for_timeout(1200)
            r = pg.evaluate(PROBE)
            bad = [x for x in r["rows"] if x["w"] < 180 or not x["mounted"]]
            print(f'{w}px {tid:3s} plots={len(r["rows"]):2d} mounted={sum(1 for x in r["rows"] if x["mounted"]):2d} '
                  f'docW={r["docW"]}/{r["winW"]} pageScrolls={r["bodyH"] > r["winH"] + 1}')
            for b in bad:
                print('   BAD', b)
                fails.append((w, tid, b))
        if errs:
            print('   ERRORS', errs[:3])
            fails.append((w, 'errors', errs[:3]))
        pg.close()
    br.close()

print('FAILS', len(fails))
sys.exit(1 if fails else 0)
